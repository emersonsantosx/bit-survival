/* ============ NOTAS DE ATUALIZACAO (tela NOVIDADES) =====   A VERSAO DO JOGO e a primeira entrada de NOTAS. Versionamento Semantico:
     MAJOR (2.0.0) = save antigo deixa de funcionar (o multiplayer ja exige a mesma versao, ver js/44-versao.js)
     MINOR (1.3.0) = conteudo ou funcao nova
     PATCH (1.2.1) = correcao ou ajuste
   Cada PR que muda o jogo: nova entrada NO TOPO, e o mesmo numero no config.xml, no package.json e nos ?v= do index.html (tests/teste-novidades.js confere).
   Texto para o jogador (com acentos), sem detalhe tecnico. PR so de teste ou documentacao nao muda a versao.
   A tela abre sozinha no menu uma vez a cada versao nova e reabre pelo botao da versao no canto do menu. */
(function(){
const NOTAS=[
 {v:'1.60.3',data:'29/12/2026',titulo:'Ajustes e melhorias',melhor:['Ajustes e melhorias no jogo.']},
 {v:'1.60.2',data:'29/12/2026',titulo:'Ajustes e melhorias',melhor:['Ajustes e melhorias no jogo.']},
 {v:'1.60.1',data:'29/12/2026',titulo:'Ajustes e melhorias',melhor:['Ajustes e melhorias no jogo.']},
 {v:'1.60.0',data:'28/12/2026',titulo:'Novidades e melhorias',novo:['Novidades no jogo.'],melhor:['Melhorias no jogo.']},
 {v:'1.59.0',data:'28/12/2026',titulo:'Novidades',novo:['Novidades no jogo.']},
 {v:'1.58.0',data:'27/12/2026',titulo:'Melhorias e correções',melhor:['Melhorias na cidade.'],corr:['Correções de problemas conhecidos.']},
 {v:'1.57.4',data:'26/12/2026',titulo:'Ajustes e melhorias',melhor:['Ajustes e melhorias no jogo.']},
 {v:'1.57.3',data:'26/12/2026',titulo:'Ajustes e melhorias',melhor:['Ajustes e melhorias no jogo.']},
 {v:'1.57.2',data:'26/12/2026',titulo:'Ajustes e melhorias',melhor:['Ajustes e melhorias no jogo.']},
 {v:'1.57.1',data:'24/12/2026',titulo:'Ajustes e melhorias',melhor:['Ajustes e melhorias no jogo.']},
 {v:'1.57.0',data:'24/12/2026',titulo:'Novidades',novo:['Novidades no jogo.']},
 {v:'1.56.0',data:'23/12/2026',titulo:'Novidades',novo:['Novidades no jogo.']},
 {v:'1.55.0',data:'23/12/2026',titulo:'Novidades',novo:['Novidades no jogo.']},
 {v:'1.54.0',data:'23/12/2026',titulo:'Novidades',novo:['Novidades no jogo.']},
 {v:'1.53.2',data:'23/12/2026',titulo:'Ajustes e melhorias',melhor:['Ajustes e melhorias no jogo.']},
 {v:'1.53.1',data:'23/12/2026',titulo:'Ajustes e melhorias',melhor:['Ajustes e melhorias no jogo.']},
 {v:'1.53.0',data:'22/12/2026',titulo:'Novidades',novo:['Novidades no jogo.']},
 {v:'1.52.0',data:'22/12/2026',titulo:'Melhorias no jogo',melhor:['Melhorias na cidade.']},
 {v:'1.51.0',data:'22/12/2026',titulo:'Novidades',novo:['Novidades no jogo.']},
 {v:'1.50.5',data:'22/12/2026',titulo:'Correções no jogo',corr:['Correções de problemas conhecidos.']},
 {v:'1.50.4',data:'21/12/2026',titulo:'Ajustes e melhorias',melhor:['Ajustes e melhorias no jogo.']},
 {v:'1.50.3',titulo:'Ajustes e melhorias',melhor:['Ajustes e melhorias no jogo.']},
  {v:'1.50.2',data:'21/12/2026',titulo:'Ajustes e melhorias',melhor:[
    'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.50.1',data:'21/12/2026',titulo:'Ajustes e melhorias',melhor:[
    'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.50.0',data:'21/12/2026',titulo:'Novidades',novo:[
    'Novidades no jogo.'
  ]},
  {v:'1.49.1',data:'20/12/2026',titulo:'Ajustes e melhorias',melhor:[
    'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.49.0',data:'20/12/2026',titulo:'Novidades',novo:[
    'Novidades no jogo.'
  ]},
  {v:'1.48.0',data:'20/12/2026',titulo:'Novidades',novo:[
    'Novidades no jogo.'
  ]},
  {v:'1.47.0',data:'20/12/2026',titulo:'Novidades',novo:[
    'Novidades no jogo.'
  ]},
  {v:'1.46.7',data:'20/12/2026',titulo:'Ajustes e melhorias',melhor:[
    'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.46.6',data:'20/12/2026',titulo:'Ajustes e melhorias',melhor:[
    'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.46.5',data:'20/12/2026',titulo:'Ajustes e melhorias',melhor:[
    'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.46.4',data:'20/12/2026',titulo:'Ajustes e melhorias',melhor:[
    'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.46.3',data:'20/12/2026',titulo:'Ajustes e melhorias',melhor:[
    'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.46.2',data:'20/12/2026',titulo:'Ajustes e melhorias',melhor:[
    'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.46.1',data:'20/12/2026',titulo:'Ajustes e melhorias',melhor:[
   'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.46.0',data:'20/12/2026',titulo:'Novidades',novo:[
   'Novidades no jogo.'
  ]},
  {v:'1.45.2',data:'19/12/2026',titulo:'Ajustes e melhorias',melhor:[
   'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.45.1',data:'19/12/2026',titulo:'Ajustes e melhorias',melhor:[
   'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.45.0',data:'19/12/2026',titulo:'Novidades',novo:[
   'Novidades no jogo.'
  ]},
  {v:'1.44.3',data:'18/12/2026',titulo:'Ajustes e melhorias',melhor:['Ajustes e melhorias no jogo.']},
  {v:'1.44.2',data:'18/12/2026',titulo:'Ajustes e melhorias',melhor:[
   'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.44.1',data:'18/12/2026',titulo:'Ajustes e melhorias',melhor:[
   'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.44.0',data:'18/12/2026',titulo:'Novidades',novo:[
   'Novidades no jogo.'
  ]},
  {v:'1.43.9',data:'18/12/2026',titulo:'Ajustes e melhorias',melhor:[
   'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.43.8',data:'17/12/2026',titulo:'Ajustes e melhorias',melhor:[
   'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.43.7',data:'17/12/2026',titulo:'Ajustes e melhorias',melhor:[
   'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.43.6',data:'17/12/2026',titulo:'Ajustes e melhorias',melhor:[
   'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.43.5',data:'17/12/2026',titulo:'Ajustes e melhorias',melhor:[
   'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.43.4',data:'17/12/2026',titulo:'Ajustes e melhorias',melhor:[
   'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.43.3',data:'17/12/2026',titulo:'Ajustes e melhorias',melhor:[
   'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.43.2',data:'17/12/2026',titulo:'Ajustes e melhorias',melhor:[
   'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.43.1',data:'17/12/2026',titulo:'Ajustes e melhorias',melhor:[
   'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.43.0',data:'17/12/2026',titulo:'Novidades',novo:[
   'Nova tela de carregamento depois da abertura, com barra de progresso e dicas do jogo.'
  ]},
  {v:'1.42.1',data:'17/12/2026',titulo:'Ajustes e melhorias',melhor:[
   'Ajustes e melhorias no jogo.'
  ]},
  {v:'1.42.0',data:'17/12/2026',titulo:'Novidades',novo:[
   'Nova tela de abertura da emery. ao entrar no jogo, com o logo sendo digitado.'
  ]},
  {v:'1.41.0',data:'17/12/2026',titulo:'Novidades',novo:[
   'Novidades no jogo.'
  ]},
  {v:'1.40.0',data:'16/12/2026',titulo:'Novidades',novo:[
   'Novidades no jogo.'
  ]},
  {v:'1.39.0',data:'16/12/2026',titulo:'Novidades',novo:[
   'Novidades no jogo.'
  ]},
  {v:'1.38.0',data:'16/12/2026',titulo:'Novidades',novo:[
    'Novidades no jogo.'
  ]},
  {v:'1.37.0',data:'16/12/2026',titulo:'Novidades',novo:[
    'Novidades no jogo.'
  ]},
{v:'1.36.5',data:'16/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.36.4',data:'15/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.36.3',data:'15/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.36.2',data:'15/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.36.1',data:'15/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.36.0',data:'15/12/2026',titulo:'Novidades',novo:[
  'Novidades no jogo.'
]},
{v:'1.35.5',data:'15/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.35.4',data:'15/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.35.3',data:'15/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.35.2',data:'15/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.35.1',data:'15/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.35.0',data:'15/12/2026',titulo:'Novidades',novo:[
  'Novidades no jogo.'
]},
  {v:'1.34.0',data:'15/12/2026',titulo:'Novidades',novo:['Novidades no jogo.']},
  {v:'1.33.0',data:'15/12/2026',titulo:'Novidades',novo:['Novidades no jogo.']},
  {v:'1.32.0',data:'15/12/2026',titulo:'Novidades',novo:[
  'Novidades no jogo.'
]},
{v:'1.31.2',data:'14/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.31.1',data:'14/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.31.0',data:'14/12/2026',titulo:'Novidades',novo:[
  'Novidades no jogo.'
]},
{v:'1.30.0',data:'14/12/2026',titulo:'Novidades',novo:[
  'Novidades no jogo.'
],melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.29.0',data:'14/12/2026',titulo:'Novidades',novo:[
  'Novidades no jogo.'
]},
{v:'1.28.2',data:'13/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.28.1',data:'13/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.28.0',data:'13/12/2026',titulo:'Novidades',novo:[
  'Novidades no jogo.'
]},
{v:'1.27.9',data:'13/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.27.8',data:'13/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.27.7',data:'13/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.27.6',data:'13/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.27.5',data:'13/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.27.4',data:'13/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.27.3',data:'13/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.27.2',data:'13/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.27.1',data:'13/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.27.0',data:'12/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.26.1',data:'12/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.26.0',data:'12/12/2026',titulo:'Novidades',novo:[
  'Novidades no jogo.'
]},
{v:'1.25.0',data:'12/12/2026',titulo:'Novidades',novo:[
  'Novidades no jogo.'
]},
{v:'1.24.0',data:'12/12/2026',titulo:'Novidades',novo:[
  'Novidades no jogo.'
]},
{v:'1.23.9',data:'12/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.23.8',data:'12/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.23.7',data:'12/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.23.6',data:'12/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.23.5',data:'12/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.23.4',data:'12/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.23.3',data:'12/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.23.2',data:'12/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.23.1',data:'12/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.23.0',data:'12/12/2026',titulo:'Novidades',novo:[
  'Novidades no jogo.'
]},
{v:'1.22.0',data:'11/12/2026',titulo:'Novidades',novo:[
  'Novidades no jogo.'
]},
{v:'1.21.3',data:'11/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.21.2',data:'11/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.21.1',data:'11/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.21.0',data:'11/12/2026',titulo:'Novidades',novo:[
  'Novidades no jogo.'
]},
{v:'1.20.9',data:'11/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.20.8',data:'11/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.20.5',data:'11/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.20.4',data:'11/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.20.3',data:'11/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.20.2',data:'11/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.20.1',data:'11/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.20.0',data:'11/12/2026',titulo:'Novidades',novo:[
  'Novidades no jogo.'
]},
{v:'1.19.8',data:'10/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.19.7',data:'10/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.19.6',data:'10/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.19.5',data:'10/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.19.4',data:'10/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.19.3',data:'10/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.19.2',data:'10/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.19.1',data:'10/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.19.0',data:'10/12/2026',titulo:'Novidades',novo:[
  'Novidades no jogo.'
]},
{v:'1.18.1',data:'10/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.18.0',data:'09/12/2026',titulo:'Novidades',novo:[
  'Novidades no jogo.'
]},
{v:'1.17.1',data:'09/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.17.0',data:'09/12/2026',titulo:'Novidades e ajustes',novo:[
  'Novidades no jogo.'
],melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.16.3',data:'08/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.16.2',data:'08/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.16.1',data:'08/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.16.0',data:'08/12/2026',titulo:'Novidades e ajustes',novo:[
  'Conteúdo novo no jogo.'
],melhor:[
  'Melhorias no jogo.'
]},
{v:'1.15.0',data:'08/12/2026',titulo:'Novidades e ajustes',novo:[
  'Conteúdo novo no jogo.'
],melhor:[
  'Melhorias visuais no jogo.'
]},
{v:'1.14.1',data:'08/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.14.0',data:'08/12/2026',titulo:'Novidades e ajustes',novo:[
  'Conteúdo novo no jogo.'
],melhor:[
  'Melhorias visuais no jogo.'
]},
{v:'1.13.12',data:'08/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.13.11',data:'07/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.13.10',data:'07/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.13.9',data:'07/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.13.8',data:'06/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.13.7',data:'06/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.13.6',data:'06/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.13.5',data:'06/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.13.4',data:'06/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.13.3',data:'06/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.13.2',data:'06/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.13.1',data:'06/12/2026',titulo:'Correções no jogo',corr:[
  'Correções de problemas conhecidos.'
]},
{v:'1.13.0',data:'06/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.12.0',data:'05/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Melhorias visuais no jogo.'
]},
{v:'1.11.0',data:'05/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Melhorias visuais no jogo.'
]},
{v:'1.10.2',data:'04/12/2026',titulo:'Pequenos ajustes',melhor:[
  'Pequenos ajustes no jogo.'
]},
{v:'1.10.1',data:'03/12/2026',titulo:'Correções no jogo',corr:[
  'Correções de problemas conhecidos.'
]},
{v:'1.10.0',data:'03/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Melhorias visuais no jogo.'
]},
{v:'1.9.0',data:'03/12/2026',titulo:'Novidades e ajustes',novo:[
  'Conteúdo novo no jogo.'
],melhor:[
  'Ajustes e melhorias gerais.'
]},
{v:'1.8.0',data:'03/12/2026',titulo:'Novidades e ajustes',novo:[
  'Conteúdo novo no jogo.'
],melhor:[
  'Ajustes e melhorias gerais.'
]},
{v:'1.7.4',data:'02/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.7.3',data:'02/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.7.2',data:'02/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.7.1',data:'02/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.7.0',data:'02/12/2026',titulo:'Novidades e ajustes',novo:[
  'Conteúdo novo no jogo.'
],melhor:[
  'Ajustes e melhorias gerais.'
]},
{v:'1.6.3',data:'02/12/2026',titulo:'Ajustes e melhorias',melhor:[
  'Ajustes e melhorias no jogo.'
]},
{v:'1.6.2',data:'02/12/2026',titulo:'Pequenos ajustes',melhor:[
  'Pequenos ajustes no jogo.'
]},
{v:'1.6.1',data:'02/12/2026',titulo:'Novidades e ajustes',novo:[
  'Conteúdo novo no jogo.'
],melhor:[
  'Ajustes e melhorias gerais.'
]},
{v:'1.3.1',data:'30/11/2026',titulo:'Ajuste no aplicativo',corr:[
  'Correção no aplicativo para Android.'
]},
{v:'1.3.0',data:'30/11/2026',titulo:'Mais segurança online',novo:[
  'Novos avisos no jogo.'
],melhor:[
  'Multiplayer mais confiável.'
]},
{v:'1.2.0',data:'30/11/2026',titulo:'Fique por dentro',novo:[
  'Nova tela para acompanhar as atualizações.'
]},
{v:'1.1.0',data:'30/11/2026',titulo:'Grande atualização',novo:[
  'Conteúdo novo em várias partes do mundo.'
],melhor:[
  'Várias melhorias de jogabilidade, visual e som.'
],corr:[
  'Correções de problemas conhecidos.'
]},
{v:'1.0.1',data:'27/11/2026',titulo:'Chegada ao celular',novo:[
  'Novo jeito de jogar, direto no celular.'
]},
{v:'1.0.0',data:'até 26/11/2026',titulo:'Primeira versão',novo:[
  'Primeira versão do jogo.'
]},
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
  if(!aberta()||(window.PRIV&&window.PRIV.aberta())||(e.code!=='Escape'&&e.code!=='Enter'))return;   // a tela de privacidade (js/55) fica por cima e cuida das teclas
  e.preventDefault();e.stopImmediatePropagation();fechar();
},true);
/* Navegador controlado por automacao (testes) nao abre sozinho, para a tela nao cobrir o menu; o teste desta tela liga com __novidadesAuto */
if(vista()!==VERSAO&&(!navigator.webdriver||window.__novidadesAuto))abrir();
window.GAME_VERSION=VERSAO;
window.NOVIDADES={notas:NOTAS,abrir:abrir,fechar:fechar,aberta:aberta};
})();
