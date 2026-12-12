/* Dormir: zumbi do outro lado da parede nao bloqueia o sono dentro de casa;
   zumbi no mesmo predio ou enxergando o jogador continua bloqueando.
   Uso: node tests/teste-sono-zumbi.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = 'city'; pendingSlot = 1; showScreen(null); newGame(); state = 'play';
    animals.length = 0;
    dark = 1; P.bleed = false; P.food = 50; P.water = 50; P.tw = 0; P.dead = false; if (window.GH) GH.on = false;
    const o = {};
    const zumbi = (x, y) => { zombies.length = 0; spawnZ(x, y, 0); return zombies[zombies.length - 1]; };
    // ao relento, zumbi perto enxergando: bloqueia
    P.inside = null; P.x = 600; P.y = 600;
    zumbi(P.x + 100, P.y);
    o.relento = sleepBlock();
    // ao relento, zumbi longe: nao bloqueia
    zumbi(P.x + 300, P.y);
    o.longe = sleepBlock();
    // dentro de casa, zumbi do outro lado da parede a 40 px: nao bloqueia
    const casa = blds.find(q => q.w > 80 && q.h > 60) || blds[0];
    P.inside = casa; P.x = casa.x + 20; P.y = casa.y + casa.h / 2;
    zumbi(casa.x - 20, P.y);
    o.foraDaCasa = sleepBlock();
    // zumbi dentro da mesma casa: bloqueia
    zumbi(P.x + 30, P.y);
    o.dentroDaCasa = sleepBlock();
    return o;
  });
  ok(r.relento === 'Há zumbis por perto', 'ao relento com zumbi perto bloqueia (' + r.relento + ')');
  ok(r.longe === null, 'zumbi longe nao bloqueia');
  ok(r.foraDaCasa === null, 'dentro de casa, zumbi do outro lado da parede nao bloqueia (' + r.foraDaCasa + ')');
  ok(r.dentroDaCasa === 'Há zumbis por perto', 'zumbi dentro da mesma casa bloqueia (' + r.dentroDaCasa + ')');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
