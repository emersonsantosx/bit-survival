/* GORE DOS ZUMBIS
   A cada golpe ou tiro o sangue espirra na direção do ataque (nas balas, sai pelas costas) e às vezes voam lascas. Na morte o zumbi é destroçado
   conforme o que o matou (goreKind): lâmina corta cabeça, braço ou o corpo ao meio; porrada estoura a cabeça; bala fura; shotgun de perto despedaça;
   rifle arranca a cabeça ou abre o peito; atropelamento e explosão espalham os pedaços. Os pedaços têm as cores daquele zumbi, voam (altura falsa z),
   quicam, escorregam, mancham o chão e somem sozinhos (a chuva, a neve e a areia aceleram, mesmo fator das manchas de sangue).
   Só enfeite: não tem colisão com ninguém, não usa o sorteio da semente do mundo e as três listas têm limite (o mais antigo sai). Do gore, só o braço e
   as pernas arrancados do zumbi vivo entram no save (ver "ZUMBI VIVO" abaixo).
   Multiplayer: cada tela monta o seu gore a partir do golpe (direção, arma e causa vão no evento zombieDmg); na morte o sorteio vem do número do zumbi,
   então as telas espalham os pedaços do mesmo jeito.
   Prédios: o que cai dentro só aparece para quem está dentro (e no cômodo visível); o que cai sobre piso construído é desenhado por cima do piso. */
