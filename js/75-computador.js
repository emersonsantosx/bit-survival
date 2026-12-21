/* ============ JOGOS DO COMPUTADOR: 2048 e JOGO DA VELHA (contra a CPU) ============
   Entram no menu do computador (js/72) por miniApi.register. 2048: setas, WASD, deslizar o dedo no quadro ou os botoes; 1024 da um pouco de experiencia.
   Jogo da velha: voce e o X e comeca; a CPU ganha se puder, bloqueia se precisar, senao prefere centro, cantos e lados, e erra de vez em quando (da para ganhar). */
(function(){
/* ---------- 2048 (regras puras) ---------- */
const G=4;
function slideLine(a){   // desliza uma linha para o inicio; cada peca junta uma vez por jogada
  const v=a.filter(x=>x),out=[];let gain=0;
  for(let i=0;i<v.length;i++){
    if(v[i+1]===v[i]){out.push(v[i]*2);gain+=v[i]*2;i++;}else out.push(v[i]);
  }
  while(out.length<G)out.push(0);
  return {line:out,gain};
}
function slide(b,dir){   // dir: 0 esquerda, 1 direita, 2 cima, 3 baixo
  const n=b.slice();let gain=0,moved=false;
  for(let k=0;k<G;k++){
    const idx=[];for(let j=0;j<G;j++)idx.push(dir<2?k*G+j:j*G+k);
    if(dir===1||dir===3)idx.reverse();
    const r=slideLine(idx.map(i=>b[i]));
    idx.forEach((i,j)=>{if(n[i]!==r.line[j]){moved=true;n[i]=r.line[j];}});
    gain+=r.gain;
  }
  return {board:n,gain,moved};
}
const canMove=b=>[0,1,2,3].some(d=>slide(b,d).moved);
function addTile(b,rnd){
  const e=[];b.forEach((v,i)=>{if(!v)e.push(i);});
  if(!e.length)return b;
  const n=b.slice();n[e[Math.floor((rnd||Math.random)()*e.length)]]=((rnd||Math.random)()<.9)?2:4;return n;
}

/* ---------- 2048 (tela) ---------- */
let K=null,keyH2=null,raf2=0;
const TS=40,CW=G*TS;
const COL={0:'#232938',2:'#e8e0cc',4:'#d8c9a0',8:'#e0a860',16:'#e08a50',32:'#e06a48',64:'#d84a3a',128:'#e8c850',256:'#e8c030',512:'#d8b020',1024:'#8DA568',2048:'#5fb0e0'};
function newK(){
  let b=new Array(G*G).fill(0);b=addTile(addTile(b));
  K={b,score:0,best:K?K.best:0,over:false,won:false,xp:false,keep:false};
}
function move2048(d){
  if(!K||K.over)return;
  const r=slide(K.b,d);
  if(!r.moved)return;
  K.b=addTile(r.board);K.score+=r.gain;if(K.score>K.best)K.best=K.score;
  const mx=Math.max(...K.b);
  if(mx>=1024&&!K.xp){K.xp=true;if(window.miniApi)miniApi.xp();}
  if(mx>=2048&&!K.won){K.won=true;}
  if(!canMove(K.b))K.over=true;
  info2048();
}
function info2048(){
  if(window.miniApi)miniApi.say(K.over?'FIM  PONTOS '+K.score:(K.won?'2048!  ':'')+'PONTOS '+K.score+'  RECORDE '+K.best);
}
function draw2048(){
  const cv=document.getElementById('g48');if(!cv||!K)return;
  const g=cv.getContext('2d');
  g.fillStyle='#0c0e12';g.fillRect(0,0,CW,CW);
  for(let i=0;i<G*G;i++){
    const x=(i%G)*TS,y=((i/G)|0)*TS,v=K.b[i];
    g.fillStyle=COL[v]||'#2a8ac8';g.fillRect(x+2,y+2,TS-4,TS-4);
    if(v){
      g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x+2,y+2,TS-4,3);
      g.fillStyle=v<=4?'#3b4252':'#fffbea';g.font='bold '+(v>=1024?11:v>=128?13:16)+'px monospace';g.textAlign='center';g.textBaseline='middle';
      g.fillText(v,x+TS/2,y+TS/2+1);
    }
  }
  if(K.over){g.fillStyle='rgba(12,14,18,.75)';g.fillRect(0,CW/2-18,CW,36);g.fillStyle='#e8c040';g.font='bold 13px monospace';g.textAlign='center';g.fillText('SEM JOGADAS',CW/2,CW/2-3);g.font='9px monospace';g.fillStyle='#e8e4d8';g.fillText('TOQUE EM NOVO',CW/2,CW/2+11);}
}
function loop2048(){raf2=requestAnimationFrame(loop2048);draw2048();}
function stop2048(){
  if(raf2){cancelAnimationFrame(raf2);raf2=0;}
  if(keyH2){window.removeEventListener('keydown',keyH2,true);keyH2=null;}
}
function open2048(){
  stop2048();
  miniApi.box('2048','<div class="mside"><canvas id="g48" width="'+CW+'" height="'+CW+'" style="width:'+CW+'px;height:'+CW+'px"></canvas><div class="dp"><button data-d="2" style="grid-column:2">▲</button><button data-d="0" style="grid-column:1;grid-row:2">◀</button><button data-d="3" style="grid-column:2;grid-row:2">▼</button><button data-d="1" style="grid-column:3;grid-row:2">▶</button></div></div><div class="mrow"><button id="g48n">NOVO</button></div>',true);
  const ov=document.getElementById('mini');
  newK();info2048();
  ov.querySelectorAll('.dp button').forEach(b=>{b.onclick=()=>move2048(+b.dataset.d);});
  ov.querySelector('#g48n').onclick=()=>{newK();info2048();};
  const cv=ov.querySelector('#g48');let sx=0,sy=0,down=false;
  cv.onpointerdown=e=>{down=true;sx=e.clientX;sy=e.clientY;e.preventDefault();};
  cv.onpointerup=e=>{
    if(!down)return;down=false;
    const dx=e.clientX-sx,dy=e.clientY-sy;
    if(Math.max(Math.abs(dx),Math.abs(dy))<18)return;
    move2048(Math.abs(dx)>Math.abs(dy)?(dx<0?0:1):(dy<0?2:3));
  };
  cv.onpointercancel=()=>{down=false;};
  keyH2=e=>{
    const m={ArrowLeft:0,KeyA:0,ArrowRight:1,KeyD:1,ArrowUp:2,KeyW:2,ArrowDown:3,KeyS:3}[e.code];
    if(m!==undefined){move2048(m);e.preventDefault();e.stopPropagation();}
    else if(e.code==='Escape'){miniApi.close();e.preventDefault();e.stopPropagation();}
  };
  window.addEventListener('keydown',keyH2,true);
  raf2=requestAnimationFrame(loop2048);
}

/* ---------- jogo da velha (contra a CPU ou em rede) ----------
   MULTIPLAYER igual ao Checkers (js/74): quem escolhe MULTIPLAYER joga contra a CPU enquanto espera e avisa os jogadores do MESMO predio;
   outro jogador toca DESAFIAR. Quem esperava joga de X (e comeca); o desafiante joga de O. A cada rodada nova quem comeca se alterna.
   Eventos 'ttt': w espera {n,b} | x parou de esperar | j desafio {to,n} | s aceitou {to} | m jogada {to,n,c} | r nova rodada {to,rd} | h presenca {to} | q saiu {to}. */
const LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function winner(b){for(const [x,y,z] of LINES)if(b[x]&&b[x]===b[y]&&b[y]===b[z])return b[x];return b.every(v=>v)?'d':null;}
function cpuMove(b,rnd){   // O = CPU
  const r=rnd||Math.random;
  const free=[];b.forEach((v,i)=>{if(!v)free.push(i);});
  const find=who=>{for(const [x,y,z] of LINES){const l=[x,y,z],c=l.filter(i=>b[i]===who).length,e=l.filter(i=>!b[i]);if(c===2&&e.length===1)return e[0];}return -1;};
  let m=find('O');if(m>=0)return m;
  m=find('X');if(m>=0)return m;
  if(r()<.2)return free[Math.floor(r()*free.length)];   // descuido: da para ganhar da CPU
  if(!b[4])return 4;
  const cant=[0,2,6,8].filter(i=>!b[i]);if(cant.length)return cant[Math.floor(r()*cant.length)];
  return free[Math.floor(r()*free.length)];
}
let V=null,tally={v:0,e:0,d:0},vTimer=0,vTick=0,vMenuT=0,vHb=0,wait={};
const wnow=()=>performance.now();
const me=()=>window.myNetId?myNetId():'host';
const online=()=>typeof MP!=='undefined'&&!!(MP.active&&MP.connected&&MP.gameStarted);
const bIdx=()=>P&&P.inside?blds.indexOf(P.inside):-1;
const net=o=>{if(online()&&typeof sendEvt==='function'){o.f=me();sendEvt('ttt',o);}};
const nameOf=id=>{const rp=remotePlayers[id];return rp&&rp.name||'Jogador';};
const myName=()=>(typeof MP!=='undefined'&&MP.playerName)||'Jogador';
const pvpV=()=>V&&(V.mode==='host'||V.mode==='guest');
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
function newV(mode,opp,my){
  return {b:new Array(9).fill(null),turn:'X',my:my||'X',mode,opp:opp||null,matched:false,over:false,xp:false,rd:0,n:0,btn:[],lastIn:wnow(),lastOut:wnow(),tally:false};
}
function vSay(){
  if(!V||!window.miniApi)return;
  const w=winner(V.b);
  if(V.mode==='join'){miniApi.say('DESAFIANDO '+nameOf(V.opp).toUpperCase());return;}
  if(V.mode==='none'){miniApi.say('SEM RESPOSTA. VOLTE AO MENU');return;}
  const op=pvpV()?nameOf(V.opp).toUpperCase():'CPU';
  if(w)miniApi.say(w==='d'?'EMPATE':w===V.my?'VOCÊ VENCEU!':(pvpV()?op:'A CPU')+' VENCEU');
  else miniApi.say((V.turn===V.my?'SUA VEZ ('+V.my+')':'VEZ DE '+op+' ('+V.turn+')')+(pvpV()?'':'  V '+tally.v+'  E '+tally.e+'  D '+tally.d));
}
function drawV(){
  if(!V)return;
  V.btn.forEach((e,i)=>{e.textContent=V.b[i]||'';e.style.color=V.b[i]==='X'?'#e8e0cc':'#c0634a';});
  vSay();
}
function endV(w){
  V.over=true;
  if(w===V.my){if(!V.xp){V.xp=true;miniApi.xp();}if(!pvpV())tally.v++;}
  else if(w==='d'){if(!pvpV())tally.e++;}
  else if(!pvpV())tally.d++;
}
function placeV(i,mark){
  V.b[i]=mark;V.n++;
  const w=winner(V.b);
  if(w){endV(w);}else V.turn=mark==='X'?'O':'X';
  drawV();
}
function tapV(i){
  if(!V||V.over||V.turn!==V.my||V.b[i]||V.mode==='join'||V.mode==='none')return;
  const n=V.n;placeV(i,V.my);
  if(pvpV())net({t:'m',to:V.opp,n,c:i});
  else if(!V.over)vTimer=setTimeout(()=>{
    if(!V||V.over||V.turn===V.my)return;
    placeV(cpuMove(V.b),V.turn);
  },450);
}
function newRound(rd){
  clearTimeout(vTimer);
  V.b=new Array(9).fill(null);V.n=0;V.over=false;V.rd=rd;
  V.turn=pvpV()?(rd%2===0?'X':'O'):'X';
  drawV();
  if(!pvpV()&&V.turn!==V.my)vTimer=setTimeout(()=>placeV(cpuMove(V.b),V.turn),450);
}
function extraV(){
  const e=document.getElementById('gvx');if(!e||!V)return;
  const w=V.mode==='wait'?waiters():[];
  const key=w.map(q=>q.id).join(',');
  if(e.dataset.k===key)return;e.dataset.k=key;e.innerHTML='';
  for(const q of w){const b=document.createElement('button');b.textContent='DESAFIAR '+q.n.toUpperCase();b.onclick=()=>challengeV(q.id);e.appendChild(b);}
}
function tickV(){   // a cada 250 ms: avisos, presenca e tempo esgotado
  const s=V;if(!s)return;
  const t=wnow();
  if(s.mode==='wait'){vHb-=.25;if(vHb<=0){vHb=2;net({t:'w',n:myName(),b:bIdx()});}extraV();}
  else if(s.mode==='join'){if(t-s.lastOut>4500){s.mode='none';vSay();}}
  else if(pvpV()){
    if(t-s.lastOut>2000){s.lastOut=t;net({t:'h',to:s.opp});}
    if(!s.over&&t-s.lastIn>9000){
      if(s.mode==='host'){net({t:'q',to:s.opp});toWaitV('O oponente saiu');}
      else{s.over=true;s.xp=true;miniApi.say('CONEXÃO PERDIDA');}
    }
  }
}
function haltV(){   // para a partida sem fechar o computador
  clearTimeout(vTimer);clearInterval(vTick);vTick=0;clearInterval(vMenuT);vMenuT=0;
  if(V){
    if(V.matched&&V.opp)net({t:'q',to:V.opp});
    if(V.mode==='wait'||V.mode==='host')net({t:'x'});
  }
  V=null;
}
function board(title,mode,opp,my){
  haltV();
  miniApi.box(title,'<div class="mg" id="gv" style="grid-template-columns:repeat(3,44px);gap:4px"></div><div class="mrow" id="gvx"></div><div class="mrow"><button id="gvn">NOVA</button></div>',true);
  const ov=document.getElementById('mini'),grid=ov.querySelector('#gv');
  V=newV(mode,opp,my);
  for(let i=0;i<9;i++){const b=document.createElement('button');b.style.cssText='width:44px;height:44px;font-size:18px;padding:0';b.onclick=()=>tapV(i);grid.appendChild(b);V.btn.push(b);}
  ov.querySelector('#gvn').onclick=()=>{
    if(V.mode==='join'||V.mode==='none')return;
    if(pvpV()){if(!V.over)return;net({t:'r',to:V.opp,rd:V.rd+1});}
    newRound(V.rd+1);
  };
  vTick=setInterval(tickV,250);
  drawV();
}
function startSoloV(){board('JOGO DA VELHA','solo');}
function startWaitV(){board('JOGO DA VELHA  MULTIPLAYER','wait');vHb=0;}
function challengeV(id){board('JOGO DA VELHA  MULTIPLAYER','join',id,'O');net({t:'j',to:id,n:myName()});}
function toWaitV(msg){
  const ov=document.getElementById('mini');
  haltV();board('JOGO DA VELHA  MULTIPLAYER','wait');vHb=0;
  if(ov&&window.miniApi)miniApi.say('AGUARDANDO OPONENTE'+(msg?' ('+msg+')':''));
}
function openVelha(){
  stop2048();haltV();
  const draw=()=>{
    const w=online()?waiters():[];
    miniApi.box('JOGO DA VELHA','<div class="pm"><button id="vm1">1 JOGADOR (CPU)</button>'+(online()?'<button id="vm2">MULTIPLAYER</button>':'')+w.map(q=>'<button data-c="'+q.id+'">DESAFIAR '+q.n.toUpperCase()+'</button>').join('')+'</div>',true);
    const ov=document.getElementById('mini');
    ov.querySelector('#vm1').onclick=startSoloV;
    const m2=ov.querySelector('#vm2');if(m2)m2.onclick=startWaitV;
    ov.querySelectorAll('[data-c]').forEach(b=>{b.onclick=()=>challengeV(b.dataset.c);});
    miniApi.say(online()?'MULTIPLAYER: JOGA CONTRA A CPU ATÉ ALGUÉM DESAFIAR':'');
    return w.map(q=>q.id).join(',');
  };
  let key=draw();
  vMenuT=setInterval(()=>{const w=(online()?waiters():[]).map(q=>q.id).join(',');if(w!==key)key=draw();},1000);
}
window.velhaNet=function(d){
  if(!d||typeof d.f!=='string'||d.f.length>12||d.f===me())return;
  const t=wnow();
  switch(d.t){
    case 'w':if(typeof d.n==='string'&&Number.isFinite(d.b))wait[d.f]={n:String(d.n).replace(/[^a-zA-Z0-9À-ÿ\s\-_.]/g,'').slice(0,12)||'Jogador',b:d.b|0,t};break;
    case 'x':delete wait[d.f];break;
    case 'j':
      if(V&&V.mode==='wait'&&d.to===me()){
        clearTimeout(vTimer);V.mode='host';V.opp=d.f;V.my='X';V.matched=true;V.lastIn=t;V.lastOut=t;
        V.b=new Array(9).fill(null);V.n=0;V.over=false;V.rd=0;V.turn='X';
        net({t:'s',to:d.f});delete wait[d.f];
        const e=document.getElementById('gvx');if(e){e.innerHTML='';delete e.dataset.k;}
        drawV();
      }
      break;
    case 's':
      if(V&&V.mode==='join'&&V.opp===d.f&&d.to===me()){V.mode='guest';V.my='O';V.matched=true;V.lastIn=t;V.lastOut=t;drawV();}
      break;
    case 'h':if(V&&V.opp===d.f&&d.to===me())V.lastIn=t;break;
    case 'm':
      if(V&&pvpV()&&V.opp===d.f&&d.to===me()&&!V.over){
        V.lastIn=t;
        if(V.turn===V.my||d.n!==V.n||!Number.isInteger(d.c)||d.c<0||d.c>8||V.b[d.c])break;
        placeV(d.c,V.turn);
      }
      break;
    case 'r':
      if(V&&pvpV()&&V.opp===d.f&&d.to===me()){V.lastIn=t;if(V.over&&d.rd===V.rd+1)newRound(d.rd);}
      break;
    case 'q':
      if(V&&V.opp===d.f&&d.to===me()){
        if(V.mode==='host')toWaitV('O oponente saiu');
        else if(V.mode==='guest'&&!V.over){V.over=true;V.xp=true;miniApi.say('O OPONENTE SAIU');}
        else if(V.mode==='join'){V.mode='none';vSay();}
      }
      break;
  }
};
function closeAll(){stop2048();haltV();}

if(window.miniApi){
  miniApi.register({k:'pc',n:'2048',open:open2048,close:closeAll});
  miniApi.register({k:'pc',n:'JOGO DA VELHA',open:openVelha,close:closeAll});
}
window.g2048={slide,slideLine,canMove,addTile,state:()=>K,move:move2048,newK};
window.velha={winner,cpuMove,state:()=>V,tap:tapV,waiters,wait:()=>wait};
})();
