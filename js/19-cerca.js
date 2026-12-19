/* ============ CERCA, PORTAO, PAREDE E PORTA (estilo Minecraft: pecas separadas, bate para desmontar, nada de zumbi quebrando) ============
   Peca = pedaco de 16 px na borda entre casas da grade: {x,y,d,g,o}. d='h' (horizontal, na linha y, coluna x) ou 'v' (vertical, na linha x, fileira y).
   g=0 cerca, g=1 portao, g=2 parede de madeira (alta, bloqueia tiro, visao e golpe), g=3 porta de madeira (o=1 aberta). Portao e porta abrem e fecham com o botao de interagir.
    Ferramenta Cerca poe cerca (1 madeira rende 2 pecas); ferramenta Portao poe portao (1 madeira) ou troca uma cerca por ele.
   Quem anda bate na peca com qualquer arma para desmontar (machado e mais rapido) e recupera a madeira. Zumbi nao quebra nada, SO NA LUA DE SANGUE (js/65).
   Tambem da para quebrar alguns objetos do mapa (bancos, caixotes, toras, placas...), menos predios, carros e coisas fundamentais.
   Este arquivo roda dentro de uma funcao propria: so os nomes da lista no fim ficam visiveis para o resto do jogo. */
(function(){
const CELL=16,FENCE_MAX=500;
const GT={fence:0,gate:1,wall:2,door:3},NAMES=['Cerca','Portão','Parede','Porta'],HP_F=[3,3,6,5];
/* MATERIAL da peca (f.m): 0 madeira, 1 pedra, 2 metal. A vida e a da peca de madeira vezes MULT; melhorar custa pedra (ou Sucata) e reparar custa 1 do mesmo material */
const MULT=[1,2.6,4.5],MAT_ITEM=['wood','stone','scrap'],MAT_NAME=['madeira','pedra','metal'],UP_COST=[1,2,3,3];   // UP_COST: por tipo de peca (cerca, portao, parede, porta)
const fmax=f=>HP_F[f.g|0]*MULT[f.m|0];
const PIECE_COST={gate:1,wall:2,door:3};   // madeira por peca (a cerca rende 2 pecas por madeira)
const isFT=t=>t in GT||t==='reinforce',isOpenable=f=>f.g===1||f.g===3,isTall=f=>f.g>=2,gv=v=>(v===1||v===2||v===3)?v:0;
let tallN=0,tallSet=null;   // tallSet: celulas de 64 px (e vizinhas) com peca alta; descarta rapido quase todo ponto do segmento sem consultar o mapa
let fences=[];
const fkey=(x,y,d)=>d+x+','+y;
let fmap=new Map();
function reindex(){tallSet=null;fmap=new Map();tallN=0;for(const f of fences){fmap.set(fkey(f.x,f.y,f.d),f);if(isTall(f))tallN++;}}
function addPiece(f){tallSet=null;fences.push(f);fmap.set(fkey(f.x,f.y,f.d),f);if(isTall(f))tallN++;}
let remoteOp=false;   // true enquanto aplica algo vindo de outro jogador (o telhado que cair nao solta madeira de novo)
function dropPiece(f){tallSet=null;fences=fences.filter(q=>q!==f);fmap.delete(fkey(f.x,f.y,f.d));if(isTall(f)){tallN--;if(window.roofRecalc)roofRecalc(remoteOp);}}
const fenceAt=(x,y,d)=>fmap.get(fkey(x,y,d));

/* borda da grade mais perto do ponto a frente do jogador */
function frontEdge(){
  const fx=P.x+Math.cos(P.face)*12,fy=P.y+Math.sin(P.face)*12;
  const gx=Math.round(fx/CELL),gy=Math.round(fy/CELL);
  if(Math.abs(fx-gx*CELL)<Math.abs(fy-gy*CELL))return {x:gx,y:Math.floor(fy/CELL),d:'v'};
  return {x:Math.floor(fx/CELL),y:gy,d:'h'};
}
const mid=e=>e.d==='h'?{x:e.x*CELL+CELL/2,y:e.y*CELL}:{x:e.x*CELL,y:e.y*CELL+CELL/2};
function edgeBad(e){   // motivo se NAO der para por cerca ali; null se der
  const m=mid(e),ends=e.d==='h'?[[e.x*CELL,e.y*CELL],[e.x*CELL+CELL,e.y*CELL]]:[[e.x*CELL,e.y*CELL],[e.x*CELL,e.y*CELL+CELL]];
  if(m.x<24||m.y<24||m.x>WW-24||m.y>WH-24)return 'Longe demais da borda do mapa';
  if(pointInLake(m.x,m.y)||pointInLake(ends[0][0],ends[0][1])||pointInLake(ends[1][0],ends[1][1]))return 'Não dá para cercar na água';
  if(bldNear(m.x,m.y,4))return 'Perto demais de uma construção';
  if(selectedMap==='city'&&(onCityRoad(m.x,m.y,4)||(ORLA&&(onSand(m.x,m.y)||onPier(m.x,m.y)))))return 'Não dá para cercar a rua';
  if(solidPoint(m.x,m.y,3))return 'Tem algo no caminho';
  return null;
}
/* o que o botao faz na borda da frente: FENCE/GATE/WALL/DOOR poe a peca, REPLACE troca (cerca por portao, parede por porta) */
function fenceIntent(){
  const e=frontEdge(),f=fenceAt(e.x,e.y,e.d),tool=P.tool,cost=PIECE_COST[tool]||1;
  if(tool==='reinforce'){   // Reforco: melhora (madeira > pedra > metal) ou repara a peca da frente
    if(!f){const d=window.defRepairAt&&defRepairAt();if(d)return {e,act:'DEF',d,bad:d.hp>=(d.k==='tower'?DEF_TOWER_HP:DEF_TRAP_HP)-.01?'Essa construção está inteira':countInv('wood')<1?'Falta madeira para reparar':null};return {e,act:'NONE',bad:'Aponte para uma peça construída (cerca, portão, parede, porta, armadilha ou torre)'};}
    if(f.s)return {e,act:'NONE',bad:'Essa cerca é da cidade: não dá para reforçar'};
    const m=f.m|0,hurt=f.hp!==undefined&&f.hp<fmax(f)-.01;
    if(hurt){const it=MAT_ITEM[m];return {e,act:'REPAIR',cost:1,item:it,bad:countInv(it)<1?'Falta '+ITEMS[it].n+' para reparar':null};}
    if(m>=2)return {e,act:'NONE',bad:'Já é de metal: não dá para melhorar mais'};
    const it=MAT_ITEM[m+1],c=UP_COST[f.g|0];
    return {e,act:'UPGRADE',cost:c,item:it,bad:countInv(it)<c?'Falta '+ITEMS[it].n+' ('+c+' para virar '+MAT_NAME[m+1]+')':null};
  }   // cerca: 1 madeira rende 2 pecas
  const lack=tool==='fence'?!(P._fcred>0)&&countInv('wood')<1:countInv('wood')<cost;
  if(f){
    if(f.s)return {e,act:'FIXED',bad:'Essa cerca é da cidade: bata nela para desmontar'};
    if((tool==='gate'&&f.g===0)||(tool==='door'&&f.g===2))return {e,act:'REPLACE',cost,bad:countInv('wood')<cost?'Falta madeira':null};
    if(!(f.m|0)&&f.hp!==undefined&&f.hp<fmax(f))return {e,act:'REPAIR',cost:1,item:'wood',bad:countInv('wood')<1?'Falta madeira para reparar':null};   // peca danificada: 1 madeira restaura
    return {e,act:'FIXED',bad:'Já tem '+(f.g===1?'um ':'uma ')+NAMES[f.g].toLowerCase()+' aqui (bata para desmontar)'};
  }
  const bad=fences.filter(q=>!q.s).length>=FENCE_MAX?'Construções demais':lack?'Falta madeira':edgeBad(e);
  return {e,act:{fence:'FENCE',gate:'GATE',wall:'WALL',door:'DOOR'}[tool],cost,bad};
}
function send(f,g){if(MP.active)sendEvt('fenceSet',{x:f.x,y:f.y,d:f.d,g:g,o:f.o?1:0,m:f.m|0});}
function fenceBuild(quiet){
  if(P&&(P.tw||P.dt)){if(!quiet){toast(P.dt?'Desça da torre para construir':'Desça do posto de vigia para construir');beep(130,.08,'square',.04);}return;}
  if(P&&P.tool==='log'){if(window.logPlace)logPlace(quiet);return;}   // tronco (modulo 24)
  if(P&&P.tool==='stash'){if(window.stashPlace)stashPlace(quiet);return;}   // bau (modulo 22)
  if(P&&(P.tool==='trap'||P.tool==='dtower')){if(window.defBuild)defBuild(quiet);return;}   // armadilha e torre de defesa (modulo 70)
  if(P&&CELL_TOOLS[P.tool]){if(window.cellBuild)cellBuild(quiet);return;}   // piso e telhado (modulo 20)
  if(!P||P.dead||P.inVehicle||P.inside||!isFT(P.tool))return;
  const it=fenceIntent(),e=it.e;
  if(it.bad){if(!quiet){toast(it.bad);beep(130,.08,'square',.04);}return;}
  const m=mid(e);
  if(it.act==='NONE')return;
  if(it.act==='DEF'){defRepair(it.d);return;}
  if(it.act==='REPAIR'){
    removeInv(it.item||'wood',1);const f=fenceAt(e.x,e.y,e.d);f.hp=fmax(f);structDmgSend(fk(f),f.hp);
    beep(300,.07,'triangle',.05,80);toast(NAMES[f.g]+' reparada');return;
  }
  if(it.act==='UPGRADE'){
    removeInv(it.item,it.cost);const f=fenceAt(e.x,e.y,e.d);f.m=(f.m|0)+1;f.hp=undefined;send(f,f.g);structDmgSend(fk(f),fmax(f));
    beep(220,.09,'square',.05,120);toast(NAMES[f.g]+' agora é de '+MAT_NAME[f.m]+'!');
    for(let i=0;i<8;i++)parts.push({x:m.x+rnd(-6,6),y:m.y-4+rnd(-3,3),vx:rnd(-26,26),vy:rnd(-30,-6),t:.4,c:f.m>1?'#9fb4c8':'#b4b4b4'});
    return;
  }
  if(it.act==='REPLACE'){
    removeInv('wood',it.cost);const f=fenceAt(e.x,e.y,e.d);tallSet=null;if(isTall(f))tallN--;f.g=GT[P.tool];if(isTall(f))tallN++;f.o=0;f.hp=undefined;send(f,f.g);
    beep(260,.07,'triangle',.05,60);return;
  }
  if(P.tool!=='fence')removeInv('wood',it.cost);else{if(!(P._fcred>0)){removeInv('wood',1);P._fcred=2;}P._fcred--;}
  const f={x:e.x,y:e.y,d:e.d,g:GT[P.tool],o:0};addPiece(f);send(f,f.g);
  beep(200,.06,'triangle',.05,-40);for(let i=0;i<4;i++)parts.push({x:m.x+rnd(-5,5),y:m.y+rnd(-2,2),vx:rnd(-12,12),vy:rnd(-24,-6),t:.3,c:'#e8e4d8'});
}

/* ---- portinha: abre e fecha com o botao de interagir; fechada barra como a cerca, aberta deixa passar ---- */
const gateRect=f=>f.d==='h'?{x:f.x*CELL,y:f.y*CELL-2,w:CELL,h:4}:{x:f.x*CELL-2,y:f.y*CELL,w:4,h:CELL};
const solidRect=f=>f.d==='h'?{x:f.x*CELL-.5,y:f.y*CELL-(f.g>=2?2.5:1.5),w:CELL+1,h:f.g>=2?5:3}:{x:f.x*CELL-(f.g>=2?2.5:1.5),y:f.y*CELL-.5,w:f.g>=2?5:3,h:CELL+1};
function fenceGateCands(){
  const out=[];if(!P||P.dead||P.inVehicle||P.inside||!fences.length)return out;
  const cx=Math.floor(P.x/CELL),cy=Math.floor(P.y/CELL);
  for(let i=cx-2;i<=cx+3;i++)for(let j=cy-2;j<=cy+3;j++)for(const d of ['h','v']){
    const f=fmap.get(d+i+','+j);if(!f||!isOpenable(f))continue;
    const r=gateRect(f),px=clamp(P.x,r.x,r.x+r.w),py=clamp(P.y,r.y,r.y+r.h),ed=Math.max(0,Math.hypot(P.x-px,P.y-py)-P.r);
    if(ed<=12)out.push({f,ed,px,py});
  }
  return out;
}
function fenceToggle(f){
  if(!f||!isOpenable(f))return;
  f.o=f.o?0:1;send(f,f.g);
  beep(f.o?240:170,.09,'triangle',.05,f.o?60:-60);
}

/* ---- colisao: cerca fechada empurra para fora (jogador, zumbis e animais); a portinha aberta deixa passar ---- */
function fenceHit(e,r){
  if(!fences.length)return;
  const cx=Math.floor(e.x/CELL),cy=Math.floor(e.y/CELL);
  for(let i=cx-1;i<=cx+1;i++)for(let j=cy;j<=cy+1;j++){const f=fmap.get('h'+i+','+j);if(f&&!(isOpenable(f)&&f.o))pushRect(e,r,solidRect(f));}
  for(let i=cx;i<=cx+1;i++)for(let j=cy-1;j<=cy+1;j++){const f=fmap.get('v'+i+','+j);if(f&&!(isOpenable(f)&&f.o))pushRect(e,r,solidRect(f));}
}

/* ---- lua de sangue (js/65): so nessa noite o zumbi derruba a peca do jogador que o barra. So o anfitriao ou o solo chama.
   A peca da cidade (f.s) nunca cai. rate = golpes por segundo; a peca tem HP_F golpes de vida e quebra como se o jogador a tivesse
   desmontado, sem devolver madeira. O dano e a queda seguem pelos mesmos avisos de rede do jogador (structDmg e structBreak). ---- */
function fenceZombieHit(z,dt,rate,ang){   // ang: direcao em que ele quer ir (o corpo pode estar desviando de lado; a peca que importa e a que esta nessa direcao)
  if(!fences.length||!(dt>0))return false;
  const a0=Number.isFinite(ang)?ang:(z.face||0),cx=Math.floor(z.x/CELL),cy=Math.floor(z.y/CELL),hx=Math.cos(a0),hy=Math.sin(a0);
  let best=null,bd=1e9;
  const test=f=>{
    if(!f||f.s||(isOpenable(f)&&f.o))return;
    const r=solidRect(f),px=clamp(z.x,r.x,r.x+r.w),py=clamp(z.y,r.y,r.y+r.h),dx=px-z.x,dy=py-z.y,dd=Math.hypot(dx,dy);
    if(dd>z.r+4)return;
    if(dd>.01&&(dx*hx+dy*hy)/dd<.25)return;   // so a peca que esta na frente dele, nao a que ele esta so roçando
    if(dd<bd){bd=dd;best=f;}
  };
  for(let i=cx-1;i<=cx+1;i++)for(let j=cy;j<=cy+1;j++)test(fmap.get('h'+i+','+j));
  for(let i=cx;i<=cx+1;i++)for(let j=cy-1;j<=cy+1;j++)test(fmap.get('v'+i+','+j));
  if(!best)return window.defZombieHit?defZombieHit(z,dt,rate,ang):false;
  const f=best,key=fk(f),mx=f.d==='h'?f.x*CELL+CELL/2:f.x*CELL,my=f.d==='h'?f.y*CELL:f.y*CELL+CELL/2;
  if(f.hp===undefined)f.hp=fmax(f);
  f.hp-=rate*dt;f._hit=T;
  z._bang=(z._bang||0)-dt;
  if(z._bang<=0){
    z._bang=.55+Math.random()*.25;z.lunge=.12;
    for(let i=0;i<3;i++)parts.push({x:mx+rnd(-6,6),y:my-3,vx:rnd(-24,24),vy:rnd(-34,-6),t:.35,c:'#9a6a3a'});
    const dp=Math.hypot(P.x-mx,P.y-my);
    if(dp<300)beep(58+Math.random()*14,.16,'sine',.1*(1-dp/300),-18,'amb');   // pancada grave e abafada, mais fraca com a distancia
  }
  if(f.hp>0){
    if(!f._sd||T-f._sd>.6){f._sd=T;structDmgSend(key,f.hp);}   // avisa os outros jogadores quanta vida sobrou (no maximo ~2x por segundo)
    return true;
  }
  removeKey(key);
  if(MP.active)sendEvt('structBreak',{k:key});
  for(let i=0;i<10;i++)parts.push({x:mx,y:my-4,vx:rnd(-50,50),vy:rnd(-60,-10),t:.55,c:i%2?'#9a6a3a':'#5a3c20'});
  beep(44,.4,'sine',.1,-12,'amb');
  return true;
}

/* ---- quebrar: bater com qualquer arma desmonta cerca, portao e alguns objetos; recupera madeira ---- */
const BREAK={   // hp, madeira devolvida [min,max], som (w=madeira, s=metal/pedra)
  log:{hp:4,wood:[2,2],n:'Tora'},stump:{hp:3,wood:[1,1],n:'Toco'},frozen_log:{hp:4,wood:[2,2],n:'Tora'},
  bench:{hp:4,wood:[2,2],n:'Banco'},crate:{hp:3,wood:[1,2],n:'Caixote'},sign:{hp:2,wood:[1,1],n:'Placa'},
  barrier:{hp:5,wood:[0,0],n:'Barreira',s:1},mailbox:{hp:3,wood:[0,0],n:'Caixa de correio',s:1},trash:{hp:2,wood:[0,0],n:'Lixeira',s:1},
  cone:{hp:1,wood:[0,0],n:'Cone',s:1},snowman:{hp:2,wood:[0,0],n:'Boneco de neve'},
  // plantas (p=1): arbustos e cactos. Arvore, pedra e construcao ao alcance tem prioridade sobre elas (ver structTarget)
  bush:{hp:2,wood:[0,1],n:'Arbusto',p:1},bush2:{hp:2,wood:[0,1],n:'Arbusto',p:1},berry:{hp:2,wood:[0,1],n:'Arbusto de frutinhas',p:1},
  drybush:{hp:2,wood:[1,1],n:'Arbusto seco',p:1},frozen_bush:{hp:2,wood:[0,1],n:'Arbusto nevado',p:1},yucca:{hp:3,wood:[0,1],n:'Iúca',p:1},
  cactus_sm:{hp:2,wood:[0,0],n:'Cacto',p:1,c:1},cactus_bg:{hp:3,wood:[0,0],n:'Cacto',p:1,c:1},cactus_tall:{hp:3,wood:[0,0],n:'Cacto',p:1,c:1}
};
const CITY_BUSH={hp:2,wood:[0,1],n:'Arbusto',p:1};   // arbustos dos quintais da cidade (lista cityDecor)
/* moveis das casas: machado para os de madeira, picareta para os de metal e louca. tool = arma exigida; hp = resistencia
   (machado tira 2 por golpe, picareta .85); mat = material devolvido [item,min,max]; n = nome */
const FBREAK={
  couch:{tool:'axe',hp:6,mat:[['cloth',2,3],['wood',1,2]],n:'Sofá'},tv:{tool:'pickaxe',hp:3,mat:[['stone',1,1]],n:'TV'},
  table:{tool:'axe',hp:5,mat:[['wood',2,3]],n:'Mesa'},bed:{tool:'axe',hp:6,mat:[['wood',2,3],['cloth',1,2]],n:'Cama'},bed2:{tool:'axe',hp:8,mat:[['wood',3,4],['cloth',2,3]],n:'Cama de casal'},
  medbed:{tool:'pickaxe',hp:5,mat:[['stone',2,2],['cloth',1,1]],n:'Maca'},bunk:{tool:'axe',hp:7,mat:[['wood',3,3],['cloth',1,1]],n:'Beliche'},
  wardrobe:{tool:'axe',hp:7,mat:[['wood',3,4]],n:'Guarda-roupa'},nightstand:{tool:'axe',hp:3,mat:[['wood',1,2]],n:'Criado-mudo'},
  shelf:{tool:'axe',hp:4,mat:[['wood',2,3]],n:'Prateleira'},counter:{tool:'axe',hp:6,mat:[['wood',2,3]],n:'Balcão'},
  fridge:{tool:'pickaxe',hp:5,mat:[['stone',2,3]],n:'Geladeira'},stove:{tool:'pickaxe',hp:5,mat:[['stone',2,3]],n:'Fogão'},fireplace:{tool:'pickaxe',hp:9,mat:[['stone',3,4]],n:'Lareira'},
  ksink:{tool:'pickaxe',hp:4,mat:[['stone',2,2]],n:'Pia'},sink:{tool:'pickaxe',hp:4,mat:[['stone',1,2]],n:'Pia'},
  toilet:{tool:'pickaxe',hp:4,mat:[['stone',2,2]],n:'Vaso'},tub:{tool:'pickaxe',hp:6,mat:[['stone',3,3]],n:'Banheira'},
  desk:{tool:'axe',hp:5,mat:[['wood',2,3]],n:'Escrivaninha'},pcdesk:{tool:'axe',hp:5,mat:[['wood',2,3]],n:'Computador'},arcade:{tool:'pickaxe',hp:6,mat:[['stone',2,3]],n:'Fliperama'},locker:{tool:'pickaxe',hp:4,mat:[['stone',2,2]],n:'Armário de aço'},
  medcab:{tool:'pickaxe',hp:4,mat:[['stone',2,2]],n:'Armário médico'},rack:{tool:'pickaxe',hp:5,mat:[['stone',2,3]],n:'Suporte de armas'},
  crate:{tool:'axe',hp:3,mat:[['wood',1,2]],n:'Caixote'},barrel:{tool:'axe',hp:3,mat:[['wood',1,2]],n:'Barril'},bench:{tool:'axe',hp:4,mat:[['wood',2,2]],n:'Banco'},
  workbench:{tool:'axe',hp:7,mat:[['wood',3,4]],n:'Bancada'},hay:{tool:'axe',hp:2,mat:[['cloth',1,1]],n:'Feno'},plant:{tool:'axe',hp:2,mat:[['wood',0,1]],n:'Planta'},
  bookcase:{tool:'axe',hp:5,mat:[['wood',2,3]],n:'Estante'},dresser:{tool:'axe',hp:5,mat:[['wood',2,3]],n:'Cômoda'},lamp:{tool:'axe',hp:1,mat:[['wood',0,1]],n:'Abajur'},
  pallet:{tool:'axe',hp:3,mat:[['wood',2,2]],n:'Palete'},aisle:{tool:'axe',hp:5,mat:[['wood',2,3]],n:'Gôndola'},meet:{tool:'axe',hp:8,mat:[['wood',4,4]],n:'Mesa de reunião'},
  // lojas da cidade (arquivo 37)
  pcounter:{tool:'axe',hp:6,mat:[['wood',2,3]],n:'Balcão'},oven:{tool:'pickaxe',hp:9,mat:[['stone',3,4]],n:'Forno de pizza'},prep:{tool:'pickaxe',hp:5,mat:[['stone',2,2]],n:'Mesa de preparo'},
  pboxes:{tool:'axe',hp:1,mat:[['cloth',0,1]],n:'Caixas de pizza'},diner:{tool:'axe',hp:5,mat:[['wood',2,3]],n:'Mesa'},
  barcounter:{tool:'axe',hp:8,mat:[['wood',3,4]],n:'Balcão do bar'},bottles:{tool:'axe',hp:4,mat:[['wood',1,2]],n:'Prateleira de garrafas'},stool:{tool:'axe',hp:2,mat:[['wood',0,1]],n:'Banqueta'},
  pool:{tool:'axe',hp:8,mat:[['wood',3,4],['cloth',1,1]],n:'Mesa de sinuca'},bartable:{tool:'axe',hp:5,mat:[['wood',2,2]],n:'Mesa'},jukebox:{tool:'pickaxe',hp:4,mat:[['stone',1,2]],n:'Jukebox'},
  cafecounter:{tool:'axe',hp:7,mat:[['wood',2,3]],n:'Balcão do café'},pastry:{tool:'pickaxe',hp:4,mat:[['stone',1,2]],n:'Vitrine de doces'},cafetable:{tool:'axe',hp:4,mat:[['wood',1,2]],n:'Mesinha'},
  pharmcounter:{tool:'axe',hp:6,mat:[['wood',2,3]],n:'Balcão da farmácia'},medshelf:{tool:'axe',hp:4,mat:[['wood',2,3]],n:'Prateleira de remédios'},medisle:{tool:'axe',hp:5,mat:[['wood',2,3]],n:'Gôndola'},
  checkout:{tool:'pickaxe',hp:5,mat:[['stone',2,2]],n:'Caixa'},freezer:{tool:'pickaxe',hp:5,mat:[['stone',2,3]],n:'Freezer'},produce:{tool:'axe',hp:4,mat:[['wood',2,3]],n:'Banca de frutas'},
  drinks:{tool:'pickaxe',hp:5,mat:[['stone',2,3]],n:'Geladeira de bebidas'},
  clothrack:{tool:'axe',hp:3,mat:[['cloth',2,3]],n:'Arara de roupas'},mannequin:{tool:'axe',hp:2,mat:[['wood',0,1],['cloth',1,1]],n:'Manequim'},
  fitting:{tool:'axe',hp:5,mat:[['wood',2,2],['cloth',1,1]],n:'Provador'},display:{tool:'axe',hp:5,mat:[['wood',2,3],['cloth',1,2]],n:'Expositor'},
  oilrack:{tool:'pickaxe',hp:4,mat:[['stone',2,2]],n:'Estante de óleo'},coffee:{tool:'pickaxe',hp:3,mat:[['stone',1,1]],n:'Máquina de café'},tires:{tool:'axe',hp:3,mat:[['cloth',0,1]],n:'Pneus'},
  carlift:{tool:'pickaxe',hp:12,mat:[['stone',4,5]],n:'Carro no elevador'},toolchest:{tool:'pickaxe',hp:5,mat:[['stone',2,3]],n:'Armário de ferramentas'},engine:{tool:'pickaxe',hp:5,mat:[['stone',2,2]],n:'Motor'},
  hdesk:{tool:'axe',hp:7,mat:[['wood',3,4]],n:'Balcão da recepção'},luggage:{tool:'axe',hp:3,mat:[['cloth',1,2]],n:'Carrinho de malas'},vending:{tool:'pickaxe',hp:5,mat:[['stone',2,3]],n:'Máquina de bebidas'},suitcase:{tool:'axe',hp:2,mat:[['cloth',1,1]],n:'Mala'},
  teller:{tool:'axe',hp:8,mat:[['wood',3,4]],n:'Guichê'},atm:{tool:'pickaxe',hp:6,mat:[['stone',2,3]],n:'Caixa eletrônico'},rope:{tool:'pickaxe',hp:2,mat:[['stone',0,1]],n:'Corda de fila'},
  safe:{tool:'pickaxe',hp:14,mat:[['stone',4,5]],n:'Cofre'},lockboxes:{tool:'pickaxe',hp:6,mat:[['stone',2,3]],n:'Cofres de aluguel'},cashpile:{tool:'axe',hp:3,mat:[['wood',1,2]],n:'Palete de dinheiro'},
  reception:{tool:'axe',hp:6,mat:[['wood',2,3]],n:'Balcão da recepção'},seats:{tool:'axe',hp:3,mat:[['wood',1,1],['cloth',1,1]],n:'Cadeiras'},ivstand:{tool:'pickaxe',hp:2,mat:[['stone',0,1]],n:'Suporte de soro'},monitor:{tool:'pickaxe',hp:3,mat:[['stone',1,1]],n:'Monitor'},
  // casas, cabanas, celeiros, galpoes e bases (arquivo 38)
  dinset:{tool:'axe',hp:5,mat:[['wood',2,3]],n:'Mesa com cadeiras'},ctable:{tool:'axe',hp:3,mat:[['wood',1,1]],n:'Mesa de centro'},armchair:{tool:'axe',hp:4,mat:[['cloth',1,2],['wood',1,1]],n:'Poltrona'},
  washer:{tool:'pickaxe',hp:4,mat:[['stone',1,2]],n:'Máquina de lavar'},shower:{tool:'pickaxe',hp:5,mat:[['stone',2,2]],n:'Chuveiro'},toybox:{tool:'axe',hp:2,mat:[['wood',1,1]],n:'Baú de brinquedos'},
  coatrack:{tool:'axe',hp:2,mat:[['cloth',1,2]],n:'Cabideiro'},woodpile:{tool:'axe',hp:3,mat:[['wood',3,4]],n:'Pilha de lenha'},heater:{tool:'pickaxe',hp:5,mat:[['stone',2,3]],n:'Aquecedor'},
  skis:{tool:'axe',hp:2,mat:[['wood',1,1]],n:'Esquis'},trunk:{tool:'axe',hp:5,mat:[['wood',2,3]],n:'Baú'},huntrack:{tool:'axe',hp:4,mat:[['wood',2,2]],n:'Suporte de caça'},
  waterjars:{tool:'pickaxe',hp:2,mat:[['stone',1,2]],n:'Potes de barro'},lowtable:{tool:'axe',hp:4,mat:[['wood',1,2],['cloth',1,1]],n:'Mesa baixa'},fan:{tool:'pickaxe',hp:2,mat:[['stone',0,1]],n:'Ventilador'},
  bike:{tool:'pickaxe',hp:3,mat:[['stone',1,1]],n:'Bicicleta'},tractor:{tool:'pickaxe',hp:14,mat:[['stone',4,5]],n:'Trator'},haystack:{tool:'axe',hp:4,mat:[['cloth',1,2]],n:'Fardos de feno'},
  trough:{tool:'axe',hp:4,mat:[['wood',2,2]],n:'Cocho'},stallrail:{tool:'axe',hp:3,mat:[['wood',1,2]],n:'Divisória da baia'},sacks:{tool:'axe',hp:3,mat:[['cloth',1,2]],n:'Sacos de ração'},
  toolwall:{tool:'axe',hp:3,mat:[['wood',1,2],['stone',0,1]],n:'Ferramentas'},saddle:{tool:'axe',hp:3,mat:[['cloth',1,2]],n:'Sela'},milkcans:{tool:'pickaxe',hp:3,mat:[['stone',1,2]],n:'Latões'},
  wheelbarrow:{tool:'pickaxe',hp:3,mat:[['stone',1,1],['wood',0,1]],n:'Carrinho de mão'},prack:{tool:'pickaxe',hp:6,mat:[['stone',1,2],['wood',1,2]],n:'Porta-paletes'},
  forklift:{tool:'pickaxe',hp:12,mat:[['stone',3,4]],n:'Empilhadeira'},boxstack:{tool:'axe',hp:3,mat:[['wood',1,2],['cloth',0,1]],n:'Pilha de caixas'},drums:{tool:'pickaxe',hp:5,mat:[['stone',2,3]],n:'Tambores'},
  filecab:{tool:'pickaxe',hp:4,mat:[['stone',1,2]],n:'Arquivo'},loadcart:{tool:'pickaxe',hp:3,mat:[['stone',1,2]],n:'Carrinho de carga'},footlocker:{tool:'axe',hp:4,mat:[['wood',1,2]],n:'Baú de soldado'},
  ammobox:{tool:'axe',hp:4,mat:[['wood',1,2],['stone',0,1]],n:'Caixas de munição'},maptable:{tool:'axe',hp:6,mat:[['wood',2,3]],n:'Mesa de mapas'},radio:{tool:'pickaxe',hp:4,mat:[['stone',2,2]],n:'Rádio'},
  messtable:{tool:'axe',hp:6,mat:[['wood',3,4]],n:'Mesa do refeitório'},sandbags:{tool:'pickaxe',hp:6,mat:[['cloth',1,1],['stone',1,2]],n:'Sacos de areia'},generator:{tool:'pickaxe',hp:6,mat:[['stone',2,3]],n:'Gerador'},
  // apartamentos, escritorios e lojas sem letreiro (arquivo 39)
  mailbox:{tool:'pickaxe',hp:5,mat:[['stone',1,2]],n:'Caixas de correio'},stairs:{tool:'axe',hp:12,mat:[['wood',4,5]],n:'Escada'},
  cubicle:{tool:'axe',hp:5,mat:[['wood',2,3]],n:'Baia'},recdesk:{tool:'axe',hp:6,mat:[['wood',2,3]],n:'Balcão'},conftable:{tool:'axe',hp:8,mat:[['wood',4,4]],n:'Mesa de reunião'},
  bossdesk:{tool:'axe',hp:7,mat:[['wood',3,4]],n:'Mesa da chefia'},printer:{tool:'pickaxe',hp:3,mat:[['stone',1,2]],n:'Copiadora'},server:{tool:'pickaxe',hp:5,mat:[['stone',2,3]],n:'Servidor'},
  cooler:{tool:'pickaxe',hp:2,mat:[['stone',0,1]],n:'Bebedouro'},whiteboard:{tool:'axe',hp:2,mat:[['wood',1,1]],n:'Quadro branco'},
  tentshow:{tool:'axe',hp:3,mat:[['cloth',2,3],['wood',0,1]],n:'Barraca de mostruário'},paint:{tool:'axe',hp:4,mat:[['wood',2,2],['stone',0,1]],n:'Estante de tintas'}
};
const FBREAK_DEF={tool:'axe',hp:4,mat:[['wood',1,2]],n:'Móvel'};
const fbOf=f=>FBREAK[f.k]||FBREAK_DEF;
const mk=(bi,f)=>'m:'+bi+','+Math.round(f.x)+','+Math.round(f.y)+','+f.k;
const broken=new Set();   // chaves das cercas da cidade e dos objetos do mapa ja destruidos (vai no save)
const fk=f=>'f:'+f.d+f.x+','+f.y,dk=d=>'d:'+d.x+','+d.y+','+d.type,ck=d=>'c:'+d.x+','+d.y;
function giveWood(n,x,y){for(let i=0;i<n;i++){if(!addItem('wood')){const it={t:'wood',x:x+rnd(-5,5),y:y+rnd(-3,3)};items.push(it);if(MP.active)sendEvt('itemAdded',{t:it.t,x:it.x,y:it.y});}}}
function structTarget(w){
  if(!P||P.dead||P.inVehicle)return null;
  const reach=(w.range||18)+8;let best=null,plant=null;
  const consider=(r,o,kind)=>{
    const px=clamp(P.x,r.x,r.x+r.w),py=clamp(P.y,r.y,r.y+r.h),d=Math.max(0,Math.hypot(P.x-px,P.y-py)-P.r);
    if(d>reach)return;
    if(d>3&&Math.abs(wrap(Math.atan2(py-P.y,px-P.x)-P.face))>1.35)return;   // so o que esta a frente
    const isPlant=kind==='c'||(kind==='d'&&BREAK[o.type].p),cur=isPlant?plant:best;
    if(cur&&d>=cur.d)return;
    const front=Math.abs(wrap(Math.atan2((kind==='f'||kind==='l'||kind==='m'||kind==='x'?py:o.y-3)-P.y,(kind==='f'||kind==='l'||kind==='m'||kind==='x'?px:o.x)-P.x)-P.face))<=1.35;
    const hit={d,o,kind,x:px,y:py,plant:!!isPlant,front};if(isPlant)plant=hit;else best=hit;
  };
  if(P.inside){   // dentro de casa: so os moveis
    if(P.inside.furn)for(const f of P.inside.furn)consider(f,f,'m');
    return best;
  }
  if(window.logList)for(const L of logList()){   // troncos do jogador e os que ja vem no mapa
    if(Math.abs(L.x-P.x)>reach+50||Math.abs(L.y-P.y)>reach+50)continue;
    const r=logRectOf(L);consider({x:r.x0,y:r.y0,w:r.x1-r.x0,h:r.y1-r.y0},L,'l');
  }
  const cx=Math.floor(P.x/CELL),cy=Math.floor(P.y/CELL);
  for(let i=cx-3;i<=cx+4;i++)for(let j=cy-3;j<=cy+4;j++)for(const dd of ['h','v']){const f=fmap.get(dd+i+','+j);if(f)consider(gateRect(f),f,'f');}
  if(window.defList)for(const d of defList()){
    if(Math.abs(d.x-P.x)>reach+40||Math.abs(d.y-P.y)>reach+40)continue;
    consider(defRect(d),d,'x');
  }
  for(const d of decorations){
    if(!BREAK[d.type]||Math.abs(d.x-P.x)>reach+14||Math.abs(d.y-P.y)>reach+14)continue;
    consider({x:d.x-6,y:d.y-8,w:12,h:10},d,'d');
  }
  for(const d of cityDecor){
    if(d.t!=='bush'||Math.abs(d.x-P.x)>reach+14||Math.abs(d.y-P.y)>reach+14)continue;
    consider({x:d.x-5,y:d.y-6,w:10,h:8},d,'c');
  }
  if(!plant||!best)return plant||best;
  if(plant.front!==best.front)return plant.front?plant:best;   // encostado numa cerca mas olhando para o arbusto: vai o arbusto (e vice-versa)
  return plant.d<best.d?plant:best;
}
function furnHit(st,w){
  const f=st.o,fb=fbOf(f),b=P.inside;
  P.cd=w.cd;P.swing=.18;
  if(P.weapon!==fb.tool){toast(fb.n+': precisa de '+(fb.tool==='axe'?'machado':'picareta'));beep(150,.06,'square',.04);return;}
  if(f.hp===undefined)f.hp=fb.hp;
  f.hp-=Math.max(.5,w.chopRate||.5);shake=2;
  const metal=fb.tool==='pickaxe';
  if(f.k==='plant')chopPlant();else if(metal)chopStone();else chopWood();
  f._hit=T;for(let i=0,n=3+Math.round((w.chopRate||.5)*3);i<n;i++)parts.push({x:st.x,y:st.y-4,vx:rnd(-30,30),vy:rnd(-40,-5),t:.35,c:metal?'#9a9a9a':'#9a6a3a'});
  makeNoise(P.x,P.y,50);
  if(f.hp>0){const bi0=blds.indexOf(b);if(bi0>=0)structDmgSend(mk(bi0,f),f.hp);return;}
  const bi=blds.indexOf(b);if(bi<0)return;
  const key=mk(bi,f);
  furnRemove(b,f);broken.add(key);
  if(MP.active)sendEvt('structBreak',{k:key});
  const got=[];
  for(const m of fb.mat){const n=rint(m[1],m[2]);if(n<=0)continue;
    for(let i=0;i<n;i++){if(!addItem(m[0])){const it={t:m[0],x:f.x+f.w/2+rnd(-5,5),y:f.y+f.h/2+rnd(-3,3)};items.push(it);if(MP.active)sendEvt('itemAdded',{t:it.t,x:it.x,y:it.y});}}
    got.push(n+' '+ITEMS[m[0]].n);}
  toast(fb.n+' destruído(a)'+(got.length?'! +'+got.join(', '):''));beep(240,.14,'triangle',.08,-60);
}
function furnRemove(b,f){const i=b.furn.indexOf(f);if(i>=0)b.furn.splice(i,1);b._fc=null;}   // _fc: desenho guardado do interior
function structHit(st,w){
  if(st.kind==='m'){furnHit(st,w);return;}
  if(st.kind==='l'){logHit(st,w);return;}
  if(st.kind==='x'){defHit(st,w);return;}
  const o=st.o,def=st.kind==='f'?null:st.kind==='c'?CITY_BUSH:BREAK[o.type],hp0=def?def.hp:fmax(o);
  if(o.hp===undefined)o.hp=hp0;
  o.hp-=Math.max(.5,w.chopRate||.5);
  P.cd=w.cd;P.swing=.18;shake=2;
  const metal=!!(def&&def.s),green=st.plant?(def.c?'#5a8a42':o.type==='drybush'?'#9a7a4a':o.type==='frozen_bush'?'#9cc0b8':'#4a8f3a'):null;
  if(st.plant)chopPlant(def.c);else if(metal)chopStone();else chopWood();
  o._hit=T;for(let i=0,n=3+Math.round((w.chopRate||.5)*3);i<n;i++)parts.push({x:st.x,y:st.y-4,vx:rnd(-30,30),vy:rnd(-40,-5),t:.35,c:green||(metal?'#9a9a9a':st.kind==='f'&&o.s?'#e8e4d8':'#9a6a3a')});
  makeNoise(P.x,P.y,50);
  const key=st.kind==='f'?fk(o):st.kind==='c'?ck(o):dk(o);
  if(o.hp>0){structDmgSend(key,o.hp);return;}
  let wood=0,nm='',fruit='';
  if(st.kind==='f'){wood=o.g?1:((P._fbk=(P._fbk||0)+1)%2===0?1:0);nm=NAMES[o.g|0];}   // cerca: 1 madeira a cada 2 desmontadas (custou meia madeira)
  else{wood=rint(def.wood[0],def.wood[1]);nm=def.n;if(st.kind==='d'&&def.p)fruit=fruitFell(o);}   // planta com fruto maduro: os frutos caem no chao
  removeKey(key);if(st.kind!=='f'||o.s)broken.add(key);
  if(st.kind==='f'&&(o.m|0)>0&&!o.s){const it=MAT_ITEM[o.m],n=Math.max(1,Math.floor(UP_COST[o.g|0]/2));for(let i=0;i<n;i++)if(!addItem(it))items.push({t:it,x:st.x+rnd(-5,5),y:st.y+rnd(-3,3)});}   // desmontar peca melhorada devolve metade do material
  if(MP.active)sendEvt('structBreak',{k:key});
  giveWood(wood,st.x,st.y);
  toast(nm+(def&&def.p?' destruído':' destruído(a)')+(wood?'! +'+wood+' Madeira':'')+fruit);
  if(st.plant)chopPlant(def.c,true);else beep(240,.14,'triangle',.08,-60);
}
/* tronco do jogador: 4 pancadas de machado-ish (hp 4), devolve as 4 madeiras do custo */
function logHit(st,w){
  const L=st.o;if(L.hp===undefined)L.hp=4;
  L.hp-=Math.max(.5,w.chopRate||.5);P.cd=w.cd;P.swing=.18;shake=2;chopWood();
  L._hit=T;for(let i=0,n=3+Math.round((w.chopRate||.5)*3);i<n;i++)parts.push({x:st.x,y:st.y-4,vx:rnd(-30,30),vy:rnd(-40,-5),t:.35,c:'#9a6a3a'});
  makeNoise(P.x,P.y,50);
  if(L.hp>0){structDmgSend('o:'+Math.round(L.x)+','+Math.round(L.y)+','+L.a,L.hp);return;}
  const x=L.x,y=L.y,a=L.a==='h'?0:1,n=(window.LOG_COST&&LOG_COST.wood)||4,gen=!!L.g;
  if(!logRemove(L))return;
  if(gen){const key='o:'+Math.round(x)+','+Math.round(y)+','+L.a;broken.add(key);if(MP.active)sendEvt('structBreak',{k:key});}   // tronco do mapa: a chave vai no save e no multiplayer (senao voltava pela semente)
  else if(MP.active)sendEvt('logDel',{x:Math.round(x),y:Math.round(y),a});
  giveWood(n,st.x,st.y);
  say('Tronco destruído! +'+n+' Madeira');beep(240,.14,'triangle',.08,-60);
}
/* tira o objeto da lista (cerca da cidade, cerca do jogador ou decoracao) */
function removeKey(key){
  if(key.charAt(0)==='m'){
    const m=/^m:(\d+),(-?\d+),(-?\d+),(.+)$/.exec(key);if(!m)return;
    const b=blds[+m[1]];if(!b||!b.furn)return;
    const f=b.furn.find(q=>Math.round(q.x)===+m[2]&&Math.round(q.y)===+m[3]&&q.k===m[4]);if(f)furnRemove(b,f);
    return;
  }
  if(key.charAt(0)==='o'){   // tronco que veio com o mapa
    const m=/^o:(-?\d+),(-?\d+),([hv])$/.exec(key);if(!m)return;
    const L=logList().find(l=>l.g&&Math.round(l.x)===+m[1]&&Math.round(l.y)===+m[2]&&l.a===m[3]);if(L)logRemove(L);
    return;
  }
  if(key.charAt(0)==='c'){   // arbusto de quintal da cidade
    const m=/^c:(-?\d+),(-?\d+)$/.exec(key);if(!m)return;
    const i=cityDecor.findIndex(d=>d.t==='bush'&&d.x===+m[1]&&d.y===+m[2]);if(i>=0)cityDecor.splice(i,1);
    return;
  }
  if(key.charAt(0)==='f'){
    const m=/^f:([hv])(-?\d+),(-?\d+)$/.exec(key);if(!m)return;
    const f=fenceAt(+m[2],+m[3],m[1]);if(f)dropPiece(f);
  }else{
    const m=/^d:(-?\d+),(-?\d+),(.+)$/.exec(key);if(!m)return;
    const i=decorations.findIndex(d=>d.x===+m[1]&&d.y===+m[2]&&d.type===m[3]);
    if(i>=0){decorations.splice(i,1);rebuildSolidGrid();}
  }
}
function structRemote(k){if(typeof k!=='string'||k.length>60)return;broken.add(k);remoteOp=true;try{removeKey(k);}finally{remoteOp=false;}}
function structPack(){return [...broken].slice(0,3000);}
function structLoad(a){   // depois de gerar o mundo e antes de carregar as cercas do jogador
  broken.clear();
  if(Array.isArray(a))for(const k of a)if(typeof k==='string'&&k.length<=60){broken.add(k);if(k.charAt(0)==='c'||k.charAt(0)==='d'||k.charAt(0)==='m'||k.charAt(0)==='o'||(k.charAt(0)==='f'&&fmap.get(k.slice(2))&&fmap.get(k.slice(2)).s))removeKey(k);}
}

/* ---- desenho ---- */
function fencesInView(vx0,vx1,vy0,vy1){return fences.filter(f=>{const x=f.x*CELL,y=f.y*CELL;return x+CELL>vx0&&x-CELL<vx1&&y+CELL>vy0-12&&y-CELL<vy1+12;});}
function fenceDepth(f){return f.d==='h'?f.y*CELL:f.y*CELL+CELL-1;}
const PAL_W=['#f2efe6','#cfc9b8','#a8a290'],PAL_B=['#9a6a3a','#7a5230','#5a3c20'];
const PAL_M=[PAL_B,['#a8a8a8','#868686','#5e5e5e'],['#8ea6bc','#6c8398','#46586a']];   // cerca por material   // branca (casas da cidade) e marrom (construida pelo jogador)
function drawFence0(f,q){
  if(f.g>=2){drawWall(f);return;}
  const x=f.x*CELL,y=f.y*CELL,PL=f.s?PAL_W:PAL_M[f.m|0]||PAL_B,WH1=PL[0],WH2=PL[1],WH3=PL[2];
  if(f.d==='h'){
    if(!f.g){
      for(let k=0;k<4;k++){const px=x+k*4+1;q(px,y-6,2,7,WH1);q(px,y-7,2,1,WH2);q(px+1,y-6,1,7,WH2);}
      q(x,y-5,CELL,1,WH3);q(x,y-2,CELL,1,WH3);
    }else if(f.o){   // portinha aberta: so os dois postes e a folha virada para o lado
      q(x+1,y-7,2,8,WH1);q(x+CELL-3,y-7,2,8,WH1);q(x+1,y-8,2,1,WH2);q(x+CELL-3,y-8,2,1,WH2);
      q(x+1,y-13,3,6,WH2);q(x+1,y-13,1,6,WH1);q(x+3,y-12,1,5,WH3);
    }else{   // portinha: moldura com tabuas e travessa em diagonal
      q(x+1,y-7,2,8,WH1);q(x+CELL-3,y-7,2,8,WH1);q(x+1,y-8,2,1,WH2);q(x+CELL-3,y-8,2,1,WH2);
      q(x+3,y-5,CELL-6,5,WH2);q(x+3,y-5,CELL-6,1,WH1);q(x+3,y-1,CELL-6,1,WH1);
      for(let k=0;k<CELL-7;k++)q(x+3+k,y-1-((k*3/(CELL-7))|0),1,1,WH3);
      q(x+CELL-6,y-3,1,1,'#7a5a2a');
    }
  }else{
    const top=y;
    if(!f.g){
      for(let k=0;k<4;k++){const py=top+k*4+3;q(x-1,py-6,3,7,WH1);q(x-1,py-7,3,1,WH2);q(x+1,py-6,1,7,WH2);}
      q(x,top-4,1,CELL,WH3);q(x,top-1,1,CELL,WH3);
    }else if(f.o){
      q(x-1,top-5,3,3,WH1);q(x-1,top+CELL-4,3,3,WH1);
      q(x-1,top-4,7,2,WH2);q(x-1,top-4,7,1,WH1);
    }else{
      q(x-1,top-5,3,3,WH1);q(x-1,top+CELL-4,3,3,WH1);
      q(x,top-2,1,CELL-3,WH3);q(x-1,top+2,3,8,WH2);q(x-1,top+2,1,8,WH1);q(x+1,top+8,1,2,'#7a5a2a');
    }
  }
}
/* Cerca baixa e portinha: sao 14 a 20 retangulos pequenos por peca e a cidade mostra dezenas por quadro. Cada formato (direcao, tipo, aberta,
   cor) e pintado uma vez numa figurinha e depois so carimbado: o resultado e exatamente o mesmo desenho. Paredes altas seguem pelo caminho antigo. */
const FENCE_SPR=new Map(),FENCE_OX=8,FENCE_OY=16;
function fenceSprite(f){
  const k=(f.d==='h'?0:1)+(f.g?2:0)+(f.o?4:0)+(f.s?8:0)+((f.m|0)<<4);
  let c=FENCE_SPR.get(k);
  if(c)return c;
  c=document.createElement('canvas');c.width=CELL+FENCE_OX*2;c.height=CELL+FENCE_OY+8;
  const g=c.getContext('2d');
  const qq=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x+FENCE_OX,y+FENCE_OY,w,h);};
  drawFence0({x:0,y:0,d:f.d,g:f.g,o:f.o,s:f.s,m:f.m|0},qq);
  FENCE_SPR.set(k,c);
  return c;
}
/* sombra no chao de cercas, portinhas e paredes (sol em arco: boxShadowPath, js/14). Uma por peca, todas no mesmo caminho e preenchidas
   de uma vez, para o escuro nao somar nas emendas. Ate agora a parede so tinha uma tira fixa de 1 px e a cerca baixa nao tinha sombra. */
