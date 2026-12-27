/* ============ BIBLIOTECAS (cidade, desenho 12) ============
   4 bibliotecas por cidade, menores que a escola e par dela para os livros de habilidade: predio de pedra clara num quarteirao proprio, com jardim de leitura na frente.
   Onde ficam: libraryPlan escolhe os quarteiroes DEPOIS de todos os outros predios grandes, longe das escolas e umas das outras.
   Interior: libraryTheme roda DEPOIS que o mundo inteiro nasceu (como os outros predios da cidade), so com gerador proprio.
   Planta: o acervo (estantes) nos fundos; na frente a sala de leitura de um lado e o balcao, com a porta, do outro. */
(function(){
const LIB_N=4, NEED={w:232,h:222}, FRONT=46, DOOR=32, LIB_BOOKS=3;
const BOOKS=['book_coleta','book_combate','book_oficio','book_exploracao'];
const hsh=(x,y,k)=>(((x*73856093)^(y*19349663)^((k||0)*83492791))>>>0)%1000/1000;
const K=window.civicKit;
const readLeft=(x,y)=>hsh(x,y,130)<.5;                                   // sala de leitura a oeste?
const readW=w=>Math.round((w-2*WT)*.47);
/* a porta fica no meio do salao do balcao, nao no meio do predio; chamado pelo addBuilding (js/07) */
function libraryDoorX(x,y,w,door){
  const rw=readW(w),hw=w-2*WT-rw-IWT;
  return Math.round((readLeft(x,y)?x+WT+rw+IWT:x+WT)+hw/2-door/2);
}

/* ---------- loot ---------- */
LOOT.library={water:22,food:12,cloth:8,bandage:10,flashlight:8,backpack:4};
BLD_NO.library=['seed','katana','arrows','axe','bat','pistol','ammo','smg','shotgun','rifle'];   // biblioteca nao guarda arma nem municao
Object.assign(FURN,{
  bookstack:[44,10,'free',1], readtable:[36,26,'free',0], loandesk:[34,14,'along',1], cardfile:[20,9,'along',1],
  newsrack:[20,7,'along',0], bookcart:[16,10,'free',1]
});
if(window.intAlto)for(const k of ['bookstack','cardfile'])intAlto[k]=1;
const ACERVO={book_coleta:.5,book_combate:.5,book_oficio:.5,book_exploracao:.5,cloth:1,water:2,food:1};
Object.assign(FLOOT,{
  'bibstacks:libshelf':ACERVO, 'bibstacks:bookstack':ACERVO, 'bibstacks:bookcart':ACERVO,
  'bibread:libshelf':ACERVO,
  loandesk:{water:3,food:2,bandage:1.5,flashlight:1.5,backpack:.6}, cardfile:{cloth:2,flashlight:1,bandage:1,water:1}
});

/* ---------- onde ficam ---------- */
function libraryPlan(blocks,crash){
  const lr=mkRng(hsh(Math.round(crash.cx),Math.round(crash.cy),131)*.999);
  const cand=blocks.filter(b=>(!window.bairroAceita||bairroAceita(b,'library'))&&!b.civic&&!b.hospital&&!b.firehouse&&!b.school&&!b.market&&(b.zone==='res'||b.zone==='com')&&b.bw>=NEED.w&&b.bh>=NEED.h&&Math.hypot(b.cx-crash.cx,b.cy-crash.cy)>450);
  const far=blocks.filter(b=>b.school),picked=[];                        // longe das escolas: os livros se espalham pelo mapa
  for(let i=0;i<LIB_N;i++){
    let best=null,bs=-1;
    for(const b of cand){
      if(b.library)continue;
      let d=2000;for(const q of picked.concat(far))d=Math.min(d,Math.hypot(b.cx-q.cx,b.cy-q.cy));
      const sc=d*(.75+lr()*.5);if(sc>bs){bs=sc;best=b;}
    }
    if(!best)break;
    best.library=1;picked.push(best);
  }
}

/* ---------- o quarteirao: predio e jardim de leitura ---------- */
function libraryBlock(b){
  const SW=Math.round(clamp(b.bw-56,168,178)),SH=Math.round(clamp(b.bh-FRONT-16,156,164));
  const sx=b.bx+Math.round((b.bw-SW)/2),yf=b.by+b.bh-FRONT;
  addBuilding(sx,yf-SH,SW,SH,'library');
  const h=blds[blds.length-1],dc=Math.round(h.doorX+h.door/2),edge=b.by+b.bh;
  const deco=(type,x,y,o)=>decorations.push(Object.assign({x:Math.round(x),y:Math.round(y),type,solid:true,seed:hsh(Math.round(x),Math.round(y),133)},o||{}));
  /* caminho ate a calcada, bancos virados para a rua, busto com livro, caixa de devolucao e canteiros */
  cityPaths.push({x:dc-13,y:yf,w:26,h:edge-yf});
  const inX=x=>x>b.bx+14&&x<b.bx+b.bw-14, wide=h.doorX+h.door/2<h.x+h.w/2?1:-1;   // wide: lado do predio com mais fachada
  for(const s of [-1,1])if(inX(dc+s*46))deco('bench',dc+s*46,yf+22,{dir:'s'});
  if(window.ESTATUA_N&&inX(dc+wide*76))deco('estatua',dc+wide*76,yf+27,{v:hsh(sx,yf,134)<.5?0:1});
  if(inX(dc-wide*24))deco('bookdrop',dc-wide*24,yf+12);
  for(const s of [-1,1])for(let i=0;i<5;i++)cityDecor.push({x:dc+s*(19+i*4),y:yf+30+((i&1)*3),t:'flower',c:(i+(s>0?2:0))%4});
  for(let x=sx+8,k=0;x<sx+SW-6;x+=14,k++)if(Math.abs(x-dc)>24)cityDecor.push({x,y:yf+6,t:'bush',c:k%3});
  /* arvores nas laterais, onde sobra terreno (sem sorteio) */
  for(const [ex,dir] of [[sx,-1],[sx+SW,1]]){
    const room=dir<0?sx-b.bx:b.bx+b.bw-sx-SW;
    if(room<34)continue;
    const tx=Math.round(ex+dir*room/2);
    for(const [ty,i] of [[yf-SH+34,0],[yf-30,1]]){const v=hsh(tx,ty,135+i);trees.push({x:tx,y:Math.round(ty+v*12),k:v<.5?1:8,hp:4,seed:v});}
  }
}

/* ---------- interior ---------- */
function planInside(b){
  const wall=K.clearPlan(b),ix=b.x+WT,iy=b.y+WT,iw=b.w-2*WT,ih=b.h-2*WT,bottom=iy+ih,left=readLeft(b.x,b.y);
  const ah=Math.round(ih*.54),y1=iy+ah,sh=ih-ah-IWT,rw=readW(b.w),vx=left?ix+rw:ix+iw-rw-IWT;
  const gA=vx-GAPW-3,gB=vx+IWT+3,gy=y1+IWT+Math.round((sh-GAPW)/2);
  wall({x:ix,y:y1,w:gA-ix,h:IWT});wall({x:gA+GAPW,y:y1,w:gB-gA-GAPW,h:IWT});wall({x:gB+GAPW,y:y1,w:ix+iw-gB-GAPW,h:IWT});
  K.gapH(b,gA,y1);K.gapH(b,gB,y1);
  wall({x:vx,y:y1+IWT,w:IWT,h:gy-y1-IWT});wall({x:vx,y:gy+GAPW,w:IWT,h:bottom-gy-GAPW});K.gapV(b,vx,gy);
  const stacks={x:ix,y:iy,w:iw,h:ah,k:'bibstacks',fl:'wood'};
  const read={x:left?ix:vx+IWT,y:y1+IWT,w:rw,h:sh,k:'bibread',fl:'carpet2'};
  const hall={x:left?vx+IWT:ix,y:y1+IWT,w:iw-rw-IWT,h:sh,k:'bibhall',fl:'bibfloor'};
  b.rooms=[hall,stacks,read];K.linkNav(b);
  return {hall,stacks,read,bottom,left};
}
function furnish(b,p,lr){
  const P_=intPlacer(b,p.bottom,lr),{wall}=P_,{hall,stacks,read,left}=p;
  const fix=(r,k,x,y,w,h,loot)=>K.fixed(b,P_,r,k,Math.round(x),Math.round(y),w,h,loot);
  const out=left?'r':'l',far=left?'l':'r';                                 // parede de fora do salao do balcao e a da sala de leitura
  /* acervo: estantes na parede do fundo e duas fileiras de estantes soltas com corredor no meio */
  const n=Math.floor((stacks.w-4)/28),step=(stacks.w-6-24)/Math.max(1,n-1);
  for(let i=0;i<n;i++)fix(stacks,'libshelf',stacks.x+3+i*step,stacks.y,24,8);
  for(const y of [stacks.y+25,stacks.y+50]){
    fix(stacks,'bookstack',stacks.x+21,y,44,10);
    fix(stacks,'bookstack',stacks.x+stacks.w-65,y,44,10);
  }
  fix(stacks,'bookcart',left?stacks.x+stacks.w-19:stacks.x+3,stacks.y+stacks.h-13,16,10);
  /* sala de leitura: a mesa com as cadeiras no meio, estante e planta */
  fix(read,'readtable',read.x+(read.w-36)/2,read.y+(read.h-26)/2,36,26);
  wall(read,'libshelf',['t',far],left?0:1);
  wall(read,'newsrack',['b'],left?.15:.85);
  wall(read,'plant',['b',far],left?1:0);
  /* salao: balcao de emprestimo, fichario, computador de consulta e globo */
  wall(hall,'loandesk',[out],.45);
  wall(hall,'cardfile',['t',out],left?.9:.1);
  wall(hall,'pcdesk',[out,'t'],.9)||wall(hall,'desk',[out,'t'],.9);
  wall(hall,'globe',['t',out],left?1:0);
  wall(hall,'plant',['b',out],left?0:1);
}
/* toda biblioteca tem 3 livros de assuntos diferentes, sempre nas estantes do acervo */
function bookBonus(b,lr){
  let spots=b.furn.filter(f=>f.room&&f.room.k==='bibstacks'&&f.loot);if(!spots.length)spots=b.furn.filter(f=>f.loot);if(!spots.length)return;
  const first=Math.floor(lr()*BOOKS.length),s0=Math.floor(lr()*spots.length);
  for(let i=0;i<LIB_BOOKS;i++){
    const f=spots[(s0+i*3)%spots.length];
    items.push({t:BOOKS[(first+i)%BOOKS.length],x:Math.round(f.x+f.w/2+(lr()*6-3)),y:Math.round(f.y+f.h/2+(lr()*4-2)),h:true});
  }
}
function libraryTheme(){
  if(selectedMap!=='city')return;
  for(let bi=0;bi<blds.length;bi++){
    const b=blds[bi];if(b.type!=='library')continue;
    /* poste de rua nao fica na frente da porta */
    const dc=b.doorX+b.door/2,f=b.y+b.h;
    decorations=decorations.filter(d=>!(d.type==='lamp'&&Math.abs(d.x-dc)<34&&d.y>f&&d.y<f+66));
    const lr=mkRng(((Math.round(b.x)*197+Math.round(b.y)*113+(b.w|0)*41+(b.h|0))%99991)/99991);
    if(b._hearth){b._hearth=null;if(window.bldDropChimney)bldDropChimney(b);}
    furnish(b,planInside(b),lr);
    for(const r of b.rooms)r.sd=Math.floor(lr()*997);
    b.doors=[{bi,di:0,r:{x:b.doorX,y:b.y+b.h-WT,w:b.door,h:WT},front:1,v:0,open:0,hp:1}];
    for(const g of b.gaps)b.doors.push({bi,di:b.doors.length,r:g.r,v:g.v?1:0,open:0,hp:1});
    K.moveLoot(b,lr);
    bookBonus(b,lr);
  }
}

/* ====================== PISO DO SALAO ====================== */
const floorBefore=floorDraw;
floorDraw=function(c,r,ox,oy){
  if(r.fl!=='bibfloor')return floorBefore(c,r,ox,oy);
  const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x-ox),Math.round(y-oy),w,h);};
  for(let y=r.y,j=0;y<r.y+r.h;y+=12,j++)for(let x=r.x,i=0;x<r.x+r.w;x+=12,i++){
    const w=Math.min(12,r.x+r.w-x),h=Math.min(12,r.y+r.h-y);
    R(x,y,w,h,(i+j)&1?'#8e8a80':'#cfcabb');R(x,y,w,1,'rgba(0,0,0,.12)');
    if(w>6&&h>6&&(i+j+r.sd)%3===0)R(x+3,y+4,4,1,'rgba(255,255,255,.25)');                 // veio do marmore
  }
};

