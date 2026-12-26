/* ============ RENDER ============ */
function R(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);}
/* ===== Skins: 4 masculinas (1ª é a padrão) e 4 femininas. alt = cor da roupa quando duas pessoas usam a mesma skin =====
   os = roupa, hs = cabelo/chapéu, hat/band = cor de boné, faixa ou presilha, acc = acessório, beard = barba */
const SKINS=[
  {skin:'#e8b890',hair:'#0c0a09',shirt:'#3a5a8a',alt:'#8a3a3a',pants:'#3a3a48',f:false,os:'jacket',hs:'short',boot:'#241c16'},
  {skin:'#b9855a',hair:'#2a1d14',shirt:'#5a7a4a',alt:'#c08a3a',pants:'#4a4a34',f:false,os:'hoodie',hs:'cap',hat:'#8a3a2a',acc:'pack',pack:'#6a5a3a',boot:'#2a2418'},
  {skin:'#f0c8a0',hair:'#e0c060',shirt:'#4a7a7a',alt:'#8a5a9a',pants:'#3a4a6a',f:false,os:'tee',hs:'spiky',band:'#c04a3a',boot:'#e0dcd0'},
  {skin:'#6a4530',hair:'#1a1210',shirt:'#c9853a',alt:'#3a6a9a',pants:'#34343a',f:false,os:'vest',under:'#d8d4c8',hs:'afro',beard:true,boot:'#2a2018'},
  {skin:'#f0c4a0',hair:'#0c0a09',shirt:'#a8486a',alt:'#4a8a9a',pants:'#3a4a6a',f:true,os:'sweater',hs:'long',slv:.85,bow:'#ee86b4',boot:'#3a2a20'},
  {skin:'#b9855a',hair:'#2a1d14',shirt:'#3a8a7a',alt:'#d0803a',pants:'#4a3a2a',f:true,os:'jacket',hs:'pony',acc:'pack',pack:'#5a4a3a',boot:'#241c16'},
  {skin:'#f2cfae',hair:'#e6c66a',shirt:'#6a4aa0',alt:'#4a9a5a',pants:'#3a3a58',f:true,os:'dress',hs:'pig',hat:'#e8d0e0',boot:'#3a2a30'},
  {skin:'#6a4530',hair:'#1a1210',shirt:'#d4a24a',alt:'#c04a5a',pants:'#2a2a30',f:true,os:'tee',hs:'buns',band:'#c04a5a',boot:'#e0dcd0'}
];
let SKIN_SEL=0;
try{const v=parseInt(localStorage.getItem('minisurv_skin'),10);if(v>=0&&v<SKINS.length)SKIN_SEL=v;}catch(e){}
/* ============ PERSONAGEM NA BIBLIA DE ARTE ============
   O personagem (jogador, aliados, dormindo, menu de skins) e os zumbis sao montados como uma figura na grade do mundo e so depois vai para a tela:
   - bracos: tracos de 2 px desenhados pixel a pixel (antes eram retangulos girados, que saiam da grade);
   - luz: borda de cima e da esquerda um pouco mais clara, de baixo e da direita um pouco mais escura (somadas, cerca de um tom),
     e o braco se separa do corpo por uma sombra de 1 px (mais fraca do lado da luz);
   - contorno: 1 px suave, o mesmo dos animais (js/53) e das armas (js/87).
   A figura pronta fica guardada pela lista de retangulos, entao cada pose e gerada uma vez e depois vira um drawImage.
   Zumbis maiores e menores (zombieScale) nao sao ampliados na tela: cada retangulo e levado para o tamanho final ja na grade (ver ZUMBIS, abaixo).
   So visual: nada muda em movimento, mira, save ou rede. */
(function(){
const LUZ=.12,SOMBRA=.86,SOMBRA_BRACO=.8,CONTATO=.9,MAX=600;
const cache=new Map(),CORES={};
function cor(c){
  let v=CORES[c];if(v)return v;
  if(c[0]==='#'){const h=c.length===4?c[1]+c[1]+c[2]+c[2]+c[3]+c[3]:c.slice(1),n=parseInt(h,16);v=[n>>16&255,n>>8&255,n&255,1];}
  else{const p=c.slice(c.indexOf('(')+1,-1).split(',').map(Number);v=[p[0],p[1],p[2],p.length>3?p[3]:1];}
  return CORES[c]=v;
}
function gerar(ops){
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const o of ops){x0=Math.min(x0,o[0]);y0=Math.min(y0,o[1]);x1=Math.max(x1,o[0]+o[2]);y1=Math.max(y1,o[1]+o[3]);}
  x0--;y0--;x1++;y1++;
  const w=x1-x0,h=y1-y0,cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const g=cv.getContext('2d'),id=g.createImageData(w,h),d=id.data,cheio=new Uint8Array(w*h),braco=new Uint8Array(w*h);
  let ult='#000';
  for(const o of ops){
    const c=cor(ult=o[4]||ult);   // cor ausente (ex.: zumbi sem cabelo proprio): vale a anterior, como o canvas fazia
    for(let y=o[1]-y0;y<o[1]-y0+o[3];y++)for(let x=o[0]-x0;x<o[0]-x0+o[2];x++){
      const i=y*w+x,k=cheio[i]?c[3]:1;   // cor translucida mistura com o que ja estava embaixo
      for(let j=0;j<3;j++)d[i*4+j]=c[j]*k+d[i*4+j]*(1-k);
      d[i*4+3]=cheio[i]?255:Math.round(c[3]*255);cheio[i]=1;braco[i]=o[5];
    }
  }
  const tem=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&cheio[y*w+x]===1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,p=i*4;
    if(cheio[i]){
      const claro=!tem(x,y-1)||!tem(x-1,y),escuro=!tem(x,y+1)||!tem(x+1,y);
      if(claro&&!escuro){for(let j=0;j<3;j++)d[p+j]=Math.round(d[p+j]+(255-d[p+j])*LUZ);}
      else if(escuro&&!claro){for(let j=0;j<3;j++)d[p+j]=Math.round(d[p+j]*SOMBRA);}
      if(!braco[i]){   // sombra do braco no corpo; do lado da luz fica so uma linha de contato, mais fraca, para o braco nao sumir no tronco
        const k=(tem(x,y-1)&&braco[i-w])||(tem(x-1,y)&&braco[i-1])?SOMBRA_BRACO:(tem(x+1,y)&&braco[i+1]?CONTATO:1);
        if(k<1){for(let j=0;j<3;j++)d[p+j]=Math.round(d[p+j]*k);}
      }
    }else if(tem(x-1,y)||tem(x+1,y)||tem(x,y-1)||tem(x,y+1)){d[p]=28;d[p+1]=20;d[p+2]=16;d[p+3]=135;}
  }
  g.putImageData(id,0,0);
  return {cv,x0,y0};
}
/* uma figura: r() tem a mesma assinatura de R(); braco() liga os centros do ombro e da mao; cola() poe na tela.
   s = tamanho (zumbis grandes e pequenos): as bordas de cada retangulo sao arredondadas ja no tamanho final, entao nada sai da grade nem abre fresta.
   mover() e recorte() fazem o papel do translate e do clip para o zumbi sem pernas (js/40) */
const rs=v=>v<0?-Math.round(-v):Math.round(v);   // arredonda igual dos dois lados do eixo do corpo
function figura(s){
  s=s||1;
  const ops=[];let dy=0,ox=0,oy=0,c0=-1e9,c1=1e9;
  const poe=(x,y,w,h,c)=>{ops.push([x,y,w,h,c,f.ehBraco?1:0]);};
  const r=(x,y,w,h,c)=>{
    x=Math.round(x)+ox;y=Math.round(y)+dy;w=Math.round(w);h=Math.round(h);
    if(y<c0){h-=c0-y;y=c0;}
    if(y+h>c1)h=c1-y;
    if(w<=0||h<=0)return;
    y+=oy;
    if(s!==1){const X=rs(x*s),Y=rs(y*s);w=Math.max(1,rs((x+w)*s)-X);h=Math.max(1,rs((y+h)*s)-Y);x=X;y=Y;}
    poe(x,y,w,h,c);
  };
  r.sobe=u=>{dy+=u;};   // humanBody avisa o balanco do tronco (as pernas, desenhadas antes, ficam)
  const f={r,ehBraco:false,
    mover(x,y){ox=x||0;oy=y||0;},
    recorte(y0,y1){c0=y0===undefined?-1e9:y0;c1=y1===undefined?1e9:y1;},
    /* 2 px de espessura (3 nos zumbis grandes), sem girar: anda no eixo maior e desce ou sobe 1 px por vez no outro. fr = parte que e manga */
    braco(sx,sy,ex,ey,manga,pele,fr){
      sx=rs((sx+ox)*s);ex=rs((ex+ox)*s);sy=rs((sy+dy+oy)*s);ey=rs((ey+dy+oy)*s);
      const e=Math.max(2,Math.round(2*s)),meio=Math.floor(e/2);
      const dx=ex-sx,dyy=ey-sy,len=Math.hypot(dx,dyy);
      if(len<.5)return;
      const emX=Math.abs(dx)>=Math.abs(dyy),n=Math.round(Math.abs(emX?dx:dyy)),lado=(emX?dx:dyy)<0?-1:1,m=Math.max(1,Math.round(n*(fr||.5)));
      const antes=f.ehBraco;f.ehBraco=true;
      for(let i=0;i<=n;i++){
        const c=i<m?manga:pele,a=lado>0?i:-i-1,t=Math.min(1,i/n);
        if(emX)poe(sx+a,Math.round(sy+dyy*t)-meio,1,e,c);else poe(Math.round(sx+dx*t)-meio,sy+a,e,1,c);
      }
      f.ehBraco=antes;
    },
    gerar(){return gerar(ops);},
    sprite(){
      const k=ops.join(';');let q=cache.get(k);
      if(!q){q=gerar(ops);cache.set(k,q);if(cache.size>MAX)cache.delete(cache.keys().next().value);}
      return q;
    },
    cola(g,x,y){
      const q=f.sprite(),sm=g.imageSmoothingEnabled;g.imageSmoothingEnabled=false;
      g.drawImage(q.cv,(x||0)+q.x0,(y||0)+q.y0);g.imageSmoothingEnabled=sm;
    }};
  return f;
}
/* figuras dos zumbis: guardadas pelo estado da pose (mais barato que montar a lista de retangulos a cada quadro). A menos usada sai primeiro */
const zc=new Map(),ZMAX=900;
function zumbi(chave,monta){
  let q=zc.get(chave);
  if(q){zc.delete(chave);zc.set(chave,q);return q;}
  q=monta();zc.set(chave,q);
  if(zc.size>ZMAX)zc.delete(zc.keys().next().value);
  return q;
}
window.PERSONAGEM={figura,zumbi,limpar:()=>{cache.clear();zc.clear();},tamanho:()=>cache.size,zumbis:()=>zc.size};
})();
function skinLook(i,alt){
  const s=SKINS[(i>=0&&i<SKINS.length)?i:0];
  return {skin:s.skin,hair:s.hair,shirt:alt?s.alt:s.shirt,pants:s.pants,female:s.f,os:s.os,hs:s.hs,slv:s.slv,bow:s.bow,hat:s.hat,band:s.band,acc:s.acc,pack:s.pack,under:s.under,beard:s.beard,boot:s.boot,bag:false};
}
/* Mapa da neve: todas as skins nascem agasalhadas (casaco, gorro com pompom e luvas); cores derivadas da propria skin.
   Só visual: a roupa não protege do frio (o antigo item Casaco Polar foi removido). */
function snowOutfit(lk,i){
  if(selectedMap!=='snow')return lk;
  const s=SKINS[(i>=0&&i<SKINS.length)?i:0],hatC=s.alt||'#8a3a3a';
  if(lk.os!=='robe')lk.os='parka';
  if(!(lk.hs==='long'||lk.hs==='pony'||lk.hs==='pig'))lk.hs='short';   // tira bonés e cabelos volumosos que não cabem sob o gorro
  lk.bow=undefined;lk.band=undefined;lk.beanie=hatC;lk.glove=Sh(hatC,-.3);lk.slv=.6;
  if(lk.female||lk.pants===lk.skin)lk.pants='#3a3a48';                  // calça quente no lugar de saia ou short
  return lk;
}
/* Regra da skin repetida: quem entrou como CONVIDADO usa a cor alternativa (os dois lados calculam igual) */
function myLook(){
  let alt=false;
  if(MP.active&&!MP.isHost){for(const id in remotePlayers){const rp=remotePlayers[id];if(rp&&rp.skin===SKIN_SEL){alt=true;break;}}}
  const lk=skinLook(SKIN_SEL,alt);lk.bag=!!(P&&P.pack);return snowOutfit(lk,SKIN_SEL);
}
function remoteLook(rp){
  const lk=skinLook(rp.skin|0,!rp.isHost&&(rp.skin|0)===SKIN_SEL);lk.bag=!!rp.pk;return snowOutfit(lk,rp.skin|0);
}
function drawSkinPreview(cv,i){
  const c=cv.getContext('2d'),o=skinLook(i,false),F=PERSONAGEM.figura();
  c.clearRect(0,0,cv.width,cv.height);
  humanBody(F.r,o,Math.PI/2);
  F.cola(c,8,21);
}
/* clareia (k>0) ou escurece (k<0) uma cor #rrggbb, com cache */
const _shc={};
function Sh(c,k){
  const key=c+k;let r=_shc[key];if(r)return r;
  if(typeof c!=='string'||c.length!==7)return c;
  const n=parseInt(c.slice(1),16),f=k>=0?(v=>Math.round(v+(255-v)*k)):(v=>Math.round(v*(1+k)));
  return _shc[key]='#'+((1<<24)|(f(n>>16)<<16)|(f((n>>8)&255)<<8)|f(n&255)).toString(16).slice(1);
}
/* Estilo de cada zumbi (roupa, cabelo, calça). O comum tem 5 variantes pelo índice si, que já vai no snapshot */
const ZS_COMMON=[
  {os:'tee',hs:'hard',pants:'#3a3a2a',hair:'#2a2218',boot:'#2a2018'},      // operário com capacete rachado
  {os:'suit',hs:'short',pants:'#2a2a3a',hair:'#3a3028',boot:'#16161a'},    // executivo de gravata
  {os:'gown',hs:'bald',pants:null,hair:'#3a3a30',boot:null},               // paciente de avental, descalço
  {os:'camo',hs:'helm',pants:'#3a4a30',hair:'#2a2218',boot:'#2a2418'},     // soldado
  {os:'hoodie',hs:'hood',pants:'#34405a',hair:'#2a2218',boot:'#2a2a30'}    // capuz
];
const ZSTYLE={
  1:{os:'tank',hs:'band',band:'#9a2a2a',pants:'#5a5a4a',shorts:true,hair:'#3a3028',boot:'#d0ccc0'},
  2:{os:'brute',hs:'mask',pants:'#2a2a2e',hair:'#222',boot:'#18181a'},
  3:{os:'coat',hs:'bald',pants:'#3a1a1a',hair:'#222',boot:'#1a1010'},
  4:{os:'hazmat',hs:'hazhood',pants:'#c8b830',hair:'#222',boot:'#2a4a20'},
  5:{os:'tee',hs:'short',pants:'#3a3a2a',hair:'#2a2218',boot:'#2a2018'},
  6:{os:'dress',hs:'wild',pants:null,hair:'#d8d4cc',boot:null},
  7:{os:'bloat',hs:'bald',pants:'#2a3a20',hair:'#222',boot:'#1a1a14'},
  8:{os:'bare',hs:'mohawk',pants:'#4a1a1a',hair:'#a0201a',boot:'#1a1010'},
  9:{os:'fur',hs:'bald',pants:'#e6edf3',hair:'#f4f8fb',boot:'#e6edf3'}
};
const ZEYE=[ '#f0e060','#f0e060',null,'#ff4040','#b0ff70','#f0e060','#ffffff','#d8e870','#ff3030','#ff3030' ];
/* Zumbis exclusivos de cada mapa: a cidade mantém os moradores (operário, executivo, paciente, soldado, capuz);
   floresta, neve e deserto ganham gente que combina com o lugar. Cores de pele e roupa em fl/sh, estilos em common/kinds. */
