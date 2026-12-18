/* Defesa da base: Reforco (melhora madeira > pedra > metal com Sucata, repara), Armadilha de espinhos e Torre de defesa.
   Confere custos, vida por material, salvar/carregar, multiplayer (eventos), armadilha ferindo so zumbi, torre solida,
   SUBIR/DESCER sem zumbi alcancar, queda na lua de sangue, desenho sem erro e Sucata no loot.
   Uso: node tests/teste-defesa-base.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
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
    const o = {}; const CELL = 16;
    window.requestAnimationFrame = () => 0;
    zombies.length = 0; animals.length = 0; trees.length = 0; rocks.length = 0; items.length = 0; lakes.length = 0; blds.length = 0;
    if (window.logList) logList().length = 0; if (window.wellList) wellList().length = 0; rebuildSolidGrid(); P.inside = null; P.hp = 100;
    const rec = n => RECIPES.find(q => q.out === n);
    o.recipes = ['reinforce', 'trap', 'dtower'].every(n => !!rec(n) && BUILD_TOOLS.includes(n) && !!WEAPONS[n] && !!ITEMS[n]) && !!ITEMS.scrap;
    o.custos = JSON.stringify(rec('reinforce').need) === '{"wood":3,"stone":4}' && JSON.stringify(rec('trap').need) === '{"wood":3}' && JSON.stringify(rec('dtower').need) === '{"wood":6,"stone":3}';
    o.loot = ['garage', 'warehouse', 'gas', 'mil', 'police', 'car'].every(k => LOOT[k] && 'scrap' in LOOT[k]);
    // ---------- Reforco: madeira > pedra > metal ----------
    P.x = 1700; P.y = 1700; P.face = Math.PI / 2;
    const cx = Math.floor(P.x / CELL), cy = Math.floor((P.y + 26) / CELL);
    fenceLoad([[cx, cy, 0, 2, 0]]);   // parede de madeira
    const f = fenceList().find(q => q.x === cx && q.y === cy);
    o.achou = !!f; if (!f) return o;
    P.inv = [{ t: 'wood', n: 10 }, { t: 'stone', n: 10 }, { t: 'scrap', n: 10 }];
    P.tool = 'reinforce'; P.face = Math.PI / 2; P.x = cx * CELL + CELL / 2; P.y = cy * CELL - 10;
    const hp0 = fmax(f); o.hp0 = hp0;
    let it = fenceIntent(); o.intent1 = it && (it.act || it.bad || null);
    fenceBuild(); o.m1 = f.m | 0; o.stone = countInv('stone'); o.hp1 = fmax(f);
    fenceBuild(); o.m2 = f.m | 0; o.scrap = countInv('scrap'); o.hp2 = fmax(f);
    fenceBuild(); o.m3 = f.m | 0;   // no maximo: nada acontece
    o.hpSobe = o.hp1 > hp0 && o.hp2 > o.hp1;
    // dano e reparo
    f.hp = 2; const st = countInv('wood'); const sc = countInv('scrap');
    fenceBuild(); o.reparou = f.hp >= fmax(f) - .01; o.gastouMat = (countInv('scrap') === sc - 1 || countInv('wood') === st - 1 || countInv('stone') < 100);
    // salvar e carregar mantem o material
    const pk = fencePack(); fenceLoad([]); o.zerou = fenceList().length === 0; fenceLoad(pk);
    const f2 = fenceList().find(q => q.x === cx && q.y === cy); o.salvoM = f2 && (f2.m | 0) === 2;
    // sem material: nao melhora
    f2.m = 0; P.inv = [{ t: 'wood', n: 5 }]; P.tool = 'reinforce'; fenceBuild(); o.semPedra = (f2.m | 0) === 0;
    // multiplayer: pacote remoto carrega m
    fenceRemote({ x: 3, y: 3, d: 'h', g: 2, m: 1 }); const fr = fenceList().find(q => q.x === 3 && q.y === 3); o.remotoM = !!fr && (fr.m | 0) === 1;
    fenceLoad([]);
    // ---------- Armadilha ----------
    P.inv = [{ t: 'wood', n: 8 }, { t: 'stone', n: 6 }]; P.x = 1700; P.y = 1700; P.face = 0; P.tool = 'trap'; P.dt = 0;
    defReset(); defBuild(); o.trapN = defList().length; o.trapWood = countInv('wood');
    const tr = defList()[0]; o.trapOk = !!tr && tr.k === 'trap';
    defBuild(); o.noOverlap = defList().length === 1;   // mesma casa: nao empilha
    o.trapNaoSolida = !querySolidNear(tr.x, tr.y - 3, 40).some(q => q.ref === tr);
    // jogador pisa: nada acontece
    P.x = tr.x; P.y = tr.y - 3; const hpP = P.hp; for (let i = 0; i < 20; i++) defTick(.1); o.jogadorIleso = P.hp === hpP && tr.hp === 12;
    // zumbi pisa: toma dano e a armadilha gasta
    P.x = tr.x - 60; P.y = tr.y;
    const z = spawnZ(tr.x, tr.y - 3, 0); const zh = z.hp; z.vx = 0; z.vy = 0;
    T += 2; defTick(.1); o.zFerido = z.hp < zh || z.dead; o.desgasta = tr.hp < 12;
    const zh2 = z.hp; T += .2; defTick(.1); o.cadencia = z.hp === zh2 || z.dead;   // 0,8 s entre golpes
    // quebra quando o hp acaba
    zombies.length = 0; const tr2 = defList()[0];
    if (tr2) { tr2.hp = 1; const z2 = spawnZ(tr2.x, tr2.y - 3, 0); z2.hp = 999; T += 2; defTick(.1); o.quebrou = defList().length === 0; zombies.length = 0; }
    // reparo da armadilha com Reforco
    P.inv = [{ t: 'wood', n: 5 }, { t: 'stone', n: 6 }]; P.x = 1700; P.y = 1700; P.face = 0; P.tool = 'trap'; defBuild();
    const tr3 = defList()[0]; tr3.hp = 3;
    P.tool = 'reinforce'; P.x = tr3.x - 14; P.y = tr3.y - 3; P.face = 0; const w0 = countInv('wood');
    fenceBuild(); o.armReparada = tr3.hp === 12 && countInv('wood') === w0 - 1;
    // salvar/carregar
    const dp = defPack(); defReset(); o.defZerou = defList().length === 0; defLoad(dp); o.defCarregou = defList().length === 1 && defList()[0].hp === 12;
    // eventos de rede
    defRemote('defAdd', { k: 'tower', x: 900, y: 900 }); o.remAdd = defList().some(d => d.k === 'tower' && d.x === 900);
    defRemote('defHp', { k: 'tower', x: 900, y: 900, hp: 5 }); o.remHp = defList().find(d => d.k === 'tower').hp === 5;
    defRemote('defDel', { k: 'tower', x: 900, y: 900 }); o.remDel = !defList().some(d => d.k === 'tower');
    // ---------- Torre ----------
    defReset(); P.inv = [{ t: 'wood', n: 20 }, { t: 'stone', n: 10 }]; P.x = 1700; P.y = 1700; P.face = 0; P.tool = 'dtower';
    defBuild(); const tw = defList()[0]; o.towerOk = !!tw && tw.k === 'tower'; o.towerCusto = countInv('wood') === 12 && countInv('stone') === 6;
    if (!tw) return o;
    o.towerSolida = querySolidNear(tw.x, tw.y - 10, 40).some(q => q.ref === tw);
    P.tool = null; P.x = tw.x - 30; P.y = tw.y; const nr = defNear(); o.perto = !!nr && nr.t === tw;
    defUp(tw); o.subiu = P.dt === 1 && P._dtw === tw;
    // zumbis em volta nao ferem quem esta no alto
    P.hp = 100; zombies.length = 0; for (let i = 0; i < 4; i++) spawnZ(tw.x + (i - 2) * 8, tw.y + 10, 0);
    for (let i = 0; i < 60; i++) { try { update(.05); } catch (e) { o.updErr = e.message; break; } }
    o.alto = P.dt === 1 && P.hp >= 100; o.fixoNoAlto = Math.abs(P.x - tw.x) < 1;
    try { ctx.save(); drawDef(tw); ctx.restore(); o.desenha = true; } catch (e) { o.desenha = false; o.desErr = e.message; }
    defDown(); o.desceu = !P.dt && Math.hypot(P.x - tw.x, P.y - tw.y) < 40;
    // lua de sangue: zumbis derrubam a torre e quem esta la em cima desce ileso
    defUp(tw); zombies.length = 0; const hpAntes = P.hp; let caiu = false;
    const zz = { x: tw.x, y: tw.y + 12, kind: 0, r: 6, dead: false, face: -Math.PI / 2 };
    for (let i = 0; i < 400 && !caiu; i++) { defZombieHit(zz, .1, 1.5, -Math.PI / 2); caiu = !defList().includes(tw); }
    o.caiu = caiu; o.desceCaindo = !P.dt && P.hp === hpAntes;
    // desmontar com golpe devolve material
    defReset(); P.inv = [{ t: 'wood', n: 20 }, { t: 'stone', n: 10 }]; P.x = 1700; P.y = 1700; P.face = 0; P.tool = 'dtower'; defBuild();
    const t2 = defList()[0]; const wd = countInv('wood');
    defHit({ o: t2, x: t2.x, y: t2.y }, { chopRate: 100, cd: .1 }); o.desmontou = defList().length === 0 && countInv('wood') === wd + 4;
    // desenhos sem erro (armadilha, fantasmas, pecas em pedra e metal)
    try {
      defLoad([[0, 1750, 1750, 12], [1, 1800, 1800, 26]]);
      for (const d of defList()) { ctx.save(); drawDef(d); ctx.restore(); }
      P.tool = 'trap'; ctx.save(); drawDefGhost(); ctx.restore(); P.tool = 'dtower'; ctx.save(); drawDefGhost(); ctx.restore();
      fenceLoad([[cx, cy, 0, 2, 1], [cx + 1, cy, 0, 2, 2], [cx + 2, cy, 0, 0, 1], [cx + 3, cy, 0, 0, 2], [cx + 4, cy, 0, 1, 2], [cx + 5, cy, 0, 3, 1]]);
      P.tool = 'reinforce'; ctx.save(); drawFenceGhost(); ctx.restore();
      for (const q of fenceList()) { ctx.save(); drawFence0(q, R); ctx.restore(); }
      o.desenhos = true;
    } catch (e) { o.desenhos = false; o.desenhoErr = e.message; }
    return o;
  });
  console.log(JSON.stringify(r));
  ok(r.recipes, 'receitas, ferramentas e itens (Reforco, Armadilha, Torre, Sucata) existem');
  ok(r.custos, 'custos de fabricar: reforco 3 madeiras 4 pedras, armadilha 3 madeiras, torre 6 madeiras 3 pedras');
  ok(r.loot, 'Sucata aparece no loot de garagem, galpao, posto, militar, delegacia e carro');
  ok(r.achou, 'parede de teste criada');
  ok(r.m1 === 1 && r.m2 === 2 && r.m3 === 2, 'Reforco melhora madeira > pedra > metal e para no metal');
  ok(r.stone === 7 && r.scrap === 7, 'melhoria da parede gasta 3 pedras e depois 3 sucatas');
  ok(r.hpSobe, 'vida maxima sobe a cada material');
  ok(r.reparou, 'Reforco conserta peca danificada');
  ok(r.salvoM, 'material da peca vai no save');
  ok(r.semPedra, 'sem material nao melhora');
  ok(r.remotoM, 'multiplayer: peca remota chega com o material');
  ok(r.trapN === 1 && r.trapOk && r.trapWood === 6, 'armadilha custa 2 madeiras e e colocada na casa a frente');
  ok(r.noOverlap && r.trapNaoSolida, 'armadilha nao empilha e nao e solida');
  ok(r.jogadorIleso, 'armadilha nao fere o jogador');
  ok(r.zFerido && r.desgasta && r.cadencia, 'armadilha fere o zumbi a cada 0,8 s e se desgasta');
  ok(r.quebrou, 'armadilha some quando acaba a vida');
  ok(r.armReparada, 'Reforco repara armadilha com 1 madeira');
  ok(r.defZerou && r.defCarregou, 'armadilhas e torres vao no save');
  ok(r.remAdd && r.remHp && r.remDel, 'eventos de rede defAdd, defHp e defDel');
  ok(r.towerOk && r.towerCusto, 'torre custa 8 madeiras e 4 pedras');
  ok(r.towerSolida, 'torre e solida');
  ok(r.perto && r.subiu, 'SUBIR leva ao alto da torre');
  ok(!r.updErr && r.alto && r.fixoNoAlto, 'zumbis em volta nao ferem quem esta no alto e o jogador fica parado');
  ok(r.desceu, 'DESCER leva ao pe da torre');
  ok(r.caiu && r.desceCaindo, 'na lua de sangue a torre cai e quem esta la em cima desce ileso');
  ok(r.desmontou, 'bater desmonta a torre e devolve 4 madeiras');
  ok(r.desenha && r.desenhos, 'desenhos sem erro (' + (r.desErr || r.desenhoErr || '') + ')');
  ok(errs.length === 0, 'sem erros de pagina (' + errs.join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
