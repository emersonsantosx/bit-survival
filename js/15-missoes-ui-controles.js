/* ============ MISSOES (por partida, somadas entre os 2 jogadores) E CONQUISTAS (salvas no aparelho) ============ */
const MS_GROUPS=[['kill','killAnimal'],['get_wood','get_stone','get_cloth','fish'],['craft','dayAdv','campfire','cook','use_bandage']];
const MS_DEF={
  kill:{t:[5,8,12,16],txt:n=>'Elimine '+n+' zumbis'},
  killAnimal:{t:[2,3,4,5],txt:n=>'Cace '+n+' animais'},
  get_wood:{t:[6,10,14,18],txt:n=>'Colete '+n+' madeiras'},
  get_stone:{t:[4,6,9,12],txt:n=>'Colete '+n+' pedras'},
  get_cloth:{t:[3,5,7,9],txt:n=>'Colete '+n+' tecidos'},
  fish:{t:[2,3,4,5],txt:n=>'Pesque '+n+' peixes',ok:()=>mapHasLake()},
  craft:{t:[2,3,4,5],txt:n=>'Fabrique '+n+' itens'},
  dayAdv:{t:[1,1,2,2],txt:n=>'Sobreviva mais '+n+(n>1?' dias':' dia'),local:true},
  campfire:{t:[1,1,2,2],txt:n=>'Acenda '+n+(n>1?' fogueiras':' fogueira')},
  cook:{t:[2,3,4,5],txt:n=>'Cozinhe '+n+' alimentos'},
  use_bandage:{t:[1,2,2,3],txt:n=>'Use '+n+(n>1?' bandagens':' bandagem')}
};
function msRng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
let MS=null;
/* Mesma semente nos dois aparelhos = mesma lista de missoes, sem precisar enviar a lista pela rede */
function msDef(i,k){
  const types=MS_GROUPS[i].filter(e=>!MS_DEF[e].ok||MS_DEF[e].ok());
  const r=msRng((MS.seed*31+i*977)>>>0)();
  const ev=types[(Math.floor(r*types.length)+k)%types.length],d=MS_DEF[ev];
  const tier=Math.min(k,3);
  let target=d.t[tier];if(k>3)target+=Math.ceil((k-3)*d.t[3]*.25);
  return {ev,target,text:d.txt(target)};
}
function missionsInit(){
  const seed=(MP.active&&Number.isFinite(MP.seed))?(MP.seed|0):((Math.random()*2147483647)|0);
  MS={seed:seed,slots:[{k:0,prog:0,done:false},{k:0,prog:0,done:false},{k:0,prog:0,done:false}]};MS_REWARD_Q.length=0;const _rw=document.getElementById('rewardscr');if(_rw)_rw.classList.add('hide');
  achSet('maxDay',day||1);
  msRender();
}
function msRender(flashI){
  const el=document.getElementById('missions');if(!el)return;
  if(!MS){el.innerHTML='';return;}
  let h='';
  for(let i=0;i<3;i++){
    const s=MS.slots[i],d=msDef(i,s.k);
    h+='<div class="ms-row'+(s.done?' done':'')+(flashI===i?' flash':'')+'">'+(s.done?pxIcon('check',1):'')+'<span>'+d.text+'</span><b>'+s.prog+'/'+d.target+'</b></div>';
  }
  try{const mc=window.PROG&&PROG.marco();if(mc)h='<div class="ms-row ms-main"><span>'+mc.text+'</span><b>'+mc.prog+'/'+mc.target+'</b></div>'+h;}catch(e){}   // missao principal (js/48): marco atual no topo
  el.innerHTML=h;
  if(flashI!=null)setTimeout(()=>{const r=el.querySelectorAll('.ms-row:not(.ms-main)')[flashI];if(r)r.classList.remove('flash');},350);
}
function msAdd(i,k,n){
  if(!MS)return;
  const s=MS.slots[i];if(!s||s.k!==k||s.done)return;
  const d=msDef(i,k);
  s.prog=Math.min(d.target,s.prog+n);
  if(s.prog>=d.target){
    s.done=true;
    toast('Missão concluída: '+d.text);
    achChime(true);
    achStat('missionDone',1);
    try{if(window.PROG)PROG.missao(d.ev);}catch(e){}   // XP silencioso na habilidade do tipo
    msRewardQueue(d.ev,k,d.text);   // recompensa com escolha: 3 cartas, o jogador pega 1
    if(MP.active&&MP.connected)achStat('mpMission',1);
    setTimeout(()=>{if(MS&&MS.slots[i].k===k){MS.slots[i]={k:k+1,prog:0,done:false};msRender();}},3500);
  }
  msRender(i);
}

/* ---- Recompensa de missao com escolha: ao concluir, 3 cartas de tipos diferentes, pega 1.
   Solo pausa (state 'reward' fora do update); no multiplayer o mundo continua e cada jogador escolhe a sua. ---- */
const MS_REWARD_Q=[];
const MS_REWARD_SKILL={kill:'combate',killAnimal:'combate',fish:'coleta',craft:'oficio',campfire:'oficio',cook:'oficio',use_bandage:'oficio',dayAdv:'exploracao'};
const MS_SKILL_N={combate:'Combate',coleta:'Coleta',oficio:'Ofício',exploracao:'Exploração'};
function msRewardOptions(ev,k){
  const tier=Math.min(k,3);
  const cats=[
    [{t:'food',n:1+tier},{t:'water',n:1+tier},{t:'cookedmeat',n:1+Math.floor(tier/2)}],
    tier>=2?[{t:'bandage',n:1+tier},{t:'medkit',n:1}]:[{t:'bandage',n:1+tier}],
    [{t:'ammo',n:4+4*tier},{t:'arrows',n:3+3*tier}],
    [{t:'wood',n:4+3*tier},{t:'stone',n:4+3*tier},{t:'cloth',n:3+2*tier}],
    [{xp:MS_REWARD_SKILL[ev]||'coleta',n:10+10*tier}]
  ];
  // 3 categorias distintas sorteadas, 1 opcao de cada
  const idx=[0,1,2,3,4];
  for(let i=idx.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const tmp=idx[i];idx[i]=idx[j];idx[j]=tmp;}
  return idx.slice(0,3).map(ci=>{const pool=cats[ci];return pool[Math.floor(Math.random()*pool.length)];});
}
const MS_REWARD_LOCK=500;   // ms
const MS_REWARD_CAT={food:['PROVISÕES','#7fa7c4'],water:['PROVISÕES','#7fa7c4'],cookedmeat:['PROVISÕES','#7fa7c4'],bandage:['CURA','#d9785c'],medkit:['CURA','#d9785c'],
  ammo:['MUNIÇÃO','#8DA568'],arrows:['MUNIÇÃO','#8DA568'],wood:['MATERIAIS','#b49a78'],stone:['MATERIAIS','#b49a78'],cloth:['MATERIAIS','#b49a78']};
/* o que cada carta mostra: tipo (cor), icone, quantidade, nome e uma linha util (quanto ja tem; no XP, nivel e quanto a barra anda) */
function msRewardCard(o){
  if(o.xp){
    const c={tipo:'EXPERIÊNCIA',cor:'#C79A54',icone:'',qtd:'+'+o.n+' XP',nome:MS_SKILL_N[o.xp],info:''};
    try{c.icone=PROG.TAB.skills.find(s=>s.id===o.xp).ic;   // o mesmo icone da tela HABILIDADES
      const xp=PROG.estado()[o.xp],a=PROG.nivelDe(xp),d=PROG.nivelDe(xp+o.n);
      if(a.max)c.info='NÍVEL MÁXIMO';
      else{const sobe=d.n>a.n,antes=Math.round(a.frac*100),ganho=Math.max(1,Math.round((sobe?1:d.frac)*100)-antes);
        c.info=(sobe?'SOBE DE NÍVEL':'NÍVEL '+a.n)+' <span class="rw-bar"><i style="width:'+antes+'%"></i><i style="width:'+ganho+'%"></i></span>';}
    }catch(e){}
    return c;
  }
  const cat=MS_REWARD_CAT[o.t]||['ITEM','#a9a493'],contador=o.t==='ammo'||o.t==='arrows';
  const c={tipo:cat[0],cor:cat[1],icone:ITEMS[o.t].e,qtd:o.n,nome:o.t==='ammo'?'Balas':ITEMS[o.t].n,info:''};
  if(!contador&&P.inv.length>=invCap()&&!P.inv.some(s=>s.t===o.t)){c.info='CAI NO CHÃO';c.aviso=true;}
  else c.info='VOCÊ TEM '+(contador?(P[o.t]||0):countInv(o.t));
  return c;
}
/* icone na escala 4, ou menor quando o desenho e grande demais para o quadro (o alvo do Combate) */
function msRewardIcon(n){const d=pxData(n);return d?pxIcon(n,Math.min(4,Math.floor(Math.min(56/d.w,48/d.h)*2)/2)):'';}
function msRewardQueue(ev,k,text){if(navigator.webdriver&&!window.__recompensaAuto)return;   // testes automatizados: nao abre a escolha (mesmo padrao de js/43 e js/55)
  MS_REWARD_Q.push({ev:ev,k:k,text:text});msRewardTry();}
