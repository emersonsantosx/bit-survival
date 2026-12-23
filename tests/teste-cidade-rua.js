/* Rua de cidade abandonada (js/68, desenho 7): asfalto gasto, mato, lixo, filas de carros parados e acidentes.
   Confere: so o desenho 7 muda (o resto do mundo nasce igual ao 6), o desgaste fica so na rua e na calcada, sai igual nas emendas dos blocos do cache,
   as cenas de carros nao fecham a rua, ficam longe de cruzamento e de poste, e o sorteio e o mesmo ao gerar de novo.
   Uso: node tests/teste-cidade-rua.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; showScreen(null);
    const o = { mundos: [] };
    const sig = () => trees.length + ':' + decorations.length + ':' + blds.length + ':' + roads.length + ':' + rocks.length + ':' + lakes.length;   // itens ficam de fora: o sorteio deles se afasta dos carros, entao poucos mudam
    const veh = (jam) => vehicles.filter(v => !!v.cena === jam).map(v => v.x + ',' + v.y + ',' + v.face.toFixed(3) + ',' + v.col).join('|');
    // pinta um pedaco de rua no canvas, no tamanho de um bloco do cache, e devolve os pixels
    const pinta = (x0, y0, w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.translate(-x0, -y0);
      drawCityRoads(x0, y0, x0 + w, y0 + h, (x, y, ww, hh, col) => { c.fillStyle = col; c.fillRect(x, y, ww, hh); }); return c.getImageData(0, 0, w, h).data; };
    const rua = roads.filter(q => !q.vert && q.w > 700)[2];   // sera recalculado por mundo abaixo
    for (const sd of [1, 3, 8, 22]) {
      worldSeed = sd; cityLayoutSet(6); genWorld(sd); const s6 = sig(), it6 = items.length, v6 = veh(false), n6 = vehicles.length, sc6 = cityScenes.length;
      const rr = roads.filter(q => !q.vert && q.w > 700)[2], X0 = Math.round(rr.x + 200), Y0 = Math.round(rr.y - 16), W = 512, Hh = Math.round(rr.h + 32);
      const a6 = pinta(X0, Y0, W, Hh);
      cityLayoutSet(7); genWorld(sd); const s7 = sig(), v7 = veh(false);
      const a7 = pinta(X0, Y0, W, Hh); let dif = 0, fora = 0, verde = 0, trinca = 0;
      for (let i = 0; i < a6.length; i += 4) if (a6[i] !== a7[i] || a6[i + 1] !== a7[i + 1] || a6[i + 2] !== a7[i + 2]) {
        dif++; const px = (i / 4) % W + X0, py = Math.floor(i / 4 / W) + Y0;
        if (!roads.some(q => px >= q.x - 9 && px < q.x + q.w + 9 && py >= q.y - 9 && py < q.y + q.h + 9)) fora++;
        if (a7[i + 1] > a7[i] + 20 && a7[i + 1] > a7[i + 2] + 20) verde++;
        if (a7[i] === 38 && a7[i + 1] === 38 && a7[i + 2] === 43) trinca++;
      }
      // emenda: o mesmo trecho pintado em dois blocos diferentes tem de sair igual nos pixels em comum
      const bA = pinta(X0, Y0, 300, Hh), bB = pinta(X0 + 200, Y0, 300, Hh); let emenda = 0;
      for (let y = 0; y < Hh; y++) for (let x = 200; x < 300; x++) { const i1 = (y * 300 + x) * 4, i2 = (y * 300 + x - 200) * 4; if (bA[i1] !== bB[i2] || bA[i1 + 1] !== bB[i2 + 1] || bA[i1 + 2] !== bB[i2 + 2]) emenda++; }
      const sc = cityScenes.slice(), jam = vehicles.filter(v => v.cena), m = { sc6, n: sc.length, fila: sc.filter(q => q.tipo === 'fila').length, acid: sc.filter(q => q.tipo === 'acidente').length,
        igualMundo: s6 === s7 && v6 === v7, itens: Math.abs(items.length - it6) <= Math.max(10, it6 * .03), ids: new Set(vehicles.map(v => v.id)).size === vehicles.length, dif, fora, verde, trinca, emenda, jam: jam.length, bad: 0, cruz: 0, poste: 0, livre: 0, sobre: 0 };
      for (const v of jam) {
        const q = roads.find(q2 => v.x >= q2.x + 14 && v.x <= q2.x + q2.w - 14 && v.y >= q2.y + 14 && v.y <= q2.y + q2.h - 14); if (!q) m.bad++;
        if (cityInter.some(i => v.x > i.x - 40 && v.x < i.x + i.w + 40 && v.y > i.y - 40 && v.y < i.y + i.h + 40)) m.cruz++;
        if (decorations.some(d => d.type === 'lamp' && Math.hypot(d.x - v.x, d.y - v.y) < 14)) m.poste++;
      }
      // a pista do outro lado fica livre: nenhum carro de cena na metade oposta de cada cena
      for (const c of sc) { const vs = jam.filter(v => v.x > c.x - 4 && v.x < c.x + c.w + 4 && v.y > c.y - 4 && v.y < c.y + c.h + 4); const q = roads.find(q2 => c.cx >= q2.x && c.cx <= q2.x + q2.w && c.cy >= q2.y && c.cy <= q2.y + q2.h);
        if (!q) { m.livre++; continue; } const mid = q.vert ? q.x + q.w / 2 : q.y + q.h / 2; const lado = vs.map(v => (q.vert ? v.x : v.y) < mid);
        if (vs.length < 3 || !lado.every(l => l === lado[0])) m.livre++; }
      for (const v of jam) for (const w of vehicles) if (w !== v && !w.cena && Math.hypot(v.x - w.x, v.y - w.y) < 40) m.sobre++;
      cityLayoutSet(7); genWorld(sd); m.det = cityScenes.length === m.n && veh(true) === jam.map(v => v.x + ',' + v.y + ',' + v.face.toFixed(3) + ',' + v.col).join('|');
      m.s6 = s6; m.s7 = s7; m.vi = v6 === v7; o.mundos.push(m);
    }
    // desenha tudo (render completo) sem erro
    let erro = ''; try { worldSeed = 8; cityLayoutSet(7); newGame(); state = 'play'; const sc = cityScenes[0]; P.x = sc.cx; P.y = sc.cy + 40; P.dead = false; state = 'play'; update(.02); render(); } catch (e) { erro = String(e); }
    o.erro = erro;
    const t0 = performance.now(); for (let i = 0; i < 20; i++) pinta(1000, 1000, 512, 300); o.ms = (performance.now() - t0) / 20; o.layout = CITY_LAYOUT;
    return o;
  });
  console.log(JSON.stringify(r.mundos.map(m => ({ s6: m.s6, s7: m.s7, vi: m.vi, n: m.n, fila: m.fila, acid: m.acid, dif: m.dif, verde: m.verde, trinca: m.trinca }))));
  ok(r.mundos.every(m => m.sc6 === 0), 'desenho 6 nao tem cenas de rua');
  ok(r.mundos.every(m => m.igualMundo), 'o resto do mundo (arvores, enfeites, predios, pedras, lagos e carros comuns) nasce igual ao do desenho 6');
  ok(r.mundos.every(m => m.itens), 'a quantidade de itens quase nao muda (so alguns pontos perto dos carros novos saem)');
  ok(r.mundos.every(m => m.dif > 600), 'o desenho 7 pinta desgaste na rua (' + r.mundos.map(m => m.dif).join(', ') + ' pixels)');
  ok(r.mundos.every(m => m.fora === 0), 'o desgaste fica so na rua e na calcada ao lado');
  ok(r.mundos.every(m => m.verde > 15 && m.trinca > 40), 'tem mato e rachadura (' + r.mundos.map(m => m.verde + '/' + m.trinca).join(', ') + ')');
  ok(r.mundos.every(m => m.emenda === 0), 'nas emendas dos blocos do cache a rua sai igual');
  ok(r.mundos.every(m => m.n >= 8 && m.n <= 24 && m.fila >= 4 && m.acid >= 1), 'cada cidade tem filas e acidentes (' + r.mundos.map(m => m.fila + '+' + m.acid).join(', ') + ')');
  ok(r.mundos.every(m => m.jam >= m.n * 3), 'cada cena tem de 3 a 5 carros');
  ok(r.mundos.every(m => m.bad === 0 && m.cruz === 0 && m.poste === 0), 'carros das cenas ficam dentro da rua, longe de cruzamento e de poste');
  ok(r.mundos.every(m => m.livre === 0), 'cada cena fica numa pista so (a outra pista fica livre)');
  ok(r.mundos.every(m => m.sobre === 0 && m.ids), 'nenhum carro de cena em cima de outro e os ids dos veiculos sao unicos');
  ok(r.mundos.every(m => m.det), 'o sorteio das cenas e o mesmo ao gerar de novo');
  ok(r.ms < 40, 'pintar um bloco de rua custa pouco (' + r.ms.toFixed(1) + ' ms, uma vez por bloco gracas ao cache)');
  ok(r.layout >= 7 && !r.erro, 'cenas de rua continuam do desenho 7 em diante e o render com cena na tela roda sem erro ' + r.erro);
  ok(errs.length === 0, 'sem erros de JS (' + errs.join(' | ') + ')');
  await b.close(); console.log(bad ? '\n' + bad + ' falha(s)' : '\nTodos os testes passaram'); process.exit(bad ? 1 : 0);
})();
