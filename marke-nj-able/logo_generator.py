"""Erzeugt die NJ-ABLE Logo-Dateien (Text als Pfade, keine Schrift nötig)."""
import math, os, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

FD = "/tmp/claude-0/s/323068116605/scratchpad/fonts/"
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)


class F:
    def __init__(self, path):
        self.f = TTFont(path)
        self.gs = self.f.getGlyphSet()
        self.cmap = self.f.getBestCmap()
        self.upm = self.f["head"].unitsPerEm
        self.hmtx = self.f["hmtx"]

    def adv(self, ch, size):
        return self.hmtx[self.cmap[ord(ch)]][0] * size / self.upm

    def glyph(self, ch, size, x, y):
        sp = SVGPathPen(self.gs)
        s = size / self.upm
        tp = TransformPen(sp, (s, 0, 0, -s, x, y))
        self.gs[self.cmap[ord(ch)]].draw(tp)
        return sp.getCommands()

    def width(self, text, size, track=0):
        return sum(self.adv(c, size) for c in text) + track * (len(text) - 1)

    def text(self, text, size, x, y, track=0, anchor="start"):
        w = self.width(text, size, track)
        if anchor == "middle":
            x -= w / 2
        elif anchor == "end":
            x -= w
        d = []
        for c in text:
            if c != " ":
                d.append(self.glyph(c, size, x, y))
            x += self.adv(c, size) + track
        return " ".join(d), w

    def arc(self, text, size, cx, cy, r, track=0, where="top"):
        """Text auf Kreisbogen, Ergebnis als Liste von <path>-Elementen (ohne fill)."""
        total = self.width(text, size, track)
        ang_total = total / r
        a = -ang_total / 2
        out = []
        for c in text:
            adv = self.adv(c, size)
            mid = a + (adv / 2) / r
            if c != " ":
                d = self.glyph(c, size, -adv / 2, 0)
                if where == "top":
                    x, y, rot = cx + r * math.sin(mid), cy - r * math.cos(mid), math.degrees(mid)
                else:
                    x, y, rot = cx + r * math.sin(mid), cy + r * math.cos(mid), -math.degrees(mid)
                out.append(f'<path transform="translate({x:.2f} {y:.2f}) rotate({rot:.2f})" d="{d}"/>')
            a += (adv + track) / r
        return "".join(out)


CIN7 = F(FD + "cinzel700.ttf")
CIN5 = F(FD + "cinzel500.ttf")
MON3 = F(FD + "mont300.ttf")

PAL = {
    "gold": dict(
        rim=[("0", "#FBF0C9"), ("0.22", "#D8B45C"), ("0.48", "#8C6A22"), ("0.7", "#E7CC86"), ("1", "#7A5A1C")],
        txt=[("0", "#F8E7B0"), ("0.45", "#D4AE55"), ("0.55", "#B08A35"), ("1", "#F1DA9A")],
        field="#0C0B0A", line="#C9A24A",
    ),
    "chrome": dict(
        rim=[("0", "#FFFFFF"), ("0.22", "#BFC3C8"), ("0.48", "#5D6166"), ("0.7", "#E9ECEF"), ("1", "#6E7378")],
        txt=[("0", "#FFFFFF"), ("0.45", "#C9CDD2"), ("0.55", "#8E9399"), ("1", "#F2F4F6")],
        field="#0B0C0D", line="#BFC3C8",
    ),
}


def grads(p, pal):
    P = PAL[pal]
    rim = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in P["rim"])
    txt = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in P["txt"])
    return (
        f'<linearGradient id="{p}rim" x1="0" y1="0" x2="1" y2="1">{rim}</linearGradient>'
        f'<linearGradient id="{p}txt" x1="0" y1="0" x2="0" y2="1">{txt}</linearGradient>'
        f'<radialGradient id="{p}glow" cx="0.5" cy="0.4" r="0.6"><stop offset="0" stop-color="#2A2520" stop-opacity="1"/>'
        f'<stop offset="1" stop-color="{P["field"]}" stop-opacity="1"/></radialGradient>'
    )


