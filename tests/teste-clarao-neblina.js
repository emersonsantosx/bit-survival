/* Clarao no fim da tarde/noite: a neblina da cidade deixava ctx.globalAlpha baixo (faixa estreita em que a neblina e fraca),
   e a camada de cor do entardecer/noite era desenhada quase transparente por um quadro, como se sumisse por um instante.
   Uso: node tests/teste-clarao-neblina.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 875, height: 403 }, deviceScaleFactor: 1 })).newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; showScreen(null); newGame(); zombies = []; animals = []; document.getElementById('hud').classList.remove('hide'); state = 'play'; });
  await pg.waitForTimeout(200);
  const r = await pg.evaluate(() => {
    let testados = 0, vazou = 0, faixa = 0, ex = null;
    for (let seed = 1; seed <= 60; seed++) {
      worldSeed = seed * 37 + 5;
      for (let hr = 0; hr < 24; hr += 0.05) {
        T = ((hr - START_HOUR + 24) % 24) / 24 * DAY_SECONDS;
        const fa = window.fogAmount(); testados++;
        if (fa > .02 && fa <= .03) faixa++;
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
        window.drawFog(camX, camX + W, camY, camY + H);
        if (ctx.globalAlpha !== 1) { vazou++; if (!ex) ex = { seed, hr, fa, a: ctx.globalAlpha }; }
      }
    }
    return { testados, vazou, faixa, ex };
  });
  ok(r.faixa > 0, 'a varredura passa pela faixa de neblina fraca (' + r.faixa + ' amostras de ' + r.testados + ')');
  ok(r.vazou === 0, 'drawFog devolve globalAlpha 1 em todas as amostras (vazamentos: ' + r.vazou + (r.ex ? ' ex ' + JSON.stringify(r.ex) : '') + ')');
  ok(errs.length === 0, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
