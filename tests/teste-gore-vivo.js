/* Gore etapa 2 (js/40-gore.js): zumbi VIVO ferido conforme a vida e com braco arrancado; sangue pingando; save e multiplayer.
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
  ok(r.taxas[0] > .55 && r.taxas[1] > .15 && r.taxas[1] < .35 && r.taxas[2] > .07 && r.taxas[2] < .23 && r.taxas[3] === 0, 'lamina arranca mais que bala e lanca (' + r.taxas.map(v => v.toFixed(2)).join(' ') + ')');
  ok(r.morte, 'quem perdeu o braco cai sem ele (e um corte pode levar o outro)');
  ok(r.pinga && r.seca, 'ferido pinga sangue, sem lotar o chao (' + r.pingos + ' manchas com 40 feridos)');
  ok(r.gravado === '2,0' && r.volta && r.antigo, 'o braco arrancado entra no save e save antigo abre normal');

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
  ok((h.mut === 1 || h.mut === 2) && g.antes && g.recebe && g.umaVez && g.jaSem, 'multiplayer: o anfitriao decide e o convidado ve o braco sair uma vez ' + JSON.stringify(g));
  ok(g.naoDecide, 'o convidado nao arranca braco por conta propria');
  ok(g.guarda && g.morre, 'o convidado lembra o ultimo golpe e o zumbi cai sem o braco');
  ok(errs.length === 0, 'sem erros de JS' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); process.exit(bad ? 1 : 0);
})();
