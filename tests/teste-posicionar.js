/* Escolher o lugar da construcao: CRIAR poe o kit na mao, a previa segue a frente ou o ponto tocado, COLOCAR monta e gasta, CANCELAR e qualquer
   outra acao desistem sem gastar; lugares ruins sao recusados; toque no chao, mouse no computador e aliados veem o kit.
   Uso: node tests/teste-posicionar.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;const ok=(c,m)=>{console.log(c?'OK  ':'FAIL',m);if(!c)bad++;};
const ctx=await b.newContext({viewport:{width:844,height:390},hasTouch:true});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+file);await pg.waitForTimeout(300);
const nw=m=>pg.evaluate(m=>{localStorage.clear();selectedMap=m;pendingSlot=1;showScreen(null);newGame();window.requestAnimationFrame=()=>0;aud();
  window.msgs=[];const t0=window.toast;window.toast=s=>{msgs.push(s);t0(s);};
  window.clean=()=>{zombies=[];animals=[];trees.length=0;rocks.length=0;items.length=0;chestList.length=0;blds.length=0;lakes.length=0;walls.length=0;vehicles.length=0;campfires.length=0;tents.length=0;
    if(window.logList)logList().length=0;if(window.stashList)stashList().length=0;wellList().length=0;plotsLoad([]);ghLoad([]);rebuildSolidGrid();};
  clean();state='play';P.inside=null;P.x=1600;P.y=1600;P.face=0;
  window.R_=o=>RECIPES.find(r=>r.out===o);
  window.fill=()=>{P.pack=true;P.inv=[];for(const [t,n] of [['wood',40],['stone',20],['cloth',12]])for(let i=0;i<n;i++)addItem(t);};
  window.mats=()=>countInv('wood')+'/'+countInv('stone')+'/'+countInv('cloth');
  window.count=()=>({campfire:campfires.length,well:wellList().length,tent:tents.length,greenhouse:ghList().length});
  fill();return true;},m);

await nw('forest');
/* 1) CRIAR nao monta: kit na mao, nada gasto, botoes trocados */
const a=await pg.evaluate(()=>{openCraft();const m0=mats();craft(R_('campfire'));updateHud(true);
  return {st:state,on:placeActive(),kit:placeKit(),n:campfires.length,same:mats()===m0,atk:$('atk').dataset.ic,cls:$('atk').classList.contains('place'),
    al:$('atk').getAttribute('aria-label'),pk:$('pick').getAttribute('aria-label'),it:placeIntent(),scr:$('craftscr').classList.contains('hide'),pkt:packMyPlayer().kt};});
ok(a.st==='play'&&a.on&&a.kit==='fire'&&a.n===0&&a.same&&a.scr,'CRIAR fecha a tela e poe o kit na mao sem montar nem gastar');
ok(a.atk==='check'&&a.cls&&a.al==='Colocar construção'&&a.pk==='Cancelar construção','botoes viram COLOCAR e CANCELAR');
ok(a.it&&!a.it.bad&&a.it.x>1600&&Math.abs(a.it.y-1600)<8,'previa valida na frente do jogador');
ok(a.pkt==='fire','pacote do multiplayer leva o kit na mao');
const a2=await pg.evaluate(()=>{P.face=Math.PI/2;const d=placeIntent();P.x+=30;const w=placeIntent();placeDraw();return {down:d.y>P.y&&Math.abs(d.x-1600)<8,walk:w.x-d.x===30,on:placeActive()};});
ok(a2.down&&a2.walk&&a2.on,'a previa acompanha virar e andar');
/* 2) COLOCAR */
const c=await pg.evaluate(()=>{const it=placeIntent(),w=countInv('wood'),s=countInv('stone');P.cd=0;attack();updateHud(true);
  const f=campfires[0];return {n:campfires.length,at:f&&f.x===it.x&&f.y===it.y,w:w-countInv('wood'),s:s-countInv('stone'),need:R_('campfire').need,on:placeActive(),atk:$('atk').dataset.ic,cls:$('atk').classList.contains('place'),held:atkHeld};});
