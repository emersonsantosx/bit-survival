/* ============ TORRE DE RADIO (cidade, desenho 14) ============
   Primeiro marco feito a mao: um quarteirao industrial inteiro cercado de alambrado, com o mastro trelicado e estaiado, a casa do
   transmissor (estudio, sala dos transmissores e deposito), gerador, tambores, carretel de cabo, parabolica e a van da emissora.
   O desenho do quarteirao e FIXO (nao sorteia): so muda em qual quarteirao ele cai. radioPlan roda depois de todos os predios especiais,
   para hospital, escola, mercado e os demais continuarem onde estavam. Interior: radioTheme roda depois que o mundo nasceu (gerador proprio).
   Arte: 1 pixel = 1 unidade do mundo, sem girar nem ampliar; cores da paleta da cidade (claude/biblia-de-arte.md). Nada vai para o save. */
(function(){
const NEED=262,HMAST=224,FH=18,GATE=24;                      // FH = altura do alambrado; GATE = meia largura do portao
const hsh=(x,y,k)=>(((x*73856093)^(y*19349663)^((k||0)*83492791))>>>0)%1000/1000;
const K=window.civicKit;
let RT=null;                                                 // a torre do mundo atual (null fora da cidade ou em desenho antigo)

/* ---------- loot ---------- */
LOOT.radio={scrap:14,ammo:12,water:10,food:10,bandage:8,flashlight:10,cloth:5,backpack:4};
BLD_NO.radio=['seed','katana','arrows'];
Object.assign(FURN,{mixdesk:[40,13,'along',1],txrack:[16,12,'along',1],onair:[18,6,'along',0],records:[24,9,'along',1]});
if(window.intAlto)for(const k of ['txrack','records','onair'])intAlto[k]=1;
Object.assign(FLOOT,{
  mixdesk:{flashlight:4,scrap:4,water:2,cloth:1}, txrack:{scrap:8,flashlight:2}, records:{cloth:3,water:2,food:2,backpack:1},
  'rstore:locker':{bandage:4,medkit:2,ammo:4,backpack:2}, 'rstore:ammoshelf':{ammo:10,bandage:2,scrap:2}, 'rstore:crate':{food:4,water:4,scrap:3},
  'rtx:crate':{scrap:6,wood:2,stone:1}
});

/* ---------- onde fica ---------- */
function radioPlan(blocks,crash){
  const lr=mkRng(hsh(Math.round(crash.cx),Math.round(crash.cy),141)*.999);
  const livre=b=>b!==crash&&b.zone!=='park'&&b.zone!=='mil'&&!b.civic&&!b.hospital&&!b.firehouse&&!b.school&&!b.market&&!b.library&&b.bw>=NEED&&b.bh>=NEED;
  const dist=b=>Math.hypot(b.cx-crash.cx,b.cy-crash.cy);
  let cand=[];
  for(const [bairros,min] of [[['industrial'],700],[['industrial','casas'],700],[['industrial','casas','residencial','misto'],520],[null,300]]){
    cand=blocks.filter(b=>livre(b)&&(!bairros||bairros.includes(b.bairro))&&dist(b)>=min);if(cand.length)break;
  }
  let best=null,bs=1e9;
  for(const b of cand){const sc=Math.abs(dist(b)-1400)*(.8+lr()*.4);if(sc<bs){bs=sc;best=b;}}   // nem colada na queda nem no fim do mundo
  if(best){best.radio=1;best.zone='ind';}
}

/* ---------- o quarteirao ---------- */
function radioBlock(b){
  const w=Math.round(clamp(b.bw-24,238,270)),h=Math.round(clamp(b.bh-24,238,268));
  const x0=b.bx+Math.round((b.bw-w)/2),y0=b.by+Math.round((b.bh-h)/2),x1=x0+w,y1=y0+h;
  addBuilding(x0+14,y0+30,136,118,'radio');
  const bl=blds[blds.length-1],dc=Math.round(bl.doorX+bl.door/2);
  const mx=x1-52,my=y0+128;
  RT={x0,y0,x1,y1,w,h,dc,mx,my,bl,solid:[],props:[],alpha:1};
  const rect=(x,y,ww,hh)=>RT.solid.push({x,y,w:ww,h:hh});
  /* alambrado: o portao (aberto) fica no lado sul, na linha da porta */
  rect(x0,y0-2,w,4);rect(x0-2,y0,4,h);rect(x1-2,y0,4,h);
  rect(x0,y1-2,dc-GATE-x0,4);rect(dc+GATE,y1-2,x1-dc-GATE,4);
  rect(mx-19,my-14,38,15);                                   // pe do mastro
  const prop=(name,x,y,cw,ch)=>{RT.props.push({name,x,y,w:cw});if(ch)rect(x-(cw>>1),y-ch,cw,ch);};
  prop('rdrum',x0+168,y0+52,22,11);
  prop('rgen',x0+128,y0+180,28,13);
  prop('rdish',x0+34,y0+196,26,10);
  prop('rspool',x0+122,y1-30,22,11);
  prop('rdrum',x0+24,y1-18,22,11);
  prop('rvan',x1-48,y1-20,48,20);
  for(const [ax,ay] of [[x1-10,y0+44],[x1-10,y1-58],[x1-90,y1-52]])prop('ranchor',ax,ay,10,6);
  RT.anchors=RT.props.filter(p=>p.name==='ranchor');
  cityPaint.push({k:'radio',x:x0,y:y0,w,h});
  cityPaths.push({x:dc-GATE,y:y1,w:GATE*2,h:Math.max(0,b.by+b.bh-y1)});
}
const dentro=(o,pd)=>o.x>RT.x0-pd&&o.x<RT.x1+pd&&o.y>RT.y0-pd&&o.y<RT.y1+pd;

/* ---------- interior ---------- */
function planInside(b){
  const wall=K.clearPlan(b),ix=b.x+WT,iy=b.y+WT,iw=b.w-2*WT,ih=b.h-2*WT,bottom=iy+ih;
  const hb=46,y1=iy+hb,txw=Math.round(iw*.56),vx=ix+txw;
  const g1=ix+Math.round((txw-GAPW)/2),g2=vx+IWT+Math.round((iw-txw-IWT-GAPW)/2);
  wall({x:vx,y:iy,w:IWT,h:hb});
  let from=ix;for(const g of [g1,g2]){wall({x:from,y:y1,w:g-from,h:IWT});from=g+GAPW;K.gapH(b,g,y1);}
  wall({x:from,y:y1,w:ix+iw-from,h:IWT});
  const studio={x:ix,y:y1+IWT,w:iw,h:ih-hb-IWT,k:'rstudio',fl:'wood'},tx={x:ix,y:iy,w:txw,h:hb,k:'rtx',fl:'conc2'},store={x:vx+IWT,y:iy,w:iw-txw-IWT,h:hb,k:'rstore',fl:'conc'};
  b.rooms=[studio,tx,store];K.linkNav(b);
  return {studio,tx,store,bottom};
}
/* planta feita a mao: cada peca tem o seu lugar, sem sorteio */
function furnish(b,p,lr){
  const P_=intPlacer(b,p.bottom,lr),{studio:e,tx,store:d}=p;
  const fix=(r,k,x,y,w,h,s)=>{const f=K.fixed(b,P_,r,k,Math.round(x),Math.round(y),w,h);if(f&&s)f.s=s;return f;};
  /* sala dos transmissores: tres gabinetes no fundo */
  for(let i=0;i<3;i++)fix(tx,'txrack',tx.x+3+i*21,tx.y,16,12,'t');
  fix(tx,'crate',tx.x,tx.y+17,11,11,'l');
  /* deposito */
  fix(d,'ammoshelf',d.x+d.w-28,d.y,26,9,'t');
  fix(d,'locker',d.x+d.w-8,d.y+18,8,16,'r');
  fix(d,'crate',d.x,d.y+d.h-11,11,11,'l');
  /* estudio: mesa de som na parede oeste, discoteca na leste */
  fix(e,'mixdesk',e.x,e.y+12,13,40,'l');
  fix(e,'records',e.x+e.w-9,e.y+13,9,24,'r');
  fix(e,'onair',e.x+52,e.y,18,6,'t');
  fix(e,'bench',e.x+e.w-36,e.y+e.h-8,24,8,'b');
  fix(e,'plant',e.x+17,e.y+e.h-8,8,8,'b');
}
/* o motivo de ir ate la: sobrevivente que se entrincheirou na emissora deixou o estoque no deposito */
const ESTOQUE=['rifle','ammo','ammo','ammo','ammo','medkit','backpack'];
function stock(b,lr){
  const give=(sala,t)=>{let s=b.furn.filter(f=>f.loot&&f.room.k===sala);if(!s.length)s=b.furn.filter(f=>f.loot);if(!s.length)return;
    const f=s[Math.floor(lr()*s.length)];items.push({t,x:Math.round(f.x+f.w/2+(lr()*6-3)),y:Math.round(f.y+f.h/2+(lr()*4-2)),h:true});};
  for(const t of ESTOQUE)give('rstore',t);
  for(let i=0;i<3;i++)give('rtx','scrap');
  give('rstudio','flashlight');
}
function radioTheme(){
  if(selectedMap!=='city'||!RT)return;
  const b=RT.bl,bi=blds.indexOf(b);if(bi<0)return;
  /* quintal limpo (so filtra, nao sorteia) e nada de sobra do sorteio generico no patio */
  const fora=o=>!dentro(o,10);
  trees=trees.filter(fora);rocks=rocks.filter(fora);decorations=decorations.filter(fora);cityDecor=cityDecor.filter(fora);
  lampList=decorations.filter(d=>d.type==='lamp');
  const lr=mkRng(((Math.round(b.x)*197+Math.round(b.y)*113+(b.w|0)*41+(b.h|0))%99991)/99991);
  if(b._hearth){b._hearth=null;if(window.bldDropChimney)bldDropChimney(b);}
  furnish(b,planInside(b),lr);
  for(const r of b.rooms)r.sd=Math.floor(lr()*997);
  b.doors=[{bi,di:0,r:{x:b.doorX,y:b.y+b.h-WT,w:b.door,h:WT},front:1,v:0,open:0,hp:1}];
  for(const g of b.gaps)b.doors.push({bi,di:b.doors.length,r:g.r,v:g.v?1:0,open:0,hp:1});
  items=items.filter(it=>it.h||!dentro(it,0));
  K.moveLoot(b,lr);
  stock(b,lr);
  /* la fora: o que sobrou em volta do gerador e atras da van */
  const solta=(t,x,y)=>items.push({t,x:Math.round(x),y:Math.round(y)});
  const gen=RT.props.find(p=>p.name==='rgen'),van=RT.props.find(p=>p.name==='rvan');
  solta('scrap',gen.x-8,gen.y+10);solta('scrap',gen.x+9,gen.y+8);
  solta('water',van.x-34,van.y-6);solta('food',van.x-36,van.y+7);solta('bandage',van.x-10,van.y+9);
}
/* zumbis em volta e dentro, como nas delegacias (chamado no populate, jogo novo) */
function radioZombies(){
  if(selectedMap!=='city'||!RT||!P||Math.hypot(RT.mx-P.x,RT.my-P.y)<520)return;
  const b=RT.bl;
  const poe=(n,x,y,w,h,dentroDoPredio)=>{for(let i=0,k=0;i<n&&k<n*14;k++){
    const px=x+Math.random()*w,py=y+Math.random()*h;
    if(dentroDoPredio?b.furn.concat(b.iw).some(f=>px>f.x-7&&px<f.x+f.w+7&&py>f.y-7&&py<f.y+f.h+7):solidPoint(px,py,10)||bldNear(px,py,14))continue;
    spawnZ(px,py);i++;}};
  for(const r of b.rooms)poe(1,r.x+8,r.y+8,r.w-16,r.h-16,true);
  poe(6,RT.x0+10,RT.y0+10,RT.w-20,RT.h-20,false);
}

/* ---------- colisao ---------- */
function radioPush(e,r){
  if(!RT||e.x<RT.x0-24||e.x>RT.x1+24||e.y<RT.y0-24||e.y>RT.y1+24)return;
  for(const q of RT.solid)pushRect(e,r,q);
}
function radioSolid(x,y,m){
  if(!RT)return false;
  for(const q of RT.solid)if(x>q.x-m&&x<q.x+q.w+m&&y>q.y-m&&y<q.y+q.h+m)return true;
  return false;
}
function radioHitVehicle(cx,cy,c,s,L,W){
  if(!RT||Math.abs(cx-(RT.x0+RT.w/2))>RT.w/2+60||Math.abs(cy-(RT.y0+RT.h/2))>RT.h/2+60)return 0;
  let n=0;for(const q of RT.solid)if(obbHitsRect(cx,cy,c,s,L,W,q.x,q.y,q.x+q.w,q.y+q.h))n++;
  return n;
}

/* ====================== ARTE ====================== */
/* linha de pixel (sem anti-serrilhado) */
function line(q,x0,y0,x1,y1,col){
  x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);
  const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx+dy;
  for(;;){q(x0,y0,1,1,col);if(x0===x1&&y0===y1)return;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx;}if(e2<=dx){e+=dx;y0+=sy;}}
}
function canvas(w,h){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');
  return {cv,c,q:(x,y,ww,hh,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(ww),Math.round(hh));}};
}
/* mastro: quatro pernas que fecham para cima, faixas vermelhas e brancas (balizamento), plataforma, antenas e parabolica.
   Base do desenho (centro, chao) em (MX, MY) dentro do canvas. */
