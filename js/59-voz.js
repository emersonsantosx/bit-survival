/* ============ VOZ: MICROFONE, MODOS E BOTAO ============
   Plano em 3 etapas: 1) microfone, modos, botao na HUD e nivel de voz (este arquivo); 2) ligacoes entre jogadores (js/60-voz-rede.js); 3) zumbis ouvem.
   Tres modos: 'desligado', 'aberto' (abre sozinho quando detecta fala) e 'apertar' (fala enquanto segura o botao, ou a tecla V).
   A escolha fica so neste aparelho (localStorage 'minisurv_voz', fora do backup). A permissao so e pedida quando o jogador liga o microfone.
   O microfone so fica aberto na partida multiplayer ou na tela Configuracoes > AUDIO (teste); fora disso e com o app em segundo plano
   a captura e encerrada. Nada e gravado; a voz so vai para os outros jogadores da sala, pelo js/60, enquanto esta no ar.
   Para o js/60 e para a etapa 3:
     vozFaixa()   faixa do microfone (enabled = esta no ar); o que viaja sai do js/60, que ouve a COPIA e abre a porta
     VOZ.aoVivo   esta mandando voz agora
     VOZ.falando  detectou fala
     VOZ.nivel    volume de 0 a 1 do que esta no ar (0 quando nao esta)
   O medidor ouve uma COPIA da faixa: assim a de envio pode ficar desligada sem deixar o aparelho surdo para detectar a fala. */
const VOZ_KEY='minisurv_voz';
const VOZ_MODOS=['desligado','aberto','apertar'];
const VOZ={modo:'desligado',sala:false,apertando:false,aoVivo:false,falando:false,nivel:0,bruto:0,erro:''};
try{const m=localStorage.getItem(VOZ_KEY);if(VOZ_MODOS.includes(m))VOZ.modo=m;}catch(e){}

/* ---- deteccao de fala ---- */
const VOZ_PASSO=50;          // ms entre medidas
const VOZ_ABRE=-45;          // dB: abaixo disso nunca conta como fala
const VOZ_FOLGA=9;           // dB acima do ruido de fundo para abrir
const VOZ_SEGURA=400;        // ms que o microfone continua aberto depois da ultima fala (nao corta entre palavras)
const VOZ_TOQUE=250;         // ms: no modo apertar, um toque mais curto que isto abre o menu dos modos
const VOZ_ALTO=.75;          // nivel (0 a 1, cerca de -24 dB) a partir do qual a fala e alta: os zumbis ouvem (js/60) e a tela avisa em vermelho
function vozDetector(){return {piso:-60,seguidas:0,resto:0,falando:false};}
/* uma medida (em dB) no detector d; devolve se ha fala. O ruido de fundo (piso) desce rapido e sobe devagar. */
function vozDetectar(d,db,dt){
  if(db<d.piso)d.piso+=(db-d.piso)*.25;else d.piso+=Math.min(db-d.piso,8)*.006;
  d.piso=Math.max(-90,Math.min(-36,d.piso));
  const abre=Math.max(VOZ_ABRE,d.piso+VOZ_FOLGA);
  if(db>abre){d.seguidas++;if(d.falando||d.seguidas>=2){d.falando=true;d.resto=VOZ_SEGURA;}}   // duas medidas seguidas: um estalo solto nao abre
  else{
    d.seguidas=0;
    if(d.falando){
      if(db>abre-3)d.resto=VOZ_SEGURA;   // ja aberto, a voz baixando no fim da frase ainda conta
      else{d.resto-=dt;if(d.resto<=0)d.falando=false;}
    }
  }
  return d.falando;
}
function vozNivelDb(db){return Math.max(0,Math.min(1,(db+60)/48));}   // -60 dB = 0, -12 dB = 1

