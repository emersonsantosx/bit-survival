/* Icones do app (android/app/src/main/res, res/icon, tools/gerar-icones.py): Android adaptavel com fundo, frente e monocromatico em todas as densidades,
   fogueira centrada dentro da area segura (circulo de 66 dp), sem canto arredondado nem mascara na arte, iOS sem transparencia, arquivos das lojas,
   e a CI compilando com o Capacitor. Nao precisa de navegador. Uso: node tests/teste-icones.js */
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const raiz = path.join(__dirname, '..');
let bad = 0;
const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) bad++; };

/* leitor minimo de PNG 8 bits (RGB ou RGBA, sem entrelacamento) */
function png(rel) {
  const b = fs.readFileSync(path.join(raiz, rel));
  if (b.readUInt32BE(0) !== 0x89504e47) throw new Error('nao e PNG: ' + rel);
  let o = 8, w = 0, h = 0, ct = 0, bd = 0, il = 0; const idat = [];
  while (o < b.length) {
    const n = b.readUInt32BE(o), t = b.toString('ascii', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + n);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bd = d[8]; ct = d[9]; il = d[12]; }
    if (t === 'IDAT') idat.push(d);
    o += 12 + n;
  }
  if (bd !== 8 || il !== 0 || (ct !== 2 && ct !== 6)) throw new Error('formato nao suportado em ' + rel + ' (profundidade ' + bd + ', tipo ' + ct + ')');
  const bpp = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[y * stride + x - bpp] : 0, up = y ? px[(y - 1) * stride + x] : 0, c = x >= bpp && y ? px[(y - 1) * stride + x - bpp] : 0;
      let v = src[x];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); v += (pa <= pb && pa <= pc) ? a : (pb <= pc ? up : c); }
      px[y * stride + x] = v & 255;
    }
  }
  return { w, h, alpha: ct === 6, bpp, px, at: (x, y) => Array.from(px.subarray((y * w + x) * bpp, (y * w + x) * bpp + bpp)) };
}
const dens = { ldpi: .75, mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const BG = [0x17, 0x1a, 0x20];   // o mesmo tom do fundo do menu principal (#menu em css/estilo.css)

/* o fundo do icone e o do menu principal do jogo */
ok(/#menu\{background:#171A20/i.test(fs.readFileSync(path.join(raiz, 'css/estilo.css'), 'utf8')), 'o fundo do menu principal continua #171A20 (o icone usa o mesmo tom)');

/* --- Android: o que vai no APK mora em android/app/src/main/res/mipmap-*, copiado de res/icon pelo script --- */
require('child_process').execFileSync(process.execPath, [path.join(raiz, 'tools', 'copiar-icones-android.js')]);
let fgArea = {};
for (const d in dens) {
  const k = dens[d], lado = Math.round(108 * k), leg = Math.round(48 * k);
  const rel = nome => 'android/app/src/main/res/mipmap-' + d + '/' + nome;
  const names = { background: rel('ic_launcher_background.png'), foreground: rel('ic_launcher_foreground.png'), monochrome: rel('ic_launcher_monochrome.png'), src: rel('ic_launcher.png') };
  for (const n in names) ok(fs.existsSync(path.join(raiz, names[n])), d + ': existe ' + names[n]);
  const bg = png(names.background), fg = png(names.foreground), mo = png(names.monochrome), lg = png(names.src);
  ok(bg.w === lado && bg.h === lado && fg.w === lado && fg.h === lado && mo.w === lado && mo.h === lado, d + ': camadas de ' + lado + 'x' + lado + ' (108 dp)');
  ok(lg.w === leg && lg.h === leg && !lg.alpha, d + ': quadrado de reserva de ' + leg + 'x' + leg + ' sem transparencia');
  let uni = true; for (let i = 0; i < bg.px.length; i += bg.bpp) if (bg.px[i] !== BG[0] || bg.px[i + 1] !== BG[1] || bg.px[i + 2] !== BG[2]) { uni = false; break; }
  ok(uni, d + ': fundo de cor lisa #171A20 (a do menu principal), sem cantos nem mascara');
  for (const [nome, im] of [['frente', fg], ['monocromatico', mo]]) {
    ok(im.alpha, d + ': ' + nome + ' tem transparencia');
    let n = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, rmax = 0; const c = (lado - 1) / 2;
    for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) if (im.px[(y * lado + x) * 4 + 3] > 8) {
      n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); rmax = Math.max(rmax, Math.hypot(x - c, y - c));
    }
    ok(n > lado * lado * .04, d + ': ' + nome + ' tem a fogueira (' + n + ' px)');
    ok(rmax <= 33 * k + .5, d + ': ' + nome + ' dentro da area segura (raio ' + (rmax / k).toFixed(1) + ' dp, limite 33)');
    ok(Math.abs((x0 + x1) / 2 - c) <= 2 * k + 1 && Math.abs((y0 + y1) / 2 - c) <= 2 * k + 1, d + ': ' + nome + ' centralizada');
    ok(im.px[3] === 0 && im.px[(lado - 1) * 4 + 3] === 0 && im.px[((lado - 1) * lado) * 4 + 3] === 0, d + ': ' + nome + ' com os cantos transparentes (sem moldura)');
    if (nome === 'frente') fgArea[d] = n;
  }
  if (d === 'xxxhdpi') {
    const ratio = (() => { let n = 0; for (let i = 3; i < mo.px.length; i += 4) if (mo.px[i] > 8) n++; return n / fgArea[d]; })();
    ok(ratio > .5 && ratio < 1.05, 'monocromatico tem forma parecida com a da fogueira (' + ratio.toFixed(2) + ' da area da frente)');
  }
  /* a arte do APK e a mesma guardada em res/icon (tools/gerar-icones.py) */
  for (const [camada, nome] of [['background', 'ic_launcher_background.png'], ['foreground', 'ic_launcher_foreground.png'], ['monochrome', 'ic_launcher_monochrome.png'], ['legacy', 'ic_launcher.png']]) {
    ok(fs.readFileSync(path.join(raiz, rel(nome))).equals(fs.readFileSync(path.join(raiz, 'res/icon/android/' + d + '-' + camada + '.png'))), d + ': ' + nome + ' igual ao de res/icon');
  }
}
for (const nome of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
  const xml = fs.readFileSync(path.join(raiz, 'android/app/src/main/res/mipmap-anydpi-v26', nome), 'utf8');
  ok(xml.includes('<adaptive-icon') && xml.includes('@mipmap/ic_launcher_background') && xml.includes('@mipmap/ic_launcher_foreground') && xml.includes('@mipmap/ic_launcher_monochrome'), nome + ': adaptavel com fundo, frente e monocromatico');
}