function msRewardTry(){
  if(!MS_REWARD_Q.length)return;
  if(state!=='play'||!P||P.dead){setTimeout(msRewardTry,600);return;}   // espera sair de menu/craft/morte
  const r=MS_REWARD_Q.shift();
  const opts=msRewardOptions(r.ev,r.k);
  const el=document.getElementById('rewardscr'),list=document.getElementById('rewardlist');
  if(!el||!list)return;
  list.innerHTML='';
  const ms=document.getElementById('rewardms');if(ms)ms.textContent=r.text||'';
  const pronto=performance.now()+MS_REWARD_LOCK;   // toque de quem estava atacando quando a tela abriu nao escolhe sem querer
  opts.forEach(o=>{
    const b=document.createElement('button');b.className='reward-card';
    const c=msRewardCard(o);b.style.setProperty('--k',c.cor);
    b.innerHTML='<div class="rw-head">'+c.tipo+'</div><div class="rw-icon">'+msRewardIcon(c.icone)+'</div><div class="rw-qty">'+c.qtd+'</div><div class="rw-name">'+c.nome+'</div><div class="rw-info'+(c.aviso?' warn':'')+'">'+c.info+'</div>';
    b.onclick=()=>{if(performance.now()>=pronto)msRewardPick(o);};
    list.appendChild(b);
  });
  state='reward';el.classList.remove('hide');
}
function msRewardPick(o){
  const el=document.getElementById('rewardscr');if(el)el.classList.add('hide');
  if(state==='reward')state='play';
  if(!P||P.dead){MS_REWARD_Q.length=0;return;}   // morreu com as cartas abertas: sem recompensa
  if(o.xp){try{if(window.PROG)PROG.xp(o.xp,o.n);}catch(e){}toast('+'+o.n+' XP de '+MS_SKILL_N[o.xp]);}
  else if(o.t==='ammo'||o.t==='arrows'){   // municao e flecha sao contador, nunca item de inventario (igual pegar do chao)
    if(o.t==='ammo')P.ammo=(P.ammo||0)+o.n;else P.arrows=(P.arrows||0)+o.n;
    try{updateWeaponHud();}catch(e){}
    toast('Ganhou: +'+o.n+' '+(o.t==='ammo'?'munição':'flechas'));
  }
  else{
    let ok=false;try{ok=addItem(o.t,o.n);}catch(e){}
    if(!ok){for(let i=0;i<o.n;i++){const x=P.x+((i%2)?10:-10),y=P.y+14;items.push({t:o.t,x:x,y:y});if(MP.active&&MP.connected)sendEvt('itemAdded',{t:o.t,x:x,y:y});}}
    toast('Ganhou: '+(o.n>1?o.n+'× ':'')+ITEMS[o.t].n+(ok?'':' (caiu no chão)'));
  }
  beep(660,.12,'triangle',.06,220);
  msRewardTry();   // outra missao concluiu enquanto escolhia: abre a proxima
}

/* registra um acontecimento: soma nas missoes ativas (e avisa o parceiro) e nas estatisticas das conquistas */
function track(ev,n){
  n=n||1;
  try{achStat(ev,n);}catch(e){}
  try{if(window.PROG)PROG.ev(ev,n);}catch(e){}   // progressao (js/48): so os eventos que valem XP; 'get_*' nao entra (repegar item nao rende nada)
  if(!MS)return;
  for(let i=0;i<3;i++){
    const s=MS.slots[i];if(s.done)continue;
    const d=msDef(i,s.k);if(d.ev!==ev)continue;
    msAdd(i,s.k,n);
    if(MP.active&&MP.connected&&!MS_DEF[ev].local)sendEvt('mission',{i:i,k:s.k,n:n});
  }
}
function dayAdvanced(n){track('dayAdv',n);achSet('maxDay',day);}

/* ---- Conquistas ---- */
const ACH=[
  ['first_blood','Primeiro Sangue','Elimine um zumbi','kill',1],
  ['hunter50','Caçador de Zumbis','Elimine 50 zumbis','kill',50],
  ['hunter250','Exterminador','Elimine 250 zumbis','kill',250],
  ['boss','Queda do Chefe','Derrote um zumbi Chefe','boss',1],
  ['day3','Sobrevivente','Chegue ao dia 3','maxDay',3],
  ['day7','Veterano','Chegue ao dia 7','maxDay',7],
  ['day15','Lenda','Chegue ao dia 15','maxDay',15],
  ['fish5','Pescador','Pesque 5 peixes','fish',5],
  ['fish25','Mestre da Pesca','Pesque 25 peixes','fish',25],
  ['hunt5','Caçador','Cace 5 animais','killAnimal',5],
  ['wood50','Lenhador','Colete 50 madeiras','get_wood',50],
  ['fire','Fogo Aceso','Acenda uma fogueira','campfire',1],
  ['cook10','Chef de Sobrevivência','Cozinhe 10 alimentos','cook',10],
  ['aid5','Primeiros Socorros','Fabrique 5 bandagens','craft_bandage',5],
  ['craft20','Artesão','Fabrique 20 itens','craft',20],
  ['mission5','Cumpridor','Complete 5 missões','missionDone',5],
  ['mission25','Incansável','Complete 25 missões','missionDone',25],
  ['temple','Saqueador de Tumbas','Abra o baú do Templo Enterrado','temple',1],
  ['expedition','Expedicionário','Abra o baú da Expedição perdida','expedition',1],
  ['duo','Dupla Perfeita','Complete 3 missões no multiplayer','mpMission',3],
  ['biomes','Mochileiro','Chegue ao dia 3 nos 4 mapas','biomes',4],
  ['mapdone1','Dominador','Conclua todos os objetivos de um mapa','mapsDone',1],
  ['mapdone4','Mestre dos Biomas','Conclua os objetivos dos 4 mapas','mapsDone',4],
  /* Objetivos por mapa: o 6o item e o mapa. O progresso conta so o que foi feito naquele mapa (estatistica 'nome@mapa'). */
  ['f_day7','Sobrevivente da Floresta','Chegue ao dia 7 na Floresta','maxDay@forest',7,'forest'],
  ['f_fish','Pescador do Lago','Pesque 10 peixes na Floresta','fish@forest',10,'forest'],
  ['f_wood','Madeira de Lei','Colete 100 madeiras na Floresta','get_wood@forest',100,'forest'],
  ['f_hunt','Caça na Mata','Cace 10 animais na Floresta','killAnimal@forest',10,'forest'],
  ['s_day5','Inverno Eterno','Chegue ao dia 5 na Neve','maxDay@snow',5,'snow'],
  ['s_fire','Calor na Neve','Acenda 3 fogueiras na Neve','campfire@snow',3,'snow'],
  ['s_fish','Pesca no Gelo','Pesque 5 peixes na Neve','fish@snow',5,'snow'],
  ['s_kill','Caçador do Frio','Elimine 40 zumbis na Neve','kill@snow',40,'snow'],
  ['d_day5','Sede de Sobreviver','Chegue ao dia 5 no Deserto','maxDay@desert',5,'desert'],
  ['d_kill','Miragem Sangrenta','Elimine 40 zumbis no Deserto','kill@desert',40,'desert'],
  ['d_cook','Banquete do Oásis','Cozinhe 8 alimentos no Deserto','cook@desert',8,'desert'],
  ['d_craft','Artesão das Dunas','Fabrique 15 itens no Deserto','craft@desert',15,'desert'],
  ['c_day5','Selva de Concreto','Chegue ao dia 5 na Cidade','maxDay@city',5,'city'],
  ['c_kill','Limpeza Urbana','Elimine 60 zumbis na Cidade','kill@city',60,'city'],
  ['c_craft','Engenheiro Urbano','Fabrique 15 itens na Cidade','craft@city',15,'city'],
  ['c_mission','Contratos da Cidade','Complete 5 missões na Cidade','missionDone@city',5,'city']
];
const ACH_MAPS=['forest','snow','desert','city'];
let ACHD={u:{},s:{}};
try{const raw=localStorage.getItem('minisurv_ach');if(raw){const o=JSON.parse(raw);if(o&&typeof o==='object'){ACHD.u=o.u&&typeof o.u==='object'?o.u:{};ACHD.s=o.s&&typeof o.s==='object'?o.s:{};}}}catch(e){}
function achSave(){try{localStorage.setItem('minisurv_ach',JSON.stringify(ACHD));}catch(e){}}
function achChime(small){
  try{
    aud();
    const f=small?[392,523]:[392,494,587];
    f.forEach((hz,i)=>setTimeout(()=>beep(hz,.22,'sine',.07),i*110));
  }catch(e){}
}
/* aviso proprio de conquista (trofeu e moldura dourada), separado do #toast: varias seguidas entram na fila e um aviso comum que chegue junto desce para baixo dele */
const achFila=[];let achT=0;
function achAviso(nome){achFila.push(nome);if(!achT)achProximo();}
function achProximo(){
  const el=$('achv'),raiz=document.documentElement;if(!el)return;
  const nome=achFila.shift();
  if(nome===undefined){achT=0;el.classList.remove('show');raiz.style.setProperty('--achh','0px');return;}
  el.innerHTML=pxIcon('trophy',3)+'<span class="tx"><b>Conquista desbloqueada</b><span class="nm"></span></span>';
  el.querySelector('.nm').textContent=nome;
  el.classList.remove('show');void el.offsetWidth;el.classList.add('show');   // reinicia a entrada para cada conquista
  raiz.style.setProperty('--achh',((el.offsetHeight||36)+6*(window.UIS||1))+'px');
  achChime(false);
  achT=setTimeout(achProximo,3600);
}
function achCheck(stat){
  for(const a of ACH){
    if(a[3]!==stat||ACHD.u[a[0]])continue;
    if((ACHD.s[stat]||0)>=a[4]){
      ACHD.u[a[0]]=1;achSave();
      setTimeout(()=>achAviso(a[1]),400);
      if(a[5]&&!achCheck._m){achCheck._m=1;try{achMeta();}finally{achCheck._m=0;}}
    }
  }
}
/* Cada estatistica conta no total E no mapa em que o jogador esta ('nome@mapa'), para os objetivos por mapa */
function achStat(stat,n){
  const mk=stat+'@'+selectedMap;
  ACHD.s[stat]=(ACHD.s[stat]||0)+(n||1);
  ACHD.s[mk]=(ACHD.s[mk]||0)+(n||1);
  achSave();achCheck(stat);achCheck(mk);
}
function achSet(stat,v){
  const mk=stat+'@'+selectedMap;let ch=false;
  if(v>(ACHD.s[stat]||0)){ACHD.s[stat]=v;ch=true;}
  if(v>(ACHD.s[mk]||0)){ACHD.s[mk]=v;ch=true;}
  if(!ch)return;
  achSave();achCheck(stat);achCheck(mk);
  if(stat==='maxDay')achMeta();
}
/* Conquistas que dependem de varios mapas: mapas com dia 3 e mapas com todos os objetivos concluidos */
function achMeta(){
  let b=0,d=0;
  for(const m of ACH_MAPS){
    if((ACHD.s['maxDay@'+m]||0)>=3)b++;
    const l=ACH.filter(a=>a[5]===m);if(l.length&&l.every(a=>ACHD.u[a[0]]))d++;
  }
  if(b>(ACHD.s.biomes||0)){ACHD.s.biomes=b;achSave();achCheck('biomes');}
  if(d>(ACHD.s.mapsDone||0)){ACHD.s.mapsDone=d;achSave();achCheck('mapsDone');}
}
/* ---- Estatisticas de todas as partidas (guardadas junto das conquistas) ---- */
let _statPx=null,_statPy=null,_statSaveT=0;
function statTick(dt){
  if(!P||P.dead)return;
  ACHD.s.playSec=(ACHD.s.playSec||0)+dt;
  if(_statPx!==null){const d=Math.hypot(P.x-_statPx,P.y-_statPy);if(d<60)ACHD.s.dist=(ACHD.s.dist||0)+d;}  // ignora teleportes (respawn, carregar save)
  _statPx=P.x;_statPy=P.y;
  _statSaveT+=dt;if(_statSaveT>15){_statSaveT=0;achSave();}
}
function statBump(k){ACHD.s[k]=(ACHD.s[k]||0)+1;achSave();_statPx=null;}
function fmtDur(sec){sec=Math.floor(sec);const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60);return h>0?h+'h '+m+'min':m+'min '+(sec%60)+'s';}
function renderStats(){
  const el=document.getElementById('achStats');if(!el)return;
  const s=ACHD.s,best=Math.max(+(LSget()||0),0);
  const rows=[
    [s.games||0,'Partidas'],[s.deaths||0,'Mortes'],[fmtDur(s.playSec||0),'Tempo jogado'],
    [fmtDur(best),'Maior sobrevivência'],['Dia '+(s.maxDay||0),'Maior dia'],[Math.round((s.dist||0)/50)+' m','Distância a pé'],
    [s.kill||0,'Zumbis mortos'],[s.killAnimal||0,'Animais caçados'],[s.fish||0,'Peixes pescados'],
    [s.get_wood||0,'Madeira coletada'],[s.cook||0,'Alimentos cozidos'],[s.craft||0,'Itens fabricados']
  ];
  el.innerHTML=rows.map(r=>'<div><b>'+r[0]+'</b><span>'+r[1]+'</span></div>').join('');
}
function achTab(stats){
  const l=$('achList'),st=$('achStats'),sm=$('achSum'),a=$('achTabList'),b=$('achTabStats');
  if(l)l.classList.toggle('hide',!!stats);if(sm)sm.classList.toggle('hide',!!stats);if(st)st.classList.toggle('hide',!stats);
  if(a){a.classList.toggle('on',!stats);a.setAttribute('aria-selected',String(!stats));}
  if(b){b.classList.toggle('on',!!stats);b.setAttribute('aria-selected',String(!!stats));}
}
function achRow(a){
  const on=!!ACHD.u[a[0]],cur=Math.min(a[4],ACHD.s[a[3]]||0),pct=Math.round(cur/a[4]*100);
  return '<div class="ach-row'+(on?' on':'')+'"><div class="ic">'+pxIcon(on?'trophy':'lock',2)+'</div><div class="tx"><div class="nm">'+a[1]+'</div><div class="ds">'+a[2]+'</div>'+
    (on?'<div class="cnt">CONCLUÍDA</div>':'<div class="bar"><i style="width:'+pct+'%"></i></div><div class="cnt">'+cur+'/'+a[4]+'</div>')+'</div></div>';
}
function renderAch(){
  try{renderStats();}catch(e){}
  achTab(false);   // abre sempre na lista de conquistas
  const list=document.getElementById('achList'),sum=document.getElementById('achSum');if(!list)return;
  // o mapa do jogo atual vem logo depois das gerais, para o jogador ver o que falta nele
  const order=[selectedMap].concat(ACH_MAPS.filter(m=>m!==selectedMap)).filter(m=>ACH_MAPS.includes(m));
  const groups=[['GERAIS',ACH.filter(a=>!a[5])]].concat(order.map(m=>[MAP_NAMES[m],ACH.filter(a=>a[5]===m)]));
  let h='',got=0;
  for(const g of groups){
    const n=g[1].filter(a=>ACHD.u[a[0]]).length;got+=n;
    h+='<div class="ach-h"><span>'+(g[0]==='GERAIS'?'GERAIS':'OBJETIVOS: '+g[0])+'</span><b>'+n+'/'+g[1].length+'</b></div>'+g[1].map(achRow).join('');
  }
  list.innerHTML=h;
  if(sum)sum.textContent=got+' / '+ACH.length+' DESBLOQUEADAS';
}