/* ---- captura ---- */
let vozStream=null,vozEnvio=null,vozCopia=null,vozFonte=null,vozAnalise=null,vozBuf=null,vozDet=vozDetector(),vozTimer=0,vozPedindo=false,vozGeracao=0;
const vozSuportado=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);
const vozAberto=()=>!!vozStream;
const vozFaixa=()=>vozEnvio;
const vozEl=id=>document.getElementById(id);
const vozNaSala=()=>VOZ.sala&&typeof MP!=='undefined'&&!!MP.active;
function vozTestando(){   // Configuracoes > AUDIO aberta: liga o microfone para mostrar o medidor
  const t=vozEl('configscreen'),p=vozEl('cfgPane_audio');
  return !!(t&&p&&!t.classList.contains('hide')&&!p.classList.contains('hide'));
}
function vozPrecisa(){return VOZ.modo!=='desligado'&&!document.hidden&&(vozNaSala()||vozTestando());}
function vozGravar(){try{localStorage.setItem(VOZ_KEY,VOZ.modo);}catch(e){}}
function vozAvisar(txt){VOZ.erro=txt;try{if(vozNaSala())toast(txt);}catch(e){}vozUI();}

function vozAbrir(){
  if(vozStream||vozPedindo)return;
  if(!vozSuportado()){VOZ.modo='desligado';vozAvisar('Microfone indisponível neste navegador');return;}
  vozPedindo=true;const g=++vozGeracao;
  try{aud();}catch(e){}
  vozUI();
  navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false}).then(s=>{
    if(g!==vozGeracao||!vozPrecisa()){s.getTracks().forEach(t=>t.stop());if(g===vozGeracao){vozPedindo=false;vozUI();}return;}
    vozPedindo=false;vozMontar(s);
  }).catch(err=>{
    if(g!==vozGeracao)return;
    vozPedindo=false;
    const n=err&&err.name;
    const semPermissao=n==='NotAllowedError'||n==='SecurityError';
    VOZ.modo='desligado';
    if(semPermissao)vozGravar();   // outra falha (microfone ocupado por uma ligacao, por exemplo): a escolha fica para a proxima vez
    vozAvisar(semPermissao?'Microfone sem permissão':(n==='NotFoundError'?'Nenhum microfone encontrado':'Não deu para abrir o microfone'));
  });
}
function vozMontar(s){
  try{
    aud();
    vozStream=s;vozEnvio=s.getAudioTracks()[0];
    vozCopia=vozEnvio.clone();vozCopia.enabled=true;
    vozEnvio.enabled=false;
    vozFonte=AC.createMediaStreamSource(new MediaStream([vozCopia]));
    vozAnalise=AC.createAnalyser();vozAnalise.fftSize=1024;
    vozFonte.connect(vozAnalise);   // nao liga na saida: o jogador nao se ouve
    if(window.VOZREDE)VOZREDE.fonte(vozFonte);   // o caminho que vai para os outros (porta fechada ate estar no ar)
    vozBuf=new Float32Array(vozAnalise.fftSize);
    vozDet=vozDetector();VOZ.erro='';
    vozEnvio.addEventListener('ended',()=>{if(vozEnvio){vozFechar();}});   // microfone desconectado: vozSync tenta de novo
    vozTimer=setInterval(vozMedir,VOZ_PASSO);
  }catch(e){
    console.error('[voz]',e);
    s.getTracks().forEach(t=>t.stop());vozFechar();
    VOZ.modo='desligado';vozAvisar('Não deu para abrir o microfone');return;
  }
  vozUI();
}
function vozFechar(){
  vozGeracao++;vozPedindo=false;
  clearInterval(vozTimer);vozTimer=0;
  if(window.VOZREDE)VOZREDE.noAr(false,true);
  try{if(vozFonte)vozFonte.disconnect();}catch(e){}
  try{if(vozCopia)vozCopia.stop();}catch(e){}
  const s=vozStream;vozStream=null;vozEnvio=null;vozCopia=null;vozFonte=null;vozAnalise=null;
  try{if(s)s.getTracks().forEach(t=>t.stop());}catch(e){}
  VOZ.aoVivo=false;VOZ.falando=false;VOZ.nivel=0;VOZ.bruto=0;VOZ.apertando=false;
  vozUI();
}
function vozMedir(){
  if(!vozAnalise)return;
  if(AC.state==='suspended')try{AC.resume();}catch(e){}
  vozAnalise.getFloatTimeDomainData(vozBuf);
  let soma=0;for(let i=0;i<vozBuf.length;i++)soma+=vozBuf[i]*vozBuf[i];
  const db=20*Math.log10(Math.sqrt(soma/vozBuf.length)+1e-7);
  VOZ.falando=vozDetectar(vozDet,db,VOZ_PASSO);
  VOZ.bruto=vozNivelDb(db);
  vozNoAr();
}
function vozNoAr(){
  VOZ.aoVivo=!!vozEnvio&&(VOZ.modo==='aberto'?VOZ.falando:(VOZ.modo==='apertar'&&VOZ.apertando));
  if(vozEnvio&&vozEnvio.enabled!==VOZ.aoVivo)vozEnvio.enabled=VOZ.aoVivo;
  if(window.VOZREDE)VOZREDE.noAr(VOZ.aoVivo);
  VOZ.nivel=VOZ.aoVivo?VOZ.bruto:0;
  vozPintarNivel();
}

