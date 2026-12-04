/* Luz dos veiculos em visao 3/4 (js/49): a camera olha de cima e um pouco do sul, o sol fica a noroeste, o veiculo gira e a luz NAO gira junto.
   Confere, para os 4 veiculos em varias direcoes, usando um corpo cinza (so os pixels cinzas entram na conta):
   - o topo e mais claro que as faces viradas para a camera;
   - nas diagonais, a face virada para sudoeste e mais clara que a virada para sudeste, em qualquer rumo do veiculo;
   - o destroco do deserto projeta a sombra do sol (cai para o oeste de manha e para o leste de tarde) e tem o topo mais claro que a frente.
   Uso: node tests/teste-luz-veiculos.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const faces = spr => {   // luminancia tipica (mediana, sem quinas e detalhes) dos pixels cinzas em cada tipo de face: 1 topo, 2 sudoeste, 3 sudeste, 4 sul
      const l = [[], [], [], [], []];
      for (let i = 0; i < spr._side.length; i++) {
        const k = spr._side[i], a = spr._px[i * 4], g = spr._px[i * 4 + 1], c = spr._px[i * 4 + 2];
        if (!k || Math.abs(a - g) > 1 || Math.abs(g - c) > 1 || a < 50) continue;
        l[k].push(a);
      }
      return l.map(q => q.length >= 4 ? q.sort((x, y) => x - y)[q.length >> 1] : null);
    };
    const o = { veic: [] };
    for (const kind of ['car', 'atv', 'sled', 'buggy']) for (let i = 0; i < 8; i++) {
      const yaw = i * Math.PI / 4;
      o.veic.push({ kind, grau: i * 45, f: faces(VEH34.render(kind, '#909090', yaw, {})) });
    }
    // destroco do deserto: a sombra segue o sol (troca de lado entre manha e tarde)
    const lum = (sx, sy) => { const d = ctx.getImageData(sx, sy, 1, 1).data; return (d[0] + d[1] + d[2]) / 3; };
    const hora = h => { T = ((h - START_HOUR + 24) % 24) / 24 * DAY_SECONDS; };
    selectedMap = 'desert'; weather = 'none'; newGame(); showScreen(null); state = 'play'; weatherTimer = 99999;
    const px = (x, y) => lum(x * 2 + 1, y * 2 + 1);
    const desenha = h => {
      hora(h); for (let i = 0; i < 12; i++) { update(.03); render(); }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#d8b060'; ctx.fillRect(0, 0, W, H); ctx.setTransform(2, 0, 0, 2, 0, 0);
      drawAmbProp({ type: 'wreck', x: 80, y: 60, seed: .2 }); drawAmbProp({ type: 'wreck', x: 80, y: 120, seed: .8 });
      return [60, 120].map(y => ({ oeste: px(66, y + 3), leste: px(94, y + 3) }));
    };
    o.manha = desenha(8.5); o.tarde = desenha(16.5);
    o.destroco = ['wreck', 'wreck2'].map(k => {
      const s = VEH34.sprite(k, '#7a4a30', 0, {}); let t = 0, nt = 0, fr = 0, nf = 0;
      for (let i = 0; i < s._side.length; i++) {
        const l = (s._px[i * 4] + s._px[i * 4 + 1] + s._px[i * 4 + 2]) / 3;
        if (s._side[i] === 1) { t += l; nt++; } else if (s._side[i] === 4) { fr += l; nf++; }
      }
      return { topo: t / nt, frente: fr / nf };
    });
    return o;
  });
  for (const v of r.veic) {
    const [, topo, so, se, sul] = v.f, lados = [so, se, sul].filter(x => x !== null);
    if (topo !== null && lados.length) ok(topo - Math.max(...lados) >= 12, `${v.kind} a ${v.grau} graus: topo mais claro que as faces da frente (${topo.toFixed(0)} contra ${Math.max(...lados).toFixed(0)})`);
    if (so !== null && se !== null) ok(so - se >= 6, `${v.kind} a ${v.grau} graus: face sudoeste mais clara que a sudeste (${so.toFixed(0)} contra ${se.toFixed(0)})`);
  }
  for (const kind of ['car', 'atv', 'sled', 'buggy']) {
    const l = r.veic.filter(v => v.kind === kind);
    ok(l.filter(v => v.f[1] !== null && (v.f[2] !== null || v.f[3] !== null || v.f[4] !== null)).length >= 6, kind + ': ha topo e frente para comparar em quase todas as direcoes');
    if (kind !== 'atv' && kind !== 'sled') ok(l.some(v => v.f[2] !== null && v.f[3] !== null), kind + ': ha diagonais com as duas faces para comparar');   // quadriciclo e moto de neve quase nao tem face em pe na cor do corpo
  }
  r.manha.forEach((d, i) => ok(d.leste - d.oeste >= 10, `destroco ${i + 1} de manha: a sombra cai para o oeste (chao do oeste ${d.oeste.toFixed(0)}, do leste ${d.leste.toFixed(0)})`));
  r.tarde.forEach((d, i) => ok(d.oeste - d.leste >= 10, `destroco ${i + 1} de tarde: a sombra cai para o leste (chao do oeste ${d.oeste.toFixed(0)}, do leste ${d.leste.toFixed(0)})`));
  r.destroco.forEach((d, i) => ok(d.topo - d.frente >= 12, `destroco ${i + 1}: topo mais claro que a frente (${d.topo.toFixed(0)} contra ${d.frente.toFixed(0)})`));
  ok(errs.length === 0, 'sem erros de JS ' + errs.join(';'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