const MW=72,MH=HMAST+28,MX=36,MY=MH-4;
let mastCv=null;
function mast(){
  if(mastCv)return mastCv;
  const {cv,q}=canvas(MW,MH);
  const at=z=>{const t=z/HMAST;return {fl:MX-17+12*t,fr:MX+16-12*t,fy:MY-z,bl:MX-11+8*t,br:MX+10-8*t,by:MY-z-12+8*t};};
  const SEC=28,cor=(i,a,b)=>i%2?b:a;
  /* sapatas de concreto */
  const b0=at(0);
  for(const [x,y] of [[b0.bl,b0.by],[b0.br,b0.by],[b0.fl,b0.fy],[b0.fr,b0.fy]]){q(x-4,y-2,9,3,'#b4babe');q(x-4,y+1,9,2,'#6a7078');}
  for(let i=0;i<HMAST/SEC;i++){   // face de tras e travessas laterais (mais escuras)
    const a=at(i*SEC),b=at((i+1)*SEC),c=cor(i,'#8e1a14','#6e7882');
    line(q,a.bl,a.by,b.bl,b.by,c);line(q,a.br,a.by,b.br,b.by,c);line(q,a.bl,a.by,b.br,b.by,c);line(q,a.br,a.by,b.bl,b.by,c);line(q,b.bl,b.by,b.br,b.by,c);
    line(q,a.fl,a.fy,b.bl,b.by,c);line(q,a.fr,a.fy,b.br,b.by,c);line(q,b.fl,b.fy,b.bl,b.by,c);line(q,b.fr,b.fy,b.br,b.by,c);
  }
  for(let i=0;i<HMAST/SEC;i++){   // face da frente: pernas de 2 px e X
    const a=at(i*SEC),b=at((i+1)*SEC),c=cor(i,'#de3a2c','#f2f8fc'),s=cor(i,'#8e1a14','#b8c0c8');
    line(q,a.fl,a.fy,b.fr,b.fy,s);line(q,a.fr,a.fy,b.fl,b.fy,s);
    line(q,a.fl,a.fy,b.fl,b.fy,c);line(q,a.fl+1,a.fy,b.fl+1,b.fy,s);
    line(q,a.fr-1,a.fy,b.fr-1,b.fy,c);line(q,a.fr,a.fy,b.fr,b.fy,s);
    q(b.fl,b.fy,b.fr-b.fl+1,1,c);
  }
  /* plataforma de manutencao */
  const p=at(SEC*5);q(p.fl-4,p.fy-1,p.fr-p.fl+9,2,'#b8c0c8');q(p.fl-4,p.fy+1,p.fr-p.fl+9,1,'#555a68');
  for(let x=p.fl-4;x<=p.fr+4;x+=6)q(x,p.fy-7,1,6,'#6e7882');q(p.fl-4,p.fy-7,p.fr-p.fl+9,1,'#b8c0c8');
  /* antenas de painel no alto e parabolica de enlace */
  for(const z of [SEC*6+4,SEC*7+2]){const a=at(z);for(const [x,dir] of [[a.fl-7,1],[a.fr+4,-1]]){q(x,a.fy-18,4,18,'#f2f8fc');q(x+3,a.fy-18,1,18,'#b8c0c8');q(x,a.fy-1,4,1,'#6e7882');q(dir>0?x+4:x-3,a.fy-13,3,1,'#555a68');q(dir>0?x+4:x-3,a.fy-5,3,1,'#555a68');}}
  const d=at(SEC*4+6),dx=Math.round(d.fl-6),dy=Math.round(d.fy);
  for(const [r,w] of [[-7,5],[-6,9],[-5,11],[-4,11],[-3,13],[-2,13],[-1,13],[0,13],[1,13],[2,13],[3,11],[4,11],[5,9],[6,5]])q(dx-(w>>1),dy+r,w,1,r>3?'#b8c0c8':'#f2f8fc');
  q(dx-1,dy-1,3,3,'#6e7882');q(dx+6,dy,5,1,'#555a68');
  /* para-raios e lampada de balizamento (o brilho e desenhado a parte) */
  const t=at(HMAST);q(t.fl,t.fy-2,t.fr-t.fl+1,2,'#b8c0c8');q(MX-1,t.fy-9,2,7,'#555a68');q(MX-2,t.fy-13,4,4,'#8e1a14');q(MX,t.fy-18,1,5,'#b8c0c8');
  return mastCv=cv;
}
const beaconOn=()=>(T%1.6)<.8;
const beaconPos=()=>({x:RT.mx,y:RT.my-HMAST-11});

