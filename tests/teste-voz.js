/* Voz, etapa 1 (js/59-voz.js): 3 modos, permissao so quando o jogador liga, botao na HUD (so no multiplayer) sem desalinhar,
   deteccao de fala, apertar para falar, microfone encerrado fora da partida e em segundo plano, teste nas Configuracoes e permissoes do app.
   O microfone dos testes de conta e um som gerado na propria pagina (volume controlado); no fim, o microfone falso do Chromium confere o caminho real.
   Uso: node tests/teste-voz.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..');
const file = path.resolve(process.argv[2] || path.join(root, 'index.html'));
const { chromium } = require('playwright');

/* microfone de mentira: um tom com volume ajustavel (window.__vol, amplitude de 0 a 1) */
function microfoneFalso() {
  window.__pedidos = []; window.__trilhas = []; window.__falha = '';
  navigator.mediaDevices.getUserMedia = async c => {
    window.__pedidos.push(c);
    if (window.__falha) throw new DOMException('x', window.__falha);
    if (!window.__ac) {
      const ac = window.__ac = new AudioContext(), osc = ac.createOscillator(), g = window.__ganho = ac.createGain();
      osc.frequency.value = 300; g.gain.value = 0; osc.connect(g); osc.start();
      window.__saida = ac.createMediaStreamDestination(); g.connect(window.__saida);
    }
    await window.__ac.resume();
    const t = window.__saida.stream.getAudioTracks()[0].clone(); window.__trilhas.push(t);
    return new MediaStream([t]);
  };
  window.__vol = v => { if (window.__ganho) window.__ganho.gain.value = v; };
}

