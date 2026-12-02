/* ============ ESPÍRITO DAS CASAS: A MECÂNICA ============
   O visual (três entidades, uma por construção) fica no arquivo 45; o susto de quando ela pega o jogador, no 46.
   Só em algumas casas (sorteio fixo pela semente do mundo: os dois jogadores têm as mesmas casas assombradas). Ela fica num cômodo dos fundos.
   Fases de um encontro:
     1 presságio  o jogador entra na casa: o ambiente some, há rastros no chão, sons dela, passos, a lanterna falha e há um alarme falso.
                  Na primeira vez de todas (marca no aparelho, fora do save) a luz da casa ainda dá uma falhada.
     2 vislumbre  ao chegar no cômodo dela, ele a vê parada por um instante; a luz baixa e ela some.
     3 caça       depois de um silêncio ela reaparece fora da vista e avança só quando não é olhada. Olhar a segura, mas não para sempre:
                  quem fica encarando perde a luz por um instante e ela surge mais perto. Porta fechada a atrasa.
                  Se alcançar o jogador, vem o susto (morte). Sair da casa é a única fuga.
   Cada cômodo assombra uma vez só e há um intervalo longo entre os encontros. Cada jogador vive isso no seu próprio jogo.
   Nada de texto na tela: o jogador descobre pelos sinais. */
const GH={on:false,vis:false,fase:'',b:null,r:null,key:'',spot:null,x:0,y:0,t:0,ft:0,kill:0,cd:150,_t:0,casa:null,
  flk:-1,dim:-1,dimFim:null,dimMeio:false,lan:-1,om:null,rastro:null,olhar:0,viu:0,espera:0,somT:0,hbT:0,porta:0,ult:0,nav:null};
const GH_COOLDOWN=240;                 // depois de um encontro em que ela apareceu
const GH_VOLTA=45;                     // saiu antes de vê-la: pode acontecer de novo logo
const GH_DEMORA=80;                    // segundos na casa sem chegar ao cômodo dela: ela vai até o jogador
const GH_OLHAR=3.2;                    // segundos encarando até ela dar um salto
const GH_VEL=[30,1.7,58];              // caça: velocidade inicial, ganho por segundo e máxima (andar = 46, correr = 78)
const GH_CONE=1.15;                    // meio ângulo do olhar (cerca de 65°)
const GH_FALHA=[[0,0],[.14,.86],[.34,.12],[.62,.92],[.9,.2],[1.18,.74],[1.7,0]];   // falha de luz: [s, escuridão]; só escurece, 3 quedas em 1,7 s
const GH_APAGAO=[[0,0],[.22,.97],[.42,.97],[.8,0]];                                 // a luz baixa uma vez (ela some ou salta)
const GH_MARCA='minisurv_fantasma_luz';
let ghMarcaMem=false;
function ghHash(b,k){const v=Math.sin((worldSeed||1)*12.9898+b.x*78.233+b.y*37.719+k*11.13)*43758.5453;return v-Math.floor(v);}
function hauntOf(b){
  if(b._h!==undefined)return b._h;
  b._h=null;
  const ty=b.type;
  if(!(ty==='house'||ty==='cabin'||ty==='apartment')||!b.rooms||b.rooms.length<3)return null;
  if(ghHash(b,1)>=(ty==='cabin'?.10:.15))return null;
  const dx=b.doorX+(b.door||20)/2,dy=b.y+b.h-WT-4;
  const c=[];
  b.rooms.forEach((r,i)=>{
    const entry=dx>=r.x-3&&dx<=r.x+r.w+3&&dy>=r.y-3&&dy<=r.y+r.h+3;
    if(!entry&&r.w*r.h>=1500)c.push(i);
  });
  if(!c.length)return null;
  const i=c[Math.floor(ghHash(b,2)*c.length)%c.length];
  b._h={i,room:b.rooms[i],key:(b.x|0)+','+(b.y|0)+','+i};
  return b._h;
}
function ghInRoom(r,x,y,m){return x>=r.x-m&&x<=r.x+r.w+m&&y>=r.y-m&&y<=r.y+r.h+m;}
const ghEntre=(a,b)=>a+Math.random()*(b-a);
function ghCurva(k,t){
  if(t<=k[0][0])return k[0][1];
  for(let i=1;i<k.length;i++)if(t<k[i][0]){const [t0,v0]=k[i-1],[t1,v1]=k[i];return v0+(v1-v0)*(t-t0)/(t1-t0);}
  return k[k.length-1][1];
}