/* alambrado: trechos de 16 px, desenhados uma vez */
const segs={};
function segH(){
  if(segs.h)return segs.h;
  const {cv,q}=canvas(16,FH+5);
  for(let x=0;x<16;x++)for(let y=6;y<FH+2;y++)if((x+y)%6===0||(x-y+600)%6===0)q(x,y,1,1,'#8e949a');   // tela em losango
  q(0,5,16,1,'#b8c0c8');q(0,FH+2,16,1,'#6a7078');                                                    // trilhos
  for(let x=1;x<16;x+=5){q(x,1,1,1,'#b8c0c8');q(x+1,2,1,1,'#6e7882');q(x+2,1,1,1,'#b8c0c8');}q(0,2,16,1,'#555a68');   // arame farpado
  q(0,0,2,FH+5,'#b8c0c8');q(1,0,1,FH+5,'#6a7078');                                                   // mourao
  return segs.h=cv;
}
function segV(){
  if(segs.v)return segs.v;
  const {cv,q}=canvas(3,FH+21);
  for(let y=5;y<FH+16;y+=3)q(1,y,1,1,'#8e949a');
  q(1,4,1,16,'#b8c0c8');q(1,0,1,1,'#b8c0c8');q(1,7,1,1,'#555a68');q(1,13,1,1,'#555a68');                  // trilho de cima visto de lado e farpas
  q(0,FH-15,2,FH+1,'#b8c0c8');q(1,FH-15,1,FH+1,'#6a7078');                                                   // mourao
  return segs.v=cv;
}
function plateCv(){
  if(segs.p)return segs.p;
  const {cv,q}=canvas(11,10);
  q(0,0,11,10,'#1c1410');q(1,1,9,8,'#e6c840');for(const [x,y,w] of [[5,2,2],[4,3,2],[3,4,5],[5,5,2],[4,6,2],[3,7,2]])q(x,y,w,1,'#1c1410');   // raio
  return segs.p=cv;
}