(async () => {
  let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const abrir = async (w, h, falso) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, permissions: ['microphone'] });
    if (falso) await ctx.addInitScript(microfoneFalso);
    const pg = await ctx.newPage(); pg.errs = []; pg.on('pageerror', e => pg.errs.push(e.message));
    await pg.goto('file://' + file); await pg.waitForTimeout(300);
    await pg.evaluate(() => { localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; startGame(); zombies.length = 0; });
    await pg.waitForTimeout(400);
    return pg;
  };
  const sala = pg => pg.evaluate(() => { MP.active = true; setChatButtonVisible(true); });
  const est = pg => pg.evaluate(() => ({
    modo: VOZ.modo, salvo: localStorage.getItem('minisurv_voz'), aberto: vozAberto(), noAr: VOZ.aoVivo, fala: VOZ.falando, nivel: VOZ.nivel,
    envio: vozFaixa() ? vozFaixa().enabled : null,
    botao: !document.getElementById('bmic').classList.contains('hide'), aceso: document.getElementById('bmic').classList.contains('on'), ic: document.getElementById('bmic').dataset.ic,
    menu: !document.getElementById('voz-menu').classList.contains('hide'),
    pedidos: (window.__pedidos || []).length, vivas: (window.__trilhas || []).filter(t => t.readyState === 'live').length
  }));
  const tocar = sel => pg.tap(sel);
  const segurar = () => pg.evaluate(() => { const q = document.getElementById('bmic').getBoundingClientRect(); document.getElementById('bmic').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 7, bubbles: true, clientX: q.x + 5, clientY: q.y + 5 })); });
  const largar = () => pg.evaluate(() => { document.getElementById('bmic').dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, bubbles: true })); });
  const vol = v => pg.evaluate(v => __vol(v), v);
  const espera = ms => pg.waitForTimeout(ms);

  let pg = await abrir(844, 390, true);

  /* ---- conta da deteccao de fala ---- */
  const conta = await pg.evaluate(() => {
    const roda = (d, db, ms) => { let r = d.falando; for (let t = 0; t < ms; t += 50) r = vozDetectar(d, db, 50); return r; };
    const o = {};
    let d = vozDetector(); o.silencio = roda(d, -70, 2000);
    d = vozDetector(); roda(d, -70, 500); o.estalo = vozDetectar(d, -20, 50); o.depois = roda(d, -70, 300);
    d = vozDetector(); roda(d, -70, 500); o.fala = roda(d, -20, 200); o.pausaCurta = roda(d, -70, 200); o.fim = roda(d, -70, 800);
    d = vozDetector(); o.ruido = roda(d, -40, 30000); o.falaSobreRuido = roda(d, -18, 200);
    o.niveis = [vozNivelDb(-80), vozNivelDb(-36), vozNivelDb(0)];
    return o;
  });
  ok(!conta.silencio, 'silencio nao abre o microfone');
  ok(!conta.estalo && !conta.depois, 'um estalo solto nao abre');
  ok(conta.fala && conta.pausaCurta && !conta.fim, 'fala abre, pausa curta entre palavras nao corta e o silencio fecha');
  ok(!conta.ruido && conta.falaSobreRuido, 'ruido constante acaba ignorado e a fala por cima dele ainda abre');
  ok(conta.niveis[0] === 0 && Math.abs(conta.niveis[1] - .5) < .01 && conta.niveis[2] === 1, 'nivel vai de 0 a 1');

  /* ---- partida sozinho: nada de microfone ---- */
  await pg.evaluate(() => { VOZ.modo = 'aberto'; }); await espera(600);
  let s = await est(pg);
  ok(!s.botao && !s.aberto && s.pedidos === 0, 'sozinho: sem botao e sem pedir o microfone, mesmo com o modo salvo');
  await pg.evaluate(() => { VOZ.modo = 'desligado'; });

  /* ---- multiplayer, desligado ---- */
  await sala(pg); await espera(400); s = await est(pg);
  ok(s.botao && s.ic === 'micoff' && s.modo === 'desligado' && s.pedidos === 0, 'na sala: botao aparece desligado e nada e pedido antes de o jogador ligar');

  /* ---- menu e modo sempre aberto ---- */
  await tocar('#bmic'); s = await est(pg);
  ok(s.menu && s.pedidos === 0, 'toque no botao abre o menu dos 3 modos');
  await tocar('#voz-menu [data-voz="aberto"]'); await espera(500); s = await est(pg);
  const c = await pg.evaluate(() => __pedidos[0]);
  ok(!s.menu && s.modo === 'aberto' && s.salvo === 'aberto' && s.aberto && s.ic === 'mic', 'SEMPRE ABERTO: menu fecha, microfone abre e a escolha fica salva');
  ok(c && c.video === false && c.audio.echoCancellation && c.audio.noiseSuppression && c.audio.autoGainControl, 'pede so audio, com cancelamento de eco e de ruido');
  ok(!s.fala && !s.noAr && s.envio === false && !s.aceso, 'calado: nada vai ao ar');
  await vol(.3); await espera(500); s = await est(pg);
  ok(s.fala && s.noAr && s.envio === true && s.nivel > .5 && s.aceso, 'falando: vai ao ar, botao acende (nivel ' + s.nivel.toFixed(2) + ')');
  await vol(0); await espera(1000); s = await est(pg);
  ok(!s.fala && !s.noAr && s.envio === false && s.nivel === 0 && !s.aceso, 'parou de falar: fecha sozinho');

  /* ---- apertar para falar ---- */
  await tocar('#bmic'); await tocar('#voz-menu [data-voz="apertar"]'); await espera(300);
  await vol(.3); await espera(300); s = await est(pg);
  ok(s.modo === 'apertar' && s.ic === 'micap' && s.aberto && !s.noAr && s.envio === false && !s.aceso, 'APERTAR: sem segurar, falar nao vai ao ar');
  await segurar(); await espera(600); s = await est(pg);
  ok(s.noAr && s.envio === true && s.nivel > .5 && s.aceso, 'segurando: vai ao ar');
  await largar(); await espera(200); s = await est(pg);
  ok(!s.noAr && s.envio === false && !s.menu, 'soltou depois de segurar: para de falar e o menu nao abre');
  await segurar(); await largar(); await espera(100); s = await est(pg);
  ok(s.menu && !s.noAr, 'toque curto no modo apertar abre o menu');
  await pg.tap('#mm'); await espera(100);
  await pg.evaluate(() => { if (typeof bigMapClose === 'function') bigMapClose(); });
  ok(!(await est(pg)).menu, 'tocar fora fecha o menu');
  await segurar(); await espera(100); await pg.evaluate(() => pause()); await espera(500); s = await est(pg);
  ok(!s.noAr && s.envio === false, 'abriu uma tela por cima (pausa) enquanto segurava: solta sozinho');
  await largar(); await pg.evaluate(() => { resume(); if (state !== 'play') state = 'play'; }); await espera(300);

  /* ---- soltar o microfone ---- */
  await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await espera(300); s = await est(pg);
  ok(!s.aberto && s.vivas === 0, 'em segundo plano o microfone e encerrado');
  await pg.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); if (state !== 'play') { resume(); state = 'play'; } });
  await espera(600); s = await est(pg);
  ok(s.aberto && s.vivas === 1 && s.modo === 'apertar', 'ao voltar, abre de novo no mesmo modo');
  await pg.evaluate(() => { MP.active = false; setChatButtonVisible(false); }); await espera(400); s = await est(pg);
  ok(!s.aberto && s.vivas === 0 && !s.botao && s.salvo === 'apertar', 'saiu da sala: microfone encerrado e a escolha lembrada');
  await sala(pg); await espera(600); s = await est(pg);
  ok(s.aberto && s.botao, 'entrou de novo: abre sozinho com a escolha salva');
  await tocar('#bmic'); await espera(400); if (!(await est(pg)).menu) await tocar('#bmic');
  await tocar('#voz-menu [data-voz="desligado"]'); await espera(400); s = await est(pg);
  ok(!s.aberto && s.vivas === 0 && s.salvo === 'desligado' && s.ic === 'micoff', 'DESLIGADO encerra a captura');

  /* ---- Configuracoes > AUDIO ---- */
  await pg.evaluate(() => { MP.active = false; setChatButtonVisible(false); showScreen('configscreen'); cfgOpen('audio'); }); await espera(300);
  const n0 = (await est(pg)).pedidos;
  await pg.click('#cfg_mic [data-voz="aberto"]'); await vol(.3); await espera(600);
  const cfg = await pg.evaluate(() => { const m = document.getElementById('voz-teste'), e = document.getElementById('cfg_mic').getBoundingClientRect();
    return { visivel: !m.classList.contains('hide') && m.getBoundingClientRect().width > 100, nivel: +m.style.getPropertyValue('--nivel'), sel: document.querySelector('#cfg_mic button.sel').dataset.voz, dentro: e.left >= 0 && e.right <= innerWidth }; });
  s = await est(pg);
  ok(s.aberto && s.pedidos === n0 + 1 && cfg.visivel && cfg.nivel > .5 && cfg.sel === 'aberto' && cfg.dentro, 'nas Configuracoes o microfone abre para testar e o medidor mexe (' + cfg.nivel + ')');
  await pg.evaluate(() => { cfgOpen(null); }); await espera(400); s = await est(pg);
  ok(!s.aberto && s.vivas === 0, 'fechou o teste: microfone encerrado');
  await pg.evaluate(() => { cfgOpen('audio'); }); await espera(400); await pg.click('#btnReset'); await espera(400); s = await est(pg);
  ok(s.modo === 'desligado' && !s.aberto, 'RESTAURAR na secao AUDIO desliga o microfone');

  /* ---- sem permissao / microfone ocupado ---- */
  await pg.evaluate(() => { window.__falha = 'NotAllowedError'; }); await pg.click('#cfg_mic [data-voz="apertar"]'); await espera(500); s = await est(pg);
  const msg = await pg.evaluate(() => document.getElementById('voz-status').textContent);
  ok(s.modo === 'desligado' && s.salvo === 'desligado' && !s.aberto && /permiss/.test(msg), 'permissao negada: volta para desligado e avisa (' + msg + ')');
  await pg.evaluate(() => { window.__falha = 'NotReadableError'; }); await pg.click('#cfg_mic [data-voz="aberto"]'); await espera(500); s = await est(pg);
  ok(s.modo === 'desligado' && s.salvo === 'aberto' && !s.aberto, 'microfone ocupado: desliga agora, mas lembra a escolha');
  const n1 = s.pedidos; await espera(700);
  ok((await est(pg)).pedidos === n1, 'depois de falhar nao fica pedindo de novo sozinho');
  ok(!pg.errs.length, 'sem erros ' + pg.errs.join(' | '));
  await pg.context().close();

  /* ---- HUD nos 3 tamanhos de tela ---- */
  for (const [w, h] of [[844, 390], [740, 340], [932, 430]]) {
    pg = await abrir(w, h, true); await sala(pg); await espera(300);
    const r = await pg.evaluate(() => {
      const R = id => { const q = document.getElementById(id).getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom, w: q.width, h: q.height }; };
      document.getElementById('bflash').classList.add('hide'); const sem = { mic: R('bmic'), skills: R('bskills'), chat: R('bchat'), craft: R('bcraft') };
      document.getElementById('bflash').classList.remove('hide'); const com = { mic: R('bmic'), flash: R('bflash'), skills: R('bskills'), chat: R('bchat'), mm: R('mm'), clk: R('clk') };
      vozMenu(true); com.menu = R('voz-menu'); return { sem, com, W: innerWidth, H: innerHeight };
    });
    const t = w + 'x' + h, k = r.com;
    ok(Math.abs(k.mic.t - k.skills.t) < 1 && Math.abs(k.mic.w - k.skills.w) < 1 && Math.abs(k.mic.h - k.skills.h) < 1, t + ': microfone na linha das habilidades e do mesmo tamanho');
    ok(k.mic.r <= k.flash.l + .5 && k.flash.r <= k.skills.l + .5 && Math.abs(k.mic.l - k.chat.l) < 1.2, t + ': ordem microfone, lanterna, habilidades; microfone embaixo do chat');
    ok(r.sem.mic.r <= r.sem.skills.l + .5 && Math.abs(r.sem.mic.l - r.sem.craft.l) < 1.2, t + ': sem lanterna o microfone encosta nas habilidades');
    ok(k.mic.t >= k.mm.b && k.mic.t >= k.clk.b && k.mic.b <= r.H, t + ': nao cobre o minimapa nem o relogio');
    ok(k.menu.l >= 0 && k.menu.r <= k.mic.l && k.menu.t >= 0 && k.menu.b <= r.H, t + ': menu cabe na tela, ao lado do botao');
    if (process.env.VOZ_FOTO) { await pg.screenshot({ path: process.env.VOZ_FOTO + '-' + t + '.png' }); }
    ok(!pg.errs.length, t + ': sem erros ' + pg.errs.join(' | '));
    await pg.context().close();
  }

  /* ---- caminho real do navegador (microfone falso do Chromium) ---- */
  pg = await abrir(844, 390, false); await sala(pg); await espera(300);
  await pg.tap('#bmic'); await pg.tap('#voz-menu [data-voz="aberto"]'); await espera(500);
  let pico = 0; for (let i = 0; i < 30; i++) { await espera(100); pico = Math.max(pico, await pg.evaluate(() => VOZ.bruto)); }
  s = await est(pg);
  ok(s.aberto && pico > 0, 'getUserMedia de verdade: abre e o medidor le som (pico ' + pico.toFixed(2) + ')');
  ok(!pg.errs.length, 'sem erros ' + pg.errs.join(' | '));
  await pg.context().close();

  const src = f => fs.readFileSync(path.join(root, f), 'utf8');
  ok(/js\/59-voz\.js\?v=/.test(src('index.html')) && /css\/voz\.css\?v=/.test(src('index.html')), 'index.html carrega js/59-voz.js e css/voz.css');
  const plugin = src('android/app/src/main/AndroidManifest.xml');
  ok(/RECORD_AUDIO/.test(plugin) && /MODIFY_AUDIO_SETTINGS/.test(plugin) && /hardware\.microphone" android:required="false"/.test(plugin), 'o app Android declara o microfone, sem exigir que o aparelho tenha');
  ok(!/minisurv_voz/.test(src('js/54-backup.js')), 'a escolha do microfone e de cada aparelho (fora do backup)');
  await b.close(); console.log(bad ? '\n' + bad + ' falha(s)' : '\nTodos os testes passaram'); process.exit(bad ? 1 : 0);
})();