/* ---------- caminhos por dentro da casa (grade de 4 px: paredes e móveis bloqueiam, portas não) ---------- */
const GH_G=4;
function ghNavBuild(b){
  const nx=Math.ceil(b.w/GH_G),ny=Math.ceil(b.h/GH_G),livre=new Uint8Array(nx*ny).fill(1);
  const marca=(r,pad)=>{
    const x0=Math.max(0,Math.floor((r.x-pad-b.x)/GH_G)),x1=Math.min(nx-1,Math.floor((r.x+r.w+pad-b.x)/GH_G));
    const y0=Math.max(0,Math.floor((r.y-pad-b.y)/GH_G)),y1=Math.min(ny-1,Math.floor((r.y+r.h+pad-b.y)/GH_G));
    for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){
      const px=b.x+cx*GH_G+GH_G/2,py=b.y+cy*GH_G+GH_G/2;
      if(px>r.x-pad&&px<r.x+r.w+pad&&py>r.y-pad&&py<r.y+r.h+pad)livre[cy*nx+cx]=0;
    }
  };
  for(const w of b.walls)marca(w,3);
  for(const f of b.furn)marca(f,3);
  for(let cx=0;cx<nx;cx++){livre[cx]=0;livre[(ny-1)*nx+cx]=0;}
  for(let cy=0;cy<ny;cy++){livre[cy*nx]=0;livre[cy*nx+nx-1]=0;}
  return {b,nx,ny,livre};
}
const ghPonto=(g,i)=>({x:g.b.x+(i%g.nx)*GH_G+GH_G/2,y:g.b.y+Math.floor(i/g.nx)*GH_G+GH_G/2});
/* célula livre mais próxima do ponto (-1 se não houver por perto) */
function ghCel(g,x,y){
  const cx=clamp(Math.floor((x-g.b.x)/GH_G),0,g.nx-1),cy=clamp(Math.floor((y-g.b.y)/GH_G),0,g.ny-1);
  if(g.livre[cy*g.nx+cx])return cy*g.nx+cx;
  let best=-1,bd=1e9;
  for(let r=1;r<=6;r++){
    for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
      const ax=cx+dx,ay=cy+dy;if(ax<0||ay<0||ax>=g.nx||ay>=g.ny||!g.livre[ay*g.nx+ax])continue;
      const p=ghPonto(g,ay*g.nx+ax),d=Math.hypot(p.x-x,p.y-y);
      if(d<bd&&!(g.b.iw||[]).some(w=>segRectHit(x,y,p.x,p.y,w))){bd=d;best=ay*g.nx+ax;}   // nunca do outro lado da parede
    }
    if(best>=0)break;
  }
  return best;
}
/* distância em células de todo o piso até o ponto (-1 = sem caminho) */
function ghCampo(g,x,y){
  const n=g.nx*g.ny,d=new Int32Array(n).fill(-1),i0=ghCel(g,x,y);
  if(i0<0)return d;
  const fila=new Int32Array(n);let a=0,z=0;fila[z++]=i0;d[i0]=0;
  while(a<z){
    const c=fila[a++],cx=c%g.nx,v=d[c]+1;
    if(cx>0&&g.livre[c-1]&&d[c-1]<0){d[c-1]=v;fila[z++]=c-1;}
    if(cx<g.nx-1&&g.livre[c+1]&&d[c+1]<0){d[c+1]=v;fila[z++]=c+1;}
    if(c>=g.nx&&g.livre[c-g.nx]&&d[c-g.nx]<0){d[c-g.nx]=v;fila[z++]=c-g.nx;}
    if(c+g.nx<n&&g.livre[c+g.nx]&&d[c+g.nx]<0){d[c+g.nx]=v;fila[z++]=c+g.nx;}
  }
  return d;
}
/* descida pelo campo a partir de uma célula, no máximo `passos` células */
function ghDescida(g,d,i,passos){
  const out=[i];
  while(passos-->0&&d[i]>0){
    const cx=i%g.nx;let prox=-1;
    for(const j of [cx>0?i-1:-1,cx<g.nx-1?i+1:-1,i-g.nx,i+g.nx])if(j>=0&&j<d.length&&d[j]>=0&&d[j]<d[i]){prox=j;break;}
    if(prox<0)break;
    i=prox;out.push(i);
  }
  return out;
}
function ghReta(g,x1,y1,x2,y2){
  const n=Math.ceil(Math.hypot(x2-x1,y2-y1)/2);
  for(let k=1;k<=n;k++){
    const x=x1+(x2-x1)*k/n,y=y1+(y2-y1)*k/n,cx=Math.floor((x-g.b.x)/GH_G),cy=Math.floor((y-g.b.y)/GH_G);
    if(cx<0||cy<0||cx>=g.nx||cy>=g.ny||!g.livre[cy*g.nx+cx])return false;
  }
  return true;
}
/* lugar dela no cômodo: no chão livre (nunca em cima de móvel), longe de `de` e com folga das paredes e dos móveis */
function ghLugar(g,r,de){
  const campo=ghCampo(g,de.x,de.y);
  let best=null,bs=-1e9;
  for(let i=0;i<g.livre.length;i++){
    if(!g.livre[i]||campo[i]<0)continue;
    const p=ghPonto(g,i);if(!ghInRoom(r,p.x,p.y,-7))continue;
    let folga=0;
    for(const dx of [-GH_G,0,GH_G])for(const dy of [-GH_G,0,GH_G]){const j=i+dx/GH_G+(dy/GH_G)*g.nx;if(g.livre[j])folga++;}
    const s=Math.hypot(p.x-de.x,p.y-de.y)+folga*6;
    if(s>bs){bs=s;best=p;}
  }
  return best||{x:Math.round(r.x+r.w/2),y:Math.round(r.y+r.h/2)};
}

