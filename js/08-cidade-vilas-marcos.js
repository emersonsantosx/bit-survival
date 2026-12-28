/* ====================== CIDADE (grade de ruas → quarteirões → prédios) ======================
   Ordem importa: as RUAS nascem primeiro e os prédios só ocupam o interior dos quarteirões,
   então nenhuma rua atravessa casa. Prédios ficam em fileiras com vão mínimo para passar a pé,
   e as portas (sempre no lado sul) abrem para um vão livre. */
/* gramados da cidade (pracas, parques e lotes vazios): desenhados com grama e os unicos lugares onde da para arar. Guardados sem sortear nada. */
let cityGardens=[],cityYards=[],cityPaths=[],cityDecor=[],cityPaint=[];   // cityPaint: pintura do piso (vagas das lojas, patio das industrias; js/52, desenho 4)   // cityYards: terrenos cercados das casas (carros e itens nao nascem em cima)
/* caminho: retangulo, ou (pracas, js/62) disco, anel e faixa em diagonal; x,y,w,h sempre e a caixa em volta. pd = folga */
function cityPathHit(g,x,y,pd){
  if(x<=g.x-pd||x>=g.x+g.w+pd||y<=g.y-pd||y>=g.y+g.h+pd)return false;
  if(!g.s||g.s==='rect'||g.s==='sand')return true;
  if(g.s==='disc')return Math.hypot(x-g.cx,y-g.cy)<g.r+pd;
  if(g.s==='ring')return Math.abs(Math.hypot(x-g.cx,y-g.cy)-g.r)<g.hw+pd;
  const dx=g.x2-g.x1,dy=g.y2-g.y1,t=Math.max(0,Math.min(1,((x-g.x1)*dx+(y-g.y1)*dy)/(dx*dx+dy*dy)));
  return Math.hypot(x-g.x1-dx*t,y-g.y1-dy*t)<g.hw+pd;
}
function onCityPath(x,y){for(const g of cityPaths)if(cityPathHit(g,x,y,1))return true;return false;}
function inCityGarden(x,y){for(const g of cityGardens)if(x>g.x&&x<g.x+g.w&&y>g.y&&y<g.y+g.h)return true;return false;}
function onCityRoad(x,y,m){
  for(const r of roads){ if(x>r.x-m&&x<r.x+r.w+m&&y>r.y-m&&y<r.y+r.h+m) return true; }
  return false;
}
/* tamanhos dos prédios (maiores, para caber cômodos e móveis) */
function bldDims(type){
  const d=bldDims0(type),K=1.5;
  return [Math.round(d[0]*K),Math.round(d[1]*K)];
}
function bldDims0(type){
  switch(type){
    case 'mil': return [rint(135,190),rint(100,140)];
    case 'warehouse': return [rint(140,220),rint(96,150)];
    case 'apartment': return [rint(90,140),rint(135,195)];
    case 'office': return [rint(120,190),rint(100,150)];
    case 'garage': return [rint(100,150),rint(70,96)];
    case 'clinic': return [rint(100,150),rint(82,118)];
    case 'gas': return [rint(92,130),rint(74,100)];
    case 'shop': return [rint(92,145),rint(76,112)];
    case 'barn': return [rint(120,170),rint(90,125)];
    case 'cabin': return [rint(84,115),rint(72,100)];
    default: return [rint(90,140),rint(76,118)]; // casa
  }
}
function bldSize(type){
  return bldDims(type);
}
function cityPickType(zone){
  const r=_rng();
  if(zone==='mil') return r<.7?'mil':'warehouse';
  if(zone==='com') return r<.26?'apartment':r<.48?'office':r<.72?'shop':r<.82?'clinic':r<.9?'gas':'house';
  if(zone==='ind') return r<.5?'warehouse':r<.8?'garage':r<.9?'gas':'house';
  return r<.7?'house':r<.82?'apartment':r<.93?'shop':'garage'; // residencial
}
/* Desenho da cidade, por versao (CITY_LAYOUT). Mudar a posicao dos predios ou o sorteio de arvores e adereços muda o sorteio de tudo que
   nasce depois (loot, itens...), entao cada mundo guarda a versao com que nasceu (`cl` no save) e so mundos novos usam a mais nova:
   1 = quarteiroes antigos (cityFillBlockOld); 2 = lotes (fachadas alinhadas, predios centralizados, sobra atras);
   3 = lotes + arvores de calçada e de lote, adereços por faixa, lotes vazios com mato e gramado na frente das casas (js/52).
   4 = desenho 3 + vagas pintadas e carros abandonados na frente das lojas, patio de servico (piso, barreiras, caixotes) nas industrias.
   5 = desenho 4 + igrejas e delegacias (js/61) e pracas variadas (js/62): redonda com fonte, diagonais, coreto e parquinho.
   6 = desenho 5 + estatuas pequenas nos cantos das pracas (js/66): bustos, gatos e pecas danificadas.
   7 = desenho 6 + rua de cidade abandonada (js/68): asfalto gasto, mato, lixo, filas de carros parados e acidentes.
   8 = desenho 7 + escolas com quadra ao lado (js/82), um quarteirao para cada uma.
   9 = desenho 8 + mercados com estacionamento na frente (js/83), um quarteirao de comercio para cada um.
   10 = desenho 9 + hospitais grandes com ambulancia na frente (js/84), um quarteirao inteiro para cada um.
   11 = desenho 10 + quarteis de bombeiros com patio de viaturas na frente (js/85).
   12 = desenho 11 + bibliotecas com jardim de leitura (js/86).
   13 = desenho 12 + bairros com transicao suave (js/89): centro, faixa mista, residencial, casas na borda, industria, base militar e orla.
   Mudar o desenho de novo = aumentar CITY_LAYOUT e conferir o save antigo. */
