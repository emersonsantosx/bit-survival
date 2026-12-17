/* Escala da interface igual em qualquer celular. O CSS foi desenhado para ~411 px de altura (S21 FE). Aparelho com mais px CSS na mesma tela fisica
   (Redmi com densidade menor, por exemplo) tem que cair no MESMO layout compacto e com os mesmos tamanhos fisicos, inclusive o que e desenhado no
   canvas (marcador de item, setas de aviso, joystick), que antes ficava gigante porque o canvas e esticado d vezes.
   Uso: node tests/teste-escala-ui.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
const UA = 'Mozilla/5.0 (Linux; Android 14; 24115RA8EG) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36';
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const medir = async (w, h, dpr) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true, userAgent: UA });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto('file://' + file); await pg.waitForTimeout(300);
    const r = await pg.evaluate(() => {
      localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = 'forest'; pendingSlot = 1; showScreen(null); newGame(); zombies = []; animals = [];
      document.getElementById('hud').classList.remove('hide'); state = 'play'; updateHud(true);
      const cls = document.documentElement.className.split(/\s+/).filter(x => /^(land|port|hle|wle)/.test(x)).sort();
      const pick = document.getElementById('pick').getBoundingClientRect();
      const css = getComputedStyle(document.documentElement).getPropertyValue('--ui').trim();
      // marcador de item: raio em px de CSS (canvas px * px de CSS por px de canvas)
      items.push({ t: 'wood', x: P.x + 8, y: P.y + 10 });
      MP.active = true; MP.connected = true; MP.conn = { open: true, send() {} };
      const errs0 = []; window.__e0 = errs0; let rad = null; const g = CanvasRenderingContext2D.prototype.arc;
      CanvasRenderingContext2D.prototype.arc = function (x, y, r, a, b2, c) { if (r === 11 && a === 0) rad = this.getTransform().a; return g.call(this, x, y, r, a, b2, c); };
      try { update(.05); render(); } catch (e) { errs0.push(e.message); }
      CanvasRenderingContext2D.prototype.arc = g;
      return { UIS, css: +css, cls, pickW: pick.width, d: dispW / W, JRcss: JR * dispW / W, badgeCss: rad == null ? null : 11 * rad * dispW / W, dispW, dispH };
    });
    r.errs = errs; await ctx.close(); return r;
  };
  const a = await medir(891, 411, 2.625);   // S21 FE: referencia
  const c = await medir(1200, 540, 2);      // mesma tela fisica, mais px de CSS (d=3)
  const e = await medir(2400, 1080, 1);     // pior caso: densidade 1
  const f = await medir(780, 360, 2);       // celular pequeno: nao muda
  ok(a.UIS === 1 && a.css === 1, 'S21 FE (411 px): escala 1, nada muda');
  ok(f.UIS > .85 && f.UIS < .9, 'celular menor que a referencia (360 px): escala encolhe junto, sem zoom (' + f.UIS + ')');
  ok(c.UIS > 1.25 && c.UIS < 1.4 && c.css === c.UIS, 'tela com 540 px de altura: escala ' + c.UIS);
  ok(e.UIS === 1.6, 'tela gigante em px de CSS: escala limitada a 1.6 (' + e.UIS + ')');
  ok(JSON.stringify(a.cls.filter(x => x !== 'hle420')) === JSON.stringify(c.cls.filter(x => x !== 'hle420')) && c.cls.includes('hle420') === a.cls.includes('hle420'),
    'aparelho maior cai no mesmo layout compacto do S21 (' + a.cls.join(' ') + ' | ' + c.cls.join(' ') + ')');
  ok(Math.abs(c.pickW / a.pickW - c.UIS) < .06, 'botao de interagir cresce na mesma proporcao da escala (' + a.pickW + ' -> ' + c.pickW + ')');
  ok(Math.abs(a.JRcss - 48) < 1 && Math.abs(c.JRcss - 48 * c.UIS) < 2 * c.d, 'joystick tem o mesmo tamanho fisico (' + a.JRcss + ' / ' + c.JRcss.toFixed(1) + ')');
  ok(a.badgeCss != null && c.badgeCss != null && Math.abs(a.badgeCss - 11) < .5 && Math.abs(c.badgeCss - 11 * c.UIS) < .8, 'marcador de item NAO fica gigante (' + a.badgeCss + ' / ' + (c.badgeCss && c.badgeCss.toFixed(1)) + ' px de CSS; antes ' + (11 * c.d).toFixed(0) + ')');
  ok(!a.errs.length && !c.errs.length && !e.errs.length, 'sem erros de script');
  // girar o celular: classes e escala acompanham
  const ctx = await b.newContext({ viewport: { width: 1200, height: 540 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA });
  const pg = await ctx.newPage(); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.setViewportSize({ width: 540, height: 1200 }); await pg.waitForTimeout(300);
  const rot = await pg.evaluate(() => document.documentElement.className);
  ok(/\bport\b/.test(rot) && !/\bland\b/.test(rot), 'ao girar para retrato a classe muda (' + rot.trim() + ')');
  await ctx.close();
  // sequencia do APK: nasce em retrato (viewport errado) e estabiliza em paisagem; a escala se corrige sozinha
  const c3 = await b.newContext({ viewport: { width: 411, height: 915 }, isMobile: true, hasTouch: true, userAgent: UA });
  await c3.addInitScript(() => { window.__emeryAuto = true; });
  const p3 = await c3.newPage(); await p3.goto('file://' + file); await p3.waitForTimeout(400);
  await p3.setViewportSize({ width: 800, height: 360 });   // gira e estabiliza menor que a referencia
  await p3.waitForTimeout(900);                            // autocorrecao confere a cada 250 ms
  const seq = await p3.evaluate(() => {
    document.getElementById('menu').classList.add('hasSave');
    const btns = [...document.querySelectorAll('#menu .menu-btn')]
      .filter(e => getComputedStyle(e).display !== 'none')
      .map(e => { const r = e.getBoundingClientRect(); return { id: e.id, top: r.top, bottom: r.bottom, left: r.left, right: r.right }; });
    return { cls: document.documentElement.className, UIS,
      fora: btns.filter(x => x.top < 0 || x.bottom > innerHeight || x.left < 0 || x.right > innerWidth).map(x => x.id),
      n: btns.length };
  });
  ok(/\bland\b/.test(seq.cls) && seq.UIS > .85 && seq.UIS < .9 && seq.n === 6 && seq.fora.length === 0,
    'nascer em retrato e estabilizar em paisagem corrige escala e botoes ' + JSON.stringify(seq));
  await c3.close();
  // menu com save (botao CONTINUAR) cabe inteiro, sem corte, nas alturas de celular testadas
  for (const [w, h] of [[915, 411], [800, 360], [640, 320], [800, 300]]) {
    const c2 = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, userAgent: UA });
    const p2 = await c2.newPage(); await p2.goto('file://' + file); await p2.waitForTimeout(300);
    const fit = await p2.evaluate(() => {
      document.getElementById('menu').classList.add('hasSave');
      document.getElementById('contSub').textContent = 'DIA 3 - FLORESTA';
      const btns = [...document.querySelectorAll('#menu .menu-btn')]
        .filter(e => getComputedStyle(e).display !== 'none')
        .map(e => { const r = e.getBoundingClientRect(); return { id: e.id, top: r.top, bottom: r.bottom, left: r.left, right: r.right }; });
      return { btns, iw: innerWidth, ih: innerHeight,
        fora: btns.filter(x => x.top < 0 || x.bottom > innerHeight || x.left < 0 || x.right > innerWidth).map(x => x.id) };
    });
    ok(fit.btns.length === 6 && fit.fora.length === 0,
      'menu com save cabe em ' + w + 'x' + h + ' (fora: ' + (fit.fora.join(',') || 'nenhum') + ')');
    await c2.close();
  }
  // print do Samsung na 1.43.2: WebView com zoom visual 1,35 (layout 915x411, area visivel 678x304).
  // Antes os botoes terminavam em x=832, fora da area visivel. Agora escala e telas seguem a area visivel.
  for (const cfgUi of [1, 1.3]) {
    const cz = await b.newContext({ viewport: { width: 915, height: 411 }, isMobile: true, hasTouch: true, userAgent: UA });
    await cz.addInitScript(u => {
      localStorage.setItem('minisurv_cfg', JSON.stringify({ ui: u, cfgv: 3 }));
      const vv = { width: 678, height: 304, scale: 1.35, offsetLeft: 0, offsetTop: 0, addEventListener() {}, removeEventListener() {} };
      Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true });
    }, cfgUi);
    const pz = await cz.newPage(); await pz.goto('file://' + file); await pz.waitForTimeout(400);
    const z = await pz.evaluate(() => {
      document.getElementById('menu').classList.add('hasSave');
      const dentro = e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= 678 && r.bottom <= 304; };
      const btns = [...document.querySelectorAll('#menu .menu-btn')].filter(e => getComputedStyle(e).display !== 'none');
      return { UIS, diag: window.__escalaDiag(), n: btns.length,
        fora: btns.filter(e => !dentro(e)).map(e => e.id),
        logoDentro: dentro(document.getElementById('logoCv')),
        splashDentro: dentro(document.getElementById('menu')) };
    });
    ok(z.n === 6 && z.fora.length === 0 && z.logoDentro && z.splashDentro && z.diag.visualScale === 1.35,
      'zoom visual 1,35 com CFG.ui=' + cfgUi + ': menu, logo e abertura cabem na area visivel ' + JSON.stringify(z));
    await cz.close();
  }
  // CFG.ui no maximo nao estoura a tela em nenhuma combinacao testada
  for (const [w, h] of [[915, 411], [800, 360], [640, 320], [800, 300], [1280, 590]]) {
    const cm = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, userAgent: UA });
    await cm.addInitScript(() => localStorage.setItem('minisurv_cfg', JSON.stringify({ ui: 1.3, cfgv: 3 })));
    const pm = await cm.newPage(); await pm.goto('file://' + file); await pm.waitForTimeout(300);
    const m = await pm.evaluate(() => {
      document.getElementById('menu').classList.add('hasSave');
      const btns = [...document.querySelectorAll('#menu .menu-btn')].filter(e => getComputedStyle(e).display !== 'none');
      return { UIS, fora: btns.filter(e => { const r = e.getBoundingClientRect();
        return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight; }).map(e => e.id) };
    });
    ok(m.fora.length === 0, 'CFG.ui=1.3 cabe em ' + w + 'x' + h + ' (UIS ' + m.UIS + ', fora: ' + (m.fora.join(',') || 'nenhum') + ')');
    await cm.close();
  }
  // RAIZ (print do Samsung na 1.43.5): WebView reporta visualViewport.width igual ao layout (915)
  // mesmo com scale 1,35. Antes o painel de Novidades comecava em x=158 (23% da area visivel de
  // 678) e terminava em x=758, fora da tela, igual ao print. A area visivel tambem sai de
  // innerWidth/scale, e nenhuma tela pode estourar a area visivel em nenhuma combinacao.
  for (const cfgUi of [1, 1.15, 1.3]) {
    const cr = await b.newContext({ viewport: { width: 915, height: 411 }, isMobile: true, hasTouch: true, userAgent: UA });
    await cr.addInitScript(u => {
      localStorage.setItem('minisurv_cfg', JSON.stringify({ ui: u, cfgv: 3 }));
      window.__emeryAuto = true; window.__novidadesAuto = true;
      const vv = { width: 915, height: 411, scale: 1.35, offsetLeft: 0, offsetTop: 0, addEventListener() {}, removeEventListener() {} };
      Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true });
    }, cfgUi);
    const pr = await cr.newPage(); await pr.goto('file://' + file); await pr.waitForTimeout(400);
    const r = await pr.evaluate(() => {
      const VW = 678, VH = 304;
      const ids = ['emerySplash','menu','newsscr','privscr','mapscreen','slotscreen','skinscreen','achscreen',
        'mpscreen','mphostscreen','mpjoinscreen','mplobby','configscreen','invscr','stashscr','craftscr',
        'rewardscr','pausescr','skillscr','deadscr','bigmap','hud'];
      const fora = [];
      for (const id of ids) {
        document.querySelectorAll('.screen,#bigmap').forEach(e => e.classList.add('hide'));
        const el = document.getElementById(id); if (!el) { fora.push(id + ':ausente'); continue; }
        el.classList.remove('hide');
        if (id === 'menu') el.classList.add('hasSave');
        const card = el.querySelector('.card,.news-card,.priv-card,.bmbox') || el;
        const c = card.getBoundingClientRect();
        if (c.left < -1 || c.top < -1 || c.right > VW + 1 || c.bottom > VH + 1)
          fora.push(id + ':' + [c.left, c.top, c.right, c.bottom].map(Math.round).join(','));
      }
      document.querySelectorAll('.screen').forEach(e => e.classList.add('hide'));
      const menu = document.getElementById('menu'); menu.classList.remove('hide');
      const btnsFora = [...document.querySelectorAll('#menu .menu-btn')]
        .filter(e => getComputedStyle(e).display !== 'none')
        .filter(e => { const r = e.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > VW || r.bottom > VH; })
        .map(e => e.id);
      menu.classList.add('hide');
      const news = document.getElementById('newsscr'); news.classList.remove('hide');
      const data = news.querySelector('.news-head small');
      const dr = data ? data.getBoundingClientRect() : null;
      return { UIS, diag: window.__escalaDiag(), fora, btnsFora,
        data: dr ? [dr.left, dr.right].map(Math.round) : null, dataTexto: data ? data.textContent : '' };
    });
    ok(r.fora.length === 0 && r.btnsFora.length === 0 && r.data && r.data[1] <= 678 && r.diag.usadoW === 678,
      'raiz do zoom com CFG.ui=' + cfgUi + ': todas as telas cabem na area visivel ' + JSON.stringify(r));
    await cr.close();
  }
  // HUD do APK com margem de camera: deslocar sem encolher empurrava a HUD para fora a direita
  // (print da partida: minimapa e botoes cortados). Com esq=32 a HUD terminava em x=947 numa tela
  // de 915. Agora a margem desloca E encolhe, e nada da HUD passa da area visivel.
  for (const [esq, dir] of [[32, 0], [0, 32], [32, 24]]) {
    const ch = await b.newContext({ viewport: { width: 915, height: 411 }, isMobile: true, hasTouch: true, userAgent: UA });
    await ch.addInitScript(() => { window.__emeryAuto = true; window.__novidadesAuto = true; });
    const ph = await ch.newPage(); await ph.goto('file://' + file); await ph.waitForTimeout(300);
    await ph.addScriptTag({ content: require('fs').readFileSync(path.join(__dirname, '..', 'android', 'app.js'), 'utf8') });
    const hud = await ph.evaluate(([e, d]) => {
      window.apkTela({ esq: e, dir: d, teclado: 0, altura: 411 });
      document.getElementById('hud').classList.remove('hide');
      const r = id => { const x = document.getElementById(id).getBoundingClientRect();
        return { left: Math.round(x.left), right: Math.round(x.right) }; };
      return { hud: r('hud'), mm: r('mm'), atk: r('atk'), diag: window.__escalaDiag() };
    }, [esq, dir]);
    ok(hud.hud.left === esq && hud.hud.right === 915 - dir && hud.mm.right <= 915 - dir && hud.atk.right <= 915 - dir
      && hud.diag.apkL === esq && hud.diag.apkR === dir,
      'HUD do APK com margem de camera esq=' + esq + ' dir=' + dir + ' cabe inteira ' + JSON.stringify(hud));
    await ch.close();
  }
  // Intermitencia: zoom visual que nasce DEPOIS da abertura, sem disparar evento nenhum
  // (reabertura com WebView reaproveitado). A vigilancia antiga expirava em 5 s, antes da
  // abertura de quase 6 s terminar, e a escala ficava a da tela errada. Agora e continua.
  const ct = await b.newContext({ viewport: { width: 915, height: 411 }, isMobile: true, hasTouch: true, userAgent: UA });
  await ct.addInitScript(() => {
    window.__emeryAuto = true; window.__novidadesAuto = true;
    window.__vv = { width: 915, height: 411, scale: 1, offsetLeft: 0, offsetTop: 0, addEventListener() {}, removeEventListener() {} };
    Object.defineProperty(window, 'visualViewport', { value: window.__vv, configurable: true });
  });
  const pt = await ct.newPage(); await pt.goto('file://' + file); await pt.waitForTimeout(5600);
  await pt.evaluate(() => { window.__vv.scale = 1.35; });   // nasce o zoom, nenhum evento dispara
  await pt.waitForTimeout(800);
  const tarde = await pt.evaluate(() => ({ diag: window.__escalaDiag(),
    menuRight: Math.round(document.getElementById('menu').getBoundingClientRect().right) }));
  ok(tarde.diag.usadoW === 678 && tarde.menuRight <= 678,
    'zoom visual tardio sem evento se corrige sozinho ' + JSON.stringify(tarde));
  await ct.close();
  await b.close(); process.exit(bad ? 1 : 0);
})();
