/* ============ VERSAO DESATUALIZADA (link e APK) ============
   1) Versao publicada: ao abrir o MULTIPLAYER (menu, criar, entrar) o jogo le o package.json publicado, sem cache. Se for mais novo que o
      GAME_VERSION, aparece o aviso. No navegador ha o botao ATUALIZAR AGORA; no app, a orientacao de instalar o APK novo.
      Sem internet ou abrindo o arquivo direto do aparelho, nada e conferido.
   2) Sala: o multiplayer exige a MESMA versao. O convidado manda a dele no hello e o host a dele no welcome; se forem diferentes, ninguem entra
      e cada um le o motivo e quem precisa atualizar. Versoes ate a 1.2.0 nao informam o numero (contam como "antiga"). */
(function(){
const PUBLICADO='https://emersonsantosx.github.io/bit-survival/';   // o link do jogo (GitHub Pages)
const ESPERA=60000;   // nao consulta de novo antes de 1 min
const el=id=>document.getElementById(id);
const noApp=()=>!!window.Capacitor;
const limpa=v=>(typeof v==='string'&&/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v))?v:'';
/* -1: a e mais antiga que b; versao desconhecida ('') e sempre a mais antiga */
function comparar(a,b){
  const n=v=>limpa(v)?v.split('.').reduce((s,x)=>s*1000+Number(x),0):0;
  return Math.sign(n(a)-n(b));
}
const comoAtualizar=()=>noApp()?'Instale o APK mais novo (o seu progresso é mantido).':'Toque em ATUALIZAR AGORA (o seu progresso é mantido).';
const nomeVersao=v=>v?'a versão '+v:'uma versão antiga';

/* ---- versao publicada ---- */
let publicada='',quando=0,pedido=null;
function endereco(){
  if(noApp())return PUBLICADO+'package.json';
  return /^https?:$/.test(location.protocol)?new URL('package.json',location.href).href:'';
}
async function ler(){
  if(window.__versaoPublicada!==undefined)return limpa(window.__versaoPublicada);   // testes
  const url=endereco();if(!url)return '';
  const para=new AbortController(),t=setTimeout(()=>para.abort(),6000);
  try{
    const r=await fetch(url+'?agora='+Date.now(),{cache:'no-store',signal:para.signal});
    const m=r.ok&&(await r.text()).match(/"version"\s*:\s*"([^"]+)"/);
    return limpa(m&&m[1]);
  }catch(e){return '';}finally{clearTimeout(t);}
}
const antiga=()=>!!publicada&&comparar(window.GAME_VERSION,publicada)<0;
function mostrar(){
  const box=el('mpVer');if(!box)return;
  const velha=antiga();
  box.classList.toggle('hide',!velha);el('mpscreen').classList.toggle('desatualizado',velha);
  if(!velha)return;
  el('mpVerTxt').textContent='Você está na versão '+window.GAME_VERSION+' e a mais nova é a '+publicada+'. Para jogar com os amigos, todos precisam da mesma versão. '+comoAtualizar();
  el('mpVerBtn').classList.toggle('hide',noApp());
}
function conferir(){
  mostrar();
  if(pedido)return pedido;
  if(publicada&&Date.now()-quando<ESPERA)return Promise.resolve(publicada);
  pedido=ler().then(v=>{pedido=null;if(v){publicada=v;quando=Date.now();}mostrar();return publicada;});
  return pedido;
}
/* Navegador: renova a copia guardada da pagina e abre de novo num endereco que o cache nunca viu. Os arquivos css/ e js/ levam ?v=VERSAO no
   index.html, entao a pagina nova sempre carrega os arquivos novos. Saves e configuracoes (localStorage) nao sao tocados */
let atualizando=false;
async function atualizar(){
  if(atualizando||noApp())return;atualizando=true;
  const url=new URL(location.href);url.hash='';
  url.searchParams.delete('v');
  try{if(/^https?:$/.test(url.protocol))await Promise.race([fetch(url.href,{cache:'reload'}),new Promise(r=>setTimeout(r,5000))]);}catch(e){}
  url.searchParams.set('v',(publicada||'nova')+'-'+Date.now());
  location.replace(url.href);
}

/* ---- sala ---- */
/* convidado: o host esta em outra versao */
function recusaConvidado(host){
  host=limpa(host);
  const eu=window.GAME_VERSION;
  const souAntigo=comparar(eu,host)<0;
  const msg=souAntigo
    ?'Sua versão ('+eu+') é mais antiga que a do host ('+host+'). '+comoAtualizar()
    :'O host está com '+nomeVersao(host)+' e você com a '+eu+'. Peça ao host para atualizar o jogo.';
  if(state!=='menu')quitToMenu();
  guestRoomClosed(msg);
  el('btnJoinUpdate').classList.toggle('hide',!souAntigo||noApp());
  if(souAntigo){publicada=comparar(host,publicada)>0?host:publicada;quando=0;conferir();}
}
/* host: recusa quem esta em outra versao e avisa na tela */
function recusaHost(conn,nome,ver){
  ver=limpa(ver);
  const eu=window.GAME_VERSION;
  /* as versoes antigas nao entendem o motivo (mostrariam "sala cheia"): so fecha a conexao, e o aviso fica com o host */
  if(ver){try{conn.send({type:'full',why:'versao',ver:eu});}catch(e){}}
  setTimeout(()=>{try{conn.close();}catch(e){}},400);
  const msg=comparar(eu,ver)<0
    ?nome+' está na versão '+ver+', mais nova que a sua ('+eu+'). Saia da sala e atualize o jogo.'
    :nome+' está com '+nomeVersao(ver)+' e você com a '+eu+'. Peça para atualizar o jogo e entrar de novo.';
  if(MP.gameStarted&&state!=='menu')toast(msg);
  else{const a=el('lobVer');a.textContent=msg;a.classList.remove('hide');}
  if(comparar(eu,ver)<0){quando=0;conferir();}
}
const limpaSala=()=>{el('lobVer').classList.add('hide');el('btnJoinUpdate').classList.add('hide');};
for(const id of ['btnMulti','btnMPHost','btnMPJoin'])el(id).addEventListener('click',()=>{limpaSala();conferir();});
el('btnJoinConnect').addEventListener('click',limpaSala);
el('mpVerBtn').addEventListener('click',atualizar);
el('btnJoinUpdate').addEventListener('click',atualizar);
window.VERSAO_JOGO={comparar:comparar,limpa:limpa,conferir:conferir,atualizar:atualizar,recusaConvidado:recusaConvidado,recusaHost:recusaHost};
})();
