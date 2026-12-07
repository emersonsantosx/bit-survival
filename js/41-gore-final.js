/* GORE, ETAPA 3: SONS DE CARNE E OSSO, MORTES ESPECIAIS E PEGADAS DE SANGUE (completa o arquivo 40)
   Sons: sintetizados na hora (nenhum arquivo de áudio), com volume e lado conforme a distância; seguem o volume de efeitos.
   Mortes especiais: o Inchado estoura de dentro para fora (bile, tripas e uma nuvem de gás do tamanho da área que machuca); o Yeti desaba pesado,
   soltando tufos de pelo; o Chefe fica de pé por um instante, esguichando, antes de cair (atropelado ou explodido ele é despedaçado como os outros).
   Pegadas: quem pisa em sangue fresco (jogador, aliados e zumbis que andam) marca o chão por alguns passos, cada vez mais fraco. A água lava a sola.
   Tudo é só enfeite, igual ao resto do gore: nada vai para o save nem para a rede (cada tela monta o seu). */
(function(){
const K=window.GORE_KIT;

/* ================= SONS ================= */
const GAP={hit:75,die:90,tear:110,land:120,burst:150,heavy:150,gurgle:200,step:90};
let log=null;   // os testes ligam para conferir o que tocou
/* um "canal" por som: volume pela distância e lado (esquerda/direita) */
function channel(g,pan){
  const out=AC.createGain();out.gain.value=g;
  if(AC.createStereoPanner&&pan){const p=AC.createStereoPanner();p.pan.value=pan;out.connect(p);p.connect(AOUT);}else out.connect(AOUT);
  return out;
}
/* ruído filtrado; f1 faz o filtro correr (rasgo, respingo) */
function nz(out,t,dur,type,f0,f1,q,v,atk){
  const s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter();
  s.buffer=nbuf;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);
  if(f1!==f0)f.frequency.exponentialRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+(atk||.004));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(out);s.start(t,Math.random()*(nbuf.duration-.01));s.stop(t+dur+.02);
}
function tn(out,t,dur,type,f0,f1,v){
  const o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g);g.connect(out);o.start(t);o.stop(t+dur+.02);
}
const rv=()=>.85+Math.random()*.3;
/* osso: estalos secos e muito curtos, em sequência irregular */
function crack(o,t,n,v){for(let i=0;i<n;i++){const d=t+i*.022+Math.random()*.012,f=rv();nz(o,d,.018,'bandpass',2300*f,1500*f,4,v,.001);tn(o,d,.022,'square',620*f,230,v*.22);}}
/* carne: tapa molhado, com bolhinhas no fim */
function wet(o,t,dur,v){const f=rv();nz(o,t,dur,'lowpass',1500*f,260,2.2,v,.006);nz(o,t+dur*.25,dur*.7,'bandpass',900*f,420,5,v*.55,.012);
  for(let i=0;i<3;i++){const d=t+dur*(.3+i*.22)+Math.random()*.02;tn(o,d,.035,'sine',(260+Math.random()*240),120,v*.35);}}
