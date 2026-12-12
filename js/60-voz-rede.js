/* ============ VOZ, ETAPAS 2 E 3: OUVIR OS OUTROS (ligacoes, proximidade, parede, quem fala, silenciar) E ZUMBIS QUE OUVEM ============
   O microfone e o botao estao no js/59-voz.js. Aqui fica a rede e o som que chega.
   Ligacoes: cada par de jogadores tem UMA chamada PeerJS (peer.call), direta entre os dois (no maximo 6 com 4 jogadores).
     O host manda a cada 2 s a tabela {vaga: id do PeerJS} (mensagem 'voz'); quem tem a vaga MAIOR liga para quem tem a menor.
     So se atende quem esta na tabela: quem apenas descobriu o codigo da sala nao escuta ninguem.
     Falhou ou caiu (TURN publico em 4G): quem ligou tenta de novo; o jogo nao depende disso.
   O que sai: microfone -> atraso curto -> porta (aberta so quando a voz esta no ar) -> faixa que a chamada transmite.
     A faixa e sempre a mesma (silencio com a porta fechada), entao ligar e desligar o microfone nao refaz a chamada.
     O atraso deixa a porta abrir antes do comeco da palavra chegar nela (no modo SEMPRE ABERTO a deteccao leva ~100 ms).
   O que chega: volume pela distancia no mapa, som do lado em que a pessoa esta, parede ou porta fechada abafa. Morto nao e ouvido pelos vivos.
   Zumbis: quem fala alto (VOZ_ALTO, js/59) faz barulho onde esta. Quem manda nos zumbis e o host: o convidado so avisa ('vozRuido'). */
