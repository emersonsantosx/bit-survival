/* Neve da cidade em fases: cresce aos poucos sem sumir o que ja apareceu, as bordas da rua juntam mais que o meio, nao repete em carimbo,
   cruzamento fica leve e nada aparece sem neve. Uso: node tests/teste-neve-fases.js [caminho/index.html] */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; showScreen(null); newGame(); state = 'play';
    const rua = roads.find(r => !r.vert && r.w > 700), cr = cityInter.find(i => i.y === rua.y && i.x > rua.x + 100 && i.x + i.w < rua.x + rua.w - 300);
    /* desenha so a neve num canvas limpo, na escala 1, e devolve quais pontos ficaram brancos */
    const x0 = Math.floor((cr.x - 40) / 1), y0 = rua.y - 8, W = 560, H = rua.h + 16;
    const shot = L => { WX.snow = L; const c = document.createElement('canvas'); c.width = W; c.height = H; let d; const g = c.getContext('2d');
      ctx.drawImage = (cv, x, y) => g.drawImage(cv, x - x0, y - y0);   // recolhe os blocos prontos
      for (let n = 0; n < 40; n++) { g.clearRect(0, 0, W, H); citySnowRoads(x0, y0, x0 + W, y0 + H); }   // um bloco velho e repintado por vez
      delete ctx.drawImage;
      d = c.getContext('2d').getImageData(0, 0, W, H).data; const m = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) m[i] = d[i * 4 + 3] > 100 ? 1 : 0; return m; };
    const frac = (m, fx, fy, fw, fh) => { let n = 0; for (let y = fy; y < fy + fh; y++) for (let x = fx; x < fx + fw; x++) n += m[y * W + x]; return n / (fw * fh); };
    const L = [0, .25, .6, 1].map(shot), longe = cr.x + cr.w - x0 + 30, o = {};
    o.zero = frac(L[0], 0, 0, W, H);
    o.meio = L.slice(1).map(m => frac(m, longe, 8 + Math.floor(rua.h * .4), 200, Math.floor(rua.h * .2)));
    o.borda = L.slice(1).map(m => frac(m, longe, 9, 200, 6));
    let sumiu = 0; for (let k = 1; k < 3; k++) for (let i = 0; i < W * H; i++) if (L[k][i] && !L[k + 1][i]) sumiu++; o.sumiu = sumiu;
    let igual = 0; const y = 8 + Math.floor(rua.h * .3); for (let x = longe; x < longe + 128; x++) for (let j = 0; j < 20; j++) igual += L[3][(y + j) * W + x] === L[3][(y + j) * W + x + 64] ? 1 : 0; o.igual = igual / (128 * 20);
    o.cruz = frac(L[3], cr.x - x0 + 4, 12, cr.w - 8, rua.h - 8);
    weather = 'none'; WX.snow = 0; return o;
  });
  console.log(JSON.stringify(r));
  ok(r.zero === 0, 'sem neve, nada e desenhado');
  ok(r.meio[0] < r.meio[1] && r.meio[1] < r.meio[2] && r.borda[0] < r.borda[1] && r.borda[1] < r.borda[2], 'a neve cresce em fases');
  ok(r.sumiu === 0, 'o que ja apareceu nao some enquanto neva');
  ok(r.borda[2] > .85 && r.meio[2] < .65, 'as bordas juntam neve e o meio continua legivel (' + r.borda[2].toFixed(2) + ' x ' + r.meio[2].toFixed(2) + ')');
  ok(r.igual < .85, 'o desenho nao repete como carimbo (' + r.igual.toFixed(2) + ')');
  ok(r.cruz < .4, 'cruzamento com neve leve (' + r.cruz.toFixed(2) + ')');
  ok(errs.length === 0, 'sem erros de JS (' + errs.join('|') + ')');
  await b.close(); console.log(bad ? '\n' + bad + ' falha(s)' : '\nTodos os testes passaram'); process.exit(bad ? 1 : 0);
})();
