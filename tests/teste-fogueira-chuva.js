/* Fogueira na chuva: molha aos poucos e pode apagar, mas SECA de volta quando a chuva para
   (antes a umidade nunca baixava e uma garoa dias depois apagava) e sob telhado nao molha.
   Uso: node tests/teste-fogueira-chuva.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    const roda = seg => { for (let i = 0; i < seg * 10; i++) update(0.1); };
    const clima = w => { weather = w; wxF = 1; weatherTimer = 99999; };
    // fogueira ao relento
    campfires.length = 0;
    const c = { x: P.x + 60, y: P.y, t: 0, flicker: 0 };
    campfires.push(c);
    clima('rain'); roda(10);
    o.molhou = Math.round((c.wet || 0) * 10) / 10; o.vivaNaChuva = campfires.includes(c);
    clima('none'); roda(10);
    o.secando = Math.round((c.wet || 0) * 10) / 10;
    roda(20);
    o.seca = Math.round((c.wet || 0) * 10) / 10;
    // fogueira sob telhado do jogador: chuva longa nao molha nem apaga
    const cx = Math.floor((P.x + 200) / 16), cy = Math.floor(P.y / 16);
    fenceRemote({ x: cx, y: cy, d: 'v', g: 2, o: 0 }); fenceRemote({ x: cx, y: cy + 1, d: 'v', g: 2, o: 0 });
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) cellRemote({ k: 'r', x: cx + i, y: cy + j, on: 1 });
    const c2 = { x: (cx + 1) * 16, y: (cy + 1) * 16, t: 0, flicker: 0 };
    campfires.length = 0; campfires.push(c2);
    o.abrigo = shelterAt(c2.x, c2.y);
    clima('rain'); roda(30);
    o.telhadoMolhou = Math.round((c2.wet || 0) * 10) / 10; o.telhadoViva = campfires.includes(c2);
    return o;
  });
  ok(r.vivaNaChuva && r.molhou > 8 && r.molhou < 12, '10 s de chuva molham a fogueira ao relento sem apagar (wet ' + r.molhou + ')');
  ok(r.secando < r.molhou - 3 && r.secando > 0, 'chuva parou: a fogueira seca aos poucos (wet ' + r.molhou + ' -> ' + r.secando + ' em 10 s)');
  ok(r.seca === 0, 'com tempo seco ela volta a zero (wet ' + r.seca + ')');
  ok(r.abrigo > 0 && r.telhadoViva && r.telhadoMolhou === 0, 'sob telhado, 30 s de chuva nao molham nem apagam (abrigo ' + r.abrigo + ', wet ' + r.telhadoMolhou + ')');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
