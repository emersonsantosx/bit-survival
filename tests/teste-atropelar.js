/* Atropelar zumbi tem trava de 0,4 s por zumbi (igual ao atropelamento de animal):
   zumbi encostado no veiculo em movimento nao drena o HP do veiculo a cada quadro.
   Uso: node tests/teste-atropelar.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = 'forest'; pendingSlot = 1; weather = 'none'; showScreen(null); newGame(); state = 'play';
    trees.length = 0; rocks.length = 0; blds.length = 0; animals.length = 0; rebuildSolidGrid();
    const v = { id: 1, x: 2000, y: 2000, w: 20, h: 13, col: '#c33', looted: true, spd: 80, face: 0, hp: 1000, maxHp: 1000 };
    vehicles.length = 0; vehicles.push(v); P.inVehicle = v; P.x = v.x; P.y = v.y; P.dead = false;
    zombies.length = 0; spawnZ(v.x, v.y, 0);
    const z = zombies[zombies.length - 1]; z.hp = z.max = 100000;
    touchGas = 1; touchSteer = 0;
    for (let i = 0; i < 60; i++) { z.x = v.x; z.y = v.y; if (v.spd < 80) v.spd = 80; update(1 / 60); }   // 1 s de contato continuo
    touchGas = 0;
    return { perdaVeiculo: Math.round((1000 - v.hp) * 10) / 10, perdaZumbi: Math.round(100000 - z.hp), zumbiVivo: !z.dead };
  });
  ok(r.perdaVeiculo > 0 && r.perdaVeiculo <= 15, '1 s atropelando o mesmo zumbi tira pouco HP do veiculo, nao drena por quadro (perdeu ' + r.perdaVeiculo + ')');
  ok(r.perdaZumbi > 0 && r.perdaZumbi <= 60, 'o zumbi toma dano do atropelamento com trava, nao 60 golpes em 1 s (perdeu ' + r.perdaZumbi + ')');
  ok(r.zumbiVivo, 'zumbi de HP alto sobrevive ao teste');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
