/* Personagem na biblia de arte (js/13, PERSONAGEM): bracos na grade do mundo (nada girado), contorno suave em toda a volta, luz de um tom no alto a
   esquerda, mesma coisa no menu de skins e dormindo, e cada pose gerada uma vez so. Zumbi fica como era.
   Uso: node tests/teste-personagem-arte.js [caminho/index.html]. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 875, height: 403 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = 'forest'; pendingSlot = 1; showScreen(null); newGame(); zombies = []; animals = []; items.length = 0; state = 'play';
    const ZM = 4, N = 64, o = {};
    cv.width = cv.height = N * ZM; Z = ZM; T = 0; shadowBody = () => {}; shadow = () => {};
    const limpa = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#ff00ff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.setTransform(ZM, 0, 0, ZM, 0, 0); ctx.imageSmoothingEnabled = false; };
    /* le a tela por celula do mundo: cor (null = fundo) e se a celula inteira tem uma cor so */
    const ler = () => {
      const d = ctx.getImageData(0, 0, cv.width, cv.height).data, c = []; let cheias = 0, partidas = 0;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const q0 = ((y * ZM) * cv.width + x * ZM) * 4; let igual = true, algo = false;
        for (let j = 0; j < ZM; j++) for (let l = 0; l < ZM; l++) {
          const q = ((y * ZM + j) * cv.width + x * ZM + l) * 4;
          if (d[q] !== d[q0] || d[q + 1] !== d[q0 + 1] || d[q + 2] !== d[q0 + 2]) igual = false;
          if (d[q] !== 255 || d[q + 1] !== 0 || d[q + 2] !== 255) algo = true;
        }
        if (algo) { cheias++; if (!igual) partidas++; }
        c.push(algo ? [d[q0], d[q0 + 1], d[q0 + 2]] : null);
      }
      return { c, cheias, partidas, em: (x, y) => c[(y) * N + x] };
    };
    const ehContorno = p => Math.abs(p[0] - 135) <= 3 && Math.abs(p[1] - 11) <= 3 && Math.abs(p[2] - 129) <= 3;   // rgba(28,20,16,.53) sobre o fundo magenta
    const borda = s => {
      let n = 0, com = 0;
      for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
        const p = s.em(x, y); if (!p) continue;
        if (!s.em(x - 1, y) || !s.em(x + 1, y) || !s.em(x, y - 1) || !s.em(x, y + 1)) { n++; if (ehContorno(p)) com++; }
      }
      return n ? com / n : 0;
    };
    const base = { moving: false, anim: 0, swing: 0, flash: 0, wpn: 'fists' };
    // grade e contorno: 64 miras, parado, andando, correndo, socando, sentado, carinho, e cada skin
    let partidas = 0, cheias = 0, menorBorda = 1;
    const poses = [{}, { moving: true, anim: 1.57, sprint: true }, { swing: .06 }, { sit: true }, { petT: 1 }, { pose: 'up' }];
    for (let i = 0; i < 64; i++) {
      const a = -Math.PI + i * Math.PI / 32 + .01;
      limpa(); human(32, 40, a, { ...skinLook(i % 8), ...base, ...poses[i % poses.length] });
      const s = ler(); partidas += s.partidas; cheias += s.cheias;
      if (poses[i % poses.length].swing === undefined) menorBorda = Math.min(menorBorda, borda(s));   // o soco tem faiscas soltas, sem contorno
    }
    o.fora = partidas / cheias; o.contorno = menorBorda;
    // luz: na cabeca (mesma cor de pele), a borda esquerda e mais clara que o meio e a direita mais escura, com no maximo um tom entre os lados
    limpa(); human(32, 40, Math.PI / 2, { ...skinLook(0), ...base, skin: '#a0a0a0' });
    const s = ler(), Y = 40 - 11, v = x => { const p = s.em(32 + x, Y); return p ? p[0] : -1; };
    o.luz = { esq: v(-3), meio: v(0), dir: v(2) };
    // menu de skins e dormindo passam pela mesma figura
    const mini = document.createElement('canvas'); mini.width = 24; mini.height = 30; drawSkinPreview(mini, 0);
    const m = mini.getContext('2d').getImageData(0, 0, 24, 30).data; let meio = 0; for (let k = 3; k < m.length; k += 4) if (m[k] && m[k] < 255) meio++;
    o.menu = meio;
    limpa(); ctx.save(); const ft = ctx.fillText; ctx.fillText = () => {}; drawSleeper(32, 32, { s: 't', hx: 0, hy: 0 }, skinLook(0)); ctx.fillText = ft; ctx.restore();
    o.dorme = borda(ler());
    // cada pose e gerada uma vez: repetir nao cria figura nova
    if (typeof PERSONAGEM !== 'undefined') {
      PERSONAGEM.limpar(); for (let k = 0; k < 50; k++) { limpa(); human(32, 40, 0, { ...skinLook(0), ...base }); } o.cache = PERSONAGEM.tamanho();
    }
    // zumbi continua como era (e o proximo item da biblia): sem contorno
    limpa(); human(32, 40, 0, { zombie: true, kind: 0, zv: 0, skin: '#8a9a7a', shirt: '#5a4a3a', hair: '#222', moving: false, anim: 0 });
    o.zumbi = borda(ler());
    return o;
  });
  ok(r.fora === 0, `personagem na grade do mundo (${(r.fora * 100).toFixed(2)}% dos pixels fora)`);
  ok(r.contorno > .99, `contorno suave em toda a volta (pior pose: ${(r.contorno * 100).toFixed(0)}% da borda)`);
  const L = r.luz; ok(L.esq > L.meio && L.meio > L.dir && L.esq / L.dir < 1.45, `luz no alto a esquerda, cerca de um tom entre os lados (esquerda ${L.esq}, meio ${L.meio}, direita ${L.dir})`);
  ok(r.menu > 20, `menu de skins com contorno (${r.menu} pixels)`);
  ok(r.dorme > .99, `dormindo com contorno (${(r.dorme * 100).toFixed(0)}% da borda)`);
  ok(r.cache === 1, `cada pose e gerada uma vez (50 quadros iguais = ${r.cache} figura)`);
  ok(r.zumbi < .05, `zumbi segue como era, sem contorno (${(r.zumbi * 100).toFixed(0)}% da borda)`);
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
