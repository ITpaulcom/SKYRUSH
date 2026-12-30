// Belohnungs-Bühne: Truhen als echte 3D-Körper (Deckel klappt räumlich auf), Öffnung mit Licht, Funken und fliegenden Münzen, Glücksrad mit Physik.
// Reine Darstellung – was drin ist, würfelt der Server; die Bühne zeigt nur das Ergebnis.
const TAU = Math.PI * 2, INK = '#1B1240';
const h01 = n => { n = Math.imul(n ^ 0x9E3779B9, 0x85EBCA6B); n ^= n >>> 13; n = Math.imul(n, 0xC2B2AE35); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const lin = (g, x0, y0, x1, y1, ...cs) => { const q = g.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; };
const rad = (g, x, y, r, ...cs) => { const q = g.createRadialGradient(x, y, 0, x, y, r); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; };
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const al = (h, a) => { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${a})`; };
const mix = (a, b, k) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(Math.max(0, Math.min(255, v + (B[i] - v) * k))).toString(16).padStart(2, '0')).join(''); };
const shade = (c, k) => (k >= 0 ? mix(c, '#FFFFFF', Math.min(1, k)) : mix(c, '#12062E', Math.min(1, -k)));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), outBack = k => { const s = 1.9; k -= 1; return k * k * ((s + 1) * k + s) + 1; }, outCubic = k => 1 - Math.pow(1 - k, 3);

// ---------- Truhen ----------
// w: Holz/Lack (hell → dunkel), m: Beschlag, in: Futter, gem: Edelstein, aura: Lichtfarbe der Bühne
export const PAL = {
  bronze: { w: '#B4713A', m: '#E0A064', inn: '#5A2A1E', gem: null, aura: '#FFB870', bg: ['#5A3420', '#1C0E14'] },
  silver: { w: '#4A74B4', m: '#D4E0F0', inn: '#1E3A6E', gem: '#4AD0FF', aura: '#A8DCFF', bg: ['#2A5290', '#0C1430'] },
  gold: { w: '#D8344E', m: '#FFC83D', inn: '#7A1030', gem: '#3BE8A4', aura: '#FFD86A', bg: ['#A8541E', '#2A0C1E'] },
  epic: { w: '#7E3AE8', m: '#FFCB4A', inn: '#3A1080', gem: '#FF5A9A', aura: '#D09AFF', bg: ['#6A2AC8', '#16062E'] },
  legend: { w: '#2A2478', m: '#FFE08A', inn: '#5A1080', gem: 'rainbow', aura: '#FFE9A8', bg: ['#C04AA0', '#120630'] },
};
const RB = ['#FF5A7A', '#FFB03D', '#FFE85A', '#3BE8A4', '#38C6FF', '#A65CFF'];
const W = 200, HB = 88, D = 112, HL = 56, RIM = 15;
const P3 = (x, h, z) => { const s = 1 / (1 + z * .00135); return [x * s, -h * s - z * .3]; };
const quad = (g, x0, x1, a, b) => { const A = P3(x0, a[1], a[0]), B = P3(x1, a[1], a[0]), C = P3(x1, b[1], b[0]), E = P3(x0, b[1], b[0]); g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.lineTo(...C); g.lineTo(...E); g.closePath(); return [A, C]; };
const LID = (() => { const p = [[0, 0], [0, RIM]], N = 9; for (let i = 1; i < N; i++) { const f = Math.PI * i / N; p.push([D / 2 - Math.cos(f) * D / 2, RIM + Math.sin(f) * (HL - RIM)]); } p.push([D, RIM], [D, 0]); return p; })();
function gemCut(g, x, y, r, col, t = 0) {
  g.save(); g.translate(x, y); const f = col === 'rainbow' ? lin(g, -r, -r, r, r, ...RB) : lin(g, -r, -r, r, r, shade(col, .55), col, shade(col, -.35));
  const p = [[0, -1], [.8, -.42], [.8, .42], [0, 1], [-.8, .42], [-.8, -.42]]; g.beginPath(); p.forEach(q => g.lineTo(q[0] * r, q[1] * r)); g.closePath(); g.fillStyle = f; g.fill(); g.lineWidth = r * .26; g.strokeStyle = INK; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .8, -r * .42); g.lineTo(r * .35, -r * .2); g.lineTo(-r * .35, -r * .2); g.lineTo(-r * .8, -r * .42); g.fill();
  g.fillStyle = 'rgba(20,0,60,.2)'; g.beginPath(); g.moveTo(0, r); g.lineTo(r * .8, r * .42); g.lineTo(r * .35, r * .3); g.lineTo(-r * .35, r * .3); g.lineTo(-r * .8, r * .42); g.fill();
  g.fillStyle = `rgba(255,255,255,${.75 + .25 * Math.sin(t * 3)})`; g.beginPath(); g.ellipse(-r * .3, -r * .5, r * .22, r * .1, -.5, 0, TAU); g.fill(); g.restore();
}
const rivet = (g, x, y, r, m) => { g.fillStyle = shade(m, -.5); g.beginPath(); g.arc(x, y + r * .3, r * 1.15, 0, TAU); g.fill(); g.fillStyle = lin(g, x - r, y - r, x + r, y + r, shade(m, .7), m); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
// Zeichnet die Truhe: Mitte unten = (0,0), Breite 200. open 0…1 (Deckelwinkel bis ~112°)
export function drawChest(g, type, open = 0, o = {}) {
  const P = PAL[type], t = o.t || 0, th = open * 1.96, cs = Math.cos(th), sn = Math.sin(th), glow = o.glow || 0, gc = o.gcol || P.aura, rare = type === 'epic' || type === 'legend';
  const rot = ([z, h]) => { const d = z - D; return [D + d * cs + h * sn, HB + h * cs - d * sn]; };
  const pts = LID.map(rot), straps = type === 'bronze' ? [[-78, -56], [56, 78]] : [[-84, -60], [60, 84]];
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  if (type === 'legend') wings(g, t, open);
  // Deckel: Streifen sortiert nach innen/außen
  const strips = pts.slice(1).map((b, i) => { const a = pts[i], dz = b[0] - a[0], dh = b[1] - a[1], l = Math.hypot(dz, dh) || 1, nz = -dh / l, nh = dz / l; return { a, b, i, nz, nh, face: -nz + nh * .3 > 0, lit: clamp(nh * .62 - nz * .5 + .1, -.4, 1) }; });
  const X = W / 2 + 4;
  const lidPart = outer => {
    const L = strips.filter(q => q.face === outer);
    g.strokeStyle = INK; g.lineWidth = 11; for (const q of L) { quad(g, -X, X, q.a, q.b); g.stroke(); }
    for (const q of L) {
      const rim = q.i === 0 || q.i === strips.length - 1, base = outer ? (rim ? P.m : P.w) : P.inn, k = outer ? q.lit * .42 - .1 : -.1 + (q.nh < 0 ? .12 : 0);
      const [A, C] = quad(g, -X, X, q.a, q.b); g.fillStyle = lin(g, -X, 0, X, 0, shade(base, k - .22), shade(base, k + .1), shade(base, k + .04), shade(base, k - .28)); g.fill();
      if (!outer) { if (rim) { g.fillStyle = lin(g, -X, 0, X, 0, shade(P.m, -.35), shade(P.m, .1), shade(P.m, -.45)); g.fill(); } else if (q.i % 2 === 0) for (let j = -3; j <= 3; j++) { const e = P3(j * 27 + (q.i % 4 ? 13 : 0), (q.a[1] + q.b[1]) / 2, (q.a[0] + q.b[0]) / 2); if (Math.abs(e[0]) > X - 14) continue; g.fillStyle = al(INK, .3); g.beginPath(); g.arc(e[0], e[1] + 1.5, 3.4, 0, TAU); g.fill(); g.fillStyle = shade(P.m, -.1); g.beginPath(); g.arc(e[0], e[1], 2.4, 0, TAU); g.fill(); } if (glow) { g.fillStyle = al(gc, .4 * glow * clamp(1 - q.i / 12)); g.fill(); } continue; }
      if (type === 'legend' && !rim) { g.save(); g.clip(); starsOn(g, q.i * 31, t, A, C); g.restore(); }
      if (!rim) { g.strokeStyle = al(INK, .28); g.lineWidth = 1.6; g.beginPath(); g.moveTo(...P3(-X, q.b[1], q.b[0])); g.lineTo(...P3(X, q.b[1], q.b[0])); g.stroke(); }
      for (const [x0, x1] of rim ? [] : straps) { quad(g, x0, x1, q.a, q.b); g.fillStyle = type === 'legend' ? lin(g, x0, 0, x1, 0, shade(P.m, .5), P.m, shade(P.m, -.3)) : lin(g, x0, 0, x1, 0, shade(P.m, k + .35), shade(P.m, k), shade(P.m, k - .35)); g.fill(); g.strokeStyle = al(INK, .75); g.lineWidth = 2.4; for (const x of [x0, x1]) { g.beginPath(); g.moveTo(...P3(x, q.a[1], q.a[0])); g.lineTo(...P3(x, q.b[1], q.b[0])); g.stroke(); } }
      if (rim) { const a = P3(-X, q.a[1], q.a[0]), b = P3(-X, q.b[1], q.b[0]); g.fillStyle = 'rgba(255,255,255,.45)'; if (Math.abs(b[1] - a[1]) > 6) g.fillRect(-X, Math.min(a[1], b[1]) + 1.5, X * 2, 2.6); g.strokeStyle = al(INK, .7); g.lineWidth = 2.4; quad(g, -X, X, q.a, q.b); g.stroke(); if (q.i === 0 && Math.abs(b[1] - a[1]) > 8) for (const x of [-92, -40, 40, 92]) rivet(g, x, (a[1] + b[1]) / 2, 3, P.m); }
    }
    if (outer) {   // Glanzstreifen und Emblem auf der Wölbung
      const f = L.filter(q => q.i > 1 && q.i < 6); if (f.length > 1) { const a = P3(0, f[0].a[1], f[0].a[0]), b = P3(0, f[f.length - 1].b[1], f[f.length - 1].b[0]), my = (a[1] * .45 + b[1] * .55), sq = clamp(Math.abs(b[1] - a[1]) / 40);
        g.fillStyle = 'rgba(255,255,255,.34)'; g.beginPath(); g.ellipse(-24, my - 9 * sq, 24, 3.6 * sq, -.04, 0, TAU); g.fill();
        if (sq > .25) { g.save(); g.translate(0, my + 3); g.scale(1, sq); if (rare) { crown(g, P, type); gemCut(g, 0, 5, 9, P.gem, t); } else if (type === 'gold') star(g, 0, 0, 14, P.m); else if (type === 'silver') { gemCut(g, 0, 0, 8, P.gem, t); } g.restore(); } }
    }
  };
  if (open > .02) lidPart(false);
  const backFirst = th > 1.2; if (backFirst) lidPart(true);
  // Innenraum
  if (open > .01) {
    quad(g, -X + 6, X - 6, [0, HB], [D, HB]); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); g.fillStyle = lin(g, 0, P3(0, HB, D)[1], 0, -HB, shade(P.inn, -.45), shade(P.inn, -.1)); g.fill();
    if (glow) { g.fillStyle = lin(g, 0, P3(0, HB, D)[1], 0, -HB, al(gc, .9 * glow), al('#FFFFFF', .95 * glow)); g.fill(); }
    if (o.coins) { g.save(); g.beginPath(); g.rect(-X + 4, -HB - 60, X * 2 - 8, 62); g.clip(); for (let i = 0; i < 17; i++) { const x = (h01(i) - .5) * 160, z = 96 - i * 5.4, q = P3(x, HB + 4 + (1 - Math.abs(x) / 96) * 14 + h01(i + 5) * 5, z), r = 13 + (1 - z / 100) * 3; o.coins(g, q[0], q[1], r, .55 + h01(i * 3) * .45); } g.restore(); }
  }
  // Korpus vorne
  const y0 = -HB, x0 = -W / 2, body = () => { g.beginPath(); g.moveTo(x0 - 3, y0); g.lineTo(-x0 + 3, y0); g.lineTo(-x0 - 3, -8); g.quadraticCurveTo(-x0 - 4, 0, -x0 - 12, 0); g.lineTo(x0 + 12, 0); g.quadraticCurveTo(x0 + 4, 0, x0 + 3, -8); g.closePath(); };
  body(); g.strokeStyle = INK; g.lineWidth = 11; g.stroke(); g.fillStyle = lin(g, 0, y0, 0, 0, shade(P.w, .12), P.w, shade(P.w, -.4)); g.fill(); g.save(); body(); g.clip();
  if (type === 'legend') { g.fillStyle = rad(g, -30, -30, 130, 'rgba(255,107,214,.6)', 'rgba(90,60,220,.35)', 'rgba(20,10,70,0)'); g.fillRect(x0, y0, W, HB); starsOn(g, 7, t, [x0, y0], [-x0, 0]); }
  for (let i = 1; i < 4; i++) { const y = y0 + 12 + i * 17; g.strokeStyle = al(INK, .3); g.lineWidth = 2.2; g.beginPath(); g.moveTo(x0, y); g.lineTo(-x0, y); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x0, y + 2); g.lineTo(-x0, y + 2); g.stroke(); }
  if (type === 'bronze' || type === 'silver') { g.strokeStyle = al(INK, .13); g.lineWidth = 1.2; for (let i = 0; i < 16; i++) { const x = x0 + h01(i) * W, y = y0 + 18 + h01(i * 3) * 62, l = 12 + h01(i * 5) * 26; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * .5, y + (h01(i) - .5) * 5, x + l, y); g.stroke(); } }
  if (type === 'gold' || rare) { g.strokeStyle = al(P.m, .55); g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 20, -20); g.bezierCurveTo(s * 34, -16, s * 52, -26, s * 46, -44); g.bezierCurveTo(s * 43, -55, s * 30, -50, s * 34, -41); g.bezierCurveTo(s * 37, -35, s * 44, -40, s * 40, -45); g.stroke(); } }
  const strap = (a, b) => { g.fillStyle = lin(g, a, 0, b, 0, shade(P.m, .5), P.m, shade(P.m, -.42)); g.fillRect(a, y0, b - a, HB); g.strokeStyle = al(INK, .75); g.lineWidth = 2.6; g.beginPath(); g.moveTo(a, y0); g.lineTo(a, 0); g.moveTo(b, y0); g.lineTo(b, 0); g.stroke(); }; straps.forEach(q => strap(...q));
  g.fillStyle = lin(g, 0, y0, 0, y0 + 13, shade(P.m, .55), P.m, shade(P.m, -.35)); g.fillRect(x0 - 4, y0, W + 8, 13); g.fillStyle = lin(g, 0, -13, 0, 0, shade(P.m, .35), P.m, shade(P.m, -.45)); g.fillRect(x0 - 4, -13, W + 8, 14); g.strokeStyle = al(INK, .75); g.lineWidth = 2.6; g.beginPath(); g.moveTo(x0, y0 + 13); g.lineTo(-x0, y0 + 13); g.moveTo(x0, -13); g.lineTo(-x0, -13); g.stroke();
  for (const [a, b] of straps) for (const y of [y0 + 30, y0 + 58]) rivet(g, (a + b) / 2, y, 3.8, P.m); for (const x of [-94, -36, 36, 94]) { rivet(g, x, y0 + 6.5, 2.8, P.m); rivet(g, x, -6.5, 2.8, P.m); }
  g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + 66, y0); g.lineTo(x0 + 26, 0); g.lineTo(x0, 0); g.fill();
  if (glow) { g.fillStyle = lin(g, 0, y0, 0, y0 + 44, al(gc, .75 * glow), al(gc, 0)); g.fillRect(x0, y0, W, 44); } g.restore();
  if (rare) for (const s of [-1, 1]) for (const [i, [x, l, a]] of [[104, 40, .5], [96, 30, .15], [108, 22, .95]].entries()) shard(g, s * x, -2, l, 7, s * a, type === 'legend' ? RB[(i * 2 + (s > 0 ? 1 : 0)) % 6] : ['#E0A8FF', '#B06AFF', '#FF9AE0'][i]);
  if (!backFirst) lidPart(true);
  // Schloss
  if (o.lock !== 0) { g.save(); g.translate(0, y0 + 1 + (open ? 0 : 0)); lockArt(g, P, t); g.restore(); }
  // Licht aus dem Spalt
  if (glow && open < .35) { const y = -HB - 2, a = glow; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rad(g, 0, 0, 1, al('#FFFFFF', a), al(gc, a * .6), al(gc, 0)); g.translate(0, y - open * 40); g.scale(128, 9 + open * 90); g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); }
  g.restore();
}
function lockArt(g, P, t = 0) { const p = () => { g.beginPath(); g.moveTo(-17, -9); g.lineTo(17, -9); g.lineTo(17, 16); g.quadraticCurveTo(16, 29, 0, 36); g.quadraticCurveTo(-16, 29, -17, 16); g.closePath(); }; p(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.fillStyle = lin(g, -17, -9, 17, 34, shade(P.m, .65), P.m, shade(P.m, -.45)); g.fill(); g.save(); g.translate(0, 12); g.scale(.74, .74); g.translate(0, -12); p(); g.strokeStyle = al(shade(P.m, -.6), .6); g.lineWidth = 2; g.stroke(); g.restore(); if (P.gem) gemCut(g, 0, 11, 10, P.gem, t); else { g.fillStyle = INK; g.beginPath(); g.arc(0, 8, 5, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-3, 9); g.lineTo(3, 9); g.lineTo(4.5, 21); g.lineTo(-4.5, 21); g.fill(); } }
const star = (g, x, y, r, c) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .48 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.strokeStyle = INK; g.lineWidth = r * .34; g.stroke(); g.fillStyle = lin(g, x, y - r, x, y + r, shade(c, .6), c, shade(c, -.25)); g.fill(); };
const shard = (g, x, y, l, w, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w * .8, -l * .7); g.lineTo(0, -l); g.lineTo(w * .8, -l * .7); g.lineTo(w, 0); g.closePath(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.fillStyle = lin(g, 0, 0, 0, -l, shade(c, -.35), c, shade(c, .5)); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(-w * .2, 0); g.lineTo(-w * .7, -l * .68); g.lineTo(0, -l); g.fill(); g.restore(); };
function crown(g, P) { g.beginPath(); g.moveTo(-30, 14); g.lineTo(-35, -9); g.lineTo(-17, 1); g.lineTo(0, -17); g.lineTo(17, 1); g.lineTo(35, -9); g.lineTo(30, 14); g.closePath(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); g.fillStyle = lin(g, 0, -16, 0, 14, shade(P.m, .6), P.m, shade(P.m, -.3)); g.fill(); for (const [x, y] of [[-35, -10], [0, -18], [35, -10]]) { g.fillStyle = shade(P.m, .5); g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); g.lineWidth = 2.4; g.stroke(); } }
function wings(g, t, open) { const f = Math.sin(t * 2.2) * .07 + open * .2; for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.translate(92, -74); g.rotate(-f); for (let i = 4; i >= 0; i--) { g.save(); g.rotate(-.95 + i * .32); const l = 86 - i * 11; g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(l * .6, -17, l, -3); g.quadraticCurveTo(l * .72, 9, 0, 10); g.closePath(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); g.fillStyle = lin(g, 0, 0, l, 0, '#FFC83D', '#FFF0B8', '#FFFFFF'); g.fill(); g.strokeStyle = 'rgba(190,120,20,.5)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(8, 0); g.lineTo(l * .86, -3); g.stroke(); g.restore(); } g.restore(); } }
function starsOn(g, sd, t, A, B) { for (let i = 0; i < 16; i++) { const x = A[0] + (B[0] - A[0]) * h01(sd + i * 3), y = Math.min(A[1], B[1]) + Math.abs(B[1] - A[1]) * h01(sd + i * 7), k = .4 + .6 * Math.abs(Math.sin(t * 2 + i)); g.fillStyle = `rgba(255,255,255,${k})`; const r = .8 + h01(i + sd) * 1.4; g.fillRect(x - r, y - .5, r * 2, 1); g.fillRect(x - .5, y - r, 1, r * 2); } }

// ---------- Bühne (gemeinsam für Truhe und Rad): Lichtstrahlen, Teilchen ----------
class Stage {
  constructor(cv, o) {
    this.cv = cv; this.g = cv.getContext('2d'); this.o = o; this.t = 0; this.parts = []; this.aura = o.aura || '#FFD86A'; this.auraTo = this.aura; this.rays = .22; this.raysTo = .22; this.shake = 0; this.flash = 0; this.spr = {}; this.last = 0;
    this.size(); this.ro = () => this.size(); addEventListener('resize', this.ro); this.run = this.run.bind(this); this.raf = requestAnimationFrame(this.run);
  }
  size() { const d = Math.min(2, devicePixelRatio || 1), r = this.cv.getBoundingClientRect(), k = r.width / (this.cv.offsetWidth || r.width || 1) || 1; this.w = this.cv.offsetWidth; this.h = this.cv.offsetHeight; this.k = k; this.cv.width = Math.max(1, Math.round(this.w * d)); this.cv.height = Math.max(1, Math.round(this.h * d)); this.d = d; }
  // Mittelpunkt eines Elements in Bühnen-Koordinaten
  at(el) { const c = this.cv.getBoundingClientRect(), r = el.getBoundingClientRect(), k = c.width / this.w || 1; return { x: (r.left + r.width / 2 - c.left) / k, y: (r.top + r.height / 2 - c.top) / k, w: r.width / k, h: r.height / k }; }
  stop() { cancelAnimationFrame(this.raf); removeEventListener('resize', this.ro); this.dead = true; }
  run(now) {
    if (this.dead) return; if (!this.cv.isConnected) return this.stop(); this.raf = requestAnimationFrame(this.run);
    if (window.__freezeStage) return;
    const dt = Math.min(.05, (now - (this.last || now)) / 1000); this.last = now; this.step(dt);
  }
  step(dt) { if (this.cv.offsetWidth !== this.w || this.cv.offsetHeight !== this.h) this.size(); this.t += dt; const g = this.g; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, this.w, this.h); this.shake = Math.max(0, this.shake - dt * 26); this.flash = Math.max(0, this.flash - dt * 2.6); this.rays += (this.raysTo - this.rays) * Math.min(1, dt * 5); if (this.aura !== this.auraTo) this.aura = mix(this.aura, this.auraTo, Math.min(1, dt * 6 + .02)); g.save(); if (this.shake > .2) g.translate((Math.random() - .5) * this.shake, (Math.random() - .5) * this.shake); this.draw(g, dt); this.drawParts(g, dt); g.restore(); if (this.flash > 0) { g.fillStyle = `rgba(255,255,255,${this.flash * this.flash * .9})`; g.fillRect(0, 0, this.w, this.h); } }
  light(g, x, y, R, col, k = 1) {   // zwei gegenläufige Strahlenkränze + Schein, vorgezeichnet
    const mk = (id, n, f) => (this.spr[id + col] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 360; const q = c.getContext('2d'); q.translate(180, 180); for (let i = 0; i < n; i++) { q.rotate(TAU / n); const w = f * (.5 + h01(i * 3 + n) * .9); q.fillStyle = lin(q, 0, 0, 180, 0, al(col, .85), al(col, .32), al(col, 0)); q.beginPath(); q.moveTo(0, 0); q.lineTo(180, -180 * w); q.lineTo(180, 180 * w); q.fill(); } q.globalCompositeOperation = 'destination-in'; q.fillStyle = rad(q, 0, 0, 180, '#000', 'rgba(0,0,0,.6)', 'rgba(0,0,0,0)'); q.fillRect(-180, -180, 360, 360); return c; })());
    if (Object.keys(this.spr).length > 14) this.spr = {};
    g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y); for (const [id, n, f, sp, a] of [['a', 11, .09, .16, .75], ['b', 17, .05, -.11, .6]]) { g.save(); g.rotate(this.t * sp * (this.o.reduced ? 0 : 1)); g.globalAlpha = Math.min(1, a * this.rays * k); g.drawImage(mk(id, n, f), -R, -R, R * 2, R * 2); g.restore(); } g.globalAlpha = Math.min(1, this.rays * k * 1.1); g.fillStyle = rad(g, 0, 0, R * .62, al(col, .75), al(col, .25), al(col, 0)); g.fillRect(-R, -R, R * 2, R * 2); g.restore();
  }
  add(p) { if (this.parts.length < 420) this.parts.push({ t: 0, r: Math.random() * TAU, vr: (Math.random() - .5) * 12, g: 0, life: 1, size: 4, col: '#FFFFFF', drag: 0, ...p }); }
  burst(x, y, n, o = {}) { if (this.o.reduced) n = Math.ceil(n / 5); for (let i = 0; i < n; i++) { const a = o.up ? -Math.PI / 2 + (Math.random() - .5) * (o.spread || 1.3) : Math.random() * TAU, v = (o.v || 260) * (.35 + Math.random() * .8); this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g ?? 620, life: (o.life || 1.3) * (.6 + Math.random() * .6), size: (o.size || 5) * (.6 + Math.random() * .8), kind: o.kind || 'spark', col: o.cols ? o.cols[i % o.cols.length] : '#FFFFFF', drag: o.drag || 0 }); } }
  ring(x, y, col, v = 620, w = 10) { this.add({ x, y, kind: 'ring', vx: 0, vy: 0, life: .75, size: v, col, w }); }
  drawParts(g, dt) {
    for (const p of this.parts) {
      p.t += dt; if (p.t < 0) continue; const k = p.t / p.life; if (k >= 1) continue; p.vy += p.g * dt; if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; } p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; const a = k > .7 ? (1 - k) / .3 : 1;
      if (p.kind === 'coin') { g.globalAlpha = a; this.o.coin(g, p.x, p.y, p.size, Math.cos(p.r)); }
      else if (p.kind === 'ring') { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - k) * .8; g.strokeStyle = p.col; g.lineWidth = p.w * (1 - k) + 1; g.beginPath(); g.ellipse(p.x, p.y, outCubic(k) * p.size * .5, outCubic(k) * p.size * .5 * (p.flat || 1), 0, 0, TAU); g.stroke(); g.globalCompositeOperation = 'source-over'; }
      else if (p.kind === 'conf') { g.globalAlpha = a; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, Math.cos(p.r * 1.7)); g.fillStyle = p.col; g.fillRect(-p.size, -p.size * .6, p.size * 2, p.size * 1.2); g.restore(); }
      else if (p.kind === 'bit') { g.globalAlpha = a; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.col; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(-p.size, -p.size * .5); g.lineTo(p.size * .8, -p.size * .8); g.lineTo(p.size, p.size * .6); g.lineTo(-p.size * .4, p.size); g.closePath(); g.fill(); g.stroke(); g.restore(); }
      else if (p.kind === 'smoke') { g.globalAlpha = a * .28; g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.size * (1 + k * 2), 0, TAU); g.fill(); }
      else { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; const s = p.size * (1 - k * .5); g.fillStyle = p.col; g.fillRect(p.x - s * 1.6, p.y - s * .16, s * 3.2, s * .32); g.fillRect(p.x - s * .16, p.y - s * 1.6, s * .32, s * 3.2); g.beginPath(); g.arc(p.x, p.y, s * .42, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; }
    }
    this.parts = this.parts.filter(p => p.t < p.life); g.globalAlpha = 1;
  }
  // Lichtkugeln fliegen im Bogen von (x,y) zu den Karten; onHit(i) deckt die Karte auf
  orbs(x, y, targets, onHit, gap = .24) { this.orb = targets.map((q, i) => ({ x, y, ...q, i, t: -i * gap, hit: false })); this.orbHit = onHit; }
  drawOrbs(g, dt) { if (!this.orb) return; for (const o of this.orb) { o.t += dt; if (o.t < 0 || o.hit) continue; const k = clamp(o.t / .52), e = k * k * (3 - 2 * k), q = o.el ? this.at(o.el) : o, mx = (o.x + q.x) / 2 + (q.x - o.x) * .25, my = Math.min(o.y, q.y) - 90, u = 1 - e, X = u * u * o.x + 2 * u * e * mx + e * e * q.x, Y = u * u * o.y + 2 * u * e * my + e * e * q.y; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rad(g, X, Y, 34, '#FFFFFF', al(o.col, .7), al(o.col, 0)); g.fillRect(X - 34, Y - 34, 68, 68); g.restore(); if (Math.random() < .8) this.add({ x: X, y: Y, vx: (Math.random() - .5) * 50, vy: 30, life: .45, size: 5, col: o.col }); if (k >= 1) { o.hit = true; this.burst(q.x, q.y, 14, { v: 190, g: 160, life: .7, size: 6, cols: [o.col, '#FFFFFF'] }); this.ring(q.x, q.y, o.col, 190, 6); this.orbHit?.(o.i); } } if (this.orb.every(o => o.hit)) this.orb = null; }
}

// ---------- Truhen-Bühne ----------
export class ChestStage extends Stage {
  // o: { types: ['gold', …], slot: Element, coin(g,x,y,r,cos), reduced, on(ereignis) }
  constructor(cv, o) { super(cv, { ...o, aura: PAL[o.types[0]].aura }); this.list = o.types.map((type, i) => ({ type, drop: -i * .09, open: 0, v: 0, glow: 0, lock: 1, dust: false })); this.zoom = 1; this.phase = 'idle'; this.pt = 0; this.gcol = this.aura; }
  charge() { this.phase = 'charge'; this.pt = 0; this.raysTo = .75; }
  calm() { this.phase = 'idle'; this.pt = 0; this.raysTo = .22; }
  tier(col) { this.auraTo = col; this.gcol = col; }
  open(cols, coins = 10) {   // Deckel auf: gestaffelt bei mehreren Truhen
    this.phase = 'open'; this.pt = 0; this.raysTo = 1; const n = this.list.length;
    this.list.forEach((c, i) => { c.openAt = i * (n > 1 ? .16 : 0); c.cols = cols; c.n = Math.ceil(coins / n); });
  }
  place(i) { const s = this.at(this.o.slot), n = this.list.length, big = clamp(Math.min(s.h / 262, this.w / 285), .3, 1.75), sc = n > 1 ? Math.min(big * (n > 3 ? .5 : .62), this.w / (Math.min(3, n) * 205)) : big; this.sm ||= { x: s.x, y: s.y, h: s.h, sc }; const f = .14; this.sm.x += (s.x - this.sm.x) * f; this.sm.y += (s.y - this.sm.y) * f; this.sm.h += (s.h - this.sm.h) * f; this.sm.sc += (sc - this.sm.sc) * f; const m = this.sm; if (n === 1) return { x: m.x, y: m.y + (82 + 40 * clamp(this.list[0].open)) * m.sc, sc: m.sc }; const row = Math.min(n, 5), r = Math.floor(i / 3), inRow = Math.min(3, row - r * 3), c = i % 3; return { x: m.x + (c - (inRow - 1) / 2) * 200 * m.sc, y: m.y + 34 * m.sc + (r - (row > 3 ? .5 : 0)) * 176 * m.sc + 26 * m.sc, sc: m.sc }; }
  draw(g, dt) {
    this.pt += dt; const red = this.o.reduced, one = this.list.length === 1, p0 = this.place(0), cx = this.sm.x, cy = one ? p0.y - 70 * p0.sc : this.sm.y; this.zoom += (((this.phase === 'charge' ? 1 + Math.min(.16, this.pt * .15) : 1)) - this.zoom) * Math.min(1, dt * (this.phase === 'charge' ? 6 : 9));
    const R = Math.max(this.w, this.h) * .62; this.light(g, cx, cy, R, this.aura, 1);
    g.save(); g.translate(cx, cy); g.scale(this.zoom, this.zoom); g.translate(-cx, -cy);
    // schwebender Staub
    if (!red && Math.random() < dt * (this.phase === 'charge' ? 0 : 9)) this.add({ x: cx + (Math.random() - .5) * this.w * .9, y: cy + 90 + Math.random() * 60, vx: 0, vy: -28 - Math.random() * 40, life: 2.4, size: 2 + Math.random() * 3, col: this.aura });
    this.list.forEach((c, i) => {
      const q = this.place(i), P = PAL[c.type]; c.drop += dt; const dk = clamp(c.drop / .55); if (dk <= 0 && !red) return;
      let y = 0, sx = 1, sy = 1, rot = 0; if (!red) { if (dk < .62) { const k = dk / .62; y = -(1 - k * k) * (this.h * .7); sy = 1.06; sx = .96; } else { const k = (dk - .62) / .38; const b = Math.sin(k * Math.PI) * (1 - k); y = -b * 34; sy = 1 - Math.cos(k * Math.PI * 2.4) * .17 * (1 - k); sx = 2 - sy; if (!c.dust) { c.dust = true; this.shake = Math.max(this.shake, 9); this.ringFlat(q.x, q.y, P.aura, 330 * q.sc); for (let j = 0; j < 12; j++) this.add({ kind: 'smoke', x: q.x + (j - 6) * 15 * q.sc, y: q.y - 4, vx: (j - 6) * 26, vy: -14, life: .7, size: 9 * q.sc, col: '#FFFFFF', drag: 3 }); this.o.on?.('land', i); } } }
      if (this.phase === 'idle' && dk >= 1 && !red) { const u = (this.t + i * .7) % 2.6; if (u < .5) { rot = Math.sin(u * 38) * .035 * (1 - u / .5); c.open = Math.max(0, Math.sin(u * 19) * .025 * (1 - u / .5)); } else c.open = 0; sy = 1 + Math.sin(this.t * 2.2 + i) * .012; c.glow += (.25 - c.glow) * dt * 4; }
      if (this.phase === 'charge') { const k = clamp(this.pt / 1.1); if (!red) { rot = Math.sin(this.pt * (34 + k * 22)) * (.02 + k * .085); y = -Math.abs(Math.sin(this.pt * 21)) * 9 * k; } c.open = .015 + k * .055 * (.6 + .4 * Math.sin(this.pt * 40)); c.glow = .3 + k * .7; if (!red) for (let j = 0; j < 2; j++) if (Math.random() < .3 + k * .6) { const a = Math.random() * TAU, r = (190 + Math.random() * 90) * q.sc; this.add({ x: q.x + Math.cos(a) * r, y: q.y - 70 * q.sc + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.1, vy: -Math.sin(a) * r * 2.1, life: .42, size: 5 + k * 4, col: Math.random() < .5 ? this.gcol : '#FFFFFF' }); } }
      if (this.phase === 'open' && this.pt >= (c.openAt || 0)) {
        if (!c.popped) { c.popped = true; c.v = 10; c.lock = 0; this.pop(q, c, i); }
        c.v += (1 - c.open) * 130 * dt; c.v *= Math.exp(-9 * dt); c.open = red ? 1 : clamp(c.open + c.v * dt, 0, 1.13); c.glow += (1 - c.glow) * dt * 8; const k = this.pt - (c.openAt || 0); if (!red && k < .5) { sy = 1 + Math.sin(k * 20) * .16 * (1 - k / .5); sx = 2 - sy; }
        if (!red && one && k > .5 && Math.random() < dt * 14) this.add({ x: q.x + (Math.random() - .5) * 130 * q.sc, y: q.y - 105 * q.sc, vx: (Math.random() - .5) * 30, vy: -70 - Math.random() * 90, life: 1.3, size: 4 + Math.random() * 5, col: Math.random() < .6 ? this.gcol : '#FFFFFF' });
      }
      // Podest-Licht und Schatten
      g.save(); g.translate(q.x, q.y); g.scale(q.sc, q.sc); const hgt = clamp(1 + y / 400, .35, 1); g.save(); g.scale(1, .22); g.globalCompositeOperation = 'lighter'; g.strokeStyle = al(this.aura, .5 + .25 * Math.sin(this.t * 3)); g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 148, 0, TAU); g.stroke(); g.fillStyle = rad(g, 0, 0, 176, al(this.aura, .6), al(this.aura, .18), al(this.aura, 0)); g.beginPath(); g.arc(0, 0, 176, 0, TAU); g.fill(); g.restore(); g.fillStyle = `rgba(10,2,30,${.5 * hgt})`; g.beginPath(); g.ellipse(0, 1, 112 * hgt, 15 * hgt, 0, 0, TAU); g.fill();
      if (this.phase === 'open' && c.open > .3) this.beam(g, c, (one ? 1 : .7) * clamp((c.open - .3) * 2));
      g.translate(0, y); g.rotate(rot); g.scale(sx, sy); drawChest(g, c.type, c.open, { t: this.t, glow: c.glow, gcol: this.gcol, lock: c.lock, coins: c.open > .25 ? (gg, x, yy, r, k) => this.o.coin(gg, x, yy, r, k) : null }); g.restore();
    });
    g.restore(); this.drawOrbs(g, dt);
  }
  ringFlat(x, y, col, v) { this.add({ x, y, kind: 'ring', vx: 0, vy: 0, life: .6, size: v * 1.4, col, w: 9, flat: .24 }); }
  beam(g, c, k) { const a = k * (.72 + .12 * Math.sin(this.t * 7)); g.save(); g.globalCompositeOperation = 'lighter'; for (const [w, o] of [[92, .5], [50, .75]]) { g.fillStyle = lin(g, 0, -88, 0, -430, al(this.gcol, a * o), al(this.gcol, 0)); g.beginPath(); g.moveTo(-w * .9, -90); g.lineTo(w * .9, -90); g.quadraticCurveTo(w * 1.2, -260, w * 2, -430); g.lineTo(-w * 2, -430); g.quadraticCurveTo(-w * 1.2, -260, -w * .9, -90); g.fill(); } g.restore(); }
  pop(q, c, i) {
    const x = q.x, y = q.y - 100 * q.sc, P = PAL[c.type], rare = this.gcol !== P.aura; this.shake = this.o.reduced ? 0 : 20; this.flash = this.o.reduced ? .2 : Math.max(this.flash, this.list.length > 1 ? .35 : .85); this.zoom = 1.24;
    this.ring(x, y, this.gcol, 900 * q.sc, 16); this.ring(x, y, '#FFFFFF', 560 * q.sc, 9);
    this.burst(x, y, c.n, { kind: 'coin', up: 1, spread: 1.35, v: 640 * Math.sqrt(q.sc), g: 1250, life: 2, size: 13 * Math.sqrt(q.sc) }); this.burst(x, y, 34, { v: 460, g: 260, life: 1.3, size: 8, cols: [this.gcol, '#FFFFFF', P.aura] }); this.burst(x, y, 40, { kind: 'conf', up: 1, spread: 1.9, v: 620, g: 700, life: 2.4, size: 5, cols: rare ? RB : [P.m, P.w, '#FFFFFF', P.aura], drag: .8 });
    for (let j = 0; j < 4; j++) this.add({ kind: 'bit', x, y: q.y - 74 * q.sc, vx: (j - 1.5) * 190, vy: -260 - j * 40, g: 1300, life: 1.1, size: 8 * q.sc, col: P.m }); this.o.on?.('pop', i);
  }
}

// ---------- Glücksrad ----------
export class WheelStage extends Stage {
  // o: { items: [{label, coins, token, chest, col}], slot, coin, icon(kind,item) → Bild/Canvas, on(ereignis, wert) }
  constructor(cv, o) { super(cv, { ...o, aura: '#FFC85A' }); this.n = o.items.length; this.ang = 0; this.v = .12; this.ptr = 0; this.pv = 0; this.win = -1; this.mode = 'idle'; this.face = null; this.seg = 0; this.in = 0; this.press = 0; }
  begin() { if (this.mode === 'idle') { this.mode = 'run'; this.win = -1; this.pt = 0; this.raysTo = .6; } }
  abort() { this.mode = 'idle'; this.v = .12; this.raysTo = .22; }
  land(idx, jit = 0) {   // Ergebnis steht fest: aus der Fahrt heraus sanft genau auf das Feld auslaufen
    const st = TAU / this.n, a0 = this.ang, base = -idx * st + jit * st, turns = Math.ceil((a0 - base) / TAU) + 3; this.from = a0; this.to = base + turns * TAU; this.dur = this.o.reduced ? .6 : 4.6; this.lt = 0; this.idx = idx; this.mode = 'land'; const v0 = Math.max(this.v, 7); this.v0 = v0; return new Promise(r => (this.done = r));
  }
  mkFace(R) {
    const d = this.d, S = Math.ceil(R * 2.02), c = document.createElement('canvas'); c.width = c.height = Math.ceil(S * d); const g = c.getContext('2d'); g.scale(d, d); g.translate(S / 2, S / 2); const st = TAU / this.n;
    this.o.items.forEach((it, i) => { const a = -Math.PI / 2 - st / 2 + i * st; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, a, a + st); g.closePath(); g.fillStyle = rad(g, 0, 0, R, shade(it.col, -.5), shade(it.col, -.12), it.col, shade(it.col, .18)); g.fill();
      g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, a, a + st * .5); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = R * .018; g.beginPath(); g.arc(0, 0, R * .965, a + .02, a + st - .02); g.stroke(); g.fillStyle = 'rgba(30,6,60,.22)'; g.beginPath(); g.arc(0, 0, R * .34, 0, TAU); g.fill(); g.restore();
      g.strokeStyle = INK; g.lineWidth = R * .034; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); g.stroke(); g.strokeStyle = '#FFE08A'; g.lineWidth = R * .013; g.stroke();
      g.save(); g.rotate(i * st); const ic = R * .3; if (it.coins) { const k = it.coins >= 300 ? 5 : it.coins >= 150 ? 4 : it.coins >= 100 ? 3 : it.coins >= 50 ? 2 : 1, P = [[[0, 0]], [[-.32, .1], [.32, -.05]], [[-.42, .16], [.42, .16], [0, -.18]], [[-.42, .2], [.42, .2], [-.22, -.2], [.25, -.22]], [[-.55, .2], [.55, .2], [0, .26], [-.28, -.18], [.3, -.2]]][k - 1]; for (const [x, y] of P) this.o.coin(g, x * ic * .72, -R * .72 + y * ic, ic * (k > 3 ? .29 : k > 1 ? .33 : .4), 1); g.font = `800 ${R * .155}px "Outfit","Space Grotesk",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = R * .05; g.strokeStyle = INK; g.strokeText(it.label, 0, -R * .455); g.fillStyle = '#FFFFFF'; g.fillText(it.label, 0, -R * .455); } else { const im = this.o.icon(it), w = ic * (it.chest ? 1.22 : 1.12); if (im) { this.ok = true; g.drawImage(im, -w / 2, -R * .64 - w * .48, w, w * (im.height / im.width)); } } g.restore(); });
    g.beginPath(); g.arc(0, 0, R, 0, TAU); g.strokeStyle = 'rgba(20,4,50,.5)'; g.lineWidth = R * .04; g.stroke(); return { c, S, R };
  }
  draw(g, dt) {
    const s = this.at(this.o.slot); this.sm ||= { x: s.x, y: s.y, r: 0 }; const Rt = Math.min(s.w * .43, s.h * .43, 230); this.sm.x += (s.x - this.sm.x) * .16; this.sm.y += (s.y - this.sm.y) * .16; if (!this.sm.r) this.sm.r = Rt; this.sm.r += (Rt - this.sm.r) * .16; const { x, y } = this.sm, R = this.sm.r, st = TAU / this.n; this.in = Math.min(1, this.in + dt * 1.8); const pop = this.o.reduced ? 1 : outBack(this.in);
    this.pt = (this.pt || 0) + dt; const before = this.ang;
    if (this.mode === 'idle') { this.v += (.16 - this.v) * dt * 2; this.ang += (this.o.reduced ? 0 : this.v) * dt; }
    else if (this.mode === 'run') { this.v += (13.5 - this.v) * Math.min(1, dt * 3.2); this.ang += this.v * dt; }
    else if (this.mode === 'land') { this.lt += dt; const k = clamp(this.lt / this.dur), D = this.to - this.from, m = clamp(this.v0 * this.dur / D, 2.2, 5), e = 1 - Math.pow(1 - k, m); this.ang = this.from + D * e; this.v = (this.ang - before) / Math.max(dt, .001); if (k >= 1) { this.mode = 'won'; this.ang = this.to; this.v = 0; this.win = this.idx; this.pt = 0; this.raysTo = 1; const it = this.o.items[this.idx]; this.auraTo = it.col; this.flash = this.o.reduced ? 0 : .5; this.shake = this.o.reduced ? 0 : 10; this.ring(x, y, it.col, R * 4, 14); this.burst(x, y - R * .7, 16, { kind: 'coin', up: 1, spread: 1.8, v: 520, g: 1150, life: 1.9, size: 12 }); this.burst(x, y - R * .6, 60, { kind: 'conf', up: 1, spread: 2.4, v: 640, g: 640, life: 2.5, size: 5, cols: RB, drag: .8 }); this.burst(x, y, 30, { v: R * 2.4, g: 80, life: 1.1, size: 8, cols: ['#FFFFFF', it.col] }); this.done?.(this.idx); } }
    // Stifte am Rand stoßen den Zeiger an
    const sg = Math.floor(this.ang / st + .5); if (sg !== this.seg) { this.seg = sg; if (this.mode !== 'idle') { this.pv = -Math.min(17, 5 + this.v * 1.6); this.o.on?.('tick', this.v); } } this.pv += (-this.ptr * 420 - this.pv * 13) * dt; this.ptr = clamp(this.ptr + this.pv * dt, -.6, .3);
    this.light(g, x, y, Math.max(this.w, this.h) * .66, this.aura, 1);
    g.save(); g.translate(x, y); g.scale(pop, pop); if (this.in < 1) g.rotate((1 - this.in) * -2);
    if (!this.face || Math.abs(this.face.R - R * .86) > 3 && Math.abs(Rt - R) < .6 || this.reface) { this.reface = false; this.face = this.mkFace(Rt * .86); }
    // Rahmen
    g.fillStyle = 'rgba(10,2,30,.45)'; g.beginPath(); g.ellipse(0, R * .07, R * 1.03, R * 1.02, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fillStyle = lin(g, -R, -R, R, R, '#FFF2B8', '#FFC23A', '#B4701A', '#FFD66A', '#8A4A12'); g.fill(); g.strokeStyle = INK; g.lineWidth = R * .035; g.stroke(); g.beginPath(); g.arc(0, 0, R * .93, 0, TAU); g.fillStyle = lin(g, 0, -R, 0, R, '#7A1E4A', '#3A0E3E'); g.fill(); g.strokeStyle = 'rgba(255,240,190,.7)'; g.lineWidth = R * .012; g.stroke();
    g.save(); g.rotate(this.ang); const F = this.face, z = R * .86 / F.R; g.drawImage(F.c, -F.S / 2 * z, -F.S / 2 * z, F.S * z, F.S * z);
    if (this.win >= 0) { const a = -Math.PI / 2 - st / 2, pu = .5 + .5 * Math.sin(this.pt * 7); g.fillStyle = 'rgba(16,4,40,.62)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * .86, a + (this.win + 1) * st, a + this.win * st + TAU); g.closePath(); g.fill(); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,255,255,${.08 + pu * .2})`; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * .86, a + this.win * st, a + (this.win + 1) * st); g.closePath(); g.fill(); g.strokeStyle = '#FFF6C8'; g.lineWidth = R * (.02 + pu * .018); g.stroke(); g.restore(); }
    for (let i = 0; i < this.n; i++) { const a = -Math.PI / 2 + (i + .5) * st, X = Math.cos(a) * R * .9, Y = Math.sin(a) * R * .9; g.fillStyle = INK; g.beginPath(); g.arc(X, Y, R * .036, 0, TAU); g.fill(); g.fillStyle = lin(g, X - 4, Y - 4, X + 4, Y + 4, '#FFFFFF', '#FFC83D'); g.beginPath(); g.arc(X, Y, R * .025, 0, TAU); g.fill(); } g.restore();
    // Lämpchen: laufen mit, blinken beim Gewinn
    const nb = 24, spd = this.mode === 'idle' ? 3 : this.mode === 'won' ? 0 : 6 + this.v; this.bl = (this.bl || 0) + dt * spd; for (let i = 0; i < nb; i++) { const a = i / nb * TAU, on = this.mode === 'won' ? Math.sin(this.pt * 16 + (i % 2) * Math.PI) > 0 : (i + Math.floor(this.bl)) % 3 === 0, X = Math.cos(a) * R * .965, Y = Math.sin(a) * R * .965; if (on) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rad(g, X, Y, R * .11, 'rgba(255,236,160,.95)', 'rgba(255,190,60,0)'); g.fillRect(X - R * .11, Y - R * .11, R * .22, R * .22); g.restore(); } g.fillStyle = on ? '#FFFDF0' : '#C8641E'; g.beginPath(); g.arc(X, Y, R * .023, 0, TAU); g.fill(); g.strokeStyle = 'rgba(80,30,10,.6)'; g.lineWidth = 1; g.stroke(); }
    // Glas-Glanz
    g.save(); g.beginPath(); g.arc(0, 0, R * .86, 0, TAU); g.clip(); g.fillStyle = lin(g, 0, -R, 0, R * .1, 'rgba(255,255,255,.26)', 'rgba(255,255,255,0)'); g.beginPath(); g.ellipse(0, -R * .62, R * .8, R * .5, 0, 0, TAU); g.fill(); g.restore();
    // Nabe
    const hr = R * .235 * (1 - this.press * .07); this.press = Math.max(0, this.press - dt * 5); g.fillStyle = INK; g.beginPath(); g.arc(0, R * .012, hr * 1.13, 0, TAU); g.fill(); g.fillStyle = lin(g, -hr, -hr, hr, hr, '#FFF6CC', '#FFC83D', '#A8601A'); g.beginPath(); g.arc(0, 0, hr, 0, TAU); g.fill(); g.fillStyle = lin(g, 0, -hr, 0, hr, '#FF7A8E', '#D8244E', '#8A0E3E'); g.beginPath(); g.arc(0, 0, hr * .8, 0, TAU); g.fill(); g.save(); g.rotate(Math.sin(this.t * 1.7) * .09); star(g, 0, 0, hr * .5, '#FFD24A'); g.restore(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(-hr * .22, -hr * .5, hr * .36, hr * .15, -.35, 0, TAU); g.fill();
    // Zeiger
    g.save(); g.translate(0, -R * 1.045); g.rotate(this.ptr); const p = R * .2; g.beginPath(); g.moveTo(-p * .52, -p * .28); g.bezierCurveTo(-p * .62, -p * .95, p * .62, -p * .95, p * .52, -p * .28); g.quadraticCurveTo(p * .42, p * .3, 0, p * 1.02); g.quadraticCurveTo(-p * .42, p * .3, -p * .52, -p * .28); g.closePath(); g.strokeStyle = INK; g.lineWidth = R * .045; g.lineJoin = 'round'; g.stroke(); g.fillStyle = lin(g, -p * .5, 0, p * .5, 0, '#FFF2B8', '#FFC23A', '#A8601A'); g.fill(); g.scale(.62, .62); g.translate(0, -p * .1); g.beginPath(); g.moveTo(-p * .52, -p * .28); g.bezierCurveTo(-p * .62, -p * .95, p * .62, -p * .95, p * .52, -p * .28); g.quadraticCurveTo(p * .42, p * .3, 0, p * 1.02); g.quadraticCurveTo(-p * .42, p * .3, -p * .52, -p * .28); g.fillStyle = lin(g, -p * .5, -p, p * .4, p, '#FF9AAA', '#F0305A', '#8A0E3E'); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-p * .18, -p * .45, p * .15, p * .09, -.5, 0, TAU); g.fill(); g.restore(); g.restore();
    this.drawOrbs(g, dt);
  }
}