ok(c.n===1&&c.at&&c.w===(c.need.wood||0)&&c.s===(c.need.stone||0),'COLOCAR monta no ponto da previa e so entao gasta o material');
ok(!c.on&&c.atk==='c_atk'&&!c.cls&&!c.held,'depois de colocar os botoes voltam ao normal');
/* 3) todas as construcoes: ponto escolhido no chao */
for(const [map,out] of [['forest','campfire'],['forest','well'],['forest','tent'],['snow','greenhouse']]){
  await nw(map);
  const r=await pg.evaluate(out=>{craft(R_(out));const k=placeKinds[out];placePin(P.x-60,P.y+30);const it=placeIntent(),cx=(it.rect.x0+it.rect.x1)/2,cy=(it.rect.y0+it.rect.y1)/2;
    placeDraw();const okc=placeConfirm();const l=out==='campfire'?campfires:out==='tent'?tents:out==='well'?wellList():ghList(),o=l[0];
    return {bad:it.bad,d:Math.hypot(cx-(P.x-60),cy-(P.y+30)),okc,n:l.length,at:o&&Math.abs(o.x-it.x)<1&&Math.abs(o.y-it.y)<1,grid:out!=='greenhouse'||(o.x%16===0&&o.y%16===0)};},out);
  ok(!r.bad&&r.d<12&&r.okc&&r.n===1&&r.at&&r.grid,map+': '+out+' montada no ponto escolhido '+JSON.stringify(r));
}
/* 4) cancelar e outras acoes, sempre sem gastar */
await nw('forest');
const acts={botaoPegar:'pickup()',trocarArma:'cycleWeapon()',roda:'openWeaponWheel();closeWeaponWheel()',ferramentas:'cycleTool()',lanterna:'P.torch=true;toggleFlash()',
  crafting:'openCraft();closeCraft()',inventario:'openInv();closeCraft()',pausa:'pause();state="play"',mapa:'bigMapOpen();bigMapClose();state="play"',chat:'MP.active=true;openChat();closeChat();MP.active=false',
  zumbi:'zombieHurt(1,0)',bicho:'animalHurt(1,0)',veiculo:'P.inVehicle=true;placeTick();P.inVehicle=false',dormir:'P.sleeping=true;placeTick();P.sleeping=false',
  arma:'P.tool="hoe";placeTick();P.tool=null',item:'P.hold="water";placeTick();P.hold=null',outraTela:'state="mapview";placeTick();state="play"'};
for(const [n,code] of Object.entries(acts)){
  const r=await pg.evaluate(code=>{state='play';fill();P.hp=100;P.bleed=false;campfires.length=0;rebuildSolidGrid();craft(R_('campfire'));const on=placeActive(),m=mats(),w=P.weapon;(0,eval)(code);
    return {on,off:!placeActive(),same:mats()===m,n:campfires.length,w:P.weapon===w};},code);
  ok(r.on&&r.off&&r.same&&r.n===0,'cancela ao fazer outra coisa: '+n+' '+JSON.stringify(r));
}
const walk=await pg.evaluate(()=>{state='play';fill();craft(R_('campfire'));for(let i=0;i<30;i++){joy.active=true;joy.x=1;joy.y=0;update(1/60);}joy.active=false;joy.x=0;const r={on:placeActive(),moved:P.x>1605};placeCancel(true);return r;});
ok(walk.on&&walk.moved,'andar nao cancela');
/* 5) lugares recusados continuam com o kit na mao */
const v=await pg.evaluate(()=>{clean();fill();P.x=1600;P.y=1600;P.face=0;const o={};const m=mats();
  const why=(out,x,y)=>{placeCancel(true);craft(R_(out));placePin(x,y);const it=placeIntent();const r=placeConfirm();return {bad:it.bad,r,on:placeActive()};};
  trees.push({x:1650,y:1600,r:12,hp:50,s:1,kind:0});rebuildSolidGrid();o.tree=why('well',1650,1598);trees.length=0;rebuildSolidGrid();
  lakes.push({cx:1650,cy:1600,rx:40,ry:40,r:40});o.lake=pointInLake(1650,1600)?why('tent',1650,1600):{bad:'(sem lago)',r:false,on:true};lakes.length=0;
  campfires.push({x:1650,y:1600,t:0,flicker:0});rebuildSolidGrid();o.fire=why('campfire',1652,1600);campfires.length=0;rebuildSolidGrid();
  o.self=why('tent',1600,1600);
  zombies.push({x:1650,y:1600,r:5});o.zed=why('campfire',1650,1600);zombies.length=0;
  P.x=1600;o.far=(()=>{placeCancel(true);craft(R_('campfire'));placePin(2400,1600);const it=placeIntent();return Math.hypot(it.x-1600,it.y-1600);})();
  P.x=1900;const back=placeIntent();o.back=Math.hypot(back.x-P.x,back.y-P.y);placeCancel(true);
  o.same=mats()===m;o.n=count();
  P.tw={};craft(R_('tent'));o.tw=!placeActive();P.tw=null;
  P.inVehicle=true;craft(R_('well'));o.veh=!placeActive();P.inVehicle=false;
  craft(R_('greenhouse'));o.gh=!placeActive();
  P.inv=[];craft(R_('campfire'));o.nomat=!placeActive();
  fill();craft(R_('campfire'));P.inv=[];o.lost=!placeConfirm()&&!placeActive()&&!campfires.length;
  return o;});
