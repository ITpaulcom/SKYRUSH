const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 400, height: 800 } });
  await p.addInitScript(() => { localStorage.setItem('skyrush.save', JSON.stringify({ tutorial: true, hintRuns: 9, name: 'Lena', sound: false })); });
  await p.goto('http://127.0.0.1:8793/', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
  const list = JSON.parse(process.argv[2]);
  for (const [name, ch, sty, show, size] of list) {
    const url = await p.evaluate(([ch, sty, show, size]) => { const cn = document.createElement('canvas'); cn.width = size; cn.height = Math.round(size * (window.__hk || 1.45)); __sky.previewChar(cn, ch, { sty, show }); return cn.toDataURL('image/png'); }, [ch, sty, show, size]);
    fs.writeFileSync(name + '.png', Buffer.from(url.split(',')[1], 'base64')); console.log('ok', name);
  }
  await b.close();
})();
