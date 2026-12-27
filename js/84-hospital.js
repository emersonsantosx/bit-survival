/* ============ HOSPITAIS (cidade, desenho 10) ============
   3 por cidade, cada um num quarteirao inteiro: predio grande (porta ao sul) com a area de emergencia e a ambulancia na frente.
   Onde ficam: hospitalPlan escolhe quarteiroes grandes e bem espalhados (antes das escolas e dos mercados); hospitalBlock levanta predio e frente.
   Interior: hospitalTheme roda DEPOIS que o mundo inteiro nasceu (como igrejas, delegacias, escolas e mercados), so com gerador proprio.
   Planta: nos fundos enfermaria, centro cirurgico e farmacia; corredor no meio; na frente consultorio, recepcao e almoxarifado. */
(function(){
const HOSP_N=3, NEED={w:296,h:274};
const hsh=(x,y,k)=>(((x*73856093)^(y*19349663)^((k||0)*83492791))>>>0)%1000/1000;
const K=window.civicKit;

/* ---------- loot ---------- */
LOOT.hospital={bandage:30,medkit:24,water:20,food:12,cloth:8,backpack:1,flashlight:2};
BLD_NO.hospital=['seed','katana','arrows','axe','bat','pistol','ammo','smg','shotgun','rifle'];   // hospital nao guarda arma nem municao
Object.assign(FURN,{
  hbed:[26,14,'perp',0], optable:[30,14,'along',0], gurney:[26,11,'along',1], wheelch:[11,11,'along',0], o2:[12,8,'along',0], screen:[5,22,'along',0]
});
if(window.intAlto)for(const k of ['o2','screen'])intAlto[k]=1;
SLEEP_BED.hbed=1;   // os leitos da enfermaria servem para dormir
Object.assign(FLOOT,{
  'hpharm:medcab':{medkit:8,bandage:6}, 'hpharm:medshelf':{medkit:6,bandage:7,water:1},
  'hsurg:medcab':{medkit:6,bandage:7,cloth:1},
  'hward:medcab':{bandage:7,medkit:3,water:3}, 'htriage:medcab':{bandage:7,medkit:3}, 'htriage:desk':{water:3,food:2,bandage:3},
  'hstore:shelf':{bandage:4,cloth:5,water:5,food:4,medkit:1}, 'hstore:crate':{water:5,food:4,cloth:3,bandage:2}, 'hstore:locker':{cloth:4,backpack:2,bandage:3,flashlight:1},
  'hrec:reception':{bandage:3,water:3,flashlight:1}, 'hrec:vending':{water:6,food:5}, gurney:{bandage:4,cloth:2}
});

/* ---------- onde ficam ---------- */
function hospitalPlan(blocks,crash){
  const lr=mkRng(hsh(Math.round(crash.cx),Math.round(crash.cy),97)*.999);
  const cand=blocks.filter(b=>(!window.bairroAceita||bairroAceita(b,'hospital'))&&!b.civic&&(b.zone==='res'||b.zone==='com')&&b.bw>=NEED.w&&b.bh>=NEED.h&&Math.hypot(b.cx-crash.cx,b.cy-crash.cy)>640);
  const picked=[];
  for(let i=0;i<HOSP_N;i++){
    let best=null,bs=-1;
    for(const b of cand){
      if(b.hospital)continue;
      let d=2600;for(const q of picked)d=Math.min(d,Math.hypot(b.cx-q.cx,b.cy-q.cy));
      const sc=d*(.8+lr()*.4);if(sc>bs){bs=sc;best=b;}
    }
    if(!best)break;
    best.hospital=1;picked.push(best);
  }
}

/* ---------- o quarteirao: predio, entrada, emergencia ---------- */
const FRONT=70;
function hospitalBlock(b){
  const SW=Math.round(clamp(b.bw-36,256,284)),SH=Math.round(clamp(b.bh-FRONT-16,188,222));
  const sx=b.bx+Math.round((b.bw-SW)/2),yf=b.by+b.bh-FRONT;
  addBuilding(sx,yf-SH,SW,SH,'hospital');
  const h=blds[blds.length-1],dc=Math.round(h.doorX+h.door/2),edge=b.by+b.bh,side=hsh(b.bx,b.by,98)<.5?-1:1;
  h.ambSide=side;
  cityPaint.push({k:'largo',x:sx,y:yf+2,w:SW,h:16});
  cityPaths.push({x:dc-22,y:yf,w:44,h:edge-yf});
  const deco=(type,x,y,o)=>decorations.push(Object.assign({x:Math.round(x),y:Math.round(y),type,solid:true,seed:hsh(Math.round(x),Math.round(y),99)},o||{}));
  deco('ambul',dc+side*70,yf+46,{dir:side<0?'w':'e'});   // ambulancia na area de emergencia, de frente para fora
  deco('hsign',dc-side*32,yf+34);
  deco('bench',dc-side*62,yf+18,{dir:'s'});deco('bench',dc-side*96,yf+18,{dir:'s'});
  for(let i=0;i<6;i++)cityDecor.push({x:dc-side*(46+i*11),y:yf+36+((i&1)*3),t:'flower',c:i%2?0:2});
  for(const off of [116,128])if(off<SW/2-6)cityDecor.push({x:dc-side*off,y:yf+22,t:'bush',c:(off>>2)%3});
}

/* ---------- interior ---------- */
function planInside(b){
  const wall=K.clearPlan(b),ix=b.x+WT,iy=b.y+WT,iw=b.w-2*WT,ih=b.h-2*WT,bottom=iy+ih,left=hsh(b.x,b.y,100)<.5;   // left: enfermaria a oeste
  const bk=Math.round(clamp(ih*.4,70,84)),hc=32,cy0=iy+bk+IWT,cy1=cy0+hc,dc=Math.round(b.doorX+b.door/2);
  /* fundos */
  const ww=Math.round(iw*.46),pw=Math.round(iw*.25),sw=iw-ww-pw-2*IWT;
  const wx=left?ix:ix+iw-ww, px=left?ix+iw-pw:ix, sx=left?wx+ww+IWT:px+pw+IWT;
  wall({x:left?wx+ww:sx+sw,y:iy,w:IWT,h:bk});wall({x:left?sx+sw:px+pw,y:iy,w:IWT,h:bk});
  const mid=(x,w)=>Math.round(x+(w-GAPW)/2);
  const gaps=[left?wx+ww-GAPW-16:wx+16,mid(sx,sw),mid(px,pw)].sort((a,c)=>a-c);
  let from=ix;for(const g of gaps){wall({x:from,y:iy+bk,w:g-from,h:IWT});from=g+GAPW;}
  wall({x:from,y:iy+bk,w:ix+iw-from,h:IWT});
  for(const g of gaps)K.gapH(b,g,iy+bk);
  /* frente: duas salas nas pontas e a recepcao aberta para o corredor */
  const rw=Math.round(clamp(iw*.42,96,116)),rx0=dc-(rw>>1),rx1=rx0+rw;
  const aw=rx0-IWT-ix, zw=ix+iw-rx1-IWT;
  const gA=mid(ix,aw),gZ=mid(rx1+IWT,zw);
  wall({x:ix,y:cy1,w:gA-ix,h:IWT});wall({x:gA+GAPW,y:cy1,w:rx0-gA-GAPW,h:IWT});
  wall({x:rx1,y:cy1,w:gZ-rx1,h:IWT});wall({x:gZ+GAPW,y:cy1,w:ix+iw-gZ-GAPW,h:IWT});
  K.gapH(b,gA,cy1);K.gapH(b,gZ,cy1);
  wall({x:rx0-IWT,y:cy1+IWT,w:IWT,h:bottom-cy1-IWT});wall({x:rx1,y:cy1+IWT,w:IWT,h:bottom-cy1-IWT});
  const fy=cy1+IWT,fh=bottom-fy;
  const corr={x:ix,y:cy0,w:iw,h:hc,k:'hcorr',fl:'hfloor',grp:1};
  const rec={x:rx0,y:cy1,w:rw,h:bottom-cy1,k:'hrec',fl:'hfloor',grp:1};
  const ward={x:wx,y:iy,w:ww,h:bk,k:'hward',fl:'tile2'},surg={x:sx,y:iy,w:sw,h:bk,k:'hsurg',fl:'hsfloor'},pharm={x:px,y:iy,w:pw,h:bk,k:'hpharm',fl:'tile2'};
  const A={x:ix,y:fy,w:aw,h:fh},Z={x:rx1+IWT,y:fy,w:zw,h:fh};
  const triage=Object.assign(left?A:Z,{k:'htriage',fl:'tile2'}),store=Object.assign(left?Z:A,{k:'hstore',fl:'conc'});
  b.rooms=[corr,rec,ward,surg,pharm,triage,store];K.linkNav(b);
  return {corr,rec,ward,surg,pharm,triage,store,bottom,left,dc};
}
function furnish(b,p,lr){
  const P_=intPlacer(b,p.bottom,lr),{wall}=P_,{corr,rec,ward,surg,pharm,triage,store,left}=p;
  const fix=(r,k,x,y,w,h,s,loot)=>{const f=K.fixed(b,P_,r,k,Math.round(x),Math.round(y),w,h,loot);if(f&&s)f.s=s;return f;};
  const far=r=>r.x+r.w/2<b.x+b.w/2?'l':'r',near=r=>far(r)==='l'?'r':'l';   // parede de fora e parede de dentro da sala
  /* farmacia */
  wall(pharm,'medcab',['t'],0);wall(pharm,'medcab',['t'],1);
  wall(pharm,'medshelf',['l'],.7);wall(pharm,'medshelf',['r'],.7);
  if(pharm.w>=64)wall(pharm,'medcab',['t'],.5);
  /* centro cirurgico: mesa no meio, monitor e soro na cabeceira, armarios e a pia */
  fix(surg,'optable',surg.x+(surg.w-30)/2,surg.y+24,30,14);
  wall(surg,'monitor',['t'],.12);wall(surg,'ivstand',['t'],.9);wall(surg,'medcab',['t'],.5);
  wall(surg,'sink',['l','r'],.85);wall(surg,'o2',['r','l'],.7);
  /* enfermaria: leitos encostados na parede do fundo, com soro ou monitor entre eles, e biombo */
  const nb=Math.min(4,Math.floor((ward.w+6)/28)),step=nb>1?(ward.w-8-14)/(nb-1):0;
  for(let i=0;i<nb;i++)fix(ward,'hbed',ward.x+4+i*step,ward.y,14,26,'t');
  for(let i=0;i<nb-1;i++){const gx=ward.x+4+i*step+14+(step-14)/2;fix(ward,i%2?'monitor':'ivstand',gx-(i%2?6:4),ward.y,i%2?12:8,i%2?10:9,'t');}
  wall(ward,'medcab',[far(ward)],.8);wall(ward,'screen',[near(ward)],.9);wall(ward,'wheelch',[near(ward),far(ward)],.45);
  /* consultorio */
  wall(triage,'desk',['t',far(triage)],far(triage)==='l'?.1:.9);wall(triage,'medcab',['t'],far(triage)==='l'?.9:.1);
  wall(triage,'medbed',[far(triage)],.75);wall(triage,'o2',[near(triage),far(triage)],.8);wall(triage,'plant',['b'],far(triage)==='l'?1:0);
  /* almoxarifado */
  wall(store,'shelf',['t'],0);wall(store,'shelf',['t',far(store)],1);
  wall(store,'shelf',[far(store)],.7);wall(store,'locker',[near(store)],.8);wall(store,'crate',['b',far(store)],.5);wall(store,'o2',[near(store),far(store)],.25);
  /* recepcao: balcao de um lado, cadeiras de espera junto da parede da frente */
  fix(rec,'reception',left?rec.x+4:rec.x+rec.w-38,rec.y+10,34,12,'t',true);
  wall(rec,'vending',[left?'r':'l'],.3);
  wall(rec,'seats',['b'],0);wall(rec,'seats',['b'],1);
  wall(rec,'seats',[left?'r':'l'],.9);
  wall(rec,'bebedouro',[left?'l':'r'],.6);wall(rec,'plant',[left?'r':'l'],0);
  /* corredor: maca e cadeira de rodas largadas */
  wall(corr,'gurney',['t'],0);wall(corr,'gurney',['t'],.78);wall(corr,'wheelch',['t'],1);   // nada encostado na parede sul: cobriria quem passa
}
/* a farmacia e o centro cirurgico sempre tem remedio de verdade */
function medBonus(b,lr){
  const spots=k=>b.furn.filter(f=>f.loot&&f.room.k===k);
  const give=(k,t)=>{let s=spots(k);if(!s.length)s=b.furn.filter(f=>f.loot);if(!s.length)return;const f=s[Math.floor(lr()*s.length)];
    items.push({t,x:Math.round(f.x+f.w/2+(lr()*6-3)),y:Math.round(f.y+f.h/2+(lr()*4-2)),h:true});};
  for(let i=0;i<3;i++)give('hpharm','medkit');
  for(let i=0;i<3;i++)give('hpharm','bandage');
  give('hsurg','medkit');give('hsurg','bandage');
  if(lr()<.5)give('hpharm','medkit');
}
function hospitalTheme(){
  if(selectedMap!=='city')return;
  for(let bi=0;bi<blds.length;bi++){
    const b=blds[bi];if(b.type!=='hospital')continue;
    /* frente livre de arvore e pedra; poste nao fica na frente da porta nem em cima da ambulancia (so filtra, nao sorteia) */
    const dc=b.doorX+b.door/2,f=b.y+b.h;
    const out=o=>!(o.x>b.x-6&&o.x<b.x+b.w+6&&o.y>f&&o.y<f+68);
    trees=trees.filter(out);rocks=rocks.filter(out);
    decorations=decorations.filter(d=>!(d.type==='lamp'&&d.y>f&&d.y<f+80&&d.x>b.x+10&&d.x<b.x+b.w-10));
    const lr=mkRng(((Math.round(b.x)*181+Math.round(b.y)*107+(b.w|0)*31+(b.h|0))%99991)/99991);
    if(b._hearth){b._hearth=null;if(window.bldDropChimney)bldDropChimney(b);}
    furnish(b,planInside(b),lr);
    for(const r of b.rooms)r.sd=Math.floor(lr()*997);
    b.doors=[{bi,di:0,r:{x:b.doorX,y:b.y+b.h-WT,w:b.door,h:WT},front:1,v:0,open:0,hp:1}];
    for(const g of b.gaps)b.doors.push({bi,di:b.doors.length,r:g.r,v:g.v?1:0,open:0,hp:1});
    K.moveLoot(b,lr);
    medBonus(b,lr);
  }
}

/* ====================== PISOS ====================== */
const floorBefore=floorDraw;
floorDraw=function(c,r,ox,oy){
  if(r.fl!=='hfloor'&&r.fl!=='hsfloor')return floorBefore(c,r,ox,oy);
  const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x-ox),Math.round(y-oy),w,h);};
  const surg=r.fl==='hsfloor';
  R(r.x,r.y,r.w,r.h,surg?'#9cc0b2':'#d4dcda');
  for(let y=r.y;y<r.y+r.h;y+=11)R(r.x,y,r.w,1,surg?'#86aa9c':'#bcc6c4');
  for(let x=r.x+10;x<r.x+r.w;x+=11)R(x,r.y,1,r.h,surg?'#86aa9c':'#bcc6c4');
  if(r.k==='hcorr'){R(r.x,r.y+r.h-9,r.w,2,'#3a78b0');R(r.x,r.y+r.h-6,r.w,2,'#c83a3a');}   // faixas de orientacao no corredor
  for(let i=0;i<r.w*r.h/600;i++){const x=r.x+((i*67+r.sd)%Math.max(1,r.w-5)),y=r.y+((i*43+r.sd*3)%Math.max(1,r.h-3));R(x,y,3+(i%3),2,i%7===0?'rgba(110,30,24,.22)':'rgba(80,90,80,.14)');}
};

