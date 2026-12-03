/* ============ PROGRESSAO (etapa 1): pontos de experiencia e habilidades que sobem usando ============
   Quatro habilidades (Coleta, Combate, Oficio, Exploracao), cada uma com nivel de 0 a 10. So coisa boa: bonus pequenos, nenhuma punicao.
   - A progressao e POR PARTIDA: fica em P.prog (entra no save da partida e some ao comecar outro mapa). Nada vai para o aparelho fora do save.
   - No multiplayer cada jogador tem a sua (cada um e o P dele); o anfitriao nao decide pelo outro e nada trafega pela rede.
   - O XP nasce na ORIGEM (arvore derrubada, pedra quebrada, morte, fabricar...), nunca em "pegar item": soltar e repegar nao rende nada.
   - Ganchos no resto do jogo (uma linha cada): track() em 15, damageZ em 10, damageAnimal em 09, arvore e pedra em 11, craft em 12,
     placement em 42, abrir bau em 08, gasto de folego em 11. Todo bonus e ZERO no nivel 0, entao o jogo so muda depois de subir de nivel.
   - TODOS os numeros ficam na tabela TAB logo abaixo: e so mexer ali para balancear. */
(function(){
const TAB={
  nivelMax:10,
  /* XP total para ALCANCAR cada nivel (indice = nivel). Partida curta: o 1o nivel sai em poucos golpes, o 10o pede alguns dias de jogo */
  xpNivel:[0,10,25,45,75,115,170,240,330,450,600],
  passoMetros:300,               // exploracao: 1 XP a cada tantos pixels andados
  pesoVeiculo:.35,               // andar de carro rende menos que a pe
  /* bonus por NIVEL (somam: nivel 5 = 5x) */
  bonus:{coleta:.04,combate:.04,oficio:.04,exploracao:.04},
  /* XP por acontecimento: [habilidade, XP]. n (quantidade) multiplica ate 'nMax' vezes */
  nMax:5,
  ev:{
    arvore:['coleta',4], pedra:['coleta',5], harvest:['coleta',3], fish:['coleta',4],
    killAnimal:['combate',3],
    craft:['oficio',4], cook:['oficio',2],
    bau:['exploracao',4], predio:['exploracao',3], temple:['exploracao',25], expedition:['exploracao',25], dayAdv:['exploracao',10]
  },
  /* XP por zumbi morto (pelo tipo; 'def' vale para os demais). 0 e 1 sao os comuns, 3 o Chefe, 9 o Yeti */
  morto:{0:2,1:2,3:20,9:20,def:4},
  /* ETAPA 2: nivel de OFICIO que libera cada receita no crafting (campo 'out' de RECIPES; o que nao esta aqui e livre desde o nivel 0).
     So vale para FABRICAR: item achado no chao, bau ou loot continua funcionando em qualquer nivel.
     Ritmo: Oficio so rende XP ao fabricar (4) e cozinhar (2), e quase toda receita so se fabrica uma vez. Por isso cada nivel libera varias
     receitas de uma vez e o nivel 0 ja deixa o essencial (picareta, machado, taco, bandagem, fogueira): ninguem fica sem o que fabricar para subir.
     Os niveis 4 a 10 so dao o bonus de economia; para liberar mais coisa depois (missoes, etapa 3) e so acrescentar aqui. */
  receitas:{
    hoe:1, fence:1, floor:1, log:1, fishingrod:1,
    wall:2, door:2, gate:2, spear:2, bow:2, arrows:2, mattress:2, backpack:2, stash:2,
    roof:3, tent:3, well:3, greenhouse:3
  },
  /* ETAPA 3: XP SILENCIOSO ao concluir uma missao comum (js/15), na habilidade que combina com o tipo da missao. [habilidade, XP] */
  missaoXp:{
    kill:['combate',6], killAnimal:['combate',6],
    fish:['coleta',6],
    craft:['oficio',6], campfire:['oficio',6], cook:['oficio',6], use_bandage:['oficio',4],
    dayAdv:['exploracao',8]
  },
  /* ETAPA 3: MISSAO PRINCIPAL = cadeia de marcos por mapa, um de cada vez, na ordem. Cada marco conta SO os acontecimentos do proprio jogador
     e SO os de ORIGEM (arvore, pedra, kill, craft, campfire, dayAdv...): nunca get_*, senao soltar e repegar item completaria o marco. Recompensa (qualquer combinacao):
       xp:[habilidade,n] (silencioso), item:[tipo,n], rec:'out' (libera a receita ANTES do nivel de Oficio).
     O ultimo marco de cada mapa e certo de existir (nada de depender do Chefe, que so nasce a partir do dia 8 e por sorteio);
     templo (deserto) e expedicao (neve) ficam por ultimo, para ninguem travar a cadeia sem achar o lugar. */
  marcos:{
    forest:[
      {ev:'campfire',n:1,  rec:{xp:['oficio',10]}},
      {ev:'arvore',n:4,   rec:{item:['bandage',2]}},
      {ev:'craft',n:4,     rec:{rec:'bow'}},
      {ev:'dayAdv',n:1,    rec:{xp:['exploracao',15]}},
      {ev:'kill',n:15,     rec:{item:['medkit',1],xp:['combate',20]}}
    ],
    snow:[
      {ev:'campfire',n:1,  rec:{xp:['oficio',10]}},
      {ev:'arvore',n:4,   rec:{item:['cloth',3]}},
      {ev:'craft',n:4,     rec:{rec:'greenhouse'}},
      {ev:'dayAdv',n:2,    rec:{xp:['exploracao',15]}},
      {ev:'expedition',n:1,rec:{item:['medkit',1],xp:['exploracao',25]}}
    ],
    desert:[
      {ev:'campfire',n:1,  rec:{xp:['oficio',10]}},
      {ev:'pedra',n:3,    rec:{item:['water',2]}},
      {ev:'craft',n:4,     rec:{rec:'well'}},
      {ev:'dayAdv',n:2,    rec:{xp:['coleta',15]}},
      {ev:'temple',n:1,    rec:{item:['medkit',1],xp:['exploracao',25]}}
    ],
    city:[
      {ev:'campfire',n:1,  rec:{xp:['oficio',10]}},
      {ev:'kill',n:8,      rec:{item:['bandage',2]}},
      {ev:'craft',n:4,     rec:{rec:'backpack'}},
      {ev:'dayAdv',n:2,    rec:{xp:['exploracao',15]}},
      {ev:'kill',n:25,     rec:{item:['medkit',1],xp:['combate',20]}}
    ]
  },
  marcoTxt:{temple:'Abra o baú do templo',expedition:'Abra o baú da expedição',campfire:'Acenda uma fogueira'},
  marcoN:{arvore:n=>'Derrube '+n+' árvores',pedra:n=>'Quebre '+n+' pedras'},
  skills:[
    {id:'coleta',    nome:'COLETA',     cor:'#8DA568',ic:'axe',   bonus:n=>'Madeira e pedra extra: '+Math.round(n*TAB.bonus.coleta*100)+'%'},
    {id:'combate',   nome:'COMBATE',    cor:'#d9785c',ic:'c_atk', bonus:n=>'Dano: +'+Math.round(n*TAB.bonus.combate*100)+'%'},
    {id:'oficio',    nome:'OFÍCIO',     cor:'#C79A54',ic:'hammer',bonus:n=>'Economiza material: '+Math.round(n*TAB.bonus.oficio*100)+'%'},
    {id:'exploracao',nome:'EXPLORAÇÃO', cor:'#6fa8dc',ic:'c_run', bonus:n=>'Fôlego ao correr: -'+Math.round(n*TAB.bonus.exploracao*100)+'%'}
  ]
};
const IDS=TAB.skills.map(s=>s.id),SKI={};TAB.skills.forEach(s=>SKI[s.id]=s);
const XMAX=TAB.xpNivel[TAB.nivelMax];

/* ---- estado: P.prog = {coleta:xp, combate:xp, oficio:xp, exploracao:xp, dica:0|1}. Save antigo nao tem: nasce zerado ---- */
function est(){
  if(typeof P==='undefined'||!P)return null;
  let p=P.prog;
  if(!p||typeof p!=='object'||Array.isArray(p))p=P.prog={};
  for(const id of IDS){const v=+p[id];p[id]=Number.isFinite(v)&&v>0?Math.min(XMAX,v):0;}
  /* etapa 3: m = marco atual, mp = andamento dele, lib = receitas adiantadas por marco. Save antigo nao tem: nasce zerado */
  const L=lista().length,m=+p.m,mp=+p.mp;
  p.m=Number.isFinite(m)&&m>0?Math.min(L,m|0):0;
  p.mp=Number.isFinite(mp)&&mp>0?Math.min(9999,mp|0):0;
  p.lib=Array.isArray(p.lib)?p.lib.filter((o,i,a)=>typeof o==='string'&&TAB.receitas[o]&&a.indexOf(o)===i).slice(0,30):[];
  return p;
}
/* nivel, XP dentro do nivel e fracao ate o proximo */
function nivelDe(xp){
  let n=0;
  for(let i=1;i<=TAB.nivelMax;i++)if(xp>=TAB.xpNivel[i])n=i;
  if(n>=TAB.nivelMax)return {n,max:true,frac:1,dentro:0,falta:0};
  const a=TAB.xpNivel[n],b=TAB.xpNivel[n+1];
  return {n,max:false,frac:(xp-a)/(b-a),dentro:xp-a,falta:b-a};
}
function nivel(id){const p=est();return p&&IDS.indexOf(id)>=0?nivelDe(p[id]).n:0;}

/* ---- ganhar XP ---- */
function add(id,n){
  const p=est();if(!p||!(n>0)||IDS.indexOf(id)<0)return;
  if(P.dead)return;
  const antes=nivelDe(p[id]).n;
  p[id]=Math.round(Math.min(XMAX,p[id]+n)*100)/100;
  const dep=nivelDe(p[id]);
  if(dep.n>antes)subiu();
}
/* sem aviso nenhum durante o jogo: o progresso so aparece na tela HABILIDADES. Ao subir de nivel acende um pontinho no botao, que apaga ao abrir a tela */
function subiu(){
  const bt=document.getElementById('bskills');if(bt&&!aberto())bt.classList.add('novo');
  if(aberto())desenhar();
}
/* acontecimento do jogo (nomes de TAB.ev, os mesmos do track() das missoes). n = quantas vezes */
function ev(nome,n){
  try{marcoEv(nome,n);}catch(x){}
  const e=TAB.ev[nome];if(!e)return;
  add(e[0],e[1]*Math.min(TAB.nMax,Math.max(1,n||1)));
}
function kill(z){
  const k=z?(z.kind|0):0,g=TAB.morto[k]!==undefined?TAB.morto[k]:TAB.morto.def;
  add('combate',g);
}

/* ---- bonus (todos neutros no nivel 0) ---- */
function dmgMul(){return 1+nivel('combate')*TAB.bonus.combate;}
function stamMul(){return 1-nivel('exploracao')*TAB.bonus.exploracao;}
/* Coleta: 1 madeira ou pedra a mais (so sorteia quando ha nivel, para nao mexer na sequencia de sorteios de quem esta no nivel 0) */
function extra(){
  const ch=nivel('coleta')*TAB.bonus.coleta;
  return ch>0&&Math.random()<ch?1:0;
}
/* Oficio: devolve o custo da receita, as vezes 1 material a menos (so de quem custa 2 ou mais, para nada sair de graca) */
function custo(r){
  const ch=nivel('oficio')*TAB.bonus.oficio;
  if(!(ch>0))return r.need;
  const ks=Object.keys(r.need).filter(k=>r.need[k]>=2);
  if(!ks.length||Math.random()>=ch)return r.need;
  const k=ks[Math.floor(Math.random()*ks.length)],c=Object.assign({},r.need);c[k]--;
  try{say('Economizou 1 '+((ITEMS[k]&&ITEMS[k].n)||k));}catch(e){}
  return c;
}

/* ---- Oficio libera receitas (etapa 2) ---- */
/* nivel de Oficio que ainda falta para fabricar a receita; 0 = livre (ja liberada ou sem exigencia) */
function travada(r){
  const n=(r&&TAB.receitas[r.out])|0;
  if(n>nivel('oficio')){const p=est();if(p&&p.lib.indexOf(r.out)>=0)return 0;return n;}   // marco concluido pode adiantar a receita
  return 0;
}
/* o jogador ja tem o item (nao aparece no crafting, entao nao entra no "proximo desbloqueio") */
function jaTem(out){
  try{
    if(typeof BUILD_TOOLS!=='undefined'&&BUILD_TOOLS.includes(out))return toolList().includes(out);
    if(out==='bow')return !!(P.firearms&&P.firearms.bow);
    if(out==='backpack')return !!P.pack;
    return (P.meleeWeapons||[]).includes(out)||P.melee===out;
  }catch(e){return false;}
}
/* receitas que o proximo nivel de Oficio libera NESTE mapa (a vara so em mapa com lago, a estufa so na neve) */
function proxima(){
  const atual=nivel('oficio');let alvo=0;const por={};
  for(const r of RECIPES){
    const n=TAB.receitas[r.out]|0;if(n<=atual)continue;
    if(r.lake&&typeof mapHasLake==='function'&&!mapHasLake())continue;
    if(r.out==='greenhouse'&&typeof GREENHOUSE_OK==='function'&&!GREENHOUSE_OK())continue;
    if(jaTem(r.out)||travada(r)===0)continue;
    (por[n]=por[n]||[]).push(r.label.replace(/\s*\(.*\)/,''));
    if(!alvo||n<alvo)alvo=n;
  }
  return alvo?{n:alvo,nomes:por[alvo]}:null;
}
function linhaProxima(){
  const x=proxima();if(!x)return '';
  const nm=x.nomes.length>3?x.nomes.slice(0,3).join(', ')+'...':x.nomes.join(', ');
  return 'Nível '+x.n+' libera: '+nm;
}

/* ---- missao principal: marcos por mapa (etapa 3) ---- */
function lista(){return TAB.marcos[typeof selectedMap!=='undefined'?selectedMap:'forest']||TAB.marcos.forest;}
function txtMarco(m){
  if(TAB.marcoTxt[m.ev]&&m.n===1)return TAB.marcoTxt[m.ev];
  if(TAB.marcoN[m.ev])return TAB.marcoN[m.ev](m.n);
  const d=(typeof MS_DEF!=='undefined')&&MS_DEF[m.ev];
  return d?d.txt(m.n):m.ev+' '+m.n;
}
/* marco atual para a HUD: {text, prog, target} ou null quando a cadeia acabou */
function marco(){
  const p=est();if(!p)return null;
  const l=lista(),m=l[p.m];if(!m)return null;
  return {text:txtMarco(m),prog:Math.min(m.n,p.mp),target:m.n};
}
function darRecompensa(rc){
  const nomes=[];
  if(rc.xp)add(rc.xp[0],rc.xp[1]);   // silencioso: nao aparece no aviso
  if(rc.item){
    const t=rc.item[0],q=rc.item[1];
    let ok=false;try{ok=addItem(t,q);}catch(e){}
    if(!ok){   // inventario cheio: cai no chao ao lado, como o conteudo de um bau
      try{for(let i=0;i<q;i++){const x=P.x+((i%2)?10:-10),y=P.y+14;items.push({t:t,x:x,y:y});if(MP.active)sendEvt('itemAdded',{t:t,x:x,y:y});}}catch(e){}
    }
    nomes.push((q>1?q+' ':'')+((ITEMS[t]&&ITEMS[t].n)||t));
  }
  if(rc.rec){
    const p=est();if(p&&p.lib.indexOf(rc.rec)<0)p.lib.push(rc.rec);
    const r=RECIPES.find(q=>q.out===rc.rec);nomes.push('receita '+(r?r.label:rc.rec));
  }
  return nomes;
}
/* chamado pelo track() (js/15) a cada acontecimento do proprio jogador */
function marcoEv(nome,n){
  if(/^get_/.test(nome))return;   // pegar item nunca conta
  const p=est();if(!p||P.dead)return;
  const m=lista()[p.m];if(!m||m.ev!==nome)return;
  p.mp=Math.min(m.n,p.mp+Math.max(1,n|0));
  if(p.mp>=m.n){
    const txt=txtMarco(m),nomes=darRecompensa(m.rec||{});
    p.m++;p.mp=0;
    try{toast('Marco concluído: '+txt+(nomes.length?' · Ganhou: '+nomes.join(', '):''));achChime(true);}catch(e){}
    subiu();
  }
  try{if(typeof msRender==='function')msRender();}catch(e){}
}
/* missao comum concluida (js/15 msAdd): XP silencioso na habilidade do tipo */
function missao(nome){if(/^get_/.test(nome))return;const e=TAB.missaoXp[nome];if(e)add(e[0],e[1]);}

/* ---- a cada quadro: exploracao (distancia andada, predio novo) e o tempo da barrinha ---- */
let lastP=null,lx=0,ly=0,acc=0;const vis=new Set();
function tick(dt){
  if(typeof P==='undefined'||!P)return;
  if(lastP!==P){lastP=P;lx=P.x;ly=P.y;acc=0;vis.clear();}
  const d=Math.hypot(P.x-lx,P.y-ly);lx=P.x;ly=P.y;
  if(d>0&&d<60&&!P.dead&&!P.sleeping){
    acc+=d*(P.inVehicle?TAB.pesoVeiculo:1);
    if(acc>=TAB.passoMetros){const n=Math.floor(acc/TAB.passoMetros);acc-=n*TAB.passoMetros;add('exploracao',n);}
  }
  const b=P.inside;
  if(b&&Number.isFinite(b.x)){const k=((b.x|0)+','+(b.y|0));if(!vis.has(k)){vis.add(k);ev('predio');}}
}

/* ---- tela HABILIDADES (abre pelo botao do canto) ---- */
function aberto(){const e=document.getElementById('skillscr');return !!e&&!e.classList.contains('hide');}
function desenhar(){
  const l=document.getElementById('skList');if(!l)return;
  const p=est();if(!p)return;
  l.innerHTML=TAB.skills.map(s=>{
    const v=nivelDe(p[s.id]);
    const ic=(typeof pxIcon==='function')?pxIcon(s.ic,2):'';
    return '<div class="sk-row" data-sk="'+s.id+'"><div class="ic" style="border-color:'+s.cor+'">'+ic+'</div><div class="tx">'
      +'<div class="nm" style="color:'+s.cor+'">'+s.nome+' <b>'+(v.max?'MÁX':'NÍVEL '+v.n)+'</b></div>'
      +'<div class="ds">'+s.bonus(v.n)+'</div>'
      +(s.id==='oficio'&&linhaProxima()?'<div class="nx">'+linhaProxima()+'</div>':'')
      +'<div class="pb"><i style="width:'+(v.frac*100).toFixed(1)+'%;background:'+s.cor+'"></i></div>'
      +(v.max?'':'<div class="cnt">'+Math.floor(v.dentro)+' / '+v.falta+'</div>')+'</div></div>';
  }).join('');
}
/* aberta pelo botao do canto da HUD: o jogo para (state 'craft', igual ao inventario) e volta a rodar ao fechar. */
let deHud=false;
function abrir(daHud){
  if(typeof P==='undefined'||!P)return;
  if(daHud===true){
    if(window.placeCancel&&state==='play')placeCancel();
    if(state!=='play'||P.dead)return;
    state='craft';deHud=true;
  }
  desenhar();
  const bn=document.getElementById('bskills');if(bn)bn.classList.remove('novo');
  const e=document.getElementById('skillscr');if(e){e.classList.remove('hide');const l=document.getElementById('skList');if(l)l.scrollTop=0;}
}
function fechar(){
  const e=document.getElementById('skillscr');if(e)e.classList.add('hide');
  if(deHud){deHud=false;if(state==='craft')state='play';}
}
{
  /* icone do botao: barras que sobem */
  PXG.skills=['......YY.','......YY.','...WW.YY.','...WW.YY.','WW.WW.YY.','WW.WW.YY.','WW.WW.YY.','WWWWWWWWW'];
  const bt=document.getElementById('bskills');if(bt&&typeof hydratePx==='function')hydratePx(bt.parentNode);
  const tap=()=>{try{uiTap();}catch(e){}};
  if(bt)bt.addEventListener('click',()=>{if(aberto())return;tap();abrir(true);});
  const c=document.getElementById('skClose');if(c)c.addEventListener('click',()=>{tap();fechar();});
  /* teclado: ESC, Enter ou Espaco fecham so a tela de habilidades (antes do resto do jogo ver a tecla) */
  window.addEventListener('keydown',e=>{
    if(!aberto())return;
    if(e.code==='Escape'||e.code==='Enter'||e.code==='Space'){e.preventDefault();e.stopImmediatePropagation();fechar();}
  },true);
}

window.PROG={TAB,nivel,nivelDe,xp:add,ev,kill,dmgMul,stamMul,extra,custo,travada,proxima,marco,marcoEv,missao,tick,abrir,fechar,aberto,estado:est};
})();
