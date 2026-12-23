/* Cidade, desenho 4 (js/52, frontage): vagas pintadas e carros abandonados na frente das lojas, patio de servico nas industrias.
   O desenho 3 (mundos criados antes) continua identico. Uso: node tests/teste-cidade-acabamento.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    const hash = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h).join('|') + '#' + trees.length + '#' + rocks.length + '#' + decorations.length + '#' + vehicles.length + '#' + cityGardens.length);
    const o = {}, d3 = { 1: 4034582037, 3: 400877488, 8: 1932818595, 22: 1720476652 };   // desenho 3, tirado antes do desenho 4
    o.d3 = true; o.d3semPintura = true;
    const semPlacas = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h).join('|') + '#' + trees.length + '#' + rocks.length + '#' + decorations.filter(d => d.type !== 'billboard' && d.type !== 'pt').length + '#' + vehicles.length + '#' + cityGardens.length);   // sem os outdoors: desde a 1.52.0 (js/81) eles entram depois do mundo pronto, tambem em saves antigos
    for (const sd in d3) { worldSeed = +sd; cityLayoutSet(3); genWorld(+sd); if (semPlacas() !== d3[sd]) o.d3 = false; if (cityPaint.some(q => q.k !== 'largo')) o.d3semPintura = false; }
    const S = { casaBaia: 0, casaPatio: 0, casaPintada: 0, baias: 0, carros: 0, carroPorta: 0, carroPredio: 0, carroRua: 0, carroSobreposto: 0, patios: 0, patioSobre: 0, caixotes: 0, barreiras: 0, semBaias: 0, lojas: 0, portaObstruida: 0, comBase: 0, comBaseErrada: 0, mundos: 0 };
    const hs = [];
    for (const sd of [1, 3, 8, 22]) {
      worldSeed = sd; cityLayoutSet(4); genWorld(sd); hs.push(hash()); S.mundos++;
      const wrecks = decorations.filter(d => d.type === 'wreck');
      S.carros += wrecks.length;
      for (const w of wrecks) {
        for (const q of blds) { const dc = q.doorX + q.door / 2; if (Math.abs(w.x - dc) < 30 && w.y > q.y + q.h - 8 && w.y < q.y + q.h + 120) { S.carroPorta++; break; } }
        if (blds.some(q => w.x > q.x - 4 && w.x < q.x + q.w + 4 && w.y > q.y - 4 && w.y < q.y + q.h + 4)) S.carroPredio++;
        if (onCityRoad(w.x, w.y, 4)) S.carroRua++;
        if (decorations.some(d => d !== w && d.type !== 'pt' && Math.abs(d.x - w.x) < 14 && Math.abs(d.y - w.y) < 10)) S.carroSobreposto++;
      }
      // casa nunca ganha vaga nem patio (so lojas e galpoes); carcaca de carro nao e mais colocada nas vagas
      for (const q of cityPaint) for (const h of blds) if (h.type === 'house') { const dc = h.doorX + h.door / 2; if (dc > q.x && dc < q.x + q.w && q.y >= h.y + h.h - 4 && q.y < h.y + h.h + 60) S.casaPintada++; }
      S.baias += cityPaint.filter(q => q.k === 'bay').length;
      const yards = cityPaint.filter(q => q.k === 'yard'); S.patios += yards.length;
      for (let i = 0; i < yards.length; i++) for (let j = i + 1; j < yards.length; j++) { const a = yards[i], c = yards[j]; if (a.x < c.x + c.w && a.x + a.w > c.x && a.y < c.y + c.h && a.y + a.h > c.y) S.patioSobre++; }
      for (const y of yards) { S.caixotes += decorations.filter(d => d.type === 'crate' && d.x > y.x && d.x < y.x + y.w && d.y > y.y && d.y < y.y + y.h).length; S.barreiras += decorations.filter(d => d.type === 'barrier' && d.x > y.x - 2 && d.x < y.x + y.w + 2 && d.y > y.y && d.y < y.y + y.h).length; }
      for (const bk of cityBlocks) {
        if (bk.zone !== 'com') continue;
        for (const L of bk.lots || []) {
          if (!L.b) continue; S.lojas++;
          const edge = bk.by + bk.bh, base = edge - (L.b.y + L.b.h), rua = Math.max(...bk.lots.filter(l => l.b).map(l => l.b.y + l.b.h)) === L.b.y + L.b.h;
          if (rua) { S.comBase++; if (Math.abs(base - 46) > 1) S.comBaseErrada++; }   // so a fileira da rua (as de tras ficam mais longe da calcada)
          if (L.w >= 70 && !cityPaint.some(q => q.k === 'bay' && q.x >= L.x && q.x <= L.x + L.w && q.y > L.b.y + L.b.h)) S.semBaias++;
        }
      }
      // porta livre: nada solido (pt, wreck, barreira, caixote, lixeira) na faixa da porta ate a calcada
      for (const q of blds) { const dc = q.doorX + q.door / 2; if (decorations.some(d => d.solid && Math.abs(d.x - dc) < 20 && d.y > q.y + q.h - 2 && d.y < q.y + q.h + 40 && d.type !== 'lamp')) S.portaObstruida++; }
    }
    worldSeed = 8; cityLayoutSet(4); genWorld(8); o.igual = hash() === hs[2];
    o.S = S;
    return o;
  });
  console.log(JSON.stringify(r));
  const S = r.S;
  ok(r.d3 && r.d3semPintura, 'desenho 3 (mundos criados antes do 4) continua identico e sem pintura no piso');
  ok(S.casaPintada === 0, 'nenhuma casa ganha vaga nem patio pintado na frente (' + S.casaPintada + ')');
  ok(S.carros === 0, 'sem carcaca de carro nas vagas (' + S.carros + ')');
  ok(S.lojas > 100 && S.comBaseErrada === 0, 'frente das lojas com 46 px ate a calcada (' + S.comBaseErrada + ' fora de ' + S.comBase + ')');
  ok(S.baias > 50 && S.semBaias / S.lojas < .1, 'loja com largura para vagas tem vagas pintadas (' + S.baias + ' faixas, ' + S.semBaias + ' lojas sem)');
  ok(S.patios >= 8 && S.patioSobre === 0 && S.caixotes >= 5 && S.barreiras >= 5, 'patio das industrias: ' + S.patios + ' patios, ' + S.patioSobre + ' sobrepostos, ' + S.caixotes + ' caixotes, ' + S.barreiras + ' barreiras');
  ok(S.portaObstruida === 0, 'nada solido na faixa da porta (' + S.portaObstruida + ')');
  ok(r.igual, 'mesma semente gera o mesmo mundo');
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
