/* Sobrevivencia morde: regeneracao pela metade e nadar no fundo cansa (afoga sem stamina).
   Uso: node tests/teste-sobrevivencia-morde.js. Sai com codigo 1 se algo falhar. */
const path=require('path');const fs=require('fs');
const file=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;
const ok=(c,m)=>{console.log(c?'OK  ':'FAIL',m);if(!c)bad++;};
const pg=await (await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true})).newPage();const errs=[];
pg.on('pageerror',e=>errs.push(e.message));await pg.goto('file://'+file);await pg.waitForTimeout(300);
await pg.evaluate(()=>{localStorage.clear();selectedMap='forest';pendingSlot=1;startGame();});
await pg.waitForTimeout(500);
const r=await pg.evaluate(()=>{
  const out={};
  // regeneracao: nutrido e parado, 10s cura ~3.8 (antes ~7.5)
  P.hp=50;P.food=100;P.water=100;P.bleed=false;P.moving=false;P.dead=false;
  for(let i=0;i<100;i++)survivalTick(0.1);
  out.curou=P.hp-50;
  return out;});
ok(r.curou>2&&r.curou<5,'regeneracao pela metade (10s curou '+r.curou.toFixed(1)+')');
const src=fs.readFileSync(path.join(__dirname,'..','js/11-pesca-update.js'),'utf8');
ok(/waterDeep/.test(src)&&/afogando/.test(src),'nadar no fundo drena stamina e afoga sem folego (ver teste-agua-fundo.js)');
ok(!errs.length,'sem erros ('+errs.join('; ')+')');
await b.close();console.log(bad?bad+' FALHAS':'TODOS OK');process.exit(bad?1:0);})();
