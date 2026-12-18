/* App Android (tools/preparar-apk.js + android/app.js), simulado no navegador com um cordova.js falso:
   o link do jogo nao muda; no app somem a tela "gire o celular" e o botao de tela cheia, VOLTAR fecha o que esta aberto / pausa / pede
   confirmacao para sair, minimizar pausa o solo e guarda o progresso, e camera e teclado afastam a HUD e o campo de texto.
   Uso: node tests/teste-apk.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFileSync } = require('child_process');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const www = fs.mkdtempSync(path.join(os.tmpdir(), 'bit-apk-'));
  /* pacotes falsos no formato dos de verdade (@fontsource/press-start-2p e peerjs), para nao precisar de internet */
  const nm = fs.mkdtempSync(path.join(os.tmpdir(), 'bit-pacotes-'));
  const criar = (f, t) => { fs.mkdirSync(path.dirname(path.join(nm, f)), { recursive: true }); fs.writeFileSync(path.join(nm, f), t); };
  criar('@fontsource/press-start-2p/400.css', "@font-face{font-family:'Press Start 2P';src:url(./files/press-start-2p-latin-400-normal.woff2) format('woff2'),url(./files/press-start-2p-latin-400-normal.woff) format('woff')}");
  criar('@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2', 'x'); criar('@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff', 'x');
  criar('peerjs/dist/peerjs.min.js', 'window.Peer=function(){};');
  execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'preparar-apk.js'), www, nm]);
  const app = f => fs.readFileSync(path.join(www, f), 'utf8');
  ok(!/<(link|script)\b[^>]*(href|src)="https?:/.test(app('index.html')), 'o app nao carrega nada da internet ao abrir');
  ok(/url\('vendor\/press-start-2p-latin-400-normal\.woff2'\)/.test(app('css/fonte-telas.css')) && fs.existsSync(path.join(www, 'css/vendor/press-start-2p-latin-400-normal.woff2')), 'a fonte das telas vai dentro do app');
  const cfg = fs.readFileSync(path.join(__dirname, '..', 'config.xml'), 'utf8');
  ok(/<name>Bit Survival<\/name>/.test(cfg) && cfg.includes('version="' + require('../package.json').version + '"'), 'nome "Bit Survival" e mesma versao no config.xml e no package.json');
  const url = fs.readFileSync(path.join(__dirname, '..', 'js', '12-crafting-multiplayer.js'), 'utf8').match(/peerjs@([\d.]+)\//)[1];
  const wf = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'build.yml'), 'utf8');
  ok(wf.includes('peerjs@' + url), 'o app usa a mesma versao do PeerJS que o link (' + url + ')');
  /* ---- Play Store: API 36, AAB assinado, e-mail e politica de privacidade ---- */
  ok(/cordova platform add android@15\.\d+\.\d+/.test(wf) && wf.includes("targetSdkVersion:'36'") && wf.includes('platforms;android-36'), 'o workflow compila para a API 36 (Android 16) com o cordova-android 15 e confere o alvo no APK');
  ok(wf.includes('--packageType=bundle') && wf.includes('tools/assinar-aab.sh') && /-aab\b/.test(wf), 'o workflow gera, assina e guarda o AAB');
  const aab = fs.readFileSync(path.join(__dirname, '..', 'tools', 'assinar-aab.sh'), 'utf8');
  ok(aab.includes('-storepass:env CHAVE_SENHA') && !/-(store|key)pass\s+[^\s]/.test(aab) && aab.includes('android/assinatura.sha256') && /saida nao/.test(aab), 'o AAB so e assinado com a chave fixa dos segredos (nunca temporaria) e a senha nunca vai na linha de comando');
  const email = (cfg.match(/<author email="([^"]*)"/) || [])[1] || '';
  ok(/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email) && !/example\.com/.test(cfg), 'config.xml com e-mail de contato real (' + email + ')');
  ok(cfg.includes('<preference name="BackgroundColor" value="#ffffffff" />') && cfg.includes('<preference name="AndroidWindowSplashScreenBackground" value="#FFFFFF" />') && cfg.includes('<preference name="AndroidWindowSplashScreenIconBackgroundColor" value="#FFFFFF" />'), 'splash do sistema com fundo branco, emendando na abertura emery.');
  const splashIcon = fs.readFileSync(path.join(__dirname, '..', 'res', 'splash', 'android', 'transparente.xml'), 'utf8');
  ok(cfg.includes('<preference name="AndroidWindowSplashScreenAnimatedIcon" value="res/splash/android/transparente.xml" />') && splashIcon.includes('android:fillColor="#00000000"'), 'splash do sistema sem o icone padrao do Cordova: vetor transparente');
  const bitApp = fs.readFileSync(path.join(__dirname, '..', 'android', 'plugin-bit', 'src', 'android', 'BitApp.java'), 'utf8');
  ok(bitApp.includes('setSupportZoom(false)') && bitApp.includes('setBuiltInZoomControls(false)') &&
     bitApp.includes('setInitialScale(100)') && bitApp.includes('setTextZoom(100)'),
     'plugin Android trava o zoom do WebView: escala inicial 100, sem zoom de gesto nem de texto');
  ok(cfg.includes('xmlns:android=') && /<application android:appCategory="game"\s*\/>/.test(cfg), 'o app se declara jogo (Android 16 ignora a trava de orientacao em tablets, menos em jogos)');
  ok(cfg.includes('android.game_mode_config') && cfg.includes('res/xml/game_mode_config.xml') && /allowGameDownscaling="false"/.test(fs.readFileSync(path.join(__dirname, '..', 'res', 'xml', 'game_mode_config.xml'), 'utf8')), 'o app proibe o modo jogo do sistema de rebaixar a resolucao da janela');
  const priv = fs.readFileSync(path.join(__dirname, '..', 'privacidade.html'), 'utf8');
  ok(priv.includes('lang="pt-BR"') && priv.includes(email) && !/<script|<link[^>]*href="https?:/i.test(priv), 'politica de privacidade: pagina propria, com o e-mail do config.xml e sem carregar nada de fora');
  ok(/PeerJS/.test(priv) && /STUN/.test(priv) && /TURN/.test(priv) && /config\.xml/.test(priv) && /Vibra/.test(priv) && /an[uú]ncios/i.test(priv), 'a politica cita o que o jogo usa da internet (PeerJS, STUN, TURN, versao), a vibracao e a ausencia de anuncios');
  fs.writeFileSync(path.join(www, 'cordova.js'), `window.__saiu=0;window.__plug=[];window.cordova={exec:(ok,er,s,a)=>{window.__plug.push(s+'.'+a);if(a==='diag')window.__diagOk=ok;else if(a==='observar')window.__tela=ok;}};
    navigator.app={exitApp:()=>window.__saiu++};window.addEventListener('load',()=>setTimeout(()=>document.dispatchEvent(new Event('deviceready')),0));`);
  ok(!/cordova\.js|apk\.js/.test(fs.readFileSync(file, 'utf8')), 'o link do jogo nao carrega nada do app');
  const b = await chromium.launch();
  const ctxOpt = { viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true };
  const pg = await (await b.newContext(ctxOpt)).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + path.join(www, 'index.html')); await pg.waitForTimeout(500);
  const voltar = () => pg.evaluate(() => document.dispatchEvent(new Event('backbutton')));
  const vis = id => pg.evaluate(id => !document.getElementById(id).classList.contains('hide'), id);
  const css = (q, p) => pg.evaluate(([q, p]) => getComputedStyle(document.querySelector(q))[p], [q, p]);
  ok((await pg.evaluate(() => window.__plug.filter(x => x === 'BitApp.observar').join())) === 'BitApp.observar', 'o jogo pede ao Android os dados da camera e do teclado');
  /* ---- diagnostico de escala (branch ajuste/apk-diagnostico-escala) ---- */
  ok(await pg.evaluate(() => !!document.getElementById('dgP') && !!document.getElementById('dgV') && !!document.getElementById('dgG') && window.__plug.includes('BitApp.diag')), 'diagnostico: painel, molduras e pedido "diag" ao Android');
  await pg.evaluate(() => window.__diagOk({ sdk: 36, modelo: 'Teste X', webview: 'com.google.android.webview 120.0', wv: { w: 1830, h: 824, x: 0, y: 0, escala: 1, textZoom: 100 }, real: { w: 1830, h: 824, den: 2.25, dpi: 360 }, app: { w: 1830, h: 824, den: 2.25 }, janela: { w: 1830, h: 824 } }));
  await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => /DIAG v3A/.test(document.getElementById('dgP').textContent) && /Teste X/.test(document.getElementById('dgP').textContent) && /DIFERENCA WebView/.test(document.getElementById('dgP').textContent)), 'diagnostico: mostra os numeros do Android e acusa diferenca entre WebView e innerWidth');
  await pg.evaluate(() => document.getElementById('dgP').click());
  ok(await pg.evaluate(() => /HISTORICO/.test(document.getElementById('dgP').textContent) && JSON.parse(localStorage.getItem('diag_escala_v1')).sessoes.length >= 1), 'diagnostico: toque troca para o historico e a linha do tempo fica guardada');
  await pg.evaluate(() => { for (let i = 0; i < 3; i++) document.getElementById('dgP').click(); });
  await pg.evaluate(() => { for (const id of ['dgBA', 'dgBB', 'dgB1', 'dgB4']) document.getElementById(id).click(); });
  await pg.waitForTimeout(900);
  ok(await pg.evaluate(() => window.__plug.filter(x => x === 'BitApp.reflow').length === 2 && !!document.querySelector('meta[name=viewport]') && window.__diagEscala.linhas().some(l => /BOTAO A/.test(l)) && window.__diagEscala.linhas().some(l => /BOTAO B/.test(l)) && /user-scalable=no/.test(document.querySelector('meta[name=viewport]').content)), 'diagnostico: botoes de teste (meta viewport e relayout nativo) funcionam e a meta volta ao normal');
  await pg.evaluate(() => { document.getElementById('dgBP').click(); for (let i = 0; i < 3; i++) document.getElementById('dgBM').click(); });
  ok(await pg.evaluate(() => window.__plug.includes('BitApp.pixel') && /ELEMENTOS FORA DA JANELA/.test(document.getElementById('dgP').textContent)), 'diagnostico: botao P pede a copia de pixels e o botao M mostra a lista de elementos fora da janela');
  ok(await pg.evaluate(() => musicWanted && musicOn && !!AC), 'no app a musica ja toca ao abrir, sem toque na tela');
  ok(await pg.evaluate(() => typeof Peer === 'function' && !document.querySelector('script[src^="http"]')), 'o PeerJS ja esta carregado, sem internet');
  await pg.context().setOffline(true);
  for (const [tela, id, fn] of [['mphostscreen', 'hostStatus', 'mpHostStart()'], ['mpjoinscreen', 'joinStatus', "mpJoinStart('ABCDEF')"]]) {
    await pg.evaluate(([t, f]) => { showScreen(t); eval(f); }, [tela, fn]);
    ok(await pg.evaluate(id => /Sem internet/.test(document.getElementById(id).textContent) && !MP.active, id), 'sem internet, ' + tela + ' avisa na hora');
  }
  await pg.context().setOffline(false); await pg.evaluate(() => showScreen('menu'));
  await pg.setViewportSize({ width: 360, height: 800 });
  ok((await css('#rotate', 'display')) === 'none' && (await css('#pauseFS', 'display')) === 'none', 'sem a tela "gire o celular" e sem o botao de tela cheia');
  await pg.setViewportSize({ width: 800, height: 360 });
  /* ---- voltar nos menus ---- */
  for (const t of ['mapscreen', 'slotscreen', 'skinscreen', 'achscreen', 'mpscreen', 'mphostscreen', 'mpjoinscreen', 'configscreen']) {
    await pg.evaluate(t => showScreen(t), t); await voltar();
    const destino = t === 'mapscreen' ? 'slotscreen' : t === 'mphostscreen' || t === 'mpjoinscreen' ? 'mpscreen' : 'menu';
    ok(await vis(destino) && !(await vis(t)), 'voltar em ' + t + ' vai para ' + destino);
  }
  await pg.evaluate(() => { showScreen('configscreen'); cfgOpen('audio'); }); await voltar();
  ok(await vis('configscreen') && await vis('cfgHub'), 'voltar numa secao das configuracoes volta ao menu de secoes');
  await pg.evaluate(() => showScreen('menu')); await voltar();
  ok((await pg.evaluate(() => window.__saiu)) === 0 && await pg.evaluate(() => /fechar/.test(document.getElementById('apkAviso').textContent)), 'no menu, um voltar so avisa');
  await voltar(); ok((await pg.evaluate(() => window.__saiu)) === 1, 'dois voltar seguidos no menu fecham o app');
  await pg.evaluate(() => { showScreen('menu'); NOVIDADES.abrir(); }); await voltar();
  ok(!(await vis('newsscr')) && await vis('menu'), 'voltar nas novidades fecha e fica no menu');
  await pg.evaluate(() => { localStorage.removeItem(PRIV.chave); PRIV.abrir(); }); await voltar();
  ok(await vis('privscr'), 'voltar na tela de privacidade da primeira vez nao pula (so ACEITAR fecha)');
  await pg.evaluate(() => document.getElementById('privOk').click()); await pg.evaluate(() => PRIV.abrir()); await voltar();
  ok(!(await vis('privscr')) && await vis('menu'), 'voltar na privacidade ja aceita fecha e fica no menu');
  /* ---- voltar na partida ---- */
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; startGame(); zombies.length = 0; });
  const st = () => pg.evaluate(() => state);
  await voltar(); ok(await st() === 'pause' && await vis('pausescr'), 'voltar na partida pausa');
  await pg.waitForTimeout(500); await voltar(); ok(await st() === 'play' && !(await vis('pausescr')), 'voltar na pausa continua');
  await voltar(); await pg.waitForTimeout(500); await pg.evaluate(() => document.getElementById('pauseCfg').click());
  ok(await vis('configscreen'), 'configuracoes abrem pela pausa');
  await voltar(); ok(await st() === 'pause' && await vis('pausescr') && !(await vis('configscreen')), 'voltar nas configuracoes da pausa volta para a pausa');
  await pg.waitForTimeout(500); await voltar();
  await pg.evaluate(() => openCraft()); await voltar(); ok(await st() === 'play' && !(await vis('craftscr')), 'voltar fecha a fabricacao');
  await pg.evaluate(() => openInv()); await voltar(); ok(await st() === 'play' && !(await vis('invscr')), 'voltar fecha o inventario');
  await pg.evaluate(() => bigMapOpen()); await voltar(); ok(await st() === 'play' && !(await vis('bigmap')), 'voltar fecha o mapa grande');
  await pg.evaluate(() => { MP.active = true; setChatButtonVisible(true); openChat(); }); await voltar();
  ok(!(await pg.evaluate(() => chatOpen)) && await st() === 'play', 'voltar fecha o chat');
  /* ---- camera e teclado ---- */
  await pg.evaluate(() => window.__tela({ esq: 34, dir: 0, teclado: 0, altura: 360 }));
  const hud = await pg.evaluate(() => { const r = e => document.querySelector(e).getBoundingClientRect(); return { slot: r('#inv .slot').left, jogo: r('#game').left, larg: r('#game').width, msgs: r('#chat-msgs').left }; });
  ok(hud.slot >= 34 && hud.jogo === 0 && hud.larg === 800, 'camera: a HUD se afasta (' + Math.round(hud.slot) + ' px) e o jogo continua na tela toda');
  for (const [esq, dir] of [[34, 0], [34, 26], [0, 0]]) {
    await pg.evaluate(([e, d]) => window.__tela({ esq: e, dir: d, teclado: 0, altura: 360 }), [esq, dir]);
    const lim = await pg.evaluate(() => { const r = e => document.querySelector(e).getBoundingClientRect(); return { iw: innerWidth, hudL: r('#hud').left, hudR: r('#hud').right, topR: r('#top').right, mmR: r('#mm').right, atkR: r('#atk').right }; });
    ok(Math.abs(lim.hudL - esq) < 1 && Math.abs(lim.hudR - (lim.iw - dir)) < 1 && lim.topR <= lim.iw - dir + 0.5 && lim.mmR <= lim.iw - dir + 0.5 && lim.atkR <= lim.iw - dir + 0.5, 'camera ' + esq + '/' + dir + ': a HUD encolhe pelos dois lados e minimapa e botoes nao passam da borda direita (HUD ' + Math.round(lim.hudL) + ' a ' + Math.round(lim.hudR) + ' de ' + lim.iw + ')');
  }
  await pg.evaluate(() => window.__tela({ esq: 34, dir: 0, teclado: 0, altura: 360 }));
  await pg.evaluate(() => { openChat(); window.__tela({ esq: 34, dir: 0, teclado: 190, altura: 360 }); }); await pg.waitForTimeout(250);
  const campo = await pg.evaluate(() => document.getElementById('chat-input').getBoundingClientRect().bottom);
  ok(campo <= 170, 'teclado: o campo do chat fica acima dele (' + Math.round(campo) + ' de 170)');
  await pg.evaluate(() => window.__tela({ esq: 34, dir: 0, teclado: 0, altura: 360 }));
  ok((await pg.evaluate(() => document.getElementById('chat-panel').getBoundingClientRect().height)) === 360, 'teclado fechado: o chat volta a altura toda');
  await pg.evaluate(() => { closeChat(); MP.active = false; setChatButtonVisible(false); });
  await pg.evaluate(() => { quitToMenu(); showScreen('mpjoinscreen'); document.getElementById('joinCode').focus(); window.__tela({ esq: 0, dir: 0, teclado: 200, altura: 360 }); }); await pg.waitForTimeout(300);
  const cod = await pg.evaluate(() => document.getElementById('joinCode').getBoundingClientRect().bottom);
  ok(cod <= 160, 'teclado nos menus: o campo do codigo sobe (' + Math.round(cod) + ' de 160)');
  await pg.evaluate(() => { document.activeElement.blur(); window.__tela({ esq: 0, dir: 0, teclado: 0, altura: 360 }); });
  ok((await css('#mpjoinscreen', 'transform')) === 'none', 'teclado fechado: a tela volta ao lugar');
  /* ---- minimizar ---- */
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; startGame(); zombies.length = 0; P.x += 7; });
  await pg.evaluate(() => document.dispatchEvent(new Event('pause')));
  ok(await st() === 'pause' && await pg.evaluate(() => Object.keys(localStorage).some(k => (localStorage.getItem(k) || '').length > 500)), 'minimizar pausa o solo e guarda o progresso');
  await pg.evaluate(() => document.dispatchEvent(new Event('resume'))); ok(await st() === 'pause', 'ao voltar, o jogo espera em pausa');
  await pg.evaluate(() => { document.getElementById('pausescr').classList.add('hide'); state = 'play'; MP.active = true; MP.isHost = false; document.dispatchEvent(new Event('pause')); });
  ok(await st() === 'play', 'no multiplayer a partida continua');
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); fs.rmSync(www, { recursive: true, force: true }); fs.rmSync(nm, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
})();