/* enfeites em caixa 3/4 (mesmo motor dos moveis, js/51) */
if(window.FURN34){
const PEC=FURN34.PIECES;
Object.assign(FURN34.DECO,{rdrum:[22,11],rgen:[28,13],rdish:[26,10],rspool:[22,11],rvan:[48,20],ranchor:[10,6]});
Object.assign(PEC,{
  d_rdrum(K_){for(const [u,v,c,t] of [[5,4,'#2b4a63','#3a82b4'],[16,4,'#8e1a14','#de3a2c'],[11,8,'#2b4a63','#3a82b4']])K_.cyl(u,v,5,0,13,c,{top:t,bands:[[.3,'#2a2e34'],[.75,'#2a2e34']]});},
  d_rgen(K_){K_.box(0,0,28,13,0,3,'#2a2e34');K_.box(1,1,20,11,3,14,'#e6c840',{top:'#e6c840',front:'#9a7448',face:F=>{for(let x=3;x<12;x+=2)F(x,2,1,F.h-4,'#4a301b');F(F.w-6,2,4,3,'#2a2e34');F(F.w-5,3,1,1,'#de3a2c');}});
    K_.box(21,2,6,9,3,10,'#555a68',{top:'#6e7882'});K_.box(4,3,3,3,14,20,'#2a2e34',{top:'#555a68'});K_.box(11,4,6,5,14,16,'#2a2e34',{top:'#555a68'});},
  d_rdish(K_){K_.box(8,3,10,6,0,3,'#6a7078',{top:'#8e949a'});K_.box(12,5,2,2,3,10,'#6e7882',{flat:true});
    K_.free(2,2,22,3,8,30,G=>{   // prato redondo de frente, inclinado para cima, com o alimentador na ponta do braco
      const base=G.top(5,30),larg=[8,14,16,18,20,20,22,22,22,22,22,22,22,20,20,18,16,14,8];
      larg.forEach((w,i)=>{const x=13-(w>>1),c=i<2?'#f2f8fc':i>15?'#6e7882':'#b8c0c8';G.R(x,base+i,w,1,c);if(i>1&&i<16){G.R(x+2,base+i,w-4,1,i<9?'#f2f8fc':'#b8c0c8');}});
      G.R(12,base+8,3,3,'#555a68');G.R(13,base+11,1,8,'#6e7882');G.R(13,base+7,1,1,'#2a2e34');});},
  d_rspool(K_){K_.cyl(11,6,10,0,2,'#6a4a2c',{top:'#9a7448'});K_.cyl(11,6,6,2,10,'#1c1410',{top:'#2a2e34'});K_.cyl(11,6,10,10,12,'#9a7448',{top:'#c89a5c',t:R_=>{R_(-2,-1,4,2,'#4a301b');R_(-7,0,2,1,'#4a301b');R_(5,0,2,1,'#4a301b');}});},
  d_rvan(K_){const body='#b8c0c8',top='#f2f8fc';
    for(const u of [6,36])K_.box(u,13,7,6,0,7,'#1c1410',{top:'#2a2e34',face:F=>{F(2,2,3,Math.max(1,F.h-4),'#6e7882');}});
    K_.box(1,3,34,15,4,19,body,{top,front:body,face:F=>{F(0,4,F.w,3,'#de3a2c');F(0,7,F.w,1,'#8e1a14');F(16,0,1,F.h,'#6e7882');F(4,9,8,1,'#6e7882');}});
    K_.box(35,3,11,15,4,16,body,{top,front:body,face:F=>{F(1,1,F.w-2,5,'#2b4a63');F(2,2,3,1,'#3a82b4');F(0,7,F.w,3,'#de3a2c');F(F.w-2,F.h-3,2,2,'#e6c840');}});
    K_.box(44,4,3,13,4,8,'#555a68',{top:'#6e7882'});
    K_.box(8,7,9,8,19,21,'#555a68',{top:'#6e7882'});K_.box(11,9,3,3,21,24,'#b8c0c8',{top});K_.box(22,9,1,1,19,28,'#2a2e34',{flat:true});},
  d_ranchor(K_){K_.box(0,0,10,6,0,4,'#8e949a',{top:'#b4babe'});K_.box(4,2,2,2,4,7,'#2a2e34',{top:'#555a68'});},
  /* dentro da casa do transmissor */
  mixdesk(K_){const L=K_.len,D=K_.dep;
    K_.box(0,0,L,D,0,9,'#4a301b',{top:'#6a4a2c',front:'#4a301b'});
    K_.box(1,1,L-2,D-3,9,11,'#2a2e34',{top:'#555a68',t:T=>{for(let i=3;i<L-6;i+=4){T(i,3,1,5,'#1c1410');T(i-1,3+((i*3)%4),3,2,'#b8c0c8');}T(L-6,3,2,2,'#de3a2c');T(L-6,6,2,2,'#1e7a48');}});
    K_.box(3,0,1,1,11,19,'#2a2e34',{flat:true});K_.box(2,1,3,2,17,20,'#1c1410',{top:'#555a68'});},
  txrack(K_){const L=K_.len,D=K_.dep;
    K_.box(0,0,L,D,0,24,'#555a68',{top:'#6e7882',front:'#2a2e34',face:F=>{if(F.kind!=='front')return;
      for(let y=2,j=0;y+4<F.h;y+=6,j++){F(1,y,F.w-2,4,'#555a68');F(2,y+1,1,1,j%2?'#1e7a48':'#de3a2c');F(4,y+1,1,1,'#e6c840');F(7,y+1,F.w-9,2,'#1c1410');}}});},
  onair(K_){const L=K_.len;K_.box(0,0,L,3,10,19,'#2a2e34',{top:'#555a68',face:F=>{F(1,1,F.w-2,F.h-2,'#8e1a14');for(let x=3;x<F.w-3;x+=3)F(x,3,2,3,'#f2f8fc');}});},
  records(K_){const L=K_.len,D=K_.dep;K_.box(0,0,L,D,0,17,'#6a4a2c',{top:'#9a7448',face:F=>{if(F.kind!=='front')return;
      for(const y of [2,9]){F(1,y,F.w-2,6,'#1c1410');for(let x=2,i=0;x<F.w-2;x+=2,i++)F(x,y+1+(i%3===0?1:0),1,5,['#de3a2c','#3a82b4','#e6c840','#1e7a48','#b8c0c8'][(i+y)%5]);F(1,y+6,F.w-2,1,'#c89a5c');}}});}
});
}