/* ====================== MOVEIS E OBJETOS EM 3/4 ====================== */
if(window.FURN34){
const PEC=FURN34.PIECES;
const wheel=(K_,u,v)=>{K_.box(u,v,3,1,0,3,'#22262c',{flat:true});};
Object.assign(PEC,{
  hbed(K_){const L=K_.len,D=K_.dep;
    for(const u of [1,L-3])for(const v of [1,D-3])K_.box(u,v,2,2,0,4,'#6a747c');
    K_.box(0,0,L,2,2,13,'#aab4bc',{top:'#d8dee2'});
    K_.box(1,2,L-2,D-3,4,6,'#c8d0d6',{top:'#eef1f3',front:'#aab4bc',t:T=>{T(3,3,L-6,5,'#ffffff');T(3,7,L-6,1,'#c4ced4');T(1,10,L-2,D-12,'#5a9a8a');T(1,10,L-2,2,'#e8f0f0');T(1,D-6,L-2,1,'#3a7a6a');}});
    K_.box(0,9,1,D-13,6,8,'#c8d0d6');K_.box(L-1,9,1,D-13,6,8,'#c8d0d6');K_.box(0,D-1,L,1,2,9,'#aab4bc');
    K_.box((L>>1)-3,D-1,6,1,4,7,'#f4f4ee',{flat:true});},   // prontuario
  optable(K_){const L=K_.len,D=K_.dep;
    K_.box((L>>1)-5,4,10,D-8,0,7,'#8a949e',{top:'#aab4bc'});
    K_.box(1,2,L-6,D-4,7,10,'#c8d0d6',{top:'#4a9a88',front:'#8a949e',t:T=>{T(3,4,6,D-8,'#e8f0f0');T(11,3,1,D-6,'#3a7a6a');T(17,3,1,D-6,'#3a7a6a');T(13,5,4,3,'rgba(130,30,30,.55)');}});
    K_.box(L-3,1,2,2,0,24,'#8a949e',{flat:true});K_.box((L>>1),1,(L>>1)-1,2,23,24,'#8a949e',{flat:true});        // braco do foco
    K_.cyl((L>>1),7,6,20,23,'#c8d0d6',{top:'#eef2f5'});K_.cyl((L>>1),7,4,19,20,'#fff4b0',{top:'#fffbe0'});},
  gurney(K_){const L=K_.len,D=K_.dep;
    for(const u of [2,L-5]){wheel(K_,u,2);wheel(K_,u,D-2);K_.box(u+1,3,1,1,3,6,'#8a949e',{flat:true});K_.box(u+1,D-3,1,1,3,6,'#8a949e',{flat:true});}
    K_.box(0,1,L,D-2,6,9,'#8a949e',{top:'#d8e4e0',front:'#6a747c',t:T=>{T(2,3,5,D-6,'#ffffff');T(9,2,L-11,D-4,'#7ab0a0');T(9,2,2,D-4,'#e8f0f0');T(16,4,4,3,'rgba(130,30,30,.5)');}});
    K_.box(3,D-1,L-6,1,10,11,'#c8d0d6',{flat:true});},
  wheelch(K_){const L=K_.len,D=K_.dep;
    K_.box(2,1,L-4,1,5,15,'#2a4a6a',{top:'#3a6a90'});
    K_.box(2,2,L-4,D-5,5,7,'#2e5a80',{top:'#4a7aa8'});
    for(const u of [0,L-2]){K_.box(u,1,2,D-5,0,9,'#22262c',{top:'#4a525c',face:F=>{if(F.kind!=='front')F(2,2,Math.max(1,F.w-4),Math.max(1,F.h-4),'#8a949e');}});K_.box(u,D-3,1,2,0,3,'#22262c',{flat:true});}
    K_.box(3,D-2,L-6,1,1,2,'#8a949e',{flat:true});},
  o2(K_){for(const u of [1,7]){K_.cyl(u+2,4,2.4,0,13,'#3a8a5a',{top:'#5aaa7a'});K_.cyl(u+2,4,1,13,16,'#c8d0d6');K_.box(u+1,4,3,1,16,17,'#8a949e',{flat:true});}},
  screen(K_){const L=K_.len,D=K_.dep;
    for(let i=0;i<3;i++){const v=i*Math.floor(D/3);K_.box(1,v,L-2,Math.floor(D/3)-1,3,18,i&1?'#8ab8c8':'#a8d0dc',{top:'#d8e8ee'});}
    for(const v of [0,D-1])K_.box((L>>1),v,1,1,0,20,'#8a949e',{flat:true});}
});
/* ambulancia abandonada (de lado) com a area de emergencia pintada no chao, e a placa H */
FURN34.DECO.ambul=[46,18];FURN34.DECO.hsign=[14,4];
const ambul=cabLeft=>Kt=>{
  const m=(u,w)=>cabLeft?46-u-w:u;   // espelha a cabine
  const bx=(u,v,w,d,z0,z1,c,o)=>Kt.box(m(u,w),v,w,d,z0,z1,c,o);
  for(const u of [4,34])for(const v of [1,15])bx(u,v,7,3,0,6,'#1c1e22',{top:'#33383e',face:F=>{F(2,2,Math.max(1,F.w-4),Math.max(1,F.h-4),'#9aa2ac');}});
  bx(0,1,31,16,4,22,'#eef1f3',{top:'#ffffff',front:'#dfe4e8',face:F=>{
    F(0,F.h-7,F.w,3,'#d8322a');F(0,F.h-3,F.w,1,'#8a949e');
    if(F.kind!=='front'){F(2,3,Math.max(1,F.w-4),5,'#3a4a5a');return;}
    const c=F.w>>1;F(c-1,2,4,9,'#d8322a');F(c-4,5,10,3,'#d8322a');F(c+8,3,1,F.h-5,'#aab2ba');F(c-9,3,1,F.h-5,'#aab2ba');},
    t:T=>{T(4,5,22,1,'#c8d0d6');T(4,11,22,1,'#c8d0d6');}});
  bx(31,2,13,14,4,17,'#e4e8ec',{top:'#f4f6f8',front:'#d0d6dc',face:F=>{
    F(0,F.h-5,F.w,3,'#d8322a');
    if(F.kind==='front'){F(1,2,F.w-3,5,'#5a8aa8');F(2,3,3,1,'#c8e4f4');}else F(1,2,Math.max(1,F.w-2),5,'#5a8aa8');}});
  bx(44,3,2,12,4,8,'#8a949e',{top:'#aab4bc'});
  bx(45,4,1,3,8,10,'#fff0a0',{flat:true});bx(45,11,1,3,8,10,'#fff0a0',{flat:true});
  bx(18,9,12,4,22,24,'#2a2e34',{top:'#3a4048'});bx(19,9,5,4,24,26,'#d8322a',{top:'#ff6a5a'});bx(24,9,5,4,24,26,'#2a5ab0',{top:'#6a9aff'});   // giroflex atravessado, um lado vermelho e outro azul
};
PEC.d_ambul_w=ambul(true);PEC.d_ambul_e=ambul(false);
FURN34.DECO.ambul_w=[46,18];FURN34.DECO.ambul_e=[46,18];
PEC.d_hsign=Kt=>{
  Kt.box(6,1,2,2,0,14,'#8a949e',{top:'#aab4bc'});
  Kt.box(0,1,14,2,14,28,'#1e4a9a',{top:'#3a6ac0',face:F=>{if(F.kind!=='front')return;F(1,1,F.w-2,F.h-2,'#2a5ab0');F(3,3,2,8,'#ffffff');F(9,3,2,8,'#ffffff');F(5,6,4,2,'#ffffff');}});
};
}
function hospitalDeco(d){
  if(d.type!=='ambul'&&d.type!=='hsign')return false;
  const x=Math.round(d.x),y=Math.round(d.y);
  if(d.type==='ambul'){
    const Y='rgba(232,196,48,.75)';
    for(let i=-30;i<26;i+=10){R(x+i,y+7,6,2,Y);R(x+i,y-27,6,2,Y);}
    R(x-31,y-27,2,36,Y);R(x+29,y-27,2,36,Y);
    R(x-23,y-6,47,9,'rgba(0,0,0,.28)');
  }else R(x-6,y-1,13,2,'rgba(0,0,0,.26)');
  if(window.FURN34)FURN34.deco(d.type==='ambul'?'ambul_'+(d.dir||'e'):'hsign',x,y,0);
  return true;
}

