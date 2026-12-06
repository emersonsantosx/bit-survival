/* Gore dos zumbis (js/40-gore.js): sangue na direcao do golpe, morte diferente por arma, pedacos com as cores do zumbi que voam, caem e somem,
   limites para nao pesar, agua, dentro de predios, nada no save e a mesma morte nas duas telas do multiplayer.
   Uso: node tests/teste-gore.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const errs = [];
  const open = async () => { const pg = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
    await pg.evaluate(() => {
      window.requestAnimationFrame = () => 0; window.goreSpare = () => false;   // aqui o golpe forte mata de vez (o sorteio que poupa o zumbi tem teste proprio: teste-gore-poupar.js)
      window.mkZ = (x, y, kind, si, id) => { const t = ZTYPES[kind || 0], l = zombieLook(kind || 0, si || 0);
        return { netId: id || ('z' + Math.floor(x + y)), x, y, kind: kind || 0, si: si || 0, skin: l.skin, shirt: l.shirt, hp: 1, max: t.hp, r: t.r, dmg: t.dmg, spd: t.spd, crawler: !!t.crawler, vx: 0, vy: 0, face: 0, anim: 0, hit: 0, cd: 0, lock: 0, alert: 0, lunge: 0 }; };
      window.area = () => { for (let y = 500; y < WH - 500; y += 60) for (let x = 500; x < WW - 500; x += 60) { let livre = true; for (let dx = -110; dx <= 110 && livre; dx += 20) for (let dy = -80; dy <= 80; dy += 20) if (solidPoint(x + dx, y + dy, 6) || pointInLake(x + dx, y + dy)) { livre = false; break; } if (livre) return [x, y]; } return null; };
      window.mundo = m => { localStorage.clear(); selectedMap = m; pendingSlot = 1; showScreen(null); newGame(); state = 'play'; zombies.length = 0; animals.length = 0; weather = 'none'; const a = area(); P.x = a[0]; P.y = a[1]; P.inside = null; };
      window.passo = s => { for (let i = 0; i < s * 30; i++) goreUpdate(1 / 30, 1); };
    }); return pg; };
  const pg = await open();

  const r = await pg.evaluate(() => {
    const o = {}; mundo('forest'); const G = goreState, x = P.x + 40, y = P.y;
    /* causa -> tipo de morte */
    o.tipos = [['katana'], ['axe'], ['bat'], ['pickaxe'], ['fists'], ['hoe'], ['pistol'], ['smg'], ['rifle'], ['shotgun', 1], ['shotgun', 0], ['spear'], ['bow']].map(c => goreKind({ wn: c[0], near: !!c[1] }))
      .concat([goreKind({ ca: 'car' }), goreKind({ ca: 'boom' }), goreKind({ wn: null })]).join(' ');
    const matar = (wn, i, opt) => { goreReset(); const z = mkZ(x, y, (opt && opt.kind) || 0, i % 5); zombies.push(z); damageZ(z, 999, 60, 0, false, wn, opt); return { z, tipos: G().pieces.map(p => p.type), vs: G().pieces.map(p => p.type + ':' + p.v) }; };
    /* golpe sem matar: sangue na direcao do tiro */
    goreReset(); const v = mkZ(x, y); v.hp = 500; v.max = 500; zombies.push(v); for (let i = 0; i < 12; i++) damageZ(v, 1, 60, 0, false, 'pistol'); const d = G().drops;
    o.golpe = d.length > 20 && d.filter(q => q.vx > 0).length > d.length * .6 && !G().pieces.some(p => p.type === 'body');
    /* mortes por arma, varias vezes para passar por todos os sorteios */
    const juntos = (wn, opt) => { const s = new Set(); let min = 99, max = 0; for (let i = 0; i < 40; i++) { const m = matar(wn, i, opt); m.vs.forEach(t => s.add(t)); min = Math.min(min, m.tipos.length); max = Math.max(max, m.tipos.length); } return { s, min, max }; };
    const cut = juntos('katana'), crush = juntos('bat'), bullet = juntos('pistol'), rifle = juntos('rifle'), burst = juntos('shotgun', { near: true }), longe = juntos('shotgun', { near: false }), car = juntos(null, { ca: 'car', a: 0 }), boom = juntos(null, { ca: 'boom', a: 0 });
    o.cut = cut.s.has('head:') && cut.s.has('body:H') && cut.s.has('arm:') && cut.s.has('body:A') && cut.s.has('upper:') && cut.s.has('lower:');
    o.crush = crush.s.has('body:K') && crush.s.has('skull:') && crush.s.has('brain:') && !crush.s.has('head:');
    o.bullet = bullet.s.has('body:F') && bullet.s.has('body:HF') && !bullet.s.has('upper:') && bullet.max < 12;
    o.rifle = rifle.s.has('head:') && rifle.s.has('body:O');
    o.burst = burst.min >= 16 && burst.s.has('head:') && burst.s.has('arm:') && burst.s.has('upper:H') && longe.max < burst.min && longe.s.has('body:OF');
    o.espalha = car.s.has('head:') && car.s.has('leg:') && boom.s.has('upper:H') && boom.s.has('arm:');
    /* rastejante nao tem pernas */
    const cr = juntos('shotgun', { near: true, kind: 5 }); o.crawler = !cr.s.has('leg:') && !cr.s.has('lower:');
    /* cores do proprio zumbi */
    const m = matar('katana', 3); o.cores = m.tipos.length > 0 && G().pieces.every(p => p.pal.shirt === m.z.shirt && p.pal.skin === m.z.skin);
    o.mortoSai = m.z.dead === true;
    /* voam, caem, escorregam e param no chao */
    matar('shotgun', 1, { near: true }); const noAr = G().pieces.filter(p => p.z > 1).length; const ini = G().pieces.map(p => [p.x, p.y]);
    passo(3); o.voa = noAr > 8 && G().pieces.every(p => p.z === 0 && !p.air) && G().drops.length === 0 && G().pieces.some((p, i) => Math.hypot(p.x - ini[i][0], p.y - ini[i][1]) > 20);
    o.mancha = G().stains.length > 15 && G().stains.some(s => s.pool);
    /* somem sozinhos; chuva lava mais depressa */
    passo(45); o.somem = G().pieces.length === 0 && G().stains.length === 0;
    matar('katana', 1); for (let i = 0; i < 12 * 30; i++) goreUpdate(1 / 30, 3.2); o.chuva = G().pieces.length === 0;
    /* pelo laco do jogo tambem (update) */
    matar('katana', 1); const z0 = G().pieces[0].z; for (let i = 0; i < 75; i++) update(1 / 30); o.noJogo = G().pieces.length > 0 && G().pieces.every(p => p.z === 0) && z0 > 0;
    /* limites: horda inteira morrendo junto */
    goreReset(); for (let i = 0; i < 80; i++) { const z = mkZ(x + (i % 10) * 6, y + (i / 10 | 0) * 5); damageZ(z, 999, 60, 0, false, 'shotgun', { near: true }); }
    const c = G().caps; o.limite = G().pieces.length <= c.p && G().drops.length <= c.d && G().stains.length <= c.s; o.caps = [G().pieces.length, G().drops.length, G().stains.length].join('/');
    let t0 = performance.now(); for (let i = 0; i < 60; i++) goreUpdate(1 / 60, 1); o.msUpdate = (performance.now() - t0) / 60;
    /* nao entra no save; mundo novo comeca limpo */
    const antes = JSON.stringify((saveGame(), localStorage.getItem(slotKey(1)))); o.save = antes.indexOf('pieces') < 0 && antes.indexOf('stains') < 0 && antes.indexOf('_gh') < 0;
    mundo('forest'); o.reset = G().pieces.length === 0 && G().drops.length === 0 && G().stains.length === 0;
    /* ataques de verdade: katana e pistola pelo botao de atacar */
    const real = (wn) => { goreReset(); zombies.length = 0; const z = mkZ(P.x + 18, P.y); zombies.push(z); P.weapon = wn; P.cd = 0; P.face = 0; P.ammo = 30; attack(); return z.dead && G().pieces.some(p => p.type === 'body' || p.type === 'upper'); };
    o.real = real('katana') && real('pistol') && real('bat') && real('rifle');
    /* atropelamento: a causa chega ate o gore */
    goreReset(); zombies.length = 0; const veh = vehicles.find(q => !q.destroyed); veh.x = P.x; veh.y = P.y; veh.face = 0; veh.spd = 120; veh.hp = 100; P.inVehicle = veh; veh.driverId = myNetId(); const zc = mkZ(P.x + 14, P.y); zombies.push(zc); update(1 / 60);
    o.atropela = zc.dead && zc._gh.ca === 'car' && G().pieces.some(p => p.type === 'lower' || p.type === 'upper'); P.inVehicle = null;
    /* agua: pedaco afunda e nao deixa mancha no lago */
    goreReset(); const lk = lakes.find(l => !l.fountain && !l.frozen); const zw = mkZ(lk.cx, lk.cy); damageZ(zw, 999, 1, 0, false, 'katana'); passo(1);
    o.agua = G().pieces.some(p => p.water) && !G().stains.some(s => pointInLake(s.x, s.y));
    passo(5); o.afunda = !G().pieces.some(p => p.water);
    return o;
  });
  ok(r.tipos === 'cut cut crush crush crush crush bullet bullet rifle burst buck stab stab run boom generic', 'cada arma tem o seu tipo de morte (' + r.tipos + ')');
  ok(r.golpe, 'cada acerto espirra sangue na direcao do tiro, sem derrubar corpo');
  ok(r.cut, 'katana e machado decapitam, arrancam braco ou partem o corpo');
  ok(r.crush, 'taco estoura a cabeca (cranio e miolos)');
  ok(r.bullet, 'pistola fura o corpo (as vezes a cabeca), sem despedacar');
  ok(r.rifle, 'rifle arranca a cabeca ou abre o peito');
  ok(r.burst, 'shotgun de perto despedaca; de longe estraga menos');
  ok(r.espalha, 'atropelamento e explosao espalham os pedacos');
  ok(r.crawler, 'rastejante nao solta pernas');
  ok(r.cores && r.mortoSai, 'pedacos com as cores do proprio zumbi');
  ok(r.voa, 'pedacos voam, caem e param no chao');
  ok(r.mancha, 'deixam manchas e uma poca embaixo do corpo');
  ok(r.somem && r.chuva, 'tudo some sozinho (a chuva lava mais depressa)');
  ok(r.noJogo, 'o laco do jogo atualiza o gore');
  ok(r.limite && r.msUpdate < 4, 'com 80 mortes juntas as listas respeitam o limite (' + r.caps + ', ' + r.msUpdate.toFixed(2) + ' ms por quadro)');
  ok(r.save && r.reset, 'nada vai para o save e um mundo novo comeca limpo');
  ok(r.real, 'katana, pistola, taco e rifle pelo botao de atacar destrocam o zumbi');
  ok(r.atropela, 'atropelar com o veiculo destroca');
  ok(r.agua && r.afunda, 'na agua o pedaco afunda e nao deixa mancha');

  /* predios e desenho nos 4 mapas */
  for (const map of ['forest', 'snow', 'desert', 'city']) {
    const q = await pg.evaluate(map => {
      mundo(map); goreReset(); decals.length = 0;
      const o = {};
      for (let i = 0; i < 6; i++) { const z = mkZ(P.x + 30 + i * 4, P.y + (i - 3) * 8, i === 5 ? 3 : 0, i % 5); damageZ(z, 999, 60, 0, false, ['katana', 'bat', 'pistol', 'rifle', 'shotgun', 'axe'][i], { near: true }); }
      render(); passo(.2); render(); passo(2); render();
      /* ao ar livre as pecas sao desenhadas */
      let n = 0; const di = ctx.drawImage; ctx.drawImage = function (img) { if (img && img.tagName === 'CANVAS' && img.width <= 24 && img.height <= 24) n++; return di.apply(this, arguments); };
      render(); const com = n; n = 0; const guard = goreState().pieces.splice(0); render(); const sem = n; ctx.drawImage = di; o.fora = com - sem >= Math.min(6, guard.length);
      /* dentro de um predio: so quem esta dentro ve */
      goreReset(); decals.length = 0;
      const bl = blds.slice().sort((a, c) => c.w * c.h - a.w * a.h)[0], room = (bl.rooms && bl.rooms.slice().sort((a, c) => c.w * c.h - a.w * a.h)[0]) || bl;
      P.x = room.x + room.w / 2 - 8; P.y = room.y + room.h / 2; P.inside = bl;
      const zi = mkZ(P.x + 12, P.y); damageZ(zi, 999, 1, 0, false, 'shotgun', { near: true }); passo(2);
      const dentro = goreState().pieces.filter(p => p.b === bl); o.marcado = dentro.length > 5 && dentro.length === goreState().pieces.length;
      o.parede = goreState().pieces.every(p => p.x >= bl.x && p.x <= bl.x + bl.w && p.y >= bl.y && p.y <= bl.y + bl.h);
      n = 0; ctx.drawImage = function (img) { if (img && img.tagName === 'CANVAS' && img.width <= 24 && img.height <= 24) n++; return di.apply(this, arguments); };
      render(); const c1 = n; n = 0; const g2 = goreState().pieces.splice(0); render(); o.vistoDentro = c1 - n >= 4; goreState().pieces.push(...g2);
      P.x = bl.x - 40; P.y = bl.y + bl.h + 40; P.inside = null; n = 0; render(); const f1 = n; n = 0; goreState().pieces.splice(0); render(); o.escondidoFora = f1 === n; ctx.drawImage = di;
      return o;
    }, map);
    ok(q.fora, map + ': pedacos desenhados ao ar livre');
    ok(q.marcado && q.parede && q.vistoDentro && q.escondidoFora, map + ': dentro de predio os pedacos nao atravessam a parede e so aparecem para quem esta dentro ' + JSON.stringify(q));
  }

  /* multiplayer: o convidado ve a mesma morte */
  const host = await open(), guest = await open();
  const mortes = await host.evaluate(() => {
    mundo('forest'); const x = P.x + 30, y = P.y; const enviados = []; MP.active = true; MP.isHost = true; MP.connected = true; MP.gameStarted = true; window.mpSend = m => enviados.push(m);
    const out = [];
    [['katana'], ['shotgun', { near: true }], [null, { ca: 'car', a: 1.2 }]].forEach((c, i) => { goreReset(); enviados.length = 0; const z = mkZ(x, y, 0, i, 'z' + (50 + i)); zombies.push(z); damageZ(z, 999, 60, 20, false, c[0], c[1]);
      out.push({ x, y, si: i, id: 'z' + (50 + i), evt: enviados.find(m => m.kind === 'zombieDmg').data, pecas: goreState().pieces.map(p => [p.type, p.v, p.x - x, p.y - y, p.vx, p.vy].map(v => typeof v === 'number' ? +v.toFixed(1) : v).join(',')) }); });
    return out;
  });
  const conv = await guest.evaluate(mortes => {
    mundo('forest'); MP.active = true; MP.isHost = false; MP.connected = true; MP.gameStarted = true; window.mpSend = () => {};
    return mortes.map(m => { goreReset(); zombies.length = 0; const z = mkZ(m.x, m.y, 0, m.si, m.id); zombies.push(z); handleEvt('zombieDmg', m.evt);
      return goreState().pieces.map(p => [p.type, p.v, p.x - m.x, p.y - m.y, p.vx, p.vy].map(v => typeof v === 'number' ? +v.toFixed(1) : v).join(',')); });
  }, mortes);
  /* as lascas do golpe sao sorteadas em cada tela; as pecas da morte (as ultimas) sao identicas */
  const norm = s => s.split(',').slice(0, 2).join(',');
  for (let i = 0; i < mortes.length; i++) {
    const h = mortes[i].pecas, c = new Set(conv[i]);
    const iguais = h.filter(p => c.has(p)).length;
    ok(iguais >= h.length - 1 && h.length >= 2 && conv[i].some(p => /^(body|upper)/.test(norm(p))), 'convidado ve a mesma morte do anfitriao (' + (mortes[i].evt.wp || mortes[i].evt.ca) + ': ' + iguais + '/' + h.length + ')');
  }
  const snap = await guest.evaluate(() => {
    const o = {}; mundo('forest'); MP.active = true; MP.isHost = false; MP.connected = true; MP.gameStarted = true; window.mpSend = () => {}; camX = P.x - W / Z / 2; camY = P.y - H / Z / 2;
    const vazio = () => applySnapshot({ type: 'snapshot', zs: [] });
    /* golpe recente e o zumbi some da lista: destroça */
    goreReset(); zombies.length = 0; let z = mkZ(P.x + 20, P.y, 0, 1, 'z7'); z.hp = 50; zombies.push(z); handleEvt('zombieDmg', { id: 'z7', dmg: 3, wp: 'katana', a: 0 }); vazio(); o.comGolpe = goreState().pieces.some(p => p.type === 'body' || p.type === 'upper');
    /* sumiu sem golpe nenhum: nao despedaca */
    goreReset(); zombies.length = 0; zombies.push(mkZ(P.x + 20, P.y, 0, 1, 'z8')); vazio(); o.semGolpe = goreState().pieces.length === 0;
    /* golpe do proprio convidado: uma morte so, mesmo com o snapshot seguinte */
    goreReset(); zombies.length = 0; z = mkZ(P.x + 20, P.y, 0, 1, 'z9'); zombies.push(z); damageZ(z, 999, 60, 0, false, 'katana'); const n = goreState().pieces.length; vazio(); vazio(); o.umaVez = n > 0 && goreState().pieces.length === n;
    return o;
  }).catch(e => ({ erro: e.message }));
  ok(snap.comGolpe && snap.semGolpe && snap.umaVez, 'convidado: destroça quando o golpe foi recente, uma vez so ' + JSON.stringify(snap));
  ok(errs.length === 0, 'sem erros de JS' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); process.exit(bad ? 1 : 0);
})();