const CITY_LAYOUT=14;
let cityLayout=CITY_LAYOUT, cityBlocks=[];
window.CITY_LAYOUT=CITY_LAYOUT;
window.cityLayoutSet=n=>{cityLayout=n>=1&&n<=CITY_LAYOUT?n|0:CITY_LAYOUT;};
window.cityLayoutGet=()=>cityLayout;
window.cityLayoutOfSave=cl=>{cl=cl|0;return cl>=1&&cl<=CITY_LAYOUT?cl:1;};   // save sem a marca = desenho 1
window.cityLegacySet=v=>{cityLayout=v?1:CITY_LAYOUT;};   // atalhos antigos (testes)
window.cityLegacyGet=()=>cityLayout===1;
/* recuos do quarteirao por zona: residencial deixa o gramado da frente (cabe o quintal cercado); comercio e industria colam na calcada */
function cityMargins(zone){
  const res=zone==='res';
  return {side:res?40:14, top:res?26:14, front:res?72:(cityLayout>=4&&zone==='com'?46:28)};
}
function cityLotRoom(b){const m=cityMargins(b.zone);return {avail:b.bw-2*m.side,rem:b.bh-m.top-m.front};}   // largura e altura livres para um predio
function cityFillBlock(bx,by,bw,bh,zone,civic,bairro){   // bairro: o quarteirao, no desenho 13 (js/89)
  if(cityLayout===1)return cityFillBlockOld(bx,by,bw,bh,zone);
  const res=zone==='res';
  const GAPX=res?70:34, LANE=res?60:40;                       // vao minimo entre predios da fileira e entre fileiras
  const {side:sideM,top:topM,front:frontM}=cityMargins(zone);
  const x0=bx+sideM, x1=bx+bw-sideM, yTop=by+topM, yBot=by+bh-frontM, avail=x1-x0;
  /* 1. fileiras de baixo para cima (as portas ficam no lado sul, entao a fileira de baixo e a da rua) */
  const rows=[]; let rem=yBot-yTop;
  while(rows.length<3&&rem>=96){
    const items=[]; let used=0;
    if(civic&&!rows.length){   // igreja ou delegacia do quarteirao: sempre na fileira da rua (js/61)
      const s=CIVIC_SIZE[civic];
      items.push({type:civic,w:Math.min(s.w,avail),h:Math.min(s.h,rem),vago:false,fixo:true}); used=items[0].w;
    }
    for(let g=0;g<8;g++){
      const type=bairro?bairroPickType(bairro):cityPickType(zone), sz=bldSize(type);
      let w=sz[0]; const h=Math.min(sz[1],rem);
      const room=avail-used-(items.length?GAPX:0);
      if(w>room){ if(room>=Math.max(48,w*.75))w=room; else if(bairro&&!items.length&&!rows.length)continue; else break; }   // desenho 13: tipo largo demais nao deixa a quadra vazia, sorteia outro
      if(w<48||h<(rows.length?90:44))break;
      items.push({type,w,h,vago:_rng()<(res?.08:.1)}); used+=w+(items.length>1?GAPX:0);
    }
    if(!items.length)break;
    if(civic&&!rows.length&&items.length>1&&((bx*7+by*13)>>>0)%2)items.push(items.shift());   // nem sempre na ponta oeste
    const depth=Math.max(...items.map(q=>q.h));
    rows.push({items,depth,used}); rem-=depth+LANE;
  }
  if(!rows.length)return [];
  if(rows[0].items.every(q=>q.vago))rows[0].items[0].vago=false;   // a fileira da rua nunca fica toda vazia (o quarteirao vazio e outra zona): a fachada sempre aparece na linha da calcada
  /* 2. posicao: fachadas na mesma linha, predios centralizados (sobra dividida igual nas pontas) */
  let yb=yBot;
  rows.forEach((r,ri)=>{
    const n=r.items.length, free=avail-r.items.reduce((s,q)=>s+q.w,0);
    const inner=n>1?Math.max(GAPX,free/(n+1)):0, outer=(free-(n-1)*inner)/2;
    let x=x0+outer;
    for(const q of r.items){ q.x=Math.round(x); q.yb=yb; x+=q.w+inner; }
    r.yb=yb; yb-=r.depth+LANE;
  });
  /* 3. a sobra de cima vira fundo do lote: a fileira de tras cresce um pouco ate perto da calcada de tras (comercio quase cola; casa guarda o fundo do quintal) */
  const top=rows[rows.length-1];
  const keep=res?56:zone==='ind'?24:10, cap=res?.3:.4;
  for(const q of top.items){ if(q.fixo)continue; const room=(q.yb-q.h)-yTop-keep; if(room>0)q.h=Math.round(q.h+Math.min(room,q.h*cap)); }
  const lots=[];   // so para os desenhos 3 em diante (js/52): onde ficou cada lote e o que tem nele
  for(const r of rows)for(const q of r.items){
    const lot={x:q.x,y:Math.round(q.yb-q.h),w:q.w,h:q.h,front:q.yb,type:q.type,vago:!!q.vago,b:null};
    if(!q.vago){ addBuilding(lot.x,lot.y,q.w,q.h,q.type); lot.b=blds[blds.length-1]; }
    lots.push(lot);
  }
  return lots;
}
function cityFillBlockOld(bx,by,bw,bh,zone){
  const S=14, GAP=zone==='res'?70:40;   // calçada/recuo e vão mínimo entre prédios (bairro residencial: vão maior, cabe quintal)
  const res=zone==='res';
  const x0=bx+(res?40:S), y0=by+(res?36:S), x1=bx+bw-(res?40:S), y1=by+bh-(res?56:S);   // bairro residencial: sobra espaço para quintal em volta
  let y=y0, rows=0;
  while(y<y1-52 && rows<4){
    rows++;
    const rowH=Math.min(zone==='res'?rint(170,235):rint(130,215), y1-y);
    if(rowH<76) break;
    let x=x0+rint(0,12);
    while(x<x1-50){
      const type=cityPickType(zone);
      let sz=bldSize(type), w=Math.min(sz[0],x1-x), h=Math.min(sz[1],rowH);
      if(w<48||h<44) break;
      if(_rng()<0.14){ x+=w+GAP; continue; }           // lote vazio
      addBuilding(Math.round(x), Math.round(y+(rowH-h)), w, h, type); // alinhado embaixo: porta dá para o vão
      x+=w+rint(GAP,GAP+22);
    }
    y+=rowH+(zone==='res'?rint(60,72):rint(46,58));
  }
}
/* Entulho/cascalho: pedras em lotes vazios e pátios industriais (fonte de pedra da cidade, longe de portas e passagens) */
function cityRubble(b,n){
  const x0=b.bx+18,y0=b.by+18,x1=b.bx+b.bw-18,y1=b.by+b.bh-18;
  for(let i=0,g=0;i<n&&g<80;g++){
    const x=rnd(x0,x1), y=rnd(y0,y1);
    let bad=false;
    for(const q of blds) if(x>q.x-34&&x<q.x+q.w+34&&y>q.y-34&&y<q.y+q.h+(cityLayout>=3?64:34)){bad=true;break;}   // desenho 3: nada de entulho na frente da fachada
    if(bad) continue;
    if(rocks.some(r=>Math.hypot(r.x-x,r.y-y)<22)) continue;
    rocks.push({x:Math.round(x),y:Math.round(y),hp:5,k:rint(0,4),seed:_rng()}); i++;
  }
}
function cityPark(bx,by,bw,bh,keepX,keepY,keepR){
  const x0=bx+16,y0=by+16,x1=bx+bw-16,y1=by+bh-16, pts=[];
  const n=Math.round(bw*bh/7000);
  for(let i=0,g=0;i<n&&g<80;g++){
    const x=rnd(x0,x1), y=rnd(y0,y1);
    if(keepR&&Math.hypot(x-keepX,y-keepY)<keepR) continue;
    if(pts.some(p=>Math.hypot(p.x-x,p.y-y)<34)) continue;
    pts.push({x,y}); i++;
    trees.push({x:Math.round(x),y:Math.round(y),k:_rng()<.5?1:8,hp:4,seed:_rng()});
  }
  for(let i=0;i<3;i++){
    const x=rnd(x0+10,x1-10), y=rnd(y0+10,y1-10);
    if(keepR&&Math.hypot(x-keepX,y-keepY)<keepR) continue;
    if(pts.some(p=>Math.hypot(p.x-x,p.y-y)<24)) continue;
    _rng();   // o banco sorteado foi trocado pelos bancos organizados da praca (cityPlaza); o sorteio fica para o resto do mundo nascer igual
  }
  for(let i=0,g=0;i<rint(2,3)&&g<30;g++){ // pedras só dentro de parques
    const x=rnd(x0+10,x1-10), y=rnd(y0+10,y1-10);
    if(keepR&&Math.hypot(x-keepX,y-keepY)<keepR) continue;
    if(pts.some(p=>Math.hypot(p.x-x,p.y-y)<30)) continue;
    rocks.push({x:Math.round(x),y:Math.round(y),hp:5,k:rint(0,4),seed:_rng()}); i++;
  }
}
/* praca de verdade: avenida de pedra em cruz ligando as quatro calcadas, largo central (a fonte fica nele) e bancos em fileiras
   dos dois lados dos caminhos. Posicoes so da geometria do quarteirao: nao sorteia nada. */
