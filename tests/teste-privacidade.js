/* Tela de privacidade (js/55-privacidade.js): abre sozinha na primeira vez, so ACEITAR fecha (Esc nao), o aceite fica no aparelho e nao entra no backup,
   pede de novo se o texto mudar, reabre por Configuracoes > DADOS (botao vira FECHAR), fica por cima das Novidades, cabe na tela e leva a pagina da politica.
   Uso: node tests/teste-privacidade.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..');
const file = path.resolve(process.argv[2] || path.join(root, 'index.html'));
const { chromium } = require('playwright');
(async () => {
  let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const b = await chromium.launch();
  const novo = async (auto, extra) => {
    const ctx = await b.newContext({ viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true });
    await ctx.addInitScript(([a, e]) => { if (a) window.__privacidadeAuto = true; if (e) window.__novidadesAuto = true; }, [auto, extra]);
    const pg = await ctx.newPage(); pg.errs = []; pg.on('pageerror', e => pg.errs.push(e.message));
    await pg.goto('file://' + file); await pg.waitForTimeout(400);
    return pg;
  };
  const st = pg => pg.evaluate(() => ({ aberta: PRIV.aberta(), aceita: PRIV.aceita(), ok: document.getElementById('privOk').textContent,
    aviso: !document.getElementById('privAviso').hidden, chave: localStorage.getItem(PRIV.chave), novidades: NOVIDADES.aberta() }));

  /* ---- automacao: nao abre sozinha (nao cobre o menu nos outros testes) ---- */
  let pg = await novo(false, false);
  ok(!(await st(pg)).aberta, 'navegador de teste sem o interruptor: nao abre sozinha');
  await pg.context().close();

  /* ---- primeira vez ---- */
  pg = await novo(true, false);
  let r = await st(pg);
  ok(r.aberta && !r.aceita && r.ok === 'ACEITAR E JOGAR' && r.aviso, 'primeira vez: abre sozinha com o botao ACEITAR E JOGAR e o aviso de concordancia');
  const txt = await pg.evaluate(() => document.getElementById('privscr').textContent);
  ok(/aparelho/.test(txt) && /an[uú]ncios/.test(txt) && /multiplayer/i.test(txt) && /IP/.test(txt) && /desenvolvedor n[aã]o recebe/.test(txt), 'o texto diz: progresso no aparelho, sem anuncios, o que o multiplayer expoe e que o desenvolvedor nao recebe dados');
  const link = await pg.evaluate(() => { const a = document.getElementById('privLer'); return { href: a.href, alvo: a.target, rel: a.rel }; });
  const publicada = 'https://emersonsantosx.github.io/bit-survival/privacidade.html';
  ok(link.href === publicada && link.alvo === '_blank' && /noopener/.test(link.rel), 'LER A POLITICA abre a pagina publicada em outra aba');
  ok(fs.existsSync(path.join(root, 'privacidade.html')), 'a pagina privacidade.html existe no repositorio (vai para o GitHub Pages)');
  const caixa = () => pg.evaluate(() => { const c = document.querySelector('.priv-card').getBoundingClientRect(), o = document.getElementById('privOk').getBoundingClientRect(), l = document.getElementById('privLer').getBoundingClientRect();
    return { dentro: c.top >= 0 && c.bottom <= innerHeight && c.left >= 0 && c.right <= innerWidth, botoes: o.bottom <= innerHeight && l.bottom <= innerHeight && o.top >= c.top }; });
  let c = await caixa(); ok(c.dentro && c.botoes, 'cabe na tela deitada 800x360, com os botoes visiveis');
  await pg.setViewportSize({ width: 640, height: 320 });
  /* espera o layout se ajustar ao tamanho novo antes de medir (medir no susto pegava a altura antiga) */
  await pg.waitForFunction(() => { const c = document.querySelector('.priv-card').getBoundingClientRect(); return c.bottom <= innerHeight; }, null, { timeout: 5000 }).catch(() => {});
  c = await caixa(); ok(c.dentro && c.botoes, 'cabe tambem em 640x320');
  await pg.setViewportSize({ width: 800, height: 360 });
  await pg.keyboard.press('Escape');
  ok((await st(pg)).aberta, 'Esc nao pula a tela na primeira vez');
  await pg.click('#privOk');
  r = await st(pg);
  ok(!r.aberta && r.aceita && r.chave === '2026-12-12-voz', 'ACEITAR E JOGAR fecha e guarda o aceite no aparelho');
  await pg.reload(); await pg.waitForTimeout(400);
  ok(!(await st(pg)).aberta, 'ja aceita: nao abre de novo');
  const ant = await pg.evaluate(() => { localStorage.setItem(PRIV.chave, '2020-01-01'); return PRIV.aceita(); });
  await pg.reload(); await pg.waitForTimeout(400);
  ok(ant === false && (await st(pg)).aberta, 'se o texto da politica mudar (versao diferente), pede o aceite de novo');
  await pg.click('#privOk');

  /* ---- fora do backup ---- */
  const bk = await pg.evaluate(() => Object.keys(backupMontar().dados));
  ok(!bk.some(k => /privacidade/.test(k)), 'o aceite nao entra no backup dos saves');

  /* ---- reabrir pelas Configuracoes ---- */
  await pg.evaluate(() => { showScreen('configscreen'); cfgOpen('dados'); });
  await pg.click('#btnPrivacidade');
  r = await st(pg);
  ok(r.aberta && r.ok === 'FECHAR' && !r.aviso, 'em Configuracoes > DADOS o botao abre o texto de novo, com FECHAR e sem o aviso de concordancia');
  await pg.keyboard.press('Escape');
  ok(!(await st(pg)).aberta && await pg.evaluate(() => !document.getElementById('configscreen').classList.contains('hide')), 'Esc fecha e volta para as Configuracoes');
  await pg.click('#btnPrivacidade'); await pg.click('#privOk');
  ok(!(await st(pg)).aberta, 'FECHAR fecha');
  const semErro = pg.errs.length === 0; await pg.context().close();

  /* ---- por cima das Novidades ---- */
  pg = await novo(true, true);
  r = await st(pg);
  ok(r.aberta && r.novidades, 'na primeira vez de uma versao nova, a privacidade e as Novidades abrem juntas');
  const z = await pg.evaluate(() => +getComputedStyle(document.getElementById('privscr')).zIndex > +getComputedStyle(document.getElementById('newsscr')).zIndex);
  ok(z, 'a privacidade fica por cima das Novidades');
  await pg.keyboard.press('Enter');
  r = await st(pg);
  ok(!r.aberta && r.aceita && r.novidades, 'Enter aceita so a privacidade e as Novidades continuam abertas');
  await pg.keyboard.press('Enter');
  ok(!(await st(pg)).novidades, 'o segundo Enter fecha as Novidades');
  ok(semErro && pg.errs.length === 0, 'sem erros de pagina');
  await b.close();
  console.log(bad ? bad + ' falha(s)' : 'tudo certo');
  process.exit(bad ? 1 : 0);
})();