(function(){
const PERTO=120,LONGE=600;           // px do mundo: volume cheio ate PERTO, mudo a partir de LONGE
const PAREDE_HZ=900,PAREDE_GANHO=.45,ABERTO_HZ=18000;
const ATRASO=.12;                    // s entre o microfone e a porta
const PASSO=100;                     // ms entre atualizacoes
const FALA_DB=-50,FALA_SEGURA=300;   // o que chega acima disto e alguem falando
const PRAZO_LIGAR=15000,PRAZO_CAIU=8000,ESPERA_RELIGAR=3000,PRAZO_PENDENTE=10000,ENVIO_TABELA=2000,SEM_VOZ=20000;

const links={};                      // vaga -> chamada e nos de audio
let tabela={},pendentes=[],mudos=new Set(),religar={},desde={};
let tabelaTxt='',tabelaT=0,listaTxt='';

/* ---- o que sai ---- */
let atraso=null,porta=null,saida=null,aberta=false;
function saidaCriar(){
  if(saida)return saida;
  aud();if(!AC||!AC.createMediaStreamDestination)return null;
  atraso=AC.createDelay(.5);atraso.delayTime.value=ATRASO;
  porta=AC.createGain();porta.gain.value=0;
  saida=AC.createMediaStreamDestination();
  atraso.connect(porta);porta.connect(saida);
  return saida;
}
function fonte(no){ if(saidaCriar())no.connect(atraso); }
function noAr(sim,ja){
  if(!porta)return;
  sim=!!sim;
  if(sim===aberta&&!ja)return;
  const g=porta.gain,t=AC.currentTime;
  g.cancelScheduledValues(t);
  if(sim){g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(1,t+.015);}
  else if(ja||!aberta)g.setValueAtTime(0,t);
  else{const f=t+ATRASO+.02;g.setValueAtTime(1,t);g.setValueAtTime(1,f);g.linearRampToValueAtTime(0,f+.02);}   // o fim da frase ainda esta no atraso
  aberta=sim;
}

/* ---- ligacoes ---- */
const vagaDe=peerId=>{for(const id in tabela){if(tabela[id]===peerId)return id;}return null;};
const euLigo=id=>MP_IDS.indexOf(myNetId())>MP_IDS.indexOf(id);
const comVoz=()=>vozNaSala()&&MP.gameStarted&&state!=='menu';
function soltarSom(l){
  for(const n of [l.src,l.an,l.filtro,l.ganho,l.pan])try{if(n)n.disconnect();}catch(e){}
  if(l.el){try{l.el.pause();l.el.srcObject=null;}catch(e){}}
  l.src=l.an=l.filtro=l.ganho=l.pan=l.el=l.stream=null;l.falando=false;
}
function derrubar(id){
  const l=links[id];if(!l)return;
  delete links[id];
  soltarSom(l);
  try{l.call.close();}catch(e){}
  religar[id]=performance.now()+ESPERA_RELIGAR;
}
function limpar(){
  for(const id in links)derrubar(id);
  for(const p of pendentes)try{p.call.close();}catch(e){}
  pendentes=[];tabela={};tabelaTxt='';religar={};desde={};
}
function receber(l,stream){
  if(links[l.id]!==l||l.stream===stream)return;
  soltarSom(l);
  try{
    l.stream=stream;
    /* o Chrome so entrega o audio remoto ao Web Audio se a faixa tambem estiver num elemento de audio (mudo) */
    l.el=new Audio();l.el.muted=true;l.el.srcObject=stream;const p=l.el.play();if(p&&p.catch)p.catch(()=>{});
    l.src=AC.createMediaStreamSource(stream);
    l.an=AC.createAnalyser();l.an.fftSize=512;l.buf=new Float32Array(l.an.fftSize);
    l.filtro=AC.createBiquadFilter();l.filtro.type='lowpass';l.filtro.frequency.value=ABERTO_HZ;
    l.ganho=AC.createGain();l.ganho.gain.value=0;
    l.src.connect(l.an);l.src.connect(l.filtro);l.filtro.connect(l.ganho);
    if(AC.createStereoPanner){l.pan=AC.createStereoPanner();l.ganho.connect(l.pan);l.pan.connect(AC.destination);}
    else l.ganho.connect(AC.destination);   // direto na saida: o limitador e o susto do jogo nao mexem na voz
  }catch(e){console.warn('[voz] som recebido',e);soltarSom(l);}
}
function montar(id,call){
  const l={id:id,peerId:tabela[id],call:call,t0:performance.now(),ok:false,ruimT:0,falando:false,resto:0,alvo:{ganho:0,parede:false,lado:0}};
  links[id]=l;
  call.on('stream',s=>receber(l,s));
  const caiu=()=>{if(links[id]===l)derrubar(id);};
  call.on('close',caiu);
  call.on('error',e=>{console.warn('[voz] chamada',e&&(e.type||e.message));caiu();});
  return l;
}
function ligar(id){
  const s=saidaCriar();if(!s)return;
  let call=null;
  try{call=MP.peer.call(tabela[id],s.stream);}catch(e){console.warn('[voz] ligar',e);}
  if(!call){religar[id]=performance.now()+ESPERA_RELIGAR;return;}
  montar(id,call);
}
function atender(id,call){
  const s=saidaCriar();if(!s)return;
  if(links[id])derrubar(id);
  montar(id,call);
  try{call.answer(s.stream);}catch(e){console.warn('[voz] atender',e);derrubar(id);}
}
function chegou(call){ if(call)pendentes.push({call:call,t:performance.now()}); }   // confere na tabela no proximo passo
function ouvirChamadas(){
  const p=MP.peer;
  if(!p||p._vozOuve||typeof p.on!=='function'||typeof p.call!=='function')return;
  p._vozOuve=true;
  p.on('call',c=>{if(MP.peer===p)chegou(c);else try{c.close();}catch(e){}});
}
/* Host: monta a tabela com quem esta conectado e manda para os convidados (ao mudar e a cada 2 s) */
function tabelaHost(now){
  const t={};
  if(MP.peer&&MP.roomCode)t.host=MP.roomCode;   // o id do host e o codigo da sala (o PeerJS zera peer.id quando perde a sinalizacao)
  for(const id in MP.conns){const c=MP.conns[id];if(c&&c.open&&typeof c.peer==='string')t[id]=c.peer;}
  tabela=t;
  const txt=JSON.stringify(t);
  if(txt!==tabelaTxt||now-tabelaT>ENVIO_TABELA){tabelaTxt=txt;tabelaT=now;mpSend({type:'voz',p:t});}
}
/* Convidado: tabela recebida do host */
function tabelaRecebida(p){
  if(!p||typeof p!=='object')return;
  const t={};
  for(const id of MP_IDS){const v=p[id];if(typeof v==='string'&&v.length>0&&v.length<=64)t[id]=v;}
  tabela=t;
}
function cuidarLigacoes(now){
  const eu=myNetId();
  for(const id in links){
    const l=links[id];
    if(tabela[id]!==l.peerId){derrubar(id);religar[id]=0;continue;}   // saiu, ou voltou com outro id: liga de novo na hora
    const pc=l.call.peerConnection,st=pc?(pc.connectionState||pc.iceConnectionState):'';
    if(st==='connected'||st==='completed'){l.ok=true;l.ruimT=0;continue;}
    if(st==='failed'||st==='closed'){derrubar(id);continue;}
    if(!l.ruimT)l.ruimT=now;
    if(euLigo(id)&&now-l.ruimT>(l.ok?PRAZO_CAIU:PRAZO_LIGAR))derrubar(id);
  }
  pendentes=pendentes.filter(p=>{
    const id=vagaDe(p.call.peer);
    if(id&&id!==eu&&!euLigo(id)){atender(id,p.call);return false;}
    if(now-p.t>PRAZO_PENDENTE){try{p.call.close();}catch(e){}return false;}
    return true;
  });
  const p=MP.peer;
  for(const id in tabela){
    if(id===eu||links[id]||!euLigo(id)||now<(religar[id]||0))continue;
    if(p&&typeof p.call==='function'&&!p.disconnected&&p.open!==false)ligar(id);
  }
}

/* ---- o que chega ---- */
function alcance(d){return d<=PERTO?1:(d>=LONGE?0:Math.pow(1-(d-PERTO)/(LONGE-PERTO),1.5));}
/* volume (0 a 1), abafado por parede e lado (-1 esquerda, 1 direita) de um jogador */
function ouvir(id){
  const o={ganho:0,parede:false,lado:0},rp=remotePlayers[id];
  if(!rp||!P||mudos.has(id)||document.hidden||(window.ghScaring&&ghScaring()))return o;
  if(MP.gameOver){o.ganho=1;return o;}   // fim de jogo: todo mundo se ouve
  if(rp.alive===false)return o;
  const d=Math.hypot(rp.x-P.x,rp.y-P.y);
  o.ganho=alcance(d);
  if(o.ganho>0&&d>12&&wallBlocks(P.x,P.y,rp.x,rp.y)){o.parede=true;o.ganho*=PAREDE_GANHO;}
  o.lado=clamp((rp.x-P.x)/350,-.8,.8);
  return o;
}
function aplicar(){
  const geral=volFor('voz');
  for(const id in links){
    const l=links[id];if(!l.ganho)continue;
    const o=l.alvo=ouvir(id),t=AC.currentTime;
    l.ganho.gain.setTargetAtTime(o.ganho*geral,t,.08);
    l.filtro.frequency.setTargetAtTime(o.parede?PAREDE_HZ:ABERTO_HZ,t,.08);
    if(l.pan)l.pan.pan.setTargetAtTime(o.lado,t,.08);
    l.an.getFloatTimeDomainData(l.buf);
    let soma=0;for(let i=0;i<l.buf.length;i++)soma+=l.buf[i]*l.buf[i];
    if(20*Math.log10(Math.sqrt(soma/l.buf.length)+1e-7)>FALA_DB)l.resto=FALA_SEGURA;else l.resto=Math.max(0,l.resto-PASSO);
    l.falando=l.resto>0;
  }
}

/* ---- zumbis ouvem a fala alta ---- */
const RUIDO_MIN=90,RUIDO_MAX=220;   // px: alcance ao falar alto ate gritar (passos correndo 70, tiro 420)
const NIVEL_GRITO=.95;              // nivel que ja conta como grito
const ALTO_MIN=300,RUIDO_CADA=600;  // ms de fala alta para contar (um estalo nao chama) e intervalo entre avisos
let altoMs=0,altoPico=0,ruidoT=0;
/* roda no host: barulho de voz no lugar de quem falou; forca de 0 (falando alto) a 1 (gritando) */
function ruido(x,y,f){
  if(!isFiniteNum(x)||!isFiniteNum(y)||!isFiniteNum(f))return;
  makeNoise(x,y,RUIDO_MIN+(RUIDO_MAX-RUIDO_MIN)*clamp(f,0,1),{voz:true});
}
function falarAlto(now){
  if(P&&!P.dead&&!MP.gameOver&&!document.hidden&&VOZ.aoVivo&&VOZ.nivel>=VOZ_ALTO){altoMs=Math.min(ALTO_MIN,altoMs+PASSO);altoPico=Math.max(altoPico,VOZ.nivel);}
  else{altoMs=Math.max(0,altoMs-PASSO);if(!altoMs)altoPico=0;return;}
  if(altoMs<ALTO_MIN||now-ruidoT<RUIDO_CADA)return;
  ruidoT=now;
  const q=window.towerAim?towerAim(P):P;   // no alto do posto de vigia: vao ao pe da escada
  const f=clamp((altoPico-VOZ_ALTO)/(NIVEL_GRITO-VOZ_ALTO),0,1);
  altoPico=VOZ.nivel;
  if(MP.isHost)ruido(q.x,q.y,f);
  else sendEvt('vozRuido',{x:Math.round(q.x),y:Math.round(q.y),f:+f.toFixed(2)});
}

/* ---- quem esta falando, em cima do personagem (chamado pelo desenho do mundo) ---- */
const falando=id=>{const l=links[id];return !!l&&l.falando&&l.alvo.ganho>.01&&!mudos.has(id);};
function icone(id,x,y){
  const eu=id===null||id===myNetId();
  if(!vozNaSala()||(eu?!VOZ.aoVivo:!falando(id)))return;
  const cor=eu&&VOZ.nivel>=VOZ_ALTO?'#ff5040':(ALLY_COLS[eu?myNetId():id]||'#e8e0cc');
  const x0=Math.round(x)-5,y0=Math.round(y),t=performance.now()/90;
  R(x0-1,y0-7,13,8,'rgba(12,14,18,.75)');
  for(let i=0;i<5;i++){
    const h=1+Math.round((Math.sin(t+i*1.7)*.5+.5)*(i===2?5:(i===1||i===3?4:3)));
    R(x0+i*2+1,y0-3-Math.floor(h/2),1,h,cor);
  }
}

/* ---- lista de jogadores no menu do microfone ---- */
PXG.vozsom=['...W.....','..WW..W..','WWWW...W.','WWWW.W.W.','WWWW...W.','..WW..W..','...W.....'];
PXG.vozmudo=['...s.....','..ss.....','ssss.R.R.','ssss..R..','ssss.R.R.','..ss.....','...s.....'];
function nomeDe(id){
  const rp=remotePlayers[id];if(rp&&rp.name)return rp.name;
  const p=(MP.players||[]).find(q=>q.id===id);return p?p.name:(id==='host'?'Host':'Jogador');
}
function lista(){
  const box=vozEl('voz-gente');if(!box)return false;
  const now=performance.now(),eu=myNetId();
  const itens=vozNaSala()?MP_IDS.filter(id=>id!==eu&&(tabela[id]||remotePlayers[id])).map(id=>{
    const ok=!!(links[id]&&links[id].ok);
    return {id:id,nome:nomeDe(id),mudo:mudos.has(id),estado:ok?'':(now-(desde[id]||now)>SEM_VOZ?'SEM VOZ':'LIGANDO')};
  }):[];
  const txt=JSON.stringify(itens);
  if(txt===listaTxt)return false;
  listaTxt=txt;box.textContent='';
  for(const it of itens){
    const b=document.createElement('button');b.type='button';b.dataset.mudo=it.id;b.className='voz-pessoa'+(it.mudo?' mudo':'');
    b.setAttribute('aria-pressed',it.mudo?'true':'false');
    b.setAttribute('aria-label',(it.mudo?'Voltar a ouvir ':'Silenciar ')+it.nome);
    const s=document.createElement('span');s.innerHTML=pxIcon(it.mudo?'vozmudo':'vozsom',2);
    const n=document.createElement('b');n.textContent=it.nome;n.style.color=ALLY_COLS[it.id]||'#e8e0cc';
    const e=document.createElement('small');e.textContent=it.mudo?'MUDO':it.estado;
    b.append(s,n,e);box.appendChild(b);
  }
  return true;
}
function silenciar(id,sim){
  if(!NET_OK_IDS.has(id)||id===myNetId())return;
  if(sim)mudos.add(id);else mudos.delete(id);
  aplicar();lista();
}

function passo(){
  if(!vozNaSala()){
    if(Object.keys(links).length||pendentes.length||Object.keys(tabela).length)limpar();
    mudos.clear();lista();return;   // saiu da sala: silenciados nao passam para a proxima
  }
  ouvirChamadas();
  if(!comVoz())return;
  const now=performance.now();
  if(AC&&AC.state==='suspended')try{AC.resume();}catch(e){}
  if(MP.isHost)tabelaHost(now);
  for(const id in tabela)if(!desde[id]||(links[id]&&links[id].ok))desde[id]=now;
  cuidarLigacoes(now);
  aplicar();
  falarAlto(now);
  if(vozMenuAberto()&&lista())vozMenuPor();
}

const box=vozEl('voz-gente');
if(box)box.addEventListener('click',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('[data-mudo]');if(!b)return;
  e.preventDefault();e.stopPropagation();
  silenciar(b.dataset.mudo,!mudos.has(b.dataset.mudo));
});
setInterval(passo,PASSO);

window.VOZREDE={ruido:ruido,fonte:fonte,noAr:noAr,tabela:tabelaRecebida,icone:icone,lista:lista,silenciar:silenciar,alcance:alcance,ouvir:ouvir,
  /* para os testes: estado de cada ligacao */
  estado:()=>{const o={};for(const id in links){const l=links[id];o[id]={ok:l.ok,som:!!l.stream,falando:falando(id),mudo:mudos.has(id),ganho:l.ganho?l.ganho.gain.value:0,hz:l.filtro?l.filtro.frequency.value:0,lado:l.pan?l.pan.pan.value:0,alvo:l.alvo};}return o;},
  porta:()=>porta?porta.gain.value:0,tabelaAtual:()=>Object.assign({},tabela)};
})();
