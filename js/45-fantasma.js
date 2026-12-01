/* ============ FANTASMA: AS TRES ENTIDADES (so o desenho e o sorteio; a mecanica fica no arquivo 13) ============
   Cada casa assombrada tem uma das tres, fixa pela construcao (semente do mundo + posicao): host, convidado e save carregado veem a mesma.
     0 A Velada      luto preto, veu, rosto de louca rachada, vela
     1 A Costureira  vestido remendado, rosto costurado, tesoura grande
     2 A Cinzenta    corpo de cinza com brasas nas rachaduras
   Altura e proporcao do personagem (pes em y=0, cabeca por volta de y=-17), vista de cima do jogo, 8 direcoes (ela olha para quem a ve).
   A direcao sai da posicao de quem ela encara, entao nao vai nada novo no pacote do multiplayer.
   Luz: realce a noroeste e sombra a sudeste em qualquer direcao (o desenho vira, a luz nao). Animacao calculada pelo relogio T, sem sorteio por quadro. */
function ghKind(b){return Math.floor(ghHash(b,3)*3)%3;}
/* pose a partir do angulo, com os mesmos cortes do corpo do personagem: back = de costas, front = de frente, ex = lado (-1, 0, 1) */
function ghPose(face){
  const fx=Math.cos(face),fy=Math.sin(face),back=fy<-.5,front=fy>.2,ex=fx>.45?1:(fx<-.45?-1:0);
  return {back,ex,side:!back&&!front&&ex!==0};   // side: de perfil
}
function ghOval(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,6.283);ctx.fill();}
/* linhas de pixels: [y, x inicial, largura]; luz na borda esquerda, sombra na direita */
function ghRows(rows,base,luz,sombra){
  for(const [y,x,w] of rows){R(x,y,w,1,base);R(x,y,1,1,luz);R(x+w-1,y,1,1,sombra);if(w>6)R(x+w-2,y,1,1,sombra);}
}

