/* ============ BOMBEIROS (cidade, desenho 11) ============
   4 quarteis por cidade, cada um num quarteirao inteiro: predio de tijolo ao fundo e o patio das viaturas na frente.
   Onde ficam: firePlan escolhe quarteiroes bem espalhados (depois dos hospitais, antes das escolas e dos mercados).
   Interior: fireTheme roda DEPOIS que o mundo inteiro nasceu (como os outros predios da cidade), so com gerador proprio.
   Planta: garagem de um lado, com o caminhao parado numa baia e o portao na outra; do outro lado dormitorio, sala de equipamentos e refeitorio. */
(function(){
const FIRE_N=4, NEED={w:272,h:262}, FRONT=62, DOOR=44;
const hsh=(x,y,k)=>(((x*73856093)^(y*19349663)^((k||0)*83492791))>>>0)%1000/1000;
const K=window.civicKit;
const garLeft=(x,y)=>hsh(x,y,110)<.5;                                    // garagem a oeste?
const garW=w=>Math.round((w-2*WT-IWT)*.56);
/* o portao (a porta do predio) fica na baia de dentro da garagem; chamado pelo addBuilding (js/07) */
function fireDoorX(x,y,w,door){
  const gw=garW(w),c=garLeft(x,y)?x+WT+gw*.73:x+w-WT-gw*.73;
  return Math.round(c-door/2);
}

/* ---------- loot ---------- */
LOOT.firehouse={bandage:18,medkit:8,water:22,food:18,flashlight:8,backpack:6,axe:8,cloth:7};
BLD_NO.firehouse=['seed','katana','arrows','pistol','ammo','smg','shotgun','rifle'];   // quartel nao guarda arma de fogo
Object.assign(FURN,{
  firetruck:[76,36,'perp',1], gear:[30,8,'along',1], axerack:[24,6,'along',1], hoserack:[22,8,'along',0], extint:[14,7,'along',0], pole:[12,12,'free',0]
});
if(window.intAlto)for(const k of ['firetruck','gear','axerack','extint','pole'])intAlto[k]=1;
Object.assign(FLOOT,{
  'fgar:firetruck':{axe:3,flashlight:4,bandage:5,medkit:2,water:4,backpack:2,cloth:1,scrap:2}, 'fgar:axerack':{axe:4,flashlight:2,scrap:1}, 'fgar:toolchest':{scrap:4,flashlight:2,wood:2,cloth:1},
  'fgear:gear':{cloth:4,backpack:3,flashlight:3,bandage:3}, 'fgear:locker':{bandage:5,medkit:3,cloth:2,flashlight:2,backpack:1}, 'fgear:axerack':{axe:4,flashlight:2},
  'fdorm:locker':{cloth:3,water:3,food:3,backpack:2,bandage:2}, 'fmess:fridge':{water:8,food:6}
});

/* ---------- onde ficam ---------- */
function firePlan(blocks,crash){
  const lr=mkRng(hsh(Math.round(crash.cx),Math.round(crash.cy),111)*.999);
  const cand=blocks.filter(b=>(!window.bairroAceita||bairroAceita(b,'firehouse'))&&!b.civic&&!b.hospital&&(b.zone==='res'||b.zone==='com'||b.zone==='ind')&&b.bw>=NEED.w&&b.bh>=NEED.h&&Math.hypot(b.cx-crash.cx,b.cy-crash.cy)>520);
  const picked=[];
  for(let i=0;i<FIRE_N;i++){
    let best=null,bs=-1;
    for(const b of cand){
      if(b.firehouse)continue;
      let d=2400;for(const q of picked)d=Math.min(d,Math.hypot(b.cx-q.cx,b.cy-q.cy));
      const sc=d*(.8+lr()*.4);if(sc>bs){bs=sc;best=b;}
    }
    if(!best)break;
    best.firehouse=1;picked.push(best);
  }
}

/* ---------- o quarteirao: predio e patio ---------- */
function fireBlock(b){
  const SW=Math.round(clamp(b.bw-36,236,260)),SH=Math.round(clamp(b.bh-FRONT-16,184,200));
  const sx=b.bx+Math.round((b.bw-SW)/2),yf=b.by+b.bh-FRONT;
  addBuilding(sx,yf-SH,SW,SH,'firehouse');
  const h=blds[blds.length-1],dc=Math.round(h.doorX+h.door/2),left=garLeft(h.x,h.y),gw=garW(h.w),edge=b.by+b.bh;
  const truckX=Math.round(left?h.x+WT+gw*.26:h.x+h.w-WT-gw*.26),office=Math.round(left?h.x+WT+gw+(h.w-gw-WT)/2:h.x+(h.w-gw-WT)/2);
  cityPaint.push({k:'largo',x:sx,y:yf+2,w:SW,h:FRONT-6});              // patio de concreto
  cityPaths.push({x:dc-24,y:yf,w:48,h:edge-yf});
  const deco=(type,x,y,o)=>decorations.push(Object.assign({x:Math.round(x),y:Math.round(y),type,solid:true,seed:hsh(Math.round(x),Math.round(y),113)},o||{}));
  for(const x of [dc,truckX])deco('fbay',x,yf+5,{solid:false});           // faixas amarelas das duas saidas
  deco('hydrant',office-26,yf+30);
  deco('fflag',office+4,yf+28);
  deco('bench',office+32,yf+20,{dir:'s'});
}

/* ---------- interior ---------- */
function planInside(b){
  const wall=K.clearPlan(b),ix=b.x+WT,iy=b.y+WT,iw=b.w-2*WT,ih=b.h-2*WT,bottom=iy+ih,left=garLeft(b.x,b.y);
  const gw=garW(b.w),cw=iw-gw-IWT,vx=left?ix+gw:ix+cw,cx=left?vx+IWT:ix,gx=left?ix:vx+IWT;
  const hd=Math.round(clamp(ih*.4,68,76)),he=50,y1=iy+hd,y2=y1+IWT+he,hm=bottom-y2-IWT;
  wall({x:cx,y:y1,w:cw,h:IWT});wall({x:cx,y:y2,w:cw,h:IWT});
  const gaps=[iy+hd-GAPW-10,y1+IWT+Math.round((he-GAPW)/2),y2+IWT+Math.max(0,Math.round((hm-GAPW)/2))];
  let from=iy;for(const g of gaps){wall({x:vx,y:from,w:IWT,h:g-from});from=g+GAPW;}
  wall({x:vx,y:from,w:IWT,h:bottom-from});
  for(const g of gaps)K.gapV(b,vx,g);
  const gar={x:gx,y:iy,w:gw,h:ih,k:'fgar',fl:'firefloor',truckLeft:left?1:0};
  const dorm={x:cx,y:iy,w:cw,h:hd,k:'fdorm',fl:'wood'},gear={x:cx,y:y1+IWT,w:cw,h:he,k:'fgear',fl:'conc2'},mess={x:cx,y:y2+IWT,w:cw,h:hm,k:'fmess',fl:'tile'};
  b.rooms=[gar,dorm,gear,mess];K.linkNav(b);
  return {gar,dorm,gear,mess,bottom,left};
}
function furnish(b,p,lr){
  const P_=intPlacer(b,p.bottom,lr),{wall}=P_,{gar,dorm,gear,mess,left}=p;
  const fix=(r,k,x,y,w,h,s,loot)=>{const f=K.fixed(b,P_,r,k,Math.round(x),Math.round(y),w,h,loot);if(f&&s)f.s=s;return f;};
  const out=left?'l':'r',far=left?'r':'l';                                  // parede de fora da garagem (a do caminhao) e das salas
  const tx=left?gar.x+Math.round(gar.w*.27)-18:gar.x+gar.w-Math.round(gar.w*.27)-18;
  /* primeiro o que encosta na parede (o colocador mede a passagem com o predio ainda vazio, como no mercado) */
  wall(gar,'toolchest',[left?'r':'l','t'],.12);wall(gar,'hoserack',[out],.9);wall(gar,'extint',[out],.72);wall(gar,'tires',['b'],left?0:1)||wall(gar,'tires',[out],.5);
  wall(gear,'gear',['t'],left?1:0);wall(gear,'axerack',['t'],left?0:1);
  wall(gear,'locker',[far],.95);wall(gear,'locker',[far],.1);
  wall(mess,'fridge',[far,'t'],0);wall(mess,'stove',[far,'t'],.45);wall(mess,'ksink',['b',far],left?1:0);
  wall(dorm,'locker',[far,'b'],.95);
  /* pecas em lugar marcado: o caminhao na baia de fora, o mastro de descida, os machados, os beliches e a mesa */
  if(!fix(gar,'firetruck',tx,gar.y+14,36,76,'t',true)){            // o caminhao nao pode faltar: tira os objetos da garagem que atrapalham
    b.furn=b.furn.filter(f=>f.room!==gar);delete b.nav;
    fix(gar,'firetruck',tx,gar.y+14,36,76,'t',true);
  }
  fix(gar,'axerack',left?gar.x+gar.w-30:gar.x+6,gar.y,24,6,'t',true);
  fix(gar,'pole',left?gar.x+gar.w-50:gar.x+38,gar.y+16,12,12,'t');
  const nb=Math.min(4,Math.floor((dorm.w+6)/22)),step=nb>1?(dorm.w-6-13)/(nb-1):0;
  for(let i=0;i<nb;i++)fix(dorm,'bunk',dorm.x+3+i*step,dorm.y,13,26,'t');
  fix(mess,'table',mess.x+Math.round((mess.w-20)/2),mess.y+Math.round((mess.h-13)/2),20,13,'t');
}
/* todo quartel tem machado e material de resgate de verdade */
function rescueBonus(b,lr){
  const spots=k=>b.furn.filter(f=>f.loot&&f.k===k);
  const give=(k,t)=>{let s=spots(k);if(!s.length)s=b.furn.filter(f=>f.loot);if(!s.length)return;const f=s[Math.floor(lr()*s.length)];
    items.push({t,x:Math.round(f.x+f.w/2+(lr()*6-3)),y:Math.round(f.y+f.h/2+(lr()*4-2)),h:true});};
  give('axerack','axe');give('axerack','axe');
  give('firetruck','flashlight');give('firetruck','medkit');give('firetruck','bandage');
  give('gear','backpack');
}
function fireTheme(){
  if(selectedMap!=='city')return;
  for(let bi=0;bi<blds.length;bi++){
    const b=blds[bi];if(b.type!=='firehouse')continue;
    /* patio livre de arvore e pedra; poste nao fica na saida das viaturas (so filtra, nao sorteia) */
    const f=b.y+b.h;
    const out=o=>!(o.x>b.x-6&&o.x<b.x+b.w+6&&o.y>f&&o.y<f+60);
    trees=trees.filter(out);rocks=rocks.filter(out);
    decorations=decorations.filter(d=>!(d.type==='lamp'&&d.y>f&&d.y<f+76&&d.x>b.x+6&&d.x<b.x+b.w-6));
    const lr=mkRng(((Math.round(b.x)*191+Math.round(b.y)*109+(b.w|0)*37+(b.h|0))%99991)/99991);
    if(b._hearth){b._hearth=null;if(window.bldDropChimney)bldDropChimney(b);}
    furnish(b,planInside(b),lr);
    for(const r of b.rooms)r.sd=Math.floor(lr()*997);
    b.doors=[{bi,di:0,r:{x:b.doorX,y:b.y+b.h-WT,w:b.door,h:WT},front:1,v:0,open:0,hp:1}];
    for(const g of b.gaps)b.doors.push({bi,di:b.doors.length,r:g.r,v:g.v?1:0,open:0,hp:1});
    K.moveLoot(b,lr);
    rescueBonus(b,lr);
  }
}

/* ====================== PISO DA GARAGEM ====================== */
const floorBefore=floorDraw;
floorDraw=function(c,r,ox,oy){
  if(r.fl!=='firefloor')return floorBefore(c,r,ox,oy);
  const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x-ox),Math.round(y-oy),w,h);};
  R(r.x,r.y,r.w,r.h,'#83868a');
  for(let y=r.y+28;y<r.y+r.h;y+=40)R(r.x,y,r.w,1,'#6c7074');
  const half=Math.round(r.w/2);R(r.x+half-1,r.y+6,2,r.h-12,'#e8c430');       // divisa das duas baias
  for(const x of [r.x+5,r.x+r.w-7])for(let y=r.y+8;y<r.y+r.h-8;y+=12)R(x,y,2,7,'#e8c430');
  for(let i=0;i<r.w*r.h/700;i++){const x=r.x+((i*67+r.sd)%Math.max(1,r.w-7)),y=r.y+((i*43+r.sd*3)%Math.max(1,r.h-4));R(x,y,4+(i%4),3,'rgba(30,24,18,.18)');}   // oleo e sujeira
};

