/* ============ DEFESA DA BASE: ARMADILHA DE ESPINHOS E TORRE DE DEFESA ============
   Duas ferramentas de construcao no mesmo padrao do bau (js/22): fabricar da a FERRAMENTA (armadilha 3 madeiras, torre 6 madeiras e 3 pedras) e
   cada peca posicionada custa material: armadilha 2 madeiras, torre 8 madeiras e 4 pedras. A previa fica na casa da grade a frente do jogador.
   ARMADILHA (16 x 16 px, nao e solida): fere so ZUMBIS que pisam (2 de dano a cada 0,8 s por zumbi) e os atordoa um instante, o que os atrasa.
   Cada golpe gasta 1 de 12 pontos de vida da armadilha. A ferramenta Reforco (js/19) conserta a armadilha com 1 madeira. Bater nela a desmonta (devolve 1 madeira).
   TORRE (2 x 2 casas, solida): chegue perto e use SUBIR. La em cima o jogador fica parado, os zumbis nao o alcancam (nao tem como bater nem cuspir ate la)
   e a camera se afasta; da para atirar (so arma de fogo e arco), nao da para golpear. DESCER leva ao pe da torre. Os zumbis se juntam em volta dela e,
   NA LUA DE SANGUE, derrubam a torre (26 golpes de vida): quem estiver la em cima desce no chao sem se machucar. Bater nela desmonta (devolve 4 madeiras).
   Estado: defs = [{k:'trap'|'tower', x, y, hp}]. Save: defPack/defLoad (campo df). Multiplayer: eventos defAdd, defDel e defHp; quem entra depois recebe no snapshot.
   Quem esta no alto: P.dt = 1 e P._dtw = a torre (nada disso vai para o save); os outros jogadores recebem dt:[x,y] no pacote do jogador.
   Modulo no padrao dos 19..24: IIFE + window.*  */
