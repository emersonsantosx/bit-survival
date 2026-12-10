/* ============ SONS VIVOS ============
   1) Ataque dos zumbis: cada tipo tem o seu som, tocado so no momento do golpe (a voz parada, de andar e de morrer continua
      a de js/02-audio.js). zombieVoice(z,'attack') chama zumbiAtaqueSom, entao vale no jogo solo e no multiplayer.
   2) Agua: torneira, garrafa, lago/fonte e poco (somAgua).
   3) Curativos: bandagem e kit medico (somCurativo).
   Tudo e sintetizado (sem arquivo de som), segue o volume de efeitos e some quando ha muita coisa tocando (sndBusy). */

/* sopro de ruido filtrado: a base de agua, tecido e respiracao. De f0 a f1 em dur segundos, atraso d, com tremulo am (0..1) a amHz */
function svRuido(d,dur,tipo,f0,f1,q,v,pan,am,amHz){
  if(!AC||!nbuf)return;
  const vol=volFor('sfx');if(vol<=0.002)return;
  try{
    const t0=AC.currentTime+d,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();
    s.buffer=nbuf;s.loop=true;f.type=tipo;f.Q.value=q||.8;
    f.frequency.setValueAtTime(f0,t0);f.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t0+dur);
    gAtk(g.gain,v*vol,t0);g.gain.setValueAtTime(v*vol,t0+dur*.6);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
    let bus=g;
    if(am){const ag=AC.createGain();ag.gain.value=1-am/2;const lf=AC.createOscillator(),lg=AC.createGain();lf.frequency.value=amHz||20;lg.gain.value=am/2;
      lf.connect(lg);lg.connect(ag.gain);g.connect(ag);lf.start(t0);lf.stop(t0+dur+.02);bus=ag;}
    s.connect(f);f.connect(g);
    let dest=AOUT;
    if(AC.createStereoPanner&&pan){const pn=AC.createStereoPanner();pn.pan.value=Math.max(-1,Math.min(1,pan));pn.connect(AOUT);dest=pn;}
    bus.connect(dest);
    s.start(t0,Math.random()*(nbuf.duration-.01));s.stop(t0+dur+.03);
  }catch(e){}
}
/* tom curto com deslizamento (gole, bolha, estalo) */
function svTom(d,dur,tipo,f0,f1,v,lp){
  if(!AC)return;
  const vol=volFor('sfx');if(vol<=0.002)return;
  try{
    const t0=AC.currentTime+d,o=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();
    o.type=tipo||'sine';f.type='lowpass';f.frequency.value=lp||1800;
    o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t0+dur);
    gAtk(g.gain,v*vol,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
    o.connect(f);f.connect(g);g.connect(AOUT);o.start(t0);o.stop(t0+dur+.02);
  }catch(e){}
}

/* ---------- 1) ataque dos zumbis, por tipo (indice = z.kind, como ZVB em js/02-audio.js) ----------
   Cada entrada e uma lista de vozes (opcoes de voice()); o atraso d separa as camadas. */
