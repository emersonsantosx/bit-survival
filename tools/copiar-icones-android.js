/* Copia os icones do jogo de res/icon/android para o projeto Android (android/app/src/main/res/mipmap-*).
   A arte mora num lugar so (res/icon, gerada por tools/gerar-icones.py); as copias do Android nao vao para o
   repositorio, sao geradas por este script antes de compilar (a CI roda ele; localmente, rode antes do Gradle).
   Uso: node tools/copiar-icones-android.js */
const fs = require('fs');
const path = require('path');
const raiz = path.resolve(__dirname, '..');
for (const dens of ['ldpi', 'mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
  const destino = path.join(raiz, 'android', 'app', 'src', 'main', 'res', 'mipmap-' + dens);
  fs.mkdirSync(destino, { recursive: true });
  for (const [camada, nome] of [['legacy', 'ic_launcher.png'], ['legacy', 'ic_launcher_round.png'], ['background', 'ic_launcher_background.png'], ['foreground', 'ic_launcher_foreground.png'], ['monochrome', 'ic_launcher_monochrome.png']]) {
    fs.copyFileSync(path.join(raiz, 'res', 'icon', 'android', dens + '-' + camada + '.png'), path.join(destino, nome));
  }
}
console.log('Icones copiados para android/app/src/main/res/mipmap-*');
