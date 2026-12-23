/* Cidade, desenho 8: escolas (js/82) com salas de aula, biblioteca e corredor, predio centralizado, sem quadra nem mastro; livros de habilidade so nelas.
   O desenho 7 (mundos criados antes) continua identico.
   Uso: node tests/teste-escola.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; showScreen(null);
    const h = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; } return x; };
    const hash = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h).join('|') + '#' + trees.length + '#' + rocks.length + '#' + decorations.filter(d => !['estatua', 'santo', 'billboard', 'pt'].includes(d.type)).length + '#' + vehicles.length + '#' + cityGardens.length + '#' + cityPaint.filter(q => q.k !== 'largo' && q.k !== 'bay').length);
    const livro = t => String(t).startsWith('book_');
    const o = { d7: {}, d7limpo: true };
    for (const sd of [1, 8, 22]) {
      worldSeed = sd; cityLayoutSet(7); genWorld(sd); o.d7[sd] = hash();
      if (blds.some(q => q.type === 'school') || items.some(i => livro(i.t)) || cityPaint.some(q => q.k === 'court')) o.d7limpo = false;
    }
    const S = { escolas: [], semSalas: 0, semMoveis: 0, semLigacao: 0, quadras: 0, traves: 0, mastros: 0, foraCentro: 0, posteNaPorta: 0, livrosFora: 0, semDoisLivros: 0, armas: 0, assuntos: {}, livros: [] };
    let hs;
    for (const sd of [1, 3, 8, 22]) {
      worldSeed = sd; cityLayoutSet(8); genWorld(sd); if (sd === 8) hs = hash();
      const L = blds.filter(q => q.type === 'school'); S.escolas.push(L.length);
      const dentro = (q, i) => i.x > q.x && i.x < q.x + q.w && i.y > q.y && i.y < q.y + q.h;
      S.livros.push(items.filter(i => livro(i.t)).length);
      S.livrosFora += items.filter(i => livro(i.t) && !L.some(q => dentro(q, i))).length;
      for (const i of items) if (livro(i.t)) S.assuntos[i.t] = 1;
      for (const q of L) {
        const k = f => q.furn.filter(m => m.k === f).length, sala = t => q.rooms.filter(m => m.k === t).length;
        if (!(sala('class') === 2 && sala('schlib') === 1 && sala('schall') === 1)) S.semSalas++;
        if (!(k('blackboard') === 2 && k('tdesk') === 2 && k('sdesk') >= 8 && k('lockers') >= 1 && k('libshelf') >= 1)) S.semMoveis++;
        const keys = [{ x: q.doorX + q.door / 2, y: q.y + q.h - 14 }].concat(q.gaps.map(g => ({ x: g.x, y: g.y })));
        if (!intConnected(q, keys)) S.semLigacao++;
        const its = items.filter(i => i.h && dentro(q, i));
        if (its.filter(i => livro(i.t)).length < 2) S.semDoisLivros++;
        S.armas += its.filter(i => ['pistol', 'shotgun', 'smg', 'rifle', 'ammo', 'axe', 'katana', 'arrows'].includes(i.t)).length;
        const dc = q.doorX + q.door / 2, f = q.y + q.h;
        S.posteNaPorta += decorations.filter(d => d.type === 'lamp' && Math.abs(d.x - dc) < 34 && d.y > f && d.y < f + 48).length;
        S.quadras += cityPaint.filter(p => p.k === 'court').length;
        S.traves += decorations.filter(d => d.type === 'goal_n' || d.type === 'goal_s' || d.type === 'ball').length;
        S.mastros += decorations.filter(d => d.type === 'mastro').length;
        const bloco = cityBlocks.find(b => q.x >= b.bx && q.x + q.w <= b.bx + b.bw && q.y >= b.by && q.y + q.h <= b.by + b.bh);
        if (!bloco || Math.abs((q.x + q.w / 2) - (bloco.bx + bloco.bw / 2)) > 2) S.foraCentro++;
      }
    }
    worldSeed = 8; cityLayoutSet(8); genWorld(8); o.igual = hash() === hs;
    // ler o livro: rende XP e gasta; no nivel maximo o livro fica
    localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; newGame(); state = 'play'; curSlot = 1; zombies.length = 0;
    const tem = t => P.inv.reduce((a, s) => a + (s.t === t ? s.n : 0), 0), usar = t => useItem(P.inv.findIndex(s => s.t === t));
    P.inv.length = 0; o.ler = {};
    for (const id of ITEMS.book_coleta ? ['coleta', 'combate', 'oficio', 'exploracao'] : []) {
      const t = 'book_' + id; addItem(t, 2); const antes = PROG.estado()[id];
      usar(t); const ganho = PROG.estado()[id] - antes, ficou = tem(t);
      PROG.xp(id, 100000); usar(t); o.ler[id] = [ganho, ficou, tem(t)];
    }
    // salvar e continuar mantem a escola, os moveis e os livros
    const hb = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h + ':' + (q.furn || []).map(m => m.k + Math.round(m.x) + ',' + Math.round(m.y)).join(';')).join('|') + '#' + items.filter(i => livro(i.t)).map(i => i.t + Math.round(i.x) + ',' + Math.round(i.y)).join(';'));
    const h1 = hb(); saveGame(); o.marca = JSON.parse(localStorage.getItem(slotKey(1))).cl; continueGame(1); o.recarrega = hb() === h1; o.inv = tem('book_coleta');
    // desenha a escola por fora, por dentro e com neve, sem erro
    const q = blds.find(q => q.type === 'school');
    if (q) for (const [dx, dy] of [[0, 40], [0, -30], [-90, 40], [90, 40], [0, -110]]) { P.x = q.doorX + q.door / 2 + dx; P.y = q.y + q.h + dy; P.inside = null; zombies.length = 0; update(.016); render(); }
    o.S = S;
    return o;
  });
  console.log(JSON.stringify(r));
  const S = r.S;
  const D7 = { 1: 1842608796, 8: 543658861, 22: 1168054300 };   // sem contar estatuas, placas e largos (teto da 1.53.1 vale em todo desenho)
  ok(Object.keys(D7).every(k => r.d7[k] === D7[k]) && r.d7limpo, 'desenho 7 (mundos criados antes) continua identico, sem escola, quadra nem livro');
  ok(S.escolas.every(n => n === 6), '6 escolas por cidade (' + S.escolas + ')');
  ok(!S.semSalas && !S.semMoveis, 'toda escola tem 2 salas de aula (quadro, mesa e carteiras), biblioteca e corredor com armarios');
  ok(!S.semLigacao, 'da porta se chega a todas as salas');
  ok(!S.quadras && !S.traves && !S.mastros && !S.foraCentro, 'escola sem quadra, traves, bola nem mastro, predio centralizado no quarteirao');
  ok(!S.posteNaPorta, 'nenhum poste na frente da porta');
  ok(!S.livrosFora && !S.semDoisLivros && Object.keys(S.assuntos).length === 4, 'livros dos 4 assuntos, so dentro das escolas, pelo menos 2 em cada (' + S.livros + ' por cidade)');
  ok(!S.armas, 'escola nao guarda arma nem municao');
  ok(r.igual, 'a mesma semente gera a mesma cidade');
  ok(Object.keys(r.ler).length === 4 && Object.values(r.ler).every(v => v[0] === 40 && v[1] === 1 && v[2] === 1), 'ler rende 40 de XP e gasta o livro; no nivel maximo o livro fica (' + JSON.stringify(r.ler) + ')');
  ok(r.marca === 8 && r.recarrega && r.inv === 1, 'salvar e continuar mantem escola, moveis, livros e inventario');
  ok(!errs.length, 'sem erros de pagina ' + errs.slice(0, 3).join(' | '));
  console.log(bad ? 'FALHOU: ' + bad : 'PASSOU'); await b.close(); process.exit(bad ? 1 : 0);
})();
