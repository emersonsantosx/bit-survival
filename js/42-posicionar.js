/* ============ ESCOLHER O LUGAR DA CONSTRUCAO (fogueira, poco, barraca e estufa) ============
   CRIAR na tela de crafting nao monta nada: o kit vai para a mao do personagem e aparece uma previa no chao.
   - A previa fica na frente do jogador (ande e vire). Tocar ou arrastar no chao (no computador, o mouse) leva a previa ao ponto exato, ate o alcance;
     se o jogador se afastar demais desse ponto, ela volta para a frente dele.
   - Botao de atacar vira COLOCAR (verde); botao de pegar vira CANCELAR.
   - Fazer qualquer outra coisa (abrir tela ou mapa, trocar de arma, lanterna, chat, veiculo...) ou levar um ataque cancela. Para tentar de novo: crafting.
   - Os materiais so saem do inventario quando a construcao e colocada: cancelar nao custa nada.
   Nada disso vai para o save; os aliados veem o kit na mao (campo kt do pacote do jogador). Modulo no padrao dos 18..24: IIFE + window.*  */
(function(){
const TILE=16,TAP_MS=350,TAP_PX=14;
/* w,h = area ocupada; dx,dy = canto de cima-esquerda dessa area em relacao ao ponto da construcao; reach = distancia maxima ate o centro dela */
const KINDS={
  campfire:{icon:'fire',      name:'Fogueira',w:18,h:12,dx:-9, dy:-6, reach:70},
  well:    {icon:'well',      name:'Poço',    w:22,h:16,dx:-11,dy:-10,reach:80},
  tent:    {icon:'tent',      name:'Barraca', w:44,h:24,dx:-22,dy:-24,reach:92},
  greenhouse:{icon:'greenhouse',name:'Estufa',w:48,h:48,dx:0,  dy:0,  reach:100,grid:true}
};
const WHERE={campfire:'a fogueira',well:'o poço',tent:'a barraca',greenhouse:'a estufa'};
let cur=null;   // {out, recipe, P (dono: partida nova ou carregada descarta sozinha), pin: ponto escolhido no chao ou null}
let touch=null; // toque em andamento no chao

const active=()=>!!cur&&cur.P===P;
const kitIcon=()=>active()?KINDS[cur.out].icon:'';
const clampTo=(x,y,r)=>{const dx=x-P.x,dy=y-P.y,d=Math.hypot(dx,dy);return d>r?{x:P.x+dx/d*r,y:P.y+dy/d*r}:{x,y};};
const rectAt=(k,x,y)=>({x0:x+k.dx,y0:y+k.dy,x1:x+k.dx+k.w,y1:y+k.dy+k.h});
const hit=(a,x0,y0,x1,y1)=>a.x0<x1&&a.x1>x0&&a.y0<y1&&a.y1>y0;
const circle=(a,x,y,r)=>Math.hypot(Math.max(a.x0-x,0,x-a.x1),Math.max(a.y0-y,0,y-a.y1))<r;

/* por que nao da para montar em (x,y); null = da. (x,y) e o ponto da construcao (na estufa, o canto de cima-esquerda) */
function whyNot(out,x,y){
  const k=KINDS[out],a=rectAt(k,x,y),cx=(a.x0+a.x1)/2,cy=(a.y0+a.y1)/2;
  if(P.inside||bldAt(P.x,P.y))return 'Monte '+WHERE[out]+' ao ar livre';
  if(a.x0<30||a.y0<30||a.x1>WW-30||a.y1>WH-30)return 'Fora da área do mapa';
  const nx=Math.ceil(k.w/8),ny=Math.ceil(k.h/8);
  for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){
    const px=a.x0+k.w*i/nx,py=a.y0+k.h*j/ny;
    if(bldAt(px,py)||(k.grid&&bldNear(px,py,6)))return 'Em cima de uma construção';
    if(pointInLake(px,py))return 'Não dá para montar na água';
    if(solidPoint(px,py,5))return 'Tem um obstáculo aqui';
    if(out!=='campfire'&&selectedMap==='city'&&onCityRoad(px,py,2))return 'Não dá para montar na rua';
  }
  /* outras construcoes: as areas nao podem se sobrepor */
  const near=(list,kk)=>list.some(o=>{const b=rectAt(kk,o.x,o.y);return hit(a,b.x0,b.y0,b.x1,b.y1);});
  if(near(campfires,KINDS.campfire)||near(tents,KINDS.tent)||(window.wellList&&near(wellList(),KINDS.well))||(window.ghList&&near(ghList(),KINDS.greenhouse)))return 'Já tem uma construção aqui';
  if(window.stashList&&stashList().some(s=>circle(a,s.x,s.y,9)))return 'Tem um baú aqui';
  if(window.logList&&logList().some(l=>{const b=logRectOf(l);return hit(a,b.x0,b.y0,b.x1,b.y1);}))return 'Tem um tronco aqui';
  if(window.plotList&&plotList().some(p=>hit(a,p.cx*TILE,p.cy*TILE,p.cx*TILE+TILE,p.cy*TILE+TILE)))return 'Tem um canteiro aqui';
  if(window.playerWallBlocks){   // cerca ou parede atravessando a area
    if(playerWallBlocks(a.x0,cy,a.x1,cy)||playerWallBlocks(cx,a.y0,cx,a.y1)||playerWallBlocks(a.x0,a.y0,a.x1,a.y1)||playerWallBlocks(a.x0,a.y1,a.x1,a.y0))return 'Tem uma cerca ou parede aqui';
  }
  if(wallBlocks(P.x,P.y,cx,cy))return 'Tem uma parede no caminho';
  /* ninguem embaixo (a estufa e um canteiro coberto: da para ficar dentro) */
  if(!k.grid){
    if(circle(a,P.x,P.y,P.r||5))return 'Afaste-se um pouco';
    for(const id in remotePlayers){const r=remotePlayers[id];if(r&&r.alive!==false&&!r.inVehicle&&circle(a,r.x,r.y,5))return 'Tem um aliado no lugar';}
    if(zombies.some(z=>!z.dead&&circle(a,z.x,z.y,z.r||5))||animals.some(n=>!n.dead&&circle(a,n.x,n.y,n.r||5)))return 'Tem alguém no lugar';
  }
  return null;
}

/* onde a previa esta agora */
function intent(){
  if(!active())return null;
  const out=cur.out,k=KINDS[out];
  let c=null;
  if(window.kbmMouseWorld){const m=kbmMouseWorld();if(m)c=clampTo(m.x,m.y,k.reach);}
  if(!c&&cur.pin){
    if(Math.hypot(cur.pin.x-P.x,cur.pin.y-P.y)>k.reach+8)cur.pin=null;   // afastou-se: a previa volta para a frente
    else c=cur.pin;
  }
  if(!c){const f=P.face||0,fx=Math.cos(f),fy=Math.sin(f);c={x:P.x+fx*(k.w/2+14),y:P.y+fy*(k.h/2+14)};}
  let x=c.x-k.dx-k.w/2,y=c.y-k.dy-k.h/2;
  if(k.grid){x=Math.round(x/TILE)*TILE;y=Math.round(y/TILE)*TILE;}else{x=Math.round(x);y=Math.round(y);}
  return {out,x,y,rect:rectAt(k,x,y),bad:whyNot(out,x,y)};
}

function say_(msg,f){toast(msg);if(f)beep(f,.08,'square',.04);}
function refreshHud(){try{updateHud(true);}catch(e){}}

/* chamado pelo CRIAR (js/12): confere o que nao depende do lugar e poe o kit na mao */
function start(r){
  const out=r.out;
  if(!KINDS[out])return false;
  let why=null;
  if(!canCraft(r))why='Recursos insuficientes';
  else if(P.dead||P.sleeping)why='Agora não dá para montar';
  else if(P.inVehicle)why='Saia do veículo para montar';
  else if(P.tw)why='Desça do posto de vigia para montar';
  else if(out==='greenhouse'&&!GREENHOUSE_OK())why='A estufa só é necessária no mapa de neve';
  else if(P.inside||bldAt(P.x,P.y))why='Monte '+WHERE[out]+' ao ar livre';
  if(why){say_(why,120);return false;}
  closeCraft();
  if(P.sitting)logStand(true);
  if(P.fish)cancelFishing();
  if(P.hold)putAwayHold(true);
  closeTool();closeWeaponWheel();
  atkHeld=false;
  cur={out,recipe:r,P,pin:null};touch=null;
  say_(KINDS[out].name+' na mão: ande ou toque no chão. Verde pode colocar',420);
  refreshHud();
  return true;
}
function cancel(quiet){
  if(!cur)return false;
  const mine=active();cur=null;touch=null;
  if(mine){if(!quiet)say_('Construção cancelada',200);refreshHud();}
  return mine;
}

function build(out,x,y){
  const sync=()=>{if(MP.isHost&&MP.conn&&MP.conn.open){try{MP.conn.send(packSnapshot());}catch(e){}}};
  const dust=(n,cx,cy,rx,col)=>{for(let i=0;i<n;i++)parts.push({x:cx+rnd(-rx,rx),y:cy,vx:rnd(-20,20),vy:rnd(-30,-8),t:.5,c:col});};
  if(out==='greenhouse'){ghBuild({x,y});toast('Estufa montada! Use a enxada dentro dela para arar');buildSound();}
  else if(out==='well')wellBuild({x,y});
  else if(out==='tent'){
    tents.push({x,y});rebuildSolidGrid();pushOut(P,P.r);
    if(MP.active){sendEvt('tentAdded',{x,y});sync();}
    toast('Barraca montada! Chegue perto e use DORMIR à noite');buildSound();dust(10,x,y,14,'#b8b090');
  }else{
    campfires.push({x,y,t:0,flicker:0});
    if(MP.active){sendEvt('campfireAdded',{x,y});sync();}
    pushOut(P,P.r);buildSound();boom(.3,.15,400);
    for(let i=0;i<15;i++)parts.push({x,y:y-4,vx:rnd(-30,30),vy:rnd(-70,-20),t:rnd(.5,1),c:'#ffb040'});
  }
}
/* botao COLOCAR (o de atacar) */
function confirm(){
  if(!active()||state!=='play')return false;
  atkHeld=false;
  const it=intent();
  if(!canCraft(cur.recipe)){cancel(true);say_('Recursos insuficientes',120);return false;}
  if(it.bad){say_(it.bad,130);return false;}   // continua com o kit na mao
  const r=cur.recipe;cur=null;touch=null;
  {const nd=window.PROG?PROG.custo(r):r.need;for(const k in nd)removeInv(k,nd[k]);}   // Oficio: as vezes 1 material a menos
  P.face=Math.atan2((it.rect.y0+it.rect.y1)/2-P.y,(it.rect.x0+it.rect.x1)/2-P.x);
  P.cd=.4;P.swing=0;
  build(it.out,it.x,it.y);
  track('craft');if(it.out==='campfire')track('campfire');
  refreshHud();
  return true;
}
/* a cada quadro (js/11): o jogador passou a fazer outra coisa? */
function tick(){
  if(!cur)return;
  if(!active()){cur=null;touch=null;return;}
  if(state!=='play'||P.dead||P.inVehicle||P.sleeping||P.sitting||P.tw||P.tool||P.hold||P.fish||chatOpen||weaponWheelOpen||bigOpen)cancel();
}
/* levou um ataque de zumbi ou bicho: solta o kit (assim o golpe de defesa nao vira construcao sem querer) */
function hurtCancel(){if(active()){cancel(true);say_('Atacado! Construção cancelada',160);}}

/* ---------- toque no chao: leva a previa ao ponto ---------- */
function worldOf(e){const p=toCanvasXY(e);return {x:camX+p.x/Z,y:camY+p.y/Z};}
function pinAt(e){const w=worldOf(e);cur.pin=clampTo(w.x,w.y,KINDS[cur.out].reach);}
cv.addEventListener('pointerdown',e=>{
  if(!active()||state!=='play'||e.pointerType==='mouse'&&document.body.classList.contains('kbm'))return;
  const left=e.clientX<(dispW||W)*.58;   // lado do analogico: so um toque rapido escolhe o lugar (arrastar e andar)
  touch={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),drag:!left};
  if(!left)pinAt(e);
},true);
cv.addEventListener('pointermove',e=>{if(active()&&touch&&touch.id===e.pointerId&&touch.drag)pinAt(e);},true);
cv.addEventListener('pointerup',e=>{
  if(!touch||touch.id!==e.pointerId)return;
  const t=touch;touch=null;
  if(active()&&state==='play'&&!t.drag&&performance.now()-t.t<TAP_MS&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<TAP_PX)pinAt(e);
},true);
cv.addEventListener('pointercancel',()=>{touch=null;},true);