function drawFenceShadows(fv){
  if(!fv.length)return;
  ctx.fillStyle=SUN.fs;ctx.beginPath();
  for(const f of fv){
    const x=f.x*CELL,y=f.y*CELL;
    if(f.g>=2){   // parede e porta: 14 px de altura
      if(f.d==='h'){
        const x0=x-(isWallAt(f.x-1,f.y,'h')?0:3),x1=x+CELL+(isWallAt(f.x+1,f.y,'h')?0:3);
        if(f.g===3&&f.o){boxShadowPath(x0,y-3,3,3,WH_);boxShadowPath(x1-3,y-3,3,3,WH_);}   // porta aberta: so os batentes
        else boxShadowPath(x0,y-3,x1-x0,3,WH_);
      }else boxShadowPath(x-3,y,6,CELL,WH_);
    }else if(f.d==='h'){   // cerca baixa (8 px) e portinha
      if(f.g&&f.o){boxShadowPath(x+1,y-1,2,2,8);boxShadowPath(x+CELL-3,y-1,2,2,8);}
      else boxShadowPath(x,y-1,CELL,2,f.g?8:7);
    }else boxShadowPath(x-1,y+2,3,CELL-2,f.g?8:7);
  }
  ctx.fill();
}
function drawFence(f){
  if(f.g>=2||!(CELL===16))drawFence0(f,R);
  else{const k=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;ctx.drawImage(fenceSprite(f),f.x*CELL-FENCE_OX,f.y*CELL-FENCE_OY);ctx.imageSmoothingEnabled=k;}
  fenceSnow(f);
  if(f.hp!==undefined)fenceDmgFx(f);
}

