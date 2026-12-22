/* Computador com dois lugares no multiplayer: os dois sentam na mesma mesa e jogam o jogo da velha um contra o outro.
   Uso: node tests/teste-computador-dupla.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
const abre = async (b, mapa) => {
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); pg.errs = [];
  pg.on('pageerror', e => pg.errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(m => { localStorage.clear(); selectedMap = m; pendingSlot = 1; startGame(); }, mapa);
  await pg.waitForTimeout(500); return pg;
};
const rede = (pg, id) => pg.evaluate(i => { window.myNetId = () => i; for (const k of ['active', 'connected', 'gameStarted']) Object.defineProperty(MP, k, { get: () => true, set() {}, configurable: true }); }, id);
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  // ---------- a segunda cadeira cabe na frente de todo computador ----------
  let total = 0; const ruins = [];
  for (const m of ['forest', 'snow', 'desert', 'city']) {
    const pg = await abre(b, m); await rede(pg, 'host');
    const r = await pg.evaluate(() => {
      let n = 0; const mal = [];
      for (const q of blds) for (const f of q.furn) {
        if (f.k !== 'pcdesk') continue; n++;
        const s = interSeatsFurn(f);
        if (s.length !== 2) { mal.push('lugares ' + s.length); continue; }
        const [a, c] = s;
        if (wallBlocks(a.x, a.y, c.x, c.y)) mal.push('parede entre os lugares');
        if (q.furn.some(g => g !== f && c.x > g.x && c.x < g.x + g.w && c.y > g.y && c.y < g.y + g.h && !(a.x > g.x && a.x < g.x + g.w && a.y > g.y && a.y < g.y + g.h))) mal.push('dentro de outro movel');
      }
      return { n, mal };
    });
    total += r.n; ruins.push(...r.mal.map(x => m + ': ' + x)); await pg.close();
  }
  ok(total > 0 && ruins.length <= total * .03, 'segundo lugar livre nos ' + total + ' computadores (' + ruins.length + ' apertados: ' + ruins.slice(0, 5).join('; ') + ')');

  const A = await abre(b, 'city');
  ok(await A.evaluate(() => { const f = blds.flatMap(q => q.furn).find(g => g.k === 'pcdesk'); return interSeatsFurn(f).length === 1; }), 'fora do multiplayer o computador continua com um lugar');
  const B = await abre(b, 'city');
  await rede(A, 'host'); await rede(B, 'guest');
  await A.exposeFunction('toB', (k, d) => B.evaluate(([k, d]) => handleEvt(k, d), [k, d]).catch(() => {}));
  await B.exposeFunction('toA', (k, d) => A.evaluate(([k, d]) => handleEvt(k, d), [k, d]).catch(() => {}));
  // mesma mesa nas duas janelas, no predio 0
  const prep = pg => pg.evaluate(() => {
    const q = blds[0]; zombies.length = 0; q.furn.length = 0;
    const f = { k: 'pcdesk', s: 't', x: q.x + 20, y: q.y + 14, w: 22, h: 12, room: q.rooms && q.rooms[0] }; q.furn.push(f);
    P.inside = q; P.sitting = null; P.x = f.x + 11; P.y = f.y + 30;
  });
  await prep(A); await prep(B);
  const senta = pg => pg.evaluate(() => { zombies.length = 0; const sp = interPick(); if (!sp) return null; interUse(sp); return { i: sp.i, x: sp.x, y: sp.y }; });
  const s1 = await senta(A); await A.waitForTimeout(900);
  await A.evaluate(() => { window.sendEvt = (k, d) => toB(k, d); });
  await B.evaluate(p => { window.sendEvt = (k, d) => toA(k, d); remotePlayers.host = { id: 'host', name: 'Ana', alive: true, st: 1, x: p.x, y: p.y }; }, s1);
  const s2 = await senta(B); await B.waitForTimeout(900);
  ok(s1 && s2 && s1.i !== s2.i && Math.abs(s1.x - s2.x) >= 10, 'com um jogador sentado, o outro senta no lugar ao lado (' + JSON.stringify([s1, s2]) + ')');
  await A.evaluate(p => { remotePlayers.guest = { id: 'guest', name: 'Beto', alive: true, st: 1, x: p.x, y: p.y }; }, s2);
  ok(await A.evaluate(() => interMiniOpen()) && await B.evaluate(() => interMiniOpen()), 'os dois ficam com o computador aberto');
  const velha = pg => pg.evaluate(() => [...document.querySelectorAll('#mini .pm button')].find(x => x.textContent === 'JOGO DA VELHA').click());
  await velha(A); await A.evaluate(() => document.getElementById('vm2').click()); await A.waitForTimeout(600);
  await velha(B); await B.waitForTimeout(500);
  ok(await B.evaluate(() => !!document.querySelector('[data-c="host"]')), 'o segundo jogador ve o botao DESAFIAR');
  await B.evaluate(() => document.querySelector('[data-c="host"]').click()); await B.waitForTimeout(900);
  await A.evaluate(() => velha.tap(0)); await A.waitForTimeout(400);
  await B.evaluate(() => velha.tap(4)); await B.waitForTimeout(400);
  const v = await Promise.all([A, B].map(p => p.evaluate(() => ({ m: velha.state().mode, b: velha.state().b.join() }))));
  ok(v[0].m === 'host' && v[1].m === 'guest' && v[0].b === v[1].b && v[0].b === 'X,,,,O,,,,', 'a partida roda entre os dois (' + JSON.stringify(v) + ')');
  ok(A.errs.length === 0 && B.errs.length === 0, 'sem erros de pagina (' + A.errs.concat(B.errs).join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