/* ---------- sons (todos sintetizados, com lado esquerdo/direito conforme a posição) ---------- */
function ghBus(x){
  const g=AC.createGain(),pan=P?clamp((x-P.x)/110,-.9,.9):0;
  if(AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(AOUT);}else g.connect(AOUT);
  return g;
}
function ghRuido(bus,t0,dur,tipo,freq,q,v,atk){
  const s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter();
  s.buffer=nbuf;s.loop=true;f.type=tipo;f.frequency.value=freq;f.Q.value=q;
  g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(Math.max(.0002,v),t0+(atk||.006));g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  s.connect(f);f.connect(g);g.connect(bus);s.start(t0,Math.random()*(nbuf.duration-.01));s.stop(t0+dur+.02);
}
function ghNota(bus,t0,dur,tipo,f0,f1,v,atk,vib,corte){
  const o=AC.createOscillator(),g=AC.createGain();
  o.type=tipo;o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t0+dur);
  g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(Math.max(.0002,v),t0+(atk||.01));
  if(corte){g.gain.setValueAtTime(Math.max(.0002,v),t0+dur-.03);g.gain.linearRampToValueAtTime(.0001,t0+dur);}   // para de repente, sem estalo
  else g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  if(vib){const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=6;lg.gain.value=f0*vib;l.connect(lg);lg.connect(o.frequency);l.start(t0);l.stop(t0+dur+.02);}
  if(tipo==='sine')o.connect(g);else{const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=1700;o.connect(f);f.connect(g);}
  g.connect(bus);o.start(t0);o.stop(t0+dur+.02);
}
/* kind: o som; forca 0..1 (perto = alto); x: de onde vem */
let GH_SONS=[];                        // últimos sons tocados (para os testes)
function ghSom(kind,forca,x){
  GH_SONS.push(kind);if(GH_SONS.length>40)GH_SONS.shift();
  if(!AC||!nbuf)return;const v=volFor('sfx')*clamp(forca,0,1);if(v<=0)return;
  try{
    const t=AC.currentTime+.01,bus=ghBus(x===undefined?(P?P.x:0):x);
    if(kind==='choro'){                              // A Velada: soluços finos que param no meio
      let a=t;for(const [d,f] of [[.5,640],[.34,590],[.62,700]]){ghNota(bus,a,d,'triangle',f,f*.82,.075*v,.08,.045,d>.55);ghNota(bus,a,d,'sine',f*1.5,f*1.2,.02*v,.1,.04,d>.55);ghRuido(bus,a,.16,'bandpass',1400,2,.012*v,.05);a+=d+.1;}
    }else if(kind==='tesoura'){                      // A Costureira: cortes secos de metal
      for(let i=0;i<3;i++){const a=t+i*(.34-.1*v);ghRuido(bus,a,.045,'bandpass',3600,5,.2*v,.002);ghRuido(bus,a+.07,.03,'bandpass',5600,7,.17*v,.002);ghNota(bus,a+.07,.09,'square',2300,1900,.012*v,.002);}
    }else if(kind==='brasa'){                        // A Cinzenta: respiração pesada e estalos de fogo
      ghRuido(bus,t,1.1,'bandpass',430,1.4,.11*v,.55);ghRuido(bus,t+1.15,.9,'bandpass',300,1.4,.08*v,.2);
      for(let i=0;i<11;i++){const a=t+Math.random()*1.9;ghRuido(bus,a,.012+Math.random()*.03,'highpass',2200+Math.random()*3000,.8,(.05+.1*Math.random())*v,.001);}
    }else if(kind==='passos'){                       // passos de quem não está ali: cada um mais perto
      for(let i=0;i<4;i++){const a=t+i*.46,k=v*(.4+.2*i);ghNota(bus,a,.11,'sine',150,75,.11*k,.005);ghRuido(bus,a,.08,'bandpass',480,1.2,.07*k);ghRuido(bus,a+.05,.12,'bandpass',950,3,.02*k,.03);}
    }else if(kind==='pancada'){                      // alarme falso: algo bate forte
      ghNota(bus,t,.45,'sine',95,34,.42*v,.004);ghRuido(bus,t,.3,'lowpass',320,.8,.42*v,.003);ghRuido(bus,t,.07,'highpass',1700,.7,.12*v,.002);ghRuido(bus,t+.16,.18,'lowpass',240,.8,.16*v);
    }else if(kind==='luz'){                          // estalo elétrico da falha de luz (baixo)
      for(const a of [.02,.5,1.06]){ghNota(bus,t+a,.12,'sawtooth',110,95,.03*v,.004);for(let i=0;i<4;i++)ghRuido(bus,t+a+Math.random()*.12,.012,'highpass',3000,.7,.06*v,.001);}
    }else if(kind==='lanterna'){                     // contato ruim e clique
      for(const a of [0,.12,.55,.66])ghRuido(bus,t+a,.014,'highpass',3600,.7,.09*v,.001);ghNota(bus,t+1.4,.05,'square',420,260,.03*v,.002);
    }else if(kind==='vela'){ghRuido(bus,t,.4,'lowpass',900,.7,.1*v,.05);}                       // sopro
    else if(kind==='susto'){                         // ela está ali: duas notas desafinadas
      for(const [f,k] of [[880,1],[933,1],[1318,.5]])ghNota(bus,t,.9,'sawtooth',f,f*.96,.04*k*v,.03,.012);
      ghNota(bus,t,.6,'sine',70,40,.2*v,.01);
    }else if(kind==='porta'){                        // dobradiça rangendo: ela está abrindo
      ghNota(bus,t,.75,'sawtooth',210,390,.05*v,.2,.09);ghRuido(bus,t,.7,'bandpass',1500,8,.05*v,.25);
    }else if(kind==='sumiu'){obsStatic(true);}
  }catch(e){}
}
const GH_VOZ=['choro','tesoura','brasa'];