/* ---------- chao: brita, calcada ate a porta, lajes do gerador e do mastro, cabo enterrado ---------- */
function radioGround(q){
  const R_=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  R_(q.x,q.y,q.w,q.h,'#6a7078');
  for(let i=0,n=q.w*q.h/110|0;i<n;i++){const x=q.x+((i*97)%(q.w-3)),y=q.y+((i*61+(i*i%37)*7)%(q.h-2));R_(x,y,i%3?1:2,1,i%2?'#8e949a':'#4a5058');}   // brita
  if(!RT)return;
  const slab=(x,y,w,h)=>{R_(x,y,w,h,'#8e949a');R_(x,y,w,1,'#b4babe');R_(x,y+h-1,w,1,'#4a5058');for(let xx=x+16;xx<x+w-2;xx+=16)R_(xx,y+1,1,h-2,'#6a7078');};
  slab(RT.dc-20,RT.bl.y+RT.bl.h,40,RT.y1-RT.bl.y-RT.bl.h);                // calcada do portao a porta
  slab(RT.mx-27,RT.my-20,55,30);                                            // base do mastro
  const gen=RT.props.find(p=>p.name==='rgen');slab(gen.x-19,gen.y-18,39,23);
  for(let x=RT.bl.x+RT.bl.w;x<RT.mx-27;x+=4){R_(x,RT.my-9,3,2,'#1c1410');}   // cabo da casa ao mastro
  for(let y=RT.bl.y+RT.bl.h;y<gen.y-18;y+=4)R_(gen.x,y,2,3,'#1c1410');   // do gerador a casa
  R_(q.x,q.y,q.w,1,'#4a5058');R_(q.x,q.y+q.h-1,q.w,1,'#b4babe');
}

