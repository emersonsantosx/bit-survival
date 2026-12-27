/* ============ MERCADOS (cidade, desenho 9) ============
   7 por cidade, cada um num quarteirao de comercio: o predio ao fundo (porta ao sul) e o estacionamento na frente.
   Onde ficam: marketPlan escolhe quarteiroes largos e bem espalhados; marketBlock (chamado no genCity, js/08) levanta predio e estacionamento.
   Interior: marketTheme roda DEPOIS que o mundo inteiro nasceu (como igrejas, delegacias e escolas), so com gerador proprio: nao consome o _rng.
   Planta: estoque e escritorio nos fundos; na frente a area de vendas (geladeiras, acougue, hortifruti, gondolas e caixas). */
(function(){
const MARKET_N=7, NEED={w:272,h:256};
const hsh=(x,y,k)=>(((x*73856093)^(y*19349663)^((k||0)*83492791))>>>0)%1000/1000;
const K=window.civicKit;

/* ---------- loot ---------- */
LOOT.market={food:34,water:34,bandage:6,seed:6,cloth:4,medkit:1.5,backpack:2,bat:1.5,flashlight:2.5};
BLD_NO.market=['katana','arrows','axe','pistol','ammo','smg','shotgun','rifle'];   // mercado nao vende arma nem municao
Object.assign(FURN,{
  mgondola:[64,12,'free',1], mfreezer:[36,14,'along',1], mbutcher:[34,14,'along',1], mchest:[14,36,'along',1], mproduce:[24,12,'along',1], mcheckout:[14,28,'free',1], mcarts:[12,22,'along',0]
});
if(window.intAlto)intAlto.mfreezer=1;
Object.assign(FLOOT,{
  mgondola:{food:10,water:5,cloth:1,seed:1,flashlight:.5},
  mfreezer:{water:12,food:3},
  mchest:{food:6,water:6,meat:3},
  mbutcher:{meat:10,food:1},
  mproduce:{apple:4,tomato:4,carrot:3,potato:3,melon:1.5,corn:2},
  mcheckout:{water:3,food:2,bandage:1,flashlight:1,backpack:.3},
  'mstock:shelf':{food:8,water:7,medkit:.3,bandage:1}, 'mstock:pallet':{food:8,water:8,cloth:1,backpack:.5}, 'mstock:crate':{food:5,water:4,seed:2,potato:2,wood:1},
  'moffice:desk':{water:3,food:2,flashlight:1}, 'moffice:locker':{cloth:3,backpack:2,bat:1.5,bandage:2}
});

/* ---------- onde ficam ---------- */
function marketPlan(blocks,crash){
  const lr=mkRng(hsh(Math.round(crash.cx),Math.round(crash.cy),83)*.999);
  const cand=blocks.filter(b=>(!window.bairroAceita||bairroAceita(b,'market'))&&!b.civic&&!b.hospital&&!b.firehouse&&!b.school&&b.zone==='com'&&b.bw>=NEED.w&&b.bh>=NEED.h&&Math.hypot(b.cx-crash.cx,b.cy-crash.cy)>420);
  const picked=[];
  for(let i=0;i<MARKET_N;i++){
    let best=null,bs=-1;
    for(const b of cand){
      if(b.market)continue;
      let d=1800;for(const q of picked)d=Math.min(d,Math.hypot(b.cx-q.cx,b.cy-q.cy));
      const sc=d*(.75+lr()*.5);if(sc>bs){bs=sc;best=b;}
    }
    if(!best)break;
    best.market=1;picked.push(best);
  }
}

/* ---------- o quarteirao: predio, calcada da frente e estacionamento ---------- */
const BAY_W=22,BAY_D=32;   // as mesmas vagas das lojas (js/52)
function marketBlock(b){
  const SW=Math.round(clamp(b.bw-40,232,256)),SH=Math.round(clamp(b.bh-86,170,192));
  const sx=b.bx+Math.round((b.bw-SW)/2),yf=b.by+b.bh-70;
  addBuilding(sx,yf-SH,SW,SH,'market');
  const h=blds[blds.length-1],dc=Math.round(h.doorX+h.door/2),edge=b.by+b.bh;
  cityPaint.push({k:'largo',x:sx,y:yf+2,w:SW,h:14});   // calcada de concreto na frente das vitrines
  cityPaths.push({x:dc-17,y:yf,w:34,h:edge-yf});       // passagem de pedestre ate a rua
  const y0=yf+22;
  for(const [a,z] of [[sx+4,dc-22],[dc+22,sx+SW-4]]){
    const n=Math.floor((z-a)/BAY_W);if(n<2)continue;
    const x=a<dc?z-n*BAY_W:a;                           // as vagas encostam na passagem
    cityPaint.push({k:'bay',x:Math.round(x),y:y0,w:n*BAY_W,h:BAY_D,step:BAY_W});
  }
  const deco=(type,x,y,o)=>decorations.push(Object.assign({x:Math.round(x),y:Math.round(y),type,solid:true,seed:hsh(Math.round(x),Math.round(y),23)},o||{}));
  /* fila de carrinhos ao lado da porta e um ou outro largado no estacionamento */
  const side=hsh(b.bx,b.by,85)<.5?-1:1;
  for(let i=0;i<3;i++)deco('mcart',dc+side*(34+i*7),yf+14);
  deco('mcart',dc-side*(20+Math.floor(hsh(b.bx,b.by,86)*3)*BAY_W+11),y0+BAY_D+8);
  if(hsh(b.bx,b.by,87)<.6)deco('mcart_t',dc+side*(62+hsh(b.bx,b.by,88)*40),y0+BAY_D+12,{solid:false});
}
/* carros abandonados nas vagas (chamado no genCityVehicles, js/08; so hash da posicao) */
function marketCars(vId,carCols){
  for(const b of blds){
    if(b.type!=='market')continue;
    const bays=cityPaint.filter(q=>q.k==='bay'&&q.y===b.y+b.h+22&&q.x>=b.x&&q.x<b.x+b.w);
    const spots=[];for(const q of bays)for(let i=0;i<q.w/q.step;i++)spots.push({x:q.x+1+i*q.step+q.step/2,y:q.y+q.h/2});
    if(!spots.length)continue;
    const n=1+(hsh(b.x,b.y,89)<.5?1:0),first=Math.floor(hsh(b.x,b.y,90)*spots.length);
    for(let i=0;i<n;i++){
      const s=spots[(first+i*3)%spots.length];
      vehicles.push({id:vId++,x:Math.round(s.x),y:Math.round(s.y),w:36,h:20,col:carCols[Math.floor(hsh(b.x,b.y,91+i)*carCols.length)],looted:false,spd:0,face:-Math.PI/2,hp:VEH.car.hp,maxHp:VEH.car.hp});
    }
  }
  return vId;
}

/* ---------- interior ---------- */
function planInside(b){
  const wall=K.clearPlan(b),ix=b.x+WT,iy=b.y+WT,iw=b.w-2*WT,ih=b.h-2*WT,bottom=iy+ih,left=hsh(b.x,b.y,84)<.5;   // left: escritorio a oeste
  const bh=Math.round(clamp(ih*.27,44,50)),wy=iy+bh,ow=Math.round(clamp(iw*.3,64,76)),vx=left?ix+ow:ix+iw-ow-IWT;
  const stockX=left?vx+IWT:ix,stockW=iw-ow-IWT;
  const gS=Math.round(left?ix+iw-GAPW-8:ix+8),gO=Math.round(left?ix+8:ix+iw-GAPW-8);   // portas nas pontas: a parede do meio fica para os frios
  wall({x:vx,y:iy,w:IWT,h:bh});
  const cuts=[gS,gO].sort((p,q)=>p-q);
  let from=ix;for(const g of cuts){wall({x:from,y:wy,w:g-from,h:IWT});from=g+GAPW;}
  wall({x:from,y:wy,w:ix+iw-from,h:IWT});
  K.gapH(b,gS,wy);K.gapH(b,gO,wy);
  const floor={x:ix,y:wy+IWT,w:iw,h:bottom-wy-IWT,k:'market',fl:'mfloor'};
  const stock={x:stockX,y:iy,w:stockW,h:bh,k:'mstock',fl:'conc'};
  const office={x:left?ix:vx+IWT,y:iy,w:ow,h:bh,k:'moffice',fl:'carpet'};
  b.rooms=[floor,stock,office];K.linkNav(b);
  return {floor,stock,office,bottom,left,gS,gO,dc:Math.round(b.doorX+b.door/2)};
}
function furnish(b,p,lr){
  const P_=intPlacer(b,p.bottom,lr),{wall}=P_,{floor:F,stock,office,left,bottom,dc,gS,gO}=p;
  const fix=(r,k,x,y,w,h,s)=>{const f=K.fixed(b,P_,r,k,Math.round(x),Math.round(y),w,h);if(f&&s)f.s=s;return f;};
  /* estoque nos fundos e escritorio primeiro: o colocador mede a passagem com o predio ainda vazio */
  wall(stock,'shelf',['t'],.05);wall(stock,'shelf',['t'],.5);wall(stock,'shelf',['t'],.95);
  wall(stock,'pallet',[left?'r':'l','b'],1)||wall(stock,'crate',[left?'r':'l','b'],1);
  wall(stock,'crate',['b',left?'r':'l'],.5);wall(stock,'barrel',['b',left?'r':'l'],.7);
  wall(office,'desk',['t',left?'l':'r'],.4);wall(office,'locker',[left?'l':'r','t'],.8);wall(office,'plant',[left?'r':'l','l','r'],.9);
  /* parede do fundo da area de vendas: geladeiras e acougue, entre as duas portas */
  const gaps=[gS,gO].sort((a,c)=>a-c),runs=[[F.x+2,gaps[0]-10],[gaps[0]+GAPW+10,gaps[1]-10],[gaps[1]+GAPW+10,F.x+F.w-2]];
  const main=runs.map((r,i)=>[r[1]-r[0],i]).sort((a,c)=>c[0]-a[0])[0][1];
  let cold=0;
  runs.forEach(([a,z],i)=>{
    let x=a;
    if(i===main&&z-x>=34){fix(F,'mbutcher',left?z-34:x,F.y,34,14);if(left)z-=36;else x+=36;}
    while(z-x>=36&&cold<4){fix(F,'mfreezer',x,F.y,36,14);x+=38;cold++;}
  });
  /* hortifruti nas laterais */
  const py=F.y+24;
  for(let y=py,n=0;y+24<=F.y+F.h-4&&n<3;y+=28,n++)fix(F,'mproduce',F.x,y,12,24,'l');
  for(let y=py,n=0;y+36<=F.y+F.h-4&&n<2;y+=40,n++)fix(F,'mchest',F.x+F.w-14,y,14,36,'r');
  /* gondolas: duas colunas com o corredor central na linha da porta */
  const gl=Math.min(64,dc-16-(F.x+28)),gr=Math.min(64,F.x+F.w-28-(dc+16));
  const rg=F.h>=124?28:26;
  for(let y=F.y+rg,n=0;y+12<=F.y+F.h-44&&n<3;y+=rg,n++){
    if(gl>=30)fix(F,'mgondola',dc-16-gl,y,gl,12);
    if(gr>=30)fix(F,'mgondola',dc+16,y,gr,12);
  }
  /* caixas de um lado da porta, carrinhos do outro */
  const cs=left?1:-1,cy=bottom-34;
  for(let i=0;i<3;i++){const x=cs<0?dc-36-i*30:dc+22+i*30;fix(F,'mcheckout',x,cy,14,28);}
  for(let i=0;i<2;i++){const x=cs<0?dc+28+i*18:dc-40-i*18;fix(F,'mcarts',x,bottom-28,12,22);}
}
function marketTheme(){
  if(selectedMap!=='city')return;
  for(let bi=0;bi<blds.length;bi++){
    const b=blds[bi];if(b.type!=='market')continue;
    /* estacionamento e entrada livres de arvore e pedra; poste nao fica na frente da porta (so filtra, nao sorteia) */
    const dc=b.doorX+b.door/2,f=b.y+b.h;
    const out=o=>!(o.x>b.x-6&&o.x<b.x+b.w+6&&o.y>f&&o.y<f+66);
    trees=trees.filter(out);rocks=rocks.filter(out);
    decorations=decorations.filter(d=>!(d.type==='lamp'&&Math.abs(d.x-dc)<34&&d.y>f&&d.y<f+80));
    const lr=mkRng(((Math.round(b.x)*179+Math.round(b.y)*101+(b.w|0)*29+(b.h|0))%99991)/99991);
    if(b._hearth){b._hearth=null;if(window.bldDropChimney)bldDropChimney(b);}
    furnish(b,planInside(b),lr);
    for(const r of b.rooms)r.sd=Math.floor(lr()*997);
    b.doors=[{bi,di:0,r:{x:b.doorX,y:b.y+b.h-WT,w:b.door,h:WT},front:1,v:0,open:0,hp:1}];
    for(const g of b.gaps)b.doors.push({bi,di:b.doors.length,r:g.r,v:g.v?1:0,open:0,hp:1});
    K.moveLoot(b,lr);
  }
}

/* ====================== PISO DA AREA DE VENDAS ====================== */
const floorBefore=floorDraw;
floorDraw=function(c,r,ox,oy){
  if(r.fl!=='mfloor')return floorBefore(c,r,ox,oy);
  const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x-ox),Math.round(y-oy),w,h);};
  R(r.x,r.y,r.w,r.h,'#c9c8bc');
  for(let y=r.y;y<r.y+r.h;y+=12)R(r.x,y,r.w,1,'#b2b1a4');
  for(let x=r.x+11;x<r.x+r.w;x+=12)R(x,r.y,1,r.h,'#b2b1a4');
  for(let i=0;i<r.w*r.h/420;i++){const x=r.x+((i*67+r.sd)%Math.max(1,r.w-5)),y=r.y+((i*43+r.sd*3)%Math.max(1,r.h-3));R(x,y,3+(i%3),2,'rgba(90,80,60,.16)');}   // sujeira do abandono
};