/* ---------- previa: a propria construcao translucida, a area em verde ou vermelho e o alcance pontilhado ---------- */
function draw(){
  const it=intent();if(!it||P.dead||P.inside)return;
  const k=KINDS[it.out],a=it.rect,pulse=.55+.2*Math.sin(T*6),c=it.bad?'230,90,80':'110,220,110';
  ctx.save();
  for(let i=0;i<48;i++){const an=i/48*6.283,px=Math.round(P.x+Math.cos(an)*k.reach),py=Math.round(P.y+Math.sin(an)*k.reach);   // ponto escuro + claro: aparece na grama e na neve
    ctx.fillStyle='rgba(20,16,10,.5)';ctx.fillRect(px,py+1,2,1);ctx.fillStyle='rgba(255,236,190,.8)';ctx.fillRect(px,py,2,1);}
  ctx.fillStyle='rgba('+c+','+(pulse*.35).toFixed(2)+')';ctx.fillRect(a.x0,a.y0,k.w,k.h);
  ctx.globalAlpha=.65;
  if(it.out==='campfire')drawCampfire({x:it.x,y:it.y,t:0,flicker:T*9});
  else if(it.out==='well')drawWell({x:it.x,y:it.y,g:0});
  else if(it.out==='tent')drawTent({x:it.x,y:it.y});
  else{drawGreenhouseBack({x:it.x,y:it.y});drawGreenhouseFrame({x:it.x,y:it.y});}
  ctx.globalAlpha=1;
  ctx.fillStyle='rgba('+c+','+pulse.toFixed(2)+')';
  ctx.fillRect(a.x0,a.y0,k.w,1);ctx.fillRect(a.x0,a.y1-1,k.w,1);ctx.fillRect(a.x0,a.y0,1,k.h);ctx.fillRect(a.x1-1,a.y0,1,k.h);
  if(it.bad){   // o motivo aparece embaixo da previa
    const tx=Math.round((a.x0+a.x1)/2),ty=Math.round(a.y1)+9;
    ctx.font='bold 7px "Courier New",monospace';ctx.textAlign='center';
    ctx.fillStyle='#180c0c';for(const d of [[-1,0],[1,0],[0,-1],[0,1]])ctx.fillText(it.bad,tx+d[0],ty+d[1]);
    ctx.fillStyle='#ffb0a0';ctx.fillText(it.bad,tx,ty);
  }
  ctx.restore();
}

window.placeKinds=KINDS;window.placeActive=active;window.placeStart=start;window.placeCancel=cancel;window.placeConfirm=confirm;window.placeTick=tick;
window.placeHurt=hurtCancel;window.placeIntent=intent;window.placeDraw=draw;window.placeKit=kitIcon;window.placeWhy=whyNot;
window.placePin=(x,y)=>{if(active())cur.pin=clampTo(x,y,KINDS[cur.out].reach);};
})();