const ZMAP={
  forest:{
    fl:['#6a8a4a','#728f52','#5f8548','#7a9250','#668a56'],
    sh:['#a83a2a','#d8741a','#4a6a3a','#3a6a8a','#8a8a4a'],
    common:[
      {os:'flannel',hs:'beanie',hat:'#a8402a',pants:'#3a4a5a',hair:'#3a2a18',boot:'#3a2a1a',patch:'#4a7a3a'},                 // lenhador
      {os:'vest',hs:'cap',hat:'#4a5a2a',under:'#4a5a38',pants:'#4a5a38',hair:'#2a2218',boot:'#2a2418',patch:'#4a7a3a'},       // caçador de colete laranja
      {os:'jacket',hs:'ranger',hat:'#5a6a3a',pants:'#4a4a38',hair:'#2a2218',boot:'#2a2018',patch:'#4a7a3a'},                  // guarda florestal
      {os:'jacket',hs:'bucket',hat:'#8a8a5a',pants:'#6a5a3a',shorts:true,acc:'pack',pack:'#b05a2a',hair:'#3a2a18',boot:'#4a3a28',patch:'#4a7a3a'}, // trilheiro de mochila
      {os:'vest',hs:'bucket',hat:'#c8b870',under:'#c8c0a0',pants:'#3a4a2a',hair:'#3a3028',boot:'#2a3a20',patch:'#4a7a3a'}      // pescador
    ],
    look:{1:['#8aa060','#6a9a50'],2:['#7a5a3a','#3a3a1a'],3:['#4a6a2a','#6a3a1a'],5:['#5a7a4a','#4a5a2a'],6:['#a8b090','#5a6a3a'],7:['#4a7a38','#5a5a2a'],8:['#a85a3a','#3a2a10']},
    kinds:{1:{os:'flannel',hs:'band',band:'#e0701a',pants:'#3a4a5a',hair:'#3a2a18',boot:'#3a2a1a',patch:'#4a7a3a'}}
  },
  snow:{
    fl:['#a8c0d0','#9ab4c8','#b0c4d4','#98b0c0','#a4bccc'],
    sh:['#c04a3a','#3a5a9a','#8a4a3a','#3a9aa8','#e0e4e8'],
    common:[
      {os:'jacket',hs:'beanie',hat:'#c04a3a',goggles:true,pants:'#2a3a5a',hair:'#3a3028',boot:'#2a2a30',patch:'#dff0fa'},     // esquiador
      {os:'parka',hs:'hoodfur',pants:'#3a3a44',hair:'#2a2218',boot:'#2a2a30',patch:'#dff0fa'},                                 // montanhista de parka
      {os:'sweater',hs:'ushanka',hat:'#6a5a4a',pants:'#4a4a50',hair:'#3a3028',boot:'#2a2018',patch:'#dff0fa'},                  // nórdico de ushanka
      {os:'hoodie',hs:'beanie',hat:'#3a9aa8',pants:'#2a2a30',hair:'#2a2218',boot:'#e0dcd0',patch:'#dff0fa'},                    // snowboarder
      {os:'parka',hs:'hoodfur',pants:'#d8dce0',hair:'#cfd6dc',boot:'#8a8a90',patch:'#dff0fa'}                                   // caçador camuflado de branco
    ],
    look:{1:['#a8c8d8','#c04a3a'],2:['#8a98a8','#3a4a5a'],3:['#7a98b0','#dfe8f0'],5:['#8aa8b8','#4a5a6a'],6:['#c8d4dc','#6a7a9a'],7:['#7a9ab0','#5a6a7a'],8:['#c07a6a','#3a4a6a']},
    kinds:{1:{os:'jacket',hs:'beanie',hat:'#c04a3a',pants:'#2a3a5a',hair:'#3a3028',boot:'#2a2a30',patch:'#dff0fa'},
           8:{os:'parka',hs:'hoodfur',pants:'#3a2a2a',hair:'#a0201a',boot:'#1a1010',patch:'#dff0fa'}}
  },
  desert:{
    fl:['#b89a6a','#a88a5a','#c0a478','#b08c5c','#a48458'],
    sh:['#d8c8a0','#4a6a8a','#e0805a','#d8cfae','#8a5a2a'],
    common:[
      {os:'robe',hs:'turban',hat:'#e8e0c8',veil:true,sash:'#a03a2a',pants:'#8a7a5a',hair:'#222',boot:'#5a4a30',patch:'#d8c090'},   // beduíno de turbante
      {os:'overalls',hs:'strawhat',hat:'#d8c070',band:'#a03a2a',under:'#c8b890',pants:'#4a6a8a',hair:'#3a2a18',boot:'#4a3a28',patch:'#d8c090'}, // garimpeiro
      {os:'hawaii',hs:'strawhat',hat:'#e8d890',band:'#3a8a7a',pants:'#d8c898',shorts:true,hair:'#3a2a18',boot:'#d0c8b0',patch:'#d8c090'},   // turista
      {os:'wrap',hs:'wraphead',pants:'#d8cfae',hair:'#3a3028',boot:'#d8cfae',patch:'#d8c090'},                                      // múmia enfaixada
      {os:'overalls',hs:'minehat',under:'#6a6a6a',pants:'#5a4a3a',hair:'#222',boot:'#2a2018',patch:'#d8c090'}                       // mineiro de capacete
    ],
    look:{1:['#c0a478','#d8d0b8'],2:['#a07a50','#4a2a1a'],3:['#9a8a5a','#a02020'],5:['#a88a5a','#6a5a3a'],6:['#d0b898','#8a4a3a'],7:['#8a8a4a','#6a5a2a'],8:['#c07a50','#5a2a1a']},
    kinds:{1:{os:'tank',hs:'turban',hat:'#d8d0b8',veil:true,pants:'#8a7a5a',hair:'#222',boot:'#5a4a30',patch:'#d8c090'},
           3:{os:'robe',hs:'turban',hat:'#a02020',sash:'#e0c040',pants:null,hair:'#222',boot:'#3a2a1a',patch:'#d8c090'}}
  }
};
function zstyle(kind,zv){
  const M=ZMAP[selectedMap];
  if(M){if(kind===0)return M.common[zv%5];if(M.kinds[kind])return M.kinds[kind];}
  return kind===0?ZS_COMMON[zv%5]:(ZSTYLE[kind]||ZS_COMMON[0]);
}
/* Corpo inteiro SEM mãos e armas (R = função de retângulo; o menu de skins usa a mesma função) */
function humanBody(R,o,face){
  const fx=Math.cos(face),fy=Math.sin(face);
  const z=!!o.zombie,kind=o.kind|0,zv=o.zv|0;
  const S=z?zstyle(kind,zv):o;
  const back=fy<-.5,front=fy>.2,ex=fx>.45?1:(fx<-.45?-1:0);
  const eL=ex>0?0:(ex<0?-3:-2),eR=ex>0?2:(ex<0?-1:1);
  const sbn=h=>{if(ex>=0)R(-3,-13,1,h,hair);if(ex<=0)R(2,-13,1,h,hair);}; // costeleta só do lado de trás do rosto
  const step=o.moving&&!o.sit?Math.sin(o.anim):0;
  /* Passada (so o jogador e os aliados; zumbis seguem como eram): a perna que passa sobe 1 px (2 ao correr) e, de lado, avanca 1 px (2 ao correr) em direcao a outra */
  const l1=step>.3?(!z&&o.sprint?-2:-1):0,l2=step<-.3?(!z&&o.sprint?-2:-1):0;
  const sw=(!z&&ex!==0)?(o.sprint?2:1):0,lx1=l1?sw:0,lx2=l2?-sw:0;
  const skin=o.skin,shirt=o.shirt,hair=S.hair||o.hair||'#222';
  const pants=S.pants||skin,boot=S.boot===null?skin:(S.boot||'#241c16');
  const os=S.os||'tee',hs=S.hs||'short';
  const sd=Sh(shirt,-.25),sl=Sh(shirt,.25);
  // pernas e botas
  if(o.sit){   // sentado (tronco): visto de lado a coxa vai para a frente e a canela cai; de frente os joelhos sobem; de costas as pernas ficam escondidas atras do corpo
    const bare=!!S.shorts||os==='dress'||os==='gown',th=S.shorts?pants:(bare?skin:pants),sh=bare?skin:pants;
    if(ex!==0){
      const m=ex>0?1:-1,Rm=(x,y,w,h,c)=>R(m>0?x:-x-w,y,w,h,c);   // desenha para a direita e espelha quando olha para a esquerda
      const kx=Math.round((o.kick||0)*2);   // balanco: a canela vai e volta
      Rm(-3,-2,8,3,th);Rm(-3,1,8,1,Sh(th,-.25));Rm(3+kx,1,2,4,sh);Rm(3+kx,4,4,2,boot);Rm(-2,-2,2,1,Sh(th,.15));
    }else if(fy<-.5){R(-4,-2,3,2,pants);R(1,-2,3,2,pants);R(-4,0,3,1,Sh(pants,-.3));R(1,0,3,1,Sh(pants,-.3));}
    else{R(-4,-2,3,3,th);R(1,-2,3,3,th);R(-4,1,3,1,Sh(th,-.25));R(1,1,3,1,Sh(th,-.25));const ky=Math.round((o.kick||0)*2);R(-4,2+ky,3,3,sh);R(1,2-ky,3,3,sh);R(-4,4+ky,3,2,boot);R(1,4-ky,3,2,boot);}
  }else if(S.shorts){R(-4+lx1,-2+l1,3,2,pants);R(1+lx2,-2+l2,3,2,pants);R(-4+lx1,0+l1,3,3,skin);R(1+lx2,0+l2,3,3,skin);}
  else if(os==='dress'||os==='gown'){R(-4+lx1,-2+l1,3,5,skin);R(1+lx2,-2+l2,3,5,skin);}
  else{R(-4+lx1,-2+l1,3,5,pants);R(1+lx2,-2+l2,3,5,pants);}
  if(!o.sit){R(-4+lx1,1+l1,3,2,boot);R(1+lx2,1+l2,3,2,boot);}
  if(z&&kind===0&&S.os==='gown'){R(-4,-1+l1,3,1,'#e8e4d8');}                 // bandagem na perna do paciente
  if(o.ub){if(R.sobe)R.sobe(o.ub);else ctx.translate(0,o.ub);}   // balanco do corpo (tronco, cabeca e bracos; as pernas ficam): sobe ao passar a perna, desce ao respirar. So no jogo (o.ub vem de humanDraw)
  // mochila (de lado/frente aparece atrás; de costas cobre as costas)
  if(S.acc==='pack'&&!back){R(-5,-8,1,5,S.pack);R(4,-8,1,5,S.pack);}
  // mochila craftada/encontrada (P.pack): de lado fica atras do tronco, de frente so aparecem as bordas, de costas cobre as costas
  const bagOn=!!o.bag&&!z&&S.acc!=='pack',bagC='#7a5a34',bagS='#3a2a1a';
  if(bagOn&&!back){
    if(ex!==0){const bx=ex>0?-7:4;R(bx,-10,3,8,bagC);R(bx,-10,3,1,Sh(bagC,.25));R(bx,-5,3,2,Sh(bagC,-.25));R(bx+(ex>0?0:2),-9,1,6,Sh(bagC,-.3));}
    else{R(-5,-9,1,6,bagC);R(4,-9,1,6,bagC);R(-5,-9,1,1,Sh(bagC,.25));R(4,-9,1,1,Sh(bagC,.25));}
  }
  // tronco
  switch(os){
    case 'jacket':
      R(-4,-9,8,8,shirt);
      if(back){R(-3,-8,6,1,sl);R(-4,-2,8,1,sd);}
      else{R(0,-8,1,7,sd);R(-2,-9,4,1,sl);R(-3,-4,2,1,sd);R(1,-4,2,1,sd);R(-4,-2,8,1,sd);}
      break;
    case 'hoodie':
      R(-4,-9,8,8,shirt);R(-3,-10,6,2,sd);
      if(back)R(-3,-9,6,3,sd);else{R(-2,-4,4,2,sd);R(-1,-8,1,3,'#e8e4d8');R(1,-8,1,3,'#e8e4d8');}
      break;
    case 'vest':
      R(-4,-9,8,8,S.under||'#d8d4c8');R(-4,-9,3,8,shirt);R(1,-9,3,8,shirt);R(-4,-5,8,1,'#e8e8a0');
      if(back){R(-4,-9,8,8,shirt);R(-4,-5,8,1,'#e8e8a0');R(-1,-9,2,8,sd);}
      break;
    case 'sweater':
      R(-4,-9,8,8,shirt);R(-2,-9,4,1,sl);R(-4,-2,8,1,sd);R(-4,-3,8,1,sl);
      if(!back){R(-3,-7,1,4,sd);R(2,-7,1,4,sd);R(-1,-6,2,2,sl);}
      R(-4,-2,8,1,'#2a2018');R(0,-2,1,1,'#c9a03a');
      break;
    case 'tank':
      R(-4,-9,8,8,shirt);R(-4,-9,2,2,skin);R(2,-9,2,2,skin);R(-1,-9,2,1,skin);R(-4,-3,8,1,sd);
      break;
    case 'dress':
      R(-4,-9,8,8,shirt);R(-5,-3,10,4,shirt);R(-5,0,10,1,sd);R(-4,-4,8,1,sl);R(-1,-9,2,1,skin);
      if(z){R(-4,-8,2,3,skin);R(2,-1,3,2,skin);R(-5,0,2,1,skin);}
      break;
    case 'suit':
      R(-4,-9,8,8,shirt);R(-4,-9,2,8,sd);R(2,-9,2,8,sd);
      if(!back){R(-1,-9,2,3,'#d8d8dc');R(0,-7,1,6,'#7a1a1a');R(-1,-7,1,1,'#7a1a1a');}
      R(-4,-2,8,1,'#1a1a22');
      break;
    case 'gown':
      R(-4,-9,8,9,shirt);R(-4,0,8,1,sd);
      if(back){R(0,-9,1,9,sd);R(-1,-6,3,1,sl);}else{R(-1,-9,2,1,skin);R(-4,-9,1,2,sd);}
      break;
    case 'camo':
      R(-4,-9,8,8,shirt);R(-3,-8,2,2,'#2a3a2a');R(1,-6,3,2,'#566a44');R(-4,-4,3,2,'#566a44');R(0,-3,3,2,'#2a3a2a');
      if(!back){R(-4,-9,1,8,'#2a2a22');R(3,-9,1,8,'#2a2a22');R(-2,-5,2,2,'#4a4a3a');}
      R(-4,-2,8,1,'#2a2418');
      break;
    case 'brute':   // acougueiro de macacao verde-musgo com avental de borracha manchado, luvas e botas pesadas
      R(-4,-9,8,8,shirt);R(-4,-9,2,8,Sh(shirt,.15));R(-4,-2,8,1,Sh(shirt,-.3));
      R(-5,-10,2,3,Sh(shirt,.1));R(3,-10,2,3,Sh(shirt,.1));                                   // ombros largos
      if(!back){R(-3,-9,6,8,'#b89a5a');R(-3,-9,6,1,'#d0b070');R(-3,-3,6,2,'#8a6a38');          // avental
        R(-2,-6,3,2,'#6a1010');R(1,-4,2,3,'#7a1414');R(-3,-2,1,2,'#6a1010');R(2,-8,1,2,'#7a1414');R(-1,-5,1,1,'#3a0808');   // manchas e respingos
        R(-4,-9,1,2,'#b89a5a');R(3,-9,1,2,'#b89a5a');}                                            // alcas
      else{R(-4,-5,8,1,'#5a3a20');R(-1,-5,2,2,'#c0b040');R(-3,-9,6,1,'#b89a5a');}               // de costas: cinto e tira do avental
      break;
    case 'coat':
      R(-4,-9,8,8,shirt);R(-5,-9,1,10,'#7a1010');R(4,-9,1,10,'#7a1010');R(-5,-10,2,2,'#ffe040');R(3,-10,2,2,'#ffe040');
      if(!back){R(-3,-9,6,1,'#7a1010');R(-1,-8,1,7,'#7a1010');R(-3,-7,1,1,'#ffe040');R(2,-6,1,1,'#ffe040');R(-3,-5,1,1,'#ffe040');}
      R(-4,-2,8,1,'#2a1010');
      break;
    case 'hazmat':
      R(-4,-9,8,8,shirt);R(-4,-5,8,1,Sh(shirt,-.3));R(-3,-8,2,1,'#2a2a2a');
      if(!back){R(0,-9,1,8,Sh(shirt,-.3));R(-2,-4,1,2,'#7aff50');R(2,-7,1,1,'#7aff50');}
      R(-4,-1,8,1,'#8a7a20');
      break;
    case 'bloat':
      R(-5,-10,10,10,shirt);R(-5,-4,10,2,Sh(shirt,-.3));
      if(!back){R(-3,-5,6,3,'#5a8a40');R(-2,-4,2,1,'#2a4a20');R(1,-5,2,2,'#9ad060');R(-4,-8,2,2,'#9ad060');R(2,-9,2,1,'#9ad060');}
      break;
    case 'bare':
      R(-4,-9,8,8,skin);R(-4,-6,8,2,'#d8d0b8');R(-4,-3,8,1,'#d8d0b8');R(-4,-8,1,3,Sh(skin,-.3));R(2,-7,1,2,Sh(skin,-.3));R(-4,-9,8,1,'#2a1a1a');
      if(!back){R(-3,-9,1,1,'#aaa');R(2,-9,1,1,'#aaa');}
      break;
    case 'fur':
      R(-4,-9,8,8,shirt);R(-5,-8,1,3,'#fff');R(4,-6,1,3,'#fff');R(-2,-3,4,2,'#cfdde8');
      break;
    case 'flannel':
      R(-4,-9,8,8,shirt);R(-3,-9,1,8,sd);R(0,-9,1,8,sd);R(3,-9,1,8,sd);R(-4,-7,8,1,sd);R(-4,-4,8,1,sd);R(-1,-9,2,1,skin);R(-4,-2,8,1,'#2a2018');R(0,-2,1,1,'#c9a03a');
      break;
    case 'parka':
      R(-5,-9,10,9,shirt);R(-5,-6,10,1,sd);R(-5,-3,10,1,sd);R(-5,0,10,1,'#e8e4d8');R(-4,-10,8,2,'#e8e4d8');
      if(!back)R(0,-8,1,8,Sh(shirt,-.35));
      break;
    case 'robe':
      R(-4,-9,8,8,shirt);R(-5,-1,10,2,shirt);R(-5,0,10,1,sd);R(-4,-5,8,1,S.sash||sd);R(-1,-9,2,1,skin);if(!back)R(0,-8,1,3,sd);
      break;
    case 'overalls':
      R(-4,-9,8,8,S.under||'#c8b890');R(-4,-5,8,4,shirt);R(-3,-9,1,4,shirt);R(2,-9,1,4,shirt);
      if(!back){R(-3,-5,1,1,'#d0b030');R(2,-5,1,1,'#d0b030');}
      break;
    case 'hawaii':
      R(-4,-9,8,8,shirt);R(-3,-8,1,1,'#f0e0e0');R(0,-7,1,1,'#f0d050');R(2,-5,1,1,'#f0e0e0');R(-3,-4,1,1,'#f0d050');R(1,-3,1,1,'#f0e0e0');R(-1,-9,2,1,skin);
      break;
    case 'wrap':
      R(-4,-9,8,8,'#d8cfae');for(let i=0;i<4;i++)R(-4,-8+i*2,8,1,'#b8ae8c');R(2,-3,2,3,'#d8cfae');R(3,-1,1,2,'#b8ae8c');
      break;
    default: // tee
      R(-4,-9,8,8,shirt);R(-4,-6,8,1,sl);R(-1,-9,2,1,skin);R(-4,-2,8,1,'#2a2018');
  }
  if(bagOn){
    if(back){R(-3,-10,6,8,bagC);R(-3,-10,6,1,Sh(bagC,.25));R(-2,-5,4,2,Sh(bagC,-.25));R(-3,-3,6,1,Sh(bagC,-.3));R(-4,-8,1,5,bagS);R(3,-8,1,5,bagS);R(-1,-8,2,1,bagS);}
    else if(ex!==0){R(ex>0?-2:1,-9,1,4,bagS);}                // alca no ombro
    else{R(-3,-9,1,5,bagS);R(2,-9,1,5,bagS);}                  // alcas no peito
  }
  // mochila de costas
  if(S.acc==='pack'&&back){R(-3,-9,6,7,S.pack);R(-3,-9,6,1,Sh(S.pack,.25));R(-2,-4,4,2,Sh(S.pack,-.25));R(-4,-8,1,4,Sh(S.pack,-.3));R(3,-8,1,4,Sh(S.pack,-.3));}
  else if(S.acc==='pack'){R(-3,-9,1,5,Sh(S.pack,-.2));R(2,-9,1,5,Sh(S.pack,-.2));}
  // cabeça
  R(-3,-15,6,6,skin);
  if(z&&hs!=='mask'&&hs!=='hazhood'){R(-3,-10,6,1,Sh(skin,-.18));}
  // cabelo / chapéu (parte de trás e de baixo, antes do rosto)
  switch(hs){
    case 'long':
      /* laco: de frente e de lado fica ATRAS do cabelo (so as pontas aparecem por tras da cabeca); de costas aparece por cima do cabelo, no alto da nuca */
      if(S.bow&&!back){
        const bw=S.bow,bk=Sh(bw,-.3),bl=Sh(bw,.2);
        if(ex===0){R(-3,-17,2,1,bw);R(1,-17,2,1,bw);R(-1,-16,2,1,bk);}                       // de frente: as duas voltas espiam acima do cabelo
        else{const sx=ex>0?-6:3;R(sx,-17,3,2,bw);R(sx,-17,1,1,bl);R(sx+(ex>0?2:0),-15,1,1,bk);}   // de lado: o laco fica na parte de tras da cabeca
      }
      R(-3,-16,6,1,hair);if(back||ex>=0)R(-4,-16,1,8,hair);if(back||ex<=0)R(3,-16,1,8,hair);if(back)R(-4,-16,8,9,hair);
      if(S.bow&&back){const bw=S.bow,bk=Sh(bw,-.3),bl=Sh(bw,.2);R(-3,-18,2,1,bw);R(1,-18,2,1,bw);R(-3,-17,2,2,bw);R(1,-17,2,2,bw);R(-3,-18,1,1,bl);R(-1,-17,2,2,bk);}
      break; // de lado, o cabelo cai só atrás e o olho da frente não some no preto
    case 'wild':R(-4,-16,8,1,hair);R(-4,-15,1,8,hair);R(3,-15,1,9,hair);R(-5,-10,1,3,hair);R(4,-9,1,3,hair);R(-5,-14,1,2,hair);if(back)R(-4,-16,8,10,hair);break;
    case 'pig':R(-5,-13,2,5,hair);R(3,-13,2,5,hair);R(-5,-13,2,1,S.hat||'#e8d0e0');R(3,-13,2,1,S.hat||'#e8d0e0');break;
    case 'pony':
      if(back)R(-1,-10,2,6,hair);else if(Math.abs(fx)>.5)R(Math.round(-fx*5)-1,-14,2,5,hair);else R(-4,-13,1,3,hair);break;
  }
  // rosto
  if(!back){
    if(z){
      const ec=ZEYE[kind]||'#f0e060';
      if(hs==='mask'){/* viseira desenhada abaixo */}
      else{const so=ex>0?[-1,1]:(ex<0?[-3,-1]:[-3,1]);R(so[0],-12,2,2,'#1a1410');R(so[1],-12,2,2,'#1a1410');R(eL,-12,1,1,ec);R(eR,-12,1,1,ec);
        if(front&&kind!==4)R(-1,-10,2,1,kind===6?'#400':'#7a1010');}
    }else{
      R(eL,-12,1,1,'#111');R(eR,-12,1,1,'#111');
      if(S.beard){R(-3,-11,6,2,hair);R(-1,-11,2,1,skin);}
    }
  }
  // cabelo / chapéu (camada da frente)
  switch(hs){
    case 'short':
      if(back)R(-3,-15,6,5,hair);else{R(-3,-15,6,2,hair);sbn(1);}break;
    case 'spiky':
      R(-3,-15,6,back?5:2,hair);R(-3,-17,1,2,hair);R(-1,-18,1,3,hair);R(1,-17,1,2,hair);R(2,-16,1,1,hair);
      if(!back)sbn(1);break;
    case 'afro':
      if(back)R(-4,-17,8,8,hair);else{R(-4,-17,8,4,hair);R(-4,-13,1,2,hair);R(3,-13,1,2,hair);}
      R(-3,-18,6,1,hair);break;
    case 'cap':{
      const hat=S.hat||'#8a3a2a';
      R(-3,-16,6,3,hat);R(-3,-17,6,1,Sh(hat,.2));
      if(back)R(-3,-13,6,3,hair);
      else{sbn(1);const bx=Math.round(fx*3),by=Math.round(fy*2)-13;R(bx-2,by,4,1,Sh(hat,-.35));}
      break;}
    case 'long':
      R(-3,-15,6,2,hair);
      if(!back){   // de lado a franja cai so do lado de tras: assim o olho de la nao se funde ao cabelo preto e o rosto mostra os dois olhos
        if(ex===0){R(-3,-13,2,1,hair);R(1,-13,2,1,hair);}else if(ex>0)R(-3,-13,2,1,hair);else R(1,-13,2,1,hair);
      }
      break;
    case 'pony':
      R(-3,-16,6,1,hair);R(-3,-15,6,back?5:2,hair);if(!back)sbn(1);break;
    case 'buns':
      R(-3,-15,6,back?5:2,hair);R(-4,-17,2,2,hair);R(2,-17,2,2,hair);if(!back)sbn(1);break;
    case 'pig':
      R(-3,-15,6,back?5:2,hair);if(!back)sbn(1);break;
    case 'band':
      R(-3,-15,6,back?5:2,hair);break;
    case 'bald':
      if(z&&kind===0)R(-3,-15,6,1,hair);if(z&&kind===0){R(-2,-14,2,1,'#e8e4d8');R(0,-13,3,1,'#e8e4d8');} break;
    case 'hard':
      R(-4,-17,8,3,'#c8a820');R(-3,-18,6,1,'#d8b830');R(-4,-14,8,1,'#8a7018');R(-1,-17,2,3,'#a88a18');R(1,-16,1,2,'#3a2a08');
      if(!back)sbn(1);break;
    case 'helm':
      R(-4,-17,8,4,'#4a5a3a');R(-3,-18,6,1,'#566a44');R(-4,-13,8,1,'#2a3a22');R(-2,-16,2,1,'#2a3a22');R(1,-15,2,1,'#6a7a54');
      if(!back){R(-4,-12,1,3,'#2a3a22');R(3,-12,1,3,'#2a3a22');}break;
    case 'hood':{
      const hc=Sh(shirt,-.1);
      if(back)R(-4,-17,8,8,hc);else{R(-4,-17,8,2,hc);R(-4,-15,2,3,hc);R(-4,-12,1,3,hc);R(2,-15,2,3,hc);R(3,-12,1,3,hc);R(-2,-15,4,2,Sh(skin,-.4));}
      break;}
    case 'mohawk':
      R(-1,-19,2,5,hair);R(-1,-14,2,back?5:1,hair);R(0,-20,1,1,hair);if(!back){R(-3,-15,6,1,Sh(skin,-.25));}break;
    case 'mask':    // capacete de soldador enferrujado: cupula, lente redonda escura com brilho ambar, rebites e protetor de queixo
      R(-4,-17,8,8,back?'#5a3e28':'#6a4a30');R(-3,-18,6,1,back?'#5a3e28':'#7a5638');R(-4,-17,8,1,'#7a5638');
      if(back){R(-4,-12,8,1,'#4a3220');R(-1,-16,2,4,'#7a5638');}
      else{R(-3,-14,6,4,'#1a1614');R(-2,-15,4,1,'#1a1614');R(-2,-13,4,2,'#2a2018');R(-1,-13,2,1,'#e0a030');R(-1,-12,1,1,'#ffd070');
        R(-4,-12,1,1,'#b8b8c0');R(3,-12,1,1,'#b8b8c0');R(-4,-16,1,1,'#b8b8c0');R(3,-16,1,1,'#b8b8c0');R(-3,-9,6,1,'#4a3220');R(-2,-16,1,2,'#8a3a1a');}break;
    case 'hazhood':
      R(-4,-16,8,3,'#c8b830');R(-4,-13,1,5,'#c8b830');R(3,-13,1,5,'#c8b830');R(-3,-17,6,1,'#c8b830');
      if(!back){R(-3,-12,2,2,'#1a1410');R(1,-12,2,2,'#1a1410');R(-2,-12,1,1,'#b0ff70');R(1,-12,1,1,'#b0ff70');R(-2,-10,4,2,'#2a2a2a');R(2,-10,2,2,'#555');R(-1,-10,1,1,'#7a7a7a');R(0,-14,1,1,'#b0ff70');R(-2,-13,1,1,'#7aff50');}
      else R(-4,-16,8,7,'#c8b830');break;
    case 'wild':
      R(-4,-16,8,3,hair);R(-5,-15,1,1,hair);R(4,-14,1,1,hair);if(back)R(-4,-16,8,10,hair);break;
    case 'beanie':{const hat=S.hat||'#a8402a';
      if(back)R(-3,-16,6,6,hat);else{R(-3,-16,6,3,hat);R(-3,-13,6,1,Sh(hat,-.3));sbn(1);}
      R(-1,-18,2,2,Sh(hat,.4));
      if(S.goggles&&!back){R(-3,-12,6,2,'#2a2a2e');R(-3,-12,6,1,'#e0702a');R(-2,-11,2,1,'#9ad8f0');R(1,-11,2,1,'#9ad8f0');}
      break;}
    case 'ushanka':{const hat=S.hat||'#6a5a4a';
      R(-4,-17,8,3,hat);R(-3,-18,6,1,Sh(hat,.2));R(-4,-14,1,4,hat);R(3,-14,1,4,hat);R(-4,-14,8,1,'#d8d0c0');
      if(back)R(-4,-17,8,7,hat);break;}
    case 'hoodfur':{const hc=Sh(shirt,-.1);
      if(back)R(-4,-17,8,8,hc);else{R(-4,-17,8,2,hc);R(-4,-15,2,3,hc);R(-4,-12,1,3,hc);R(2,-15,2,3,hc);R(3,-12,1,3,hc);R(-2,-15,4,2,Sh(skin,-.4));}
      R(-4,-16,8,1,'#e8e4d8');if(!back){R(-4,-15,1,6,'#e8e4d8');R(3,-15,1,6,'#e8e4d8');R(-3,-10,6,1,'#e8e4d8');}
      break;}
    case 'turban':{const hat=S.hat||'#e8e0c8';
      R(-4,-17,8,4,hat);R(-4,-14,8,1,Sh(hat,-.25));R(-3,-16,6,1,Sh(hat,.25));R(-4,-15,8,1,Sh(hat,-.12));R(2,-18,2,2,hat);
      if(back)R(-4,-17,8,8,hat);else if(S.veil)R(-3,-11,6,2,hat);
      break;}
    case 'strawhat':{const hat=S.hat||'#d8c070';
      R(-6,-15,12,2,hat);R(-3,-18,6,3,Sh(hat,.1));R(-3,-16,6,1,S.band||'#a03a2a');R(-6,-14,12,1,Sh(hat,-.3));break;}
    case 'ranger':{const hat=S.hat||'#5a6a3a';
      R(-5,-15,10,2,hat);R(-3,-18,6,3,hat);R(-3,-16,6,1,'#c8a840');R(-5,-14,10,1,Sh(hat,-.3));break;}
    case 'bucket':{const hat=S.hat||'#8a8a5a';
      R(-4,-17,8,3,hat);R(-5,-14,10,2,hat);R(-3,-18,6,1,Sh(hat,.2));R(-5,-13,10,1,Sh(hat,-.3));break;}
    case 'minehat':
      R(-4,-17,8,3,'#d8a820');R(-3,-18,6,1,'#e8b830');R(-4,-14,8,1,'#8a6a10');if(!back)R(0,-17,2,2,'#fff6a0');break;
    case 'wraphead':
      R(-3,-16,6,3,'#d8cfae');R(-3,-13,6,1,'#b8ae8c');R(-3,-15,6,1,'#b8ae8c');if(back)R(-3,-16,6,6,'#d8cfae');
      if(!back){R(-3,-11,6,1,'#d8cfae');R(2,-12,2,3,'#d8cfae');}break;
  }
  if(S.band&&hs!=='cap')R(-3,-14,6,1,S.band);
  if(S.band&&hs==='band')R(3,-14,2,2,S.band);
  if(o.beanie&&!z){ // gorro de lã com barra e pompom, sem "pontas" nos cantos (davam cara de bravo); cabelo comprido ainda aparece embaixo
    const hc=o.beanie;
    if(back){R(-4,-18,8,7,hc);R(-4,-11,8,1,'#e8e4d8');}
    else{R(-4,-18,8,3,hc);R(-4,-15,8,1,'#e8e4d8');}
    R(-3,-19,6,1,Sh(hc,.2));R(-1,-21,2,2,'#f4f4f4');
  }
  // detalhes por tipo de zumbi
  if(z){
    if(kind===0||kind===1||kind===5){
      const w=(kind===5?3:zv)|0;
      R(-3+(w*2)%5,-8+(w%3)*2,2,2,'#5a1212');                     // ferida
      if(kind!==1)R(-4+(w%2)*7,-3,1,2,skin);                      // rasgo na roupa
      if(front)R(-2+(w%3),-9,1,2,'#7a1010');                      // sangue no queixo
    }
    if(S.patch&&kind!==9){R(-3+(zv*2)%4,-8+(zv%3)*2,2,1,S.patch);R(1,-4,2,1,S.patch);if(!back)R(-3,-13,1,1,S.patch);}   // musgo, gelo ou areia
    if(kind===3){R(-4,-1,8,1,'#2a1010');R(-4,-6,1,3,Sh(skin,-.2));}
    if(kind===6&&front){R(-1,-10,2,2,'#400');R(-1,-10,2,1,'#fff');}
    if(kind===8&&!back){R(-3,-13,1,3,'#601010');R(2,-12,1,2,'#601010');}   // pintura de guerra
    if(kind===9){R(-7,-6,2,3,'#f4f8fb');R(5,-7,2,3,'#f4f8fb');R(-3,-13,6,1,'#c8dcec');R(-5,-13,10,1,'#c8dcec');}
  }
}
/* armas nas maos: desenhos prontos em 8 direcoes no arquivo 87 (nada gira nem amplia em fracao). Aqui fica so quem e arma de fogo (espelha pela mira)
   e o sprite que a katana usa; as pecas de construcao sao carregadas em pe. */
