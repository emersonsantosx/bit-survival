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
  skills:[
    {id:'coleta',    nome:'COLETA',     cor:'#8DA568',ic:'axe',   ganha:'Derrubar árvores, quebrar pedras, colher e pescar',
      bonus:n=>'Chance de 1 madeira ou pedra a mais: '+Math.round(n*TAB.bonus.coleta*100)+'%'},
    {id:'combate',   nome:'COMBATE',    cor:'#d9785c',ic:'c_atk', ganha:'Derrotar zumbis e caçar animais',
      bonus:n=>'Dano das armas: +'+Math.round(n*TAB.bonus.combate*100)+'%'},
    {id:'oficio',    nome:'OFÍCIO',     cor:'#C79A54',ic:'hammer',ganha:'Fabricar, construir e cozinhar',
      bonus:n=>'Chance de economizar 1 material ao fabricar: '+Math.round(n*TAB.bonus.oficio*100)+'%'},
    {id:'exploracao',nome:'EXPLORAÇÃO', cor:'#6fa8dc',ic:'c_run', ganha:'Andar pelo mapa, abrir baús, entrar em prédios e sobreviver aos dias',
      bonus:n=>'Gasto de fôlego ao correr: -'+Math.round(n*TAB.bonus.exploracao*100)+'%'}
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

/* ---- aviso de XP no toast do jogo (o mesmo de cima da tela). Ganhos seguidos da mesma habilidade somam no aviso que esta na tela;
   se outro aviso do jogo estiver na tela, o de XP espera a vez (nao atropela "Chegue mais perto", "Inventario cheio"...) ---- */
let tId=null,tAcc=0,tTxt='';
function avisar(id,ganho){
  const el=document.getElementById('toast');if(!el||typeof toast!=='function')return;
  const meu=el.classList.contains('show')&&el.textContent===tTxt;
  if(el.classList.contains('show')&&!meu)return;
  if(!meu||tId!==id)tAcc=0;
  tId=id;tAcc+=ganho;
  const p=est(),s=SKI[id],v=nivelDe(p[id]);
  tTxt=s.nome+' +'+Math.round(tAcc)+' XP · '+(v.max?'MÁX':Math.floor(v.dentro)+'/'+v.falta);
  toast(tTxt);
}

/* ---- ganhar XP ---- */
function add(id,n){
  const p=est();if(!p||!(n>0)||IDS.indexOf(id)<0)return;
  if(P.dead)return;
  const antes=nivelDe(p[id]).n;
  p[id]=Math.round(Math.min(XMAX,p[id]+n)*100)/100;
  const dep=nivelDe(p[id]);
  if(dep.n>antes)subiu(id,dep.n);else avisar(id,n);
}
function subiu(id,n){
  const s=SKI[id];
  tTxt=s.nome+' nível '+n+(n>=TAB.nivelMax?' (máximo)':'')+'!';tId=null;tAcc=0;
  try{toast(tTxt);}catch(e){}   // subir de nivel sempre aparece
  try{say(s.nome+'\nnível '+n+(n>=TAB.nivelMax?' máx':''));}catch(e){}
  try{achChime(true);}catch(e){}
  const p=est();
  if(aberto())desenhar();
}
/* acontecimento do jogo (nomes de TAB.ev, os mesmos do track() das missoes). n = quantas vezes */
function ev(nome,n){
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

/* ---- tela HABILIDADES (abre pelo inventario) ---- */
function aberto(){const e=document.getElementById('skillscr');return !!e&&!e.classList.contains('hide');}
function desenhar(){
  const l=document.getElementById('skList');if(!l)return;
  const p=est();if(!p)return;
  l.innerHTML=TAB.skills.map(s=>{
    const v=nivelDe(p[s.id]);
    const prox=v.max?'Nível máximo':'Próximo nível: '+s.bonus(v.n+1).replace(/^[^:]*: /,'');
    const ic=(typeof pxIcon==='function')?pxIcon(s.ic,2):'';
    return '<div class="sk-row" data-sk="'+s.id+'"><div class="ic" style="border-color:'+s.cor+'">'+ic+'</div><div class="tx">'
      +'<div class="nm" style="color:'+s.cor+'">'+s.nome+' <b>'+(v.max?'MÁX':'NÍVEL '+v.n)+'</b></div>'
      +'<div class="ds">'+s.bonus(v.n)+'</div>'
      +'<div class="pb"><i style="width:'+(v.frac*100).toFixed(1)+'%;background:'+s.cor+'"></i></div>'
      +'<div class="cnt">'+(v.max?'COMPLETO':Math.floor(v.dentro)+' / '+v.falta+' XP · '+prox)+'</div>'
      +'<div class="gn">'+s.ganha+'</div></div></div>';
  }).join('');
}
/* aberta pelo botao do canto da HUD: o jogo para (state 'craft', igual ao inventario) e volta a rodar ao fechar. Aberta pelo inventario: so volta para ele */
let deHud=false;
function abrir(daHud){
  if(typeof P==='undefined'||!P)return;
  if(daHud===true){
    if(window.placeCancel&&state==='play')placeCancel();
    if(state!=='play'||P.dead)return;
    state='craft';deHud=true;
  }
  desenhar();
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
  const a=document.getElementById('invskills');if(a)a.addEventListener('click',()=>{tap();abrir();});
  const c=document.getElementById('skClose');if(c)c.addEventListener('click',()=>{tap();fechar();});
  /* teclado: ESC, Enter ou Espaco fecham so a tela de habilidades (antes do resto do jogo ver a tecla) */
  window.addEventListener('keydown',e=>{
    if(!aberto())return;
    if(e.code==='Escape'||e.code==='Enter'||e.code==='Space'){e.preventDefault();e.stopImmediatePropagation();fechar();}
  },true);
}

window.PROG={TAB,nivel,nivelDe,xp:add,ev,kill,dmgMul,stamMul,extra,custo,tick,abrir,fechar,aberto,estado:est};
})();