function cityPlaza(b,fountain){
  const cx=Math.round(b.cx),cy=Math.round(b.cy),hw=b.bw/2,hh=b.bh/2,sq=fountain?48:22,W=8;
  const rects=[{x:b.bx,y:cy-W,w:b.bw,h:W*2},{x:cx-W,y:b.by,w:W*2,h:b.bh},{x:cx-sq,y:cy-sq,w:sq*2,h:sq*2}];
  for(const q of rects)cityPaths.push(q);
  const seats=[];
  const bd=(x,y,dir)=>seats.push({x:Math.round(x),y:Math.round(y),dir});
  for(let d=sq+30;d<hw-28;d+=44)for(const sx of [-1,1]){bd(cx+sx*d,cy-14,'s');bd(cx+sx*d,cy+16,'n');}   // leste-oeste: banco de cada lado, virado para o caminho
  for(let d=sq+30;d<hh-26;d+=44)for(const sy of [-1,1]){bd(cx-18,cy+sy*d,'e');bd(cx+18,cy+sy*d,'w');}   // norte-sul: bancos de lado, virados para o caminho
  if(fountain)for(const sx of [-1,1]){bd(cx+sx*30,cy-sq+6,'s');bd(cx+sx*30,cy+sq-2,'n');}   // em volta da fonte, olhando para ela
  for(const q of seats){
    const sd=(((q.x*73856093)^(q.y*19349663))>>>0)/4294967296;
    decorations.push({x:q.x,y:q.y,type:'bench',solid:true,seed:sd,dir:q.dir});
  }
  /* arvores e pedras sorteadas pelo parque que cairiam em cima de caminho ou banco saem (sem sortear) */
  const hit=o=>rects.some(q=>o.x>q.x-9&&o.x<q.x+q.w+9&&o.y>q.y-9&&o.y<q.y+q.h+9)||seats.some(q=>Math.abs(o.x-q.x)<22&&Math.abs(o.y-q.y)<18);
  for(const a of [trees,rocks])for(let i=a.length-1;i>=0;i--){const o=a[i];if(o.x>b.bx&&o.x<b.bx+b.bw&&o.y>b.by&&o.y<b.by+b.bh&&hit(o))a.splice(i,1);}
}
function genCity(){
  const M=170, xs=[], ys=[]; cityBlocks=[]; if(window.plazaReset)plazaReset();if(window.radioReset)radioReset();
  for(const arr of [xs,ys]){ let p=M+rint(0,30); while(p<WW-M){ arr.push(p); p+=rint(330,400); } }   // vãos maiores: os quarteirões mantêm o tamanho com as ruas mais largas
  const rw=i=>(i%3===1?92:68);                 // a cada 3 ruas, uma avenida mais larga
  const ya=ys[0]-80, yb=ys[ys.length-1]+80, xa=xs[0]-80, xb=xs[xs.length-1]+80;
  for(let i=0;i<xs.length;i++) roads.push({x:Math.round(xs[i]-rw(i)/2),y:ya,w:rw(i),h:yb-ya,vert:true,main:i%3===1});
  for(let j=0;j<ys.length;j++) roads.push({x:xa,y:Math.round(ys[j]-rw(j)/2),w:xb-xa,h:rw(j),vert:false,main:j%3===1});
  for(let i=0;i<xs.length;i++) for(let j=0;j<ys.length;j++)
    cityInter.push({x:Math.round(xs[i]-rw(i)/2),y:Math.round(ys[j]-rw(j)/2),w:rw(i),h:rw(j)});
  // quarteirões
  const blocks=[];
  for(let i=0;i<xs.length-1;i++) for(let j=0;j<ys.length-1;j++){
    const bx=Math.round(xs[i]+rw(i)/2), by=Math.round(ys[j]+rw(j)/2);
    const bw=Math.round(xs[i+1]-rw(i+1)/2)-bx, bh=Math.round(ys[j+1]-rw(j+1)/2)-by;
    blocks.push({i,j,bx,by,bw,bh,cx:bx+bw/2,cy:by+bh/2,zone:'res'});
  }
  const shuffle=a=>{for(let k=a.length-1;k>0;k--){const q=Math.floor(_rng()*(k+1));const t=a[k];a[k]=a[q];a[q]=t;}return a;};
  // quarteirão da queda do avião: praça aberta no interior da cidade
  const inner=blocks.filter(b=>b.i>=1&&b.j>=1&&b.i<=xs.length-3&&b.j<=ys.length-3);
  const crash=pick(inner.length?inner:blocks);
  crash.zone='crash'; cityCrash={x:crash.cx,y:crash.cy,bx:crash.bx,by:crash.by,bw:crash.bw,bh:crash.bh};
  // bases militares longe do ponto de partida
  if(cityLayout<13){
    const far=shuffle(blocks.filter(b=>b!==crash&&Math.hypot(b.cx-crash.cx,b.cy-crash.cy)>800));
    for(let k=0;k<Math.min(Math.round(3*WAREA*.6),far.length);k++) far[k].zone='mil';
  }
  const bairros=cityLayout>=13&&window.bairrosPlan;                       // desenho 13: a cidade tem forma (js/89)
  if(bairros)bairrosPlan(blocks,crash);
  else for(const b of blocks){
    if(b.zone!=='res') continue;
    const r=_rng(), d=Math.hypot(b.cx-WW/2,b.cy-WH/2)/(2400*WSC);
    if(r<.11) b.zone='park';
    else if(r<.16) b.zone='empty';
    else if(d<.38) b.zone='com';
    else if(d<.75){ const q=_rng(); b.zone=q<.4?'com':q<.8?'res':'ind'; }
    else b.zone=_rng()<.55?'res':'ind';
  }
  if(cityLayout>=5&&window.civicPlan)civicPlan(blocks,crash);   // quais quarteiroes tem igreja ou delegacia (js/61)
  if(cityLayout>=10&&window.hospitalPlan)hospitalPlan(blocks,crash);   // quais quarteiroes viram hospital (js/84)
  if(cityLayout>=11&&window.firePlan)firePlan(blocks,crash);   // quais quarteiroes viram quartel dos bombeiros (js/85)
  if(cityLayout>=8&&window.schoolPlan)schoolPlan(blocks,crash);   // quais quarteiroes viram escola (js/82)
  if(cityLayout>=9&&window.marketPlan)marketPlan(blocks,crash);   // quais quarteiroes viram mercado (js/83)
  if(cityLayout>=12&&window.libraryPlan)libraryPlan(blocks,crash);   // quais quarteiroes viram biblioteca (js/86), por ultimo
  if(cityLayout>=13&&window.schoolSobra)schoolSobra(blocks,crash);   // completa as escolas quando faltam quadras largas (js/82)
  if(cityLayout>=14&&window.radioPlan)radioPlan(blocks,crash);   // o marco da torre de radio (js/90), depois de todos para nao mudar o lugar deles
  const praca=cityLayout>=5&&window.plazaBuild;                  // pracas variadas (js/62); antes: so a cruz
  cityGardens=[];
  for(const b of blocks)if(b.zone==='crash'||b.zone==='park'||b.zone==='empty')cityGardens.push({x:b.bx+8,y:b.by+8,w:b.bw-16,h:b.bh-16});
  for(const b of blocks){
    if(b.zone==='crash'){cityPark(b.bx,b.by,b.bw,b.bh,b.cx,b.cy,95);if(praca)plazaBuild(b,blocks);else cityPlaza(b,true);}
    else if(b.zone==='park'){cityPark(b.bx,b.by,b.bw,b.bh);if(praca)plazaBuild(b,blocks);else cityPlaza(b,false);}
    else if(b.zone==='empty') cityRubble(b,rint(5,8));                       // lote vazio com entulho
    else if(b.hospital){b.lots=[];hospitalBlock(b);}
    else if(b.firehouse){b.lots=[];fireBlock(b);}
    else if(b.school){b.lots=[];schoolBlock(b);}
    else if(b.market){b.lots=[];marketBlock(b);}
    else if(b.library){b.lots=[];libraryBlock(b);}
    else if(b.radio){b.lots=[];radioBlock(b);}
    else {
      const n0=blds.length;
      b.lots=cityFillBlock(b.bx,b.by,b.bw,b.bh,b.zone,b.civic,b.bairro?b:null)||[]; if(b.zone==='ind') cityRubble(b,rint(1,3));
      for(const h of blds.slice(n0)){
        const fenced=cityHouseFence(h,b);
        if(cityLayout>=3&&!fenced&&b.zone==='res'&&h.type==='house'&&window.cityFrontLawn)cityFrontLawn(h,b);   // casa sem cerca ganha gramado e caminho na frente (js/52)
      }
    }
  }
  cityBlocks=blocks;
  if(cityLayout>=3&&window.cityPlanLots)cityPlanLots(blocks);   // lotes vazios, arvores, adereços (js/52)
  // bairros (usados para espalhar zumbis iniciais): longe do ponto de partida
  const cand=shuffle(blocks.filter(b=>b!==crash&&Math.hypot(b.cx-crash.cx,b.cy-crash.cy)>520&&b.zone!=='park'&&b.zone!=='empty'));
  for(let k=0;k<Math.min(Math.round(12*WAREA*.7),cand.length);k++) towns.push({x:cand[k].cx,y:cand[k].cy,mil:cand[k].zone==='mil'});
}
/* cerquinha branca em volta de algumas casas (estilo americano), com portinha na frente da porta. So um hash da posicao: nao sorteia nada. */
function cityHouseFence(h,b){
  if(h.type!=='house'||(((h.x*73856093)^(h.y*19349663))>>>0)%100>=55)return false;
  /* quintal: tenta o maior (2 casas de grade nas laterais, ate 6 nos fundos, 3 na frente), depois menores, conforme o espaco livre.
     Tudo alinhado a grade de 16 px (a mesma dos canteiros), para dar para arar e plantar dentro dele. */
  let X0,Y0,X1,Y1,found=false;
  for(const [sx,bk,fr] of [[2,6,3],[2,5,3],[2,4,3],[2,3,2],[2,2,2],[1,2,2],[1,1,1]]){
    X0=Math.floor(h.x/16)-sx;Y0=Math.floor(h.y/16)-bk;X1=Math.ceil((h.x+h.w)/16)+sx;Y1=Math.ceil((h.y+h.h)/16)+fr;
    const rx=X0*16-6,ry=Y0*16-6,rw=(X1-X0)*16+12,rh=(Y1-Y0)*16+12;
    if(X0*16<b.bx+6||Y0*16<b.by+6||X1*16>b.bx+b.bw-6||Y1*16>b.by+b.bh-6)continue;
    if(cityYards.some(q=>rx<q.x+q.w&&rx+rw>q.x&&ry<q.y+q.h&&ry+rh>q.y))continue;
    if(blds.some(o=>o!==h&&rx<o.x+o.w+4&&rx+rw>o.x-4&&ry<o.y+o.h+4&&ry+rh>o.y-4))continue;
    let ok=true;
    for(let i=X0;i<=X1&&ok;i++)for(const yy of [Y0*16,Y1*16])if(onCityRoad(i*16,yy,4))ok=false;
    for(let j=Y0;j<=Y1&&ok;j++)for(const xx of [X0*16,X1*16])if(onCityRoad(xx,j*16,4))ok=false;
    if(ok){found=true;break;}
  }
  if(!found)return false;
  const L=[];
  for(let i=X0;i<X1;i++){L.push([i,Y0,0,0]);L.push([i,Y1,0,0]);}
  for(let j=Y0;j<Y1;j++){L.push([X0,j,1,0]);L.push([X1,j,1,0]);}
  const gc=Math.min(X1-1,Math.max(X0,Math.floor((h.doorX+h.door/2)/16)));
  const g=L.find(q=>q[2]===0&&q[1]===Y1&&q[0]===gc);if(g)g[3]=1;   // portinha em frente da porta (lado sul)
  fenceCityAdd(L);cityYards.push({x:X0*16-6,y:Y0*16-6,w:(X1-X0)*16+12,h:(Y1-Y0)*16+12});
  /* gramado em volta da casa (quatro faixas, nunca por baixo dela), caminho do portao ate a porta, arbustos, flores e caixa de correio.
     Tudo por hash da posicao: nao sorteia nada. */
  const x0=X0*16,y0=Y0*16,x1=X1*16,y1=Y1*16,hx=h.x,hy=h.y,hx1=h.x+h.w,hy1=h.y+h.h;
  const lawn=(x,y,w,hh)=>{if(w>2&&hh>2)cityGardens.push({x,y,w,h:hh});};
  lawn(x0,y0,x1-x0,hy-y0);lawn(x0,hy1,x1-x0,y1-hy1);lawn(x0,hy,hx-x0,h.h);lawn(hx1,hy,x1-hx1,h.h);
  const gx=gc*16+8,dc=Math.round(h.doorX+h.door/2),py0=hy1+5;
  cityPaths.push({x:gx-6,y:py0,w:12,h:y1-py0});
  if(Math.abs(gx-dc)>3)cityPaths.push({x:Math.min(gx,dc)-6,y:py0,w:Math.abs(gx-dc)+12,h:10});
  const hh=k=>(((h.x*73856093)^(h.y*19349663)^(k*83492791))>>>0)%1000/1000;
  let k=0;
  for(let bx=x0+12;bx<x1-8;bx+=20,k++){if(Math.abs(bx-gx)<16||hh(k)<.3)continue;cityDecor.push({x:bx,y:y1-6,t:'bush',c:Math.floor(hh(k+50)*3)});}
  for(let by=hy+14;by<hy1-8;by+=26,k++){if(hh(k)<.45)continue;cityDecor.push({x:x0+4,y:by,t:'bush',c:Math.floor(hh(k+50)*3)});if(hh(k+9)<.7)cityDecor.push({x:x1-4,y:by,t:'bush',c:Math.floor(hh(k+60)*3)});}
  for(let i=0;i<5;i++){const fx=Math.round(hx+6+hh(70+i)*(h.w-12)),fy=hy1+7+Math.floor(hh(80+i)*8);if(cityPaths.some(q=>fx>q.x-3&&fx<q.x+q.w+3&&fy>q.y-3&&fy<q.y+q.h+3))continue;cityDecor.push({x:fx,y:fy,t:'flower',c:Math.floor(hh(90+i)*4)});}
  cityDecor.push({x:(gc+1)*16+10,y:y1+7,t:'mail',c:Math.floor(hh(99)*3)});
  /* poco no fundo do quintal (so 2 no mapa inteiro, so aqui: nunca em praca). Fica entre a cerca dos fundos e a casa, longe da portinha e dos arbustos. */
  if(hy-y0>=40&&window.wellCand){
    const wx=Math.round(x0+24+hh(121)*Math.max(0,(x1-x0)-48)),wy=Math.round(y0+24+hh(122)*Math.max(0,hy-y0-38));
    if(wy<=hy-14)wellCand(wx,wy);   // todos os quintais com fundo livre sao candidatos; so 2 viram poco (js/23)
  }
  return true;
}
function cityFree(x,y,hw,hh){
  for(const q of cityYards) if(x+hw>q.x&&x-hw<q.x+q.w&&y+hh>q.y&&y-hh<q.y+q.h) return false;
  for(const b of blds) if(x+hw>b.x-6&&x-hw<b.x+b.w+6&&y+hh>b.y-6&&y-hh<b.y+b.h+6) return false;
  for(const v of vehicles) if(Math.abs(v.x-x)<hw+22&&Math.abs(v.y-y)<hh+22) return false;
  return !onCityRoad(x,y,Math.max(hw,hh));
}
function genCityVehicles(vId,carCols){
  const place=(x,y,face)=>{
    for(const v of vehicles) if(Math.abs(v.x-x)<95&&Math.abs(v.y-y)<95) return;     // espaçados: rua sempre passável
    for(const q of cityInter) if(x>q.x-36&&x<q.x+q.w+36&&y>q.y-36&&y<q.y+q.h+36) return; // nunca no cruzamento
    vehicles.push({id:vId++,x:Math.round(x),y:Math.round(y),w:36,h:20,col:pick(carCols),looted:false,spd:0,face:face,hp:VEH.car.hp,maxHp:VEH.car.hp});
  };
  for(const r of roads){
    const n=rint(3,5);
    for(let k=0;k<n;k++){
      if(!r.vert){ const south=_rng()<.5; place(r.x+120+_rng()*(r.w-240), r.y+r.h*(south?.75:.25), south?0:Math.PI); }
      else { const east=_rng()<.5; place(r.x+r.w*(east?.75:.25), r.y+120+_rng()*(r.h-240), east?-Math.PI/2:Math.PI/2); }
    }
  }
  // carros na frente de garagens e postos (ao lado da porta, sem bloqueá-la)
  for(const b of blds){
    if((b.type!=='garage'&&b.type!=='gas')||_rng()>.6) continue;
    const cx=b.doorX+b.door+26, cy=b.y+b.h+20;
    if(cx>b.x+b.w-6) continue;
    /* ha vaga pintada na frente? entao ele estaciona nela, de ponta e de frente para a loja (face -90 graus), igual ao desenho das vagas */
    const bay=window.cityBayCar?cityBayCar(cx,cy,b.doorX,b.doorX+b.door):null;
    if(bay){if(cityFree(bay.x,bay.y,8,14)) vehicles.push({id:vId++,x:bay.x,y:bay.y,w:36,h:20,col:pick(carCols),looted:false,spd:0,face:-Math.PI/2,hp:VEH.car.hp,maxHp:VEH.car.hp});continue;}
    if(window.cityInBay&&cityInBay(cx,cy,18,10)) continue;   // sem vaga dele, mas o lugar de sempre cai na vaga de outra loja: nao estaciona atravessado
    if(cityFree(cx,cy,18,10)) vehicles.push({id:vId++,x:cx,y:cy,w:36,h:20,col:pick(carCols),looted:false,spd:0,face:0,hp:VEH.car.hp,maxHp:VEH.car.hp});
  }
  if(window.marketCars)vId=marketCars(vId,carCols);   // carros nas vagas dos mercados (js/83)
  return vId;
}
function cityLamps(){
  const inBand=(x,y)=>cityInter.some(q=>x>q.x-26&&x<q.x+q.w+26&&y>q.y-26&&y<q.y+q.h+26);
  const MIN=112,placed=[];   // distancia minima entre postes (antes os de duas ruas que se cruzam podiam ficar colados)
  const put=(x,y)=>{
    if(inBand(x,y))return;
    const sd=_rng();   // sorteia como antes (mesmo quando o poste e descartado), assim o resto do mundo nasce igual
    if(placed.some(q=>Math.hypot(q.x-x,q.y-y)<MIN))return;
    const d={x:x,y:y,type:'lamp',solid:true,seed:sd};placed.push(d);decorations.push(d);
  };
  for(const r of roads){
    let side=1;
    if(!r.vert){
      for(let x=r.x+110;x<r.x+r.w-80;x+=150){ side=-side; put(x,side>0?r.y+r.h+4:r.y-4); }
    } else {
      for(let y=r.y+110;y<r.y+r.h-80;y+=150){ side=-side; put(side>0?r.x+r.w+4:r.x-4,y); }
    }
  }
}