const thud=(o,t,d,v)=>{tn(o,t,d,'sine',150*rv(),46,v);tn(o,t,d*.6,'triangle',300*rv(),110,v*.4);nz(o,t,d*.8,'lowpass',420,180,.8,v*.8);};
const slice=(o,t,v)=>{nz(o,t,.09,'bandpass',5200*rv(),1900,2.5,v,.008);nz(o,t+.02,.06,'highpass',3800,3000,.7,v*.5);};
const SFX={
  hit_cut:(o,t)=>{slice(o,t,.13);wet(o,t+.04,.1,.12);},
  hit_crush:(o,t)=>{thud(o,t,.1,.12);crack(o,t+.008,2,.13);},
  hit_bullet:(o,t)=>{nz(o,t,.055,'bandpass',1250*rv(),500,3,.15);},
  hit_rifle:(o,t)=>{wet(o,t,.12,.15);crack(o,t+.01,1,.12);},
  hit_buck:(o,t)=>{wet(o,t,.09,.11);},
  hit_burst:(o,t)=>{wet(o,t,.13,.14);},
  hit_stab:(o,t)=>{nz(o,t,.07,'bandpass',2100*rv(),700,3.5,.12,.012);},
  hit_run:(o,t)=>{thud(o,t,.14,.16);crack(o,t+.02,2,.12);},
  hit_boom:(o,t)=>{wet(o,t,.1,.1);},
  hit_generic:(o,t)=>{wet(o,t,.07,.08);},
  die_cut:(o,t)=>{slice(o,t,.17);crack(o,t+.05,1,.13);wet(o,t+.07,.26,.2);},
  die_crush:(o,t)=>{thud(o,t,.12,.16);crack(o,t+.005,5,.19);wet(o,t+.05,.24,.2);},
  die_bullet:(o,t)=>{nz(o,t,.07,'bandpass',1400,420,3,.17);wet(o,t+.05,.18,.13);},
  die_rifle:(o,t)=>{crack(o,t,3,.17);wet(o,t+.02,.3,.2);},
  die_buck:(o,t)=>{crack(o,t+.01,2,.13);wet(o,t,.24,.18);},
  die_burst:(o,t)=>{thud(o,t,.18,.16);crack(o,t+.01,5,.17);wet(o,t,.34,.23);wet(o,t+.14,.22,.12);},
  die_stab:(o,t)=>{nz(o,t,.09,'bandpass',2000,600,3.5,.14,.012);wet(o,t+.07,.18,.13);},
  die_run:(o,t)=>{thud(o,t,.22,.22);crack(o,t+.015,6,.17);wet(o,t+.06,.3,.19);},
  die_boom:(o,t)=>{crack(o,t+.03,4,.14);wet(o,t+.02,.32,.19);wet(o,t+.2,.2,.1);},
  die_generic:(o,t)=>{wet(o,t,.18,.13);},
  /* membro arrancado: o rasgo e o osso partindo */
  tear:(o,t)=>{nz(o,t,.16,'bandpass',900,3100,2,.16,.02);crack(o,t+.07,3,.18);wet(o,t+.11,.18,.15);},
  land:(o,t)=>{wet(o,t,.11,.1);tn(o,t,.08,'sine',130,60,.07);},
  /* Inchado: o gás escapa, o corpo estoura e a bile cai borbulhando */
  burst:(o,t)=>{thud(o,t,.3,.26);wet(o,t,.45,.28);crack(o,t+.03,3,.14);nz(o,t+.05,.9,'bandpass',3200,900,.8,.1,.05);
    for(let i=0;i<7;i++){const d=t+.18+i*.075+Math.random()*.04;tn(o,d,.06,'sine',180+Math.random()*260,90,.09);}},
  /* Yeti e Chefe batendo no chão */
  heavy:(o,t)=>{thud(o,t,.42,.34);tn(o,t,.5,'sine',78,28,.24);nz(o,t+.02,.3,'lowpass',900,200,.7,.18,.015);crack(o,t+.03,2,.1);},
  /* Chefe sufocando de pé */
  gurgle:(o,t)=>{for(let i=0;i<10;i++){const d=t+i*.085+Math.random()*.03;tn(o,d,.07,'sawtooth',150-i*7+Math.random()*60,70,.055);nz(o,d,.06,'bandpass',800-i*35,420,4,.09,.008);}},
  /* passo com a sola suja */
  step:(o,t)=>{nz(o,t,.07,'bandpass',1150*rv(),480,3,.04,.008);}
};
window.goreSfx=function(name,x,y){
  if(!AC||!nbuf||!SFX[name])return false;
  const cat=name.split('_')[0],step=name==='step';
  const vol=volFor(step?'step':'sfx');if(vol<=0)return false;
  const sp=creatureGain(x,y,360);if(!sp)return false;
  if(sndBusy(cat==='die'||cat==='burst'||cat==='heavy'||cat==='gurgle'?110:70)||!sndThrottle('gore_'+cat,GAP[cat]||90))return false;   // vários ao mesmo tempo: um só
  /* B1: o gurgle do Chefe tambem e som de morte especial e vai no teto de 110, como die/burst/heavy.
     Antes ele caia no teto de 70 e era descartado quando a morte do Chefe ja tinha muitas fontes ativas,
     entao o teste do gore falhava as vezes e, no jogo, o gurgle sumia nos momentos mais barulhentos. */
  try{SFX[name](channel(sp.gain*vol,sp.pan),AC.currentTime+.002);}catch(e){return false;}
  if(log)log.push(name);
  return true;
};

