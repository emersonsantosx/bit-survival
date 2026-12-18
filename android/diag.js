/* ====================== DIAGNOSTICO DE ESCALA (SO NESTA BRANCH, NAO MESCLAR) ======================
   Carregado so no APK (tools/preparar-apk.js copia para js/diag.js). Mostra na tela o que o JOGO ve (innerWidth, visualViewport,
   variaveis --vv*, caixas dos elementos) e o que o ANDROID diz (acao "diag" do BitApp.java: WebView, janela, barras, camera, densidade),
   com uma linha do tempo de tudo que mudou desde a abertura. A linha do tempo da abertura anterior fica guardada (localStorage) e
   aparece na proxima abertura, para ver o que aconteceu no ciclo "abre bugado, fecha, abre certo".
   Toque no painel: ATUAL > HISTORICO > MINI > so as molduras.
   Moldura VERMELHA = viewport de layout (innerWidth x innerHeight). Moldura VERDE = area que o jogo usa (--vvl/--vvt/--vvw/--vvh).
   Se uma moldura nao aparece inteira no print, aquele lado esta fora da tela. */
(function(){
  const CHAVE='diag_escala_v1',MAX_SESSOES=3,MAX_LINHAS=70;
  const t0=Date.now();
  let nativo=null,nativoT=0,ultEvento='',ultEventoT=0,modo=0,sig='',linhas=[],sessoes=[],numero=1;
  const dec=n=>Math.round(n*100)/100;
  const ler=()=>{try{return JSON.parse(localStorage.getItem(CHAVE)||'{}');}catch(e){return {};}};
  const salvar=()=>{try{
    const guardadas=sessoes.slice(-(MAX_SESSOES-1));
    guardadas.push({n:numero,inicio:new Date(t0).toISOString().slice(11,19),linhas:linhas});
    localStorage.setItem(CHAVE,JSON.stringify({prox:numero+1,sessoes:guardadas}));
  }catch(e){}};
  {const g=ler();numero=g.prox||1;sessoes=Array.isArray(g.sessoes)?g.sessoes:[];}

  /* ---------- molduras ---------- */
  const css=document.createElement('style');
  css.textContent=[
    '#dgV,#dgG{position:fixed;pointer-events:none;box-sizing:border-box;z-index:2147483646}',
    '#dgV{left:0;top:0;right:0;bottom:0;border:2px solid #ff2a2a}',
    '#dgG{left:var(--vvl,0px);top:var(--vvt,0px);width:var(--vvw,100%);height:var(--vvh,100%);border:2px dashed #2aff5a}',
    '#dgP{position:fixed;left:6px;top:6px;z-index:2147483647;max-width:62vw;max-height:calc(100vh - 12px);overflow:hidden;box-sizing:border-box;',
      'background:rgba(0,0,0,.82);color:#9dff9d;border:1px solid #2aff5a;padding:3px 5px;font:9px/1.25 "Courier New",monospace;',
      'pointer-events:auto;touch-action:manipulation;-webkit-user-select:none;user-select:none}',
    '#dgB{display:flex;gap:3px;margin-bottom:3px}#dgB button{font:9px/1.2 "Courier New",monospace;background:#143a1c;color:#9dff9d;border:1px solid #2aff5a;padding:2px 4px;margin:0;border-radius:0}',
    '#dgP b{color:#ffd24a;font-weight:normal}#dgP i{color:#ff6b6b;font-style:normal}#dgP u{color:#8ab4ff;text-decoration:none}'
  ].join('');
  document.head.appendChild(css);
  const molV=document.createElement('div');molV.id='dgV';
  const molG=document.createElement('div');molG.id='dgG';
  const painel=document.createElement('div');painel.id='dgP';
  const montar=()=>{document.body.appendChild(molV);document.body.appendChild(molG);document.body.appendChild(painel);};
  if(document.body)montar();else document.addEventListener('DOMContentLoaded',montar);
  const corpo=document.createElement('div');corpo.style.whiteSpace='pre';
  const botoes=document.createElement('div');botoes.id='dgB';
  painel.appendChild(botoes);painel.appendChild(corpo);
  painel.addEventListener('click',e=>{e.stopPropagation();modo=(modo+1)%5;desenhar();});
  painel.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});

  /* ---------- leitura do que o jogo ve ---------- */
  const cssNum=n=>{try{return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n));}catch(e){return NaN;}};
  const caixa=id=>{const e=document.getElementById(id);if(!e)return null;const r=e.getBoundingClientRect();return {l:Math.round(r.left),t:Math.round(r.top),r:Math.round(r.right),b:Math.round(r.bottom),w:Math.round(r.width),h:Math.round(r.height)};};
  function js(){
    const vv=window.visualViewport,d={};
    d.iw=window.innerWidth;d.ih=window.innerHeight;d.dpr=dec(window.devicePixelRatio||1);
    d.cw=document.documentElement.clientWidth;d.ch=document.documentElement.clientHeight;
    d.vvw=vv?dec(vv.width):null;d.vvh=vv?dec(vv.height):null;d.vvs=vv?dec(vv.scale):null;d.vvl=vv?dec(vv.offsetLeft):null;d.vvt=vv?dec(vv.offsetTop):null;
    d.sw=screen.width;d.sh=screen.height;d.ow=window.outerWidth;d.oh=window.outerHeight;
    d.cvw=cssNum('--vvw');d.cvh=cssNum('--vvh');d.cvl=cssNum('--vvl');d.cvt=cssNum('--vvt');d.ui=cssNum('--ui');d.al=cssNum('--apk-l');d.ar=cssNum('--apk-r');
    d.UIS=typeof UIS!=='undefined'?UIS:null;d.cfgui=typeof CFG!=='undefined'?CFG.ui:null;
    d.hud=caixa('hud');d.top=caixa('top');d.mm=caixa('mm');d.game=caixa('game');
    d.sx=window.scrollX;d.sy=window.scrollY;d.dw=document.documentElement.scrollWidth;
    return d;
  }
  const par=o=>o?o.w+'x'+o.h:'?';
  function assinatura(d){
    const n=nativo||{},wv=n.wv||{},ja=n.janela||{};
    return [d.iw,d.ih,d.cw,d.ch,d.vvw,d.vvh,d.vvs,d.vvl,d.vvt,d.dpr,d.cvw,d.cvh,d.cvl,d.cvt,d.ui,d.al,d.ar,wv.w,wv.h,ja.w,ja.h,d.sx,d.sy].join('|');
  }
  function resumo(d){
    const n=nativo||{},den=(n.real&&n.real.den)||d.dpr||1,wv=n.wv||{};
    return 'i'+d.iw+'x'+d.ih+' dpr'+d.dpr+' vv'+d.vvw+'x'+d.vvh+'@'+d.vvs+(d.vvl||d.vvt?' off'+d.vvl+','+d.vvt:'')+' css'+d.cvw+'x'+d.cvh+' ui'+d.ui+
      (wv.w?' wv'+wv.w+'x'+wv.h+'px den'+dec(den)+(n.cfg?' cfgdpi'+n.cfg.dpi+' f'+dec(n.cfg.fonte):''):'')+' ap'+d.al+'/'+d.ar+(d.sx||d.sy?' scroll'+d.sx+','+d.sy:'');
  }
  function registrar(tag){
    const d=js(),s=assinatura(d);
    if(s===sig)return;
    sig=s;
    linhas.push(((Date.now()-t0)/1000).toFixed(2)+'s '+tag+' '+resumo(d));
    if(linhas.length>MAX_LINHAS)linhas.splice(1,linhas.length-MAX_LINHAS);
    salvar();
  }

  /* ---------- leitura do que o Android diz ---------- */
  let pedindo=false;
  function pedirNativo(){
    if(pedindo||!window.cordova||!cordova.exec)return;
    pedindo=true;
    try{cordova.exec(o=>{pedindo=false;nativo=o;nativoT=Date.now();registrar('nativo');desenhar();},()=>{pedindo=false;},'BitApp','diag',[]);}
    catch(e){pedindo=false;}
  }

  /* ---------- painel ---------- */
  const linhaN=(nome,o)=>o?nome+' '+o.w+'x'+o.h+(o.x!==undefined&&(o.x||o.y)?' @'+o.x+','+o.y:'')+'\n':'';
  const insets=(nome,o)=>o?nome+' L'+o.l+' T'+o.t+' R'+o.r+' B'+o.b+'\n':'';
  const dp=(px,den)=>px!=null&&den?Math.round(px/den*10)/10:'?';
  function textoAtual(d){
    const n=nativo,den=n&&n.real?n.real.den:null;
    let s='<b>DIAG v3B abertura '+numero+'  '+((Date.now()-t0)/1000).toFixed(1)+'s</b>\n';
    s+='<u>JOGO</u> inner '+d.iw+'x'+d.ih+'  client '+d.cw+'x'+d.ch+'  dpr '+d.dpr+'\n';
    s+='vv '+d.vvw+'x'+d.vvh+' esc '+d.vvs+' off '+d.vvl+','+d.vvt+'  tela '+d.sw+'x'+d.sh+'  outer '+d.ow+'x'+d.oh+'\n';
    s+='css --vv '+d.cvw+'x'+d.cvh+' @'+d.cvl+','+d.cvt+'  --ui '+d.ui+'  UIS '+d.UIS+' cfg '+d.cfgui+'  apk L'+d.al+' R'+d.ar+'\n';
    s+='#hud '+(d.hud?d.hud.l+','+d.hud.t+' a '+d.hud.r+','+d.hud.b:'-')+'  #game '+(d.game?d.game.w+'x'+d.game.h:'-')+'\n';
    s+='#top '+(d.top?d.top.l+'..'+d.top.r:'-')+'  #mm '+(d.mm?d.mm.l+'..'+d.mm.r:'-')+'  rolagem '+d.dw+'\n';
    if(!n){s+='<i>ANDROID: sem resposta (nao e o APK ou o plugin nao respondeu)</i>\n';return s;}
    s+='<u>ANDROID</u> '+n.modelo+' sdk'+n.sdk+'\n'+(n.webview?'webview '+n.webview+'\n':'');
    s+='WebView '+(n.wv?n.wv.w+'x'+n.wv.h+'px ('+dp(n.wv.w,den)+'x'+dp(n.wv.h,den)+'dp) @'+n.wv.x+','+n.wv.y+' esc '+(n.wv.escala!=null?dec(n.wv.escala):'?')+' txt '+n.wv.textZoom:'?')+'\n';
    s+=linhaN('pai   ',n.pai)+linhaN('decor ',n.decor);
    s+=linhaN('janela',n.janela)+linhaN('jan.max',n.janelaMax);
    s+=linhaN('fisica',n.fisica);
    s+=insets('barras',n.barras)+insets('barMax',n.barrasMax)+insets('camera',n.camera);
    if(n.real)s+='tela real '+n.real.w+'x'+n.real.h+' den '+n.real.den+' dpi '+n.real.dpi+'  app '+n.app.w+'x'+n.app.h+' den '+n.app.den+'\n';
    if(n.cfg)s+='cfg dp '+n.cfg.w+'x'+n.cfg.h+' sw'+n.cfg.sw+' fonte '+n.cfg.fonte+' dpi '+n.cfg.dpi+' or '+n.cfg.or+'\n';
    s+='camMode '+n.modoCamera+' flags '+n.flags+' ui '+n.uiFlags+'\n';
    if(n.wv&&den){
      const dw=dec(n.wv.w/den-d.iw),dh=dec(n.wv.h/den-d.ih);
      s+=(Math.abs(dw)>2||Math.abs(dh)>2)?'<i>DIFERENCA WebView(dp) - inner: '+dw+' x '+dh+'</i>\n':'WebView(dp) = inner: ok\n';
      if(n.janela){
        const jw=dec(n.janela.w/den-d.iw);
        if(Math.abs(jw)>2)s+='<i>DIFERENCA janela(dp) - inner: '+jw+' de largura</i>\n';
      }
    }
    if(d.vvs&&Math.abs(d.vvs-1)>.01)s+='<i>ESCALA VISUAL '+d.vvs+' (deveria ser 1)</i>\n';
    return s;
  }
  function textoHistorico(){
    let s='<b>HISTORICO abertura '+numero+' (atual)</b>\n'+linhas.slice(-14).join('\n')+'\n';
    for(let i=sessoes.length-1;i>=0;i--){
      const x=sessoes[i];if(!x||x.n===numero)continue;
      s+='<b>abertura '+x.n+' ('+x.inicio+' UTC) '+(x.linhas?x.linhas.length:0)+' mudancas</b>\n'+(x.linhas||[]).slice(0,9).join('\n')+'\n';
      if(i>=sessoes.length-2)break;
    }
    return s;
  }
  /* elementos visiveis cujo retangulo passa da area da janela (innerWidth x innerHeight) */
  function estouram(){
    const iw=window.innerWidth,ih=window.innerHeight,lista=[];
    document.querySelectorAll('body *').forEach(e=>{
      if(e.closest('#dgP,#dgV,#dgG'))return;
      const r=e.getBoundingClientRect();if(!r.width||!r.height)return;
      const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0)return;
      const dir=r.right-iw,baixo=r.bottom-ih,esq=-r.left,cima=-r.top,m=Math.max(dir,baixo,esq,cima);
      if(m>1.5)lista.push({id:(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:'')||e.tagName.toLowerCase(),dir:Math.round(dir),baixo:Math.round(baixo),esq:Math.round(esq),cima:Math.round(cima),m});
    });
    lista.sort((a,b)=>b.m-a.m);return lista;
  }
  function textoEstoura(d){
    const l=estouram();
    let s='<b>ELEMENTOS FORA DA JANELA ('+l.length+')  inner '+d.iw+'x'+d.ih+'</b>\n';
    s+='(dir/baixo/esq/cima = quanto passa, em px de CSS)\n';
    for(const x of l.slice(0,22))s+=x.id.slice(0,26).padEnd(26)+' d'+x.dir+' b'+x.baixo+' e'+x.esq+' c'+x.cima+'\n';
    return s;
  }
  function desenhar(){
    const d=js();
    if(modo===4){painel.style.display='none';return;}
    painel.style.display='';
    if(modo===3){corpo.innerHTML='<b>D'+numero+'</b> i'+d.iw+'x'+d.ih+' vv'+d.vvw+'x'+d.vvh+'@'+d.vvs+' ui'+d.ui;return;}
    corpo.innerHTML=modo===0?textoAtual(d):modo===1?textoHistorico():textoEstoura(d);
  }
  /* no modo "so molduras" o painel some, mas um toque no canto superior esquerdo traz de volta */
  document.addEventListener('touchstart',e=>{
    if(modo!==4)return;const t=e.touches&&e.touches[0];
    if(t&&t.clientX<40&&t.clientY<40){modo=0;desenhar();}
  },{passive:true});

  /* ---------- experimentos de correcao (botoes do painel) ---------- */
  const metaViewport=()=>document.querySelector('meta[name=viewport]');
  function nota(txt){linhas.push(((Date.now()-t0)/1000).toFixed(2)+'s '+txt+' '+resumo(js()));if(linhas.length>MAX_LINHAS)linhas.splice(1,linhas.length-MAX_LINHAS);salvar();}
  const nat=(modo,nome)=>()=>{
    nota('BOTAO '+nome);
    try{cordova.exec(r=>{nota('resp '+nome+' '+r);setTimeout(()=>{nota('apos '+nome);desenhar();},600);},e=>nota('erro '+nome+' '+e),'BitApp','reflow',[modo]);}catch(e){nota('erro '+nome+' '+e);}
  };
  function pixel(quem){
    try{cordova.exec(r=>{nota('PIXEL '+quem+' res'+r.res+' janela'+r.w+'x'+r.h+' moldura: esq'+r.esq+' dir'+r.dir+' topo'+r.topo+' baixo'+r.baixo+' (-1 = nao achou)');desenhar();},e=>nota('PIXEL erro '+e),'BitApp','pixel',[]);}catch(e){nota('PIXEL erro '+e);}
  }
  setTimeout(()=>pixel('3s'),3000);setTimeout(()=>pixel('8s'),8000);setTimeout(()=>pixel('15s'),15000);
  const EXPERIMENTOS=[
    ['M',()=>{modo=(modo+1)%5;desenhar();}],
    ['A',()=>{   // recria a meta viewport (o Chromium recalcula a escala do zero)
      nota('BOTAO A meta recriada');const m=metaViewport();if(!m)return;const c=m.getAttribute('content'),n=document.createElement('meta');
      n.name='viewport';n.content=c;m.remove();document.head.appendChild(n);setTimeout(()=>{nota('apos A');desenhar();},600);}],
    ['B',()=>{   // troca a largura da viewport por um valor fixo e volta
      nota('BOTAO B largura fixa');const m=metaViewport();if(!m)return;const c=m.getAttribute('content');
      m.setAttribute('content','width='+window.innerWidth+',initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover');
      setTimeout(()=>{m.setAttribute('content',c);setTimeout(()=>{nota('apos B');desenhar();},600);},200);}],
    ['P',()=>pixel('manual')],
    ['1',nat(1,'1 layout')],['2',nat(2,'2 escala0')],['3',nat(3,'3 wide')],['4',nat(4,'4 visivel')]
  ];
  for(const [nome,fn] of EXPERIMENTOS){
    const b=document.createElement('button');b.textContent=nome;b.id='dgB'+nome;
    b.addEventListener('click',e=>{e.stopPropagation();try{fn();}catch(x){nota('erro '+nome+' '+x);}});
    b.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
    botoes.appendChild(b);
  }

  /* ---------- eventos e amostragem ---------- */
  const marcar=nome=>()=>{ultEvento=nome;ultEventoT=Date.now();registrar(nome);pedirNativo();};
  window.addEventListener('resize',marcar('resize'));
  window.addEventListener('orientationchange',marcar('orient'));
  window.addEventListener('pageshow',marcar('pageshow'));
  window.addEventListener('focus',marcar('focus'));
  window.addEventListener('scroll',marcar('scroll'));
  document.addEventListener('visibilitychange',marcar('vis-'+document.visibilityState));
  document.addEventListener('resume',marcar('resume'));
  window.addEventListener('pagehide',salvar);
  if(window.visualViewport){
    window.visualViewport.addEventListener('resize',marcar('vv-resize'));
    window.visualViewport.addEventListener('scroll',marcar('vv-scroll'));
  }
  const inicio=()=>{
    registrar('inicio');pedirNativo();desenhar();
    /* nos primeiros 15 s o Android e consultado a cada 0,5 s (e onde a tela costuma oscilar); depois a cada 2 s */
    setInterval(()=>{
      const tag=(Date.now()-ultEventoT<400?ultEvento+'+':'')+'amostra';
      registrar(tag);
      const idade=Date.now()-t0;
      if(idade<15000||Date.now()-nativoT>2000)pedirNativo();
      desenhar();
    },250);
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',inicio);else inicio();
  window.__diagEscala={js,nativo:()=>nativo,linhas:()=>linhas};
})();
