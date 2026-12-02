/* ============ NOTAS DE ATUALIZACAO (tela NOVIDADES) ============
   A VERSAO DO JOGO e a primeira entrada de NOTAS. Versionamento Semantico:
     MAJOR (2.0.0) = save antigo deixa de funcionar (o multiplayer ja exige a mesma versao, ver js/44-versao.js)
     MINOR (1.3.0) = conteudo ou funcao nova
     PATCH (1.2.1) = correcao ou ajuste
   Cada PR que muda o jogo: nova entrada NO TOPO, e o mesmo numero no config.xml, no package.json e nos ?v= do index.html (tests/teste-novidades.js confere).
   Texto para o jogador (com acentos), sem detalhe tecnico. PR so de teste ou documentacao nao muda a versao.
   A tela abre sozinha no menu uma vez a cada versao nova e reabre pelo botao da versao no canto do menu. */
(function(){
const NOTAS=[
{v:'1.6.0',data:'01/12/2026',titulo:'Ela vem atrás',novo:[
  'As assombrações agora aparecem de verdade nas casas assombradas: algo está errado antes de você vê-la, e depois ela vem atrás de você.',
  'Cada uma se esconde em um cômodo da casa. Quando você a encontra, ela some, e é aí que começa a perseguição.'
],melhor:[
  'Olhar para ela faz parar, mas não por muito tempo. Sair da casa é a única saída.',
  'Portas fechadas atrasam um pouco quem vem atrás de você.'
]},
{v:'1.5.0',data:'01/12/2026',titulo:'Cara a cara',novo:[
  'Ser pego por uma assombração agora é um susto de verdade, e cada uma tem o próprio grito. Se prefere se preparar, confira o volume.',
  'O celular vibra na hora do susto (em aparelhos que permitem).'
],melhor:[
  'A assombração não tira mais vida só de aparecer. Em compensação, se ela pegar você, a morte é na hora.',
  'Com a opção "Tremor de tela" desligada, o susto não treme nem vibra.'
]},
{v:'1.4.0',data:'01/12/2026',titulo:'Novas assombrações',novo:[
  'Três assombrações diferentes rondam casas, cabanas e apartamentos. Cada construção assombrada tem sempre a mesma.'
],melhor:[
  'Elas têm a altura do personagem, viram o rosto para quem está olhando e fazem sombra no chão.'
]},
{v:'1.3.1',data:'30/11/2026',titulo:'Música no app',corr:[
  'No app Android, a música começa a tocar assim que o jogo abre.'
]},
{v:'1.3.0',data:'30/11/2026',titulo:'Aviso de versão antiga',novo:[
  'O multiplayer avisa quando o seu jogo está desatualizado.',
  'No navegador, o botão ATUALIZAR AGORA baixa a versão nova sem apagar o progresso.',
  'Ao entrar numa sala com versões diferentes, o aviso diz quem precisa atualizar.'
],melhor:[
  'Só jogadores com a mesma versão entram na mesma sala.'
]},
{v:'1.2.0',data:'30/11/2026',titulo:'Notas de atualização',novo:[
  'Esta tela: ao entrar no jogo depois de uma atualização, você vê o que mudou.',
  'O número da versão aparece no menu. Toque nele para reler as notas.'
]},
{v:'1.1.0',data:'30/11/2026',titulo:'Interiores, gore e construções',novo:[
  'Posto de vigia na floresta: suba pela escada, ande na passarela e entre na cabine.',
  'Interiores próprios para lojas, serviços, casas, cabanas, celeiros, galpões, bases militares, apartamentos e escritórios.',
  'Gore: os zumbis são destroçados conforme a arma, ficam feridos, podem perder braço ou pernas (sem pernas, se arrastam bem mais devagar).',
  'Sons de carne e osso, mortes especiais do Inchado, do Yeti e do Chefe e pegadas de sangue.',
  'Fogueira, poço, barraca e estufa: ao fabricar, você escolhe o lugar exato.',
  'Arbustos e cactos podem ser quebrados.',
  'Multiplayer: o ponto marcado no mapa aparece para todos.'
],melhor:[
  'O clima chega aos poucos, evolui e passa.',
  'Na cidade, a chuva não forma mais poças no asfalto.',
  'Lagos sem vitórias-régias e lago da floresta sem a ilhota.',
  'Som de toque dos menus mais audível e suave.',
  'Bater em plantas tem som próprio.',
  'Ferramentas que vão para a caixa de ferramentas saem do crafting depois de fabricadas.'
],corr:[
  'Copas das árvores não somem mais sob os telhados.',
  'A luz da lanterna do aliado não atravessa mais paredes.',
  'Pássaros não cantam mais durante a chuva.'
]},
{v:'1.0.1',data:'27/11/2026',titulo:'App para Android',novo:[
  'O app abre deitado e em tela cheia, com os botões afastados da câmera.',
  'O jogo solo funciona sem internet.',
  'O botão voltar fecha telas e pausa a partida.',
  'Ao minimizar, o progresso é salvo e o som para.'
],melhor:[
  'O teclado não cobre mais o chat nem os campos dos menus.',
  'Próximas versões do app atualizam o instalado sem apagar o progresso.',
  'O app passa a se chamar Bit Survival.'
]},
{v:'1.0.0',data:'até 26/11/2026',titulo:'Versão base',novo:[
  'Quatro mapas grandes: floresta, neve, deserto e cidade, com mundos salvos em slots.',
  'Sobrevivência: vida, fome, sede, energia e temperatura, ciclo de dia e noite e clima.',
  'Zumbis, animais, armas, missões e conquistas.',
  'Coleta, fabricação, pesca, baú, poço, troncos e lanterna.',
  'Plantação, árvores frutíferas e construção com cercas, portões, paredes, pisos, telhados e camas.',
  'Veículos com motorista e passageiro.',
  'Multiplayer para até 4 jogadores, com sala, chat e marcador no mapa.',
  'Visual em pixel art nas telas e nos controles, no celular e no computador.'
]}
];
const SECOES=[['novo','NOVIDADES'],['melhor','MELHORIAS'],['corr','CORREÇÕES']];
const VERSAO=NOTAS[0].v, CHAVE='minisurv_novidades';
const el=id=>document.getElementById(id);
const novo=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
function vista(){try{return localStorage.getItem(CHAVE);}catch(e){return null;}}
function marcar(){try{localStorage.setItem(CHAVE,VERSAO);}catch(e){}}
function montar(){
  const lista=el('newsList');lista.textContent='';
  NOTAS.forEach((n,i)=>{
    const bloco=novo('section','news-ver'+(i?'':' open atual'));
    const cab=novo('button','news-head');cab.type='button';cab.setAttribute('aria-expanded',i?'false':'true');
    cab.append(novo('b','',"v"+n.v),novo('span','news-tit',n.titulo),novo('small','',n.data),novo('i','news-seta'));
    cab.addEventListener('click',()=>{cab.setAttribute('aria-expanded',bloco.classList.toggle('open')?'true':'false');});
    const corpo=novo('div','news-body');
    for(const [k,nome] of SECOES){
      if(!n[k])continue;
      const ul=novo('ul');for(const t of n[k])ul.appendChild(novo('li','',t));
      corpo.append(novo('h3','news-sec '+k,nome),ul);
    }
    bloco.append(cab,corpo);lista.appendChild(bloco);
  });
}
const aberta=()=>!el('newsscr').classList.contains('hide');
function abrir(){montar();el('newsscr').classList.remove('hide');el('newsList').scrollTop=0;}
function fechar(){if(!aberta())return;marcar();el('newsscr').classList.add('hide');}
el('btnNews').querySelector('b').textContent='v'+VERSAO;
el('btnNews').addEventListener('click',()=>{try{aud();}catch(e){}abrir();});
el('newsClose').addEventListener('click',fechar);
window.addEventListener('keydown',e=>{
  if(!aberta()||(e.code!=='Escape'&&e.code!=='Enter'))return;
  e.preventDefault();e.stopImmediatePropagation();fechar();
},true);
/* Navegador controlado por automacao (testes) nao abre sozinho, para a tela nao cobrir o menu; o teste desta tela liga com __novidadesAuto */
if(vista()!==VERSAO&&(!navigator.webdriver||window.__novidadesAuto))abrir();
window.GAME_VERSION=VERSAO;
window.NOVIDADES={notas:NOTAS,abrir:abrir,fechar:fechar,aberta:aberta};
})();