/* neve no topo das cercas, portinhas e paredes (cresce com a neve acumulada) */
function fenceSnow(f){
  if(snowAcc()<.06)return;
  const x=f.x*CELL,y=f.y*CELL;
  if(f.g>=2){
    if(f.d==='h')snowCap(x-2,y-WH_+1,CELL+4,3);
    else if(!(isWallAt(f.x,f.y-1,'v')||isWallAt(f.x-1,f.y,'h')||isWallAt(f.x,f.y,'h')))snowCap(x-3,y-WH_+1,6,3);
    return;
  }
  if(f.d==='h'){
    if(!f.g){for(let k=0;k<4;k++)snowCap(x+k*4+1,y-7,2,2);}
    else if(f.o){snowCap(x+1,y-8,2,2);snowCap(x+CELL-3,y-8,2,2);}
    else{snowCap(x+3,y-5,CELL-6,2);snowCap(x+1,y-8,2,2);snowCap(x+CELL-3,y-8,2,2);}
  }else{
    if(!f.g){for(let k=0;k<4;k++)snowCap(x-1,y+k*4+3-7,3,2);}
    else snowCap(x-1,y-5,3,2);
  }
}
/* parede e porta de madeira: peca alta (14 px). Horizontal: tabuas de frente com tampo claro; vertical: coluna com tampo so na ponta de cima. */
const WH_=14,WP0={top:'#c79a62',hi:'#b2814c',a:'#9a6a3a',b:'#8a5e38',seam:'#5e3e22',sh:'rgba(0,0,0,.32)',post:'#4a3018',door:'#7a5230',doorHi:'#946238'};
const WPM=[WP0,
  {top:'#b4b4ae',hi:'#cacac4',a:'#8e8e8a',b:'#7a7a76',seam:'#55554f',sh:'rgba(0,0,0,.32)',post:'#3e3e3a',door:'#6c6c68',doorHi:'#86867f'},   // pedra
  {top:'#9db4c8',hi:'#c0d4e4',a:'#70889c',b:'#5e7488',seam:'#3a4a5a',sh:'rgba(0,0,0,.32)',post:'#2c3a48',door:'#566c80',doorHi:'#7a92a8'}];   // metal

