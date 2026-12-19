/* Casas, cabanas, celeiros, galpoes e bases militares (js/38-interiores-casas.js) nos 4 mapas: cada comodo tem os moveis do seu uso,
   passagens livres, itens alcancaveis e do mesmo tipo de antes, o resto do mundo nao muda, mesma semente = mesmo interior (multiplayer).
   Uso: node tests/teste-interiores-casas.js [index.html] */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext()).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; localStorage.clear();
    const HOME = ['house', 'cabin', 'barn', 'warehouse', 'mil'];
    /* "tipo do predio:comodo" -> pecas que identificam o comodo (qualquer uma vale) */
    const SIG = { 'house:living': ['couch'], 'house:kitchen': ['stove'], 'house:bedroom': ['bed', 'bed2'], 'house:bathroom': ['toilet'], 'house:laundry': ['washer', 'sink', 'shelf'], 'house:dining': ['dinset', 'table'],
      'cabin:living': ['couch', 'fireplace', 'huntrack'], 'cabin:kitchen': ['stove'], 'cabin:bedroom': ['bed', 'bed2'], 'cabin:bathroom': ['toilet'],
      'barn:barnhall': ['tractor', 'haystack'], 'barn:stall': ['trough', 'stallrail'], 'barn:hayroom': ['haystack'], 'barn:tack': ['toolwall', 'saddle'], 'barn:feed': ['sacks'],
      'warehouse:dock': ['forklift', 'prack', 'boxstack'], 'warehouse:hall': ['prack'], 'warehouse:office': ['desk', 'pcdesk'], 'warehouse:bathroom': ['toilet'], 'warehouse:breakroom': ['locker', 'arcade', 'dinset', 'vending'],
      'mil:command': ['maptable', 'radio'], 'mil:barracks': ['bunk'], 'mil:armory': ['rack'], 'mil:mess': ['messtable', 'stove'], 'mil:infirmary': ['medbed', 'medcab'], 'mil:bathroom': ['toilet', 'shower'] };
    const NEW = ['dinset', 'ctable', 'armchair', 'washer', 'shower', 'toybox', 'coatrack', 'woodpile', 'heater', 'skis', 'trunk', 'huntrack', 'waterjars', 'lowtable', 'fan', 'bike', 'tractor', 'haystack', 'trough', 'stallrail', 'sacks', 'toolwall',
      'saddle', 'milkcans', 'wheelbarrow', 'prack', 'forklift', 'boxstack', 'drums', 'filecab', 'loadcart', 'footlocker', 'ammobox', 'maptable', 'radio', 'messtable', 'sandbags', 'generator'];
    const o = { sig: {}, vazios: 0, comodos: 0, passagem: 0, fora: 0, semFicha: [], chamine: 0, lareiras: 0, inalcancavel: 0, itens: 0, armas: 0, armasNoLugar: 0, banheira: 0, predios: {} };
    const GUN = { pistol: 1, smg: 1, shotgun: 1, rifle: 1 };
    const go = (map, s) => { selectedMap = map; pendingSlot = 1; showScreen(null); newGame(); genWorld(s * 7919); };
    const inB = (q, i) => i.x >= q.x && i.x <= q.x + q.w && i.y >= q.y && i.y <= q.y + q.h;
    /* piso que o jogador alcanca a partir da porta (grade de 2 px, corpo de raio 5) */
    const reach = q => { const g = 2, nx = Math.ceil(q.w / g), ny = Math.ceil(q.h / g), bl = new Uint8Array(nx * ny);
      for (const w of q.walls.concat(q.furn)) { for (let cy = Math.max(0, Math.floor((w.y - 5 - q.y) / g)); cy < Math.min(ny, Math.ceil((w.y + w.h + 5 - q.y) / g)); cy++) for (let cx = Math.max(0, Math.floor((w.x - 5 - q.x) / g)); cx < Math.min(nx, Math.ceil((w.x + w.w + 5 - q.x) / g)); cx++) {
        const px = q.x + cx * g + 1, py = q.y + cy * g + 1, dx = Math.max(w.x - px, 0, px - w.x - w.w), dy = Math.max(w.y - py, 0, py - w.y - w.h); if (dx * dx + dy * dy < 22) bl[cy * nx + cx] = 1; } }
      const s0 = Math.floor((q.y + q.h - WT - 8 - q.y) / g) * nx + Math.floor((q.doorX + q.door / 2 - q.x) / g), seen = new Uint8Array(nx * ny), st = [s0], pts = []; seen[s0] = 1;
      while (st.length) { const c = st.pop(), cx = c % nx, cy = (c / nx) | 0; pts.push([q.x + cx * g + 1, q.y + cy * g + 1]);
        for (const [n, v] of [[c - 1, cx > 0], [c + 1, cx < nx - 1], [c - nx, cy > 0], [c + nx, cy < ny - 1]]) if (v && !bl[n] && !seen[n]) { seen[n] = 1; st.push(n); } }
      return pts; };
    for (const map of ['forest', 'snow', 'desert', 'city']) for (const seed of [11, 22, 33]) {
      go(map, seed);
      for (const q of blds) {
        if (!HOME.includes(q.type)) continue;
        o.predios[map + ':' + q.type] = (o.predios[map + ':' + q.type] || 0) + 1;
        for (const rm of q.rooms) {
          o.comodos++; const f = q.furn.filter(z => z.room === rm); if (!f.length) o.vazios++;
          const k = q.type + ':' + rm.k, want = SIG[k]; if (!want) continue;
          const s = o.sig[k] || (o.sig[k] = [0, 0]); s[1]++; if (f.some(z => want.includes(z.k))) s[0]++;
          if (q.type === 'warehouse' && f.some(z => z.k === 'tub')) o.banheira++;
        }
        const keys = [{ x: q.doorX + q.door / 2, y: q.y + q.h - WT - 8 }].concat(q.gaps.map(g => ({ x: g.x, y: g.y })));
        if (!intConnected(q, keys)) o.passagem++;
        for (const f of q.furn) { if (q.iw.some(w => rectsHit(f, w, 0)) || f.x < q.x + WT || f.y < q.y + WT || f.x + f.w > q.x + q.w - WT || f.y + f.h > q.y + q.h - WT) o.fora++; if (!structFind('m:' + blds.indexOf(q) + ',' + Math.round(f.x) + ',' + Math.round(f.y) + ',' + f.k)) o.semFicha.push(f.k); }
        if (bldWantsChimney(q)) { o.lareiras++; if (!q._hearth || !q.furn.includes(q._hearth)) o.chamine++; }
        const mine = items.filter(i => i.h && inB(q, i)); if (!mine.length) continue;
        const pts = reach(q);
        for (const it of mine) {
          o.itens++; if (!pts.some(p => Math.hypot(p[0] - it.x, p[1] - it.y) < 23.5)) o.inalcancavel++;
          if (q.type === 'mil' && GUN[it.t]) { o.armas++; if (q.furn.some(f => ['rack', 'ammobox', 'footlocker', 'locker', 'maptable'].includes(f.k) && Math.abs(it.x - f.x - f.w / 2) <= 4 && Math.abs(it.y - f.y - f.h / 2) <= 3)) o.armasNoLugar++; }
        }
      }
    }
    const lay = () => JSON.stringify(blds.map(q => [(q.furn || []).map(f => [f.k, f.x, f.y, f.s]), (q.rooms || []).map(z => [z.k, z.fl, z.deco])]));
    const world = () => JSON.stringify([trees.map(t => [t.x, t.y]), rocks.map(t => [t.x, t.y]), vehicles.map(v => [v.x, v.y]), decorations.map(d => [d.x, d.y]), items.map(i => i.t).sort(), items.filter(i => !i.h).map(i => [i.t, i.x, i.y]), blds.map(q => [q.x, q.y, q.w, q.h, q.type, q.gaps.map(g => g.r)])]);
    o.igual = true; o.mundoIgual = true;
    for (const map of ['forest', 'snow', 'desert', 'city']) {
      go(map, 22); const l1 = lay(), w1 = world(); go(map, 5); go(map, 22); if (l1 !== lay()) o.igual = false;
      const f0 = window.homesTheme; window.homesTheme = null; go(map, 22); if (w1 !== world()) o.mundoIgual = false; window.homesTheme = f0;
    }
    o.semDesenho = NEW.filter(k => { const c = document.createElement('canvas'); c.width = c.height = 60; const g = c.getContext('2d'), d = FURN[k]; furnDraw(g, { k, x: 5, y: 5, w: d[0], h: d[1], s: 't', sd: 1 }, 0, 0);
      const px = g.getImageData(5, 5, d[0], d[1]).data; let grey = 0; for (let i = 0; i < px.length; i += 4) if (px[i] === 136 && px[i + 1] === 136 && px[i + 2] === 136 && px[i + 3] === 255) grey++; return grey > d[0] * d[1] * .5; });
    o.semFicha = [...new Set(o.semFicha)];
    return o;
  });
  console.log(JSON.stringify(r));
  for (const [k, v] of Object.entries(r.sig)) ok(v[0] / v[1] >= (/laundry|dining|breakroom|tack/.test(k) ? .8 : .9), k + ': peca do comodo em ' + v[0] + '/' + v[1]);
  ok(Object.keys(r.sig).length >= 25, 'todos os usos de comodo aparecem (' + Object.keys(r.sig).length + ')');
  ok(r.vazios / r.comodos < .005, 'quase nenhum comodo vazio (' + r.vazios + '/' + r.comodos + ')');
  ok(!r.banheira, 'galpao sem banheira');
  ok(!r.passagem, 'porta e passagens livres (' + r.passagem + ')');
  ok(!r.fora && !r.semFicha.length, 'moveis dentro dos comodos e com chave de quebra (' + r.fora + ') ' + r.semFicha.join(','));
  ok(r.lareiras > 0 && !r.chamine, 'quem tem chamine tem lareira (' + r.chamine + '/' + r.lareiras + ')');
  ok(r.itens > 500 && !r.inalcancavel, 'todo item da casa pode ser alcancado (' + r.inalcancavel + ' de ' + r.itens + ')');
  ok(r.armas > 20 && r.armasNoLugar / r.armas > .85, 'armas das bases nos suportes, caixas e armarios (' + r.armasNoLugar + '/' + r.armas + ')');
  ok(r.igual, 'mesma semente gera o mesmo interior');
  ok(r.mundoIgual, 'o resto do mundo e os tipos de item nao mudam');
  ok(!r.semDesenho.length, 'todo movel novo tem desenho ' + r.semDesenho.join(','));
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
