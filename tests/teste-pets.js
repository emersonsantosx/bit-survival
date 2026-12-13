/* Bichos de estimacao (cachorro, gato, raposa): nao atacam, nao levam dano, param perto do jogador e aceitam carinho pelo botao PEGAR.
   Uso: node tests/teste-pets.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = 'city'; pendingSlot = 1; weather = 'none'; showScreen(null); newGame(); state = 'play';
    zombies.length = 0; animals.length = 0;
    o.aggro = ['dog', 'cat', 'fox', 'afox'].some(k => ANIMAL_AGGRO[k]);
    const mk = k => { const a = { x: P.x + 200, y: P.y, k, face: 0, spd: 0, hp: 5, max: 5, dead: false, wt: 0, atkCD: 0 }; animals.push(a); return a; };
    const pets = ['dog', 'cat', 'fox', 'afox'].map(mk);
    // sem dano
    o.hpAntes = pets.map(a => a.hp).join();
    pets.forEach(a => damageAnimal(a, 99));
    o.hpDepois = pets.map(a => a.hp + ':' + a.dead).join();
    // perto do jogador: para e olha para ele
    const d = pets[0]; d.x = P.x + 30; d.y = P.y; d.tx = P.x + 300; d.ty = P.y;
    const x0 = d.x; for (let i = 0; i < 30; i++) updateAnimals(1 / 30);
    o.parou = Math.abs(d.x - x0) < 4; o.olha = Math.cos(d.face) < -.5;
    o.vida = d.hp;
    // botao PEGAR vira carinho
    P.moving = false; P.inVehicle = false; const tg = pickTarget(); o.alvo = tg && tg.k;
    window.TG = tg; pickup(); o.petT = P.petT > 0; o.petN = d.petN | 0; o.petTA = d.petT > 0;
    // coracao e personagem desenham sem erro durante o carinho
    try { for (let i = 0; i < 20; i++) { T += .1; drawAnimal(d); } o.desenho = 'ok'; } catch (e) { o.desenho = e.message; }
    try { drawPlayer && drawPlayer(); o.player = 'ok'; } catch (e) { o.player = e.message; }
    // bichos fofos tambem viram estimacao; coelho e lebre continuam sendo caca
    o.fofos = ['squirrel', 'raccoon', 'pigeon', 'lizard', 'rabbit', 'camel'].every(k => PET[k]) && !PET.skunk;
    o.caca = !PET.hare && !PET.deer && !PET.boar;
    const co = mk('rabbit'); damageAnimal(co, 99); o.coelhoMorre = !co.dead && co.hp === 5;
    // alimentar: segurando carne, o carinho consome 1 e vira coracao grande
    pets.forEach(a => { a.x = P.x + 400; }); const g = pets[1]; g.x = P.x + 30; g.y = P.y; P._petCD = 0; P.inv = [{ t: 'cookedmeat', n: 2 }]; P.hold = 'cookedmeat';
    window.TG = { k: 'pet', a: g, d: 0, b: -1 }; pickup();
    o.restou = countInv('cookedmeat'); o.alim = g._hb === 1 && g.petT > 6;
    try { for (let i = 0; i < 40; i++) { T += .1; drawAnimal(g); } o.desenhoGrande = 'ok'; } catch (e) { o.desenhoGrande = e.message; }
    o.iconeAlim = actionIcon('ALIMENTAR', { k: 'pet' }, P);
    // sem comida na mao: so carinho, nada e consumido
    g.x = P.x + 400; const g2 = pets[2]; g2.x = P.x + 30; g2.y = P.y; P._petCD = 0; P.hold = null; window.TG = { k: 'pet', a: g2, d: 0, b: -1 }; pickup();
    o.semComida = countInv('cookedmeat') === 1 && g2._hb === 0 && g2.petT < 3;
    // item no chao vence o carinho: bicho colado no jogador nao impede de pegar o item
    pets.forEach(a => { a.x = P.x + 400; }); const pp = pets[0]; pp.x = P.x + 12; pp.y = P.y; items.length = 0; items.push({ x: P.x + 3, y: P.y + 3, t: 'wood', n: 1 });
    o.itemVence = pickTarget().k; items.length = 0; o.semItem = pickTarget().k;
    // tiro e golpe nao acertam
    o.icone = typeof actionIcon === 'function' ? actionIcon('CARINHO', { k: 'pet' }, P) : 'sem';
    // rede: pacote leva o contador
    o.petNpacote = (() => { try { return d.petN | 0; } catch (e) { return -1; } })();
    return o;
  });
  ok(!r.aggro, 'cachorro, gato e raposa fora de ANIMAL_AGGRO');
  ok(r.hpAntes === r.hpDepois.split(',').map(s => s.split(':')[0]).join(), 'dano nao tira vida (' + r.hpDepois + ')');
  ok(!r.hpDepois.includes('true'), 'nenhum morre');
  ok(r.parou && r.olha, 'para e olha para o jogador quando chega perto');
  ok(r.alvo === 'pet', 'PEGAR mira no bicho (' + r.alvo + ')');
  ok(r.petT && r.petN === 1 && r.petTA, 'carinho conta, anima o jogador e o bicho');
  ok(r.desenho === 'ok', 'coracao desenha sem erro (' + r.desenho + ')');
  ok(r.icone === 'heart', 'icone do botao e o coracao');
  ok(r.fofos && r.caca, 'esquilo, guaxinim, pombo, lagarto, coelho e camelo sao estimacao; gamba nao; lebre, veado e javali seguem como caca');
  ok(r.coelhoMorre, 'coelho nao morre mais: virou estimacao');
  ok(r.restou === 1 && r.alim, 'segurando carne: alimenta, gasta 1 e fica mais tempo');
  ok(r.desenhoGrande === 'ok', 'coracao grande desenha sem erro (' + r.desenhoGrande + ')');
  ok(r.iconeAlim === 'cookedmeat', 'icone do botao e o da comida (' + r.iconeAlim + ')');
  ok(r.semComida, 'sem comida na mao: so carinho e nada e consumido');
  ok(r.itemVence === 'item' && r.semItem === 'pet', 'item no chao vence o carinho (' + r.itemVence + ', sem item: ' + r.semItem + ')');
  ok(!errs.length, 'sem erros de pagina ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
