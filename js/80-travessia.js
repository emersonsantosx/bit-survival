/* ============ TRAVESSIA DO FLIPERAMA (atravessar as avenidas ate o abrigo) ============
   Botoes, setas, WASD ou deslizar o dedo no quadro; um toque no quadro anda para frente. Carros nas avenidas e zumbis no canteiro do meio.
   Cada travessia tem 30 segundos e deixa as ruas mais rapidas. Tres vidas. Comida no caminho vale pontos. Tres travessias rendem um pouco de experiencia.
   As faixas sao contas puras em cima do relogio (posX), entao o mesmo instante sempre tem os carros no mesmo lugar. */
(function(){
const C=14,COLS=13,ROWS=13,W=COLS*C,H=ROWS*C,LOOP=W+70,HOP=.11,TEMPO=30,START=ROWS-1;
const ROAD=[1,2,3,5,6,7,9,10,11],ZROW=4;
const KIND={moto:{len:12},carro:{len:24},van:{len:30},caminhao:{len:42},zumbi:{len:8}};
const CORES=['#b94a3a','#3f6fb0','#c9a23a','#4a8a5a','#8a5a9a','#c8c2b4'];
let S=null,raf=0,keyH=null,last=0,best=0;
/* faixas da fase: sentido alternado, velocidade crescente e espaco sempre suficiente para passar */
function lanes(level){
  const out={},rnd=Math.random,mul=Math.min(2.1,1+(level-1)*.13);
  ROAD.forEach((row,i)=>{
    const n=(level>=3&&i%3===1)?3:2;
    const sp=(20+rnd()*16+(row<4?6:0))*mul,dir=i%2?1:-1,off=rnd()*LOOP,cars=[];
    for(let k=0;k<n;k++){
      const pool=n===3?['moto','carro','carro']:['moto','carro','van','caminhao'];
      const t=pool[Math.floor(rnd()*pool.length)];
      cars.push({t,len:KIND[t].len,at:off+k*LOOP/n+rnd()*8,col:CORES[Math.floor(rnd()*CORES.length)]});
    }
    out[row]={v:sp*dir,cars};
  });
  const z=[],nz=level>=4?3:2;
  for(let k=0;k<nz;k++)z.push({t:'zumbi',len:8,at:k*LOOP/nz+rnd()*20,col:'#8DA568'});
  out[ZROW]={v:(9+Math.min(12,level*2))*(rnd()<.5?-1:1),cars:z};
  return out;
}
const posX=(ln,c,t)=>((c.at+ln.v*t)%LOOP+LOOP)%LOOP-50;
/* alguem acerta quem esta em (linha, pixel x) no instante t? */
function hit(ls,row,x,t){
  const ln=ls[row];if(!ln)return false;
  for(const c of ln.cars){const cx=posX(ln,c,t);if(x+10>cx+1&&x+4<cx+c.len-1)return true;}
  return false;
}
function food(){return {x:Math.floor(Math.random()*COLS),row:[2,6,8,10][Math.floor(Math.random()*4)]};}
function reset(){
  S.x=(COLS-1)/2;S.row=START;S.fx=S.x;S.fr=S.row;S.hop=0;S.time=TEMPO;S.moved=false;S.top=START;S.dead=0;S.face=0;
}
function fresh(){
  S={lives:3,level:1,score:0,t:0,crossed:0,xp:false,over:false,msg:'',flash:0,lanes:lanes(1),food:food()};
  reset();return S;
}
const say=()=>{if(window.miniApi&&S)miniApi.say((S.over?'FIM  ':'')+'PONTOS '+S.score+'  VIDAS '+Math.max(0,S.lives)+'  RECORDE '+best);};
function move(dx,dy){
  const s=S;if(!s)return;
  if(s.over){fresh();say();return;}
  if(s.dead>0||s.hop>0)return;
  const x=s.x+dx,row=s.row+dy;
  s.face=dy<0?0:dy>0?2:dx<0?3:1;
  if(x<0||x>=COLS||row<0||row>=ROWS)return;
  s.fx=s.x;s.fr=s.row;s.x=x;s.row=row;s.hop=HOP;s.moved=true;
  if(row<s.top){s.score+=10*(s.top-row);s.top=row;if(s.score>best)best=s.score;say();}
}
function die(why){
  const s=S;s.lives--;s.dead=.9;s.hop=0;s.msg=why;
  if(s.lives<=0){s.over=true;s.dead=0;}
  say();
}
function arrive(){
  const s=S;
  s.score+=100+Math.ceil(s.time)*3;s.crossed++;s.level++;if(s.score>best)best=s.score;
  if(s.crossed>=3&&!s.xp){s.xp=true;if(window.miniApi)miniApi.xp();}
  s.lanes=lanes(s.level);s.food=food();s.flash=1.2;reset();say();
}
/* posicao na tela (com o pulo entre uma casa e outra) */
function where(){
  const s=S,k=s.hop>0?1-s.hop/HOP:1;
  return {x:(s.fx+(s.x-s.fx)*k)*C,row:s.fr+(s.row-s.fr)*k,lift:s.hop>0?Math.sin(k*Math.PI)*3:0};
}
function step(dt){
  const s=S;if(!s||s.over)return;
  s.t+=dt;s.flash=Math.max(0,s.flash-dt);
  if(s.dead>0){s.dead-=dt;if(s.dead<=0){reset();say();}return;}
  if(s.hop>0)s.hop=Math.max(0,s.hop-dt);
  if(s.moved){s.time-=dt;if(s.time<=0){die('TEMPO');return;}}
  const p=where(),row=Math.round(p.row);
  if(hit(s.lanes,row,p.x,s.t)){die(row===ZROW?'ZUMBI':'BATEU');return;}
  if(s.hop===0){
    if(s.food&&s.food.x===s.x&&s.food.row===s.row){s.food=null;s.score+=50;if(s.score>best)best=s.score;say();}
    if(s.row===0)arrive();
  }
}
/* ---------- desenho ---------- */
function car(g,c,x,y,dir){
  const L=c.len,X=Math.round(x),r=(a,b,w,h,col)=>{g.fillStyle=col;g.fillRect(a,b,w,h);};
  r(X+1,y+11,L-1,2,'rgba(0,0,0,.35)');
  if(c.t==='moto'){r(X,y+8,3,4,'#0c0e12');r(X+L-3,y+8,3,4,'#0c0e12');r(X+2,y+6,L-4,4,c.col);r(X+4,y+1,4,6,'#2a3040');r(X+4,y,4,2,'#d8a878');}
  else{
    r(X,y+4,L,7,c.col);r(X,y+9,L,2,'rgba(0,0,0,.3)');
    const teto=c.t==='carro'?[5,L-11]:c.t==='van'?[2,L-7]:(dir>0?[L-11,9]:[2,9]);
    r(X+teto[0],y+1,teto[1],5,c.col);r(X+teto[0],y+1,teto[1],2,'rgba(255,255,255,.28)');
    r(dir>0?X+teto[0]+teto[1]-3:X+teto[0],y+3,3,3,'#a8d0e8');
    if(c.t==='caminhao'){const bx=dir>0?X:X+12;r(bx,y,L-12,9,'#8a8478');r(bx,y,L-12,2,'#b4ae9e');r(bx+(L-12>>1),y+2,1,7,'#5a554c');}
    r(X+3,y+10,4,3,'#0c0e12');r(X+L-7,y+10,4,3,'#0c0e12');
  }
  r(dir>0?X+L-1:X,y+7,1,2,'#fff0a0');r(dir>0?X:X+L-1,y+7,1,2,'#e84a4a');
}
function zombie(g,x,y,t){
  const r=(a,b,w,h,col)=>{g.fillStyle=col;g.fillRect(a,b,w,h);},X=Math.round(x),p=Math.floor(t*4)%2;
  r(X,y+12,8,1,'rgba(0,0,0,.35)');r(X+2,y+1,5,5,'#8DA568');r(X+3,y+3,1,1,'#c0302a');r(X+5,y+3,1,1,'#c0302a');
  r(X+1,y+6,7,4,'#5a4a3a');r(X,y+6+p,1,3,'#8DA568');r(X+8,y+7-p,1,3,'#8DA568');r(X+2,y+10,2,2+p,'#2a2e36');r(X+5,y+10,2,3-p,'#2a2e36');
}
function hero(g,x,y,face){
  const r=(a,b,w,h,col)=>{g.fillStyle=col;g.fillRect(a,b,w,h);},X=Math.round(x)+3,Y=Math.round(y);
  r(X,Y+12,8,1,'rgba(0,0,0,.35)');r(X+1,Y+1,6,5,'#e8c8a0');r(X+1,Y,6,face===0?5:2,'#3a2416');
  if(face!==0){const e=face===3?[2,4]:face===1?[3,5]:[2,5];r(X+e[0],Y+3,1,1,'#14100c');r(X+e[1],Y+3,1,1,'#14100c');}
  r(X+1,Y+6,6,4,'#4a70c8');if(face===0)r(X+2,Y+6,4,4,'#7a5a30');r(X,Y+6,1,4,'#e8c8a0');r(X+7,Y+6,1,4,'#e8c8a0');r(X+1,Y+10,2,3,'#2a3450');r(X+5,Y+10,2,3,'#2a3450');
}
function render(){
  const cv=document.getElementById('trc');if(!cv||!S)return;
  const g=cv.getContext('2d'),s=S,r=(a,b,w,h,col)=>{g.fillStyle=col;g.fillRect(a,b,w,h);};
  for(let row=0;row<ROWS;row++){
    const y=row*C;
    if(ROAD.includes(row)){r(0,y,W,C,'#2b2f37');if(ROAD.includes(row-1))for(let x=3;x<W;x+=22)r(x,y,9,1,'#c8b860');else r(0,y,W,1,'#7a808c');if(!ROAD.includes(row+1))r(0,y+C-1,W,1,'#7a808c');}
    else if(row===0){r(0,y,W,C,'#7a4a38');for(let x=0;x<W;x+=14){r(x,y+4,13,1,'#5a3428');r(x+6,y+9,13,1,'#5a3428');}}
    else{r(0,y,W,C,row===ZROW?'#3a4434':'#565c66');for(let x=5;x<W;x+=17)r(x,y+4+(x%7),2,2,row===ZROW?'#4c5a3c':'#6a707a');}
  }
  // portas do abrigo, com lampiao aceso
  for(const x of [C*2,C*6,C*10]){r(x+1,1,12,13,'#2a1a10');r(x+2,2,10,12,'#8a6a3a');r(x+9,8,2,2,'#e8c040');r(x+5,3,4,2,'#ffe890');}
  if(s.food){const fx=s.food.x*C+4,fy=s.food.row*C+3;r(fx,fy,6,8,'#b0b6be');r(fx,fy+2,6,4,'#c0483a');r(fx+1,fy,4,1,'#e8ecf0');}
  for(let row=1;row<ROWS;row++){
    const ln=s.lanes[row];
    if(ln)for(const c of ln.cars){const x=posX(ln,c,s.t);if(x>W||x+c.len<0)continue;if(c.t==='zumbi')zombie(g,x,row*C,s.t+c.at);else car(g,c,x,row*C,Math.sign(ln.v));}
    if(!s.over){const p=where();if(Math.round(p.row)===row){
      if(s.dead>0){r(Math.round(p.x)+2,row*C+6,10,6,'#8a1c1c');r(Math.round(p.x)+4,row*C+4,5,9,'#a82828');}
      else hero(g,p.x,p.row*C-p.lift,s.face);
    }}
  }
  if(!s.over&&Math.round(where().row)===0)hero(g,where().x,0,0);
  r(0,H-2,Math.round(W*Math.max(0,s.time)/TEMPO),2,s.time<8?'#e84a4a':'#8DA568');
  g.textAlign='center';g.font='bold 11px monospace';
  if(s.over){r(0,H/2-22,W,44,'rgba(12,14,18,.82)');g.fillStyle='#e8c040';g.fillText('FIM DE JOGO',W/2,H/2-5);g.font='8px monospace';g.fillStyle='#e8e4d8';g.fillText('TOQUE PARA TENTAR DE NOVO',W/2,H/2+11);}
  else if(s.dead>0){g.fillStyle='#ffd0c0';g.fillText(s.msg==='TEMPO'?'TEMPO ESGOTADO':s.msg==='ZUMBI'?'UM ZUMBI TE PEGOU':'ATROPELADO',W/2,H/2-3);}
  else if(s.flash>0){r(0,H/2-12,W,20,'rgba(12,14,18,.7)');g.fillStyle='#e8c040';g.fillText('NO ABRIGO! FASE '+s.level,W/2,H/2+2);}
}
function loop(now){raf=requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000||0);last=now;step(dt);render();}
function stop(){
  if(raf){cancelAnimationFrame(raf);raf=0;}
  if(keyH){window.removeEventListener('keydown',keyH,true);keyH=null;}
  S=null;
}
const DIR={u:[0,-1],d:[0,1],l:[-1,0],r:[1,0]};
function open(){
  stop();
  miniApi.box('TRAVESSIA','<div class="mside"><canvas id="trc" width="'+W+'" height="'+H+'" style="width:'+Math.round(W*1.3)+'px;height:'+Math.round(H*1.3)+'px"></canvas><div class="dp"><button data-d="u" style="grid-column:2">▲</button><button data-d="l" style="grid-column:1;grid-row:2">◀</button><button data-d="d" style="grid-column:2;grid-row:2">▼</button><button data-d="r" style="grid-column:3;grid-row:2">▶</button></div></div>',true);
  const ov=document.getElementById('mini'),cv=ov.querySelector('#trc');
  fresh();say();
  const go=d=>move(DIR[d][0],DIR[d][1]);
  ov.querySelectorAll('button[data-d]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();go(b.dataset.d);};});
  let sx=0,sy=0,down=false;
  cv.onpointerdown=e=>{e.preventDefault();down=true;sx=e.clientX;sy=e.clientY;};
  cv.onpointerup=e=>{
    if(!down)return;down=false;
    const dx=e.clientX-sx,dy=e.clientY-sy;
    if(Math.max(Math.abs(dx),Math.abs(dy))<14)go('u');else go(Math.abs(dx)>Math.abs(dy)?(dx>0?'r':'l'):(dy>0?'d':'u'));
  };
  cv.onpointercancel=()=>{down=false;};
  keyH=e=>{
    const m={ArrowUp:'u',ArrowDown:'d',ArrowLeft:'l',ArrowRight:'r',KeyW:'u',KeyS:'d',KeyA:'l',KeyD:'r',Space:'u'}[e.code];
    if(m){if(!e.repeat)go(m);}
    else if(e.code==='Escape')miniApi.close();
    else return;
    e.preventDefault();e.stopPropagation();
  };
  window.addEventListener('keydown',keyH,true);
  last=performance.now();raf=requestAnimationFrame(loop);
}
if(window.miniApi)miniApi.register({k:'arc',n:'TRAVESSIA',open,close:stop});
window.travessia={state:()=>S,fresh,step,move,lanes,hit,posX,where,C,COLS,ROWS,HOP,TEMPO,ZROW,ROAD,KIND,LOOP};
})();
