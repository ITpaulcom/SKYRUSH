// Lauf prüfen (gemeinsam für /api/submit-score und den Tresor): Ticket einlösen, nachrechnen, Zeit/Eingaben prüfen, Rangliste.
import { simulate } from '../../www/core.js';
import { redeem, timeCheck, analyze, flag, isBanned, keepReplay, ageOf, LIMITS } from './anticheat.mjs';
import { update } from './db.mjs';

const MAX_ENTRIES = 5000;

// → { error, status } oder { sim, mode, period, ranked, best, rank, total, rankable }
export async function verifyRun(uid, player, { ticket, moves, score, age }) {
  if (!Array.isArray(moves)) return { error: 'moves', status: 400 };
  // Lauf-Ticket: Welt, Aufrüstungen und Startzeit kommen vom Server, nicht aus der Anfrage. Jedes Ticket gilt einmal.
  const t = await redeem(uid, ticket);
  if (t.error) return { error: t.error, status: 409 };
  return judge(uid, player, { ...t, moves, score, age });
}
// Lauf, der im Funkloch begonnen hat (kein Ticket): Welt/Versuch prüft lateBegin, Aufrüstungen kommen aus dem Tresor
export function verifyLate(uid, player, { mode, period, seed, opts, moves, score }) {
  return judge(uid, player, { mode, period, seed, opts, moves, score, t0: null, cf: ['late'] });
}

// Bestwert eintragen (nur nach oben; force = Korrektur aus der Zentrale) → { rank, total, best }
export async function putBoard(uid, player, mode, period, { s, h, by = '' }, force = false) {
  let rank = null, total = 0, best = s;
  await update(`boards/${mode}/${period}`, cur => {
    const board = cur || { entries: [] }, list = board.entries, i = list.findIndex(e => e.u === uid);
    rank = null; best = s;
    if (i >= 0 && (force ? list[i].s === s : list[i].s >= s)) { best = list[i].s; rank = i + 1; total = list.length; return undefined; }
    if (i >= 0) list.splice(i, 1);
    let pos = list.findIndex(e => e.s < s); if (pos < 0) pos = list.length;
    list.splice(pos, 0, { u: uid, n: player.name, c: player.country, ...(player.avatar ? { a: player.avatar } : {}), s, h, at: Date.now(), ...(by ? { by } : {}) });
    if (list.length > MAX_ENTRIES) list.length = MAX_ENTRIES;
    rank = pos < MAX_ENTRIES ? pos + 1 : null; total = list.length;
    return board;
  });
  return { rank, total, best };
}

async function judge(uid, player, t) {
  const { mode, period, seed, opts, moves, score } = t;
  const sim = simulate(seed, mode, moves, opts);
  if (!sim.ok) { await flag(uid, player.name, 'replay:' + sim.err, { mode }); return { error: 'replay:' + sim.err, status: 422 }; }
  // Echtzeit gegen Spielzeit (Speedhack, Zeitlupe, Sofort-Bots) und Menschenmöglichkeit der Eingaben.
  // Gemessen bis zum Laufende auf dem Gerät: Wer offline war und später hochlädt, wird nicht als „Zeitlupe“ abgelehnt.
  const age = ageOf(t.age), late = age > LIMITS.lateMs || !t.t0;
  const tc = t.t0 ? timeCheck(t.t0, sim.ticks, Date.now() - age) : null, an = analyze(moves);
  const cf = [...(t.cf || [])];
  if (late && !cf.includes('late')) cf.push('late');
  // Zeit passt nicht (lange Pause, nachgereicht, etwas zu schnell): Lauf zählt (Münzen, Rekord), aber ohne Rangliste – nichts geht verloren.
  // In der Zentrale erscheint er unter „Rekorde, die fehlen“ und lässt sich übernehmen. Ganz abgelehnt wird nur, was klar unmöglich ist.
  const real = t.t0 ? Date.now() - age - t.t0 : 0, impossible = tc === 'fast' && !late && real < sim.ticks / 60 * 1000 * LIMITS.fastHard;
  if (tc && !an.hard && !impossible) { await flag(uid, player.name, 'late-' + tc, { mode, h: sim.height, ticks: sim.ticks, age: Math.round(age / 1000) }); return { sim, mode, period, seed, opts, rankable: false, rank: null }; }
  const hard = tc || an.hard;
  if (hard) { await flag(uid, player.name, hard, { mode, h: sim.height, ticks: sim.ticks, real: Math.round((Date.now() - t.t0) / 1000), burst: an.maxBurst }); return { error: 'rejected', why: hard, status: 422 }; }
  const base = { sim, mode, period, seed, opts };
  // Abweichende Punktzahl: Gerät hat anders gerechnet (veränderte Werte) → keine Rangliste; zählen tut nur das Server-Ergebnis
  // Endlos ist davon ausgenommen: Dort zählt nur die vom Server nachgespielte Höhe. Der Multiplikator kann auf dem Gerät noch der alte sein
  // (z. B. offline gespielt, Missionen eines früheren Laufs erst beim Hochladen gewertet) – das darf keinen Ranglistenplatz kosten.
  const k = sim.score > 0 ? Number(score) / sim.score * (opts.mult || 1) : 0;   // welcher Multiplikator erklärt die gemeldeten Punkte?
  const drift = mode === 'endless' && Number(score) !== sim.score && k >= .9 && k < 30.5 && Math.abs(Number(score) - sim.score / (opts.mult || 1) * Math.round(k)) <= Math.round(k);
  if (Number(score) !== sim.score && !drift) { await flag(uid, player.name, 'score', { mode, sent: Number(score) || 0, real: sim.score }); return { ...base, rankable: false, mismatch: true, rank: null }; }
  const soft = [...an.flags, ...cf, ...(drift ? ['mult'] : [])];
  const ranked = mode === 'endless' ? sim.height : sim.score;
  // Gesperrte Spieler: Lauf wird angenommen, erscheint aber in keiner Rangliste
  if (await isBanned(uid)) return { ...base, rankable: false, ranked, best: 0, rank: null, total: 0 };

  // Endlos zählt nach Höhe (fair, unabhängig vom Multiplikator), Tages-Run & Turnier nach Punkten
  const { rank, total, best } = await putBoard(uid, player, mode, period, { s: ranked, h: sim.height });
  // Spitzenläufe und Auffälliges: Replay aufbewahren bzw. vermerken, damit sich alles nachprüfen lässt
  if (rank && rank <= 20 && best === ranked) await keepReplay(mode, period, uid, { seed, opts, moves, score: sim.score, h: sim.height, ticks: sim.ticks, real: t.t0 ? Math.round((Date.now() - t.t0) / 1000) : null, at: Date.now() });
  if (soft.length || (rank && rank <= 3 && best === ranked)) await flag(uid, player.name, soft.length ? soft.join(',') : 'top' + rank, { mode, h: sim.height, ticks: sim.ticks, burst: an.maxBurst });
  return { ...base, rankable: true, ranked, best, rank, total, late };
}
