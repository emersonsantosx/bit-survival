/* Visao direcional do zumbi: cone de ~130 graus para onde ele olha, nao mais 360.
   Atras dele, andando em silencio nao e visto; colado ele percebe de qualquer lado;
   e o ouvido continua valendo: barulho atras chama pelo alerta, nao pelo olho.
   Uso: node tests/teste-zumbi-visao.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = 'forest'; pendingSlot = 1; showScreen(null); newGame(); state = 'play';
    trees.length = 0; rocks.length = 0; blds.length = 0; animals.length = 0; rebuildSolidGrid();
    weather = 'none'; weatherTimer = 99999; P.flashOn = false; P.sleeping = false; P.dead = false; P.inVehicle = null; dark = 0;
    const o = {};
    // zumbi olhando para leste (face=0), parado no lugar; jogador andando (alcance de visao 95)
    const caso = (dx, dy) => {
      zombies.length = 0; P.x = 2000; P.y = 2000; P.moving = true; P.sprint = false; P.hp = 100;
      spawnZ(P.x + dx, P.y + dy, 0);
      const z = zombies[zombies.length - 1];
      z.face = 0; z.tx = z.x; z.ty = z.y; z.wt = 99; z.losT = 0; z.lock = 0; z.seen = false; z.alert = 0; z.lastSeen = null; z.cd = 9;
      for (let i = 0; i < 4; i++) updateZ(z, 0.1);
      return { seen: !!z.seen, lock: z.lock > 0 };
    };
    o.atras = caso(60, 0);          // zumbi a leste olhando para leste: jogador ATRAS dele
    o.olhando = (() => {           // mesmo lugar, mas zumbi virado para o jogador
      zombies.length = 0; P.x = 2000; P.y = 2000; P.moving = true; P.sprint = false;
      spawnZ(P.x + 60, P.y, 0); const z = zombies[zombies.length - 1];
      z.face = Math.PI; z.tx = z.x; z.ty = z.y; z.wt = 99; z.losT = 0; z.lock = 0; z.seen = false; z.alert = 0; z.lastSeen = null; z.cd = 9;
      for (let i = 0; i < 4; i++) updateZ(z, 0.1);
      return { seen: !!z.seen, lock: z.lock > 0 };
    })();
    o.lado = caso(0, -60);          // jogador ao norte, zumbi olhando para leste: 90 graus, fora do cone
    o.colado = caso(20, 0);        // atras, mas colado (20px): percebe
    // ouvido: atras e em silencio nao ve, mas o barulho da corrida chama
    zombies.length = 0; P.x = 2000; P.y = 2000; P.moving = true; P.sprint = true;
    spawnZ(P.x + 60, P.y, 0); const zh = zombies[zombies.length - 1];
    zh.face = 0; zh.tx = zh.x; zh.ty = zh.y; zh.wt = 99; zh.losT = 0; zh.lock = 0; zh.seen = false; zh.alert = 0; zh.lastSeen = null; zh.cd = 9;
    for (let i = 0; i < 4; i++) updateZ(zh, 0.1);
    o.ouvidoAntes = { seen: !!zh.seen, alert: zh.alert };
    makeNoise(P.x, P.y, 70);        // passos de quem corre
    o.ouvidoDepois = { alert: zh.alert, perto: Math.hypot(zh.tx - P.x, zh.ty - P.y) < 45 };
    return o;
  });
  ok(!r.atras.seen && !r.atras.lock, 'jogador atras a 60px, andando: nao e visto');
  ok(r.olhando.seen && r.olhando.lock, 'mesmo lugar, zumbi olhando para ele: ve e trava');
  ok(!r.lado.seen, 'jogador a 90 graus do olhar: fora do cone, nao e visto');
  ok(r.colado.seen, 'atras mas colado (20px): percebe de qualquer lado');
  ok(!r.ouvidoAntes.seen && r.ouvidoDepois.alert > 0 && r.ouvidoDepois.perto, 'de costas nao ve, mas ouve a corrida e vai para o barulho');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
