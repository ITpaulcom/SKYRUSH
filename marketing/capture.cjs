// Werbe-Videos Sky Duell: echte Spielszenen Bild für Bild (30 fps) aufnehmen – je Szene ein MP4 ohne Text.
// node capture.cjs <W> <H> <dpr> <lang> <name> [szene,szene] [--probe]
const { chromium } = require('playwright');
const fs = require('fs'), { execSync } = require('child_process');
const [W, H, DPR, LANG, NAME] = [+process.argv[2], +process.argv[3], +process.argv[4], process.argv[5], process.argv[6]];
const ONLY = process.argv[7] && !process.argv[7].startsWith('--') ? process.argv[7].split(',') : null;
const PROBE = process.argv.includes('--probe');
const OUT = `/home/claude/mkt/raw/${NAME}`; fs.mkdirSync(OUT, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));
const today = new Date().toISOString().slice(0, 10);
const ME = LANG === 'de' ? 'Lena' : 'Emma';
const OPP = LANG === 'de' ? ['Mia', 'Leo', 'Yuki'] : ['Noah', 'Mia', 'Yuki'];
const SAVE = { tutorial: true, hintRuns: 9, name: ME, country: LANG === 'de' ? 'DE' : 'US', coins: 12450, bestH: 8420, best: 31250, lastH: 6110, bonusDay: today, milestone: 1, worldMaxAt: 999999,
  newW: [19, 20, 21, 22, 23, 24, 25, 26], owned: ['hops', 'kiki', 'robo', 'sprout', 'glimmer', 'pingo', 'aurum', 'flammi'], char: 'hops', haptics: false, sound: false,
  streak: { day: today, count: 4, claimed: today } };
