/* Posto de vigia, o que se faz la em cima (js/36): cama dorme (zumbi la embaixo nao impede, cura como cama coberta, acorda em ponto livre), fogao assa,
   estante e mesa do radio sao revistadas (voltam a cada 3 dias, vao no save, inventario cheio nao gasta), e a camera se afasta na passarela
   e volta ao normal dentro da cabine, na escada, no chao e dormindo. Uso: node tests/teste-posto-vigia-interior.js [caminho/index.html] */
const {chromium}=require('playwright');
const path=require('path');
const file=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
(async()=>{
  const br=await chromium.launch();const pg=await br.newPage({viewport:{width:900,height:520}});
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('file://'+file);
  const r=await pg.evaluate(()=>{
    window.requestAnimationFrame=()=>0;const out={},ok=(k,v)=>out[k]=!!v;
    localStorage.clear();selectedMap='forest';startGame();curSlot=1;zombies=[];animals=[];
    const t=towerInfo();ok('posto na floresta',t);if(!t)return out;
    const toasts=[];const tt=window.toast;window.toast=m=>{toasts.push(m);};
    const furn=k=>t.furn.find(f=>f.k===k);
    const at=(f,dx,dy)=>{P.tw=2;P.x=f.x+f.w/2+(dx||0);P.y=f.y+f.h+(dy===undefined?6:dy);P.hold=null;P.sleeping=null;P.dead=false;};
    const key=()=>{const q=towerTarget();return q?q.f.k:null;};

    /* --- cama --- */
    const cot=furn('cot');at(cot,10,-12);
    ok('cama e alvo na cabine',key()==='cot');
    ok('na escada nao ha alvo',(P.tw=1,towerTarget()===null));P.tw=2;
    T=100;dark=.2;pickup();ok('de dia nao dorme',!P.sleeping);
    T=350;dark=1;zombies.push({x:t.cx,y:t.foot+20,dead:false,hp:5,kind:0});
    P.hp=50;pickup();
    ok('a noite dorme mesmo com zumbi la embaixo',P.sleeping&&P.sleeping.ref===cot);
    ok('deitado na cama',Math.abs(P.x-(cot.x+cot.w/2))<1&&Math.abs(P.y-(cot.y+cot.h/2))<1);
    ok('dormindo nao ha alvo',towerTarget()===null);
    dark=1;P.sleeping.t=2;sleepUpdate(.1);
    ok('acordou de manha',!P.sleeping);
    ok('curou como cama coberta (base 35, proporcional as 7h dormidas)',P.hp>=75);   // 23h->6h = 7h: 35*7/8=30,6; se fosse cama descoberta seria 22*7/8=19,25
    ok('acordou em ponto livre da cabine',towerFree(P.x,P.y)&&P.tw===2);
    zombies=[];

    /* --- fogao --- */
    const st=furn('stove');at(st,0,4);
    ok('fogao sem comida na mao nao e alvo',key()===null||key()!=='stove');
    P.inv=[{t:'meat',n:2}];P.hold='meat';buildInv&&buildInv();
    ok('fogao com carne crua e alvo',key()==='stove');
    pickup();
    ok('assou a carne',countInv('cookedmeat')===1&&countInv('meat')===1);
    P.hold='water';ok('com agua na mao o fogao nao e alvo',key()!=='stove');

    /* --- saque --- */
    for(const k of ['shelf','desk']){
      const f=furn(k);at(f,0,4);P.inv=[];P.hold=null;
      ok(k+' e alvo',key()===k);
      pickup();
      const n=P.inv.reduce((a,s)=>a+s.n,0);
      ok(k+' deu itens',n>=1&&n<=4);
      ok(k+' nao e alvo logo depois',key()!==k);
      ok(k+' avisou o que achou',toasts.some(m=>/revistou/.test(m)));
    }
    const pack=towerLootPack();ok('estado do saque vai no save',pack&&pack.shelf>=0&&pack.desk>=0);
    const T0=T;T=T0+3*DAY_SECONDS-5;at(furn('shelf'),0,4);ok('antes de 3 dias nao volta',key()!=='shelf');
    T=T0+3*DAY_SECONDS+1;ok('depois de 3 dias volta',key()==='shelf');
    T=T0+5;towerLootLoad(pack);at(furn('shelf'),0,4);ok('carregar o save mantem o estado (ainda esperando)',key()!=='shelf'&&towerLootPack().shelf===pack.shelf);
    towerLootLoad(undefined);ok('save antigo: tudo disponivel',towerLootPack()===0&&key()==='shelf');
    // inventario cheio nao gasta o saque
    P.inv=[];const cap=invCap();for(let i=0;i<cap;i++)P.inv.push({t:['stone','wood','cloth','ammo','bandage','food','water','fish','meat','corn','potato','apple','log','seed_corn','arrows','spear','bow','bat','axe','pickaxe','katana','hoe','fence','wall','door','floor','roof','mattress','stash','gate'][i%30]+'',n:1});
    P.inv=P.inv.filter((s,i,a)=>ITEMS[s.t]&&a.findIndex(q=>q.t===s.t)===i);
    while(P.inv.length<cap)P.inv.push({t:'x'+P.inv.length,n:1});
    at(furn('desk'),0,4);const antes=P.inv.length;toasts.length=0;pickup();
    ok('inventario cheio avisa',toasts.some(m=>/cheio/.test(m)));
    ok('inventario cheio nao gasta o saque',key()==='desk'&&P.inv.length===antes);
    P.inv=[];

    /* --- camera --- */
    const rodar=n=>{for(let i=0;i<n;i++)camSpeedZoom(1/30);};
    P.tw=2;P.x=t.cx;P.y=t.db-12;ok('passarela fora da cabine: afasta',towerFar());rodar(150);
    ok('camera aberta ate o limite da torre',Math.abs(camZoom-CAM_TORRE)<.01);
    ok('mais que o carro',CAM_TORRE>CAM_FAR);
    P.x=t.ix+36;P.y=t.iy+40;ok('dentro da cabine nao afasta',!towerFar());rodar(200);
    ok('dentro da cabine a visao volta ao normal',camZoom<.005&&Math.abs(Z-Z0)<.01);
    P.x=t.cx;P.y=t.db-12;rodar(150);P.sleeping={s:'t',hx:0,hy:0,ref:cot,x:P.x,y:P.y,t:0};ok('dormindo nao afasta',!towerFar());P.sleeping=null;
    P.tw=1;ok('na escada nao afasta',!towerFar());
    P.tw=0;P.x=t.cx;P.y=t.foot+40;ok('no chao nao afasta',!towerFar());rodar(250);ok('no chao a visao e normal',camZoom<.005);
    P.tw=2;P.x=t.cx;P.y=t.db-12;P.dead=true;ok('morto nao afasta',!towerFar());P.dead=false;
    window.toast=tt;
    return out;
  });
  let bad=0;
  for(const k in r){console.log(r[k]?'OK  ':'FAIL',k);if(!r[k])bad++;}
  if(errs.length){console.log('FAIL erros de JS:',errs.join(' | '));bad++;}else console.log('OK   sem erros de JS');
  const src=require('fs').readFileSync(path.join(__dirname,'..','js','10-jogo-saves.js'),'utf8');
  const q=(c,m)=>{console.log(c?'OK  ':'FAIL',m);if(!c)bad++;};
  q(/twl:window\.towerLootPack/.test(src)&&/towerLootLoad\(d\.twl\)/.test(src),'o save grava e le o estado do saque (twl)');
  await br.close();process.exit(bad?1:0);
})();
