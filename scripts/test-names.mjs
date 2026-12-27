// Test: Jeden Namen gibt es nur einmal, Profilbilder, Umstellung vorhandener Spieler, Ranglisten.
import player from '../netlify/functions/player.mjs';
import vault from '../netlify/functions/vault.mjs';
import leaderboard from '../netlify/functions/leaderboard.mjs';
import { ensureNames, rename, __reset } from '../netlify/lib/names.mjs';
import { sha256 } from '../netlify/lib/db.mjs';
import { parseAvatar, FLAGS, nameKey, cleanName, defaultAvatar } from '../www/profile.js';
import { dayKey } from '../www/core.js';
import { __data } from './mock/blobs.mjs';
import fs from 'node:fs';
let ok = 0, bad = 0; const t = (c, m) => { if (c) ok++; else { bad++; console.log('✖', m); } };
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const P = () => ({ uid: crypto.randomUUID(), secret: hex(20) });
const wrap = async r => ({ status: r.status, ...(await r.json()) });
const post = async (p, body = {}) => wrap(await player(new Request('http://x/api/player', { method: 'POST', body: JSON.stringify({ ...p, ...body }) })));
const check = async (n, uid = '') => wrap(await player(new Request('http://x/api/player?check=' + encodeURIComponent(n) + '&uid=' + uid)));
const get = k => __data.get(k)?.val, put = (k, v) => __data.set(k, { val: v, etag: 'x' + Math.random() });

// ---------- Umstellung: vorhandene Spieler mit doppelten Namen ----------
const old = [P(), P(), P(), P(), P()], names = ['Paul', 'paul', 'Paul2', 'P a u l', 'ITpaul'];
for (let i = 0; i < 5; i++) put('players/' + old[i].uid, { hash: await sha256(old[i].secret), name: names[i], country: 'DE', created: 1000 + i });
put('boards/endless/all', { entries: old.map((o, i) => ({ u: o.uid, n: names[i], c: 'DE', s: 900 - i, h: 900 - i, at: 1 })) });
await Promise.all([ensureNames(), ensureNames()]);
const nn = old.map(o => get('players/' + o.uid).name);
t(nn[0] === 'Paul', 'ältestes Konto behält den Namen: ' + nn[0]);
t(nn[2] === 'Paul2', 'echter Paul2 bleibt: ' + nn[2]);
t(new Set(nn.map(nameKey)).size === 5, 'alle Namen eindeutig: ' + nn.join(', '));
t(get('players/' + old[1].uid).renamed === 'paul', 'umbenannter Spieler ist vermerkt');
t(get('boards/endless/all').entries.every((e, i) => e.n === nn[i]), 'Rangliste zeigt die neuen Namen');
t(get('names/_ready') && !get('names/_lock'), 'Register fertig');
let r = await post(old[1]); t(r.renamed === 'paul' && r.name === nn[1], 'Spieler erfährt von der Umbenennung');
r = await post(old[1], { seen: true }); t(!r.renamed && !(await post(old[1])).renamed, 'Hinweis nur einmal');

