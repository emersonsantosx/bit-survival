/* Lanterna: o cone que alerta o zumbi e o mesmo do feixe desenhado (~18 graus).
   Zumbi fora do feixe visivel nao ganha deteccao extra a noite; dentro do feixe, ganha.
   Uso: node tests/teste-lanterna-cone.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    zombies.length = 0; animals.length = 0; blds.length = 0; walls.length = 0; trees.length = 0; rocks.length = 0; decorations.length = 0; vehicles.length = 0; rebuildSolidGrid(); weather = 'none';
    P.dead = false; P.inVehicle = null; P.tw = 0; P.inside = null; P.sleeping = null;
    P.x = 1000; P.y = 1000; P.face = 0; P.flashOn = true; P.moving = false;
    T = ((0 - START_HOUR + 24) % 24) / 24 * DAY_SECONDS; dark = 1;   // meia-noite
    const o = {};
    // zumbi a ~25 graus do eixo, 90px: fora do feixe desenhado, nao pode detectar (noite: alcance ~37)
    const zFora = spawnZ(1000 + 70 * Math.cos(0.44), 1000 + 70 * Math.sin(0.44), 0);
    zFora.face = Math.atan2(P.y - zFora.y, P.x - zFora.x); zFora.lock = 0; zFora.seen = false; zFora.losT = 0;
    updateZ(zFora, 0.05);
    o.foraDoFeixe = !zFora.seen;
    // zumbi no eixo do feixe, mesma distancia: detecta
    zombies.length = 0;
    const zDentro = spawnZ(1070, 1000, 0);
    zDentro.face = Math.PI; zDentro.lock = 0; zDentro.seen = false; zDentro.losT = 0;
    updateZ(zDentro, 0.05);
    o.dentroDoFeixe = !!zDentro.seen;
    // paridade MP: lanterna do CONVIDADO (rp.lt) atrai igual a do anfitriao
    P.x = 3000; P.y = 3000; P.flashOn = false;   // anfitriao longe e sem lanterna
    MP.active = true; MP.isHost = true;
    remotePlayers.g1 = { x: 1000, y: 1000, face: 0, lt: 1, alive: true, moving: false, sprint: false };
    zombies.length = 0;
    const zConv = spawnZ(1070, 1000, 0);
    zConv.face = Math.PI; zConv.lock = 0; zConv.seen = false; zConv.losT = 0;
    updateZ(zConv, 0.05);
    o.convidadoDentro = !!zConv.seen;
    remotePlayers.g1.lt = 0;   // convidado apaga a lanterna: volta a nao detectar a 70px de noite
    zombies.length = 0;
    const zConv2 = spawnZ(1070, 1000, 0);
    zConv2.face = Math.PI; zConv2.lock = 0; zConv2.seen = false; zConv2.losT = 0;
    updateZ(zConv2, 0.05);
    o.convidadoApagada = !zConv2.seen;
    MP.active = false; delete remotePlayers.g1;
    return o;
  });
  ok(r.foraDoFeixe && r.dentroDoFeixe, 'fora do feixe nao alerta; dentro do feixe alerta');
  ok(r.convidadoDentro && r.convidadoApagada, 'lanterna do convidado atrai igual; apagada, nao');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
