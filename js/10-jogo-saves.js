/* ============ JOGO ============ */
function newGame(){
  try{
    worldSeed=1+Math.floor(Math.random()*2147483000);
    cityLayoutSet(CITY_LAYOUT);   // mundo novo: desenho mais novo da cidade (js/08)
    genWorld(worldSeed);
    if(!plane){throw new Error('plane não gerado');}
    P={x:plane.x+70,y:plane.y,r:5,hp:100,food:85,water:85,stam:100,temp:0,
      face:Math.PI/2,moving:false,sprint:false,exhausted:false,cd:0,swing:0,flash:0,bleed:false,dead:false,
      weapon:'fists',melee:null,meleeWeapons:[],firearms:{},ammo:0,arrows:0,
      inv:[{t:'bandage',n:1},{t:'water',n:1}],
      walk:0,inside:null,inVehicle:null};
    pushOut(P,P.r);
    populate();
    statBump('games');
    pings=[];pingCD=0;T=0;kills=0;shake=0;flash=0;spawnTimer=3;dark=0;day=1;update._lastDay=1;atkHeld=false;sprintHeld=false;
    touchGas=0;touchSteer=0;stepT=0;
    MP.active=false;remotePlayers={};
    missionsInit();
    restoreWalkHUD(); // E1: always reset vehicle HUD when starting a match
    applyHudClasses();
    buildInv();updateHud(true);
    state='play';
    curSlot=pendingSlot>0?pendingSlot:autoSlot(); pendingSlot=curSlot;
    clearSave(curSlot); // um jogo novo substitui o que estava neste slot
    saveGame(); refreshContinue(); // já cria o save do slot
    startAmbient();startRain();
  }catch(err){
    console.error('[newGame]',err);
    state='menu';
    showScreen('menu');
    $('hud').classList.add('hide');
    alert('Erro ao gerar o mundo: '+err.message);
  }
}
/* ============ CONTINUAR (jogo solo e mundo salvo do host no multiplayer) ============
   O mundo nasce de uma semente (a mesma técnica do multiplayer), então o save guarda a semente e só o que mudou:
   jogador, tempo, árvores/pedras que restaram, itens no chão, veículos, animais, zumbis, fogueiras e manchas. */
const SAVE_KEY='minisurv_save', SAVE_PREFIX='minisurv_save_', SAVE_SLOTS=4, SAVE_VER=5, SAVE_EVERY=20;
let curSlot=0, pendingSlot=0; // curSlot = slot em uso na partida; pendingSlot = slot escolhido na tela de novo jogo
function slotKey(n){return SAVE_PREFIX+n;}
/* Save antigo (slot único) vira o 1º slot livre, uma única vez */
function migrateSaves(){
  try{
    const raw=localStorage.getItem(SAVE_KEY); if(!raw) return;
    for(let n=1;n<=SAVE_SLOTS;n++){ if(!localStorage.getItem(slotKey(n))){ localStorage.setItem(slotKey(n),raw); break; } }
    localStorage.removeItem(SAVE_KEY);
  }catch(e){}
}
/* slot livre mais antigo (ou o primeiro vazio) quando ninguém escolheu um */
function autoSlot(){
  let old=1,oldAt=Infinity;
  for(let n=1;n<=SAVE_SLOTS;n++){ const d=readSave0(n); if(!d) return n; if((d.at||0)<oldAt){oldAt=d.at||0;old=n;} }
  return old;
}
let worldSeed=0, saveT=0;
const MAP_NAMES={forest:'FLORESTA',desert:'DESERTO',snow:'NEVE',city:'CIDADE'};
const _q=(v,d)=>{const m=d===1?10:100;return Math.round(v*m)/m;};
function packObj(o){
  const r={};
  for(const k in o){
    if(k[0]==='_') continue;
    const v=o[k], t=typeof v;
    if(t==='number') r[k]=_q(v,2); else if(t==='string'||t==='boolean') r[k]=v;
  }
  return r;
}
function canSave(){
  return !!(P && worldSeed && curSlot>0 && (!MP.active||(MP.isHost&&MP.gameStarted)) && !P.dead && (state==='play'||state==='pause'||state==='craft'||state==='reward'));
}
function saveGame(){
  if(!canSave()) return false;
  try{
    const ps=JSON.parse(JSON.stringify(P,(k,v)=>(k==='inside'||k==='inVehicle'||k==='fish'||k==='sleeping'||k==='sitting'||k[0]==='_')?undefined:v));
    const data={
      v:SAVE_VER, ws:WW, il:window.INT_LAYOUT, cl:selectedMap==='city'?cityLayoutGet():undefined, at:Date.now(), map:selectedMap, seed:worldSeed, sk:SKIN_SEL,
      T:_q(T,2), ds:DAY_SECONDS, day, kills, weather, weatherTimer:_q(weatherTimer,1), wk:_q(weatherK,2), wf:_q(wxF,2), spawnTimer:_q(spawnTimer,1),
      P:ps, inVeh:P.inVehicle?vehicles.indexOf(P.inVehicle):-1,
      trees:trees.map(t=>[t.x,t.y,_q(t.hp,2)]),
      rocks:rocks.map(r=>[r.x,r.y,_q(r.hp,2)]),
      tn:grownPack(trees), rn:grownPack(rocks),
      items:items.map(i=>{const e=packObj(i);const t=e.t,x=e.x,y=e.y;delete e.t;delete e.x;delete e.y;const a=[t,_q(x,1),_q(y,1)];if(Object.keys(e).length)a.push(e);return a;}),
      zombies:zombies.filter(z=>!z.dead).map(z=>[_q(z.x,1),_q(z.y,1),z.kind,_q(z.hp,1),_q(z.max,1),_q(z.spd,2),z.dmg,z.si,window.goreSavePack?goreSavePack(z):0]),
      vehicles:vehicles.map(packObj), animals:animals.map(packObj), fo:faunaOrig, frt:Math.round(faunaRespT), fires:campfires.map(packObj), tents:tents.map(t=>({x:Math.round(t.x),y:Math.round(t.y)})),
      decals:decals.map(d=>[_q(d.x,1),_q(d.y,1),_q(d.l,1)]),
      chests:chestList.map(c=>c.open?1:0), rl:lootStatePack(), twl:window.towerLootPack?towerLootPack():0,
      ice:icePack(),
      plots:plotsPack(),fr:fruitPack(),gh:ghPack(),fn:fencePack(),br:structPack(),pf:cellPack(),
      doors:doorsPack(),bx:stashPack(),wl:wellPack(),lg:logPack(),df:defPack()
    };
    localStorage.setItem(slotKey(curSlot),JSON.stringify(data));
    return true;
  }catch(e){ console.warn('[save]',e); return false; }
}
/* o save só vale se o mundo tem o mesmo tamanho de quando foi salvo (a geração depende dele) */
function saveWorldOk(d){
  if(!d||!d.map)return false;
  const base=Math.round(3400*(WORLD_S[d.map]||1)/50)*50;
  /* a cidade tem a margem da direita aparada depois de gerada (ver genOrla), entao o WW salvo pode ser menor que o tamanho-base; a geracao continua sendo a mesma */
  return d.ws===base||(d.map==='city'&&d.ws<=base&&d.ws>=base-700);
}
/* save feito com outro tamanho de dia (antes 480 s): reescala tudo que conta em segundos de jogo, para a hora do dia, as plantas, as frutas e o loot ficarem no mesmo ponto */
function saveDayScale(d){
  const ds=Number.isFinite(d.ds)&&d.ds>0?d.ds:480,k=DAY_SECONDS/ds;
  if(k===1)return;
  d.T*=k;d.ds=DAY_SECONDS;
  const sc=(a,i)=>{if(Array.isArray(a)&&Number.isFinite(a[i])&&a[i]>=0)a[i]=Math.round(a[i]*k);};
  if(Array.isArray(d.plots))for(const r of d.plots){sc(r,3);sc(r,4);}
  if(Array.isArray(d.fr))for(const r of d.fr)sc(r,2);
  if(Array.isArray(d.rl))for(const r of d.rl)sc(r,2);
}
function readSave(n){
  let d=null;
  try{
    const raw=localStorage.getItem(slotKey(n)); if(!raw) return null;
    d=JSON.parse(raw);
    const ok=d && d.v===SAVE_VER && saveWorldOk(d) && MAP_NAMES[d.map] && Number.isFinite(d.seed) && d.seed>0 && Number.isFinite(d.T) && d.P && Number.isFinite(d.P.hp) && d.P.hp>0
      && Array.isArray(d.trees)&&Array.isArray(d.rocks)&&Array.isArray(d.items)&&Array.isArray(d.zombies)&&Array.isArray(d.vehicles)&&Array.isArray(d.animals)&&Array.isArray(d.fires);
    if(!ok){ toast('Save do slot '+n+' incompatível com esta versão'); return null; }   // não apaga: o jogador pode recuperar com a versão certa
    saveDayScale(d);
    return d;
  }catch(e){ clearSave(n); return null; }
}
function slotRaw(n){try{return !!localStorage.getItem(slotKey(n));}catch(e){return false;}}   // ha algo guardado no slot (mesmo que seja de outra versao)
function clearSave(n){ n=n||curSlot; if(n>0){try{localStorage.removeItem(slotKey(n));}catch(e){}} refreshContinue(); }
function refreshContinue(){
  let last=null,lastN=0,cnt=0;
  for(let n=1;n<=SAVE_SLOTS;n++){ const d=readSave0(n); if(d){cnt++; if(!last||(d.at||0)>(last.at||0)){last=d;lastN=n;}} }
  const m=$('menu'); if(m) m.classList.toggle('hasSave',cnt>0);
  const sub=$('contSub'); if(sub&&last) sub.textContent=(cnt>1?cnt+' SAVES · ':'')+'SLOT '+lastN+' · DIA '+last.day;
}
// leitura leve para o menu (não apaga nada se estiver inválido)
function readSave0(n){
  try{
    const raw=localStorage.getItem(slotKey(n)); if(!raw) return null;
    const d=JSON.parse(raw);
    return (d&&d.v===SAVE_VER&&saveWorldOk(d)&&MAP_NAMES[d.map]&&Number.isFinite(d.seed)&&d.P&&d.P.hp>0)?d:null;
  }catch(e){ return null; }
}
/* gelo quebrado, portas abertas/quebradas e comida ja pega dos moveis: o convidado do multiplayer recebe isso junto com a semente */
function icePack(){const o=[];lakes.forEach((l,i)=>{if(l.holes)for(const h of l.holes)o.push([i,h.x,h.y]);});return o;}
function iceLoad(a){if(Array.isArray(a))for(const q of a.slice(0,400)){const l=Array.isArray(q)&&lakes[q[0]];if(l&&l.frozen&&Number.isFinite(q[1])&&Number.isFinite(q[2])){if(!l.holes)l.holes=[];l.holes.push({x:q[1],y:q[2],r:16});}}}
function doorsPack(){const o=[];blds.forEach((b,bi)=>{if(b.doors)b.doors.forEach((d,di)=>{if(d.open)o.push([bi,di,d.open]);});});return o;}
function doorsLoad(a){if(Array.isArray(a))for(const q of a.slice(0,4000)){const bb=Array.isArray(q)&&blds[q[0]],dd=bb&&bb.doors&&bb.doors[q[1]];if(dd&&(q[2]===1||q[2]===2)){dd.open=q[2];if(q[2]===2)dd.hp=0;}}}
/* convidado: portas e gelo iguais aos do anfitriao (vem no snapshot completo) */
function doorsSync(a){
  if(!Array.isArray(a))return;
  const want=new Map();for(const q of a)if(Array.isArray(q)&&(q[2]===1||q[2]===2))want.set(q[0]+','+q[1],q[2]);
  blds.forEach((b,bi)=>{if(b.doors)b.doors.forEach((d,di)=>{const w=want.get(bi+','+di)||0,cur=d.open||0;if(cur!==w&&cur!==2)setDoor(d,w,true);});});
}
function iceSync(a){
  if(!Array.isArray(a))return;
  for(const q of a.slice(0,400)){
    const l=Array.isArray(q)&&lakes[q[0]];
    if(l&&l.frozen&&Number.isFinite(q[1])&&Number.isFinite(q[2])&&!(l.holes||[]).some(h=>Math.abs(h.x-q[1])<4&&Math.abs(h.y-q[2])<4))addIceHole(l,q[1],q[2],true);
  }
}
function worldExtraPack(){return {rl:lootStatePack(),dr:doorsPack(),ice:icePack()};}
function worldExtraApply(o){if(!o||typeof o!=='object')return;if(Array.isArray(o.rl))lootStateLoad(o.rl.slice(0,3000));doorsLoad(o.dr);iceLoad(o.ice);}
/* devolve ao mundo recem-gerado (genWorld) tudo o que o save guardou, menos jogador e zumbis. Serve ao CONTINUAR e ao multiplayer */
function restoreWorldState(d){
  // Tempo e clima (antes dos zumbis: a dificuldade deles depende do dia)
  T=d.T; day=Math.max(1,d.day|0); kills=d.kills|0; update._lastDay=day;
  try{missionsInit();}catch(e){}
  if(typeof d.weather==='string') weather=d.weather;
  if(Number.isFinite(d.weatherTimer)) weatherTimer=d.weatherTimer;
  weatherK=Number.isFinite(d.wk)?clamp(d.wk,.4,1.6):1;
  wxF=Number.isFinite(d.wf)?clamp(d.wf,0,1):1;   // save antigo: o clima ja vale cheio
  spawnTimer=Number.isFinite(d.spawnTimer)?d.spawnTimer:3;
  // Árvores e pedras: o mundo base volta da semente; o save diz quais restaram e com quanta vida
  const keep=(base,saved)=>{
    const m=new Map(base.map(o=>[o.x+','+o.y,o])), out=[];
    for(const a of saved){ const o=m.get(a[0]+','+a[1]); if(o){ if(Number.isFinite(a[2])) o.hp=a[2]; out.push(o); } }
    return out;
  };
  trees=keep(trees,d.trees); rocks=keep(rocks,d.rocks);
  grownApply(trees,d.tn); grownApply(rocks,d.rn);
  items=d.items.map(a=>(Array.isArray(a)&&a[0]==='sword')?['katana'].concat(a.slice(1)):a).filter(a=>Array.isArray(a)&&typeof a[0]==='string'&&ITEMS[a[0]]&&Number.isFinite(a[1])&&Number.isFinite(a[2])).map(a=>Object.assign({t:a[0],x:a[1],y:a[2]},a[3]||{}));
  vehicles=d.vehicles.filter(v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)).map(v=>{v.driverId=null;v.spd=0;const sp=VEH[vehKind(v)];if(sp){v.w=sp.w;v.h=sp.h;}if(sp&&v.maxHp!==sp.hp){const f=Number.isFinite(v.hp)&&v.maxHp>0?v.hp/v.maxHp:1;v.maxHp=sp.hp;v.hp=Math.max(1,Math.round(sp.hp*f));}return v;});   // migra a vida para a nova tabela de veiculos
  animals=d.animals.filter(a=>a&&Number.isFinite(a.x)&&Number.isFinite(a.y));
  faunaOrig=(d.fo&&typeof d.fo==='object')?d.fo:{}; if(!Object.keys(faunaOrig).length) faunaCountOrig(); faunaRespT=Number.isFinite(d.frt)?d.frt:0;   // contador da reposicao sobrevive ao carregamento   // save antigo sem fo: teto a partir dos sobreviventes
  campfires=d.fires.filter(c=>c&&Number.isFinite(c.x)&&Number.isFinite(c.y));
  tents=Array.isArray(d.tents)?d.tents.filter(t=>t&&Number.isFinite(t.x)&&Number.isFinite(t.y)).map(t=>({x:t.x,y:t.y})):[];
  if(Array.isArray(d.chests))d.chests.forEach((v,i)=>{if(chestList[i]&&v)chestList[i].open=true;});
  lootStateLoad(d.rl);
  if(window.towerLootLoad)towerLootLoad(d.twl);
  iceLoad(d.ice);
  const oldRooms=window.INT_LAYOUT&&(d.il|0)<INT_LAYOUT;   // save com a arrumacao antiga dos interiores (js/38)
  plotsLoad(d.plots);fruitLoad(d.fr);ghLoad(d.gh);structLoad(oldRooms?intOldKeys(d.br):d.br);fenceLoad(d.fn);cellLoad(d.pf);
  if(oldRooms)intOldItems();
  doorsLoad(d.doors);
  if(window.shopsFixItems)shopsFixItems();
  stashLoad(d.bx);wellLoad(d.wl);logLoad(d.lg);defLoad(d.df);
  if(P){P.hold=null;}EAT=null;eatLock=false;
  decals=(d.decals||[]).map(a=>({x:a[0],y:a[1],l:Number.isFinite(a[2])?a[2]:20})).filter(a=>a.l>0);
  rebuildSolidGrid();
}
function restorePlayerState(d){
  // Jogador
  P=Object.assign({x:plane.x+70,y:plane.y,r:5,hp:100,food:85,water:85,stam:100,temp:0,face:Math.PI/2,moving:false,sprint:false,exhausted:false,cd:0,swing:0,flash:0,bleed:false,dead:false,
    weapon:'fists',melee:null,meleeWeapons:[],firearms:{},ammo:0,arrows:0,inv:[],walk:0},d.P,{inside:null,inVehicle:null,dead:false});
  P.hold=null;
  normalizeLoadout();
  try{msRender();}catch(e){}   // a linha da missao principal (js/48) depende do jogador carregado
  if(d.inVeh>=0&&vehicles[d.inVeh]){ const v=vehicles[d.inVeh]; P.x=v.x; P.y=v.y+28; } // volta ao lado do carro em que estava
  else if(window.intUnstick)intUnstick(P);
  pushOut(P,P.r);
}
/* arruma o que o jogador carrega (inventario, armas, ferramentas) depois de carregado de um save: migra nomes antigos e descarta o que nao existe mais */
function normalizeLoadout(){
  {if(!Array.isArray(P.tools))P.tools=[];for(const k of BUILD_TOOLS){if((P.meleeWeapons||[]).includes(k)){P.meleeWeapons=P.meleeWeapons.filter(q=>q!==k);if(!P.tools.includes(k))P.tools.push(k);}if(P.melee===k)P.melee=P.meleeWeapons[0]||null;if(P.weapon===k)P.weapon='fists';}if(!toolList().includes(P.tool))P.tool=null;}
  {const sw=k=>k==='sword'?'katana':k;if(Array.isArray(P.meleeWeapons))P.meleeWeapons=P.meleeWeapons.map(sw).filter((k,i,a)=>a.indexOf(k)===i);P.melee=sw(P.melee);P.weapon=sw(P.weapon);}
  if(!Array.isArray(P.inv)) P.inv=[];
  P.inv=P.inv.map(sl=>sl&&sl.t==='sword'?Object.assign({},sl,{t:'katana'}):sl).filter(sl=>sl&&ITEMS[sl.t]&&sl.n>0);
}
/* ===== Convidado do multiplayer: o mundo e do host, mas o que o convidado conquistou fica guardado NO APARELHO DELE, por mundo (mapa + semente).
   Ao entrar de novo no mesmo mundo, volta com mochila, armas, vida, fome e sede; a posicao e sempre perto do host ===== */