/* ---------- A VELADA ---------- */
function ghVelada(p,t){
  const K='#100c17',D='#07050b',L='#3d3452',M='#1d1727',PELE='#e6e0d0',PS='#a9a399',PL='#f6f2e6';
  const {back,ex,side}=p;
  const luz=Math.sin(t*11)*.5+Math.sin(t*5.3)*.5;                       // chama tremulando
  const cx=side?ex*6:(ex?ex*2:0);                                       // onde a vela fica
  ghOval(back?0:cx,back?-4:-4,9+(luz>.3?1:0),7,'rgba(255,178,80,'+(back?.10:.13)+')');   // halo da vela (de costas vaza pelos lados)
  const up=Math.sin(t*1.9)>.4?-1:0;                                     // flutua: o corpo sobe 1 px, a sombra fica
  ctx.translate(0,up);
  // saia em sino ate o chao (nao mostra os pes)
  ghRows([[-8,-4,8],[-7,-4,8],[-6,-4,8],[-5,-5,10],[-4,-5,10],[-3,-5,10],[-2,-5,10],[-1,-6,12],[0,-6,12],[1,-6,12],[2,-5,10]],K,L,D);
  R(-3,-4,1,6,M);R(2,-3,1,5,D);R(0,-2,1,4,M);                            // dobras
  for(const x of [-5,-2,1,4])R(x,3,1,1,D);                               // barra desfiada
  // maos e vela (na frente do corpo)
  const vela=(x,y)=>{
    R(x,y,1,3,'#d8cfa8');R(x,y,1,1,'#f4ecc8');
    const h=luz>0?2:1;R(x,y-h,1,h,'#ffb030');R(x,y-1,1,1,'#fff2b0');if(luz>.55)R(x+(Math.sin(t*7)>0?1:-1),y-2,1,1,'#ff7a18');
  };
  // veu: cobre a cabeca e os ombros e cai nos lados
  if(back){
    ctx.translate(0,1);
    ghRows([[-18,-2,4],[-17,-3,6],[-16,-4,8],[-15,-4,8],[-14,-4,8],[-13,-4,8],[-12,-4,8],[-11,-4,8],[-10,-4,8],[-9,-5,10],[-8,-5,10],[-7,-5,10],[-6,-4,8],[-5,-3,6],[-4,-3,6],[-3,-2,4]],M,L,D);
    R(-1,-16,1,13,K);R(2,-13,1,9,K);R(-2,-17,2,1,L);
    for(const [x,y] of [[-3,-12],[1,-10],[-2,-7],[2,-6],[0,-4],[-3,-5],[1,-14]])R(x,y,1,1,L);      // renda
    if(ex){R(ex>0?5:-6,-6,1,2,'#d8cfa8');R(ex>0?5:-6,-8,1,2,'#ffb030');}                            // vela aparecendo de lado
    return;
  }
  ctx.translate(0,1);
  ghRows([[-18,-2,4],[-17,-3,6],[-16,-4,8]],K,L,D);
  if(side){
    const m=ex,Q=(x,y,w,h,c)=>R(m>0?x:-x-w,y,w,h,c);                    // desenha olhando para a direita e espelha
    Q(-4,-15,5,6,K);Q(-5,-13,1,7,K);Q(-4,-9,4,3,M);
    Q(1,-15,3,6,PELE);Q(1,-10,2,1,PS);Q(4,-12,1,1,PS);                   // rosto de louca de perfil, nariz
    Q(1,-15,3,1,K);Q(2,-13,1,2,'#000');Q(3,-10,1,1,'#14060a');           // olho e boca
    Q(1,-14,1,1,'#3a2a30');Q(2,-11,1,2,'#6a6068');                       // rachadura e lagrima
    R(m>0?-4:3,-15,1,9,m>0?L:D);
    ctx.translate(0,-1);Q(1,-8,4,2,M);Q(5,-6,1,2,PELE);vela(cx,-7);         // braco estendido com a vela
  }else{
    const o=ex;                                                          // 3/4: o rosto anda 1 px para o lado
    R(-5,-15,2,8,K);R(3,-15,2,8,K);R(-5,-15,1,8,L);R(4,-15,1,8,D);
    R(-3+o,-15,6,5,PELE);R(-2+o,-10,4,1,PELE);
    R(-3+o,-15,1,4,PL);R(2+o,-14,1,4,PS);R(-2+o,-10,4,1,PS);
    R(-2+o,-13,1,2,'#000');R(1+o,-13,1,2,'#000');                        // orbitas
    R(-1+o,-11,2,2,'#14060a');                                           // boca aberta
    R(1+o,-15,1,1,'#3a2a30');R(2+o,-14,1,1,'#3a2a30');R(1+o,-14,1,1,'#7a6a70');   // rachadura
    R(-2+o,-11,1,2,'#6a6068');                                           // lagrima
    R(-4,-15,8,1,K);R(-3+o,-15,1,1,K);
    ctx.translate(0,-1);                                                  // maos e vela na altura do corpo
    R(-4,-9,2,2,M);R(2,-9,2,2,M);
    R(-4+o,-7,2,2,M);R(2+o,-7,2,2,M);                                    // mangas fechando na frente
    R(cx-2,-4,1,1,PELE);R(cx-1,-3,3,1,PELE);R(cx+1,-4,1,1,PS);           // maos em concha
    vela(cx,-5);                                                         // chama abaixo do queixo, sem cobrir o rosto
  }
}

