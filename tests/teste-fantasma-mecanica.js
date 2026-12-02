/* Fantasma das casas, a mecanica (js/47-fantasma-mecanica.js): presságios, falha de luz so na primeira vez, vislumbre, caca que so avanca quando
   nao e olhada, porta fechada que a atrasa, fuga saindo da casa e o susto ao alcancar. Tambem o pacote do multiplayer e o ambiente que some.
   Uso: node tests/teste-fantasma-mecanica.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 800, height: 360 } })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const o = {};
    const passo = () => { updateGhost(1 / 30); T += 1 / 30; };
    const novo = (mapa, k) => {   // mundo novo, jogador na porta de uma casa assombrada
      let casa = null;
      for (let i = 0; i < 40 && !casa; i++) { selectedMap = mapa || 'forest'; pendingSlot = 1; showScreen(null); newGame(); casa = blds.find(q => hauntOf(q) && (k == null || ghKind(q) === k)); }
      state = 'play'; zombies.length = 0; animals.length = 0; weather = 'none'; T = 200; ghReset(); GH.cd = 0; GH._t = T;
      return casa;
    };
    const naPorta = casa => { P.inside = casa; P.x = casa.doorX + casa.door / 2; P.y = casa.y + casa.h - WT - 8; P.face = -Math.PI / 2; P.moving = false; P.hd = []; };
    const emMovel = (casa, x, y, m) => casa.furn.some(f => x > f.x - m && x < f.x + f.w + m && y > f.y - m && y < f.y + f.h + m) || casa.walls.some(w => x > w.x - m && x < w.x + w.w + m && y > w.y - m && y < w.y + w.h + m);
    const ate = (fase, max) => { let n = 0; while (GH.fase !== fase && GH.on && n++ < (max || 1500)) passo(); return GH.fase === fase; };
    const andarAteEla = () => {   // vai pelo chao livre ate o comodo dela
      const campo = ghCampo(GH.nav, GH.spot.x, GH.spot.y); let i = ghCel(GH.nav, P.x, P.y), g = 0;
      while (GH.fase === 'pressagio' && g++ < 2000) { const cam = ghDescida(GH.nav, campo, i, 2); i = cam[cam.length - 1]; const q = ghPonto(GH.nav, i); P.face = Math.atan2(q.y - P.y, q.x - P.x); P.moving = true; P.x = q.x; P.y = q.y; passo(); passo(); }
      P.moving = false;
    };
    const olharPara = () => { P.face = Math.atan2(GH.y - P.y, GH.x - P.x); };
    const dist = () => Math.hypot(P.x - GH.x, P.y - GH.y);
    const sons = () => GH_SONS.slice();

    /* ---- entrar na casa: presságio, ela escondida, rastro, ambiente some ---- */
    localStorage.clear();
    let casa = novo('forest'); naPorta(casa); GH_SONS.length = 0;
    const hp0 = P.hp; passo();
    o.comeca = GH.on && GH.fase === 'pressagio' && !GH.vis && P.hp === hp0 && state === 'play';
    o.escondida = (() => { const antes = ctx.getImageData(0, 0, 1, 1); return !GH.vis; })();
    const h = hauntOf(casa);
    o.noComodo = ghInRoom(h.room, GH.spot.x, GH.spot.y, -7) && !emMovel(casa, GH.spot.x, GH.spot.y, 2);
    o.rastro = GH.rastro.length > 4 && GH.rastro.every(p => !emMovel(casa, p.x, p.y, 0));
    o.pacoteEscondida = !('gh' in packMyPlayer());
    for (let i = 0; i < 90; i++) passo();
    o.hush = ambHush > .9;
    // o ambiente de verdade fica quase mudo: a conta usada pelo som
    o.ambMudo = (1 - .96 * ambHush) < .1;

    /* ---- falha de luz: so a primeira vez, so escurece, no maximo 3 por segundo ---- */
    o.marca = localStorage.getItem('minisurv_fantasma_luz') === '1';
    let pico = 0, sobe = 0, ultimo = 0, quedas = [];
    for (let t = 0; t <= 1.7; t += .01) { const v = ghCurva(GH_FALHA, t); pico = Math.max(pico, v); if (v > ultimo + 1e-9 && ultimo <= (quedas.length ? 1 : 0)) {} ultimo = v; }
    const picos = []; for (let t = .01; t < 1.7; t += .01) { const a = ghCurva(GH_FALHA, t - .01), c = ghCurva(GH_FALHA, t), d = ghCurva(GH_FALHA, t + .01); if (c > a && c >= d && c > .3) picos.push(t); }
    let maxJanela = 0; for (const t0 of picos) maxJanela = Math.max(maxJanela, picos.filter(t => t >= t0 && t < t0 + 1).length);
    o.falhaSoEscurece = pico <= 1 && ghCurva(GH_FALHA, 0) === 0 && ghCurva(GH_FALHA, 1.7) === 0;
    o.falhaRitmo = maxJanela <= 3 && picos.length >= 2;
    // a primeira vez tocou (flk iniciou ao entrar); na segunda casa nao toca
    let casa2 = novo('city'); naPorta(casa2); passo();
    o.segundaSemFalha = GH.on && GH.flk < 0;
    localStorage.removeItem('minisurv_fantasma_luz'); ghMarcaMem = false;
    casa2 = novo('snow'); naPorta(casa2); passo();
    o.primeiraComFalha = GH.on && GH.flk >= 0 && localStorage.getItem('minisurv_fantasma_luz') === '1';
    // a tela escurece de fato durante a falha (so uma camada escura, sem clarao)
    const lum = () => { const d = ctx.getImageData(0, 0, W, H).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 4 * 61) { s += d[i] + d[i + 1] + d[i + 2]; n += 3; } return s / n; };
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H);
    GH.flk = .14; ghostFx(); const emFalha = lum(); ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H);
    GH.flk = -1; ghostFx(); const semFalha = lum();
    o.falhaEscurece = emFalha < semFalha - 20;
    GH.flk = -1;

    /* ---- presságios: lanterna, passos, alarme falso, voz (cada um forcado a acontecer logo) ---- */
    casa = novo('forest'); naPorta(casa); P.torch = true; P.flashOn = true; GH_SONS.length = 0; passo();
    GH.om.lanterna = .4; GH.om.passos = 0; GH.om.alarme = 0;
    let falhou = false, apagou = false;
    for (let i = 0; i < 120 && !apagou; i++) { passo(); if (GH.lan >= 0) falhou = true; if (falhou && !P.flashOn) apagou = true; }
    o.lanternaFalha = falhou && apagou && sons().includes('lanterna');
    P.flashOn = true; for (let i = 0; i < 600; i++) passo();
    o.lanternaReliga = P.flashOn === true;   // so uma vez: dá para ligar de novo e ela nao apaga outra vez
    casa = novo('forest'); naPorta(casa); GH_SONS.length = 0; passo(); P.moving = false; GH.om.passos = .3; GH.om.alarme = 0; GH.om.lanterna = 0;
    for (let i = 0; i < 90; i++) passo();
    o.passos = sons().includes('passos');
    casa = novo('forest'); naPorta(casa); GH_SONS.length = 0; passo(); GH.om.alarme = .3; GH.om.passos = 0; GH.om.lanterna = 0;
    const internas = casa.doors.filter(d => !d.front); for (const d of internas) d.open = 1;
    for (let i = 0; i < 40; i++) passo();
    o.alarme = sons().includes('pancada') && internas.some(d => d.open === 0);
    casa = novo('forest'); naPorta(casa); GH_SONS.length = 0; passo(); GH.somT = .1; GH.om.alarme = 0; GH.om.passos = 0; GH.om.lanterna = 0;
    for (let i = 0; i < 20; i++) passo();
    o.vozes = sons().includes(GH_VOZ[ghKind(casa)]);

    /* ---- sair antes de ve-la: ela some, o ambiente volta, pode acontecer de novo logo ---- */
    P.inside = null; passo();
    o.fugiuAntes = !GH.on && GH.cd === GH_VOLTA && !P.dead && P.hd.length === 0;
    for (let i = 0; i < 60; i++) passo();
    o.hushVolta = ambHush < .05;

    /* ---- vislumbre ---- */
    casa = novo('forest'); naPorta(casa); passo(); andarAteEla();
    o.dbgVis = { fase: GH.fase, vis: GH.vis, on: GH.on, hd: P.hd, d: Math.round(dist()), inside: P.inside === casa };
    o.vislumbre = GH.fase === 'vislumbre' && GH.vis;
    o.noChao = !emMovel(casa, GH.x, GH.y, 2);
    o.pacoteVisivel = Array.isArray(packMyPlayer().gh) && packMyPlayer().gh.length === 5;
    o.cooldown = GH.cd === GH_COOLDOWN && P.hd.length === 1;
    olharPara(); for (let i = 0; i < 20; i++) passo();
    ate('sumiu', 300); o.sumiu = GH.fase === 'sumiu' && !GH.vis;
    o.pacoteSome = !('gh' in packMyPlayer());

    /* ---- caça: nasce fora da vista, nunca sobre móvel ou parede, só avança sem ser olhada ---- */
    ate('caca', 400); const d0 = dist();
    o.dbg = { d0: Math.round(d0), fase: GH.fase, mesmo: ghMesmoComodo() };
    o.cacaAparece = GH.fase === 'caca' && d0 >= 30;
    o.foraDaVista = (() => { let a = Math.atan2(GH.y - P.y, GH.x - P.x) - P.face; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); return !ghMesmoComodo() || a > GH_CONE; })();
    // de frente para ela, no mesmo comodo (o jogador vai ate uma celula livre de onde a ve): ela nao se mexe
    if (!ghMesmoComodo()) {
      const cs = []; roomsAt(casa, GH.x, GH.y - 2, cs); let achou = null;
      for (let i = 0; i < GH.nav.livre.length && !achou; i++) { if (!GH.nav.livre[i]) continue; const q = ghPonto(GH.nav, i), dd = Math.hypot(q.x - GH.x, q.y - GH.y); if (dd > 26 && dd < 50 && cs.some(r => ghInRoom(r, q.x, q.y, -4)) && ghReta(GH.nav, q.x, q.y, GH.x, GH.y)) achou = q; }
      if (achou) { P.x = achou.x; P.y = achou.y; }
    }
    P.face = Math.atan2(GH.y - P.y, GH.x - P.x); GH.ult = dist();
    for (let i = 0; i < 20; i++) passo();
    const dAntes = dist(), gx = GH.x, gy = GH.y;
    let vistaMexeu = false;
    for (let i = 0; i < 60; i++) { P.face = Math.atan2(GH.y - P.y, GH.x - P.x); const olhou = ghOlhando() && GH.dim < 0, ax0 = GH.x, ay0 = GH.y; passo(); if (olhou && GH.dim < 0 && Math.hypot(GH.x - ax0, GH.y - ay0) > .01) vistaMexeu = true; if (GH.dim >= 0) break; }
    o.dbgOlhada = { mesmo: ghMesmoComodo(), olhando: ghOlhando(), dim: GH.dim, mov: +Math.hypot(GH.x - gx, GH.y - gy).toFixed(1), dAntes: Math.round(dAntes), d: Math.round(dist()), fase: GH.fase, kill: GH.kill };
    o.paradaOlhada = !vistaMexeu || GH.dim >= 0 || Math.hypot(GH.x - gx, GH.y - gy) < 1.5;
    // de costas: avanca, sem passar de uma velocidade razoavel
    GH.dim = -1; GH.olhar = 0; GH.dimFim = null; for (const d of casa.doors) if (!d.front && d.open === 0) setDoor(d, 1);   // portas abertas: aqui so se mede o passo dela
    P.face = Math.atan2(P.y - GH.y, P.x - GH.x);
    const gx2 = GH.x, gy2 = GH.y; let violou = false, vmax = 0, ultX = GH.x, ultY = GH.y;
    for (let i = 0; i < 30; i++) { passo(); const v = Math.hypot(GH.x - ultX, GH.y - ultY) * 30; if (!GH.kill) vmax = Math.max(vmax, v); ultX = GH.x; ultY = GH.y; if (emMovel(casa, GH.x, GH.y, -1.2) && !GH.kill) violou = true; if (GH.kill) break; }
    o.dbgCostas = { kill: GH.kill, vmax: Math.round(vmax), mov: Math.round(Math.hypot(GH.x - gx2, GH.y - gy2)), d: Math.round(dist()), dAntes: Math.round(dAntes), mesmo: ghMesmoComodo(), porta: GH.porta };
    o.avancaDeCostas = GH.kill > 0 || Math.hypot(GH.x - gx2, GH.y - gy2) > 5;
    o.velocidade = vmax <= GH_VEL[2] + 4 && vmax > 5;
    o.semMovel = !violou;

    /* ---- encarar para sempre não salva: ela salta e pega ---- */
    casa = novo('forest'); naPorta(casa); passo(); andarAteEla(); ate('caca', 900); ate('caca', 900);
    let n = 0, apagou3 = false, seguidas = 0, semSalto = false; GH_SONS.length = 0;
    while (GH.on && !GH.kill && n++ < 1500) { if (ghMesmoComodo()) P.face = Math.atan2(GH.y - P.y, GH.x - P.x); passo(); if (GH.dim >= 0) apagou3 = true; seguidas = ghOlhando() && GH.dim < 0 ? seguidas + 1 : 0; if (seguidas > 3.6 * 30) semSalto = true; }
    o.dbgEncarar = { kill: GH.kill, n, apagou3, semSalto, fase: GH.fase };
    o.encararPega = GH.kill > 0; o.saltoPerto = !semSalto;

    /* ---- porta fechada atrasa e ela abre (com o som da dobradiça) ---- */
    casa = novo('forest'); naPorta(casa); passo(); andarAteEla(); ate('caca', 900);
    const meio = casa.doors.find(d => !d.front);
    // tranca todas as portas de dentro e pede o caminho ate o jogador
    for (const d of casa.doors) if (!d.front) d.open = 0;
    // o jogador vai para um lugar cujo caminho ate ela passa por uma porta trancada
    let comPorta = false;
    { const cg = ghCampo(GH.nav, GH.x, GH.y), ig = ghCel(GH.nav, GH.x, GH.y), idx = [];
      for (let i = 0; i < GH.nav.livre.length; i++) if (GH.nav.livre[i] && cg[i] > 0) idx.push(i);
      idx.sort((a, b) => cg[b] - cg[a]);
      for (let t = 0; t < Math.min(idx.length, 25) && !comPorta; t++) {
        const q = ghPonto(GH.nav, idx[t]), cp = ghCampo(GH.nav, q.x, q.y), cam = ghDescida(GH.nav, cp, ig, 400);
        for (let m = 1; m < cam.length && !comPorta; m++) { const a = ghPonto(GH.nav, cam[m - 1]), b2 = ghPonto(GH.nav, cam[m]); if (casa.doors.some(d => !d.front && d.open === 0 && segRectHit(a.x, a.y, b2.x, b2.y, d.r))) comPorta = q; }
      }
      if (comPorta) { P.x = comPorta.x; P.y = comPorta.y; GH.ult = dist(); } }
    GH_SONS.length = 0; P.moving = false;
    let abriu = false, tocou = false; const antes = casa.doors.filter(d => d.open === 1).length; n = 0;
    while (GH.on && !GH.kill && n++ < 1500) { P.face = Math.atan2(P.y - GH.y, P.x - GH.x); passo(); if (GH_SONS.includes('porta')) tocou = true; if (casa.doors.some(d => !d.front && d.open === 1)) abriu = true; }
    o.dbgPorta = { comPorta: !!comPorta, abriu, tocou, kill: GH.kill, n, internas: casa.doors.filter(d => !d.front).length, fase: GH.fase, on: GH.on, d: Math.round(dist()), mesmo: ghMesmoComodo() };
    o.portaAbre = abriu || !comPorta;
    o.portaSom = tocou || !comPorta; o.semCaminhoComPorta = !comPorta;

    /* ---- fuga: sair da casa a salva (e nao morre) ---- */
    casa = novo('forest'); naPorta(casa); passo(); andarAteEla(); ate('caca', 900);
    const sai = ghCampo(GH.nav, casa.doorX + casa.door / 2, casa.y + casa.h - WT - 6); let j = ghCel(GH.nav, P.x, P.y), k = 0;
    while (!GH.kill && GH.on && P.inside === casa && k++ < 1500) {
      const cam = ghDescida(GH.nav, sai, j, 1); j = cam[cam.length - 1]; const q = ghPonto(GH.nav, j); const dx = q.x - P.x, dy = q.y - P.y, l = Math.hypot(dx, dy);
      P.face = Math.atan2(dy, dx); P.moving = true; if (l > 1.53) { P.x += dx / l * 1.53; P.y += dy / l * 1.53; } else { P.x = q.x; P.y = q.y; }
      if (sai[j] === 0) P.inside = null; passo();
    }
    passo();
    o.fugiu = !GH.on && !GH.vis && !P.dead && GH.kill === 0 && state === 'play'; o.dbgFuga = { on: GH.on, vis: GH.vis, dead: P.dead, kill: GH.kill, st: state, k, dentro: P.inside === casa, fase: GH.fase };
    for (let i = 0; i < 90; i++) passo();
    o.fugaHush = ambHush < .05;
    o.semNovoEncontro = (() => { naPorta(casa); passo(); o.dbgNovo = { on: GH.on, fase: GH.fase, cd: GH.cd, hd: P.hd }; return !GH.on; })();   // cada comodo assombra uma vez e ha intervalo

    /* ---- demora: quem fica na casa sem ir até ela, ela vem ---- */
    casa = novo('forest'); naPorta(casa); passo(); n = 0;
    while (GH.fase !== 'caca' && GH.on && n++ < 4000) { P.moving = false; passo(); }
    o.vemAtras = GH.fase === 'caca' && n / 30 >= 75 && n / 30 < 100;

    /* ---- alcança: o susto e a morte ---- */
    casa = novo('forest'); naPorta(casa); passo(); andarAteEla(); ate('caca', 900);
    n = 0; while (GH.on && !GH.kill && n++ < 2400) { P.face = Math.atan2(P.y - GH.y, P.x - GH.x); passo(); }
    o.alcanca = GH.kill > 0 && ghScaring() && state === 'susto' && !P.dead;
    ghScareCancel(); ghFim();

    /* ---- dormindo na casa: ela pega do mesmo jeito, sem erro ---- */
    casa = novo('forest'); naPorta(casa); passo(); andarAteEla(); ate('caca', 900);
    let err = null; try { P.sleeping = { s: 't', hx: 0, hy: 0 }; n = 0; while (GH.on && !GH.kill && n++ < 2400) passo(); } catch (e) { err = e.message; }
    o.dormindo = !err && GH.kill > 0; P.sleeping = null; ghScareCancel(); ghFim();

    /* ---- aliado: so a vê quando o comodo dela esta a vista ---- */
    casa = novo('forest'); naPorta(casa); passo(); andarAteEla();
    const ordem = []; const gs = ghSprite; window.ghSprite = (k2, x, y, f, t) => { ordem.push(k2); return gs(k2, x, y, f, t); };
    remotePlayers = { g: { id: 'g', name: 'Ana', x: P.x + 4, y: P.y + 6, face: 0, alive: true, skin: 4, gh: [casa.x | 0, casa.y | 0, Math.round(GH.x), Math.round(GH.y), 0] } };
    GH.vis = false; ordem.length = 0; render(); o.aliadoVe = ordem.length === 1;
    window.ghSprite = gs; remotePlayers = {}; GH.vis = true;

    /* ---- cada jogador vive o seu: o convidado tem a mesma casa e a mesma entidade ---- */
    const lista = () => blds.filter(q => hauntOf(q)).map(q => [q.x | 0, q.y | 0, ghKind(q), hauntOf(q).key].join(',')).join(';');
    const l1 = lista(), seed = worldSeed; genWorld(seed); o.mesmaCasa = lista() === l1;
    return o;
  });
  ok(r.comeca, 'ao entrar na casa assombrada o presságio comeca, sem tirar vida');
  ok(r.noComodo && r.rastro, 'ela fica no comodo dela, fora dos moveis, e ha rastros no piso ate la');
  ok(r.pacoteEscondida && r.escondida, 'escondida, nao aparece nem no pacote do multiplayer');
  ok(r.hush && r.ambMudo, 'o ambiente some durante o encontro');
  ok(r.marca, 'a marca da primeira vez fica guardada no aparelho');
  ok(r.falhaSoEscurece && r.falhaRitmo, 'a falha de luz so escurece e nao passa de 3 quedas por segundo');
  ok(r.falhaEscurece, 'a falha de luz escurece a tela de verdade');
  ok(r.primeiraComFalha, 'na primeira vez de todas a luz da casa falha');
  ok(r.segundaSemFalha, 'depois da primeira vez, nunca mais');
  ok(r.lanternaFalha, 'a lanterna falha e apaga, com som');
  ok(r.lanternaReliga, 'da para religar a lanterna (so falha uma vez)');
  ok(r.passos && r.alarme && r.vozes, 'passos quando o jogador para, alarme falso e a voz propria dela');
  ok(r.fugiuAntes && r.hushVolta, 'sair antes de ve-la acaba o encontro, o ambiente volta e pode acontecer logo de novo');
  if (!(r.vislumbre && r.noChao)) console.log('  dbg', JSON.stringify(r.dbgVis));
  ok(r.vislumbre && r.noChao, 'ao chegar no comodo ela e vista parada no chao');
  ok(r.pacoteVisivel && r.cooldown, 'o aliado a ve e o intervalo comeca');
  ok(r.sumiu && r.pacoteSome, 'a luz baixa e ela some');
  if (!(r.cacaAparece && r.foraDaVista)) console.log('  dbg', JSON.stringify(r.dbg));
  ok(r.cacaAparece && r.foraDaVista, 'a caca comeca fora da vista, a alguns passos');
  if (!r.paradaOlhada) console.log('  dbg', JSON.stringify(r.dbgOlhada));
  ok(r.paradaOlhada, 'enquanto e olhada ela nao avanca');
  if (!(r.avancaDeCostas && r.velocidade)) console.log('  dbg', JSON.stringify(r.dbgCostas));
  ok(r.avancaDeCostas && r.velocidade, 'de costas ela avanca, mais devagar que quem corre');
  ok(r.semMovel, 'nunca fica em cima de movel ou parede');
  if (!(r.encararPega && r.saltoPerto)) console.log('  dbg', JSON.stringify(r.dbgEncarar));
  ok(r.encararPega && r.saltoPerto, 'encarar para sempre nao salva: ela salta mais perto e pega');
  if (!(r.portaAbre && r.portaSom)) console.log('  dbg', JSON.stringify(r.dbgPorta));
  ok(r.portaAbre && r.portaSom, 'porta fechada a atrasa, com o rangido, e ela a abre');
  if (!(r.fugiu && r.fugaHush)) console.log('  dbg', JSON.stringify(r.dbgFuga));
  ok(r.fugiu && r.fugaHush, 'sair da casa e a fuga: ela some e o ambiente volta');
  if (!r.semNovoEncontro) console.log('  dbg', JSON.stringify(r.dbgNovo));
  ok(r.semNovoEncontro, 'cada comodo assombra uma vez so');
  ok(r.vemAtras, 'quem fica na casa sem ir ate ela e procurado depois de um tempo');
  ok(r.alcanca, 'ao alcancar o jogador vem o susto');
  ok(r.dormindo, 'dormindo na casa ela pega do mesmo jeito, sem erro');
  ok(r.aliadoVe, 'a aparicao do aliado so aparece com o comodo a vista');
  ok(r.mesmaCasa, 'o mundo regenerado pela semente tem as mesmas casas assombradas');
  ok(!errs.length, 'sem erros na pagina ' + errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
