// PC-Bilder für den Microsoft Store (1920x1080, 11 Sprachen): node msshots.cjs <url> <outdir> [ONLY=de,en]
const { chromium } = require('playwright'); const fs = require('fs');
const LANGS = ['de', 'en', 'es', 'fr', 'it', 'pt', 'tr', 'pl', 'id', 'ja', 'ko'], only = process.env.ONLY ? process.env.ONLY.split(',') : LANGS, wait = ms => new Promise(r => setTimeout(r, ms));
const FL = { de: 'de', en: 'us', es: 'es', fr: 'fr', it: 'it', pt: 'br', tr: 'tr', pl: 'pl', id: 'id', ja: 'jp', ko: 'kr' };
const teleport = (y, extra = '') => `(() => { const g = __sky.G, y = ${y}; g.p.y = g.p.oy = y; g.maxY = y + 20; g.cam = g.ocam = g.camHigh = y - 300; g.storm = g.cam - 600; g.genY = Math.max(g.genY, g.cam - 200); g.plats = []; g.items = []; g.obst = []; g.p.jet = 150; ${extra} })()`;

(async () => {
  const [url, out] = process.argv.slice(2), b = await chromium.launch();
  for (const L of only) {
    const ME = L === 'de' ? 'Lena' : 'Emma', OPP = L === 'de' ? ['Mia', 'Leo', 'Yuki'] : ['Noah', 'Mia', 'Yuki'], dir = `${out}/${L}`; fs.mkdirSync(dir, { recursive: true });
    const today = new Date().toISOString().slice(0, 10);
    const SAVE = { tutorial: true, hintRuns: 9, name: ME, avatar: 'f:' + FL[L], coins: 12450, bestH: 8420, best: 31250, lastH: 6110, bonusDay: today, milestone: 1, worldMaxAt: 999999, games: 140, newW: [19, 20, 21, 22, 23, 24, 25, 26], owned: ['hops', 'kiki', 'robo', 'sprout', 'glimmer', 'pingo', 'aurum', 'flammi'], char: 'hops', haptics: false, sound: false, streak: { day: today, count: 4, claimed: today } };
    const mk = async (extra = {}, base = url) => {
      const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5, locale: L, serviceWorkers: 'block' });
      await ctx.addInitScript(([s, l]) => { localStorage.setItem('skyrush.lang', l); localStorage.setItem('skyrush.consent', JSON.stringify({ v: 1, ads: false, at: Date.now() })); localStorage.setItem('skyrush.save.v1', s); localStorage.setItem('sr_gfx', '0'); window.__noAutoGfx = true; window.__dprMax = 1.5; }, [JSON.stringify({ ...SAVE, ...extra }), L]);
      const p = await ctx.newPage(); p.on('pageerror', e => console.log('ERR', L, e.message));
      const N = [['LunaSprung', 'f:jp', 91], ['NordStern', 'c:kiki:3:crown:stars', 88], ['Remi', 'f:fr', 84], [ME, SAVE.avatar, 80], ['SkyTom', 'c:robo:4:none:cool', 74], ['Aylin', 'f:tr', 69], ['HighlandHop', 'f:gb-sct', 63], ['SofiaVuela', 'f:es', 58]];
      await p.route('**/api/leaderboard*', r => { const uid = new URL(r.request().url()).searchParams.get('uid'); r.fulfill({ json: { top: N.map((x, i) => ({ user_id: x[0] === ME ? uid : 'u' + i, name: x[0], avatar: x[1], score: x[2] * 105 })), me: { rank: 4, total: 1280 } } }); });
      await p.goto(base, { waitUntil: 'load' }); await p.waitForFunction(() => window.__sky); await wait(1600);
      await p.evaluate(() => { document.getElementById('h-full').hidden = true; __sky.closeSheet(); }); await wait(700); return p;
    };
    const shot = (p, n) => p.screenshot({ path: `${dir}/${n}.png` });
    let p = await mk(); await shot(p, '1-home');
    await p.click('#b-look'); await wait(700); await shot(p, '5-looks'); await p.evaluate(() => __sky.closeSheet()); await wait(400);
    await p.evaluate(() => __sky.openShop('chars')); await wait(900); await shot(p, '6-shop'); await p.context().close();
    p = await mk({}, 'http://sd.localhost:8140/'); await p.evaluate(m => { Object.assign(__sky.save, { name: m[0], avatar: m[1], coins: 12450 }); __sky.refresh(); }, [ME, SAVE.avatar]); await wait(300); await p.click('#b-lb'); await wait(1300); await shot(p, '4-rank'); await p.context().close();
    p = await mk({ char: 'kiki', style: { jet: 'dragon', trail: 'rainbow', shoe: 'neon', land: 'dust', hat: 'crown', face: 'stars' } });
    await p.evaluate(() => __sky.startGame('endless')); await wait(900);
    await p.evaluate(teleport(120100)); await p.evaluate(() => { __sky.G.p.rush = 320; __sky.G.rush = 1; }); await wait(3300); await shot(p, '3-run'); await p.context().close();
    p = await mk({ char: 'flammi' }); await p.evaluate(() => __sky.openDuel()); await wait(700); await p.click('#du-bot'); await wait(300);
    await p.evaluate(N => (__sky.DUEL.opps || []).forEach((o, i) => { o.n = N[i % N.length]; }), OPP); await wait(+process.env.DW || 6200); await p.evaluate(async () => { document.getElementById('banner').style.visibility = document.getElementById('toast').style.visibility = 'hidden'; const g = __sky.G, q = g.p; __sky.DUEL.opps.forEach((o, i) => { const l = q.lane + [-2, 2, -3][i], y = q.y + [150, 40, -70][i]; Object.assign(o.s.p, { x: l, ox: l, lane: l, y, oy: y, down: 0 }); o.fx = o.fy = 0; o.tw = 0; o.twS = 0; }); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); window.__freeze = true; }); await shot(p, '2-duel'); await p.context().close(); console.log(L);
  }
  await b.close();
})();
