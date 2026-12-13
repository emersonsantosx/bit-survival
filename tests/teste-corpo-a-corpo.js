/* Corpo a corpo: mira automatica so no que esta a frente (nada de girar 180 para acertar zumbi atras)
   e machado/picareta nao cortam arvore nem pedra atras de parede ou de costas.
   Uso: node tests/teste-corpo-a-corpo.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    zombies.length = 0; animals.length = 0; items.length = 0; weather = 'none';
    P.dead = false; P.inVehicle = null; P.tw = 0; P.inside = null; P.hold = null; P.sleeping = null;
    addMeleeWeapon('axe'); P.weapon = 'axe';
    const o = {};
    // zumbi atras: nao gira nem acerta
    P.x = 1000; P.y = 1000; P.face = 0; P.cd = 0;
    const zTras = spawnZ(985, 1000, 0); const hpTras = zTras.hp;
    attack();
    o.trasNaoAcerta = zTras.hp === hpTras && Math.abs(P.face) < 0.01;
    // zumbi a frente: acerta
    zombies.length = 0; P.cd = 0;
    const zFrente = spawnZ(1018, 1000, 0); const hpFrente = zFrente.hp;
    attack();
    o.frenteAcerta = zFrente.hp < hpFrente;
    // arvore atras de parede: nao corta
    zombies.length = 0; trees.length = 0; rocks.length = 0;
    const casa = { x: 900, y: 900, w: 300, h: 200, walls: [{ x: 1010, y: 900, w: 6, h: 200 }], doors: [], furn: [] };
    blds.length = 0; blds.push(casa);
    const arv = { x: 1024, y: 1000, hp: 4 }; trees.push(arv);
    P.x = 1000; P.y = 1000; P.face = 0; P.cd = 0;
    attack();
    o.arvoreParede = arv.hp === 4;
    // arvore a frente sem parede: corta
    blds.length = 0; P.cd = 0;
    attack();
    o.arvoreFrente = arv.hp < 4;
    return o;
  });
  ok(r.trasNaoAcerta && r.frenteAcerta, 'zumbi atras nao e acertado nem gira o personagem; a frente acerta');
  ok(r.arvoreParede && r.arvoreFrente, 'machado nao corta arvore atras de parede; sem parede corta');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
