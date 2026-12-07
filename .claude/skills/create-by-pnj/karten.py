#!/usr/bin/env python3
"""Fotos und Screenshots zu Karten-Bildern (420x560 WebP, Hochformat 3:4) machen.

  python3 karten.py <quelle> <ziel>            # alle .jpg/.png/.webp aus <quelle>
  python3 karten.py <quelle> <ziel> --oben     # Ausschnitt oben (für Handy-Screenshots)

Gibt danach die Zeile für CONFIG.cards aus.
"""
import sys, pathlib
from PIL import Image, ImageOps

def karte(src, ziel, oben=False, w=420, h=560):
    im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
    s = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x = (im.width - w) // 2
    y = 0 if oben else (im.height - h) // 2
    im.crop((x, y, x + w, y + h)).save(ziel, "WEBP", quality=82)

if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    q, z = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    z.mkdir(parents=True, exist_ok=True)
    namen = []
    for i, f in enumerate(sorted(p for p in q.iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp")), 1):
        n = f"karte-{i:02d}"
        karte(f, z / f"{n}.webp", "--oben" in sys.argv)
        namen.append(n)
    print(f"{len(namen)} Karten in {z}")
    print('cards: [' + ",".join(f'"{n}"' for n in namen) + '].map(n => `img/karten/${n}.webp`),')
