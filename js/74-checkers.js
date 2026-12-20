/* ============ CHECKERS (DAMAS BRASILEIRAS) DO FLIPERAMA: 1 jogador contra a CPU ou 2 jogadores em rede ============
   Abre pelo menu do fliperama (js/72). Tabuleiro 8x8 com 8 pecas de cada lado (duas fileiras), casas escuras jogaveis.
   REGRAS (brasileiras): pedra anda 1 casa na diagonal para frente; captura para frente E para tras; dama anda e captura a qualquer distancia
   na diagonal; captura e OBRIGATORIA e vale a LEI DA MAIORIA (tem de escolher a sequencia que pega mais pecas); as pecas capturadas so saem
   no fim da jogada e nao se captura a mesma peca duas vezes; a pedra que chega na ultima fileira no MEIO de uma captura e continua capturando
   como pedra (so vira dama se terminar a jogada ali). Perde quem fica sem pecas ou sem jogada. Empate: 20 lances seguidos so de damas, sem captura.
   CPU: busca curta (3 lances) com avaliacao basica de pecas, entao nao entrega peca de graca, mas nao e forte (com um pouco de sorte no desempate).
   MULTIPLAYER: igual ao Pong (js/73). Quem escolhe MULTIPLAYER joga contra a CPU enquanto espera e avisa ('w') os jogadores do MESMO predio;
   outro jogador toca DESAFIAR ('j'), o que esperava aceita ('s') e joga de BRANCAS (embaixo, comeca); o desafiante joga de PRETAS (tabuleiro virado).
   Jogada: 'm' {to,n,p} com os pontos de pouso (n = numero do lance; quem recebe confere se a jogada e legal). 'h' = ainda estou aqui, 'q' = saiu.
   Eventos: w espera {n,b} | x parou de esperar | j desafio {to,n} | s aceitou {to} | m jogada {to,n,p} | h presenca {to} | q saiu {to}. */
