// Echte Spielszenen für die Store-Bilder. node capture.cjs <format> <sprachen|alle> <ausgabe> [szenen] [--pick]
// Voraussetzung: statischer Server mit www auf Port 8793. Zufall und Zeit sind fest, dadurch in jeder Sprache dieselbe Szene.
const { chromium } = require('playwright'); const fs = require('fs');
const FMT = { phone: [390, 855, 3], play: [390, 722, 3], ipad: [768, 1030, 2.25], pc: [1280, 720, 1.5] };
const [fmt, langs, out, only] = process.argv.slice(2); const PICK = process.argv.includes('--pick');
const ALL = ['de', 'en', 'es', 'fr', 'it', 'pt', 'tr', 'pl', 'id', 'ja', 'ko'], [W, H, D] = FMT[fmt], wait = ms => new Promise(r => setTimeout(r, ms));
const FL = { de: 'de', en: 'us', es: 'es', fr: 'fr', it: 'it', pt: 'br', tr: 'tr', pl: 'pl', id: 'id', ja: 'jp', ko: 'kr' };
const tp = y => `(() => { const g = __sky.G, y = ${y}; g.p.y = g.p.oy = y; g.p.x = g.p.ox = g.p.from = g.p.lane = 5; g.p.sw = 99; g.maxY = y + 20; g.cam = g.ocam = g.camHigh = y - 300; g.storm = g.cam - 900; g.genY = Math.max(g.genY, g.cam - 200); g.plats = []; g.items = []; g.obst = []; g.p.jet = 90; })()`;
const STEP = n => `(() => { for (let k = 0; k < ${n}; k++) { const G = __sky.G; if (G && !G.over && window.__think) { const c = __think(G); if (c) __sky.act(c); if (G.p.y < G.cam + 70 && !G.p.down) G.p.jet = Math.max(G.p.jet || 0, 24); G.storm = Math.min(G.storm, G.cam - 700); } window.__t += 1000 / 60; __sky.stepFrame(window.__t); } })()`;
const run = (char, y, style, extra) => async (p, S) => {
  await p.evaluate(([c, s]) => { __sky.save.char = c; if (s) __sky.save.style = { ...__sky.save.style, ...s }; __sky.startGame('endless'); }, [char, style || null]); await S(20); await p.evaluate(tp(y));
  await S(2); await wait(2600); await S(100); if (extra) await p.evaluate(extra); };
