/* ============ ESCOLAS (cidade, desenho 8) ============
   6 por cidade, cada uma num quarteirao inteiro: o predio centralizado (porta ao sul), sem quadra nem mastro.
   Onde ficam: schoolPlan escolhe quarteiroes largos e bem espalhados; schoolBlock (chamado no genCity, js/08) levanta predio e entrada.
   Interior: schoolTheme roda DEPOIS que o mundo inteiro nasceu (como igrejas e delegacias), so com gerador proprio: nao consome o _rng.
   Planta: duas salas de aula nos fundos; na frente o corredor de entrada e a biblioteca. Os livros de habilidade so existem aqui. */
(function(){
const SCHOOL_N=6, NEED={w:304,h:236}, ESTREITA=250;   // ESTREITA: quadra mais estreita da cidade; o predio (172 a 196 px) ainda cabe com folga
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
function schoolPlan(blocks,crash,minW){
  const lr=mkRng(hsh(Math.round(crash.cx),Math.round(crash.cy),71)*.999);
  const cand=blocks.filter(b=>(!window.bairroAceita||bairroAceita(b,'school'))&&!b.civic&&!b.hospital&&!b.firehouse&&!b.market&&!b.library&&(b.zone==='res'||b.zone==='com')&&b.bw>=(minW||NEED.w)&&b.bh>=NEED.h&&Math.hypot(b.cx-crash.cx,b.cy-crash.cy)>500);
  const picked=blocks.filter(b=>b.school);
  while(picked.length<SCHOOL_N){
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
/* desenho 13: ha cidades em que quase nenhuma quadra tem a largura de sempre. Roda depois de todos os outros predios especiais
   (mercado e biblioteca ficam onde ficariam) e completa as escolas que faltarem em quadras mais estreitas */
function schoolSobra(blocks,crash){schoolPlan(blocks,crash,ESTREITA);}

/* ---------- o quarteirao: predio e entrada ---------- */
function schoolBlock(b){
  const lado=14,SW=Math.round(clamp(b.bw-2*lado-120,172,196)),   // lado: folga ate a calcada lateral, a mesma dos outros predios
       SH=Math.round(clamp(b.bh-44,160,176));
  const sx=b.bx+Math.round((b.bw-SW)/2),yf=b.by+b.bh-28;   // predio centralizado no quarteirao
  addBuilding(sx,yf-SH,SW,SH,'school');
  const h=blds[blds.length-1],dc=Math.round(h.doorX+h.door/2);
  const deco=(type,x,y,o)=>decorations.push(Object.assign({x:Math.round(x),y:Math.round(y),type,solid:true,seed:hsh(Math.round(x),Math.round(y),21)},o||{}));
  /* entrada: caminho de pedra ate a calcada, bancos e canteiros */
  cityPaths.push({x:dc-13,y:yf,w:26,h:b.by+b.bh-yf});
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

Object.assign(window,{schoolPlan,schoolSobra,schoolBlock,schoolTheme,bookRead,schoolFacade,schoolRoofTop,SCHOOL_N,BOOK_XP});
})();
