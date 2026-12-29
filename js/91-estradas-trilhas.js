/* ====================== ESTRADAS ENTRE VILAS E TRILHAS (floresta, deserto e neve) ======================
   As estradas entre vilas eram retas em L e em Z, muitas vezes lado a lado. Agora cada uma procura o caminho numa grade do mapa: contorna as
   construções, segue um relevo de custo suave (que entorta o traçado), entra na vila pela ponta de uma rua e, chegando perto de uma estrada que
   já existe, se junta a ela numa bifurcação. Todas as vilas ficam ligadas. As ruas de dentro da vila não mudam (as casas estão alinhadas nelas).
   Trilhas estreitas de terra batida levam da estrada até os pontos de interesse: lagos, milharal, templo, expedição, avião e posto de vigia.
   Nada aqui usa o sorteio da semente (só os carros das estradas, em estradasCarros): sai tudo da geometria do mundo, igual para todos no multiplayer.
   `roads` continua valendo: as estradas entram nele como quadrados pequenos (seg:true) ao longo da curva desenhada, então árvore, pedra, lago,
   milharal e carro parado seguem desviando delas. */
(function(){
const G=32,HW=28,TW_=14,PASSO=26;
let GW=0,GH=0;
let inter=[],trails=[];
function reset(){inter=[];trails=[];}

/* ---------- grade, custo e busca ---------- */
function grid(){GW=Math.ceil(WW/G);GH=Math.ceil(WH/G);return new Float32Array(GW*GH);}
const cellAt=(x,y)=>clamp(Math.floor(y/G),0,GH-1)*GW+clamp(Math.floor(x/G),0,GW-1);
const centro=i=>[(i%GW)*G+G/2,Math.floor(i/GW)*G+G/2];
/* custo base: ondas grandes e um recorte menor. forca = quanto o traçado foge da linha reta */
function custoBase(seed,sc,forca){
  const c=grid(),s=((seed>>>0)%999983)*7+211;
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){
    const borda=x<2||y<2||x>=GW-2||y>=GH-2;
    c[y*GW+x]=borda?Infinity:1+forca*rmNoise(x,y,sc,s)+forca*.45*rmNoise(x,y,sc*.38,s+1);
  }
  return c;
}
/* aplica fn(celula) a toda celula cujo centro cai no retângulo (folga m) */
function naArea(x,y,w,h,m,fn){
  const x0=Math.max(0,Math.ceil((x-m-G/2)/G)),x1=Math.min(GW-1,Math.floor((x+w+m-G/2)/G)),y0=Math.max(0,Math.ceil((y-m-G/2)/G)),y1=Math.min(GH-1,Math.floor((y+h+m-G/2)/G));
  for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)fn(cy*GW+cx);
}
function livre(c,x0,y0,x1,y1){
  const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/10));
  for(let k=0;k<=n;k++){const t=k/n;if(!isFinite(c[cellAt(x0+(x1-x0)*t,y0+(y1-y0)*t)]))return false;}
  return true;
}
function custoReta(c,a,b){
  const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(d/16));let s=0;
  for(let k=0;k<n;k++){const t=(k+.5)/n,v=c[cellAt(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)];if(!isFinite(v))return Infinity;s+=v*d/n;}
  return s;
}
/* menor caminho de qualquer origem ate a primeira celula ligada a rede */
function busca(c,origens,rede){
  const n=GW*GH,dist=new Float64Array(n).fill(Infinity),pai=new Int32Array(n).fill(-1),dono=new Int32Array(n).fill(-1),feito=new Uint8Array(n);
  const hi=[],hd=[];
  const sobe=(i,d)=>{let k=hi.length;hi.push(i);hd.push(d);while(k>0){const p=(k-1)>>1;if(hd[p]<=d)break;hi[k]=hi[p];hd[k]=hd[p];k=p;}hi[k]=i;hd[k]=d;};
  const tira=()=>{const r=hi[0],li=hi.pop(),ld=hd.pop(),L=hi.length;if(L){let k=0;while(true){let j=2*k+1;if(j>=L)break;if(j+1<L&&hd[j+1]<hd[j])j++;if(hd[j]>=ld)break;hi[k]=hi[j];hd[k]=hd[j];k=j;}hi[k]=li;hd[k]=ld;}return r;};
  origens.forEach((o,oi)=>{const i=cellAt(o.ax,o.ay);if(isFinite(c[i])&&dist[i]>0){dist[i]=0;dono[i]=oi;sobe(i,0);}});
  const VIZ=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.4142],[1,-1,1.4142],[-1,1,1.4142],[-1,-1,1.4142]];
  while(hi.length){
    const i=tira();if(feito[i])continue;feito[i]=1;
    if(rede.has(i)){
      const cam=[];for(let k=i;k>=0;k=pai[k])cam.push(centro(k));
      cam.reverse();
      return {cam,origem:origens[dono[i]],alvo:rede.get(i)};
    }
    const x=i%GW,y=(i/GW)|0;
    for(const [dx,dy,p] of VIZ){
      const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=GW||ny>=GH)continue;
      const j=ny*GW+nx;if(feito[j]||!isFinite(c[j]))continue;
      if(dx&&dy&&(!isFinite(c[y*GW+nx])||!isFinite(c[ny*GW+x])))continue;   // nao passa raspando em quina
      const d=dist[i]+p*(c[i]+c[j])/2;
      if(d<dist[j]){dist[j]=d;pai[j]=i;dono[j]=dono[i];sobe(j,d);}
    }
  }
  return null;
}
/* grade em escada -> poucos trechos retos em qualquer angulo, sem perder as voltas que o custo pediu */
function alisa(c,pts){
  const ac=[0];for(let i=1;i<pts.length;i++)ac.push(ac[i-1]+custoReta(c,pts[i-1],pts[i]));
  const out=[pts[0]];let i=0;
  while(i<pts.length-1){
    let j=i+1;
    for(let k=i+2;k<pts.length;k++){
      if(Math.hypot(pts[k][0]-pts[i][0],pts[k][1]-pts[i][1])>520)break;
      if(custoReta(c,pts[i],pts[k])<=(ac[k]-ac[i])*1.015)j=k;
    }
    out.push(pts[j]);i=j;
  }
  return out;
}
/* trecho comprido e reto ganha uma barriga suave para um dos lados */
function barriga(c,pts,min,amp){
  const out=[pts[0]];
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(d>min){
      const h=rmHash(Math.round(a[0]+b[0]),Math.round(a[1]+b[1]),77),s=(h<.5?-1:1)*amp*(.6+.8*((h*7)%1))*Math.min(1,d/(min*1.6));
      for(const k of [1,-1]){
        const m=[(a[0]+b[0])/2-(b[1]-a[1])/d*s*k,(a[1]+b[1])/2+(b[0]-a[0])/d*s*k];
        if(livre(c,a[0],a[1],m[0],m[1])&&livre(c,m[0],m[1],b[0],b[1])){out.push(m);break;}
      }
    }
    out.push(b);
  }
  return out;
}
/* maior raio de curva que nao leva o arco para cima de uma area bloqueada */
function raio(c,pts,R){
  const a=pts[0],z=pts[pts.length-1];   // as pontas entram de proposito em portas e lugares
  for(const r of [R,R*.6,R*.35]){
    const d=roadDense(pts,r);let ok=true;
    for(let i=0;i<d.length;i+=2)if(!isFinite(c[cellAt(d[i],d[i+1])])&&Math.hypot(d[i]-a[0],d[i+1]-a[1])>80&&Math.hypot(d[i]-z[0],d[i+1]-z[1])>80){ok=false;break;}
    if(ok)return r;
  }
  return 12;
}
/* marca como "ligado a rede" o entorno de um ponto do tracado: quem chegar ali se junta nele */
function marca(rede,c,x,y,info,alcance){
  const cx=Math.floor(x/G),cy=Math.floor(y/G);
  for(let j=-alcance;j<=alcance;j++)for(let i=-alcance;i<=alcance;i++){
    const nx=cx+i,ny=cy+j;if(nx<0||ny<0||nx>=GW||ny>=GH)continue;
    const k=ny*GW+nx;if(!isFinite(c[k]))continue;
    const q=centro(k),d=Math.hypot(q[0]-x,q[1]-y),v=rede.get(k);
    if(v&&v.d<=d)continue;
    if(!livre(c,q[0],q[1],x,y))continue;
    rede.set(k,{x:x,y:y,d:d,porta:info||null});
  }
}
function marcaLinha(rede,c,L,alcance){
  const d=roadDense(L.pts,L.r);
  for(let i=0;i<d.length;i+=8)marca(rede,c,d[i],d[i+1],null,alcance);
}

