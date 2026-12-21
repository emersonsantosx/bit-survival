/* ============ CORRIDA INFINITA DO FLIPERAMA (sobrevivente fugindo de zumbis) ============
   Toque em qualquer lugar do quadro, no botao PULAR, na seta para cima ou no espaco para pular caixas, barricadas e zumbis; segurar pula mais alto.
   A velocidade sobe com o tempo e a pontuacao e a distancia em metros. Chegar a 300 m da um pouco de experiencia. */
(function(){
const W=280,H=120,GY=100,PX=36,PWID=8,PHEI=16,G=820,V0=250;
const TYPES=[{n:'caixa',w:14,h:12,c:'#8a5a2a'},{n:'alta',w:9,h:22,c:'#6a6f7a'},{n:'dupla',w:26,h:12,c:'#8a5a2a'},{n:'zumbi',w:9,h:17,c:'#8DA568'}];
let S=null,raf=0,keyH=null,keyU=null,last=0,best=0;
function fresh(){return {y:0,vy:0,air:false,held:false,obs:[],dist:0,sp:110,t:0,next:140,over:false,xp:false,anim:0,msg:''};}
function jump(){const s=S;if(!s||s.over||s.air)return;s.vy=-V0;s.air=true;}
function step(dt){
  const s=S;if(!s||s.over)return;
  s.sp=Math.min(270,110+s.t*3.5);s.t+=dt;s.anim+=dt*(s.air?0:s.sp/18);
  s.dist+=s.sp*dt;
  // pulo: soltar cedo corta o pulo
  if(s.air){
    if(!s.held&&s.vy<-110)s.vy=-110;
    s.vy+=G*dt;s.y+=s.vy*dt;
    if(s.y>=0){s.y=0;s.vy=0;s.air=false;}
  }
  // obstaculos
  s.next-=s.sp*dt;
  if(s.next<=0){
    const ty=TYPES[Math.floor(Math.random()*(s.dist>350?4:3))],gap=Math.max(90,s.sp*.85+30)+Math.random()*90;
    s.obs.push({...ty,x:W+10,off:0});s.next=gap+ty.w;
  }
  for(const o of s.obs){o.x-=s.sp*dt+(o.n==='zumbi'?24*dt:0);}
  s.obs=s.obs.filter(o=>o.x+o.w>-10);
  // colisao (caixa de colisao um pouco menor que o desenho)
  const px0=PX+1,px1=PX+PWID-1,py1=GY+s.y,py0=py1-PHEI+2;
  for(const o of s.obs){
    if(px1>o.x+1&&px0<o.x+o.w-1&&py1>GY-o.h+1&&py0<GY){
      s.over=true;if(s.dist/10>best)best=Math.floor(s.dist/10);s.msg='FIM  '+Math.floor(s.dist/10)+' M';return;
    }
  }
  if(s.dist/10>=300&&!s.xp){s.xp=true;if(window.miniApi)miniApi.xp();}
}
function render(){
  const cv=document.getElementById('crc');if(!cv||!S)return;
  const g=cv.getContext('2d'),s=S;
  g.fillStyle='#10162a';g.fillRect(0,0,W,H);
  g.fillStyle='#1a2140';g.fillRect(0,50,W,50);
  g.fillStyle='#e8e0cc';g.fillRect(232,12,8,8);g.fillRect(231,13,10,6);g.fillRect(233,11,6,10);g.fillStyle='#c9c2ae';g.fillRect(235,14,2,2);   // lua
  // cidade ao fundo (parallax lento)
  g.fillStyle='#1d2338';
  const off=(s.dist*.25)%120;
  for(let i=-1;i<4;i++){const bx=i*120-off;g.fillRect(bx+10,64,24,36);g.fillRect(bx+44,52,18,48);g.fillRect(bx+76,70,30,30);}
  g.fillStyle='#2e343e';g.fillRect(0,GY,W,H-GY);g.fillStyle='#3f4652';g.fillRect(0,GY,W,2);
  g.fillStyle='#2a3040';const go=(s.dist)%24;for(let x=-go;x<W;x+=24)g.fillRect(x,GY+8,10,2);
  for(const o of s.obs){
    g.fillStyle=o.c;g.fillRect(Math.round(o.x),GY-o.h,o.w,o.h);
    g.fillStyle='rgba(255,255,255,.18)';g.fillRect(Math.round(o.x),GY-o.h,o.w,2);
    if(o.n==='zumbi'){g.fillStyle='#c0634a';g.fillRect(Math.round(o.x)+2,GY-o.h+3,2,2);g.fillRect(Math.round(o.x)+5,GY-o.h+3,2,2);}
    if(o.n==='dupla'){g.fillStyle='#0c0e12';g.fillRect(Math.round(o.x)+13,GY-o.h,1,o.h);}
  }
  // sobrevivente
  const y=Math.round(GY+s.y),f=Math.floor(s.anim)%2;
  g.fillStyle='#e8c8a0';g.fillRect(PX+2,y-16,5,5);        // cabeca
  g.fillStyle='#4a70c8';g.fillRect(PX+1,y-11,7,7);        // corpo
  g.fillStyle='#2a3450';
  if(s.air){g.fillRect(PX+1,y-4,3,4);g.fillRect(PX+5,y-4,3,3);}
  else if(f){g.fillRect(PX+1,y-4,3,4);g.fillRect(PX+5,y-3,3,3);}else{g.fillRect(PX+1,y-3,3,3);g.fillRect(PX+5,y-4,3,4);}
  g.fillStyle='#0c0e12';g.fillRect(PX+6,y-15,1,1);
  if(s.over){g.fillStyle='rgba(12,14,18,.78)';g.fillRect(0,H/2-22,W,44);g.fillStyle='#e8c040';g.font='bold 13px monospace';g.textAlign='center';g.fillText('FIM DE CORRIDA',W/2,H/2-4);g.font='9px monospace';g.fillStyle='#e8e4d8';g.fillText('TOQUE PARA CORRER DE NOVO',W/2,H/2+12);}
  if(window.miniApi)miniApi.say(s.over?s.msg+'  RECORDE '+best+' M':Math.floor(s.dist/10)+' M   RECORDE '+best+' M');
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
  miniApi.box('CORRIDA INFINITA','<div class="mside"><canvas id="crc" width="'+W+'" height="'+H+'" style="width:'+W*1.4+'px;height:'+H*1.4+'px"></canvas></div><div class="mrow"><button id="crj" style="min-width:140px;height:44px">PULAR</button></div>',true);
  const ov=document.getElementById('mini'),cv=ov.querySelector('#crc');
  S=fresh();
  const redo=()=>{if(S&&S.over){S=fresh();return true;}return false;};
  const press=e=>{if(e)e.preventDefault();if(!S)return;if(redo())return;S.held=true;jump();};
  const rel=()=>{if(S)S.held=false;};
  cv.onpointerdown=press;cv.onpointerup=cv.onpointercancel=rel;
  const bj=ov.querySelector('#crj');bj.onpointerdown=press;bj.onpointerup=bj.onpointerleave=bj.onpointercancel=rel;
  keyH=e=>{
    const c=e.code;
    if(c==='Space'||c==='ArrowUp'||c==='KeyW'){if(!e.repeat)press();}
    else if(c==='Escape'){miniApi.close();}
    else return;
    e.preventDefault();e.stopPropagation();
  };
  keyU=e=>{if(e.code==='Space'||e.code==='ArrowUp'||e.code==='KeyW')rel();};
  window.addEventListener('keydown',keyH,true);window.addEventListener('keyup',keyU,true);
  last=performance.now();raf=requestAnimationFrame(loop);
}
if(window.miniApi)miniApi.register({k:'arc',n:'CORRIDA INFINITA',open,close:stop});
window.corrida={state:()=>S,step,jump,fresh:()=>{S=fresh();return S;},TYPES,GY,PX};
})();
