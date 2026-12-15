/* Conquista desbloqueada tem aviso proprio, com trofeu, sem se misturar com o aviso comum; varias seguidas entram na fila.
   Uso: node tests/teste-aviso-conquista.js [caminho/index.html] */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const errs = [];
  for (const vp of [{ width: 844, height: 390 }, { width: 640, height: 360 }]) {
    const pg = await (await b.newContext({ viewport: vp })).newPage(); pg.on('pageerror', e => errs.push(e.message));
    await pg.goto('file://' + file); await pg.waitForTimeout(300);
    await pg.evaluate(() => { localStorage.clear(); window.__privacidadeAuto = false; selectedMap = 'forest'; pendingSlot = 1; startGame(); zombies.length = 0; });
    await pg.waitForTimeout(500);
    await pg.evaluate(() => { achAviso('Primeiro Sangue'); achAviso('Fogo Aceso'); toast('Chegue mais perto'); });
    await pg.waitForTimeout(600);
    const r = await pg.evaluate(() => {
      const a = document.getElementById('achv'), t = document.getElementById('toast'), ra = a.getBoundingClientRect(), rt = t.getBoundingClientRect();
      const perto = [...document.querySelectorAll('#missions > *, #mm, #stat, .tbtns button')].filter(e => e.offsetWidth).map(e => e.getBoundingClientRect());
      return { alt: ra.height, larg: ra.width, texto: a.textContent, icone: !!a.querySelector('img.pxi'), vis: getComputedStyle(a).visibility, comum: t.textContent, sobre: rt.top < ra.bottom, dentro: ra.left >= 0 && ra.right <= innerWidth,
        cobre: perto.filter(q => q.left < ra.right && q.right > ra.left && q.top < ra.bottom && q.bottom > ra.top).length };
    });
    const tag = vp.width + 'x' + vp.height + ': ';
    ok(r.vis === 'visible' && r.icone && /Conquista desbloqueada/.test(r.texto) && /Primeiro Sangue/.test(r.texto), tag + 'aviso de conquista com trofeu e nome');
    ok(r.comum === 'Chegue mais perto' && !r.sobre, tag + 'o aviso comum aparece abaixo, sem tampar nem substituir');
    ok(r.alt > 20 && r.larg > 100 && r.dentro && r.cobre === 0, tag + 'cabe na tela sem cobrir missoes, mapa e botoes (' + r.cobre + ')');
    await pg.waitForTimeout(3600);
    const seg = await pg.evaluate(() => document.getElementById('achv').textContent);
    ok(/Fogo Aceso/.test(seg), tag + 'a segunda conquista entra depois da primeira');
    await pg.waitForTimeout(3800);
    const fim = await pg.evaluate(() => ({ v: getComputedStyle(document.getElementById('achv')).visibility, h: document.documentElement.style.getPropertyValue('--achh') }));
    ok(fim.v === 'hidden' && fim.h === '0px', tag + 'some sozinho e devolve o lugar');
    if (vp.width === 844 && process.env.SHOT) { await pg.evaluate(() => achAviso('Primeiro Sangue')); await pg.waitForTimeout(600); await pg.screenshot({ path: process.env.SHOT }); }
  }
  const usa = await (await b.newContext()).newPage(); await usa.goto('file://' + file); await usa.waitForTimeout(300);
  const via = await usa.evaluate(async () => { localStorage.clear(); let n = null; window.achAviso = x => { n = x; }; ACHD = { u: {}, s: {} }; achStat('kill', 1); await new Promise(r => setTimeout(r, 600)); return n; });
  ok(via === 'Primeiro Sangue', 'desbloquear uma conquista chama o aviso proprio');
  ok(errs.length === 0, 'sem erros de JS (' + errs.join('|') + ')');
  await b.close(); console.log(bad ? '\n' + bad + ' falha(s)' : '\nTodos os testes passaram'); process.exit(bad ? 1 : 0);
})();
