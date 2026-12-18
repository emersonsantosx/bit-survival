/* Loot por lugar: o que nasce em cada tipo de predio faz sentido (sem semente em posto, garagem, escritorio, igreja, clinica, apartamento, militar;
   sem tiro de katana nem arco onde nao cabe), a Sucata nasce onde ha ferro (garagem, galpao, celeiro, militar, posto) e a roupa pesa mais na neve.
   Uso: node tests/teste-loot-por-lugar.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; const o = {};
    const run = (map, seeds) => {
      selectedMap = map; const t = {};
      for (const sd of seeds) {
        worldSeed = sd; if (map === 'city') cityLayoutSet(7); genWorld(sd);
        for (const it of items) { if (!it.h) continue; const q = blds.find(x => it.x >= x.x && it.x <= x.x + x.w && it.y >= x.y && it.y <= x.y + x.h); if (!q) continue; (t[q.type] = t[q.type] || {})[it.t] = ((t[q.type] || {})[it.t] || 0) + 1; }
      }
      return t;
    };
    const city = run('city', [1, 2, 3, 4]), desert = run('desert', [1, 2, 3]), forest = run('forest', [1, 2, 3]), snow = run('snow', [1, 2, 3]);
    const seeds = t => Object.keys(t || {}).filter(k => k.startsWith('seed')).reduce((a, k) => a + t[k], 0);
    o.semSemente = ['gas', 'garage', 'office', 'church', 'clinic', 'apartment', 'warehouse', 'police'].every(k => !city[k] || seeds(city[k]) === 0) && seeds(forest.mil) === 0 && seeds(snow.mil) === 0;
    o.semKatanaIgreja = !city.church || !city.church.katana;
    o.sucata = { garagem: (city.garage || {}).scrap || 0, galpao: (city.warehouse || {}).scrap || 0, posto: (city.gas || {}).scrap || 0, celeiro: (desert.barn || {}).scrap || 0, militar: (forest.mil || {}).scrap || 0 };
    o.casaTemSementeNoCampo = seeds(forest.house) > 0;
    const nHouse = () => blds.filter(q => q.type === 'house').length;
    const clothPer = (map, seeds) => { selectedMap = map; let c = 0, n = 0; for (const sd of seeds) { worldSeed = sd; genWorld(sd); n += nHouse(); for (const it of items) if (it.h && it.t === 'cloth' && blds.some(x => x.type === 'house' && it.x >= x.x && it.x <= x.x + x.w && it.y >= x.y && it.y <= x.y + x.h)) c++; } return c / Math.max(1, n); };
    o.roupaNeve = clothPer('snow', [1, 2, 3, 4, 5, 6]); o.roupaDeserto = clothPer('desert', [1, 2, 3, 4, 5, 6]);
    // tabela do furniture filtrada: sem item proibido
    selectedMap = 'forest'; o.filtra = !('seed' in lootFilter({ seed: 3, food: 2 }, 'gas')) && ('food' in lootFilter({ seed: 3, food: 2 }, 'gas')) && ('seed' in lootFilter({ seed: 3, food: 2 }, 'house'));
    selectedMap = 'snow'; o.neveMult = lootFilter({ cloth: 2 }, 'house').cloth > 2; selectedMap = 'desert'; o.desMult = lootFilter({ cloth: 2 }, 'house').cloth < 2;
    return o;
  });
  console.log(JSON.stringify(r));
  ok(r.semSemente, 'sem semente em posto, garagem, escritorio, igreja, clinica, apartamento, galpao, delegacia e militar');
  ok(r.semKatanaIgreja, 'sem katana na igreja');
  ok(r.sucata.garagem > 0 && r.sucata.galpao > 0 && r.sucata.celeiro > 0 && r.sucata.militar > 0, 'Sucata nasce em garagem, galpao, celeiro e militar (' + JSON.stringify(r.sucata) + ')');
  ok(r.casaTemSementeNoCampo, 'casa do campo continua com semente');
  ok(r.filtra && r.neveMult && r.desMult, 'filtro tira o que nao cabe e o clima ajusta a roupa (neve mais, deserto menos)');
  ok(r.roupaNeve > r.roupaDeserto, 'mais roupa por casa na neve que no deserto (' + r.roupaNeve.toFixed(3) + ' x ' + r.roupaDeserto.toFixed(3) + ')');
  ok(errs.length === 0, 'sem erros de pagina (' + errs.join('; ') + ')');
  await b.close(); console.log(bad ? bad + ' FALHAS' : 'TODOS OK'); process.exit(bad ? 1 : 0);
})();