/* ====================== MOVEIS EM 3/4 ====================== */
if(window.FURN34){
const PEC=FURN34.PIECES;
const LOMBADA=['#b04a3a','#3a6aa0','#c8a038','#4a8a52','#7a4a8a','#d8d0bc','#8a5a30'];
const cor=i=>LOMBADA[((i%7)+7)%7];
/* uma prateleira de lombadas na face sul */
const lombadas=(F,x0,y,w,sd)=>{F(x0,y,w,4,'#1c120a');for(let x=x0,m=0;x<x0+w;x++,m++){const h=(m*7+sd)%5?4:3;F(x,y+4-h,1,h,cor((m+sd)>>1));}};
Object.assign(PEC,{
  bookstack(K_){const L=K_.len,D=K_.dep;                    // baixa (15): as duas fileiras nao se encavalam na vista 3/4
    K_.box(0,0,L,D,0,15,'#4e3420',{top:'#8a6438',
      t:T=>{T(1,1,L-2,D-2,'#6a4a2c');T(5,2,7,4,'#b04a3a');T(5,2,7,1,'#f0e8d0');T(L-14,3,6,4,'#3a6aa0');T(L-14,3,6,1,'#f0e8d0');},
      face:F=>{F(0,0,F.w,2,'#8a6438');for(let j=0;j<2;j++){lombadas(F,2,2+j*6,F.w-4,K_.sd+j*11);F(1,6+j*6,F.w-2,1,'#9a7448');}F((F.w>>1)-1,2,2,F.h-3,'#4e3420');}});},
  readtable(K_){const L=K_.len,D=K_.dep,m='#4a3018',w='#8a5a34';
    const cadeira=(u,v,norte)=>{for(const a of [u,u+6])for(const b of [v,v+4])K_.box(a,b,1,1,0,3,m);
      K_.box(u,v,7,5,3,4,w);K_.box(u,norte?v:v+4,7,1,4,norte?11:10,'#6e462a',{top:'#a87448'});};
    cadeira(6,0,true);cadeira(L-13,0,true);
    for(const a of [2,L-4])for(const b of [6,D-9])K_.box(a,b,2,2,0,6,m);
    K_.box(0,5,L,D-11,6,8,'#6a4426',{top:'#a87448',t:T=>{
      T(2,6,L-4,1,'rgba(255,255,255,.14)');
      T(6,8,6,6,'#f4f0e0');T(13,8,6,6,'#e4e0d0');T(12,8,1,6,'#8a7a5a');for(let j=9;j<13;j+=2){T(7,j,4,1,'#8a9ab0');T(14,j,4,1,'#8a9ab0');}   // livro aberto
      T(L-11,13,7,3,'#3a6aa0');T(L-10,11,6,2,'#b04a3a');}});
    K_.box((L>>1)+3,8,5,3,8,9,'#8a7030',{top:'#d8b860'});K_.box((L>>1)+5,9,1,1,9,13,'#c8a040',{flat:true});       // abajur de banqueiro
    K_.box((L>>1)+1,8,9,3,13,15,'#1e6a46',{top:'#3a9a68'});
    cadeira(6,D-5,false);cadeira(L-13,D-5,false);},
  loandesk(K_){const L=K_.len,D=K_.dep;
    K_.box(0,0,L,D,0,10,'#6a4426',{top:'#b08050',face:F=>{if(F.kind==='front'){for(let x=2;x+7<F.w;x+=8){F(x,2,6,F.h-4,'rgba(0,0,0,.22)');F(x,2,6,1,'rgba(255,255,255,.14)');}}},
      t:T=>{T(1,1,L-2,1,'rgba(255,255,255,.18)');T(14,4,7,5,'#f4f0e0');T(15,5,5,1,'#8a9ab0');T(15,7,4,1,'#8a9ab0');}});
    for(const [z,c] of [[10,'#b04a3a'],[12,'#3a6aa0'],[14,'#4a8a52']])K_.box(3,3,7,6,z,z+2,c,{top:'#e8e0c8'});     // pilha de livros devolvidos
    K_.box(L-8,4,3,3,10,12,'#3a3028');K_.box(L-7,5,1,1,12,15,'#8a5a30',{flat:true});                            // carimbo
    K_.cyl(L-13,5,2,10,14,'#3a6a4a',{top:'#5a9a6a'});},
  cardfile(K_){const L=K_.len,D=K_.dep;
    K_.box(0,0,L,D,0,15,'#8a5e32',{top:'#b08050',face:F=>{
      if(F.kind!=='front'){F(1,2,F.w-2,1,'rgba(255,255,255,.14)');return;}
      for(let j=1;j+4<F.h;j+=4)for(let x=1;x+5<F.w;x+=6){F(x,j,5,3,'#a87a48');F(x,j+3,5,1,'rgba(0,0,0,.35)');F(x+2,j+1,1,1,'#f0d070');}}});
    K_.box(3,2,5,4,15,17,'#f4f0e0',{top:'#ffffff',flat:true});},
  newsrack(K_){const L=K_.len,D=K_.dep;
    K_.box(0,0,L,2,0,17,'#6a4a2c',{top:'#8a6a42'});
    for(let j=0;j<3;j++){const z=2+j*5;K_.box(1,2,L-2,D-3,z,z+1,'#4e3420',{top:'#7a5430'});
      for(let u=2,i=0;u+7<L-1;u+=9,i++)K_.box(u,2,7,1,z+1,z+5,(i+j)%2?'#d8d4c4':'#f0ece0',{face:F=>{F(1,1,F.w-2,1,'#2a2a30');F(1,3,F.w-2,1,'#8a8a90');}});}},
  bookcart(K_){const L=K_.len,D=K_.dep,m='#5a626a';
    for(const u of [1,L-3])for(const v of [1,D-3]){K_.box(u,v,2,2,0,2,'#1c1e22');K_.box(u,v,1,1,2,12,m,{flat:true});}
    for(const z of [4,10])K_.box(0,0,L,D,z,z+1,m,{top:'#8a949e'});
    for(let u=2,i=0;u+2<L-1;u+=3,i++){K_.box(u,2,2,D-5,11,15+(i*5+K_.sd)%3,cor(i+K_.sd),{top:'#e8e0c8'});K_.box(u,2,2,D-5,5,8+(i*3+K_.sd)%2,cor(i*3+1),{top:'#e8e0c8'});}}
});
/* jardim: caixa de devolucao de livros */
FURN34.DECO.bookdrop=[10,7];
PEC.d_bookdrop=Kt=>{for(const u of [1,8])Kt.box(u,2,1,3,0,3,'#2a2e34');
  Kt.box(0,0,10,7,3,13,'#2a5a9a',{top:'#4a80c0',face:F=>{if(F.kind!=='front')return;F(2,2,F.w-4,1,'#0e2038');F(2,4,F.w-4,4,'#f4f0e0');F(F.w>>1,4,1,4,'#2a5a9a');F(3,5,2,1,'#8a9ab0');F(F.w-5,5,2,1,'#8a9ab0');}});};
}
function libraryDeco(d){
  if(d.type!=='bookdrop')return false;
  const x=Math.round(d.x),y=Math.round(d.y);
  R(x-5,y-1,11,3,'rgba(0,0,0,.26)');
  if(window.FURN34)FURN34.deco('bookdrop',x,y,0);
  return true;
}