def leaf(L, W):
    return f"M0 0 Q{L*0.45:.1f} {-W:.1f} {L:.1f} 0 Q{L*0.45:.1f} {W:.1f} 0 0Z"


def laurel(cx, cy, R, fill, phi0=20, phi1=128, n=9):
    """Linker Lorbeerzweig + gespiegelter rechter Zweig."""
    parts = []
    # Stiel
    pts = []
    for i in range(41):
        ph = math.radians(phi0 + (phi1 - phi0) * i / 40)
        pts.append((cx - R * math.sin(ph), cy + R * math.cos(ph)))
    stem = "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts)
    parts.append(f'<path d="{stem}" fill="none" stroke="{fill}" stroke-width="2.2" stroke-linecap="round"/>')
    for i in range(n):
        t = i / (n - 1)
        ph = math.radians(phi0 + 6 + (phi1 - phi0 - 6) * t)
        x, y = cx - R * math.sin(ph), cy + R * math.cos(ph)
        tang = math.degrees(math.atan2(-R * math.sin(ph), -R * math.cos(ph)))  # Wuchsrichtung
        size = 1 - 0.35 * t
        L, W = 30 * size, 8.5 * size
        for side in (-1, 1):
            rot = tang + side * 38
            parts.append(f'<path transform="translate({x:.1f} {y:.1f}) rotate({rot:.1f})" d="{leaf(L, W)}" fill="{fill}"/>')
    # Endblatt an der Spitze
    ph = math.radians(phi1)
    x, y = cx - R * math.sin(ph), cy + R * math.cos(ph)
    tang = math.degrees(math.atan2(-R * math.sin(ph), -R * math.cos(ph)))
    parts.append(f'<path transform="translate({x:.1f} {y:.1f}) rotate({tang:.1f})" d="{leaf(24, 7)}" fill="{fill}"/>')
    g = "".join(parts)
    return f"<g>{g}</g><g transform=\"translate({2*cx} 0) scale(-1 1)\">{g}</g>"


def diamond(x, y, s, fill):
    return f'<path d="M{x} {y-s} L{x+s} {y} L{x} {y+s} L{x-s} {y}Z" fill="{fill}"/>'


def medal(p="m", pal="gold", cx=300, cy=300):
    P = PAL[pal]
    T = f"url(#{p}txt)"
    s = []
    s.append(f'<circle cx="{cx}" cy="{cy}" r="292" fill="url(#{p}rim)"/>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="276" fill="url(#{p}glow)"/>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="266" fill="none" stroke="{T}" stroke-width="2"/>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="196" fill="none" stroke="{T}" stroke-width="1.2"/>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="190" fill="none" stroke="{T}" stroke-width="0.6" opacity="0.7"/>')
    s.append(f'<g fill="{T}">' + CIN5.arc("NJ-ABLE  DIGITAL", 27, cx, cy, 216, track=7, where="top") + "</g>")
    s.append(f'<g fill="{T}">' + CIN5.arc("RHEIN-MAIN  MMXXVI", 23, cx, cy, 247, track=6, where="bottom") + "</g>")
    for ang in (90, 270):
        a = math.radians(ang)
        s.append(diamond(round(cx + 231 * math.sin(a), 1), round(cy - 231 * math.cos(a), 1), 7, T))
    s.append(laurel(cx, cy, 158, T))
    d, _ = CIN7.text("NJ", 150, cx, cy + 36, track=-4, anchor="middle")
    s.append(f'<path d="{d}" fill="{T}"/>')
    # Linie + Raute unter dem Monogramm
    s.append(f'<path d="M{cx-58} {cy+104} H{cx-12} M{cx+12} {cy+104} H{cx+58}" stroke="{T}" stroke-width="1.4"/>')
    s.append(diamond(cx, cy + 104, 5, T))
    return "".join(s)


def svg(w, h, defs, body, bg=None):
    b = f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
            f"<defs>{defs}</defs>{b}{body}</svg>")


