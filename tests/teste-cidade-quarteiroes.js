/* Cidade: quarteiroes em lotes (js/08). Mundo novo: fachadas na mesma linha da calcada da frente, predios centralizados, pouco vazio em cima e embaixo.
   Mundo salvo antes (sem `cl` no save): continua com o desenho antigo, identico ao de antes. A marca vai no save.
   Uso: node tests/teste-cidade-quarteiroes.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    const hash = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h).join('|') + '#' + trees.length + '#' + rocks.length + '#' + decorations.length + '#' + vehicles.length);
    const o = {};
    const semPlacas = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h).join('|') + '#' + trees.length + '#' + rocks.length + '#' + decorations.filter(d => d.type !== 'billboard' && d.type !== 'pt').length + '#' + vehicles.length);   // sem os outdoors: desde a 1.52.0 (js/81) eles entram depois do mundo pronto, tambem em saves antigos
    // 1. desenho antigo preservado (impressoes tiradas antes da mudanca, na versao 1.13.6)
    const dourado = { 1: 3092982621, 3: 1816887777, 8: 4237977697, 22: 3270401363 };   // so o layout (itens de fora: o loot muda de versao)
    o.antigoIgual = true;
    for (const sd in dourado) { worldSeed = +sd; cityLegacySet(true); genWorld(+sd); if (semPlacas() !== dourado[sd]) o.antigoIgual = false; }
    // 2. desenho novo: estrutura dos quarteiroes
    let blocos = 0, baseErrada = 0, topoGrande = 0, baseGrande = 0, descentra = 0, colados = 0, foraDoBloco = 0, uns = 0;
    const hashes = [];
    for (const sd of [1, 3, 8, 22]) {
      worldSeed = sd; cityLegacySet(false); genWorld(sd); hashes.push(hash());
      const vs = roads.filter(q => q.vert).sort((a, b) => a.x - b.x), hs = roads.filter(q => !q.vert).sort((a, b) => a.y - b.y);
      for (let i = 0; i < vs.length - 1; i++) for (let j = 0; j < hs.length - 1; j++) {
        const bx = vs[i].x + vs[i].w, by = hs[j].y + hs[j].h, bw = vs[i + 1].x - bx, bh = hs[j + 1].y - by;
        const bl = blds.filter(q => q.x >= bx && q.x + q.w <= bx + bw && q.y >= by && q.y + q.h <= by + bh);
        if (!bl.length || bl.some(q => q.type === 'radio')) continue; blocos++;   // torre de radio: planta feita a mao, fora das fileiras (js/90)
        const base = by + bh - Math.max(...bl.map(q => q.y + q.h)), topo = Math.min(...bl.map(q => q.y)) - by;
        if (!bl.some(q => q.type === 'market' || q.type === 'hospital' || q.type === 'firehouse') && Math.abs(base - 28) > 1 && Math.abs(base - 46) > 1 && Math.abs(base - 72) > 1) baseErrada++;   // mercado, hospital e bombeiros recuam para o patio da frente (js/83, js/84 e js/85)
          // comercio/industria: 28; residencial: 72 (gramado da frente)
        if (topo > 110) topoGrande++; if (base > 110) baseGrande++;
        if (bl.length === 1) {   // na escola quem fica centralizado e o conjunto predio + quadra ao lado
          uns++; const q = bl[0], c = q.type === 'school' && cityPaint.find(p => p.k === 'court' && p.x >= bx && p.x < bx + bw && p.y >= by && p.y < by + bh);
          const e = c ? Math.min(q.x, c.x) : q.x, d = c ? Math.max(q.x + q.w, c.x + c.w) : q.x + q.w;
          if (Math.abs((e - bx) - (bx + bw - d)) > 1) descentra++; }
        for (const q of bl) if (q.x < bx + 14 || q.x + q.w > bx + bw - 14 || q.y < by + 14) foraDoBloco++;
        for (let a = 0; a < bl.length; a++) for (let c = a + 1; c < bl.length; c++) {
          const A = bl[a], B = bl[c], dx = Math.max(B.x - (A.x + A.w), A.x - (B.x + B.w)), dy = Math.max(B.y - (A.y + A.h), A.y - (B.y + B.h));
          if (Math.max(dx, dy) < 30) colados++;
        }
      }
    }
    o.blocos = blocos; o.baseErrada = baseErrada; o.topoGrande = topoGrande; o.baseGrande = baseGrande; o.descentra = descentra; o.uns = uns; o.colados = colados; o.foraDoBloco = foraDoBloco;
    // mesma semente = mesmo mundo
    worldSeed = 8; cityLegacySet(false); genWorld(8); o.igual = hash() === hashes[2];
    // 3. a marca no save
    localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; showScreen(null); newGame(); state = 'play'; curSlot = 1; zombies.length = 0;
    o.novoSemLegado = !cityLegacyGet();
    saveGame(); const d = JSON.parse(localStorage.getItem(slotKey(1))); o.marcaNova = d.cl === CITY_LAYOUT;
    const a = hash(); continueGame(1); o.novoRecarrega = !cityLegacyGet() && hash() === a;
    // save antigo (sem `cl`): volta ao desenho antigo, que e o que ele conhecia, e continua assim nos saves seguintes (o save troca arvores e itens, entao so os predios sao comparados)
    const hb = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h).join('|'));
    worldSeed = 8; cityLegacySet(true); genWorld(8); const refB = hb();
    delete d.cl; d.seed = 8; localStorage.setItem(slotKey(1), JSON.stringify(d));
    continueGame(1); o.antigoCarrega = cityLegacyGet() && hb() === refB;
    saveGame(); o.marcaAntiga = JSON.parse(localStorage.getItem(slotKey(1))).cl === 1;
    continueGame(1); o.antigoEstavel = cityLegacyGet() && hb() === refB;
    // mundo novo depois de um antigo volta ao desenho novo; outros mapas nao levam a marca
    newGame(); o.depoisNovo = !cityLegacyGet();
    selectedMap = 'forest'; newGame(); saveGame(); o.florestaSemMarca = JSON.parse(localStorage.getItem(slotKey(1))).cl === undefined;
    return o;
  });
  console.log(JSON.stringify(r));
  ok(r.antigoIgual, 'desenho antigo continua identico ao de antes (4 sementes)');
  ok(r.blocos > 800, 'quarteiroes com predio nas 4 sementes (' + r.blocos + ')');
  ok(r.baseErrada === 0, 'fachada sempre na linha da calcada da frente (28 industrial e militar, 46 comercial, 72 residencial); fora: ' + r.baseErrada);
  ok(r.uns > 300 && r.descentra === 0, 'predio unico centralizado no quarteirao (' + r.descentra + ' de ' + r.uns + ' fora do centro)');
  ok(r.topoGrande / r.blocos < .04 && r.baseGrande / r.blocos < .04, 'pouco vazio em cima (' + r.topoGrande + ') e embaixo (' + r.baseGrande + ') de ' + r.blocos);
  ok(r.colados === 0 && r.foraDoBloco === 0, 'predios nao colam uns nos outros nem na calcada de tras e das laterais (' + r.colados + ' colados, ' + r.foraDoBloco + ' fora)');
  ok(r.igual, 'mesma semente gera o mesmo mundo');
  ok(r.novoSemLegado && r.marcaNova && r.novoRecarrega, 'mundo novo leva a marca no save e recarrega igual');
  ok(r.antigoCarrega && r.marcaAntiga && r.antigoEstavel, 'save sem a marca volta ao desenho antigo e continua assim');
  ok(r.depoisNovo && r.florestaSemMarca, 'mundo novo depois de um antigo usa o desenho novo; outros mapas nao levam a marca');
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
