// SKY DUELL – Erinnerungen (nur Android- und iPhone-App)
// Läuft komplett auf dem Gerät: Die App plant beim Verlassen ein paar Erinnerungen im Voraus. Kein Server, kein Konto, keine Daten.
// Regeln: nur nach einem Ja im Spiel UND im System · höchstens eine am Tag · nur tagsüber · wer nicht spielt, bekommt nach
// einer Woche keine mehr · jedes Thema einzeln abschaltbar · keine Drohungen („du verlierst …“), nur was wirklich bereitliegt.
import * as M from './meta.js';
import * as C from './core.js';

const KEY = 'skyrush.notify.v1', BASE = 7100, MAX = 16, HOUR = 18, DAY = 864e5;
export const TOPICS = ['daily', 'tour', 'season'];
const DAILY_AFTER = [1, 2, 4, 7];   // Tage nach dem letzten Besuch – danach Ruhe

// ---------- Plan (reine Rechnung, ohne Gerät – geprüft in scripts/test-notify.mjs) ----------
const at = (now, days, h) => { const d = new Date(now); d.setDate(d.getDate() + days); d.setHours(h, 0, 0, 0); return d.getTime(); };
const localDay = t => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
// Zeitpunkt vor einem Ende: möglichst 18 Uhr Ortszeit, sonst mindestens „lead“ Stunden vorher – und nie nachts
function before(end, lead) {
  const d = new Date(end - lead * 36e5), h = d.getHours();
  if (h >= HOUR) d.setHours(HOUR, 0, 0, 0); else if (h < 10) { d.setDate(d.getDate() - 1); d.setHours(HOUR, 0, 0, 0); }
  return d.getTime();
}
export function plan(save, pref, now = Date.now()) {
  if (!pref.on) return [];
  const out = [], add = (t, x) => { if (t > now + 36e5 && !out.some(o => localDay(o.at) === localDay(t))) out.push({ at: t, ...x }); };
  // 1. Turnier: am Sonntag, solange es noch läuft – nur wenn man diese Woche mitmacht
  if (pref.tour !== false && save.tour?.period === C.weekKey(new Date(now)) && save.tour.used > 0)
    add(before(M.tourEnd(new Date(now)), 5), { go: 'cup', title: 'Wochenturnier', body: 'Das Turnier endet bald. Schau, auf welchem Platz du stehst!' });
  // 2. Saison: zwei Tage vor Schluss (nur wenn man Punkte hat), neue Saison am Monatsanfang
  if (pref.season !== false) {
    const d = new Date(now), end = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
    if (save.season?.key === M.seasonKey(d) && save.season.pts > 0) {
      add(before(end - 2 * DAY, 5), { go: 'saison', title: 'Saison', body: 'Die Saison endet in wenigen Tagen. Hol dir deine Belohnungen!' });
      const s = new Date(end + 12 * 36e5); s.setHours(HOUR, 0, 0, 0); add(s.getTime(), { go: 'saison', title: 'Neue Saison', body: 'Eine neue Saison hat begonnen – mit 100 frischen Stufen.' });
    }
  }
  // 3. Tagesbelohnung und Gratis-Dreh
  if (pref.daily !== false) for (const n of DAILY_AFTER) add(at(now, n, HOUR), n === 1
    ? { go: 'belohnung', title: 'Tagesbelohnung', body: 'Deine Tagesbelohnung und ein Gratis-Dreh am Glücksrad liegen bereit.' }
    : { go: 'belohnung', title: 'Sky Duell', body: 'Eine Belohnung wartet auf dich. Lust auf eine Runde?' });
  return out.sort((a, b) => a.at - b.at).slice(0, MAX);
}

// ---------- Gerät ----------
const cap = typeof window === 'undefined' ? null : window.Capacitor;
const plug = cap?.isNativePlatform?.() ? (cap.Plugins?.LocalNotifications || cap.registerPlugin?.('LocalNotifications')) : null;
const load = () => { try { return { on: false, asked: 0, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { on: false, asked: 0 }; } };
let pref = load(), getSave = () => ({}), t = s => s, busy = null, again = false;
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch {} };
const IDS = Array.from({ length: MAX }, (_, i) => ({ id: BASE + i }));

async function sync() {
  if (!plug) return;
  if (busy) { again = true; return busy; }
  busy = (async () => {
    do {
      again = false;
      await plug.cancel({ notifications: IDS });
      if (pref.on && (await plug.checkPermissions()).display !== 'granted') continue;   // im System abgeschaltet: nichts planen
      const list = plan(getSave(), pref); if (!list.length) continue;
      await plug.schedule({ notifications: list.map((n, i) => ({ id: BASE + i, title: t(n.title), body: t(n.body), channelId: 'erinnerung', isExactNotification: false, schedule: { at: new Date(n.at) }, extra: { go: n.go } })) });
    } while (again);
  })().catch(() => {}).finally(() => { busy = null; });
  return busy;
}
export const Notify = {
  get available() { return !!plug; },
  get pref() { return pref; },
  // Einmal beim Start: getSave liefert den Spielstand, tr übersetzt, go öffnet das passende Fenster
  init(get, tr, go) {
    getSave = get; t = tr; if (!plug) return;
    try { plug.addListener('localNotificationActionPerformed', a => { const k = a?.notification?.extra?.go; if (k) go(k); }); } catch {}
    Promise.resolve(plug.createChannel?.({ id: 'erinnerung', name: tr('Erinnerungen'), importance: 3, visibility: 1 })).catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) plug.removeAllDeliveredNotifications?.()?.catch?.(() => {}); sync(); });
    sync();
  },
  // Einschalten: fragt das System (iPhone zeigt die Frage nur ein einziges Mal). → true / false
  async enable() {
    if (!plug) return false;
    let p = 'denied'; try { p = (await plug.checkPermissions()).display; if (p !== 'granted') p = (await plug.requestPermissions()).display; } catch {}
    pref.on = p === 'granted'; pref.asked = Date.now(); store(); await sync(); return pref.on;
  },
  async disable() { pref.on = false; store(); await sync(); },
  topic(k, v) { pref[k] = v; store(); sync(); },
  async blocked() { try { return !!plug && pref.on && (await plug.checkPermissions()).display !== 'granted'; } catch { return false; } },
  // Einmalige Frage im Spiel – erst ab dem zweiten Tag, nie beim ersten Start
  shouldAsk(save) { return !!plug && !pref.on && !pref.asked && (save.streak?.count || 0) >= 2; },
  asked() { pref.asked = Date.now(); store(); },
  sync,
};
