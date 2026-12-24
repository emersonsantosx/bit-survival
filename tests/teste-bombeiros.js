/* Cidade, desenho 11: quarteis dos bombeiros (js/85) com garagem e caminhao, dormitorio, sala de equipamento e copa.
   Os desenhos 9 e 10 (mundos criados antes) continuam identicos.
   Uso: node tests/teste-bombeiros.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    const o = { antigo: {}, limpo: true };
    for (const d of [9, 10]) for (const sd of [1, 8, 22]) {
      worldSeed = sd; cityLayoutSet(d); genWorld(sd); o.antigo[d + ':' + sd] = hash();
      if (blds.some(q => q.type === 'firehouse') || decorations.some(x => x.type === 'fbay' || x.type === 'fflag')) o.limpo = false;
    }
    const S = { quartel: [], hosp: [], escolas: [], mercados: [], semSalas: 0, semMoveis: 0, semLigacao: 0, semPatio: 0, nadaNaFrente: 0, machado: [], resgate: 0, armas: 0 };
    let hs;
    for (const sd of [1, 3, 8, 22]) {
      worldSeed = sd; cityLayoutSet(11); genWorld(sd); if (sd === 8) hs = hash();
      const n = t => blds.filter(q => q.type === t).length;
      S.quartel.push(n('firehouse')); S.hosp.push(n('hospital')); S.escolas.push(n('school')); S.mercados.push(n('market'));
      for (const q of blds.filter(q => q.type === 'firehouse')) {
        const k = f => q.furn.filter(m => m.k === f).length, sala = t => q.rooms.filter(m => m.k === t).length;
        if (!['fgar', 'fgear', 'fdorm', 'fmess'].every(t => sala(t) === 1)) S.semSalas++;
        if (!(k('firetruck') === 1 && k('gear') >= 1 && k('axerack') >= 1 && k('hoserack') >= 1 && k('bunk') >= 2 && k('stove') === 1 && k('table') >= 1)) S.semMoveis++;
        const keys = [{ x: q.doorX + q.door / 2, y: q.y + q.h - 14 }].concat(q.gaps.map(g => ({ x: g.x, y: g.y })));
        if (!intConnected(q, keys)) S.semLigacao++;
        const its = items.filter(i => i.h && i.x > q.x && i.x < q.x + q.w && i.y > q.y && i.y < q.y + q.h), c = t => its.filter(i => i.t === t).length;
        S.machado.push(c('axe'));
        if (c('flashlight') && c('medkit') && c('bandage') && c('backpack')) S.resgate++;
        S.armas += its.filter(i => ['pistol', 'shotgun', 'smg', 'rifle', 'ammo', 'katana', 'arrows'].includes(i.t)).length;
        const f = q.y + q.h, frente = d => d.x > q.x && d.x < q.x + q.w && d.y > f && d.y < f + 60;
        if (decorations.filter(d => d.type === 'fbay' && frente(d)).length !== 2 || decorations.filter(d => d.type === 'fflag' && frente(d)).length !== 1) S.semPatio++;
        S.nadaNaFrente += trees.filter(frente).length + rocks.filter(frente).length + decorations.filter(d => d.type === 'lamp' && frente(d)).length;
      }
    }
    worldSeed = 8; cityLayoutSet(11); genWorld(8); o.igual = hash() === hs;
    // salvar e continuar mantem o quartel
    localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; newGame(); state = 'play'; curSlot = 1; zombies.length = 0;
    const hb = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h + ':' + (q.furn || []).map(m => m.k + Math.round(m.x) + ',' + Math.round(m.y)).join(';')).join('|'));
    const h1 = hb(); saveGame(); o.marca = JSON.parse(localStorage.getItem(slotKey(1))).cl; continueGame(1); o.recarrega = hb() === h1;
    // o caminhao bloqueia a passagem
    let q = blds.find(q => q.type === 'firehouse');
    const tr = q.furn.find(m => m.k === 'firetruck'); rebuildSolidGrid();
    const e = { x: tr.x + tr.w / 2, y: tr.y + tr.h / 2 }; pushOut(e, 6); o.solido = Math.hypot(e.x - tr.x - tr.w / 2, e.y - tr.y - tr.h / 2) > 3;
    // dormir no beliche a noite
    const bed = q.furn.find(m => m.k === 'bunk');
    zombies.length = 0; T = DAY_SECONDS * .7; P.x = bed.x + bed.w / 2; P.y = bed.y + bed.h + 9; P.inside = q; update(.016); zombies.length = 0;
    const sp = findSleepSpot(); if (sp) trySleep(sp); o.dorme = !!P.sleeping;
    render(); wakeUp(true); o.acorda = !P.sleeping && wakeSpotOk(P.x, P.y);
    // desenha por fora, por dentro, atras (telhado), de noite, sem erro
    q = blds.find(q => q.type === 'firehouse');
    for (const [dx, dy, t] of [[0, 50, .2], [0, -40, .2], [0, -135, .2], [0, -q.h - 16, .2], [60, 50, .62]]) { T = DAY_SECONDS * t; weather = 'snow'; wxF = 1; weatherTimer = 200; P.x = q.doorX + q.door / 2 + dx; P.y = q.y + q.h + dy; P.inside = null; zombies.length = 0; update(.016); render(); }
    o.S = S;
    return o;
  });
  console.log(JSON.stringify(r));
  const S = r.S;
  const ANTES = { '9:1': 2338308695, '9:8': 4010360884, '9:22': 457827421, '10:1': 781000128, '10:8': 3053250731, '10:22': 1434852056 };
  ok(Object.keys(ANTES).every(k => r.antigo[k] === ANTES[k]) && r.limpo, 'desenhos 9 e 10 (mundos criados antes) continuam identicos, sem quartel');
  ok(S.quartel.every(n => n === 4), '4 quarteis por cidade (' + S.quartel + ')');
  ok(S.hosp.every(n => n === 3) && S.escolas.every(n => n === 6) && S.mercados.every(n => n === 7), 'sem tirar hospital (' + S.hosp + '), escola (' + S.escolas + ') nem mercado (' + S.mercados + ')');
  ok(!S.semSalas && !S.semMoveis, 'todo quartel tem garagem com caminhao, dormitorio, equipamento e copa mobiliados');
  ok(!S.semLigacao, 'da porta se chega a todas as salas');
  ok(!S.semPatio && !S.nadaNaFrente, 'patio com as faixas e a bandeira, sem arvore, pedra ou poste na saida');
  ok(r.solido, 'o caminhao bloqueia a passagem');
  ok(S.machado.every(n => n >= 2) && S.resgate === S.machado.length, 'machado e material de resgate em todo quartel (' + S.machado + ')');
  ok(!S.armas, 'quartel nao guarda arma de fogo nem municao');
  ok(r.dorme && r.acorda, 'da para dormir no beliche e acordar do lado dele');
  ok(r.igual, 'a mesma semente gera a mesma cidade');
  ok(r.marca >= 11 && r.recarrega, 'salvar e continuar mantem o quartel e os moveis');
  ok(!errs.length, 'sem erros de pagina ' + errs.slice(0, 3).join(' | '));
  console.log(bad ? 'FALHOU: ' + bad : 'PASSOU'); await b.close(); process.exit(bad ? 1 : 0);
})();