const GUEST_SKIP={x:1,y:1,r:1,face:1,moving:1,sprint:1,exhausted:1,cd:1,swing:1,flash:1,dead:1,inside:1,inVehicle:1,hold:1,walk:1,sleeping:1,fish:1,sitting:1};
function guestKey(){return 'minisurv_guest_'+selectedMap+'_'+worldSeed;}
function guestSave(){
  if(!(P&&worldSeed&&MP.active&&!MP.isHost&&MP.gameStarted&&!P.dead&&(state==='play'||state==='pause'||state==='craft'||state==='reward')))return false;
  try{
    const ps=JSON.parse(JSON.stringify(P,(k,v)=>(GUEST_SKIP[k]||k[0]==='_')?undefined:v));
    localStorage.setItem(guestKey(),JSON.stringify({v:SAVE_VER,at:Date.now(),P:ps}));
    return true;
  }catch(e){console.warn('[guest save]',e);return false;}
}
function guestForget(){try{localStorage.removeItem(guestKey());}catch(e){}}
/* aplica o que o convidado tinha neste mundo no P recem-criado; devolve true se havia algo */
function guestRestore(){
  try{
    const raw=localStorage.getItem(guestKey());if(!raw)return false;
    const d=JSON.parse(raw);
    if(!d||d.v!==SAVE_VER||!d.P||typeof d.P!=='object'||!(d.P.hp>0))return false;
    for(const k in d.P){if(GUEST_SKIP[k]||k[0]==='_')continue;P[k]=d.P[k];}
    for(const k of ['hp','food','water','stam']){if(!Number.isFinite(P[k]))P[k]=k==='hp'?100:85;P[k]=Math.max(k==='hp'?1:0,Math.min(100,P[k]));}
    if(!Number.isFinite(P.temp))P.temp=0;
    if(!Array.isArray(P.inv))P.inv=[];
    normalizeLoadout();
    return true;
  }catch(e){return false;}
}
function restoreZombies(d){
  // Zumbis
  zombies=[];
  for(const a of d.zombies){
    if(!Array.isArray(a)||!Number.isFinite(a[0])||!Number.isFinite(a[1])) continue;
    const z=spawnZ(a[0],a[1],a[2]);
    if(Number.isFinite(a[3])) z.hp=a[3];
    if(Number.isFinite(a[4])) z.max=a[4];
    if(Number.isFinite(a[5])) z.spd=a[5];
    if(Number.isFinite(a[6])) z.dmg=a[6];
    if(Number.isFinite(a[7])){ z.si=a[7]|0; const lk=zombieLook(z.kind,z.si); z.skin=lk.skin; z.shirt=lk.shirt; }
    if(window.goreSaveLoad) goreSaveLoad(z,a[8]);   // braço e pernas arrancados (save antigo não tem)
  }
}
function continueGame(n){
  const d=readSave(n);
  if(!d){ toast('Nenhum jogo salvo'); return; }
  aud();
  closeChat(); setChatButtonVisible(false);
  const cm=$('chat-msgs'); if(cm) cm.innerHTML=''; resetChatHistory();
  if(CFG.fullscreen&&!KBM){ userWantsFS=true; requestFullscreenLandscape(true); } else userWantsFS=false;   // computador: so entra em tela cheia se a pessoa pedir
  showScreen(null);
  $('hud').classList.remove('hide');
  restoreWalkHUD();
  try{
    selectedMap=d.map; worldSeed=d.seed; curSlot=n; pendingSlot=n;
    cityLayoutSet(d.map==='city'?cityLayoutOfSave(d.cl):CITY_LAYOUT);   // save feito com um desenho antigo da cidade continua com ele (js/08)
    genWorld(d.seed);
    if(!plane) throw new Error('plane não gerado');
    restoreWorldState(d);
    restorePlayerState(d);
    restoreZombies(d);
    shake=0;flash=0;dark=0;atkHeld=false;sprintHeld=false;touchGas=0;touchSteer=0;stepT=0;
    MP.active=false;remotePlayers={};
    applyHudClasses();
    buildInv();updateHud(true);
    state='play';
    saveT=0;
    startAmbient();startRain();
  }catch(err){
    console.error('[continueGame]',err);
    state='menu';
    showScreen('menu');
    $('hud').classList.add('hide');
    clearSave(n);curSlot=0;
    toast('Não foi possível retomar o jogo salvo');
  }
}
function buildInv(){
  const el=$('inv');el.innerHTML='';
  for(let i=0;i<MAX_SLOTS;i++){
    const b=document.createElement('button');
    b.className='slot';b.dataset.idx=i;b.dataset.key=String(i+1);   // numero da tecla (aparece so no computador)
    const slot=P.inv[i];
    if(slot&&P.hold&&slot.t===P.hold)b.classList.add('held');
    if(slot){
      b.innerHTML=pxFit(ITEMS[slot.t].e,28,22);
      if(slot.n>1){
        const cnt=document.createElement('span');
        cnt.className='count';
        cnt.textContent=slot.n;
        b.appendChild(cnt);
      }
    }
    let pressT=null,longPressed=false;
    const startPress=e=>{
      e.preventDefault();aud();
      longPressed=false;
      pressT=setTimeout(()=>{longPressed=true;if(slot)discardItem(i);},600);
    };
    const endPress=e=>{
      if(pressT){clearTimeout(pressT);pressT=null;}
      if(!longPressed)useItem(i);
    };
    b.addEventListener('pointerdown',startPress);
    b.addEventListener('pointerup',endPress);
    b.addEventListener('pointercancel',()=>{if(pressT)clearTimeout(pressT);pressT=null;});
    b.addEventListener('pointerleave',()=>{if(pressT)clearTimeout(pressT);pressT=null;});
    b.addEventListener('contextmenu',ev=>{ev.preventDefault();if(slot)discardItem(i);});
    el.appendChild(b);
  }
  try{updatePackBadge();if(invIsOpen())refreshInvScr();}catch(e){}
}
function discardItem(i){
  const slot=P.inv[i];
  if(!slot){say('Slot vazio');return;}
  const it=slot.t;
  const a=rnd(0,6.283),d=rnd(14,20);
  let dx=P.x+Math.cos(a)*d,dy=P.y+Math.sin(a)*d;
  if(solidPoint(dx,dy,4)){dx=P.x;dy=P.y;}
  items.push({t:it,x:dx,y:dy});
  if(MP.active) sendEvt('itemAdded', {t:it, x:dx, y:dy});
  slot.n--;
  if(slot.n<=0)P.inv.splice(i,1);
  buildInv();
  say('Descartou: '+ITEMS[it].n);
  beep(280,.1,'triangle',.06,-80);
  for(let k=0;k<4;k++)parts.push({x:dx,y:dy,vx:rnd(-20,20),vy:rnd(-30,0),t:.4,c:'#a0a0a0'});
}
/* frutas e verduras da natureza e da horta: [fome, sede, vida, aviso]. Comer devolve 1 semente da mesma planta (SEED_OF) */
const FRUIT_FOOD={apple:[14,5,1,'Maçã crocante!'],berry:[9,7,0,'Frutinhas doces'],date:[18,0,2,'Tâmaras: energia rápida'],pricklypear:[9,16,0,'Fruta de cacto: refrescante'],tomato:[10,9,0,'Tomate fresco'],carrot:[12,2,0,'Cenoura crocante']};
const EATABLE=it=>it==='food'||isFishItem(it)||it==='cookedfish'||it==='meat'||it==='cookedmeat'||it==='corn'||it==='cookedcorn'||it==='potato'||it==='bakedpotato'||it==='melon'||!!FRUIT_FOOD[it];
let EAT=null,eatLock=false;
/* comer uma colheita devolve 1 semente da mesma planta (o jogador nao fabrica sementes no crafting) */
const HOLDABLE=it=>EATABLE(it)||(typeof isSeedItem==='function'&&isSeedItem(it));   // o que vai para a mao: alimentos e sementes
const SEED_OF={corn:'seed_corn',cookedcorn:'seed_corn',potato:'seed_potato',bakedpotato:'seed_potato',melon:'seed_melon',apple:'seed_apple',berry:'seed_berry',date:'seed_date',pricklypear:'seed_cactus',tomato:'seed_tomato',carrot:'seed_carrot'};
let seedGain=null;
function giveSeedFor(){
  const sd=seedGain;seedGain=null;if(!sd||!P)return;
  if(addItem(sd)){say('Pegou: '+ITEMS[sd].n,1);}
  else{   // sem espaco: a semente cai aos pes
    const it={t:sd,x:P.x+rnd(-6,6),y:P.y+rnd(2,8)};items.push(it);if(MP.active)sendEvt('itemAdded',{t:it.t,x:it.x,y:it.y});
    say('Semente no chão · inventário cheio',1);
  }
}
/* aplica o efeito de um item; devolve true se foi usado */
function applyUse(it){
  let ok=false;
  if(it==='food'){if(P.food<95){P.food=Math.min(100,P.food+35);ok=true;say('Você comeu');}}
  else if(isFishItem(it)){if(P.food<95){P.food=Math.min(100,P.food+(it==='fish'?30:FISH[ITEMS[it].fish].food));P.water=Math.max(0,P.water-5);ok=true;if(Math.random()<.35){P.sick=25;toast('Peixe cru: você passou mal!');}else say('Peixe cru... melhor assar');}}
  else if(it==='cookedfish'){if(P.food<95){P.temp=Math.min(100,(P.temp||0)+10);P.food=Math.min(100,P.food+55);P.hp=Math.min(100,P.hp+5);ok=true;say('Peixe assado! +5 HP');}}
  else if(it==='meat'){if(P.food<95){P.food=Math.min(100,P.food+25);ok=true;if(Math.random()<.35){P.sick=25;toast('Carne crua: você passou mal!');}else say('Carne crua... melhor assar');}}
  else if(it==='cookedmeat'){if(P.food<95){P.temp=Math.min(100,(P.temp||0)+10);P.food=Math.min(100,P.food+60);P.hp=Math.min(100,P.hp+8);ok=true;say('Carne assada! +8 HP');}}
  else if(it==='corn'){if(P.food<95){P.food=Math.min(100,P.food+14);ok=true;say('Milho cru... melhor assar');}}
  else if(it==='potato'){if(P.food<95){P.food=Math.min(100,P.food+8);ok=true;say('Batata crua... melhor assar');}}
  else if(it==='bakedpotato'){if(P.food<95){P.temp=Math.min(100,(P.temp||0)+4);P.food=Math.min(100,P.food+28);P.hp=Math.min(100,P.hp+2);ok=true;say('Batata assada! +2 HP');}}
  else if(it==='melon'){if(P.food<98||P.water<98){P.food=Math.min(100,P.food+10);P.water=Math.min(100,P.water+22);ok=true;say('Melancia fresca!');}}
  else if(it==='cookedcorn'){if(P.food<95){P.temp=Math.min(100,(P.temp||0)+6);P.food=Math.min(100,P.food+32);P.hp=Math.min(100,P.hp+3);ok=true;say('Milho assado! +3 HP');}}
  else if(FRUIT_FOOD[it]){const f=FRUIT_FOOD[it];if(P.food<97||(f[1]>0&&P.water<97)){P.food=Math.min(100,P.food+f[0]);P.water=Math.min(100,P.water+f[1]);P.hp=Math.min(100,P.hp+f[2]);ok=true;toast(f[3]);}}
  else if(it==='water'){if(P.water<95){P.water=Math.min(100,P.water+40);ok=true;say('Você bebeu água');somAgua('garrafa');}}
  else if(it==='bandage'){if(P.bleed||P.hp<95){P.bleed=false;P.hp=Math.min(100,P.hp+10);ok=true;say('Bandagem usada');somCurativo('bandagem');track('use_bandage');}}
  else if(it==='medkit'){if(P.bleed||P.hp<90||P.sick>0){P.bleed=false;P.sick=0;P.hp=Math.min(100,P.hp+50);ok=true;say('Kit médico usado');somCurativo('kit');}}
  else if(it.startsWith('book_')){ok=!!(window.bookRead&&bookRead(it));}
  seedGain=(ok&&SEED_OF[it])||null;   // entregue depois que o item sai do inventario (abre vaga)
  return ok;
}
function consumeOne(it){
  const i=P.inv.findIndex(s=>s.t===it);if(i<0)return;
  P.inv[i].n--;if(P.inv[i].n<=0)P.inv.splice(i,1);
  buildInv();
}
function putAwayHold(quiet){
  if(!P||!P.hold)return false;
  const was=P.hold;P.hold=null;EAT=null;
  try{buildInv();}catch(e){}
  return true;
}
function useItem(i){
  if(state!=='play'&&!(state==='craft'&&invIsOpen()))return;
  const slot=P.inv[i];
  if(!slot)return;
  const it=slot.t;
  // alimentos vão para a mão; o botão de ataque vira COMER
  if(HOLDABLE(it)){
    if(P.hold===it){putAwayHold();beep(300,.06,'triangle',.04);return;}
    if(P.inVehicle||P.sleeping){say('Agora não dá para segurar');return;}
    P.hold=it;EAT=null;eatLock=false;
    buildInv();
    toast('Na mão: '+ITEMS[it].n+(EATABLE(it)?' · botão COMER':' · chegue num canteiro arado e use PLANTAR'));
    beep(420,.07,'triangle',.05,120);
    return;
  }
  if(it==='wood'||it==='stone'||it==='cloth')return;   // material de crafting: nada a usar
  const ok=applyUse(it);
  if(!ok){say('Não precisa agora');return;}
  slot.n--;
  if(slot.n<=0)P.inv.splice(i,1);
  giveSeedFor();
  buildInv();
  if(it!=='water'&&it!=='bandage'&&it!=='medkit')beep(520,.1,'sine',.06,200);   // agua e curativos tem som proprio
}
/* comer segurando o botão (como no Minecraft) */
function eatStart(){
  if(!P.hold||!EATABLE(P.hold)||EAT||eatLock)return;
  if(P.food>=95){say('Sem fome agora');eatLock=true;return;}
  EAT={t:0,dur:P.hold==='food'?.9:1.2,c:0};
}
function eatTick(dt){
  if(!P)return;
  if(P.hold&&(P.dead||P.inVehicle||P.sleeping||P.fish||countInv(P.hold)<=0)){P.hold=null;EAT=null;try{buildInv();}catch(e){}}
  const held=atkHeld||reelKey;
  if(!held)eatLock=false;
  if(!EAT)return;
  if(!P.hold||!held||state!=='play'||P.dead){EAT=null;return;}
  EAT.t+=dt;EAT.c-=dt;
  if(EAT.c<=0){EAT.c=.2;beep(150+Math.random()*60,.05,'square',.035,-30);}
  if(EAT.t>=EAT.dur){
    const it=P.hold;EAT=null;eatLock=true;
    if(applyUse(it)){
      consumeOne(it);giveSeedFor();
      beep(520,.1,'sine',.06,200);
      if(countInv(it)<=0){P.hold=null;buildInv();}
    }
    P.cd=.3;
  }
}
function drawEatBar(){
  if(!EAT||!P)return;
  const w=16,f=Math.min(1,EAT.t/EAT.dur);
  R(P.x-w/2-1,P.y-27,w+2,4,'#000');
  R(P.x-w/2,P.y-26,Math.round(w*f),2,'#ffd84a');
}
function weaponList(){
  const l=['fists'];
  const owned=Array.isArray(P?.meleeWeapons)?P.meleeWeapons:[];
  for(const k of owned)if(WEAPONS[k]?.melee&&k!=='fists'&&!l.includes(k))l.push(k);
  if(P?.melee&&WEAPONS[P.melee]?.melee&&!l.includes(P.melee))l.push(P.melee);
  for(const k in (P?.firearms||{}))if(P.firearms[k]&&WEAPONS[k]?.firearm&&!l.includes(k))l.push(k);
  return l;
}
/* ferramentas de construcao (enxada, cerca, portao): nao entram no arsenal das armas, tem botao proprio na HUD */
const BUILD_TOOLS=['hoe','fence','gate','wall','door','floor','roof','mattress','log','stash','reinforce','trap','dtower'];
const FENCE_ICON={fence:'fence',gate:'gate',wall:'wall',door:'door',floor:'floor',roof:'roof',mattress:'mattress',log:'log',stash:'stash',reinforce:'reinforce',trap:'trap',dtower:'dtower'};   // ferramentas do botao de construir que nao sao a enxada (modulos 19-cerca e 20-piso-telhado)
const CELL_TOOLS={floor:1,roof:1,mattress:1,log:1,stash:1,trap:1,dtower:1};   // as que agem num quadrado (modulo 20); as outras agem numa borda da grade (modulo 19)
function toolList(){return Array.isArray(P?.tools)?P.tools.filter(k=>BUILD_TOOLS.includes(k)):[];}
function addTool(key){
  if(!P||!BUILD_TOOLS.includes(key))return;
  if(!Array.isArray(P.tools))P.tools=[];
  if(!P.tools.includes(key))P.tools.push(key);
  P.tool=key;if(P.hold)putAwayHold(true);
}
function cycleTool(){
  if(state!=='play'||!P||P.dead)return;
  if(window.placeCancel)placeCancel();
  const l=toolList();if(!l.length)return;
  if(P.hold)putAwayHold(true);
  const i=P.tool?l.indexOf(P.tool):-1;
  P.tool=i+1<l.length?l[i+1]:null;   // none -> t1 -> t2 -> ... -> none (volta as armas)
  beep(P.tool?360:260,.06,'square',.045);
  const tw=$('twn');if(tw){tw.textContent=P.tool?ITEMS[P.tool].n:'Guardado';tw.classList.remove('chg');void tw.offsetWidth;tw.classList.add('chg');}
}
function addMeleeWeapon(key){
  if(BUILD_TOOLS.includes(key)){addTool(key);return;}
  if(!P||!WEAPONS[key]?.melee||key==='fists')return;
  if(!Array.isArray(P.meleeWeapons))P.meleeWeapons=[];
  if(!P.meleeWeapons.includes(key))P.meleeWeapons.push(key);
  P.melee=key;
}
function closeTool(){   // guarda a ferramenta de construcao (caixa de materiais) e volta as armas
  if(!P||!P.tool)return;
  P.tool=null;const tw=$('twn');if(tw){tw.textContent='Guardado';tw.classList.remove('chg');void tw.offsetWidth;tw.classList.add('chg');}
}
function cycleWeapon(){
  if(state!=='play'||!P)return;
  if(placeCancel())return;   // com um kit na mão, trocar de arma só cancela e volta à arma que estava
  if(P.tool){closeTool();updateWeaponHud();beep(300,.05,'square',.04);return;}   // fechar a caixa de materiais so volta para a arma que ja estava na mao
  if(P.hold){putAwayHold();return;}
  const l=weaponList();if(!l.length)return;
  const i=l.indexOf(P.weapon);P.weapon=l[(Math.max(-1,i)+1)%l.length];
  beep(300,.05,'square',.04);updateWeaponHud();     // o botão de trocar arma já mostra a arma: sem aviso no topo
}
const WEAPON_ICON={hoe:'hoe',fence:'fence',gate:'gate',wall:'wall',door:'door',floor:'floor',roof:'roof',mattress:'mattress',log:'log',stash:'stash',reinforce:'reinforce',trap:'trap',dtower:'dtower',fists:'fists',bat:'bat',axe:'axe',pickaxe:'pickaxe',katana:'katana',spear:'spear',bow:'bow',pistol:'pistol',smg:'smg',shotgun:'shotgun',rifle:'rifle',fishingrod:'rod'};
let weaponWheelOpen=false, weaponWheelOpenedAt=0;
function updateWeaponHud(){const el=$('wpn'),sw=$('swap');if(el)el._sig=null;if(sw)sw._sig=null;}   // o HUD redesenha a arma no próximo quadro
function closeWeaponWheel(){weaponWheelOpen=false;const el=$('weapon-wheel');if(el)el.classList.add('hide');}
function chooseWeapon(key){if(!P||!weaponList().includes(key))return;closeTool();if(P.hold)putAwayHold(true);P.weapon=key;updateWeaponHud();beep(360,.06,'square',.045);closeWeaponWheel();}
function dropWeaponFromArsenal(key){
  if(!P||key==='fists'||!weaponList().includes(key)) return;
  const w=WEAPONS[key]; if(!w) return;
  // Remove do arsenal
  if(w.melee){
    P.meleeWeapons=(P.meleeWeapons||[]).filter(k=>k!==key);
    if(P.melee===key) P.melee=P.meleeWeapons[0]||null;
  }
  if(w.firearm){
    if(P.firearms) delete P.firearms[key];
  }
  if(P.weapon===key){
    P.weapon=weaponList()[0]||'fists';
    updateWeaponHud();
  }
  // Dropa no chão perto do player
  const ang=P.face||0;
  const ix=P.x+Math.cos(ang)*18, iy=P.y+Math.sin(ang)*18;
  items.push({t:key,x:ix,y:iy});
  if(MP.active) sendEvt('itemAdded',{t:key,x:ix,y:iy});
  toast('Dropou: '+(ITEMS[key]?.n||w.n)+' (pro aliado)');
  beep(220,.12,'triangle',.05);
  closeWeaponWheel();
  buildInv();
}
function buildWeaponWheel(){
  const root=$('weapon-wheel'),ring=$('weapon-wheel-ring');if(!root||!ring||!P)return;
  ring.querySelectorAll('.weapon-option,#weapon-wheel-hint').forEach(e=>e.remove());
  const list=weaponList();
  const title=$('weapon-wheel-title');if(title)title.innerHTML='ARSENAL · '+list.length+' ARMAS<span class="ww-sub">toque = equipar · segure 2s = dropar</span>';
  list.forEach(key=>{
    const w=WEAPONS[key];if(!w)return;
    const btn=document.createElement('button');btn.type='button';
    btn.className='weapon-option'+(key===P.weapon?' selected':'');btn.dataset.weapon=key;
    btn.innerHTML='<span class="weapon-icon">'+pxFit(WEAPON_ICON[key]||'katana',32,22)+'</span><span>'+w.n+'</span>';
    let holdT=null, holdStarted=0, dropped=false;
    const clearHold=()=>{ if(holdT){ clearTimeout(holdT); holdT=null; } };
    btn.addEventListener('pointerdown',e=>{
      e.preventDefault(); e.stopPropagation();
      dropped=false; holdStarted=performance.now();
      clearHold();
      if(key==='fists') return;
      holdT=setTimeout(()=>{
        dropped=true;
        dropWeaponFromArsenal(key);
      }, 2000);
    });
    btn.addEventListener('pointerup',e=>{
      e.preventDefault(); e.stopPropagation();
      clearHold();
      if(dropped) return;
      // Toque curto = equipar
      if(performance.now()-holdStarted<1800){ uiTap(); chooseWeapon(key); }
    });
    btn.addEventListener('pointerleave',()=>{ clearHold(); });
    btn.addEventListener('pointercancel',()=>{ clearHold(); });
    btn.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();});
    ring.appendChild(btn);
  });
  const hint=document.createElement('div');hint.id='weapon-wheel-hint';hint.textContent='Toque = equipar · Segure 2s = dropar no chão (aliado)';ring.appendChild(hint);
  root.classList.remove('hide');weaponWheelOpen=true;
  weaponWheelOpenedAt=performance.now();
}
function openWeaponWheel(){
  if(window.placeCancel)placeCancel();
  if(state!=='play'||!P||P.inVehicle||weaponWheelOpen)return;
  aud();buildWeaponWheel();
}
/* So da para pegar (e so aparece, com a setinha) o item que o jogador esta VENDO: do lado de fora de uma casa nunca se pega item de dentro dela,
   de dentro nao se pega o que ficou la fora, e dentro da casa so vale o item do comodo em que ele esta (o mesmo criterio do desenho, visRooms/seeIn). */
