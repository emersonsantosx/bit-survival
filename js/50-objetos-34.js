/* ====================== OBJETOS DO CENARIO EM VISAO 3/4 ======================
   Bau (do jogador e de mapa), poco, fogueira, barraca, barraca velha, tronco de sentar, barco e helicoptero caido: pequenos modelos de solidos
   convexos desenhados pelo mesmo tracador dos veiculos (SOLID34, js/49): mesma camera (de cima e um pouco do sul), mesma luz (noroeste) e mesmo
   acabamento. u = leste, v = sul (profundidade do chao, encurtada na tela por KY), z = altura. Cada desenho e gerado uma vez, guardado e depois vira um
   drawImage. So visual: colisao, geracao do mundo, save e rede nao mudam. Chamas, fumaca, balde, bandeira e sombras continuam desenhados por quadro.
   Medidas pensadas ao lado do personagem (8 x 18). */
(function(){
const K=window.SOLID34,hex=K.hex,mix=K.mix,box=K.box,prism=K.prism;

/* ---------- solidos a mais ---------- */
/* perfil convexo esticado num dos eixos: 'u' = pontos (v,z) de u=a ate u=b; 'z' = pontos (u,v) de z=a ate z=b ('v' e o prism do js/49) */
function slab(axis,pts,a,b,col,o){
  const ax=axis==='u'?0:2,i1=axis==='u'?1:0,i2=axis==='u'?2:1;
  const mk=(c1,c2,c3)=>{const p=[0,0,0];p[i1]=c1;p[i2]=c2;p[ax]=c3;return p;};
  const c1=pts.reduce((s,p)=>s+p[0],0)/pts.length,c2=pts.reduce((s,p)=>s+p[1],0)/pts.length;
  const hi=mk(0,0,1),lo=mk(0,0,-1),pl=[[hi[0],hi[1],hi[2],b],[lo[0],lo[1],lo[2],-a]],vt=[];
  for(let i=0;i<pts.length;i++){
    const p=pts[i],q=pts[(i+1)%pts.length];let n1=q[1]-p[1],n2=p[0]-q[0];const m=Math.hypot(n1,n2);n1/=m;n2/=m;
    if(n1*(c1-p[0])+n2*(c2-p[1])>0){n1=-n1;n2=-n2;}
    const n=mk(n1,n2,0);pl.push([n[0],n[1],n[2],n1*p[0]+n2*p[1]]);
    vt.push(mk(p[0],p[1],a),mk(p[0],p[1],b));
  }
  return Object.assign({pl,vt,col},o||{});
}
/* barra de secao quadrada (meia largura r) entre dois pontos quaisquer: lenha, esqui, pa de rotor */
function beam(p0,p1,r,col,o){
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const norm=a=>{const m=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/m,a[1]/m,a[2]/m];};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const d=norm(sub(p1,p0)),e1=norm(cross(d,Math.abs(d[2])>.95?[1,0,0]:[0,0,1])),e2=cross(d,e1),neg=a=>[-a[0],-a[1],-a[2]];
  const pl=[[d,dot(d,p1)],[neg(d),-dot(d,p0)],[e1,dot(e1,p0)+r],[neg(e1),-dot(e1,p0)+r],[e2,dot(e2,p0)+r],[neg(e2),-dot(e2,p0)+r]].map(q=>[q[0][0],q[0][1],q[0][2],q[1]]);
  const vt=[];
  for(const p of[p0,p1])for(const a of[-r,r])for(const b of[-r,r])vt.push([p[0]+e1[0]*a+e2[0]*b,p[1]+e1[1]*a+e2[1]*b,p[2]+e1[2]*a+e2[2]*b]);
  return Object.assign({pl,vt,col},o||{});
}
/* mais um plano de corte num solido (n . p <= d) */
function cut(p,n,d){const m=Math.hypot(n[0],n[1],n[2]);p.pl.push([n[0]/m,n[1]/m,n[2]/m,d/m]);return p;}
const ring=(n,ru,rv,off)=>{const a=[];for(let i=0;i<n;i++){const t=(i+(off||0))/n*Math.PI*2;a.push([Math.cos(t)*ru,Math.sin(t)*rv]);}return a;};

/* ---------- cache ---------- */
const cache=new Map();
/* d = [largura, altura, ox, oy]: tamanho do quadro e o pixel do centro do modelo no chao */
function spr(key,d,build,opts){
  let cv=cache.get(key);
  if(!cv){
    const o=opts||{},P=build();for(const p of P)K.fit(p,[1,1,1],[0,0,0]);
    cv=K.raster(P,o.yaw||0,d[0],d[1],d[2],d[3],o.hz===undefined?.6:o.hz,o);
    cv._ox=d[2];cv._oy=d[3];cache.set(key,cv);
    if(cache.size>200)cache.delete(cache.keys().next().value);
  }
  return cv;
}
function put(cv,x,y){
  const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
  ctx.drawImage(cv,Math.round(x)-cv._ox,Math.round(y)-cv._oy);
  ctx.imageSmoothingEnabled=sm;
}
const snowLv=()=>{const k=window.snowAcc?snowAcc():0;return k<.06?0:k<.6?1:2;};

/* ---------- bau: caixa de madeira com tampa abaulada, cintas e fecho (frente em +v) ---------- */
function chestModel(c,open){
  const P=[],base=hex(c.base),lid=mix(base,[255,255,255],.07),band=hex(c.band),line=mix(base,[0,0,0],.45);
  const iron=u=>Math.abs(u)>3&&Math.abs(u)<5;
  P.push(box(-7,7,-5,5,0,5,c.base,{noSnow:!!open,paint:(u,v,z,n)=>{
    if(open&&n[2]>.8)return Math.abs(u)<5.6&&Math.abs(v)<3.6?((u>-4&&u<-1&&v>-1&&v<2)||(u>2&&u<4&&v>0)?[58,42,20]:[26,16,8]):mix(base,[255,255,255],.2);
    if(Math.abs(n[0])>.7){   // pontas: alca de ferro e fresta da tampa
      if(!open&&z>3.9)return line;
      return Math.abs(v)<2&&z>2&&z<3.2?[58,58,68]:mix(base,[0,0,0],.08);
    }
    if(iron(u))return band;
    if(!open&&z>3.9)return line;                       // fresta entre o corpo e a tampa
    if(z>1.8&&z<2.8&&n[2]<.5)return mix(base,[0,0,0],.2);   // juncao das tabuas
    return base;}}));
  if(open){   // tampa levantada para tras: a camera ve o forro
    P.push(slab('u',[[-5,5],[-3.8,5.4],[-5.6,12],[-7.2,11.4]],-7,7,c.base,{noSnow:true,paint:(u,v,z,n)=>{
      if(n[1]>.5)return z>10.8||Math.abs(u)>5.8?band:mix(base,[0,0,0],.3);
      return iron(u)?band:lid;}}));
    return P;
  }
  P.push(slab('u',[[-5,5],[5,5],[5,5.8],[3.2,7.4],[-3.2,7.4],[-5,5.8]],-7,7,c.base,{paint:(u,v,z,n)=>{
    if(iron(u))return band;
    if(n[2]>.9&&(Math.abs(v+.2)<.6))return mix(lid,[0,0,0],.18);
    return lid;}}));
  P.push(box(-1.9,1.9,4.6,6.2,2.8,6,'#ffd84a',{glow:1,noSnow:true,paint:(u,v,z,n)=>n[1]>.5&&Math.abs(u)<.8&&z>3.4&&z<4.8?[96,62,18]:(z>5?[255,236,130]:[236,188,52])}));
  for(const s of[-1,1])P.push(box(s*4-1,s*4+1,-5.8,-4.6,3.4,6,'#3a3a44',{noSnow:true}));   // dobradicas
  return P;
}
const CHEST={player:{base:'#a8713a',band:'#9aa4b6'},wood:{base:'#8a6a3a',band:'#c0a060'},gold:{base:'#8a5a1a',band:'#f0c830'},ice:{base:'#5a7a98',band:'#c8e4f4'}};
/* o: 0 frente (fecho ao sul), 1 costas, 2 fecho a oeste, 3 fecho a leste */
const CHEST_YAW=[0,Math.PI,Math.PI/2,-Math.PI/2];
function chestSprite(kind,o,open){
  const sn=snowLv();
  return spr('chest|'+kind+'|'+o+'|'+(open?1:0)+'|'+sn,[24,30,12,19],()=>chestModel(CHEST[kind]||CHEST.wood,open),{yaw:CHEST_YAW[o]||0,snow:sn});
}
/* (x,y) = pe do bau: o centro do modelo fica 4 px acima */
function chest(x,y,kind,o,open){put(chestSprite(kind,o||0,open),x,y-4);}

/* ---------- poco: aro de pedra, agua, dois postes e telhadinho de duas aguas ---------- */
function wellModel(ice,sn){
  const P=[],N=14,out=ring(N,10,8.6),inn=ring(N,6.6,5.4);
  for(let i=0;i<N;i++){
    const j=(i+1)%N,col=['#9aa0a8','#8b919b','#a6acb2'][i%3];
    P.push(slab('z',[out[i],out[j],inn[j],inn[i]],0,7,col,{paint:(u,v,z,n)=>{
      if(n[2]>.8)return mix(hex(col),[255,255,255],.1);
      if(z>3&&z<4)return mix(hex(col),[0,0,0],.34);   // junta entre as fiadas
      return hex(col);}}));
  }
  P.push(slab('z',ring(N,6.9,5.7),0,3,ice?'#dff3ff':'#2a6a9a',{noSnow:true,paint:(u,v)=>{
    if((v>.6&&v<1.8&&u>.4&&u<3.6)||(v>-.8&&v<.4&&u>-3.6&&u<-2.2))return ice?[255,255,255]:[90,168,216];
    return v<-2.2?hex(ice?'#b4d4e8':'#1e4e78'):hex(ice?'#dff3ff':'#2a6a9a');}}));
  for(const s of[-1,1])P.push(box(s*9.6-1,s*9.6+1,-1,1,0,26,'#7a5030'));
  P.push(box(-9,9,-.8,.8,23.5,25.5,'#6a4428'));
  P.push(slab('u',[[-6,25],[6,25],[6,26],[0,30.5],[-6,26]],-12,12,'#a23428',{noSnow:true,paint:(u,v,z,n)=>{
    if(sn&&n[2]>.4&&z>(sn>1?26.8:28.8))return[232,242,248];
    if(Math.abs(n[0])>.8)return[106,68,40];                                   // empena de madeira
    if(z>29.6)return[206,84,62];                                              // cumeeira
    if(((z%2)+2)%2<.7)return[126,38,30];                                      // fiadas de telha
    return(((u+(z>28?1.5:0))%3)+3)%3<.6?[140,44,34]:[166,54,42];}}));
  if(ice)for(const s of[-1,1])P.push(box(s*7-1,s*7+1,6,7.4,6.6,7.6,'#f4fbff',{glow:1}));   // geada na borda
  return P;
}
function well(x,y,ice){
  const sn=snowLv();
  put(spr('well|'+(ice?1:0)+'|'+sn,[30,46,15,36],()=>wellModel(ice,sn),{snow:sn}),x,y-2);
}

/* ---------- fogueira: roda de pedras e lenha armada; as pedras da frente sao um desenho a parte, por cima do pe das chamas ---------- */
function fireStones(front){
  const P=[],N=9;
  for(let i=0;i<N;i++){
    const a=(i+.5)/N*Math.PI*2,cu=Math.cos(a)*7.4,cv=Math.sin(a)*5.6;
    if((cv>1.5)!==front)continue;
    const col=['#8a8a90','#73737a','#99999f'][i%3],r=i%2?2:1.7;
    P.push(slab('z',ring(6,r,r,.5).map(q=>[q[0]+cu,q[1]+cv]),0,i%3?2.4:3,col));
  }
  return P;
}
function fireModel(){
  const P=fireStones(false);
  P.push(slab('z',ring(10,5.8,4.4),0,.5,'#2c241e',{noSnow:true,paint:(u,v)=>((Math.floor(u)*7+Math.floor(v)*11)%9+9)%9<2?[110,58,30]:[44,36,30]}));
  const log=(a,b,col)=>P.push(beam(a,b,1.15,col,{noSnow:true,paint:(u,v,z,n)=>{
    const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],m=Math.hypot(d[0],d[1],d[2]);
    return -(n[0]*d[0]+n[1]*d[1]+n[2]*d[2])/m>.9?[212,170,112]:hex(col);}}));   // ponta de baixo: madeira clara
  log([-6.4,2.6,.9],[1.4,-.8,5.4],'#7a5530');
  log([6.4,2.2,.9],[-1.4,-.4,5.4],'#6a4628');
  log([.6,-4.6,.9],[-.4,1,5.8],'#5a3a1c');
  return P;
}
function fireBack(x,y){put(spr('fire|b',[24,24,12,15],fireModel),x,y-1);}
function fireFront(x,y){put(spr('fire|f',[24,24,12,15],()=>fireStones(true)),x,y-1);}

