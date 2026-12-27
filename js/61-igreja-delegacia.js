/* ============ IGREJAS E DELEGACIAS (cidade, desenho 5) ============
   Onde ficam: civicPlan escolhe quarteiroes bem espalhados; cityFillBlock (js/08) poe o predio na fileira da rua.
   Interior: civicTheme roda DEPOIS que o mundo inteiro nasceu (como as lojas, js/37), so com gerador proprio: nao consome o _rng.
   Igreja: sacristia nos fundos, nave com altar e bancos, sala da torre com o sino num canto da frente.
   Delegacia: recepcao na frente, celas com grades e sala de armas nos fundos; mais municao e mais zumbis em volta. */
(function(){
const CIVIC_N={church:7,police:7};                       // menos que postos e clinicas (10 a 17), mais que bases militares (5 a 6)
const CIVIC_SIZE={church:{w:156,h:188,minW:140,minH:160,zones:['res','com']},police:{w:188,h:150,minW:166,minH:128,zones:['com','res','ind']}};
const hsh=(x,y,k)=>(((x*73856093)^(y*19349663)^((k||0)*83492791))>>>0)%1000/1000;
const civicSide=b=>hsh(b.x,b.y,11)<.5?0:1;               // lado da torre (igreja) ou das celas (delegacia): 0 oeste, 1 leste
const shade=(c,k)=>'#'+[1,3,5].map(i=>{const v=parseInt(c.substr(i,2),16);return Math.round(k<0?v*(1+k):v+(255-v)*k).toString(16).padStart(2,'0');}).join('');   // k>0 clareia, k<0 escurece

/* ---------- onde ficam ---------- */
function civicPlan(blocks,crash){
  const lr=mkRng(hsh(Math.round(crash.cx),Math.round(crash.cy),5)*.999+hsh(blocks[0].bw,blocks[0].bh,9)*.0009);
  const picked=[],n={church:0,police:0};
  const fits=(b,t)=>{const s=CIVIC_SIZE[t];if(b.civic||!s.zones.includes(b.zone)||(window.bairroAceita&&!bairroAceita(b,t)))return false;const r=cityLotRoom(b);
    return r.avail>=s.minW&&r.rem>=s.minH&&(t!=='police'||Math.hypot(b.cx-crash.cx,b.cy-crash.cy)>640);};   // delegacia longe do ponto de partida
  for(let i=0;i<CIVIC_N.church+CIVIC_N.police;i++){
    const t=(i%2===0&&n.police<CIVIC_N.police)||n.church>=CIVIC_N.church?'police':'church';
    let best=null,bs=-1;
    for(const b of blocks){
      if(!fits(b,t))continue;
      let d=1600;for(const q of picked)d=Math.min(d,Math.hypot(b.cx-q.cx,b.cy-q.cy)*(q.civic===t?1:1.8));   // iguais bem longe uma da outra
      const sc=d*(.75+lr()*.5);if(sc>bs){bs=sc;best=b;}
    }
    if(!best)continue;
    best.civic=t;n[t]++;picked.push(best);
  }
}

/* ---------- moveis e o que cada um guarda ---------- */
Object.assign(FURN,{
  pew:[44,9,'along',0], altar:[40,12,'along',1], pulpit:[12,10,'along',0], candles:[8,8,'along',0], churchbell:[24,15,'along',0],
  offering:[10,9,'along',1], vestry:[24,8,'along',1], polcounter:[44,12,'along',1], wanted:[24,6,'along',0], ammoshelf:[26,9,'along',1]
});
if(window.intAlto)for(const k of ['vestry','churchbell','wanted','ammoshelf'])intAlto[k]=1;
Object.assign(FLOOT,{
  altar:{water:5,food:3,bandage:3,cloth:1}, offering:{food:4,water:3,bandage:2}, vestry:{cloth:6,water:2,food:2,bandage:2,medkit:.4},
  'sacristy:crate':{food:5,water:4,seed:2,bandage:1}, 'tower:crate':{wood:4,stone:3,food:1,cloth:1},
  polcounter:{ammo:6,bandage:2,water:2,food:1,pistol:1}, 'police:desk':{ammo:5,pistol:1,food:2,water:3}, 'police:filecab':{ammo:2,cloth:1,water:1},
  'cells:bunk':{food:2,water:2,bandage:1,cloth:2}, ammoshelf:{ammo:14,pistol:1.5,bandage:.5},
  'polarmory:rack':{pistol:5,shotgun:4,smg:2,rifle:1,ammo:8}, 'polarmory:locker':{ammo:6,medkit:2,bandage:3,pistol:2}, 'polarmory:crate':{ammo:10,medkit:1,shotgun:1}
});

/* ---------- plantas ---------- */
function clearPlan(b){
  const old=new Set(b.iw);
  walls=walls.filter(w=>!old.has(w));b.walls=b.walls.filter(w=>!old.has(w));
  b.iw=[];b.gaps=[];b.furn=[];b.gadj=[];delete b._ig;delete b.nav;b._fc=null;
  return (q,bars)=>{if(q.w<=0||q.h<=0)return;if(bars)q.bars=1;b.iw.push(q);b.walls.push(q);walls.push(q);};
}
function gapH(b,x,y,bars){const g={x:x+GAPW/2,y:y+IWT/2,r:{x,y,w:GAPW,h:IWT},v:false};if(bars)g.bars=1;b.gaps.push(g);}
function gapV(b,x,y){b.gaps.push({x:x+IWT/2,y:y+GAPW/2,r:{x,y,w:IWT,h:GAPW},v:true});}
function linkNav(b){
  const G=b.gaps;b.gadj=G.map(()=>[]);
  for(let i=0;i<G.length;i++)for(let j=i+1;j<G.length;j++)
    if(!intBlocked(b,G[i].x,G[i].y,G[j].x,G[j].y)){const d=Math.hypot(G[i].x-G[j].x,G[i].y-G[j].y);b.gadj[i].push([j,d]);b.gadj[j].push([i,d]);}
}
function churchPlan(b){
  const wall=clearPlan(b),ix=b.x+WT,iy=b.y+WT,iw=b.w-2*WT,ih=b.h-2*WT,bottom=iy+ih,left=civicSide(b)===0;
  const sh=36,ny=iy+sh+IWT,tw=38,th=42,ty=bottom-th,vx=left?ix+tw:ix+iw-tw-IWT;
  const g0=left?ix+iw-GAPW-12:ix+12;                      // porta da sacristia do lado oposto a torre, para o altar ficar no meio
  wall({x:ix,y:iy+sh,w:g0-ix,h:IWT});wall({x:g0+GAPW,y:iy+sh,w:ix+iw-g0-GAPW,h:IWT});gapH(b,g0,iy+sh);
  const gy=ty+Math.round((th-GAPW)/2);
  wall({x:left?ix:vx,y:ty-IWT,w:tw+IWT,h:IWT});
  wall({x:vx,y:ty,w:IWT,h:gy-ty});wall({x:vx,y:gy+GAPW,w:IWT,h:bottom-gy-GAPW});gapV(b,vx,gy);
  /* a nave e um "L": dois retangulos com o mesmo grupo aparecem juntos (roomsAt, js/13) */
  const low={x:left?vx+IWT:ix,y:ty-IWT,w:iw-tw-IWT,h:th+IWT,k:'nave',fl:'nave',grp:1};
  const high={x:ix,y:ny,w:iw,h:ty-IWT-ny,k:'nave',fl:'nave',grp:1};
  const sac={x:ix,y:iy,w:iw,h:sh,k:'sacristy',fl:'wood'};
  const tower={x:left?ix:vx+IWT,y:ty,w:tw,h:th,k:'tower',fl:'conc'};
  low.rx=high.rx=b.doorX+b.door/2;                        // passadeira na linha da porta
  b.rooms=[low,high,sac,tower];linkNav(b);
  return {low,high,sac,tower,bottom,left,cx:Math.round(b.doorX+b.door/2),ny};
}
function policePlan(b){
  const wall=clearPlan(b),ix=b.x+WT,iy=b.y+WT,iw=b.w-2*WT,ih=b.h-2*WT,bottom=iy+ih,left=civicSide(b)===0;
  const rh=Math.round(clamp(ih*.4,46,58)),wy=bottom-rh-IWT,bh=wy-iy;
  const aw=Math.round(clamp(iw*.36,52,68)),cw=iw-aw-IWT;
  const x0=left?ix:ix+aw+IWT,ax=left?ix+cw+IWT:ix,vx=left?ix+cw:ix+aw;
  wall({x:vx,y:iy,w:IWT,h:bh});
  const gc=x0+Math.floor((cw-GAPW)/2),ga=ax+Math.floor((aw-GAPW)/2);
  const cuts=[gc,ga].sort((p,q)=>p-q);
  let from=ix;for(const g of cuts){wall({x:from,y:wy,w:g-from,h:IWT});from=g+GAPW;}
  wall({x:from,y:wy,w:ix+iw-from,h:IWT});
  gapH(b,gc,wy);gapH(b,ga,wy);
  /* celas: grades nas divisorias e na frente, cada uma com a sua porta de grade */
  const n=cw>=3*32+2*IWT?3:2,cellW=Math.floor((cw-(n-1)*IWT)/n),cd=Math.round(clamp(bh-34,32,42)),yb=iy+cd,cells=[];
  for(let i=0;i<n;i++){
    const cx=x0+i*(cellW+IWT),w=i===n-1?x0+cw-cx:cellW,g=cx+Math.floor((w-GAPW)/2);
    if(i)wall({x:cx-IWT,y:iy,w:IWT,h:cd+IWT},true);
    wall({x:cx,y:yb,w:g-cx,h:IWT},true);wall({x:g+GAPW,y:yb,w:cx+w-g-GAPW,h:IWT},true);
    gapH(b,g,yb,true);cells.push({x:cx,y:iy,w,h:cd});
  }
  const rec={x:ix,y:wy+IWT,w:iw,h:rh,k:'police',fl:'polfloor'};
  const block={x:x0,y:iy,w:cw,h:bh,k:'cells',fl:'conc'};
  const arm={x:ax,y:iy,w:aw,h:bh,k:'polarmory',fl:'conc2'};
  b.rooms=[rec,block,arm];linkNav(b);
  return {rec,block,arm,cells,bottom,left};
}

/* ---------- moveis ---------- */
function put(P_,r,k,x,y,w,h,s){
  const f=P_.make(r,k,x,y,w,h,s||'t');
  return P_.tryAdd(r,f)?f:null;
}
/* pecas em posicao marcada (fileiras de bancos, beliche e vaso das celas): entram por ultimo, sem a regra de vaos do placer (o desenho ja
   garante a passagem); so nao podem tapar porta, parede ou outra peca, nem cortar o caminho ate as passagens */
function fixed(b,P_,r,k,x,y,w,h,loot){
  const f=P_.make(r,k,x,y,w,h,'t');if(loot!==undefined)f.loot=loot;
  const bottom=b.y+b.h-WT,zones=[{x:b.doorX-4,y:bottom-30,w:b.door+8,h:32}];
  for(const g of b.gaps)zones.push({x:g.r.x-(g.v?14:0),y:g.r.y-(g.v?0:12),w:g.r.w+(g.v?28:0),h:g.r.h+(g.v?0:24)});
  if(zones.some(z=>rectsHit(f,z,0))||b.iw.some(v=>rectsHit(f,v,0))||b.furn.some(o=>rectsHit(f,o,2)))return null;
  b.furn.push(f);
  const keys=[{x:b.doorX+b.door/2,y:bottom-8}].concat(b.gaps.map(g=>({x:g.x,y:g.y})));
  if(!intConnected(b,keys)){b.furn.pop();return null;}
  return f;
}
function furnishChurch(b,p,lr){
  const P_=intPlacer(b,p.bottom,lr),{wall}=P_,{low,high,sac,tower,cx,ny,bottom,left}=p;
  const away=left?'r':'l',near=left?'l':'r';
  wall(high,'pulpit',[away,near],.16);
  put(P_,low,'offering',left?cx+b.door/2+8:cx-b.door/2-18,bottom-9,10,9,'b');
  wall(high,'plant',['l'],0);wall(high,'plant',['r'],0);
  if(!wall(tower,'churchbell',['t'],.5))wall(tower,'churchbell',['t',near],.5,18);
  wall(tower,'crate',['b',near],left?0:1);
  wall(sac,'vestry',['t'],0);wall(sac,'vestry',['t'],1);
  wall(sac,'table',['t','b'],.5);wall(sac,'crate',[near,away,'b'],1);
  /* bancos: duas colunas viradas para o altar, corredor central na linha da porta (por ultimo) */
  const ix=b.x+WT,iw=b.w-2*WT,half=20;
  const colL=Math.min(46,cx-half-ix-4),colR=Math.min(46,ix+iw-(cx+half)-4);
  for(let y=ny+40;y+9<=bottom-10;y+=20)for(const [x,w] of [[cx-half-colL,colL],[cx+half,colR]])
    if(w>=24)fixed(b,P_,y+4<low.y?high:low,'pew',x,y,w,9);
  /* altar afastado da parede (a cruz tem altura para subir) entre dois castiçais */
  fixed(b,P_,high,'altar',cx-20,ny+10,40,12);
  fixed(b,P_,high,'candles',cx-32,ny+10,8,8);fixed(b,P_,high,'candles',cx+24,ny+10,8,8);
}
function furnishPolice(b,p,lr){
  const P_=intPlacer(b,p.bottom,lr),{wall,free}=P_,{rec,block,arm,cells,left}=p;
  const out=left?'r':'l',in_=left?'l':'r';                // "out" = parede de fora da sala de armas
  wall(arm,'rack',['t',out],.1);wall(arm,'rack',[out,'t'],.6);wall(arm,'ammoshelf',['t',in_,out],.95);
  wall(arm,'locker',[in_,out,'b'],.3);wall(arm,'crate',[out,in_,'b'],1);wall(arm,'rack',[in_,'t'],.8);
  free(rec,'polcounter',.5,.22)||wall(rec,'polcounter',['t','l','r'],.5);
  wall(rec,'wanted',['t'],.5);
  wall(rec,'desk',[left?'l':'r',left?'r':'l'],.35);
  wall(rec,'filecab',[left?'r':'l','t'],.2);
  wall(rec,'bench',['b'],.06);wall(rec,'bench',['b'],.94);
  wall(rec,'vending',[left?'r':'l'],.9);
  wall(rec,'plant',['b'],0);wall(rec,'plant',['b'],1);
  for(const c of cells){                                  // beliche e vaso em cada cela
    fixed(b,P_,block,'bunk',c.x,c.y,11,Math.min(24,c.h-14),true);
    fixed(b,P_,block,'toilet',c.x+c.w-9,c.y,9,11);
  }
}
/* os itens que nasceram no interior generico mudam para os moveis novos */
function moveLoot(b,lr){
  const spots=b.furn.filter(f=>f.loot);
  for(const it of items){
    if(!it.h||it.x<b.x||it.x>b.x+b.w||it.y<b.y||it.y>b.y+b.h)continue;
    if(!spots.length){const r=b.rooms[0];it.x=Math.round(r.x+r.w/2);it.y=Math.round(r.y+r.h/2);continue;}
    const f=spots[Math.floor(lr()*spots.length)];
    it.x=Math.round(f.x+f.w/2+(lr()*6-3));it.y=Math.round(f.y+f.h/2+(lr()*4-2));
    if(it.t==='flashlight'||/seed/i.test(it.t))continue;
    const t=roll(furnLootTable(f,b),lr);
    if(t)it.t=t==='seed'?rollSeed(posHash(it.x,it.y,7)):t;
  }
}
function roll(tb,lr){
  if(!tb)return null;let sum=0;for(const k in tb)sum+=tb[k];
  let v=lr()*sum;for(const k in tb){v-=tb[k];if(v<=0)return k;}
  return null;
}
/* delegacia sempre tem municao e uma arma de verdade, na sala de armas */
function ammoBonus(b,lr){
  const spots=b.furn.filter(f=>f.loot&&f.room.k==='polarmory');if(!spots.length)return;
  const give=t=>{const f=spots[Math.floor(lr()*spots.length)];items.push({t,x:Math.round(f.x+f.w/2+(lr()*6-3)),y:Math.round(f.y+f.h/2+(lr()*4-2)),h:true});};
  const n=4+(lr()<.5?1:0)+(lr()<.5?1:0);
  for(let i=0;i<n;i++)give('ammo');
  give('pistol');if(lr()<.5)give('shotgun');
}
function civicTheme(){
  if(selectedMap!=='city')return;
  for(let bi=0;bi<blds.length;bi++){
    const b=blds[bi];if(b.type!=='church'&&b.type!=='police')continue;
    const lr=mkRng(((Math.round(b.x)*193+Math.round(b.y)*83+(b.w|0)*17+(b.h|0))%99991)/99991);
    if(b._hearth){b._hearth=null;if(window.bldDropChimney)bldDropChimney(b);}
    if(b.type==='church')furnishChurch(b,churchPlan(b),lr);else furnishPolice(b,policePlan(b),lr);
    for(const r of b.rooms)r.sd=Math.floor(lr()*997);
    b.doors=[{bi,di:0,r:{x:b.doorX,y:b.y+b.h-WT,w:b.door,h:WT},front:1,v:0,open:0,hp:1}];
    for(const g of b.gaps){const d={bi,di:b.doors.length,r:g.r,v:g.v?1:0,open:0,hp:1};if(g.bars){d.bars=1;d.tough=2;}b.doors.push(d);}
    moveLoot(b,lr);
    if(b.type==='police')ammoBonus(b,lr);
  }
}

/* ---------- mais zumbis nas delegacias ---------- */
function policeSpot(b){
  for(let k=0;k<14;k++){
    const r=b.rooms[Math.floor(Math.random()*b.rooms.length)],x=r.x+8+Math.random()*(r.w-16),y=r.y+8+Math.random()*(r.h-16);
    if(b.furn.some(f=>x>f.x-7&&x<f.x+f.w+7&&y>f.y-7&&y<f.y+f.h+7))continue;
    if(b.iw.some(w=>x>w.x-7&&x<w.x+w.w+7&&y>w.y-7&&y<w.y+w.h+7))continue;
    return {x,y};
  }
  return null;
}
function policeAround(b,far){
  for(let k=0;k<20;k++){
    const x=b.x-far+Math.random()*(b.w+2*far),y=b.y-far+Math.random()*(b.h+2*far);
    if(x<30||y<30||x>WW-30||y>WH-30||solidPoint(x,y,12)||bldNear(x,y,18))continue;
    return {x,y};
  }
  return null;
}
function civicZombies(){          // chamado no populate (jogo novo)
  if(selectedMap!=='city'||!P)return;
  for(const b of blds){
    if(b.type!=='police'||Math.hypot(b.x+b.w/2-P.x,b.y+b.h/2-P.y)<520)continue;
    for(let i=0;i<4;i++){const q=policeSpot(b);if(q)spawnZ(q.x,q.y);}
    for(let i=0;i<5;i++){const q=policeAround(b,110);if(q)spawnZ(q.x,q.y);}
  }
}
function policeHorde(px,py,cap){  // junto com a horda: perto de uma delegacia aparecem zumbis a mais
  if(selectedMap!=='city'||zombies.length>=cap+6)return;
  for(const b of blds){
    if(b.type!=='police'||Math.hypot(b.x+b.w/2-px,b.y+b.h/2-py)>460)continue;
    for(let n=0,k=0;n<2&&k<8;k++){const q=policeAround(b,130);if(q&&!inAnyView(q.x,q.y,140)){spawnZ(q.x,q.y);n++;}}
    return;
  }
}

/* ====================== MOVEIS EM 3/4 ====================== */
if(window.FURN34){
const PEC=FURN34.PIECES;
Object.assign(PEC,{
  pew(K){const L=K.len,D=K.dep,w='#7a5230';
    K.box(1,1,L-2,D-4,0,4,'#5a3a20',{top:'#96683c'});                                          // assento
    K.box(0,D-3,L,3,0,9,w,{top:'#b08050',face:F=>{for(let x=8;x<F.w-3;x+=11)F(x,2,1,F.h-3,'rgba(0,0,0,.3)');F(1,1,F.w-2,1,'rgba(255,255,255,.18)');}});   // encosto (de frente para o altar)
    K.box(0,0,2,D-3,0,7,w);K.box(L-2,0,2,D-3,0,7,w);},
  altar(K){const L=K.len,D=K.dep,m=L>>1;
    K.box(1,3,L-2,D-3,0,9,'#d8d0c0',{top:'#e8e2d4',face:F=>{F((F.w>>1)-8,0,16,F.h,'#8a2a3a');F((F.w>>1)-1,1,2,F.h-2,'#e0c050');F((F.w>>1)-4,3,8,2,'#e0c050');}});
    K.box(1,3,L-2,D-3,9,10,'#f4f0e6',{top:'#fbf8f0'});                                          // toalha
    K.box(m-1,1,3,2,10,23,'#c8a040',{top:'#f0d070'});K.box(m-5,1,11,2,17,20,'#c8a040',{top:'#f0d070'});   // cruz
    for(const u of [6,L-8]){K.box(u,6,2,2,10,15,'#f4f0e0');K.box(u,6,2,2,15,17,'#ffb030',{top:'#ffe890',flat:true});}
    K.box(m-9,7,6,3,10,11,'#6a3a2a',{top:'#f4f0e0'});},                                        // livro
  candles(K){for(const [u,v,h] of [[1,3,11],[4,1,14],[5,5,9]]){K.box(u,v,2,2,0,2,'#8a6a20');K.box(u,v,1,1,2,h,'#c8a040');K.box(u,v,2,2,h,h+3,'#f4f0e0');K.box(u,v,1,1,h+3,h+5,'#ffb030',{top:'#ffe890',flat:true});}},
  pulpit(K){const L=K.len,D=K.dep;K.box(1,1,L-2,D-2,0,12,'#6a4426',{top:'#8a5e38',face:F=>{F(2,2,F.w-4,F.h-4,'#4a2e18');F((F.w>>1),3,1,F.h-6,'#d8b860');F((F.w>>1)-2,5,5,1,'#d8b860');}});
    K.box(0,0,L,D,12,14,'#7a5230',{top:'#a87a48',t:T=>{T(3,3,6,4,'#f4f0e0');T(6,3,1,4,'#8a2a2a');}});},
  churchbell(K){const L=K.len,D=K.dep,m=L>>1,z='#c8922c';
    for(const u of [0,L-3])K.box(u,3,3,D-6,0,22,'#5a3a20',{top:'#7a5230'});                     // montantes
    K.box(0,4,L,4,22,25,'#6a4426',{top:'#8a5e38'});                                            // travessa
    K.cyl(m,D/2,7,7,10,z,{top:'#e8b850'});K.cyl(m,D/2,5,10,18,z,{top:'#e8b850',bands:[[.5,'#a87418']]});K.cyl(m,D/2,3,18,21,'#a87418');
    K.box(m-1,D-6,2,2,4,7,'#4a3418');K.box(m+3,D-3,1,1,0,21,'#c8a868',{flat:true});},            // badalo e corda
  offering(K){const L=K.len,D=K.dep;K.box(2,2,L-4,D-4,0,4,'#4a2e18');K.box(0,0,L,D,4,9,'#7a5230',{top:'#96683c',t:T=>{T(3,(D>>1)-1,L-6,2,'#14100a');},face:F=>{F((F.w>>1)-1,0,2,F.h,'#e0c050');F((F.w>>1)-2,1,4,1,'#e0c050');}});},
  vestry(K){const L=K.len,D=K.dep;K.box(0,0,L,D,0,18,'#5a3a22',{top:'#7a5230',face:F=>{
    if(F.kind!=='front'){F(2,2,F.w-4,F.h-4,'rgba(255,255,255,.07)');return;}
    F(F.w>>1,1,1,F.h-2,'rgba(0,0,0,.45)');F((F.w>>1)-3,F.h>>1,1,3,'#d8b860');F((F.w>>1)+3,F.h>>1,1,3,'#d8b860');
    for(const x of [(F.w>>2)-1,(F.w*3>>2)-1]){F(x,3,2,6,'#c8a040');F(x-2,5,6,2,'#c8a040');}}});},
  polcounter(K){const L=K.len,D=K.dep,m=L>>1;
    K.box(0,0,L,D,0,9,'#3a4a66',{top:'#4a5c7c',front:'#2e3c56',face:F=>{F(0,2,F.w,2,'#e8e8e0');const c=F.w>>1;F(c-4,3,9,6,'#d8b040');F(c-2,4,5,4,'#2a4a8a');F(c,5,1,2,'#f4f4f0');}});
    K.box(0,0,L,D,9,11,'#8a929c',{top:'#b8c0c8',t:T=>{T(m+6,3,6,4,'#f4f0e4');T(3,D-4,8,2,'#2a2e34');}});
    K.box(6,2,9,2,11,18,'#1c2026',{top:'#3a4048',face:F=>{F(1,1,F.w-2,F.h-2,'#3a6a90');F(2,2,3,1,'#a8d0f0');}});
    K.box(L-9,4,4,3,11,13,'#1c2026',{top:'#3a4048'});K.box(L-8,4,1,1,13,17,'#1c2026',{flat:true});},    // radio
  wanted(K){const L=K.len,D=K.dep;K.box(0,0,L,3,5,19,'#6a4a2a',{top:'#8a6a42',face:F=>{F(1,1,F.w-2,F.h-2,'#a8845a');
    for(let x=2,i=0;x+5<F.w;x+=7,i++){F(x,2+(i&1),5,F.h-5,'#f0ead8');F(x+1,3+(i&1),3,4,'#5a4a3a');F(x+1,8+(i&1),3,1,'#8a2a2a');}}});},
  ammoshelf(K){const L=K.len,D=K.dep;
    for(const u of [0,L-2])K.box(u,0,2,D,0,17,'#4a525c');
    for(const [z,c] of [[2,'#5a6a32'],[8,'#6a762e'],[14,'#4a5a2a']]){K.box(2,0,L-4,D,z-1,z,'#8a929c');
      for(let u=3,i=0;u+6<=L-2;u+=7,i++)K.box(u,1,6,D-3,z,z+4,c,{top:'#8a9a48',face:F=>{F(1,1,F.w-2,1,'#e8d850');}});}}
});
}

/* ====================== PISOS, GRADES E PORTAS DE GRADE ====================== */
const floorBefore=floorDraw;
floorDraw=function(c,r,ox,oy){
  const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x-ox),Math.round(y-oy),w,h);};
  if(r.fl==='nave'){
    for(let y=r.y,j=0;y<r.y+r.h;y+=9,j++){R(r.x,y,r.w,Math.min(9,r.y+r.h-y),j&1?'#8a8478':'#928c80');R(r.x,y,r.w,1,'#767064');
      for(let x=r.x+((j&1)?7:0);x<r.x+r.w;x+=15)R(x,y,1,Math.min(9,r.y+r.h-y),'#767064');}
    const x=Math.max(r.x,r.rx-12),x1=Math.min(r.x+r.w,r.rx+12);
    if(x1>x){R(x,r.y,x1-x,r.h,'#7a2632');R(x+2,r.y,1,r.h,'#c8a040');R(x1-3,r.y,1,r.h,'#c8a040');}
  }else if(r.fl==='polfloor'){
    for(let y=r.y,j=0;y<r.y+r.h;y+=10,j++)for(let x=r.x,i=0;x<r.x+r.w;x+=10,i++)R(x,y,Math.min(10,r.x+r.w-x),Math.min(10,r.y+r.h-y),(i+j)&1?'#8e98a6':'#a4aeba');
  }else floorBefore(c,r,ox,oy);
};
const BAR_H=9;
/* grade em 3/4: barras em pe sobre a linha da parede; d = contexto de desenho R(x,y,w,h,cor) */
function barsAlong(R,x,y,w,h){
  if(w>=h){
    R(x,y+1,w,h-1,'#3a3e46');
    for(let i=x+1;i<x+w;i+=4){R(i,y-BAR_H+2,1,BAR_H+h-3,'#c2cad2');R(i+1,y-BAR_H+2,1,BAR_H+h-3,'#565c66');}
    R(x,y-BAR_H+1,w,1,'#e0e6ec');R(x,y-BAR_H+2,w,1,'#6a727c');
  }else{   // divisoria de lado: barras separadas, cada uma com topo claro, face e pe no trilho (antes viravam um cano liso)
    R(x,y,w,h,'#3a3e46');
    const n=Math.max(2,Math.round(h/15)+1);
    for(let i=0;i<n;i++){
      const j=Math.round(y+2+i*(h-4)/(n-1));
      R(x,j,w,2,'#2c3038');                                                                   // pe
      R(x+w,j,5,2,'rgba(0,0,0,.24)');                                                         // sombra no chao (luz a noroeste)
      R(x+1,j-BAR_H,2,BAR_H+1,'#c2cad2');R(x+3,j-BAR_H+1,1,BAR_H,'#565c66');R(x+1,j-BAR_H,2,1,'#f4f8fc');
    }
  }
}
function civicBars(c,b){
  const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x-b.x),Math.round(y-b.y),w,h);};
  for(const w of b.iw.filter(w=>w.bars).sort((p,q)=>p.y-q.y))barsAlong(R,w.x,w.y,w.w,w.h);
}
function civicDoor(d){
  const r=d.r;
  if(d.open===0)barsAlong(R,r.x+(d.shake>0?Math.round(Math.random()*2-1):0),r.y,r.w,r.h);
  else if(d.open===1){for(let j=0;j<12;j+=4)R(r.x,r.y+j-7,1,9,'#9aa2ac');R(r.x,r.y-7,1,13,'#e0e6ec');}
  else{R(r.x+3,r.y+1,7,1,'#9aa2ac');R(r.x+14,r.y+3,8,1,'#6a727c');R(r.x+9,r.y-1,1,6,'#9aa2ac');}
}
/* quem esta logo atras das grades aparece atras delas */
if(window.FURN34){
  const coverBefore=FURN34.coverInterior;
  FURN34.coverInterior=function(b){
    const n=coverBefore(b);
    if(b.type!=='police'||!b._fc)return n;
    const who=[P];for(const z of zombies)if(!z.dead&&z.x>=b.x&&z.x<=b.x+b.w&&z.y>=b.y&&z.y<=b.y+b.h)who.push(z);
    const bars=b.iw.filter(w=>w.bars&&w.w>=w.h).map(w=>w);
    for(const d of b.doors)if(d.bars&&d.open===0)bars.push(d.r);
    for(const e of who)for(const w of bars){
      if(!(e.y<w.y+1&&e.y>w.y-BAR_H-6&&e.x+7>w.x&&e.x-7<w.x+w.w)||!seeIn(b,e.x,e.y))continue;
      ctx.save();ctx.beginPath();ctx.rect(Math.round(e.x)-8,Math.round(e.y)-18,16,20);ctx.clip();barsAlong(R,w.x,w.y,w.w,w.h);ctx.restore();
    }
    return n;
  };
}

