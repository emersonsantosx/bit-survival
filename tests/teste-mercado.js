/* Cidade, desenho 9: mercados (js/83) com estacionamento na frente, area de vendas, estoque e escritorio.
   O desenho 8 (mundos criados antes) continua identico.
   Uso: node tests/teste-mercado.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    const o = { d8: {}, d8limpo: true };
    for (const sd of [1, 8, 22]) {
      worldSeed = sd; cityLayoutSet(8); genWorld(sd); o.d8[sd] = hash();
      if (blds.some(q => q.type === 'market') || decorations.some(d => /^mcart/.test(d.type))) o.d8limpo = false;
    }
    const S = { mercados: [], semSalas: 0, semMoveis: 0, semLigacao: 0, semVagas: 0, carros: [], nadaNoPatio: 0, posteNaPorta: 0, itens: [], comida: 0, total: 0, armas: 0, escolas: [] };
    let hs;
    for (const sd of [1, 3, 8, 22]) {
      worldSeed = sd; cityLayoutSet(9); genWorld(sd); if (sd === 8) hs = hash();
      const L = blds.filter(q => q.type === 'market'); S.mercados.push(L.length); S.escolas.push(blds.filter(q => q.type === 'school').length);
      const dentro = (q, i) => i.x > q.x && i.x < q.x + q.w && i.y > q.y && i.y < q.y + q.h;
      let carros = 0;
      for (const q of L) {
        const k = f => q.furn.filter(m => m.k === f).length, sala = t => q.rooms.filter(m => m.k === t).length;
        if (!(sala('market') === 1 && sala('mstock') === 1 && sala('moffice') === 1)) S.semSalas++;
        if (!(k('mgondola') >= 2 && k('mfreezer') >= 2 && k('mbutcher') === 1 && k('mproduce') >= 2 && k('mchest') >= 1 && k('mcheckout') >= 2 && k('shelf') >= 2 && k('desk') + k('pcdesk') === 1)) S.semMoveis++;
        const keys = [{ x: q.doorX + q.door / 2, y: q.y + q.h - 14 }].concat(q.gaps.map(g => ({ x: g.x, y: g.y })));
        if (!intConnected(q, keys)) S.semLigacao++;
        const its = items.filter(i => i.h && dentro(q, i));
        S.itens.push(its.length); S.total += its.length;
        S.comida += its.filter(i => ['food', 'water', 'meat', 'apple', 'tomato', 'carrot', 'potato', 'melon', 'corn'].includes(i.t)).length;
        S.armas += its.filter(i => ['pistol', 'shotgun', 'smg', 'rifle', 'ammo', 'axe', 'katana', 'arrows'].includes(i.t)).length;
        const f = q.y + q.h, patio = d => d.x > q.x && d.x < q.x + q.w && d.y > f && d.y < f + 60;
        if (cityPaint.filter(p => p.k === 'bay' && p.y === f + 22 && p.x >= q.x && p.x < q.x + q.w).length !== 2) S.semVagas++;
        S.nadaNoPatio += trees.filter(patio).length + rocks.filter(patio).length;
        S.posteNaPorta += decorations.filter(d => d.type === 'lamp' && Math.abs(d.x - q.doorX - q.door / 2) < 34 && d.y > f && d.y < f + 80).length;
        carros += vehicles.filter(patio).length;
      }
      S.carros.push(carros);
    }
    worldSeed = 8; cityLayoutSet(9); genWorld(8); o.igual = hash() === hs;
    // salvar e continuar mantem o mercado
    localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; newGame(); state = 'play'; curSlot = 1; zombies.length = 0;
    const hb = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h + ':' + (q.furn || []).map(m => m.k + Math.round(m.x) + ',' + Math.round(m.y)).join(';')).join('|'));
    const h1 = hb(); saveGame(); o.marca = JSON.parse(localStorage.getItem(slotKey(1))).cl; continueGame(1); o.recarrega = hb() === h1;
    // desenha o mercado por fora, por dentro, de noite e com neve, sem erro
    const q = blds.find(q => q.type === 'market');
    if (q) for (const [dx, dy, t] of [[0, 40, .2], [0, -40, .2], [0, -170, .2], [40, 40, .62], [0, -215, .62]]) { T = DAY_SECONDS * t; weather = 'snow'; wxF = 1; weatherTimer = 200; P.x = q.doorX + q.door / 2 + dx; P.y = q.y + q.h + dy; P.inside = null; zombies.length = 0; update(.016); render(); }
    o.S = S;
    return o;
  });
  console.log(JSON.stringify(r));
  const S = r.S;
  const D8 = { 1: 3175544843, 8: 2630124577, 22: 2024141154 };
  ok(Object.keys(D8).every(k => r.d8[k] === D8[k]) && r.d8limpo, 'desenho 8 (mundos criados antes) continua identico, sem mercado nem carrinho');
  ok(S.mercados.every(n => n === 7) && S.escolas.every(n => n === 6), '7 mercados por cidade (' + S.mercados + '), sem tirar escola (' + S.escolas + ')');
  ok(!S.semSalas && !S.semMoveis, 'todo mercado tem area de vendas (gondolas, frios, acougue, hortifruti, caixas), estoque e escritorio');
  ok(!S.semLigacao, 'da porta se chega a todas as salas');
  ok(!S.semVagas && S.carros.every(n => n >= 7), 'estacionamento com vagas dos dois lados e carros abandonados (' + S.carros + ')');
  ok(!S.nadaNoPatio && !S.posteNaPorta, 'sem arvore, pedra ou poste no caminho');
  ok(S.itens.every(n => n >= 9) && S.comida / S.total > .6, 'bem abastecido, a maior parte comida e agua (' + S.comida + ' de ' + S.total + ')');
  ok(!S.armas, 'mercado nao guarda arma nem municao');
  ok(r.igual, 'a mesma semente gera a mesma cidade');
  ok(r.marca === 9 && r.recarrega, 'salvar e continuar mantem o mercado e os moveis');
  ok(!errs.length, 'sem erros de pagina ' + errs.slice(0, 3).join(' | '));
  console.log(bad ? 'FALHOU: ' + bad : 'PASSOU'); await b.close(); process.exit(bad ? 1 : 0);
})();
