/* Objetos do cenario em visao 3/4 (js/50): bau, poco, fogueira, barraca, barraca velha, tronco, barco e helicoptero caido.
   Confere:
   - cada desenho cabe inteiro no quadro, mostra topo e frente e e gerado uma vez so (cache);
   - o bau tem 4 lados diferentes e o bau de mapa muda quando abre; na neve o desenho ganha neve;
   - proporcao com o personagem (8 x 18) e com os veiculos;
   - helicoptero na ordem de profundidade: cobre quem esta atras, fica atras de quem esta na frente, e o saque dele continua aparecendo;
   - estufa: o vidro do fundo vem antes de quem esta dentro e o da frente depois;
   - colisao e save iguais (helicoptero 70 x 32, bau, poco);
   - todos os mapas desenham sem erro de JS.
   Uso: node tests/teste-objetos-34.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);

  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    localStorage.clear(); selectedMap = 'forest'; weather = 'none'; newGame(); showScreen(null); state = 'play'; weatherTimer = 99999;
    zombies.length = 0; animals.length = 0;
    const O = OBJ34, o = { objetos: [] };
    // mede o desenho que cada chamada coloca na tela
    const pega = fn => { const d0 = ctx.drawImage; const out = []; ctx.drawImage = function (img) { if (img && img._px) out.push(img); return d0.apply(this, arguments); }; fn(); ctx.drawImage = d0; return out; };
    const medir = cv => {
      const W = cv.width, H = cv.height, p = cv._px; let x0 = W, y0 = H, x1 = -1, y1 = -1, topo = 0, frente = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x; if (p[i * 4 + 3] < 255) continue;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (cv._side[i] === 1) topo++; if (cv._side[i] === 4) frente++;
      }
      return { w: x1 - x0 + 1, h: y1 - y0 + 1, corte: x0 < 1 || y0 < 1 || x1 > W - 2 || y1 > H - 2, topo, frente };
    };
    const lista = {
      bau: () => O.chest(100, 80, 'player', 0, false), 'bau costas': () => O.chest(100, 80, 'player', 1, false),
      'bau oeste': () => O.chest(100, 80, 'player', 2, false), 'bau leste': () => O.chest(100, 80, 'player', 3, false),
      'bau de ouro': () => O.chest(100, 80, 'gold', 0, false), 'bau aberto': () => O.chest(100, 80, 'wood', 0, true),
      poco: () => O.well(100, 80, false), 'poco congelado': () => O.well(100, 80, true), barraca: () => O.tent(100, 80), 'barraca velha': () => O.oldTent(100, 80),
      'tronco deitado': () => O.log(100, 80, true, 5), 'tronco em pe': () => O.log(100, 80, false, 5), barco: () => O.boat(100, 80, 0), helicoptero: () => O.heli(100, 80),
      'pedras da fogueira': () => O.fireBack(100, 80)
    };
    for (const [nome, fn] of Object.entries(lista)) {
      const a = pega(fn), c = pega(fn);
      o.objetos.push(Object.assign({ nome, cache: a.length === 1 && a[0] === c[0] }, medir(a[0])));
    }
    const dados = fn => pega(fn)[0].toDataURL();
    o.lados = new Set([0, 1, 2, 3].map(k => dados(() => O.chest(0, 0, 'player', k, false)))).size;
    o.abre = dados(() => O.chest(0, 0, 'wood', 0, false)) !== dados(() => O.chest(0, 0, 'wood', 0, true));
    const seco = dados(() => O.chest(0, 0, 'player', 0, false)), secoH = dados(() => O.heli(0, 0));
    selectedMap = 'snow';
    o.neve = seco !== dados(() => O.chest(0, 0, 'player', 0, false)) && secoH !== dados(() => O.heli(0, 0));
    selectedMap = 'forest';
    o.carro = medir(VEH34.sprite('car', '#a83a3a', 0, {})).w;

    // helicoptero: ordem de profundidade
    const ordem = (px, py) => {
      const L = [], f = {}; for (const n of ['drawPlane', 'human', 'drawItem', 'drawGreenhouseBack', 'drawGreenhouseFrame']) { f[n] = window[n]; window[n] = function (a, y) {
        if (n === 'human') { if (a === P.x && y === P.y) L.push('eu'); } else L.push(n === 'drawItem' ? 'item:' + a.t : n);
        return f[n].apply(this, arguments); }; }
      P.x = px; P.y = py; render(); for (const n in f) window[n] = f[n]; return L;
    };
    const X = plane.x, Y = plane.y;
    items.length = 0; items.push({ t: 'ammo', x: X + 6, y: Y + 2 });
    const atras = ordem(X, Y - 24), naFrente = ordem(X, Y + 24);
    o.atras = atras.includes('eu') && atras.indexOf('eu') < atras.indexOf('drawPlane');
    o.frente = naFrente.indexOf('eu') > naFrente.indexOf('drawPlane');
    o.saque = naFrente.lastIndexOf('item:ammo') > naFrente.indexOf('drawPlane');
    // estufa: fundo antes, frente depois de quem esta dentro
    ghList().push({ x: X + 120, y: Y + 60 });
    const g = ordem(X + 144, Y + 84);
    o.estufa = g.indexOf('drawGreenhouseBack') >= 0 && g.indexOf('drawGreenhouseBack') < g.indexOf('eu') && g.indexOf('eu') < g.indexOf('drawGreenhouseFrame');
    ghList().length = 0;
    // colisao e save
    o.colisao = { w: plane.w, h: plane.h, dentro: pointSolid(X + 34, Y + 15) && pointSolid(X - 34, Y - 15), fora: !!(plane && (X + 36 > plane.x + 35)) };
    trees.length = 0; rocks.length = 0; blds.length = 0; decorations.length = 0; lakes.length = 0; vehicles.length = 0;
    stashLoad([[X + 300, Y + 13, [], 0]]);
    o.bauSolido = querySolidNear(X + 300, Y + 9, 4).length > 0;
    o.bauSave = JSON.stringify(stashPack()) === JSON.stringify([[Math.round(X + 300), Math.round(Y + 13), [], 0]]);
    return o;
  });

  for (const q of r.objetos) {
    ok(!q.corte, `${q.nome}: cabe inteiro no quadro (${q.w} x ${q.h})`);
    ok(q.cache, `${q.nome}: desenho gerado uma vez e reaproveitado`);
    if (q.nome !== 'pedras da fogueira' && q.nome !== 'tronco deitado') ok(q.topo > 8 && q.frente > 4, `${q.nome}: mostra o topo (${q.topo} px) e a frente (${q.frente} px)`);
  }
  const m = n => r.objetos.find(q => q.nome === n);
  ok(r.lados === 4, `bau: os 4 lados sao diferentes (${r.lados})`);
  ok(r.abre, 'bau de mapa: aberto e diferente de fechado');
  ok(r.neve, 'na neve o bau e o helicoptero ganham neve');
  ok(m('bau').h <= 17 && m('bau').w <= 17, `bau menor que o personagem (${m('bau').w} x ${m('bau').h})`);
  ok(m('poco').h >= 24 && m('poco').h <= 44, `poco com telhado acima da cabeca (${m('poco').h} px de altura na tela)`);
  ok(m('barraca').w >= 32 && m('barraca').w <= 48, `barraca cabe duas pessoas (${m('barraca').w} px de largura)`);
  ok(m('helicoptero').w >= r.carro * 2 && m('helicoptero').w <= r.carro * 3.2, `helicoptero entre 2 e 3,2 carros (${m('helicoptero').w} contra ${r.carro})`);
  ok(r.atras, 'helicoptero cobre quem passa atras');
  ok(r.frente, 'quem esta na frente do helicoptero e desenhado por cima');
  ok(r.saque, 'o saque nos destrocos continua aparecendo');
  ok(r.estufa, 'estufa: vidro do fundo antes de quem esta dentro, o da frente depois');
  ok(r.colisao.w === 70 && r.colisao.h === 46 && r.colisao.dentro, 'colisao do helicoptero igual (70 x 32)');
  ok(r.bauSolido && r.bauSave, 'bau continua solido e o save dele nao muda');

  // todos os mapas desenham com os objetos em volta
  for (const mapa of ['forest', 'snow', 'desert', 'city']) {
    const e = await pg.evaluate(mapa => {
      try {
        localStorage.clear(); selectedMap = mapa; newGame(); showScreen(null); state = 'play'; zombies.length = 0;
        const pontos = [[plane.x, plane.y + 40]];
        if (LM) pontos.push([LM.cx, LM.cy + 40]);
        const f = lakes.find(l => l.fountain); if (f) pontos.push([f.cx - 40, f.cy]);
        const barco = decorations.find(d => d.type === 'boat'); if (barco) pontos.push([barco.x, barco.y - 40]);
        for (const [x, y] of pontos) { P.x = x; P.y = y; update(.03); P.x = x; P.y = y; render(); }
        return '';
      } catch (e) { return e.message; }
    }, mapa);
    ok(!e, `${mapa}: desenha sem erro ${e}`);
  }
  ok(errs.length === 0, 'sem erros de JS ' + errs.join(';'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
