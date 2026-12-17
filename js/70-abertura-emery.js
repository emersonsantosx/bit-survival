/* ============ TELA DE ABERTURA EMERY. ============
   Ao abrir o jogo: fundo branco, logo emery. digitado letra por letra com som de
   teclado (um clique por letra), depois fade para o menu. Roda inteira: toque nao pula.
   Aparece uma vez por abertura do app: nao volta ao morrer nem ao sair para o menu,
   nao mexe em save, autosave nem multiplayer. No APK o som toca na abertura, porque
   o plugin Android libera o audio sem gesto. No navegador o audio pode ficar
   suspenso ate o primeiro toque: nesse caso a abertura segue so visual, sem travar.
   Navegador controlado por automacao (testes) nao abre sozinho, mesmo padrao de
   js/43 e js/55; o teste desta tela liga com __emeryAuto. */
(function(){
const el=document.getElementById('emerySplash');
let aberta=false,fechada=false,cliques=0;
const timers=[];
const depois=(fn,ms)=>{timers.push(setTimeout(fn,ms));};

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

function fechar(){
  if(fechada||!el)return;
  fechada=true;aberta=false;
  for(const t of timers)clearTimeout(t);
  timers.length=0;
  el.classList.add('saindo');
  /* a musica do menu so comeca agora, com a abertura terminando (js/02 segura ela ate aqui) */
  try{
    const menu=document.getElementById('menu');
    if(typeof musicStart==='function'&&(musicWanted||(menu&&!menu.classList.contains('hide'))))musicStart();
  }catch(e){}
  setTimeout(()=>{if(el.parentNode)el.parentNode.removeChild(el);},480);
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
  else{fechada=true;if(el.parentNode)el.parentNode.removeChild(el);}
}
window.EMERY_ABERTURA={aberta:()=>aberta,cliques:()=>cliques};
})();
