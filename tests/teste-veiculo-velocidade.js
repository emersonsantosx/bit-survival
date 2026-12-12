/* Velocidade dos veiculos: topos na ordem combinada (moto de neve > carro > buggy > quadriciclo),
   no terreno de casa todo mundo passa da corrida do jogador (78), o carater de cada um se mantem
   (buggy rei da areia, quadriciclo da grama, moto de neve ruim no seco, carro rei do asfalto)
   e a re nao e mais lenta que andar. Invariantes, nao valores exatos.
   Uso: node tests/teste-veiculo-velocidade.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    const vel = (k, t) => VEH[k].top * VEH[k].terr[t];
    return {
      topos: [VEH.sled.top, VEH.car.top, VEH.buggy.top, VEH.atv.top],
      casa: { carRoad: vel('car', 'road'), carLot: vel('car', 'lot'), atvGrass: vel('atv', 'grass'), atvRoad: vel('atv', 'road'), sledSnow: vel('sled', 'snow'), sledIcy: vel('sled', 'icy'), buggySand: vel('buggy', 'sand'), buggyRoad: vel('buggy', 'road') },
      asfalto: [vel('car', 'road'), vel('buggy', 'road'), vel('car', 'lot'), vel('buggy', 'lot')],
      areia: [vel('buggy', 'sand'), vel('car', 'sand')],
      grama: [vel('atv', 'grass'), vel('car', 'grass')],
      neve: [vel('sled', 'snow'), vel('atv', 'snow'), vel('buggy', 'snow'), vel('car', 'snow')],
      seco: [vel('sled', 'road'), vel('atv', 'road')],
      re: [VEH.car.rev, VEH.atv.rev, VEH.buggy.rev, VEH.sled.rev]
    };
  });
  const [sled, car, buggy, atv] = r.topos;
  ok(sled > car && car > buggy && buggy > atv, 'topos na ordem: moto de neve > carro > buggy > quadriciclo (' + r.topos.join(' > ') + ')');
  ok(Object.values(r.casa).every(v => v > 78), 'no terreno de casa, todos passam da corrida (78): ' + Object.entries(r.casa).map(([k, v]) => k + ' ' + Math.round(v)).join(', '));
  ok(r.asfalto[0] > r.asfalto[1] && r.asfalto[2] > r.asfalto[3], 'carro mais rapido que buggy no asfalto (rua ' + Math.round(r.asfalto[0]) + 'x' + Math.round(r.asfalto[1]) + ', lote ' + Math.round(r.asfalto[2]) + 'x' + Math.round(r.asfalto[3]) + ')');
  ok(r.areia[0] > r.areia[1] && r.grama[0] > r.grama[1], 'buggy rei da areia, quadriciclo rei da grama');
  ok(r.neve[0] > r.neve[1] && r.neve[1] > r.neve[2] && r.neve[2] > r.neve[3], 'na neve: moto de neve > quadriciclo > buggy > carro (' + r.neve.map(Math.round).join(' > ') + ')');
  ok(r.seco[0] < r.seco[1] && r.seco[0] < 78, 'moto de neve continua ruim no seco (' + Math.round(r.seco[0]) + ' na rua)');
  ok(r.re.slice(0, 3).every(v => v <= -40) && r.re[3] <= -30 && r.re[3] > r.re[0], 're em ritmo de andar ou melhor, moto de neve mais lenta de re (' + r.re.join(', ') + ')');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
