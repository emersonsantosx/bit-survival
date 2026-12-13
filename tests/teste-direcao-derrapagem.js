/* Direcao acompanha a velocidade (quase parado quase nao vira) e na agua o veiculo derrapa.
   Uso: node tests/teste-direcao-derrapagem.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    zombies.length = 0; animals.length = 0; trees.length = 0; rocks.length = 0; decorations.length = 0; blds.length = 0; walls.length = 0; weather = 'none'; rebuildSolidGrid();
    const o = {};
    o.gripAgua = vehGrip({ x: 0, y: 0 }, TERR.water) < 0.7;
    const v = { id: 99, x: 1000, y: 1000, w: 30, h: 16, col: '#888', looted: false, spd: 6, face: 0, hp: 160, maxHp: 160, _st: 1 };
    vehicles.length = 0; vehicles.push(v);
    P.dead = false; P.inVehicle = v; P.x = v.x; P.y = v.y; touchGas = 0; touchSteer = 1;
    for (let i = 0; i < 30; i++) { v.spd = 6; updateP(1 / 30); }
    o.devagarViraPouco = Math.abs(v.face) < 0.45;
    v.face = 0; v.x = 1000; v.y = 1000;
    for (let i = 0; i < 30; i++) { v.spd = 90; updateP(1 / 30); }
    o.rapidoVira = Math.abs(v.face) > 1.2;
    touchSteer = 0;
    return o;
  });
  ok(r.gripAgua, 'aderencia na agua baixa (derrapa)');
  ok(r.devagarViraPouco && r.rapidoVira, 'quase parado vira pouco; em velocidade vira normal');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