// ---------- Neue Spieler ----------
const a = P(), b = P();
r = await post(a); t(r.ok && r.auto && /^Spieler[0-9A-F]{6}$/.test(r.name), 'neuer Spieler bekommt Übergangsnamen');
t((await post({ uid: a.uid, secret: hex(20) })).status === 401, 'falsches Geheimnis');
r = await check('Lena'); t(r.free, 'Lena ist frei');
r = await post(a, { name: 'Lena', country: 'DE' }); t(r.ok && r.name === 'Lena' && !r.auto && r.country === 'DE', 'Lena belegt');
for (const x of ['Lena', 'LENA', ' l e n a ', 'Le-na', 'Le_na', 'le.na', 'Ｌena']) { r = await post(b, { name: x }); t(r.status === 409 && r.error === 'taken' && r.suggest.length > 0, 'vergeben: ' + x); }
for (const s of r.suggest) t((await check(s)).free, 'Vorschlag ist frei: ' + s);
t((await check('Lena')).free === false && (await check('Lena', a.uid)).free === true, 'eigener Name zählt als frei');
r = await post(a, { name: 'LENA' }); t(r.ok && r.name === 'LENA', 'eigene Schreibweise ändern');
r = await post(a, { name: 'Lena Sky' }); t(r.ok && (await check('Lena')).free, 'alter Name wird frei');
r = await post(b, { name: 'Lena' }); t(r.ok, 'freier Name kann genommen werden');
for (const x of ['ab', '  ', '!!!', '. -']) t((await post(b, { name: x })).status === 400, 'zu kurz: ' + JSON.stringify(x));
for (const x of ['Admin', 'IT-Paul', 'Sky Duell', 'Spieler12AB']) t((await post(b, { name: x })).why === 'reserved', 'geschützt: ' + x);
t(cleanName('<b>Max</b> 💥 Müller!') === 'bMaxb Müller', 'Sonderzeichen raus: ' + cleanName('<b>Max</b> 💥 Müller!'));
// Zwei gleichzeitig: genau einer gewinnt
const many = Array.from({ length: 8 }, P); await Promise.all(many.map(p => post(p)));
const race = await Promise.all(many.map(p => post(p, { name: 'Turbo' }))); t(race.filter(x => x.ok).length === 1, 'gleichzeitig: genau einer bekommt den Namen: ' + race.filter(x => x.ok).length);
r = await rename(b.uid, get('players/' + b.uid), 'ITpaul', { force: true }); t(r.ok || r.error === 'taken', 'Zentrale darf geschützte Namen vergeben');

// ---------- Profilbild ----------
t(FLAGS.length > 240 && FLAGS.every(f => fs.existsSync(new URL(`../www/flags/${f}.svg`, import.meta.url))), 'alle Flaggen liegen bei: ' + FLAGS.length);
t(parseAvatar('f:de').cc === 'de' && !parseAvatar('f:zz') && !parseAvatar('c:gibtsnicht:0') && !parseAvatar('c:hops:99') && !parseAvatar('c:__proto__:1') && !parseAvatar('<img>') && !parseAvatar(null), 'nur gültige Bilder');
t(defaultAvatar('FR') === 'f:fr' && defaultAvatar(null).startsWith('c:hops'), 'Standardbild');
put('boards/daily/' + dayKey(), { entries: [{ u: a.uid, n: 'Lena Sky', c: 'DE', s: 5, h: 5, at: 1 }] });
r = await post(a, { avatar: 'f:jp' }); t(r.avatar === 'f:jp', 'Flagge gewählt');
let lb = await wrap(await leaderboard(new Request('http://x/api/leaderboard?mode=daily&period=' + dayKey() + '&uid=' + a.uid)));
t(lb.top[0].avatar === 'f:jp' && lb.top[0].name === 'Lena Sky', 'Rangliste zeigt das Bild');
t((await post(a, { avatar: 'f:xx' })).status === 400, 'unbekannte Flagge');
t((await post(a, { avatar: 'c:aurum:2:none:happy' })).status === 400, 'Figur, die man nicht hat');
r = await post(a, { avatar: 'c:hops:2:crown:stars' }); t(r.avatar === 'c:hops:2:none:happy', 'nicht gekaufter Hut wird weggelassen: ' + r.avatar);
put('vault/' + a.uid, { s: { owned: ['hops', 'aurum'], ownedStyle: ['hat:crown', 'face:stars'] } });
r = await post(a, { avatar: 'c:aurum:2:crown:stars' }); t(r.avatar === 'c:aurum:2:crown:stars', 'eigene Figur mit Hut und Gesicht: ' + r.avatar);
const v = await wrap(await vault(new Request('http://x/api/vault', { method: 'POST', body: JSON.stringify({ ...b, actions: [] }) })));
t(v.me && v.me.name && v.me.auto === false, 'Abgleich liefert das Profil mit');
// Speicher leer → Register baut sich auch ohne Spieler auf
__reset(); __data.clear(); r = await post(P(), { name: 'Erste' }); t(r.ok, 'leerer Speicher');
console.log(`Namen & Profil: ${bad ? bad + ' fehlgeschlagen, ' : 'alle '}${ok} Prüfungen ok`); process.exit(bad ? 1 : 0);
