#!/usr/bin/env python3
"""Gera todos os icones do app a partir da arte da fogueira (res/icon/origem/fogueira.png).
Uso: python3 tools/gerar-icones.py   (precisa do Pillow e do numpy; so para quem refaz os icones, a CI nao roda isto)

Saidas (tudo ja vai commitado, a CI so copia a pasta res/):
  res/icon/android/<densidade>-foreground.png   fogueira com fundo transparente, dentro da area segura do icone adaptavel (108 dp, circulo de 66 dp)
  res/icon/android/<densidade>-background.png   cor lisa do fundo (a do menu principal, #171A20)
  res/icon/android/<densidade>-monochrome.png   forma da fogueira para o icone tematico do Android 13+ (so o canal alfa importa)
  res/icon/android/<densidade>-legacy.png       quadrado completo para o Android sem icone adaptavel (API 24 e 25)
  res/icon/ios/icon-<tamanho>.png               iOS: quadrado cheio, sem transparencia, sem cantos (o iOS arredonda sozinho)
  res/icon/loja/play-store-512.png e app-store-1024.png   envio para as lojas (tambem sem cantos e sem mascara)
  icon.png                                      icone padrao do config.xml (mesma arte da App Store)
Nada de canto arredondado nem mascara na arte: quem recorta e o sistema."""
import os, sys
import numpy as np
from collections import deque
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTE = os.path.join(RAIZ, 'res/icon/origem/fogueira.png')
BG = None   # cor do fundo da ARTE de origem (so serve para recortar a fogueira)
BG_ICONE = (0x17, 0x1A, 0x20)   # cor do fundo do ICONE: o mesmo tom do menu principal do jogo (#menu em css/estilo.css, #171A20)

def carregar():
    global BG
    im = Image.open(FONTE).convert('RGB')
    x = np.asarray(im, int)
    BG = tuple(int(v) for v in np.median(x[:150, :150].reshape(-1, 3), axis=0))
    near = np.abs(x - np.array(BG)).max(2) <= 7
    h, w = near.shape
    seen = np.zeros_like(near)
    q = deque()
    for i in range(w):
        for j in (0, h - 1):
            if near[j, i] and not seen[j, i]: seen[j, i] = 1; q.append((j, i))
    for j in range(h):
        for i in (0, w - 1):
            if near[j, i] and not seen[j, i]: seen[j, i] = 1; q.append((j, i))
    while q:   # o que encosta na borda e tem a cor do fundo e fundo; o resto e fogueira
        j, i = q.popleft()
        for dj, di in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = j + dj, i + di
            if 0 <= a < h and 0 <= b < w and near[a, b] and not seen[a, b]: seen[a, b] = 1; q.append((a, b))
    op = ~seen
    ys, xs = np.where(op)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    rgba = np.dstack([x, op * 255]).astype(np.uint8)[y0:y1, x0:x1]
    return Image.fromarray(rgba, 'RGBA')

def raio_max(fogo):
    a = np.asarray(fogo)[:, :, 3] > 0
    ys, xs = np.where(a)
    cy, cx = (fogo.height - 1) / 2, (fogo.width - 1) / 2
    return float(np.hypot(xs - cx, ys - cy).max())

def colocar(fogo, lado, escala):
    """fogueira escalada por 'escala' no centro de um quadrado transparente de 'lado' px"""
    w, h = max(1, round(fogo.width * escala)), max(1, round(fogo.height * escala))
    f = fogo.resize((w, h), Image.LANCZOS)
    tela = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    tela.alpha_composite(f, ((lado - w) // 2, (lado - h) // 2))
    return tela

def mono(fogo):
    """silhueta para o icone tematico: contorno escuro some (separa as pedras e a chama), brasa e nucleo claro ficam mais fracos"""
    a = np.asarray(fogo).astype(float)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    lum = .3 * r + .59 * g + .11 * b
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    sat = (mx - mn) / np.maximum(mx, 1)
    alfa = np.where(lum < 42, 0.0, 1.0)                              # contorno preto
    alfa = np.where((lum >= 42) & (sat < .28), .82, alfa)            # pedras
    alfa = np.where((lum >= 42) & (sat >= .28) & (lum >= 185), .5, alfa)   # nucleo amarelo claro da chama
    alfa = np.where((lum >= 42) & (sat >= .28) & (lum < 185), 1.0, alfa)
    alfa *= al / 255
    out = np.dstack([np.full_like(alfa, 255)] * 3 + [alfa * 255]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')

def sobre_fundo(camada, lado):
    t = Image.new('RGBA', (lado, lado), BG_ICONE + (255,))
    t.alpha_composite(camada)
    return t.convert('RGB')

def salvar(im, rel):
    p = os.path.join(RAIZ, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, optimize=True)

def main():
    fogo = carregar()
    rm = raio_max(fogo)
    print('fundo da arte', '#%02x%02x%02x' % BG, 'fundo do icone', '#%02x%02x%02x' % BG_ICONE, 'fogueira', fogo.size, 'raio', round(rm, 1))
    monof = mono(fogo)
    # --- Android adaptavel: 108 dp, a fogueira inteira cabe num circulo de 62 dp (margem de 4 dp na area segura de 66 dp)
    dens = {'ldpi': .75, 'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
    esc_dp = 31.0 / rm   # dp por pixel da arte
    for d, k in dens.items():
        lado = round(108 * k)
        s = esc_dp * k
        salvar(colocar(fogo, lado, s), 'res/icon/android/%s-foreground.png' % d)
        salvar(colocar(monof, lado, s), 'res/icon/android/%s-monochrome.png' % d)
        salvar(Image.new('RGB', (lado, lado), BG_ICONE), 'res/icon/android/%s-background.png' % d)
        # legado (sem icone adaptavel): 48 dp, a fogueira ocupa cerca de 70% da altura
        l2 = round(48 * k)
        salvar(sobre_fundo(colocar(fogo, l2, .70 * l2 / fogo.height), l2), 'res/icon/android/%s-legacy.png' % d)
    # --- iOS e lojas: quadrado cheio, fogueira com ~72% da altura
    def quadrado(lado):
        return sobre_fundo(colocar(fogo, lado, .72 * lado / fogo.height), lado)
    for n in (20, 29, 40, 58, 60, 76, 80, 87, 120, 152, 167, 180, 1024):
        salvar(quadrado(n), 'res/icon/ios/icon-%d.png' % n)
    salvar(quadrado(1024), 'res/icon/loja/app-store-1024.png')
    salvar(quadrado(512), 'res/icon/loja/play-store-512.png')
    salvar(quadrado(1024), 'icon.png')

if __name__ == '__main__':
    main()
