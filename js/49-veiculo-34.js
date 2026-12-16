/* ====================== VEICULOS EM VISAO 3/4 ======================
   Regra de perspectiva do jogo: a camera olha de cima e um pouco do sul, entao tudo mostra o topo e a frente.
   Cada veiculo e um pequeno modelo de solidos convexos (u = frente, v = lado, z = altura). Cada pixel lanca um raio na direcao da camera
   (tela y = chao y * KY - z). O sprite e gerado uma vez por (tipo, cor, direcao, ocupantes, estado), guardado, e no jogo vira um drawImage.
   A luz vem de noroeste e NAO gira com o veiculo. So visual: colisao, fisica, save e rede continuam iguais. */
(function(){
const DIRS=64,SW=60,SH=70,OX=30,OY=44,KY=.8;   // KY: quanto a profundidade do chao encurta na visao 3/4
const CACHE_MAX=420,LX=-.52,LY=-.26,LZ=.81;
const _hx={};
const hex=c=>{if(Array.isArray(c))return c;let r=_hx[c];if(r)return r;let s=(c||'#555').replace('#','');if(s.length===3)s=s.replace(/./g,'$&$&');return _hx[c]=[0,2,4].map(i=>parseInt(s.substr(i,2),16));};
const mix=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k);

/* ---------- solidos ---------- */
/* prisma: perfil convexo em (u,z) esticado de v0 a v1 */
function prism(pts,v0,v1,col,o){
  const cu=pts.reduce((s,p)=>s+p[0],0)/pts.length,cz=pts.reduce((s,p)=>s+p[1],0)/pts.length,pl=[[0,1,0,v1],[0,-1,0,-v0]],vt=[];
  for(let i=0;i<pts.length;i++){
    const a=pts[i],b=pts[(i+1)%pts.length];let nu=b[1]-a[1],nz=a[0]-b[0];const m=Math.hypot(nu,nz);nu/=m;nz/=m;
    if(nu*(cu-a[0])+nz*(cz-a[1])>0){nu=-nu;nz=-nz;}
    pl.push([nu,0,nz,nu*a[0]+nz*a[1]]);
    vt.push([a[0],v0,a[1]],[a[0],v1,a[1]]);
  }
  return Object.assign({pl,vt,col},o||{});
}
const box=(u0,u1,v0,v1,z0,z1,col,o)=>prism([[u0,z0],[u1,z0],[u1,z1],[u0,z1]],v0,v1,col,o);
function wheel(P,u,r,v0,v1,out){   // pneu octogonal + calota na face de fora
  const oct=rr=>{const a=[];for(let i=0;i<8;i++){const t=(i+.5)*Math.PI/4;a.push([u+Math.cos(t)*rr,r+Math.sin(t)*rr]);}return a;};
  P.push(prism(oct(r*1.06),v0,v1,'#222226'));
  P.push(prism(oct(r*.48),out>0?v1:v0-.7,out>0?v1+.7:v0,'#80808a'));
}

/* ---------- ocupantes (aparencia no formato de myLook) ---------- */
function head(P,lk,cu,z,cv,inCar){
  const H=hex(lk.hair),S=hex(lk.skin),E=[20,16,14],band=lk.band?hex(lk.band):null;
  P.push(box(cu-1.6,cu+1.6,cv-3,cv+3,z,z+5,lk.skin,{paint:(u,v,zz,n)=>{
    if(band&&zz>z+3.2&&zz<z+4.2&&n[2]<.5)return band;
    if(n[2]>.5||n[0]<-.5||zz>z+3.9)return H;
    if(lk.beard&&zz<z+1.5)return H;
    if(Math.abs(n[1])>.5){if(u<cu-.4)return H;return(u>cu+.1&&u<cu+1.3&&zz>z+1.7&&zz<z+3.1)?E:S;}
    if(n[0]>.5&&zz>z+1.7&&zz<z+3.1&&Math.abs(Math.abs(v-cv)-1.5)<.6)return E;
    return S;}}));
  const hs=lk.hs,top=inCar?z+5.4:z+9,hatTop=inCar?z+5.4:z+5.7;
  if(lk.beanie){   // gorro da neve
    P.push(box(cu-1.9,cu+1.9,cv-3.2,cv+3.2,z+3.6,hatTop,lk.beanie));
    if(!inCar)P.push(box(cu-1,cu+.6,cv-.9,cv+.9,z+5.7,z+7.2,'#eef2f6'));
  }else if(hs==='cap'){
    P.push(box(cu-1.8,cu+1.8,cv-3.1,cv+3.1,z+3.6,hatTop,lk.hat||'#8a3a2a'));
    P.push(box(cu+1.8,cu+3.2,cv-2.4,cv+2.4,z+3.6,z+4.4,lk.hat||'#8a3a2a'));
  }else if(hs==='afro'){
    P.push(box(cu-2.7,cu+1.7,cv-3.9,cv+3.9,z+3.5,Math.min(top,z+7),lk.hair));
  }else if(hs==='spiky'&&!inCar){
    for(const d of[-2,0,2])P.push(box(cu-1,cu+.8,cv+d-.6,cv+d+.6,z+5,z+6.4,lk.hair));
  }else if(hs==='buns'&&!inCar){
    for(const d of[-2,2])P.push(box(cu-1.4,cu+.6,cv+d-1.1,cv+d+1.1,z+5,z+6.8,lk.hair));
  }
  if(hs==='long')P.push(box(cu-2.7,cu-1.4,cv-3.3,cv+3.3,z-2.5,z+4.4,lk.hair));
  else if(hs==='pony')P.push(box(cu-4,cu-1.6,cv-1.2,cv+1.2,z+.5,z+3.8,lk.hair));
  else if(hs==='pig')for(const s of[-1,1])P.push(box(cu-1.8,cu,cv+s*3.7-.9,cv+s*3.7+.9,z+.4,z+3.4,lk.hair));
  if(lk.bow&&!lk.beanie&&!inCar)P.push(box(cu-1,cu+.4,cv-3.4,cv-1.2,z+4.8,z+6,lk.bow));
}
const shirtOf=lk=>(lk.os==='tank'||lk.os==='bare')?lk.skin:lk.shirt;
function rider(P,lk,cu,z,hu,hz,cv){seated(P,[cu,cv,z],.84,()=>riderParts(P,lk,cu,z,hu,hz,cv));}
function riderParts(P,lk,cu,z,hu,hz,cv){   // ocupante sentado: pernas, tronco, bracos ate o guidao e cabeca
  const sh=shirtOf(lk),arm=lk.os==='vest'?(lk.under||sh):sh;
  for(const s of[-1,1]){
    P.push(box(cu-1,cu+5,cv+(s<0?-4:1.5),cv+(s<0?-1.5:4),z,z+2.5,lk.pants));
    P.push(box(cu+4,cu+6.5,cv+(s<0?-4:1.5),cv+(s<0?-1.5:4),z-3,z+1,lk.boot||'#2a2420'));
    P.push(prism([[cu,z+4],[cu,z+6.2],[hu,hz+1.5],[hu,hz-.5]],cv+(s<0?-4.6:3),cv+(s<0?-3:4.6),arm));
    P.push(box(hu-.8,hu+1,cv+(s<0?-4.8:3),cv+(s<0?-3:4.8),hz-.8,hz+1.4,lk.glove||lk.skin));
  }
  P.push(prism([[cu-2.2,z],[cu+1.8,z],[cu+1.4,z+6.5],[cu-1.8,z+6.5]],cv-3.4,cv+3.4,sh));
  if(lk.bag||lk.acc==='pack')P.push(box(cu-4.4,cu-1.9,cv-2.6,cv+2.6,z+1,z+5.8,lk.pack||'#7a5a34'));
  head(P,lk,cu,z+6,cv);
}
function carOccupant(P,lk,v){   // carro fechado: ombros e cabeca vistos pelo vidro
  seated(P,[1.4,v,9.3],.68,()=>{   // cabe inteiro dentro da cabine, sem atravessar o teto
    P.push(box(-.6,2.4,v-3.2,v+3.2,9,10.2,shirtOf(lk)));
    head(P,lk,1.4,9.8,v,true);   // a frente da coluna do meio, para aparecer pela janela do lado e pelo para-brisa
  });
}

/* ---------- proporcao com o resto do mundo ----------
   Os modelos sao escritos em medidas "grandes" e encolhidos aqui (comprimento, largura, altura), para ficarem do tamanho certo
   perto do personagem (8x18), das casas e das arvores. Quem pilota encolhe bem menos: continua do tamanho de uma pessoa. */
const SIZE={car:[.76,.72,.68],atv:[.68,.68,.68],sled:[.72,.76,.7],buggy:[.7,.7,.68],wreck:[.74,.74,.72]};
const sizeOf=k=>SIZE[k]||SIZE.wreck;
function fit(p,S,T){   // escala e desloca um solido; guarda o original para a pintura
  p.pl=p.pl.map(q=>{
    const a=q[0]/S[0],b=q[1]/S[1],c=q[2]/S[2],d=q[3]+a*T[0]+b*T[1]+c*T[2],m=Math.hypot(a,b,c),r=[a/m,b/m,c/m,d/m];
    r.o=q;return r;});
  p.vt=p.vt.map(v=>[v[0]*S[0]+T[0],v[1]*S[1]+T[1],v[2]*S[2]+T[2]]);
  p.S=S;p.T=T;
}
/* quem esta dentro: o assento acompanha o veiculo, o corpo usa a escala k (perto do tamanho real de uma pessoa) */
function seated(P,anchor,k,draw){
  const i=P.length;draw();
  for(let j=i;j<P.length;j++){P[j].anchor=anchor;P[j].k=k;}
}
function shrink(P,kind){
  const S=sizeOf(kind);
  for(const p of P){
    if(!p.anchor){fit(p,S,[0,0,0]);continue;}
    const a=p.anchor,k=p.k;fit(p,[k,k,k],[a[0]*(S[0]-k),a[1]*(S[1]-k),a[2]*(S[2]-k)]);
  }
  return P;
}

/* ---------- modelos ---------- */
const GLASS='#7fb0c8',OCC='#6ad890';
function model(kind,col,o){
  const P=[],dead=!!o.dead;
  const C=dead?mix(hex(col),[34,28,24],.62):hex(col),dk=mix(C,[0,0,0],.35),G=dead?[30,27,28]:hex(GLASS);
  const lamp=(u0,u1,v0,v1,z0,z1,c)=>P.push(box(u0,u1,v0,v1,z0,z1,dead?'#2a2422':c,dead?null:{glow:1}));
  const busy=!dead&&!!(o.driver||o.pass),glass=k=>dead?G:{g:k?mix(G,[255,255,255],busy?k*.4:k):G,busy};
  const occ=(u0,u1,v0,v1,z)=>{if(o.occ&&!dead)P.push(box(u0,u1,v0,v1,z,z+.6,OCC,{glow:1}));};   // aro discreto de ocupado
  if(kind==='car'){
    for(const u of[-11,11]){wheel(P,u,4.2,-10.8,-6.5,-1);wheel(P,u,4.2,6.5,10.8,1);}
    P.push(prism([[-18,3],[18,3],[18,6.5],[15,8],[7,9],[-17,9],[-18,8]],-9.6,9.6,C,{paint:(u,v,z,n)=>{
      if(Math.abs(n[1])>.5){if(z<4.4)return dk;if(z<9&&Math.hypot(Math.abs(u)-11,z-4.2)<5.6)return[26,24,24];if(Math.abs(u+1)<.6&&z<8.6)return dk;if(Math.abs(u-2.5)<1&&Math.abs(z-7.4)<.6)return[210,210,214];}
      if(busy&&n[2]>.8&&u>-9&&u<5&&Math.abs(v)<8)return[38,36,42];   // interior escuro: quem esta dentro se destaca
      return C;}}));
    const cab=prism([[-12,9],[8,9],[3.5,15.5],[-9,15.5]],-9.2,9.2,C,{glass:!dead,paint:(u,v,z,n)=>{
      if(n[2]>.95)return mix(C,[255,255,255],dead?0:.06);
      if(Math.abs(n[1])>.3)return(z>9.8&&z<14.4&&Math.abs(u+2.5)>.9&&u<7-(z-9)*.75&&u>-11+(z-9)*.5)?glass(0):C;
      return Math.abs(v)<9.2-(z-9)*.42-1?glass(((u+z*1.3+v)%11+11)%11<2.4?.35:0):C;}});
    for(const sg of[-1,1]){const k=.42,m=Math.hypot(1,k);cab.pl.push([0,sg/m,k/m,(9.2+k*9)/m]);}   // laterais caindo para dentro
    P.push(cab);
    if(o.driver)carOccupant(P,o.driver,-3.8);
    if(o.pass)carOccupant(P,o.pass,3.8);
    P.push(box(5,7,-10.8,-8.8,9,11,dk));P.push(box(5,7,8.8,10.8,9,11,dk));   // retrovisores
    P.push(box(17,19,-8.5,8.5,2.8,4.4,'#33333a'));P.push(box(-19,-17,-8.5,8.5,2.8,4.4,'#33333a'));
    lamp(17.2,18.5,-8,-4.5,4.8,6.8,'#fff4b8');lamp(17.2,18.5,4.5,8,4.8,6.8,'#fff4b8');
    lamp(-18.5,-17.2,-8.4,-5,5.2,7.6,'#e8403a');lamp(-18.5,-17.2,5,8.4,5.2,7.6,'#e8403a');
    P.push(box(18,18.4,-3.5,3.5,4.6,6.4,'#26262a'));
    occ(-2,2,-7,-6,15.5);
    if(o.loot)P.push(box(-6,-1,-2.5,2.5,15.5,18,'#d9892b'));
  }else if(kind==='atv'){
    for(const u of[-8.5,8.5]){wheel(P,u,4.6,-9.8,-4.6,-1);wheel(P,u,4.6,4.6,9.8,1);}
    P.push(box(-10,10,-4.4,4.4,3.5,7.5,'#35353a'));
    for(const s of[-1,1]){P.push(prism([[3,8],[5,10.6],[12,10.6],[14,8.2]],s<0?-9.4:2,s<0?-2:9.4,C));P.push(prism([[-14,8.2],[-12,10.6],[-5,10.6],[-3,8]],s<0?-9.4:2,s<0?-2:9.4,C));}
    P.push(prism([[-2,7],[13,7],[13,9.5],[7,11.5],[-2,11.5]],-3.8,3.8,C));
    P.push(box(-10,0,-3,3,7.5,11,'#2c2418'));
    P.push(box(4.5,6.5,-1,1,11,14.5,'#26262a'));P.push(box(4.2,6.2,-8,8,13.6,15.2,'#26262a'));
    P.push(box(-14.5,-10,-5,5,10.6,12,'#6a6a72'));
    lamp(12.6,13.8,-2.6,2.6,7.6,10,'#fff4b8');lamp(-14.4,-13.6,-6.5,-4,8,10,'#e8403a');lamp(-14.4,-13.6,4,6.5,8,10,'#e8403a');
    occ(-14.5,-13.4,-2,2,12);
    if(o.pass)rider(P,o.pass,-10,11,-4,14,0);
    if(o.driver)rider(P,o.driver,-3.5,11,5,14.4,0);
    if(o.loot)P.push(box(-14,-10.5,-2.5,2.5,12,15,'#d9892b'));
  }else if(kind==='sled'){
    P.push(prism([[-14,1.5],[-12,0],[-1,0],[1,2],[-1,4.5],[-12,4.5]],-4,4,'#24242a',{paint:u=>((u+40)%3<1.1?[62,62,70]:[30,30,36])}));
    for(const s of[-1,1]){const a=s<0?-7:4.6,b=s<0?-4.6:7;P.push(box(1,14,a,b,0,1.6,'#dfe8ee'));P.push(prism([[13.5,0],[16,2.2],[15.4,3.4],[13,1.6]],a,b,'#dfe8ee'));P.push(box(7,9,s<0?-6:2,s<0?-2:6,1.4,4.5,'#44444c'));}
    P.push(prism([[-13,4],[11,3.5],[13.5,6],[7,10.5],[1,9],[-13,8]],-4.4,4.4,C,{paint:(u,v,z,n)=>Math.abs(n[1])>.5&&z>5.3&&z<6.4?mix(C,[255,255,255],dead?0:.6):C}));
    P.push(box(-12,-2,-3,3,8,10,'#26262c'));
    P.push(prism([[5.5,10],[8.5,9.5],[6.5,13.8],[5,13.8]],-4,4,G,{paint:()=>mix(G,[255,255,255],dead?0:.15)}));
    P.push(box(2,3.8,-6.8,6.8,11.4,13,'#26262a'));
    lamp(12,13.6,-2,2,5.4,7.6,'#fff4b8');lamp(-13.6,-12.8,-3,3,5.6,7.2,'#e8403a');
    occ(-13,-12,-2,2,8);
    if(o.pass)rider(P,o.pass,-10.5,9.5,-6,12,0);
    if(o.driver)rider(P,o.driver,-4,9.5,2.8,12.4,0);
    if(o.loot)P.push(box(-13,-9.5,-2.5,2.5,9.5,12.5,'#d9892b'));
  }else if(kind==='buggy'){
    for(const u of[-11,11.5]){wheel(P,u,4.8,-11,-7,-1);wheel(P,u,4.8,7,11,1);}
    for(const sg of[-1,1]){const a=sg<0?-11:6,b=sg<0?-6:11;
      P.push(prism([[-16,9.4],[-14,11.2],[-8,11.2],[-6,9.4]],a,b,C));P.push(prism([[6.5,9.4],[8.5,11],[14.5,10.4],[16.5,8.8]],a,b,C));}
    P.push(box(-13,7,-7,7,3.6,9.4,C,{paint:(u,v,z,n)=>n[2]>.8&&u>-7&&u<5&&Math.abs(v)<6?[52,40,30]:(z<4.8?dk:C)}));
    P.push(prism([[7,3.6],[17,3.6],[17,6.8],[7,10.4]],-6,6,C,{paint:(u,v,z,n)=>n[2]>.5&&Math.abs(v)<1.4?mix(C,[255,255,255],dead?0:.55):C}));
    P.push(box(-16,-8,-5.5,5.5,6,11.5,'#55555c',{paint:(u,v,z,n)=>n[2]>.5&&((u+40)%2.6<1.1)?[60,60,66]:[100,100,108]}));
    for(const s of[-1,1])P.push(box(-17.5,-15,s*3.2-1,s*3.2+1,9,11,'#2a2a2e'));
    for(const s of[-1,1])P.push(box(-4.5,-2.5,s*3.4-2.4,s*3.4+2.4,8.6,14,'#3a2a1c'));
    if(o.driver)rider(P,o.driver,-.5,9,6,13,-3.4);
    if(o.pass)rider(P,o.pass,-.5,9,5,10.5,3.4);
    for(const s of[-1,1]){const a=s<0?-7.6:6,b=s<0?-6:7.6;
      P.push(box(-7,-5.6,a,b,8,19,'#3a3a42'));P.push(prism([[7.2,8],[8.6,8],[5.4,19],[4,19]],a,b,'#3a3a42'));P.push(box(-7,5.4,a,b,17.9,19.2,'#6a6a74'));}
    P.push(box(-7,-5.6,-6,6,17.9,19.2,'#6a6a74'));P.push(box(4,5.4,-6,6,17.9,19.2,'#6a6a74'));
    lamp(16.6,17.6,-6,-3.4,4.8,6.4,'#fff4b8');lamp(16.6,17.6,3.4,6,4.8,6.4,'#fff4b8');
    lamp(-13.6,-13,-7.2,-5,6,8,'#e8403a');lamp(-13.6,-13,5,7.2,6,8,'#e8403a');
    occ(-7,-5.8,-2,2,19.2);
    if(o.loot)P.push(box(-12.5,-8.5,-2.5,2.5,11.5,14.5,'#d9892b'));
  }else{   // 'wreck' / 'wreck2': carcaca enferrujada meio enterrada na areia (enfeite do deserto)
    const RUST=hex('#7a4a30'),R2=hex('#5a3020'),HOLE=[24,18,14],SAND='#b99452',big=kind==='wreck2';
    wheel(P,-8,3,4.5,7.5,1);wheel(P,8.5,3,-7.5,-4.5,-1);
    P.push(prism([[-14,1],[14,1],[14,5],[11,6.5],[-13,6.5],[-14,5.5]],-7,7,RUST,{paint:(u,v,z,n)=>{
      if(n[2]>.8&&u>5&&u<12&&Math.abs(v)<5)return(u>7&&u<10&&Math.abs(v)<2.5)?[92,92,96]:HOLE;   // capo aberto, motor a mostra
      if(((Math.floor(u*1.3)*7+Math.floor(v*1.7)*13+Math.floor(z))%9+9)%9===0)return[150,92,52];
      return RUST;}}));
    P.push(prism([[-9,6.5],[4.5,6.5],[1.5,12],[-7.5,11.2]],-6.4,6.4,RUST,{paint:(u,v,z,n)=>{   // cabine com o teto amassado e as janelas sem vidro
      if(n[2]>.8)return u<-2&&v>0?R2:RUST;
      return(z>7.4&&z<10.6&&Math.abs(u+2.5)>.7&&u<3.4-(z-7)*.55&&u>-8&&(Math.abs(n[1])>.5||Math.abs(v)<5))?HOLE:RUST;}}));
    if(big)P.push(box(-13,-9.5,-4,4,6.5,6.9,'#2a1a10'));                                      // porta-malas arrancado
    else P.push(box(-13,-9.5,-5,5,6.5,7.6,'#8a5236'));
    P.push(box(13.5,15,-5,2,1,2.6,'#9a9a9a'));                                               // para-choque pendurado
    for(const[u0,u1,v0,v1,h]of[[-15,-4,5,8.5,2.2],[4,13,5.5,8.5,1.6],[11,16,-3,4,1.2]])   // montes de areia encostados
      P.push(prism([[u0,0],[u1,0],[u1-3,h],[u0+2,h*.8]],v0,v1,SAND));   // areia acumulada
  }
  return shrink(P,kind);
}

/* ---------- geracao do sprite ---------- */
let canvasesMade=0;
function render(kind,col,yaw,o){
  canvasesMade++;
  return raster(model(kind,col,o),yaw,SW,SH,OX,OY,sizeOf(kind)[2],o);
}
/* tracado de raios de uma lista de solidos num quadro de qualquer tamanho; (OX,OY) e o pixel do ponto do chao no centro do modelo.
   hz = escala vertical (faixa escura junto do chao). o.dead = fuligem; o.snow = neve nas faces viradas para cima (1 pouca, 2 coberto).
   Os objetos (js/50) usam o mesmo desenhista: mesma camera, mesma luz e mesmo acabamento dos veiculos. */
function raster(prims,yaw,SW,SH,OX,OY,hz,o){
  const c=Math.cos(yaw),s=Math.sin(yaw),cv=document.createElement('canvas');cv.width=SW;cv.height=SH;
  const g=cv.getContext('2d'),img=g.createImageData(SW,SH),px=img.data,N=SW*SH;
  const depth=new Float32Array(N).fill(-1),top=new Uint8Array(N),height=new Uint8Array(N),side=new Uint8Array(N);
  const dir=[s/KY,c/KY,1];
  /* retangulo de cada solido na tela: cada pixel so testa quem pode estar ali (varias vezes mais rapido) */
  const grid=[];for(let i=0;i<N;i++)grid.push(null);
  for(const p of prims){
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    for(const q of p.vt){const wx=q[0]*c-q[1]*s,wy=q[0]*s+q[1]*c,X=wx+OX,Y=wy*KY-q[2]+OY;if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y;}
    for(let y=Math.max(0,Math.floor(y0-.5));y<=Math.min(SH-1,Math.ceil(y1-.5));y++)
      for(let x=Math.max(0,Math.floor(x0-.5));x<=Math.min(SW-1,Math.ceil(x1-.5));x++){const i=y*SW+x;(grid[i]||(grid[i]=[])).push(p);}
  }
  function cast(list,ou,ov,skip){
    let bt=-1,bp=null,bn=null;
    for(let k=0;k<list.length;k++){
      const p=list[k];if(p===skip)continue;
      let lo=-1e9,hi=1e9,n=null,ok=true;
      for(let j=0;j<p.pl.length;j++){
        const q=p.pl[j],den=q[0]*dir[0]+q[1]*dir[1]+q[2],rest=q[3]-(q[0]*ou+q[1]*ov);
        if(den<1e-9&&den>-1e-9){if(rest<0){ok=false;break;}continue;}
        const t=rest/den;
        if(den>0){if(t<hi){hi=t;n=q;}}else if(t>lo)lo=t;
        if(lo>hi){ok=false;break;}
      }
      if(ok&&hi>=0&&hi>bt){bt=hi;bp=p;bn=n;}
    }
    return bp?{t:bt,p:bp,n:bn}:null;
  }
  function shade(h,list,ou,ov){
    const u=ou+dir[0]*h.t,v=ov+dir[1]*h.t,z=h.t,n=h.n;
    const S=h.p.S,T=h.p.T;
    let col=h.p.paint?h.p.paint((u-T[0])/S[0],(v-T[1])/S[1],(z-T[2])/S[2],n.o):hex(h.p.col),isGlass=false,through=.55;
    if(col.g){if(col.busy)through=.84;col=col.g;isGlass=true;}
    if(h.p.glow)return col;
    if(o.snow&&n[2]>.85&&!h.p.noSnow&&(o.snow>1||((Math.floor(u*.7)*5+Math.floor(v*.9)*3)%7+7)%7<3))col=[232,242,248];   // neve acumulada no que olha para cima
    const wx=n[0]*c-n[1]*s,wy=n[0]*s+n[1]*c,d=Math.max(0,wx*LX+wy*LY+n[2]*LZ);
    let k=Math.round((.64+.52*d)*16)/16;
    if(z<2.5*hz&&n[2]<.5)k*=.8;
    let out=[Math.min(255,col[0]*k),Math.min(255,col[1]*k),Math.min(255,col[2]*k)];
    if(isGlass){const back=cast(list,ou,ov,h.p);if(back&&back.p.paint!==h.p.paint&&back.t>8.6*hz)out=mix(out,shade(back,list,ou,ov),through);}
    return out;
  }
  for(let y=0;y<SH;y++)for(let x=0;x<SW;x++){
    const i=y*SW+x,list=grid[i];if(!list)continue;
    const sx=x+.5-OX,sy=(y+.5-OY)/KY,ou=sx*c+sy*s,ov=-sx*s+sy*c,h=cast(list,ou,ov);
    if(!h)continue;
    let col=shade(h,list,ou,ov);
    if(o.dead){const q=((x*73+y*151)^(x*y*7))%23;if(q<4)col=mix(col,[12,10,9],.6);else if(q===5)col=mix(col,[140,76,36],.55);}   // fuligem e ferrugem
    depth[i]=h.t;height[i]=Math.min(255,Math.round(h.t*8));
    const n=h.n,wx=n[0]*c-n[1]*s,wy=n[0]*s+n[1]*c;
    if(n[2]>.8){top[i]=1;side[i]=1;}else if(wy>.25&&Math.abs(n[2])<.3)side[i]=wx<-.25?2:wx>.25?3:4;   // 1 topo, 2 face em pe a sudoeste, 3 a sudeste, 4 ao sul (para os testes)
    px[i*4]=col[0];px[i*4+1]=col[1];px[i*4+2]=col[2];px[i*4+3]=255;
  }
  /* acabamento de pixel art: quina clara entre o topo e a face da frente, sombra nos degraus e contorno escuro */
  for(let y=0;y<SH-1;y++)for(let x=0;x<SW;x++){
    const i=y*SW+x,j=i+SW;if(depth[i]<0)continue;
    if(top[i]&&!top[j]&&depth[j]>=0&&Math.abs(depth[i]-depth[j])<1.6){for(let k=0;k<3;k++)px[i*4+k]=Math.min(255,px[i*4+k]*1.18+8);}
    else for(const m of[i-1,i+1,i-SW,i+SW])if(m>=0&&m<N&&depth[m]-depth[i]>4){for(let k=0;k<3;k++)px[i*4+k]*=.72;break;}
  }
  let first=SH;
  for(let y=1;y<SH-1;y++)for(let x=1;x<SW-1;x++){
    const i=y*SW+x;if(depth[i]>=0){if(y<first)first=y;continue;}
    const m=depth[i-1]>=0?i-1:depth[i+1]>=0?i+1:depth[i-SW]>=0?i-SW:depth[i+SW]>=0?i+SW:-1;
    if(m>=0){px[i*4]=18;px[i*4+1]=14;px[i*4+2]=12;px[i*4+3]=175;height[i]=height[m];}
  }
  g.putImageData(img,0,0);
  cv._px=px;cv._h=height;cv._side=side;cv._top=first;
  return cv;
}

/* ---------- cache ---------- */
const cache=new Map(),lastOf=new Map();   // lastOf: ultimo sprite de cada configuracao, para quando o quadro ja gastou demais
let spent=0,avgMs=2,warmSkip=0;
const lookKey=lk=>lk?[lk.skin,lk.hair,lk.shirt,lk.pants,lk.os,lk.hs,lk.hat,lk.band,lk.beanie,lk.bow,lk.beard?1:0,lk.glove,lk.boot,lk.bag?1:0,lk.acc,lk.pack,lk.under].join(','):'';
const baseKey=(kind,col,o)=>kind+'|'+col+'|'+(o.loot?1:0)+(o.occ?1:0)+(o.dead?1:0)+'|'+lookKey(o.driver)+'|'+lookKey(o.pass);
/* no 3/4 o chao encurta na vertical: gira o modelo um pouco mais para a frente do desenho apontar para onde o veiculo anda de verdade */
const yawOf=face=>Math.atan2(Math.sin(face||0)/KY,Math.cos(face||0));
const dirOf=face=>((Math.round(yawOf(face)/(Math.PI*2)*DIRS)%DIRS)+DIRS)%DIRS;
function make(key,kind,col,d,o){
  const t0=performance.now(),cv=render(kind,col,d/DIRS*Math.PI*2,o),ms=performance.now()-t0;
  spent+=ms;avgMs+=(ms-avgMs)*.1;
  cache.set(key,cv);if(cache.size>CACHE_MAX)cache.delete(cache.keys().next().value);
  return cv;
}
function sprite(kind,col,face,o){
  o=o||{};
  const base=baseKey(kind,col,o),d=dirOf(face),key=base+'|'+d;
  let cv=cache.get(key);
  if(!cv){
    const old=lastOf.get(base);
    if(spent>9&&old&&Math.min((d-old.d+DIRS)%DIRS,(old.d-d+DIRS)%DIRS)<=3)return old.cv;   // muitos sprites novos no mesmo quadro: repete o vizinho
    cv=make(key,kind,col,d,o);
  }
  lastOf.set(base,{d,cv});if(lastOf.size>40)lastOf.delete(lastOf.keys().next().value);
  return cv;
}
/* uma vez por quadro: adianta aos poucos as direcoes vizinhas dos veiculos na tela, para virar sem engasgo no celular */
function warm(list){
  spent=0;
  if(warmSkip>0){warmSkip--;return;}
  const t0=performance.now();
  for(const w of list){
    const base=baseKey(w.kind,w.col,w.o),d0=dirOf(w.face);
    for(let k=1;k<=w.reach;k++)for(const sg of[1,-1]){
      const d=(d0+sg*k+DIRS)%DIRS,key=base+'|'+d;
      if(cache.has(key))continue;
      make(key,w.kind,w.col,d,w.o);
      if(performance.now()-t0>2.5){warmSkip=Math.min(8,Math.floor(avgMs/2));spent=0;return;}
    }
  }
  spent=0;
}

/* ---------- o veiculo no jogo ---------- */
function optsOf(v){
  const dead=!!v.destroyed;
  return {loot:!v.looted&&!dead,occ:!!v.driverId&&!dead,dead,
    driver:dead?null:vehDriverLook(v),pass:dead?null:vehPassLook(v)};
}
const spriteOf=v=>sprite(vehKind(v),v.col,v.face,optsOf(v));
/* topo do desenho acima do centro do veiculo (para a barra de vida e os nomes), continuo enquanto ele gira */
function topOf(v){
  const k=vehKind(v),a=yawOf(v.face),L=v.w||28,W=v.h||15,z=k==='car'?12:(v.driverId?18:11)+(k==='buggy'?2:0);
  return Math.round((Math.abs(Math.sin(a))*L*.5+Math.abs(Math.cos(a))*W*.5)*KY+z-3);
}
/* farois: posicao de cada lampada no desenho (relativa a v.x, v.y) */
const LAMPS={car:[18,6.2,5.8],atv:[13.6,0,8.8],sled:[13.2,0,6.5],buggy:[17.4,4.7,5.6]};
function lampAt(a,u,v,z){const c=Math.cos(a),s=Math.sin(a);return[u*c-v*s,3+(u*s+v*c)*KY-z];}
const lampsOf=k=>{const l=LAMPS[k],S=sizeOf(k);return[l[0]*S[0],l[1]*S[1],l[2]*S[2]];};
function nose(v){const l=lampsOf(vehKind(v));return lampAt(yawOf(v.face),l[0],0,l[2]);}
function lampDots(v){   // so os farois que a camera enxerga: de costas nenhum, de lado so o do lado de ca
  const l=lampsOf(vehKind(v)),a=yawOf(v.face),c=Math.cos(a),s=Math.sin(a);
  if(s<-.3)return[];
  if(!l[1])return[lampAt(a,l[0],0,l[2])];
  const both=[lampAt(a,l[0],-l[1],l[2]),lampAt(a,l[0],l[1],l[2])];
  return s<.3?[both[c>0?1:0]]:both;
}

window.SOLID34={raster,fit,hex,mix,prism,box,KY};   // o desenhista, para os objetos do cenario (js/50)
window.VEH34={DIRS,SW,SH,OX,OY,KY,render,sprite,spriteOf,optsOf,warm,cache,yawOf,dirOf,topOf,nose,lampDots,
  get made(){return canvasesMade;},
  drawWreck(x,y,big){ctx.drawImage(sprite(big?'wreck2':'wreck','#7a4a30',0,{}),Math.round(x)-OX,Math.round(y)+3-OY);}};

/* sombra e marolas: ficam no chao, antes de tudo que fica em pe */
window.drawVehicleGround=function(v){
  const wat=v._wst=vehWaterState(v),sunk=wat?Math.min(1,wat.depth*3):0;   // na agua (js/35)
  if(sunk<1){const ga=ctx.globalAlpha;ctx.globalAlpha=ga*(1-sunk);shadowCar({x:v.x,y:v.y,face:yawOf(v.face)},v.w||28,v.h||15,KY);ctx.globalAlpha=ga;}   // dentro d'agua a sombra no chao some
  if(wat)vehWaterUnder(v,wat);
};
/* o corpo: entra na ordem de profundidade junto com arvores, casas e personagens (js/14) */
window.drawVehicleBody=function(v){
  const wat=v._wst,sunk=wat?Math.min(1,wat.depth*3):0;
  const dk=wat?wat.dk:0,bob=wat&&!v.destroyed?Math.round(Math.sin(T*3.2+v.x*.05)*(.7+.9*dk)*sunk+dk*2):0;   // boia de leve; no fundo balanca mais e afunda ate 2 px
  const spr=spriteOf(v),x=Math.round(v.x)-OX,y=Math.round(v.y+bob)+3-OY;
  const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
  ctx.drawImage(spr,x,y);
  if(wat)vehWaterSprite(v,wat,spr,x,y);
  ctx.imageSmoothingEnabled=sm;
  if(!v.destroyed&&v.dying){   // pegando fogo: chamas saindo do capo
    const p=lampAt(yawOf(v.face),(v.w||28)*.28,0,8);
    for(let i=0;i<4;i++){
      const h=3+Math.round(2+2*Math.sin(T*13+i*2.1)),fx=v.x+p[0]-4+i*2.4,fy=v.y+p[1]+bob;
      R(fx,fy-h,3,h,'#d84818');R(fx,fy-h+1,2,h-2,'#ff8828');R(fx+1,fy-3,1,2,'#ffd860');
    }
  }
  if(wat)vehWaterOver(wat);
};
/* nomes dos aliados e barra de vida: por cima de tudo */
window.drawVehicleHud=function(v){
  if(v.destroyed)return;
  drawVehTags(v);
  if(v.showHp>0||(v.hp!==undefined&&v.hp<(v.maxHp||100))||v.dying){
    const maxH=v.maxHp||100,hp=Math.max(0,v.hp===undefined?maxH:v.hp),bw=22,ratio=clamp(hp/maxH,0,1),y=v.y-topOf(v)-4;
    R(v.x-bw/2,y,bw,3,'#220000');
    R(v.x-bw/2,y,Math.max(1,bw*ratio),3,ratio>0.5?'#40c060':ratio>0.25?'#e0a020':'#e04040');
    if(v.dying){
      ctx.font='bold 7px "Courier New",monospace';ctx.textAlign='center';
      ctx.fillStyle='#ff8040';
      ctx.fillText(Math.ceil(v.explodeT||0)+'s',v.x,y-4);
    }
  }
};
/* o veiculo completo de uma vez (testes e usos avulsos) */
window.drawVehicle=function(v){drawVehicleGround(v);drawVehicleBody(v);drawVehicleHud(v);};
})();
