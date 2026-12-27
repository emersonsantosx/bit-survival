/* ============ BAIRROS DA CIDADE (desenho 13, CITY_LAYOUT em js/08) ============
   Antes cada quarteirao sorteava a sua zona sozinho e a cidade virava uma colcha de retalhos. Agora ela tem forma:
   centro comercial -> faixa mista -> residencial -> casas na borda, industria de um lado, base militar isolada no canto
   oposto do norte e a orla junto ao mar. A passagem e suave: o tipo de cada predio sai de uma mistura que muda aos poucos
   com a distancia do centro (tabela MISTURA), e na faixa mista o comercio vai rareando quarteirao a quarteirao.
   b.zone continua mandando nos recuos, gramados, vagas e patios; b.bairro diz o bairro e b.anel (0 centro, 1 borda) a mistura.
   O desenho dos bairros usa gerador proprio (um so sorteio do _rng, para a semente). */
(function(){
/* parte de cada anel entre os quarteiroes urbanos (ordenados do centro para fora) */
const ATE={centro:.17,misto:.43,residencial:.74};            // o resto e casas na borda
const PARTE={industrial:.13,parque:.085,vazio:.05,base:7};
/* mistura de predios ao longo do anel: [anel, pesos]; entre duas linhas os pesos sao interpolados */
const MISTURA=[
  [0,   {office:.41,apartment:.21,shop:.25,clinic:.13}],
  [.25, {office:.32,apartment:.25,shop:.25,clinic:.12,house:.02,gas:.04}],
  [.45, {office:.12,apartment:.26,shop:.21,clinic:.09,gas:.11,garage:.08,house:.17}],
  [.65, {apartment:.19,shop:.13,clinic:.02,garage:.11,gas:.06,house:.53}],
  [1,   {apartment:.04,shop:.08,garage:.06,house:.83}]
];
const PESOS={
  industria:{warehouse:.66,garage:.23,gas:.11},
  beirada:{warehouse:.40,garage:.30,gas:.14,shop:.09,house:.07},     // quarteirao de industria encostado no resto da cidade
  orla:{apartment:.36,house:.34,shop:.30}
};
/* em que bairros cada predio especial faz sentido */
const ACEITA={
  church:['centro','misto','residencial','casas'],
  police:['centro','misto','residencial','industrial'],
  hospital:['centro','misto','residencial'],
  firehouse:['centro','misto','residencial','industrial'],
  school:['misto','residencial','casas','orla'],
  market:['centro','misto','residencial','orla'],
  library:['centro','misto','residencial']
};
const hsh=(x,y,k)=>(((x*73856093)^(y*19349663)^((k||0)*83492791))>>>0)%1000/1000;
function misturaEm(t){
  let i=1;while(i<MISTURA.length-1&&t>MISTURA[i][0])i++;
  const [ta,a]=MISTURA[i-1],[tb,b]=MISTURA[i],f=clamp((t-ta)/(tb-ta),0,1),out={};
  for(const k of new Set([...Object.keys(a),...Object.keys(b)]))out[k]=(a[k]||0)*(1-f)+(b[k]||0)*f;
  return out;
}
function sorteia(pesos,r){
  let tot=0;for(const k in pesos)tot+=pesos[k];
  let acc=0,ult='house';
  for(const k in pesos){if(pesos[k]<=0)continue;acc+=pesos[k]/tot;ult=k;if(r<acc)return k;}
  return ult;
}
/* tipo do predio de um quarteirao com bairro: um sorteio so, como o cityPickType de antes */
function bairroPickType(b){
  const r=_rng();
  if(b.bairro==='militar')return b.paiol?'warehouse':'mil';          // a base sempre tem os quarteis juntos e o paiol na ponta
  if(b.bairro==='industrial')return sorteia(b.borda?PESOS.beirada:PESOS.industria,r);
  if(b.bairro==='orla')return sorteia(PESOS.orla,r);
  return sorteia(misturaEm(b.anel),r);
}
function bairroAceita(b,tipo){return !b.bairro||!ACEITA[tipo]||ACEITA[tipo].includes(b.bairro);}
/* escolhe n quarteiroes bem separados uns dos outros */
function espalha(cand,n,lr){
  const out=[];
  for(let i=0;i<n;i++){
    let best=null,bs=-1;
    for(const b of cand){
      if(out.includes(b))continue;
      let d=8;for(const q of out)d=Math.min(d,Math.hypot(b.i-q.i,b.j-q.j));
      const sc=d*(.7+lr()*.6);if(sc>bs){bs=sc;best=b;}
    }
    if(!best)break;
    out.push(best);
  }
  return out;
}
/* desenha os bairros: preenche b.bairro, b.anel, b.borda e b.zone de todos os quarteiroes (o da queda continua praca) */
function bairrosPlan(blocks,crash){
  const nx=Math.max(...blocks.map(b=>b.i))+1,ny=Math.max(...blocks.map(b=>b.j))+1;
  const sem=Math.floor(_rng()*1e6),lr=mkRng((sem%99991)/99991);
  /* ruido de baixa frequencia: as divisas saem onduladas, nunca em circulo ou linha reta */
  const no=(x,y)=>{const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,s=t=>t*t*(3-2*t),v=(i,j)=>hsh(i+sem%977,j+sem%761,17);
    const a=v(x0,y0)+(v(x0+1,y0)-v(x0,y0))*s(fx),c=v(x0,y0+1)+(v(x0+1,y0+1)-v(x0,y0+1))*s(fx);return (a+(c-a)*s(fy))-.5;};
  const onda=b=>no(b.i/3.5,b.j/3.5);
  const cu=(nx-1)*(.38+lr()*.24),cv=(ny-1)*(.48+lr()*.16);       // centro da cidade: no miolo, um pouco puxado para o mar
  const lado=lr()<.5?0:1,iu=lado?nx-1:0,iv=(ny-1)*(.34+lr()*.3); // industria encostada no oeste (0) ou no leste (1)
  const mu=lado?0:nx-1;                                          // base militar no canto norte do outro lado
  for(const b of blocks){b.bairro=null;b.borda=b.paiol=false;b.anel=1;}
  for(const b of blocks)if(b.j===ny-1||(b.j===ny-2&&onda(b)>.2))b.bairro='orla';
  const livres=()=>blocks.filter(b=>!b.bairro&&b!==crash);
  livres().map(b=>[Math.hypot((b.i-iu)*1.3,(b.j-iv)*.75)+onda(b)*2.2,b]).sort((p,q)=>p[0]-q[0])
    .slice(0,Math.round(blocks.length*PARTE.industrial)).forEach(p=>{p[1].bairro='industrial';});
  livres().filter(b=>Math.hypot(b.cx-crash.cx,b.cy-crash.cy)>800).map(b=>[Math.hypot(b.i-mu,b.j*1.1),b]).sort((p,q)=>p[0]-q[0])
    .slice(0,PARTE.base).forEach((p,k)=>{p[1].bairro='militar';p[1].paiol=k>=PARTE.base-2;});
  /* o resto: aneis a partir do centro */
  const urb=blocks.filter(b=>!b.bairro).map(b=>[Math.hypot(b.i-cu,(b.j-cv)*1.12)+onda(b)*2.4,b]).sort((p,q)=>p[0]-q[0]);
  urb.forEach((p,k)=>{const b=p[1],t=k/Math.max(1,urb.length-1);
    b.anel=t;b.bairro=t<ATE.centro?'centro':t<ATE.misto?'misto':t<ATE.residencial?'residencial':'casas';});
  for(const b of blocks){
    if(b===crash)continue;
    if(b.bairro==='centro')b.zone='com';
    else if(b.bairro==='misto')b.zone=lr()<.88-.76*clamp((b.anel-ATE.centro)/(ATE.misto-ATE.centro),0,1)?'com':'res';
    else if(b.bairro==='industrial')b.zone='ind';
    else if(b.bairro==='militar')b.zone='mil';
    else if(b.bairro==='orla')b.zone=lr()<.5?'com':'res';
    else b.zone='res';
  }
  const viz=(a,c)=>Math.abs(a.i-c.i)+Math.abs(a.j-c.j)===1;
  for(const b of blocks)if(b.bairro==='industrial')b.borda=blocks.some(o=>viz(o,b)&&o.bairro!=='industrial'&&o.bairro!=='militar');
  /* pracas espalhadas pelos bairros onde mora gente; terrenos vazios em volta da base, na beirada da industria e no fim das casas */
  for(const b of espalha(blocks.filter(q=>q!==crash&&['centro','misto','residencial','casas'].includes(q.bairro)),Math.round(blocks.length*PARTE.parque),lr))b.zone='park';
  const base=blocks.filter(b=>b.bairro==='militar');
  const peso=b=>(base.some(m=>viz(m,b))&&b.bairro!=='militar'?0:b.borda?1:b.bairro==='casas'&&b.anel>.88?1.4:9)+lr();
  blocks.filter(b=>b!==crash&&b.zone!=='park'&&b.bairro!=='militar').map(b=>[peso(b),b]).sort((p,q)=>p[0]-q[0])
    .slice(0,Math.round(blocks.length*PARTE.vazio)).forEach(p=>{p[1].zone='empty';});
  if(!crash.bairro)crash.bairro='misto';
}
window.bairrosPlan=bairrosPlan;window.bairroPickType=bairroPickType;window.bairroAceita=bairroAceita;
})();