/* ====================== MOVEIS E OBJETOS EM 3/4 ====================== */
if(window.FURN34){
const PEC=FURN34.PIECES;
Object.assign(PEC,{
  /* caminhao de bombeiro de frente para o sul: carroceria com escada no teto, cabine com para-brisa, giroflex e para-choque */
  firetruck(K_){const L=K_.len,D=K_.dep,red='#c4261c',top='#de3a2c',dk='#8e1a14';
    for(const v of [6,20,D-20])for(const u of [0,L-3])K_.box(u,v,3,11,0,8,'#1c1e22',{top:'#33383e'});
    K_.box(2,0,L-4,D-26,4,20,red,{top,front:dk,t:T=>{T(4,2,L-8,D-30,dk);for(let v=4;v<D-30;v+=12)T(5,v,L-10,1,'#e8ecee');},face:F=>{F(0,2,F.w,2,'#e8e8e0');}});
    for(const u of [8,L-10])K_.box(u,2,2,D-30,23,25,'#b8c0c8',{top:'#e0e6ec'});                               // trilhos da escada
    for(let v=5;v<D-30;v+=6)K_.box(10,v,L-20,2,23,24,'#aab4bc',{top:'#d8dee2'});                              // degraus
    for(const v of [6,D-34])for(const u of [8,L-10])K_.box(u,v,2,2,20,23,'#6a747c',{flat:true});
    K_.box(1,D-25,L-2,23,4,27,red,{top,front:red,face:F=>{
      if(F.kind!=='front')return;
      F(3,2,F.w-6,9,'#2a3a48');F(4,3,F.w-8,7,'#7ab0cc');F((F.w>>1)-1,3,2,7,'#2a3a48');F(5,4,6,1,'#d8f0fa');     // para-brisa
      F(0,13,F.w,2,'#f0d040');F((F.w>>1)-6,17,12,4,'#2a2e34');for(let x=(F.w>>1)-5;x<(F.w>>1)+5;x+=3)F(x,18,2,2,'#8a949e');
      F(2,17,4,3,'#fff0a0');F(F.w-6,17,4,3,'#fff0a0');}});
    K_.box(5,D-18,L-10,5,27,29,'#2a2e34',{top:'#3a4048'});
    K_.box(6,D-18,8,5,29,31,'#d8322a',{top:'#ff6a5a'});K_.box(L-14,D-18,8,5,29,31,'#d8322a',{top:'#ff6a5a'});   // giroflex
    K_.box((L>>1)-3,D-18,6,5,29,30,'#e8e8e0');
    K_.box(1,D-2,L-2,2,3,7,'#aab2ba',{top:'#e0e6ec'});},                                                       // para-choque
  gear(K_){const L=K_.len,D=K_.dep;
    for(const u of [0,L-2])K_.box(u,0,2,3,0,20,'#6a747c');
    K_.box(0,0,L,2,18,20,'#8a949e',{top:'#aab4bc'});
    for(let i=0,u=3;u+7<=L-2;u+=9,i++){
      K_.box(u,1,7,4,4,15,i%2?'#c89a2a':'#b8862a',{top:'#e0b840',face:F=>{if(F.kind!=='front')return;F(0,3,F.w,1,'#d8e8a0');F(0,F.h-3,F.w,1,'#d8e8a0');F(F.w>>1,0,1,F.h,'rgba(0,0,0,.35)');}});
      K_.box(u+1,1,5,4,15,18,i%2?'#c4261c':'#e8c030',{top:i%2?'#de3a2c':'#f8e060'});}
    K_.box(2,3,L-4,D-4,0,3,'#2a2e34',{top:'#3a4048'});},                                                       // botas
  axerack(K_){const L=K_.len,D=K_.dep;
    K_.box(0,0,L,2,6,20,'#6a4a2a',{top:'#8a6a42',face:F=>{F(1,1,F.w-2,F.h-2,'#a8845a');
      for(let x=3;x+6<F.w;x+=7){F(x+2,2,2,F.h-3,'#e0c088');F(x,2,5,4,'#c4261c');F(x,2,1,4,'#e8ecee');}}});
    K_.box(1,2,L-2,D-3,6,7,'#5a3a20',{top:'#7a5230'});},
  hoserack(K_){const L=K_.len,D=K_.dep;
    K_.box(0,0,L,2,0,15,'#6a747c',{top:'#8a949e'});
    for(const u of [1,L-11]){K_.box(u,2,10,D-3,1,11,'#d8cdb0',{top:'#ece4cc',face:F=>{if(F.kind!=='front')return;F(1,1,F.w-2,1,'#a89a78');F(1,4,F.w-2,1,'#a89a78');F(1,F.h-3,F.w-2,1,'#a89a78');F((F.w>>1)-2,3,4,4,'#c4261c');F((F.w>>1)-1,4,2,2,'#e8c030');}});}},
  extint(K_){for(const u of [1,8]){K_.cyl(u+2.5,3.5,2.5,0,11,'#c4261c',{top:'#de3a2c'});K_.cyl(u+2.5,3.5,1,11,14,'#2a2e34');K_.box(u+2,3,3,1,14,15,'#8a949e',{flat:true});}},
  pole(K_){const u=K_.len/2,v=K_.dep/2;
    K_.cyl(u,v,5,0,1,'#3a4048',{top:'#1c2024'});K_.cyl(u,v,1.5,1,34,'#c8a040',{top:'#f0d070'});}
});
/* patio: faixas de saida no chao e mastro com bandeira */
FURN34.DECO.fflag=[12,4];
PEC.d_fflag=Kt=>{Kt.box(1,1,3,2,0,3,'#6a747c',{top:'#8a949e'});Kt.box(2,1,1,2,3,34,'#c8d0d6',{top:'#f0f4f8'});
  Kt.box(3,1,9,1,24,32,'#c4261c',{top:'#de3a2c',face:F=>{if(F.kind!=='front')return;F(3,2,3,3,'#f0d040');F(4,1,1,5,'#f0d040');}});};
}
function fireDeco(d){
  if(d.type!=='fbay'&&d.type!=='fflag')return false;
  const x=Math.round(d.x),y=Math.round(d.y);
  if(d.type==='fbay'){const Y='rgba(232,196,48,.7)';for(const s of [-21,19])for(let j=0;j<50;j+=10)R(x+s,y+j,2,7,Y);return true;}
  R(x-5,y-1,8,2,'rgba(0,0,0,.26)');
  if(window.FURN34)FURN34.deco('fflag',x,y,0);
  return true;
}