(function(){
const N=8,DIRS=[[-1,-1],[-1,1],[1,-1],[1,1]],DRAW_PLIES=20;
let S=null,keyH=null,menuTimer=0,hb=0,rafId=0,wait={};
const wnow=()=>performance.now();
const me=()=>window.myNetId?myNetId():'host';
const online=()=>typeof MP!=='undefined'&&!!(MP.active&&MP.connected&&MP.gameStarted);
const bIdx=()=>P&&P.inside?blds.indexOf(P.inside):-1;
const net=o=>{if(online()&&typeof sendEvt==='function'){o.f=me();sendEvt('chk',o);}};
const nameOf=id=>{const rp=remotePlayers[id];return rp&&rp.name||'Jogador';};
const myName=()=>(typeof MP!=='undefined'&&MP.playerName)||'Jogador';
const say=t=>{if(window.miniApi)miniApi.say(t);};

/* ---------- regras (tabuleiro = vetor de 64: 0 vazio, 1 pedra branca, 2 dama branca, -1 pedra preta, -2 dama preta; linha 0 em cima) ---------- */
const rc=i=>[i>>3,i&7],ix=(r,c)=>r*8+c,inb=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
function start(){
  const b=new Array(64).fill(0);
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){
    if((r+c)%2!==1)continue;
    if(r<=1)b[ix(r,c)]=-1;else if(r>=6)b[ix(r,c)]=1;
  }
  return b;
}
function capSeqs(b,side,from){
  const out=[],piece=b[from],king=Math.abs(piece)===2;
  const dfs=(r,c,caps,path)=>{
    let found=false;
    const empty=(rr,cc)=>{const k=ix(rr,cc);return b[k]===0||k===from;};
    for(const [dr,dc] of DIRS){
      if(!king){
        const mr=r+dr,mc=c+dc,lr=r+2*dr,lc=c+2*dc;
        if(!inb(lr,lc))continue;
        const mk=ix(mr,mc);
        if(b[mk]*side<0&&caps.indexOf(mk)<0&&empty(lr,lc)){found=true;dfs(lr,lc,caps.concat(mk),path.concat(ix(lr,lc)));}
      }else{
        let rr=r+dr,cc=c+dc;
        while(inb(rr,cc)&&empty(rr,cc)){rr+=dr;cc+=dc;}
        if(!inb(rr,cc))continue;
        const mk=ix(rr,cc);
        if(b[mk]*side<0&&caps.indexOf(mk)<0){
          let lr=rr+dr,lc=cc+dc;
          while(inb(lr,lc)&&empty(lr,lc)){found=true;dfs(lr,lc,caps.concat(mk),path.concat(ix(lr,lc)));lr+=dr;lc+=dc;}
        }
      }
    }
    if(!found&&caps.length)out.push({path,caps});
  };
  const [r0,c0]=rc(from);dfs(r0,c0,[],[from]);
  return out;
}
function legal(b,side){
  let caps=[];
  for(let i=0;i<64;i++)if(b[i]*side>0)caps=caps.concat(capSeqs(b,side,i));
  if(caps.length){
    const mx=Math.max(...caps.map(m=>m.caps.length));   // lei da maioria
    return caps.filter(m=>m.caps.length===mx);
  }
  const mv=[];
  for(let i=0;i<64;i++){
    if(b[i]*side<=0)continue;
    const [r,c]=rc(i),king=Math.abs(b[i])===2;
    for(const [dr,dc] of DIRS){
      if(!king){
        if(dr!==-side)continue;   // pedra so anda para frente
        const nr=r+dr,nc=c+dc;if(inb(nr,nc)&&b[ix(nr,nc)]===0)mv.push({path:[i,ix(nr,nc)],caps:[]});
      }else{
        let nr=r+dr,nc=c+dc;
        while(inb(nr,nc)&&b[ix(nr,nc)]===0){mv.push({path:[i,ix(nr,nc)],caps:[]});nr+=dr;nc+=dc;}
      }
    }
  }
  return mv;
}
function apply(b,m){
  const n=b.slice(),from=m.path[0],to=m.path[m.path.length-1];
  let p=n[from];n[from]=0;
  for(const k of m.caps)n[k]=0;
  const row=to>>3;
  if(Math.abs(p)===1&&((p>0&&row===0)||(p<0&&row===7)))p=p*2;   // so vira dama se a jogada TERMINA na ultima fileira
  n[to]=p;
  return n;
}
function count(b,side){let m=0,k=0;for(let i=0;i<64;i++)if(b[i]*side>0){if(Math.abs(b[i])===2)k++;else m++;}return {m,k};}

/* ---------- CPU ---------- */
function evalB(b){   // do ponto de vista das brancas
  let s=0;
  for(let i=0;i<64;i++){
    const v=b[i];if(!v)continue;
    const sg=v>0?1:-1,[r,c]=rc(i);
    if(Math.abs(v)===2)s+=sg*320;
    else{
      s+=sg*100;
      const adv=sg>0?7-r:r;s+=sg*adv*4;                 // avancar vale um pouco
      if((sg>0&&r===7)||(sg<0&&r===0))s+=sg*6;          // fileira de tras guardada
      if(c===0||c===7)s+=sg*3;                          // pedra na borda nao e capturada
    }
    if(c>=2&&c<=5&&r>=2&&r<=5)s+=sg*2;                // centro
  }
  return s;
}
function search(b,side,depth,alpha,beta){   // negamax: devolve a nota para quem joga (side)
  const mv=legal(b,side);
  if(!mv.length)return -9000-depth;
  if(depth===0)return evalB(b)*side;
  let best=-1e9;
  for(const m of mv){
    const v=-search(apply(b,m),-side,depth-1,-beta,-alpha);
    if(v>best)best=v;if(best>alpha)alpha=best;if(alpha>=beta)break;
  }
  return best;
}
function cpuPick(b,side,rnd){
  const mv=legal(b,side);if(!mv.length)return null;
  if(mv.length===1)return mv[0];
  let best=null,bv=-1e9;
  for(const m of mv){
    const v=-search(apply(b,m),-side,2,-1e9,1e9)+(rnd||Math.random)()*3;   // 3 lances no total; o sorteio so desempata jogadas parecidas
    if(v>bv){bv=v;best=m;}
  }
  return best;
}

/* ---------- partida ---------- */
function fresh(mode,opp,my){
  const s={mode,opp:opp||null,matched:false,b:start(),turn:1,my:my||1,legal:[],sel:[],last:[],over:false,win:null,ctr:0,n:0,aiT:0,lastIn:wnow(),lastOut:wnow(),xp:false,msg:'',cx:-1};
  s.legal=legal(s.b,1);
  return s;
}
function pvp(){return S&&(S.mode==='host'||S.mode==='guest');}
function myTurn(){return S&&!S.over&&S.turn===S.my&&S.mode!=='join'&&S.mode!=='none';}
function end(win,msg){
  const s=S;s.over=true;s.win=win;s.msg=msg||'';s.sel=[];
  if(win===s.my&&!s.xp){s.xp=true;if(window.miniApi)miniApi.xp();}
  say(win===0?'EMPATE':win===s.my?'VOCÊ VENCEU!':'VOCÊ PERDEU');
}
function play(m,local){
  const s=S;
  const man=Math.abs(s.b[m.path[0]])===1;
  s.b=apply(s.b,m);s.last=[m.path[0],m.path[m.path.length-1]];
  s.ctr=(m.caps.length||man)?0:s.ctr+1;
  s.n++;s.sel=[];
  if(local&&pvp())net({t:'m',to:s.opp,n:s.n-1,p:m.path});
  s.turn=-s.turn;
  s.legal=legal(s.b,s.turn);
  const loser=s.turn;   // quem esta na vez e nao tem jogada perde
  if(!s.legal.length)end(-loser,loser===s.my?'SEM JOGADAS':'');
  else if(s.ctr>=DRAW_PLIES)end(0,'20 LANCES SÓ DE DAMAS');
  else{
    s.aiT=.6;
    say(info());
  }
}
function info(){
  const s=S;if(!s||s.over)return '';
  const cap=s.legal.length&&s.legal[0].caps.length>0;
  if(s.turn===s.my)return cap?'SUA VEZ  CAPTURA OBRIGATÓRIA':'SUA VEZ';
  return pvp()?'VEZ DE '+nameOf(s.opp).toUpperCase():'VEZ DA CPU';
}
function aiTurn(){return S&&!S.over&&!pvp()&&S.mode!=='join'&&S.turn!==S.my;}
function step(dt){
  const s=S;if(!s)return;
  const t=wnow();
  if(s.mode==='join'){
    if(t-s.lastOut>4500){s.mode='none';say('SEM RESPOSTA. VOLTE AO MENU');}
    return;
  }
  if(pvp()){
    if(t-s.lastOut>2000){s.lastOut=t;net({t:'h',to:s.opp});}
    if(!s.over&&t-s.lastIn>9000){
      if(s.mode==='host'){net({t:'q',to:s.opp});toWait('O oponente saiu');return;}
      end(s.my,'CONEXÃO PERDIDA');
    }
    return;
  }
  if(aiTurn()){
    s.aiT-=dt;
    if(s.aiT<=0){
      const m=cpuPick(s.b,s.turn);
      if(m)play(m,false);else end(s.my,'');
    }
  }
}
function toWait(msg){
  S=fresh('wait');S.msg=msg||'';
  say('AGUARDANDO OPONENTE'+(msg?' ('+msg+')':''));
  extra();
}

/* ---------- toque ---------- */
function tap(k){
  const s=S;if(!s)return;
  if(s.over){menu();return;}
  if(!myTurn())return;
  const origins=s.legal.map(m=>m.path[0]);
  if(!s.sel.length){if(origins.indexOf(k)>=0)s.sel=[k];return;}
  if(s.sel.length===1&&k===s.sel[0]){s.sel=[];return;}
  const next=s.sel.concat(k);
  const c=s.legal.filter(m=>next.every((p,i)=>m.path[i]===p));
  if(!c.length){if(s.sel.length===1&&origins.indexOf(k)>=0)s.sel=[k];return;}   // outra peca da vez: troca a selecao
  if(c.length===1)play(c[0],true);   // so resta um caminho: joga a sequencia inteira
  else s.sel=next;                   // varios caminhos: pede o proximo ponto de pouso
}
function nextDots(){   // casas para onde a peca selecionada pode ir agora
  const s=S;if(!s||!s.sel.length)return [];
  const out=[];
  for(const m of s.legal){
    if(!s.sel.every((p,i)=>m.path[i]===p))continue;
    const d=m.path[s.sel.length];if(d!==undefined&&out.indexOf(d)<0)out.push(d);
  }
  return out;
}

/* ---------- tela ---------- */
const SZ=24,CW=N*SZ;
function disc(g,cx,cy,r,col){g.fillStyle=col;for(let y=-r;y<=r;y++){const w=Math.floor(Math.sqrt(r*r-y*y+.25));g.fillRect(cx-w,cy+y,w*2+1,1);}}
function render(){
  const cv=document.getElementById('kc');if(!cv||!S)return;
  const g=cv.getContext('2d'),s=S,flip=s.my===-1;
  g.fillStyle='#0c0e12';g.fillRect(0,0,CW,CW);
  const pos=i=>{const [r,c]=rc(i);return [flip?7-c:c,flip?7-r:r];};
  const dots=nextDots(),movable=myTurn()?s.legal.map(m=>m.path[0]):[];
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){
    const dark=(r+c)%2===1;
    g.fillStyle=dark?'#3b4252':'#8d8670';g.fillRect(c*SZ,r*SZ,SZ,SZ);
  }
  for(const k of s.last){const [x,y]=pos(k);g.fillStyle='rgba(199,154,84,.35)';g.fillRect(x*SZ,y*SZ,SZ,SZ);}
  for(let i=0;i<64;i++){
    const v=s.b[i];if(!v)continue;
    const [x,y]=pos(i),cx=x*SZ+SZ/2,cy=y*SZ+SZ/2,white=v>0;
    const sel=s.sel[0]===i;
    if(sel||(movable.indexOf(i)>=0&&!s.sel.length)){disc(g,cx,cy,10,sel?'#E8E0CC':'#8DA568');}
    disc(g,cx,cy,9,'#0c0e12');
    disc(g,cx,cy,8,white?'#e8e0cc':'#c0634a');
    disc(g,cx,cy,5,white?'#cfc6aa':'#9a4a36');
    g.fillStyle=white?'#fffbea':'#de8a70';g.fillRect(cx-4,cy-5,3,2);
    if(Math.abs(v)===2){g.fillStyle='#C79A54';g.fillRect(cx-3,cy-2,7,5);g.fillStyle='#0c0e12';g.fillRect(cx-1,cy-1,3,3);g.fillStyle='#C79A54';g.fillRect(cx-3,cy-4,1,2);g.fillRect(cx,cy-4,1,2);g.fillRect(cx+3,cy-4,1,2);}
  }
  for(const d of dots){const [x,y]=pos(d);g.fillStyle='#8DA568';g.fillRect(x*SZ+SZ/2-3,y*SZ+SZ/2-3,6,6);}
  if(s.mode==='join'||s.mode==='none'){g.fillStyle='rgba(12,14,18,.7)';g.fillRect(0,CW/2-12,CW,24);g.fillStyle='#e8c040';g.font='11px monospace';g.textAlign='center';g.fillText(s.mode==='join'?'CONECTANDO...':'SEM RESPOSTA',CW/2,CW/2+4);}
  if(s.over){
    g.fillStyle='rgba(12,14,18,.75)';g.fillRect(0,CW/2-26,CW,52);
    g.textAlign='center';g.fillStyle='#e8c040';g.font='bold 14px monospace';
    g.fillText(s.win===0?'EMPATE':s.win===s.my?'VOCÊ VENCEU!':'VOCÊ PERDEU',CW/2,CW/2-4);
    g.font='10px monospace';g.fillStyle='#e8e4d8';g.fillText(s.msg||'TOQUE PARA O MENU',CW/2,CW/2+14);
  }
  const a=count(s.b,s.my),o=count(s.b,-s.my),mm=document.getElementById('mscore');
  if(mm&&!s.over&&s.mode!=='join'&&s.mode!=='none')mm.textContent='VOCÊ '+(a.m+a.k)+'  x  '+(o.m+o.k)+' '+(pvp()?nameOf(s.opp).toUpperCase():'CPU');
}
function extra(){
  const e=document.getElementById('kextra');if(!e||!S)return;
  const w=S.mode==='wait'?waiters():[];
  const key=w.map(q=>q.id).join(',');
  if(e.dataset.k===key)return;e.dataset.k=key;e.innerHTML='';
  for(const q of w){const b=document.createElement('button');b.textContent='DESAFIAR '+q.n.toUpperCase();b.onclick=()=>challenge(q.id);e.appendChild(b);}
}
function waiters(){
  const t=wnow(),b=bIdx(),o=[];
  for(const id in wait){
    const w=wait[id];
    if(t-w.t>5000){delete wait[id];continue;}
    const rp=remotePlayers[id];
    if(id===me()||w.b!==b||!rp||rp.alive===false)continue;
    o.push({id,n:w.n});
  }
  return o;
}
function loop(now){
  rafId=requestAnimationFrame(loop);
  if(!S)return;
  const dt=Math.min(.05,(now-(S.last0||now))/1000);S.last0=now;
  if(S.mode==='wait'){hb-=dt;if(hb<=0){hb=2;net({t:'w',n:myName(),b:bIdx()});}extra();}
  step(dt);render();
}
function view(title){
  miniApi.box(title,'<div class="mside"><canvas id="kc" width="'+CW+'" height="'+CW+'" style="width:'+CW+'px;height:'+CW+'px;touch-action:none"></canvas></div><div class="mrow" id="kextra"></div>');
  const ov=document.getElementById('mini'),cv=ov.querySelector('#kc');
  cv.onpointerdown=e=>{
    e.preventDefault();
    const r=cv.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*N),y=Math.floor((e.clientY-r.top)/r.height*N);
    if(x<0||y<0||x>=N||y>=N||!S)return;
    const flip=S.my===-1;tap(ix(flip?7-y:y,flip?7-x:x));
  };
  keyH=e=>{if(e.code==='Escape'){miniApi.close();e.preventDefault();e.stopPropagation();}};
  window.addEventListener('keydown',keyH,true);
  if(S)S.last0=performance.now();
  rafId=requestAnimationFrame(loop);
}
function halt(){
  if(rafId){cancelAnimationFrame(rafId);rafId=0;}
  if(keyH){window.removeEventListener('keydown',keyH,true);keyH=null;}
  if(menuTimer){clearInterval(menuTimer);menuTimer=0;}
  if(S){
    if(S.matched&&S.opp)net({t:'q',to:S.opp});
    if(S.mode==='wait'||S.mode==='host')net({t:'x'});
  }
  S=null;
}

