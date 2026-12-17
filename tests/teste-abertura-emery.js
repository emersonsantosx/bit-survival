/* Tela de abertura emery. (js/70-abertura-emery.js + css/emery.css): fundo branco,
   logo digitado com clique de teclado por letra, fade para o menu, toque pula,
   uma vez por abertura e nunca sob automacao sem __emeryAuto.
   Uso: node tests/teste-abertura-emery.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const b = await chromium.launch();

  /* 1) sob automacao, sem ligar a tela: ela nem fica no caminho do menu */
  const pg1 = await (await b.newContext({ viewport: { width: 800, height: 360 } })).newPage();
  const errs1 = []; pg1.on('pageerror', e => errs1.push(e.message));
  await pg1.goto('file://' + file); await pg1.waitForTimeout(400);
  const guard = await pg1.evaluate(() => ({
    existe: !!document.getElementById('emerySplash'),
    aberta: !!(window.EMERY_ABERTURA && EMERY_ABERTURA.aberta()),
    menu: !document.getElementById('menu').classList.contains('hide')
  }));
  ok(!guard.existe && !guard.aberta && guard.menu, 'sob automacao a abertura nao cobre o menu ' + JSON.stringify(guard));

  /* 2) ligada com __emeryAuto: aparece branca, digita, clica por letra e o toque pula */
  const ctx2 = await b.newContext({ viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true });
  await ctx2.addInitScript(() => { window.__emeryAuto = true; });
  const pg2 = await ctx2.newPage();
  const errs2 = []; pg2.on('pageerror', e => errs2.push(e.message));
  await pg2.goto('file://' + file); await pg2.waitForTimeout(250);
  const durante = await pg2.evaluate(() => {
    const el = document.getElementById('emerySplash');
    const cs = el ? getComputedStyle(el) : null;
    return {
      existe: !!el, aberta: EMERY_ABERTURA.aberta(),
      fundo: cs && cs.backgroundColor, texto: el ? el.textContent.replace(/\s+/g, '') : '',
      letras: el ? el.querySelectorAll('.ch').length : 0,
      ryAzul: el ? getComputedStyle(el.querySelector('.ry')).color : ''
    };
  });
  ok(durante.existe && durante.aberta && durante.fundo === 'rgb(255, 255, 255)',
    'abre com fundo branco ' + JSON.stringify(durante));
  ok(durante.texto === 'emery.|' && durante.letras === 6 && durante.ryAzul === 'rgb(0, 102, 255)',
    'logo emery. com cursor e ry azul');
  await pg2.waitForTimeout(1000);   // letras digitando: cliques agendados ate 1,05 s
  const cliques = await pg2.evaluate(() => EMERY_ABERTURA.cliques());
  ok(cliques >= 5, 'um clique de teclado por letra (' + cliques + ' ate aqui)');
  await pg2.tap('#emerySplash');
  await pg2.waitForTimeout(650);   // fade de 0,45 s e remocao
  const pulou = await pg2.evaluate(() => ({
    existe: !!document.getElementById('emerySplash'), aberta: EMERY_ABERTURA.aberta()
  }));
  ok(!pulou.existe && !pulou.aberta, 'toque pula direto e a tela some ' + JSON.stringify(pulou));
  const naoVolta = await pg2.evaluate(() => {
    EMERY_ABERTURA.fechar();   // fechar de novo nao reabre nem quebra
    if (typeof quitToMenu === 'function') { try { quitToMenu(); } catch (e) {} }
    return !document.getElementById('emerySplash') && !EMERY_ABERTURA.aberta();
  });
  ok(naoVolta, 'nao reaparece ao voltar para o menu');

  /* 3) sem toque: some sozinha depois da digitacao e do fade */
  const pg3 = await ctx2.newPage();
  const errs3 = []; pg3.on('pageerror', e => errs3.push(e.message));
  await pg3.goto('file://' + file);
  await pg3.waitForTimeout(2800);
  const sozinha = await pg3.evaluate(() => ({
    existe: !!document.getElementById('emerySplash'),
    aberta: EMERY_ABERTURA.aberta(), cliques: EMERY_ABERTURA.cliques()
  }));
  ok(!sozinha.existe && !sozinha.aberta && sozinha.cliques === 6,
    'sem toque, digita as 6 letras e some sozinha ' + JSON.stringify(sozinha));

  const errs = [...errs1, ...errs2, ...errs3];
  ok(errs.length === 0, 'sem erros de JS ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