const isWallAt=(i,j,d)=>{const q=fmap.get(d+i+','+j);return !!q&&q.g>=2;};
function drawWall(f){
  const WP=WPM[f.m|0]||WP0,x=f.x*CELL,y=f.y*CELL,door=f.g===3;
  if(f.d==='h'){
    // continua reto: sem folga. Ponta solta, canto ou T: avanca 3 px (meia coluna) e cobre a coluna da parede que chega ali
    const x0=x-(isWallAt(f.x-1,f.y,'h')?0:3),x1=x+CELL+(isWallAt(f.x+1,f.y,'h')?0:3),w=x1-x0,ty=y-WH_;
    if(door&&f.o){   // aberta: dois batentes, verga e a folha virada para o lado
      R(x0,ty+1,3,WH_+2,WP.post);R(x1-3,ty+1,3,WH_+2,WP.post);R(x0,ty,w,3,WP.top);R(x0,ty+3,w,1,WP.hi);
      R(x+3,ty+5,3,WH_-4,WP.door);R(x+3,ty+5,1,WH_-4,WP.doorHi);R(x+3,y+1,3,1,WP.sh);
      return;
    }
    R(x0,ty+3,w,WH_-1,door?WP.door:WP.a);R(x0,ty,w,3,WP.top);R(x0,ty+3,w,1,WP.hi);
    if(door){R(x0,ty+3,3,WH_-1,WP.post);R(x1-3,ty+3,3,WH_-1,WP.post);R(x0+3,ty+3,w-6,1,WP.hi);for(let px=x0+6;px<x1-3;px+=4)R(px,ty+4,1,WH_-2,WP.seam);R(x1-7,ty+9,2,2,'#e0c050');}
    else{for(let px=x0+2;px<x1;px+=4){R(px,ty+4,1,WH_-2,WP.seam);if(px+1<x1)R(px+1,ty+4,1,WH_-2,WP.b);}}
    R(x0,y+1,w,1,WP.sh);
  }else{
    // a coluna so ganha topo (tampo) se for ponta solta. Se vem de cima ou sai de baixo de uma parede horizontal, comeca na linha do chao dela
    const joined=isWallAt(f.x,f.y-1,'v')||isWallAt(f.x-1,f.y,'h')||isWallAt(f.x,f.y,'h'),ty=y-WH_,x0=x-3,y0=joined?y:ty+3;
    if(door&&f.o){   // aberta: batentes no alto e embaixo e a folha aberta
      R(x0,y+CELL-3,6,3,WP.post);
      if(!joined){R(x0,ty,6,3,WP.top);R(x0+1,ty+3,4,WH_-4,WP.post);R(x0-2,ty+3,2,CELL-2,WP.door);R(x0-2,ty+3,1,CELL-2,WP.doorHi);}
      else{R(x0-2,y,2,CELL-4,WP.door);R(x0-2,y,1,CELL-4,WP.doorHi);}
      return;
    }
    R(x0,y0,6,y+CELL-y0,door?WP.door:WP.a);R(x0+3,y0,3,y+CELL-y0,door?WP.door:WP.b);
    if(!joined){R(x0,ty,6,3,WP.top);R(x0,ty+3,6,1,WP.hi);}
    if(door){R(x0,y+CELL-3,6,3,WP.post);R(x0+3,y+4,2,2,'#e0c050');if(!joined)R(x0,y-WH_+3,6,1,WP.hi);}
    else{for(let py=y-9;py<y+CELL;py+=4)if(py>=y0)R(x0,py,6,1,WP.seam);}
    R(x0,y+CELL,6,1,WP.sh);
  }
}
/* tiro, visao e golpe nao atravessam parede ou porta fechada (o resto do jogo chama isto de dentro de wallBlocks) */
function tallBuild(){
  tallSet=new Set();
  for(const f of fences){if(!isTall(f))continue;const cx=Math.floor(f.x*CELL/64),cy=Math.floor(f.y*CELL/64);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)tallSet.add((cx+i)*8192+(cy+j));}
}
function playerWallBlocks(x1,y1,x2,y2){
  if(!tallN)return false;
  if(!tallSet)tallBuild();
  const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy),n=Math.max(1,Math.ceil(len/3));
  for(let k=0;k<=n;k++){
    const px=x1+dx*k/n,py=y1+dy*k/n;
    if(!tallSet.has(Math.floor(px/64)*8192+Math.floor(py/64)))continue;
    const gy=Math.round(py/CELL),gx=Math.round(px/CELL);
    if(Math.abs(py-gy*CELL)<=3){const f=fmap.get('h'+Math.floor(px/CELL)+','+gy);if(f&&f.g>=2&&!(f.g===3&&f.o))return true;}
    if(Math.abs(px-gx*CELL)<=3){const f=fmap.get('v'+gx+','+Math.floor(py/CELL));if(f&&f.g>=2&&!(f.g===3&&f.o))return true;}
  }
  return false;
}
/* o quadrado (cx,cy) encosta numa parede ou porta (apoio do telhado) */
function cellWalled(cx,cy){
  const t=fmap.get('h'+cx+','+cy),b=fmap.get('h'+cx+','+(cy+1)),l=fmap.get('v'+cx+','+cy),r=fmap.get('v'+(cx+1)+','+cy);
  return !!((t&&t.g>=2)||(b&&b.g>=2)||(l&&l.g>=2)||(r&&r.g>=2));
}
/* lados do quadrado (cx,cy) que tem parede ou porta: t, b, l, r (a cabeceira da cama vira para um deles) */
function cellWallDirs(cx,cy){
  const o=[],w=(d,x,y)=>{const q=fmap.get(d+x+','+y);return !!q&&q.g>=2;};
  if(w('h',cx,cy))o.push('t');if(w('h',cx,cy+1))o.push('b');if(w('v',cx,cy))o.push('l');if(w('v',cx+1,cy))o.push('r');
  return o;
}
/* abrigo montado pelo jogador: 0 = ao relento, 1 = so com telhado em cima, 2 = fechado (todo quadrado ligado a este tem telhado e
   paredes ou portas fechadas em volta; no maximo 150 quadrados). Fechado isola como um predio; so telhado protege um pouco do clima. */