/* ---------- entradas ---------- */
function startSolo(){halt();S=fresh('solo');view('CHECKERS');say(info());}
function startWait(){halt();S=fresh('wait');view('CHECKERS  MULTIPLAYER');say('AGUARDANDO OPONENTE  JOGUE CONTRA A CPU');hb=0;}
function challenge(id){
  halt();S=fresh('join',id,-1);view('CHECKERS  MULTIPLAYER');say('DESAFIANDO '+nameOf(id).toUpperCase());
  net({t:'j',to:id,n:myName()});
}
function menu(){
  halt();
  const draw=()=>{
    const w=online()?waiters():[];
    const h='<div class="pm"><button id="km1">1 JOGADOR (CPU)</button>'+(online()?'<button id="km2">MULTIPLAYER</button>':'')
      +w.map(q=>'<button data-c="'+q.id+'">DESAFIAR '+q.n.toUpperCase()+'</button>').join('')+'<button id="km0">VOLTAR</button></div>';
    miniApi.box('CHECKERS',h);
    const ov=document.getElementById('mini');
    ov.querySelector('#km1').onclick=startSolo;
    const m2=ov.querySelector('#km2');if(m2)m2.onclick=startWait;
    ov.querySelectorAll('[data-c]').forEach(b=>{b.onclick=()=>challenge(b.dataset.c);});
    ov.querySelector('#km0').onclick=()=>{halt();miniApi.menu();};
    miniApi.say(online()?'MULTIPLAYER: JOGA CONTRA A CPU ATÉ ALGUÉM DESAFIAR':'DAMAS BRASILEIRAS');
    return w.map(q=>q.id).join(',');
  };
  let key=draw();
  menuTimer=setInterval(()=>{const w=(online()?waiters():[]).map(q=>q.id).join(',');if(w!==key)key=draw();},1000);
}

