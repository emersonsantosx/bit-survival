/* Veiculos em visao 3/4 (js/49), nos 4 tipos:
   - o desenho cabe no quadro em todas as direcoes e quem esta dentro aparece (motorista e passageiro), inclusive no carro fechado;
   - o destruido fica mais escuro; o sprite guardado nao e gerado de novo e as direcoes vizinhas sao adiantadas aos poucos;
   - na ordem de profundidade: quem esta atras (norte) fica coberto, quem esta na frente (sul) aparece, e item na frente nunca some;
   - farois: os dois aparecem de lado e de frente, de costas para a camera nao aparecem; colisao, vida e save nao mudam.
   Uso: node tests/teste-veiculo-34.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    const dif = (a, b) => { let n = 0; for (let i = 0; i < a._px.length; i += 4) if (Math.abs(a._px[i] - b._px[i]) + Math.abs(a._px[i + 1] - b._px[i + 1]) + Math.abs(a._px[i + 2] - b._px[i + 2]) + Math.abs(a._px[i + 3] - b._px[i + 3]) > 40) n++; return n; };
    const media = s => { let t = 0, n = 0; for (let i = 0; i < s._px.length; i += 4) if (s._px[i + 3] === 255) { t += s._px[i] + s._px[i + 1] + s._px[i + 2]; n++; } return t / n / 3; };
    const o = { tipos: [] };
    for (const kind of ['car', 'atv', 'sled', 'buggy']) {
      const t = { kind, cortado: 0, mot: 1e9, pas: 1e9, passMax: 0 };
      for (let d = 0; d < 64; d += 4) {
        const a = d / 64 * Math.PI * 2, cheio = { driver: skinLook(0), pass: skinLook(4), occ: 1, loot: 1 };
        const s = VEH34.render(kind, '#4a6a9a', a, cheio);
        for (let x = 0; x < VEH34.SW; x++) for (const y of [0, VEH34.SH - 1]) if (s._px[(y * VEH34.SW + x) * 4 + 3]) t.cortado++;
        for (let y = 0; y < VEH34.SH; y++) for (const x of [0, VEH34.SW - 1]) if (s._px[(y * VEH34.SW + x) * 4 + 3]) t.cortado++;
        const vazio = VEH34.render(kind, '#4a6a9a', a, {}), um = VEH34.render(kind, '#4a6a9a', a, { driver: skinLook(0) });
        const dois = VEH34.render(kind, '#4a6a9a', a, { driver: skinLook(0), pass: skinLook(4) });
        if (d >= 4 && d <= 28) t.mot = Math.min(t.mot, dif(vazio, um));   // virado para a camera (rumo sul e vizinhos)
        t.passMax = Math.max(t.passMax, dif(um, dois));
      }
      t.vivo = media(VEH34.render(kind, '#4a6a9a', .7, {})); t.morto = media(VEH34.render(kind, '#4a6a9a', .7, { dead: 1 }));
      o.tipos.push(t);
    }
    // cache e adiantamento
    VEH34.cache.clear();
    const a = VEH34.sprite('car', '#123456', 0, {}), m1 = VEH34.made;
    o.cache = VEH34.sprite('car', '#123456', 0, {}) === a && VEH34.made === m1;
    for (let i = 0; i < 200; i++) VEH34.warm([{ kind: 'car', col: '#123456', face: 0, o: {}, reach: 32 }]);
    o.aquecidos = [...VEH34.cache.keys()].filter(k => k.startsWith('car|#123456')).length;
    const m2 = VEH34.made; for (let i = 0; i < 64; i++) VEH34.sprite('car', '#123456', i / 64 * 6.283, {});
    o.semGerar = VEH34.made - m2;
    // farois
    o.farois = [0, Math.PI / 2, Math.PI * 1.5].map(f => { selectedMap = 'city'; return VEH34.lampDots({ face: f }).length; });
    // ordem de profundidade na tela, nos 4 mapas
    o.mapas = [];
    for (const map of ['forest', 'snow', 'desert', 'city']) {
      localStorage.clear(); selectedMap = map; pendingSlot = 1; showScreen(null); newGame(); state = 'play'; weather = 'none'; weatherTimer = 99999;
      zombies.length = 0; animals.length = 0; T = ((12 - START_HOUR + 24) % 24) / 24 * DAY_SECONDS;
      const v = vehicles[0]; vehicles.length = 0; vehicles.push(v);
      const far = q => Math.hypot(q.x - v.x, q.y - v.y) > 220;
      trees = trees.filter(far); rocks = rocks.filter(far); decorations = decorations.filter(far); items = items.filter(far); blds.length = 0; walls.length = 0;
      Object.assign(v, { face: 0, spd: 0, driverId: null, passId: null, looted: true, destroyed: false, dying: false, hp: v.maxHp });
      P.inside = null; P.inVehicle = null; const hp = v.hp, pos = v.x + ',' + v.y, col = vehicleOverlap(v);
      const ordem = [], d0 = window.drawVehicleBody, h0 = window.human, t0 = window.drawItem;
      window.drawVehicleBody = q => { ordem.push('veiculo'); d0(q); };
      window.human = function (x, y) { if (Math.abs(y - P.y) < .5 && Math.abs(x - P.x) < .5) ordem.push('jogador'); return h0.apply(this, arguments); };
      window.drawItem = function (it) { if (it._t) ordem.push('item'); return t0.apply(this, arguments); };
      const roda = py => { ordem.length = 0; P.x = v.x; P.y = py; render(); return ordem.join(); };
      const m = { map, atras: roda(v.y - 12), frente: roda(v.y + 16) };
      items.push({ x: v.x + 4, y: v.y + 6, type: 'wood', n: 1, _t: 1 }); ordem.length = 0; P.x = v.x - 90; P.y = v.y - 40; render();
      m.item = ordem.slice(ordem.lastIndexOf('veiculo')).includes('item');
      m.igual = v.hp === hp && v.x + ',' + v.y === pos && vehicleOverlap(v) === col;
      saveGame(); const sv = JSON.stringify(localStorage); m.save = !/_wst|_px|_water/.test(sv);
      window.drawVehicleBody = d0; window.human = h0; window.drawItem = t0;
      o.mapas.push(m);
    }
    return o;
  });
  for (const t of r.tipos) {
    ok(t.cortado === 0, t.kind + ': o desenho cabe no quadro em todas as direcoes');
    ok(t.mot >= 8, t.kind + ': o motorista aparece quando o veiculo esta virado para a camera (' + t.mot + ' pixels mudam)');
    ok(t.passMax >= 8, t.kind + ': o passageiro tambem aparece (' + t.passMax + ' pixels)');
    ok(t.morto < t.vivo * .75, t.kind + ': destruido fica mais escuro (' + t.morto.toFixed(0) + ' contra ' + t.vivo.toFixed(0) + ')');
  }
  ok(r.cache, 'sprite guardado nao e gerado de novo');
  ok(r.aquecidos === 64 && r.semGerar === 0, 'as 64 direcoes sao adiantadas aos poucos (' + r.aquecidos + ')');
  ok(r.farois[0] === 2 && r.farois[1] === 2 && r.farois[2] === 0, 'farois: de lado (leste/oeste) 2, de frente 2, de costas nenhum (' + r.farois.join('/') + ')');
  for (const m of r.mapas) {
    ok(m.atras === 'jogador,veiculo', m.map + ': quem esta atras do veiculo e desenhado antes dele (' + m.atras + ')');
    ok(m.frente === 'veiculo,jogador', m.map + ': quem esta na frente aparece por cima (' + m.frente + ')');
    ok(m.item, m.map + ': item na frente do veiculo nao some embaixo dele');
    ok(m.igual, m.map + ': desenhar nao muda posicao, vida nem colisao');
    ok(m.save, m.map + ': nada do desenho vai para o save');
  }
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
