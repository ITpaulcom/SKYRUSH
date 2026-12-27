// Offline-Rekorde: Läufe im Funkloch gehen nie verloren und kommen – wo fair möglich – in die Rangliste. Aufruf: npm run test:offline
import run from '../netlify/functions/run.mjs';
import vault from '../netlify/functions/vault.mjs';
import { makeBot } from '../www/bot.js';
import * as C from '../www/core.js';
import * as E from '../www/economy.js';

let ok = 0, bad = 0;
const t = (c, m) => { if (c) ok++; else { bad++; console.log('✖', m); } };
let NOW = Date.now(); Date.now = () => NOW;
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const P = () => ({ uid: crypto.randomUUID(), secret: hex(20) });
const post = async (fn, path, body) => { const r = await fn(new Request('http://x' + path, { method: 'POST', body: JSON.stringify(body) })); return { status: r.status, ...(await r.json()) }; };
let n = 0; const aid = () => 'o' + (++n) + hex(3);
const V = (p, actions = [], extra = {}) => post(vault, '/api/vault', { ...p, actions, ...extra });
const R = (p, action, body = {}) => post(run, '/api/run', { ...p, action, ...body });
const L0 = { levels: { jet: 0, magnet: 0, shield: 0, boots: 0 }, mult: 1 };
function play(seed, mode, opts, skill = .7, maxTicks = 60 * 900) {
  const st = C.createGame(seed, mode, opts), think = makeBot(skill, 5);
  while (!st.over && st.tick < maxTicks) { const c = think(st); if (c) C.input(st, c); C.step(st); st.events.length = 0; }
  return st;
}
const runAct = (st, seed, mode, extra = {}) => ({ id: aid(), t: 'run', mode, seed, moves: st.inputs, score: st.score, coinRev: 0, quit: false, period: mode === 'daily' ? C.dayKey(new Date(NOW)) : mode === 'tournament' ? C.weekKey(new Date(NOW)) : 'all', ...extra });
const H = st => Math.floor(st.maxY / 10);

// ---------- 1) Online gestartet, Netz weg, Stunden später hochgeladen → gewertet (früher: „Zeitlupe“ abgelehnt, Rekord weg) ----------
const A = P(); await V(A);
let sd = (await R(A, 'seed')).seed, tk = hex(12);
t((await R(A, 'begin', { id: tk, mode: 'endless', seed: sd, opts: L0 })).ok, 'Start mit Ticket');
let st = play(sd, 'endless', L0); const playMs = st.tick / 60 * 1000;
NOW += playMs + 1000;            // Lauf zu Ende (auf dem Gerät)
const late = 5 * 3600e3; NOW += late;   // 5 Stunden kein Netz
let a = runAct(st, sd, 'endless', { ticket: tk, age: late });
let r = await V(A, [a]);
t(r.results[a.id].ok && r.results[a.id].res.rank === 1, 'Lauf 5 h später hochgeladen: gewertet und in der Rangliste: ' + JSON.stringify(r.results[a.id]).slice(0, 120));
t(r.econ.bestH === H(st), 'Rekord steht auf dem Server: ' + r.econ.bestH + ' / ' + H(st));
// ohne Altersangabe (alte App) bleibt die Zeitlupen-Prüfung wie bisher
sd = (await R(A, 'seed')).seed; tk = hex(12); NOW += 3000;
await R(A, 'begin', { id: tk, mode: 'endless', seed: sd, opts: L0 });
st = play(sd, 'endless', L0); NOW += st.tick / 60 * 1000 * 4 + 30 * 60e3;
a = runAct(st, sd, 'endless', { ticket: tk });
r = await V(A, [a]);
t(!r.results[a.id].ok && r.results[a.id].why === 'slow', 'echte Zeitlupe (sofort hochgeladen) wird weiter erkannt');
// Ticket älter als 3 h, aber jünger als eine Woche → gilt noch
const L1 = { ...L0, mult: r.econ.mult };   // der Multiplikator kann durch erfüllte Missionen schon gestiegen sein
sd = (await R(A, 'seed')).seed; tk = hex(12); NOW += 3000;
await R(A, 'begin', { id: tk, mode: 'endless', seed: sd, opts: L1 });
st = play(sd, 'endless', L1); NOW += st.tick / 60 * 1000 + 2 * 86400e3;
a = runAct(st, sd, 'endless', { ticket: tk, age: 2 * 86400e3 });
r = await V(A, [a]);
t(r.results[a.id].ok && r.results[a.id].res.ranked === true, "zwei Tage offline: Lauf zählt mit Rangliste " + JSON.stringify((({ ok, err, why, res }) => ({ ok, err, why, rank: res?.rank, ranked: res?.ranked, offline: res?.offline, late: res?.late }))(r.results[a.id])));