/* --- quadrados cheios: iOS, lojas e icone padrao --- */
const quad = (rel, lado) => {
  ok(fs.existsSync(path.join(raiz, rel)), 'existe ' + rel);
  const im = png(rel);
  ok(im.w === lado && im.h === lado, rel + ' tem ' + lado + 'x' + lado);
  ok(!im.alpha, rel + ' sem canal de transparencia (exigencia do iOS e das lojas)');
  const cantos = [im.at(0, 0), im.at(lado - 1, 0), im.at(0, lado - 1), im.at(lado - 1, lado - 1)];
  ok(cantos.every(c => c[0] === BG[0] && c[1] === BG[1] && c[2] === BG[2]), rel + ' cheio ate os cantos (sem canto arredondado nem mascara)');
  return im;
};
const tamanhos = [20, 29, 40, 58, 60, 76, 80, 87, 120, 152, 167, 180, 1024];
ok(tamanhos.length >= 13 && tamanhos.includes(1024), 'iOS: ' + tamanhos.length + ' tamanhos guardados, incluindo o de 1024 (App Store)');
for (const t of tamanhos) quad('res/icon/ios/icon-' + t + '.png', t);
const play = quad('res/icon/loja/play-store-512.png', 512), app = quad('res/icon/loja/app-store-1024.png', 1024), padrao = quad('icon.png', 1024);
ok(fs.statSync(path.join(raiz, 'res/icon/loja/play-store-512.png')).size < 1024 * 1024, 'icone da Play Store com menos de 1 MB');
/* a fogueira esta no meio, com margem: o miolo tem cor diferente do fundo e a borda de 12% nao */
{
  const m = Math.round(1024 * .12); let borda = true;
  for (let i = 0; i < 1024 && borda; i += 7) for (const [x, y] of [[i, m - 1], [i, 1024 - m], [m - 1, i], [1024 - m, i]]) { const c = padrao.at(x, y); if (c[0] !== BG[0] || c[1] !== BG[1] || c[2] !== BG[2]) { borda = false; break; } }
  ok(borda, 'a fogueira respeita uma margem de 12% (nada encostando na borda)');
  let miolo = 0; for (let y = 400; y < 620; y += 5) for (let x = 400; x < 620; x += 5) { const c = padrao.at(x, y); if (c[0] > 60) miolo++; }
  ok(miolo > 100, 'a fogueira esta no centro do icone');
}

/* --- CI e dependencias --- */
const yml = fs.readFileSync(path.join(raiz, '.github/workflows/build.yml'), 'utf8');
ok(/npx cap sync android/.test(yml) && /gradlew assembleDebug/.test(yml) && /copiar-icones-android\.js/.test(yml), 'a CI copia os icones, sincroniza o Capacitor e compila com o Gradle');
const pkg = require('../package.json');
ok(pkg.dependencies['@capacitor/android'] === '9.2.0' && pkg.dependencies['@capacitor/core'] === '9.2.0' && pkg.devDependencies['@capacitor/cli'] === '9.2.0', 'Capacitor 9.2.0 fixo no package.json');
ok(fs.existsSync(path.join(raiz, 'res/icon/origem/fogueira.png')) && fs.existsSync(path.join(raiz, 'tools/gerar-icones.py')), 'arte de origem e gerador (tools/gerar-icones.py) guardados');
process.exit(bad ? 1 : 0);