(function(){
const PIECE_LIFE=28,STAIN_LIFE=32,GRAV=240;
const BILE=['#6e8a1c','#47590f','#a8c23a'];   // fresca, seca e brilho
function sfx(n,x,y){if(window.goreSfx)goreSfx(n,x,y);}
let pieces=[],drops=[],stains=[],trail=[];
/* limites pela qualidade do aparelho (a mesma que limita as partículas) */
function caps(){const k=((window.perf?perf().partsCap:140)||140)/180;return{p:Math.round(110*k),d:Math.round(180*k),s:Math.round(150*k),t:Math.round(110*k)};}

/* ================= SPRITES (vista de cima) =================
   s pele · c camisa · p calça · b bota · h cabelo · e olho · m carne · M carne escura · o osso · g tripa · w miolo
   A luz (noroeste claro, sudeste escuro) é aplicada DEPOIS de girar, então não gira junto com a peça. */
const GRIDS={
  /* corpo caído e esparramado: cabeça à esquerda, pés à direita */
  body:['...ss..............',
        '....cc.............',
        '..hhh.cc...........',
        '.hhsssccccccpppppbb',
        'hhsesscccccPpppppbb',
        'hhssssccccMm.......',
        'hhsesscccccPpp.....',
        '.hsssscccccc.pp....',
        '..sss..ccc....pp...',
        '.........cc....ppbb',
        '..........cc....bb.',
        '...........ss......'],
  upper:['...ss.......',
         '....cc......',
         '..hhh.cc....',
         '.hhsssccccm.',
         'hhsesscccmMm',
         'hhssssccccom',
         'hhsesscccmMg',
         '.hsssscccmgg',
         '..sss..ccc.g',
         '.........cc.',
         '..........cc',
         '...........s'],
  lower:['mpppppppbb',
         'oppppppPbb',
         'Mmp.......',
         'gMpp......',
         'opppp.....',
         'mp.pppp...',
         '.....ppbb.',
         '......bb..'],
  head:['.hhh..',
        'hhssm.',
        'hsesmM',
        'hsssmo',
        'hsesm.',
        '.sss..'],
  arm:['Mcc.....',
       'occcsss.',
       'M....sss'],
  leg:['Mpppp..bb',
       'oppppppbb',
       'MPPPPPPbb'],
  meat:['mm.','mMm','.M.'],
  meat2:['mm','Mm'],
  bit:['m'],
  bone:['o....','.ooo.','....o'],
  skull:['.oo','oom','o..'],
  brain:['ww.','wwm','.m.'],
  guts:['.gg....','g..gg..','.gg..gg','...gg..'],
  cloth:['cc.','.cc'],
  skin:['ss','.m']
};
const BLOOD={m:'#9c1c1c',M:'#5c0c0c',o:'#e4dcc4',g:'#c2566a',w:'#d8909a',e:'#140c0a',
  t:'#a8c23a',T:'#5e7a18',r:'#ff3030'};   // bile do Inchado e olho do Yeti
/* peças que são o que sobrou do corpo: fazem poça ao parar (o arquivo 41 acrescenta as dele) */
const CORPSE={body:1,upper:1,lower:1};
/* variações do corpo e das metades: editam a grade base */
function variantGrid(type,v){
  const g=GRIDS[type].map(r=>r.split(''));
  const set=(x,y,ch)=>{if(g[y]&&x>=0&&x<g[y].length)g[y][x]=ch;};
  const has=f=>v.indexOf(f)>=0;
  /* sem a cabeça: toco do pescoço com o osso à mostra */
  const noHead=()=>{
    for(let y=2;y<=8;y++)for(let x=0;x<=5;x++)set(x,y,'.');
    [[5,4,'m'],[5,5,'o'],[5,6,'m'],[4,5,'M']].forEach(a=>set(a[0],a[1],a[2]));
  };
  if(type==='body'){
    if(has('H'))noHead();
    if(has('K')){   // cabeça esmagada
      noHead();
      [[1,2,'m'],[3,2,'M'],[0,4,'M'],[2,3,'w'],[3,4,'m'],[4,4,'m'],[1,5,'m'],[2,5,'o'],[3,5,'w'],[4,6,'M'],[0,7,'o'],[2,7,'m'],[3,6,'M'],[4,3,'m'],[1,8,'M'],[5,3,'w'],[1,3,'M']].forEach(a=>set(a[0],a[1],a[2]));
    }
    if(has('O')){   // peito aberto: costelas e tripas
      [[7,4,'M'],[8,4,'o'],[9,4,'M'],[10,4,'o'],[7,5,'m'],[8,5,'M'],[9,5,'o'],[10,5,'g'],[7,6,'M'],[8,6,'o'],[9,6,'M'],[10,6,'g'],[11,5,'g'],[12,6,'g'],[11,7,'g'],[8,3,'m']].forEach(a=>set(a[0],a[1],a[2]));
    }
    if(has('F')){   // furos de bala, lança ou flecha
      [[6,4,'M'],[9,6,'M'],[10,3,'m'],[10,4,'M'],[8,3,'M'],[2,5,'M']].forEach(a=>{if(g[a[1]][a[0]]!=='.')set(a[0],a[1],a[2]);});
    }
    if(has('C')){   // rastejante: não tem pernas
      for(let y=0;y<=10;y++)for(let x=12;x<g[y].length;x++)set(x,y,'.');
      set(11,4,'M');set(11,5,'o');set(11,6,'m');set(12,5,'g');set(13,6,'g');
    }
  }else if(type==='upper'&&has('H'))noHead();
  if(type==='body'||type==='upper'){
    if(has('A')){   // sem um braço
      [[9,9],[10,9],[10,10],[11,10],[11,11],[12,11]].forEach(a=>set(a[0],a[1],'.'));set(7,8,'M');set(8,8,'m');set(9,8,'o');set(8,7,'M');
    }
    if(has('B')){   // sem o outro braço (já tinha perdido um em vida)
      [[3,0],[4,0],[4,1],[5,1],[6,2],[7,2]].forEach(a=>set(a[0],a[1],'.'));set(7,3,'M');set(8,3,'m');set(9,3,'o');set(8,4,'M');
    }
  }
  return g;
}
function rotateGrid(g){const h=g.length,w=g[0].length,n=[];for(let r=0;r<w;r++){const row=[];for(let c=0;c<h;c++)row.push(g[h-1-c][r]);n.push(row);}return n;}
let CACHE=new Map();
const OUTLINE={body:1,upper:1,lower:1,head:1,arm:1,leg:1};
function colorOf(ch,pal){
  if(ch==='s')return pal.skin;if(ch==='c')return pal.shirt;if(ch==='p')return pal.pants;if(ch==='P')return Sh(pal.pants,-.25);
  if(ch==='b'||ch==='B')return pal.boot;if(ch==='h')return pal.hair;return BLOOD[ch];
}
function sprite(p){
  const key=p.type+'|'+p.v+'|'+p.rot+'|'+p.flip+'|'+p.pal.key;
  let cv=CACHE.get(key);if(cv)return cv;
  let g=variantGrid(p.type,p.v);
  if(p.flip)g=g.slice().reverse();
  for(let i=0;i<p.rot;i++)g=rotateGrid(g);
  cv=document.createElement('canvas');cv.width=g[0].length;cv.height=g.length;
  const c=cv.getContext('2d'),empty=(x,y)=>!g[y]||!g[y][x]||g[y][x]==='.';
  for(let y=0;y<g.length;y++)for(let x=0;x<g[y].length;x++){
    if(empty(x,y))continue;
    const ch=g[y][x];let col=colorOf(ch,p.pal)||'#6a1010';
    if(ch!=='e'&&ch!=='r'){
      if(empty(x,y-1)||empty(x-1,y))col=Sh(col,.18);
      else if(empty(x,y+1)||empty(x+1,y))col=Sh(col,-.3);
    }
    if((ch==='c'||ch==='p'||ch==='s')&&((x*7+y*13)%11===0))col='#7a1414';   // roupa e pele respingadas
    c.fillStyle=col;c.fillRect(x,y,1,1);
  }
  if(OUTLINE[p.type]){   // contorno escuro: o corpo se destaca da poça e da grama
    const o=document.createElement('canvas');o.width=cv.width+2;o.height=cv.height+2;const q=o.getContext('2d');
    q.fillStyle='rgba(22,6,8,.78)';
    for(let y=-1;y<=g.length;y++)for(let x=-1;x<=g[0].length;x++)
      if(empty(x,y)&&(!empty(x-1,y)||!empty(x+1,y)||!empty(x,y-1)||!empty(x,y+1)))q.fillRect(x+1,y+1,1,1);
    q.drawImage(cv,1,1);cv=o;
  }
  if(CACHE.size>600)CACHE=new Map();
  CACHE.set(key,cv);return cv;
}
/* cores daquele zumbi (as mesmas do desenho dele) */
function palOf(z){
  const st=zstyle(z.kind|0,z.si|0)||{},look=zombieLook(z.kind|0,z.si|0);
  const skin=z.skin||look.skin,shirt=z.shirt||look.shirt;
  const hex=(c,d)=>(typeof c==='string'&&c.length===7)?c:d;
  const p={skin:hex(skin,'#7a9a5a'),shirt:hex(shirt,'#5a5a4a')};
  p.pants=hex(st.pants,p.skin);p.hair=st.hs==='bald'?p.skin:hex(st.hair,'#2a2218');p.boot=st.boot===null?p.skin:hex(st.boot,'#241c16');
  if((z.kind|0)===9){p.skin='#d8e0ea';p.shirt=p.pants='#f0f4f8';p.hair='#f4f8fb';p.boot='#c8d2dc';}
  p.key=p.skin+p.shirt+p.pants+p.hair+p.boot;
  return p;
}

/* ================= CRIAÇÃO ================= */
function blocked(x1,y1,x2,y2){return wallBlocks(x1,y1,x2,y2);}
function onFloor(x,y){return window.floorAt?!!floorAt(Math.floor(x/16),Math.floor(y/16)):false;}
function place(o){o.b=bldAt(o.x,o.y);o.top=!o.b&&onFloor(o.x,o.y);}
/* mancha no chão: lista de retângulos [dx,dy,largura,altura] calculada uma vez */
function stain(x,y,kind,ang,rng,len,col){
  if(pointInLake(x,y))return;
  const px=[];
  if(kind==='dot'){px.push([0,0,rng()<.5?2:1,1]);}
  else if(kind==='blob'){px.push([-1,-1,3,2],[0,1,2,1],[2,-1,1,1]);if(rng()<.5)px.push([-3,1,1,1]);}
  else if(kind==='streak'){
    const L=len||10,cx=Math.cos(ang),cy=Math.sin(ang)*.8;
    for(let i=0;i<L;i++){
      if(i>L*.55&&rng()<.4)continue;   // o rastro se desfaz na ponta
      const j=(rng()-.5)*(i>L*.5?2.5:1),thick=i<L*.45?2:1;
      px.push([Math.round(cx*i-cy*j),Math.round(cy*i+cx*j),thick,thick]);
    }
    px.push([Math.round(cx*(L+3)),Math.round(cy*(L+3)),1,1]);
  }else{   // splat: respingo largo
    px.push([-3,-1,6,3],[-2,-2,3,1],[-1,2,4,1]);
    for(let i=0;i<9;i++){const a=rng()*6.283,d=4+rng()*7;px.push([Math.round(Math.cos(a)*d),Math.round(Math.sin(a)*d*.7),rng()<.35?2:1,1]);}
  }
  const o={x:x,y:y,px:px,l:STAIN_LIFE*(.8+rng()*.4),col:col||null,wet:col?0:(kind==='blob'?4:(kind==='splat'?7:0))};place(o);stains.push(o);
  const c=caps().s;if(stains.length>c)stains.splice(0,stains.length-c);
}
/* poça que vai crescendo embaixo do corpo caído */
function pool(x,y,rx,col){
  if(pointInLake(x,y))return;
  const o={x:x,y:y,pool:rx,age:0,seed:(Math.random()*997)|0,px:null,l:STAIN_LIFE*1.15,col:col||null};place(o);stains.push(o);
  const c=caps().s;if(stains.length>c)stains.splice(0,stains.length-c);
}
function poolRows(o){
  const g=Math.min(1,o.age/3.5),rx=3+(o.pool-3)*g,ry=rx*.55,key=Math.round(rx*2);
  if(o.pk===key)return o.px;
  const px=[],n=Math.ceil(ry);
  for(let dy=-n;dy<=n;dy++){
    const t=1-(dy*dy)/((ry+.5)*(ry+.5));if(t<=0)continue;
    const w=rx*Math.sqrt(t),h=((o.seed+dy*37)*13)%7,l=Math.round(w+(h%3)-1),r=Math.round(w+((h>>1)%3)-1);   // borda irregular
    if(l+r>0)px.push([-l,dy,l+r,1]);
  }
  o.pk=key;return o.px=px;
}
/* gota voando; ao cair pode virar manchinha */
function drop(x,y,z,vx,vy,vz,mark){
  const o={x:x,y:y,z:z,vx:vx,vy:vy,vz:vz,mark:mark!==false&&Math.random()<.45,s:Math.random()<.3?2:1,c:Math.random()<.35?'#c42a2a':(Math.random()<.5?'#9c1818':'#7a0e0e'),b:bldAt(x,y)};
  drops.push(o);const c=caps().d;if(drops.length>c)drops.splice(0,drops.length-c);
}
/* leque de gotas na direção a (abertura sp, em radianos) */
function spray(x,y,a,n,sp,v0,v1,z){
  for(let i=0;i<n;i++){
    const an=a+(Math.random()-.5)*sp,v=v0+Math.random()*(v1-v0);
    drop(x,y,z===undefined?8:z,Math.cos(an)*v,Math.sin(an)*v*.8,10+Math.random()*55);
  }
}
function piece(type,x,y,o){
  const rng=o.rng||Math.random;
  const p={type:type,v:o.v||'',x:x,y:y,z:o.z===undefined?7:o.z,vx:o.vx||0,vy:o.vy||0,vz:o.vz||0,
    rot:o.rot===undefined?(rng()*4|0):o.rot,flip:o.flip?1:0,spin:o.spin?(rng()<.5?1:3):0,spinT:.07,pal:o.pal,s:o.s||1,
    air:true,fr:o.fr||9,water:false,jet:null,l:PIECE_LIFE*(.85+rng()*.3),tr:0};
  place(p);pieces.push(p);
  const c=caps().p;if(pieces.length>c)pieces.splice(0,pieces.length-c);
  return p;
}

/* ================= O QUE CAUSOU ================= */
const KIND_BY_WEAPON={katana:'cut',axe:'cut',spear:'stab',bow:'stab',pistol:'bullet',smg:'bullet',rifle:'rifle',shotgun:'buck'};
function goreKind(i){
  if(i&&i.ca==='car')return 'run';
  if(i&&i.ca==='boom')return 'boom';
  const wn=i&&i.wn;if(!wn||!WEAPONS[wn])return 'generic';
  const k=KIND_BY_WEAPON[wn]||(WEAPONS[wn].melee?'crush':'generic');   // taco, picareta, punhos, enxada e o que mais for na mão: esmagamento
  return k==='buck'&&i.near?'burst':k;
}

/* ================= GOLPE (acertou, morrendo ou não) ================= */
const HIT={cut:{n:9,sp:2.2,v:[35,95],chip:.55},crush:{n:9,sp:2.6,v:[25,75],chip:.35},stab:{n:5,sp:.7,v:[45,100],chip:.2},
  bullet:{n:5,sp:.5,v:[60,125],chip:.3},rifle:{n:12,sp:.45,v:[80,170],chip:.85},buck:{n:4,sp:.9,v:[50,115],chip:.3},burst:{n:6,sp:1.2,v:[60,130],chip:.5},
  run:{n:9,sp:1.3,v:[50,130],chip:.5},boom:{n:7,sp:6.283,v:[40,110],chip:.5},generic:{n:5,sp:1.8,v:[30,80],chip:.2}};
function dirOf(i){return i&&Number.isFinite(i.a)?i.a:Math.random()*6.283;}
window.goreHit=function(z,i){
  const k=goreKind(i),h=HIT[k],a=dirOf(i),y=z.y;
  spray(z.x,y,a,h.n,h.sp,h.v[0],h.v[1]);
  if(k==='bullet'||k==='rifle'||k==='stab'){spray(z.x,y,a+Math.PI,2,.7,20,45);if(Math.random()<.5)stain(z.x+Math.cos(a)*(11+Math.random()*8),y+Math.sin(a)*(9+Math.random()*6),'dot',a,Math.random);}   // entrada pequena, saída pelas costas
  sfx('hit_'+k,z.x,y);
  if(Math.random()<h.chip){
    const pal=palOf(z),t=pick(['bit','bit','meat2',Math.random()<.5?'cloth':'skin']),an=a+(Math.random()-.5)*h.sp,v=30+Math.random()*55;
    piece(t,z.x,y,{pal:pal,z:9,vx:Math.cos(an)*v,vy:Math.sin(an)*v*.8,vz:35+Math.random()*50,spin:true});
  }
};

/* ================= MORTE ================= */
function seeded(n){let s=n>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
/* no multiplayer o sorteio sai do número do zumbi: todas as telas espalham igual */
function deathRng(z){
  if(!(MP&&MP.active)||typeof z.netId!=='string')return Math.random;
  let h=2166136261;for(let i=0;i<z.netId.length;i++){h^=z.netId.charCodeAt(i);h=Math.imul(h,16777619);}
  return seeded(h);
}
window.goreDeath=function(z,i){
  if(z._gored)return;z._gored=true;
  if(window.goreSpecial&&goreSpecial(z,i))return;   // Inchado, Yeti e Chefe morrem do jeito deles (arquivo 41)
  sfx('die_'+goreKind(i),z.x,z.y);
  const rng=deathRng(z),rn=(a,b)=>a+rng()*(b-a);
  const k=goreKind(i),a=i&&Number.isFinite(i.a)?i.a:rn(0,6.283),x=z.x,y=z.y,pal=palOf(z),s=zombieScale(z),big=s>1.15;
  const crawl=!!z.crawler||(z.kind|0)===5||!!z.nl,fists=i&&i.wn==='fists';
  const facing=(((Math.round(a/(Math.PI/2))%4)+4)%4),lay=[2,3,0,1][facing];   // cabeça cai para o lado de onde o golpe foi (para longe de quem bateu)
  /* quem perdeu um braço em vida cai sem ele: só sobra um braço para voar, e a morte que arranca braço leva o outro */
  const lost=!!z.mut;let arms=lost?1:2;
  const noArm=v=>!lost||v.indexOf('B')>=0?v:v+(v.indexOf('A')>=0?'B':'A');
  /* peça que voa num leque em volta de a */
  const fling=(type,sp,v0,v1,z0,z1,o)=>{
    if(type==='arm'&&arms--<=0)return null;
    if(type==='upper')o=Object.assign({},o,{v:noArm((o&&o.v)||'')});
    const an=a+(rng()-.5)*sp,v=rn(v0,v1);
    return piece(type,x+rn(-2,2),y+rn(-2,2),Object.assign({rng:rng,pal:pal,s:s,z:rn(5,11),vx:Math.cos(an)*v,vy:Math.sin(an)*v*.8,vz:rn(z0,z1),spin:true},o||{}));
  };
  const chunks=(n,sp,v0,v1,list)=>{for(let j=0;j<n+(big?3:0);j++)fling(list[(rng()*list.length)|0],sp,v0,v1,30,110);};
  /* o que sobra do corpo: cai deitado e escorrega um pouco */
  const bx=x+Math.cos(a)*9*s,by=y+Math.sin(a)*7*s,back=!blocked(x,y,bx,by);   // cai para trás (o tecido que o zumbi solta fica à vista, nos pés)
  const corpse=(type,v,push,o)=>piece(type,back?bx:x,back?by:y,Object.assign({rng:rng,pal:pal,s:s,v:(type==='lower'?v:noArm(v))+(crawl&&type==='body'?'C':''),rot:lay,z:6,vx:Math.cos(a)*push,vy:Math.sin(a)*push*.8,vz:0,fr:7},o||{}));
  const jet=(p,off,t,dir)=>{p.jet={t:t,a:dir===undefined?a:dir,ox:Math.cos(a)*off*s,oy:Math.sin(a)*off*.8*s};};   // off: distância do corte ao centro da peça, no eixo do golpe
  const streaks=(n,sp,from,L)=>{for(let j=0;j<n;j++){const an=a+(rng()-.5)*sp,d=rn(from,from+8);stain(x+Math.cos(an)*d,y+Math.sin(an)*d*.8,'streak',an,rng,Math.round(rn(L*.6,L)));}};
  const legs=n=>{if(!crawl)for(let j=0;j<n;j++)fling('leg',2.2,25,75,40,90);};

  if(k==='cut'){
    const r=rng(),axe=i.wn==='axe';
    if(r<(axe?.35:.45)){            // decapitação
      jet(corpse('body','H',22),4,1.3);fling('head',.9,55,95,70,115);
      chunks(axe?3:1,1.4,30,70,['bit','meat2','bone']);
    }else if(r<(axe?.6:.75)){       // braço decepado
      jet(corpse('body','A',18),0,.7);fling('arm',2.4,45,85,55,100);
      chunks(axe?4:2,1.6,30,75,['bit','meat2','skin','cloth']);
    }else{                          // corpo cortado ao meio
      const up=corpse('upper','',48,{vz:35});jet(up,-4,.5,a+Math.PI);
      if(!crawl)jet(corpse('lower','',6),4,1.2);
      fling('guts',.8,20,45,25,55,{spin:false});chunks(axe?4:2,1.8,25,65,['meat','meat2','bone']);
    }
    streaks(2,1.7,6,13);spray(x,y,a,14,1.9,40,110,11);stain(x,y,'blob',a,rng);
  }else if(k==='crush'){            // cabeça estoura
    corpse('body','K',fists?12:34);
    const m=fists?.7:1;
    for(let j=0;j<4;j++){fling('skull',2.6,35*m,95*m,50,120);fling('brain',2.6,25*m,80*m,45,105);}
    chunks(fists?2:4,2.6,25*m,80*m,['meat2','bit','meat','skin']);
    spray(x,y,a,fists?14:24,3.4,25,110*m,13);stain(x+Math.cos(a)*8,y+Math.sin(a)*6,'splat',a,rng);
  }else if(k==='bullet'){
    if(rng()<.25){                  // tiro na cabeça
      jet(corpse('body','HF',14),4,.8);
      for(let j=0;j<3;j++){fling('skull',1.2,40,95,45,100);fling('brain',1,35,90,40,90);}
      spray(x,y,a,14,.8,60,140,13);
    }else{corpse('body','F',20);chunks(3,.8,40,100,['bit','meat2','cloth','skin']);spray(x,y,a,10,.55,60,135,9);}
    streaks(2,.6,9,14);
  }else if(k==='rifle'){
    if(rng()<.5){                   // cabeça arrancada
      jet(corpse('body','H',40),4,1.2);fling('head',.35,110,165,60,100);
      chunks(4,.8,50,120,['skull','brain','meat2','bone']);
    }else{                          // peito aberto
      corpse('body','O',52,{vz:20});fling('guts',.5,45,80,30,60,{spin:false});
      chunks(8,.75,55,140,['meat','meat2','bone','cloth','bit']);
    }
    spray(x,y,a,26,.65,80,190,10);streaks(4,.55,9,24);
  }else if(k==='burst'){            // shotgun de perto: despedaça
    fling('head',1.4,70,135,60,115);fling('arm',1.9,55,125,45,100);fling('arm',2.2,45,110,45,100);
    corpse('upper','H',75,{vz:60,spin:true});if(!crawl)corpse('lower','',24);legs(rng()<.5?1:0);
    fling('guts',1.2,35,80,30,60,{spin:false});
    chunks(12,1.7,45,145,['meat','meat','meat2','bone','bit','cloth','skin']);
    spray(x,y,a,34,1.7,50,170,10);streaks(5,1.5,8,20);stain(x,y,'splat',a,rng);
  }else if(k==='buck'){             // shotgun de longe
    const arm=rng()<.55;
    corpse('body',arm?'AO':'OF',42,{vz:15});if(arm)fling('arm',1.5,45,95,40,90);
    chunks(6,1.3,40,105,['meat','meat2','bit','cloth','skin']);
    spray(x,y,a,18,1.1,50,140,10);streaks(3,1,8,16);
  }else if(k==='stab'){
    corpse('body','F',24);chunks(2,.6,30,70,['bit','meat2']);spray(x,y,a,12,.6,50,120,9);streaks(1,.4,8,14);
  }else if(k==='run'){              // atropelado: tudo arrastado na direção do veículo
    corpse('upper','',95,{vz:55,fr:3.2,spin:true});if(!crawl)corpse('lower','',65,{vz:30,fr:3.2});
    fling('head',1,90,170,50,100,{fr:3});fling('arm',1.5,70,150,35,90,{fr:3.5});legs(1);
    fling('guts',.6,40,90,20,40,{spin:false,fr:3});
    chunks(9,1.3,50,150,['meat','meat2','bone','bit','cloth']);
    spray(x,y,a,24,1.3,50,150,7);streaks(5,.7,3,26);stain(x,y,'splat',a,rng);
  }else if(k==='boom'){             // explosão: para todos os lados
    const O=6.283;
    fling('head',O,60,130,90,160);fling('arm',O,50,120,80,150);fling('arm',O,50,120,80,150);legs(2);
    fling('upper',O,40,90,60,120,{v:'H'});fling('guts',O,30,70,50,90,{spin:false});
    chunks(13,O,40,140,['meat','meat','meat2','bone','bit','skin','cloth']);
    spray(x,y,a,34,O,40,140,8);streaks(6,O,7,18);stain(x,y,'splat',a,rng);
  }else{
    corpse('body','F',16);chunks(3,2.4,25,70,['bit','meat2','cloth']);spray(x,y,a,10,2.4,30,80,9);
  }
};

/* ================= ZUMBI VIVO: FERIMENTOS, BRAÇO E PERNAS ARRANCADOS =================
   Os ferimentos aparecem em três níveis conforme a vida (80%, 50% e 25%). O golpe que não mata pode arrancar um braço (z.mut: 1 direito, 2 esquerdo
   do zumbi), mais fácil com lâmina, rifle, shotgun de perto e explosão. Braço e ferimentos são só visuais.
   Um golpe forte também pode arrancar as pernas (z.nl): o zumbi cai e passa a se arrastar com os braços, bem mais lento (goreSpeed), em puxões
   (goreDrag), deixando um rastro de sangue. Dano e alcance não mudam. Brute, Chefe e Yeti não perdem as pernas; o Crawler já não tem.
   No máximo um membro por golpe (a explosão pode levar os dois).
   Quem decide é o anfitrião (ou o jogo solo); o convidado recebe braço, pernas e nível no snapshot. Braço e pernas entram no save; o nível sai da vida. */
const MAIM={cut:[.8,.65],rifle:[.8,.6],burst:[.8,.7],buck:[.75,.35],boom:[.8,.7],run:[.65,.45],crush:[.55,.25],bullet:[.55,.25],stab:[.45,.15],generic:[.45,.15]};   // [vida máxima para acontecer, chance]
const LEGS={run:[.8,.7],boom:[.8,.65],burst:[.75,.5],cut:[.7,.4],rifle:[.6,.25],buck:[.6,.2],crush:[.35,.08],bullet:[.35,.05]};   // lança, arco e resto não arrancam
const NO_LEG_LOSS={2:1,3:1,5:1,9:1};
const BLEED_T=14,SPURT_T=2,DRIP_LIFE=9,TRAIL_LIFE=14;
const DRAG=.4,DRAG_MAX=22,DRAG_ONE_ARM=.7;   // arrastando: 40% da velocidade, nunca acima de 22; com um braço só, ainda mais devagar
const guest=()=>!!(MP&&MP.active&&!MP.isHost);
function woundLv(z){
  if(guest())return z.wl|0;
  const r=z.max>0?z.hp/z.max:1;
  return r<=.25?3:(r<=.5?2:(r<=.8?1:0));
}
/* o braço sai voando na direção do golpe e o toco passa a esguichar */
function sever(z,i){
  const a=dirOf(i),s=zombieScale(z),an=a+(Math.random()-.5)*1.6,v=45+Math.random()*45;
  piece('arm',z.x,z.y,{pal:palOf(z),s:s,z:9*s,vx:Math.cos(an)*v,vy:Math.sin(an)*v*.8,vz:55+Math.random()*45,spin:true});
  sfx('tear',z.x,z.y);
  spray(z.x,z.y,a,14,1.5,35,100,9*s);stain(z.x+Math.cos(a)*7,z.y+Math.sin(a)*5,'blob',a,Math.random);
  z._bt=BLEED_T;
}
/* as duas pernas saem voando, o corpo desaba na própria poça */
function legsOff(z,i){
  const a=dirOf(i),s=zombieScale(z),pal=palOf(z);
  for(let n=0;n<2;n++){const an=a+(n?.9:-.9)+(Math.random()-.5)*.6,v=35+Math.random()*45;
    piece('leg',z.x,z.y,{pal:pal,s:s,z:3*s,vx:Math.cos(an)*v,vy:Math.sin(an)*v*.8,vz:40+Math.random()*45,spin:true});}
  piece(Math.random()<.5?'guts':'meat',z.x,z.y,{pal:pal,s:s,z:4*s,vx:Math.cos(a)*30,vy:Math.sin(a)*24,vz:35});
  sfx('tear',z.x,z.y);
  spray(z.x,z.y,a,22,3,30,100,5*s);stain(z.x,z.y,'splat',a,Math.random);pool(z.x,z.y+1,9*s);
  z._bt=BLEED_T;
}
window.goreMaim=function(z,i){
  if(guest()||z.dead||!(z.hp>0))return;
  const k=goreKind(i),r=z.hp/z.max;
  const L=!z.nl&&!z.crawler&&!NO_LEG_LOSS[z.kind|0]?LEGS[k]:null,A=!z.mut?(MAIM[k]||MAIM.generic):null;
  const canL=!!L&&r<=L[0],canA=!!A&&r<=A[0];
  if(!canL&&!canA)return;
  const now=performance.now();if(z._mt&&now-z._mt<100)return;z._mt=now;   // os chumbos do mesmo disparo contam uma vez só
  let legs=false;
  if(canL&&Math.random()<L[1]){z.nl=true;legs=true;legsOff(z,i);}
  if(canA&&(!legs||k==='boom')&&Math.random()<A[1]){z.mut=Math.random()<.5?1:2;sever(z,i);}
};
/* Golpe que MATARIA pode, em vez disso, só levar as pernas: o zumbi comum tem pouca vida e quase tudo o mata de uma vez, então sem isto o arrastar quase nunca aparece.
   SPARE = [chance, sobra máxima]: a sobra é quanto do golpe passou da vida (em frações da vida máxima); golpe muito exagerado destroça de vez.
   O sorteio sai do netId do zumbi (igual no anfitrião e no convidado, sem depender de ordem de mensagens); os chumbos do mesmo disparo contam uma vez só. */
const SPARE={cut:[.5,1.6],burst:[.3,1.6],buck:[.4,1.6],rifle:[.3,1.6],boom:[.3,1.6],run:[.4,1.6],bullet:[.15,1.6],crush:[.2,1.6]};   // lança e arco não arrancam (o limite folgado deixa o bônus de Combate de nível alto contar)
const SPARE_HP=.15;
window.goreSpare=function(z,i,dmg,hpAntes){
  if(z.dead)return false;
  const now=performance.now();
  if(z._spT&&now-z._spT<60){z.hp=Math.max(z.hp,z.max*SPARE_HP);return true;}   // outro chumbo do mesmo disparo: continua poupado
  if(z.nl||z.crawler||z.bloater||(z.kind|0)===7||NO_LEG_LOSS[z.kind|0]||!(z.max>0))return false;   // o Inchado estoura em vez de se arrastar
  const S=SPARE[goreKind(i)];if(!S)return false;
  if((dmg-hpAntes)/z.max>S[1])return false;
  let h=woundSeed(z);h=Math.imul(h^(h>>>16),0x45d9f3b);h=Math.imul(h^(h>>>16),0x45d9f3b);h^=h>>>16;   // mistura os bits: ids parecidos (z10, z11...) dao sorteios bem diferentes
  if((h>>>0)/4294967296>=S[0])return false;
  z._spT=now;z.nl=true;z.hp=z.max*SPARE_HP;legsOff(z,i);
  return true;
};
/* velocidade de quem está sem pernas (sp = a velocidade que ele teria de pé) */
window.goreSpeed=function(z,sp){return z.nl?Math.min(sp*DRAG,DRAG_MAX)*(z.mut?DRAG_ONE_ARM:1):sp;};
/* o avanço vem em puxões, no ritmo dos braços (a média continua a mesma) */
window.goreDrag=function(z){return z.nl?.4+.94*Math.abs(Math.sin(z.anim*.6)):1;};
/* convidado: aplica o que o anfitrião decidiu (v = braço + nível*4); se o braço acabou de sair, mostra ele voando */
window.goreNet=function(z,v,prev){
  v=v|0;const arm=v&3;z.mut=arm===1||arm===2?arm:0;z.wl=(v>>2)&3;z.nl=!!(v&16);
  if(prev){
    z._gh=prev._gh;z._bt=prev._bt;z._lx=prev._lx;z._ly=prev._ly;z._fp=prev._fp;
    const gi=prev._gh&&performance.now()-prev._gh.t<2500?prev._gh:null;
    if(z.nl&&!prev.nl)legsOff(z,gi);
    if(z.mut&&!prev.mut)sever(z,gi);
  }
};
window.goreNetPack=z=>(z.mut|0)+woundLv(z)*4+(z.nl?16:0);
/* save: braço (1 ou 2) + 4 quando está sem pernas */
window.goreSavePack=z=>(z.mut|0)+(z.nl?4:0);
window.goreSaveLoad=function(z,v){v=v|0;const arm=v&3;if(arm===1||arm===2)z.mut=arm;if(v&4)z.nl=true;};
/* rastro de quem se arrasta: uma lambida de sangue a cada poucos pixels, virada para onde ele veio (lista própria, não apaga as manchas das mortes) */
function drag(z){
  if(z._lx===undefined){z._lx=z.x;z._ly=z.y;return;}
  const dx=z.x-z._lx,dy=z.y-z._ly,d=Math.hypot(dx,dy);
  if(d<3)return;
  z._lx=z.x;z._ly=z.y;
  if(d>30||pointInLake(z.x,z.y))return;
  const ux=dx/d,uy=dy/d,s=zombieScale(z),px=[];
  for(let n=0;n<6;n++){
    const j=Math.round((Math.random()-.5)*3),X=Math.round(-ux*n-uy*j),Y=Math.round(-uy*n+ux*j*.6)+1;
    px.push([X-1,Y,n<3?3:2,n<2?2:1]);
  }
  if(Math.random()<.35)px.push([Math.round(uy*5*s),Math.round(-ux*4*s)+1,1,1]);
  const o={x:z.x,y:z.y,px:px,l:TRAIL_LIFE*(.85+Math.random()*.3)};place(o);trail.push(o);
  const c=caps().t;if(trail.length>c)trail.splice(0,trail.length-c);
}
/* sangue pingando de quem está muito ferido ou sem braço (com um teto geral, para não apagar as manchas das mortes) */
let dripCredit=0;
function bleed(dt){
  dripCredit=Math.min(2,dripCredit+dt*4);
  for(let i=0;i<zombies.length;i++){
    const z=zombies[i];if(z.dead)continue;
    const fresh=z._bt>0;if(fresh)z._bt-=dt;
    const lv=woundLv(z);
    if(!fresh&&!z.mut&&!z.nl&&lv<2)continue;
    if(!P||Math.abs(z.x-P.x)>420||Math.abs(z.y-P.y)>320)continue;
    if(z.nl)drag(z);
    const s=zombieScale(z),h=(z.crawler||z.nl?3:8)*s;
    if(z._bt>BLEED_T-SPURT_T&&Math.sin(z._bt*17)>0&&Math.random()<dt*30){const an=Math.random()*6.283,v=12+Math.random()*30;drop(z.x,z.y,h,Math.cos(an)*v,Math.sin(an)*v*.8,25+Math.random()*35);}
    const rate=(fresh?2.4:(lv>=3?1.2:.5))*(z.moving?1:.35);
    if(dripCredit>=1&&Math.random()<dt*rate){
      dripCredit--;drop(z.x+(Math.random()-.5)*6*s,z.y+(Math.random()-.5)*2,h*.7,0,0,0);
      const d=drops[drops.length-1];d.mark=true;d.short=true;
    }
  }
}

/* ----- desenho no corpo (mesmas coordenadas do personagem: tronco x -4..3, y -9..-2; cabeça x -3..2, y -15..-10) ----- */
const W_A='#6e0c0c',W_B='#b01e1e',W_D='#360505',W_O='#e4dcc4',W_G='#c2566a';
const BARE_HEAD={short:1,bald:1,long:1,wild:1,spiky:1,band:1,pony:1,buns:1,pig:1,mohawk:1,afro:1};
/* o lado e o desenho do ferimento variam de um zumbi para outro (e são sempre os mesmos no mesmo zumbi, nas duas telas) */
function woundSeed(z){const s=String(z.netId||'');let h=z.si|0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return h>>>0;}
/* tudo que muda o desenho de um zumbi ferido (chave da figura guardada, js/13) */
window.goreFigKey=function(z){
  if(!z)return '';
  const h=woundSeed(z);
  return woundLv(z)+'.'+(h&1)+'.'+((h>>>1)%3)+'.'+(z.mut|0)+'.'+(z.nl?1:0);
};
window.goreWounds=function(R,o,face){
  const z=o.gz;if(!z)return;const lv=woundLv(z);if(!lv)return;
  const h=woundSeed(z),m=!!(h&1),v=(h>>>1)%3,Q=(x,y,w,h,c)=>{if(z.nl&&y>=-1)return;R(m?-x-w:x,y,w,h,c);};
  if(o.crawler){
    Q(-5,-2,2,1,W_A);Q(-4,-1,1,1,W_B);
    if(lv>=2){Q(3,-3,3,2,W_B);Q(4,-2,1,2,W_D);Q(0,1,3,1,W_A);Q(-1,-5,2,1,W_B);}
    if(lv>=3){Q(-6,-3,5,4,W_D);Q(-5,-2,3,1,W_O);Q(-5,0,3,1,W_O);Q(-2,1,3,2,W_G);Q(0,-5,3,2,W_B);Q(1,-5,1,1,W_O);}
    return;
  }
  const back=Math.sin(face)<-.5,bare=!!BARE_HEAD[(zstyle(o.kind|0,o.zv|0).hs)||'short'];
  /* nível 1: respingos e um rasgo */
  Q(-3,-7,2,2,W_A);Q(-2,-6,1,1,W_B);Q(-1,-5,1,1,W_B);Q(2,-4,1,2,W_A);Q(2,-13,1,2,W_A);
  if(lv>=2){   // talho no tronco, sangue escorrendo até as pernas e a cabeça aberta
    if(v===0){Q(-1,-9,2,1,W_B);Q(0,-8,2,1,W_D);Q(1,-7,2,1,W_B);Q(2,-6,1,1,W_D);}             // talho no ombro
    else if(v===1){Q(-3,-4,5,1,W_B);Q(-2,-3,4,1,W_D);Q(0,-5,2,1,W_B);}                        // corte na barriga
    else{Q(-4,-9,3,2,W_B);Q(-3,-8,2,1,W_D);Q(-4,-7,1,2,W_B);}                                 // mordida no ombro
    Q(-3,-5,1,3,W_A);Q(1,-3,2,2,W_A);Q(2,-1,1,2,W_A);Q(-3,0,2,1,W_A);
    Q(1,-15,2,2,W_B);Q(2,-13,1,1,W_D);Q(2,-11,1,1,W_B);
  }
  if(lv>=3){
    if(back){   // costas abertas, a coluna à mostra
      const y=v===1?-7:-9;Q(-2,y,5,v===2?4:5,W_D);for(let i=0;i<(v===2?2:3);i++)Q(0,y+1+i*2,1,1,W_O);Q(-2,y+2,1,2,W_B);Q(2,y+3,1,1,W_B);
    }else if(v===0){Q(-4,-8,5,5,W_D);Q(-4,-7,3,1,W_O);Q(-4,-5,3,1,W_O);Q(0,-8,1,4,W_B);Q(-2,-3,3,1,W_G);Q(-1,-2,1,3,W_G);}   // costelas à mostra
    else if(v===1){Q(-3,-6,6,4,W_D);Q(-3,-6,6,1,W_B);Q(-2,-4,3,2,W_G);Q(1,-3,2,1,W_G);Q(0,-2,1,4,W_G);Q(1,1,1,1,W_G);}      // barriga aberta, tripas caindo
    else{Q(-4,-9,4,4,W_D);Q(-3,-8,2,1,W_O);Q(-2,-6,1,1,W_O);Q(0,-9,1,3,W_B);Q(-4,-5,3,1,W_B);Q(-3,-4,1,3,W_A);}             // ombro arrancado, osso aparecendo
    if(bare){Q(0,-15,3,3,W_B);Q(1,-15,2,2,W_O);Q(0,-15,1,1,W_D);}else Q(0,-15,3,2,W_D);                                      // crânio à mostra (com chapéu: só o rombo)
    Q(-4,1,2,2,W_A);Q(2,0,2,1,W_A);
  }
};
/* o braço arrancado é o "de cima/esquerda" (false) ou o "de baixo/direita" (true) do desenho: depende de para onde o zumbi está virado */
window.goreArmLost=function(z,fx,fy){
  if(!z||!z.mut)return 0;
  const sv=Math.abs(fx)>.6,second=z.mut===1?(sv?fx>0:fy<0):(sv?fx<0:fy>=0);
  return second?2:1;
};
/* toco no lugar do braço: manga rasgada, carne e a ponta do osso */
window.goreStump=function(R,sx,fx,sv,second,sleeve){
  if(sv){
    const d=fx>0?1:-1,y=second?-7:-10,at=(u,w)=>d>0?sx+u:sx-u-w+1;
    R(at(-1,2),y-1,2,3,sleeve);R(at(1,2),y-1,2,2,W_B);R(at(3,1),y,1,1,W_O);R(at(1,1),y+1,1,2,W_A);
  }else{
    const d=sx<0?-1:1,at=(u,w)=>d>0?sx+u:sx-u-w+1;
    R(at(-1,2),-9,2,3,sleeve);R(at(1,2),-9,2,3,W_B);R(at(2,1),-8,1,1,W_O);R(at(1,1),-6,1,2,W_A);R(at(0,1),-6,1,1,W_D);
  }
};

/* ----- sem pernas: só o tronco, caído para a frente, puxado pelos braços ----- */
const LEG_DROP=4;
/* quanto a cabeça e o meio do tronco se deslocam: inclinados para onde ele está indo */
function leanOf(fx,fy){
  if(Math.abs(fx)>.6){const d=fx>0?1:-1;return{hx:d*3,hy:1,mx:d};}
  return{hx:0,hy:fy>0?2:1,mx:0};
}
window.goreLegless=function(F,o,face){
  const R=F.r,z=o.gz,fx=Math.cos(face),fy=Math.sin(face),sv=Math.abs(fx)>.6,L=leanOf(fx,fy);
  const ph=o.moving?o.anim*.6:0,pull=Math.sin(ph),bob=o.moving&&Math.abs(pull)>.7?-1:0,drop=LEG_DROP+bob;
  const lost=goreArmLost(z,fx,fy),zs=zstyle(o.kind|0,o.zv|0),slv=(zs.os==='bare'||zs.os==='tank'||zs.os==='dress'||zs.os==='gown')?o.skin:o.shirt;
  /* o que sobra arrastando atrás */
  const bx=-fx,by=-fy*.7,w=Math.round(Math.sin(ph*2));
  for(let n=1;n<=3;n++){const j=(n===2?1:(n===3?-1:0))+(n>1?w*(n&1?1:-1):0);   // tortuoso, nunca uma linha reta
    R(Math.round(bx*(2+n*2)-by*j)-1,Math.round(by*(1+n*2)+(sv?j:0))+3,n<3?3:1,n<3?2:1,n===2?W_G:W_A);}
  /* braços: um puxa enquanto o outro vai à frente; a mão apoia no chão */
  const arm=second=>{
    const side=second?1:-1,e=o.lunge?1:pull*side;
    const sx=sv?(fx>0?3:-3)+L.mx:side*4,sy=-8+drop+(sv?side:0);
    if(lost===(second?2:1)){F.mover(L.mx,drop);goreStump(R,sv?(fx>0?3:-3):side*4,fx,sv,second,slv);F.mover();return;}
    const hx=Math.round((sv?0:side*6)+fx*(7+e*2)),hy=Math.round((sv?side*2+1:1)+fy*(1+e*2));
    F.braco(sx,sy,hx,hy,slv,o.skin);F.ehBraco=true;R(hx-1,hy-1,3,3,o.skin);R(hx,hy,1,1,Sh(o.skin,-.3));
    R(hx+(fx>.3?1:(fx<-.3?-1:0)),hy+(fy<-.3?-1:1),1,1,'#d8d0b8');   // unhas cravadas no chão
    F.ehBraco=false;
  };
  const arms=()=>{arm(false);arm(true);};
  if(fy<-.5)arms();   // indo para cima: os braços passam por trás do tronco
  /* o tronco é o mesmo desenho do zumbi de pé, em três faixas (baixo, meio e cabeça) sem as pernas */
  const band=(y0,y1,dx,dy)=>{
    F.mover(dx,drop+dy);F.recorte(y0,y1);
    humanBody(R,o,face);goreWounds(R,o,face);F.mover();F.recorte();
  };
  band(-5,-1,0,0);band(-9,-5,L.mx,0);
  /* cintura rasgada, com a ponta da coluna */
  R(-4,drop-1,8,1,W_A);R(-3,drop,6,1,W_B);R(-1,drop-1,2,3,W_O);R(1,drop,2,1,W_G);R(-4,drop,1,1,W_D);R(2,drop+1,1,1,W_A);
  band(-40,-9,L.hx,L.hy);
  if(fy>=-.5)arms();
  if(fy>-.5){   // boca (cuspidor e gritador) na cabeça caída
    const mx=L.hx+Math.round(fx*2)-1,my=drop+L.hy-10;
    if(o.spitter){R(mx,my,3,2,'#40ff40');if(o.wind)R(mx-2,my-2,7,5,'#b0ff80');}
    if(o.screamer){R(mx,my-1,3,3,'#600');R(mx,my,2,1,'#fff');}
  }
};
/* os olhos que brilham no escuro acompanham a cabeça caída */
window.goreEyeShift=function(z,face){
  if(!z.nl)return null;
  const f=face===undefined?z.face||0:face,L=leanOf(Math.cos(f),Math.sin(f));return[L.hx,LEG_DROP+L.hy];
};

/* ================= MOVIMENTO ================= */
window.goreUpdate=function(dt,k){
  if(dt>.05)dt=.05;
  const wear=dt*(k||1);
  bleed(dt);
  for(let i=trail.length-1;i>=0;i--){trail[i].l-=wear;if(trail[i].l<=0)trail.splice(i,1);}
  for(let i=stains.length-1;i>=0;i--){const o=stains[i];o.l-=wear;if(o.pool)o.age+=dt;if(o.l<=0)stains.splice(i,1);}
  for(let i=drops.length-1;i>=0;i--){
    const d=drops[i];d.vz-=GRAV*dt;
    const nx=d.x+d.vx*dt,ny=d.y+d.vy*dt;
    if((d.vx||d.vy)&&blocked(d.x,d.y,nx,ny)){d.vx=0;d.vy=0;}else{d.x=nx;d.y=ny;}
    d.z+=d.vz*dt;
    if(d.z<=0){drops.splice(i,1);if(d.mark){const n=stains.length,last=stains[n-1];stain(d.x,d.y,'dot',0,Math.random);if(d.short&&stains[stains.length-1]!==last)stains[stains.length-1].l=DRIP_LIFE;}}
  }
  for(let i=pieces.length-1;i>=0;i--){
    const p=pieces[i];
    p.l-=wear;if(p.l<=0){pieces.splice(i,1);continue;}
    if(p.stand){if(!goreStandStep(p,dt))pieces.splice(pieces.indexOf(p),1);continue;}   // o Chefe ainda de pé (arquivo 41)
    if(p.jet){
      const j=p.jet;j.t-=dt;
      if(j.t<=0||p.water)p.jet=null;
      else if(Math.sin(j.t*19)>0&&Math.random()<dt*45){const an=j.a+(Math.random()-.5)*.8,v=14+Math.random()*34;drop(p.x+j.ox,p.y+j.oy,3,Math.cos(an)*v,Math.sin(an)*v*.8,30+Math.random()*40);}
    }
    if(p.water||(!p.air&&!p.vx&&!p.vy))continue;
    const nx=p.x+p.vx*dt,ny=p.y+p.vy*dt;
    if((p.vx||p.vy)&&blocked(p.x,p.y,nx,ny)){p.vx*=-.2;p.vy*=-.2;}else{p.x=nx;p.y=ny;}
    if(p.air){
      p.vz-=GRAV*(p.g||1)*dt;
      if(p.g){if(p.vz<-24)p.vz=-24;const d=Math.exp(-2.2*dt);p.vx*=d;p.vy*=d;}   // leve (tufo de pelo): perde o embalo e desce planando
      p.z+=p.vz*dt;
      if(p.spin){p.spinT-=dt;if(p.spinT<=0){p.spinT=.07;p.rot=(p.rot+p.spin)&3;}}
      if(p.z<=0){
        p.z=0;place(p);
        if(pointInLake(p.x,p.y)){   // caiu na água: afunda e some logo
          p.water=true;p.air=false;p.vx=p.vy=0;p.jet=null;p.heavy=null;p.l=Math.min(p.l,3.5);
          for(let n=0;n<3;n++)parts.push({x:p.x+rnd(-3,3),y:p.y,vx:rnd(-20,20),vy:rnd(-35,-10),t:.35,c:'#8cc8f0'});
          continue;
        }
        const big=!!CORPSE[p.type]||p.type==='head'||p.type==='yHead';
        if(p.g){p.air=false;p.vx=p.vy=p.vz=0;p.spin=0;continue;}   // pelo pousa sem sujar o chão
        if(p.heavy){window.goreHeavy&&goreHeavy(p);p.heavy=null;}
        if(p.vz<-75){p.vz=-p.vz*.3;p.vx*=.6;p.vy*=.6;stain(p.x,p.y,big?'blob':'dot',0,Math.random);if(big)sfx('land',p.x,p.y);}
        else{p.air=false;p.vz=0;p.spin=0;
          if(CORPSE[p.type]){sfx('land',p.x,p.y);pool(p.x+(p.jet?p.jet.ox:0),p.y+1+(p.jet?p.jet.oy:0),(p.type==='upper'||p.type==='lower'?9:12)*p.s);}
          else stain(p.x,p.y+(big?1:0),big?'blob':'dot',0,Math.random,0,p.bile?BILE:null);}
      }
    }else{
      const f=Math.exp(-p.fr*dt);p.vx*=f;p.vy*=f;
      const sp=Math.hypot(p.vx,p.vy);
      p.tr+=sp*dt;
      if(p.tr>5&&sp>14){p.tr=0;stain(p.x,p.y,'streak',Math.atan2(-p.vy,-p.vx),Math.random,5);}   // rastro enquanto escorrega
      if(sp<5){p.vx=0;p.vy=0;place(p);
        if(pointInLake(p.x,p.y)){p.water=true;p.jet=null;p.l=Math.min(p.l,3.5);}}   // escorregou para dentro da água
    }
  }
};

/* ================= DESENHO ================= */
const inView=(o,v)=>o.x>v[0]-14&&o.x<v[1]+14&&o.y>v[2]-14&&o.y<v[3]+30;
function drawStain(o){
  ctx.globalAlpha=Math.max(0,Math.min(1,o.l/9))*.95;
  const fresh=o.l>STAIN_LIFE*.55,c=o.col?o.col[fresh?0:1]:(fresh?'#861313':'#52090b'),px=o.pool?poolRows(o):o.px;
  ctx.fillStyle=c;
  const x=Math.round(o.x),y=Math.round(o.y);
  for(let i=0;i<px.length;i++){const q=px[i];ctx.fillRect(x+q[0],y+q[1],q[2],q[3]);}
  if(o.pool&&fresh&&px.length>4){ctx.fillStyle=o.col?o.col[2]:'#b52a2a';ctx.fillRect(x-Math.round(-px[1][0]*.5),y+px[1][1],2,1);}   // brilho de sangue fresco
}
function drawPiece(p){
  if(p.stand){goreDrawStand(p);return;}
  const cv=sprite(p),w=cv.width*p.s,h=cv.height*p.s;
  ctx.globalAlpha=Math.max(0,Math.min(1,p.l/6));
  if(p.water){ctx.globalAlpha*=.5;}
  else if(p.z>3&&cv.width>6){const ga=ctx.globalAlpha;ctx.globalAlpha=ga*.45;shadow(p.x,p.y+1,Math.min(5,w*.26),Math.min(2.5,h*.16));ctx.globalAlpha=ga;}   // sombra só enquanto está no ar
  const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
  ctx.drawImage(cv,Math.round(p.x-w/2),Math.round(p.y-p.z-h/2),w,h);
  ctx.imageSmoothingEnabled=sm;ctx.globalAlpha=1;
}
const flying=p=>p.z>1.5;
/* ao ar livre: o que está no chão. top=false junto das manchas (embaixo dos veículos); top=true sobre piso construído */
window.goreDrawGround=function(vx0,vx1,vy0,vy1,top){
  const v=[vx0,vx1,vy0,vy1];
  for(let i=0;i<trail.length;i++){const o=trail[i];if(!o.b&&o.top===top&&inView(o,v))drawStain(o);}
  for(let i=0;i<stains.length;i++){const o=stains[i];if(!o.b&&o.top===top&&inView(o,v))drawStain(o);}
  ctx.globalAlpha=1;
  for(let i=0;i<pieces.length;i++){const p=pieces[i];if(!p.b&&p.top===top&&!flying(p)&&inView(p,v))drawPiece(p);}
};
/* pedaços no ar entram na ordem de profundidade (k:23) */
window.goreList=function(list,vx0,vx1,vy0,vy1){
  const v=[vx0,vx1,vy0,vy1];
  for(let i=0;i<pieces.length;i++){const p=pieces[i];if(!p.b&&flying(p)&&inView(p,v))list.push({y:p.y,k:23,o:p});}
};
window.goreDrawPiece=drawPiece;
function drawDrop(d){R(d.x,d.y-d.z,d.s,d.s,d.c);}
window.goreDrawAir=function(vx0,vx1,vy0,vy1){
  const v=[vx0,vx1,vy0,vy1];
  for(let i=0;i<drops.length;i++){const d=drops[i];if(!d.b&&inView(d,v))drawDrop(d);}
};
/* dentro do prédio: chão (poças, manchas e pedaços parados), antes dos itens */
window.goreInteriorGround=function(b){
  const vis=o=>o.x>=b.x&&o.x<=b.x+b.w&&o.y>=b.y&&o.y<=b.y+b.h&&seeIn(b,o.x,o.y);
  for(const d of decals)if(vis(d))drawBloodDecal(d);
  ctx.globalAlpha=1;
  for(let i=0;i<trail.length;i++)if(trail[i].b===b&&vis(trail[i]))drawStain(trail[i]);
  for(let i=0;i<stains.length;i++)if(stains[i].b===b&&vis(stains[i]))drawStain(stains[i]);
  ctx.globalAlpha=1;
  for(let i=0;i<pieces.length;i++){const p=pieces[i];if(p.b===b&&!flying(p)&&vis(p))drawPiece(p);}
};
/* dentro do prédio: o que está voando, por cima das criaturas */
window.goreInteriorAir=function(b){
  for(let i=0;i<pieces.length;i++){const p=pieces[i];if(p.b===b&&flying(p)&&seeIn(b,p.x,p.y))drawPiece(p);}
  for(let i=0;i<drops.length;i++){const d=drops[i];if(d.b===b&&seeIn(b,d.x,d.y))drawDrop(d);}
};
window.goreReset=function(){pieces=[];drops=[];stains=[];trail=[];};
window.goreKind=goreKind;
/* o que o arquivo 41 usa (mortes especiais e pegadas) */
window.GORE_KIT={GRIDS:GRIDS,CORPSE:CORPSE,OUTLINE:OUTLINE,BILE:BILE,STAIN_LIFE:STAIN_LIFE,piece:piece,spray:spray,stain:stain,pool:pool,drop:drop,
  place:place,caps:caps,palOf:palOf,deathRng:deathRng,dirOf:dirOf,blocked:blocked,inView:inView,stains:()=>stains};
window.goreState=()=>({pieces:pieces,drops:drops,stains:stains,trail:trail,caps:caps()});
})();