/* ---------- rede ---------- */
window.chkNet=function(d){
  if(!d||typeof d.f!=='string'||d.f.length>12||d.f===me())return;
  const t=wnow();
  switch(d.t){
    case 'w':if(typeof d.n==='string'&&Number.isFinite(d.b))wait[d.f]={n:String(d.n).replace(/[^a-zA-Z0-9À-ÿ\s\-_.]/g,'').slice(0,12)||'Jogador',b:d.b|0,t};break;
    case 'x':delete wait[d.f];break;
    case 'j':
      if(S&&S.mode==='wait'&&d.to===me()){
        S=fresh('host',d.f,1);S.matched=true;S.lastIn=t;
        net({t:'s',to:d.f});delete wait[d.f];
        say(info());
        const e=document.getElementById('kextra');if(e){e.innerHTML='';delete e.dataset.k;}
      }
      break;
    case 's':
      if(S&&S.mode==='join'&&S.opp===d.f&&d.to===me()){const o=S.opp;S=fresh('guest',o,-1);S.matched=true;S.lastIn=t;say(info());}
      break;
    case 'h':
      if(S&&S.opp===d.f&&d.to===me())S.lastIn=t;
      break;
    case 'm':
      if(S&&pvp()&&S.opp===d.f&&d.to===me()&&!S.over){
        S.lastIn=t;
        if(S.turn===S.my||d.n!==S.n||!Array.isArray(d.p)||d.p.length<2||d.p.length>16||d.p.some(v=>!Number.isInteger(v)||v<0||v>63))break;
        const m=S.legal.find(q=>q.path.length===d.p.length&&q.path.every((v,i)=>v===d.p[i]));
        if(m)play(m,false);
      }
      break;
    case 'q':
      if(S&&S.opp===d.f&&d.to===me()){
        if(S.mode==='host')toWait('O oponente saiu');
        else if(S.mode==='guest'&&!S.over)end(S.my,'O OPONENTE SAIU');
        else if(S.mode==='join'){S.mode='none';say('RECUSADO');}
      }
      break;
  }
};
window.chkOpen=menu;window.chkClose=halt;
window.chk={start,legal,apply,capSeqs,cpuPick,count,evalB,state:()=>S,step,tap,waiters,wait:()=>wait,ix};
})();
