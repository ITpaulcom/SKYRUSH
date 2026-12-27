// Spielernamen: Jeden Namen gibt es nur einmal. Register im Speicher: names/<Prüfsumme des Namens> → { u, n, at }
// Beim ersten Zugriff werden vorhandene Spieler eingetragen (ältestes Konto behält den Namen, Doppelte bekommen eine Zahl).
import { store, update, sha256 } from './db.mjs';
import { cleanName, nameKey, isAutoName } from '../../www/profile.js';
import { dayKey, weekKey } from '../../www/core.js';

const READY = 'names/_ready', LOCK = 'names/_lock';
const RESERVED = new Set(['admin', 'administrator', 'moderator', 'mod', 'support', 'system', 'itpaul', 'skyduell', 'skyduel', 'skyrush', 'myskyrush', 'offiziell', 'official', 'spieler', 'player', 'du', 'you', 'bot']);
const keyOf = async n => 'names/' + (await sha256(nameKey(n))).slice(0, 40);
let ready = false;
export const __reset = () => { ready = false; };

export function nameProblem(raw) {
  const n = cleanName(raw), k = nameKey(n);
  if (n.length < 3 || k.length < 3) return 'short';
  if (RESERVED.has(k) || /^spieler[0-9a-f]{4,6}$/.test(k)) return 'reserved';
  return '';
}

// Name im Register belegen. true = gehört jetzt (oder schon) diesem Spieler
async function take(uid, n, at = Date.now()) {
  let ok = false;
  await update(await keyOf(n), cur => { if (cur && cur.u !== uid) { ok = false; return undefined; } ok = true; return cur && cur.n === n ? undefined : { u: uid, n, at }; });
  return ok;
}
export async function release(uid, n) {
  if (!n) return;
  const k = await keyOf(n), cur = await store().get(k, { type: 'json' });
  if (cur && cur.u === uid) await store().delete(k);
}
const withNum = (n, i) => cleanName(n).slice(0, 16 - String(i).length) + i;
async function freeVariant(uid, n) {
  for (let i = 2; i < 100; i++) { const v = withNum(n, i); if (await take(uid, v)) return v; }
  const v = withNum(n, 100 + Math.floor(Math.random() * 900)); return (await take(uid, v)) ? v : null;
}

// Einmalig: vorhandene Spieler eintragen
export async function ensureNames() {
  if (ready) return;
  const st = store();
  if (await st.get(READY, { type: 'json' })) { ready = true; return; }
  const l = await st.setJSON(LOCK, { at: Date.now() }, { onlyIfNew: true });
  if (l.modified === false) {
    const cur = await st.get(LOCK, { type: 'json' });
    if (cur && Date.now() - cur.at < 25000) {   // ein anderer Aufruf ist gerade dabei
      for (let i = 0; i < 16; i++) { await new Promise(r => setTimeout(r, 400)); if (await st.get(READY, { type: 'json' })) { ready = true; return; } }
      throw new Error('busy');
    }
    await st.setJSON(LOCK, { at: Date.now() });
  }
  const { blobs } = await st.list({ prefix: 'players/' }), all = [];
  for (let i = 0; i < blobs.length; i += 60) all.push(...(await Promise.all(blobs.slice(i, i + 60).map(async b => [b.key.slice(8), await st.get(b.key, { type: 'json' })]))));
  const rows = all.filter(([, p]) => p && p.name && !isAutoName(p.name)).sort((a, b) => (a[1].created || 0) - (b[1].created || 0));
  const renamed = {}, seen = new Map();
  // zuerst die eindeutigen/ältesten, danach die Doppelten (damit „Paul2“ nicht einem echten Paul2 weggenommen wird)
  const later = [];
  for (const [uid, p] of rows) { const k = nameKey(p.name); if (k.length < 3 || RESERVED.has(k) || seen.has(k)) later.push([uid, p]); else seen.set(k, [uid, p]); }
  const first = [...seen.values()];
  for (let i = 0; i < first.length; i += 40) await Promise.all(first.slice(i, i + 40).map(([uid, p]) => take(uid, p.name, p.created || Date.now())));
  for (const [uid, p] of later) {
    const n = await freeVariant(uid, nameKey(p.name).length < 3 ? 'Spieler' : p.name);
    if (!n) continue;
    await update(`players/${uid}`, cur => (cur ? { ...cur, name: n, renamed: p.name, updated: Date.now() } : undefined));
    renamed[uid] = n;
  }
  if (Object.keys(renamed).length) await onBoards(cur => { let hit = false; for (const e of cur.entries) if (renamed[e.u]) { e.n = renamed[e.u]; hit = true; } return hit; });
  await st.setJSON(READY, { at: Date.now(), players: rows.length, renamed: Object.keys(renamed).length });
  await st.delete(LOCK).catch(() => {}); ready = true;
}

// Laufende Ranglisten anpassen; fn(board) gibt true zurück, wenn sich etwas geändert hat
export const onBoards = fn => Promise.all([['daily', dayKey()], ['tournament', weekKey()], ['endless', 'all']].map(([m, per]) =>
  update(`boards/${m}/${per}`, cur => (cur && fn(cur) ? cur : undefined)).catch(() => {})));

// Ist der Name frei (oder gehört er dem Spieler schon)? Sonst drei freie Vorschläge
export async function checkName(uid, raw) {
  await ensureNames();
  const n = cleanName(raw), why = nameProblem(n);
  if (why) return { free: false, why, name: n, suggest: [] };
  const cur = await store().get(await keyOf(n), { type: 'json' });
  if (!cur || cur.u === uid) return { free: true, name: n, mine: !!cur };
  return { free: false, why: 'taken', name: n, suggest: await suggest(n) };
}
async function suggest(n) {
  const base = cleanName(n), y = 10 + Math.floor(Math.random() * 90), c = ['Sky' + base, withNum(base, y), base + 'Pro', withNum(base, 100 + Math.floor(Math.random() * 900)), 'Mega' + base, withNum(base, 7)];
  const ok = [...new Set(c.map(cleanName))].filter(x => x.length <= 16 && !nameProblem(x) && nameKey(x) !== nameKey(base));
  const res = await Promise.all(ok.map(async x => (await store().get(await keyOf(x), { type: 'json' }) ? null : x)));
  return res.filter(Boolean).slice(0, 3);
}
// Name wechseln: neuen belegen, dann alten freigeben. → { ok, name } oder { error, suggest }
export async function rename(uid, player, raw, { force = false } = {}) {
  await ensureNames();
  const n = cleanName(raw), why = nameProblem(n);
  if (why && !(force && why === 'reserved')) return { error: why };
  if (!(await take(uid, n))) return { error: 'taken', suggest: await suggest(n) };
  const old = player.name;
  await update(`players/${uid}`, cur => { if (!cur) return undefined; const { renamed, ...r } = cur; return { ...r, name: n, updated: Date.now() }; });
  if (old && nameKey(old) !== nameKey(n)) await release(uid, old).catch(() => {});
  await onBoards(cur => { const e = cur.entries.find(x => x.u === uid); if (!e || e.n === n) return false; e.n = n; return true; });
  return { ok: true, name: n };
}
