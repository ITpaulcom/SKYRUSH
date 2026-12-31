// Erinnerungen: node scripts/test-notify.mjs (prüft den Plan in mehreren Zeitzonen und den Ablauf mit nachgebautem Gerät)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
if (!process.env.NTZ) { let bad = 0; for (const z of ['Europe/Berlin', 'America/Los_Angeles', 'Asia/Tokyo', 'Pacific/Auckland', 'UTC']) bad += spawnSync(process.execPath, [new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1')], { stdio: 'inherit', env: { ...process.env, TZ: z, NTZ: z } }).status ? 1 : 0; process.exit(bad ? 1 : 0); }
let bad = 0; const t = (ok, what) => { if (!ok) { bad++; console.log('FEHLER ' + process.env.NTZ + ': ' + what); } };
const calls = [], sched = new Map(); let perm = 'prompt', tapCb;
const LN = { cancel: async o => { for (const n of o.notifications) sched.delete(n.id); }, schedule: async o => { for (const n of o.notifications) sched.set(n.id, n); }, checkPermissions: async () => ({ display: perm }), requestPermissions: async () => { calls.push('frage'); perm = LN.answer; return { display: perm }; }, addListener: (e, f) => { tapCb = f; }, createChannel: async () => {}, removeAllDeliveredNotifications: async () => {}, answer: 'granted' };
const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } };
let vis; globalThis.document = { hidden: false, addEventListener: (e, f) => { vis = f; } };
globalThis.window = { Capacitor: { isNativePlatform: () => true, Plugins: { LocalNotifications: LN } } };
const M = await import('../www/meta.js'), C = await import('../www/core.js'), { plan, Notify } = await import('../www/notify.js');
const on = { on: true };
// ein ganzes Vierteljahr, alle 5 Stunden einmal „App verlassen“
for (let now = Date.UTC(2027, 0, 1); now < Date.UTC(2027, 3, 1); now += 5 * 36e5) {
  const d = new Date(now), save = { streak: { count: 5 }, tour: { period: C.weekKey(d), used: 1 }, season: { key: M.seasonKey(d), pts: 50 } }, p = plan(save, on, now);
  const days = p.map(x => new Date(x.at).toDateString());
  t(new Set(days).size === days.length, 'höchstens eine am Tag'); t(p.every(x => { const h = new Date(x.at).getHours(); return h >= 10 && h <= 18; }), 'nur tagsüber ' + p.map(x => new Date(x.at)));
  t(p.every(x => x.at > now), 'nur Zukunft'); t(p.filter(x => x.go === 'belohnung').length <= 4, 'höchstens 4 Tageserinnerungen');
  const cup = p.find(x => x.go === 'cup'); if (cup) { t(cup.at < M.tourEnd(d) - 4 * 36e5, 'Turnier läuft noch'); t(M.tourEnd(d) - cup.at < 32 * 36e5, 'Turnier: kurz vor Schluss'); }
  const end = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); for (const s of p.filter(x => x.go === 'saison')) t(s.title === 'Saison' ? end - s.at > 2 * 864e5 && end - s.at < 4 * 864e5 : s.at >= end && s.at - end < 2 * 864e5, 'Saison-Zeitpunkt ' + s.title + ' ' + (s.at - end) / 36e5);
}
const now = Date.UTC(2027, 0, 6, 12), idle = { streak: { count: 1 }, tour: { period: '', used: 0 }, season: { key: '2027-01', pts: 0 } };
t(plan(idle, on, now).length === 4 && plan(idle, on, now).at(-1).at < now + 8 * 864e5, 'nach einer Woche ist Ruhe'); t(!plan(idle, { on: false }, now).length, 'aus = nichts');
t(!plan(idle, { on: true, daily: false }, now).length, 'Thema aus = nichts'); 
// Ablauf auf dem Gerät
const save = { ...idle, streak: { count: 1 } }; let went = '';
Notify.init(() => save, s => s, k => { went = k; }); await Notify.sync();
t(!calls.length && !sched.size, 'ohne Ja: keine Systemfrage, nichts geplant'); t(!Notify.shouldAsk(save), 'am ersten Tag keine Frage'); save.streak.count = 2; t(Notify.shouldAsk(save), 'ab Tag 2 einmal fragen');
LN.answer = 'denied'; t(!(await Notify.enable()) && !sched.size, 'im System abgelehnt: nichts geplant'); t(!Notify.shouldAsk(save), 'nicht nochmal fragen');
LN.answer = 'granted'; perm = 'prompt'; t(await Notify.enable() && sched.size === 4, 'erlaubt: geplant'); t([...sched.values()].every(n => n.schedule.at instanceof Date && !n.isExactNotification && n.id >= 7100 && n.id < 7116), 'Form stimmt');
await Promise.all([Notify.sync(), Notify.sync(), Notify.sync()]); t(sched.size === 4, 'mehrfach planen verdoppelt nichts');
tapCb({ notification: { extra: { go: 'belohnung' } } }); t(went === 'belohnung', 'Antippen öffnet das Fenster'); perm = 'denied'; await Notify.sync(); t(!sched.size && await Notify.blocked(), 'im System abgeschaltet: wird erkannt'); perm = 'granted'; await Notify.sync(); await Notify.disable(); t(!sched.size, 'ausschalten löscht alles');
// alle Texte in allen Sprachen
const src = fs.readFileSync(new URL('../www/notify.js', import.meta.url), 'utf8'), txt = [...src.matchAll(/(?:title|body): '([^']+)'/g)].map(m => m[1]).filter(x => x !== 'Sky Duell');
for (const l of ['en', 'es', 'fr', 'it', 'pt', 'tr', 'pl', 'id', 'ja', 'ko']) { const d = JSON.parse(fs.readFileSync(new URL(`../www/lang/${l}.json`, import.meta.url), 'utf8')); for (const x of [...txt, 'Erinnerungen']) t(d[x], `${l}: „${x}“ fehlt`); }
if (!bad) console.log(`ok   Erinnerungen (${process.env.NTZ})`); process.exit(bad ? 1 : 0);
