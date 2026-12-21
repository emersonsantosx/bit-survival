/* Jogo da velha em rede (computador): espera, DESAFIAR, jogadas nos dois sentidos, jogada ilegal, nova rodada alternando quem comeca, saida.
   Uso: node tests/teste-velha-rede.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
  await A.exposeFunction('toB', (k, d) => B.evaluate(([k, d]) => handleEvt(k, d), [k, d]).catch(() => {}));
  await B.exposeFunction('toA', (k, d) => A.evaluate(([k, d]) => handleEvt(k, d), [k, d]).catch(() => {}));
  await A.evaluate(() => { window.sendEvt = (k, d) => toB(k, d); remotePlayers.guest = { id: 'guest', name: 'Beto', alive: true, x: 0, y: 0 }; });
  await B.evaluate(() => { window.sendEvt = (k, d) => toA(k, d); remotePlayers.host = { id: 'host', name: 'Ana', alive: true, x: 0, y: 0 }; });
  const abreV = pg => pg.evaluate(() => { miniApi.menuFor('pc'); document.querySelector('#mini .pm button[data-g="1"]').click(); });
  const clica = (pg, sel) => pg.evaluate(s => document.querySelector(s).click(), sel);
  const toca = (pg, i) => pg.evaluate(i => document.querySelectorAll('#gv button')[i].click(), i);

  await abreV(A); ok(await A.evaluate(() => !!document.getElementById('vm2')), 'menu mostra MULTIPLAYER quando esta online');
  await clica(A, '#vm2'); await A.waitForTimeout(600);
  ok(await A.evaluate(() => velha.state().mode === 'wait'), 'A espera jogando contra a CPU');
  await abreV(B); await B.waitForTimeout(400);
  ok(await B.evaluate(() => Object.keys(velha.wait()).includes('host') && velha.waiters().length === 1 && !!document.querySelector('[data-c="host"]')), 'B ve A esperando no mesmo predio');
  ok(await B.evaluate(() => { const q = P.inside; P.inside = blds[1]; const n = velha.waiters().length; P.inside = q; return n === 0; }), 'em outro predio ninguem ve a espera');
  await clica(B, '[data-c="host"]'); await B.waitForTimeout(1200);
  const m = await Promise.all([A, B].map(p => p.evaluate(() => { const s = velha.state(); return { mode: s.mode, my: s.my, matched: s.matched }; })));
  ok(m[0].mode === 'host' && m[0].my === 'X' && m[1].mode === 'guest' && m[1].my === 'O' && m[0].matched && m[1].matched, 'desafio aceito: A joga de X e B de O');
  // B tenta jogar fora da vez: nada acontece
  await toca(B, 0); await B.waitForTimeout(150);
  ok(await B.evaluate(() => velha.state().b.every(v => !v)), 'fora da vez o toque nao joga');
  await toca(A, 4); await A.waitForTimeout(400);
  ok(await B.evaluate(() => velha.state().b[4] === 'X' && velha.state().turn === 'O'), 'a jogada de A chega em B e passa a vez');
  // jogada ilegal pela rede (casa ocupada / fora de ordem) e ignorada
  await A.evaluate(() => velhaNet({ f: 'guest', t: 'm', to: 'host', n: velha.state().n, c: 4 })); await A.waitForTimeout(100);
  ok(await A.evaluate(() => velha.state().n === 1 && velha.state().b.filter(Boolean).length === 1), 'jogada ilegal recebida pela rede e ignorada');
  await toca(B, 0); await B.waitForTimeout(400);
  ok(await A.evaluate(() => velha.state().b[0] === 'O' && velha.state().turn === 'X'), 'a jogada de B chega em A');
  await toca(A, 1); await A.waitForTimeout(250); await toca(B, 3); await B.waitForTimeout(250); await toca(A, 7); await A.waitForTimeout(400);   // X: 4,1,7 = coluna do meio
  const f = await Promise.all([A, B].map(p => p.evaluate(() => ({ over: velha.state().over, txt: document.getElementById('mscore').textContent }))));
  ok(f[0].over && f[1].over && /VOCÊ VENCEU/.test(f[0].txt) && /VENCEU/.test(f[1].txt) && !/VOCÊ VENCEU/.test(f[1].txt), 'fim: A ve VOCE VENCEU e B ve a vitoria do oponente');
  // nova rodada: B comeca
  await clica(A, '#gvn'); await A.waitForTimeout(400);
  const r = await Promise.all([A, B].map(p => p.evaluate(() => ({ turn: velha.state().turn, vazio: velha.state().b.every(v => !v), over: velha.state().over }))));
  ok(r[0].vazio && r[1].vazio && !r[0].over && !r[1].over && r[0].turn === 'O' && r[1].turn === 'O', 'NOVA recomeca nos dois e quem comeca se alterna');
  await toca(B, 8); await B.waitForTimeout(400);
  ok(await A.evaluate(() => velha.state().b[8] === 'O'), 'B comeca a segunda rodada');
  // saida
  await B.evaluate(() => miniApi.close()); await A.waitForTimeout(500);
  ok(await A.evaluate(() => velha.state() && velha.state().mode === 'wait'), 'B saiu: A volta a esperar');
  await A.evaluate(() => miniApi.close());
  ok(await A.evaluate(() => velha.state() === null), 'fechar o computador encerra a partida');
  ok(A.errs.length === 0 && B.errs.length === 0, 'sem erros de pagina (' + A.errs.concat(B.errs).join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