/* ---------- barraca de duas aguas, com a entrada virada para a camera ---------- */
function tentModel(){
  const P=[],CAN=hex('#719457'),SEAM=mix(CAN,[0,0,0],.2);
  P.push(prism([[-19,0],[19,0],[19,1],[1.4,18],[-1.4,18],[-19,1]],-11,11,'#719457',{paint:(u,v,z,n)=>{
    if(n[1]>.9){   // frente: lona, abas amarradas e o vao da entrada com os dois sacos de dormir
      const half=13*(1-z/17);
      if(Math.abs(u)<half){
        if(z<4.2&&Math.abs(u)>1&&Math.abs(u)<9)return z>2.6?[214,210,196]:(u<0?[150,64,64]:[62,98,150]);
        return[24,30,32];
      }
      return Math.abs(u)<half+2?[176,196,138]:CAN;
    }
    if(z<1.6)return SEAM;
    if(((v+55)%7)<1)return SEAM;   // costuras da lona
    return CAN;}}));
  P.push(beam([0,-12.4,18],[0,12.4,18],.8,'#8a6a40'));   // pau da cumeeira, com as pontas para fora
  for(const su of[-1,1])for(const sv of[-9.5,10])P.push(box(su*21-1,su*21+1,sv-1,sv+1,0,2.6,'#8a6a40'));   // estacas
  return P;
}
function tent(x,y){put(spr('tent',[50,46,25,33],tentModel,{hz:1}),x,y-9);}

