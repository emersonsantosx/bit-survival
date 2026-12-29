/* ============ HUD E ICONES NA BIBLIA DE ARTE ============
   Um so pixel de arte na interface: --hu (o mesmo das molduras; com a tela de referencia, o tamanho do pixel do mundo).
   - pxIcon(nome, s) continua recebendo o mesmo s; o tamanho final e o mais proximo em pixels de arte (largura x s/2), sem pixel fracionado na tela;
   - icones pequenos (barras, trocar arma, confere) e o alvo do ataque sao desenhos proprios (HUD_DESENHO); os outros sao redesenhados na grade
     uma vez so (suavizacao de diagonais + amostragem) e guardados em cache;
   - luz no alto a esquerda, sombra embaixo a direita, um tom cada; o contorno escuro do desenho nao muda.
   O desenho usado no mundo (pxCanvas, itens no chao e armas na mao) nao passa por aqui. */
(function(){
/* desenhos feitos direto na grade da HUD (letras da PXPAL) */
const HUD_DESENHO={
  heart:['.RR.RR.','RWRRRRR','RRRRRRR','.RRRRR.','..RRR..','...R...'],
  drumstick:['..OOO..','.OWOOO.','OOOOOO.','.OOOOO.','..OOWW.','.....WW'],
  drop:['...B...','..BBB..','.BBBBB.','.BWBBB.','BWBBBBB','.BBBBB.','..BBB..'],
  bolt:['....YY.','...YY..','..YY...','.YYYYY.','...YY..','..YY...','.YY....'],
  thermo:['..WWW..','..WRW..','..WRW..','..WRW..','.WRRRW.','.WRRRW.','..WWW..'],
  c_swap:['....W..','WWWWWW.','....W..','..W....','.WWWWWW','..W....'],
  check:['....G','...GG','G.GG.','GGG..','.G...'],
  bottle:['..BB..','..bb..','..qq..','.qWWq.','qWWWWq','qbbbbq','qBBBBq','qWWWWq','qbbbbq','qbbbbq','.qqqq.']
};
/* setas do veiculo (11 x 11): a de cima desenhada, as outras sao ela girada */
HUD_DESENHO.arrowup=['.....Y.....','....YYY....','...YYYYY...','..YYYYYYY..','.YYYYYYYYY.','YYYYYYYYYYY','....YYY....','....YYY....','....YYY....','....YYY....','....YYY....'];
{const gira=g=>g[0].split('').map((_,x)=>g.map(r=>r[x]).reverse().join(''));
 HUD_DESENHO.arrowright=gira(HUD_DESENHO.arrowup);HUD_DESENHO.arrowdown=gira(HUD_DESENHO.arrowright);HUD_DESENHO.arrowleft=gira(HUD_DESENHO.arrowdown);}
/* fechar grande (botao de cancelar construcao) */
HUD_DESENHO.close=['WW.......WW','WWW.....WWW','.WWW...WWW.','..WWW.WWW..','...WWWWW...','....WWW....','...WWWWW...','..WWW.WWW..','.WWW...WWW.','WWW.....WWW','WW.......WW'];
/* katana (11 x 11): na amostragem a guarda e o cabo sumiam */
HUD_DESENHO.katana=['.........WW','........WWS','.......WWS.','......WWS..','..Y..WWS...','..YYWWS....','...YYS.....','...sYY.....','..cs.YY....','.sc........','cs.........'];
/* alvo do botao de atacar: anel, quatro marcas e ponto vermelho (30 x 30) */
HUD_DESENHO.c_atk=(function(){
  const N=30,m=(N-1)/2,g=[];
  for(let y=0;y<N;y++){let r='';for(let x=0;x<N;x++){
    const dx=x-m,dy=y-m,d=Math.hypot(dx,dy),marca=(Math.abs(dx)<1&&Math.abs(dy)>6)||(Math.abs(dy)<1&&Math.abs(dx)>6);
    r+=(Math.abs(dx)<2&&Math.abs(dy)<2)?'R':(marca||(d>=9.2&&d<11.4))?'W':'.';}
    g.push(r);}
  return g;
})();
const quadra=g=>{const w=Math.max(...g.map(r=>r.length));return g.map(r=>r.padEnd(w,'.'));};
/* suaviza diagonais em 3x (regra Scale3x) e amostra no tamanho pedido pela cor que mais cobre cada pixel */
function triplica(g){
  const h=g.length,w=g[0].length,at=(x,y)=>(x<0||y<0||x>=w||y>=h)?'.':g[y][x],o=[];
  for(let y=0;y<h;y++){const r=['','',''];for(let x=0;x<w;x++){
    const A=at(x-1,y-1),B=at(x,y-1),C=at(x+1,y-1),D=at(x-1,y),E=at(x,y),F=at(x+1,y),G=at(x-1,y+1),H=at(x,y+1),I=at(x+1,y+1),q=[E,E,E,E,E,E,E,E,E];
    if(B!==H&&D!==F){
      if(D===B)q[0]=D;if((D===B&&E!==C)||(B===F&&E!==A))q[1]=B;if(B===F)q[2]=F;
      if((D===B&&E!==G)||(D===H&&E!==A))q[3]=D;if((B===F&&E!==I)||(H===F&&E!==C))q[5]=F;
      if(D===H)q[6]=D;if((D===H&&E!==I)||(H===F&&E!==G))q[7]=H;if(H===F)q[8]=F;}
    for(let j=0;j<3;j++)r[j]+=q[j*3]+q[j*3+1]+q[j*3+2];}
    o.push(...r);}
  return o;
}
function amostra(g,W,H){
  const w=g[0].length,h=g.length;if(W===w&&H===h)return g;
  const t=triplica(g),o=[];
  for(let y=0;y<H;y++){let r='';for(let x=0;x<W;x++){
    const x0=x*3*w/W,x1=(x+1)*3*w/W,y0=y*3*h/H,y1=(y+1)*3*h/H,c={};
    for(let v=Math.floor(y0);v<Math.ceil(y1);v++)for(let u=Math.floor(x0);u<Math.ceil(x1);u++){
      const a=(Math.min(u+1,x1)-Math.max(u,x0))*(Math.min(v+1,y1)-Math.max(v,y0));c[t[v][u]]=(c[t[v][u]]||0)+a;}
    let melhor='.',n=0;for(const k in c)if(c[k]>n){n=c[k];melhor=k;}r+=melhor;}
    o.push(r);}
  return o;
}
function rgb(hex){if(hex.length===4)hex='#'+hex[1]+hex[1]+hex[2]+hex[2]+hex[3]+hex[3];return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
const lum=c=>.299*c[0]+.587*c[1]+.114*c[2];
function pinta(g){
  const w=g[0].length,h=g.length,cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');
  const cor=(x,y)=>(x<0||y<0||x>=w||y>=h||!PXPAL[g[y][x]])?null:rgb(PXPAL[g[y][x]]);
  const fora=(x,y)=>{const k=cor(x,y);return !k||lum(k)<75;};   // vazio ou contorno escuro
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let k=cor(x,y);if(!k)continue;
    if(lum(k)>=75){
      const luz=fora(x-1,y)||fora(x,y-1),sombra=fora(x+1,y)||fora(x,y+1);
      if(luz&&!sombra)k=k.map(v=>Math.round(v+(255-v)*.24));
      else if(sombra&&!luz)k=k.map(v=>Math.round(v*.76));
    }
    c.fillStyle='rgb('+k+')';c.fillRect(x,y,1,1);
  }
  return cv;
}
const CACHE={};
function hudArte(name,s){
  const id=name+'@'+s;if(CACHE[id])return CACHE[id];
  const src=PXG[name];if(!src)return null;
  const g=quadra(src),f=(s||2)/2;
  let W=Math.max(1,Math.round(g[0].length*f)),H=Math.max(1,Math.round(g.length*f));
  const d=HUD_DESENHO[name];
  const arte=(d&&Math.abs(quadra(d)[0].length-W)<=2)?quadra(d):amostra(g,W,H);
  return CACHE[id]={url:pinta(arte).toDataURL(),w:arte[0].length,h:arte.length};
}
window.hudArte=hudArte;window.HUD_DESENHO=HUD_DESENHO;
pxIcon=function(name,s){
  const d=hudArte(name,s||2);if(!d)return '';
  return '<img class="pxi" alt="" draggable="false" src="'+d.url+'" style="width:calc('+d.w+' * var(--hu,2px));height:calc('+d.h+' * var(--hu,2px))">';
};
try{hydratePx();}catch(e){}
})();
