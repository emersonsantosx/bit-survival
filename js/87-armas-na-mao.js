/* ============ ARMAS NA MAO (biblia de arte: 1 pixel de arte = 1 unidade do mundo) ============
   Cada arma e desenhada pronta em duas poses: h (apontada para leste) e d (diagonal nordeste). As outras seis direcoes saem de giros de 90 graus e do
   espelho, que nao saem da grade. Nada e girado nem ampliado em fracao. Os sprites usam o tom base de cada material; a luz (alto e a esquerda, um tom)
   e o contorno suave (o mesmo dos animais) sao aplicados depois de girar, entao a luz nao roda junto com a mira. Cores: as comuns da biblia.
   madeira a b c d (escura -> clara) | metal h m n s w | vermelho r R | ouro y
   ancora = pixel do cabo que fica no canto de cima da mao; ponta = boca do cano ou ponta da arma. */
(function(){
const RAMPAS=[['#4a301b','#6a4a2c','#9a7448','#c89a5c'],['#2a2e34','#555a68','#6e7882','#b8c0c8','#f2f8fc'],['#8e1a14','#de3a2c'],['#e6c840']];
const LETRAS=['abcd','hmnsw','rR','y'];
const COR={};LETRAS.forEach((l,i)=>[...l].forEach((ch,j)=>COR[ch]=[RAMPAS[i],j]));
const PASSO=Math.PI/4;
/* diagonais: linhas na grade (mesmo jeito dos icones, pxLines) */
const L=(x0,y0,x1,y1,c)=>['l',x0,y0,x1,y1,c,0];
const G=(w,h,...ops)=>pxLines(w,h,ops);
const P_=(x,y,c)=>['r',x,y,1,1,c];
const S={
  pistol:{gap:2,
    h:{g:['nnnnnnn','mmmmmmh','bb.h...','bb.....'],a:[0,2],t:[6,0]},
    d:{g:G(7,7,L(1,4,5,0,'n'),L(2,4,6,0,'m'),L(1,5,0,6,'b'),L(2,5,1,6,'b'),P_(3,4,'h')),a:[0,4],t:[6,0]}},
  smg:{gap:3,
    h:{g:['..hhhhhh...','mmmmmmmmnnn','mm.b.h.....','...b.h.....'],a:[3,1],t:[10,1]},
    d:{g:G(10,10,L(1,7,8,0,'m'),L(2,7,9,0,'m'),L(1,6,4,3,'h'),P_(0,8,'m'),P_(1,8,'m'),L(3,7,2,8,'b'),L(5,5,7,7,'h')),a:[2,6],t:[9,0]}},
  shotgun:{gap:5,
    h:{g:['.....nnnnnnnnn','cccccmmmhhhhhh','bbb.a.cccc....'],a:[3,1],t:[13,0]},
    d:{g:G(12,12,L(0,10,3,7,'c'),L(1,10,4,7,'b'),L(4,7,11,0,'n'),L(4,8,11,1,'h'),L(6,7,8,5,'c'),P_(5,6,'m'),P_(4,9,'a')),a:[2,8],t:[11,0]}},
  rifle:{gap:5,
    h:{g:['......hhhhh......','...cc.mmmmnnnnnnn','cccccbmmccccc....','bb..a..h.........'],a:[4,2],t:[16,1]},
    d:{g:G(14,14,L(0,12,4,8,'c'),L(1,12,4,9,'b'),L(5,8,13,0,'n'),L(5,9,9,5,'c'),L(4,8,7,5,'m'),L(5,5,7,3,'h'),P_(5,10,'a'),P_(7,8,'h')),a:[3,9],t:[13,0]}},
  bow:{gap:4,
    h:{g:['cc.......','m.cc.....','m..cc....','m...cc...','m...cc...','Rccccbbnw','m...cc...','m...cc...','m..cc....','m.cc.....','cc.......'],a:[0,5],t:[8,5]},
    d:{g:G(10,10,L(1,0,5,0,'c'),L(5,1,8,3,'c'),L(8,4,9,8,'c'),L(2,1,4,1,'b'),L(5,2,7,4,'b'),L(8,5,8,7,'b'),L(1,1,9,9,'m'),L(4,5,8,1,'c'),P_(4,5,'R'),P_(6,3,'b'),P_(7,2,'b'),P_(9,0,'w'),P_(8,0,'n')),a:[4,5],t:[9,0]}},
  bat:{gap:4,
    h:{g:['a......cccccccc.','ahhhhcccccccccccc','a......cccccccc.'],a:[1,0],t:[16,1]},
    d:{g:G(13,13,L(0,11,1,12,'a'),L(1,11,4,8,'h'),L(5,7,12,0,'c'),L(5,8,12,1,'c'),L(7,4,11,0,'c')),a:[1,10],t:[12,0]}},
  /* machado e picareta ficam armados (levantados 45 graus acima da mira): h e o desenho na diagonal, d e o desenho em pe */
  axe:{gap:3,eixo:-PASSO,
    h:{g:['........hh..','.......mccn.','........ccns','.......ccnnss','......cc.nsss','.....cc...sw.','....cc.......','...cc........','..cc.........','.cc..........','cc...........','a............'],a:[2,8],t:[11,3]},
    d:{g:['mccn...','mccnss.','mccnsss','mccnsss','.ccnss.','.cc....','.cc....','.cc....','.cc....','.cc....','.cc....','.aa....'],a:[1,8],t:[5,0]}},
  pickaxe:{gap:3,eixo:-PASSO,
    h:{g:['.....nnnn....','........nnn..','..........mn.','........ccmnn','.......cc..nn','......cc....n','.....cc.....n','....cc......n','...cc........','..cc.........','.cc..........','aa...........'],a:[2,8],t:[12,6]},
    d:{g:['...nnnnn...','.nnnccnnnn.','nn..cc...nn','n...cc....n','....cc.....','....cc.....','....cc.....','....cc.....','....cc.....','....cc.....','....cc.....','....aa.....'],a:[4,8],t:[5,0]}},
  katana:{gap:4,
    h:{g:['........h..............','........hh.............','hhbhbhbhmyywwwwwwwwwww.','bhbhbhbhmyynnnnnnnnnnnw','........hh.............','........h..............'],a:[2,2],t:[22,3]},
    d:{g:G(17,17,L(9,7,16,0,'w'),L(9,8,16,1,'n'),L(7,9,8,8,'y'),L(8,9,8,9,'y'),L(4,8,8,12,'h'),L(0,16,5,11,'h'),L(1,16,6,11,'b'),P_(2,14,'b'),P_(3,14,'h'),P_(4,12,'b'),P_(5,12,'h')),a:[1,14],t:[16,0]}},
  spear:{gap:4,
    h:{g:['...............ss.....','..............sssss...','cccccccccccccRrnnnnnnw','..............mmmmm...','...............mm.....'],a:[4,2],t:[21,2]},
    d:{g:G(17,17,L(0,16,10,6,'c'),L(10,6,11,5,'R'),L(12,4,16,0,'n'),L(11,3,13,1,'s'),L(11,4,14,1,'s'),L(13,5,15,3,'m'),L(13,4,15,2,'m')),a:[3,13],t:[16,0]}},
  hoe:{gap:4,
    h:{g:['ccccccccccccmm','............mm','...........nss','...........nss','............ss'],a:[2,0],t:[13,3]},
    d:{g:G(14,14,L(0,13,10,3,'c'),L(1,13,11,3,'c'),L(11,2,12,2,'m'),L(10,3,13,6,'s'),L(11,3,13,5,'m')),a:[2,10],t:[12,5]}},
  fishingrod:{gap:4,
    h:{g:['aaacccccccccccccccw','...mm..............','...hh..............'],a:[0,0],t:[18,0]},
    d:{g:G(14,14,L(0,13,2,11,'a'),L(3,10,12,1,'c'),P_(13,0,'w'),['r',3,11,2,2,'m'],P_(4,12,'h')),a:[1,11],t:[13,0]}}
};
/* pecas de construcao: carregadas em pe, sem girar com a mira */
const CARGA={fence:1,gate:1,wall:1,door:1,floor:1,roof:1,mattress:1,log:1};
const cache={};
const api={luz:true,sprites:S,
  tem:w=>!!S[w],
  carga:w=>!!CARGA[w],
  /* indice 0..7: L, SE, S, SO, O, NO, N, NE */
  dir:a=>((Math.round(a/PASSO)%8)+8)%8,
  ang:a=>api.dir(a)*PASSO,
  limpar(){for(const k in cache)delete cache[k];},
  sprite(w,a,espelho){
    const d=api.dir(espelho?Math.PI-a:a),key=w+'|'+d+'|'+(espelho?1:0)+'|'+(api.luz?1:0);
    if(cache[key])return cache[key];
    const def=S[w];if(!def)return null;
    const base=d%2?def.d:def.h,giros=d%2?((d+1)/2)%4:d/2;
    const tr=(x,y)=>{x-=base.a[0];y-=base.a[1];for(let i=0;i<giros;i++){const t=x;x=-y;y=t;}return [espelho?-x:x,y];};
    const px=new Map();
    base.g.forEach((lin,y)=>{for(let x=0;x<lin.length;x++){const ch=lin[x];if(COR[ch]){const p=tr(x,y);px.set(p[0]+','+p[1],[p[0],p[1],ch]);}}});
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [x,y] of px.values()){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
    x0--;y0--;x1++;y1++;
    const cv=document.createElement('canvas');cv.width=x1-x0+1;cv.height=y1-y0+1;const g=cv.getContext('2d');
    const tem=(x,y)=>px.has(x+','+y);
    for(const [x,y,ch] of px.values()){
      const [rampa,i]=COR[ch];let t=i;
      if(api.luz){
        const claro=!tem(x,y-1)||!tem(x-1,y),escuro=!tem(x,y+1)||!tem(x+1,y);
        if(claro&&!escuro)t=Math.min(rampa.length-1,i+1);else if(escuro&&!claro)t=Math.max(0,i-1);
      }
      g.fillStyle=rampa[t];g.fillRect(x-x0,y-y0,1,1);
    }
    g.fillStyle='rgba(28,20,16,.53)';
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(!tem(x,y)&&(tem(x-1,y)||tem(x+1,y)||tem(x,y-1)||tem(x,y+1)))g.fillRect(x-x0,y-y0,1,1);
    const p=tr(base.t[0],base.t[1]);
    return cache[key]={cv,x0,y0,t:p,n:px.size};
  },
  /* maos (coordenadas do personagem): a da arma e a de apoio, sobre o eixo do desenho */
  maos(w,a,espelho){
    const q=api.ang(a),def=S[w],hx=Math.round(Math.cos(q)*5),hy=-6+Math.round(Math.sin(q)*3);
    const e=q+(def.eixo||0)*(espelho?-1:1);
    let gap=def.gap,oy=hy+Math.round(Math.sin(e)*gap);
    while(oy<-11&&gap>1){gap--;oy=hy+Math.round(Math.sin(e)*gap);}
    return {hx,hy,ox:hx+Math.round(Math.cos(e)*gap),oy:Math.max(-11,oy),q};
  },
  desenha(w,hx,hy,a,espelho){
    const s=api.sprite(w,a,espelho);if(!s)return false;
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(s.cv,hx-1+(espelho?1:0)+s.x0,hy-1+s.y0);ctx.restore();
    return true;
  },
  /* pixel da ponta (boca do cano, ponta da vara), em relacao a mao */
  ponta(w,hx,hy,a,espelho){const s=api.sprite(w,a,espelho);return s?[hx-1+(espelho?1:0)+s.t[0],hy-1+s.t[1]]:[hx,hy];}
};
window.ARMAS=api;
})();
