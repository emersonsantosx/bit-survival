/* Quiosque, posto de salva-vidas, bicicleta e bloco de gelo em 3/4 (js/69): desenham sem erro, com topo e frente aparecendo.
   Uso: node tests/teste-estruturas-34.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; showScreen(null);
    worldSeed = 8; cityLayoutSet(5); genWorld(8); newGame(); state = 'play'; curSlot = 1;
    const o = {}, W = ctx.canvas.width;
    for (const t of ['kiosk', 'lifeguard', 'bike', 'frozen']) {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, ctx.canvas.height);
      const x = 200, y = 200; drawDecoration0({ type: t, x, y, seed: .5, kind: 'wood', v: 1, dir: 'n' });
      const im = ctx.getImageData(x - 40, y - 70, 80, 80).data, linhas = new Set();
      for (let i = 0; i < im.length; i += 4) if (im[i] + im[i + 1] + im[i + 2] > 60) linhas.add(Math.floor(i / 4 / 80));
      o[t] = linhas.size;   // linhas (de 80) com algum pixel pintado: altura visivel da estrutura
    }
    o.api = typeof estrutura34 === 'function' && estrutura34('nada', 0, 0) === false;
    return o;
  });
  ok(r.api, 'estrutura34 ignora tipos que nao sao dela');
  ok(r.kiosk >= 30 && r.lifeguard >= 40 && r.bike >= 8 && r.frozen >= 15, 'as quatro estruturas desenham com altura de verdade ' + JSON.stringify(r));
  ok(errs.length === 0, 'sem erros de JS ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