/* ================= PEÇAS DAS MORTES ESPECIAIS =================
   t T bile · r olho vermelho · demais letras iguais às do arquivo 40 */
Object.assign(K.GRIDS,{
  /* Yeti caído: cabeça à esquerda, braços grossos abertos, garras */
  yBody:['....oo.................',
         '...ssccc...............',
         '....ccccc..............',
         '..hhhh.cccc............',
         '.hhhhhhccccccccc..cccoo',
         'hhsrsshhcccccccccccccco',
         'hsssssshhcccccccccccc..',
         'hssoosshhcccccccccc....',
         'hsssssshhcccccccccccc..',
         'hhsrsshhcccccccccccccco',
         '.hhhhhhccccccccc..cccoo',
         '..hhhh.cccc............',
         '....ccccc..............',
         '...ssccc...............',
         '....oo.................'],
  yHead:['..hhhh..','.hhhhhm.','hhsrssmM','hsssssmo','hssoosmM','hsssssmm','.hhrsh..','..hhhh..'],
  yArm:['Mccccc.....','occccccsso.','Mccccccssso','.Mcccc..oo.'],
  fur:['h.','.c'],
  fur2:['hh.','.cc'],
  /* Inchado estourado: o tronco aberto de ponta a ponta, cheio de bile */
  blBody:['.....ss............',
          '.....scc...........',
          '.......ccTTTc......',
          '..sss.cTttttTc.....',
          '.sssssTttoMttTppppb',
          'ssessTtoMmmgottpppb',
          'sssssTtMmggMotT....',
          'ssessTtoMmgmottpppb',
          '.sssssTttoMttTppppb',
          '..sss.cTttttTc.....',
          '.......ccTTTc......',
          '.....scc...........',
          '.....ss............'],
  bile:['tt.','tTt','.T.'],
  bile2:['t']
});
/* sem o braço que já tinha sido arrancado em vida */
K.GRIDS.blBodyA=K.GRIDS.blBody.map((r,y)=>y<2?r.replace(/./g,'.'):(y===3?'......'+r.slice(6):r));
Object.assign(K.CORPSE,{yBody:1,blBody:1,blBodyA:1});
Object.assign(K.OUTLINE,{yBody:1,yHead:1,yArm:1,blBody:1,blBodyA:1});
/* variações do Yeti: grade pronta para cada ferimento */
function yVariant(name,edit){const g=K.GRIDS.yBody.map(r=>r.split(''));edit((x,y,c)=>{if(g[y]&&x>=0&&x<g[y].length)g[y][x]=c;});K.GRIDS[name]=g.map(r=>r.join(''));K.CORPSE[name]=1;K.OUTLINE[name]=1;}
yVariant('yBodyH',set=>{   // sem a cabeça
  for(let y=3;y<=11;y++)for(let x=0;x<=6;x++)set(x,y,'.');
  for(let y=5;y<=9;y++){set(6,y,'m');set(7,y,y===7?'o':'M');}set(5,6,'M');set(5,8,'m');set(8,7,'m');
});
yVariant('yBodyO',set=>{[[10,5,'M'],[11,5,'m'],[10,6,'o'],[11,6,'M'],[12,6,'o'],[9,7,'M'],[10,7,'m'],[11,7,'M'],[12,7,'g'],[13,7,'M'],[10,8,'o'],[11,8,'M'],[12,8,'o'],[11,9,'m'],[12,9,'g'],[13,8,'g'],[14,8,'g'],[9,6,'m']].forEach(a=>set(a[0],a[1],a[2]));});
yVariant('yBodyF',set=>{[[9,5,'M'],[9,6,'m'],[12,8,'M'],[13,6,'M'],[13,7,'m'],[10,10,'M'],[15,5,'M'],[3,6,'M'],[3,7,'m'],[8,9,'m']].forEach(a=>set(a[0],a[1],a[2]));});

