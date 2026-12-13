/* Cama do outro lado da parede: encostar na parede do comodo ao lado nao oferece DORMIR
   nem deita atravessando a parede. Do mesmo lado, continua funcionando.
   Uso: node tests/teste-cama-parede.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    zombies.length = 0; animals.length = 0; items.length = 0; tents.length = 0; weather = 'none';
    P.dead = false; P.inVehicle = null; P.tw = 0;
    // predio sintetico: parede vertical em x=1010..1016, cama encostada nela do lado direito
    const casa = { x: 900, y: 900, w: 300, h: 200, walls: [{ x: 1010, y: 900, w: 6, h: 200 }], doors: [],
                   furn: [{ k: 'bed', x: 1018, y: 980, w: 16, h: 32 }] };
    blds.length = 0; blds.push(casa); P.inside = casa;
    const o = {};
    P.x = 1002; P.y = 996;   // comodo da esquerda, encostado na parede, cama a ~16px atraves dela
    const tg1 = pickTarget(); o.semBotao = !tg1 || tg1.k !== 'bed';
    o.semSpot = !findSleepSpot();
    P.x = 1046; P.y = 996;   // mesmo lado da cama
    const tg2 = pickTarget(); o.comBotao = !!tg2 && tg2.k === 'bed';
    o.comSpot = !!findSleepSpot();
    return o;
  });
  ok(r.semBotao && r.semSpot, 'cama do outro lado da parede nao oferece DORMIR nem deita');
  ok(r.comBotao && r.comSpot, 'do mesmo lado da cama, DORMIR continua aparecendo');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