/* ====================== VILAS (Floresta / Deserto / Neve) ======================
   Cada vila é feita em fileiras de prédios com uma rua em frente às portas (que ficam no lado sul).
   As ruas nascem junto com a vila e as estradas entre vilas só são traçadas por trajetos que não tocam
   nenhum prédio — nada de estrada atravessando casa. */
function bldSizeRural(type){
  return bldDims(type);
}
function ruralPickType(mil){
  if(mil&&_rng()<0.55) return 'mil';
  const r=_rng();
  if(selectedMap==='desert') return r<.25?'barn':(r<.5?'shop':'house');
  return r<.3?'cabin':(r<.55?'shop':'house');
}
function genTown(cx,cy,mil){
  const RD=34, FRONT=26, BACK=30, GAP0=44, MAXW=920;
  const rows=mil?2:rint(1,3), data=[];
  for(let r=0;r<rows;r++){
    const list=[]; let x=0,hmax=0;
    const target=mil?rint(2,3):rint(2,4);
    for(let k=0;k<target*3&&list.length<target;k++){
      const type=ruralPickType(mil), sz=bldSizeRural(type);
      if(x+sz[0]>MAXW) break;
      if(list.length>0&&_rng()<.12){ x+=Math.round(sz[0]*.5)+GAP0; continue; }   // lote vazio
      list.push({type:type,w:sz[0],h:sz[1],x:x});
      x+=sz[0]+rint(GAP0,GAP0+36);
      if(sz[1]>hmax) hmax=sz[1];
    }
    if(!list.length){ const type=ruralPickType(mil), sz=bldSizeRural(type); list.push({type:type,w:sz[0],h:sz[1],x:0}); hmax=sz[1]; }
    const last=list[list.length-1];
    data.push({list:list,W:last.x+last.w,hmax:hmax});
  }
  let W=0,H=0;
  for(const d of data){ if(d.W>W) W=d.W; H+=d.hmax+FRONT+RD+BACK; }
  H-=BACK;
  const ox=Math.round(cx-W/2), oy=Math.round(cy-H/2);
  if(ox-60<40||oy-20<40||ox+W+60>WW-40||oy+H+20>WH-40) return null;
  let y=oy; const hubs=[];
  for(const d of data){
    const off=Math.round((rint(0,1)?0:(W-d.W)/2));
    for(const b of d.list) addBuilding(ox+off+Math.round(b.x), y+d.hmax-b.h, b.w, b.h, b.type); // alinhado embaixo: porta dá para o vão e a rua
    const roadY=y+d.hmax+FRONT;
    roads.push({x:ox-47,y:roadY,w:W+47+44,h:RD,vert:false});
    hubs.push(roadY+RD/2);
    y=roadY+RD+BACK;
  }
  roads.push({x:ox-47,y:Math.round(hubs[0]-RD/2),w:RD,h:Math.round(hubs[hubs.length-1]-hubs[0]+RD),vert:true});
  for(const hy of hubs) roadLineAdd([[ox-30,hy],[ox+W+44-RD/2,hy]],RD,.35);   // linha central de cada rua (arquivo 34); a ponta redonda fecha onde o retangulo acaba
  roadLineAdd([[ox-30,hubs[0]],[ox-30,hubs[hubs.length-1]]],RD,.35);
  return {x:cx,y:cy,mil:mil,hubx:ox-30,huby:Math.round(hubs[0])};
}
function genRural(){
  const count=Math.max(selectedMap==='desert'?4:6,Math.round((selectedMap==='desert'?4:6)*WAREA*.8*FL.towns));
  const spots=[]; let tries=0;
  while(spots.length<count&&tries<2500*WAREA){
    tries++;
    const x=rnd(450,WW-450), y=rnd(450,WH-450);
    if(spots.every(t=>Math.hypot(t.x-x,t.y-y)>800)) spots.push({x:x,y:y});
  }
  // bases militares: as duas últimas vilas (quando há 3 ou mais)
  const nMil=Math.max(2,Math.round(spots.length*(selectedMap==='desert'?.45:.33)));
  spots.forEach((p,i)=>{ p.mil=spots.length>=3&&i>=spots.length-nMil; });
  for(const p of spots){
    let t=null;
    for(let a=0;a<12&&!t;a++){
      // se a vila não couber no mapa naquele ponto, desloca para dentro e tenta de novo
      t=genTown(clamp(p.x+(a?rnd(-90,90):0),380,WW-380), clamp(p.y+(a?rnd(-90,90):0),380,WH-380), p.mil);
    }
    if(t) towns.push(t);
  }
  // estradas entre vilas: só trajetos livres de prédios
  const HW=28, MARG=24;
  const hit=r=>blds.some(b=>r.x<b.x+b.w+MARG&&r.x+r.w>b.x-MARG&&r.y<b.y+b.h+MARG&&r.y+r.h>b.y-MARG);
  const H=(x1,x2,y)=>({x:Math.round(Math.min(x1,x2)-HW/2),y:Math.round(y-HW/2),w:Math.round(Math.abs(x2-x1)+HW),h:HW,vert:false});
  const V=(x,y1,y2)=>({x:Math.round(x-HW/2),y:Math.round(Math.min(y1,y2)-HW/2),w:HW,h:Math.round(Math.abs(y2-y1)+HW),vert:true});
  const routes=(A,B)=>{
    const out=[   // cada trajeto leva a sua linha central (pts), usada so no desenho (arquivo 34)
      Object.assign([H(A.hubx,B.hubx,A.huby),V(B.hubx,A.huby,B.huby)],{pts:[[A.hubx,A.huby],[B.hubx,A.huby],[B.hubx,B.huby]]}),
      Object.assign([V(A.hubx,A.huby,B.huby),H(A.hubx,B.hubx,B.huby)],{pts:[[A.hubx,A.huby],[A.hubx,B.huby],[B.hubx,B.huby]]})
    ];
    for(const f of [.5,.3,.7,.15,.85]){      // H-V-H
      const mx=A.hubx+(B.hubx-A.hubx)*f;
      out.push(Object.assign([H(A.hubx,mx,A.huby),V(mx,A.huby,B.huby),H(mx,B.hubx,B.huby)],{pts:[[A.hubx,A.huby],[mx,A.huby],[mx,B.huby],[B.hubx,B.huby]]}));
    }
    const mid=(A.huby+B.huby)/2, lo=Math.min(A.huby,B.huby), hi=Math.max(A.huby,B.huby);
    for(const my of [mid,mid-120,mid+120,mid-250,mid+250,lo-130,hi+130]){   // V-H-V
      if(my<80||my>WH-80) continue;
      out.push(Object.assign([V(A.hubx,A.huby,my),H(A.hubx,B.hubx,my),V(B.hubx,my,B.huby)],{pts:[[A.hubx,A.huby],[A.hubx,my],[B.hubx,my],[B.hubx,B.huby]]}));
    }
    return out;
  };
  const tryLink=(A,B)=>{
    const ok=routes(A,B).find(o=>!o.some(hit));
    if(ok){ for(const r of ok) roads.push(r); roadLineAdd(ok.pts,HW,1); return true; }
    return false;
  };
  // 1) cada vila liga à mais próxima já ligada; se não houver trajeto livre, tenta as outras por distância
  for(let i=1;i<towns.length;i++){
    const A=towns[i];
    const order=towns.slice(0,i).sort((p,q)=>Math.hypot(p.hubx-A.hubx,p.huby-A.huby)-Math.hypot(q.hubx-A.hubx,q.huby-A.huby));
    for(const B of order) if(tryLink(A,B)) break;
  }
  // 2) garante rede única: vilas isoladas tentam ligar com qualquer vila do grupo principal
  const touch=(p,q)=>p.x<=q.x+q.w&&p.x+p.w>=q.x&&p.y<=q.y+q.h&&p.y+p.h>=q.y;
  for(let pass=0;pass<3;pass++){
    const comp=roads.map((_,i)=>i), find=i=>comp[i]===i?i:(comp[i]=find(comp[i]));
    for(let i=0;i<roads.length;i++) for(let j=i+1;j<roads.length;j++) if(touch(roads[i],roads[j])) comp[find(i)]=find(j);
    const grp=t=>find(roads.findIndex(r=>t.hubx>=r.x&&t.hubx<=r.x+r.w&&t.huby>=r.y&&t.huby<=r.y+r.h));
    const g0=grp(towns[0]);
    let linked=false;
    for(const A of towns){
      if(grp(A)===g0) continue;
      const order=towns.filter(B=>grp(B)===g0).sort((p,q)=>Math.hypot(p.hubx-A.hubx,p.huby-A.huby)-Math.hypot(q.hubx-A.hubx,q.huby-A.huby));
      for(const B of order) if(tryLink(A,B)){linked=true;break;}
    }
    if(!linked) break;
  }
}
function ruralCarFree(x,y){
  for(const b of blds) if(x+18>b.x-4&&x-18<b.x+b.w+4&&y+10>b.y-4&&y-10<b.y+b.h+4) return false;
  for(const r of roads) if(x+18>r.x&&x-18<r.x+r.w&&y+10>r.y&&y-10<r.y+r.h) return false;
  for(const v of vehicles) if(Math.abs(v.x-x)<44&&Math.abs(v.y-y)<26) return false;
  return true;
}
function vehKind(v){return selectedMap==='snow'?'sled':selectedMap==='desert'?'buggy':selectedMap==='forest'?'atv':'car';}
const SLED_COLS=['#c03030','#2a6ab0','#e0a020','#2a8a50'],BUGGY_COLS=['#d08a30','#b04a2a','#d8c898','#4a8a8a'],ATV_COLS=['#3a6a2a','#b0452a','#c8a040','#4a5a3a'];
function genRuralVehicles(vId,carCols){
  const add=(x,y,face)=>{
    if(selectedMap==='snow'){vehicles.push({id:vId++,x:Math.round(x),y:Math.round(y),w:28,h:14,col:pick(SLED_COLS),looted:false,spd:0,face:face,hp:VEH.sled.hp,maxHp:VEH.sled.hp});return;}
    if(selectedMap==='forest'){vehicles.push({id:vId++,x:Math.round(x),y:Math.round(y),w:28,h:18,col:pick(ATV_COLS),looted:false,spd:0,face:face,hp:VEH.atv.hp,maxHp:VEH.atv.hp});return;}
    if(selectedMap==='desert'){vehicles.push({id:vId++,x:Math.round(x),y:Math.round(y),w:34,h:22,col:pick(BUGGY_COLS),looted:false,spd:0,face:face,hp:VEH.buggy.hp,maxHp:VEH.buggy.hp});return;}
    vehicles.push({id:vId++,x:Math.round(x),y:Math.round(y),w:36,h:20,col:pick(carCols),looted:false,spd:0,face:face,hp:VEH.car.hp,maxHp:VEH.car.hp});};
  // nas ruas e estradas (faixa da direita), bem espaçados
  for(const r of roads){
    const len=r.vert?r.h:r.w;
    if(len<160) continue;
    const n=Math.max(1,Math.floor(len/520));
    for(let k=0;k<n;k++){
      if(_rng()>.7) continue;
      let x,y,face;
      if(!r.vert){ const south=_rng()<.5; x=r.x+70+_rng()*(len-140); y=r.y+r.h*(south?.72:.28); face=south?0:Math.PI; }
      else{ const east=_rng()<.5; y=r.y+70+_rng()*(len-140); x=r.x+r.w*(east?.72:.28); face=east?-Math.PI/2:Math.PI/2; }
      let clear=true;
      for(const v of vehicles) if(Math.abs(v.x-x)<130&&Math.abs(v.y-y)<130){clear=false;break;}
      if(clear) add(x,y,face);
    }
  }
  // estacionados ao lado da porta (sem bloquear a entrada)
  for(const b of blds){
    if(b.type==='mil'||_rng()>.22) continue;
    const cx=b.doorX+b.door+26, cy=b.y+b.h+14;
    if(cx+18>b.x+b.w) continue;
    if(ruralCarFree(cx,cy)) add(cx,cy,0);
  }
  return vId;
}
/* ============ MARCOS: Templo Enterrado (deserto) e Acampamento da Expedição (neve) ============ */
let LM=null,chestList=[],prints=[],tracks=[];   // prints: pegadas a pe; tracks: marcas de pneu e esqui dos veiculos
function genLandmark(seed){
  LM=null;chestList=[];
  if(selectedMap!=='desert'&&selectedMap!=='snow')return;
  const isD=selectedMap==='desert';
  const rr=mkRr(((seed|0)*40503+(isD?7:13))^0x9E3779B9);
  const F=findSpot(rr,isD?[[190,150],[160,128]]:[[160,124],[140,110]]);
  if(!F)return;
  F.cx=Math.round(F.x+F.w/2);F.cy=Math.round(F.y+F.h/2);F.kind=isD?'temple':'camp';F.seen=false;
  const m=14,inR=o=>o.x>F.x-m&&o.x<F.x+F.w+m&&o.y>F.y-m&&o.y<F.y+F.h+m;
  trees=trees.filter(o=>!inR(o));rocks=rocks.filter(o=>!inR(o));decorations=decorations.filter(o=>!inR(o));
  items=items.filter(o=>!inR(o));animals=animals.filter(o=>!inR(o));
  const add=(type,x,y,solid,extra)=>{const d=Object.assign({x:Math.round(x),y:Math.round(y),type:type,solid:!!solid,seed:rr()},extra||{});decorations.push(d);return d;};
  const ch=(x,y,kind,main)=>{const d=add('chest',x,y,true,{kind:kind,main:!!main,open:false});chestList.push(d);};
  const {cx,cy}=F;
  if(isD){
    // muralha em ruínas com quatro entradas
    for(let x=F.x+6;x<=F.x+F.w-6;x+=11){
      for(const ey of [F.y+4,F.y+F.h-2]){ if(Math.abs(x-cx)<22)continue; if(rr()<.3)continue; add('ruinwall',x,ey,true); }
    }
    for(let y=F.y+14;y<=F.y+F.h-12;y+=11){
      for(const ex of [F.x+4,F.x+F.w-4]){ if(Math.abs(y-cy)<22)continue; if(rr()<.3)continue; add('ruinwall',ex,y,true); }
    }
    for(const [px,py] of [[F.x+8,F.y+8],[F.x+F.w-8,F.y+8],[F.x+8,F.y+F.h-4],[F.x+F.w-8,F.y+F.h-4]])add('pillar',px,py,true);
    for(const [px,py] of [[cx-44,cy-24],[cx+44,cy-24],[cx-44,cy+30],[cx+44,cy+30]])add('pillar',px,py,true);
    for(const sx of [-30,30]){add('statue',cx+sx,F.y+F.h-12,true);add('statue',cx+sx,F.y+16,true);}
    ch(cx,cy-10,'gold',true);ch(cx-70,cy+22,'sand',false);ch(cx+70,cy+22,'sand',false);
  }else{
    campfires.push({x:cx,y:cy,t:0,flicker:0});
    add('oldtent',cx-54,cy-20,true);add('oldtent',cx+56,cy-18,true);add('oldtent',cx-38,cy+38,true);
    add('crate',cx+24,cy-34,true);add('crate',cx+36,cy-32,true);add('crate',cx-18,cy-40,true);
    add('sled',cx+46,cy+34,false);add('flag',cx,cy-52,true);
    add('frozen',cx-16,cy+12,false);add('frozen',cx+14,cy+14,false);add('frozen',cx+2,cy-14,false);
    ch(cx+34,cy+8,'ice',true);ch(cx-54,cy-3,'ice',false);ch(cx+58,cy-1,'ice',false);
  }
  LM=F;
  lampList=decorations.filter(d=>d.type==='lamp');
}
function nearestChest(){
  let b=null,bd=26;
  for(const c of chestList){if(c.open)continue;const d=Math.hypot(c.x-P.x,c.y-P.y);if(d<bd){bd=d;b=c;}}
  return b;
}
function nearestCactus(){
  if(selectedMap!=='desert')return null;
  let b=null,bd=24;
  for(const n of querySolidNear(P.x,P.y,26)){
    if(n.kind!=='decor'||!n.ref||(n.ref.type!=='cactus_bg'&&n.ref.type!=='cactus_tall'))continue;
    if(n.ref.sap&&T<n.ref.sap)continue;
    const d=Math.hypot(n.x-P.x,n.y-P.y);if(d<bd){bd=d;b=n.ref;}
  }
  return b;
}
const LM_SIDE_D=['water','water','food','bandage','ammo','cloth','cloth','food'];
const LM_SIDE_S=['cookedmeat','food','bandage','wood','cloth','ammo','water','cloth'];
function chestLoot(c){
  const isD=selectedMap==='desert',out=[];
  if(c.main){
    out.push(isD?'turban':'medkit',isD?'shotgun':'smg','ammo','ammo','medkit');
    out.push(isD?'water':'cookedmeat',isD?'water':'cookedmeat');
  }else{
    const tb=isD?LM_SIDE_D:LM_SIDE_S,n=2+(Math.random()<.5?1:0);
    for(let i=0;i<n;i++)out.push(tb[Math.floor(Math.random()*tb.length)]);
    if(Math.random()<.18)out.push('medkit');
  }
  return out;
}
function openChest(c,remote){
  if(c.open)return;
  c.open=true;
  for(let i=0;i<10;i++)parts.push({x:c.x+rnd(-6,6),y:c.y-8,vx:rnd(-30,30),vy:rnd(-60,-20),t:.6,c:c.kind==='gold'?'#f0c830':c.kind==='ice'?'#c8e4f4':'#c0a060'});
  beep(300,.1,'triangle',.06,160);setTimeout(()=>beep(520,.12,'sine',.05,200),90);
  if(!remote){
    const loot=chestLoot(c),n=loot.length;
    loot.forEach((t,i)=>{
      const a=-1.2+(i/Math.max(1,n-1))*(Math.PI+2.4)+1.57,r=15+(i%2)*5;
      let x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r+6;
      if(solidPoint(x,y,3)){x=c.x;y=c.y+16;}
      items.push({t:t,x:x,y:y});
      if(MP.active)sendEvt('itemAdded',{t:t,x:x,y:y});
    });
    if(MP.active)sendEvt('chestOpen',{x:c.x,y:c.y});
    if(window.PROG)PROG.ev('bau');   // Exploracao
    if(c.main)toast(c.kind==='gold'?'Você abriu o baú do templo!':'Você abriu o baú da expedição!');
    if(c.main)try{track(c.kind==='gold'?'temple':'expedition');}catch(e){}
  }
  if(c.main&&(!MP.active||MP.isHost))lmCurse(c);
}
function lmCurse(c){
  const isD=c.kind==='gold';
  if(MP.active)sendEvt('curse',{d:isD?1:0});
  setTimeout(()=>{toast(isD?'A maldição do templo desperta! Tempestade e mortos-vivos':'Uma nevasca cai e algo se move no gelo!');},900);
  const wx=isD?'sand':'snow';wxF=weather===wx?Math.max(wxF,.5):.5;   // a tempestade da maldicao chega mais depressa que a natural
  weather=wx;setRain(false);weatherTimer=100;weatherParticles=[];
  const kinds=isD?[0,0,1,5,6]:[0,0,2,1,5];
  kinds.forEach((k,i)=>{
    for(let t=0;t<40;t++){
      const a=rnd(0,6.283),d=rnd(110,420),x=c.x+Math.cos(a)*d,y=c.y+Math.sin(a)*d;
      if(x<40||y<40||x>WW-40||y>WH-40||solidPoint(x,y,12)||bldNear(x,y,18)||inAnyView(x,y,100))continue;
      spawnZ(x,y,k);const z=zombies[zombies.length-1];if(z){z.alert=9;z.tx=c.x;z.ty=c.y;}
      break;
    }
  });
}
function updateLM(dt){
  if(!P)return;
  if(LM&&!LM.seen&&Math.hypot(P.x-LM.cx,P.y-LM.cy)<300){
    LM.seen=true;toast(LM.kind==='temple'?'Você avistou o Templo Enterrado':'Você avistou o Acampamento da Expedição');
  }
  const beach=selectedMap==='city'&&!!ORLA;
  if(selectedMap!=='desert'&&selectedMap!=='snow'&&!beach){if(prints.length)prints.length=0;if(tracks.length)tracks.length=0;return;}
  // pegadas na areia e na neve (o jogador e os zumbis por perto)
  const mark=(o,big)=>{
    if(beach&&!onSand(o.x,o.y)){o._lp=null;return;}   // na praia so a areia marca
    const lp=o._lp;
    if(!lp){o._lp={x:o.x,y:o.y,s:1};return;}
    const dx=o.x-lp.x,dy=o.y-lp.y;
    if(dx*dx+dy*dy>(big?11:9)*(big?11:9)){
      lp.s=-lp.s;
      prints.push({x:o.x,y:o.y,a:Math.atan2(dy,dx),s:lp.s,l:selectedMap==='snow'?(big?80:60):(big?40:30),z:!!big});
      lp.x=o.x;lp.y=o.y;
      if(prints.length>260)prints.shift();
    }
  };
  if(!P.inVehicle&&!P.inside&&!P.dead&&!pointInLake(P.x,P.y))mark(P,false);
  for(const z of zombies){if(z.dead||Math.abs(z.x-P.x)>260||Math.abs(z.y-P.y)>200)continue;if(z.moving!==false&&!z.nl)mark(z,true);}
  const pdec=selectedMap==='snow'&&weather==='snow'?wxMix(2.2+blizzK*3):1;   // nevando, a neve cobre as pegadas bem mais rápido
  for(let k=prints.length-1;k>=0;k--){prints[k].l-=dt*pdec;if(prints[k].l<=0)prints.splice(k,1);}
  updateTracks(dt);
}
function drawPrints(vx0,vx1,vy0,vy1){
  drawTracks(vx0,vx1,vy0,vy1);
  if(!prints.length)return;
  const col=selectedMap==='snow'?'#9fb2c4':selectedMap==='city'?'#8f7640':'#a5854a';
  ctx.fillStyle=col;
  for(const p of prints){
    if(p.x<vx0||p.x>vx1||p.y<vy0||p.y>vy1)continue;
    ctx.globalAlpha=Math.min(1,p.l/10)*.55;
    const nx=Math.round(-Math.sin(p.a)*2*p.s),ny=Math.round(Math.cos(p.a)*2*p.s),sh=p.l<6?1:0;   // quase cobertas: encolhem
    ctx.fillRect(Math.round(p.x+nx)-1,Math.round(p.y+ny),(p.z?3:2)-sh,(p.z?4:3)-sh);
  }
  ctx.globalAlpha=1;
}
/* marcas dos veiculos: duas linhas paralelas atras de quem anda (esqui na neve, pneu na areia), somem com o tempo (mais rapido nevando) */
const TRACK_W={sled:5,buggy:9,atv:6,car:8};
function updateTracks(dt){
  const sn=selectedMap==='snow',beach=selectedMap==='city'&&!!ORLA;
  for(const v of vehicles){
    if(v.destroyed||v.dying||Math.abs(v.spd||0)<8){v._tp=null;continue;}
    if(beach&&!onSand(v.x,v.y)){v._tp=null;continue;}
    const lp=v._tp;if(!lp){v._tp={x:v.x,y:v.y};continue;}
    const dx=v.x-lp.x,dy=v.y-lp.y;
    if(dx*dx+dy*dy>36){
      const k=vehKind(v);
      tracks.push({x:v.x,y:v.y,px:lp.x,py:lp.y,w:TRACK_W[k]||7,l:sn?150:80,sk:k==='sled'});
      v._tp={x:v.x,y:v.y};
      if(tracks.length>420)tracks.shift();
    }
  }
  const dec=sn&&weather==='snow'?wxMix(2.2+blizzK*3):1;
  for(let k=tracks.length-1;k>=0;k--){tracks[k].l-=dt*dec;if(tracks[k].l<=0)tracks.splice(k,1);}
}
function drawTracks(vx0,vx1,vy0,vy1){
  if(!tracks.length)return;
  const sn=selectedMap==='snow',dk=sn?'#8da3b8':selectedMap==='city'?'#8f7640':'#a5854a',lt=sn?'#f4f8fc':'#e0c890';
  ctx.lineCap='butt';
  for(const t of tracks){
    if(Math.max(t.x,t.px)<vx0||Math.min(t.x,t.px)>vx1||Math.max(t.y,t.py)<vy0||Math.min(t.y,t.py)>vy1)continue;
    const a=Math.atan2(t.y-t.py,t.x-t.px),nx=-Math.sin(a),ny=Math.cos(a),al=Math.min(1,t.l/14)*(sn?.6:.5);
    for(const sd of [-1,1]){
      const ox=nx*t.w*.5*sd,oy=ny*t.w*.5*sd;
      ctx.globalAlpha=al;ctx.strokeStyle=dk;ctx.lineWidth=t.sk?2:3;
      ctx.beginPath();ctx.moveTo(Math.round(t.px+ox),Math.round(t.py+oy));ctx.lineTo(Math.round(t.x+ox),Math.round(t.y+oy));ctx.stroke();
      ctx.globalAlpha=al*.6;ctx.strokeStyle=lt;ctx.lineWidth=1;   // borda clara do sulco
      ctx.beginPath();ctx.moveTo(Math.round(t.px+ox-ny*1.5*sd*0),Math.round(t.py+oy-1));ctx.lineTo(Math.round(t.x+ox),Math.round(t.y+oy-1));ctx.stroke();
    }
  }
  ctx.globalAlpha=1;
}
function drawLMFlat(vx0,vx1,vy0,vy1){
  const F=LM;if(!F)return;
  if(F.x>vx1||F.x+F.w<vx0||F.y>vy1||F.y+F.h<vy0)return;
  if(F.kind==='temple'){
    R(F.x,F.y,F.w,F.h,'#bfa070');
    for(let x=F.x;x<F.x+F.w;x+=16)R(x,F.y,1,F.h,'#ab8f5d');
    for(let y=F.y;y<F.y+F.h;y+=16)R(F.x,y,F.w,1,'#ab8f5d');
    R(F.x,F.y,F.w,3,'#8a6e44');R(F.x,F.y+F.h-3,F.w,3,'#8a6e44');R(F.x,F.y,3,F.h,'#8a6e44');R(F.x+F.w-3,F.y,3,F.h,'#8a6e44');
    // caminho com hieróglifos até o altar
    R(F.cx-9,F.cy+16,18,F.y+F.h-(F.cy+16),'#d2b57c');
    for(let y=F.cy+22;y<F.y+F.h-6;y+=12){R(F.cx-6,y,3,5,'#8a6e44');R(F.cx+3,y,3,5,'#8a6e44');R(F.cx-1,y+1,2,3,'#a8442a');}
    // altar em degraus, em visao 3/4: cada degrau mostra o topo e a frente (luz a noroeste)
    for(const [dx,top,w,h,col] of [[-30,-30,60,41,'#a8895a'],[-24,-30,48,34,'#b89a68'],[-16,-30,32,27,'#cdb080']]){
      const x=F.cx+dx,y=F.cy+top;
      R(x,y,w,h,col);R(x,y,w,1,'#dcc290');R(x,y,1,h,'#dcc290');R(x+w-1,y+1,1,h-1,'#8a6e44');   // topo do degrau
      R(x,y+h,w,5,'#7a6240');R(x,y+h,w,1,'#94784e');R(x,y+h+4,w,1,'#5e4a30');                   // frente do degrau
      for(let j=x+8;j<x+w-2;j+=11)R(j,y+h+1,1,3,'#5e4a30');                                     // juntas das pedras
    }
    // dunas invadindo as quinas
    R(F.x+4,F.y+4,26,10,'#e0c890');R(F.x+F.w-34,F.y+F.h-14,30,10,'#e0c890');R(F.x+F.w-24,F.y+6,18,6,'#e0c890');
  }else{
    R(F.x,F.y,F.w,F.h,'#d4dfe8');
    ctx.fillStyle='#bccad6';
    for(let i=0;i<9;i++){const px=F.x+((i*53)%F.w),py=F.y+((i*37)%F.h);ctx.fillRect(px,py,22,8);}
    R(F.cx-26,F.cy-18,52,36,'#aebdca');R(F.cx-20,F.cy-14,40,28,'#9fb0be');
    R(F.x,F.y,F.w,2,'#e8f0f6');R(F.x,F.y+F.h-2,F.w,2,'#e8f0f6');
  }
}
function drawAurora(){
  if(selectedMap!=='snow'||P.inside||dark<.3)return;
  const a=Math.min(.5,(dark-.3)*1.4)*(weather==='snow'?wxMix(.5):1);
  if(a<=.02)return;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';
  const bands=[['rgba(60,255,150,','rgba(40,200,200,',.0,.16],['rgba(120,90,255,','rgba(60,220,200,',.07,.12],['rgba(60,255,190,','rgba(160,90,255,',.13,.1]];
  bands.forEach((b,bi)=>{
    const base=H*(.1+b[2]),hh=H*b[3];
    ctx.beginPath();
    const top=[],bot=[];
    for(let x=0;x<=W+16;x+=16){
      const wv=Math.sin(x*.011+T*.35+bi*2)*H*.05+Math.sin(x*.029+T*.6+bi)*H*.02;
      const th=hh*(.65+.35*Math.sin(x*.017+T*.28+bi*1.7));
      top.push([x,base+wv]);bot.push([x,base+wv+th]);
    }
    ctx.moveTo(top[0][0],top[0][1]);
    for(const q of top)ctx.lineTo(q[0],q[1]);
    for(let i=bot.length-1;i>=0;i--)ctx.lineTo(bot[i][0],bot[i][1]);
    ctx.closePath();
    const g=ctx.createLinearGradient(0,base-H*.05,0,base+hh+H*.05);
    g.addColorStop(0,b[0]+'0)');g.addColorStop(.35,b[0]+(a*.9).toFixed(3)+')');g.addColorStop(1,b[1]+'0)');
    ctx.fillStyle=g;ctx.fill();
  });
  ctx.restore();
}