/* ================= MORTES ESPECIAIS ================= */
let puffs=[],steam=[];
function ctxOf(z,i){
  const rng=K.deathRng(z),rn=(a,b)=>a+rng()*(b-a),k=goreKind(i),a=i&&Number.isFinite(i.a)?i.a:rn(0,6.283),x=z.x,y=z.y,pal=K.palOf(z),s=zombieScale(z);
  const lay=[2,3,0,1][(((Math.round(a/(Math.PI/2))%4)+4)%4)];   // cabeça cai para longe de quem bateu
  const fling=(type,sp,v0,v1,z0,z1,o)=>{
    const an=a+(rng()-.5)*sp,v=rn(v0,v1);
    return K.piece(type,x+rn(-2,2),y+rn(-2,2),Object.assign({rng:rng,pal:pal,s:s,z:rn(5,12),vx:Math.cos(an)*v,vy:Math.sin(an)*v*.8,vz:rn(z0,z1),spin:true},o||{}));
  };
  const chunks=(n,sp,v0,v1,list)=>{for(let j=0;j<n;j++)fling(list[(rng()*list.length)|0],sp,v0,v1,30,115);};
  /* o corpo que sobra, deitado; não atravessa parede */
  const corpse=(type,v,push,o)=>{const bx=x+Math.cos(a)*9*s,by=y+Math.sin(a)*7*s,back=!K.blocked(x,y,bx,by);
    return K.piece(type,back?bx:x,back?by:y,Object.assign({rng:rng,pal:pal,s:s,v:v||'',rot:lay,z:6,vx:Math.cos(a)*push,vy:Math.sin(a)*push*.8,vz:0,fr:7},o||{}));};
  const jet=(p,off,t,dir)=>{p.jet={t:t,a:dir===undefined?a:dir,ox:Math.cos(a)*off*s,oy:Math.sin(a)*off*.8*s};};
  const streaks=(n,sp,from,L,col)=>{for(let j=0;j<n;j++){const an=a+(rng()-.5)*sp,d=rn(from,from+9);K.stain(x+Math.cos(an)*d,y+Math.sin(an)*d*.8,'streak',an,rng,Math.round(rn(L*.6,L)),col);}};
  return{z:z,i:i,k:k,a:a,x:x,y:y,pal:pal,s:s,rng:rng,rn:rn,fling:fling,chunks:chunks,corpse:corpse,jet:jet,streaks:streaks,lost:!!z.mut};
}

/* Inchado: cheio de gás, estoura com qualquer arma. A nuvem chega até onde ele machuca (55 px). */
function bloater(c){
  const{k,x,y,rng,rn,fling,chunks,corpse,streaks,a,s}=c,O=6.283,torn=k==='boom'||k==='run'||k==='burst';
  window.goreSfx('burst',x,y);
  if(torn){   // despedaçado: tronco, pernas, cabeça e braços voam separados
    fling('upper',O,50,100,60,120,{v:c.lost?'HA':'H'});corpse('lower','',30);
    fling('head',O,45,110,70,130);fling('arm',O,40,100,50,110);if(!c.lost)fling('arm',O,40,100,50,110);
  }else corpse(c.lost?'blBodyA':'blBody','',10,{vz:26,rot:[2,3,0,1][(rng()*4)|0]});   // estoura mas fica inteiro, aberto de ponta a ponta
  for(let j=0;j<4;j++)fling('guts',O,25,75,45,105,{spin:false});
  chunks(10,O,35,125,['meat','meat2','skin','cloth','bit']);
  for(let j=0;j<9;j++)fling(j<5?'bile':'bile2',O,30,120,40,125).bile=true;
  K.pool(x,y+1,19,K.BILE);
  for(let j=0;j<10;j++){const an=j/10*O+rn(-.25,.25),d=rn(13,34);K.stain(x+Math.cos(an)*d,y+Math.sin(an)*d*.8,j%3?'blob':'splat',an,rng,0,K.BILE);}
  streaks(5,O,10,18,K.BILE);K.stain(x+rn(-9,9),y+rn(-5,5),'splat',a,rng);
  K.spray(x,y,a,22,O,40,130,10*s);
  for(let j=0;j<34;j++){const an=rng()*O,v=Math.sqrt(rng())*58;puffs.push({x:x,y:y-3,vx:Math.cos(an)*v*3,vy:Math.sin(an)*v*2.2,r:rn(2.5,6),t:0,l:rn(1.1,2.1),c:rng()<.5?'#7ab832':'#b4d65a',b:bldAt(x,y)});}
  if(puffs.length>90)puffs.splice(0,puffs.length-90);
  shake=Math.max(shake,4);
}

