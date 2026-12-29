/* Telhados na bíblia de arte (regra 5: área grande não fica lisa). Tudo em pixel inteiro, com tons tirados da própria cor do telhado e das 20 cores comuns.
   So desenho: entra no canvas em cache do telhado (bldRoofBuild, js/14) e sorteia pelo hash do prédio, sem tocar no sorteio do mundo nem no save.
     telhadoSuperficie  emendas, placas trocadas, remendos, brita, rachaduras, ralo (planos); terra e reparos (deserto); remendos de telha e chapa (inclinados)
     telhadoNeve        neve em montes e manchas de borda irregular, com duas sombras (antes: retângulos soltos e laje toda branca)
     telhadoObjetos     peças em 3/4 (topo e frente) sobre os telhados planos, sem cobrir as que o prédio já tem */
(function(){
const BRANCO='#f2f8fc',NEVE='#d4e0ec',SOMBRA='#a8b8ca';
const planoDe=L=>L.shape==='flat'||L.shape==='flatStep'||L.shape==='dome';
const tom=(L,k)=>shadeCol(L.roof,k);
const rnd=(r,a,b)=>a+Math.floor(r()*(b-a+1));

/* mancha de borda irregular (linhas de larguras diferentes, sem cara de retângulo); shade = 1 px embaixo, que dá a espessura */
function mancha(q,x,y,bw,bh,col,shade,r){
  x=Math.round(x);y=Math.round(y);bw=Math.max(4,Math.round(bw));bh=Math.max(2,Math.round(bh));
  const rows=[];
  for(let j=0;j<bh;j++){
    const u=(j+.5)/bh*2-1,half=Math.max(1,Math.round(bw/2*Math.sqrt(1-u*u*.75)));
    const l=x+Math.round(bw/2)-half+rnd(r,-1,1),rr=x+Math.round(bw/2)+half+rnd(r,-2,2);
    rows.push([l,Math.max(l+2,rr)]);
  }
  if(shade)for(const [j,a] of rows.entries())q(a[0]+1,y+j+1,a[1]-a[0],1,shade);
  for(const [j,a] of rows.entries())q(a[0],y+j,a[1]-a[0],1,col);
  return rows;
}

/* ---- telhado plano: mantas em faixas longas, com poucas emendas de topo, um ou dois panos trocados ---- */
function mantas(q,w,h,L,r){
  const PH=20,em=tom(L,-.13),luz=tom(L,.07);
  for(let y=3,row=0;y<h-9;y+=PH,row++){
    const hh=Math.min(PH,h-6-y);
    if(r()<.22){const pw=rnd(r,30,60),x=rnd(r,2,Math.max(3,w-pw-2));q(x,y+1,Math.min(pw,w-2-x),hh-1,tom(L,r()<.5?.05:-.07));}
    if(row){q(2,y,w-4,1,em);q(2,y+1,w-4,1,luz);}
    for(let x=24+((row*47)%90);x<w-8;x+=rnd(r,90,130)){q(x,y+1,1,hh-1,em);q(x+1,y+2,1,hh-2,luz);}
  }
}
function remendos(q,w,h,L,r,n){
  for(let i=0;i<n;i++){
    const pw=rnd(r,11,20),ph=rnd(r,8,12),x=rnd(r,4,Math.max(5,w-pw-5)),y=rnd(r,4,Math.max(5,h-ph-9)),col=tom(L,r()<.5?-.14:.1);
    q(x,y+1,pw,ph,tom(L,-.3));q(x,y,pw,ph,col);q(x,y,pw,1,tom(L,r()<.5?.24:.18));
    for(const [ax,ay] of [[1,1],[pw-2,1],[1,ph-2],[pw-2,ph-2]])q(x+ax,y+ay,1,1,'#b8c0c8');
    if(r()<.5)q(x+2,y+Math.floor(ph/2),pw-4,1,tom(L,-.3));
  }
}
function pedrinhas(q,w,h,L,r){
  for(let i=0,n=Math.round(w*h/1500);i<n;i++){
    const x=rnd(r,4,w-9),y=rnd(r,4,h-10);
    for(let k=0,m=rnd(r,3,5);k<m;k++)q(x+rnd(r,0,6),y+rnd(r,0,4),2,1,tom(L,r()<.5?.13:-.16));
  }
}
function rachaduras(q,w,h,r,col,n){
  for(let i=0;i<n;i++){
    let x=rnd(r,8,Math.max(9,w-24)),y=rnd(r,6,Math.max(7,h-22));
    for(let k=0,m=rnd(r,3,6);k<m;k++){const len=rnd(r,2,4);q(x,y,len,1,col);x+=len;const d=r()<.5?0:1;y+=d;if(x>w-6||y<4||y>h-9)break;}
  }
}
function ralo(q,w,h,L,r){
  const x=r()<.5?7:w-14,y=h-15;
  mancha(q,x-7,y-4,20,11,tom(L,-.12),null,r);
  q(x,y,7,6,'#2a2e34');q(x,y,7,1,'#6e7882');for(let i=1;i<6;i+=2)q(x+i,y+2,1,3,'#555a68');
}
/* laje de barro do deserto: manchas largas de reboco, um reparo, rachadura e marcas das fiadas */
function barro(q,w,h,L,r){
  for(let i=0,n=Math.round(w*h/2600);i<n;i++)mancha(q,rnd(r,2,w-40),rnd(r,3,h-22),rnd(r,22,40),rnd(r,6,12),tom(L,r()<.5?.05:-.05),null,r);
  for(let i=0,n=1+Math.round(w*h/14000);i<n;i++)mancha(q,rnd(r,5,w-24),rnd(r,6,h-20),rnd(r,13,20),rnd(r,7,10),tom(L,r()<.5?.13:-.12),tom(L,-.24),r);
  rachaduras(q,w,h,r,tom(L,-.2),1+Math.round(w*h/12000));
  for(let i=0,n=Math.round(w*h/700);i<n;i++)q(rnd(r,4,w-8),rnd(r,4,h-9),3,1,tom(L,r()<.5?.14:-.15));
  for(let y=15;y<h-10;y+=19)for(let x=rnd(r,4,30);x<w-14;x+=rnd(r,34,60))q(x,y,rnd(r,8,16),1,tom(L,-.1));
}

/* ---- tom de cada água, para os remendos dos inclinados acompanharem a sombra da face ---- */
function faceK(L,w,h,x,y){
  const s=L.shape;
  if(s==='gableV')return x<(L._rg||w/2)?.1:-.14;
  if(s==='hip'){const m=Math.floor(Math.min(w,h)/2),d=Math.min(Math.min(y,h-1-y),m);return x<d?-.02:x>=w-d?-.14:y<h/2?.14:-.2;}
  if(s==='shed')return y<h/2?.08:-.03;
  if(s==='sawtooth')return -.06;
  if(s==='gambrel'){const a=Math.round(h*.2),m=Math.round(h*.5);return y<a?-.05:y<m?.12:y<h-a?-.1:-.28;}
  return y<(L._rg||h/2)?.1:-.12;
}
function chapas(q,w,h,L,r){
  if(L.shape==='sawtooth'){   // entre os vidros: chapas trocadas, vidro sujo ou quebrado
    const n=Math.max(2,Math.round(h/15)),pt=h/n;
    for(let i=0;i<n;i++){
      const y=Math.round(i*pt),a=Math.round(pt*.62),g=Math.max(2,Math.round(pt*.2));
      if(r()<.6){const x=rnd(r,3,w-28),sw=rnd(r,12,24);q(x,y+1,sw,a-1,tom(L,r()<.5?.08:-.17));q(x,y+1,1,a-1,tom(L,-.3));q(x+sw,y+1,1,a-1,tom(L,-.3));}
      if(r()<.7)q(rnd(r,3,w-18),y+a,rnd(r,5,12),g,r()<.5?'#555a68':'#2b4a63');
    }
    return;
  }
  const vert=L.shape==='gableV';   // as nervuras correm no sentido da queda d'água
  for(let j=30;j<(vert?w:h)-10;j+=30){
    if(vert){q(j,1,1,h-3,tom(L,-.22));q(j+1,1,1,h-3,tom(L,.1));}
    else{q(1,j,w-2,1,tom(L,-.22));q(1,j+1,w-2,1,tom(L,.1));}
  }
  for(let i=0,n=1+Math.round(w*h/7000);i<n;i++){   // chapas trocadas
    const sw=vert?28:12,sh=vert?12:28,x=2+Math.floor(r()*Math.max(1,(w-sw-4)/4))*4,y=rnd(r,3,Math.max(4,h-sh-5)),k=faceK(L,w,h,x+sw/2,y+sh/2)+(r()<.5?.09:-.11);
    q(x,y,sw,sh,tom(L,k));
    for(let t=2;t<(vert?sh:sw);t+=4){if(vert)q(x,y+t,sw,1,tom(L,k-.12));else q(x+t,y,1,sh,tom(L,k-.12));}
    q(x+1,y+1,1,1,'#b8c0c8');q(x+sw-2,y+1,1,1,'#b8c0c8');
  }
  for(let i=0,n=Math.round(w*h/9000);i<n;i++){   // ferrugem escorrida
    const x=rnd(r,3,w-6),y=rnd(r,4,h-18),len=rnd(r,6,12);
    if(vert){q(x,y,len,2,'#8a5a3a');q(x+len,y,3,1,'#6a4228');}else{q(x,y,2,len,'#8a5a3a');q(x,y+len,1,3,'#6a4228');}
  }
}
function telhas(q,w,h,L,r){
  const st=L.tex==='slate'||L.tex==='tile'?5:4,vert=L.shape==='gableV';
  const bloco=(x,y,bw,bh,dk)=>{
    const k=faceK(L,w,h,x+bw/2,y+bh/2)+dk;q(x,y,bw,bh,tom(L,k));
    for(let j=st-1;j<(vert?bw:bh);j+=st){if(vert)q(x+j,y,1,bh,tom(L,k-.14));else q(x,y+j,bw,1,tom(L,k-.14));}
  };
  for(let i=0,n=Math.round(w*h/1100);i<n;i++){   // telhas soltas de outro tom
    const x=rnd(r,3,w-12),y=rnd(r,3,h-12),u=r();
    bloco(x,y,vert?st-1:rnd(r,4,6),vert?rnd(r,4,6):st-1,u<.5?-.1:.08);
  }
  for(let i=0,n=1+Math.round(w*h/9000);i<n;i++){   // remendo: um grupo de telhas novas, em degraus
    const bw=rnd(r,12,20),x=rnd(r,4,w-bw-8),y=rnd(r,5,h-22),dk=r()<.5?.11:-.12;
    for(let j=0;j<3;j++)bloco(x+(vert?j*st:rnd(r,-3,3)),y+(vert?rnd(r,-3,3):j*st),vert?st-1:bw,vert?bw:st-1,dk);
  }
  const x=rnd(r,8,w-14),y=rnd(r,8,h-16),k=faceK(L,w,h,x,y);   // uma telha quebrada
  q(x,y,5,st-1,tom(L,k-.3));q(x+1,y+st-2,3,1,'#6a4a2c');q(x,y+st,5,1,tom(L,k+.16));
}
/* quatro águas: o desenho base só tinha linhas corridas; entram as juntas desencontradas de cada telha */
function juntasHip(q,w,h,L){
  const m=Math.floor(Math.min(w,h)/2);
  for(let y=0,row=0;y<h-3;y+=4,row++){const d=Math.min(Math.min(y,h-1-y),m);for(let x=d+4+(row%2)*3;x<w-d-2;x+=6)q(x,y,1,3,tom(L,(y<h/2?.14:-.2)-.08));}
  for(let x=3,col=0;x<m;x+=4,col++)for(let y=x+4+(col%2)*3;y<h-x-3;y+=6){q(x-3,y,3,1,tom(L,-.14));q(w-x,y,3,1,tom(L,-.26));}
}
function domoAneis(q,w,h,L,H){
  const rd=Math.round(Math.min(w,h)*.26),cx=Math.round(w*(.35+H(12)*.3)),cy=Math.round(h*.46),col=H(13)<.5?'#e8dcc0':shadeCol(L.roof,.25);
  for(let k=1,y=-rd+5;y<rd-1;y+=5,k++){
    const bojo=x=>y+Math.round(3*(1-x*x/(rd*rd))),hf=Math.floor(Math.sqrt(rd*rd-y*y))-1;
    for(let x=-hf;x<=hf;x++){const yy=Math.min(bojo(x),Math.floor(Math.sqrt(rd*rd-x*x))-1);q(cx+x,cy+yy,1,1,shadeCol(col,x<0?-.17:-.27));}
    for(let x=-hf+3+(k%2)*4;x<hf-1;x+=8)q(cx+x,cy+bojo(x)-4,1,3,shadeCol(col,x<0?-.14:-.24));
  }
}

/* devolve um q que não pinta dentro do bloco alto nem da cúpula */
function fora(q,w,h,L,H){
  if(L.shape==='flatStep'&&L._blk){
    const [bx,by,bw,bh]=L._blk;
    return (x,y,ww,hh,col)=>{
      const y0=Math.max(y,by),y1=Math.min(y+hh,by+bh+3);
      if(y1<=y0||x+ww<=bx||x>=bx+bw+2){q(x,y,ww,hh,col);return;}
      if(y0>y)q(x,y,ww,y0-y,col);if(y+hh>y1)q(x,y1,ww,y+hh-y1,col);
      if(x<bx)q(x,y0,bx-x,y1-y0,col);if(x+ww>bx+bw+2)q(bx+bw+2,y0,x+ww-bx-bw-2,y1-y0,col);
    };
  }
  if(L.shape==='dome'){
    const rd=Math.round(Math.min(w,h)*.26),cx=Math.round(w*(.35+H(12)*.3)),cy=Math.round(h*.46);
    return (x,y,ww,hh,col)=>{
      x=Math.round(x);y=Math.round(y);ww=Math.round(ww);hh=Math.round(hh);
      if(y+hh<=cy-rd-3||y>=cy+rd+4||x+ww<=cx-rd||x>=cx+rd+3){q(x,y,ww,hh,col);return;}
      for(let j=y;j<y+hh;j++){
        const d=j-cy,hf=Math.abs(d)<=rd?Math.floor(Math.sqrt(rd*rd-d*d))+2:0;
        if(!hf){q(x,j,ww,1,col);continue;}
        if(x<cx-hf)q(x,j,Math.min(ww,cx-hf-x),1,col);
        if(x+ww>cx+hf){const a=Math.max(x,cx+hf);q(a,j,x+ww-a,1,col);}
      }
    };
  }
  return q;
}
function telhadoSuperficie(q,w,h,L,H,b){
  if(w<30||h<30)return;
  const r=mkRng(H(101));
  if(planoDe(L)){
    const q0=q;q=fora(q,w,h,L,H);
    if(selectedMap==='desert'&&b.type!=='mil')barro(q,w,h,L,r);
    else{
      mantas(q,w,h,L,r);
      if(L.tex==='gravel'||L.tex==='plain')pedrinhas(q,w,h,L,r);
      remendos(q,w,h,L,r,1+Math.round(w*h/14000));
      rachaduras(q,w,h,r,tom(L,-.2),Math.round(w*h/14000));
      ralo(q,w,h,L,r);
      if(selectedMap==='forest')for(let i=0,n=Math.round(w*h/4500);i<n;i++){const x=rnd(r,3,w-14),y=rnd(r,3,h-12);mancha(q,x,y,rnd(r,6,13),rnd(r,3,5),r()<.5?'#3f7a35':'#56683f',null,r);q(x+2,y+1,2,1,'#4aa347');}
    }
    q=q0;
    if(L._blk&&L.shape==='flatStep'){   // o bloco alto também tem emendas e um remendo
      const [bx,by,bw,bh]=L._blk;
      const meio=by+Math.round(bh/2);q(bx+2,meio,bw-4,1,tom(L,-.06));q(bx+2,meio+1,bw-4,1,tom(L,.18));
      q(bx+4,by+bh-11,8,5,tom(L,-.12));q(bx+4,by+bh-11,8,1,tom(L,.22));
    }
    if(L.shape==='dome')domoAneis(q,w,h,L,H);
    return;
  }
  if(L.tex==='thatch')return;
  if(selectedMap==='desert'&&(L.tex==='plain'||L.tex==='gravel')){barro(q,w,h,L,r);return;}
  if(L.tex==='gravel'||L.tex==='plain'||L.tex==='concrete'){mantas(q,w,h,L,r);remendos(q,w,h,L,r,1+Math.round(w*h/12000));return;}
  if(L.tex==='metal'){chapas(q,w,h,L,r);return;}
  if(L.shape==='hip')juntasHip(q,w,h,L);
  telhas(q,w,h,L,r);
}

/* ---- neve ---- */
function telhadoNeve(q,w,h,L,H,lite){
  const r=mkRng(H(18)),rg=L._rg;
  const monte=(x,y,bw,bh)=>{const rows=mancha(q,x,y,bw,bh,BRANCO,SOMBRA,r);const u=rows[rows.length-1];if(rows.length>3)q(u[0]+2,y+rows.length-1,u[1]-u[0]-4,1,NEVE);};
  if(planoDe(L)){
    if(lite){q(3,3,w-6,2,BRANCO);for(let x=4;x<w-10;x+=rnd(r,6,13))q(x,5,rnd(r,4,9),rnd(r,1,2),BRANCO);for(let i=0,n=2+Math.round(w*h/2600);i<n;i++)monte(rnd(r,4,w-22),rnd(r,6,h-16),rnd(r,8,18),rnd(r,3,5));return;}
    q(3,3,w-6,h-8,NEVE);
    for(let i=0,n=Math.round(w*h/900);i<n;i++){const bw=rnd(r,16,34),x=rnd(r,3,Math.max(4,w-bw-3)),y=rnd(r,4,h-14),m=rnd(r,3,5);mancha(q,x,y,bw,m,BRANCO,SOMBRA,r);}   // ondas sopradas pelo vento
    for(let x=3;x<w-6;x+=6){q(x,3,6,rnd(r,2,5),BRANCO);q(x,h-5-rnd(r,2,4),6,5,BRANCO);}   // acúmulo encostado nas muretas
    for(let y=6;y<h-10;y+=6){q(3,y,rnd(r,2,5),6,BRANCO);const d=rnd(r,2,5);q(w-3-d,y,d,6,BRANCO);}
    for(let i=0,n=1+Math.round(w*h/16000);i<n;i++){   // trechos varridos: a laje aparece, com a borda de neve mais alta em cima
      const bw=rnd(r,30,52),bh=rnd(r,7,10),x=rnd(r,6,Math.max(7,w-bw-7)),y=rnd(r,8,h-bh-12);
      mancha(q,x-1,y-2,bw+2,bh,SOMBRA,null,r);mancha(q,x,y,bw,bh,tom(L,.04),null,r);
      for(let k=0;k<4;k++)q(x+rnd(r,3,bw-7),y+rnd(r,1,bh-2),rnd(r,2,5),1,k%2?tom(L,-.2):NEVE);
    }
    for(let i=0,n=Math.round(w*h/700);i<n;i++)q(rnd(r,4,w-6),rnd(r,5,h-10),2,1,r()<.5?SOMBRA:BRANCO);
    return;
  }
  const hv=L.heavy&&!lite,v=L.shape==='gableV';
  for(let x=0;x<w;x+=3){const d=lite?rnd(r,2,3):hv?rnd(r,3,8):rnd(r,3,6);q(x,0,3,d,BRANCO);q(x,d,3,1,SOMBRA);}   // beiral de trás
  if(v){for(let y=0,dl=2,dr=2;y<h-3;y+=4){dl=Math.max(1,Math.min(3,dl+rnd(r,-1,1)));dr=Math.max(1,Math.min(3,dr+rnd(r,-1,1)));q(rg-dl,y,dl+dr,4,BRANCO);q(rg+dr,y,1,4,SOMBRA);}}
  else if(rg){
    if(hv){
      let dd=rg*.8;for(let x=0;x<w;x+=3){dd=Math.max(rg*.55,Math.min(rg-2,dd+rnd(r,-2,2)));const d=Math.round(dd);q(x,0,3,d,BRANCO);q(x,d,3,1,SOMBRA);q(x,d-3,3,3,NEVE);}
      for(let i=0,n=Math.round(w*rg/900);i<n;i++)mancha(q,rnd(r,2,w-30),rnd(r,4,Math.max(5,Math.round(rg*.5))),rnd(r,18,30),rnd(r,2,3),NEVE,null,r);
    }
    let d=3;for(let x=0;x<w;x+=4){d=Math.max(2,Math.min(hv?6:4,d+rnd(r,-1,1)));q(x,rg-2,4,d,BRANCO);q(x,rg-2+d,4,1,SOMBRA);}   // cumeeira
  }else if(L.shape==='shed')for(let x=0;x<w;x+=4)q(x,2,4,rnd(r,2,4),BRANCO);
  /* acúmulo contínuo na beira de baixo, onde a neve escorrega e para */
  if(!lite){let d=5;for(let x=1;x<w-1;x+=4){d=Math.max(2,Math.min(8,d+rnd(r,-2,2)));const ww=Math.min(4,w-1-x);q(x,h-3-d,ww,d,BRANCO);q(x,h-4-d,ww,1,NEVE);q(x,h-3,ww,1,SOMBRA);}}
  else for(let x=1;x<w-4;x+=rnd(r,4,9))q(x,h-4,rnd(r,3,6),2,BRANCO);
  /* poucas placas largas e baixas, deitadas no sentido das fiadas */
  const n=lite?1+Math.round(w*h/6000):2+Math.round(w*h/5200);
  for(let i=0;i<n;i++){
    const bw=lite?rnd(r,9,15):rnd(r,20,40),bh=lite?rnd(r,2,3):rnd(r,3,6);
    const x=rnd(r,2,Math.max(3,w-bw-3)),y=Math.round(h*(i%2?.62:.2)+r()*h*(i%2?.18:.22));
    monte(x,y,bw,bh);
    if(!lite&&i%2===0)monte(x+rnd(r,4,12),y+bh-1,bw*.5,3);
  }
}

/* ---- peças em 3/4: cada uma tem sombra no telhado, frente mais escura e topo mais claro. o=[largura, altura, desenho] ---- */
const P={
  alcapao:[14,13,(q,x,y)=>{q(x+2,y+11,14,3,'rgba(0,0,0,.3)');q(x,y+8,14,5,'#555a68');q(x,y,14,8,'#6e7882');q(x,y,14,1,'#b8c0c8');q(x+2,y+2,10,5,'#555a68');q(x+2,y+2,10,1,'#2a2e34');q(x+6,y+5,3,1,'#b8c0c8');}],
  duto:[34,11,(q,x,y)=>{q(x+3,y+9,34,3,'rgba(0,0,0,.3)');q(x,y+4,34,7,'#6e7882');q(x,y,34,4,'#b8c0c8');q(x,y,34,1,'#f2f8fc');for(let i=7;i<34;i+=9){q(x+i,y,1,4,'#6e7882');q(x+i,y+4,1,7,'#555a68');}q(x,y+10,34,1,'#555a68');q(x+29,y-2,5,3,'#6e7882');q(x+29,y-2,5,1,'#b8c0c8');}],
  canos:[26,8,(q,x,y)=>{for(let i=0;i<2;i++){const yy=y+i*4;q(x+1,yy+2,26,1,'rgba(0,0,0,.28)');q(x,yy,26,2,'#6e7882');q(x,yy,26,1,'#b8c0c8');}for(const i of [3,21]){q(x+i,y-1,2,8,'#2a2e34');q(x+i,y-1,2,1,'#555a68');}}],
  exaustor:[9,12,(q,x,y)=>{q(x+2,y+10,9,3,'rgba(0,0,0,.3)');q(x+1,y+5,7,6,'#555a68');q(x+1,y+5,2,6,'#6e7882');q(x,y+3,9,3,'#6e7882');q(x,y,9,3,'#b8c0c8');q(x+2,y+1,5,1,'#555a68');q(x+1,y,7,1,'#f2f8fc');}],
  condensador:[15,13,(q,x,y)=>{q(x+2,y+11,15,3,'rgba(0,0,0,.3)');q(x,y+6,15,7,'#6e7882');for(let i=8;i<12;i+=2)q(x+1,y+i,13,1,'#555a68');q(x,y,15,6,'#b8c0c8');q(x,y,15,1,'#f2f8fc');q(x+4,y+1,7,4,'#555a68');q(x+5,y+2,5,2,'#2a2e34');}],
  claraboia:[24,12,(q,x,y)=>{q(x+2,y+10,24,3,'rgba(0,0,0,.3)');q(x,y+8,24,4,'#555a68');q(x,y,24,8,'#6e7882');q(x+1,y+1,22,6,'#2b4a63');q(x+1,y+1,22,2,'#3a82b4');for(let i=6;i<22;i+=6)q(x+i,y+1,1,6,'#6e7882');q(x+3,y+2,3,1,'#f2f8fc');q(x+4,y+3,2,1,'#f2f8fc');}],
  translucida:[40,7,(q,x,y)=>{q(x,y,40,7,'#6e7882');q(x+1,y+1,38,5,'#8ab4c8');q(x+1,y+1,38,1,'#b8c0c8');for(let i=5;i<40;i+=5)q(x+i,y+1,1,5,'#6e7882');}],
  tabuas:[22,9,(q,x,y)=>{q(x+2,y+8,21,2,'rgba(0,0,0,.28)');q(x,y+4,22,3,'#9a7448');q(x,y+4,22,1,'#c89a5c');q(x,y+7,22,1,'#4a301b');q(x+2,y,19,3,'#6a4a2c');q(x+2,y,19,1,'#9a7448');q(x+2,y+3,19,1,'#4a301b');}],
  caixa:[11,12,(q,x,y)=>{q(x+2,y+10,11,3,'rgba(0,0,0,.3)');q(x,y+5,11,7,'#6a4a2c');q(x,y,11,5,'#9a7448');q(x,y,11,1,'#c89a5c');q(x,y+5,11,1,'#4a301b');q(x+5,y+6,1,6,'#4a301b');q(x+1,y+2,9,1,'#6a4a2c');}],
  pneu:[11,8,(q,x,y)=>{q(x+2,y+6,11,3,'rgba(0,0,0,.3)');q(x+2,y,7,1,'#2a2e34');q(x,y+1,11,6,'#2a2e34');q(x+2,y+7,7,1,'#1c1410');q(x+2,y+1,7,1,'#555a68');q(x+4,y+3,3,2,'#1c1410');}],
  sacos:[20,10,(q,x,y)=>{q(x+2,y+8,20,3,'rgba(0,0,0,.3)');const saco=(a,b)=>{q(x+a+1,y+b,8,1,'#c89a5c');q(x+a,y+b+1,10,3,'#9a7448');q(x+a+1,y+b+4,8,1,'#6a4a2c');};saco(0,5);saco(10,5);saco(5,0);}],
  varal:[28,13,(q,x,y)=>{q(x+2,y+11,28,2,'rgba(0,0,0,.2)');q(x,y,2,12,'#555a68');q(x+26,y,2,12,'#555a68');q(x+2,y+1,24,1,'#b8c0c8');const cl=['#de3a2c','#f2f8fc','#3a82b4','#e6c840'];for(let i=0;i<4;i++){q(x+4+i*6,y+2,4,6-(i%2),cl[i]);q(x+4+i*6,y+2,4,1,'#2a2e34');}}],
  potes:[19,11,(q,x,y)=>{const pote=(a,b,g)=>{q(x+a+2,y+b+g+1,g+1,2,'rgba(0,0,0,.28)');q(x+a+1,y+b,g-2,1,'#4a301b');q(x+a,y+b+1,g,g-1,'#8a3a28');q(x+a+1,y+b+g,g-2,1,'#6a2a1e');q(x+a,y+b+2,2,g-4,'#c07a4a');q(x+a+1,y+b+1,g-2,1,'#c07a4a');};pote(0,0,9);pote(11,3,7);}],
  secagem:[24,13,(q,x,y)=>{q(x+1,y+12,24,2,'rgba(0,0,0,.25)');q(x,y,24,12,'#9a7448');q(x,y,24,1,'#c89a5c');q(x,y+11,24,1,'#6a4a2c');q(x+2,y+2,20,8,'#c89a5c');for(let j=2;j<9;j+=2)for(let i=3+(j%4)/2;i<20;i+=3){q(x+i,y+j,2,1,'#de3a2c');q(x+i,y+j+1,1,1,'#8e1a14');}}],
  tapete:[22,12,(q,x,y)=>{q(x+1,y+11,22,2,'rgba(0,0,0,.22)');q(x,y,22,11,'#6a4a2c');q(x+1,y+1,20,9,'#9a7448');for(let j=3;j<9;j+=3)q(x+1,y+j,20,1,'#8e1a14');for(let i=4;i<20;i+=4)q(x+i,y+5,2,1,'#2b4a63');for(let j=1;j<11;j+=2){q(x-1,y+j,1,1,'#c89a5c');q(x+22,y+j,1,1,'#c89a5c');}}]
};
/* por tipo, grupos [peça, quantas em fila]: o primeiro é o equipamento principal; os pequenos ficam perto da borda */
const LISTAS={
  apartment:[['exaustor',3],['varal',1],['alcapao',1],['canos',1],['tabuas',1]],
  office:[['condensador',3],['claraboia',2],['duto',1],['canos',1],['exaustor',2]],
  market:[['claraboia',3],['duto',2],['condensador',3],['canos',1]],
  warehouse:[['translucida',3],['translucida',2],['exaustor',3],['tabuas',1]],
  clinic:[['claraboia',2],['duto',1],['exaustor',2],['alcapao',1],['canos',1]],
  hospital:[['condensador',2],['duto',1],['exaustor',2],['canos',1],['alcapao',1]],
  firehouse:[['exaustor',3],['duto',1],['alcapao',1],['canos',1]],
  police:[['condensador',2],['exaustor',2],['alcapao',1],['canos',1]],
  radio:[['canos',1],['alcapao',1]],
  gas:[['exaustor',2],['canos',1],['alcapao',1]],
  garage:[['pneu',2],['tabuas',1],['alcapao',1],['caixa',2]],
  shop:[['duto',1],['exaustor',2],['alcapao',1],['caixa',2],['tabuas',1]],
  mil:[['sacos',3],['caixa',2],['alcapao',1]],
  house:[['exaustor',2],['alcapao',1],['varal',1],['caixa',1]]
};
const DESERTO=[['potes',2],['secagem',1],['alcapao',1],['tapete',1],['tabuas',1],['caixa',2]];
/* áreas que o desenho próprio de cada prédio usa por cima do telhado (hospital, quartel, emissora, delegacia) ou que os enfeites fixos ocupam */
function reservados(b,w,h,L){
  const out=[],fh=bldFH(b),x0=b.x-3,y0=b.y-6-(fh-13),top=b.y-(fh-13),bot=b.y+b.h-fh,add=(x,y,ww,hh)=>out.push([x-x0,y-y0,ww,hh]);
  if(b.type==='hospital'){const cx=b.x+b.w/2,cy=(top+bot)/2;add(cx-42,cy-32,84,64);for(const [x,y] of [[b.x+18,top+18],[b.x+b.w-50,top+18],[b.x+b.w-50,bot-34]])add(x,y,34,23);}
  if(b.type==='firehouse')for(const x of [b.x+20,b.x+b.w-50]){add(x,top+18,34,23);add(x,bot-34,34,23);add(x,(top+bot)/2-28,30,38);}
  if(b.type==='radio'){add(b.x+18,top+20,34,23);add(b.x+b.w-44,top+18,24,28);add(b.x+44,top+b.h-37,b.w-48,8);}
  if(b.type==='police')add(b.x+b.w/2-14,b.y+b.h-38-(fh-13)-1,30,12);
  if(L.ext.includes('sign'))out.push([Math.round(w*.25)-2,h-17,Math.round(w*.5)+4,12]);
  if(L.ext.includes('cross'))out.push([Math.round(w/2-10),Math.round(h/2-10),20,20]);
  if(L.ext.includes('stripe'))out.push([0,h-11,w,11]);
  return out;
}
function telhadoObjetos(q,w,h,L,H,b,snowNow){
  L._pecas=[];
  if(!planoDe(L))return;
  const lista=selectedMap==='desert'&&b.type!=='mil'?DESERTO:(LISTAS[b.type]||LISTAS.house),r=mkRng(H(131));
  const sobe=L._tall?18:2;   // os equipamentos altos (tanque, antena, chaminé de fábrica) sobem acima do ponto sorteado
  const used=(L._used||[]).map(u=>[u[0]-2,u[1]-sobe,u[2]+4,u[3]+sobe+4]).concat(reservados(b,w,h,L));
  const livre=(x,y,ww,hh)=>used.every(u=>x>u[0]+u[2]+2||x+ww+2<u[0]||y>u[1]+u[3]+2||y+hh+2<u[1]);
  const quer=Math.max(2,Math.min(lista.length,Math.round(w*h/5200)));   // grupos
  let feitos=0;
  for(let g=0;g<lista.length&&feitos<quer;g++){
    const [nome,vezes]=lista[g],p=P[nome],passo=p[0]+5;
    let n=vezes;while(n>1&&n*passo>w*.55)n--;
    const ww=n*passo,hh=p[1]+4;if(ww>w-10||hh>h-14)continue;
    for(let t=0;t<40;t++){
      /* os grupos se alinham numa grade de 8 px: cada um num canto, depois onde couber */
      const zx=t<12?(g%2?.55:0):0,zy=t<12?((g>>1)%2?.55:0):0,zw=t<12?.45:1;
      let x=6+Math.round((w*zx+r()*Math.max(0,w*zw-ww-8))/8)*8,y=6+Math.round((h*zy+r()*Math.max(0,h*zw-hh-12))/8)*8;
      x=Math.min(x,w-ww-5);y=Math.min(y,h-hh-8);
      if(x<5||y<5||!livre(x,y,ww,hh))continue;
      used.push([x,y,ww,hh]);
      if(nome==='condensador'||nome==='exaustor'){q(x-2,y+p[1]+2,ww,1,tom(L,-.22));q(x-2,y+p[1]+3,ww,1,tom(L,.14));}   // cano que liga a fila
      for(let k=0;k<n;k++){
        const px=x+k*passo;L._pecas.push([nome,px,y,p[0],p[1]]);p[2](q,px,y);
        if(snowNow&&nome!=='varal'&&nome!=='canos'){q(px,y-1,p[0],2,BRANCO);q(px+2,y+1,Math.max(2,p[0]-6),1,NEVE);}
      }
      feitos++;break;
    }
  }
}
Object.assign(window,{telhadoSuperficie,telhadoNeve,telhadoObjetos,telhadoMancha:mancha});
})();