/* ---- escolhas ---- */
function vozModo(m){
  if(!VOZ_MODOS.includes(m))return;
  VOZ.modo=m;VOZ.erro='';VOZ.apertando=false;vozGravar();
  if(m==='desligado')vozFechar();else{vozNoAr();vozSync();}
  vozUI();
}
function vozApertar(sim){
  sim=!!sim&&VOZ.modo==='apertar';
  if(VOZ.apertando===sim)return;
  VOZ.apertando=sim;
  if(sim&&vozPrecisa()&&!vozStream)vozAbrir();
  vozNoAr();vozUI();
}

/* ---- tela ---- */
PXG.mic=['..WWW..','..WSW..','..WWW..','..WSW..','S.WWW.S','S.....S','.SSSSS.','...S...','.SSSSS.'];
PXG.micoff=['R.sss..','.Rsss..','..Rss..','..sRs..','s.ssR.s','s....Rs','.sssssR','...s...','.sssss.'];
PXG.micap=['..WWW..YY','..WSW..YY','..WWW....','..WSW....','S.WWW.S..','S.....S..','.SSSSS...','...S.....','.SSSSS...'];
const vozIcone=()=>VOZ.modo==='aberto'?'mic':(VOZ.modo==='apertar'?'micap':'micoff');
const VOZ_NOMES={desligado:'desligado',aberto:'sempre aberto',apertar:'apertar para falar'};
function vozUI(){
  const b=vozEl('bmic');
  if(b){
    b.classList.toggle('hide',!vozNaSala());
    const ic=vozIcone();
    if(b.dataset.ic!==ic){b.dataset.ic=ic;b.innerHTML=pxIcon(ic,2)+'<i class="voz-nv"><b></b></i>';}
    b.classList.toggle('on',VOZ.aoVivo);
    b.classList.toggle('pedindo',vozPedindo);
    const r='Microfone: '+VOZ_NOMES[VOZ.modo];
    if(b.getAttribute('aria-label')!==r){b.setAttribute('aria-label',r);b.title=r;}
  }
  document.querySelectorAll('[data-voz]').forEach(e=>e.classList.toggle('sel',e.dataset.voz===VOZ.modo));
  const st=vozEl('voz-status');
  if(st)st.textContent=VOZ.erro||(vozPedindo?'Pedindo permissão...':(VOZ.modo==='desligado'?'A voz é usada no multiplayer':(VOZ.modo==='apertar'?'Segure o botão do microfone para falar':'Abre sozinho quando você fala'))+'. Fala alta (vermelho) atrai zumbis');
  const md=vozEl('voz-teste');if(md)md.classList.toggle('hide',!vozStream);
  vozPintarNivel();
}
function vozPintarNivel(){
  const b=vozEl('bmic');
  if(b){b.classList.toggle('on',VOZ.aoVivo);b.classList.toggle('alto',VOZ.nivel>=VOZ_ALTO);b.style.setProperty('--nivel',VOZ.nivel.toFixed(2));}
  /* menu e configuracoes mostram o que o microfone ouve mesmo sem estar no ar (para testar) */
  document.querySelectorAll('.voz-medidor').forEach(m=>{m.style.setProperty('--nivel',VOZ.bruto.toFixed(2));m.classList.toggle('falando',VOZ.falando);m.classList.toggle('alto',VOZ.bruto>=VOZ_ALTO);});
}
const vozMenuAberto=()=>{const m=vozEl('voz-menu');return !!m&&!m.classList.contains('hide');};
function vozMenu(abrir){
  const m=vozEl('voz-menu'),b=vozEl('bmic');if(!m||!b)return;
  m.classList.toggle('hide',!abrir);
  if(!abrir)return;
  if(window.VOZREDE)VOZREDE.lista();   // jogadores da sala, com silenciar
  vozMenuPor();
}
function vozMenuPor(){
  const m=vozEl('voz-menu'),b=vozEl('bmic');if(!m||!b)return;
  const h=vozEl('hud').getBoundingClientRect(),q=b.getBoundingClientRect();   // a esquerda do botao, sem sair da tela
  m.style.right=Math.max(0,h.right-q.left+6)+'px';
  m.style.top=Math.max(0,Math.min(q.top-h.top,h.height-m.offsetHeight-6))+'px';
}
/* chamado por setChatButtonVisible (js/04): a sala comeca e termina junto com o chat */
function vozSala(sim){VOZ.sala=!!sim;if(!sim)vozMenu(false);vozSync();}
function vozSync(){
  if(VOZ.apertando&&state!=='play')vozApertar(false);
  if(vozMenuAberto()&&(state!=='play'||!vozNaSala()))vozMenu(false);
  if(vozPrecisa())vozAbrir();else if(vozStream||vozPedindo)vozFechar();
  vozUI();
}

