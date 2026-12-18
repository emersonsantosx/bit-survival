/* ============ INTERIORES TEMATICOS: casas, cabanas, celeiros, galpoes e bases militares (etapa 3, 4 mapas) ============
   As paredes, portas e passagens continuam as do arquivo 06: so mudam o USO de cada comodo, os moveis, o piso e a decoracao do chao.
   Cada comodo vira um conjunto que faz sentido junto (sofa de frente para a TV com tapete, pia/fogao/geladeira lado a lado, beliches com bau,
   baias com cocho, corredores de porta-paletes) e cada mapa tem o seu toque (lenha e aquecedor na neve, potes de barro no deserto etc.).
   Roda depois que o mundo nasceu, com gerador proprio: nao consome o _rng (ruas, arvores e itens de fora iguais para a mesma semente).
   Os itens de dentro NAO mudam de tipo: so vao para o movel que combina (arma no suporte de armas, comida na geladeira), entao o equilibrio e o mesmo.
   Moveis sempre vistos de cima, com luz a noroeste (a mesma moldura de luz do arquivo 37). */
(function(){
const HOME={house:1,cabin:1,barn:1,warehouse:1,mil:1};
/* [comprimento, profundidade, modo, guarda loot] (mesmo formato de FURN) */
Object.assign(FURN,{
  // casas e cabanas
  dinset:[26,22,'free',1], ctable:[14,10,'free',1], armchair:[13,12,'along',0], washer:[12,11,'along',0], shower:[16,16,'along',0], toybox:[14,9,'along',1],
  coatrack:[16,6,'along',1], woodpile:[20,9,'along',0], heater:[12,11,'along',0], skis:[18,7,'along',0], trunk:[18,10,'along',1], huntrack:[22,7,'along',1],
  waterjars:[20,10,'along',1], lowtable:[22,18,'free',1], fan:[9,9,'along',0], bike:[24,8,'along',0],
  // celeiros
  tractor:[42,26,'free',1], haystack:[26,18,'along',0], trough:[26,9,'along',1], stallrail:[26,4,'perp',0], sacks:[22,12,'along',1], toolwall:[28,7,'along',1],
  saddle:[14,10,'along',1], milkcans:[18,9,'along',1], wheelbarrow:[22,12,'free',1],
  // galpoes
  prack:[40,14,'free',1], forklift:[28,18,'free',0], boxstack:[20,18,'along',1], drums:[22,11,'along',0], filecab:[16,9,'along',1], loadcart:[18,12,'free',1],
  // bases militares
  footlocker:[13,8,'along',1], ammobox:[20,11,'along',1], maptable:[30,20,'free',1], radio:[26,10,'along',1], messtable:[34,20,'free',1], sandbags:[28,9,'along',0], generator:[20,13,'along',0]
});
Object.assign(FLOOT,{
  dinset:{food:4,water:3}, ctable:{water:3,food:2,bandage:.6}, toybox:{cloth:2,food:1,water:1,bat:.6}, coatrack:{cloth:6,backpack:1.4,flashlight:.5},
  trunk:{cloth:4,ammo:1.5,arrows:1.5,bandage:1,backpack:.8,katana:.2}, huntrack:{arrows:5,ammo:3,axe:1.5,bat:.5,pistol:.2}, waterjars:{water:9,food:1}, lowtable:{water:4,food:4},
  tractor:{wood:1,scrap:3,axe:1,ammo:1}, trough:{water:4,corn:1.5,seed:2}, sacks:{seed:7,corn:3,potato:2.5,food:2,melon:1,apple:1}, toolwall:{axe:4,bat:2,wood:2,scrap:2,arrows:1},
  saddle:{cloth:4,water:1,bandage:1,backpack:1}, milkcans:{water:6,food:1}, wheelbarrow:{wood:3,stone:2,seed:2,apple:1,tomato:1,carrot:1},
  prack:{food:4,water:4,wood:2,stone:2,ammo:1,bandage:1,cloth:1.5}, boxstack:{food:3,water:3,cloth:2,ammo:1,bandage:1,medkit:.4,backpack:.5}, loadcart:{wood:3,stone:3,food:1,water:1},
  filecab:{ammo:.8,bandage:1,cloth:1,flashlight:.5,food:1},
  footlocker:{ammo:5,bandage:3,food:3,water:3,medkit:1,pistol:.8,cloth:1,backpack:.6}, ammobox:{ammo:9,arrows:.5,smg:.6,shotgun:.6,pistol:.8},
  maptable:{ammo:2,flashlight:1,water:1,food:1,pistol:.5}, radio:{ammo:1.5,flashlight:1.5,water:1,bandage:1,backpack:.5}, messtable:{food:6,water:6},
  // por comodo
  'infirmary:medcab':{bandage:6,medkit:5}, 'infirmary:shelf':{bandage:5,medkit:3,water:1}, 'mess:shelf':{food:7,water:4}, 'mess:crate':{food:5,water:3}, 'mess:counter':{food:6,water:3},
  'dock:crate':{food:3,water:2,wood:2,scrap:2.5,stone:1,ammo:1.5,axe:.7}, 'breakroom:locker':{cloth:3,food:2,water:2,bandage:1.5,ammo:1}, 'breakroom:table':{food:5,water:5},
  'tack:crate':{wood:3,stone:2,axe:1,ammo:1,arrows:1}, 'feed:crate':{seed:6,corn:2.5,potato:2,food:2,water:1}, 'feed:barrel':{water:4,seed:2},
  'laundry:shelf':{cloth:6,bandage:2,water:1}, 'dining:dresser':{food:2,water:3,cloth:1}
});
/* piso de cada comodo; chave "mapa:comodo" vence a do comodo */
const FLOORS={living:'wood',bedroom:'wood',dining:'wood',kitchen:'tile',bathroom:'tile2',storage:'conc',laundry:'tile',
  'city:living':'laminate','city:bedroom':'laminate','city:dining':'laminate','desert:living':'terracotta','desert:bedroom':'terracotta','desert:dining':'terracotta','desert:kitchen':'terracotta','desert:storage':'terracotta',
  'snow:living':'darkwood','snow:bedroom':'darkwood','snow:dining':'darkwood',
  barnhall:'dirt',stall:'strawbed',hayroom:'strawbed',tack:'barnwood',feed:'barnwood',
  dock:'whfloor',hall:'whfloor',office:'carpet',breakroom:'tile',
  command:'milfloor',barracks:'milfloor',armory:'conc2',mess:'miltile',infirmary:'tile2','mil:bathroom':'tile','mil:storage':'conc'};
const CABIN_FLOOR={living:'logfloor',bedroom:'logfloor',kitchen:'barnwood',storage:'barnwood',bathroom:'barnwood'};
/* uso dos comodos: o primeiro e o da porta da frente; o banheiro fica com o menor; os outros seguem do maior para o menor */
const ROLES={},ROOMS={};   // usos de comodo e mobilia de outros tipos de predio (arquivo 39)
function roles(type,n,b){
  if(ROLES[type])return ROLES[type](n,b);
  if(type==='house')return ['living','kitchen','bedroom','bathroom','bedroom','laundry','dining','bedroom'].slice(0,n);
  if(type==='cabin')return ['living','bedroom','kitchen','bathroom','storage','bedroom'].slice(0,n);
  if(type==='barn')return ['barnhall','stall','hayroom','stall','tack','feed','stall','stall'].slice(0,n);
  if(type==='warehouse')return n<4?['dock','hall','office'].slice(0,n):['dock','hall','office','bathroom','storage','breakroom','hall','hall'].slice(0,n);
  const M={4:['command','barracks','armory','bathroom'],5:['command','barracks','armory','mess','bathroom'],6:['command','barracks','armory','mess','infirmary','bathroom'],
    7:['command','barracks','armory','barracks','armory','mess','bathroom'],8:['command','barracks','armory','barracks','armory','mess','infirmary','bathroom']};
  return M[n]||['command','barracks','armory'].slice(0,n);
}
function assignRoles(b,lr){
  const rs=b.rooms,list=roles(b.type,rs.length,b),front=rs[0];
  const rest=rs.slice(1).sort((a,c)=>c.w*c.h-a.w*a.h);
  front.k=list[0];
  const kinds=list.slice(1),bi=kinds.indexOf('bathroom');
  if(bi>=0&&rest.length){kinds.splice(bi,1);rest.pop().k='bathroom';}
  rest.forEach((r,i)=>{r.k=kinds[i]||'storage';});
  for(const r of rs){
    r.fl=(b.type==='cabin'&&CABIN_FLOOR[r.k])||FLOORS[selectedMap+':'+r.k]||FLOORS[b.type+':'+r.k]||FLOORS[r.k]||'wood';
    r.deco=[];
  }
}

/* ---- colocacao: usa as mesmas regras de passagem do arquivo 37, com pecas "perp" (cama, beliche, maca, divisoria) saindo da parede ---- */
const OPP={t:'b',b:'t',l:'r',r:'l'},HZ=s=>s==='t'||s==='b';
/* a peca fecha algum caminho? Os moveis so ficam dentro do comodo e as passagens tem area livre, entao basta olhar o comodo dela
   (olhar o predio inteiro a cada peca deixava o mapa lento para carregar no celular).
   Todas as portas do comodo continuam ligadas entre si e nao sobra piso que o jogador nao alcance. */
const CLR=15,PAD=7;   // vao menor que 2*PAD nao conta como caminho
function passCheck(b,bottom){
  const keys=new Map();
  const pts=[{x:b.doorX+b.door/2,y:bottom,hw:b.door/2,hh:0}].concat(b.gaps.map(g=>({x:g.x,y:g.y,hw:g.r.w/2,hh:g.r.h/2})));
  for(const r of b.rooms)keys.set(r,pts.filter(p=>p.x+p.hw>r.x-1&&p.x-p.hw<r.x+r.w+1&&p.y+p.hh>r.y-1&&p.y-p.hh<r.y+r.h+1)
    .map(p=>({x:clamp(p.x,r.x+9,r.x+r.w-9)-r.x,y:clamp(p.y,r.y+9,r.y+r.h-9)-r.y})));
  return (r,f)=>{
    /* atalho: peca longe dos outros moveis e das paredes em que nao esta encostada, sem atravessar o comodo, nao fecha nada */
    const l=f.x-r.x,rt=r.x+r.w-f.x-f.w,t=f.y-r.y,bt=r.y+r.h-f.y-f.h;
    if(![l,rt,t,bt].some(d=>d>0&&d<CLR)&&(l||rt)&&(t||bt)&&!b.furn.some(o=>o!==f&&rectsHit(f,o,CLR)))return true;
    const g=3,nx=Math.ceil(r.w/g),ny=Math.ceil(r.h/g),NN=nx*ny,bl=new Uint8Array(NN),b5=new Uint8Array(NN);   // bl: passa com folga; b5: o jogador cabe
    for(let cy=0;cy<ny;cy++)for(let cx=0;cx<nx;cx++){
      const px=cx*g+1.5,py=cy*g+1.5,d=Math.min(px,py,r.w-px,r.h-py),i=cy*nx+cx;
      if(d<PAD){bl[i]=1;if(d<5)b5[i]=1;}
    }
    for(const o of b.furn){
      if(o.room!==r)continue;
      const ox=o.x-r.x,oy=o.y-r.y;
      for(let cy=Math.max(0,Math.floor((oy-PAD)/g));cy<Math.min(ny,Math.ceil((oy+o.h+PAD)/g));cy++)for(let cx=Math.max(0,Math.floor((ox-PAD)/g));cx<Math.min(nx,Math.ceil((ox+o.w+PAD)/g));cx++){
        const px=cx*g+1.5,py=cy*g+1.5,dx=Math.max(ox-px,0,px-ox-o.w),dy=Math.max(oy-py,0,py-oy-o.h),q=dx*dx+dy*dy;
        if(q<PAD*PAD){const i=cy*nx+cx;bl[i]=1;if(q<25)b5[i]=1;}
      }
    }
    const K=keys.get(r),cell=p=>Math.min(ny-1,Math.floor(p.y/g))*nx+Math.min(nx-1,Math.floor(p.x/g));
    if(!K||!K.length||bl[cell(K[0])])return false;
    const st=intQueue(NN),seen=new Uint8Array(NN);let end=0;st[end++]=cell(K[0]);seen[st[0]]=1;
    const grow=(from,to,wall)=>{for(let k=from;k<to;k++){const c=st[k],cx=c%nx;
      if(cx>0&&!wall[c-1]&&!seen[c-1]){seen[c-1]=1;st[end++]=c-1;}
      if(cx<nx-1&&!wall[c+1]&&!seen[c+1]){seen[c+1]=1;st[end++]=c+1;}
      if(c>=nx&&!wall[c-nx]&&!seen[c-nx]){seen[c-nx]=1;st[end++]=c-nx;}
      if(c+nx<NN&&!wall[c+nx]&&!seen[c+nx]){seen[c+nx]=1;st[end++]=c+nx;}}};
    for(let k=0;k<end;k++)grow(k,k+1,bl);
    for(const p of K)if(!seen[cell(p)])return false;
    for(let d=0,from=0;d<3;d++){const to=end;grow(from,to,b5);from=to;}   // margem: encostado no movel tambem conta como alcancado
    for(let i=0;i<NN;i++)if(!b5[i]&&!seen[i])return false;
    return true;
  };
}
/* pontos que precisam continuar ligados: a porta e todos os vaos */
const passKeys=b=>[{x:b.doorX+b.door/2,y:b.y+b.h-WT-8}].concat(b.gaps.map(g=>({x:g.x,y:g.y})));
function tools(b,lr,full){   // full: alem do comodo, confere o caminho no predio inteiro (so para o predio em que o teste por comodo nao bastou)
  const local=passCheck(b,b.y+b.h-WT),keys=passKeys(b);
  const P_=intPlacer(b,b.y+b.h-WT,lr,full?(r,f)=>local(r,f)&&intConnected(b,keys):local),{tryAdd,make,free,keep}=P_;
  const dims=(k,s,len)=>{let d=FURN[k];const L=len||d[0],D=d[1];if(d[2]==='perp')return HZ(s)?[D,L]:[L,D];return HZ(s)?[L,D]:[D,L];};
  /* encostado numa parede; at = posicao desejada ao longo dela (0 a 1); sides = paredes em ordem de preferencia (peca alta nunca no sul);
     ok (opcional): condicao extra para o lugar */
  function put(r,k,sides,at,len,ok){
    for(const [s,pos] of intWallList(k,sides,at)){
      const [w,h]=dims(k,s,len),horiz=HZ(s),span=horiz?r.w-w:r.h-h;
      if(span<0||w>r.w||h>r.h)continue;
      const want=Math.round(span*(pos===undefined?lr():clamp(pos,0,1)));
      for(let off=0;off<=span;off+=2)for(const p of off?[want-off,want+off]:[want]){
        if(p<0||p>span)continue;
        const x=horiz?r.x+p:(s==='l'?r.x:r.x+r.w-w),y=horiz?(s==='t'?r.y:r.y+r.h-h):r.y+p;
        const f=make(r,k,x,y,w,h,s);if(ok&&!ok(f))continue;if(tryAdd(r,f))return f;
      }
    }
    return null;
  }
  /* colado do lado de outro movel, na mesma parede; to (opcional): 1 = para a direita/baixo, -1 = esquerda/cima, e so tenta esse lado */
  function beside(r,ref,k,len,to){
    if(!ref||(intAlto[k]&&ref.s==='b'))return null;
    const s=ref.s,[w,h]=dims(k,s,len),horiz=HZ(s),first=to||(lr()<.5?1:-1);
    for(const dir of to?[to]:[first,-first])for(const g of [2,3,5]){
      const x=horiz?(dir>0?ref.x+ref.w+g:ref.x-g-w):(s==='l'?r.x:r.x+r.w-w);
      const y=horiz?(s==='t'?r.y:r.y+r.h-h):(dir>0?ref.y+ref.h+g:ref.y-g-h);
      const f=make(r,k,x,y,w,h,s);if(tryAdd(r,f))return f;
    }
    return null;
  }
  /* fileira continua (cozinha): comeca no canto do fundo e segue pela parede; quando acaba o espaco, dobra para a lateral (bancada em L) */
  function row(r,list,corner){
    const dir=corner==='l'?1:-1,turn=corner==='l'?'r':'l',out=[];let ref=null;
    for(const [k,len] of list){
      let f=ref?beside(r,ref,k,len,ref.s==='t'?dir:1):put(r,k,['t'],corner==='l'?0:1,len);
      if(!f&&ref&&ref.s==='t')f=put(r,k,['t'],clamp((ref.x-r.x)/Math.max(1,r.w-ref.w),0,1),len);
      if(!f&&(!ref||ref.s==='t'))f=put(r,k,[turn],0,len);
      if(!f)f=put(r,k,['t',turn,corner],0,len);
      if(f)ref=f;
      out.push(f);
    }
    return out;
  }
  const near=(r,ref,k,sides,len)=>beside(r,ref,k,len)||put(r,k,sides||['t','b','l','r'],undefined,len);
  /* na parede de frente para outro movel, alinhado com ele */
  function facing(r,ref,k){
    if(!ref)return null;
    const s=OPP[ref.s],[w,h]=dims(k,s),horiz=HZ(s),span=horiz?r.w-w:r.h-h;
    if(span<0)return null;
    return put(r,k,[s],span?((horiz?ref.x+ref.w/2-w/2-r.x:ref.y+ref.h/2-h/2-r.y)/span):0);
  }
  return {put,beside,near,facing,free,tryAdd,row,keep};
}
/* faixa livre na frente de um movel encostado (do lado de dentro do comodo) */
const frontOf=(f,d)=>f.s==='t'?{x:f.x,y:f.y+f.h,w:f.w,h:d}:f.s==='b'?{x:f.x,y:f.y-d,w:f.w,h:d}:f.s==='l'?{x:f.x+f.w,y:f.y,w:d,h:f.h}:{x:f.x-d,y:f.y,w:d,h:f.h};
/* lareira com a frente livre: nenhum movel, nem os que ja estao nem os que vem depois, fica na frente da boca */
function putHearth(b,r,T_,sides){
  for(const d of [14,8,0]){
    const f=T_.put(r,'fireplace',sides,.5,undefined,d?q=>{const z=frontOf(q,d);return !b.furn.some(o=>rectsHit(z,o,0));}:undefined);
    if(f){if(d)T_.keep(frontOf(f,d));return f;}
  }
  return null;
}
const rug=(r,x,y,w,h,c,t)=>{
  x=Math.round(Math.max(r.x+1,x));y=Math.round(Math.max(r.y+1,y));w=Math.round(Math.min(w,r.x+r.w-1-x));h=Math.round(Math.min(h,r.y+r.h-1-y));
  if(w>=8&&h>=6&&!r.deco.some(d=>/^(rug|pelt|mat|milmark)$/.test(d.t)&&rectsHit({x,y,w,h},d,1)))r.deco.push({t:t||'rug',x,y,w,h,c:c||0});   // um tapete nao se sobrepoe a outro
};
const rugMid=(r,fw,fh,c,t)=>{const w=r.w*fw,h=r.h*fh;rug(r,r.x+(r.w-w)/2,r.y+(r.h-h)/2,w,h,c,t);};
/* tapete na frente de um movel (do lado de dentro do comodo) */
function mat(r,f,depth,c,t){
  if(!f)return;const s=f.s;
  if(s==='t')rug(r,f.x,f.y+f.h+1,f.w,depth,c,t);else if(s==='b')rug(r,f.x,f.y-depth-1,f.w,depth,c,t);
  else if(s==='l')rug(r,f.x+f.w+1,f.y,depth,f.h,c,t);else rug(r,f.x-depth-1,f.y,depth,f.h,c,t);
}

/* ---- cada comodo ----
   Regra de arrumacao (todas as construcoes): o fundo (parede norte) leva as pecas principais, as laterais as secundarias, o sul so peca baixa
   ou nada, e o meio fica livre para andar. Comodo pequeno recebe so o essencial. */
function furnishRoom(b,r,T_,lr,st){
  const {put,beside,near,facing,free,row}=T_,map=selectedMap,cabin=b.type==='cabin',area=r.w*r.h;
  const E=lr()<.5?'l':'r',F=E==='l'?'r':'l',corner=E==='l'?0:1,opposite=1-corner;   // E/F: lateral principal e secundaria (espelha de casa em casa)
  const A='t',B=E,C=F,D='b',S=[A,B,C,D];
  const many=(per,min,max)=>Math.round(clamp(area/per,min,max));
  /* planta e abajur so em canto de verdade (senao paravam no meio de uma parede, parecendo largados) */
  const inCorner=f=>Math.min(f.x-r.x,r.x+r.w-f.x-f.w)<=14&&Math.min(f.y-r.y,r.y+r.h-f.y-f.h)<=14;
  const corners=(k,n)=>{const q=[['t',0],['t',1],['b',0],['b',1],['l',.5],['r',.5]],ok=k==='plant'||k==='lamp'?inCorner:undefined;for(let i=0,c=0;i<q.length&&c<n;i++)if(put(r,k,[q[i][0]],q[i][1],undefined,ok))c++;};
  const spread=(k,n)=>{const q=[[.2,.25],[.8,.25],[.2,.75],[.8,.75],[.5,.5],[.5,.2],[.5,.8]];for(let i=0,c=0;i<q.length&&c<n;i++)if(free(r,k,q[i][0],q[i][1]))c++;};
  const hasLoot=()=>b.furn.some(f=>f.room===r&&f.loot);
  switch(r.k){
    case 'living':{
      if(st.hearth){const f=putHearth(b,r,T_,['t',E,F,'b']);if(f){b._hearth=f;st.hearth=false;mat(r,f,12,cabin?3:1,cabin?'pelt':'rug');if(map==='snow'||cabin)beside(r,f,'woodpile');}}
      const hearthHere=!!(b._hearth&&b._hearth.room===r);
      /* o sofa entra primeiro: de costas para a rua (de frente para a lareira ou a TV), que e como ele le melhor; senao numa lateral, senao no fundo */
      const putSofa=()=>put(r,'couch',['b'],.5)||put(r,'couch',['b'],0,18)||put(r,'couch',[E,F],.5)||put(r,'couch',['t'],.5)||put(r,'couch',[E,F,'t'],0,18);
      /* poltrona: ao lado do sofa de frente/costas; com o sofa de lado ela vai para a outra lateral (em fila parecia um sofa em cima do outro) */
      const putChair=q=>q?(HZ(q.s)?beside(r,q,'armchair'):put(r,'armchair',[OPP[q.s]],.5)):put(r,'armchair',['b',E,F,'t'],.5);   // sala sem espaco para sofa: so a poltrona
      if(cabin){
        put(r,'huntrack',['t',F,E],hearthHere?opposite:.5);
        const sofa=putSofa();
        if(area>=4200||!sofa)putChair(sofa);
        if(!(area>=4200&&free(r,'dinset',.65,.55)))put(r,'table',[F,E],.8);
        put(r,'trunk',[F,E,'b'],.9);
        if(map==='snow'){if(!b._hearth)put(r,'heater',[F,E,'t'],0);if(area>=3600)put(r,'skis',[F,E,'t'],.1);}
        if(!b.furn.some(f=>f.room===r&&f.k==='woodpile'))put(r,'woodpile',[E,F,'b'],0);
        if(area>=3000)put(r,'lamp',['t',E,F],corner);
      }else{
        const sofa=putSofa();
        const tv=facing(r,sofa,'tv')||put(r,'tv',['t',F,E,'b'],.5);
        if(sofa&&tv&&tv.s===OPP[sofa.s]){
          if(HZ(sofa.s)){const y0=Math.min(sofa.y+sofa.h,tv.y+tv.h),y1=Math.max(sofa.y,tv.y);rug(r,sofa.x-3,y0+3,sofa.w+6,Math.min(30,y1-y0-6),st.rc);}
          else{const x0=Math.min(sofa.x+sofa.w,tv.x+tv.w),x1=Math.max(sofa.x,tv.x);rug(r,x0+3,sofa.y-3,x1-x0-6,sofa.h+6,st.rc);}
          if(area>=3600)free(r,'ctable',.5,.5);
        }else rugMid(r,.5,.45,st.rc);
        if(area>=4200||!sofa)putChair(sofa);
        if(area>=3000)put(r,'bookcase',['t',F,E],opposite);
        if(map==='snow'){if(!b._hearth)put(r,'heater',[F,E,'t'],0);put(r,'coatrack',['b',F,E],.1);}
        else if(map==='city')put(r,'coatrack',['b',F],.9);
        else if(map==='desert'){if(area>=3600)put(r,'fan',[F,E,'t'],0);if(area>=4200)put(r,'waterjars',[F,E,'b'],1);if(area>=6000)free(r,'lowtable',.3,.7);}
        if(!st.dining&&area>=5200)free(r,'dinset',.7,.7);
        if(!hasLoot())put(r,'bookcase',['t',F,E],opposite)||put(r,'table',[F,E,'b'],.8);
        if(area>=3000)put(r,map==='desert'?'lamp':'plant',['t'],corner);
        if(area>=5000&&map!=='desert')put(r,'plant',['t'],opposite);
      }
      break;}
    case 'dining':{
      rugMid(r,.65,.6,(st.rc+1)%4);
      free(r,'dinset',.5,.5)||put(r,'table',[E,F,'t'],.5);
      if(area>7000)free(r,'dinset',.5,.2);
      put(r,'dresser',['t',E,F],.5);
      if(area>=3600)put(r,'shelf',[F,E,'t'],.2);
      if(area>=4200)put(r,map==='desert'?'waterjars':'plant',['t'],corner);
      break;}
    case 'kitchen':{
      /* bancada corrida no fundo: geladeira no canto, depois fogao, pia e balcao lado a lado (dobra para a lateral se nao couber) */
      const [fr,sv,sk]=row(r,[['fridge'],['stove'],['ksink'],['counter',area<3200?16:undefined]],E);
      mat(r,sk,8,2,'mat');
      if(!(area>=3000&&free(r,'dinset',.55,.65)))put(r,'table',[F,E,'b'],.7);
      if(area>=4200){
        put(r,'shelf',[F,E,'t'],.7);
        if(map==='desert')put(r,'waterjars',[E,F,'b'],.9);
        else if(cabin||map==='snow')put(r,'woodpile',[E,F,'b'],.9);
      }
      break;}
    case 'bedroom':{
      const nb=st.beds++,double=nb===0&&area>=2900;
      const sides=r.h>=46?['t',E,F,'b']:[E,F,'t','b'];                          // cabeceira no fundo sempre que o quarto tem altura para isso
      let bed=double?put(r,'bed2',sides,.5):null;
      if(!bed)bed=put(r,'bed',sides,corner)||put(r,'bed',['t',E,F],0,22);
      beside(r,bed,'nightstand');
      if(bed&&bed.k==='bed2')beside(r,bed,'nightstand');
      mat(r,bed,9,(st.rc+nb)%4);                                                          // tapete no pe da cama
      put(r,'wardrobe',['t',F,E],opposite);
      if(nb===1){put(r,'desk',[F,E,'t'],.8);if(area>=3600)put(r,'toybox',[E,F,'b'],.8);}        // quarto das criancas / de estudo
      else if(area>=3600){put(r,'dresser',[F,E,'t','b'],.85);if(cabin)put(r,'trunk',[E,F,'b'],.9);}
      if(nb>=1&&area>=5200&&lr()<.6){const b2=put(r,'bed',sides,opposite);beside(r,b2,'nightstand');}
      if(cabin){rugMid(r,.4,.35,3,'pelt');if(map==='snow'&&area>=3600)put(r,'heater',[F,E,'t'],1);}
      else if(map==='desert'&&area>=3600)put(r,'fan',[F,E,'t'],.5);
      if(area>=3000)put(r,'lamp',['t',E,F],opposite);
      break;}
    case 'bathroom':{
      if(b.type==='mil'){
        /* primeiro um de cada (banho, vaso e pia separados); os extras so depois, no que sobrar */
        const s1=put(r,'shower',['t',E,F],0);
        const t1=put(r,'toilet',[F,E,'b'],.65);
        const far_=min=>f=>!t1||rectGap(f,t1)>=min;
        let w1=put(r,'sink',[E,F,'t'],.65,undefined,far_(18))||put(r,'sink',[E,'t','b',F],.5,undefined,far_(12))||put(r,'sink',['l','r','t','b'],.8,9);
        if(!w1&&s1){b.furn=b.furn.filter(f=>f!==s1);w1=put(r,'sink',['t',E,F,'b'],0)||put(r,'sink',['l','r','t','b'],.8,9);T_.tryAdd(r,s1);}   // banheiro apertado: a pia vem antes do banho
        const s2=beside(r,s1,'shower');if(s2&&area>3600)beside(r,s2,'shower');
        if(area>=3000){
          if(t1)beside(r,t1,'toilet');
          if(w1)put(r,'sink',[w1.s],.2,undefined,f=>b.furn.every(o=>o.room!==r||o.k!=='toilet'||rectGap(f,o)>=12));
          put(r,'locker',[E,F,'t'],1);
        }
      }else{
        /* chuveiro ou banheira no canto do fundo; vaso numa lateral e pia do outro lado */
        const work=b.type==='warehouse'||b.type==='office'||b.type==='shop';        // banheiro de trabalho: sem banho
        const tub=!work&&area>=2600&&r.w>=44&&lr()<.5?put(r,'tub',['t'],corner):null;
        if(!tub&&!work)put(r,'shower',['t',E,F],corner);
        let [t,w]=intBathPair(r,put,F);
        if(!w){                                  // nao coube a pia: tira o banho, poe vaso e pia primeiro e devolve o banho se ainda couber
          const had=b.furn.filter(f=>f.room===r&&f.k!=='fireplace');
          b.furn=b.furn.filter(f=>!had.includes(f));
          [t,w]=intBathPair(r,put,F);
          for(const f of had)if(f.k==='tub'||f.k==='shower')T_.tryAdd(r,f);
        }
        mat(r,w,8,2,'mat');
        if(work){if(area>=3000)beside(r,t,'toilet');if(b.type==='warehouse')put(r,'locker',[E,F,'t'],1);}
        if((b.type==='house'||cabin)&&lr()<.55)put(r,'medcab',['t',E,F],.5);
        if(b.type==='house'&&area>=3600&&!st.washer&&!st.laundry&&put(r,'washer',[E,F,'b'],.9))st.washer=true;
      }
      break;}
    case 'laundry':{
      const w=put(r,'washer',['t',E,F],corner);beside(r,w,'washer');beside(r,w,'sink');
      mat(r,w,8,2,'mat');
      put(r,'shelf',['t',E,F],opposite);
      if(area>=3500)put(r,'shelf',[F,E,'t'],.5);
      put(r,map==='city'?'bike':map==='snow'?'skis':map==='desert'?'waterjars':'toolwall',[E,F,'t'],.8);
      put(r,'crate',[F,E,'b'],1);if(area>=3500)put(r,'crate',[F,E,'b'],.85);
      break;}
    case 'storage':{
      put(r,'shelf',['t',E,F],.2);put(r,'shelf',['t',E,F],.8);
      if(b.type==='mil'){corners('crate',3);put(r,'drums',[E,F,'t'],.5);put(r,'generator',[F,E,'b'],.5);}
      else if(b.type==='warehouse'){put(r,'boxstack',[E,F,'t'],0);put(r,'boxstack',[F,E,'t'],1);put(r,'drums',[E,F,'t'],.5);corners('crate',2);if(area>4500)free(r,'loadcart',.5,.5);}
      else{
        put(r,'woodpile',[E,F,'b'],0);put(r,'trunk',[F,E,'b'],.8);if(area>=3000)put(r,'barrel',[E,F,'t'],1);
        corners('crate',area>=3500?2:1);
        if(area>=3000)put(r,map==='snow'?'skis':map==='desert'?'waterjars':'toolwall',[F,E,'t'],.4);
      }
      break;}
    /* ---------- celeiro ---------- */
    case 'barnhall':{
      const trat=free(r,'tractor',.3,.4);
      if(!put(r,'haystack',[A,B,C,D],0)&&!trat)put(r,'haystack',['t','b','l','r'],0,15);
      put(r,'toolwall',['t','l','r'],.7);
      free(r,'wheelbarrow',.75,.65);
      put(r,'milkcans',[B,C,D],1);put(r,'sacks',[C,D,B],.8);put(r,'barrel',[D,B,'b'],0);put(r,'hay',[D,C,'b'],1);
      for(let i=0,n=many(260,0,40);i<n;i++)r.deco.push({t:'straw',x:Math.round(r.x+2+lr()*Math.max(1,r.w-8)),y:Math.round(r.y+2+lr()*Math.max(1,r.h-5)),w:4,h:1,c:i%3});
      break;}
    case 'stall':{
      const side=r.w>=r.h?'t':'l',len=Math.round(clamp((side==='t'?r.h:r.w)*.42,16,34));
      const n=(side==='t'?r.w:r.h)>=96?2:1;
      for(let i=1;i<=n;i++)put(r,'stallrail',[side],i/(n+1),len);                 // divisorias: formam as baias
      put(r,'trough',[side,OPP[side]],0);put(r,'trough',[side,OPP[side]],1);
      put(r,'hay',[OPP[side],side],lr());put(r,'hay',[side==='t'?'l':'t',OPP[side]],lr());
      put(r,lr()<.5?'milkcans':'barrel',[side==='t'?'r':'b',OPP[side]],1);
      for(let i=0,m=many(200,6,50);i<m;i++)r.deco.push({t:'straw',x:Math.round(r.x+2+lr()*Math.max(1,r.w-8)),y:Math.round(r.y+2+lr()*Math.max(1,r.h-5)),w:4,h:1,c:i%3});
      rugMid(r,.45,.35,0,'mud');
      break;}
    case 'hayroom':{
      put(r,'haystack',[A,B,C,D],0);put(r,'haystack',[A,B,C,D],1);put(r,'haystack',[B,C,D,A],.5);
      for(let i=0,n=many(1100,2,6);i<n;i++)put(r,'hay',[C,D,A,B],lr());
      free(r,'wheelbarrow',.5,.5);
      break;}
    case 'tack':{
      const w=put(r,'toolwall',[A,B,C],.2);beside(r,w,'toolwall');
      put(r,'workbench',[B,C,D],.5);
      const s1=put(r,'saddle',[C,D,A],.1);beside(r,s1,'saddle');
      put(r,'crate',[D,C,B],1);put(r,'barrel',[D,B,C],0);free(r,'wheelbarrow',.5,.6);
      break;}
    case 'feed':{
      const s1=put(r,'sacks',[A,B,C],0);beside(r,s1,'sacks');
      put(r,'sacks',[B,C,D],1);put(r,'shelf',[C,D,A],.5);
      corners('barrel',2);put(r,'crate',[D,C,B],.8);put(r,'milkcans',[B,D,C],.2);
      break;}
    /* ---------- galpao ---------- */
    case 'dock':{
      rug(r,r.x+r.w/2-22,r.y+r.h-14,44,12,0,'hazard');                             // faixa zebrada na entrada de carga
      r.deco.push({t:'lane',x:r.x+4,y:r.y+4,w:r.w-8,h:r.h-8,c:0});
      free(r,'forklift',.2,.35);
      put(r,'boxstack',[A,B,C],0);put(r,'boxstack',['t','l','r'],1);
      free(r,'prack',.75,.35);free(r,'loadcart',.75,.7);
      put(r,'drums',[C,D,'t'],.5);put(r,'desk',['b',D,C],0);put(r,'crate',[D,C,'t'],.8);put(r,'crate',['b',C,D],1);
      break;}
    case 'hall':{
      r.deco.push({t:'lane',x:r.x+4,y:r.y+4,w:r.w-8,h:r.h-8,c:0});
      spread('prack',many(1250,2,6));
      if(!b.furn.some(f=>f.room===r&&f.k==='prack'))put(r,'prack',[A,B,C,D],.5)||put(r,'prack',[A,B,C,D],0,27);   // corredor estreito: porta-paletes rente a parede
      put(r,'boxstack',[A,B,C,D],0);put(r,'boxstack',[B,C,D,A],1);
      put(r,'drums',[C,D,A],.5);put(r,'crate',[D,A,B],.2);
      if(!st.fork&&area>6000&&free(r,'forklift',.5,.55))st.fork=true;
      break;}
    case 'office':{
      rugMid(r,.55,.5,1);
      const d1=put(r,'desk',[A,B,C],.25);beside(r,d1,'filecab');
      put(r,'desk',[OPP[d1?d1.s:A],B,C],.75);
      const fc=put(r,'filecab',[C,D,B],0);beside(r,fc,'filecab');
      put(r,'shelf',[D,C,B],.6);put(r,'vending',[B,D,C],1);corners('plant',2);
      break;}
    case 'breakroom':{
      free(r,'dinset',.5,.55)||put(r,'table',[C,D,B],.5);
      const l1=put(r,'locker',[A,B,C],0);const l2=beside(r,l1,'locker');beside(r,l2,'locker');
      put(r,'vending',[B,C,D],1);put(r,'counter',[C,D,B],.3);put(r,'bench',[D,C,A],.6);put(r,'fridge',[B,D,C],0);
      break;}
    /* ---------- base militar ---------- */
    case 'command':{
      rugMid(r,.6,.55,0,'milmark');
      free(r,'maptable',.35,.45);
      const rd=put(r,'radio',['t','l','r'],.2);beside(r,rd,'radio');
      put(r,'desk',['t','l','r'],.85);
      put(r,'sandbags',['b',A],0);put(r,'sandbags',['b',B],1);                      // barricada na entrada
      put(r,'locker',[C,D,'t'],.5);put(r,'generator',[D,C,'t'],1);put(r,'ammobox',[C,D,'t'],0);
      if(!st.infirmary)put(r,'medcab',['t',C,D],.6);
      break;}
    case 'barracks':{
      /* beliches enfileirados com o bau no pe de cada um */
      const wl=r.w>=r.h?['t','b','l','r']:['l','r','t','b'],max=area<3600?1:area<7000?2:3;
      for(let i=0;i<max;i++){
        const bk=put(r,'bunk',wl,max===1?0:i/(max-1));
        if(!bk)continue;
        beside(r,bk,'footlocker');
      }
      const l1=put(r,'locker',['t',F,E],.5);beside(r,l1,'locker');
      put(r,'footlocker',[C,D,A,B],.9);
      if(area>5200){free(r,'ctable',.5,.6);put(r,'bench',[D,C,B,A],.7);}
      r.deco.push({t:'lane',x:r.x+3,y:r.y+3,w:r.w-6,h:r.h-6,c:1});
      break;}
    case 'armory':{
      const k1=put(r,'rack',['t','l','r'],0);beside(r,k1,'rack');
      put(r,'rack',['l','r','t'],.6);put(r,'rack',['r','l','b'],.6);
      const am=put(r,'ammobox',[C,D,B,A],1);beside(r,am,'ammobox');
      put(r,'workbench',['b',C,D],.15);
      free(r,'ammobox',.5,.55);put(r,'locker',[D,C,A],.5);put(r,'crate',[B,D,C],0);
      rug(r,r.x+3,r.y+r.h/2-1,r.w-6,3,0,'hazard');
      break;}
    case 'mess':{
      spread('messtable',many(3000,1,3));
      const st1=put(r,'stove',['t','l','r'],0);const sk=beside(r,st1,'ksink');beside(r,sk||st1,'counter');
      near(r,st1,'fridge',['t','l','r','b']);
      put(r,'shelf',[C,D,B],.8);put(r,'crate',[D,C,'b'],1);put(r,'barrel',[B,D,C],0);
      break;}
    case 'infirmary':{
      const m1=put(r,'medbed',['t','l','r'],0);beside(r,m1,'monitor');
      if(area>=3600)put(r,'medbed',['t','r','l','b'],1);
      const c1=put(r,'medcab',['l','r','b','t'],.5);beside(r,c1,'medcab');
      put(r,'ivstand',['r','l','t','b'],.4);put(r,'shelf',['b','r','l'],.8);put(r,'sink',['b','l','r'],.2);
      break;}
    default:if(ROOMS[r.k])ROOMS[r.k]({b,r,put,beside,near,facing,free,A,B,C,D,area,many,corners,spread,lr,st,map});
  }
}
/* comodos essenciais nunca ficam sem a peca principal */
const NEED={bedroom:['bed',22],barracks:['bunk',22],kitchen:['stove'],bathroom:['toilet']};
function homeFurnish(b,lr,full){
  b.furn=[];b._fc=null;b._hearth=null;
  assignRoles(b,lr);
  const T_=tools(b,lr,full);
  const st={beds:0,rc:Math.floor(lr()*4),hearth:!!(window.bldWantsChimney&&bldWantsChimney(b)),dining:b.rooms.some(r=>r.k==='dining'),laundry:b.rooms.some(r=>r.k==='laundry'),infirmary:b.rooms.some(r=>r.k==='infirmary')};
  /* primeiro o essencial de cada comodo que pede (cama, fogao, vaso e lareira vem antes do resto no sorteio de espaco) */
  const order={living:0,bedroom:1,kitchen:2};
  const rs=b.rooms.slice().sort((a,c)=>(order[a.k]??5)-(order[c.k]??5));
  for(const r of rs){
    furnishRoom(b,r,T_,lr,st);
    const n=NEED[r.k];
    if(n&&!b.furn.some(f=>f.room===r&&(f.k===n[0]||(n[0]==='bed'&&f.k==='bed2')))){
      /* comodo apertado: tira o que entrou nele e poe a peca principal primeiro */
      const had=b.furn.filter(f=>f.room===r&&f.k!=='fireplace');
      b.furn=b.furn.filter(f=>!had.includes(f));
      if(!T_.put(r,n[0],['t','b','l','r'],0))if(n[1])T_.put(r,n[0],['t','b','l','r'],0,n[1]);
      for(const f of had)T_.tryAdd(r,f);   // o resto volta onde ainda couber
    }
  }
  /* lareira: sala sem parede livre usa outro comodo; sem lugar nenhum, o telhado perde a chamine */
  if(st.hearth){
    for(const r of b.rooms.filter(r=>r.k==='bedroom'||r.k==='kitchen'||r.k==='storage'||r.k==='dining'||r.k==='living')){const f=putHearth(b,r,T_,['t','l','r','b']);if(f){b._hearth=f;break;}}
  }
  /* todo comodo tem pelo menos um movel e todo predio pelo menos um que guarde loot */
  for(const r of b.rooms)if(!b.furn.some(f=>f.room===r)){for(const k of ['crate','barrel','lamp'])if(T_.put(r,k,['t','l','r','b'],0))break;}
  const has=()=>b.furn.some(f=>f.loot);
  if(!has())for(const k of ['crate','footlocker','nightstand'])if(T_.put(b.rooms[0],k,['t','l','r','b'],0))break;
  /* predio apertado: tenta nos outros comodos e, se preciso, tira a peca mais nova para abrir espaco */
  const place=()=>b.rooms.some(r=>['crate','nightstand'].some(k=>T_.put(r,k,['t','l','r','b'],0)));
  const out=[];
  while(!has()&&!place()&&b.furn.length)out.push(b.furn.pop());
  for(const f of out.reverse())if(f!==b._hearth)T_.tryAdd(f.room,f);else if(!T_.tryAdd(f.room,f))b._hearth=null;
}
/* os itens da casa mudam para o movel que combina com eles; o tipo de cada item continua o mesmo */
/* movel que o jogador consegue alcancar andando desde a porta (grade de 2 px): o resto fica sem loot, tambem na reposicao */
function reachMarks(b){
  const g=2,nx=Math.ceil(b.w/g),ny=Math.ceil(b.h/g),bl=new Uint8Array(nx*ny);
  for(const list of [b.walls,b.furn])for(const q of list){
    for(let cy=Math.max(0,Math.floor((q.y-5-b.y)/g));cy<Math.min(ny,Math.ceil((q.y+q.h+5-b.y)/g));cy++)for(let cx=Math.max(0,Math.floor((q.x-5-b.x)/g));cx<Math.min(nx,Math.ceil((q.x+q.w+5-b.x)/g));cx++){
      const px=b.x+cx*g+1,py=b.y+cy*g+1,dx=Math.max(q.x-px,0,px-q.x-q.w),dy=Math.max(q.y-py,0,py-q.y-q.h);
      if(dx*dx+dy*dy<22)bl[cy*nx+cx]=1;
    }
  }
  const NN=nx*ny,s0=Math.floor((b.h-WT-8)/g)*nx+Math.floor((b.doorX+b.door/2-b.x)/g),st=intQueue(NN);let sp=0;st[sp++]=s0;bl[s0]=2;   // 2 = alcancada
  while(sp){
    const c=st[--sp],cx=c%nx;
    if(cx>0&&!bl[c-1]){bl[c-1]=2;st[sp++]=c-1;}
    if(cx<nx-1&&!bl[c+1]){bl[c+1]=2;st[sp++]=c+1;}
    if(c>=nx&&!bl[c-nx]){bl[c-nx]=2;st[sp++]=c-nx;}
    if(c+nx<NN&&!bl[c+nx]){bl[c+nx]=2;st[sp++]=c+nx;}
  }
  const R_=19;   // sobra folga para o espalhamento do item no movel
  for(const f of b.furn){
    if(!f.loot)continue;
    const mx=f.x+f.w/2-b.x,my=f.y+f.h/2-b.y;let ok=false;
    for(let cy=Math.max(0,Math.floor((my-R_)/g));!ok&&cy<Math.min(ny,Math.ceil((my+R_)/g));cy++)for(let cx=Math.max(0,Math.floor((mx-R_)/g));cx<Math.min(nx,Math.ceil((mx+R_)/g));cx++){
      const dx=cx*g+1-mx,dy=cy*g+1-my;if(bl[cy*nx+cx]===2&&dx*dx+dy*dy<R_*R_){ok=true;break;}
    }
    if(!ok)f.loot=false;
  }
}
function homeLoot(b,lr){
  reachMarks(b);
  const spots=b.furn.filter(f=>f.loot);
  const used=new Map();
  for(const it of items){
    if(!it.h||it.x<b.x||it.x>b.x+b.w||it.y<b.y||it.y>b.y+b.h)continue;
    if(!spots.length){it.x=Math.round(b.doorX+b.door/2);it.y=Math.round(b.y+b.h-WT-10);continue;}
    const key=/^seed_/.test(it.t)?'seed':it.t;
    const w=spots.map(f=>{const tb=furnLootTable(f,b);let sum=0;for(const k in tb||{})sum+=tb[k];const share=tb&&sum?(tb[key]||0)/sum:0;return (share*share+.001)/(1+2*(used.get(f)||0));});
    let tot=0;for(const v of w)tot+=v;
    let v=lr()*tot,i=0;for(;i<w.length-1;i++){v-=w[i];if(v<=0)break;}
    const f=spots[i];used.set(f,(used.get(f)||0)+1);
    it.x=Math.round(f.x+f.w/2+(lr()*6-3));it.y=Math.round(f.y+f.h/2+(lr()*4-2));
  }
}
function homesTheme(){
  if(!window.intPlacer)return;
  for(const b of blds){
    if(b.theme||!HOME[b.type]||!b.rooms||!b.rooms.length)continue;
    const seed=((Math.round(b.x)*193+Math.round(b.y)*113+(b.w|0)*19+(b.h|0)*7+31)%99991)/99991;
    let lr=mkRng(seed);
    homeFurnish(b,lr);
    if(!intConnected(b,passKeys(b))){lr=mkRng(seed);homeFurnish(b,lr,true);}   // confirmacao no predio inteiro: algum caminho fechou, mobilia de novo conferindo tudo
    if(!b._hearth&&window.bldWantsChimney&&bldWantsChimney(b)&&window.bldDropChimney)bldDropChimney(b);
    b.home=1;
    homeLoot(b,lr);
  }
}

/* ---- save feito com a arrumacao antiga dos interiores (sem `il` no save ou menor que INT_LAYOUT) ----
   Os moveis voltam da semente ja nos lugares novos; o save guarda posicoes de itens soltos e chaves de moveis quebrados, que precisam acompanhar.
   Mudar a arrumacao dos moveis de novo = aumentar INT_LAYOUT. */
const INT_LAYOUT=2;
/* chave de movel quebrado (m:predio,x,y,tipo) -> o movel do mesmo tipo mais perto na arrumacao nova. Primeiro os que continuam no mesmo lugar */
function intOldKeys(br){
  if(!Array.isArray(br))return br;
  const used=new Set(),out=br.slice();
  const parse=k=>typeof k==='string'?/^m:(\d+),(-?\d+),(-?\d+),(.+)$/.exec(k):null;
  for(const exact of [true,false])out.forEach((k,i)=>{
    const m=parse(br[i]),b=m&&blds[+m[1]];if(!b||!b.furn||(!exact&&out[i]!==br[i]))return;
    let best=null,bd=exact?.5:1e9;
    for(const f of b.furn){if(f.k!==m[4]||used.has(f))continue;const d=Math.hypot(Math.round(f.x)-+m[2],Math.round(f.y)-+m[3]);if(d<bd){bd=d;best=f;}}
    if(!best)return;
    used.add(best);out[i]='m:'+m[1]+','+Math.round(best.x)+','+Math.round(best.y)+','+best.k;
  });
  return out;
}
/* pontos do piso do predio onde o jogador chega andando desde a porta (grade de 2 px, corpo de raio 5) */
function intFloorPoints(b){
  const g=2,nx=Math.ceil(b.w/g),ny=Math.ceil(b.h/g),bl=new Uint8Array(nx*ny),pts=[];
  for(const list of [b.walls,b.furn])for(const q of list){
    for(let cy=Math.max(0,Math.floor((q.y-5-b.y)/g));cy<Math.min(ny,Math.ceil((q.y+q.h+5-b.y)/g));cy++)for(let cx=Math.max(0,Math.floor((q.x-5-b.x)/g));cx<Math.min(nx,Math.ceil((q.x+q.w+5-b.x)/g));cx++){
      const px=b.x+cx*g+1,py=b.y+cy*g+1,dx=Math.max(q.x-px,0,px-q.x-q.w),dy=Math.max(q.y-py,0,py-q.y-q.h);
      if(dx*dx+dy*dy<26)bl[cy*nx+cx]=1;
    }
  }
  const s0=Math.floor((b.h-WT-8)/g)*nx+Math.floor((b.doorX+b.door/2-b.x)/g),st=[s0];bl[s0]=1;
  while(st.length){
    const c=st.pop(),cx=c%nx;pts.push({x:b.x+cx*g+1,y:b.y+((c/nx)|0)*g+1});
    for(const [n,v] of [[c-1,cx>0],[c+1,cx<nx-1],[c-nx,c>=nx],[c+nx,c+nx<nx*ny]])if(v&&!bl[n]){bl[n]=1;st.push(n);}
  }
  return pts;
}
const nearestPt=(pts,x,y)=>{let best=null,bd=1e9;for(const p of pts){const d=Math.hypot(p.x-x,p.y-y);if(d<bd){bd=d;best=p;}}return best&&{x:best.x,y:best.y,d:bd};};
/* item do loot da casa volta para um movel que combina, no mesmo comodo; o tipo nao muda. Item largado so sai do lugar se ficou inalcancavel */
function intOldItems(){
  for(const b of blds){
    if(!b.furn||!b.rooms)continue;
    const mine=items.filter(it=>it.x>=b.x&&it.x<=b.x+b.w&&it.y>=b.y&&it.y<=b.y+b.h);
    if(!mine.length)continue;
    const pts=intFloorPoints(b),lr=mkRng(((Math.round(b.x)*61+Math.round(b.y)*37+(b.w|0))%99991)/99991),used=new Map();
    const spots=b.furn.filter(f=>f.loot&&(()=>{const p=nearestPt(pts,f.x+f.w/2,f.y+f.h/2);return p&&p.d<19;})());
    for(const it of mine){
      const room=b.rooms.find(r=>it.x>=r.x&&it.x<=r.x+r.w&&it.y>=r.y&&it.y<=r.y+r.h);
      const here=spots.filter(f=>f.room===room),list=here.length?here:room?[]:spots;
      if(it.h&&list.length){
        const key=/^seed_/.test(it.t)?'seed':it.t;
        const w=list.map(f=>{const tb=furnLootTable(f,b);let sum=0;for(const k in tb||{})sum+=tb[k];const share=tb&&sum?(tb[key]||0)/sum:0;return (share*share+.001)/(1+2*(used.get(f)||0));});
        let v=lr()*w.reduce((a,c)=>a+c,0),i=0;for(;i<w.length-1;i++){v-=w[i];if(v<=0)break;}
        const f=list[i];used.set(f,(used.get(f)||0)+1);
        it.x=Math.round(f.x+f.w/2+(lr()*6-3));it.y=Math.round(f.y+f.h/2+(lr()*4-2));
        continue;
      }
      const p=nearestPt(pts,it.x,it.y);
      if(p&&p.d>=23){const q=nearestPt(room?pts.filter(c=>c.x>=room.x&&c.x<=room.x+room.w&&c.y>=room.y&&c.y<=room.y+room.h):pts,it.x,it.y)||p;it.x=Math.round(q.x);it.y=Math.round(q.y);}
    }
  }
}
/* jogador salvo onde agora ha um movel: vai para o piso livre mais perto */
function intUnstick(e){
  const b=blds.find(q=>q.furn&&e.x>q.x&&e.x<q.x+q.w&&e.y>q.y&&e.y<q.y+q.h);
  if(!b||!b.furn.some(f=>Math.hypot(Math.max(f.x-e.x,0,e.x-f.x-f.w),Math.max(f.y-e.y,0,e.y-f.y-f.h))<(e.r||5)-.5))return;
  const p=nearestPt(intFloorPoints(b),e.x,e.y);if(p){e.x=p.x;e.y=p.y;}
}
window.INT_LAYOUT=INT_LAYOUT;window.intOldKeys=intOldKeys;window.intOldItems=intOldItems;window.intUnstick=intUnstick;window.intFloorPoints=intFloorPoints;

/* ---- pisos e decoracao do chao (tapetes, faixas, palha): pintados junto com o piso, nao barram ninguem ---- */
const floorBase=floorDraw;
const RUGS=[['#7a2e30','#a84a44','#d8b878'],['#2e4468','#456090','#c8c8b0'],['#3e5a3a','#587a4e','#d8cc98'],['#6a4a2e','#8a6840','#d8c09a']];
floorDraw=function(c,r,ox,oy){
  const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x-ox),Math.round(y-oy),w,h);};
  const sd=r.sd,X1=r.x+r.w,Y1=r.y+r.h;
  const planks=(base,line,ph,len)=>{R(r.x,r.y,r.w,r.h,base);for(let row=0,y=r.y;y<Y1;y+=ph,row++){R(r.x,y,r.w,1,line);for(let x=r.x+((row*19+sd)%len);x<X1;x+=len)R(x,y,1,Math.min(ph,Y1-y),line);}};
  const scatter=(a,n,w,h,salt)=>{for(let i=0;i<r.w*r.h/n;i++){const q=Math.imul(i*2+salt+sd*31,2654435761)>>>0,x=r.x+(q%Math.max(1,r.w-w+1)),y=r.y+((q>>>13)%Math.max(1,r.h-h+1));R(x,y,w,h,a);}};
  const speck=(base,a,n,w,h)=>{R(r.x,r.y,r.w,r.h,base);scatter(a,n,w,h,1);};
  const grid=(s,base,line)=>{R(r.x,r.y,r.w,r.h,base);for(let y=r.y;y<Y1;y+=s)R(r.x,y,r.w,1,line);for(let x=r.x;x<X1;x+=s)R(x,r.y,1,r.h,line);};
  switch(r.fl){
    case 'laminate':planks('#8c7254','#7a6246',7,31);break;
    case 'darkwood':planks('#59402c','#47321f',6,25);break;
    case 'logfloor':planks('#75522e','#52371c',9,41);for(let i=0;i<r.w*r.h/420;i++)R(r.x+((i*83+sd)%Math.max(1,r.w-2)),r.y+((i*47+sd*3)%Math.max(1,r.h-2)),2,2,'#5c3f22');break;
    case 'barnwood':planks('#6e5638','#533f28',7,37);break;
    case 'terracotta':grid(11,'#a8663e','#8c5232');for(let i=0;i<r.w*r.h/150;i++)R(r.x+((i*53+sd)%Math.max(1,r.w-2)),r.y+((i*31+sd*7)%Math.max(1,r.h-1)),2,1,'#b8764a');break;
    case 'dirt':speck('#76593a','#66492e',34,2,2);scatter('#8c6e4a',90,2,1,777);break;
    case 'strawbed':speck('#8e7640','#7c6434',46,3,1);scatter('#b29a56',38,3,1,333);scatter('#c8b266',90,2,1,999);break;
    case 'whfloor':speck('#6c6e70','#626466',80,2,2);for(let x=r.x+32;x<X1;x+=32)R(x,r.y,1,r.h,'#5a5c60');for(let y=r.y+32;y<Y1;y+=32)R(r.x,y,r.w,1,'#5a5c60');break;
    case 'milfloor':speck('#5c6254','#52584a',60,2,2);break;
    case 'miltile':grid(10,'#8a9078','#757b64');break;
    default:floorBase(c,r,ox,oy);
  }
  for(const d of r.deco||[]){
    if(d.t==='rug'){const q=RUGS[d.c%4];R(d.x,d.y,d.w,d.h,q[0]);R(d.x+1,d.y+1,d.w-2,d.h-2,q[2]);R(d.x+2,d.y+2,d.w-4,d.h-4,q[1]);
      if(d.w>14&&d.h>12){R(d.x+5,d.y+5,d.w-10,d.h-10,q[0]);R(d.x+6,d.y+6,d.w-12,d.h-12,q[1]);}
      const hz=d.w>=d.h;for(let i=1;i<(hz?d.h:d.w)-1;i+=2){if(hz){R(d.x-1,d.y+i,1,1,q[2]);R(d.x+d.w,d.y+i,1,1,q[2]);}else{R(d.x+i,d.y-1,1,1,q[2]);R(d.x+i,d.y+d.h,1,1,q[2]);}}}
    else if(d.t==='mat'){R(d.x+1,d.y+1,d.w-2,d.h-2,'#7a98a4');R(d.x+2,d.y+2,d.w-4,d.h-4,'#9ab8c2');for(let x=d.x+3;x<d.x+d.w-3;x+=3)R(x,d.y+2,1,d.h-4,'#86a6b2');}
    else if(d.t==='pelt'){   // couro estendido: corpo largo, quatro patas nas pontas e pescoco em cima, sempre de comprido no lado maior
      const hz=d.w>=d.h,len=Math.min(hz?d.w:d.h,30),wid=Math.min(hz?d.h:d.w,18),x0=d.x+((d.w-(hz?len:wid))>>1),y0=d.y+((d.h-(hz?wid:len))>>1);
      const P2=(u,v,du,dv,col)=>hz?R(x0+u,y0+v,du,dv,col):R(x0+v,y0+u,dv,du,col);
      P2(3,2,len-6,wid-4,'#82603e');P2(5,1,len-10,wid-2,'#82603e');
      for(const u of [1,len-6])for(const v of [0,wid-3])P2(u,v,5,3,'#82603e');
      P2(0,(wid>>1)-2,4,4,'#6a4a2e');
      P2(6,3,len-12,wid-6,'#a07e56');P2(8,(wid>>1)-1,len-16,2,'#b8966a');}
    else if(d.t==='straw')R(d.x,d.y,d.w-(d.c),1,['#b89c52','#9a8244','#d0b868'][d.c]);
    else if(d.t==='mud'){for(let j=0;j<d.h;j++){const t=(j+.5)/d.h*2-1,q=Math.imul(j+sd*7+3,2654435761)>>>0,half=Math.round(d.w/2*Math.sqrt(1-t*t))-(q%4);if(half>1)R(d.x+(d.w>>1)-half+((q>>>8)%3)-1,d.y+j,half*2,1,'rgba(52,34,16,.2)');}}
    else if(d.t==='lane'){const col=d.c?'#848a6a':'#c4a43a';R(d.x,d.y,d.w,1,col);R(d.x,d.y+d.h-1,d.w,1,col);R(d.x,d.y,1,d.h,col);R(d.x+d.w-1,d.y,1,d.h,col);}
    else if(d.t==='hazard'){R(d.x,d.y,d.w,d.h,'#2c2a24');for(let x=d.x;x<d.x+d.w;x+=6)for(let j=0;j<d.h;j++){const px=x+(j%6),w=Math.min(3,d.x+d.w-px);if(w>0)R(px,d.y+j,w,1,'#b89a30');}}
    else if(d.t==='milmark'){R(d.x,d.y,d.w,d.h,'rgba(24,30,20,.22)');for(const [a,e] of [[d.x,d.y],[d.x+d.w-6,d.y],[d.x,d.y+d.h-1],[d.x+d.w-6,d.y+d.h-1]])R(a,e,6,1,'#c4a43a');}
  }
};

