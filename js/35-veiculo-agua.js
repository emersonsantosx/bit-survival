/* ====================== VEICULO NA AGUA (todos os mapas) ======================
   So visual: lago da floresta, buraco no gelo da neve, oasis do deserto e mar raso da cidade. A parte do veiculo que esta sobre a agua
   (lakeDepth > 0) fica submersa: rodas e bordas cobertas de agua, espuma na linha d'agua, balanco leve, marolas parado, e andando o
   rastro de espuma atras e os respingos na frente. Quanto mais fundo, mais a agua sobe pelo veiculo; o meio (bancos, teto) fica de fora.
   Nada e sincronizado nem salvo: cada aparelho calcula pela posicao do veiculo (campos com _ ficam fora do save e do snapshot). */
const VW_RGB='36,118,166';
/* estado deste quadro; null = veiculo inteiro em terra firme */
function vehWaterState(v){
  const L=v.w||36,W=v.h||20,c=Math.cos(v.face||0),s=Math.sin(v.face||0);
  let sum=0,max=0;
  for(const a of[-.5,0,.5])for(const b of[-.55,0,.55]){
    const d=lakeDepth(v.x+a*L*c-b*W*s,v.y+a*L*s+b*W*c);
    sum+=d;if(d>max)max=d;
  }
  const w=v._water||(v._water={t:T,x:v.x,y:v.y,spd:0,dir:1,wake:[],drops:[],acc:0,dacc:0});
  const dt=T-w.t;
  if(dt<0||dt>.5){w.wake.length=0;w.drops.length=0;w.spd=0;w.x=v.x;w.y=v.y;w.t=T;}   // voltou para a tela ou carregou outro mundo
  else if(dt>0){
    const dx=v.x-w.x,dy=v.y-w.y,along=(dx*c+dy*s)/dt;
    w.spd+=(Math.min(160,Math.hypot(dx,dy)/dt)-w.spd)*Math.min(1,dt*8);
    if(Math.abs(along)>4)w.dir=along>0?1:-1;
    w.x=v.x;w.y=v.y;w.t=T;
    vehWaterStep(v,w,dt,L,W,c,s,max>.02&&!v.destroyed);
  }
  if(max<=.02&&!w.wake.length&&!w.drops.length)return null;
  return {w,L,W,c,s,max,depth:sum/9,dk:waterDeep(v.x,v.y)};   // dk: fundura do jogo (js/05), o desenho acompanha: quanto mais fundo, mais o veiculo afunda
}
/* rastro e respingos */
function vehWaterStep(v,w,dt,L,W,c,s,wet){
  for(const q of w.wake){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;}
  w.wake=w.wake.filter(q=>q.t<q.life);
  for(const q of w.drops){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vz-=170*dt;q.z+=q.vz*dt;}
  w.drops=w.drops.filter(q=>q.t<.8&&q.z>=0);
  if(!wet||w.spd<8){w.acc=0;w.dacc=0;return;}
  const k=Math.min(1,w.spd/80),back=-w.dir*L*.5,front=w.dir*L*.42;
  w.acc+=dt*(10+24*k);
  while(w.acc>=1){
    w.acc--;
    for(const side of[-1,1]){   // duas linhas de espuma que se abrem em V
      const ly=side*W*.52,x=v.x+back*c-ly*s,y=v.y+back*s+ly*c,out=side*(7+16*k);
      if(lakeDepth(x,y)>.02&&w.wake.length<90)w.wake.push({x,y,vx:-s*out,vy:c*out,t:0,life:.55+.55*k,a:v.face||0,n:2+Math.round(Math.random()*2)});
    }
  }
  w.dacc+=dt*(w.spd>18?8+40*k:0);
  while(w.dacc>=1){
    w.dacc--;
    const side=Math.random()<.5?-1:1,lx=Math.random()<.75?front+rnd(-4,4):back+rnd(-3,3),ly=side*(W*.5+rnd(0,3));
    const x=v.x+lx*c-ly*s,y=v.y+lx*s+ly*c;
    if(lakeDepth(x,y)<=.02||w.drops.length>=50)continue;
    const out=side*rnd(10,34)*(.5+k),fw=w.dir*rnd(-10,25)*k;
    w.drops.push({x,y,z:1,vx:fw*c-s*out,vy:fw*s+c*out,vz:rnd(22,52)*(.45+k*.7),t:0,sz:Math.random()<.3?2:1});
  }
}
/* antes do veiculo (coordenadas do mundo): marolas e rastro de espuma na superficie */
function vehWaterUnder(v,st){
  const {w,L,W,max}=st;
  ctx.save();
  if(max>.02){
    ctx.strokeStyle='#e6f6ff';ctx.lineWidth=1;
    const calm=1-Math.min(1,w.spd/45);
    if(calm>.05)for(let i=0;i<2;i++){
      const p=(T*.55+i*.5)%1;
      const x=v.x,y=v.y;
      if(lakeDepth(x,y)<=.02)break;
      ctx.globalAlpha=.45*(1-p)*calm;
      ctx.beginPath();ctx.ellipse(Math.round(x),Math.round(y),L*.56+p*13,W*.66+p*10,v.face||0,0,6.283);ctx.stroke();
    }
  }
  for(const q of w.wake){
    if(lakeDepth(q.x,q.y)<=.02)continue;
    const f=1-q.t/q.life;
    ctx.save();ctx.globalAlpha=.75*f;ctx.translate(q.x,q.y);ctx.rotate(q.a);
    ctx.fillStyle='#e6f6ff';ctx.fillRect(-q.n,-1,q.n*2+1,2);
    ctx.fillStyle='#8cc8e4';ctx.fillRect(-q.n,1,q.n*2+1,1);
    ctx.restore();
  }
  ctx.restore();
}
/* a agua subindo pelo veiculo em 3/4: o sprite (js/49) guarda a altura de cada pixel, entao a agua cobre o que esta abaixo da linha
   (rodas e parte de baixo do casco) e deixa de fora o que esta alto; a espuma marca a linha d'agua. So pinta pixels do proprio veiculo. */