/* ---------- o que entra na ordem de profundidade ---------- */
let pieces=null,piecesOf=null;
function build(){
  const t=RT,L=[];
  const img=(cv,x,y,depth,w,h)=>L.push({y:depth,x0:x,x1:x+w,top:y,draw:()=>ctx.drawImage(cv,x,y)});
  const h=segH(),v=segV();
  const run=(a,b,y)=>{for(let x=a;x<b;x+=16){const w=Math.min(16,b-x);L.push({y,x0:x,x1:x+w,top:y-FH-3,draw:()=>ctx.drawImage(h,0,0,w,FH+5,x,y-FH-3,w,FH+5)});}
    L.push({y,x0:b-2,x1:b,top:y-FH-3,draw:()=>ctx.drawImage(h,0,0,2,FH+5,b-2,y-FH-3,2,FH+5)});};
  run(t.x0,t.x1,t.y0);run(t.x0,t.dc-GATE,t.y1);run(t.dc+GATE,t.x1,t.y1);
  for(const x of [t.x0,t.x1])for(let y=t.y0;y<t.y1;y+=16){const hh=Math.min(16,t.y1-y);img(v,x-1,y+hh-FH-19,y+hh,3,FH+21);}
  for(const x of [t.dc-GATE,t.dc+GATE])for(let i=1;i<=2;i++){const y=t.y1-18+i*16-14;img(v,x-1,y-FH-19+2,y,3,FH+21);}   // as duas folhas do portao abertas para dentro
  const pl=plateCv();img(pl,t.dc+GATE+6,t.y1-14,t.y1+1,11,10);
  for(const p of t.props)L.push({y:p.y,x0:p.x-28,x1:p.x+28,top:p.y-48,draw:()=>FURN34.deco(p.name,p.x,p.y,0)});
  L.push({y:t.my,x0:t.x0,x1:t.x1,top:t.my-MH,draw:drawMast});
  return L;
}
function drawMast(){
  const t=RT;
  /* alguem atras do mastro: ele fica translucido */
  const atras=P&&!P.inside&&Math.abs(P.x-t.mx)<24&&P.y<t.my-4&&P.y>t.my-HMAST-10;
  t.alpha+=((atras?.42:1)-t.alpha)*.15;
  const ga=ctx.globalAlpha;ctx.globalAlpha=ga*t.alpha;
  /* estais: do meio e do alto do mastro ate os blocos de concreto */
  const px=(x,y,w,hh,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,hh);};
  for(const a of t.anchors){line(px,t.mx,t.my-150,a.x,a.y-6,'#2a2e34');line(px,t.mx,t.my-96,a.x,a.y-6,'#555a68');}
  ctx.drawImage(mast(),t.mx-MX,t.my-MY);
  if(beaconOn()){const b=beaconPos();px(b.x-2,b.y-2,4,4,'#de3a2c');px(b.x-1,b.y-2,2,1,'#f2f8fc');}
  ctx.globalAlpha=ga;
}
function radioList(list,vx0,vx1,vy0,vy1){
  if(!RT||RT.x1<vx0-20||RT.x0>vx1+20||RT.y1<vy0-20||RT.my-MH>vy1)return;
  if(piecesOf!==RT){pieces=build();piecesOf=RT;}
  for(const o of pieces)if(o.x1>vx0&&o.x0<vx1&&o.y>vy0&&o.top<vy1)list.push({y:o.y,k:29,o});
}
function radioShadows(vx0,vx1,vy0,vy1){
  if(!RT||RT.x1<vx0-80||RT.x0>vx1+80||RT.y1<vy0-80||RT.y0>vy1+80)return;
  const off=H=>[SUN.dx*H*SUN.len*.55,SUN.dy*H*SUN.len*.45],a=off(HMAST*.55);
  ctx.fillStyle=SUN.fs;ctx.beginPath();
  const p=hullPts([[RT.mx-17,RT.my],[RT.mx+16,RT.my],[RT.mx+16,RT.my-12],[RT.mx-17,RT.my-12],[RT.mx-4+a[0],RT.my+a[1]-6],[RT.mx+4+a[0],RT.my+a[1]-6]]);
  ctx.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1]);ctx.closePath();ctx.fill();
}
/* de noite: a luz vermelha do topo pisca */
let glow=null;
function radioLight(punch,sp,Z,W,H){
  if(!RT||!beaconOn())return;
  const b=beaconPos(),[x,y]=sp(b.x,b.y);if(x<-60||y<-60||x>W+60||y>H+60)return;
  punch(x,y,30*Z,.7);
}
function radioGlow(sp,Z,dk,W,H){
  if(!RT||!beaconOn())return;
  const b=beaconPos(),[x,y]=sp(b.x,b.y);if(x<-60||y<-60||x>W+60||y>H+60)return;
  if(!glow){const {cv,c}=canvas(64,64),g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,70,50,.95)');g.addColorStop(.25,'rgba(230,50,35,.45)');g.addColorStop(1,'rgba(200,30,20,0)');c.fillStyle=g;c.fillRect(0,0,64,64);glow=cv;}
  const r=34*Z;ctx.globalAlpha=Math.min(1,dk*1.2);ctx.drawImage(glow,x-r,y-r,2*r,2*r);ctx.globalAlpha=1;
}
/* minimapa e mapa grande: antena vermelha */
function radioMapMark(g,s){
  if(!RT)return;
  const x=Math.round(RT.mx*s),y=Math.round((RT.my-70)*s),R_=(dx,dy,w,h,c)=>{g.fillStyle=c;g.fillRect(x+dx,y+dy,w,h);};
  R_(-7,-8,15,16,'#1c1410');R_(-6,-7,13,14,'#f2f8fc');                                            // placa clara, para nao sumir no meio dos predios
  R_(0,-4,1,10,'#de3a2c');R_(-1,0,3,1,'#de3a2c');R_(-2,3,5,1,'#de3a2c');R_(-3,5,7,1,'#de3a2c');   // mastro
  R_(-1,-6,3,3,'#de3a2c');R_(-4,-6,1,5,'#de3a2c');R_(4,-6,1,5,'#de3a2c');                          // luz e ondas
}