const ZATK=[
  /* 0 Comum: grunhido curto e a mordida */
  [{f0:165,f1:95,dur:.3,type:'sawtooth',lp:700,vib:.04,vibHz:8,am:.5,amHz:9,nf:600,nt:'lowpass',nv:.3,v:.08},
   {dur:.07,nf:2600,nt:'bandpass',nq:1.4,nv:1,v:.05,delay:.13}],
  /* 1 Rapido: chiado agudo em duas rajadas */
  [{f0:330,f1:560,dur:.22,type:'sawtooth',lp:2300,am:.7,amHz:30,nf:2600,nt:'bandpass',nq:1.2,nv:.5,v:.06,rep:2,gap:.1}],
  /* 2 Acougueiro: motosserra acelerando, som continuo (svMotosserra) */
  null,
  /* 3 Chefe: rugido fundo e pancada */
  [{f0:62,f1:38,dur:.75,type:'square',lp:420,vib:.03,vibHz:5,am:.4,amHz:6,nf:330,nt:'lowpass',nv:.5,v:.11},
   {f0:96,f1:42,dur:.28,type:'sine',lp:320,v:.09,delay:.05}],
  /* 4 Cuspidor: gargarejo e esguicho */
  [{f0:105,f1:78,dur:.5,type:'sawtooth',lp:520,am:.9,amHz:24,nf:900,nt:'bandpass',nq:1,nv:.6,v:.07},
   {dur:.25,nf:3200,nt:'highpass',nv:.8,v:.035,delay:.18}],
  /* 5 Rastejante: chiado e arranhado no chao */
  [{dur:.42,am:.95,amHz:17,nf:2700,nt:'bandpass',nq:1.3,nv:1,v:.06},
   {f0:125,f1:95,dur:.35,type:'sawtooth',lp:450,nf:300,nt:'lowpass',nv:.2,v:.04,delay:.05}],
  /* 6 Gritador: o grito que sobe */
  [{f0:520,f1:980,fm:1180,dur:.6,type:'sawtooth',lp:2800,vib:.08,vibHz:11,nf:2200,nt:'bandpass',nv:.2,v:.065}],
  /* 7 Inchado: tripa estourando, mole e molhado */
  [{f0:82,f1:48,dur:.55,type:'sawtooth',lp:380,am:.85,amHz:10,nf:420,nt:'lowpass',nv:.7,v:.1},
   {dur:.09,nf:900,nt:'bandpass',nq:2,nv:1,v:.05,delay:.3}],
  /* 8 Furioso: rosnado picotado, duas vezes */
  [{f0:205,f1:140,dur:.3,type:'sawtooth',lp:1200,am:.9,amHz:30,nf:1300,nt:'bandpass',nv:.4,v:.075,rep:2,gap:.16}],
  /* 9 Yeti: rugido frio com bafo */
  [{f0:88,f1:54,dur:.8,type:'sawtooth',lp:520,vib:.03,vibHz:5,am:.45,amHz:7,nf:950,nt:'bandpass',nq:.7,nv:.6,v:.12},
   {dur:.5,nf:2400,nt:'highpass',nv:.5,v:.03,delay:.1}]
];
/* sp = {gain,pan} de creatureGain(); devolve true se tocou um som proprio */
function zumbiAtaqueSom(z,sp){
  if((z.kind|0)===2){svMotosserra(sp);return true;}
  const tbl=ZATK[z.kind|0]||ZATK[0];
  for(const v of tbl)voice(Object.assign({},v,{gain:sp.gain,pan:sp.pan}));
  return true;
}

/* motosserra: motor grave que acelera com a serra pulsando por cima; diferente das outras vozes, que decaem logo, este som se sustenta ~0,55 s */
function svMotosserra(sp){
  if(!AC||!nbuf||sndBusy(56))return;
  const vol=volFor('sfx')*sp.gain;if(vol<=0.002)return;
  try{
    const t0=AC.currentTime,dur=.55,out=AC.createGain();
    out.gain.setValueAtTime(.0001,t0);out.gain.linearRampToValueAtTime(.11*vol*VOICE_BOOST,t0+.04);
    out.gain.setValueAtTime(.11*vol*VOICE_BOOST,t0+dur*.7);out.gain.exponentialRampToValueAtTime(.0001,t0+dur);
    let dest=AOUT;
    if(AC.createStereoPanner&&sp.pan){const pn=AC.createStereoPanner();pn.pan.value=Math.max(-1,Math.min(1,sp.pan));pn.connect(AOUT);dest=pn;}
    out.connect(dest);
    for(const [tipo,f0,f1,lp,amHz,lvl] of [['sawtooth',68,150,900,34,1],['square',136,300,1600,52,.42],['sawtooth',204,450,2200,40,.22]]){   // motor e dois harmonicos
      const o=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain(),ag=AC.createGain(),lf=AC.createOscillator(),lg=AC.createGain();
      o.type=tipo;f.type='lowpass';f.frequency.value=lp;g.gain.value=lvl;
      o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(f1,t0+dur*.8);
      ag.gain.value=.55;lf.frequency.value=amHz;lg.gain.value=.45;lf.connect(lg);lg.connect(ag.gain);
      o.connect(f);f.connect(g);g.connect(ag);ag.connect(out);
      o.start(t0);o.stop(t0+dur+.02);lf.start(t0);lf.stop(t0+dur+.02);
    }
    const ns=AC.createBufferSource(),nf=AC.createBiquadFilter(),ng=AC.createGain();   // corrente raspando
    ns.buffer=nbuf;ns.loop=true;nf.type='bandpass';nf.frequency.value=2200;nf.Q.value=.8;ng.gain.value=.35;
    ns.connect(nf);nf.connect(ng);ng.connect(out);ns.start(t0);ns.stop(t0+dur+.02);
  }catch(e){}
}