/* ====================== POR FORA ====================== */
const pedra=(q,x0,y0,w,h)=>{q(x0,y0,w,h,'#d9d2c0');for(let y=y0+5,j=0;y<y0+h;y+=6,j++){q(x0,y,w,1,'#b8b09c');for(let x=x0+((j&1)?5:13);x<x0+w;x+=16)q(x,y-5,1,5,'#c4bca8');}};
/* colunas: duas nas pontas e duas dos lados da porta */
function columns(b){
  const w=b.w,dl=b.doorX-b.x,dw=b.door,cols=[3,w-10];
  for(const x of [dl-11,dl+dw+4])if(x>12&&x<w-19)cols.push(x);
  return cols;
}
const shaft=(q,x,y,h)=>{q(x,y,7,h,'#f2ede0');q(x+2,y,1,h,'#cfc8b4');q(x+4,y,1,h,'#cfc8b4');q(x+6,y,1,h,'#a8a08c');};
/* vaos entre as colunas e a porta onde cabe uma janela de largura ww */
function windowsAt(b,ww){
  const block=columns(b).map(x=>[x-3,x+10]).concat([[b.doorX-b.x-4,b.doorX-b.x+b.door+4]]),out=[];
  for(let x=13;x+ww<b.w-12;x+=1)if(!block.some(([a,z])=>x<z&&x+ww>a)&&!(out.length&&x<out[out.length-1]+ww+6))out.push(x);
  return out;
}
function libraryFacade(b,q,night){
  const w=b.w,fh=13,dl=b.doorX-b.x,dw=b.door;
  pedra(q,0,0,w,fh);
  for(const x of windowsAt(b,12)){q(x-1,0,14,10,'#8a826e');q(x,0,12,9,night?'#ffd890':'#8ab4cc');q(x+5,0,2,9,'#e8e4d8');q(x,4,12,1,'#e8e4d8');q(x-2,10,16,2,'#f2ede0');}
  q(dl-3,0,dw+6,fh,'#8a826e');q(dl,0,dw,fh,'#6a4426');q(dl+(dw>>1),0,1,fh,'#2a1810');
  for(const x of [dl+3,dl+(dw>>1)+3]){q(x,1,(dw>>1)-5,6,night?'#ffd890':'#8ab4cc');q(x,1,(dw>>1)-5,1,'rgba(255,255,255,.45)');q(x,9,(dw>>1)-5,3,'#85603a');}
  q(dl+(dw>>1)-3,8,2,2,'#e0c050');q(dl+(dw>>1)+2,8,2,2,'#e0c050');
  for(const x of columns(b)){shaft(q,x,0,11);q(x-1,11,9,2,'#f2ede0');q(x-1,12,9,1,'#8a826e');}
  q(dl-5,fh-1,dw+10,1,'#b8b09c');q(0,fh-1,w,1,'rgba(0,0,0,.3)');
}
const LETRAS={B:'110101110101110',I:'111010010010111',L:'100100100100111',O:'111101101101111',T:'111010010010010',E:'111100110100111',C:'111100100100111',A:'111101111101101'};   // 3x5
function libraryUpper(b,night){
  const up=bldFH(b)-13;if(up<=0)return null;
  const w=b.w,cv=document.createElement('canvas');cv.width=w;cv.height=up;
  const c=cv.getContext('2d'),q=(x,y,ww,hh,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(ww),Math.round(hh));};
  pedra(q,0,0,w,up);q(0,0,w,2,'#f2ede0');q(0,2,w,1,'#8a826e');
  const txt='BIBLIOTECA',sw=txt.length*8-2,dc=b.doorX-b.x+b.door/2,x0=Math.round(clamp(dc-sw/2,8,w-sw-8)),ly=4;
  /* friso com o letreiro em cima da porta */
  q(x0-5,ly-1,sw+10,13,'#6e2a22');q(x0-4,ly,sw+8,11,'#f4efdf');
  let lx=x0;
  for(const ch of txt){const g=LETRAS[ch];for(let k=0;k<15;k++)if(g[k]==='1')q(lx+(k%3)*2,ly+1+((k/3)|0)*2,2,2,night?'#c8402c':'#6e2a22');lx+=8;}
  /* janelas altas em arco no resto da fachada */
  const wy=6,wh=up-wy;
  for(const x of windowsAt(b,12)){
    if(x+13>x0-5&&x-1<x0+sw+5)continue;
    q(x+1,wy-2,10,2,'#8a826e');q(x-1,wy,14,wh,'#8a826e');q(x+2,wy-1,8,1,night?'#ffd890':'#8ab4cc');q(x,wy,12,wh,night?'#ffd890':'#8ab4cc');q(x+5,wy-1,2,wh+1,'#e8e4d8');q(x,wy+6,12,1,'#e8e4d8');q(x+1,wy+1,3,1,'rgba(255,255,255,.55)');
  }
  for(const x of columns(b)){
    const top=x+7>x0-5&&x<x0+sw+5?ly+13:4;                              // embaixo do letreiro a coluna e mais curta
    if(top<up){q(x-1,top,9,2,'#f2ede0');q(x-1,top+2,9,1,'#8a826e');shaft(q,x,top+3,up-top-3);}
  }
  q(0,0,1,up,'rgba(255,255,255,.25)');q(w-1,0,1,up,'rgba(0,0,0,.3)');
  return cv;
}
/* frontao triangular com o livro aberto, em cima da porta (mesma transparencia do telhado) */
function libraryRoofTop(b){
  if(b.type!=='library')return;
  const a=ctx.globalAlpha;ctx.globalAlpha=b.roofA;
  const cx=Math.round(b.doorX+b.door/2),base=Math.round(b.y+b.h-bldFH(b)),hh=17,hw=34;
  R(cx-hw+3,base,hw*2-2,3,'rgba(0,0,0,.25)');
  for(let j=0;j<hh;j++){const s=Math.round((j+1)/hh*hw);R(cx-s,base-hh+j,s*2,1,'#d9d2c0');R(cx-s,base-hh+j,3,1,'#f8f4e8');R(cx+s-3,base-hh+j,3,1,'#a8a08c');}
  R(cx-hw-1,base-2,hw*2+2,2,'#f2ede0');R(cx-hw-1,base,hw*2+2,1,'#8a826e');
  /* livro aberto: capa vinho e as duas paginas curvando para a lombada */
  const Y=base-9;
  for(const s2 of [-1,1])for(let i=0;i<11;i++){
    const x=cx+s2*(i+1)-(s2<0?0:1),sobe=i<2?i:i<8?2:1;
    R(x,Y+5-sobe,1,3,'#6e2a22');R(x,Y-sobe,1,5,'#f8f6ee');
    if(i>1&&i<9){R(x,Y+1-sobe,1,1,'#8a9ab0');R(x,Y+3-sobe,1,1,'#8a9ab0');}
  }
  R(cx-1,Y+1,2,6,'#6e2a22');
  ctx.globalAlpha=a;
}

Object.assign(window,{libraryPlan,libraryBlock,libraryTheme,libraryDoorX,libraryFacade,libraryUpper,libraryRoofTop,libraryDeco,LIB_N,LIB_BOOKS});
})();
