/* Voz, etapa 2 (js/60-voz-rede.js): 3 jogadores de verdade no fluxo da sala (criar, entrar, pronto, iniciar), com ligacoes WebRTC reais entre eles.
   Sem PeerJS e sem internet: um Peer de mentira faz o papel do servidor de sinalizacao (as mensagens passam pelo proprio teste) e o
   audio viaja por RTCPeerConnection de verdade. O "microfone" de cada pagina e um tom com volume ajustavel.
   Confere: ligacoes entre todos, o que se ouve em cada modo, distancia, parede, lado, silenciar, morto, estranho sem acesso, queda e religacao, saida.
   Uso: node tests/teste-voz-rede.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..');
const file = path.resolve(process.argv[2] || path.join(root, 'index.html'));
const { chromium } = require('playwright');

/* roda dentro de cada pagina: microfone falso e Peer falso (mesma interface do PeerJS que o jogo usa) */
function preparar() {
  navigator.mediaDevices.getUserMedia = async () => {
    if (!window.__ac) {
      const ac = window.__ac = new AudioContext(), osc = ac.createOscillator(), g = window.__ganho = ac.createGain();
      osc.frequency.value = 300; g.gain.value = 0; osc.connect(g); osc.start();
      window.__mic = ac.createMediaStreamDestination(); g.connect(window.__mic);
    }
    await window.__ac.resume();
    return new MediaStream([window.__mic.stream.getAudioTracks()[0].clone()]);
  };
  window.__vol = v => { if (window.__ganho) window.__ganho.gain.value = v; };

  let n = 0;
  const conns = {}, cedo = {};   // candidatos ICE que chegaram antes da chamada (o PeerJS tambem os guarda)
  window.__chamadas = [];
  const emissor = o => { o.h = {}; o.on = (e, f) => { (o.h[e] = o.h[e] || []).push(f); }; o.emit = (e, a) => { (o.h[e] || []).forEach(f => f(a)); }; return o; };
  const sinal = m => window.__sinal(JSON.stringify(m));
  const dados = (de, para, cid) => {
    const c = emissor({ peer: para, open: false });
    c.send = d => { if (c.open) sinal({ t: 'data', de, para, cid, d }); };
    c.close = () => { if (!c.open) return; c.open = false; sinal({ t: 'fim', de, para, cid }); c.emit('close'); };
    conns[cid] = c; return c;
  };
  const midia = (de, para, cid) => {
    const c = emissor({ peer: para, fila: [], pronto: false });
    const pc = c.peerConnection = new RTCPeerConnection();
    pc.onicecandidate = e => { if (e.candidate) sinal({ t: 'ice', de, para, cid, c: e.candidate.toJSON() }); };
    pc.ontrack = e => c.emit('stream', e.streams[0]);
    c.remoto = async sdp => { await pc.setRemoteDescription(sdp); c.pronto = true; for (const x of c.fila) await pc.addIceCandidate(x).catch(() => {}); c.fila = []; };
    c.ice = x => { if (c.pronto) pc.addIceCandidate(x).catch(() => {}); else c.fila.push(x); };
    c.answer = async stream => {
      stream.getTracks().forEach(t => pc.addTrack(t, stream)); await c.remoto(c.oferta);   // como no PeerJS: a oferta so e aplicada ao atender
      await pc.setLocalDescription(await pc.createAnswer());
      sinal({ t: 'resposta', de, para, cid, sdp: pc.localDescription.toJSON() });
    };
    c.close = () => { if (c.fechada) return; c.fechada = true; pc.close(); c.emit('close'); };   // como no PeerJS, o outro lado nao e avisado
    conns[cid] = c; window.__chamadas.push(c);
    if (cedo[cid]) { cedo[cid].forEach(x => c.ice(x)); delete cedo[cid]; }
    return c;
  };
  window.Peer = function (id) {
    const p = emissor({ id: typeof id === 'string' ? id : 'peer-' + crypto.getRandomValues(new Uint32Array(1))[0].toString(36), open: false, disconnected: false, destroyed: false });
    window.__peer = p;
    p.connect = para => { const cid = p.id + '#' + (++n); const c = dados(p.id, para, cid); sinal({ t: 'liga', de: p.id, para, cid }); return c; };
    p.call = (para, stream) => {
      const cid = p.id + '#' + (++n), c = midia(p.id, para, cid), pc = c.peerConnection;
      stream.getTracks().forEach(t => pc.addTrack(t, stream));
      pc.createOffer().then(o => pc.setLocalDescription(o)).then(() => sinal({ t: 'chamada', de: p.id, para, cid, sdp: pc.localDescription.toJSON() }));
      return c;
    };
    p.destroy = () => { p.destroyed = true; p.open = false; };
    p.reconnect = () => {};
    sinal({ t: 'registro', de: p.id }).then(() => setTimeout(() => { p.open = true; p.emit('open', p.id); }, 30));
    return p;
  };
  window.__chega = m => {
    const p = window.__peer;
    if (m.t === 'liga') {
      const c = dados(p.id, m.de, m.cid); p.emit('connection', c);
      setTimeout(() => { c.open = true; c.emit('open'); sinal({ t: 'ligado', de: p.id, para: m.de, cid: m.cid }); }, 10);
    } else if (m.t === 'ligado') { const c = conns[m.cid]; c.open = true; c.emit('open'); }
    else if (m.t === 'data') { const c = conns[m.cid]; if (c && c.open) c.emit('data', m.d); }
    else if (m.t === 'fim') { const c = conns[m.cid]; if (c && c.open) { c.open = false; c.emit('close'); } }
    else if (m.t === 'chamada') { const c = midia(p.id, m.de, m.cid); c.oferta = m.sdp; p.emit('call', c); }
    else if (m.t === 'resposta') { const c = conns[m.cid]; if (c && !c.fechada) c.remoto(m.sdp); }
    else if (m.t === 'ice') { const c = conns[m.cid]; if (!c) (cedo[m.cid] = cedo[m.cid] || []).push(m.c); else if (!c.fechada) c.ice(m.c); }
  };
}

