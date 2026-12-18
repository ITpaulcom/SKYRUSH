// App-Store-Panorama: die ersten drei iPhone-Screenshots als ein durchgehendes Bild (3 × 1206 × 2622).
// node render.cjs de,en,…   → out/<lang>/01-pano.jpg, 02-pano.jpg, 03-pano.jpg (+ full.jpg zur Ansicht)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const HERE = __dirname, WWW = '/home/claude/work/wt', RAW = '/home/claude/work/store/out/raw';
const LANGS = (process.argv[2] || 'de').split(',');
const types = { '.html': 'text/html', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const p = u.startsWith('/__raw/') ? path.join(RAW, u.slice(7)) : u.startsWith('/__pano/') ? path.join(HERE, u.slice(8)) : u === '/pano.html' ? path.join(HERE, 'pano.html') : path.join(WWW, u);
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); } });
}).listen(0);
(async () => {
  const { CAP } = await import('/home/claude/work/store/captions.mjs');
  const port = srv.address().port, b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 3618, height: 2622 }, deviceScaleFactor: 1 });
  for (const L of LANGS) {
    const cap = { duel: CAP.duel[L], lobby: CAP.lobby[L], worlds: CAP.worlds[L] };
    await p.goto(`http://127.0.0.1:${port}/pano.html?lang=${L}&cap=${encodeURIComponent(JSON.stringify(cap))}`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
    const dir = path.join(HERE, 'out', L); fs.mkdirSync(dir, { recursive: true });
    const full = path.join(dir, 'full.png'); await p.screenshot({ path: full });
    execFileSync('python3', ['-c', `
from PIL import Image
im = Image.open(${JSON.stringify(full)}).convert('RGB')
for i in range(3):
    im.crop((i*1206, 0, (i+1)*1206, 2622)).save(${JSON.stringify(dir)} + f'/0{i+1}-pano.jpg', quality=92)
im.resize((1809, 1311)).save(${JSON.stringify(dir)} + '/full.jpg', quality=85)
`]);
    fs.unlinkSync(full); console.log('fertig', L);
  }
  await b.close(); srv.close();
})();
