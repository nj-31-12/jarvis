---
name: web-cinematic
description: >-
  Baut jede Art von Webseite (Firma, Handwerk, Restaurant, Praxis, Immobilien,
  Agentur, Shop, Portfolio, Event, Verein) im "Cinematic Scroll"-Stil mit
  fotorealistischen KI-Bildern: Hero, der beim Scrollen wie ein Film durch
  Foto-Kapitel fährt, diagonales Farbpanel mit Zählern, horizontale
  Bild-Karten, Parallaxe und ein freigestelltes Objekt, das als
  Fortschrittsanzeige unten mitfährt. Nutze diesen Skill IMMER, wenn eine
  Webseite, Landingpage oder ein Onepager gebaut werden soll, bei "web@",
  "Webseite mit Animation", "Scroll-Animation" oder "wie die Seite aus dem Video".
---

# web-cinematic

Jede Seite fühlt sich an wie ein kurzer Werbefilm, den der Besucher mit dem
Scrollen abspielt. Bilder sind **immer fotorealistisch**, nie gezeichnet,
nie Clipart.

Startpunkt ist **immer** `vorlage/index.html`. Das ist eine Engine: alle
Inhalte stehen im Block `CONFIG`, die Abschnitte werden daraus gebaut. Für
eine neue Seite änderst du nur `CONFIG` und legst Bilder in `img/`.
Fertiges Beispiel: `webseiten/korvan/` im Repo (Baufirma).

## Ablauf

### 1 · Brief (höchstens 5 Fragen, nur was fehlt)

1. Name, Branche, Ort, ein Satz, was sie tun, und für wen
2. Farben oder Logo (sonst aus `branchen.md` nehmen)
3. Leistungen / Produkte (3–5) und echte Zahlen, falls vorhanden
4. Kontakt: Telefon, Mail, was im Formular gefragt wird
5. Eigene Fotos vorhanden? Wenn ja: die nehmen, nur Lücken generieren

Sagt der Nutzer "mach einfach": Annahmen treffen, am Ende auflisten.

### 2 · Drehbuch schreiben

Schlag die Branche in `branchen.md` nach und lege fest:

- **Hero-Kapitel (4–5 Fotos)**: eine Geschichte von Anfang bis Ergebnis.
  Kapitel 1 ist die Marke selbst als Foto (Name als großes Objekt in der
  Szene, z. B. Beton-Buchstaben, Neon-Schild, Holzschild, Latte-Art).
  Danach: Rohzustand → Arbeit → Ergebnis → Menschen, die es nutzen.
- **Fahr-Objekt**: ein Fahrzeug oder Gegenstand der Branche, seitlich,
  später freigestellt (LKW, Lastenrad, Roller, Tablett, Koffer, Rakete).
- **Stempel-Wort** in Akzentfarbe ("Was wir bauen", "Was wir kochen").
- 4 Leistungs-Bilder, 4 Projekt-/Referenzbilder, 1 Hochformat-Bild für Kontakt.

### 3 · Bilder erzeugen (fotorealistisch)

Nimm das erste Werkzeug, das in der Sitzung funktioniert:

1. **Figma** `generate_image` (bewährt, 1536 px, gpt-image): erst
   `create_new_file` + `create_session`, dann pro Bild ein Aufruf, danach
   die `image.url` mit `curl -fL` herunterladen (Link gilt 7 Tage).
   Kostet Figma-KI-Credits.
2. Hugging Face Spaces (FLUX Krea, Qwen-Image) über `dynamic_space` oder
   direkt per Gradio-API. Braucht oft ein HF-Token (Gratis-Kontingent klein).
   Prüfe das Ergebnis: reines Rauschen = kaputt, nicht verwenden.
3. Canva `generate-image`.
4. Nichts geht: Seite mit Platzhaltern bauen (die Engine zeigt sie
   automatisch) und dem Nutzer die fertigen Prompts aus `prompt-vorlage.md`
   geben, damit er die Bilder selbst erzeugt (Midjourney, ChatGPT, Higgsfield).

**Prompt-Formel** (immer englisch, immer alle Teile):

```
Photorealistic cinematic [Einstellung: wide shot / aerial / street-level / close-up]
of [Motiv mit Details], [Ort und Umgebung], [Licht + Tageszeit],
[Farbstimmung passend zur Akzentfarbe], centered composition,
[architectural / food / product / portrait] photography, high detail
```

