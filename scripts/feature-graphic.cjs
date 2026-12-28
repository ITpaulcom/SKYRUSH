// Vorstellungsgrafik für Google Play (1024×500) im Look des Menüs „Abendrot“: node scripts/feature-graphic.cjs <url> <out.png>
const { chromium } = require('playwright');
(async () => {
  const [url, out] = process.argv.slice(2), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 2 });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.addInitScript(() => { localStorage.setItem('skyrush.lang', 'de'); localStorage.setItem('skyrush.consent', JSON.stringify({ v: 1, ads: false, at: Date.now() })); });
  await p.goto(url, { waitUntil: 'load' }); await p.waitForFunction(() => window.__sky); await p.waitForTimeout(1200);
  await p.evaluate(async () => {
    await document.fonts.load('800 100px "Bricolage Grotesque"'); await document.fonts.load('700 20px "Bricolage Grotesque"');
    const W = 2048, H = 1000, c = document.createElement('canvas'); c.width = W; c.height = H; c.style.cssText = 'position:fixed;inset:0;width:1024px;height:500px;z-index:999999'; document.body.append(c); const g = c.getContext('2d');
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const lin = (y0, y1, st) => { const l = g.createLinearGradient(0, y0, 0, y1); st.forEach(([o, k]) => l.addColorStop(o, k)); return l; };
    g.fillStyle = lin(0, H, [[0, '#E9483F'], [.45, '#FF7A50'], [.8, '#FFA868'], [1, '#FFB877']]); g.fillRect(0, 0, W, H);
    // Sonne
    const SX = 1370, SY = 520, SR = 390; let rg = g.createRadialGradient(SX, SY, SR * .7, SX, SY, SR * 2.1); rg.addColorStop(0, 'rgba(255,226,140,.75)'); rg.addColorStop(1, 'rgba(255,226,140,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
    g.fillStyle = lin(SY - SR, SY + SR, [[0, '#FFEFB0'], [1, '#FFB341']]); g.beginPath(); g.arc(SX, SY, SR, 0, 7); g.fill();
    // Stadt in drei Ebenen
    for (const [col, lo, hi, w0, w1, win] of [['rgba(196,72,108,.55)', 250, 470, 90, 170, 0], ['rgba(112,38,118,.85)', 150, 340, 100, 180, .35], ['#2E1252', 70, 215, 110, 200, .5]]) {
      let x = -40; while (x < W) { const w = Math.round(w0 + rnd() * (w1 - w0)), h = lo + rnd() * (hi - lo); g.fillStyle = col; g.fillRect(x, H - h, w, h); if (rnd() < .4) g.fillRect(x + w * .3, H - h - 34, w * .28, 36);
        if (win) { g.fillStyle = `rgba(255,206,110,${win})`; for (let yy = H - h + 26; yy < H - 14; yy += 38) for (let xx = x + 18; xx < x + w - 24; xx += 32) if (rnd() < .42) g.fillRect(xx, yy, 12, 17); } x += w; } }
    // Plattform wie im Spiel
    const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
    const plat = (x, y, w, col) => { const h = 50; g.fillStyle = 'rgba(27,18,64,.22)'; rr(x - w / 2 + 6, y + 12, w, h, 25); g.fill(); g.fillStyle = col; rr(x - w / 2, y, w, h, 25); g.fill(); g.save(); rr(x - w / 2, y, w, h, 25); g.clip(); g.fillStyle = '#fff'; g.globalAlpha = .92; rr(x - w / 2, y - 8, w, 29, 14); g.fill(); g.restore(); g.strokeStyle = '#1B1240'; g.lineWidth = 9; rr(x - w / 2, y, w, h, 25); g.stroke(); };
    const coin = (x, y, r, k = 1) => { g.save(); g.translate(x, y); g.scale(k, 1); g.fillStyle = '#FFC83D'; g.strokeStyle = '#1B1240'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke(); g.strokeStyle = '#E38E12'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, r * .58, 0, 7); g.stroke(); g.restore(); };
    plat(985, 778, 240, '#35C4FF'); plat(1345, 846, 270, '#B28CFF'); plat(1712, 640, 240, '#3FE0A2'); plat(1905, 884, 220, '#FFC83D');
    for (const [x, y, r, k] of [[985, 190, 27, 1], [985, 268, 26, .55], [1130, 330, 26, .8], [1560, 150, 27, 1], [1930, 300, 27, 1], [1930, 222, 26, .6], [1560, 770, 26, .7]]) coin(x, y, r, k);
    // Figuren mit Namensschild
    const who = (k, x, y, size, name, col, ink, sty, crown) => {
      const Z = 1.9, HH = 1.75, cv = document.createElement('canvas'); cv.width = size; cv.height = Math.round(size * HH); const cx = cv.getContext('2d'); cx.scale(Z, Z); __sky.previewChar({ width: size / Z, height: size / Z, getContext: () => cx }, k, { sty: { jet: 'classic', trail: 'fire', shoe: 'basic', land: 'dust', hat: 'none', face: 'happy', ...sty }, show: 'dress' }); g.drawImage(cv, x - size / 2, y - size / 2);
      const d = cv.getContext('2d').getImageData(0, 0, size, size).data; let top = 0; o: for (; top < size; top++) for (let i = 0; i < size; i++) if (d[(top * size + i) * 4 + 3] > 40) break o;
      const fs = size > 420 ? 46 : 36, ty = y - size / 2 + top - fs * 1.05; g.font = `700 ${fs}px "Bricolage Grotesque"`; const tw = g.measureText(name).width + fs * 1.3, th = fs * 1.5;
      g.fillStyle = col; g.strokeStyle = '#1B1240'; g.lineWidth = 7; rr(x - tw / 2, ty - th / 2, tw, th, th / 2); g.fill(); g.stroke(); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, x, ty + 3);
      if (crown) { g.save(); g.translate(x, ty - th / 2 - 30); g.fillStyle = '#FFC83D'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-36, 18); g.lineTo(-42, -20); g.lineTo(-18, -3); g.lineTo(0, -31); g.lineTo(18, -3); g.lineTo(42, -20); g.lineTo(36, 18); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    };
    who('kiki', 985, 585, 370, 'Mia', '#FF5C8A', '#fff', { trail: 'rainbow' });
    who('robo', 1712, 445, 370, 'Leo', '#3FE0A2', '#1B1240', { face: 'cool' });
    who('flammi', 1905, 715, 310, 'Yuki', '#B28CFF', '#1B1240', {});
    who('hops', 1345, 500, 580, 'Hops', '#FFC83D', '#1B1240', {}, true);
    // Schriftzug wie im Menü
    const t = document.createElement('div'); t.style.cssText = 'position:fixed;left:52px;top:74px;z-index:1000000;font:800 186px/.84 "Bricolage Grotesque";font-stretch:75%;letter-spacing:-.005em;color:#FFF1D2;text-shadow:0 6px 0 rgba(58,24,104,.28)'; t.innerHTML = 'Sky<br>Duell'; document.body.append(t);
  });
  await p.waitForTimeout(500); await p.screenshot({ path: out + '.2x.png' }); await b.close();
})();