/* ---------- A COSTUREIRA ---------- */
function ghTesoura(x,y,dx,dy,aberta){
  // pivo em (x,y); (dx,dy) = direcao das laminas na grade; aberta: as pontas se afastam
  const nx=dy?1:0,ny=dy?0:1;                                             // lado em que as laminas se abrem
  for(let i=1;i<=6;i++){
    const o=aberta?Math.min(2,Math.floor((i+1)/3)):0;
    R(x+dx*i-nx*o,y+dy*i-ny*o,1,1,i>4?'#eef4f8':'#aab4bc');
    R(x+dx*i+nx*(o+1),y+dy*i+ny*(o+1),1,1,i>5?'#aab4bc':'#6a747c');
  }
  R(x,y,2,1,'#3a4046');
  for(const s of [-2,2]){const hx=x-dx*2+nx*s,hy=y-dy*2+ny*s;R(hx,hy,2,2,'#4a5056');R(hx,hy,1,1,'#8a949c');}   // aneis do cabo
}
function ghCostureira(p,t){
  const A='#573848',AL='#7a5266',AS='#372230',B='#7a5832',C='#5e6436',P='#c2a488',PL='#ddc7a6',PS='#8a6e58',H='#2a1b0a',HL='#4a3216',N='#150a08';
  const {back,ex,side}=p;
  const abre=(t%2.6)<2.1;                                                // a tesoura fecha de vez em quando
  const tw=(t%3.7)>3.45?1:0;                                             // a cabeca da um tranco
  // linhas soltas arrastando no chao
  for(const [x,y,c] of [[-8,3,'#b02a22'],[-9,3,'#b02a22'],[-10,2,'#b02a22'],[-6,4,'#b02a22'],[6,3,'#e0d0b0'],[7,4,'#e0d0b0'],[8,4,'#e0d0b0'],[3,5,'#b02a22'],[-3,5,'#e0d0b0']])R(x,y,1,1,c);
  // pernas finas e descalcas
  if(side){R(-1,0,2,3,P);R(1,1,2,2,PS);R(ex>0?1:-3,2,2,1,P);}
  else{R(-3,0,2,3,P);R(1,0,2,3,PS);R(-3,2,2,1,PL);}
  // tesoura carregada atras do corpo quando de costas
  const mao=back?-1:1;                                                   // mao direita dela: de frente fica a direita da tela, de costas a esquerda
  // vestido remendado (barra irregular)
  ghRows([[-8,-4,8],[-7,-4,8],[-6,-4,8],[-5,-4,8],[-4,-4,8],[-3,-5,10],[-2,-5,10],[-1,-5,10],[0,-5,10]],A,AL,AS);
  R(-5,1,2,1,AS);R(-1,1,3,1,AS);R(4,1,1,1,AS);
  if(back){R(-3,-7,3,3,C);R(0,-3,3,3,B);R(0,-8,1,7,AS);for(const y of [-7,-5,-3,-1])R(-1,y,3,1,'#e0d0b0');}
  else{R(-4,-3,3,3,B);R(1,-6,3,3,C);R(-4,-3,3,1,Sh(B,.2));R(1,-6,3,1,Sh(C,.2));
    const o=side?ex*3:ex;for(const [x,y] of [[0,-6],[0,-4],[0,-2],[-1,0]])R(x+o,y,1,1,'#e0d0b0');   // pontos grossos
    R(-3,-4,1,1,'#e0d0b0');R(2,-8,1,1,'#e0d0b0');}
  // bracos nus
  if(side){const m=ex,Q=(x,y,w,h,c)=>R(m>0?x:-x-w,y,w,h,c);Q(0,-8,3,2,A);Q(2,-7,2,2,P);Q(4,-6,1,2,PS);}
  else{R(-5,-8,1,6,P);R(-5,-2,1,2,PL);R(4,-8,1,5,PS);R(-5,-8,1,1,AL);R(4,-8,1,1,AS);if(back)R(4,-3,1,2,P);}
  ctx.translate(tw*(ex||1),1);
  // cabeca (1 px mais baixa: fica da altura do personagem)
  if(back){
    ghRows([[-17,-3,6],[-16,-4,8],[-15,-5,10],[-14,-5,10],[-13,-5,10],[-12,-5,10],[-11,-5,9],[-10,-4,8],[-9,-4,7],[-8,-4,5],[-7,-4,3]],H,HL,N);
    for(const [x,y,h] of [[-2,-15,6],[1,-14,4],[3,-16,3],[-4,-12,4]])R(x,y,1,h,HL);
    R(-1,-10,1,1,'#b02a22');R(0,-11,1,1,'#b02a22');                       // linha presa no cabelo
  }else if(side){
    const m=ex,Q=(x,y,w,h,c)=>R(m>0?x:-x-w,y,w,h,c);
    Q(-3,-17,6,2,H);Q(-5,-15,5,7,H);Q(-4,-8,3,2,H);Q(-5,-9,1,3,H);
    Q(0,-15,4,6,P);Q(0,-15,4,1,H);Q(0,-14,1,2,H);Q(4,-12,1,1,PS);Q(0,-9,3,1,PS);
    Q(2,-13,2,2,'#f4e8d2');Q(3,-12,1,1,'#000');                           // olho arregalado
    Q(1,-10,3,1,'#4a1c16');Q(2,-11,1,3,N);                                // boca costurada
    Q(1,-14,2,1,'#9a6456');
    R(-3,-17,3,1,HL);
  }else{
    const o=ex;
    R(-4,-17,8,3,H);R(-3,-18,5,1,H);R(-5,-14,2,9,H);R(3,-14,2,6,H);R(-5,-5,1,2,H);   // cabelo desgrenhado, mais comprido de um lado
    R(-3,-17,3,1,HL);R(-5,-14,1,5,HL);R(4,-12,1,2,N);
    R(-3+o,-14,6,5,P);R(-2+o,-9,4,1,P);
    R(-3+o,-14,1,4,PL);R(2+o,-13,1,4,PS);
    R(1+o,-14,2,2,'#9a6456');R(1+o,-14,1,1,'#b87a68');                     // retalho na testa
    R(-3+o,-13,2,2,'#f4e8d2');R(-2+o,-12,1,1,'#000');                      // olho aberto
    R(1+o,-12,2,1,N);R(1+o,-13,1,1,PS);                                   // olho costurado
    R(-2+o,-10,5,1,'#6a1c16');for(const x of [-1,1])R(x+o,-11,1,3,N);       // boca costurada
    R(-1+o,-11,3,1,P);                                                   // pele entre os olhos e a boca
    R(-4,-15,8,1,H);R(-3+o,-14,1,1,H);
  }
  ctx.translate(-tw*(ex||1),-1);
  // tesoura grande na mao
  if(side)ghTesoura(ex*5,-5,ex,0,abre);
  else{
    const hx=mao>0?7:-8;
    ghTesoura(hx,-4,0,1,abre);
    R(mao>0?5:-6,-4,2,2,P);                                               // mao no cabo
  }
}

