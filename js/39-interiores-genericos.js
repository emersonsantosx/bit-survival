/* ============ INTERIORES de apartamentos, escritorios e lojas sem letreiro ============
   Usa o mesmo motor do arquivo 38 (paredes e passagens continuam, so mudam o uso dos comodos, os moveis, o piso e o chao; gerador proprio;
   os itens mantem o tipo e vao para o movel que combina). Predio com letreiro (hotel, banco, lojas de ramo) continua com o arquivo 37.
   Apartamento: hall de entrada (caixas de correio e escada), sala, cozinha, quarto, banheiro e lavanderia.
   Escritorio: recepcao, sala das baias, reuniao, sala da chefia, arquivo e copa.
   Loja: um ramo sorteado pelo lugar do predio, conforme o mapa (mercearia, ferragens, camping, roupa de frio, bazar ou emporio). */
(function(){
const K=window.HOME_KIT;if(!K)return;
const {HOME,ROLES,ROOMS,FLOORS,rug,rugMid,mat}=K;
Object.assign(HOME,{apartment:1,office:1,shop:1});
/* [comprimento, profundidade, modo, guarda loot] */
Object.assign(FURN,{
  mailbox:[26,7,'along',1], stairs:[34,18,'along',0],
  cubicle:[22,18,'along',1], recdesk:[32,14,'along',1], conftable:[40,24,'free',1], bossdesk:[30,22,'free',1],
  printer:[16,12,'along',0], server:[18,10,'along',0], cooler:[9,9,'along',0], whiteboard:[30,5,'along',0],
  tentshow:[28,22,'free',1], paint:[24,9,'along',1]
});
Object.assign(FLOOT,{
  mailbox:{cloth:2,food:1,water:1,bandage:1,flashlight:.5}, cubicle:{food:2,water:3,bandage:1,ammo:.5,cloth:1}, recdesk:{water:3,food:2,bandage:1.5,ammo:.5},
  conftable:{water:4,food:3}, bossdesk:{ammo:1.5,water:2,food:2,bandage:1,pistol:.2}, tentshow:{cloth:4,backpack:2,arrows:1,food:1,water:1}, paint:{wood:1,stone:2,cloth:2,water:1}
});
/* mapa -> ramos de loja possiveis */
const SHOPS={city:['grocery','hardware','bazaar'],forest:['grocery','camping','hardware'],snow:['grocery','winter','hardware'],desert:['grocery','emporium','hardware']};
const shopKind=b=>{const l=SHOPS[selectedMap]||SHOPS.city;return l[(Math.round(b.x)*7+Math.round(b.y)*13+(b.w|0))%l.length];};
ROLES.apartment=n=>(n>=5?['foyer','living','kitchen','bedroom','bathroom','bedroom','laundry','dining']:['living',n>2?'kitchen':'bedroom','bedroom','bathroom']).slice(0,n);
ROLES.office=n=>(n<2?['openoffice']:['oreception','openoffice','meeting','bathroom','boss','archive','breakroom','openoffice']).slice(0,n);
ROLES.shop=(n,b)=>{b.shopKind=shopKind(b);const s='sh_'+b.shopKind,s2=s+'2';   // o salao e a segunda area de venda ficam com os comodos grandes
  return (n===2?[s,'stock']:[s,s2,'stock','bathroom','shopoffice',s2,'stock',s2]).slice(0,n);};
Object.assign(FLOORS,{foyer:'marble',oreception:'marble',openoffice:'carpet',meeting:'carpet2',boss:'parquet',archive:'conc',shopoffice:'carpet',stock:'conc',
  'office:breakroom':'tile','office:bathroom':'tile2','shop:bathroom':'tile'});
const SHOPFL={grocery:'tile',hardware:'whfloor',camping:'barnwood',winter:'darkwood',bazaar:'parquet',emporium:'terracotta'};
for(const k in SHOPFL)FLOORS['sh_'+k]=FLOORS['sh_'+k+'2']=SHOPFL[k];

/* ---------- apartamento ---------- */
ROOMS.foyer=({r,put,beside,A,B,C,D,corners,map})=>{
  const st_=put(r,'stairs',['t','l','r'],0)||put(r,'stairs',['t','l','r','b'],0,22);
  const m=put(r,'mailbox',[st_&&st_.s==='l'?'r':'l','t','r'],.3)||put(r,'mailbox',['r','t','b'],.5,16);mat(r,m,8,1,'mat');
  put(r,'recdesk',['r','t','l'],.7,24);put(r,'bench',['b',A,B],.9);
  if(map==='city')put(r,'bike',['b',C,D],.05);
  corners('plant',2);
  rug(r,r.x+r.w/2-9,r.y+r.h-34,18,32,0);
};
/* ---------- escritorio ---------- */
ROOMS.oreception=({r,put,beside,free,A,B,C,D,corners,area})=>{
  const d=put(r,'recdesk',['t',A,B],.4)||put(r,'recdesk',['t','l','r'],.4,22);mat(r,d,10,1);
  const s=put(r,'seats',['b'],.06)||put(r,'seats',['l','r'],.8);if(area>4500)put(r,'seats',['b'],.94);   // espera: bancos baixos junto da parede de baixo
  put(r,'couch',['r','l'],.7);if(area>4500)free(r,'ctable',.7,.6);
  put(r,'cooler',['t',C,D],.95);put(r,'filecab',['t',D,C],.05);
  corners('plant',2);
};
ROOMS.openoffice=({r,put,beside,free,A,B,C,D,corners,many,area})=>{
  /* baias lado a lado junto das paredes (de frente para a parede, cadeira para dentro) */
  const n=many(900,2,9);let c=0,last=null;
  const walls=r.w>=r.h?['t','b','l','r']:['l','r','t','b'];
  for(const s of walls){
    for(let i=0;i<4&&c<n;i++){last=i?beside(r,last,'cubicle'):put(r,'cubicle',[s],.12);if(!last)break;c++;}
    if(c>=n)break;
  }
  if(c<n)free(r,'cubicle',.5,.5);
  put(r,'printer',[A,B,C,D],0);
  const p=put(r,'filecab',[B,C,D,A],1);put(r,'cooler',[C,D,A,B],.9);put(r,'whiteboard',['t',C,D],.5);
  if(area>6000){put(r,'shelf',[D,C,B],.2);put(r,'desk',[A,D,B],.8);}
  corners('plant',2);
};
ROOMS.meeting=({r,put,beside,free,A,B,C,D,corners,area})=>{
  rugMid(r,.75,.65,1);
  if(!free(r,'conftable',.5,.5)&&!free(r,'dinset',.5,.5))put(r,'table',[A,B,C,D],.5);
  put(r,'whiteboard',['t','l','r'],.5);
  put(r,'bookcase',[B,C,D],.15);if(area>4000)put(r,'cooler',[C,D,A],.9);
  corners('plant',2);
};
ROOMS.boss=({r,put,beside,free,A,B,C,D,corners,area})=>{
  rugMid(r,.6,.55,0);
  if(!free(r,'bossdesk',.5,.35))put(r,'desk',[A,B,C,D],.5);
  const k=put(r,'bookcase',[A,B,C,D],0);beside(r,k,'bookcase');
  put(r,'couch',['b',C,D],.8,area<4000?20:undefined);put(r,'filecab',[C,D,B],.9);
  if(area>5000)put(r,'armchair',[D,C,B],.2);
  corners('plant',1);put(r,'lamp',[D,C,B,A],0);
};
ROOMS.archive=({r,put,beside,free,A,B,C,D,corners,area})=>{
  const f1=put(r,'filecab',[A,B,C],0),f2=beside(r,f1,'filecab');beside(r,f2,'filecab');
  const s1=put(r,'server',[B,C,D],1);beside(r,s1,'server');
  put(r,'printer',[C,D,A],.5);put(r,'shelf',[D,A,B],.3);
  if(area>4000)free(r,'filecab',.5,.5);
  put(r,'crate',[D,C,B,A],1);
};
/* ---------- lojas ---------- */
/* cada ramo: paredes (em ordem) e expositores no meio do salao */
const WALLS={
  grocery:['drinks','drinks','produce','shelf','freezer','shelf','sacks'],
  hardware:['toolwall','toolwall','paint','workbench','woodpile','paint','drums','shelf'],
  camping:['huntrack','coatrack','trunk','shelf','huntrack','woodpile','shelf'],
  winter:['coatrack','skis','coatrack','skis','heater','shelf','woodpile','mannequin'],
  bazaar:['shelf','bookcase','dresser','shelf','toybox','mannequin','bike','lamp'],
  emporium:['waterjars','sacks','shelf','produce','waterjars','drinks','barrel','sacks']
};
const MIDDLE={grocery:['aisle'],hardware:['aisle','aisle','wheelbarrow'],camping:['tentshow','clothrack','display'],winter:['clothrack','display','clothrack'],
  bazaar:['display','aisle','clothrack'],emporium:['display','aisle','lowtable']};
function salesFloor(kind,front){
  return ({r,put,free,A,B,C,D,corners,many,area})=>{
    if(front){const c=free(r,'checkout',.12,.84)||put(r,'checkout',['l','r','b'],.8);mat(r,c,8,1,'mat');}
    const W=WALLS[kind],S=['t',A,B,C,D],AT=[.15,.85,.5,.25,.75,.35,.65,.5],total=many(1900,3,W.length);
    let w=0,c=0;
    const walls=max=>{for(;w<W.length&&c<max;w++)if(put(r,W[w],w<2?S:[A,B,C,D],AT[w]))c++;};
    walls(3);                                                   // primeiro as pecas que identificam o ramo
    const M=MIDDLE[kind],Q=[[.35,.4],[.72,.4],[.72,.74],[.3,.7],[.5,.22],[.5,.55]];
    for(let i=0,n=many(3200,1,5),k=0;i<Q.length&&k<n;i++)if(free(r,M[k%M.length],Q[i][0],Q[i][1]))k++;   // depois os expositores do meio
    walls(total);                                                // e o resto das paredes no que sobrar
    if(front)corners('plant',kind==='bazaar'||kind==='grocery'?1:0);
  };
}
for(const k in WALLS){ROOMS['sh_'+k]=salesFloor(k,true);ROOMS['sh_'+k+'2']=salesFloor(k,false);}
ROOMS.stock=({b,r,put,free,A,B,C,D,corners,area})=>{
  put(r,'shelf',[A,B,C],.2);put(r,'shelf',[B,C,D],.8);
  put(r,'boxstack',[C,D,A],0);put(r,'boxstack',[D,A,B],1);
  put(r,b.shopKind==='hardware'?'drums':b.shopKind==='grocery'||b.shopKind==='emporium'?'sacks':'trunk',[B,C,D,A],.5);
  corners('crate',2);if(area>4500)free(r,'loadcart',.5,.5);
};
ROOMS.shopoffice=({r,put,beside,A,B,C,D,corners})=>{
  rugMid(r,.5,.45,3);
  const d=put(r,'desk',[A,B,C],.4);beside(r,d,'filecab');
  put(r,'locker',[B,C,D],.2);put(r,'shelf',[C,D,A],.7);put(r,'cooler',[D,A,B],.9);
  corners('plant',1);
};

/* ---------- sprites vistos de cima (u ao longo da parede, v para dentro) ---------- */
const {DRAW,OPEN,disc}=window.FURN_ART;
Object.assign(OPEN,{cubicle:1,conftable:1,bossdesk:1,cooler:1,tentshow:1,whiteboard:1});
const seat=(L,u,v,c)=>{L(u,v,6,5,'#16181c');L(u+1,v+1,4,3,c||'#4a5260');L(u+1,v+4,4,1,'#2a2e36');};
Object.assign(DRAW,{
  mailbox(R,L,n){L(0,0,n.len,n.dep,'#4a3a22');L(1,1,n.len-2,n.dep-2,'#b09050');for(let u=2;u+4<=n.len;u+=5){L(u,2,4,n.dep-3,'#8a6c34');L(u+1,3,2,1,'#f0d890');if((u+n.sd)%3===0)L(u+1,n.dep-2,3,2,'#f4f0e4');}},
  stairs(R,L,n){L(0,0,n.len,n.dep,'#33302c');for(let u=1,k=0;u+4<=n.len-1;u+=4,k++){const g=Math.min(200,80+k*14);L(u,1,4,n.dep-4,'rgb('+g+','+(g-6)+','+(g-16)+')');L(u,1,1,n.dep-4,'rgba(255,255,255,.35)');L(u+3,1,1,n.dep-4,'rgba(0,0,0,.35)');}
    L(0,n.dep-3,n.len,2,'#7a5230');L(0,n.dep-3,n.len,1,'#b08050');for(let u=0;u<n.len;u+=8)L(u,n.dep-4,2,4,'#3a2614');},                  // corrimao
  cubicle(R,L,n){L(0,0,n.len,2,'#8a96a4');L(0,0,2,12,'#6a7684');L(n.len-2,0,2,12,'#6a7684');                                                // divisorias
    L(2,2,n.len-4,9,'#7e6040');L(3,3,n.len-6,7,'#a8845a');L(7,3,9,2,'#14161a');L(8,4,7,1,'#6ac0e0');L(8,7,7,2,'#d0d4d8');L(17,7,2,2,'#e8e4d8');
    if(n.sd%2)L(4,4,2,2,'#c8483a');else L(4,4,3,4,'#f0ece0');seat(L,(n.len>>1)-3,n.dep-7,['#4a5260','#6a3a3a','#33506e'][n.sd%3]);},
  recdesk(R,L,n){L(0,0,n.len,n.dep,'#3a2a1c');seat(L,(n.len>>1)-3,0);L(0,5,n.len,n.dep-5,'#3a2a1c');L(1,6,n.len-2,n.dep-7,'#9a7a54');L(1,n.dep-4,n.len-2,3,'#c8a878');
    L(4,6,8,3,'#14161a');L(5,7,6,1,'#6ac0e0');L(n.len-9,7,5,3,'#f0ece0');L(n.len-13,8,2,2,'#e8c850');},
  conftable(R,L,n){const g=n.len;for(let u=4;u+6<=g-3;u+=9){seat(L,u,0);seat(L,u,n.dep-5);}
    L(1,4,g-2,n.dep-8,'#2e1c12');L(2,5,g-4,n.dep-10,'#6e4a30');L(2,5,g-4,1,'#96704e');L((g>>1)-4,(n.dep>>1)-2,8,4,'#2a2c32');L((g>>1)-1,(n.dep>>1)-1,2,2,'#4ae080');
    for(let u=6,k=0;u+4<g-6;u+=9,k++)L(u,k%2?7:n.dep-11,4,4,(k+n.sd)%3?'#f0ece0':'#8a949e');},
  bossdesk(R,L,n){seat(L,(n.len>>1)-4,0,'#5a2a24');L((n.len>>1)-3,0,4,2,'#7a3a30');L(0,5,n.len,12,'#26140a');L(1,6,n.len-2,10,'#5a3018');L(1,6,n.len-2,1,'#8a5430');
    L(4,7,9,3,'#14161a');L(5,8,7,1,'#6ac0e0');L(17,8,6,5,'#f0ece0');L(18,9,4,1,'#6a7078');L(n.len-5,8,3,3,'#e8c850');L(4,12,6,2,'#2e5a3a');
    seat(L,5,n.dep-5);seat(L,n.len-11,n.dep-5);},
  printer(R,L,n){L(0,0,n.len,n.dep,'#3a4048');L(1,1,n.len-2,n.dep-2,'#c8ced4');L(2,2,n.len-6,5,'#2a2e36');L(3,3,n.len-8,1,'#8ad0f0');L(n.len-3,2,2,2,'#4ae080');L(3,n.dep-4,n.len-7,4,'#f4f4f0');},
  server(R,L,n){L(0,0,n.len,n.dep,'#0e1014');L(1,1,n.len-2,n.dep-2,'#2c323a');for(let u=2;u+3<=n.len-1;u+=4){L(u,2,3,n.dep-4,'#14181e');L(u+1,3,1,1,(u+n.sd)%3?'#4ae080':'#e8c040');L(u+1,5,1,1,'#4ac0f0');}},
  cooler(R,L,n,f){const cx=f.x+4,cy=f.y+4;R(f.x,f.y,9,9,'#8a949e');R(f.x+1,f.y+1,7,7,'#e0e6ea');disc(R,cx,cy,3,'#3a80b0');disc(R,cx-1,cy-1,2,'#8ad0f0');R(cx-2,cy-2,1,1,'#ffffff');},
  whiteboard(R,L,n){L(0,0,n.len,n.dep,'#7a848c');L(1,0,n.len-2,n.dep-2,'#f4f6f8');L(4,1,8,1,'#2e62c8');L(14,2,10,1,'#d83a30');L(6,2,5,1,'#2a2e34');L(3,n.dep-1,4,1,'#d83a30');L(9,n.dep-1,4,1,'#2e62c8');},
  tentshow(R,L,n){const c=[['#2e6a42','#4a9a60'],['#a85a1c','#d8823a'],['#2e4a7a','#4a6aaa']][n.sd%3];L(0,1,n.len,n.dep-2,'rgba(0,0,0,.25)');
    L(2,2,n.len-4,(n.dep>>1)-2,c[1]);L(2,n.dep>>1,n.len-4,(n.dep>>1)-2,c[0]);L(2,(n.dep>>1)-1,n.len-4,2,'#e8e4d4');L(n.len-8,(n.dep>>1)+1,5,(n.dep>>1)-3,'#141410');
    for(const u of [0,n.len-2])for(const v of [0,n.dep-2])L(u,v,2,2,'#c8ced4');},
  paint(R,L,n){L(0,0,n.len,n.dep,'#4a3a28');L(1,1,n.len-2,n.dep-2,'#7a6244');const g=['#c83a2a','#2e62c8','#e8c040','#3a9a50','#e8e8e4'];for(let u=2,k=0;u+5<=n.len;u+=6,k++){L(u,2,5,5,'#c8ced4');L(u+1,3,3,3,g[(k+n.sd)%5]);}}
});
})();
