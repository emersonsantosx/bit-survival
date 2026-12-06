/* Mapa da tela de novo jogo e direcao dos veiculos:
   - a tela de mapa sempre abre com a floresta marcada E valendo (antes o valor ficava o do ultimo mapa, ex.: neve);
   - veiculo sem esterçar anda em linha reta nos 4 mapas; um toque curto no volante vira pouco (suavizado); segurar vira o maximo.
   Uso: node tests/teste-mapa-direcao.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 700, height: 420 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; localStorage.clear(); const o = {};
    const sel = () => { const s = document.querySelector('.map-opt[data-map].selected'); return s && s.getAttribute('data-map'); };
    selectedMap = 'snow'; goMapForSlot(1); o.abre = [selectedMap, sel()];
    document.querySelector('.map-opt[data-map="snow"]').click(); o.clicou = [selectedMap, sel()];
    selectedMap = 'desert'; goMapForSlot(2); o.denovo = [selectedMap, sel()];
    // direcao
    o.reta = {}; o.toque = {}; o.segura = {}; vehicleOverlap = () => 0;   // sem obstaculos: mede so o volante
    for (const m of ['forest', 'snow', 'desert']) {
      selectedMap = m; pendingSlot = 1; showScreen(null); newGame(); zombies.length = 0; animals.length = 0; weather = 'none';
      const v = vehicles[0]; const prep = () => { v.x = P.x; v.y = P.y; v.face = 0.7; v.spd = 80; v.dying = false; v._st = 0; P.inVehicle = v; P.x = v.x; P.y = v.y; touchGas = 1; touchSteer = 0; };
      prep(); for (let i = 0; i < 120; i++) updateP(1 / 60); o.reta[m] = Math.abs(v.face - 0.7);
      prep(); touchSteer = 1; for (let i = 0; i < 6; i++) updateP(1 / 60); touchSteer = 0; for (let i = 0; i < 60; i++) updateP(1 / 60); o.toque[m] = (v.face - 0.7) * 180 / Math.PI;
      prep(); touchSteer = 1; for (let i = 0; i < 60; i++) updateP(1 / 60); o.segura[m] = (v.face - 0.7) * 180 / Math.PI;
      touchGas = 0; touchSteer = 0; P.inVehicle = null;
    }
    return o;
  });
  ok(r.abre[0] === 'forest' && r.abre[1] === 'forest', 'tela de mapa abre com a floresta marcada e valendo (mesmo vindo de neve)');
  ok(r.clicou[0] === 'snow' && r.clicou[1] === 'snow', 'clicar em outro mapa continua valendo');
  ok(r.denovo[0] === 'forest' && r.denovo[1] === 'forest', 'abrir a tela de novo volta para a floresta marcada e valendo');
  for (const m of ['forest', 'snow', 'desert']) {
    ok(r.reta[m] < 1e-9, m + ': sem esterçar o veiculo anda em linha reta');
    ok(Math.abs(r.toque[m]) > 0.5 && Math.abs(r.toque[m]) < 7, m + ': toque curto vira pouco (' + r.toque[m].toFixed(1) + ' graus)');
    ok(Math.abs(r.segura[m]) > 40, m + ': segurar o volante faz a curva (' + r.segura[m].toFixed(0) + ' graus em 1 s)');
  }
  ok(errs.length === 0, 'sem erros de JS (' + errs.join('|') + ')');
  await b.close(); console.log(bad ? '\n' + bad + ' falha(s)' : '\nTodos os testes passaram'); process.exit(bad ? 1 : 0);
})();