/* ============ UI ============ */
function showScreen(id){
  if(id==='menu') try{refreshContinue();}catch(e){}
  const ids=['menu','invscr','stashscr','mapscreen','slotscreen','skinscreen','achscreen','mpscreen','mphostscreen','mpjoinscreen','mplobby','configscreen','craftscr','pausescr','deadscr'];
  for(const s of ids){const e=$(s);if(e)e.classList.add('hide');}
  if(id==='configscreen')try{cfgOpen(null);}catch(e){}   // sempre abre no menu de secoes
  if(id){const e=$(id);if(e)e.classList.remove('hide');}
  try{
    const wantMusic=['menu','mapscreen','slotscreen','skinscreen','achscreen','mpscreen','mphostscreen','mpjoinscreen','mplobby'].includes(id)||(id==='configscreen'&&state!=='pause');
    if(wantMusic)musicStart();else musicStop();
  }catch(e){}
}
on('achTabList','click',()=>{aud();achTab(false);});
on('achTabStats','click',()=>{aud();achTab(true);});
document.querySelectorAll('.map-opt[data-map]').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.map-opt[data-map]').forEach(b=>b.classList.remove('selected'));
    btn.classList.add('selected');
    selectedMap=btn.getAttribute('data-map')||'forest';
  });
});
document.querySelectorAll('.map-opt[data-mp-map]').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.map-opt[data-mp-map]').forEach(b=>b.classList.remove('selected'));
    btn.classList.add('selected');
    mpSelectedMap=btn.getAttribute('data-mp-map')||'forest';
  });
});
/* ===== Multiplayer: o host escolhe o mundo (igual ao Minecraft). Slot ocupado = abre aquele mundo; slot vazio = cria um mundo novo la
   e ele fica salvo para continuar sozinho ou de novo com amigos; "TEMPORARIO" = como era antes, nada e salvo ===== */
function renderHostWorlds(){
  const g=$('hostWorlds'); if(!g) return;
  g.innerHTML='';
  const opts=[];
  let firstEmpty=0,latest=0,latestAt=-1;
  for(let n=1;n<=SAVE_SLOTS;n++){
    const d=readSave0(n),raw=slotRaw(n);
    if(d){opts.push({n:n,d:d});if((d.at||0)>latestAt){latestAt=d.at||0;latest=n;}}
    else if(raw)opts.push({n:n,bad:true});
    else{opts.push({n:n});if(!firstEmpty)firstEmpty=n;}
  }
  opts.push({n:0});
  if(!opts.some(o=>o.n===mpSlot&&!o.bad)) mpSlot=firstEmpty||latest||0;
  for(const o of opts){
    const b=document.createElement('button'); b.type='button'; b.className='map-opt'+(o.n===mpSlot?' selected':'');
    const t=document.createElement('span'); t.textContent=o.n?'SLOT '+o.n:'TEMPORÁRIO'; b.appendChild(t);
    const sm=document.createElement('small');
    sm.textContent=o.d?MAP_NAMES[o.d.map]+' · DIA '+o.d.day:(o.bad?'OUTRA VERSÃO':(o.n?'NOVO MUNDO':'NÃO SALVA'));
    b.appendChild(sm);
    if(o.bad)b.disabled=true;
    b.addEventListener('click',()=>{aud();mpSlot=o.n;renderHostWorlds();});
    g.appendChild(b);
  }
  const sel=opts.find(o=>o.n===mpSlot)||{};
  const grid=$('mpMapGrid');
  if(grid) grid.classList.toggle('hide',!!sel.d);   // mundo ja existe: o mapa e o dele
}
function lockHostWorlds(lock){
  const g=$('hostWorlds'),m=$('mpMapGrid');
  if(g)g.classList.toggle('locked',lock);
  if(m)m.classList.toggle('locked',lock);
}
function bindSlider(id,key,labelId){
  const el=$(id),lab=$(labelId);if(!el||!lab)return;
  el.value=Math.round(CFG[key]*100);lab.textContent=el.value+'%';
  el.addEventListener('input',()=>{
    CFG[key]=+el.value/100;lab.textContent=el.value+'%';saveCfg();aud();try{musicUpdateVol();}catch(e){}
  });
}
function bindToggle(id,key){
  const el=$(id);if(!el)return;
  el.classList.toggle('on',!!CFG[key]);
  el.addEventListener('click',()=>{
    CFG[key]=!CFG[key];el.classList.toggle('on',CFG[key]);saveCfg();
    if(key==='hud'||key==='minimap') applyHudClasses();
  });
}
bindSlider('cfg_master','master','v_master');
bindSlider('cfg_sfx','sfx','v_sfx');
bindSlider('cfg_amb','amb','v_amb');
bindSlider('cfg_rain','rain','v_rain');
bindSlider('cfg_step','step','v_step');
bindSlider('cfg_music','music','v_music');
bindToggle('cfg_hud','hud');
bindToggle('cfg_minimap','minimap');
bindToggle('cfg_shake','shake');
bindToggle('cfg_vibrate','vibrate');
(function(){const el=$('cfg_vibrate');if(!el)return;if(!navigator.vibrate)el.classList.add('hide');   // computador nao vibra: a opcao some
  el.addEventListener('click',()=>{if(CFG.vibrate){_vibT=0;vibra(20);}});})();