/* Yeti: grande e pesado, não voa longe nem se desfaz; desaba e levanta uma lufada */
function yeti(c){
  const{k,x,y,rng,rn,fling,chunks,corpse,jet,streaks,a,s}=c,O=6.283;
  let v='yBody';
  if(k==='cut'||(k==='rifle'&&rng()<.5)){
    if(k==='rifle'||rng()<.6){v='yBodyH';fling('yHead',.9,40,85,60,105);}
    else{fling('yArm',2.2,35,75,45,90);if(!c.lost)v='yBodyF';}
  }else if(k==='burst'||k==='buck'||k==='boom'||k==='run'){
    v='yBodyO';if(k!=='buck'&&!c.lost)fling('yArm',k==='boom'?O:1.8,45,95,50,100);
    fling('guts',1.4,25,60,30,65,{spin:false});
  }else v='yBodyF';
  const heavyCar=k==='run'||k==='boom';
  const body=corpse(v,'',heavyCar?42:14,{z:13,vz:34,fr:heavyCar?4:9});
  body.heavy={shake:6,pool:23};body.l*=1.35;
  if(v==='yBodyH')jet(body,6,2.4);
  chunks(k==='stab'||k==='bullet'?3:7,heavyCar?O:1.8,30,105,['meat','meat2','bit','bone']);
  for(let j=0;j<18;j++){const p=fling(j&1?'fur':'fur2',O,25,95,35,110,{z:rn(10,18),s:1});p.g=.28;p.l=rn(9,15);}
  K.spray(x,y,a,28,heavyCar?O:2.2,40,135,13);streaks(3,1.2,11,18);K.stain(x+Math.cos(a)*6,y+Math.sin(a)*5,'splat',a,rng);
}

