/* HUD: a lista de 4 objetivos tem o mesmo topo e a mesma base do minimapa (nos 3 tamanhos de tela do celular);
   no multiplayer o botao de chat fica abaixo da lista, na linha do relogio (Dia/hora), e os objetivos nao se deslocam por causa dele.
   Uso: node tests/teste-hud-alinhamento.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  for (const [w, h] of [[844, 390], [740, 340], [932, 430]]) {
    const pg = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true })).newPage(); const errs = [];
    pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
    const r = await pg.evaluate(() => {
      window.requestAnimationFrame = () => 0; localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; showScreen(null); $('hud').classList.remove('hide'); newGame();
      const R = e => { const q = $(e).getBoundingClientRect(); return { t: q.top, b: q.bottom, l: q.left, r: q.right }; };
      const rows = () => [...document.querySelectorAll('#missions .ms-row')].map(e => e.getBoundingClientRect());
      const o = { sem: R('missions') }; const q0 = rows(); o.n = q0.length; o.mm = R('mm');
      o.topo = q0[0].top; o.base = q0[q0.length - 1].bottom;
      $('clk').textContent = 'x'; updateHud(true); T += 700; updateHud(true);   // roda o codigo real do relogio
      o.kl = !!document.getElementById('kl'); o.clkTxt = $('clk').textContent; o.clkH = $('clk').getBoundingClientRect().height;
      setChatButtonVisible(true); o.com = R('missions'); o.chat = R('bchat'); o.clk = R('clk'); o.mm2 = R('mm');
      return o;
    });
    const t = w + 'x' + h;
    ok(r.n === 4, t + ': 4 objetivos na lista');
    ok(Math.abs(r.topo - r.mm.t) < .6 && Math.abs(r.base - r.mm.b) < .6, t + ': topo e base dos objetivos iguais aos do minimapa');
    ok(Math.abs(r.sem.r - r.com.r) < .6, t + ': os objetivos nao se deslocam com o chat');
    ok(Math.abs(r.chat.t - r.clk.t) < 1.2 && r.chat.t >= r.mm2.b, t + ': chat abaixo da lista, na linha do relogio');
    ok(r.chat.r <= r.mm2.l && Math.abs(r.chat.r - r.com.r) < 1, t + ': chat alinhado a direita da lista e sem cobrir o minimapa');
    ok(!r.kl && /^Dia \d+\n\d\d:\d\d$/.test(r.clkTxt), t + ': sem contador de zumbis; relogio com o dia em cima e a hora embaixo (' + JSON.stringify(r.clkTxt) + ')');
    ok(r.clk.r - r.clk.l <= r.mm2.r - r.mm2.l + .5 && r.chat.b >= r.clk.t + r.clkH, t + ': relogio cabe na largura do minimapa e termina dentro da altura do botao de chat');
    ok(errs.length === 0, t + ': sem erros de JS (' + errs.join('|') + ')');
    await pg.context().close();
  }
  await b.close(); console.log(bad ? '\n' + bad + ' falha(s)' : '\nTodos os testes passaram'); process.exit(bad ? 1 : 0);
})();
