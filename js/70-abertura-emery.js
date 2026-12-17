/* ============ TELA DE ABERTURA EMERY. ============
   Ao abrir o jogo: fundo branco, logo emery. digitado letra por letra com som de
   teclado (um clique por letra), depois a tela de carregamento escura por 4 segundos e so entao o menu. Roda inteira: toque nao pula.
   Aparece uma vez por abertura do app: nao volta ao morrer nem ao sair para o menu,
   nao mexe em save, autosave nem multiplayer. No APK o som toca na abertura, porque
   o plugin Android libera o audio sem gesto. No navegador o audio pode ficar
   suspenso ate o primeiro toque: nesse caso a abertura segue so visual, sem travar.
   Navegador controlado por automacao (testes) nao abre sozinho, mesmo padrao de
   js/43 e js/55; o teste desta tela liga com __emeryAuto. */
(function(){
const el=document.getElementById('emerySplash');
const load=document.getElementById('loadScreen');
const FATOR=(window.__emeryAuto&&window.__emeryFator>0)?window.__emeryFator:1;   // teste acelera o relogio sem mudar a sequencia
let fase='abertura',pct=0,loadTimer=null,fireTimer=null;
let aberta=false,fechada=false,cliques=0;
const timers=[];
const depois=(fn,ms)=>{timers.push(setTimeout(fn,ms/FATOR));};

/* clique de teclado mecanico: estalo curto de ruido em banda alta (o "clack" da
   tecla) mais um corpo grave curto (o fundo da tecla). Variacao leve a cada letra
   para nao soar robotico. Passa pelo limitador geral e pelo volume das configuracoes. */
function tecla(){
  cliques++;
  try{
    if(typeof aud==='function')aud();
    if(!AC||AC.state!=='running'||!nbuf)return;   // navegador sem gesto: fica so o visual
    const vol=volFor('sfx');if(vol<=0)return;
    const t=AC.currentTime+.002,r=Math.random();
    const s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter();
    s.buffer=nbuf;s.loop=true;
    f.type='bandpass';f.frequency.value=3200*(0.92+r*0.16);f.Q.value=3.5;
    g.gain.setValueAtTime(.0001,t);
    g.gain.linearRampToValueAtTime(.5*vol*(0.85+r*0.3),t+.003);
    g.gain.exponentialRampToValueAtTime(.0001,t+.028);
    s.connect(f);f.connect(g);g.connect(AOUT);
    s.start(t,Math.random()*(nbuf.duration-.05));s.stop(t+.05);
    const o=AC.createOscillator(),og=AC.createGain();
    o.type='sine';
    o.frequency.setValueAtTime(220+r*50,t);
    o.frequency.exponentialRampToValueAtTime(130,t+.035);
    og.gain.setValueAtTime(.0001,t);
    og.gain.linearRampToValueAtTime(.16*vol,t+.004);
    og.gain.exponentialRampToValueAtTime(.0001,t+.045);
    o.connect(og);og.connect(AOUT);o.start(t);o.stop(t+.06);
  }catch(e){}
}

const DICAS=[
 'DICA: A NOITE OS ZUMBIS FICAM MAIS RAPIDOS. VOLTE PARA A BASE ANTES DE ESCURECER.',
 'DICA: A CADA 7 DIAS A LUA DE SANGUE TRAZ UMA HORDA. PREPARE A BASE ANTES.',
 'DICA: FOGUEIRA COZINHA PEIXE, ILUMINA E AJUDA CONTRA O FRIO.',
 'DICA: PESQUE PARA GARANTIR COMIDA QUANDO A CACA ESTIVER LONGE.',
 'DICA: NO MULTIPLAYER, QUEM HOSPEDA A SALA DEFINE O MUNDO DA PARTIDA.',
 'DICA: SAO 4 MAPAS: FLORESTA, NEVE, DESERTO E CIDADE. CADA UM PEDE UM PREPARO.',
 'DICA: CERCA E PAREDE SEGURAM ZUMBI COMUM, MAS OS FORTES QUEBRAM. REPARE COM MADEIRA.',
 'DICA: AGUA FUNDA CANSA E AFOGA. ATRAVESSE COM FOLEGO E SEM PRESSA.'
];
function desenharCarga(frame){
  try{
    const CREAM='#E8E0CC',MOSS='#8DA568',AMBER='#C79A54',DEEP='#0c0e12',LINE='#2a2f38',DMOSS='#5b6e43',BROWN='#7a5a30';
    const GL={B:['####.','#...#','#...#','####.','#...#','#...#','####.'],I:['###','.#.','.#.','.#.','.#.','.#.','###'],T:['#####','..#..','..#..','..#..','..#..','..#..','..#..'],S:['.####','#....','#....','.###.','....#','....#','####.'],U:['#...#','#...#','#...#','#...#','#...#','#...#','.###.'],R:['####.','#...#','#...#','####.','#.#..','#..#.','#...#'],V:['#...#','#...#','#...#','#...#','#...#','.#.#.','..#..'],A:['.###.','#...#','#...#','#####','#...#','#...#','#...#'],L:['#....','#....','#....','#....','#....','#....','#####']};
    const wid=(txt,sc)=>{let w=0;for(const ch of txt)w+=(GL[ch][0].length+1)*sc;return w-sc;};
    const word=(c,txt,x,y,sc,col)=>{let cx=x;for(const ch of txt){const g=GL[ch];
      for(let r=0;r<g.length;r++)for(let k=0;k<g[r].length;k++)if(g[r][k]==='#'){c.fillStyle=DEEP;c.fillRect(cx+k*sc+1,y+r*sc+1,sc,sc);}
      cx+=(g[0].length+1)*sc;}cx=x;c.fillStyle=col;
      for(const ch of txt){const g=GL[ch];
      for(let r=0;r<g.length;r++)for(let k=0;k<g[r].length;k++)if(g[r][k]==='#')c.fillRect(cx+k*sc,y+r*sc,sc,sc);
      cx+=(g[0].length+1)*sc;}};
    const lg=document.getElementById('loadLogoCv');
    if(lg){const c=lg.getContext('2d');c.clearRect(0,0,lg.width,lg.height);
      const W=wid('SURVIVAL',1);word(c,'BIT',Math.floor((W-wid('BIT',3))/2),0,3,MOSS);
      word(c,'SURVIVAL',0,24,1,CREAM);c.fillStyle=AMBER;c.fillRect(0,33,W,1);c.fillRect(0,35,W,1);}
    const SP={G:MOSS,D:DMOSS,B:BROWN,C:CREAM,A:AMBER,K:'#3a414d',W:'#e0b25a',R:'#c2452f'};
    const ART={tree:['..GGG..','.GGGGG.','GGGDGGG','.GGGGG.','GGGGDGG','..GGG..','...B...','...B...'],
      cactus:['..D..','D.D.D','D.D.D','DDDDD','..D..','..D..','..D..'],
      pine:['..C..','.CGC.','..G..','.GGG.','GGGGG','.GGG.','GGGGG','..B..'],
      city:['KKKKKKK','KWKKWKK','KKKKKKK','KKWKKWK','KKKKKKK','KWKKWKK','KKKKKKK','KKKDKKK'],
      fire1:['..R....','..RR...','.RRAR..','.RAAAR.','RAACAAR','RAAAAAR','BBBBBBB','.BB.BB.'],
      fire2:['....R..','...RR..','..RARR.','.RAAAR.','RAACAAR','RAAAAAR','BBBBBBB','.BB.BB.']};
    const sc2=document.getElementById('loadSceneCv');
    if(sc2){const c=sc2.getContext('2d');c.clearRect(0,0,sc2.width,sc2.height);
      c.fillStyle=LINE;c.fillRect(0,13,45,1);
      const put=(a,x,y)=>{for(let r=0;r<a.length;r++)for(let k=0;k<a[r].length;k++){const ch=a[r][k];if(ch!=='.'){c.fillStyle=SP[ch];c.fillRect(x+k,y+r,1,1);}}};
      put(ART.tree,1,5);put(ART.cactus,11,6);put(frame?ART.fire2:ART.fire1,19,5);put(ART.pine,29,5);put(ART.city,38,5);}
  }catch(e){}
}
function pintarPct(){
  if(!load)return;
  const blocos=load.querySelectorAll('.load-barra i'),acesos=Math.round(pct/100*blocos.length);
  blocos.forEach((b,i)=>b.classList.toggle('on',i<acesos));
  const t=load.querySelector('.load-pct');if(t)t.textContent='CARREGANDO... '+pct+'%';
}
function terminarCarga(){
  if(fase!=='carregando')return;
  fase='menu';pct=100;pintarPct();
  if(loadTimer)clearInterval(loadTimer);if(fireTimer)clearInterval(fireTimer);
  if(load)load.classList.add('saindo');
  try{
    const menu=document.getElementById('menu');
    if(typeof musicStart==='function'&&(musicWanted||(menu&&!menu.classList.contains('hide'))))musicStart();
  }catch(e){}
  setTimeout(()=>{if(load&&load.parentNode)load.parentNode.removeChild(load);},480/FATOR);
}
function iniciarCarga(){
  if(!load){fase='menu';return;}
  fase='carregando';pct=0;
  const barra=load.querySelector('.load-barra');
  if(barra&&!barra.children.length)for(let i=0;i<20;i++)barra.appendChild(document.createElement('i'));
  const dica=load.querySelector('.load-dica');
  if(dica)dica.textContent=DICAS[(Math.random()*DICAS.length)|0];
  desenharCarga(0);pintarPct();
  load.classList.remove('hide');
  requestAnimationFrame(()=>requestAnimationFrame(()=>load.classList.add('visivel')));   // fade de entrada curto, sem corte seco do logo
  let frame=0;fireTimer=setInterval(()=>{frame^=1;desenharCarga(frame);},500/FATOR);
  /* Ritmo natural em 4 s: segura em 0% por 0,75 s para a saida do logo nao
     parecer corte, depois trechos rapidos com pausinhas perto de 30, 60 e 85.
     Cada passo sobe de 2 a 5 pontos, sem travar nos 90. */
  const trechos=[[750,1450,0,30],[1650,2350,30,60],[2550,3200,60,85],[3350,3900,85,100]];
  const t0=performance.now();
  loadTimer=setInterval(()=>{
    const t=(performance.now()-t0)*FATOR;
    if(t>=4000){terminarCarga();return;}
    for(const [a,b,p0,p1] of trechos){
      if(t>=a&&t<=b){
        const alvo=Math.floor(p0+(p1-p0)*(t-a)/(b-a));
        if(alvo>pct)pct=Math.min(p1,pct+Math.max(2,Math.min(5,alvo-pct)));
        break;
      }
    }
    pintarPct();
  },120/FATOR);
}
function fechar(){
  if(fechada||!el)return;
  fechada=true;aberta=false;
  for(const t of timers)clearTimeout(t);
  timers.length=0;
  iniciarCarga();
  el.classList.add('saindo');
  setTimeout(()=>{if(el.parentNode)el.parentNode.removeChild(el);},480/FATOR);
}

function abrir(){
  if(!el||aberta||fechada)return;
  aberta=true;
  /* um clique por letra, nos mesmos tempos da animacao do css/emery.css */
  for(const ms of [150,320,490,660,830,1050])depois(tecla,ms);
  depois(fechar,1900);
}

if(el){
  /* sem pular no toque: a abertura e curta e roda inteira */
  if(!navigator.webdriver||window.__emeryAuto)abrir();
  else{fechada=true;fase='menu';if(el.parentNode)el.parentNode.removeChild(el);if(load&&load.parentNode)load.parentNode.removeChild(load);}
}
window.EMERY_ABERTURA={aberta:()=>aberta,cliques:()=>cliques,fase:()=>fase,pct:()=>pct};
})();
