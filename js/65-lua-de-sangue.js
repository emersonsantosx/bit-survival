/* ============ LUA DE SANGUE ============
   A cada 7 dias (7, 14, 21...) a noite vira uma horda. Nada disso entra no save: tudo sai do RELOGIO do jogo (T), igual para solo,
   anfitriao e convidado. Os horarios abaixo sao horas desde 00:00 do dia da lua (29 = 05:00 do dia seguinte).
     00:00  dia vermelho: o relogio da HUD fica vermelho e, a partir das 07:00, avisa que a noite sera de lua de sangue
     18:00  o ceu avermelha e aparece o aviso "a lua esta subindo" (nao da mais para dormir)
     21:00  a horda comeca: 3 ondas (a ultima traz o Chefe da Lua), zumbis sempre sabem onde o jogador esta, andam mais rapido
            e DERRUBAM cercas, portoes, paredes e portas do jogador (so nessa noite, ver fenceZombieHit em js/19)
     05:00  a horda acaba; 06:00 o vermelho some. Quem sobreviveu (vivo ao amanhecer) ganha a recompensa (caixa de saque e XP)
   So o anfitriao (ou o jogo solo) faz nascer zumbi e o chefe; o aviso, o ceu, o relogio e a recompensa rodam em cada aparelho.
   Estado minimo em P (vai no save sem mudar o formato): P.luaD = ultimo dia de lua ja premiado; P.luaW = dia*10 + ondas ja lancadas.
   Os numeros ficam na tabela TAB. O som e do Muse: tudo passa por som(), que usa window.luaSom(nome) quando ele existir. */