function vehWaterSprite(v,st,spr,x0,y0){
  if(st.max<=.02)return;
  const w=st.w,SW=VEH34.SW,SH=VEH34.SH,OX=VEH34.OX,OY=VEH34.OY,KY=VEH34.KY,H=spr._h,px=spr._px;
  let cv=w.cv;
  if(!cv){cv=w.cv=document.createElement('canvas');cv.width=SW;cv.height=SH;w.img=cv.getContext('2d').createImageData(SW,SH);}
  const d=w.img.data,deep=new Map();d.fill(0);
  const rgb=VW_RGB.split(',').map(Number);
  const wet=new Uint8Array(SW*SH);
  for(let y=0;y<SH;y++)for(let x=0;x<SW;x++){
    const i=y*SW+x;if(!px[i*4+3])continue;
    const z=H[i]/8;if(z>6.5)continue;
    const dx=x+.5-OX,gy=(y+.5-OY+z)/KY,key=((dx+64)>>2)*512+((gy+64)>>2);   // ponto do chao embaixo deste pixel; profundidade por bloco (barato)
    let dp=deep.get(key);
    if(dp===undefined){dp=lakeDepth(v.x+dx,v.y+gy);deep.set(key,dp);}
    if(dp<=.02)continue;
    const line=1.5+Math.min(1,dp*1.4)*3.5+st.dk*2.4+Math.sin(T*4+x*.45+y*.3)*.45;   // no fundo a agua sobe mais pela lataria
    if(z>=line)continue;
    wet[i]=1;
    const esc=1-.3*st.dk;   // agua mais escura no fundo
    d[i*4]=Math.round(rgb[0]*esc);d[i*4+1]=Math.round(rgb[1]*esc);d[i*4+2]=Math.round(rgb[2]*esc);d[i*4+3]=Math.round(255*Math.min(.92,.5+.2*dp+.14*st.dk+(line-z)*.05));
  }
  for(let i=SW;i<SW*SH;i++){   // espuma: pixel molhado com um pixel seco do veiculo logo acima
    if(!wet[i]||wet[i-SW]||!px[(i-SW)*4+3])continue;
    const f=.6+.35*Math.sin(T*5+(i%SW)*.9);
    if(f>.4){d[i*4]=226;d[i*4+1]=244;d[i*4+2]=255;d[i*4+3]=Math.round(255*f);}
  }
  cv.getContext('2d').putImageData(w.img,0,0);
  ctx.drawImage(cv,x0,y0);
}
/* depois do veiculo (coordenadas do mundo): respingos no ar */
function vehWaterOver(st){
  for(const q of st.w.drops){
    R(q.x,q.y-q.z,q.sz,q.sz,q.t<.35?'#f0faff':'#a8d8f0');
  }
}
