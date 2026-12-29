// Game Center und App-Store-Events: node scripts/test-gamecenter.mjs
import fs from 'node:fs';
import * as M from '../www/meta.js';
import * as E from '../www/economy.js';
import { GC_POINTS, PLAY_ID, gcProgress, linkTarget } from '../www/gamecenter.js';
import { weekKey } from '../www/core.js';
let bad = 0; const t = (ok, what) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FEHLER ') + what); };
const P = Object.values(GC_POINTS), ids = M.ACH.map(a => a.id);
t(P.reduce((a, b) => a + b, 0) === 1000, 'Punkte zusammen genau 1.000'); t(P.every(p => p >= 1 && p <= 100), 'je Erfolg 1–100 Punkte'); t(Object.keys(GC_POINTS).every(k => ids.includes(k)), 'jeder Game-Center-Erfolg existiert im Spiel');
t(Object.keys(GC_POINTS).every(k => /^Cgg[\w-]{13}$/.test(PLAY_ID[k])) && new Set(Object.values(PLAY_ID)).size === 36, 'jeder Erfolg hat eine eigene Google-Kennung');
const fresh = () => { const s = {}; E.ensure(s); E.housekeeping(s); return s; };
let s = fresh(); t(gcProgress(s).length === 0, 'neuer Spieler: nichts zu melden');
s.tot.best = 750; M.achCheck(s); const g = Object.fromEntries(gcProgress(s).map(x => [x.id, x.pct]));
t(g['sky.best0'] === 100 && g['sky.best1'] === 75, 'erreicht = 100, sonst Fortschritt'); s = fresh(); s.tot.best = 500; t(gcProgress(s).find(x => x.id === 'sky.best0').pct === 99, '100 erst, wenn das Spiel den Erfolg vergeben hat');
t(linkTarget('skyrush://event/duell') === 'duell' && linkTarget('skyrush://event/cup?x=1') === 'cup' && !linkTarget('https://event/duell') && !linkTarget('skyrush://konto/duell'), 'Event-Links');
// Aktionen: vorher, während, danach
const real = Date.now, at = iso => { Date.now = () => Date.parse(iso); };
const run = { maxY: 2000, coins: 0, score: 1, stats: { drones: 0, gems: 0, rushes: 0, springs: 0, slams: 0 }, checkpoints: 0, continuesUsed: 0, deaths: 0, cause: 'time' };
const duel = (iso, kind, place = 1) => { at(iso); const x = fresh(), r = E.apply(x, { t: 'duel', kind, place, n: 4 }, { run }); return [r.bonus, r.se.pts]; };
t(duel('2027-01-14T23:59:59Z', 'live')[0] === 120, 'vor dem Duell-Wochenende: normaler Preis');
const a = duel('2027-01-14T12:00:00Z', 'live'), b = duel('2027-01-15T00:00:00Z', 'live'), c = duel('2027-01-17T23:59:59Z', 'live', 4), d = duel('2027-01-18T00:00:00Z', 'live');
t(b[0] === 240 && b[1] === a[1] * 2, `Duell-Wochenende: Münzen und Saisonpunkte doppelt (${a} → ${b})`); t(c[0] === 40, 'auch Platz 4 doppelt'); t(d[0] === 120, 'nach dem Ende wieder normal'); t(duel('2027-01-16T10:00:00Z', 'train')[0] === 40, 'Training bleibt normal');
Date.now = real;
t(M.tourPrizes('2027-W03')[0].coins === 6000 && M.tourPrizes('2027-W04')[0].coins === 3000 && M.TOUR_PRIZES[0].coins === 3000, 'Kometen-Cup: Münzpreise doppelt, nur in dieser Woche');
s = fresh(); const c0 = s.coins, w = E.tourGrant(s, 1, '2027-W03'); t(w.coins === 6000 && s.coins === c0 + 6000, 'Server zahlt den doppelten Preis aus');
// App-Store-Texte passen zu den Terminen im Spiel
const ev = JSON.parse(fs.readFileSync('store/appstore/events.json', 'utf8'));
t(ev.every(e => Object.keys(e.loc).length === 11 && Object.values(e.loc).every(l => l.name.length <= 30 && l.short.length <= 50 && l.long.length <= 120)), 'Event-Texte: 11 Sprachen, Längen passen');
t(ev.every(e => { const h = (Date.parse(e.end) - Date.parse(e.start)) / 36e5; return h >= .25 && h <= 31 * 24; }), 'Event-Dauer höchstens 31 Tage');
const D = M.EVENTS.find(e => e.kind === 'duel'), C = M.EVENTS.find(e => e.kind === 'tour');
t(Date.parse(ev[0].start) === Date.parse(D.from) && Date.parse(ev[0].end) === Date.parse(D.to), 'Duell-Wochenende: Store und Spiel gleich');
t(weekKey(new Date(ev[1].start)) === C.week && weekKey(new Date(Date.parse(ev[1].end) - 1)) === C.week && weekKey(new Date(ev[1].end)) !== C.week, 'Kometen-Cup: genau diese Turnierwoche');
t(M.SEASON_NAMES[M.seasonIndex('2027-02')] === 'Polarlicht-Saison' && M.SEASON_NAMES[M.seasonIndex('2027-01')] === 'Kometen-Saison', 'Saison-Namen passen zu den Monaten');
const keys = ['Duell-Wochenende', 'Kometen-Cup', 'Polarlicht-Saison', 'Kometen-Saison', 'Doppelte Preise'];
t(['en', 'es', 'fr', 'it', 'pt', 'tr', 'pl', 'id', 'ja', 'ko'].every(l => { const x = JSON.parse(fs.readFileSync(`www/lang/${l}.json`, 'utf8')); return keys.every(k => x[k]); }), 'neue Texte im Spiel übersetzt');
console.log(bad ? `${bad} Fehler` : 'alles ok'); process.exit(bad ? 1 : 0);
