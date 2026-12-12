/* ============ TELA DE PRIVACIDADE ============
   Aparece sozinha na primeira vez que o jogo abre (link e APK) e de novo se o texto mudar (VERSAO_TEXTO). Fica por cima das Novidades.
   O aceite fica so neste aparelho (localStorage 'minisurv_privacidade'), fora do backup: cada aparelho mostra a tela uma vez.
   Depois dá para rever o texto em Configuracoes > DADOS > POLITICA DE PRIVACIDADE (o botao vira FECHAR).
   O texto completo e a pagina privacidade.html (GitHub Pages). Se o jogo passar a usar algo novo (voz, anuncios, contas),
   atualizar a pagina E trocar VERSAO_TEXTO, para a tela pedir o aceite de novo.
   Navegador controlado por automacao (testes) nao abre sozinho, para a tela nao cobrir o menu; o teste desta tela liga com __privacidadeAuto. */
(function(){
const CHAVE='minisurv_privacidade', VERSAO_TEXTO='2026-12-12-voz';
const el=id=>document.getElementById(id);
function aceita(){try{return localStorage.getItem(CHAVE)===VERSAO_TEXTO;}catch(e){return false;}}
function marcar(){try{localStorage.setItem(CHAVE,VERSAO_TEXTO);}catch(e){}}
const aberta=()=>!el('privscr').classList.contains('hide');
function abrir(){
  const ja=aceita();
  el('privOk').textContent=ja?'FECHAR':'ACEITAR E JOGAR';
  el('privAviso').hidden=ja;
  el('privTxt').scrollTop=0;
  el('privscr').classList.remove('hide');
  try{el('privOk').focus({preventScroll:true});}catch(e){}
}
function fechar(){
  if(!aberta())return;
  marcar();
  el('privscr').classList.add('hide');
}
el('privOk').addEventListener('click',()=>{try{aud();}catch(e){}fechar();});
el('btnPrivacidade').addEventListener('click',()=>{try{aud();}catch(e){}abrir();});
/* Enter aceita; Esc so fecha quando o texto ja foi aceito (na primeira vez nao dá para pular) */
window.addEventListener('keydown',e=>{
  if(!aberta())return;
  if(e.code==='Enter'||(e.code==='Escape'&&aceita())){
    if(document.activeElement&&document.activeElement.id==='privLer'&&e.code==='Enter')return;   // Enter no link abre o link
    e.preventDefault();e.stopImmediatePropagation();fechar();
  }
},true);
if(!aceita()&&(!navigator.webdriver||window.__privacidadeAuto))abrir();
window.PRIV={abrir:abrir,fechar:fechar,aberta:aberta,aceita:aceita,chave:CHAVE,versaoTexto:VERSAO_TEXTO};
})();