/* ---------- estradas entre vilas ---------- */
/* portas = pontas das ruas da vila, com o ponto de chegada um pouco para fora */
function portas(t){
  const out=[],hs=t.hubs,add=(x,y,dx,dy)=>out.push({x:x,y:y,ax:x+dx*56,ay:y+dy*56});
  for(const h of hs){add(t.box.x1-17,h,1,0);add(t.hubx,h,-1,0);}
  add(t.hubx,hs[0],0,-1);add(t.hubx,hs[hs.length-1],0,1);
  return out;
}
function custoVilas(seed,folga,caixa){
  const c=custoBase(seed,17,1.7);
  if(caixa)for(const t of towns)naArea(t.box.x0,t.box.y0,t.box.x1-t.box.x0,t.box.y1-t.box.y0,8,i=>{c[i]*=6;});   // nao corta pelo meio dos quintais
  for(const b of blds)naArea(b.x,b.y,b.w,b.h,folga,i=>{c[i]=Infinity;});
  return c;
}
function liga(c,A,rede,seed){
  const r=busca(c,portas(A).filter(p=>livre(c,p.x,p.y,p.ax,p.ay)),rede);
  if(!r)return null;
  const o=r.origem,al=r.alvo;
  let meio=r.cam.slice(1);
  if(al.porta){if(meio.length)meio.pop();meio.push([al.porta.ax,al.porta.ay]);}
  else meio.push([al.x,al.y]);
  meio.unshift([o.ax,o.ay]);
  meio=barriga(c,alisa(c,meio),300,46);
  const pts=[[o.x,o.y]].concat(meio);
  if(al.porta)pts.push([al.porta.x,al.porta.y]);
  const limpo=pts.filter((p,i)=>!i||Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1])>4);
  if(limpo.length<2)return null;
  return {pts:limpo,w:HW,k:1,j1:!al.porta,r:raio(c,limpo,170),inter:true,seed:(Math.round(o.x)*7+Math.round(o.y)*13)%9973};
}
function estradasEntreVilas(){
  if(towns.length<2)return;
  const seed=window.WX_SEED|0;
  const niveis=[[40,true],[24,false],[6,false]];   // folga das construções; se uma vila ficar fechada, aperta
  const cs=[];const custo=n=>cs[n]||(cs[n]=custoVilas(seed,niveis[n][0],niveis[n][1]));
  const rede=new Map(),feitas=[towns[0]],falta=towns.slice(1);
  const marcaPortas=(c,t)=>{for(const p of portas(t))if(livre(c,p.x,p.y,p.ax,p.ay))marca(rede,c,p.ax,p.ay,p,1);};
  marcaPortas(custo(0),towns[0]);
  while(falta.length){
    let bi=0,bd=Infinity;
    falta.forEach((A,i)=>{for(const B of feitas){const d=Math.hypot(A.hubx-B.hubx,A.huby-B.huby);if(d<bd){bd=d;bi=i;}}});
    const A=falta.splice(bi,1)[0];
    let L=null,n=0;
    for(;n<niveis.length&&!L;n++)L=liga(custo(n),A,rede,seed);
    if(!L){   // ultimo recurso (nao visto nos testes): reta ate a vila mais proxima, para ninguem ficar sem estrada
      let B=feitas[0];for(const q of feitas)if(Math.hypot(q.hubx-A.hubx,q.huby-A.huby)<Math.hypot(B.hubx-A.hubx,B.huby-A.huby))B=q;
      L={pts:[[A.hubx,A.huby],[B.hubx,B.huby]],w:HW,k:1,r:12,inter:true,seed:1};
    }
    inter.push(L);
    marcaLinha(rede,custo(0),L,2);
    marcaPortas(custo(0),A);
    feitas.push(A);
  }
  for(const L of inter){
    roadLines.push(L);
    const s=roadCurve(L);
    let ax=s.x[0],ay=s.y[0],ant=0;
    for(let i=1;i<s.n;i++){
      if(s.s[i]-ant<PASSO&&i<s.n-1)continue;
      const bx=s.x[i],by=s.y[i];
      roads.push({x:Math.round(Math.min(ax,bx)-HW/2),y:Math.round(Math.min(ay,by)-HW/2),w:Math.round(Math.abs(bx-ax)+HW),h:Math.round(Math.abs(by-ay)+HW),vert:Math.abs(by-ay)>Math.abs(bx-ax),seg:true});
      ax=bx;ay=by;ant=s.s[i];
    }
  }
}
/* carros nas estradas entre vilas, na mão direita e virados no sentido da curva (chamado por genRuralVehicles) */
function estradasCarros(add){
  for(const L of inter){
    const s=roadCurve(L),len=s.s[s.n-1];
    if(len<240)continue;
    const n=Math.max(1,Math.round(len/150));   // a rede nova tem menos estrada repetida: um pouco mais juntos, para sobrar a mesma quantidade de carros
    for(let k=0;k<n;k++){
      if(_rng()>.7)continue;
      const d=70+_rng()*(len-140),volta=_rng()<.5;
      let i=1;while(i<s.n-1&&s.s[i]<d)i++;
      const j=Math.max(0,i-5),m=Math.min(s.n-1,i+5);
      const face=Math.atan2(s.y[m]-s.y[j],s.x[m]-s.x[j])+(volta?Math.PI:0);
      const x=s.x[i]-Math.sin(face)*6,y=s.y[i]+Math.cos(face)*6;
      if(vehicles.some(v=>Math.abs(v.x-x)<110&&Math.abs(v.y-y)<110))continue;
      if(blds.some(b=>x+20>b.x&&x-20<b.x+b.w&&y+20>b.y&&y-20<b.y+b.h))continue;
      add(x,y,face);
    }
  }
}

