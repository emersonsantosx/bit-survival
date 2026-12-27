/* Cidade com bairros (desenho 13, js/89): centro, faixa mista, residencial, casas na borda, industria de um lado, base isolada e orla.
   A passagem e suave e a quantidade dos predios especiais nao muda. O desenho 12 (mundos ja criados) continua identico.
   Uso: node tests/teste-bairros.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
const D12 = [1096055420, 2316699332, 4163126482, 444229341];   // digitais do desenho 12, tiradas da main antes dos bairros (sementes 1, 3, 8 e 22)
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; showScreen(null);
    const h = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; } return x; };
    const hash = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h).join('|') + '#' + trees.length + '#' + cityGardens.length);
    const ESP = { church: 'church', police: 'police', school: 'school', market: 'market', hospital: 'hospital', firehouse: 'firehouse', library: 'library' };
    const contar = () => { const c = {}; for (const q of blds) if (ESP[q.type]) c[q.type] = (c[q.type] || 0) + 1; return Object.keys(ESP).map(k => k + ':' + (c[k] || 0)).join(' '); };
    const dentro = (q, k) => blds.filter(x => x.x + x.w / 2 > k.bx && x.x + x.w / 2 < k.bx + k.bw && x.y + x.h / 2 > k.by && x.y + x.h / 2 < k.by + k.bh);
    const S = { pares: 0, mesmoBairro: 0, paresZ: 0, mesmaZona: 0, paresU: 0, mesmaU: 0, quadraSemPredio: 0, especialFora: 0, especiaisDiferentes: [],
      baseSolta: 0, baseTam: [], industriaUmLado: [], orlaFora: 0, casa: {}, esc: {}, tot: {}, mundos: 0 };
    const velho = [];
    for (const sd of [1, 3, 8, 22]) {
      worldSeed = sd; cityLayoutSet(12); genWorld(sd); velho.push(hash()); const esp12 = contar();
      worldSeed = sd; cityLayoutSet(CITY_LAYOUT); genWorld(sd); S.mundos++;
      const semEscola = t => t.replace(/school:\d+ /, '');
      if (semEscola(contar()) !== semEscola(esp12)) S.especiaisDiferentes.push(sd + ' [' + esp12 + '] [' + contar() + ']');
      const B = cityBlocks, at = {}; for (const q of B) at[q.i + ',' + q.j] = q;
      const urb = z => z === 'res' || z === 'com' || z === 'ind' || z === 'mil';
      for (const q of B) for (const o of [at[(q.i + 1) + ',' + q.j], at[q.i + ',' + (q.j + 1)]]) {
        if (!o) continue;
        S.pares++; if (q.bairro && q.bairro === o.bairro) S.mesmoBairro++;
        S.paresZ++; if (q.zone === o.zone) S.mesmaZona++;
        if (urb(q.zone) && urb(o.zone)) { S.paresU++; if (q.zone === o.zone) S.mesmaU++; }
      }
      for (const q of B) {
        const L = dentro(blds, q), k = q.bairro || '?';
        if (!L.length && !['park', 'empty', 'crash'].includes(q.zone)) S.quadraSemPredio++;
        for (const x of L) { S.tot[k] = (S.tot[k] || 0) + 1; if (x.type === 'house') S.casa[k] = (S.casa[k] || 0) + 1; if (x.type === 'office') S.esc[k] = (S.esc[k] || 0) + 1;
          if (ESP[x.type] && window.bairroAceita && !bairroAceita(q, x.type)) S.especialFora++; }
      }
      const base = B.filter(q => q.bairro === 'militar'); S.baseTam.push(base.length);
      if (base.length) {   // a base e um bloco so: todo quarteirao dela alcanca os outros andando pelos vizinhos
        const visto = new Set([base[0]]), fila = [base[0]];
        while (fila.length) { const a = fila.pop(); for (const c of base) if (!visto.has(c) && Math.max(Math.abs(a.i - c.i), Math.abs(a.j - c.j)) === 1) { visto.add(c); fila.push(c); } }
        S.baseSolta += base.length - visto.size;
      }
      const ind = B.filter(q => q.bairro === 'industrial'), nx = Math.max(...B.map(q => q.i)) + 1, ny = Math.max(...B.map(q => q.j)) + 1;
      const oeste = ind.filter(q => q.i < nx / 2).length; S.industriaUmLado.push(ind.length ? Math.max(oeste, ind.length - oeste) / ind.length : 0);
      S.orlaFora += B.filter(q => q.bairro === 'orla' && q.j < ny - 2).length + B.filter(q => q.j === ny - 1 && q.bairro !== 'orla' && q.zone !== 'crash').length;
    }
    S.escolas = [1, 3, 8, 22, 41].map(sd => { worldSeed = sd; cityLayoutSet(CITY_LAYOUT); genWorld(sd); return blds.filter(q => q.type === 'school').length; });
    worldSeed = 8; cityLayoutSet(CITY_LAYOUT); genWorld(8); const a = hash(); genWorld(8);
    S.igual = a === hash();
    newGame(); saveGame(); S.marca = JSON.parse(localStorage.getItem(slotKey(1))).cl;
    S.desenho = CITY_LAYOUT;
    return { S, velho };
  });
  const S = r.S, pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const parte = (o, k) => pct(o[k] || 0, S.tot[k] || 0);
  console.log(JSON.stringify(r));
  ok(pct(S.mesmoBairro, S.pares) >= 65, 'quarteiroes vizinhos no mesmo bairro: ' + pct(S.mesmoBairro, S.pares) + '% (minimo 65)');
  ok(pct(S.mesmaU, S.paresU) >= 75, 'vizinhos construidos com a mesma zona: ' + pct(S.mesmaU, S.paresU) + '% (minimo 75)');
  ok(pct(S.mesmaZona, S.paresZ) >= 55, 'vizinhos com a mesma zona, contando pracas e terrenos: ' + pct(S.mesmaZona, S.paresZ) + '% (minimo 55)');
  ok(parte(S.casa, 'casas') >= 60 && parte(S.casa, 'casas') > parte(S.casa, 'residencial') && parte(S.casa, 'residencial') > parte(S.casa, 'centro') && parte(S.casa, 'centro') <= 5,
    'casas aumentam do centro para a borda: centro ' + parte(S.casa, 'centro') + '%, misto ' + parte(S.casa, 'misto') + '%, residencial ' + parte(S.casa, 'residencial') + '%, casas ' + parte(S.casa, 'casas') + '%');
  ok(parte(S.esc, 'centro') >= 20 && parte(S.esc, 'centro') > parte(S.esc, 'misto') && parte(S.esc, 'casas') === 0,
    'escritorios no centro: ' + parte(S.esc, 'centro') + '%, misto ' + parte(S.esc, 'misto') + '%, casas ' + parte(S.esc, 'casas') + '%');
  ok(S.baseTam.every(n => n >= 5) && S.baseSolta === 0, 'base militar num bloco so (' + S.baseTam.join(',') + ' quarteiroes, ' + S.baseSolta + ' soltos)');
  ok(S.industriaUmLado.every(v => v >= .9), 'industria de um lado so da cidade (' + S.industriaUmLado.map(v => Math.round(v * 100) + '%').join(' ') + ')');
  ok(S.tot.orla > 0 && S.orlaFora === 0, 'orla na fileira junto ao mar (' + S.orlaFora + ' fora do lugar)');
  ok(!S.especiaisDiferentes.length, 'mesma quantidade de igreja, delegacia, mercado, hospital, bombeiros e biblioteca do desenho 12 ' + S.especiaisDiferentes.join(' | '));
  ok(S.escolas.every(n => n === 6), 'toda cidade tem 6 escolas, mesmo sem quadras largas (semente 41): ' + S.escolas.join(','));
  ok(S.tot.centro > 0 && S.especialFora === 0, 'predio especial so em bairro que faz sentido (' + S.especialFora + ' fora)');
  ok(S.quadraSemPredio === 0, 'nenhuma quadra de predio ficou vazia (' + S.quadraSemPredio + ')');
  ok(JSON.stringify(r.velho) === JSON.stringify(D12), 'desenho 12 (mundos ja criados) continua identico: ' + JSON.stringify(r.velho));
  ok(S.desenho >= 13 && S.marca === S.desenho && S.igual, 'mundo novo salva o desenho ' + S.marca + ' e a mesma semente gera a mesma cidade');
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
