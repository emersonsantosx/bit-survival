/* Frio e derrapagem com neve na cidade: nevando (e com neve no chao) o frio de verdade liga na cidade, a roupa molha e a agua do mar gela; os veiculos
   perdem aderencia (neve, gelo e chuva) e derrapam nas curvas; sem neve tudo continua como antes.
   Uso: node tests/teste-frio-derrapagem.js [caminho/index.html] */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 700, height: 420 } })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0; localStorage.clear(); selectedMap = 'city'; pendingSlot = 1; showScreen(null); newGame(); state = 'play';
    zombies.length = 0; animals.length = 0; const o = {};
    const noite = () => { T = ((2 - START_HOUR + 24) % 24) / 24 * DAY_SECONDS; };
    const fora = () => { P.inVehicle = null; P.x = 60; P.y = 60; P.inside = null; for (const f of ['bldAt']) {} };
    // ---- frio ----
    const clima = (w, k) => { weather = w; wxF = w === 'none' ? 0 : 1; WX.snow = k; };
    // procura um ponto ao relento (sem predio, sem abrigo) para medir a temperatura
    let px = 0, py = 0, achou = false;
    for (let x = 40; x < WW && !achou; x += 50) for (let y = 40; y < WH && !achou; y += 50) { if (!bldAt(x, y) && shelterAt(x, y) === 0 && !nearTent(x, y, 34) && !pointInLake(x, y) && !solidPoint(x, y, 6)) { px = x; py = y; achou = true; } }
    P.inVehicle = null; P.x = px; P.y = py; P.wet = 0; noite();
    clima('none', 0); o.limpo = envTemp();
    clima('snow', 1); o.neva = envTemp();
    clima('none', 1); o.chaoNevado = envTemp();
    clima('snow', 1); selectedMap = 'forest'; o.florestaNeve = envTemp(); selectedMap = 'city';
    clima('snow', 0); o.nevaSemChao = envTemp();
    o.cold = [];
    for (const [m, k] of [['city', 0], ['city', 1], ['forest', 1], ['snow', 0]]) { selectedMap = m; WX.snow = k; o.cold.push(coldWx()); } selectedMap = 'city'; WX.snow = 0;
    // molhar: neva e a pessoa fica ao relento
    clima('snow', 1); P.wet = 0; P.temp = 0; for (let i = 0; i < 120; i++) tempTick(1); o.molhou = P.wet; o.tempFim = P.temp;
    clima('none', 0); P.wet = 0; P.temp = 0; for (let i = 0; i < 120; i++) tempTick(1); o.secoWet = P.wet; o.secoTemp = P.temp;
    clima('none', 0);
    // ---- derrapagem ----
    o.grip = {};
    const v = vehicles[0];
    for (const [nome, w, k, terr] of [['seco', 'none', 0, TERR.road], ['neve', 'none', 1, TERR.road], ['nevando', 'snow', 1, TERR.road], ['chuva', 'rain', 0, TERR.road], ['gelo', 'none', 0, TERR.icy], ['neveFloresta', 'none', 0, TERR.snow]]) { clima(w, k); o.grip[nome] = vehGrip(v, terr); }
    const vo = window.vehicleOverlap, tf = window.terrainFor; window.vehicleOverlap = () => 0; window.terrainFor = () => TERR.road;   // pista livre e reta, so a aderencia muda
    const roda = (w, k, gas, steer, spd0, frames) => {
      clima(w, k); P.inVehicle = v; v.dying = false; v.destroyed = false; v.hp = 100; v.driverId = null; v.passId = null; v.x = 1500; v.y = 1500; v.face = 0; v.spd = spd0; v._lat = 0; v._st = 0;
      P.x = v.x; P.y = v.y; P.dead = false; P.hp = 100; touchGas = gas; touchSteer = steer; const ini = { x: v.x, y: v.y }; let lx = v.x, ly = v.y, lat = 0, desvio = 0;
      for (let i = 0; i < frames; i++) { lx = v.x; ly = v.y; updateP(1 / 60); if (!P.inVehicle) break; lat = Math.max(lat, Math.abs(v._lat || 0)); }
      const mov = Math.atan2(v.y - ly, v.x - lx); let d = Math.abs(mov - v.face); while (d > Math.PI) d = Math.abs(d - 2 * Math.PI);
      const r = { lat, desvio: d * 180 / Math.PI, spd: v.spd, dx: v.x - ini.x, dy: v.y - ini.y }; touchGas = 0; touchSteer = 0; return r;
    };
    o.curvaSeca = roda('none', 0, 1, 1, 80, 80);
    o.curvaNeve = roda('none', 1, 1, 1, 80, 80);
    o.retaNeve = roda('none', 1, 1, 0, 80, 80);
    o.freioSeco = roda('none', 0, -1, 0, 100, 60);
    o.freioNeve = roda('none', 1, -1, 0, 100, 60);
    o.banguelaSeco = roda('none', 0, 0, 0, 100, 60);   // soltar o acelerador (sem frear) por 1 s
    o.banguelaNeve = roda('none', 1, 0, 0, 100, 60);
    o.arrancaSeco = roda('none', 0, 1, 0, 0, 60);
    o.arrancaNeve = roda('none', 1, 1, 0, 0, 60);
    o.batida = (() => { window.vehicleOverlap = vo; window.terrainFor = tf; return 1; })();
    P.inVehicle = null; clima('none', 0);
    return o;
  });
  ok(r.neva < -28 && r.neva < r.limpo - 20, 'nevando na cidade, de noite, o frio passa do limite (' + r.limpo.toFixed(0) + ' -> ' + r.neva.toFixed(0) + ')');
  ok(r.chaoNevado < r.limpo - 5 && r.chaoNevado > r.neva, 'so a neve no chao ainda esfria, menos que nevando (' + r.chaoNevado.toFixed(0) + ')');
  ok(r.florestaNeve > r.neva + 10, 'a floresta nao ganha o frio forte da cidade (' + r.florestaNeve.toFixed(0) + ')');
  ok(JSON.stringify(r.cold) === '[false,true,false,true]', 'coldWx: cidade sem neve nao, com neve sim, floresta nao, mapa da neve sim ' + JSON.stringify(r.cold));
  ok(r.molhou > .3 && r.tempFim < -20, 'nevando ao relento a roupa molha e o corpo esfria (molhado ' + r.molhou.toFixed(2) + ', temp ' + r.tempFim.toFixed(0) + ')');
  ok(r.secoWet === 0 && r.secoTemp > -15, 'sem neve nada disso acontece (molhado ' + r.secoWet.toFixed(2) + ', temp ' + r.secoTemp.toFixed(0) + ')');
  const g = r.grip;
  ok(g.seco === 1 && g.neve < .65 && g.nevando < .65 && g.chuva < 1 && g.chuva > .8 && g.gelo < .45 && g.neveFloresta < .7, 'aderencia: seco 1, neve ' + g.neve.toFixed(2) + ', chuva ' + g.chuva.toFixed(2) + ', gelo ' + g.gelo.toFixed(2) + ', neve do mapa ' + g.neveFloresta.toFixed(2));
  ok(r.curvaSeca.lat === 0 && r.curvaSeca.desvio < 1, 'no seco a curva nao derrapa (desvio ' + r.curvaSeca.desvio.toFixed(1) + ' graus)');
  ok(r.curvaNeve.lat > 8 && r.curvaNeve.desvio > 6, 'com neve a curva derrapa (deslize ' + r.curvaNeve.lat.toFixed(0) + ', desvio ' + r.curvaNeve.desvio.toFixed(1) + ' graus)');
  ok(r.retaNeve.lat < 1 && r.retaNeve.desvio < 1, 'em linha reta o carro nao desliza de lado');
  ok(r.freioNeve.spd > r.freioSeco.spd + 5, 'freia pior com neve (' + r.freioNeve.spd.toFixed(0) + ' contra ' + r.freioSeco.spd.toFixed(0) + ')');
  ok(r.banguelaSeco.spd > r.freioSeco.spd + 5, 'soltar o acelerador freia MENOS que o freio no seco (banguela ' + r.banguelaSeco.spd.toFixed(0) + ' contra freio ' + r.freioSeco.spd.toFixed(0) + ' apos 1 s)');
  ok(r.banguelaNeve.spd > r.freioNeve.spd, 'soltar o acelerador freia MENOS que o freio com neve (banguela ' + r.banguelaNeve.spd.toFixed(0) + ' contra freio ' + r.freioNeve.spd.toFixed(0) + ')');
  ok(r.banguelaSeco.spd < 90, 'a banguela ainda desacelera de verdade, nao flutua para sempre (' + r.banguelaSeco.spd.toFixed(0) + ' apos 1 s)');
  ok(r.arrancaNeve.spd < r.arrancaSeco.spd, 'arranca mais devagar com neve (' + r.arrancaNeve.spd.toFixed(0) + ' contra ' + r.arrancaSeco.spd.toFixed(0) + ')');
  ok(!errs.length, 'sem erros de script ' + errs.join('|'));
  await b.close(); console.log(bad ? 'FALHOU ' + bad : 'TUDO OK'); process.exit(bad ? 1 : 0);
})();
