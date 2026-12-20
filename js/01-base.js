/* ============ HELPERS ============ */
const $=id=>document.getElementById(id);
const on=(id,ev,fn)=>{const e=$(id);if(e)e.addEventListener(ev,fn);};
const clamp=(v,a,b)=>isFinite(v)?(v<a?a:v>b?b:v):a;
/* Seeded RNG for deterministic multiplayer world generation */
let _rng = Math.random;
function setRng(seed){
  if(seed==null){ _rng = Math.random; return; }
  let s = Math.floor(Math.abs(seed)) % 2147483647;
  if(s <= 0) s += 2147483646;
  _rng = function(){
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
const rnd=(a,b)=>a+_rng()*(b-a);
const rint=(a,b)=>Math.floor(rnd(a,b+1));
const pick=a=>a[Math.floor(_rng()*a.length)];
const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
function wpick(t){let s=0;for(const k in t)s+=t[k];let r=_rng()*s;for(const k in t){r-=t[k];if(r<=0)return k;}return Object.keys(t)[0];}
function LSget(){try{return localStorage.getItem('minisurv_best');}catch(e){return null;}}
function LSset(v){try{localStorage.setItem('minisurv_best',String(v));}catch(e){}}
const pad=n=>(n<10?'0':'')+n;
const fmt=s=>Math.floor(s/60)+':'+pad(Math.floor(s%60));

/* ============ CANVAS + PERFORMANCE ============ */
/* sem desynchronized: no modo de baixa latencia a tela podia mostrar o quadro pela metade (sem telhados e sem a noite), piscando no multiplayer */
const cv=$('game'), ctx=cv.getContext('2d',{alpha:false});
const lightC=document.createElement('canvas'), lctx=lightC.getContext('2d');
// Sprites de luz pré-desenhados (1x): um "buraco" suave na escuridão e um brilho quente de fogo
function makeLightSprite(stops){
  const c=document.createElement('canvas'); c.width=c.height=128;
  const g=c.getContext('2d'), gr=g.createRadialGradient(64,64,10,64,64,64);
  for(const s of stops) gr.addColorStop(s[0],s[1]);
  g.fillStyle=gr; g.fillRect(0,0,128,128);
  return c;
}
const lightSprite=makeLightSprite([[0,'rgba(0,0,0,1)'],[.35,'rgba(0,0,0,.9)'],[.6,'rgba(0,0,0,.55)'],[.82,'rgba(0,0,0,.2)'],[1,'rgba(0,0,0,0)']]);
const lampSprite=makeLightSprite([[0,'rgba(255,228,150,.5)'],[.5,'rgba(255,214,120,.2)'],[1,'rgba(255,200,100,0)']]);
const fireSprite=makeLightSprite([[0,'rgba(255,170,60,.65)'],[.5,'rgba(255,110,30,.25)'],[1,'rgba(255,80,20,0)']]);
const mmC=$('mm'), mm=mmC.getContext('2d');
const mmStatic=document.createElement('canvas'); mmStatic.width=76; mmStatic.height=76;
const mms=mmStatic.getContext('2d');

let KBM=false;   // modo teclado e mouse (computador); js/28-modo-desktop.js decide e troca sozinho
const IS_MOBILE=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||'')
  || ((navigator.maxTouchPoints||0)>1 && Math.min(screen.width||0,screen.height||0)<900);

let W=0,H=0,dispW=0,dispH=0,Z=2,Z0=2,camZoom=0,camX=0,camY=0;   // Z0: zoom da tela; Z: zoom do quadro (Z0 menos o afastamento da camera em alta velocidade)
let JR=48,JK=22; // raio do joystick e do botão em px de canvas (resize() ajusta à escala)
let mmDrawT=0;
/* ===== Escala da interface (UI) igual em qualquer celular =====
   O CSS foi desenhado para telas de ~411 px de altura (S21 FE). Aparelhos com mais pixels CSS na mesma tela fisica (ex.: Redmi com densidade menor)
   ficavam com botoes menores, SEM o layout compacto (as regras @media de altura) e com o que e desenhado no canvas gigante (o canvas e esticado d vezes).
   Aqui: UIS = fator de escala proporcional ao lado curto (411 px = 1, a tela do S21 FE; cresce ate 1.6 e ENCOLHE ate 0.72 em tela menor,
   senao aparelho com altura CSS menor que a referencia, por zoom de tela ou barra de navegacao, ficava com a interface ampliada e botoes cortados). Todo px do CSS vira calc(Npx*var(--ui)),
   e os antigos @media de altura/largura viraram classes no <html> (land, hle520, wle560...) calculadas com a tela JA dividida por UIS,
   entao um aparelho maior cai no mesmo layout que o S21. HU = pixels de canvas por "px de referencia" (para marcadores desenhados no canvas). */
const UI_REF=411,UI_MAX=1.6,MQ_H=[340,350,360,380,420,430,520],MQ_W=[420,560,700];
let UIS=1,HU=1,escalaBase=null,tecladoBase=null;
function uiClasses(iw,ih,u){
  const eh=ih/u,ew=iw/u,c=[iw>ih?'land':'port'];
  for(const n of MQ_H)if(eh<=n)c.push('hle'+n);
  for(const n of MQ_W)if(ew<=n)c.push('wle'+n);
  return c;
}
function applyUiScale(){
  const iw=window.innerWidth||800,ih=window.innerHeight||360;
  /* Area VISIVEL de verdade: se o WebView nascer com zoom visual maior que 1 (print do Samsung na 1.43.2:
     tudo cerca de 1,35x maior, ancorado no canto superior esquerdo, botoes cortados a direita), innerWidth
     continua sendo o viewport de layout e a interface e desenhada para uma tela maior que a que o jogador ve.
     Quem manda na escala e nas telas fixas e o visualViewport: largura, altura e deslocamento visiveis. */
  const vv=window.visualViewport;
  /* Alguns WebView reportam vv.width/height iguais ao viewport de layout mesmo com scale maior que 1
     (print do Samsung na 1.43.5: painel de Novidades comecando em 23% da largura e estourando a direita,
     exatamente como se a tela tivesse 915 px e so 678 estivessem visiveis). A area visivel em px de
     layout tambem sai de innerWidth/scale: vale o menor dos dois numeros, nunca o maior. */
  const vs=vv&&vv.scale>0?vv.scale:1;
  const vw=Math.min(vv&&vv.width>0?vv.width:iw,iw/vs),vh=Math.min(vv&&vv.height>0?vv.height:ih,ih/vs);
  const vl=vv?vv.offsetLeft||0:0,vt=vv?vv.offsetTop||0:0;
  let coarse=true;try{coarse=window.matchMedia('(pointer:coarse)').matches||window.matchMedia('(hover:none)').matches;}catch(e){}
  /* Teclado aberto (campo de texto com foco e a area visivel bem mais baixa que a de antes): o tamanho da interface NAO acompanha a altura que sobrou.
     Sem isso, abrir o chat derrubava a escala de 0,98 para 0,62 e tudo ficava minusculo (a escala proporcional da 1.43.x passou a ler a altura). */
  const ae=document.activeElement,digitando=!!ae&&(ae.tagName==='INPUT'||ae.tagName==='TEXTAREA');
  let ew=vw,eh=vh,tecladoAberto=false;
  if(digitando&&escalaBase&&vh<escalaBase.h*.8&&Math.abs(vw-escalaBase.w)<escalaBase.w*.1){ew=escalaBase.w;eh=escalaBase.h;tecladoAberto=true;}
  else escalaBase={w:vw,h:vh};
  document.body&&document.body.classList.toggle('teclado',tecladoAberto);
  let rz=Math.min(ew,eh)/UI_REF;if(rz>=.98&&rz<1)rz=1;   // ate 2% abaixo da referencia (Samsung de 403 px): fica em 1, como era ate a 1.42.0; telas menores continuam encolhendo
  UIS=coarse?Math.round(Math.max(.72,Math.min(UI_MAX,rz))*100)/100:Math.round(Math.max(1,Math.min(1.5,ih/820))*100)/100;   // computador: cresce com a altura da janela (1080p = 1.3)
  UIS=Math.round(UIS*CFG.ui*100)/100;   // ajuste do jogador (CONFIGURACOES > tamanho da interface)
  /* Teto pelo espaco visivel real: a referencia precisa de 700 px de largura e 308 de
     altura por unidade de escala; acima disso o ajuste do jogador e limitado para nada sair da tela. */
  if(coarse)UIS=Math.round(Math.min(UIS,ew/700,eh/308)*100)/100;
  try{
    const el=document.documentElement,keep=el.className.split(/\s+/).filter(x=>x&&!/^(land|port|hle\d+|wle\d+)$/.test(x));
    el.className=keep.concat(uiClasses(vw,vh,UIS)).join(' ');
    el.style.setProperty('--ui',String(UIS));
    /* Teclado aberto: jogo e HUD ficam no tamanho de antes (nao se espremem na faixa baixa); a imagem so sobe (--kbs) para o personagem aparecer acima do teclado.
       O painel do chat se ajusta sozinho pela area visivel real (fitChatPanel). */
    const bw=tecladoAberto?escalaBase.w:vw,bh=tecladoAberto?escalaBase.h:vh;
    el.style.setProperty('--vvw',bw+'px');el.style.setProperty('--vvh',bh+'px');
    el.style.setProperty('--vvl',(tecladoAberto?0:vl)+'px');el.style.setProperty('--vvt',(tecladoAberto?0:vt)+'px');
    el.style.setProperty('--kbs',(tecladoAberto?Math.max(0,Math.round((bh-vh)/2)):0)+'px');
    tecladoBase=tecladoAberto?{w:bw,h:bh}:null;
    {const dpr=window.devicePixelRatio||1;   // pixel da HUD pixel art (css/hud-pixel.css): sempre um numero inteiro de pixels fisicos, para as molduras e o texto ficarem nitidos
      el.style.setProperty('--hu',(Math.max(1,Math.round(2*UIS*dpr))/dpr)+'px');el.style.setProperty('--tu',(Math.max(1,Math.round(1.5*UIS*dpr))/dpr)+'px');el.style.setProperty('--su',(Math.max(1,Math.round(1.2*UIS*dpr))/dpr)+'px');}
  }catch(e){}
}

/* Qualidade: 0 = Alta, 1 = Equilibrada, 2 = Economia.
   O jogo usa sempre a qualidade escolhida (padrão: Alta, 60 FPS). Não existe mais ajuste automático: nada muda sozinho. */
const PERF_TIERS=[
  {weatherCap:160,weatherSpawn:.55,partsCap:180,fireRate:18,smokeRate:6, lightScale:2,hudInterval:.1, mmEvery:1},
  {weatherCap:120,weatherSpawn:.45,partsCap:140,fireRate:14,smokeRate:5, lightScale:2,hudInterval:.1, mmEvery:1},
  {weatherCap:85, weatherSpawn:.33,partsCap:100,fireRate:10,smokeRate:3.5,lightScale:4,hudInterval:.15,mmEvery:2}
];
function perfTotal(){ return Math.min(2,CFG.quality|0); }
function perf(){
  const total=perfTotal(), t=PERF_TIERS[Math.min(2,total)];
  const fps=+CFG.fps||0; // 0 = máximo (taxa da tela)
  return {
    targetFps: fps>0?fps:240,
    maxCanvas: IS_MOBILE?1080:1600,
    weatherCap:t.weatherCap, weatherSpawn:t.weatherSpawn, partsCap:t.partsCap,
    fireRate:t.fireRate, smokeRate:t.smokeRate, lightScale:t.lightScale,
    hudInterval:t.hudInterval, mmEvery:t.mmEvery
  };
}
function resize(){
  dispW=window.innerWidth||800; dispH=window.innerHeight||360;
  applyUiScale();
  if(tecladoBase){dispW=tecladoBase.w;dispH=tecladoBase.h;}   // teclado aberto: o canvas continua do tamanho de antes
  // Zoom escolhido pelo tamanho REAL da tela. Reduzir resolução divide canvas e zoom pelo mesmo
  // número inteiro (d), então o campo de visão em unidades de mundo NÃO muda.
  const zDisp=Math.max(2,Math.floor(Math.min(dispW,dispH)/150));
  const maxSide=perf().maxCanvas, big=Math.max(dispW,dispH);
  let d=1;
  while(big/d>maxSide && d<zDisp){ d++; while(zDisp%d!==0 && d<zDisp) d++; }
  W=Math.max(160,Math.floor(dispW/d));
  H=Math.max(120,Math.floor(dispH/d));
  Z0=zDisp/d;Z=Z0*(1-camZoom);
  HU=UIS*W/dispW;
  JR=Math.round(48*HU*CFG.joyS); JK=Math.round(22*HU);
  if(cv.width!==W||cv.height!==H){ cv.width=W; cv.height=H; }
  // Luz full-res só se não estiver em modo simples
  // Buffer de luz: tamanho cheio no modo completo, 1/4 no modo simples (barato, suavizado ao ampliar)
  const lsc=perf().lightScale, lw=Math.ceil(W/lsc), lh=Math.ceil(H/lsc);
  if(lightC.width!==lw||lightC.height!==lh){ lightC.width=lw; lightC.height=lh; }
  ctx.imageSmoothingEnabled=false;
  if(lctx) lctx.imageSmoothingEnabled=false;
}
function toCanvasXY(e){
  const r=cv.getBoundingClientRect();
  const rw=r.width||dispW||1, rh=r.height||dispH||1;
  return {x:(e.clientX-r.left)*(W/rw), y:(e.clientY-r.top)*(H/rh)};
}
window.__escalaDiag=()=>{const vv=window.visualViewport;return{innerWidth:window.innerWidth,innerHeight:window.innerHeight,
  visualWidth:vv?Math.round(vv.width):null,visualHeight:vv?Math.round(vv.height):null,visualScale:vv?+vv.scale.toFixed(3):null,
  offsetLeft:vv?Math.round(vv.offsetLeft):null,offsetTop:vv?Math.round(vv.offsetTop):null,dpr:window.devicePixelRatio,UIS,CFG_ui:CFG.ui,
  usadoW:Math.round(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--vvw'))||0),
  usadoH:Math.round(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--vvh'))||0),
  telaW:screen.width,telaH:screen.height,classes:document.documentElement.className};};
window.addEventListener('resize',resize);
/* Ao abrir o app o WebView pode nascer em retrato e girar para paisagem com o resize chegando antes do tamanho final:
   recalcular de novo logo depois da rotacao, e acompanhar a area visivel real (barras do sistema e camera). */
window.addEventListener('orientationchange',()=>{setTimeout(resize,60);setTimeout(resize,300);});
if(window.visualViewport)window.visualViewport.addEventListener('resize',resize);
window.addEventListener('pageshow',resize);
/* Autocorrecao da escala na abertura: no APK o WebView pode nascer com dimensoes de retrato ou viewport ainda
   instavel e girar para paisagem sem disparar um resize aproveitavel. A tela ficava ampliada a partir do canto
   superior esquerdo, sem gesto que desfizesse, e so fechar e reabrir resolvia. Nos primeiros segundos, conferir
   as dimensoes reais e a escala visual; se mudaram desde o ultimo calculo, recalcular sozinho. */
(function(){
  let ultima='',vezes=0;
  const conferir=()=>{
    const vv=window.visualViewport;
    const agora=[window.innerWidth,window.innerHeight,vv?Math.round(vv.width):0,vv?Math.round(vv.height):0,vv?Math.round(vv.scale*100):100,vv?Math.round(vv.offsetLeft):0,vv?Math.round(vv.offsetTop):0].join('x');
    if(agora!==ultima){ultima=agora;resize();}
    if(++vezes<20)setTimeout(conferir,250);
  };
  setTimeout(conferir,120);
})();

/* ============ CONFIG ============ */
const CFG={master:0.8,sfx:1.0,amb:0.6,rain:0.7,step:0.8,music:0.5,hud:true,minimap:true,dmgflash:true,screenflash:true,fullscreen:true,tracers:true,
  quality:0, fps:60,
  joyS:1, sens:1, ui:1, shake:true, vibrate:true, night:1, showFps:false};
try{const raw=localStorage.getItem('minisurv_cfg');if(raw)Object.assign(CFG,JSON.parse(raw));}catch(e){}
if(CFG.minimap===undefined) CFG.minimap=true;
// Versão 3 das configurações: o "modo economia" antigo ligava sozinho no celular (30 FPS, poucos efeitos).
// Agora todo mundo começa em Alta e 60 FPS; as opções antigas deixam de existir.
if(!CFG.cfgv||CFG.cfgv<3){
  CFG.quality=0;CFG.fps=60;CFG.cfgv=3;
  delete CFG.economy;delete CFG.simplelight;delete CFG.lowres;
  try{localStorage.setItem('minisurv_cfg',JSON.stringify(CFG));}catch(e){}
}
if(![0,1,2].includes(CFG.quality)) CFG.quality=0;
if(![0,30,60].includes(CFG.fps)) CFG.fps=60;
delete CFG.lowres;
delete CFG.autoperf;delete CFG.autolvl;   // ajuste automatico removido: quem tinha ele baixando a qualidade volta a usar so a qualidade escolhida
// Controles e jogo: valores fora do intervalo (save antigo/editado) voltam para dentro dele
const _cl=(v,a,b,d)=>Number.isFinite(+v)?Math.max(a,Math.min(b,+v)):d;
CFG.joyS=_cl(CFG.joyS,.7,1.5,1);CFG.sens=_cl(CFG.sens,.5,1.5,1);CFG.ui=_cl(CFG.ui,.8,1.3,1);
CFG.shake=CFG.shake!==false;CFG.vibrate=CFG.vibrate!==false;CFG.showFps=CFG.showFps===true;if(![0,1,2].includes(CFG.night))CFG.night=1;
// Estas opções não aparecem mais nas configurações: ficam sempre ligadas, mesmo que uma versão antiga tenha salvo desligado
CFG.fullscreen=CFG.tracers=CFG.dmgflash=CFG.screenflash=true;
function saveCfg(){try{localStorage.setItem('minisurv_cfg',JSON.stringify(CFG));}catch(e){}}
/* VIBRACAO (celular): dano, morte, tiro e susto. Respeita a opcao JOGO > Vibracao, nunca empilha pedidos (minimo de 90 ms entre eles) e
   nao faz nada onde o aparelho nao vibra (computador). Padrao: numero de ms ou lista [vibra, pausa, vibra...]. */
let _vibT=0;
function vibra(p){
  try{
    if(!CFG.vibrate||!navigator.vibrate)return false;
    const t=Date.now();if(t-_vibT<90)return false;_vibT=t;
    return navigator.vibrate(p)!==false;
  }catch(e){return false;}
}
function applyHudClasses(){
  document.body.classList.toggle('nohud', !CFG.hud);
  document.body.classList.toggle('nomap', !CFG.minimap);
}
applyHudClasses();
resize();