/* Chefe: não cai na hora. Fica de pé, balançando e esguichando, e só então desaba */
const HEADLESS={cut:'fly',rifle:'blow',burst:'blow',buck:'blow',bullet:'blow',crush:'blow'};   // lança, flecha e resto: a cabeça fica
const STAND_T=1.35;
function boss(c){
  const{z,i,k,x,y,rng,rn,fling,chunks,corpse,streaks,a,s,pal}=c,O=6.283;
  if(k==='run'||k==='boom'){   // a força é grande demais: despedaçado na hora
    window.goreSfx('die_'+k,x,y);window.goreSfx('heavy',x,y);
    fling('head',1.4,90,165,70,125);fling('arm',2.4,60,135,55,120);if(!c.lost)fling('arm',2.8,60,135,55,120);
    corpse('upper',c.lost?'HA':'H',70,{vz:55,spin:true,fr:4});const low=corpse('lower','',32,{fr:4});low.heavy={shake:5,pool:0};
    fling('leg',2.4,40,100,50,100);
    for(let j=0;j<3;j++)fling('guts',O,25,80,35,80,{spin:false});
    chunks(18,k==='boom'?O:1.7,40,160,['meat','meat','meat2','bone','bit','cloth','skin']);
    K.spray(x,y,a,44,k==='boom'?O:1.7,50,175,12);streaks(8,k==='boom'?O:1,8,26);K.pool(x,y+1,17);K.stain(x,y,'splat',a,rng);
    return;
  }
  const how=HEADLESS[k]||'';
  window.goreSfx('die_'+k,x,y);window.goreSfx('gurgle',x,y);
  if(how==='fly')fling('head',.9,45,80,95,140,{z:14*s});
  else if(how==='blow'){for(let j=0;j<5;j++){fling('skull',1.9,35,115,60,140,{z:14*s});fling('brain',1.9,30,100,55,130,{z:14*s});}}
  chunks(how?4:2,1.6,30,90,['meat2','bit','cloth','skin']);
  K.spray(x,y,a,how?26:12,how?2.2:1.2,35,120,13*s);K.stain(x+Math.cos(a)*9,y+Math.sin(a)*7,'splat',a,rng);K.pool(x,y+1,10);
  const p=K.piece('body',x,y,{rng:rng,pal:pal,s:s,rot:0});
  p.z=2;p.air=false;p.vx=p.vy=p.vz=0;p.top=false;   // z>1.5: entra na ordem de profundidade junto das criaturas
  p.stand={t:0,how:how,a:a,k:k,lost:c.lost,
    z:{netId:z.netId,x:x,y:y,si:z.si|0,kind:3,max:100,hp:8,wl:3,mut:z.mut|0},skin:zombieLook(3,z.si|0).skin,shirt:zombieLook(3,z.si|0).shirt,face:z.face||0,rng:rng};
}
/* um passo do Chefe de pé; devolve false quando ele desaba (a peça dá lugar ao corpo caído) */
window.goreStandStep=function(p,dt){
  const q=p.stand;q.t+=dt;
  const h=(q.how?11:8)*p.s;
  if(Math.sin(q.t*17)>-.2&&Math.random()<dt*(q.how?60:22)){
    const an=q.how?Math.random()*6.283:q.a,v=8+Math.random()*(q.how?34:24),up=q.how?55+Math.random()*50:20+Math.random()*30;
    K.drop(p.x,p.y,h,Math.cos(an)*v,Math.sin(an)*v*.8,up*(1-q.t/STAND_T*.6));
  }
  if(q.t<STAND_T)return true;
  const a=q.a,s=p.s,lay=[2,3,0,1][(((Math.round(a/(Math.PI/2))%4)+4)%4)];
  const bx=p.x+Math.cos(a)*9*s,by=p.y+Math.sin(a)*7*s,back=!K.blocked(p.x,p.y,bx,by);
  const flags=(q.how?'H':'')+(q.k==='buck'||q.k==='burst'?'O':'F')+(q.lost?'A':'');
  const body=K.piece('body',back?bx:p.x,back?by:p.y,{rng:q.rng,pal:p.pal,s:s,v:flags,rot:lay,z:8,vx:Math.cos(a)*16,vy:Math.sin(a)*13,vz:22,fr:8});
  body.heavy={shake:4,pool:17};body.l*=1.35;
  if(q.how)body.jet={t:2.2,a:a,ox:Math.cos(a)*4*s,oy:Math.sin(a)*3.2*s};
  return false;
};
window.goreDrawStand=function(p){
  const q=p.stand,z=q.z,u=q.t/STAND_T,s=p.s;
  /* cambaleia cada vez mais e começa a dobrar no fim */
  const sway=Math.round(Math.sin(q.t*11)*(.5+u*1.8)),sink=u>.65?Math.round((u-.65)/.35*3):0;
  const x=p.x+sway,y=p.y;
  ctx.save();
  if(q.how){ctx.beginPath();ctx.rect(x-40,y+(sink-9)*s,80,70);ctx.clip();}   // sem a cabeça: corta o desenho no pescoço
  human(x,y+sink*s,q.face,{skin:q.skin,shirt:q.shirt,zv:z.si,moving:false,anim:0,zombie:true,gz:z,s:s,kind:3,boss:!q.how});
  ctx.restore();
  if(q.how&&!lakeDepth(p.x,p.y)){   // pescoço aberto, com a ponta da coluna
    const ny=y+(sink-9)*s;
    R(x-3*s,ny-1,6*s,2,'#5c0c0c');R(x-2*s,ny-2,4*s,2,'#9c1c1c');R(x-1,ny-4,2,3,'#e4dcc4');R(x+s,ny,1,3,'#b01e1e');R(x-2*s,ny+1,1,4,'#9c1c1c');
  }
};
/* o corpo pesado chega ao chão */
window.goreHeavy=function(p){
  const h=p.heavy;
  window.goreSfx('heavy',p.x,p.y);
  if(P&&Math.hypot(P.x-p.x,P.y-p.y)<260)shake=Math.max(shake,h.shake);
  if(h.pool)K.pool(p.x,p.y+2,h.pool);
  /* lufada rente ao chão: neve, areia ou poeira (dentro de prédio, poeira) */
  const cor=p.b?'#a89878':(selectedMap==='snow'?'#f4f8fb':(selectedMap==='desert'?'#d8c090':'#8a7a5a'));
  for(let j=0;j<22;j++){const an=j/22*6.283+Math.random()*.2,v=22+Math.random()*34;steam.push({x:p.x+Math.cos(an)*9*p.s,y:p.y+Math.sin(an)*5*p.s,vx:Math.cos(an)*v,vy:Math.sin(an)*v*.5,t:0,l:.45+Math.random()*.35,c:cor,b:p.b});}
  if(steam.length>66)steam.splice(0,steam.length-66);
};
window.goreSpecial=function(z,i){
  const kind=z.kind|0,f=kind===7?bloater:(kind===9?yeti:(kind===3?boss:null));
  if(!f)return false;
  const c=ctxOf(z,i);
  if(kind===9)window.goreSfx('die_'+c.k,c.x,c.y);
  f(c);return true;
};

