/* ====================== MOVEIS E ENFEITES EM VISAO 3/4 ======================
   Mesma regra dos veiculos e dos objetos (js/49 e js/50): a camera olha de cima e um pouco do sul, entao tudo mostra o TOPO e a FRENTE (face sul),
   com a luz a noroeste. Como moveis e caixotes sao quase todos caixas alinhadas, aqui nao ha tracador: cada peca e uma lista de caixas e cilindros
   pintados em pixel, do fundo para a frente. A face sul de um movel encostado na parede de cima e a FRENTE dele; na parede de baixo sao as COSTAS;
   nas paredes laterais e o LADO.
   O desenho nunca sai do retangulo do movel para os lados nem para baixo: so sobe (ate a parede de tras). Colisao, geracao, loot, save e rede nao mudam.
   Cada desenho e gerado uma vez, guardado e depois vira um drawImage. */
(function(){
const hex=c=>{if(Array.isArray(c))return c;if(c.charAt(0)==='r')return c.slice(c.indexOf('(')+1,-1).split(',').map(Number);let s=c.slice(1);if(s.length===3)s=s.replace(/./g,'$&$&');return[0,2,4].map(i=>parseInt(s.substr(i,2),16));};
const rgb=a=>'rgb('+a.map(v=>Math.max(0,Math.min(255,Math.round(v)))).join(',')+')';
const sh=(c,k)=>rgb(hex(c).map(v=>v*k));                                   // escurece
const lt=(c,k)=>rgb(hex(c).map(v=>v+(255-v)*k));                            // clareia
const INK='#241a12';

/* ---------- montagem de uma peca ---------- */
/* K: coordenadas "do movel" como no desenho antigo: u ao longo da parede, v da parede para dentro do comodo, z altura */
function kit(f){
  const s=f.s||'t',hz=s==='t'||s==='b',len=hz?f.w:f.h,dep=hz?f.h:f.w,prims=[];
  const map=(u,v,du,dv)=>{
    if(s==='t')return[u,v,du,dv];if(s==='b')return[u,f.h-v-dv,du,dv];
    if(s==='l')return[v,u,dv,du];return[f.w-v-dv,u,dv,du];
  };
  const kind=s==='t'?'front':s==='b'?'back':'side';
  const K={f,s,hz,len,dep,sd:f.sd|0,kind,prims,fire:null,map};
  /* caixa. o: top (cor do topo), front (cor da face sul), t(T) pinta o topo, face(F) pinta a face sul, flat (sem filetes de luz) */
  K.box=(u,v,du,dv,z0,z1,col,o)=>{const r=map(u,v,du,dv);prims.push({x0:r[0],x1:r[0]+r[2],y0:r[1],y1:r[1]+r[3],z0,z1,col,o:o||{},type:'box'});};
  /* caixa dada direto no retangulo da tela (x para a direita, y para o sul) */
  K.wbox=(x,y,w,h,z0,z1,col,o)=>{prims.push({x0:x,x1:x+w,y0:y,y1:y+h,z0,z1,col,o:o||{},type:'box'});};
  /* cilindro em pe, centro em (u,v) */
  K.cyl=(u,v,r,z0,z1,col,o)=>{const m=map(u,v,0,0);K.wcyl(m[0],m[1],r,z0,z1,col,o);};
  K.wcyl=(cx,cy,r,z0,z1,col,o)=>{prims.push({x0:cx-r,x1:cx+r,y0:cy-r*.7,y1:cy+r*.7,z0,z1,cx,cy,r,col,o:o||{},type:'cyl'});};
  /* desenho livre (roda de frente, alca, cabo): ocupa a caixa dada e pinta com a funcao */
  K.free=(x,y,w,h,z0,z1,fn)=>{prims.push({x0:x,x1:x+w,y0:y,y1:y+h,z0,z1,fn,type:'free'});};
  return K;
}
/* quem e pintado antes de quem: o que esta ao norte, ou embaixo (quando os dois se cruzam na tela) */
function order(prims){
  const n=prims.length,after=prims.map(()=>[]),deg=new Array(n).fill(0),E=.01;
  const before=(a,b)=>a.x0<b.x1-E&&b.x0<a.x1-E&&(a.y1<=b.y0+E||(a.z1<=b.z0+E&&a.y0<b.y1-E&&b.y0<a.y1-E));
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(i!==j&&before(prims[i],prims[j])&&!before(prims[j],prims[i])){after[i].push(j);deg[j]++;}
  const out=[],done=new Array(n).fill(false);
  for(let k=0;k<n;k++){
    let i=0;while(i<n&&(done[i]||deg[i]>0))i++;
    if(i>=n){i=0;while(done[i])i++;}
    done[i]=true;out.push(prims[i]);for(const j of after[i])deg[j]--;
  }
  return out;
}
/* E = quanto a peca pode subir acima do proprio retangulo (a parede de tras limita). Peca alta demais para o espaco encolhe na altura */
function render(K,E){
  const f=K.f,P=K.prims;let zraw=1;for(const p of P)if(p.z1>zraw)zraw=p.z1;
  let ext=Math.max(0,Math.min(zraw,E));
  const zmax=Math.max(1,Math.min(zraw,f.h+ext-2));ext=Math.round(Math.min(ext,zmax));
  const zs=zmax/zraw,k=(f.h-zmax+ext)/f.h;
  const Y=gy=>f.h-(f.h-gy)*k,Z=z=>z*zs;
  const cv=document.createElement('canvas');cv.width=Math.ceil(f.w)+3;cv.height=Math.ceil(f.h)+ext+3;
  const c=cv.getContext('2d');
  const R=(x,y,w,h,col)=>{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y)+ext,Math.round(w),Math.round(h));};
  const clipR=(bx,by,bw,bh)=>(x,y,w,h,col)=>{const x0=Math.max(bx,x),y0=Math.max(by,y),x1=Math.min(bx+bw,x+w),y1=Math.min(by+bh,y+h);R(x0,y0,x1-x0,y1-y0,col);};
  const G={R,Y,Z,ext,k,zs,kind:K.kind,
    top:(y,z)=>Math.round(Y(y)-Z(z))};
  for(const p of order(P)){
    if(p.type==='free'){p.fn(G,p);continue;}
    const o=p.o;
    if(p.type==='box'){
      const x=Math.round(p.x0),w=Math.max(1,Math.round(p.x1)-x);
      const ty=Math.round(Y(p.y0)-Z(p.z1)),ey=Math.max(ty+1,Math.round(Y(p.y1)-Z(p.z1))),by=Math.max(ey+(p.z1>p.z0?1:0),Math.round(Y(p.y1)-Z(p.z0)));
      const topCol=o.top||lt(p.col,.12),frCol=o.front||sh(p.col,.7);
      R(x,ty,w,ey-ty,topCol);R(x,ey,w,by-ey,frCol);
      if(o.t){   // pintura do topo, nas coordenadas do movel
        const cl=clipR(x,ty,w,ey-ty);
        const T=(u,v,du,dv,col)=>{const r=K.map(u,v,du,dv),a=Math.round(Y(r[1])-Z(p.z1)),b=Math.max(a+1,Math.round(Y(r[1]+r[3])-Z(p.z1)));cl(r[0],a,r[2],b-a,col);};
        T.x=x;T.y=ty;T.w=w;T.h=ey-ty;T.R=cl;o.t(T);
      }
      if(o.face&&by>ey){
        const cl=clipR(x,ey,w,by-ey);
        const F=(a,b,fw,fh,col)=>cl(x+a,ey+b,fw,fh,col);F.w=w;F.h=by-ey;F.kind=K.kind;o.face(F);
      }
      if(!o.flat){
        R(x,ty,w,1,'rgba(255,255,255,.26)');R(x,ty+1,1,ey-ty-1,'rgba(255,255,255,.16)');
        if(by>ey){R(x,ey,1,by-ey,'rgba(255,255,255,.10)');R(x+w-1,ey,1,by-ey,'rgba(0,0,0,.30)');if(by-ey>2)R(x,by-1,w,1,'rgba(0,0,0,.34)');}
        if(w>2)R(x+w-1,ty,1,ey-ty,'rgba(0,0,0,.14)');
      }
    }else{   // cilindro: lado com luz a oeste e tampa em elipse
      const r=p.r,cy=p.cy,x0=Math.round(p.cx-r),d=Math.max(2,Math.round(r*2)),topCol=o.top||lt(p.col,.16),base=o.front||p.col;
      for(let i=0;i<d;i++){
        const t=(i+.5)/d*2-1,hy=Math.sqrt(1-t*t)*r*.7*k;
        const my=Y(cy)-Z(p.z1),a=Math.round(my-hy),m=Math.max(a+1,Math.round(my+hy)),b=Math.max(m,Math.round(Y(cy)-Z(p.z0)+hy));
        const lk=t<-.55?1.08:t<-.1?.96:t<.45?.8:.62;
        R(x0+i,m,1,b-m,sh(base,lk));
        for(const bd of o.bands||[]){const yb=Math.round(m+(b-m)*bd[0]);if(yb<b)R(x0+i,yb,1,bd[2]||1,sh(bd[1],lk));}
        R(x0+i,a,1,m-a,topCol);
        if(i<d/2)R(x0+i,a,1,1,lt(topCol.charAt(0)==='#'?topCol:p.col,.35));
      }
      if(o.t){const my=Math.round(Y(cy)-Z(p.z1));o.t((a,b,w,h,col)=>R(Math.round(p.cx)+a,my+b,w,h,col));}
    }
  }
  return{cv,ext,fire:K.fire?K.fire(G):null};
}

/* ====================== PECAS ====================== */
const GOODS=['#c04a3a','#d8b040','#4a8ac0','#5aa05a','#d8d0c0'];
const BOOKS=['#b04a3a','#3a6aa0','#c8a038','#4a8a52','#7a4a8a'];
const GLASS=['#3a8a52','#b87a2a','#8ac0d0','#8a2a2a','#d8c060'];
const MEDS=['#d84a4a','#4a8ac0','#3aa06a','#e8a030','#f8f8f8'];
const pick=(a,i)=>a[((i%a.length)+a.length)%a.length];
const legs=(K,u,v,du,dv,z,col,t)=>{t=t||2;for(const a of [u,u+du-t])for(const b of [v,v+dv-t])K.box(a,b,t,t,0,z,col);};
const wlegs=(K,x,y,w,h,z,col,t)=>{t=t||2;for(const a of [x,x+w-t])for(const b of [y,y+h-t])K.wbox(a,b,t,t,0,z,col);};
/* tampo sobre quatro pes */
function slabTable(K,z,top,edge,t){legs(K,1,1,K.len-2,K.dep-2,z-2,sh(edge,.8));K.box(0,0,K.len,K.dep,z-2,z,edge,{top,front:sh(edge,.9),t});}
/* cadeira: assento e encosto do lado de fora. dir: de que lado fica o encosto (n,s,w,e) na tela */
function chair(K,x,y,dir,col){
  const c=col||'#96683e';
  wlegs(K,x,y,6,5,3,sh(c,.55),1);K.wbox(x,y,6,5,3,4,c);
  if(dir==='n')K.wbox(x,y,6,1,4,10,sh(c,.9));
  else if(dir==='s')K.wbox(x,y+4,6,1,4,9,sh(c,.9));
  else if(dir==='w')K.wbox(x,y,1,5,4,10,sh(c,.9));
  else K.wbox(x+5,y,1,5,4,10,sh(c,.9));
}
/* armario fechado: caixa do tamanho do movel; front(F) so aparece quando ele esta de frente */
function cabinet(K,z,col,front,top,opt){
  const o=opt||{};
  K.box(0,0,K.len,K.dep,0,z,col,{top:o.top||lt(col,.14),front:o.front||sh(col,.78),t:top,face:F=>{
    if(F.kind==='front'&&front)front(F);
    else if(F.kind==='back'){if(o.back)o.back(F);else{F(2,1,F.w-4,1,'rgba(0,0,0,.22)');F(F.w>>1,1,1,F.h-2,'rgba(0,0,0,.18)');}}
    else if(F.kind==='side'){if(o.side)o.side(F);else F(2,2,F.w-4,Math.max(1,F.h-4),'rgba(255,255,255,.08)');}
  }});
}
const drawers=(cols,rows,knob)=>F=>{
  for(let j=1;j<rows;j++)F(1,Math.round(F.h*j/rows),F.w-2,1,'rgba(0,0,0,.34)');
  for(let i=1;i<cols;i++)F(Math.round(F.w*i/cols),1,1,F.h-2,'rgba(0,0,0,.34)');
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)F(Math.round(F.w*(i+.5)/cols)-1,Math.round(F.h*(j+.5)/rows),2,1,knob||'#f0d070');
};
const doors=(n,knob)=>F=>{
  for(let i=1;i<n;i++){const x=Math.round(F.w*i/n);F(x,1,1,F.h-2,'rgba(0,0,0,.4)');F(x-2,F.h>>1,1,2,knob||'#d8b860');F(x+2,F.h>>1,1,2,knob||'#d8b860');}
};
/* prateleiras abertas vistas de frente: fileiras de produtos */
const rows=(F,cols,step,gw,seed)=>{
  const n=Math.max(1,Math.floor((F.h-1)/4));
  for(let j=0;j<n;j++){
    const y=1+j*4;F(1,y,F.w-2,3,'rgba(20,12,6,.6)');
    for(let i=1,m=0;i+gw<F.w;i+=step,m++){const hh=2+((m+j+seed)%3===0?0:1);F(i+1,y+3-hh,gw,hh,pick(cols,m+j*2+seed));F(i+1,y+3-hh,1,1,'rgba(255,255,255,.4)');}
    F(1,y+3,F.w-2,1,'#9a7448');
  }
};
/* estante com mercadoria: frente com fileiras; de lado e de costas, as montantes e o que aparece por cima */
function shelfUnit(K,z,wood,cols,opt){
  const o=opt||{},gw=o.gw||2,step=o.step||3;
  K.box(0,0,K.len,K.dep,0,z,wood,{top:o.top||lt(wood,.08),front:sh(wood,.82),
    t:T=>{for(let i=2,m=0;i<K.len-2;i+=step,m++)T(i,Math.max(1,(K.dep>>1)-2),gw,Math.min(4,K.dep-2),pick(cols,m+K.sd));},
    face:F=>{
      if(F.kind==='front'||(o.both&&F.kind==='back'))rows(F,cols,step,gw,K.sd);
      else if(F.kind==='back'){for(let x=5;x<F.w-2;x+=7)F(x,1,1,F.h-2,'rgba(0,0,0,.2)');}
      else{F(1,1,1,F.h-2,'#9a7448');F(F.w-2,1,1,F.h-2,'#9a7448');for(let y=3;y<F.h-1;y+=4)F(1,y,F.w-2,1,'rgba(0,0,0,.3)');}
    }});
}
/* balcao de atendimento: corpo + tampo mais claro */
function counterBase(K,z,body,top,t,front){
  K.box(0,0,K.len,K.dep,0,z-1,body,{front:sh(body,.85),face:F=>{
    if(F.kind==='front'){if(front)front(F);else{for(let x=9;x<F.w-2;x+=10)F(x,1,1,F.h-2,'rgba(0,0,0,.3)');for(let x=4;x<F.w-2;x+=10)F(x,2,2,1,'rgba(255,255,255,.5)');}}
    else if(F.kind==='back'){for(let x=7;x<F.w-2;x+=8)F(x,1,1,F.h-2,'rgba(0,0,0,.2)');}
  }});
  K.box(0,0,K.len,K.dep,z-1,z,top,{top,front:lt(top,.2),t});
}
/* tela de monitor em pe, virada para dentro do comodo */
function screen(K,u,v,du,z0,z1,body,glow){
  K.box(u,v,du,2,z0,z1,body||'#1c2026',{top:'#3a4048',front:body||'#1c2026',
    t:T=>{T(u+1,v+1,du-2,1,glow||'#4a80a0');},
    face:F=>{if(F.kind==='front'){F(1,1,F.w-2,F.h-2,glow||'#33506b');F(2,2,3,1,'#a8d0f0');}else if(F.kind==='back')F((F.w>>1)-1,1,3,F.h-2,'#3a4048');}});
}
/* vaso, prato, caneca */
const cup=(K,u,v,z,col)=>K.box(u,v,2,2,z,z+2,col||'#f4f4f0');