/* ====================== A CASA POR FORA ====================== */
const LETRAS={R:'110101110101101',A:'010101111101101',D:'110101101101110',I:'111010010010111',O:'111101101101111'};
function radioFacade(b,q,night){
  const w=b.w,fh=13,dl=b.doorX-b.x;
  q(0,0,w,fh,'#b4babe');for(let y=4;y<fh;y+=4)q(0,y,w,1,'#8e949a');
  q(0,fh-3,w,3,'#8e1a14');
  for(const x of [10,28,w-42,w-24]){q(x-1,1,14,9,'#555a68');q(x,2,12,7,night&&hsh(x,1,143)<.35?'#e6c840':'#2b4a63');q(x+5,2,2,7,'#6e7882');q(x+1,3,3,1,'#3a82b4');if(x>w/2){q(x,4,12,2,'#6a4a2c');q(x+1,7,11,1,'#9a7448');}}   // duas janelas com tabuas
  q(dl-2,0,b.door+4,fh,'#555a68');q(dl,1,b.door,fh-1,'#6e7882');q(dl+2,3,(b.door>>1)-3,3,'#2b4a63');q(dl+(b.door>>1)-1,1,1,fh-1,'#2a2e34');q(dl+(b.door>>1)-4,7,2,2,'#e6c840');
  q(0,0,w,1,'rgba(0,0,0,.3)');q(0,fh-1,w,1,'rgba(0,0,0,.35)');
}
function radioUpper(b,night){
  const up=bldFH(b)-13;if(up<=0)return null;
  const w=b.w,{cv,q}=canvas(w,up),dc=b.doorX-b.x+(b.door>>1);
  q(0,0,w,up,'#b4babe');for(let y=4;y<up;y+=4)q(0,y,w,1,'#8e949a');q(0,0,w,2,'#f2f8fc');
  const txt='RADIO',sw=txt.length*8-2,x0=dc-(sw>>1);
  q(x0-6,up-15,sw+12,14,'#8e1a14');q(x0-5,up-14,sw+10,12,'#f2f8fc');
  [...txt].forEach((ch,n)=>{const g=LETRAS[ch];for(let k=0;k<15;k++)if(g[k]==='1')q(x0+n*8+(k%3)*2,up-13+((k/3)|0)*2,2,2,night?'#de3a2c':'#8e1a14');});
  for(const x of [10,w-22]){q(x-1,3,14,10,'#555a68');q(x,4,12,8,'#2b4a63');for(let y=5;y<11;y+=2)q(x,y,12,1,'#6e7882');}   // venezianas
  q(0,0,1,up,'rgba(255,255,255,.2)');q(w-1,0,1,up,'rgba(0,0,0,.3)');
  return cv;
}
/* no telhado: maquina de ar, parabolica pequena e eletroduto (mesma transparencia do telhado) */
function radioRoofTop(b){
  if(b.type!=='radio')return;
  const ga=ctx.globalAlpha;ctx.globalAlpha=b.roofA;
  const fh=bldFH(b),top=b.y-(fh-13),R_=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  const ax=b.x+18,ay=top+20;
  R_(ax+3,ay+4,30,18,'rgba(0,0,0,.25)');R_(ax,ay,30,12,'#b8c0c8');R_(ax,ay,30,1,'#f2f8fc');R_(ax,ay+12,30,6,'#6e7882');for(const i of [3,17]){R_(ax+i,ay+2,10,8,'#555a68');R_(ax+i+2,ay+4,6,4,'#2a2e34');}
  const sx=b.x+b.w-34,sy=top+38;
  R_(sx-2,sy+2,16,5,'rgba(0,0,0,.25)');R_(sx,sy-8,2,12,'#555a68');for(const [r,w] of [[-18,7],[-17,11],[-16,13],[-15,13],[-14,15],[-13,15],[-12,15],[-11,13],[-10,13],[-9,11],[-8,7]])R_(sx+1-(w>>1),sy+r,w,1,r>-11?'#b8c0c8':'#f2f8fc');R_(sx,sy-14,3,3,'#555a68');
  for(let x=b.x+48;x<b.x+b.w-6;x+=1)R_(x,top+b.h-34,1,2,x%12?'#2a2e34':'#6e7882');
  ctx.globalAlpha=ga;
}

window.radioReset=()=>{RT=null;pieces=null;piecesOf=null;};
window.radioInfo=()=>RT;
Object.assign(window,{radioPlan,radioBlock,radioTheme,radioZombies,radioPush,radioSolid,radioHitVehicle,radioGround,radioList,radioShadows,radioLight,radioGlow,radioMapMark,radioFacade,radioUpper,radioRoofTop,radioMastArt:mast});
})();
