/* Estradas entre vilas e trilhas (js/91): as estradas saem do angulo reto, todas as vilas ficam ligadas, cada ponto de interesse (lago, milharal,
   templo, expedicao, aviao, posto de vigia) tem uma trilha que chega nele e emenda na rede, nada fica no meio do caminho e a cidade nao muda.
   Uso: node tests/teste-estradas-trilhas.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    window.medir = () => {
      const o = {};
      /* 1) quanto das estradas entre vilas (largura 28) NAO e horizontal nem vertical */
      let tot = 0, torto = 0;
      for (const L of roadLines) if (L.w === 28) for (let i = 1; i < L.pts.length; i++) {
        const dx = Math.abs(L.pts[i][0] - L.pts[i - 1][0]), dy = Math.abs(L.pts[i][1] - L.pts[i - 1][1]), d = Math.hypot(dx, dy);
        tot += d; if (Math.min(dx, dy) > d * .08) torto += d;
      }
      o.torto = torto / (tot || 1);
      /* 2) o que se alcanca andando pelo desenho, a partir da primeira vila */
      const w = RM.w, h = RM.h, a = RM.a, seen = new Uint8Array(w * h), q = [];
      const poe = i => { if (!seen[i] && a[i]) { seen[i] = 1; q.push(i); } };
      const perto = (x, y, r, fn) => { for (let cy = Math.max(0, (y - r) >> 2); cy <= Math.min(h - 1, (y + r) >> 2); cy++) for (let cx = Math.max(0, (x - r) >> 2); cx <= Math.min(w - 1, (x + r) >> 2); cx++) if (fn(cy * w + cx)) return true; return false; };
      perto(towns[0].hubx | 0, towns[0].huby | 0, 24, i => { poe(i); return false; });
      while (q.length) { const i = q.pop(), x = i % w; if (x) poe(i - 1); if (x < w - 1) poe(i + 1); if (i >= w) poe(i - w); if (i < w * (h - 1)) poe(i + w); }
      const chega = (x, y, r) => perto(x | 0, y | 0, r, i => seen[i] === 1);
      o.semEstrada = towns.filter(t => !chega(t.hubx, t.huby, 24)).length;
      /* 3) pontos de interesse alcancados */
      const poi = [];
      for (const l of lakes) poi.push(['lago', l.cx, l.cy, l.r * 1.5 + 30]);
      if (FIELD) poi.push(['milharal', FIELD.cx, FIELD.cy, Math.max(FIELD.w, FIELD.h) / 2 + 12]);
      if (LM) poi.push(['marco', LM.cx, LM.cy, Math.max(LM.w, LM.h) / 2 + 12]);
      const t = window.towerInfo && towerInfo(); if (t) poi.push(['torre', t.cx, t.foot + 16, 24]);
      poi.push(['aviao', plane.x, plane.y, 80]);
      o.poi = poi.length; o.faltam = poi.filter(p => !chega(p[1], p[2], p[3])).map(p => p[0]);
      /* 4) nada no meio do caminho: estrada dentro de predio, trilha dentro de predio ou de lago, solido em cima da trilha */
      let pred = 0, lago = 0, cel = 0;
      for (let i = 0; i < a.length; i++) if (a[i]) {
        const x = (i % w) * 4 + 2, y = ((i / w) | 0) * 4 + 2;
        if (a[i] > 1) { cel++; if (lakes.some(l => pointInLake(x, y) && Math.hypot(l.cx - x, l.cy - y) < l.r * 2)) lago++; }
      }
      /* so as estradas entre vilas e as trilhas: rua de vila que encosta em predio de outra vila ja acontecia antes */
      for (const L of roadLines) if (L.w !== 34 && window.roadCurve) { const k = roadCurve(L); for (let i = 0; i < k.n; i += 4) if (blds.some(p => k.x[i] > p.x && k.x[i] < p.x + p.w && k.y[i] > p.y && k.y[i] < p.y + p.h)) pred++; }
      o.pred = pred; o.lago = lago; o.trilha = cel;
      let solido = 0;
      for (let i = 0; i < a.length; i++) if (a[i] === 2 && solidPoint((i % w) * 4 + 2, ((i / w) | 0) * 4 + 2, 2)) solido++;
      o.solido = solido / (cel || 1);
      o.carros = vehicles.length; o.vilas = towns.length;
      o.enviesados = vehicles.filter(v => Math.abs(Math.sin(2 * v.face)) > .3).length;
      return o;
    };
  });
  for (const map of ['forest', 'snow', 'desert']) {
    for (const seed of [12345, 777, 4242, 99]) {
      const r = await pg.evaluate(([map, seed]) => { selectedMap = map; genWorld(seed); return medir(); }, [map, seed]);
      const n = map + ' ' + seed + ': ';
      ok(r.torto >= .4, n + 'estradas entre vilas fora do angulo reto (' + (r.torto * 100).toFixed(0) + '% do comprimento)');
      ok(r.semEstrada === 0, n + 'todas as ' + r.vilas + ' vilas ligadas (' + r.semEstrada + ' sem estrada)');
      ok(r.faltam.length === 0, n + 'todos os ' + r.poi + ' pontos de interesse com caminho' + (r.faltam.length ? ' (faltam ' + r.faltam.join(', ') + ')' : ''));
      ok(r.pred === 0 && r.lago < 10 && r.solido < .005, n + 'caminho livre (predio ' + r.pred + ', lago ' + r.lago + ', solido ' + (r.solido * 100).toFixed(2) + '%)');
      ok(r.carros >= r.vilas * 3.5 && r.enviesados >= 10, n + r.carros + ' carros, ' + r.enviesados + ' acompanhando curvas');
    }
    const d = await pg.evaluate((map) => {
      const orig = Math.random, out = [];
      for (const k of [3, 11]) {
        let st = k * 7919; Math.random = () => { st = (st * 16807) % 2147483647; return st / 2147483647; };
        selectedMap = map; genWorld(777);
        let h = 0; for (let i = 0; i < RM.a.length; i++) h = (Math.imul(h, 31) + RM.a[i]) | 0;
        out.push(h + ' ' + JSON.stringify([roads, vehicles.map(v => [v.x, v.y, v.face]), trees.length]).length);
      }
      Math.random = orig;
      /* terreno sob o veiculo numa trilha: entre o chao e a estrada */
      let t = null; for (let i = 0; i < RM.a.length && !t; i++) if (RM.a[i] === 2) { const x = (i % RM.w) * 4 + 2, y = ((i / RM.w) | 0) * 4 + 2; if (!pointInLake(x, y)) t = terrainFor(x, y); }
      const base = map === 'desert' ? TERR.sand : map === 'snow' ? TERR.snow : TERR.grass, road = map === 'snow' ? TERR.icy : TERR.road;
      return { igual: out[0] === out[1], meio: !!t && t.spd > base.spd && t.spd < road.spd };
    }, map);
    ok(d.igual, map + ': mesma semente, mesmo mundo com outro Math.random');
    ok(d.meio, map + ': na trilha o veiculo anda entre o chao e a estrada');
  }
  const c = await pg.evaluate(() => { selectedMap = 'city'; genWorld(12345); const I = window.estradasInfo ? estradasInfo() : null; return { vazio: !!I && !I.inter.length && !I.trilhas.length, seg: roads.filter(r => r.seg).length }; });
  ok(c.vazio && c.seg === 0, 'cidade sem estrada entre vilas nem trilha');
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
