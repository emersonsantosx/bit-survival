/* ====================== CIDADE: LOTES, ARVORES E ADEREÇOS (desenho 3, CITY_LAYOUT em js/08) ======================
   Antes as arvores e os adereços da cidade eram sorteados no mapa inteiro e caiam na frente das casas e em vazios. Agora cada coisa tem lugar:
   - arvores de calçada em intervalos regulares (longe de poste, cruzamento, fachada e caminho) e uma arvore por lote residencial, fora do quintal;
   - lote vazio vira terreno baldio: mato (gramado), entulho, uma ou duas arvores e cones; quarteirao vazio ganha um bosquinho;
   - casa sem cerca ganha gramado, caminho ate a porta, arbustos e caixa de correio na frente;
   - hidrante, lixeira e placa na faixa da calçada; lixeira e caixote no vao ao lado dos predios comerciais e industriais.
   So existe para mundos novos (desenho 3): o sorteio muda tudo que nasce depois. Exporta window.cityPlanLots e window.cityFrontLawn. */
(function(){
const SOLID=['crate','trash','hydrant','sign','bench','lamp','dumpster','mailbox','barrier'];
const hsh=(x,y,k)=>(((Math.round(x)*73856093)^(Math.round(y)*19349663)^(k*83492791))>>>0)%1000/1000;
const dist2rect=(x,y,q)=>Math.hypot(Math.max(q.x-x,0,x-(q.x+q.w)),Math.max(q.y-y,0,y-(q.y+q.h)));
const onPath=(x,y,pd)=>cityPaths.some(q=>cityPathHit(q,x,y,pd));
const inYard=(x,y,pd)=>cityYards.some(q=>x>q.x-pd&&x<q.x+q.w+pd&&y>q.y-pd&&y<q.y+q.h+pd);
const deco=(x,y,type)=>decorations.push({x:Math.round(x),y:Math.round(y),type,solid:SOLID.includes(type),seed:_rng()});
const nearDeco=(x,y,r)=>decorations.some(d=>Math.abs(d.x-x)<r&&Math.abs(d.y-y)<r&&Math.hypot(d.x-x,d.y-y)<r);
const inCourt=(x,y,pd)=>cityPaint.some(q=>q.k==='court'&&dist2rect(x,y,q)<pd);   // quadra da escola (js/82)
const nearInter=(x,y,m)=>cityInter.some(q=>x>q.x-m&&x<q.x+q.w+m&&y>q.y-m&&y<q.y+q.h+m);
/* arvore aceita num ponto? (b = quarteirao: so dentro dele) */
function canTree(x,y,b,o){
  o=o||{};
  if(x<b.bx+14||x>b.bx+b.bw-14||y<b.by+14||y>b.by+b.bh-14)return false;
  if(nearInter(x,y,o.inter===undefined?36:o.inter)||inCourt(x,y,12))return false;
  if(onCityRoad(x,y,14))return false;
  for(const q of blds){
    if(dist2rect(x,y,q)<(o.bld||26))return false;
    if(x>q.x-14&&x<q.x+q.w+14&&y>q.y+q.h&&y-(q.y+q.h)<38)return false;   // a copa de uma arvore logo ao sul esconderia a fachada
    const dc=q.doorX+q.door/2;
    if(Math.abs(x-dc)<34&&y>q.y+q.h-8&&y<q.y+q.h+120)return false;   // faixa livre da porta ate a calçada: nada de arvore na frente de quem entra
  }
  if(inYard(x,y,12)||onPath(x,y,14))return false;
  for(const t of trees)if(Math.abs(t.x-x)<(o.sp||42)&&Math.abs(t.y-y)<(o.sp||42)&&Math.hypot(t.x-x,t.y-y)<(o.sp||42))return false;
  if(nearDeco(x,y,24))return false;
  for(const r of rocks)if(Math.hypot(r.x-x,r.y-y)<16)return false;
  return true;
}
const addTree=(x,y,k)=>trees.push({x:Math.round(x),y:Math.round(y),k:k===undefined?(_rng()<.6?8:1):k,hp:4,seed:_rng()});
/* casa sem cerca: gramado, caminho, arbustos e caixa de correio na frente (nada sorteado: so hash da posicao) */
function cityFrontLawn(h,b){
  const x0=Math.max(b.bx+14,h.x-20),x1=Math.min(b.bx+b.bw-14,h.x+h.w+20),y0=h.y+h.h,y1=b.by+b.bh-16;
  if(x1-x0<24||y1-y0<24)return;
  cityGardens.push({x:x0,y:y0,w:x1-x0,h:y1-y0});
  const dc=Math.round(h.doorX+h.door/2),py0=y0+5;
  cityPaths.push({x:dc-6,y:py0,w:12,h:Math.max(8,b.by+b.bh-12-py0)});
  let k=0;
  for(let bx=Math.max(x0+8,h.x+8);bx<Math.min(x1-6,h.x+h.w-6);bx+=22,k++){
    if(Math.abs(bx-dc)<18||hsh(h.x,h.y,k)<.4)continue;
    cityDecor.push({x:bx,y:y0+7,t:'bush',c:Math.floor(hsh(h.x,h.y,k+50)*3)});
  }
  const mx=Math.min(x1-6,Math.max(x0+6,dc+34));
  if(hsh(h.x,h.y,99)<.7)cityDecor.push({x:mx,y:y1-2,t:'mail',c:Math.floor(hsh(h.x,h.y,98)*3)});
}
/* lote vazio: terreno baldio com mato, entulho, uma ou duas arvores e cones */
function vacantLot(L,b){
  const x0=Math.max(b.bx+10,L.x-6),x1=Math.min(b.bx+b.bw-10,L.x+L.w+6),y0=Math.max(b.by+10,L.y),y1=L.front;
  if(x1-x0<40||y1-y0<40)return;
  cityGardens.push({x:x0,y:y0,w:x1-x0,h:y1-y0});
  const n=rint(2,4);
  for(let i=0,g=0;i<n&&g<30;g++){
    const x=rnd(x0+16,x1-16),y=rnd(y0+16,y1-16);
    if(rocks.some(r=>Math.hypot(r.x-x,r.y-y)<22))continue;
    rocks.push({x:Math.round(x),y:Math.round(y),hp:5,k:rint(0,4),seed:_rng()});i++;
  }
  const nt=rint(1,2);
  for(let i=0,g=0;i<nt&&g<30;g++){
    const x=rnd(x0+22,x1-22),y=rnd(y0+26,y1-14);
    if(canTree(x,y,b,{bld:22,inter:20,sp:38})){addTree(x,y);i++;}
  }
  if(_rng()<.6)deco(x0+14,y1-8,'cone');
  if(_rng()<.5)deco(x1-14,y1-8,'cone');
  if(_rng()<.5)deco(rnd(x0+20,x1-20),rnd(y0+20,y1-20),'papers');
}
/* arvores de calçada: ao longo da borda do quarteirao, em intervalos regulares */
function streetTrees(b){
  const z=b.zone,ins=16;
  const edges=[];   // [lado, probabilidade]
  if(z==='res'){edges.push(['s',.7],['n',.45]);}
  else if(z==='com'){edges.push(['n',.3],['w',.4],['e',.4]);}
  else if(z==='ind'||z==='mil'){edges.push(['n',.2]);}
  else if(z==='empty'){edges.push(['s',.5],['n',.5]);}
  for(const [lado,pr] of edges){
    const horiz=lado==='s'||lado==='n',len=horiz?b.bw:b.bh,gap=96;
    for(let t=48+rint(0,24);t<len-40;t+=gap){
      if(_rng()>=pr)continue;
      const x=horiz?b.bx+t:(lado==='w'?b.bx+ins:b.bx+b.bw-ins),y=horiz?(lado==='s'?b.by+b.bh-ins:b.by+ins):b.by+t;
      if(canTree(x,y,b,{bld:20,inter:40,sp:44}))addTree(x,y);
    }
  }
}
/* uma arvore por lote residencial (70%), na lateral, no fundo ou na frente, nunca dentro do quintal cercado */
function lotTrees(b){
  for(const L of b.lots){
    if(!L.b||L.b.type!=='house'||b.zone!=='res'||hsh(L.x,L.y,7)>=.7)continue;
    const h=L.b,mid=h.y+h.h*.55,front=h.y+h.h,dc=h.doorX+h.door/2;
    const C=[[h.x-30,mid],[h.x+h.w+30,mid],[h.x-22,front+28],[h.x+h.w+22,front+28],[h.x+h.w*.2,h.y-26],[h.x+h.w*.8,h.y-26]];
    const r0=Math.floor(hsh(L.x,L.y,8)*C.length);
    for(let i=0;i<C.length;i++){
      const [x,y]=C[(r0+i)%C.length];
      if(y>front&&Math.abs(x-dc)<26)continue;   // livre a frente da porta
      if(canTree(x,y,b,{bld:24,inter:30,sp:40})){addTree(x,y);break;}
    }
  }
}
/* adereços: hidrante, lixeira e placa na faixa da calçada; lixeira e caixote no vao ao lado dos predios comerciais e industriais */
function props(b){
  const sy=b.by+b.bh-10,ny=b.by+10;
  const okP=(x,y)=>!inCourt(x,y,8)&&!nearInter(x,y,34)&&!nearDeco(x,y,34)&&!onPath(x,y,8)&&!inYard(x,y,4)&&!blds.some(q=>Math.abs(x-(q.doorX+q.door/2))<26&&y>q.y+q.h-8&&y<q.y+q.h+120);   // e nunca na faixa da porta
  if(b.zone!=='crash'&&_rng()<.55){   // hidrante num canto
    const x=_rng()<.5?b.bx+44:b.bx+b.bw-44,y=_rng()<.5?sy:ny;
    if(okP(x,y))deco(x,y,'hydrant');
  }
  if(b.zone!=='crash'&&b.zone!=='park'&&_rng()<.3){   // placa de rua
    const x=_rng()<.5?b.bx+30:b.bx+b.bw-30,y=_rng()<.5?sy:ny;
    if(okP(x,y))deco(x,y,'sign');
  }
  for(const L of b.lots||[]){
    if(!L.b)continue;
    const q=L.b,dc=q.doorX+q.door/2;
    if(b.zone==='com'&&_rng()<.5){   // lixeira na calçada, ao lado da porta
      const x=dc+(_rng()<.5?-1:1)*34;
      if(okP(x,sy))deco(x,sy,'trash');
    }
    if((b.zone==='com'||b.zone==='ind'||b.zone==='mil')&&_rng()<(b.zone==='com'?.35:.55)){   // vao lateral: lixeira grande ou caixotes
      const left=_rng()<.5,free=left?q.x-(b.bx+14):(b.bx+b.bw-14)-(q.x+q.w);
      if(free>=46){
        const x=left?q.x-24:q.x+q.w+24,y=q.y+Math.min(40,q.h*.4);
        if(!blds.some(o=>dist2rect(x,y,o)<14)&&!nearDeco(x,y,22))deco(x,y,b.zone==='com'?'dumpster':'crate');
      }
    }
    if(b.zone==='com'&&_rng()<.12){const bxp=dc+(_rng()<.5?-1:1)*56;if(okP(bxp,sy))deco(bxp,sy,'bike');}
  }
}
/* desenho 4: vagas pintadas na frente das lojas (so o piso, sem carcaca de carro) e patio de servico nas industrias */
const BAY_W=22,BAY_D=32;   // vaga: 22 de largura (carro 15) e 32 de fundo (carro 28)
function frontage(b){
  const edge=b.by+b.bh,yards=[];
  for(const L of b.lots||[]){
    if(!L.b)continue;
    const q=L.b,dc=q.doorX+q.door/2,front=q.y+q.h,y0=front+8,y1=Math.min(edge-6,front+40);
    if(q.type==='church')continue;   // igreja: adro livre, sem vagas nem patio
    if(q.type==='house')continue;   // casa (tem gramado e cerca na frente) nunca ganha vaga nem patio, mesmo num quarteirao comercial ou industrial
    if(q.type==='gas'&&b.zone!=='com')continue;   // posto no meio da zona industrial tambem nao ganha patio de galpao
    if(b.zone==='com'&&y1-y0>=BAY_D){
      /* vagas de frente para a loja (o carro entra de ponta): cada uma tem a largura do carro (15) com folga e o comprimento dele (28) com folga;
         a largura total e um numero inteiro de vagas, para as divisorias fecharem nas duas pontas */
      const x0=Math.max(b.bx+16,L.x+4),x1=Math.min(b.bx+b.bw-16,L.x+L.w-4),n=Math.floor((x1-x0)/BAY_W);
      if(n<2)continue;
      /* poste, lixeira, hidrante, bicicleta ou arvore no meio da vaga: aquela vaga nao existe (a fileira se parte em trechos de 2 ou mais vagas) */
      const bx0=Math.round(x0),busy=i=>{const sx=bx0+i*BAY_W-3,ex=sx+BAY_W+6;
        return decorations.some(d=>d.x>sx&&d.x<ex&&d.y>y0-4&&d.y<y0+BAY_D+4)||trees.some(t=>t.x>sx-4&&t.x<ex+4&&t.y>y0-4&&t.y<y0+BAY_D+4);};
      for(let i=0,j;i<n;i=j+1){
        j=i;if(busy(i))continue;
        while(j+1<n&&!busy(j+1))j++;
        if(j-i+1>=2)cityPaint.push({k:'bay',x:bx0+i*BAY_W,y:y0,w:(j-i+1)*BAY_W,h:BAY_D,step:BAY_W});
      }
    }else if((b.zone==='ind'||b.zone==='mil')&&q.w>=70&&q.type!=='police'){
      /* patio: piso demarcado em volta do galpao (laterais e frente), com barreiras na entrada, caixotes empilhados e cones. A frente da porta fica livre */
      const px0=Math.max(b.bx+8,q.x-34),px1=Math.min(b.bx+b.bw-8,q.x+q.w+34);let py0=Math.max(b.by+8,q.y-16);const py1=Math.min(edge-8,front+26);
      for(const o of yards)if(px0<o.x+o.w&&px1>o.x)py0=Math.max(py0,o.y+o.h);   // patio de tras termina onde o da frente comeca
      for(const L2 of b.lots)if(L2.b&&L2.b.type==='house'&&px0<L2.b.x+L2.b.w+30&&px1>L2.b.x-30&&L2.b.y+L2.b.h<=front)py0=Math.max(py0,L2.b.y+L2.b.h+72);   // patio nao invade o gramado e a cerca de uma casa que fica atras
      if(px1-px0<60||py1-py0<40)continue;
      const yd={k:'yard',x:Math.round(px0),y:Math.round(py0),w:Math.round(px1-px0),h:Math.round(py1-py0)};cityPaint.push(yd);yards.push(yd);
      for(const side of [-1,1]){
        const free=side<0?q.x-px0:px1-(q.x+q.w);
        if(free<24)continue;
        const cx=side<0?q.x-free/2:q.x+q.w+free/2,cy=q.y+q.h*.45;
        if(hsh(q.x,q.y,40+side)<.7)for(let i=0;i<(hsh(q.x,q.y,43+side)<.5?2:3);i++){
          const x=cx+(i%2?7:-7),y=cy+i*14;
          if(!nearDeco(x,y,12)&&!blds.some(o=>dist2rect(x,y,o)<14))deco(x,y,'crate');
        }
        const by=front+12,bxp=side<0?px0+16:px1-16;   // barreira na quina da frente do patio
        if(!nearDeco(bxp,by,18)&&!inYard(bxp,by,4)&&Math.abs(bxp-dc)>40)deco(bxp,by,'barrier');
      }
      for(const side of [-1,1]){const cxp=dc+side*34;if(cxp>px0+8&&cxp<px1-8&&!nearDeco(cxp,front+14,14))deco(cxp,front+14,'cone');}
    }
  }
}
/* tudo isto em um quarteirao so (b.zone, b.lots do genCity) */
function cityPlanLots(blocks){
  cityLamps();   // postes primeiro: arvores e adereços desviam deles
  for(const b of blocks){
    if(b.zone==='res'||b.zone==='com'||b.zone==='ind'||b.zone==='mil'){
      for(const L of b.lots||[])if(L.vago)vacantLot(L,b);
    }
  }
  for(const b of blocks){
    if(b.zone==='empty'){   // quarteirao vazio: bosquinho
      const n=rint(3,6);
      for(let i=0,g=0;i<n&&g<60;g++){
        const x=rnd(b.bx+30,b.bx+b.bw-30),y=rnd(b.by+30,b.by+b.bh-30);
        if(canTree(x,y,b,{bld:26,inter:30,sp:40})){addTree(x,y);i++;}
      }
    }
    if(b.zone!=='park'&&b.zone!=='crash')streetTrees(b);
  }
  for(const b of blocks)if(b.zone==='res')lotTrees(b);
  for(const b of blocks)props(b);
  if(cityLayout>=4)for(const b of blocks)frontage(b);
}
/* carro estacionado numa vaga de loja: de ponta, de frente para a loja, no meio da vaga mais perto de (x, y) e longe da porta. Devolve null se nao ha vaga ali */
function cityBayCar(x,y,door0,door1){
  let best=null,bd=1e9;
  for(const q of cityPaint){
    if(q.k!=='bay'||Math.abs(q.y-y)>BAY_D+12||x<q.x-30||x>q.x+q.w+30)continue;
    for(let i=0;i<q.w/q.step;i++){
      const cx=q.x+1+i*q.step+q.step/2,cy=q.y+q.h/2;
      if(cx>door0-12&&cx<door1+12)continue;   // nao tapa a porta
      const d=Math.abs(cx-x)+Math.abs(cy-y);if(d<bd){bd=d;best={x:Math.round(cx),y:Math.round(cy)};}
    }
  }
  return best;
}
function cityInBay(x,y,hw,hh){return cityPaint.some(q=>q.k==='bay'&&x+hw>q.x&&x-hw<q.x+q.w&&y+hh>q.y&&y-hh<q.y+q.h);}
window.cityBayCar=cityBayCar;window.cityInBay=cityInBay;
window.cityPlanLots=cityPlanLots;window.cityFrontLawn=cityFrontLawn;
})();
