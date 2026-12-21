/* Altura dos prédios (3/4): cada tipo tem uma altura de parede (bldFH). A faixa da porta (13 px) fica igual; andares e parede extra sobem por cima,
   o telhado sobe junto, e quem está atrás de um prédio alto aparece pelo telhado translúcido. Fase 2: equipamentos de telhado em 3/4, parapeito, sacadas, escada de incêndio.
   Uso: node tests/teste-altura-predios.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 900, height: 480 } })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const o = { mapas: [] };
    for (const map of ['city', 'forest', 'desert', 'snow']) {
      localStorage.clear(); selectedMap = map; pendingSlot = 1; showScreen(null); newGame(); state = 'play'; weather = 'none'; weatherTimer = 99999;
      T = ((12 - START_HOUR + 24) % 24) / 24 * DAY_SECONDS; zombies.length = 0; animals.length = 0;
      const por = {}; for (const q of blds) { (por[q.type] = por[q.type] || []).push(bldFH(q)); }
      o.mapas.push({ map, por, n: new Set(blds.map(q => bldFH(q))).size });
    }
    /* cidade: alturas por tipo */
    localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; showScreen(null); newGame(); state = 'play'; weather = 'none'; weatherTimer = 99999; zombies.length = 0; animals.length = 0;
    T = ((12 - START_HOUR + 24) % 24) / 24 * DAY_SECONDS;
    const ap = blds.filter(q => q.type === 'apartment').sort((a, c) => c.floors - a.floors);
    const cabanaOuCasa = blds.find(q => q.type === 'house' && bldFH(q) <= 16);
    o.apartamento = ap.length ? { fh: bldFH(ap[0]), fl: ap[0].floors, pequeno: bldFH(ap[ap.length - 1]), flp: ap[ap.length - 1].floors } : null;
    o.casa = cabanaOuCasa ? bldFH(cabanaOuCasa) : null;
    const q = ap[0]; P.inside = null; P.x = q.x + q.w / 2; P.y = q.y + q.h + 40; for (let i = 0; i < 6; i++) update(.05); render();
    o.upAlto = q._fup ? q._fup.height : -1;
    o.telhadoSobe = q._ry === q.y - 6 - 12 - (q._topX || 0) - (bldFH(q) - 13);
    /* buraco: alguém atrás do prédio alto fica visível */
    P.inside = null; P.x = q.x + q.w / 2; P.y = q.y - 8; const comP = bldAtras(q).length; o.atrasP = comP;
    /* animal atras tambem ativa a translucidez (antes so jogador, aliado e zumbi) */
    P.y = q.y + q.h + 80; animals.length = 0; animals.push({ x: q.x + q.w / 2, y: q.y - 8, dead: false, kind: 'dog' });
    o.atrasAnimal = bldAtras(q).length;
    for (let i = 0; i < 12; i++) update(.05);
    o.ocultoAnimal = (q.roofOcc || 0) > .95;
    animals.length = 0; for (let i = 0; i < 12; i++) update(.05);
    o.atrasLonge = (() => { const px = P.x, py = P.y; P.y = q.y + q.h + 60; const n = bldAtras(q).length; P.x = px; P.y = py; return n; })();
    /* translucido: o fade sobe com alguem atras e desce quando sai (sem circulo) */
    P.x = q.x + q.w / 2; P.y = q.y - 8; for (let i = 0; i < 12; i++) update(.05);
    o.ocultoSobe = (q.roofOcc || 0) > .95;
    drawBldTop(q); drawBldBase(q); render();   // nao deve lancar
    P.y = q.y + q.h + 80; for (let i = 0; i < 12; i++) update(.05);
    o.ocultoDesce = (q.roofOcc || 0) < .02;
    /* fase 2: equipamentos de telhado em 3/4 e parede de cima com detalhes */
    o.altoTemTopo = q._look._tall === true && q._topX === 24;
    o.casaSemTopo = blds.filter(x => bldFH(x) <= 16).every(x => !x._look || x._look._tall !== true);
    o.casaSemBuraco = blds.filter(x => bldFH(x) <= 13).every(x => bldAtras(x).length === 0);
    /* dentro do prédio o telhado some e a parede de cima também */
    P.inside = q; P.x = q.x + q.w / 2; P.y = q.y + q.h / 2; for (let i = 0; i < 60; i++) update(.05);
    o.dentroSemTopo = q.roofA < .05;
    P.inside = null;
    return o;
  });
  for (const m of r.mapas) {
    const todos = Object.entries(m.por).every(([t, hs]) => hs.every(h => h >= 13 && h <= 61));
    ok(todos, m.map + ': todas as alturas entre 13 e 61 (' + Object.entries(m.por).map(([t, hs]) => t + ':' + Math.min(...hs) + '-' + Math.max(...hs)).join(' ') + ')');
  }
  ok(r.apartamento && r.apartamento.fh === 13 + 12 * (r.apartamento.fl - 1) && r.apartamento.fh > r.apartamento.pequeno || r.apartamento.fl === r.apartamento.flp, 'apartamento: 12 px por andar (' + JSON.stringify(r.apartamento) + ')');
  ok(r.casa >= 13 && r.casa <= 16, 'casa comum fica entre 13 e 16 px (' + r.casa + ')');
  ok(r.mapas.every(m => m.n >= 8), 'cada mapa tem pelo menos 8 alturas diferentes (' + r.mapas.map(m => m.n).join('/') + ')');
  ok(r.upAlto === r.apartamento.fh - 13, 'a parede de cima tem a altura que falta (' + r.upAlto + ')');
  ok(r.telhadoSobe, 'o telhado sobe junto com a parede');
  ok(r.atrasP === 1 && r.atrasLonge === 0, 'quem esta atras do prédio alto e detectado; longe, nao');
  ok(r.atrasAnimal === 1 && r.ocultoAnimal, 'animal atras do prédio alto ativa a translucidez');
  ok(r.ocultoSobe && r.ocultoDesce, 'prédio alto fica translucido com alguem atras e volta ao normal depois');
  ok(r.altoTemTopo && r.casaSemTopo, 'prédio alto ganha espaco para tanque, antena e chamine; casa comum nao');
  ok(r.casaSemBuraco, 'prédio baixo (13 px) nunca tem alguem atras escondido');
  ok(r.dentroSemTopo, 'dentro do prédio o telhado e a parede de cima somem');
  ok(errs.length === 0, 'sem erros na pagina ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