/* ---------- encontro ---------- */
function ghPrimeiraVez(){
  if(ghMarcaMem)return false;
  try{if(localStorage.getItem(GH_MARCA))return false;localStorage.setItem(GH_MARCA,'1');}catch(e){}
  ghMarcaMem=true;return true;
}
function ghFim(){
  GH.on=false;GH.vis=false;GH.fase='';GH.kill=0;GH.dim=-1;GH.dimFim=null;GH.flk=-1;GH.lan=-1;GH.om=null;GH.rastro=null;GH.nav=null;
}
function ghReset(){if(window.ghScareCancel)ghScareCancel();ghFim();GH.b=null;GH.casa=null;GH.cd=150;ambHush=0;ghMarcaMem=false;}
/* o jogador entrou na casa assombrada: ela já está no cômodo dela, e começam os presságios */
function ghComecar(b,h){
  const porta={x:b.doorX+b.door/2,y:b.y+b.h-WT-6};
  GH.nav=ghNavBuild(b);
  const sp=ghLugar(GH.nav,h.room,porta);
  GH.on=true;GH.vis=false;GH.fase='pressagio';GH.b=b;GH.r=h.room;GH.key=h.key;GH.spot=sp;GH.x=sp.x;GH.y=sp.y;
  GH.t=0;GH.ft=0;GH.kill=0;GH.dim=-1;GH.flk=-1;GH.lan=-1;GH.olhar=0;GH.somT=2.8;GH.hbT=1;GH.porta=0;
  GH.om={alarme:ghEntre(7,11),lanterna:ghEntre(4.5,7),passos:ghEntre(5,8),parado:0};
  GH.rastro=ghRastro(GH.nav,porta,sp);
  if(ghPrimeiraVez()){GH.flk=0;ghSom('luz',1);}
  if(window.ghScarePrepare)ghScarePrepare(ghKind(b));
}
function ghApagao(meio){GH.dim=0;GH.dimMeio=false;GH.dimFim=meio;}
const ghComodos=(x,y)=>{const v=[];roomsAt(GH.b,x,y-2,v);return v;};
function ghMesmoComodo(){const a=ghComodos(P.x,P.y);return ghComodos(GH.x,GH.y).some(r=>a.includes(r));}
/* o jogador está olhando para ela? (mesmo cômodo e dentro do campo de visão do personagem) */
function ghOlhando(){
  if(!GH.vis||P.sleeping||!ghMesmoComodo())return false;
  let d=Math.atan2(GH.y-P.y,GH.x-P.x)-P.face;
  d=Math.atan2(Math.sin(d),Math.cos(d));
  return Math.abs(d)<=GH_CONE;
}
/* presságios: o aviso. Quem prestar atenção ainda pode ir embora. */
function ghPressagio(dt){
  const b=GH.b,k=ghKind(b),om=GH.om,perto=1-clamp((Math.hypot(P.x-GH.spot.x,P.y-GH.spot.y)-30)/170,0,1);
  GH.somT-=dt;
  if(GH.somT<=0){GH.somT=ghEntre(5.5,7)-3.2*perto;ghSom(GH_VOZ[k],.35+.65*perto,GH.spot.x);}
  if(perto>.6){GH.hbT-=dt;if(GH.hbT<=0){GH.hbT=1.15;heartbeat();}}
  // a lanterna falha e apaga (dá para religar)
  if(om.lanterna>0&&GH.ft>=om.lanterna&&P.torch&&P.flashOn&&GH.flk<0){om.lanterna=0;GH.lan=0;ghSom('lanterna',1);}
  if(GH.lan>=0){
    GH.lan+=dt;
    if(GH.lan>=1.4){GH.lan=-1;if(P.flashOn){P.flashOn=false;updateFlashBtn();}}
  }
  // passos quando o jogador para para ouvir
  om.parado=P.moving?0:om.parado+dt;
  if(om.passos>0&&GH.ft>=om.passos&&om.parado>1){om.passos=0;ghSom('passos',.9,GH.spot.x);}
  // alarme falso: uma porta de dentro bate sozinha (ou algo cai)
  if(om.alarme>0&&GH.ft>=om.alarme){om.alarme=0;ghAlarme();}
  if(ghInRoom(GH.r,P.x,P.y,-6)){ghVislumbre();return;}
  if(GH.ft>=GH_DEMORA&&GH.dim<0){                      // quem fica na casa sem ir até ela: ela vem (sem vislumbre, direto à caça)
    ghMarcar();ghSom('sumiu',.8,GH.spot.x);
    ghApagao(()=>{GH.vis=false;GH.fase='sumiu';GH.ft=0;GH.espera=ghEntre(1.2,2);});
  }
}
function ghMarcar(){P.hd=P.hd||[];if(!P.hd.includes(GH.key))P.hd.push(GH.key);GH.cd=GH_COOLDOWN;}
function ghAlarme(){
  const meus=ghComodos(P.x,P.y);
  const livre=d=>![P,...Object.values(remotePlayers),...zombies].some(e=>e&&!e.dead&&Math.abs(e.x-(d.r.x+d.r.w/2))<d.r.w/2+10&&Math.abs(e.y-(d.r.y+d.r.h/2))<d.r.h/2+10);
  const abertas=(GH.b.doors||[]).filter(d=>d.open===1&&!d.front&&livre(d));
  const longe=d=>Math.hypot(d.r.x+d.r.w/2-P.x,d.r.y+d.r.h/2-P.y);
  abertas.sort((a,c)=>longe(c)-longe(a));
  const d=abertas[0];
  let x;
  if(d){setDoor(d,0);x=d.r.x+d.r.w/2;}
  else{const o=GH.b.rooms.filter(r=>!meus.includes(r));const r=o.length?o[Math.floor(Math.random()*o.length)]:GH.r;x=r.x+r.w/2;}
  ghSom('pancada',1,x);shake=Math.max(shake,2.5);
}
function ghVislumbre(){
  if(Math.hypot(P.x-GH.spot.x,P.y-GH.spot.y)<30)GH.spot=ghLugar(GH.nav,GH.r,P);
  GH.x=GH.spot.x;GH.y=GH.spot.y;GH.fase='vislumbre';GH.vis=true;GH.ft=0;GH.viu=0;GH.lan=-1;
  ghMarcar();shake=Math.max(shake,3);
  ghSom('susto',.8,GH.x);
}
function ghVislumbreTick(dt){
  if(GH.dim>=0)return;
  const olha=ghOlhando();
  if(olha)GH.viu+=dt;
  if(GH.viu>=1.3||(GH.viu>=.15&&!olha)||GH.ft>=3.5||!ghMesmoComodo()||Math.hypot(P.x-GH.x,P.y-GH.y)<22){
    ghSom(ghKind(GH.b)===0?'vela':'sumiu',.9,GH.x);
    ghApagao(()=>{GH.vis=false;GH.fase='sumiu';GH.ft=0;GH.espera=ghEntre(1.8,2.8);});
  }
}
/* onde ela reaparece: fora da vista, mais longe da saída do que o jogador, a poucos passos dele */
function ghEmboscada(){
  const g=GH.nav,b=GH.b,doJogador=ghCampo(g,P.x,P.y),daSaida=ghCampo(g,b.doorX+b.door/2,b.y+b.h-WT-6),meus=ghComodos(P.x,P.y);
  const ip=ghCel(g,P.x,P.y),saida=ip>=0?daSaida[ip]:0;
  let best=null,bs=-1e9;
  // nasce sempre atrás do jogador (do lado de dentro, a saída fica livre); só se não houver lugar assim chega mais perto, e por último aceita qualquer lado
  for(const [dmin,atras] of [[48,true],[32,true],[48,false]]){
    for(let i=0;i<g.livre.length;i++){
      const d=doJogador[i]*GH_G;if(d<dmin)continue;
      if(atras&&!(daSaida[i]>saida))continue;
      const p=ghPonto(g,i),cs=[];roomsAt(b,p.x,p.y-2,cs);if(!cs.length)continue;
      const mesmo=cs.some(r=>meus.includes(r));
      let a=Math.atan2(p.y-P.y,p.x-P.x)-P.face;a=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));
      if(mesmo&&a<GH_CONE+.5)continue;                                       // nunca nasce na frente dos olhos
      let s=-Math.abs(d-72);
      if(mesmo)s+=25;
      if(ghInRoom({x:p.x-1,y:p.y-1,w:2,h:2},P.x,P.y,30))s-=80;
      s+=Math.random()*10;
      if(s>bs){bs=s;best=p;}
    }
    if(best)break;
  }
  return best||ghLugar(g,GH.r,P);
}
function ghCacar(){
  const p=ghEmboscada();
  GH.x=p.x;GH.y=p.y;GH.fase='caca';GH.vis=true;GH.ft=0;GH.olhar=0;GH.somT=.05;GH.hbT=0;GH.porta=0;GH.ult=Math.hypot(P.x-p.x,P.y-p.y);
}
function ghCacaTick(dt){
  const g=GH.nav,d=Math.hypot(P.x-GH.x,P.y-GH.y),perto=1-clamp((d-15)/110,0,1);
  GH.hbT-=dt;if(GH.hbT<=0){GH.hbT=1.1-.65*perto;heartbeat();}
  GH.somT-=dt;
  const olha=ghOlhando();
  if(GH.somT<=0){GH.somT=ghEntre(2.4,3.4)-1.1*perto;if(!olha)ghSom(GH_VOZ[ghKind(GH.b)],.35+.65*perto,GH.x);}
  // alcançou
  if(GH.ft>.5&&Math.hypot(P.x-GH.x,(P.y-GH.y)*1.15)<11&&!wallBlocks(GH.x,GH.y,P.x,P.y)){ghCatch();return;}
  if(GH.dim>=0)return;
  if(olha){
    if(GH.ult-d>22){ghSom('susto',.55+.45*perto,GH.x);shake=Math.max(shake,2);}   // olhou de novo e ela está bem mais perto
    GH.ult=d;GH.porta=0;GH.olhar+=dt;
    if(GH.olhar>=GH_OLHAR){GH.olhar=0;ghApagao(ghSalto);}
    return;
  }
  GH.olhar=Math.max(0,GH.olhar-dt*.5);
  if(GH.ft<.9)return;                                                       // um instante antes de começar a vir
  const campo=ghCampo(g,P.x,P.y),i=ghCel(g,GH.x,GH.y);
  let alvo={x:P.x,y:P.y};
  if(i>=0&&campo[i]>1){
    const cam=ghDescida(g,campo,i,8);
    alvo=ghPonto(g,cam[Math.min(1,cam.length-1)]);
    for(let k=cam.length-1;k>1;k--){const q=ghPonto(g,cam[k]);if(ghReta(g,GH.x,GH.y,q.x,q.y)){alvo=q;break;}}
  }
  const dx=alvo.x-GH.x,dy=alvo.y-GH.y,l=Math.hypot(dx,dy);if(l<.01)return;
  let v=Math.min(GH_VEL[2],GH_VEL[0]+GH_VEL[1]*GH.ft);if(!ghMesmoComodo())v*=1.2;
  const passo=Math.min(l,v*dt),nx=GH.x+dx/l*passo,ny=GH.y+dy/l*passo;
  // porta fechada no caminho: ela leva um instante para abrir (e dá para ouvir)
  const ax=GH.x+dx/l*7,ay=GH.y+dy/l*7;
  const porta=(GH.b.doors||[]).find(q=>q.open===0&&!q.front&&segRectHit(GH.x,GH.y,ax,ay,q.r));
  if(porta){
    if(GH.porta===0)ghSom('porta',.9,porta.r.x+porta.r.w/2);
    GH.porta+=dt;
    if(GH.porta>=.9){setDoor(porta,1);GH.porta=0;}
    return;
  }
  GH.porta=0;GH.x=nx;GH.y=ny;
}
/* quem fica encarando perde a luz por um instante, e ela surge mais perto (ou pega) */
function ghSalto(){
  const g=GH.nav,campo=ghCampo(g,P.x,P.y),i=ghCel(g,GH.x,GH.y),tot=i>=0&&campo[i]>=0?campo[i]*GH_G:Math.hypot(P.x-GH.x,P.y-GH.y);
  if(tot<=26){GH.dim=-1;ghCatch();return;}
  const resta=Math.max(18,tot*.52);
  if(i>=0&&campo[i]>=0){
    const cam=ghDescida(g,campo,i,Math.round((tot-resta)/GH_G));
    const p=ghPonto(g,cam[cam.length-1]);GH.x=p.x;GH.y=p.y;
  }else{const k=resta/tot;GH.x=P.x+(GH.x-P.x)*k;GH.y=P.y+(GH.y-P.y)*k;}
  GH.ult=Math.hypot(P.x-GH.x,P.y-GH.y);
  ghSom('susto',.9,GH.x);
}
function updateGhost(dt){
  if(GH._t>T+.5)ghReset();GH._t=T;
  if(!P||P.dead){if(GH.on)ghFim();ambHush=0;return;}
  if(state!=='play')return;
  ambHush=clamp(ambHush+(GH.on?dt/2.2:-dt/1.5),0,1);                          // o ambiente some durante o encontro e volta depois
  const dentro=P.inside||null,entrou=dentro&&dentro!==GH.casa;
  GH.casa=dentro;
  if(!GH.on){
    GH.cd-=dt;
    if(!entrou||GH.cd>0||P.inVehicle)return;
    const h=hauntOf(dentro);if(!h)return;
    if(P.hd&&P.hd.includes(h.key))return;
    ghComecar(dentro,h);
    return;
  }
  if(GH.kill>0)return;   // o susto (arquivo 46) conduz a cena e encerra com a morte
  if(P.inside!==GH.b||P.inVehicle){                                           // saiu da casa: escapou
    if(GH.fase==='pressagio')GH.cd=GH_VOLTA;else ghSom('sumiu',.8);
    ghFim();return;
  }
  GH.t+=dt;GH.ft+=dt;
  if(GH.flk>=0){GH.flk+=dt;if(GH.flk>=GH_FALHA[GH_FALHA.length-1][0])GH.flk=-1;}
  if(GH.dim>=0){
    GH.dim+=dt;
    if(!GH.dimMeio&&GH.dim>=.26){GH.dimMeio=true;const f=GH.dimFim;GH.dimFim=null;if(f)f();if(!GH.on||GH.kill>0)return;}
    if(GH.dim>=GH_APAGAO[GH_APAGAO.length-1][0])GH.dim=-1;
  }
  if(GH.fase==='pressagio')ghPressagio(dt);
  else if(GH.fase==='vislumbre')ghVislumbreTick(dt);
  else if(GH.fase==='sumiu'){if(GH.ft>=GH.espera)ghCacar();}
  else if(GH.fase==='caca')ghCacaTick(dt);
}
/* pega o jogador: encosta nele (os aliados a veem ali) e começa o susto */
function ghCatch(){
  const a=Math.atan2(GH.y-P.y,GH.x-P.x);
  GH.kill=1;GH.vis=true;GH.dim=-1;GH.flk=-1;GH.x=P.x+Math.cos(a)*9;GH.y=P.y+Math.sin(a)*7;
  const limpa=()=>{ghFim();};
  ghScare(ghKind(GH.b),()=>{limpa();P._ghostKill=true;die();},limpa);
}

