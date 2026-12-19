/* Apartamentos, escritorios e lojas sem letreiro (js/39-interiores-genericos.js) e camas do hotel / macas da clinica (js/37): cada comodo tem os
   moveis do seu uso, passagens livres, itens alcancaveis e do mesmo tipo, resto do mundo igual, mesma semente = mesmo interior, e toda cama sai da
   parede com o comprimento certo. Uso: node tests/teste-interiores-genericos.js [index.html] */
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
    const TYPES = ['apartment', 'office', 'shop'];
    const SIG = { 'apartment:foyer': ['mailbox', 'stairs'], 'apartment:living': ['couch'], 'apartment:kitchen': ['stove'], 'apartment:bedroom': ['bed', 'bed2'], 'apartment:bathroom': ['toilet'], 'apartment:laundry': ['washer'],
      'office:oreception': ['recdesk', 'seats'], 'office:openoffice': ['cubicle'], 'office:meeting': ['conftable', 'dinset', 'table', 'whiteboard'], 'office:boss': ['bossdesk', 'desk', 'pcdesk'], 'office:archive': ['filecab', 'server'], 'office:bathroom': ['toilet'],
      'shop:sh_grocery': ['checkout', 'drinks', 'produce'], 'shop:sh_hardware': ['toolwall', 'paint'], 'shop:sh_camping': ['huntrack', 'tentshow'], 'shop:sh_winter': ['skis', 'coatrack'], 'shop:sh_bazaar': ['shelf', 'bookcase', 'checkout'], 'shop:sh_emporium': ['waterjars', 'sacks'],
      'shop:stock': ['shelf', 'boxstack', 'crate'], 'shop:shopoffice': ['desk', 'pcdesk', 'locker', 'arcade'] };
    const NEW = ['mailbox', 'stairs', 'cubicle', 'recdesk', 'conftable', 'bossdesk', 'printer', 'server', 'cooler', 'whiteboard', 'tentshow', 'paint', 'medbed'];
    const o = { sig: {}, vazios: 0, comodos: 0, passagem: 0, fora: 0, semFicha: [], inalcancavel: 0, itens: 0, predios: {}, quartos: 0, camas: 0, exames: 0, macas: 0, deLado: 0, ramos: {} };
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
        for (const f of q.furn || []) if (['bed', 'medbed'].includes(f.k) && q.theme) { const tb = f.s === 't' || f.s === 'b'; if (tb ? f.w >= f.h : f.h >= f.w) o.deLado++; }   // o comprimento sai da parede
        if (q.theme === 'hotel' || q.theme === 'clinic') for (const rm of q.rooms) { if (rm.k === 'bedroom') { o.quartos++; if (q.furn.some(f => f.room === rm && f.k === 'bed')) o.camas++; } if (rm.k === 'exam') { o.exames++; if (q.furn.some(f => f.room === rm && f.k === 'medbed')) o.macas++; } }
        if (q.theme || !TYPES.includes(q.type)) continue;
        o.predios[map + ':' + q.type] = (o.predios[map + ':' + q.type] || 0) + 1;
        if (q.shopKind) o.ramos[q.shopKind] = 1;
        for (const rm of q.rooms) {
          o.comodos++; const f = q.furn.filter(z => z.room === rm); if (!f.length) o.vazios++;
          const k = q.type + ':' + rm.k.replace(/2$/, ''), want = SIG[k]; if (!want) continue;
          const s = o.sig[k] || (o.sig[k] = [0, 0]); s[1]++; if (f.some(z => want.includes(z.k))) s[0]++;
        }
        const keys = [{ x: q.doorX + q.door / 2, y: q.y + q.h - WT - 8 }].concat(q.gaps.map(g => ({ x: g.x, y: g.y })));
        if (!intConnected(q, keys)) o.passagem++;
        for (const f of q.furn) { if (q.iw.some(w => rectsHit(f, w, 0)) || f.x < q.x + WT || f.y < q.y + WT || f.x + f.w > q.x + q.w - WT || f.y + f.h > q.y + q.h - WT) o.fora++; if (!structFind('m:' + blds.indexOf(q) + ',' + Math.round(f.x) + ',' + Math.round(f.y) + ',' + f.k) || fbOf(f).n === 'Móvel') o.semFicha.push(f.k); }
        const mine = items.filter(i => i.h && inB(q, i)); if (!mine.length) continue;
        const pts = reach(q);
        for (const it of mine) { o.itens++; if (!pts.some(p => Math.hypot(p[0] - it.x, p[1] - it.y) < 23.5)) o.inalcancavel++; }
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
  for (const [k, v] of Object.entries(r.sig)) ok(v[0] / v[1] >= .85, k + ': peca do comodo em ' + v[0] + '/' + v[1]);
  ok(Object.keys(r.sig).length === 20 && Object.keys(r.ramos).length === 6, 'todos os usos de comodo e os 6 ramos de loja aparecem (' + Object.keys(r.sig).length + ', ' + Object.keys(r.ramos).length + ')');
  ok(r.vazios / r.comodos < .005, 'quase nenhum comodo vazio (' + r.vazios + '/' + r.comodos + ')');
  ok(!r.passagem, 'porta e passagens livres (' + r.passagem + ')');
  ok(!r.fora && !r.semFicha.length, 'moveis dentro dos comodos e com ficha de quebra (' + r.fora + ') ' + r.semFicha.join(','));
  ok(r.itens > 300 && !r.inalcancavel, 'todo item pode ser alcancado (' + r.inalcancavel + ' de ' + r.itens + ')');
  ok(!r.deLado, 'camas do hotel e macas saem da parede, compridas como as comuns (' + r.deLado + ' de lado)');
  ok(r.quartos > 30 && r.camas === r.quartos && r.exames > 5 && r.macas === r.exames, 'todo quarto de hotel e sala de exame com leito (' + r.camas + '/' + r.quartos + ', ' + r.macas + '/' + r.exames + ')');
  ok(r.igual, 'mesma semente gera o mesmo interior');
  ok(r.mundoIgual, 'o resto do mundo e os tipos de item nao mudam');
  ok(!r.semDesenho.length, 'todo movel novo tem desenho ' + r.semDesenho.join(','));
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
