/* Sons da lua de sangue (js/67-sons-lua.js): window.luaSom toca as 4 amostras aprovadas
   (sobe, onda, chefe, fim) no gancho de js/65; sem a gravacao cai pro grave antigo.
   Renderiza offline e confere audivel, sem estourar, diferentes e volume de ambiente.
   Uso: node tests/teste-sons-lua.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    window.__render = async (fn, amb) => {
      aud();
      const off = new OfflineAudioContext(1, 44100 * 3.4, 44100), real = { AC, nbuf, AOUT };
      const nb = off.createBuffer(1, nbuf.length, 44100); nb.copyToChannel(nbuf.getChannelData(0), 0);
      AC = off; nbuf = nb; AOUT = off.createGain(); AOUT.connect(off.destination);
      const cm = CFG.master, ca = CFG.amb; CFG.master = 1; CFG.amb = amb == null ? 1 : amb;
      try { fn(); } finally { AC = real.AC; nbuf = real.nbuf; AOUT = real.AOUT; CFG.master = cm; CFG.amb = ca; }
      const d = (await off.startRendering()).getChannelData(0);
      let pk = 0, e = 0, zc = 0, act = 0;
      for (let i = 0; i < d.length; i++) { const s = d[i]; pk = Math.max(pk, Math.abs(s)); e += s * s; if (i && (s >= 0) !== (d[i - 1] >= 0)) zc++; }
      { let c = 0; for (let i = 0; i < d.length; i++) { c += d[i] * d[i]; if (c < e * .97) act = i / 44100; } }
      return { pk, rms: Math.sqrt(e / d.length), zc: zc / d.length * 44100 / 1000, dur: act };
    };
  });
  await pg.evaluate(() => { aud(); carregarLuaSons(); });
  await pg.waitForFunction(() => Object.keys(LUA_SOM_BUF).length >= 4 && Object.values(LUA_SOM_BUF).every(v => v), { timeout: 8000 });
  const NOMES = ['sobe', 'onda', 'chefe', 'fim'];
  const rs = [];
  for (const n of NOMES) {
    const r = await pg.evaluate(n => __render(() => window.luaSom(n)), n);
    rs.push(r);
    console.log(n.padEnd(6), JSON.stringify(r, (_, v) => typeof v === 'number' ? +v.toFixed(3) : v));
    ok(r.pk > .02, n + ': audivel (pico ' + r.pk.toFixed(3) + ')');
    ok(r.pk < 1.0, n + ': sem estourar (pico ' + r.pk.toFixed(3) + ')');
    ok(r.dur > .5 && r.dur < 3.4, n + ': duracao do aviso (' + r.dur.toFixed(2) + ' s)');
  }
  let minD = 9, par = '';
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const d = Math.hypot((rs[i].zc - rs[j].zc) / 2, (rs[i].dur - rs[j].dur) / 1.5, (rs[i].rms - rs[j].rms) * 8);
    if (d < minD) { minD = d; par = NOMES[i] + ' x ' + NOMES[j]; }
  }
  ok(minD > .04, 'os 4 sons sao diferentes (par mais proximo: ' + par + ', distancia ' + minD.toFixed(3) + ')');
  const mudo = await pg.evaluate(() => __render(() => window.luaSom('sobe'), 0));
  ok(mudo.pk < .01, 'respeita o volume de ambiente (' + mudo.pk.toFixed(3) + ')');
  const fb = await pg.evaluate(async () => {
    const salvo = LUA_SOM_BUF.sobe; LUA_SOM_BUF.sobe = false;
    const r = await __render(() => window.luaSom('sobe'));
    LUA_SOM_BUF.sobe = salvo; return r;
  });
  ok(fb.pk > .005, 'sem a gravacao, cai pro grave antigo (' + fb.pk.toFixed(3) + ')');
  const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  ok(/window\.luaSom/.test(src('js/65-lua-de-sangue.js')), 'js/65 chama o gancho window.luaSom');
  ok(/js\/67-sons-lua\.js\?v=/.test(src('index.html')), 'index.html carrega js/67-sons-lua.js');
  ok(errs.length === 0, 'sem erros de pagina (' + errs.join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
