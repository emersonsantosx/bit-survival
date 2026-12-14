/* Sons reais de carinho (js/63-sons-carinho.js): os 10 bichos de carinho tocam gravacao
   real (CC0) no petAnimal; idle de ambiente continua sintetizado. Renderiza offline e
   confere audivel, sem estourar, especies diferentes, volume de efeitos e fallback.
   Uso: node tests/teste-sons-carinho.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const fs = require('fs');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; startGame(); zombies.length = 0; });
  await pg.waitForTimeout(400);
  await pg.evaluate(() => {
    window.__render = async (fn, sfx) => {
      aud();
      const off = new OfflineAudioContext(1, 44100 * 2.6, 44100), real = { AC, nbuf, AOUT };
      const nb = off.createBuffer(1, nbuf.length, 44100); nb.copyToChannel(nbuf.getChannelData(0), 0);
      AC = off; nbuf = nb; AOUT = off.createGain(); AOUT.connect(off.destination);
      const cm = CFG.master, cs = CFG.sfx; CFG.master = 1; CFG.sfx = sfx == null ? 1 : sfx;
      for (const k in _sndT) delete _sndT[k];
      try { fn(); } finally { AC = real.AC; nbuf = real.nbuf; AOUT = real.AOUT; CFG.master = cm; CFG.sfx = cs; }
      const d = (await off.startRendering()).getChannelData(0);
      let pk = 0, e = 0, zc = 0, act = 0;
      for (let i = 0; i < d.length; i++) { const s = d[i]; pk = Math.max(pk, Math.abs(s)); e += s * s; if (i && (s >= 0) !== (d[i - 1] >= 0)) zc++; }
      { let c = 0; for (let i = 0; i < d.length; i++) { c += d[i] * d[i]; if (c < e * .97) act = i / 44100; } }
      return { pk, rms: Math.sqrt(e / d.length), zc: zc / d.length * 44100 / 1000, dur: act };
    };
  });
  await pg.evaluate(() => { aud(); carregarPetSons(); });
  await pg.waitForFunction(() => Object.keys(PET_SOM_BUF).length >= 10 && Object.values(PET_SOM_BUF).every(v => v), { timeout: 8000 });
  const ESPECIES = ['dog', 'cat', 'fox', 'afox', 'squirrel', 'rabbit', 'lizard', 'camel', 'pigeon', 'raccoon'];
  const rs = [];
  for (const k of ESPECIES) {
    const r = await pg.evaluate(k => __render(() => petVoice({ k, x: P.x + 10, y: P.y })), k);
    rs.push(r);
    console.log(k.padEnd(9), JSON.stringify(r, (_, v) => typeof v === 'number' ? +v.toFixed(3) : v));
    ok(r.pk > .02, k + ': carinho audivel (pico ' + r.pk.toFixed(3) + ')');
    ok(r.pk < 1.0, k + ': sem estourar (pico ' + r.pk.toFixed(3) + ')');
    ok(r.dur > .1 && r.dur < 2.6, k + ': duracao de um carinho (' + r.dur.toFixed(2) + ' s)');
  }
  let minD = 9, par = '';
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const d = Math.hypot((rs[i].zc - rs[j].zc) / 2, (rs[i].dur - rs[j].dur) / 1.5, (rs[i].rms - rs[j].rms) * 8);
    if (d < minD) { minD = d; par = ESPECIES[i] + ' x ' + ESPECIES[j]; }
  }
  ok(minD > .04, 'as 10 especies soam diferentes (par mais proximo: ' + par + ', distancia ' + minD.toFixed(3) + ')');
  const mudo = await pg.evaluate(() => __render(() => petVoice({ k: 'dog', x: P.x + 10, y: P.y }), 0));
  ok(mudo.pk === 0, 'respeita o volume de efeitos (' + mudo.pk + ')');
  const longe = await pg.evaluate(() => __render(() => petVoice({ k: 'dog', x: P.x + 900, y: P.y })));
  ok(longe.pk < .005, 'longe nao toca (' + longe.pk.toFixed(3) + ')');
  const fb = await pg.evaluate(async () => {
    const salvo = PET_SOM_BUF.cat; PET_SOM_BUF.cat = false;
    const r = await __render(() => { if (!petVoice({ k: 'cat', x: P.x + 10, y: P.y })) animalVoice({ k: 'cat', x: P.x + 10, y: P.y }, 'idle'); });
    PET_SOM_BUF.cat = salvo; return r;
  });
  ok(fb.pk > .005, 'sem a gravacao, cai pro idle sintetizado (' + fb.pk.toFixed(3) + ')');
  const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  ok(/petVoice\(a\)/.test(src('js/09-milharal-geracao.js')), 'petAnimal toca o som real');
  ok(/petVoice\(a\)/.test(src('js/10-jogo-saves.js')), 'petDo do convidado toca o som real');
  ok(/js\/63-sons-carinho\.js\?v=/.test(src('index.html')), 'index.html carrega js/63-sons-carinho.js');
  ok(errs.length === 0, 'sem erros de pagina (' + errs.join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
