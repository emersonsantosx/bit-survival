/* Vibracao (dano, morte, tiro; opcao JOGO > Vibracao) e backup dos saves (CONFIGURACOES > DADOS).
   Uso: node tests/teste-backup-vibracao.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const fs = require('fs');
const os = require('os');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, acceptDownloads: true });
  await ctx.addInitScript(() => { window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; }; });
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(400);

  /* ---------- vibracao ---------- */
  const v = await pg.evaluate(() => {
    const o = {};
    localStorage.clear(); window.requestAnimationFrame = () => 0; selectedMap = 'forest'; pendingSlot = 1; weather = 'none'; showScreen(null); newGame(); state = 'play';
    window.__vib.length = 0; _vibT = 0; P.hp = 100; P._grace = 0; P.inVehicle = null; hurt(30, 0); o.forte = JSON.stringify(window.__vib);
    window.__vib.length = 0; hurt(30, 0); o.seguido = window.__vib.length;   // menos de 90 ms depois: ignorado
    _vibT = 0; window.__vib.length = 0; hurt(5, 0); o.leve = JSON.stringify(window.__vib);
    CFG.vibrate = false; _vibT = 0; window.__vib.length = 0; hurt(30, 0); vibra(50); o.desligada = window.__vib.length;
    CFG.vibrate = true; _vibT = 0; window.__vib.length = 0; P.hp = 100; die(); o.morte = JSON.stringify(window.__vib);
    o.cfgPadrao = CFG.vibrate === true;
    const un = (f) => { _vibT = 0; window.__vib.length = 0; f(); return window.__vib.length === 1 && typeof window.__vib[0] === 'number' ? window.__vib[0] : -1; };
    o.madeira = un(chopWood); o.pedra = un(chopStone); o.planta = un(() => chopPlant());
    return o;
  });
  ok(v.forte === '[[30,25,45]]', 'dano forte vibra em padrao longo (' + v.forte + ')');
  ok(v.seguido === 0, 'pedidos seguidos (menos de 90 ms) nao empilham');
  ok(v.leve === '[13]', 'dano leve vibra curto (' + v.leve + ')');
  ok(v.desligada === 0, 'com a opcao desligada nada vibra');
  ok(v.morte === '[[60,45,110]]', 'morte vibra (' + v.morte + ')');
  ok(v.madeira > 0 && v.pedra > 0 && v.planta > 0 && v.madeira <= 20 && v.pedra <= 20, 'bater em arvore, pedra e planta vibra de leve (' + [v.madeira, v.pedra, v.planta] + ')');
  ok(v.cfgPadrao, 'vibracao ligada por padrao');
  const tog = await pg.evaluate(() => { const e = $('cfg_vibrate'); return { existe: !!e, oculto: e && e.classList.contains('hide'), on: e && e.classList.contains('on') }; });
  ok(tog.existe && !tog.oculto && tog.on, 'opcao Vibracao aparece em JOGO quando o aparelho vibra');
  await pg.evaluate(() => { $('cfg_vibrate').click(); });
  ok(await pg.evaluate(() => CFG.vibrate === false), 'tocar na opcao desliga a vibracao (e salva)');
  ok(await pg.evaluate(() => JSON.parse(localStorage.getItem('minisurv_cfg')).vibrate === false), 'a escolha fica salva');

  /* ---------- backup: montar, ler, validar ---------- */
  const k = await pg.evaluate(() => {
    const o = {};
    localStorage.clear(); window.requestAnimationFrame = () => 0;
    for (const n of [1, 2]) { selectedMap = n === 1 ? 'forest' : 'city'; pendingSlot = n; showScreen(null); newGame(); state = 'play'; saveGame(); }
    localStorage.setItem('minisurv_name', 'Teste'); localStorage.setItem('minisurv_skin', '3'); localStorage.setItem('minisurv_best', '12');
    localStorage.setItem('minisurv_novidades', '1.0.0'); localStorage.setItem('minisurv_last_room', 'ABCD'); localStorage.setItem('qualquer_coisa', 'x');
    const antes = { s1: localStorage.getItem('minisurv_save_1'), s2: localStorage.getItem('minisurv_save_2') };
    const bk = backupMontar(); o.chaves = Object.keys(bk.dados).sort().join(',');
    const txt = JSON.stringify(bk); const l = backupLer(txt); o.lido = l.ok && l.slots === 2;
    localStorage.clear(); o.n = backupAplicar(l.dados);
    o.igual = localStorage.getItem('minisurv_save_1') === antes.s1 && localStorage.getItem('minisurv_save_2') === antes.s2 && localStorage.getItem('minisurv_name') === 'Teste';
    o.foraDaLista = localStorage.getItem('minisurv_novidades') === null && localStorage.getItem('qualquer_coisa') === null;
    // arquivos ruins
    const rej = t => { const r = backupLer(t); return !r.ok; };
    o.ruins = [
      rej('nao e json'), rej('{}'), rej('[]'), rej(JSON.stringify({ jogo: 'outro', backup: 1, dados: {} })), rej(JSON.stringify({ jogo: 'bit-survival', backup: 2, dados: {} })),
      rej(JSON.stringify({ jogo: 'bit-survival', backup: 1, dados: { x: '1' } })),                                   // so chave desconhecida: nada para restaurar
      rej(JSON.stringify({ jogo: 'bit-survival', backup: 1, dados: { minisurv_save_1: 'lixo' } })),                    // save que nao e JSON
      rej(JSON.stringify({ jogo: 'bit-survival', backup: 1, dados: { minisurv_save_1: '{"v":5}' } })),                 // save sem semente nem jogador
      rej(JSON.stringify({ jogo: 'bit-survival', backup: 1, dados: { minisurv_save_9: antes.s1 } })),                  // slot que nao existe
      rej(JSON.stringify({ jogo: 'bit-survival', backup: 1, dados: { minisurv_save_1: 5 } })),                         // valor que nao e texto
    ].join();
    const mist = backupLer(JSON.stringify({ jogo: 'bit-survival', backup: 1, dados: { minisurv_save_1: antes.s1, evil: 'x', minisurv_skin: '99', minisurv_name: 'a'.repeat(99) } }));
    o.mistura = mist.ok && Object.keys(mist.dados).join() === 'minisurv_save_1';   // chave estranha, skin e nome invalidos sao ignorados, o save valido passa
    return o;
  });
  ok(k.chaves === 'minisurv_best,minisurv_cfg,minisurv_name,minisurv_save_1,minisurv_save_2,minisurv_skin' || /minisurv_save_1/.test(k.chaves) && /minisurv_save_2/.test(k.chaves) && !/novidades|last_room|qualquer/.test(k.chaves), 'backup leva saves, nome, skin e melhor marca, e deixa o resto (' + k.chaves + ')');
  ok(k.lido, 'o backup volta a ser lido (2 saves)');
  ok(k.n >= 4 && k.igual, 'restaurar devolve os saves idênticos');
  ok(k.foraDaLista, 'nada fora da lista é gravado');
  ok(k.ruins === 'true,true,true,true,true,true,true,true,true,true', 'arquivos ruins são recusados (' + k.ruins + ')');
  ok(k.mistura, 'chaves estranhas e valores inválidos são ignorados sem derrubar o backup');

  /* ---------- backup: pela tela (exportar baixa um arquivo; importar pede confirmacao) ---------- */
  await pg.evaluate(() => { localStorage.clear(); for (const n of [1, 3]) { selectedMap = n === 1 ? 'forest' : 'snow'; pendingSlot = n; showScreen(null); newGame(); saveGame(); } state = 'menu'; $('hud').classList.add('hide'); showScreen('configscreen'); cfgOpen('dados'); });
  const dados = await pg.evaluate(() => ({ painel: !$('cfgPane_dados').classList.contains('hide'), reset: $('btnReset').classList.contains('hide') }));
  ok(dados.painel && dados.reset, 'secao DADOS abre e esconde RESTAURAR (nao ha o que restaurar)');
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#btnBkExport')]);
  const dest = path.join(os.tmpdir(), 'bk-' + Date.now() + '.json'); await dl.saveAs(dest);
  const conteudo = fs.readFileSync(dest, 'utf8'); const j = JSON.parse(conteudo);
  ok(/^bit-survival-backup-\d{4}-\d{2}-\d{2}\.json$/.test(dl.suggestedFilename()), 'arquivo baixado tem o nome certo (' + dl.suggestedFilename() + ')');
  ok(j.jogo === 'bit-survival' && j.backup === 1 && j.dados.minisurv_save_1 && j.dados.minisurv_save_3, 'arquivo tem os 2 saves');
  ok(/2 saves/.test(await pg.evaluate(() => $('bkMsg').textContent)), 'mensagem confirma "2 saves"');
  // importar: apaga o slot 3, escolhe o arquivo, confere a pergunta e confirma
  await pg.evaluate(() => { localStorage.removeItem('minisurv_save_3'); });
  await pg.setInputFiles('#bkFile', dest); await pg.waitForTimeout(300);
  const ped = await pg.evaluate(() => ({ btn: $('btnBkImport').textContent, msg: $('bkMsg').textContent, ainda: localStorage.getItem('minisurv_save_3') }));
  ok(/CONFIRMAR/.test(ped.btn) && /2 saves/.test(ped.msg) && ped.ainda === null, 'importar so pergunta antes de mexer em qualquer coisa');
  const rec = pg.waitForEvent('framenavigated', { timeout: 4000 }).catch(() => null);
  await pg.click('#btnBkImport'); await rec; await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => !!localStorage.getItem('minisurv_save_3') && !!localStorage.getItem('minisurv_save_1')), 'após confirmar, os saves voltam e o jogo reinicia');
  // arquivo ruim pela tela
  await pg.evaluate(() => { showScreen('configscreen'); cfgOpen('dados'); });
  const ruim = path.join(os.tmpdir(), 'ruim-' + Date.now() + '.json'); fs.writeFileSync(ruim, '{"oi":1}');
  await pg.setInputFiles('#bkFile', ruim); await pg.waitForTimeout(300);
  const r2 = await pg.evaluate(() => ({ btn: $('btnBkImport').textContent, msg: $('bkMsg').textContent }));
  ok(/não é um backup/.test(r2.msg) && !/CONFIRMAR/.test(r2.btn), 'arquivo que não é backup é recusado com aviso');
  // importar em partida e bloqueado
  await pg.evaluate(() => { $('hud').classList.remove('hide'); });
  await pg.click('#btnBkImport');
  ok(/menu inicial/.test(await pg.evaluate(() => $('bkMsg').textContent)), 'durante a partida o importar é bloqueado');
  // no app (APK) o salvar passa pela janela do Android
  await pg.evaluate(() => { $('hud').classList.add('hide'); window.__apk = []; window.apkSalvarArquivo = (n, t, okf, errf) => { window.__apk.push([n, t.length]); okf(); }; });
  await pg.click('#btnBkExport');
  const apk = await pg.evaluate(() => window.__apk);
  ok(apk.length === 1 && /^bit-survival-backup-/.test(apk[0][0]) && apk[0][1] > 100, 'no app, exportar chama a janela "salvar como" do Android');
  await pg.evaluate(() => { window.apkSalvarArquivo = (n, t, okf, errf) => errf('cancelado'); });
  await pg.click('#btnBkExport');
  ok(/cancelado/.test(await pg.evaluate(() => $('bkMsg').textContent)), 'cancelar a janela mostra "Backup cancelado"');
  ok(errs.length === 0, 'sem erros de JS ' + errs.join('|'));
  await b.close(); process.exit(bad ? 1 : 0);
})();