Regeln:
- Hero-Kapitel alle im Querformat 16:9 (2048×1152 anfragen), gleiche
  Kamerahöhe, Tageszeit wandert über die Kapitel (Morgen → Abend wirkt filmisch).
- Markenname in einem Bild: in Anführungszeichen in den Prompt schreiben
  und danach prüfen, ob er richtig geschrieben ist.
- Fahr-Objekt: `exact side view, facing right, isolated on a pure white
  background, no shadow, no ground`. Danach freistellen:
  `python3 .claude/skills/web-cinematic/bilder.py frei roh.png img/objekt.webp`
- Alles nach WebP: `python3 .claude/skills/web-cinematic/bilder.py webp img`
- Jedes Bild ansehen. Verzerrte Hände, falsche Schrift oder
  Fantasie-Architektur: neu erzeugen.
- Keine echten Firmen, Logos, Marken oder erkennbaren Personen.

**4K:** Die Bild-KIs liefern meist 1–2K. Für echtes 4K einen Upscaler
nehmen (Topaz, Magnific, Krea Enhance, HF-Space "Photo-Mate"), dann mit
`bilder.py webp` auf max. 2560 px für das Web verkleinern. Mehr als
2560 px bringt im Browser nichts außer Ladezeit.

### 4 · Optional: echtes Video statt Foto-Kapitel

So entstehen die Reels-Seiten mit fließenden Übergängen:
1. Je zwei Hero-Bilder als Start- und Endbild in eine Video-KI geben
   (Kling, Veo, Runway, Higgsfield, HF-Space `mcp-tools/wan-2-2-first-last-frame`).
2. Clips aneinanderhängen, dann zerlegen:
   `bash .claude/skills/web-cinematic/frames.sh film.mp4 webseite/frames 150`
3. In `CONFIG.hero.frames.count` die Anzahl eintragen. Die Kapitel-Texte
   bleiben, nur die Bilder werden durch die Sequenz ersetzt.

### 5 · CONFIG füllen

Kopiere `vorlage/index.html` nach `webseiten/<name>/index.html`, Bilder nach
`webseiten/<name>/img/`. Dann in `CONFIG`: brand, colors, nav, hero.chapters
(Text je Kapitel: kicker, 2–3 kurze Titelzeilen, ein Satz), intro, panel,
services, projects, contact, mover, footer.

Texte: kurz, konkret, in der Sprache des Kunden. Zahlen nur, wenn der Kunde
sie liefert, sonst als Annahme melden. Keine erfundenen Kundenstimmen.
Schriften: Display + Text aus Google Fonts passend zur Branche
(`branchen.md`), im `<link>` und in `--display`/`--font` tauschen.

Abschnitte dürfen wegfallen oder sich wiederholen, aber der Hero, das
diagonale Panel, die horizontale Spur und das Fahr-Objekt bleiben. Das ist
der Stil.

### 6 · Prüfen

Playwright, Desktop 1280×760 **und** iPhone 13, je ~12 Screenshots über die
Scroll-Strecke, ansehen:
- [ ] keine Konsolenfehler, `scrollWidth == innerWidth` (nichts ragt raus)
- [ ] Text auf jedem Foto lesbar
- [ ] Logo-Kapitel auf dem Handy ganz sichtbar (sonst `fit: "contain"`)
- [ ] Fahr-Objekt sauber freigestellt, kein weißer Rand
- [ ] Bilder zusammen < 5 MB (Sequenz < 15 MB)

```js
const { chromium, devices } = require('playwright');
for (const opts of [{ viewport: { width: 1280, height: 760 } }, devices['iPhone 13']]) {
  const p = await (await b.newContext(opts)).newPage();
  await p.goto('file:///PFAD/index.html');
  const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (const f of [0,.05,.1,.16,.22,.3,.38,.5,.6,.7,.85,1]) {
    await p.evaluate(y => scrollTo(0, y), Math.round(H * f)); await p.waitForTimeout(1400);
    await p.screenshot({ path: `s-${f}.png` });
  }
}
```

### 7 · Ausliefern

- Ordner `webseiten/<name>/` committen.
- Als Artifact veröffentlichen mit `publish_files` (index.html + alle
  Bilder mit ihrem Pfad `img/...`), Link an den Nutzer.
- Kurz sagen: welche Annahmen, welches Bild-Werkzeug, wie man auf echte
  Videos (Schritt 4) oder 4K-Bilder umsteigt.
