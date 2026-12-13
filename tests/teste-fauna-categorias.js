/* Categorias da fauna (desenho do Emerson): cacar rende carne so de veado, javali, lebre e rena;
   carinho: raposa, coelho, esquilo, raposa artica, lagarto, camelo, cachorro, gato, pombo, guaxinim;
   atacam perseguindo: javali, lobo, chacal. O resto so foge e morre sem deixar carne
   (gamba, escorpiao, cobra, urubu, rato) — cobra e escorpiao picam quem chega perto demais.
   Uso: node tests/teste-fauna-categorias.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = 'desert'; pendingSlot = 1; showScreen(null); newGame(); state = 'play';
    zombies.length = 0; animals.length = 0; items.length = 0; weather = 'none'; P.dead = false; P.inVehicle = null; P.tw = 0;
    const o = {};
    o.categorias = {
      carne: ['deer', 'boar', 'hare', 'reindeer'].every(k => ANIMAL_MEAT[k]) &&
             ['wolf', 'jackal', 'rat', 'skunk', 'scorpion', 'snake', 'vulture', 'rabbit', 'camel'].every(k => !ANIMAL_MEAT[k]),
      pet: ['fox', 'rabbit', 'squirrel', 'afox', 'lizard', 'camel', 'dog', 'cat', 'pigeon', 'raccoon'].every(k => PET[k]) && !PET.skunk,
      aggro: ['boar', 'wolf', 'jackal'].every(k => ANIMAL_AGGRO[k]) &&
             ['scorpion', 'snake', 'rat'].every(k => !ANIMAL_AGGRO[k])
    };
    const mk = (k, dx) => { const a = { x: P.x + dx, y: P.y, k, face: 0, spd: 0, hp: 5, max: 5, dead: false, wt: 99, atkCD: 0, flee: 0, tx: P.x + dx, ty: P.y }; animals.push(a); return a; };
    // carne: veado deixa, rato e lobo nao
    items.length = 0; const veado = mk('deer', 300); damageAnimal(veado, 99);
    o.carneVeado = items.some(i => i.t === 'meat');
    items.length = 0; const rato = mk('rat', 320); damageAnimal(rato, 99);
    const lobo = mk('wolf', 340); damageAnimal(lobo, 99);
    o.semCarne = rato.dead && lobo.dead && !items.some(i => i.t === 'meat');
    // coelho e camelo invulneraveis; gamba morre sem carne
    const coelho = mk('rabbit', 360); damageAnimal(coelho, 99);
    const camelo = mk('camel', 380); damageAnimal(camelo, 99);
    items.length = 0; const gamba = mk('skunk', 400); damageAnimal(gamba, 99);
    o.petsNovos = !coelho.dead && !camelo.dead && gamba.dead && !items.some(i => i.t === 'meat');
    // cobra: longe foge sem perseguir; colada pica
    animals.length = 0; P.hp = 100;
    const cobra = mk('snake', 80); const x0 = cobra.x;
    for (let i = 0; i < 30; i++) updateAnimals(1 / 30);
    o.cobraFoge = cobra.x > x0 && P.hp === 100;
    cobra.x = P.x + 16; cobra.y = P.y; cobra.atkCD = 0; cobra.flee = 0;
    for (let i = 0; i < 5; i++) updateAnimals(1 / 30);
    o.cobraPica = P.hp < 100;
    // escorpiao idem; rato perto nao ataca, so foge
    animals.length = 0; P.hp = 100;
    const esc = mk('scorpion', 16); esc.atkCD = 0;
    for (let i = 0; i < 5; i++) updateAnimals(1 / 30);
    o.escorpiaoPica = P.hp < 100;
    animals.length = 0; P.hp = 100;
    const rato2 = mk('rat', 16); const rx0 = rato2.x;
    for (let i = 0; i < 30; i++) updateAnimals(1 / 30);
    o.ratoFoge = P.hp === 100 && rato2.x > rx0;
    return o;
  });
  ok(r.categorias.carne && r.categorias.pet && r.categorias.aggro, 'categorias conforme a lista: carne, carinho e ataque');
  ok(r.carneVeado && r.semCarne, 'veado deixa carne; rato e lobo morrem sem deixar');
  ok(r.petsNovos, 'coelho e camelo invulneraveis; gamba morre sem carne');
  ok(r.cobraFoge && r.cobraPica, 'cobra foge de longe e pica quem chega perto demais');
  ok(r.escorpiaoPica && r.ratoFoge, 'escorpiao pica de perto; rato so foge, nao ataca');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