/* ---------- 2) agua ----------
   modo: 'torneira' | 'garrafa' | 'lago' | 'poco'; enche = true quando enche a garrafa em vez de beber */
function svGole(d,v){   // um gole: o "glup" desce de tom, com um pouco de ar
  svTom(d,.11,'sine',260,130,v,900);
  svRuido(d,.07,'bandpass',900,500,1.2,v*.35);
}
function somAgua(modo,enche){
  if(!AC||!nbuf||!sndThrottle('somAgua',180))return;
  const vol=volFor('sfx');if(vol<=0.002)return;
  if(modo==='torneira'){
    /* fio de agua correndo: chiado medio com tremulo rapido; ao encher a garrafa o tom sobe */
    svRuido(0,enche?.9:.6,'bandpass',enche?900:1700,enche?2600:2100,.9,.075,0,.5,26);
    svRuido(0,enche?.9:.6,'highpass',3000,3600,.7,.02);
    if(enche){for(let i=0;i<5;i++)svTom(.1+i*.15,.06,'sine',500+i*90,700+i*110,.025,1600);}   // bolhas subindo
    else{for(let i=0;i<3;i++)svGole(.3+i*.24,.07);}
  }else if(modo==='garrafa'){
    /* tampa e tres goles */
    svTom(0,.04,'square',900,700,.03,2000);
    for(let i=0;i<3;i++)svGole(.1+i*.22,.08);
  }else if(modo==='poco'){
    /* balde batendo na agua, escorrendo, e o gole */
    svTom(0,.05,'triangle',420,300,.045,1400);
    svRuido(.04,.3,'bandpass',1300,600,.8,.09);
    if(enche)for(let i=0;i<4;i++)svTom(.25+i*.12,.06,'sine',480+i*80,650+i*90,.025,1600);
    else for(let i=0;i<2;i++)svGole(.3+i*.24,.07);
  }else{   // lago e fonte: mergulha a mao, respingo e gole
    svRuido(0,.22,'bandpass',1500,700,.9,.08);
    svTom(.03,.08,'sine',700,380,.03,1500);
    if(enche)for(let i=0;i<4;i++)svTom(.2+i*.12,.06,'sine',480+i*80,650+i*90,.025,1600);
    else for(let i=0;i<2;i++)svGole(.28+i*.24,.07);
  }
}

/* ---------- 3) curativos ---------- */
function somCurativo(tipo){
  if(!AC||!nbuf||!sndThrottle('somCurativo',200))return;
  if(tipo==='kit'){   // fecho abrindo (dois estalos) e o tecido
    svTom(0,.03,'square',1700,1300,.035,3000);svTom(.09,.03,'square',1500,1100,.035,3000);
    svRuido(.16,.2,'highpass',3000,4600,.8,.06);
  }else{              // bandagem: tecido macio enrolando (sem rasgo agudo)
    svRuido(0,.5,'bandpass',1100,650,1,.055,0,.4,9);
    svTom(.12,.08,'sine',160,100,.04,400);
    svTom(.5,.16,'sine',440,587,.025,1000);
  }
}

/* ---------- 4) motor do quadriciclo (ATV, floresta) ----------
   Som continuo, como a chuva (js/02): os nos sao criados uma vez e o giro e o
   volume seguem a velocidade do veiculo a cada quadro (update() chama
   motorATVUpdate). Versao limpa, sem chiado: so o motor quatro-tempos
   (opcao 1 escolhida pelo Emerson). Marcha lenta 1500 rpm, apice 6200 rpm;
   a frequencia de ignicao (4 tempos: 1 explosao a cada 2 voltas) e rpm/120,
   o tom principal e o 2o harmonico, o tremulo e a propria ignicao e o
   harmonico agudo deixa o som audivel no celular, que quase nao reproduz
   graves. So o ATV tem motor por enquanto (floresta primeiro); carro, moto
   de neve e buggy continuam mudos. */
