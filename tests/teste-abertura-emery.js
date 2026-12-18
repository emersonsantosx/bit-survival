/* Tela de abertura emery. (js/70-abertura-emery.js + css/emery.css): fundo branco,
   logo digitado com clique de teclado por letra, fade para o menu, toque NAO pula,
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

  /* 2) ligada com __emeryAuto: aparece branca, digita, clica por letra, toque nao pula e a musica espera */
  const ctx2 = await b.newContext({ viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true });
  await ctx2.addInitScript(() => { window.__emeryAuto = true; window.__emeryFator = 3; });
  const pg2 = await ctx2.newPage();
  const errs2 = []; pg2.on('pageerror', e => errs2.push(e.message));
  await pg2.goto('file://' + file); await pg2.waitForTimeout(120);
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
  await pg2.waitForTimeout(260);   // relogio acelerado 3x: letras digitando
  const cliques = await pg2.evaluate(() => EMERY_ABERTURA.cliques());
  ok(cliques >= 5, 'um clique de teclado por letra (' + cliques + ' ate aqui)');
  const musicaDurante = await pg2.evaluate(() => {
    showScreen('menu');   // mesmo pedindo o menu, a musica nao entra durante a abertura
    return { musicOn, musicWanted };
  });
  ok(!musicaDurante.musicOn && musicaDurante.musicWanted,
    'musica do menu nao comeca durante a abertura ' + JSON.stringify(musicaDurante));
  await pg2.touchscreen.tap(400, 180);
  await pg2.waitForTimeout(120);
  const naoPulou = await pg2.evaluate(() => ({
    existe: !!document.getElementById('emerySplash'), aberta: EMERY_ABERTURA.aberta()
  }));
  ok(naoPulou.existe && naoPulou.aberta, 'toque nao pula a abertura ' + JSON.stringify(naoPulou));
  await pg2.waitForFunction(() => EMERY_ABERTURA.fase() === 'carregando');
  const transicao = await pg2.evaluate(() => ({
    cargaOpaca: getComputedStyle(document.getElementById('loadScreen')).opacity,
    splashSaindo: document.getElementById('emerySplash').classList.contains('saindo')
  }));
  ok(transicao.cargaOpaca === '1' && transicao.splashSaindo,
    'na transicao a tela de carregamento ja esta opaca atras do splash, menu nao vaza ' + JSON.stringify(transicao));
  await pg2.waitForTimeout(180);   // 0,54 s de carregamento: ainda segurando em 0%
  const segurada = await pg2.evaluate(() => ({
    pct: EMERY_ABERTURA.pct(),
    texto: document.querySelector('.load-pct').textContent,
    acesos: document.querySelectorAll('.load-barra i.on').length
  }));
  ok(segurada.pct === 0 && /0%$/.test(segurada.texto) && segurada.acesos === 0,
    'carregamento segura em 0% no comeco ' + JSON.stringify(segurada));
  await pg2.waitForTimeout(420);   // passou da segurada de 0,75 s, barra andando
  const carregando = await pg2.evaluate(() => ({
    fase: EMERY_ABERTURA.fase(), pct: EMERY_ABERTURA.pct(), musicOn,
    tela: !!document.getElementById('loadScreen'),
    dica: document.querySelector('.load-dica') ? document.querySelector('.load-dica').textContent : '',
    fonte: getComputedStyle(document.querySelector('.load-pct')).fontFamily
  }));
  ok(carregando.fase === 'carregando' && carregando.tela && carregando.pct > 0 && carregando.pct < 100,
    'carregamento aparece depois da abertura e a barra anda ' + JSON.stringify(carregando));
  ok(!carregando.musicOn, 'musica do menu espera o carregamento terminar');
  ok(/DICA:/.test(carregando.dica) && /BitHUD/.test(carregando.fonte),
    'dica presente e fonte do jogo ' + JSON.stringify(carregando));
  await pg2.touchscreen.tap(400, 180); await pg2.waitForTimeout(120);
  const naoPulouCarga = await pg2.evaluate(() => EMERY_ABERTURA.fase());
  ok(naoPulouCarga === 'carregando', 'toque nao pula o carregamento');
  await pg2.waitForTimeout(1500);   // 4 s de carregamento acelerados + fade
  const terminou = await pg2.evaluate(() => ({
    existe: !!document.getElementById('emerySplash'), aberta: EMERY_ABERTURA.aberta(), musicOn
  }));
  ok(!terminou.existe && !terminou.aberta, 'abertura termina sozinha ' + JSON.stringify(terminou));
  ok(terminou.musicOn, 'musica do menu comeca depois do carregamento');
  const naoVolta = await pg2.evaluate(() => {
    if (typeof quitToMenu === 'function') { try { quitToMenu(); } catch (e) {} }
    return !document.getElementById('emerySplash') && !document.getElementById('loadScreen') && !EMERY_ABERTURA.aberta();
  });
  ok(naoVolta, 'nao reaparece ao voltar para o menu');

  /* 3) sem toque: some sozinha depois da digitacao e do fade */
  const pg3 = await ctx2.newPage();
  const errs3 = []; pg3.on('pageerror', e => errs3.push(e.message));
  await pg3.goto('file://' + file);
  await pg3.waitForTimeout(2300);
  const sozinha = await pg3.evaluate(() => ({
    existe: !!document.getElementById('emerySplash'),
    aberta: EMERY_ABERTURA.aberta(), cliques: EMERY_ABERTURA.cliques()
  }));
  ok(!sozinha.existe && !sozinha.aberta && sozinha.cliques === 6,
    'sem toque, digita as 6 letras e some sozinha ' + JSON.stringify(sozinha));

  /* 4) layout do carregamento sem corte nos tamanhos de celular testados */
  for (const vp of [{width:915,height:411},{width:800,height:360},{width:640,height:320},{width:800,height:300}]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true });
    await ctx.addInitScript(() => { window.__emeryAuto = true; window.__emeryFator = 2; });
    const pg = await ctx.newPage(); pg.on('pageerror', e => errs3.push(e.message));
    await pg.goto('file://' + file); await pg.waitForTimeout(1300);
    const caixa = await pg.evaluate(() => {
      const el = document.getElementById('loadScreen'); if (!el) return null;
      let dentro = true;
      el.querySelectorAll('canvas,.load-barra,.load-pct,.load-dica').forEach(n => {
        const r = n.getBoundingClientRect();
        if (r.top < -1 || r.bottom > innerHeight + 1 || r.left < -1 || r.right > innerWidth + 1) dentro = false;
      });
      const bloco = el.querySelector('.load-bloco').getBoundingClientRect();
      const barra = el.querySelector('.load-barra').getBoundingClientRect();
      return { fase: EMERY_ABERTURA.fase(), dentro, blocoLarg: Math.round(bloco.width), blocoAlt: Math.round(bloco.height), barraLarg: Math.round(barra.width), barraAlt: Math.round(barra.height) };
    });
    ok(caixa && caixa.fase === 'carregando' && caixa.dentro,
      'carregamento cabe sem corte em ' + vp.width + 'x' + vp.height + ' ' + JSON.stringify(caixa));
    if (vp.width === 915) ok(caixa.blocoLarg <= 220 && caixa.barraLarg <= 440,
      'bloco e barra menores que na 1.43.0 (255 e 520 px) ' + JSON.stringify(caixa));
    if (vp.width === 915) await pg.screenshot({ path: require('path').join(__dirname, '..', '..', 'your_files', 'bit-survival-carregamento-depois-1.43.1.png') });
    await ctx.close();
  }

  const errs = [...errs1, ...errs2, ...errs3];
  ok(errs.length === 0, 'sem erros de JS ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
