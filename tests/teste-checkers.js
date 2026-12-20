/* Checkers (damas brasileiras) do fliperama: regras (captura obrigatoria, lei da maioria, dama voadora, captura para tras, promocao),
   CPU que nao entrega peca, partida contra a CPU pela tela e partida em rede entre duas janelas (desafio, jogadas, saida).
   Uso: node tests/teste-checkers.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
const abre = async (b, id) => {
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); pg.errs = [];
  pg.on('pageerror', e => pg.errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; startGame(); });
  await pg.waitForTimeout(500);
  await pg.evaluate(i => { zombies.length = 0; P.inside = blds[0]; P.x = blds[0].x + 30; P.y = blds[0].y + 30; window.myNetId = () => i; for (const k of ['active', 'connected', 'gameStarted']) Object.defineProperty(MP, k, { get: () => true, set() {}, configurable: true }); }, id);
  return pg;
};
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const A = await abre(b, 'host'), B = await abre(b, 'guest');

  // ---------- regras ----------
  const R = await A.evaluate(() => {
    const o = {}, K = window.chk, ix = K.ix;
    const vazio = () => new Array(64).fill(0);
    const ini = K.start();
    o.pecas = [K.count(ini, 1).m, K.count(ini, -1).m]; o.escuras = ini.every((v, i) => !v || ((i >> 3) + (i & 7)) % 2 === 1);
    o.movIni = K.legal(ini, 1).length;
    // captura obrigatoria: com captura disponivel, so ha jogadas de captura
    let b = vazio(); b[ix(5, 2)] = 1; b[ix(4, 3)] = -1; b[ix(7, 0)] = 1;
    let mv = K.legal(b, 1); o.obrig = mv.length === 1 && mv[0].caps.length === 1 && mv[0].path[1] === ix(3, 4);
    // pedra captura para tras
    b = vazio(); b[ix(3, 2)] = 1; b[ix(4, 3)] = -1;
    mv = K.legal(b, 1); o.tras = mv.length === 1 && mv[0].path[1] === ix(5, 4);
    // lei da maioria: ha captura de 1 e de 2 pecas; so a de 2 vale
    b = vazio(); b[ix(7, 0)] = 1; b[ix(6, 1)] = -1; b[ix(7, 4)] = 1; b[ix(6, 5)] = -1; b[ix(4, 5)] = -1; b[ix(3, 6)] = 0;
    mv = K.legal(b, 1); o.maioria = mv.length >= 1 && mv.every(m => m.caps.length === 2) && mv.some(m => m.path[0] === ix(7, 4));
    // dama voa: anda varias casas e captura a distancia
    b = vazio(); b[ix(7, 0)] = 2; mv = K.legal(b, 1); o.damaAnda = mv.length === 7;
    b = vazio(); b[ix(7, 0)] = 2; b[ix(4, 3)] = -1; mv = K.legal(b, 1);
    o.damaCaptura = mv.length === 4 && mv.every(m => m.caps[0] === ix(4, 3)) && mv.map(m => m.path[1]).sort((a, c) => a - c).join() === [ix(3, 4), ix(2, 5), ix(1, 6), ix(0, 7)].sort((a, c) => a - c).join();
    // nao captura a mesma peca duas vezes
    b = vazio(); b[ix(7, 0)] = 2; b[ix(5, 2)] = -1; b[ix(5, 4)] = -1; b[ix(3, 4)] = -1; b[ix(2, 3)] = 0;
    mv = K.legal(b, 1); o.semRepetir = mv.every(m => new Set(m.caps).size === m.caps.length);
    // promocao so se terminar na ultima fileira
    b = vazio(); b[ix(2, 1)] = 1; b[ix(1, 2)] = -1; let n = K.apply(b, K.legal(b, 1)[0]); o.promove = n[ix(0, 3)] === 2;
    b = vazio(); b[ix(2, 1)] = 1; b[ix(1, 2)] = -1; b[ix(1, 4)] = -1;   // chega em (0,3) e ainda captura (1,4) para tras como pedra
    mv = K.legal(b, 1); n = K.apply(b, mv[0]);
    o.passaSemPromover = mv.length === 1 && mv[0].caps.length === 2 && n[mv[0].path[mv[0].path.length - 1]] === 1;
    // pedra nao anda para tras
    b = vazio(); b[ix(4, 3)] = 1; mv = K.legal(b, 1); o.soFrente = mv.length === 2 && mv.every(m => (m.path[1] >> 3) === 3);
    // sem pecas = sem jogadas
    o.semJogadas = K.legal(vazio(), 1).length === 0;
    return o;
  });
  ok(R.pecas[0] === 8 && R.pecas[1] === 8 && R.escuras, 'tabuleiro 8x8 com 8 pecas de cada lado nas casas escuras');
  ok(R.movIni === 7, 'jogadas iniciais: 7 (as 4 pedras da frente andam)');
  ok(R.obrig, 'captura e obrigatoria (nenhuma jogada comum e oferecida)');
  ok(R.tras, 'a pedra captura para tras');
  ok(R.maioria, 'lei da maioria: so vale a sequencia que pega mais pecas');
  ok(R.damaAnda && R.damaCaptura, 'dama anda varias casas e captura a distancia, pousando em qualquer casa livre depois');
  ok(R.semRepetir, 'a mesma peca nao e capturada duas vezes');
  ok(R.promove, 'pedra que termina na ultima fileira vira dama');
  ok(R.passaSemPromover, 'pedra que passa pela ultima fileira e continua capturando segue como pedra');
  ok(R.soFrente, 'pedra comum so anda para frente');
  ok(R.semJogadas, 'sem pecas, sem jogadas');

  // ---------- CPU ----------
  const C = await A.evaluate(() => {
    const o = {}, K = window.chk, ix = K.ix;
    const vazio = () => new Array(64).fill(0);
    // a CPU (pretas) tem uma captura obrigatoria: faz
    let b = vazio(); b[ix(3, 2)] = -1; b[ix(4, 3)] = 1; b[ix(7, 6)] = 1;
    let m = K.cpuPick(b, -1); o.captura = m && m.caps.length === 1;
    // nao entrega peca: pedra preta (2,3) pode ir para (3,2) ou (3,4); (3,4) e capturada pela branca em (4,5), (3,2) nao
    b = vazio(); b[ix(2, 3)] = -1; b[ix(4, 5)] = 1; b[ix(0, 1)] = -1; b[ix(7, 0)] = 1;
    let livres = 0, tot = 40;
    for (let i = 0; i < tot; i++) { const mv = K.cpuPick(b, -1), nb = K.apply(b, mv); const resp = K.legal(nb, 1); if (!resp.some(r => r.caps.length)) livres++; }
    o.naoEntrega = livres >= tot - 1;
    // partida inteira CPU x CPU termina em tempo razoavel sem erros (ate 160 lances)
    let t = 1, bb = K.start(), n = 0, ctr = 0;
    while (n < 160) { const mv = K.cpuPick(bb, t); if (!mv) break; const man = Math.abs(bb[mv.path[0]]) === 1; bb = K.apply(bb, mv); ctr = (mv.caps.length || man) ? 0 : ctr + 1; t = -t; n++; if (ctr >= 20) break; }
    o.partida = n > 8;
    return o;
  });
  ok(C.captura, 'CPU captura quando pode');
  ok(C.naoEntrega, 'CPU nao entrega peca de graca quando tem opcao segura');
  ok(C.partida, 'CPU contra CPU joga uma partida inteira sem travar');

  // ---------- tela: fliperama e solo ----------
  const abreChk = pg => pg.evaluate(() => { miniApi.menu(); document.getElementById('ma3').click(); });
  const clica = (pg, sel) => pg.evaluate(s => document.querySelector(s).click(), sel);
  await A.evaluate(() => miniApi.menu());
  ok(await A.evaluate(() => !!document.getElementById('ma3') && document.getElementById('ma3').textContent === 'CHECKERS'), 'fliperama mostra CHECKERS');
  await abreChk(A); await clica(A, '#km1');
  const T = await A.evaluate(async () => {
    const o = {}, K = window.chk, S = K.state(); o.modo = S.mode; o.vez = S.turn === 1 && S.my === 1;
    const cv = document.getElementById('kc'), r = cv.getBoundingClientRect();
    const toque = i => { const x = (i & 7), y = (i >> 3); cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + (x + .5) * r.width / 8, clientY: r.top + (y + .5) * r.height / 8, bubbles: true })); };
    const m = K.legal(S.b, 1)[0];
    toque(m.path[0]); o.selecionou = K.state().sel[0] === m.path[0];
    toque(m.path[1]); o.jogou = K.state().n === 1 && K.state().turn === -1;
    for (let i = 0; i < 80 && K.state().turn === -1; i++) K.step(.05);
    o.cpuRespondeu = K.state().n === 2 && K.state().turn === 1;
    // toque em casa vazia sem selecao nao faz nada; trocar de peca troca a selecao
    const ms = K.legal(K.state().b, 1); toque(ms[0].path[0]); const outra = ms.find(q => q.path[0] !== ms[0].path[0]); if (outra) { toque(outra.path[0]); o.troca = K.state().sel[0] === outra.path[0]; } else o.troca = true;
    // fim: sem pecas pretas = vitoria
    const s = K.state(); s.b = new Array(64).fill(0); s.b[K.ix(5, 2)] = 1; s.b[K.ix(0, 1)] = -1; s.turn = 1; s.legal = K.legal(s.b, 1); s.sel = [];
    toque(K.ix(5, 2)); toque(K.ix(4, 1)); for (let i = 0; i < 80; i++) K.step(.05);
    o.xpOuFim = !!K.state().over;
    return o;
  });
  ok(T.modo === 'solo' && T.vez, 'solo: jogador de brancas comeca');
  ok(T.selecionou && T.jogou, 'toque seleciona a peca e toque na casa joga');
  ok(T.cpuRespondeu, 'a CPU responde sozinha');
  ok(T.troca, 'tocar em outra peca da vez troca a selecao');
  ok(await A.evaluate(() => !!document.getElementById('kc')), 'tabuleiro desenhado');
  await A.evaluate(() => miniApi.close());
  ok(await A.evaluate(() => window.chk.state() === null), 'fechar o fliperama encerra o Checkers');

  // ---------- rede ----------
  await A.exposeFunction('toB', (k, d) => B.evaluate(([k, d]) => handleEvt(k, d), [k, d]).catch(() => {}));
  await B.exposeFunction('toA', (k, d) => A.evaluate(([k, d]) => handleEvt(k, d), [k, d]).catch(() => {}));
  await A.evaluate(() => { window.sendEvt = (k, d) => toB(k, d); remotePlayers.guest = { id: 'guest', name: 'Beto', alive: true, x: 0, y: 0 }; });
  await B.evaluate(() => { window.sendEvt = (k, d) => toA(k, d); remotePlayers.host = { id: 'host', name: 'Ana', alive: true, x: 0, y: 0 }; });
  await abreChk(A); await clica(A, '#km2'); await A.waitForTimeout(500);
  ok(await A.evaluate(() => chk.state().mode === 'wait'), 'MULTIPLAYER: A espera jogando contra a CPU');
  await abreChk(B); await B.waitForTimeout(300);
  ok(await B.evaluate(() => Object.keys(chk.wait()).includes('host') && chk.waiters().length === 1), 'B ve que A espera no mesmo predio');
  ok(await B.evaluate(() => { const q = P.inside; P.inside = blds[1]; const n = chk.waiters().length; P.inside = q; return n === 0; }), 'em outro predio ninguem ve a espera');
  await clica(B, '[data-c="host"]'); await B.waitForTimeout(1200);
  const m0 = await Promise.all([A, B].map(p => p.evaluate(() => { const s = chk.state(); return { mode: s.mode, matched: s.matched, my: s.my }; })));
  ok(m0[0].mode === 'host' && m0[0].my === 1 && m0[1].mode === 'guest' && m0[1].my === -1 && m0[0].matched && m0[1].matched, 'desafio aceito: A de brancas (comeca) e B de pretas');
  // A joga; B recebe
  const j1 = await A.evaluate(() => { const m = chk.legal(chk.state().b, 1)[0]; chk.tap(m.path[0]); chk.tap(m.path[1]); return m.path; });
  await A.waitForTimeout(400);
  const nB = await B.evaluate(() => ({ n: chk.state().n, turn: chk.state().turn, v: chk.state().b[chk.ix(0, 0) + 0] }));
  ok(nB.n === 1 && nB.turn === -1, 'a jogada de A chega em B e passa a vez');
  ok(await Promise.all([A, B].map(p => p.evaluate(() => chk.state().b.join()))).then(r => r[0] === r[1]), 'os dois tabuleiros ficam iguais');
  // B tenta jogar uma jogada ilegal por rede falsa: ignorada
  await A.evaluate(() => chkNet({ f: 'guest', t: 'm', to: 'host', n: chk.state().n, p: [0, 63] })); await A.waitForTimeout(100);
  ok(await A.evaluate(() => chk.state().n === 1), 'jogada ilegal recebida pela rede e ignorada');
  // B joga; A recebe (B toca no tabuleiro virado)
  const j2 = await B.evaluate(() => { const m = chk.legal(chk.state().b, -1)[0]; chk.tap(m.path[0]); chk.tap(m.path[1]); return m.path; });
  await B.waitForTimeout(400);
  ok(await A.evaluate(() => chk.state().n === 2 && chk.state().turn === 1), 'a jogada de B chega em A');
  // fim: A captura a ultima peca de B
  await Promise.all([A, B].map(p => p.evaluate(() => { const s = chk.state(); s.b = new Array(64).fill(0); s.b[chk.ix(5, 2)] = 1; s.b[chk.ix(4, 3)] = -1; s.turn = 1; s.legal = chk.legal(s.b, 1); s.sel = []; })));
  await A.evaluate(() => { chk.tap(chk.ix(5, 2)); chk.tap(chk.ix(3, 4)); });
  await A.waitForTimeout(500);
  const f = await Promise.all([A, B].map(p => p.evaluate(() => ({ over: chk.state().over, win: chk.state().win, my: chk.state().my }))));
  ok(f[0].over && f[1].over && f[0].win === 1 && f[1].win === 1, 'fim: os dois veem as brancas vencerem');
  await B.evaluate(() => miniApi.close()); await A.evaluate(() => miniApi.close());
  // saida do oponente
  await abreChk(A); await clica(A, '#km2'); await A.waitForTimeout(400);
  await abreChk(B); await B.waitForTimeout(300); await clica(B, '[data-c="host"]'); await B.waitForTimeout(800);
  ok(await A.evaluate(() => chk.state().mode === 'host'), 'segunda partida comeca');
  await B.evaluate(() => miniApi.close()); await A.waitForTimeout(500);
  ok(await A.evaluate(() => chk.state().mode === 'wait'), 'B saiu: A volta a esperar');
  await A.evaluate(() => miniApi.close());
  ok(A.errs.length === 0 && B.errs.length === 0, 'sem erros de pagina (' + A.errs.concat(B.errs).join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
