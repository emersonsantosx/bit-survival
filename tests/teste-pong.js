/* Pong do fliperama: partida solo contra a CPU (ate 7), menu do fliperama, e partida em rede entre duas janelas
   (espera, DESAFIAR, estado da bola, raquete do convidado, fim de jogo e saida do oponente).
   Uso: node tests/teste-pong.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
const abre = async (b, id) => {
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); pg.errs = [];
  pg.on('pageerror', e => pg.errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; startGame(); });
  await pg.waitForTimeout(500);
  await pg.evaluate(i => { zombies.length = 0; P.inside = blds[0]; P.x = blds[0].x + 30; P.y = blds[0].y + 30; window.myNetId = () => i; for (const k of ['active', 'connected', 'gameStarted']) Object.defineProperty(MP, k, { get: () => true, set() {}, configurable: true }); MP.playerName = i === 'host' ? 'Ana' : 'Beto'; }, id);
  return pg;
};
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const A = await abre(b, 'host'), B = await abre(b, 'guest');
  // ponte de rede: o que uma janela manda chega na outra
  await A.exposeFunction('toB', (k, d) => B.evaluate(([k, d]) => handleEvt(k, d), [k, d]).catch(() => {}));
  await B.exposeFunction('toA', (k, d) => A.evaluate(([k, d]) => handleEvt(k, d), [k, d]).catch(() => {}));
  await A.evaluate(() => { window.sendEvt = (k, d) => toB(k, d); remotePlayers.guest = { id: 'guest', name: 'Beto', alive: true, x: 0, y: 0 }; });
  await B.evaluate(() => { window.sendEvt = (k, d) => toA(k, d); remotePlayers.host = { id: 'host', name: 'Ana', alive: true, x: 0, y: 0 }; });
  const abrePong = pg => pg.evaluate(() => { miniApi.menu(); document.getElementById('ma2').click(); });
  const clica = (pg, sel) => pg.evaluate(s => document.querySelector(s).click(), sel);

  // ---------- menu do fliperama e solo ----------
  await A.evaluate(() => miniApi.menu());
  ok(await A.evaluate(() => !!document.getElementById('ma1') && !!document.getElementById('ma2')), 'fliperama mostra COBRINHA e PONG');
  await abrePong(A);
  ok(await A.evaluate(() => !!document.getElementById('pm1') && !!document.getElementById('pm2')), 'menu do Pong: 1 jogador e MULTIPLAYER (so online)');
  await clica(A, '#pm1');
  const s1 = await A.evaluate(async () => {
    const o = {}; const st = pongState(); o.modo = st.mode;
    for (let i = 0; i < 90; i++) pongStep(.02);
    o.bolaMexeu = pongState().vx !== 0 || pongState().pause > 0;
    const s = pongState(); s.ls = 6; s.pause = 0; s.bx = 400; s.vx = 100; pongStep(.016);
    o.fim = s.over && s.win === 'l'; return o;
  });
  ok(s1.modo === 'solo' && s1.bolaMexeu, 'solo: a partida roda contra a CPU');
  ok(s1.fim, 'solo: 7 pontos encerram a partida e o jogador vence');
  ok(await A.evaluate(() => { const c = document.getElementById('pc'); return !!c; }), 'campo desenhado');
  await A.evaluate(() => miniApi.close());

  // ---------- rede ----------
  await abrePong(A); await clica(A, '#pm2');
  await A.waitForTimeout(500);
  ok(await A.evaluate(() => pongState().mode === 'wait'), 'MULTIPLAYER: A espera oponente jogando contra a CPU');
  await abrePong(B);
  await B.waitForTimeout(300);
  ok(await B.evaluate(() => Object.keys(pongWait()).includes('host') && pongWaiters().length === 1), 'B ve que A espera no mesmo predio');
  ok(await B.evaluate(() => !!document.querySelector('[data-c="host"]')), 'B ve o botao DESAFIAR ANA');
  ok(await B.evaluate(() => { const q = P.inside; P.inside = blds[1]; const n = pongWaiters().length; P.inside = q; return n === 0; }), 'em outro predio ninguem ve a espera');
  await clica(B, '[data-c="host"]');
  await B.waitForTimeout(1500);
  const m = await Promise.all([A.evaluate(() => { const s = pongState(); return { mode: s.mode, matched: s.matched }; }), B.evaluate(() => { const s = pongState(); return { mode: s.mode, matched: s.matched }; })]);
  ok(m[0].mode === 'host' && m[0].matched && m[1].mode === 'guest' && m[1].matched, 'desafio aceito: A anfitriao e B convidado');
  const antes = await B.evaluate(() => ({ bx: pongState().bx, by: pongState().by, ly: pongState().ly }));
  await B.waitForTimeout(1500);
  const depois = await B.evaluate(() => ({ bx: pongState().bx, by: pongState().by, vx: pongState().vx }));
  ok(Math.abs(depois.bx - antes.bx) > 3 || Math.abs(depois.by - antes.by) > 3, 'B recebe a bola em movimento (estado de A)');
  const ry0 = await A.evaluate(() => pongState().ry);
  await B.evaluate(() => { pongState().up = true; }); await B.waitForTimeout(600); await B.evaluate(() => { pongState().up = false; });
  const ry1 = await A.evaluate(() => pongState().ry);
  ok(ry1 < ry0 - 20, 'a raquete de B chega em A');
  // fim: A faz o ultimo ponto
  await A.evaluate(() => { const s = pongState(); s.ls = 6; s.pause = 0; s.bx = 400; s.vx = 100; });
  await A.waitForTimeout(600);
  const f = await Promise.all([A.evaluate(() => pongState().over && pongState().win), B.evaluate(() => pongState().over && pongState().win)]);
  ok(f[0] === 'l' && f[1] === 'l', 'fim 7 x 0..: os dois veem o mesmo vencedor');
  await B.evaluate(() => miniApi.close());
  await A.evaluate(() => miniApi.close());
  // saida do oponente
  await abrePong(A); await clica(A, '#pm2'); await A.waitForTimeout(400);
  await abrePong(B); await B.waitForTimeout(300); await clica(B, '[data-c="host"]'); await B.waitForTimeout(800);
  ok(await A.evaluate(() => pongState().mode === 'host'), 'segunda partida comeca');
  await B.evaluate(() => miniApi.close()); await A.waitForTimeout(500);
  ok(await A.evaluate(() => pongState().mode === 'wait'), 'B saiu: A volta a esperar');
  await A.evaluate(() => miniApi.close());
  ok(await A.evaluate(() => pongState() === null), 'fechar o fliperama encerra o Pong');
  ok(A.errs.length === 0 && B.errs.length === 0, 'sem erros de pagina (' + A.errs.concat(B.errs).join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