/* ====================== POR FORA ====================== */
const tijolo=(q,x0,y0,w,h)=>{q(x0,y0,w,h,'#a84430');for(let y=y0+3,j=0;y<y0+h;y+=4,j++){q(x0,y,w,1,'#8a3424');for(let x=x0+((j&1)?4:9);x<x0+w;x+=10)q(x,y-3,1,3,'#8a3424');}};
/* os dois portoes: o de verdade (a porta) e o da baia do caminhao, sempre fechado */
function gates(b){
  const left=garLeft(b.x,b.y),gw=garW(b.w),dl=b.doorX-b.x,c2=left?WT+gw*.26:b.w-WT-gw*.26;
  return [[dl,b.door],[Math.round(c2-b.door/2),b.door]];
}
const portao=(q,x,w,y,h)=>{q(x,y,w,h,'#d8dee2');for(let j=y+2;j<y+h;j+=3)q(x,j,w,1,'#9aa4ac');};
function fireFacade(b,q,night){
  const w=b.w,fh=13;
  tijolo(q,0,0,w,fh);
  const G=gates(b);
  for(let x=8;x+14<w-6;x+=22){
    if(G.some(([a,gw])=>x+16>a-5&&x<a+gw+5))continue;
    q(x-1,1,16,9,'#e8e4d8');q(x,2,14,7,night?'#ffd890':'#8ab4cc');q(x+6,2,2,7,'#e8e4d8');q(x+1,3,3,1,'rgba(255,255,255,.55)');
  }
  for(const [x,gw] of G){
    q(x-3,0,gw+6,fh,'#e8e4d8');portao(q,x,gw,0,fh);
    q(x+(gw>>1)-3,fh-4,6,2,'#3a424c');q(x-3,fh-3,3,3,'#f0c030');q(x+gw,fh-3,3,3,'#f0c030');
  }
  q(0,0,w,1,'rgba(0,0,0,.3)');q(0,fh-1,w,1,'rgba(0,0,0,.35)');
}
const LETRAS={B:'110101110101110',O:'111101101101111',M:'1000111011101011000110001',E:'111100110100111',I:'111010010010111',R:'110101110101101',S:'111100111001111'};   // 5 linhas; o M tem 5 colunas para nao virar H
function fireUpper(b,night){
  const up=bldFH(b)-13;if(up<=0)return null;
  const w=b.w,cv=document.createElement('canvas');cv.width=w;cv.height=up;
  const c=cv.getContext('2d'),q=(x,y,ww,hh,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(ww),Math.round(hh));};
  tijolo(q,0,0,w,up);q(0,0,w,2,'#e8e4d8');
  const G=gates(b),gy=up-12;
  for(const [x,gw] of G){q(x-3,gy-3,gw+6,up-gy+3,'#e8e4d8');portao(q,x,gw,gy,up-gy);for(let k=4;k+6<gw;k+=10){q(x+k,gy+2,7,5,'#3a424c');q(x+k+1,gy+3,5,3,night?'#ffd890':'#8ab4cc');}}
  /* o letreiro fica em cima dos dois portoes: letra vermelha em placa branca */
  const txt='BOMBEIROS',larg=ch=>LETRAS[ch].length/5*2,sw=[...txt].reduce((n,ch)=>n+larg(ch)+2,-2),cx=Math.round((G[0][0]+G[1][0]+G[0][1])/2),x0=Math.max(8,Math.min(w-sw-8,cx-(sw>>1)));
  q(x0-6,1,sw+12,14,'#8e1a14');q(x0-5,2,sw+10,12,'#f8f6ee');
  let lx=x0;
  for(const ch of txt){const g=LETRAS[ch],cols=g.length/5;for(let k=0;k<g.length;k++)if(g[k]==='1')q(lx+(k%cols)*2,3+((k/cols)|0)*2,2,2,night?'#ff5a4a':'#b81e16');lx+=larg(ch)+2;}
  /* janelas do andar de cima, do lado das salas */
  for(let x=10;x+16<w-6;x+=24){
    if(x+18>x0-8&&x<x0+sw+6)continue;
    if(G.some(([a,gw])=>x+18>a-5&&x<a+gw+5))continue;
    q(x-1,6,18,13,'#e8e4d8');q(x,7,16,11,night&&hsh(x,7,115)<.4?'#ffd890':'#8ab4cc');q(x+7,7,2,11,'#e8e4d8');q(x,12,16,1,'#e8e4d8');q(x+1,8,3,1,'rgba(255,255,255,.55)');
  }
  q(0,0,w,1,'rgba(0,0,0,.35)');q(0,0,1,up,'rgba(255,255,255,.2)');q(w-1,0,1,up,'rgba(0,0,0,.3)');
  return cv;
}
/* no telhado: sirene num poste e as maquinas de ar (mesma transparencia do telhado) */
function fireRoofTop(b){
  if(b.type!=='firehouse')return;
  const a=ctx.globalAlpha;ctx.globalAlpha=b.roofA;
  const fh=bldFH(b),top=b.y-(fh-13),bot=b.y+b.h-fh,left=garLeft(b.x,b.y),sx=Math.round(left?b.x+b.w-34:b.x+34),sy=Math.round((top+bot)/2);
  R(sx-4,sy+2,14,6,'rgba(0,0,0,.25)');R(sx-1,sy-18,3,22,'#8a949e');R(sx-9,sy-26,19,9,'#c4261c');R(sx-9,sy-26,19,2,'#e8564a');R(sx-12,sy-24,4,5,'#2a2e34');R(sx+9,sy-24,4,5,'#2a2e34');
  const ax=Math.round(left?b.x+20:b.x+b.w-50);
  for(const y of [top+18,bot-34]){R(ax+3,y+4,30,18,'rgba(0,0,0,.25)');R(ax,y,30,12,'#c8d0d6');R(ax,y,30,1,'#eef2f5');R(ax,y+12,30,6,'#7a848e');
    for(const i of [3,17]){R(ax+i,y+2,10,8,'#5a646e');R(ax+i+2,y+4,6,4,'#2a3038');}}
  ctx.globalAlpha=a;
}

Object.assign(window,{firePlan,fireBlock,fireTheme,fireDoorX,fireFacade,fireUpper,fireRoofTop,fireDeco,FIRE_N});
})();
