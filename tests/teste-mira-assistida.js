/* Mira assistida nao curva atras de arvore: zumbi fora do eixo com arvore no meio nao e acertado;
   sem arvore, a assistencia continua acertando.
   Uso: node tests/teste-mira-assistida.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    zombies.length = 0; animals.length = 0; trees.length = 0; rocks.length = 0; blds.length = 0; vehicles.length = 0; decorations.length = 0; walls.length = 0; rebuildSolidGrid(); weather = 'none';
    P.dead = false; P.inVehicle = null; P.tw = 0; P.inside = null; P.hold = null; P.sleeping = null;
    P.weapon = 'pistol'; P.ammo = 50;
    const o = {};
    // zumbi fora do eixo (tiro reto erra, assistencia pegaria), arvore no meio do caminho ate ele
    P.x = 1000; P.y = 1000; P.face = 0; P.cd = 0;
    const z = spawnZ(1060, 1025, 0); const hp0 = z.hp;
    trees.push({ x: 1030, y: 1012, hp: 4 }); rebuildSolidGrid();
    attack();
    o.atrasArvore = z.hp === hp0;
    // sem arvore: assistencia acerta
    trees.length = 0; rebuildSolidGrid(); P.cd = 0;
    attack();
    o.semArvore = z.hp < hp0;
    return o;
  });
  ok(r.atrasArvore && r.semArvore, 'assistencia nao curva atras de arvore; sem arvore acerta');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
