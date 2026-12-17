/* ============ PRACAS DA CIDADE (desenho 5) ============
   Quatro desenhos no lugar da cruz unica: redonda com fonte, caminhos em diagonal, coreto e parquinho. A praca da queda do helicoptero e sempre
   a redonda; as demais se revezam. So geometria do quarteirao (nao sorteia nada): os formatos entram em cityPaths (colisao de arvores, horta
   e gerador usam cityPathHit, js/08) e o piso e pintado uma vez numa imagem por praca. */
let cityPlazas=[];
(function(){
const KINDS=['round','diag','gazebo','play'];
const hsh=(x,y,k)=>(((x*73856093)^(y*19349663)^((k||0)*83492791))>>>0)%1000/1000;
function plazaReset(){cityPlazas=[];}

function plazaBuild(b,blocks){
  const cx=Math.round(b.cx),cy=Math.round(b.cy),x0=b.bx,y0=b.by,x1=b.bx+b.bw,y1=b.by+b.bh;
  let kind='round';
  if(b.zone!=='crash'){
    const parks=blocks.filter(q=>q.zone==='park'),off=Math.floor(hsh(Math.round(parks[0].cx),Math.round(parks[0].cy),3)*4);
    kind=KINDS[(parks.indexOf(b)+off)%4];
  }
  const pl={x:x0,y:y0,w:b.bw,h:b.bh,cx,cy,kind,shapes:[],crash:b.zone==='crash',fountain:kind==='round'};
  cityPlazas.push(pl);
  const keep=[];                                                        // [x,y,raio]: onde nao pode sobrar arvore nem pedra
  const sight=[];                                                       // [x0,y0,x1,y1]: arvore aqui taparia estatua, coreto ou brinquedo
  const add=q=>{pl.shapes.push(q);cityPaths.push(q);};
  const rect=(x,y,w,h)=>add({s:'rect',x:Math.round(x),y:Math.round(y),w:Math.round(w),h:Math.round(h)});
  const sand=(x,y,w,h)=>add({s:'sand',x:Math.round(x),y:Math.round(y),w:Math.round(w),h:Math.round(h)});
  const disc=(r)=>add({s:'disc',cx,cy,r,x:cx-r,y:cy-r,w:2*r,h:2*r});
  const ring=(r,hw)=>add({s:'ring',cx,cy,r,hw,x:cx-r-hw,y:cy-r-hw,w:2*(r+hw),h:2*(r+hw)});
  const line=(ax,ay,bx,by,hw)=>add({s:'line',x1:ax,y1:ay,x2:bx,y2:by,hw,x:Math.min(ax,bx)-hw,y:Math.min(ay,by)-hw,w:Math.abs(bx-ax)+2*hw,h:Math.abs(by-ay)+2*hw});
  const deco=(type,x,y,o)=>{x=Math.round(x);y=Math.round(y);decorations.push(Object.assign({x,y,type,solid:true,seed:hsh(x,y,21)},o||{}));keep.push([x,y,(o&&o.big)?34:20]);};
  const bench=(x,y,dir)=>deco('bench',x,y,{dir});
  const flowers=(x,y,n)=>{for(let i=0;i<n;i++){const a=i*2.4,r=3+i*1.7;cityDecor.push({x:Math.round(x+Math.cos(a)*r),y:Math.round(y+Math.sin(a)*r*.7),t:'flower',c:Math.floor(hsh(x|0,y|0,30)*4)});}keep.push([x,y,14]);};
  const bush=(x,y)=>{cityDecor.push({x:Math.round(x),y:Math.round(y),t:'bush',c:Math.floor(hsh(x|0,y|0,31)*3)});keep.push([x,y,12]);};
  const hw=b.bw/2,hh=b.bh/2;
  const est=(dx,dy,n)=>{if(cityLayout>=6&&window.ESTATUA_N){const h=hsh(cx,cy,60+n);deco('estatua',cx+dx,cy+dy,{v:Math.floor(h*ESTATUA_N)});}};   // estatuas pequenas nos cantos (desenho 6, js/66)

  if(kind==='round'){
    const R=Math.round(Math.max(76,Math.min(92,Math.min(hw,hh)*.66)));
    disc(44);ring(R,8);
    rect(cx-8,y0,16,cy-R-y0);rect(cx-8,cy+R,16,y1-cy-R);rect(x0,cy-8,cx-R-x0,16);rect(cx+R,cy-8,x1-cx-R,16);
    for(const sx of [-1,1])for(const sy of [-1,1]){const u=Math.SQRT1_2;line(Math.round(cx+sx*40*u),Math.round(cy+sy*40*u),Math.round(cx+sx*R*u),Math.round(cy+sy*R*u),6);}
    for(let i=0;i<8;i++){
      const a=(22.5+45*i)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
      bench(cx+c*(R-15),cy+s*(R-15)+3,Math.abs(c)>Math.abs(s)?(c>0?'w':'e'):(s>0?'n':'s'));   // virado para a fonte
    }
    for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]])flowers(cx+dx*55,cy+dy*55,6);
    for(const sx of [-1,1])for(const sy of [-1,1]){bush(cx+sx*(R+16)*.71,cy+sy*(R+16)*.71);flowers(cx+sx*(R+30)*.71,cy+sy*(R+30)*.71,5);}
  }else if(kind==='diag'){
    disc(34);
    line(x0,y0,x1,y1,9);line(x1,y0,x0,y1,9);
    deco('santo',cx,cy+10,{v:cityPlazas.filter(q=>q.kind==='diag').length%4,big:1});   // imagem religiosa, revezando
    sight.push([cx-58,cy-30,cx+58,cy+130]);
    for(const sx of [-1,1])for(const t of [.3,.7]){
      const px=cx+sx*(t-.5)*b.bw,py=cy+(t-.5)*b.bh,up=t<.5;          // um em cada braco do X, olhando para o caminho
      bench(px,py+(up?-27:31),up?'s':'n');
    }
    for(const [dx,dy] of [[0,-.56],[0,.56],[-.58,0],[.58,0]]){flowers(cx+dx*hw,cy+dy*hh,8);bush(cx+dx*hw-17,cy+dy*hh);bush(cx+dx*hw+17,cy+dy*hh);}
  }else if(kind==='gazebo'){
    disc(56);
    rect(cx-13,y0,26,hh-52);rect(cx-13,cy+52,26,y1-cy-52);rect(x0,cy-7,hw-52,14);rect(cx+52,cy-7,x1-cx-52,14);
    deco('gazebo',cx,cy+18,{big:1});
    sight.push([cx-76,cy-40,cx+76,cy+150]);
    for(const dy of [72,94])if(cy+dy<y1-14)for(const dx of [-56,-32,32,56])bench(cx+dx,cy+dy,'n');   // plateia virada para o coreto
    for(const sx of [-1,1]){for(const sy of [-1,1]){flowers(cx+sx*52,cy+sy*48,7);bush(cx+sx*68,cy+sy*62);}bush(cx+sx*74,cy-30);bush(cx+sx*74,cy+28);}
  }else{
    const w=Math.round(Math.min(b.bw-84,176)),h=Math.round(Math.min(b.bh-92,144)),sx0=cx-(w>>1),sy0=cy-(h>>1);
    sand(sx0,sy0,w,h);
    rect(cx-8,y0,16,sy0-y0);rect(cx-8,sy0+h,16,y1-sy0-h);
    deco('swing',sx0+38,sy0+42,{big:1});deco('slide',sx0+w-36,sy0+46,{big:1});
    deco('seesaw',sx0+38,sy0+h-24,{big:1});deco('carousel',sx0+w-38,sy0+h-22,{big:1});
    sight.push([sx0-30,sy0-10,sx0+w+30,sy0+h+100]);
    for(const dx of [-42,42]){bench(cx+dx,sy0-9,'s');bench(cx+dx,sy0+h+16,'n');}
    for(const dy of [-26,30]){bench(sx0-15,cy+dy,'e');bench(sx0+w+15,cy+dy,'w');}
    for(const sx of [-1,1])for(const sy of [-1,1]){bush(cx+sx*(w/2+18),cy+sy*(h/2+16));flowers(cx+sx*(w/2+4),cy+sy*(h/2+24),5);}
  }
  if(kind==='round'){est(-(hw-34),-(hh-36),0);est(hw-34,hh-36,1);}                    // cantos opostos
  else if(kind==='gazebo')est(hsh(cx,cy,70)<.5?-(hw-30):hw-30,-(hh-34),2);
  else if(kind==='play')est(hsh(cx,cy,71)<.5?-(hw-30):hw-30,hh-34,3);
  /* arvores e pedras sorteadas pelo parque que cairiam em cima de caminho, banco, brinquedo ou canteiro saem (sem sortear) */
  const hit=o=>pl.shapes.some(q=>cityPathHit(q,o.x,o.y,10))||keep.some(k=>Math.hypot(o.x-k[0],(o.y-k[1])*1.2)<k[2]+6);
  for(const a of [trees,rocks])for(let i=a.length-1;i>=0;i--){const o=a[i];if(o.x>x0&&o.x<x1&&o.y>y0&&o.y<y1&&hit(o))a.splice(i,1);}
  for(let i=trees.length-1;i>=0;i--){const o=trees[i];if(sight.some(k=>o.x>k[0]&&o.y>k[1]&&o.x<k[2]&&o.y<k[3]))trees.splice(i,1);}
}
/* as outras pracas redondas tambem ganham a fonte (a da queda o js/09 ja cria) */
function plazaFountains(){
  for(const p of cityPlazas){
    if(!p.fountain||p.crash)continue;
    lakes.push({cx:p.cx,cy:p.cy,r:26,blobs:[],islands:[],pads:[],frozen:false,fountain:true});
    for(const a of [trees,rocks,items,decorations])for(let i=a.length-1;i>=0;i--)if(Math.hypot(a[i].x-p.cx,a[i].y-p.cy)<46)a.splice(i,1);
  }
}

