/* Interacao com o ambiente: sentar em banco e sofa, ligar a TV,
   usar computador (campo minado) e fliperama (snake). Computadores em todos os mapas, fliperamas so na cidade.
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
    // ---------- ao ar livre: banco e brinquedos nao tem interacao ----------
    o.semFora = ['bench', 'swing', 'seesaw', 'carousel', 'slide'].every(ty => { const d = decorations.find(q => q.type === ty); if (!d) return true; P.sitting = null; P.inside = null; P.x = d.x; P.y = d.y + 8; return !interList().length && !(pickTarget() && pickTarget().k === 'spot'); });
    // ---------- dentro de casa: sofa, TV, computador, fliperama ----------
    P.sitting = null;
    const achar = k => { for (const q of blds) { const f = q.furn.find(z => z.k === k); if (f) return { b: q, f }; } return null; };
    // sofa e TV tambem nao tem interacao
    o.semSofaTv = ['couch', 'tv'].every(k => { const a = achar(k); if (!a) return true; P.inside = a.b; P.sitting = null; P.x = a.f.x + a.f.w / 2; P.y = a.f.y + a.f.h + 6; return !interList().length; });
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
      if (k === 'arcade') { o.arcMenu = !!document.getElementById('ma1') && !!document.getElementById('ma2'); document.getElementById('ma1').click(); }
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
      o.menuPc = !!document.getElementById('mp1'); document.getElementById('mp1').click(); const bt = [...document.querySelectorAll('#mg button')]; o.minaCelulas = bt.length;
      bt[0].click(); const abertas = [...document.querySelectorAll('#mg button')].filter(x => x.className === 'o').length; o.primeiroSeguro = abertas >= 1 && !document.getElementById('mscore').textContent.startsWith('BUM');
      pickup(); o.fechaComBotao = true;
      // botao SAIR
      document.getElementById('mquit') && document.getElementById('mquit').click(); tick(20); o.sair = !interMiniOpen() && !P.sitting;
    }
    // ---------- snake: regras ----------
    const f2 = achar('arcade');
    if (f2) {
      window.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 16);
      const { b: bl, f } = f2; P.inside = bl; P.sitting = null; zombies.length = 0; P.hp = 100;
      const ss = interSeatsFurn(f)[0]; P.x = ss.x; P.y = ss.y; interUse(interList().find(q => q.ref === f)); tick(14); await new Promise(r => setTimeout(r, 100));
      document.getElementById('ma1').click();
      const cv = document.getElementById('mc'); o.snakeCanvas = !!cv;
      await new Promise(r => setTimeout(r, 1800));
      o.snakeEspera = document.getElementById('mscore').textContent.startsWith('USE');   // parada ate o primeiro movimento
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight', bubbles: true }));
      await new Promise(r => setTimeout(r, 3500));   // sem virar, a snake bate na parede e acaba
      o.snakeFim = document.getElementById('mscore').textContent.startsWith('FIM');
      document.getElementById('mquit').click(); tick(20);
    }
    // ---------- morrer sangrando com o Pong aberto fecha o mini-jogo ----------
    const f3 = achar('arcade');
    if (f3) {
      const { b: bl, f } = f3; P.inside = bl; P.sitting = null; P.dead = false; zombies.length = 0; P.hp = 100;
      const ss = interSeatsFurn(f)[0]; P.x = ss.x; P.y = ss.y; interUse(interList().find(q => q.ref === f)); tick(14); await new Promise(r => setTimeout(r, 100));
      document.getElementById('ma2').click(); await new Promise(r => setTimeout(r, 100));
      o.pongAbriu = interMiniOpen();
      // save sentado nao carrega o lugar velho
      o.saveSemSentado = saveGame() && !JSON.parse(localStorage.getItem('minisurv_save_' + curSlot)).P.sitting;
      P.hp = 1; P.bleed = 99; tick(40);
      const ov = document.getElementById('mini');
      o.morreuFechaMini = P.dead && !interMiniOpen() && (!ov || ov.style.display !== 'flex');
    }
    return o;
  });
  console.log(JSON.stringify(r));
  ok(r.semFora, 'banco e brinquedos da praca nao oferecem interacao');
  ok(r.semSofaTv, 'sofa e TV nao oferecem interacao');
  for (const k of ['pcdesk', 'arcade']) {
    const q = r[k];
    ok(q && q.ponto && q.rotulo === (k === 'pcdesk' ? 'USAR' : 'JOGAR'), k + ': botao ' + (k === 'pcdesk' ? 'USAR' : 'JOGAR'));
    ok(q && q.sentou && q.mini && q.segue && q.desenha, k + ': abre o mini-jogo "' + (q && q.titulo) + '" (' + (r.renErr4 || '') + ')');
    ok(q && q.fechou, k + ': Esc fecha o mini-jogo e levanta');
    ok(q && q.zumbiFecha && q.danoFecha, k + ': zumbi perto e dano fecham o mini-jogo');
  }
  ok(r.minaCelulas === 64 && r.primeiroSeguro && r.sair, 'campo minado: 64 casas, o primeiro toque e seguro e SAIR fecha');
  ok(r.arcMenu, 'fliperama abre um menu com SNAKE e PONG');
  ok(r.snakeCanvas && r.snakeEspera && r.snakeFim, 'snake: espera o primeiro movimento, bate na parede e termina');
  ok(r.pongAbriu && r.morreuFechaMini, 'morrer sangrando com o Pong aberto fecha o mini-jogo');
  ok(r.saveSemSentado, 'save feito sentado nao guarda o estado sentado');
  ok(pg.errs.length === 0, 'sem erros de pagina (' + pg.errs.join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
