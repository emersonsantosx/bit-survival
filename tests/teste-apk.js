/* App Android (tools/preparar-apk.js + ponte/app.js), simulado no navegador com uma ponte falsa do Capacitor:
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
  const capCfg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'capacitor.config.json'), 'utf8'));
  ok(capCfg.appName === 'Bit Survival' && capCfg.appId === 'com.bitsurvival.game' && capCfg.webDir === 'www', 'Capacitor: nome "Bit Survival", pacote com.bitsurvival.game e pasta www');
  ok(capCfg.server.androidScheme === 'https' && capCfg.server.hostname === 'localhost', 'a origem continua https://localhost, a mesma do Cordova: o save sobrevive a atualizacao por cima');
  ok(capCfg.plugins && capCfg.plugins.SystemBars && capCfg.plugins.SystemBars.hidden === true &&
     capCfg.plugins.SystemBars.insetsHandling === 'disable',
     'Capacitor: barras do sistema escondidas e sem tratamento de insets proprio (quem cuida e o plugin BitApp)');
  ok(!fs.existsSync(path.join(__dirname, '..', 'config.xml')), 'o config.xml do Cordova saiu');
  const url = fs.readFileSync(path.join(__dirname, '..', 'js', '12-crafting-multiplayer.js'), 'utf8').match(/peerjs@([\d.]+)\//)[1];
  const wf = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'build.yml'), 'utf8');
  ok(wf.includes('peerjs@' + url), 'o app usa a mesma versao do PeerJS que o link (' + url + ')');
  /* ---- Play Store: API 36, AAB assinado, e-mail e politica de privacidade ---- */
  ok(/npx cap sync android/.test(wf) && wf.includes("targetSdkVersion:'36'") && wf.includes('platforms;android-37'), 'o workflow sincroniza o Capacitor, compila contra a API 37 e confere o alvo API 36 no APK');
  const variaveis = fs.readFileSync(path.join(__dirname, '..', 'android', 'variables.gradle'), 'utf8');
  ok(/targetSdkVersion = 36/.test(variaveis) && /compileSdkVersion = 37/.test(variaveis), 'alvo API 36 (Android 16), compilando contra a 37');
  ok(wf.includes('gradlew bundleRelease') && wf.includes('tools/assinar-aab.sh') && /-aab\b/.test(wf), 'o workflow gera, assina e guarda o AAB');
  const aab = fs.readFileSync(path.join(__dirname, '..', 'tools', 'assinar-aab.sh'), 'utf8');
  ok(aab.includes('-storepass:env CHAVE_SENHA') && !/-(store|key)pass\s+[^\s]/.test(aab) && aab.includes('assinatura.sha256') && /saida nao/.test(aab), 'o AAB so e assinado com a chave fixa dos segredos (nunca temporaria) e a senha nunca vai na linha de comando');
  const estilos = fs.readFileSync(path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res', 'values', 'styles.xml'), 'utf8');
  ok(estilos.includes('android:windowSplashScreenBackground">#FFFFFF<') && estilos.includes('android:windowSplashScreenIconBackgroundColor">#FFFFFF<') && estilos.includes('android:windowBackground">#FFFFFF<'), 'splash do sistema com fundo branco, emendando na abertura emery.');
  const splashIcon = fs.readFileSync(path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res', 'drawable', 'transparente.xml'), 'utf8');
  ok(estilos.includes('android:windowSplashScreenAnimatedIcon">@drawable/transparente<') && splashIcon.includes('android:fillColor="#00000000"'), 'splash do sistema sem icone: vetor transparente');
  const bitApp = fs.readFileSync(path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'java', 'com', 'bitsurvival', 'game', 'BitAppPlugin.java'), 'utf8');
  ok(bitApp.includes('setSupportZoom(false)') && bitApp.includes('setBuiltInZoomControls(false)') &&
     bitApp.includes('setInitialScale(100)') && bitApp.includes('setTextZoom(100)'),
     'plugin Android trava o zoom do WebView: escala inicial 100, sem zoom de gesto nem de texto');
  ok(bitApp.includes('setMediaPlaybackRequiresUserGesture(false)'), 'o som da abertura toca sem toque na tela');
  ok(bitApp.includes('setLayoutAlgorithm(WebSettings.LayoutAlgorithm.NORMAL)'),
     'plugin Android desliga a inflacao automatica de texto do WebView, igual ao Cordova (fonte na altura certa)');
  ok(bitApp.includes('WindowInsetsControllerCompat') && bitApp.includes('hide(WindowInsetsCompat.Type.systemBars())') &&
     bitApp.includes('BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE') && !bitApp.includes('setSystemUiVisibility'),
     'plugin Android esconde as barras pelo WindowInsetsController (as flags antigas sao no-op no alvo API 36)');
  ok(app('css/fonte-hud.css').includes('font-family:"BitHUD"') && app('css/fonte-hud.css').includes('font-family:"BitHUDChat"') &&
     app('css/fonte-hud.css').includes('data:font/woff;base64,'),
     'as fontes pixel BitHUD e BitHUDChat vao embutidas no app');
  const ponteCss = app('js/apk.js');
  ok(ponteCss.includes('width:calc(var(--vvw,100vw) - var(--apk-l) - var(--apk-r))') && ponteCss.includes('text-size-adjust:100%'),
     'ponte: a HUD desconta as margens da camera da largura e o texto nao infla');
  const manifesto = fs.readFileSync(path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'AndroidManifest.xml'), 'utf8');
  ok(manifesto.includes('android:appCategory="game"'), 'o app se declara jogo (Android 16 ignora a trava de orientacao em tablets, menos em jogos)');
  ok(manifesto.includes('android:screenOrientation="sensorLandscape"'), 'paisagem travada nos dois lados');
  for (const perm of ['INTERNET', 'ACCESS_NETWORK_STATE', 'VIBRATE', 'RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS']) {
    ok(manifesto.includes('android.permission.' + perm), 'permissao declarada: ' + perm);
  }
  const priv = fs.readFileSync(path.join(__dirname, '..', 'privacidade.html'), 'utf8');
  const email = (priv.match(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i) || [])[0] || '';
  ok(priv.includes('lang="pt-BR"') && /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email) && !/example\.com/.test(priv) && !/<script|<link[^>]*href="https?:/i.test(priv), 'politica de privacidade: pagina propria, com e-mail de contato real (' + email + ') e sem carregar nada de fora');
  ok(/PeerJS/.test(priv) && /STUN/.test(priv) && /TURN/.test(priv) && /package\.json/.test(priv) && /Vibra/.test(priv) && /an[uú]ncios/i.test(priv), 'a politica cita o que o jogo usa da internet (PeerJS, STUN, TURN, versao), a vibracao e a ausencia de anuncios');
  /* ponte falsa do Capacitor, no formato da de verdade: entra antes do js/apk.js, como no app */
  const ponteFalsa = `<script>window.__saiu=0;window.__plug=[];window.__eventos={};
    window.Capacitor={Plugins:{
      App:{addListener:(n,fn)=>{window.__eventos[n]=fn;},exitApp:()=>window.__saiu++},
      BitApp:{addListener:(n,fn)=>{window.__tela=fn;},observar:()=>{window.__plug.push('BitApp.observar');return Promise.resolve();},salvar:()=>Promise.resolve()}
    }};</script>`;
  fs.writeFileSync(path.join(www, 'index.html'), app('index.html').replace('<script src="js/apk.js"></script>', ponteFalsa + '\n<script src="js/apk.js"></script>'));
  ok(!/cordova\.js|apk\.js/.test(fs.readFileSync(file, 'utf8')), 'o link do jogo nao carrega nada do app');
  const b = await chromium.launch();
  const ctxOpt = { viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true };
  const pg = await (await b.newContext(ctxOpt)).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + path.join(www, 'index.html')); await pg.waitForTimeout(500);
  const voltar = () => pg.evaluate(() => window.__eventos.backButton());
  const vis = id => pg.evaluate(id => !document.getElementById(id).classList.contains('hide'), id);
  const css = (q, p) => pg.evaluate(([q, p]) => getComputedStyle(document.querySelector(q))[p], [q, p]);
  ok((await pg.evaluate(() => window.__plug.join())) === 'BitApp.observar', 'o jogo pede ao Android os dados da camera e do teclado');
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
  await pg.evaluate(() => { document.getElementById('missions').innerHTML = '<div class="ms-row">Teste 0/1</div>'; window.__tela({ esq: 46, dir: 20, teclado: 0, altura: 360 }); });
  const hud = await pg.evaluate(() => { const r = e => document.querySelector(e).getBoundingClientRect(); return { slot: r('#inv .slot').left, jogo: r('#game').left, larg: r('#game').width, msgs: r('#chat-msgs').left,
     hudDir: r('#hud').right, topoDir: r('#top').right, mmDir: r('#mm').right, atkDir: r('#atk').right, missDir: r('#missions').right }; });
  ok(hud.slot >= 46 && hud.jogo === 0 && hud.larg === 800, 'camera: a HUD se afasta (' + Math.round(hud.slot) + ' px) e o jogo continua na tela toda');
  ok(hud.hudDir <= 780 && hud.topoDir <= 780 && hud.mmDir <= 780 && hud.atkDir <= 780 && hud.missDir <= 780,
     'camera dos dois lados: HUD, minimapa, missoes e botoes cabem na area visivel (' +
     [hud.hudDir, hud.topoDir, hud.mmDir, hud.atkDir, hud.missDir].map(v => Math.round(v)).join('/') + ' de 780)');
  const fontes = await pg.evaluate(() => { NOVIDADES.abrir(); const f = e => getComputedStyle(document.querySelector(e)).fontFamily;
     return { titulo: f('.news-card h2'), cabeca: f('.news-head'), corpo: f('.news-body li'), missao: f('#missions .ms-row'),
      ajuste: getComputedStyle(document.documentElement).webkitTextSizeAdjust || getComputedStyle(document.documentElement).textSizeAdjust }; });
  ok(/Press Start 2P/.test(fontes.titulo) && /Press Start 2P/.test(fontes.cabeca) && /Courier New/.test(fontes.corpo) && /Courier New/.test(fontes.missao),
     'fontes computadas das telas e das missoes sao as do jogo (' + fontes.titulo + ' / ' + fontes.corpo + ')');
  await pg.evaluate(() => NOVIDADES.fechar());
  await pg.evaluate(() => { openChat(); window.__tela({ esq: 46, dir: 20, teclado: 190, altura: 360 }); }); await pg.waitForTimeout(250);
  const campo = await pg.evaluate(() => document.getElementById('chat-input').getBoundingClientRect().bottom);
  ok(campo <= 170, 'teclado: o campo do chat fica acima dele (' + Math.round(campo) + ' de 170)');
  await pg.evaluate(() => window.__tela({ esq: 46, dir: 20, teclado: 0, altura: 360 }));
  ok((await pg.evaluate(() => document.getElementById('chat-panel').getBoundingClientRect().height)) === 360, 'teclado fechado: o chat volta a altura toda');
  await pg.evaluate(() => { closeChat(); MP.active = false; setChatButtonVisible(false); });
  await pg.evaluate(() => { quitToMenu(); showScreen('mpjoinscreen'); document.getElementById('joinCode').focus(); window.__tela({ esq: 0, dir: 0, teclado: 200, altura: 360 }); }); await pg.waitForTimeout(300);
  const cod = await pg.evaluate(() => document.getElementById('joinCode').getBoundingClientRect().bottom);
  ok(cod <= 160, 'teclado nos menus: o campo do codigo sobe (' + Math.round(cod) + ' de 160)');
  await pg.evaluate(() => { document.activeElement.blur(); window.__tela({ esq: 0, dir: 0, teclado: 0, altura: 360 }); });
  ok((await css('#mpjoinscreen', 'transform')) === 'none', 'teclado fechado: a tela volta ao lugar');
  /* ---- minimizar ---- */
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; startGame(); zombies.length = 0; P.x += 7; });
  await pg.evaluate(() => window.__eventos.pause());
  ok(await st() === 'pause' && await pg.evaluate(() => Object.keys(localStorage).some(k => (localStorage.getItem(k) || '').length > 500)), 'minimizar pausa o solo e guarda o progresso');
  await pg.evaluate(() => window.__eventos.resume()); ok(await st() === 'pause', 'ao voltar, o jogo espera em pausa');
  await pg.evaluate(() => { document.getElementById('pausescr').classList.add('hide'); state = 'play'; MP.active = true; MP.isHost = false; window.__eventos.pause(); });
  ok(await st() === 'play', 'no multiplayer a partida continua');
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); fs.rmSync(www, { recursive: true, force: true }); fs.rmSync(nm, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
})();