/* ---------- A CINZENTA ---------- */
function ghMix(a,b,k){const pa=parseInt(a.slice(1),16),pb=parseInt(b.slice(1),16),f=s=>Math.round(((pa>>s)&255)*(1-k)+((pb>>s)&255)*k);return 'rgb('+f(16)+','+f(8)+','+f(0)+')';}
function ghCinzenta(p,t){
  const K='#3a3533',L='#6a625e',S='#1b1715';
  const {back,ex,side}=p;
  const calor=.5+.5*Math.sin(t*2.3),B=ghMix('#a83a08','#ff8a20',calor),Q2=ghMix('#e0580c','#ffd060',calor);
  ghOval(0,-4,10+calor,11+calor,'rgba(255,110,20,'+(.09+.08*calor).toFixed(3)+')');   // calor em volta
  for(const [x,y] of [[-7,3],[-5,4],[6,2],[8,3],[4,5],[-9,1]])R(x,y,1,1,'#8a827c');   // cinza no chao
  const r=calor>.75?1:0;                                                 // respira: o tronco afunda 1 px
  // pernas finas
  if(side){const m=ex,Q=(x,y,w,h,c)=>R(m>0?x:-x-w,y,w,h,c);Q(-3,-2,2,5,S);Q(0,-2,2,4,K);Q(1,2,3,1,K);Q(-3,2,2,1,S);Q(0,0,1,2,B);}
  else{R(-3,-2,2,5,K);R(1,-2,2,5,S);R(-4,2,3,1,K);R(1,2,3,1,S);R(-3,-2,1,4,L);R(-2,0,1,2,B);R(2,1,1,1,B);}
  ctx.translate(0,r);
  if(side){
    const m=ex,Q=(x,y,w,h,c)=>R(m>0?x:-x-w,y,w,h,c);
    Q(-3,-5,5,3,K);Q(-4,-9,7,4,K);Q(-3,-10,6,1,K);                        // tronco curvado para a frente
    Q(-4,-9,2,4,S);R(m>0?-3:2,-10,1,1,L);R(m>0?1:-2,-10,1,2,L);
    Q(-2,-9,1,3,B);Q(-1,-6,2,1,B);Q(-3,-4,1,2,B);Q(-1,-8,1,1,Q2);
    Q(1,-8,2,3,K);Q(2,-5,2,3,S);Q(3,-2,2,2,K);Q(5,-1,1,2,S);Q(4,0,1,2,S);   // braco comprido na frente, garras
    Q(2,-6,1,2,B);
    ctx.translate(0,1);
    Q(-1,-16,5,6,K);Q(0,-17,3,1,K);R(m>0?-1:-3,-16,1,5,L);R(m>0?0:-3,-17,3,1,L);
    Q(2,-14,2,1,Q2);Q(2,-12,2,1,B);Q(3,-11,1,1,'#ffe080');Q(4,-13,1,2,K);   // olho e boca em brasa
    Q(0,-16,1,3,B);Q(-2,-15,1,2,S);Q(-2,-18,1,2,K);Q(1,-18,1,1,S);
    ctx.translate(0,-1);
  }else{
    R(-4,-9,8,7,K);R(-5,-9,10,2,K);R(-4,-9,1,6,L);R(3,-8,1,6,S);R(-5,-9,4,1,L);R(1,-9,4,1,S);
    R(-7,-8,2,4,K);R(-7,-4,2,4,K);R(-7,-8,1,7,L);R(5,-8,2,4,S);R(5,-4,2,4,S);   // bracos longos
    for(const x of [-8,-6])R(x,0,1,2,S);for(const x of [5,7])R(x,0,1,2,S);        // garras
    R(-6,-5,1,2,B);R(6,-3,1,2,B);
    if(back){
      R(0,-9,1,7,B);R(0,-7,1,2,Q2);R(-2,-7,2,1,B);R(1,-5,2,1,B);R(-3,-4,1,2,B);R(2,-8,1,2,B);   // espinha rachada
    }else{
      const o=ex;
      R(0+o,-8,1,3,B);R(1+o,-5,1,2,B);R(-3+o,-5,2,1,B);R(0+o,-7,1,1,Q2);R(-2+o,-3,1,1,B);
    }
    ctx.translate(0,1);
    R(-3,-16,6,7,K);R(-2,-17,4,1,K);R(-3,-16,1,6,L);R(-2,-17,3,1,L);R(2,-15,1,6,S);
    R(-4,-17,1,2,K);R(1,-19,1,2,S);R(-2,-18,1,1,K);R(3,-17,1,2,S);                  // topo queimado, em lascas
    if(back){R(0,-17,1,5,B);R(-2,-13,2,1,B);R(1,-12,1,2,B);}
    else{
      const o=ex;
      R(-2+o,-14,1,1,Q2);R(1+o,-14,1,1,Q2);R(-2+o,-13,1,1,B);R(1+o,-13,1,1,B);      // olhos em brasa
      R(-2+o,-11,4,1,B);R(-1+o,-10,2,1,'#ffe080');                                  // boca de forja
      R(0+o,-17,1,2,B);
    }
    ctx.translate(0,-1);
  }
  ctx.translate(0,-r);
  // fagulhas subindo
  for(let i=0;i<6;i++){const k=((t*.45+i*.173)%1),x=Math.round(((i*7)%15)-7+Math.sin(t*2+i*1.9)*1.5),y=Math.round(-2-k*22);R(x,y,1,1,k<.5?'#ffd060':(k<.8?'#ff8a20':'#9a3004'));}
}

