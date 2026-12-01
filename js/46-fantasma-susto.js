/* ============ FANTASMA: O SUSTO (rosto em tela cheia e grito de cada entidade) ============
   Quando a aparicao pega o jogador (arquivo 13):
     0 a 1,1 s    silencio: todo o som do jogo some e a tela escurece
     1,1 a 2,65 s o rosto dela avanca na tela inteira, com o grito proprio, tremor e vibracao
     2,65 a 3 s   escurece e o jogador morre
   Tem relogio proprio e uma tela por cima de tudo (a HUD fica coberta e nao recebe toques). Estado do jogo = 'susto': no solo o mundo para,
   no multiplayer segue. Nada pisca: o brilho da tela nao alterna, o susto vem do movimento e do som. Respeita o volume (efeitos) e a opcao
   "Tremor de tela" (desligada, nao treme nem vibra). Rostos e gritos sao desenhados e sintetizados aqui, sem arquivo externo.
   Este arquivo roda dentro de uma funcao propria: so os nomes do fim ficam visiveis para o resto do jogo. */
(function(){
const FW=192,FH=108;
const TS={grito:1.1,apaga:2.65,fim:3};
/* ---------- rostos (artes aprovadas, 192x108) ---------- */
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
let g=null,seed=11;
const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const px=(x,y,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),1,1);};
const rc=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
/* elipse sombreada por faixas com pontilhado */
function ball(cx,cy,rx,ry,cols,lx=-.35,ly=-.45,shape){
  for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx*1.3);x<=cx+rx*1.3;x++){
    const ny=(y-cy)/ry,w=shape?shape(ny):1,nx=(x-cx)/(rx*w);
    if(nx*nx+ny*ny>1)continue;
    const nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
    const l=Math.max(0,Math.min(.999,(nx*lx+ny*ly+nz*.72)));
    const f=l*(cols.length-1)+(BAY[(x&3)+(y&3)*4]/16-.5)*.9;
    px(x,y,cols[Math.max(0,Math.min(cols.length-1,Math.round(f)))]);
  }
}
function line(pts,c,w=1){for(let i=0;i<pts.length-1;i++){const [a,b]=pts[i],[c2,d]=pts[i+1],n=Math.max(Math.abs(c2-a),Math.abs(d-b))||1;for(let k=0;k<=n;k++)rc(a+(c2-a)*k/n,b+(d-b)*k/n,w,w,c);}}
function crack(x,y,dx,dy,n,c){const pts=[[x,y]];for(let i=0;i<n;i++){x+=dx+(rnd()-.5)*5;y+=dy+(rnd()-.5)*5;pts.push([Math.round(x),Math.round(y)]);if(rnd()<.3)line([[x,y],[x+(rnd()-.5)*12,y+(rnd()-.2)*9]].map(q=>q.map(Math.round)),c);}line(pts,c);}
function vinheta(cor){for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){const d=Math.hypot((x-FW/2)/(FW/2),(y-FH/2)/(FH/2));const k=(d-.62)*1.5;if(k>BAY[(x&3)+(y&3)*4]/16)px(x,y,cor);}}
function riscos(n,c){for(let i=0;i<n;i++){const y=Math.floor(rnd()*FH),x=Math.floor(rnd()*FW);rc(x,y,6+rnd()*40,1,c);}}
function glitch(n){const cv2=g.canvas;for(let i=0;i<n;i++){const y=Math.floor(rnd()*(FH-4)),h=1+Math.floor(rnd()*3),dx=Math.round((rnd()-.5)*10);g.drawImage(cv2,0,y,FW,h,dx,y,FW,h);}}
const FACES=[
function velada(){
  rc(0,0,FW,FH,'#07060a');
  ball(96,62,86,80,['#050407','#0b0910','#141019','#1d1824']);
  const P=['#2a2830','#55505a','#837d80','#aaa49f','#cbc5b8','#e6e0d0','#f4efe2'];
  ball(96,58,43,57,P,-.3,-.35,ny=>ny>0?1-ny*ny*.38:1);
  /* orbitas fundas */
  for(const [ex,s] of [[77,1],[116,-1]]){
    ball(ex,49,13,10,['#000000','#000000','#050308','#1a1218']);
    ball(ex,50,10,8,['#000000','#000000']);
    px(ex+s*1,50,'#fff6d8');px(ex+s*1+1,50,'#fff6d8');px(ex+s*1,51,'#c8a860');
    line([[ex-2,57],[ex-3,70],[ex-1,79],[ex-2,90]],'#120b10');line([[ex+3,58],[ex+4,66],[ex+3,72]],'#2a1a20');
    line([[ex-13,37],[ex-3,34],[ex+11,38]],'#6a6468');
  }
  line([[94,56],[92,68],[96,70]],'#77706c');px(93,71,'#2a2226');px(100,71,'#2a2226');
  /* boca escancarada */
  ball(96,89,12,17,['#000000','#000000','#0a0204','#2a080c'],0,.9);
  for(let x=88;x<=104;x+=3){rc(x,75+Math.abs(x-96)/4,2,3+(rnd()*2|0),'#b8ad8e');rc(x+1,101-Math.abs(x-96)/3,2,3,'#8d8266');}
  crack(112,6,-1,6,7,'#1c1216');crack(110,24,4,5,5,'#1c1216');crack(66,64,3,5,5,'#2a1c20');crack(97,16,-4,4,4,'#33262a');
  /* veu de renda e dobras */
  for(let y=0;y<FH;y++)for(let x=20;x<172;x++){const d=Math.abs(x-96);if((x+y)%7===0&&(x-y+700)%7===0)px(x,y,'#0c090f');else if(d>34&&((x+y)%6===0||(x-y+600)%6===0)&&rnd()<.55)px(x,y,'#100d15');}
  for(const s of [-1,1]){for(let y=0;y<FH;y++){const w=Math.round(30-Math.min(y,40)*.35+Math.sin(y*.13+s)*3+(y>70?(y-70)*.3:0));rc(s<0?0:FW-(96-w-18),y,96-w-18,1,'#060509');rc(s<0?96-w-19:96+w+18,y,2,1,'#1b1622');}}
  for(let x=50;x<143;x+=2){const y=Math.round(3+Math.pow((x-96)/46,2)*17);rc(x,0,2,y,'#050407');px(x,y,'#241d2c');if(x%6===0){px(x,y+1,'#1a1520');px(x+1,y+2,'#1a1520');}}
  riscos(26,'rgba(210,200,230,.10)');vinheta('#020103');glitch(6);
},
function costureira(){
  rc(0,0,FW,FH,'#0a0705');
  const H=['#120c08','#1e140c','#2c1d10'];
  ball(96,50,70,66,H);
  for(let i=0;i<120;i++){const x=30+rnd()*132,s=x<96?-1:1;line([[x,rnd()*20],[x+s*rnd()*14,40+rnd()*40],[x+s*rnd()*18,70+rnd()*38]].map(q=>q.map(Math.round)),rnd()<.5?'#241708':'#150e07');}
  const P=['#1f1714','#46352c','#6e5646','#947862','#b4987c','#cdb393','#ddc7a6'];
  ball(96,58,45,56,P,.15,.5,ny=>ny>0?1-ny*ny*.3:1);
  /* retalho */
  for(let y=14;y<46;y++)for(let x=104;x<136;x++){if(((x-96)/44)**2+((y-58)/55)**2<.9&&x-104>(y-14)*.2)px(x,y,(BAY[(x&3)+(y&3)*4]<6)?'#7a4a40':'#9a6456');}
  const ponto=(x,y,vert)=>{if(vert){line([[x-3,y-2],[x+3,y+2]],'#0d0706',1);}else{line([[x-2,y-4],[x+2,y+4]],'#0d0706',1);}};
  line([[104,14],[107,30],[110,45],[136,46]],'#2a120e');for(let y=17;y<44;y+=6)ponto(104+(y-14)*.2,y,true);for(let x=114;x<134;x+=6)ponto(x,46);
  /* um olho aberto e arregalado, o outro costurado */
  ball(76,48,15,12,['#050202','#120807','#2a1510']);
  ball(76,48,11,8,['#7a5a50','#c8ab98','#efe2cc','#fff4e0'],0,0);
  for(let i=0;i<14;i++){const a=rnd()*6.28;line([[76+Math.cos(a)*10,48+Math.sin(a)*7],[76+Math.cos(a)*4,48+Math.sin(a)*3]].map(q=>q.map(Math.round)),'#9a2a22');}
  ball(78,47,3,3,['#000','#000']);px(77,46,'#fff');
  ball(118,50,12,8,['#1a0d0a','#3a231b','#5a3c2e']);line([[107,50],[118,53],[130,49]],'#0d0706',2);for(let x=109;x<131;x+=5)line([[x-2,46],[x+2,58]],'#150a08',1);
  line([[95,56],[92,69],[97,71]],'#5a3c30');
  /* boca costurada rasgando */
  ball(96,87,29,11,['#000','#0a0202','#240605'],0,.8);
  line([[64,80],[78,78],[96,81],[114,77],[129,79]],'#4a1c16',2);line([[66,84],[80,96],[96,99],[112,95],[127,82]],'#4a1c16',2);
  for(let i=0,x=70;x<124;x+=9,i++){if(i===3){line([[x,80],[x+2,86]],'#0d0706',2);line([[x-1,92],[x+1,98]],'#0d0706',2);}else{line([[x-3,76],[x+3,98-(i%2)*3]],'#150a08',1);line([[x+3,77],[x-2,97]],'#150a08',1);}}
  /* tesoura erguida */
  for(const [a,b] of [[[150,108],[172,8]],[[188,108],[158,12]]]){line([a,b],'#4a5056',5);line([[a[0]+1,a[1]],[b[0]+1,b[1]]],'#aab4bc',2);px(b[0]+1,b[1]-1,'#fff');}
  ball(169,70,3,3,['#2a2e32','#c8d0d8']);line([[158,34],[163,52]],'#6a1008',2);
  crack(60,20,1,5,4,'#3a241c');riscos(18,'rgba(230,200,170,.09)');vinheta('#040201');glitch(5);
},
function cinzenta(){
  rc(0,0,FW,FH,'#080503');
  for(let i=0;i<500;i++){const x=rnd()*FW,y=rnd()*FH;px(x,y,rnd()<.7?'#241a14':'#4a2a14');}
  ball(96,60,64,70,['#0c0908','#171210','#241c18']);
  const P=['#0e0c0c','#1d1a1a','#312d2c','#494442','#645e5a','#827b75','#9d958c'];
  ball(96,58,44,56,P,-.4,-.5,ny=>ny>0?1-ny*ny*.36:1);
  for(let i=0;i<420;i++){const x=54+rnd()*84,y=6+rnd()*102;if(((x-96)/42)**2+((y-58)/53)**2<1)rc(x,y,1+(rnd()*2|0),1,rnd()<.5?'#151212':'#8a827a');}
  const fen=(x,y,dx,dy,n)=>{const s=seed;crack(x,y,dx,dy,n,'#5a1604');seed=s;crack(x,y,dx,dy,n,'#e0580c');seed=s;crack(x+1,y,dx,dy,Math.ceil(n/2),'#ffc24a');};
  fen(96,3,-2,7,5);fen(113,18,4,6,5);fen(60,58,4,6,6);fen(124,66,-3,6,6);fen(82,20,-5,4,4);
  for(const [ex,s] of [[78,1],[115,-1]]){
    ball(ex,49,14,9,['#000','#060100','#1a0602']);
    ball(ex,49,7,5,['#7a1a02','#d84a08','#ff9a20','#ffe890'],0,0);rc(ex-1,46,2,7,'#140200');
    line([[ex-15,41+(s>0?-5:4)],[ex,38],[ex+15,41+(s>0?4:-5)]],'#050303',3);
  }
  ball(91,69,2,4,['#000','#000']);ball(102,69,2,4,['#000','#000']);
  /* boca de forja */
  ball(96,88,24,15,['#2a0600','#7a1c02','#d85008','#ffb030','#fff0b0'],0,0);
  for(let x=74;x<=118;x+=6){const t=3+rnd()*8;for(let k=0;k<t;k++)rc(x+k/3,74+Math.abs(x-96)/6+k,Math.max(1,5-k/2),1,'#0b0706');const u=3+rnd()*7;for(let k=0;k<u;k++)rc(x+3+k/3,102-Math.abs(x-96)/5-k,Math.max(1,5-k/2),1,'#0b0706');}
  for(let i=0;i<70;i++){const x=rnd()*FW,y=rnd()*FH,c=rnd()<.5?'#ff8a20':'#ffd060';px(x,y,c);if(rnd()<.5)px(x,y+1,'#9a3004');}
  for(let i=0;i<14;i++){let x=rnd()*FW,y=rnd()*40;for(let k=0;k<26;k++){x+=Math.sin(k*.4+i)*1.4;y-=1;if(rnd()<.5)rc(x,y,2,1,'rgba(150,140,135,.22)');}}
  riscos(14,'rgba(255,160,80,.10)');vinheta('#030100');glitch(5);
}];
const BORDA=['#020103','#040201','#030100'];                             // cor das beiradas de cada arte (completa os lados em telas largas)
const faceCache=[];
function ghFace(kind){
  if(!faceCache[kind]){const c=document.createElement('canvas');c.width=FW;c.height=FH;g=c.getContext('2d');seed=11;FACES[kind]();faceCache[kind]=c;g=null;}
  return faceCache[kind];
}
/* ---------- gritos: calculados amostra por amostra ---------- */
const DUR=1.9;
function ghScreamData(kind,sr){
  const N=Math.floor(sr*DUR),out=new Float32Array(N),TAU=Math.PI*2;
  let s=97+kind*31;const ru=()=>(s=(s*16807)%2147483647)/2147483647,ruido=()=>ru()*2-1;
  const lim=(v,a,b)=>v<a?a:(v>b?b:v);
  const curva=(t,pts)=>{if(t<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++)if(t<=pts[i][0]){const [a,va]=pts[i-1],[b,vb]=pts[i];return va+(vb-va)*(t-a)/(b-a);}return pts[pts.length-1][1];};
  const filtro=(tipo,f,q)=>{                    // biquad: 'bp' faixa, 'hp' agudos, 'lp' graves; .corte(f) muda a frequencia sem perder o estado
    let b0,b1,b2,a1,a2,x1=0,x2=0,y1=0,y2=0;
    const fn=x=>{const y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;return y;};
    fn.corte=hz=>{
      const w=TAU*Math.min(hz,sr*.45)/sr,c=Math.cos(w),al=Math.sin(w)/(2*q),a0=1+al;
      a1=-2*c/a0;a2=(1-al)/a0;
      if(tipo==='bp'){b0=al/a0;b1=0;b2=-b0;}
      else if(tipo==='hp'){b0=(1+c)/2/a0;b1=-2*b0;b2=b0;}
      else{b0=(1-c)/2/a0;b1=2*b0;b2=b0;}
    };
    fn.corte(f);return fn;
  };
  /* camada: fn(t) por amostra, entre de e ate, com entrada e saida suaves */
  const camada=(de,ate,vol,fn,atq,sai)=>{
    const a=Math.floor(de*sr),b=Math.min(N,Math.floor(ate*sr));atq=atq||.006;sai=sai||.05;
    for(let i=a;i<b;i++){const t=(i-a)/sr,r=(b-i)/sr;out[i]+=fn(t)*vol*Math.min(1,t/atq)*Math.min(1,r/sai);}
  };
  /* voz: dentes de serra desafinados, passados por formantes, com "aspereza" (volume tremendo de 30 a 80 vezes por segundo) */
  const voz=(de,ate,vol,pitch,formantes,aspereza,hz,vozes,boca)=>{
    const fs_=formantes.map(([f,q,k])=>[filtro('bp',f,q),k]),fases=vozes.map(()=>ru());
    const abre=boca?filtro('lp',boca[0][1],.8):null;                    // boca fechada (abafado) ou aberta
    let jit=0,jitAlvo=0,n=0;
    camada(de,ate,vol,t=>{
      if(ru()<90/sr)jitAlvo=ruido()*.035;
      jit+=(jitAlvo-jit)*.004;
      const f=curva(t,pitch)*(1+jit+.028*Math.sin(TAU*7.6*t));
      let x=0;
      for(let v=0;v<vozes.length;v++){fases[v]=(fases[v]+f*vozes[v][0]/sr)%1;x+=(fases[v]*2-1)*vozes[v][1];}
      x+=ruido()*.22;
      let y=x*.12;for(const [fl,k] of fs_)y+=fl(x)*k;
      if(abre){if(n++%64===0)abre.corte(curva(t,boca));y=abre(y);}
      return y*(1-aspereza*(.5+.5*Math.sin(TAU*hz*t+jit*40)));
    },.012,.28);
  };
  const baque=(de,vol)=>{                                                // pancada: grave que cai + estouro
    let f1=0;camada(de,de+.55,vol,t=>{f1+=(38+110*Math.exp(-t*9))/sr;const e=Math.exp(-t*7);
      return (Math.sin(TAU*f1)+.5*Math.sin(TAU*f1*2)+.3*Math.sin(TAU*f1*4))*e+ruido()*Math.exp(-t*45)*1.1;},.002,.05);
  };
  const metal=(de,vol,freqs,queda)=>camada(de,de+.3,vol,t=>{let x=0;for(let i=0;i<freqs.length;i++)x+=Math.sin(TAU*freqs[i]*t+i)*Math.exp(-t*queda*(1+i*.2));
    return x*.5+ruido()*Math.exp(-t*220)*1.6;},.001,.03);
  if(kind===0){          // A Velada: louca rachando e um grito agudo de mulher, em duas vozes que quase se encontram
    baque(0,.7);
    for(const d of [0,.032,.085,.47,.93]){const hp=filtro('hp',3200,.9);camada(d,d+.09,d?.6:.9,t=>hp(ruido())*Math.exp(-t*90)+Math.sin(TAU*4300*t)*Math.exp(-t*60)*.5,.001,.02);}
    voz(0,1.9,1.5,[[0,520],[.09,1080],[.8,960],[1.2,1040],[1.9,520]],[[880,5,1.1],[1650,7,.95],[3150,8,.75]],.42,68,[[1,.55],[1.059,.45],[.502,.25]]);
    voz(.05,1.7,.6,[[0,1500],[.12,2150],[1.65,1620]],[[2600,6,1],[4300,6,.5]],.3,47,[[1,.6],[1.031,.4]]);
    const hp=filtro('bp',2700,1);camada(0,1.8,.35,t=>hp(ruido())*(.6+.4*Math.sin(TAU*5*t)),.05,.4);
  }else if(kind===1){    // A Costureira: a tesoura corta, os pontos da boca arrebentam e o grito abafado se abre
    baque(0,.55);
    metal(0,.85,[2250,3480,4710,6300],38);metal(.165,.95,[2480,3790,5160,6900],34);
    voz(.12,1.9,1.9,[[0,300],[.28,520],[.4,860],[1.1,740],[1.78,360]],[[720,4,1.1],[1250,6,1],[2650,7,.8]],.68,53,[[1,.55],[1.414,.3],[.5,.35]],[[0,520],[.22,650],[.36,6000],[1.78,3200]]);
    const bp=filtro('bp',1900,1.1);let porta=0;
    camada(.28,.62,1.1,t=>{if(ru()<320/sr)porta=ru()<.6?1:0;return bp(ruido())*porta*(1-t/.34);},.002,.05);   // tecido rasgando
    for(const d of [.31,.37,.45])camada(d,d+.05,.7,t=>Math.sin(TAU*(900-t*9000)*t)*Math.exp(-t*110)+ruido()*Math.exp(-t*200),.001,.01);   // pontos estourando
    metal(1.38,.6,[2600,4010,5500,7200],30);
  }else{                 // A Cinzenta: a fornalha abre: rugido, vapor, brasas estalando e um guincho oco
    baque(0,.85);
    voz(0,1.9,1.9,[[0,120],[.18,215],[.9,165],[1.9,82]],[[430,3,1.2],[960,4,1.1],[2250,5,.7]],.62,36,[[1,.5],[1.013,.4],[1.498,.25],[.5,.4]]);
    voz(.08,1.65,.75,[[0,640],[.16,930],[1.55,540]],[[1100,5,1],[2900,6,.8]],.75,173,[[1,.6],[1.335,.4]]);
    const hp=filtro('hp',2900,.7);camada(0,1.85,.5,t=>hp(ruido())*lim(t*5,0,1)*(1-t/2.3),.02,.4);
    const c=filtro('bp',2400,.8);let k=0;camada(0,1.85,1.5,()=>{if(ru()<55/sr)k=.4+ru()*.6;k*=.992;return c(ruido())*k;},.002,.2);
  }
  /* volume forte sem estourar: normaliza, comprime com curva suave e deixa o pico em 0,97; comeco e fim sem estalo */
  let pico=0;for(let i=0;i<N;i++)pico=Math.max(pico,Math.abs(out[i]));
  const D=3,T0=Math.tanh(D),ini=Math.floor(sr*.002),fim=Math.floor(sr*.16);
  for(let i=0;i<N;i++){let v=Math.tanh(out[i]/(pico||1)*D)/T0*.97;if(i<ini)v*=i/ini;if(i>N-fim)v*=(N-i)/fim;out[i]=v;}
  return out;
}
const gritoCache={};
function ghScreamBuffer(kind){
  if(!AC)return null;
  const k=kind+':'+AC.sampleRate;
  if(!gritoCache[k]){const d=ghScreamData(kind,AC.sampleRate),b=AC.createBuffer(1,d.length,AC.sampleRate);b.getChannelData(0).set(d);gritoCache[k]=b;}
  return gritoCache[k];
}
/* prepara rosto e grito quando a aparicao surge, para o susto nao engasgar na hora */
function ghScarePrepare(kind){try{ghFace(kind);ghScreamBuffer(kind);}catch(e){console.error('[susto]',e);}}
/* ---------- a sequencia ---------- */
const S={on:false,t:0,kind:0,who:null,fim:null,cancela:null,gritou:false,som:null,last:0,tela:null,jx:0,jy:0,zoom:0};
function mudo(sim){                                                       // cala (ou devolve) todo o som do jogo; o grito sai por fora
  if(!AC||!AMG)return;
  try{const t=AC.currentTime,p=AMG.gain;p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(sim?0:AMG_VOL,t+(sim?.12:.5));}catch(e){}
}
function gritar(){
  S.gritou=true;
  const vol=volFor('sfx');
  if(AC&&vol>0){
    try{
      const s=AC.createBufferSource(),gn=AC.createGain();
      s.buffer=ghScreamBuffer(S.kind);gn.gain.value=vol;s.connect(gn);gn.connect(AC.destination);s.start();S.som=s;
    }catch(e){console.error('[susto]',e);}
  }
  if(CFG.shake&&navigator.vibrate){try{navigator.vibrate([450,50,200,50,400]);}catch(e){}}
}
function tela(){
  let c=S.tela;
  if(!c){
    c=S.tela=document.createElement('canvas');c.id='ghSusto';
    c.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;z-index:9000;display:none;touch-action:none;image-rendering:pixelated';
    for(const ev of ['pointerdown','touchstart','contextmenu'])c.addEventListener(ev,e=>{e.preventDefault();e.stopPropagation();});
    document.body.appendChild(c);
  }
  const d=Math.min(2,window.devicePixelRatio||1),w=Math.max(1,Math.round(innerWidth*d)),h=Math.max(1,Math.round(innerHeight*d));
  if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
  return c;
}
function desenhar(){
  const c=tela(),x=c.getContext('2d'),w=c.width,h=c.height,t=S.t;
  x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,h);x.imageSmoothingEnabled=false;
  if(t<TS.grito){                                                         // silencio: a tela vai fechando
    const k=Math.min(1,t/.8);x.fillStyle='rgba(0,0,0,'+Math.pow(k,1.4).toFixed(3)+')';x.fillRect(0,0,w,h);return;
  }
  const k=t-TS.grito;
  x.fillStyle=BORDA[S.kind];x.fillRect(0,0,w,h);
  const entra=1-Math.pow(1-Math.min(1,k/.17),3);                          // salta na direcao do jogador e continua chegando
  S.zoom=.74+.42*entra+.2*Math.min(1,k/1.6);
  const e=Math.min(h/FH,w/130)*S.zoom,A=CFG.shake?h*.03*Math.max(.35,1-k/1.8):0;
  S.jx=Math.round((Math.sin(k*83)*.7+Math.sin(k*47+1)*.5)*A);S.jy=Math.round((Math.sin(k*71+2)*.6+Math.sin(k*39)*.4)*A);
  const fw=Math.round(FW*e),fh=Math.round(FH*e),fx=Math.round(w/2-96*e)+S.jx,fy=Math.round(h/2-62*e)+S.jy;   // centro no meio do rosto
  x.drawImage(ghFace(S.kind),fx,fy,fw,fh);
  const m=fw*.1,cor=BORDA[S.kind];                                        // esfuma as beiradas da arte no fundo
  for(const [x0,x1] of [[fx,fx+m],[fx+fw,fx+fw-m]]){if(x0<=0&&x1<=0||x0>=w&&x1>=w)continue;
    const gr=x.createLinearGradient(x0,0,x1,0);gr.addColorStop(0,cor);gr.addColorStop(1,cor+'00');x.fillStyle=gr;x.fillRect(Math.min(x0,x1)-1,0,m+2,h);}
  for(const [y0,y1] of [[fy,fy+m*.6],[fy+fh,fy+fh-m*.6]]){if(y0<=0&&y1<=0||y0>=h&&y1>=h)continue;
    const gr=x.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,cor);gr.addColorStop(1,cor+'00');x.fillStyle=gr;x.fillRect(0,Math.min(y0,y1)-1,w,m*.6+2);}
  if(t>TS.apaga){x.fillStyle='rgba(0,0,0,'+Math.min(1,(t-TS.apaga)/(TS.fim-TS.apaga-.05)).toFixed(3)+')';x.fillRect(0,0,w,h);}
}
function encerrar(){
  S.on=false;S.who=null;
  if(S.tela)S.tela.style.display='none';
  mudo(false);
}
function cancelar(){
  if(!S.on)return;
  const f=S.cancela;
  try{if(S.som)S.som.stop();}catch(e){}
  try{if(navigator.vibrate&&S.gritou)navigator.vibrate(0);}catch(e){}
  encerrar();if(f)f();
}
function terminar(){
  if(!S.on)return;
  if(P!==S.who||state==='menu'){cancelar();return;}                      // saiu da partida: ninguem morre
  const f=S.fim;
  encerrar();
  if(state==='susto')state='play';
  if(f)f();
}
function ghScareStep(dt){
  if(!S.on)return;
  if(P!==S.who||state==='menu'){cancelar();return;}                      // saiu da partida (ex.: sala caiu)
  S.t+=dt;
  if(!S.gritou&&S.t>=TS.grito)gritar();
  if(S.t>=TS.fim){terminar();return;}
  desenhar();
}
function passo(){
  if(!S.on)return;
  const n=performance.now(),dt=Math.min(.1,Math.max(0,(n-S.last)/1000));S.last=n;
  ghScareStep(dt);
  if(S.on)requestAnimationFrame(passo);
}
/* comeca o susto; fim() roda quando ele termina (e a morte), cancela() se a partida for abandonada no meio */
function ghScare(kind,fim,cancela){
  if(S.on||!P||P.dead)return false;
  closeWeaponWheel();closeChat();if(window.placeCancel)placeCancel();try{if(bigOpen)bigMapClose();}catch(e){}
  atkHeld=false;sprintHeld=false;touchGas=0;touchSteer=0;joy.id=null;joy.active=false;joy.x=joy.y=0;
  Object.assign(S,{on:true,t:0,kind,who:P,fim,cancela,gritou:false,som:null,jx:0,jy:0,zoom:0,last:performance.now()});
  state='susto';shake=0;flash=0;
  mudo(true);ghScarePrepare(kind);
  tela().style.display='block';desenhar();
  requestAnimationFrame(passo);
  return true;
}
/* minimizar ou fechar no meio do susto nao salva ninguem: a morte acontece na hora */
document.addEventListener('visibilitychange',()=>{if(document.hidden)terminar();});
window.addEventListener('pagehide',terminar);
window.ghScare=ghScare;window.ghScareStep=ghScareStep;window.ghScareCancel=cancelar;window.ghScarePrepare=ghScarePrepare;
window.ghScaring=()=>S.on;window.ghScareInfo=()=>({on:S.on,t:S.t,kind:S.kind,gritou:S.gritou,som:!!S.som,jx:S.jx,jy:S.jy,zoom:S.zoom});
window.ghFace=ghFace;window.ghScreamData=ghScreamData;window.GH_SUSTO=TS;
})();
