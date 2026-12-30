// Store-Bilder zusammensetzen. node render.cjs [sprachen|alle] [iphone,ipad,play,tablet,pano,site]
// Eingabe: Szenen aus capture.cjs unter RAW/<format>/<sprache>-<szene>.png
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '../..'), RAW = process.env.RAW || '/home/claude/raw', PANO = path.join(ROOT, 'marketing/panorama');
const BG = { duel: '#12CC88,#0A7FB0', lobby: '#7A4DFF,#4E7BFF', lanes: '#FF8A5C,#FF5C93', worlds: '#22145E,#4A3AA8', heaven: '#FF9A4A,#B452E8', worlds2: '#0E8FA8,#22C89A', rush: '#FFAE34,#FF5A6E', chest: '#5B1FB0,#1C0F52', home: '#FF5CA8,#8A4DF0', style: '#FF4F8E,#FF8A5C', shop: '#7A46FF,#C24BE0' };
const STORE = ['duel', 'lobby', 'lanes', 'worlds', 'heaven', 'worlds2', 'rush', 'home', 'style', 'shop', 'chest'];
// Reihenfolge und Dateinamen je Laden
const SETS = {
  iphone: { raw: 'phone', W: 1320, H: 2868, list: [['04-heaven', 'heaven'], ['05-worlds2', 'worlds2'], ['06-chest', 'chest'], ['07-rush', 'rush'], ['08-lanes', 'lanes'], ['09-home', 'home'], ['10-shop', 'shop']], f: { w: 1104, r: 98, pad: 20, top: 330 }, t: 128, s: 47, y: 104 },
  ipad: { raw: 'ipad', W: 2064, H: 2752, list: [['01-duel', 'duel'], ['02-worlds', 'worlds'], ['03-lobby', 'lobby'], ['04-heaven', 'heaven'], ['05-worlds2', 'worlds2'], ['06-chest', 'chest'], ['07-rush', 'rush'], ['08-lanes', 'lanes'], ['09-home', 'home'], ['10-shop', 'shop']], f: { w: 1700, r: 84, pad: 20, top: 372 }, t: 132, s: 54, y: 96 },
  play: { raw: 'play', W: 1080, H: 1920, list: [['01-duel', 'duel'], ['02-worlds', 'worlds'], ['03-lobby', 'lobby'], ['04-heaven', 'heaven'], ['05-worlds2', 'worlds2'], ['06-chest', 'chest'], ['07-rush', 'rush'], ['08-home', 'home']], f: { w: 850, r: 74, pad: 16, top: 262 }, t: 96, s: 37, y: 74 },
  tablet: { raw: 'ipad', W: 1440, H: 2560, two: true, list: [['tablet-01-duel', 'duel'], ['tablet-02-worlds', 'worlds'], ['tablet-03-lobby', 'lobby'], ['tablet-04-heaven', 'heaven'], ['tablet-05-worlds2', 'worlds2'], ['tablet-06-chest', 'chest'], ['tablet-07-rush', 'rush'], ['tablet-08-home', 'home']], f: { w: 1290, r: 72, pad: 22, top: 700 }, t: 176, s: 58, y: 120 },
  site: { raw: 'phone', W: 1080, H: 1920, list: [['1', 'home'], ['2', 'duel'], ['3', 'worlds'], ['4', 'heaven']], f: { w: 742, r: 74, pad: 16, top: 262 }, t: 92, s: 36, y: 74 },
};
const OUT = { iphone: l => `store/appstore/iphone-6.9/${l}`, ipad: l => `store/appstore/ipad/${l}`, play: l => `store/screenshots/play-phone/${l}`, tablet: l => `store/screenshots/play-tablet/${l}`, site: (l, k) => `site/img/${k}` };
const T = { '.html': 'text/html', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  const p = u.startsWith('/__raw/') ? path.join(RAW, u.slice(7)) : u.startsWith('/__pano/') ? path.join(PANO, u.slice(8)) : u.startsWith('/site/') ? path.join(ROOT, u) : u === '/pano.html' ? path.join(PANO, 'pano.html') : path.join(ROOT, 'www', u);
  if (u === '/leer') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end('<!doctype html>'); }
  fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(e ? '' : d); }); }).listen(0);
