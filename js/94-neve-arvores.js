/* ============ ÁRVORES DE NEVE (bíblia de arte, item 6) ============
   A neve é aderida à árvore (em cima dos galhos, ombros e copas), com borda irregular, sem tracejado, sem retângulo solto
   e sem emenda reta entre o lado claro e o escuro. Luz no alto à esquerda, um tom de diferença entre os lados.
   Só desenha no sprite em cache (treeSprite, js/13): usa o sorteio próprio do sprite, não muda mundo, colisão nem save.
   Também vale para as árvores das outras paletas quando há neve no chão (cidade nevando). */
(function(){
const SN=['#f2f8fc','#d4e0ec','#a8b8ca'];   // luz, lado oposto, sombra de baixo
const FOLHA=['#091c23','#10303b','#33564d','#4f7568'];   // folhagem da neve: escuro, base, luz, brilho
const COPA=['#10303b','#33564d','#4f7568','#4f7568'];
const TRONCO=['#2a2e34','#4a301b','#6a4a2c'];
const BETULA=['#6e7882','#d4e0ec','#f2f8fc'];
const tom=x=>x<=0?SN[0]:SN[1];

/* foto do que ja esta desenhado, em coordenadas do sprite (0,0 = pe da arvore) */
function foto(c,ox,oy){
  const W=c.canvas.width,H=c.canvas.height,d=c.getImageData(0,0,W,H).data;
  return (x,y)=>{const i=ox+x,j=oy+y;return i>=0&&j>=0&&i<W&&j<H&&d[(j*W+i)*4+3]>0;};
}
/* altura que varia aos poucos (grupos de 2 a 5 px), para bordas irregulares sem chuvisco */
function onda(r,n,min,max){
  const o=[];let v=min+Math.floor(r()*(max-min+1));
  while(o.length<n){const len=2+Math.floor(r()*4);for(let i=0;i<len;i++)o.push(v);v=Math.max(min,Math.min(max,v+(r()<.5?-1:1)));}
  return o;
}

/* galho por baixo de toda neve que sobraria no ar (nas pontas dos andares) */
function apoia(s,cor){
  const W=s.c.canvas.width,d=s.c.getImageData(0,0,W,s.c.canvas.height).data,neve=SN.map(h=>parseInt(h.slice(1),16));
  for(let y=-s.oy;y<-1;y++)for(let x=-s.ox;x<W-s.ox;x++){
    const i=((s.oy+y)*W+s.ox+x)*4;
    if(d[i+3]&&!d[i+W*4+3]&&neve.includes((d[i]<<16)|(d[i+1]<<8)|d[i+2]))s.px(x,y+1,1,1,cor);
  }
}

/* pinheiro: andares com a barra irregular de agulhas, sombra de um andar no de baixo e neve pousada nos galhos */
function pinheiro(s,H,hw,n,p){
  const {px,r}=s,step=Math.round((H-14)/(n-.2)*.8),andares=[];
  for(let i=0;i<n;i++){
    const cy=-10-i*step,w=Math.max(4,Math.round(hw*(1-i/n*.7))),h=Math.round(step*1.25)+4;
    const fr=onda(r,w*2+1,0,2),luz=onda(r,h+4,-1,2);
    const meia=j=>Math.max(1,Math.round(w*(j+1)/h));
    if(i>0){   // sombra que este andar joga no de baixo (cor solida, nada de preto transparente)
      const ja=foto(s.c,s.ox,s.oy);
      for(let x=-w;x<=w;x++){const b=cy+fr[x+w];if(ja(x,b))px(x,b,1,1,x<w*.35?p[1]:p[0]);if(x>w*.2&&ja(x,b+1))px(x,b+1,1,1,p[1]);}
    }
    for(let j=0;j<h;j++){
      const hf=meia(j),y=cy-h+j,corte=Math.round(-hf*.15)+luz[j];
      px(-hf,y,hf*2+1,1,p[1]);
      if(corte>-hf)px(-hf,y,corte+hf,1,p[2]);
      px(hf,y,1,1,p[0]);
    }
    for(let x=-w;x<=w;x++){   // pontas das agulhas
      const d=fr[x+w];
      if(d)px(x,cy,1,d,x<-w*.4?p[1]:p[0]);
      px(x,cy-1+d,1,1,x<-w*.4?p[1]:p[0]);
    }
    andares.push({cy,w,h,fr,meia,y0:cy-h});
  }
  const topo=andares[n-1].y0;
  px(-1,topo-2,2,3,p[2]);
  /* riscos de agulha descendo para fora, agrupados */
  for(const a of andares){
    for(let k=0;k<2;k++){
      const lado=k?1:-1,x=lado*(1+Math.floor(r()*a.w*.35)),y=a.cy-Math.round(a.h*(.3+r()*.2));
      for(let q=0;q<3;q++)px(x+lado*q,y+q,1,1,lado<0?p[3]:p[2]);
    }
  }
  /* neve: uma massa em cada andar, pousada nos galhos acima da barra, de tamanho e lado diferentes */
  for(let i=0;i<n;i++){
    const a=andares[i],esq=(i+(r()<.3?1:0))%2===0||r()<.35;
    const massa=(x0,x1,alt)=>{
      const borda=onda(r,x1-x0+1,0,1),len=x1-x0;
      for(let x=x0;x<=x1;x++){
        const t=len?(x-x0)/len:0,arco=Math.round(alt*Math.sin(Math.PI*(.12+.76*t)));
        const base=a.cy-3+borda[x-x0]+Math.round(Math.abs(x)*.08);
        let y=base-Math.max(1,arco)+1;
        while(y<=base&&a.meia(y-a.y0)<Math.abs(x)+1)y++;   // nunca passa da silhueta do andar
        if(y>base)continue;
        px(x,y,1,base-y+1,tom(x));
        if(base>y)px(x,base,1,1,SN[2]);
      }
    };
    const larg=Math.round(a.w*(.75+r()*.45)),alt=Math.max(2,Math.min(4,Math.round(a.h*.22+r())));
    if(esq){massa(-a.w+2,Math.min(a.w-3,-a.w+2+larg),alt);if(r()<.55)massa(Math.round(a.w*.35),a.w-3,2);}
    else{massa(Math.max(-a.w+3,a.w-2-larg),a.w-2,alt);massa(-a.w+2,-Math.round(a.w*.45),2);}
  }
  /* ombros: a neve que assenta no que sobra de cada andar para fora do de cima */
  const ja=foto(s.c,s.ox,s.oy),gr=onda(r,hw*2+3,1,2);
  for(let x=-hw-1;x<=hw+1;x++){
    for(const a of andares){
      if(Math.abs(x)>a.w)continue;
      for(let y=a.y0;y<a.cy-1;y++){
        if(ja(x,y)&&!ja(x,y-1)){let alt=gr[x+hw+1];while(alt>1&&!ja(x,y+alt))alt--;px(x,y,1,alt,tom(x));break;}
      }
    }
  }
  /* capa na ponta */
  px(-1,topo-2,2,3,SN[0]);px(-2,topo+1,2,2,SN[0]);px(0,topo+1,2,3,SN[1]);
  apoia(s,p[0]);
}

/* capa de neve sobre um tufo de copa (elipse cx,cy,rx,ry): acompanha a borda de cima, borda de baixo ondulada */
function capa(s,cx,cy,rx,ry){
  const {px,r}=s,alt=Math.max(2,ry*(.5+r()*.45)),vies=-.15-r()*.2;
  const de=-Math.round(rx*(.8+r()*.15)),ate=Math.round(rx*(.55+r()*.35)),borda=onda(r,ate-de+1,-1,1);
  for(let x=de;x<=ate;x++){
    const u=x/(rx+.5),topo=Math.round(cy-ry*Math.sqrt(Math.max(0,1-u*u)));
    const t=(x-de)/Math.max(1,ate-de),h=Math.max(1,Math.round(alt*Math.sin(Math.PI*(.1+.8*t))*(1-u*vies))+borda[x-de]);
    for(let k=0;k<h;k++)px(cx+x,topo+k,1,1,x/rx+k/alt*.6+borda[x-de]*.07>.75?SN[1]:SN[0]);
    if(h>2)px(cx+x,topo+h-1,1,1,SN[2]);
  }
}

/* arvore sem folhas: neve no lado de cima dos galhos (em galho quase em pe, so um floco na ponta) */
function galhos(s,lista){
  const {px,r}=s,ja=foto(s.c,s.ox,s.oy);
  for(const [x0,y0,x1,y1] of lista){
    const dx=x1-x0,dy=y1-y0,n=Math.abs(dx);
    const topoEm=(x,y)=>{for(let k=y-4;k<=y+4;k++)if(ja(x,k))return k;return null;};
    if(n<2||Math.abs(dy)/n>2.6){const y=topoEm(x1,y1);if(y!==null)px(x1,y-2,1,2,SN[0]);continue;}
    const ini=Math.round(n*(.05+r()*.1)),fim=Math.round(n*(.75+r()*.25));
    for(let q=ini;q<=fim;q++){
      const x=x0+Math.sign(dx)*q,y=topoEm(x,Math.round(y0+dy*q/n));
      if(y===null)continue;
      const alt=q<n*.45?2:1;
      px(x,y-alt,1,alt,SN[0]);   // inteira acima da madeira: o galho fino continua por baixo
    }
    const y=topoEm(x1,y1);if(y!==null)px(x1,y-2,1,2,SN[0]);
  }
}

/* montinho de neve no pe do tronco, apoiado no chao */
function monte(s,meia){
  const {px,r}=s,alt=onda(r,meia*2+1,0,1);
  for(let x=-meia;x<=meia;x++){
    const h=Math.max(1,Math.round(2.6*Math.cos(x/(meia+1)*1.45))+alt[x+meia]);
    px(x,-h,1,h,tom(x));px(x,-1,1,1,SN[2]);
  }
}

/* pinheirinho de enfeite (pine_sm): desenhado à mão na grade, com a neve pousada nos ombros de cada andar.
   Duas variações pela semente do enfeite; o desenho fica em cache e não sorteia nada. */
const MINI_COR={a:FOLHA[0],b:FOLHA[1],c:FOLHA[2],W:SN[0],S:SN[1],s:SN[2],t:TRONCO[1],u:TRONCO[2]};
const MINI=[[
  '......W......',
  '.....WWS.....',
  '.....WcS.....',
  '....WccbS....',
  '...WWcbbbb...',
  '...cscbbaa...',
  '....ccbbb....',
  '...WWcbbbS...',
  '..WWWccbbSS..',
  '..WscccbbsSa.',
  '..cccaaaabb..',
  '....cccbbb...',
  '..cccccbbbS..',
  '.WWWcccbbSSS.',
  'WWWsccbbbsSSa',
  'cccacbabaabab',
  '.c...utt...a.',
  '.....utt.....'
],[
  '......W......',
  '.....WWS.....',
  '.....ccS.....',
  '....cccSS....',
  '...WccbbsS...',
  '...cccbaaa...',
  '....ccbbS....',
  '...cccbbSS...',
  '..WWccbbbSS..',
  '.WWscccbbbSa.',
  '.ccacaaaaab..',
  '...WWccbbb...',
  '..WWWccbbbb..',
  '.WWscccbbbbS.',
  'cWcccccbbbSSS',
  'ccacbcbabasab',
  '.a...utt..aa.',
  '.....utt.....'
]];
const miniCache=[];
function mini(i){
  if(miniCache[i])return miniCache[i];
  const cv=document.createElement('canvas');cv.width=13;cv.height=MINI[i].length;
  const c=cv.getContext('2d');
  MINI[i].forEach((lin,y)=>[...lin].forEach((k,x)=>{if(MINI_COR[k]){c.fillStyle=MINI_COR[k];c.fillRect(x,y,1,1);}}));
  return miniCache[i]=cv;
}

window.NEVE_ARVORE={SN,FOLHA,COPA,TRONCO,BETULA,pinheiro,capa,galhos,monte,mini};
})();