/* ====================== POR FORA ====================== */
function towerBox(b){const left=civicSide(b)===0;return{x:left?b.x-1:b.x+b.w-43,w:44,base:b.y+b.h,left};}
function civicFacade(b,q,night){
  const w=b.w,fh=13,dl=b.doorX-b.x,dw=b.door,wc=(b._look||(b._look=bldLook(b))).wall;
  if(b.type==='church'){
    q(0,0,w,fh,wc);q(0,fh-3,w,3,'#8a8478');for(let x=4;x<w;x+=9)q(x,fh-3,1,3,'#6e685e');
    const t=towerBox(b),t0=t.x-b.x,t1=t0+t.w,cols=['#d84a4a','#4a8ac0','#e0b840','#4aa060'];
    for(let x=6,i=0;x+7<w-3;x+=18,i++){
      if((x+8>dl-3&&x<dl+dw+3)||(x+8>t0&&x<t1))continue;
      q(x+1,2,5,1,'#4a3a2a');q(x,3,7,8,'#4a3a2a');
      q(x+2,3,3,1,night?'#ffd890':cols[i%4]);for(let j=0;j<6;j++)for(let k=0;k<2;k++)q(x+1+k*3,4+j,2,1,night?'#ffd890':cols[(i+k+(j>>1))%4]);
    }
    q(dl-2,1,dw+4,fh-1,'#d8ccb0');q(dl,3,dw,fh-3,'#5a3420');q(dl+1,2,dw-2,1,'#5a3420');
    q(dl+(dw>>1),2,1,fh-2,'#2a1810');for(const x of [dl+3,dl+(dw>>1)+3]){q(x,4,(dw>>1)-6,7,'#6e442a');}
    q(dl+(dw>>1)-3,8,2,2,'#e0c050');q(dl+(dw>>1)+2,8,2,2,'#e0c050');
  }else{
    q(0,0,w,fh,wc);q(0,3,w,3,'#2a4a8a');q(0,6,w,1,'#e8e8e0');q(0,fh-2,w,2,'#6a7078');
    for(let x=8;x+12<w-4;x+=22){
      if(x+14>dl-4&&x<dl+dw+4)continue;
      q(x,4,13,7,'#2a3040');q(x+1,5,11,5,night?'#ffd890':'#8ab4cc');for(let i=2;i<12;i+=3)q(x+i,4,1,7,'#3a4250');
    }
    q(dl-2,1,dw+4,fh-1,'#2a4a8a');q(dl,3,dw,fh-3,night?'#ffd890':'#7aa6bc');q(dl,3,dw,1,'rgba(255,255,255,.45)');q(dl+(dw>>1),3,1,fh-3,'#2a4a8a');
    q(dl+(dw>>1)-3,8,2,1,'#e8e8e0');q(dl+(dw>>1)+2,8,2,1,'#e8e8e0');
  }
  q(0,0,w,1,'rgba(0,0,0,.5)');q(0,1,w,1,'rgba(0,0,0,.3)');q(0,fh-1,w,1,'rgba(0,0,0,.35)');
}
const TOWER_H=136;
function towerSprite(b,snow){
  if(b._tw&&b._twS===snow)return b._tw;
  const L=b._look||(b._look=bldLook(b)),cv=document.createElement('canvas');cv.width=44;cv.height=TOWER_H;
  const c=cv.getContext('2d'),q=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
  const wall=L.wall,dk=shade(wall,-.24),lt=shade(wall,.18),B=TOWER_H,roof=L.roof;
  /* corpo: face sul e um filete do lado leste */
  q(2,B-66,40,66,wall);q(34,B-66,8,66,dk);q(2,B-66,2,66,lt);
  for(let y=B-62,i=0;y<B-6;y+=7,i++){q(2,y,3+(i&1)*3,3,shade(wall,-.12));q(36-(i&1)*3,y,3+(i&1)*3,3,shade(wall,-.36));}
  q(2,B-4,40,4,'#8a8478');
  /* portinha e janela da torre */
  q(16,B-11,12,10,'#4a3a2a');q(17,B-12,10,1,'#4a3a2a');for(let j=0;j<8;j++)for(let k=0;k<2;k++)q(18+k*5,B-10+j,4,1,['#d84a4a','#4a8ac0','#e0b840','#4aa060'][(k+(j>>1))%4]);
  for(let j=-7;j<=7;j++){const h=Math.round(Math.sqrt(56-j*j));q(22-h,B-36+j,h*2,1,'#5a4a38');}
  for(let j=-5;j<=5;j++){const h=Math.round(Math.sqrt(30-j*j));q(22-h,B-36+j,h*2,1,'#f4f0e0');}
  q(22,B-40,1,5,'#1c1a18');q(22,B-36,4,1,'#1c1a18');
  /* campanario com o sino */
  q(0,B-69,44,4,lt);q(0,B-65,44,1,'rgba(0,0,0,.35)');
  q(4,B-91,36,22,wall);q(33,B-91,7,22,dk);
  q(11,B-86,22,17,'#1c1410');q(13,B-88,18,2,'#1c1410');q(16,B-89,12,1,'#1c1410');
  q(21,B-88,2,3,'#6a4426');q(19,B-85,6,2,'#a87418');q(18,B-83,8,7,'#c8922c');q(16,B-76,12,3,'#e8b850');q(18,B-83,2,7,'#e8b850');q(24,B-83,2,10,'#a87418');q(21,B-73,2,2,'#4a3418');
  q(2,B-94,40,4,lt);q(2,B-90,40,1,'rgba(0,0,0,.35)');
  /* agulha do telhado: agua oeste clara, leste escura */
  const top=B-122,base=B-94;
  for(let y=top;y<base;y++){const hw=Math.max(1,Math.round((y-top+1)/(base-top)*22));q(22-hw,y,hw,1,shade(roof,.14));q(22,y,hw,1,shade(roof,-.18));if((base-y)%4===1)q(22-hw,y,hw*2,1,'rgba(0,0,0,.2)');}
  if(snow){for(let y=top;y<top+10;y++){const hw=Math.max(1,Math.round((y-top+1)/(base-top)*22));q(22-hw,y,hw*2,1,'#f2f8fc');}q(2,B-95,40,2,'#f2f8fc');}
  /* cruz */
  q(21,B-135,3,14,'#e0b840');q(17,B-131,11,3,'#e0b840');q(21,B-135,1,14,'#f8e080');q(17,B-131,11,1,'#f8e080');
  b._tw=cv;b._twS=snow;return cv;
}
/* chamado logo depois do telhado (mesma transparencia dele: some quando o jogador entra) */
function civicRoofTop(b){
  if(b.type!=='church'&&b.type!=='police')return;
  const a=ctx.globalAlpha;ctx.globalAlpha=b.roofA;
  if(b.type==='church'){
    const t=towerBox(b),sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
    ctx.drawImage(towerSprite(b,snowOn()?1:0),t.x,t.base-TOWER_H);ctx.imageSmoothingEnabled=sm;
  }else{   // giroflex em cima do telhado
    const x=Math.round(b.x+b.w/2-13),y=b.y+b.h-38-((window.bldFH?bldFH(b):13)-13),on=Math.floor(T*2+b.x*.01)&1;
    R(x+2,y+3,26,6,'rgba(0,0,0,.25)');R(x,y,26,7,'#2a2e34');R(x+1,y+1,11,5,on?'#ff5040':'#8a2a22');R(x+14,y+1,11,5,on?'#2a3a8a':'#50a0ff');R(x+1,y+1,11,1,'rgba(255,255,255,.4)');R(x+14,y+1,11,1,'rgba(255,255,255,.4)');
  }
  ctx.globalAlpha=a;
}
/* ============ REFUGIO DA IGREJA ============
   Zumbi nao entra na igreja (empurrado para fora na colisao, js/05) e quem esta la dentro some do radar dele: ele esquece o alvo e se afasta. */
