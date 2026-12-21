/* ============ BREAKOUT DO FLIPERAMA ============
   Raquete embaixo, bola que quebra tijolos, 3 vidas e fases que ficam mais rapidas. Arrastar o dedo no quadro, botoes ◀ ▶ ou setas/AD mexem a raquete;
   tocar no quadro, no botao LANCAR ou na barra de espaco solta a bola. Limpar a primeira fase da um pouco de experiencia. */
(function(){
const W=240,H=180,PW=36,PH=5,PY=168,BR=3,COLS=8,ROWS=5,BW=26,BH=9;
const ROWCOL=['#c0634a','#e08a50','#e8c030','#8DA568','#5fb0e0'];
let S=null,raf=0,keyH=null,keyU=null,last=0;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
function makeBricks(level){
  const o=[];
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
    if(level>=2&&((r+c)%7===0))continue;   // buracos nas fases seguintes
    o.push({x:8+c*28,y:22+r*11,hp:(level>=3&&r===0)?2:1,r});
  }
  return o;
}
function speed(l){return Math.min(210,115+l*14);}
function fresh(prev){
  const s={px:W/2-PW/2,bx:W/2,by:PY-BR,vx:0,vy:0,stuck:true,bricks:makeBricks(1),score:0,lives:3,level:1,over:false,left:false,right:false,tgt:null,xp:false,msg:''};
  return s;
}
function launch(){
  const s=S;if(!s||s.over||!s.stuck)return;
  s.stuck=false;const a=(Math.random()*.6-.3),sp=speed(s.level);
  s.vx=sp*Math.sin(a);s.vy=-sp*Math.cos(a);
}
function loseLife(){
  const s=S;s.lives--;s.stuck=true;s.vx=s.vy=0;
  if(s.lives<=0){s.over=true;s.msg='FIM  '+s.score+' PONTOS';}
}
function step(dt){
  const s=S;if(!s||s.over)return;
  // raquete
  if(s.left)s.px-=200*dt;if(s.right)s.px+=200*dt;
  if(s.tgt!==null){const d=s.tgt-PW/2-s.px,st=520*dt;s.px+=Math.abs(d)<st?d:Math.sign(d)*st;}
  s.px=cl(s.px,0,W-PW);
  if(s.stuck){s.bx=s.px+PW/2;s.by=PY-BR;return;}
  let left=dt;
  while(left>0&&!s.over&&!s.stuck){
    const h=Math.min(left,1/120);left-=h;
    s.bx+=s.vx*h;s.by+=s.vy*h;
    if(s.bx<BR){s.bx=BR;s.vx=Math.abs(s.vx);}
    else if(s.bx>W-BR){s.bx=W-BR;s.vx=-Math.abs(s.vx);}
    if(s.by<BR){s.by=BR;s.vy=Math.abs(s.vy);}
    // raquete
    if(s.vy>0&&s.by+BR>=PY&&s.by+BR<=PY+PH+4&&s.bx>=s.px-2&&s.bx<=s.px+PW+2){
      const rel=cl((s.bx-(s.px+PW/2))/(PW/2),-1,1),a=rel*Math.PI/3,sp=speed(s.level);
      s.vx=sp*Math.sin(a);s.vy=-sp*Math.cos(a);s.by=PY-BR;
    }
    // tijolos: um por passo
    for(let i=0;i<s.bricks.length;i++){
      const k=s.bricks[i];
      if(s.bx+BR>k.x&&s.bx-BR<k.x+BW&&s.by+BR>k.y&&s.by-BR<k.y+BH){
        const ox=Math.min(s.bx+BR-k.x,k.x+BW-(s.bx-BR)),oy=Math.min(s.by+BR-k.y,k.y+BH-(s.by-BR));
        if(ox<oy)s.vx=(s.bx<k.x+BW/2?-1:1)*Math.abs(s.vx);else s.vy=(s.by<k.y+BH/2?-1:1)*Math.abs(s.vy);
        k.hp--;
        if(k.hp<=0){s.bricks.splice(i,1);s.score+=10*(ROWS-k.r);}else s.score+=2;
        break;
      }
    }
    if(!s.bricks.length){
      if(s.level===1&&!s.xp){s.xp=true;if(window.miniApi)miniApi.xp();}
      s.level++;s.bricks=makeBricks(s.level);s.stuck=true;s.vx=s.vy=0;
    }
    if(s.by>H+BR)loseLife();
  }
}
function render(){
  const cv=document.getElementById('bkc');if(!cv||!S)return;
  const g=cv.getContext('2d'),s=S;
  g.fillStyle='#0c1018';g.fillRect(0,0,W,H);
  for(const k of s.bricks){g.fillStyle=ROWCOL[k.r];g.fillRect(k.x,k.y,BW,BH);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(k.x,k.y,BW,2);if(k.hp>1){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(k.x+2,k.y+4,BW-4,3);}}
  g.fillStyle='#e8e0cc';g.fillRect(Math.round(s.px),PY,PW,PH);g.fillStyle='#8DA568';g.fillRect(Math.round(s.px),PY,PW,1);
  g.fillStyle='#fffbea';g.fillRect(Math.round(s.bx-BR),Math.round(s.by-BR),BR*2,BR*2);
  if(s.stuck&&!s.over){g.fillStyle='#8a94b0';g.font='9px monospace';g.textAlign='center';g.fillText('TOQUE PARA LANÇAR',W/2,H/2+30);}
  if(s.over){g.fillStyle='rgba(12,14,18,.75)';g.fillRect(0,H/2-24,W,48);g.fillStyle='#e8c040';g.font='bold 14px monospace';g.textAlign='center';g.fillText('FIM DE JOGO',W/2,H/2-4);g.font='9px monospace';g.fillStyle='#e8e4d8';g.fillText('TOQUE PARA JOGAR DE NOVO',W/2,H/2+14);}
  if(window.miniApi)miniApi.say(s.over?s.msg:'PONTOS '+s.score+'  VIDAS '+s.lives+'  FASE '+s.level);
}
function loop(now){
  raf=requestAnimationFrame(loop);
  const dt=Math.min(.05,(now-last)/1000||0);last=now;
  step(dt);render();
}
function stop(){
  if(raf){cancelAnimationFrame(raf);raf=0;}
  if(keyH){window.removeEventListener('keydown',keyH,true);keyH=null;}
  if(keyU){window.removeEventListener('keyup',keyU,true);keyU=null;}
  S=null;
}
function open(){
  stop();
  miniApi.box('BREAKOUT','<div class="mside"><canvas id="bkc" width="'+W+'" height="'+H+'" style="width:'+W*1.1+'px;height:'+H*1.1+'px"></canvas></div><div class="mrow"><button id="bkl">◀</button><button id="bkf">LANÇAR</button><button id="bkr">▶</button></div>',true);
  const ov=document.getElementById('mini'),cv=ov.querySelector('#bkc');
  S=fresh();
  const hold=(id,k)=>{const b=ov.querySelector(id);const on=e=>{e.preventDefault();if(S)S[k]=true;},off=()=>{if(S)S[k]=false;};b.onpointerdown=on;b.onpointerup=off;b.onpointerleave=off;b.onpointercancel=off;};
  hold('#bkl','left');hold('#bkr','right');
  ov.querySelector('#bkf').onclick=()=>{if(S&&S.over)S=fresh();else launch();};
  const tg=e=>{const r=cv.getBoundingClientRect();if(S)S.tgt=cl((e.clientX-r.left)/r.width*W,0,W);};
  let down=false;
  cv.onpointerdown=e=>{e.preventDefault();down=true;if(S&&S.over){S=fresh();return;}tg(e);launch();};
  cv.onpointermove=e=>{if(down)tg(e);};
  cv.onpointerup=cv.onpointercancel=()=>{down=false;if(S)S.tgt=null;};
  keyH=e=>{
    const c=e.code;
    if(c==='ArrowLeft'||c==='KeyA'){if(S)S.left=true;e.preventDefault();e.stopPropagation();}
    else if(c==='ArrowRight'||c==='KeyD'){if(S)S.right=true;e.preventDefault();e.stopPropagation();}
    else if(c==='Space'||c==='ArrowUp'){if(S&&S.over)S=fresh();else launch();e.preventDefault();e.stopPropagation();}
    else if(c==='Escape'){miniApi.close();e.preventDefault();e.stopPropagation();}
  };
  keyU=e=>{if(!S)return;if(e.code==='ArrowLeft'||e.code==='KeyA')S.left=false;if(e.code==='ArrowRight'||e.code==='KeyD')S.right=false;};
  window.addEventListener('keydown',keyH,true);window.addEventListener('keyup',keyU,true);
  last=performance.now();raf=requestAnimationFrame(loop);
}
if(window.miniApi)miniApi.register({k:'arc',n:'BREAKOUT',open,close:stop});
window.breakout={state:()=>S,step,launch,fresh:()=>{S=fresh();return S;},makeBricks,PY,PW,W,H};
})();
