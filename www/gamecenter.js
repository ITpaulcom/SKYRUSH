// SKY DUELL – Game Center (nur iPhone/iPad): Erfolge des Spiels an Apple melden. Und Links aus App-Store-Events annehmen.
// Gegenstück: ios/App/App/SkyNative.swift. Überall sonst (Web, Android, Windows, Portale) macht dieses Modul nichts.
import { ACH, achProgress } from './meta.js';

// Welche Erfolge es in Game Center gibt und wie viele Punkte sie bringen (Apple: höchstens 100 je Erfolg, 1.000 insgesamt).
// Die Kennung in App Store Connect ist 'sky.' + Name des Erfolgs. Nie umbenennen: Was Spieler einmal haben, hängt daran.
export const GC_POINTS = {
  best0: 5, best1: 10, best2: 20, best3: 30, leg0: 40, leg1: 60, leg2: 80, leg3: 100,
  dul0: 5, dul1: 20, dul2: 40, chp0: 10, chp1: 30, chp2: 60, chp3: 100,
  run0: 5, run1: 15, run2: 40, star0: 5, star1: 15, star2: 40, dro0: 5, dro1: 15, dro2: 30,
  coin0: 5, coin1: 10, coin2: 30, rush0: 5, rush1: 10, rush2: 30, col0: 5, col1: 15, col2: 30, sea0: 10, sea1: 20, sea2: 50,
};
export const gcId = id => 'sky.' + id;
const LIST = ACH.filter(a => GC_POINTS[a.id]);

// Stand für Apple: erreichte Erfolge zählen 100, sonst der Fortschritt (höchstens 99, bis das Spiel den Erfolg selbst vergibt)
export const gcProgress = save => LIST.map(a => ({ id: gcId(a.id), pct: save.ach[a.id] ? 100 : Math.min(99, Math.floor(achProgress(save, a) * 100)) })).filter(x => x.pct > 0);

const cap = typeof window === 'undefined' ? null : window.Capacitor;
const plug = cap && cap.isNativePlatform?.() && cap.getPlatform?.() === 'ios' ? cap.Plugins?.SkyNative : null;
export const GameCenter = {
  available: !!plug, auth: false,
  _sent: {}, _busy: false, _again: null, _change: () => {},
  async init(getSave, onChange = () => {}) {
    if (!plug) return;
    this._change = onChange;
    const set = s => { const was = this.auth; this.auth = !!(s && s.auth); if (this.auth && !was) { this._sent = {}; this.sync(getSave()); } if (was !== this.auth) onChange(this.auth); };
    try { plug.addListener('gcAuth', set); set(await plug.gcStatus()); } catch {}
  },
  // Nach jeder Belohnung aufrufen: schickt nur, was sich geändert hat. Der erste Abgleich läuft still, danach zeigt Apple sein Banner.
  async sync(save) {
    if (!plug || !this.auth) return;
    if (this._busy) { this._again = save; return; }
    const first = !Object.keys(this._sent).length, list = gcProgress(save).filter(x => x.pct > (this._sent[x.id] || 0));
    if (!list.length) return;
    this._busy = true;
    try { await plug.gcReport({ list, banner: !first }); for (const x of list) this._sent[x.id] = x.pct; } catch {}   // offline: beim nächsten Mal wieder
    this._busy = false;
    const again = this._again; this._again = null; if (again) this.sync(again);
  },
  async show() { try { return !!(await plug.gcShow()).shown; } catch { return false; } },
};

// skyrush://event/duell → 'duell'. Bekannte Ziele: duell, cup, saison, tagesrun, erfolge
export const linkTarget = url => { const m = /^skyrush:\/\/event\/([a-z]+)\/?(?:[?#].*)?$/i.exec(url || ''); return m ? m[1].toLowerCase() : ''; };
export async function onEventLink(go) {
  if (!plug) return;
  const take = async () => { try { const t = linkTarget((await plug.takeLink()).url); if (t) go(t); } catch {} };
  try { plug.addListener('link', take); } catch {}
  take();
}
