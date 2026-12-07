---
name: web-cinematic
description: >-
  Baut Webseiten im "Cinematic Scroll"-Stil: angepinnter Hero, der beim
  Scrollen wie ein Film abläuft (Bildsequenz aus KI-Video oder gezeichnete
  Canvas-Szene), 3D-Logo, das wegfliegt, diagonale Farbpanels, horizontale
  Karten-Spur, Parallaxe, Zähler und ein Objekt (z. B. LKW), das als
  Fortschrittsanzeige über die ganze Seite fährt. Nutze diesen Skill IMMER,
  wenn eine Webseite, Landingpage, Firmenseite, Portfolio oder ein Onepager
  gebaut werden soll, oder bei "web@", "Webseite mit Animation",
  "Scroll-Animation", "wie die Seite aus dem Video".
---

# web-cinematic

Jede Webseite, die du baust, soll sich anfühlen wie ein kurzer Film, der vom
Scrollen gesteuert wird. Der Besucher scrollt, und die Szene "spielt ab".

Startpunkt ist **immer** `vorlage/index.html` in diesem Ordner. Sie läuft
ohne Abhängigkeiten in einer einzigen Datei. Kopiere sie, passe sie an, baue
nicht bei null an.

## Ablauf

### 1. Brief klären (höchstens 5 Fragen, nur was fehlt)

1. Firma / Marke, Branche, ein Satz, was sie tun
2. Das **Leitmotiv**: welche Szene passt zur Branche? (siehe Tabelle unten)
3. Das **Fahr-Objekt** für die Fortschrittsleiste unten (LKW, Fahrrad,
   Flugzeug, Kaffeetasse, Paketbote …)
4. Farben (Akzent + Hintergrund) oder Logo
5. Hat der Nutzer schon KI-Bilder oder -Videos? Wenn nein: gezeichnete Szene

Wenn der Nutzer "mach einfach" sagt: eigene Annahmen treffen und sie am Ende
auflisten.

| Branche | Hero-Szene (scroll = Zeit) | Fahr-Objekt |
|---|---|---|
| Bau | Turm wächst Stockwerk für Stockwerk, Tag → Abend | Kipper-LKW |
| Café / Bäckerei | Bohne → Mühle → Tasse füllt sich | Lastenrad |
| Immobilien | Kamerafahrt von Luftbild in die Wohnung | Umzugswagen |
| Fitness | Silhouette läuft, Puls-Linie wächst | Läufer |
| Agentur / SaaS | Interface baut sich aus Einzelteilen zusammen | Cursor / Rakete |
| Logistik | Container wird beladen, Schiff legt ab | Containerschiff |
| Gastro | Zutaten fallen nacheinander auf den Teller | Kellner mit Tablett |

### 2. Szene wählen: A oder B

**A · Bildsequenz aus KI-Video (die "Wow"-Variante aus den Reels)**
So entstehen die fotorealistischen Seiten:

1. Startbild und Endbild mit einer Bild-KI erzeugen (Midjourney,
   Nano Banana, Flux, Higgsfield). Gleiche Kamera, gleiche Perspektive.
   Prompts dafür stehen in `prompt-vorlage.md`.
2. Mit einer Video-KI ein 5–8 s Übergangsvideo zwischen beiden erzeugen
   (Kling, Veo, Runway, Higgsfield: "start frame / end frame").
   Mehrere Clips hintereinander = mehrere Kapitel (Baustelle → Turm → Stadt).
3. Video in Einzelbilder zerlegen:
   ```bash
   bash .claude/skills/web-cinematic/frames.sh video.mp4 meine-seite/frames 120
   ```
   (120 Bilder, 1600 px breit, WebP; Ausgabe sagt dir die Anzahl.)
4. In `CONFIG.frames.count` die Anzahl eintragen. Fertig: der Hero spielt
   die Bilder beim Scrollen ab.

Regeln für A: 90–150 Frames, je ≤ 120 KB, insgesamt ≤ 15 MB. Mobil die
Hälfte der Frames laden (jedes zweite Bild).

