/* Gore etapa 3 (js/41-gore-final.js): sons de carne e osso, mortes especiais do Inchado, do Yeti e do Chefe, e pegadas de sangue.
   Uso: node tests/teste-gore-final.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const fs = require('fs');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const errs = [];
  const pg = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + file); await pg.waitForTimeout(300);
  /* mesmas ferramentas do teste do zumbi vivo (zumbi, area livre, mundo e passo do gore) */
  const vivo = fs.readFileSync(path.join(__dirname, 'teste-gore-vivo.js'), 'utf8');
  await pg.evaluate(vivo.slice(vivo.indexOf('window.requestAnimationFrame'), vivo.indexOf('    }); return pg; };')));
  await pg.mouse.click(5, 5);
  const r = await pg.evaluate(() => {
    const o = {}; mundo('forest'); const G = goreState;
    const novo = (kind, id) => { goreReset(); zombies.length = 0; decals.length = 0; const t = ZTYPES[kind], z = mkZ(P.x + 70, P.y, kind, 1, id || 'e' + kind); z.hp = 1; z.max = t.hp; z.bloater = kind === 7; z.yeti = kind === 9; zombies.push(z); return z; };
    const mata = (kind, wn, info, id) => { const z = novo(kind, id); damageZ(z, 999, 60, 0, false, wn, Object.assign({ near: false }, info)); zombies.length = 0; return z; };
    const tipos = () => G().pieces.map(p => p.type);
    const armas = ['katana', 'axe', 'pistol', 'rifle', 'shotgun', 'bat', 'spear', 'fists'];

    /* Inchado: estoura com qualquer arma, com bile e nuvem de gas */
    let incha = true, raio = 0;
    for (const w of armas) { mata(7, w); const t = tipos(); if (!t.includes('bile') || !t.some(x => x === 'blBody' || x === 'upper') || !G().puffs.length || !G().stains.some(s => s.col)) incha = false;
      if (t.includes('blBody') && (t.includes('head') || t.includes('arm'))) incha = false; render(); }
    mata(7, 'pistol'); const z0 = { x: P.x + 70, y: P.y }; for (let i = 0; i < 30; i++) { goreUpdate(1 / 30, 1); for (const p of G().puffs) raio = Math.max(raio, Math.hypot(p.x - z0.x, p.y - z0.y)); }
    o.incha = incha; o.raio = Math.round(raio); passo(3); o.nuvemSome = G().puffs.length === 0;

    /* Yeti: desaba inteiro, solta pelo, treme a tela ao bater no chao */
    let yeti = true;
    for (const w of armas) { mata(9, w); const t = tipos(); if (!t.some(x => /^yBody/.test(x)) || !t.some(x => /^fur/.test(x)) || t.includes('body') || t.includes('upper')) yeti = false; render(); }
    o.yeti = yeti;
    mata(9, 'pistol'); shake = 0; passo(2.5); const yb = G().pieces.find(p => /^yBody/.test(p.type));
    o.pesado = !!yb && !yb.heavy && !yb.air && shake >= 4 && G().stains.some(s => s.pool >= 20);
    let cortou = false; for (let i = 0; i < 40; i++) { mata(9, 'katana', null, 'y' + i); if (tipos().includes('yHead') && tipos().includes('yBodyH')) cortou = true; if (tipos().includes('yBody') ) yeti = false; }
    o.cabecaYeti = cortou && yeti;

    /* Chefe: fica de pe um instante e so depois desaba */
    let chefe = true;
    for (const w of armas) { mata(3, w); let p = G().pieces.find(q => q.stand); if (!p || tipos().filter(x => x === 'body').length !== 1) chefe = false; render();
      passo(1); if (!G().pieces.some(q => q.stand)) chefe = false; render(); passo(.6);
      if (G().pieces.some(q => q.stand) || !G().pieces.some(q => q.type === 'body' && !q.stand)) chefe = false; }
    o.chefe = chefe;
    mata(3, 'spear'); o.lancaCabeca = G().pieces.find(q => q.stand).stand.how === '' && !tipos().includes('head');
    mata(3, 'katana'); o.corteCabeca = tipos().includes('head'); passo(1.6); o.caiSemCabeca = G().pieces.some(q => q.type === 'body' && /H/.test(q.v));
    let car = true; for (const ca of ['car', 'boom']) { mata(3, null, { ca }); if (G().pieces.some(q => q.stand) || !tipos().includes('upper')) car = false; passo(2); }
    o.atropelado = car;
    /* quem perdeu um braco em vida nao solta dois */
    let braco = true; for (let i = 0; i < 60; i++) for (const k of [3, 7, 9]) { const z = novo(k, 'b' + i); z.mut = 1; damageZ(z, 999, 60, 0, false, armas[i % 8], { near: i % 2 === 0 });
      if (tipos().filter(x => x === 'arm' || x === 'yArm').length > 1) braco = false; } o.braco = braco;
    /* os outros tipos continuam morrendo como antes */
    mata(0, 'pistol'); o.comum = !G().pieces.some(q => q.stand) && !G().puffs.length && tipos().includes('body');
    /* dentro dos limites mesmo com muitos de uma vez, e some sozinho; nada no save */
    goreReset(); zombies.length = 0; for (let i = 0; i < 30; i++) { const k = [3, 7, 9][i % 3], z = mkZ(P.x + 60 + i, P.y, k, 1, 'm' + i); z.bloater = k === 7; zombies.push(z); damageZ(z, 999, 60, 0, false, 'shotgun'); }
    o.limite = G().pieces.length <= G().caps.p && G().stains.length <= G().caps.s && G().drops.length <= G().caps.d && G().puffs.length <= 90;
    zombies.length = 0; passo(60); o.some = !G().pieces.length && !G().stains.length && !G().puffs.length && !G().steam.length;
    mata(3, 'rifle'); saveGame(); const sv = JSON.stringify(readSave(1)); o.save = !/stand|puffs|prints|_fp/.test(sv); continueGame(1); o.limpa = !goreState().pieces.length && !goreState().prints.length;
    return o;
  });
  ok(r.incha, 'Inchado estoura com qualquer arma: corpo aberto, bile no chao e nuvem de gas, sem cabeca ou braco em dobro');
  ok(r.raio > 30 && r.raio <= 62 && r.nuvemSome, 'a nuvem se espalha ate a area que machuca e some (' + r.raio + ' px)');
  ok(r.yeti && r.cabecaYeti, 'Yeti cai com corpo proprio e tufos de pelo; lamina pode arrancar a cabeca');
  ok(r.pesado, 'o corpo do Yeti bate no chao: tremor e poca grande');
  ok(r.chefe, 'Chefe fica de pe cerca de 1,3 s e so entao desaba');
  ok(r.lancaCabeca && r.corteCabeca && r.caiSemCabeca, 'lanca deixa a cabeca; corte arranca e o corpo cai sem ela');
  ok(r.atropelado, 'atropelado ou explodido, o Chefe e despedacado na hora');
  ok(r.braco && r.comum, 'quem perdeu o braco nao solta dois; zumbi comum morre como antes');
  ok(r.limite && r.some, 'muitas mortes juntas respeitam os limites e tudo some');
  ok(r.save && r.limpa, 'nada vai para o save');

  const p = await pg.evaluate(() => {
    const o = {}; const G = goreState; const anda = (obj, n, vx, vy) => { for (let i = 0; i < n; i++) { obj.x += vx; obj.y += vy || 0; goreUpdate(1 / 30, 1); } };
    mundo('snow'); goreReset(); decals.length = 0; zombies.length = 0; const x0 = P.x - 60, y0 = P.y;
    P.x = x0; anda(P, 60, 1.5); o.limpo = G().prints.length === 0;
    goreReset(); P.x = x0; P.y = y0; decals.push({ x: x0 + 12, y: y0 + 2, l: DECAL_LIFE }); anda(P, 120, 1.5);
    const pr = G().prints.slice(); o.n = pr.length; o.frente = pr.every(q => q.x > x0 + 12); o.fraca = pr.length > 2 && pr[0].a > pr[pr.length - 1].a;
    o.alterna = pr.length > 2 && (pr[0].y - pr[1].y) * (pr[1].y - pr[2].y) < 0; render();
    /* parado nao marca; mancha seca nao suja */
    const antes = G().prints.length; anda(P, 60, 0); o.parado = G().prints.length === antes;
    goreReset(); decals.length = 0; P.x = x0; decals.push({ x: x0 + 12, y: y0 + 2, l: 10 }); anda(P, 80, 1.5); o.seca = G().prints.length === 0;
    /* zumbi que anda marca; sem pernas e rastejante nao */
    const zumbi = extra => { goreReset(); decals.length = 0; zombies.length = 0; P.x = x0; P.y = y0 - 40; const z = Object.assign(mkZ(x0, y0 + 20, 0, 1, 'w'), extra); z.hp = z.max; zombies.push(z); decals.push({ x: x0 + 12, y: y0 + 22, l: DECAL_LIFE }); anda(z, 80, 1.5); return G().prints.length; };
    o.zumbi = zumbi({}) > 3; o.semPerna = zumbi({ nl: true }) === 0 && zumbi({ crawler: true }) === 0;
    /* poca do gore tambem suja, bile do Inchado nao */
    goreReset(); decals.length = 0; zombies.length = 0; P.x = x0; P.y = y0; goreUpdate(1 / 30, 1);
    GORE_KIT.pool(x0 + 14, y0 + 2, 12); for (const s of G().stains) s.age = 4; anda(P, 80, 1.5); o.poca = G().prints.length > 3;
    goreReset(); P.x = x0; GORE_KIT.pool(x0 + 14, y0 + 2, 12, GORE_KIT.BILE); anda(P, 80, 1.5); o.bile = G().prints.length === 0;
    /* teto e sumico */
    goreReset(); P.x = x0; for (let i = 0; i < 40; i++) { const z = mkZ(x0, y0 - 80 + i * 4, 0, 1, 't' + i); z.hp = z.max; zombies.push(z); decals.push({ x: x0 + 12, y: z.y + 2, l: DECAL_LIFE }); }
    for (let i = 0; i < 90; i++) { for (const z of zombies) z.x += 1.5; goreUpdate(1 / 30, 1); } o.teto = G().prints.length > 40 && G().prints.length <= G().caps.s;
    zombies.length = 0; decals.length = 0; passo(45); o.somem = G().prints.length === 0;
    /* no convidado a marca continua entre um snapshot e outro */
    const a = { _fp: { n: 5 } }, n = {}; goreNet(n, 0, a); o.rede = n._fp === a._fp;
    return o;
  });
  ok(p.limpo && p.seca, 'sem sangue fresco nao ha pegada');
  ok(p.n >= 6 && p.n <= 12 && p.frente && p.fraca && p.alterna, 'pisar no sangue deixa pegadas alternadas que vao sumindo (' + p.n + ')');
  ok(p.parado, 'parado nao marca');
  ok(p.zumbi && p.semPerna, 'zumbi que anda tambem marca; quem se arrasta so deixa o rastro dele');
  ok(p.poca && p.bile, 'poca do gore suja a sola, bile do Inchado nao');
  ok(p.teto && p.somem && p.rede, 'pegadas tem limite, somem e continuam no convidado');

  const s = await pg.evaluate(async () => {
    const o = {}; mundo('forest'); aud(); await AC.resume(); const log = goreSfxLog(); const esperar = () => new Promise(r => setTimeout(r, 400));
    const toca = async (kind, wn, hp, info) => { await esperar(); log.length = 0; goreReset(); zombies.length = 0; const z = mkZ(P.x + 40, P.y, kind, 1, 's' + kind + wn); z.hp = hp; z.max = 100; z.bloater = kind === 7; zombies.push(z); damageZ(z, 5, 40, 0, false, wn, info); zombies.length = 0; return log.join(); };
    o.golpe = await toca(0, 'katana', 100);
    o.morte = [await toca(0, 'bat', 1), await toca(0, 'pistol', 1)];
    o.incha = await toca(7, 'pistol', 1); o.yeti = await toca(9, 'rifle', 1);
    await esperar(); log.length = 0; passo(2); o.queda = log.includes('heavy');
    o.chefe = await toca(3, 'katana', 1);
    await esperar(); log.length = 0; o.longe = goreSfx('die_cut', P.x + 2000, P.y) === false;
    const v = CFG.sfx; CFG.sfx = 0; await esperar(); o.mudo = goreSfx('die_cut', P.x, P.y) === false; CFG.sfx = v;
    await esperar(); const todos = ['hit_cut', 'hit_crush', 'hit_bullet', 'hit_rifle', 'hit_buck', 'hit_burst', 'hit_stab', 'hit_run', 'hit_boom', 'hit_generic', 'die_cut', 'die_crush', 'die_bullet', 'die_rifle', 'die_buck', 'die_burst', 'die_stab', 'die_run', 'die_boom', 'die_generic', 'tear', 'land', 'burst', 'heavy', 'gurgle', 'step'];
    const falhou = []; for (const n of todos) { await new Promise(r => setTimeout(r, 330)); if (!goreSfx(n, P.x, P.y)) falhou.push(n); } o.falhou = falhou.join();
    return o;
  });
  ok(/hit_cut/.test(s.golpe) && /die_crush/.test(s.morte[0]) && /die_bullet/.test(s.morte[1]), 'golpe e morte tem som conforme a arma');
  ok(/burst/.test(s.incha) && /die_rifle/.test(s.yeti) && s.queda && /gurgle/.test(s.chefe), 'Inchado, Yeti e Chefe tem sons proprios');
  ok(s.falhou === '', 'todos os sons tocam ' + s.falhou);
  ok(s.longe && s.mudo, 'longe ou com efeitos no zero nao toca');
  ok(errs.length === 0, 'sem erros de pagina ' + errs.join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