const HELD={
  pistol:{gun:1},smg:{gun:1},shotgun:{gun:1},rifle:{gun:1},bow:{},bat:{},axe:{},pickaxe:{},hoe:{},fence:{},gate:{},wall:{},door:{},floor:{},roof:{},mattress:{},log:{},katana:{ic:'katana_h'},spear:{},fishingrod:{}
};
/* arma branca (machado, picareta, taco, espada, lanca): olhando para a esquerda o desenho e o balanco sao o ESPELHO do golpe para a direita (antes, para a esquerda a arma ia de baixo para cima e a cabeca ficava de ponta-cabeca) */
function meleeLeft(wpn,face){const H=HELD[wpn];return !!H&&!H.gun&&wpn!=='bow'&&Math.cos(face)<0;}
function swingAngle(o,face){
  if(!(o.swing>0))return face;
  const d=(o.swing/.18-.5)*2.2;
  return meleeLeft(o.wpn,face)?face-d:face+d;
}
/* peca de construcao: carregada em pe na frente das maos, sem girar; de costas ela vai atras do corpo */
function drawCarga(wpn,hx,hy,a){
  const cv=pxCanvasLit(WEAPON_ICON[wpn]||wpn);if(!cv)return;
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(cv,Math.round(hx+Math.cos(a)*4-cv.width/2),Math.round(hy+Math.sin(a)*3-cv.height/2));ctx.restore();
}
function drawHeld(wpn,hx,hy,a,left){
  const H=HELD[wpn];if(!H||!window.ARMAS)return false;
  if(ARMAS.carga(wpn)){if(Math.sin(a)>-.7)drawCarga(wpn,hx,hy,a);return true;}   // de costas, a peca ja foi desenhada atras do corpo
  return ARMAS.desenha(wpn,hx,hy,a,H.gun?Math.cos(a)<0:!!left);
}
function punchHand(h,sw){if(sw>0&&!h._pon)h._ph=(h._ph|0)^1;h._pon=sw>0;return h._ph|0;} // alterna soco direito/esquerdo a cada golpe
const TWO_HAND={pistol:1,rifle:1,shotgun:1,smg:1,bow:1,bat:1,axe:1,pickaxe:1,katana:1,spear:1,fishingrod:1,hoe:1,fence:1,gate:1,wall:1,door:1,floor:1,roof:1,mattress:1,log:1,kit:1}; // armas de duas mãos
/* Direcao so do DESENHO do corpo (jogador e aliados): gira aos poucos pelo caminho mais curto (passa pelas poses de frente/costas/lado em vez de saltar de uma vez).
   e.face continua valendo na hora para mira, golpe e tiro; mao e arma tambem usam a direcao real. Guarda o estado em e._vf (campos com _ nao vao para o save). */
const TURN_K=18;
function lookFace(e){
  const t=e.face||0,now=performance.now();
  if(typeof e._vf!=='number'||!isFinite(e._vf)||now-(e._vt||0)>400){e._vf=t;e._vt=now;return t;}   // primeira vez ou volta de uma pausa: sem animar
  const dt=Math.min(.05,Math.max(0,now-e._vt)/1000);e._vt=now;
  let d=t-e._vf;d=Math.atan2(Math.sin(d),Math.cos(d));
  if(Math.abs(d)<.04)e._vf=t;else e._vf+=d*(1-Math.exp(-dt*TURN_K));
  return e._vf;
}
window.lookFace=lookFace;
function human(x,y,face,o){
  humanDraw(x,y,face,o);
  let d=lakeDepth(x,y);
  if(d>=1)d+=waterDeep(x,y)*.25;   // alem da margem a agua continua subindo: no fundo so sobra a cabeca
  if(d>=.04){if(o.crawler||(o.gz&&o.gz.nl))d*=.4;const k=o.s||1;waterSurface(x,y+(3-3*d)*k,d,k);}
}
/* ============ ZUMBIS ============
   Mesma regra do personagem (grade, luz e contorno), nos 16 rumos prontos. Cada pose e montada uma vez e guardada pelo estado dela;
   o que anima (passada, serra, rastejo) anda em poucos quadros fixos. */
const ZDIR=16;
function zombieDir(face){return ((Math.round((face||0)/(Math.PI*2)*ZDIR)%ZDIR)+ZDIR)%ZDIR*(Math.PI*2/ZDIR);}
function zombieParts(F,o,face){
  const R=F.r,fx=Math.cos(face),fy=Math.sin(face);
  if(o.gz&&o.gz.nl){goreLegless(F,o,face);return;}   // sem pernas, se arrastando (arquivo 40)
  if(o.crawler){
    const gone=o.gz?o.gz.mut|0:0,bx=fx>=-.01?-1:1,ca=o.ca;   // folga: reto para cima ou para baixo o rastro fica do mesmo lado de sempre
    R(bx*9,-2,3,3,'#5a1212');R(bx*11,-1,4,1,'#8a2a2a');R(bx*13,0,3,1,'#6a1a1a');           // tronco cortado e rastro
    R(-7,-3,14,5,o.shirt);R(-7,-3,14,1,Sh(o.shirt,-.25));R(-3,-2,2,2,'#5a1212');R(2,0,1,2,o.skin);R(-1,-3,1,4,'#d8d0b8');
    R(-2,-5,5,4,o.skin);R(-2,-5,5,1,o.hair);R(-2,-4,1,1,'#1a1410');R(1,-4,1,1,'#1a1410');R(-1,-2,2,1,'#7a1010');
    if(window.goreWounds)goreWounds(R,o,face);
    F.ehBraco=true;
    if(gone!==1){R(-9+ca*2,-2,3,3,o.skin);R(-10+ca*2,-1,1,1,'#d8d0b8');}else{R(-8,-2,1,3,'#b01e1e');R(-9,-1,1,1,'#e4dcc4');}   // braço arrancado: fica o toco
    if(gone!==2){R(6-ca*2,-2,3,3,o.skin);R(9-ca*2,-1,1,1,'#d8d0b8');}else{R(7,-2,1,3,'#b01e1e');R(8,-1,1,1,'#e4dcc4');}
    F.ehBraco=false;return;
  }
  humanBody(R,o,face);
  const hx=Math.round(fx*6),hy=Math.round(fy*4)-5;
  const zs=zstyle(o.kind|0,o.zv|0),zsl=(zs.os==='bare'||zs.os==='tank'||zs.os==='dress'||zs.os==='gown')?o.skin:(zs.os==='fur'?'#f4f8fb':o.shirt);
  const sv=Math.abs(fx)>.6,l2=(o.lunge?3:0);
  const sLx=sv?(fx>0?3:-3):-4,sRx=sv?(fx>0?3:-3):4;
  const aLx=sLx+Math.round(fx*(6+l2))+(sv?0:-1),aLy=-6+Math.round(fy*(3+l2))+(sv?-2:0);
  const aRx=sRx+Math.round(fx*(6+l2))+(sv?0:1),aRy=-6+Math.round(fy*(3+l2))+(sv?2:0);
  const gone=window.goreArmLost?goreArmLost(o.gz,fx,fy):0;   // 1 ou 2: qual dos dois braços do desenho foi arrancado (arquivo 40)
  if(window.goreWounds&&!o.yeti)goreWounds(R,o,face);       // ferimentos no corpo, embaixo dos braços
  if(gone===1)goreStump(R,sLx,fx,sv,false,zsl);else F.braco(sLx,-8,aLx,aLy,zsl,o.skin);
  if(gone===2)goreStump(R,sRx,fx,sv,true,zsl);else F.braco(sRx,-8,aRx,aRy,zsl,o.skin);
  F.ehBraco=true;
  if(gone!==1){R(aLx-1,aLy-1,3,3,o.skin);R(aLx,aLy,1,1,Sh(o.skin,-.3));}
  if(gone!==2){R(aRx-1,aRy-1,3,3,o.skin);R(aRx,aRy,1,1,Sh(o.skin,-.3));}
  F.ehBraco=false;
  if(o.spitter)R(hx+fx*2,hy+fy*2-1,3,2,'#40ff40');
  if(o.wind)R(hx+fx*2-2,hy+fy*2-3,6,5,'#b0ff80'); // pré-aviso do cuspe
  if(o.screamer){R(hx+fx*2,hy+fy*2-2,3,3,'#600');R(hx+fx*2,hy+fy*2-1,2,1,'#fff');}
    if(o.brute){ // motosserra: cabo, motor laranja, lâmina com corrente girando
      const hz=Math.abs(fx)>=Math.abs(fy)-1e-9,sg=(hz?fx:fy)>=0?1:-1,vib=o.vib;
      const Q=(u,v,w,h,c)=>{ // u = ao longo da direção, v = de lado (h = espessura)
        if(hz)R(hx+(sg>0?u:-u-w),hy+v+vib-3,w,h,c);else R(hx+v,hy+(sg>0?u:-u-w)-3+vib,h,w,c);};
      const ph=o.elo;
      Q(-1,-1,5,4,'#1a1a1e');
      Q(2,-4,9,8,'#e07a20');Q(2,-4,9,2,'#f4a040');Q(2,2,9,2,'#a84a10');
      Q(4,-6,5,2,'#1a1a1e');Q(4,-5,1,2,'#1a1a1e');Q(8,-5,1,2,'#1a1a1e');
      Q(6,-3,3,3,'#f0e0c0');Q(7,-2,1,1,'#222');
      Q(11,-2,3,4,'#7a7e86');
      Q(14,-2,9,4,'#2a2a30');Q(14,-1,9,2,'#b8bcc4');
      for(let u=14+ph;u<23;u+=3){Q(u,-3,1,1,'#d8d8d8');Q(u,2,1,1,'#d8d8d8');}
      Q(23,-1,2,2,'#2a2a30');
    }
    if(o.yeti){R(-6,-10,12,3,'#f4f8fb');R(-5,-15,10,3,'#f4f8fb');R(-4,-3,8,3,'#e6edf3');R(-2,-12,1,1,'#ff3030');R(1,-12,1,1,'#ff3030');R(-2,-10,1,2,'#fff');R(1,-10,1,2,'#fff');R(hx-3,hy+1,2,3,'#f4f8fb');R(hx+2,hy+1,2,3,'#f4f8fb');if(window.goreWounds)goreWounds(R,o,face);}   // no Yeti os ferimentos vão por cima do pelo
  if(o.boss){R(hx-3,hy-3,7,2,'#ffe040');R(hx-3,hy-5,2,2,'#ffe040');R(hx+2,hy-5,2,2,'#ffe040');R(hx,hy-6,2,3,'#ffe040');}
}
function drawZombie(o,face){
  const z=o.gz,f=zombieDir(face),s=o.s||1,legless=!!(z&&z.nl),p=Object.assign({},o);
  let ciclo=0;
  if(legless){ciclo=o.moving?((Math.round(o.anim*.6/(Math.PI*2)*16)%16)+16)%16:0;p.anim=ciclo*Math.PI*2/16/.6;}
  else if(o.crawler){ciclo=Math.round(Math.sin(o.anim*.5)*2);p.ca=ciclo/2;}
  else{const st=o.moving?Math.sin(o.anim):0;ciclo=st>.3?1:(st<-.3?-1:0);p.anim=ciclo*Math.PI/2;}
  const serra=!!o.brute&&!legless&&!o.crawler;
  if(serra){p.vib=Math.sin(T*70)>0?1:0;p.elo=Math.floor(T*14)%3;}
  const chave=[selectedMap,o.kind|0,o.zv|0,o.skin,o.shirt,o.hair,s,f.toFixed(3),o.moving?1:0,ciclo,o.crawler?1:0,o.lunge?1:0,o.spitter?1:0,o.wind?1:0,o.screamer?1:0,
    serra?p.vib+''+p.elo:'',o.boss?1:0,o.yeti?1:0,window.goreFigKey?goreFigKey(z):''].join('|');
  const q=PERSONAGEM.zumbi(chave,()=>{const F=PERSONAGEM.figura(s);zombieParts(F,p,f);return F.gerar();});
  ctx.imageSmoothingEnabled=false;ctx.drawImage(q.cv,q.x0,q.y0);
}
/* onde brilham os olhos a noite (em px do mundo, a partir dos pes): os mesmos pixels do desenho. null = de costas */
window.zumbiOlhos=function(z){
  const f=zombieDir(z.face),fx=Math.cos(f),s=zombieScale(z);
  if(Math.sin(f)<-.5)return null;
  const ex=fx>.45?1:(fx<-.45?-1:0),eL=ex>0?0:(ex<0?-3:-2),eR=ex>0?2:(ex<0?-1:1);
  const low=window.goreEyeShift&&goreEyeShift(z,f);
  const rs=v=>v<0?-Math.round(-v):Math.round(v);
  const meio=v=>{const a=rs(v*s);return a+Math.max(1,rs((v+1)*s)-a)/2;};
  return [eL,eR].map(x=>[meio(x+(low?low[0]:0)),meio(-12+(low?low[1]:0))]);
};
function humanDraw(x,y,face,o){
  if(o.pose){o.wpn=null;o.hold=null;o.kit=null;}   // brincando ou usando um aparelho: maos livres (arquivo 72)
  const fx=Math.cos(face),fy=Math.sin(face);
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  let depth=lakeDepth(x,y);if(depth<.04)depth=0;else if(depth>=1)depth+=waterDeep(x,y)*.25;   // fundo: sobe mais um pouco (mesma conta de human)
  const legless=!!(o.gz&&o.gz.nl);                             // zumbi sem pernas, se arrastando (arquivo 40)
  if(depth&&(o.crawler||legless))depth*=.4;                    // quem rasteja fica mais por cima
  const scaleM=o.s||1;let offsetY=0;
  if(depth){offsetY=depth*9+Math.sin(T*5+x*.07)*.6*depth;if(!o.zombie)offsetY=Math.round(offsetY);}   // afunda até só a cabeça ficar para fora e balança na água
  if(o.zombie){   // zumbi: a figura ja vem no tamanho certo, entao nada de ctx.scale (ZUMBIS, abaixo)
    ctx.translate(0,Math.round(offsetY*scaleM));
    if(depth){ctx.beginPath();ctx.rect(-40*scaleM,-80*scaleM,80*scaleM,(83-depth*12)*scaleM);ctx.clip();}
    if(legless||o.crawler)shadow(0,2*scaleM,8*scaleM,(legless?3.2:3)*scaleM);else shadowBody(0,0,17*scaleM,4.2*scaleM);
    drawZombie(o,face);ctx.restore();return;
  }
  ctx.translate(0,offsetY);
  if(o.sit)ctx.translate(0,3);   // sentado: o quadril desce para o tronco
  if(depth){ctx.beginPath();ctx.rect(-40,-80,80,80+(3-depth*12)-0);ctx.clip();}   // corta tudo abaixo da linha d'água (pescoço quando fundo)
  shadowBody(0,0,17,4.2);
  const bface=o.vface!==undefined?o.vface:face,bfx=Math.cos(bface);   // corpo na direcao suavizada; mao e arma seguem a direcao real
  if(!o.sit&&!(WEAPONS[o.wpn]&&WEAPONS[o.wpn].rod)){     // vara na mao: sem balanco, a linha da pesca sai da ponta exata
    if(o.moving)o.ub=Math.abs(Math.sin(o.anim))<.45?-1:0;           // andando: o corpo sobe 1 px quando as pernas se cruzam
    else if(!(o.swing>0))o.ub=Math.sin(T*2.4+x*.05)>.55?1:0;        // parado: respira (afunda 1 px por um instante)
  }
  if(o.petT>0)o.ub=2;   // fazendo carinho: se abaixa
  if(!o.hold&&!(o.petT>0)&&fy<=-.7&&window.ARMAS&&ARMAS.carga(o.wpn))drawCarga(o.wpn,Math.round(fx*6),Math.round(fy*4)-5,face);
  /* corpo e bracos viram uma figura so, que ganha luz e contorno antes de ir para a tela (PERSONAGEM, acima) */
  const fig=PERSONAGEM.figura(),Q=fig.r;
  humanBody(Q,o,bface);
  let hx=Math.round(fx*6),hy=Math.round(fy*4)-5;
  let apoio=null;   // mao de apoio numa arma (desenhada de novo por cima do cabo)
  {
    const pet=!!(o.petT>0);let faisca=null;   // carinho: sem arma na mao, braco estendido para o bicho e a mao vai e volta
    {
      const sl=(o.os==='tank'||o.os==='bare')?o.skin:o.shirt,sgn=bfx>=-.15?1:-1,sv=Math.abs(bfx)>.6;
      const gk=o.glove||o.skin;                                         // luvas: a mão usa a cor da luva
      const two=TWO_HAND[o.wpn]&&!o.hold&&!pet,ph=o.moving?Math.sin(o.anim):0,am=o.sprint?2.4:1.5;   // ph: fase da passada (o braco solto balanca ao contrario)
      const shR=sv?(fx>0?3:-3):4,shL=sv?shR:-4,sY=-8;                 // centros dos ombros
      const mS=sgn>0?shR:shL,oS=sgn>0?shL:shR;                        // ombro do braço principal / do outro
      fig.ehBraco=true;   // daqui em diante so bracos e maos
      if(o.pose&&!pet){
        /* poses do arquivo 72: rest = maos nas coxas; type = maos no teclado ou nos controles; grip = segurando a barra; up = bracos para cima (corda do balanco, descida) */
        const ty=Math.floor(T*9)%2,wob=o.pose==='type'?1:0;
        const tgt=(sx,i)=>{
          if(o.pose==='rest')return [sx+(sv?sgn*2:0),-2];
          if(o.pose==='type')return [sx+Math.round(fx*2)+(sv?sgn*2:0),-6+Math.round(fy*2)+(i===ty?wob:0)];
          if(o.pose==='grip')return [sx+Math.round(fx*3)+(sv?sgn*3:0),-7+Math.round(fy*2)];
          return [sx+(sv?sgn*2:0),-14];
        };
        const a=tgt(oS,0),c=tgt(mS,1);
        fig.braco(oS,sY,a[0],a[1],sl,gk,o.slv);Q(a[0]-1,a[1]-1,2,2,gk);
        fig.braco(mS,sY,c[0],c[1],sl,gk,o.slv);hx=c[0];hy=c[1];
      } else if(two){
        // duas mãos no cabo: a de trás no encaixe da arma, a da frente alguns pixels adiante, as duas seguem o balanço do golpe
        const sa=swingAngle(o,face);
        let ox,oy;
        if(window.ARMAS&&ARMAS.tem(o.wpn)){const m=ARMAS.maos(o.wpn,sa,meleeLeft(o.wpn,face));hx=m.hx;hy=m.hy;ox=m.ox;oy=m.oy;apoio=[ox,oy];}   // maos sobre o desenho da arma
        else{
          const cx=Math.cos(sa),cy=Math.sin(sa);
          hx=Math.round(cx*5);hy=-6+Math.round(cy*3);
          ox=hx+Math.round(cx*4);oy=Math.max(-11,hy+Math.round(cy*3));
        }
        fig.braco(oS,sY,ox,oy,sl,gk,o.slv);fig.braco(mS,sY,hx,hy,sl,gk,o.slv);
        Q(ox-1,oy-1,2,2,gk);
      } else {
        // uma mão só (punhos, pistola, item): braço principal em direção à mira, o outro solto ao lado, balançando ao andar
        hx=Math.round(fx*(o.female?4:5))+(sv?mS:mS+sgn);hy=-6+Math.round(fy*(o.female?2:3));
        if(pet){const ps=Math.sin(o.petT*16);hx+=Math.round(fx*2+(sv?0:ps*2));hy+=2+(sv?Math.round(ps):0);}
        if(o.swing>0&&o.wpn==='fists'&&!o.hold){
          // soco: recua o punho, estica o braço na direção do alvo e volta; a cada golpe troca de mão, a outra fica em guarda
          const p=1-o.swing/.18,ext=p<.3?-.45*(p/.3):Math.sin((p-.3)/.7*Math.PI);
          const pS=o.ph?oS:mS,gS=o.ph?mS:oS;
          const px=Math.round(pS+fx*(5+ext*4))+(sv?0:(o.ph?-sgn:sgn)),py=-6+Math.round(fy*(3+ext*3));
          const gx=gS+Math.round(fx*3),gy=-6+Math.round(fy*2);
          fig.braco(gS,sY,gx,gy,sl,gk,o.slv);Q(gx-1,gy-1,2,2,gk);
          fig.braco(pS,sY,px,py,sl,gk,o.slv);
          hx=px;hy=py;
          if(ext>.85){Q(hx-2,hy-2,4,4,o.skin);Q(hx-1,hy-1,2,2,Sh(o.skin,-.15)); // impacto
            const ix=Math.round(hx+fx*4),iy=Math.round(hy+fy*3);faisca=[ix,iy];}
        }else{
        let sx2=oS,sy2=-3;
        if(o.moving){if(sv){sx2=oS+sgn*Math.round(-ph*am);sy2=-3-(ph<-.3?1:0);}else sy2=-3+Math.round(ph*am);}   // de lado balanca para frente e para tras; de frente e de costas sobe e desce
        fig.braco(oS,sY,sx2,sy2,sl,gk,o.slv);Q(sx2-1,sy2-1,2,2,gk);
        if(o.moving&&!o.hold&&o.wpn==='fists'){if(sv)hx+=sgn*Math.round(ph*(o.sprint?1.6:1));else hy+=Math.round(-ph*(o.sprint?1.6:1));}   // sem arma: o braco da guarda tambem balanca (ao contrario do solto)
        fig.braco(mS,sY,hx,hy,sl,gk,o.slv);
        }
      }
    }
    fig.ehBraco=true;Q(hx-1,hy-1,2,2,o.glove||o.skin);
    fig.cola(ctx);
    if(o.ub)ctx.translate(0,o.ub);   // arma, item e clarao acompanham o balanco do tronco
    if(faisca){const[ix,iy]=faisca;R(ix-3,iy-1,1,1,'#fff');R(ix+2,iy-2,1,1,'#fff');R(ix,iy-3,1,1,'#ffe27a');R(ix+1,iy+2,1,1,'#ffe27a');}
    const a0=swingAngle(o,face),arma=!!(window.ARMAS&&ARMAS.tem(o.wpn));
    const a=arma?ARMAS.ang(a0):a0;   // arma pronta: a direcao e a do desenho (8)
    const wx=Math.cos(a),wy=Math.sin(a);
    if(!pet&&drawHeld(o.wpn,hx,hy,a0,meleeLeft(o.wpn,face))&&arma){   // os dedos ficam por cima do cabo; na arma de fogo a mao de apoio segura por baixo
      R(hx-1,hy-1,2,2,o.glove||o.skin);if(apoio&&!HELD[o.wpn].gun)R(apoio[0]-1,apoio[1]-1,2,2,o.glove||o.skin);
    }
    if(!pet&&o.kit&&wy>-.7){const kc=pxCanvasLit(o.kit);if(kc){ctx.imageSmoothingEnabled=false;ctx.drawImage(kc,Math.round(hx+wx*5-kc.width/2),Math.round(hy+wy*3-kc.height/2-1));}}   // kit de construção carregado com as duas mãos (de costas, o corpo esconde)
    if(!pet&&o.hold&&ITEMS[o.hold]){const hc=pxCanvas(ITEMS[o.hold].e);if(hc){ctx.imageSmoothingEnabled=false;ctx.drawImage(hc,Math.round(hx+wx*5-hc.width/2),Math.round(hy+wy*4-hc.height/2));}}
    if(!pet&&o.flash>0&&HELD[o.wpn]&&HELD[o.wpn].gun&&arma){const b=ARMAS.ponta(o.wpn,hx,hy,a0,Math.cos(a0)<0);R(Math.round(b[0]+wx*3)-2,Math.round(b[1]+wy*3)-2,5,4,'#ffe27a');}   // clarao na boca do cano
    if(o.wpn==='bow'&&o.swing>0){ const bx=hx+wx*4, by=hy+wy*4; R(bx+wx*6,by+wy*6-1,8,1,'#c0c0c8'); R(bx+wx*14,by+wy*14-1,2,2,'#a0a0a8'); }
  }
  ctx.restore();
}
/* ============ PEDRAS ============
   Cada pedra e um sprite guardado (um por mapa, tamanho, tipo e variacao): bloco facetado e sombreado, com contorno.
   Tipos (sorteados pela posicao, sem mexer no gerador do mundo): 0 bloco, 1 laje, 2 grupo, 3 pico, 4 especial do mapa
   (musgo na floresta, gelo na neve, arenito no deserto, concreto com vergalhao na cidade), 5 pedrinhas. */
