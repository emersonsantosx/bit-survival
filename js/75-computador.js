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

/* ---------- jogo da velha ---------- */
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
let V=null,tally={v:0,e:0,d:0},vTimer=0;
function openVelha(){
  stop2048();
  miniApi.box('JOGO DA VELHA','<div class="mg" id="gv" style="grid-template-columns:repeat(3,44px);gap:4px"></div><div class="mrow"><button id="gvn">NOVA</button></div>',true);
  const ov=document.getElementById('mini'),grid=ov.querySelector('#gv'),btn=[];
  for(let i=0;i<9;i++){const b=document.createElement('button');b.style.cssText='width:44px;height:44px;font-size:18px;padding:0';b.onclick=()=>tapV(i);grid.appendChild(b);btn.push(b);}
  V={b:new Array(9).fill(null),turn:'X',over:false,btn,xp:false};
  ov.querySelector('#gvn').onclick=()=>{clearTimeout(vTimer);V.b=new Array(9).fill(null);V.turn='X';V.over=false;drawV();};
  drawV();
}
function drawV(){
  if(!V)return;
  V.btn.forEach((e,i)=>{e.textContent=V.b[i]||'';e.style.color=V.b[i]==='X'?'#e8e0cc':'#c0634a';});
  const w=winner(V.b);
  miniApi.say(w==='X'?'VOCÊ VENCEU!':w==='O'?'A CPU VENCEU':w==='d'?'EMPATE':'SUA VEZ (X)  V '+tally.v+'  E '+tally.e+'  D '+tally.d);
}
function endV(w){
  V.over=true;
  if(w==='X'){tally.v++;if(!V.xp){V.xp=true;miniApi.xp();}}else if(w==='O')tally.d++;else tally.e++;
}
function tapV(i){
  if(!V||V.over||V.turn!=='X'||V.b[i])return;
  V.b[i]='X';const w=winner(V.b);
  if(w){endV(w);drawV();return;}
  V.turn='O';drawV();
  vTimer=setTimeout(()=>{
    if(!V||V.over)return;
    V.b[cpuMove(V.b)]='O';V.turn='X';
    const w2=winner(V.b);if(w2)endV(w2);
    drawV();
  },450);
}
function closeAll(){stop2048();clearTimeout(vTimer);V=null;}

if(window.miniApi){
  miniApi.register({k:'pc',n:'2048',open:open2048,close:closeAll});
  miniApi.register({k:'pc',n:'JOGO DA VELHA',open:openVelha,close:closeAll});
}
window.g2048={slide,slideLine,canMove,addTile,state:()=>K,move:move2048,newK};
window.velha={winner,cpuMove,state:()=>V,tap:tapV};
})();