const PEC={
/* ---------- sala ---------- */
couch(K){
  const L=K.len,D=K.dep,v4=[['#6e3636','#93504c'],['#35506e','#4c6e93'],['#4a5a36','#667a4c'],['#6a5030','#8c6c44']];
  const c=K.f.k==='couch'?v4[0]:pick(v4,K.sd),base=c[1],dk=c[0];
  const bk=K.s==='b'?8:11;
  K.box(0,0,L,4,0,bk,dk,{top:base});                                                                    // encosto (de costas fica mais baixo, o assento aparece)
  K.box(2,4,L-4,D-4,0,4,dk,{top:base,front:sh(base,.75),t:T=>{if(L>18)T(L>>1,4,1,D-4,dk);T(3,5,L-6,1,'rgba(255,255,255,.18)');},face:F=>{if(L>18&&F.kind==='front')F(F.w>>1,1,1,F.h-1,'rgba(0,0,0,.35)');}});
  K.box(0,4,2,D-4,0,7,dk,{top:lt(base,.08)});K.box(L-2,4,2,D-4,0,7,dk,{top:lt(base,.08)});                // bracos
},
armchair(K){PEC.couch(K);},
tv(K){
  const L=K.len,D=K.dep;
  K.box(0,0,L,D,0,4,'#5a4030',{face:F=>{if(F.kind==='front'){F(2,1,F.w-4,1,'#2a1c10');F((F.w>>1)-1,2,2,1,'#d8b860');}}});
  screen(K,1,2,L-2,4,12);
},
table(K){slabTable(K,7,'#8c6a42','#6a4a2c',T=>{T(3,2,4,3,'#ddd5c4');if(K.len>10&&K.dep>8)T(K.len-8,K.dep-5,4,3,'#ddd5c4');T(2,(K.dep>>1),K.len-4,1,'rgba(0,0,0,.12)');});},
ctable(K){slabTable(K,5,'#8c6238','#5a3a20',T=>{T(3,3,4,3,'#d8d0c0');T(K.len-5,K.dep-5,2,2,'#c84a3a');});},
bookcase(K){
  const L=K.len,D=K.dep;
  K.box(0,0,L,D,0,14,'#4e3420',{top:'#6a4a2c',
    t:T=>{for(let i=1;i<L-1;i+=2)T(i+1,1,1,Math.max(1,D-4),pick(BOOKS,(i>>1)+K.sd));},
    face:F=>{
      if(F.kind==='front'){for(let y=1,j=0;y+3<F.h;y+=4,j++){F(1,y,F.w-2,3,'#1c120a');for(let x=1,m=0;x<F.w-1;x++,m++){const hh=((m*7+j*3+K.sd)%5)?3:2;F(x,y+3-hh,1,hh,pick(BOOKS,((m+j*2+K.sd)>>1)));}F(1,y+3,F.w-2,1,'#9a7448');}}
      else{F(1,1,1,F.h-2,'#7a5430');F(F.w-2,1,1,F.h-2,'#7a5430');}
    }});
},
lamp(K){
  const u=K.len/2,v=K.dep/2;
  K.cyl(u,v,2.5,0,1,'#3a3028');K.cyl(u,v,.8,1,10,'#6a5a48');K.cyl(u,v,3,10,15,'#e8d890',{top:'#fff4b8',bands:[[.8,'#b8a460']]});
},
plant(K){
  const u=K.len/2,v=K.dep/2;
  K.cyl(u,v,3,0,5,'#9a5a38',{top:'#4a2a18'});
  K.cyl(u,v,4,6,9,'#2f7a38',{top:'#3f9246'});K.cyl(u-1,v-.5,2.5,9,12,'#378a40',{top:'#58ac5c'});K.cyl(u+1.5,v,1.5,9,11,'#4aa050',{top:'#70c070'});
},
/* ---------- quarto ---------- */
bed(K){bedPiece(K,false);},
bed2(K){bedPiece(K,true);},
wardrobe(K){cabinet(K,16,'#7a583a',F=>{F(1,1,F.w-2,1,'#9a7650');doors(2)(F);});},
nightstand(K){cabinet(K,7,'#80603c',drawers(1,2),T=>{T(2,2,3,3,'#d8d0c0');});},
dresser(K){cabinet(K,9,'#7a583a',drawers(3,2),T=>{T(2,2,5,3,'#d8d0c0');T(K.len-6,2,3,3,'#4a6a8a');});},
toybox(K){
  cabinet(K,7,'#c8663e',F=>{F((F.w>>1)-2,2,4,3,'#e8c040');},T=>{T(1,1,K.len-2,K.dep-2,'#7a3a2a');T(2,2,4,4,'#3a70b8');T(7,3,3,3,'#e8c040');T(K.len-4,2,2,5,'#4a9a50');});
  K.box(3,2,3,3,7,10,'#3a70b8');
},
coatrack(K){
  const g=['#a84a3a','#35507a','#4a6a3a','#7a5a30'],L=K.len,D=K.dep;
  K.box(0,0,L,1,0,K.s==='b'?3:14,'#5a3e26');
  for(let i=0,k=0;i+4<=L;i+=5,k++){const c=pick(g,k+K.sd);K.box(i,1,4,Math.min(3,D-1),3,12,c,{face:F=>{F((F.w>>1),1,1,F.h-2,'rgba(0,0,0,.3)');}});}
  if(K.s!=='b')K.box(0,0,L,2,13,14,'#8a6438');
},
trunk(K){cabinet(K,7,'#6e4826',F=>{F(3,1,2,F.h-2,'#3e3a34');F(F.w-5,1,2,F.h-2,'#3e3a34');F((F.w>>1)-1,2,3,2,'#e0c060');},T=>{T(3,0,2,K.dep,'#3e3a34');T(K.len-5,0,2,K.dep,'#3e3a34');},{side:F=>{F((F.w>>1)-2,2,4,1,'#3e3a34');}});},
footlocker(K){cabinet(K,6,'#52603a',F=>{F((F.w>>1)-1,1,3,2,'#c8b060');F(2,1,1,F.h-2,'#2e3620');F(F.w-3,1,1,F.h-2,'#2e3620');},T=>{T(2,0,1,K.dep,'#2e3620');T(K.len-3,0,1,K.dep,'#2e3620');});},
/* ---------- cozinha ---------- */
counter(K){counterBase(K,9,'#6c7279','#a8aeb6',T=>{T(K.len-9,1,6,K.dep-3,'#2a2e34');T(K.len-8,2,4,K.dep-5,'#454c56');T(3,2,5,3,'#d8c8a0');});},
ksink(K){
  const m=K.len>>1;
  counterBase(K,9,'#6c7279','#a8aeb6',T=>{T(m-6,2,12,K.dep-3,'#5a6a78');T(m-5,3,10,K.dep-5,'#9ec4dc');T(m-4,3,4,1,'#d8f0fa');});
  K.box(m-1,0,2,2,9,13,'#c8ced4');K.box(m-1,2,2,2,12,13,'#c8ced4');
},
fridge(K){cabinet(K,16,'#d8dee4',F=>{const m=Math.round(F.h*.38);F(0,m,F.w,1,'#8a949e');F(F.w-3,2,1,Math.max(2,m-3),'#4a525a');F(F.w-3,m+2,1,Math.max(2,F.h-m-5),'#4a525a');F(2,2,3,2,'#e8c040');},
  null,{front:'#c4ccd4',side:F=>{F(0,Math.round(F.h*.38),F.w,1,'#8a949e');F(1,2,1,F.h-4,'#aab4bc');},back:F=>{for(let y=2;y<F.h-2;y+=2)F(2,y,F.w-4,1,'#5a646c');}});},
stove(K){
  const L=K.len,D=K.dep;
  cabinet(K,8,'#454a52',F=>{F(1,1,F.w-2,1,'#2a2e34');for(let x=2;x<F.w-1;x+=3)F(x,1,1,1,'#e8e4d8');F(2,3,F.w-4,F.h-5,'#14161a');F(3,4,F.w-6,1,'#c86a28');F(2,2,F.w-4,1,'#8a929c');},
    T=>{for(const a of [1,L-5])for(const b of [1,D-5]){T(a,b,4,4,'#1a1c20');T(a+1,b+1,2,2,'#6a707a');}},{top:'#5a606a'});
  K.cyl(3,3,2,8,11,'#8a929c',{top:'#3a4048'});
},
washer(K){
  cabinet(K,10,'#e0e6ea',F=>{F(1,1,F.w-2,1,'#9aa4ac');F(2,1,2,1,'#4a90d0');const cx=(F.w>>1),y=3,r=Math.max(2,Math.min(3,(F.h-4)>>1));F(cx-r,y,r*2,r*2,'#6a7a88');F(cx-r+1,y+1,r*2-2,r*2-2,'#9ccbe4');F(cx-r+1,y+1,2,1,'#e8f8ff');},
    T=>{T(2,1,K.len-4,2,'#b8c2ca');},{front:'#c8d0d8'});
},
/* ---------- banheiro ---------- */
toilet(K){
  const L=K.len,D=K.dep,u=L/2;
  K.box(0,0,L,3,0,K.s==='b'?7:10,'#e8eef2',{top:'#ffffff',front:'#c8d2d8',face:F=>{if(F.kind==='front')F(F.w-3,2,2,1,'#8a949e');}});
  K.box(u-2,3,4,Math.max(2,D-6),0,3,'#d0d8de');
  K.box(1,3,L-2,D-3,3,5,'#e8eef2',{top:'#f4f8fa',front:'#c0cad2',t:T=>{T(2,4,L-4,D-6,'#b8c4cc');T(3,5,L-6,Math.max(1,D-8),'#7ab0d0');}});
},
sink(K){
  const L=K.len,D=K.dep,u=L>>1;
  K.box(u-2,1,4,Math.min(4,D-2),0,7,'#d0d8de');
  K.box(0,0,L,D,7,9,'#e8eef2',{top:'#f4f8fa',front:'#c8d2d8',t:T=>{T(2,3,L-4,D-4,'#9ec4dc');T(3,3,3,1,'#e0f4fc');}});
  K.box(u-1,0,2,3,9,12,'#aab4bc');
},
tub(K){
  const L=K.len,D=K.dep;
  K.box(0,0,L,D,0,7,'#e4eaee',{top:'#f6f9fb',front:'#c4ced6',t:T=>{T(3,3,L-6,D-6,'#6aa0c0');T(3,4,L-6,D-7,'#8ec0de');T(5,5,L-12,1,'#d0ecf8');},face:F=>{F(2,2,F.w-4,1,'rgba(255,255,255,.5)');}});
  K.box(1,(D>>1)-1,2,2,7,10,'#aab4bc');
},
shower(K){
  const L=K.len,D=K.dep;
  K.box(0,0,L,2,0,K.s==='b'?7:18,'#cfdce2',{top:'#e4eef2',front:'#b4c4cc',face:F=>{for(let x=4;x<F.w-1;x+=4)F(x,0,1,F.h,'#98acb6');for(let y=4;y<F.h-1;y+=4)F(0,y,F.w,1,'#98acb6');}});
  K.box(0,2,L,D-2,0,2,'#b8c6ce',{top:'#d4e0e6',t:T=>{T((L>>1)-1,(D>>1),3,3,'#4a545a');}});
  if(K.s!=='b')K.box((L>>1)-2,2,4,2,14,16,'#6a747c');
},
/* ---------- deposito ---------- */
crate(K){crateBox(K,0,0,K.len,K.dep,0,9);},
barrel(K){
  const u=K.len/2,v=K.dep/2,r=Math.min(K.len,K.dep)/2;
  K.cyl(u,v,r,0,11,'#8a5a32',{top:'#a8764a',bands:[[.15,'#34302a'],[.78,'#34302a']],t:p=>{p(-2,-1,4,2,'#7a4e2c');p(-1,0,1,1,'#2a1c10');}});
},
shelf(K){shelfUnit(K,13,'#6e4e30',GOODS);},
aisle(K){shelfUnit(K,13,'#6e4e30',GOODS,{both:true});},
pallet(K){
  const L=K.len,D=K.dep;
  K.box(0,0,L,D,0,3,'#8a6a3a',{top:'#9a7a46',t:T=>{for(let i=4;i<L-1;i+=5)T(i,0,1,D,'#5e4626');},face:F=>{for(let x=2;x+4<F.w;x+=7)F(x,1,4,1,'#2a1c10');}});
  const w=Math.max(8,L-10),h=Math.max(8,D-10);
  K.box(3,3,w,h,3,10,'#c09456',{top:'#d4aa6c',t:T=>{T(3+(w>>1)-1,3,2,h,'#e8d8a8');},face:F=>{F((F.w>>1)-1,0,2,F.h,'#d8c898');F(1,2,3,2,'#6a4a2a');}});
},
/* ---------- escritorio e oficina ---------- */
bench(K){   // banco de espera: assento de madeira sobre os pes
  const L=K.len,D=K.dep;
  legs(K,1,1,L-2,D-2,4,'#3e2e1e',2);
  K.box(0,0,L,D,4,6,'#7a6448',{top:'#96805e',t:T=>{T(1,D>>1,L-2,1,'#5e4a32');}});
},
desk(K){
  const L=K.len,D=K.dep;
  K.box(1,1,3,D-2,0,6,'#5a4228');K.box(L-8,1,7,D-2,0,6,'#6a4e30',{face:F=>{if(F.kind==='front')drawers(1,2,'#d8b860')(F);}});
  K.box(0,0,L,D,6,8,'#6a4e30',{top:'#8a6a46',t:T=>{T(L-9,D-5,5,3,'#e8e4d8');T(4,D-4,7,2,'#c8ccd0');}});
  screen(K,3,2,9,8,14);
},
meet(K){slabTable(K,8,'#6a4630','#3e281a',T=>{T(3,3,K.len-6,1,'#8a6248');for(let i=6;i<K.len-6;i+=10)T(i,(K.dep>>1)-1,5,4,'#e8e4d8');});},
/* computador de mesa (js/72): mesa com torre bege, monitor de tela verde, teclado e mouse. Mesmo tamanho da mesa que ele substitui */
pcdesk(K){
  const L=K.len,D=K.dep;
  K.box(1,1,3,D-2,0,6,'#5a4228');K.box(L-8,1,7,D-2,0,6,'#6a4e30',{face:F=>{if(F.kind==='front')drawers(1,2,'#d8b860')(F);}});
  K.box(0,0,L,D,6,8,'#6a4e30',{top:'#8a6a46',t:T=>{T(4,D-4,8,2,'#c8ccd0');T(4,D-4,8,1,'#e8ecf0');T(14,D-4,2,2,'#d8d4c8');}});   // teclado e mouse
  K.box(L-7,1,5,Math.max(3,D-4),8,17,'#cfc9b8',{top:'#e8e2d0',front:'#b8b2a0',face:F=>{if(F.kind==='front'){F(1,1,F.w-2,1,'#7a766a');F(F.w>>1,F.h-3,1,1,'#3ac060');}}});   // torre
  K.box(6,1,3,2,8,10,'#4a4e54');
  screen(K,2,0,11,9,18,'#1c2026','#1f7a52');
},
arcade(K){   // fliperama: gabinete azul-escuro com letreiro, tela, painel de botoes e moedeiro
  const L=K.len,D=K.dep;
  K.box(0,0,L,D,0,21,'#2a2f6a',{top:'#4a52a8',front:'#222658',face:F=>{
    if(F.kind==='front'){
      F(1,1,F.w-2,3,'#e8c040');F(2,2,F.w-4,1,'#fff0a0');                                   // letreiro
      F(2,5,F.w-4,8,'#0c1018');F(3,6,F.w-6,6,'#2a6ab0');F(4,7,2,1,'#a8d8ff');F(F.w-6,9,2,2,'#e84a6a');F((F.w>>1)-1,10,3,1,'#60e890');   // tela com figuras
      F(1,14,F.w-2,2,'#8a2a6a');F(3,14,1,1,'#fff');F(6,14,1,1,'#f0d040');F(F.w-5,14,1,1,'#60d0f0');F(F.w-3,14,1,1,'#f06a6a');         // painel de botoes
      F(F.w-5,17,3,2,'#c8a040');F(2,17,F.w-9,3,'#181c44');                                 // moedeiro e porta
    }else if(F.kind==='side'){F(2,2,F.w-4,3,'#e8c040');F(2,6,F.w-4,Math.max(1,F.h-8),'#c83a8a');F(3,8,F.w-6,2,'#f080c0');}
    else F(2,2,F.w-4,F.h-4,'rgba(0,0,0,.25)');
  }});
},
locker(K){
  const n=Math.max(2,Math.round(K.f.w/6));
  cabinet(K,16,'#5a7690',F=>{for(let i=1;i<n;i++)F(Math.round(F.w*i/n),0,1,F.h,'#2c3c50');for(let i=0;i<n;i++){const x=Math.round(F.w*(i+.5)/n);F(x-1,2,3,1,'#2c3c50');F(x-1,4,3,1,'#2c3c50');F(x+1,F.h>>1,1,2,'#c8ced4');}},
    T=>{for(let i=5;i<K.len-2;i+=5)T(i,0,1,K.dep,'#4a6078');});
},
filecab(K){cabinet(K,12,'#9aa4ac',F=>{drawers(Math.max(1,Math.round(F.w/6)),3,'#2a3036')(F);},T=>{T(3,2,4,K.dep-4,'#e8e4d0');},{side:drawers(1,3,'#2a3036')});},
workbench(K){
  const L=K.len,D=K.dep;
  legs(K,1,1,L-2,D-2,7,'#3a3026',3);K.box(2,1,L-4,D-4,2,3,'#5a4a32');
  K.box(0,0,L,D,7,9,'#76644a',{top:'#8a765a',t:T=>{T(3,3,7,2,'#b0b8c0');T(9,3,2,4,'#7a5430');T(13,D-4,5,1,'#4a525a');}});
  K.box(L-8,2,5,4,9,12,'#a04a3a');K.box(2,D-4,3,3,9,11,'#6a7076');
},
rack(K){
  const L=K.len,D=K.dep;
  K.box(0,0,L,D,0,13,'#3a4048',{top:'#5a626c',
    t:T=>{for(let u=2;u+3<=L-1;u+=4)T(u,1,2,D-3,'#14161a');},
    face:F=>{
      if(F.kind==='front'){F(1,1,F.w-2,F.h-2,'#22262c');for(let x=3,k=0;x+2<F.w;x+=4,k++){F(x,2,1,F.h-5,'#9aa4ae');F(x,F.h-5,2,3,(k+K.sd)%3?'#8a5a30':'#4a5040');F(x-1,4,3,1,'#14161a');}F(1,F.h>>1,F.w-2,1,'#6a727e');}
      else{for(let x=3;x+4<F.w;x+=6)F(x,3,4,1,'#1a1c20');}
    }});
},
heater(K){
  const L=K.len,D=K.dep;
  cabinet(K,9,'#3a3d42',F=>{F(2,2,F.w-4,F.h-4,'#14161a');F(3,F.h-4,F.w-6,2,'#d86a28');F(4,F.h-4,F.w-8,1,'#ffc860');for(let x=4;x<F.w-3;x+=2)F(x,2,1,F.h-4,'#2a2c30');},
    T=>{T(2,3,4,4,'#17181a');T(3,4,2,2,'#52565c');},{top:'#4a4e54'});
  K.cyl(L-3,3,1.8,9,16,'#2a2c30',{top:'#101113'});
},
woodpile(K){
  const L=K.len,D=K.dep;
  K.box(0,0,L,D,0,8,'#6e4a28',{top:'#7a5430',
    t:T=>{for(let u=0,k=0;u+4<=L;u+=4,k++){T(u,0,1,D,'#9a7248');T(u+3,0,1,D,'#4a2e16');if((k+K.sd)%3===0)T(u+1,2,2,2,'#523418');}},
    face:F=>{F(0,0,F.w,F.h,'#4a2e16');for(let j=0,y=F.h-4;y>-3;y-=4,j++)for(let x=(j&1)?-2:0;x<F.w;x+=4){F(x,y,3,3,'#d8b078');F(x+1,y+1,1,1,'#8a5a30');F(x,y,2,1,'#ecd0a0');}}});
},
skis(K){
  const L=K.len;
  K.box(0,0,L,2,0,2,'#5a3e26');K.box(0,0,L,2,11,12,'#5a3e26');
  for(const [u,c] of [[1,'#c8382e'],[4,'#c8382e'],[Math.max(8,L-8),'#2e62a8'],[Math.max(11,L-5),'#2e62a8']])if(u+2<=L)K.box(u,2,2,1,0,16,c,{face:F=>{F(0,1,2,2,'#e8e4d8');F(0,F.h>>1,2,2,'#1c1e22');}});
},
huntrack(K){
  const L=K.len,D=K.dep;
  cabinet(K,12,'#6e4a28',F=>{F(1,1,F.w-2,F.h-2,'#4a3018');F(2,3,F.w-6,1,'#2a2c30');F(2,3,6,2,'#8a5a30');F(4,F.h-4,F.w-8,1,'#c8a060');F(4,F.h-5,1,3,'#c8a060');F(F.w-5,F.h-5,1,3,'#c8a060');F(5,F.h-3,F.w-10,1,'#e8e4d8');},
    T=>{T(2,2,L-6,1,'#2a2c30');T(2,2,5,2,'#8a5a30');T(4,D-3,L-8,1,'#c8a060');});
},
waterjars(K){
  const n=Math.max(1,Math.round(K.len/7)),step=n>1?(K.len-7)/(n-1):0;
  for(let k=0;k<n;k++){
    const r=(k+K.sd)%3?3.5:3,u=3.5+k*step,v=K.dep/2,h=(k+K.sd)%3?8:6;
    K.cyl(u,v,r,0,h,'#c0764a',{top:'#d08a5c',bands:[[.45,'#8a4a2a']]});K.cyl(u,v,r*.55,h,h+2,'#a86038',{top:'#3a2012'});
  }
},
lowtable(K){
  const x=0,y=0,w=K.f.w,h=K.f.h,hz=w>=h,g=['#a8382e','#2e5e8a','#c89030','#5a6a30'];
  const cu=(a,b,k)=>K.wbox(a,b,6,6,0,2,pick(g,k+K.sd),{t:T=>{T.R(T.x+2,T.y+2,2,1,'rgba(255,255,255,.4)');}});
  if(hz){cu(x,(h>>1)-3,0);cu(w-6,(h>>1)-3,1);cu((w>>1)-3,y,2);cu((w>>1)-3,h-6,3);}else{cu((w>>1)-3,y,0);cu((w>>1)-3,h-6,1);cu(x,(h>>1)-3,2);cu(w-6,(h>>1)-3,3);}
  K.wcyl(w/2,h/2,2,0,4,'#4e2e16');K.wcyl(w/2,h/2,6,4,5.5,'#8a5a30',{top:'#b0804a',t:p=>{p(-3,-2,3,3,'#c8ced4');p(1,0,2,2,'#e8e4d8');}});
},
fan(K){
  const u=K.len/2,v=K.dep/2;
  K.cyl(u,v,3,0,1,'#5a646c');K.cyl(u,v,.8,1,10,'#8a949c');
  K.free(K.f.w/2-4,K.f.h/2,8,1,9,17,G=>{const x=Math.round(K.f.w/2),y=G.top(K.f.h/2,13);disc(G.R,x,y,4,'#5a646c');disc(G.R,x,y,3,'#b8c4cc');G.R(x-3,y,7,1,'#6a747c');G.R(x,y-3,1,7,'#6a747c');G.R(x-1,y-1,2,2,'#2e3438');});
},
bike(K){
  const w=K.f.w,h=K.f.h;
  if(w>=h){   // de lado: duas rodas redondas e o quadro
    const my=h/2;
    K.free(0,my-1,w,2,0,11,G=>{
      const by=G.top(my,0),wheel=x=>{disc(G.R,x,by-4,4,'#141416');disc(G.R,x,by-4,2,'#8a9098');G.R(x,by-4,1,1,'#141416');};
      wheel(5);wheel(w-6);
      G.R(5,by-6,w-11,1,'#c8382e');G.R(8,by-8,w-16,1,'#c8382e');G.R(5,by-5,6,1,'#c8382e');G.R((w>>1)-1,by-8,1,4,'#c8382e');
      G.R((w>>1)-4,by-10,5,2,'#2a2c30');G.R(w-7,by-11,1,6,'#8a9098');G.R(w-9,by-11,4,1,'#2a2c30');
    });
  }else{      // de ponta: as rodas viram tiras
    K.wbox(w/2-1,1,3,6,0,7,'#141416');K.wbox(w/2,6,1,h-12,4,6,'#c8382e');K.wbox(w/2-1,h-7,3,6,0,7,'#141416');
    K.wbox(w/2-3,h-6,7,1,8,10,'#8a9098');K.wbox(w/2-1,(h>>1)-3,3,4,7,8,'#2a2c30');
  }
},
/* ---------- sala de jantar ---------- */
dinset(K){
  const w=K.f.w,h=K.f.h,hz=w>=h,snow=K.snow;
  if(hz){for(const a of [4,w-10]){chair(K,a,0,'n');chair(K,a,h-5,'s');}wlegs(K,3,5,w-6,h-10,5,'#4e301a');
    K.wbox(1,4,w-2,h-8,5,7,'#6a4428',{top:'#a4764a',t:T=>{plates(T,[[(w>>1)-8,4],[(w>>1)+4,7]],K.sd);}});}
  else{for(const b of [4,h-10]){chair(K,0,b,'w');chair(K,w-6,b,'e');}wlegs(K,5,3,w-10,h-6,5,'#4e301a');
    K.wbox(4,1,w-8,h-2,5,7,'#6a4428',{top:'#a4764a',t:T=>{plates(T,[[3,(h>>1)-9],[6,(h>>1)+3]],K.sd);}});}
  K.wbox((w>>1)-1,(h>>1)-1,3,3,7,10,snow?'#c8ced4':'#3a8a48',{top:snow?'#e4eaee':'#e8c850'});
},
/* ---------- lareira: chamine de pedra encostada na parede, boca para dentro do comodo ---------- */
fireplace(K){
  const L=K.len,D=K.dep,ST='#847e74',STD='#5a554d';
  const bricks=F=>{for(let y=3,j=0;y<F.h;y+=4,j++){F(0,y,F.w,1,'rgba(40,34,28,.45)');for(let x=(j&1)?3:7;x<F.w;x+=8)F(x,y-3,1,3,'rgba(40,34,28,.45)');}};
  const stoneT=T=>{for(let u=4;u<L;u+=5)T(u,0,1,D,'rgba(40,34,28,.35)');};
  if(K.s==='t'){
    const op={x:4,w:L-8};
    K.box(0,0,L,D-2,0,13,ST,{front:'#756f66',t:stoneT,face:F=>{
      bricks(F);
      const h=Math.max(4,F.h-3),y=F.h-h;
      F(op.x-1,y,op.w+2,h,'#3a342e');F(op.x,y+1,op.w,h-1,'#120e0b');F(op.x-1,y,2,1,'#9a948a');F(op.x+op.w-1,y,2,1,'#9a948a');
      F(op.x+2,F.h-2,op.w-4,1,'#5a3418');F(op.x+3,F.h-3,3,1,'#6a3e1c');F(op.x+op.w-6,F.h-3,3,1,'#6a3e1c');
    }});
    K.box(0,0,L,D-1,13,15,'#6a4a2c',{top:'#8a6640',front:'#5a3c22',t:T=>{T(2,1,3,3,'#c8a860');T(L-6,1,3,3,'#8aa0b0');}});      // consolo de madeira
    K.box(1,D-2,L-2,2,0,1,STD,{top:'#6a655c'});                                                                             // soleira de pedra
    K.fire=G=>{const by=G.top(D-2,0),fh=Math.max(4,Math.round(G.Z(13))-3);return{x:op.x,y:by-fh,w:op.w,h:fh};};
  }else if(K.s==='b'){   // na parede de baixo: a camera ve as costas baixas, e o fogo aceso por cima
    K.box(0,0,L,4,0,3,ST,{front:'#6a645c',t:stoneT,face:bricks});
    K.box(0,0,4,4,3,9,ST,{face:bricks});K.box(L-4,0,4,4,3,9,ST,{face:bricks});
    K.box(3,4,L-6,D-4,0,1,'#2a2420',{top:'#14100d',t:T=>{T(6,5,L-12,2,'#5a3418');T(8,6,3,1,'#8a3a1a');T(L-11,6,3,1,'#8a3a1a');}});
    K.box(0,4,3,D-4,0,3,ST);K.box(L-3,4,3,D-4,0,3,ST);
    K.fire=G=>{const y0=G.top(0,1),y1=G.top(D-4,1);return{x:4,y:y0,w:L-8,h:Math.max(4,y1-y0)};};
  }else{                 // nas paredes laterais: chamine alta na parede e o braseiro aberto para dentro
    K.box(0,0,L,4,0,14,ST,{top:'#9a948a',front:'#6a645c',face:bricks});
    K.box(3,4,L-6,D-4,0,2,'#2a2420',{top:'#14100d',t:T=>{T(5,5,L-10,D-7,'#2a1a10');for(let u=6;u<L-6;u+=4)T(u,6,3,2,'#5a3418');}});
    K.box(0,4,3,D-4,0,7,ST,{face:bricks});K.box(L-3,4,3,D-4,0,6,ST,{face:bricks});
    const x=K.s==='l'?4:0;
    K.fire=G=>{const y0=G.top(3,2),y1=G.top(L-3,6);return{x:x,y:y0,w:D-4,h:Math.max(4,y1-y0)};};
  }
},
/* ---------- celeiro e galpao ---------- */
hay(K){
  const L=K.len,D=K.dep;
  K.box(0,0,L,D,0,8,'#c8a848',{top:'#dcc064',front:'#a8883a',t:T=>{for(let i=2;i<L-2;i+=3)T(i,1,1,D-2,'#b89c48');T(3,0,1,D,'#6a4a26');T(L-4,0,1,D,'#6a4a26');},
    face:F=>{for(let x=1;x<F.w;x+=2)F(x,(x*3)%F.h,1,2,'#7a5e26');F(3,0,1,F.h,'#5a3e1e');F(F.w-4,0,1,F.h,'#5a3e1e');}});
},
haystack(K){
  const L=K.len,D=K.dep,bale=(u,v,du,dv,z)=>K.box(u,v,du,dv,z,z+6,'#c8a848',{top:'#ecd078',front:'#a8883a',t:T=>{T(u+3,v,1,dv,'#8a6a2a');T(u+du-4,v,1,dv,'#8a6a2a');},face:F=>{F(3,0,1,F.h,'#6a4a20');F(F.w-4,0,1,F.h,'#6a4a20');F(5,2,2,1,'#e0c060');}});
  const half=L>>1,hd=D>>1;
  bale(0,0,half,hd,0);bale(half,0,L-half,hd,0);bale(0,hd,half,D-hd,0);bale(half,hd,L-half,D-hd,0);
  bale(0,0,half,hd,6);bale(half,0,L-half,hd,6);bale(Math.round(L*.22),Math.round(D*.1),half,hd,12);
},
trough(K){
  const L=K.len,D=K.dep,water=K.sd%2;
  legs(K,1,1,L-2,D-2,3,'#3a2412',2);
  K.box(0,0,L,D,3,7,'#7a5630',{top:'#8a6438',t:T=>{T(2,2,L-4,D-4,water?'#3e7ea8':'#b89c48');for(let u=4;u<L-4;u+=5)T(u,2+(u&1),2,1,water?'#8ac4e0':'#e0c870');T(L>>1,1,1,D-2,'#5a3c20');},
    face:F=>{F(0,1,F.w,1,'rgba(0,0,0,.2)');}});
},
stallrail(K){
  const w=K.f.w,h=K.f.h,hz=w>=h,len=hz?w:h,step=Math.max(6,(len-3)>>1);
  for(let i=0;i<=len-3;i+=step)K.wbox(hz?i:0,hz?0:i,3,Math.min(4,hz?h:3),0,11,'#5a3c20',{top:'#c8a070'});
  K.wbox(hz?0:1,hz?1:0,hz?w:2,hz?2:h,8,10,'#8a6438');K.wbox(hz?0:1,hz?1:0,hz?w:2,hz?2:h,4,5.5,'#7a5630');
},
sacks(K){
  for(let u=0,k=0;u+7<=K.len;u+=7,k++){
    const v=(k+K.sd)&1,tag=k%2?'#8a3a2a':'#5a7a30',z=7+((k+K.sd)%3);
    K.box(u,v,7,K.dep-v-1,0,z,'#b89860',{top:'#d4b47c',front:'#a8875a',t:T=>{T(u+2,v+3,3,2,'#8a6c40');},face:F=>{F((F.w>>1)-1,2,3,2,tag);F(0,0,1,2,'#6a5030');F(F.w-1,0,1,2,'#6a5030');}});
    K.box(u+2,v+2,3,2,z,z+2,'#c8a870');
  }
},
toolwall(K){
  const L=K.len,D=K.dep,front=K.s==='t';
  K.box(0,0,L,2,0,front?14:K.s==='b'?5:11,'#6a4a28',{top:'#8a6438',front:'#5a3e22',face:F=>{
    if(F.kind!=='front')return;
    const h=F.h;F(2,1,1,h-3,'#c89c64');F(0,h-4,5,1,'#c8d0d8');for(const x of [0,2,4])F(x,h-3,1,2,'#c8d0d8');                    // forcado
    F(9,1,1,h-5,'#c89c64');F(7,h-5,5,4,'#9aa4ae');F(7,h-5,5,1,'#e0e8ee');                                                       // pa
    F(16,1,1,h-2,'#c89c64');F(14,h-3,5,2,'#7a848c');                                                                            // enxada
    if(F.w>=26){F(22,2,5,5,'#c8a050');F(23,3,3,3,'#4a321a');}                                                                   // corda
  }});
  if(front)return;
  for(const [u,head] of [[3,'#c8d0d8'],[11,'#9aa4ae'],[19,'#7a848c']])if(u+3<=L){
    K.box(u,2,1,D-4,0,2,'#c89c64',{flat:true});K.box(u-2,D-2,5,2,0,2,head);
  }
},
saddle(K){
  const L=K.len,D=K.dep;
  legs(K,2,1,L-4,D-2,5,'#5a3e26',2);K.box(1,(D>>1)-1,L-2,3,4,6,'#7a5630');
  K.box(2,1,L-4,D-2,6,9,'#8a4a22',{top:'#a45c2c',t:T=>{T(4,3,3,D-6,'#c07a3c');}});
  K.box(2,2,2,D-4,9,11,'#5a2e16');K.box(L-5,2,3,D-4,9,12,'#6a3618');
  K.box(L>>1,D-1,2,1,2,6,'#c8ced4');
},
milkcans(K){
  const hz=K.f.w>=K.f.h;
  for(let i=0;i+6<=K.len;i+=6){const x=hz?i+3:K.f.w/2,y=hz?K.f.h/2:i+3;K.wcyl(x,y,3,0,8,'#b4c0c8',{top:'#d0dae2',bands:[[.2,'#6a747c'],[.7,'#6a747c']]});K.wcyl(x,y,1.6,8,11,'#9aa6ae',{top:'#4a545c'});}
},
wheelbarrow(K){
  const L=K.len,D=K.dep;
  K.box(L-5,(D>>1)-1,5,3,0,5,'#141416',{top:'#3a3a40',face:F=>{F((F.w>>1)-1,(F.h>>1),2,1,'#8a9098');}});
  K.box(4,1,2,2,0,4,'#2a1a10');K.box(4,D-3,2,2,0,4,'#2a1a10');
  K.box(0,1,6,1,5,6,'#a07848');K.box(0,D-2,6,1,5,6,'#a07848');
  K.box(5,1,L-8,D-2,4,9,'#b8503a',{top:'#c8604a',t:T=>{T(7,3,L-12,D-6,'#7a2e22');T(8,4,L-15,D-8,'#c8a850');T(10,4,3,1,'#ecd078');}});
},
tractor(K){
  const L=K.len,D=K.dep,c=K.sd%2?'#3e8a3e':'#b8402e';
  const wheel=(u,v,du,dv,z)=>K.box(u,v,du,dv,0,z,'#17171a',{top:'#2c2c30',front:'#101012',t:T=>{for(let i=u+2;i<u+du;i+=3)T(i,v,1,dv,'#454549');},face:F=>{if(F.w>8){F((F.w>>1)-2,(F.h>>1)-2,5,5,'#d8b030');F((F.w>>1),(F.h>>1),1,1,'#6a5010');}}});
  wheel(1,0,13,5,11);wheel(1,D-5,13,5,11);wheel(L-11,2,9,4,7);wheel(L-11,D-6,9,4,7);
  K.box(3,5,15,D-10,4,10,c,{face:F=>{F(1,1,F.w-2,1,'rgba(255,255,255,.3)');}});
  K.box(18,7,L-21,D-14,4,11,c,{t:T=>{for(let u=24;u<L-6;u+=3)T(u,9,1,D-18,'rgba(0,0,0,.35)');},face:F=>{F(2,2,F.w-4,1,'rgba(0,0,0,.35)');F(F.w-3,1,2,2,'#f8f0c0');}});
  K.box(6,8,5,D-16,10,13,'#5a4a38');K.box(4,8,2,D-16,10,17,'#2a2c30');
  K.box(22,9,2,2,11,18,'#3a3c40');K.box(16,(D>>1)-3,2,6,12,15,'#2a2c30');
},
prack(K){
  const L=K.len,D=K.dep,O='#e87a20',box=['#c89c5c','#b48448','#d8b478','#8a9a6a'];
  for(let u=0;u<L;u+=13){const a=Math.min(u,L-2);K.box(a,0,2,2,0,18,O);K.box(a,D-2,2,2,0,18,O);}
  for(const z of [1,9])for(let u=1,k=0;u+11<=L;u+=13,k++){
    const c=pick(box,k+K.sd+(z>1?2:0));
    K.box(u+1,2,11,D-4,z,z+7,c,{t:T=>{T(u+5,2,2,D-4,'#e0d0a0');},face:F=>{F((F.w>>1)-1,0,2,F.h,'#d8c890');F(1,2,3,2,'#6a4a2a');}});
  }
  for(const z of [0,8]){K.box(0,D-1,L,1,z,z+1,'#c8641a');K.box(0,0,L,1,z,z+1,'#c8641a');}
},
forklift(K){
  const L=K.len,D=K.dep;
  for(const u of [2,L-18]){K.box(u,0,6,4,0,6,'#101012',{top:'#2a2a2e',face:F=>{F(2,2,2,2,'#8a9098');}});K.box(u,D-4,6,4,0,6,'#101012',{top:'#2a2a2e',face:F=>{F(2,2,2,2,'#8a9098');}});}
  K.box(1,3,L-12,D-6,3,9,'#e0ac20',{top:'#f0c240',front:'#a87c10',face:F=>{for(let x=2;x<F.w-3;x+=6)F(x,F.h-3,3,2,'#2a2a2e');}});
  K.box(2,4,3,D-8,9,13,'#c89818');K.box(8,5,7,D-10,9,11,'#2a2c30');
  for(const u of [6,L-14]){K.box(u,3,1,1,9,19,'#3a3e44');K.box(u,D-4,1,1,9,19,'#3a3e44');}
  K.box(6,3,L-19,D-6,19,20,'#e0ac20');
  K.box(L-11,2,2,2,0,18,'#4a5058');K.box(L-11,D-4,2,2,0,18,'#4a5058');
  K.box(L-9,3,9,2,1,2,'#8a949e');K.box(L-9,D-5,9,2,1,2,'#8a949e');
},
boxstack(K){
  const g=['#b48c50','#c8a066','#9a7440'],L=K.len,D=K.dep;
  const bx=(u,v,du,dv,z,c)=>K.box(u,v,du,dv,z,z+8,c,{top:lt(c,.18),t:T=>{T(u+(du>>1)-1,v,3,dv,'#d8c090');},face:F=>{F((F.w>>1)-1,0,3,3,'#d8c090');F(1,F.h-4,4,2,'#5a4020');}});
  let n=0;
  for(let v=0;v+8<=D;v+=9)for(let u=0;u+9<=L;u+=10,n++){bx(u,v,Math.min(10,L-u),Math.min(9,D-v),0,pick(g,n+K.sd));if((n+K.sd)%2===0||(u===0&&v===0))bx(u,v,Math.min(10,L-u),Math.min(9,D-v),8,pick(g,n+K.sd+1));}
},
drums(K){
  const hz=K.f.w>=K.f.h,g=['#2e5a8a','#a8442e','#4a7a3a'];
  for(let i=0,k=0;i+10<=K.len;i+=11,k++){const x=hz?i+5.5:K.f.w/2,y=hz?K.f.h/2:i+5.5,c=pick(g,k+K.sd);K.wcyl(x,y,5,0,13,c,{top:lt(c,.2),bands:[[.28,'#1c1e22'],[.68,'#1c1e22']],t:p=>{p(1,0,2,2,'#c8ced4');p(-3,-1,1,1,'#17191c');}});}
},
loadcart(K){
  const L=K.len,D=K.dep;
  for(const u of [1,L-9]){K.box(u,0,3,2,0,3,'#101012');K.box(u,D-2,3,2,0,3,'#101012');}
  K.box(0,1,L-4,D-2,2,4,'#6a747c');
  K.box(2,2,8,D-4,4,10,'#c89c5c',{t:T=>{T(5,2,2,D-4,'#e0d0a0');}});K.box(10,3,4,D-6,4,8,'#b48448');
  for(const v of [2,D-3])K.box(L-2,v,2,1,2,13,'#c8a020');K.box(L-2,2,1,D-4,12,13,'#e0b830');
},
/* ---------- base militar ---------- */
bunk(K){
  const L=K.len,D=K.dep;
  for(const u of [0,L-2])for(const v of [0,D-2])K.box(u,v,2,2,0,15,'#8a929a');
  K.box(1,1,L-2,D-2,2,5,'#52603a',{top:'#66744a',t:T=>{T(2,2,L-4,5,'#d8d4c0');}});
  K.box(1,1,L-2,D-2,10,13,'#52603a',{top:'#66744a',front:'#3a4428',t:T=>{T(2,2,L-4,5,'#d8d4c0');T(2,2,L-4,1,'#f4f0e0');T(1,9,L-2,2,'#8a9a64');T(1,D-6,L-2,1,'#3a4428');}});
  K.box(L-4,D-1,3,1,0,10,'#c0c8cc',{flat:true,front:'#2a3018',face:F=>{for(let y=0;y<F.h;y+=3)F(0,y,F.w,1,'#c0c8cc');F(0,0,1,F.h,'#c0c8cc');}});
},
maptable(K){
  const w=K.f.w,h=K.f.h;
  wlegs(K,1,1,w-2,h-2,6,'#2e2214',3);
  K.wbox(0,0,w,h,6,8,'#4a3820',{top:'#6a5230',t:T=>{
    const X=T.x,Yt=T.y,W=T.w,H=T.h;T.R(X+3,Yt+2,W-6,H-4,'#c8c09a');T.R(X+5,Yt+3,W>>2,H>>2,'#8aa060');T.R(X+(W>>1),Yt+(H>>1),W>>2,H>>2,'#8aa060');
    for(let i=4;i<W-4;i++)T.R(X+i,Yt+2+((i*7+K.sd)%4)+(H>>2),1,1,'#4a86b0');
    for(const [a,b,c] of [[.3,.3,'#d83a30'],[.65,.25,'#d83a30'],[.55,.65,'#2e62c8'],[.25,.7,'#2e62c8']])T.R(X+Math.round(W*a),Yt+Math.round(H*b),2,2,c);
  }});
},
radio(K){
  const L=K.len,D=K.dep;
  legs(K,1,1,L-2,D-2,5,'#2e3620');K.box(0,0,L,D,5,7,'#52603a');
  K.box(1,1,L-5,Math.max(3,D-5),7,13,'#3e4830',{top:'#525c3c',face:F=>{if(F.kind==='front'){F(1,1,8,F.h-2,'#0c1a14');F(2,3,6,1,'#4ae080');for(let x=11;x<F.w-1;x+=3){F(x,1,2,2,'#c8ced4');F(x,4,2,1,'#14161a');}}}});
  K.box(L-3,2,1,1,7,19,'#c8ced4');K.box(L-5,D-4,3,2,7,8,'#14161a');
},
messtable(K){
  const L=K.len,D=K.dep;
  const bench=v=>{K.box(3,v+1,2,3,0,3,'#4a321a');K.box(L-5,v+1,2,3,0,3,'#4a321a');K.box(1,v,L-2,5,3,4,'#8a6438');};
  bench(0);bench(D-5);
  legs(K,2,7,L-4,D-14,6,'#3a2814',3);
  K.box(0,6,L,D-12,6,8,'#8a6438',{top:'#a87e4c',t:T=>{for(let u=3,k=0;u+5<=L-2;u+=8,k++){const v=8+(k&1)*2;T(u,v,5,4,'#a8b0b8');T(u+1,v+1,3,2,(k+K.sd)%3?'#8a6a30':'#c8ced4');}}});
},
sandbags(K){
  const L=K.len,D=K.dep;
  const bag=(u,v,z)=>K.box(u,v,7,5,z,z+3,'#a89a62',{top:'#c0b278',front:'#8a7c4c',face:F=>{F(3,0,1,F.h,'#6a5e36');}});
  for(let u=0;u+7<=L;u+=7){bag(u,0,0);bag(u,D-5,0);}
  for(let u=3;u+7<=L;u+=7){bag(u,1,3);bag(u,D-6,3);}
  for(let u=0;u+7<=L;u+=7)bag(u,2,6);
},
generator(K){
  cabinet(K,9,'#6a762e',F=>{for(let x=2;x<9;x+=2)F(x,2,1,F.h-4,'#2a2e18');F(10,2,6,4,'#2a2c30');F(11,3,1,1,'#4ae080');F(13,3,1,1,'#e8c040');F(F.w-4,2,3,3,'#c83a2a');},
    T=>{for(let u=3;u<10;u+=2)T(u,2,1,K.dep-4,'#2a2e18');T(12,3,6,4,'#2a2c30');},{side:F=>{for(let x=2;x<F.w-2;x+=2)F(x,2,1,F.h-4,'#2a2e18');}});
  K.cyl(K.len-4,3,1.5,9,13,'#4a4e54',{top:'#14161a'});
},
ammobox(K){
  const L=K.len,D=K.dep;
  cabinet(K,6,'#5c6a32',F=>{F(2,1,6,1,'#e8d850');F(2,3,4,1,'#e8d850');F(F.w-4,2,2,2,'#2e3618');},T=>{T(L>>1,1,1,D-2,'#2e3618');for(let u=(L>>1)+2;u<L-2;u+=2){T(u,3,1,4,'#d0a040');T(u,3,1,1,'#f0e0a0');}T(2,3,6,1,'#e8d850');});
},
/* ---------- lojas e servicos ---------- */
medbed(K){
  const L=K.len,D=K.dep;
  legs(K,1,1,L-2,D-2,4,'#6a747c',2);
  K.box(0,0,L,2,2,11,'#aab4bc');
  K.box(1,2,L-2,D-3,4,6,'#c8d0d6',{top:'#eef1f3',front:'#aab4bc',t:T=>{T(3,3,L-6,5,'#ffffff');T(3,7,L-6,1,'#c4ced4');T(1,10,L-2,D-12,'#6a9ac0');T(1,10,L-2,2,'#a8cce4');T(1,D-6,L-2,1,'#4a7aa0');}});
  K.box(0,9,1,D-13,6,8,'#c8d0d6');K.box(L-1,9,1,D-13,6,8,'#c8d0d6');K.box(0,D-1,L,1,2,8,'#aab4bc');
},
medcab(K){cabinet(K,13,'#e4e8ec',F=>{const cx=F.w>>1,cy=F.h>>1;F(cx,1,1,F.h-2,'rgba(0,0,0,.2)');F(cx-1,cy-3,3,7,'#d83a3a');F(cx-3,cy-1,7,3,'#d83a3a');},T=>{const cx=K.len>>1,cy=K.dep>>1;T(cx-1,cy-2,2,5,'#d83a3a');T(cx-2,cy-1,5,2,'#d83a3a');},{front:'#c8d0d6'});},
pcounter(K){
  const L=K.len;
  counterBase(K,9,'#8a342a','#c85a48',T=>{T(1,K.dep-3,L-2,2,'#e8dcc0');},F=>{F(0,2,F.w,2,'#e8dcc0');for(let x=4;x<F.w;x+=9)F(x,4,3,F.h-5,'#6a2a22');});
  K.box(3,2,8,6,9,13,'#2a2e34',{t:T=>{T(4,3,6,2,'#7ac0a0');}});
  K.box(L-13,2,10,7,9,11,'#d8b078',{t:T=>{T(L-10,4,4,3,'#a83a2a');}});
},
oven(K){   // forno de lenha: base de tijolo e cupula; a boca fica virada para dentro da cozinha
  const w=K.f.w,h=K.f.h,r=Math.min(w,h)/2-2;
  K.wbox(0,0,w,h,0,7,'#8a4a34',{top:'#a85c40',front:'#7a3e2c',face:F=>{
    for(let y=2,j=0;y<F.h;y+=3,j++){F(0,y,F.w,1,'rgba(40,16,10,.4)');for(let x=(j&1)?2:6;x<F.w;x+=8)F(x,y-2,1,2,'rgba(40,16,10,.4)');}
    if(F.kind==='front'){F((F.w>>1)-6,0,12,F.h,'#1c1210');F((F.w>>1)-4,F.h-4,8,3,'#c8501c');F((F.w>>1)-2,F.h-3,4,2,'#ffb030');}
  }});
  K.wcyl(w/2,h/2,r,7,10,'#b46a4a',{top:'#c4724e'});K.wcyl(w/2,h/2,r*.75,10,13,'#c4724e',{top:'#d88a62'});K.wcyl(w/2,h/2,r*.4,13,15,'#d07e58',{top:'#e8a078'});
  K.box(2,2,4,4,7,18,'#4a3a34',{top:'#14100e'});
  if(K.s!=='t')K.box((K.len>>1)-6,K.dep-5,12,5,7,8,'#2a1a14',{top:'#1c1210',t:T=>{const m=K.len>>1;T(m-4,K.dep-4,8,3,'#c8501c');T(m-2,K.dep-3,4,2,'#ffb030');}});
},
prep(K){
  const L=K.len,D=K.dep;
  legs(K,1,1,L-2,D-2,7,'#8a929a',2);K.box(1,1,L-2,D-2,2,3,'#9aa2aa');
  K.box(0,0,L,D,7,9,'#a8b0b8',{top:'#ccd2d8',t:T=>{T(3,3,7,6,'#e8d2a0');T(4,4,5,4,'#f4e2b8');T(12,3,5,5,'#c83a2a');T(13,4,2,2,'#f06a50');T(19,3,6,3,'#7a5430');T(20,7,5,2,'#3a8a40');}});
},
pboxes(K){
  const L=K.len,D=K.dep;
  for(let i=0;i<4;i++){const o=i%2;K.box(o,o,L-1,D-1,i*3,i*3+3,'#d8b478',{top:'#e8c890',front:'#c09c62',t:T=>{T(3,3,4,4,'#b8402e');T(4,4,2,2,'#e8dcc0');},face:F=>{F(0,F.h-1,F.w,1,'#6a4a2a');F((F.w>>1)-1,0,3,1,'#b8402e');}});}
},
diner(K){
  const w=K.f.w,h=K.f.h,cx=w>>1,cy=h>>1;
  chair(K,cx-3,0,'n','#8a5a36');chair(K,cx-3,h-5,'s','#8a5a36');chair(K,0,cy-3,'w','#8a5a36');chair(K,w-6,cy-3,'e','#8a5a36');
  K.wbox(cx-2,cy-2,4,4,0,6,'#4e2e1c');
  K.wbox(4,4,w-8,h-8,6,8,'#7a2018',{top:'#c8392c',t:T=>{
    for(let j=1;j<T.h;j+=3)for(let i=1;i<T.w-1;i+=3)if((((i-1)/3+(j-1)/3)&1))T.R(T.x+i,T.y+j,3,3,'#eadfd0');
    const mx=T.x+(T.w>>1),my=T.y+(T.h>>1);
    if(K.sd%3){disc(T.R,mx,my,3,'#c88a3a');disc(T.R,mx,my,2,'#f0c04a');T.R(mx-1,my-1,1,1,'#b8301c');T.R(mx+1,my,1,1,'#b8301c');}else{T.R(mx-4,my-2,3,3,'#f4f4f0');T.R(mx+1,my,3,3,'#f4f4f0');}
  }});
},
barcounter(K){
  const L=K.len,D=K.dep;
  K.box(0,0,L,4,0,14,'#2a1a12',{top:'#4a3022',face:F=>{if(F.kind==='front')rows(F,GLASS,4,2,K.sd);}});
  for(let i=0;i+4<L;i+=4)K.box(2+i,1,2,2,14,17,pick(GLASS,(i>>2)+K.sd));
  K.box(0,6,L,D-6,0,8,'#7a4628',{front:'#5a3018',face:F=>{for(let x=8;x<F.w-2;x+=12){F(x,1,1,F.h-2,'#3a2014');F(x+4,3,3,3,'#8a5430');}}});
  K.box(0,5,L,D-5,8,10,'#8a5430',{top:'#a8663c',t:T=>{for(let i=5;i<L-6;i+=12){T(i,9,3,3,'#e8c050');T(i,9,3,1,'#fff4d0');}}});
  K.box(L-8,6,5,3,10,14,'#c8ced4');
},
bottles(K){
  const L=K.len,D=K.dep;
  shelfUnit(K,13,'#5a3a22',GLASS,{gw:2,step:3});
  for(let i=2;i+2<L;i+=5)K.box(i,Math.max(1,(D>>1)-1),2,2,13,16,pick(GLASS,(i/5|0)+K.sd));
},
stool(K){
  const u=K.len/2,v=K.dep/2;
  K.cyl(u,v,2.2,0,1,'#2a1a12');K.cyl(u,v,1,1,7,'#8a929a');K.cyl(u,v,3.5,7,9,'#a83a30',{top:'#c8564a'});
},
pool(K){
  const w=K.f.w,h=K.f.h;
  wlegs(K,2,2,w-4,h-4,5,'#3a2012',4);
  K.wbox(0,0,w,h,5,9,'#7a4a28',{top:'#8a5830',front:'#5a3018',face:F=>{F(2,1,F.w-4,1,'#a86e40');},t:T=>{
    const X=T.x,Yt=T.y,W=T.w,H=T.h;T.R(X+3,Yt+2,W-6,H-4,'#1e7a48');T.R(X+3,Yt+2,W-6,1,'#145a34');
    for(const a of [2,(W>>1)-1,W-5])for(const b of [1,H-4]){if(w<h&&a===(W>>1)-1)continue;T.R(X+a,Yt+b,3,3,'#0c0c0c');}
    if(w<h)for(const a of [2,W-5])T.R(X+a,Yt+(H>>1)-1,3,3,'#0c0c0c');
    const ball=(i,j,c)=>T.R(X+Math.round(W*i),Yt+Math.round(H*j),2,2,c);
    ball(.28,.46,'#f4f4f0');ball(.6,.42,'#d8b030');ball(.66,.52,'#c83a2a');ball(.66,.34,'#2a5ac0');ball(.72,.44,'#1a1a1a');
    if(w>=h)T.R(X+6,Yt+H-6,13,1,'#d8b078');else T.R(X+W-7,Yt+6,1,13,'#d8b078');
  }});
},
bartable(K){
  const cx=9,cy=9;
  for(const [a,b] of [[cx-3,0],[cx-3,13],[0,cy-3],[13,cy-3]]){K.wbox(a+2,b+2,1,1,0,4,'#2e1c12');K.wbox(a,b,5,5,4,5,'#6e462a');}
  K.wcyl(cx,cy,1.5,0,8,'#3a2214');
  K.wcyl(cx,cy,5.5,8,9.5,'#6a4228',{top:'#8a5a34',t:p=>{p(-3,-2,2,2,'#e8c050');p(1,0,2,2,'#e8c050');p(0,-3,1,3,'#3a8a52');}});
},
jukebox(K){
  const L=K.len,D=K.dep;
  K.box(0,0,L,D,0,14,'#9a3a7a',{top:'#b84a92',front:'#7a2a60',face:F=>{
    if(F.kind==='front'){F(1,1,F.w-2,4,'#40d0e0');F(2,2,F.w-4,1,'#d0f8ff');F(2,6,F.w-4,2,'#ffb43a');for(let x=2;x<F.w-2;x+=2)F(x,9,1,F.h-11,'#2a0c20');}
    else{F(1,1,1,F.h-2,'#40d0e0');F(F.w-2,1,1,F.h-2,'#ffb43a');}
  }});
  K.box(1,1,L-2,D-2,14,17,'#40d0e0',{top:'#8ae8f4',front:'#ffb43a'});
},
cafecounter(K){
  const L=K.len;
  counterBase(K,9,'#8a6444','#d4b888',null);
  K.box(3,1,12,7,9,15,'#8a929c',{top:'#c8ced4',front:'#5a6068',t:T=>{T(4,2,10,3,'#e0e6ea');},face:F=>{if(F.kind==='front'){F(2,1,3,2,'#1a1c20');F(7,1,3,2,'#1a1c20');F(2,3,2,2,'#f4f4f0');F(7,3,2,2,'#f4f4f0');}}});
  for(let i=0;i<3;i++)cup(K,19+i*4,3,9);
  K.box(L-6,2,4,5,9,12,'#7a4a28');
},
pastry(K){
  const L=K.len,D=K.dep,g=['#c88a3a','#7a4020','#e07a8a','#e8c060'];
  K.box(0,0,L,D,0,5,'#6a4a34');
  K.box(0,0,L,D,5,11,'#cfe4ea',{top:'#e0f0f4',front:'#a8ccd8',t:T=>{for(let i=0;i<L-5;i+=5){T(2+i,2,3,3,pick(g,i/5+K.sd|0));T(3+i,6,3,2,pick(g,(i/5+K.sd+1)|0));}T(2,1,L-8,1,'#ffffff');},
    face:F=>{for(let x=2,k=0;x+3<F.w;x+=5,k++){F(x,F.h-3,3,2,pick(g,k+K.sd));F(x+1,F.h-4,1,1,pick(g,k+K.sd));}F(1,1,F.w>>1,1,'#ffffff');}});
},
cafetable(K){
  const cx=8,cy=8;
  chair(K,cx-3,0,'n','#a87a4a');chair(K,cx-3,11,'s','#a87a4a');
  K.wcyl(cx,cy,1.3,0,7,'#6a4a30');
  K.wcyl(cx,cy,5,7,8.5,'#b89a76',{top:'#e4d4b8',t:p=>{p(-3,-1,3,3,'#f8f8f4');p(-2,0,1,1,'#6a3a1a');if(K.sd%2)p(1,-1,3,2,'#c88a3a');}});
},
pharmcounter(K){
  const L=K.len,m=L>>1;
  counterBase(K,9,'#c8d4d8','#eef3f4',T=>{T(1,K.dep-3,L-2,2,'#2f9a6a');},F=>{const c=F.w>>1;F(0,1,F.w,1,'#2f9a6a');F(c-1,2,3,F.h-2,'#2f9a6a');F(c-3,3,7,Math.max(1,F.h-5),'#2f9a6a');});
  screen(K,3,2,8,9,14,'#2a2e34','#7ac0d0');
  K.box(L-9,3,3,3,9,13,'#d84a4a');K.box(L-5,3,3,3,9,12,'#4a8ac0');
  K.box(m-2,3,5,4,9,10,'#2f9a6a');
},
medshelf(K){shelfUnit(K,13,'#c0cacf',MEDS);},
medisle(K){shelfUnit(K,13,'#c0cacf',MEDS,{both:true});},
checkout(K){
  const L=K.len,D=K.dep;
  counterBase(K,8,'#4a5a66','#8a9aa4',T=>{T(2,3,15,D-6,'#1c2024');for(let i=4;i<16;i+=3)T(i,3,1,D-6,'#343a40');T(5,5,3,3,'#d8b040');T(20,D-4,5,2,'#d84a4a');});
  K.box(19,2,7,5,8,13,'#2a2e34',{t:T=>{T(20,3,5,2,'#7ac0a0');},face:F=>{if(F.kind==='front')F(1,1,F.w-2,2,'#7ac0a0');}});
},
freezer(K){
  const L=K.len,D=K.dep,g=['#d86a5a','#e8d8a0','#7ab870','#c890b0'];
  K.box(0,0,L,D,0,9,'#e4ecf0',{top:'#f0f6f8',front:'#b8c6ce',t:T=>{T(3,3,L-6,D-6,'#8ec8e0');for(let i=0;i<L-9;i+=5)T(4+i,4+(i&1),3,3,pick(g,(i/5+K.sd)|0));T(L>>1,3,1,D-6,'#e4ecf0');T(4,3,6,1,'#d8f0fa');},
    face:F=>{F(2,2,F.w-4,1,'#4a90d0');for(let x=F.w-9;x<F.w-2;x+=2)F(x,F.h-4,1,2,'#6a7a84');}});
},
produce(K){
  const L=K.len,D=K.dep,g=[['#c8302a','#f06a50'],['#e87a20','#ffaa50'],['#4a9a38','#7ac860'],['#c89a5a','#e0bc80']];
  K.box(0,0,L,D,0,5,'#8a6434',{front:'#6a4a24',face:F=>{for(let x=6;x<F.w;x+=6)F(x,0,1,F.h,'#3e2a16');F(0,F.h>>1,F.w,1,'#3e2a16');}});
  for(let k=0;k<4;k++){
    const u=1+k*Math.floor((L-2)/4),du=Math.floor((L-2)/4)-1,q=pick(g,k+K.sd);
    K.box(u,1,du,D-2,5,7,'#6a4a24',{top:'#3e2a16',t:T=>{for(let v=2;v<D-3;v+=3){T(u+1,v,2,2,q[0]);T(u+3,v+1,2,2,q[0]);T(u+1,v,1,1,q[1]);}}});
  }
},
drinks(K){
  const L=K.len,D=K.dep,g=['#d83a3a','#3a8ad8','#e8a030','#4ab060'];
  K.box(0,0,L,D,0,16,'#7a8e9a',{top:'#9ab0bc',front:'#4a5a66',t:T=>{T(2,2,L-4,D-4,'#bcd8e4');},face:F=>{
    if(F.kind==='front'){F(1,1,F.w-2,F.h-2,'#bcd8e4');for(let y=2;y+4<F.h;y+=5){for(let x=2,k=0;x+2<F.w-1;x+=3,k++){F(x,y,2,3,pick(g,k+y+K.sd));F(x,y,1,1,'#ffffff');}F(1,y+3,F.w-2,1,'#4a5a66');}for(let x=10;x<F.w-2;x+=10)F(x,1,1,F.h-2,'#2e3a44');F(2,1,1,F.h-3,'#e8f6fc');}
    else if(F.kind==='back'){for(let y=3;y<F.h-2;y+=3)F(3,y,F.w-6,1,'#2e3a44');}
  }});
},
clothrack(K){
  const L=K.len,D=K.dep,g=['#c04a4a','#3a6ab0','#d8b040','#4a8a5a','#7a4a8a','#d8d4cc','#2e3440'],m=(D>>1)-1;
  for(const u of [0,L-1]){K.box(u,m,1,2,0,13,'#8a9098');K.box(u,1,1,D-2,0,1,'#5a6068');}
  for(let i=2,k=0;i<L-3;i+=3,k++){const c=pick(g,k+K.sd);K.box(i,1+(k+K.sd)%2,2,D-3,2+((k*3+K.sd)%3),12,c,{front:sh(c,.85)});}
  K.box(0,m,L,2,13,14,'#c8ced4');
},
display(K){
  const g=['#3a6ab0','#c04a4a','#4a8a5a','#e0d8c8','#2e3440','#d8a040'],L=K.len,D=K.dep;
  slabTable(K,7,'#c8a474','#8a6a44',T=>{let k=K.sd;for(let v=2;v+4<D;v+=6)for(let u=2;u+5<L;u+=7,k++){T(u,v,5,4,pick(g,k));T(u+1,v,3,1,'rgba(255,255,255,.4)');}});
},
mannequin(K){
  const u=K.len/2,v=K.dep/2,col=pick(['#c04a4a','#3a6ab0','#4a8a5a','#d8b040'],K.sd);
  K.cyl(u,v,3.5,0,1,'#4a3a2a');K.cyl(u,v,.8,1,6,'#6a5a48');
  K.cyl(u,v,2.8,6,9,'#3a4458');K.cyl(u,v,3.6,9,14,col);K.cyl(u,v,2,15,19,'#e0c8a8',{top:'#f0dcc0'});K.cyl(u,v,.9,14,15,'#c8b090');
},
oilrack(K){shelfUnit(K,13,'#565c64',['#c83a2a','#d8b030','#2a5ac0','#2c2e34'],{gw:3,step:4});},
coffee(K){
  const L=K.len,D=K.dep;
  cabinet(K,8,'#6a4a34',doors(2));
  K.box(1,1,L-2,D-2,8,15,'#9a3a2a',{t:T=>{T(2,2,3,3,'#c8ced4');T(L-5,2,3,3,'#c8ced4');},face:F=>{if(F.kind==='front'){F(1,1,F.w-2,1,'#e8e4d8');F(2,3,2,1,'#1a1c20');F(2,F.h-3,3,2,'#f4f4f0');}}});
},
tires(K){
  const x=K.f.w/2,y=K.f.h/2;
  for(let i=0;i<3;i++)K.wcyl(x+(i===1?.6:0),y,6.5,i*4,i*4+4,'#232327',{top:'#34343a',front:'#1c1c20',bands:[[.45,'#3e3e44']],t:i===2?p=>{p(-3,-2,6,4,'#8a9098');p(-2,-1,4,2,'#141416');}:null});
},
carlift(K){   // carro erguido no elevador, de capo aberto
  const L=K.len,D=K.dep,col=pick(['#a8382e','#2e5e9a','#c8a030','#5a6a5a'],K.sd);
  for(const v of [0,D-5]){K.box(2,v,L-4,5,0,2,'#c8a020',{top:'#e0b830'});for(const u of [7,L-15])K.box(u,v+1,8,3,2,8,'#101012',{top:'#26262a',face:F=>{F(2,1,4,Math.max(1,F.h-3),'#8a9098');F(3,2,2,1,'#2c2c30');}});}
  K.box(3,5,L-6,D-10,5,11,col,{front:sh(col,.72),face:F=>{F(1,1,F.w-2,1,'rgba(255,255,255,.35)');F(F.w-3,2,2,2,'#e04030');F(1,2,2,2,'#f8f0c0');},t:T=>{T(5,8,10,D-16,'#2a2e34');T(6,9,8,3,'#5a3a2a');T(8,12,5,4,'#8a9098');T(L-12,8,1,D-16,'rgba(0,0,0,.25)');}});
  K.box(18,7,18,D-14,11,17,col,{top:lt(col,.2),front:'#5a8aa8',t:T=>{T(19,8,4,D-16,'#8ec0d8');},face:F=>{F(0,0,F.w,1,col);F(F.w>>1,0,1,F.h,col);F(2,1,3,1,'#d0ecf8');}});
},
toolchest(K){
  const L=K.len;
  cabinet(K,11,'#b03428',F=>{for(let y=3;y<F.h-1;y+=3){F(1,y,F.w-2,1,'#6a1c16');for(let x=3;x<F.w-3;x+=6)F(x,y-1,3,1,'#e8e4d8');}},
    T=>{T(2,2,9,2,'#c8ced4');T(10,1,2,4,'#8a9098');T(14,3,7,2,'#8a5a30');T(19,2,3,4,'#8a9098');},{side:F=>{F(2,3,F.w-4,1,'#6a1c16');F(2,6,F.w-4,1,'#6a1c16');}});
},
engine(K){
  const w=K.f.w,h=K.f.h;
  wlegs(K,2,2,w-4,h-4,3,'#a87c10',2);
  K.wbox(1,2,w-2,h-4,3,9,'#6a727a',{top:'#7a828a',t:T=>{for(let j=2;j<T.h-1;j+=3)T.R(T.x+2,T.y+j,T.w-4,1,'#3a3e44');},face:F=>{for(let x=3;x<F.w-2;x+=4)F(x,1,2,F.h-2,'#3a3e44');}});
  K.wcyl(5,5,2,9,12,'#4a4e54',{top:'#14161a'});K.wcyl(w-5,h-5,2.5,9,11,'#2a2c30');K.wbox((w>>1)-2,(h>>1)-2,5,4,9,12,'#c87a30');
},
hdesk(K){
  const L=K.len;
  counterBase(K,9,'#6a3e20','#8a5630',T=>{T(1,K.dep-3,L-2,2,'#c09a50');T(15,3,7,5,'#f0e8d4');T(16,4,4,1,'#6a5a40');for(let u=30;u<L-2;u+=2)T(u,2,1,3,'#e8c050');},
    F=>{F(0,1,F.w,1,'#c09a50');for(let x=4;x+7<F.w;x+=10){F(x,3,7,F.h-5,'#8a5430');F(x,3,7,1,'#a8703c');}});
  screen(K,3,2,8,9,14,'#2a2e34','#7ac0d0');
  K.cyl(26,4,1.8,9,11,'#c8a038',{top:'#fff4c0'});
},
luggage(K){
  const L=K.len,D=K.dep;
  for(const u of [1,L-4]){K.box(u,0,3,2,0,2,'#141416');K.box(u,D-2,3,2,0,2,'#141416');}
  K.box(0,0,L,D,2,4,'#b89030',{top:'#7a2a30'});
  for(const u of [0,L-1]){K.box(u,0,1,1,4,17,'#e8c860');K.box(u,D-1,1,1,4,17,'#e8c860');}
  K.box(2,2,8,D-4,4,9,'#6a4a2a',{t:T=>{T(3,3,6,1,'#9a7448');T(5,2,2,D-4,'#4a321a');},face:F=>{F((F.w>>1)-1,0,2,F.h,'#4a321a');}});
  K.box(10,3,6,D-6,4,11,'#2e4a6a',{top:'#3e5e82'});K.box(3,3,6,D-6,9,12,'#4a5a3a');
  K.box(0,0,L,1,16,17,'#e8c860');K.box(0,D-1,L,1,16,17,'#e8c860');
},
suitcase(K){
  const c=pick(['#8a3a2a','#2e4a6a','#4a5a3a','#6a4a2a'],K.sd),L=K.len,D=K.dep;
  K.box(0,1,L,D-2,0,8,c,{front:sh(c,.8),t:T=>{T(3,1,1,D-2,'rgba(255,255,255,.3)');T(L-4,1,1,D-2,'rgba(0,0,0,.35)');},face:F=>{F(3,0,1,F.h,'rgba(255,255,255,.3)');F(F.w-4,0,1,F.h,'rgba(0,0,0,.35)');F((F.w>>1)-1,2,3,2,'#e8d890');}});
  K.box((L>>1)-2,(D>>1)-1,5,2,8,10,'#1c140e');
},
vending(K){
  const g=['#d83a3a','#e8a030','#4ab060','#f4f4f0'];
  K.box(0,0,K.len,K.dep,0,17,'#2e5aa0',{top:'#4a78c0',front:'#1c3a6a',t:T=>{T(2,2,K.len-4,K.dep-4,'#2e5aa0');},face:F=>{
    if(F.kind==='front'){F(1,1,F.w-4,F.h-6,'#bcd8e4');for(let y=2;y+3<F.h-5;y+=4)for(let x=2,k=0;x+2<F.w-3;x+=3,k++)F(x,y,2,2,pick(g,k+y+K.sd));F(F.w-2,3,1,3,'#101420');F(2,F.h-4,F.w-6,2,'#101420');}
    else{F(2,2,F.w-4,2,'#e8e4d8');F(3,6,F.w-6,1,'#e8a030');}
  }});
},
teller(K){
  const L=K.len,D=K.dep;
  K.box(0,0,L,D,0,8,'#8a6a44',{top:'#9a7a50',front:'#6a5030',face:F=>{F(0,F.h-2,F.w,1,'#c8a860');for(let x=7;x+6<F.w;x+=16)F(x,2,6,F.h-5,'#7a5c3a');}});
  K.box(0,0,L,6,8,9,'#6a5440',{t:T=>{for(let u=4;u<L-8;u+=16){T(u,1,7,4,'#2a2e34');T(u+1,2,5,1,'#7ac0a0');T(u+9,3,4,2,'#7ab878');}}});
  for(let u=0;u<L;u+=16)K.box(Math.min(u,L-1),7,1,2,8,15,'#c8a860');
  K.box(0,7,L,1,9,14,'#bfe4f0',{flat:true,top:'#e0f4fc',front:'rgba(170,220,240,.42)',face:F=>{for(let x=5;x<F.w;x+=16){F(x,1,1,2,'rgba(255,255,255,.8)');F(x+3,F.h-2,5,1,'#3a6a80');}}});
  K.box(0,7,L,1,14,15,'#c8a860');
},
atm(K){
  const L=K.len,D=K.dep;
  K.box(0,0,L,D,0,14,'#7a8692',{top:'#96a2ae',front:'#5a646e',t:T=>{T(2,2,L-4,3,'#2a6a9a');},face:F=>{
    if(F.kind==='front'){F(1,1,F.w-2,4,'#2a6a9a');F(2,2,3,1,'#8ad0f0');for(let x=2;x<F.w-4;x+=2){F(x,7,1,1,'#1c2026');F(x,9,1,1,'#1c2026');}F(F.w-3,7,2,3,'#4ab060');F(2,F.h-3,F.w-4,1,'#1c2026');}
    else if(F.kind==='side')F(2,2,F.w-4,2,'#2a6a9a');
  }});
},
rope(K){
  const horiz=K.f.w>=K.f.h,len=horiz?K.f.w:K.f.h;
  if(horiz)K.wbox(2,2,len-4,1,7,8,'#a82a30',{top:'#c83a40',front:'#6a1a1e'});else K.wbox(2,2,1,len-4,7,8,'#a82a30',{top:'#c83a40'});
  for(const u of [0,(len>>1)-2,len-5]){const x=horiz?u+2.5:2.5,y=horiz?2.5:u+2.5;K.wcyl(x,y,2.4,0,1,'#8a6a20');K.wcyl(x,y,1,1,9,'#c8a038',{top:'#f4dc80'});}
},
safe(K){
  const w=K.f.w,h=K.f.h;
  K.wbox(0,0,w,h,0,13,'#5a646e',{top:'#6e7882',front:'#3e464e',
    t:T=>{T.R(T.x+2,T.y+2,T.w-4,1,'#8a949e');for(const a of [3,T.w-5])for(const b of [3,T.h-5])T.R(T.x+a,T.y+b,2,2,'#c8ced4');},
    face:F=>{const cx=F.w>>1,cy=F.h>>1;F(2,1,F.w-4,F.h-2,'#545e68');F(cx-4,cy-4,9,9,'#2a3036');F(cx-3,cy-3,7,7,'#9aa4ae');F(cx-3,cy,7,1,'#2a3036');F(cx,cy-3,1,7,'#2a3036');F(cx-1,cy-1,3,3,'#e8c860');F(cx+7,cy-2,2,5,'#c8ced4');}});
},
lockboxes(K){
  const grid=F=>{for(let x=0;x<F.w;x+=5)F(x,0,1,F.h,'#4a525a');for(let y=0;y<F.h;y+=4){F(0,y,F.w,1,'#4a525a');for(let x=2;x<F.w;x+=5)F(x,y+2,2,1,'#e8c860');}};
  cabinet(K,15,'#8a949e',grid,T=>{for(let u=1;u<K.len-3;u+=5)T(u,0,1,K.dep,'#4a525a');},{front:'#7a848e'});
},
cashpile(K){
  const L=K.len,D=K.dep;
  K.box(0,0,L,D,0,3,'#8a6a3a',{top:'#9a7a46',face:F=>{for(let x=2;x+4<F.w;x+=7)F(x,1,4,1,'#2a1c10');}});
  let n=0;
  for(let v=1;v+4<=D;v+=5)for(let u=1;u+5<=L;u+=6,n++){
    const z=5+((n*3+K.sd)%3)*2;
    K.box(u,v,5,4,3,z,'#4e8a50',{top:'#8ac888',front:'#3e7040',t:T=>{T(u+2,v,1,4,'#d8d4b8');},face:F=>{F(2,0,1,F.h,'#d8d4b8');for(let y=1;y<F.h;y+=2)F(0,y,F.w,1,'rgba(0,0,0,.25)');}});
  }
},
reception(K){
  const L=K.len,m=L>>1;
  counterBase(K,9,'#c8d0d8','#eef2f5',T=>{T(1,K.dep-3,L-2,2,'#3a7ab8');T(L-10,3,6,4,'#f8f4e4');T(L-9,4,4,1,'#6a7a88');},F=>{const c=F.w>>1;F(0,1,F.w,1,'#3a7ab8');F(c-1,2,3,F.h-2,'#d83a3a');F(c-3,3,7,Math.max(1,F.h-5),'#d83a3a');});
  screen(K,4,2,8,9,14,'#2a2e34','#7ac0d0');
  K.box(m-1,3,3,3,9,10,'#d83a3a');
},
seats(K){
  const L=K.len,D=K.dep;
  K.box(0,3,L,D-3,3,4,'#2a4a60');
  for(let u=0;u+8<=L;u+=10){
    K.box(u+1,D-3,1,1,0,3,'#6a747c');K.box(u+7,D-3,1,1,0,3,'#6a747c');
    K.box(u,0,9,3,3,11,'#1e4a66',{top:'#3a7aa0'});K.box(u,3,9,D-3,4,6,'#2e668a',{top:'#3a7aa0',t:T=>{T(u+1,4,7,1,'#6aaad0');}});
  }
},
ivstand(K){
  const u=K.len/2,v=K.dep/2,x=K.f.w/2,y=K.f.h/2;
  K.cyl(u,v,3.5,0,1,'#8a949e');K.cyl(u,v,.7,1,16,'#c8d0d6');
  K.wbox(x-2,y-.5,5,2,11,17,'#d8f0f8',{front:'#b0dcec',face:F=>{F(0,F.h>>1,F.w,F.h>>1,'#8ac8e0');F(1,1,1,2,'#ffffff');}});
},
monitor(K){
  const L=K.len,D=K.dep;
  legs(K,1,1,L-2,D-2,7,'#8a949e',1);K.box(0,0,L,D,7,8,'#c8ced4');
  K.box(1,2,L-2,3,8,15,'#d8dee4',{face:F=>{if(F.kind==='front'){F(1,1,F.w-2,F.h-2,'#0c1a14');const m=F.h>>1;F(2,m,2,1,'#4ae080');F(4,m-2,1,3,'#4ae080');F(5,m+1,1,1,'#4ae080');F(6,m,F.w-8,1,'#4ae080');}else if(F.kind==='back')F(2,2,F.w-4,1,'#8a949e');},t:T=>{T(2,4,L-4,1,'#4ae080');}});
},
fitting(K){   // provador: tres paredes e a cortina meio aberta
  const L=K.len,D=K.dep;
  K.box(0,0,L,1,0,18,'#7a5e44',{face:F=>{F(2,2,F.w-4,F.h-6,'#bcd8e4');F(3,3,2,5,'#e8f6fc');}});
  K.box(0,1,1,D-2,0,18,'#5a4430');K.box(L-1,1,1,D-2,0,K.hz?18:5,'#5a4430');
  K.box(2,2,L-4,D-4,0,1,'#9a7a58',{t:T=>{T((L>>1)-2,4,5,5,'#7a5e44');}});
  K.box(1,D-1,Math.round(L*.55),1,1,K.hz?16:11,'#8a2a3a',{top:'#b8485a',face:F=>{for(let x=1;x<F.w;x+=3)F(x,0,1,F.h,'#b8485a');}});
  K.box(L-4,D-1,3,1,1,K.hz?16:5,'#8a2a3a',{face:F=>{F(1,0,1,F.h,'#b8485a');}});
  if(K.hz)K.box(0,D-1,L,1,16,17,'#c8ced4');
},
/* ---------- predios genericos ---------- */
mailbox(K){
  const L=K.len,D=K.dep;
  cabinet(K,13,'#b09050',F=>{for(let y=1;y+3<F.h;y+=4)for(let x=2,k=0;x+4<=F.w;x+=5,k++){F(x,y,4,3,'#7a5e2c');F(x+1,y+1,2,1,'#f0d890');if((k+y+K.sd)%3===0)F(x+1,y+2,3,1,'#f4f0e4');}},
    T=>{for(let u=2;u+4<=L;u+=5)T(u,2,4,D-3,'#8a6c34');});
},
stairs(K){   // degraus subindo ao longo da parede, com corrimao
  const L=K.len,D=K.dep,n=Math.max(3,Math.floor(L/5)),sw=L/n;
  for(let i=0;i<n;i++){
    const j=K.hz?i:n-1-i,u=Math.round(j*sw),du=Math.round((j+1)*sw)-u,g=Math.min(200,96+i*(100/n));
    K.box(u,0,du,D-2,0,2+i*(13/n),rgb([g,g-6,g-16]),{front:rgb([g*.55,g*.52,g*.46]),t:T=>{T(u,0,1,D-2,'rgba(255,255,255,.4)');}});
  }
  for(let i=1;i<n;i+=2){const u=Math.round((K.hz?i:n-1-i)*sw);K.box(u,D-2,2,2,0,6+i*(13/n),'#3a2614',{top:'#b08050'});}
  K.box(0,D-2,L,2,0,2,'#7a5230');
},
cubicle(K){
  const L=K.len,D=K.dep;
  K.box(0,0,L,2,0,13,'#8a96a4',{face:F=>{F(2,2,F.w-4,F.h-4,'#7a8694');F(4,3,3,3,'#f0ece0');}});
  K.box(0,2,2,10,0,12,'#6a7684');K.box(L-2,2,2,10,0,12,'#6a7684');
  K.box(2,2,L-4,9,5,7,'#7e6040',{top:'#a8845a',t:T=>{T(8,7,7,2,'#d0d4d8');T(17,7,2,2,'#e8e4d8');}});
  screen(K,7,3,9,7,12);
  const c=pick(['#4a5260','#6a3a3a','#33506e'],K.sd),m=(L>>1)-3;
  K.box(m+2,D-5,2,2,0,3,'#16181c');K.box(m,D-7,6,5,3,5,c);K.box(m,D-2,6,2,4,10,sh(c,.85));
},
recdesk(K){
  const L=K.len,D=K.dep,m=(L>>1)-3;
  K.box(m,0,6,2,0,11,'#3a4250');K.box(m,2,6,3,3,4,'#4a5260');
  K.box(0,5,L,D-5,0,9,'#8a6a48',{front:'#5a4230',face:F=>{F(0,1,F.w,1,'#c8a878');for(let x=6;x+5<F.w;x+=9)F(x,3,5,F.h-5,'#7a5a3c');}});
  K.box(0,5,L,D-5,9,10,'#b89870',{top:'#c8a878',t:T=>{T(L-9,8,5,3,'#f0ece0');T(L-13,9,2,2,'#e8c850');}});
  screen(K,4,7,8,10,15);
},
conftable(K){
  const L=K.len,D=K.dep;
  for(let u=4;u+6<=L-3;u+=9){K.box(u,3,6,1,0,10,'#2a2e36');K.box(u,0,6,3,3,5,'#4a5260');K.box(u,0,6,1,5,10,'#3a4250');
    K.box(u,D-5,6,4,3,5,'#4a5260');K.box(u,D-1,6,1,3,10,'#3a4250');}
  legs(K,3,6,L-6,D-12,6,'#2e1c12',3);
  K.box(1,5,L-2,D-10,6,8,'#4a3020',{top:'#6e4a30',t:T=>{T((L>>1)-4,(D>>1)-2,8,4,'#2a2c32');T((L>>1)-1,(D>>1)-1,2,2,'#4ae080');for(let u=6,k=0;u+4<L-6;u+=9,k++)T(u,k%2?7:D-11,4,4,(k+K.sd)%3?'#f0ece0':'#8a949e');}});
},
bossdesk(K){
  const L=K.len,D=K.dep,m=(L>>1)-4;
  K.box(m,0,8,2,0,13,'#5a2a24',{top:'#7a3a30'});K.box(m,2,8,3,3,4,'#5a2a24');
  K.box(1,6,L-2,10,0,7,'#4a2812',{front:'#34180a',face:F=>{F(3,2,F.w-6,F.h-4,'#4a2812');}});
  K.box(0,5,L,12,7,9,'#4a2812',{top:'#5a3018',t:T=>{T(17,8,6,5,'#f0ece0');T(18,9,4,1,'#6a7078');T(4,12,6,2,'#2e5a3a');}});
  screen(K,4,7,9,9,14);K.box(L-5,8,3,3,9,13,'#e8c850');
  for(const u of [5,L-11]){K.box(u,D-5,6,4,3,5,'#4a5260');K.box(u,D-1,6,1,3,10,'#3a4250');}
},
printer(K){
  const L=K.len,D=K.dep;
  cabinet(K,6,'#5a626c',doors(2,'#c8ced4'));
  K.box(0,0,L,D,6,11,'#c8ced4',{top:'#dce2e6',front:'#a8b0b8',t:T=>{T(2,2,L-6,5,'#2a2e36');T(3,3,L-8,1,'#8ad0f0');T(L-3,2,2,2,'#4ae080');},face:F=>{if(F.kind==='front'){F(2,1,F.w-5,1,'#2a2e36');F(3,2,F.w-7,2,'#f4f4f0');}}});
},
server(K){
  const L=K.len;
  K.box(0,0,L,K.dep,0,17,'#2c323a',{top:'#444c56',front:'#14181e',t:T=>{for(let u=2;u+3<=L-1;u+=4)T(u,2,3,K.dep-4,'#14181e');},face:F=>{
    for(let y=2;y<F.h-2;y+=3){F(1,y,F.w-2,2,'#2c323a');if(F.kind==='front'){F(2,y,1,1,(y+K.sd)%2?'#4ae080':'#e8c040');F(4,y,1,1,'#4ac0f0');F(F.w-4,y,2,1,'#6a727e');}}
  }});
},
cooler(K){
  const x=K.f.w/2,y=K.f.h/2;
  K.wbox(1,1,K.f.w-2,K.f.h-2,0,10,'#d0d8de',{top:'#e0e6ea',front:'#b0bac2',face:F=>{F(2,2,1,2,'#d83a3a');F(F.w-3,2,1,2,'#3a80d0');}});
  K.wcyl(x,y,3.2,10,17,'#6ab0d8',{top:'#a8dcf4',bands:[[.5,'#d0f0ff']]});
},
whiteboard(K){
  const L=K.len;
  K.box(2,1,1,1,0,6,'#7a848c');K.box(L-3,1,1,1,0,6,'#7a848c');
  K.box(0,0,L,2,6,15,'#c8d0d6',{top:'#e4e8ec',front:'#9aa4ac',t:T=>{T(1,0,L-2,2,'#f4f6f8');T(4,1,8,1,'#2e62c8');T(14,1,10,1,'#d83a30');},face:F=>{if(F.kind==='front'){F(1,1,F.w-2,F.h-2,'#f4f6f8');F(4,2,8,1,'#2e62c8');F(14,3,10,1,'#d83a30');F(6,5,5,1,'#2a2e34');F(15,F.h-3,6,1,'#2e8a40');}}});
},
tentshow(K){
  const c=pick([['#2e6a42','#4a9a60'],['#a85a1c','#d8823a'],['#2e4a7a','#4a6aaa']],K.sd),L=K.len,D=K.dep,m=D>>1;
  const n=5;
  for(let i=0;i<n;i++){const in_=Math.round(i*(m-2)/n);
    K.box(2,1+in_,L-4,D-2-in_*2,i*3,i*3+3,c[0],{top:i===n-1?'#e8e4d4':c[1],front:c[0],flat:i<n-1,face:i<3?F=>{F(F.w-11,0,7,F.h,'#141410');}:null});}
  for(const u of [0,L-2])for(const v of [0,D-2])K.box(u,v,2,2,0,2,'#c8ced4');
},
paint(K){
  const L=K.len,g=['#c83a2a','#2e62c8','#e8c040','#3a9a50','#e8e8e4'];
  K.box(0,0,L,K.dep,0,6,'#7a6244',{face:F=>{F(0,F.h>>1,F.w,1,'#4a3a28');}});
  for(let u=2,k=0;u+5<=L;u+=6,k++){const c=pick(g,k+K.sd);K.cyl(u+2.5,K.dep/2,2.4,6,11,'#c8ced4',{top:c,bands:[[.35,c,2]]});}
},
/* ---------- posto de vigia (js/36) ---------- */
tcot(K){
  const L=K.len,D=K.dep;
  K.box(0,0,L,2,0,8,'#6a4a2c');legs(K,0,0,L,D,3,'#4a3220',2);
  K.box(0,1,L,D-1,3,6,'#6a4a2c',{top:'#d8d2c0',t:T=>{T(2,2,L-4,5,'#f4f0e4');T(1,10,L-2,D-11,'#5a7040');T(1,10,L-2,2,'#7a9458');T(1,17,L-2,1,'#465830');}});
},
tshelf(K){shelfUnit(K,13,'#7a5634',['#b04a3a','#d8b048','#4a7a9a','#e0dccc','#5a7a40'],{gw:3,step:4});},
tstove(K){
  cabinet(K,8,'#45484e',F=>{F(2,2,F.w-4,F.h-4,'#17181a');F(3,F.h-3,F.w-6,1,'#d86a28');},T=>{T(2,2,5,5,'#17181a');T(3,3,3,3,'#4a4c52');},{top:'#585b62'});
  K.cyl(10,3,2,8,18,'#2c2e32',{top:'#101112'});
},
tdesk(K){
  const L=K.len,D=K.dep;
  legs(K,1,1,L-2,D-2,6,'#5a3e22',2);
  K.box(0,0,L,D,6,8,'#8a6238',{top:'#a87a48',t:T=>{T(L-7,2,5,D-4,'#e8e2cc');T(L-6,3,3,1,'#8a8470');}});
  K.box(2,2,8,Math.max(4,D-5),8,12,'#4a5a42',{top:'#5c6e52',t:T=>{T(3,3,4,2,'#9ccf8a');}});
  K.box(3,2,1,1,12,16,'#1c1c1c');
},
finder(K){   // localizador de incendios: mesa com o mapa redondo e a mira
  const w=K.f.w,h=K.f.h;
  wlegs(K,1,1,w-2,h-2,6,'#4a3220',2);
  K.wbox(0,0,w,h,6,9,'#6a4a2c',{top:'#7a5834',t:T=>{
    const cx=T.x+(T.w>>1),cy=T.y+(T.h>>1),r=Math.max(2,Math.min(5,(T.h>>1)-1));
    disc(T.R,cx,cy,r,'#b8882c');disc(T.R,cx,cy,r-1,'#e4e0c4');T.R(cx-3,cy-1,3,2,'#7aa25a');T.R(cx+1,cy+1,2,1,'#6a98b8');
    for(let i=-5;i<=5;i++)T.R(cx+i,cy-Math.round(i*.5),1,1,'#3a2c10');T.R(cx-6,cy+2,2,2,'#f0c050');T.R(cx+4,cy-3,2,2,'#f0c050');
  }});
},
/* ---------- enfeites pequenos do lado de fora ---------- */
d_crate(K){crateBox(K,0,0,K.len,K.dep,0,8);},
d_crate2(K){crateBox(K,0,0,K.len,K.dep,0,8);crateBox(K,2,0,K.len-4,K.dep-1,8,14);},
d_crateOpen(K){crateBox(K,0,0,K.len,K.dep,0,8,true);},
d_crateM(K){crateBox(K,0,0,K.len,K.dep,0,7);},
d_crateS(K){crateBox(K,0,0,K.len,K.dep,0,5);},
d_sled(K){   // treno: dois esquis, estrado e a carga com neve em cima
  const L=K.len,D=K.dep;
  for(const v of [0,D-2]){K.box(0,v,L,2,0,1,'#3a2a1a');K.box(0,v,2,2,1,3,'#3a2a1a');for(const u of [4,L-6])K.box(u,v,2,2,1,3,'#4a3422');}
  K.box(1,0,L-2,D,3,4,'#6a4a2a',{top:'#8a6a44',t:T=>{for(let u=4;u<L-3;u+=4)T(u,0,1,D,'#4a3422');}});
  K.box(5,1,12,D-2,4,9,'#8a6a3a',{top:'#eef4f8',front:'#7a5c30',face:F=>{F(3,0,1,F.h,'#4a3422');F(F.w-4,0,1,F.h,'#4a3422');}});
},
d_graffiti(K){   // mureta pichada
  K.box(0,0,K.len,K.dep,0,8,'#6a6a72',{top:'#8a8a92',front:'#52525a',face:F=>{F(1,1,3,2,'#e040a0');F(5,2,4,2,'#40c0e0');F(9,4,3,2,'#e0e040');F(3,4,2,1,'#e040a0');}});
},
d_trash(K){
  const u=K.len/2,v=K.dep/2,open=K.sd===1;
  K.cyl(u,v,4,0,10,'#556855',{top:open?'#1c241c':'#6a806a',bands:[[.3,'#3a4a3a'],[.7,'#3a4a3a']]});
  if(!open){K.cyl(u,v,4.5,10,11.5,'#6a806a',{top:'#7a927a'});K.cyl(u,v,1.2,11.5,13,'#3a4a3a');}
},
d_dumpster(K){
  const L=K.len,D=K.dep;
  K.box(1,D-2,3,2,0,2,'#141416');K.box(L-4,D-2,3,2,0,2,'#141416');
  K.box(0,0,L,D,1,10,'#3e6a48',{front:'#2c4e34',face:F=>{for(let x=5;x<F.w-2;x+=5)F(x,1,1,F.h-2,'#1e3826');F(1,2,F.w-2,1,'#5a8a64');}});
  K.box(0,0,L,D,10,12,'#34523c',{top:'#4c7a56',t:T=>{T(L>>1,0,1,D,'#1e3826');T(2,D-2,5,1,'#1e3826');T(L-7,D-2,5,1,'#1e3826');}});
},
d_bench(K){   // banco de praca: encosto ao norte e assento de ripas
  const L=K.len,D=K.dep;
  for(const u of [1,L-3]){K.box(u,0,2,2,0,10,'#3a3a40');K.box(u,D-2,2,2,0,4,'#3a3a40');}
  K.box(0,1,L,D-1,4,5,'#7a5a3a',{top:'#9a7650',t:T=>{T(0,3,L,1,'#4a3422');}});
  K.box(0,0,L,1,6,8,'#8a6a4a',{top:'#a8845c'});K.box(0,0,L,1,9,11,'#8a6a4a',{top:'#a8845c'});
},
/* bancos de praca virados para o caminho: bench_n (olha para o norte, encosto ao sul), bench_e e bench_w (de lado, 6 de largura por 18 de comprimento) */
d_bench_n(K){
  const L=K.len,D=K.dep;
  for(const u of [1,L-3]){K.box(u,D-2,2,2,0,10,'#3a3a40');K.box(u,0,2,2,0,4,'#3a3a40');}
  K.box(0,0,L,D-1,4,5,'#7a5a3a',{top:'#9a7650',t:T=>{T(0,D-4,L,1,'#4a3422');}});
  K.box(0,D-1,L,1,6,8,'#8a6a4a',{top:'#a8845c'});K.box(0,D-1,L,1,9,11,'#8a6a4a',{top:'#a8845c'});
},
d_bench_e(K){   // olha para leste: encosto a oeste
  const L=K.len,D=K.dep;
  for(const v of [1,D-3]){K.box(0,v,2,2,0,10,'#3a3a40');K.box(L-2,v,2,2,0,4,'#3a3a40');}
  K.box(1,0,L-1,D,4,5,'#7a5a3a',{top:'#9a7650',t:T=>{T(3,0,1,D,'#4a3422');}});
  K.box(0,0,1,D,6,8,'#8a6a4a',{top:'#a8845c'});K.box(0,0,1,D,9,11,'#8a6a4a',{top:'#a8845c'});
},
d_bench_w(K){   // olha para oeste: encosto a leste
  const L=K.len,D=K.dep;
  for(const v of [1,D-3]){K.box(L-2,v,2,2,0,10,'#3a3a40');K.box(0,v,2,2,0,4,'#3a3a40');}
  K.box(0,0,L-1,D,4,5,'#7a5a3a',{top:'#9a7650',t:T=>{T(L-4,0,1,D,'#4a3422');}});
  K.box(L-1,0,1,D,6,8,'#8a6a4a',{top:'#a8845c'});K.box(L-1,0,1,D,9,11,'#8a6a4a',{top:'#a8845c'});
},
d_barrier(K){
  const L=K.len,D=K.dep;
  K.box(0,0,L,D,0,3,'#a8a8a4');
  K.box(1,1,L-2,D-2,3,8,'#c0c0bc',{front:'#9a9a96',face:F=>{for(let x=1;x<F.w;x+=6)for(let j=0;j<F.h-1;j++)F(x+j%4,j,2,1,'#d8602a');}});
},
d_stump(K){
  const u=K.len/2,v=K.dep/2;
  K.cyl(u,v,5,0,5,'#6a4620',{top:'#c8a470',t:p=>{p(-3,-1,6,2,'#a8844e');p(-2,-1,4,2,'#d8b884');p(-1,0,1,1,'#7a5a30');}});
  K.box(0,v,2,2,0,2,'#5a3a1a');K.box(K.len-2,v+1,2,2,0,2,'#5a3a1a');
},
d_hydrant(K){
  const u=K.len/2,v=K.dep/2,c=pick(['#c03030','#d8b020','#2a5aa8'],K.sd);
  K.cyl(u,v,3.5,0,2,sh(c,.7));K.cyl(u,v,2.8,2,9,c);K.cyl(u,v,3.5,9,10,c);K.cyl(u,v,2.2,10,12,c,{top:lt(c,.3)});K.cyl(u,v,.8,12,13,'#c8ced4');
  K.wbox(K.f.w/2-4,K.f.h/2,2,2,4,7,sh(c,.85));K.wbox(K.f.w/2+2,K.f.h/2,2,2,4,7,sh(c,.7));
},
d_mailbox(K){
  const c=['#3a5a9a','#a83a30','#3a3a40'][K.sd%3],L=K.len,D=K.dep;
  K.box((L>>1)-1,(D>>1)-1,2,2,0,6,'#6a4a2a');
  K.box(0,0,L,D,6,11,c,{top:lt(c,.28),front:c,face:F=>{F(2,1,F.w-4,1,'rgba(0,0,0,.35)');F((F.w>>1)-1,2,2,1,'#f0f0e0');}});
  K.box(L-1,(D>>1)-1,1,1,9,14,'#d03a30');
},
d_cone(K){   // base quadrada e o corpo afinando em degraus, com a faixa branca
  K.box(0,0,8,5,0,1,'#c07018',{top:'#d88420'});
  K.box(1,1,6,3,1,4,'#e08a20');K.box(2,1,4,3,4,6,'#f4f4f0',{front:'#ecece6',top:'#ffffff'});K.box(2,2,4,2,6,8,'#e08a20');K.box(3,2,2,2,8,11,'#e08a20',{top:'#f8c060'});
},
d_coneDown(K){   // cone caido: a base fica em pe numa ponta e o corpo afina para o outro lado
  K.box(0,0,2,5,0,6,'#c07018');K.box(2,0,4,5,0,5,'#e08a20');K.box(6,1,2,3,0,4,'#f4f4f0');K.box(8,1,2,3,0,3,'#e08a20');K.box(10,2,2,1,0,2,'#e08a20');
},
d_ruinwall(K){
  const L=K.len,D=K.dep,tall=K.sd>0;
  K.box(0,0,L,D,0,tall?10:5,'#b89a6a',{top:'#d0b480',front:'#a08458',face:F=>{for(let y=3,j=0;y<F.h;y+=4,j++){F(0,y,F.w,1,'#7a6240');for(let x=(j&1)?2:5;x<F.w;x+=6)F(x,y-3,1,3,'#7a6240');}}});
  if(K.sd===2)K.box(L-5,0,4,D,10,13,'#a88c5c');
},
d_pillar(K){
  const u=K.len/2,v=K.dep/2,h=K.sd?14:30;
  K.box(0,0,K.len,K.dep,0,3,'#a89066',{top:'#c4a878'});
  K.cyl(u,v,4.5,3,h-3,'#b8996a',{top:'#cdb080'});
  if(!K.sd)K.box(0,0,K.len,K.dep,h-3,h,'#c4a878',{top:'#dcc290'});
},
d_barrel(K){const u=K.len/2,v=K.dep/2;K.cyl(u,v,K.len/2,0,9,'#8a5430',{top:'#a86e42',bands:[[.15,'#2c1c10'],[.75,'#2c1c10']],t:p=>{p(-1,-1,2,1,'#6a3e20');}});},
d_bin(K){
  const L=K.len,D=K.dep;
  K.box(0,0,L,D,0,9,'#3e6046',{front:'#2c4834',face:F=>{F((F.w>>1),1,1,F.h-2,'#1e3424');}});
  K.box(0,0,L,D,9,11,'#4a6e50',{top:'#5c8664',t:T=>{T(2,D-2,L-4,1,'#2c4834');}});
},
d_woodpile(K){PEC.woodpile(K);},
d_hay(K){
  const L=K.len,D=K.dep;
  for(let i=0;i<2;i++)K.box(i,0,L-i*2,D,i*6,i*6+6,'#c8a848',{top:'#e4c868',front:'#a8883a',t:T=>{T(3,0,1,D,'#8a6a2a');T(L-4,0,1,D,'#8a6a2a');},face:F=>{F(2,0,1,F.h,'#6a4a20');F(F.w-3,0,1,F.h,'#6a4a20');F(4,2,2,1,'#ecd478');}});
},
d_planter(K){
  const L=K.len,D=K.dep,g=['#d04a6a','#e8c040','#e8e0f0'];
  K.box(0,0,L,D,0,3,'#7a5232',{top:'#3a2616'});
  for(let i=0;i<3;i++){K.box(1+i*2,1,1,1,3,5,'#3a8a3a');K.box(1+i*2,1,1,1,5,6,pick(g,i+K.sd),{flat:true});}
}
};

