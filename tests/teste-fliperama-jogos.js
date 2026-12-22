/* Jogos novos do fliperama: BREAKOUT, TETRIS, SPACE INVADERS e CORRIDA INFINITA (menu, regras, fim de jogo e saida).
   Uso: node tests/teste-fliperama-jogos.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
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
  await pg.evaluate(() => { zombies.length = 0; miniApi.menuFor('arc'); });
  ok(await pg.evaluate(() => [...document.querySelectorAll('#mini .pm button')].map(x => x.textContent).join('|') === 'SNAKE|PONG|CHECKERS|BREAKOUT|TETRIS|SPACE INVADERS|CORRIDA INFINITA|TRAVESSIA'), 'menu do fliperama lista os 4 jogos novos');
  const abre = i => pg.evaluate(i => { miniApi.menuFor('arc'); document.querySelector('#mini .pm button[data-g="' + i + '"]').click(); }, i);

  // ---------- BREAKOUT ----------
  await abre(0);
  const B = await pg.evaluate(() => {
    const o = {}, K = window.breakout, s = K.state();
    o.tela = !!document.getElementById('bkc') && s.bricks.length > 30 && s.lives === 3 && s.stuck;
    K.launch(); o.lancou = !s.stuck && s.vy < 0;
    // tijolo: bola logo abaixo de um tijolo subindo
    const k = s.bricks[0], n = s.bricks.length; s.bx = k.x + 10; s.by = k.y + 13; s.vx = 0; s.vy = -120; K.step(.05);
    o.quebrou = s.bricks.length < n && s.vy > 0 && s.score > 0;
    // raquete rebate para cima
    s.bx = s.px + 18; s.by = K.PY - 6; s.vx = 0; s.vy = 100; K.step(.03); o.raquete = s.vy < 0;
    // cai: perde vida e volta a esperar
    s.bx = 5; s.by = 175; s.vx = 0; s.vy = 150; for (let i = 0; i < 30; i++) K.step(.05); o.vida = s.lives === 2 && s.stuck;
    // fase limpa: proxima fase e experiencia
    s.bricks.length = 1; const q = s.bricks[0]; s.stuck = false; s.bx = q.x + 10; s.by = q.y + 13; s.vx = 0; s.vy = -120; K.step(.05); o.fase = s.level === 2 && s.bricks.length > 30 && s.xp;
    // fim
    s.lives = 1; s.stuck = false; s.bx = 5; s.by = 175; s.vx = 0; s.vy = 150; for (let i = 0; i < 30; i++) K.step(.05); o.fim = s.over;
    return o;
  });
  ok(B.tela && B.lancou, 'breakout: tela, tijolos, 3 vidas e lancamento');
  ok(B.quebrou && B.raquete, 'breakout: bola quebra tijolo e rebate na raquete');
  ok(B.vida && B.fase && B.fim, 'breakout: perde vida, passa de fase (com experiencia) e termina');

  // ---------- TETRIS ----------
  await abre(1);
  const T = await pg.evaluate(() => {
    const o = {}, K = window.tetris, s = K.state();
    o.tela = !!document.getElementById('ttc') && s.board.length === 20 && s.board[0].length === 10 && !!s.cur;
    const x0 = s.cur.x; K.move(-1); o.move = s.cur.x === x0 - 1;
    const m = K.rotate([[1, 0], [1, 1]]); o.rot = JSON.stringify(m) === '[[1,1],[1,0]]';
    // colisao com parede e chao
    o.parede = K.collide(s.board, [[1]], -1, 0) && K.collide(s.board, [[1]], 10, 0) && K.collide(s.board, [[1]], 0, 20) && !K.collide(s.board, [[1]], 0, 0);
    // limpar linha
    const bd = s.board.map(r => r.slice()); bd[19] = new Array(10).fill('I'); bd[18] = [...new Array(9).fill('I'), 0];
    const r = K.clearLines(bd); o.linha = r.n === 1 && r.board[19].filter(v => v).length === 9 && r.board[0].every(v => !v);
    // derrubar trava a peca e nasce outra
    const t0 = s.cur.t; K.hard(); o.hard = s.board[19].some(v => v) && !!s.cur;
    // gravidade
    const y0 = s.cur.y; K.step(1); o.cai = s.cur.y > y0;
    // 10 linhas = experiencia; encher o campo = fim
    s.lines = 9; s.board[19] = [...new Array(9).fill('I'), 0]; s.board[18] = new Array(10).fill(0);
    s.cur = { t: 'I', m: [[1, 0, 0, 0], [1, 0, 0, 0], [1, 0, 0, 0], [1, 0, 0, 0]], x: 9, y: 16 }; s.cur.m = [[1], [1], [1], [1]]; s.cur.x = 9; s.cur.y = 16;
    K.hard(); o.xp = s.xp && s.lines >= 10;
    K.fresh(); const s2 = K.state(); for (let r2 = 2; r2 < 20; r2++) s2.board[r2] = [...new Array(9).fill('I'), 0]; s2.cur = { t: 'O', m: [[1, 1], [1, 1]], x: 3, y: 0 }; K.hard(); o.fim = s2.over;
    return o;
  });
  ok(T.tela && T.move && T.rot && T.parede, 'tetris: campo 10 x 20, mover, girar e colisoes');
  ok(T.linha && T.hard && T.cai, 'tetris: linha completa some, derrubar trava a peca e a gravidade funciona');
  ok(T.xp && T.fim, 'tetris: 10 linhas dao experiencia e campo cheio termina');

  // ---------- SPACE INVADERS ----------
  await abre(2);
  const I = await pg.evaluate(() => {
    const o = {}, K = window.invaders, s = K.state();
    o.tela = !!document.getElementById('ivc') && K.alive(s).length === 32 && s.lives === 3 && s.bunk.length > 30;
    const a = s.al[0]; K.fire(); s.bullet.x = a.x + 4; s.bullet.y = a.y + 8; K.step(.01);
    o.acerta = !a.alive && s.score > 0 && s.bullet === null;
    const x0 = Math.min(...K.alive(s).map(q => q.x)); K.step(1); o.marcha = Math.min(...K.alive(s).map(q => q.x)) !== x0 || K.alive(s)[0].y > 22;
    // tiro inimigo acerta a nave
    s.hit = 0; s.shots = [{ x: s.px, y: K.PY }]; K.step(.01); o.vida = s.lives === 2;
    // onda limpa: experiencia e onda 2
    s.al.forEach(q => q.alive = false); K.step(.02); o.onda = s.wave === 2 && K.alive(s).length === 32 && s.xp;
    // zumbis chegam: fim
    s.al.forEach(q => q.y = K.PY); K.step(1); o.fim = s.over;
    return o;
  });
  ok(I.tela && I.acerta && I.marcha, 'invaders: 32 zumbis, abrigos, tiro acerta e a formacao marcha');
  ok(I.vida && I.onda && I.fim, 'invaders: tiro inimigo tira vida, onda limpa da experiencia e zumbis chegando termina');

  // ---------- CORRIDA INFINITA ----------
  await abre(3);
  const C = await pg.evaluate(() => {
    const o = {}, K = window.corrida, s = K.state();
    o.tela = !!document.getElementById('crc') && !s.over;
    K.jump(); o.pulou = s.air && s.vy < 0; for (let i = 0; i < 40; i++) K.step(.02); o.pousou = !s.air && s.y === 0;
    const d0 = s.dist; K.step(.5); o.anda = s.dist > d0;
    // nao pula duas vezes no ar
    K.jump(); const vy = s.vy; K.step(.05); K.jump(); o.semDuplo = s.vy > vy - 1;
    for (let i = 0; i < 40; i++) K.step(.02);
    // bater numa caixa termina
    s.obs = [{ ...K.TYPES[0], x: K.PX + 2, off: 0 }]; K.step(.016); o.bate = s.over;
    K.fresh(); const s2 = K.state(); s2.obs = [{ ...K.TYPES[0], x: K.PX + 2, off: 0 }]; s2.y = -30; s2.air = true; s2.vy = 0; K.step(.001); o.passaPorCima = !s2.over;
    s2.dist = 3000; s2.obs = []; K.step(.016); o.xp = s2.xp;
    return o;
  });
  ok(C.tela && C.pulou && C.pousou && C.anda && C.semDuplo, 'corrida: pula, volta ao chao, anda e nao pula no ar');
  ok(C.bate && C.passaPorCima && C.xp, 'corrida: bater termina, pular por cima passa e 300 m dao experiencia');

  // ---------- voltar e sair ----------
  ok(await pg.evaluate(() => { document.getElementById('mback').click(); return document.querySelectorAll('#mini .pm button').length === 8 && !corrida.state(); }), 'VOLTAR leva ao menu e para o jogo');
  await pg.evaluate(() => { document.querySelector('#mini .pm button[data-g="1"]').click(); });
  await pg.evaluate(() => miniApi.close());
  ok(await pg.evaluate(() => !tetris.state() && !breakout.state() && !invaders.state() && !corrida.state() && getComputedStyle(document.getElementById('mini')).display === 'none'), 'SAIR fecha tudo e para os jogos');
  ok(errs.length === 0, 'sem erros de pagina (' + errs.join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