/* ====================== MOVEIS EM 3/4 ====================== */
if(window.FURN34){
const PEC=FURN34.PIECES;
const G=['#c83a2a','#e0b040','#3a78b0','#4a9a50','#e8e4d8','#d86a28','#8a4a9a'];
const pk=i=>G[((i%G.length)+G.length)%G.length];
Object.assign(PEC,{
  mgondola(Kt){const L=Kt.len,D=Kt.dep,sd=Kt.sd;
    Kt.box(0,0,L,D,0,2,'#3a3e44');
    Kt.box(1,0,L-2,D,2,12,'#9aa2ac',{top:'#c8ced4',front:'#7a828c',
      t:T=>{for(let u=2,i=0;u+3<=L-2;u+=4,i++){if((i+sd)%6!==0)T(u,2,3,3,pk(i+sd));if((i+sd)%5!==0)T(u,D-5,3,3,pk(i+sd+3));}T(1,(D>>1),L-2,1,'#5a626c');},
      face:F=>{if(F.kind==='side'){for(let y=3;y<F.h-1;y+=4)F(1,y,F.w-2,1,'rgba(0,0,0,.3)');return;}
        for(let j=0;j<2;j++){const y=j*5;F(1,y,F.w-2,4,'#2a2e34');
          for(let x=2,i=0;x+3<F.w-1;x+=4,i++){if((i*7+j*3+sd)%9===0)continue;const h=(i+j+sd)%3===0?2:3;F(x,y+4-h,3,h,pk(i+j*2+sd));F(x,y+4-h,1,1,'rgba(255,255,255,.45)');}
          F(1,y+4,F.w-2,1,'#e0e4e8');for(let x=5;x<F.w-3;x+=13)F(x,y+4,3,1,'#f0d040');}}});
    for(const u of [0,L-1])Kt.box(u,0,1,D,2,13,'#b8382e',{top:'#e06050'});},
  mfreezer(Kt){const L=Kt.len,D=Kt.dep,sd=Kt.sd;
    Kt.box(0,0,L,D,0,3,'#5a626c');
    Kt.box(0,0,L,D,3,17,'#d8dee4',{top:'#eef2f6',front:'#b8c0c8',
      t:T=>{T(2,2,L-4,D-4,'#c8d0d8');for(let u=4;u<L-4;u+=5)T(u,3,3,1,'#98a4ae');},
      face:F=>{if(F.kind!=='front'){F(2,2,F.w-4,Math.max(1,F.h-4),'rgba(0,0,0,.08)');return;}
        const n=3,w=Math.floor((F.w-2)/n);
        for(let i=0;i<n;i++){const x=1+i*w;F(x,1,w-1,F.h-2,'#6aa8c8');
          for(let j=0;j<3;j++){const y=2+j*4;for(let k=x+1,m=0;k+1<x+w-1;k+=3,m++){if((m+j*2+i+sd)%5===0)continue;F(k,y,2,3,pk(m+j+i*3+sd));F(k,y,1,1,'#eef8ff');}F(x,y+3,w-1,1,'#d8e8f0');}
          F(x+1,1,1,F.h-2,'rgba(255,255,255,.45)');F(x+w-3,5,1,4,'#2a3a48');}}});
    Kt.box(0,0,L,D,17,19,'#2a6a9a',{top:'#3a82b4',face:F=>{for(let x=3;x+4<F.w;x+=6)F(x,0,3,1,'#c8f0ff');}});},
  mchest(Kt){const L=Kt.len,D=Kt.dep,sd=Kt.sd;   // freezer horizontal: tampa de vidro com os congelados a mostra
    Kt.box(0,0,L,D,0,8,'#d8dee4',{top:'#eef2f6',front:'#b0bac4',face:F=>{F(0,F.h-2,F.w,2,'#5a626c');F(1,2,F.w-2,1,'#2a6a9a');},
      t:T=>{T(2,2,L-4,D-4,'#5a90b0');for(let u=3,i=0;u+4<=L-2;u+=5,i++)for(let v=3,j=0;v+3<=D-2;v+=4,j++)if((i+j*2+sd)%5)T(u,v,4,3,pk(i*2+j+sd));
        T(2,2,L-4,D-4,'rgba(190,230,255,.28)');for(let u=12;u<L-4;u+=12)T(u,1,1,D-2,'#eef2f6');T(4,2,5,1,'rgba(255,255,255,.7)');}});},
  mbutcher(Kt){const L=Kt.len,D=Kt.dep;
    Kt.box(0,0,L,D,0,8,'#e4e2da',{top:'#f4f2ea',face:F=>{F(0,2,F.w,2,'#c83a2a');for(let x=8;x<F.w-2;x+=9)F(x,4,1,Math.max(1,F.h-4),'rgba(0,0,0,.18)');}});
    Kt.box(1,1,L-2,D-2,8,11,'#a8d0e0',{top:'#d0ecf4',front:'#8ab8cc',t:T=>{
      for(let u=3,i=0;u+5<=L-3;u+=6,i++){T(u,3,5,D-6,i%3===2?'#e89098':'#b83238');T(u+1,4,2,1,'#f4d8d0');}},face:F=>{F(2,0,3,F.h,'rgba(255,255,255,.55)');}});
    Kt.box(L-6,1,3,3,11,14,'#d8dde2',{top:'#f4f6f8'});},                                        // balanca
  mproduce(Kt){const L=Kt.len,D=Kt.dep,sd=Kt.sd;
    const sets=[['#c8342a','#e86050'],['#e07a1a','#f4a040'],['#4a9a3a','#78c058'],['#c8a060','#e0c088'],['#d8c030','#f4e060']];
    Kt.box(0,0,L,D,0,6,'#8a5e34',{top:'#6a4424',face:F=>{for(let x=0;x<F.w;x+=8)F(x,0,1,F.h,'rgba(0,0,0,.3)');F(0,2,F.w,1,'rgba(0,0,0,.25)');}});
    for(let i=0;i<3;i++){const u=1+i*Math.floor((L-2)/3),w=Math.floor((L-2)/3)-1,c=sets[(i+sd)%sets.length];
      Kt.box(u,1,w,D-2,6,8,c[0],{top:'#4a2e18',front:'#6a4424',flat:true,t:T=>{for(let v=1;v+2<=D-1;v+=3)for(let a=((v>>1)&1);a+2<=w;a+=3){T(u+a,v,2,2,c[0]);T(u+a,v,1,1,c[1]);}}});}
    Kt.box(0,0,L,1,6,10,'#a87a48',{top:'#c89a60'});},
  mcheckout(Kt){
    Kt.box(3,0,9,28,0,8,'#d8d4c8',{top:'#e8e4da',face:F=>{F(0,2,F.w,2,'#2a7a4a');}});
    Kt.box(4,6,7,20,8,9,'#2a2e34',{top:'#3a4048',t:T=>{for(let v=9;v<25;v+=4)T(5,v,5,1,'#20242a');T(6,17,3,3,'#d86a28');T(5,12,2,3,'#3a78b0');}});   // esteira
    Kt.box(4,1,6,3,8,11,'#5a626c',{top:'#8a929c'});                                                                    // caixa registradora
    Kt.box(4,1,6,1,11,15,'#1c2026',{top:'#3a4048',face:F=>{F(1,1,F.w-2,Math.max(1,F.h-2),'#3a7a60');F(2,1,2,1,'#b8f0c8');}});
    Kt.box(12,3,1,1,0,19,'#8a929c',{flat:true});Kt.box(10,3,4,1,19,23,'#2a7a4a',{top:'#48a86a',face:F=>{F(1,1,2,1,'#f4f4ee');}});},   // placa do caixa
  mcarts(Kt){
    for(let i=0;i<3;i++){const v=i*6;
      for(const u of [2,9])Kt.box(u,v+6,1,2,0,2,'#22242a',{flat:true});
      Kt.box(2,v,8,8,3,9,'#8a949e',{top:'#c8d0d8',front:'#7a848e',t:T=>{T(3,v+1,6,6,'#4a525c');for(let a=4;a<9;a+=2)T(a,v+1,1,6,'#8a949e');},face:F=>{for(let x=1;x<F.w;x+=2)F(x,1,1,F.h-2,'#3a424c');}});}
    Kt.box(2,20,8,1,9,11,'#c83a2a',{top:'#e86050'});}
});
/* carrinhos soltos do estacionamento (em pe e tombado) */
const basket=(Kt,u,z)=>{Kt.box(u,1,9,6,z,z+6,'#8a949e',{top:'#c8d0d8',front:'#7a848e',t:T=>{T(u+1,2,7,4,'#4a525c');for(let a=u+2;a<u+8;a+=2)T(a,2,1,4,'#8a949e');},face:F=>{for(let x=1;x<F.w;x+=2)F(x,1,1,F.h-2,'#3a424c');}});};
FURN34.DECO.mcart=[12,8];FURN34.DECO.mcart_t=[14,8];
PEC.d_mcart=Kt=>{for(const u of [2,9])for(const v of [1,6])Kt.box(u,v,1,1,0,3,'#22242a',{flat:true});basket(Kt,1,3);Kt.box(10,1,2,6,9,11,'#c83a2a',{top:'#e86050'});};
PEC.d_mcart_t=Kt=>{Kt.box(1,1,9,6,0,4,'#7a848e',{top:'#98a2ac',t:T=>{for(let a=3;a<10;a+=2)T(a,2,1,4,'#4a525c');}});for(const v of [1,6])Kt.box(11,v,1,1,0,5,'#22242a',{flat:true});Kt.box(0,2,1,4,0,3,'#c83a2a',{top:'#e86050'});};
}
function mercadoDeco(d){
  if(d.type!=='mcart'&&d.type!=='mcart_t')return false;
  const x=Math.round(d.x),y=Math.round(d.y);
  R(x-6,y-1,13,2,'rgba(0,0,0,.26)');
  if(window.FURN34)FURN34.deco(d.type,x,y,0);
  return true;
}

