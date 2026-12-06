/* Gore: golpe que MATARIA pode so arrancar as pernas (zumbi vivo, sem pernas, com pouca vida, se arrastando). js/40-gore.js goreSpare.
   Uso: node tests/teste-gore-poupar.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; showScreen(null); newGame(); state = 'play'; zombies.length = 0; animals.length = 0; weather = 'none';
    const mk = (kind, id) => { const t = ZTYPES[kind], l = zombieLook(kind, 1); return { netId: id, x: P.x + 40, y: P.y, kind, si: 1, skin: l.skin, shirt: l.shirt, hp: t.hp, max: t.hp, r: t.r, dmg: t.dmg, spd: t.spd, crawler: !!t.crawler, vx: 0, vy: 0, anim: 0, hit: 0, lock: 0, stun: 0, alert: 0, hurtT: 0 }; };
    const o = {}; PROG.dmgMul = () => 1;
    const taxa = (wn, kind, n, pel) => { let p = 0; for (let i = 0; i < n; i++) { const z = mk(kind, 'k' + i + wn); zombies.length = 0; zombies.push(z); for (let g = 0; g < 30 && !z.dead && !z._spT; g++) { z._spT = 0; for (let q = 0; q < (pel || 1); q++) { z._mt = 0; damageZ(z, WEAPONS[wn].dmg, 40, 0, false, wn, { near: wn === 'shotgun' }); } } if (z._spT && !z.dead && z.hp > 0) p++; } return p / n; };
    o.katana = taxa('katana', 0, 300); o.axe = taxa('axe', 0, 300); o.pistola = taxa('pistol', 0, 300); o.rifle = taxa('rifle', 0, 300); o.shotgun = taxa('shotgun', 0, 300, 5);
    o.lanca = taxa('spear', 0, 200); o.arco = taxa('bow', 0, 200); o.brute = taxa('katana', 2, 200); o.chefe = taxa('katana', 3, 200); o.yeti = taxa('katana', 9, 200); o.inchado = taxa('katana', 7, 200);
    // zumbi poupado: vivo, pouca vida, sem pernas, as pernas voaram; o proximo golpe mata
    zombies.length = 0; let z = null; for (let i = 0; i < 80 && !(z && z.nl); i++) { z = mk(0, 'p' + i); zombies.push(z); z._mt = 0; damageZ(z, 8, 40, 0, false, 'katana'); }
    goreReset(); const pc = goreState().pieces.length; z = null; for (let i = 0; i < 80 && !(z && z.nl); i++) { z = mk(0, 'p' + i); zombies.length = 0; zombies.push(z); z._mt = 0; damageZ(z, 8, 40, 0, false, 'katana'); }
    o.vivo = !!z && z.nl && !z.dead && z.hp > 0 && z.hp <= z.max * .2; o.pernas = goreState().pieces.filter(p => p.type === 'leg').length >= 2;
    o.speed = goreSpeed(z, 34) < 20; z._mt = 0; z._spT = 0; damageZ(z, 8, 40, 0, false, 'katana'); o.morre = !!z.dead;
    // anfitriao e convidado chegam ao mesmo resultado (sorteio pelo netId)
    let igual = true; for (let i = 0; i < 60; i++) { const a = mk(0, 'g' + i), c = mk(0, 'g' + i); damageZ(a, 8, 40, 0, false, 'katana'); damageZ(c, 8, 40, 0, true, 'katana'); if (!!a.nl !== !!c.nl) igual = false; } o.igual = igual;
    // os chumbos do mesmo disparo: quem foi poupado continua vivo
    let chumbo = true; for (let i = 0; i < 80; i++) { const q = mk(0, 'c' + i); zombies.length = 0; zombies.push(q); for (let k = 0; k < 5; k++) { q._mt = 0; damageZ(q, 6, 40, 0, false, 'shotgun', { near: true }); } if (q._spT && q.dead) chumbo = false; } o.chumbo = chumbo;
    // save e rede carregam o estado
    o.save = goreSavePack({ nl: true }) === 4 && goreNetPack({ nl: true, hp: 1, max: 8 }) >= 16;
    return o;
  });
  ok(r.katana > .3 && r.katana < .7, 'katana poupa cerca de metade dos zumbis comuns como arrastando (' + r.katana.toFixed(2) + ')');
  ok(r.axe > .25 && r.pistola > .05 && r.rifle > .15 && r.shotgun > .08, 'machado, pistola, rifle e shotgun tambem (' + [r.axe, r.pistola, r.rifle, r.shotgun].map(x => x.toFixed(2)).join(' ') + ')');
  ok(r.lanca === 0 && r.arco === 0, 'lanca e arco nunca poupam');
  ok(r.brute === 0 && r.chefe === 0 && r.yeti === 0 && r.inchado === 0, 'Brute, Chefe, Yeti e Inchado nunca poupados (o Inchado estoura)');
  ok(r.vivo && r.pernas && r.speed, 'poupado fica vivo, com pouca vida, sem pernas (pernas voam) e lento');
  ok(r.morre, 'o proximo golpe mata');
  ok(r.igual, 'anfitriao e convidado chegam ao mesmo resultado');
  ok(r.chumbo, 'chumbos do mesmo disparo nao matam o poupado');
  ok(r.save, 'save e rede carregam o estado sem pernas');
  ok(errs.length === 0, 'sem erros de JS (' + errs.join('|') + ')');
  await b.close(); console.log(bad ? '\n' + bad + ' falha(s)' : '\nTodos os testes passaram'); process.exit(bad ? 1 : 0);
})();
