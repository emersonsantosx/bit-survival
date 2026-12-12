/* Voz, etapa 3 (js/60): zumbis ouvem quem fala alto. Alcance pelo volume, parede abafa, fala baixa nao chama, morto nao chama,
   convidado avisa o host, pacote invalido ignorado e o botao avisa em vermelho. O nivel do microfone e escrito direto (sem microfone).
   Uso: node tests/teste-voz-zumbis.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 844, height: 390 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const R = await pg.evaluate(async () => {
    const espera = ms => new Promise(r => setTimeout(r, ms));
    localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; startGame();
    await espera(300);
    window.requestAnimationFrame = () => 0; await espera(100);   // mundo parado: so o barulho mexe nos zumbis
    blds.length = 0; window.playerWallBlocks = () => false;
    const o = {};
    const poe = (...dist) => { zombies.length = 0; for (const d of dist) { spawnZ(P.x + d, P.y, 0); const z = zombies[zombies.length - 1]; z.x = P.x + d; z.y = P.y; z.alert = 0; } return zombies.slice(); };
    const ouviu = z => z.map(q => q.alert > 0 ? 1 : 0).join('');
    let z = poe(60, 150, 250, 500); VOZREDE.ruido(P.x, P.y, 0); o.alto = ouviu(z);
    z = poe(60, 200, 300); VOZREDE.ruido(P.x, P.y, 1); o.grito = ouviu(z); o.tempo = z[0].alert;
    window.playerWallBlocks = () => true;
    z = poe(60, 190); VOZREDE.ruido(P.x, P.y, 1); o.parede = ouviu(z);
    window.playerWallBlocks = () => false;
    z = poe(60); VOZREDE.ruido(NaN, P.y, 1); VOZREDE.ruido(P.x, P.y, 'x'); o.lixo = ouviu(z);

    /* o proprio host falando */
    MP.active = true; MP.gameStarted = true; MP.isHost = true; setChatButtonVisible(true);
    const fala = async (nivel, ms) => { VOZ.aoVivo = nivel > 0; VOZ.nivel = nivel; await espera(ms); };
    z = poe(60); await fala(.6, 900); o.baixo = ouviu(z);
    z = poe(60); await fala(.9, 120); await fala(0, 500); o.estalo = ouviu(z);
    z = poe(60); await fala(.9, 900); o.host = ouviu(z);
    vozPintarNivel(); o.vermelho = document.getElementById('bmic').classList.contains('alto');
    await fala(.5, 100); vozPintarNivel(); o.normal = !document.getElementById('bmic').classList.contains('alto');
    await fala(0, 600);
    P.dead = true; z = poe(60); await fala(.9, 900); o.morto = ouviu(z); P.dead = false; await fala(0, 600);

    /* convidado: nao mexe nos zumbis, avisa o host */
    MP.isHost = false; MP.netId = 'g1'; MP.connected = true; const env = [];
    MP.conn = { open: true, send: m => env.push(m), close() {} };
    z = poe(60); await fala(.99, 1500); await fala(0, 600);
    const ev = env.filter(m => m.type === 'evt' && m.kind === 'vozRuido');
    o.local = ouviu(z); o.avisos = ev.length; o.dado = ev[0] && ev[0].data; o.pos = [Math.round(P.x), Math.round(P.y)];
    /* host recebendo o aviso: ouve e nao repassa aos outros convidados */
    MP.conn = null; MP.isHost = true; const rep = [];
    MP.conns = { g1: { open: true, _netId: 'g1', send() {} }, g2: { open: true, _netId: 'g2', send: m => rep.push(m) } };
    z = poe(60);
    handleNetData({ type: 'evt', kind: 'vozRuido', data: { x: P.x, y: P.y, f: 1 } }, true, MP.conns.g1);
    o.recebido = ouviu(z); o.repasse = rep.filter(m => m.kind === 'vozRuido').length;
    return o;
  });
  ok(R.alto === '1000', 'falando alto: so o zumbi perto ouve (' + R.alto + ')');
  ok(R.grito === '110' && R.tempo === 5, 'gritando alcanca mais longe, com atracao curta (' + R.grito + ', ' + R.tempo + ' s)');
  ok(R.parede === '10', 'parede no meio abafa: so quem esta bem perto ouve (' + R.parede + ')');
  ok(R.lixo === '0', 'pacote invalido e ignorado');
  ok(R.baixo === '0', 'conversa em volume normal nao atrai');
  ok(R.estalo === '0', 'um estalo curto nao atrai');
  ok(R.host === '1', 'o host falando alto atrai');
  ok(R.vermelho && R.normal, 'o botao do microfone fica vermelho so na fala alta');
  ok(R.morto === '0', 'morto nao atrai');
  ok(R.local === '0' && R.avisos >= 2 && R.avisos <= 4, 'convidado so avisa o host, sem encher a rede (' + R.avisos + ' avisos em 1,5 s)');
  ok(R.dado && R.dado.x === R.pos[0] && R.dado.y === R.pos[1] && R.dado.f === 1, 'o aviso leva a posicao e a forca');
  ok(R.recebido === '1' && R.repasse === 0, 'o host ouve o aviso e nao repassa aos outros');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? '\n' + bad + ' falha(s)' : '\nTodos os testes passaram'); process.exit(bad ? 1 : 0);
})();