/* barraca velha do acampamento: lona desbotada e torta, remendo, rasgo e neve na cumeeira */
function oldTentModel(){
  const P=[],CAN=hex('#7c8a6a'),DK=mix(CAN,[0,0,0],.22);
  P.push(prism([[-15,0],[15,0],[15,1],[-1,13],[-3.4,13],[-15,1.4]],-8.5,8.5,'#7c8a6a',{noSnow:true,paint:(u,v,z,n)=>{
    if(n[1]>.9){
      const c=u+1.6,half=8.5*(1-z/11.5);
      if(Math.abs(c)<half)return[28,34,24];
      if(Math.abs(c)<half+1.6&&c<0)return[150,162,128];   // so a aba esquerda ainda esta presa
      if(u>6&&u<9.4&&z>1.6&&z<4)return[40,44,30];        // rasgo
      return CAN;
    }
    const edge=10.2+(((Math.floor(v*.8)*5)%4)+4)%4*.45;
    if(z>edge)return z>11.6?[250,253,255]:[226,236,242];
    if(n[0]<0&&u>-10&&u<-6&&v>-1&&v<4.5)return[138,112,80];   // remendo
    if(z<1.6||((v+55)%6)<1)return DK;
    return CAN;}}));
  P.push(beam([-2.2,8,13],[-2.2,10.4,14.6],.8,'#6a5236',{noSnow:true}));   // ponta do pau quebrado
  for(const su of[-1,1])P.push(box(su*16.5-1,su*16.5+1,7,9,0,2.2,'#6a5a44'));
  return P;
}
function oldTent(x,y){put(spr('oldtent',[40,36,20,25],oldTentModel,{hz:1}),x,y-6);}

