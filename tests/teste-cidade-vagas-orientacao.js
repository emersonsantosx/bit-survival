/* Vagas das lojas da cidade: sao verticais (o carro entra de ponta, de frente para a loja), cabem o carro (largura 15, comprimento 28),
   nao tem poste, lixeira, hidrante, bicicleta nem arvore no meio, e todo carro que estaciona numa vaga fica dentro dela, em pe e no meio.
   Uso: node tests/teste-cidade-vagas-orientacao.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    const o = { mundos: 0, vagas: 0, curtas: 0, tortas: 0, ocupadas: 0, deitados: 0, emPe: 0, fora: 0, foraDoMeio: 0, vagaVaziaComCarroTorto: 0, veiculosFrente: 0 };
    for (let s = 0; s < 4; s++) {
      localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = 'city'; pendingSlot = 1; weather = 'none'; showScreen(null); newGame(); state = 'play'; o.mundos++;
      const bays = cityPaint.filter(q => q.k === 'bay');
      for (const q of bays) {
        o.vagas++;
        if (q.h < 32) o.curtas++;                                  // fundo: o carro tem 28
        if (q.step < 20 || q.w % q.step) o.tortas++;               // largura da vaga e fileira que fecha nas duas pontas
        for (const t of trees) if (t.x > q.x - 4 && t.x < q.x + q.w + 4 && t.y > q.y - 4 && t.y < q.y + q.h + 4) o.ocupadas++;
        for (const d of decorations) if (d.x > q.x - 3 && d.x < q.x + q.w + 3 && d.y > q.y - 3 && d.y < q.y + q.h + 3) o.ocupadas++;
      }
      for (const v of vehicles) {
        const em = bays.find(q => v.x > q.x && v.x < q.x + q.w && v.y > q.y && v.y < q.y + q.h);
        const toca = bays.some(q => v.x + 14 > q.x && v.x - 14 < q.x + q.w && v.y + 14 > q.y && v.y - 14 < q.y + q.h);
        if (!em) { if (toca && Math.abs(Math.sin(v.face)) < .7) o.deitados++; continue; }
        if (Math.abs(Math.sin(v.face)) < .99) { o.deitados++; continue; }
        o.emPe++;
        if (v.y - 14 < em.y - .5 || v.y + 14 > em.y + em.h + .5) o.fora++;
        const i = Math.floor((v.x - em.x) / em.step), cx = em.x + 1 + i * em.step + em.step / 2;
        if (Math.abs(v.x - cx) > 2.5) o.foraDoMeio++;
      }
    }
    return o;
  });
  ok(r.vagas > 150, 'vagas em ' + r.mundos + ' mundos novos: ' + r.vagas);
  ok(r.curtas === 0, 'toda vaga tem fundo para o carro (32 >= 28)');
  ok(r.tortas === 0, 'largura da vaga certa e a fileira fecha nas duas pontas');
  ok(r.ocupadas === 0, 'nenhum poste, lixeira, hidrante, bicicleta ou arvore dentro de vaga (' + r.ocupadas + ')');
  ok(r.emPe > 5, 'carros estacionados em vaga: ' + r.emPe);
  ok(r.deitados === 0, 'nenhum carro deitado numa vaga vertical (' + r.deitados + ')');
  ok(r.fora === 0 && r.foraDoMeio === 0, 'carro dentro da vaga e no meio dela (fora ' + r.fora + ', fora do meio ' + r.foraDoMeio + ')');
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
