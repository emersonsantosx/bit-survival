/* Cidade, desenho 10: hospitais (js/84) com enfermaria, centro cirurgico, farmacia, consultorio, almoxarifado, recepcao e ambulancia na frente.
   O desenho 9 (mundos criados antes) continua identico.
   Uso: node tests/teste-hospital.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    const hash = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h + ':' + (q.furn || []).map(m => m.k + Math.round(m.x) + ',' + Math.round(m.y)).join(';')).join('|') + '#' + trees.length + '#' + rocks.length + '#' + decorations.length + '#' + vehicles.map(v => v.x + ',' + v.y).join(';') + '#' + items.map(i => i.t + i.x + ',' + i.y).join(';') + '#' + cityPaint.length);
    const o = { d9: {}, d9limpo: true };
    for (const sd of [1, 8, 22]) {
      worldSeed = sd; cityLayoutSet(9); genWorld(sd); o.d9[sd] = hash();
      if (blds.some(q => q.type === 'hospital') || decorations.some(d => d.type === 'ambul' || d.type === 'hsign')) o.d9limpo = false;
    }
    const S = { hosp: [], escolas: [], mercados: [], semSalas: 0, semMoveis: 0, semLigacao: 0, semAmbul: 0, nadaNaFrente: 0, medico: [], armas: 0 };
    let hs;
    for (const sd of [1, 3, 8, 22]) {
      worldSeed = sd; cityLayoutSet(10); genWorld(sd); if (sd === 8) hs = hash();
      const L = blds.filter(q => q.type === 'hospital'); S.hosp.push(L.length);
      S.escolas.push(blds.filter(q => q.type === 'school').length); S.mercados.push(blds.filter(q => q.type === 'market').length);
      for (const q of L) {
        const k = f => q.furn.filter(m => m.k === f).length, sala = t => q.rooms.filter(m => m.k === t).length;
        if (!['hcorr', 'hrec', 'hward', 'hsurg', 'hpharm', 'htriage', 'hstore'].every(t => sala(t) === 1)) S.semSalas++;
        if (!(k('hbed') >= 4 && k('optable') === 1 && k('medcab') >= 4 && k('medshelf') >= 2 && k('reception') === 1 && k('seats') >= 2 && k('gurney') >= 1)) S.semMoveis++;
        const keys = [{ x: q.doorX + q.door / 2, y: q.y + q.h - 14 }].concat(q.gaps.map(g => ({ x: g.x, y: g.y })));
        if (!intConnected(q, keys)) S.semLigacao++;
        const its = items.filter(i => i.h && i.x > q.x && i.x < q.x + q.w && i.y > q.y && i.y < q.y + q.h);
        S.medico.push(its.filter(i => i.t === 'medkit' || i.t === 'bandage').length);
        S.armas += its.filter(i => ['pistol', 'shotgun', 'smg', 'rifle', 'ammo', 'axe', 'katana', 'arrows', 'bat'].includes(i.t)).length;
        const f = q.y + q.h, frente = d => d.x > q.x && d.x < q.x + q.w && d.y > f && d.y < f + 60;
        if (decorations.filter(d => d.type === 'ambul' && frente(d)).length !== 1) S.semAmbul++;
        S.nadaNaFrente += trees.filter(frente).length + rocks.filter(frente).length + decorations.filter(d => d.type === 'lamp' && frente(d)).length;
      }
    }
    worldSeed = 8; cityLayoutSet(10); genWorld(8); o.igual = hash() === hs;
    // salvar e continuar mantem o hospital
    localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; newGame(); state = 'play'; curSlot = 1; zombies.length = 0;
    const hb = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h + ':' + (q.furn || []).map(m => m.k + Math.round(m.x) + ',' + Math.round(m.y)).join(';')).join('|'));
    const h1 = hb(); saveGame(); o.marca = JSON.parse(localStorage.getItem(slotKey(1))).cl; continueGame(1); o.recarrega = hb() === h1;
    // a ambulancia bloqueia a passagem
    const amb = decorations.find(d => d.type === 'ambul');
    rebuildSolidGrid();
    o.solida = !!amb && [-14, 0, 14].every(dx => { const e = { x: amb.x + dx, y: amb.y - 6 }; pushOut(e, 6); return Math.hypot(e.x - amb.x - dx, e.y - amb.y + 6) > 3; });
    // dormir num leito a noite
    const q = blds.find(q => q.type === 'hospital'), bed = q.furn.find(m => m.k === 'hbed');
    zombies.length = 0; T = DAY_SECONDS * .7; P.x = bed.x + bed.w / 2; P.y = bed.y + bed.h + 9; P.inside = q; update(.016); zombies.length = 0;
    const sp = findSleepSpot(); if (sp) trySleep(sp); o.dorme = !!P.sleeping;
    render(); wakeUp(true); o.acorda = !P.sleeping && wakeSpotOk(P.x, P.y);
    // desenha por fora, por dentro, atras (telhado), de noite, sem erro
    for (const [dx, dy, t] of [[0, 50, .2], [0, -40, .2], [0, -135, .2], [0, -q.h - 16, .2], [60, 50, .62]]) { T = DAY_SECONDS * t; weather = 'snow'; wxF = 1; weatherTimer = 200; P.x = q.doorX + q.door / 2 + dx; P.y = q.y + q.h + dy; P.inside = null; zombies.length = 0; update(.016); render(); }
    o.S = S;
    return o;
  });
  console.log(JSON.stringify(r));
  const S = r.S;
  const D9 = { 1: 2338308695, 8: 4010360884, 22: 457827421 };
  ok(Object.keys(D9).every(k => r.d9[k] === D9[k]) && r.d9limpo, 'desenho 9 (mundos criados antes) continua identico, sem hospital nem ambulancia');
  ok(S.hosp.every(n => n === 3), '3 hospitais por cidade (' + S.hosp + ')');
  ok(S.escolas.every(n => n === 6) && S.mercados.every(n => n === 7), 'sem tirar escola (' + S.escolas + ') nem mercado (' + S.mercados + ')');
  ok(!S.semSalas && !S.semMoveis, 'todo hospital tem enfermaria, centro cirurgico, farmacia, consultorio, almoxarifado e recepcao mobiliados');
  ok(!S.semLigacao, 'da porta se chega a todas as salas');
  ok(!S.semAmbul && !S.nadaNaFrente, 'ambulancia na frente, sem arvore, pedra ou poste no caminho');
  ok(r.solida, 'a ambulancia bloqueia a passagem');
  ok(S.medico.every(n => n >= 9), 'muito remedio em cada hospital (' + S.medico + ')');
  ok(!S.armas, 'hospital nao guarda arma nem municao');
  ok(r.dorme && r.acorda, 'da para dormir no leito e acordar do lado dele');
  ok(r.igual, 'a mesma semente gera a mesma cidade');
  ok(r.marca === 10 && r.recarrega, 'salvar e continuar mantem o hospital e os moveis');
  ok(!errs.length, 'sem erros de pagina ' + errs.slice(0, 3).join(' | '));
  console.log(bad ? 'FALHOU: ' + bad : 'PASSOU'); await b.close(); process.exit(bad ? 1 : 0);
})();
