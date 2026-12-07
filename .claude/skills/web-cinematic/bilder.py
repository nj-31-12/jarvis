#!/usr/bin/env python3
"""Bilder für web-cinematic vorbereiten.

  python3 bilder.py webp  ORDNER            # alle PNG/JPG -> WebP (q84), Originale löschen
  python3 bilder.py frei  BILD.png AUS.webp # Objekt auf weißem Grund freistellen (für das Fahr-Objekt)

Freistellen funktioniert, wenn das Objekt auf reinem Weiß steht
(Prompt: "isolated on a pure white background, no shadow").
"""
import glob, os, sys
from PIL import Image, ImageDraw, ImageFilter


def to_webp(folder):
    for f in sorted(glob.glob(os.path.join(folder, "*.png")) + glob.glob(os.path.join(folder, "*.jp*g"))):
        out = os.path.splitext(f)[0] + ".webp"
        im = Image.open(f).convert("RGB")
        if im.width > 2560:
            im.thumbnail((2560, 2560), Image.LANCZOS)
        im.save(out, "WEBP", quality=84, method=6)
        os.remove(f)
        print(f"{out}  {os.path.getsize(out) // 1024} KB")


def cut_out(src, out, thresh=38):
    im = Image.open(src).convert("RGB")
    w, h = im.size
    work = im.copy()
    for seed in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]:
        ImageDraw.floodfill(work, seed, (255, 0, 255), thresh=thresh)
    px = work.load()
    mask = Image.new("L", (w, h), 0)
    mp = mask.load()
    for y in range(h):
        for x in range(w):
            if px[x, y] != (255, 0, 255):
                mp[x, y] = 255
    mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))
    rgba = im.convert("RGBA")
    rgba.putalpha(mask)
    rgba = rgba.crop(mask.getbbox())
    rgba.thumbnail((900, 900), Image.LANCZOS)
    rgba.save(out, "WEBP", quality=88, method=6)
    print(f"{out}  {rgba.size[0]}x{rgba.size[1]}")


if __name__ == "__main__":
    if len(sys.argv) >= 3 and sys.argv[1] == "webp":
        to_webp(sys.argv[2])
    elif len(sys.argv) >= 4 and sys.argv[1] == "frei":
        cut_out(sys.argv[2], sys.argv[3])
    else:
        print(__doc__)
        sys.exit(1)