def wordmark(p, pal, x0, y0, main_fill=None, sub_fill=None, line_fill=None):
    """Schriftzug NJ—ABLE + Unterzeile. Gibt (svg, breite, höhe) relativ zu x0,y0 zurück."""
    T = main_fill or f"url(#{p}txt)"
    sub = sub_fill or T
    ln = line_fill or T
    size, track = 120, 20
    nj, wnj = CIN7.text("NJ", size, 0, 0, track=track)
    able, wable = CIN5.text("ABLE", size, 0, 0, track=track)
    dash_w, gap = 54, 26
    total = wnj + gap + dash_w + gap + wable
    s = []
    base = y0 + 118
    nj, _ = CIN7.text("NJ", size, x0, base, track=track)
    s.append(f'<path d="{nj}" fill="{T}"/>')
    dx = x0 + wnj + gap
    s.append(f'<rect x="{dx:.1f}" y="{base-46:.1f}" width="{dash_w}" height="5" fill="{ln}"/>')
    able, _ = CIN5.text("ABLE", size, dx + dash_w + gap, base, track=track)
    s.append(f'<path d="{able}" fill="{T}"/>')
    # Unterzeile
    cx = x0 + total / 2
    sub_d, sw = MON3.text("DIGITAL  ·  RHEIN-MAIN", 22, cx, base + 66, track=11, anchor="middle")
    s.append(f'<path d="{sub_d}" fill="{sub}"/>')
    ly = base + 58
    s.append(f'<path d="M{x0:.1f} {ly-8:.1f} H{cx - sw/2 - 26:.1f} M{cx + sw/2 + 26:.1f} {ly-8:.1f} H{x0+total:.1f}" stroke="{ln}" stroke-width="1.2"/>')
    return "".join(s), total, 200


def write(name, content):
    with open(os.path.join(OUT, name), "w") as f:
        f.write(content)


for pal in ("gold", "chrome"):
    # 1) Medaillon
    write(f"nj-able_medaillon_{pal}.svg", svg(600, 600, grads("m", pal), medal("m", pal)))

    # 2) Schriftzug auf Schwarz
    body, w, h = wordmark("w", pal, 60, 40)
    W = int(w + 120)
    write(f"nj-able_schriftzug_{pal}.svg", svg(W, 300, grads("w", pal), body, bg="#0B0B0C"))
    write(f"nj-able_schriftzug_{pal}_transparent.svg", svg(W, 300, grads("w", pal), body))

    # 3) Querformat: Medaillon + Schriftzug
    body, w, h = wordmark("q", pal, 470, 95)
    med = f'<g transform="translate(60 40) scale(0.6)">{medal("q", pal)}</g>'
    W = int(470 + w + 80)
    write(f"nj-able_querformat_{pal}.svg", svg(W, 440, grads("q", pal), med + body, bg="#0B0B0C"))

# 4) Schriftzug hell (für Briefpapier, Rechnung, weiße Flächen)
body, w, h = wordmark("h", "gold", 60, 40, main_fill="#111111", sub_fill="#6B5520", line_fill="#B8913A")
write("nj-able_schriftzug_hell.svg", svg(int(w + 120), 300, "", body, bg="#FFFFFF"))

# 5) Profilbild/App-Icon (Monogramm)
P = "i"
T = f"url(#{P}txt)"
icon = [f'<rect width="1080" height="1080" fill="#0B0B0C"/>',
        f'<rect width="1080" height="1080" fill="url(#{P}glow)"/>',
        f'<g transform="translate(540 540) rotate(45)"><rect x="-300" y="-300" width="600" height="600" fill="none" stroke="{T}" stroke-width="3"/>'
        f'<rect x="-282" y="-282" width="564" height="564" fill="none" stroke="{T}" stroke-width="1.2" opacity="0.7"/></g>']
d, _ = CIN7.text("NJ", 300, 540, 640, track=-8, anchor="middle")
icon.append(f'<path d="{d}" fill="{T}"/>')
d, _ = CIN5.text("ABLE", 52, 540, 760, track=26, anchor="middle")
icon.append(f'<path d="{d}" fill="{T}"/>')
write("nj-able_icon_gold.svg", svg(1080, 1080, grads(P, "gold"), "".join(icon)))
print("ok")
