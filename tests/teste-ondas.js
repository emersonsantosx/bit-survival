/* Densidade em ondas nos mapas naturais (js/88): matas, clareiras, campos de pedra e canteiros SEM mudar o sorteio da semente (mesma ordem e mesma
   quantidade de sorteios, mesmos itens, bichos e predios) e sem por nada em cima de predio, estrada, lago, item ou outro solido. A cidade fica igual.
   Compara o mesmo mundo com as ondas desligadas e ligadas. Uso: node tests/teste-ondas.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 875, height: 403 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const orig = window.setRng; let log = null;
    setRng = function (s) { orig(s); if (s == null || !log) return; const r = _rng; _rng = () => { const v = r(); log.n++; log.h = (Math.imul(log.h, 31) + Math.floor(v * 1e9)) | 0; return v; }; };
    const passo = window.ondasNaturais;
    window.gerar = (map, seed, liga) => {
      window.ondasNaturais = liga ? passo : null;
      selectedMap = map; log = { n: 0, h: 0 }; genWorld(seed);
      const sorteios = log.n + ':' + log.h; log = null; window.ondasNaturais = passo;
      return sorteios;
    };
    /* quanto a quantidade varia de um pedaco de 500 px para outro (desvio / media): espalhado por igual = baixo */
    window.variacao = lista => {
      const C = 500, n = Math.floor(WW / C), v = [];
      const cont = new Map(); for (const o of lista) { const k = Math.floor(o.x / C) + ',' + Math.floor(o.y / C); cont.set(k, (cont.get(k) || 0) + 1); }
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        let area = 0; for (const q of blds) area += Math.max(0, Math.min(q.x + q.w, (i + 1) * C) - Math.max(q.x, i * C)) * Math.max(0, Math.min(q.y + q.h, (j + 1) * C) - Math.max(q.y, j * C));
        if (area > .08 * C * C || lakes.some(l => Math.hypot(l.cx - (i + .5) * C, l.cy - (j + .5) * C) < l.r + 200)) continue;   // vila e lago ja variam por conta propria
        v.push(cont.get(i + ',' + j) || 0);
      }
      const m = v.reduce((a, x) => a + x, 0) / v.length;
      return Math.sqrt(v.reduce((a, x) => a + (x - m) * (x - m), 0) / v.length) / m;
    };
  });
  for (const map of ['forest', 'snow', 'desert']) {
    const r = await pg.evaluate((map) => {
      const o = { sorteios: true, mundo: true, total: true, moveu: 0, ruim: [], repetido: 0, igual2: true, v: { arv: [0, 0], ped: [0, 0], flor: [0, 0] } };
      const fixo = () => JSON.stringify([items, animals.filter(a => !/bear/.test(a.k)).map(a => [a.k, a.x, a.y]), animals.length, blds.map(q => [q.x, q.y, q.w, q.h]), roads.map(q => [q.x, q.y, q.w, q.h]), lakes.map(l => [l.cx, l.cy, l.r]), vehicles.map(q => [q.x, q.y])]);
      const chaves = () => new Set([...trees, ...rocks, ...decorations].map(q => q.x + ',' + q.y));
      const flores = () => decorations.filter(d => /^flower/.test(d.type));
      for (const seed of [12345, 777, 4242, 99]) {
        const s0 = gerar(map, seed, false), f0 = fixo(), ant = chaves(), n0 = [trees.length, rocks.length, decorations.length];
        const v0 = [variacao(trees), variacao(rocks), variacao(flores())];
        const s1 = gerar(map, seed, true), f1 = fixo(), n1 = [trees.length, rocks.length, decorations.length];
        if (s0 !== s1) o.sorteios = false;
        if (f0 !== f1) o.mundo = false;
        if (n0.some((n, i) => Math.abs(n - n1[i]) > n * .02 + 3)) o.total = false;   // so muda o que a plantacao, o marco e o posto limpam
        const v1 = [variacao(trees), variacao(rocks), variacao(flores())];
        ['arv', 'ped', 'flor'].forEach((k, i) => { o.v[k][0] += v0[i] / 4; o.v[k][1] += v1[i] / 4; });
        /* o que mudou de lugar tem de estar num lugar valido */
        for (const [lista, lago, solido] of [[trees, 25, 1], [rocks, 30, 1], [decorations, 10, 0]]) for (const q of lista) {
          if (ant.has(q.x + ',' + q.y)) continue;
          o.moveu++;
          const em = blds.some(p => q.x > p.x - 14 && q.x < p.x + p.w + 14 && q.y > p.y - 14 && q.y < p.y + p.h + 14) ? 'predio'
            : onCityRoad(q.x, q.y, 6) ? 'estrada' : lakes.some(l => Math.hypot(l.cx - q.x, l.cy - q.y) < l.r + lago) ? 'lago'
              : items.some(p => Math.abs(p.x - q.x) < 14 && Math.abs(p.y - q.y) < 14) ? 'item'
                : solido && [...trees, ...rocks].some(p => p !== q && Math.abs(p.x - q.x) < 16 && Math.abs(p.y - q.y) < 16) ? 'encavalado' : '';
          if (em && o.ruim.length < 5) o.ruim.push(seed + ' ' + em + ' ' + q.x + ',' + q.y);
        }
        const todas = [...trees, ...rocks].map(q => q.x + ',' + q.y); o.repetido += todas.length - new Set(todas).size;
        const um = JSON.stringify([trees, rocks, decorations]); gerar(map, seed, true); if (um !== JSON.stringify([trees, rocks, decorations])) o.igual2 = false;
      }
      return o;
    }, map);
    const f = a => a.map(x => x.toFixed(2)).join(' -> ');
    ok(r.sorteios, map + ': mesma ordem e quantidade de sorteios com e sem as ondas');
    ok(r.mundo, map + ': itens, bichos, predios, estradas, lagos e veiculos iguais');
    ok(r.total, map + ': mesma quantidade de arvores, pedras e enfeites');
    ok(r.v.arv[1] > r.v.arv[0] * 1.08, map + ': arvores em mata e clareira (variacao ' + f(r.v.arv) + ')');
    ok(r.v.ped[1] > r.v.ped[0] * 1.12, map + ': pedras em campos (variacao ' + f(r.v.ped) + ')');
    if (map === 'forest') ok(r.v.flor[1] > r.v.flor[0] * 1.3, map + ': flores em canteiros (variacao ' + f(r.v.flor) + ')');
    ok(r.moveu > 1000 && !r.ruim.length, map + ': o que mudou de lugar (' + r.moveu + ') nao caiu em predio, estrada, lago, item ou outro solido ' + r.ruim.join('; '));
    ok(!r.repetido, map + ': nenhuma arvore ou pedra com o mesmo ponto de outra (o save usa o ponto)');
    ok(r.igual2, map + ': mesma semente gera o mesmo mundo');
  }
  const cid = await pg.evaluate(() => [12345, 99].every(s => {
    const tira = () => JSON.stringify([trees, rocks, decorations]);
    gerar('city', s, false); const a = tira(); gerar('city', s, true); return a === tira();
  }));
  ok(cid, 'cidade: igual ao que era');
  ok(!errs.length, 'sem erros na pagina ' + errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
