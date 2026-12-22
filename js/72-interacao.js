/* ============ INTERACAO COM O AMBIENTE: USAR O COMPUTADOR E JOGAR NO FLIPERAMA ============
   Pontos (spots) nascem dos moveis do predio onde o jogador esta: computador (mesa com monitor e cadeira) e fliperama (2 lugares).
   O botao de interagir mostra USAR ou JOGAR. Sentado: P.sitting = {S, sx, sy, t, ...} (o mesmo estado do tronco, js/24): o personagem desliza ate o lugar,
   o folego volta mais rapido, o analogico, o botao ou levar dano levantam. Os outros jogadores veem pela posicao e pela pose (p.st).
   COMPUTADOR abre um campo minado; FLIPERAMA abre um menu com Snake, Pong (js/73) e Checkers (js/74). Gera barulho; zumbi perto ou dano fecham.
   Vencer rende um pouco de XP de exploracao, no maximo 3 vezes por dia.
   Computadores e fliperamas nao sao moveis novos no sorteio: algumas mesas e armarios ja existentes viram computador (mesa de escritorio, de sala) e fliperama
   (armario do refeitorio e da sala de funcionarios, so na cidade), escolhidos por um hash da posicao. Desenhos em js/51.
   Banco, sofa, TV e brinquedos das pracas NAO tem interacao (removidos na 1.46.1). Sentar em tronco continua no js/24. */
