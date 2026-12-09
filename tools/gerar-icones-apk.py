#!/usr/bin/env python3
"""Gera a imagem de abertura do app Android (android/res/screen/android/abertura.png, usada pelo Android 12+) a partir do icon.png.
O icone do app continua sendo o icon.png de sempre. Uso: python3 tools/gerar-icones-apk.py (precisa do Pillow e do numpy).
A abertura dentro do jogo (css/abertura.png) e a mesma arte, reduzida para 256 px."""
import os
import numpy as np
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAIDA = os.path.join(RAIZ, 'android', 'res')
FUNDO = (12, 29, 22)   # verde escuro das bordas do icon.png: o fundo do icone adaptavel e da abertura precisa ser esta cor para a arte se fundir
ARTE = (120, 60, 1134, 1074)   # quadrado do icon.png com a lua, a fogueira e as pedras (sem os cantos arredondados)
BORDA = 110                    # largura (px do icon.png) da borda que se funde ao fundo

icon = Image.open(os.path.join(RAIZ, 'icon.png')).convert('RGB')
arte = icon.crop(ARTE)
n = arte.size[0]
# mascara: opaca no meio, esmaecendo ate zero nas bordas (curva suave), para a arte se fundir ao fundo sem emenda
y, x = np.mgrid[0:n, 0:n]
d = np.minimum.reduce([x, y, n - 1 - x, n - 1 - y]).astype(float)
t = np.clip(d / BORDA, 0, 1)
alfa = (t * t * (3 - 2 * t) * 255).astype(np.uint8)
arte = arte.convert('RGBA')
arte.putalpha(Image.fromarray(alfa))

def camada(lado, fracao):
    """imagem transparente lado x lado com a arte no centro, ocupando 'fracao' do lado"""
    c = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    m = int(round(lado * fracao))
    a = arte.resize((m, m), Image.LANCZOS)
    c.paste(a, ((lado - m) // 2, (lado - m) // 2), a)
    return c

def gravar(img, caminho):
    caminho = os.path.join(SAIDA, caminho)
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    img.save(caminho, optimize=True)

# abertura do Android 12+: tela de 288 dp, o sistema mostra so o circulo central (192 dp): a arte cabe nele
gravar(camada(1152, 0.62), 'screen/android/abertura.png')
print('gerado em', SAIDA)