const RSP={};
const ROCK_PAL={forest:['#3a3a42','#5e5e68','#8a8a94','#b4b4be'],snow:['#566478','#7e90a6','#a8b8ca','#d4e0ec'],desert:['#8a6842','#b08c5c','#d2b07c','#ecd2a4'],city:['#4a5058','#6a7078','#8e949a','#b4babe']};
function rockKind(r){
  if(r._a!==undefined)return r._a;
  const h=posHash(r.x,r.y,31);
  return r._a=h<.30?0:h<.48?1:h<.66?2:h<.74?3:h<.90?4:5;
}
function rockSprite(k,a,v,dm){
  dm=dm|0;const map=selectedMap,key=map+'|'+k+'|'+a+'|'+v+'|'+dm;
  if(RSP[key])return RSP[key];
  const W=56,HH=44,ox=28,oy=38;
  const cv=document.createElement('canvas');cv.width=W;cv.height=HH;
  const c=cv.getContext('2d'),r=mkRng((k*11+a*17+v*5+map.length*3+2)/97),dr=mkRng((k*5+a*3+v*13+dm*29+map.length+7)/131);
  const pal=ROCK_PAL[map]||ROCK_PAL.forest,snowMap=map==='snow';
  const SZ=[1,1.12,1.22,.78,1.35][k]||1;
  let top=0,half=0;
  const dot=(x,y,col)=>{x=Math.round(x);y=Math.round(y);c.fillStyle=col;c.fillRect(ox+x,oy+y,1,1);if(-y>top)top=-y;if(Math.abs(x)>half)half=Math.abs(x);};
  const inPoly=(V,x,y)=>{let ins=false;for(let i=0,j=V.length-1;i<V.length;j=i++){const a=V[i],b=V[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])ins=!ins;}return ins;};
  const hsh=(x,y)=>{let h=(x*374761393+y*668265263+(k+a*7+v*13)*1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
  // pinta um polígono como pedra: 4 tons pela luz vinda de cima à esquerda, contorno escuro, rachaduras e detalhes do mapa
  const paint=(V,P,opt)=>{
    opt=opt||{};
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of V){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);}
    const cx=(x0+x1)/2,cy=(y0+y1)/2,rx=Math.max(2,(x1-x0)/2),ry=Math.max(2,(y1-y0)/2);
    const X0=Math.floor(x0)-1,X1=Math.ceil(x1)+1,Y0=Math.floor(y0)-1,Y1=Math.ceil(y1)+1,w=X1-X0+1,h=Y1-Y0+1,m=new Uint8Array(w*h);
    for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++)if(inPoly(V,x+.5,y+.5))m[(y-Y0)*w+(x-X0)]=1;
    const at=(x,y)=>x<X0||x>X1||y<Y0||y>Y1?0:m[(y-Y0)*w+(x-X0)];
    // sombra de contato
    for(let x=X0;x<=X1+1;x++)if(at(x,Y1-1)||at(x,Y1-2)){dot(x+1,y1>0?Math.round(y1):0,'rgba(0,0,0,.28)');}
    for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){
      if(!at(x,y))continue;
      const nx=(x-cx)/rx,ny=(y-cy)/ry;
      if(dm>=2&&((nx>.5-.12*dm&&ny<-.15)||(dm>=4&&nx<-.45&&ny<-.3)))continue;   // lascas que ja sairam
      let d=-nx*.55-ny*.85+(hsh(x,y)-.5)*.34;
      if(opt.strata&&((y-Y0)%4===0))d-=.5;                       // camadas de arenito/laje
      let col=d>.5?P[3]:d>.05?P[2]:d>-.45?P[1]:P[0];
      if(opt.glint&&d>.62&&hsh(x+3,y)<.5)col='#f4fbff';          // gelo brilhando
      dot(x,y,col);
    }
    // rachaduras
    for(let i=0,n=opt.cracks===undefined?(rx>6?2:1):opt.cracks;i<n;i++){
      let x=Math.round(cx+(r()-.5)*rx*.8),y=Math.round(y0+ry*.4+r()*ry*.3);
      for(let s2=0,L=Math.round(ry*(.6+r()*.5));s2<L;s2++){if(at(x,y)&&at(x-1,y)&&at(x+1,y)&&at(x,y+1))dot(x,y,P[0]);y++;if(r()<.4)x+=r()<.5?-1:1;}
    }
    if(dm>0&&!opt.noDmg){   // rachaduras de quem ja apanhou: mais compridas e escuras a cada golpe
      for(let i=0,n=dm+1;i<n;i++){
        let x=Math.round(cx+(dr()-.5)*rx*1.3),y=Math.round(y0+dr()*ry*.5);
        for(let s2=0,L=Math.round(ry*(.7+dr()*.9));s2<L;s2++){if(at(x,y)&&at(x,y+1))dot(x,y,'rgba(12,12,20,.8)');y++;if(dr()<.5)x+=dr()<.5?-1:1;}
      }
    }
    if(opt.moss){for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++)if(at(x,y)&&at(x,y-1)&&y<cy-ry*.1&&hsh(x*3,y*5)<.38+(cy-y)/ry*.18)dot(x,y,hsh(x,y*7)<.5?'#4f7a3c':'#6a9a4a');}
    if(snowMap||opt.snow){   // neve por cima (o mapa da neve e sempre nevado)
      for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){if(!at(x,y))continue;const ny=(y-cy)/ry,nx=(x-cx)/rx;
        if(ny<-.18+hsh(x,y)*.18&&!(at(x-1,y-1)===0&&at(x,y-1)===0&&false))dot(x,y,ny<-.5||nx<-.1?'#ffffff':'#e4eef6');}
    }
  };
  const blob=(cx,by,rx,ry,n)=>{   // contorno irregular, base mais achatada
    const V=[],j=r()*6.283;n=n||8;
    for(let i=0;i<n;i++){const an=j+i/n*6.283,sn=Math.sin(an),cs=Math.cos(an),rr=.8+.32*r();let Y=sn*ry*rr;if(sn>0)Y*=.55;V.push([cx+cs*rx*rr,by-ry*.55+Y]);}
    return V;
  };
  const stone=(cx,by,rx,ry,opt)=>paint(blob(cx,by,rx,ry,opt&&opt.n),pal,opt);
  const drift=(cx,rx)=>{if(snowMap)for(let x=-rx;x<=rx;x++)if(hsh(x,cx+9)<.7)dot(cx+x,0,'#e4eef6');};
  switch(a){
    case 0:stone(0,1,9*SZ,8*SZ);if(v&1)stone(11*SZ,2,4,3.5);if(v&2)stone(-11*SZ,2,3.5,3);drift(0,10*SZ);break;
    case 1:stone(0,1,12*SZ,5.6*SZ,{strata:map==='desert'||v&1,cracks:1});if(v&2)stone(8*SZ,-3,5,3.6);drift(0,12*SZ);break;
    case 2:stone(3,-1,7*SZ,7.5*SZ);stone(-8*SZ,2,5*SZ,5*SZ);stone(8*SZ,3,5*SZ,4.5*SZ);if(v&1)stone(0,3,3.5,3);drift(0,11*SZ);break;
    case 3:{const H=21*SZ,V=[[-6,0],[-6,-7],[-3,-H*.75],[0.5+(v&1),-H],[3,-H*.72],[6.5,-6],[7,0]].map(q=>[q[0]*(.9+.2*r()),q[1]]);paint(V,pal,{cracks:2});drift(0,8);break;}
    case 4:
      if(map==='forest'){stone(0,1,10*SZ,9*SZ,{moss:true});for(let i=0;i<7;i++){const gx=-11+Math.round(r()*22);dot(gx,0,'#3f7a34');dot(gx,-1,'#5aa04a');if(r()<.5)dot(gx+1,-1,'#3f7a34');}}
      else if(map==='snow'){stone(0,1,10*SZ,8.5*SZ,{glint:true,cracks:1});for(let i=0;i<3;i++){const gx=-6+i*6;dot(gx,0,'#cfe8f8');dot(gx,1,'#cfe8f8');}}   // bloco de gelo
      else if(map==='desert'){const V=[[-9,0],[-10,-8],[-6,-12],[3,-13],[9,-9],[10,0]].map(q=>[q[0]*SZ*(.9+.2*r()),q[1]*SZ]);paint(V,['#6a3a22','#9a5a34','#c47a48','#e0a070'],{strata:true,cracks:1});}   // rocha vermelha em camadas
      else{const V=[[-9,0],[-10,-7],[-5,-11],[4,-10],[10,-6],[9,0]].map(q=>[q[0]*SZ*(.9+.2*r()),q[1]*SZ]);paint(V,pal,{cracks:2});   // concreto quebrado com vergalhao
        for(let i=0;i<3;i++){const bx=-3+i*4;for(let q=0;q<5;q++)dot(bx+(q>3?1:0)+(i-1)*(q>2?1:0),-11*SZ-q,q<3?'#8a4a2a':'#b0602e');}}
      drift(0,10*SZ);break;
    default:{const n=4+(v&1);const L=[];for(let i=0;i<n;i++)L.push([-11+Math.round(r()*22),-1+Math.round(r()*3)]);L.sort((p,q)=>p[1]-q[1]);for(const q of L)stone(q[0],q[1],2+r()*2.2,1.8+r()*1.6,{n:6,cracks:0,noDmg:1});drift(0,10);}
  }
  return RSP[key]={cv:cv,ox:ox,oy:oy,top:Math.max(4,top),half:Math.max(6,half)};
}
function drawRock(r){
  const x=r.x,y=r.y,k=r.k|0,v=Math.floor((r.seed||0)*4)&3,dm=Math.max(0,Math.min(4,Math.round(5-(r.hp===undefined?5:r.hp)))),s=rockSprite(k,rockKind(r),v,dm);
  treeShadow(x,y,s);
  const hit=r._hit!==undefined?T-r._hit:9,wob=hit<.22?Math.round(Math.sin(hit*70)*(1-hit/.22)*2):0;   // treme um instante quando leva um golpe
  const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
  ctx.drawImage(s.cv,x-s.ox+wob,y-s.oy);ctx.imageSmoothingEnabled=sm;
  if(dm>=2){const c=ROCK_PAL[selectedMap]||ROCK_PAL.forest;R(x-12,y,2,1,c[2]);R(x+10,y-1,2,2,c[1]);if(dm>=3)R(x+7,y+1,2,1,c[2]);if(dm>=4)R(x-9,y+1,3,1,c[1]);}   // cacos no chao
  if(selectedMap!=='snow')snowCap(x-7,y-5,14,3);   // neve acumulada fora do mapa da neve (la ela ja vem no desenho)
}
/* ============ ÁRVORES ============
   Cada árvore é um sprite pré-desenhado (um por mapa, tipo e variação), bem maior que o personagem (que tem uns 20 px):
   pinheiros e carvalhos chegam a 50 ou 70 px. A variação (0 a 3) vem da semente que a árvore já tinha, então o mundo não muda.
   Quando o jogador passa atrás de uma copa, ela fica meio transparente. */
