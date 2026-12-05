/* Moveis das construcoes e enfeites pequenos em visao 3/4 (js/51).
   Confere:
   - todo tipo de movel que o jogo gera tem desenho novo e cada desenho e gerado uma vez so (cache);
   - o desenho nao sai do movel para os lados nem para baixo: so sobe, e nao passa da parede ou passagem de tras;
   - movel alto cobre quem esta atras e nao cobre quem esta na frente;
   - as chamas da lareira nascem dentro do desenho dela, nos quatro lados;
   - enfeites de fora (caixote, lixeira, banco, barreira etc.) e moveis do posto de vigia desenham pelo motor novo;
   - desenhar nao muda os moveis (colisao, loot e save iguais) e nenhum mapa da erro de JS.
   Uso: node tests/teste-moveis-34.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);

  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; localStorage.clear();
    const F = FURN34, o = { falta: [], fora: [], parede: [], tipos: 0, mudou: 0, erro: [], lareiras: [] };
    const kinds = {};
    for (const map of ['forest', 'snow', 'desert', 'city']) for (const seed of [1, 3, 8, 22]) {
      selectedMap = map; pendingSlot = 1; showScreen(null); newGame(); genWorld(seed * 7919);
      for (const bl of blds) {
        const antes = JSON.stringify(bl.furn.map(f => [f.x, f.y, f.w, f.h, f.k, f.s, f.sd, f.hp]));
        F.prepare(bl);
        for (const f of bl.furn) {
          kinds[f.k] = 1;
          if (!F.PIECES[f.k]) { o.falta.push(f.k); continue; }
          const e = F.room.get(f), bn = F.bounds(f);
          if (bn.x !== f.x || bn.w !== f.w || bn.y + bn.h !== f.y + f.h) o.fora.push(f.k);
          if (bn.ext > e || bn.y < bl.y) o.parede.push(f.k);
        }
        try { for (const f of bl.furn) F.paint(ctx, f, bl.x, bl.y); } catch (e) { o.erro.push(e.message); }
        if (antes !== JSON.stringify(bl.furn.map(f => [f.x, f.y, f.w, f.h, f.k, f.s, f.sd, f.hp]))) o.mudou++;
      }
    }
    o.tipos = Object.keys(kinds).length; o.falta = [...new Set(o.falta)]; o.fora = [...new Set(o.fora)]; o.parede = [...new Set(o.parede)];

    // pixels de cada desenho: nada para os lados nem para baixo do movel; sobe quando ha espaco
    const caixa = cv => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      return { x0, y0, x1, y1 }; };
    o.vaza = [];
    for (const k of Object.keys(kinds)) for (const s of ['t', 'b', 'l', 'r']) {
      const hz = s === 't' || s === 'b', sz = FURN[k] || [20, 10];
      const f = { k, s, sd: 1, x: 0, y: 0, w: hz ? (sz[0] || sz.w || 20) : (sz[1] || sz.h || 10), h: hz ? (sz[1] || sz.h || 10) : (sz[0] || sz.w || 20) };
      const sp = F.sprite(f, 16), c = caixa(sp.cv);
      if (c.x1 < 0 || c.x1 > f.w - 1 || c.y1 > f.h + sp.ext - 1 || sp.ext > 16) o.vaza.push(k + ':' + s);
    }
    o.cache = F.sprite({ k: 'wardrobe', s: 't', sd: 1, x: 0, y: 0, w: 22, h: 10 }, 16) === F.sprite({ k: 'wardrobe', s: 't', sd: 1, x: 90, y: 90, w: 22, h: 10 }, 16);

    // quem esta atras de um movel alto fica coberto; na frente, nao
    selectedMap = 'forest'; pendingSlot = 1; showScreen(null); newGame(); genWorld(5 * 7919);
    let casa = null, alto = null;
    for (const bl of blds) { F.prepare(bl); for (const f of bl.furn) if (!alto && F.bounds(f).ext >= 10) { casa = bl; alto = f; } }
    P.inside = casa; P.x = alto.x + alto.w / 2; P.y = alto.y - 2; camX = P.x - W / 2 / Z; camY = P.y - H / 2 / Z; render();
    casa._fc = casa._fc || document.createElement('canvas');
    const vis = window.seeIn; window.seeIn = () => true;
    o.atras = F.cover(casa, [{ x: alto.x + alto.w / 2, y: alto.y - 2 }]);
    o.frente = F.cover(casa, [{ x: alto.x + alto.w / 2, y: alto.y + alto.h + 8 }]);
    window.seeIn = vis;

    // lareira: o retangulo das chamas fica dentro do desenho
    for (const [s, w, h] of [['t', 24, 10], ['b', 24, 10], ['l', 10, 24], ['r', 10, 24]]) {
      const f = { k: 'fireplace', s, sd: 0, x: 100, y: 100, w, h }, q = F.hearthFire(f), bn = F.bounds(f);
      o.lareiras.push(!!q && q.w >= 3 && q.h >= 3 && q.x >= bn.x && q.x + q.w <= bn.x + bn.w && q.y >= bn.y && q.y + q.h <= bn.y + bn.h);
    }

    // enfeites de fora: cada tipo desenha pelo motor novo (ou pelo cilindro dos objetos, no toco deitado)
    let usos = 0; const d0 = F.deco, l0 = OBJ34.shortLog;
    F.deco = function () { usos++; return d0.apply(this, arguments); }; OBJ34.shortLog = function () { usos++; return l0.apply(this, arguments); };
    o.semEnfeite = [];
    for (const type of ['crate', 'trash', 'dumpster', 'bench', 'barrier', 'mailbox', 'hydrant', 'cone', 'log', 'frozen_log', 'stump', 'ruinwall', 'pillar', 'sled', 'graffiti'])
      for (const seed of [.001, .2, .4, .6, .75, .9]) {
        const n = usos; try { drawDecoration({ type, x: P.x, y: P.y, seed, hp: 99, maxHp: 99 }); } catch (e) { o.erro.push(type + ': ' + e.message); }
        if (usos === n) o.semEnfeite.push(type + '@' + seed);
      }
    F.deco = d0; OBJ34.shortLog = l0;

    // posto de vigia: os moveis passam pelo motor novo sem alterar a lista da torre
    selectedMap = 'forest'; pendingSlot = 1; showScreen(null); newGame(); genWorld(31 * 7919);
    const t = towerInfo(); o.posto = 0;
    if (t) {
      const antes = JSON.stringify(t.furn); const p0 = F.paint; F.paint = function () { o.posto++; return p0.apply(this, arguments); };
      P.x = t.cx; P.y = t.iy + 40; P.tw = 2; camX = P.x - W / 2 / Z; camY = P.y - H / 2 / Z; render(); F.paint = p0;
      o.postoIgual = antes === JSON.stringify(t.furn); o.postoN = t.furn.length; P.tw = 0;
    }
    return o;
  });
  ok(r.tipos > 100 && !r.falta.length, 'todo movel gerado tem desenho 3/4 (' + r.tipos + ' tipos' + (r.falta.length ? ', faltam ' + r.falta : '') + ')');
  ok(!r.vaza.length, 'desenhos nao saem do movel para os lados nem para baixo ' + r.vaza.slice(0, 12));
  ok(!r.fora.length && !r.parede.length, 'nas construcoes: sobe so ate a parede de tras ' + r.fora.slice(0, 8) + ' ' + r.parede.slice(0, 8));
  ok(r.cache, 'cada desenho e gerado uma vez so');
  ok(r.atras > 0 && r.frente === 0, 'movel alto cobre quem esta atras e nao quem esta na frente (' + r.atras + '/' + r.frente + ')');
  ok(r.lareiras.every(Boolean), 'chamas dentro do desenho da lareira nos quatro lados ' + r.lareiras);
  ok(!r.semEnfeite.length, 'enfeites pequenos desenham em 3/4 ' + r.semEnfeite.slice(0, 8));
  ok(r.posto >= r.postoN && r.postoN > 0 && r.postoIgual, 'posto de vigia: moveis em 3/4, lista igual (' + r.posto + ')');
  ok(r.mudou === 0, 'desenhar nao muda posicao, tamanho nem vida dos moveis');

  // todos os mapas, dentro e fora de casa, sem erro
  const m = await pg.evaluate(() => {
    const e = [];
    for (const map of ['forest', 'snow', 'desert', 'city']) {
      selectedMap = map; pendingSlot = 1; showScreen(null); newGame(); genWorld(11 * 7919); state = 'play';
      for (const bl of [blds[0], blds[1], null]) {
        P.inside = bl; P.x = bl ? bl.x + bl.w / 2 : blds[0].x - 40; P.y = bl ? bl.y + bl.h / 2 : blds[0].y + blds[0].h + 30;
        try { camX = P.x - W / 2 / Z; camY = P.y - H / 2 / Z; for (let i = 0; i < 3; i++) render(); } catch (x) { e.push(map + ': ' + x.message); }
      }
    }
    return e;
  });
  ok(!m.length && !r.erro.length && !errs.length, 'todos os mapas sem erro de JS ' + [...m, ...r.erro, ...errs].slice(0, 5).join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