/* ================= PEGADAS DE SANGUE ================= */
const PRINT_LIFE=34,STEPS=12,STRIDE=9,PROBE=3,WET_DECAL=22;
let prints=[],me={};
/* sangue fresco no chão em (x,y)? poças, respingos grandes e as manchas de morte */
function onBlood(x,y){
  const st=K.stains(),fresh=K.STAIN_LIFE*.55;
  for(let i=st.length-1;i>=0;i--){
    const o=st[i];if(o.col||o.l<=fresh)continue;
    const r=o.pool?3+(o.pool-3)*Math.min(1,o.age/3.5):o.wet;if(!r)continue;
    const dx=x-o.x,dy=(y-o.y)*1.7;if(dx*dx+dy*dy<r*r)return true;
  }
  for(let i=decals.length-1;i>=0;i--){
    const d=decals[i];if(d.l<DECAL_LIFE-WET_DECAL||d.w)continue;
    const dx=x-d.x,dy=(y-d.y-1)*1.7;if(dx*dx+dy*dy<42)return true;
  }
  return false;
}
/* um passo de quem está em (x,y); st guarda o estado de cada um. Devolve true quando deixou uma pegada */
function walk(st,x,y,big){
  const fy=y+2;
  if(st.x===undefined){st.x=x;st.y=fy;st.d=0;st.p=0;st.n=0;return false;}
  const dx=x-st.x,dy=fy-st.y,d=Math.hypot(dx,dy);
  if(d<.5)return false;
  if(d>30){st.x=x;st.y=fy;st.n=0;return false;}   // teleporte (porta, renascer)
  if(d<PROBE)return false;
  st.x=x;st.y=fy;st.d+=d;
  if(pointInLake(x,fy)){st.n=0;return false;}      // a água lava a sola
  if(onBlood(x,fy)){st.n=STEPS;st.d=0;return false;}
  if(!st.n||st.d<STRIDE*(big?1.4:1))return false;
  st.d=0;st.p^=1;
  const ux=dx/d,uy=dy/d,side=(st.p?1:-1)*(big?3.5:2);
  const o={x:Math.round(x-uy*side),y:Math.round(fy+ux*side*.7),h:Math.abs(ux)>=Math.abs(uy),dir:(Math.abs(ux)>=Math.abs(uy)?ux:uy)<0?-1:1,
    big:!!big,a:.25+.75*st.n/STEPS,l:PRINT_LIFE*(.85+Math.random()*.3)};
  st.n--;K.place(o);prints.push(o);
  const c=K.caps().s;if(prints.length>c)prints.splice(0,prints.length-c);
  return true;
}
const near=o=>Math.abs(o.x-P.x)<420&&Math.abs(o.y-P.y)<320;
function walkers(){
  if(!P)return;
  if(P.dead||P.inVehicle||P.sleeping||P.tw===2){me={};}
  else if(walk(me,P.x,P.y,false))window.goreSfx('step',P.x,P.y);
  for(const id in remotePlayers){
    const r=remotePlayers[id];
    if(r.alive===false||r.inVehicle||r.sl||r.tw===2||!Number.isFinite(r.x)||!near(r)){r._fp=null;continue;}
    walk(r._fp||(r._fp={}),r.x,r.y,false);
  }
  for(let i=0;i<zombies.length;i++){
    const z=zombies[i];
    if(z.dead||z.nl||z.crawler||!near(z))continue;   // quem se arrasta já deixa o rastro dele
    walk(z._fp||(z._fp={}),z.x,z.y,z.kind===9||z.kind===3);
  }
}
function drawPrint(o){
  ctx.globalAlpha=Math.max(0,Math.min(1,o.l/8))*o.a*.95;
  ctx.fillStyle=o.l>PRINT_LIFE*.55?'#7c1111':'#4a090b';
  const x=o.x,y=o.y,d=o.dir,g=o.big?1:0;
  if(o.h){const s=(u,w,h,dy)=>ctx.fillRect(d>0?x+u:x-u-w+1,y+dy,w,h);s(0,2+g,2+g,-1);s(-2-g,1,2+g,-1);if(g)s(3,1,1,-1);}   // sola e calcanhar (ou garra)
  else{const s=(u,h,w,dx)=>ctx.fillRect(x+dx,d>0?y+u:y-u-h+1,w,h);s(0,2+g,2+g,-1);s(-2-g,1,2+g,-1);if(g)s(3,1,1,-1);}
}
function drawPuff(p){
  const u=p.t/p.l,r=Math.round(p.r*(.6+u));
  ctx.globalAlpha=.42*(1-u*u);ctx.fillStyle=p.c;
  const x=Math.round(p.x),y=Math.round(p.y);
  ctx.fillRect(x-r,y-(r>>1),r*2,r);ctx.fillRect(x-(r>>1),y-r+(r>>2),r,Math.round(r*1.5));
}
function drawDust(p){ctx.globalAlpha=.75*(1-p.t/p.l);R(p.x-1,p.y-p.t*7,2,2,p.c);}

