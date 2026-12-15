/* Lua de sangue (js/65-lua-de-sangue.js): a cada 7 dias a noite vira uma horda.
   Confere: dias e horarios da lua (7, 14, 21; 21h as 05h), primeira lua em ~65 min de jogo, relogio vermelho, sem dormir das 18h as 06h,
   3 ondas que crescem, zumbis que sabem onde o jogador esta e andam mais rapido, Chefe da Lua so na ultima onda (com saque ao cair),
   quebra de cerca, portao fechado, parede e porta do jogador SO nessa noite (parede demora mais; peca da cidade e portao aberto nao caem),
   spawn normal desligado durante a horda, recompensa ao amanhecer uma vez so (e nada para quem morreu), convidado do multiplayer sem spawn,
   estado no save (P.luaW), ceu avermelhado e olhos dos zumbis sem erro de script.
   Uso: node tests/teste-lua-sangue.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 700, height: 420 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; showScreen(null); newGame();
    zombies.length = 0; animals.length = 0; weather = 'none';
    const L = luaSangue, S = L.estado, o = {};
    const HA = (d, h) => (d - 1) * 24 + h;                                   // hora absoluta
    const setH = (d, h) => { T = (HA(d, h) - START_HOUR) / 24 * DAY_SECONDS; day = d; dark = darkness(h % 24); };
    const tk = (d, h, dt) => { setH(d, h); L.tick(dt === undefined ? 0.01 : dt); };
    const nz = () => zombies.filter(z => !z.dead);
    const livre = () => {   // um retangulo limpo perto do jogador para as pecas
      for (let ox = 120; ox < 900; ox += 40) for (let oy = -200; oy <= 200; oy += 40) {
        const cx = Math.round((P.x + ox) / 16) * 16, cy = Math.round((P.y + oy) / 16) * 16; let good = true;
        for (let px = cx - 80; px <= cx + 100 && good; px += 10) for (let py = cy - 40; py <= cy + 40; py += 10) if (solidPoint(px, py, 10) || bldNear(px, py, 30) || pointInLake(px, py)) { good = false; break; }
        if (good) return { x: cx / 16, y: cy / 16, px: cx, py: cy };
      }
      return null;
    };

    // ---- fases e horarios ----
    const fs = (d, h) => L.faseDe(HA(d, h));
    o.f6 = fs(6, 22); o.f7dia = fs(7, 10); o.f7noite = fs(7, 22); o.f8madr = fs(8, 4); o.f8seis = fs(8, 6); o.f8tarde = fs(8, 15); o.f14 = fs(14, 23); o.f15 = fs(15, 3); o.f21 = fs(21, 21); o.f1 = fs(1, 23);
    o.k = [fs(7, 22).k, fs(14, 22).k, fs(21, 22).k, fs(70, 22).k];
    o.tPrimeira = (HA(7, 21) - START_HOUR) / 24 * DAY_SECONDS / 60;           // minutos de jogo ate a 1a horda
    o.inten = [L.inten(10), L.inten(19.5), L.inten(22), L.inten(29.5), L.inten(31)];
    o.ondaIdx = [L.ondaIdx(20.9), L.ondaIdx(21), L.ondaIdx(23.7), L.ondaIdx(26.4), L.ondaIdx(28.9)];

    // ---- relogio vermelho e sem dormir ----
    tk(6, 12); o.cls6 = document.body.classList.contains('lua-dia'); o.sono6 = L.sono();
    tk(7, 10); o.cls7 = document.body.classList.contains('lua-dia'); o.noite7 = document.body.classList.contains('lua-noite'); o.sono7dia = L.sono();
    tk(7, 19.5); o.sono7 = L.sono(); o.msgSono = sleepBlock();
    tk(7, 22); o.noiteCls = document.body.classList.contains('lua-noite'); o.ativa = L.ativa();
    tk(3, 22); o.msgNormal = sleepBlock(); o.ativa3 = L.ativa(); o.cls3 = document.body.classList.contains('lua-dia');
    tk(8, 7); o.cls8 = document.body.classList.contains('lua-dia');
    o.vel = [(tk(7, 22), L.vel()), (tk(3, 22), L.vel())];

    // ---- horda: ondas crescentes e chefe so na ultima ----
    P.dead = false; zombies.length = 0; S.sk = ''; delete P.luaW; delete P.luaD;
    tk(7, 20.9); o.antes = nz().length + ':' + S.fila;
    tk(7, 21.05); o.w1 = S.w; o.fila1 = S.fila + nz().length; o.chefe1 = S.chefe;   // o primeiro lote ja pode ter nascido: fila + vivos = 18
    for (let i = 0; i < 120; i++) { setH(7, 21.05 + i * .02); L.tick(0.4); }   // deixa nascer
    const h1 = nz().filter(z => z.lua);
    o.nasceu1 = h1.length; o.cap = 55; o.todosLock = h1.every(z => z.lock > 0 && z.seen); o.semChefe1 = !nz().some(z => z.chefeLua); o.semTipo3 = !h1.some(z => z.kind === 3);
    tk(7, 23.7); o.w2 = S.w; o.fila2 = S.fila;
    tk(8, 2.4); o.w3 = S.w; o.chefe3 = S.chefe;
    zombies.length = 0; S.fila = 0;
    for (let i = 0; i < 40 && S.chefe; i++) { setH(8, 2.4 + i * .01); L.tick(0.4); }
    const boss = nz().find(z => z.chefeLua);
    o.boss = !!boss; o.bossKind = boss && boss.kind; o.bossMax = boss && boss.max; o.bossHp = boss && boss.hp; o.bossEh = boss && L.ehChefe(boss);
    // chefe comum (dia 8+) nao e o da lua
    const comum = spawnZ(P.x + 900, P.y, 3); o.comumEh = L.ehChefe(comum); comum.dead = true;
    // saque ao cair
    if (boss) { const n0 = items.length; boss.x = P.x + 50; boss.y = P.y; damageZ(boss, 1e6, 0, 0, false, null, { near: false }); o.dropBoss = items.length - n0; }
    // jogadores a mais: mais zumbis (so o anfitriao conta)
    zombies.length = 0; S.sk = ''; delete P.luaW;
    tk(7, 21.05); const solo = S.fila; S.sk = ''; delete P.luaW; S.fila = 0; S.wD = 0;
    const act = MP.active, host = MP.isHost; MP.active = true; MP.isHost = true; const rpOld = remotePlayers;
    remotePlayers = { a: { x: P.x + 40, y: P.y, alive: true } };
    tk(7, 21.05); o.fila2jog = S.fila; o.solo = solo;
    MP.isHost = false; zombies.length = 0; S.fila = 0; S.w = 0; S.wD = 0; delete P.luaW; for (let i = 0; i < 30; i++) { setH(7, 21.05 + i * .02); L.tick(0.4); }
    o.guestZ = nz().length; o.guestFila = S.fila;
    MP.active = act; MP.isHost = host; remotePlayers = rpOld;

    // ---- spawn normal desligado na horda (pelo quadro real update) ----
    zombies.length = 0; S.sk = ''; delete P.luaW; spawnTimer = -1;
    setH(7, 21.5); state = 'play';
    for (let i = 0; i < 90; i++) { spawnTimer = Math.min(spawnTimer, -1); update(1 / 30); }
    o.normaisNaHorda = nz().filter(z => !z.lua).length; o.hordaNoQuadro = nz().filter(z => z.lua).length;
    zombies.length = 0; setH(3, 22); S.sk = ''; spawnTimer = -1;
    for (let i = 0; i < 90; i++) { spawnTimer = Math.min(spawnTimer, -1); update(1 / 30); }
    o.normaisFora = nz().length;

    // ---- zumbi sabe onde o jogador esta (sem ver) ----
    zombies.length = 0; S.sk = '';
    const longe = () => { const z = spawnZ(P.x - 380, P.y, 0); z.face = Math.PI; z.lock = 0; z.seen = false; z.alert = 0; z.lastSeen = null; return z; };
    tk(3, 22); let za = longe(); for (let i = 0; i < 20; i++) updateZ(za, 1 / 30); o.cegoNormal = za.lock > 0 || za.seen; za.dead = true;
    tk(7, 22); za = longe(); for (let i = 0; i < 20; i++) updateZ(za, 1 / 30); o.sabeLua = za.lock > 0 && za.seen && !!za.lastSeen; za.dead = true;

    // ---- quebra das pecas do jogador ----
    const base = livre(); o.base = !!base;
    const duelo = (g, o2, ligado, kind, max) => {   // zumbi de um lado, jogador do outro; devolve segundos ate a peca cair (-1 = nao caiu)
      zombies.length = 0; S.sk = ''; fenceCityClear(); fenceLoad([]);
      const pc = base; fenceRemote({ x: pc.x, y: pc.y, d: 'v', g: g, o: o2 });
      if (o2 === 'cidade') { fenceLoad([]); fenceCityAdd([[pc.x, pc.y, 1, 0]]); }
      if (ligado) tk(7, 22); else tk(3, 22);
      P.x = pc.px + 60; P.y = pc.py + 8; P.moving = false; P.dead = false; P.inVehicle = null;
      const z = spawnZ(pc.px - 10, pc.py + 8, kind || 0); z.face = 0; z.hp = z.max = 1e6; z.dmg = 0;
      let t = 0; const n0 = fenceList().length;
      while (t < (max || 40)) { if (ligado) L.tick(1 / 30); z.x = Math.min(z.x, pc.px - 4); updateZ(z, 1 / 30); t += 1 / 30; if (fenceList().length < n0) return t; }
      return -1;
    };
    if (base) {
      o.cercaNormal = duelo(0, 0, false);
      o.cercaLua = duelo(0, 0, true);
      o.portaoLua = duelo(1, 0, true);
      o.paredeLua = duelo(2, 0, true, 0, 60);
      o.portaLua = duelo(3, 0, true, 0, 60);
      o.portaoAberto = duelo(1, 1, true, 0, 15);
      o.cidade = duelo(0, 'cidade', true, 0, 30);
      o.brute = duelo(2, 0, true, 2, 60);
      // dano aparece nas pecas que ainda estao de pe (rede: structDmg)
      zombies.length = 0; fenceCityClear(); fenceLoad([]); fenceRemote({ x: base.x, y: base.y, d: 'v', g: 2, o: 0 }); tk(7, 22);
      P.x = base.px + 60; P.y = base.py + 8; const z2 = spawnZ(base.px - 10, base.py + 8, 0); z2.face = 0; z2.hp = z2.max = 1e6; z2.dmg = 0;
      for (let i = 0; i < 90; i++) { L.tick(1 / 30); z2.x = Math.min(z2.x, base.px - 4); updateZ(z2, 1 / 30); }
      const pe = fenceAt(base.x, base.y, 'v'); o.hpParede = pe ? pe.hp : -1; o.marcaParede = pe ? pe._hit > 0 : false; o.paredeDePe = !!pe;
      // com a lua desligada o mesmo zumbi nao arranha
      zombies.length = 0; fenceCityClear(); fenceLoad([]); fenceRemote({ x: base.x, y: base.y, d: 'v', g: 2, o: 0 }); tk(3, 22);
      const z3 = spawnZ(base.px - 10, base.py + 8, 0); z3.face = 0; z3.hp = z3.max = 1e6; z3.dmg = 0;
      for (let i = 0; i < 90; i++) { z3.x = Math.min(z3.x, base.px - 4); updateZ(z3, 1 / 30); }
      const p3 = fenceAt(base.x, base.y, 'v'); o.hpParedeNormal = p3 ? (p3.hp === undefined ? 6 : p3.hp) : -1;
      fenceLoad([]); zombies.length = 0;
    }

    // ---- recompensa ao amanhecer ----
    zombies.length = 0; P.dead = false; delete P.luaD; delete P.luaW; S.sk = '';
    const inv0 = { ammo: countInv('ammo'), medkit: countInv('medkit'), bandage: countInv('bandage') };
    tk(7, 22); tk(8, 5.02); o.luaD = P.luaD; o.ammoGanhou = countInv('ammo') - inv0.ammo; o.medkitGanhou = countInv('medkit') - inv0.medkit;
    tk(7, 22); tk(8, 5.02); o.semRepetir = countInv('medkit') - inv0.medkit;
    delete P.luaD; P.dead = true; const med1 = countInv('medkit'); tk(7, 22); tk(8, 5.02); o.morto = countInv('medkit') - med1 + ':' + P.luaD; P.dead = false;
    delete P.luaD; S.sk = ''; const m2 = countInv('medkit'); tk(8, 5.5); o.carregouDepois = countInv('medkit') - m2;   // carregou o jogo depois do fim: nao ganha

    // ---- save: ondas ja lancadas ----
    zombies.length = 0; S.sk = ''; delete P.luaW; tk(7, 21.05); const luaW1 = P.luaW; state = 'play';
    o.salvou = saveGame(); const sv = JSON.parse(localStorage.getItem(slotKey(curSlot))); o.luaWsave = sv && sv.P && sv.P.luaW; o.luaW1 = luaW1;
    S.wD = 0; S.fila = 0; S.w = 0; zombies.length = 0; tk(7, 21.5); o.reload = S.w + ':' + S.fila;

    // ---- visual ----
    zombies.length = 0; S.sk = ''; delete P.luaW;
    const media = () => { const d = ctx.getImageData(Math.floor(W * .1), Math.floor(H * .1), Math.floor(W * .8), Math.floor(H * .8)).data; let rr = 0, gg = 0, bb = 0, n = 0; for (let i = 0; i < d.length; i += 40) { rr += d[i]; gg += d[i + 1]; bb += d[i + 2]; n++; } return [rr / n, gg / n, bb / n]; };
    const zv = spawnZ(P.x + 40, P.y, 0); zv.hp = zv.max = 100;
    setH(6, 22); L.tick(0.01); render(); const mN = media();
    setH(7, 22); L.tick(0.01); render(); const mL = media();
    o.cor = [mN.map(v => Math.round(v)), mL.map(v => Math.round(v))];
    o.avermelhou = (mL[0] - (mL[1] + mL[2]) / 2) > (mN[0] - (mN[1] + mN[2]) / 2) + 1;
    o.nightC = [L.nightC('4,10,22'), (tk(3, 22), L.nightC('4,10,22'))];
    zombies.length = 0;
    return o;
  });
  console.log(JSON.stringify(r));
  // fases
  ok(r.f6 === null && r.f1 === null && r.f8tarde === null && r.f8seis === null, 'nao ha lua nos dias 1 a 6, no dia 8 depois das 06h nem antes da primeira');
  ok(r.f7dia && r.f7dia.D === 7 && r.f7dia.t === 10 && r.f7noite.t === 22 && r.f8madr && r.f8madr.D === 7 && Math.abs(r.f8madr.t - 28) < 1e-9, 'a lua do dia 7 vai do 00h do dia 7 ate as 06h do dia 8 (a madrugada ainda e a noite do dia 7)');
  ok(r.f14 && r.f14.D === 14 && r.f15 && r.f15.D === 14 && r.f21 && r.f21.D === 21, 'repete a cada 7 dias: 14 e 21');
  ok(r.k.join() === '1,2,3,5', 'a lua numero k sobe a horda e trava em 5 (' + r.k.join() + ')');
  ok(Math.abs(r.tPrimeira - 65) < .5, 'a primeira horda (21h do dia 7) chega com ~65 min de jogo (' + r.tPrimeira.toFixed(1) + ')');
  ok(r.inten[0] === 0 && r.inten[1] > 0 && r.inten[1] < 1 && r.inten[2] === 1 && r.inten[3] > 0 && r.inten[3] < 1 && r.inten[4] === 0, 'intensidade do vermelho: 0 de dia, sobe das 18h as 21h, cheia ate 05h, some ate 06h');
  ok(r.ondaIdx.join() === '0,1,2,3,3', 'ondas: 21h, 23h40 e 02h20 (' + r.ondaIdx.join() + ')');
  // relogio e sono
  ok(!r.cls6 && r.cls7 && !r.noite7 && r.noiteCls && !r.cls3 && !r.cls8, 'relogio vermelho so no dia da lua (e pulsa durante a horda)');
  ok(!r.sono6 && !r.sono7dia && r.sono7 && /lua de sangue/.test(r.msgSono), 'nao da para dormir das 18h as 06h da lua, com o motivo na tela (' + r.msgSono + ')');
  ok(!/lua de sangue/.test(r.msgNormal || '') && !r.ativa3 && r.ativa, 'em noite comum continua dormindo normalmente e a horda so existe na lua');
  ok(r.vel[0] === 1.18 && r.vel[1] === 1, 'zumbis 18% mais rapidos so na horda');
  // horda
  ok(r.antes === '0:0', 'antes das 21h nada nasce');
  ok(r.w1 === 1 && r.fila1 === 18 && !r.chefe1, 'onda 1 as 21h: 18 zumbis e sem chefe (' + r.w1 + ',' + r.fila1 + ')');
  ok(r.nasceu1 > 0 && r.nasceu1 <= r.cap, 'os zumbis nascem aos poucos e nunca passam do teto de vivos (' + r.nasceu1 + ' de ' + r.cap + ')');
  ok(r.todosLock, 'os zumbis da horda ja nascem sabendo onde o jogador esta');
  ok(r.semChefe1 && r.semTipo3, 'o tipo Chefe nao nasce nas ondas comuns');
  ok(r.w2 === 2 && r.fila2 > 18, 'onda 2 as 23h40 traz mais zumbis (' + r.fila2 + ' na fila)');
  ok(r.w3 === 3 && r.chefe3, 'onda 3 as 02h20 chama o chefe');
  ok(r.boss && r.bossKind === 3 && r.bossMax >= 100 && r.bossEh, 'o Chefe da Lua nasce com mais vida que um Chefe comum (' + Math.round(r.bossMax) + ')');
  ok(r.comumEh === false, 'um Chefe comum nao e confundido com o da lua');
  ok(r.dropBoss >= 10, 'o chefe solta suprimentos ao cair (' + r.dropBoss + ' itens)');
  ok(r.fila2jog > r.solo, 'cada jogador a mais na sala traz mais zumbis (' + r.solo + ' -> ' + r.fila2jog + ')');
  ok(r.guestZ === 0 && r.guestFila === 0, 'o convidado do multiplayer nao faz nascer zumbi (quem manda e o anfitriao)');
  ok(r.hordaNoQuadro > 0 && r.normaisNaHorda === 0, 'pelo quadro real do jogo: na horda so nascem os da horda (' + r.hordaNoQuadro + ') e nenhum comum (' + r.normaisNaHorda + ')');
  ok(r.normaisFora > 0, 'fora da lua o spawn normal continua (' + r.normaisFora + ')');
  ok(r.cegoNormal === false && r.sabeLua, 'na lua o zumbi longe e sem ver sabe onde o jogador esta; numa noite comum nao');
  // quebra
  ok(r.base, 'achou espaco livre para o teste das pecas');
  ok(r.cercaNormal === -1, 'fora da lua o zumbi NAO quebra a cerca (como sempre foi)');
  ok(r.cercaLua > 2 && r.cercaLua < 14, 'na lua o zumbi derruba a cerca (' + (r.cercaLua || 0).toFixed(1) + ' s)');
  ok(r.portaoLua > 0, 'derruba o portao fechado (' + (r.portaoLua || 0).toFixed(1) + ' s)');
  ok(r.paredeLua > r.cercaLua * 1.5, 'a parede aguenta mais que a cerca (' + (r.paredeLua || 0).toFixed(1) + ' s contra ' + (r.cercaLua || 0).toFixed(1) + ' s)');
  ok(r.portaLua > r.cercaLua, 'derruba a porta do jogador (' + (r.portaLua || 0).toFixed(1) + ' s)');
  ok(r.brute > 0 && r.brute < r.paredeLua, 'o Brutamonte derruba bem mais rapido que o zumbi comum (' + (r.brute || 0).toFixed(1) + ' s contra ' + (r.paredeLua || 0).toFixed(1) + ' s)');
  ok(r.portaoAberto === -1, 'portao aberto nao e quebrado (o zumbi passa por ele)');
  ok(r.cidade === -1, 'a cerca da cidade nunca cai');
  ok(r.paredeDePe && r.hpParede > 0 && r.hpParede < 6 && r.marcaParede, 'a parede que ainda esta de pe mostra o dano (vida ' + (r.hpParede || 0).toFixed(2) + ' de 6)');
  ok(r.hpParedeNormal === 6, 'sem lua a parede nao leva dano nenhum');
  // recompensa
  ok(r.luaD === 7 && r.ammoGanhou > 0 && r.medkitGanhou >= 1, 'ao amanhecer quem esta vivo ganha a recompensa (munição +' + r.ammoGanhou + ', kit médico +' + r.medkitGanhou + ')');
  ok(r.semRepetir === r.medkitGanhou, 'a recompensa vem uma vez so por lua');
  ok(/^0:/.test(r.morto), 'quem morreu na noite nao ganha (' + r.morto + ')');
  ok(r.carregouDepois === 0, 'carregar o jogo depois do fim da horda nao da recompensa');
  // save
  ok(r.salvou && r.luaWsave === 71 && r.luaW1 === 71, 'o jogo guarda quantas ondas ja vieram (P.luaW = dia*10 + ondas)');
  ok(r.reload === '1:0', 'carregando no meio da horda nao relanca a onda que ja veio (' + r.reload + ')');
  // visual
  ok(r.avermelhou, 'o quadro da lua fica mais vermelho que a mesma hora numa noite comum (' + JSON.stringify(r.cor) + ')');
  ok(r.nightC[0] !== '4,10,22' && r.nightC[1] === '4,10,22', 'a cor da noite so puxa para o vermelho na lua (' + r.nightC.join(' | ') + ')');
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