(function(){
const TAB={
  periodo:7, kMax:5,                       // lua nos dias 7, 14, 21...; k = quantas luas ja passaram (1 a 5) sobe a horda
  aviso:18, horda:21, fim:29, alvorada:30, // horas (ver acima)
  avisoDia:7,                              // a partir de 07:00 do dia da lua: "hoje a noite"
  /* ondas: t = hora em que comeca (21:00, 23:40, 02:20), n = zumbis na lua 1, inc = a mais a cada lua seguinte, esp = chance de ser especial */
  ondas:[{t:21,n:18,inc:4,esp:.25},{t:23+2/3,n:26,inc:6,esp:.45},{t:26+1/3,n:34,inc:8,esp:.6,chefe:true}],
  extraJog:.5,                             // +50% de zumbis por jogador a mais na sala
  vivos:55, vivosJog:12, vivosMax:90,      // teto de zumbis da horda vivos ao mesmo tempo (o resto espera na fila, para nao pesar no celular)
  totalMax:125,                            // teto de zumbis no mapa: passou disso, os comuns longe somem
  passo:.4, lote:2,                        // a cada .4 s nascem ate 2
  dist:[340,600],                          // distancia do jogador em que nascem (fora da tela)
  sentido:620,                             // dentro disso o zumbi sabe onde o jogador esta, sem precisar ver
  vel:1.18,                                // zumbis 18% mais rapidos na horda
  /* golpes por segundo que cada tipo de zumbi da numa peca do jogador (cerca 3 de vida, portao 3, parede 6, porta 5) */
  quebra:{0:.5,1:.55,2:1.1,3:1.8,4:.4,5:.3,6:.5,7:.9,8:.8,9:1.4},quebraPad:.5,
  chefeVida:2.4, chefeMin:100,             // o Chefe da Lua tem 2,4x a vida de um Chefe comum (chefeMin: abaixo disso nao e o da lua)
  chefeDrop:[['medkit',2],['ammo',10],['bandage',3]],
  premio:k=>[['ammo',8+4*k],['bandage',2+k],['food',2],['water',2],['medkit',1]],
  xp:k=>[['combate',40+10*k],['exploracao',20]],
  tom:.13, noiteCor:[52,4,10]              // tom vermelho do ceu (0 a 1) e a cor da noite no auge da lua
};
const S={sk:'',f:null,I:0,on:false,noite:false,avD:0,avS:0,avO:0,visto:0,wD:0,w:0,fila:0,chefe:false,sp:0,ap:0,cls:'',el:null,tb:0};

/* hora absoluta e a fase da lua: {D dia da lua, k numero da lua, t horas desde 00:00 do dia D} ou null fora do periodo */
function faseDe(H){
  const d=Math.floor(H/24)+1,h=H-(d-1)*24;
  let D=0,t=0;
  if(d>=TAB.periodo&&d%TAB.periodo===0){D=d;t=h;}
  else if(d>TAB.periodo&&(d-1)%TAB.periodo===0&&h<TAB.alvorada-24){D=d-1;t=24+h;}
  if(!D)return null;
  return {D,k:Math.max(1,Math.min(TAB.kMax,Math.round(D/TAB.periodo))),t};
}
function inten(t){   // 0 a 1: sobe das 18h as 21h, fica cheio ate 05h, some ate 06h
  if(t<TAB.aviso)return 0;
  if(t<TAB.horda)return (t-TAB.aviso)/(TAB.horda-TAB.aviso);
  if(t<TAB.fim)return 1;
  if(t<TAB.alvorada)return 1-(t-TAB.fim)/(TAB.alvorada-TAB.fim);
  return 0;
}
function ondaIdx(t){let n=0;for(let i=0;i<TAB.ondas.length;i++)if(t>=TAB.ondas[i].t)n=i+1;return n;}
function nJog(){let n=1;if(typeof MP!=='undefined'&&MP.active&&MP.isHost)for(const id in remotePlayers){const r=remotePlayers[id];if(r&&r.alive!==false&&Number.isFinite(r.x))n++;}return n;}
const hostOuSolo=()=>!MP.active||MP.isHost;
const ehChefe=z=>!!z&&(z.chefeLua||(z.kind===3&&z.max>=TAB.chefeMin));

/* ---- aviso grande no alto da tela (o toast comum e curto demais para isso) ---- */
function banner(){
  if(S.el&&S.el.isConnected)return S.el;
  const ref=document.getElementById('achv');if(!ref||!ref.parentNode)return null;
  const el=document.createElement('div');el.id='lua-aviso';el.setAttribute('role','status');el.setAttribute('aria-live','polite');
  el.appendChild(document.createElement('b'));el.appendChild(document.createElement('span'));
  ref.parentNode.appendChild(el);S.el=el;return el;
}
function aviso(t,sub){
  const el=banner();if(!el)return;
  el.firstChild.textContent=t;el.lastChild.textContent=sub||'';
  el.classList.remove('show');void el.offsetWidth;el.classList.add('show');
  clearTimeout(S.tb);S.tb=setTimeout(()=>{if(S.el)S.el.classList.remove('show');},4200);
}
/* sons: o Emerson faz com o Muse. Enquanto nao tem, um grave curto (nome: sobe, onda, chefe, fim, quebra) */
function som(n){
  try{
    if(typeof window.luaSom==='function'){window.luaSom(n);return;}
    if(n==='sobe')beep(55,1.1,'sine',.07,-12,'amb');
    else if(n==='onda')beep(48,.8,'sawtooth',.05,-18,'amb');
    else if(n==='chefe'){beep(40,1.2,'sawtooth',.07,-14,'amb');beep(80,.9,'square',.04,-30,'amb');}
    else if(n==='fim')beep(330,.6,'sine',.05,60,'amb');
  }catch(e){}
}

/* ---- estado que muda por mundo (novo jogo ou carregar outro save) ---- */
function zerar(sk){
  S.sk=sk;S.f=null;S.I=0;S.on=false;S.noite=false;S.avD=0;S.avS=0;S.avO=0;S.visto=0;S.wD=0;S.w=0;S.fila=0;S.chefe=false;S.sp=0;S.ap=0;
  setCls('');
}
function setCls(c){
  if(S.cls===c)return;S.cls=c;
  try{document.body.classList.toggle('lua-dia',c!=='');document.body.classList.toggle('lua-noite',c==='n');}catch(e){}
}

/* ---- nascer ---- */
function alvos(){
  const a=[];if(P&&!P.dead)a.push({x:P.x,y:P.y});
  if(MP.active&&MP.isHost)for(const id in remotePlayers){const r=remotePlayers[id];if(r&&r.alive!==false&&Number.isFinite(r.x))a.push({x:r.x,y:r.y});}
  return a;
}
function tipo(esp){
  if(Math.random()<esp){
    const d=Math.max(1,day|0),pool=ZUNLOCK.filter(u=>d>=u[1]&&u[0]!==3);   // o tipo 3 (Chefe) so vem como o Chefe da Lua
    if(pool.length){let tot=0;for(const u of pool)tot+=u[2];let r=Math.random()*tot;for(const u of pool){r-=u[2];if(r<=0)return u[0];}return pool[pool.length-1][0];}
  }
  return Math.random()<.58?0:1;
}
function nascer(kind){
  const al=alvos();if(!al.length)return null;
  const c=al[Math.floor(Math.random()*al.length)];
  for(let k=0;k<30;k++){
    const a=rnd(0,6.283),d=rnd(TAB.dist[0],TAB.dist[1]),x=c.x+Math.cos(a)*d,y=c.y+Math.sin(a)*d;
    if(x<30||y<30||x>WW-30||y>WH-30||solidPoint(x,y,12)||bldNear(x,y,18)||inAnyView(x,y,140))continue;
    const z=spawnZ(x,y,kind);
    z.lua=1;z.lock=4;z.seen=true;z.lastSeen={x:c.x,y:c.y};
    return z;
  }
  return null;
}
function lancar(w,f){
  const o=TAB.ondas[w];
  S.fila+=Math.round((o.n+o.inc*(f.k-1))*(1+TAB.extraJog*(nJog()-1)));
  if(o.chefe)S.chefe=true;
  S.w=w+1;if(P)P.luaW=f.D*10+S.w;
}
function bombear(dt,f){
  S.sp-=dt;if(S.sp>0||(S.fila<=0&&!S.chefe))return;
  S.sp=TAB.passo;
  const cap=Math.min(TAB.vivosMax,TAB.vivos+TAB.vivosJog*(nJog()-1));
  let viv=0;for(const z of zombies)if(!z.dead&&z.lua)viv++;
  if(S.chefe){
    const z=nascer(3);
    if(z){z.chefeLua=1;z.hp*=TAB.chefeVida;z.max*=TAB.chefeVida;S.chefe=false;viv++;}
  }
  const o=TAB.ondas[Math.max(0,Math.min(TAB.ondas.length-1,ondaIdx(f.t)-1))];
  for(let i=0;i<TAB.lote&&S.fila>0&&viv<cap;i++){
    if(!nascer(tipo(o.esp)))break;
    S.fila--;viv++;
  }
}
/* passou do teto de zumbis no mapa: somem os comuns que estao longe de todo mundo (nunca os da horda nem o chefe) */
function aparar(){
  if(zombies.length<=TAB.totalMax)return;
  const al=alvos(),dist=z=>{let m=1e9;for(const a of al){const d=Math.hypot(a.x-z.x,a.y-z.y);if(d<m)m=d;}return m;};
  const cand=zombies.filter(z=>!z.dead&&!z.lua&&!ehChefe(z)&&dist(z)>450).sort((a,b)=>dist(b)-dist(a));
  const rm=new Set(cand.slice(0,zombies.length-TAB.totalMax));
  if(rm.size)zombies=zombies.filter(z=>!rm.has(z));
}

/* ---- recompensa ao amanhecer (cada aparelho dá a sua) ---- */
function recompensa(f){
  if(!P||P.dead||P.luaD===f.D)return;
  P.luaD=f.D;
  const nomes=[];
  for(const [t,q] of TAB.premio(f.k)){
    let ok=false;try{ok=addItem(t,q);}catch(e){}
    if(!ok){for(let i=0;i<q;i++){const x=P.x+((i%2)?10:-10),y=P.y+14;items.push({t:t,x:x,y:y});if(MP.active)sendEvt('itemAdded',{t:t,x:x,y:y});}}
    nomes.push(q+' '+((ITEMS[t]&&ITEMS[t].n)||t));
  }
  if(window.PROG)for(const [id,n] of TAB.xp(f.k))PROG.xp(id,n);   // silencioso: o progresso fica na tela HABILIDADES
  aviso('AMANHECEU','Você sobreviveu à lua de sangue');
  try{toast('Recompensa: '+nomes.join(', '));achChime(true);}catch(e){}
  som('fim');
}
function fim(f){
  S.fila=0;S.chefe=false;
  if(f&&S.visto===f.D)recompensa(f);
}
/* o Chefe da Lua caiu (so o anfitriao ou o solo ve): solta o saque no chao, perto do corpo */
function chefeMorreu(z){
  if(!ehChefe(z)||!hostOuSolo())return;
  let i=0;
  for(const [t,q] of TAB.chefeDrop)for(let n=0;n<q;n++,i++){
    const it={t:t,x:z.x+rnd(-14,14),y:z.y+rnd(-10,14)};items.push(it);
    if(MP.active)sendEvt('itemAdded',{t:it.t,x:it.x,y:it.y});
  }
  aviso('O CHEFE CAIU','Ele deixou suprimentos no chão');
}

/* ---- quadro (todo aparelho) ---- */
function tick(dt){
  if(!P)return;
  const sk=(typeof worldSeed!=='undefined'?worldSeed:'')+'|'+(typeof curSlot!=='undefined'?curSlot:'');
  if(S.sk!==sk)zerar(sk);
  const H=START_HOUR+T/DAY_SECONDS*24,f=faseDe(H),antes=S.on,fAntes=S.f;
  S.f=f;S.I=f?inten(f.t):0;S.on=!!f&&f.t>=TAB.horda&&f.t<TAB.fim;S.noite=!!f&&f.t>=TAB.aviso&&f.t<TAB.alvorada;
  setCls(!f?'':S.on?'n':'d');
  if(f){
    if(f.t>=TAB.avisoDia&&S.avD!==f.D&&f.t<TAB.aviso){S.avD=f.D;aviso('HOJE É NOITE DE LUA DE SANGUE','Reforce suas defesas antes do anoitecer');}
    if(f.t>=TAB.aviso&&S.avS!==f.D){S.avS=f.D;S.avD=f.D;aviso('A LUA DE SANGUE ESTÁ SUBINDO','Fique em um lugar seguro');som('sobe');}
    if(S.on){
      S.visto=f.D;
      const bi=ondaIdx(f.t);
      if(S.avO!==f.D*10+bi){
        S.avO=f.D*10+bi;
        const ult=bi===TAB.ondas.length;
        aviso(ult?'ONDA '+bi+': O CHEFE DA LUA':'ONDA '+bi+' DE '+TAB.ondas.length,ult?'Ele destrói tudo pelo caminho':'Eles sabem onde você está');
        som(ult?'chefe':'onda');
      }
      if(hostOuSolo()){
        if(S.wD!==f.D){S.wD=f.D;const c=(P.luaW|0);S.w=Math.floor(c/10)===f.D?c%10:0;S.fila=0;S.chefe=false;}
        const idx=ondaIdx(f.t);
        while(S.w<idx)lancar(S.w,f);
        bombear(dt,f);
        S.ap-=dt;if(S.ap<=0){S.ap=2;aparar();}
      }
    }
  }
  if(antes&&!S.on)fim(fAntes||f);
}

/* ---- ganchos usados pelo resto do jogo ---- */
function ativa(){return S.on;}
function sono(){return S.noite;}
function vel(){return S.on?TAB.vel:1;}
/* o zumbi da horda que esta empurrando uma peca do jogador derruba ela (chamado por updateZ so no anfitriao ou no solo) */
function quebra(z,dt,ang){
  if(!S.on||!window.fenceZombieHit)return;
  if(window.fenceZombieHit(z,dt,TAB.quebra[z.kind]||TAB.quebraPad,ang))z._det=0;   // esta batendo numa peca: nao desvia dela, segue ate cair
}
/* cor da noite (rgb "r,g,b") puxada para o vermelho conforme a lua sobe */
function nightC(c){
  if(S.I<=0)return c;
  const a=c.split(','),b=TAB.noiteCor;
  return a.map((v,i)=>Math.round(+v+(b[i]-v)*S.I)).join(',');
}
/* ceu avermelhado e vinheta de sangue por cima da cena (js/14, antes das luzes) */
function ceu(ctx,W,H){
  const I=S.I;if(!(I>.01))return;
  const dentro=(P&&P.inside)?0.45:1,pulso=.92+.08*Math.sin(T*1.3);
  ctx.save();
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  ctx.fillStyle='rgba(150,14,18,'+(TAB.tom*I*pulso*dentro).toFixed(3)+')';ctx.fillRect(0,0,W,H);
  if(perfTotal()<2){
    const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.32,W/2,H/2,Math.hypot(W,H)*.56);
    g.addColorStop(0,'rgba(110,0,8,0)');g.addColorStop(1,'rgba(110,0,8,'+(.4*I*pulso*dentro).toFixed(3)+')');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  }
  ctx.restore();
}

window.luaSangue={TAB,faseDe,inten,ondaIdx,tick,ativa,sono,vel,quebra,nightC,ceu,chefeMorreu,ehChefe,estado:S,
  intensidade:()=>S.I,sentido:TAB.sentido,aviso,som};
})();
