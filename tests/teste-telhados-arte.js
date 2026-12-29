/* Telhados na biblia de arte (regra 5: area grande nao fica lisa). Mede janelas de 20x20 px no telhado em cache: e "lisa" a janela
   em que menos de 4% dos pixels se destacam (9 ou mais de luminancia) do tom dominante. Antes: laje quase toda lisa e, na neve, branca.
   Confere tambem: desenho estavel, sem consumir Math.random (mundo, save e multiplayer iguais) e pecas sem se sobrepor.
   Uso: node tests/teste-telhados-arte.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + file); await pg.waitForTimeout(300);
  for (const m of ['forest', 'snow', 'desert', 'city']) {
    const r = await pg.evaluate(m => {
      window.requestAnimationFrame = () => 0; localStorage.clear(); let s = 7; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
      selectedMap = m; newGame();
      const snow = m === 'snow' ? 1 : 0, o = { planos: [0, 0], inclinados: [0, 0], instavel: 0, sorteios: 0, sobre: 0, semPecas: [], comPecas: 0 };
      const seen = {};
      for (const q of blds) {
        const look = bldLook(q), k = q.type + '|' + look.shape; if (seen[k]) continue; seen[k] = 1;
        const rnd = Math.random; let usados = 0; Math.random = () => { usados++; return rnd(); };
        bldRoofBuild(q, snow); const um = q._rc.toDataURL(); bldRoofBuild(q, snow); if (um !== q._rc.toDataURL()) o.instavel++;
        Math.random = rnd; o.sorteios += usados;
        const L = q._look, M = 12 + (q._topX || 0), w = q.w + 6, h = q.h - 7, d = q._rc.getContext('2d').getImageData(M, M, w, h).data;
        const plano = L.shape === 'flat' || L.shape === 'flatStep' || L.shape === 'dome', soma = plano ? o.planos : o.inclinados;
        for (let y = 4; y + 20 <= h - 6; y += 20) for (let x = 4; x + 20 <= w - 4; x += 20) {
          const lum = []; for (let j = 0; j < 20; j++) for (let i = 0; i < 20; i++) { const p = ((y + j) * w + x + i) * 4; lum.push(.3 * d[p] + .59 * d[p + 1] + .11 * d[p + 2]); }
          const med = lum.slice().sort((a, c) => a - c)[200];
          soma[1]++; if (lum.filter(v => Math.abs(v - med) >= 9).length < 16) soma[0]++;
        }
        const ps = L._pecas || [];
        for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) { const a = ps[i], c = ps[j]; if (a[1] < c[1] + c[3] && c[1] < a[1] + a[3] && a[2] < c[2] + c[4] && c[2] < a[2] + a[4]) o.sobre++; }
        if (plano && w > 130 && h > 90 && q.type !== 'radio') { if (ps.length) o.comPecas++; else o.semPecas.push(k); }
      }
      return o;
    }, m);
    const pc = a => a[1] ? Math.round(a[0] / a[1] * 100) : 0;
    ok(pc(r.planos) <= 15, m + ': lajes com no maximo 15% de janelas lisas (' + pc(r.planos) + '%, ' + r.planos[0] + ' de ' + r.planos[1] + ')');
    ok(pc(r.inclinados) <= 15, m + ': telhados inclinados com no maximo 15% de janelas lisas (' + pc(r.inclinados) + '%, ' + r.inclinados[0] + ' de ' + r.inclinados[1] + ')');
    ok(r.comPecas > 0 && !r.semPecas.length && !r.sobre, m + ': lajes grandes com pecas, sem sobrepor (' + r.comPecas + ' com, sem: ' + r.semPecas.join(' ') + ', sobrepostas ' + r.sobre + ')');
    ok(!r.instavel && !r.sorteios, m + ': desenho estavel e sem gastar sorteio (' + r.instavel + ', ' + r.sorteios + ')');
  }
  ok(errs.length === 0, 'sem erros na pagina ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
