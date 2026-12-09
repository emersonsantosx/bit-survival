/* ============ BACKUP DOS SAVES (CONFIGURACOES > DADOS) ============
   EXPORTAR: junta tudo o que o jogador nao quer perder (os 4 slots, conquistas, skin, nome, melhor marca, opcoes, progresso do multiplayer e a marca do
   fantasma) em UM arquivo .json. No navegador o arquivo e baixado; no app (APK) abre a janela do Android "salvar como" (android/app.js + android/plugin-bit).
   IMPORTAR: le o arquivo, confere tudo e so entao pede confirmacao (um segundo toque) antes de substituir o que ha no aparelho.
   Nada fora da lista abaixo e lido nem gravado, e um arquivo estranho nunca apaga save nenhum. */
const BK_KEY=/^minisurv_(save_[1-4]|cfg|skin|name|best|ach|fantasma_luz|guest_[a-z]+_\d+)$/;
const BK_MAX_VALOR=3e6, BK_MAX_TOTAL=12e6;   // um save grande tem uns 160 KB: o limite so barra arquivo errado ou malicioso
function backupChaves(){
  const o=[];
  try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&BK_KEY.test(k))o.push(k);}}catch(e){}
  return o.sort();
}
function backupMontar(){
  const dados={};
  for(const k of backupChaves()){try{const v=localStorage.getItem(k);if(typeof v==='string')dados[k]=v;}catch(e){}}
  return {jogo:'bit-survival',backup:1,versao:(typeof VERSAO!=='undefined'?VERSAO:''),em:Date.now(),dados};
}
/* confere um texto de backup. Devolve {ok:true,dados,slots,em} ou {ok:false,erro} */
function backupLer(texto){
  let o=null;
  try{o=JSON.parse(texto);}catch(e){return {ok:false,erro:'O arquivo não é um backup do Bit Survival.'};}
  if(!o||o.jogo!=='bit-survival'||o.backup!==1||!o.dados||typeof o.dados!=='object'||Array.isArray(o.dados))return {ok:false,erro:'O arquivo não é um backup do Bit Survival.'};
  const dados={};let total=0,slots=0;
  for(const k of Object.keys(o.dados)){
    if(!BK_KEY.test(k))continue;   // chave desconhecida: ignorada
    const v=o.dados[k];
    if(typeof v!=='string'||v.length>BK_MAX_VALOR)return {ok:false,erro:'O backup está corrompido.'};
    total+=v.length;if(total>BK_MAX_TOTAL)return {ok:false,erro:'O backup é grande demais para ser um backup do jogo.'};
    if(/^minisurv_(save_|cfg$|ach$|guest_)/.test(k)){   // estes guardam JSON: precisa ser um objeto
      let j=null;try{j=JSON.parse(v);}catch(e){return {ok:false,erro:'O backup está corrompido ('+k.replace('minisurv_','')+').'};}
      if(!j||typeof j!=='object'||Array.isArray(j))return {ok:false,erro:'O backup está corrompido ('+k.replace('minisurv_','')+').'};
      if(/^minisurv_save_/.test(k)&&!(Number.isFinite(j.v)&&Number.isFinite(j.seed)&&j.seed>0&&j.P&&typeof j.P==='object'))return {ok:false,erro:'O backup está corrompido ('+k.replace('minisurv_','')+').'};
    }else if(k==='minisurv_skin'&&!/^[0-7]$/.test(v))continue;
    else if(k==='minisurv_best'&&!Number.isFinite(+v))continue;
    else if(k==='minisurv_name'&&v.length>40)continue;
    if(/^minisurv_save_/.test(k))slots++;
    dados[k]=v;
  }
  if(!Object.keys(dados).length)return {ok:false,erro:'Não há nada para restaurar neste arquivo.'};
  return {ok:true,dados,slots,em:+o.em||0};
}
/* grava no aparelho. Devolve quantas chaves foram gravadas (0 se o armazenamento recusou) */
function backupAplicar(dados){
  let n=0;
  for(const k of Object.keys(dados)){
    if(!BK_KEY.test(k))continue;
    try{localStorage.setItem(k,dados[k]);n++;}catch(e){return 0;}
  }
  return n;
}
function backupNome(){const d=new Date(),p=n=>String(n).padStart(2,'0');return 'bit-survival-backup-'+d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'.json';}

