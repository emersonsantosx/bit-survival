/* Explosao de veiculo, nuvem toxica do inchado e grito do gritador nao atravessam parede.
   Uso: node tests/teste-explosao-parede.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    P.dead = false; P.inVehicle = null; P.tw = 0; P.inside = null;
    const casa = { x: 900, y: 900, w: 300, h: 200, walls: [{ x: 1010, y: 900, w: 6, h: 200 }], doors: [], furn: [] };
    blds.length = 0; blds.push(casa);
    const o = {};
    // explosao do outro lado da parede nao machuca
    P.x = 985; P.y = 1000; P.hp = 100;
    vehicles.length = 0;
    const v = { id: 99, x: 1040, y: 1000, w: 30, h: 16, col: '#888', looted: false, spd: 0, face: 0, hp: 0, maxHp: 160, dying: true, explodeT: 0.01, destroyed: false };
    vehicles.push(v); updateVehicles(0.05);
    o.explosaoParede = P.hp === 100 && v.destroyed;
    // sem parede machuca
    blds.length = 0; P.hp = 100;
    const v2 = Object.assign({}, v, { id: 100, destroyed: false, dying: true, explodeT: 0.01 });
    vehicles.length = 0; vehicles.push(v2); updateVehicles(0.05);
    o.explosaoSemParede = P.hp < 100;
    // nuvem toxica do inchado atras da parede nao machuca
    blds.push(casa); zombies.length = 0; P.x = 985; P.y = 1000; P.hp = 100;
    const inchado = spawnZ(1035, 1000, 7); damageZ(inchado, 999, 0, 0, false, null);
    o.toxicaParede = P.hp === 100;
    blds.length = 0; P.hp = 100;
    const inchado2 = spawnZ(1035, 1000, 7); damageZ(inchado2, 999, 0, 0, false, null);
    o.toxicaSemParede = P.hp < 100;
    // grito nao alerta zumbi do outro lado da parede
    blds.push(casa); zombies.length = 0; P.x = 1100; P.y = 1000;
    const gritador = spawnZ(1080, 1000, 6); gritador.lock = 5; gritador.screamT = 0; gritador.seen = true;
    const outro = spawnZ(960, 1000, 0); outro.alert = 0;
    updateZ(gritador, 0.05);
    o.gritoParede = !(outro.alert > 0);
    blds.length = 0; outro.alert = 0; gritador.screamT = 0; gritador.lock = 5;
    updateZ(gritador, 0.05);
    o.gritoSemParede = outro.alert > 0;
    return o;
  });
  ok(r.explosaoParede && r.explosaoSemParede, 'explosao de veiculo nao atravessa parede; sem parede machuca');
  ok(r.toxicaParede && r.toxicaSemParede, 'nuvem toxica nao atravessa parede; sem parede machuca');
  ok(r.gritoParede && r.gritoSemParede, 'grito nao alerta atraves da parede; sem parede alerta');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