const BOT = `(async () => { const { makeBot } = await import('./bot.js'); window.__think = makeBot(.9, 7); })()`;
const teleport = (y, extra = '') => `(() => { const g = __sky.G, y = ${y}; g.p.y = g.p.oy = y; g.maxY = y + 20; g.cam = g.ocam = g.camHigh = y - 300; g.storm = g.cam - 600; g.genY = Math.max(g.genY, g.cam - 200); g.plats = []; g.items = []; g.obst = []; g.p.jet = 150; ${extra} })()`;
const names = `(N => { (__sky.DUEL.opps || []).forEach((o, i) => { o.n = N[i % N.length]; o.tw = 0; o.twS = 0; }); })(${JSON.stringify(OPP)})`;
// Szenen: prep (läuft vor dem Einfrieren, Echtzeit), secs, play (Bot spielt beim Aufnehmen), after (je Bild)
const SCENES = {
  duel: { secs: 7, play: true, prep: async p => {
    await p.evaluate(() => { __sky.save.char = 'flammi'; __sky.openDuel(); }); await wait(700); await p.click('#du-bot'); await wait(300);
    await p.evaluate(names); await wait(4100); await p.evaluate(BOT);
    // Aufnahme beginnt direkt beim Start („LOS!“): alle vier stehen nebeneinander im Bild
  } },
  lobby: { secs: 3, play: false, prep: async p => {
    await p.evaluate(async ([N, me]) => {
      const { Net } = await import('./net.js'); const u = Net.uid(), s = __sky.save, st = s.style || {};
      const pl = [{ u, n: me, ch: 'flammi', st }, { u: 'p2', n: N[0], ch: 'kiki', st: { jet: 'dragon', trail: 'rainbow', shoe: 'neon', hat: 'crown' } },
        { u: 'p3', n: N[1], ch: 'robo', st: { jet: 'classic', trail: 'fire', shoe: 'basic' } }, { u: 'p4', n: N[2], ch: 'sprout', st: { jet: 'classic', trail: 'fire', shoe: 'basic', hat: 'cap' } }];
      __sky.duelLobby({ code: 'K7QX2', host: u, players: pl, fill: [], rules: s.duelRules || {}, startAt: 0, pub: false }, false);
      clearInterval(__sky.DUEL.poll);   // ohne Server: Abfrage stoppen, sonst springt der Raum nach ~6 s zurück ins Duell-Menü
    }, [OPP, ME]); await wait(1300);
  } },
  worlds: { secs: 4, play: true, prep: async p => { await p.evaluate(() => { __sky.save.char = 'robo'; __sky.startGame('endless'); }); await wait(500); await p.evaluate(teleport(17400)); await p.evaluate(BOT); } },
  rush: { secs: 4, play: true, prep: async p => {
    await p.evaluate(() => { __sky.save.char = 'kiki'; __sky.save.style = { ...__sky.save.style, jet: 'dragon', trail: 'rainbow', shoe: 'neon', hat: 'crown', face: 'stars' }; __sky.startGame('endless'); }); await wait(500);
    await p.evaluate(teleport(120100)); await p.evaluate(BOT); await p.evaluate(() => { __sky.G.p.rush = 320; __sky.G.rush = 1; });
  } },
  gate: { secs: 4, play: true, prep: async p => { await p.evaluate(() => { __sky.save.char = 'glimmer'; __sky.startGame('endless'); }); await wait(500); await p.evaluate(teleport(100700)); await p.evaluate(BOT); } },
  candy: { secs: 4, play: true, prep: async p => { await p.evaluate(() => { __sky.save.char = 'aurum'; __sky.startGame('endless'); }); await wait(500); await p.evaluate(teleport(130100)); await p.evaluate(BOT); } },
  // Schluss eines Duells: letzte Sekunden, dann Ergebnis mit Platz 1
  finish: { secs: 6, play: true, prep: async p => {
    await p.evaluate(() => { __sky.save.char = 'flammi'; __sky.openDuel(); }); await wait(700); await p.click('#du-bot'); await wait(300);
    await p.evaluate(names); await wait(4100); await p.evaluate(BOT);
    await p.evaluate(teleport(22100, 'g.p.jet = 0;')); await p.evaluate(() => { const G = __sky.G; G.tick = Math.max(G.tick, (__sky.DUEL.rules.time || 5400) - 60 * 2.6); });
  } },
  home: { secs: 3, play: false, prep: async p => { await wait(400); } },
};
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, locale: LANG === 'de' ? 'de-DE' : 'en-US', isMobile: W < H, hasTouch: W < H });
  await ctx.addInitScript(([s, l, d]) => { try { localStorage.setItem('skyrush.save.v1', s); localStorage.setItem('skyrush.lang', l); localStorage.setItem('sr_gfx', '0'); } catch {} window.__noAutoGfx = true; window.__dprMax = d; }, [JSON.stringify(SAVE), LANG, DPR]);
  const pg = await ctx.newPage(); pg.on('pageerror', e => console.error('PAGEERROR', e.message));
  for (const [sn, sc] of Object.entries(SCENES)) {
    if (ONLY && !ONLY.includes(sn)) continue;
    await pg.goto(`http://127.0.0.1:8793/index.html?lang=${LANG}`); await pg.waitForFunction(() => window.__sky, null, { timeout: 15000 }); await wait(1200);
    await pg.evaluate(() => { try { __sky.closeSheet(); } catch {} });
    await sc.prep(pg);
    await pg.evaluate(() => { window.__freeze = true; window.__t = performance.now(); });
    const DIR = `${OUT}/${sn}`; fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true });
    const frames = PROBE ? 1 : Math.round(sc.secs * 30);
    const step = sc.play ? () => { for (let k = 0; k < 2; k++) { const G = __sky.G; if (G && !G.over && window.__think) { const c = __think(G); if (c) __sky.act(c); if (G.p.y < G.cam + 70 && !G.p.down) G.p.jet = Math.max(G.p.jet || 0, 24); } window.__t += 1000 / 60; __sky.stepFrame(window.__t); } }
                         : () => { for (let k = 0; k < 2; k++) { window.__t += 1000 / 60; __sky.stepFrame(window.__t); } };
    // Probe: ein paar Bilder vorspulen, damit die Szene in Bewegung ist
    if (PROBE) for (let k = 0; k < 45; k++) await pg.evaluate(step);
    for (let f = 0; f < frames; f++) {
      await pg.evaluate(step);
      await pg.screenshot({ path: `${DIR}/f${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 });
    }
    if (!PROBE) {
      const tmp = `${OUT}/${sn}.tmp.mp4`;
      execSync(`ffmpeg -y -loglevel error -framerate 30 -i ${DIR}/f%05d.jpg -c:v libx264 -preset veryfast -crf 17 -pix_fmt yuv420p -r 30 ${tmp}`);
      fs.renameSync(tmp, `${OUT}/${sn}.mp4`);
    }
    console.error(NAME, sn, 'fertig', frames, 'Bilder');
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
