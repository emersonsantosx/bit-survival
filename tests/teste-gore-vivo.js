/* Gore etapa 2 (js/40-gore.js): zumbi VIVO ferido conforme a vida, com braco arrancado ou sem pernas (arrastando, mais lento); sangue; save e multiplayer.
   Uso: node tests/teste-gore-vivo.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const errs = [];
  const open = async () => { const pg = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
    await pg.evaluate(() => {
      window.requestAnimationFrame = () => 0;
      window.mkZ = (x, y, kind, si, id) => { const t = ZTYPES[kind || 0], l = zombieLook(kind || 0, si || 0);
        return { netId: id || ('z' + Math.floor(x + y)), x, y, kind: kind || 0, si: si || 0, skin: l.skin, shirt: l.shirt, hp: 1, max: t.hp, r: t.r, dmg: t.dmg, spd: t.spd, crawler: !!t.crawler, vx: 0, vy: 0, face: 0, anim: 0, hit: 0, cd: 0, lock: 0, alert: 0, lunge: 0 }; };
      window.area = () => { for (let y = 500; y < WH - 500; y += 60) for (let x = 500; x < WW - 500; x += 60) { let livre = true; for (let dx = -110; dx <= 110 && livre; dx += 20) for (let dy = -80; dy <= 80; dy += 20) if (solidPoint(x + dx, y + dy, 6) || pointInLake(x + dx, y + dy)) { livre = false; break; } if (livre) return [x, y]; } return null; };
      window.mundo = m => { localStorage.clear(); selectedMap = m; pendingSlot = 1; showScreen(null); newGame(); state = 'play'; zombies.length = 0; animals.length = 0; weather = 'none'; const a = area(); P.x = a[0]; P.y = a[1]; P.inside = null; };
      window.passo = s => { for (let i = 0; i < s * 30; i++) goreUpdate(1 / 30, 1); };
    }); return pg; };
  const pg = await open();
  const r = await pg.evaluate(() => {
    const o = {}; mundo('forest'); const G = goreState, x = P.x + 40, y = P.y;
    const vivo = (hp, max, kind, id) => { const z = mkZ(x, y, kind || 0, 1, id); z.hp = hp; z.max = max || hp; zombies.push(z); return z; };
    const nivel = z => goreNetPack(z) >> 2;
    /* nivel do ferimento sai da vida */
    o.niveis = [1, .81, .8, .51, .5, .26, .25, .05].map(f => nivel({ hp: f * 100, max: 100 })).join('');
    /* desenho: cada nivel muda o zumbi, e o braco arrancado tambem (frente, lados e costas) */
    const foto = (face, hp, mut, kind) => { const l = zombieLook(kind || 0, 1), z = { netId: 'z3', si: 1, hp, max: 100, mut, crawler: kind === 5 };
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#4a6a38'; ctx.fillRect(0, 0, 60, 60);
      human(30, 40, face, { skin: l.skin, shirt: l.shirt, zv: 1, anim: 1, zombie: true, gz: z, kind: kind || 0, crawler: z.crawler, brute: kind === 2, yeti: kind === 9 }); return ctx.getImageData(0, 0, 60, 60).data; };
    const dif = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n++; return n; };
    const px = P.x, py = P.y; P.x = 30; P.y = 40; const seco = !lakeDepth(30, 40); P.x = px; P.y = py;
    let desenho = seco, braco = seco;
    for (const kind of [0, 2, 5, 9]) for (const f of [1.57, 0, 3.14, -1.57]) {
      const s = [100, 70, 45, 20].map(h => foto(f, h, 0, kind)); for (let i = 1; i < 4; i++) if (dif(s[i - 1], s[i]) < 2) desenho = false;
      const a = foto(f, 100, 1, kind), c = foto(f, 100, 2, kind); if (dif(s[0], a) < 4 || dif(s[0], c) < 4 || dif(a, c) < 4) braco = false;
    }
    o.desenho = desenho; o.braco = braco;
    /* golpe forte arranca um braco: ele voa, o zumbi continua vivo e igual no resto */
    goreReset(); zombies.length = 0; let z = vivo(100); z.hp = 60; const spd = z.spd, dmg = z.dmg; for (let i = 0; i < 20 && !z.mut; i++) { z._mt = 0; damageZ(z, .5, 40, 0, false, 'katana'); }
    o.arranca = (z.mut === 1 || z.mut === 2) && !z.dead && z.spd === spd && z.dmg === dmg && G().pieces.filter(p => p.type === 'arm').length === 1;
    const lado = z.mut; for (let i = 0; i < 30; i++) { z._mt = 0; damageZ(z, .5, 40, 0, false, 'katana'); }
    o.umSo = z.mut === lado && G().pieces.filter(p => p.type === 'arm').length === 1;
    /* com a vida alta nao arranca; chance muda conforme a arma */
    const taxa = (wn, f, i) => { let n = 0; for (let k = 0; k < 600; k++) { const q = { hp: f * 100, max: 100, x, y, kind: 0, si: 0 }; goreMaim(q, Object.assign({ wn, a: 0 }, i)); if (q.mut) n++; } goreReset(); return n / 600; };
    o.alta = ['katana', 'axe', 'rifle', 'shotgun', 'pistol', 'bat', 'spear', 'fists'].every(w => taxa(w, .9) === 0) && taxa(null, .9, { ca: 'car' }) === 0;
    o.taxas = [taxa('katana', .4), taxa('pistol', .4), taxa('spear', .4), taxa('pistol', .7)];
    /* varios chumbos juntos contam uma tentativa so */
    let junto = 0; for (let k = 0; k < 300; k++) { const q = { hp: 40, max: 100, x, y, kind: 0, si: 0 }; for (let c = 0; c < 8; c++) goreMaim(q, { wn: 'pistol', a: 0 }); if (q.mut) junto++; } goreReset(); o.chumbos = junto / 300 < .4;
    /* quem perdeu um braco morre sem ele */
    let ok1 = true, viuB = false; for (let i = 0; i < 120; i++) { goreReset(); zombies.length = 0; const q = vivo(1, 100, 0, 'z' + i); q.mut = 1 + i % 2;
      damageZ(q, 999, 60, 0, false, ['katana', 'axe', 'shotgun', 'rifle', 'pistol', 'bat'][i % 6], { near: i % 12 < 6 }); const p = G().pieces;
      if (p.filter(s => s.type === 'arm').length > 1) ok1 = false; for (const s of p) if ((s.type === 'body' || s.type === 'upper')) { if (!/[AB]/.test(s.v)) ok1 = false; if (/B/.test(s.v)) viuB = true; } }
    o.morte = ok1 && viuB; render();
    /* sangue pingando: so de quem esta muito ferido ou sem braco, com teto */
    goreReset(); zombies.length = 0; vivo(100); passo(6); const sao = G().stains.length + G().drops.length;
    goreReset(); zombies.length = 0; for (let i = 0; i < 40; i++) { const q = vivo(20, 100, 0, 'z' + i); q.mut = 1; q.moving = true; } passo(25);
    o.pinga = sao === 0 && G().stains.length > 5 && G().stains.length <= 45; o.pingos = G().stains.length;
    zombies.length = 0; passo(12); o.seca = G().stains.length === 0;
    /* braco entra no save; save antigo (sem o campo) abre normal */
    goreReset(); zombies.length = 0; const s1 = vivo(40, 100, 0, 'a'); s1.mut = 2; const s2 = vivo(100, 100, 0, 'b'); s2.x += 20; saveGame();
    const d = readSave(1); o.gravado = d.zombies.map(a => a[8]).join();
    continueGame(1); o.volta = zombies.map(q => q.mut | 0).join() === '2,0' && nivel(zombies[0]) === 2 && goreState().pieces.length === 0;
    d.zombies = d.zombies.map(a => a.slice(0, 8)); restoreZombies(d); o.antigo = zombies.length === 2 && zombies.every(q => !q.mut); render();
    return o;
  });
  ok(r.niveis === '00112233', 'tres niveis de ferimento conforme a vida (' + r.niveis + ')');
  ok(r.desenho, 'cada nivel aparece no desenho (comum, brute, rastejante e yeti, nas 4 direcoes)');
  ok(r.braco, 'braco arrancado aparece, e os dois lados sao diferentes');
  ok(r.arranca && r.umSo, 'golpe arranca um braco so, que sai voando; velocidade e dano nao mudam');
  ok(r.alta && r.chumbos, 'com a vida alta nao arranca, e um disparo de varios chumbos conta uma vez');
  ok(r.taxas[0] > .3 && r.taxas[1] > .15 && r.taxas[1] < .35 && r.taxas[2] > .07 && r.taxas[2] < .23 && r.taxas[3] === 0, 'lamina arranca mais que bala e lanca (' + r.taxas.map(v => v.toFixed(2)).join(' ') + ')');
  ok(r.morte, 'quem perdeu o braco cai sem ele (e um corte pode levar o outro)');
  ok(r.pinga && r.seca, 'ferido pinga sangue, sem lotar o chao (' + r.pingos + ' manchas com 40 feridos)');
  ok(r.gravado === '2,0' && r.volta && r.antigo, 'o braco arrancado entra no save e save antigo abre normal');

  /* sem pernas */
  const l = await pg.evaluate(() => {
    const o = {}; mundo('forest'); const G = goreState;
    const novo = (kind, hp, id) => { const z = mkZ(P.x + 60, P.y, kind || 0, 1, id); z.hp = hp; z.max = 100; zombies.push(z); return z; };
    /* golpe forte arranca as pernas: duas pernas voam, o zumbi continua vivo, dano igual */
    goreReset(); zombies.length = 0; let z = novo(0, 60); const dmg = z.dmg, spd = z.spd;
    for (let i = 0; i < 60 && !z.nl; i++) { z._mt = 0; damageZ(z, .2, 40, 0, false, null, { ca: 'car', a: 0 }); }
    o.arranca = z.nl === true && !z.dead && z.dmg === dmg && z.spd === spd && G().pieces.filter(p => p.type === 'leg').length === 2;
    for (let i = 0; i < 40; i++) { z._mt = 0; damageZ(z, .1, 40, 0, false, null, { ca: 'car', a: 0 }); } o.umaVez = G().pieces.filter(p => p.type === 'leg').length === 2;
    const taxa = (wn, f, i, kind) => { let n = 0; for (let k = 0; k < 800; k++) { const q = { hp: f * 100, max: 100, x: P.x, y: P.y, kind: kind || 0, si: 0, crawler: kind === 5 }; goreMaim(q, Object.assign({ wn, a: 0 }, i)); if (q.nl) n++; } goreReset(); return n / 800; };
    o.fortes = [taxa(null, .5, { ca: 'car' }), taxa(null, .5, { ca: 'boom' }), taxa('shotgun', .5, { near: true }), taxa('katana', .5)];
    o.fracas = taxa('spear', .1) + taxa('bow', .1) + taxa('fists', .5) + taxa('pistol', .5) + taxa('katana', .9) + taxa('rifle', .9);
    o.imunes = [2, 3, 5, 9].reduce((s, k) => s + taxa(null, .2, { ca: 'car' }, k), 0);
    /* um membro por golpe (explosao pode levar os dois) */
    const dois = (wn, i) => { let n = 0; for (let k = 0; k < 800; k++) { const q = { hp: 30, max: 100, x: P.x, y: P.y, kind: 0, si: 0 }; goreMaim(q, Object.assign({ wn, a: 0 }, i)); if (q.nl && q.mut) n++; } goreReset(); return n; };
    o.um = dois('katana') === 0 && dois(null, { ca: 'car' }) === 0 && dois(null, { ca: 'boom' }) > 0;
    /* velocidade: bem mais lento, com teto, e ainda mais com um braco so */
    const v = (nl, mut, sp) => goreSpeed({ nl, mut }, sp);
    o.vel = v(false, 0, 34) === 34 && Math.abs(v(true, 0, 34) - 13.6) < .01 && v(true, 0, 72) === 22 && v(true, 1, 34) < v(true, 0, 34);
    let soma = 0; for (let a = 0; a < 6283; a++) soma += goreDrag({ nl: true, anim: a / 100 }); o.media = soma / 6283; o.deNormal = goreDrag({ anim: 3 }) === 1;
    /* no jogo de verdade: persegue o jogador arrastando */
    const corre = nl => { let total = 0; for (let k = 0; k < 3; k++) { goreReset(); zombies.length = 0; const q = spawnZ(P.x + 90, P.y, 0); q.nl = nl; q.lock = 9; q.hurtT = 9; const x0 = q.x, y0 = q.y;
        for (let i = 0; i < 45; i++) { q.lock = 9; q.hurtT = 9; q.vx = q.vy = 0; updateZ(q, 1 / 30); goreUpdate(1 / 30, 1); } total += Math.hypot(q.x - x0, q.y - y0); } return total / 3; };
    const pe = corre(false), chao = corre(true); o.andou = [+pe.toFixed(1), +chao.toFixed(1)]; o.lento = chao > 6 && chao < pe * .55;
    o.rastro = G().trail.length >= 3;
    for (let i = 0; i < 300; i++) goreUpdate(1 / 30, 1); zombies.length = 0; for (let i = 0; i < 600; i++) goreUpdate(1 / 30, 1); o.rastroSome = G().trail.length === 0;
    /* limite do rastro numa horda se arrastando */
    goreReset(); for (let i = 0; i < 40; i++) { const q = novo(0, 50, 'h' + i); q.nl = true; q.moving = true; }
    for (let f = 0; f < 240; f++) { for (const q of zombies) q.x += .6; goreUpdate(1 / 30, 1); } o.limite = G().trail.length > 20 && G().trail.length <= G().caps.t;
    goreReset(); o.reset = G().trail.length === 0;
    /* desenho: diferente do zumbi de pe em todas as direcoes, e mais baixo */
    const foto = (face, nl, mut, anim) => { const lk = zombieLook(0, 1), q = { netId: 'z3', si: 1, hp: 100, max: 100, mut, nl };
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#4a6a38'; ctx.fillRect(0, 0, 60, 60);
      human(30, 40, face, { skin: lk.skin, shirt: lk.shirt, zv: 1, anim: anim || 1, moving: !!anim, zombie: true, gz: q, kind: 0 }); return ctx.getImageData(0, 0, 60, 60).data; };
    const topo = d => { for (let i = 0; i < d.length; i += 4) if (d[i] !== 74 || d[i + 1] !== 106 || d[i + 2] !== 56) return (i / 4 / 60) | 0; return 99; };
    const dif = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n++; return n; };
    const px = P.x, py = P.y; P.x = 30; P.y = 40; const seco = !lakeDepth(30, 40); P.x = px; P.y = py; let des = seco;
    for (const f of [1.57, 0, 3.14, -1.57]) { const a = foto(f, false, 0), c = foto(f, true, 0); if (dif(a, c) < 25 || topo(c) < topo(a) + 3) des = false;
      if (dif(c, foto(f, true, 1)) < 3 || dif(foto(f, true, 0, 2.6), foto(f, true, 0, 7.9)) < 4) des = false; }
    o.desenho = des;
    /* morre sem pernas: nada de perna ou metade de baixo */
    let semPerna = true; for (let i = 0; i < 80; i++) { goreReset(); zombies.length = 0; const q = novo(0, 1, 'm' + i); q.nl = true;
      damageZ(q, 999, 60, 0, false, ['katana', 'axe', 'shotgun', 'rifle', null, null][i % 6], { near: true, ca: i % 6 === 4 ? 'car' : (i % 6 === 5 ? 'boom' : null) });
      for (const p of goreState().pieces) if (p.type === 'leg' || p.type === 'lower' || (p.type === 'body' && !/C/.test(p.v))) semPerna = false; }
    o.morte = semPerna;
    /* save */
    goreReset(); zombies.length = 0; const a = novo(0, 40, 'a'); a.nl = true; const b2 = novo(0, 40, 'b'); b2.nl = true; b2.mut = 2; b2.x += 20; const c2 = novo(0, 100, 'c'); c2.x += 40; saveGame();
    o.gravado = readSave(1).zombies.map(q => q[8]).join(); continueGame(1); o.volta = zombies.map(q => (q.nl ? 'L' : '-') + (q.mut | 0)).join(' ');
    state = 'play'; dark = .9; for (const q of zombies) { q.x = P.x + 30; q.y = P.y; } render();
    return o;
  });
  ok(l.arranca && l.umaVez, 'golpe forte arranca as duas pernas uma vez; o zumbi segue vivo e com o mesmo dano');
  ok(l.fortes[0] > .6 && l.fortes[1] > .55 && l.fortes[2] > .4 && l.fortes[3] > .3 && l.fracas === 0, 'atropelamento, explosao, shotgun de perto e katana arrancam; golpe fraco ou vida alta nao (' + l.fortes.map(n => n.toFixed(2)).join(' ') + ')');
  ok(l.imunes === 0 && l.um, 'Brute, Chefe, Yeti e Crawler ficam de fora; um membro por golpe, a explosao pode levar os dois');
  ok(l.vel && Math.abs(l.media - 1) < .02 && l.deNormal, 'velocidade 40%, teto de 22, menor ainda com um braco so (puxoes de media ' + l.media.toFixed(3) + ')');
  ok(l.lento, 'no jogo ele persegue bem mais devagar (de pe ' + l.andou[0] + ' px, arrastando ' + l.andou[1] + ' px)');
  ok(l.rastro && l.rastroSome && l.limite && l.reset, 'deixa rastro de sangue que some, com limite');
  ok(l.desenho, 'sem pernas aparece caido, com os bracos puxando, nas 4 direcoes');
  ok(l.morte, 'morre sem soltar pernas que ja perdeu');
  ok(l.gravado === '4,6,0' && l.volta === 'L0 L2 -0', 'sem pernas entra no save (' + l.gravado + ' / ' + l.volta + ')');

  /* multiplayer: o anfitriao decide, o convidado mostra o mesmo */
  const host = await open(), guest = await open();
  const h = await host.evaluate(() => {
    mundo('forest'); MP.active = true; MP.isHost = true; MP.connected = true; MP.gameStarted = true; window.mpSend = () => {};
    const z = mkZ(P.x + 30, P.y, 0, 1, 'z77'); z.hp = 60; z.max = 100; zombies.push(z);
    const antes = packSnapshot();
    for (let i = 0; i < 40 && !z.mut; i++) { z._mt = 0; handleEvt('zombieDmg', { id: 'z77', dmg: .5, wp: 'katana', a: 0 }); }   // golpes do convidado
    return { mut: z.mut, antes, depois: packSnapshot() };
  });
  const g = await guest.evaluate(h => {
    mundo('forest'); MP.active = true; MP.isHost = false; MP.connected = true; MP.gameStarted = true; window.mpSend = () => {};
    const o = {}, zs = h.antes.zs.filter(a => a[0] === 77), zd = h.depois.zs.filter(a => a[0] === 77);
    P.x = zs[0][1] - 30; P.y = zs[0][2]; camX = P.x - W / Z / 2; camY = P.y - H / Z / 2;
    const snap = l => applySnapshot({ type: 'snapshot', zs: l });
    goreReset(); zombies.length = 0; snap(zs); const z = () => zombies.find(q => q.netId === 'z77');
    o.antes = !z().mut && z().wl === 1;
    for (let i = 0; i < 40; i++) { z()._mt = 0; damageZ(z(), .5, 40, 0, false, 'katana'); }
    o.naoDecide = !z().mut && !goreState().pieces.some(p => p.type === 'arm');
    snap(zs); o.guarda = !!z()._gh && z()._gh.wn === 'katana';
    snap(zd); o.recebe = z().mut === h.mut; snap(zd); snap(zd); o.umaVez = goreState().pieces.filter(p => p.type === 'arm').length === 1;
    /* zumbi que ja chega sem braco: nao solta outro */
    goreReset(); zombies.length = 0; snap(zd); o.jaSem = z().mut === h.mut && goreState().pieces.length === 0;
    /* morre depois de varios snapshots: destroca e sem o braco */
    handleEvt('zombieDmg', { id: 'z77', dmg: .1, wp: 'katana', a: 0 }); snap(zd); snap([]); const c = goreState().pieces.filter(p => p.type === 'body' || p.type === 'upper');
    o.morre = c.length > 0 && c.every(p => /[AB]/.test(p.v));
    return o;
  }, h);
  const hl = await host.evaluate(() => {
    zombies.length = 0; const z = mkZ(P.x + 30, P.y, 0, 1, 'z88'); z.hp = 60; z.max = 100; zombies.push(z); const antes = packSnapshot();
    for (let i = 0; i < 60 && !z.nl; i++) { z._mt = 0; handleEvt('zombieDmg', { id: 'z88', dmg: .1, ca: 'car', a: 0 }); }   // atropelado pelo convidado
    return { nl: z.nl, antes, depois: packSnapshot() };
  });
  const gl = await guest.evaluate(h => {
    const o = {}, a = h.antes.zs.filter(q => q[0] === 88), d = h.depois.zs.filter(q => q[0] === 88); const snap = l => applySnapshot({ type: 'snapshot', zs: l });
    P.x = a[0][1] - 30; P.y = a[0][2]; camX = P.x - W / Z / 2; camY = P.y - H / Z / 2; const z = () => zombies.find(q => q.netId === 'z88');
    goreReset(); zombies.length = 0; snap(a); for (let i = 0; i < 30; i++) { z()._mt = 0; damageZ(z(), .1, 40, 0, false, null, { ca: 'car', a: 0 }); } o.naoDecide = !z().nl;
    goreReset(); snap(d); snap(d); o.recebe = z().nl === true && goreState().pieces.filter(p => p.type === 'leg').length === 2;
    for (let i = 0; i < 30; i++) { z().x += 1; goreUpdate(1 / 30, 1); if (i % 5 === 4) snap(d); } o.rastro = goreState().trail.length >= 3;
    goreReset(); zombies.length = 0; snap(d); o.jaSem = z().nl === true && goreState().pieces.length === 0;
    return o;
  }, hl);
  ok(hl.nl && gl.naoDecide && gl.recebe && gl.rastro && gl.jaSem, 'multiplayer: pernas decididas no anfitriao, convidado ve saindo uma vez e o rastro ' + JSON.stringify(gl));
  ok((h.mut === 1 || h.mut === 2) && g.antes && g.recebe && g.umaVez && g.jaSem, 'multiplayer: o anfitriao decide e o convidado ve o braco sair uma vez ' + JSON.stringify(g));
  ok(g.naoDecide, 'o convidado nao arranca braco por conta propria');
  ok(g.guarda && g.morre, 'o convidado lembra o ultimo golpe e o zumbi cai sem o braco');
  ok(errs.length === 0, 'sem erros de JS' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); process.exit(bad ? 1 : 0);
})();
