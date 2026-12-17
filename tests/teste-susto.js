/* Susto do fantasma (js/46-fantasma-susto.js): aparecer nao tira vida; ao pegar o jogador vem o silencio, o rosto em tela cheia por cima da HUD,
   o grito proprio de cada entidade (no volume dos efeitos), a vibracao, sem piscar, e a morte na hora. Cobre volume zero, tremor desligado,
   minimizar, sair da partida e multiplayer.
   Uso: node tests/teste-susto.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const fs = require('fs');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + file); await pg.waitForTimeout(300);

  /* gritos calculados */
  const g = await pg.evaluate(() => {
    const sr = 22050, d = [0, 1, 2].map(k => ghScreamData(k, sr));
    const rms = (v, a, z) => { let s = 0; for (let i = a; i < z; i++) s += v[i] * v[i]; return Math.sqrt(s / (z - a)); };
    return {
      sao: d.every(v => v.length > sr * 1.5 && v.length < sr * 2.2 && v.every(x => isFinite(x) && Math.abs(x) <= 1)),
      fortes: d.map(v => +rms(v, 0, v.length).toFixed(2)),
      semBuraco: d.map(v => { let m = 9; for (let t = .4; t < 1.4; t += .2) m = Math.min(m, rms(v, t * sr | 0, (t + .2) * sr | 0)); return +m.toFixed(2); }),
      semEstalo: d.every(v => Math.abs(v[0]) < .01 && Math.abs(v[v.length - 1]) < .01),
      distintos: [[0, 1], [0, 2], [1, 2]].every(([i, j]) => { let s = 0; for (let n = 0; n < d[i].length; n++) s += Math.abs(d[i][n] - d[j][n]); return s / d[i].length > .15; }),
    };
  });
  ok(g.sao, 'cada grito dura cerca de 2 s e nao passa do maximo');
  ok(g.fortes.every(v => v > .25), 'os tres gritos sao fortes (' + g.fortes.join('/') + ')');
  ok(g.semBuraco.every(v => v > .2), 'nenhum grito some no meio (' + g.semBuraco.join('/') + ')');
  ok(g.semEstalo, 'comecam e terminam sem estalo');
  ok(g.distintos, 'cada entidade tem o proprio grito');

  await pg.mouse.click(400, 180);
  await pg.evaluate(async () => {
    window.requestAnimationFrame = () => 0;
    aud(); await AC.resume();
    window.TOCOU = []; window.VIB = [];
    const cb = AC.createBufferSource.bind(AC);
    AC.createBufferSource = () => { const s = cb(), st = s.start.bind(s), co = s.connect.bind(s); s.connect = n => { s._para = n; return co(n); }; s.start = (...a) => { if (s.buffer && s.buffer.duration > 1.5) TOCOU.push({ s, vol: s._para && s._para.gain ? s._para.gain.value : -1 }); return st(...a); }; return s; };
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: p => { VIB.push(p); return true; } });
    /* partida nova dentro de uma casa assombrada, com a aparicao recem surgida */
    window.cena = (k) => {
      let casa = null;
      for (let i = 0; i < 30 && !casa; i++) { localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; showScreen(null); newGame(); casa = blds.find(q => hauntOf(q) && (k == null || ghKind(q) === k)); }
      state = 'play'; zombies.length = 0; animals.length = 0; weather = 'none'; T = 200;
      const r = hauntOf(casa).room; ghReset(); GH.cd = 0; GH._t = T; P.inside = casa; P.x = r.x + Math.max(10, r.w / 2 - 14); P.y = r.y + r.h / 2 + 4; P.face = 0;
      TOCOU.length = 0; VIB.length = 0;
      return casa;
    };
    /* o jogador atravessa o encontro: ve o vislumbre e depois fica de costas ate ela pegar */
    window.ficar = () => { const casa = P.inside; let n = 0; while (state === 'play' && n++ < 2400) { P.inside = casa; if (GH.on && GH.fase === 'vislumbre') P.face = Math.atan2(GH.y - P.y, GH.x - P.x); else if (GH.on && GH.fase === 'caca') P.face = Math.atan2(P.y - GH.y, P.x - GH.x); updateGhost(1 / 30); T += 1 / 30; } return n; };
    window.passar = s => { for (let x = 0; x < s - 1e-9; x += 1 / 30) ghScareStep(1 / 30); };
    window.espera = ms => new Promise(r => setTimeout(r, ms));
  });

  const r = await pg.evaluate(async () => {
    const o = {};
    CFG.shake = true; CFG.master = 1; CFG.sfx = .8; muted = false;
    cena(0);
    const hp = P.hp; flash = 0; updateGhost(1 / 30);
    o.entrada = GH.on && P.hp === hp && state === 'play' && !flash;
    saveGame(); const slot = curSlot; o.tinhaSave = !!localStorage.getItem(slotKey(slot));
    const n = ficar(); o.prazo = n / 30;
    o.comecou = state === 'susto' && ghScaring() && P.alive !== false && !P.dead && P.hp === hp && GH.on && GH.kill > 0;
    const el = document.getElementById('ghSusto');
    o.cobre = [[5, 5], [795, 5], [5, 355], [795, 355], [400, 180], [740, 300]].every(([x, y]) => document.elementFromPoint(x, y) === el);
    for (const code of ['Escape', 'KeyM', 'KeyI', 'KeyC']) window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true }));
    o.travado = state === 'susto' && !bigOpen;
    die(); o.adiada = !P.dead && state === 'susto';
    o.naoSalva = !saveGame();
    const px = el.getContext('2d');
    const brilho = () => { const d = px.getImageData(0, 0, el.width, el.height).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 4 * 37) { s += (d[i] * .3 + d[i + 1] * .6 + d[i + 2] * .1) * d[i + 3] / 255; n++; } return s / n; };
    passar(.5); await espera(250);
    o.silencio = AMG.gain.value < .02 && TOCOU.length === 0 && VIB.length === 0;
    passar(.5); const d = px.getImageData(el.width / 2, el.height / 2, 1, 1).data; o.escuro = d[3] > 240 && d[0] + d[1] + d[2] < 12;
    passar(.2);
    o.grito = TOCOU.length === 1 && Math.abs(TOCOU[0].vol - volFor('sfx')) < .01 && TOCOU[0].s._para !== undefined;
    o.vibrou = VIB.length === 1 && Array.isArray(VIB[0]) && VIB[0].length >= 3;
    const serie = []; let tremeu = false;
    for (let i = 0; i < 40; i++) { ghScareStep(1 / 30); const q = ghScareInfo(); if (q.jx || q.jy) tremeu = true; serie.push(brilho()); }
    o.rosto = serie[10] > 25; o.tremeu = tremeu;
    let salto = 0; for (let i = 5; i < serie.length; i++) salto = Math.max(salto, Math.abs(serie[i] - serie[i - 1])); o.salto = +salto.toFixed(1);
    passar(1);
    o.morreu = P.dead && state === 'dead' && !ghScaring() && !GH.on && getComputedStyle(el).display === 'none';
    o.tela = !document.getElementById('deadscr').classList.contains('hide') && /Algo estava naquele/.test(document.getElementById('deadtxt').textContent);
    o.saveApagado = !localStorage.getItem(slotKey(slot));
    await espera(800); o.volta = Math.abs(AMG.gain.value - .9) < .02;
    /* as tres entidades mostram o proprio rosto */
    const faces = [0, 1, 2].map(k => ghFace(k).toDataURL()); o.rostos = new Set(faces).size === 3;
    o.cadaUma = [0, 1, 2].every(k => { cena(k); ficar(); const certo = ghScareInfo().kind === k; passar(3.2); return certo && P.dead; });
    /* volume zero: sem grito, morre do mesmo jeito; tremor desligado: sem vibrar nem tremer */
    CFG.sfx = 0; cena(1); ficar(); passar(1.6); o.mudo = TOCOU.length === 0; passar(1.6); o.mudoMorre = P.dead; CFG.sfx = .8;
    CFG.shake = false; CFG.vibrate = false; cena(2); ficar(); let jit = false; for (let i = 0; i < 80; i++) { ghScareStep(1 / 30); const q = ghScareInfo(); if (q.jx || q.jy) jit = true; }
    o.semTremor = !jit && VIB.length === 0 && TOCOU.length === 1; passar(1); o.semTremorMorre = P.dead; CFG.shake = true; CFG.vibrate = true;
    /* sair da sala/partida no meio: cancela e ninguem morre */
    cena(0); ficar(); passar(1.5); const eu = P; state = 'menu'; ghScareStep(1 / 30);
    o.cancela = !ghScaring() && !eu.dead && !GH.on && VIB[VIB.length - 1] === 0 && getComputedStyle(el).display === 'none';
    /* minimizar no meio: morre na hora (nao da para escapar fechando o jogo) */
    cena(0); saveGame(); const s2 = curSlot; ficar(); passar(.3);
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    o.minimiza = !ghScaring() && P.dead && state === 'dead' && !localStorage.getItem(slotKey(s2));
    delete document.hidden;
    /* multiplayer com o amigo vivo: o mundo segue, o jogador fica preso, nao morre antes da hora e depois pode ressuscitar */
    cena(1); MP.active = true; MP.isHost = true; MP.connected = true; MP.gameStarted = true; MP.gameOver = false; MP.conn = null;
    remotePlayers = { g: { id: 'g', name: 'Ana', x: P.x + 200, y: P.y, face: 0, alive: true, skin: 4 } };
    ficar(); const x0 = P.x, y0 = P.y; joy.active = true; joy.x = 1; joy.y = 0; P.hp = 0;
    for (let i = 0; i < 10; i++) update(1 / 30);
    o.mpPreso = P.x === x0 && P.y === y0 && !P.dead && state === 'susto'; joy.active = false; joy.x = 0;
    passar(3.2);
    o.mpMorre = P.dead && state === 'dead' && !MP.gameOver && getComputedStyle(document.getElementById('btnRespawn')).display !== 'none';
    respawnPlayer(); o.mpVolta = !P.dead && state === 'play' && !P._ghostKill && !GH.on;
    MP.active = false; remotePlayers = {};
    return o;
  });
  ok(r.entrada, 'a aparicao surge sem tirar vida e sem clarao');
  ok(r.comecou && r.prazo > 5 && r.prazo < 40, 'no fim da cacada ela pega o jogador e o susto comeca (' + r.prazo.toFixed(1) + ' s)');
  ok(r.cobre, 'a tela do susto cobre o jogo e a HUD');
  ok(r.travado, 'teclas de pausa, mapa e inventario nao fazem nada');
  ok(r.adiada, 'a morte espera o susto terminar');
  ok(r.tinhaSave && r.naoSalva, 'nao salva no meio do susto');
  ok(r.silencio, 'primeiro vem o silencio: o som do jogo some, sem grito nem vibracao');
  ok(r.escuro, 'a tela escurece antes do rosto');
  ok(r.grito, 'o grito toca em 1,1 s no volume dos efeitos');
  ok(r.vibrou, 'o aparelho vibra junto');
  ok(r.rosto && r.tremeu, 'o rosto toma a tela e treme');
  ok(r.salto < 14, 'sem piscar: o brilho nao alterna (maior salto entre quadros ' + r.salto + ' de 255)');
  ok(r.morreu, 'o susto termina em morte');
  ok(r.tela, 'tela de morte com o texto da assombracao');
  ok(r.saveApagado, 'no solo o save da partida e apagado');
  ok(r.volta, 'o volume do jogo volta ao normal');
  ok(r.rostos && r.cadaUma, 'cada entidade tem o proprio rosto e mata o jogador');
  ok(r.mudo && r.mudoMorre, 'com volume zero nao grita, mas mata');
  ok(r.semTremor && r.semTremorMorre, 'com "Tremor de tela" e "Vibracao" desligados nao treme nem vibra');
  ok(r.cancela, 'sair da partida no meio cancela o susto sem matar');
  ok(r.minimiza, 'minimizar no meio nao salva ninguem');
  ok(r.mpPreso, 'multiplayer: o mundo segue, o jogador fica preso e a morte espera');
  ok(r.mpMorre, 'multiplayer: com o amigo vivo, morre e pode ressuscitar');
  ok(r.mpVolta, 'multiplayer: depois de ressuscitar volta ao normal');
  const xml = fs.readFileSync(path.join(path.dirname(file), 'android', 'app', 'src', 'main', 'AndroidManifest.xml'), 'utf8');
  ok(/android\.permission\.VIBRATE/.test(xml), 'o app Android tem a permissao de vibrar');
  ok(!errs.length, 'sem erros na pagina ' + errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
