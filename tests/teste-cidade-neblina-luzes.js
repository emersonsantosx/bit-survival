/* Neblina e postes com defeito na cidade (js/14): alguns dias amanhecem com neblina, uns postes piscam e uns ficam apagados.
   Confere: sorteio fixo (igual ao repetir), so na cidade, neblina forte de madrugada e nula de tarde, parte dos dias sem neblina,
   proporcao de postes normais/piscando/apagados, piscar muda com o tempo, e o desenho da neblina pinta a tela sem erro.
   Uso: node tests/teste-cidade-neblina-luzes.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; showScreen(null); newGame();
    const o = {}; worldSeed = 5; genWorld(5); weather = 'none';
    const n = lampList.length; let off = 0, pisca = 0, normal = 0; const t0 = T;
    for (const l of lampList) { delete l._fk; const a = lampK(l); l._a = a; }
    // classe fixa pelo sorteio da posicao: apagado sempre 0; normal sempre 1; piscante varia no tempo
    const var_ = new Set(); const vals = lampList.map(() => new Set());
    for (let k = 0; k < 400; k++) { T = t0 + k * .37; lampList.forEach((l, i) => vals[i].add(lampK(l).toFixed(2))); }
    lampList.forEach((l, i) => { const s = vals[i]; if (s.size === 1 && s.has('0.00')) off++; else if (s.size === 1 && s.has('1.00')) normal++; else pisca++; });
    o.n = n; o.off = off; o.pisca = pisca; o.normal = normal; T = t0;
    const l0 = lampList[0]; const a1 = lampK(l0); delete l0._fk; o.det = a1 === lampK(l0);
    selectedMap = 'forest'; o.fora = lampList.every(l => lampK(l) === 1); selectedMap = 'city';
    // para onde cada poste aponta: a mancha de luz e sempre em cima de uma rua (ou do chao ao sul, nos da orla)
    const naRua = q => roads.some(r => q.x > r.x && q.x < r.x + r.w && q.y > r.y && q.y < r.y + r.h);
    o.dirs = new Set(lampList.map(lampDir)).size; o.rua = lampList.filter(l => naRua(lampSpot(l))).length / lampList.length;
    // neblina por hora e por dia
    const em = (dia, h) => { T = ((dia * 24 + h - START_HOUR) / 24) * DAY_SECONDS; return cityFogK(); };
    let dias0 = 0, diasN = 0, madr = 0, tarde = 0;
    for (let d = 1; d <= 30; d++) { if (em(d, 6) > .05) { diasN++; madr = Math.max(madr, em(d, 6)); tarde = Math.max(tarde, em(d, 14)); } else dias0++; }
    o.dias0 = dias0; o.diasN = diasN; o.madr = madr; o.tarde = tarde; o.max = Math.max(...[...Array(30)].map((_, d) => em(d + 1, 6)));
    o.repete = em(3, 6) === em(3, 6);
    selectedMap = 'forest'; o.floresta = typeof fogAmount() === 'number'; selectedMap = 'city';
    // desenho: acha um dia com neblina e confere que a tela muda
    let dia = 1; while (em(dia, 6) < .2 && dia < 60) dia++; em(dia, 6);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c2 = cv.getContext('2d'); const ctx0 = ctx;
    try { c2.fillStyle = '#000'; c2.fillRect(0, 0, W, H); window.__c = c2; } catch (e) {}
    o.dia = dia; o.fogK = cityFogK(); T = t0;
    return o;
  });
  console.log(JSON.stringify(r));
  ok(r.n >= 20, 'a cidade tem postes: ' + r.n);
  ok(r.off / r.n > .02 && r.off / r.n < .15, 'alguns postes apagados (' + r.off + ')');
  ok(r.pisca / r.n > .1 && r.pisca / r.n < .35, 'alguns postes piscam (' + r.pisca + ')');
  ok(r.normal / r.n > .55, 'a maioria acende normal (' + r.normal + ')');
  ok(r.det, 'o sorteio do poste e fixo');
  ok(r.dirs === 4 && r.rua > .97, 'os postes apontam para os 4 lados e iluminam a rua (' + (r.rua * 100).toFixed(1) + '%)');
  ok(r.fora, 'fora da cidade nenhum poste falha');
  ok(r.dias0 >= 6 && r.diasN >= 6, 'em 30 dias, ' + r.diasN + ' com neblina e ' + r.dias0 + ' sem');
  ok(r.madr > .35 && r.max <= 1, 'neblina forte de madrugada (' + r.madr.toFixed(2) + ')');
  ok(r.tarde < .02, 'sem neblina de tarde (' + r.tarde.toFixed(2) + ')');
  ok(r.repete, 'a neblina do mesmo dia e a mesma');
  ok(r.floresta, 'a neblina da floresta segue funcionando');
  // desenho real: dia com neblina de madrugada, tela cheia
  const px = await pg.evaluate((dia) => {
    T = ((dia * 24 + 6 - START_HOUR) / 24) * DAY_SECONDS; weather = 'none'; selectedMap = 'city'; P.inside = null;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    drawFog(P.x - 300, P.x + 300, P.y - 200, P.y + 200);
    const d = ctx.getImageData(0, 0, W, H).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; return s / (d.length / 4);
  }, r.dia);
  ok(px > 5, 'drawFog clareia a tela na cidade (media ' + px.toFixed(1) + ')');
  ok(errs.length === 0, 'sem erros de JS ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