const ATV_RPM_IDLE=1500,ATV_RPM_PEAK=6200;
let motorATV=null;   // {ctx,out,osc1,osc2,lp,lfo}
function motorATVStart(){
  if(!AC||!AOUT)return;
  try{
    const out=AC.createGain();out.gain.value=0;
    const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=540;lp.Q.value=.7;
    const am=AC.createGain();am.gain.value=.72;
    const lfo=AC.createOscillator();lfo.type='sine';lfo.frequency.value=ATV_RPM_IDLE/120;
    const lg=AC.createGain();lg.gain.value=.28;lfo.connect(lg);lg.connect(am.gain);
    const o1=AC.createOscillator();o1.type='sawtooth';o1.frequency.value=2*ATV_RPM_IDLE/120;
    const g1=AC.createGain();g1.gain.value=1;
    const o2=AC.createOscillator();o2.type='square';o2.frequency.value=4*ATV_RPM_IDLE/120;
    const g2=AC.createGain();g2.gain.value=.5;
    o1.connect(g1);g1.connect(lp);o2.connect(g2);g2.connect(lp);lp.connect(am);am.connect(out);out.connect(AOUT);
    o1.start();o2.start();lfo.start();
    motorATV={ctx:AC,out:out,osc1:o1,osc2:o2,lp:lp,lfo:lfo};
  }catch(e){}
}
function motorATVUpdate(){
  if(!AC||!AOUT)return;
  const v=(P&&P.inVehicle&&!P.dead)?P.inVehicle:null;
  const ok=!!(v&&!v.dying&&v.hp>0&&vehKind(v)==='atv');
  if(ok&&(!motorATV||motorATV.ctx!==AC))motorATVStart();
  if(!motorATV)return;
  const t=AC.currentTime,vol=volFor('sfx');
  let g=0,rpm=ATV_RPM_IDLE;
  if(ok&&vol>0.002){
    const top=(vehSpec(v).top)||98;
    const r=Math.min(1,Math.abs(v.spd||0)/top);
    rpm=ATV_RPM_IDLE+r*(ATV_RPM_PEAK-ATV_RPM_IDLE);
    g=(0.03+r*0.10)*vol;
  }
  const firing=rpm/120;
  try{
    motorATV.osc1.frequency.setTargetAtTime(2*firing,t,.06);
    motorATV.osc2.frequency.setTargetAtTime(4*firing,t,.06);
    motorATV.lfo.frequency.setTargetAtTime(firing,t,.06);
    motorATV.lp.frequency.setTargetAtTime(540+810*(rpm-ATV_RPM_IDLE)/(ATV_RPM_PEAK-ATV_RPM_IDLE),t,.08);
    motorATV.out.gain.setTargetAtTime(g,t,.09);
  }catch(e){}
}
function motorATVStop(){if(motorATV&&AC){try{motorATV.out.gain.setTargetAtTime(0,AC.currentTime,.05);}catch(e){}}}

/* ---------- 5) motor do buggy (deserto) ----------
   Mesmo padrao do motor do ATV (secao 4): som continuo, os nos sao criados
   uma vez e o giro e o volume seguem a velocidade do veiculo a cada quadro
   (update() chama motorBuggyUpdate). Versao limpa, sem chiado: so o V8
   (opcao 5 escolhida pelo Emerson). Marcha lenta 1000 rpm, apice 5500 rpm;
   o tom principal e a propria frequencia de ignicao (onda quadrada, 1x) e
   o harmonico e a serra 2x; o tremulo e bem mais forte que no ATV (0.80),
   que e o que da o ronco do V8. So o buggy tem este motor; o ATV continua
   com o dele e carro e moto de neve continuam mudos. */
