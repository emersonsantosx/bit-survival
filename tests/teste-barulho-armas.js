/* Barulho de arma de fogo: raio por arma e alerta que nao renova infinito
   (tiroteio continuo nao mantem a horda vindo para sempre).
   Uso: node tests/teste-barulho-armas.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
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
    const out = { noise: {} };
    for (const w of ['bow', 'pistol', 'smg', 'shotgun', 'rifle']) out.noise[w] = WEAPONS[w].noise;
    zombies.length = 0; blds.length = 0; walls.length = 0; trees.length = 0; rocks.length = 0; decorations.length = 0; vehicles.length = 0; rebuildSolidGrid();
    // zumbi a 350px: pistola (300) nao chama, shotgun (380) chama
    const z = { x: P.x + 350, y: P.y, kind: 0, dead: false, alert: 0 };
    zombies.push(z);
    makeNoise(P.x, P.y, WEAPONS.pistol.noise);
    out.pistolaNao = z.alert === 0;
    makeNoise(P.x, P.y, WEAPONS.shotgun.noise);
    out.shotgunSim = z.alert > 0;
    // alerta nao renova: com alert alto, novo tiro nao estende nem move o alvo
    z.alert = 6; z.tx = 123; z.ty = 456;
    makeNoise(P.x, P.y, WEAPONS.rifle.noise);
    out.naoRenova = z.alert === 6 && z.tx === 123 && z.ty === 456;
    // alerta quase acabando: ai sim ouve de novo
    z.alert = 1;
    makeNoise(P.x, P.y, WEAPONS.rifle.noise);
    out.reouve = z.alert >= 7 && z.tx !== 123;
    return out;
  });
  ok(r.noise.bow === 70 && r.noise.pistol === 300 && r.noise.smg === 320 && r.noise.shotgun === 380 && r.noise.rifle === 550,
    'raio por arma (' + JSON.stringify(r.noise) + ')');
  ok(r.pistolaNao && r.shotgunSim, 'a 350px a pistola nao chama e a shotgun chama');
  ok(r.naoRenova, 'tiroteio continuo nao renova alerta nem alvo');
  ok(r.reouve, 'alerta quase acabando ouve de novo');
  ok(errs.length === 0, 'sem erros de pagina (' + errs.join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
