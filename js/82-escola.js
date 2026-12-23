/* ============ ESCOLAS (cidade, desenho 8) ============
   6 por cidade, cada uma num quarteirao inteiro: o predio (porta ao sul) e a quadra poliesportiva ao lado.
   Onde ficam: schoolPlan escolhe quarteiroes largos e bem espalhados; schoolBlock (chamado no genCity, js/08) levanta predio, quadra e entrada.
   Interior: schoolTheme roda DEPOIS que o mundo inteiro nasceu (como igrejas e delegacias), so com gerador proprio: nao consome o _rng.
   Planta: duas salas de aula nos fundos; na frente o corredor de entrada e a biblioteca. Os livros de habilidade so existem aqui. */
(function(){
const SCHOOL_N=6, NEED={w:304,h:236};
const BOOKS=['book_coleta','book_combate','book_oficio','book_exploracao'];
const BOOK_XP=40;
const hsh=(x,y,k)=>(((x*73856093)^(y*19349663)^((k||0)*83492791))>>>0)%1000/1000;
const K=window.civicKit;

/* ---------- itens, icones e loot ---------- */
/* livro fechado em 3/4: capa com o simbolo da habilidade, lombada escura e folhas aparecendo embaixo */
const bookIcon=(c,d,sym)=>{
  const g=['.'+d.repeat(10)+'.'];
  for(let i=0;i<9;i++)g.push(d+d+c+sym[i]+c+d);
  g.push(d+d+c.repeat(9)+d,'.'+d+'W'.repeat(9)+d,'..'+d+'C'.repeat(8)+d,'...'+d.repeat(8)+'.');
  return g.map(r=>(r+'............').slice(0,12));
};
const emblem=(c,rows)=>rows.map(r=>r.split('').map(ch=>ch==='.'?c:ch).join(''));
PXG.book_coleta=bookIcon('g','K',emblem('g',['.......','....GG.','..GGGG.','.GGGGG.','.GGWGG.','..WGG..','.W.....','W......','.......']));
PXG.book_combate=bookIcon('r','K',emblem('r',['.......','.....S.','....SW.','...SW..','Y.SW...','.YW....','..Y....','.N.Y...','.......']));
PXG.book_oficio=bookIcon('e','k',emblem('e',['.......','..SSS..','.SSSSS.','..SnS..','...n...','...n...','...n...','...n...','.......']));
PXG.book_exploracao=bookIcon('B','H',emblem('B',['.......','...W...','..WTW..','.WWTWW.','WWWKWWW','.WWSWW.','..WSW..','...W...','.......']));
Object.assign(ITEMS,{
  book_coleta:{n:'Livro de Coleta',e:'book_coleta'}, book_combate:{n:'Livro de Combate',e:'book_combate'},
  book_oficio:{n:'Livro de Ofício',e:'book_oficio'}, book_exploracao:{n:'Livro de Exploração',e:'book_exploracao'}
});
/* ler gasta o livro e rende XP da habilidade (js/48). No nivel maximo nao ha o que aprender: o livro fica no inventario */
function bookRead(it){
  if(!BOOKS.includes(it)||!window.PROG||!P||P.dead)return false;
  const id=it.slice(5);
  if(PROG.nivel(id)>=PROG.TAB.nivelMax)return false;
  PROG.xp(id,BOOK_XP);
  say('Você leu o '+ITEMS[it].n);
  return true;
}

LOOT.school={water:30,food:18,cloth:8,bandage:14,medkit:3,backpack:6,bat:3,flashlight:2};
BLD_NO.school=['seed','katana','arrows','axe','pistol','ammo','smg','shotgun','rifle'];   // escola nao guarda arma nem municao
Object.assign(FURN,{
  sdesk:[14,13,'free',0], tdesk:[24,11,'along',1], blackboard:[40,5,'along',0], lockers:[30,8,'along',1],
  mural:[22,5,'along',0], libshelf:[24,8,'along',1], bebedouro:[14,8,'along',0], globe:[9,9,'along',0]
});
if(window.intAlto)for(const k of ['blackboard','lockers','mural','libshelf'])intAlto[k]=1;
Object.assign(FLOOT,{
  libshelf:{book_coleta:.5,book_combate:.5,book_oficio:.5,book_exploracao:.5,cloth:1,water:2,food:1},
  tdesk:{water:3,food:2,bandage:1}, lockers:{food:3,water:3,cloth:3,backpack:2,bat:.6,bandage:2,flashlight:.5},
  'schlib:desk':{water:3,food:2,cloth:1}
});

/* ---------- onde ficam ---------- */
function schoolPlan(blocks,crash){
  const lr=mkRng(hsh(Math.round(crash.cx),Math.round(crash.cy),71)*.999);
  const cand=blocks.filter(b=>!b.civic&&(b.zone==='res'||b.zone==='com')&&b.bw>=NEED.w&&b.bh>=NEED.h&&Math.hypot(b.cx-crash.cx,b.cy-crash.cy)>500);
  const picked=[];
  for(let i=0;i<SCHOOL_N;i++){
    let best=null,bs=-1;
    for(const b of cand){
      if(b.school)continue;
      let d=1800;for(const q of picked)d=Math.min(d,Math.hypot(b.cx-q.cx,b.cy-q.cy));
      const sc=d*(.75+lr()*.5);if(sc>bs){bs=sc;best=b;}
    }
    if(!best)break;
    best.school=1;picked.push(best);
  }
}

/* ---------- o quarteirao: predio, quadra e entrada ---------- */
function schoolBlock(b){
  const m=8,lado=14,CW=Math.round(clamp(b.bw-2*lado-m-188,96,112)),SW=Math.round(clamp(b.bw-2*lado-m-CW,172,196)),   // lado: folga ate a calcada lateral, a mesma dos outros predios
       SH=Math.round(clamp(b.bh-44,160,176));
  const left=hsh(b.bx,b.by,73)<.5,x0=b.bx+Math.round((b.bw-SW-CW-m)/2);   // left: quadra a oeste
  const sx=left?x0+CW+m:x0,qx=left?x0:x0+SW+m,yf=b.by+b.bh-28;
  addBuilding(sx,yf-SH,SW,SH,'school');
  const h=blds[blds.length-1],dc=Math.round(h.doorX+h.door/2),qh=Math.min(216,yf+8-(b.by+12)),qy=yf+8-qh,qc=Math.round(qx+CW/2);
  cityPaint.push({k:'court',x:qx,y:qy,w:CW,h:qh});
  const deco=(type,x,y,o)=>decorations.push(Object.assign({x:Math.round(x),y:Math.round(y),type,solid:true,seed:hsh(Math.round(x),Math.round(y),21)},o||{}));
  deco('goal_n',qc,qy+22);                       // trave do norte, de frente
  deco('goal_s',qc,qy+qh-5);                     // trave do sul, vista por tras
  deco('ball',qc+Math.round((hsh(qx,qy,74)-.5)*40),qy+Math.round(qh*(.4+hsh(qx,qy,75)*.25)),{solid:false});
  /* entrada: caminho de pedra ate a calcada, mastro, bancos e canteiros */
  cityPaths.push({x:dc-13,y:yf,w:26,h:b.by+b.bh-yf});
  const fl=left?1:-1;                            // mastro do lado oposto a quadra
  deco('mastro',dc+fl*26,yf+14);
  for(const s of [-1,1]){
    deco('bench',dc+s*52,yf+14,{dir:'s'});
    for(let i=0;i<5;i++)cityDecor.push({x:dc+s*(18+i*4),y:yf+22+((i&1)*3),t:'flower',c:(i+(s>0?2:0))%4});
    for(const off of [72,90])if(dc+s*off>sx+6&&dc+s*off<sx+SW-6)cityDecor.push({x:dc+s*off,y:yf+20,t:'bush',c:(off/18)%3|0});
  }
}

/* ---------- interior ---------- */
function planInside(b){
  const wall=K.clearPlan(b),ix=b.x+WT,iy=b.y+WT,iw=b.w-2*WT,ih=b.h-2*WT,bottom=iy+ih,left=hsh(b.x,b.y,76)<.5;   // left: biblioteca a oeste
  const hh=Math.round(clamp(ih*.36,52,60)),wy=bottom-hh-IWT,ch=wy-iy,cw=Math.floor((iw-IWT)/2),vx=ix+cw;
  const lw=Math.round(clamp(cw-GAPW-8,44,54)),lx=left?ix+lw:ix+iw-lw-IWT;
  const gA=vx-GAPW-3,gB=vx+IWT+3,gy=wy+IWT+Math.round((hh-GAPW)/2);
  wall({x:vx,y:iy,w:IWT,h:ch});                                           // entre as duas salas
  wall({x:ix,y:wy,w:gA-ix,h:IWT});wall({x:gA+GAPW,y:wy,w:gB-gA-GAPW,h:IWT});wall({x:gB+GAPW,y:wy,w:ix+iw-gB-GAPW,h:IWT});
  K.gapH(b,gA,wy);K.gapH(b,gB,wy);
  wall({x:lx,y:wy+IWT,w:IWT,h:gy-wy-IWT});wall({x:lx,y:gy+GAPW,w:IWT,h:bottom-gy-GAPW});K.gapV(b,lx,gy);
  const hall={x:left?lx+IWT:ix,y:wy+IWT,w:iw-lw-IWT,h:hh,k:'schall',fl:'schfloor'};
  const lib={x:left?ix:lx+IWT,y:wy+IWT,w:lw,h:hh,k:'schlib',fl:'carpet'};
  const ca={x:ix,y:iy,w:cw,h:ch,k:'class',fl:'wood'},cb={x:vx+IWT,y:iy,w:ix+iw-vx-IWT,h:ch,k:'class',fl:'wood'};
  b.rooms=[hall,lib,ca,cb];K.linkNav(b);
  return {hall,lib,classes:[ca,cb],bottom,left};
}
function furnish(b,p,lr){
  const P_=intPlacer(b,p.bottom,lr),{wall}=P_,{hall,lib,classes,left}=p;
  const out=left?'r':'l',inn=left?'l':'r';
  wall(hall,'lockers',['t',out],.9);wall(hall,'lockers',[out,'t'],.2);
  wall(hall,'mural',['t',out],.5);
  wall(hall,'bebedouro',[out,'b'],.8);
  wall(lib,'libshelf',['t'],.5);wall(lib,'libshelf',[inn,'t'],.6);wall(lib,'libshelf',[inn,'b','t'],.9);
  wall(lib,'desk',['b',inn],0);wall(lib,'globe',['b',inn],1);
  /* salas de aula: quadro, mesa do professor e as carteiras viradas para o quadro */
  classes.forEach((r,side)=>{
    K.fixed(b,P_,r,'blackboard',r.x+Math.round((r.w-40)/2),r.y,40,5);
    K.fixed(b,P_,r,'tdesk',side?r.x+r.w-30:r.x+6,r.y+13,24,11);
    const cols=r.w>=74?3:2,xs=[];for(let i=0;i<cols;i++)xs.push(Math.round(r.x+6+i*(r.w-26)/(cols-1)));
    for(let y=r.y+34;y+13<=r.y+r.h-4;y+=20)for(const x of xs)K.fixed(b,P_,r,'sdesk',x,y,14,13);
    wall(r,'plant',[side?'r':'l'],0);
  });
}
/* 2 livros em toda biblioteca (as vezes 3), sempre de assuntos diferentes */
function bookBonus(b,lr){
  let spots=b.furn.filter(f=>f.k==='libshelf');if(!spots.length)spots=b.furn.filter(f=>f.loot);if(!spots.length)return;
  const n=2+(lr()<.35?1:0),first=Math.floor(lr()*BOOKS.length);
  for(let i=0;i<n;i++){
    const f=spots[i%spots.length];
    items.push({t:BOOKS[(first+i)%BOOKS.length],x:Math.round(f.x+f.w/2+(lr()*6-3)),y:Math.round(f.y+f.h/2+(lr()*4-2)),h:true});
  }
}
function schoolTheme(){
  if(selectedMap!=='city')return;
  const courts=cityPaint.filter(q=>q.k==='court');
  if(courts.length){   // nada no meio da quadra (so filtra, nao sorteia)
    const out=o=>!courts.some(q=>o.x>q.x-6&&o.x<q.x+q.w+6&&o.y>q.y-4&&o.y<q.y+q.h+6);
    trees=trees.filter(out);rocks=rocks.filter(out);
  }
  /* poste de rua nao fica na frente da porta da escola */
  for(const q of blds)if(q.type==='school'){const dc=q.doorX+q.door/2,f=q.y+q.h;decorations=decorations.filter(d=>!(d.type==='lamp'&&Math.abs(d.x-dc)<34&&d.y>f&&d.y<f+48));}
  for(let bi=0;bi<blds.length;bi++){
    const b=blds[bi];if(b.type!=='school')continue;
    const lr=mkRng(((Math.round(b.x)*173+Math.round(b.y)*97+(b.w|0)*23+(b.h|0))%99991)/99991);
    if(b._hearth){b._hearth=null;if(window.bldDropChimney)bldDropChimney(b);}
    furnish(b,planInside(b),lr);
    for(const r of b.rooms)r.sd=Math.floor(lr()*997);
    b.doors=[{bi,di:0,r:{x:b.doorX,y:b.y+b.h-WT,w:b.door,h:WT},front:1,v:0,open:0,hp:1}];
    for(const g of b.gaps)b.doors.push({bi,di:b.doors.length,r:g.r,v:g.v?1:0,open:0,hp:1});
    K.moveLoot(b,lr);
    bookBonus(b,lr);
  }
}

/* ====================== PISO DO CORREDOR ====================== */
const floorBefore=floorDraw;
floorDraw=function(c,r,ox,oy){
  if(r.fl!=='schfloor')return floorBefore(c,r,ox,oy);
  for(let y=r.y,j=0;y<r.y+r.h;y+=10,j++)for(let x=r.x,i=0;x<r.x+r.w;x+=10,i++){
    const w=Math.min(10,r.x+r.w-x),h=Math.min(10,r.y+r.h-y);
    c.fillStyle=(i+j)&1?'#b8ac8c':'#cfc4a4';c.fillRect(Math.round(x-ox),Math.round(y-oy),w,h);
    c.fillStyle='rgba(0,0,0,.1)';c.fillRect(Math.round(x-ox),Math.round(y-oy),w,1);
  }
};

/* ====================== MOVEIS EM 3/4 ====================== */
if(window.FURN34){
const PEC=FURN34.PIECES;
Object.assign(PEC,{
  sdesk(K_){const w='#b88a52',m='#5a626a';
    for(const u of [1,12])for(const v of [0,5])K_.box(u,v,1,1,0,6,m);                          // pes da carteira
    K_.box(0,0,14,7,6,8,'#8a6436',{top:w,t:T=>{T(3,2,6,4,'#f4f0e4');T(4,3,4,1,'#8a9ab0');T(10,2,1,4,'#e0b040');}});
    for(const u of [3,10])for(const v of [8,11])K_.box(u,v,1,1,0,3,m);                         // cadeira
    K_.box(3,8,8,4,3,5,'#3a6aa8',{top:'#5a8ac8'});K_.box(3,12,8,1,4,10,'#2e5890',{top:'#5a8ac8'});},
  tdesk(K_){const L=K_.len,D=K_.dep;
    K_.box(0,0,L,D,0,10,'#7a5230',{top:'#a87a48',face:F=>{F(2,2,F.w-4,F.h-4,'rgba(0,0,0,.18)');F((F.w>>1)-2,3,4,1,'#d8b860');},
      t:T=>{T(3,3,7,5,'#f4f0e4');T(4,4,5,1,'#8a9ab0');T(L-7,3,3,3,'#c83a2a');T(L-6,2,1,1,'#3e7a2e');}});},
  blackboard(K_){const L=K_.len;
    K_.box(0,0,L,2,5,21,'#8a5a30',{top:'#b08050',face:F=>{F(2,2,F.w-4,F.h-4,'#24563e');
      F(5,4,11,1,'#e8ece0');F(5,7,16,1,'#c8d4c8');F(5,10,8,1,'#c8d4c8');F(25,5,1,6,'#e8ece0');F(23,10,9,1,'#e8ece0');F(26,6,2,1,'#e8ece0');F(28,7,2,2,'#e8ece0');F(F.w-7,4,3,1,'#f0d860');}});
    K_.box(3,2,L-6,2,5,6,'#6a4426',{top:'#a87a48',t:T=>{T(7,2,3,1,'#f4f0e4');T(14,2,2,1,'#f0d860');T(L-12,2,5,2,'#5a5a62');}});},
  lockers(K_){const L=K_.len,D=K_.dep;
    K_.box(0,0,L,D,0,19,'#3e6a8e',{top:'#6a96b8',t:T=>{for(let u=0;u<L;u+=6){T(u,0,1,D,'rgba(0,0,0,.4)');T(u+2,D-3,3,1,'#1e3a52');T(u+2,D-2,1,1,'#d8dde2');}},face:F=>{
      if(F.kind!=='front'){F(1,2,F.w-2,1,'rgba(255,255,255,.14)');return;}
      for(let x=0;x<F.w;x+=6){F(x,0,1,F.h,'rgba(0,0,0,.4)');F(x+2,2,3,1,'#1e3a52');F(x+2,4,3,1,'#1e3a52');F(x+4,9,1,2,'#d8dde2');}}});},
  mural(K_){const L=K_.len;
    K_.box(0,0,L,2,7,20,'#6a4a2a',{top:'#8a6a42',face:F=>{F(1,1,F.w-2,F.h-2,'#b8905a');
      for(const [x,y,w,h,c] of [[2,2,5,6,'#f4f0e4'],[8,3,6,5,'#f0d860'],[15,2,4,7,'#e88a7a']])F(x,y,w,h,c);F(3,4,3,1,'#5a6a8a');F(9,5,4,1,'#8a6a2a');}});},
  libshelf:PEC.bookcase,
  bebedouro(K_){const L=K_.len,D=K_.dep;
    K_.box(1,0,L-2,D-1,0,9,'#aab2ba',{top:'#d8dde2',face:F=>{F(2,2,F.w-4,1,'#6a727a');F(2,5,F.w-4,1,'#6a727a');},t:T=>{T(3,2,L-6,D-4,'#7ac0e8');T(4,3,3,1,'#e8f8ff');}});
    K_.box(1,0,L-2,2,9,14,'#98a0a8',{top:'#c8ced4'});for(const u of [3,L-5])K_.box(u,2,2,2,11,13,'#e8eef4',{top:'#ffffff',flat:true});},
  globe(K_){K_.box(2,3,5,3,0,2,'#5a3a20',{top:'#8a5e38'});K_.box(4,4,1,1,2,7,'#c8a040');
    K_.cyl(4.5,4.5,4,7,12,'#2a6ab0',{top:'#5aa0d8',t:r=>{r(-2,-1,3,2,'#4a9a4a');r(1,0,2,1,'#4a9a4a');}});}
});
}

/* ====================== QUADRA, TRAVES, BOLA E MASTRO ====================== */
/* piso da quadra, pintado junto do chao da cidade (js/14). R desenha um retangulo no mundo */
function courtDraw(R,q){
  const x=q.x+5,y=q.y+5,w=q.w-10,h=q.h-10,cx=Math.round(q.x+q.w/2),cy=Math.round(q.y+q.h/2),L='#e8e6da';
  R(q.x,q.y,q.w,q.h,'#9a968c');R(q.x,q.y,q.w,1,'#c4c0b4');R(q.x,q.y+q.h,q.w,2,'#6a665e');
  R(x,y,w,h,'#3c7a62');
  const ar=Math.min(32,(w>>1)-8),ah=28;
  for(let j=0;j<ah;j++){   // areas das duas traves: meia elipse, com a linha na borda
    const k=Math.round(ar*Math.sqrt(1-(j*j)/(ah*ah))),n=Math.round(ar*Math.sqrt(1-((j+1)*(j+1))/(ah*ah)));
    for(const yy of [y+j,y+h-1-j]){R(cx-k,yy,2*k,1,'#b4683e');const e=Math.max(2,k-n+1);R(cx-k,yy,e,1,L);R(cx+k-e,yy,e,1,L);}
  }
  R(x,y,w,2,L);R(x,y+h-2,w,2,L);R(x,y,2,h,L);R(x+w-2,y,2,h,L);
  R(x,cy-1,w,2,L);
  const rx=19,ry=16;for(let a=0;a<64;a++){const t=a/64*6.2832;R(Math.round(cx+Math.cos(t)*rx)-1,Math.round(cy+Math.sin(t)*ry)-1,2,2,L);}
  R(cx-2,cy-2,4,4,L);
  for(let i=0;i<14;i++){   // desgaste: rachaduras e falhas na tinta (so hash da posicao)
    const px=x+3+Math.floor(hsh(q.x,q.y,90+i)*(w-14)),py=y+3+Math.floor(hsh(q.x,q.y,120+i)*(h-8));
    if(i&1){R(px,py,4,1,'rgba(10,20,14,.4)');R(px+3,py+1,5,1,'rgba(10,20,14,.4)');R(px+7,py+2,2,1,'rgba(10,20,14,.4)');}
    else R(px,py,3+(i%4),2+(i%3),'rgba(154,150,140,.45)');
  }
}
/* rede: fios claros e meio transparentes entre quatro cantos (linhas de cima e de baixo, da esquerda para a direita) */
function net(x0,x1,yt0,yt1,yb0,yb1){
  const col='rgba(232,236,240,.5)';
  for(let x=x0;x<=x1;x+=4)R(x,yt0,1,Math.max(1,yb0-yt0),col);
  const n=Math.max(1,Math.floor((yb0-yt0)/4));
  for(let i=0;i<=n;i++)R(x0,Math.round(yt0+i*(yb0-yt0)/n),x1-x0+1,1,col);
}
const post=(x,y0,y1)=>{R(x,y0,2,y1-y0,'#f0f2f4');R(x+1,y0,1,y1-y0,'#b8bec4');for(let y=y0+5;y<y1-3;y+=8)R(x,y,2,3,'#c83a2a');};
const bar=(x,y,w)=>{R(x,y,w,2,'#f0f2f4');R(x,y+2,w,1,'#8a9098');for(let i=4;i<w-4;i+=10)R(x+i,y,4,2,'#c83a2a');};
const DRAW={
  goal_n(x,y){   // de frente: rede atras (ao norte), traves na frente, tabela de basquete acima
    R(x-1,y-40,3,24,'#5a626a');R(x-1,y-40,1,24,'#9aa2ac');
    R(x-10,y-49,20,13,'#8a9098');R(x-9,y-48,18,11,'#f4f4ee');R(x-4,y-45,8,6,'#c83a2a');R(x-3,y-44,6,4,'#f4f4ee');
    net(x-17,x+16,y-27,0,y-9,0);
    R(x-17,y-28,34,1,'#c8ced4');R(x-18,y-27,1,18,'#c8ced4');R(x+17,y-27,1,18,'#c8ced4');R(x-17,y-9,34,1,'#8a9098');
    post(x-20,y-24,y);post(x+18,y-24,y);bar(x-20,y-25,40);
    for(const s of [-1,1]){R(x+s*19,y-26,1,2,'#e0e4e8');R(x+s*18,y-28,1,2,'#e0e4e8');}
    R(x-5,y-39,10,2,'#e86a20');R(x-5,y-37,2,2,'#e86a20');R(x+3,y-37,2,2,'#e86a20');R(x-3,y-36,6,1,'#ffa040');   // aro
    for(let i=0;i<4;i++){R(x-4+i*2+(i>1?1:0),y-35,1,5,'rgba(244,244,238,.8)');}
  },
  goal_s(x,y){   // vista por tras: as traves ficam do lado de la (ao norte) e a rede vem para a frente
    post(x-20,y-33,y-9);post(x+18,y-33,y-9);bar(x-20,y-34,40);
    R(x-6,y-52,2,2,'#e86a20');R(x+4,y-52,2,2,'#e86a20');R(x-6,y-51,12,1,'#e86a20');                              // aro, atras da tabela
    R(x-1,y-40,3,24,'#4a525a');
    R(x-10,y-50,20,13,'#8a9098');R(x-9,y-49,18,11,'#aab0b6');R(x-9,y-49,18,1,'#d8dde2');R(x-7,y-47,1,7,'#7a828a');R(x+6,y-47,1,7,'#7a828a');
    net(x-18,x+17,y-30,0,y-17,0);net(x-17,x+16,y-17,0,y,0);
    R(x-18,y-18,36,2,'#c8ced4');R(x-18,y-17,2,17,'#c8ced4');R(x+16,y-17,2,17,'#c8ced4');R(x-18,y-1,36,1,'#8a9098');
  },
  ball(x,y){
    R(x-3,y-1,7,2,'rgba(0,0,0,.3)');R(x-2,y-6,4,6,'#f0f0ec');R(x-3,y-5,6,4,'#f0f0ec');R(x-1,y-4,2,2,'#22242a');R(x-3,y-3,1,1,'#22242a');R(x+2,y-5,1,1,'#22242a');R(x,y-6,1,1,'#22242a');R(x+1,y-1,1,1,'#8a8e94');
  },
  mastro(x,y){
    R(x-4,y-3,9,3,'#9a968c');R(x-4,y-3,9,1,'#c4c0b4');
    R(x-1,y-50,2,47,'#b8bec4');R(x,y-50,1,47,'#6a727a');R(x-2,y-52,4,3,'#e0b840');
    const w=Math.sin(T*2.2+x*.1);
    for(let i=0;i<18;i++){
      const oy=Math.round(Math.sin(T*3-i*.45)*1.2*(i/18)+w*.2);
      R(x+1+i,y-48+oy,1,12,'#2a8a48');
      const d=Math.round(5-Math.abs(i-8.5)*.62);if(d>0)R(x+1+i,y-42-d+oy,1,d*2,'#f0c830');
      if(i>=6&&i<=11)R(x+1+i,y-44+oy+(i===6||i===11?1:0),1,i===6||i===11?3:5,'#2a3a8a');
    }
  }
};
if(typeof DECO_CAIXA!=='undefined')Object.assign(DECO_CAIXA,{goal_n:[-20,-9,40,9,16],goal_s:[-20,-9,40,9,16]});
if(typeof DECO_POLO!=='undefined')DECO_POLO.mastro=[50,2,16,.3,.8];
function escolaDeco(d){
  const fn=DRAW[d.type];if(!fn)return false;
  if(d.type!=='ball')decoShadow(d);
  fn(Math.round(d.x),Math.round(d.y));return true;
}
function escolaSolid(d,put){
  if(d.type==='goal_n'){put(d.x-19,d.y-2,'decor',d);put(d.x+19,d.y-2,'decor',d);for(const k of [-14,-5,5,14])put(d.x+k,d.y-9,'decor',d);}
  else if(d.type==='goal_s'){put(d.x-19,d.y-9,'decor',d);put(d.x+19,d.y-9,'decor',d);for(const k of [-14,-5,5,14])put(d.x+k,d.y-3,'decor',d);}
  else return false;
  return true;
}

/* ====================== POR FORA ====================== */
/* faixa de baixo do predio (13 px): barrado azul, janelas grandes e a porta dupla */
function schoolFacade(b,q,night){
  const w=b.w,fh=13,dl=b.doorX-b.x,dw=b.door,wc=(b._look||(b._look=bldLook(b))).wall;
  q(0,0,w,fh,wc);q(0,fh-4,w,4,'#2a5a9a');q(0,fh-4,w,1,'#6a9ad0');
  for(let x=7;x+18<w-4;x+=24){
    if(x+20>dl-6&&x<dl+dw+6)continue;
    q(x-1,1,20,9,'#2a5a9a');q(x,2,18,7,night?'#ffd890':'#8ab4cc');q(x,2,18,1,'rgba(255,255,255,.45)');
    for(const i of [6,12])q(x+i,2,1,7,'#e8e4d8');q(x,5,18,1,'#e8e4d8');q(x-2,10,22,1,'#d8d0bc');
  }
  q(dl-3,0,dw+6,fh,'#d8d0bc');q(dl,2,dw,fh-2,'#2a5a9a');q(dl+(dw>>1),2,1,fh-2,'#14325a');
  for(const x of [dl+3,dl+(dw>>1)+3]){q(x,4,(dw>>1)-5,4,night?'#ffd890':'#8ab4cc');q(x,4,(dw>>1)-5,1,'rgba(255,255,255,.45)');}
  q(dl+(dw>>1)-3,9,2,1,'#e8e8e0');q(dl+(dw>>1)+2,9,2,1,'#e8e8e0');
  q(0,0,w,1,'rgba(0,0,0,.5)');q(0,1,w,1,'rgba(0,0,0,.3)');q(0,fh-1,w,1,'rgba(0,0,0,.35)');
}
const ESCOLA=['111100110100111','011100010001110','011100100100011','010101101101010','100100100100111','010101111101101'];   // letras 3x5
/* placa ESCOLA em cima da porta, logo depois do telhado (mesma transparencia dele) */
function schoolRoofTop(b){
  if(b.type!=='school')return;
  const a=ctx.globalAlpha;ctx.globalAlpha=b.roofA;
  const x=Math.round(b.doorX+b.door/2-15),y=b.y+b.h-22;
  R(x,y,31,9,'#1e3a66');R(x+1,y+1,29,7,'#f4f0e0');ESCOLA.forEach((g,i)=>{for(let k=0;k<15;k++)if(g[k]==='1')R(x+4+i*4+(k%3),y+2+((k/3)|0),1,1,'#1e3a66');});
  ctx.globalAlpha=a;
}

Object.assign(window,{schoolPlan,schoolBlock,schoolTheme,bookRead,courtDraw,escolaDeco,escolaSolid,schoolFacade,schoolRoofTop,SCHOOL_N,BOOK_XP});
})();
