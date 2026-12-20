/* ============ PONG DO FLIPERAMA (1 jogador contra a CPU ou 2 jogadores em rede, ate 7 pontos) ============
   Abre pelo menu do fliperama (js/72). Campo logico fixo de 320 x 200 (o mesmo calculo em qualquer tela), desenhado num canvas.
   MULTIPLAYER: quem escolhe "MULTIPLAYER" joga contra a CPU enquanto espera e avisa (evento 'pong', tipo 'w') a cada 2 s os jogadores do MESMO predio.
   Quem abrir o Pong ali ve o botao DESAFIAR e, ao tocar, manda 'j'. O que esperava vira o anfitriao da partida (raquete da esquerda) e responde 's'.
   O anfitriao roda a bola e manda o estado ('t') 20 vezes por segundo; o convidado (raquete da direita) manda so a posicao da raquete ('p') e
   desenha a bola prevista entre um estado e outro. 'q' = saiu. Sem noticias por alguns segundos = o outro saiu.
   Eventos: w espera {n,b} | x parou de esperar | j desafio {to} | s aceitou {to} | p raquete {to,y} | t estado {to,...} | q saiu {to}. */
(function(){
const FW=320,FH=200,PW=6,PH=38,BS=8,LX=8,RX=FW-8-PW,GOAL=7;
let S=null,rafId=0,keyH=null,hb=0,menuTimer=0,wait={};
const wnow=()=>performance.now();
const me=()=>window.myNetId?myNetId():'host';
const online=()=>typeof MP!=='undefined'&&!!(MP.active&&MP.connected&&MP.gameStarted);
const bIdx=()=>P&&P.inside?blds.indexOf(P.inside):-1;
const net=o=>{if(online()&&typeof sendEvt==='function'){o.f=me();sendEvt('pong',o);}};
const nameOf=id=>{const rp=remotePlayers[id];return rp&&rp.name||'Jogador';};
const myName=()=>(typeof MP!=='undefined'&&MP.playerName)||'Jogador';
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const num=(v,a,b)=>Number.isFinite(v)?cl(v,a,b):null;

function waiters(){
  const t=wnow(),b=bIdx(),o=[];
  for(const id in wait){
    const w=wait[id];
    if(t-w.t>5000){delete wait[id];continue;}
    const rp=remotePlayers[id];
    if(id===me()||w.b!==b||!rp||rp.alive===false)continue;
    o.push({id,n:w.n});
  }
  return o;
}

/* ---------- partida ---------- */
function fresh(mode,opp){
  return {mode,opp:opp||null,matched:false,ly:FH/2-PH/2,ry:FH/2-PH/2,ls:0,rs:0,bx:FW/2-BS/2,by:FH/2-BS/2,vx:0,vy:0,hits:0,pause:.8,over:false,win:null,
    up:false,dn:false,tgt:null,sendT:0,lastIn:wnow(),last:wnow(),xp:false,msg:'',serveTo:1};
}
function serve(){
  const s=S;s.bx=FW/2-BS/2;s.by=FH/2-BS/2;s.hits=0;
  const sp=120;s.vx=sp*s.serveTo;s.vy=(Math.random()*2-1)*sp*.6;
}
function bounce(py,dir){
  const s=S;s.hits++;
  const rel=cl((s.by+BS/2-(py+PH/2))/(PH/2),-1,1),ang=rel*Math.PI/3;
  const inc=s.hits%3===0?1.1:1.05,sp=Math.min(380,Math.hypot(s.vx,s.vy)*inc);
  s.vx=dir*sp*Math.cos(ang);s.vy=sp*Math.sin(ang);
  try{beep(dir>0?520:440,.04,'square',.025);}catch(e){}
}
function scored(side){
  const s=S;
  if(side==='l')s.ls++;else s.rs++;
  s.serveTo=side==='l'?1:-1;s.vx=0;s.vy=0;s.pause=1;s.bx=-50;
  try{beep(260,.12,'square',.03);}catch(e){}
  if(s.ls>=GOAL||s.rs>=GOAL){s.over=true;s.win=s.ls>=GOAL?'l':'r';end();}
}
function end(){
  const s=S;
  const mine=s.mode==='guest'?'r':'l';
  if(s.win===mine&&!s.xp){s.xp=true;if(window.miniApi)miniApi.xp();}
}
function movePad(dt,key){   // raquete local: teclado ou arrastar o dedo
  const s=S;let y=s[key];
  if(s.up)y-=230*dt;if(s.dn)y+=230*dt;
  if(s.tgt!==null){const d=s.tgt-PH/2-y,st=520*dt;y+=Math.abs(d)<st?d:Math.sign(d)*st;}
  s[key]=cl(y,0,FH-PH);
}
function cpuPad(dt,key){
  const s=S,c=s[key]+PH/2,b=s.by+BS/2,d=b-c;
  if(Math.abs(d)>10)s[key]=cl(s[key]+Math.sign(d)*Math.min(127*dt,Math.abs(d)*6*dt),0,FH-PH);
}
function simBall(dt){
  const s=S;
  if(s.pause>0){s.pause-=dt;if(s.pause<=0&&!s.over)serve();return;}
  if(s.over)return;
  let left=dt;
  while(left>0){
    const h=Math.min(left,1/120);left-=h;
    s.bx+=s.vx*h;s.by+=s.vy*h;
    if(s.by<=0){s.by=0;s.vy=Math.abs(s.vy);}
    else if(s.by>=FH-BS){s.by=FH-BS;s.vy=-Math.abs(s.vy);}
    if(s.vx<0&&s.bx<=LX+PW&&s.bx+BS>=LX&&s.by+BS>=s.ly&&s.by<=s.ly+PH){bounce(s.ly,1);s.bx=LX+PW;}
    else if(s.vx>0&&s.bx+BS>=RX&&s.bx<=RX+PW&&s.by+BS>=s.ry&&s.by<=s.ry+PH){bounce(s.ry,-1);s.bx=RX-BS;}
    if(s.bx+BS<0){scored('r');return;}
    if(s.bx>FW){scored('l');return;}
  }
}
function step(dt){
  const s=S;if(!s)return;
  const t=wnow();
  if(s.mode==='join'){   // esperando o anfitriao aceitar
    if(t-s.last>4500){s.mode='none';s.msg='Sem resposta';say('SEM RESPOSTA. VOLTE AO MENU');}
    return;
  }
  if(s.mode==='guest'){
    movePad(dt,'ry');
    if(s.pause<=0&&!s.over){   // bola prevista entre dois estados
      s.bx+=s.vx*dt;s.by+=s.vy*dt;
      if(s.by<=0){s.by=0;s.vy=Math.abs(s.vy);}else if(s.by>=FH-BS){s.by=FH-BS;s.vy=-Math.abs(s.vy);}
    }
    s.sendT-=dt;if(s.sendT<=0){s.sendT=.05;net({t:'p',to:s.opp,y:Math.round(s.ry)});}
    if(t-s.lastIn>3500&&!s.over){s.over=true;s.win='l';s.msg='Conexão perdida';}
    return;
  }
  movePad(dt,'ly');
  if(s.mode==='host'){
    if(t-s.lastIn>4500){   // o convidado sumiu: volta a esperar
      net({t:'q',to:s.opp});toWait('O oponente saiu');return;
    }
  }else cpuPad(dt,'ry');
  simBall(dt);
  if(s.mode==='host'){
    s.sendT-=dt;
    if(s.sendT<=0){s.sendT=.05;net({t:'t',to:s.opp,bx:Math.round(s.bx*10)/10,by:Math.round(s.by*10)/10,vx:Math.round(s.vx),vy:Math.round(s.vy),ly:Math.round(s.ly),ry:Math.round(s.ry),ls:s.ls,rs:s.rs,ph:s.over?2:s.pause>0?1:0,w:s.win||''});}
  }
}
function toWait(msg){
  const keepUp=S;
  S=fresh('wait');S.msg=msg||'';
  say('AGUARDANDO OPONENTE'+(msg?' ('+msg+')':''));
  extra();
}

/* ---------- tela ---------- */
function render(){
  const cv=document.getElementById('pc');if(!cv||!S)return;
  const g=cv.getContext('2d'),s=S;
  g.fillStyle='#0c1018';g.fillRect(0,0,FW,FH);
  g.fillStyle='#2a3450';for(let y=4;y<FH;y+=14)g.fillRect(FW/2-1,y,2,8);
  g.fillStyle='#e8e4d8';
  g.fillRect(LX,Math.round(s.ly),PW,PH);g.fillRect(RX,Math.round(s.ry),PW,PH);
  if(s.mode!=='join'&&s.bx>-20)g.fillRect(Math.round(s.bx),Math.round(s.by),BS,BS);
  g.font='bold 22px monospace';g.textAlign='center';
  g.fillStyle='#8a94b0';g.fillText(s.ls,FW/2-34,26);g.fillText(s.rs,FW/2+34,26);
  g.font='10px monospace';g.fillStyle='#6a7490';
  const mineL=s.mode!=='guest';
  g.fillText(mineL?'VOCÊ':nameOf(s.opp).toUpperCase(),FW/4,FH-6);g.fillText(mineL?(s.mode==='host'?nameOf(s.opp).toUpperCase():'CPU'):'VOCÊ',FW*3/4,FH-6);
  if(s.mode==='join'){g.fillStyle='#e8c040';g.font='12px monospace';g.fillText('CONECTANDO...',FW/2,FH/2);}
  if(s.over){
    g.fillStyle='rgba(0,0,0,.6)';g.fillRect(0,FH/2-26,FW,52);
    const mine=s.mode==='guest'?'r':'l';
    g.fillStyle='#e8c040';g.font='14px monospace';g.fillText(s.win===mine?'VOCÊ VENCEU!':'VOCÊ PERDEU',FW/2,FH/2-4);
    g.font='10px monospace';g.fillStyle='#e8e4d8';g.fillText(s.msg||'TOQUE PARA O MENU',FW/2,FH/2+14);
  }
  const mm=document.getElementById('mscore');
  if(mm&&!s.over&&s.mode==='solo')mm.textContent='PONG CONTRA A CPU  ATÉ '+GOAL;
}
function extra(){   // botao de desafiar quem esta esperando (so no modo espera)
  const e=document.getElementById('pextra');if(!e||!S)return;
  const w=S.mode==='wait'?waiters():[];
  const key=w.map(q=>q.id).join(',');
  if(e.dataset.k===key)return;e.dataset.k=key;e.innerHTML='';
  for(const q of w){const b=document.createElement('button');b.textContent='DESAFIAR '+q.n.toUpperCase();b.onclick=()=>challenge(q.id);e.appendChild(b);}
}
function loop(now){
  rafId=requestAnimationFrame(loop);
  if(!S)return;
  const dt=Math.min(.05,(now-S.last0||0)/1000||0);S.last0=now;
  if(S.mode==='wait'){hb-=dt;if(hb<=0){hb=2;net({t:'w',n:myName(),b:bIdx()});}extra();}
  step(dt);render();
}
function view(title){
  miniApi.box(title,'<div class="mside"><div class="pv"><button id="pu">▲</button><button id="pd">▼</button></div><canvas id="pc" width="'+FW+'" height="'+FH+'" style="width:300px;height:188px"></canvas></div><div class="mrow" id="pextra"></div>');
  const ov=document.getElementById('mini');
  const hold=(id,k)=>{const b=ov.querySelector(id);const on=e=>{e.preventDefault();if(S)S[k]=true;},off=()=>{if(S)S[k]=false;};b.onpointerdown=on;b.onpointerup=off;b.onpointerleave=off;b.onpointercancel=off;};
  hold('#pu','up');hold('#pd','dn');
  const cv=ov.querySelector('#pc');
  const tg=e=>{const r=cv.getBoundingClientRect();if(S)S.tgt=cl((e.clientY-r.top)/r.height*FH,0,FH);};
  let down=false;
  cv.onpointerdown=e=>{down=true;if(S&&S.over){menu();return;}tg(e);};
  cv.onpointermove=e=>{if(down)tg(e);};
  cv.onpointerup=cv.onpointercancel=()=>{down=false;if(S)S.tgt=null;};
  keyH=e=>{
    const k=e.code;
    if(k==='ArrowUp'||k==='KeyW'){if(S)S.up=true;e.preventDefault();e.stopPropagation();}
    else if(k==='ArrowDown'||k==='KeyS'){if(S)S.dn=true;e.preventDefault();e.stopPropagation();}
    else if(k==='Escape'){miniApi.close();e.preventDefault();e.stopPropagation();}
  };
  const keyU=e=>{if(!S)return;if(e.code==='ArrowUp'||e.code==='KeyW')S.up=false;if(e.code==='ArrowDown'||e.code==='KeyS')S.dn=false;};
  window.addEventListener('keydown',keyH,true);window.addEventListener('keyup',keyU,true);keyH._u=keyU;
  const tick=performance.now();if(S)S.last0=tick;
  rafId=requestAnimationFrame(loop);
}
function halt(){   // para o jogo sem fechar o fliperama
  if(rafId){cancelAnimationFrame(rafId);rafId=0;}
  if(keyH){window.removeEventListener('keydown',keyH,true);if(keyH._u)window.removeEventListener('keyup',keyH._u,true);keyH=null;}
  if(menuTimer){clearInterval(menuTimer);menuTimer=0;}
  if(S){
    if(S.matched&&S.opp)net({t:'q',to:S.opp});
    if(S.mode==='wait'||S.mode==='host')net({t:'x'});
  }
  S=null;
}

/* ---------- entradas ---------- */
function startSolo(){halt();S=fresh('solo');view('PONG');say('PONG CONTRA A CPU  ATÉ '+GOAL);}
function startWait(){halt();S=fresh('wait');view('PONG  MULTIPLAYER');say('AGUARDANDO OPONENTE');hb=0;}
function challenge(id){
  halt();S=fresh('join',id);view('PONG  MULTIPLAYER');say('DESAFIANDO '+nameOf(id).toUpperCase());
  net({t:'j',to:id,n:myName()});
}
function menu(){
  halt();
  const draw=()=>{
    const w=online()?waiters():[];
    const h='<div class="pm"><button id="pm1">1 JOGADOR (CPU)</button>'+(online()?'<button id="pm2">MULTIPLAYER</button>':'')
      +w.map(q=>'<button data-c="'+q.id+'">DESAFIAR '+q.n.toUpperCase()+'</button>').join('')+'<button id="pm0">VOLTAR</button></div>';
    miniApi.box('PONG',h);
    const ov=document.getElementById('mini');
    ov.querySelector('#pm1').onclick=startSolo;
    const m2=ov.querySelector('#pm2');if(m2)m2.onclick=startWait;
    ov.querySelectorAll('[data-c]').forEach(b=>{b.onclick=()=>challenge(b.dataset.c);});
    ov.querySelector('#pm0').onclick=()=>{halt();miniApi.menu();};
    miniApi.say(online()?'MULTIPLAYER: JOGA CONTRA A CPU ATÉ ALGUÉM DESAFIAR':'');
    return w.map(q=>q.id).join(',');
  };
  let key=draw();
  menuTimer=setInterval(()=>{const w=(online()?waiters():[]).map(q=>q.id).join(',');if(w!==key)key=draw();},1000);
}
function say(t){if(window.miniApi)miniApi.say(t);}

/* ---------- rede ---------- */
window.pongNet=function(d){
  if(!d||typeof d.f!=='string'||d.f.length>12||d.f===me())return;
  const t=wnow();
  switch(d.t){
    case 'w':if(typeof d.n==='string'&&Number.isFinite(d.b))wait[d.f]={n:String(d.n).replace(/[^a-zA-Z0-9À-ÿ\s\-_.]/g,'').slice(0,12)||'Jogador',b:d.b|0,t};break;
    case 'x':delete wait[d.f];break;
    case 'j':
      if(S&&S.mode==='wait'&&d.to===me()){
        const L=S;S=fresh('host',d.f);S.matched=true;S.lastIn=t;S.serveTo=1;
        net({t:'s',to:d.f});delete wait[d.f];
        say('PARTIDA CONTRA '+nameOf(d.f).toUpperCase());
        const e=document.getElementById('pextra');if(e){e.innerHTML='';delete e.dataset.k;}
      }
      break;
    case 's':
      if(S&&S.mode==='join'&&S.opp===d.f&&d.to===me()){const o=S.opp;S=fresh('guest',o);S.matched=true;S.lastIn=t;say('PARTIDA CONTRA '+nameOf(o).toUpperCase());}
      break;
    case 'p':
      if(S&&S.mode==='host'&&S.opp===d.f&&d.to===me()){const y=num(d.y,0,FH-PH);if(y!==null){S.ry=y;S.lastIn=t;}}
      break;
    case 't':
      if(S&&S.mode==='guest'&&S.opp===d.f&&d.to===me()){
        const bx=num(d.bx,-60,FW+60),by=num(d.by,-20,FH+20),vx=num(d.vx,-500,500),vy=num(d.vy,-500,500),ly=num(d.ly,0,FH-PH),ls=num(d.ls,0,GOAL),rs=num(d.rs,0,GOAL);
        if([bx,by,vx,vy,ly,ls,rs].some(v=>v===null))break;
        S.bx=bx;S.by=by;S.vx=vx;S.vy=vy;S.ly=ly;S.ls=ls;S.rs=rs;S.pause=d.ph===1?1:0;S.lastIn=t;
        if(d.ph===2&&!S.over){S.over=true;S.win=d.w==='r'?'r':'l';end();}
      }
      break;
    case 'q':
      if(S&&S.opp===d.f&&d.to===me()){
        if(S.mode==='host')toWait('O oponente saiu');
        else if(S.mode==='guest'&&!S.over){S.over=true;S.win='r';S.msg='O oponente saiu';end();}
        else if(S.mode==='join'){S.mode='none';say('RECUSADO');}
      }
      break;
  }
};
window.pongOpen=menu;window.pongClose=halt;
window.pongState=()=>S;window.pongStep=step;window.pongWaiters=waiters;window.pongWait=()=>wait;
})();