// ---------- 2) Offline gestartet: Gerät kennt die nächsten Server-Welten ----------
const B = P(); const loc0 = (await V(B)).econ;   // wie das Gerät: Läufe werden offline lokal angewendet (Multiplikator kann steigen)
const dev = { ...loc0 }; E.ensure(dev);
const devOpts = () => ({ levels: { ...dev.levels }, mult: dev.mult });
const devPlay = w => { const o = devOpts(), g = play(w, 'endless', o); E.apply(dev, { t: 'run', mode: 'endless', coinRev: 0, quit: false }, { run: g }); return g; };
const s = await R(B, 'seed');
t(Array.isArray(s.pool) && s.pool.length === 3 && s.pool[0] === s.seed, 'Server gibt 3 kommende Welten (vorderste = seed)');
t(JSON.stringify((await R(B, 'seed')).pool) === JSON.stringify(s.pool), 'Reihenfolge bleibt gleich (kein Durchprobieren)');
const runs = s.pool.map(w => { const g = devPlay(w); NOW += g.tick / 60 * 1000 + 5000; return { g, w }; });
const loc = devPlay('e' + hex(5)); NOW += loc.tick / 60 * 1000 + 5000;   // 4. Lauf: keine Server-Welt mehr übrig
NOW += 3600e3;
const acts = [...runs.map(({ g, w }) => runAct(g, w, 'endless', { ticket: hex(12), age: 3600e3 })), runAct(loc, loc.seed || 'e' + hex(5), 'endless')];
acts[3].seed = loc.seed;
r = await V(B, acts);
t(acts.slice(0, 3).every(x => r.results[x.id].ok && r.results[x.id].res.ranked === true), '3 Offline-Läufe auf Server-Welten: alle in der Rangliste ' + JSON.stringify(acts.map(x => (({ ok, err, res }) => ({ ok, err, rank: res?.rank, ranked: res?.ranked, offline: res?.offline }))(r.results[x.id]))));
t(r.results[acts[3].id].ok && r.results[acts[3].id].res.offline === true, '4. Lauf (eigene Welt): gespeichert, ohne Rangliste');
const best = Math.max(...runs.map(x => H(x.g)), H(loc));
t(r.econ.bestH === best, 'bester Offline-Rekord bleibt erhalten: ' + r.econ.bestH + ' / ' + best);
const s2 = await R(B, 'seed');
t(!s.pool.includes(s2.seed) && s2.pool.length === 3, 'verbrauchte Welten kommen nicht wieder');
// Reihenfolge: eine spätere Welt vorziehen geht nicht
const C2 = P(); await V(C2);
const pc = (await R(C2, 'seed')).pool;
let g = play(pc[1], 'endless', L0); NOW += g.tick / 60 * 1000 + 5000;
a = runAct(g, pc[1], 'endless'); r = await V(C2, [a]);
t(r.results[a.id].ok && r.results[a.id].res.offline === true, 'Welt außer der Reihe: zählt, aber ohne Rangliste');
t((await R(C2, 'seed')).seed === pc[0], 'vorderste Welt bleibt gültig');
// Online-Start nach Offline-Läufen: nimmt die nächste Welt
NOW += 5000;
t((await R(B, 'begin', { id: hex(12), mode: 'endless', seed: s2.seed, opts: L0 })).ok, 'danach normal online weiter');

// ---------- 3) Tages-Run und Turnier ohne Netz ----------
const D = P(); await V(D);
const ds = C.seedFor('daily', C.dayKey(new Date(NOW)));
g = play(ds, 'daily', {}); NOW += g.tick / 60 * 1000 + 600e3;
a = runAct(g, ds, 'daily', { age: 600e3 }); r = await V(D, [a]);
t(r.results[a.id].ok && r.results[a.id].res.ranked === true && r.results[a.id].res.rank === 1, 'Tages-Run offline gespielt: in der Tageswertung ' + JSON.stringify((({ ok, err, why, res }) => ({ ok, err, why, rank: res?.rank, ranked: res?.ranked, offline: res?.offline, late: res?.late }))(r.results[a.id])));
const ts = C.seedFor('tournament', C.weekKey(new Date(NOW)));
const tacts = []; for (let k = 0; k < 7; k++) { const gg = play(ts, 'tournament', {}, .6 + k * .04); NOW += gg.tick / 60 * 1000 + 5000; tacts.push(runAct(gg, ts, 'tournament')); }
r = await V(D, tacts);
const ranked = tacts.filter(x => r.results[x.id].ok && r.results[x.id].res.ranked === true).length;
t(ranked === 6 && tacts.every(x => r.results[x.id].ok), 'Turnier offline: Versuche zählen wie online (' + ranked + ' gewertet), Rest gespeichert ' + JSON.stringify(tacts.map(x => (({ ok, err, res }) => ({ ok, err, rank: res?.rank, ranked: res?.ranked, offline: res?.offline }))(r.results[x.id]))));
a = runAct(g, ds, 'daily', { period: '2000-01-01' }); r = await V(D, [a]);
t(r.results[a.id].ok && r.results[a.id].res.offline === true, 'Tages-Run von einem vergangenen Tag: gespeichert, ohne Wertung');

// ---------- 4) Tagesgrenze für Offline-Läufe: Lauf wartet bis morgen statt zu verschwinden ----------
const F = P(); await V(F);
let lim = null; for (let k = 0; k < E.OFFLINE.runs + 1; k++) { const w = 'eoff' + k + hex(2), gg = play(w, 'endless', {}, .8, 60 * 20); NOW += 5000; const x = runAct(gg, w, 'endless'); r = await V(F, [x]); if (!r.results[x.id].ok) lim = r.results[x.id]; }
t(lim && lim.err === 'offline-limit' && lim.retry === true, 'über der Tagesgrenze: Lauf bleibt vorgemerkt (retry)');

console.log(bad ? `Offline: ${bad} FEHLER, ${ok} ok` : `Offline: alle ${ok} Prüfungen ok`);
if (bad) process.exitCode = 1;
