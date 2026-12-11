/* ============ RADIO DOS VEICULOS ============
   Ao entrar em qualquer veiculo (motorista ou passageiro) o radio liga sozinho com a ultima escolha lembrada (ligado ou parado).
   Mostra uma faixa no alto com o titulo do lo-fi, e os botoes PROXIMA, PARAR/RETOMAR e FECHAR POP-UP; o botao de radio ao lado de SAIR
   abre e fecha essa faixa. A faixa some sozinha depois de 5 s (o radio continua tocando); mexer nela reinicia a contagem, e ao entrar
   de novo no veiculo ela aparece outra vez. As musicas ficam no repositorio (audio/radio/) e tocam offline, no site e no APK. Ao sair do veiculo, na pausa,
   no craft, na tela de morte, no menu e com o app em segundo plano o radio para, e continua da mesma faixa na proxima vez.
   Enquanto o radio toca, a musica de fundo do jogo (js/02) fica muda. Volume: ajuste MUSICA das configuracoes (e o geral).
   As faixas vem de RADIO_FAIXAS: {t:'Titulo', f:'audio/radio/arquivo.ogg'}. Sem faixas, o radio nao aparece.
   Cada veiculo tem a sua propria estacao (veja radGuardar/radioEntrar): um sorteio guardado no proprio veiculo, entao dois veiculos
   proximos podem estar ou nao na mesma faixa, e num jogo novo o sorteio e novo e a primeira musica nao se repete. */
const RADIO_FAIXAS=[
  {t:'Morning Coffee',f:'audio/radio/lofi-01.ogg'},
  {t:'Pretty Little Lies',f:'audio/radio/lofi-02.ogg'},
  {t:'Windows Down',f:'audio/radio/lofi-03.ogg'},
  {t:'First Snow',f:'audio/radio/lofi-04.ogg'},
  {t:'Vintage',f:'audio/radio/lofi-05.ogg'},
  {t:'Something In the Air',f:'audio/radio/lofi-06.ogg'},
  {t:'Foggy Headed',f:'audio/radio/lofi-07.ogg'},
  {t:'Everything You Ever Dreamed',f:'audio/radio/lofi-08.ogg'},
  {t:'Come Again',f:'audio/radio/lofi-09.ogg'},
  {t:'Laundry On The Wire',f:'audio/radio/lofi-10.ogg'},
];
const RADIO_KEY='minisurv_radio';
const RAD={on:true,popup:true};   // escolhas lembradas: toca ao entrar? faixa visivel?
try{const s=JSON.parse(localStorage.getItem(RADIO_KEY)||'null');if(s&&typeof s==='object'){RAD.on=s.on!==false;RAD.popup=s.popup!==false;}}catch(e){}
function radSalvar(){try{localStorage.setItem(RADIO_KEY,JSON.stringify({on:RAD.on,popup:RAD.popup}));}catch(e){}}

/* icones (mesma arte pixel do resto da HUD) */
PXG.radio=['..........W..','.........W...','.WWWWWWWWWW..','.WKKKKKWAAW..','.WKWKWKWAAW..','.WKKKKKWWWW..','.WWWWWWWWWW..'];
PXG.skipnext=['Y...Y','YY..Y','YYY.Y','YYYYY','YYY.Y','YY..Y','Y...Y'];
PXG.radiostop=['YYYYY','YYYYY','YYYYY','YYYYY','YYYYY'];
PXG.radioplay=['Y....','YY...','YYY..','YYYY.','YYY..','YY...','Y....'];
PXG.note=['..AAA','..A.A','..A.A','AA.AA','AAA..'];

let radEl=null,radOrdem=[],radPos=0,radDentro=false,radPausaJogo=false,radErros=0,radTimer=0,radSemSinal=false,radVeiculo=null,radPopupTimer=0,radPopupOculto=false;
const RAD_POPUP_TEMPO=5000;   // a faixa some sozinha depois de 5 s (o radio continua tocando); mexer nela reinicia a contagem
const radTem=()=>RADIO_FAIXAS.length>0;
const radEl$=id=>document.getElementById(id);
function radTocando(){return !!(radDentro&&RAD.on&&!radPausaJogo&&!radSemSinal&&radEl&&!radEl.paused);}
window.radioTocando=radTocando;   // musica de fundo (js/02) cala enquanto o radio toca