/* ---------- ajudantes das pecas ---------- */
function disc(R,cx,cy,rad,col){for(let j=-rad;j<=rad;j++){const k=Math.round(Math.sqrt(rad*rad-j*j+rad*.7));R(cx-k,cy+j,k*2,1,col);}}
function plates(T,list,sd){for(const q of list){T(q[0],q[1],4,3,'#e8e4da');T(q[0]+1,q[1]+1,2,1,sd%2?'#a8482e':'#6a8a3a');}}
function bedPiece(K,twin){
  const L=K.len,D=K.dep,bc=pick(['#3a5a8a','#8a3a3a','#3a7a5a','#7a5a8a','#8a6a2a'],K.sd),wood='#6a4426';
  K.box(0,0,L,3,0,11,wood,{top:'#8a6038',face:F=>{if(F.h>5)F(3,2,F.w-6,F.h-5,'#7a5230');}});                              // cabeceira
  legs(K,0,2,L,D-2,2,'#3e2814',2);
  K.box(0,3,L,D-5,2,6,'#d6d2c4',{top:'#e8e4d8',front:sh(bc,.75),t:T=>{
    T(0,9,L,D-9,bc);T(0,9,L,2,'#e8e4d8');
    if(twin){const hw=(L-6)>>1;T(2,4,hw,4,'#fbf8f0');T(L-2-hw,4,hw,4,'#fbf8f0');T(L>>1,11,1,D-11,'rgba(0,0,0,.18)');}else T(2,4,L-4,4,'#fbf8f0');
  },face:F=>{F(0,F.h-1,F.w,1,'#4e3220');}});
  K.box(0,D-2,L,2,0,7,wood,{top:'#8a6038'});                                                                              // pe da cama
}
/* caixote de madeira: tabuas no topo e moldura com diagonal na frente */
function crateBox(K,u,v,du,dv,z0,z1,open){
  K.box(u,v,du,dv,z0,z1,'#a07c40',{top:'#bc9654',front:'#8e6c36',
    t:T=>{
      T(u,v,du,1,'#d4b070');T(u,v+dv-1,du,1,'#6e5228');T(u,v,1,dv,'#d4b070');T(u+du-1,v,1,dv,'#6e5228');
      if(open){T(u+2,v+1,du-4,dv-2,'#2a1c0c');T(u+3,v+2,3,1,'#c8b070');}else{T(u+Math.round(du/3),v+1,1,dv-2,'#7a5c2e');T(u+Math.round(du*2/3),v+1,1,dv-2,'#7a5c2e');}
    },
    face:F=>{
      F(0,0,F.w,1,'#c8a462');F(0,F.h-1,F.w,1,'#5a4220');F(0,0,2,F.h,'#b08a4a');F(F.w-2,0,2,F.h,'#6e5228');
      for(let i=2;i<F.w-2;i++){const y=Math.round((F.h-2)-(i-2)*(F.h-3)/Math.max(1,F.w-5));F(i,y,1,1,'#5a4220');}
    }});
}