/* ---------- piso ---------- */
const cache=new Map();
const rgb=s=>[1,3,5].map(i=>parseInt(s.substr(i,2),16));
const C={stone:rgb('#b4afa2'),joint:rgb('#9a958a'),lit:rgb('#cbc7bb'),dk:rgb('#86827a'),disc:rgb('#c2b8a4'),sand:rgb('#d9c48c'),sand2:rgb('#c8b078'),curb:rgb('#8a6440'),curbL:rgb('#b08a5c'),curbD:rgb('#5a3e28')};
function paving(p){
  const w=p.w,h=p.h,m=new Uint8Array(w*h);                     // 0 grama, 1 pedra, 2 areia, 3 largo redondo
  for(const q of p.shapes){
    const v=q.s==='sand'?2:q.s==='disc'?3:1;
    for(let y=Math.max(0,Math.floor(q.y-p.y));y<Math.min(h,Math.ceil(q.y+q.h-p.y));y++)
      for(let x=Math.max(0,Math.floor(q.x-p.x));x<Math.min(w,Math.ceil(q.x+q.w-p.x));x++){
        const i=y*w+x;if(m[i]===3)continue;
        if(cityPathHit(q,p.x+x+.5,p.y+y+.5,0))m[i]=(v===2&&m[i])?m[i]:v;
      }
  }
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const c=cv.getContext('2d'),img=c.createImageData(w,h),d=img.data;
  const at=(x,y)=>x<0||y<0||x>=w||y>=h?-1:m[y*w+x];   // -1: fora da praca (a calcada continua, sem borda)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const v=m[y*w+x];if(!v)continue;
    let col;
    if(v===2){
      const near=(dx,dy)=>at(x+dx,y+dy)===0;
      if(near(-3,0)||near(3,0)||near(0,-3)||near(0,3))col=near(0,1)?C.curbD:near(-1,0)||near(0,-1)?C.curbL:C.curb;
      else if(near(0,-5))col=C.curbD;                                            // face sul da mureta de cima (3/4)
      else col=((x*73856093)^(y*19349663))>>>0&7?C.sand:C.sand2;
    }else{
      const wy=p.y+y,wx=p.x+x,row=Math.floor(wy/6);
      col=C.stone;
      if(v===3){const r=Math.hypot(wx-p.cx,wy-p.cy),a=Math.atan2(wy-p.cy,wx-p.cx),ri=Math.floor(r/9);
        col=ri&1?C.disc:C.stone;if(r%9<1||((a*(ri+1)*3.2+1000)%1)<.07)col=C.joint;}
      else if(wy%6===0||(wx+(row&1)*6)%12===0)col=C.joint;
      if(at(x-1,y)===0||at(x,y-1)===0)col=C.lit;else if(at(x+1,y)===0||at(x,y+1)===0)col=C.dk;
    }
    const i=(y*w+x)*4;d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2];d[i+3]=255;
  }
  c.putImageData(img,0,0);return cv;
}
function plazaDraw(vx0,vy0,vx1,vy1){
  const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
  for(const p of cityPlazas){
    if(p.x>vx1||p.x+p.w<vx0||p.y>vy1||p.y+p.h<vy0)continue;
    let cv=cache.get(p);
    if(!cv){cv=paving(p);cache.set(p,cv);if(cache.size>8)cache.delete(cache.keys().next().value);}   // so as ultimas vistas ficam na memoria
    ctx.drawImage(cv,p.x,p.y);
  }
  ctx.imageSmoothingEnabled=sm;
}
function plazaMap(g,s){   // mapa: os formatos de verdade, nao a caixa em volta
  for(const p of cityPlazas)for(const q of p.shapes){
    g.fillStyle=g.strokeStyle=q.s==='sand'?'#e6cf86':'#d8d2c0';
    if(q.s==='disc'){g.beginPath();g.arc(q.cx*s,q.cy*s,q.r*s,0,6.283);g.fill();}
    else if(q.s==='ring'){g.lineWidth=Math.max(1,q.hw*2*s);g.beginPath();g.arc(q.cx*s,q.cy*s,q.r*s,0,6.283);g.stroke();}
    else if(q.s==='line'){g.lineWidth=Math.max(1,q.hw*2*s);g.beginPath();g.moveTo(q.x1*s,q.y1*s);g.lineTo(q.x2*s,q.y2*s);g.stroke();}
    else g.fillRect(Math.floor(q.x*s),Math.floor(q.y*s),Math.max(1,Math.ceil(q.w*s)),Math.max(1,Math.ceil(q.h*s)));
  }
}