const BUGGY_RPM_IDLE=1000,BUGGY_RPM_PEAK=5500;
let motorBuggy=null;   // {ctx,out,osc1,osc2,lp,lfo}
function motorBuggyStart(){
  if(!AC||!AOUT)return;
  try{
    const out=AC.createGain();out.gain.value=0;
    const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=420;lp.Q.value=.7;
    const am=AC.createGain();am.gain.value=.60;
    const lfo=AC.createOscillator();lfo.type='sine';lfo.frequency.value=BUGGY_RPM_IDLE/120;
    const lg=AC.createGain();lg.gain.value=.40;lfo.connect(lg);lg.connect(am.gain);
    const o1=AC.createOscillator();o1.type='square';o1.frequency.value=BUGGY_RPM_IDLE/120;
    const g1=AC.createGain();g1.gain.value=1;
    const o2=AC.createOscillator();o2.type='sawtooth';o2.frequency.value=2*BUGGY_RPM_IDLE/120;
    const g2=AC.createGain();g2.gain.value=.5;
    o1.connect(g1);g1.connect(lp);o2.connect(g2);g2.connect(lp);lp.connect(am);am.connect(out);out.connect(AOUT);
    o1.start();o2.start();lfo.start();
    motorBuggy={ctx:AC,out:out,osc1:o1,osc2:o2,lp:lp,lfo:lfo};
  }catch(e){}
}
function motorBuggyUpdate(){
  if(!AC||!AOUT)return;
  const v=(P&&P.inVehicle&&!P.dead)?P.inVehicle:null;
  const ok=!!(v&&!v.dying&&v.hp>0&&vehKind(v)==='buggy');
  if(ok&&(!motorBuggy||motorBuggy.ctx!==AC))motorBuggyStart();
  if(!motorBuggy)return;
  const t=AC.currentTime,vol=volFor('sfx');
  let g=0,rpm=BUGGY_RPM_IDLE;
  if(ok&&vol>0.002){
    const top=(vehSpec(v).top)||108;
    const r=Math.min(1,Math.abs(v.spd||0)/top);
    rpm=BUGGY_RPM_IDLE+r*(BUGGY_RPM_PEAK-BUGGY_RPM_IDLE);
    g=(0.03+r*0.10)*vol;
  }
  const firing=rpm/120;
  try{
    motorBuggy.osc1.frequency.setTargetAtTime(firing,t,.06);
    motorBuggy.osc2.frequency.setTargetAtTime(2*firing,t,.06);
    motorBuggy.lfo.frequency.setTargetAtTime(firing,t,.06);
    motorBuggy.lp.frequency.setTargetAtTime(420+630*(rpm-BUGGY_RPM_IDLE)/(BUGGY_RPM_PEAK-BUGGY_RPM_IDLE),t,.08);
    motorBuggy.out.gain.setTargetAtTime(g,t,.09);
  }catch(e){}
}
function motorBuggyStop(){if(motorBuggy&&AC){try{motorBuggy.out.gain.setTargetAtTime(0,AC.currentTime,.05);}catch(e){}}}

/* ---------- 6) motor da moto de neve (sled, neve) ----------
   Mesmo padrao dos motores do ATV e do buggy (secoes 4 e 5): som continuo,
   os nos sao criados uma vez e o giro e o volume seguem a velocidade do
   veiculo a cada quadro (update() chama motorSledUpdate). Versao limpa, sem
   chiado: o esportivo turbo (opcao 3 escolhida pelo Emerson), com o assobio
   do turbo mais baixo como ele pediu. Marcha lenta 2800 rpm, apice
   10000 rpm; o tom principal e a serra 2x a ignicao, o harmonico e a
   quadrada 4x e o assobio e um seno que sobe de 1000 a 3000 Hz com a
   velocidade. A moto de neve e a mais rapida do jogo, por isso o giro
   mais alto. So a moto de neve tem este motor; o carro continua mudo. */