(function(){
  const msg=t=>{const e=$('bkMsg');if(e)e.textContent=t||'';};
  const bExp=$('btnBkExport'),bImp=$('btnBkImport'),arq=$('bkFile');
  if(!bExp||!bImp||!arq)return;
  let pend=null,pendT=0;
  const soltar=()=>{pend=null;clearTimeout(pendT);bImp.textContent='IMPORTAR BACKUP';};
  const emPartida=()=>{const h=$('hud');return !!h&&!h.classList.contains('hide');};
  function exportar(){
    soltar();
    if(state==='play'&&typeof saveGame==='function'){try{saveGame();}catch(e){}}   // inclui o que mudou desde o ultimo salvamento automatico
    const b=backupMontar(),slots=Object.keys(b.dados).filter(k=>/^minisurv_save_/.test(k)).length;
    if(!slots&&Object.keys(b.dados).length<2){msg('Não há nada para guardar ainda.');return;}
    const texto=JSON.stringify(b),nome=backupNome();
    const ok=()=>msg('Backup salvo ('+slots+(slots===1?' save':' saves')+'): '+nome);
    if(typeof window.apkSalvarArquivo==='function'){   // app Android: janela "salvar como" do sistema
      window.apkSalvarArquivo(nome,texto,ok,e=>msg(e==='cancelado'?'Backup cancelado.':'Não foi possível salvar o arquivo.'));
      return;
    }
    try{
      const url=URL.createObjectURL(new Blob([texto],{type:'application/json'}));
      const a=document.createElement('a');a.href=url;a.download=nome;document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),4000);ok();
    }catch(e){msg('Não foi possível salvar o arquivo.');}
  }
  function escolher(){
    if(pend){   // segundo toque: confirma
      const n=backupAplicar(pend.dados);soltar();
      if(!n){msg('Não foi possível restaurar: sem espaço no aparelho.');return;}
      msg('Backup restaurado. Reiniciando...');
      setTimeout(()=>{try{location.reload();}catch(e){}},700);
      return;
    }
    if(emPartida()||(typeof MP!=='undefined'&&MP.active)){msg('Importe pelo menu inicial, fora de uma partida.');return;}
    arq.value='';arq.click();
  }
  arq.addEventListener('change',()=>{
    const f=arq.files&&arq.files[0];if(!f)return;
    if(f.size>BK_MAX_TOTAL){msg('O arquivo é grande demais para ser um backup do jogo.');return;}
    const r=new FileReader();
    r.onerror=()=>msg('Não foi possível ler o arquivo.');
    r.onload=()=>{
      const l=backupLer(String(r.result||''));
      if(!l.ok){msg(l.erro);return;}
      pend=l;bImp.textContent='TOQUE PARA CONFIRMAR';clearTimeout(pendT);pendT=setTimeout(()=>{soltar();msg('');},10000);
      const data=l.em?new Date(l.em).toLocaleDateString('pt-BR'):'';
      msg('Backup'+(data?' de '+data:'')+' com '+l.slots+(l.slots===1?' save':' saves')+'. Toque em CONFIRMAR para substituir o que há neste aparelho.');
    };
    r.readAsText(f);
  });
  bExp.addEventListener('click',()=>{aud();exportar();});
  bImp.addEventListener('click',()=>{aud();escolher();});
  document.querySelectorAll('.cfg-hubbtn,#btnBackCfg').forEach(b=>b.addEventListener('click',()=>{soltar();msg('');}));
})();
