/* Cidade, desenho 5: igrejas (js/61), delegacias (js/61) e pracas variadas (js/62). O desenho 4 (mundos criados antes) continua identico.
   Uso: node tests/teste-cidade-igrejas-pracas.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    const hash = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h).join('|') + '#' + trees.length + '#' + rocks.length + '#' + decorations.filter(d => d.type !== 'billboard' && d.type !== 'pt').length + '#' + vehicles.length + '#' + cityGardens.length);
    const o = {};
    o.d4 = {}; o.d4semNovos = true;
    for (const sd of [1, 3, 8, 22]) { worldSeed = +sd; cityLayoutSet(4); genWorld(+sd); o.d4[sd] = hash(); if (blds.some(q => q.type === 'church' || q.type === 'police') || cityPlazas.length) o.d4semNovos = false; }
    const S = { igrejas: [], delegacias: [], tipos: [], mundos: 0, igrejaSem: 0, delegSem: 0, semLigacao: 0, portasGrade: 0, municao: 0, armas: 0, semMunicao: 0, lootIgreja: 0, lootDeleg: 0, armaIgreja: 0, pracas: {}, semPraca: 0, quedaRedonda: true, semFonte: 0, arvCaminho: 0, coreto: 0, brinquedos: 0, parques: 0, horda: 0 };
    let hs8;
    for (const sd of [1, 3, 8, 22]) {
      worldSeed = sd; cityLayoutSet(5); genWorld(sd); S.mundos++; if (sd === 8) hs8 = hash();
      const n = {}; for (const q of blds) n[q.type] = (n[q.type] || 0) + 1;
      S.igrejas.push(n.church || 0); S.delegacias.push(n.police || 0); S.tipos.push(n);
      for (const q of blds) {
        if (q.type !== 'church' && q.type !== 'police') continue;
        const k = f => q.furn.filter(m => m.k === f).length;
        if (q.type === 'church' && !(k('altar') === 1 && k('pew') >= 4 && k('churchbell') === 1 && q.rooms.some(m => m.k === 'tower'))) S.igrejaSem++;
        if (q.type === 'police' && !(k('polcounter') === 1 && k('rack') >= 2 && k('bunk') >= 2 && k('toilet') >= 2 && ['police', 'cells', 'polarmory'].every(t => q.rooms.some(m => m.k === t)))) S.delegSem++;
        const keys = [{ x: q.doorX + q.door / 2, y: q.y + q.h - 14 }].concat(q.gaps.map(g => ({ x: g.x, y: g.y })));
        if (!intConnected(q, keys)) S.semLigacao++;
        S.portasGrade += q.doors.filter(d => d.bars).length;
        const its = items.filter(i => i.h && i.x > q.x && i.x < q.x + q.w && i.y > q.y && i.y < q.y + q.h);
        if (q.type === 'police') {
          const m = its.filter(i => i.t === 'ammo').length; S.municao += m; if (m < 4) S.semMunicao++;
          S.armas += its.filter(i => i.t === 'pistol' || i.t === 'shotgun' || i.t === 'smg' || i.t === 'rifle').length; S.lootDeleg += its.length;
        } else { S.lootIgreja += its.length; S.armaIgreja += its.filter(i => ['pistol', 'shotgun', 'smg', 'rifle', 'ammo'].includes(i.t)).length; }
      }
      const parques = cityBlocks.filter(q => q.zone === 'park' || q.zone === 'crash'); S.parques += parques.length;
      S.semPraca += parques.length - cityPlazas.length;
      for (const p of cityPlazas) {
        S.pracas[p.kind] = (S.pracas[p.kind] || 0) + 1;
        if (p.crash && p.kind !== 'round') S.quedaRedonda = false;
        if (p.kind === 'round' && !lakes.some(l => l.fountain && Math.hypot(l.cx - p.cx, l.cy - p.cy) < 2)) S.semFonte++;
        const tem = t => decorations.some(d => d.type === t && d.x > p.x && d.x < p.x + p.w && d.y > p.y && d.y < p.y + p.h);
        if (p.kind === 'gazebo' && tem('gazebo')) S.coreto++;
        if (p.kind === 'play' && tem('swing') && tem('slide') && tem('seesaw') && tem('carousel')) S.brinquedos++;
        S.arvCaminho += trees.filter(t => t.x > p.x && t.x < p.x + p.w && t.y > p.y && t.y < p.y + p.h && onCityPath(t.x, t.y)).length;
      }
    }
    worldSeed = 8; cityLayoutSet(5); genWorld(8); o.igual = hash() === hs8;
    // horda: perto de uma delegacia entram zumbis extras; longe de todas, nenhum
    const dp = blds.find(q => q.type === 'police'), antes = zombies.length;
    policeHorde(dp.x + dp.w / 2, dp.y + dp.h + 40, 400); S.horda = zombies.length - antes;
    const meio = zombies.length; policeHorde(-5000, -5000, 400); S.hordaLonge = zombies.length - meio;
    // o gerador nao consome o sorteio da cidade: mundo novo salva desenho 5 e recarrega igual
    localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; newGame(); state = 'play'; curSlot = 1;
    const volta = t => { const l = blds.filter(q => q.type === t && Math.hypot(q.x + q.w / 2 - P.x, q.y + q.h / 2 - P.y) > 700); return l.reduce((a, q) => a + zombies.filter(z => z.x > q.x - 110 && z.x < q.x + q.w + 110 && z.y > q.y - 110 && z.y < q.y + q.h + 110).length, 0) / l.length; };
    S.zDeleg = volta('police'); S.zIgreja = volta('church'); zombies.length = 0;
    const hb = () => h(blds.map(q => q.type + q.x + ',' + q.y + ',' + q.w + ',' + q.h + ':' + (q.furn || []).map(m => m.k + Math.round(m.x) + ',' + Math.round(m.y)).join(';')).join('|'));
    const h1 = hb(); saveGame(); S.marca = JSON.parse(localStorage.getItem(slotKey(1))).cl; continueGame(1); o.recarrega = hb() === h1;
    // desenha cada lugar novo sem erro
    for (const t of ['church', 'police']) { const q = blds.find(q => q.type === t); P.x = q.doorX + q.door / 2; P.y = q.y + q.h + 30; P.inside = null; update(.016); render(); P.y = q.y + q.h - 30; update(.016); render(); }
    for (const p of cityPlazas.slice(0, 8)) { P.x = p.cx; P.y = p.cy + 70; P.inside = null; update(.016); render(); }
    o.S = S; o.atual = CITY_LAYOUT;
    return o;
  });
  console.log(JSON.stringify(r));
  const S = r.S;
  const D4 = { 1: 4238528344, 3: 1053554785, 8: 4118617709, 22: 2562587169 };   // desenho 4 (so o layout; a quantidade de itens ficou de fora porque o loot muda de versao para versao e o save guarda os itens)
  ok(Object.keys(D4).every(k => r.d4[k] === D4[k]) && r.d4semNovos, 'desenho 4 (mundos criados antes do 5) continua identico, sem igreja, delegacia nem praca nova');
  ok(S.igrejas.every(n => n === 7) && S.delegacias.every(n => n === 7), '7 igrejas e 7 delegacias por cidade (' + S.igrejas + ' / ' + S.delegacias + ')');
  ok(S.tipos.every(n => 7 < n.house && 7 < n.shop && 7 < n.office && 7 < n.clinic && 7 >= (n.mil || 0)), 'nem mais comuns que casa, loja, escritorio e clinica, nem mais raras que a base militar');
  ok(S.igrejaSem === 0, 'toda igreja tem altar, bancos, sino e sala da torre (' + S.igrejaSem + ' sem)');
  ok(S.delegSem === 0, 'toda delegacia tem recepcao, celas e sala de armas (' + S.delegSem + ' sem)');
  ok(S.semLigacao === 0, 'da para andar da porta ate todas as salas (' + S.semLigacao + ' sem ligacao)');
  ok(S.portasGrade >= 56, 'celas com porta de grade (' + S.portasGrade + ')');
  ok(S.semMunicao === 0 && S.armas >= 28, 'delegacia tem municao e armas (' + S.municao + ' municoes, ' + S.armas + ' armas)');
  ok(S.armaIgreja === 0 && S.lootIgreja / 28 < S.lootDeleg / 28, 'igreja com loot leve e sem armas (' + S.lootIgreja + ' itens contra ' + S.lootDeleg + ' nas delegacias)');
  ok(S.zDeleg >= 6 && S.zDeleg > S.zIgreja + 3, 'delegacias com mais zumbis (' + S.zDeleg.toFixed(1) + ' em volta de cada uma, contra ' + S.zIgreja.toFixed(1) + ' nas igrejas)');
  ok(S.horda > 0 && S.hordaLonge === 0, 'a horda reforca perto de delegacia (' + S.horda + ' extras)');
  ok(S.semPraca === 0 && ['round', 'diag', 'gazebo', 'play'].every(k => S.pracas[k] > 0), 'todo parque tem uma praca e os quatro desenhos aparecem ' + JSON.stringify(S.pracas));
  ok(S.quedaRedonda && S.semFonte === 0, 'praca redonda tem fonte e a da queda e sempre redonda');
  ok(S.coreto === S.pracas.gazebo && S.brinquedos === S.pracas.play, 'coreto e parquinho completos');
  ok(S.arvCaminho === 0, 'nenhuma arvore em cima de caminho de praca (' + S.arvCaminho + ')');
  ok(r.igual, 'mesma semente gera o mesmo mundo');
  ok(S.marca === r.atual && r.recarrega, 'mundo novo salva o desenho atual e recarrega igual');
  ok(errs.length === 0, 'sem erros de JS (' + errs.join('|') + ')');
  await b.close(); console.log(bad ? '\n' + bad + ' falha(s)' : '\nTodos os testes passaram'); process.exit(bad ? 1 : 0);
})();
