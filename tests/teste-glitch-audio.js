/* Glitch de audio (2026-12-15): buffer playback, tetos de fontes simultaneas mais baixos,
   tiro e vozes de morte dentro do orcamento, reverb da musica leve e musica sem embolar
   notas ao voltar de segundo plano. Mede o pico de fontes numa rajada de SMG com mortes.
   Uso: node tests/teste-glitch-audio.js [caminho/index.html]. Sai com codigo 1 se algo falhar. */
const path = require('path');
const fs = require('fs');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); await pg.goto('file://' + file); await pg.waitForTimeout(300);
  await pg.evaluate(() => { localStorage.clear(); selectedMap = 'forest'; pendingSlot = 1; startGame(); });
  await pg.waitForTimeout(500);
  const rajada = await pg.evaluate(async () => {
    aud(); let peak = 0; const iv = setInterval(() => { peak = Math.max(peak, ACT); }, 8);
    for (let i = 0; i < 27; i++) {
      gunshot('smg'); hitConfirm(); hitFlesh();
      for (let j = 0; j < 3; j++) zombieVoice({ kind: j % 10, x: P.x + 40, y: P.y, dead: false }, 'hurt');
      if (i % 3 === 0 && window.goreSfx) goreSfx('die', P.x + 40, P.y);
      await new Promise(r => setTimeout(r, 110));
    }
    clearInterval(iv); return { peak };
  });
  console.log('pico de fontes na rajada:', rajada.peak);
  ok(rajada.peak > 5, 'a rajada tocou de verdade (pico ' + rajada.peak + ')');
  ok(rajada.peak <= 52, 'pico dentro do orcamento novo (pico ' + rajada.peak + ' <= 52; antes media 41 sem ambiente e os tetos iam a 110)');
  const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  const j02 = src('js/02-audio.js');
  ok(/latencyHint:'playback'/.test(j02), 'AudioContext com buffer playback');
  ok(/sndBusy\(36\)/.test(j02) && /sndBusy\(44\)/.test(j02), 'tetos de voz/acerto mais baixos');
  ok(/sndBusy\(52\)/.test(j02), 'tiro dentro do orcamento');
  ok(/createBuffer\(1,len/.test(j02), 'reverb da musica mono e curto');
  ok(/musicNext<AC\.currentTime/.test(j02), 'musica descarta notas atrasadas ao voltar');
  ok(/sndBusy\(cat==='die'.*\?64:44\)/.test(src('js/41-gore-final.js')), 'gore dentro do orcamento novo');
  ok(errs.length === 0, 'sem erros de pagina (' + errs.join('; ') + ')');
  await b.close();
  console.log(bad ? bad + ' FALHAS' : 'TODOS OK');
  process.exit(bad ? 1 : 0);
})();
