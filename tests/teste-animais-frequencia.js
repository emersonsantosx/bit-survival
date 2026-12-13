/* Animais por mapa: todos os bichos do elenco nascem em varias sementes, em quantidade moderada (cidade: rato, cao e gato nao dominam),
   e a barra de vida so aparece em bicho que pode ser morto (cachorro, gato, raposa e os fofos nao tem barra).
   Uso: node tests/teste-animais-frequencia.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    const o = { maps: {}, barras: {} };
    const elenco = { forest: ['boar', 'deer', 'fox', 'rabbit', 'skunk', 'squirrel'], snow: ['afox', 'hare', 'reindeer', 'wolf'], desert: ['camel', 'jackal', 'lizard', 'scorpion', 'snake', 'vulture'], city: ['cat', 'dog', 'pigeon', 'raccoon', 'rat'] };
    for (const m in elenco) {
      let faltou = [], max = 0, gatos = 0, caes = 0, ratos = 0, tot = 0;
      for (let i = 0; i < 4; i++) {
        localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = m; pendingSlot = 1; weather = 'none'; showScreen(null); newGame(); state = 'play';
        const c = {}; animals.forEach(a => c[a.k] = (c[a.k] || 0) + 1);
        elenco[m].forEach(k => { if (!c[k]) faltou.push(k); });
        max = Math.max(max, animals.length); tot += animals.length; gatos += c.cat || 0; caes += c.dog || 0; ratos += c.rat || 0;
      }
      o.maps[m] = { faltou, max, media: tot / 4, gatos, caes, ratos };
    }
    // barra de vida: conta retangulos vermelhos da barra desenhados por bicho (hp cheio, jogador perto)
    zombies.length = 0; animals.length = 0; selectedMap = 'forest';
    const R0 = window.R, cnt = { n: 0 }; window.R = function (x, y, w, h, c) { if (c === '#dd3333') cnt.n++; return R0.apply(this, arguments); };
    for (const k of ['dog', 'cat', 'fox', 'afox', 'squirrel', 'skunk', 'raccoon', 'pigeon', 'lizard', 'deer', 'rabbit', 'wolf']) {
      cnt.n = 0; const a = { x: P.x + 20, y: P.y, k, face: 0, hp: 5, max: 5, dead: false }; if (k === 'deer' || k === 'wolf') a.hp = 2;
      try { drawAnimal(a); } catch (e) { o.erro = e.message; } o.barras[k] = cnt.n;
    }
    window.R = R0;
    return o;
  });
  for (const m in r.maps) ok(!r.maps[m].faltou.length, m + ': todos os bichos nascem (faltou: ' + r.maps[m].faltou.join(',') + ')');
  const c = r.maps.city;
  ok(c.gatos >= c.caes, 'cidade: gatos (' + c.gatos + ') nao menos que caes (' + c.caes + ')');
  ok(c.ratos / 4 <= 30 && c.caes / 4 <= 12, 'cidade: rato e cao em quantidade moderada (rato ' + c.ratos / 4 + ', cao ' + c.caes / 4 + ')');
  ok(r.maps.forest.media <= 185 && r.maps.snow.media <= 160 && r.maps.desert.media <= 160, 'florestas, neve e deserto com menos bichos');
  const pets = ['dog', 'cat', 'fox', 'afox', 'squirrel', 'raccoon', 'pigeon', 'lizard', 'rabbit'];
  ok(pets.every(k => r.barras[k] === 0), 'bicho que nao morre nao tem barra de vida (' + JSON.stringify(r.barras) + ')');
  ok(r.barras.deer > 0 && r.barras.wolf > 0 && r.barras.skunk > 0, 'caca, hostil e gamba continuam com barra');
  ok(!r.erro && !errs.length, 'sem erros ' + (r.erro || '') + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
