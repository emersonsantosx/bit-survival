/* Organizacao dos interiores (js/37, 38 e 39), nos 4 mapas:
   - nenhum movel alto encostado na parede sul (conferido pelo desenho 3/4: quanto o movel sobe na tela);
   - banheiro com pia longe do vaso;
   - lareira com a frente livre e tapetes sem se sobrepor;
   - sala de espera sem mesa solta e cozinha com o fogao no fundo na maioria;
   - save com a arrumacao antiga (sem `il`): itens voltam para os moveis, movel quebrado continua quebrado, jogador nao fica preso,
     e o save novo nao e mexido ao carregar.
   Uso: node tests/teste-interiores-organizacao.js [index.html] */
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
    const o = { altos: {}, sul: 0, banheiros: 0, colados: 0, semPia: 0, semVaso: 0, lareiras: 0, tapadas: 0, tapetes: 0, comodos: 0, clinicas: 0, mesaSolta: 0, cozinhas: 0, fogaoFundo: 0 };
    /* quanto o movel sobe acima do proprio retangulo quando esta na parede sul (linhas pintadas do desenho) */
    const sobe = new Map();
    const rise = f => {
      const key = f.k + '|' + f.w + 'x' + f.h;
      if (!sobe.has(key)) {
        const sp = FURN34.sprite({ k: f.k, s: 'b', sd: 1, x: 0, y: 0, w: f.w, h: f.h }, 24), px = sp.cv.getContext('2d').getImageData(0, 0, sp.cv.width, sp.cv.height).data;
        let top = -1;
        for (let y = 0; y < sp.cv.height && top < 0; y++) for (let x = 0; x < sp.cv.width; x++) if (px[(y * sp.cv.width + x) * 4 + 3] > 120) { top = y; break; }
        sobe.set(key, Math.max(0, sp.ext - top));
      }
      return sobe.get(key);
    };
    const front = (f, d) => f.s === 't' ? { x: f.x, y: f.y + f.h, w: f.w, h: d } : f.s === 'b' ? { x: f.x, y: f.y - d, w: f.w, h: d } : f.s === 'l' ? { x: f.x + f.w, y: f.y, w: d, h: f.h } : { x: f.x - d, y: f.y, w: d, h: f.h };
    for (const map of ['forest', 'snow', 'desert', 'city']) for (const seed of [11, 22, 33]) {
      selectedMap = map; pendingSlot = 1; showScreen(null); newGame(); genWorld(seed * 7919);
      for (const q of blds) {
        for (const f of q.furn) {
          if (f.s !== 'b' || FURN[f.k][2] === 'free' || !FURN34.PIECES[f.k]) continue;
          o.sul++; if (rise(f) > 10) o.altos[f.k] = (o.altos[f.k] || 0) + 1;
        }
        if (q.theme === 'clinic') { o.clinicas++; if (q.furn.some(f => f.room === q.rooms[0] && f.k === 'table')) o.mesaSolta++; }
        for (const rm of q.rooms) {
          o.comodos++;
          const f = q.furn.filter(z => z.room === rm);
          if (rm.k === 'bathroom') {
            o.banheiros++;
            const t = f.filter(z => z.k === 'toilet'), p = f.filter(z => z.k === 'sink');
            if (!t.length) o.semVaso++; if (!p.length) o.semPia++;
            if (t.some(a => p.some(c => rectGap(a, c) < 12))) o.colados++;
          }
          if (rm.k === 'kitchen') { const s = f.find(z => z.k === 'stove'); if (s) { o.cozinhas++; if (s.s === 't') o.fogaoFundo++; } }
          for (const h of f.filter(z => z.k === 'fireplace')) { o.lareiras++; if (q.furn.some(z => z !== h && rectsHit(front(h, 8), z, 0))) o.tapadas++; }
          const rugs = (rm.deco || []).filter(d => /^(rug|pelt|mat|milmark)$/.test(d.t));
          if (rugs.some((a, i) => rugs.some((c, j) => j > i && rectsHit(a, c, 0)))) o.tapetes++;
        }
      }
    }
    return o;
  });
  console.log(JSON.stringify(r));
  ok(r.sul > 500 && !Object.keys(r.altos).length, 'nenhum movel alto na parede sul (' + r.sul + ' pecas baixas no sul) ' + JSON.stringify(r.altos));
  ok(r.banheiros > 500 && r.colados / r.banheiros < .08, 'pia longe do vaso (coladas: ' + r.colados + ' de ' + r.banheiros + ')');
  ok(r.semPia / r.banheiros < .01 && r.semVaso / r.banheiros < .01, 'banheiro com pia e vaso (sem pia ' + r.semPia + ', sem vaso ' + r.semVaso + ')');
  ok(r.lareiras > 100 && r.tapadas / r.lareiras < .03, 'frente da lareira livre (tapadas: ' + r.tapadas + ' de ' + r.lareiras + ')');
  ok(!r.tapetes, 'tapetes nao se sobrepoem (' + r.tapetes + ' comodos)');
  ok(r.clinicas > 10 && !r.mesaSolta, 'sala de espera da clinica sem mesa solta (' + r.mesaSolta + ')');
  ok(r.cozinhas > 200 && r.fogaoFundo / r.cozinhas > .7, 'fogao na parede do fundo (' + r.fogaoFundo + '/' + r.cozinhas + ')');

  /* save com a arrumacao antiga: sem `il`, itens e moveis quebrados em posicoes que nao existem mais, jogador em cima de um movel */
  const s = await pg.evaluate(() => {
    const out = [];
    for (const [map, seed] of [['forest', 3], ['city', 13]]) {
      localStorage.clear(); selectedMap = map; pendingSlot = 1; showScreen(null); newGame(); worldSeed = seed * 7919; genWorld(worldSeed); state = 'play'; curSlot = 1; zombies.length = 0;
      const o = { map };
      saveGame(); const novo = JSON.parse(localStorage.getItem(slotKey(1))); o.marca = novo.il === INT_LAYOUT;
      const list = () => JSON.stringify(items.map(i => [i.t, Math.round(i.x), Math.round(i.y)]));
      continueGame(1); const a = list(); saveGame(); continueGame(1); o.novoIgual = a === list();

      const d = JSON.parse(localStorage.getItem(slotKey(1))); delete d.il;
      const inside = (x, y) => blds.find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h);
      let n = 0;
      for (const it of d.items) {   // joga os itens de casa em posicoes ao acaso dentro do mesmo comodo (como se os moveis tivessem mudado)
        const q = inside(it[1], it[2]); if (!q || !it[3] || !it[3].h) continue;
        const rm = q.rooms.find(z => it[1] >= z.x && it[1] <= z.x + z.w && it[2] >= z.y && it[2] <= z.y + z.h); if (!rm) continue;
        n++; it[1] = Math.round(rm.x + 2 + (n * 37) % Math.max(1, rm.w - 4)); it[2] = Math.round(rm.y + 2 + (n * 23) % Math.max(1, rm.h - 4));
      }
      const quebrados = [];
      d.br = [];
      blds.forEach((q, i) => { if (i % 3 || !q.furn.length) return; const f = q.furn[0]; d.br.push('m:' + i + ',' + (Math.round(f.x) + 7) + ',' + (Math.round(f.y) + 3) + ',' + f.k); quebrados.push([i, f.k, q.furn.filter(z => z.k === f.k).length]); });
      const q0 = blds.find(z => z.furn.length > 1), f0 = q0.furn[1]; d.P.x = f0.x + f0.w / 2; d.P.y = f0.y + f0.h / 2; d.inVeh = -1;
      localStorage.setItem(slotKey(1), JSON.stringify(d));
      continueGame(1);
      o.movidos = n;
      o.tipos = JSON.stringify(d.items.map(i => i[0]).sort()) === JSON.stringify(items.map(i => i.t).sort());
      o.inalc = 0; o.hItens = 0; o.foraLoot = 0;
      for (const q of blds) {
        const pts = intFloorPoints(q);
        for (const it of items) {
          if (!inside(it.x, it.y) || inside(it.x, it.y) !== q) continue;
          if (!pts.some(p => Math.hypot(p.x - it.x, p.y - it.y) < 24)) o.inalc++;
          if (it.h) { o.hItens++; if (!q.furn.some(f => f.loot && Math.abs(it.x - f.x - f.w / 2) <= 4 && Math.abs(it.y - f.y - f.h / 2) <= 3)) o.foraLoot++; }
        }
      }
      o.quebrados = quebrados.length;
      o.voltaram = quebrados.filter(([i, k, antes]) => blds[i].furn.filter(z => z.k === k).length !== antes - 1).length;
      o.preso = blds.some(q => q.furn.some(f => Math.hypot(Math.max(f.x - P.x, 0, P.x - f.x - f.w), Math.max(f.y - P.y, 0, P.y - f.y - f.h)) < P.r - .5));
      const c = list(); saveGame(); continueGame(1); o.estavel = c === list();
      out.push(o);
    }
    return out;
  });
  for (const o of s) {
    console.log(JSON.stringify(o));
    ok(o.marca && o.novoIgual, o.map + ': save novo leva a marca e nao e mexido ao carregar');
    ok(o.movidos > 100 && o.tipos && !o.inalc && o.foraLoot / o.hItens < .03, o.map + ': save antigo, itens continuam, alcancaveis e nos moveis (fora ' + o.foraLoot + ' de ' + o.hItens + ')');
    ok(o.quebrados > 10 && !o.voltaram, o.map + ': movel quebrado continua quebrado (' + o.voltaram + ' voltaram de ' + o.quebrados + ')');
    ok(!o.preso && o.estavel, o.map + ': jogador nao fica preso em movel e o save migrado fica estavel');
  }
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