(function(){
const CELL=16,TRAP_HP=12,TOWER_HP=26,TRAP_DMG=2,TRAP_TICK=.8,LIFT=36,MAXN=120;
const COST={trap:{wood:2},tower:{wood:8,stone:4}},REFUND={trap:{wood:1},tower:{wood:4}},NAME={trap:'Armadilha',tower:'Torre de defesa'};
let defs=[];
const maxHp=d=>d.k==='tower'?TOWER_HP:TRAP_HP;
const R2=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
const toolKind=()=>P&&P.tool==='trap'?'trap':P&&P.tool==='dtower'?'tower':null;
const findAt=(k,x,y)=>defs.find(d=>d.k===k&&Math.abs(d.x-x)<2&&Math.abs(d.y-y)<2)||null;
/* retangulo (no chao) que a peca ocupa: serve para colisao, desmontar e posicionar */
function rectOf(d){return d.k==='tower'?{x:d.x-14,y:d.y-20,w:28,h:22}:{x:d.x-7,y:d.y-6,w:14,h:8};}

/* ---------- espaco e montagem ---------- */
function spotOk(k,x,y){
  if(x<48||y<48||x>WW-48||y>WH-48)return false;
  const pts=k==='tower'?[[x-12,y-3],[x,y-3],[x+12,y-3],[x-12,y-17],[x,y-17],[x+12,y-17]]:[[x-5,y-2],[x+5,y-2],[x,y-5]];
  for(const q of pts){
    if(solidPoint(q[0],q[1],4))return false;
    if(pointInLake(q[0],q[1]))return false;
    if(bldNear(q[0],q[1],4))return false;
  }
  if(selectedMap==='city'&&onCityRoad(x,y,8))return false;
  if(window.playerWallBlocks&&playerWallBlocks(P.x,P.y,x,y))return false;
  const r=rectOf({k,x,y});
  for(const d of defs){const o=rectOf(d);if(r.x<o.x+o.w+1&&r.x+r.w+1>o.x&&r.y<o.y+o.h+1&&r.y+r.h+1>o.y)return false;}
  if(campfires.some(c=>Math.hypot(c.x-x,c.y-y)<(k==='tower'?34:20)))return false;
  if(tents.some(t=>Math.hypot(t.x-x,t.y-y)<(k==='tower'?44:30)))return false;
  if(window.stashList&&stashList().some(s=>Math.hypot(s.x-x,s.y-y)<(k==='tower'?30:16)))return false;
  if(window.wellList&&wellList().some(w=>Math.hypot(w.x-x,w.y-y)<(k==='tower'?40:24)))return false;
  if(window.logList&&logList().some(l=>Math.hypot(l.x-x,l.y-y)<(k==='tower'?36:20)))return false;
  if(k==='tower'&&Math.hypot(P.x-x,P.y-y)<14)return false;   // nao monta em cima de si mesmo
  return true;
}
function intent(){
  const k=toolKind(),ang=P.face||0,fx=Math.cos(ang),fy=Math.sin(ang);
  let x,y;
  if(k==='tower'){x=Math.round((P.x+fx*38)/CELL)*CELL;y=Math.round((P.y+fy*38)/CELL)*CELL+8;}
  else{x=Math.floor((P.x+fx*26)/CELL)*CELL+CELL/2;y=Math.floor((P.y+fy*26)/CELL)*CELL+13;}
  let bad=null;const c=COST[k];
  if(P.inside||bldAt(P.x,P.y))bad='Monte ao ar livre';
  else if(P.dt)bad='Desça da torre para construir';
  else if(Object.keys(c).some(i=>countInv(i)<c[i]))bad='Precisa de '+Object.keys(c).map(i=>c[i]+' '+ITEMS[i].n.toLowerCase()).join(' e ');
  else if(defs.length>=MAXN)bad='Construções demais';
  else if(!spotOk(k,x,y))bad='Sem espaço aqui';
  return {k,x,y,bad};
}
function defBuild(quiet){
  if(!P||P.dead||P.inVehicle||P.sleeping||P.sitting||!toolKind())return;
  if(quiet)return;   // segurar o botao nao repete: uma peca por toque
  const it=intent();
  if(it.bad){toast(it.bad);beep(130,.08,'square',.04);return;}
  for(const i in COST[it.k])removeInv(i,COST[it.k][i]);
  add(it.k,it.x,it.y,maxHp({k:it.k}),true);
  if(it.k==='tower')pushOut(P,P.r);
  toast(it.k==='tower'?'Torre pronta! Chegue perto e use SUBIR':'Armadilha armada');buildSound();
  for(let i=0;i<8;i++)parts.push({x:it.x+rnd(-8,8),y:it.y-4,vx:rnd(-18,18),vy:rnd(-26,-6),t:.4,c:'#c8924e'});
}
function add(k,x,y,hp,send){
  if(defs.length>=MAXN+20)return null;
  const d={k,x:Math.round(x),y:Math.round(y),hp};defs.push(d);
  if(k==='tower')rebuildSolidGrid();
  if(send&&MP.active)sendEvt('defAdd',{k,x:d.x,y:d.y});
  return d;
}
function remove(d,send,quiet){
  const i=defs.indexOf(d);if(i<0)return;
  defs.splice(i,1);
  if(d.k==='tower'){rebuildSolidGrid();dropFromTower(d);}
  if(send&&MP.active)sendEvt('defDel',{k:d.k,x:d.x,y:d.y});
  if(!quiet){const r=rectOf(d),cx=r.x+r.w/2,cy=r.y+r.h/2;for(let i=0;i<10;i++)parts.push({x:cx+rnd(-r.w/2,r.w/2),y:cy-3,vx:rnd(-50,50),vy:rnd(-60,-10),t:.55,c:i%2?'#9a6a3a':'#5a3c20'});beep(60,.3,'sine',.1,-12,'amb');}
}
/* quem estava no alto de uma torre que caiu ou foi desmontada desce ao chao sem se machucar */
function dropFromTower(d){
  if(P&&P.dt&&P._dtw===d){P.dt=0;P._dtw=null;P.x=d.x;P.y=d.y+14;pushOut(P,P.r);toast('A torre caiu! Você desceu ao chão');}
}

/* ---------- jogador no alto ---------- */
function defNear(){   // torre mais perto (da borda do jogador ate a base dela)
  if(!P||P.dt)return null;
  let b=null,bd=34;
  for(const d of defs){
    if(d.k!=='tower')continue;
    const r=rectOf(d),px=clamp(P.x,r.x,r.x+r.w),py=clamp(P.y,r.y,r.y+r.h),dd=Math.max(0,Math.hypot(P.x-px,P.y-py)-P.r);
    if(dd<bd){bd=dd;b={t:d,d:dd};}
  }
  return b;
}
function defUp(t){
  if(!t||!P||P.dead||P.inVehicle||P.sleeping||P.sitting||P.dt)return;
  if(t.hp<=0)return;
  for(const id in remotePlayers){const rp=remotePlayers[id];if(rp&&rp.dt&&rp.dt[0]===t.x&&rp.dt[1]===t.y&&rp.alive!==false){toast('Alguém já está lá em cima');beep(130,.08,'square',.04);return;}}
  if(P.hold)putAwayHold(true);
  P.tool=null;P.dt=1;P._dtw=t;P.x=t.x;P.y=t.y-6;P.moving=false;
  toast('No alto da torre: os zumbis não alcançam você');beep(300,.07,'triangle',.05,100);
}
function defDown(){
  if(!P||!P.dt)return;
  const t=P._dtw;P.dt=0;P._dtw=null;
  if(t){P.x=t.x;P.y=t.y+16;pushOut(P,P.r);}
  beep(260,.07,'triangle',.05,-60);
}
function defPush(e,r){return e===P&&!!P.dt;}   // no alto: a colisao do chao nao vale (js/05 pushOut)
{const ta=window.towerAim;window.towerAim=function(e){return e&&e.dt&&!Array.isArray(e.dt)?{x:e.x,y:e.y}:Array.isArray(e&&e.dt)?{x:e.dt[0],y:e.dt[1]-6}:(ta?ta(e):e);};}   // o zumbi vai ao pe da torre

/* ---------- a cada quadro ---------- */
function defTick(dt){
  if(P&&P.dt&&(P.dead||P.inVehicle||!defs.includes(P._dtw))){P.dt=0;P._dtw=null;}
  if(P&&P.dt&&P._dtw){P.x=P._dtw.x;P.y=P._dtw.y-6;}
  if(!defs.length)return;
  if(MP.active&&!MP.isHost)return;   // so o anfitriao (ou o solo) fere zumbi e gasta armadilha; os outros recebem pela rede
  for(let i=defs.length-1;i>=0;i--){
    const d=defs[i];if(d.k!=='trap')continue;
    let hurt=false;
    for(const z of zombies){
      if(z.dead||Math.abs(z.x-d.x)>12||Math.abs(z.y-(d.y-3))>10)continue;
      if(Math.hypot(z.x-d.x,z.y-(d.y-3))>(z.r||6)+5)continue;
      if(T-(z._trT||-9)<TRAP_TICK)continue;
      z._trT=T;z.stun=Math.max(z.stun||0,.35);
      damageZ(z,TRAP_DMG,0,0,false,null,{ca:'trap',a:Math.atan2(z.y-d.y,z.x-d.x)});
      d.hp-=1;hurt=true;
      for(let k=0;k<3;k++)parts.push({x:z.x+rnd(-3,3),y:z.y-2,vx:rnd(-18,18),vy:rnd(-30,-8),t:.3,c:'#8a1a1a'});
      if(d.hp<=0)break;
    }
    if(hurt){
      if(d.hp<=0){remove(d,true);continue;}
      if(MP.active&&(!d._sh||T-d._sh>.6)){d._sh=T;sendEvt('defHp',{k:d.k,x:d.x,y:d.y,hp:d.hp});}
    }
  }
}
/* lua de sangue (js/65 chama pelo fenceZombieHit de js/19): o zumbi encostado na torre a derruba */
function defZombieHit(z,dt,rate,ang){
  if(!defs.length||!(dt>0))return false;
  const hx=Math.cos(Number.isFinite(ang)?ang:(z.face||0)),hy=Math.sin(Number.isFinite(ang)?ang:(z.face||0));
  let best=null,bd=1e9;
  for(const d of defs){
    if(d.k!=='tower')continue;
    const r=rectOf(d),px=clamp(z.x,r.x,r.x+r.w),py=clamp(z.y,r.y,r.y+r.h),dx=px-z.x,dy=py-z.y,dd=Math.hypot(dx,dy);
    if(dd>(z.r||6)+4)continue;
    if(dd>.01&&(dx*hx+dy*hy)/dd<.25)continue;
    if(dd<bd){bd=dd;best=d;}
  }
  if(!best)return false;
  const d=best;d.hp-=rate*dt;d._hit=T;
  z._bang=(z._bang||0)-dt;
  if(z._bang<=0){z._bang=.55+Math.random()*.25;z.lunge=.12;const r=rectOf(d);for(let i=0;i<3;i++)parts.push({x:r.x+r.w/2+rnd(-8,8),y:r.y+4,vx:rnd(-24,24),vy:rnd(-34,-6),t:.35,c:'#9a6a3a'});}
  if(d.hp>0){if(MP.active&&(!d._sh||T-d._sh>.6)){d._sh=T;sendEvt('defHp',{k:d.k,x:d.x,y:d.y,hp:d.hp});}return true;}
  remove(d,true);
  return true;
}
/* desmontar com golpe (structTarget/structHit em js/19) */
function defTargets(){return defs;}
function defHit(st,w){
  const d=st.o;
  d.hp-=Math.max(.5,(w&&w.chopRate)||.5);
  P.cd=w.cd;P.swing=.18;shake=2;chopWood();
  for(let i=0;i<3;i++)parts.push({x:st.x,y:st.y-4,vx:rnd(-30,30),vy:rnd(-40,-5),t:.35,c:'#9a6a3a'});
  makeNoise(P.x,P.y,50);d._hit=T;
  if(d.hp>0){if(MP.active)sendEvt('defHp',{k:d.k,x:d.x,y:d.y,hp:d.hp});return;}
  const rf=REFUND[d.k];let txt='';
  for(const i in rf){for(let n=0;n<rf[i];n++)if(!addItem(i))items.push({t:i,x:st.x+rnd(-5,5),y:st.y+rnd(-3,3)});txt+=' +'+rf[i]+' '+ITEMS[i].n;}
  remove(d,true,true);
  toast(NAME[d.k]+' desmontada!'+txt);beep(240,.14,'triangle',.08,-60);
}
/* reparo com a ferramenta Reforco (js/19): 1 madeira restaura a armadilha ou a torre */
function defRepairAt(){
  if(!P)return null;
  const ang=P.face||0,fx=Math.cos(ang)*14+P.x,fy=Math.sin(ang)*14+P.y;
  let b=null,bd=26;
  for(const d of defs){
    const r=rectOf(d),px=clamp(fx,r.x,r.x+r.w),py=clamp(fy,r.y,r.y+r.h),dd=Math.hypot(fx-px,fy-py);
    if(dd<bd){bd=dd;b=d;}
  }
  return b;
}
function defRepair(d){
  if(!d||d.hp>=maxHp(d)-.01)return false;
  if(countInv('wood')<1){toast('Falta madeira para reparar');beep(130,.08,'square',.04);return true;}
  removeInv('wood',1);d.hp=maxHp(d);
  if(MP.active)sendEvt('defHp',{k:d.k,x:d.x,y:d.y,hp:d.hp,fix:1});
  beep(300,.07,'triangle',.05,80);toast(NAME[d.k]+' reparada');return true;
}

/* ---------- desenho em 3/4 ---------- */
function drawTrap(d){
  const x=d.x,y=d.y,fr=clamp(d.hp/TRAP_HP,0,1),n=Math.max(1,Math.ceil(5*fr));
  R2(x-7,y-7,14,4,'#7a5230');R2(x-7,y-7,14,1,'#9a6c40');R2(x-3,y-6,1,3,'#6a4426');R2(x+2,y-6,1,3,'#6a4426');   // tabua vista de cima (3/4): topo claro com juntas
  R2(x-7,y-3,14,3,'#4a3018');R2(x-7,y-3,14,1,'#5c3c20');R2(x-7,y,14,1,'rgba(0,0,0,.3)');                       // frente escura
  const hs=[5,7,6,8,5],xs=[-5,-2,0,3,6],ys=[0,-1,1,-1,0];
  for(let i=0;i<n;i++){
    const hh=hs[i]-(fr<.4?2:0),sx=x+xs[i],sy=y-4+ys[i];
    R2(sx-1,sy-hh,2,hh,'#a8784a');R2(sx,sy-hh,1,hh,'#7a5230');R2(sx-1,sy-1,2,1,'#3a2410');                    // haste cravada no topo da tabua
    R2(sx-1,sy-hh-2,2,2,'#e8d4a8');R2(sx,sy-hh-3,1,1,'#f4ecd0');                                                // ponta afiada
  }
  if(fr<1)R2(x-7,y-1,Math.round(14*fr),1,'#e8c040');                                                           // desgaste na frente
}
const SHADOW=(d)=>{if(typeof boxShadow==='function'){const r=rectOf(d);boxShadow(r.x,r.y+4,r.w,r.h-4,d.k==='tower'?46:6);}};
function towerLegs(d){
  const x=d.x,y=d.y,wd='#8a5e38',wl='#b2814c',wk='#4a3018';
  R2(x-12,y-31,3,15,wk);R2(x+9,y-31,3,15,wk);                                                          // pernas de tras (so o que aparece abaixo do deck)
  for(let i=0;i<14;i++){R2(x-10+i*1.5,y-30+i,2,1,wk);R2(x+10-i*1.5,y-30+i,2,1,wk);}                 // travessas em X, de frente
  R2(x-12,y-31,3,31,wd);R2(x-12,y-31,1,31,wl);R2(x+9,y-31,3,31,wd);R2(x+9,y-31,1,31,wl);R2(x-12,y-1,3,1,'rgba(0,0,0,.35)');R2(x+9,y-1,3,1,'rgba(0,0,0,.35)');   // pernas da frente
  R2(x-3,y-31,1,31,wk);R2(x+2,y-31,1,31,wk);for(let r=2;r<31;r+=5)R2(x-3,y-r,6,1,wl);                  // escada
}
function towerDeck(d){
  const x=d.x,y=d.y;
  R2(x-16,y-50,32,16,'#a8845a');R2(x-16,y-50,32,1,'#c8a478');
  for(let i=-12;i<=12;i+=6)R2(x+i,y-49,1,15,'rgba(0,0,0,.18)');
  R2(x-16,y-34,32,3,'#6a4e2c');R2(x-16,y-34,32,1,'#8a6a40');R2(x-16,y-31,32,1,'rgba(0,0,0,.3)');          // beiral da frente
  R2(x-15,y-58,2,9,'#6a4e2c');R2(x+13,y-58,2,9,'#6a4e2c');R2(x-15,y-59,30,2,'#8a6a40');R2(x-15,y-58,30,1,'#b2814c');   // grade de tras
  for(let i=-12;i<=12;i+=6)R2(x+i,y-57,1,7,'#6a4e2c');
}
function towerFront(d){
  const x=d.x,y=d.y;
  R2(x-16,y-47,3,13,'#6a4e2c');R2(x+13,y-47,3,13,'#6a4e2c');R2(x-16,y-48,3,2,'#b2814c');R2(x+13,y-48,3,2,'#b2814c');   // postes da frente
  R2(x-16,y-44,11,2,'#8a6a40');R2(x+5,y-44,11,2,'#8a6a40');                                              // grade da frente com a abertura da escada
  R2(x-13,y-44,1,10,'#6a4e2c');R2(x-9,y-44,1,10,'#6a4e2c');R2(x+8,y-44,1,10,'#6a4e2c');R2(x+12,y-44,1,10,'#6a4e2c');
  R2(x+14,y-72,1,25,'#444');R2(x+15,y-72,9+Math.round(Math.sin(T*3.5)),5,'#c83a2a');R2(x+15,y-72,9,1,'#e06a58');   // bandeira
}
function drawTower(d){
  const me=P&&P.dt&&P._dtw===d;
  towerLegs(d);towerDeck(d);
  const rps=[];for(const id in remotePlayers){const rp=remotePlayers[id];if(rp&&Array.isArray(rp.dt)&&rp.dt[0]===d.x&&rp.dt[1]===d.y&&rp.alive!==false)rps.push(rp);}
  if(me||rps.length){
    ctx.save();ctx.translate(0,-LIFT);
    if(me)drawTowerPerson({me:true});
    for(const rp of rps)drawTowerPerson({rp:{...rp,x:d.x+(rps.length>1&&rp!==rps[0]?6:0),y:d.y-6}});
    ctx.restore();
  }
  towerFront(d);
  if(d.hp<TOWER_HP&&window.dmgFx){const r=rectOf(d);const st=window.dmgStage?dmgStage(d.hp,TOWER_HP):0;if(st)dmgFx('wood',r.x,r.y-30,r.w,r.h+28,st,d.x,d.y);}
}
function drawDef(d){if(d.k==='tower'){SHADOW(d);drawTower(d);}else{drawTrap(d);}}
function defDepth(d){return d.k==='tower'?d.y:d.y-1;}
function drawDefGhost(){
  const k=toolKind();
  if(!P||P.dead||P.inVehicle||P.inside||P.sleeping||P.sitting||!k)return;
  const it=intent(),a=.55+.2*Math.sin(T*6),c=it.bad?'230,90,80':'110,220,110',d={k,x:it.x,y:it.y,hp:maxHp({k})};
  ctx.save();ctx.globalAlpha=.55;if(k==='tower')drawTower({...d});else drawTrap(d);ctx.restore();
  const r=rectOf(d);
  ctx.fillStyle='rgba('+c+','+(a*.28).toFixed(2)+')';ctx.fillRect(r.x,r.y,r.w,r.h);
  ctx.fillStyle='rgba('+c+','+a.toFixed(2)+')';ctx.fillRect(r.x,r.y,r.w,1);ctx.fillRect(r.x,r.y+r.h-1,r.w,1);ctx.fillRect(r.x,r.y,1,r.h);ctx.fillRect(r.x+r.w-1,r.y,1,r.h);
  if(it.bad)ctx.fillRect(it.x-1,r.y+r.h/2-1,2,2);
}

/* ---------- colisao, mapa ---------- */
function defSolid(put){for(const d of defs){if(d.k!=='tower')continue;for(const px of [-11,0,11])for(const py of [-4,-16])put(d.x+px,d.y+py,'decor',d);}}

/* ---------- save e rede ---------- */
const KI={trap:0,tower:1};
function defPack(){return defs.map(d=>[KI[d.k],d.x,d.y,Math.round(d.hp*10)/10]);}
function defLoad(a){
  defs=[];
  if(Array.isArray(a))for(const r of a){
    if(!Array.isArray(r)||!Number.isFinite(r[1])||!Number.isFinite(r[2])||defs.length>=MAXN+20)continue;
    const k=r[0]===1?'tower':'trap';
    defs.push({k,x:Math.round(r[1]),y:Math.round(r[2]),hp:Number.isFinite(r[3])?clamp(r[3],.1,maxHp({k})):maxHp({k})});
  }
  rebuildSolidGrid();
}
function defReset(){defs=[];}
function defRemote(kind,d){
  if(!d||!Number.isFinite(d.x)||!Number.isFinite(d.y)||(d.k!=='trap'&&d.k!=='tower'))return;
  const x=Math.round(d.x),y=Math.round(d.y),e=findAt(d.k,x,y);
  if(kind==='defAdd'){if(!e&&defs.length<MAXN+20){defs.push({k:d.k,x,y,hp:maxHp(d)});if(d.k==='tower')rebuildSolidGrid();}}
  else if(kind==='defDel'){if(e){const i=defs.indexOf(e);defs.splice(i,1);if(e.k==='tower'){rebuildSolidGrid();dropFromTower(e);}else for(let k=0;k<6;k++)parts.push({x:e.x+rnd(-5,5),y:e.y-3,vx:rnd(-30,30),vy:rnd(-40,-8),t:.4,c:'#9a6a3a'});}}
  else if(kind==='defHp'){if(e&&Number.isFinite(d.hp)){if(d.fix||d.hp<e.hp)e.hp=clamp(d.hp,0,maxHp(e));e._hit=T;}}
}
function defSnapshot(a,mode){   // mode 2: tambem tira os que o anfitriao nao tem
  if(!Array.isArray(a))return;
  const have=new Set();let ch=false;
  for(const r of a){
    if(!Array.isArray(r)||!Number.isFinite(r[1])||!Number.isFinite(r[2]))continue;
    const k=r[0]===1?'tower':'trap',x=Math.round(r[1]),y=Math.round(r[2]);have.add(k+x+','+y);
    const e=findAt(k,x,y);
    if(!e){if(defs.length<MAXN+20){defs.push({k,x,y,hp:Number.isFinite(r[3])?clamp(r[3],.1,maxHp({k})):maxHp({k})});if(k==='tower')ch=true;}}
    else if(Number.isFinite(r[3])&&(mode>=1||r[3]<e.hp))e.hp=clamp(r[3],.1,maxHp(e));
  }
  if(mode===2)for(const d of defs.slice())if(!have.has(d.k+d.x+','+d.y)){defs.splice(defs.indexOf(d),1);if(d.k==='tower'){ch=true;dropFromTower(d);}}
  if(ch)rebuildSolidGrid();
}

window.defBuild=defBuild;window.drawDefGhost=drawDefGhost;window.drawDef=drawDef;window.defDepth=defDepth;window.defSolid=defSolid;window.defList=()=>defs;
window.defPack=defPack;window.defLoad=defLoad;window.defReset=defReset;window.defRemote=defRemote;window.defSnapshot=defSnapshot;window.defTick=defTick;
window.defNear=defNear;window.defUp=defUp;window.defDown=defDown;window.defPush=defPush;window.defZombieHit=defZombieHit;window.defHit=defHit;window.defRect=rectOf;
window.defRepairAt=defRepairAt;window.defRepair=defRepair;window.DEF_LIFT=LIFT;window.DEF_TRAP_HP=TRAP_HP;window.DEF_TOWER_HP=TOWER_HP;
})();
