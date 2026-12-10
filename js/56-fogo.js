/* ============ FOGUEIRA: chamas, faiscas e fumaca ============
   As chamas sao linhas de 1 px por camada (vermelha por fora, laranja, amarela e o nucleo claro), afunilando para a ponta, que balanca mais que a base.
   Faiscas e fumaca ficam na lista `parts` com `fx` (1 faisca, 2 fumaca): NAO sofrem a gravidade das outras particulas (sangue, estilhacos), que
   as fazia subir 0,3 s e cair. Elas sobem freando (arrasto `dr`), balancam de lado (`sw`, `sf`) e esfriam: amarela, laranja, vermelha, some.
   Quem usa: drawCampfire (js/13, chamas), updateWorld (js/11, `fogoEmitir` e `fogoMover`), js/14 (`fogoDesenhar`, nos mesmos lugares das outras particulas).
   Nao entra no save nem na rede (so visual, cada aparelho sorteia as suas). */

/* uma lingua de fogo de baixo (base) para cima: largura w na parte mais larga, altura h, sway = quanto a ponta balanca (px) */
function fogoLingua(x,base,w,h,sway,fl,ph,cor){
  if(h<2)return;
  for(let r=0;r<h;r++){
    const k=r/(h-1);                                             // 0 base, 1 ponta
    const ww=Math.max(1,Math.round(w*Math.pow(1-k,.72)*Math.min(1,.62+k*4)));
    const off=Math.round(Math.sin(fl+ph+k*2.4)*sway*k*k);
    R(x+off-(ww>>1),base-r-1,ww,1,cor);
  }
}
/* as chamas de uma fogueira c (c.flicker anda sozinho; a fase muda por fogueira para duas juntas nao piscarem iguais) */
function fogoChamas(x,y,c){
  const t=c.flicker||0,ph=(x*.37+y*.23)%6.283,b=y-3;
  const alto=Math.max(8,Math.round(14+Math.sin(t*1.1+ph)*2+Math.sin(t*2.7+ph*1.7)*1.2));
  const esq=Math.max(3,Math.round(6+Math.sin(t*1.5+ph+2)*2.2)),dir=Math.max(3,Math.round(5.5+Math.cos(t*1.2+ph+1)*2.2));
  fogoLingua(x-4,b,3,esq,1.4,t*1.6,ph+1,'#b82410');
  fogoLingua(x+4,b,3,dir,1.4,t*1.4,ph+3,'#b82410');
  fogoLingua(x,b,7,alto,2.4,t*1.2,ph,'#c02810');
  fogoLingua(x-4,b,2,Math.round(esq*.6),1,t*1.6,ph+1,'#ff7018');
  fogoLingua(x+4,b,2,Math.round(dir*.6),1,t*1.4,ph+3,'#ff7018');
  fogoLingua(x,b,6,Math.round(alto*.78),2,t*1.2,ph+.3,'#ff7018');
  fogoLingua(x,b,4,Math.round(alto*.55),1.4,t*1.2,ph+.6,'#ffc030');
  fogoLingua(x,b,2,Math.max(2,Math.round(alto*.3)),.7,t*1.2,ph+.9,'#fff2a0');
}

/* nasce no update da fogueira (a taxa vem da qualidade grafica) */
function fogoEmitir(c,dt){
  const pf=perf();
  if(Math.random()<dt*pf.fireRate*.36){                          // faisca: sai da ponta da chama e sobe
    const t=rnd(.6,1.3);
    parts.push({fx:1,x:c.x+rnd(-3,3),y:c.y-12,vx:rnd(-5,5),vy:rnd(-34,-18),gy:0,dr:1.5,sw:rnd(5,13),sf:rnd(5,9),ph:rnd(0,6.28),t:t,t0:t,c:'#ffe27a'});
  }
  if(Math.random()<dt*pf.smokeRate){                            // fumaca: sobe devagar, abre e some
    const t=rnd(1.3,2.3);
    parts.push({fx:2,x:c.x+rnd(-3,3),y:c.y-17,vx:rnd(-3,5),vy:rnd(-22,-14),gy:0,dr:.35,sw:rnd(3,6),sf:rnd(2,4),ph:rnd(0,6.28),t:t,t0:t,c:'#6e6e6e'});
  }
}
/* passo da particula de fogo (as outras seguem a conta antiga em js/11) */
function fogoMover(p,dt){
  p.vy+=p.gy*dt;
  const f=Math.max(0,1-p.dr*dt);p.vx*=f;p.vy*=f;
  p.x+=(p.vx+Math.sin(p.t*p.sf+p.ph)*p.sw)*dt;p.y+=p.vy*dt;p.t-=dt;
}
/* desenho: pixel inteiro, a cor esfria com a vida; no fim some */
function fogoDesenhar(p){
  const f=Math.max(0,p.t/p.t0),ga=ctx.globalAlpha;
  if(p.fx===1){
    ctx.globalAlpha=ga*(f<.2?.5:1);
    const s=f>.25?2:1;
    R(Math.round(p.x),Math.round(p.y),s,s,f>.62?'#ffe27a':f>.34?'#ff9a30':'#c8401a');
  }else{
    ctx.globalAlpha=ga*Math.min(.38,f*.6);
    const s=f>.66?2:f>.33?3:4;
    R(Math.round(p.x)-(s>>1),Math.round(p.y),s,s,p.c);
  }
  ctx.globalAlpha=ga;
}
