/* Fundura da agua: raso tranquilo, fundo pune (folego drena e some a recuperacao; sem folego afoga). Lago e mar da orla da cidade.
   Tambem confere a recuperacao de folego em terra com os multiplicadores (nutricao, temperatura, neve), que uma linha engolida por comentario tinha perdido.
   Uso: node tests/teste-agua-fundo.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
    const o = {}; for (const sd of [3, 1, 2, 4, 5, 6, 7, 8]) { worldSeed = sd; genWorld(sd); if (lakes.some(q => !q.fountain)) break; }   // semente fixa com lago: o teste nao depende de sorteio
    zombies.length = 0; animals.length = 0; weather = 'none';
    const base = () => { P.dead = false; P.hp = 100; P.stam = 100; P.exhausted = false; P.sprint = false; P.inVehicle = null; P.fish = null; P.burn = 0; P.bleed = false; };
    const roda = (x, y, seg) => { base(); P.x = x; P.y = y; P._tsd = 1; for (let i = 0; i < seg * 10; i++) { P._tsr = 1; P._sreg = 1; P.sleeping = false; updateP(0.1); if (P.dead) break; } return { stam: P.stam, hp: P.hp, dead: P.dead }; };
    // lago: a fundura sobe da margem ao centro
    const l = lakes.find(q => !q.fountain); o.temLago = !!l;
    if (l) {
      let achou = null;   // um ponto no raso: dentro do lago, a ~10 px da margem
      for (let a = 0; a < 6.28 && !achou; a += .2) for (let d = l.r * 1.1; d > 0; d -= 2) { const x = l.cx + Math.cos(a) * d, y = l.cy + Math.sin(a) * d * .92; if (pointInLake(x, y)) { achou = [x, y]; break; } }
      o.margem = achou ? waterDeep(achou[0], achou[1]) : -1;
      o.centro = waterDeep(l.cx, l.cy); o.centroNoLago = pointInLake(l.cx, l.cy);
      // caminho da margem ao centro so cresce
      let prev = 0, sobe = true; const a0 = Math.atan2(achou[1] - l.cy, achou[0] - l.cx), d0 = Math.hypot(achou[0] - l.cx, achou[1] - l.cy);
      for (let k = 0; k <= 20; k++) { const d = d0 * (1 - k / 20), w = waterDeep(l.cx + Math.cos(a0) * d, l.cy + Math.sin(a0) * d * .92); if (w < prev - 1e-6) sobe = false; prev = w; }
      o.sobe = sobe;
      o.raso = roda(achou[0], achou[1], 30);
      o.fundo = roda(l.cx, l.cy, 30);
      o.fundoHp = o.fundo.hp;
      // no meio do caminho: drena mais devagar que no centro
      const mx = (achou[0] + l.cx) / 2, my = (achou[1] + l.cy) / 2; o.meioDeep = waterDeep(mx, my);
      o.meio = roda(mx, my, 10); o.centro10 = roda(l.cx, l.cy, 10);
      // sai do fundo: volta o folego
      base(); P.x = l.cx; P.y = l.cy; P.stam = 5; P.x = achou[0]; P.y = achou[1]; for (let i = 0; i < 60; i++) { P._tsr = 1; P._sreg = 1; updateP(0.1); } o.volta = P.stam;
    }
    // veiculo: no raso so perde embalo; no fundo o motor afoga (dano cresce com a fundura)
    if (l) {
      let achou = null;
      for (let a = 0; a < 6.28 && !achou; a += .2) for (let d = l.r * 1.1; d > 0; d -= 2) { const x = l.cx + Math.cos(a) * d, y = l.cy + Math.sin(a) * d * .92; if (pointInLake(x, y)) { achou = [x, y]; break; } }
      const v = vehicles[0] || (vehicles[0] = { x: 0, y: 0, face: 0, w: 36, h: 20, spd: 0, hp: 160 });
      const dirige = (x, y, seg) => { v.x = x; v.y = y; v.spd = 0; v.hp = 160; v.maxHp = 160; v.dying = false; v.destroyed = false; v.driverId = null; v.passId = null; P.inVehicle = v; P.dead = false; P.hp = 100; let ate = seg;
        for (let i = 0; i < seg * 10; i++) { v.x = x; v.y = y; P.x = x; P.y = y; updateP(0.1); if (v.dying || v.destroyed) { ate = (i + 1) / 10; break; } } const r = { hp: v.hp, morreu: !!(v.dying || v.destroyed), ate }; P.inVehicle = null; return r; };
      o.vRaso = dirige(achou[0], achou[1], 20); o.vFundo = dirige(l.cx, l.cy, 40);
      // atravessar o lago inteiro com o acelerador: consegue, e custa por volta de 1/3 da vida (parar no meio mata, ver acima)
      const mh = VEH[vehKind(v)].hp; v.x = l.cx - l.r * 1.2; v.y = l.cy; v.face = 0; v.spd = 0; v.hp = v.maxHp = mh; v.dying = false; v.destroyed = false; v.driverId = null; v.passId = null; P.inVehicle = v; P.dead = false; P.hp = 100; P.x = v.x; P.y = v.y;
      let tc = 0, cruzou = false; touchGas = 1; joy.active = true; joy.x = 1; joy.y = 0;
      for (let i = 0; i < 900; i++) { updateP(0.1); tc += 0.1; if (v.dying || v.destroyed) break; if (v.x > l.cx + l.r * 1.1) { cruzou = true; break; } }
      touchGas = 0; joy.active = false; joy.x = 0; P.inVehicle = null;
      o.vCruza = { cruzou, t: tc, perdeu: (mh - v.hp) / mh };
    }
    // em terra: recuperacao usa os multiplicadores (nutricao _sreg)
    const terra = (sreg, clima) => { base(); P.x = 300; P.y = 300; P.stam = 20; weather = clima || 'none'; for (let i = 0; i < 10; i++) { P._tsr = 1; P._sreg = sreg; updateP(0.1); } weather = 'none'; return P.stam - 20; };
    while (pointInLake(300, 300)) { break; }
    o.regenCheio = terra(1); o.regenFraco = terra(.5);
    // neve atrasa a recuperacao
    wxF = 1; const sn = terra(1, 'snow'); o.regenNeve = sn;
    return o;
  });
  console.log(JSON.stringify(r));
  ok(r.temLago, 'o mapa tem lago');
  ok(r.margem === 0, 'na margem do lago a fundura e 0 (' + r.margem + ')');
  ok(r.centroNoLago && r.centro > .95, 'no centro a fundura e ~1 (' + (r.centro || 0).toFixed(2) + ')');
  ok(r.sobe, 'da margem ao centro a fundura so cresce');
  ok(r.raso.stam > 99.5 && r.raso.hp === 100, 'no raso 30 s: folego e vida intactos (' + r.raso.stam.toFixed(1) + ')');
  ok(r.fundo.stam === 0 && r.fundoHp < 100, 'no fundo 30 s: folego zerou e comecou a afogar (hp ' + r.fundoHp.toFixed(1) + ')');
  ok(r.meioDeep > 0.2 && r.meioDeep < .95 && r.meio.stam > r.centro10.stam, 'no meio do caminho drena menos que no centro (' + r.meio.stam.toFixed(1) + ' x ' + r.centro10.stam.toFixed(1) + ')');
  ok(r.vRaso.hp > 159 && !r.vRaso.morreu, 'veiculo no raso do lago: sem dano (' + r.vRaso.hp.toFixed(1) + ')');
  ok(r.vFundo.morreu && r.vFundo.ate > 10 && r.vFundo.ate < 38, 'veiculo no fundo do lago: o motor afoga em alguns segundos (' + r.vFundo.ate.toFixed(1) + ' s)');
  ok(r.vCruza.cruzou && r.vCruza.perdeu > .1 && r.vCruza.perdeu < .5, 'atravessar o lago todo de veiculo: consegue e perde ' + Math.round(r.vCruza.perdeu * 100) + '% da vida em ' + r.vCruza.t.toFixed(0) + ' s');
  ok(r.volta > 60, 'de volta ao raso o folego se recupera (' + r.volta.toFixed(1) + ')');
  ok(r.regenCheio > 0 && Math.abs(r.regenFraco / r.regenCheio - .5) < .08, 'em terra a recuperacao segue a nutricao (' + r.regenFraco.toFixed(1) + ' x ' + r.regenCheio.toFixed(1) + ')');
  ok(r.regenNeve < r.regenCheio, 'neve atrasa a recuperacao (' + r.regenNeve.toFixed(1) + ' < ' + r.regenCheio.toFixed(1) + ')');
  // mar da cidade: sobe da areia em direcao ao limite do mapa
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; newGame(); });
  const m = await pg.evaluate(() => {
    for (const sd of [5, 1, 3, 8, 22, 2]) { worldSeed = sd; genWorld(sd); if (ORLA) break; }
    const o = { orla: !!ORLA }; if (!ORLA) return o; zombies.length = 0; animals.length = 0;
    let x = Math.round(WW / 2); for (let k = 0; k < 400; k++) { if (!onPier(x, orlaShore(x) + 8) && !onPier(x, WH - 10) && !onPier(x, orlaShore(x) + 55)) break; x += 7; }   // fora dos pieres (o deque nao e agua)
    const sh = orlaShore(x);
    o.areia = waterDeep(x, sh - 6); o.beira = waterDeep(x, sh + 8); o.meio = waterDeep(x, sh + 55); o.fundoMar = waterDeep(x, WH - 10);
    o.chafariz = lakes.filter(q => q.fountain).every(q => waterDeep(q.cx, q.cy) === 0);
    P.dead = false; P.hp = 100; P.stam = 100; P.exhausted = false; P.inVehicle = null; P.x = x; P.y = WH - 10;
    for (let i = 0; i < 300; i++) { P._tsr = 1; P._sreg = 1; updateP(0.1); if (P.dead) break; }
    o.longe = { stam: P.stam, hp: P.hp, dead: P.dead };
    P.dead = false; P.hp = 100; P.stam = 100; P.exhausted = false; P.x = x; P.y = sh + 8; for (let i = 0; i < 300; i++) { P._tsr = 1; P._sreg = 1; updateP(0.1); } o.perto = { stam: P.stam, hp: P.hp };
    return o;
  });
  console.log(JSON.stringify(m));
  ok(m.orla, 'a cidade tem orla');
  ok(m.areia === 0 && m.beira < .05, 'areia e beira do mar: raso (' + m.areia + ', ' + (m.beira || 0).toFixed(2) + ')');
  ok(m.meio > m.beira && m.fundoMar >= m.meio, 'mais para o mar, mais fundo (' + (m.meio || 0).toFixed(2) + ', ' + (m.fundoMar || 0).toFixed(2) + ')');
  ok(m.fundoMar > .6, 'perto do limite do mapa o mar e fundo (' + (m.fundoMar || 0).toFixed(2) + ')');
  ok(m.chafariz, 'chafariz da cidade nunca e fundo');
  ok(m.longe.stam === 0 && m.longe.hp < 100, 'longe da areia: afoga (hp ' + m.longe.hp.toFixed(1) + ')');
  ok(m.perto.stam > 99.5 && m.perto.hp === 100, 'perto da areia: tranquilo (' + m.perto.stam.toFixed(1) + ')');
  ok(errs.length === 0, 'sem erros de JS ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