/* ---- sprites vistos de cima. L(u,v,du,dv): u ao longo da parede, v para dentro do comodo (0 = encostado na parede) ---- */
const {DRAW,OPEN,disc}=window.FURN_ART;
Object.assign(OPEN,{dinset:1,ctable:1,lowtable:1,fan:1,skis:1,bike:1,coatrack:1,tractor:1,haystack:1,stallrail:1,sacks:1,toolwall:1,saddle:1,milkcans:1,wheelbarrow:1,woodpile:1,
  forklift:1,drums:1,loadcart:1,messtable:1,sandbags:1,waterjars:1});
const chair=(R,x,y,w,h)=>{R(x,y,w,h,'#4e341e');R(x+1,y+1,w-2,h-2,'#96683e');R(x+1,y+1,w-2,1,'#b8885a');};
Object.assign(DRAW,{
  dinset(R,L,n,f){const x=f.x,y=f.y,w=f.w,h=f.h,cx=x+(w>>1),cy=y+(h>>1),hz=w>=h;
    if(hz){for(const a of [x+4,x+w-10]){chair(R,a,y,6,5);chair(R,a,y+h-5,6,5);}R(x+1,y+4,w-2,h-8,'#4e301a');R(x+2,y+5,w-4,h-10,'#a4764a');R(x+2,y+5,w-4,1,'#c49464');}
    else{for(const b2 of [y+4,y+h-10]){chair(R,x,b2,5,6);chair(R,x+w-5,b2,5,6);}R(x+4,y+1,w-8,h-2,'#4e301a');R(x+5,y+2,w-10,h-4,'#a4764a');R(x+5,y+2,w-10,1,'#c49464');}
    for(const [a,b2] of hz?[[cx-7,cy-3],[cx+4,cy+1]]:[[cx-3,cy-7],[cx+1,cy+4]]){disc(R,a+1,b2+1,2,'#e8e4da');R(a+1,b2+1,1,1,f.sd%2?'#a8482e':'#6a8a3a');}
    R(cx-1,cy-1,3,3,selectedMap==='snow'?'#c8ced4':'#3a8a48');R(cx,cy,1,1,'#e8c850');},
  ctable(R,L,n,f){const x=f.x,y=f.y,w=f.w,h=f.h;R(x,y,w,h,'#442a16');R(x+1,y+1,w-2,h-2,'#8c6238');R(x+1,y+1,w-2,1,'#b0845a');R(x+3,y+3,4,3,'#d8d0c0');R(x+w-5,y+h-5,2,2,'#c84a3a');},
  armchair(R,L,n){const c=[['#6e3636','#93504c'],['#35506e','#4c6e93'],['#4a5a36','#667a4c'],['#6a5030','#8c6c44']][n.sd%4];L(0,0,n.len,n.dep,c[0]);L(2,4,n.len-4,n.dep-5,c[1]);L(0,0,n.len,3,'rgba(0,0,0,.25)');L(3,5,n.len-6,1,'rgba(255,255,255,.22)');},
  washer(R,L,n,f){L(0,0,n.len,n.dep,'#8a949c');L(1,1,n.len-2,n.dep-2,'#e8edf0');L(2,1,n.len-4,2,'#b8c2ca');const cx=f.x+(f.w>>1),cy=f.y+(f.h>>1);disc(R,cx,cy,3,'#6a7a88');disc(R,cx,cy,2,'#9ccbe4');R(cx-1,cy-1,2,1,'#e8f8ff');},
  shower(R,L,n,f){const x=f.x,y=f.y,w=f.w,h=f.h;R(x,y,w,h,'#7e8a92');R(x+1,y+1,w-2,h-2,'#cfdce2');for(let i=4;i<w-2;i+=4)R(x+i,y+1,1,h-2,'#b4c4cc');for(let i=4;i<h-2;i+=4)R(x+1,y+i,w-2,1,'#b4c4cc');
    disc(R,x+(w>>1),y+(h>>1),1,'#4a545a');L((n.len>>1)-2,1,4,3,'#6a747c');L((n.len>>1)-1,2,2,1,'#c8d4da');},
  toybox(R,L,n){L(0,0,n.len,n.dep,'#7a3a2a');L(1,1,n.len-2,n.dep-2,'#c8663e');L(2,2,4,4,'#3a70b8');L(7,3,3,3,'#e8c040');L(n.len-4,2,2,5,'#4a9a50');L(3,3,1,1,'#ffffff');},
  coatrack(R,L,n){L(0,0,n.len,2,'#5a3e26');const g=['#a84a3a','#35507a','#4a6a3a','#7a5a30'];for(let i=0,k=0;i+4<=n.len;i+=5,k++){const c=g[(k+n.sd)%4];L(i,1,4,n.dep-1,c);L(i+1,2,2,1,'rgba(255,255,255,.3)');L(i+1,0,2,2,'#c8a860');}},
  woodpile(R,L,n){L(0,0,n.len,n.dep,'rgba(40,24,10,.35)');for(let u=0,k=0;u+4<=n.len;u+=4,k++){L(u,0,3,n.dep,'#6e4a28');L(u,0,1,n.dep,'#8c6238');L(u,n.dep-3,3,3,'#d8b078');L(u+1,n.dep-2,1,1,'#8a5a30');if((k+n.sd)%3===0)L(u,2,3,2,'#523418');}},
  heater(R,L,n){L(0,0,n.len,n.dep,'#17181a');L(1,1,n.len-2,n.dep-2,'#3a3d42');L(1,1,n.len-2,1,'#6c7078');L(2,2,4,4,'#101113');L(3,3,2,2,'#52565c');L(2,n.dep-3,n.len-4,2,'#d86a28');L(4,n.dep-2,n.len-8,1,'#ffc860');},
  skis(R,L,n){L(0,0,n.len,2,'#5a3e26');for(const [v,c] of [[2,'#c8382e'],[5,'#2e62a8']]){L(0,v,n.len-2,2,c);L(n.len-2,v,2,1,c);L(2,v,n.len-6,1,'rgba(255,255,255,.35)');L(7,v,3,2,'#1c1e22');}},
  trunk(R,L,n){L(0,0,n.len,n.dep,'#2e1c0e');L(1,1,n.len-2,n.dep-2,'#6e4826');L(1,1,n.len-2,1,'#96683c');L(3,1,2,n.dep-2,'#3e3a34');L(n.len-5,1,2,n.dep-2,'#3e3a34');L((n.len>>1)-1,n.dep-3,3,2,'#e0c060');},
  huntrack(R,L,n){L(0,0,n.len,n.dep,'#4a3018');L(1,1,n.len-2,n.dep-2,'#6e4a28');L(2,2,n.len-6,1,'#2a2c30');L(2,2,5,2,'#8a5a30');                       // espingarda
    L(4,4,n.len-8,1,'#c8a060');L(4,3,1,3,'#c8a060');L(n.len-5,3,1,3,'#c8a060');L(5,5,n.len-10,1,'#e8e4d8');},                                          // arco
  waterjars(R,L,n,f){const hz=f.w>=f.h;for(let i=0,k=0;i+6<=n.len;i+=7,k++){const cx=hz?f.x+i+3:f.x+(f.w>>1),cy=hz?f.y+(f.h>>1):f.y+i+3,rad=(k+n.sd)%3?4:3;disc(R,cx,cy,rad,'#6e3a1e');disc(R,cx-1,cy-1,rad-1,'#c0764a');disc(R,cx,cy,1,'#3a2012');R(cx-2,cy-2,1,1,'#eab088');}},
  lowtable(R,L,n,f){const x=f.x,y=f.y,w=f.w,h=f.h,hz=w>=h,g=['#a8382e','#2e5e8a','#c89030','#5a6a30'];
    const cu=(a,b2,k)=>{const c=g[(k+f.sd)%4];R(a,b2,6,6,'#3a2418');R(a+1,b2+1,4,4,c);R(a+2,b2+2,1,1,'rgba(255,255,255,.4)');};
    if(hz){cu(x,y+(h>>1)-3,0);cu(x+w-6,y+(h>>1)-3,1);cu(x+(w>>1)-3,y,2);cu(x+(w>>1)-3,y+h-6,3);}else{cu(x+(w>>1)-3,y,0);cu(x+(w>>1)-3,y+h-6,1);cu(x,y+(h>>1)-3,2);cu(x+w-6,y+(h>>1)-3,3);}
    disc(R,x+(w>>1),y+(h>>1),6,'#4e2e16');disc(R,x+(w>>1),y+(h>>1),5,'#b0804a');disc(R,x+(w>>1)-1,y+(h>>1),2,'#c8ced4');R(x+(w>>1)+2,y+(h>>1)-1,2,2,'#e8e4d8');},
  fan(R,L,n,f){const cx=f.x+4,cy=f.y+4;disc(R,cx,cy,4,'#5a646c');disc(R,cx,cy,3,'#b8c4cc');R(cx-3,cy,7,1,'#6a747c');R(cx,cy-3,1,7,'#6a747c');R(cx-1,cy-1,2,2,'#2e3438');},
  bike(R,L,n){for(const u of [1,n.len-7]){L(u,1,6,6,'#141416');L(u+1,2,4,4,'#8a9098');L(u+2,3,2,2,'#141416');}L(5,3,n.len-10,2,'#c8382e');L((n.len>>1)-2,2,4,2,'#2a2c30');L(n.len-6,0,2,3,'#8a9098');},
  tractor(R,L,n){const c=n.sd%2?['#2e6a32','#4a9a48']:['#8a2a20','#c04a34'];
    L(1,0,13,7,'#101012');L(1,n.dep-7,13,7,'#101012');for(let u=2;u<14;u+=3){L(u,0,1,7,'#3a3a3e');L(u,n.dep-7,1,7,'#3a3a3e');}                       // rodas traseiras
    L(n.len-11,3,9,5,'#101012');L(n.len-11,n.dep-8,9,5,'#101012');                                                                                    // rodas dianteiras
    L(3,7,17,n.dep-14,c[0]);L(4,8,15,n.dep-16,c[1]);L(7,10,9,n.dep-20,'#2a2c30');L(9,11,5,n.dep-22,'#5a4a38');                                         // cabine e banco
    L(19,9,n.len-22,n.dep-18,c[0]);L(20,10,n.len-24,n.dep-20,c[1]);for(let u=24;u<n.len-6;u+=3)L(u,11,1,n.dep-22,c[0]);                                // capo
    L(18,(n.dep>>1)-3,2,6,'#2a2c30');L(n.len-3,11,2,2,'#f8f0c0');L(n.len-3,n.dep-13,2,2,'#f8f0c0');L(23,8,3,3,'#3a3c40');},
  bunk(R,L,n){L(0,0,n.len,n.dep,'#1c2014');L(1,1,n.len-2,n.dep-2,'#66744a');L(2,2,n.len-4,5,'#d8d4c0');L(2,2,n.len-4,1,'#f4f0e0');
    L(1,9,n.len-2,n.dep-10,'#52603a');L(1,9,n.len-2,2,'#8a9a64');L(1,n.dep-6,n.len-2,1,'#3a4428');
    L(n.len-4,11,1,n.dep-13,'#c0c8cc');L(n.len-2,11,1,n.dep-13,'#c0c8cc');for(let v=12;v<n.dep-3;v+=3)L(n.len-4,v,3,1,'#c0c8cc');          // escada do beliche de cima
    for(const u of [0,n.len-2])for(const v of [0,n.dep-2])L(u,v,2,2,'#aab2b8');},
  haystack(R,L,n){for(let v=0,j=0;v+6<=n.dep;v+=6,j++)for(let u=(j&1)?3:0;u+10<=n.len;u+=11){L(u,v,10,6,'#8a6e28');L(u,v,9,5,'#d0b050');L(u,v,9,1,'#ecd078');L(u+3,v,1,5,'#7a5a2a');L(u+7,v,1,5,'#7a5a2a');L(u+1,v+2,2,1,'#b0923c');}},
  trough(R,L,n){L(0,0,n.len,n.dep,'#4a321a');L(1,1,n.len-2,n.dep-2,'#7a5630');const water=n.sd%2;L(2,2,n.len-4,n.dep-4,water?'#3e7ea8':'#b89c48');
    for(let u=4;u<n.len-4;u+=5)L(u,2+(u&1),2,1,water?'#8ac4e0':'#e0c870');L(n.len>>1,1,1,n.dep-2,'#4a321a');},
  stallrail(R,L,n,f){const hz=f.w>=f.h,len=hz?f.w:f.h;R(f.x,f.y,f.w,f.h,'#5a3c20');if(hz){R(f.x,f.y,len,1,'#a07848');}else{R(f.x,f.y,1,len,'#a07848');}
    for(let i=0;i<len-2;i+=Math.max(6,(len-3)>>1)){if(hz){R(f.x+i,f.y,3,4,'#3a2412');R(f.x+i,f.y,2,1,'#c8a070');}else{R(f.x,f.y+i,4,3,'#3a2412');R(f.x,f.y+i,1,2,'#c8a070');}}},
  sacks(R,L,n){for(let u=0,k=0;u+7<=n.len;u+=7,k++){const v=(k+n.sd)&1;L(u,v,7,n.dep-v-1,'#7a6038');L(u+1,v+1,5,n.dep-v-3,'#c8a870');L(u+1,v+1,5,1,'#e0c490');L(u+2,v+3,3,2,k%2?'#8a3a2a':'#5a7a30');L(u+2,0,3,2,'#6a5030');}},
  toolwall(R,L,n){L(0,0,n.len,2,'#4a321a');
    L(2,2,1,n.dep-2,'#a8804e');L(0,n.dep-3,5,1,'#b8c0c8');for(const u of [0,2,4])L(u,n.dep-2,1,2,'#b8c0c8');                                          // forcado
    L(9,1,1,n.dep-3,'#a8804e');L(7,n.dep-3,5,3,'#8a949e');L(7,n.dep-3,5,1,'#d0d8de');                                                                 // pa
    L(16,1,1,n.dep-1,'#a8804e');L(14,n.dep-2,5,2,'#6a747c');                                                                                          // enxada
    if(n.len>=26){L(22,1,5,5,'#c8a050');L(23,2,3,3,'#4a321a');}},                                                                                      // corda
  saddle(R,L,n){L(0,n.dep-3,n.len,2,'#5a3e26');L(2,1,n.len-4,n.dep-2,'#4a2410');L(3,2,n.len-6,n.dep-4,'#8a4a22');L(4,3,3,n.dep-6,'#b06a34');L(n.len-5,2,2,n.dep-4,'#5a2e16');L(1,4,2,3,'#c8ced4');L(n.len-3,4,2,3,'#c8ced4');},
  milkcans(R,L,n,f){const hz=f.w>=f.h;for(let i=0;i+6<=n.len;i+=6){const cx=hz?f.x+i+3:f.x+(f.w>>1),cy=hz?f.y+(f.h>>1):f.y+i+3;disc(R,cx,cy,3,'#5a646c');disc(R,cx-1,cy-1,2,'#c4ced6');disc(R,cx,cy,1,'#7a848c');R(cx-2,cy-2,1,1,'#f4f8fa');}},
  wheelbarrow(R,L,n){const d=n.dep;L(n.len-5,(d>>1)-2,5,4,'#141416');L(n.len-4,(d>>1)-1,3,2,'#6a6e74');                       // roda na frente
    L(0,1,7,2,'#a07848');L(0,d-3,7,2,'#a07848');L(0,1,2,2,'#2a1a10');L(0,d-3,2,2,'#2a1a10');                                          // cabos
    L(5,1,n.len-12,d-2,'#7a2e22');L(n.len-7,3,3,d-6,'#7a2e22');L(6,2,n.len-14,d-4,'#b8503a');L(6,2,n.len-14,1,'#dc7a5c');            // cacamba
    L(8,4,n.len-17,d-8,'#c8a850');L(9,4,3,1,'#ecd078');L(12,d-6,4,1,'#8a6e28');},
  prack(R,L,n,f){L(0,0,n.len,n.dep,'#2a3038');for(let u=1,k=0;u+11<=n.len;u+=13,k++){L(u,1,12,n.dep-2,'#9a7a46');L(u+1,2,10,n.dep-4,['#c89c5c','#b48448','#d8b478','#8a9a6a'][(k+f.sd)%4]);L(u+1,2,10,1,'rgba(255,255,255,.35)');L(u+5,2,2,n.dep-4,'#8a6a3a');}
    for(const u of [0,n.len-2])for(const v of [0,n.dep-2])L(u,v,2,2,'#e87a20');L(13,0,1,n.dep,'#e87a20');L(26,0,1,n.dep,'#e87a20');},
  forklift(R,L,n){L(n.len-9,3,9,2,'#8a949e');L(n.len-9,n.dep-5,9,2,'#8a949e');L(n.len-11,1,3,n.dep-2,'#3a3e44');                                         // garfos e mastro
    for(const u of [2,n.len-18]){L(u,0,6,4,'#101012');L(u,n.dep-4,6,4,'#101012');}
    L(1,2,n.len-12,n.dep-4,'#a87c10');L(2,3,n.len-14,n.dep-6,'#e0ac20');L(2,3,n.len-14,1,'#f8d468');L(2,4,3,n.dep-8,'#6a5010');L(8,5,7,n.dep-10,'#2a2c30');L(10,6,3,n.dep-12,'#52565c');},
  boxstack(R,L,n){const g=['#b48c50','#c8a066','#9a7440'];for(let v=0,j=0;v+8<=n.dep;v+=9,j++)for(let u=0,i=0;u+9<=n.len;u+=10,i++){const c=g[(i+j+n.sd)%3];L(u,v,10,9,'#5a4020');L(u,v,9,8,c);L(u,v,9,1,'rgba(255,255,255,.3)');L(u+3,v,3,8,'#d8c090');}},
  drums(R,L,n,f){const hz=f.w>=f.h,g=['#2e5a8a','#8a3a2a','#4a6a3a'];for(let i=0,k=0;i+10<=n.len;i+=11,k++){const cx=hz?f.x+i+5:f.x+(f.w>>1),cy=hz?f.y+(f.h>>1):f.y+i+5,c=g[(k+n.sd)%3];disc(R,cx,cy,5,'#17191c');disc(R,cx,cy,4,c);disc(R,cx-1,cy-1,2,'rgba(255,255,255,.22)');R(cx+1,cy+1,2,2,'#c8ced4');}},
  filecab(R,L,n){L(0,0,n.len,n.dep,'#4a525a');L(1,1,n.len-2,n.dep-2,'#9aa4ac');for(let u=1;u+5<=n.len;u+=5){L(u+1,2,4,n.dep-4,'#b8c2c8');L(u+2,n.dep-3,2,1,'#2a3036');L(u+2,3,2,1,'#e8e4d0');}},
  loadcart(R,L,n){L(0,1,n.len-4,n.dep-2,'#3a4048');L(1,2,n.len-6,n.dep-4,'#6a747c');L(2,2,7,n.dep-4,'#c89c5c');L(4,2,2,n.dep-4,'#8a6a3a');L(n.len-4,2,4,1,'#c8a020');L(n.len-4,n.dep-3,4,1,'#c8a020');L(n.len-1,2,1,n.dep-4,'#c8a020');
    for(const u of [1,n.len-9]){L(u,0,4,1,'#101012');L(u,n.dep-1,4,1,'#101012');}},
  footlocker(R,L,n){L(0,0,n.len,n.dep,'#1e2416');L(1,1,n.len-2,n.dep-2,'#52603a');L(1,1,n.len-2,1,'#748452');L(2,1,1,n.dep-2,'#2e3620');L(n.len-3,1,1,n.dep-2,'#2e3620');L((n.len>>1)-1,n.dep-3,3,2,'#c8b060');},
  ammobox(R,L,n){L(0,0,n.len,n.dep,'#20260f');L(1,1,n.len-2,n.dep-2,'#5c6a32');L(1,1,n.len-2,1,'#808e50');L(n.len>>1,1,1,n.dep-2,'#2e3618');L(2,3,6,1,'#e8d850');L(2,5,4,1,'#e8d850');for(let u=(n.len>>1)+2;u<n.len-2;u+=2){L(u,3,1,4,'#d0a040');L(u,3,1,1,'#f0e0a0');}},
  rack(R,L,n){L(0,0,n.len,n.dep,'#22262c');L(1,1,n.len-2,n.dep-2,'#4a505a');L(1,1,n.len-2,1,'#6a727e');
    for(let u=2,k=0;u+3<=n.len-1;u+=4,k++){L(u,1,2,n.dep-3,'#14161a');L(u,n.dep-4,2,3,(k+n.sd)%3?'#7a4e28':'#3a3e30');L(u,1,1,2,'#9aa4ae');}L(1,n.dep>>1,n.len-2,1,'#8a929c');},
  maptable(R,L,n,f){const x=f.x,y=f.y,w=f.w,h=f.h;R(x,y,w,h,'#2e2214');R(x+1,y+1,w-2,h-2,'#6a5230');R(x+3,y+3,w-6,h-6,'#c8c09a');
    R(x+5,y+5,w>>2,h>>2,'#8aa060');R(x+(w>>1),y+(h>>1),w>>2,h>>2,'#8aa060');for(let i=4;i<w-4;i++)R(x+i,y+3+((i*7+f.sd)%5)+(h>>2),1,1,'#4a86b0');
    for(const [a,b2,c] of [[.3,.35,'#d83a30'],[.65,.3,'#d83a30'],[.55,.68,'#2e62c8'],[.25,.7,'#2e62c8']]){R(x+Math.round(w*a),y+Math.round(h*b2),2,2,c);}},
  radio(R,L,n){L(0,0,n.len,n.dep,'#262c1c');L(1,1,n.len-2,n.dep-2,'#525c3c');L(2,2,8,5,'#0c1a14');L(3,4,6,1,'#4ae080');L(5,3,1,3,'#4ae080');
    for(const u of [12,15,18]){L(u,2,2,2,'#c8ced4');L(u,5,2,2,'#14161a');}L(n.len-4,1,1,n.dep-3,'#c8ced4');L(n.len-5,1,3,1,'#c8ced4');L(12,n.dep-2,8,1,'#1c2012');L(n.len-3,n.dep-3,1,1,'#e83a30');},
  messtable(R,L,n){L(1,0,n.len-2,5,'#4a321a');L(2,1,n.len-4,3,'#8a6438');L(1,n.dep-5,n.len-2,5,'#4a321a');L(2,n.dep-4,n.len-4,3,'#8a6438');                // bancos
    L(0,6,n.len,n.dep-12,'#3a2814');L(1,7,n.len-2,n.dep-14,'#a87e4c');L(1,7,n.len-2,1,'#c49c68');
    for(let u=3,k=0;u+5<=n.len-2;u+=8,k++){L(u,8+(k&1)*2,5,4,'#a8b0b8');L(u+1,9+(k&1)*2,3,2,(k+n.sd)%3?'#8a6a30':'#c8ced4');}},
  sandbags(R,L,n){for(let j=0;j<2;j++)for(let u=j?3:0;u+7<=n.len;u+=7){const v=j*4;L(u,v,7,5,'#5a5230');L(u,v,6,4,'#a89a62');L(u+1,v,4,1,'#c8bc86');L(u+3,v+1,1,2,'#887a48');}},
  generator(R,L,n){L(0,0,n.len,n.dep,'#20240f');L(1,1,n.len-2,n.dep-2,'#6a762e');L(1,1,n.len-2,1,'#909e48');for(let u=3;u<10;u+=2)L(u,3,1,n.dep-6,'#2a2e18');L(12,3,6,4,'#2a2c30');L(13,4,1,1,'#4ae080');L(15,4,1,1,'#e8c040');L(13,n.dep-4,3,3,'#c83a2a');L(14,n.dep-3,1,1,'#f0f0e8');}
});
window.homesTheme=homesTheme;window.HOME_KIT={HOME,ROLES,ROOMS,FLOORS,rug,rugMid,mat};
})();
