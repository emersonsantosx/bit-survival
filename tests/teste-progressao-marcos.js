/* Progressao, etapa 3: missao principal em marcos por mapa + XP silencioso nas missoes comuns (js/48 TAB.marcos e TAB.missaoXp, ganchos em js/15).
   Protege: a tabela (5 marcos por mapa, eventos de ORIGEM, recompensas validas, receita adiantada existe e e trancada por nivel);
   o marco avanca so com o evento certo e na ordem; pegar item (get_*) NUNCA conta nem rende XP (soltar e repegar nao completa nada);
   a recompensa vem (item, receita adiantada, XP em silencio); inventario cheio derruba o item ao lado; receita adiantada fabrica de verdade com Oficio 0;
   a linha do marco aparece no topo da lista da HUD e some ao fim da cadeia; missao comum concluida rende XP na habilidade do tipo;
   vai no save e save antigo (sem os campos) carrega zerado; campos invalidos viram zero; partida nova recomeca; erro nenhum no console.
   Uso: node tests/teste-progressao-marcos.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    window.clean = () => { zombies = []; animals = []; trees.length = 0; rocks.length = 0; items.length = 0; chestList.length = 0; blds.length = 0; lakes.length = 0; walls.length = 0; vehicles.length = 0; campfires.length = 0; tents.length = 0; rebuildSolidGrid(); };
    clean(); state = 'play'; P.inside = null; P.x = 1600; P.y = 1600; P.face = 0; P.dead = false;
    window.R_ = o => RECIPES.find(r => r.out === o);
    window.dar = (id, xp) => { PROG.estado()[id] = xp; };
    window.nm = () => ({ m: PROG.estado().m, mp: PROG.estado().mp });
    window.xps = () => { const e = PROG.estado(); return { c: e.coleta, k: e.combate, o: e.oficio, e: e.exploracao }; };
    window.msgs = []; if (!window.__t0) { window.__t0 = window.toast; window.toast = s => { msgs.push(s); return window.__t0(s); }; }
    return true;
  }, m);

  /* 1) tabela */
  await nw('forest');
  let r = await pg.evaluate(() => {
    const T = PROG.TAB, o = { mapas: Object.keys(T.marcos).sort().join(), n: {}, evBad: [], recBad: [], itBad: [], xpBad: [], lastBad: [], recNaoTrancada: [] };
    const ORIGEM = new Set(['arvore', 'pedra', 'kill', 'killAnimal', 'craft', 'campfire', 'cook', 'fish', 'dayAdv', 'use_bandage', 'harvest', 'temple', 'expedition']);
    for (const mp in T.marcos) {
      const l = T.marcos[mp]; o.n[mp] = l.length;
      l.forEach((m, i) => {
        if (!ORIGEM.has(m.ev) || /^get_/.test(m.ev)) o.evBad.push(mp + ':' + m.ev);
        if (!(m.n >= 1 && Number.isInteger(m.n))) o.evBad.push(mp + ':n' + m.n);
        const rc = m.rec || {};
        if (rc.item && !(ITEMS[rc.item[0]] && rc.item[1] >= 1)) o.itBad.push(mp + ':' + rc.item[0]);
        if (rc.xp && !(['coleta', 'combate', 'oficio', 'exploracao'].includes(rc.xp[0]) && rc.xp[1] > 0)) o.xpBad.push(mp + ':' + rc.xp[0]);
        if (rc.rec) { if (!RECIPES.some(q => q.out === rc.rec)) o.recBad.push(mp + ':' + rc.rec); if (!T.receitas[rc.rec]) o.recNaoTrancada.push(mp + ':' + rc.rec); }
        if (!rc.item && !rc.rec && !rc.xp) o.itBad.push(mp + ':vazio' + i);
      });
      /* o ultimo marco nunca depende do Chefe (so nasce do dia 8, por sorteio) */
      if (l[l.length - 1].ev === 'boss') o.lastBad.push(mp);
    }
    o.xpMis = Object.keys(T.missaoXp).filter(k => /^get_/.test(k));
    return o;
  });
  ok(r.mapas === 'city,desert,forest,snow', 'ha uma cadeia para cada mapa: ' + r.mapas);
  ok(Object.values(r.n).every(n => n === 5), '5 marcos por mapa ' + JSON.stringify(r.n));
  ok(r.evBad.length === 0, 'marcos so usam eventos de origem e n inteiro >= 1 (' + r.evBad.join(',') + ')');
  ok(r.itBad.length === 0 && r.xpBad.length === 0 && r.recBad.length === 0, 'recompensas validas (item, XP e receita existem) ' + [...r.itBad, ...r.xpBad, ...r.recBad].join(','));
  ok(r.recNaoTrancada.length === 0, 'receita adiantada e sempre uma que o Oficio tranca (senao a recompensa seria vazia): ' + r.recNaoTrancada.join(','));
  ok(r.lastBad.length === 0 && r.xpMis.length === 0, 'ultimo marco nao e o Chefe e missao comum nao rende XP por get_*');

  /* 2) avanca so com o evento certo, na ordem, e nunca com get_* */
  r = await pg.evaluate(() => {
    const o = {}; dar('oficio', 0); P.inv = [];
    o.ini = nm(); o.m0 = PROG.marco();
    track('kill', 5); track('craft'); track('get_wood', 30); track('get_stone', 30); track('get_cloth', 30);
    o.fora = nm();                                                                    // marco 1 = fogueira: nada disso conta
    for (let i = 0; i < 6; i++) { addItem('wood'); addItem('stone'); addItem('cloth'); removeInv('wood', 1); }
    o.repegar = nm();
    track('campfire'); o.depois = nm(); o.m1 = PROG.marco();
    return o;
  });
  ok(r.ini.m === 0 && r.ini.mp === 0 && r.m0 && /fogueira/.test(r.m0.text) && r.m0.target === 1, 'comeca no marco 1 da floresta: ' + (r.m0 && r.m0.text));
  ok(r.fora.m === 0 && r.fora.mp === 0 && r.repegar.m === 0, 'evento errado e pegar item (get_*) nao andam o marco');
  ok(r.depois.m === 1 && r.depois.mp === 0 && r.m1 && r.m1.target === 4 && /árvores/.test(r.m1.text), 'fogueira conclui o 1 e abre o 2 ("' + (r.m1 && r.m1.text) + '")');

  /* 3) recompensa de XP e silencio */
  await nw('forest');
  r = await pg.evaluate(() => {
    const o = {}; dar('oficio', 0); P.inv = []; msgs.length = 0;
    if (MS) MS.slots.forEach(q => { q.done = true; });   // missao comum sorteada "Acenda 1 fogueira" completaria junto e somaria XP/aviso a mais (o teste oscilava)
    const x0 = xps(); track('campfire'); const x1 = xps();
    o.dOficio = x1.o - x0.o; o.msg = msgs.slice();
    return o;
  });
  ok(r.dOficio === 10, 'marco de fogueira da +10 de Oficio (XP em silencio): ' + r.dOficio);
  ok(r.msg.length === 1 && /^Marco concluído: Acenda uma fogueira$/.test(r.msg[0]), 'aviso so diz o marco, nada de XP: ' + r.msg.join('|'));

  /* 4) item como recompensa, ordem e contagem */
  r = await pg.evaluate(() => {
    const o = {}; msgs.length = 0;
    const b0 = countInv('bandage');
    for (let i = 0; i < 3; i++) PROG.ev('arvore'); o.meio = nm();
    PROG.ev('arvore'); o.fim = nm();
    o.band = countInv('bandage') - b0; o.msg = msgs.slice();
    return o;
  });
  ok(r.meio.m === 1 && r.meio.mp === 3 && r.fim.m === 2 && r.fim.mp === 0, 'derrubar 4 arvores conclui o marco 2: ' + JSON.stringify(r.meio) + JSON.stringify(r.fim));
  ok(r.band === 2 && /Ganhou: 2 Bandagem/i.test(r.msg.join('|')), 'recompensa de item chega no inventario e o aviso diz qual: ' + r.msg.join('|'));

  /* 5) receita adiantada fabrica de verdade com Oficio 0 */
  r = await pg.evaluate(() => {
    const o = {}; dar('oficio', 0); P.inv = [{ t: 'wood', n: 30 }, { t: 'stone', n: 30 }, { t: 'cloth', n: 30 }]; P.firearms = {}; P.arrows = 0;
    o.antes = PROG.travada(R_('bow')); o.pode0 = canCraft(R_('bow'));
    for (let i = 0; i < 3; i++) track('craft'); o.mp = nm(); o.libAntes = PROG.estado().lib.slice();
    track('craft'); o.depois = nm(); o.lib = PROG.estado().lib.slice();
    o.travada = PROG.travada(R_('bow')); o.pode = canCraft(R_('bow')); o.oficioNv = PROG.nivel('oficio');
    state = 'play'; craft(R_('bow')); o.fez = !!P.firearms.bow;
    o.outra = PROG.travada(R_('wall'));   // so a do marco abre; as outras continuam por nivel
    const prox = PROG.proxima(); o.prox = prox ? prox.nomes.join(',') : '';
    return o;
  });
  ok(r.antes === 2 && !r.pode0, 'o arco comeca trancado (nivel 2) com Oficio 0');
  ok(r.mp.m === 2 && r.mp.mp === 3 && r.libAntes.length === 0, 'a receita so vem ao concluir o marco 3');
  ok(r.depois.m === 3 && r.lib.join() === 'bow', 'marco 3 concluido: arco adiantado (lib=' + r.lib.join() + ')');
  ok(r.travada === 0 && r.pode && r.fez, 'receita adiantada deixa de estar trancada e fabrica o arco mesmo com Oficio ' + r.oficioNv);
  ok(r.outra === 2 && !/Arco/.test(r.prox), 'as outras receitas continuam por nivel e o "proximo desbloqueio" nao anuncia mais o arco: ' + r.prox);

  /* 6) inventario cheio: o item cai ao lado, nao se perde */
  await nw('forest');
  r = await pg.evaluate(() => {
    const o = {}; dar('oficio', 0); PROG.estado().m = 1;
    P.inv = []; const cap = invCap(); const tipos = ['wood', 'stone', 'cloth', 'water', 'food', 'medkit', 'ammo', 'seed', 'bat', 'axe', 'arrows', 'flashlight'].filter(t => ITEMS[t]);
    for (let i = 0; i < cap; i++) P.inv.push({ t: tipos[i % tipos.length] + (i >= tipos.length ? '' : ''), n: 1 });
    P.inv = P.inv.filter((s, i, a) => ITEMS[s.t] && a.findIndex(q => q.t === s.t) === i);
    while (P.inv.length < cap) { const k = Object.keys(ITEMS).find(t => !P.inv.some(s => s.t === t) && t !== 'bandage' && !ITEMS[t].tool); P.inv.push({ t: k, n: 1 }); }
    o.cheio = P.inv.length >= cap && !P.inv.some(s => s.t === 'bandage');
    items.length = 0; for (let i = 0; i < 4; i++) PROG.ev('arvore');
    o.chao = items.filter(it => it.t === 'bandage').length; o.inv = countInv('bandage'); o.m = nm();
    return o;
  });
  ok(r.cheio && r.m.m === 2 && r.chao === 2 && r.inv === 0, 'inventario cheio: as 2 bandagens caem no chao ao lado (' + r.chao + ' no chao, ' + r.inv + ' na mao)');

  /* 7) cada mapa: 1o e ultimo marco certos */
  const fim = { forest: 'zumbis', snow: 'expedição', desert: 'templo', city: 'zumbis' };
  for (const mp of ['forest', 'snow', 'desert', 'city']) {
    await nw(mp);
    r = await pg.evaluate(() => { const l = PROG.TAB.marcos[selectedMap], o = { m0: PROG.marco().text }; PROG.estado().m = 4; o.ult = PROG.marco().text; return o; });
    ok(/fogueira/.test(r.m0) && r.ult.toLowerCase().includes(fim[mp]), mp + ': primeiro "' + r.m0 + '", ultimo "' + r.ult + '"');
  }

  /* 8) cadeia completa e fim */
  await nw('snow');
  r = await pg.evaluate(() => {
    const o = {}; dar('oficio', 0); P.inv = []; const fn = { campfire: () => track('campfire'), arvore: () => PROG.ev('arvore'), craft: () => track('craft'), dayAdv: () => track('dayAdv'), expedition: () => track('expedition') };
    const l = PROG.TAB.marcos.snow; o.cc = 0;
    for (const m of l) { for (let i = 0; i < m.n; i++) fn[m.ev](); o.cc++; }
    o.est = nm(); o.marco = PROG.marco(); o.lib = PROG.estado().lib.join();
    track('campfire'); track('expedition'); o.apos = nm();
    msRender(); const el = document.getElementById('missions'); o.main = !!el.querySelector('.ms-main'); o.linhas = el.querySelectorAll('.ms-row').length;
    return o;
  });
  ok(r.cc === 5 && r.est.m === 5 && r.marco === null, 'neve: os 5 marcos concluem e a cadeia acaba (marco=null)');
  ok(r.lib === 'greenhouse', 'neve: o marco 3 adiantou a estufa');
  ok(r.apos.m === 5 && !r.main && r.linhas === 3, 'fim da cadeia: nada mais conta e a linha principal some da HUD (3 missoes comuns)');

  /* 9) HUD: linha no topo, com progresso */
  await nw('forest');
  r = await pg.evaluate(() => {
    const o = {}; const el = document.getElementById('missions'); const p = () => { const ln = el.querySelector('.ms-row'); return { main: ln.classList.contains('ms-main'), txt: ln.textContent, n: el.querySelectorAll('.ms-row').length, ms: el.querySelectorAll('.ms-row:not(.ms-main)').length }; };
    o.ini = p(); track('campfire'); PROG.ev('arvore', 2); o.dep = p();
    const css = getComputedStyle(el.querySelector('.ms-main')); o.fonte = css.fontSize; o.cor = css.color;
    return o;
  });
  ok(r.ini.main && r.ini.n === 4 && r.ini.ms === 3 && /fogueira/.test(r.ini.txt) && /0\/1/.test(r.ini.txt), 'HUD: linha do marco no topo + 3 comuns: "' + r.ini.txt + '"');
  ok(r.dep.main && /árvores/.test(r.dep.txt) && /2\/4/.test(r.dep.txt), 'HUD acompanha o andamento: "' + r.dep.txt + '"');

  /* 10) missao comum rende XP silencioso na habilidade do tipo, e get_* nao */
  await nw('forest');
  r = await pg.evaluate(() => {
    const o = {}; const defs = [0, 1, 2].map(i => msDef(i, MS.slots[i].k));
    o.evs = defs.map(d => d.ev);
    /* cumpre cada missao pela contagem do evento: o primeiro valor de k e a menor meta */
    const feitos = {};
    for (let i = 0; i < 3; i++) {
      const d = msDef(i, MS.slots[i].k), e = PROG.TAB.missaoXp[d.ev];
      const a = xps(); msgs.length = 0; MS.slots[i].prog = d.target - 1; msAdd(i, MS.slots[i].k, 1);
      const bb = xps(); feitos[d.ev] = { fez: MS.slots[i].done, xp: e ? [e[0], e[1]] : null, ganho: { c: bb.c - a.c, k: bb.k - a.k, o: bb.o - a.o, e: bb.e - a.e }, msgs: msgs.slice() };
    }
    o.feitos = feitos; return o;
  });
  const fs = Object.entries(r.feitos);
  ok(fs.length > 0 && fs.every(([ev, f]) => f.fez), 'as 3 missoes comuns concluem: ' + r.evs.join(','));
  ok(fs.every(([ev, f]) => { if (/^get_/.test(ev)) return f.ganho.c + f.ganho.k + f.ganho.o + f.ganho.e === 0; if (!f.xp) return false; const k = { coleta: 'c', combate: 'k', oficio: 'o', exploracao: 'e' }[f.xp[0]]; return Math.abs(f.ganho[k] - f.xp[1]) < 1e-9 && ['c', 'k', 'o', 'e'].every(q => q === k || f.ganho[q] === 0); }), 'cada missao concluida rende o XP da tabela na habilidade do tipo (get_* nao rende): ' + JSON.stringify(fs.map(([e, f]) => e + ':' + JSON.stringify(f.ganho))));
  ok(fs.every(([ev, f]) => f.msgs.every(s => !/xp|experi/i.test(s))), 'nenhum aviso de XP ao concluir a missao comum');

  /* 11) save: vai junto, save antigo carrega zerado, campo invalido vira zero */
  await nw('forest');
  r = await pg.evaluate(() => {
    const o = {}; dar('oficio', 0); track('campfire'); PROG.ev('arvore', 2); PROG.estado().lib.push('bow'); saveGame(1);
    const d = JSON.parse(localStorage.getItem('minisurv_save_1')); o.salvo = d.P.prog ? { m: d.P.prog.m, mp: d.P.prog.mp, lib: d.P.prog.lib } : null;
    delete d.P.prog.m; delete d.P.prog.mp; delete d.P.prog.lib; localStorage.setItem('minisurv_save_1', JSON.stringify(d));
    continueGame(1); o.antigo = { m: PROG.estado().m, mp: PROG.estado().mp, lib: PROG.estado().lib.length, hud: !!document.querySelector('#missions .ms-main') };
    d.P.prog.m = 'lixo'; d.P.prog.mp = -5; d.P.prog.lib = ['bow', 'bow', 'naoexiste', 42, 'pickaxe']; localStorage.setItem('minisurv_save_1', JSON.stringify(d));
    continueGame(1); o.lixo = { m: PROG.estado().m, mp: PROG.estado().mp, lib: PROG.estado().lib.join() };
    d.P.prog.m = 999; d.P.prog.mp = 99999; d.P.prog.lib = []; localStorage.setItem('minisurv_save_1', JSON.stringify(d));
    continueGame(1); o.gigante = { m: PROG.estado().m, mp: PROG.estado().mp, marco: PROG.marco() };
    return o;
  });
  ok(r.salvo && r.salvo.m === 1 && r.salvo.mp === 2 && r.salvo.lib.join() === 'bow', 'marco, andamento e receitas adiantadas entram no save: ' + JSON.stringify(r.salvo));
  ok(r.antigo.m === 0 && r.antigo.mp === 0 && r.antigo.lib === 0 && r.antigo.hud, 'save antigo (sem os campos) carrega zerado e a linha do marco aparece');
  ok(r.lixo.m === 0 && r.lixo.mp === 0 && r.lixo.lib === 'bow', 'campos invalidos viram zero e receita que nao existe na tabela e descartada: ' + JSON.stringify(r.lixo));
  ok(r.gigante.m === 5 && r.gigante.marco === null && r.gigante.mp <= 9999, 'valor gigante e limitado (cadeia no fim, sem marco)');

  /* 12) partida nova recomeca; no multiplayer cada jogador e o P dele e nada trafega */
  await nw('forest');
  r = await pg.evaluate(() => {
    const o = {}; track('campfire'); PROG.estado().lib.push('bow'); o.a = nm();
    selectedMap = 'desert'; pendingSlot = 2; showScreen(null); newGame(); o.b = { m: PROG.estado().m, mp: PROG.estado().mp, lib: PROG.estado().lib.length, txt: PROG.marco().text };
    o.net = typeof NET_OK_EVT !== 'undefined' && !NET_OK_EVT.has('marco');   // nenhum evento novo na rede
    o.chaves = Object.keys(localStorage).filter(k => /marco|prog/i.test(k) && !/^minisurv_save/.test(k));
    return o;
  });
  ok(r.a.m === 1 && r.b.m === 0 && r.b.mp === 0 && r.b.lib === 0 && /fogueira/.test(r.b.txt), 'partida nova em outro mapa recomeca do zero');
  ok(r.net && r.chaves.length === 0, 'nada novo na rede e nada no aparelho fora do save da partida');

  ok(errs.length === 0, 'sem erro no console: ' + errs.join(' | ').slice(0, 300));
  await b.close(); console.log(bad ? '\nFALHOU: ' + bad : '\nTUDO OK'); process.exit(bad ? 1 : 0);
})();
