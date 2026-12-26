/* Zumbis na biblia de arte (js/13): na grade do mundo mesmo nos tipos maiores e menores (nada ampliado em fracao), contorno suave em toda a volta,
   luz de um tom no alto a esquerda, tamanhos preservados, olhos da noite em cima dos olhos do desenho e cada pose gerada uma vez so.
   Uso: node tests/teste-zumbi-arte.js [caminho/index.html]. */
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
    const ZM = 4, N = 64, o = { tipos: {} };
    cv.width = cv.height = N * ZM; Z = ZM; T = 0; shadowBody = () => {}; shadow = () => {};
    const limpa = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#ff00ff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.setTransform(ZM, 0, 0, ZM, 0, 0); ctx.imageSmoothingEnabled = false; };
    const ler = () => {
      const d = ctx.getImageData(0, 0, cv.width, cv.height).data, c = []; let cheias = 0, partidas = 0, topo = 99, base = -1;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const q0 = ((y * ZM) * cv.width + x * ZM) * 4; let igual = true, algo = false;
        for (let j = 0; j < ZM; j++) for (let l = 0; l < ZM; l++) {
          const q = ((y * ZM + j) * cv.width + x * ZM + l) * 4;
          if (d[q] !== d[q0] || d[q + 1] !== d[q0 + 1] || d[q + 2] !== d[q0 + 2]) igual = false;
          if (d[q] !== 255 || d[q + 1] !== 0 || d[q + 2] !== 255) algo = true;
        }
        if (algo) { cheias++; if (!igual) partidas++; topo = Math.min(topo, y); base = Math.max(base, y); }
        c.push(algo ? [d[q0], d[q0 + 1], d[q0 + 2]] : null);
      }
      return { cheias, partidas, alt: base - topo + 1, em: (x, y) => c[y * N + x] };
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
    const zumbi = (face, kind, extra) => {
      const z = { netId: 'z3', si: 1, hp: 100, max: 100, kind, crawler: kind === 5 && !!(extra && extra.rasteja), ...(extra && extra.gz) };
      const lk = zombieLook(kind, 1);
      human(32, 44, face, { skin: lk.skin, shirt: lk.shirt, zv: 1, anim: 1.57, moving: true, zombie: true, gz: z, kind, s: zombieScale(z), crawler: z.crawler,
        brute: kind === 2, boss: kind === 3, yeti: kind === 9, spitter: kind === 4, screamer: kind === 6, ...(extra && extra.o) });
    };
    const casos = { comum: [0], corredor: [1], acougueiro: [2], chefe: [3], cuspidor: [4], rastejante: [5, { rasteja: 1 }], rapido: [5], gritador: [6], inchado: [7], selvagem: [8], yeti: [9],
      ferido: [0, { gz: { hp: 20 } }], semBraco: [0, { gz: { mut: 1, hp: 30 } }], semPernas: [0, { gz: { nl: true, hp: 30 } }], chefeSemBraco: [3, { gz: { mut: 2, hp: 30 } }] };
    for (const [nome, [kind, extra]] of Object.entries(casos)) {
      let partidas = 0, cheias = 0, menorBorda = 1, alt = 0;
      for (let i = 0; i < 16; i++) {
        limpa(); zumbi(i * Math.PI / 8 + .01, kind, extra); const s = ler(); partidas += s.partidas; cheias += s.cheias; menorBorda = Math.min(menorBorda, borda(s)); if (i === 4) alt = s.alt;
      }
      o.tipos[nome] = { fora: partidas / Math.max(1, cheias), contorno: menorBorda, alt, cheias: cheias / 16 };
    }
    // luz: no alto da cabeca (testa sem pintura nem olho), a borda esquerda e mais clara que o meio e a direita mais escura
    limpa(); human(32, 44, Math.PI / 2, { zombie: true, kind: 8, zv: 0, skin: '#a0a0a0', shirt: '#5a4a3a', moving: false, anim: 0 });
    const s = ler(), v = x => { const p = s.em(32 + x, 44 - 14); return p ? p[0] : -1; };
    o.luz = { esq: v(-3), meio: v(0), dir: v(2) };
    // o brilho dos olhos a noite cai em cima dos olhos do desenho
    o.olhos = [];
    if (window.zumbiOlhos) for (const kind of [0, 1, 3, 7, 9]) for (const f of [Math.PI / 2, 0, Math.PI, 3 * Math.PI / 8]) {   // (a 45 graus a aba do bone cobre os olhos no proprio desenho)
      limpa(); zumbi(f, kind, { o: { moving: false } }); const s = ler(), z = { kind, face: f };
      const L = zumbiOlhos(z);
      for (const [dx, dy] of L || []) { const p = s.em(Math.floor(32 + dx), Math.floor(44 + dy)); const claro = p && (p[0] > 180 || p[1] > 180); o.olhos.push(claro ? 1 : kind + '@' + f.toFixed(2) + ':' + (p || 'vazio')); }
    }
    // cada pose e gerada uma vez: repetir nao cria figura nova
    if (window.PERSONAGEM && PERSONAGEM.zumbis) {
      PERSONAGEM.limpar(); for (let k = 0; k < 50; k++) { limpa(); zumbi(.02 * (k % 3), 0); } o.cache = PERSONAGEM.zumbis();
      PERSONAGEM.limpar(); for (let k = 0; k < 2000; k++) { T = k / 60; zumbi(k * .037, k % 10, { o: { anim: k * .21 } }); } o.teto = PERSONAGEM.zumbis();
    }
    return o;
  });
  for (const [nome, t] of Object.entries(r.tipos)) {
    ok(t.cheias > 40, `${nome}: desenhado (${t.cheias.toFixed(0)} pixels, ${t.alt} de altura)`);
    ok(t.fora === 0, `${nome}: na grade do mundo (${(t.fora * 100).toFixed(1)}% dos pixels fora)`);
    ok(t.contorno > .99, `${nome}: contorno suave em toda a volta (pior direcao: ${(t.contorno * 100).toFixed(0)}% da borda)`);
  }
  const A = k => r.tipos[k].alt - 2;   // altura sem o contorno de 1 px em cima e embaixo
  ok(A('chefe') > A('comum') * 1.15 && A('yeti') >= A('chefe') && A('acougueiro') > A('comum') && A('rapido') < A('comum'),
    `tamanhos preservados (sem contorno: rapido ${A('rapido')}, comum ${A('comum')}, acougueiro ${A('acougueiro')}, chefe ${A('chefe')}, yeti ${A('yeti')})`);
  const L = r.luz; ok(L.esq > L.meio && L.meio > L.dir && L.esq / L.dir < 1.45, `luz no alto a esquerda, cerca de um tom entre os lados (esquerda ${L.esq}, meio ${L.meio}, direita ${L.dir})`);
  const erradosOlhos = r.olhos.filter(v => v !== 1); ok(r.olhos.length > 20 && !erradosOlhos.length, `olhos da noite em cima dos olhos do desenho (${r.olhos.length - erradosOlhos.length}/${r.olhos.length}) ${erradosOlhos.slice(0, 4).join(' ')}`);
  ok(r.cache === 1, `cada pose e gerada uma vez (50 quadros quase iguais = ${r.cache} figura)`);
  ok(r.teto > 100 && r.teto <= 900, `a memoria das figuras tem teto (${r.teto} depois de 2000 desenhos variados)`);
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