const GH_DRAW=[ghVelada,ghCostureira,ghCinzenta];
/* Desenha a entidade com os pes em (x,y), olhando na direcao face */
function ghSprite(kind,x,y,face,t){
  ctx.save();ctx.translate(Math.round(x),Math.round(y));
  shadowBody(0,0,17,kind===2?4.6:4.2);                                    // mesma sombra do personagem
  GH_DRAW[kind](ghPose(face),t);
  ctx.restore();
}
/* Em cena: quem ela encara define a direcao. No ataque (a mecanica antiga ainda vale) ela vem de frente e cresce */
function drawGhostAt(b,gx,gy,kill,alvo){
  const kind=ghKind(b),face=kill?Math.PI/2:Math.atan2(alvo.y-gy,alvo.x-gx);
  const ga=ctx.globalAlpha;
  ctx.globalAlpha=ga*(!kill&&(T%4.3)>4.18?.6:1);                          // uma falha curta de vez em quando, sem piscar
  if(kill){ctx.save();ctx.translate(Math.round(gx),Math.round(gy));ctx.scale(2.2,2.2);ghSprite(kind,0,0,face,T);ctx.restore();}
  else ghSprite(kind,gx,gy,face,T);
  ctx.globalAlpha=ga;
}
/* Aparicoes dentro do predio b: a do proprio jogador ou, se ele nao ve nenhuma ali, a que um aliado esta vendo.
   frente=false desenha as que estao atras do jogador (mais ao norte); frente=true, as outras (ordem de profundidade). */
function ghostLayer(b,frente){
  const camada=(gy,kill)=>(kill||gy>P.y)===frente;
  if(GH.on&&GH.b===b){if(camada(GH.y,GH.kill>0))drawGhostAt(b,GH.x,GH.y,GH.kill>0,P);return;}
  for(const id in remotePlayers){
    const rp=remotePlayers[id],g=rp&&rp.gh;
    if(!g||rp.alive===false||g[0]!==(b.x|0)||g[1]!==(b.y|0)||!seeIn(b,g[2],g[3]))continue;   // parede esconde a do aliado como esconde pessoas
    if(camada(g[3],!!g[4]))drawGhostAt(b,g[2],g[3],!!g[4],rp);
  }
}