const TSP={};
function treeSprite(k,v,snow,a){
  a=a|0;
  const key=selectedMap+'|'+k+'|'+v+'|'+(snow?1:0)+'|'+a;
  if(TSP[key])return TSP[key];
  const map=selectedMap,W=112,HH=112,ox=56,oy=106;
  const cv=document.createElement('canvas');cv.width=W;cv.height=HH;
  const c=cv.getContext('2d'),r=mkRng((k*7+v*13+map.length*29+1)/131);
  let top=0,half=0;
  const px=(x,y,w,h,col)=>{x=Math.round(x);y=Math.round(y);if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(ox+x,oy+y,w,h);if(-y>top)top=-y;if(Math.abs(x)>half)half=Math.abs(x);if(Math.abs(x+w)>half)half=Math.abs(x+w);};
  const ell=(cx,cy,rx,ry,col)=>{for(let y=-ry;y<=ry;y++){const hf=Math.round(rx*Math.sqrt(Math.max(0,1-(y*y)/(ry*ry+.01))));px(cx-hf,cy+y,hf*2+1,1,col);}};
  const line=(x0,y0,x1,y1,t,col)=>{const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))||1;for(let i=0;i<=n;i++)px(x0+(x1-x0)*i/n-(t>>1),y0+(y1-y0)*i/n-(t>>1),t,t,col);};
  const WH='#f2f8fc',WS='#c8dcec';
  const trunk=(w,h,b,bend)=>{   // tronco afunilado, com raizes na base, veios de casca, nos e leve curvatura
    const bd=bend===undefined?Math.round((r()-.5)*2):bend;
    const cxAt=i=>Math.round(bd*Math.sin(i/h*2.5)*1.2);
    for(let i=0;i<h;i++){
      const fl=i<5?Math.round((5-i)*.4):0,wi=Math.max(2,Math.round(w*(1-.2*i/h))+fl*2);
      const x0=cxAt(i)-(wi>>1),band=Math.max(1,Math.round(wi*.28));
      px(x0,-1-i,wi,1,b[1]);px(x0,-1-i,band,1,b[2]);px(x0+wi-band,-1-i,band,1,b[0]);
    }
    const x00=cxAt(0)-((w+4)>>1);
    px(x00,-1,w+4,1,b[0]);px(x00-1,-1,2,1,b[1]);px(x00+w+3,-1,2,1,b[0]);   // pontas das raizes
    for(let s=0,n=Math.max(2,Math.round(w*h/36));s<n;s++){
      const len=3+Math.floor(r()*5),i=6+Math.floor(r()*Math.max(1,h-6-len)),off=1+Math.floor(r()*Math.max(1,Math.round(w*.8)-2));
      const x=cxAt(i)-(w>>1)+off;px(x,-1-i-len,1,len,b[0]);
      if(r()<.5)px(x-1,-1-i-len+1,1,Math.max(1,len-2),b[2]);
    }
    if(h>=20&&r()<.7){const i=Math.round(h*(.3+r()*.25)),x=cxAt(i)-(w>>1)+1+Math.floor(r()*Math.max(1,w-4));px(x,-1-i,2,2,b[0]);px(x,-2-i,2,1,b[2]);}
  };
  const br=(x0,y0,x1,y1,t,col)=>{const mx=(x0+x1)/2,my=(y0+y1)/2;line(x0,y0,mx,my,t,col);line(mx,my,x1,y1,Math.max(1,t-1),col);};   // galho que afina
  const fol=(cx,cy,rx,ry,p,sn)=>{
    ell(cx+1,cy+2,rx,ry,p[0]);ell(cx,cy,rx,ry,p[1]);
    ell(cx-Math.round(rx*.22),cy-Math.round(ry*.28),Math.max(2,Math.round(rx*.62)),Math.max(2,Math.round(ry*.58)),p[2]);
    for(let i=0,n=Math.round(rx*ry/8);i<n;i++){const a=r()*6.283,d=Math.sqrt(r());px(cx+Math.cos(a)*rx*.85*d,cy+Math.sin(a)*ry*.85*d,2,1,r()<.55?p[3]:p[0]);}
    if(sn){ell(cx-1,cy-Math.round(ry*.5),Math.round(rx*.72),Math.max(2,Math.round(ry*.36)),WH);ell(cx,cy-Math.round(ry*.3),Math.round(rx*.5),Math.max(1,Math.round(ry*.14)),WS);}
  };
  const tier=(cy,hw,h,p,sn)=>{
    for(let i=0;i<h;i++){
      const hf=Math.max(1,Math.round(hw*(i+1)/h)),y=cy-h+i;
      px(-hf,y,hf+1,1,i<h*.5?p[2]:p[1]);px(1,y,hf,1,p[0]);
      if(r()<.35)px(-hf,y,1,1,p[0]);
      if(sn&&i>1&&i<h*.7){px(-hf+1,y,Math.max(2,Math.round(hf*.55)),1,WH);}
    }
    px(-hw,cy-1,hw*2+1,1,'rgba(0,0,0,.4)');px(-hw+1,cy,hw*2-1,1,'rgba(0,0,0,.2)');
    if(sn){for(let x=-hw+1;x<hw;x+=4)px(x,cy-2,2,1,WH);}
  };
  const pine=(H,hw,n,p,tw,b,sn)=>{
    trunk(tw,12,b);
    const step=Math.round((H-14)/(n-.2)*.8);
    for(let i=0;i<n;i++){const cy=-10-i*step,w=Math.max(4,Math.round(hw*(1-i/n*.7)));tier(cy,w,Math.round(step*1.25)+4,p,sn);}
    px(-1,-10-(n-1)*step-Math.round(step*1.25)-3,2,3,sn?WH:p[2]);
  };
  const FB=['#3e2918','#5e402a','#7e5a3a'];
  const sn0=!!snow;
  /* variedade: outras especies por mapa (a>0), sorteadas pela posicao da arvore em drawTree */
  const altTree=()=>{
    const OAKP=[0,-54-v*2,11,9],OAKS=[[0,-54-v*2,11,9],[-13,-42,12,10],[13,-43,12,10],[0,-40,17,12],[-7,-50,9,8],[8,-51,9,8]];
    const oak=(pal,sn)=>{trunk(7,38,FB);for(const q of OAKS)fol(q[0],q[1],q[2],q[3],pal,sn);};
    const column=(n,rx,ry,gap,y0,pal)=>{for(let i=0;i<n;i++)fol((i%2?1:-1)*(1+(i>>1)%2),y0-i*gap,Math.max(4,rx-(i>n-3?(i-(n-3))*2:0)),ry,pal);};
    const SB=['#2a2a30','#4a4038','#6a5a4a'],SP=['#10303b','#1b4a5a','#2d6676'];
    const DB=['#3a2c1c','#5a4630','#7a6444'],CP=['#1f5f2c','#2f8a3c','#52b34e','#a4e47e'];
    const key=map+k+':'+a;
    switch(key){
      // ---- floresta ----
      case'forest0:1':pine(76+v*3,13,6,['#0f3a2c','#175440','#237058'],4,FB,false);return true;                          // abeto esguio
      case'forest0:2':pine(38+v*3,11,3,['#1f6a30','#2f8a40','#4ca858'],3,FB,false);return true;                           // pinheiro jovem
      case'forest1:1':oak(['#8a2a14','#c0481e','#e8782a','#f8b050'],false);return true;                                  // bordo de outono
      case'forest1:2':oak(['#8a6a14','#b8901e','#dcb43a','#f4dc78'],false);return true;                                  // carvalho dourado
      case'forest1:3':trunk(5,34,FB);column(5,9,9,9,-44,['#1d5a2c','#2f7e3c','#52a850','#98d878']);return true;           // choupo alto
      case'forest9:1':{trunk(5,41,['#a8a090','#e8e2d4','#fffaf0'],0);for(let i=0;i<8;i++)px(-2+(i%2),-8-i*5,3,1,'#2a2a2a');
        for(const q of [[0,-52,9,9],[-8,-44,9,8],[8,-45,9,8],[0,-42,11,8]])fol(q[0],q[1],q[2],q[3],['#8a7414','#c4a424','#e6c840','#f8ea8a']);return true;}   // betula de outono
      case'forest10:1':{const b=['#2a1c10','#42301c','#5c4428'];trunk(10,56,b);                                           // arvore seca
        br(0,-44,-16,-62,4,b[1]);br(0,-48,15,-66,4,b[1]);br(-8,-56,-14,-76,3,b[1]);br(7,-58,11,-78,3,b[1]);br(0,-52,-1,-82,3,b[1]);
        px(-18,-63,4,2,b[2]);px(14,-67,4,2,b[2]);return true;}
      case'forest10:2':{trunk(8,34,FB);const p=['#2a5a2a','#3f8038','#62a852','#a4d880'];fol(0,-50,22,9,p);fol(-12,-46,12,7,p);fol(12,-46,12,7,p);   // salgueiro
        for(let x=-24;x<=24;x+=3){const L=12+Math.floor(r()*20);px(x,-46+Math.round(Math.abs(x)*.1),1,L,r()<.5?p[1]:p[0]);if(r()<.4)px(x+1,-44,1,L-5,p[2]);}return true;}
      // ---- neve ----
      case'snow2:1':pine(86+v*3,12+v,7,SP,4,SB,true);return true;                                                         // abeto alto
      case'snow2:2':pine(40+v*3,11,3,SP,3,SB,true);return true;                                                           // abeto novo
      case'snow4:1':{trunk(4,38,['#b8b4a8','#e8e4da','#fffaf0'],0);for(let i=0;i<7;i++)px(-2+(i%2),-6-i*5,3,1,'#3a3a3a');   // betula nua com neve
        br(0,-26,-11,-40,2,SB[1]);br(0,-30,11,-44,2,SB[1]);br(0,-36,-6,-52,2,SB[1]);br(0,-38,7,-54,2,SB[1]);br(0,-40,0,-58,2,SB[1]);
        for(const q of [[-11,-41],[11,-45],[-6,-53],[7,-55],[0,-59]])px(q[0]-2,q[1]-1,5,2,WH);return true;}
      case'snow4:2':{const p=['#2a4a42','#3a6458','#5a8a7a','#9cc0b8'];fol(-7,-8,10,7,p,true);fol(7,-8,10,7,p,true);fol(0,-14,9,7,p,true);return true;}   // arbusto nevado
      case'snow5:1':{trunk(6,26,SB);const p=['#223d38','#33564d','#4f7568','#9cc0b8'];for(const q of [[0,-38,9,7],[-9,-30,9,8],[9,-31,9,8],[0,-28,12,9]])fol(q[0],q[1],q[2],q[3],p,true);return true;}   // carvalho baixo
      // ---- deserto ----
      case'desert3:1':{trunk(14,32,DB);const p=['#4f6a28','#6f8a3a','#8fae4c','#c4dc88'];fol(-9,-44,11,6,p);fol(9,-45,11,6,p);fol(0,-51,12,6,p);   // baoba
        for(let i=0;i<26;i++){const wi=Math.round(11+4*Math.sin(i/26*3.1)),x0=-(wi>>1);px(x0,-1-i,wi,1,DB[1]);px(x0,-1-i,2,1,DB[2]);px(x0+wi-2,-1-i,2,1,DB[0]);if((i*7)%11<2)px(x0+3+(i%3)*2,-1-i,1,3,DB[0]);}
        br(0,-30,-8,-40,3,DB[1]);br(0,-30,8,-41,3,DB[1]);return true;}
      case'desert3:2':{trunk(5,24,DB);const p=['#4e5a26','#6a7a36','#8a9a4a','#b8c878'];                                    // arvore de josue
        br(0,-18,-12,-34,3,DB[1]);br(0,-22,12,-38,3,DB[1]);br(-5,-28,-6,-46,2,DB[1]);br(5,-30,7,-48,2,DB[1]);
        for(const q of [[-12,-36,5,4],[12,-40,5,4],[-6,-48,5,4],[7,-50,5,4],[0,-30,4,4]])fol(q[0],q[1],q[2],q[3],p);return true;}
      case'desert6:1':{const sw=v-1.5,pcx=i=>Math.round(Math.sin(i/33*1.6)*sw*1.6);                                         // palmeira baixa
        for(let i=0;i<34;i++){const wi=Math.round(6-2*i/34)+(i<3?2:0),x=pcx(i)-(wi>>1);px(x,-1-i,wi,1,i%4===0?'#5a4a28':'#8a7440');px(x,-1-i,1,1,'#b09a58');}
        const tx=pcx(33),ty=-35,fr=['#2f7a34','#3f9a44','#5ab85a'];
        for(let i=0;i<8;i++){const an=-3.14+i*.9+(v*.1),dx=Math.cos(an),dy=Math.sin(an)*.5,L=15+(i%2)*3;
          for(let q=1;q<=L;q++){const t=q/L,x=tx+dx*q,y=ty+dy*q+t*t*9;px(x,y,3,2,fr[(q>>2)%3]);}}
        ell(tx,ty+1,3,3,'#2a6a2e');return true;}
      case'desert7:1':{const g=['#3a5a2a','#5a7a3a','#8aa850'];                                                              // agave
        for(let i=0;i<9;i++){const an=-3.14+i*.39,L=13+(i%3)*3,ex=Math.cos(an)*L,ey=-4-Math.abs(Math.sin(an))*L*.9;line(0,-3,ex,ey,3,g[i%3]);px(ex-1,ey-1,2,2,'#e8e0a0');}
        ell(0,-4,4,3,g[0]);return true;}
      case'desert7:2':{const p=['#4e5a26','#6a7a36','#8a9a4a','#b8c878'];fol(-6,-8,9,7,p);fol(6,-8,9,7,p);fol(0,-13,8,7,p);       // arbusto florido
        for(const q of [[-8,-10],[5,-14],[9,-8],[-2,-16],[0,-8]])px(q[0],q[1],2,2,'#e87aa8');return true;}
      // ---- cidade ----
      case'city8:1':{px(-5,-3,11,3,'#3a3a40');px(-4,-2,9,1,'#5a5a62');trunk(4,26,FB);const p=['#8a2a58','#c04a82','#e878aa','#f8c0d8'];   // arvore florida
        fol(0,-34,14+(v>>1),12,p);fol(-8,-26,8,7,p);fol(9,-27,8,7,p);return true;}
      case'city8:2':{px(-5,-3,11,3,'#3a3a40');px(-4,-2,9,1,'#5a5a62');trunk(3,24,FB);fol(0,-36,12,12,CP);fol(-3,-30,7,7,CP);return true;}   // copa podada
      case'city0:1':trunk(4,12,FB);column(8,8,8,6,-16,['#0f3a24','#17502f','#236a3d','#3c8a54']);return true;                // cipreste
      case'city1:1':oak(['#7a1c14','#b03a1c','#dc6428','#f4a448'],false);return true;                                       // bordo vermelho
      case'city1:2':{trunk(6,34,FB);const p=['#2a6a34','#43903f','#6cb85a','#b4e88a'];for(const q of [[0,-48,10,8],[-10,-38,10,9],[10,-39,10,9],[0,-36,13,10]])fol(q[0],q[1],q[2],q[3],p);return true;}   // tilia
    }
    return false;
  };
  if(a&&altTree()){}
  else if(map==='snow'){
    if(k===2){pine(66+v*3,16+v,5,['#10303b','#1b4a5a','#2d6676'],4,['#2a2a30','#4a4038','#6a5a4a'],true);}
    else if(k===4){ // árvore seca com neve
      const b=['#2a2a30','#4a4038','#6a5a4a'];trunk(5,34+v*3,b);
      br(0,-26,-12,-40-v*2,3,b[1]);br(0,-30,12,-44,3,b[1]);br(-6,-34,-10,-52,2,b[1]);br(5,-36,9,-54-v,2,b[1]);br(0,-34-v*3,-2,-58-v*3,2,b[1]);
      for(const q of [[-12,-41],[12,-45],[-10,-53],[9,-55],[-2,-59]])px(q[0]-2,q[1]-1,5,2,WH);
      px(-3,-8,7,2,WH);
    }else{ // carvalho carregado de neve
      trunk(7,34,['#2a2a30','#4a4038','#6a5a4a']);
      const p=['#223d38','#33564d','#4f7568','#9cc0b8'];
      for(const q of [[0,-50-v*2,10,8],[-12,-40,11,9],[12,-41,11,9],[0,-36,14,10],[-6,-46,9,8],[7,-47,9,8]])fol(q[0],q[1],q[2],q[3],p,true);
    }
  }else if(map==='desert'){
    if(k===3){
      if(v<2){ // árvore seca retorcida
        const b=['#3a2c1c','#5a4630','#7a6444'];trunk(6,30+v*4,b);
        br(0,-24,-14,-38,4,b[1]);br(0,-28,13,-42,4,b[1]);br(-8,-33,-12,-50,3,b[1]);br(7,-37,11,-52,3,b[1]);br(0,-30,1,-54-v*3,3,b[1]);
        px(-17,-41,4,3,b[2]);px(11,-45,5,3,b[2]);
      }else{ // acácia de copa achatada
        const b=['#3a2c1c','#5a4630','#7a6444'];trunk(5,36,b);br(0,-30,-10,-36,3,b[1]);br(0,-30,11,-35,3,b[1]);
        const p=['#4f6a28','#6f8a3a','#8fae4c','#c4dc88'];
        fol(-2,-40,24+v,7,p);fol(-14,-35,13,6,p);fol(14,-34,13,6,p);fol(0,-46,15,6,p);
      }
    }else if(k===6){ // palmeira
      const sw=v-1.5;
      const pcx=i=>Math.round(Math.sin(i/59*1.6)*sw*2.2);
      for(let i=0;i<60;i++){   // tronco curvo e continuo, mais grosso na base, com aneis
        const wi=Math.round(7-3*i/60)+(i<4?2:0),x=pcx(i)-(wi>>1),q=Math.max(1,wi>>2);
        px(x,-1-i,wi,1,i%5===0?'#5a4a28':i%5===1?'#a08a4c':'#8a7440');
        px(x,-1-i,q,1,i%5===0?'#6a5a30':'#b09a58');px(x+wi-q,-1-i,q,1,'#5a4a28');
      }
      px(pcx(0)-5,-1,2,1,'#8a7440');px(pcx(0)+4,-1,2,1,'#5a4a28');
      const tx=pcx(59),ty=-60;
      const fr=['#2f7a34','#3f9a44','#5ab85a'];
      for(let i=0;i<9;i++){
        const a=-3.14+i*.785+(v*.1),dx=Math.cos(a),dy=Math.sin(a)*.45,L=22+(i%2)*4;
        for(let s=1;s<=L;s++){const t=s/L,x=tx+dx*s,y=ty+dy*s+t*t*14;px(x,y,3,2,fr[(s>>2)%3]);if(s%3===0&&s>5){px(x,y+2,1,3,fr[0]);px(x,y-2,1,2,fr[2]);}}
      }
      ell(tx,ty+1,4,3,'#2a6a2e');px(tx-3,ty+3,3,3,'#5a3a1a');px(tx+1,ty+3,3,3,'#5a3a1a');
    }else{ // arbusto seco
      const p=['#4e5a26','#6a7a36','#8a9a4a','#b8c878'];
      fol(-6,-8,9,7,p);fol(6,-8,9,7,p);fol(0,-13,8,7,p);
      for(let i=0;i<5;i++)px(-8+i*4,-4,1,4,'#5a4630');
    }
  }else if(map==='city'){
    if(k===8){ // árvore de rua com grade na base
      px(-5,-3,11,3,'#3a3a40');px(-4,-2,9,1,'#5a5a62');
      trunk(4,26,FB);
      fol(0,-34,14+(v>>1),12,['#1f5f2c','#2f8a3c','#52b34e','#a4e47e']);fol(-8,-26,8,7,['#1f5f2c','#2f8a3c','#52b34e','#a4e47e']);fol(9,-27,8,7,['#1f5f2c','#2f8a3c','#52b34e','#a4e47e']);
    }else if(k===0){pine(46+v*2,12,4,['#16452a','#1f6638','#2e8648'],4,FB,sn0);}
    else{trunk(6,36,FB);const p=['#1f5a2c','#2f8038','#4fa84a','#90d870'];for(const q of [[0,-50,11,9],[-11,-40,11,9],[12,-41,11,9],[0,-38,15,11]])fol(q[0],q[1],q[2],q[3],p,sn0);}
  }else{ // floresta
    if(k===0){pine(58+v*4,17+v,5,['#133a1d','#1c5628','#2a7336'],5,FB,sn0);}
    else if(k===1){trunk(7,38,FB);const p=['#1d4d27','#2d7535','#4aa347','#8fd46e'];for(const q of [[0,-54-v*2,11,9],[-13,-42,12,10],[13,-43,12,10],[0,-40,17,12],[-7,-50,9,8],[8,-51,9,8]])fol(q[0],q[1],q[2],q[3],p,sn0);}
    else if(k===9){ // bétula
      trunk(5,41,['#a8a090','#e8e2d4','#fffaf0'],0);
      for(let i=0;i<8;i++)px(-2+(i%2),-8-i*5,3,1,'#2a2a2a');
      const p=['#3f7a34','#5a9e48','#86c262','#c4e88a'];for(const q of [[0,-52,9,9],[-8,-44,9,8],[8,-45,9,8],[0,-42,11,8]])fol(q[0],q[1],q[2],q[3],p,sn0);
    }else{ // copa grande
      trunk(10,50,['#34200f','#52361d','#704c2c']);
      const p=['#153a20','#1f5a2c','#32823a','#68b458'];for(const q of [[0,-70,14,10],[-16,-58,14,11],[16,-59,14,11],[0,-56,20,14],[-9,-66,11,9],[10,-67,11,9],[-22,-46,10,8],[22,-47,10,8]])fol(q[0],q[1],q[2],q[3],p,sn0);
    }
  }
  return TSP[key]={cv:cv,ox:ox,oy:oy,top:top,half:Math.max(8,half)};
}
window.SH_BUD=12;   // orcamento de sombras refeitas por quadro (reposto no inicio do render)
function treeShadow(x,y,s){
  const f=SUN.f;
  if(f>.02){   // de dia: a propria silhueta da copa e do tronco, esticada para longe do sol
    if(!s.sh){const c=document.createElement('canvas');c.width=s.cv.width;c.height=s.cv.height;const q=c.getContext('2d');q.drawImage(s.cv,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#080a1c';q.fillRect(0,0,c.width,c.height);s.sh=c;}
    const cap=Math.min(1,56/Math.max(8,s.top)),ga=ctx.globalAlpha;
    ctx.globalAlpha=ga*f*SUN.a;
    const c=Math.round(-SUN.ax*cap*48)/48,d=Math.round(-(SUN.by*cap+.15)*48)/48;   // sol quantizado: a sombra esticada fica em cache e so e refeita quando ele anda de verdade
    let q=s.shs;
    if(!q||(q.c!==c||q.d!==d)&&SH_BUD-->0){   // no maximo SH_BUD refeitas por quadro: com o sol andando, as outras seguem com a sombra anterior por um instante (nao trava)
      const w=s.cv.width,h=s.cv.height,u0=-s.ox,u1=w-s.ox,v0=-s.oy,v1=h-s.oy;
      const xs=[u0+c*v0,u1+c*v0,u0+c*v1,u1+c*v1],ys=[d*v0,d*v1];
      const bx=Math.floor(Math.min(...xs))-1,by=Math.floor(Math.min(...ys))-1,bw=Math.ceil(Math.max(...xs))-bx+1,bh=Math.ceil(Math.max(...ys))-by+1;
      const cv=q&&q.cv||document.createElement('canvas');cv.width=Math.max(1,bw);cv.height=Math.max(1,bh);
      const g=cv.getContext('2d');g.setTransform(1,0,c,d,-bx,-by);g.drawImage(s.sh,-s.ox,-s.oy);
      q=s.shs={c,d,cv,bx,by};
    }
    ctx.drawImage(q.cv,x+q.bx,y+2+q.by);
    ctx.globalAlpha=ga;
    if(f>.98)return;
    ctx.globalAlpha=ga*(1-f);treeShadow0(x,y,s);ctx.globalAlpha=ga;return;
  }
  treeShadow0(x,y,s);
}
function treeShadow0(x,y,s){
  const L=Math.min(s.top,56)*SUN.len*.55,rw=s.half*.62;
  const tx=x+SUN.dx*L,ty=y+2+SUN.dy*L*.6;
  ctx.fillStyle=SUN.fs;ctx.beginPath();
  ctx.moveTo(x-2,y+2);ctx.lineTo(x+2,y+2);ctx.lineTo(tx+1.5,ty);ctx.lineTo(tx-1.5,ty);ctx.closePath();
  ctx.moveTo(tx+rw,ty);ctx.ellipse(tx,ty,rw*(1+.15*SUN.len),rw*.5,0,0,6.283);
  ctx.moveTo(x+5,y+2);ctx.ellipse(x,y+2,5,2,0,0,6.283);
  ctx.fill();
}
/* quantas especies alternativas cada tipo tem; ~45% das arvores trocam de especie, sorteadas pela posicao (nao mexe no gerador do mundo, igual nos dois jogadores) */
const TREE_ALTS={forest0:2,forest1:3,forest9:1,forest10:2,snow2:2,snow4:2,snow5:1,desert3:2,desert6:1,desert7:2,city8:2,city0:1,city1:2};
function treeAlt(t,k){
  if(t._a!==undefined)return t._a;
  const n=TREE_ALTS[selectedMap+k]|0;let a=0;
  if(n&&!(window.fruitOf&&fruitOf(t))){const h=posHash(t.x,t.y,21);if(h>=.55)a=1+Math.min(n-1,Math.floor((h-.55)/.45*n));}   // quem da fruto (macieira, tamareira) fica como e, para o fruto cair na copa
  return t._a=a;
}
function drawTree(t){
  const x=t.x,y=t.y,k=t.k|0,v=Math.floor((t.seed||0)*4)&3;
  const s=treeSprite(k,v,selectedMap!=='snow'&&WX.snow>=.5,treeAlt(t,k));
  treeShadow(x,y,s);
  const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
  const behind=P&&!P.inside&&P.y<y-3&&P.y>y-s.top&&Math.abs(P.x-x)<s.half;   // jogador atrás da copa
  /* a copa fica translucida (50%) quando o jogador esta atras dela; a troca e suave (cerca de 0,15 s) em vez de saltar de 100% para 50% num quadro,
     o que parecia um clarao ao andar perto de arvore escura sobre areia clara (arvore seca do deserto) */
  const nw=performance.now(),tg=behind?.5:1,gap=t._fn===undefined?1e9:nw-t._fn;
  if(t._fa===undefined||gap>300)t._fa=tg;else{const df=tg-t._fa,st=gap*.0033;t._fa=Math.abs(df)<=st?tg:t._fa+Math.sign(df)*st;}
  t._fn=nw;
  ctx.imageSmoothingEnabled=sm;
  drawTreeCrown(t,s);
}
/* so o desenho da arvore (sem a sombra), na opacidade atual; tambem usado para repor a copa por cima de um telhado vizinho */
function drawTreeCrown(t,s){
  s=s||treeSprite(t.k|0,Math.floor((t.seed||0)*4)&3,selectedMap!=='snow'&&WX.snow>=.5,treeAlt(t,t.k|0));
  const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
  if(t._fa<.999)ctx.globalAlpha=t._fa;
  ctx.drawImage(s.cv,t.x-s.ox+(t._hit!==undefined?hitWobble(t,1.5):0),t.y-s.oy);
  ctx.globalAlpha=1;ctx.imageSmoothingEnabled=sm;
  if(t.hp<4){const st=dmgStage(t.hp,4);if(st)treeDmgFx(t,st);}   // cortes no tronco conforme o dano das armas
}
/* topos onde a neve se acumula (fora os que ja desenham a propria neve): [x do canto, y da base da capa, largura, altura cheia] relativos ao objeto */
const SNOWTOP={crate:[-6,-14,12,4],stump:[-4,-9,8,3],bench:[-9,-10,18,3],dumpster:[-9,-19,18,4],trash:[-3,-17,6,2]};
function drawDecoration(d){
  if(window.decoDraw)decoDraw(d,drawDecoration0);else drawDecoration0(d);
  const st=d.type==='bench'&&(d.dir==='e'||d.dir==='w')?[-3,-17,6,3]:SNOWTOP[d.type];if(st&&snowAcc()>.06)snowCap(d.x+st[0],d.y+st[1]-(d.type==='crate'&&((d.seed||0)*131.7)%1>=.85?6:0),st[2],st[3]);   // caixote empilhado: a neve fica no de cima
  if(d.hp!==undefined)decorDmgFx(d);
}
/* sombras das decoracoes altas: antes cada uma tinha uma elipse perto do pe (so um pouco deslocada), igual para um poste de 26 px e para uma estatua de 41 px.
   Agora a sombra tem o tamanho da peca e segue o sol, como a das arvores. POLO = [altura, largura do talo, largura da copa/ponta, proporcao da copa, encurtamento];
   CAIXA = [x, y, largura, profundidade, altura] relativos ao pe (a caixa usa a mesma sombra do bau, do poco e das paredes). Baixas (arbusto, pedra, toco) seguem com shadow(). */
const DECO_POLO={lamp:[26,2,10,.4,.85],flag:[34,2,14,.3,.85],sign:[18,2,16,.25,.9],statue:[41,8,8,.5,.8],pillar:[30,10,0,.5,.8],mailbox:[14,2,8,.4,.9],hydrant:[12,6,0,.5,.9],cone:[12,4,0,.5,.9],
  snowman:[22,8,6,.5,.8],cactus_tall:[24,5,16,.3,.8],cactus_bg:[18,6,18,.3,.8],cactus_sm:[9,3,6,.4,.9],pine_sm:[17,2,10,.5,.8],crystal:[14,4,6,.5,.9],palmorla:[64,5,36,.3,.7],umbrella:[30,2,42,.4,.75]};
const DECO_CAIXA={ruinwall:[-6,-3,12,4,8],trash:[-4,-3,8,4,12],kiosk:[-24,-4,48,6,32],lifeguard:[-12,-4,24,6,34],dumpster:[-9,-3,18,5,16],crate:[-6,-3,12,5,10],bench:[-9,-3,18,4,6],barrier:[-8,-3,16,4,6]};
function decoShadow(d){
  const a=DECO_POLO[d.type];
  if(a){const h=d.type==='pillar'&&d.seed<.3?14:d.type==='ruinwall'?5:a[0];groundShadowBatch([[d.x,d.y+1,h,a[1],a[2],a[3]]],a[4]);return;}
  const c=d.type==='bench'&&(d.dir==='e'||d.dir==='w')?[-3,-17,6,16,6]:DECO_CAIXA[d.type];
  if(c){const h=d.type==='ruinwall'?(d.seed<.4?5:10):c[4];boxShadow(d.x+c[0],d.y+c[1],c[2],c[3],h);}
}
function drawDecoration0(d){
  const x=d.x,y=d.y;
  if(d.type==='wreck'||d.type==='billboard'){drawAmbProp(d);return;}
  if(window.fireDeco&&fireDeco(d))return;   // patio dos bombeiros (js/85)
  if(window.libraryDeco&&libraryDeco(d))return;   // jardim da biblioteca (js/86)
  if(window.hospitalDeco&&hospitalDeco(d))return;   // ambulancia e placa do hospital (js/84)
  if(window.mercadoDeco&&mercadoDeco(d))return;   // carrinhos do mercado (js/83)
  if(window.plazaDeco&&plazaDeco(d))return;   // coreto e brinquedos das pracas (js/62)
  decoShadow(d);
  if(window.estrutura34&&estrutura34(d.type,x,y))return;   // quiosque, posto de salva-vidas, bicicleta e gelo em 3/4 (js/69)
  switch(d.type){
    case'ruinwall':   // muro, pilar e os outros enfeites pequenos em caixa: visao 3/4 (topo e frente, js/51)
      FURN34.deco('ruinwall',x,y,d.seed<.4?0:d.seed>.8?2:1);
      break;
    case'pillar':
      FURN34.deco('pillar',x,y,d.seed<.3?1:0);
      break;
    case'statue':{
      R(x-6,y-3,12,4,'#3a3a42');R(x-5,y-26,10,24,'#2a2a30');R(x-5,y-26,10,2,'#3a3a44');
      R(x-4,y-35,8,9,'#2a2a30');R(x-4,y-41,2,6,'#2a2a30');R(x+2,y-41,2,6,'#2a2a30');R(x-1,y-30,6,3,'#3a3a44');
      R(x-5,y-24,10,2,'#d8b040');R(x+1,y-33,2,1,'#e8c040');
      R(x-5,y-26,1,24,'#44444c');R(x+4,y-26,1,24,'#1c1c22');R(x-4,y-35,1,9,'#44444c');R(x+3,y-35,1,9,'#1c1c22');   // luz a noroeste
      break;}
    case'chest':{
      /* bau de mapa em visao 3/4 (modelo no js/50); sombra do sol */
      boxShadow(x-7,y-8,14,8,7);
      OBJ34.chest(x,y,d.kind==='gold'||d.kind==='ice'?d.kind:'wood',0,d.open);
      if(!d.open&&d.main&&((T*1.2)%2.4)<.3)R(x+3+Math.round(Math.sin(T*9)),y-17,2,2,'#fff');
      break;}
    case'oldtent':{
      boxShadow(x-15,y-13,30,13,12);
      OBJ34.oldTent(x,y);
      break;}
    case'sled':
      shadow(x,y+2,11,3);FURN34.deco('sled',x,y);
      break;
    case'frozen':
      R(x-4,y-9,8,9,'#5a7aa0');R(x-3,y-14,6,5,'#c8d8e8');R(x-3,y-14,6,2,'#4a5a70');
      ctx.fillStyle='rgba(200,235,255,.38)';ctx.fillRect(x-6,y-16,12,18);R(x-5,y-15,2,16,'rgba(255,255,255,.35)');
      break;
    case'flag':
      R(x,y-32,2,34,'#6a4a2a');R(x,y-32,1,34,'#8a6a3a');R(x+2,y-32,12+Math.round(Math.sin(T*3)*1.5),7,'#a83a3a');R(x+2,y-32,12,1,'#c85a5a');R(x+2,y-26,8,1,'#7a2a2a');
      break;
    case'bush':
      shadow(x,y+2,6,3);
      R(x-6,y-6,12,7,'#2a6a2a');R(x-5,y-9,10,4,'#3a8a3a');
      snowCap(x-5,y-5,10,3);
      break;
    case'flower_r':
      R(x-1,y-1,2,3,'#3a8a3a');
      R(x-3,y-5,2,2,'#e04040');R(x+1,y-5,2,2,'#e04040');
      R(x-1,y-7,2,2,'#e04040');R(x-1,y-3,2,2,'#ff6060');
      break;
    case'flower_b':
      R(x-1,y-1,2,3,'#3a8a3a');
      R(x-3,y-5,2,2,'#4060e0');R(x+1,y-5,2,2,'#4060e0');
      R(x-1,y-7,2,2,'#4060e0');R(x-1,y-3,2,2,'#6080ff');
      break;
    case'mushroom':
      R(x-1,y-2,2,3,'#e8dcc0');
      R(x-4,y-4,8,3,'#c04040');R(x-3,y-6,6,2,'#d05050');
      R(x-2,y-5,1,1,'#fff');R(x+1,y-5,1,1,'#fff');
      break;
    case'fern':
      R(x-1,y-3,2,4,'#3a6a2a');
      for(let i=-4;i<=4;i+=2)R(x+i,y-4-Math.abs(i),1,3,'#4a8a3a');
      break;
    case'log':
      shadow(x,y+2,8,3);OBJ34.shortLog(x,y,(d.seed*997)|0);
      break;
    case'stump':
      shadow(x,y+2,6,3);FURN34.deco('stump',x,y+2);
      break;
    case'cactus_sm':
      R(x-1,y-7,3,9,'#3a7a3a');R(x-1,y-7,3,2,'#4a9a4a');
      R(x-4,y-4,3,2,'#3a7a3a');R(x+2,y-5,3,2,'#3a7a3a');
      break;
    case'cactus_bg':
      R(x-3,y-16,6,18,'#3a7a3a');R(x-3,y-16,6,3,'#4a9a4a');
      R(x-9,y-10,6,3,'#3a7a3a');R(x-9,y-12,3,5,'#3a7a3a');
      R(x+3,y-13,6,3,'#3a7a3a');R(x+6,y-15,3,5,'#3a7a3a');
      break;
    case'skull':
      R(x-4,y-4,8,6,'#e8e0d0');R(x-3,y-6,6,3,'#e8e0d0');
      R(x-3,y-3,2,2,'#333');R(x+1,y-3,2,2,'#333');
      R(x-1,y-1,2,1,'#a0a0a0');
      break;
    case'tumbleweed':
      ctx.fillStyle='#a08a5a';
      ctx.beginPath();ctx.arc(x,y-3,5,0,6.283);ctx.fill();
      ctx.strokeStyle='#6a5a3a';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(x-4,y-3);ctx.lineTo(x+4,y-3);ctx.moveTo(x,y-7);ctx.lineTo(x,y+1);ctx.stroke();
      break;
    case'rock_sm':
      shadow(x,y+2,5,2);
      R(x-4,y-4,8,5,'#9a9a80');R(x-3,y-6,6,3,'#b8b8a0');
      break;
    case'bone':
      R(x-6,y-2,12,3,'#e8e0d0');
      R(x-6,y-3,3,5,'#e8e0d0');R(x+3,y-3,3,5,'#e8e0d0');
      break;
    case'dune':
      R(x-10,y-3,20,3,'#c8a878');R(x-8,y-5,16,2,'#d8b888');
      break;
    case'ice':
      R(x-6,y-3,12,4,'#a0d0e8');R(x-5,y-5,10,3,'#c0e8f8');
      R(x-3,y-4,2,2,'rgba(255,255,255,.6)');
      break;
    case'snowman':
      R(x-5,y-10,10,10,'#f0f4f8');R(x-4,y-18,8,8,'#f0f4f8');
      R(x-3,y-16,1,1,'#333');R(x+1,y-16,1,1,'#333');
      R(x-3,y-13,6,1,'#c05020');
      R(x-6,y-19,12,2,'#333');R(x-2,y-22,4,3,'#333');
      break;
    case'pine_sm':
      R(x-1,y-6,2,4,'#4a3a1a');
      R(x-5,y-10,10,5,'#1a5a2a');R(x-4,y-14,8,5,'#1a5a2a');R(x-2,y-17,4,4,'#1a5a2a');
      break;
    case'icicle':
      R(x,y-8,2,8,'#c0e8f8');R(x-3,y-6,2,6,'#a0d0e8');R(x+3,y-5,2,5,'#a0d0e8');
      break;
    case'frozen_bush':
      shadow(x,y+2,6,3);
      R(x-5,y-5,10,6,'#4a6a4a');R(x-6,y-8,12,4,'#e8f4f8');
      break;
    case'snowpile':
      shadow(x,y+2,7,3);
      R(x-7,y-3,14,4,'#f0f4f8');R(x-5,y-6,10,3,'#f8fcff');
      break;
    case'trash':
      FURN34.deco('trash',x,y);
      break;
    case'bench':   // d.dir = para onde o banco olha (praca): s (padrao), n, e ou w
      FURN34.deco(d.dir==='n'?'bench_n':d.dir==='e'?'bench_e':d.dir==='w'?'bench_w':'bench',x,y);
      break;
    case'lamp':{   // o braco e a lampada apontam para a rua ao lado (lampDir, js/14)
      const dir=lampDir(d),lit=dark>.2&&lampK(d)>.3,lens=lit?'#fff0b0':'#6a6a62';
      R(x-2,y-2,5,3,'#2e2e2e');R(x-1,y-24,3,23,'#3a3a3a');R(x-1,y-24,1,23,'#5a5a5a');
      if(dir==='e'||dir==='w'){const m=dir==='e'?1:-1,at=(a,w)=>m>0?x+a:x+1-a-w;   // de lado: braco e cabeca de perfil
        R(at(0,9),y-26,9,2,'#4a4a4a');R(at(0,9),y-26,9,1,'#6a6a6a');
        R(at(7,8),y-27,8,4,'#4a4a4a');R(at(7,8),y-27,8,1,'#7a7a7a');R(at(14,1),y-27,1,4,'#2a2a2a');
        R(at(8,6),y-23,6,2,lens);
      }else if(dir==='n'){   // de costas: o braco vai para o fundo e so aparece o topo da cabeca
        R(x-1,y-30,3,7,'#4a4a4a');R(x-1,y-30,1,7,'#6a6a6a');
        R(x-3,y-33,7,1,lens);R(x-4,y-32,9,4,'#4a4a4a');R(x-4,y-32,9,1,'#7a7a7a');
      }else{   // de frente: a cabeca avanca na direcao de quem olha, com a lampada a mostra
        R(x-4,y-28,9,5,'#4a4a4a');R(x-4,y-28,9,2,'#7a7a7a');R(x+4,y-28,1,5,'#2a2a2a');
        R(x-3,y-23,7,3,lens);R(x-3,y-20,7,1,'#2a2a2a');
      }
      break;}
    case'palmorla':{
      const ln=d.seed<.5?-1:1,sw=Math.sin(T*1.2+d.seed*9)*1.5;
      for(let i=0;i<13;i++){const q=i/12;R(x+ln*Math.sin(q*1.5)*9-2.5,y-i*4.6-4,5-(q>.75?1:0),5,i%2?'#85653f':'#9a7a52');}
      const cx=x+ln*Math.sin(1.5)*9+sw,cy=y-60;
      for(let f=0;f<8;f++){
        const a=f/8*6.283+.3,col=f%2?'#2f7a3a':'#3e9449';
        for(let j=1;j<=11;j++)R(cx+Math.cos(a)*j*2.1,cy+Math.sin(a)*j*1.1+j*j*.07,3,2,col);
      }
      R(cx-2,cy+1,3,3,'#5a3a1e');R(cx+2,cy+2,3,3,'#6a4624');
      break;}
    case'umbrella':{
      const cols=['#e04a3a','#f0c030','#2a8fd0','#ef7fb0','#3aa860'],c=cols[Math.floor(d.seed*5)%5];
      R(x-1,y-30,2,32,'#e8e4d8');
      for(let r=0;r<9;r++){const w=Math.round(21*Math.sqrt(1-(r/9)*(r/9)));for(let k=-w;k<w;k+=4)R(x+k,y-30-r,Math.min(4,w-k),1,(((k+48)/4)|0)%2?c:'#f4f1e8');}
      R(x-21,y-30,42,1,'rgba(0,0,0,.22)');
      break;}
    case'towel':{
      const cols=['#e8503c','#f4d03c','#3a9ae0','#f08cb8','#58c070'],c=cols[Math.floor(d.seed*5)%5];
      R(x-9,y-3,18,8,c);R(x-9,y-1,18,1,'#f4f1e8');R(x-9,y+2,18,1,'#f4f1e8');
      break;}
    case'kiosk':{
      R(x-24,y-26,48,26,'#f2e9d2');R(x-24,y-4,48,4,'#d9cfb4');R(x-18,y-24,36,10,'#37526b');R(x-20,y-14,40,3,'#8a6a44');
      for(let i=0;i<12;i++)R(x-27+i*4.5,y-35,5,9,i%2?'#f4f1e8':'#e2503c');
      R(x-12,y-43,24,7,'#2a8fd0');R(x-9,y-41,18,1,'#f4f1e8');
      break;}
    case'lifeguard':{
      R(x-10,y-16,3,16,'#8a6a44');R(x+7,y-16,3,16,'#8a6a44');R(x-12,y-19,24,3,'#a8845a');
      R(x-9,y-36,18,17,'#e8e0cf');R(x-6,y-32,12,6,'#37526b');R(x-12,y-40,24,4,'#e2503c');
      R(x+9,y-52,1,14,'#444');R(x+10,y-52,8+Math.round(Math.sin(T*4)*1),5,'#e2503c');
      break;}
    case'buoy':{
      const by=Math.round(Math.sin(T*2+d.seed*9)*1.5);
      ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,y+1,8,3,0,0,6.283);ctx.stroke();
      R(x-3,y-9+by,6,3,'#e2503c');R(x-3,y-6+by,6,3,'#f4f1e8');R(x-3,y-3+by,6,3,'#e2503c');
      break;}
    case'boat':{
      /* barco em visao 3/4 (modelo no js/50): costado, conves, cabine e mastro, balancando; a bandeirinha tremula */
      const bo=Math.round(Math.sin(T*1.5+d.seed*9)*1.5),cy=y-1+bo;
      ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,y+1,29,10+Math.sin(T*2)*.6,0,0,6.283);ctx.stroke();   // marolinha
      boxShadow(x-24,cy-6,48,13,8);
      groundShadowBatch([[x+15,cy+1,22,1,6,.3]],.8);   // sombra do mastro
      OBJ34.boat(x,cy,d.seed<.5?0:1);
      R(x+15,cy-23,6+Math.round(Math.sin(T*3)*1),3,'#e2503c');   // bandeirinha no alto do mastro
      break;}
    case'searock':{
      shadow(x,y+2,12,3);
      R(x-9,y-8,18,9,'#5b5f66');R(x-6,y-13,12,6,'#74787f');R(x-3,y-13,4,2,'#8a8e95');
      R(x-12,y-1,24,2,'rgba(255,255,255,.65)');
      break;}
    case'sign':
      R(x-1,y-14,2,12,'#5a5a5a');R(x-1,y-14,1,12,'#7a7a7a');
      R(x-8,y-18,16,8,'#c05030');R(x-8,y-18,16,1,'#e07050');R(x+7,y-18,1,8,'#8a3a20');R(x-7,y-17,14,2,'#e8e8e8');R(x-6,y-13,10,1,'#e8e8e8');
      break;
    case'papers':
      R(x-4,y-2,8,3,'#f0f0e0');R(x-2,y-4,6,3,'#e0e0d0');R(x+1,y-1,4,2,'#f8f8e8');
      break;
    case'crate':{   // alguns caixotes vem empilhados ou destampados (sorteio pela semente do objeto)
      const v=((d.seed||0)*131.7)%1;
      FURN34.deco(v>=.85?'crate2':v<.25?'crateOpen':'crate',x,y);
      break;}
    case'hydrant':
      FURN34.deco('hydrant',x,y+1);
      break;
    case'cone':
      FURN34.deco('cone',x,y);
      break;
    // --- new forest ---
    case'bush2':
      shadow(x,y+2,7,3);
      R(x-7,y-5,14,6,'#1a5a2a');R(x-5,y-8,10,4,'#2a7a3a');R(x-3,y-10,6,3,'#3a8a4a');
      snowCap(x-6,y-5,12,3);
      break;
    case'flower_y':
      R(x-1,y-1,2,3,'#3a8a3a');
      R(x-3,y-5,2,2,'#e0c020');R(x+1,y-5,2,2,'#e0c020');
      R(x-1,y-7,2,2,'#e0c020');R(x-1,y-3,2,2,'#ffe040');
      break;
    case'tallgrass':
      for(let i=-3;i<=3;i+=2) R(x+i,y-6-Math.abs(i),1,7+Math.abs(i),'#4a8a3a');
      R(x-1,y-2,2,3,'#3a6a2a');
      break;
    case'berry':
      shadow(x,y+2,5,2);
      R(x-5,y-6,10,6,'#2a6a2a');R(x-4,y-8,8,3,'#3a8a3a');
      break;
    case'rock_moss':
      shadow(x,y+2,6,3);
      R(x-5,y-5,10,6,'#7a8a70');R(x-4,y-8,8,4,'#9aaa90');
      R(x-3,y-7,4,2,'#3a7a3a');R(x+1,y-5,3,2,'#2a6a2a');
      break;
    // --- new desert ---
    case'cactus_tall':
      R(x-2,y-22,5,24,'#3a7a3a');R(x-2,y-22,5,3,'#4a9a4a');
      R(x-8,y-14,6,3,'#3a7a3a');R(x-8,y-18,3,7,'#3a7a3a');
      R(x+3,y-16,6,3,'#3a7a3a');R(x+6,y-20,3,7,'#3a7a3a');
      R(x-1,y-10,1,1,'#e0c060');R(x+1,y-16,1,1,'#e0c060');
      break;
    case'drybush':
      shadow(x,y+2,6,2);
      R(x-5,y-5,10,5,'#8a7a4a');R(x-4,y-7,8,3,'#9a8a5a');
      R(x-6,y-4,3,2,'#6a5a30');R(x+3,y-5,3,2,'#6a5a30');
      break;
    case'sandrock':
      shadow(x,y+2,7,3);
      R(x-7,y-5,14,6,'#b09060');R(x-5,y-8,10,4,'#c8a878');R(x-3,y-10,6,3,'#d8b888');
      break;
    case'yucca':
      shadow(x,y+2,5,2);
      R(x-1,y-4,3,5,'#5a6a30');
      for(let i=0;i<5;i++){const a=-1.4+i*0.7;R(x+Math.round(Math.cos(a)*6),y-6+Math.round(Math.sin(a)*3),1,7,'#6a8a3a');}
      break;
    // --- new snow ---
    case'crystal':
      R(x-2,y-10,4,10,'#a0d8f0');R(x-3,y-12,6,3,'#c0e8f8');R(x-1,y-14,2,3,'#e0f4ff');
      R(x-4,y-6,2,5,'#90c8e0');R(x+2,y-7,2,6,'#90c8e0');
      break;
    case'frozen_log':
      shadow(x,y+2,8,3);OBJ34.shortLog(x,y,(d.seed*997)|0,true);
      break;
    case'ski':
      R(x-8,y-2,16,2,'#c0d0e0');R(x-7,y-4,3,3,'#a0b0c0');R(x+4,y-4,3,3,'#a0b0c0');
      break;
    // --- new city ---
    case'dumpster':
      FURN34.deco('dumpster',x,y);
      break;
    case'graffiti':
      FURN34.deco('graffiti',x,y);
      break;
    case'barrier':
      FURN34.deco('barrier',x,y);
      break;
    case'mailbox':
      FURN34.deco('mailbox',x,y+2);
      break;
    case'bike':
      shadow(x,y+2,8,2);
      ctx.strokeStyle='#3a3a3a';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(x-5,y-3,3,0,6.283);ctx.stroke();
      ctx.beginPath();ctx.arc(x+5,y-3,3,0,6.283);ctx.stroke();
      R(x-4,y-6,8,1,'#5a5a5a');R(x-1,y-9,2,4,'#4a4a4a');
      break;
  }
}
function drawCampfire(c){
  const x=c.x,y=c.y;shadow(x,y+2,10,4);
  OBJ34.fireBack(x,y);   // cinzas, pedras de tras e lenha armada (visao 3/4, js/50)
  fogoChamas(x,y,c);   // chamas em camadas que afunilam e balancam (js/56)
  OBJ34.fireFront(x,y);   // as pedras da frente cobrem o pe das chamas
  if(dark>.1){ctx.fillStyle='rgba(255,120,30,'+(0.12*dark).toFixed(3)+')';ctx.beginPath();ctx.arc(x,y-4,52,0,6.283);ctx.fill();}
  if(weather==='rain'){ R(x-3,y-18,6,5,'rgba(90,90,90,.4)'); }
}
function drawCityRoads(vx0,vy0,vx1,vy1,pen){
  if(!pen) pen=R;
  const vr=[];
  for(const r of roads) if(!(r.x-8>vx1||r.x+r.w+8<vx0||r.y-8>vy1||r.y+r.h+8<vy0)) vr.push(r);
  const vi=cityInter.filter(q=>!(q.x-14>vx1||q.x+q.w+14<vx0||q.y-14>vy1||q.y+q.h+14<vy0));
  for(const r of vr){ // calçadas
    if(r.vert){pen(r.x-8,r.y,8,r.h,'#7c7f84');pen(r.x+r.w,r.y,8,r.h,'#7c7f84');}
    else{pen(r.x,r.y-8,r.w,8,'#7c7f84');pen(r.x,r.y+r.h,r.w,8,'#7c7f84');}
  }
  for(const r of vr) pen(r.x,r.y,r.w,r.h,'#3a3a40'); // asfalto (cruzamentos ficam limpos)
  const inI=(px,py,w,h)=>{for(const q of vi)if(px+w>q.x-2&&px<q.x+q.w+2&&py+h>q.y-2&&py<q.y+q.h+2)return true;return false;};
  for(const r of vr){ // faixa central tracejada, sem atravessar cruzamentos
    if(!r.vert){
      const cy=r.y+Math.floor(r.h/2)-1, a=Math.max(r.x+6,Math.floor(vx0)), b=Math.min(r.x+r.w-6,vx1);
      for(let x=r.x+Math.floor((a-r.x)/20)*20;x<b;x+=20){ if(x<r.x+6||inI(x,cy,11,2))continue; pen(x,cy,11,2,r.main?'#e0c040':'#c0c050'); }
    } else {
      const cx=r.x+Math.floor(r.w/2)-1, a=Math.max(r.y+6,Math.floor(vy0)), b=Math.min(r.y+r.h-6,vy1);
      for(let y=r.y+Math.floor((a-r.y)/20)*20;y<b;y+=20){ if(y<r.y+6||inI(cx,y,2,11))continue; pen(cx,y,2,11,r.main?'#e0c040':'#c0c050'); }
    }
  }
  for(const q of vi){ // faixas de pedestres nos 4 lados de cada cruzamento
    for(let k=3;k<q.w-3;k+=6){ pen(q.x+k,q.y-11,3,8,'#cfcfcf'); pen(q.x+k,q.y+q.h+3,3,8,'#cfcfcf'); }
    for(let k=3;k<q.h-3;k+=6){ pen(q.x-11,q.y+k,8,3,'#cfcfcf'); pen(q.x+q.w+3,q.y+k,8,3,'#cfcfcf'); }
  }
  if(cityLayout>=7&&window.cityRuaGasto)cityRuaGasto(vr,vi,pen,vx0,vy0,vx1,vy1);   // desgaste, mato e lixo da rua (js/68), junto do cache do piso
}
/* os veiculos sao desenhados em visao 3/4 pelo js/49-veiculo-34.js; aqui fica so quem esta no volante */
function vehDriverLook(v){
  if(P&&P.inVehicle===v&&!imPassenger())return myLook();
  if(v.driverId){const rp=remotePlayers[v.driverId];if(rp&&rp.alive!==false)return remoteLook(rp);}
  return null;
}
/* helicóptero militar caído em visão 3/4 (modelo no js/50): nariz para a esquerda, cauda para a direita.
   A caixa de colisão continua a mesma (70 x 32); pás e destroços ficam só de enfeite. A sombra fica no chão (drawPlaneGround) e o corpo entra na
   ordem de profundidade (js/14), para quem passa atrás ficar encoberto. */