function igrejaDe(x,y,m){for(const b of blds)if(b.type==='church'&&x>=b.x-m&&x<=b.x+b.w+m&&y>=b.y-m&&y<=b.y+b.h+m)return b;return null;}
function igrejaRefugio(x,y){return igrejaDe(x,y,0);}
function igrejaExpulsa(e,r,b){
  if(e.x<b.x-r||e.x>b.x+b.w+r||e.y<b.y-r||e.y>b.y+b.h+r)return;
  const l=e.x-(b.x-r),rr=(b.x+b.w+r)-e.x,t=e.y-(b.y-r),bo=(b.y+b.h+r)-e.y,m=Math.min(l,rr,t,bo);
  if(m===l)e.x=b.x-r-.5;else if(m===rr)e.x=b.x+b.w+r+.5;else if(m===t)e.y=b.y-r-.5;else e.y=b.y+b.h+r+.5;
}
/* chamado em updateZ quando o alvo esta dentro de uma igreja: esquece o jogador e foge para longe do predio */
function igrejaAfasta(z,b,dt){
  z.seen=false;z.lock=0;z.lastSeen=null;z.searchT=0;z.alert=0;z.hurtT=0;
  const cx=b.x+b.w/2,cy=b.y+b.h/2,d=Math.hypot(z.x-cx,z.y-cy);
  if(d<Math.max(b.w,b.h)+160){
    if(!(z._leaveT>0)){const a=Math.atan2(z.y-cy,z.x-cx)+(Math.random()-.5)*.8;z._lx=clamp(z.x+Math.cos(a)*220,20,WW-20);z._ly=clamp(z.y+Math.sin(a)*220,20,WH-20);}
    z._leaveT=4;
  }
}
window.civicKit={clearPlan,gapH,gapV,linkNav,put,fixed,moveLoot};   // mesmas ferramentas de planta usadas pela escola (js/82)
Object.assign(window,{igrejaDe,igrejaRefugio,igrejaExpulsa,igrejaAfasta,civicPlan,civicTheme,civicZombies,policeHorde,civicBars,civicDoor,civicFacade,civicRoofTop,civicSide,CIVIC_N,CIVIC_SIZE});
})();