**B · Gezeichnete Canvas-Szene (keine Assets nötig)**
Die Vorlage hat eine fertige Baustellen-Szene in `drawScene(t)`. `t` läuft
beim Scrollen von 0 bis 1. Für eine andere Branche nur `drawScene` neu
schreiben: Himmel, Hintergrund, Hauptobjekt, das mit `t` wächst oder sich
bewegt, Lichtwechsel über `dusk`. Immer eine Zahl einblenden, die mitzählt
(Stockwerke, Tassen, Kilometer).

### 3. Die 8 Pflicht-Effekte

Jede Seite bekommt diese Bausteine (alle sind in der Vorlage fertig):

1. **Angepinnter Hero** (`position: sticky`, 350–450 vh hoch), Szene läuft mit Scroll
2. **3D-Wortmarke** per gestapeltem `text-shadow`, fliegt beim Scrollen nach oben weg
3. **Zeilen-Reveal** für Headlines (Text gleitet aus einer Maske)
4. **Riesiger Stempel-Text** in Akzentfarbe, der seitlich driftet ("Was wir bauen")
5. **Diagonales Panel**, das per `clip-path` hereinwischt, mit **Zählern**
6. **Horizontale Spur**: angepinnte Sektion, Karten fahren seitlich vorbei
7. **Parallaxe** in den Projektbildern
8. **Fahr-Objekt** unten auf einer gestrichelten Linie = Scroll-Fortschritt,
   Räder drehen sich passend zur Strecke, am Ende eine kleine Aktion (Kipper kippt)

Dazu: weicher Nachlauf (lerp 0.12) statt Scroll-Hijacking, Navigation wird
beim Verlassen des Heros milchig-transparent.

### 4. Inhalte

- Abschnitte: Hero → Über uns + Stempel → Panel mit Zahlen → Leistungen
  (horizontal) → Projekte → Kontakt "Projekt starten" → Footer mit Riesen-Logo
- Texte kurz, konkret, deutsch (wenn nicht anders gewünscht), keine
  Platzhalter wie "Lorem ipsum". Zahlen nur, wenn der Nutzer sie liefert;
  sonst als Annahme markieren.
- Keine echten Firmen, Logos oder Personen nachbauen. Fremde Seiten dienen
  nur als Stil-Inspiration.

### 5. Prüfen, bevor du es zeigst

Mit Playwright 8–10 Screenshots über die Scroll-Strecke machen und
ansehen (Skript-Muster unten). Prüfen:

- [ ] keine Konsolenfehler
- [ ] Text auf jedem Hintergrund lesbar (sonst Verlauf/Schatten dahinter)
- [ ] Mobil 390 × 844: nichts läuft seitlich raus, Spur funktioniert
- [ ] `prefers-reduced-motion`: Inhalte sichtbar ohne Animation
- [ ] Bilder/Frames vorgeladen, kein Flackern
- [ ] Formular ist als Demo gekennzeichnet oder an echtes Ziel angebunden

```js
// Screenshot-Muster
const { chromium } = require('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 760 } });
await p.goto('file:///PFAD/index.html');
const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
for (const f of [0,.06,.14,.22,.32,.42,.55,.7,.85,1]) {
  await p.evaluate(y => scrollTo(0, y), Math.round(H * f)); await p.waitForTimeout(1500);
  await p.screenshot({ path: `s${f}.png` });
}
```

### 6. Ausliefern

- Seite als Artifact veröffentlichen, damit der Nutzer sie sofort sieht,
  und die Dateien im Repo ablegen.
- Kurz sagen: was angenommen wurde, welche Szene (A oder B), wie man mit
  echten KI-Videos auf Variante A umsteigt.

## Wenn mehr gebraucht wird

Für sehr komplexe Seiten (viele Kapitel, Text-Splitting pro Buchstabe,
SVG-Pfade, auf denen das Objekt fährt) GSAP + ScrollTrigger + Lenis per CDN
einbinden. Sie sind seit 2025 kostenlos. Die Vorlage kommt ohne aus, damit
sie überall läuft.
