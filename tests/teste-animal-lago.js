/* Animal na agua sai na margem do lago em que esta (nao teleporta para o primeiro lago do mapa),
   no mar da cidade volta para a areia (nao vai parar no chafariz), no chafariz sai na margem dele,
   sobre gelo solido nao e empurrado e voador (corvo) continua isento.
   Uso: node tests/teste-animal-lago.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    const o = {};
    const start = map => { localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = map; pendingSlot = 1; weather = 'none'; showScreen(null); newGame(); state = 'play'; zombies.length = 0; };
    // bicho parado (alvo = posicao) com o jogador a 300: um updateAnimals so aplica colisao + saida da agua
    const bicho = (k, x, y, tx, ty) => {
      const a = { k, x, y, hp: 10, max: 10, dead: false, wt: 99, tx: tx === undefined ? x : tx, ty: ty === undefined ? y : ty, face: 0, atkCD: 0, petT: 0 };
      animals.length = 0; animals.push(a);
      P.x = x + 300; P.y = y; P.dead = false; P.inVehicle = null; P.tw = 0;
      return a;
    };
    // ---- floresta: dentro do SEGUNDO lago, sai na margem dele ----
    start('forest');
    o.nLagos = lakes.length;
    const L0 = lakes[0], L1 = lakes[1];
    let a = bicho('deer', L1.cx + 30, L1.cy);
    o.dentroDoSegundo = pointInLake(a.x, a.y);
    updateAnimals(1 / 60);
    o.segundo = { naAgua: pointInLake(a.x, a.y), dL1: Math.round(Math.hypot(a.x - L1.cx, a.y - L1.cy)), rL1: Math.round(L1.r), dL0: Math.round(Math.hypot(a.x - L0.cx, a.y - L0.cy)) };
    // corvo dentro do lago: isento, fica onde esta
    a = bicho('crow', L1.cx, L1.cy);
    updateAnimals(1 / 60);
    o.corvo = { naAgua: pointInLake(a.x, a.y), moveu: Math.round(Math.hypot(a.x - L1.cx, a.y - L1.cy)) };
    // ---- neve: sobre gelo solido nao e empurrado ----
    start('snow');
    const LG = lakes[0];
    o.geloSolido = LG.frozen && iceSolid(LG, LG.cx, LG.cy) && !pointInLake(LG.cx, LG.cy);
    a = bicho('deer', LG.cx, LG.cy);
    updateAnimals(1 / 60);
    o.gelo = { moveu: Math.round(Math.hypot(a.x - LG.cx, a.y - LG.cy)) };
    // ---- cidade: chafariz e mar ----
    start('city');
    const F = lakes.find(l => l.fountain);
    o.temChafariz = !!F; o.temOrla = !!ORLA;
    a = bicho('rat', F.cx, F.cy);
    updateAnimals(1 / 60);
    o.chafariz = { naAgua: pointInLake(a.x, a.y), d: Math.round(Math.hypot(a.x - F.cx, a.y - F.cy)) };
    // rato na areia andando para o mar: volta para onde estava, longe do chafariz
    const sx = WW / 2, shore = orlaShore(sx);
    a = bicho('rat', sx, shore - 10, sx, shore + 200);
    P.x = sx + 300; P.y = shore - 10;
    updateAnimals(2);   // passo longo so para ele entrar no mar neste quadro
    o.mar = { naAgua: pointInLake(a.x, a.y), y: Math.round(a.y), shore: Math.round(shore), dChafariz: Math.round(Math.hypot(a.x - F.cx, a.y - F.cy)) };
    // rato ja dentro do mar (spawn): vai para a areia, nao para o chafariz
    a = bicho('rat', sx, shore + 60);
    P.x = sx + 300; P.y = shore + 60;
    updateAnimals(1 / 60);
    o.marSpawn = { naAgua: pointInLake(a.x, a.y), y: Math.round(a.y), shore: Math.round(shore), dChafariz: Math.round(Math.hypot(a.x - F.cx, a.y - F.cy)) };
    return o;
  });
  ok(r.nLagos >= 2 && r.dentroDoSegundo, 'floresta tem 2+ lagos e o cervo comeca dentro do segundo (' + r.nLagos + ' lagos)');
  ok(!r.segundo.naAgua && r.segundo.dL1 > r.segundo.rL1 * .6 && r.segundo.dL1 < r.segundo.rL1 * 1.4 && r.segundo.dL0 > 1000,
    'cervo sai na margem do segundo lago, sem teleportar para o primeiro (dist ' + r.segundo.dL1 + ' do segundo, ' + r.segundo.dL0 + ' do primeiro)');
  ok(r.corvo.naAgua && r.corvo.moveu < 5, 'corvo dentro do lago fica onde esta (isento)');
  ok(r.geloSolido && r.gelo.moveu < 5, 'cervo sobre gelo solido nao e empurrado (moveu ' + r.gelo.moveu + ')');
  ok(r.temChafariz && !r.chafariz.naAgua && r.chafariz.d > 26 && r.chafariz.d < 70, 'rato sai na margem do chafariz (dist ' + r.chafariz.d + ')');
  ok(r.temOrla && !r.mar.naAgua && r.mar.y <= r.mar.shore && r.mar.dChafariz > 1000,
    'rato que entra no mar volta para a areia, longe do chafariz (y ' + r.mar.y + ', margem ' + r.mar.shore + ', chafariz a ' + r.mar.dChafariz + ')');
  ok(!r.marSpawn.naAgua && r.marSpawn.y <= r.marSpawn.shore && r.marSpawn.dChafariz > 1000,
    'rato ja dentro do mar vai para a areia, nao para o chafariz (y ' + r.marSpawn.y + ', margem ' + r.marSpawn.shore + ')');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