let shK='',shT=0,shV=0;
function shelterAt(x,y){
  if(window.towerSheltered&&towerSheltered(x,y))return 2;   // dentro da cabine do posto de vigia
  if(!window.roofAt)return 0;
  const cx=Math.floor(x/CELL),cy=Math.floor(y/CELL),k=cx+','+cy,now=performance.now();
  if(k===shK&&now-shT<400)return shV;
  shK=k;shT=now;shV=0;
  if(!roofAt(cx,cy))return shV;
  shV=1;
  if(!tallN)return shV;
  const blocked=(d,i,j)=>{const q=fmap.get(d+i+','+j);return !!q&&q.g>=2&&!(q.g===3&&q.o);};
  const seen=new Set([k]),st=[[cx,cy]];let sealed=true;
  while(st.length&&sealed){
    const c=st.pop(),i=c[0],j=c[1];
    for(const m of [['h',i,j,i,j-1],['h',i,j+1,i,j+1],['v',i,j,i-1,j],['v',i+1,j,i+1,j]]){
      if(blocked(m[0],m[1],m[2]))continue;
      const nx=m[3],ny=m[4],nk=nx+','+ny;
      if(seen.has(nk))continue;
      if(!roofAt(nx,ny)||seen.size>=150){sealed=false;break;}
      seen.add(nk);st.push([nx,ny]);
    }
  }
  if(sealed)shV=2;
  return shV;
}
/* ha construcao do jogador (parede, cerca, piso, telhado, cama, canteiro, estufa, bau) perto do ponto, ou ele esta dentro de um recinto fechado?
   Usado pelo renascimento de arvores e pedras: nada nasce em cima da base do jogador nem dentro da cabana. */
