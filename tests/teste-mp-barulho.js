/* Paridade MP: barulho do convidado alerta os zumbis do anfitriao (evento 'noise'),
   igual ao barulho do proprio anfitriao. Antes so a voz alta avisava.
   Uso: node tests/teste-mp-barulho.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const fs = require('fs');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; startGame(); });
  await pg.waitForTimeout(500);
  const r = await pg.evaluate(() => {
    const out = {};
    // convidado: makeNoise manda o evento pro anfitriao (captura o mpSend)
    const enviados = [];
    const mpSendOrig = window.mpSend;
    MP.active = true; MP.isHost = false; MP.connected = true; MP.gameStarted = true;
    window.mpSend = m => enviados.push(m);
    makeNoise._t = {};
    makeNoise(P.x, P.y, 420);            // tiro
    makeNoise(P.x, P.y, 420);            // rajada: throttle segura o segundo
    makeNoise(P.x, P.y, 50);             // golpe: outra faixa, passa
    window.mpSend = mpSendOrig;
    out.eventos = enviados.filter(m => m.kind === 'noise').map(m => m.data.r);
    // anfitriao: recebe o evento e o zumbi perto alerta igual ao barulho local
    MP.isHost = true;
    zombies.length = 0;
    const z = { x: P.x + 120, y: P.y, kind: 0, hp: 10, dead: false, alert: 0 };
    zombies.push(z);
    handleEvt('noise', { x: P.x, y: P.y, r: 420 });
    out.alertou = z.alert > 0;
    out.alvoPerto = Math.hypot(z.tx - P.x, z.ty - P.y) < 80;
    // raio absurdo e clampado, nao quebra
    const z2 = { x: P.x + 900, y: P.y, kind: 0, hp: 10, dead: false, alert: 0 };
    zombies.push(z2);
    handleEvt('noise', { x: P.x, y: P.y, r: 99999 });
    out.clamp = z2.alert === 0;
    MP.active = false;
    return out;
  });
  ok(r.eventos.join() === '420,50', 'convidado avisa o anfitriao, com throttle na rajada (' + r.eventos.join() + ')');
  ok(r.alertou && r.alvoPerto, 'zumbi do anfitriao alerta pro barulho do convidado');
  ok(r.clamp, 'raio do evento e clampado (99999 nao alerta a 900px)');
  const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  ok(/kind==='noise'/.test(src('js/12-crafting-multiplayer.js')), 'anfitriao trata o evento noise');
  ok(errs.length === 0, 'sem erros de pagina (' + errs.join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
