/* ============ CIDADE: totens ao lado do comercio e estatuas em largos de concreto ============
   Antes os outdoors caiam em qualquer beira de rua (frente de casa, entrada de praca) e as estatuas ficavam nos cantos das pracas.
   Roda DEPOIS que o mundo inteiro nasceu, sem sorteio (so hash da posicao): vale em mundos salvos e e igual para anfitriao e convidado.
   - Totem: placa estreita ao lado do predio que tem o mesmo letreiro (HOTEL, PIZZA, CAFE, BANCO, FARMA, POSTO).
   - Estatua: as dos cantos das pracas vao para um largo de concreto na calcada, na frente de predios publicos, as mais centrais primeiro. */
(function(){
const hsh=(x,y,k)=>(((x*73856093)^(y*19349663)^((k||0)*83492791))>>>0)%1000/1000;
const BRAND=['HOTEL','PIZZA','CAFE','BANCO','FARMA','POSTO'];
const TETO_PLACA={HOTEL:2,PIZZA:2,CAFE:2,FARMA:2,BANCO:1,POSTO:1};   // no maximo 10 placas na cidade, para cada uma ser lida uma vez
const PUBLIC={police:0,office:0,clinic:1,apartment:2,shop:3};   // prioridade: predio publico antes de comercio
const inRect=(q,x0,y0,x1,y1)=>x1>q.x&&x0<q.x+q.w&&y1>q.y&&y0<q.y+q.h;
const near=(a,x,y,r)=>a.some(o=>Math.abs(o.x-x)<r&&Math.abs(o.y-y)<r);
function parkBlock(x,y){return cityBlocks.some(b=>(b.zone==='park'||b.zone==='crash')&&x>b.bx-20&&x<b.bx+b.bw+20&&y>b.by-20&&y<b.by+b.bh+20);}
/* area livre no chao [x0,y0,x1,y1] em volta do ponto: sem rua, predio, porta, quintal, gramado, patio, arvore, pedra, objeto, carro ou item */
function freeSpot(x,y,hw,up,down,doorGap,onBay){
  const x0=x-hw,x1=x+hw,y0=y-up,y1=y+down;
  if(x0<60||y0<60||x1>WW-60||y1>WH-60||(ORLA&&y1>ORLA.yb-40)||parkBlock(x,y))return false;
  if(roads.some(r=>inRect(r,x0,y0,x1,y1)))return false;
  for(const b of blds){
    if(inRect(b,x0,y0,x1,y1))return false;
    const dc=b.doorX+b.door/2,f=b.y+b.h;
    if(Math.abs(x-dc)<doorGap&&y>f-6&&y0<f+90)return false;                  // o caminho da porta fica livre
    if(y>f&&x1>b.x&&x0<b.x+b.w&&y-44<f&&b.type==='house')return false;       // nada na frente de casa
  }
  if(cityYards.some(q=>inRect(q,x0-6,y0-6,x1+6,y1+6))||cityGardens.some(q=>inRect(q,x0,y0,x1,y1)))return false;
  if(cityPaths.some(q=>inRect(q,x0,y0,x1,y1)))return false;
  if(cityPaint.some(q=>(q.k!=='bay'||!onBay)&&inRect(q,x0,y0,x1,y1)))return false;
  return !near(trees,x,y,hw+14)&&!near(rocks,x,y,hw+8)&&!near(decorations,x,y,hw+10)&&!near(vehicles,x,y,hw+20)&&!near(items,x,y,hw+4);
}
function totems(){
  const made={},all=[];
  const list=blds.map(b=>({b,w:window.shopSignWord(b)})).filter(o=>BRAND.includes(o.w))
    .sort((a,c)=>hsh(a.b.x,a.b.y,5)-hsh(c.b.x,c.b.y,5));
  for(const {b,w} of list){
    if((made[w]||0)>=TETO_PLACA[w])continue;
    const f=b.y+b.h,left=hsh(b.x,b.y,6)<.5,sides=left?[b.x-14,b.x+b.w+14]:[b.x+b.w+14,b.x-14];
    let done=false;
    for(const x of sides){
      for(const y of [f+2,f+12,f-10]){
        if(near(all,x,y,150)||all.some(t=>t.ad===w&&Math.hypot(t.x-x,t.y-y)<500)||!freeSpot(Math.round(x),Math.round(y),12,6,4,30,false))continue;
        const t={x:Math.round(x),y:Math.round(y),type:'billboard',solid:true,seed:hsh(b.x,b.y,7),ad:w};
        decorations.push(t,{x:t.x-6,y:t.y,type:'pt',solid:true,seed:0},{x:t.x+6,y:t.y,type:'pt',solid:true,seed:0});
        all.push(t);made[w]=(made[w]||0)+1;done=true;break;
      }
      if(done)break;
    }
  }
}
/* as vagas que ficam debaixo do largo saem (sobram trechos de 2 vagas ou mais) */
function cutBays(x0,y0,x1,y1){
  for(let i=cityPaint.length-1;i>=0;i--){
    const q=cityPaint[i];if(q.k!=='bay'||!inRect(q,x0,y0,x1,y1))continue;
    const parts=[],n=Math.round(q.w/q.step);
    for(let a=0,c=0;c<=n;c++){
      if(c===n||(q.x+c*q.step<x1+2&&q.x+(c+1)*q.step>x0-2)){if(c-a>=2)parts.push(Object.assign({},q,{x:q.x+a*q.step,w:(c-a)*q.step}));a=c+1;}
    }
    cityPaint.splice(i,1,...parts);
  }
}
function statues(){
  const old=decorations.filter(d=>d.type==='estatua');
  if(!old.length)return;
  decorations=decorations.filter(d=>d.type!=='estatua');
  const cand=[];
  for(const b of blds){
    const pr=PUBLIC[b.type];if(pr===undefined)continue;
    const f=b.y+b.h,dc=b.doorX+b.door/2;
    for(const x of [dc-52,dc+52,dc-76,dc+76,b.x+30,b.x+b.w-30,b.x-30,b.x+b.w+30])for(const y of [f+28,f+36,f+20]){
      if(x<b.x-34||x>b.x+b.w+34)continue;
      cand.push({x:Math.round(x),y:Math.round(y),b,d:Math.hypot(x-WW/2,y-WH/2)+pr*160});
    }
  }
  cand.sort((a,c)=>a.d-c.d||a.x-c.x);
  const put=[],used=new Set(),teto=Math.min(10,old.length),v0=Math.floor(hsh(WW/2,WH/2,9)*(window.ESTATUA_N||8));
  for(const c of cand){
    if(put.length>=teto)break;
    if(used.has(c.b)||put.some(q=>Math.hypot(q.x-c.x,q.y-c.y)<600)||!freeSpot(c.x,c.y,26,14,10,44,true))continue;
    const d=old[put.length];
    decorations.push(Object.assign(d,{x:c.x,y:c.y,v:(v0+put.length)%(window.ESTATUA_N||8)}));   // tipos sem repetir enquanto houver tipo livre
    cutBays(c.x-26,c.y-18,c.x+26,c.y+10);
    cityPaint.push({k:'largo',x:c.x-26,y:c.y-18,w:52,h:28});
    put.push(c);used.add(c.b);
  }
}
/* grandes religiosas: no maximo 3, tipos diferentes, as mais centrais */
function santos(){
  const old=decorations.filter(d=>d.type==='santo');
  if(old.length<=3)return;
  const keep=[],vs=new Set();
  for(const d of old.slice().sort((a,c)=>Math.hypot(a.x-WW/2,a.y-WH/2)-Math.hypot(c.x-WW/2,c.y-WH/2))){
    if(keep.length>=3)break;
    if(vs.has(d.v))continue;
    keep.push(d);vs.add(d.v);
  }
  decorations=decorations.filter(d=>d.type!=='santo'||keep.includes(d));
}
window.cityEnfeites=function(){if(selectedMap!=='city'||!cityBlocks.length)return;statues();santos();totems();};
})();