/* ---------- tronco de sentar: cilindro deitado, casca com sulcos e a madeira clara nas pontas ---------- */
const LOG_R=4.6;
function logModel(across,len,sd,R0=LOG_R){
  const pts=ring(10,R0,R0).map(q=>[q[0],q[1]+R0]);
  const p=slab('u',pts,-len-3,len+3,'#6b4a2e',{paint:(u,v,z,n)=>{
    if(Math.abs(n[0])>.7){   // ponta cortada: casca em volta e aneis
      const r=Math.hypot(v,z-R0);
      if(r>R0-1.1)return[74,50,32];
      return r<1.1||(r>2.1&&r<2.9)?[185,138,82]:[222,184,126];
    }
    const a=Math.floor((Math.atan2(z-R0,v)+3.2)*2.2),w=(((Math.floor((u+sd+a*7)/5))%4)+4)%4;
    if(w===0)return[88,60,39];
    const kx=-8+(sd%9);
    if(u>kx&&u<kx+3&&z>R0&&v>0&&v<3.4)return u<kx+1?[46,32,20]:[74,50,32];   // no da madeira
    return n[2]>.8?[132,94,58]:[110,76,48];}});
  const sl=across?.55:0;   // deitado de lado a lado: as pontas levemente cortadas para o lado da camera, para os aneis aparecerem
  cut(p,[-1,sl,0],len);cut(p,[1,sl,0],len);
  return[p];
}
function log(x,y,across,sd){
  const s=sd&15,sn=snowLv();
  if(across)put(spr('log|h|'+s+'|'+sn,[52,18,26,13],()=>logModel(true,20.5,s),{snow:sn}),x,y+1);
  else put(spr('log|v|'+s+'|'+sn,[14,54,7,31],()=>logModel(false,23,s),{yaw:Math.PI/2,snow:sn}),x,y+1);
}