const FONT = [[700, 'latin'], [500, 'latin'], [700, 'latin-ext'], [500, 'latin-ext']].map(([w, s]) => `@font-face{font-family:SG;font-weight:${w};src:url(/fonts/space-grotesk-${s}-${w}-normal.woff2)${s === 'latin-ext' ? ';unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1EFF' : ''}}`).join('');
const cjk = l => (l === 'ja' ? "'Noto Sans CJK JP'" : l === 'ko' ? "'Noto Sans CJK KR'" : "'Noto Sans CJK JP'") + ',sans-serif';
function card(S, l, sc, cap, size) { const { W, H, f, t, s, y, two } = S, [c1, c2] = BG[sc].split(','), k = W / 1320, fh = Math.round((f.w - 2 * f.pad) * size[1] / size[0]) + 2 * f.pad, top = Math.min(f.top, H - fh - Math.round(26 * k) - 14);
  const star = (x, yy, z, a) => `<s style="left:${x}px;top:${yy}px;font-size:${z * k}px;rotate:${a}deg">★</s>`;
  return `<!doctype html><html lang="${l}"><style>${FONT}*{margin:0;box-sizing:border-box}body{width:${W}px;height:${H}px;overflow:hidden;position:relative;font-family:SG,${cjk(l)};color:#fff;text-align:center;background:linear-gradient(168deg,${c1},${c2})}
i{position:absolute;border-radius:50%;background:#ffffff1c}s{position:absolute;color:#FFD23F;opacity:.8;text-decoration:none;line-height:1}
.c{position:absolute;left:${W * .05}px;right:${W * .05}px;top:${two ? 40 : y}px;${two ? `height:${top - 60}px;display:flex;flex-direction:column;justify-content:center` : ''}}h1{font-size:${t}px;line-height:1.04;letter-spacing:-.035em;font-weight:700;text-shadow:0 ${t * .07}px 0 #1B1240;${two ? '' : 'white-space:nowrap;'}display:inline-block${two ? ';text-wrap:balance' : ''}}h1 em{font-style:normal;color:#FFC83D}
p{font-size:${s}px;font-weight:500;line-height:1.2;margin-top:${s * .5}px;text-shadow:0 ${s * .06}px 0 #1B124088;white-space:nowrap;display:table;margin-left:auto;margin-right:auto}
#t{position:absolute;left:${(W - f.w) / 2}px;top:${top}px;width:${f.w}px;height:${fh}px;background:#1B1240;border-radius:${f.r}px;padding:${f.pad}px;box-shadow:0 0 0 ${9 * k}px #ffffff5c,0 ${26 * k}px 0 ${5 * k}px #1B124059}
#t img{width:100%;height:100%;border-radius:${f.r - f.pad}px;display:block}</style>
<i style="left:${-W * .13}px;top:${H * .33}px;width:${W * .34}px;height:${W * .34}px"></i><i style="right:${-W * .1}px;top:${H * .05}px;width:${W * .28}px;height:${W * .28}px"></i><i style="right:${-W * .12}px;bottom:${-W * .1}px;width:${W * .4}px;height:${W * .4}px"></i>
${star(W * .025, y * .5, 74, -14)}${star(W * .925, y * .62, 62, 16)}${star(W * .02, top + fh * .42, 60, 12)}${star(W * .94, top + fh * .7, 56, -10)}
<div class="c"><h1>${cap[0]}</h1><p>${cap[1]}</p></div><div id="t"><img src="/__raw/${S.raw}/${l}-${sc}.png"></div>`; }
const fit = () => { const f = (e, max) => { let z = parseFloat(getComputedStyle(e).fontSize); while (e.scrollWidth > max && z > 20 || e.getBoundingClientRect().width > max && z > 20) { z -= 1; e.style.fontSize = z + 'px'; } }; const m = document.querySelector('.c').clientWidth; f(document.querySelector('h1'), m); f(document.querySelector('p'), m * .97); };
(async () => {
  const { CAP, LOC } = await import('./captions.mjs'), base = () => `http://127.0.0.1:${srv.address().port}`, b = await chromium.launch(), p = await b.newPage();
  const want = !process.argv[2] || process.argv[2] === 'alle' ? null : process.argv[2].split(','), sets = (process.argv[3] || 'iphone,ipad,play,tablet,pano,site,og').split(',');
  for (const [loc, l] of Object.entries(LOC)) { if (want && !want.includes(l)) continue;
    for (const n of sets) { if (n === 'pano' || n === 'og') continue; let S = SETS[n]; if (n === 'play' && !fs.existsSync(`${RAW}/play/${l}-duel.png`)) S = { ...S, raw: 'phone', f: SETS.site.f, t: 92, s: 36 };   // ohne eigene Aufnahme: Handyszene im 9:16-Bild
      const dir = path.join(ROOT, OUT[n](loc, l)); fs.mkdirSync(dir, { recursive: true }); if (n !== 'site') for (const f of fs.readdirSync(dir)) if (n !== 'iphone' || !/pano/.test(f)) fs.unlinkSync(path.join(dir, f));
      await p.setViewportSize({ width: S.W, height: S.H }); await p.goto(base() + '/leer');
      for (const [file, sc] of S.list) { const buf = fs.readFileSync(`${RAW}/${S.raw}/${l}-${sc}.png`), size = [buf.readUInt32BE(16), buf.readUInt32BE(20)];
        await p.setContent(card(S, l, sc, CAP[sc][l], size), { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.evaluate(fit); await p.waitForTimeout(60);
        if (n === 'site') { await p.screenshot({ path: '/tmp/site.png' }); execFileSync('convert', ['/tmp/site.png', '-resize', '432x768!', '-quality', '82', `${dir}/${file}.webp`]); }
        else await p.screenshot({ path: `${dir}/${file}.jpg`, type: 'jpeg', quality: 92 }); } }
    if (sets.includes('pano')) { await p.setViewportSize({ width: 3618, height: 2622 }); const cap = { duel: CAP.duel[l], lobby: CAP.lobby[l], worlds: CAP.worlds[l] };
      await p.goto(`${base()}/pano.html?lang=${l}&cap=${encodeURIComponent(JSON.stringify(cap))}`, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400); await p.screenshot({ path: '/tmp/pano.png' });
      const d9 = path.join(ROOT, OUT.iphone(loc)); fs.mkdirSync(d9, { recursive: true });
      for (let i = 0; i < 3; i++) execFileSync('convert', ['/tmp/pano.png', '-crop', `1206x2622+${i * 1206}+0`, '+repage', '-resize', '1320x2868!', '-quality', '92', `${d9}/0${i + 1}-pano.jpg`]); }
    if (sets.includes('iphone')) { const d = path.join(ROOT, `store/appstore/iphone/${loc}`), s = path.join(ROOT, OUT.iphone(loc)); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
      for (const f of fs.readdirSync(s)) execFileSync('convert', [`${s}/${f}`, '-resize', '1206x2622!', '-quality', '92', `${d}/${f}`]); }
    if (sets.includes('og')) { const t = JSON.parse(fs.readFileSync(path.join(ROOT, `site/content/${l}.json`), 'utf8')); await p.setViewportSize({ width: 1200, height: 630 }); await p.goto(base() + '/leer');
      await p.setContent(`<!doctype html><html lang="${l}"><style>${FONT}*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;position:relative;font-family:SG,${cjk(l)};color:#fff;background:radial-gradient(700px 500px at 0 100%,#8A2F86aa,transparent),radial-gradient(700px 500px at 100% 0,#5D45D6aa,transparent),linear-gradient(160deg,#33206F,#170D47)}
div,h1,p,img{position:absolute}.i{left:70px;top:64px;width:88px;border-radius:22px;border:4px solid #1B1240;box-shadow:0 7px 0 #1B1240}h1{left:66px;font-size:142px;line-height:1;letter-spacing:-.04em;text-shadow:0 10px 0 #1B1240}h1.b{color:#FFC83D}
.t{left:70px;top:462px;font-size:43px;font-weight:700;white-space:nowrap}.p{left:70px;top:532px;background:#FFC83D;color:#1B1240;border:3px solid #1B1240;border-radius:99px;padding:9px 20px;font-size:21px;font-weight:700;white-space:nowrap;box-shadow:0 6px 0 #1B1240}
.k{border-radius:26px;border:5px solid #1B1240;box-shadow:10px 12px 0 #1B1240aa;width:258px}</style><img class="i" src="/icons/icon-192.png"><h1 style="top:172px">SKY</h1><h1 class="b" style="top:304px">DUELL</h1><div class="t">${t.h1}</div><div class="p">${t.play_note}</div>
<img class="k" style="left:676px;top:52px;rotate:-7deg" src="/site/img/${l}/2.webp"><img class="k" style="left:914px;top:104px;rotate:7deg" src="/site/img/${l}/3.webp">`, { waitUntil: 'load' });
      await p.evaluate(() => document.fonts.ready); await p.evaluate(() => { for (const [q, m] of [['.t', 580], ['.p', 575]]) { const e = document.querySelector(q); let z = parseFloat(getComputedStyle(e).fontSize); while (e.getBoundingClientRect().width > m) e.style.fontSize = --z + 'px'; } });
      await p.screenshot({ path: path.join(ROOT, `site/img/og-${l}.jpg`), type: 'jpeg', quality: 88 }); }
    console.log('fertig', loc); }
  await b.close(); srv.close();
})();
