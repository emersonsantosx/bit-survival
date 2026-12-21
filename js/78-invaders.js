/* ============ SPACE INVADERS DO FLIPERAMA (zumbis no lugar dos alienigenas) ============
   8 x 4 zumbis marcham de lado e descem ao tocar a borda, cada vez mais rapido quando sobram poucos. Um tiro seu por vez; eles atiram de volta.
   3 vidas, 3 abrigos que se desfazem, ondas que ficam mais rapidas. Mover: arrastar no quadro, botoes ◀ ▶ ou setas/AD. Atirar: botao FOGO, toque no quadro ou espaco.
   Limpar a primeira onda da um pouco de experiencia. */
(function(){
const W=240,H=190,COLS=8,ROWS=4,PY=176,SHIP=11;
const SPR=[
  ['..XXXXX..','.XXXXXXX.','XX.XXX.XX','XXXXXXXXX','..X...X..','.X.....X.'],
  ['..XXXXX..','.XXXXXXX.','XX.XXX.XX','XXXXXXXXX','.X.X.X.X.','X.......X']
];
const ROWCOL=['#c0634a','#e08a50','#8DA568','#5fb0e0'];
let S=null,raf=0,keyH=null,keyU=null,last=0;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
function bunkers(){
  const o=[];
  for(let b=0;b<3;b++)for(let r=0;r<3;r++)for(let c=0;c<6;c++){
    if(r===2&&(c===2||c===3))continue;
    o.push({x:30+b*74+c*6,y:146+r*5,w:6,h:5});
  }
  return o;
}
function wave(n){
  const al=[];
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)al.push({c,r,x:20+c*22,y:22+r*16,alive:true});
  return {al,dir:1,t:0,frame:0,fireT:1,wave:n};
}
function fresh(){
  const w=wave(1);
  return {...w,px:W/2,bullet:null,shots:[],bunk:bunkers(),lives:3,score:0,over:false,hit:0,left:false,right:false,tgt:null,fireReq:false,xp:false,msg:''};
}
const alive=s=>s.al.filter(a=>a.alive);
function fire(){const s=S;if(!s||s.over||s.bullet)return;s.bullet={x:s.px,y:PY-6};}
function step(dt){
  const s=S;if(!s||s.over)return;
  if(s.left)s.px-=130*dt;if(s.right)s.px+=130*dt;
  if(s.tgt!==null){const d=s.tgt-s.px,st=400*dt;s.px+=Math.abs(d)<st?d:Math.sign(d)*st;}
  s.px=cl(s.px,SHIP/2,W-SHIP/2);
  if(s.hit>0)s.hit-=dt;
  // marcha dos zumbis: quanto menos, mais rapido
  const av=alive(s);
  s.t+=dt;
  const iv=Math.max(.05,.016*av.length*(1-Math.min(.5,(s.wave-1)*.08)));
  if(s.t>=iv){
    s.t=0;s.frame^=1;
    const minX=Math.min(...av.map(a=>a.x)),maxX=Math.max(...av.map(a=>a.x))+9;
    if((s.dir>0&&maxX+4>W-4)||(s.dir<0&&minX-4<4)){s.dir=-s.dir;for(const a of av)a.y+=8;}
    else for(const a of av)a.x+=4*s.dir;
    if(av.some(a=>a.y+6>=PY-8)){s.lives=0;s.over=true;s.msg='OS ZUMBIS CHEGARAM';return;}
  }
  // tiro do jogador
  if(s.bullet){
    s.bullet.y-=230*dt;
    const b=s.bullet;
    for(const a of av){if(b.x>=a.x&&b.x<=a.x+9&&b.y>=a.y&&b.y<=a.y+7){a.alive=false;s.bullet=null;s.score+=10*(ROWS-a.r);break;}}
    if(s.bullet){
      const k=s.bunk.findIndex(q=>b.x>=q.x&&b.x<q.x+q.w&&b.y>=q.y&&b.y<q.y+q.h);
      if(k>=0){s.bunk.splice(k,1);s.bullet=null;}
      else if(b.y<0)s.bullet=null;
    }
  }
  // tiros dos zumbis
  s.fireT-=dt;
  if(s.fireT<=0&&s.shots.length<3&&av.length){
    s.fireT=Math.max(.35,1.1-s.wave*.1)*(.6+Math.random()*.8);
    const cols={};for(const a of av)if(!cols[a.c]||a.y>cols[a.c].y)cols[a.c]=a;
    const k=Object.keys(cols),a=cols[k[Math.floor(Math.random()*k.length)]];
    s.shots.push({x:a.x+4.5,y:a.y+8});
  }
  for(let i=s.shots.length-1;i>=0;i--){
    const q=s.shots[i];q.y+=(70+s.wave*8)*dt;
    const k=s.bunk.findIndex(z=>q.x>=z.x&&q.x<z.x+z.w&&q.y>=z.y&&q.y<z.y+z.h);
    if(k>=0){s.bunk.splice(k,1);s.shots.splice(i,1);continue;}
    if(s.hit<=0&&q.y>=PY-4&&q.y<=PY+5&&Math.abs(q.x-s.px)<=SHIP/2+1){
      s.shots.splice(i,1);s.lives--;s.hit=1;
      if(s.lives<=0){s.over=true;s.msg='FIM  '+s.score+' PONTOS';return;}
      continue;
    }
    if(q.y>H)s.shots.splice(i,1);
  }
  // onda limpa
  if(!alive(s).length){
    if(s.wave===1&&!s.xp){s.xp=true;if(window.miniApi)miniApi.xp();}
    const w=wave(s.wave+1);s.al=w.al;s.dir=1;s.t=0;s.fireT=1.2;s.wave=w.wave;s.bullet=null;s.shots=[];s.bunk=bunkers();
  }
}
function sprite(g,sp,x,y,col){g.fillStyle=col;sp.forEach((row,r)=>{for(let c=0;c<row.length;c++)if(row[c]==='X')g.fillRect(Math.round(x)+c,Math.round(y)+r,1,1);});}
function render(){
  const cv=document.getElementById('ivc');if(!cv||!S)return;
  const g=cv.getContext('2d'),s=S;
  g.fillStyle='#0c1018';g.fillRect(0,0,W,H);
  for(const a of s.al)if(a.alive)sprite(g,SPR[s.frame],a.x,a.y,ROWCOL[a.r]);
  g.fillStyle='#3b4a38';for(const q of s.bunk)g.fillRect(q.x,q.y,q.w,q.h);
  if(!(s.hit>0&&Math.floor(s.hit*10)%2)){g.fillStyle='#e8e0cc';g.fillRect(Math.round(s.px-SHIP/2),PY,SHIP,4);g.fillRect(Math.round(s.px-1),PY-3,3,3);}
  g.fillStyle='#fffbea';if(s.bullet)g.fillRect(Math.round(s.bullet.x),Math.round(s.bullet.y),1,4);
  g.fillStyle='#e8c040';for(const q of s.shots)g.fillRect(Math.round(q.x),Math.round(q.y),2,4);
  g.fillStyle='#2a3450';g.fillRect(0,PY+8,W,1);
  if(s.over){g.fillStyle='rgba(12,14,18,.78)';g.fillRect(0,H/2-24,W,48);g.fillStyle='#e8c040';g.font='bold 14px monospace';g.textAlign='center';g.fillText('FIM DE JOGO',W/2,H/2-4);g.font='9px monospace';g.fillStyle='#e8e4d8';g.fillText('TOQUE PARA JOGAR DE NOVO',W/2,H/2+14);}
  if(window.miniApi)miniApi.say(s.over?s.msg:'PONTOS '+s.score+'  VIDAS '+s.lives+'  ONDA '+s.wave);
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
  miniApi.box('SPACE INVADERS','<div class="mside"><canvas id="ivc" width="'+W+'" height="'+H+'" style="width:'+W*1.1+'px;height:'+H*1.1+'px"></canvas></div><div class="mrow"><button id="ivl">◀</button><button id="ivf">FOGO</button><button id="ivr">▶</button></div>',true);
  const ov=document.getElementById('mini'),cv=ov.querySelector('#ivc');
  S=fresh();
  const redo=()=>{if(S&&S.over){S=fresh();return true;}return false;};
  const hold=(id,k)=>{const b=ov.querySelector(id);const on=e=>{e.preventDefault();if(S&&!redo())S[k]=true;},off=()=>{if(S)S[k]=false;};b.onpointerdown=on;b.onpointerup=off;b.onpointerleave=off;b.onpointercancel=off;};
  hold('#ivl','left');hold('#ivr','right');
  ov.querySelector('#ivf').onclick=()=>{if(!redo())fire();};
  const tg=e=>{const r=cv.getBoundingClientRect();if(S)S.tgt=cl((e.clientX-r.left)/r.width*W,0,W);};
  let down=false,moved=false,sx=0;
  cv.onpointerdown=e=>{e.preventDefault();down=true;moved=false;sx=e.clientX;if(redo())return;tg(e);};
  cv.onpointermove=e=>{if(down){if(Math.abs(e.clientX-sx)>6)moved=true;tg(e);}};
  cv.onpointerup=cv.onpointercancel=()=>{if(down&&!moved)fire();down=false;if(S)S.tgt=null;};
  keyH=e=>{
    const c=e.code;
    if(c==='ArrowLeft'||c==='KeyA'){if(S&&!redo())S.left=true;}
    else if(c==='ArrowRight'||c==='KeyD'){if(S&&!redo())S.right=true;}
    else if(c==='Space'||c==='ArrowUp'){if(S&&!redo())fire();}
    else if(c==='Escape'){miniApi.close();}
    else return;
    e.preventDefault();e.stopPropagation();
  };
  keyU=e=>{if(!S)return;if(e.code==='ArrowLeft'||e.code==='KeyA')S.left=false;if(e.code==='ArrowRight'||e.code==='KeyD')S.right=false;};
  window.addEventListener('keydown',keyH,true);window.addEventListener('keyup',keyU,true);
  last=performance.now();raf=requestAnimationFrame(loop);
}
if(window.miniApi)miniApi.register({k:'arc',n:'SPACE INVADERS',open,close:stop});
window.invaders={state:()=>S,step,fire,fresh:()=>{S=fresh();return S;},alive,PY,W};
})();
