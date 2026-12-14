/* Ursos: pardo na floresta, polar na neve. Atacam o jogador, morrem sem deixar carne e nao mudam o resto do mundo.
   Uso: node tests/teste-ursos.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; const o = { mapas: {}, luta: {}, resto: true };
    const start = m => { localStorage.clear(); selectedMap = m; pendingSlot = 1; showScreen(null); newGame(); state = 'play'; zombies.length = 0; weather = 'none'; };
    const resto = () => JSON.stringify([trees.map(t => [t.x, t.y]), rocks.map(t => [t.x, t.y]), items.map(i => [i.t, i.x, i.y]), animals.filter(a => a.k !== 'bear' && a.k !== 'pbear').map(a => [a.k, a.x, a.y])]);
    for (const m of ['forest', 'snow', 'desert', 'city']) {
      start(m); const u = animals.filter(a => a.k === 'bear' || a.k === 'pbear'), ref = plane || { x: WW / 2, y: WH / 2 };
      o.mapas[m] = { pardo: u.filter(a => a.k === 'bear').length, polar: u.filter(a => a.k === 'pbear').length, perto: u.filter(a => Math.hypot(a.x - ref.x, a.y - ref.y) < 600).length };
    }
    for (const m of ['forest', 'snow']) {
      for (const sd of [1, 22]) { selectedMap = m; setWorldSize && 0; start(m); worldSeed = sd; genWorld(sd); const a1 = resto(), f = window.bearSpawn; window.bearSpawn = () => {}; genWorld(sd); if (a1 !== resto()) o.resto = false; window.bearSpawn = f; }
      start(m); const u = animals.find(a => a.k === 'bear' || a.k === 'pbear');
      animals.length = 0; animals.push(u); trees.length = 0; rocks.length = 0; walls.length = 0; lakes.length = 0; decorations.length = 0; rebuildSolidGrid();
      u.x = P.x + 90; u.y = P.y; P.hp = 100; P.inside = null; const d0 = 90;
      for (let i = 0; i < 240; i++) updateAnimals(1 / 60);
      const L = o.luta[m] = { chegou: Math.hypot(u.x - P.x, u.y - P.y) < d0 - 50, dano: 100 - P.hp };
      items.length = 0; L.vida = u.hp; for (let i = 0; i < 40 && !u.dead; i++) damageAnimal(u, 4); L.morreu = u.dead; L.carne = items.filter(i => i.t === 'meat').length;
      u.dead = false; L.desenho = true; try { for (let i = 0; i < 8; i++) { u.face = i * Math.PI / 4; drawAnimal(u); } } catch (e) { L.desenho = false; } L.altura = ANIM34.top(u.k); L.proprio = ANIM34.has(u.k);
    }
    return o;
  });
  console.log(JSON.stringify(r));
  const M = r.mapas;
  ok(M.forest.pardo >= 1 && M.forest.polar === 0, 'urso pardo na floresta (' + M.forest.pardo + ')');
  ok(M.snow.polar >= 1 && M.snow.pardo === 0, 'urso polar na neve (' + M.snow.polar + ')');
  ok(['desert', 'city'].every(m => M[m].pardo + M[m].polar === 0), 'sem urso no deserto e na cidade');
  ok(Object.values(M).every(m => m.perto === 0), 'nenhum urso nasce perto de onde o jogador comeca');
  ok(r.resto, 'o resto do mundo nasce igual (ursos nao mexem no sorteio)');
  for (const m in r.luta) { const L = r.luta[m];
    ok(L.chegou && L.dano > 0, m + ': o urso persegue e ataca o jogador (' + L.dano + ' de dano)');
    ok(L.morreu && L.carne === 0, m + ': morre (' + L.vida + ' de vida) sem deixar carne');
    ok(L.proprio && L.desenho && L.altura <= 24, m + ': desenho proprio em 3/4 (' + L.altura + ' px de altura)');
  }
  ok(errs.length === 0, 'sem erros de JS (' + errs.join('|') + ')');
  await b.close(); console.log(bad ? '\n' + bad + ' falha(s)' : '\nTodos os testes passaram'); process.exit(bad ? 1 : 0);
})();
