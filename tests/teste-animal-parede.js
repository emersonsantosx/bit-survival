/* Animal agressivo nao persegue atraves de parede; sem parede, persegue normal.
   Uso: node tests/teste-animal-parede.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    zombies.length = 0; animals.length = 0; trees.length = 0; rocks.length = 0; weather = 'none';
    P.dead = false; P.inVehicle = null; P.tw = 0; P.inside = null;
    const casa = { x: 900, y: 900, w: 300, h: 200, walls: [{ x: 1010, y: 900, w: 6, h: 200 }], doors: [], furn: [] };
    blds.length = 0; blds.push(casa);
    const o = {};
    const mk = (k, x, y) => { const a = { x, y, k, face: 0, spd: 0, hp: 12, max: 12, dead: false, wt: 99, atkCD: 0, flee: 0, tx: x, ty: y }; animals.push(a); return a; };
    P.x = 960; P.y = 1000;
    const javali = mk('boar', 1060, 1000); const x0 = javali.x;
    for (let i = 0; i < 60; i++) updateAnimals(1 / 30);
    o.paredeNaoPersegue = javali.x >= x0 - 6;
    blds.length = 0; javali.x = 1060; javali.y = 1000; javali.wt = 99; javali.tx = 1060; javali.ty = 1000;
    for (let i = 0; i < 60; i++) updateAnimals(1 / 30);
    o.semParedePersegue = javali.x < 1040;
    return o;
  });
  ok(r.paredeNaoPersegue && r.semParedePersegue, 'javali nao persegue atraves da parede; sem parede persegue');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
