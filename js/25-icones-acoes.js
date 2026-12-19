/* ============ ICONES DAS ACOES (botao de interagir e botao de sair do veiculo) ============
   Regras do conjunto, para tudo ficar com cara de uma familia so:
   - o icone mostra O QUE VAI ACONTECER (porta fechada = vai abrir? nao: mostra o resultado: ABRIR mostra a porta aberta, FECHAR a porta fechada);
   - entrar/sentar/deitar = seta amarela para BAIXO sobre o objeto; sair/levantar = seta amarela para CIMA;
   - o veiculo muda com o mapa, igual ao do jogo: carro (cidade), quadriciclo (floresta), buggy (deserto) e trenó (neve);
   - 13 colunas de largura, contorno 'k' marrom escuro, mesma paleta PXPAL do resto do jogo, desenhados para escala 3 (botao de 64 px).
   Tudo e PXG (grade de letras) para passar pelo mesmo pxIcon/pxData dos demais icones. */
(function(){
const W=13;
const padTo=(g,w)=>g.map(r=>{const t=Math.max(0,w-r.length),l=Math.floor(t/2);return '.'.repeat(l)+r+'.'.repeat(t-l);});
const ARR_DN=['..YYY..','..YYY..','YYYYYYY','.YYYYY.','..YYY..','...Y...'];   // seta grossa, legivel em 3x
const ARR_UP=ARR_DN.slice().reverse();
const compose=(top,base)=>padTo(top,W).concat([ '.'.repeat(W) ],padTo(base,W));

/* ---- veiculos (lado) ---- */
const CAR=['...kkkkkkk...','..kSbbSbbSk..','.kSSbbSbbSSk.','kkkkkkkkkkkkk','kRRRRRRRRRRYk','kRRRRRRRRRRRk','kKKKkRRRkKKKk','kKSKk...kKSKk','.kKk.....kKk.'];
const ATV=['.....kkk.....','....kSSSkkk..','...kkkkkkRRk.','..kRRRRRRRRRk','.kRRRRRRRRRRk','kKKKkkkkkKKKk','kKSSKRRRkKSSK','kKSSKk..kKSSK','.kKKk....kKKk'];
const BUGGY=['..kkkkkkkkk..','..k..SSS..k..','..kkkkkkkkk..','kOOOOOOOOOOOk','kOOOOOOOOOOYk','.kKKKk.kKKKk.','kKSSKkkkKSSKk','kKSSKk.kKSSKk','.kKKk...kKKk.'];
const SLED=['.............','.kk..........','.kRk.....kkk.','.kRRkkkkkkRRk','.kRRRRRRRRRRk','.kkkkkkkkkkkk','..kk......kk.','kSSSSSSSSSSSk','sSkkkkkkkkkkS'];   // banco com encosto e dois patins
const VEH={car:CAR,atv:ATV,buggy:BUGGY,sled:SLED};

for(const k in VEH){PXG['a_'+k+'_in']=compose(ARR_DN,VEH[k]);PXG['a_'+k+'_out']=compose(ARR_UP,VEH[k]);}

/* ---- tronco e cama ---- */
const LOGB=['.kkkkkkkkkk.','kEeNNNNNNNNk','kEeNnnnnNNNk','kEeNNNNNNNNk','.kkkkkkkkkk.'];
const BED=['NN.........','NN.........','NNWWWBBBBB.','NNWWWBBBBB.','NNNNNNNNNNN','NN.......NN','NN.......NN'];
PXG.a_log_sit=compose(ARR_DN,LOGB);
PXG.a_log_up=compose(ARR_UP,LOGB);
PXG.a_bed_up=compose(ARR_UP,BED);
PXG.a_bed_z=padTo(['.......YYYY','.........Y.','........Y..','.......YYYY'],W).concat(['.'.repeat(W)],padTo(BED,W));

/* ---- sentar, brinquedos, TV, computador e fliperama (arquivo 72) ---- */
PXG.a_bench=['.kkkkkkkkkkk.','kNNNNNNNNNNNk','kNnnnnnnnnnNk','.kkkkkkkkkkk.','kNNNNNNNNNNNk','kNnnnnnnnnnNk','.kkkkkkkkkkk.','.kk.......kk.','.kk.......kk.'];
PXG.a_couch=['..kkkkkkkkk..','.kRRRRRRRRRk.','kRRrRRRRRrRRk','kRRrRRRRRrRRk','kRRRRRRRRRRRk','kRRRRRRRRRRRk','.kkkkkkkkkkk.','.kk.......kk.'];
PXG.a_tv=['..k.......k..','...k.....k...','....k...k....','kkkkkkkkkkkkk','kHHHHHHHHHkSk','kHbbbbbbbHkSk','kHbBBBBBbHkSk','kHbBBBBBbHkSk','kHbbbbbbbHkSk','kHHHHHHHHHkSk','kkkkkkkkkkkkk','.kk.......kk.'];
PXG.a_tv_off=PXG.a_tv.map(r=>r.replace(/b/g,'h').replace(/B/g,'j'));
PXG.a_pc=['.kkkkkkkkkkk.','kSSSSSSSSSSSk','kSKbbbbbbbKSk','kSKbBBbbbbKSk','kSKbbbBBbbKSk','kSKbbbbbbbKSk','kSSSSSSSSSSSk','.kkkkkSkkkkk.','....kkSkk....','kHhHhHhHhHhHk','.kkkkkkkkkkk.'];
PXG.a_arcade=['...kkkkkkk...','..kBBBBBBBk..','..kYYYYYYYk..','..kKbbbbbKk..','..kKbRbGbKk..','..kKbbbbbKk..','..kBBBBBBBk..','.kBBRBBBYBBk.','.kBBBBBBBBBk.','..kBBBBBBBk..','..kkkkkkkkk..'];
PXG.a_swing=['kkkkkkkkkkkkk','k...........k','k...k...k...k','k...k...k...k','k...k...k...k','k..kkkkkkk..k','k..kYYYYYk..k','k...kkkkk...k'];
PXG.a_seesaw=['...........kk','.........kkYk','.......kkYYk.','.....kkYYk...','...kkYYk.....','.kYYkk.kSk...','.kkk..kSSSk..','.....kkkkkkk.'];
PXG.a_carousel=['.....kYk.....','....kYYYk....','...kRRRRRk...','..kRRkWkRRk..','.kRRRRkRRRRk.','kBBBBBBBBBBBk','kbbbbbbbbbbbk','.kkkkkkkkkkk.'];
PXG.a_slide=['.kk..........','.kYk.........','.kYYk........','.kYkkk.......','.kYk.kSk.....','.kk...kSSk...','.k.....kSSk..','.k.......kSSk','kkk.......kkk'];

/* ---- portas, portao e bau (mostram o resultado da acao) ---- */
PXG.a_door=['.kkkkkkkkk.','kNNNNNNNNNk','kNnnnnnnnNk','kNnNNNNNnNk','kNnNnnnNnNk','kNnNnnnNnNk','kNnNNNNNnNk','kNnnnnnnYNk','kNnnnnnnnNk','kNnnnnnnnNk','kNnnnnnnnNk','kkkkkkkkkkk'];
PXG.a_door_open=['.kkkkkkkkk.','kNNNNNNNNNk','kNKKKKKKKNk','kNnKKKKKKNk','kNnnKKYKKNk','kNnnKKKKKNk','kNnnKKKKKNk','kNnnKKKKKNk','kNnKKKKKKNk','kNnKKKKKKNk','kNKKKKKKKNk','kkkkkkkkkkk'];
PXG.a_gate_open=['kNk.......kNk','kNk.....kkkNk','kNk..kkkNNNNk','kNkkkNkNkNkNk','kNkNkNkNkNkNk','kNk.kkkNNNNNk','kNk.....kkkNk','kNk.......kNk','kkk.......kkk'];   // folha ripada girada em perspectiva, presa ao poste da direita
PXG.a_chest_open=['.kkkkkkkkk.','kNNNNNNNNNk','kNeeeeeeeNk','kNNNNNNNNNk','.kkkkkkkkk.','...........','kkkkkkkkkkk','kYYYWYYYYYk','kNNNNNNNNNk','kNNNNYNNNNk','kNNNNNNNNNk','.kkkkkkkkk.'];

/* ---- horta ---- */
PXG.a_sprout=['....G.G....','...GGGGG...','....gGg....','.....g.....','.kkkkkkkkk.','kNnNNnNNnNk','kNNnNNNnNNk','.kkkkkkkkk.'];
PXG.a_can=['..kkkkk......','.kSSSSSk..kk.','kSSSSSSSkkSSk','kSssSSSSSSSSk','kSSSSSSSkk.Sk','kSSSSSSSk..kk','.kkkkkkk..B.B','...........B.'];
PXG.a_basket=['...R.R..G...','..RRRRR.GG..','.kRRkRRkG...','kNNNNNNNNNk.','kNnNnNnNnNk.','.kNnNnNnNk..','..kkkkkkkk..'];

/* ---- escolha do icone do botao de interagir ---- */
/* ic = nome do icone; o texto (btnText) segue so como rotulo de acessibilidade. TG = alvo de pickTarget() */
function actionIcon(btnText,TG,P_){
  const vk=window.vehKind?vehKind():'car';
  if(P_.fish)return 'rod';
  if(P_.sleeping)return 'a_bed_up';
  if(P_.sitting)return 'a_log_up';
  if(TG){
    switch(TG.k){
      case'item':{const e=TG.it&&ITEMS[TG.it.t]&&ITEMS[TG.it.t].e;if(e&&pxData(e))return e;break;}   // o proprio icone do item
      case'veh':return 'a_'+vk+'_in';
      case'pet':{const h=P_.hold;if(btnText==='ALIMENTAR'&&h&&ITEMS[h]&&ITEMS[h].e&&pxData(ITEMS[h].e))return ITEMS[h].e;return 'heart';}
      case'log':return 'a_log_sit';
      case'spot':{const sp=TG.sp||{};
        if(sp.kind==='tv')return sp.ref&&sp.ref.on?'a_tv':'a_tv_off';
        if(sp.kind==='pc')return 'a_pc';if(sp.kind==='arc')return 'a_arcade';
        if(sp.kind==='sit')return sp.ref&&sp.ref.k==='couch'?'a_couch':'a_bench';
        return {swing:'a_swing',seesaw:'a_seesaw',carousel:'a_carousel',slide:'a_slide'}[sp.kind]||'a_bench';}
      case'bed':return 'a_bed_z';
      case'twf':return TG.f.k==='cot'?'a_bed_z':TG.f.k==='stove'?'c_flame':'a_chest_open';
      case'door':return TG.dr&&TG.dr.open?'a_door':'a_door_open';
      case'fgate':return TG.f&&TG.f.o?(TG.f.g===3?'a_door':'gate'):(TG.f&&TG.f.g===3?'a_door_open':'a_gate_open');
      case'chest':case'stash':return 'a_chest_open';
      case'tap':case'well':return 'drop';
      case'fruit':return 'a_basket';
      case'plot':return ({ARAR:'hoe',PLANTAR:'a_sprout',REGAR:'a_can',COLHER:'a_basket'})[TG.act]||'c_hand';
    }
  }
  return ({'ÁGUA':'drop',ASSAR:'c_flame'})[btnText]||'c_hand';
}
const ARIA={CARINHO:'Fazer carinho',ALIMENTAR:'Alimentar o bicho',ABRIR:'Abrir',SENTAR:'Sentar','BALANÇAR':'Balançar',BRINCAR:'Brincar',GIRAR:'Girar',ESCORREGAR:'Escorregar',ASSISTIR:'Assistir TV',LIGAR:'Ligar a TV',DESLIGAR:'Desligar a TV',USAR:'Usar o computador',JOGAR:'Jogar no fliperama',LEVANTAR:'Levantar',ENTRAR:'Entrar no veículo',DORMIR:'Dormir',REVISTAR:'Revistar',PORTA:'Abrir porta','PORTÃO':'Abrir portão',FECHAR:'Fechar',COLHER:'Colher','ÁGUA':'Beber água',ASSAR:'Assar',RECOLHER:'Recolher a linha'};
window.actionIcon=actionIcon;window.ACTION_ARIA=ARIA;
})();
