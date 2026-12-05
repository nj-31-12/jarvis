import json, subprocess, wave, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1080, 1920, 30
G = "/tmp/claude-0/s/776277398226/scratchpad/gen/"
B = "/tmp/claude-0/s/776277398226/scratchpad/build/"
FONT_B = "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"
FONT_BI = "/usr/share/fonts/opentype/inter/InterDisplay-BlackItalic.otf"
FONT_SB = "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf"
FONT_BO = "/usr/share/fonts/opentype/inter/Inter-Bold.otf"
GREEN = (43, 224, 122)
SR = 44100

def F(path, size): return ImageFont.truetype(path, size)

# ---------- audio ----------
lines = json.load(open(B + "lines.json"))
def load(i):
    out = B + f"r{i:02d}.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", B + f"l{i:02d}.wav", "-ar", str(SR), "-ac", "1", out], check=True)
    with wave.open(out) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
clips = [load(i) for i in range(len(lines))]
gaps = [0.25] * len(lines)
gaps[8] = 0.6   # vor PNJ-Teil
gaps[4] = 0.15; gaps[5] = 0.1; gaps[7] = 0.35
starts, t = [], 0.35
for i, c in enumerate(clips):
    starts.append(t); t += len(c) / SR + gaps[i]
END_CARD = 2.2
TOTAL = t + END_CARD
voice = np.zeros(int(TOTAL * SR) + SR, np.float32)
for s, c in zip(starts, clips):
    a = int(s * SR); voice[a:a + len(c)] += c * 0.95

# soft pad music
tt = np.arange(len(voice)) / SR
chords = [[220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66], [164.81, 207.65, 246.94]]
music = np.zeros_like(voice)
seg = 2.4
for k in range(int(TOTAL / seg) + 2):
    a, b = int(k * seg * SR), int((k + 1) * seg * SR)
    if a >= len(music): break
    b = min(b, len(music)); x = tt[a:b] - k * seg
    env = np.minimum(1, x / 0.4) * np.minimum(1, (seg - x) / 0.4)
    for f in chords[k % 4]:
        music[a:b] += np.sin(2 * np.pi * f * x) * env * 0.5 + np.sin(2 * np.pi * f * 2 * x) * env * 0.12
    # soft kick on beats
    for bt in np.arange(0, seg, 0.6):
        ka = a + int(bt * SR); kb = min(ka + int(0.18 * SR), b)
        kx = np.arange(kb - ka) / SR
        music[ka:kb] += np.sin(2 * np.pi * (55 + 60 * np.exp(-kx * 30)) * kx) * np.exp(-kx * 22) * 1.2
music = music / (np.abs(music).max() + 1e-9) * 0.07
# duck under voice
envv = np.convolve(np.abs(voice), np.ones(4410) / 4410, mode="same")
music *= np.where(envv > 0.01, 0.55, 1.0)
mix = voice + music

def ding(at):
    a = int(at * SR); x = np.arange(int(0.5 * SR)) / SR
    s = (np.sin(2 * np.pi * 1318.5 * x) + 0.6 * np.sin(2 * np.pi * 1975.5 * x)) * np.exp(-x * 9) * 0.18
    mix[a:a + len(s)] += s
def whoosh(at, dur=0.35, amp=0.12):
    a = int(at * SR); n = int(dur * SR)
    nz = np.random.default_rng(1).standard_normal(n)
    nz = np.convolve(nz, np.ones(30) / 30, mode="same")
    env = np.sin(np.linspace(0, np.pi, n)) ** 2
    mix[a:a + n] += nz * env * amp * 3

# ---------- word timing ----------
words = []  # (t0, t1, word, line_idx)
for i, (spk, text) in enumerate(lines):
    ws = text.replace("Pe En Jott", "PNJ").split()
    dur = len(clips[i]) / SR
    lead, tail = 0.08, 0.12
    tot = sum(len(w) + 2 for w in ws)
    cur = starts[i] + lead
    span = dur - lead - tail
    for w in ws:
        d = span * (len(w) + 2) / tot
        words.append((cur, cur + d, w, i)); cur += d

# ---------- images ----------
cache = {}
def img(name):
    if name not in cache:
        im = Image.open(G + name).convert("RGB")
        s = max(W * 1.25 / im.width, H * 1.25 / im.height)
        cache[name] = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
    return cache[name]