let tries = 0;
// Szene: [Vorbereitung, Bildschritt (60 = 1 s) je Format]
const SC = {
  duel: [async (p, S, o) => { await p.evaluate(() => { __sky.save.char = 'flammi'; window.__freeze = false; __sky.openDuel(); }); await wait(700); await p.click('#du-bot'); await wait(300);
    await p.evaluate(N => (__sky.DUEL.opps || []).forEach((q, i) => { q.n = N[i % N.length]; q.tw = 0; q.twS = 0; }), o); await wait(4400); await p.evaluate(() => { window.__t = performance.now(); window.__freeze = true; });
    // vorspulen, bis alle vier gut sichtbar nebeneinander stehen
    for (let k = 0; k < 110; k++) { await S(3); if (await p.evaluate(min => { const o = __sky.oppsOnScreen(), W = o.cw || innerWidth, H = o.ch || innerHeight, a = [o.me, ...o.opps].filter(q => q && !q.down && q.x > W * .09 && q.x < W * .88 && q.y > H * .2 && q.y < H * .84); if (a.length < min || a[0] !== o.me) return false; return a.every((q, i) => a.every((r, j) => i >= j || Math.hypot(q.x - r.x, (q.y - r.y) * 1.1) > W * .14)) && __sky.G.p.lane > 2 && __sky.G.p.lane < 8; }, tries < 5 ? 4 : 3)) { return true; } } return false; }, 0],
  lanes: [run('kiki', 5200), 120], worlds: [run('robo', 28600), 120], heaven: [run('glimmer', 99700), 120], worlds2: [run('pingo', +process.env.Y2 || 130500), 120],
  rush: [run('kiki', 40400, { jet: 'dragon', trail: 'rainbow', shoe: 'neon', hat: 'crown', face: 'stars' }, '__sky.G.p.rush = 900; __sky.G.rush = 1;'), 90],
};
const AT = { phone: { lanes: 80, worlds: 140, heaven: 80, worlds2: 80, rush: 80 }, play: { lanes: 60, worlds: 40, heaven: 80, worlds2: 80, rush: 60 }, ipad: { lanes: 60, worlds: 20, heaven: 80, worlds2: 40, rush: 80 }, pc: { lanes: 80, worlds: 60, heaven: 80, worlds2: 60, rush: 80 } }[fmt];
const UI = {
  home: async p => {},
  lobby: async (p, o, me) => { await p.evaluate(async ([N, me, a]) => { const { Net } = await import('./net.js'); const u = Net.uid(), s = __sky.save, st = s.style || {};
    const pl = [{ u, n: me, ch: 'flammi', st, av: a }, { u: 'p2', n: N[0], ch: 'kiki', st: { jet: 'dragon', trail: 'rainbow', shoe: 'neon', hat: 'crown' } }, { u: 'p3', n: N[1], ch: 'robo', st: { jet: 'classic', trail: 'fire', shoe: 'basic' } }, { u: 'p4', n: N[2], ch: 'sprout', st: { jet: 'classic', trail: 'fire', shoe: 'basic', hat: 'cap' } }];
    __sky.duelLobby({ code: 'K7QX2', host: u, players: pl, fill: [], rules: s.duelRules || {}, startAt: 0, pub: false }, false); clearInterval(__sky.DUEL.poll); }, [o, me, null]); },
  shop: async p => { await p.evaluate(() => __sky.openShop('chars')); },
  style: async p => { await p.evaluate(() => { const s = __sky.save; s.style = { ...s.style, jet: 'dragon', trail: 'rainbow', shoe: 'neon', hat: 'crown', face: 'stars' }; for (const k of ['jet:dragon', 'trail:rainbow', 'shoe:neon', 'hat:crown', 'face:stars']) if (!s.ownedStyle.includes(k)) s.ownedStyle.push(k); __sky.openShop('style', 'face'); }); },
  chest: async p => { await p.evaluate(async sd => { (await import('./net.js')).Net.hasServer = () => false; __seed(sd); }, +process.env.CSEED || 2); await p.evaluate(() => { __sky.save.chests = ['legend', 'gold', 'silver']; __sky.openChests(); }); await wait(1300); await p.evaluate(sd => { __seed(sd); document.getElementById('ch-open').click(); }, +process.env.CSEED || 5); await wait(+process.env.CW || 5200); },
};
(async () => {
  fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  for (const L of langs === 'alle' ? ALL : langs.split(',')) {
    const ME = L === 'de' ? 'Lena' : 'Emma', OPP = L === 'de' ? ['Mia', 'Leo', 'Yuki'] : ['Noah', 'Mia', 'Yuki'], today = new Date().toISOString().slice(0, 10);
    const SAVE = { tutorial: true, hintRuns: 99, name: ME, avatar: 'f:' + FL[L], coins: 12450, bestH: 8420, best: 31250, lastH: 6110, bonusDay: today, milestone: 1, worldMaxAt: 999999, games: 140, newW: Array.from({ length: 60 }, (_, i) => i), owned: ['hops', 'kiki', 'robo', 'sprout', 'glimmer', 'pingo', 'aurum', 'flammi'], char: 'hops', haptics: false, sound: false, streak: { day: today, count: 4, claimed: today } };
    const keys = [...Object.keys(SC), ...Object.keys(UI)]; tries = 0;
    while (keys.length) { const n = keys.shift(); if (only && !only.startsWith('--') && !only.split(',').includes(n)) continue;
      const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: D, hasTouch: fmt !== 'pc', isMobile: fmt !== 'pc', locale: L, serviceWorkers: 'block' });
      await c.addInitScript(([s, l, d]) => { localStorage.setItem('skyrush.lang', l); localStorage.setItem('skyrush.consent', JSON.stringify({ v: 1, ads: false, at: Date.now() })); localStorage.setItem('skyrush.save.v1', s); localStorage.setItem('sr_gfx', '0'); window.__noAutoGfx = true; window.__dprMax = d; window.__seed = q => { let r = q; Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647; }; }, [JSON.stringify(SAVE), L, D]);
      const p = await c.newPage(); p.on('pageerror', e => console.log('ERR', L, n, e.message));
      // schwebende Wörter (BOING! …) im Standbild weglassen
      await p.route('**/index.html*', async r => { const q = await r.fetch(); r.fulfill({ response: q, body: (await q.text()).replace('function word(x, y, txt, col, size = 26) {', 'function word(x, y, txt, col, size = 26) { return;') }); });
      await p.goto('http://127.0.0.1:8793/index.html?lang=' + L); await p.waitForFunction(() => window.__sky); await wait(1300);
      await p.evaluate(() => { __sky.closeSheet(); document.getElementById('h-full').hidden = true; __sky.refresh(); }); await wait(500);
      const S = k => p.evaluate(STEP(k)), shot = f => p.screenshot({ path: `${out}/${f}.png` });
      if (UI[n]) { if (n !== 'home') await UI[n](p, OPP, ME); await wait(n === 'home' ? 700 : 900); await shot(`${L}-${n}`); }
      else {
        await p.addStyleTag({ content: '#toast,#banner,.hint,.toast{visibility:hidden!important}' });
        await p.evaluate(async sd => { const { makeBot } = await import('./bot.js'); __seed(sd); window.__think = makeBot(.95, 7); window.__t = performance.now(); window.__freeze = true; }, +process.env.SEED || 77);
        const [prep] = SC[n]; if (await prep(p, S, OPP) === false && tries++ < 25) { await c.close(); keys.unshift(n); continue; }
        if (PICK) for (let k = 1; k <= 8; k++) { await S(20); await shot(`${L}-${n}-${k * 20}`); } else { for (let k = 0; n in AT && k < Math.floor(AT[n] / 20); k++) await S(20); 
          // Figur mittig, kein Rand im Bild, Lauf läuft noch
          let good = n === 'duel'; for (let k = 0; !good && k < 14; k++) { good = await p.evaluate(() => { const g = __sky.G, m = __sky.oppsOnScreen().me; return !!g && !g.over && g.p.lane > 2 && g.p.lane < 8 && !g.p.down && m.y > innerHeight * .28 && m.y < innerHeight * .72 && !(g.obst || []).some(o => Math.hypot((o.lane ?? o.x ?? 99) - g.p.x, ((o.y || 0) - g.p.y) / 120) < .9); }); if (!good) await S(5); }
          if (!good && tries++ < 8) { await c.close(); keys.unshift(n); continue; } tries = 0; if (n in AT) await S(1); await shot(`${L}-${n}`); }
      }
      await c.close(); } console.log(fmt, L); }
  await b.close(); })();