function builtNear(x,y,rad){
  const R=rad||26,c0=Math.floor((x-R)/CELL),c1=Math.floor((x+R)/CELL),r0=Math.floor((y-R)/CELL),r1=Math.floor((y+R)/CELL);
  for(let i=c0;i<=c1+1;i++)for(let j=r0;j<=r1+1;j++){
    if(fmap.has('h'+i+','+j)||fmap.has('v'+i+','+j))return true;
    if(i<=c1&&j<=r1&&((window.floorAt&&floorAt(i,j))||(window.roofAt&&roofAt(i,j))||(window.bedAt&&bedAt(i,j))))return true;
  }
  if(window.plotList)for(const p of plotList())if(Math.abs(p.cx*CELL+8-x)<R+8&&Math.abs(p.cy*CELL+8-y)<R+8)return true;
  if(window.ghList)for(const g of ghList())if(x>g.x-R&&x<g.x+48+R&&y>g.y-R&&y<g.y+48+R)return true;
  if(window.stashList)for(const s of stashList())if(Math.abs(s.x-x)<R+8&&Math.abs(s.y-y)<R+8)return true;
  if(window.wellList)for(const w of wellList())if(Math.abs(w.x-x)<R+10&&Math.abs(w.y-y)<R+10)return true;
  if(window.logList)for(const L of logList())if(Math.abs(L.x-x)<R+24&&Math.abs(L.y-y)<R+24)return true;
  if(tallN){   // recinto fechado por paredes (mesmo sem piso nem telhado)
    const blocked=(d,i,j)=>{const q=fmap.get(d+i+','+j);return !!q&&q.g>=2&&!(q.g===3&&q.o);};
    const cx=Math.floor(x/CELL),cy=Math.floor(y/CELL),k=cx+','+cy,seen=new Set([k]),st=[[cx,cy]];
    while(st.length){
      const c=st.pop(),i=c[0],j=c[1];
      for(const m of [['h',i,j,i,j-1],['h',i,j+1,i,j+1],['v',i,j,i-1,j],['v',i+1,j,i+1,j]]){
        if(blocked(m[0],m[1],m[2]))continue;
        const nk=m[3]+','+m[4];
        if(seen.has(nk))continue;
        if(seen.size>=150)return false;   // escapou: espaco aberto
        seen.add(nk);st.push([m[3],m[4]]);
      }
    }
    return true;   // a busca acabou sem sair: fechado
  }
  return false;
}
window.builtNear=builtNear;
window.shelterAt=shelterAt;
/* carro contra cerca, parede, portao e porta FECHADOS: nada atravessa (antes a cerca baixa das casas deixava o carro passar direto). Aberto deixa passar */
function wallsHitVehicle(cx,cy,c,s,L,W,R){
  if(!fences.length)return 0;
  let n=0;const i0=Math.floor((cx-R)/CELL)-1,i1=Math.floor((cx+R)/CELL)+1,j0=Math.floor((cy-R)/CELL)-1,j1=Math.floor((cy+R)/CELL)+1;
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)for(const d of ['h','v']){
    const f=fmap.get(d+i+','+j);if(!f||(isOpenable(f)&&f.o))continue;
    const r=solidRect(f);if(obbHitsRect(cx,cy,c,s,L,W,r.x,r.y,r.x+r.w,r.y+r.h))n++;
  }
  return n;
}
/* fantasma das ferramentas Cerca e Portao: verde = poe, azul = troca a cerca por portao, vermelho = nao pode */
function drawFenceGhost(){
  if(P&&P.tool==='log'){if(window.drawLogGhost)drawLogGhost();return;}
  if(P&&P.tool==='stash'){if(window.drawStashGhost)drawStashGhost();return;}
  if(P&&(P.tool==='trap'||P.tool==='dtower')){if(window.drawDefGhost)drawDefGhost();return;}
  if(P&&CELL_TOOLS[P.tool]){if(window.drawCellGhost)drawCellGhost();return;}
  if(!P||P.dead||P.inVehicle||P.inside||P.sleeping||!isFT(P.tool))return;
  const it=fenceIntent(),e=it.e,x=e.x*CELL,y=e.y*CELL,a=.6+.25*Math.sin(T*6);
  const c=it.bad?'230,90,80':(it.act==='REPLACE'||it.act==='UPGRADE')?'110,170,240':it.act==='REPAIR'?'240,210,90':'110,220,110';
  if(P.tool==='reinforce'){const f=fenceAt(e.x,e.y,e.d);if(!f&&it.act==='DEF'){const r=defRect(it.d);ctx.fillStyle='rgba('+c+','+a.toFixed(2)+')';ctx.fillRect(r.x,r.y,r.w,1);ctx.fillRect(r.x,r.y+r.h-1,r.w,1);ctx.fillRect(r.x,r.y,1,r.h);ctx.fillRect(r.x+r.w-1,r.y,1,r.h);return;}if(!f){ctx.fillStyle='rgba('+c+','+(a*.8).toFixed(2)+')';ctx.fillRect(x+CELL/2-1,y-1,2,2);return;}}
  ctx.fillStyle='rgba('+c+','+a.toFixed(2)+')';
  if(P.tool==='wall'||P.tool==='door'){   // volume da peca alta
    ctx.globalAlpha=.4;if(e.d==='h')ctx.fillRect(x-2,y-WH_,CELL+4,WH_+2);else ctx.fillRect(x-3,y-WH_,6,CELL+WH_);
    ctx.globalAlpha=1;if(e.d==='h'){ctx.fillRect(x-2,y-WH_,CELL+4,1);ctx.fillRect(x-2,y+1,CELL+4,1);}else{ctx.fillRect(x-3,y-WH_,6,1);ctx.fillRect(x-3,y+CELL,6,1);}
    return;
  }
  if(e.d==='h'){ctx.fillRect(x,y-1,CELL,3);ctx.fillRect(x,y-7,1,7);ctx.fillRect(x+CELL-1,y-7,1,7);}
  else{ctx.fillRect(x-1,y,3,CELL);ctx.fillRect(x-1,y-6,3,1);ctx.fillRect(x-1,y+CELL-1,3,1);}
}

