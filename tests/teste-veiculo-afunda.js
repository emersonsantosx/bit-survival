/* Veiculo parado ou dirigido na agua funda: o motor afoga e ele AFUNDA (sem fogo, sem explosao, sem dano a quem esta perto); no raso nada acontece.
   Em terra o veiculo destruido continua explodindo como antes. Quem estava dentro sai nadando (nao morre).
   Uso: node tests/teste-veiculo-afunda.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; startGame(); });
  await pg.waitForTimeout(500);
  const r = await pg.evaluate(() => {
    for (const sd of [3, 1, 2, 4, 5]) { worldSeed = sd; genWorld(sd); if (lakes.some(q => !q.fountain)) break; }
    zombies.length = 0; animals.length = 0; weather = 'none'; MP.active = false;
    const l = lakes.find(q => !q.fountain), o = {};
    let raso = null; for (let a = 0; a < 6.28 && !raso; a += .2) for (let d = l.r * 1.1; d > 0; d -= 2) { const x = l.cx + Math.cos(a) * d, y = l.cy + Math.sin(a) * d * .92; if (pointInLake(x, y)) { raso = [x, y]; break; } }
    const v = vehicles[0] || (vehicles[0] = { x: 0, y: 0, face: 0, w: 36, h: 20, spd: 0, hp: 100 });
    const pos = (x, y, hp) => { v.x = x; v.y = y; v.face = 0; v.spd = 0; v.hp = v.maxHp = hp; v.dying = false; v.destroyed = false; v.driverId = null; v.passId = null; v.explodeT = 0; };
    const sim = (seg, fn) => { let t = 0; while (t < seg) { fn && fn(); updateVehicles(.1); t += .1; if (v.destroyed) return t; } return -1; };
    P.dead = false; P.hp = 100; P.inVehicle = null; P.x = l.cx + 30; P.y = l.cy;
    // 1) vazio no raso: nada acontece em 3 minutos
    pos(raso[0], raso[1], 95); o.rasoDk = waterDeep(v.x, v.y); sim(180); o.rasoHp = v.hp; o.rasoDying = v.dying;
    // 2) vazio no centro: perde vida, motor afoga, afunda sem explodir e sem machucar quem esta perto
    pos(l.cx, l.cy, 95); P.hp = 100; P.x = l.cx + 20; P.y = l.cy; const z = { x: l.cx + 25, y: l.cy, kind: 0, hp: 8, dead: false, r: 5, netId: 9 }; zombies.push(z);
    let viuDying = false, t = 0; while (t < 90) { updateVehicles(.1); t += .1; if (v.dying) viuDying = true; if (v.destroyed) break; }
    o.vazioAfundou = v.destroyed; o.vazioT = t; o.vazioViuDying = viuDying; o.vazioPHp = P.hp; o.vazioPViva = !P.dead; o.zumbiIleso = z.hp === 8 && !z.dead;
    zombies.length = 0;
    // 3) motorista no centro: motor afoga em updateP, depois afunda e ele sai nadando vivo
    pos(l.cx, l.cy, 95); P.hp = 100; P.stam = 100; P.dead = false; P.inVehicle = v; P.x = v.x; P.y = v.y; let td = 0, saiu = false;
    while (td < 120) { P.x = v.x; P.y = v.y; if (P.inVehicle) updateP(.1); updateVehicles(.1); td += .1; if (v.destroyed) break; }
    o.motTempo = td; o.motAfundou = v.destroyed; o.motSaiu = !P.inVehicle; o.motVivo = !P.dead; o.motHp = P.hp;
    // 4) em terra: destruido ainda explode e machuca quem esta colado
    let tx = 700, ty = 700; for (let k = 0; k < 400; k++) { const x = 300 + (k % 20) * 120, y = 300 + Math.floor(k / 20) * 120; if (x < WW - 100 && y < WH - 100 && !pointInLake(x, y) && !nearFountain(x, y) && !blds.some(q => x > q.x - 90 && x < q.x + q.w + 90 && y > q.y - 90 && y < q.y + q.h + 90) && !walls.some(w => Math.hypot((w.x || 0) - x, (w.y || 0) - y) < 90)) { tx = x; ty = y; break; } }   // um ponto em terra, longe de lago e de parede
    o.terraDk = waterDeep(tx, ty);
    pos(tx, ty, 95); v.hp = 0; P.x = tx + 5; P.y = ty; P.hp = 100; P.dead = false; P.inVehicle = null; startVehicleDeath(v);
    let te = 0; while (te < 8) { updateVehicles(.1); te += .1; if (v.destroyed) break; }
    o.terraExplodiu = v.destroyed; o.terraDano = P.hp < 100;
    // 5) multiplayer: convidado dentro de veiculo que afunda recebe o evento e NAO morre
    pos(l.cx, l.cy, 95); MP.active = true; MP.isHost = false; MP.connected = true; P.dead = false; P.hp = 100; P.inVehicle = v; P.x = v.x; P.y = v.y;
    handleEvt('vehicleExploded', { id: v.id, x: Math.round(v.x), y: Math.round(v.y) });
    o.mpDestruido = v.destroyed; o.mpSaiu = !P.inVehicle; o.mpVivo = !P.dead; MP.active = false;
    return o;
  });
  console.log(JSON.stringify(r));
  ok(r.rasoDk < .12 && r.rasoHp === 95 && !r.rasoDying, 'vazio no raso: nada acontece em 3 minutos (' + r.rasoHp + ')');
  ok(r.vazioAfundou && r.vazioViuDying && r.vazioT > 25 && r.vazioT < 75, 'vazio no centro: motor afoga e afunda em ' + r.vazioT.toFixed(0) + ' s');
  ok(r.vazioPViva && r.vazioPHp === 100 && r.zumbiIleso, 'afundar nao explode: quem esta perto nao leva dano');
  ok(r.motAfundou && r.motSaiu && r.motVivo, 'motorista no centro: o veiculo afunda e ele sai vivo (' + r.motTempo.toFixed(0) + ' s, vida ' + r.motHp.toFixed(0) + ')');
  ok(r.terraExplodiu && r.terraDano, 'em terra o veiculo destruido continua explodindo e machuca quem esta colado');
  ok(r.mpDestruido && r.mpSaiu && r.mpVivo, 'multiplayer: quem esta no veiculo que afundou sai vivo');
  ok(errs.length === 0, 'sem erros de JS ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
