/* Abrigo desacelera o frio, nao anula: dentro de casa sem fogueira a noite da neve
   ainda deixa com frio; fogueira dentro resolve.
   Uso: node tests/teste-abrigo-frio.js. Sai com codigo 1 se algo falhar. */
const path=require('path');
const file=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;
const ok=(c,m)=>{console.log(c?'OK  ':'FAIL',m);if(!c)bad++;};
const pg=await (await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true})).newPage();const errs=[];
pg.on('pageerror',e=>errs.push(e.message));await pg.goto('file://'+file);await pg.waitForTimeout(300);
await pg.evaluate(()=>{localStorage.clear();selectedMap='snow';pendingSlot=1;startGame();});
await pg.waitForTimeout(500);
const r=await pg.evaluate(()=>{
  const out={};
  T=((2-START_HOUR+24)%24)/24*DAY_SECONDS;weather='none';P.wet=0;P.food=100;P.water=100;P.bleed=false;P.sick=0;P.sprint=false;P.inVehicle=null;
  campfires.length=0;
  const casa=blds.find(b=>P.x>b.x&&P.x<b.x+b.w&&P.y>b.y&&P.y<b.y+b.h)||blds[0];
  if(casa){P.x=casa.x+casa.w/2;P.y=casa.y+casa.h/2;}
  out.dentroSemFogo=envTemp();
  campfires.push({x:P.x+10,y:P.y});
  out.dentroComFogo=envTemp();
  campfires.length=0;P.x=100;P.y=100;
  out.fora=envTemp();
  return out;});
ok(r.dentroSemFogo<-20,'dentro sem fogueira ainda faz frio de verdade ('+r.dentroSemFogo.toFixed(0)+')');
ok(r.dentroComFogo>-5,'fogueira dentro resolve ('+r.dentroComFogo.toFixed(0)+')');
ok(r.fora<r.dentroSemFogo,'fora e pior que dentro ('+r.fora.toFixed(0)+' < '+r.dentroSemFogo.toFixed(0)+')');
ok(!errs.length,'sem erros ('+errs.join('; ')+')');
await b.close();console.log(bad?bad+' FALHAS':'TODOS OK');process.exit(bad?1:0);})();
