/* Interacao com o ambiente: sentar em banco e sofa, brincar (balanco, gangorra, carrossel, escorregador), ver TV,
   usar computador (campo minado) e fliperama (cobrinha). Computadores em todos os mapas, fliperamas so na cidade.
   Uso: node tests/teste-interacao.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
const abre = async (b, mapa) => {
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); pg.errs = [];
  pg.on('pageerror', e => pg.errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(m => { localStorage.clear(); selectedMap = m; pendingSlot = 1; startGame(); }, mapa);
  await pg.waitForTimeout(500); return pg;
};
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  // ---------- computadores e fliperamas por mapa ----------
  const cont = {};
  for (const m of ['forest', 'snow', 'desert', 'city']) {
    const pg = await abre(b, m);
    cont[m] = await pg.evaluate(() => ({ pc: blds.reduce((n, q) => n + q.furn.filter(f => f.k === 'pcdesk').length, 0), arc: blds.reduce((n, q) => n + q.furn.filter(f => f.k === 'arcade').length, 0) }));
    ok(pg.errs.length === 0, m + ': sem erros de pagina (' + pg.errs.join('; ') + ')');
    await pg.close();
  }
  console.log(JSON.stringify(cont));
  ok(['forest', 'snow', 'desert', 'city'].every(m => cont[m].pc > 0), 'computadores aparecem em todos os mapas');
  ok(cont.city.arc > 0 && cont.forest.arc === 0 && cont.snow.arc === 0 && cont.desert.arc === 0, 'fliperamas so na cidade');

  const pg = await abre(b, 'city');
  const r = await pg.evaluate(async () => {
    const o = {}; window.requestAnimationFrame = () => 0;
    zombies.length = 0; animals.length = 0; P.hp = 100; P.inside = null; P.stam = 50; items.length = 0;
    const tick = (n, dt = .05) => { for (let i = 0; i < n; i++) { try { update(dt); } catch (e) { o.updErr = e.message; return; } } };
    const near = (d) => { P.x = d.x; P.y = d.y + 16; P.face = -Math.PI / 2; P.inside = null; P.sitting = null; };
    const use = () => { const t = pickTarget(); o.last = t && t.k; if (t && t.k === 'spot') { pickup(); return t; } return null; };
    // ---------- banco ----------
    const bench = decorations.find(d => d.type === 'bench' && (!d.dir || d.dir === 's'));
    o.temBanco = !!bench; if (!bench) return o;
    near(bench); P.x = bench.x - 6; P.y = bench.y + 10;
    zombies.length = 0; rebuildSolidGrid();
    let t = pickTarget(); o.alvo = t && t.k; o.botao = t && t.k === 'spot' ? interLabel(t.sp) : null;
    use(); tick(10); o.sentou = !!(P.sitting && P.sitting.S); o.noBanco = P.sitting && Math.hypot(P.x - (bench.x - 6), P.y - (bench.y - 3)) < 2;
    const s0 = P.stam; tick(20); o.folego = P.stam > s0 + 10; o.parado = P.sitting && Math.hypot(P.x - (bench.x - 6), P.y - (bench.y - 3)) < 2;
    try { render(); o.desenhaSentado = true; } catch (e) { o.desenhaSentado = false; o.renErr = e.message; }
    // o outro lugar do banco fica livre; o botao levanta
    pickup(); tick(10); o.levantou = !P.sitting; o.fora = !solidPoint(P.x, P.y, P.r || 5);
    // pelas costas do banco (lado do encosto) nao ha o que sentar
    P.sitting = null; P.x = bench.x; P.y = bench.y - 12; o.costasSemPonto = !interList().some(q => q.ref === bench);
    P.x = bench.x - 6; P.y = bench.y + 10;
    // dano levanta
    use(); tick(10); o.sentou2 = !!P.sitting; hurt(3); o.danoLevanta = !P.sitting;
    // lugar ocupado por outro jogador
    remotePlayers.zz = { id: 'zz', x: bench.x - 6, y: bench.y - 3, st: 1, alive: true, hp: 100 };
    near(bench); P.x = bench.x - 6; P.y = bench.y + 10; tick(1);
    const l = interList(); o.ocupado = interPick() && interPick().i === 1; o.listaSem = l.length >= 1;
    delete remotePlayers.zz;
    // ---------- brinquedos ----------
    const brinq = {};
    for (const ty of ['swing', 'seesaw', 'carousel', 'slide']) {
      const d = decorations.find(q => q.type === ty); if (!d) { brinq[ty] = null; continue; }
      const sp = interSeats(d)[0]; P.sitting = null; P.inside = null; P.x = sp.x; P.y = sp.y + 6; P.face = -Math.PI / 2;
      const mudou = [];
      const c = interList().find(q => q.ref === d); if (!c) { brinq[ty] = 'sem ponto'; continue; }
      interUse(c); const ok1 = !!P.sitting; tick(10);
      let min = 1e9, max = -1e9, y0 = P.y; for (let i = 0; i < 130 && P.sitting; i++) { tick(1, .05); min = Math.min(min, P.y); max = Math.max(max, P.y); }
      try { render(); } catch (e) { brinq[ty] = 'erro ' + e.message; continue; }
      brinq[ty] = { ok1, mov: +(max - min).toFixed(1), aindaSentado: !!P.sitting };
      if (P.sitting) pickup();
    }
    o.brinq = brinq;
    // escorregador termina de pe, fora do brinquedo
    const sl = decorations.find(q => q.type === 'slide');
    if (sl) { const sp = interSeats(sl)[0]; P.sitting = null; P.x = sp.x; P.y = sp.y + 6; const c = interList().find(q => q.ref === sl); interUse(c); tick(70, .05); o.slideFim = !P.sitting && !solidPoint(P.x, P.y, P.r || 5) && P.x > sl.x; }
    // ---------- dentro de casa: sofa, TV, computador, fliperama ----------
    P.sitting = null;
    const achar = k => { for (const q of blds) { const f = q.furn.find(z => z.k === k); if (f) return { b: q, f }; } return null; };
    const sofa = achar('couch'); o.temSofa = !!sofa;
    if (sofa) {
      const { b: bl, f } = sofa; P.inside = bl; const ss = interSeatsFurn(f); o.sofaLugares = ss.length;
      P.x = ss[0].x; P.y = ss[0].y + (f.s === 't' ? 10 : f.s === 'b' ? -10 : 0); P.x += f.s === 'l' ? 10 : f.s === 'r' ? -10 : 0;
      const c = interList().find(q => q.ref === f); o.sofaPonto = !!c;
      if (c) { interUse(c); tick(10); o.sentouSofa = !!P.sitting; try { render(); o.desenhaSofa = true; } catch (e) { o.desenhaSofa = false; o.renErr2 = e.message; } if (P.sitting) pickup(); tick(10); o.levantouSofa = !P.sitting; }
      // TV de frente para o sofa
      const tv = { k: 'tv', x: 0, y: 0, w: 14, h: 8, s: f.s };
      const s0 = ss[0], dist = 50; tv.x = s0.x + Math.cos(s0.face) * dist - 7; tv.y = s0.y + Math.sin(s0.face) * dist - 4;
      bl.furn.push(tv); P.sitting = null; P.x = tv.x + 7; P.y = tv.y + 14;
      const ct = interList().find(q => q.ref === tv); o.tvPonto = !!ct && interLabel(ct) === 'LIGAR';
      if (ct) {
        interUse(ct); o.tvLigou = !!interTvOn() && !P.sitting && interLabel(interList().find(q => q.ref === tv)) === 'DESLIGAR';
        tick(5); try { render(); o.tvDesenha = true; } catch (e) { o.tvDesenha = false; o.renErr3 = e.message; }
        interUse(interList().find(q => q.ref === tv)); o.tvDesligou = !interTvOn();
        interUse(interList().find(q => q.ref === tv)); P.inside = null; tick(2); o.tvSaiu = !interTvOn() && !tv.on;
        P.inside = bl;
      }
      bl.furn.splice(bl.furn.indexOf(tv), 1);
    }
    for (const k of ['pcdesk', 'arcade']) {
      const a = achar(k); if (!a) { o[k] = null; continue; }
      const { b: bl, f } = a; P.inside = bl; P.sitting = null; zombies.length = 0; remotePlayers = remotePlayers;
      const ss = interSeatsFurn(f)[0]; P.x = ss.x; P.y = ss.y; P.face = ss.face;
      const c = interList().find(q => q.ref === f);
      o[k] = { ponto: !!c, rotulo: c && interLabel(c) };
      if (!c) continue;
      interUse(c); tick(14); await new Promise(r => setTimeout(r, 100));
      const ov = document.getElementById('mini');
      o[k].sentou = !!P.sitting; o[k].mini = !!ov && ov.style.display === 'flex' && interMiniOpen();
      o[k].titulo = ov && ov.querySelector('.mt') && ov.querySelector('.mt').textContent;
      tick(10); o[k].segue = !!P.sitting;
      try { render(); o[k].desenha = true; } catch (e) { o[k].desenha = false; o.renErr4 = e.message; }
      // Esc fecha o mini-jogo e levanta
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true })); tick(20);
      o[k].fechou = !interMiniOpen() && !P.sitting;
      // zumbi perto fecha
      P.x = ss.x; P.y = ss.y; interUse(interList().find(q => q.ref === f)); tick(14); await new Promise(r => setTimeout(r, 100));
      const zb = spawnZ(P.x + 20, P.y, 0); tick(12); o[k].zumbiFecha = !P.sitting && !interMiniOpen(); zombies.length = 0; if (zb) zb.dead = true;
      // dano fecha
      P.x = ss.x; P.y = ss.y; interUse(interList().find(q => q.ref === f)); tick(14); await new Promise(r => setTimeout(r, 100)); hurt(2); tick(2); o[k].danoFecha = !P.sitting && !interMiniOpen();
    }
    // ---------- campo minado: regras ----------
    const a = achar('pcdesk');
    if (a) {
      const { b: bl, f } = a; P.inside = bl; P.sitting = null; zombies.length = 0; P.hp = 100;
      const ss = interSeatsFurn(f)[0]; P.x = ss.x; P.y = ss.y; interUse(interList().find(q => q.ref === f)); tick(14); await new Promise(r => setTimeout(r, 100));
      const bt = [...document.querySelectorAll('#mg button')]; o.minaCelulas = bt.length;
      bt[0].click(); const abertas = [...document.querySelectorAll('#mg button')].filter(x => x.className === 'o').length; o.primeiroSeguro = abertas >= 1 && !document.getElementById('mscore').textContent.startsWith('BUM');
      pickup(); o.fechaComBotao = true;
      // botao SAIR
      document.getElementById('mquit') && document.getElementById('mquit').click(); tick(20); o.sair = !interMiniOpen() && !P.sitting;
    }
    // ---------- cobrinha: regras ----------
    const f2 = achar('arcade');
    if (f2) {
      window.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 16);
      const { b: bl, f } = f2; P.inside = bl; P.sitting = null; zombies.length = 0; P.hp = 100;
      const ss = interSeatsFurn(f)[0]; P.x = ss.x; P.y = ss.y; interUse(interList().find(q => q.ref === f)); tick(14); await new Promise(r => setTimeout(r, 100));
      const cv = document.getElementById('mc'); o.cobrinhaCanvas = !!cv;
      await new Promise(r => setTimeout(r, 1800));
      o.cobrinhaEspera = document.getElementById('mscore').textContent.startsWith('USE');   // parada ate o primeiro movimento
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight', bubbles: true }));
      await new Promise(r => setTimeout(r, 3500));   // sem virar, a cobrinha bate na parede e acaba
      o.cobrinhaFim = document.getElementById('mscore').textContent.startsWith('FIM');
      document.getElementById('mquit').click(); tick(20);
    }
    return o;
  });
  console.log(JSON.stringify(r));
  ok(r.temBanco, 'a cidade tem banco de praca');
  ok(r.alvo === 'spot' && r.botao === 'SENTAR', 'perto do banco o botao mostra SENTAR');
  ok(r.sentou && r.noBanco && r.parado, 'sentar no banco: fica no lugar certo e parado');
  ok(r.folego, 'sentado o folego volta');
  ok(r.desenhaSentado && !r.updErr, 'desenho e atualizacao sentado sem erro (' + (r.renErr || r.updErr || '') + ')');
  ok(r.levantou && r.fora, 'o botao levanta e o jogador sai em lugar livre');
  ok(r.costasSemPonto, 'banco: pelas costas (lado do encosto) nao oferece SENTAR');
  ok(r.sentou2 && r.danoLevanta, 'levar dano levanta');
  ok(r.ocupado, 'lugar ocupado por outro jogador e pulado');
  for (const ty of ['swing', 'seesaw', 'carousel', 'slide']) { const q = r.brinq[ty]; ok(q && q.ok1, ty + ': o jogador sobe no brinquedo' + (q && q.ok1 ? '' : ' (' + JSON.stringify(q) + ')')); }
  ok(r.brinq.swing && r.brinq.swing.mov > 2, 'balanco: o jogador vai e volta');
  ok(r.brinq.seesaw && r.brinq.seesaw.mov > 2, 'gangorra: o jogador sobe e desce');
  ok(r.brinq.carousel && r.brinq.carousel.mov > 4, 'carrossel: o jogador gira');
  ok(r.brinq.slide && !r.brinq.slide.aindaSentado, 'escorregador: desce e levanta sozinho');
  ok(r.slideFim, 'escorregador termina de pe, em lugar livre');
  ok(r.temSofa && r.sofaPonto && r.sentouSofa && r.levantouSofa && r.desenhaSofa, 'sofa: sentar, desenhar e levantar (' + (r.renErr2 || '') + ')');
  ok(r.tvPonto && r.tvLigou && r.tvDesligou && r.tvDesenha && r.tvSaiu, 'TV: LIGAR/DESLIGAR sem sentar, e desliga ao sair da casa (' + (r.renErr3 || '') + ')');
  for (const k of ['pcdesk', 'arcade']) {
    const q = r[k];
    ok(q && q.ponto && q.rotulo === (k === 'pcdesk' ? 'USAR' : 'JOGAR'), k + ': botao ' + (k === 'pcdesk' ? 'USAR' : 'JOGAR'));
    ok(q && q.sentou && q.mini && q.segue && q.desenha, k + ': abre o mini-jogo "' + (q && q.titulo) + '" (' + (r.renErr4 || '') + ')');
    ok(q && q.fechou, k + ': Esc fecha o mini-jogo e levanta');
    ok(q && q.zumbiFecha && q.danoFecha, k + ': zumbi perto e dano fecham o mini-jogo');
  }
  ok(r.minaCelulas === 64 && r.primeiroSeguro && r.sair, 'campo minado: 64 casas, o primeiro toque e seguro e SAIR fecha');
  ok(r.cobrinhaCanvas && r.cobrinhaEspera && r.cobrinhaFim, 'cobrinha: espera o primeiro movimento, bate na parede e termina');
  ok(pg.errs.length === 0, 'sem erros de pagina (' + pg.errs.join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
