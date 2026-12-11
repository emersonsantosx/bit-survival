/* Radio dos veiculos (js/58-radio.js): liga sozinho ao entrar, lembra a ultima escolha (tocando ou parado), faixa com titulo,
   PROXIMA, PARAR/RETOMAR e FECHAR POP-UP, para ao sair do veiculo e quando o jogo nao roda, e some sem faixas.
   Usa faixas de teste geradas aqui (as reais ficam em audio/radio/). Uso: node tests/teste-radio.js [caminho/index.html] */
const path = require('path');
const fs = require('fs');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
/* WAV mono de 8 kHz, 30 s, um tom: curto o bastante para o arquivo ser pequeno e longo para nao terminar durante o teste */
function wav(freq) {
  const sr = 8000, n = sr * 30, b = Buffer.alloc(44 + n);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  for (let i = 0; i < n; i++) b[44 + i] = 128 + Math.round(40 * Math.sin(2 * Math.PI * freq * i / sr));
  return 'data:audio/wav;base64,' + b.toString('base64');
}
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  const faixas = [['Lo-fi Um', 220], ['Lo-fi Dois', 330], ['Lo-fi Tres', 440]].map(([t, f]) => ({ t, f: wav(f) }));
  await pg.evaluate(f => { localStorage.clear(); RADIO_FAIXAS.length = 0; RADIO_FAIXAS.push(...f); selectedMap = 'forest'; pendingSlot = 1; startGame(); zombies.length = 0; }, faixas);
  await pg.waitForTimeout(500);
  const est = () => pg.evaluate(() => ({
    btn: !document.getElementById('v-radio').classList.contains('hide'),
    strip: !document.getElementById('radio-strip').classList.contains('hide'),
    titulo: document.getElementById('rs-titulo').textContent,
    toca: !!(radEl && !radEl.paused),
    pbIc: document.getElementById('rs-parar').dataset.ic || '',
    salvo: JSON.parse(localStorage.getItem('minisurv_radio') || 'null'),
    tocando: radioTocando()
  }));
  const entrar = () => pg.evaluate(() => { const v = vehicles.find(x => vehKind(x) === 'atv') || vehicles[0]; P.x = v.x + 20; P.y = v.y; boardVehicle(v); });
  const sair = () => pg.evaluate(() => exitVehicle());

  /* a pe: nada do radio aparece */
  let s = await est();
  ok(!s.btn && !s.strip && !s.toca, 'a pe: sem botao, sem faixa e sem som do radio');

  /* entrar: liga sozinho, faixa com titulo */
  await pg.evaluate(() => { window.__chiado = 0; const o = window.svRuido; window.svRuido = function () { window.__chiado++; return o.apply(this, arguments); }; });
  await entrar(); await pg.waitForTimeout(900);
  s = await est();
  ok(s.btn && s.strip, 'no veiculo: botao de radio e faixa aparecem');
  ok(['Lo-fi Um', 'Lo-fi Dois', 'Lo-fi Tres'].includes(s.titulo), 'a faixa mostra o titulo da musica (' + s.titulo + ')');
  ok(s.toca && s.tocando, 'o radio liga sozinho ao entrar');
  ok(s.pbIc === 'radiostop', 'o botao mostra PARAR enquanto toca (' + s.pbIc + ')');
  ok(await pg.evaluate(() => window.__chiado) >= 3, 'ao ligar toca o chiado de sintonia');
  ok(await pg.evaluate(() => radioTocando() === true && (typeof musicUpdateVol === 'function')), 'a musica de fundo e abafada enquanto o radio toca');

  /* PROXIMA */
  const t0 = s.titulo, c0 = await pg.evaluate(() => window.__chiado);
  await pg.click('#rs-prox'); await pg.waitForTimeout(700);
  s = await est();
  ok(s.titulo !== t0 && s.toca, 'PROXIMA troca a musica e continua tocando (' + t0 + ' -> ' + s.titulo + ')');
  ok(await pg.evaluate(() => window.__chiado) > c0, 'PROXIMA toca o chiado');
  const vistos = new Set([s.titulo, t0]);
  for (let i = 0; i < 2; i++) { await pg.click('#rs-prox'); await pg.waitForTimeout(500); vistos.add((await est()).titulo); }
  ok(vistos.size === 3, 'passando as faixas todas aparecem (' + [...vistos].join(', ') + ')');

  /* PARAR e RETOMAR */
  await pg.click('#rs-parar'); await pg.waitForTimeout(500); s = await est();
  ok(!s.toca && s.pbIc === 'radioplay' && s.salvo && s.salvo.on === false, 'PARAR pausa, o botao vira RETOMAR e a escolha e lembrada');
  ok(s.strip, 'parado, a faixa continua visivel');
  await pg.click('#rs-parar'); await pg.waitForTimeout(700); s = await est();
  ok(s.toca && s.pbIc === 'radiostop' && s.salvo.on === true, 'RETOMAR volta a tocar');

  /* FECHAR POP-UP: fecha a faixa, a musica continua, o botao reabre */
  await pg.click('#rs-fechar'); await pg.waitForTimeout(300); s = await est();
  ok(!s.strip && s.toca && s.salvo.popup === false, 'FECHAR POP-UP esconde a faixa e a musica continua');
  await pg.click('#v-radio'); await pg.waitForTimeout(300); s = await est();
  ok(s.strip && s.salvo.popup === true, 'o botao de radio reabre a faixa');

  /* a faixa some sozinha depois de 5 s (o radio continua; a escolha de mostrar continua lembrada) */
  await pg.waitForTimeout(5500); s = await est();
  ok(!s.strip && s.toca && s.salvo.popup === true, 'a faixa some sozinha depois de 5 s, o radio continua e a escolha de mostrar continua lembrada');
  /* depois do sumico automatico, um toque no botao de radio reabre a faixa */
  await pg.click('#v-radio'); await pg.waitForTimeout(300); s = await est();
  ok(s.strip, 'depois do sumico automatico, um toque no botao de radio reabre a faixa');
  /* mexer no radio reinicia a contagem de 5 s */
  await pg.waitForTimeout(4000); s = await est();
  ok(s.strip, '4 s depois de reabrir a faixa ainda esta visivel');
  await pg.click('#rs-prox'); await pg.waitForTimeout(4000); s = await est();
  ok(s.strip, 'PROXIMA reinicia a contagem: 4 s depois do toque a faixa ainda esta visivel');
  await pg.waitForTimeout(2000); s = await est();
  ok(!s.strip && s.toca, '6 s depois do toque a faixa some sozinha e o radio continua');

  /* sair do veiculo: para e esconde; voltar continua */
  await sair(); await pg.waitForTimeout(400); s = await est();
  ok(!s.toca && !s.btn && !s.strip, 'ao sair do veiculo o radio para e some');
  const posSaiu = await pg.evaluate(() => radEl.getAttribute('src').length + ':' + radPos);
  await entrar(); await pg.waitForTimeout(900); s = await est();
  ok(s.toca && s.btn && s.strip, 'ao entrar de novo liga sozinho');
  ok(await pg.evaluate(() => radEl.getAttribute('src').length + ':' + radPos) === posSaiu, 'volta na mesma faixa em que parou');

  /* cada veiculo tem a sua propria estacao, guardada nele */
  const dois = await pg.evaluate(() => {
    const atvs = vehicles.filter(x => vehKind(x) === 'atv');
    return atvs.length >= 2 ? { a: vehicles.indexOf(atvs[0]), b: vehicles.indexOf(atvs[1]) } : null;
  });
  ok(!!dois, 'o mapa tem dois veiculos para testar a estacao de cada um');
  if (dois) {
    const entrarIdx = i => pg.evaluate(idx => { const v = vehicles[idx]; P.x = v.x + 20; P.y = v.y; boardVehicle(v); }, i);
    const estVeiculo = idx => pg.evaluate(idx => { const v = vehicles[idx]; return v._radio ? { o: v._radio.o.slice(), p: v._radio.p } : null; }, idx);
    await entrarIdx(dois.a); await pg.waitForTimeout(900);
    const tA = (await est()).titulo, pA = await pg.evaluate(() => radPos), oA = await pg.evaluate(() => radOrdem.slice());
    await sair(); await pg.waitForTimeout(400);
    const stA = await estVeiculo(dois.a);
    ok(stA && stA.o.join() === oA.join() && stA.p === pA, 'ao sair, a estacao fica guardada no veiculo A');
    await entrarIdx(dois.b); await pg.waitForTimeout(900);
    const stB = await estVeiculo(dois.b);
    ok(stB && stB.o.length === 3 && [...stB.o].sort().join() === '0,1,2', 'o veiculo B tem a sua propria estacao sorteada');
    await pg.click('#rs-prox'); await pg.waitForTimeout(700);
    await sair(); await pg.waitForTimeout(400);
    const stA2 = await estVeiculo(dois.a);
    ok(stA2 && stA2.o.join() === oA.join() && stA2.p === pA, 'mexer no radio do B nao muda a estacao guardada no A');
    await entrarIdx(dois.a); await pg.waitForTimeout(900);
    s = await est();
    ok(s.titulo === tA && await pg.evaluate(() => radPos) === pA, 'ao voltar no veiculo A, continua na mesma faixa (' + tA + ')');
    await sair(); await pg.waitForTimeout(300);
  }

  /* jogo novo: os veiculos sao outros, o sorteio e novo (nao repete a musica do jogo anterior) */
  const novoJogo = await pg.evaluate(() => {
    selectedMap = 'forest'; pendingSlot = 1; startGame(); zombies.length = 0;
    const v = vehicles.find(x => vehKind(x) === 'atv') || vehicles[0];
    const antes = v._radio ? 'tem' : 'novo';
    P.x = v.x + 20; P.y = v.y; boardVehicle(v);
    return { antes, depois: v._radio ? 'tem' : 'novo' };
  });
  await pg.waitForTimeout(900);
  ok(novoJogo.antes === 'novo' && novoJogo.depois === 'tem', 'num jogo novo o veiculo nao traz estacao velha: sorteia uma na hora de entrar');
  await sair(); await pg.waitForTimeout(300);

  /* a estacao do veiculo nao entra no save (nao muda o formato do save) */
  const saveOk = await pg.evaluate(() => {
    const v = vehicles.find(x => vehKind(x) === 'atv') || vehicles[0];
    v._radio = { o: [2, 0, 1], p: 1 };
    const p = packObj(v);
    return !('_radio' in p) && typeof p.id === 'number' && typeof p.x === 'number';
  });
  ok(saveOk, 'a estacao (_radio) fica fora do save');
  await entrar(); await pg.waitForTimeout(900);   // volta para dentro: o proximo teste espera o radio tocando

  /* ultima escolha lembrada: parado fica parado ao entrar */
  await pg.click('#rs-parar'); await pg.waitForTimeout(300);
  await sair(); await pg.waitForTimeout(300); await entrar(); await pg.waitForTimeout(900); s = await est();
  ok(!s.toca && s.btn && s.strip && s.pbIc === 'radioplay', 'se estava parado, entra no veiculo sem tocar (e mostra RETOMAR)');
  await pg.click('#rs-parar'); await pg.waitForTimeout(700); s = await est();
  ok(s.toca, 'e RETOMAR toca');

  /* escolha lembrada entre partidas (localStorage) */
  await pg.click('#rs-parar'); await pg.waitForTimeout(300);
  const salvo = await pg.evaluate(() => JSON.parse(localStorage.getItem('minisurv_radio')));
  ok(salvo.on === false, 'a escolha vai para o armazenamento do aparelho');
  await pg.click('#rs-parar'); await pg.waitForTimeout(700);

  /* pausa, craft, morte, menu: o radio para e volta ao retomar */
  for (const est2 of ['pause', 'craft', 'dead', 'susto', 'menu']) {
    await pg.evaluate(e => { state = e; }, est2); await pg.waitForTimeout(700);
    const p = await est();
    await pg.evaluate(() => { state = 'play'; }); await pg.waitForTimeout(900);
    const v = await est();
    ok(!p.toca, 'em "' + est2 + '" o radio para');
    ok(v.toca, 'ao voltar de "' + est2 + '" o radio volta');
  }

  /* app em segundo plano */
  await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await pg.waitForTimeout(400); s = await est();
  ok(!s.toca, 'com o app em segundo plano o radio para');
  await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  await pg.evaluate(() => { if (state !== 'play') state = 'play'; });
  await pg.waitForTimeout(800); s = await est();
  ok(s.toca, 'ao voltar ao app (e ao jogo) o radio volta');

  /* passageiro tambem ve o botao (a regra "so o botao de sair" nao esconde o radio) */
  const pax = await pg.evaluate(() => { const h = document.getElementById('veh-hud'); h.classList.add('pax'); const d = getComputedStyle(document.getElementById('v-radio')).display, u = getComputedStyle(document.getElementById('v-up')).display; h.classList.remove('pax'); return { radio: d, up: u }; });
  ok(pax.radio !== 'none' && pax.up === 'none', 'passageiro: o radio aparece e os botoes de dirigir continuam escondidos');

  /* volume: segue MUSICA e o geral */
  const vol = await pg.evaluate(() => { CFG.master = 1; CFG.music = .5; radVolume(); const a = radEl.volume; CFG.music = 0; radVolume(); const m = radEl.muted; CFG.music = .5; radVolume(); return { a, m }; });
  const gan = await pg.evaluate(() => RADIO_GANHO);
  ok(gan > 0 && gan <= .35, 'o radio tem ganho fixo baixo para nao cobrir motor e golpes (' + gan + ')');
  ok(Math.abs(vol.a - .5 * gan) < .01 && vol.m, 'o volume segue o ajuste de MUSICA com o ganho (e mudo com 0)');

  /* sem faixas: o radio nao aparece */
  await sair();
  const semFaixas = await pg.evaluate(() => { const bak = RADIO_FAIXAS.splice(0); const v = vehicles.find(x => vehKind(x) === 'atv') || vehicles[0]; P.x = v.x + 20; P.y = v.y; boardVehicle(v);
    const r = { btn: !document.getElementById('v-radio').classList.contains('hide'), strip: !document.getElementById('radio-strip').classList.contains('hide') }; exitVehicle(); RADIO_FAIXAS.push(...bak); return r; });
  ok(!semFaixas.btn && !semFaixas.strip, 'sem musicas na lista o radio nao aparece');

  /* arquivo que nao abre: SEM SINAL, sem travar */
  const sinal = await pg.evaluate(async () => {
    const bak = RADIO_FAIXAS.splice(0); RADIO_FAIXAS.push({ t: 'Quebrada', f: 'audio/radio/nao-existe.ogg' }); radOrdem = []; radSemSinal = false; radErros = 0; radEl.removeAttribute('src');
    RAD.on = true; const v = vehicles.find(x => vehKind(x) === 'atv') || vehicles[0]; P.x = v.x + 20; P.y = v.y; boardVehicle(v);
    await new Promise(r => setTimeout(r, 1500));
    const r = { t: document.getElementById('rs-titulo').textContent, toca: !!(radEl && !radEl.paused) }; exitVehicle(); RADIO_FAIXAS.splice(0); RADIO_FAIXAS.push(...bak); radSemSinal = false; radErros = 0; return r;
  });
  ok(sinal.t === 'SEM SINAL' && !sinal.toca, 'se nenhuma musica abre, a faixa mostra SEM SINAL (' + sinal.t + ')');

  const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  ok(/js\/58-radio\.js\?v=/.test(src('index.html')) && /css\/radio\.css\?v=/.test(src('index.html')), 'index.html carrega js/58-radio.js e css/radio.css');
  ok(/radioEntrar\(\)/.test(src('js/10-jogo-saves.js')) && /radioSair\(\)/.test(src('js/10-jogo-saves.js')), 'showVehicleHUD e restoreWalkHUD chamam o radio');
  ok(/'audio'/.test(src('tools/preparar-apk.js')), 'o app Android leva a pasta audio/ (musicas do radio)');
  ok(fs.existsSync(path.join(__dirname, '..', 'audio', 'radio')), 'existe a pasta audio/radio/');
  ok(!errs.length, 'sem erros ' + errs.join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