/* ---------- colisao: pecas grandes ocupam varios pontos ---------- */
function plazaSolid(d,put){
  const ring=(cx,cy,r,n,ky)=>{put(cx,cy,'decor',d);for(let k=0;k<n;k++){const a=k/n*6.2832;put(cx+Math.cos(a)*r,cy+Math.sin(a)*r*ky,'decor',d);}};
  if(d.type==='gazebo'){ring(d.x,d.y-18,28,16,.5);ring(d.x,d.y-18,14,6,.5);}
  else if(d.type==='swing')for(const k of [-18,-7,7,18])put(d.x+k,d.y-3,'decor',d);
  else if(d.type==='slide')for(const k of [-9,0,10])put(d.x+k,d.y-3,'decor',d);
  else if(d.type==='seesaw')for(const k of [-12,0,12])put(d.x+k,d.y-3,'decor',d);
  else if(d.type==='carousel')ring(d.x,d.y-7,8,6,.8);
  else if(d.type==='santo')for(const k of [-8,0,8])put(d.x+k,d.y-5,'decor',d);
  else if(d.type==='estatua')for(const k of [-5,5])put(d.x+k,d.y-4,'decor',d);
  else return false;
  return true;
}

/* ---------- desenho 3/4: (x,y) = meio da base sul ---------- */
const el=(x,y,rx,ry,col)=>{for(let j=-ry;j<=ry;j++){const k=Math.round(rx*Math.sqrt(1-(j*j)/(ry*ry+ry*.8)));R(x-k,y+j,k*2,1,col);}};
const seg=(ax,ay,bx,by,col,t)=>{const n=Math.max(Math.abs(bx-ax),Math.abs(by-ay));for(let i=0;i<=n;i++)R(Math.round(ax+(bx-ax)*i/(n||1)),Math.round(ay+(by-ay)*i/(n||1)),t||1,t||1,col);};
const DRAW={
  swing(x,y){
    for(const s of [-1,1]){const px=x+s*19;seg(px-4,y-1,px,y-29,'#2a5ac0',2);seg(px+4,y-5,px,y-29,'#1e4490',2);}
    R(x-21,y-31,44,3,'#c83a2a');R(x-21,y-31,44,1,'#f06a50');
    for(const s of [-1,1]){const sx=x+s*8,sw=Math.round(Math.sin(T*1.3+x+s*2)*1.4);
      seg(sx-4,y-28,sx-4+sw,y-10,'#8a929a');seg(sx+3,y-28,sx+3+sw,y-10,'#8a929a');R(sx-5+sw,y-10,10,3,'#e8b830');R(sx-5+sw,y-10,10,1,'#ffe070');}
  },
  slide(x,y){   // 3/4: plataforma com topo, pista com largura (beirais e fundo de metal) e lateral aparente
    R(x-4,y-20,2,13,'#5a626a');R(x-14,y-20,2,13,'#5a626a');                                  // pes de tras
    R(x-12,y-33,2,10,'#8a2a22');R(x-4,y-33,2,10,'#8a2a22');R(x-12,y-33,10,2,'#8a2a22');      // corrimao de tras
    R(x-14,y-24,12,8,'#e8b830');R(x-14,y-24,12,1,'#ffe070');R(x-14,y-16,12,2,'#a87a18');     // plataforma: topo e frente
    for(let i=0;i<=19;i++){const px=x-2+i,py=Math.round(y-24+i*.95);                          // pista: beiral de tras, fundo, beiral da frente e lateral
      R(px,py,1,2,'#8a2a22');R(px,py+2,1,4,'#c8d0d8');R(px,py+3,1,1,'#eef2f6');R(px,py+6,1,1,'#e05040');R(px,py+7,1,2,'#8a2a22');}
    R(x+17,y-6,3,4,'#c8d0d8');R(x+17,y-6,3,1,'#eef2f6');R(x+17,y-2,3,2,'#8a2a22');           // ponta plana
    R(x+5,y-10,2,9,'#6a727a');
    for(const k of [-14,-7])R(x+k,y-15,2,15,'#9aa2ac');                                      // escada na frente
    for(let j=3;j<14;j+=4){R(x-12,y-j,5,1,'#e0e6ec');R(x-12,y-j+1,5,1,'#5a626a');}
    R(x-13,y-30,2,9,'#c83a2a');R(x-3,y-30,2,9,'#c83a2a');R(x-13,y-30,2,1,'#f06a50');R(x-3,y-30,2,1,'#f06a50');
  },
  seesaw(x,y){   // 3/4: tabua com topo e frente, apoio em cavalete, assentos e alcas
    R(x-3,y-10,7,4,'#8a929a');R(x-3,y-10,7,1,'#c8ced4');R(x-3,y-6,7,5,'#4a525a');R(x-5,y-2,11,2,'#3a3e44');
    const k=Math.sin(T*.9+x)*.5+.5, at=i=>Math.round(y-12+i*(k-.5)*.34);
    for(let i=-17;i<=17;i++){const py=at(i);R(x+i,py,1,4,'#3aa06a');R(x+i,py,1,1,'#72d0a0');R(x+i,py+4,1,2,'#1e6440');}
    for(const s of [-1,1]){const py=at(s*15),px=x+s*14;
      R(px-3,py-1,7,5,'#e8b830');R(px-3,py-1,7,1,'#ffe070');R(px-3,py+4,7,2,'#a87a18');     // assento
      const hx=x+s*9,hy=at(s*9)+1;R(hx,hy-6,1,7,'#3a3e44');R(hx-2,hy-7,5,2,'#5a626a');R(hx-2,hy-7,5,1,'#9aa2ac');}
  },
  carousel(x,y){
    const cy=y-7;el(x,cy+3,13,7,'#3a3e44');el(x,cy,13,7,'#c8ced4');
    const cols=['#c83a2a','#e8b830','#2a5ac0','#2a8a5a'],a0=T*.5+x;
    for(let j=-6;j<=6;j++){const k=Math.round(12*Math.sqrt(1-j*j/44));for(let i=-k;i<=k;i++){const q=Math.floor(((Math.atan2(j*1.8,i)+a0)/1.5708%4+4)%4);R(x+i,cy+j,1,1,cols[q]);}}
    for(let n=0;n<4;n++){const a=n*1.5708-a0+.78,px=Math.round(x+Math.cos(a)*9),py=Math.round(cy+Math.sin(a)*5);R(px,py-8,1,8,'#eef2f6');seg(x,cy-10,px,py-8,'#8a929a');}
    R(x-1,cy-12,2,12,'#5a626a');el(x,cy-12,2,2,'#e8b830');
  },
  santo(x,y,d){
    const v=(d&&d.v|0)%4,sp=santos[v]||(santos[v]=santoSprite(v));
    const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;ctx.drawImage(sp,x-18,y-56);ctx.imageSmoothingEnabled=sm;
  },
  estatua(x,y,d){
    const sp=estatuaSprite(d&&d.v|0),sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;ctx.drawImage(sp,x-14,y-46);ctx.imageSmoothingEnabled=sm;
  },
  gazebo(x,y){
    if(!gz)gz=gazeboSprite();
    const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;ctx.drawImage(gz,x-36,y-76);ctx.imageSmoothingEnabled=sm;
  }
};
let gz=null;
/* imagens das pracas em 3/4: pedestal de pedra em dois degraus (topo e frente) e a figura em cima. 0 Jesus, 1 crucifixo, 2 Nossa Senhora, 3 anjo */
const santos=[];
function santoSprite(v){
  const W=36,H=58,mk=()=>{const cv=document.createElement('canvas');cv.width=W;cv.height=H;return cv;};
  const fig=mk(),c=fig.getContext('2d'),q=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  const skin='#e8b890',hair='#6a4022',gold='#f0c848',goldL='#ffe890',white='#f4f0e6',shade1='#c8c2b4';
  const halo=(cy)=>{for(let j=-5;j<=5;j++){const k=Math.round(Math.sqrt(30-j*j));q(18-k,cy+j,2,1,gold);q(16+k,cy+j,2,1,gold);}q(16,cy-6,4,1,goldL);};
  const robe=(top,bot,a,b,col,dk)=>{for(let y=top;y<bot;y++){const hw=Math.round(a+(b-a)*(y-top)/(bot-top));q(18-hw,y,hw*2,1,col);q(18+hw-2,y,2,1,dk);}};
  const arm=(ax,ay,bx,by,col)=>{const n=Math.max(Math.abs(bx-ax),Math.abs(by-ay));for(let i=0;i<=n;i++)q(Math.round(ax+(bx-ax)*i/n)-1,Math.round(ay+(by-ay)*i/n)-1,3,3,col);};
  const head=(y,beard)=>{q(15,y,6,6,skin);q(16,y+2,1,1,'#3a2414');q(19,y+2,1,1,'#3a2414');q(15,y-1,6,2,hair);q(14,y,1,7,hair);q(21,y,1,7,hair);if(beard){q(15,y+4,6,2,hair);q(16,y+6,4,1,hair);q(17,y+4,2,1,'#c08060');}};
  if(v===0){          // Jesus acolhendo, com o manto e o coracao
    halo(13);robe(18,39,4,7,white,shade1);
    for(let y=18;y<37;y++){const k=Math.round((y-18)*.3);q(20-k,y,4,1,'#b83a34');}
    arm(13,21,7,28,white);arm(23,21,29,28,white);q(5,29,3,3,skin);q(28,29,3,3,skin);
    head(12,true);q(17,23,3,3,'#e04030');q(18,21,1,2,gold);q(14,27,1,11,shade1);
  }else if(v===1){    // crucifixo
    const wd='#7a5030',wt='#a87848',wk='#4a2e18';
    q(16,3,5,36,wd);q(21,3,2,36,wk);q(16,2,7,1,wt);
    q(4,14,28,4,wd);q(4,13,28,1,wt);q(4,18,28,1,wk);
    q(14,5,9,4,white);q(15,6,1,2,'#3a2414');q(17,6,1,2,'#3a2414');q(19,6,1,2,'#3a2414');q(21,6,1,2,'#3a2414');   // INRI
    q(6,15,9,2,skin);q(22,15,8,2,skin);q(14,16,2,3,skin);q(21,16,2,3,skin);
    q(16,18,5,8,skin);q(16,22,1,3,'#c89870');q(15,26,7,4,white);q(19,29,2,3,white);q(16,30,2,8,skin);q(19,30,2,8,skin);q(17,37,3,2,skin);
    q(15,11,6,6,hair);q(16,12,4,5,skin);q(16,16,4,2,hair);q(17,14,1,1,'#3a2414');q(19,14,1,1,'#3a2414');q(15,10,6,1,'#5a6a28');   // cabeca e coroa de espinhos
    q(9,15,1,2,'#a02820');q(27,15,1,2,'#a02820');
  }else if(v===2){    // Nossa Senhora
    halo(13);const blue='#2a5ab8',blueD='#1e4088';
    robe(12,39,5,9,blue,blueD);q(14,11,8,2,blue);robe(20,39,3,5,white,shade1);
    head(13,false);q(14,12,8,2,white);q(13,13,2,8,blue);q(21,13,2,8,blue);
    q(14,9,8,2,gold);q(14,7,1,2,gold);q(17,6,2,3,goldL);q(21,7,1,2,gold);
    q(14,23,3,2,blue);q(19,23,3,2,blue);q(16,22,4,4,skin);q(17,22,1,4,'#c89870');q(17,27,2,8,gold);
  }else{              // anjo de asas abertas
    const w1='#eef2f6',w2='#b8c0cc';
    for(const s of [-1,1])for(let i=0;i<12;i++){const x=s<0?13-i:22+i,top=17-Math.round(i*.8),len=17-i;q(x,top,1,len,i%3===2?w2:w1);q(x,top,1,1,'#ffffff');q(x,top+len,1,2,w2);}
    halo(11);robe(19,39,4,7,white,shade1);head(13,false);q(14,13,8,3,'#c89838');q(15,12,6,1,'#e0b850');q(14,16,1,4,'#c89838');q(21,16,1,4,'#c89838');
    q(14,23,3,2,white);q(19,23,3,2,white);q(16,22,4,3,skin);q(15,27,6,1,gold);
  }
  /* contorno escuro na figura, para destacar da grama e do piso */
  const out=mk(),o=out.getContext('2d'),p=(x,y,w,h,col)=>{o.fillStyle=col;o.fillRect(x,y,w,h);};
  const B=window.estatuaBase?estatuaBase(v):{top:'#dcd8cc',front:'#b8b4a8',side:'#8e8a80',line:'#6a665e',hi:'#eeeae0'},stone=B.front,top=B.top,side=B.side;
  p(3,45,30,5,top);p(3,50,30,7,stone);p(29,50,4,7,side);p(3,56,30,1,B.line);p(3,45,30,1,B.hi);          // degrau de baixo
  p(8,34,20,6,top);p(8,40,20,9,stone);p(24,40,4,9,side);p(8,34,20,1,B.hi);p(8,48,20,1,B.line);         // pedestal
  p(13,41,10,5,B.line);p(14,42,8,1,B.hi);p(14,44,5,1,B.side);                                                  // placa com inscricao
  p(12,36,12,3,'rgba(0,0,0,.18)');                                                                             // sombra dos pes
  if(window.estatuaMaterial)estatuaMaterial(fig,SANTO_MAT[v],v*11+3);   // material de estatua de verdade: pedra-sabao, bronze, marmore (js/66)
  const src=c.getImageData(0,0,W,H).data,on=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&src[(y*W+x)*4+3]>120,ol=window.ESTATUA_MATS?ESTATUA_MATS[SANTO_MAT[v]].r[0]:'#2a2018';
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!on(x,y)&&(on(x-1,y)||on(x+1,y)||on(x,y-1)||on(x,y+1)))p(x,y,1,1,ol);
  o.drawImage(fig,0,0);return out;
}
/* coreto em 3/4: piso e beiral em elipse (topo aparece), oito aguas, colunas de tras mais escuras, abertura com degrau na frente */
function gazeboSprite(){
  const W=72,H=80,cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const c=cv.getContext('2d'),q=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  const CX=36,P=(a,rx,ry,cy)=>[CX+Math.cos(a)*rx,cy+Math.sin(a)*ry];            // ponto na elipse (a=PI/2 e a frente)
  const poly=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill();};
  const ell=(cy,rx,ry,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(CX,cy,rx,ry,0,0,7);c.fill();};
  const N=8,off=Math.PI/8;                                                       // oitavo: vertices em 22,5 graus, face da frente no meio
  const ang=i=>off+i*Math.PI/4;
  /* base de pedra: topo, frente e degrau */
  const ring=(cy,rx,ry)=>{const r=[];for(let i=0;i<N;i++)r.push(P(ang(i),rx,ry,cy));return r;};
  for(let d=7;d>=0;d--)poly(ring(60+d*.8,34,13.5),d>3?'#6e6a62':'#8a867c');
  poly(ring(56,34,13.5),'#b8b3a6');
  poly(ring(55,31,12),'#9a968a');
  /* piso de madeira com tabuas */
  poly(ring(53,28,10.5),'#a8845a');
  c.save();c.beginPath();ring(53,28,10.5).forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.clip();
  for(let x=-30;x<80;x+=5){c.fillStyle='rgba(0,0,0,.16)';c.fillRect(x,38,1,30);}
  c.restore();
  /* degrau da frente */
  q(30,63,12,4,'#c8c4b8');q(30,66,12,2,'#8a867c');q(32,60,8,3,'#d8d4c8');
  /* colunas e parapeito: primeiro as de tras, depois as da frente */
  const ry=9.5,rx=25.5,cy=49,hgt=24;
  const postAt=(i)=>P(ang(i),rx,ry,cy);
  const post=(i,lit)=>{const [x,y]=postAt(i),w=3,xx=Math.round(x-1);
    q(xx,y-hgt,w,hgt,lit?'#f4f0e4':'#d8d4c8');q(xx+2,y-hgt,1,hgt,'#a8a498');q(xx-1,y-2,5,2,'#e0dcd0');q(xx-1,y-hgt,5,2,'#e8e4d8');};
  const rail=(i,j,h)=>{const [x0,y0]=postAt(i),[x1,y1]=postAt(j),n=Math.ceil(Math.abs(x1-x0));
    for(let k=0;k<=n;k++){const t=n?k/n:0,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;q(Math.round(x),Math.round(y-h),1,2,'#ece8dc');if(k%4===0)q(Math.round(x),Math.round(y-h)+2,1,h-3,'#cfcbbd');}};
  const isBack=i=>Math.sin(ang(i))<0;
  for(let i=0;i<N;i++)if(isBack(i)){post(i,false);}
  for(let i=0;i<N;i++){const j=(i+1)%N;if(isBack(i)&&isBack(j))rail(i,j,10);}
  for(let i=0;i<N;i++){const j=(i+1)%N;if(isBack(i)!==isBack(j)||(!isBack(i)&&!isBack(j))){
      // frente: deixa a abertura do meio (entre as duas colunas mais proximas da frente) sem parapeito
      const mid=Math.abs(Math.sin(ang(i))-Math.sin(ang(j)))<1e-6&&Math.sin(ang(i))>.9;if(!mid)rail(i,j,10);}}
  for(let i=0;i<N;i++)if(!isBack(i))post(i,true);
  /* telhado conico de oito aguas com beiral em elipse */
  const ecy=21,erx=34.5,ery=12.5,ap=[CX,2];
  const eave=[];for(let i=0;i<N;i++)eave.push(P(ang(i),erx,ery,ecy));
  // silhueta: cone do apice ate a elipse do beiral
  poly([ap,[CX-erx,ecy],...Array.from({length:21},(_,k)=>P(Math.PI-k*Math.PI/20,erx,ery,ecy)),[CX+erx,ecy]],'#a8443a');
  // aguas: faixas por face, sombra da direita
  const faces=[];for(let i=0;i<N;i++)if(!isBack(i)||!isBack((i+1)%N))faces.push(i);
  const shade=['#c4584a','#b24a3e','#a8443a','#983c34','#8a342e','#7e2e28','#703028','#662a24'];
  for(const i of faces){const a=eave[i],b=eave[(i+1)%N],m=Math.sin(ang(i)+Math.PI/8);
    poly([ap,a,b],shade[Math.min(7,Math.max(0,Math.round((Math.cos(ang(i)+Math.PI/8)+1)*3.5)))]);}
  // linhas das arestas e telhas
  c.strokeStyle='rgba(60,20,16,.55)';c.lineWidth=1;
  for(const e of eave){if(e[1]>=ecy-1){c.beginPath();c.moveTo(ap[0],ap[1]);c.lineTo(e[0],e[1]);c.stroke();}}
  for(let t=.25;t<1;t+=.25){c.strokeStyle='rgba(0,0,0,.16)';c.beginPath();for(let a=0;a<=Math.PI;a+=.1){const [x,y]=P(a,erx*t,ery*t,ecy+(ap[1]-ecy)*(1-t));if(a===0)c.moveTo(x,y);else c.lineTo(x,y);}c.stroke();}
  // beiral: faixa clara e sombra
  for(let a=0;a<=Math.PI;a+=.02){const [x,y]=P(a,erx,ery,ecy);q(Math.round(x),Math.round(y),1,3,'#f0ece0');if(a>.3&&a<Math.PI-.3)q(Math.round(x),Math.round(y)+3,1,1,'rgba(0,0,0,.3)');}
  // ponteira
  q(35,0,2,5,'#e0b840');q(33,2,6,2,'#e0b840');q(35,0,1,5,'#f8d860');
  /* pixel puro: tira o serrilhado suave dos poligonos */
  const id=c.getImageData(0,0,W,H),d=id.data;for(let i=3;i<d.length;i+=4)d[i]=d[i]>110?255:0;c.putImageData(id,0,0);
  return cv;
}
if(typeof DECO_CAIXA!=='undefined')Object.assign(DECO_CAIXA,{swing:[-19,-4,38,4,13],slide:[-12,-4,26,4,12],seesaw:[-16,-3,32,4,8],carousel:[-12,-7,24,8,7],gazebo:[-31,-24,62,22,14],santo:[-13,-7,26,7,18],estatua:[-9,-6,18,6,14]});
function plazaDeco(d){   // chamado por drawDecoration0 (js/13)
  const fn=DRAW[d.type];
  if(!fn)return false;
  decoShadow(d);fn(Math.round(d.x),Math.round(d.y),d);return true;
}
Object.assign(window,{plazaReset,plazaBuild,plazaFountains,plazaDraw,plazaMap,plazaSolid,plazaDeco,santoSprite});
})();
