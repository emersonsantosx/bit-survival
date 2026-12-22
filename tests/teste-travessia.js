/* TRAVESSIA do fliperama: menu, movimento, batida, tempo, chegada, fim de jogo, saida e se todas as fases tem caminho.
   Uso: node tests/teste-travessia.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; startGame(); });
  await pg.waitForTimeout(400);
  const tela = await pg.evaluate(() => {
    zombies.length = 0; miniApi.menuFor('arc');
    const bt = [...document.querySelectorAll('#mini .pm button')].find(x => x.textContent === 'TRAVESSIA');
    if (!bt) return null; bt.click();
    const r = document.querySelector('#mini .mbox').getBoundingClientRect();
    return { cv: !!document.getElementById('trc'), botoes: document.querySelectorAll('#mini .dp button').length, cabe: r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth };
  });
  ok(tela && tela.cv && tela.botoes === 4, 'fliperama tem TRAVESSIA, com quadro e 4 botoes');
  ok(tela && tela.cabe, 'a janela cabe na tela do celular deitado');
  const R = await pg.evaluate(() => {
    const o = {}, K = window.travessia;
    const limpa = () => { const s = K.fresh(); for (const k in s.lanes) s.lanes[k].cars = []; s.food = null; return s; };
    const passo = n => { for (let i = 0; i < n; i++) K.step(.03); };
    let s = limpa(); K.move(0, -1); passo(6); o.anda = s.row === K.ROWS - 2 && s.score === 10;
    K.move(0, 1); passo(6); K.move(0, -1); passo(6); o.semRepetir = s.score === 10;
    s.x = 0; K.move(-1, 0); o.borda = s.x === 0;
    // batida
    s = limpa(); s.lanes[11] = { v: 0, cars: [{ t: 'carro', len: 24, at: s.x * K.C + 45, col: '#fff' }] }; K.move(0, -1); passo(6); o.bate = s.lives === 2 && s.msg === 'BATEU';
    passo(40); o.volta = s.row === K.ROWS - 1 && s.dead <= 0;
    // tempo
    s = limpa(); K.move(1, 0); s.time = .05; passo(5); o.tempo = s.lives === 2 && s.msg === 'TEMPO';
    // comida e chegada, experiencia na terceira
    s = limpa(); s.food = { x: s.x, row: K.ROWS - 2 }; K.move(0, -1); passo(6); o.comida = !s.food && s.score === 60;
    for (let i = 0; i < 3; i++) { for (const k in s.lanes) s.lanes[k].cars = []; s.row = 1; s.fr = 1; s.top = 1; K.move(0, -1); passo(6); }
    o.chega = s.level === 4 && s.crossed === 3 && s.row === K.ROWS - 1 && s.xp;
    // fim de jogo e recomeco
    s = limpa(); s.lives = 1; K.move(1, 0); s.time = .01; passo(3); o.fim = s.over; K.move(0, -1); o.recomeca = !K.state().over && K.state().lives === 3;
    // toda fase tem caminho: busca no tempo (um passo a cada HOP, podendo esperar), usando a mesma conta de batida do jogo
    let sem = 0, lento = 0;
    for (let lv = 1; lv <= 12; lv++) for (let k = 0; k < 12; k++) {
      const ls = K.lanes(lv), dt = K.HOP + .02; let frente = new Set([6 + ',' + (K.ROWS - 1)]), achou = false;
      for (let n = 0; n < K.TEMPO / dt && !achou && frente.size; n++) {
        const novo = new Set();
        for (const q of frente) {
          const [x, row] = q.split(',').map(Number);
          for (const [dx, dy] of [[0, -1], [0, 0], [-1, 0], [1, 0], [0, 1]]) {
            const nx = x + dx, ny = row + dy; if (nx < 0 || nx >= K.COLS || ny < 0 || ny >= K.ROWS) continue;
            let livre = true;
            for (let i = 0; i <= 5; i++) { const f = i / 5; if (K.hit(ls, Math.round(row + dy * f), (x + dx * f) * K.C, (n + f) * dt)) { livre = false; break; } }
            if (livre) { novo.add(nx + ',' + ny); if (ny === 0) achou = true; }
          }
        }
        frente = novo;
      }
      if (!achou) sem++;
    }
    o.sem = sem;
    miniApi.close(); o.fecha = K.state() === null;
    return o;
  });
  console.log(JSON.stringify(R));
  ok(R.anda && R.semRepetir && R.borda, 'anda uma casa, pontua so ao avancar e nao sai do quadro');
  ok(R.bate && R.volta, 'carro tira uma vida e o jogador volta ao comeco');
  ok(R.tempo, 'o tempo acaba e tira uma vida');
  ok(R.comida && R.chega, 'comida vale pontos; chegar ao abrigo passa de fase (experiencia na terceira)');
  ok(R.fim && R.recomeca, 'sem vidas e fim de jogo; um toque recomeca');
  ok(R.sem === 0, 'as fases 1 a 12 sempre tem caminho (' + R.sem + ' sem)');
  ok(R.fecha, 'fechar o fliperama encerra o jogo');
  // desenho rodando
  await pg.evaluate(() => { miniApi.menuFor('arc'); [...document.querySelectorAll('#mini .pm button')].find(x => x.textContent === 'TRAVESSIA').click(); });
  await pg.waitForTimeout(700);
  if (process.env.FOTO) await pg.screenshot({ path: process.env.FOTO });
  ok(errs.length === 0, 'sem erros de pagina (' + errs.join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