/* ====================== CACHE E DESENHO ====================== */
const cache=new Map(),CACHE_MAX=900;
const isSnow=()=>typeof selectedMap!=='undefined'&&selectedMap==='snow';
function sprite(f,E){
  const e=Math.max(0,Math.min(24,Math.round(E)));
  const key=f.k+'|'+f.w+'|'+f.h+'|'+(f.s||'t')+'|'+(f.sd|0)+'|'+e+(f.k==='dinset'&&isSnow()?'|n':'');
  let s=cache.get(key);
  if(!s){
    const make=PEC[f.k];if(!make)return null;
    const K=kit(f);K.snow=isSnow();make(K);s=render(K,e);cache.set(key,s);
    if(cache.size>CACHE_MAX)cache.delete(cache.keys().next().value);
  }
  return s;
}
/* quanto cada movel pode subir: ate quase o fim da parede (ou passagem) que estiver atras dele */
const room=new WeakMap();
function headroom(b,f){
  let e=f.y-b.y-1;
  const test=w=>{
    if(w.x>=f.x+f.w||w.x+w.w<=f.x||w.y+w.h>f.y+.5)return;
    const v=f.y-(w.y+w.h)+Math.max(0,Math.min(w.h,6)-1);
    if(v<e)e=v;
  };
  for(const w of b.walls)test(w);
  for(const g of b.gaps||[])test(g.r);
  return Math.max(0,Math.min(24,e));
}
const roomOf=f=>room.has(f)?room.get(f):16;
const NOSHADOW={fireplace:1};
const VAZADA={toilet:1,sink:1,dinset:1,diner:1,bartable:1,cafetable:1,lowtable:1,stool:1,lamp:1,plant:1,fan:1,ivstand:1,mannequin:1,rope:1,toolwall:1,coatrack:1,skis:1,whiteboard:1,
  tires:1,cooler:1,waterjars:1,milkcans:1,drums:1,bike:1,wheelbarrow:1,monitor:1,clothrack:1,stallrail:1,saddle:1};