function radEmbaralhar(evitar){
  const o=RADIO_FAIXAS.map((_,i)=>i);
  for(let i=o.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[o[i],o[j]]=[o[j],o[i]];}
  if(o.length>1&&o[0]===evitar){const j=1+Math.floor(Math.random()*(o.length-1));[o[0],o[j]]=[o[j],o[0]];}
  radOrdem=o;radPos=0;
}
function radFaixa(){return RADIO_FAIXAS[radOrdem[radPos]]||null;}
/* Cada veiculo tem a sua propria estacao: um sorteio (ordem embaralhada) guardado no proprio veiculo, em _radio. O _ fica fora do
   save (packObj em js/10 so guarda numero/texto/booleano e pula o que comeca com _), entao nao muda o formato do save. Dois veiculos
   proximos podem estar ou nao na mesma faixa, porque o sorteio de cada um e independente. Ao sair, a estacao fica guardada no veiculo;
   ao voltar nele, continua de onde parou. Num jogo novo os veiculos sao outros, entao o sorteio e novo e a primeira musica nao se repete. */
function radOrdemValida(o){
  return Array.isArray(o)&&o.length===RADIO_FAIXAS.length&&o.every(i=>Number.isInteger(i)&&i>=0&&i<RADIO_FAIXAS.length);
}
function radGuardar(){
  if(radVeiculo&&radOrdem.length)radVeiculo._radio={o:radOrdem.slice(),p:radPos};
}
/* As faixas vem masterizadas altas (media perto de -15 dB, picos em 0 dB) e passavam por cima do motor, do atropelo e dos golpes.
   Este ganho fixo (cerca de -26 dB; motor do ATV em -24 dBFS, musica a 100% em -43 e a 50% em -49; o alto-falante do celular corta o grave do motor e deixa os medios da musica, que o ouvido sente mais, entao o numero baixo e proposital) deixa a musica ao fundo; o ajuste MUSICA das configuracoes continua mandando de 0 ao maximo. */
const RADIO_GANHO=.05;
function radVolume(){
  if(!radEl)return;
  const v=volFor('music')*RADIO_GANHO;
  radEl.volume=Math.max(0,Math.min(1,v));
  radEl.muted=v<=0.001;
}
function radElemento(){
  if(radEl)return radEl;
  radEl=new Audio();radEl.preload='auto';
  radEl.addEventListener('ended',()=>radProxima(false));
  radEl.addEventListener('error',()=>{
    if(!radEl.getAttribute('src'))return;
    radErros++;
    if(radErros>=RADIO_FAIXAS.length){radSemSinal=true;radUI();return;}   // nenhuma faixa abriu: "sem sinal"
    radProxima(false,true);
  });
  return radEl;
}
/* chiado de sintonia estilo rádio: ruido varrendo frequencias (js/57 svRuido) */
function radChiado(){
  try{aud();if(typeof svRuido!=='function')return;
    svRuido(0,.14,'bandpass',500,2600,.7,.07,0,.7,35);
    svRuido(.14,.12,'bandpass',3200,900,.7,.06,0,.7,28);
    svRuido(.26,.14,'bandpass',900,2200,.6,.05);
  }catch(e){}
}
function radCarregar(){
  const f=radFaixa();if(!f)return;
  const el=radElemento();
  if(el.getAttribute('src')!==f.f)el.src=f.f;
  radVolume();
}
function radTocar(){
  if(!radTem()||radSemSinal)return;
  if(!radOrdem.length)radEmbaralhar(-1);
  radCarregar();
  const p=radEl.play();if(p&&p.catch)p.catch(()=>{});
  radUI();
}
function radPausar(){if(radEl&&!radEl.paused)radEl.pause();}
function radProxima(manual,semChiado){
  if(!radTem())return;
  if(manual)radErros=0;
  radSemSinal=false;
  const atual=radOrdem[radPos];
  radPos++;
  if(radPos>=radOrdem.length)radEmbaralhar(atual);
  radCarregar();
  if(!semChiado)radChiado();
  radUI();
  clearTimeout(radTimer);
  if(radDentro&&RAD.on&&!radPausaJogo){
    radTimer=setTimeout(()=>{const p=radEl.play();if(p&&p.catch)p.catch(()=>{});radUI();},semChiado?0:300);
  }
}
function radParar(){   // PARAR serve tambem para RETOMAR; a escolha fica lembrada
  if(!radTem())return;
  RAD.on=!RAD.on;radSalvar();
  clearTimeout(radTimer);
  if(RAD.on){radSemSinal=false;radErros=0;radChiado();radTimer=setTimeout(radTocar,300);}
  else radPausar();
  radUI();
}
function radPopupAuto(){   // (re)comeca a contagem de 5 s para esconder a faixa; so vale se ela estiver visivel
  clearTimeout(radPopupTimer);
  radPopupTimer=setTimeout(()=>{radPopupOculto=true;radUI();},RAD_POPUP_TEMPO);
}
function radPopup(abrir){RAD.popup=abrir;radSalvar();if(abrir)radPopupOculto=false;radUI();}   // reabrir zera o sumico automatico; fechar lembra a escolha (nao mostra ao entrar)

