/* Notas de atualizacao (js/43-novidades.js): versao igual no jogo, config.xml e package.json; abre sozinha uma vez por versao;
   botao da versao no menu reabre; versoes anteriores recolhidas; cabe na tela com rolagem; botao nao encobre o menu.
   Uso: node tests/teste-novidades.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..');
const file = path.resolve(process.argv[2] || path.join(root, 'index.html'));
const { chromium } = require('playwright');
(async () => {
  let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { window.__novidadesAuto = true; });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + file); await pg.waitForTimeout(400);
  const estado = () => pg.evaluate(() => ({ aberta: NOVIDADES.aberta(), v: GAME_VERSION, vers: NOVIDADES.notas.map(n => n.v),
    abertas: document.querySelectorAll('.news-ver.open').length, blocos: document.querySelectorAll('.news-ver').length,
    botao: document.querySelector('#btnNews b').textContent }));
  let r = await estado();
  const cfg = fs.readFileSync(path.join(root, 'config.xml'), 'utf8').match(/<widget[^>]* version="([^"]+)"/)[1];
  const pkg = require('../package.json').version;
  ok(r.v === cfg && r.v === pkg, 'mesma versao no jogo, config.xml e package.json (' + [r.v, cfg, pkg].join(', ') + ')');
  const refs = [...fs.readFileSync(file, 'utf8').matchAll(/(?:src|href)="(?:css|js)\/[^"]*"/g)].map(m => m[0]);
  ok(refs.length > 40 && refs.every(x => x.endsWith('?v=' + r.v + '"')), 'todo css/ e js/ do index.html leva ?v=' + r.v + ' (' + refs.length + ')');
  const num = v => v.split('.').reduce((a, n) => a * 1000 + +n, 0);
  ok(r.vers.every((v, i) => /^\d+\.\d+\.\d+$/.test(v) && (!i || num(v) < num(r.vers[i - 1]))), 'versoes no formato X.Y.Z, da mais nova para a mais antiga');
  ok(r.aberta && r.blocos === r.vers.length && r.abertas === 1, 'na primeira entrada abre sozinha, so com a versao atual expandida');
  ok(r.botao === 'v' + r.v, 'o menu mostra a versao atual');
  const caixa = () => pg.evaluate(() => { const c = document.querySelector('.news-card').getBoundingClientRect(), f = document.getElementById('newsClose').getBoundingClientRect();
    return { dentro: c.top >= 0 && c.bottom <= innerHeight && c.left >= 0 && c.right <= innerWidth, fechar: f.top >= 0 && f.bottom <= innerHeight }; });
  let c = await caixa(); ok(c.dentro && c.fechar, 'o painel e o botao CONTINUAR cabem na tela');
  await pg.click('.news-ver:last-child .news-head');
  await pg.click('.news-ver:nth-child(2) .news-head');
  ok((await estado()).abertas === 3, 'tocar numa versao anterior mostra as notas dela');
  const rol = await pg.evaluate(() => { const l = document.getElementById('newsList'); l.scrollTop = 9999; return l.scrollTop > 0; });
  c = await caixa(); ok(rol && c.fechar, 'a lista rola e o botao continua visivel');
  await pg.click('#newsClose');
  ok(!(await estado()).aberta, 'CONTINUAR fecha');
  await pg.reload(); await pg.waitForTimeout(400);
  ok(!(await estado()).aberta, 'ja vista: nao abre de novo');
  const livre = await pg.evaluate(() => { const a = document.getElementById('btnNews').getBoundingClientRect();
    return [...document.querySelectorAll('#menu .card button, #menu .card canvas, #menu .card p')].every(e => { const q = e.getBoundingClientRect();
      return !q.width || q.right <= a.left || q.left >= a.right || q.bottom <= a.top || q.top >= a.bottom; }); });
  ok(livre, 'o botao da versao nao encobre o menu');
  await pg.click('#btnNews'); r = await estado();
  ok(r.aberta && r.abertas === 1, 'o botao da versao reabre, de novo so com a atual expandida');
  await pg.keyboard.press('Escape'); ok(!(await estado()).aberta, 'Esc fecha no computador');
  await pg.evaluate(() => localStorage.setItem('minisurv_novidades', '1.1.0'));
  await pg.reload(); await pg.waitForTimeout(400);
  ok((await estado()).aberta, 'depois de uma atualizacao abre de novo');
  ok(errs.length === 0, 'sem erros de JS (' + errs.join(' | ') + ')');
  await b.close(); console.log(bad ? '\n' + bad + ' falha(s)' : '\nTodos os testes passaram'); process.exit(bad ? 1 : 0);
})();
