/* Paridade MP: dano no convidado usa os mesmos numeros do anfitriao
   (cooldown do berserker, sangramento, empurrao, alcance de animal) e a igreja protege.
   Uso: node tests/teste-mp-dano.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    MP.active = true; MP.isHost = false; MP.connected = true; MP.gameStarted = true;
    window.mpSend = () => {};
    zombies.length = 0; animals.length = 0; blds.length = 0; walls.length = 0; trees.length = 0; rocks.length = 0; decorations.length = 0; vehicles.length = 0; rebuildSolidGrid();
    P.x = 1000; P.y = 1000; P.hp = 100; P.dead = false; P.inVehicle = null; P.tw = 0; P._grace = 0;
    // berserker colado: bate e o cooldown local e 0.75, igual ao anfitriao
    const z = { x: 1005, y: 1000, kind: 8, berserk: true, dmg: 9, r: 5, dead: false, netId: 1, _hitCD: 0 };
    zombies.push(z);
    update(0.016);
    out.hpCaiu = P.hp < 100;
    out.cdBerserk = Math.abs(z._hitCD - 0.75) < 0.01;
    // dentro da igreja: zumbi colado nao bate no convidado
    blds.push({ type: 'church', x: 950, y: 950, w: 120, h: 120, walls: [], furn: [] });
    P.hp = 100; P.bleed = false; z._hitCD = 0;   // o golpe de antes pode ter aberto ferida (sorteio): sem isso a vida cai um pouco a cada quadro e o teste oscilava
    update(0.016);
    out.igrejaProtege = P.hp === 100;
    blds.length = 0;
    // animal agressivo a 26px: nao alcanca mais (anfitriao e 22)
    zombies.length = 0;
    const k = Object.keys(ANIMAL_AGGRO)[0];
    animals.push({ x: 1026, y: 1000, k, dead: false, _hitCD: 0 });
    P.hp = 100; P.bleed = false;
    update(0.016);
    out.animal26 = P.hp === 100;
    animals[0].x = 1018; animals[0]._hitCD = 0;
    update(0.016);
    out.animal18 = P.hp < 100;
    MP.active = false;
    return out;
  });
  ok(r.hpCaiu && r.cdBerserk, 'berserker bate no convidado com cooldown 0.75');
  ok(r.igrejaProtege, 'igreja protege o convidado do golpe por proximidade');
  ok(r.animal26 && r.animal18, 'animal alcanca a 18px, nao a 26px (igual ao anfitriao)');
  const src = fs.readFileSync(path.join(__dirname, '..', 'js/11-pesca-update.js'), 'utf8');
  ok(/kind===3\?\.65:kind===2\|\|kind===7\?\.5:kind===8\?\.35/.test(src), 'sangramento do convidado igual ao do anfitriao');
  ok(errs.length === 0, 'sem erros de pagina (' + errs.join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