function drawPlaneGround(p){
  const x=p.x,y=p.y;
  ctx.fillStyle=SUN.fs;ctx.beginPath();
  boxShadowPath(x-28,y-4,38,13,19);   // cabine e motor
  boxShadowPath(x+10,y+1,28,4,14);    // cauda
  ctx.fill();
}
function drawPlane(p){
  const x=Math.round(p.x),y=Math.round(p.y);
  OBJ34.heli(x,y);
  // fogo baixo e fumaça subindo do motor
  if(Math.sin(T*9)>-.2){R(x+4,y-25,3,3,'#e8842a');R(x+5,y-26,2,2,'#ffd84a');}
  if(Math.sin(T*7+1.3)>.1){R(x+8,y-23,2,2,'#e8842a');}
  const sa=ctx.globalAlpha;
  for(let k=0;k<4;k++){
    const ph=((T*.6+k*.25)%1);
    ctx.globalAlpha=sa*.85*(1-ph);
    R(x+6+Math.sin(T*2+k)*3+ph*6,y-28-ph*26,5+ph*5|0,5+ph*5|0,'#3a3a3c');
  }
  ctx.globalAlpha=sa;
}
/* ============ O OBSERVADOR (só na Floresta) ============
   Uma figura alta e sem rosto, parada em algum ponto da floresta à noite. O jogador a encontra ao andar (ela nunca surge do nada na frente dele).
   Não anda: teleporta, e só quando ninguém está olhando ou depois de ser observada por um bom tempo.
   Não ataca, não pode ser atacado e os zumbis o ignoram. Se o jogador tenta chegar perto, ele some.
   Cada jogador tem o seu próprio (não é sincronizado no multiplayer). Aparece de forma rara. */
const OBS={on:false,vis:false,x:0,y:0,alpha:1,life:0,view:0,seenTot:0,look:12,dist:0,glitch:0,cd:480,_t:0,drone:null};
function obsStopDrone(){
  const d=OBS.drone;OBS.drone=null;if(!d||!AC)return;
  try{const t=AC.currentTime;d.g.gain.cancelScheduledValues(t);d.g.gain.setValueAtTime(Math.max(.0001,d.g.gain.value),t);d.g.gain.linearRampToValueAtTime(.0001,t+1.2);  }catch(e){}
  for(const o of d.os){try{o.stop(AC.currentTime+1.3);}catch(e){}}   // cada oscilador separado: um erro nao deixa os outros tocando
  setTimeout(()=>{try{d.g.disconnect();}catch(e){}},1600);
}
function obsStartDrone(){
  if(!AC||OBS.drone)return;
  const vol=volFor('amb');if(vol<=0)return;
  try{
    const t=AC.currentTime,g=AC.createGain(),lp=AC.createBiquadFilter();
    lp.type='lowpass';lp.frequency.value=420;
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.09*vol,t+3);
    const os=[];
    for(const [hz,v] of [[49,1],[51.3,.8],[98.5,.25]]){const o=AC.createOscillator(),og=AC.createGain();o.type='sine';o.frequency.value=hz;og.gain.value=v;o.connect(og);og.connect(lp);o.start(t);os.push(o);}
    const hi=AC.createOscillator(),hg=AC.createGain();hi.type='sine';hi.frequency.value=3900;hg.gain.value=.012;hi.connect(hg);hg.connect(g);hi.start(t);os.push(hi); // zumbido agudo, quase inaudível
    lp.connect(g);g.connect(AOUT);
    OBS.drone={g,os};
  }catch(e){}
}
function obsStatic(big){
  if(!AC||!nbuf)return;const vol=volFor('sfx');if(vol<=0)return;
  try{const t=AC.currentTime;
    gunNoise(t,big?.22:.14,'bandpass',2400,.5,.05*vol);
    gunNoise(t,big?.2:.12,'highpass',5200,.7,.025*vol);
    gunTone(t,.18,'sine',70,42,.07*vol);
  }catch(e){}
}
function obsSpotOk(x,y){return !(x<60||y<60||x>WW-60||y>WH-60||solidPoint(x,y,10)||bldAt(x,y)||pointInLake(x,y));}
/* ponto à vista (dentro da tela) a uma distância entre lo e hi do jogador */
function obsPickSpot(lo,hi){
  const hw=W/(2*Z)-16,hh=H/(2*Z)-26;
  for(let k=0;k<60;k++){
    const a=Math.random()*6.283,d=lo+Math.random()*(hi-lo);
    const x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d*.85;
    if(Math.abs(x-P.x)>hw||Math.abs(y-P.y)>hh)continue;
    if(!obsSpotOk(x,y)||Math.hypot(x-P.x,y-P.y)<lo)continue;
    return {x:Math.round(x),y:Math.round(y)};
  }
  return null;
}
/* ponto FORA da tela, de preferência na direção em que o jogador anda: ele é encontrado, não aparece do nada */
function obsPickAhead(){
  const hw=W/(2*Z)+28,hh=H/(2*Z)+34,base=P.moving?P.face:Math.random()*6.283;
  for(let k=0;k<80;k++){
    const a=base+(Math.random()-.5)*(P.moving?1.5:6.283),d=260+Math.random()*150;
    const x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d;
    if(Math.abs(x-P.x)<hw&&Math.abs(y-P.y)<hh)continue;       // tem que estar fora da tela
    if(!obsSpotOk(x,y))continue;
    return {x:Math.round(x),y:Math.round(y)};
  }
  return null;
}
function obsOnScreen(){return Math.abs(OBS.x-P.x)<W/(2*Z)&&Math.abs(OBS.y-P.y)<H/(2*Z)+8;}
function obsVanish(){
  if(!OBS.on)return;
  const vis=OBS.vis;
  OBS.on=false;OBS.vis=false;OBS.cd=900+Math.random()*700;
  if(vis){OBS.glitch=.4;obsStatic(true);}
  obsStopDrone();
}
function observerReset(){OBS.on=false;OBS.vis=false;OBS.alpha=1;OBS.glitch=0;OBS.cd=480+Math.random()*320;obsStopDrone();}
function updateObserver(dt){
  if(OBS._t>T+.5)observerReset();OBS._t=T;
  if(!OBS.on&&OBS.drone)obsStopDrone();   // seguranca: sem observador em cena nunca fica zumbido tocando
  if(OBS.glitch>0)OBS.glitch=Math.max(0,OBS.glitch-dt);
  if(!P||P.dead||state!=='play'){OBS.on=false;OBS.vis=false;obsStopDrone();return;}
  if(!OBS.on){
    OBS.cd-=dt;
    if(OBS.cd>0)return;
    if(!P.inside&&!P.inVehicle&&Math.random()<.3){
      const sp=obsPickAhead();
      if(sp){OBS.on=true;OBS.vis=false;OBS.x=sp.x;OBS.y=sp.y;OBS.alpha=1;OBS.life=150+Math.random()*110;OBS.view=0;OBS.seenTot=0;OBS.look=10+Math.random()*6;return;}
    }
    OBS.cd=60+Math.random()*60;return;
  }
  OBS.life-=dt;
  OBS.dist=Math.hypot(OBS.x-P.x,OBS.y-P.y);
  const onS=!P.inside&&obsOnScreen();
  if(OBS.dist<98&&onS){obsVanish();return;}                     // chegou perto: some
  if(P.inside||P.inVehicle){ if(onS)obsVanish(); else{OBS.on=false;OBS.vis=false;obsStopDrone();} return; }
  if(onS){
    if(!OBS.vis){OBS.vis=true;OBS.view=0;obsStartDrone();}      // acabou de ser avistado
    OBS.view+=dt;OBS.seenTot+=dt;
    if(OBS.view>=OBS.look){                                       // olhou tempo demais: teleporta para um pouco mais perto
      const lo=Math.max(106,OBS.dist-28),sp=obsPickSpot(lo,Math.max(lo+16,OBS.dist+6));
      if(sp){OBS.x=sp.x;OBS.y=sp.y;OBS.glitch=.3;obsStatic(false);}
      OBS.view=0;OBS.look=10+Math.random()*8;
    }
    if(OBS.seenTot>55){obsVanish();return;}
  }else{
    if(OBS.vis){OBS.vis=false;obsStopDrone();}                  // saiu da tela: fica parado lá
    if(OBS.life<=0){OBS.on=false;obsStopDrone();OBS.cd=900+Math.random()*700;return;}   // ficou para trás: sai de cena sem ninguém ver
    if(OBS.dist>520){const sp=obsPickAhead();if(sp){OBS.x=sp.x;OBS.y=sp.y;}} // o jogador se afastou: ele reaparece à frente, fora da tela
  }
}


/* ============ DORMIR (camas, camas de casal e barraca) ============
   Só à noite (dark>=.5). Em dupla, a noite só passa quando TODOS os jogadores vivos estão deitados (o Host decide e avisa o convidado).
   Ao amanhecer: vida e energia recuperam, fome e sede caem um pouco e o clima abre. Não dá para dormir sangrando, com fome/sede demais ou com zumbi por perto. */
