/* Recompensa de missao com escolha: concluir abre 3 cartas e pausa (solo); escolher entrega e volta ao jogo.
   Uso: node tests/teste-recompensa-missao.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = 'forest'; pendingSlot = 1; showScreen(null); newGame(); state = 'play';
    window.__recompensaAuto = true; const o = {};
    const d = msDef(0, 0);
    track(d.ev, d.target);
    const el = document.getElementById('rewardscr');
    o.abriu = !el.classList.contains('hide') && state === 'reward';
    o.tresCartas = document.querySelectorAll('#rewardlist .reward-card').length === 3;
    const invAntes = JSON.stringify(P.inv), xpAntes = JSON.stringify(P.prog || {});
    document.querySelector('#rewardlist .reward-card').click();
    o.fechou = el.classList.contains('hide') && state === 'play';
    o.ganhou = JSON.stringify(P.inv) !== invAntes || JSON.stringify(P.prog || {}) !== xpAntes;
    // opcoes: 3 categorias distintas, quantidades positivas
    const opts = msRewardOptions('kill', 3);
    o.opcoes = opts.length === 3 && opts.every(x => x.n > 0);
    return o;
  });
  ok(r.abriu && r.tresCartas, 'concluir missao abre escolha com 3 cartas e pausa');
  ok(r.fechou && r.ganhou, 'escolher entrega a recompensa e volta ao jogo');
  ok(r.opcoes, 'opcoes validas no tier alto');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
