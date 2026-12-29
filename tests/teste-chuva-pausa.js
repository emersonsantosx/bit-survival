/* A chuva e o ambiente (vento) calam na pausa, no craft, na tela de morte, no susto e no menu, e voltam ao retomar (js/57 contAtivos).
   Antes so o update() mexia neles, entao a chuva seguia tocando com a pausa aberta. Uso: node tests/teste-chuva-pausa.js [caminho/index.html] */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; startGame(); zombies.length = 0; aud(); weather = 'rain'; wxIntensity = 1; try { WX.amt = 1; } catch (e) {} });
  const niv = () => pg.evaluate(() => ({ chuva: rainNoise ? rainNoise.master.gain.value : -1, amb: ambientGain ? ambientGain.gain.value : -1, ligada: rainSt.on, parado: AC.state === 'suspended' }));
  await pg.waitForTimeout(2500);
  const jogo = await niv();
  ok(jogo.ligada && jogo.chuva > 0.01, 'jogando com chuva: o som da chuva toca (' + jogo.chuva.toFixed(3) + ')');
  ok(jogo.amb > 0.001, 'jogando: o ambiente toca (' + jogo.amb.toFixed(4) + ')');
  for (const est of ['pause', 'craft', 'dead', 'susto']) {
    await pg.evaluate(e => { state = e; }, est); await pg.waitForTimeout(3500);   // o volume desce em curva: espera ele chegar ao fim
    const p = await niv();
    ok(!p.ligada && (p.chuva < 0.002 || p.parado),   // com o audio suspenso nada toca, mesmo que o numero pare no meio da descida
      'em "' + est + '" a chuva cala (' + p.chuva.toFixed(4) + ')');
    ok(p.amb < 0.002 || p.parado, 'em "' + est + '" o ambiente cala (' + p.amb.toFixed(4) + ')');
    await pg.evaluate(() => { state = 'play'; }); await pg.waitForTimeout(2500);
    const v = await niv();
    ok(v.ligada && v.chuva > 0.01, 'ao voltar de "' + est + '" a chuva volta (' + v.chuva.toFixed(3) + ')');
    ok(v.amb > 0.001, 'ao voltar de "' + est + '" o ambiente volta (' + v.amb.toFixed(4) + ')');
  }
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