/* pinta o movel num contexto qualquer; (ox,oy) = canto do contexto no mundo */
function paint(c,f,ox,oy){
  const s=sprite(f,roomOf(f));if(!s)return false;
  const x=Math.round(f.x-ox),y=Math.round(f.y-oy);
  if(VAZADA[f.k]){c.fillStyle='rgba(0,0,0,.22)';c.fillRect(x+3,y+f.h-1,Math.max(2,f.w-4),2);}
  else if(!NOSHADOW[f.k]){c.fillStyle='rgba(0,0,0,.28)';c.fillRect(x+2,y+f.h,f.w,2);c.fillRect(x+f.w,y+3,2,f.h-3);}
  c.drawImage(s.cv,x,y-s.ext);
  return true;
}
const furnOld=furnDraw;
furnDraw=function(c,f,ox,oy){if(!paint(c,f,ox,oy))furnOld(c,f,ox,oy);};

/* guarda a folga de cada movel antes de o interior ser pintado */
function prepare(b){for(const f of b.furn)room.set(f,headroom(b,f));}
/* retangulo que o movel ocupa na tela (usado pelas marcas de dano) */
function bounds(f){const s=sprite(f,roomOf(f)),e=s?s.ext:0;return{x:f.x,y:f.y-e,w:f.w,h:f.h+e,ext:e};}

