/* ============ NEVE DA CIDADE EM FASES ============
   Ruas, calcadas, lotes e gramados. Cada ponto do mapa tem um nivel de neve (0 a 1) a partir do qual ele fica branco, entao a neve cresce aos
   poucos, sem pulos, e derrete na ordem inversa (o meio da rua limpa antes das bordas):
     comeco      po fino na rua
     acumulando  veios soprados pelo vento, no sentido da rua
     neve cheia  neve junta no meio-fio e o meio continua legivel (faixas aparecendo)
   O desenho vem da posicao no mundo (nada repete, e todos no multiplayer veem igual). WX.snow (js/26) e o nivel atual. A neve e pintada em blocos
   de 256 px guardados e so repintados quando o nivel muda um degrau (1/20), no maximo um bloco velho por quadro. So visual: nada vai para o save. */
(function(){
const SZ=256,STEPS=20,NEVER=255;
const H=(a,b)=>{let h=(Math.imul(a|0,73856093)^Math.imul(b|0,19349663))>>>0;h^=h>>>13;h=Math.imul(h,1274126177)>>>0;h^=h>>>16;return (h>>>0)/4294967296;};
const vn=(x,y,s)=>{const fx=x/s,fy=y/s,i=Math.floor(fx),j=Math.floor(fy),tx=fx-i,ty=fy-j,u=tx*tx*(3-2*tx),v=ty*ty*(3-2*ty);
  const a=H(i,j),b=H(i+1,j),c=H(i,j+1),d=H(i+1,j+1);return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;};
const abgr=(r,g,b,a)=>((Math.round(a*255)<<24)|(b<<16)|(g<<8)|r)>>>0;
/* cores (indice guardado por ponto) */
const PAL=[0,
  abgr(236,243,250,.95),abgr(236,243,250,.55),                 // 1,2 grao
  abgr(236,243,250,.85),abgr(236,243,250,.50),                 // 3,4 veio
  abgr(236,243,250,.92),abgr(236,243,250,.70),                 // 5,6 borda
  abgr(238,244,249,1),abgr(212,222,232,1),                     // 7,8 monte no meio-fio e a base dele
  abgr(232,240,247,.62),abgr(240,246,251,.72),                 // 9,10 calcada
  abgr(141,155,171,1),                                         // 11 linha do meio-fio
  abgr(230,239,246,.94),abgr(242,248,252,.94),abgr(255,255,255,.94),   // 12,13,14 gramado e lote
  abgr(201,217,230,.94)];                                      // 15 sombra na beira da mancha
const CACHE={chao:new Map(),rua:new Map()};let sig='';
const q=t=>Math.max(0,Math.min(200,Math.round(t*200)));

/* lotes e gramados: manchas que crescem ate fechar (celulas de 2 px) */
function buildGround(bx,by,w,h,thr,col){
  for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
    const wx=(bx+x)>>1,wy=(by+y)>>1,k=H(wx*5+7,wy*3+1);
    let n=vn(wx,wy,5)*.72+H(wx+31,wy+17)*.28;n=(n-.5)*1.35+.5;
    const t=q(.05+.9*Math.max(0,Math.min(1,n))),c=k<.08?14:k<.35?13:12;
    for(let dy=0;dy<2&&y+dy<h;dy++)for(let dx=0;dx<2&&x+dx<w;dx++){const i=(y+dy)*w+x+dx;thr[i]=t;col[i]=c;}
  }
}
/* ruas e calcadas */
function buildRoads(bx,by,w,h,thr,col,wash){
  const rs=roads.filter(r=>r.x-8<bx+w&&r.x+r.w+8>bx&&r.y-8<by+h&&r.y+r.h+8>by);
  const set=(x,y,t,c,ws)=>{const i=(y-by)*w+x-bx;thr[i]=t;col[i]=c;wash[i]=ws;};
  const each=(x0,y0,x1,y1,fn)=>{for(let y=Math.max(by,y0);y<Math.min(by+h,y1);y++)for(let x=Math.max(bx,x0);x<Math.min(bx+w,x1);x++)fn(x,y);};
  /* calcadas primeiro: o asfalto, desenhado depois, fica por cima nos cantos */
  for(const r of rs){
    const side=(x0,y0,x1,y1,edge)=>each(x0,y0,x1,y1,(x,y)=>{
      if((r.vert?x:y)===edge){set(x,y,q(.3),11,0);return;}
      const n=vn(x>>1,y>>1,4)*.7+H((x>>1)+5,(y>>1)+9)*.3;
      set(x,y,q(.05+.9*n),H(x>>1,(y>>1)+77)<.3?10:9,0);
    });
    if(r.vert){side(r.x-8,r.y,r.x,r.y+r.h,r.x-1);side(r.x+r.w,r.y,r.x+r.w+8,r.y+r.h,r.x+r.w);}
    else{side(r.x,r.y-8,r.x+r.w,r.y,r.y-1);side(r.x,r.y+r.h,r.x+r.w,r.y+r.h+8,r.y+r.h);}
  }
  const inter=cityInter.filter(i=>i.x<bx+w&&i.x+i.w>bx&&i.y<by+h&&i.y+i.h>by);
  for(const r of rs){
    const W=r.vert?r.w:r.h;
    each(r.x,r.y,r.x+r.w,r.y+r.h,(x,y)=>{
      const along=r.vert?y:x,v=r.vert?x-r.x:y-r.y,across=r.vert?x:y;
      const k=H(x*3+11,y*5+3),k2=H(x*7+1,y*13+5);
      let t=9,c=0;
      if(k<.2){t=.05+(k/.2)*.45;c=k2<.35?1:2;}                                  // po fino
      if(!inter.some(i=>x>=i.x&&x<i.x+i.w&&y>=i.y&&y<i.y+i.h)){             // cruzamento: so o po, para as faixas aparecerem
        const n=vn(along/3.2,across,7)*.75+vn(along,across,3)*.25;              // veios do vento
        if(n>.7){const t2=.35+Math.max(0,Math.min(1,(.86-n)/.16))*.4;if(t2<t){t=t2;c=n>.75?3:4;}}
        const e=Math.min(v,W-1-v),dens=Math.pow(1-e/(W/2),2.4),r3=dens>.05?(vn(x,y,5)*.6+H(x+3,y+91)*.4)/(dens*.95):1;   // neve junta nas bordas
        if(r3<1){const t3=.05+.95*r3;if(t3<t){t=t3;c=k2>.5?5:6;}}
        const a=3+Math.floor(H(along>>3,(v<W/2?r.x+11:r.y+29))*4);              // monte encostado no meio-fio, engrossa com o nivel
        if(e<a){const t4=.25+.7*(e+1)/a;t=Math.min(t,t4);c=e===a-1?8:7;}
      }
      set(x,y,t>1?NEVER:q(t),c,1);
    });
  }
}
function paint(b,step){
  const L=step/STEPS,lim=Math.round(L*200),{w,h,thr,col,wash}=b;
  const img=b.img,px=new Uint32Array(img.data.buffer),ws=abgr(222,232,244,.2*Math.min(1,L*1.5));
  for(let i=0;i<px.length;i++){
    let c=0;
    if(thr[i]<=lim){
      let ci=col[i];
      if(ci>=12&&ci<=14&&i+2*w<px.length&&thr[i+2*w]>lim)ci=15;   // beira de baixo da mancha no gramado
      c=PAL[ci];
    } else if(wash&&wash[i])c=ws;
    px[i]=c;
  }
  b.cv.getContext('2d').putImageData(img,0,0);b.step=step;
}
function block(name,cx,cy){
  const bx=cx*SZ,by=cy*SZ,w=Math.min(SZ,WW-bx),h=Math.min(SZ,WH-by);if(w<=0||h<=0)return null;
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const b={cv,w,h,step:-1,thr:new Uint8Array(w*h).fill(NEVER),col:new Uint8Array(w*h),wash:name==='rua'?new Uint8Array(w*h):null,img:cv.getContext('2d').createImageData(w,h)};
  if(name==='rua')buildRoads(bx,by,w,h,b.thr,b.col,b.wash);else buildGround(bx,by,w,h,b.thr,b.col);
  return b;
}
function flush(){for(const n in CACHE){for(const b of CACHE[n].values())b.cv.width=0;CACHE[n].clear();}sig='';}
function draw(name,vx0,vy0,vx1,vy1){
  if(selectedMap!=='city'||WX.snow<.05){if(sig)flush();return;}
  const s=WW+'|'+WH+'|'+(window.WX_SEED|0)+'|'+roads.length+'|'+(roads[0]?roads[0].x+','+roads[0].y:'');
  if(s!==sig){flush();sig=s;}
  const x0=Math.max(0,vx0),y0=Math.max(0,vy0),x1=Math.min(WW,vx1),y1=Math.min(WH,vy1);if(x1<=x0||y1<=y0)return;
  const m=CACHE[name],step=Math.max(1,Math.round(WX.snow*STEPS));
  const c0=Math.floor(x0/SZ),c1=Math.floor((x1-1)/SZ),r0=Math.floor(y0/SZ),r1=Math.floor((y1-1)/SZ),max=Math.max(32,(c1-c0+3)*(r1-r0+3));
  let velhos=1;
  const keep=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
  for(let cy=r0;cy<=r1;cy++)for(let cx=c0;cx<=c1;cx++){
    const k=cx*4096+cy;let b=m.get(k);
    if(b)m.delete(k);
    else{
      b=block(name,cx,cy);if(!b)continue;
      while(m.size>=max+12){const old=m.keys().next().value;m.get(old).cv.width=0;m.delete(old);}
    }
    m.set(k,b);
    if(b.step<0)paint(b,step);else if(b.step!==step&&velhos>0){velhos--;paint(b,step);}
    ctx.drawImage(b.cv,cx*SZ,cy*SZ);
  }
  ctx.imageSmoothingEnabled=keep;
  /* adianta um bloco vizinho por quadro, para o bloco novo nao ser montado de uma vez quando entra na tela (andando de carro) */
  if(velhos>0)for(let cy=Math.max(0,r0-1);cy<=Math.min(r1+1,Math.floor((WH-1)/SZ));cy++)for(let cx=Math.max(0,c0-1);cx<=Math.min(c1+1,Math.floor((WW-1)/SZ));cx++){
    const k=cx*4096+cy;if(m.has(k)||m.size>=max+12)continue;
    const b=block(name,cx,cy);if(b){paint(b,step);m.set(k,b);}
    return;
  }
}
window.citySnowGround=(a,b,c,d)=>draw('chao',a,b,c,d);
window.citySnowRoads=(a,b,c,d)=>draw('rua',a,b,c,d);
})();
