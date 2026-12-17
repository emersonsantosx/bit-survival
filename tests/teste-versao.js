/* Versao desatualizada (js/44-versao.js): le o package.json publicado sem cache, avisa no multiplayer, botao ATUALIZAR AGORA (so no navegador)
   e sala so com a mesma versao, dizendo quem precisa atualizar. Serve o jogo por um servidor local, como o link.
   Uso: node tests/teste-versao.js. Sai com codigo 1 se algo falhar. */
const path = require('path'), fs = require('fs'), http = require('http');
const root = path.join(__dirname, '..');
const { chromium } = require('playwright');
(async () => {
  let bad = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  let publicada = null; const pedidos = [];
  const srv = http.createServer((q, s) => {
    const u = new URL(q.url, 'http://x'), f = path.join(root, u.pathname === '/' ? 'index.html' : u.pathname);
    pedidos.push(q.url);
    if (!f.startsWith(root + path.sep) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
    let corpo = fs.readFileSync(f);
    if (u.pathname === '/package.json' && publicada) corpo = String(corpo).replace(/("version"\s*:\s*")[^"]+/, '$1' + publicada);
    s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(f)] || 'text/xml', 'Cache-Control': 'max-age=600' });
    s.end(corpo);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const link = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch(); const errs = [];
  const abrir = async (app) => {
    const ctx = await b.newContext({ viewport: { width: 640, height: 320 }, hasTouch: true, isMobile: true });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    if (app) await ctx.addInitScript(() => { window.Capacitor = {}; window.__versaoPublicada = '9.9.9'; });
    const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(e.message));
    await pg.goto(link); await pg.waitForTimeout(300); return pg;
  };
  const visivel = (pg, id) => pg.evaluate(i => { const e = document.getElementById(i); return !!e.offsetParent || getComputedStyle(e).display !== 'none' && !e.closest('.hide'); }, id);
  const multi = async pg => { await pg.click('#btnMulti'); await pg.evaluate(() => VERSAO_JOGO.conferir()); };

  let pg = await abrir();
  ok(await pg.evaluate(() => VERSAO_JOGO.comparar('1.9.0', '1.10.0') < 0 && VERSAO_JOGO.comparar('2.0.0', '1.99.99') > 0 && VERSAO_JOGO.comparar('', '1.0.0') < 0 && VERSAO_JOGO.limpa('<b>') === ''), 'compara versoes por numero e descarta texto estranho');
  await multi(pg);
  ok(pedidos.some(u => u.startsWith('/package.json?agora=')), 'abrir o multiplayer consulta a versao publicada sem cache');
  ok(!(await visivel(pg, 'mpVer')), 'em dia: nenhum aviso');
  await pg.context().close();

  publicada = '9.9.9'; pg = await abrir(); await multi(pg);
  const txt = await pg.textContent('#mpVerTxt'), atual = await pg.evaluate(() => GAME_VERSION);
  ok(await visivel(pg, 'mpVer') && txt.includes(atual) && txt.includes('9.9.9'), 'desatualizado: o aviso mostra as duas versoes');
  ok(await visivel(pg, 'mpVerBtn'), 'no navegador ha o botao ATUALIZAR AGORA');
  const cabe = await pg.evaluate(() => ['mpVer', 'btnMPHost', 'btnMPJoin', 'btnMPBack'].every(i => { const r = document.getElementById(i).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }));
  ok(cabe, 'em tela baixa (640x320) o aviso e os tres botoes cabem');
  await pg.evaluate(() => localStorage.setItem('prova', 'fica'));
  pedidos.length = 0;
  await Promise.all([pg.waitForURL(/\?v=9\.9\.9-\d+/), pg.click('#mpVerBtn')]);
  await pg.waitForLoadState('load');
  ok(pedidos.includes('/') && pedidos.some(u => u.startsWith('/?v=9.9.9-')), 'ATUALIZAR renova a pagina guardada e abre num endereco novo');
  ok(await pg.evaluate(() => localStorage.getItem('prova') === 'fica'), 'o progresso guardado continua');
  await pg.context().close();

  pg = await abrir(true); await multi(pg);
  ok(await visivel(pg, 'mpVer') && /APK/.test(await pg.textContent('#mpVerTxt')) && !(await visivel(pg, 'mpVerBtn')), 'no app: orienta instalar o APK novo, sem botao');
  await pg.context().close();

  publicada = null; pg = await abrir();
  /* host */
  const H = await pg.evaluate(async () => {
    window.requestAnimationFrame = () => 0; window.loadPeerJS = () => {};
    mpSlot = 0; mpHostStart(); document.getElementById('btnHostCreate').click();
    const tenta = (name, ver) => { const c = { open: true, sent: [], h: {}, send(m) { this.sent.push(m); }, close() { this.open = false; }, on(e, f) { this.h[e] = f; } };
      hostAcceptConn(c); const d = { type: 'hello', name }; if (ver !== undefined) d.ver = ver; c.h.data(d);
      return { c, aviso: document.getElementById('lobVer').textContent, visto: !document.getElementById('lobVer').classList.contains('hide') }; };
    const o = {};
    const velho = tenta('Ana', '1.0.0'), antigo = tenta('Bia'), novo = tenta('Caio', '9.0.0'), igual = tenta('Davi', GAME_VERSION);
    await new Promise(r => setTimeout(r, 500));
    o.velho = velho; o.antigo = antigo; o.novo = novo; o.igual = igual;
    for (const k in o) { const x = o[k]; o[k] = { msg: x.c.sent[0] || null, aberta: x.c.open, aviso: x.aviso, visto: x.visto }; }
    o.jogadores = mpPlayersList().length; o.v = GAME_VERSION; return o;
  });
  ok(H.velho.msg.why === 'versao' && H.velho.msg.ver === H.v && !H.velho.aberta && H.velho.visto && /Ana.*1\.0\.0.*atualizar/.test(H.velho.aviso), 'host recusa versao mais velha e avisa quem precisa atualizar');
  ok(!H.antigo.msg && !H.antigo.aberta && /Bia.*antiga/.test(H.antigo.aviso), 'versao sem numero (ate 1.2.0): fecha sem mensagem errada e avisa o host');
  ok(!H.novo.aberta && /Caio.*mais nova.*atualize/.test(H.novo.aviso), 'convidado mais novo: o aviso diz que o host precisa atualizar');
  ok(H.igual.msg.type === 'welcome' && H.igual.msg.ver === H.v && H.igual.aberta && H.jogadores === 2, 'mesma versao entra normalmente');
  await pg.context().close();

  /* convidado */
  const convidado = async (msg, app) => {
    const p = await abrir(app);
    const r = await p.evaluate(m => {
      window.requestAnimationFrame = () => 0; window.loadPeerJS = () => {};
      showScreen('mpjoinscreen'); mpJoinStart('ABC123');
      const c = { open: true, sent: [], h: {}, send(x) { this.sent.push(x); }, close() { this.open = false; }, on(e, f) { this.h[e] = f; } };
      MP.conn = c; setupConn(c, false); c.h.open(); const hello = c.sent[0];
      c.h.data(m); c.h.data({ type: 'worldInit', seed: 5, map: 'forest' }); c.h.data({ type: 'start', map: 'forest' });
      const st = document.getElementById('joinStatus'), bt = document.getElementById('btnJoinUpdate');
      const caixa = [st, bt, document.getElementById('btnJoinConnect')].every(e => e.classList.contains('hide') || e.getBoundingClientRect().bottom <= innerHeight);
      return { hello, v: GAME_VERSION, enviados: c.sent.map(x => x.type), texto: st.textContent, erro: st.classList.contains('err'), botao: !bt.classList.contains('hide'),
        fora: !MP.active && state === 'menu', semMundo: MP.seed !== 5, caixa };
    }, msg);
    await p.context().close(); return r;
  };
  let r = await convidado({ type: 'full', why: 'versao', ver: '9.9.9' });
  ok(r.hello.ver === r.v, 'o convidado informa a versao ao entrar');
  ok(r.fora && r.erro && /mais antiga que a do host \(9\.9\.9\)/.test(r.texto) && r.botao, 'convidado desatualizado: motivo e botao ATUALIZAR AGORA');
  ok(r.caixa, 'o erro e os botoes cabem na tela baixa');
  r = await convidado({ type: 'welcome', id: 'g1', idx: 1, ig: 0 });
  ok(r.fora && r.semMundo && r.enviados.includes('leave') && /host está com uma versão antiga/i.test(r.texto) && !r.botao, 'host antigo: o convidado sai, libera a vaga e le que o host precisa atualizar');
  r = await convidado({ type: 'full', why: 'versao', ver: '1.0.0' });
  ok(r.fora && /host está com a versão 1\.0\.0/i.test(r.texto) && !r.botao, 'host mais velho: pede para o host atualizar');
  r = await convidado({ type: 'full', why: 'versao', ver: '9.9.9' }, true);
  ok(/APK/.test(r.texto) && !r.botao, 'convidado no app: orienta o APK, sem botao');
  ok(errs.length === 0, 'sem erros de JS (' + errs.join(' | ') + ')');
  await b.close(); srv.close(); console.log(bad ? '\n' + bad + ' falha(s)' : '\nTodos os testes passaram'); process.exit(bad ? 1 : 0);
})();
