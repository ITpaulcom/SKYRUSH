// GET  /api/player?check=Name&uid=…                          → { free, why, suggest }
// POST /api/player  { uid, secret, name?, country?, avatar? }  → Profil anlegen, lesen oder ändern
import { json, preflight, auth, update, store, cleanCountry, validUid } from '../lib/db.mjs';
import { checkName, rename, onBoards } from '../lib/names.mjs';
import { parseAvatar, makeAvatar, isAutoName } from '../../www/profile.js';
import { styleItem } from '../../www/economy.js';

// Figur, Hut und Gesicht müssen dem Spieler gehören
async function ownAvatar(uid, raw) {
  const a = parseAvatar(raw); if (!a) return null;
  if (a.t === 'f') return makeAvatar(a);
  const v = await store().get(`vault/${uid}`, { type: 'json' }), s = (v && v.s) || {};
  if (a.ch !== 'hops' && !(s.owned || []).includes(a.ch)) return null;
  for (const [k, d] of [['hat', 'none'], ['face', 'happy']]) if (a[k] !== d && !(styleItem(`${k}:${a[k]}`) && (s.ownedStyle || []).includes(`${k}:${a[k]}`))) a[k] = d;
  return makeAvatar(a);
}

export default async req => {
  const pre = preflight(req); if (pre) return pre;
  if (req.method === 'GET') {
    const q = new URL(req.url).searchParams, name = q.get('check'), uid = q.get('uid');
    if (!name || name.length > 60) return json({ error: 'params' }, 400);
    try { return json(await checkName(validUid(uid) ? uid : '', name), 200, { 'Cache-Control': 'no-store' }); } catch { return json({ error: 'busy' }, 503); }
  }
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const b = await req.json().catch(() => ({})) || {};
  let p = await auth(b.uid, b.secret);
  if (!p) return json({ error: 'auth' }, 401);
  try {
    if (b.name !== undefined && b.name !== p.name) {
      const r = await rename(b.uid, p, b.name);
      if (r.error) return json({ error: r.error === 'taken' ? 'taken' : 'name', why: r.error, suggest: r.suggest || [], name: p.name }, r.error === 'taken' ? 409 : 400);
      p = { ...p, name: r.name }; delete p.renamed;
    }
    const set = {};
    if (b.country !== undefined) { const c = cleanCountry(b.country); if (c !== (p.country ?? null)) set.country = c; }
    if (b.avatar !== undefined) { const a = await ownAvatar(b.uid, b.avatar); if (!a) return json({ error: 'avatar' }, 400); if (a !== p.avatar) set.avatar = a; }
    if (b.seen && p.renamed) set.renamed = undefined;
    if (Object.keys(set).length) {
      p = await update(`players/${b.uid}`, cur => (cur ? { ...cur, ...set, updated: Date.now() } : undefined)) || p;
      if (set.country !== undefined || set.avatar) await onBoards(cur => { const e = cur.entries.find(x => x.u === b.uid); if (!e) return false; e.c = p.country; if (p.avatar) e.a = p.avatar; return true; });
    }
  } catch (e) { if (e.message === 'busy') return json({ error: 'busy' }, 503); throw e; }
  return json({ ok: true, name: p.name, auto: isAutoName(p.name), country: p.country || null, avatar: p.avatar || null, ...(p.renamed ? { renamed: p.renamed } : {}) });
};
export const config = { path: '/api/player' };