function itemReach(it){
  const bi=bldAt(it.x,it.y);
  if(!bi)return !P.inside;                  // item ao ar livre: so quem tambem esta ao ar livre
  if(P.inside!==bi)return false;            // item dentro de um predio: so quem esta dentro dele...
  const mine=[];roomsAt(bi,P.x,P.y-2,mine);   // so os comodos do proprio jogador (no multiplayer, o comodo de outro jogador nao conta)
  for(const r of mine)if(it.x>=r.x-3&&it.x<=r.x+r.w+3&&it.y>=r.y-3&&it.y<=r.y+r.h+3)return true;   // ...e no mesmo comodo
  return false;
}
/* pegar esse item faria alguma coisa? (mochila cheia, lanterna/mochila/arma que ja tem: o botao PEGAR so reclamaria e atrapalharia a porta) */
const SPECIAL_PICK=new Set(['ammo','arrows','pistol','smg','shotgun','rifle','bow','turban','flashlight','backpack','bat','axe','pickaxe','katana','spear','fishingrod']);
function itemTakeable(it){
  const t=it.t;
  if(t==='flashlight')return !P.torch;
  if(t==='backpack')return !P.pack;
  if(t==='turban')return !P.turban;
  if(['pistol','smg','shotgun','rifle','bow'].includes(t))return true;   // repetida vira municao
  if(['bat','axe','pickaxe','katana','spear','fishingrod'].includes(t))return !((P.meleeWeapons||[]).includes(t)||P.melee===t||(typeof toolList==='function'&&toolList().includes(t)));
  if(SPECIAL_PICK.has(t)||(typeof BUILD_TOOLS!=='undefined'&&BUILD_TOOLS.includes(t)))return true;
  return P.inv.some(s=>s.t===t)||P.inv.length<invCap();
}
function nearestItem(){
  let b=null,bd=24;
  if(P.tw)return b;
  for(const it of items){const d=Math.hypot(it.x-P.x,it.y-P.y);if(d<bd&&itemReach(it)){bd=d;b=it;}}
  return b;
}
/* todos os itens ao alcance (os mesmos criterios do nearestItem), do mais perto para o mais longe */
function itemsNear(){
  const l=[];
  if(!P.tw)for(const it of items){const d=Math.hypot(it.x-P.x,it.y-P.y);if(d<24&&itemReach(it))l.push([d,it]);}
  l.sort((a,b)=>a[0]-b[0]);return l.map(q=>q[1]);
}
/* toque num icone extra: pega aquele item, nao o mais perto */
function pickItemBtn(ref){
  if(window.placeCancel&&placeCancel())return;
  if(state!=='play'||!P||P.dead||P.inVehicle||P.sleeping||P.sitting||P.fish)return;
  // acha o item pelo que ele e e pelo lugar (no multiplayer a lista de itens e recriada a cada sincronia e o objeto guardado no botao fica velho)
  const it=items.indexOf(ref)>=0?ref:items.find(i=>i.t===ref.t&&Math.abs(i.x-ref.x)<1&&Math.abs(i.y-ref.y)<1);
  if(!it)return;   // alguem ja pegou
  if(Math.hypot(it.x-P.x,it.y-P.y)>=30||!itemReach(it)){toast('Chegue mais perto');beep(140,.06,'square',.04);return;}
  takeItem(it);
}
window.itemsNear=itemsNear;window.pickItemBtn=pickItemBtn;
/* movel de dentro de casa mais perto do jogador (distancia ate a borda do movel) */
function nearestFurn(kinds,reach){
  const b=P&&P.inside;if(!b||!b.furn||P.inVehicle)return null;
  let best=null,bd=reach;
  for(const f of b.furn){
    if(kinds.indexOf(f.k)<0)continue;
    const dx=Math.max(f.x-P.x,0,P.x-(f.x+f.w)),dy=Math.max(f.y-P.y,0,P.y-(f.y+f.h)),d=Math.hypot(dx,dy);
    if(d<bd){bd=d;best=f;}
  }
  return best;
}
function nearestStove(){
  let f=nearestFurn(['stove','oven'],16);
  const h=nearestFurn(['fireplace'],16);
  if(h&&hearthOn(P.inside)&&(!f||Math.hypot(h.x+h.w/2-P.x,h.y+h.h/2-P.y)<Math.hypot(f.x+f.w/2-P.x,f.y+f.h/2-P.y)))f=h;   // lareira acesa tambem assa
  return f?{x:f.x+f.w/2,y:f.y+f.h/2,stove:true}:null;
}
/* ===== O QUE O BOTAO FAZ: sempre o alvo mais PERTO do personagem =====
   Concorrem: item no chao, baú, cama/barraca, porta (abrir/fechar), torneira e veiculo. Distancia ate a borda do objeto;
   num empate (menos de 3 px) vale a ordem porta > baú > item > torneira > cama > veiculo. */
