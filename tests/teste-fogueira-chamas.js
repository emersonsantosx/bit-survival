/* Chamas, faiscas e fumaca da fogueira (js/56-fogo.js): faiscas e fumaca SO SOBEM (sem a gravidade das outras particulas, que as fazia cair),
   esfriam e somem; as chamas ficam dentro da area certa e mudam de forma; o desenho nao cria particulas; particula comum (sangue) continua caindo;
   a lista de particulas respeita o teto da qualidade grafica; duas fogueiras nao piscam iguais.
   Uso: node tests/teste-fogueira-chamas.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    localStorage.clear(); selectedMap = 'snow'; pendingSlot = 1; showScreen(null); newGame(); window.requestAnimationFrame = () => 0; aud();
    zombies = []; animals = []; items.length = 0; trees.length = 0; rocks.length = 0; blds.length = 0; lakes.length = 0; walls.length = 0; vehicles.length = 0; campfires.length = 0; rebuildSolidGrid();
    state = 'play'; P.inside = null; P.x = 1500; P.y = 1500; parts = [];
    campfires.push({ x: 1600, y: 1600, t: 0, flicker: 0 });
    const out = {};
    /* 1) faiscas e fumaca: acompanha cada particula durante a vida inteira */
    const seguir = new Map(); let caiu = 0, vistas = { 1: 0, 2: 0 }, maxSobe = 0, maxVida = 0;
    for (let i = 0; i < 600; i++) {   // 10 s a 60 quadros
      update(1 / 60);
      for (const p of parts) if (p.fx) {
        let s = seguir.get(p); if (!s) { s = { y0: p.y, y: p.y, fx: p.fx, t0: p.t0 }; seguir.set(p, s); vistas[p.fx]++; }
        if (p.y > s.y + 1e-6) caiu++;
        s.y = p.y; maxSobe = Math.max(maxSobe, s.y0 - s.y); maxVida = Math.max(maxVida, p.t0);
      }
    }
    out.vistas = vistas; out.caiu = caiu; out.maxSobe = Math.round(maxSobe); out.maxVida = maxVida;
    /* 2) o desenho nao cria particulas (antes cada quadro desenhado soltava brasas) e a previa de construcao tambem nao */
    const n0 = parts.length;
    for (let i = 0; i < 200; i++) drawCampfire(campfires[0]);
    drawCampfire({ x: 1700, y: 1600, t: 0, flicker: 3 });
    out.desenhoCria = parts.length - n0;
    /* 3) chamas: altura e forma mudam e ficam na area da fogueira (mede os retangulos desenhados) */
    const caixas = [];
    const R0 = window.R; const rects = [];
    window.R = (x, y, w, h, c) => { rects.push([Math.round(x), Math.round(y), w, h, c]); };
    for (let f = 0; f < 30; f += .37) {
      rects.length = 0; fogoChamas(1600, 1600, { flicker: f });
      const topo = Math.min(...rects.map(r => r[1])), base = Math.max(...rects.map(r => r[1] + r[3])), esq = Math.min(...rects.map(r => r[0])), dir = Math.max(...rects.map(r => r[0] + r[2]));
      caixas.push({ topo: 1600 - topo, base: 1600 - base, larg: dir - esq, esq: 1600 - esq, dir: dir - 1600, n: rects.length, cores: new Set(rects.map(r => r[4])).size, assinatura: rects.map(r => r.join(',')).join('|') });
    }
    window.R = R0;
    out.alturas = [Math.min(...caixas.map(c => c.topo)), Math.max(...caixas.map(c => c.topo))];
    out.base = [Math.min(...caixas.map(c => c.base)), Math.max(...caixas.map(c => c.base))];
    out.largMax = Math.max(...caixas.map(c => c.larg)); out.lado = Math.max(...caixas.map(c => Math.max(c.esq, c.dir)));
    out.formas = new Set(caixas.map(c => c.assinatura)).size; out.cores = Math.min(...caixas.map(c => c.cores));
    out.rects = Math.max(...caixas.map(c => c.n));
    /* 4) duas fogueiras em lugares diferentes nao piscam iguais */
    rects.length = 0; window.R = (x, y, w, h, c) => { rects.push([Math.round(x - 1600), Math.round(y - 1600), w, h, c].join(',')); };
    fogoChamas(1600, 1600, { flicker: 5 }); const a = rects.join('|'); rects.length = 0; fogoChamas(1600 + 37, 1600 + 11, { flicker: 5 }); const b2 = rects.join('|'); window.R = R0;
    out.fasesDiferentes = a !== b2;
    /* 5) particula comum (sangue, estilhaco) segue com a gravidade */
    campfires.length = 0; const sangue = { x: 0, y: 0, vx: 0, vy: -30, t: 5, c: '#a00' }; parts = [sangue]; for (let i = 0; i < 90; i++) update(1 / 60); out.comumDesceu = sangue.vy > 0 && sangue.y > -30 / 2;
    /* 6) teto de particulas com varias fogueiras */
    parts = []; campfires.length = 0; for (let i = 0; i < 12; i++) campfires.push({ x: 1600 + i * 30, y: 1600, t: 0, flicker: i });
    let maxP = 0; for (let i = 0; i < 600; i++) { update(1 / 60); maxP = Math.max(maxP, parts.length); }
    out.maxP = maxP; out.teto = perf().partsCap;
    /* 7) quadro do jogo inteiro com fogueira, de dia e de noite, sem erro */
    campfires.length = 0; campfires.push({ x: 1560, y: 1500, t: 0, flicker: 0 }); let erro = null;
    try { for (const escuro of [0, .9]) { for (let i = 0; i < 20; i++) { update(1 / 60); dark = escuro; render(); } } } catch (e) { erro = String(e && e.message || e); }
    out.erro = erro;
    return out;
  });
  ok(r.vistas[1] > 30 && r.vistas[2] > 8, 'nascem faiscas e fumaca (' + r.vistas[1] + ' e ' + r.vistas[2] + ' em 10 s)');
  ok(r.caiu === 0, 'faiscas e fumaca nunca descem durante a vida (quadros em que desceram: ' + r.caiu + ')');
  ok(r.maxSobe >= 8 && r.maxSobe <= 45, 'sobem de 8 a 45 px acima de onde nasceram (maior: ' + r.maxSobe + ')');
  ok(r.maxVida <= 2.4, 'vivem no maximo 2,4 s (maior: ' + r.maxVida.toFixed(2) + ')');
  ok(r.desenhoCria === 0, 'desenhar a fogueira (e a previa da construcao) nao cria particulas');
  ok(r.alturas[0] >= 12 && r.alturas[1] <= 22 && r.formas > 20, 'as chamas ficam entre ' + r.alturas[0] + ' e ' + r.alturas[1] + ' px de altura e mudam de forma (' + r.formas + ' formas em 30 quadros sorteados)');
  ok(r.base[1] >= 3 && r.base[0] <= 3 && r.largMax <= 20 && r.lado <= 10, 'a base das chamas fica no meio da fogueira e a largura cabe nas pedras (largura maxima ' + r.largMax + ' px)');
  ok(r.cores >= 4 && r.rects < 140, 'camadas vermelha, laranja, amarela e nucleo claro (' + r.cores + ' cores), com poucos retangulos por quadro (maximo ' + r.rects + ')');
  ok(r.fasesDiferentes, 'duas fogueiras em lugares diferentes nao piscam iguais');
  ok(r.comumDesceu, 'particula comum (sangue, estilhaco) continua com gravidade');
  ok(r.maxP <= r.teto, 'com 12 fogueiras a lista de particulas respeita o teto da qualidade (' + r.maxP + ' de ' + r.teto + ')');
  ok(r.erro === null && errs.length === 0, 'o jogo desenha quadros de dia e de noite com fogueira sem erro' + (r.erro ? ' (' + r.erro + ')' : '') + (errs.length ? ' ' + errs[0] : ''));
  await b.close();
  console.log(bad ? bad + ' falha(s)' : 'tudo certo');
  process.exit(bad ? 1 : 0);
})();