def kb(name, p, z0, z1, cx0, cy0, cx1, cy1, shake=1.0, tt_=0.0):
    im = img(name)
    e = p * p * (3 - 2 * p)
    z = z0 + (z1 - z0) * e
    cx = cx0 + (cx1 - cx0) * e + shake * 0.003 * math.sin(tt_ * 1.7)
    cy = cy0 + (cy1 - cy0) * e + shake * 0.003 * math.cos(tt_ * 1.3)
    base = min(im.width / W, im.height / H)
    cw, ch = W * base / z, H * base / z
    x0 = min(max(cx * im.width - cw / 2, 0), im.width - cw)
    y0 = min(max(cy * im.height - ch / 2, 0), im.height - ch)
    return im.resize((W, H), Image.BICUBIC, box=(x0, y0, x0 + cw, y0 + ch))

# shot list: (start, end, renderer)
shots = []
def S(t0, t1, name, z0, z1, c0, c1):
    shots.append((t0, t1, ("kb", name, z0, z1, c0, c1)))
def lt(i): return starts[i]
def le(i): return starts[i + 1] if i + 1 < len(starts) else TOTAL - END_CARD

S(0, lt(0) + 2.0, "s01_wide.webp", 1.0, 1.12, (0.5, 0.45), (0.55, 0.38))
S(lt(0) + 2.0, le(0), "s02_mama_annoyed.webp", 1.05, 1.2, (0.5, 0.4), (0.5, 0.33))
S(le(0), le(1), "s03_jonas_smirk.webp", 1.55, 1.7, (0.55, 0.3), (0.55, 0.27))
S(le(1), le(2), "s04_mama_skeptic.webp", 1.05, 1.22, (0.5, 0.35), (0.5, 0.3))
S(le(2), le(3), "s05_jonas_explain.webp", 1.05, 1.18, (0.45, 0.45), (0.5, 0.4))
S(le(3), le(4), "s02_mama_annoyed.webp", 1.45, 1.6, (0.5, 0.3), (0.5, 0.27))
S(le(4), le(5), "s06_jonas_turn.webp", 1.0, 1.15, (0.5, 0.5), (0.5, 0.45))
shots.append((le(5), le(6), ("ui",)))
S(le(6), le(7), "s07_mama_shock.webp", 1.1, 1.45, (0.5, 0.4), (0.5, 0.33))
S(le(7), le(8), "mama_ref.webp", 1.0, 1.2, (0.5, 0.42), (0.5, 0.35))
S(le(8), le(9), "avatar1.webp", 1.0, 1.15, (0.5, 0.45), (0.5, 0.38))
S(le(9), le(10), "avatar1.webp", 1.35, 1.5, (0.45, 0.32), (0.45, 0.3))
shots.append((le(10), le(11), ("obj",)))
S(le(11), le(12), "avatar1.webp", 1.1, 1.25, (0.5, 0.4), (0.5, 0.35))
S(le(12), TOTAL - END_CARD, "s05_jonas_explain.webp", 1.2, 1.35, (0.45, 0.35), (0.45, 0.32))
shots.append((TOTAL - END_CARD, TOTAL + 1, ("end",)))
for (t0, *_r) in shots[1:]:
    whoosh(max(0, t0 - 0.12), 0.25, 0.05)

# keyword overlays in PNJ part: (t0, t1, text)
def wt(i, k):  # start time of k-th word of line i
    return [w for w in words if w[3] == i][k][0]
kws = [
    (wt(9, 3), le(9), ["KUNDEN", "VERLOREN"]),
    (wt(10, 4), wt(10, 6), ["WEBSEITE"]),
    (wt(10, 6), le(10), ["WEBSEITE", "+ ONLINE-BUCHUNG"]),
    (wt(12, 4), le(12), ["WIR BAUEN", "ALLES"]),
]

# ---------- drawing helpers ----------
def stroke_text(d, xy, text, font, fill=(255, 255, 255), sw=9, anchor="mm"):
    d.text((xy[0] + 4, xy[1] + 6), text, font=font, fill=(0, 0, 0, 120), anchor=anchor, stroke_width=sw, stroke_fill=(0, 0, 0, 120))
    d.text(xy, text, font=font, fill=fill, anchor=anchor, stroke_width=sw, stroke_fill=(0, 0, 0))

def rr(d, box, r, fill, outline=None, width=0):
    d.rounded_rectangle(box, r, fill=fill, outline=outline, width=width)

blur_bg = {}
def blurred(name, z=1.1, dark=0.45):
    if name not in blur_bg:
        b = kb(name, 0, z, z, 0.5, 0.5, 0.5, 0.5, 0).filter(ImageFilter.GaussianBlur(28))
        b = Image.blend(b, Image.new("RGB", (W, H), (10, 10, 14)), dark)
        blur_bg[name] = b
    return blur_bg[name].copy()