const SLED_RPM_IDLE=2800,SLED_RPM_PEAK=10000;
let motorSled=null;   // {ctx,out,osc1,osc2,osc3,lp,lfo}
function motorSledStart(){
  if(!AC||!AOUT)return;
  try{
    const out=AC.createGain();out.gain.value=0;
    const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1140;lp.Q.value=.7;
    const am=AC.createGain();am.gain.value=.80;
    const lfo=AC.createOscillator();lfo.type='sine';lfo.frequency.value=SLED_RPM_IDLE/120;
    const lg=AC.createGain();lg.gain.value=.20;lfo.connect(lg);lg.connect(am.gain);
    const o1=AC.createOscillator();o1.type='sawtooth';o1.frequency.value=2*SLED_RPM_IDLE/120;
    const g1=AC.createGain();g1.gain.value=1;
    const o2=AC.createOscillator();o2.type='square';o2.frequency.value=4*SLED_RPM_IDLE/120;
    const g2=AC.createGain();g2.gain.value=.55;
    const o3=AC.createOscillator();o3.type='sine';o3.frequency.value=1000;   // assobio do turbo (baixo, como o Emerson pediu)
    const g3=AC.createGain();g3.gain.value=.06;
    o1.connect(g1);g1.connect(lp);o2.connect(g2);g2.connect(lp);lp.connect(am);am.connect(out);
    o3.connect(g3);g3.connect(out);out.connect(AOUT);
    o1.start();o2.start();o3.start();lfo.start();
    motorSled={ctx:AC,out:out,osc1:o1,osc2:o2,osc3:o3,lp:lp,lfo:lfo};
  }catch(e){}
}
function motorSledUpdate(){
  if(!AC||!AOUT)return;
  const v=(P&&P.inVehicle&&!P.dead)?P.inVehicle:null;
  const ok=!!(v&&!v.dying&&v.hp>0&&vehKind(v)==='sled');
  if(ok&&(!motorSled||motorSled.ctx!==AC))motorSledStart();
  if(!motorSled)return;
  const t=AC.currentTime,vol=volFor('sfx');
  let g=0,rpm=SLED_RPM_IDLE,r=0;
  if(ok&&vol>0.002){
    const top=(vehSpec(v).top)||122;
    r=Math.min(1,Math.abs(v.spd||0)/top);
    rpm=SLED_RPM_IDLE+r*(SLED_RPM_PEAK-SLED_RPM_IDLE);
    g=(0.03+r*0.10)*vol;
  }
  const firing=rpm/120;
  try{
    motorSled.osc1.frequency.setTargetAtTime(2*firing,t,.06);
    motorSled.osc2.frequency.setTargetAtTime(4*firing,t,.06);
    motorSled.osc3.frequency.setTargetAtTime(1000+2000*r,t,.08);
    motorSled.lfo.frequency.setTargetAtTime(firing,t,.06);
    motorSled.lp.frequency.setTargetAtTime(1140+1710*r,t,.08);
    motorSled.out.gain.setTargetAtTime(g,t,.09);
  }catch(e){}
}
function motorSledStop(){if(motorSled&&AC){try{motorSled.out.gain.setTargetAtTime(0,AC.currentTime,.05);}catch(e){}}}

/* ---------- 7) motor do carro (cidade) ----------
   Mesmo padrao dos outros motores (secoes 4 a 6): som continuo, os nos sao
   criados uma vez e o giro e o volume seguem a velocidade do veiculo a cada
   quadro (update() chama motorCarUpdate). Versao limpa, sem chiado: o
   popular 1.0 tres cilindros (opcao 1 da segunda leva, escolhida pelo
   Emerson depois de rejeitar a primeira leva por soar igual aos outros
   mapas). Marcha lenta 1100 rpm, apice 6000 rpm; a frequencia de ignicao
   do 3 cilindros e rpm/40 (3 explosoes a cada 2 voltas), o tom principal
   e a serra 2x a ignicao, o harmonico e a quadrada 4x e o tremulo e forte
   (0.65), que e o que da o ronco do motorzinho urbano. Com este, os quatro
   mapas tem motor. */
const CAR_RPM_IDLE=1100,CAR_RPM_PEAK=6000;
let motorCar=null;   // {ctx,out,osc1,osc2,lp,lfo}
function motorCarStart(){
  if(!AC||!AOUT)return;
  try{
    const out=AC.createGain();out.gain.value=0;
    const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=660;lp.Q.value=.7;
    const am=AC.createGain();am.gain.value=.675;
    const lfo=AC.createOscillator();lfo.type='sine';lfo.frequency.value=CAR_RPM_IDLE/40;
    const lg=AC.createGain();lg.gain.value=.325;lfo.connect(lg);lg.connect(am.gain);
    const o1=AC.createOscillator();o1.type='sawtooth';o1.frequency.value=2*CAR_RPM_IDLE/40;
    const g1=AC.createGain();g1.gain.value=1;
    const o2=AC.createOscillator();o2.type='square';o2.frequency.value=4*CAR_RPM_IDLE/40;
    const g2=AC.createGain();g2.gain.value=.4;
    o1.connect(g1);g1.connect(lp);o2.connect(g2);g2.connect(lp);lp.connect(am);am.connect(out);out.connect(AOUT);
    o1.start();o2.start();lfo.start();
    motorCar={ctx:AC,out:out,osc1:o1,osc2:o2,lp:lp,lfo:lfo};
  }catch(e){}
}
function motorCarUpdate(){
  if(!AC||!AOUT)return;
  const v=(P&&P.inVehicle&&!P.dead)?P.inVehicle:null;
  const ok=!!(v&&!v.dying&&v.hp>0&&vehKind(v)==='car');
  if(ok&&(!motorCar||motorCar.ctx!==AC))motorCarStart();
  if(!motorCar)return;
  const t=AC.currentTime,vol=volFor('sfx');
  let g=0,rpm=CAR_RPM_IDLE;
  if(ok&&vol>0.002){
    const top=(vehSpec(v).top)||118;
    const r=Math.min(1,Math.abs(v.spd||0)/top);
    rpm=CAR_RPM_IDLE+r*(CAR_RPM_PEAK-CAR_RPM_IDLE);
    g=(0.03+r*0.10)*vol;
  }
  const firing=rpm/40;
  try{
    motorCar.osc1.frequency.setTargetAtTime(2*firing,t,.06);
    motorCar.osc2.frequency.setTargetAtTime(4*firing,t,.06);
    motorCar.lfo.frequency.setTargetAtTime(firing,t,.06);
    motorCar.lp.frequency.setTargetAtTime(660+990*(rpm-CAR_RPM_IDLE)/(CAR_RPM_PEAK-CAR_RPM_IDLE),t,.08);
    motorCar.out.gain.setTargetAtTime(g,t,.09);
  }catch(e){}
}
function motorCarStop(){if(motorCar&&AC){try{motorCar.out.gain.setTargetAtTime(0,AC.currentTime,.05);}catch(e){}}}

