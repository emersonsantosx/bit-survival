/* Cuspidor a noite: o alcance minimo de visao (150) tambem sofre o desconto da noite (x0,72 = 108),
   igual aos outros zumbis. De dia continua enxergando 150 para usar o alcance do cuspe.
   Uso: node tests/teste-cuspidor-noite.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = 'forest'; pendingSlot = 1; showScreen(null); newGame(); state = 'play';
    trees.length = 0; rocks.length = 0; blds.length = 0; animals.length = 0; rebuildSolidGrid();
    weather = 'none'; weatherTimer = 99999; P.flashOn = false; P.sleeping = false; P.dead = false; P.inVehicle = null;
    const o = {};
    const hora = h => { T = ((h - START_HOUR + 24) % 24) / 24 * DAY_SECONDS; };
    const caso = (kind, dist, h) => {
      hora(h); zombies.length = 0;
      spawnZ(P.x + dist, P.y, kind);
      const z = zombies[zombies.length - 1];
      z.face = Math.atan2(P.y - z.y, P.x - z.x);   // olhando para o jogador: o teste e de alcance, nao de direcao
      z.losT = 0; z.lock = 0; z.seen = false; z.alert = 0; z.lastSeen = null;
      for (let i = 0; i < 6; i++) update(0.1);
      return { seen: !!z.seen, dark: Math.round(dark * 100) / 100 };
    };
    o.cuspNoite130 = caso(4, 130, 2);    // cuspidor a noite, jogador parado a 130: nao ve (det 108)
    o.cuspNoite90 = caso(4, 90, 2);      // a 90 ve
    o.cuspDia130 = caso(4, 130, 12);     // de dia a 130 ve (det 150, como antes)
    o.comumNoite50 = caso(0, 50, 2);     // comum a noite a 50 nao ve (det 37)
    o.comumNoite30 = caso(0, 30, 2);     // a 30 ve
    return o;
  });
  ok(r.cuspNoite130.dark > .5 && !r.cuspNoite130.seen, 'cuspidor a noite nao ve jogador parado a 130 (dark ' + r.cuspNoite130.dark + ')');
  ok(r.cuspNoite90.seen, 'cuspidor a noite ve jogador parado a 90');
  ok(r.cuspDia130.dark < .3 && r.cuspDia130.seen, 'cuspidor de dia continua vendo a 130 (dark ' + r.cuspDia130.dark + ')');
  ok(!r.comumNoite50.seen && r.comumNoite30.seen, 'comum a noite: nao ve a 50, ve a 30 (desconto da noite intacto)');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