/* ---- salvar, carregar e sincronizar ---- */
const pack=f=>[f.x,f.y,f.d==='h'?0:1,f.g|0,f.o?1:0,f.m|0];
const gm=v=>(v===1||v===2)?v:0;
function fencePack(){return fences.filter(f=>!f.s).map(pack);}
/* cercas da cidade (casas): fixas, brancas, nao entram no save (nascem de novo com o mundo) e ninguem mexe nelas */
function fenceCityClear(){fences=fences.filter(f=>!f.s);reindex();broken.clear();}   // (so as da cidade: sao sempre cercas baixas g 0 ou portoes g 1)
function fenceCityAdd(list){
  for(const r of list){if(fenceAt(r[0],r[1],r[2]===1?'v':'h'))continue;fences.push({x:r[0],y:r[1],d:r[2]===1?'v':'h',g:r[3]?1:0,s:1});}
  reindex();
}
function fenceLoad(a){
  fences=fences.filter(f=>f.s);
  if(Array.isArray(a))for(const r of a){
    if(!Array.isArray(r)||!Number.isFinite(r[0])||!Number.isFinite(r[1])||fences.length>=FENCE_MAX+2000||fenceAt(Math.round(r[0]),Math.round(r[1]),r[2]===1?'v':'h'))continue;
    {const g=gv(r[3]);fences.push({x:Math.round(r[0]),y:Math.round(r[1]),d:r[2]===1?'v':'h',g:g,o:(g===1||g===3)&&r[4]?1:0,m:gm(r[5])});}
  }
  reindex();
}
function fenceRemote(d){remoteOp=true;try{fenceRemote_(d);}finally{remoteOp=false;}}
function fenceRemote_(d){
  if(!d||!Number.isFinite(d.x)||!Number.isFinite(d.y)||(d.d!=='h'&&d.d!=='v'))return;
  const f=fenceAt(d.x,d.y,d.d);
  if(f&&f.s){if(isOpenable(f)&&d.o!==undefined)f.o=d.o?1:0;return;}
  if(d.g===-1){if(f)dropPiece(f);return;}
  if(f){tallSet=null;if(isTall(f))tallN--;f.g=gv(d.g);if(isTall(f))tallN++;f.o=isOpenable(f)&&d.o?1:0;if(gm(d.m)!==(f.m|0))f.hp=undefined;f.m=gm(d.m);return;}
  if(fences.length>=FENCE_MAX+2000)return;
  const g=gv(d.g),n={x:Math.round(d.x),y:Math.round(d.y),d:d.d,g:g,o:(g===1||g===3)&&d.o?1:0,m:gm(d.m)};addPiece(n);
}
function fenceApplySnapshot(a,mode){   // mode 2: tambem tira as pecas que o anfitriao nao tem (antes so somava e a diferenca ficava para sempre)
  if(!Array.isArray(a))return;
  const have=new Set();
  for(const r of a)if(Array.isArray(r)){const d=r[2]===1?'v':'h';have.add(fkey(r[0],r[1],d));fenceRemote({x:r[0],y:r[1],d:d,g:gv(r[3]),o:r[4]?1:0,m:gm(r[5])});}
  if(mode===2){remoteOp=true;try{for(const f of fences.slice())if(!f.s&&!have.has(fkey(f.x,f.y,f.d)))dropPiece(f);}finally{remoteOp=false;}}
}

