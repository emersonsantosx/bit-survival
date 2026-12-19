/* Pausa (um jogador): o AudioContext fica suspenso e nenhum som segue tocando; ao continuar volta. No multiplayer nao suspende.
   Uso: node tests/teste-audio-pausa.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 875, height: 403 } })).newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; showScreen(null); newGame(); zombies = []; animals = []; document.getElementById('hud').classList.remove('hide'); state = 'play'; aud(); });
  await pg.waitForTimeout(500);
  const st = () => pg.evaluate(() => AC.state);
  ok(await st() === 'running', 'jogando: audio rodando (' + await st() + ')');
  await pg.evaluate(() => { pauseReadyAt = 0; pause(); });
  await pg.waitForTimeout(2000);
  ok(await st() === 'suspended', 'pausado: audio suspenso (' + await st() + ')');
  await pg.evaluate(() => { pauseReadyAt = 0; resume(); });
  await pg.waitForTimeout(500);
  ok(await st() === 'running', 'continuar: audio volta (' + await st() + ')');
  await pg.evaluate(() => { MP.active = true; state = 'pause'; });
  await pg.waitForTimeout(400);
  ok(await st() === 'running', 'multiplayer: o audio nao suspende na pausa (' + await st() + ')');
  ok(errs.length === 0, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