(async () => {
  let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--disable-features=WebRtcHideLocalIpsWithMdns',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const rota = {}, filas = {};
  const abrir = async () => {
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, permissions: ['microphone'] });
    const pg = await ctx.newPage(); pg.errs = []; pg.on('pageerror', e => pg.errs.push(e.message));
    await pg.exposeFunction('__sinal', txt => {
      const m = JSON.parse(txt);
      if (m.t === 'registro') { rota[m.de] = pg; return; }
      const alvo = rota[m.para]; if (!alvo) return;
      filas[m.para] = (filas[m.para] || Promise.resolve()).then(() => alvo.evaluate(x => window.__chega(x), m)).catch(() => {});
    });
    await pg.addInitScript(preparar);
    await pg.goto('file://' + file); await pg.waitForTimeout(300);
    await pg.evaluate(() => localStorage.clear());
    return pg;
  };
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const ate = async (pg, fn, arg, ms) => { try { await pg.waitForFunction(fn, arg, { timeout: ms || 8000, polling: 100 }); return true; } catch (e) { return false; } };
  const est = pg => pg.evaluate(() => VOZREDE.estado());

  const H = await abrir(), A = await abrir(), C = await abrir(), todos = [H, A, C];
  await H.evaluate(() => { aud(); document.getElementById('hostName').value = 'Hugo'; mpSlot = 0; mpHostStart(); document.getElementById('btnHostCreate').click(); });
  await ate(H, () => window.__peer && __peer.open);
  const codigo = await H.evaluate(() => MP.roomCode.replace('MINISURV-', ''));
  for (const [pg, nome] of [[A, 'Ana'], [C, 'Caio']]) {
    await pg.evaluate(([nome, codigo]) => { aud(); document.getElementById('joinName').value = nome; mpJoinStart(codigo); }, [nome, codigo]);
    await ate(pg, () => MP.lobbyOn && MP.netId !== 'guest');
  }
  for (const pg of [A, C]) await pg.evaluate(() => document.getElementById('btnLobReady').click());
  await ate(H, () => hostCanStart());
  await H.evaluate(() => hostStartMatch());
  for (const pg of todos) ok(await ate(pg, () => MP.gameStarted && state === 'play', null, 20000), 'partida comecou');
  await H.evaluate(() => { window.__limpa = setInterval(() => { zombies.length = 0; animals.length = 0; }, 100); });

  /* ---- todos juntos num campo sem parede ---- */
  const base = await H.evaluate(() => { blds.length = 0; return [Math.round(P.x), Math.round(P.y)]; });
  for (const pg of [A, C]) await pg.evaluate(() => { blds.length = 0; });
  const por = (pg, dx, dy) => pg.evaluate(([x, y]) => { P.x = x; P.y = y; }, [base[0] + dx, base[1] + (dy || 0)]);
  await por(H, 0); await por(A, 60); await por(C, -60);

  const ligados = () => Object.keys(VOZREDE.estado()).length === 2 && Object.values(VOZREDE.estado()).every(l => l.ok && l.som);
  for (const [pg, nome] of [[H, 'host'], [A, 'g1'], [C, 'g2']]) ok(await ate(pg, ligados, null, 20000), nome + ': ligado aos outros 2, mesmo com o microfone desligado');
  const n = await Promise.all(todos.map(pg => pg.evaluate(() => __chamadas.length)));
  ok(n.join() === '2,2,2', 'uma chamada por par, sem duplicar (' + n + ')');
  await espera(600);
  let s = await est(H);
  ok(!s.g1.falando && !s.g2.falando, 'ninguem com microfone ligado: nada se ouve');

  /* ---- sempre aberto: o audio atravessa de verdade ---- */
  await A.evaluate(() => vozModo('aberto')); await ate(A, () => vozAberto()); await espera(500);
  ok(await A.evaluate(() => VOZREDE.porta()) === 0, 'aberto e calado: porta fechada');
  await A.evaluate(() => __vol(.3));
  ok(await ate(H, () => VOZREDE.estado().g1.falando), 'o host ouve a voz do g1');
  ok(await ate(C, () => VOZREDE.estado().g1.falando), 'o outro convidado ouve o g1 direto, sem passar pelo host');
  s = await est(H);
  ok(s.g1.ganho > .5 && !s.g2.falando, 'perto: volume cheio, so quem fala aparece (ganho ' + s.g1.ganho.toFixed(2) + ')');
  ok(await A.evaluate(() => VOZREDE.porta()) > .99, 'falando: porta aberta');
  await A.evaluate(() => __vol(0));
  ok(await ate(H, () => !VOZREDE.estado().g1.falando), 'parou de falar: o icone some');
  ok(await ate(A, () => VOZREDE.porta() === 0), 'e a porta fecha de vez (zero)');

  /* ---- apertar para falar e desligado ---- */
  await A.evaluate(() => { vozModo('apertar'); __vol(.3); }); await espera(900);
  ok(!(await est(H)).g1.falando && await A.evaluate(() => VOZREDE.porta()) === 0, 'apertar para falar sem segurar: nada sai');
  await A.evaluate(() => vozApertar(true));
  ok(await ate(H, () => VOZREDE.estado().g1.falando), 'segurando: o host ouve');
  await A.evaluate(() => vozApertar(false));
  ok(await ate(H, () => !VOZREDE.estado().g1.falando), 'soltou: para');
  await A.evaluate(() => vozModo('aberto')); await ate(H, () => VOZREDE.estado().g1.falando);
  await A.evaluate(() => vozModo('desligado'));
  ok(await ate(H, () => !VOZREDE.estado().g1.falando), 'microfone desligado: nada sai');
  await A.evaluate(() => vozModo('aberto'));
  ok(await ate(H, () => VOZREDE.estado().g1.falando), 'religou o microfone: volta a ouvir na mesma chamada');
  ok(await H.evaluate(() => __chamadas.length) === 2, 'trocar de modo nao refaz a chamada');

  /* ---- zumbis ouvem o convidado que fala alto ---- */
  await A.evaluate(() => __vol(0)); await espera(1200);
  await H.evaluate(() => { clearInterval(__limpa); zombies.length = 0; spawnZ(P.x + 60, P.y + 120, 0); window.__z = zombies[0]; zombies.length = 1; __z.alert = 0;
    window.__ouvidos = 0; const f = VOZREDE.ruido; const m = window.makeNoise; window.makeNoise = (x, y, r, o) => { if (o && o.voz) { __ouvidos++; window.__r = [x, y, r]; } m(x, y, r, o); }; });
  await A.evaluate(() => __vol(.04)); await espera(1500);
  ok(await H.evaluate(() => __ouvidos === 0), 'conversa baixa nao faz barulho para os zumbis');
  await A.evaluate(() => __vol(.5));
  ok(await ate(H, () => __ouvidos > 0), 'gritando: o barulho chega ao host');
  const r = await H.evaluate(() => __r), pa = await A.evaluate(() => [P.x, P.y]);
  ok(Math.hypot(r[0] - pa[0], r[1] - pa[1]) < 3 && r[2] > 200, 'no lugar de quem gritou, com alcance de grito (' + r[2].toFixed(0) + ')');
  await H.evaluate(() => { window.__limpa = setInterval(() => { zombies.length = 0; animals.length = 0; }, 100); });
  await A.evaluate(() => __vol(.3));

  /* ---- distancia, lado e parede ---- */
  const chega = async (dx, cond) => { await por(A, dx); return ate(H, cond); };
  ok(await chega(360, () => { const l = VOZREDE.estado().g1; return l.alvo.ganho > .2 && l.alvo.ganho < .5 && l.ganho < .55 && l.ganho > .2; }), 'a 360 px: volume bem menor (' + (await est(H)).g1.ganho.toFixed(2) + ')');
  ok((await est(H)).g1.lado > .5, 'quem esta a direita soa a direita');
  ok(await chega(-300, () => VOZREDE.estado().g1.lado < -.5), 'quem esta a esquerda soa a esquerda');
  ok(await chega(700, () => { const l = VOZREDE.estado().g1; return l.ganho < .01 && !l.falando; }), 'longe (700 px): nao se ouve nem aparece o icone');
  ok(await chega(200, () => VOZREDE.estado().g1.falando), 'voltou para perto: ouve de novo');
  await espera(600);
  const livre = (await est(H)).g1;
  await H.evaluate(x => { window.playerWallBlocks = (x1, y1, x2) => (x1 - x) * (x2 - x) < 0; }, base[0] + 100);   // uma parede vertical entre os dois
  ok(await ate(H, g => { const l = VOZREDE.estado().g1; return l.alvo.parede && l.hz < 1500 && l.ganho < g * .7; }, livre.ganho), 'parede no meio: abafa e abaixa');
  await H.evaluate(() => { window.playerWallBlocks = () => false; });
  ok(await ate(H, () => VOZREDE.estado().g1.hz > 10000 && !VOZREDE.estado().g1.alvo.parede), 'sem a parede volta ao normal');
  await por(A, 60);

  /* ---- icone em cima de quem fala ---- */
  const desenhos = await H.evaluate(async () => {
    const pinta = () => { let c = 0; const R0 = window.R; const f = ctx.fillRect.bind(ctx); ctx.fillRect = (x, y, w, h) => { if (w === 13 && h === 8) c++; f(x, y, w, h); }; render(); ctx.fillRect = f; return c; };
    return pinta();
  });
  ok(desenhos === 1, 'um icone de quem fala desenhado no mundo (' + desenhos + ')');

  /* ---- silenciar pelo menu ---- */
  await H.tap('#bmic'); await espera(300);
  const menu = await H.evaluate(() => {
    const m = document.getElementById('voz-menu').getBoundingClientRect(), l = [...document.querySelectorAll('#voz-gente [data-mudo]')];
    return { ids: l.map(x => x.dataset.mudo).join(), nomes: l.map(x => x.querySelector('b').textContent).join(), cabe: m.left >= 0 && m.top >= 0 && m.bottom <= innerHeight && m.right <= innerWidth };
  });
  ok(menu.ids === 'g1,g2' && menu.nomes === 'Ana,Caio' && menu.cabe, 'menu do microfone lista os outros jogadores e cabe na tela (' + menu.nomes + ')');
  if (process.env.VOZ_FOTO) await H.screenshot({ path: process.env.VOZ_FOTO + '-menu.png' });
  await H.tap('#voz-gente [data-mudo="g1"]');
  ok(await ate(H, () => { const l = VOZREDE.estado().g1; return l.mudo && l.ganho < .01 && !l.falando; }), 'silenciado: nao se ouve e nao mostra icone');
  ok((await est(C)).g1.falando, 'silenciar vale so para quem silenciou');
  ok(await H.evaluate(() => !document.getElementById('voz-menu').classList.contains('hide') && document.querySelector('#voz-gente [data-mudo="g1"]').classList.contains('mudo')), 'o menu continua aberto e marca MUDO');
  await H.tap('#voz-gente [data-mudo="g1"]');
  ok(await ate(H, () => VOZREDE.estado().g1.falando && VOZREDE.estado().g1.ganho > .5), 'tocar de novo volta a ouvir');
  await H.evaluate(() => vozMenu(false));

  /* ---- morto nao e ouvido pelos vivos ---- */
  await A.evaluate(() => { P.dead = true; });
  ok(await ate(H, () => VOZREDE.estado().g1.ganho < .01), 'quem morreu nao e ouvido');
  await A.evaluate(() => { P.dead = false; });
  ok(await ate(H, () => VOZREDE.estado().g1.ganho > .5), 'renasceu: volta a ser ouvido');

  /* ---- estranho que so sabe o codigo da sala ---- */
  const X = await abrir();
  const antes = await H.evaluate(() => __chamadas.length);
  await X.evaluate(async codigo => {
    const p = new Peer(); await new Promise(r => p.on('open', r));
    const ac = new AudioContext(); const d = ac.createMediaStreamDestination();
    window.__ouviu = 0; const c = p.call('MINISURV-' + codigo, d.stream); c.on('stream', () => window.__ouviu++);
  }, codigo);
  await espera(2000);
  ok(await X.evaluate(() => window.__ouviu) === 0, 'estranho que liga para o host nao recebe audio');
  ok(Object.keys(await est(H)).sort().join() === 'g1,g2', 'e nao entra na lista de ligacoes');
  ok(await ate(H, n => __chamadas.length === n + 1 && __chamadas[n].fechada, antes, 15000), 'a chamada estranha e encerrada');
  await X.context().close();

  /* ---- a ligacao cai e volta ---- */
  const derruba = (pg, i) => pg.evaluate(i => { const v = __chamadas.filter(c => !c.fechada); v[i].peerConnection.close(); }, i);
  let n0 = await C.evaluate(() => __chamadas.length);
  await derruba(C, 0);   // cai do lado de quem ligou
  ok(await ate(C, n => __chamadas.length > n && Object.values(VOZREDE.estado()).length === 2 && Object.values(VOZREDE.estado()).every(l => l.ok), n0, 15000), 'queda do lado de quem ligou: religa sozinho');
  n0 = await C.evaluate(() => __chamadas.length);
  await derruba(H, 1);   // cai do lado de quem atendeu (o host): quem ligou percebe e religa
  ok(await ate(C, n => __chamadas.length > n, n0, 45000), 'queda do lado de quem atendeu: quem ligou percebe e liga de novo');
  ok(await ate(H, () => Object.keys(VOZREDE.estado()).length === 2 && Object.values(VOZREDE.estado()).every(l => l.ok && l.som), null, 20000), 'e o host volta a ter as 2 ligacoes');
  ok(await ate(H, () => VOZREDE.estado().g1.falando), 'a voz continua chegando depois');

  /* ---- host perde o servidor de sinalizacao (o PeerJS zera o id): a voz continua ---- */
  n0 = await A.evaluate(() => __chamadas.length);
  await H.evaluate(() => { window.__id = __peer.id; __peer.id = null; __peer.disconnected = true; });
  await espera(3000);
  ok(await A.evaluate(n => __chamadas.length === n && !!VOZREDE.estado().host, n0) && Object.keys(await est(H)).length === 2, 'sem sinalizacao as ligacoes continuam de pe');
  await H.evaluate(() => { __peer.id = __id; __peer.disconnected = false; });

  /* ---- alguem sai ---- */
  await C.evaluate(() => quitToMenu());
  ok(await ate(C, () => !Object.keys(VOZREDE.estado()).length), 'quem saiu fica sem ligacao nenhuma');
  ok(await ate(H, () => Object.keys(VOZREDE.estado()).join() === 'g1', null, 15000), 'o host encerra a ligacao com quem saiu');
  ok(await ate(A, () => Object.keys(VOZREDE.estado()).join() === 'host', null, 15000), 'o outro convidado tambem');
  await H.evaluate(() => quitToMenu());
  ok(await ate(H, () => !Object.keys(VOZREDE.estado()).length && !Object.keys(VOZREDE.tabelaAtual()).length), 'host saiu: tudo limpo');

  for (const pg of todos) ok(!pg.errs.length, 'sem erros ' + pg.errs.join(' | '));
  const src = f => fs.readFileSync(path.join(root, f), 'utf8');
  ok(/js\/60-voz-rede\.js\?v=/.test(src('index.html')), 'index.html carrega js/60-voz-rede.js');
  await b.close(); console.log(bad ? '\n' + bad + ' falha(s)' : '\nTodos os testes passaram'); process.exit(bad ? 1 : 0);
})();
