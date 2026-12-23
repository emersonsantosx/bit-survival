/* Fantasma das casas, as tres entidades (js/45-fantasma.js): sorteio fixo por construcao (igual no save carregado e no mundo do convidado),
   desenho na altura do personagem em todas as direcoes, olha para quem a ve, ordem de profundidade e aparicao vista por um aliado.
   Uso: node tests/teste-fantasma.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const o = {};
    const assombradas = () => blds.filter(q => hauntOf(q)).map(q => [q.x | 0, q.y | 0, ghKind(q)].join(',')).sort().join(';');
    /* sorteio: as tres aparecem, o mapa carregado e o mundo gerado pela semente (convidado) dao a mesma lista */
    const total = [0, 0, 0]; let iguais = true, comCasa = 0, salvo = true;
    for (let i = 0; i < 4; i++) {
      localStorage.clear(); selectedMap = i % 2 ? 'city' : 'forest'; pendingSlot = 1; showScreen(null); newGame(); state = 'play';
      const a = assombradas(), seed = worldSeed; for (const q of blds) if (hauntOf(q)) { total[ghKind(q)]++; comCasa++; }
      if (i < 2) { saveGame(); continueGame(1); if (assombradas() !== a || worldSeed !== seed) salvo = false; }
      worldSeed = seed; genWorld(seed); if (assombradas() !== a) iguais = false;
    }
    o.tres = comCasa > 6 && total.every(n => n > 0); o.total = total; o.salvo = salvo; o.convidado = iguais;
    /* desenho isolado */
    const W0 = 60, H0 = 60, X = 30, Y = 40;
    const foto = (fn) => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; R(0, 0, W0, H0, '#735740'); fn(); return ctx.getImageData(0, 0, W0, H0).data; };
    const fundo = foto(() => {});
    const dif = (p, q) => { let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 6) n++; return n; };
    const topo = d => { for (let y = 0; y < H0; y++) { let n = 0; for (let x = 0; x < W0; x++) { const i = (y * W0 + x) * 4; if (Math.abs(d[i] - fundo[i]) + Math.abs(d[i + 1] - fundo[i + 1]) + Math.abs(d[i + 2] - fundo[i + 2]) > 60) n++; } if (n >= 4) return y - Y; } return 99; };
    P.inside = null; SUN.f = 1; SUN.ax = 0; SUN.by = .035;
    const dirs = [Math.PI / 2, 0, -Math.PI / 2, Math.PI], alturas = []; let direcoes = true, distintas = true;
    for (let k = 0; k < 3; k++) for (const t of [.3, 1.1, 2.3, 3.6]) {
      const s = dirs.map(f => foto(() => ghSprite(k, X, Y, f, t)));
      for (let i = 0; i < 4; i++) { alturas.push(topo(s[i])); if (dif(s[i], fundo) < 80) direcoes = false; for (let j = i + 1; j < 4; j++) if (dif(s[i], s[j]) < 12) direcoes = false; }
      for (let j = k + 1; j < 3; j++) if (dif(s[0], foto(() => ghSprite(j, X, Y, dirs[0], t))) < 60) distintas = false;
    }
    o.direcoes = direcoes; o.distintas = distintas; o.alturas = [Math.min(...alturas), Math.max(...alturas)];
    /* em cena: dentro da casa assombrada */
    let casa = null; for (let i = 0; i < 20 && !casa; i++) { localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; showScreen(null); newGame(); casa = blds.find(q => hauntOf(q)); }
    state = 'play'; zombies.length = 0; animals.length = 0; weather = 'none';
    const h = hauntOf(casa), rm = h.room; ghReset(); GH.cd = 0; P.inside = casa; P.x = rm.x + rm.w / 2; P.y = rm.y + rm.h / 2; updateGhost(1 / 30);
    o.aparece = GH.on && GH.b === casa && !GH.vis; GH.vis = true;   // ao entrar ela ja esta no comodo, mas escondida; aqui a mostramos
    const ordem = [], gs = ghSprite, hu = human;
    window.ghSprite = (k, x, y, f, t) => { ordem.push({ g: 1, k, f }); return gs(k, x, y, f, t); };
    window.human = (x, y, f, op) => { if (x === P.x && y === P.y) ordem.push({ eu: 1 }); return hu(x, y, f, op); };
    const cena = () => { ordem.length = 0; render(); return ordem.slice(); };
    const frente = (a, c) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c))) < .01;
    let olha = true, prof = true;
    const ax = rm.w / 2 - 6, ay = rm.h / 2 - 6;   // dentro do comodo (o que esta fora de vista fica escondido)
    for (const [dx, dy] of [[.8 * ax, .5 * ay], [-.8 * ax, -.5 * ay], [0, .8 * ay], [0, -.8 * ay]]) {
      GH.x = P.x + dx; GH.y = P.y + dy; const c = cena(), i = c.findIndex(e => e.g), eu = c.findIndex(e => e.eu);
      if (i < 0 || c[i].k !== ghKind(casa) || !frente(c[i].f, Math.atan2(-dy, -dx))) olha = false;
      if (eu < 0 || (dy < 0 ? !(i < eu) : !(i > eu))) prof = false;
    }
    o.olha = olha; o.prof = prof;
    GH.x = P.x + 9; GH.y = P.y; GH.kill = 1; const k1 = cena().find(e => e.g); o.ataque = !!k1 && frente(k1.f, Math.PI); GH.kill = 0;
    /* pacote do multiplayer e aparicao do aliado: mesma entidade, olhando para o aliado */
    const pac = packMyPlayer(); o.pacote = Array.isArray(pac.gh) && pac.gh.length === 5;
    GH.on = false; GH.vis = false; const gx = Math.round(P.x + Math.min(20, rm.w / 2 - 6)), gy = Math.round(P.y - 10);   // dentro do comodo, mesmo quando ele e estreito
    remotePlayers = { g: { id: 'g', name: 'Ana', x: gx, y: gy + 30, face: 0, alive: true, skin: 4, gh: [casa.x | 0, casa.y | 0, gx, gy, 0] } };
    const c2 = cena().filter(e => e.g); o.aliado = c2.length === 1 && c2[0].k === ghKind(casa) && frente(c2[0].f, Math.PI / 2);
    /* comodo fora de vista: a parede esconde */
    const vis = seeIn; window.seeIn = () => false; o.escondida = cena().filter(e => e.g).length === 0; window.seeIn = vis;
    window.ghSprite = gs; window.human = hu; remotePlayers = {};
    return o;
  });
  ok(r.tres, 'as tres entidades sao sorteadas entre as casas assombradas (' + r.total.join('/') + ')');
  ok(r.salvo, 'save carregado mantem a mesma entidade em cada construcao');
  ok(r.convidado, 'o mundo gerado pela semente (convidado) tem as mesmas entidades');
  ok(r.direcoes, 'cada entidade desenha frente, costas e os dois lados, todos diferentes');
  ok(r.distintas, 'as tres entidades sao diferentes entre si');
  ok(r.alturas[0] >= -21 && r.alturas[1] <= -14, 'altura do personagem (topo entre ' + r.alturas.join(' e ') + ' px dos pes)');
  ok(r.aparece, 'a aparicao continua surgindo no comodo assombrado');
  ok(r.olha, 'em cena e a entidade da casa, olhando para o jogador');
  ok(r.prof, 'ao norte do jogador e desenhada atras dele; ao sul, na frente');
  ok(r.ataque, 'no ataque ela continua do tamanho do personagem, virada para ele');
  ok(r.pacote, 'o pacote do multiplayer continua o mesmo');
  ok(r.aliado, 'a aparicao do aliado mostra a mesma entidade, olhando para ele');
  ok(r.escondida, 'comodo fora de vista esconde a aparicao do aliado');
  ok(!errs.length, 'sem erros na pagina ' + errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
