/* Chat com teclado aberto: a janela fica baixa (cerca de 190 px) e a escala da interface NAO pode acompanhar essa altura
   (antes abrir o chat derrubava a escala de 0,98 para 0,62 e tudo ficava minusculo). Fechado o teclado, a escala volta ao normal.
   Uso: node tests/teste-teclado-escala.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
const UA = 'Mozilla/5.0 (Linux; Android 14; SM-G990E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36';
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const ctx = await b.newContext({ viewport: { width: 875, height: 403 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; showScreen(null); newGame(); zombies = []; animals = []; document.getElementById('hud').classList.remove('hide'); state = 'play'; MP.active = true; setChatButtonVisible(true); openChat(); });
  await pg.waitForTimeout(200);
  const uis = () => pg.evaluate(() => ({ UIS, css: +document.documentElement.style.getPropertyValue('--ui'), h: innerHeight }));
  const normal = await uis();
  ok(normal.UIS === 1, 'sem teclado: escala ' + normal.UIS);
  await pg.evaluate(() => { document.getElementById('veh-hud').classList.remove('hide'); document.getElementById('chat-input').focus(); });
  await pg.setViewportSize({ width: 875, height: 190 }); await pg.waitForTimeout(300);
  const com = await uis();
  ok(com.h < 200 && com.UIS === normal.UIS && com.css === normal.UIS, 'teclado aberto (janela de ' + com.h + ' px): a escala continua ' + com.UIS + ' e nao cai para ' + (190 / 411).toFixed(2));
  ok(await pg.evaluate(() => getComputedStyle(document.getElementById('hud')).visibility !== 'hidden'), 'teclado aberto: o HUD continua visivel, como antes da 1.42.1');
  ok(await pg.evaluate(() => ['bpack','atk','pick','run','inv'].every(i => getComputedStyle(document.getElementById(i)).visibility === 'hidden')), 'teclado aberto: mochila e botoes de baixo saem (seriam cortados)');
  ok(await pg.evaluate(() => getComputedStyle(document.getElementById('hpb').parentNode).visibility !== 'hidden'), 'teclado aberto: as barras de vida continuam');
  ok(await pg.evaluate(() => getComputedStyle(document.getElementById('v-left')).visibility === 'hidden'), 'teclado aberto: os botoes do carro saem da frente do HUD');
  const cv = await pg.evaluate(() => { const g = document.getElementById('game'); return { h: g.getBoundingClientRect().height, bh: g.height, up: getComputedStyle(g).transform }; });
  ok(cv.h > 380 && cv.bh >= 160, 'teclado aberto: o jogo nao se espreme (canvas ' + Math.round(cv.h) + ' px de altura, desenho ' + cv.bh + ')');
  ok(cv.up !== 'none', 'teclado aberto: a imagem sobe para o personagem ficar na faixa visivel');
  await pg.evaluate(() => document.getElementById('chat-input').blur());
  await pg.setViewportSize({ width: 875, height: 403 }); await pg.waitForTimeout(300);
  const volta = await uis();
  ok(volta.UIS === normal.UIS, 'teclado fechado: a escala volta ao normal (' + volta.UIS + ')');
  ok(await pg.evaluate(() => getComputedStyle(document.getElementById('v-left')).visibility !== 'hidden'), 'teclado fechado: os botoes do carro voltam');
  // sem campo de texto, uma janela baixa continua escalando junto (telas pequenas de verdade)
  await pg.evaluate(() => { openChat && closeChat && closeChat(); document.activeElement && document.activeElement.blur(); });
  await pg.setViewportSize({ width: 780, height: 300 }); await pg.waitForTimeout(300);
  const peq = await uis();
  ok(peq.UIS < .8, 'tela baixa de verdade, sem digitar: a escala encolhe junto (' + peq.UIS + ')');
  ok(errs.length === 0, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