def ui_frame(t, t0, t1):
    p = (t - t0) / (t1 - t0)
    fr = blurred("s06_jonas_turn.webp").convert("RGBA")
    d = ImageDraw.Draw(fr)
    # phone
    pin = min(1, (t - t0) / 0.35); off = int((1 - pin) ** 2 * 500)
    px0, py0, px1, py1 = 150, 300 + off, 930, 1720 + off
    rr(d, (px0 - 14, py0 - 14, px1 + 14, py1 + 14), 80, (20, 20, 24))
    rr(d, (px0, py0, px1, py1), 66, (247, 245, 242))
    d.text((W // 2, py0 + 95), "Salon Sabine", font=F(FONT_B, 54), fill=(25, 25, 30), anchor="mm")
    d.text((W // 2, py0 + 150), "Online-Termine", font=F(FONT_SB, 34), fill=(120, 120, 130), anchor="mm")
    n = min(14, int(14 * min(1, max(0, (t - t0 - 0.3) / 1.6))))
    rr(d, (px0 + 50, py0 + 205, px1 - 50, py0 + 420), 36, (232, 250, 239))
    d.text((W // 2, py0 + 290), str(n), font=F(FONT_B, 110), fill=(20, 150, 80), anchor="mm")
    d.text((W // 2, py0 + 380), "neue Buchungen seit Montag", font=F(FONT_SB, 34), fill=(40, 110, 70), anchor="mm")
    rows = [("Mo 21:40", "Haarschnitt", "Lena M."), ("Di 22:15", "Färben", "Aylin K."),
            ("Mi 07:05", "Herrenschnitt", "Tom B."), ("Mi 23:30", "Strähnen", "Julia R."),
            ("Do 06:50", "Haarschnitt", "Mia S."), ("Do 22:10", "Föhnen", "Sara P.")]
    for k, (a, b2, c) in enumerate(rows):
        if (t - t0) < 0.5 + k * 0.18: break
        y = py0 + 470 + k * 140
        rr(d, (px0 + 50, y, px1 - 50, y + 115), 28, (255, 255, 255), outline=(225, 225, 230), width=2)
        d.text((px0 + 85, y + 38), a, font=F(FONT_BO, 34), fill=(30, 30, 35), anchor="lm")
        d.text((px0 + 85, y + 82), b2 + " · " + c, font=F(FONT_SB, 30), fill=(110, 110, 120), anchor="lm")
        rr(d, (px1 - 230, y + 33, px1 - 80, y + 83), 25, (232, 250, 239))
        d.text((px1 - 155, y + 58), "gebucht", font=F(FONT_BO, 26), fill=(20, 150, 80), anchor="mm")
    # notification
    tn = t0 + (t1 - t0) * 0.5
    if t > tn:
        q = min(1, (t - tn) / 0.3); y = int(-260 + q * 340)
        rr(d, (90, y, 990, y + 210), 44, (255, 255, 255, 245))
        rr(d, (125, y + 45, 245, y + 165), 28, (20, 150, 80))
        d.text((185, y + 105), "€", font=F(FONT_B, 70), fill=(255, 255, 255), anchor="mm")
        d.text((275, y + 65), "Bank  ·  jetzt", font=F(FONT_SB, 30), fill=(120, 120, 130), anchor="lm")
        d.text((275, y + 112), "Zahlungseingang +600,00 €", font=F(FONT_B, 40), fill=(20, 20, 25), anchor="lm")
        d.text((275, y + 158), "von Sabine K. · Webseite Salon", font=F(FONT_SB, 30), fill=(90, 90, 100), anchor="lm")
    return fr.convert("RGB")

def stick(d, x, y, s, col):
    lw = int(30 * s)
    d.ellipse((x - 55 * s, y - 55 * s, x + 55 * s, y + 55 * s), fill=col)
    d.line((x, y + 50 * s, x + 5 * s, y + 300 * s), fill=col, width=int(60 * s))
    d.line((x + 5 * s, y + 290 * s, x - 45 * s, y + 520 * s), fill=col, width=lw)
    d.line((x + 5 * s, y + 290 * s, x + 60 * s, y + 520 * s), fill=col, width=lw)
    d.line((x, y + 120 * s, x + 75 * s, y + 210 * s), fill=col, width=lw)
    d.line((x + 75 * s, y + 210 * s, x + 25 * s, y + 40 * s), fill=col, width=lw)

def obj_frame(t, t0, t1):
    fr = blurred("avatar1.webp", 1.2, 0.6).convert("RGBA")
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    q = min(1, (t - t0) / 0.25)
    stick(d, 330, 1050 + int((1 - q) * 300), 1.3, GREEN + (255,))
    # bubble
    if t - t0 > 0.15:
        bx, by = 545, 640
        for dx, dy, r in [(-260, 0, 210), (-90, -90, 230), (110, -60, 220), (250, 30, 190), (40, 110, 230), (-180, 120, 190)]:
            d.ellipse((bx + dx - r, by + dy - r * 0.75, bx + dx + r, by + dy + r * 0.75), fill=(255, 255, 255, 250))
        d.ellipse((430, 930, 490, 975), fill=(255, 255, 255, 250))
        d.ellipse((380, 1000, 415, 1025), fill=(255, 255, 255, 250))
        txt = ["Aber ich hab doch", "keine Ahnung", "von Technik?"]
        ws = [w for w in words if w[3] == 11]
        shown = sum(1 for w in ws if t >= w[0])
        k = 0
        for j, ln in enumerate(txt):
            parts = ln.split(); vis = []
            for pp in parts:
                if k < shown: vis.append(pp)
                k += 1
            if vis:
                d.text((bx, by - 120 + j * 110), " ".join(vis), font=F(FONT_BI, 72), fill=(15, 15, 18), anchor="mm")
    fr.alpha_composite(ov)
    return fr.convert("RGB")

def end_frame(t, t0):
    fr = blurred("avatar1.webp", 1.1, 0.75).convert("RGBA"); d = ImageDraw.Draw(fr)
    q = min(1, (t - t0) / 0.3)
    d.text((W // 2, 760 - int((1 - q) * 80)), "PNJ", font=F(FONT_B, 260), fill=(255, 255, 255), anchor="mm")
    d.text((W // 2, 960), "Webseiten & KI-Agents", font=F(FONT_BO, 64), fill=GREEN, anchor="mm")
    if t - t0 > 0.5:
        rr(d, (140, 1120, 940, 1290), 85, GREEN)
        d.text((W // 2, 1205), "Schreib „Webseite“", font=F(FONT_B, 62), fill=(10, 10, 12), anchor="mm")
        d.text((W // 2, 1360), "in die Kommentare", font=F(FONT_BO, 52), fill=(255, 255, 255), anchor="mm")
    return fr.convert("RGB")

def caption(fr, t, pnj, ui=False):
    cur = [w for w in words if w[0] <= t < w[1] + 0.06]
    if not cur: return
    w0, w1, w, li = cur[-1]
    if li == 11: return
    d = ImageDraw.Draw(fr, "RGBA")
    pop = min(1, (t - w0) / 0.08)
    size = int(78 * (1.18 - 0.18 * pop))
    y = 1240 if not pnj else 1420
    if ui: y = 1805
    stroke_text(d, (W // 2, y), w.upper() if pnj else w, F(FONT_B, size), sw=8)

def keyword(fr, t):
    for t0, t1, tx in kws:
        if t0 <= t < t1:
            d = ImageDraw.Draw(fr, "RGBA")
            q = min(1, (t - t0) / 0.12)
            for j, line in enumerate(tx):
                sz = int((120 if j == 0 else 76) * (0.7 + 0.3 * q))
                col = GREEN if j == 0 else (255, 255, 255)
                stroke_text(d, (W // 2, 1060 + j * 125), line, F(FONT_B, sz), fill=col, sw=10)

def badge(fr):
    d = ImageDraw.Draw(fr, "RGBA")
    rr(d, (W - 230, 120, W - 60, 190), 35, (0, 0, 0, 110))
    d.text((W - 145, 155), "PNJ", font=F(FONT_B, 40), fill=(255, 255, 255, 230), anchor="mm")

# ---------- render ----------
for (t0, t1, _) in shots:
    pass
ui_t0 = le(5); ding(ui_t0 + (le(6) - ui_t0) * 0.5)
mix = np.clip(mix, -1, 1)
with wave.open(B + "mix.wav", "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix[:int(TOTAL * SR)] * 32767).astype(np.int16).tobytes())

out = sys.argv[1] if len(sys.argv) > 1 else B + "out.mp4"
nf = int(TOTAL * FPS)
ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                       "-i", B + "mix.wav", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
                       "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
pnj_start = le(8)
for f in range(nf):
    t = f / FPS
    for (t0, t1, r) in shots:
        if t0 <= t < t1: break
    p = (t - t0) / max(1e-6, (t1 - t0))
    if r[0] == "kb":
        _, name, z0, z1, c0, c1 = r
        fr = kb(name, p, z0, z1, c0[0], c0[1], c1[0], c1[1], 1.0, t)
    elif r[0] == "ui": fr = ui_frame(t, t0, t1)
    elif r[0] == "obj": fr = obj_frame(t, t0, t1)
    else: fr = end_frame(t, t0)
    if r[0] != "end":
        if t >= pnj_start: keyword(fr, t)
        caption(fr, t, t >= pnj_start, r[0] == 'ui')
        badge(fr)
    ff.stdin.write(fr.tobytes())
ff.stdin.close(); ff.wait()
print("done", out, round(TOTAL, 2))