(function(){
  const b=vozEl('bmic');
  if(b){
    let dedo=null,t0=0,fechou=false;
    b.addEventListener('pointerdown',e=>{
      e.preventDefault();e.stopPropagation();if(dedo!==null)return;
      dedo=e.pointerId;t0=performance.now();try{b.setPointerCapture(dedo);}catch(_){}
      try{aud();}catch(_){}
      fechou=vozMenuAberto();if(fechou)vozMenu(false);
      vozApertar(true);
    });
    const soltar=(e,toque)=>{
      if(e.pointerId!==dedo)return;
      dedo=null;vozApertar(false);
      if(toque&&!fechou&&(VOZ.modo!=='apertar'||performance.now()-t0<VOZ_TOQUE))vozMenu(true);
    };
    b.addEventListener('pointerup',e=>{e.preventDefault();e.stopPropagation();soltar(e,true);});
    b.addEventListener('pointercancel',e=>soltar(e,false));
    b.addEventListener('lostpointercapture',e=>soltar(e,false));
    b.addEventListener('contextmenu',e=>e.preventDefault());
  }
  document.querySelectorAll('[data-voz]').forEach(e=>e.addEventListener('click',ev=>{
    ev.preventDefault();ev.stopPropagation();try{aud();}catch(_){}
    vozModo(e.dataset.voz);
    if(e.closest('#voz-menu'))vozMenu(false);
  }));
  const m=vozEl('voz-menu');
  if(m){m.addEventListener('pointerdown',e=>e.stopPropagation());hydratePx(m);}
  document.addEventListener('pointerdown',e=>{   // toque fora fecha o menu
    if(vozMenuAberto()&&!(e.target&&e.target.closest&&e.target.closest('#voz-menu,#bmic')))vozMenu(false);
  },true);
  /* computador: segurar V para falar */
  window.addEventListener('keydown',e=>{
    if(e.code!=='KeyV'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||state!=='play'||chatOpen||!vozNaSala())return;
    if(e.target&&/^(INPUT|TEXTAREA)$/.test(e.target.tagName))return;
    vozApertar(true);
  });
  window.addEventListener('keyup',e=>{if(e.code==='KeyV')vozApertar(false);});
  window.addEventListener('blur',()=>vozApertar(false));
  document.addEventListener('visibilitychange',vozSync);
  /* RESTAURAR na secao AUDIO: microfone volta a desligado */
  const rs=vozEl('btnReset');if(rs)rs.addEventListener('click',()=>{if(cfgSec==='audio')vozModo('desligado');});
  setInterval(vozSync,250);   // acompanha entrar/sair da partida e da tela de configuracoes
  vozUI();
})();
