// Profil: runde Flaggen und Profilbilder. Wird vom Spiel UND vom Server benutzt (gleiche Regeln auf beiden Seiten).
// Profilbild als kurzer Text:  f:de  = Flagge   ·   c:hops:3:crown:stars  = Figur : Hintergrund : Hut : Gesicht
import { CHARS } from './catalog.js';

export const FLAGS = 'ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj bl bm bn bo bq br bs bt bw by bz ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg eh er es et fi fj fk fm fo fr ga gb gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw gy hk hn hr ht hu id ie il im in io iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mf mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sj sk sl sm sn so sr ss st sv sx sy sz tc td tf tg th tj tk tl tm tn to tr tt tv tw tz ua ug us uy uz va vc ve vg vi vn vu wf ws xk ye yt za zm zw gb-eng gb-sct gb-wls eu'.split(' ');
const FSET = new Set(FLAGS);
// Hintergründe für Figuren (heller Rand oben links, dunkler unten rechts)
export const BGS = [['#FFD98A', '#FF9A5A'], ['#FFB3C7', '#E9628F'], ['#C9B6FF', '#7A5CF0'], ['#A9D8FF', '#3F86F5'], ['#A8F0D0', '#22B07D'], ['#FFF6E4', '#E8CFA0'], ['#6A5A9C', '#2A1B5C'], ['#FF8156', '#C22E5B']];
const W = /^[a-z0-9_-]{1,20}$/i;

export function parseAvatar(a) {
  if (typeof a !== 'string' || a.length > 80) return null;
  const p = a.split(':');
  if (p[0] === 'f') return FSET.has(p[1]) ? { t: 'f', cc: p[1] } : null;
  if (p[0] === 'c' && Object.hasOwn(CHARS, p[1]) && BGS[p[2]]) return { t: 'c', ch: p[1], bg: +p[2], hat: W.test(p[3] || '') ? p[3] : 'none', face: W.test(p[4] || '') ? p[4] : 'happy' };
  return null;
}
export const makeAvatar = v => v.t === 'f' ? 'f:' + v.cc : ['c', v.ch, v.bg, v.hat || 'none', v.face || 'happy'].join(':');
// Kein eigenes Bild gewählt → Flagge des Landes, sonst Hops
export const defaultAvatar = cc => (typeof cc === 'string' && FSET.has(cc.toLowerCase()) ? 'f:' + cc.toLowerCase() : 'c:hops:0:none:happy');

// ---------- Namen ----------
export const cleanName = n => String(n ?? '').normalize('NFKC').replace(/[^\p{L}\p{N}_\- .]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim();
// Zwei Namen gelten als gleich, wenn sie sich nur in Groß/klein, Leerzeichen, Punkt, Binde- oder Unterstrich unterscheiden
export const nameKey = n => cleanName(n).toLowerCase().replace(/[\s._-]/g, '');
export const isAutoName = n => /^Spieler[0-9A-F]{4,6}\d{0,3}$/.test(String(n || ''));
