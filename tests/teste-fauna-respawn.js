/* Reposicao lenta da fauna: bicho que pode morrer volta ~1 a cada 2 dias de jogo, teto de 70% da
   populacao original por especie, nascendo fora da vista; bicho de carinho nao entra.
   Uso: node tests/teste-fauna-respawn.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    zombies.length = 0; weather = 'none'; P.dead = false; P.inVehicle = null; P.tw = 0;
    const o = {};
    o.orig = Object.assign({}, faunaOrig);
    o.semPet = !faunaOrig.rabbit && !faunaOrig.fox && !faunaOrig.squirrel && faunaOrig.deer > 0 && faunaOrig.boar > 0 && faunaOrig.skunk > 0;
    // mata todos os veados e javalis; a reposicao traz 1 por vez, fora da vista
    animals = animals.filter(a => a.k !== 'deer' && a.k !== 'boar');
    const antes = animals.length;
    faunaRespT = 2 * DAY_SECONDS; updateAnimals(0.01);
    o.nasceuUm = animals.length === antes + 1;
    const novo = animals[animals.length - 1];
    o.foraDaVista = Math.hypot(novo.x - P.x, novo.y - P.y) >= 700 && (novo.k === 'deer' || novo.k === 'boar');
    // antes do prazo nao nasce nada
    faunaRespT = 0; const n2 = animals.length; updateAnimals(0.01);
    o.semPressa = animals.length === n2;
    // no teto de 70% para de repor
    for (let i = 0; i < 200; i++) { faunaRespT = 2 * DAY_SECONDS; updateAnimals(0.01); }
    const conta = k => animals.filter(a => a.k === k && !a.dead).length;
    o.teto = conta('deer') <= Math.ceil(o.orig.deer * .7) && conta('boar') <= Math.ceil(o.orig.boar * .7) &&
             conta('deer') >= Math.ceil(o.orig.deer * .7) - 0 && conta('skunk') === o.orig.skunk;
    o.contas = { deer: conta('deer'), boar: conta('boar'), origDeer: o.orig.deer, origBoar: o.orig.boar };
    // save guarda a populacao original; save antigo sem fo nao quebra
    saveGame(); const d = JSON.parse(localStorage.getItem(slotKey(curSlot)));
    o.saveFo = d.fo && d.fo.deer === o.orig.deer;
    // contador sobrevive a sessao curta: salva, zera na memoria, carrega e volta
    faunaRespT = 900; saveGame();
    faunaRespT = 0; continueGame(curSlot);
    o.contadorVolta = faunaRespT === 900;
    // tempo dormido conta para a reposicao
    faunaRespT = 0; P.sleeping = null; sleepSkipApply(T + DAY_SECONDS / 2);
    o.sonoConta = faunaRespT >= DAY_SECONDS / 2 - 1;
    // tempo acumulado rende mais de uma reposicao e guarda o resto
    animals = animals.filter(a => a.k !== 'deer' && a.k !== 'boar' && a.k !== 'skunk');
    const nAntes = animals.length;
    faunaRespT = 2 * DAY_SECONDS * 3 + 100; updateAnimals(0.01);
    o.acumulado = animals.length === nAntes + 3 && Math.abs(faunaRespT - 100) < 1;
    return o;
  });
  ok(r.semPet, 'populacao original so dos que podem morrer (' + JSON.stringify(r.orig) + ')');
  ok(r.nasceuUm && r.foraDaVista, 'reposicao traz 1 bicho por vez, fora da vista');
  ok(r.semPressa, 'antes de 2 dias de jogo nao nasce nada');
  ok(r.teto, 'para no teto de 70% por especie (' + JSON.stringify(r.contas) + ')');
  ok(r.saveFo, 'save guarda a populacao original');
  ok(r.contadorVolta, 'contador da reposicao sobrevive ao carregamento (sessao curta nao zera)');
  ok(r.sonoConta, 'tempo dormido conta para a reposicao');
  ok(r.acumulado, 'tempo acumulado repoe varios de uma vez e guarda o resto');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