/* ---------- trilhas ---------- */
/* pontos de interesse do mundo: cada um com os lados por onde a trilha pode chegar (ax, ay = fora; x, y = fim da trilha) */
function pontos(){
  const out=[];
  lakes.forEach((l,n)=>{
    if(l.fountain)return;
    const lados=[];
    for(let k=0;k<12;k++){
      const a=k/12*6.2832,c=Math.cos(a),s=Math.sin(a);let d=l.r*.5;
      while(d<l.r*2.2&&pointInLake(l.cx+c*d,l.cy+s*d))d+=4;
      lados.push({x:l.cx+c*(d+6),y:l.cy+s*(d+6),ax:l.cx+c*(d+44),ay:l.cy+s*(d+44)});
    }
    out.push({nome:'lago',n:n,lados:lados});
  });
  const quatro=(F,fora,fim)=>{
    const cx=F.x+F.w/2,cy=F.y+F.h/2;
    return [[cx,F.y,0,-1],[cx,F.y+F.h,0,1],[F.x,cy,-1,0],[F.x+F.w,cy,1,0]].map(q=>({x:q[0]+q[2]*fim,y:q[1]+q[3]*fim,ax:q[0]+q[2]*fora,ay:q[1]+q[3]*fora}));
  };
  if(FIELD)out.push({nome:'milharal',lados:quatro(FIELD,46,2)});
  if(LM)out.push({nome:LM.kind==='temple'?'templo':'expedicao',lados:quatro(LM,46,2)});
  const t=window.towerInfo&&towerInfo();
  if(t)out.push({nome:'torre',lados:[{x:t.cx,y:t.foot+8,ax:t.cx,ay:t.foot+56}]});
  if(plane)out.push({nome:'aviao',lados:[[-1,0],[1,0],[0,-1],[0,1]].map(q=>({x:plane.x+q[0]*52,y:plane.y+q[1]*40,ax:plane.x+q[0]*88,ay:plane.y+q[1]*76}))});
  return out;
}
function custoTrilha(seed){
  const c=custoBase(seed^0x5a5a,8,1.5);
  const bloq=i=>{c[i]=Infinity;};
  for(const t of towns)naArea(t.box.x0,t.box.y0,t.box.x1-t.box.x0,t.box.y1-t.box.y0,0,i=>{c[i]*=5;});
  for(const b of blds)naArea(b.x,b.y,b.w,b.h,22,bloq);
  for(const l of lakes){
    if(l.fountain)continue;
    const R2=l.r*1.8;
    naArea(l.cx-R2,l.cy-R2,R2*2,R2*2,0,i=>{const q=centro(i);for(let dx=-18;dx<=18;dx+=18)for(let dy=-18;dy<=18;dy+=18)if(pointInLake(q[0]+dx,q[1]+dy)){c[i]=Infinity;return;}});
  }
  for(const F of [FIELD,LM])if(F)naArea(F.x,F.y,F.w,F.h,18,bloq);
  const t=window.towerInfo&&towerInfo();
  if(t)naArea(t.core.x,t.core.y,t.core.w,t.core.h,6,bloq);
  if(plane)naArea(plane.x-35,plane.y-23,70,46,14,bloq);
  return c;
}
/* tira do caminho árvore, pedra e enfeite natural */
const NATURAL=new Set(['bush','bush2','fern','mushroom','log','stump','berry','tallgrass','flower_r','flower_b','flower_y','rock_moss','pine_sm','frozen_bush','frozen_log','snowpile','ice','icicle','crystal','cactus_sm','cactus_bg','cactus_tall','yucca','drybush','rock_sm','sandrock','bone','skull','dune','snowman','tumbleweed']);
function limpa(){
  const C=32,m=new Map();
  for(const L of trails){const s=roadCurve(L);for(let i=0;i<s.n;i++){const k=Math.floor(s.x[i]/C)*4096+Math.floor(s.y[i]/C);let a=m.get(k);if(!a)m.set(k,a=[]);a.push(s.x[i],s.y[i]);}}
  const perto=(o,r)=>{
    const cx=Math.floor(o.x/C),cy=Math.floor(o.y/C);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=m.get((cx+i)*4096+cy+j);if(a)for(let k=0;k<a.length;k+=2)if((o.x-a[k])**2+(o.y-a[k+1])**2<r*r)return true;}
    return false;
  };
  trees=trees.filter(o=>!perto(o,19));
  rocks=rocks.filter(o=>!perto(o,17));
  decorations=decorations.filter(o=>!(NATURAL.has(o.type)&&perto(o,14)));
  lampList=decorations.filter(d=>d.type==='lamp');
  SPG=null;
}
/* grava as trilhas na máscara do chão (2 e 3; a estrada, 1, fica por cima) */
function carimba(){
  if(!RM.a)return;
  const w=RM.w,h=RM.h,a=RM.a;
  for(const L of trails){
    const s=roadCurve(L);
    for(let i=0;i<s.n;i++){
      const px=s.x[i],py=s.y[i],hw=TW_/2+1.6*(rmN1(s.s[i]/44,L.seed+13)*2-1),r=hw+3;
      const x0=Math.max(0,Math.floor((px-r)/RC)),x1=Math.min(w-1,Math.floor((px+r)/RC)),y0=Math.max(0,Math.floor((py-r)/RC)),y1=Math.min(h-1,Math.floor((py+r)/RC));
      for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){
        const v=a[cy*w+cx];
        if(v===1||v===2)continue;
        const dd=Math.hypot(cx*RC+RC/2-px,cy*RC+RC/2-py),miolo=dd<=4.2;
        if(!miolo&&(v||dd>hw+(rmHash(cx,cy,14)-.5)*3))continue;
        a[cy*w+cx]=miolo?2:3;   // 2 = miolo de terra, sempre continuo; 3 = borda falhada
        for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const x=cx+k,y=cy+j;if(x>=0&&y>=0&&x<w&&y<h)RM.t[(y>>2)*RM.tw+(x>>2)]=1;}
      }
    }
  }
}
function trilhasGen(seed){
  if(selectedMap==='city'||!RM.a)return;
  const c=custoTrilha(seed|0),rede=new Map();
  for(const L of roadLines)marcaLinha(rede,c,L,1);
  const falta=pontos();
  while(falta.length){
    /* primeiro o que esta mais perto da rede: os de longe aproveitam a trilha dos vizinhos.
       So o ponto de chegada (ax, ay) precisa estar livre: o fim (x, y) fica dentro da area do proprio lugar */
    let bi=0,bd=Infinity,br=null;
    falta.forEach((p,i)=>{const r=busca(c,p.lados.filter(q=>isFinite(c[cellAt(q.ax,q.ay)])),rede);if(!r){return;}let d=0;for(let k=1;k<r.cam.length;k++)d+=Math.hypot(r.cam[k][0]-r.cam[k-1][0],r.cam[k][1]-r.cam[k-1][1]);if(d<bd){bd=d;bi=i;br=r;}});
    if(!br)break;
    const p=falta.splice(bi,1)[0],o=br.origem;
    let meio=br.cam.slice(1);
    meio.push([br.alvo.x,br.alvo.y]);meio.unshift([o.ax,o.ay]);
    meio=barriga(c,alisa(c,meio),170,30);
    const pts=[[o.x,o.y]].concat(meio).filter((q,i,a)=>!i||Math.hypot(q[0]-a[i-1][0],q[1]-a[i-1][1])>4);
    if(pts.length<2)continue;
    const L={pts:pts,w:TW_,k:1,r:raio(c,pts,90),curva:.45,seed:(Math.round(o.x)*7+Math.round(o.y)*13)%9973,nome:p.nome};
    trails.push(L);
    marcaLinha(rede,c,L,1);
  }
  carimba();
  limpa();
}
/* terreno sob o veículo numa trilha: terra batida, entre o chão do mapa e a estrada */
function trailAt(x,y){
  if(!RM.a)return false;
  const cx=Math.floor(x/RC),cy=Math.floor(y/RC);
  return cx>=0&&cy>=0&&cx<RM.w&&cy<RM.h&&RM.a[cy*RM.w+cx]>1;
}
const terrCache={};
function trailTerr(x,y){
  if(!trailAt(x,y))return null;
  const m=selectedMap;
  if(!terrCache[m]){
    const b=m==='desert'?TERR.sand:m==='snow'?TERR.snow:TERR.grass,r=m==='snow'?TERR.icy:TERR.road;
    terrCache[m]={id:b.id,spd:(b.spd+r.spd)/2,acc:(b.acc+r.acc)/2,steer:(b.steer+r.steer)/2,coast:b.coast,dust:b.dust};
  }
  return terrCache[m];
}
/* desenho: mais apagado e falhado que a estrada, com tufo aparecendo no meio */
const TPAL={
  forest:{t:['#6c6a40','#726b43','#786e47'],edge:'#55602f',fr:'#4b5c2b'},
  desert:{t:['#a8945c','#a08c58','#ae9a62'],edge:'#b39c5e',fr:'#8f7c4c'},
  snow:  {t:['#a3b0bd','#abb7c4','#9daab8'],edge:'#c2ccd8',fr:'#dbe4ec'}
};
function trailCell(q,cx,cy,px,py,borda){
  const P_=TPAL[selectedMap];if(!P_)return;
  const hh=rmHash(cx,cy,21);
  if(borda){
    if(hh<.3)q(px,py,RC,RC,P_.edge);else if(hh<.62)q(px+1,py+1,2,2,P_.t[1]);else if(hh<.74)q(px,py+2,3,1,P_.fr);
  }else{
    const n=rmNoise(cx,cy,5,23);
    q(px,py,RC,RC,P_.t[n<.36?0:n<.68?1:2]);
    if(hh>.9)q(px+1,py+1,2,2,P_.fr);
  }
}
window.estradasReset=reset;window.estradasEntreVilas=estradasEntreVilas;window.estradasCarros=estradasCarros;
window.trilhasGen=trilhasGen;window.trailAt=trailAt;window.trailTerr=trailTerr;window.trailCell=trailCell;
window.estradasInfo=()=>({inter:inter,trilhas:trails});
})();
