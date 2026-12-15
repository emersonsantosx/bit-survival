/* ============ ESTATUAS COM MATERIAL DE VERDADE (pracas da cidade, desenho 6) ============
   Estatua real e de um material so: bronze escuro com azinhavre, pedra cinza, marmore branco, pedra-sabao. Aqui cada figura e desenhada em
   tons de cinza (5 niveis de luz) e depois pintada com a rampa do material: o contorno do desenho vira volume (luz vem de cima e da esquerda).
   Marcas de tempo: azinhavre no bronze, musgo e manchas na pedra, rachaduras nas danificadas.
   Grandes (js/62, santoSprite): so ganham material e pedestal. Pequenas (estatuaSprite): bustos com livro ou pergaminho, gatos e tres danificadas.
   Nada daqui sorteia: tudo sai de hash da posicao e do indice, igual no anfitriao e no convidado. */
(function(){
const hsh=(x,y,k)=>(((x*73856093)^(y*19349663)^((k||0)*83492791))>>>0)%1000/1000;
/* rampas do escuro ao claro; verde = azinhavre ou musgo; base = pedestal que combina */
const MATS={
  bronze:{r:['#140e09','#2a1d13','#45301e','#654a2e','#8a6c42'],verd:.5,g:['#26443a','#3f7360','#6ea58c'],moss:0,base:'granito'},
  bronzeNovo:{r:['#1e140c','#3a2816','#604224','#8c6130','#bd8f48'],verd:.12,g:['#26443a','#3f7360','#6ea58c'],moss:0,base:'granito'},
  pedra:{r:['#2e3034','#505358','#777a80','#9fa2a8','#c6c8cc'],verd:0,g:['#3a5a2c','#587c3c','#7ea050'],moss:.22,base:'granito'},
  marmore:{r:['#6c7078','#9ea2aa','#c4c8d0','#e2e5ea','#f7f8fa'],verd:0,g:['#4a6a3a','#6a8a4c','#88a864'],moss:.05,base:'marmore'},
  sabao:{r:['#4a524a','#6e786d','#939e91','#b6c2b2','#d8e2d4'],verd:0,g:['#3a5a2c','#587c3c','#7ea050'],moss:.1,base:'calcario'},
  velha:{r:['#2e3034','#4f5257','#74777d','#9a9da3','#bfc1c5'],verd:0,g:['#34562a','#527a38','#78a04c'],moss:.4,base:'granito'},
  marmoreVelho:{r:['#666a72','#979ba3','#bcc0c8','#d8dbe0','#eceef1'],verd:0,g:['#34562a','#527a38','#78a04c'],moss:.3,base:'marmore'}
};
const BASES={
  granito:{top:'#a2a4a8',front:'#7a7c82',side:'#5a5c62',line:'#3c3d42',hi:'#c0c2c6'},
  marmore:{top:'#e6e8ec',front:'#c6c9d0',side:'#a2a6ae',line:'#7e828c',hi:'#f8f9fb'},
  calcario:{top:'#d8d2be',front:'#b8b29e',side:'#948e7c',line:'#6c6756',hi:'#eae5d4'}
};
const hex=c=>[1,3,5].map(i=>parseInt(c.substr(i,2),16));
function estatuaBase(v){return BASES[(MATS[SANTO_MAT[v|0]]||MATS.pedra).base];}
const SANTO_MAT=['sabao','bronzeNovo','marmore','bronze'];   // grandes (js/62): 0 Jesus em pedra-sabao, 1 crucifixo em bronze, 2 Nossa Senhora em marmore, 3 anjo em bronze com azinhavre

/* pinta a figura (cinzas) com a rampa do material; o canal alfa nao muda */
function estatuaMaterial(cv,mat,seed,rachaduras){
  const m=typeof mat==='string'?MATS[mat]:mat,W=cv.width,H=cv.height,c=cv.getContext('2d'),im=c.getImageData(0,0,W,H),d=im.data,s=seed|0;
  const A=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&d[(y*W+x)*4+3]>120;
  const lv=new Int8Array(W*H).fill(-1);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    if(!A(x,y))continue;const i=(y*W+x)*4,lum=.3*d[i]+.59*d[i+1]+.11*d[i+2];
    let l=lum<75?0:lum<115?1:lum<155?2:lum<200?3:4;
    if(!A(x+1,y))l--;if(!A(x,y-1))l++;                 // luz de cima e da esquerda: borda direita escurece, topo clareia
    lv[y*W+x]=Math.max(0,Math.min(4,l));
  }
  const rg=m.r.map(hex),gg=m.g.map(hex);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let l=lv[y*W+x];if(l<0)continue;
    const h1=hsh(x,y,s),h2=hsh(x,y,s+7);
    let col=rg[l];
    if(m.verd){const hb=hsh(x>>1,y>>1,s+5),vein=hsh(x,0,s+9)<.22?1.7:1,p=m.verd*.7*(.25+.75*y/H)*vein*(l<4?1:.3);if(hb<p)col=gg[Math.min(2,Math.max(0,l-(h1<.3?1:0)))];}   // azinhavre em manchas e escorrido (nao ponto solto)
    const hm=hsh(x>>1,y>>1,s+11);
    if(m.moss&&!A(x,y-1)&&hm<m.moss*2)col=gg[1+(h1<.5?1:0)];
    else if(m.moss&&y>H*.7&&hm<m.moss*.8)col=gg[0+(h1<.5?1:0)];
    if(m.moss===0&&m.verd===0&&hsh(x,0,s+3)<.1&&y>H*.3&&l>0)col=rg[l-1];     // manchas de chuva escorrendo
    const i=(y*W+x)*4;d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2];d[i+3]=255;
  }
  if(rachaduras){   // linhas escuras em zigue-zague, de cima para baixo, so por cima da figura
    const dk=rg[0];
    for(let n=0;n<rachaduras;n++){
      let x=4+Math.floor(hsh(n,s,41)*(W-8)),y=Math.floor(H*.1+hsh(n,s,43)*H*.3);
      for(let k=0;k<14&&A(x,y);k++){const i=(y*W+x)*4;d[i]=dk[0];d[i+1]=dk[1];d[i+2]=dk[2];y++;if(hsh(x,y,s+n)<.5)x+=hsh(y,x,s)<.5?-1:1;}
    }
  }
  c.putImageData(im,0,0);
}

