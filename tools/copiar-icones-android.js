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
  /* definicao adaptavel por densidade (Android 8+): a conferencia do APK na CI espera uma por densidade,
     com as tres camadas na mesma pasta -v26 */
  const destinoV26 = path.join(raiz, 'android', 'app', 'src', 'main', 'res', 'mipmap-' + dens + '-v26');
  fs.mkdirSync(destinoV26, { recursive: true });
  fs.copyFileSync(path.join(raiz, 'android', 'app', 'src', 'main', 'res', 'mipmap-anydpi-v26', 'ic_launcher.xml'), path.join(destinoV26, 'ic_launcher.xml'));
  for (const camada of ['background', 'foreground', 'monochrome']) {
    fs.copyFileSync(path.join(raiz, 'res', 'icon', 'android', dens + '-' + camada + '.png'), path.join(destinoV26, 'ic_launcher_' + camada + '.png'));
  }
}
console.log('Icones copiados para android/app/src/main/res/mipmap-*');
