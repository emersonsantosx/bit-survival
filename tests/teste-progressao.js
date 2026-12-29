/* Progressao (js/48-progressao.js, etapa 1): XP e habilidades que sobem usando, por partida.
   Protege: comeca zerada e SEM mudar o jogo (bonus todos neutros no nivel 0); XP so na origem (repegar item nao rende; arvore, pedra, morte, fabricar,
   cozinhar, colher, pescar, andar, bau, predio novo e dia rendem); niveis de 0 a 10 pela tabela; bonus pequenos e certos (dano, folego, madeira ou pedra a mais,
   economia de material); a barrinha da HUD aparece e some; a tela HABILIDADES abre pelo inventario e fecha; vai no save, e save antigo (sem o campo) carrega
   zerado; partida nova recomeca do zero; erro nenhum no console.
   Uso: node tests/teste-progressao.js [caminho/index.html]. Sai com codigo 1 se algo falhar.
   A secao 10b protege o layout da tela: nao basta o DOM existir, o CSS de
   progressao.css tem de estar aplicado (grade 2x2, caixas e barras). Sem ele a
   tela vira texto solto no meio, como aconteceu com cache preso na 1.13.9. */
const path = require('path');
const fs = require('fs');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });   // recurso externo bloqueado pela rede nao e erro do jogo
  await pg.goto('file://' + file); await pg.waitForFunction(() => typeof newGame === 'function' && !!window.PROG);
  const nw = m => pg.evaluate(m => {
    localStorage.clear(); selectedMap = m; pendingSlot = 1; showScreen(null); newGame(); window.requestAnimationFrame = () => 0; aud();
    window.clean = () => { zombies = []; animals = []; trees.length = 0; rocks.length = 0; items.length = 0; chestList.length = 0; blds.length = 0; lakes.length = 0; walls.length = 0; vehicles.length = 0; campfires.length = 0; tents.length = 0; rebuildSolidGrid(); };
    clean(); state = 'play'; P.inside = null; P.x = 1600; P.y = 1600; P.face = 0; P.dead = false;
    window.xps = () => ({ c: PROG.estado().coleta, k: PROG.estado().combate, o: PROG.estado().oficio, e: PROG.estado().exploracao });
    window.dar = (id, xp) => { PROG.estado()[id] = xp; };
    return true;
  }, m);

  await nw('forest');

  /* 1) comeca zerada e neutra */
  let r = await pg.evaluate(() => ({ x: xps(), n: ['coleta', 'combate', 'oficio', 'exploracao'].map(PROG.nivel), dm: PROG.dmgMul(), sm: PROG.stamMul(), ex: PROG.extra(),
    cu: PROG.custo({ need: { wood: 3, stone: 2 } }), hud: !!document.getElementById('bars') }));
  ok(r.x.c === 0 && r.x.k === 0 && r.x.o === 0 && r.x.e === 0 && r.n.every(n => n === 0), 'comeca com tudo zerado, nivel 0 nas quatro habilidades');
  ok(r.dm === 1 && r.sm === 1 && r.ex === 0 && r.cu.wood === 3 && r.cu.stone === 2, 'no nivel 0 todo bonus e neutro (dano x1, folego x1, nenhum item a mais, custo igual)');

  /* 2) tabela: niveis pelo XP */
  r = await pg.evaluate(() => { const T = PROG.TAB; return { max: T.nivelMax, cresce: T.xpNivel.every((v, i) => !i || v > T.xpNivel[i - 1]), n: [0, 9.9, 10, 24, 25, 599, 600, 99999].map(v => PROG.nivelDe(v).n), len: T.xpNivel.length }; });
  ok(r.max === 10 && r.len === 11 && r.cresce, 'tabela unica: 10 niveis, XP sempre crescente');
  ok(r.n.join() === '0,0,1,1,2,9,10,10', 'XP vira nivel certo nas bordas (' + r.n.join() + ')');

  /* 3) XP na origem: arvore e pedra com a ferramenta */
  r = await pg.evaluate(() => {
    clean(); P.pack = true; P.inv = [];
    addMeleeWeapon('axe'); P.weapon = 'axe'; updateWeaponHud();
    trees.push({ x: 1612, y: 1600, hp: 0.4, kind: 0 }); rebuildSolidGrid(); P.cd = 0; P.face = 0;
    const a = xps().c; attack(); const b = xps().c;
    return { a, b, tem: trees.length };
  });
  ok(r.b - r.a === 4 && r.tem === 0, 'derrubar uma arvore rende 4 de Coleta (' + r.a + ' -> ' + r.b + ')');
  r = await pg.evaluate(() => {
    clean(); addMeleeWeapon('pickaxe'); P.weapon = 'pickaxe'; updateWeaponHud();
    rocks.push({ x: 1610, y: 1600, hp: 1, kind: 0 }); rebuildSolidGrid(); P.cd = 0; P.face = 0;
    const a = xps().c; attack(); return { d: xps().c - a, tem: rocks.length };
  });
  ok(r.d === 5 && r.tem === 0, 'quebrar uma pedra rende 5 de Coleta');

  /* 4) soltar e repegar item nao rende XP */
  r = await pg.evaluate(() => {
    clean(); P.inv = []; const a = JSON.stringify(xps());
    for (let i = 0; i < 6; i++) { addItem('wood'); addItem('stone'); addItem('cloth'); removeInv('wood', 1); }
    return { igual: a === JSON.stringify(xps()) };
  });
  ok(r.igual, 'pegar item (get_*) nunca rende XP: so a origem conta');

  /* 5) morte de zumbi por tipo, animal, fabricar, cozinhar, colher, pescar, bau, dia */
  r = await pg.evaluate(() => {
    const ms0 = MS; MS = null;   // missao sorteada que se completa no meio da conta daria XP a mais
    const out = {}; const k0 = () => xps().k;
    let a = k0(); PROG.kill({ kind: 0 }); out.comum = k0() - a;
    a = k0(); PROG.kill({ kind: 3 }); out.chefe = k0() - a;
    a = k0(); PROG.kill({ kind: 2 }); out.bruto = k0() - a;
    a = k0(); track('killAnimal'); out.animal = k0() - a;
    let o = xps().o; track('craft'); out.craft = xps().o - o;
    o = xps().o; track('cook'); out.cook = xps().o - o;
    let c = xps().c; track('harvest'); out.colher = xps().c - c;
    c = xps().c; track('fish', 2); out.pescar = xps().c - c;
    let e = xps().e; track('temple'); out.templo = xps().e - e;
    e = xps().e; dayAdvanced(1); out.dia = xps().e - e;
    e = xps().e; PROG.ev('bau'); out.bau = xps().e - e;
    c = xps().c; track('get_wood', 5); out.get = xps().c - c;
    MS = ms0;
    return out;
  });
  ok(r.comum === 2 && r.chefe === 20 && r.bruto === 4 && r.animal === 3, 'Combate: zumbi comum 2, Chefe 20, especial 4, animal 3');
  ok(r.craft === 4 && r.cook === 2, 'Oficio: fabricar 4, cozinhar 2');
  ok(r.colher === 3 && r.pescar === 8 && r.get === 0, 'Coleta: colher 3, pescar 4 por peixe, pegar item 0');
  ok(r.templo === 25 && r.dia === 10 && r.bau === 4, 'Exploracao: templo 25, dia vivido 10, bau 4');

  /* 6) exploracao: andar e predio novo (so uma vez por predio) */
  r = await pg.evaluate(() => {
    const e0 = xps().e; P.x = 1000; P.y = 1000; PROG.tick(.016);   // 1o quadro: so marca o ponto de partida
    for (let i = 0; i < 40; i++) { P.x += 30; PROG.tick(.016); }   // 1200 px a pe = 4 XP
    const andou = xps().e - e0;
    const e1 = xps().e; P.inVehicle = { x: P.x, y: P.y };
    for (let i = 0; i < 40; i++) { P.x += 30; PROG.tick(.016); }   // 1200 px de carro = 1200*.35/300 = 1 XP (arredonda para baixo)
    const carro = xps().e - e1; P.inVehicle = null;
    const e2 = xps().e; P.x += 5000; PROG.tick(.016);              // salto (teleporte) nao conta
    const salto = xps().e - e2;
    const b = { x: 100, y: 100, w: 60, h: 60 }; const e3 = xps().e;
    P.inside = b; PROG.tick(.016); P.inside = null; PROG.tick(.016); P.inside = b; PROG.tick(.016); P.inside = null;
    const pred = xps().e - e3;
    return { andou, carro, salto, pred };
  });
  ok(r.andou === 4, 'andar 1200 px rende 4 de Exploracao (' + r.andou + ')');
  ok(r.carro === 1 && r.salto === 0, 'de carro rende menos; teleporte nao rende');
  ok(r.pred === 3, 'entrar num predio novo rende 3, uma vez so por predio (' + r.pred + ')');

  /* 7) bonus por nivel */
  r = await pg.evaluate(() => {
    dar('combate', 600); dar('exploracao', 600); dar('oficio', 600); dar('coleta', 600);
    const out = { nv: PROG.nivel('combate'), dm: PROG.dmgMul(), sm: PROG.stamMul() };
    // coleta no nivel 10: 40% de chance. 400 sorteios devem dar um numero perto de 160
    let ex = 0; for (let i = 0; i < 2000; i++) ex += PROG.extra(); out.ex = ex / 2000;
    // oficio: custo nunca tem item de 1 so reduzido e nunca fica negativo
    let eco = 0, neg = false, um = false;
    for (let i = 0; i < 2000; i++) { const c = PROG.custo({ need: { wood: 3, stone: 1 } }); if (c.wood === 2) eco++; if (c.wood < 0 || c.stone !== 1) um = true; }
    out.eco = eco / 2000; out.umOk = !um;
    return out;
  });
  ok(r.nv === 10 && Math.abs(r.dm - 1.4) < 1e-9 && Math.abs(r.sm - 0.6) < 1e-9, 'nivel 10: dano +40%, gasto de folego -40%');
  ok(r.ex > .33 && r.ex < .47, 'Coleta nivel 10: ~40% de chance de 1 item a mais (' + r.ex.toFixed(3) + ')');
  ok(r.eco > .33 && r.eco < .47 && r.umOk, 'Oficio nivel 10: ~40% de economizar 1 material, e o que custa 1 nunca sai de graca (' + r.eco.toFixed(3) + ')');

  /* 8) o dano de verdade: um tiro igual mata com o bonus, e o folego gasta menos */
  r = await pg.evaluate(() => {
    clean(); dar('combate', 0);
    const a = { x: 1700, y: 1700, hp: 10, max: 10, k: 'deer', dead: false, flee: 0 }; animals.push(a);
    damageAnimal(a, 5); const semBonus = 10 - a.hp;
    dar('combate', 600);
    const b = { x: 1710, y: 1710, hp: 10, max: 10, k: 'deer', dead: false, flee: 0 }; animals.push(b);
    damageAnimal(b, 5); const comBonus = 10 - b.hp;
    return { semBonus, comBonus };
  });
  ok(r.semBonus === 5 && Math.abs(r.comBonus - 7) < 1e-9, 'dano ao animal: 5 sem nivel, 7 no nivel 10 de Combate (' + r.semBonus + ' e ' + r.comBonus + ')');

  /* 9) sem aviso de XP durante o jogo (nem toast, nem texto em cima do personagem, nem som); subir de nivel so acende um pontinho no botao, que apaga ao abrir a tela */
  r = await pg.evaluate(() => {
    clean(); for (const id of ['coleta', 'combate', 'oficio', 'exploracao']) dar(id, 0);
    floaters = []; const el = document.getElementById('toast'); el.classList.remove('show'); el.textContent = '';
    const bt = document.getElementById('bskills'); bt.classList.remove('novo');
    PROG.xp('coleta', 2); PROG.xp('combate', 1); PROG.ev('arvore'); PROG.kill({ kind: 0 });
    const a = { on: el.classList.contains('show'), txt: el.textContent, say: floaters.filter(f => f.say).length, ponto: bt.classList.contains('novo') };
    PROG.xp('coleta', 20);   // passa de nivel
    const b = { on: el.classList.contains('show'), txt: el.textContent, say: floaters.filter(f => f.say).length, ponto: bt.classList.contains('novo') };
    return { a, b, barra: !!document.getElementById('prog') };
  });
  ok(!r.a.on && r.a.txt === '' && r.a.say === 0 && !r.a.ponto, 'ganhar XP nao avisa nada durante o jogo (' + r.a.txt + ')');
  ok(!r.b.on && r.b.txt === '' && r.b.say === 0 && r.b.ponto, 'subir de nivel tambem nao avisa, so acende o pontinho no botao');
  ok(!r.barra, 'nao existe barrinha ao lado das barras de status');

  /* 9b) botoes do canto: ARTES (martelo) a esquerda de PAUSA; embaixo, LANTERNA a esquerda de HABILIDADES; missoes alinhadas ao mapinha */
  r = await pg.evaluate(() => {
    document.getElementById('hud').classList.remove('hide'); P.torch = true; updateFlashBtn();
    msRender && msRender();
    const q = id => { const e = document.getElementById(id), x = e.getBoundingClientRect(); return { t: x.top, b: x.bottom, l: x.left, r: x.right, vis: x.width > 0 }; };
    const row = document.querySelector('#missions .ms-row');
    return { craft: q('bcraft'), pause: q('bpause'), flash: q('bflash'), sk: q('bskills'), mm: q('mm'), mt: row ? row.getBoundingClientRect().top : null };
  });
  ok(Math.abs(r.craft.t - r.pause.t) < 1 && r.pause.l > r.craft.l, 'primeira linha: fabricar a esquerda, PAUSA no canto (onde era o martelo)');
  ok(r.sk.t > r.pause.b - 1 && Math.abs(r.sk.r - r.pause.r) < 1 && Math.abs(r.sk.l - r.pause.l) < 1, 'HABILIDADES fica logo abaixo de PAUSA');
  ok(r.flash.vis && Math.abs(r.flash.t - r.sk.t) < 1 && r.flash.r <= r.sk.l, 'a lanterna fica a esquerda do botao de baixo, na mesma linha');
  ok(r.mt !== null && Math.abs(r.mt - r.mm.t) < 1, 'o topo da lista de missoes alinha com o topo do mapinha (' + r.mt + ' e ' + r.mm.t + ')');
  r = await pg.evaluate(() => { state = 'play'; document.getElementById('bskills').click(); const a = { st: state, ab: PROG.aberto() };
    document.getElementById('skClose').click(); return { a, st: state, ab: PROG.aberto() }; });
  ok(r.a.st === 'craft' && r.a.ab && r.st === 'play' && !r.ab, 'o botao abre a tela parando o jogo e VOLTAR devolve o jogo ao normal');

  /* 10) tela HABILIDADES (so pelo botao do canto; o inventario nao tem botao dela), fecha, cabe na tela */
  r = await pg.evaluate(() => { state = 'play'; openInv(); const x = { inv: !document.getElementById('invscr').classList.contains('hide'), btn: !!document.getElementById('invskills'), fecha: !!document.getElementById('invclose') }; closeCraft(); return x; });
  ok(r.inv && !r.btn && r.fecha, 'o inventario nao tem mais botao de HABILIDADES (so FECHAR)');
  await pg.evaluate(() => { state = 'play'; });
  await pg.click('#bskills');
  r = await pg.evaluate(() => {
    const e = document.getElementById('skillscr'), c = e.querySelector('.card').getBoundingClientRect(), v = document.getElementById('skClose').getBoundingClientRect();
    return { aberta: !e.classList.contains('hide'), linhas: document.querySelectorAll('.sk-row').length, dentro: c.top >= 0 && c.bottom <= innerHeight && c.left >= 0 && c.right <= innerWidth, voltar: v.top >= 0 && v.bottom <= innerHeight,
      ponto: document.getElementById('bskills').classList.contains('novo'), txt: e.textContent, icones: document.querySelectorAll('.sk-row .pxi').length };
  });
  ok(r.aberta && r.linhas === 4 && r.icones === 4, 'a tela abre com as 4 habilidades e um icone em cada');
  ok(!r.ponto, 'abrir a tela apaga o pontinho do botao');
  ok(/NÍVEL \d/.test(r.txt) && /\d+ \/ \d+/.test(r.txt) && !/Sobem sozinhas|Próximo nível|Derrubar/.test(r.txt), 'mostra o nivel e o XP de cada uma (nivel de cada uma)');
  ok(r.dentro && r.voltar, 'a tela e o botao VOLTAR cabem no celular deitado (844x390)');
  await pg.keyboard.press('Escape');
  r = await pg.evaluate(() => ({ hab: document.getElementById('skillscr').classList.contains('hide'), st: state }));
  ok(r.hab && r.st === 'play', 'ESC fecha a tela e o jogo volta a rodar');
  await pg.click('#bskills'); await pg.click('#skClose');
  r = await pg.evaluate(() => ({ hide: document.getElementById('skillscr').classList.contains('hide'), st: state }));
  ok(r.hide && r.st === 'play', 'VOLTAR fecha e devolve o jogo');

  /* 10b) o CSS de progressao.css esta aplicado de verdade (nao so o DOM): sem ele
     a tela vira texto solto sem caixa nem barra, como no cache preso da 1.13.9 */
  await pg.click('#bskills');
  r = await pg.evaluate(() => {
    const cs = (el, p) => getComputedStyle(el)[p];
    const list = document.querySelector('.sk-list'), row = document.querySelector('.sk-row'), pb = document.querySelector('.sk-row .pb');
    const cols = cs(list, 'gridTemplateColumns').split(' ').filter(Boolean).length;
    return { link: !!document.querySelector('link[href*="progressao.css"]'),
      lista: cs(list, 'display'), cols, esquerda: cs(list, 'textAlign'),
      linha: cs(row, 'display'), fundo: cs(row, 'backgroundColor'), borda: cs(row, 'borderTopWidth'),
      barraAltura: parseFloat(cs(pb, 'height')), barraFundo: cs(pb, 'backgroundColor'), barraBorda: cs(pb, 'borderTopWidth') };
  });
  ok(r.link, 'o index.html carrega css/progressao.css');
  ok(r.lista === 'grid' && r.cols === 2 && r.esquerda === 'left', 'a lista e grade 2x2, alinhada a esquerda (' + r.lista + ', ' + r.cols + ' colunas)');
  ok(r.linha === 'flex' && r.fundo === 'rgb(31, 36, 44)' && r.borda === '2px', 'cada habilidade e uma caixa: linha flex, fundo #1f242c, borda 2px');
  ok(r.barraAltura > 0 && r.barraFundo === 'rgb(12, 14, 18)' && r.barraBorda === '2px', 'a barra de progresso tem altura, fundo #0c0e12 e borda (' + r.barraAltura + 'px)');
  await pg.click('#skClose');

  /* 11) save: leva a progressao; save antigo sem o campo carrega zerado; partida nova recomeca */
  r = await pg.evaluate(() => {
    dar('coleta', 120); dar('combate', 45); dar('oficio', 10); dar('exploracao', 300);
    saveGame(); const d = JSON.parse(localStorage.getItem('minisurv_save_1'));
    const noSave = d.P && d.P.prog && d.P.prog.coleta === 120 && d.P.prog.exploracao === 300;
    state = 'menu'; P = null; curSlot = 0; continueGame(1);
    const depois = { ...xps() };
    delete d.P.prog; localStorage.setItem('minisurv_save_1', JSON.stringify(d));
    state = 'menu'; P = null; curSlot = 0; continueGame(1);
    const antigo = { state, x: { ...xps() }, nv: PROG.nivel('coleta') };
    d.P.prog = { coleta: 'lixo', combate: -5, oficio: 99999, exploracao: null, dica: 1 }; localStorage.setItem('minisurv_save_1', JSON.stringify(d));
    state = 'menu'; P = null; curSlot = 0; continueGame(1);
    const sujo = { ...xps() };
    return { noSave, depois, antigo, sujo };
  });
  ok(r.noSave, 'o save da partida guarda a progressao (P.prog)');
  ok(r.depois.c === 120 && r.depois.k === 45 && r.depois.o === 10 && r.depois.e === 300, 'continuar a partida devolve o XP de cada habilidade');
  ok(r.antigo.state === 'play' && r.antigo.x.c === 0 && r.antigo.x.e === 0 && r.antigo.nv === 0, 'save antigo, sem o campo, carrega com a progressao zerada');
  ok(r.sujo.c === 0 && r.sujo.k === 0 && r.sujo.o === 600 && r.sujo.e === 0, 'valores invalidos no save viram 0 e o excesso e limitado ao maximo');
  r = await pg.evaluate(() => { dar('coleta', 200); selectedMap = 'snow'; pendingSlot = 2; showScreen(null); newGame(); return xps(); });
  ok(r.c === 0 && r.k === 0 && r.o === 0 && r.e === 0, 'partida nova (outro mapa) recomeca do zero: nada fica guardado fora do save');
  r = await pg.evaluate(() => Object.keys(localStorage).filter(k => /prog|hab|skill|xp/i.test(k)));
  ok(r.length === 0, 'nenhuma chave de progressao no aparelho fora do save da partida');

  ok(errs.length === 0, 'nenhum erro no console' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log(bad ? '\n' + bad + ' falha(s)' : '\nTudo certo');
  process.exit(bad ? 1 : 0);
})();