/* quem esta logo atras de um movel alto fica escondido por ele: depois dos personagens, o pedaco do movel que passa por cima e pintado de novo */
function cover(b,who){
  if(!who.length||!b._fc)return 0;
  let n=0;
  for(const f of b.furn){
    let s=null;
    for(const e of who){
      if(e.y>f.y+2||e.x+7<=f.x||e.x-7>=f.x+f.w||e.y<=f.y-24)continue;
      if(!seeIn(b,f.x+f.w/2,f.y+f.h/2))continue;
      s=s||sprite(f,roomOf(f));
      if(!s||e.y<=f.y-s.ext)continue;
      ctx.save();ctx.beginPath();ctx.rect(Math.round(e.x)-7,Math.round(e.y)-16,14,18);ctx.clip();
      const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
      ctx.drawImage(s.cv,Math.round(f.x),Math.round(f.y)-s.ext);
      ctx.imageSmoothingEnabled=sm;ctx.restore();
      if(f.hp!==undefined)furnDmgFx(f);
      n++;
    }
  }
  return n;
}
function coverInterior(b){
  const who=[],inB=e=>e.x>=b.x&&e.x<=b.x+b.w&&e.y>=b.y&&e.y<=b.y+b.h&&seeIn(b,e.x,e.y);
  if(!P.sleeping)who.push(P);
  for(const id in remotePlayers){const rp=remotePlayers[id];if(rp&&rp.alive!==false&&!rp.inVehicle&&!rp.sl&&inB(rp))who.push(rp);}
  for(const z of zombies)if(!z.dead&&inB(z))who.push(z);
  for(const a of animals)if(!a.dead&&inB(a))who.push(a);
  return cover(b,who);
}
/* chamas da lareira: sobem de dentro da boca desenhada (substitui a do js/26) */
function hearthFire(f){const s=sprite(f,roomOf(f));return s&&s.fire?{x:f.x+s.fire.x,y:f.y+s.fire.y,w:s.fire.w,h:s.fire.h}:null;}
drawHearthFlames=function(b){
  const f=hearthOf(b);if(!f||!hearthLit()||!seeIn(b,f.x+f.w/2,f.y+f.h/2))return;
  const o=hearthFire(f);if(!o)return;
  const side=f.s==='l'||f.s==='r',base=o.y+o.h-1,max=Math.max(3,Math.min(7,o.h-1));
  const row=(y,mh,shift)=>{
    for(let i=0,x=o.x+1;x+2<=o.x+o.w-1+(side?1:0);i++,x+=side?2:3){
      const hh=Math.max(2,Math.round(mh*(.45+.275*(Math.sin(T*9+i*1.9+shift)+1))));
      R(x,y-hh+1,2,hh,'#e0501a');R(x,y-Math.max(1,hh-2)+1,2,Math.max(1,hh-2),'#ffa030');
      if(hh>3)R(x,y-1,1,2,'#ffd870');
    }
  };
  if(side){row(o.y+Math.round(o.h*.45),Math.min(5,max),2);row(base-1,Math.min(5,max),0);}else row(base,max,0);
  R(o.x+1,base,Math.max(1,o.w-2),1,'#ffd870');
};

