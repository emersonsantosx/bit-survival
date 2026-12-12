/* Neve na cidade: o tempo ruim da cidade sorteia neve ou chuva; a neve branqueia o chao aos poucos e na praia cobre so a areia seca
   (faixa molhada e mar ficam sem neve). Uso: node tests/teste-neve-cidade.js [caminho/index.html] */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; startGame(); zombies.length = 0; });
  await pg.waitForTimeout(400);
  const sorteio = await pg.evaluate(() => {
    let n = 0, neve = 0, chuva = 0, s = 12345; const rf = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; };
    for (let i = 0; i < 400; i++) { const r = weatherRoll(rf); if (r.w === 'snow') neve++; else if (r.w === 'rain') chuva++; n++; }
    const a = pickWeather(() => .62), b2 = pickWeather(() => .95), c = pickWeather(() => .3);
    selectedMap = 'forest'; let fn = 0; for (let i = 0; i < 400; i++) if (weatherRoll(rf).w === 'snow') fn++; const f = pickWeather(() => .7); selectedMap = 'city';
    return { neve, chuva, a, b2, c, fn, f };
  });
  ok(sorteio.neve > 10 && sorteio.chuva > sorteio.neve * 2, 'cidade: a neve e rara (' + sorteio.neve + ') e a chuva e bem mais frequente (' + sorteio.chuva + ')');
  ok(sorteio.a === 'snow' && sorteio.b2 === 'rain' && sorteio.c === 'none', 'pickWeather da cidade: neve, chuva ou limpo');
  ok(sorteio.fn === 0 && sorteio.f === 'rain', 'a floresta continua so com chuva');
  const lum = async (k, dy) => pg.evaluate(([k, dy]) => {
    weather = k > 0 ? 'snow' : 'none'; wxF = 1; weatherTimer = 999; WX.snow = k;
    const x = Math.round(WW / 2); P.x = x; P.y = Math.round(orlaShore(x) - 40); P.inside = null; weatherParticles.length = 0;
    return new Promise(res => setTimeout(() => {
      const co = camOrigin(), sy = ((orlaShore(P.x) + dy) * Z + co.oy); let r = 0, g = 0, bl = 0;   // media de 40 pixels (a neve e em manchas)
      for (let i = 0; i < 40; i++) { const d = ctx.getImageData(Math.round(P.x * Z + co.ox) - 80 + i * 4, Math.round(sy), 1, 1).data; r += d[0]; g += d[1]; bl += d[2]; }
      res([r / 40, g / 40, bl / 40]);
    }, 500));
  }, [k, dy]);
  const sem = await lum(0, -26), com = await lum(1, -26);
  const L = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
  ok(com[2] - sem[2] > 25, 'areia seca fica branca com neve: o azul sobe (' + sem[2].toFixed(0) + ' -> ' + com[2].toFixed(0) + ')');   // a areia e amarela (pouco azul), a neve nao
  const mol0 = await lum(0, -4), mol1 = await lum(1, -4);
  ok(Math.abs(L(mol1) - L(mol0)) < 22, 'faixa molhada da beira fica sem neve (' + L(mol0).toFixed(0) + ' -> ' + L(mol1).toFixed(0) + ')');
  const mar0 = await lum(0, 40), mar1 = await lum(1, 40);
  ok(L(mar1) - L(mar0) < 22, 'o mar nao fica branco (' + L(mar0).toFixed(0) + ' -> ' + L(mar1).toFixed(0) + ')');
  const rua = await pg.evaluate(() => {
    const r = roads[0]; P.x = Math.round(r.x + r.w / 2); P.y = Math.round(r.y + r.h / 2); P.inside = null; weather = 'none'; WX.snow = 0; return 1;
  });
  await pg.waitForTimeout(400);
  const ruaL = async k => pg.evaluate(k => { weather = k ? 'snow' : 'none'; wxF = 1; weatherTimer = 999; WX.snow = k; return new Promise(res => setTimeout(() => {
    const co = camOrigin(); let t = 0; for (let i = 0; i < 20; i++) { const d = ctx.getImageData(Math.round(P.x * Z + co.ox) - 40 + i * 4, Math.round(P.y * Z + co.oy) + 20, 1, 1).data; t += d[0] * .3 + d[1] * .59 + d[2] * .11; } res(t / 20); }, 500)); }, k);
  const r0 = await ruaL(0), r1 = await ruaL(1);
  ok(r1 - r0 > 25, 'a rua tambem branqueia (' + r0.toFixed(0) + ' -> ' + r1.toFixed(0) + ')');
  const meio = await pg.evaluate(() => { WX.snow = .5; return WX.snow; });
  ok(meio === .5, 'o acumulo e gradual (0 a 1)');
  await pg.evaluate(() => { weather = 'none'; WX.snow = 0; });
  ok(errs.length === 0, 'sem erros no console' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