/* ================= LIGAÇÃO COM O ARQUIVO 40 ================= */
const base={update:window.goreUpdate,ground:window.goreDrawGround,interior:window.goreInteriorGround,air:window.goreDrawAir,iair:window.goreInteriorAir,reset:window.goreReset,state:window.goreState};
window.goreUpdate=function(dt,k){
  base.update(dt,k);
  if(dt>.05)dt=.05;
  walkers();
  for(let i=prints.length-1;i>=0;i--){prints[i].l-=dt*(k||1);if(prints[i].l<=0)prints.splice(i,1);}
  for(const L of [puffs,steam])for(let i=L.length-1;i>=0;i--){
    const p=L[i];p.t+=dt;if(p.t>=p.l){L.splice(i,1);continue;}
    const f=Math.exp(-3.2*dt),nx=p.x+p.vx*dt,ny=p.y+p.vy*dt;
    if(!K.blocked(p.x,p.y,nx,ny)){p.x=nx;p.y=ny;}p.vx*=f;p.vy*=f;
  }
};
window.goreDrawGround=function(vx0,vx1,vy0,vy1,top){
  const v=[vx0,vx1,vy0,vy1];
  for(let i=0;i<prints.length;i++){const o=prints[i];if(!o.b&&o.top===top&&K.inView(o,v))drawPrint(o);}
  ctx.globalAlpha=1;
  base.ground(vx0,vx1,vy0,vy1,top);
};
window.goreInteriorGround=function(b){
  for(let i=0;i<prints.length;i++){const o=prints[i];if(o.b===b&&seeIn(b,o.x,o.y))drawPrint(o);}
  ctx.globalAlpha=1;
  base.interior(b);
};
function airFx(f){
  for(const p of steam)if(f(p))drawDust(p);
  for(const p of puffs)if(f(p))drawPuff(p);
  ctx.globalAlpha=1;
}
window.goreDrawAir=function(vx0,vx1,vy0,vy1){base.air(vx0,vx1,vy0,vy1);const v=[vx0,vx1,vy0,vy1];airFx(p=>!p.b&&K.inView(p,v));};
window.goreInteriorAir=function(b){base.iair(b);airFx(p=>p.b===b&&seeIn(b,p.x,p.y));};
window.goreReset=function(){base.reset();prints=[];puffs=[];steam=[];me={};for(const id in remotePlayers)delete remotePlayers[id]._fp;};
window.goreState=function(){return Object.assign(base.state(),{prints:prints,puffs:puffs,steam:steam});};
window.goreSfxLog=function(){return log||(log=[]);};
})();