// Kopfstart-Rakete als Bild (für Rad und Karten)
export function rocketIcon(px = 160) {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); g.scale(px / 100, px / 100); g.translate(50, 50); g.rotate(.62); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 7;
  const fl = () => { g.beginPath(); g.moveTo(-9, 24); g.quadraticCurveTo(-12, 38, 0, 50); g.quadraticCurveTo(12, 38, 9, 24); g.closePath(); }; fl(); g.stroke(); g.fillStyle = lin(g, 0, 22, 0, 50, '#FFF6B0', '#FFB02E', '#FF5A2B'); g.fill();
  for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 13, 2); g.quadraticCurveTo(d * 30, 10, d * 28, 28); g.lineTo(d * 11, 20); g.closePath(); g.stroke(); g.fillStyle = lin(g, d * 11, 0, d * 28, 28, '#FF7A8A', '#C8204A'); g.fill(); }
  const b = () => { g.beginPath(); g.moveTo(0, -46); g.bezierCurveTo(20, -28, 20, 2, 12, 24); g.lineTo(-12, 24); g.bezierCurveTo(-20, 2, -20, -28, 0, -46); g.closePath(); }; b(); g.stroke(); g.fillStyle = lin(g, -16, 0, 16, 0, '#FFFFFF', '#F0F4FF', '#A8B4DC'); g.fill(); g.save(); b(); g.clip(); g.fillStyle = lin(g, -14, 0, 14, 0, '#FF8A9A', '#D8244E'); g.fillRect(-22, -50, 44, 22); g.fillRect(-22, 15, 44, 12); g.restore();
  g.beginPath(); g.arc(0, -10, 8.5, 0, TAU); g.lineWidth = 4; g.stroke(); g.fillStyle = lin(g, -8, -18, 8, -2, '#BFF4FF', '#38A8F0'); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(-3, -13, 2.6, 1.6, -.5, 0, TAU); g.fill(); return c;
}
