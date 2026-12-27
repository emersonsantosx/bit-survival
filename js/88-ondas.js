/* ====================== DENSIDADE EM ONDAS (floresta, neve e deserto) ======================
   Com o mesmo tanto de coisa espalhado por igual, o mapa parece feito por maquina. Aqui um ruido de baixa frequencia cria matas fechadas,
   clareiras, campos de pedra e canteiros de flor.
   Nada do sorteio da semente muda: isto roda DEPOIS de arvores, pedras, enfeites, itens e bichos (js/09), usa o proprio gerador e so
   muda de lugar uma parte das arvores, pedras e enfeites naturais. Tipos, quantidades, itens, bichos e construcoes sao os mesmos.
   A cidade nao passa por aqui. */
(function(){
  const suave=t=>{t=t<0?0:t>1?1:t;return t*t*(3-2*t);};
  /* campo de 0 a 1: ondas grandes (sc px) com um recorte menor por cima, para a borda nao ficar redonda */
  function campo(x,y,sc,s){
    const n=rmNoise(x,y,sc,s)*.68+rmNoise(x,y,sc*.4,s+1)*.32;
    return suave((n-.38)/.24);
  }
  /* quanto cada familia "gosta" de um ponto (0 a 1) */
  function pesos(seed){
    const s=((seed>>>0)%999983)*11+5;
    const veg=(x,y)=>campo(x,y,950,s), roc=(x,y)=>campo(x,y,720,s+10), flo=(x,y)=>campo(x,y,420,s+20), man=(x,y)=>campo(x,y,520,s+30);
    return {
      mata:(x,y)=>.07+.93*veg(x,y),                        // arvores e o que vive embaixo delas
      pedra:(x,y)=>.10+.90*roc(x,y),
      relva:(x,y)=>.12+.88*(1-veg(x,y)),                   // capim alto nas clareiras
      flor:(x,y)=>.02+.98*flo(x,y)*(1-veg(x,y)),           // canteiros nas clareiras
      mancha:(x,y)=>.05+.95*man(x,y),                      // gelo e monte de neve
      seco:(x,y)=>.05+.95*man(x,y)*(1-veg(x,y))            // ossada e duna longe da vegetacao
    };
  }
  /* tipo de enfeite -> familia. O que nao esta aqui (boneco de neve, esqui, bandeira, bola de mato) fica onde nasceu */
  const FAM={
    bush:'mata',bush2:'mata',fern:'mata',mushroom:'mata',log:'mata',stump:'mata',berry:'mata',
    tallgrass:'relva',flower_r:'flor',flower_b:'flor',flower_y:'flor',rock_moss:'pedra',
    pine_sm:'mata',frozen_bush:'mata',frozen_log:'mata',snowpile:'mancha',ice:'mancha',icicle:'mancha',crystal:'mancha',
    cactus_sm:'mata',cactus_bg:'mata',cactus_tall:'mata',yucca:'mata',drybush:'mata',rock_sm:'pedra',sandrock:'pedra',
    bone:'seco',skull:'seco',dune:'seco'
  };
  /* mesmas folgas da geracao (js/09): [borda, solidos, estrada, lago] */
  const FOLGA={arvore:[30,22,14,25],pedra:[40,24,14,30],enfeite:[40,16,8,10]};

  function ondasNaturais(seed,ini){
    if(selectedMap==='city')return 0;
    const W=pesos(seed), rr=mkRr(Math.imul(seed|0,0x85EBCA6B)^0x51AB);
    /* itens e bichos ja estao no chao: nada vai parar em cima deles */
    const C=48,ocup=new Set(),chave=(x,y)=>(Math.floor(x/C)+8)*4096+Math.floor(y/C)+8;
    for(const o of items)ocup.add(chave(o.x,o.y));
    for(const o of animals)ocup.add(chave(o.x,o.y));
    const temCoisa=(x,y)=>{for(let i=-20;i<=20;i+=20)for(let j=-20;j<=20;j+=20)if(ocup.has(chave(x+i,y+j)))return true;return false;};
    spgSync();
    const livre=(x,y,f)=>{
      if(solidPoint(x,y,f[1])||onCityRoad(x,y,f[2])||temCoisa(x,y))return false;
      for(const l of lakes)if(Math.hypot(l.cx-x,l.cy-y)<l.r+f[3])return false;
      return !(plane&&Math.hypot(x-(plane.x+70),y-plane.y)<60);   // onde o jogador comeca
    };
    let n=0;
    const mover=(o,peso,f,solido)=>{
      if(rr()<peso(o.x,o.y))return;   // ja esta em um bom lugar
      const m=f[0];
      for(let t=0;t<40;t++){
        const x=Math.round(m+rr()*(WW-2*m)),y=Math.round(m+rr()*(WH-2*m));
        if(rr()>=peso(x,y)||!livre(x,y,f))continue;
        o.x=x;o.y=y;n++;
        if(solido)spgMoved(o);
        return;
      }
    };
    for(let i=ini.arvores;i<trees.length;i++)mover(trees[i],W.mata,FOLGA.arvore,true);
    for(let i=ini.pedras;i<rocks.length;i++)mover(rocks[i],W.pedra,FOLGA.pedra,true);
    for(let i=ini.enfeites;i<decorations.length;i++){
      const d=decorations[i],fam=FAM[d.type];
      if(fam)mover(d,W[fam],FOLGA.enfeite,d.solid);
    }
    SPG=null;   // a grade de colisao e refeita com os lugares novos
    return n;
  }
  window.ondasNaturais=ondasNaturais;
})();
