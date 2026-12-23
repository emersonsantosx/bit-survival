/* Estatuas das pracas (js/66 e js/62): material de verdade (bronze, pedra, marmore, pedra-sabao) em vez de cores vivas, bustos com livro,
   gatos e pecas danificadas em largos de concreto da calcada (so a partir do desenho 6 da cidade; mundos antigos nao mudam), sem tapar banco, arvore ou outra peca.
   Uso: node tests/teste-estatuas.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; showScreen(null);
    const o = {};
    const media = cv => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0, r = 0, g = 0, bl = 0, sat = 0, br = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 120) { n++; r += d[i]; g += d[i + 1]; bl += d[i + 2]; sat += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]); br += (d[i] + d[i + 1] + d[i + 2]) / 3; }
      return { n, r: r / n, g: g / n, b: bl / n, sat: sat / n, br: br / n }; };
    o.pequenas = []; for (let v = 0; v < ESTATUA_N; v++) { const s = estatuaSprite(v); o.pequenas.push({ w: s.width, h: s.height, m: media(s), igual: estatuaSprite(v) === s }); }
    o.grandes = []; for (let v = 0; v < 4; v++) { const s = santoSprite(v); o.grandes.push(media(s)); }
    // desenho 5 nao tem estatua pequena; desenho 6 tem, dentro da praca, sem encostar em outra peca
    const conta = () => decorations.filter(d => d.type === 'estatua').length;
    worldSeed = 8; cityLayoutSet(5); genWorld(8); o.n5 = conta(); const h5 = trees.length + ':' + decorations.length;
    cityLayoutSet(5); genWorld(8); o.igual5 = (trees.length + ':' + decorations.length) === h5;
    o.mundos = [];
    for (const sd of [1, 3, 8, 22]) {
      worldSeed = sd; cityLayoutSet(6); genWorld(sd);
      rebuildSolidGrid(); const es = decorations.filter(d => d.type === 'estatua'), m = { n: es.length, fora: 0, perto: 0, arvore: 0, vs: [...new Set(es.map(d => d.v))].length, solido: 0 };
      for (const d of es) {
        const pl = cityPlazas.find(p => d.x > p.x && d.x < p.x + p.w && d.y > p.y && d.y < p.y + p.h); if (pl || !cityPaint.some(q => q.k === 'largo' && d.x > q.x && d.x < q.x + q.w && d.y > q.y && d.y < q.y + q.h) || roads.some(q => d.x > q.x && d.x < q.x + q.w && d.y > q.y && d.y < q.y + q.h)) m.fora++;
        if (decorations.some(q => q !== d && Math.hypot(q.x - d.x, q.y - d.y) < 22 && (q.type === 'bench' || q.type === 'estatua' || q.type === 'santo' || q.type === 'gazebo'))) m.perto++;
        if (trees.some(t => Math.hypot(t.x - d.x, t.y - d.y) < 22)) m.arvore++;
        if (solidPoint(d.x, d.y - 4, 6)) m.solido++;
      }
      m.plazas = cityPlazas.length;
      const santos = decorations.filter(q => q.type === 'santo');
      m.santos = santos.length; m.santosVs = [...new Set(santos.map(d => d.v))].length;
      m.minDist = 1e9; for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) m.minDist = Math.min(m.minDist, Math.hypot(es[i].x - es[j].x, es[i].y - es[j].y));
      const porTipo = {}; for (const d of es) porTipo[d.v] = (porTipo[d.v] || 0) + 1; m.maxTipo = Math.max(0, ...Object.values(porTipo));
      const t = decorations.filter(q => q.type === 'billboard'); m.totens = t.length;
      m.longe = t.filter(q => !blds.some(bl => shopSignWord(bl) === q.ad && Math.abs(q.x - (bl.x + bl.w / 2)) <= bl.w / 2 + 16 && Math.abs(q.y - (bl.y + bl.h)) <= 14)).length;
      const porMarca = {}; for (const q of t) porMarca[q.ad] = (porMarca[q.ad] || 0) + 1; m.porMarca = porMarca;
      m.minMesmaMarca = 1e9; for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) if (t[i].ad === t[j].ad) m.minMesmaMarca = Math.min(m.minMesmaMarca, Math.hypot(t[i].x - t[j].x, t[i].y - t[j].y));
      m.tnaRua = t.filter(q => roads.some(r => q.x + 12 > r.x && q.x - 12 < r.x + r.w && q.y > r.y && q.y < r.y + r.h)).length; m.hash = es.map(d => d.x + ',' + d.y + ',' + d.v).join('|'); o.mundos.push(m);
    }
    worldSeed = 8; cityLayoutSet(6); genWorld(8); const e1 = decorations.filter(d => d.type === 'estatua').map(d => d.x + ',' + d.y + ',' + d.v).join('|');
    genWorld(8); o.det = e1 === decorations.filter(d => d.type === 'estatua').map(d => d.x + ',' + d.y + ',' + d.v).join('|') && e1.length > 0;
    // desenha cada estatua pequena e cada imagem grande sem erro
    let erro = ''; try {       for (const d of decorations.filter(q => q.type === 'estatua').slice(0, 8)) plazaDeco(d); for (let v = 0; v < 4; v++) plazaDeco({ type: 'santo', x: 50, y: 60, v }); } catch (e) { erro = String(e); }
    o.erro = erro; o.layout = CITY_LAYOUT; return o;
  });
  console.log(JSON.stringify(r).slice(0, 600));
  ok(r.pequenas.length === 8 && r.pequenas.every(s => s.w === 28 && s.h === 46 && s.m.n > 150 && s.igual), '8 estatuas pequenas desenhadas (28x46) e guardadas em cache');
  const bronze = s => { const m = s.m || s; return m.r > m.b + 7 && m.r < 150; };
  ok(bronze(r.pequenas[0]) && bronze(r.pequenas[1]) && bronze(r.pequenas[3]), 'busto com livro, busto com pergaminho e gato de bronze tem tom de bronze');
  ok(r.pequenas[2].m.sat < 22 && r.pequenas[2].m.br > 150, 'busto de marmore e cinza claro (' + r.pequenas[2].m.br.toFixed(0) + ')');
  ok(r.pequenas.slice(5).every(s => s.m.sat < 30), 'as tres danificadas sao de pedra cinza com musgo, sem cor viva');
  ok(bronze(r.grandes[1]) && bronze(r.grandes[3]), 'crucifixo e anjo grande agora sao de bronze');
  ok(r.grandes[0].sat < 30 && r.grandes[2].sat < 25 && r.grandes[2].br > 150, 'Jesus em pedra-sabao e Nossa Senhora em marmore, sem manto vermelho ou azul');
  ok(r.n5 === 0 && r.igual5, 'desenho 5 nao ganha estatuas e continua igual');
  ok(r.mundos.every(m => m.n >= 8), 'desenho 6: estatuas em largos pela cidade, sem encher a cidade (' + r.mundos.map(m => m.n + '/' + m.plazas).join(', ') + ')');
  ok(r.mundos.every(m => m.fora === 0 && m.perto === 0 && m.arvore === 0), 'estatuas fora das pracas, em largo de concreto, longe da rua, de banco, outra estatua e arvore');
  ok(r.mundos.every(m => m.solido === m.n), 'cada estatua e solida (o jogador nao atravessa)');
  ok(r.mundos.every(m => m.vs >= 4), 'ha variedade (pelo menos 4 tipos por cidade: ' + r.mundos.map(m => m.vs).join(', ') + ')');
  ok(r.mundos.every(m => m.totens >= 8 && m.longe === 0 && m.tnaRua === 0), 'placas sempre ao lado do comercio com o mesmo nome e fora da rua (' + r.mundos.map(m => m.totens + '/' + m.longe).join(', ') + ')');
  ok(r.mundos.every(m => m.n <= 10 && m.minDist >= 600 && m.maxTipo <= 2), 'teto de 10 estatuas pequenas, 600px entre elas e no maximo 2 do mesmo tipo (' + r.mundos.map(m => m.n + '/' + Math.round(m.minDist) + '/' + m.maxTipo).join(', ') + ')');
  ok(r.mundos.every(m => m.santos <= 3 && m.santosVs === m.santos), 'teto de 3 estatuas grandes, tipos diferentes (' + r.mundos.map(m => m.santos).join(', ') + ')');
  const TETO = { HOTEL: 2, PIZZA: 2, CAFE: 2, FARMA: 2, BANCO: 1, POSTO: 1 };
  ok(r.mundos.every(m => m.totens <= 10 && Object.entries(m.porMarca).every(([k, v]) => v <= TETO[k]) && m.minMesmaMarca >= 500), 'teto de 10 placas, teto por marca e 500px entre iguais (' + r.mundos.map(m => m.totens + '/' + Math.round(m.minMesmaMarca)).join(', ') + ')');
  ok(r.det, 'o sorteio e o mesmo ao gerar de novo (anfitriao e convidado iguais)');
  ok(r.layout >= 6 && !r.erro, 'desenho 6 ou mais novo e o atual e tudo desenha sem erro ' + r.erro);
  ok(errs.length === 0, 'sem erros de JS (' + errs.join(' | ') + ')');
  await b.close(); console.log(bad ? '\n' + bad + ' falha(s)' : '\nTodos os testes passaram'); process.exit(bad ? 1 : 0);
})();