bindToggle('cfg_showFps','showFps');
/* CONTROLES: tamanho do joystick, sensibilidade e tamanho da interface (refaz o layout na hora) */
function bindSliderResize(id,key,labelId){
  const el=$(id),lab=$(labelId);if(!el||!lab)return;
  el.value=Math.round(CFG[key]*100);lab.textContent=el.value+'%';
  el.addEventListener('input',()=>{CFG[key]=+el.value/100;lab.textContent=el.value+'%';saveCfg();resize();});
}
bindSliderResize('cfg_joyS','joyS','v_joyS');
bindSliderResize('cfg_sens','sens','v_sens');
bindSliderResize('cfg_ui','ui','v_ui');
(function(){const el=$('cfg_night');if(!el)return;
  const paint=()=>el.querySelectorAll('button').forEach(b=>b.classList.toggle('sel',+b.dataset.v===+CFG.night));paint();
  el.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{CFG.night=+b.dataset.v;saveCfg();paint();}));el._paint=paint;})();
function bindSeg(id,key){
  const el=$(id);if(!el)return;
  const paint=()=>el.querySelectorAll('button').forEach(b=>b.classList.toggle('sel',+b.dataset.v===+CFG[key]));
  paint();
  el.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
    CFG[key]=+b.dataset.v;saveCfg();paint();resize();
  }));
  el._paint=paint;
}
bindSeg('cfg_quality','quality');
bindSeg('cfg_fps','fps');

/* RESTAURAR: volta ao padrao so as opcoes da secao aberta. Todo controle tem id 'cfg_<chave>', entao a tela e repintada a partir do CFG. */
const CFG_DEF={
  audio:{master:.8,sfx:1,amb:.6,rain:.7,step:.8,music:.5},
  perf:{quality:0,fps:60},
  ui:{hud:true,minimap:true},
  ctl:{joyS:1,sens:1,ui:1},
  game:{night:1,shake:true,vibrate:true,showFps:false}
};
function cfgRestore(sec){
  const d=CFG_DEF[sec];if(!d)return;
  Object.assign(CFG,d);saveCfg();
  for(const k in d){
    const el=$('cfg_'+k);if(!el)continue;
    if(el.type==='range'){el.value=Math.round(d[k]*100);const lab=$('v_'+k);if(lab)lab.textContent=el.value+'%';}
    else if(el.classList.contains('cfg-toggle'))el.classList.toggle('on',!!d[k]);
    else if(el._paint)el._paint();
  }
  try{musicUpdateVol();}catch(e){}
  applyHudClasses();resize();
}
on('btnReset','click',()=>{
  if(!cfgSec)return;
  cfgRestore(cfgSec);
  const pane=$('cfgPane_'+cfgSec);
  toast('Restaurado: '+(pane?pane.dataset.title:'seção'));
});

/* ===== Tela de slots (4 saves): JOGAR escolhe onde criar o novo jogo, CONTINUAR escolhe qual save abrir ===== */
let slotMode='new', slotAsk=null;
function slotDateStr(at){
  if(!at) return '';
  try{const d=new Date(at);return d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});}catch(e){return '';}
}
function renderSlots(){
  const g=$('slotGrid'); if(!g) return;
  g.innerHTML='';
  let any=false;
  for(let n=1;n<=SAVE_SLOTS;n++){
    const d=readSave0(n); if(d) any=true;
    const w=document.createElement('div'); w.className='sv-slot'+(d?'':' empty');
    const b=document.createElement('button'); b.className='sv-main'; b.type='button';
    if(d){
      const cv=document.createElement('canvas'); cv.width=16; cv.height=26; b.appendChild(cv);
      try{drawSkinPreview(cv,SKIN_SEL);}catch(e){}
    }
    const tx=document.createElement('span'); tx.className='sv-txt';
    const add=(t,c,tag)=>{const e=document.createElement(tag||'i');if(c)e.className=c;e.textContent=t;tx.appendChild(e);};
    add('SLOT '+n,'','b');
    if(d){
      add(MAP_NAMES[d.map]);
      add('DIA '+d.day+' · '+(d.kills|0)+' ABATES');
      add(slotDateStr(d.at),'dim');
      if(slotMode==='new') add('SUBSTITUIR','tag');
    } else {
      add(slotMode==='new'?'VAZIO':'SEM SAVE','dim');
      if(slotMode==='new') add('NOVO JOGO','tag');
    }
    b.appendChild(tx);
    if(slotMode==='load'&&!d) b.disabled=true;
    b.addEventListener('click',()=>{aud();pickSlot(n);});
    w.appendChild(b);
    const del=document.createElement('button'); del.className='sv-del'+(d?'':' off'); del.type='button'; del.textContent='APAGAR';
    if(d) del.addEventListener('click',e=>{e.stopPropagation();aud();askSlot('del',n);});
    w.appendChild(del);
    g.appendChild(w);
  }
  const t=$('slotTitle'),h=$('slotHint');
  if(t) t.textContent=slotMode==='new'?'NOVO JOGO':'CONTINUAR';
  if(h) h.textContent=slotMode==='new'?'Escolha um slot. Um slot ocupado pode ser substituído.':(any?'Escolha qual save abrir.':'Você ainda não tem nenhum jogo salvo.');
}
function openSlots(mode){slotMode=mode;closeSlotAsk();renderSlots();showScreen('slotscreen');}
function pickSlot(n){
  const d=readSave0(n);
  if(slotMode==='load'){ if(d)loadingRun(()=>continueGame(n),'CARREGANDO O JOGO...'); else renderSlots(); return; }
  if(d) askSlot('replace',n); else goMapForSlot(n);
}
function goMapForSlot(n){
  pendingSlot=n;
  const d=readSave0(n),w=$('saveWarn');
  if(w){w.textContent=d?'SLOT '+n+': o save atual será substituído ao iniciar.':'SLOT '+n+': novo jogo.';w.classList.remove('hide');}
  mapChoiceReset();
  showScreen('mapscreen');
}
/* A tela de mapa sempre abre com a floresta marcada E valendo: o valor guardado pode ser de outra partida (save carregado, mundo do multiplayer) */
function mapChoiceReset(){
  selectedMap='forest';
  document.querySelectorAll('.map-opt[data-map]').forEach(b=>b.classList.toggle('selected',b.getAttribute('data-map')==='forest'));
}
function askSlot(kind,n){
  const d=readSave0(n); slotAsk={kind:kind,n:n};
  const t=$('slotConfirmTxt'),c=$('slotConfirm'),y=$('slotYes');
  if(t)t.textContent=kind==='del'
    ?'Apagar o SLOT '+n+(d?' ('+MAP_NAMES[d.map]+', dia '+d.day+')':'')+'? Isso não pode ser desfeito.'
    :'Substituir o SLOT '+n+(d?' ('+MAP_NAMES[d.map]+', dia '+d.day+')':'')+'? O progresso dele será perdido quando a nova partida começar.';
  if(y)y.textContent=kind==='del'?'APAGAR':'SUBSTITUIR';
  if(c)c.classList.remove('hide');
}
function closeSlotAsk(){slotAsk=null;const c=$('slotConfirm');if(c)c.classList.add('hide');}
on('slotYes','click',()=>{
  aud();const a=slotAsk; closeSlotAsk(); if(!a)return;
  if(a.kind==='del'){ clearSave(a.n); renderSlots(); } else goMapForSlot(a.n);
});
on('slotNo','click',()=>{aud();closeSlotAsk();});
on('btnBackSlot','click',()=>{aud();closeSlotAsk();showScreen('menu');});
on('btnPlay','click',()=>{aud();openSlots('new');});
on('btnContinue','click',()=>{aud();openSlots('load');});
window.addEventListener('pagehide',()=>{saveGame();guestSave();});
on('btnMulti','click',()=>{aud();showScreen('mpscreen');});
on('btnSkins','click',()=>{aud();showScreen('skinscreen');});
on('btnBackSkins','click',()=>showScreen('menu'));
document.querySelectorAll('.map-opt[data-skin]').forEach(btn=>{
  const i=+btn.getAttribute('data-skin');
  const cv=btn.querySelector('canvas');if(cv)drawSkinPreview(cv,i);
  btn.classList.toggle('selected',i===SKIN_SEL);
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.map-opt[data-skin]').forEach(b=>b.classList.remove('selected'));
    btn.classList.add('selected');
    SKIN_SEL=i;
    try{localStorage.setItem('minisurv_skin',String(i));}catch(e){}
  });
});
on('btnAch','click',()=>{aud();renderAch();showScreen('achscreen');});
on('btnBackAch','click',()=>showScreen('menu'));
on('btnConfig','click',()=>{aud();showScreen('configscreen');});
on('btnBackMap','click',()=>openSlots('new'));
on('btnStart','click',()=>loadingRun(()=>startGame(),'GERANDO O MUNDO...'));

on('btnMPBack','click',()=>showScreen('menu'));
on('btnMPHost','click',()=>{aud();showScreen('mphostscreen');const w=$('hostCodeWrap');if(w)w.classList.add('hide');setStatus('hostStatus','');lockHostWorlds(false);renderHostWorlds();});
on('btnMPJoin','click',()=>{aud();showScreen('mpjoinscreen');setStatus('joinStatus','');const i=$('joinCode');if(i)i.value=lastRoomGet();joinHintSync();});   // reentrada rápida: código da última sala já preenchido

