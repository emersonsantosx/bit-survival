/* Armas na mao (js/87), regra da biblia de arte: 1 pixel de arte = 1 unidade do mundo (nada girado ou ampliado em fracao), 8 direcoes desenhadas prontas,
   cores fechadas, contorno suave, clarao e linha de pesca na ponta do desenho. Uso: node tests/teste-armas-grade.js [caminho/index.html]. */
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
    const ZM = 4, N = 64, o = { armas: {}, erros: [] };
    cv.width = cv.height = N * ZM; Z = ZM; T = 0;
    const limpa = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#ff00ff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.setTransform(ZM, 0, 0, ZM, 0, 0); ctx.imageSmoothingEnabled = false; };
    const pix = () => ctx.getImageData(0, 0, cv.width, cv.height).data;   // a tela do jogo e opaca: "desenhado" = diferente do fundo
    const tem = (d, q) => d[q] !== 255 || d[q + 1] !== 0 || d[q + 2] !== 255;
    const lista = ['pistol', 'smg', 'shotgun', 'rifle', 'bow', 'bat', 'axe', 'pickaxe', 'katana', 'spear', 'hoe', 'fishingrod'];
    for (const w of lista) {
      let cheios = 0, parciais = 0, menor = 1e9; const formas = new Set();
      for (let i = 0; i < 64; i++) {
        const a = -Math.PI + i * Math.PI / 32 + .01; limpa();
        try { drawHeld(w, 32, 32, a, meleeLeft(w, a)); } catch (e) { o.erros.push(w + ': ' + e.message); break; }
        const d = pix(); let n = 0, forma = '';
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          let k = 0; for (let j = 0; j < ZM; j++) for (let l = 0; l < ZM; l++) if (tem(d, ((y * ZM + j) * cv.width + x * ZM + l) * 4)) k++;
          if (k) { n++; forma += x + ',' + y + ';'; if (k < ZM * ZM) parciais++; else cheios++; }
        }
        menor = Math.min(menor, n); formas.add(forma);
      }
      o.armas[w] = { fora: parciais / Math.max(1, parciais + cheios), formas: formas.size, menor };
    }
    if (window.ARMAS) {
      const cores = ['#4a301b', '#6a4a2c', '#9a7448', '#c89a5c', '#2a2e34', '#555a68', '#6e7882', '#b8c0c8', '#f2f8fc', '#8e1a14', '#de3a2c', '#e6c840'].map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)));
      let fora = 0, contorno = 0, direcoes = 0;
      for (const w of Object.keys(ARMAS.sprites)) for (let i = 0; i < 8; i++) for (const esp of [false, true]) {
        const s = ARMAS.sprite(w, i * Math.PI / 4, esp), d = s.cv.getContext('2d').getImageData(0, 0, s.cv.width, s.cv.height).data; direcoes++;
        for (let k = 0; k < d.length; k += 4) { if (d[k + 3] === 255) { if (!cores.some(c => c[0] === d[k] && c[1] === d[k + 1] && c[2] === d[k + 2])) fora++; } else if (d[k + 3]) contorno++; }
      }
      o.paleta = { fora, contorno, direcoes };
      // as maos ficam em cima do desenho: a mao da arma toca um pixel da arma em qualquer direcao
      o.soltas = [];
      for (const w of Object.keys(ARMAS.sprites)) for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, m = ARMAS.maos(w, a, Math.cos(a) < 0); limpa(); ARMAS.desenha(w, m.hx + 32, m.hy + 32, a, Math.cos(a) < 0); const d = pix();
        const toca = (px, py) => { for (let y = py - 1; y <= py; y++) for (let x = px - 1; x <= px; x++) if (tem(d, ((y * ZM + 1) * cv.width + x * ZM + 1) * 4)) return true; return false; };
        if (!toca(m.hx + 32, m.hy + 32)) o.soltas.push(w + ' dir ' + i);
      }
      // linha da pesca sai do pixel da ponta da vara desenhada pelo personagem
      o.vara = [];
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4; let ini = null; const MT = ctx.moveTo;
        ctx.moveTo = function (x, y) { if (!ini) ini = [x, y]; return MT.apply(this, arguments); };
        limpa(); drawFishLine(32, 40, a, 60, 60, 5, false, false); ctx.moveTo = MT;
        limpa(); human(32, 40, a, { ...myLook(), wpn: 'fishingrod', moving: false, anim: 0, swing: 0, flash: 0 });
        const d = pix(), x = Math.floor(ini[0]), y = Math.floor(ini[1]), q = ((y * ZM + 1) * cv.width + x * ZM + 1) * 4;
        o.vara.push(d[q] === 242 && d[q + 1] === 248 && d[q + 2] === 252);
      }
      // clarao: aparece a ate 5 px da boca do cano
      o.clarao = [];
      for (const w of ['pistol', 'smg', 'shotgun', 'rifle']) for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4; limpa(); human(32, 40, a, { ...myLook(), wpn: w, moving: false, anim: 0, swing: 0, flash: .05 });
        const d = pix(); const m = ARMAS.maos(w, a, Math.cos(a) < 0), t = ARMAS.ponta(w, m.hx + 32, m.hy + 40, a, Math.cos(a) < 0);
        let perto = false; for (let y = t[1] - 5; y <= t[1] + 5; y++) for (let x = t[0] - 5; x <= t[0] + 5; x++) { const q = ((y * ZM + 1) * cv.width + x * ZM + 1) * 4; if (d[q] === 255 && d[q + 1] === 226 && d[q + 2] === 122) perto = true; }
        if (!perto) o.clarao.push(w + ' dir ' + i);
      }
      o.pecas = ['fence', 'gate', 'wall', 'door', 'floor', 'roof', 'mattress', 'log'].map(w => { limpa(); drawHeld(w, 32, 32, 0, false); const A = cv.toDataURL(); limpa(); drawHeld(w, 32, 32, 0.3, false); const d = pix(); let n = 0; for (let k = 0; k < d.length; k += 4) if (tem(d, k)) n++; return [w, n, A === cv.toDataURL()]; });
    }
    return o;
  });
  for (const [w, a] of Object.entries(r.armas)) {
    ok(a.menor > 4, `${w}: desenhada em todas as miras (${a.menor} pixels no minimo)`);
    ok(a.fora === 0, `${w}: na grade do mundo (${(a.fora * 100).toFixed(1)}% dos pixels fora)`);
    ok(a.formas <= 10, `${w}: desenhos prontos, 8 direcoes (+ os dois lados em cima e embaixo), sem girar em fracao (${a.formas} formas em 64 miras)`);
  }
  ok(!!r.paleta && r.paleta.fora === 0, 'so as cores comuns da biblia de arte ' + JSON.stringify(r.paleta || null));
  ok(!!r.paleta && r.paleta.contorno > 0, 'com o contorno suave');
  ok(!!r.soltas && !r.soltas.length, 'a mao fica sobre o cabo nas 8 direcoes ' + (r.soltas || ['sem ARMAS']).join(', '));
  ok(!!r.vara && r.vara.every(Boolean), 'linha de pesca sai da ponta da vara nas 8 direcoes ' + JSON.stringify(r.vara || null));
  ok(!!r.clarao && !r.clarao.length, 'clarao do tiro na boca do cano ' + (r.clarao || ['sem ARMAS']).join(', '));
  ok(!!r.pecas && r.pecas.every(p => p[1] > 20 && p[2]), 'pecas de construcao em pe na mao, sem girar com a mira ' + JSON.stringify(r.pecas || null));
  ok(!errs.length && !r.erros.length, 'sem erros de script ' + errs.concat(r.erros).join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
