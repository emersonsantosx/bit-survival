/* Cidade, desenho 14: o primeiro marco feito a mao, a torre de radio (js/90). Quarteirao industrial cercado, mastro estaiado, casa do
   transmissor para saquear e zumbis em volta. O desenho 13 (mundos criados antes) continua identico.
   Uso: node tests/teste-torre-radio.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 875, height: 403 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; showScreen(null);
    const h = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; } return x; };
    const hash = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h + ':' + (q.furn || []).map(m => m.k + Math.round(m.x) + ',' + Math.round(m.y)).join(';')).join('|') + '#' + trees.length + '#' + rocks.length + '#' + decorations.length + '#' + vehicles.map(v => v.x + ',' + v.y).join(';') + '#' + items.map(i => i.t + i.x + ',' + i.y).join(';') + '#' + cityPaint.length);
    const tem = typeof radioInfo === 'function';
    const especiais = () => ['church', 'police', 'hospital', 'firehouse', 'school', 'market', 'library'].map(t => blds.filter(q => q.type === t).map(q => q.x + ',' + q.y).join(';')).join('|');
    const o = { tem, antigo: {}, limpo: true, qtd: [], bairro: [], iguais: 0, sementes: [1, 3, 8, 11, 22, 25, 41, 57], moveis: [], loot: [], ligado: 0, sujeira: 0, portao: 0, cerca: 0, mastro: 0, carro: 0 };
    for (const sd of [1, 8, 22]) {
      worldSeed = sd; cityLayoutSet(13); genWorld(sd); o.antigo[sd] = hash();
      if (blds.some(q => q.type === 'radio')) o.limpo = false;
    }
    if (!tem) return o;
    for (const sd of o.sementes) {
      worldSeed = sd; cityLayoutSet(13); genWorld(sd); const antes = especiais();
      worldSeed = sd; cityLayoutSet(14); genWorld(sd);
      if (especiais() === antes) o.iguais++;
      const rs = blds.filter(q => q.type === 'radio'); o.qtd.push(rs.length);
      const q = rs[0], R = radioInfo(); if (!q || !R) continue;
      o.bairro.push(cityBlocks.find(c => c.radio).bairro);
      o.moveis.push(q.furn.map(f => f.k).sort().join(','));
      const dentro = items.filter(i => i.h && i.x > q.x && i.x < q.x + q.w && i.y > q.y && i.y < q.y + q.h), c = t => dentro.filter(i => i.t === t).length;
      o.loot.push([c('rifle'), c('ammo') >= 4, c('medkit') >= 1, c('backpack') >= 1, c('scrap') >= 3, items.filter(i => !i.h && i.x > R.x0 && i.x < R.x1 && i.y > R.y0 && i.y < R.y1).length].join());
      if (intConnected(q, [{ x: q.doorX + q.door / 2, y: q.y + q.h - 14 }].concat(q.gaps.map(g => ({ x: g.x, y: g.y }))))) o.ligado++;
      const no = d => d.x > R.x0 && d.x < R.x1 && d.y > R.y0 && d.y < R.y1;
      o.sujeira += trees.filter(no).length + rocks.filter(no).length + decorations.filter(no).length + cityDecor.filter(no).length;
      /* o jogador entra pelo portao e chega na porta; pelo resto do alambrado, nao passa */
      zombies.length = 0; rebuildSolidGrid();
      const anda = (x, y, dx, dy, n) => { const e = { x, y }; for (let i = 0; i < n; i++) stepMove(e, dx, dy, 6); return e; };
      newPlayerStub();
      const p = anda(R.dc, R.y1 + 24, 0, -3, 60); if (p.y < q.y + q.h + 14) o.portao++;
      const w = anda(R.x0 - 24, R.y0 + 180, 3, 0, 30), s = anda(R.x0 + 30, R.y1 + 24, 0, -3, 30); if (w.x < R.x0 - 4 && s.y > R.y1 + 3) o.cerca++;
      const m = anda(R.mx, R.my + 40, 0, -3, 30); if (m.y > R.my) o.mastro++;
      if (wallsHitVehicle && radioHitVehicle(R.x0, R.y0 + 100, 1, 0, 40, 20) > 0) o.carro++;
    }
    function newPlayerStub() { if (!P) P = { x: 0, y: 0, r: 6, inv: [] }; P.tw = 0; P.inVehicle = null; }
    /* jogo novo: zumbis na emissora; salvar e continuar mantem tudo */
    localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; cityLayoutSet(14); newGame(); state = 'play'; curSlot = 1;
    let R = radioInfo();
    o.zumbis = zombies.filter(z => z.x > R.x0 - 4 && z.x < R.x1 + 4 && z.y > R.y0 - 4 && z.y < R.y1 + 4).length;
    zombies.length = 0;
    const hb = () => h(blds.map(q => q.type + q.x + ',' + q.y + ':' + (q.furn || []).map(m => m.k + Math.round(m.x) + ',' + Math.round(m.y)).join(';')).join('|') + radioInfo().mx + ',' + radioInfo().my);
    const h1 = hb(); saveGame(); o.marca = JSON.parse(localStorage.getItem(slotKey(1))).cl; continueGame(1); o.recarrega = hb() === h1;
    /* o mastro usa so as cores da paleta da cidade, sem meio-tom */
    const PAL = new Set('1c1410 6a4530 b9855a e8b890 8aa878 4a301b 6a4a2c 9a7448 c89a5c 2a2e34 555a68 6e7882 b8c0c8 8e1a14 de3a2c 2b4a63 3a82b4 1e7a48 e6c840 f2f8fc 555a60 1f5a2c 2f8038 4fa84a 5e402a 7a3030 4e5e3a 8a9490 4a5058 6a7078 8e949a b4babe'.split(' '));
    const cv = radioMastArt(), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; o.fora = 0; o.pix = 0;
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; o.pix++; const c = [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join(''); if (d[i + 3] !== 255 || !PAL.has(c)) o.fora++; }
    /* desenha de dia, de noite, por dentro, atras do mastro e do alambrado */
    R = radioInfo(); zombies.length = 0;
    for (const [x, y, t] of [[R.dc, R.y1 + 20, .2], [R.dc, R.bl.y + R.bl.h - 30, .2], [R.mx, R.my - 60, .2], [R.mx, R.y0 - 12, .68], [R.x0 + 40, R.y1 - 40, .62]]) { T = DAY_SECONDS * t; P.x = x; P.y = y; P.inside = null; update(.016); zombies.length = 0; render(); }
    o.alfa = radioInfo().alpha;
    return o;
  });
  console.log(JSON.stringify(r));
  const ANTES = { 1: 27441104, 8: 723934694, 22: 1802459344 };
  ok(Object.keys(ANTES).every(k => r.antigo[k] === ANTES[k]) && r.limpo, 'desenho 13 (mundos criados antes) continua identico, sem torre');
  ok(r.tem && r.qtd.length === 8 && r.qtd.every(n => n === 1), 'uma torre de radio por cidade (' + r.qtd + ')');
  if (r.tem) {
    ok(r.bairro.every(x => x === 'industrial'), 'sempre no bairro industrial (' + [...new Set(r.bairro)] + ')');
    ok(r.iguais === 8, 'igreja, delegacia, hospital, quartel, escola, mercado e biblioteca ficam onde estavam (' + r.iguais + '/8)');
    ok(new Set(r.moveis).size === 1 && r.moveis[0] === 'ammoshelf,bench,crate,crate,locker,mixdesk,onair,plant,records,txrack,txrack,txrack', 'planta feita a mao, igual em toda semente (' + [...new Set(r.moveis)] + ')');
    ok(r.ligado === 8, 'da porta se chega as tres salas');
    ok(r.loot.every(x => x === '1,true,true,true,true,5'), 'estoque no deposito e sobras no patio (' + [...new Set(r.loot)] + ')');
    ok(!r.sujeira, 'patio sem arvore, pedra nem enfeite sorteado (' + r.sujeira + ')');
    ok(r.portao === 8, 'entra pelo portao e chega na porta (' + r.portao + '/8)');
    ok(r.cerca === 8 && r.mastro === 8 && r.carro === 8, 'alambrado e mastro bloqueiam gente e veiculo (' + [r.cerca, r.mastro, r.carro] + ')');
    ok(r.zumbis >= 5, 'jogo novo com zumbis na emissora (' + r.zumbis + ')');
    ok(r.marca === 14 && r.recarrega, 'salvar e continuar mantem a torre');
    ok(r.pix > 1000 && !r.fora, 'mastro so com cores da paleta da cidade (' + r.fora + ' fora de ' + r.pix + ')');
    ok(r.alfa < .99, 'o mastro foi ficando translucido com o jogador atras');
  }
  ok(!errs.length, 'sem erros de pagina ' + errs.slice(0, 3).join(' | '));
  console.log(bad ? 'FALHOU: ' + bad : 'PASSOU'); await b.close(); process.exit(bad ? 1 : 0);
})();