/* toco de lenha caido (enfeite do mapa): o mesmo cilindro, curto e mais fino; frozen = coberto de neve mesmo sem nevar */
function shortLog(x,y,sd,frozen){
  const s=sd&15,sn=frozen?2:snowLv();
  put(spr('dlog|'+s+'|'+sn,[28,18,14,12],()=>logModel(true,8,s,3.6),{snow:sn}),x,y);
}

/* ---------- barco: casco com costado, conves, cabine e mastro (proa para o leste) ---------- */
const HULL=[[-24,-8],[3,-10.5],[17,-7.5],[26,0],[17,7.5],[3,10.5],[-24,8]];
function inHull(u,v,m){   // dentro do contorno do conves com folga m
  for(let i=0;i<HULL.length;i++){
    const a=HULL[i],b=HULL[(i+1)%HULL.length],ex=b[0]-a[0],ey=b[1]-a[1],l=Math.hypot(ex,ey);
    if((ex*(v-a[1])-ey*(u-a[0]))/l<m)return false;
  }
  return true;
}
function boatModel(hc){
  const P=[],C=hex(hc[0]),LT=hex(hc[1]),DK=hex(hc[2]);
  P.push(slab('z',HULL,0,5.5,hc[0],{paint:(u,v,z,n)=>{
    if(n[2]>.8)return inHull(u,v,2)?(((v+60)%3)<.8?[190,170,132]:[216,201,168]):LT;   // conves de tabuas e borda
    if(z>4)return[232,224,207];
    return z<1.8?DK:C;}}));
  P.push(box(-10,5,-4.8,4.8,5.5,12,'#d9d1bd',{paint:(u,v,z,n)=>{
    if(z>7.2&&z<10.6&&(n[1]>.5?(u>-8.6&&u<3.6&&Math.abs(u+2.5)>.7):Math.abs(n[0])>.5&&Math.abs(v)<3.4))return[55,82,107];
    return[217,209,189];}}));
  P.push(box(-11,6.4,-5.8,5.8,12,13.8,'#ece6d6'));
  P.push(box(13.4,15,-.8,.8,5.5,23,'#7a5f40'));
  return P;
}
const HULLS=[['#8a3a2a','#b05a44','#5a2218'],['#2a5a8a','#4a82b4','#183a5a']];
function boat(x,y,v){put(spr('boat|'+v+'|'+snowLv(),[58,46,27,32],()=>boatModel(HULLS[v]),{snow:snowLv()}),x,y);}

