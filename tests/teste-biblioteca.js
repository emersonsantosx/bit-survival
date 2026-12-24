/* Cidade, desenho 12: bibliotecas (js/86) com acervo, sala de leitura, balcao e jardim de leitura.
   Os desenhos 10 e 11 (mundos criados antes) continuam identicos.
   Uso: node tests/teste-biblioteca.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    const hash = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h + ':' + (q.furn || []).map(m => m.k + Math.round(m.x) + ',' + Math.round(m.y)).join(';')).join('|') + '#' + trees.length + '#' + rocks.length + '#' + decorations.length + '#' + vehicles.map(v => v.x + ',' + v.y).join(';') + '#' + items.map(i => i.t + i.x + ',' + i.y).join(';') + '#' + cityPaint.length);
    const o = { antigo: {}, limpo: true };
    for (const d of [10, 11]) for (const sd of [1, 8, 22]) {
      worldSeed = sd; cityLayoutSet(d); genWorld(sd); o.antigo[d + ':' + sd] = hash();
      if (blds.some(q => q.type === 'library') || decorations.some(x => x.type === 'bookdrop')) o.limpo = false;
    }
    const S = { bib: [], quartel: [], hosp: [], escolas: [], mercados: [], semSalas: 0, semMoveis: [], semLigacao: 0, semJardim: 0, nadaNaPorta: 0, livros: [], assuntos: [], armas: 0, fora: 0 };
    let hs;
    const BK = ['book_coleta', 'book_combate', 'book_oficio', 'book_exploracao'];
    for (const sd of [1, 3, 8, 22, 55, 77]) {
      worldSeed = sd; cityLayoutSet(12); genWorld(sd); if (sd === 8) hs = hash();
      const n = t => blds.filter(q => q.type === t).length;
      S.bib.push(n('library')); S.quartel.push(n('firehouse')); S.hosp.push(n('hospital')); S.escolas.push(n('school')); S.mercados.push(n('market'));
      for (const q of blds.filter(q => q.type === 'library')) {
        const k = f => q.furn.filter(m => m.k === f).length, sala = t => q.rooms.filter(m => m.k === t).length;
        if (!['bibhall', 'bibstacks', 'bibread'].every(t => sala(t) === 1)) S.semSalas++;
        if (!(k('bookstack') === 4 && k('libshelf') >= 4 && k('readtable') === 1 && k('loandesk') === 1)) S.semMoveis.push([sd, q.furn.map(m => m.k).join(' ')]);
        const keys = [{ x: q.doorX + q.door / 2, y: q.y + q.h - 14 }].concat(q.gaps.map(g => ({ x: g.x, y: g.y })));
        if (!intConnected(q, keys)) S.semLigacao++;
        const its = items.filter(i => i.h && i.x > q.x && i.x < q.x + q.w && i.y > q.y && i.y < q.y + q.h);
        const livros = its.filter(i => BK.includes(i.t));
        S.livros.push(livros.length); S.assuntos.push(new Set(livros.map(i => i.t)).size);
        S.armas += its.filter(i => ['pistol', 'shotgun', 'smg', 'rifle', 'ammo', 'katana', 'arrows', 'axe', 'bat'].includes(i.t)).length;
        const f = q.y + q.h, dc = q.doorX + q.door / 2, frente = d => d.x > q.x && d.x < q.x + q.w && d.y > f && d.y < f + 46;
        if (!(decorations.filter(d => d.type === 'bench' && frente(d)).length >= 1 && decorations.filter(d => d.type === 'bookdrop' && frente(d)).length === 1)) S.semJardim++;
        S.nadaNaPorta += [...trees, ...rocks, ...decorations].filter(d => Math.abs(d.x - dc) < 14 && d.y > f && d.y < f + 46).length;
        S.fora += blds.filter(x => x !== q && x.x < q.x + q.w && x.x + x.w > q.x && x.y < q.y + q.h && x.y + x.h > q.y).length;
      }
    }
    worldSeed = 8; cityLayoutSet(12); genWorld(8); o.igual = hash() === hs;
    // salvar e continuar mantem a biblioteca
    localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; newGame(); state = 'play'; curSlot = 1; zombies.length = 0;
    const hb = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h + ':' + (q.furn || []).map(m => m.k + Math.round(m.x) + ',' + Math.round(m.y)).join(';')).join('|'));
    const h1 = hb(); saveGame(); o.marca = JSON.parse(localStorage.getItem(slotKey(1))).cl; continueGame(1); o.recarrega = hb() === h1;
    // a estante solta bloqueia a passagem
    let q = blds.find(q => q.type === 'library');
    const st = q.furn.find(m => m.k === 'bookstack'); rebuildSolidGrid();
    const e = { x: st.x + st.w / 2, y: st.y + st.h / 2 }; pushOut(e, 6); o.solido = Math.hypot(e.x - st.x - st.w / 2, e.y - st.y - st.h / 2) > 3;
    // o livro achado na biblioteca rende XP
    const x0 = PROG.nivel('combate'); o.le = bookRead('book_combate') && PROG.nivel('combate') > x0;
    // desenha por fora, por dentro, atras (telhado), de noite, sem erro
    for (const [dx, dy, t] of [[0, 50, .2], [0, -40, .2], [0, -130, .2], [0, -q.h - 16, .2], [60, 50, .62]]) { T = DAY_SECONDS * t; P.x = q.doorX + q.door / 2 + dx; P.y = q.y + q.h + dy; P.inside = null; zombies.length = 0; update(.016); render(); }
    o.S = S;
    return o;
  });
  console.log(JSON.stringify(r));
  const S = r.S;
  const ANTES = { '10:1': 781000128, '10:8': 3053250731, '10:22': 1434852056, '11:1': 2323628438, '11:8': 1797469318, '11:22': 1186960024 };
  ok(Object.keys(ANTES).every(k => r.antigo[k] === ANTES[k]) && r.limpo, 'desenhos 10 e 11 (mundos criados antes) continuam identicos, sem biblioteca');
  ok(S.bib.every(n => n === 4), '4 bibliotecas por cidade (' + S.bib + ')');
  ok(S.quartel.every(n => n === 4) && S.hosp.every(n => n === 3) && S.escolas.every(n => n === 6) && S.mercados.every(n => n === 7), 'sem tirar quartel (' + S.quartel + '), hospital (' + S.hosp + '), escola (' + S.escolas + ') nem mercado (' + S.mercados + ')');
  ok(!S.semSalas && !S.semMoveis.length, 'toda biblioteca tem acervo, sala de leitura e balcao mobiliados');
  ok(!S.semLigacao, 'da porta se chega a todas as salas');
  ok(!S.semJardim && !S.nadaNaPorta && !S.fora, 'jardim de leitura na frente, caminho livre e nenhum predio por cima');
  ok(r.solido, 'a estante bloqueia a passagem');
  ok(S.livros.every(n => n >= 3) && S.assuntos.every(n => n >= 3), 'pelo menos 3 livros de assuntos diferentes em toda biblioteca (' + S.livros + ')');
  ok(r.le, 'ler o livro rende XP');
  ok(!S.armas, 'biblioteca nao guarda arma nem municao');
  ok(r.igual, 'a mesma semente gera a mesma cidade');
  ok(r.marca >= 12 && r.recarrega, 'salvar e continuar mantem a biblioteca e os moveis');
  ok(!errs.length, 'sem erros de pagina ' + errs.slice(0, 3).join(' | '));
  console.log(bad ? 'FALHOU: ' + bad : 'PASSOU'); await b.close(); process.exit(bad ? 1 : 0);
})();
