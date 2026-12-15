/* Refugio da igreja (js/61 igrejaRefugio / igrejaExpulsa / igrejaAfasta, ganchos em js/05 e js/11): zumbi nao entra na igreja e esquece
   quem esta la dentro (sem perseguir nem bater), e se afasta; fora da igreja continua perseguindo normal; vale tambem na lua de sangue.
   Uso: node tests/teste-igreja-refugio.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 700, height: 420 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; showScreen(null);
    worldSeed = 8; cityLayoutSet(5); newGame(); state = 'play'; weather = 'none';
    const o = {}, c = blds.find(q => q.type === 'church');
    o.achou = !!c; if (!c) return o;
    const dentro = q => q.x > c.x && q.x < c.x + c.w && q.y > c.y && q.y < c.y + c.h;
    const portaX = c.doorX + c.door / 2, portaY = c.y + c.h;
    const preparar = () => { zombies.length = 0; animals.length = 0; P.dead = false; P.inVehicle = null; P.moving = false; P.hp = P.maxHp || 100; };
    // 1) funcoes
    o.fn = [!!igrejaRefugio(c.x + c.w / 2, c.y + c.h / 2), !igrejaRefugio(c.x - 60, c.y - 60), !!igrejaDe(c.x - 20, c.y + 5, 30)];
    // 2) zumbi dentro e empurrado para fora
    preparar(); P.x = c.x - 200; P.y = c.y - 200;
    const zi = spawnZ(c.x + c.w / 2, c.y + c.h / 2, 0); stepMove(zi, 0, 0.1, zi.r); o.empurrado = !dentro(zi);
    // 3) jogador dentro: zumbi do lado de fora, atento e travado nele, fica de fora, esquece e se afasta
    preparar(); P.x = c.x + c.w / 2; P.y = c.y + c.h - 30;
    const z = spawnZ(portaX, portaY + 60, 0); z.face = -Math.PI / 2; z.seen = true; z.lock = 5; z.lastSeen = { x: P.x, y: P.y }; z.hp = z.max = 1e6;
    const d0 = Math.hypot(z.x - (c.x + c.w / 2), z.y - (c.y + c.h / 2)); let entrou = false, lockMax = 0, bateu = false; const hp0 = P.hp;
    for (let i = 0; i < 420; i++) { updateZ(z, 1 / 30); if (dentro(z)) entrou = true; lockMax = Math.max(lockMax, z.lock); if (P.hp < hp0) bateu = true; }
    o.dentro = { entrou, lockMax, bateu, afastou: Math.hypot(z.x - (c.x + c.w / 2), z.y - (c.y + c.h / 2)) - d0 };
    // 4) colado na parede por fora: nao acerta o jogador
    preparar(); P.x = c.x + c.w / 2; P.y = c.y + c.h - 10; const z2 = spawnZ(c.x + c.w / 2, c.y + c.h + 12, 0); z2.seen = true; z2.lock = 5; z2.cd = 0;
    let p2 = P.hp; for (let i = 0; i < 90; i++) updateZ(z2, 1 / 30); o.colado = P.hp === p2;
    // 5) controle: jogador fora da igreja, o mesmo zumbi persegue e chega perto
    preparar(); P.x = c.x + c.w + 160; P.y = portaY + 80; const z3 = spawnZ(P.x - 120, P.y, 0); z3.seen = true; z3.lock = 5; z3.hp = z3.max = 1e6;
    const e0 = Math.hypot(z3.x - P.x, z3.y - P.y); for (let i = 0; i < 90; i++) { z3.seen = true; z3.lock = 5; updateZ(z3, 1 / 30); } o.controle = e0 - Math.hypot(z3.x - P.x, z3.y - P.y);
    // 6) lua de sangue: zumbis da horda tambem ficam de fora
    preparar(); const L = luaSangue; T = ((7 - 1) * 24 + 22 - START_HOUR) / 24 * DAY_SECONDS; day = 7; dark = darkness(22); L.tick(.01);
    P.x = c.x + c.w / 2; P.y = c.y + c.h - 30; const zl = spawnZ(portaX, portaY + 80, 0); zl.lua = 1; zl.hp = zl.max = 1e6; let ent6 = false;
    for (let i = 0; i < 300; i++) { L.tick(1 / 30); updateZ(zl, 1 / 30); if (dentro(zl)) ent6 = true; } o.lua = { ativa: L.ativa(), entrou: ent6 };
    // 7) jogador sai: volta a ser perseguido
    P.x = c.x + c.w + 140; P.y = portaY + 60; zl.seen = false; zl.lock = 0; zl._leaveT = 0; zl.x = P.x - 90; zl.y = P.y;
    const f0 = Math.hypot(zl.x - P.x, zl.y - P.y); for (let i = 0; i < 60; i++) updateZ(zl, 1 / 30); o.sai = f0 - Math.hypot(zl.x - P.x, zl.y - P.y);
    return o;
  });
  console.log(JSON.stringify(r));
  ok(r.achou, 'o mundo da cidade tem igreja');
  ok(r.fn && r.fn[0] && r.fn[1] && r.fn[2], 'igrejaRefugio e igrejaDe reconhecem dentro, fora e margem');
  ok(r.empurrado, 'zumbi que nasce dentro da igreja e empurrado para fora');
  ok(r.dentro && !r.dentro.entrou, 'zumbi nao entra na igreja pela porta');
  ok(r.dentro && r.dentro.lockMax === 0, 'com o jogador dentro, o zumbi esquece o alvo');
  ok(r.dentro && !r.dentro.bateu, 'o zumbi nao bate no jogador dentro da igreja');
  ok(r.dentro && r.dentro.afastou > 40, 'o zumbi se afasta da igreja (' + (r.dentro && r.dentro.afastou.toFixed(0)) + ' px)');
  ok(r.colado, 'zumbi colado na parede por fora nao acerta quem esta dentro');
  ok(r.controle > 40, 'fora da igreja o zumbi continua perseguindo (' + (r.controle && r.controle.toFixed(0)) + ' px)');
  ok(r.lua && r.lua.ativa && !r.lua.entrou, 'na lua de sangue o zumbi da horda tambem nao entra');
  ok(r.sai > 20, 'ao sair da igreja o jogador volta a ser perseguido (' + (r.sai && r.sai.toFixed(0)) + ' px)');
  ok(errs.length === 0, 'sem erros de JS (' + errs.join(' | ') + ')');
  await b.close(); console.log(bad ? '\n' + bad + ' falha(s)' : '\nTodos os testes passaram'); process.exit(bad ? 1 : 0);
})();
