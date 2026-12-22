/* Cidade, desenho 3 (js/52): arvores e adereços com lugar (calçada, lote, fora do caminho da porta), lote vazio vira terreno baldio,
   casa sem cerca ganha gramado e caminho na frente. Os desenhos 1 e 2 (saves antigos) continuam identicos.
   Uso: node tests/teste-cidade-lotes.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    const hash = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h).join('|') + '#' + trees.length + '#' + rocks.length + '#' + decorations.filter(d => d.type !== 'billboard' && d.type !== 'pt').length + '#' + vehicles.length);
    const o = {};
    // desenhos antigos preservados (impressoes tiradas antes da mudanca)
    const d1 = { 1: 3092982621, 3: 1816887777, 8: 4237977697, 22: 3270401363 }, d2 = { 1: 3452486745, 3: 2414179406, 8: 634690881, 22: 3326375688 };   // so o layout (a quantidade de itens fica de fora: o loot muda de versao e o save guarda os itens)
    o.d1 = true; o.d2 = true;
    for (const sd in d1) { worldSeed = +sd; cityLayoutSet(1); genWorld(+sd); if (hash() !== d1[sd]) o.d1 = false; cityLayoutSet(2); genWorld(+sd); if (hash() !== d2[sd]) o.d2 = false; }
    // desenho 3
    const lane = (x, y, q, a, c) => { const dc = q.doorX + q.door / 2, f = q.y + q.h; return Math.abs(x - dc) < a && y > f && y < f + c; };
    const S = { arvPorta: 0, decPorta: 0, rochaPorta: 0, arvDentro: 0, arvRua: 0, arvQuintal: 0, arvCaminho: 0, arvPoste: 0, arvJuntas: 0, vagos: 0, vagoSem: 0, vagoSemEntulho: 0, casas: 0, casaSemGrama: 0, casaSemCaminho: 0, arvores: 0, mundos: 0, antigoPorta: 0 };
    const hashes = [];
    for (const sd of [1, 3, 8, 22]) {
      worldSeed = sd; cityLayoutSet(2); genWorld(sd);   // desenho 2: so para mostrar o problema que existia
      for (const t of trees) for (const q of blds) if (lane(t.x, t.y, q, 24, 70)) { S.antigoPorta++; break; }
      cityLayoutSet(3); genWorld(sd); hashes.push(hash()); S.mundos++; S.arvores += trees.length;
      const lamps = decorations.filter(d => d.type === 'lamp');
      for (const t of trees) {
        for (const q of blds) if (lane(t.x, t.y, q, 24, 70)) { S.arvPorta++; break; }
        if (blds.some(q => Math.max(q.x - t.x, 0, t.x - (q.x + q.w)) ** 2 + Math.max(q.y - t.y, 0, t.y - (q.y + q.h)) ** 2 < 14 * 14)) S.arvDentro++;
        if (onCityRoad(t.x, t.y, 10)) S.arvRua++;
        if (cityYards.some(y => t.x > y.x && t.x < y.x + y.w && t.y > y.y && t.y < y.y + y.h)) S.arvQuintal++;
        if (cityPaths.some(p => t.x > p.x - 4 && t.x < p.x + p.w + 4 && t.y > p.y - 4 && t.y < p.y + p.h + 4)) S.arvCaminho++;
        if (lamps.some(l => Math.hypot(l.x - t.x, l.y - t.y) < 14)) S.arvPoste++;
      }
      for (let i = 0; i < trees.length; i++) for (let j = i + 1; j < trees.length; j++) if (Math.hypot(trees[i].x - trees[j].x, trees[i].y - trees[j].y) < 20) S.arvJuntas++;
      for (const d of decorations) { if (d.type === 'lamp' || d.type === 'billboard' || d.type === 'pt') continue;   // painel e postes da beira da rua (js/14) nao sao desta etapa
         for (const q of blds) if (lane(d.x, d.y, q, 24, 60)) { S.decPorta++; break; } }
      for (const rk of rocks) for (const q of blds) if (lane(rk.x, rk.y, q, 24, 70)) { S.rochaPorta++; break; }
      for (const bk of cityBlocks) {
        for (const L of bk.lots || []) {
          if (L.vago) {
            const gx0 = Math.max(bk.bx + 10, L.x - 6), gx1 = Math.min(bk.bx + bk.bw - 10, L.x + L.w + 6), gy0 = Math.max(bk.by + 10, L.y);
            if (gx1 - gx0 < 40 || L.front - gy0 < 40) continue;
            S.vagos++; const cx = (gx0 + gx1) / 2, cy = (gy0 + L.front) / 2;
            if (!inCityGarden(cx, cy)) S.vagoSem++;
            if (!rocks.some(rk => rk.x > gx0 && rk.x < gx1 && rk.y > gy0 && rk.y < L.front)) S.vagoSemEntulho++;
          } else if (bk.zone === 'res' && L.b && L.b.type === 'house' && !cityYards.some(y => L.b.x > y.x && L.b.x + L.b.w < y.x + y.w && L.b.y > y.y && L.b.y + L.b.h < y.y + y.h)) {
            S.casas++; const dc = L.b.doorX + L.b.door / 2, f = L.b.y + L.b.h;
            if (!inCityGarden(dc + 14, f + 20)) S.casaSemGrama++;
            if (!onCityPath(dc, f + 20)) S.casaSemCaminho++;
          }
        }
      }
    }
    worldSeed = 8; cityLayoutSet(3); genWorld(8); o.igual = hash() === hashes[2];
    o.S = S;
    // marcas no save: 3 no mundo novo, 2 e 1 continuam
    localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; showScreen(null); newGame(); state = 'play'; curSlot = 1; zombies.length = 0;
    o.novo3 = cityLayoutGet() === CITY_LAYOUT; saveGame(); const d = JSON.parse(localStorage.getItem(slotKey(1))); o.marca3 = d.cl === CITY_LAYOUT;
    const hb = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h).join('|') + '#' + trees.length + '#' + decorations.length);
    d.seed = 8; const ref = {};
    
    o.carrega = {};
    for (const lay of [1, 2, 3, 4]) {
      const dd = JSON.parse(JSON.stringify(d)); if (lay === 1) delete dd.cl; else dd.cl = lay; localStorage.setItem(slotKey(1), JSON.stringify(dd));
      continueGame(1); o.carrega[lay] = cityLayoutGet() === lay;
      saveGame(); o.carrega[lay] = o.carrega[lay] && JSON.parse(localStorage.getItem(slotKey(1))).cl === lay;
    }
    newGame(); o.depoisNovo = cityLayoutGet() === CITY_LAYOUT;
    return o;
  });
  console.log(JSON.stringify(r));
  const S = r.S;
  ok(r.d1 && r.d2, 'desenhos 1 e 2 (saves antigos) continuam identicos ao de antes');
  ok(S.antigoPorta > 15, 'no desenho 2 havia arvore na frente da porta (' + S.antigoPorta + ' nas 4 sementes): o problema existia');
  ok(S.arvPorta === 0 && S.decPorta === 0 && S.rochaPorta === 0, 'desenho 3: nada na frente da porta (arvore ' + S.arvPorta + ', adereco ' + S.decPorta + ', pedra ' + S.rochaPorta + ')');
  ok(S.arvDentro === 0 && S.arvRua === 0 && S.arvQuintal === 0 && S.arvCaminho === 0, 'arvores fora de predio, rua, quintal cercado e caminho (' + [S.arvDentro, S.arvRua, S.arvQuintal, S.arvCaminho] + ')');
  ok(S.arvPoste === 0 && S.arvJuntas === 0, 'arvores longe de poste e uma da outra (' + S.arvPoste + ', ' + S.arvJuntas + ')');
  ok(S.arvores / S.mundos > 350 && S.arvores / S.mundos < 900, 'quantidade de arvores razoavel (' + Math.round(S.arvores / S.mundos) + ' por cidade)');
  ok(S.vagos >= 5 && S.vagoSem === 0 && S.vagoSemEntulho / S.vagos < .1, 'lote vazio vira terreno baldio com mato e entulho (' + S.vagos + ' lotes, sem mato ' + S.vagoSem + ', sem entulho ' + S.vagoSemEntulho + ')');
  ok(S.casas > 50 && S.casaSemGrama / S.casas < .05 && S.casaSemCaminho / S.casas < .05, 'casa sem cerca tem gramado e caminho na frente (' + S.casas + ' casas, sem gramado ' + S.casaSemGrama + ', sem caminho ' + S.casaSemCaminho + ')');
  ok(r.igual, 'mesma semente gera o mesmo mundo');
  ok(r.novo3 && r.marca3 && r.carrega[1] && r.carrega[2] && r.carrega[3] && r.carrega[4] && r.depoisNovo, 'marca no save: mundo novo no desenho mais novo, saves com 1, 2, 3 e 4 voltam ao seu desenho e continuam (' + JSON.stringify(r.carrega) + ')');
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
