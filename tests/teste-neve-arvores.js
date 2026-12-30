/* Arvores de neve na biblia de arte (item 6): sem tracejado regular, sem neve solta, sem emenda reta entre luz e sombra,
   cores da paleta fechada, desenho estavel e sem gastar sorteio.
   Uso: node tests/teste-neve-arvores.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; selectedMap = 'snow';
    const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
    const NEVE = new Set(['#f2f8fc', '#c8dcec', '#d4e0ec', '#a8b8ca']);
    const PALETA = new Set(('#1c1410 #6a4530 #b9855a #e8b890 #8aa878 #4a301b #6a4a2c #9a7448 #c89a5c #2a2e34 #555a68 #6e7882 #b8c0c8 #8e1a14 #de3a2c #2b4a63 #3a82b4 #1e7a48 #e6c840 #f2f8fc ' +
      '#d0d8e0 #091c23 #10303b #33564d #4f7568 #5d332a #794e45 #414f61 #566478 #7e90a6 #a8b8ca #d4e0ec').split(' '));
    const TIPOS = [[2, 0], [2, 1], [2, 2], [4, 0], [4, 1], [4, 2], [5, 0], [5, 1]];
    const o = { sprites: 0, tracejados: 0, colunas: 0, soltas: 0, centro: 0, emenda: 0, pixels: 0, fora: 0, instavel: 0, sorteios: 0, neve: [] };
    const rnd = Math.random; let usados = 0; Math.random = () => { usados++; return rnd(); };
    for (const [k, a] of TIPOS) for (let v = 0; v < 4; v++) {
      const s = treeSprite(k, v, false, a), W = s.cv.width, H = s.cv.height, d = s.cv.getContext('2d').getImageData(0, 0, W, H).data;
      o.sprites++;
      const cor = (i, j) => { if (i < 0 || j < 0 || i >= W || j >= H) return null; const p = (j * W + i) * 4; return d[p + 3] < 255 ? (d[p + 3] ? 'alfa' : null) : hex([d[p], d[p + 1], d[p + 2]]); };
      let neve = 0;
      for (let j = 0; j < H; j++) {
        const runs = [];
        for (let i = 0; i < W; i++) {
          const c = cor(i, j); if (!c) continue;
          o.pixels++; if (!PALETA.has(c)) o.fora++;
          if (!NEVE.has(c)) continue;
          neve++;
          if (runs.length && runs[runs.length - 1][1] === i - 1) runs[runs.length - 1][1] = i; else runs.push([i, i]);
          const baixo = cor(i, j + 1);   // o pixel de baixo de cada coluna de neve precisa apoiar em algo (ou no chao)
          if (!baixo || !NEVE.has(baixo)) { o.colunas++; if (!baixo && j + 1 < s.oy) o.soltas++; }
        }
        // tracejado: 3 tracos curtos seguidos, do mesmo tamanho e no mesmo espacamento
        for (let n = 0; n + 2 < runs.length; n++) {
          const [x, y, z] = [runs[n], runs[n + 1], runs[n + 2]], len = q => q[1] - q[0] + 1;
          if (len(x) >= 2 && len(x) <= 3 && len(x) === len(y) && len(y) === len(z) && y[0] - x[0] === z[0] - y[0]) { o.tracejados++; break; }
        }
      }
      o.neve.push(neve);
      if (k === 2) for (let j = s.oy - s.top; j < s.oy - 14; j++) {   // pinheiros: mudanca de tom exatamente no meio
        const e = cor(s.ox, j), f = cor(s.ox + 1, j);
        if (e && f && !NEVE.has(e) && !NEVE.has(f)) { o.centro++; if (e !== f) o.emenda++; }
      }
      const um = s.cv.toDataURL(); for (const key in TSP) delete TSP[key];
      if (treeSprite(k, v, false, a).cv.toDataURL() !== um) o.instavel++;
    }
    /* arvores alternativas da cidade nevando e o pinheirinho de enfeite do mapa de neve */
    const conta = (cv, chao) => {
      const W = cv.width, H = cv.height, d = cv.getContext('2d').getImageData(0, 0, W, H).data, m = { neve: 0, soltas: 0, fora: 0, pixels: 0 };
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const p = (j * W + i) * 4; if (!d[p + 3]) continue;
        const c = hex([d[p], d[p + 1], d[p + 2]]); m.pixels++; if (!PALETA.has(c)) m.fora++;
        if (NEVE.has(c)) { m.neve++; if (j + 1 < chao && !d[p + W * 4 + 3]) m.soltas++; }
      }
      return m;
    };
    selectedMap = 'city'; o.cidade = { min: 1e9, soltas: 0, semNeve: [] };
    for (const [k, a] of [[0, 1], [1, 1], [1, 2], [8, 1], [8, 2]]) for (let v = 0; v < 4; v++) {
      const s = treeSprite(k, v, true, a), m = conta(s.cv, s.oy);
      o.cidade.min = Math.min(o.cidade.min, m.neve); o.cidade.soltas += m.soltas;
      if (conta(treeSprite(k, v, false, a).cv, s.oy).neve > m.neve / 2) o.cidade.semNeve.push(k + ':' + a);
    }
    selectedMap = 'snow';
    const cv = document.createElement('canvas'); cv.width = cv.height = 48; const q = cv.getContext('2d');
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    o.mini = [0.1, 0.6].map(seed => {
      ctx.fillStyle = '#ff00ff'; ctx.fillRect(0, 0, 48, 48); drawDecoration0({ type: 'pine_sm', x: 24, y: 40, seed });
      q.clearRect(0, 0, 48, 48); q.drawImage(ctx.canvas, 0, 0, 48, 48, 0, 0, 48, 48);
      const im = q.getImageData(0, 0, 48, 48), d = im.data;   // magenta (puro ou sob a sombra) = fundo, vira transparente
      for (let p = 0; p < d.length; p += 4) if (d[p + 1] < 16 && d[p] > 90 && d[p + 2] > 90) d[p + 3] = 0;
      q.putImageData(im, 0, 0); return conta(cv, 40 - 2);
    });
    ctx.restore();
    Math.random = rnd; o.sorteios = usados;
    return o;
  });
  const pct = (a, t) => t ? Math.round(a / t * 1000) / 10 : 0;
  ok(r.tracejados === 0, 'sem tracejado regular na neve (' + r.tracejados + ' linhas em ' + r.sprites + ' sprites)');
  ok(pct(r.soltas, r.colunas) === 0, 'nenhuma neve solta no ar (' + pct(r.soltas, r.colunas) + '%, ' + r.soltas + ' de ' + r.colunas + ')');
  ok(pct(r.emenda, r.centro) <= 45, 'pinheiros sem emenda reta no meio (' + pct(r.emenda, r.centro) + '% das linhas, maximo 45%)');
  ok(pct(r.fora, r.pixels) === 0, 'so cores da paleta fechada (' + pct(r.fora, r.pixels) + '% fora)');
  ok(Math.min(...r.neve) >= 12, 'toda arvore de neve continua com neve (minimo ' + Math.min(...r.neve) + ' px)');
  ok(!r.instavel && !r.sorteios, 'desenho estavel e sem gastar sorteio (' + r.instavel + ', ' + r.sorteios + ')');
  ok(r.cidade.min >= 12 && !r.cidade.semNeve.length, 'arvores alternativas da cidade ganham neve (minimo ' + r.cidade.min + ' px)');
  ok(r.cidade.soltas === 0, 'neve das arvores alternativas apoiada (' + r.cidade.soltas + ' soltas)');
  ok(r.mini.every(m => m.neve >= 12 && m.soltas === 0 && m.fora === 0), 'pinheirinho da neve com neve apoiada e paleta fechada (' + r.mini.map(m => m.neve + ' px de neve, ' + m.soltas + ' soltas, ' + m.fora + ' fora').join('; ') + ')');
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