on('btnHostCreate','click',()=>{aud();mpHostStart();if(MP.active&&MP.isHost){lockHostWorlds(true);MP._lobErr=false;lobbyShow();}});
/* copia o codigo da sala (com plano B para WebView antigo); btn: botao que mostra COPIADO; say: onde avisar */
async function copyRoomCode(code,btn,say){
  code=String(code||'').trim().toUpperCase();
  if(!code||code==='------'||code.length<4){say('Crie a sala primeiro para copiar o código');return;}
  const ok=()=>{
    if(btn){btn.textContent='COPIADO!';setTimeout(()=>{if(btn)btn.textContent='COPIAR CÓDIGO';},1800);}
    say('Código '+code+' copiado!');
    toast('Código copiado: '+code);
  };
  const fail=()=>{
    try{   // plano B: seleciona o texto para o jogador copiar na mao
      const el=$('lobCode')||$('hostCode');
      const range=document.createRange();range.selectNodeContents(el);
      const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);
    }catch(_){}
    if(btn){btn.textContent='SELECIONE E COPIE';setTimeout(()=>{if(btn)btn.textContent='COPIAR CÓDIGO';},2500);}
    say('Selecione o código e copie (Ctrl+C / pressione e segure)');
  };
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(code);ok();}
    else{
      const ta=document.createElement('textarea');
      ta.value=code;ta.style.position='fixed';ta.style.left='-9999px';
      document.body.appendChild(ta);ta.select();
      const done=document.execCommand('copy');
      document.body.removeChild(ta);
      if(done)ok();else fail();
    }
  }catch(err){fail();}
}
on('btnCopyCode','click',e=>{
  e.preventDefault();e.stopPropagation();aud();
  const codeEl=$('hostCode');
  copyRoomCode(codeEl&&codeEl.textContent,$('btnCopyCode'),m=>setStatus('hostStatus',m));
});
on('btnHostBack','click',()=>{
  if(MP.peer){try{MP.peer.destroy();}catch(e){}}
  MP.peer=null;MP.conn=null;MP.active=false;MP.connected=false;MP.isHost=false;
  showScreen('mpscreen');
});

on('btnJoinConnect','click',()=>{
  aud();
  const inp=$('joinCode');if(!inp)return;
  const code=inp.value.trim().toUpperCase();
  if(!/^[A-Z0-9]{6}$/.test(code)){setStatus('joinStatus','Código inválido. Ele tem 6 letras e números, igual ao que o host mostra.',true,true);return;}
  mpJoinStart(code);
});
on('btnJoinBack','click',()=>{
  if(MP.peer){try{MP.peer.destroy();}catch(e){}}
  MP.peer=null;MP.conn=null;MP.active=false;MP.connected=false;MP.isHost=false;
  showScreen('mpscreen');
});
on('joinCode','input',e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);e.target.classList.remove('bad');joinHintSync();});
on('joinCode','focus',e=>{try{e.target.select();}catch(_){}});   // tocar no campo seleciona o código preenchido: digitar já troca
on('joinCode','keydown',e=>{if(e.key==='Enter')$('btnJoinConnect').click();});
on('hostName','input',e=>{e.target.value=e.target.value.slice(0,12);});
on('joinName','input',e=>{e.target.value=e.target.value.slice(0,12);});

