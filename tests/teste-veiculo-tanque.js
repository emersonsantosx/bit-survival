/* Veiculo nao e tanque: aberto expoe o motorista (metade do dano), atropelar custa
   lataria proporcional a velocidade e lago afoga o motor.
   Uso: node tests/teste-veiculo-tanque.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const fs = require('fs');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; startGame(); });
  await pg.waitForTimeout(500);
  const r = await pg.evaluate(() => {
    const out = {};
    const v = vehicles[0] || { x: P.x, y: P.y, hp: 100, maxHp: 100, spd: 0, face: 0 };
    if (!vehicles.length) vehicles.push(v);
    v.hp = 100; v.maxHp = 100; P.inVehicle = v; P.hp = 100; P.dead = false; P._grace = 0;
    // floresta = quadriciclo (aberto): motorista leva metade
    zombieHurt(10, 0);
    out.abertoExpoe = P.hp === 95 && v.hp < 100;
    P.bleed = false;
    for (let i = 0; i < 30; i++) zombieHurt(1, 1);   // chance 1 de sangrar
    out.nuncaSangra = !P.bleed;
    return out;
  });
  ok(r.abertoExpoe, 'veiculo aberto: motorista leva metade do dano, lataria tambem sofre');
  ok(r.nuncaSangra, 'dentro do veiculo nunca sangra');
  const src11 = fs.readFileSync(path.join(__dirname, '..', 'js/11-pesca-update.js'), 'utf8');
  ok(/v\.hp-=\(1\.2\+Math\.abs\(v\.spd\)\/50\)/.test(src11), 'atropelar custa proporcional a velocidade');
  ok(/pointInLake\(v\.x,v\.y\)/.test(src11), 'lago afoga o motor e tira o embalo');
  ok(errs.length === 0, 'sem erros de pagina (' + errs.join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