window.drawFenceShadows=drawFenceShadows;window.drawFence0=drawFence0;window.fenceSnow=fenceSnow;window.cellWalled=cellWalled;window.cellWallDirs=cellWallDirs;window.playerWallBlocks=playerWallBlocks;window.wallsHitVehicle=wallsHitVehicle;window.structTarget=structTarget;window.structHit=structHit;window.structRemote=structRemote;window.structPack=structPack;window.structLoad=structLoad;window.fenceCityClear=fenceCityClear;window.fenceCityAdd=fenceCityAdd;window.fenceGateCands=fenceGateCands;window.fenceToggle=fenceToggle;window.fenceHit=fenceHit;window.fenceBuild=fenceBuild;window.fenceIntent=fenceIntent;window.fencesInView=fencesInView;window.fenceDepth=fenceDepth;window.drawFence=drawFence;window.drawFenceGhost=drawFenceGhost;
window.fencePack=fencePack;window.fenceLoad=fenceLoad;window.fenceRemote=fenceRemote;window.fenceApplySnapshot=fenceApplySnapshot;window.fenceList=()=>fences;
window.fenceZombieHit=fenceZombieHit;   // lua de sangue (js/65)
window.HP_F=HP_F;window.fmax=fmax;window.BREAK=BREAK;window.CITY_BUSH=CITY_BUSH;window.fbOf=fbOf;window.WH_=WH_;window.fenceAt=fenceAt;   // usados pelo dano visual (arquivo 33)
})();