function radUI(){
  const tem=radTem(),btn=radEl$('v-radio'),strip=radEl$('radio-strip');
  if(btn){btn.classList.toggle('hide',!(radDentro&&tem));btn.classList.toggle('tocando',radDentro&&RAD.on&&!radPausaJogo&&!radSemSinal);}
  if(strip){
    const visivel=radDentro&&tem&&RAD.popup&&!radPopupOculto;
    strip.classList.toggle('hide',!visivel);
    if(visivel)radPopupAuto();else clearTimeout(radPopupTimer);   // visivel: conta 5 s (cada radUI reinicia); escondida: para a contagem
    const t=radEl$('rs-titulo'),f=radFaixa();
    if(t)t.textContent=radSemSinal?'SEM SINAL':(f?f.t:'');
    strip.classList.toggle('parado',!RAD.on||radSemSinal);
    const pb=radEl$('rs-parar');
    if(pb){const nome=RAD.on?'radiostop':'radioplay';
      if(pb.dataset.ic!==nome){pb.dataset.ic=nome;pb.innerHTML='<span data-px="'+nome+'" data-s="2"></span>';hydratePx(pb);}
      const rot=RAD.on?'Parar o rádio':'Retomar o rádio';pb.setAttribute('aria-label',rot);pb.title=rot;}
  }
  try{if(typeof musicUpdateVol==='function')musicUpdateVol();}catch(e){}
}
/* chamados por showVehicleHUD / restoreWalkHUD (js/10) */
function radioEntrar(){
  if(!radTem())return;
  if(radDentro){radUI();return;}   // ja esta dentro (troca de lugar): nao recomeca
  radDentro=true;
  radPopupOculto=false;   // volta a mostrar a faixa ao entrar (o sumico automatico e so temporario, nao muda a escolha lembrada)
  radVeiculo=(typeof P!=='undefined'&&P&&P.inVehicle)?P.inVehicle:null;
  if(radVeiculo&&radVeiculo._radio&&radOrdemValida(radVeiculo._radio.o)){
    radOrdem=radVeiculo._radio.o.slice();   // volta na estacao que este veiculo ja tinha
    radPos=Math.min(radVeiculo._radio.p||0,radOrdem.length-1);
  }else{
    radEmbaralhar(-1);   // veiculo novo (ou estacao invalida): sorteia uma estacao so para ele
    if(radVeiculo)radVeiculo._radio={o:radOrdem.slice(),p:radPos};
  }
  radCarregar();
  radUI();
  if(RAD.on&&!radPausaJogo){radChiado();clearTimeout(radTimer);radTimer=setTimeout(radTocar,300);}
}
function radioSair(){
  radGuardar();   // guarda a estacao no veiculo antes de sair dele
  radVeiculo=null;
  radDentro=false;clearTimeout(radTimer);radPausar();radUI();
}
/* chamado todo quadro por contAtivos (js/57): roda=false quando update() nao roda (pausa, craft, morte, menu) */
function radioJogo(roda){
  if(!roda){
    if(!radPausaJogo){radPausaJogo=true;clearTimeout(radTimer);radPausar();radUI();}
  }else if(radPausaJogo){
    radPausaJogo=false;
    if(radDentro&&RAD.on)radTocar();else radUI();
  }
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){radPausar();}
  else if(radDentro&&RAD.on&&!radPausaJogo)radTocar();
});
setInterval(()=>{if(radEl){radVolume();}},500);

(function(){
  const lig=(id,fn)=>{const b=radEl$(id);if(!b)return;b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();try{aud();}catch(_){}fn();});};
  lig('v-radio',()=>{const s=radEl$('radio-strip');radPopup(!(s&&!s.classList.contains('hide')));});   // abre se esta escondida (inclusive depois do sumico automatico), fecha se esta visivel
  lig('rs-prox',()=>radProxima(true));
  lig('rs-parar',()=>radParar());
  lig('rs-fechar',()=>radPopup(false));
  const h=radEl$('veh-hud');if(h)hydratePx(h);
})();
