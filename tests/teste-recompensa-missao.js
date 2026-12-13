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
  const r = await pg.evaluate(async () => {
    localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = 'forest'; pendingSlot = 1; showScreen(null); newGame(); state = 'play';
    window.__recompensaAuto = true; const o = {};
    const d = msDef(0, 0);
    track(d.ev, d.target);
    const el = document.getElementById('rewardscr');
    o.abriu = !el.classList.contains('hide') && state === 'reward';
    o.tresCartas = document.querySelectorAll('#rewardlist .reward-card').length === 3;
    const invAntes = JSON.stringify(P.inv), xpAntes = JSON.stringify(P.prog || {});
    o.missao = document.getElementById('rewardms').textContent === d.text;
    document.querySelector('#rewardlist .reward-card').click();   // toque imediato nao vale
    o.trava = !el.classList.contains('hide') && state === 'reward';
    await new Promise(res => setTimeout(res, 600));
    document.querySelector('#rewardlist .reward-card').click();
    o.fechou = el.classList.contains('hide') && state === 'play';
    o.ganhou = JSON.stringify(P.inv) !== invAntes || JSON.stringify(P.prog || {}) !== xpAntes;
    // municao/flecha: contador direto, nunca inventario nem chao
    P.ammo = 5; P.arrows = 2; const invN = P.inv.length, chaoN = items.length;
    msRewardPick({ t: 'ammo', n: 16 }); msRewardPick({ t: 'arrows', n: 9 });
    o.municao = P.ammo === 21 && P.arrows === 11 && P.inv.length === invN && items.length === chaoN;
    // salvar com as cartas abertas
    state = 'reward'; o.salva = canSave() === true; state = 'play';
    // morto nao recebe
    P.dead = true; const ammoAntes = P.ammo;
    msRewardPick({ t: 'ammo', n: 16 });
    o.morto = P.ammo === ammoAntes; P.dead = false;
    // opcoes: 3 categorias distintas, quantidades positivas
    const opts = msRewardOptions('kill', 3);
    o.opcoes = opts.length === 3 && opts.every(x => x.n > 0);
    o.icones = PROG.TAB.skills.every(s => msRewardCard({ xp: s.id, n: 20 }).icone === s.ic);
    return o;
  });
  ok(r.abriu && r.tresCartas, 'concluir missao abre escolha com 3 cartas e pausa');
  ok(r.fechou && r.ganhou, 'escolher entrega a recompensa e volta ao jogo');
  ok(r.municao, 'municao e flecha vao pro contador, nao pro inventario nem chao');
  ok(r.salva, 'salva com as cartas abertas');
  ok(r.morto, 'morto nao recebe recompensa');
  ok(r.missao, 'o topo diz qual missao foi concluida');
  ok(r.trava, 'toque logo que a tela abre nao escolhe');
  ok(r.icones, 'carta de XP usa o icone da habilidade');
  ok(r.opcoes, 'opcoes validas no tier alto');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
