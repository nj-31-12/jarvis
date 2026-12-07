#!/usr/bin/env python3
"""Bilder von der bestehenden Webseite eines KUNDEN übernehmen.

Nur benutzen, wenn der Kunde zugestimmt hat (er beauftragt dich mit dem
Redesign und die Bilder gehören ihm oder er hat die Nutzungsrechte).
Fremde Firmen-Webseiten ohne Erlaubnis abgreifen = Urheberrechtsverstoß.

  python3 kundenbilder.py https://www.kunde.de img/kunde --erlaubnis
  python3 kundenbilder.py https://www.kunde.de img/kunde --erlaubnis --seiten /leistungen /projekte

Lädt alle Bilder (img, srcset, og:image, CSS-Hintergründe) ab 800 px Breite,
speichert sie als WebP und schreibt quellen.txt (welches Bild von welcher URL).
"""
import argparse, hashlib, io, os, re, sys, urllib.parse, urllib.request
from PIL import Image

UA = {"User-Agent": "Mozilla/5.0 (Redesign-Vorbereitung)"}


def get(url, timeout=30):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read(), r.headers.get_content_type()


def find_images(html, base):
    urls = set()
    for m in re.finditer(r'<img[^>]+?src=["\']([^"\']+)', html, re.I):
        urls.add(m.group(1))
    for m in re.finditer(r'srcset=["\']([^"\']+)', html, re.I):
        # größte Variante aus srcset
        parts = [p.strip().split(" ") for p in m.group(1).split(",") if p.strip()]
        best = max(parts, key=lambda p: int(re.sub(r"\D", "", p[1]) or 0) if len(p) > 1 else 0)
        urls.add(best[0])
    for m in re.finditer(r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)', html, re.I):
        urls.add(m.group(1))
    for m in re.finditer(r'url\((["\']?)([^)"\']+\.(?:jpe?g|png|webp))\1\)', html, re.I):
        urls.add(m.group(2))
    return [urllib.parse.urljoin(base, u) for u in urls if not u.startswith("data:")]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("url"); ap.add_argument("ziel")
    ap.add_argument("--erlaubnis", action="store_true", help="Der Kunde hat der Nutzung seiner Bilder zugestimmt")
    ap.add_argument("--seiten", nargs="*", default=[], help="weitere Unterseiten, z. B. /projekte")
    ap.add_argument("--min", type=int, default=800, help="Mindestbreite in Pixel")
    a = ap.parse_args()
    if not a.erlaubnis:
        sys.exit("Abbruch: Nur mit Erlaubnis des Kunden. Mit --erlaubnis bestätigen, dass sie vorliegt.")
    os.makedirs(a.ziel, exist_ok=True)
    pages = [a.url] + [urllib.parse.urljoin(a.url, s) for s in a.seiten]
    found = []
    for p in pages:
        try:
            html = get(p)[0].decode("utf-8", "replace")
            found += find_images(html, p)
        except Exception as e:
            print(f"Seite nicht lesbar: {p} ({e})")
    seen, log = set(), []
    for u in dict.fromkeys(found):
        try:
            data, ctype = get(u)
            h = hashlib.sha1(data).hexdigest()[:10]
            if h in seen or not ctype.startswith("image/") or "svg" in ctype:
                continue
            im = Image.open(io.BytesIO(data)).convert("RGB")
            if im.width < a.min:
                continue
            seen.add(h)
            name = f"kunde-{len(seen):02d}.webp"
            im.thumbnail((2560, 2560), Image.LANCZOS)
            im.save(os.path.join(a.ziel, name), "WEBP", quality=84, method=6)
            log.append(f"{name}\t{im.width}x{im.height}\t{u}")
            print(log[-1])
        except Exception:
            continue
    with open(os.path.join(a.ziel, "quellen.txt"), "w") as f:
        f.write("Bilder übernommen mit Erlaubnis des Kunden\n" + "\n".join(log) + "\n")
    print(f"{len(log)} Bilder gespeichert in {a.ziel}")


if __name__ == "__main__":
    main()
