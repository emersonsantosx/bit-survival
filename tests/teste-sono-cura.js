/* Sono proporcional: cura, custo de fome/sede e melhora do enjoo escalam com as horas dormidas.
   Noite inteira (8h+) = beneficio cheio; cochilinho no fim da madrugada quase nada e nao cura o enjoo.
   Uso: node tests/teste-sono-cura.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = 'forest'; pendingSlot = 1; showScreen(null); newGame(); state = 'play';
    zombies.length = 0; animals.length = 0;
    const o = {};
    const dorme = horas => {
      P.sleeping = null; P.tw = 0; P.hp = 40; P.food = 80; P.water = 80; P.sick = 25; P.temp = -20;
      T = DAY_SECONDS * 0.55;
      sleepSkipApply(T + DAY_SECONDS * horas / 24);
      return { hp: Math.round((P.hp - 40) * 10) / 10, food: Math.round((80 - P.food) * 10) / 10, water: Math.round((80 - P.water) * 10) / 10, sick: Math.round(P.sick * 10) / 10 };
    };
    o.noiteInteira = dorme(8);
    o.meiaNoite = dorme(4);
    o.cochilo = dorme(2 / 3);
    return o;
  });
  const n = r.noiteInteira, m = r.meiaNoite, c = r.cochilo;
  ok(n.hp === 22 && n.food === 10 && n.water === 14 && n.sick === 0, '8h dormidas: cura cheia +22, fome -10, sede -14, enjoo curado (' + JSON.stringify(n) + ')');
  ok(m.hp === 11 && m.food === 5 && m.water === 7 && m.sick === 12.5, '4h dormidas: metade de tudo, enjoo pela metade (' + JSON.stringify(m) + ')');
  ok(c.hp < 3 && c.sick > 20, 'cochilo de 40 min: cura quase nada e nao cura o enjoo (' + JSON.stringify(c) + ')');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
