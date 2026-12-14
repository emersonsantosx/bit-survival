/* Animais em visao 3/4 (js/53): cada mapa tem os seus bichos (nenhum se repete em outro mapa), todo bicho tem desenho de lado, de frente e de
   costas, o passo muda de quadro ao andar, o lado oeste e o leste espelhado e desenhar nao da erro em nenhum angulo.
   Uso: node tests/teste-animais.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    const o = { maps: {} };
    const start = map => { localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = map; pendingSlot = 1; weather = 'none'; showScreen(null); newGame(); state = 'play'; zombies.length = 0; };
    for (const m of ['forest', 'snow', 'desert', 'city']) { start(m); o.maps[m] = [...new Set(animals.map(a => a.k))].sort(); }
    const kinds = ANIM34.kinds();
    o.semDesenho = Object.values(o.maps).flat().filter(k => !ANIM34.has(k));
    o.agressivoSemDesenho = Object.keys(ANIMAL_AGGRO).filter(k => !ANIM34.has(k));
    // desenhar todos, em 16 angulos, andando e parado
    let n = 0, erro = '';
    for (const k of kinds) for (let i = 0; i < 16; i++) for (const mv of [0, 1]) {
      try { const a = { k, x: 200 + i * 3, y: 200, face: i * Math.PI / 8, hp: 3, max: 4, dead: false, lunge: i % 5 === 0 ? .1 : 0 }; if (mv) a._mvT = T; drawAnimal(a); n++; } catch (e) { erro = k + ': ' + e.message; }
    }
    o.desenhos = n; o.erro = erro;
    // vistas: leste = lado, oeste = lado espelhado, sul = frente, norte = costas
    const S = ANIM34.pose({ k: 'deer', x: 50, y: 50, face: 0 }, { }), W = ANIM34.pose({ k: 'deer', x: 50, y: 50, face: Math.PI }, {}),
      F = ANIM34.pose({ k: 'deer', x: 50, y: 50, face: Math.PI / 2 }, {}), Bk = ANIM34.pose({ k: 'deer', x: 50, y: 50, face: -Math.PI / 2 }, {});
    o.vistas = [S.view + S.mir, W.view + W.mir, F.view, Bk.view].join(',');
    // passo: andando, o quadro anda por todos os 4; parado, respira (quadros 4 e 5)
    const fr = new Set(); for (let x = 0; x < 40; x++) { const a = { k: 'deer', x: x, y: 0, face: 0, _nx: x + 20, _ny: 0 }; fr.add(ANIM34.pose(a, { }).frame); }
    o.quadrosAndando = [...fr].sort().join(''); const par = new Set(); for (let t = 0; t < 30; t++) { T = t * .1; par.add(ANIM34.pose({ k: 'deer', x: 10, y: 10, face: 0 }, {}).frame); }
    o.quadrosParado = [...par].sort().join('');
    // quadros diferentes geram imagens diferentes e o tamanho cabe ao lado do personagem (8 x 18)
    const png = (k, v, f) => ANIM34.sprite(k, v, f).cv.toDataURL();
    o.passoMuda = png('deer', 's', 1) !== png('deer', 's', 0) && png('deer', 's', 3) !== png('deer', 's', 0) && png('deer', 's', 5) !== png('deer', 's', 4);
    o.alturas = kinds.map(k => [k, ANIM34.top(k)]).filter(q => q[1] > 24 || q[1] < 4).map(q => q.join(':'));
    o.vazios = []; for (const k of kinds) for (const v of ANIM34.views) { const c = ANIM34.sprite(k, v, 0).cv, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let px = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) px++; if (px < 12) o.vazios.push(k + v); }
    o.kinds = kinds.length;
    return o;
  });
  const esperado = { forest: 'bear,boar,deer,fox,rabbit,skunk,squirrel', snow: 'afox,hare,pbear,reindeer,wolf', desert: 'camel,jackal,lizard,scorpion,snake,vulture', city: 'cat,dog,pigeon,raccoon,rat' };
  for (const m in esperado) { const got = r.maps[m], ex = esperado[m].split(','); ok(got.length >= 3 && got.every(k => ex.includes(k)), m + ': so bichos do proprio mapa (' + got.join(',') + ')'); }
  const todos = Object.values(r.maps).flat(); ok(Object.values(r.maps).every((l, i, A) => A.every((q, j) => i === j || !l.some(k => q.includes(k)))), 'nenhum bicho aparece em dois mapas');
  ok(!r.semDesenho.length && !r.agressivoSemDesenho.length, 'todo bicho que nasce (e todo agressivo) tem desenho 3/4 ' + r.semDesenho + r.agressivoSemDesenho);
  ok(r.kinds >= 21, 'desenhos prontos: ' + r.kinds);
  ok(r.desenhos === r.kinds * 32 && !r.erro, 'desenhar todos, em 16 angulos, andando e parado, sem erro ' + r.erro);
  ok(r.vistas === 'sfalse,strue,f,b', 'leste = lado, oeste = lado espelhado, sul = frente, norte = costas (' + r.vistas + ')');
  ok(r.quadrosAndando === '0123', 'andando, o passo passa pelos 4 quadros (' + r.quadrosAndando + ')');
  ok(r.quadrosParado === '45', 'parado, ele respira (' + r.quadrosParado + ')');
  ok(r.passoMuda, 'quadros diferentes desenham imagens diferentes');
  ok(!r.alturas.length, 'altura entre 4 e 24 px (personagem tem 18): ' + r.alturas);
  ok(!r.vazios.length, 'nenhuma vista vazia ' + r.vazios);
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