const SLC={t:0,b:1,l:2,r:3},SLI=['t','b','l','r'],SLEEP_BED={bed:1,bed2:2,bunk:1,mattress:1};
const SLP={fade:0,total:1,asleep:1};
function nearTent(x,y,r){for(const t of tents)if(Math.hypot(t.x-x,t.y-y)<r)return true;return false;}
function tentSlots(t){return [{x:t.x-5,y:t.y-2,s:'t',hx:0,hy:-4,tent:1},{x:t.x+5,y:t.y-2,s:'t',hx:0,hy:-4,tent:1}];}
function bedSlots(f){
  const n=SLEEP_BED[f.k],out=[],horiz=(f.s==='t'||f.s==='b');
  for(let i=0;i<n;i++){
    const fr=n===1?.5:(i+.5)/n;let x,y,hx=0,hy=0;
    if(horiz){x=f.x+f.w*fr;y=f.y+f.h/2;hy=f.s==='t'?-(f.h/2-4):(f.h/2-4);}
    else{y=f.y+f.h*fr;x=f.x+f.w/2;hx=f.s==='l'?-(f.w/2-4):(f.w/2-4);}
    out.push({x:Math.round(x),y:Math.round(y),s:f.s,hx:Math.round(hx),hy:Math.round(hy)});
  }
  return out;
}
function slotTaken(sl){
  for(const id in remotePlayers){const rp=remotePlayers[id];if(rp&&rp.sl&&rp.alive!==false&&Math.hypot(rp.x-sl.x,rp.y-sl.y)<7)return true;}
  return false;
}
function findSleepSpot(){
  if(!P||P.dead||P.inVehicle)return null;
  let best=null,bd=1e9;
  const b=P.inside;
  if(b&&b.furn)for(const f of b.furn){
    if(!SLEEP_BED[f.k])continue;
    const dx=Math.max(f.x-P.x,0,P.x-f.x-f.w),dy=Math.max(f.y-P.y,0,P.y-f.y-f.h),d=Math.hypot(dx,dy);
    if(d<22&&d<bd&&!wallBlocks(P.x,P.y,clamp(P.x,f.x,f.x+f.w),clamp(P.y,f.y,f.y+f.h))){bd=d;best={ref:f,slots:bedSlots(f)};}   // sem atravessar parede para deitar
  }
  for(const t of tents){const d=Math.hypot(t.x-P.x,t.y-P.y);if(d<40&&d<bd){bd=d;best={ref:t,slots:tentSlots(t),tent:true};}}
  if(!b&&window.bedList)for(const f of bedList()){   // cama montada pelo jogador
    const dx=Math.max(f.x-P.x,0,P.x-f.x-f.w),dy=Math.max(f.y-P.y,0,P.y-f.y-f.h),d=Math.hypot(dx,dy);
    if(d<22&&d<bd&&!wallBlocks(P.x,P.y,clamp(P.x,f.x,f.x+f.w),clamp(P.y,f.y,f.y+f.h))){bd=d;best={ref:f,slots:bedSlots(f)};}
  }
  if(!best)return null;
  const free=best.slots.filter(sl=>!slotTaken(sl));
  if(!free.length){best.full=true;return best;}
  free.sort((a,c)=>Math.hypot(a.x-P.x,a.y-P.y)-Math.hypot(c.x-P.x,c.y-P.y));
  best.slot=free[0];
  return best;
}
function sleepBlock(){
  if(window.luaSangue&&luaSangue.sono())return 'A lua de sangue não deixa você dormir';   // das 18h as 06h da noite da lua (js/65)
  if(dark<.5)return 'Você só consegue dormir à noite';
  if(P.bleed)return 'Estanque o sangramento antes de dormir';
  if(P.food<15)return 'Fome demais para dormir';
  if(P.water<15)return 'Sede demais para dormir';
  // zumbi perto so bloqueia se te enxerga ou esta no mesmo predio: do outro lado da parede, com a porta fechada, da para dormir
  if(!P.tw)for(const z of zombies)if(!z.dead&&Math.hypot(z.x-P.x,z.y-P.y)<150&&(losClear(z.x,z.y,P.x,P.y)||(P.inside&&bldAt(z.x,z.y)===P.inside)))return 'Há zumbis por perto';   // no alto do posto de vigia eles nao chegam
  if(GH.on)return 'Algo não está certo aqui...';
  return null;
}
function trySleep(sp){
  if(sp.full){toast('Esta cama já está ocupada');return;}
  const why=sleepBlock();
  if(why){toast(why);beep(150,.1,'square',.04);return;}
  const sl=sp.slot;
  if(P.fish)cancelFishing();
  P.sleeping={s:sl.s,hx:sl.hx,hy:sl.hy,tent:!!sp.tent,ref:sp.ref,x:sl.x,y:sl.y,t:0};
  P.x=sl.x;P.y=sl.y;P.moving=false;P.sprint=false;atkHeld=false;sprintHeld=false;
  beep(300,.15,'sine',.03,-60);
}
function wakeSpotOk(x,y){
  const b=P.inside;
  if(b){
    if(x<b.x+8||x>b.x+b.w-8||y<b.y+8||y>b.y+b.h-8)return false;
    for(const f of b.furn)if(x>f.x-4&&x<f.x+f.w+4&&y>f.y-4&&y<f.y+f.h+4)return false;
    for(const w of b.walls)if(x>w.x-4&&x<w.x+w.w+4&&y>w.y-4&&y<w.y+w.h+4)return false;
    return true;
  }
  return !solidPoint(x,y,10);
}
function wakeUp(quiet){
  const sl=P&&P.sleeping;if(!sl)return;
  P.sleeping=null;
  let c=[];
  if(sl.tent){const t=sl.ref,sx=sl.x<t.x?-1:1;c=[[t.x+sx*10,t.y+22],[t.x+sx*10,t.y+32],[t.x+sx*32,t.y+8],[t.x-sx*10,t.y+24]];}
  else{
    const f=sl.ref,o=9,m={t:[sl.x,f.y+f.h+o],b:[sl.x,f.y-o],l:[f.x+f.w+o,sl.y],r:[f.x-o,sl.y]}[sl.s];
    c=[m,[f.x+f.w+o,f.y+f.h/2],[f.x-o,f.y+f.h/2],[f.x+f.w/2,f.y+f.h+o],[f.x+f.w/2,f.y-o]];
  }
  const tor=P.tw&&window.towerFree;if(tor)c=towerWakeCands(sl);   // cama do posto de vigia (js/36)
  for(const q of c)if((tor?towerFree(q[0],q[1]):wakeSpotOk(q[0],q[1]))&&!(!tor&&window.wallBlocks&&wallBlocks(sl.x,sl.y,q[0],q[1]))){P.x=q[0];P.y=q[1];break;}   // sem acordar do outro lado de uma parede
  if(!quiet)beep(400,.08,'sine',.03,60);
}
function sleepTick(dt){
  P.moving=false;P.sprint=false;
  survivalTick(dt);
  if(P.dead)return;
  P.stam=Math.min(P._scap||100,P.stam+30*dt);
  if(joy.active&&Math.hypot(joy.x,joy.y)>.45)wakeUp(false);
}
function sleepUpdate(dt){
  if(!P||P.dead||!P.sleeping){SLP.fade=Math.max(0,SLP.fade-dt*1.5);return;}
  const sl=P.sleeping;sl.t+=dt;SLP.fade=Math.min(1,sl.t/1.4);
  if(dark<.45){wakeUp(true);return;}
  let others=0,asleep=0,ready=true;
  if(MP.active&&MP.conn&&MP.conn.open&&!(MP.isHost&&MP.guestAway)){
    const now=performance.now();
    for(const id in remotePlayers){
      const rp=remotePlayers[id];if(!rp||rp.alive===false)continue;
      others++;if(rp.sl){asleep++;if(now-(rp.slT||0)<1300)ready=false;}
    }
  }
  SLP.total=others+1;SLP.asleep=asleep+1;
  if(sl.t<1.5)return;
  if(others===0){sleepDo();return;}
  if(MP.isHost&&asleep===others&&ready)sleepDo();   // todos deitados: o Host passa a noite
}
function sleepDo(){
  const hr=START_HOUR+T/DAY_SECONDS*24,h24=hr%24;
  let target=Math.floor(hr/24)*24+6;if(h24>=6)target+=24;
  const nT=(target-START_HOUR)/24*DAY_SECONDS;
  weatherAdvance(nT-T);   // o clima nao depende do sono: segue o relogio, como se o jogador tivesse ficado acordado
  const who=[P];for(const id in remotePlayers){const r=remotePlayers[id];if(r&&r.alive!==false)who.push(r);}
  zombies=zombies.filter(z=>z.dead||who.some(k=>Math.hypot(k.x-z.x,k.y-z.y)<380));   // os que estavam longe sumiram durante a noite
  if(MP.active&&MP.isHost)sendEvt('sleepSkip',{T:nT});
  sleepSkipApply(nT);
  if(MP.active&&MP.isHost&&MP.conn&&MP.conn.open){try{MP.conn.send(packSnapshot());}catch(e){}}
}
function sleepSkipApply(nT){
  const oldDay=day;
  const horas=Math.max(0,(nT-T)/DAY_SECONDS*24),f=clamp(horas/8,0,1);   // beneficio proporcional as horas dormidas: noite inteira (8h+) cheia, cochilinho no fim da madrugada quase nada
  if(nT>T){rgAccT+=nT-T;rgAccR+=nT-T;faunaRespT+=nT-T;}   // a noite dormida também conta para a regeneração do mapa e para a reposição da fauna
  T=nT;
  const hr=START_HOUR+T/DAY_SECONDS*24,nd=Math.floor(hr/24)+1;
  day=nd;update._lastDay=nd;dark=darkness(hr%24);
  if(nd>oldDay)dayAdvanced(nd-oldDay);
  const roofed=!!(P.sleeping&&P.sleeping.ref&&((P.sleeping.ref.k==='mattress'&&window.bedCovered&&bedCovered(P.sleeping.ref))||(P.tw===2&&P.sleeping.ref.k==='cot')));   // cama debaixo de telhado: dorme melhor
  P.hp=Math.min(100,P.hp+(roofed?35:22)*f);P.food=Math.max(8,P.food-10*f);P.water=Math.max(8,P.water-14*f);
  P.stam=100;P.exhausted=false;P.sick=Math.max(0,(P.sick||0)*(1-f));P.temp=(P.temp||0)*(1-.65*f);
  wakeUp(true);SLP.fade=1;
  beep(520,.12,'sine',.04,80);setTimeout(()=>beep(700,.14,'sine',.04),120);
}
function drawSleeper(x,y,sl,look){
  const hx=Math.round(x+sl.hx),hy=Math.round(y+sl.hy);
  const F=PERSONAGEM.figura(),Q=F.r;   // mesma luz e contorno do personagem de pe (PERSONAGEM, acima)
  Q(-3,-3,6,6,look.skin);Q(-3,-3,6,2,look.hair);Q(-2,1,4,1,'rgba(30,20,20,.45)');
  if(sl.s==='t')Q(-4,3,8,3,look.shirt);else if(sl.s==='b')Q(-4,-6,8,3,look.shirt);
  else if(sl.s==='l')Q(3,-4,3,8,look.shirt);else Q(-6,-4,3,8,look.shirt);
  F.cola(ctx,hx,hy);
  ctx.save();ctx.font='bold 7px "Courier New",monospace';ctx.textAlign='center';
  for(let i=0;i<3;i++){const ph=(T*.7+i*.33)%1;ctx.globalAlpha=Math.sin(ph*3.14)*.9;ctx.fillStyle='#e8e0cc';ctx.fillText('z',hx+6+ph*7,hy-5-ph*14);}
  ctx.restore();
}
function drawTent(t){
  /* barraca em visao 3/4 (modelo no js/50): duas aguas, a de oeste no sol, e a entrada virada para a camera. A sombra segue o sol.
     Os dormentes continuam sendo desenhados por cima, dentro da entrada. */
  const x=Math.round(t.x),y=Math.round(t.y);
  boxShadow(x-19,y-17,38,16,15);
  OBJ34.tent(x,y);
  if(P.sleeping&&P.sleeping.ref===t)drawSleeper(P.x,P.y,P.sleeping,myLook());
  for(const id in remotePlayers){const rp=remotePlayers[id];if(rp&&rp.sl&&rp.sl.tent&&rp.alive!==false&&Math.hypot(rp.x-t.x,rp.y-t.y)<40)drawSleeper(rp.x,rp.y,rp.sl,remoteLook(rp));}
}
function sleepFx(){
  if(!P||!(SLP.fade>.01))return;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle='rgba(2,3,14,'+(.95*SLP.fade).toFixed(3)+')';ctx.fillRect(0,0,W,H);
  if(P.sleeping&&SLP.fade>.55){
    ctx.globalAlpha=Math.min(1,(SLP.fade-.55)*2.5);ctx.textAlign='center';
    ctx.fillStyle='#E8E0CC';ctx.font='bold 20px "Courier New",monospace';ctx.fillText('Z z z',W/2,H/2-6+Math.sin(T*2)*3);
    ctx.fillStyle='#8DA568';ctx.font='bold 10px "Courier New",monospace';
    ctx.fillText(SLP.total>1?'Dormindo... '+SLP.asleep+'/'+SLP.total+(SLP.asleep<SLP.total?'  aguardando o parceiro':''):'Dormindo...',W/2,H/2+18);
    ctx.fillStyle='rgba(232,224,204,.65)';ctx.font='8px "Courier New",monospace';ctx.fillText('Use LEVANTAR para acordar',W/2,H/2+34);
  }
  ctx.restore();
}
function drawObserver(o){
  const x=Math.round(o.x),y=Math.round(o.y);
  let a=o.alpha;
  if(o.glitch>0)a*=Math.random()<.5?.35:1;
  else if(Math.sin(T*31+o.x)>.985)a*=.45;                        // tremida rara
  const sa=ctx.globalAlpha;ctx.globalAlpha=a;
  ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(x,y+1,6,2.5,0,0,6.283);ctx.fill();
  const tw=Math.sin(T*23)>.96?2:0,K='#0b0b0d',K2='#15151a';
  R(x-2,y-13,2,13,K);R(x+1,y-13,2,13,K);                           // pernas
  R(x-3,y-1,3,1,K);R(x+1,y-1,3,1,K);
  R(x-4+tw,y-26,8,14,K2);R(x-3+tw,y-25,6,12,K);                    // terno
  R(x-1+tw,y-26,2,6,'#d4d4d0');R(x+tw,y-24,1,9,'#5a0f12');         // camisa e gravata
  R(x-6+tw,y-25,2,19,K);R(x+4+tw,y-25,2,19,K);                     // braços longos
  R(x-6+tw,y-6,2,3,'#cfcfca');R(x+4+tw,y-6,2,3,'#cfcfca');         // mãos pálidas
  R(x-3+tw*2,y-34,6,9,'#ecece6');R(x+1+tw*2,y-34,2,9,'#cfcfca');   // cabeça sem rosto
  R(x-3+tw*2,y-34,6,1,'#f8f8f4');
  ctx.globalAlpha=sa;
}
function lakeShorePath(l, scale, c, sx, ox, oy){
  // Contorno orgânico único (não empilha círculos). Mesmo formato da colisão (lakeWobble).
  // c/sx/ox/oy: contexto e escala/offset opcionais (minimapa).
  c=c||ctx; sx=sx||1; ox=ox||0; oy=oy||0;
  const N=72, cx=l.cx, cy=l.cy, R0=l.r*(scale||1);
  c.beginPath();
  for(let i=0;i<=N;i++){
    const ang=i/N*6.283;
    const wobble=lakeWobble(l,ang);
    const px=(cx+Math.cos(ang)*R0*wobble)*sx+ox;
    const py=(cy+Math.sin(ang)*R0*wobble*0.92)*sx+oy; // levemente oval
    if(i===0) c.moveTo(px,py); else c.lineTo(px,py);
  }
  c.closePath();
}
function drawFountain(l){
  /* chafariz em visao 3/4: o tanque tem altura (costado de pedra na frente, agua rebaixada dentro da borda) e o pedestal sobe em camadas */
  const cx=Math.round(l.cx),cy=Math.round(l.cy),r=l.r,H=5,K=.92;
  const E=(rx,ry,col,yy)=>{ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(cx,yy===undefined?cy:yy,rx,ry,0,0,6.283);ctx.fill();};
  E(r*1.32,r*1.32*K,'#8a8c90');           // calçada de pedra
  E(r*1.24,r*1.24*K,'#6b6e74');
  const rx=r*1.14,ry=rx*K,top=cy-H;
  E(rx,ry,'#787a80');                                                                   // pe do tanque
  ctx.fillStyle='#8c8e94';ctx.fillRect(cx-rx,top,rx*2,H);                              // costado
  for(let i=1;i<9;i++){const a=i/9*Math.PI,x=cx-Math.cos(a)*rx,y=top+Math.sin(a)*ry;R(x,y+1,1,H-1,'#6a6c72');}   // juntas das pedras do costado
  ctx.fillStyle='rgba(255,255,255,.14)';ctx.fillRect(cx-rx,top,3,H);                    // luz a oeste
  ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(cx+rx-4,top,4,H);
  E(rx,ry,'#b4b6ba',top);                                                                // borda de cima
  const wx=r*.98,wy=wx*K;
  E(wx,wy,'#5f6268',top);                                                                // parede de dentro
  ctx.save();ctx.beginPath();ctx.ellipse(cx,top,wx,wy,0,0,6.283);ctx.clip();
  E(wx,wy,'#2a88b0',top+3);E(wx*.82,wy*.82,'#4ab0d0',top+3);                             // água, 3 px abaixo da borda
  ctx.strokeStyle='rgba(200,240,255,.35)';ctx.lineWidth=1;
  for(let k=0;k<2;k++){ctx.beginPath();ctx.ellipse(cx,top+3,r*(.5+.2*k)+Math.sin(T*2+k)*1.5,r*(.5+.2*k)*K,0,0,6.283);ctx.stroke();}
  ctx.restore();
  for(let i=0;i<8;i++){const a=i*.785;R(cx+Math.cos(a)*r*1.06-1,top+Math.sin(a)*r*1.06*K-1,3,2,'#9a9ca0');}  // pedras da borda
  ctx.lineWidth=1.5;ctx.strokeStyle='#d6d8dc';ctx.beginPath();ctx.ellipse(cx,top,rx-1,ry-1,0,.9*Math.PI,1.6*Math.PI);ctx.stroke();   // luz: borda clara a noroeste
  ctx.strokeStyle='#7a7c82';ctx.beginPath();ctx.ellipse(cx,top,rx-1,ry-1,0,-.15*Math.PI,.6*Math.PI);ctx.stroke();   // e escura a sudeste
  boxShadow(cx-5,cy-3,10,6,22);   // so o pedestal faz sombra, e ela cai sobre a agua e a calcada (que sao rasas)
  const drum=(rw,yb,h,side,lid)=>{   // tambor de pedra: costado e topo
    E(rw,rw*.5,side,yb);ctx.fillStyle=side;ctx.fillRect(cx-rw,yb-h,rw*2,h);
    ctx.fillStyle='rgba(255,255,255,.2)';ctx.fillRect(cx-rw,yb-h,2,h);ctx.fillStyle='rgba(0,0,0,.2)';ctx.fillRect(cx+rw-2,yb-h,2,h);
    E(rw,rw*.5,lid,yb-h);
  };
  drum(5,cy,9,'#8e9096','#c4c6ca');                         // pe do pedestal
  drum(9,cy-10,3,'#9a9ca2','#d0d2d6');E(7,3.2,'#4ab0d0',cy-13);   // bacia de cima, com agua
  drum(2.5,cy-13,6,'#a8aaae','#d8dade');
  for(let j=0;j<5;j++){                                                                // jatos de água
    const t=(T*1.6+j*.2)%1,a=(j-2)*.45;
    const px=cx+Math.sin(a)*t*16,py=cy-19-Math.sin(t*3.14)*10+t*t*14;
    R(Math.round(px),Math.round(py),2,2,'#d8f2ff');
  }
  R(cx-1,cy-25,2,6,'#bfe8ff');

}
function drawLake(l){
  if(l.fountain){drawFountain(l);return;}
  const frozen=!!l.frozen || selectedMap==='snow';
  const cx=l.cx, cy=l.cy, R0=l.r;
  // 1) Areia / lama da margem (anel externo)
  ctx.fillStyle=frozen?'#b8c8d4':(selectedMap==='forest'?'#6a7a48':(selectedMap==='desert'?'#d8c48e':'#7a6a4a'));
  lakeShorePath(l, 1.12);
  ctx.fill();
  // 2) Água principal com gradiente radial
  lakeShorePath(l, 1.0);
  const g=ctx.createRadialGradient(cx-R0*0.15,cy-R0*0.2,R0*0.1,cx,cy,R0*1.05);
  if(frozen){
    g.addColorStop(0,'#9ec8e0');g.addColorStop(0.45,'#6aa0c0');g.addColorStop(1,'#3a6a88');
  } else {
    g.addColorStop(0,'#4ab0d0');g.addColorStop(0.35,'#2a88b0');g.addColorStop(0.7,'#1a6088');g.addColorStop(1,'#0e3a58');
  }
  ctx.fillStyle=g;ctx.fill();
  // 3) Faixa de água rasa perto da margem
  ctx.strokeStyle=frozen?'rgba(220,240,255,.35)':'rgba(120,200,220,.28)';
  ctx.lineWidth=Math.max(4,R0*0.06);
  lakeShorePath(l, 0.97);ctx.stroke();
  // 4) Ondulações suaves (linhas, não círculos concêntricos)
  ctx.strokeStyle=frozen?'rgba(255,255,255,.2)':'rgba(180,230,255,.18)';
  ctx.lineWidth=1.5;
  if(frozen)drawIceCracks(l);
  else for(let k=0;k<3;k++){
    const yy=cy-R0*0.35+k*R0*0.28+Math.sin(T*1.2+k)*3;
    ctx.beginPath();
    for(let x=cx-R0*0.7;x<=cx+R0*0.7;x+=6){
      const dx=(x-cx)/R0;
      if(dx*dx>0.55) continue;
      const wave=Math.sin(x*0.08+T*2.5+k)*4 + Math.sin(x*0.03-T)*2;
      if(x===cx-R0*0.7) ctx.moveTo(x,yy+wave); else ctx.lineTo(x,yy+wave);
    }
    ctx.stroke();
  }
  // 5) Reflexo de luz
  ctx.fillStyle='rgba(255,255,255,'+(0.08+0.05*Math.sin(T*1.5)).toFixed(2)+')';
  ctx.beginPath();
  ctx.ellipse(cx-R0*0.2, cy-R0*0.25, R0*0.35, R0*0.12, -0.4, 0, 6.283);
  ctx.fill();
  lakeGlints(l);
  // 6) Ilhas (menos na floresta, onde a ilhota parecia uma vitoria-regia)
  if(l.islands&&selectedMap!=='forest')for(const isl of l.islands){
    ctx.fillStyle=frozen?'#d8e4ee':'#4a6a38';
    ctx.beginPath();ctx.ellipse(isl.x,isl.y,isl.r*1.1,isl.r*0.85,0.2,0,6.283);ctx.fill();
    if(!frozen){
      ctx.fillStyle='#5a8a48';ctx.beginPath();ctx.ellipse(isl.x-1,isl.y-1,isl.r*0.7,isl.r*0.55,0,0,6.283);ctx.fill();
      R(isl.x-1,isl.y-isl.r-3,2,5,'#5a3d22');R(isl.x-4,isl.y-isl.r-7,8,4,'#2a6a2a');
    } else {
      ctx.fillStyle='#eef4f8';ctx.beginPath();ctx.ellipse(isl.x,isl.y-1,isl.r*0.5,isl.r*0.35,0,0,6.283);ctx.fill();
    }
  }
  // 7a) Oásis: juncos na borda
  if(!frozen && selectedMap==='desert'){
    for(let i=0;i<14;i++){
      const ang=(i/14)*6.283+(cx%7)*0.1, rr=R0*(0.98+0.05*Math.sin(i*2.3));
      const px=cx+Math.cos(ang)*rr, py=cy+Math.sin(ang)*rr*0.92;
      ctx.fillStyle='#5a8a3a';R(px-1,py-6,2,6);R(px+1,py-5,2,5);
    }
  }
  // 7) Vegetação na beira (juncos / pedras) — só floresta
  if(!frozen && selectedMap==='forest'){
    const N=18;
    for(let i=0;i<N;i++){
      const ang=(i/N)*6.283 + (cx%7)*0.1;
      const rr=R0*(0.95+0.06*Math.sin(i*2.7));
      const px=cx+Math.cos(ang)*rr, py=cy+Math.sin(ang)*rr*0.92;
      if(i%3===0){
        ctx.fillStyle='#3a6a30';R(px-1,py-5,2,6);R(px-3,py-6,3,2);
      } else if(i%3===1){
        ctx.fillStyle='#6a6a68';ctx.beginPath();ctx.arc(px,py,2.2,0,6.283);ctx.fill();
      }
    }
  }
  // 8) Gelo rachado (neve)
  if(frozen&&l.frozen&&!l.fountain)drawIcePatch(l);
  if(frozen){
    ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1;
    for(let i=0;i<5;i++){
      const a=i*1.2+(cx%5);
      ctx.beginPath();
      ctx.moveTo(cx+Math.cos(a)*R0*0.2, cy+Math.sin(a)*R0*0.2);
      ctx.lineTo(cx+Math.cos(a)*R0*0.75, cy+Math.sin(a)*R0*0.7);
      ctx.stroke();
    }
  }
}
function drawItem(it,near){
  const x=Math.round(it.x),y=Math.round(it.y),b=Math.round(Math.sin(T*3+it.x));
  const _ic=ITEMS[it.t]&&ITEMS[it.t].e?pxCanvasLit(ITEMS[it.t].e):null;
  { const w=_ic?Math.min(_ic.width,14):8;boxShadow(x-(w>>1),y-1,w,2,4); }   // sombra do sol com o tamanho do icone (antes: elipse fixa de 8x4)
  if(_ic){ctx.imageSmoothingEnabled=false;const _s=Math.min(1,(it.t==='water'?11:it.t.startsWith('book_')?10:14)/_ic.height),_w=Math.round(_ic.width*_s),_h=Math.round(_ic.height*_s);ctx.drawImage(_ic,x-(_w>>1),y-_h+1+b,_w,_h);}
  else switch(it.t){
    case'food':R(x-3,y-6+b,6,6,'#c9772b');R(x-3,y-6+b,6,2,'#e8e8e8');break;
    case'fish':R(x-5,y-4+b,10,5,'#40a0e0');R(x+2,y-3+b,2,3,'#206090');break;
    case'cookedfish':R(x-5,y-4+b,10,5,'#c07840');R(x+2,y-3+b,2,3,'#804020');R(x-3,y-5+b,2,1,'#ffe0a0');break;
    case'meat':R(x-4,y-5+b,8,6,'#a04040');R(x-3,y-6+b,6,2,'#c06060');break;
    case'cookedmeat':R(x-4,y-5+b,8,6,'#8a4a28');R(x-3,y-6+b,6,2,'#c07040');R(x-2,y-4+b,2,1,'#ffe0a0');break;
    case'wood':R(x-5,y-3+b,10,4,'#8a5a2a');R(x-3,y-5+b,6,2,'#a07040');break;
    case'stone':R(x-4,y-5+b,8,7,'#9a9aa0');R(x-2,y-7+b,4,3,'#c0c0c8');break;
    case'water':R(x-2,y-8+b,4,2,'#dddddd');R(x-3,y-6+b,6,7,'#4aa3e8');break;
    case'cloth':R(x-5,y-5+b,10,6,'#c8924e');R(x-5,y-5+b,10,2,'#d9a066');R(x-3,y-3+b,6,1,'#8a5a2a');R(x+2,y-2+b,3,3,'#a8703a');R(x-5,y+1+b,2,1,'#5a3a24');R(x-1,y+1+b,2,1,'#5a3a24');R(x+3,y+1+b,2,1,'#5a3a24');break;
    case'bandage':R(x-4,y-5+b,8,5,'#f2f2f2');R(x-1,y-5+b,2,5,'#dd3333');break;
    case'medkit':R(x-5,y-7+b,10,7,'#f2f2f2');R(x-1,y-6+b,2,5,'#dd2222');break;
    case'ammo':R(x-4,y-5+b,8,5,'#c9a33a');break;
    case'pistol':R(x-5,y-5+b,9,3,'#8a8a8a');break;
    case'smg':R(x-5,y-4+b,10,3,'#4a4a4a');R(x+1,y-6+b,4,2,'#333');R(x-6,y-2+b,3,5,'#4a4a4a');break;
    case'shotgun':R(x-6,y-3+b,12,3,'#4a2a1a');R(x-1,y-2+b,5,2,'#333');R(x-6,y-1+b,3,3,'#4a2a1a');break;
    case'rifle':R(x-7,y-3+b,14,2,'#3a2a1a');R(x-3,y-5+b,4,3,'#444');R(x+5,y-3+b,3,2,'#666');break;
    case'bat':for(let i=0;i<9;i++)R(x-5+i,y-3+b-(i>>2),2,2,'#b07a40');break;
    case'axe':R(x-5,y-4+b,9,2,'#7a5430');R(x+1,y-8+b,4,5,'#9ab0c0');break;
    case'pickaxe':R(x-5,y-3+b,9,2,'#6a4a30');R(x-4,y-7+b,8,3,'#a8b8c4');break;
    case'gate':R(x-5,y-6+b,10,5,'#9a6a3a');R(x-4,y-5+b,8,3,'#7a5230');R(x-5,y-4+b,10,1,'#5a3c20');break;
    case'wall':R(x-5,y-7+b,10,7,'#9a6a3a');R(x-5,y-7+b,10,2,'#c79a62');for(let i=0;i<3;i++)R(x-3+i*3,y-5+b,1,5,'#5e3e22');break;
    case'door':R(x-4,y-7+b,8,7,'#7a5230');R(x-4,y-7+b,8,1,'#946238');R(x+1,y-4+b,2,2,'#e0c050');break;
    case'floor':R(x-5,y-5+b,10,5,'#a97c45');R(x-5,y-3+b,10,1,'#6a4a28');R(x-5,y-1+b,10,1,'#6a4a28');R(x-5,y-5+b,10,1,'#c79a62');break;
    case'mattress':R(x-5,y-6+b,10,7,'#4e3220');R(x-4,y-5+b,8,5,'#d6d2c4');R(x-4,y-5+b,3,5,'#f4f0e6');R(x-1,y-5+b,5,5,'#3a5a8a');break;
    case'log':R(x-6,y-6+b,12,6,'#2e2014');R(x-5,y-5+b,10,4,'#6b4a2e');R(x-5,y-5+b,10,1,'#8a6238');R(x-7,y-5+b,2,5,'#d9b27a');break;
    case'stash':R(x-5,y-6+b,10,7,'#4a2e1a');R(x-4,y-5+b,8,3,'#b07a3e');R(x-4,y-2+b,8,3,'#8a5a2a');R(x-3,y-5+b,1,6,'#6a7280');R(x+2,y-5+b,1,6,'#6a7280');R(x-1,y-3+b,2,2,'#ffd84a');break;
    case'roof':R(x-5,y-7+b,10,7,'#b44a3a');R(x-5,y-7+b,10,1,'#d9705c');for(let i=0;i<3;i++)R(x-5,y-5+b+i*2,10,1,'#7a2e24');break;
    case'fence':for(let i=0;i<4;i++){R(x-5+i*3,y-6+b,2,6,'#9a6a3a');}R(x-5,y-4+b,10,1,'#5a3c20');break;
    case'hoe':for(let i=0;i<10;i++)R(x-5+i,y-3+b-(i>>2),1,1,'#8a6a3a');R(x+3,y-7+b,4,3,'#c0c8d4');break;
    case'katana':R(x-7,y-3+b,4,2,'#222831');R(x-6,y-3+b,1,1,'#8a8468');R(x-3,y-5+b,1,6,'#222831');R(x-2,y-4+b,1,4,'#ffd84a');for(let i=0;i<9;i++){R(x-1+i,y-3+b,1,2,'#c0c8d4');R(x-1+i,y-2+b,1,1,'#f0ead8');}R(x+8,y-2+b,1,1,'#f0ead8');break;
    case'spear':for(let i=0;i<11;i++)R(x-5+i,y-3+b,1,1,'#8a6a3a');R(x+6,y-4+b,3,3,'#c0c8d4');break;
    case'fishingrod':for(let i=0;i<11;i++)R(x-5+i,y-2+b-(i>>2),1,1,'#8a6a3a');R(x-3,y-1+b,3,2,'#c0c0c8');R(x+5,y-5+b,1,3,'#e8e8e8');break;
    case'bow':R(x-4,y-7+b,2,10,'#8a5a2a');R(x-3,y-7+b,6,2,'#c0a070');R(x-3,y+1+b,6,2,'#c0a070');break;
    case'arrows':R(x-1,y-8+b,2,10,'#a08050');R(x-2,y-9+b,4,2,'#c0c0c8');break;
    default:R(x-3,y-3+b,6,6,'#888');break;
  }
  if(near){
    ctx.font='bold 7px "Courier New",monospace';ctx.textAlign='center';
    const nm=ITEMS[it.t]?ITEMS[it.t].n:'Item';
    ctx.fillStyle='#ffe27a';ctx.fillText(nm,x,y-13);
  }
}
/* ---- desenho dos interiores: o chão, os móveis e as paredes são pintados uma vez numa imagem pequena (barato no celular) ---- */
function floorDraw(c,r,ox,oy){
  const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x-ox),Math.round(y-oy),w,h);};
  const f=r.fl,sd=r.sd;
  if(f==='wood'){
    R(r.x,r.y,r.w,r.h,'#6a4e34');
    for(let row=0,y=r.y;y<r.y+r.h;y+=6,row++){
      R(r.x,y,r.w,1,'#573f29');
      for(let x=r.x+((row*17+sd)%23);x<r.x+r.w;x+=23)R(x,y,1,Math.min(6,r.y+r.h-y),'#573f29');
    }
  }else if(f==='tile'||f==='tile2'){
    const a=f==='tile'?'#a6acb2':'#cdd5db',b=f==='tile'?'#9aa1a8':'#bfc9d0';
    for(let y=r.y;y<r.y+r.h;y+=8)for(let x=r.x;x<r.x+r.w;x+=8)R(x,y,Math.min(8,r.x+r.w-x),Math.min(8,r.y+r.h-y),(((x-r.x)>>3)+((y-r.y)>>3))&1?a:b);
  }else if(f==='carpet'||f==='carpet2'){
    R(r.x,r.y,r.w,r.h,f==='carpet'?'#4a5468':'#5a3a44');
    for(let i=0;i<r.w*r.h/40;i++){const x=r.x+((i*53+sd)%r.w),y=r.y+((i*31+sd*7)%r.h);R(x,y,1,1,f==='carpet'?'#414b5f':'#4e3039');}
  }else if(f==='straw'){
    R(r.x,r.y,r.w,r.h,'#9a8548');
    for(let i=0;i<r.w*r.h/18;i++){const x=r.x+((i*47+sd)%r.w),y=r.y+((i*29+sd*3)%r.h);R(x,y,3,1,i%2?'#b09a58':'#86733c');}
  }else{ // concreto
    R(r.x,r.y,r.w,r.h,f==='conc2'?'#4c4c52':'#66666a');
    for(let i=0;i<r.w*r.h/90;i++){const x=r.x+((i*61+sd)%r.w),y=r.y+((i*37+sd*5)%r.h);R(x,y,2,2,f==='conc2'?'#43434a':'#5d5d62');}
  }
}
function furnDraw(c,f,ox,oy){
  const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x-ox),Math.round(y-oy),w,h);};
  const x=f.x,y=f.y,w=f.w,h=f.h,sd=f.sd,long=w>=h;
  const back=(col,th)=>{if(f.s==='t')R(x,y,w,th,col);else if(f.s==='b')R(x,y+h-th,w,th,col);else if(f.s==='l')R(x,y,th,h,col);else R(x+w-th,y,th,h,col);};
  R(x+1,y+h,w,2,'rgba(0,0,0,.30)');
  const cols=['#3a5a8a','#8a3a3a','#3a7a5a','#7a5a8a','#8a6a2a'];
  switch(f.k){
    case 'couch':R(x,y,w,h,'#6e3636');R(x+1,y+1,w-2,h-2,'#93504c');back('#5a2a2a',3);if(long)R(x+w/2,y+3,1,h-4,'#6e3636');else R(x+3,y+h/2,w-4,1,'#6e3636');break;
    case 'tv':R(x,y,w,h,'#1c2026');R(x+1,y+1,w-2,h-3,'#33506b');R(x+2,y+2,3,1,'#7aa0c0');break;
    case 'table':R(x,y,w,h,'#5e4026');R(x+1,y+1,w-2,h-2,'#8c6a42');R(x+3,y+2,4,2,'#ddd5c4');if(w>10&&h>8)R(x+w-8,y+h-5,4,2,'#ddd5c4');break;
    case 'bed':R(x,y,w,h,'#4e3220');R(x+1,y+1,w-2,h-2,'#d6d2c4');{const bc=cols[sd%cols.length];
      if(f.s==='t'){R(x+1,y+8,w-2,h-9,bc);R(x+2,y+2,w-4,5,'#f4f0e6');}
      else if(f.s==='b'){R(x+1,y+1,w-2,h-9,bc);R(x+2,y+h-7,w-4,5,'#f4f0e6');}
      else if(f.s==='l'){R(x+8,y+1,w-9,h-2,bc);R(x+2,y+2,5,h-4,'#f4f0e6');}
      else{R(x+1,y+1,w-9,h-2,bc);R(x+w-7,y+2,5,h-4,'#f4f0e6');}}break;
    case 'bed2':R(x,y,w,h,'#4e3220');R(x+1,y+1,w-2,h-2,'#d6d2c4');{const bc=cols[sd%cols.length],hw=(w-6)>>1,hh=(h-6)>>1;
      if(f.s==='t'){R(x+1,y+8,w-2,h-9,bc);R(x+2,y+2,hw,5,'#f4f0e6');R(x+w-2-hw,y+2,hw,5,'#f4f0e6');R(x+w/2,y+8,1,h-9,'rgba(0,0,0,.18)');}
      else if(f.s==='b'){R(x+1,y+1,w-2,h-9,bc);R(x+2,y+h-7,hw,5,'#f4f0e6');R(x+w-2-hw,y+h-7,hw,5,'#f4f0e6');R(x+w/2,y+1,1,h-9,'rgba(0,0,0,.18)');}
      else if(f.s==='l'){R(x+8,y+1,w-9,h-2,bc);R(x+2,y+2,5,hh,'#f4f0e6');R(x+2,y+h-2-hh,5,hh,'#f4f0e6');R(x+8,y+h/2,w-9,1,'rgba(0,0,0,.18)');}
      else{R(x+1,y+1,w-9,h-2,bc);R(x+w-7,y+2,5,hh,'#f4f0e6');R(x+w-7,y+h-2-hh,5,hh,'#f4f0e6');R(x+1,y+h/2,w-9,1,'rgba(0,0,0,.18)');}}break;
    case 'wardrobe':R(x,y,w,h,'#5a3e26');R(x+1,y+1,w-2,h-2,'#7a583a');if(long){R(x+w/2,y+1,1,h-2,'#4a321e');R(x+w/2-2,y+h/2,1,2,'#d8b860');R(x+w/2+2,y+h/2,1,2,'#d8b860');}else{R(x+1,y+h/2,w-2,1,'#4a321e');}break;
    case 'nightstand':R(x,y,w,h,'#5a3e26');R(x+1,y+1,w-2,h-2,'#80603c');R(x+w/2-1,y+h/2-1,2,2,'#f0d070');break;
    case 'shelf':case 'aisle':{R(x,y,w,h,'#4e3622');R(x+1,y+1,w-2,h-2,'#6e4e30');
      const sc=['#c04a3a','#d8b040','#4a8ac0','#5aa05a','#d8d0c0'];
      if(long){for(let i=0;i<w-3;i+=3)R(x+2+i,y+2,2,Math.min(3,h-4),sc[(i/3+sd)%5|0]);}
      else{for(let i=0;i<h-3;i+=3)R(x+2,y+2+i,Math.min(3,w-4),2,sc[(i/3+sd)%5|0]);}break;}
    case 'counter':R(x,y,w,h,'#5a5f66');R(x+1,y+1,w-2,h-2,'#8c929a');back('#6c7279',2);if(long)R(x+w-8,y+2,5,4,'#2a2e34');else R(x+2,y+h-8,4,5,'#2a2e34');break;
    case 'fridge':R(x,y,w,h,'#aab2ba');R(x+1,y+1,w-2,h-2,'#e6eaee');R(x+w-3,y+2,1,4,'#6a7076');R(x+1,y+h/2,w-2,1,'#aab2ba');break;
    case 'stove':R(x,y,w,h,'#2a2e34');R(x+1,y+1,w-2,h-2,'#454a52');R(x+2,y+2,3,3,'#1a1c20');R(x+w-5,y+2,3,3,'#1a1c20');R(x+2,y+h-5,3,3,'#1a1c20');R(x+w-5,y+h-5,3,3,'#1a1c20');break;
    case 'desk':R(x,y,w,h,'#5a4228');R(x+1,y+1,w-2,h-2,'#7e6040');R(x+3,y+2,6,4,'#1c2026');R(x+4,y+3,4,2,'#4a80a0');R(x+w-8,y+h-5,5,3,'#e8e4d8');break;
    case 'locker':R(x,y,w,h,'#3c5068');R(x+1,y+1,w-2,h-2,'#5a7690');if(long){for(let i=4;i<w-2;i+=5){R(x+i,y+1,1,h-2,'#3c5068');}}else{for(let i=4;i<h-2;i+=5)R(x+1,y+i,w-2,1,'#3c5068');}break;
    case 'crate':R(x,y,w,h,'#6e5228');R(x+1,y+1,w-2,h-2,'#a07c40');R(x+1,y+h/2,w-2,1,'#6e5228');R(x+w/2,y+1,1,h-2,'#6e5228');break;
    case 'barrel':R(x,y+1,w,h-1,'#3e3a30');R(x+1,y,w-2,h,'#5e5848');R(x+1,y+3,w-2,1,'#34302a');R(x+1,y+h-4,w-2,1,'#34302a');break;
    case 'bench':R(x,y,w,h,'#4e3a26');R(x+1,y+1,w-2,h-2,'#7a6448');break;
    case 'medbed':R(x,y,w,h,'#8a929a');R(x+1,y+1,w-2,h-2,'#e8ecef');if(f.s==='t')R(x+1,y+7,w-2,h-8,'#6a9ac0');else if(f.s==='b')R(x+1,y+1,w-2,h-8,'#6a9ac0');else if(f.s==='l')R(x+7,y+1,w-8,h-2,'#6a9ac0');else R(x+1,y+1,w-8,h-2,'#6a9ac0');break;
    case 'medcab':R(x,y,w,h,'#9aa2aa');R(x+1,y+1,w-2,h-2,'#eef1f3');{const cx=x+w/2,cy=y+h/2;R(cx-1,cy-3,2,6,'#d83a3a');R(cx-3,cy-1,6,2,'#d83a3a');}break;
    case 'bunk':R(x,y,w,h,'#3e4636');R(x+1,y+1,w-2,h-2,'#66765a');if(f.s==='t')R(x+2,y+2,w-4,4,'#c8c4b0');else if(f.s==='b')R(x+2,y+h-6,w-4,4,'#c8c4b0');else if(f.s==='l')R(x+2,y+2,4,h-4,'#c8c4b0');else R(x+w-6,y+2,4,h-4,'#c8c4b0');break;
    case 'rack':R(x,y,w,h,'#2e3238');R(x+1,y+1,w-2,h-2,'#4a4f58');if(long){for(let i=3;i<w-4;i+=6)R(x+i,y+2,4,1,'#1a1c20');}else{for(let i=3;i<h-4;i+=6)R(x+2,y+i,1,4,'#1a1c20');}break;
    case 'workbench':R(x,y,w,h,'#4e402c');R(x+1,y+1,w-2,h-2,'#76644a');R(x+3,y+3,7,2,'#b0b8c0');R(x+w-9,y+h-5,5,3,'#a04a3a');break;
    case 'hay':R(x,y,w,h,'#a8903e');R(x+1,y+1,w-2,h-2,'#d0b45c');for(let i=2;i<w-2;i+=3)R(x+i,y+2,1,h-4,'#b89c48');break;
    case 'toilet':R(x,y,w,h,'#b8c0c6');R(x+1,y+1,w-2,h-2,'#f0f3f5');R(x+2,y+h-6,w-4,4,'#d6dce0');R(x+3,y+h-5,w-6,2,'#9ab0c0');break;
    case 'sink':R(x,y,w,h,'#9aa2aa');R(x+1,y+1,w-2,h-2,'#eef1f3');R(x+3,y+2,w-6,h-5,'#9ec4dc');R(x+w/2-1,y+1,2,2,'#6a7076');break;
    case 'ksink':R(x,y,w,h,'#5a5f66');R(x+1,y+1,w-2,h-2,'#8c929a');back('#6c7279',2);{const bx=x+Math.round(w*.5)-5,by=y+1;if(w>=h){R(bx,by+2,10,h-5,'#6a7a88');R(bx+1,by+3,8,h-7,'#9ec4dc');R(bx+4,by+1,2,2,'#c8ced4');}else{R(x+2,y+Math.round(h*.5)-5,w-5,10,'#6a7a88');R(x+3,y+Math.round(h*.5)-4,w-7,8,'#9ec4dc');R(x+1,y+Math.round(h*.5)-1,2,2,'#c8ced4');}}break;
    case 'tub':R(x,y,w,h,'#9aa2aa');R(x+1,y+1,w-2,h-2,'#f2f5f7');R(x+3,y+3,w-6,h-6,'#8ec0de');R(x+4,y+4,w-10,1,'#b8dcee');break;
    case 'bookcase':R(x,y,w,h,'#3e2a18');R(x+1,y+1,w-2,h-2,'#5e4228');{const bc=['#b04a3a','#3a6aa0','#c8a038','#4a8a52','#7a4a8a'];
      if(long){for(let i=0;i<w-3;i+=2)R(x+2+i,y+1,1,h-2,bc[(i/2+sd)%5|0]);}else{for(let i=0;i<h-3;i+=2)R(x+1,y+2+i,w-2,1,bc[(i/2+sd)%5|0]);}}break;
    case 'dresser':R(x,y,w,h,'#4e3622');R(x+1,y+1,w-2,h-2,'#7a583a');if(long){R(x+w/3,y+1,1,h-2,'#4e3622');R(x+2*w/3,y+1,1,h-2,'#4e3622');R(x+w/6,y+h/2,2,1,'#f0d070');R(x+w/2,y+h/2,2,1,'#f0d070');R(x+5*w/6-1,y+h/2,2,1,'#f0d070');}break;
    case 'fireplace':{R(x,y,w,h,'#4a4640');R(x+1,y+1,w-2,h-2,'#7e786e');
      for(let i=2;i<(long?w:h)-2;i+=4){if(long)R(x+i,y+1,1,h-2,'#6a655c');else R(x+1,y+i,w-2,1,'#6a655c');}   // tijolos
      back('#5a554d',3);
      const o=hearthBox(f);R(o.x-1,o.y-1,o.w+2,o.h+2,'#2a2622');R(o.x,o.y,o.w,o.h,'#0e0c0a');
      R(o.x+1,o.y+o.h-2,o.w-2,1,'#4a2a1a');R(o.x+2,o.y+o.h-2,2,1,'#8a3a1a');if(o.w>6)R(o.x+o.w-4,o.y+o.h-2,2,1,'#8a3a1a');break;}
    case 'lamp':R(x+1,y+h-3,w-2,3,'#3a3028');R(x,y,w,h-2,'#e8d890');R(x+1,y+1,w-2,h-4,'#fff4b8');break;
    case 'plant':R(x+1,y+h-4,w-2,4,'#7a4a30');R(x,y,w,h-3,'#2f7a38');R(x+2,y+1,w-4,h-6,'#4aa050');break;
    case 'pallet':R(x,y,w,h,'#5e4626');R(x+1,y+1,w-2,h-2,'#9a7a46');for(let i=4;i<w-1;i+=5)R(x+i,y+1,1,h-2,'#6e5430');R(x+3,y+3,8,7,'#b48c50');R(x+4,y+4,6,5,'#c89c5c');break;
    case 'meet':R(x,y,w,h,'#3e281a');R(x+1,y+1,w-2,h-2,'#6a4630');R(x+3,y+3,w-6,1,'#80583c');break;
    default:R(x,y,w,h,'#888');
  }
}
function drawBldStatic(b){
  const cv=document.createElement('canvas');cv.width=b.w;cv.height=b.h;
  const c=cv.getContext('2d'),R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x-b.x),Math.round(y-b.y),w,h);};
  R(b.x,b.y,b.w,b.h,'#3a2a1c');
  for(const r of b.rooms)floorDraw(c,r,b.x,b.y);
  for(const w of b.walls){
    R(w.x,w.y,w.w,w.h,'#3a2a1c');
    if(w.w>=w.h)R(w.x,w.y,w.w,1,'#5e4830');else R(w.x,w.y,1,w.h,'#5e4830');
  }
  for(const g of b.gaps){ // batente e folha da porta (aberta, encostada na parede)
    if(g.v){R(g.r.x,g.r.y-1,IWT,2,'#7a5e3a');R(g.r.x,g.r.y+GAPW-1,IWT,2,'#7a5e3a');}
    else{R(g.r.x-1,g.r.y,2,IWT,'#7a5e3a');R(g.r.x+GAPW-1,g.r.y,2,IWT,'#7a5e3a');}
  }
  R(b.doorX,b.y+b.h-WT,b.door,WT,'#3a2a1c');
  /* moveis em 3/4 (js/51): depois das paredes, porque os altos sobem na frente da parede de tras; do fundo para a frente */
  FURN34.prepare(b);
  for(const f of b.furn.slice().sort((p,q)=>(p.y+p.h)-(q.y+q.h)))furnDraw(c,f,b.x,b.y);
  if(window.civicBars&&b.type==='police')civicBars(c,b);   // grades das celas, por cima dos moveis (js/61)
  b._fc=cv;
}
/* o jogador só enxerga o cômodo em que está (no multiplayer, também o cômodo do parceiro que estiver no mesmo prédio) */
function roomsAt(b,x,y,out){
  let hit=false;
  for(const r of b.rooms)if(x>=r.x-3&&x<=r.x+r.w+3&&y>=r.y-3&&y<=r.y+r.h+3){if(!out.includes(r))out.push(r);hit=true;
    if(r.grp)for(const q of b.rooms)if(q.grp===r.grp&&!out.includes(q))out.push(q);}   // comodo em L (nave da igreja): as duas partes aparecem juntas
  if(!hit){ // na porta de entrada ou em cima de uma parede: o cômodo mais próximo
    let best=null,bd=1e9;
    for(const r of b.rooms){const dx=Math.max(r.x-x,0,x-r.x-r.w),dy=Math.max(r.y-y,0,y-r.y-r.h),d=Math.hypot(dx,dy);if(d<bd){bd=d;best=r;}}
    if(best&&bd<=16&&!out.includes(best))out.push(best);
  }
}
function visRooms(b){
  const v=[];roomsAt(b,P.x,P.y-2,v);
  for(const id in remotePlayers){
    const rp=remotePlayers[id];
    if(!rp||rp.alive===false||rp.inVehicle)continue;
    if(rp.x<b.x||rp.x>b.x+b.w||rp.y<b.y||rp.y>b.y+b.h)continue;
    roomsAt(b,rp.x,rp.y-2,v);
  }
  return v;
}
function seeIn(b,x,y){
  const v=b._vis;if(!v)return true;
  for(const r of v)if(x>=r.x-3&&x<=r.x+r.w+3&&y>=r.y-3&&y<=r.y+r.h+3)return true;
  return false;
}
function drawInterior(b){
  if(!b._fc)drawBldStatic(b);
  b._vis=visRooms(b);
  const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
  // o prédio inteiro fica escuro; só os cômodos visíveis (com suas paredes) são desenhados
  R(b.x,b.y,b.w,b.h,'#040604');
  // cômodos fora de vista: só uma silhueta apagada e semi-transparente (sem itens nem criaturas), para o jogador se situar na planta
  ctx.globalAlpha=.25;ctx.drawImage(b._fc,b.x,b.y);ctx.globalAlpha=1;
  ctx.save();ctx.beginPath();
  for(const r of b._vis){
    const l=r.x<=b.x+WT+1?WT:IWT,t=r.y<=b.y+WT+1?WT:IWT,rr=r.x+r.w>=b.x+b.w-WT-1?WT:IWT,bb=r.y+r.h>=b.y+b.h-WT-1?WT:IWT;
    ctx.rect(r.x-l,r.y-t,r.w+l+rr,r.h+t+bb);
  }
  ctx.clip();
  ctx.drawImage(b._fc,b.x,b.y);
  ctx.restore();ctx.imageSmoothingEnabled=sm;
  for(const f of b.furn)if(f.hp!==undefined&&seeIn(b,f.x+f.w/2,f.y+f.h/2))furnDmgFx(f);   // marcas de dano nos moveis
  drawDoors(b);
  drawHearthFlames(b);
  if(window.goreInteriorGround)goreInteriorGround(b);   // sangue e pedaços no piso, embaixo dos itens (arquivo 40)
  const near=nearestItem(),mine=[];roomsAt(b,P.x,P.y-2,mine);   // item so aparece no comodo do proprio jogador (o comodo de outro jogador mostra os moveis, nao o chao)
  for(const it of items)if(it.x>=b.x&&it.x<=b.x+b.w&&it.y>=b.y&&it.y<=b.y+b.h&&mine.some(r=>it.x>=r.x-3&&it.x<=r.x+r.w+3&&it.y>=r.y-3&&it.y<=r.y+r.h+3))drawItem(it,it===near);
}
/* item dentro da planta de uma casa: de fora (a pé ou de carro) ele nunca aparece, só quando o jogador está dentro e no cômodo certo */
function itemIndoor(it){
  if(it._in!==undefined)return it._in;
  let r=false;
  for(const b of blds)if(it.x>=b.x&&it.x<=b.x+b.w&&it.y>=b.y&&it.y<=b.y+b.h){r=true;break;}
  Object.defineProperty(it,'_in',{value:r,writable:true,enumerable:false,configurable:true});
  return r;
}
