/* HUD: a lista de 4 objetivos tem o mesmo topo e a mesma base do minimapa (nos 3 tamanhos de tela do celular);
   relogio numa linha so (Dia N • hora); martelo e pausa na mesma linha, habilidades abaixo da pausa e lanterna ao lado das habilidades;
   no multiplayer o botao de chat aparece ao lado do martelo (mesma linha e mesmo tamanho) e os objetivos nao se deslocam por causa dele.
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
    await pg.evaluate(() => document.fonts.load('10px BitHUD'));   // medir com a fonte da HUD ja carregada, nao com a reserva do navegador
    const r = await pg.evaluate(() => {
      window.requestAnimationFrame = () => 0; localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; showScreen(null); $('hud').classList.remove('hide'); newGame();
      const R = e => { const q = $(e).getBoundingClientRect(); return { t: q.top, b: q.bottom, l: q.left, r: q.right }; };
      const rows = () => [...document.querySelectorAll('#missions .ms-row')].map(e => e.getBoundingClientRect());
      const o = { sem: R('missions') }; const q0 = rows(); o.n = q0.length; o.mm = R('mm');
      o.topo = q0[0].top; o.base = q0[q0.length - 1].bottom;
      $('clk').textContent = 'x'; updateHud(true); T += 700; updateHud(true);   // roda o codigo real do relogio
      o.kl = !!document.getElementById('kl'); o.skl = R('bskills'); o.flash0 = R('bflash'); $('bflash').classList.remove('hide'); o.flash = R('bflash'); o.craft = R('bcraft'); o.pause = R('bpause'); o.skills = R('bskills'); o.clkTxt = $('clk').textContent; o.clkH = $('clk').getBoundingClientRect().height;
      setChatButtonVisible(true); o.com = R('missions'); o.chat = R('bchat'); o.clk = R('clk'); o.mm2 = R('mm'); const rg = document.createRange(); rg.selectNodeContents($('clk')); const tq = rg.getBoundingClientRect(); o.txt = { l: tq.left, r: tq.right, t: tq.top }; o.craft2 = R('bcraft'); o.pause2 = R('bpause');
      return o;
    });
    const t = w + 'x' + h;
    ok(r.n === 4, t + ': 4 objetivos na lista');
    ok(Math.abs(r.topo - r.mm.t) < .6 && Math.abs(r.base - r.mm.b) < .6, t + ': topo e base dos objetivos iguais aos do minimapa');
    ok(Math.abs(r.sem.r - r.com.r) < .6, t + ': os objetivos nao se deslocam com o chat');
    ok(r.chat.b > r.chat.t && Math.abs(r.chat.t - r.craft2.t) < 1.2 && Math.abs((r.chat.b - r.chat.t) - (r.craft2.b - r.craft2.t)) < 1.2, t + ': chat na mesma linha e do mesmo tamanho do martelo');
    ok(r.chat.r <= r.craft2.l + .5 && r.craft2.r <= r.pause2.l + .5 && Math.abs(r.pause2.r - r.mm2.r) < 1, t + ': ordem chat, martelo, pausa, alinhada a direita com o minimapa');
    ok(r.chat.t >= r.mm2.b && r.chat.t >= r.clk.b - 1, t + ': chat abaixo do minimapa e do relogio (nao cobre nada)');
    ok(Math.abs(r.skills.l - r.pause2.l) < 1 && r.skills.t >= r.pause2.b - 1, t + ': habilidades logo abaixo da pausa');
    ok(Math.abs(r.flash.t - r.skills.t) < 1 && r.flash.r <= r.skills.l + .5 && r.flash.l >= r.craft2.l - 1, t + ': lanterna ao lado das habilidades (sob o martelo)');
    ok(!r.kl && /^Dia \d+ • \d\d:\d\d$/.test(r.clkTxt), t + ': sem contador de zumbis; relogio numa linha so (' + JSON.stringify(r.clkTxt) + ')');
    ok(r.clkH < 20 && Math.abs(r.clk.r - r.mm2.r) < 1, t + ': relogio de uma linha, alinhado a direita com o minimapa');
    ok(r.txt.t - r.mm2.b >= 2 && r.txt.l >= r.mm2.l - 8, t + ': relogio com respiro embaixo do minimapa e o texto sem sair mais que 8 px para a esquerda (' + (r.txt.t - r.mm2.b).toFixed(1) + ' px de folga, ' + Math.max(0, r.mm2.l - r.txt.l).toFixed(1) + ' px para fora)');
    ok(errs.length === 0, t + ': sem erros de JS (' + errs.join('|') + ')');
    await pg.context().close();
  }
  await b.close(); console.log(bad ? '\n' + bad + ' falha(s)' : '\nTodos os testes passaram'); process.exit(bad ? 1 : 0);
})();