/* ---------- 8) fogueira (som de proximidade) ----------
   Som continuo, como a chuva e os motores: a base e o chiado sao nos
   persistentes e o volume e o panorama seguem a distancia ate a fogueira
   mais proxima a cada quadro (update() chama fogueiraUpdate). Os estalos
   sao agendados com antecedencia, num relogio proprio, para nao depender
   do ritmo dos quadros.
   Receita do som aprovado pelo Emerson (brasas, opcao 3, 1.19.6): base
   fina de ruido (lowpass 260 Hz, highpass 40 Hz — o highpass tira a deriva
   subsonica que fazia o falante distorcer), chiado leve de 6 kHz, estalos
   em rajadas de 2-4 a ~2,5/s e um estalo alto com grave a cada ~8-18 s.
   O volume segue creatureGain (alcance 180, some fora dele e abafa para
   metade se a fogueira estiver fora do predio do jogador), como as vozes
   dos zumbis. So toca fora do menu, com o jogador vivo e o volume de
   efeitos acima de zero. */
const FOG_RANGE=180;
const FOG_BED=0.35;    // ganho da base (ruido, lowpass 260 / highpass 40)
const FOG_SIZ=0.018;   // ganho do chiado leve (6 kHz)
const FOG_POP=0.21;    // ganho do estalo
const FOG_SNAP=0.42;   // ganho do estalo alto
const FOG_THUMP=0.11;  // ganho do grave do estalo alto (100 Hz)
// Niveis calibrados pelo teste (teste-sons-vivos.js): a primeira versao
// media rms 0.005 a 30 da fogueira, 3,5x mais baixo que o som aprovado no
// WhatsApp (rms 0.018); os ganhos acima ja incluem esse fator, para a
// fogueira ficar entre a marcha lenta (rms 0.010) e o apice (rms 0.045)
// do ATV, como na comparacao feita com o Emerson.
let fog=null;          // {ctx,out,pan,bed,siz}
let fogT0=0,fogClock=0,fogNext=0,fogBurst=0,fogSnapT=8;
function fogBuf(){
  /* ruido branco de 4 s com emenda sem estalo no loop (como a chuva em
     js/02): o fim se mistura com o comeco, para a base nao dar um
     solavanco a cada volta. */
  const sr=AC.sampleRate,n=Math.floor(sr*4),xf=Math.floor(sr*.4);
  const buf=AC.createBuffer(1,n,sr),d=buf.getChannelData(0);
  let pk=0;
  for(let i=0;i<n;i++){d[i]=Math.random()*2-1;pk=Math.max(pk,Math.abs(d[i]));}
  for(let i=0;i<n;i++)d[i]/=pk||1;
  for(let i=0;i<xf;i++){const k=i/xf;d[i]=d[i]*k+d[n-xf+i]*(1-k);}
  return buf;
}
function fogueiraStart(){
  if(!AC||!AOUT)return;
  try{
    const out=AC.createGain();out.gain.value=0;
    const pan=AC.createStereoPanner?AC.createStereoPanner():null;
    if(pan){pan.pan.value=0;pan.connect(AOUT);out.connect(pan);}else out.connect(AOUT);
    const buf=fogBuf();
    const bed=AC.createBufferSource();bed.buffer=buf;bed.loop=true;
    const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;lp.Q.value=.7;
    const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=40;hp.Q.value=.7;
    const bg=AC.createGain();bg.gain.value=FOG_BED;
    const lfo=AC.createOscillator();lfo.type='sine';lfo.frequency.value=.11;
    const lg=AC.createGain();lg.gain.value=FOG_BED*.15;lfo.connect(lg);lg.connect(bg.gain);
    bed.connect(lp);lp.connect(hp);hp.connect(bg);bg.connect(out);
    const siz=AC.createBufferSource();siz.buffer=buf;siz.loop=true;
    const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=6000;bp.Q.value=.6;
    const sg=AC.createGain();sg.gain.value=FOG_SIZ;
    siz.connect(bp);bp.connect(sg);sg.connect(out);
    bed.start(0,Math.random()*3);siz.start(0,Math.random()*3);lfo.start();
    fog={ctx:AC,out:out,pan:pan,bed:bed,siz:siz};
    fogT0=AC.currentTime;fogClock=0;fogNext=0;fogBurst=0;fogSnapT=8+Math.random()*10;
  }catch(e){}
}
function fogPopAt(t){
  if(!AC||!nbuf||!fog)return;
  try{
    const dur=.002+Math.random()*.006;   // 2-8 ms, como no som aprovado
    const s=AC.createBufferSource();s.buffer=nbuf;
    const g=AC.createGain();
    g.gain.setValueAtTime(FOG_POP,t);
    g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    s.connect(g);g.connect(fog.out);
    s.start(t,Math.random()*(nbuf.duration-.01),dur+.01);
    s.stop(t+dur+.02);
  }catch(e){}
}
function fogSnapAt(t){
  if(!AC||!nbuf||!fog)return;
  try{
    const dur=.004+Math.random()*.006;
    const s=AC.createBufferSource();s.buffer=nbuf;
    const g=AC.createGain();
    g.gain.setValueAtTime(FOG_SNAP,t);
    g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    s.connect(g);g.connect(fog.out);
    s.start(t,Math.random()*(nbuf.duration-.01),dur+.01);
    s.stop(t+dur+.02);
    const o=AC.createOscillator();o.type='sine';o.frequency.value=100;
    const og=AC.createGain();
    og.gain.setValueAtTime(FOG_THUMP,t);
    og.gain.exponentialRampToValueAtTime(.0001,t+.12);
    o.connect(og);og.connect(fog.out);
    o.start(t);o.stop(t+.15);
  }catch(e){}
}
function fogueiraUpdate(dt){
  if(!AC||!AOUT||!P)return;
  fogClock+=dt||0;
  let c=null,bd=FOG_RANGE;
  for(const f of campfires){const d=Math.hypot(f.x-P.x,f.y-P.y);if(d<bd){bd=d;c=f;}}
  const sp=c?creatureGain(c.x,c.y,FOG_RANGE):null;
  const ok=!!(c&&sp&&sp.gain>.02&&state!=='menu'&&!P.dead);
  if(ok&&(!fog||fog.ctx!==AC))fogueiraStart();
  if(!fog)return;
  const t=AC.currentTime,vol=volFor('sfx');
  let g=0;
  if(ok&&vol>.002)g=sp.gain*vol;
  try{
    fog.out.gain.setTargetAtTime(g,t,.09);
    if(fog.pan)fog.pan.pan.setTargetAtTime(sp?sp.pan:0,t,.09);
  }catch(e){}
  if(!ok||vol<=.002)return;
  const horizon=fogT0+fogClock+.25;
  while(fogNext<horizon){
    if(fogNext<fogT0+fogClock)fogNext=fogT0+fogClock+.02;
    fogPopAt(fogNext);
    if(fogBurst>0){fogBurst--;fogNext+=.03+Math.random()*.05;}
    else{fogBurst=1+Math.floor(Math.random()*3);fogNext+=.4+Math.random()*.8;}
  }
  fogSnapT-=dt||0;
  if(fogSnapT<=0){fogSnapAt(fogT0+fogClock+.05);fogSnapT=8+Math.random()*10;}
}
function fogueiraStop(){if(fog&&AC){try{fog.out.gain.setTargetAtTime(0,AC.currentTime,.05);}catch(e){}}}
