/* HUD alinhada a biblia de arte:
   - todo icone da HUD, do inventario e do veiculo usa o MESMO pixel de arte (--hu), sem fracao;
   - na tela de referencia o pixel da HUD tem o tamanho do pixel do mundo (em tela pequena a interface encolhe, o mundo nao);
   - textos da HUD na fonte pixel, todos com o mesmo tamanho de pixel (--su);
   - icones com luz (mais tons que o desenho chapado) sem mexer no desenho usado no mundo;
   - nada se sobrepoe nas telas de celular.
   Uso: node tests/teste-hud-arte.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  for (const [w, h] of [[875, 403], [844, 390], [740, 340], [932, 430]]) {
    const t = w + 'x' + h;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto('file://' + file); await pg.waitForTimeout(300);
    await pg.evaluate(() => {
      window.requestAnimationFrame = () => 0; localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; showScreen(null); newGame();
      P.pack = true; P.torch = true;
      for (const [k, n] of [['bandage', 3], ['wood', 19], ['water', 20], ['axe', 1], ['pistol', 1], ['apple', 4]]) addItem(k, n);
      $('hud').classList.remove('hide'); state = 'play'; updateHud(true); toast('Clima limpo'); setChatButtonVisible(true);
      $('veh-hud').classList.remove('hide');
    });
    await pg.waitForTimeout(200);
    const r = await pg.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.querySelectorAll('img.pxi')].map(i => i.decode().catch(() => 0)));
      const cs = getComputedStyle(document.documentElement), hu = parseFloat(cs.getPropertyValue('--hu')), su = parseFloat(cs.getPropertyValue('--su'));
      const fora = [], vistos = [];
      for (const i of document.querySelectorAll('#hud img.pxi, #top img.pxi, #missions img.pxi')) {
        const q = i.getBoundingClientRect(); if (!q.width) continue; vistos.push(i);
        const kx = q.width / i.naturalWidth, ky = q.height / i.naturalHeight;
        if (Math.abs(kx - hu) > .06 || Math.abs(ky - hu) > .06) fora.push((i.closest('[id]') || {}).id + ' ' + kx.toFixed(2));
      }
      const fontes = {};
      for (const s of ['#missions .ms-row', '#missions .ms-row b', '#clk', '#toast', '#wpn', '#inv .slot .count', '#bpack b']) {
        const e = document.querySelector(s); if (!e) { fontes[s] = 'ausente'; continue; }
        const c = getComputedStyle(e); fontes[s] = [c.fontFamily.indexOf('BitHUD') >= 0, +(parseFloat(c.fontSize) / 10).toFixed(3)];
      }
      const tons = n => {
        const d = pxData(n), img = new Image(); img.src = pxIcon(n, 2).match(/src="([^"]+)"/)[1];
        return img.decode().then(() => {
          const conta = (el, W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(el, 0, 0); const px = g.getImageData(0, 0, W, H).data, s = new Set(); for (let k = 0; k < px.length; k += 4) if (px[k + 3]) s.add(px[k] + ',' + px[k + 1] + ',' + px[k + 2]); return s.size; };
          return [conta(pxCanvas(n), d.w, d.h), conta(img, img.naturalWidth, img.naturalHeight)];
        });
      };
      const R = e => { const q = document.querySelector(e).getBoundingClientRect(); return q; };
      const barras = R('#bars'), inv = R('#inv'), mis = R('#missions'), tst = R('#toast');
      const slots = [...document.querySelectorAll('#inv .slot')].filter(s => { const i = s.querySelector('img'); if (!i) return false; const a = i.getBoundingClientRect(), q = s.getBoundingClientRect(); return a.left < q.left || a.right > q.right || a.top < q.top || a.bottom > q.bottom; }).length;
      return { hu, su, Z: Z, UIS, n: vistos.length, fora, fontes, coracao: await tons('heart'), mao: await tons('c_hand'), barrasInv: barras.bottom <= inv.top + .5, toastMis: tst.right <= mis.left + .5, slots, relogio: $('clk').textContent, bolinha: document.fonts.check('10px BitHUD', '•') };
    });
    ok(r.n >= 18, t + ': icones visiveis medidos (' + r.n + ')');
    ok(r.fora.length === 0, t + ': todo icone com o mesmo pixel de arte' + (r.fora.length ? ': ' + r.fora.join(', ') : ''));
    if (r.UIS >= .95) ok(Math.abs(r.hu - r.Z) <= .26, t + ': pixel da HUD (' + r.hu + ') do tamanho do pixel do mundo (' + r.Z + ')');
    const fs = Object.entries(r.fontes);
    ok(fs.every(([, v]) => v[0] === true), t + ': textos na fonte pixel ' + fs.filter(([, v]) => v[0] !== true).map(x => x[0]));
    ok(fs.every(([, v]) => Math.abs(v[1] - r.su) < .01), t + ': um so tamanho de pixel no texto ' + fs.filter(([, v]) => Math.abs(v[1] - r.su) >= .01).map(x => x[0] + '=' + x[1][1]));
    ok(r.coracao[1] > r.coracao[0] && r.mao[1] > r.mao[0], t + ': icones com luz (coracao ' + r.coracao + ', mao ' + r.mao + ' tons)');
    ok(r.barrasInv, t + ': barras nao encostam no inventario');
    ok(r.toastMis, t + ': aviso do topo nao cobre os objetivos');
    ok(r.slots === 0, t + ': icone cabe dentro do quadro do inventario (' + r.slots + ' fora)');
    ok(errs.length === 0, t + ': sem erros de JS' + (errs.length ? ': ' + errs[0] : ''));
    await ctx.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