for(const k of ['tree','lake','fire','self','zed'])ok(v[k].bad&&!v[k].r&&v[k].on,'recusa ('+k+'): '+v[k].bad);
ok(v.far<=72,'ponto longe demais fica preso ao alcance ('+Math.round(v.far)+')');ok(v.back<30,'afastou-se: a previa volta para a frente');
ok(v.same&&Object.values(v.n).every(n=>n===0),'recusas nao gastam nem montam');
ok(v.tw&&v.veh&&v.gh&&v.nomat&&v.lost,'torre, veiculo, estufa fora da neve e falta de material nao montam '+JSON.stringify([v.tw,v.veh,v.gh,v.nomat,v.lost]));
/* 6) toque no chao: toque rapido no lado do analogico e arrasto no lado direito escolhem o ponto */
const t=await pg.evaluate(()=>{clean();fill();state='play';P.x=1600;P.y=1600;P.face=0;joy.active=false;joy.id=null;joy.x=joy.y=0;craft(R_('campfire'));render();
  const rc=cv.getBoundingClientRect();
  const cli=(wx,wy)=>({clientX:rc.left+(wx-camX)*Z/cv.width*rc.width,clientY:rc.top+(wy-camY)*Z/cv.height*rc.height});
  const ev=(type,wx,wy,id)=>cv.dispatchEvent(new PointerEvent(type,Object.assign({pointerId:id,pointerType:'touch',bubbles:true},cli(wx,wy))));
  const o={};ev('pointerdown',1660,1625,7);ev('pointerup',1660,1625,7);let it=placeIntent();o.right=[Math.round(it.x),Math.round(it.y)];
  ev('pointerdown',1655,1580,8);ev('pointermove',1650,1560,8);ev('pointerup',1650,1560,8);it=placeIntent();o.drag=[Math.round(it.x),Math.round(it.y)];
  ev('pointerdown',1565,1625,9);ev('pointerup',1565,1625,9);it=placeIntent();o.left=[Math.round(it.x),Math.round(it.y)];o.on=placeActive();placeCancel(true);return o;});
const near=(p,x,y)=>Math.hypot(p[0]-x,p[1]-y)<5;
ok(near(t.right,1660,1625)&&near(t.drag,1650,1560)&&near(t.left,1565,1625)&&t.on,'toque no chao leva a previa ao ponto '+JSON.stringify(t));
/* 7) computador: segue o mouse, clique esquerdo coloca, direito cancela */
await nw('forest');
await pg.evaluate(()=>{setInputMode(true);clean();fill();state='play';P.x=1600;P.y=1600;craft(R_('campfire'));render();});
const pos=await pg.evaluate(()=>{const rc=cv.getBoundingClientRect();return {x:rc.left+(1640-camX)*Z/cv.width*rc.width,y:rc.top+(1630-camY)*Z/cv.height*rc.height};});
await pg.mouse.move(pos.x,pos.y);
const m1=await pg.evaluate(()=>{const it=placeIntent();return [Math.round(it.x),Math.round(it.y)];});
await pg.mouse.down();await pg.mouse.up();
const m2=await pg.evaluate(()=>({n:campfires.length,on:placeActive()}));
await pg.evaluate(()=>{craft(R_('campfire'));});await pg.mouse.down({button:'right'});await pg.mouse.up({button:'right'});
const m3=await pg.evaluate(()=>({n:campfires.length,on:placeActive()}));
ok(near(m1,1640,1630)&&m2.n===1&&!m2.on&&m3.n===1&&!m3.on,'computador: mouse leva a previa, esquerdo coloca, direito cancela '+JSON.stringify([m1,m2,m3]));
/* 8) partida nova descarta o kit; versao */
const z=await pg.evaluate(()=>{craft(R_('campfire'));const on=placeActive();continueGame(1);return {on,after:placeActive(),kit:placeKit()};});
ok(!z.after&&z.kit==='','carregar ou iniciar outra partida descarta o kit');
const fs=require('fs'),root=path.dirname(file);
ok(/ version="1\.1\.0"/.test(fs.readFileSync(path.join(root,'config.xml'),'utf8'))&&JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version==='1.1.0','versao 1.1.0');
ok(errs.length===0,'sem erros de JS ('+errs.join(' | ')+')');
await b.close();console.log(bad?'\n'+bad+' falha(s)':'\nTodos os testes passaram');process.exit(bad?1:0);})();
