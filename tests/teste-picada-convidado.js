/* Picada defensiva no convidado: cobra e escorpiao picam o guest no multiplayer igual ao dono da sala
   (o dano do guest so olhava ANIMAL_AGGRO, e eles sairam dessa lista na 1.26.1).
   Uso: node tests/teste-picada-convidado.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = 'desert'; pendingSlot = 1; showScreen(null); newGame(); state = 'play';
    zombies.length = 0; animals.length = 0; weather = 'none'; P.dead = false; P.inVehicle = null; P.tw = 0;
    MP.active = true; MP.isHost = false; MP.connected = false; MP.gameStarted = false;
    const o = {};
    const mk = (k, dx) => { const a = { x: P.x + dx, y: P.y, k, face: 0, spd: 0, hp: 5, max: 5, dead: false, wt: 99, atkCD: 0, flee: 0, tx: P.x + dx, ty: P.y }; animals.push(a); return a; };
    P.hp = 100; const cobra = mk('snake', 16);
    for (let i = 0; i < 5; i++) update(1 / 30);
    o.cobraPicaGuest = P.hp < 100;
    animals.length = 0; P.hp = 100; const esc = mk('scorpion', 16);
    for (let i = 0; i < 5; i++) update(1 / 30);
    o.escorpiaoPicaGuest = P.hp < 100;
    // longe nao pica; rato colado nao ataca o guest
    animals.length = 0; P.hp = 100; mk('snake', 60);
    for (let i = 0; i < 5; i++) update(1 / 30);
    o.longeNaoPica = P.hp === 100;
    animals.length = 0; P.hp = 100; mk('rat', 16);
    for (let i = 0; i < 5; i++) update(1 / 30);
    o.ratoNaoAtaca = P.hp === 100;
    MP.active = false;
    return o;
  });
  ok(r.cobraPicaGuest && r.escorpiaoPicaGuest, 'cobra e escorpiao picam o convidado colado');
  ok(r.longeNaoPica && r.ratoNaoAtaca, 'de longe nao pica; rato nao ataca o convidado');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
