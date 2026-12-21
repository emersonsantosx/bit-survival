/* ============ TETRIS DO FLIPERAMA ============
   Campo de 10 x 20, 7 pecas sorteadas em "sacos" (todas aparecem antes de repetir), peca fantasma, proxima peca, linhas que valem 100/300/500/800 vezes a fase
   e queda mais rapida a cada 10 linhas. Controles: botoes ◀ ▶ ▼ ↻ ⤓, setas/AD/W/espaco, ou no quadro: arrastar de lado move, toque gira, deslizar para baixo derruba.
   Chegar a 10 linhas da um pouco de experiencia. */
(function(){
const CW=10,CH=20,CS=11;
const SHAPES={
  I:[[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
  O:[[1,1],[1,1]],
  T:[[0,1,0],[1,1,1],[0,0,0]],
  S:[[0,1,1],[1,1,0],[0,0,0]],
  Z:[[1,1,0],[0,1,1],[0,0,0]],
  J:[[1,0,0],[1,1,1],[0,0,0]],
  L:[[0,0,1],[1,1,1],[0,0,0]]
};
const KEYS=['I','O','T','S','Z','J','L'];
const COL={I:'#5fb0e0',O:'#e8c030',T:'#a060c0',S:'#8DA568',Z:'#c0634a',J:'#4a70c8',L:'#e08a50'};
let S=null,raf=0,keyH=null,keyU=null,last=0;
const rotate=m=>m[0].map((_,c)=>m.map(r=>r[c]).reverse());   // horario
function collide(b,m,x,y){
  for(let r=0;r<m.length;r++)for(let c=0;c<m[r].length;c++){
    if(!m[r][c])continue;
    const X=x+c,Y=y+r;
    if(X<0||X>=CW||Y>=CH)return true;
    if(Y>=0&&b[Y][X])return true;
  }
  return false;
}
function clearLines(b){
  const keep=b.filter(row=>row.some(v=>!v)),n=CH-keep.length;
  while(keep.length<CH)keep.unshift(new Array(CW).fill(0));
  return {board:keep,n};
}
function bag(){const a=KEYS.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function nextKey(s){if(!s.bag.length)s.bag=bag();return s.bag.pop();}
function spawn(s){
  const t=s.next;s.next=nextKey(s);
  const m=SHAPES[t].map(r=>r.slice());
  s.cur={t,m,x:Math.floor((CW-m[0].length)/2),y:t==='I'?-1:0};
  if(collide(s.board,s.cur.m,s.cur.x,s.cur.y))s.over=true;
}
function fresh(){
  const s={board:Array.from({length:CH},()=>new Array(CW).fill(0)),bag:[],cur:null,next:null,score:0,lines:0,level:1,over:false,t:0,hold:{l:0,r:0,d:false},rep:0,xp:false,best:S?S.best:0};
  s.next=nextKey(s);spawn(s);
  return s;
}
const interval=s=>Math.max(.07,.8-(s.level-1)*.07);
function lock(){
  const s=S,c=s.cur;
  c.m.forEach((row,r)=>row.forEach((v,cc)=>{if(v&&c.y+r>=0)s.board[c.y+r][c.x+cc]=c.t;}));
  const res=clearLines(s.board);s.board=res.board;
  if(res.n){
    s.lines+=res.n;s.score+=[0,100,300,500,800][res.n]*s.level;
    s.level=1+Math.floor(s.lines/10);
    if(s.lines>=10&&!s.xp){s.xp=true;if(window.miniApi)miniApi.xp();}
  }
  if(s.score>s.best)s.best=s.score;
  spawn(s);s.t=0;
}
function move(dx){const s=S;if(!s||s.over)return false;if(!collide(s.board,s.cur.m,s.cur.x+dx,s.cur.y)){s.cur.x+=dx;return true;}return false;}
function rot(){
  const s=S;if(!s||s.over||s.cur.t==='O')return;
  const m=rotate(s.cur.m);
  for(const k of [0,-1,1,-2,2]){if(!collide(s.board,m,s.cur.x+k,s.cur.y)){s.cur.m=m;s.cur.x+=k;return;}}
}
function drop1(){const s=S;if(!s||s.over)return false;if(!collide(s.board,s.cur.m,s.cur.x,s.cur.y+1)){s.cur.y++;return true;}return false;}
function hard(){
  const s=S;if(!s||s.over)return;
  let n=0;while(drop1())n++;
  s.score+=n*2;lock();
}
function ghostY(){const s=S;let y=s.cur.y;while(!collide(s.board,s.cur.m,s.cur.x,y+1))y++;return y;}
function step(dt){
  const s=S;if(!s||s.over)return;
  // repeticao das setas
  const dir=s.hold.l?-1:s.hold.r?1:0;
  if(dir){s.rep-=dt;if(s.rep<=0){move(dir);s.rep=.05;}}
  s.t+=dt;
  const iv=s.hold.d?Math.min(.04,interval(s)):interval(s);
  while(s.t>=iv&&!s.over){
    s.t-=iv;
    if(!drop1()){lock();break;}
    if(s.hold.d)s.score+=1;
  }
}
function cell(g,x,y,col,a){g.globalAlpha=a||1;g.fillStyle=col;g.fillRect(x+1,y+1,CS-2,CS-2);g.fillStyle='rgba(255,255,255,.28)';g.fillRect(x+1,y+1,CS-2,2);g.globalAlpha=1;}
function render(){
  const cv=document.getElementById('ttc');if(!cv||!S)return;
  const g=cv.getContext('2d'),s=S;
  g.fillStyle='#0c1018';g.fillRect(0,0,CW*CS,CH*CS);
  g.fillStyle='#161b26';for(let x=1;x<CW;x++)g.fillRect(x*CS,0,1,CH*CS);for(let y=1;y<CH;y++)g.fillRect(0,y*CS,CW*CS,1);
  for(let r=0;r<CH;r++)for(let c=0;c<CW;c++)if(s.board[r][c])cell(g,c*CS,r*CS,COL[s.board[r][c]]);
  if(!s.over){
    const gy=ghostY();
    s.cur.m.forEach((row,r)=>row.forEach((v,c)=>{if(v){if(gy+r>=0)cell(g,(s.cur.x+c)*CS,(gy+r)*CS,COL[s.cur.t],.25);if(s.cur.y+r>=0)cell(g,(s.cur.x+c)*CS,(s.cur.y+r)*CS,COL[s.cur.t]);}}));
  }
  if(s.over){g.fillStyle='rgba(12,14,18,.78)';g.fillRect(0,CH*CS/2-24,CW*CS,48);g.fillStyle='#e8c040';g.font='bold 13px monospace';g.textAlign='center';g.fillText('FIM DE JOGO',CW*CS/2,CH*CS/2-3);g.font='8px monospace';g.fillStyle='#e8e4d8';g.fillText('TOQUE PARA RECOMEÇAR',CW*CS/2,CH*CS/2+12);}
  const nc=document.getElementById('ttn');
  if(nc){
    const n=nc.getContext('2d');n.fillStyle='#0c1018';n.fillRect(0,0,nc.width,nc.height);
    const m=SHAPES[s.next],ox=Math.floor((4-m[0].length)*CS/2),oy=Math.floor((3-m.length)*CS/2)+CS/2;
    m.forEach((row,r)=>row.forEach((v,c)=>{if(v)cell(n,ox+c*CS+2,oy+r*CS,COL[s.next]);}));
  }
  const side=document.getElementById('ttinfo');
  if(side)side.textContent='PONTOS '+s.score+'\nLINHAS '+s.lines+'\nFASE '+s.level+'\nRECORDE '+s.best;
}
function loop(now){raf=requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000||0);last=now;step(dt);render();}
function stop(){
  if(raf){cancelAnimationFrame(raf);raf=0;}
  if(keyH){window.removeEventListener('keydown',keyH,true);keyH=null;}
  if(keyU){window.removeEventListener('keyup',keyU,true);keyU=null;}
  S=null;
}
function open(){
  stop();
  miniApi.box('TETRIS','<div class="mside"><canvas id="ttc" width="'+CW*CS+'" height="'+CH*CS+'" style="width:'+CW*CS*1.05+'px;height:'+CH*CS*1.05+'px"></canvas><div style="display:flex;flex-direction:column;gap:8px;align-items:center"><canvas id="ttn" width="'+4*CS+'" height="'+3*CS+'" style="width:'+4*CS*1.05+'px;height:'+3*CS*1.05+'px"></canvas><div id="ttinfo" style="font-size:8px;line-height:1.6;white-space:pre"></div><div class="dp"><button id="ttrot" style="grid-column:2">↻</button><button id="ttl" style="grid-column:1;grid-row:2">◀</button><button id="ttd" style="grid-column:2;grid-row:2">▼</button><button id="ttr" style="grid-column:3;grid-row:2">▶</button><button id="tth" style="grid-column:1/4;grid-row:3;width:auto">⤓ DERRUBAR</button></div></div></div>',true);
  const ov=document.getElementById('mini'),cv=ov.querySelector('#ttc');
  S=fresh();
  const redo=()=>{if(S&&S.over){S=fresh();return true;}return false;};
  const hold=(id,k)=>{const b=ov.querySelector(id);
    const on=e=>{e.preventDefault();if(!S||redo())return;if(k==='d'){S.hold.d=true;}else{S.hold.l=k==='l'?1:0;S.hold.r=k==='r'?1:0;move(k==='l'?-1:1);S.rep=.16;}};
    const off=()=>{if(!S)return;if(k==='d')S.hold.d=false;else if(k==='l')S.hold.l=0;else S.hold.r=0;};
    b.onpointerdown=on;b.onpointerup=off;b.onpointerleave=off;b.onpointercancel=off;};
  hold('#ttl','l');hold('#ttr','r');hold('#ttd','d');
  ov.querySelector('#ttrot').onclick=()=>{if(!redo())rot();};
  ov.querySelector('#tth').onclick=()=>{if(!redo())hard();};
  let px=0,py=0,mx=0,moved=false,down=false;
  cv.onpointerdown=e=>{e.preventDefault();down=true;px=mx=e.clientX;py=e.clientY;moved=false;};
  cv.onpointermove=e=>{if(!down||!S)return;const st=cv.getBoundingClientRect().width/CW;while(e.clientX-mx>st){move(1);mx+=st;moved=true;}while(mx-e.clientX>st){move(-1);mx-=st;moved=true;}};
  cv.onpointerup=e=>{
    if(!down)return;down=false;
    if(redo())return;
    const dy=e.clientY-py;
    if(dy>40&&Math.abs(e.clientX-px)<30)hard();else if(!moved&&Math.abs(dy)<12)rot();
  };
  cv.onpointercancel=()=>{down=false;};
  keyH=e=>{
    const c=e.code;let h=true;
    if(c==='ArrowLeft'||c==='KeyA'){if(S&&!redo()){S.hold.l=1;S.hold.r=0;move(-1);S.rep=.16;}}
    else if(c==='ArrowRight'||c==='KeyD'){if(S&&!redo()){S.hold.r=1;S.hold.l=0;move(1);S.rep=.16;}}
    else if(c==='ArrowDown'||c==='KeyS'){if(S&&!redo())S.hold.d=true;}
    else if(c==='ArrowUp'||c==='KeyW'){if(S&&!redo())rot();}
    else if(c==='Space'){if(S&&!redo())hard();}
    else if(c==='Escape'){miniApi.close();}
    else h=false;
    if(h){e.preventDefault();e.stopPropagation();}
  };
  keyU=e=>{if(!S)return;const c=e.code;if(c==='ArrowLeft'||c==='KeyA')S.hold.l=0;else if(c==='ArrowRight'||c==='KeyD')S.hold.r=0;else if(c==='ArrowDown'||c==='KeyS')S.hold.d=false;};
  window.addEventListener('keydown',keyH,true);window.addEventListener('keyup',keyU,true);
  last=performance.now();raf=requestAnimationFrame(loop);
}
if(window.miniApi)miniApi.register({k:'arc',n:'TETRIS',open,close:stop});
window.tetris={state:()=>S,step,move,rot,hard,fresh:()=>{S=fresh();return S;},collide,clearLines,rotate,SHAPES,CW,CH};
})();