/* CONFIGURACOES em secoes: abre num menu com um botao por secao; ao escolher, so aquela secao aparece e VOLTAR leva de volta ao menu de secoes */
let cfgSec=null;
function cfgOpen(sec){
  cfgSec=sec||null;
  const hub=$('cfgHub'),t=$('cfgTitle');
  if(hub)hub.classList.toggle('hide',!!cfgSec);
  document.querySelectorAll('.cfg-pane').forEach(e=>e.classList.toggle('hide',e.id!=='cfgPane_'+cfgSec));
  const pane=cfgSec&&$('cfgPane_'+cfgSec);
  if(t)t.textContent=pane?pane.dataset.title:'CONFIGURAÇÕES';
  const rs=$('btnReset');if(rs)rs.classList.toggle('hide',!cfgSec||cfgSec==='dados');   // RESTAURAR so dentro de uma secao (restaura aquela secao)
  const sc=document.querySelector('#configscreen .ui-scroll');if(sc)sc.scrollTop=0;
}
document.querySelectorAll('.cfg-hubbtn').forEach(b=>b.addEventListener('click',()=>{aud();cfgOpen(b.dataset.cfgsec);}));
on('btnBackCfg','click',()=>{if(cfgSec){cfgOpen(null);return;}if(state==='pause')showScreen('pausescr');else showScreen('menu');});
on('pauseCfg','click',e=>{
  if(performance.now()<pauseReadyAt){e.preventDefault();e.stopPropagation();return;}
  showScreen('configscreen');
});
on('deadMenu','click',()=>{ quitToMenu(); });
on('craftclose','click',closeCraft);
/* ============ TELA DO INVENTÁRIO ============ */
let invSel=0;
const IDESC={
  log:'Tronco. Ferramenta de construção (botão ao lado do de pegar): coloca um tronco caído (4 madeiras) na posição que a prévia mostra, ao ar livre. Tem 2 lugares para SENTAR.',
  fence:'Cerca. Ferramenta de construção (botão ao lado do de pegar): põe cerca na borda da frente, 1 madeira rende 2 peças. Barra a passagem. Bata nela para desmontar.',gate:'Portão. Ferramenta de construção: 1 madeira por peça; sobre uma cerca, troca por portão. Abre e fecha com o botão de interagir.',wall:'Parede de madeira. Ferramenta de construção: põe parede na borda da frente, 2 madeiras por peça. Barra passagem, tiro e visão. Bata nela para desmontar.',floor:'Piso de tábuas. Ferramenta de construção: 1 madeira por quadrado, no quadrado da frente, sem precisar de apoio. Aperte de novo sobre ele para tirar.',mattress:'Cama. Ferramenta de construção: monta uma cama no quadrado da frente (2 madeiras e 3 panos). Dorme 1 pessoa, só à noite. Dormir debaixo de um telhado cura mais. Aperte de novo sobre ela para desmontar.',roof:'Telhado. Ferramenta de construção: 2 madeiras por quadrado. Precisa encostar numa parede ou porta (ou noutro telhado, até 3 quadrados). Fica transparente quando você está embaixo; sem a parede, cai.',door:'Porta de madeira. Ferramenta de construção: 3 madeiras por peça; sobre uma parede, troca por porta. Abre e fecha com o botão de interagir.',hoe:'Enxada. Ferramenta de construção (botão ao lado do de pegar): use o botão de arar para preparar um canteiro.',potato:'Batata crua. Recupera 8 de fome, melhor assar na fogueira.',bakedpotato:'Batata assada. Recupera 28 de fome e 2 de vida.',melon:'Melancia. Recupera 10 de fome e 22 de sede.',seed_potato:'Sementes de batata. Vingam na floresta e na cidade (e em qualquer lugar numa estufa). Também vêm de comer batata.',seed_melon:'Sementes de melancia. Só vingam no deserto (ou numa estufa). Também vêm de comer melancia.',apple:'Maçã. Recupera 14 de fome e 5 de sede. Comer devolve 1 semente.',berry:'Frutinhas silvestres. Recuperam 9 de fome e 7 de sede. Comer devolve 1 semente.',date:'Tâmaras. Recuperam 18 de fome e 2 de vida. Comer devolve 1 semente.',pricklypear:'Fruta de cacto. Recupera 9 de fome e 16 de sede. Comer devolve 1 semente.',tomato:'Tomate. Recupera 10 de fome e 9 de sede. Comer devolve 1 semente.',carrot:'Cenoura. Recupera 12 de fome. Comer devolve 1 semente.',seed_apple:'Sementes de maçã. Viram uma macieira, que dá fruto de novo depois de colhida. Vingam na floresta e na cidade (ou numa estufa). Vêm de comer maçã.',seed_berry:'Sementes de frutinhas. Viram um arbusto que rebrota depois da colheita. Vingam na floresta e na cidade (ou numa estufa). Vêm de comer frutinhas.',seed_date:'Sementes de tâmara. Viram uma tamareira, que rebrota depois da colheita. Só vingam no deserto (ou numa estufa). Vêm de comer tâmaras.',seed_cactus:'Sementes de cacto. Viram um cacto que dá fruta de novo depois de colhido. Só vingam no deserto (ou numa estufa). Vêm de comer fruta de cacto.',seed_tomato:'Sementes de tomate. Vingam na floresta e na cidade (ou numa estufa). Vêm de comer tomate.',seed_carrot:'Sementes de cenoura. Vingam na floresta e na cidade (ou numa estufa). Vêm de comer cenoura.',seed_corn:'Sementes de milho. Plante em um canteiro arado e regue de vez em quando. Também vêm de comer milho.',
  food:'Feijão enlatado. Recupera 35 de fome.',water:'Garrafa de água. Recupera 40 de sede.',fish:'Peixe cru. Recupera 30 de fome, melhor assar na fogueira.',
  cookedfish:'Peixe assado. Recupera 55 de fome e 5 de vida.',meat:'Carne crua. Recupera 25 de fome, melhor assar na fogueira.',cookedmeat:'Carne assada. Recupera 60 de fome e 8 de vida.',turban:'Turbante do templo. Vestido, reduz o calor do deserto em cerca de um terço.',corn:'Milho do milharal. Recupera 14 de fome. Segure na mão perto da fogueira para assar.',cookedcorn:'Milho assado. Recupera 32 de fome e 3 de vida.',
  wood:'Material de crafting. Abra o crafting para usar.',stone:'Material de crafting. Abra o crafting para usar.',cloth:'Tecido. Usado para fabricar bandagem e mochila.',
  bandage:'Estanca sangramento e recupera 10 de vida.',medkit:'Kit médico. Recupera 50 de vida e estanca sangramento.'
};
function invIsOpen(){const e=$('invscr');return !!e&&!e.classList.contains('hide');}
function updatePackBadge(){
  if(!P)return;
  const n=P.inv.length,cap=invCap(),b=$('bpackn'),bt=$('bpack');
  if(b)b.textContent=n+'/'+cap;
  if(bt){bt.classList.toggle('full',n>=cap);bt.classList.toggle('nopack',!P.pack);bt.classList.toggle('nobp',!P.pack);}   // o ícone da mochila só existe depois de ter uma mochila
}
function openInv(){
  if(window.placeCancel&&state==='play')placeCancel();
  if(state!=='play'||!P||P.dead)return;
  state='craft';craftReadyAt=performance.now()+300;
  const e=$('invscr');if(e)e.classList.remove('hide');
  if(!P.inv[invSel])invSel=P.inv.length?0:-1;
  refreshInvScr();
}
/* arrastar para reorganizar: soltar em outro item troca os dois; soltar em espaço vazio manda para o fim da lista */
let invDragEnd=0;
function invDragStart(e,from,btn){
  if(e.button>0)return;
  const sx=e.clientX,sy=e.clientY,id=e.pointerId;let ghost=null,over=null;
  const slotAt=(x,y)=>{const t=document.elementFromPoint(x,y);const b=t&&t.closest?t.closest('.islot'):null;return b&&!b.classList.contains('lock')?b:null;};
  const mv=ev=>{
    if(ev.pointerId!==id)return;
    if(!ghost){
      if(Math.hypot(ev.clientX-sx,ev.clientY-sy)<8)return;
      ghost=btn.cloneNode(true);ghost.style.cssText='position:fixed;z-index:99999;pointer-events:none;opacity:.85;width:'+btn.offsetWidth+'px;height:'+btn.offsetHeight+'px;transform:scale(1.1)';
      document.body.appendChild(ghost);btn.style.opacity='.35';
    }
    ghost.style.left=(ev.clientX-btn.offsetWidth/2)+'px';ghost.style.top=(ev.clientY-btn.offsetHeight/2)+'px';
    const o=slotAt(ev.clientX,ev.clientY);
    if(o!==over){if(over)over.style.outline='';over=o;if(over&&over!==btn)over.style.outline='2px solid #ffd84a';}
    ev.preventDefault();
  };
  const up=ev=>{
    if(ev.pointerId!==id)return;
    window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);
    if(over)over.style.outline='';
    if(!ghost)return;
    ghost.remove();invDragEnd=performance.now()+250;
    const o=ev.type==='pointercancel'?null:slotAt(ev.clientX,ev.clientY);
    if(o&&P&&P.inv[from]){
      const to=+o.dataset.i;
      if(to!==from){
        const it=P.inv[from];
        if(to<P.inv.length){P.inv[from]=P.inv[to];P.inv[to]=it;invSel=to;}
        else{P.inv.splice(from,1);P.inv.push(it);invSel=P.inv.length-1;}
        aud();uiTap();try{buildInv();}catch(err){}
      }
    }
    refreshInvScr();
  };
  window.addEventListener('pointermove',mv,{passive:false});window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
}
function refreshInvScr(){
  if(!P)return;
  const cap=invCap(),n=P.inv.length;
  const capEl=$('invcap');if(capEl)capEl.textContent=n+'/'+cap;
  const tag=$('invtag');if(tag){tag.textContent=P.pack?'MOCHILA EQUIPADA':'SEM MOCHILA';tag.classList.toggle('no',!P.pack);}
  if(invSel>=n)invSel=n-1;
  const g=$('invgrid');if(!g)return;g.innerHTML='';
  for(let i=0;i<PACK_SLOTS;i++){
    const b=document.createElement('button');b.className='islot';
    if(i<MAX_SLOTS){b.classList.add('qb');}
    const locked=i>=cap;
    if(locked){b.classList.add('lock');b.innerHTML=pxIcon('lock',2);b.disabled=true;}
    else{
      const sl=P.inv[i];
      if(i<MAX_SLOTS)b.insertAdjacentHTML('beforeend','<span class="snum">'+(i+1)+'</span>');
      if(sl){
        b.insertAdjacentHTML('beforeend',pxFit(ITEMS[sl.t].e,32,28));
        if(sl.n>1)b.insertAdjacentHTML('beforeend','<span class="scnt">'+sl.n+'</span>');
        b.setAttribute('aria-label',ITEMS[sl.t].n);
      }
      if(i===invSel)b.classList.add('sel');
      if(sl&&P.hold&&sl.t===P.hold)b.classList.add('held');
      b.dataset.i=i;
      b.addEventListener('click',()=>{if(performance.now()<invDragEnd)return;aud();uiTap();invSel=sl?i:invSel;refreshInvScr();});
      if(sl)b.addEventListener('pointerdown',e=>invDragStart(e,i,b));
    }
    g.appendChild(b);
  }
  // arma e munição
  const eq=$('inveq');
  if(eq){
    const wk=P.weapon,w=WEAPONS[wk];
    const ammo=w&&w.bow?(P.arrows||0):(w&&w.firearm?P.ammo:null);
    const gear=(P.turban?'<span>VESTE</span><b>Turbante</b>':'');
    eq.innerHTML=gear+'<span>ARMA</span>'+(w?pxFit(WEAPON_ICON[wk]||wk,22,18):'')+'<b>'+(w?w.n:'Mãos')+'</b>'+(ammo!==null?'<span>'+(w&&w.bow?'FLECHAS':'MUNIÇÃO')+'</span><b>'+ammo+'</b>':'');
  }
  // detalhes
  const d=$('invdet');if(!d)return;
  const sl=P.inv[invSel];
  if(!sl){
    d.innerHTML='<div class="empty">'+(n?'Toque em um item para ver os detalhes.':'Nada por aqui ainda.')+'</div>'+
      (P.pack?'':'<div class="ds">Ache uma mochila nas casas ou fabrique uma (6 tecidos e 3 madeiras) para carregar 12 itens.</div>');
    return;
  }
  const it=ITEMS[sl.t];
  const usable=isFishItem(sl.t)||['food','water','cookedfish','meat','cookedmeat','corn','cookedcorn','potato','bakedpotato','melon','apple','berry','date','pricklypear','tomato','carrot','bandage','medkit'].includes(sl.t)||HOLDABLE(sl.t);
  d.innerHTML='<div class="ico">'+pxFit(it.e,48,44)+'</div><div class="nm">'+it.n.toUpperCase()+'</div><div class="qt">x'+sl.n+'</div><div class="ds">'+(IDESC[sl.t]||(FISH[it.fish]?'Peixe cru. Recupera '+FISH[it.fish].food+' de fome, melhor assar na fogueira (rende '+FISH[it.fish].yield+' '+(FISH[it.fish].yield>1?'porções':'porção')+').':''))+'</div>'+
    '<div class="ibtns"><button class="ibtn use" id="ibUse"'+(usable?'':' disabled')+'>'+(HOLDABLE(sl.t)?(P.hold===sl.t?'GUARDAR':'SEGURAR'):'USAR')+'</button><button class="ibtn" id="ibDrop">SOLTAR</button>'+(sl.n>1?'<button class="ibtn" id="ibAll">TUDO</button>':'')+'</div>';
  const ok=()=>performance.now()>=craftReadyAt;
  const bu=$('ibUse'),bd=$('ibDrop'),ba=$('ibAll');
  if(bu)bu.onclick=()=>{if(!ok())return;aud();const _sl=P.inv[invSel],_seg=!!(_sl&&HOLDABLE(_sl.t)&&P.hold!==_sl.t);useItem(invSel);if(_seg&&P.hold===_sl.t)closeCraft();}; // SEGURAR fecha a mochila; GUARDAR e USAR mantêm aberta
  if(bd)bd.onclick=()=>{if(!ok())return;aud();discardItem(invSel);};
  if(ba)ba.onclick=()=>{if(!ok())return;aud();const k=invSel,c=P.inv[k]?P.inv[k].n:0;for(let q=0;q<c&&q<40;q++)discardItem(k);};
}
on('bpack','click',e=>{e.preventDefault();aud();uiTap();openInv();});
on('invclose','click',()=>{uiTap();closeCraft();});
on('stashclose','click',()=>{uiTap();closeStash();});
on('stashall','click',()=>{stashTakeAll();});
on('stashdismantle','click',()=>{aud();stashDismantle();});


/* ============ CONTROLES ============ */
cv.addEventListener('pointerdown',e=>{
  aud();
  tryFullscreenFromGesture(); // MP: fullscreen só após gesto real do jogador
  if(state!=='play'||!P||P.inVehicle)return;
  e.preventDefault();
  const p=toCanvasXY(e);
  {const hit=MP.active?pingBadgeHit(p):null;if(hit){sendPing(hit);return;}}   // toque no botão do item: marca e NÃO inicia o joystick
  if(joy.id===null&&e.clientX<(dispW||W)*.58){
    joy.id=e.pointerId;joy.ox=joy.px=p.x;joy.oy=joy.py=p.y;joy.x=joy.y=0;joy.active=true;
    try{cv.setPointerCapture(e.pointerId);}catch(err){}
  }
});
cv.addEventListener('pointermove',e=>{
  if(e.pointerId!==joy.id)return;
  const p=toCanvasXY(e);
  const dx=p.x-joy.ox,dy=p.y-joy.oy,d=Math.hypot(dx,dy),m=Math.min(d,JR);
  joy.px=joy.ox+(d?dx/d*m:0);joy.py=joy.oy+(d?dy/d*m:0);
  const f=Math.min(1,d/JR*CFG.sens);
  joy.x=d?dx/d*f:0;joy.y=d?dy/d*f:0;
});
function joyEnd(e){if(e.pointerId===joy.id){joy.id=null;joy.active=false;joy.x=joy.y=0;}}
cv.addEventListener('pointerup',joyEnd);
cv.addEventListener('pointercancel',joyEnd);

