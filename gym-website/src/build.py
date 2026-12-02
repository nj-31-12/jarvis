"""Baut die Unterseiten aus index.html (Kopf, Header, Footer) + src/*.main.html.
Aufruf:  python3 src/build.py   (im Ordner gym-website)"""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
index = (root / "index.html").read_text(encoding="utf-8")
head, rest = index.split('<main id="main">', 1)
footer = rest.split("</main>", 1)[1]
head = re.sub(r'\s*<script type="application/ld\+json">.*?</script>', "", head, flags=re.S)
pages = {
    "kurse": ("Kursplan – AURA Studio für Kraft & Balance", "Kursplan mit 14 Kursen: Pilates, Medical Yoga, Zirkel, Cardio Dance und mehr. Plätze online reservieren."),
    "preise": ("Preise & Tarife – AURA Studio für Kraft & Balance", "Transparente Tarife ab 44 € im Monat. Tarifrechner, Leistungsvergleich und alle Extras auf einen Blick."),
    "probetraining": ("Kostenloses Probetraining – AURA Studio", "Kostenloses Probetraining in Aalen online buchen: Gespräch, Körperanalyse, Zirkel und Kurs in 60 Minuten."),
}
for name, (title, desc) in pages.items():
    h = re.sub(r"<title>.*?</title>", f"<title>{title}</title>", head)
    h = re.sub(r'(<meta name="description" content=")[^"]*', r"\g<1>" + desc, h)
    body = (root / "src" / f"{name}.main.html").read_text(encoding="utf-8")
    (root / f"{name}.html").write_text(h + '<main id="main">\n' + body + "  </main>" + footer, encoding="utf-8")
    print("gebaut:", name + ".html")