/* ====================== ENFEITES SOLTOS ====================== */
/* [largura, profundidade] do pe de cada enfeite: a base sul fica no (x,y) do objeto, a mesma de antes */
const DECO={crate:[12,6],crate2:[12,6],crateOpen:[12,6],crateM:[9,5],crateS:[7,4],sled:[22,8],graffiti:[12,4],trash:[10,7],dumpster:[18,7],bench:[18,6],bench_n:[18,6],bench_e:[6,18],bench_w:[6,18],barrier:[16,5],stump:[10,7],hydrant:[8,6],mailbox:[8,5],cone:[8,5],coneDown:[12,5],
  ruinwall:[12,4],pillar:[12,7],barrel:[8,6],bin:[8,6],woodpile:[9,6],hay:[10,6],planter:[7,3]};
const decoF=new Map();
function decoSprite(name,sd){
  const key=name+'|'+(sd|0);let o=decoF.get(key);
  if(!o){const d=DECO[name];o={f:{x:0,y:0,w:d[0],h:d[1],k:'d_'+name,s:'t',sd:sd|0}};o.s=sprite(o.f,24);decoF.set(key,o);}
  return o;
}
/* (x,y) = meio da base sul. c = contexto (padrao: a tela) */
function deco(name,x,y,sd,c){
  const o=decoSprite(name,sd),d=DECO[name];c=c||ctx;
  const sm=c.imageSmoothingEnabled;c.imageSmoothingEnabled=false;
  c.drawImage(o.s.cv,Math.round(x-d[0]/2),Math.round(y)-d[1]-o.s.ext);
  c.imageSmoothingEnabled=sm;
}

window.FURN34={paint,sprite,prepare,headroom,bounds,cover,coverInterior,hearthFire,deco,decoSprite,DECO,PIECES:PEC,cache,room};
})();