function holdBtn(id,down,up){
  const b=$(id);if(!b)return;
  b.addEventListener('pointerdown',e=>{e.preventDefault();aud();tryFullscreenFromGesture();b.classList.add('on');down();});
  const end=()=>{b.classList.remove('on');if(up)up();};
  b.addEventListener('pointerup',end);
  b.addEventListener('pointercancel',end);
  b.addEventListener('pointerleave',end);
}
holdBtn('atk',()=>{atkHeld=true;attack();},()=>{atkHeld=false;});
holdBtn('run',()=>{sprintHeld=true;},()=>{sprintHeld=false;});
holdBtn('pick',()=>pickup());
holdBtn('tools',()=>cycleTool());
let hoeRep=null;   // segurar o botao de arar repete em linha enquanto anda
const buildNow=q=>{if(P&&FENCE_ICON[P.tool]){if(window.fenceBuild)fenceBuild(q);}else if(window.hoeTill)hoeTill(q);};
holdBtn('hoe',()=>{buildNow(false);clearInterval(hoeRep);hoeRep=setInterval(()=>{if(P&&FENCE_ICON[P.tool]&&!CELL_TOOLS[P.tool]&&fenceIntent().act==='REPLACE')return;buildNow(true);},260);},()=>{clearInterval(hoeRep);hoeRep=null;});
const swapBtn=$('swap');
let swapPressTimer=null,swapPressActive=false,swapLongTriggered=false,swapPressPointer=null;
function cancelSwapPress(){
  if(swapPressTimer!==null){clearTimeout(swapPressTimer);swapPressTimer=null;}
  swapPressActive=false;swapLongTriggered=false;swapPressPointer=null;
  if(swapBtn)swapBtn.classList.remove('on');
}
function endSwapPress(e){
  if(!swapPressActive||(swapPressPointer!==null&&e?.pointerId!==undefined&&e.pointerId!==swapPressPointer))return;
  if(swapPressTimer!==null){clearTimeout(swapPressTimer);swapPressTimer=null;}
  const wasLong=swapLongTriggered;
  cancelSwapPress();
  if(!wasLong&&state==='play'&&P&&!P.inVehicle)cycleWeapon();
}
if(swapBtn){
  swapBtn.addEventListener('pointerdown',e=>{
    if(state!=='play'||!P||P.inVehicle)return;
    e.preventDefault();e.stopPropagation();aud();
    if(swapPressActive)return;
    swapPressActive=true;swapLongTriggered=false;swapPressPointer=e.pointerId;swapBtn.classList.add('on');
    swapPressTimer=setTimeout(()=>{
      if(!swapPressActive||swapPressPointer!==e.pointerId)return;
      swapPressTimer=null;swapLongTriggered=true;openWeaponWheel();
    },420);
  });
  swapBtn.addEventListener('pointercancel',()=>cancelSwapPress());
}
document.addEventListener('pointerup',endSwapPress);
document.addEventListener('pointercancel',()=>{if(swapPressActive)cancelSwapPress();});
const weaponWheelRoot=$('weapon-wheel');
if(weaponWheelRoot){
  // Ignore the finger-up that opened the wheel (prevents instant close)
  weaponWheelRoot.addEventListener('pointerup',e=>{
    if(e.target!==weaponWheelRoot) return;
    if(performance.now()-weaponWheelOpenedAt<450) return;
    closeWeaponWheel();
  });
  weaponWheelRoot.addEventListener('click',e=>{
    if(e.target!==weaponWheelRoot) return;
    if(performance.now()-weaponWheelOpenedAt<450) return;
    closeWeaponWheel();
  });
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&weaponWheelOpen)closeWeaponWheel();});
const craftTabs=$('craft-tabs');if(craftTabs)craftTabs.addEventListener('click',e=>{const b=e.target.closest('[data-craft-filter]');if(!b)return;craftFilter=b.dataset.craftFilter;refreshCraft();});

function vehBtn(id,downVal,upVal){
  const b=$(id);if(!b)return;
  const dn=e=>{e.preventDefault();aud();b.classList.add('on');downVal();};
  const up=e=>{e.preventDefault();b.classList.remove('on');upVal();};
  b.addEventListener('pointerdown',dn);
  b.addEventListener('pointerup',up);
  b.addEventListener('pointercancel',up);
  b.addEventListener('pointerleave',up);
}
vehBtn('v-up',()=>touchGas=1,()=>touchGas=0);
vehBtn('v-down',()=>touchGas=-1,()=>touchGas=0);
vehBtn('v-left',()=>touchSteer=-1,()=>touchSteer=0);
vehBtn('v-right',()=>touchSteer=1,()=>touchSteer=0);
vehBtn('v-exit',()=>exitVehicle(),()=>{});

window.addEventListener('keyup',e=>{if(e.code==='Space')reelKey=false;});
window.addEventListener('keydown',e=>{
  if(state==='susto'){e.preventDefault();return;}   // susto do fantasma: nada de mapa, pausa ou ação por tecla
  // Chat open: only handle Enter/Escape for chat, don't steal game keys
  if(chatOpen){
    if(e.code==='Escape'){ e.preventDefault(); closeChat(); return; }
    if(e.code==='Enter'){ e.preventDefault(); sendChatMessage(); return; }
    return;
  }
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyW','KeyA','KeyS','KeyD'].includes(e.code))e.preventDefault();
  if(e.code==='KeyM'){ if(bigOpen)bigMapClose(); else bigMapOpen(); return; }
  if(bigOpen){ if(e.code==='Escape')bigMapClose(); return; }
  if((e.code==='KeyC'||e.code==='KeyI')&&state==='craft'){closeCraft();return;}
  if(e.code==='Escape'){
    if(weaponWheelOpen){closeWeaponWheel();return;}
    if(state==='craft'){closeCraft();return;}
    if(state==='play'){pause();return;}
    if(state==='pause'){resume();return;}
  }
  if(state!=='play')return;
  if(e.code==='Space'){reelKey=true;attack();}
  if(e.code==='KeyE')pickup();
  if(e.code==='KeyF')toggleFlash();
  if(e.code==='KeyQ')cycleWeapon();
  if(e.code==='KeyC')openCraft();
  if(e.code==='KeyI')openInv();
  if(e.code==='KeyR'){if(P.inv.length>0)discardItem(P.inv.length-1);else say('Inventário vazio');}
  if(e.code>='Digit1'&&e.code<='Digit6')useItem(+e.code.slice(5)-1);
  if(e.code==='KeyT'&&MP.active){ e.preventDefault(); openChat(); }
});
on('bchat','pointerup',e=>{e.preventDefault();e.stopPropagation();uiTap(); if(chatOpen) closeChat(); else openChat();});
on('bchat','pointerdown',e=>{e.preventDefault();e.stopPropagation();});
// tocar num balao de mensagem (aviso rapido no topo) abre o chat, como o botao de chat; o resto da area continua deixando o toque passar para o jogo
on('chat-msgs','pointerdown',e=>{if(e.target.closest&&e.target.closest('.chat-bubble')){e.preventDefault();e.stopPropagation();}});
on('chat-msgs','pointerup',e=>{if(!(e.target.closest&&e.target.closest('.chat-bubble')))return;e.preventDefault();e.stopPropagation();aud();if(!chatOpen)openChat();});
on('chat-send','click',e=>{e.preventDefault();sendChatMessage();});
on('chat-close','click',e=>{e.preventDefault();closeChat();});
on('chat-input','input',updateChatCount);
{
  const vv=window.visualViewport;
  if(vv){ vv.addEventListener('resize',fitChatPanel); vv.addEventListener('scroll',fitChatPanel); }
  window.addEventListener('resize',fitChatPanel);
  window.addEventListener('orientationchange',()=>setTimeout(fitChatPanel,200));
}
on('chat-input','keydown',e=>{
  if(e.key==='Enter'){ e.preventDefault(); sendChatMessage(); }
  if(e.key==='Escape'){ e.preventDefault(); closeChat(); }
});
window.addEventListener('contextmenu',e=>e.preventDefault());