/* ---------- rastros no chão (do hall até o cômodo dela) ---------- */
function ghRastro(g,de,ate){
  const campo=ghCampo(g,ate.x,ate.y),i=ghCel(g,de.x,de.y),out=[];
  if(i<0||campo[i]<0)return out;
  const cam=ghDescida(g,campo,i,600);
  for(let k=3;k<cam.length-3;k+=2){
    const p=ghPonto(g,cam[k]),q=ghPonto(g,cam[k+2]);
    out.push({x:p.x,y:p.y,a:Math.atan2(q.y-p.y,q.x-p.x),s:(out.length%2)?1:-1,n:(k*37+((p.x*13+p.y*7)|0))%100});
  }
  return out;
}
/* desenhado sobre o piso, só nos cômodos à vista (chamado pelo drawInterior) */
function ghFloor(b){
  if(!GH.on||GH.b!==b||!GH.rastro)return;
  const k=ghKind(b),pts=GH.rastro;
  const sa=ctx.globalAlpha;ctx.globalAlpha=sa*clamp(GH.t/1.2,0,1);
  for(let i=0;i<pts.length;i++){
    const p=pts[i];if(!seeIn(b,p.x,p.y))continue;
    const nx=-Math.sin(p.a),ny=Math.cos(p.a);
    if(k===0){                                                     // pingos de cera
      if(i%2===0){const x=p.x+nx*((p.n%5)-2),y=p.y+ny*((p.n%3)-1);R(x,y,2,1,'#d8cfa8');R(x,y+1,2,1,'rgba(60,48,30,.45)');if(p.n%3===0){R(x+2,y-1,1,1,'#f4ecc8');}}
    }else if(k===1){                                               // linha vermelha solta pelo chão
      const q=pts[i+1];if(!q||!seeIn(b,q.x,q.y))continue;
      const w=(j,r)=>({x:r.x-Math.sin(r.a)*Math.sin(j*1.7)*2.4,y:r.y+Math.cos(r.a)*Math.sin(j*1.7)*2.4});
      const u=w(i,p),v=w(i+1,q),n=Math.ceil(Math.hypot(v.x-u.x,v.y-u.y))||1;
      for(let j=0;j<n;j++){const x=u.x+(v.x-u.x)*j/n,y=u.y+(v.y-u.y)*j/n;R(x,y+1,1,1,'rgba(0,0,0,.3)');R(x,y,1,1,'#b02a2e');}
      if(p.n%11===0){R(p.x+nx*3,p.y+ny*3,2,1,'#c8d0d4');}              // uma agulha
    }else if(i%2===0){                                             // pegadas de cinza, pé esquerdo e direito
      const x=p.x+nx*2.5*(i%4?1:-1),y=p.y+ny*2.5*(i%4?1:-1),h=Math.abs(Math.cos(p.a))>.7;
      R(x-1,y-1,h?4:2,h?2:4,'rgba(18,14,12,.75)');R(x+(h?3:-1),y+(h?-1:3),h?1:2,h?2:1,'rgba(150,142,134,.55)');
      if(p.n%4===0)R(x,y,1,1,'#e0580c');
    }
  }
  ctx.globalAlpha=sa;
}
/* ---------- tela: penumbra do encontro (a lanterna abre mais a visão), falha de luz e o apagão ---------- */
function ghTensao(){
  if(GH.fase==='caca')return .55+.45*(1-clamp((Math.hypot(P.x-GH.x,P.y-GH.y)-15)/110,0,1));
  if(GH.fase==='pressagio')return .2+.3*(1-clamp((Math.hypot(P.x-GH.spot.x,P.y-GH.spot.y)-30)/170,0,1));
  return .65;
}
/* quanto a lanterna está iluminando agora (1 acesa, 0 apagada; falhando oscila devagar) */
function ghLanterna(){
  if(!P.torch||!P.flashOn)return 0;
  return GH.lan>=0?1-ghCurva([[0,0],[.12,.9],[.3,.15],[.6,1],[.9,.3],[1.4,1]],GH.lan):1;
}
function ghostFx(){
  if(!GH.on)return;
  const k=ghTensao(),luz=ghLanterna(),m=Math.min(W,H);
  let cx=(P.x-camX)*Z,cy=(P.y-8-camY)*Z;
  cx+=Math.cos(P.face)*m*.14*luz;cy+=Math.sin(P.face)*m*.14*luz;
  const r0=m*(.3-.13*k+.12*luz),r1=m*(.75-.2*k+.22*luz),f=clamp(ambHush*1.3,0,1);
  const g=ctx.createRadialGradient(cx,cy,r0,cx,cy,r1);
  g.addColorStop(0,'rgba(4,8,16,0)');g.addColorStop(1,'rgba(2,3,9,'+((.42+.46*k)*f).toFixed(3)+')');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='rgba(60,90,130,'+(.07*f).toFixed(3)+')';ctx.fillRect(0,0,W,H);
  if(GH.fase==='vislumbre'&&GH.ft<.5){
    const n=Math.round(9*(1-GH.ft/.5));
    for(let i=0;i<n;i++){ctx.fillStyle=Math.random()<.5?'rgba(255,255,255,.12)':'rgba(0,0,0,.4)';ctx.fillRect(0,Math.random()*H,W,1+Math.random()*3);}
  }
  let escuro=0;
  if(GH.flk>=0)escuro=ghCurva(GH_FALHA,GH.flk);
  if(GH.dim>=0)escuro=Math.max(escuro,ghCurva(GH_APAGAO,GH.dim));
  if(escuro>0){ctx.fillStyle='rgba(0,0,0,'+escuro.toFixed(3)+')';ctx.fillRect(0,0,W,H);}
}
