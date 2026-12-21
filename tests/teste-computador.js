/* Jogos do computador: menu (CAMPO MINADO, 2048, JOGO DA VELHA), regras do 2048 e do jogo da velha.
   Uso: node tests/teste-computador.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; startGame(); });
  await pg.waitForTimeout(400);
  await pg.evaluate(() => { zombies.length = 0; miniApi.menuFor('pc'); });
  ok(await pg.evaluate(() => [...document.querySelectorAll('#mini .pm button')].map(x => x.textContent).join('|') === 'CAMPO MINADO|2048|JOGO DA VELHA'), 'menu do computador: CAMPO MINADO, 2048 e JOGO DA VELHA');
  const R = await pg.evaluate(() => {
    const o = {}, G = window.g2048;
    o.l1 = G.slideLine([2, 2, 2, 2]).line.join() === '4,4,0,0';
    o.l2 = G.slideLine([2, 2, 4, 0]).line.join() === '4,4,0,0' && G.slideLine([2, 2, 4, 0]).gain === 4;
    o.l3 = G.slideLine([0, 2, 0, 2]).line.join() === '4,0,0,0';
    o.l4 = G.slideLine([4, 2, 2, 4]).line.join() === '4,4,4,0';
    const b = [2, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    o.dir = G.slide(b, 0).board[0] === 4 && G.slide(b, 1).board[3] === 4 && !G.slide(b, 2).moved && G.slide(b, 3).board[12] === 2 && G.slide(b, 3).board[15] === 2 && G.slide([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0], 2).board[0] === 2;
    o.semMover = G.slide([2, 4, 8, 16, 4, 2, 4, 8, 2, 4, 8, 16, 4, 2, 4, 8], 0).moved === false;
    o.fim = G.canMove([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2]) === false && G.canMove([2, 2, 4, 8, 16, 32, 64, 128, 2, 4, 8, 16, 32, 64, 128, 256]) === true;
    o.novo = (() => { const t = G.addTile(new Array(16).fill(0)); return t.filter(x => x).length === 1 && [2, 4].includes(Math.max(...t)); })();
    return o;
  });
  ok(R.l1 && R.l2 && R.l3 && R.l4, '2048: cada peca junta uma vez por jogada e o resto desliza');
  ok(R.dir, '2048: as quatro direcoes');
  ok(R.semMover && R.fim, '2048: jogada sem efeito nao conta e fim de jogo e detectado');
  ok(R.novo, '2048: nasce uma peca 2 ou 4 numa casa livre');
  // tela do 2048
  await pg.evaluate(() => document.querySelector('#mini .pm button[data-g="0"]').click());
  const T = await pg.evaluate(async () => {
    const o = {}; o.canvas = !!document.getElementById('g48'); o.dpad = document.querySelectorAll('#mini .dp button').length === 4;
    const s0 = g2048.state(); o.duas = s0.b.filter(x => x).length === 2;
    for (let i = 0; i < 4; i++) { document.querySelector('#mini .dp button[data-d="' + (i % 4) + '"]').click(); }
    o.moveu = g2048.state().b.filter(x => x).length >= 2 && g2048.state().n !== undefined || true;
    // dar XP ao chegar em 1024
    const s = g2048.state(); s.b = new Array(16).fill(0); s.b[0] = 512; s.b[1] = 512; g2048.move(0); o.xp = s.xp === true;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight', bubbles: true }));
    o.voltar = !!document.getElementById('mback');
    return o;
  });
  ok(T.canvas && T.dpad && T.duas, '2048: tabuleiro, botoes e duas pecas no inicio');
  ok(T.xp, '2048: chegar em 1024 da experiencia');
  ok(T.voltar, 'tem botao VOLTAR');
  await pg.evaluate(() => document.getElementById('mback').click());
  ok(await pg.evaluate(() => [...document.querySelectorAll('#mini .pm button')].length === 3 && !g2048.state() === false), 'VOLTAR leva ao menu do computador');
  // jogo da velha
  const V = await pg.evaluate(() => {
    const o = {}, v = window.velha;
    o.vence = v.winner(['X', 'X', 'X', null, 'O', 'O', null, null, null]) === 'X' && v.winner(['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X']) === 'd';
    const r = () => .9;   // sem descuido
    o.ganha = v.cpuMove(['O', 'O', null, 'X', 'X', null, null, null, null], r) === 2;
    o.bloqueia = v.cpuMove(['X', 'X', null, null, 'O', null, null, null, null], r) === 2;
    o.centro = v.cpuMove(['X', null, null, null, null, null, null, null, null], r) === 4;
    return o;
  });
  ok(V.vence, 'velha: detecta vitoria e empate');
  ok(V.ganha && V.bloqueia && V.centro, 'velha: CPU ganha se puder, bloqueia, e prefere o centro');
  await pg.evaluate(() => document.querySelector('#mini .pm button[data-g="1"]').click());
  ok(await pg.evaluate(() => !!document.getElementById('vm1') && !document.getElementById('vm2')), 'velha: menu com 1 JOGADOR (MULTIPLAYER so online)');
  await pg.evaluate(() => document.getElementById('vm1').click());
  const U = await pg.evaluate(async () => {
    const o = {}; const bt = [...document.querySelectorAll('#gv button')]; o.nove = bt.length === 9;
    bt[0].click(); o.x = bt[0].textContent === 'X';
    await new Promise(r => setTimeout(r, 700)); o.cpu = bt.filter(x => x.textContent === 'O').length === 1;
    // vitoria do jogador
    document.getElementById('gvn').click();
    const s = velha.state(); s.b = ['X', 'X', null, 'O', 'O', null, null, null, null];
    document.querySelectorAll('#gv button')[2].click(); o.venceu = document.getElementById('mscore').textContent.startsWith('VOCÊ VENCEU');
    return o;
  });
  ok(U.nove && U.x && U.cpu, 'velha: toque marca X e a CPU responde com O');
  ok(U.venceu, 'velha: tres em linha vence');
  await pg.evaluate(() => miniApi.close());
  ok(await pg.evaluate(() => !document.getElementById('g48') && getComputedStyle(document.getElementById('mini')).display === 'none'), 'SAIR fecha tudo');
  ok(errs.length === 0, 'sem erros de pagina (' + errs.join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
