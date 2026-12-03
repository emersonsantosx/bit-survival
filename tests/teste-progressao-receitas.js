/* Progressao, etapa 2: o nivel de OFICIO libera receitas no crafting (js/48 tabela TAB.receitas, trava em js/12).
   Protege: a tabela so cita receitas que existem; o essencial fica livre no nivel 0; o RITMO (cada nivel libera receitas o bastante para o jogador
   conseguir o XP do proximo, ja que Oficio so rende ao fabricar e quase tudo se fabrica uma vez); receita trancada nao fabrica, nao gasta material
   e diz o nivel que falta; fabricar rende XP e libera a receita no nivel certo; no crafting as trancadas ficam no fim, so com o motivo;
   a tela HABILIDADES mostra uma linha curta do proximo desbloqueio (sem contar o que o jogador ja tem) e some no nivel maximo; item achado
   no chao continua valendo em qualquer nivel; erro nenhum no console.
   Os testes antigos de crafting desligam a trava com PROG.travada=()=>0 (dar XP ligaria o sorteio de economia de material e mudaria as contas de custo).
   Uso: node tests/teste-progressao-receitas.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await pg.goto('file://' + file); await pg.waitForFunction(() => typeof newGame === 'function' && !!window.PROG);
  const nw = m => pg.evaluate(m => {
    localStorage.clear(); selectedMap = m; pendingSlot = 1; showScreen(null); newGame(); window.requestAnimationFrame = () => 0; aud();
    window.msgs = []; if (!window.__say0) { window.__say0 = window.say; window.say = (s, a) => { msgs.push(s); return window.__say0(s, a); }; }
    window.clean = () => { zombies = []; animals = []; trees.length = 0; rocks.length = 0; items.length = 0; chestList.length = 0; blds.length = 0; lakes.length = 0; walls.length = 0; vehicles.length = 0; campfires.length = 0; tents.length = 0; rebuildSolidGrid(); };
    clean(); state = 'play'; P.inside = null; P.x = 1600; P.y = 1600; P.face = 0; P.dead = false;
    window.R_ = o => RECIPES.find(r => r.out === o);
    window.dar = (id, xp) => { PROG.estado()[id] = xp; };
    window.mats = () => ({ w: countInv('wood'), s: countInv('stone'), c: countInv('cloth') });
    window.tudo = () => { P.inv = [{ t: 'wood', n: 60 }, { t: 'stone', n: 40 }, { t: 'cloth', n: 40 }]; };
    return true;
  }, m);

  await nw('forest');

  /* 1) a tabela */
  let r = await pg.evaluate(() => {
    const T = PROG.TAB, ids = RECIPES.map(q => q.out), niv = T.receitas;
    const livres = ids.filter(o => !niv[o]);
    const xp4 = T.ev.craft[1];
    /* quantas receitas (sem a estufa, que so existe na neve) ficam abertas em cada nivel, contando 1 fabricacao de cada */
    const ritmo = [];
    for (let L = 0; L < Math.max(...Object.values(niv)); L++) {
      const abertas = RECIPES.filter(q => q.out !== 'greenhouse' && (niv[q.out] | 0) <= L).length;
      ritmo.push({ L, abertas, xp: abertas * xp4, preciso: T.xpNivel[L + 1] });
    }
    return { orfas: Object.keys(niv).filter(o => !ids.includes(o)), livres, ritmo, max: Math.max(...Object.values(niv)), todosInt: Object.values(niv).every(n => Number.isInteger(n) && n >= 1 && n <= T.nivelMax) };
  });
  ok(r.orfas.length === 0, 'a tabela so cita receitas que existem (' + r.orfas.join(',') + ')');
  ok(r.todosInt, 'todos os niveis da tabela sao inteiros de 1 ao maximo');
  ok(['pickaxe', 'axe', 'bat', 'bandage', 'campfire'].every(o => r.livres.includes(o)), 'o essencial (picareta, machado, taco, bandagem, fogueira) e livre no nivel 0');
  ok(r.livres.length >= 4, 'o nivel 0 tem receitas para fabricar e subir (' + r.livres.length + ')');
  ok(r.max <= 4, 'nada passa do nivel 4: a progressao de Oficio so vem de fabricar, nao pode virar espera (' + r.max + ')');
  ok(r.ritmo.every(x => x.xp >= x.preciso), 'ritmo: cada nivel libera receitas o bastante para ganhar o XP do proximo ' + JSON.stringify(r.ritmo.map(x => x.abertas + '*4>=' + x.preciso)));

  /* 2) nivel 0: trancada nao fabrica nem gasta */
  r = await pg.evaluate(() => {
    tudo(); P.meleeWeapons = []; const o = {}, m0 = JSON.stringify(P.inv);
    const lv = n => PROG.travada(R_(n));
    o.lv = { pick: lv('pickaxe'), hoe: lv('hoe'), wall: lv('wall'), tent: lv('tent'), bow: lv('bow') };
    o.canWall = canCraft(R_('wall')); o.canPick = canCraft(R_('pickaxe'));
    msgs.length = 0; craft(R_('wall')); craft(R_('tent')); craft(R_('bow'));
    o.same = JSON.stringify(P.inv) === m0; o.noTool = !toolList().includes('wall') && !P.firearms.bow && !placeActive();
    o.msg = msgs.slice(); o.xp = PROG.estado().oficio;
    return o;
  });
  ok(r.lv.pick === 0 && r.lv.hoe === 1 && r.lv.wall === 2 && r.lv.tent === 3 && r.lv.bow === 2, 'PROG.travada devolve o nivel que falta (0 = livre): ' + JSON.stringify(r.lv));
  ok(!r.canWall && r.canPick, 'canCraft: trancada false mesmo com material de sobra, livre true');
  ok(r.same && r.noTool, 'tentar fabricar trancada nao gasta material, nao da item e nao poe kit na mao');
  ok(r.msg.join('|').includes('Requer Ofício nível 2') && r.msg.join('|').includes('Requer Ofício nível 3'), 'o aviso diz o nivel que falta: ' + r.msg.join(' | '));
  ok(r.xp === 0, 'tentar fabricar trancada nao rende XP');

  /* 3) fabricar rende XP e libera no nivel certo (3 fabricacoes = 12 XP = nivel 1) */
  r = await pg.evaluate(() => {
    tudo(); P.meleeWeapons = []; P.melee = null; const o = {};
    craft(R_('pickaxe')); craft(R_('axe')); o.xp2 = PROG.estado().oficio; o.nv2 = PROG.nivel('oficio'); o.hoe2 = PROG.travada(R_('hoe'));
    craft(R_('bat')); o.xp3 = PROG.estado().oficio; o.nv3 = PROG.nivel('oficio'); o.hoe3 = PROG.travada(R_('hoe')); o.wall3 = PROG.travada(R_('wall'));
    o.armas = P.meleeWeapons.slice();
    state = 'play'; craft(R_('hoe')); o.hoeFeita = toolList().includes('hoe');
    return o;
  });
  ok(r.xp2 === 8 && r.nv2 === 0 && r.hoe2 === 1, 'duas fabricacoes: 8 XP, ainda nivel 0, enxada ainda trancada');
  ok(r.xp3 === 12 && r.nv3 === 1 && r.hoe3 === 0 && r.wall3 === 2, 'terceira fabricacao: 12 XP, nivel 1, enxada liberada e parede ainda trancada');
  ok(r.armas.includes('pickaxe') && r.armas.includes('axe') && r.armas.includes('bat'), 'as receitas livres fabricaram de verdade');
  ok(r.hoeFeita, 'a receita liberada pelo nivel fabrica');

  /* 4) liberar por nivel: 1 a 3 */
  r = await pg.evaluate(() => {
    const o = {}; const f = n => RECIPES.filter(q => PROG.TAB.receitas[q.out] === n).map(q => PROG.travada(q) === 0);
    dar('oficio', 0); o.l0 = PROG.nivel('oficio'); o.t0 = RECIPES.filter(q => PROG.travada(q)).length;
    dar('oficio', 25); o.l2 = PROG.nivel('oficio'); o.n2 = f(2).every(Boolean) && f(1).every(Boolean); o.t2 = RECIPES.filter(q => PROG.travada(q)).map(q => q.out).sort().join();
    dar('oficio', 45); o.l3 = PROG.nivel('oficio'); o.t3 = RECIPES.filter(q => PROG.travada(q)).length;
    return o;
  });
  ok(r.l0 === 0 && r.t0 === 18, 'nivel 0: 18 receitas trancadas (' + r.t0 + ')');
  ok(r.l2 === 2 && r.n2 && r.t2 === 'greenhouse,roof,tent,well', 'nivel 2: as dos niveis 1 e 2 abertas, so sobram telhado, barraca, poco e estufa (' + r.t2 + ')');
  ok(r.l3 === 3 && r.t3 === 0, 'nivel 3: tudo liberado');

  /* 5) tela do crafting */
  await nw('forest');
  r = await pg.evaluate(() => {
    dar('oficio', 10); tudo(); P.meleeWeapons = []; P.pack = false; P.firearms.bow = false; state = 'play';
    openCraft(); const rows = [...document.querySelectorAll('#craftlist .craft-row')];
    const o = { n: rows.length, travadas: rows.filter(x => x.classList.contains('lock')).length };
    const ult = rows.map(x => x.classList.contains('lock'));
    o.fim = ult.indexOf(true) >= 0 && ult.slice(ult.indexOf(true)).every(Boolean);   // depois da primeira trancada so ha trancadas
    const lk = rows.find(x => x.classList.contains('lock'));
    o.txt = lk ? lk.textContent : ''; o.semCusto = lk ? !lk.querySelector('.cost') : false; o.btn = lk ? lk.querySelector('button').disabled : false;
    o.icone = lk ? !!lk.querySelector('.status img') : false;
    const lv = rows.find(x => !x.classList.contains('lock')); o.livreTemDesc = lv ? !!lv.querySelector('.cost') : false;
    o.nomes = rows.map(x => x.querySelector('.name').textContent);
    closeCraft(); return o;
  });
  ok(r.travadas > 0 && r.n > r.travadas, 'o crafting mostra livres e trancadas (' + r.travadas + ' de ' + r.n + ')');
  ok(r.fim, 'as trancadas ficam no fim da lista');
  ok(/Requer OFÍCIO nível \d/.test(r.txt) && r.semCusto && r.btn && r.icone, 'trancada mostra so o nome e o motivo, com cadeado e botao desligado: ' + r.txt.trim());
  ok(r.livreTemDesc, 'receita livre continua com descricao e custo');

  /* 6) tela HABILIDADES: linha do proximo desbloqueio */
  await nw('forest');
  r = await pg.evaluate(() => {
    const o = {}; const q = () => { const l = document.querySelector('.sk-row[data-sk="oficio"] .nx'); return l ? l.textContent : null; };
    dar('oficio', 0); PROG.abrir(); o.l0 = q(); PROG.fechar();
    dar('oficio', 10); P.pack = true; PROG.abrir(); o.l1 = q(); PROG.fechar();   // o jogador ja tem mochila: nao aparece
    o.nomesCom = PROG.proxima().nomes.slice();
    P.pack = false; PROG.abrir(); o.l1b = q(); PROG.fechar(); o.nomesSem = PROG.proxima().nomes.slice();
    dar('oficio', 45); PROG.abrir(); o.l3 = q(); PROG.fechar();
    dar('oficio', 600); PROG.abrir(); o.max = q(); PROG.fechar();
    o.fora = ['coleta', 'combate', 'exploracao'].some(id => document.querySelector('.sk-row[data-sk="' + id + '"] .nx'));
    return o;
  });
  ok(/^Nível 1 libera: Enxada, Cerca, Piso\.\.\.$/.test(r.l0 || ''), 'nivel 0: "' + r.l0 + '"');
  ok(r.l1 && /^Nível 2 libera:/.test(r.l1) && !r.nomesCom.includes('Mochila') && r.nomesCom.length === 8, 'nao anuncia o que o jogador ja tem (mochila): ' + r.nomesCom.join(','));
  ok(r.l1b && r.nomesSem.includes('Mochila') && r.nomesSem.length === 9, 'sem a mochila ela entra na lista do nivel 2: ' + r.nomesSem.join(','));
  ok(r.l3 === null, 'nivel 3 (tudo liberado): sem linha de desbloqueio');
  ok(r.max === null && !r.fora, 'nivel maximo e outras habilidades: sem linha');

  /* 7) estufa so na neve; vara so com lago */
  await nw('snow');
  r = await pg.evaluate(() => { dar('oficio', 25); PROG.abrir(); const l = document.querySelector('.sk-row[data-sk="oficio"] .nx'); const t = l ? l.textContent : ''; PROG.fechar(); return t; });
  ok(/Nível 3 libera: .*Estufa/.test(r) || /Nível 3 libera: Telhado, Barraca, Poço/.test(r), 'na neve a estufa conta no nivel 3: "' + r + '"');
  await nw('forest');
  r = await pg.evaluate(() => { dar('oficio', 25); PROG.abrir(); const l = document.querySelector('.sk-row[data-sk="oficio"] .nx'); const t = l ? l.textContent : ''; PROG.fechar(); return t; });
  ok(!/Estufa/.test(r), 'fora da neve a estufa nao e anunciada: "' + r + '"');

  /* 8) item achado nao depende de nivel */
  r = await pg.evaluate(() => {
    dar('oficio', 0); const o = {};
    o.antes = PROG.travada(R_('backpack')) > 0; P.pack = true; buildInv(); o.pack = P.pack && invCap() >= 12;
    P.firearms.bow = true; P.arrows = 3; o.bow = P.firearms.bow;
    return o;
  });
  ok(r.antes && r.pack && r.bow, 'mochila e arco achados funcionam mesmo com o Oficio no 0');

  /* 8b) construcao na mao: kit trancado nao entra na mao */
  r = await pg.evaluate(() => { dar('oficio', 0); tudo(); craft(R_('tent')); const a = placeActive(); craft(R_('campfire')); const b = placeActive(); placeCancel(true); return { a, b }; });
  ok(!r.a && r.b, 'barraca trancada nao vai para a mao; fogueira (livre) vai');

  ok(errs.length === 0, 'sem erro no console: ' + errs.join(' | ').slice(0, 300));
  await b.close(); console.log(bad ? '\nFALHOU: ' + bad : '\nTUDO OK'); process.exit(bad ? 1 : 0);
})();
