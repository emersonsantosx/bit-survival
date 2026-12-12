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
function svEncherGarrafa(){   // encher garrafa (opcao 1, sem chiado): 9 glugs redondos, base subindo 220->520 Hz, fio grave quieto por baixo
  svRuido(0,1.3,'lowpass',400,400,.8,.02,0,0,0);   // fio grave quieto
  for(let i=0;i<9;i++){const b=220+i*37.5;svTom(.05+i*.13,.11,'sine',b*1.4,b,.26,1200);}   // glug: cai de tom, a base sobe conforme a garrafa enche
}
function somAgua(modo,enche){
  if(!AC||!nbuf||!sndThrottle('somAgua',180))return;
  const vol=volFor('sfx');if(vol<=0.002)return;
  if(modo==='torneira'){
    if(enche){svEncherGarrafa();}   // encher: glug-glug (opcao 1); o fio agudo com chiado saiu
    else{   // beber direto: fio correndo + goles
      svRuido(0,.6,'bandpass',1700,2100,.9,.075,0,.5,26);
      svRuido(0,.6,'highpass',3000,3600,.7,.02);
      for(let i=0;i<3;i++)svGole(.3+i*.24,.07);
    }
  }else if(modo==='garrafa'){
    /* tampa e tres goles */
    svTom(0,.04,'square',900,700,.03,2000);
    for(let i=0;i<3;i++)svGole(.1+i*.22,.08);
  }else if(modo==='poco'){
    /* balde batendo na agua, escorrendo, e o gole */
    svTom(0,.05,'triangle',420,300,.045,1400);
    if(enche){svEncherGarrafa();}
    else{svRuido(.04,.3,'bandpass',1300,600,.8,.09);for(let i=0;i<2;i++)svGole(.3+i*.24,.07);}
  }else{   // lago e fonte: mergulha a mao, respingo e gole
    svTom(.03,.08,'sine',700,380,.03,1500);   // mergulha a mao
    if(enche){svEncherGarrafa();}
    else{svRuido(0,.22,'bandpass',1500,700,.9,.08);for(let i=0;i<2;i++)svGole(.28+i*.24,.07);}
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
   chiado: o esportivo turbo (opcao 3 escolhida pelo Emerson). Marcha lenta
   2800 rpm, apice 10000 rpm; o fundamental e um seno 1x a ignicao (o grave),
   o tom principal e a serra 2x, o harmonico e a quadrada 4x (bem mais baixa)
   e o assobio e um seno discreto que sobe de 600 a 1200 Hz, agora pelo filtro.
   O filtro e bem mais fechado (550->1100 Hz) para tirar o agudo enjoado que o
   Emerson apontou (opcao B: mais grave, menos agudo). A moto de neve e a mais
   rapida do jogo, por isso o giro mais alto. */
const SLED_RPM_IDLE=2800,SLED_RPM_PEAK=10000;
/* Ganho menor que os outros motores (PR #241): nao mascarar o lo-fi do radio. Com SLED_GANHO=.5 o motor continua
   audivel, mas abaixo do ATV/buggy, e o lo-fi volta a aparecer. */
const SLED_GANHO=.5;
let motorSled=null;   // {ctx,out,osc0,osc1,osc2,osc3,lp,lfo}
function motorSledStart(){
  if(!AC||!AOUT)return;
  try{
    const out=AC.createGain();out.gain.value=0;
    const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=550;lp.Q.value=.7;
    const am=AC.createGain();am.gain.value=.80;
    const lfo=AC.createOscillator();lfo.type='sine';lfo.frequency.value=SLED_RPM_IDLE/120;
    const lg=AC.createGain();lg.gain.value=.20;lfo.connect(lg);lg.connect(am.gain);
    const o0=AC.createOscillator();o0.type='sine';o0.frequency.value=SLED_RPM_IDLE/120;   // fundamental (o grave)
    const g0=AC.createGain();g0.gain.value=.54;
    const o1=AC.createOscillator();o1.type='sawtooth';o1.frequency.value=2*SLED_RPM_IDLE/120;
    const g1=AC.createGain();g1.gain.value=.77;
    const o2=AC.createOscillator();o2.type='square';o2.frequency.value=4*SLED_RPM_IDLE/120;
    const g2=AC.createGain();g2.gain.value=.23;
    const o3=AC.createOscillator();o3.type='sine';o3.frequency.value=600;   // assobio do turbo (discreto, pelo filtro)
    const g3=AC.createGain();g3.gain.value=.011;
    o0.connect(g0);g0.connect(lp);o1.connect(g1);g1.connect(lp);o2.connect(g2);g2.connect(lp);o3.connect(g3);g3.connect(lp);lp.connect(am);am.connect(out);
    out.connect(AOUT);
    o0.start();o1.start();o2.start();o3.start();lfo.start();
    motorSled={ctx:AC,out:out,osc0:o0,osc1:o1,osc2:o2,osc3:o3,lp:lp,lfo:lfo};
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
    g=(0.03+r*0.10)*vol*SLED_GANHO;
  }
  const firing=rpm/120;
  try{
    motorSled.osc0.frequency.setTargetAtTime(firing,t,.06);
    motorSled.osc1.frequency.setTargetAtTime(2*firing,t,.06);
    motorSled.osc2.frequency.setTargetAtTime(4*firing,t,.06);
    motorSled.osc3.frequency.setTargetAtTime(600+600*r,t,.08);
    motorSled.lfo.frequency.setTargetAtTime(firing,t,.06);
    motorSled.lp.frequency.setTargetAtTime(550+550*r,t,.08);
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
   do 3 cilindros e rpm/40 (3 explosoes a cada 2 voltas), o fundamental e um
   seno 1x (o grave), o tom principal e a serra 2x, o harmonico e a quadrada
   4x (bem mais baixa) e o tremulo e forte (0.65), que e o que da o ronco do
   motorzinho urbano. O filtro e bem mais fechado (380->850 Hz) para tirar o
   agudo enjoado e dar corpo grave (opcao B: mais grave, menos agudo). */
const CAR_RPM_IDLE=1100,CAR_RPM_PEAK=6000;
/* Ganho menor que os outros motores (PR #241): nao mascarar o lo-fi do radio. Com CAR_GANHO=.5 o motor continua
   audivel, mas abaixo do ATV/buggy, e o lo-fi volta a aparecer. */
const CAR_GANHO=.5;
let motorCar=null;   // {ctx,out,osc0,osc1,osc2,lp,lfo}
function motorCarStart(){
  if(!AC||!AOUT)return;
  try{
    const out=AC.createGain();out.gain.value=0;
    const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=380;lp.Q.value=.7;
    const am=AC.createGain();am.gain.value=.675;
    const lfo=AC.createOscillator();lfo.type='sine';lfo.frequency.value=CAR_RPM_IDLE/40;
    const lg=AC.createGain();lg.gain.value=.325;lfo.connect(lg);lg.connect(am.gain);
    const o0=AC.createOscillator();o0.type='sine';o0.frequency.value=CAR_RPM_IDLE/40;   // fundamental (o grave)
    const g0=AC.createGain();g0.gain.value=.44;
    const o1=AC.createOscillator();o1.type='sawtooth';o1.frequency.value=2*CAR_RPM_IDLE/40;
    const g1=AC.createGain();g1.gain.value=.68;
    const o2=AC.createOscillator();o2.type='square';o2.frequency.value=4*CAR_RPM_IDLE/40;
    const g2=AC.createGain();g2.gain.value=.16;
    o0.connect(g0);g0.connect(lp);o1.connect(g1);g1.connect(lp);o2.connect(g2);g2.connect(lp);lp.connect(am);am.connect(out);out.connect(AOUT);
    o0.start();o1.start();o2.start();lfo.start();
    motorCar={ctx:AC,out:out,osc0:o0,osc1:o1,osc2:o2,lp:lp,lfo:lfo};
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
    g=(0.03+r*0.10)*vol*CAR_GANHO;
  }
  const firing=rpm/40;
  try{
    motorCar.osc0.frequency.setTargetAtTime(firing,t,.06);
    motorCar.osc1.frequency.setTargetAtTime(2*firing,t,.06);
    motorCar.osc2.frequency.setTargetAtTime(4*firing,t,.06);
    motorCar.lfo.frequency.setTargetAtTime(firing,t,.06);
    motorCar.lp.frequency.setTargetAtTime(380+470*(rpm-CAR_RPM_IDLE)/(CAR_RPM_PEAK-CAR_RPM_IDLE),t,.08);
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

/* ---------- sons continuos x pausa ----------
   Os motores e a fogueira ajustam o proprio volume dentro de update(). Quando update() nao roda (pausa, craft, tela de morte,
   susto, menu) o ultimo volume ficava tocando. frame() chama contAtivos(false) nesses casos: cala tudo uma vez; ao voltar,
   update() religa sozinho (os motores e a fogueira recalculam o ganho a cada quadro). */
let contMudo=false;
function contAtivos(roda){
  if(window.radioJogo)radioJogo(roda);   // o radio dos veiculos (js/58) para e volta junto
  if(roda){contMudo=false;return;}
  if(contMudo)return;
  contMudo=true;
  motorATVStop();motorBuggyStop();motorSledStop();motorCarStop();fogueiraStop();
  /* chuva e ambiente (vento) so seguem o jogo dentro do update(): na pausa ficavam tocando. Ao voltar, syncRainAudio e setAmbient (js/11) religam com fade. */
  try{
    if(typeof rainSt!=='undefined'&&rainSt.on&&typeof setRainMode==='function')setRainMode(false,rainSt.muff);
    if(typeof ambientGain!=='undefined'&&ambientGain&&AC){const t=AC.currentTime;ambientGain.gain.cancelScheduledValues(t);ambientGain.gain.setTargetAtTime(0,t,.15);}
  }catch(e){}
}

/* ============ 9. SOM DA ISCA NA AGUA (gravacao) ============
   O lancamento da isca era so um bipe (beep 380 Hz). O som agora e uma
   gravacao real de um plop na agua, escolhida pelo Emerson entre as
   opcoes: o plop redondo de ~600 Hz do video "Impacto en Agua Algo Cae
   al Agua" (SCFX, "No Copyright Sound Effects", download livre), com a
   segunda bolha mais baixa e um reverb leve no final para nao cortar seco.
   O jogo nao usa arquivos de audio: o OGG vai embutido em base64 e e
   decodificado com o proprio AudioContext, entao funciona no GitHub Pages
   e no APK (file://), onde fetch de arquivo local nao funciona.
   Se a decodificacao falhar, volta o bipe antigo para o lancamento nunca
   ficar mudo. Ganho 0.15: pico ~0.14, audivel sem cobrir os outros sons. */
const PLOP_B64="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";
let plopBuf=null,plopPronto=false;
function carregarPlop(){
  if(plopBuf||plopPronto||!AC)return;
  plopPronto=true;
  try{
    const bin=atob(PLOP_B64),bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    AC.decodeAudioData(bytes.buffer).then(b=>{plopBuf=b;}).catch(()=>{plopBuf=false;});
  }catch(e){plopBuf=false;}
}
function somPescaPlop(){
  const vol=volFor('sfx');if(!AC||vol<=0)return;   // nao chama aud(): os outros sons tambem nao chamam, e o resume() num OfflineAudioContext (teste) rejeita
  if(plopBuf){
    try{
      const s=AC.createBufferSource();s.buffer=plopBuf;
      const g=AC.createGain();g.gain.value=.15*vol;
      s.connect(g);g.connect(AOUT);s.start();
    }catch(e){}
    return;
  }
  if(plopBuf===false){beep(380,.08,'sine',.04,-80);return;}   // gravacao indisponivel: bipe antigo
  carregarPlop();beep(380,.08,'sine',.04,-80);   // primeira vez: carrega e usa o bipe
}