/* Alvo do botao de interagir: o que estiver MAIS PERTO do personagem (medido da borda dele ate a borda do alvo, igual para todos),
   com um pequeno desempate pela direcao em que ele olha (o que esta de frente vence o que esta nas costas).
   A porta ganha um bonus (e fina e a pessoa encosta nela de proposito) e o alvo anterior ganha folga para o botao nao ficar trocando. */
function pickTarget(){
  if(P&&P.dt&&!P.dead&&!P.inVehicle)return {k:'deftwd',key:'dtd',d:0,b:0,px:P.x,py:P.y};   // no alto da torre de defesa: so DESCER
  if(P&&P.tw&&!P.dead&&!P.inVehicle){const q=window.towerTarget?towerTarget():null;P._ptKey=q?q.key:null;return q;}   // no alto do posto de vigia so a cabine (js/36)
  if(!P||P.dead||P.inVehicle||P.tw)return null;
  const c=[];
  const add=(o,px,py,key)=>{o.key=key;o.px=px;o.py=py;c.push(o);};
  const rectD=(x,y,w,h)=>{const cx=clamp(P.x,x,x+w),cy=clamp(P.y,y,y+h);return {d:Math.max(0,Math.hypot(P.x-cx,P.y-cy)-P.r),px:cx,py:cy};};
  const it=nearestItem();if(it)add({k:'item',d:Math.max(0,Math.hypot(it.x-P.x,it.y-P.y)-P.r-2),b:itemTakeable(it)?0:8,take:itemTakeable(it),it},it.x,it.y,'i'+it.x+','+it.y+it.t);
  const ch=nearestChest();if(ch)add({k:'chest',d:Math.max(0,Math.hypot(ch.x-P.x,ch.y-P.y)-P.r-3),b:0,ch},ch.x,ch.y,'c'+ch.x+','+ch.y);
  {const bx=window.stashNearby&&!P.inside&&stashNearby();if(bx)add({k:'stash',d:Math.max(0,Math.hypot(bx.x-P.x,bx.y-P.y)-P.r-8),b:0,bx},bx.x,bx.y,'x'+bx.x+','+bx.y);}
  {const dn=window.defNear&&!P.inside&&defNear();if(dn)add({k:'deftw',d:dn.d,b:0,dn},dn.t.x,dn.t.y,'T'+dn.t.x+','+dn.t.y);}
  {const wl=window.wellNearby&&!P.inside&&wellNearby();if(wl)add({k:'well',d:Math.max(0,Math.hypot(wl.x-P.x,wl.y-P.y)-P.r-10),b:0,wl},wl.x,wl.y,'w'+wl.x+','+wl.y);}
  {const lg=window.logNearby&&!P.inside&&!P.sitting&&logNearby();if(lg)add({k:'log',d:Math.max(0,logDist(lg,P.x,P.y)-P.r),b:2,lg},lg.x,lg.y,'l'+lg.x+','+lg.y);}
  {const sp=window.interPick&&interPick();if(sp)add({k:'spot',d:Math.max(0,sp.dist-P.r),b:sp.kind==='tv'?2:1,sp},sp.x,sp.y,'s'+sp.key);}
  for(const q of plotCands())add(q,q.px,q.py,q.key);
  for(const q of fruitCands())add(q,q.px,q.py,q.key);
  for(const q of doorCands())add({k:'door',d:q.ed,b:-3,dr:q.dr},q.px,q.py,'d'+q.dr.bi+'.'+q.dr.di);
  for(const q of fenceGateCands())add({k:'fgate',d:q.ed,b:-3,f:q.f},q.px,q.py,'g'+q.f.d+q.f.x+','+q.f.y);
  const tap=nearestFurn(['ksink','sink','bebedouro'],14);
  if(tap){const r=rectD(tap.x,tap.y,tap.w,tap.h);add({k:'tap',d:r.d,b:0,tap},r.px,r.py,'t'+tap.x+','+tap.y);}
  if(P.inside&&P.inside.furn)for(const f of P.inside.furn){
    if(!SLEEP_BED[f.k])continue;
    const r=rectD(f.x,f.y,f.w,f.h);
    if(r.d<17&&!wallBlocks(P.x,P.y,r.px,r.py))add({k:'bed',d:r.d,b:0},r.px,r.py,'b'+f.x+','+f.y);   // cama do outro lado da parede nao oferece DORMIR
  }
  for(const t of tents){const d=Math.hypot(t.x-P.x,t.y-P.y);if(d<40)add({k:'bed',d:Math.max(0,d-12-P.r),b:0},t.x,t.y,'b'+t.x+','+t.y);}
  if(!P.inside&&window.bedList)for(const f of bedList()){const r=rectD(f.x,f.y,f.w,f.h);if(r.d<17&&!wallBlocks(P.x,P.y,r.px,r.py))add({k:'bed',d:r.d,b:0},r.px,r.py,'m'+f.cx+','+f.cy);}   // cama montada pelo jogador
  for(const v of vehicles){
    if(Math.hypot(v.x-P.x,v.y-P.y)>=36)continue;
    vehHalf(v);const r=rectD(v.x-v._hx,v.y-v._hy,v._hx*2,v._hy*2);
    add({k:'veh',d:r.d,b:0,v},r.px,r.py,'v'+v.id);
  }
  for(let i=0;i<animals.length;i++){   // cachorro, gato e raposa por perto: o botao PEGAR vira carinho
    const a=animals[i];if(a.dead||!PET[a.k])continue;
    const dd=Math.hypot(a.x-P.x,a.y-P.y);if(dd>34||wallBlocks(P.x,P.y,a.x,a.y))continue;
    add({k:'pet',d:Math.max(0,dd-P.r-6),b:-1,a},a.x,a.y,'p'+i);
  }
  if(!c.length){P._ptKey=null;return null;}
  let best=null,bs=1e9;
  for(const a of c){
    let turn=0;
    if(a.d>1){const ang=Math.atan2(a.py-P.y,a.px-P.x);turn=(1-Math.cos(ang-P.face))*2.5;}   // 0 de frente, 5 nas costas
    a.s=a.d+turn+a.b-(a.key===P._ptKey?3:0);
    if(a.s<bs){bs=a.s;best=a;}
  }
  /* itens no chão têm prioridade sobre carinho em bicho, dormir, porta, água (pia/torneira) e carro destruído (a carcaça é grande e ficava na frente do item ao lado dela) */
  if(best.k==='door'||best.k==='fgate'||best.k==='bed'||best.k==='tap'||best.k==='well'||best.k==='log'||best.k==='pet'||(best.k==='veh'&&(best.v.destroyed||best.v.dying))){
    let bi=null;for(const a of c)if(a.k==='item'&&a.take&&(!bi||a.s<bi.s))bi=a;
    if(bi)best=bi;
  }
  P._ptKey=best.key;
  return best;
}
function nearestCampfire(){
  let b=null,bd=42;
  for(const c of campfires){const d=Math.hypot(c.x-P.x,c.y-P.y);if(d<bd){bd=d;b=c;}}
  return b;
}
function restoreWalkHUD(){
  // Always restore on-foot controls (fixes quit while driving → broken next game)
  const vh=$('veh-hud'); if(vh){vh.classList.add('hide');vh.classList.remove('pax');}
  if(window.radioSair)radioSair();   // o radio para ao sair do veiculo (js/58)
  const show=['inv','atk','pick','run','swap','bpack'];
  for(const id of show){ const e=$(id); if(e) e.classList.remove('hide'); }
  touchGas=0; touchSteer=0;
}
function showVehicleHUD(){
  const vh=$('veh-hud'); if(vh){vh.classList.remove('hide');vh.classList.toggle('pax',imPassenger());}   // passageiro: so o botao de sair
  if(window.radioEntrar)radioEntrar();   // o radio liga com a ultima escolha lembrada (js/58)
  const hide=['inv','atk','pick','run','swap','bpack'];
  for(const id of hide){ const e=$(id); if(e) e.classList.add('hide'); }
}
function exitVehicle(){
  if(!P||!P.inVehicle)return;
  const v=P.inVehicle,wasPass=imPassenger();
  vehSeatLeave(v,myNetId());   // libera a vaga; se era o motorista, o passageiro assume o volante (js/32)
  if(!wasPass) v.spd=0;
  { // procura um ponto livre ao redor do carro (nunca dentro de casa, parede, árvore, lago ou cerca)
    const okAt=(x,y)=>{
      for(const b of blds)if(x>b.x-9&&x<b.x+b.w+9&&y>b.y-9&&y<b.y+b.h+9)return false;
      if(pointInLake(x,y)||nearFountain(x,y))return false;
      if(x<20||y<20||x>WW-20||y>WH-20)return false;
      const q={x:x,y:y};pushOut(q,6);
      return Math.hypot(q.x-x,q.y-y)<.6;
    };
    let best=null;
    const base=v.face+(wasPass?-1.57:1.57);   // motorista sai pela direita, passageiro pela esquerda: dois saindo juntos não se empilham
    outer:for(const d of [26,34,44,56,70]){
      for(const a of [0,3.1416,.7,-.7,2.4,-2.4,1.57,-1.57,.35,-.35,2.8,-2.8]){
        const x=v.x+Math.cos(base+a)*d,y=v.y+Math.sin(base+a)*d;
        if(okAt(x,y)){best=[x,y];break outer;}
      }
    }
    if(best){P.x=best[0];P.y=best[1];}
    else{P.x=v.x+Math.cos(base)*25;P.y=v.y+Math.sin(base)*25;}
  }
  P.inVehicle=null;
  restoreWalkHUD();
  if(MP.active) sendEvt('vehicleExit', {id:v.id,who:myNetId()});
  say('Saiu do veículo');beep(300,.1,'square',.05);
}
function startVehicleDeath(v){
  if(!v || v.dying) return;
  v.dying=true;
  v.hp=0;
  v.spd=0;
  v.explodeT=5;
  v.driverId=null;
  if(vehAlagado(v)){   // motor afogado na agua funda: nao pega fogo nem explode, so afunda em alguns segundos (quem esta dentro nada para fora)
    toast(P&&P.inVehicle===v ? 'O motor afogou! Saia ou o veículo afunda com você' : 'O motor afogou! O veículo vai afundar');
    beep(120,.25,'sine',.05,-60);
  }else{
    toast(P&&P.inVehicle===v ? 'Carro destruído! Saia em 5s ou você morre!' : 'Carro destruído! Explode em 5s');
    boom(0.25,0.15,300);
    beep(100,.3,'sawtooth',.06,-40);
  }
  if(MP.active) sendEvt('vehicleDying', {id:v.id});
}
/* o veículo atingido sofre o dano; no multiplayer quem decide é o dono daquele veículo (host para os parados) */
function hitOtherVehicle(o,dmg){
  if(!o||o.destroyed||o.dying||!(dmg>0))return;
  if(!MP.active||!MP.connected){carTakeHit(o,dmg);return;}
  if(MP.isHost&&(!o.driverId||o.driverId===myNetId())){carTakeHit(o,dmg);return;}
  sendEvt('vehDmg',{id:o.id,dmg:+dmg.toFixed(1)}); // convidado batendo (o host aplica) ou host batendo no carro do convidado
}
/* veiculo em agua funda (fundura do jogo > .12, js/05): o motor afoga. Posicao decide, entao todos os aparelhos concordam sem mensagem nova */
function vehAlagado(v){return !!v&&!v.destroyed&&waterDeep(v.x,v.y)>.12;}
function updateVehicles(dt){
  for(const o of vehicles)if(o._vhCD>0)o._vhCD-=dt;
  for(const v of vehicles){
    if(v.showHp>0) v.showHp-=dt;
    /* veiculo vazio largado no fundo (o do motorista e tratado em updateP): perde vida na mesma conta (% da vida por segundo) e afunda; no raso nada acontece. So o dono do mundo decide */
    if(!v.dying&&!v.destroyed&&!(P&&P.inVehicle===v)&&!v.driverId&&(!MP.active||MP.isHost)&&v.hp>0){
      const vk=waterDeep(v.x,v.y);
      if(vk>.12){v.hp-=(v.maxHp||100)*(.003+.026*vk)*dt;v.spd=0;if(v.hp<=0)startVehicleDeath(v);}
    }
    if(!v.dying) continue;
    const ag=vehAlagado(v);
    v.explodeT=(v.explodeT||0)-dt;
    if(ag){   // afundando: bolhas no lugar de fumaca e fogo
      if(Math.random()<dt*10)parts.push({x:v.x+rnd(-8,8),y:v.y-2+rnd(-3,3),vx:rnd(-8,8),vy:rnd(-30,-12),t:rnd(0.4,0.8),c:Math.random()<.5?'#cfe8ff':'#7fb6dc'});
    }
    // Fumaça contínua
    else if(Math.random()<dt*18){
      parts.push({x:v.x+rnd(-6,6),y:v.y-8,vx:rnd(-12,12),vy:rnd(-35,-10),t:rnd(0.6,1.4),c:Math.random()<.5?'#555':'#333'});
    }
    if(!ag&&Math.random()<dt*8){
      parts.push({x:v.x+rnd(-4,4),y:v.y-6,vx:rnd(-8,8),vy:rnd(-50,-20),t:rnd(0.3,0.7),c:'#ff6020'});
    }
    if(v.explodeT<=0 && !v.destroyed && ag){   // afundou: sem explosao, sem dano; quem ainda estava dentro e solto na agua
      v.destroyed=true;v.dying=false;v.hp=0;v.spd=0;
      beep(80,.35,'sine',.07,-50);
      for(let i=0;i<14;i++)parts.push({x:v.x+rnd(-10,10),y:v.y+rnd(-5,5),vx:rnd(-40,40),vy:rnd(-70,-20),t:rnd(0.4,0.9),c:pick(['#e6f6ff','#a8d8f0','#7fb6dc'])});
      if(P&&P.inVehicle===v){
        P.inVehicle=null;restoreWalkHUD();vehSeatLeave(v,myNetId());
        if(MP.active)sendEvt('vehicleExit',{id:v.id,who:myNetId()});
        toast('O veículo afundou: nade para a margem');
      }
      if(MP.active)sendEvt('vehicleExploded',{id:v.id,x:Math.round(v.x),y:Math.round(v.y)});
    }
    else if(v.explodeT<=0 && !v.destroyed){
      // Explosão
      v.destroyed=true;
      v.dying=false;
      boom(0.6,0.35,180);
      addPulse(v.x,v.y,120,.7,'o');
      beep(60,.4,'sawtooth',.1,-80);
      shake=Math.max(shake,8);
      for(let i=0;i<28;i++){
        parts.push({x:v.x,y:v.y,vx:rnd(-120,120),vy:rnd(-140,40),t:rnd(0.4,1.0),c:pick(['#ff4020','#ff8020','#ffe060','#333','#666'])});
      }
      const driverStillInside = !!(P && P.inVehicle===v);
      if(driverStillInside){
        // Não saiu a tempo → morre na explosão
        P.inVehicle=null;
        restoreWalkHUD();
        vehSeatLeave(v,myNetId());
        if(MP.active) sendEvt('vehicleExit', {id:v.id,who:myNetId()});
        toast('Você explodiu com o carro!');
        die();
      } else if(P && !P.dead && Math.hypot(P.x-v.x,P.y-v.y)<70 && !wallBlocks(v.x,v.y,P.x,P.y)){   // parede segura a explosao
        // quanto mais perto da explosão, mais dano (de ~50 colado no carro até ~5 na borda)
        const dd=Math.hypot(P.x-v.x,P.y-v.y);
        hurt(Math.round(5+45*Math.pow(1-dd/70,1.3)),0.3);
        toast('Explosão do carro!');
      }
      for(const z of zombies){
        if(z.dead) continue;
        const d=Math.hypot(z.x-v.x,z.y-v.y);
        if(d<70 && !wallBlocks(v.x,v.y,z.x,z.y)) damageZ(z, 15, (z.x-v.x)*4, (z.y-v.y)*4, false, null, {ca:'boom'});
      }
      if(MP.active) sendEvt('vehicleExploded', {id:v.id, x:Math.round(v.x), y:Math.round(v.y)});
    }
  }
}
/* assa o que esta na mao em cf (fogueira, fogao ou lareira); cf.torre: fogao do posto de vigia, onde nada pode cair no chao */
function cookDo(cf,ck){
  const raw=P.hold;
  if(cf.torre&&!P.inv.some(s=>s.t===ck.out)&&P.inv.length>=invCap()&&countInv(raw)>1){toast('Inventário cheio');beep(140,.06,'square',.04);return;}
  removeInv(raw,1);
  if(!addItem(ck.out,ck.n)){
    for(let q=0;q<ck.n;q++)items.push({t:ck.out,x:P.x+q*3,y:P.y});
    if(MP.active) sendEvt('itemAdded', {t:ck.out, x:P.x, y:P.y});
  }
  if(countInv(raw)<=0){P.hold=null;EAT=null;buildInv();}
  track('cook');
  toast(ck.n>1?ITEMS[ck.out].n+'! x'+ck.n:ITEMS[ck.out].n+'!');
  cookSizzle();
  for(let i=0;i<8;i++)parts.push({x:cf.x+rnd(-8,8),y:cf.y-6,vx:rnd(-20,20),vy:rnd(-60,-20),t:.6,c:'#ffd27a'});
}
function cookOf(t){
  if(isFishItem(t))return {out:'cookedfish',n:(FISH[ITEMS[t].fish]||{yield:1}).yield};
  if(t==='meat')return {out:'cookedmeat',n:1};
  if(t==='corn')return {out:'cookedcorn',n:1};
  if(t==='potato')return {out:'bakedpotato',n:1};
  return null;
}
/* carinho: o personagem olha para o bicho, se abaixa e passa a mao (js/13); no convidado o anfitriao confirma pelo evento petA */
const PET_FOOD=it=>it==='meat'||it==='cookedmeat'||it==='cookedfish'||isFishItem(it);   // o que o bicho aceita: carne e peixe
function petDo(a){
  if((P._petCD||0)>T)return;P._petCD=T+.9;
  P.face=Math.atan2(a.y-P.y,a.x-P.x);P.petT=1.2;
  const fed=!!(P.hold&&PET_FOOD(P.hold)&&countInv(P.hold)>0);
  if(fed){consumeOne(P.hold);P.petT=1.6;}
  else if(!P._petHint&&P.inv.some(s=>PET_FOOD(s.t))){P._petHint=1;say('Segure carne ou peixe na mão para alimentar');}
  if(MP.active&&!MP.isHost){a._ht=T;a._hb=fed?1:0;try{if(typeof petVoice!=='function'||!petVoice(a))animalVoice(a,'idle');}catch(e){}sendEvt('petA',{x:Math.round(a.x),y:Math.round(a.y),k:a.k,f:fed?1:0});}
  else petAnimal(a,fed);
}
function pickup(){
  if(state!=='play')return;
  if(placeCancel())return;   // com um kit na mão o botão de pegar é o CANCELAR
  if(P.inVehicle){exitVehicle();return;}
  if(P.fish){cancelFishing(P.fish.ph===2?'Você soltou a linha':'Você recolheu a linha');return;}
  if(P.sleeping){wakeUp(false);return;}
  if(P.sitting){logStand();return;}   // sentado: o botao de interacao levanta (o analogico tambem)
  if(P.dt){defDown();return;}   // no alto da torre de defesa o botao desce (arquivo 70)
  if(P.tw){if(window.towerUse)towerUse();return;}   // no alto do posto de vigia nada do chao esta ao alcance, so a cabine (js/36)

  const cf=nearestCampfire()||nearestStove();
  const ck=cf&&P.hold?cookOf(P.hold):null;
  if(ck){cookDo(cf,ck);return;}   // só assa o que está na mão
  const TG=pickTarget();   // alvo mais perto do personagem (porta, cama, baú, torneira, item ou veiculo)
  {const tap=TG&&TG.k==='tap'&&TG.tap;   // torneira da pia (cozinha e banheiro): bebe direto ou enche uma garrafa
    if(tap){
      let enche=false;
      if(P.water<97){P.water=Math.min(100,P.water+14);say('Você bebeu água da torneira');}
      else{if(!addItem('water')){say('Sede saciada · inventário cheio');return;}enche=true;say('Garrafa enchida na torneira');}
      somAgua('torneira',enche);
      for(let i=0;i<5;i++)parts.push({x:tap.x+tap.w/2+rnd(-4,4),y:tap.y+tap.h/2,vx:rnd(-10,10),vy:rnd(-30,-10),t:.35,c:'#8cc8f0'});
      return;
    }
    const st=!TG&&!P.hold&&nearestStove();
    if(st){toast('Segure carne, peixe ou milho crus para assar aqui');return;}
  }
  if(TG&&TG.k==='chest'){openChest(TG.ch,false);return;}
  if(TG&&TG.k==='stash'){openStash(TG.bx);return;}
  if(TG&&TG.k==='deftw'){defUp(TG.dn.t);return;}
  if(TG&&TG.k==='well'){wellUse(TG.wl);return;}
  if(TG&&TG.k==='log'){logSit(TG.lg);return;}
  if(TG&&TG.k==='spot'){interUse(TG.sp);return;}
  if(TG&&TG.k==='plot'){plotDo(TG);return;}
  if(TG&&TG.k==='fruit'){fruitPick(TG.o);return;}
  if(TG&&TG.k==='door'){setDoor(TG.dr,TG.dr.open?0:1);return;}
  if(TG&&TG.k==='fgate'){fenceToggle(TG.f);return;}
  if(TG&&TG.k==='bed'){const sp=findSleepSpot();if(sp){trySleep(sp);return;}}
  if(TG&&TG.k==='pet'){petDo(TG.a);return;}
  // Pesca no lago (só Floresta/Neve) — inventário local de cada player (sem sync de item no chão)
  if(ORLA&&inSea(P.x,P.y)&&!nearFountain(P.x,P.y)&&!TG){ say('Água salgada, não dá pra beber'); beep(140,.06,'square',.04); return; }
  if((pointInLake(P.x,P.y)||nearFountain(P.x,P.y)) && mapHasLake() && !TG){ // item solto por perto tem prioridade sobre a água
    let enche=false;
    if(P.water<97){
      P.water=Math.min(100,P.water+14);
    } else {
      // Sede saciada: enche uma garrafa (empilha no inventário)
      if(!addItem('water')){ say('Sede saciada · inventário cheio'); return; }
      say('Garrafa enchida');enche=true;
    }
    somAgua('lago',enche);
    for(let i=0;i<5;i++)parts.push({x:P.x+rnd(-5,5),y:P.y,vx:rnd(-12,12),vy:rnd(-30,-10),t:.35,c:'#8cc8f0'});
    return;
  }

  // Choose nearest interactable: ground item vs vehicle (fixes item blocked by car)
  const it=nearestItem();
  let nv=null,ndCar=36;
  for(const v of vehicles){const d=Math.hypot(v.x-P.x,v.y-P.y);if(d<ndCar){ndCar=d;nv=v;}}
  const dItem=it?Math.hypot(it.x-P.x,it.y-P.y):1e9;
  const wreck=v=>!!v&&(v.destroyed||v.dying);   // carcaca nao disputa com item no chao
  const preferItem=TG&&TG.k==='item'?true:(TG&&TG.k==='veh'?(wreck(TG.v)&&!!it&&dItem<=24):(it && dItem<=24 && (dItem<=ndCar||wreck(nv))));
  if(TG&&TG.k==='veh'){nv=TG.v;ndCar=0;}

  if(nv && !preferItem){
    if(!nv.looted){
      // E2: only mark looted AFTER successful loot (don't lose item on full bag)
      const found=wpick(LOOT.car);
      if(found==='ammo'){
        const n=AMMO_PACK;P.ammo+=n;say('+'+n+' munição');
        nv.looted=true; if(MP.active) sendEvt('vehicleLooted', { id: nv.id });
      } else if(found==='pistol'){
        if(P.firearms.pistol){P.ammo+=WEAPON_AMMO;say('+'+WEAPON_AMMO+' munição');}
        else{P.firearms.pistol=true;P.ammo+=WEAPON_AMMO;P.weapon='pistol';updateWeaponHud();say('Pegou: Pistola (+'+WEAPON_AMMO+' munição)');}
        nv.looted=true; if(MP.active) sendEvt('vehicleLooted', { id: nv.id });
      } else {
        if(!addItem(found)){say('Inventário cheio');beep(140,.08,'square',.05);return;}
        say('Achou: '+ITEMS[found].n);
        nv.looted=true; if(MP.active) sendEvt('vehicleLooted', { id: nv.id });
      }
      beep(620,.12,'square',.05);
      return;
    } else {
      if(nv.destroyed || nv.dying || (nv.hp!==undefined && nv.hp<=0)){
        toast('Veículo destruído!');beep(160,.08,'square',.05);return;
      }
      boardVehicle(nv);return;   // motorista se estiver vazio, passageiro se já tiver motorista, recusa se lotado (js/32)
    }
  }

  if(!it){
    const cc=nearestCactus();
    if(cc){
      if(P.water>=95){say('Sem sede agora');return;}
      cc.sap=T+150;P.water=Math.min(100,P.water+16);say('Seiva do cacto: +16 sede');hurt(2,0);beep(430,.1,'sine',.045);
      for(let i=0;i<5;i++)parts.push({x:cc.x+rnd(-4,4),y:cc.y-8,vx:rnd(-12,12),vy:rnd(-30,-10),t:.35,c:'#9ad8a0'});
      return;
    }
    if(cf&&!P.hold&&(firstFishItem()||countInv('meat')>0||countInv('corn')>0||countInv('potato')>0)){say('Segure o alimento cru na mão para assar');return;}
    if(window.plotNeedsSeed&&plotNeedsSeed()){say('Segure a semente na mão para plantar');return;}
    say('Nada por perto');return;}
  takeItem(it);
}
/* pega exatamente este item do chao (o botao de pegar chama com o alvo mais perto; os icones extras, com o que o jogador tocou) */
function takeItem(it){
  const t=it.t;
  if(t==='ammo'){const n=AMMO_PACK;P.ammo+=n;say('+'+n+' munição');}
  else if(t==='arrows'){
    const n=rint(4,8);P.arrows=(P.arrows||0)+n;say('+'+n+' flechas');
  }
  else if(t==='pistol'||t==='smg'||t==='shotgun'||t==='rifle'||t==='bow'){
    // Já tem essa arma? Deixa no chão pro outro player
    if(P.firearms[t]){
      // no multiplayer a arma só fica no chão se o aliado ainda não tem; se os dois já têm, vira munição como no solo
      if(MP.active&&!allyHasFirearm(t)){ say('Você já tem '+ITEMS[t].n+': deixe pro parceiro'); return; }
      // a arma repetida vira munição e some do chão, sem trocar a arma da mão
      if(t==='bow'){ P.arrows=(P.arrows||0)+6; say('Você já tem Arco: +6 flechas'); }
      else { P.ammo+=WEAPON_AMMO; say('Você já tem '+ITEMS[t].n+': +'+WEAPON_AMMO+' munição'); }
    }else{
      P.firearms[t]=true;
      if(t==='bow'){ P.arrows=(P.arrows||0)+6; P.weapon='bow'; say('Pegou: Arco (+6 flechas)'); }
      else { P.ammo+=WEAPON_AMMO; P.weapon=t; say('Pegou: '+ITEMS[t].n+' (+'+WEAPON_AMMO+' munição)'); }
    }
    updateWeaponHud();
  }
  else if(t==='turban'){
    if(P[t]){say('Você já veste isso'+(MP.active?': deixe pro parceiro':''));return;}
    P[t]=true;say('Turbante vestido');
    try{refreshInvScr();}catch(e){}
  }
  else if(t==='flashlight'){
    if(P.torch){say('Você já tem uma lanterna'+(MP.active?': deixe pro parceiro':''));return;}
    P.torch=true;P.flashOn=false;toast('Lanterna! Liga e desliga no botão abaixo do menu');
    try{updateFlashBtn();}catch(e){}
  }
  else if(t==='backpack'){
    if(P.pack){say('Você já tem uma mochila'+(MP.active?': deixe pro parceiro':''));return;}
    P.pack=true;buildInv();say('Mochila equipada: 12 itens');
  }
  else if(t==='bat'||t==='axe'||t==='pickaxe'||t==='katana'||t==='spear'||t==='fishingrod'||BUILD_TOOLS.includes(t)){
    if((P.meleeWeapons||[]).includes(t) || P.melee===t || toolList().includes(t)){
      say('Você já tem '+ITEMS[t].n+(MP.active?': deixe pro parceiro':'')); return;
    }
    addMeleeWeapon(t);P.weapon=t;updateWeaponHud();say('Pegou: '+ITEMS[t].n);
  }
  else {
    if(!addItem(t)){say('Inventário cheio');return;}
    say('Pegou: '+ITEMS[t].n);
  }
  lootTaken(it);
  items.splice(items.indexOf(it), 1);
  if(MP.active) sendEvt('itemRemoved', { x: it.x, y: it.y });
  beep(660, .07, 'square', .04);
}
function scareAnimals(x,y,r){ // tiro e explosão: caça e animais mansos disparam para longe
  if(MP.active&&!MP.isHost)return;
  for(const a of animals){
    if(a.dead||ANIMAL_AGGRO[a.k]||PET[a.k])continue;
    const d=Math.hypot(a.x-x,a.y-y);if(d>r*.6||d<1)continue;
    a.flee=2.8;a.fsp=62;a.face=Math.atan2(a.y-y,a.x-x)+rnd(-.5,.5);
  }
}
function makeNoise(x,y,r,o){   // o.voz: fala alta (js/60): parede abafa mais e a atracao dura menos
  const voz=!!(o&&o.voz);
  /* paridade MP: quem manda nos zumbis e o anfitriao, entao o barulho do convidado
     (tiro, golpe, passo correndo, motor) avisa o anfitriao pelo evento 'noise',
     igual a voz alta ja fazia. Throttle por faixa de raio pra rajada nao inundar. */
  if(typeof MP!=='undefined'&&MP.active&&!MP.isHost&&!(o&&o.net)&&typeof sendEvt==='function'){
    const faixa=r>300?'alto':r>100?'medio':'baixo',agora=performance.now();
    makeNoise._t=makeNoise._t||{};
    if(agora-(makeNoise._t[faixa]||0)>=(faixa==='alto'?250:400)){makeNoise._t[faixa]=agora;sendEvt('noise',{x:Math.round(x),y:Math.round(y),r:Math.round(r)});}
  }
  try{scareBirds(x,y,r);scareAnimals(x,y,r);}catch(e){}
  for(const z of zombies){
    if(z.dead)continue;
    const d=Math.hypot(z.x-x,z.y-y);
    if(d<r){
      if((voz||r<=150)&&d>r*(voz?.5:.6)&&!losClear(z.x,z.y-5,x,y-5))continue;   // barulho baixo (passos, golpes) longe e com algo no meio nao chega
      if((z.alert||0)>2.5)continue;   // ja alertado: tiroteio continuo nao renova o alerta nem atualiza o alvo (ele vai ate o lugar e procura)
      const fuzz=12+d*.3;   // quanto mais longe, mais impreciso o lugar onde ele acha que foi
      z.alert=Math.max(z.alert||0,voz?5:7);z.tx=x+rnd(-fuzz,fuzz);z.ty=y+rnd(-fuzz,fuzz);z.heardAt=T||0;
      if(d<r*.48){for(const other of zombies){if(other===z||other.dead||(other.alert||0)>2.5)continue;if(Math.hypot(other.x-z.x,other.y-z.y)<95){other.alert=Math.max(other.alert||0,4);other.tx=x+rnd(-24,24);other.ty=y+rnd(-24,24);}}}
    }
  }
}
function hurt(n,bleedChance){
  if(P.dead)return;
  if(P.inVehicle&&vehKind(P.inVehicle)==='car')return; // carro fechado protege; veiculo aberto expoe o motorista
  if(P._grace>0)return; // acabou de reconectar
  if(P.sleeping)wakeUp(true);
  if(P.sitting&&window.seatHurt)seatHurt();   // levar dano levanta (banco, sofa, brinquedo, mini-jogo)
  if(EAT){EAT=null;eatLock=true;}
  P.hp-=n;flash=.45;shake=4;
  vibra(n>=25?[30,25,45]:n>=10?24:13);   // dano forte vibra mais
  if(P.fish)cancelFishing('A linha se soltou!');
  if(Math.random()<bleedChance&&!P.bleed){P.bleed=true;toast('Você está sangrando!');}
  beep(120,.18,'sawtooth',.07,-60);
  if(P.hp<=0)die();
}
/* Dano de zumbi: dentro do carro o jogador fica protegido e o carro e quem sofre (20% do dano) */
function carTakeHit(v,dmg){
  if(!v||v.dying||v.destroyed)return;
  if(v.hp===undefined){v.hp=100;v.maxHp=100;}
  v.hp-=dmg;v.showHp=3;shake=Math.max(shake,2);
  const now=performance.now();
  if(now-(v._zFx||0)>350){v._zFx=now;beep(90,.08,'square',.05);addFloater(v.x,v.y-18,'-'+Math.max(1,Math.round(dmg)),'#ff8040');}
  if(v.hp<=0&&!v.dying)startVehicleDeath(v);
}
function zombieHurt(n,bleedChance){
  if(window.placeHurt)placeHurt();
  if(P&&P.inVehicle){riderHit(P.inVehicle,n*0.2);if(vehKind(P.inVehicle)!=='car')hurt(n*0.5,0);} // aberto: motorista leva metade, mas nunca sangra dentro do veiculo
  else hurt(n,bleedChance);
}
/* Dano de animal agressivo: igual ao de zumbi — dentro do carro o jogador fica protegido e o carro sofre 20% do dano */
function animalHurt(n,bleedChance){
  if(window.placeHurt)placeHurt();
  if(P&&P.inVehicle){riderHit(P.inVehicle,n*0.2);if(vehKind(P.inVehicle)!=='car')hurt(n*0.5,0);}
  else hurt(n,bleedChance);
}
function isOtherPlayerAlive(){
  if(!MP.active || !MP.connected) return false;
  const keys=Object.keys(remotePlayers);
  // If we haven't received teammate data yet, assume they are still alive
  if(keys.length===0) return true;
  for(const id of keys){
    const rp=remotePlayers[id];
    if(rp && rp.alive!==false) return true;
  }
  return false;
}
function showDeathScreen(canRespawn){
  const best=Math.max(+(LSget()||0),Math.floor(T));LSset(best);
  const title=$('deadtitle');
  const txt=$('deadtxt');
  const btnAgain=$('again');
  const btnRespawn=$('btnRespawn');
  if(canRespawn){
    if(title) title.textContent='VOCÊ MORREU';
    if(txt) txt.textContent='Seu amigo ainda está vivo! Você pode ressuscitar e voltar à luta.';
    if(btnRespawn) btnRespawn.style.display='';
    if(btnAgain) btnAgain.style.display='none';
  } else {
    if(title) title.textContent=MP.active?'FIM DE JOGO':'VOCÊ MORREU';
    if(txt) txt.textContent=(P._ghostKill?'Algo estava naquele cômodo. ':'')+'Você sobreviveu '+fmt(T)+' ('+day+' dia'+(day>1?'s':'')+'). Zumbis: '+kills+'. Recorde: '+fmt(best)+'.';
    if(btnRespawn) btnRespawn.style.display='none';
    if(btnAgain) btnAgain.style.display=MP.active?'none':'';
  }
  $('deadscr').classList.remove('hide');
  applyHudClasses();
}
function die(){
  if(!P || P.dead) return;
  if(window.ghScaring&&ghScaring()) return;   // durante o susto do fantasma a morte espera ele terminar (arquivo 46)
  closeWeaponWheel();closeChat();if(window.interMiniClose)interMiniClose();   // morreu: fecha o mini-jogo (sangramento, fome e sede nao passam pelo dano que levanta)
  try{const _rw=document.getElementById('rewardscr');if(_rw)_rw.classList.add('hide');if(typeof MS_REWARD_Q!=='undefined')MS_REWARD_Q.length=0;}catch(e){}   // morreu: fecha a escolha de recompensa
  vibra([60,45,110]);
  statBump('deaths');
  P.sleeping=null;P.sitting=null;SLP.fade=0;P.hp=0;P.dead=true;P.fish=null;atkHeld=false;sprintHeld=false;touchGas=0;touchSteer=0;
  if(P.inVehicle){ try{exitVehicle();}catch(e){} }
  restoreWalkHUD();
  if(!P._ghostKill){beep(200,.6,'sawtooth',.08,-150);boom(.5,.3,200);}   // no fantasma o grito ja foi o som da morte

  if(MP.active){
    if(!MP.isHost)guestForget();   // convidado que morre perde o que tinha neste mundo (como no solo); renasce do zero
    // Notify the other player we died
    try{ if(MP.conn&&MP.conn.open) MP.conn.send({type:'playerDied', id:myNetId()}); }catch(e){}
    const otherAlive = isOtherPlayerAlive();
    if(otherAlive){
      // Keep world running for the teammate — local is dead but can respawn
      state='dead';
      showDeathScreen(true);
      return;
    }
    // Both dead (or no teammate alive) → full game over
    MP.gameOver=true;
    try{ if(MP.conn&&MP.conn.open) MP.conn.send({type:'gameOver'}); }catch(e){}
    state='dead';
    setAmbient(0);setRain(false);
    showDeathScreen(false);
    return;
  }

  // Singleplayer: morreu, o save deste slot deixa de existir (o slot fica livre para um novo jogo)
  pendingSlot=curSlot; clearSave(curSlot); curSlot=0;
  state='dead';
  setAmbient(0);setRain(false);
  showDeathScreen(false);
}
function respawnPlayer(){
  if(!P || !MP.active || !P.dead) return;
  if(MP.gameOver) return;
  // Only allow if teammate still alive
  if(!isOtherPlayerAlive()){
    MP.gameOver=true;
    showDeathScreen(false);
    return;
  }
  // Respawn near plane or a safe offset from current area
  let rx=plane?plane.x+70:WW/2, ry=plane?plane.y:WH/2;
  // Prefer near living teammate if available
  for(const id in remotePlayers){
    const rp=remotePlayers[id];
    if(rp && rp.alive!==false && Number.isFinite(rp.x)){
      rx=rp.x+rnd(-40,40); ry=rp.y+rnd(-40,40);
      break;
    }
  }
  P.x=clamp(rx,20,WW-20); P.y=clamp(ry,20,WH-20);
  pushOut(P,P.r);
  P.hp=100; P.food=Math.max(P.food,55); P.water=Math.max(P.water,55);
  P.stam=100; P.bleed=false; P.sick=0; P._wk=0; P._ghostKill=false; P.dead=false; P.exhausted=false; P.temp=0; P._tc=0;
  P.cd=0; P.swing=0; P.flash=0; P.inVehicle=null;
  state='play';
  const d=$('deadscr'); if(d) d.classList.add('hide');
  applyHudClasses();
  beep(520,.15,'sine',.07,200);
  startAmbient(); startRain();
  try{ if(MP.conn&&MP.conn.open) MP.conn.send({type:'playerRespawned', id:myNetId(), hp:P.hp}); }catch(e){}
}
let floaters=[];
let weatherAcc=0,splashAcc=0,vapor=[],vaporT=0;
function addFloater(x,y,txt,col){
  floaters.push({x,y,txt:String(txt),col:col||'#ffe0a0',t:0.9,vy:-28});
  if(floaters.length>24) floaters.shift();
}
/* Armadura: Brute, Chefe, Yeti e Spitter (traje) resistem; capacete do operário e do soldado também. Lança, picareta e arco perfuram */
function zArmor(z){
  const k=z.kind|0;
  if(k===3)return 2.5;
  if(k===2||k===9)return 1.5;
  if(k===4)return .8;
  if(k===0){const v=(z.si|0)%5;return v===3?1:(v===0?.5:0);}
  return 0;
}
/* Peso: quanto o zumbi resiste a empurrão e atordoamento */
function zHeavy(z){const k=z.kind|0;return (k===2||k===3||k===7||k===9)?.3:(k===8?.6:1);}
function damageZ(z,dmg,kx,ky,fromNet,wn,info){   // info: {ca:'car'|'boom', a: direção do golpe, near} para o gore (arquivo 40)
  if(z.dead)return;
  // De onde veio o golpe (direção, arma, causa e distância): decide como o zumbi sangra e se despedaça, e viaja no multiplayer
  const gi={wn:wn||null,ca:(info&&info.ca)||null,
    a:+((info&&Number.isFinite(info.a))?info.a:((kx||ky)?Math.atan2(ky,kx):Math.random()*6.283)).toFixed(2),   // arredondado como vai pela rede: todas as telas usam o mesmo
    near:(info&&info.near!==undefined)?!!info.near:!!(!fromNet&&P&&Math.hypot(P.x-z.x,P.y-z.y)<58),t:performance.now()};
  z._gh=gi;
  const W=wn&&WEAPONS[wn]?WEAPONS[wn]:null;
  let armored=false;
  if(!fromNet){ // armadura é calculada em quem ataca; o valor final vai pela rede
    if(window.PROG)dmg*=PROG.dmgMul();   // Combate: +4% de dano por nivel (1 no nivel 0)
    const ar=zArmor(z);
    if(ar>0){const eff=Math.max(dmg*.4,dmg-ar*((W&&W.pierce)?.3:1));armored=eff<dmg*.75;dmg=eff;}
  }
  const hv=zHeavy(z);
  z.hit=.25;z.vx+=(kx||0)*hv;z.vy+=(ky||0)*hv;z.lock=5;z.alert=0;z.hurtT=3;   // quem apanha sabe onde esta o agressor por uns segundos
  if(W&&W.stun&&z.hp>0){z.stun=Math.max(z.stun||0,W.stun*hv);z.lunge=0;}
  if(armored){for(let i=0;i<4;i++)parts.push({x:z.x,y:z.y-8,vx:rnd(-60,60),vy:rnd(-50,0),t:.25,c:'#d0d4dc'});try{beep(1100,.04,'square',.04,-300);}catch(e){}}
  z._predT=0.5; // keep local prediction for 0.5s so snapshot doesn't erase guest damage
  if(window.goreHit)goreHit(z,gi);   // sangue na direção do golpe e lascas
  // Flash no zumbi + número de dano
  addFloater(z.x, z.y-14, Math.round(dmg*10)/10, armored?'#aab4c4':(dmg>=10?'#ff6060':'#ffe080'));
  hitFlesh();
  if(!fromNet) hitConfirm();
  shake=Math.max(shake, dmg>=10?3:1.5);
  // Only the local attacker sends the event (not when applying remote damage)
  if(MP.active && !fromNet){
    sendEvt('zombieDmg', {
      id:z.netId,
      x:Math.round(z.x), y:Math.round(z.y),
      dmg:dmg, kind:z.kind, wp:wn||'',
      a:gi.a, ca:gi.ca||'', nr:gi.near?1:0
    });
  }
  {const hp0=z.hp;z.hp-=dmg;if(z.hp<=0&&window.goreSpare)goreSpare(z,gi,dmg,hp0);}   // golpe que mataria pode so arrancar as pernas (arquivo 40)
  if(z.hp>0&&window.goreMaim)goreMaim(z,gi);   // golpe forte pode arrancar um braço (arquivo 40)
  if(z.hp>0){ // reage ao golpe (no maximo ~3 vezes por segundo por zumbi, para nao virar barulheira com SMG)
    const _now=performance.now();
    if(!z._hv||_now-z._hv>320){z._hv=_now;try{zombieVoice(z,'hurt');}catch(e){}}
  }
  if(z.hp<=0){
    z.dead=true;kills++;
    try{zombieVoice(z,'death');}catch(e){}
    if(z.kind===9&&!fromNet)toast('Você derrubou o Yeti!');
    if(!fromNet){track('kill');if(z.kind===3)achStat('boss',1);if(window.PROG)PROG.kill(z);}
    if(window.luaSangue&&z.kind===3)luaSangue.chefeMorreu(z);   // o Chefe da Lua solta suprimentos (js/65; so o anfitriao ou o solo)
    addFloater(z.x, z.y-20, 'KILL', '#ff4040');
    // Manchas: no maximo 24 no mapa; ao passar disso a mais antiga some (como as marcas de tiro nos jogos de FPS)
    decals.push({x:z.x,y:z.y,l:DECAL_LIFE});if(decals.length>24)decals.shift();
    if(window.goreDeath)goreDeath(z,gi);   // destroça conforme a arma (arquivo 40)
    // Inchado: explosão tóxica ao morrer
    if(z.bloater || z.kind===7){
      for(let i=0;i<16;i++)parts.push({x:z.x,y:z.y-4,vx:rnd(-90,90),vy:rnd(-90,30),t:rnd(.4,.8),c:'#60c040'});
      if(P && !P.dead && Math.hypot(P.x-z.x,P.y-z.y)<55 && !wallBlocks(z.x,z.y,P.x,P.y)){   // nuvem toxica nao atravessa parede
        zombieHurt(12,.2);
        toast('Nuvem tóxica!');
      }
      // Dano ao parceiro no MP: cada client aplica se estiver perto
      try{ beep(180,.25,'sawtooth',.06,-100); }catch(e){}
    }
    if(!MP.active || MP.isHost){
      // Só zumbis comuns dropam Tecido (1 por zumbi morto); os outros tipos não dropam nada
      if((z.kind|0)===0){
        items.push({t:'cloth',x:z.x,y:z.y});
        if(MP.active) sendEvt('itemAdded', {t:'cloth', x:z.x, y:z.y});
      }
      if((z.kind|0)===9){ // Yeti: kit médico, bandagem, tecido e carne
        ['medkit','bandage','cloth','cloth','meat','meat','meat'].forEach((t,i)=>{
          const a=i*1.05,x=z.x+Math.cos(a)*12,y=z.y+Math.sin(a)*10;
          items.push({t:t,x:x,y:y});
          if(MP.active) sendEvt('itemAdded',{t:t,x:x,y:y});
        });
      }
    }
  }
}
