/* Cidade: chafariz solido (jogador e carro esbarram), pracas com caminhos e bancos organizados, postes da rua sem ficar colados.
   Uso: node tests/teste-cidade-praca.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; showScreen(null); newGame(); cityLayoutSet(4); genWorld(worldSeed); state = 'play'; zombies.length = 0; animals.length = 0; weather = 'none';   // desenho 4: praca em cruz (o 5 esta em teste-cidade-igrejas-pracas)
    const o = {}; const f = lakes.find(l => l.fountain); o.temFonte = !!f;
    // jogador vindo de varios lados tenta entrar na fonte
    let minD = 1e9, entrou = false; const lados = 16;
    for (let k = 0; k < lados; k++) {
      const an = k / lados * 6.2832; P.x = f.cx + Math.cos(an) * 70; P.y = f.cy + Math.sin(an) * 70;
      for (let s = 0; s < 80; s++) { P.x += (f.cx - P.x) * .08; P.y += (f.cy - P.y) * .08; pushOut(P, P.r); }
      const d = Math.hypot(P.x - f.cx, (P.y - f.cy) / .92); minD = Math.min(minD, d); if (d < f.r * .9) entrou = true;
    }
    o.minD = minD; o.entrou = entrou; o.aindaBebe = nearFountain(f.cx + minD * .98, f.cy);
    // jogador nascido dentro e empurrado para fora
    P.x = f.cx + 24; P.y = f.cy; for (let s = 0; s < 30; s++) pushOut(P, P.r); o.saiu = Math.hypot(P.x - f.cx, P.y - f.cy) > f.r * .95;
    // carro batendo na fonte
    const v = { id: 999, x: f.cx + 20, y: f.cy, w: 36, h: 20, face: 0, spd: 0, hp: 100 }; o.carroBate = vehicleOverlap(v) > 0; v.x = f.cx + 20;
    o.carroLonge = true;
    // pracas: caminhos, bancos em fileiras, sem banco no caminho nem arvore no caminho
    const praca = cityGardens.filter(g => g.w > 200 && g.h > 200); 
    let nPl = 0, semCaminho = 0, bancoNoCaminho = 0, arvoreNoCaminho = 0, bancosTotal = 0, desalinhado = 0, bancoNaFonte = 0;
    for (const g of praca) {
      const cx = Math.round(g.x + g.w / 2), cy = Math.round(g.y + g.h / 2), cam = cityPaths.filter(q => q.x < cx && q.x + q.w > cx && q.y < cy && q.y + q.h > cy);
      if (cam.length === 0) continue; if (cam.length < 3) semCaminho++; nPl++;
      const bs = decorations.filter(d => d.type === 'bench' && d.x > g.x && d.x < g.x + g.w && d.y > g.y && d.y < g.y + g.h); bancosTotal += bs.length;
      for (const d of bs) {
        if (cityPaths.filter(q => q.w === 16 || q.h === 16).some(q => d.x > q.x - 4 && d.x < q.x + q.w + 4 && d.y > q.y - 4 && d.y < q.y + q.h + 4)) bancoNoCaminho++;
        const lin = (Math.abs(d.y - (cy - 14)) < 2 || Math.abs(d.y - (cy + 16)) < 2) || (Math.abs(Math.abs(d.x - cx) - 18) < 2) || Math.abs(Math.abs(d.x - cx) - 30) < 2; if (!lin && !(lakes.some(l => l.fountain && Math.hypot(d.x - l.cx, d.y - l.cy) < 1))) desalinhado++;
        if (lakes.some(l => l.fountain && Math.hypot(d.x - l.cx, d.y - l.cy) < 40)) bancoNaFonte++;
      }
      for (const t of trees) if (t.x > g.x && t.x < g.x + g.w && t.y > g.y && t.y < g.y + g.h && cityPaths.some(q => t.x > q.x - 2 && t.x < q.x + q.w + 2 && t.y > q.y - 2 && t.y < q.y + q.h + 2)) arvoreNoCaminho++;
    }
        // bancos virados para o caminho: norte da avenida olha para o sul, sul para o norte, oeste do eixo vertical para leste, leste para oeste
    let dirErrada = 0, lado = 0;
    for (const g of praca) { const cx = Math.round(g.x + g.w / 2), cy = Math.round(g.y + g.h / 2); if (!cityPaths.some(q => q.x < cx && q.x + q.w > cx && q.y < cy && q.y + q.h > cy)) continue;
      for (const d of decorations) if (d.type === 'bench' && d.x > g.x && d.x < g.x + g.w && d.y > g.y && d.y < g.y + g.h) {
        const dx = d.x - cx, dy = d.y - cy; let esp;
        if (Math.abs(Math.abs(dx) - 18) < 2) { esp = dx < 0 ? 'e' : 'w'; lado++; } else esp = dy < 0 ? 's' : 'n';
        if (d.dir !== esp) dirErrada++; } }
    o.dirErrada = dirErrada; o.lado = lado;
    // cada direcao desenha sem erro e as de lado bloqueiam o corpo todo (tres pontos)
    const bl = decorations.find(d => d.type === 'bench' && d.dir === 'e'); rebuildSolidGrid();
    o.pontos = querySolidNear(bl.x, bl.y - 9, 4).filter(n => n.ref === bl).length;
    const cv = document.createElement('canvas'); cv.width = 40; cv.height = 40; for (const nm of ['bench', 'bench_n', 'bench_e', 'bench_w']) FURN34.deco(nm, 20, 30, 0, cv.getContext('2d'));
    o.nPracas = nPl; o.semCaminho = semCaminho; o.bancoNoCaminho = bancoNoCaminho; o.arvoreNoCaminho = arvoreNoCaminho; o.bancos = bancosTotal; o.desalinhado = desalinhado; o.bancoNaFonte = bancoNaFonte;
    // postes da rua: nunca colados
    const lamps = decorations.filter(d => d.type === 'lamp' && onCityRoad(d.x, d.y, 6)); o.nPostes = lamps.length;
    let minL = 1e9; for (let i = 0; i < lamps.length; i++) for (let j = i + 1; j < lamps.length; j++) minL = Math.min(minL, Math.hypot(lamps[i].x - lamps[j].x, lamps[i].y - lamps[j].y)); o.minL = minL;
    return o;
  });
  ok(r.temFonte, 'a cidade tem o chafariz');
  ok(!r.entrou && r.minD >= 24, 'jogador nao entra no chafariz de nenhum lado (chegou a ' + r.minD.toFixed(1) + ' do centro)');
  ok(r.aindaBebe, 'ainda da para beber e pescar encostado nele');
  ok(r.saiu, 'quem aparece dentro do chafariz e empurrado para fora');
  ok(r.carroBate, 'carro bate no chafariz');
  ok(r.nPracas >= 1 && r.semCaminho === 0, 'toda praca tem os caminhos em cruz e o largo central (' + r.nPracas + ' pracas)');
  ok(r.bancos >= 8 && r.bancoNoCaminho === 0 && r.bancoNaFonte === 0, 'bancos nas pracas (' + r.bancos + '), nenhum em cima do caminho ou da fonte');
  ok(r.lado > 10 && r.dirErrada === 0, 'bancos viram para o caminho: de lado nos caminhos norte-sul, de frente e de costas nos leste-oeste (' + r.lado + ' de lado)');
  ok(r.pontos === 3, 'banco de lado bloqueia o corpo inteiro (3 pontos)');
  ok(r.desalinhado === 0, 'todos os bancos das pracas estao em fileiras ao lado dos caminhos');
  ok(r.arvoreNoCaminho === 0, 'nenhuma arvore em cima do caminho da praca');
  ok(r.nPostes > 20 && r.minL >= 100, 'postes da rua com no minimo 100 px entre si (' + r.minL.toFixed(0) + ' px, ' + r.nPostes + ' postes)');
  ok(errs.length === 0, 'sem erros de JS (' + errs.join('|') + ')');
  await b.close(); console.log(bad ? '\n' + bad + ' falha(s)' : '\nTodos os testes passaram'); process.exit(bad ? 1 : 0);
})();