/* ====================== POR FORA ====================== */
/* faixa de baixo do predio (13 px): janelas, faixa vermelha e a entrada de vidro com a marquise */
function hospitalFacade(b,q,night){
  const w=b.w,fh=13,dl=b.doorX-b.x,dw=b.door,H=k=>hsh(b.x,b.y,k);
  q(0,0,w,fh,'#e8ecee');q(0,fh-3,w,3,'#8a9aa4');
  for(let x=8;x+16<w-6;x+=23){
    if(x+18>dl-14&&x<dl+dw+14)continue;
    q(x-1,1,18,9,'#5a6a74');q(x,2,16,7,night&&H(x)<.5?'#ffd890':'#8ab4cc');q(x+7,2,2,7,'#e8ecee');q(x+1,3,3,1,'rgba(255,255,255,.55)');
    if(H(x+3)<.25){q(x+10,4,1,3,'#eef6fc');q(x+11,6,3,1,'#eef6fc');}   // vidro trincado
    q(x-2,10,20,1,'#c4ccd0');
  }
  q(dl-10,0,dw+20,4,'#c8322a');q(dl-10,0,dw+20,1,'#f06a58');q(dl-10,4,dw+20,1,'rgba(0,0,0,.3)');   // marquise
  for(const x of [dl-10,dl+dw+8])q(x,4,2,fh-4,'#8a949e');
  q(dl-2,4,dw+4,fh-4,'#5a626c');q(dl,5,dw,fh-5,night?'#ffd890':'#a8d0e0');q(dl+(dw>>1)-1,5,2,fh-5,'#3a424c');
  for(const x of [dl+4,dl+(dw>>1)+5]){q(x+1,6,2,6,'#d8322a');q(x-1,8,6,2,'#d8322a');}
  q(0,0,w,1,'rgba(0,0,0,.5)');q(0,fh-1,w,1,'rgba(0,0,0,.35)');
}
/* parede de cima: segundo andar com janelas e o letreiro HOSPITAL */
const LETRAS={H:'101101111101101',O:'111101101101111',S:'111100111001111',P:'111101111100100',I:'111010010010111',T:'111010010010010',A:'010101111101101',L:'100100100100111'};   // 3x5
function hospitalUpper(b,night){
  const up=bldFH(b)-13;if(up<=0)return null;
  const w=b.w,cv=document.createElement('canvas');cv.width=w;cv.height=up;
  const c=cv.getContext('2d'),q=(x,y,ww,hh,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(ww),Math.round(hh));};
  q(0,0,w,up,'#e8ecee');for(let x=23;x<w;x+=46)q(x,0,1,up,'rgba(0,0,0,.1)');
  q(0,0,w,2,'#f8fafb');q(0,up-3,w,2,'#c8322a');q(0,up-1,w,1,'#b8c0c4');
  const txt='HOSPITAL',sw=txt.length*8,cx=Math.round(b.doorX-b.x+b.door/2),x0=cx-(sw>>1),y0=Math.max(2,Math.floor((up-18)/2)+1);
  for(let x=8;x+16<w-6;x+=23){
    if(x+18>x0-22&&x<x0+sw+22)continue;
    for(const wy of [y0-1,y0+9]){q(x-1,wy,18,9,'#5a6a74');q(x,wy+1,16,7,night&&hsh(x,wy,101)<.35?'#ffd890':'#8ab4cc');q(x+7,wy+1,2,7,'#e8ecee');q(x+1,wy+2,3,1,'rgba(255,255,255,.55)');}
  }
  q(x0-18,y0,sw+36,16,'#b8c0c4');q(x0-17,y0+1,sw+34,14,'#ffffff');
  [...txt].forEach((ch,i)=>{const g=LETRAS[ch];for(let k=0;k<15;k++)if(g[k]==='1')q(x0+1+i*8+(k%3)*2,y0+3+((k/3)|0)*2,2,2,night?'#ff5a4a':'#c8221a');});
  for(const x of [x0-14,x0+sw+4]){q(x+3,y0+3,4,10,'#d8322a');q(x,y0+6,10,4,'#d8322a');}
  q(0,0,w,1,'rgba(0,0,0,.35)');q(0,0,1,up,'rgba(255,255,255,.25)');q(w-1,0,1,up,'rgba(0,0,0,.3)');
  return cv;
}
/* no telhado: heliponto no meio e as maquinas de ar nos cantos (mesma transparencia do telhado) */
function hospitalRoofTop(b){
  if(b.type!=='hospital')return;
  const a=ctx.globalAlpha;ctx.globalAlpha=b.roofA;
  const fh=bldFH(b),cx=Math.round(b.x+b.w/2),top=b.y-(fh-13),bot=b.y+b.h-fh,cy=Math.round((top+bot)/2),sn=snowOn();
  const el=(rx,ry,col)=>{for(let j=-ry;j<=ry;j++){const k=Math.round(rx*Math.sqrt(Math.max(0,1-(j/(ry+.5))*(j/(ry+.5)))));R(cx-k,cy+j,k*2,1,col);}};
  el(40,30,'#8a9298');el(37,28,sn?'#d8e4ea':'#4a525a');el(33,25,'#e8c030');el(30,22,sn?'#d8e4ea':'#4a525a');
  R(cx-13,cy-13,6,26,'#f4f6f8');R(cx+7,cy-13,6,26,'#f4f6f8');R(cx-7,cy-3,14,6,'#f4f6f8');
  for(const [x,y] of [[b.x+18,top+18],[b.x+b.w-50,top+18],[b.x+b.w-50,bot-34]]){
    R(x+3,y+4,30,18,'rgba(0,0,0,.25)');R(x,y,30,12,'#c8d0d6');R(x,y,30,1,'#eef2f5');R(x,y+12,30,6,'#7a848e');
    for(const i of [3,17]){R(x+i,y+2,10,8,'#5a646e');R(x+i+2,y+4,6,4,'#2a3038');R(x+i+4,y+3,2,6,'#8a949e');}
  }
  ctx.globalAlpha=a;
}

Object.assign(window,{hospitalPlan,hospitalBlock,hospitalTheme,hospitalFacade,hospitalUpper,hospitalRoofTop,hospitalDeco,HOSP_N});
})();