(function(){
const REACH=24,SIT_REGEN=40;
const hsh=(a,b,c)=>{let x=(Math.imul(a|0,73856093)^Math.imul(b|0,19349663)^Math.imul(c|0,83492791))>>>0;x=Math.imul(x^(x>>>13),1274126177)>>>0;return((x^(x>>>16))>>>0)/4294967296;};

/* ---------- computador e fliperama nascem de moveis que ja existem ---------- */
function install(b){
  if(!b||!b.furn)return;
  for(const f of b.furn){
    if(f.s==='b')continue;   // na parede sul um movel alto taparia o que esta atras (regra dos interiores), entao so mesa e armario das outras paredes
    const rk=f.room&&f.room.k,h=hsh(Math.round(b.x),Math.round(b.y),Math.round(f.x*3+f.y*7));
    if(f.k==='desk'&&h<.6)f.k='pcdesk';
    else if(f.k==='table'&&rk==='living'&&h<.16)f.k='pcdesk';
    else if(selectedMap==='city'&&f.k==='locker'&&(rk==='breakroom'||rk==='shopoffice'||rk==='office'||rk==='living')&&h<.5&&!items.some(it=>it.x>f.x-4&&it.x<f.x+f.w+4&&it.y>f.y-4&&it.y<f.y+f.h+4)){f.k='arcade';f.loot=false;}
  }
}

/* ---------- lugares ---------- */
const HP=Math.PI/2;
const LABEL={pc:'USAR',arc:'JOGAR'};   // so computador e fliperama
/* dentro: de onde o movel olha (a parede em que esta encostado fica atras) */
const AWAY={t:HP,b:-HP,l:0,r:Math.PI};
/* ponto na frente do movel, na fracao q da largura dele */
function frontAt(f,q,o){
  const s=f.s||'t';
  if(s==='t')return {x:f.x+f.w*q,y:f.y+f.h+o-4,face:-HP};
  if(s==='b')return {x:f.x+f.w*q,y:f.y-o+3,face:HP};
  if(s==='l')return {x:f.x+f.w+o-4,y:f.y+f.h*q,face:Math.PI};
  return {x:f.x-o+4,y:f.y+f.h*q,face:0};
}
/* onde vai a segunda cadeira do computador: do lado direito da mesa; se ali for parede ou outro movel, do outro lado */
function pairSeat(f,o){
  const b=blds.find(q=>q.furn&&q.furn.includes(f));
  if(!b)return .78;
  const a=frontAt(f,.27,o),livre=q=>{
    const c=frontAt(f,q,o);
    return c.x>b.x+8&&c.x<b.x+b.w-8&&c.y>b.y+8&&c.y<b.y+b.h-8&&!(window.wallBlocks&&wallBlocks(a.x,a.y,c.x,c.y))
      &&!b.furn.some(g=>g!==f&&c.x>g.x-2&&c.x<g.x+g.w+2&&c.y>g.y-2&&c.y<g.y+g.h+2);
  };
  return [.78,-.24,1.3].find(livre)??.78;
}
function seatsOfFurn(f){
  const s=f.s||'t',hz=s==='t'||s==='b',L=hz?f.w:f.h,D=hz?f.h:f.w,out=[];
  if(f.k==='pcdesk'||f.k==='arcade'){   // de pe/sentado na frente do movel, olhando para ele
    const o=f.k==='pcdesk'?14:20,fr=f.k!=='pcdesk'?[.3,.7]:(typeof MP!=='undefined'&&MP.active)?[.27,pairSeat(f,o)]:[.3];   // dois lugares lado a lado para as partidas em dupla (no computador, so no multiplayer)
    fr.forEach((q,i)=>{out.push({...frontAt(f,q,o),i});});
  }
  return out;
}
function taken(x,y){
  for(const id in remotePlayers){const rp=remotePlayers[id];if(rp&&rp.st&&rp.alive!==false&&Math.hypot(rp.x-x,rp.y-y)<6)return true;}
  return false;
}
const rectDist=(f,x,y)=>Math.hypot(Math.max(f.x-x,0,x-f.x-f.w),Math.max(f.y-y,0,y-f.y-f.h));
/* todos os lugares ao alcance do jogador, do mais perto ao mais longe */
function spotsNear(){
  const out=[];
  if(!P||P.dead||P.inVehicle||P.sleeping||P.sitting||P.dt||P.tw)return out;
  if(P.inside&&P.inside.furn){
    const b=P.inside;
    for(const f of b.furn){
      if(rectDist(f,P.x,P.y)>REACH+8)continue;
      const kind=f.k==='pcdesk'?'pc':f.k==='arcade'?'arc':null;
      if(!kind)continue;
      for(const s of seatsOfFurn(f)){
        const dist=Math.hypot(s.x-P.x,s.y-P.y);
        if(dist>REACH)continue;
        if(window.wallBlocks&&wallBlocks(P.x,P.y,s.x,s.y))continue;
        out.push({kind,mode:kind,x:s.x,y:s.y,face:s.face,ref:f,i:s.i,dist,key:f.k+Math.round(f.x)+','+Math.round(f.y)+'#'+s.i});
      }
    }
  }
  out.sort((a,c)=>a.dist-c.dist);
  return out;
}
/* o melhor ponto livre */
function pick(){
  const l=spotsNear();
  for(const sp of l){
    if(!taken(sp.x,sp.y))return sp;
  }
  return l[0]||null;
}
const label=sp=>sp&&LABEL[sp.kind]||'USAR';

/* ---------- sentar, brincar, usar ---------- */
let miniOpen=false,noiseT=0,xpDay=-1,xpN=0;
const EN=.4,LV=.3;   // segundos para sentar e para levantar (o personagem desliza ate o lugar, em vez de pular)
const ease=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
function useSpot(sp){
  if(!sp||!P||P.dead||P.inVehicle||P.sleeping||P.sitting)return;
  if(taken(sp.x,sp.y)){toast('Esse lugar está ocupado');beep(150,.08,'square',.04);return;}
  if(P.fish)cancelFishing();
  if(P.hold&&window.putAwayHold)putAwayHold(true);
  const from={x:P.x,y:P.y};
  P.sitting={S:sp,sortY:sp.so||0,sx:sp.x,sy:sp.y,t:0,from,a0:0,mode:sp.mode,kind:sp.kind,ph:0,opened:false,leaving:null};
  if(sp.mode==='carousel'){const c=sp.ref;P.sitting.a0=Math.atan2((sp.y-(c.y-7))/5,(sp.x-c.x)/9)+(T*.5+c.x);}
  P.face=sp.face;P.moving=false;P.sprint=false;atkHeld=false;sprintHeld=false;
  beep(280,.1,'sine',.03,-40);
}
function standOk(x,y){
  return !solidPoint(x,y,P.r||5)&&!pointInLake(x,y)&&!(window.wallBlocks&&P.sitting&&wallBlocks(P.sitting.sx,P.sitting.sy,x,y))
    &&(!P.inside||(x>P.inside.x+8&&x<P.inside.x+P.inside.w-8&&y>P.inside.y+8&&y<P.inside.y+P.inside.h-8));
}
function seatStand(quiet){
  const st=P&&P.sitting;if(!st||!st.S)return;
  if(st.leaving&&!quiet)return;
  closeMini(true);
  const sp=st.S,cx=Math.cos(sp.face),cy=Math.sin(sp.face);
  let spots=[];
  if(sp.mode==='slide'){const d=sp.ref;spots.push([d.x+24,d.y+4],[d.x+22,d.y+10],[d.x-8,d.y+4]);}
  spots.push([st.from.x,st.from.y],[sp.x+cx*14,sp.y+cy*14],[sp.x-cy*14,sp.y+cx*14],[sp.x+cy*14,sp.y-cx*14],[sp.x-cx*14,sp.y-cy*14],[sp.x+cx*22,sp.y+cy*22]);
  let q=null;
  for(const c of spots)if(standOk(c[0],c[1])){q=c;break;}
  if(!q)q=[P.x,P.y];
  P.moving=false;
  if(quiet){P.sitting=null;P.x=q[0];P.y=q[1];return;}   // dano: levanta na hora
  P.face=Math.atan2(q[1]-P.y,q[0]-P.x);
  st.leaving={t:0,fx:P.x,fy:P.y,tx:q[0],ty:q[1]};
  beep(380,.07,'sine',.03,50);
}
/* onde o jogador fica a cada instante (balanco, gangorra, carrossel e escorregador se mexem) */
function seatPos(st){
  const sp=st.S,d=sp.ref;
  switch(sp.mode){
    case 'swing':{const w=Math.sin(st.t*2.3);return [sp.x+w*1.2,sp.y+w*3.2];}
    case 'seesaw':{const k=Math.sin(T*.9+d.x)*.5+.5,py=Math.round(d.y-12+(sp.sg*15)*(k-.5)*.34);return [sp.x,py+3];}
    case 'carousel':{const a=st.a0-(T*.5+d.x);return [d.x+Math.cos(a)*9,d.y-7+Math.sin(a)*5+3];}
    case 'slide':{
      const p=Math.max(0,st.t-EN)/1.15;
      if(p<.22)return [sp.x,sp.y-(p/.22)*17];
      const i=Math.min(19,((p-.22)/.78)*19);return [d.x-2+i,d.y-24+i*.95+1];
    }
  }
  return [sp.x,sp.y];
}
function seatTick(dt){
  P.moving=false;P.sprint=false;
  const st=P.sitting,sp=st.S;st.t+=dt;
  survivalTick(dt);
  if(P.dead||!P.sitting)return;
  if(P.fish)tickFishing(dt);
  P.stam=Math.min(P._scap||100,P.stam+SIT_REGEN*dt*(P._sreg||1)*(st.kind==='sit'||st.kind==='pc'||st.kind==='arc'?1:.4));
  if(P.exhausted&&P.stam>Math.min(20,(P._scap||100)-8))P.exhausted=false;
  const d=sp.ref;
  if(d.type?!decorations.includes(d):(!P.inside||!P.inside.furn||!P.inside.furn.includes(d))){seatStand(true);return;}   // o movel ou brinquedo foi destruido
  if(st.leaving){
    const L=st.leaving;L.t+=dt;const k=Math.min(1,L.t/LV),e=ease(k);
    P.x=L.fx+(L.tx-L.fx)*e;P.y=L.fy+(L.ty-L.fy)*e-Math.sin(k*Math.PI)*2.5;st.ph=1-k;
    if(k>=1){P.sitting=null;P.x=L.tx;P.y=L.ty;}
    return;
  }
  const tp=seatPos(st);
  if(st.t<EN){   // desliza ate o lugar com um pulinho
    const k=st.t/EN,e=ease(k);st.ph=k;
    P.x=st.from.x+(tp[0]-st.from.x)*e;P.y=st.from.y+(tp[1]-st.from.y)*e-Math.sin(k*Math.PI)*3;
    return;
  }
  st.ph=1;P.x=tp[0];P.y=tp[1];
  if(sp.mode==='slide'&&st.t>EN+1.15){seatStand(false);return;}
  /* mini-jogo abre depois de sentar */
  if((st.kind==='pc'||st.kind==='arc')&&!st.opened&&st.t>EN+.1){st.opened=true;openMini(st.kind);}
  /* barulho: o fliperama chama zumbi (a cada poucos segundos) */
  noiseT-=dt;
  if(noiseT<=0){
    if(st.kind==='arc'){makeNoise(P.x,P.y,120);noiseT=5;}
    else if(st.kind==='pc'){makeNoise(P.x,P.y,60);noiseT=6;}
    else noiseT=3;
  }
  if(st.kind==='pc'||st.kind==='arc'){
    for(const z of zombies)if(!z.dead&&Math.hypot(z.x-P.x,z.y-P.y)<80&&(!P.inside||bldAt(z.x,z.y)===P.inside)){toast('Zumbi perto!');seatStand(false);return;}
    if(st.opened&&!miniOpen){seatStand(false);return;}   // fechou o mini-jogo: levanta
  }else if(sp.mode==='sit'&&joy.active&&Math.hypot(joy.x,joy.y)>.45&&st.t>.5)seatStand(false);
  else if((sp.mode==='swing'||sp.mode==='seesaw'||sp.mode==='carousel')&&joy.active&&Math.hypot(joy.x,joy.y)>.45&&st.t>.8)seatStand(false);
}
function seatHurt(){
  const st=P&&P.sitting;if(!st)return;
  if(st.S)seatStand(true);   // quem esta no tronco continua sentado ao levar dano (js/24)
}
/* pose desenhada pelo personagem (js/13): sentado ou de pe, posicao dos bracos e das pernas */
function seatLook(pl){
  const st=pl.sitting;if(!st)return {};
  if(!st.S)return {sit:true};
  const sp=st.S,m=sp.mode,k=sp.kind,ph=st.ph===undefined?1:st.ph;
  const o={sit:ph>=.55&&k!=='arc'};
  if(ph>=.3){
    o.pose=(k==='pc'||k==='arc')?'type':m==='swing'?'up':(m==='seesaw'||m==='carousel')?'grip':m==='slide'?((st.t-EN)/1.15<.22?'grip':'up'):'rest';
    if(m==='swing')o.kick=Math.cos(st.t*2.3);
    else if(m==='seesaw')o.kick=Math.cos(T*.9+sp.ref.x)*sp.sg;
  }
  return o;
}
function seatLookRemote(rp){
  if(!rp.st)return {};
  return rp.sta?{pose:'type'}:{sit:true,pose:'rest'};
}
/* ---------- cadeira do computador ---------- */
function chairs(b){
  if(!b||!b.furn)return;
  for(const f of b.furn){
    if(f.k!=='pcdesk')continue;
    const sd=f.s||'t';
    for(const s of seatsOfFurn(f)){
    const x=Math.round(s.x),y=Math.round(s.y)+1;
    R(x-5,y+5,10,1,'#15181e');R(x-1,y+3,2,3,'#3a4048');   // rodinhas e coluna
    if(sd==='b')R(x-5,y-9,10,8,'#2a303a');
    else if(sd==='l')R(x+3,y-8,3,8,'#2a303a');
    else if(sd==='r')R(x-6,y-8,3,8,'#2a303a');
    R(x-5,y-2,10,5,'#2e3440');R(x-5,y-2,10,2,'#4a5566');
    }
  }
}
/* ---------- brilho dos aparelhos ligados (computador e fliperama em uso; de noite aparece mais) ---------- */
function glow(b){
  if(!b||!b.furn)return;
  const ps=[];
  if(P&&P.sitting&&P.inside===b)ps.push({x:P.x,y:P.y});
  for(const id in remotePlayers){const rp=remotePlayers[id];if(rp&&rp.st&&rp.alive!==false&&rp.x>=b.x&&rp.x<=b.x+b.w&&rp.y>=b.y&&rp.y<=b.y+b.h)ps.push({x:rp.x,y:rp.y});}
  const fl=.85+.15*Math.sin(T*23)*Math.sin(T*7.3);
  let on=false;
  for(const f of b.furn){
    let col=null,rad=0;
    if((f.k==='pcdesk'||f.k==='arcade')&&ps.some(p=>rectDist(f,p.x,p.y)<24)){col=f.k==='arcade'?'220,90,180':'60,200,130';rad=f.k==='arcade'?26:22;}
    if(!col)continue;
    if(!on){ctx.save();ctx.globalCompositeOperation='lighter';on=true;}
    const cx=f.x+f.w/2,cy=f.y+f.h+6,g=ctx.createRadialGradient(cx,cy,2,cx,cy,rad);
    g.addColorStop(0,'rgba('+col+','+(.22*fl).toFixed(3)+')');g.addColorStop(1,'rgba('+col+',0)');
    ctx.fillStyle=g;ctx.fillRect(cx-rad,cy-rad,rad*2,rad*2);
  }
  if(on)ctx.restore();
}

/* ---------- mini-jogos ---------- */
let ov=null,gameEnd=null,rafId=0,keyH=null;
function css(){
  if(document.getElementById('minicss'))return;
  const s=document.createElement('style');s.id='minicss';
  s.textContent='#mini{position:fixed;inset:0;z-index:40;background:rgba(6,8,14,.82);display:none;align-items:center;justify-content:center;font-family:"BitHUD",monospace;color:#e8e4d8}'
   +'#mini .mbox{background:#14171f;border:3px solid #4a5068;box-shadow:0 0 0 3px #0a0c12;padding:10px;max-width:96vw;max-height:96vh;display:flex;flex-direction:column;align-items:center;gap:8px}'
   +'#mini .mt{font-size:10px;color:#e8c040;letter-spacing:1px}#mini .ms{font-size:9px;min-height:12px}'
   +'#mini canvas{image-rendering:pixelated;background:#0c1018;border:2px solid #2a6ab0;touch-action:none}'
   +'#mini .mrow{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}#mini .pm{display:flex;flex-direction:column;gap:8px;min-width:200px}#mini .pm.pg{display:grid;grid-template-columns:1fr 1fr;min-width:300px}#mini .pv{display:flex;flex-direction:column;gap:10px}#mini .pv button{width:48px;height:70px}#mini .mside{display:flex;gap:14px;align-items:center}#mini .dp{align-self:flex-end;display:grid;grid-template-columns:repeat(3,42px);gap:4px}#mini .dp button{padding:0;height:42px;min-width:0}'
   +'#mini button{font-family:inherit;font-size:9px;color:#e8e4d8;background:#2a2f44;border:2px solid #5a6080;padding:8px 10px;min-width:38px;touch-action:manipulation}'
   +'#mini button:active{background:#46506e}#mini .mg{display:grid;gap:2px}#mini .mg button{padding:0;width:24px;height:24px;min-width:0;font-size:9px;background:#3a4258}'
   +'#mini .mg button.o{background:#1a1e2a;border-color:#2a3040}#mini .mg button.m{background:#8a2a2a}';
  document.head.appendChild(s);
}
function ensure(){
  css();
  if(ov)return ov;
  ov=document.createElement('div');ov.id='mini';document.body.appendChild(ov);
  return ov;
}
function box(title,inner,back){ensure().innerHTML='<div class="mbox"><div class="mt">'+title+'</div><div class="ms" id="mscore"></div>'+inner+'<div class="mrow">'+(back?'<button id="mback">VOLTAR</button>':'')+'<button id="mquit">SAIR</button></div></div>';ov.style.display='flex';ov.querySelector('#mquit').onclick=()=>{closeMini();};const bk=ov.querySelector('#mback');if(bk)bk.onclick=()=>{closeGames();menuNow();};}
const say=t=>{const e=document.getElementById('mscore');if(e)e.textContent=t;};
function giveXp(){
  const day=Math.floor(T/(window.DAY_SECONDS||600));
  if(day!==xpDay){xpDay=day;xpN=0;}
  if(xpN>=3){toast('Você já se divertiu bastante hoje');return;}
  xpN++;if(window.PROG&&PROG.xp)PROG.xp('exploracao',3);
  toast('Boa! Você se divertiu e ganhou um pouco de experiência');
}
/* Jogos extras (cada um num arquivo proprio): window.miniApi.register({k:'arc'|'pc',n:'NOME',open,close}) poe um botao no menu do fliperama ou do computador */
const REG=[];let curKind='arc';
function closeGames(){
  if(window.pongClose)pongClose();
  if(window.chkClose)chkClose();
  for(const g of REG){try{if(g.close)g.close();}catch(e){}}
  if(rafId){cancelAnimationFrame(rafId);rafId=0;}
}
function menuNow(){if(curKind==='pc')pcMenu();else arcMenu();}
function gameMenu(title,kind,builtin){
  closeGames();curKind=kind;
  const extra=REG.filter(g=>g.k===kind),all=builtin.length+extra.length;
  box(title,'<div class="pm'+(all>4?' pg':'')+'">'+builtin.map((b,i)=>'<button id="m'+kind[0]+(i+1)+'">'+b[0]+'</button>').join('')+extra.map((g,i)=>'<button data-g="'+i+'">'+g.n+'</button>').join('')+'</div>');
  if(keyH)window.removeEventListener('keydown',keyH,true);
  keyH=e=>{if(e.code==='Escape'){closeMini();e.preventDefault();e.stopPropagation();}};
  window.addEventListener('keydown',keyH,true);
  builtin.forEach((b,i)=>{ov.querySelector('#m'+kind[0]+(i+1)).onclick=b[1];});
  ov.querySelectorAll('[data-g]').forEach(bt=>{bt.onclick=()=>extra[+bt.dataset.g].open();});
}
function pcMenu(){gameMenu('COMPUTADOR','pc',[['CAMPO MINADO',mines]]);}
function openMini(kind){
  if(miniOpen)return;miniOpen=true;
  if(kind==='arc')arcMenu();else pcMenu();
}
function arcMenu(){   // o fliperama tem mais de um jogo
  gameMenu('FLIPERAMA','arc',[['SNAKE',snake],['PONG',()=>{if(window.pongOpen)pongOpen();}],['CHECKERS',()=>{if(window.chkOpen)chkOpen();}]]);
}
function closeMini(silent){
  closeGames();
  if(keyH){window.removeEventListener('keydown',keyH,true);keyH=null;}
  gameEnd=null;
  if(ov)ov.style.display='none';
  miniOpen=false;
}

/* snake (fliperama): setas, WASD, deslizar o dedo no quadro ou os botoes */
function snake(){
  const N=14,C=14;
  box('SNAKE','<div class="mside"><canvas id="mc" width="'+N*C+'" height="'+N*C+'"></canvas><div class="dp"><button data-d="u" style="grid-column:2">▲</button><button data-d="l" style="grid-row:2">◀</button><button data-d="d" style="grid-row:2">▼</button><button data-d="r" style="grid-row:2">▶</button></div></div>');
  const cv=ov.querySelector('#mc'),g=cv.getContext('2d');
  let body,dir,nd,food,score,alive,acc,speed,over,started;
  const reset=()=>{body=[[6,7],[5,7],[4,7]];dir=[1,0];nd=[1,0];score=0;alive=true;acc=0;speed=6;over=false;started=false;place();say('USE AS SETAS PARA COMEÇAR');};
  const place=()=>{do{food=[Math.floor(Math.random()*N),Math.floor(Math.random()*N)];}while(body.some(s=>s[0]===food[0]&&s[1]===food[1]));};
  const turn=d=>{const v={u:[0,-1],d:[0,1],l:[-1,0],r:[1,0]}[d];if(v&&(v[0]!==-dir[0]||v[1]!==-dir[1])){nd=v;if(!started){started=true;say('PONTOS: 0');}}};
  ov.querySelectorAll('button[data-d]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();turn(b.dataset.d);};});
  if(keyH)window.removeEventListener('keydown',keyH,true);
  keyH=e=>{
    const m={ArrowUp:'u',ArrowDown:'d',ArrowLeft:'l',ArrowRight:'r',KeyW:'u',KeyS:'d',KeyA:'l',KeyD:'r'}[e.code];
    if(m){turn(m);e.preventDefault();e.stopPropagation();}
    else if(e.code==='Escape'){closeMini();e.preventDefault();e.stopPropagation();}
    else if(e.code==='Space'&&over){reset();e.preventDefault();}
  };
  window.addEventListener('keydown',keyH,true);
  let sx=0,sy=0;
  cv.onpointerdown=e=>{sx=e.clientX;sy=e.clientY;if(over)reset();};
  cv.onpointerup=e=>{const dx=e.clientX-sx,dy=e.clientY-sy;if(Math.abs(dx)+Math.abs(dy)<12)return;turn(Math.abs(dx)>Math.abs(dy)?(dx>0?'r':'l'):(dy>0?'d':'u'));};
  const draw=()=>{
    g.fillStyle='#0c1018';g.fillRect(0,0,N*C,N*C);
    g.fillStyle='#e84a6a';g.fillRect(food[0]*C+2,food[1]*C+2,C-4,C-4);
    body.forEach((s,i)=>{g.fillStyle=i?'#3ac060':'#9af0a0';g.fillRect(s[0]*C+1,s[1]*C+1,C-2,C-2);});
    if(over){g.fillStyle='rgba(0,0,0,.6)';g.fillRect(0,N*C/2-16,N*C,32);g.fillStyle='#e8c040';g.font='10px monospace';g.textAlign='center';g.fillText('FIM! TOQUE PARA JOGAR',N*C/2,N*C/2+4);}
  };
  let last=performance.now();
  const loop=now=>{
    rafId=requestAnimationFrame(loop);
    const dt=Math.min(.1,(now-last)/1000);last=now;
    if(alive&&started){
      acc+=dt*speed;
      while(acc>=1&&alive){
        acc-=1;dir=nd;const h=[body[0][0]+dir[0],body[0][1]+dir[1]];
        if(h[0]<0||h[1]<0||h[0]>=N||h[1]>=N||body.some(s=>s[0]===h[0]&&s[1]===h[1])){alive=false;over=true;if(score>=5)giveXp();say('FIM! PONTOS: '+score);break;}
        body.unshift(h);
        if(h[0]===food[0]&&h[1]===food[1]){score++;speed=Math.min(14,6+score*.35);say('PONTOS: '+score);place();}else body.pop();
      }
    }
    draw();
  };
  reset();rafId=requestAnimationFrame(loop);
}

/* campo minado (computador): 8 x 8 com 9 minas; o primeiro toque nunca cai numa mina; botao BANDEIRA troca o modo */
function mines(){
  const N=8,M=9;
  box('CAMPO MINADO','<div class="mg" id="mg" style="grid-template-columns:repeat('+N+',24px)"></div><div class="mrow"><button id="mflag">MODO: ABRIR</button><button id="mnew">NOVO</button></div>',true);
  const grid=ov.querySelector('#mg');let cells,flag=false,over,first,left;
  const btn=[];
  for(let i=0;i<N*N;i++){const b=document.createElement('button');b.onclick=()=>tap(i);grid.appendChild(b);btn.push(b);}
  ov.querySelector('#mflag').onclick=e=>{flag=!flag;e.target.textContent=flag?'MODO: BANDEIRA':'MODO: ABRIR';};
  ov.querySelector('#mnew').onclick=()=>reset();
  keyH=e=>{if(e.code==='Escape'){closeMini();e.preventDefault();e.stopPropagation();}};
  window.addEventListener('keydown',keyH,true);
  const nb=i=>{const x=i%N,y=(i/N)|0,o=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<N&&Y<N)o.push(Y*N+X);}return o;};
  function reset(){cells=Array.from({length:N*N},()=>({m:false,o:false,f:false,n:0}));over=false;first=true;left=N*N-M;flag=false;ov.querySelector('#mflag').textContent='MODO: ABRIR';paint();say('MINAS: '+M);}
  function plant(safe){let k=0;while(k<M){const i=Math.floor(Math.random()*N*N);if(i===safe||cells[i].m||nb(safe).includes(i))continue;cells[i].m=true;k++;}cells.forEach((c,i)=>{c.n=nb(i).filter(j=>cells[j].m).length;});}
  function open(i){const c=cells[i];if(c.o||c.f)return;c.o=true;left--;if(c.n===0&&!c.m)nb(i).forEach(open);}
  function tap(i){
    if(over)return;const c=cells[i];
    if(flag){if(!c.o)c.f=!c.f;paint();return;}
    if(c.f||c.o)return;
    if(first){plant(i);first=false;}
    if(c.m){over=true;cells.forEach(x=>{if(x.m)x.o=true;});say('BUM! TENTE DE NOVO');paint();return;}
    open(i);
    if(left<=0){over=true;say('VOCÊ VENCEU!');giveXp();}
    paint();
  }
  function paint(){
    const COL=['','#60a0ff','#40c060','#ff6060','#8080ff','#c08040','#40c0c0','#fff','#aaa'];
    cells.forEach((c,i)=>{const b=btn[i];b.className=c.o?(c.m?'m':'o'):'';b.textContent=c.o?(c.m?'✱':(c.n||'')):(c.f?'⚑':'');b.style.color=c.o&&!c.m?COL[c.n]:'#ffd060';});
  }
  reset();
}

/* ---------- desenho dos lugares usados (assento ocupado nao precisa: o jogador ja e desenhado sentado) ---------- */
window.miniApi={box:(t,h,b)=>box(t,h,b),say,xp:giveXp,close:()=>closeMini(),menu:menuNow,menuFor:k=>{curKind=k==='pc'?'pc':'arc';menuNow();},register:g=>{if(g&&g.k&&g.n&&g.open&&!REG.some(r=>r.n===g.n))REG.push(g);}};
window.interInstall=install;window.interPick=pick;window.interLabel=label;window.interUse=useSpot;window.interList=spotsNear;
window.seatTick=seatTick;window.seatStand=seatStand;window.seatHurt=seatHurt;window.interGlow=glow;window.interMiniOpen=()=>miniOpen;window.interMiniClose=()=>closeMini();
window.interSeatsFurn=seatsOfFurn;window.seatLook=seatLook;window.seatLookRemote=seatLookRemote;window.interChairs=chairs;
})();
