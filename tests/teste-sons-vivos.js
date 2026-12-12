/* Sons vivos (js/57-sons-vivos.js): ataque proprio de cada tipo de zumbi (so no golpe), agua (torneira, garrafa, lago, poco)
   e curativos. Renderiza cada som num contexto offline e confere que e audivel, que os 10 tipos de zumbi soam diferentes,
   que respeita o volume de efeitos e que o jogo chama os sons nos lugares certos.
   Uso: node tests/teste-sons-vivos.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const fs = require('fs');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; startGame(); zombies.length = 0; });
  await pg.waitForTimeout(400);

  /* renderiza o que fn() toca; devolve pico, energia, taxa de cruzamento por zero e energia em 3 faixas (grave, medio, agudo) */
  await pg.evaluate(() => {
    window.__render = async (fn, sfx) => {
      aud();
      const off = new OfflineAudioContext(1, 44100 * 1.6, 44100), real = { AC, nbuf, AOUT };
      const nb = off.createBuffer(1, nbuf.length, 44100); nb.copyToChannel(nbuf.getChannelData(0), 0);
      AC = off; nbuf = nb; AOUT = off.createGain(); AOUT.connect(off.destination);
      const cm = CFG.master, cs = CFG.sfx; CFG.master = 1; CFG.sfx = sfx == null ? 1 : sfx;
      for (const k in _sndT) delete _sndT[k];
      try { fn(); } finally { AC = real.AC; nbuf = real.nbuf; AOUT = real.AOUT; CFG.master = cm; CFG.sfx = cs; }
      const d = (await off.startRendering()).getChannelData(0);
      let pk = 0, e = 0, zc = 0, last = 0, act = 0;
      for (let i = 0; i < d.length; i++) { const s = d[i]; pk = Math.max(pk, Math.abs(s)); e += s * s; if (i && (s >= 0) !== (d[i - 1] >= 0)) zc++; }
      { let c = 0; for (let i = 0; i < d.length; i++) { c += d[i] * d[i]; if (c < e * .97) act = i / 44100; } }   // quando 97% da energia ja tocou
      // 3 faixas com passa-baixa de um polo (300 Hz e 2 kHz)
      const lp = fc => { const a = 1 - Math.exp(-2 * Math.PI * fc / 44100), y = new Float32Array(d.length); let v = 0; for (let i = 0; i < d.length; i++) { v += a * (d[i] - v); y[i] = v; } return y; };
      const l1 = lp(300), l2 = lp(2000); let e1 = 0, e2 = 0;
      for (let i = 0; i < d.length; i++) { e1 += l1[i] * l1[i]; e2 += (l2[i] - l1[i]) ** 2; }
      const et = e || 1e-12;
      return { pk, rms: Math.sqrt(e / d.length), zc: zc / d.length * 44100 / 1000, dur: act, low: e1 / et, mid: e2 / et };
    };
  });

  /* ---- ataque de cada tipo ---- */
  const NOMES = ['Comum', 'Rapido', 'Acougueiro', 'Chefe', 'Cuspidor', 'Rastejante', 'Gritador', 'Inchado', 'Furioso', 'Yeti'];
  const atk = [];
  for (let k = 0; k < 10; k++) {
    const r = await pg.evaluate(k => __render(() => zumbiAtaqueSom({ kind: k }, { gain: 1, pan: 0 })), k);
    atk.push(r);
    console.log(NOMES[k].padEnd(11), JSON.stringify(r, (_, v) => typeof v === 'number' ? +v.toFixed(3) : v));
    ok(r.pk > .02, NOMES[k] + ': audivel (pico ' + r.pk.toFixed(3) + ')');
    ok(r.pk < 1.2, NOMES[k] + ': sem estourar (pico ' + r.pk.toFixed(3) + ')');
    ok(r.dur > .05 && r.dur < 1.3, NOMES[k] + ': curto, um golpe so (' + r.dur.toFixed(2) + ' s)');
  }
  /* distancia entre tipos: perfil de faixas + cruzamentos por zero + duracao; nenhum par pode soar igual */
  const feat = r => [r.low * 2, r.mid * 2, Math.min(1, r.zc / 3), r.dur / 1.2];
  let minD = 9, par = '';
  for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) {
    const a = feat(atk[i]), c = feat(atk[j]), d = Math.hypot(...a.map((x, n) => x - c[n]));
    if (d < minD) { minD = d; par = NOMES[i] + ' x ' + NOMES[j]; }
  }
  ok(minD > .06, 'os 10 tipos soam diferentes (par mais proximo: ' + par + ', distancia ' + minD.toFixed(3) + ')');
  ok(atk[2].dur > .3 && atk[2].dur > atk[0].dur * 2, 'Acougueiro: motor longo da motosserra');
  ok(atk[3].low > atk[6].low && atk[3].low > atk[1].low, 'Chefe e mais grave que o Gritador e o Rapido');
  ok(atk[6].mid + atk[1].mid > atk[3].mid + atk[9].mid, 'Gritador e Rapido mais agudos que Chefe e Yeti');

  /* ---- volume de efeitos ---- */
  const mudo = await pg.evaluate(() => __render(() => zumbiAtaqueSom({ kind: 2 }, { gain: 1, pan: 0 }), 0));
  ok(mudo.pk === 0, 'efeitos no zero: silencio (' + mudo.pk + ')');
  const meio = await pg.evaluate(() => __render(() => zumbiAtaqueSom({ kind: 2 }, { gain: 1, pan: 0 }), .5));
  ok(meio.pk < atk[2].pk * .75, 'efeitos pela metade: mais baixo (' + meio.pk.toFixed(3) + ' < ' + atk[2].pk.toFixed(3) + ')');

  /* ---- so no ataque: parado, ferido e morrendo continuam com a voz de sempre ---- */
  const rot = await pg.evaluate(() => {
    P.x = 1000; P.y = 1000; P.inside = null;
    const z = { kind: 2, x: 1050, y: 1000 }, n = { atk: 0 }, o = window.zumbiAtaqueSom;
    window.zumbiAtaqueSom = () => { n.atk++; return true; };
    for (const a of ['idle', 'alert', 'hurt', 'death']) { for (const k in _sndT) delete _sndT[k]; try { zombieVoice(z, a); } catch (e) {} }
    const semAtaque = n.atk;
    for (const k in _sndT) delete _sndT[k]; zombieVoice(z, 'attack');
    const comAtaque = n.atk - semAtaque;
    window.zumbiAtaqueSom = o;
    return { semAtaque, comAtaque };
  });
  ok(rot.semAtaque === 0, 'idle, alerta, ferido e morte nao usam o som de ataque (' + rot.semAtaque + ')');
  ok(rot.comAtaque === 1, 'zombieVoice(attack) usa o som do tipo (' + rot.comAtaque + ')');

  /* ---- agua ---- */
  const ag = {};
  const dif = (a, c) => Math.abs(a.mid - c.mid) + Math.abs(a.low - c.low) + Math.abs(a.dur - c.dur) / 2;
  for (const [nome, modo, en] of [['torneira', 'torneira', false], ['torneiraEncher', 'torneira', true], ['garrafa', 'garrafa', false], ['lago', 'lago', false], ['lagoEncher', 'lago', true], ['poco', 'poco', false], ['pocoEncher', 'poco', true]]) {
    ag[nome] = await pg.evaluate(([m, e]) => __render(() => somAgua(m, e)), [modo, en]);
    ok(ag[nome].pk > .01 && ag[nome].pk < 1.2, 'agua ' + nome + ': audivel e sem estourar (' + ag[nome].pk.toFixed(3) + ')');
    ok(ag[nome].dur > .2, 'agua ' + nome + ': dura mais que um estalo (' + ag[nome].dur.toFixed(2) + ' s)');
  }
  ok(dif(ag.torneiraEncher, ag.torneira) > .03, 'encher a garrafa e beber na torneira soam diferentes');
  ok(dif(ag.torneira, ag.garrafa) > .05, 'torneira e garrafa soam diferentes');
  /* encher a garrafa (opcao 1, glug-glug): sem o chiado agudo do fio — energia concentrada no medio (glugs 220-730 Hz), agudo limitado */
  for (const n of ['torneiraEncher', 'lagoEncher', 'pocoEncher']) {
    const r = ag[n], hi = 1 - r.low - r.mid;
    ok(r.pk > .15, 'encher ' + n + ': audivel (pico ' + r.pk.toFixed(3) + ')');
    ok(r.mid > .4, 'encher ' + n + ': energia no medio, nos glugs (mid ' + r.mid.toFixed(2) + ')');
    ok(hi < .35, 'encher ' + n + ': sem chiado agudo (agudo ' + hi.toFixed(2) + ')');
  }
  ok(dif(ag.torneiraEncher, ag.lagoEncher) < .05 && dif(ag.torneiraEncher, ag.pocoEncher) < .05, 'encher: o mesmo glug-glug na torneira, no lago e no poco');
  const agMudo = await pg.evaluate(() => __render(() => somAgua('torneira', false), 0));
  ok(agMudo.pk === 0, 'agua respeita o volume de efeitos');
  const cur = {};
  for (const t of ['bandagem', 'kit']) { cur[t] = await pg.evaluate(t => __render(() => somCurativo(t)), t); ok(cur[t].pk > .01, 'curativo ' + t + ' audivel (' + cur[t].pk.toFixed(3) + ')'); }

  /* ---- motor do quadriciclo (ATV, floresta) ---- */
  const atv = await pg.evaluate(() => {
    const v = vehicles.find(x => vehKind(x) === 'atv') || vehicles[0];
    return v ? { x: v.x, y: v.y } : null;
  });
  ok(!!atv, 'o mapa da floresta tem um quadriciclo para testar o motor');
  const eng = async (spd, sfx) => await pg.evaluate(async ([s, f]) => {
    const v = vehicles.find(x => vehKind(x) === 'atv') || vehicles[0];
    P.inVehicle = v; v.spd = s;
    const r = await __render(() => motorATVUpdate(), f);
    P.inVehicle = null; v.spd = 0;
    return r;
  }, [spd, sfx]);
  const eIdle = await eng(0), ePeak = await eng(98);
  console.log('motor marcha lenta', JSON.stringify(eIdle, (_, v) => typeof v === 'number' ? +v.toFixed(3) : v));
  console.log('motor apice      ', JSON.stringify(ePeak, (_, v) => typeof v === 'number' ? +v.toFixed(3) : v));
  ok(eIdle.pk > .01 && eIdle.pk < 1.2, 'motor na marcha lenta: audivel e sem estourar (' + eIdle.pk.toFixed(3) + ')');
  ok(ePeak.pk > eIdle.pk * 1.3, 'motor no apice: mais alto que na marcha lenta (' + ePeak.pk.toFixed(3) + ' > ' + eIdle.pk.toFixed(3) + ')');
  ok(ePeak.zc > eIdle.zc * 1.5, 'motor no apice: o giro sobe (mais cruzamentos por zero: ' + ePeak.zc.toFixed(2) + ' > ' + eIdle.zc.toFixed(2) + ')');
  ok(ePeak.low > .5, 'motor e grave, como o diesel/quatro-tempos escolhido (grave ' + ePeak.low.toFixed(2) + ')');
  const eMudo = await eng(98, 0);
  ok(eMudo.pk === 0, 'motor respeita o volume de efeitos (' + eMudo.pk + ')');
  const eFora = await pg.evaluate(async () => {
    P.inVehicle = null;
    const r = await __render(() => motorATVUpdate());
    return r;
  });
  ok(eFora.pk < .005, 'fora do veiculo: motor calado (' + eFora.pk.toFixed(3) + ')');
  const eCarro = await pg.evaluate(async () => {
    selectedMap = 'city';
    const v = vehicles.find(x => vehKind(x) === 'atv') || vehicles[0];
    P.inVehicle = v; v.spd = 98;
    const r = await __render(() => motorATVUpdate());
    P.inVehicle = null; v.spd = 0; selectedMap = 'forest';
    return r;
  });
  ok(eCarro.pk < .005, 'fora da floresta: o carro da cidade continua mudo (' + eCarro.pk.toFixed(3) + ')');
  await pg.evaluate(() => { P.inVehicle = null; motorATVStop(); });

  /* ---- motor do buggy (V8, deserto) ---- */
  const bNaFloresta = await pg.evaluate(async () => {
    const v = vehicles.find(x => vehKind(x) === 'atv') || vehicles[0];
    P.inVehicle = v; v.spd = 98;
    const r = await __render(() => motorBuggyUpdate());
    P.inVehicle = null; v.spd = 0;
    return r;
  });
  ok(bNaFloresta.pk < .005, 'na floresta: o motor do buggy continua mudo (' + bNaFloresta.pk.toFixed(3) + ')');
  await pg.evaluate(() => { selectedMap = 'desert'; pendingSlot = 1; startGame(); zombies.length = 0; });
  await pg.waitForTimeout(400);
  const bug = await pg.evaluate(() => {
    const v = vehicles.find(x => vehKind(x) === 'buggy') || vehicles[0];
    return v ? { x: v.x, y: v.y } : null;
  });
  ok(!!bug, 'o mapa do deserto tem um buggy para testar o motor');
  const engB = async (spd, sfx) => await pg.evaluate(async ([s, f]) => {
    const v = vehicles.find(x => vehKind(x) === 'buggy') || vehicles[0];
    P.inVehicle = v; v.spd = s;
    const r = await __render(() => motorBuggyUpdate(), f);
    P.inVehicle = null; v.spd = 0;
    return r;
  }, [spd, sfx]);
  const bIdle = await engB(0), bPeak = await engB(108);
  console.log('buggy marcha lenta', JSON.stringify(bIdle, (_, v) => typeof v === 'number' ? +v.toFixed(3) : v));
  console.log('buggy apice       ', JSON.stringify(bPeak, (_, v) => typeof v === 'number' ? +v.toFixed(3) : v));
  ok(bIdle.pk > .01 && bIdle.pk < 1.2, 'buggy na marcha lenta: audivel e sem estourar (' + bIdle.pk.toFixed(3) + ')');
  ok(bPeak.pk > bIdle.pk * 1.3, 'buggy no apice: mais alto que na marcha lenta (' + bPeak.pk.toFixed(3) + ' > ' + bIdle.pk.toFixed(3) + ')');
  ok(bPeak.zc > bIdle.zc * 1.5, 'buggy no apice: o giro sobe (mais cruzamentos por zero: ' + bPeak.zc.toFixed(2) + ' > ' + bIdle.zc.toFixed(2) + ')');
  ok(bPeak.low > .5, 'buggy e grave, como o V8 escolhido (grave ' + bPeak.low.toFixed(2) + ')');
  const bMudo = await engB(108, 0);
  ok(bMudo.pk === 0, 'buggy respeita o volume de efeitos (' + bMudo.pk + ')');
  const bFora = await pg.evaluate(async () => {
    P.inVehicle = null;
    const r = await __render(() => motorBuggyUpdate());
    return r;
  });
  ok(bFora.pk < .005, 'fora do veiculo: motor do buggy calado (' + bFora.pk.toFixed(3) + ')');
  const aNoDeserto = await pg.evaluate(async () => {
    const v = vehicles.find(x => vehKind(x) === 'buggy') || vehicles[0];
    P.inVehicle = v; v.spd = 108;
    const r = await __render(() => motorATVUpdate());
    P.inVehicle = null; v.spd = 0;
    return r;
  });
  ok(aNoDeserto.pk < .005, 'no deserto: o motor do ATV continua mudo (' + aNoDeserto.pk.toFixed(3) + ')');
  await pg.evaluate(() => { P.inVehicle = null; motorBuggyStop(); selectedMap = 'forest'; pendingSlot = 1; startGame(); zombies.length = 0; });
  await pg.waitForTimeout(400);

  /* ---- motor da moto de neve (turbo, neve) ---- */
  const sNaFloresta = await pg.evaluate(async () => {
    const v = vehicles.find(x => vehKind(x) === 'atv') || vehicles[0];
    P.inVehicle = v; v.spd = 98;
    const r = await __render(() => motorSledUpdate());
    P.inVehicle = null; v.spd = 0;
    return r;
  });
  ok(sNaFloresta.pk < .005, 'na floresta: o motor da moto de neve continua mudo (' + sNaFloresta.pk.toFixed(3) + ')');
  await pg.evaluate(() => { selectedMap = 'snow'; pendingSlot = 1; startGame(); zombies.length = 0; });
  await pg.waitForTimeout(400);
  const sled = await pg.evaluate(() => {
    const v = vehicles.find(x => vehKind(x) === 'sled') || vehicles[0];
    return v ? { x: v.x, y: v.y } : null;
  });
  ok(!!sled, 'o mapa da neve tem uma moto de neve para testar o motor');
  const engS = async (spd, sfx) => await pg.evaluate(async ([s, f]) => {
    const v = vehicles.find(x => vehKind(x) === 'sled') || vehicles[0];
    P.inVehicle = v; v.spd = s;
    const r = await __render(() => motorSledUpdate(), f);
    P.inVehicle = null; v.spd = 0;
    return r;
  }, [spd, sfx]);
  const sIdle = await engS(0), sPeak = await engS(122);
  console.log('moto marcha lenta', JSON.stringify(sIdle, (_, v) => typeof v === 'number' ? +v.toFixed(3) : v));
  console.log('moto apice       ', JSON.stringify(sPeak, (_, v) => typeof v === 'number' ? +v.toFixed(3) : v));
  ok(sIdle.pk > .01 && sIdle.pk < 1.2, 'moto na marcha lenta: audivel e sem estourar (' + sIdle.pk.toFixed(3) + ')');
  ok(sPeak.pk > sIdle.pk * 1.3, 'moto no apice: mais alto que na marcha lenta (' + sPeak.pk.toFixed(3) + ' > ' + sIdle.pk.toFixed(3) + ')');
  ok(sPeak.zc > sIdle.zc * 1.5, 'moto no apice: o giro sobe (mais cruzamentos por zero: ' + sPeak.zc.toFixed(2) + ' > ' + sIdle.zc.toFixed(2) + ')');
  ok(sPeak.low > .6, 'moto escura, com corpo grave e sem o agudo enjoado (grave ' + sPeak.low.toFixed(2) + ')');
  ok(1 - sPeak.low - sPeak.mid < .15, 'moto sem o agudo do assobio e do filtro aberto (agudo ' + (1 - sPeak.low - sPeak.mid).toFixed(2) + ')');
  ok(sPeak.pk < .09, 'moto de neve mais baixa para nao cobrir o lo-fi do radio (pico ' + sPeak.pk.toFixed(3) + ')');
  const sledGanho = await pg.evaluate(() => typeof SLED_GANHO === 'number' ? SLED_GANHO : null);
  ok(sledGanho !== null && sledGanho > 0 && sledGanho <= .7, 'ganho da moto de neve reduzido (SLED_GANHO=' + sledGanho + ')');
  const sMudo = await engS(122, 0);
  ok(sMudo.pk === 0, 'moto respeita o volume de efeitos (' + sMudo.pk + ')');
  const sFora = await pg.evaluate(async () => {
    P.inVehicle = null;
    const r = await __render(() => motorSledUpdate());
    return r;
  });
  ok(sFora.pk < .005, 'fora do veiculo: motor da moto calado (' + sFora.pk.toFixed(3) + ')');
  const abNaNeve = await pg.evaluate(async () => {
    const v = vehicles.find(x => vehKind(x) === 'sled') || vehicles[0];
    P.inVehicle = v; v.spd = 122;
    const a = await __render(() => motorATVUpdate());
    const b = await __render(() => motorBuggyUpdate());
    P.inVehicle = null; v.spd = 0;
    return { a: a.pk, b: b.pk };
  });
  ok(abNaNeve.a < .005 && abNaNeve.b < .005, 'na neve: os motores do ATV e do buggy continuam mudos (' + abNaNeve.a.toFixed(3) + ', ' + abNaNeve.b.toFixed(3) + ')');
  await pg.evaluate(() => { P.inVehicle = null; motorSledStop(); selectedMap = 'forest'; pendingSlot = 1; startGame(); zombies.length = 0; });
  await pg.waitForTimeout(400);

  /* ---- motor do carro (popular 1.0 tres cilindros, cidade) ---- */
  const cNaFloresta = await pg.evaluate(async () => {
    const v = vehicles.find(x => vehKind(x) === 'atv') || vehicles[0];
    P.inVehicle = v; v.spd = 98;
    const r = await __render(() => motorCarUpdate());
    P.inVehicle = null; v.spd = 0;
    return r;
  });
  ok(cNaFloresta.pk < .005, 'na floresta: o motor do carro continua mudo (' + cNaFloresta.pk.toFixed(3) + ')');
  await pg.evaluate(() => { selectedMap = 'city'; pendingSlot = 1; startGame(); zombies.length = 0; });
  await pg.waitForTimeout(400);
  const car = await pg.evaluate(() => {
    const v = vehicles.find(x => vehKind(x) === 'car') || vehicles[0];
    return v ? { x: v.x, y: v.y } : null;
  });
  ok(!!car, 'o mapa da cidade tem um carro para testar o motor');
  const engC = async (spd, sfx) => await pg.evaluate(async ([s, f]) => {
    const v = vehicles.find(x => vehKind(x) === 'car') || vehicles[0];
    P.inVehicle = v; v.spd = s;
    const r = await __render(() => motorCarUpdate(), f);
    P.inVehicle = null; v.spd = 0;
    return r;
  }, [spd, sfx]);
  const cIdle = await engC(0), cPeak = await engC(118);
  console.log('carro marcha lenta', JSON.stringify(cIdle, (_, v) => typeof v === 'number' ? +v.toFixed(3) : v));
  console.log('carro apice       ', JSON.stringify(cPeak, (_, v) => typeof v === 'number' ? +v.toFixed(3) : v));
  ok(cIdle.pk > .01 && cIdle.pk < 1.2, 'carro na marcha lenta: audivel e sem estourar (' + cIdle.pk.toFixed(3) + ')');
  ok(cPeak.pk > cIdle.pk * 1.3, 'carro no apice: mais alto que na marcha lenta (' + cPeak.pk.toFixed(3) + ' > ' + cIdle.pk.toFixed(3) + ')');
  ok(cPeak.zc > cIdle.zc * 1.5, 'carro no apice: o giro sobe (mais cruzamentos por zero: ' + cPeak.zc.toFixed(2) + ' > ' + cIdle.zc.toFixed(2) + ')');
  ok(cPeak.low > .5, 'carro com corpo grave, o ronco grave do 1.0 tres cilindros (grave ' + cPeak.low.toFixed(2) + ')');
  ok(1 - cPeak.low - cPeak.mid < .2, 'carro sem o agudo enjoado (agudo ' + (1 - cPeak.low - cPeak.mid).toFixed(2) + ')');
  ok(cPeak.pk < .06, 'carro mais baixo para nao cobrir o lo-fi do radio (pico ' + cPeak.pk.toFixed(3) + ')');
  const carGanho = await pg.evaluate(() => typeof CAR_GANHO === 'number' ? CAR_GANHO : null);
  ok(carGanho !== null && carGanho > 0 && carGanho <= .7, 'ganho do carro reduzido (CAR_GANHO=' + carGanho + ')');
  const cMudo = await engC(118, 0);
  ok(cMudo.pk === 0, 'carro respeita o volume de efeitos (' + cMudo.pk + ')');
  const cFora = await pg.evaluate(async () => {
    P.inVehicle = null;
    const r = await __render(() => motorCarUpdate());
    return r;
  });
  ok(cFora.pk < .005, 'fora do veiculo: motor do carro calado (' + cFora.pk.toFixed(3) + ')');
  const absNaCidade = await pg.evaluate(async () => {
    const v = vehicles.find(x => vehKind(x) === 'car') || vehicles[0];
    P.inVehicle = v; v.spd = 118;
    const a = await __render(() => motorATVUpdate());
    const b = await __render(() => motorBuggyUpdate());
    const s = await __render(() => motorSledUpdate());
    P.inVehicle = null; v.spd = 0;
    return { a: a.pk, b: b.pk, s: s.pk };
  });
  ok(absNaCidade.a < .005 && absNaCidade.b < .005 && absNaCidade.s < .005, 'na cidade: os motores do ATV, do buggy e da moto continuam mudos (' + absNaCidade.a.toFixed(3) + ', ' + absNaCidade.b.toFixed(3) + ', ' + absNaCidade.s.toFixed(3) + ')');
  await pg.evaluate(() => { P.inVehicle = null; motorCarStop(); selectedMap = 'forest'; pendingSlot = 1; startGame(); zombies.length = 0; });
  await pg.waitForTimeout(400);

  /* ---- fogueira (brasas, 1.19.6) ----
     O som e continuo (base + chiado) com estalos agendados; o teste avanca
     fogueiraUpdate 96 vezes (1,6 s) dentro do render, para os estalos
     cairem ao longo da janela. A fogueira fica a 30 do jogador (dentro
     do alcance de 180); longe (300) e sem fogueira ela some sozinha. */
  const fogTem = await pg.evaluate(() => {
    campfires.push({ x: P.x + 30, y: P.y, t: 0, flicker: 0 });
    return campfires.length;
  });
  ok(fogTem > 0, 'tem uma fogueira perto do jogador para testar o som');
  const fogSom = async (sfx) => await pg.evaluate(async (f) => {
    const r = await __render(() => { for (let i = 0; i < 96; i++) fogueiraUpdate(1 / 60); }, f);
    return r;
  }, sfx);
  const fPerto = await fogSom();
  console.log('fogueira perto   ', JSON.stringify(fPerto, (_, v) => typeof v === 'number' ? +v.toFixed(3) : v));
  ok(fPerto.pk > .01 && fPerto.pk < 1.2, 'fogueira perto: audivel e sem estourar (' + fPerto.pk.toFixed(3) + ')');
  ok(fPerto.rms > .01, 'fogueira perto: a base continua soando no nivel do som aprovado (' + fPerto.rms.toFixed(3) + ')');
  ok(fPerto.low > .3, 'fogueira e grave, como as brasas escolhidas (grave ' + fPerto.low.toFixed(2) + ')');
  const fMudo = await fogSom(0);
  ok(fMudo.pk === 0, 'fogueira respeita o volume de efeitos (' + fMudo.pk + ')');
  const fLonge = await pg.evaluate(async () => {
    const c = campfires[campfires.length - 1]; c.x = P.x + 300; c.y = P.y;
    const r = await __render(() => { for (let i = 0; i < 96; i++) fogueiraUpdate(1 / 60); });
    return r;
  });
  ok(fLonge.pk < .005, 'fogueira longe (300): some sozinha (' + fLonge.pk.toFixed(3) + ')');
  const fSem = await pg.evaluate(async () => {
    campfires.length = 0;
    const r = await __render(() => { for (let i = 0; i < 96; i++) fogueiraUpdate(1 / 60); });
    return r;
  });
  ok(fSem.pk < .005, 'sem fogueira: some sozinha (' + fSem.pk.toFixed(3) + ')');
  await pg.evaluate(() => { fogueiraStop(); });

  /* ---- plop da pesca (gravacao, 1.19.7) ---- */
  await pg.evaluate(() => { aud(); carregarPlop(); });
  await pg.waitForFunction(() => plopBuf, { timeout: 5000 });
  const plop = await pg.evaluate(() => __render(() => somPescaPlop()));
  console.log('plop da pesca   ', JSON.stringify(plop, (_, v) => typeof v === 'number' ? +v.toFixed(3) : v));
  ok(plop.pk > .05 && plop.pk < .4, 'plop da pesca: audivel e sem estourar (' + plop.pk.toFixed(3) + ')');
  ok(plop.low + plop.mid > .5, 'plop e grave/medio, como a gravacao escolhida (grave ' + plop.low.toFixed(2) + ' medio ' + plop.mid.toFixed(2) + ')');
  ok(plop.dur < .8, 'plop e curto, como um lancamento (' + plop.dur.toFixed(2) + 's)');
  const plopMudo = await pg.evaluate(() => __render(() => somPescaPlop(), 0));
  ok(plopMudo.pk === 0, 'plop respeita o volume de efeitos (' + plopMudo.pk + ')');
  const plopFallback = await pg.evaluate(async () => {
    const salvo = plopBuf; plopBuf = false;
    const r = await __render(() => somPescaPlop());
    plopBuf = salvo; return r;
  });
  ok(plopFallback.pk > .01, 'sem a gravacao, o lancamento volta o bipe (' + plopFallback.pk.toFixed(3) + ')');
  const pesca = await pg.evaluate(() => {
    P.fish = null;
    let tocou = 0; const orig = window.somPescaPlop;
    window.somPescaPlop = () => { tocou++; };
    const px = P.x, py = P.y, pf = P.face;
    let achou = false;
    if (lakes.length) {
      const l = lakes[0];
      P.x = l.cx + 20; P.y = l.cy;
      P.face = Math.atan2(l.cy - P.y, l.cx - P.x);
      tryFish();
      achou = true;
    }
    P.x = px; P.y = py; P.face = pf;
    window.somPescaPlop = orig;
    return { tocou, achou };
  });
  ok(pesca.achou, 'tem um lago perto do jogador para testar o lancamento');
  ok(pesca.tocou === 1, 'lancar a isca toca o plop (' + pesca.tocou + ')');

  /* ---- o jogo chama os sons nos lugares certos ---- */
  const uso = await pg.evaluate(() => {
    const n = { agua: [], cur: [] }, oa = window.somAgua, oc = window.somCurativo;
    window.somAgua = (m, e) => { n.agua.push(m + (e ? '+' : '')); };
    window.somCurativo = t => { n.cur.push(t); };
    P.inv = [{ t: 'water', n: 2 }, { t: 'bandage', n: 2 }, { t: 'medkit', n: 1 }]; P.water = 30; P.hp = 40; P.bleed = true; P.sick = 0;
    for (let i = 0; i < 3; i++) useItem(P.inv.findIndex(s => s.t === ['water', 'bandage', 'medkit'][i]));
    window.somAgua = oa; window.somCurativo = oc;
    return n;
  });
  ok(uso.agua.join() === 'garrafa', 'beber a garrafa toca o som de garrafa (' + uso.agua.join() + ')');
  ok(uso.cur.join() === 'bandagem,kit', 'bandagem e kit medico tocam o som deles (' + uso.cur.join() + ')');
  const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  const j10 = src('js/10-jogo-saves.js'), j23 = src('js/23-poco.js');
  ok(/motorATVUpdate\(\)/.test(src('js/11-pesca-update.js')), 'update() chama motorATVUpdate todo quadro');
  ok(/motorBuggyUpdate\(\)/.test(src('js/11-pesca-update.js')), 'update() chama motorBuggyUpdate todo quadro');
  ok(/motorSledUpdate\(\)/.test(src('js/11-pesca-update.js')), 'update() chama motorSledUpdate todo quadro');
  ok(/motorCarUpdate\(\)/.test(src('js/11-pesca-update.js')), 'update() chama motorCarUpdate todo quadro');
  ok(/fogueiraUpdate\(dt\)/.test(src('js/11-pesca-update.js')), 'update() chama fogueiraUpdate todo quadro');
  ok(/somPescaPlop\(\)/.test(src('js/11-pesca-update.js')), 'tryFish() toca o plop da pesca no lancamento');
  ok(/carregarPlop\(\)/.test(src('js/02-audio.js')), 'aud() carrega o plop da pesca assim que o audio existe');
  ok(/somAgua\('torneira',enche\)/.test(j10), 'torneira chama o som de agua');
  ok(/somAgua\('lago',enche\)/.test(j10), 'lago e fonte chamam o som de agua');
  ok(/somAgua\('poco',enche\)/.test(j23), 'poco chama o som de agua');
  ok(/class="?[^>]*>|js\/57-sons-vivos\.js\?v=/.test(src('index.html')), 'index.html carrega js/57-sons-vivos.js');

  /* ---- sons continuos calam quando o update() nao roda (pausa, craft, morte, susto) e voltam ao retomar ---- */
  await pg.evaluate(() => { selectedMap = 'forest'; pendingSlot = 1; startGame(); zombies.length = 0; });
  await pg.waitForTimeout(500);
  const ganhos = () => pg.evaluate(() => ({
    motor: motorATV ? +motorATV.out.gain.value.toFixed(4) : 0,
    fogo: fog ? +fog.out.gain.value.toFixed(4) : 0
  }));
  await pg.evaluate(() => {
    aud(); CFG.master = 1; CFG.sfx = 1;
    const v = vehicles.find(x => vehKind(x) === 'atv') || vehicles[0];
    P.x = v.x; P.y = v.y; P.inVehicle = v; v.spd = 80; v.hp = v.hp || 100; v.dying = false;
    campfires.push({ x: P.x + 40, y: P.y, t: 0, flicker: 0 });
  });
  await pg.waitForTimeout(900);
  const jogando = await ganhos();
  ok(jogando.motor > .02, 'jogando de quadriciclo: o motor toca (' + jogando.motor + ')');
  ok(jogando.fogo > .02, 'jogando perto da fogueira: ela toca (' + jogando.fogo + ')');
  for (const est of ['pause', 'craft', 'dead', 'susto']) {
    await pg.evaluate(e => { state = e; }, est);
    await pg.waitForTimeout(800);
    const g = await ganhos();
    ok(g.motor < .002 && g.fogo < .002, 'em "' + est + '" motor e fogueira calam (motor ' + g.motor + ', fogueira ' + g.fogo + ')');
    await pg.evaluate(() => {
      state = 'play';
      // o veiculo em banguela rola para longe da fogueira (a banguela e suave desde a 1.23.1):
      // volta para perto dela a cada ciclo, senao a fogueira sai do alcance de 180 e o teste mede distancia, nao o som
      const v = P.inVehicle, f = campfires[campfires.length - 1];
      if (v && f) { v.x = f.x - 40; v.y = f.y; v.spd = 80; P.x = v.x; P.y = v.y; }
    });
    await pg.waitForTimeout(800);
    const v = await ganhos();
    ok(v.motor > .02 && v.fogo > .02, 'ao voltar de "' + est + '" os dois voltam a tocar (motor ' + v.motor + ', fogueira ' + v.fogo + ')');
  }
  await pg.evaluate(() => { state = 'menu'; });
  await pg.waitForTimeout(800);
  const menu = await ganhos();
  ok(menu.motor < .002 && menu.fogo < .002, 'no menu motor e fogueira calam (motor ' + menu.motor + ', fogueira ' + menu.fogo + ')');
  await pg.evaluate(() => { state = 'play'; });
  ok(/contAtivos\(false\)/.test(src('js/15-missoes-ui-controles.js')), 'frame() cala os sons continuos quando o update() nao roda');

  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