function isFullscreen(){
  return !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
}
function updatePauseFSButton(){
  const btn=$('pauseFS');
  if(!btn) return;
  btn.textContent = (isFullscreen() || userWantsFS) ? 'SAIR DA TELA CHEIA' : 'TELA CHEIA';
}
let pauseReadyAt=0; // ignore button presses for a short time after opening pause (mobile touch bleed)
function pause(){
  if(state!=='play')return;
  if(window.placeCancel)placeCancel();
  closeWeaponWheel();
  closeChat();
  state='pause';atkHeld=false;sprintHeld=false;joy.id=null;joy.active=false;joy.x=joy.y=0;
  saveGame();
  pauseReadyAt=performance.now()+450; // prevent the same touch from hitting CONTINUAR
  updatePauseFSButton();
  const e=$('pausescr');if(e)e.classList.remove('hide');
}
function resume(){
  if(state!=='pause')return;
  if(performance.now()<pauseReadyAt) return; // still ignoring accidental tap
  const e=$('pausescr');if(e)e.classList.add('hide');state='play';
}
function exitFullscreen(){
  userWantsFS=false; // stop any auto re-entry
  try{
    if(document.exitFullscreen) document.exitFullscreen().catch(()=>{});
    else if(document.webkitExitFullscreen) document.webkitExitFullscreen();
    else if(document.msExitFullscreen) document.msExitFullscreen();
    // Keep landscape lock during match; unlock only when leaving to menu
  }catch(e){}
}
function quitToMenu(){
  saveGame();guestSave();
  closeWeaponWheel();
  closeChat();
  setChatButtonVisible(false);
  const cm=$('chat-msgs'); if(cm) cm.innerHTML=''; resetChatHistory();
  // E1: clear vehicle state + restore on-foot HUD before leaving
  if(P){ P.inVehicle=null; }
  restoreWalkHUD();
  if(matchMedia('(pointer:coarse)').matches && CFG.fullscreen){
    userWantsFS=true; // celular: o jogo inteiro fica em paisagem, inclusive o menu
  }else{
    userWantsFS=false;
    try{
      if(document.exitFullscreen) document.exitFullscreen().catch(()=>{});
      else if(document.webkitExitFullscreen) document.webkitExitFullscreen();
      else if(document.msExitFullscreen) document.msExitFullscreen();
      if(screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
    }catch(e){}
  }
  showScreen('menu');$('hud').classList.add('hide');state='menu';
  setAmbient(0);setRain(false);document.body.classList.remove('nohud','nomap');
  try{observerReset();}catch(e){}   // o zumbido do Observador para ao voltar ao menu
  if(MP.peer){try{MP.peer.destroy();}catch(e){}}
  MP.peer=null;MP.conn=null;MP.active=false;MP.connected=false;MP.isHost=false;MP.roomCode='';MP.myId=null;MP.syncT=0;
  mpResetReconnect();
  remotePlayers={};nextZombieNetId=1;
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#0b100b';ctx.fillRect(0,0,W,H);
}
/* tela de carregamento: mostra o aviso, dá tempo de pintar e só então gera o mundo (a geração trava a tela por um instante) */
function loadingRun(fn,msg){
  const el=$('loading');
  if(!el){fn();return;}
  $('loadMsg').textContent=msg||'GERANDO O MUNDO...';
  el.classList.remove('hide');
  requestAnimationFrame(()=>setTimeout(()=>{
    try{fn();}catch(e){console.error('[loading]',e);}
    finally{el.classList.add('hide');}
  },60));
}
function startGame(){
  aud();bigMapClose();WP=null;
  closeChat();
  setChatButtonVisible(false);
  const cm=$('chat-msgs'); if(cm) cm.innerHTML=''; resetChatHistory();
  // E4: respect "Tela cheia ao jogar" config
  if(CFG.fullscreen&&!KBM){
    userWantsFS=true;
    requestFullscreenLandscape(true);
  } else {
    userWantsFS=false;
  }
  showScreen(null);
  $('hud').classList.remove('hide');
  restoreWalkHUD();
  newGame();
}
on('again','click',()=>{
  if(MP.active){quitToMenu();return;}
  showScreen(null);const d=$('deadscr');if(d)d.classList.add('hide');
  loadingRun(()=>startGame(),'GERANDO O MUNDO...');
});
on('btnRespawn','click',()=>{
  aud();
  respawnPlayer();
});
on('resume','click',e=>{e.preventDefault();e.stopPropagation();resume();});
on('pauseFS','click',e=>{
  e.preventDefault();e.stopPropagation();
  if(performance.now()<pauseReadyAt) return;
  aud();
  if(isFullscreen() || userWantsFS){
    // Explicitly leave fullscreen — will NOT auto-return
    exitFullscreen();
  } else {
    userWantsFS=true;
    requestFullscreenLandscape(true);
  }
  setTimeout(updatePauseFSButton, 200);
  setTimeout(updatePauseFSButton, 600);
});
on('quitmenu','click',e=>{
  e.preventDefault();e.stopPropagation();
  if(performance.now()<pauseReadyAt) return;
  quitToMenu();
});
// Use pointerup so the finger is already lifted when the pause menu appears (avoids accidental CONTINUAR)
on('bpause','pointerup',e=>{e.preventDefault();e.stopPropagation();uiTap();pause();});
/* lanterna: liga e desliga (botao pequeno abaixo de pausa e fabricar, ou a tecla F) */
function toggleFlash(){
  if(!P||!P.torch||P.dead||state!=='play')return;
  if(window.placeCancel)placeCancel();
  P.flashOn=!P.flashOn;beep(P.flashOn?900:520,.05,'square',.04);updateFlashBtn();
}
function updateFlashBtn(){
  const b=$('bflash');if(!b)return;
  const show=!!(P&&P.torch)&&!P.dead;
  b.classList.toggle('hide',!show);
  b.classList.toggle('on',show&&!!P.flashOn);
  b.setAttribute('aria-pressed',show&&P.flashOn?'true':'false');
  b.setAttribute('aria-label',P&&P.flashOn?'Desligar lanterna':'Ligar lanterna');
}
on('bflash','pointerdown',e=>{e.preventDefault();e.stopPropagation();});
on('bflash','pointerup',e=>{e.preventDefault();e.stopPropagation();aud();toggleFlash();});
on('bpause','pointerdown',e=>{e.preventDefault();e.stopPropagation();});
on('mm','pointerdown',e=>{e.preventDefault();e.stopPropagation();});
on('mm','pointerup',e=>{e.preventDefault();e.stopPropagation();uiTap();bigMapOpen();});
on('bigmap','pointerup',e=>{e.preventDefault();e.stopPropagation();const id=e.target&&e.target.id,cl=e.target&&e.target.classList;if(id==='bigmap'||id==='bmx'||(cl&&cl.contains('bmbox'))){if(id==='bmx')uiTap();bigMapClose();}});
on('bmzin','click',e=>{e.stopPropagation();bmZoomAt(1.6);});
on('bmzout','click',e=>{e.stopPropagation();bmZoomAt(1/1.6);});
on('bmctr','click',e=>{e.stopPropagation();if(P){bigV.cx=P.x;bigV.cy=P.y;bmGeom();bigMapDraw();}});
on('bcraft','pointerdown',e=>{e.preventDefault();uiTap();openCraft();});
/* pausa de um jogador so: o AudioContext inteiro fica suspenso (sons soltos, vozes de bicho, musica); volta ao continuar. No multiplayer o jogo segue, entao nao suspende. */
let audPausado=false,audPausaT=0;
function audioPausa(){
  try{
    const quer=state==='pause'&&!MP.active&&!document.hidden;
    if(!quer)audPausaT=0;
    else if(!audPausaT)audPausaT=performance.now();   // espera ~1,6 s: chuva, vento e motores terminam o fade de saida antes de congelar
    if(quer&&AC&&AC.state==='running'&&performance.now()-audPausaT>1600){AC.suspend();audPausado=true;}
    else if(!quer&&audPausado){audPausado=false;if(AC&&AC.state==='suspended'&&!document.hidden)AC.resume();}
  }catch(e){}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play'&&!MP.active)pause();});
{
  try{migrateSaves();refreshContinue();}catch(e){}
  const b=LSget();
  try{
    const savedName=localStorage.getItem('minisurv_name');
    if(savedName){
      const hn=$('hostName');if(hn)hn.value=savedName.slice(0,12);
      const jn=$('joinName');if(jn)jn.value=savedName.slice(0,12);
    }
  }catch(e){}
}

/* ============ FRAME LOOP ============ */
let last=0;
let lastFrameTs=0;
/* Contador de FPS (CONFIGURACOES > Mostrar FPS): media dos ultimos 0,5 s, so com o jogo rodando */
const FPSH={n:0,t0:0,el:null};
function fpsTick(ts){
  const el=FPSH.el||(FPSH.el=document.getElementById('fpsHud'));if(!el)return;
  if(!CFG.showFps){if(!el.classList.contains('hide'))el.classList.add('hide');FPSH.n=0;return;}
  if(!FPSH.t0)FPSH.t0=ts;FPSH.n++;
  if(ts-FPSH.t0>=500){el.textContent=Math.round(FPSH.n*1000/(ts-FPSH.t0))+' FPS';el.classList.remove('hide');FPSH.n=0;FPSH.t0=ts;}
}
function frame(ts){
  requestAnimationFrame(frame);
  // Aba/app em segundo plano: não gasta CPU
  if(document.hidden){ last=ts; lastFrameTs=ts; return; }
  // Menu / telas de UI: zero update/render do mundo
  const inGame=state==='play'||state==='craft'||state==='pause'||state==='dead'||state==='susto';
  if(!inGame || !P){ last=ts; lastFrameTs=ts; if(FPSH.el)FPSH.el.classList.add('hide'); FPSH.t0=0; if(window.contAtivos)contAtivos(false); return; }
  // Limite de FPS escolhido nas configurações (30, 60 ou máximo = taxa da tela)
  const minMs=1000/perf().targetFps;
  if(lastFrameTs && (ts-lastFrameTs)<minMs*0.9) return;
  const dt=Math.min(.05,((ts-last)/1000)||0.016);
  last=ts;
  lastFrameTs=ts;
  // E5: MP continua simulando em pause/craft/dead
  if(MP.active&&MP.reconnecting){ /* pausado até reconectar */ }
  else if(state==='play' || (MP.active && !MP.gameOver && (state==='craft' || state==='dead' || state==='pause' || state==='susto' || state==='reward'))){ if(window.contAtivos)contAtivos(true); update(dt); }
  else if(window.contAtivos)contAtivos(false);   // pausa, craft, morte, susto: o update() nao roda, entao motor e fogueira (js/57) precisam ser calados aqui
  render();
  audioPausa();
  fpsTick(ts);
  if((state==='play'||state==='reward')&&(!MP.active||(MP.isHost&&MP.gameStarted))&&P&&!P.dead){ saveT+=dt; if(saveT>=SAVE_EVERY){ saveT=0; saveGame(); } }
  else if((state==='play'||state==='reward')&&MP.active&&!MP.isHost&&MP.gameStarted&&P&&!P.dead){ saveT+=dt; if(saveT>=SAVE_EVERY){ saveT=0; guestSave(); } }   // convidado: guarda o que conquistou, por mundo
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    try{ if(AC && AC.state==='running') AC.suspend(); }catch(e){}
  } else {
    try{ if(AC && AC.state==='suspended') AC.resume(); }catch(e){}
    last=performance.now(); lastFrameTs=0;
    try{ hostCheckRoomAlive(); }catch(e){}
    // Voltou de segundo plano: dá 4s de folga pro canal reagir; se a conexão já morreu, reconecta na hora
    if(MP.active&&MP.gameStarted&&!MP.reconnecting){ MP.lastRecv=performance.now(); if(!MP.conn||!MP.conn.open) mpConnectionLost(); }
  }
});
requestAnimationFrame(frame);