/* ---------- pequenas: 28 x 46, (x,y) = meio da base sul ---------- */
const W=28,H=46;
const G=['#202020','#5a5a5a','#808080','#b0b0b0','#e8e8e8'];
const mk=()=>{const cv=document.createElement('canvas');cv.width=W;cv.height=H;return cv;};
function pedestal(p,B,tombada){
  p(3,40,22,2,B.top);p(3,40,22,1,B.hi);p(3,42,22,4,B.front);p(21,42,4,4,B.side);p(3,45,22,1,B.line);        // degrau de baixo
  p(7,26,14,2,B.top);p(7,26,14,1,B.hi);p(7,28,14,12,B.front);p(18,28,3,12,B.side);p(7,39,14,1,B.line);         // coluna
  p(10,32,8,4,B.line);p(11,33,6,1,B.hi);p(11,35,4,1,B.side);                                                // placa com inscricao
}
function figBustoA(q,dano){       // careca, barba longa e livro
  for(let y=17;y<26;y++){const hw=5+Math.round((y-17)*.95);q(14-hw,y,hw*2,1,G[3]);q(14+hw-2,y,2,1,G[2]);}
  q(10,18,1,1,G[2]);q(11,19,1,1,G[2]);q(12,20,1,2,G[2]);
  const hd=[4,6,8,8,8,8,8,8,6,4];for(let i=0;i<10;i++)q(14-hd[i]/2,4+i,hd[i],1,G[3]);
  q(12,5,4,1,G[4]);q(9,7,1,4,G[1]);q(18,7,1,4,G[1]);q(11,8,2,1,G[0]);q(15,8,2,1,G[0]);q(11,7,2,1,G[1]);q(15,7,2,1,G[1]);q(14,9,1,2,G[2]);
  const bd=[8,8,7,6,5,4,2];for(let i=0;i<7;i++){const w=bd[i];q(14-Math.floor(w/2),11+i,w,1,G[1]);if(i%2)q(14-Math.floor(w/2)+1,11+i,1,1,G[2]);}
  q(13,11,2,1,G[0]);
  q(8,19,10,7,G[1]);q(8,19,1,7,G[0]);q(17,19,1,7,G[4]);q(8,19,10,1,G[3]);q(11,21,4,1,G[3]);q(12,23,2,1,G[2]);   // livro
  q(17,22,3,2,G[3]);q(17,22,3,1,G[4]);                                                                      // mao
  if(dano){q(14,3,6,6,'rgba(0,0,0,0)');}
}
function figBustoB(q){            // cabelo cacheado, barba curta e pergaminho
  for(let y=17;y<26;y++){const hw=5+Math.round((y-17)*.95);q(14-hw,y,hw*2,1,G[2]);q(14+hw-2,y,2,1,G[1]);}
  q(8,22,12,1,G[3]);q(9,20,2,1,G[3]);
  const hd=[4,6,8,8,8,8,8,8,6,4];for(let i=0;i<10;i++)q(14-hd[i]/2,4+i,hd[i],1,G[3]);
  q(10,3,8,4,G[1]);q(9,5,2,5,G[1]);q(17,5,2,5,G[1]);for(const [x,y] of [[11,4],[13,3],[16,4],[10,6],[17,7],[12,5],[15,5]])q(x,y,1,1,G[2]);
  q(11,8,2,1,G[0]);q(15,8,2,1,G[0]);q(14,9,1,2,G[2]);
  const bd=[6,5,4,2];for(let i=0;i<4;i++){const w=bd[i];q(14-w/2,11+i,w,1,G[1]);}q(13,11,2,1,G[0]);
  q(6,19,16,3,G[4]);q(6,19,16,1,G[3]);q(6,21,16,1,G[2]);q(5,19,2,3,G[3]);q(21,19,2,3,G[3]);q(5,20,1,1,G[1]);q(22,20,1,1,G[1]);   // rolo
  q(16,22,4,2,G[3]);q(16,22,4,1,G[4]);q(17,24,2,1,G[2]);
}
function figBustoC(q){            // coroa de louros, toga
  for(let y=17;y<26;y++){const hw=5+Math.round((y-17)*.95);q(14-hw,y,hw*2,1,G[4]);q(14+hw-2,y,2,1,G[3]);}
  for(let k=0;k<5;k++)q(9+k*2,19+k,1,6-k,G[2]);q(18,19,2,2,G[1]);q(19,20,1,1,G[3]);
  q(12,14,4,4,G[3]);
  const hd=[4,6,8,8,8,8,8,8,6,4];for(let i=0;i<10;i++)q(14-hd[i]/2,4+i,hd[i],1,G[4]);
  q(10,3,8,3,G[2]);q(9,5,2,3,G[2]);q(17,5,2,3,G[2]);q(12,2,4,2,G[2]);
  for(let x=9;x<19;x+=2){q(x,4,1,1,G[1]);q(x+1,5,1,1,G[0]);}
  q(11,8,2,1,G[0]);q(15,8,2,1,G[0]);q(14,9,1,2,G[3]);q(13,12,2,1,G[1]);
}
function figGato(q){              // gato sentado, de frente
  q(8,14,12,12,G[3]);q(7,17,14,9,G[3]);q(19,14,2,12,G[2]);q(20,20,1,6,G[1]);q(12,15,4,8,G[4]);
  q(9,21,3,5,G[2]);q(16,21,3,5,G[2]);q(13,22,2,4,G[1]);q(9,25,3,1,G[1]);q(16,25,3,1,G[1]);
  q(21,19,2,7,G[3]);q(22,14,2,6,G[3]);q(23,12,1,3,G[2]);q(22,19,1,7,G[1]);                                  // cauda
  const hd=[8,10,12,12,12,12,12,10,8];for(let i=0;i<9;i++)q(14-hd[i]/2,5+i,hd[i],1,G[3]);
  q(8,2,2,5,G[3]);q(9,1,2,2,G[3]);q(18,2,2,5,G[3]);q(17,1,2,2,G[3]);q(9,3,1,3,G[1]);q(18,3,1,3,G[1]);       // orelhas
  q(10,8,2,2,G[0]);q(16,8,2,2,G[0]);q(10,8,1,1,G[4]);q(16,8,1,1,G[4]);q(13,10,2,1,G[1]);q(13,11,2,1,G[2]);
  q(6,10,4,1,G[1]);q(18,10,4,1,G[1]);q(6,12,4,1,G[1]);q(18,12,4,1,G[1]);q(12,5,4,1,G[4]);
}
function figAnjoDanificado(q){    // anjo sem cabeca, uma asa quebrada, um braco so
  for(let y=11;y<26;y++){const hw=4+Math.round((y-11)*.22);q(14-hw,y,hw*2,1,G[3]);q(14+hw-2,y,2,1,G[2]);}
  for(let y=14;y<26;y+=3)q(11,y,1,3,G[2]);q(15,13,1,12,G[2]);q(13,18,1,7,G[2]);
  q(12,8,4,4,G[2]);q(12,7,1,1,G[1]);q(15,6,1,2,G[1]);q(13,8,1,1,G[0]);                                      // pescoco quebrado
  q(19,17,3,9,G[3]);q(21,17,1,9,G[1]);q(8,15,3,3,G[3]);q(8,15,1,3,G[1]);                                    // braco direito caido, toco do esquerdo
  q(19,7,2,14,G[2]);q(21,5,2,14,G[3]);q(23,6,2,12,G[2]);q(25,9,1,8,G[1]);q(21,4,1,1,G[4]);q(24,6,1,1,G[4]);  // asa inteira
  q(6,12,2,6,G[2]);q(5,15,2,3,G[3]);q(7,12,1,2,G[1]);                                                       // asa quebrada
  q(4,37,6,3,G[3]);q(5,36,4,1,G[3]);q(5,37,1,1,G[0]);q(8,37,1,1,G[0]);q(4,39,6,1,G[1]);                     // cabeca caida no degrau
}
function figBustoDanificado(q){
  figBustoA(q,false);
  for(let y=3;y<9;y++)q(16+Math.floor((y-3)*.9),y,12,1,'rgba(0,0,0,0)');                                    // lascado
  q(4,38,5,2,G[3]);q(5,37,3,1,G[3]);q(4,39,5,1,G[1]);                                                       // pedaco no degrau
}
function figDama(q){              // dama de manto sem os bracos
  for(let y=12;y<26;y++){const hw=3+Math.round((y-12)*.3);q(14-hw,y,hw*2,1,G[4]);q(14+hw-2,y,2,1,G[3]);}
  for(let k=0;k<5;k++)q(11+k,17+k*2,1,3,G[2]);q(15,13,1,12,G[2]);q(18,18,1,8,G[2]);
  q(8,12,3,4,G[3]);q(8,12,1,4,G[1]);q(17,12,3,3,G[3]);q(19,12,1,3,G[1]);                                   // tocos dos bracos
  q(12,10,4,3,G[3]);q(12,3,4,7,G[4]);q(11,4,1,5,G[3]);q(16,4,1,5,G[3]);q(13,2,2,2,G[3]);q(12,1,4,1,G[3]);   // cabeca com coque
  q(12,6,1,1,G[0]);q(15,6,1,1,G[0]);q(14,7,1,1,G[2]);q(14,9,1,1,G[1]);
  q(20,38,4,2,G[3]);q(19,37,2,1,G[3]);q(20,39,4,1,G[1]);                                                    // lasca no degrau
}
/* v: 0 busto A bronze, 1 busto B bronze, 2 busto C marmore, 3 gato bronze, 4 gato pedra, 5 anjo danificado, 6 busto danificado, 7 dama danificada */
const SP=[
  {f:figBustoA,m:'bronze'},{f:figBustoB,m:'bronzeNovo'},{f:figBustoC,m:'marmore'},{f:figGato,m:'bronze'},{f:figGato,m:'sabao'},
  {f:figAnjoDanificado,m:'velha',rach:3},{f:figBustoDanificado,m:'velha',rach:3},{f:figDama,m:'marmoreVelho',rach:2}
];
const cache=[];
function estatuaSprite(v){
  v=((v|0)%SP.length+SP.length)%SP.length;
  if(cache[v])return cache[v];
  const S=SP[v],fig=mk(),c=fig.getContext('2d'),q=(x,y,w,h,col)=>{if(col==='rgba(0,0,0,0)')c.clearRect(x,y,w,h);else{c.fillStyle=col;c.fillRect(x,y,w,h);}};
  S.f(q);
  estatuaMaterial(fig,S.m,v*13+5,S.rach||0);
  const out=mk(),o=out.getContext('2d'),p=(x,y,w,h,col)=>{o.fillStyle=col;o.fillRect(x,y,w,h);};
  pedestal(p,BASES[MATS[S.m].base]);
  if(S.rach)for(const [x,y] of [[8,28],[9,29],[10,30],[9,36],[17,34]])p(x,y,1,1,BASES[MATS[S.m].base].line);   // rachaduras na coluna
  p(8,24,12,3,'rgba(0,0,0,.16)');
  const src=fig.getContext('2d').getImageData(0,0,W,H).data,on=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&src[(y*W+x)*4+3]>120,ol=MATS[S.m].r[0];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!on(x,y)&&(on(x-1,y)||on(x+1,y)||on(x,y-1)||on(x,y+1)))p(x,y,1,1,ol);
  o.drawImage(fig,0,0);
  cache[v]=out;return out;
}
Object.assign(window,{estatuaSprite,estatuaMaterial,estatuaBase,ESTATUA_N:SP.length,ESTATUA_MATS:MATS,SANTO_MAT});
})();