/* ====================== POR FORA ====================== */
/* faixa de baixo do predio (13 px): vitrines com as gondolas la dentro, toldo listrado e porta dupla de vidro */
function marketFacade(b,q,night){
  const w=b.w,fh=13,dl=b.doorX-b.x,dw=b.door,H=k=>hsh(b.x,b.y,k);
  q(0,0,w,fh,'#e8e4d8');q(0,fh-2,w,2,'#2a6a42');
  const glass=(x0,x1)=>{
    for(let x=x0;x+14<=x1;){
      const gw=Math.min(30,x1-x);q(x,2,gw,9,'#3a424c');q(x+1,3,gw-2,7,night?'#ffd890':'#8ab4cc');
      for(let k=x+3,m=0;k+3<=x+gw-2;k+=4,m++)q(k,8-(m%2),3,2+(m%2),['#c83a2a','#e0b040','#3a78b0','#4a9a50'][(m+(x>>3))&3]);
      q(x+1,10,gw-2,1,'#5a626c');q(x+3,3,2,3,'rgba(255,255,255,.5)');q(x+(gw>>1),2,1,9,'#3a424c');
      if(H(x)<.3){q(x+5,4,1,3,'#eef6fc');q(x+6,6,3,1,'#eef6fc');}   // vidro trincado
      x+=gw+4;
    }
  };
  glass(5,dl-5);glass(dl+dw+5,w-4);
  for(let x=0;x<w;x+=8){const red=(x>>3)&1;if(x+8>dl-3&&x<dl+dw+3)continue;const c=red?'#c83a2a':'#f4f0e4';q(x,0,8,3,c);q(x+1,3,6,1,c);}   // toldo
  q(dl-3,0,dw+6,fh,'#5a626c');q(dl,2,dw,fh-2,night?'#ffd890':'#9ac4d8');q(dl+(dw>>1)-1,2,2,fh-2,'#3a424c');
  for(const x of [dl+2,dl+(dw>>1)+3]){q(x,3,2,5,'rgba(255,255,255,.55)');q(x+2,7,6,1,'#c83a2a');}
  q(dl-3,0,dw+6,2,'#2a6a42');
  q(0,0,w,1,'rgba(0,0,0,.5)');q(0,fh-1,w,1,'rgba(0,0,0,.35)');
}
/* parede de cima: letreiro MERCADO numa faixa verde */
const LETRAS={M:'101111111101101',E:'111100110100111',R:'110101110101101',C:'111100100100111',A:'010101111101101',D:'110101101101110',O:'111101101101111'};   // 3x5
function marketUpper(b,night){
  const up=bldFH(b)-13;if(up<=0)return null;
  const w=b.w,cv=document.createElement('canvas');cv.width=w;cv.height=up;
  const c=cv.getContext('2d'),q=(x,y,ww,hh,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(ww),Math.round(hh));};
  q(0,0,w,up,'#e8e4d8');for(let x=16;x<w;x+=32)q(x,0,1,up,'rgba(0,0,0,.12)');
  q(0,0,w,2,'#f8f6ee');q(0,up-2,w,2,'#c8c2b0');
  const txt='MERCADO',sw=txt.length*8+14,x0=Math.round(b.doorX-b.x+b.door/2-sw/2),y0=Math.max(1,Math.floor((up-14)/2));
  q(x0-10,y0,sw+20,14,'#1e4e30');q(x0-9,y0+1,sw+18,12,'#2a6a42');q(x0-9,y0+1,sw+18,1,'#48a86a');
  [...txt].forEach((ch,i)=>{const g=LETRAS[ch];for(let k=0;k<15;k++)if(g[k]==='1'){q(x0+8+i*8+(k%3)*2,y0+2+((k/3)|0)*2,2,2,night?'#fff0a0':'#f8f4e4');}});
  for(const x of [x0-7,x0+sw+1]){   // uma maca de cada lado do nome
    q(x+1,y0+5,4,6,'#d83a2a');q(x,y0+6,6,4,'#d83a2a');q(x+1,y0+6,1,2,'#ff8a70');q(x+3,y0+3,1,2,'#8a5a30');q(x+4,y0+3,2,1,'#6ac058');
  }
  q(0,0,w,1,'rgba(0,0,0,.35)');q(0,0,1,up,'rgba(255,255,255,.25)');q(w-1,0,1,up,'rgba(0,0,0,.3)');
  return cv;
}

Object.assign(window,{marketPlan,marketBlock,marketCars,marketTheme,marketFacade,marketUpper,mercadoDeco,MARKET_N});
})();