/* ---------- helicoptero militar caido: nariz a oeste, cauda a leste ---------- */
function heliModel(){
  const P=[],OL=hex('#66744e'),OD=hex('#4a553c'),BK='#2a2d31',GL=hex('#6aa4bc'),RED='#c24a3a',YEL='#b89a3a',CREAM=[214,210,188];
  /* patins (o do norte torto) e suportes */
  P.push(beam([-24,12,1.2],[9,12,1.2],1.1,BK),beam([-24,12,1.2],[-29,12,3.6],1,BK),beam([-22,-12,1.2],[11,-12,1.2],1.1,BK),beam([-22,-12,1.2],[-27,-15,1.8],1,BK));
  for(const s of[-1,1])P.push(beam([-15,s*12,1.2],[-13,s*7,6],1,BK),beam([3,s*12,1.2],[1,s*7,6],1,BK));
  /* cabine com o nariz afinando */
  const cab=prism([[-31,6],[-28,3],[8,3],[11,7],[11,16],[5,19.5],[-18,19.5],[-27,14],[-31,10]],-9,9,'#66744e',{paint:(u,v,z,n)=>{
    if(u<-19&&z>10){   // para-brisa estilhacado
      if(Math.abs(v)<.8||u>-20.2||z<11)return OD;
      const crack=Math.abs((v-3)-(z-15)*1.1)<.7||Math.abs((v+4)+(u+25)*.9)<.6||(v>1&&v<5&&Math.abs(z-13)<.5);
      return crack?[40,56,66]:(z>16?[140,194,214]:GL);
    }
    if(u<-25&&z<8.4&&z>4.6&&Math.abs(v)>1.2)return[52,74,86];   // janela do queixo
    if(n[1]>.8){   // lado de ca: porta arrancada, janela de tras e marcas
      if(u>-13&&u<-1&&z>5.4&&z<16.6){
        if(u>-11.4&&u<-7.6&&z<12.5)return[88,64,44];            // banco do piloto
        return z>15.4?[40,46,34]:[22,26,20];
      }
      if(u>-14.2&&u<.2&&z>4.4&&z<17.6)return OD;               // batente
      if(u>2.4&&u<8&&z>11&&z<15.6)return u<4&&z>13.6?[150,200,218]:GL;
      if(u>1.8&&z>7.6&&z<9)return CREAM;
      if(u>3&&u<6.4&&z>4.4&&z<7)return hex(YEL);
    }
    if(n[2]>.9&&(((u+60)%9)<.9))return OD;
    return z<5?OD:OL;}});
  for(const s of[-1,1])cut(cab,[-1/3,s,0],5+31/3);
  P.push(cab);
  /* motor e transmissao no teto, com a parte queimada */
  P.push(prism([[-12,19],[11,19],[9,24],[-8,24]],-6,6,'#525c42',{paint:(u,v,z,n)=>{
    if(u>2.5)return((Math.floor(u*1.3)+Math.floor(v*.9))%3+3)%3?[34,32,28]:[52,42,34];
    if(n[1]>.5&&z>20&&z<23&&((u+60)%3)<1.1)return[38,44,30];
    return[82,92,66];}}));
  P.push(box(10,14,-2.5,2.5,18.5,21.5,'#1e1e1c'));   // escapamento
  /* cauda, deriva, estabilizador e rotor de tras */
  P.push(prism([[10,8],[36,12],[36,15.8],[10,17]],-3.2,3.2,'#66744e',{paint:(u,v,z,n)=>u>24&&u<27?hex(YEL):(((u+60)%8)<.8?OD:OL)}));
  P.push(prism([[31,12],[37.5,12],[41,24],[36.5,24]],-1.2,1.2,'#525c42',{paint:(u,v,z)=>z>21?hex(RED):[82,92,66]}));
  P.push(box(25.5,29,-8.5,8.5,13,14.2,'#525c42'));
  P.push(beam([38,2.4,10],[38,2.4,27],.8,BK),beam([32.5,2.4,18.4],[43.5,2.4,18.4],.8,BK),box(36.6,39.4,1.2,3.6,17,19.8,'#8a8e94'));
  /* mastro, cubo e pas: uma inteira, uma dobrada ate o chao e uma quebrada */
  P.push(box(-2,1,-1.5,1.5,23.5,28,'#1c1e20'),box(-3.4,2.4,-2.8,2.8,26.8,29.2,'#55595e'));
  P.push(beam([0,0,28],[-6,-28,22],1.25,BK),beam([-6,-28,22],[-7,-32.5,21],1.25,RED));
  P.push(beam([0,0,28],[14,7,19],1.25,BK),beam([14,7,19],[24,17,1.6],1.25,BK),beam([24,17,1.6],[27,19.5,1],1.3,RED));
  P.push(beam([0,0,28],[-12,4,24.5],1.2,BK));
  /* porta caida, pedaco de pa e destrocos */
  P.push(box(-15,-2,13.5,20,0,1.6,'#66744e',{paint:(u,v)=>u>-13&&u<-6&&v>15&&v<18.5?GL:OL}));
  P.push(beam([-30,17.5,.7],[-18,21,.7],1,BK));
  P.push(box(-37,-34,-15,-12,0,2,'#66744e'),box(37,41,10,13,0,2.4,'#4a553c'),box(-22,-19,22,24,0,1.4,BK),box(17,20,-19,-17,0,1.6,BK),box(35,37,-15,-13,0,1.8,YEL));
  return P;
}
const heliSprite=()=>spr('heli|'+snowLv(),[94,80,44,53],heliModel,{snow:snowLv(),hz:1});
function heli(x,y){put(heliSprite(),x,y+3);}

window.OBJ34={chest,chestSprite,well,fireBack,fireFront,tent,oldTent,log,shortLog,boat,heli,heliSprite,cache};
})();
