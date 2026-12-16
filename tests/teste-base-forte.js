/* Base: zumbi forte (Acougueiro/Chefe/berserker/Yeti) derruba a peca que o barra
   tambem fora da lua de sangue; comum continua barrado. Peca danificada repara com 1 madeira.
   Uso: node tests/teste-base-forte.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    const out = {}; const CELL = 16;
    // cerca horizontal na frente do zumbi
    const cx = Math.floor(P.x / CELL), cy = Math.floor(P.y / CELL);
    fenceLoad([[cx, cy, 0, 0, 0]]);
    const f = fenceList().find(q => q.x === cx && q.y === cy);
    const z = { x: cx * CELL + CELL / 2, y: cy * CELL - 8, kind: 2, r: 6, dead: false, face: Math.PI / 2 };
    out.bateu = fenceZombieHit(z, 1, 0.55, Math.PI / 2);
    out.hpCaiu = f.hp < 3;
    // reparo: ferramenta de cerca virado pra peca danificada
    P.x = cx * CELL + CELL / 2; P.y = cy * CELL + 14; P.face = -Math.PI / 2; P.tool = 'fence';
    addItem('wood', 2);
    const antes = countInv('wood');
    fenceBuild(true);
    out.reparou = f.hp === 3 && countInv('wood') === antes - 1;
    return out;
  });
  ok(r.bateu && r.hpCaiu, 'forte bate na cerca e tira vida dela');
  ok(r.reparou, 'reparo com 1 madeira restaura a peca');
  const src = fs.readFileSync(path.join(__dirname, '..', 'js/11-pesca-update.js'), 'utf8');
  ok(/z\.kind===2\|\|z\.kind===3\|\|z\.kind===8\|\|z\.kind===9/.test(src), 'so tipos fortes quebram fora da lua de sangue');
  ok(errs.length === 0, 'sem erros de pagina (' + errs.join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
