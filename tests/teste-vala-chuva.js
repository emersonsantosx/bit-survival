/* Agua da sarjeta na cidade: so aparece depois que a chuva ja molhou o chao, cresce aos poucos e escoa depressa quando a chuva para
   (nao fica parada por minutos). Uso: node tests/teste-vala-chuva.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    const o = {};
    localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = 'city'; pendingSlot = 1; weather = 'none'; showScreen(null); newGame(); state = 'play'; zombies.length = 0;
    WX.k = window.WX_SEED | 0; WX.wet = 0; WX.gut = 0; WX.fl = 0; weather = 'rain'; window.wxAmt = () => 1;
    const step = s => { for (let i = 0; i < s * 10; i++) wxUpdate(.1); };
    step(3); o.ini = WX.gut;                       // comeco da chuva: ainda sem agua na vala
    step(15); o.meio = WX.gut; o.meioWet = WX.wet; // chuva firme: ja aparece, mas ainda crescendo
    step(60); o.cheio = WX.gut;
    weather = 'none'; const f0 = WX.fl; step(2); o.fluxo2 = WX.fl - f0;
    step(10); o.pos12 = WX.gut; o.pos12Wet = WX.wet; step(20); o.pos32 = WX.gut; o.pos32Wet = WX.wet;
    return o;
  });
  ok(r.ini < .05, 'no comeco da chuva a vala ainda esta seca (' + r.ini.toFixed(2) + ')');
  ok(r.meio > r.ini && r.meio < r.cheio, 'a agua cresce aos poucos (' + r.meio.toFixed(2) + ' < ' + r.cheio.toFixed(2) + ')');
  ok(r.cheio > .9, 'com chuva firme a vala enche (' + r.cheio.toFixed(2) + ')');
  ok(r.pos12 < .6 && r.pos32 === 0, 'depois que a chuva para a vala escoa e seca (' + r.pos12.toFixed(2) + ' em 12 s, ' + r.pos32 + ' em 32 s)');
  ok(r.pos32Wet > .1, 'a rua continua molhada mais tempo que a vala (' + r.pos32Wet.toFixed(2) + ')');
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
