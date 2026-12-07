---
name: web-cinematic
description: >-
  Baut jede Art von Webseite (Firma, Handwerk, Restaurant, Praxis, Immobilien,
  Agentur, Shop, Portfolio, Event, Verein) im "Cinematic Scroll"-Stil des
  Referenz-Videos, mit fotorealistischen Bildern: Logo-Foto zerbricht,
  Kamerafahrt durch Foto-Kapitel, Firmenname hinter einem wachsenden Gebäude,
  Flug durch einen Buchstaben, Fahrzeug fährt ein und kippt Ladung ab, die das
  Stempel-Wort baut, schräge Panels mit einem durchsichtigen Haus, das sich
  selbst baut, Material mit Herkunft, Projekt-Collage, Kontakt. Nutze diesen
  Skill IMMER, wenn eine Webseite, Landingpage oder ein Onepager gebaut werden
  soll, bei "web@", "Webseite mit Animation" oder "wie die Seite aus dem Video".
  Zweiter Stil (Standard für neue Seiten): "Motion-Karten" mit 3D-Bildkarten,
  die beim Scrollen Zylinder, Raster, Ring, Karussell, Stapel und Spur bilden,
  Chroma-Schrift, Editor-Vorführung, WebGL-Verzerrung, KI-Chat und Preis-Karten.
---

# web-cinematic

Jede Seite läuft beim Scrollen ab wie das Referenz-Video. Bilder sind immer
fotorealistisch (Kundenfotos oder KI), nie gezeichnet. Einzige Ausnahme:
die Strichzeichnung des durchsichtigen Gebäudes in den Panels, wie im Video.

**Zwei Stile, beide CONFIG-gesteuert:**

| Stil | Vorlage | Wann |
|---|---|---|
| **Motion-Karten** (Standard ab jetzt) | `vorlage-motion/index.html` | Dienstleister, Agenturen, Praxen, Software, alles mit vielen Leistungen und Preisen. Beispiel: `webseiten/pnj-digital/` |
| **Cinematic Film** | `vorlage/index.html` | Wenn der Kunde eine Erlebnis-Seite mit Kamerafahrt, Fahrzeug und Stempel-Wort will (Premium) |

Startpunkt für den Film-Stil ist `vorlage/index.html`. Das ist eine Engine: alle
Inhalte stehen im Block `CONFIG`. Fertige Beispiele: `webseiten/korvan/`
(Bau), `webseiten/salvia/` (Wellness-Demo) und `webseiten/wedelhochzwei/`
(echter Kunde mit Auftrag: Kundenfotos, Shop mit Partner-Links, Terminbuchung).

## Stil „Motion-Karten“ (Referenz-Video 2, `vorlage-motion/`)

Analyse des Videos (Shop-Seite mit 3D-Bildkarten), alles in der Vorlage umgesetzt:

| Video | In der Vorlage | CONFIG / Markup |
|---|---|---|
| Karten schweben frei, folgen der Maus, großer Titel links und rechts | Hero mit `scatter`, Titel gehen beim Scrollen auseinander | `hero` |
| Karten schließen sich zu drehendem Zylinder, dann schräges Raster neben Text | `cylinder` → `grid@left`, zweiter Hero-Text mit Chips | `hero.second` |
| Liste „Carousels / Rings / Grids …“, aktiver Eintrag mit Pfeil, Formation wechselt | Leistungen: jede Leistung eine eigene Formation | `services[].form` |
| Riesige Zeile läuft quer, Kartenstapel in der Mitte, Wort in Klammern kursiv | Kinetik-Zeile, `(Wort)` wird kursiv-gold | `kinetic` |
| Buchstaben kommen unscharf mit Rot/Blau-Versatz | Klasse `.chroma` (automatisch bei Titeln) | `chroma("Text")` |
| Editor-Fenster, das sich mit den Schritten ändert | Browser-Attrappe: Kundenwunsch, Plan, Farben zum Klicken, Test-Link, Schloss + Online | `steps` |
| Bild mit Effekt-Reglern (Aus, Glanz, Prisma, Biegen, Stärke) | WebGL-Verzerrung, Maus steuert den Effekt, Bildwahl | `experience` |
| KI/„MCP“-Bereich mit Chips und Chat | KI-Aufgaben als Chips, Chat tippt die Punkte vor | `ki.tasks` |
| Handy mit laufender Seite, Karten als Spur in die Tiefe | Handy-Attrappe scrollt ein langes Bild, `trail` | `device` |
| „Einmal bauen → überall“ Chips + dunkle Karte mit Ring | Veröffentlichungs-Chips + Mini-Ring „Online“ | `publish` |
| Preis-Karten mit Umschalter, FAQ-Akkordeon | Pakete mit Umschalter (+ Zusatzleistung), FAQ | `packages`, `faq` |
| Schluss: Karten schweben, großer Satz, dunkler Footer mit Riesen-Logo | `frame` (Mitte frei), Footer mit Wortmarke, Chat-Knopf | `contact`, `chat` |

**Formationen** (`data-forms` an jeder Sektion, mehrere mit Komma, `@left/@right/@center`):
`scatter`, `frame`, `cylinder`, `carousel`, `grid`, `ring`, `roll`, `field`, `stack`, `trail`, `none`.
Eine Formation hält über die ganze Sektion; bei mehreren teilt sich die Sektion.
Neben Text werden Formationen automatisch kleiner (`GS`). Am Handy: 18 Karten, alles mittig.

**Karten-Bilder** (`cards`, 420×560 WebP, 20–30 Stück): Fotos des Kunden und
Handy-Screenshots seiner Seiten/Projekte. Mischung aus Foto und Screenshot wirkt wie im Video.

**Arbeitsweise (so arbeiten wir ab jetzt, schnell):**
1. Webseite des Kunden lesen: **alle** Inhalte übernehmen (Leistungen, Preise, Ablauf, FAQ, Rechtliches, Chat). Nichts weglassen.
2. Marke übernehmen: Farben, Schriften, Knopf-Stil, Easing aus seinem CSS (bei PNJ: Navy/Gold/Eis, Didot/Avenir → Playfair/Jost lokal).
3. `vorlage-motion/index.html` nach `webseiten/<name>/` kopieren, CONFIG füllen, Bilder nach `img/` und `img/karten/`.
4. Prüfen: `python3 -m http.server 8765` im Ordner `webseiten/` starten, dann `node .claude/skills/web-cinematic/motion-test.js d|m <name>` (WebGL braucht http). Keine Überlappung von Karten und Text, kein seitlicher Überlauf.
5. Beispielprojekte: nur eigene Demos (erfundene Firmen) oder Kunden mit Zustimmung.

## Die Choreografie des Film-Stils (fest, so wie im Video)

| Scroll | Was passiert | CONFIG |
|---|---|---|
| 0–13 % | Logo-Foto zerbricht von rechts nach links, Staub, darunter die Baustelle | `film.logo`, `film.site`, `film.breakZone` |
| 13–37 % | Kamerafahrt, Überblendung ins Luftbild, Kapitel-Texte | `film.aerial`, `film.captions` |
| 37–50 % | Turm wächst von unten nach oben, Firmenname steht **hinter** dem Turm | `film.depth.bg`, `.fg` (freigestellt), `.word` |
| 50–60 % | Kamera fliegt durch einen Buchstaben, weiß, dann Straße | `film.depth.flyLetter`, `film.street` |
| 60–72 % | Fahrzeug fährt ein und hält | `mover` |
| 72–83 % | Weißes Panel wischt von links herein, Foto rechts, dann alles weiß mit Blattschatten | `film.wipe` |
| 83–100 % | Fahrzeug kippt, Ladung fällt auf einen Haufen, fliegt hoch und baut das Stempel-Wort in Ziegeltextur | `film.cargo`, `film.stamp` |
| danach | Schräge orange/weiße Panels fahren seitlich, das Fahrzeug fährt mit. Durchsichtiges Haus baut sich Etage für Etage (ohne Menschen), Materialien mit Herkunft fliegen ein, Zahlen zählen hoch | `panels` |
| danach | Schräge Projekt-Collage fliegt herein, Fahrzeug fährt hinaus | `projects` |
| optional | **Shop:** Bestseller je Partner mit Tabs, Partner-Box mit Code zum Kopieren, Karten fliegen schräg herein, Kauf über die Partner-/Affiliate-Links des Kunden | `shop` |
| optional | **Terminbuchung:** Bereich → Behandlung (Dauer, Preis) → Wunschtag → Tageszeit → Daten. Zusammenfassung läuft mit, Anfrage geht als fertige E-Mail an die richtige Praxis | `booking` |
| Ende | Kontakt mit Foto, Formular (per E-Mail an `sendTo`), Riesen-Schriftzug, Impressum/Datenschutz-Links | `contact`, `legal` |

Für andere Branchen bleibt die Choreografie, nur die Motive wechseln
(`branchen.md`): Bäckerei = Mehl-Buchstaben zerbrechen, Lastenrad kippt
Brötchen, die "Was wir backen" bilden; Autohaus = Abschleppwagen lädt
Reifen ab; Agentur = Rakete wirft Pixel-Würfel ab.

## Andere Nische: so wird übertragen (Beispiel Wellness, `webseiten/salvia/`)

Gibt der Nutzer eine echte Seite als Vorbild (z. B. ein Kosmetik- und
Naturheilstudio), dann nur **Nische, Leistungen und Stimmung** übernehmen.
Name, Logo, Fotos, Texte und Personen der echten Firma bleiben draußen, außer
sie beauftragt die Seite selbst. Die Demo bekommt einen erfundenen Namen.

| Video (Bau) | Wellness (SALVIA) | Regel dahinter |
|---|---|---|
| Beton-Buchstaben zerbrechen und fallen | Salzkristall-Buchstaben im Lavendel, Splitter **schweben nach oben** (`breakStyle: "drift"`) | Material der Branche, Bewegung passend zur Stimmung |
| Baustelle → Luftbild | Behandlungsraum → Hände mit Öl | Anfang → Arbeit |
| Turm wächst, Name dahinter | Ölflasche wächst vor einem Lavendelfeld | Ein Leitobjekt, hochkant, freigestellt |
| Kipper-LKW | Lastenrad mit Lavendelkiste (ohne Mulde, Ladung fällt aus der Kiste vorn) | Fahrzeug, das die Firma wirklich hätte |
| Ziegel bauen "Was wir bauen" | Rosenblätter bauen "Was wir pflegen" in Rosentextur | Ladung = Rohstoff der Branche |
| Haus baut sich selbst (`iso`) | Foto-Panels + `steps` (Ablauf des Besuchs) | `iso` nur bei Gebäuden |
| Materialien mit Herkunft | Zutaten mit Herkunft (Lavendel/Provence, Rose/Bulgarien …) | Herkunft nur echt oder als Beispiel markiert |
| Kontakt "Projekt starten" | "Termin buchen" | Ziel-Handlung der Branche |

## CONFIG-Schalter für andere Nischen

| Schalter | Wirkung | Beispiel |
|---|---|---|
| `fonts: {css, display, wide, text}` | Google-Fonts-Link und Schriften | Cormorant Garamond + Jost |
| `fonts.wideStretch / wideWeight / wideCase` | Breite Titel abschalten für Serifen | `"100%"`, `600`, `"none"` |
| `colors.stampEdge` | Kantenfarbe der Stempel-Schrift | `#b77f8a` |
| `film.breakStyle` | `"fall"` (Bruch, Staub) oder `"drift"` (Splitter schweben weich nach oben) | Bau: fall, Wellness: drift |
| `film.breakZone` | senkrechter Bereich des Logos, der zerbricht (Anteil der Höhe) | `[.3, .8]` |
| `mover.chassis` allein (ohne `bed`) | Fahrzeug ohne Kippmulde, Ladung fällt einfach heraus | Lastenrad, Roller |
| `mover.lip: [x, y]` | Stelle, an der die Ladung herausfällt (Anteil der Bildgröße) | `[.62, .3]` |
| `mover.pile` | Haufen hinter (`-1`) oder vor (`1`) dem Fahrzeug | `1` |
| `mover.width` | Größe des Fahrzeugs | `"clamp(160px,22vw,330px)"` |
| Icons im Wipe | `home`, `office`, `public`, `leaf`, `drop`, `hands`, `sparkle` | |

Das Stempel-Wort verkleinert sich selbst, wenn es zu lang für die Breite ist.


## Shop und Terminbuchung (echte Kunden)

**Shop (`shop`)** für Firmen, die über Partner/Affiliate verkaufen:
- Nur die **eigenen** Partner-Links und Codes des Kunden verwenden (von seiner Seite übernehmen, z. B. `/onlineshops/`). Nie eigene Links erfinden.
- Bestseller: echte Produktnamen der Hersteller (recherchieren, im Zweifel weglassen). **Keine erfundenen Preise**: Preis und Verfügbarkeit stehen im Partner-Shop.
- Produktbilder ohne Herstellerfotos: KI-Symbolbilder ohne Etikett und ohne Logo (Prompt in `prompt-vorlage.md`), im Hinweis als "Symbolbilder" kennzeichnen.
- Pflicht: Hinweis auf Provision (`disclose`), Links mit `rel="sponsored"` (macht die Engine).
- Texte ohne Heilversprechen (HWG): Duft, Pflege, Anwendung beschreiben, nicht "heilt", "wirkt gegen".

**Terminbuchung (`booking`)** ohne Server: Die Anfrage wird als fertige E-Mail an die Adresse des gewählten Bereichs vorbereitet, Telefonnummer daneben. Echte Preise und Dauern von der Kundenseite übernehmen. Keine Öffnungszeiten erfinden: dann Tageszeiten (Vormittag, Mittag, Nachmittag, Abend) als Wunschzeit. Stornoregel des Kunden als Pflicht-Häkchen. Für echte Online-Kalender später ein Buchungstool des Kunden verlinken.

**Kunde mit Auftrag:** `kundenbilder.py --erlaubnis` holt seine Fotos, `bilder.py frei` stellt Objekte frei (bei grauem Hintergrund Maske über Farbsättigung, siehe `webseiten/wedelhochzwei`). Seiten echter Firmen nicht als Artifact veröffentlichen, bevor der Kunde sie abgenommen hat; zum Zeigen Screenshots schicken.

## Ablauf

### 1 · Brief (höchstens 5 Fragen, nur was fehlt)

1. Name, Branche, Ort, was sie tun, für wen
2. Bestehende Webseite des Kunden? Wenn ja: Hat der Kunde erlaubt, seine Bilder zu nutzen?
3. Farben / Logo
4. Leistungen (3–5), echte Zahlen, Referenzprojekte
5. Kontakt: Telefon, Mail, Formularfelder

### 2 · Bilder besorgen, in dieser Reihenfolge

**a) Bilder des Kunden (beste Wahl, wenn er zustimmt).**
Hat der Kunde eine Webseite und erlaubt die Nutzung:
```bash
python3 .claude/skills/web-cinematic/kundenbilder.py https://www.kunde.de webseiten/<name>/img/kunde --erlaubnis --seiten /projekte /leistungen
```
Ohne Erlaubnis keine Bilder von fremden Firmenseiten holen, auch nicht "nur
als Beispiel". Logos, Markennamen und Fotos echter Firmen werden nie ohne
deren Auftrag verwendet und nie veröffentlicht. Für Demos immer eine
erfundene Firma.

**b) Lücken mit KI füllen** (fotorealistisch). Werkzeuge in dieser Reihenfolge:
Figma `generate_image` (bewährt; `create_new_file` + `create_session`, dann
`image.url` mit `curl -fL` laden, Link gilt 7 Tage, kostet Figma-KI-Credits)
→ Hugging Face Spaces (oft nur mit HF-Token) → Canva `generate-image`
→ Platzhalter + Prompts an den Nutzer.

Benötigte Bilder (Prompts in `prompt-vorlage.md`):

| Datei | Inhalt | Format |
|---|---|---|
| logo | Firmenname als riesige 3D-Buchstaben aus Branchen-Material in der Szene | 16:9 |
| site | Ort im Rohzustand / Arbeit beginnt | 16:9 |
| aerial | Luftbild, Arbeit im Gange, Dämmerung | 16:9 |
| depth.bg | Weite Szene **mit leerer Mitte** | 16:9 |
| depth.fg | Hauptobjekt (Turm, Torte, Auto …) freigestellt, hochkant | 9:16, weißer Grund |
| street | Straße / Ort mit Menschen, blaue Stunde | 16:9 |
| wipe.img | Eingang / Schaufenster, warmes Licht | 4:3 |
| wipe.leaves | Blattschatten auf weißer Wand | 16:9 |
| mover | Fahrzeug exakt seitlich, nach rechts, weißer Grund | 2:1 |
| cargo | ein Stück Ladung (Ziegel, Brötchen …), weißer Grund | 1:1 |
| stamp.texture | Oberflächen-Textur für das Stempel-Wort | 2:1 |
| Materialien | 4–5 Stoffe einzeln, weißer Grund | 1:1 |
| Panels/Projekte | 4–6 Fotos | 4:3 |
| contact | Gebäude/Objekt hochkant | 3:4 |

**c) Aufbereiten:**
```bash
B=.claude/skills/web-cinematic/bilder.py
python3 $B frei roh.png img/objekt.webp      # Freistellen (weißer Grund → transparent)
python3 $B webp img                          # alles nach WebP
```
Fahrzeug zum Kippen in Fahrgestell + Mulde teilen: Polygon der Mulde
bestimmen (Anteile der Bildgröße), mit PIL zwei gleich große Bilder
erzeugen (`lkw-fahrgestell.webp`, `lkw-mulde.webp`), Drehpunkt hinten
unten an der Mulde (`transform-origin` in `.truck .bed`). Ohne Mulde
fällt die Ladung einfach hinten heraus.

Jedes Bild ansehen. Falsche Schrift, verzerrte Hände, Fantasie-Technik: neu erzeugen.

### 3 · CONFIG füllen

`vorlage/index.html` nach `webseiten/<name>/index.html` kopieren, Bilder nach
`webseiten/<name>/img/`. Dann `CONFIG` füllen. Texte kurz, konkret, in der
Sprache des Kunden. Zahlen nur echte, sonst als Annahme melden. Keine
erfundenen Kundenstimmen. Panel-Typen frei kombinieren: `stats`, `img`,
`iso` (`tower` | `house`), `steps`, `materials`.

### 4 · Prüfen

Playwright: Desktop 1280×760 und iPhone 13. Scroll-Punkte im Film:
0, .05, .09, .2, .3, .42, .47, .53, .57, .66, .75, .81, .86, .9, .94, .975, 1
(Anteil der Film-Höhe), dann 4 Punkte in den Panels, 2 in den Projekten, Ende.
Ansehen und prüfen:
- [ ] keine Konsolenfehler, `scrollWidth == innerWidth`
- [ ] Abriss zeigt Bruchstücke nur im Schriftzug, darunter das nächste Foto
- [ ] Wort steht hinter dem Turm, Flug landet weiß, dann Straße
- [ ] Ladung bildet das Wort, danach Textur-Schrift sichtbar und nicht abgeschnitten
- [ ] Panels bewegen sich, Haus zeichnet sich, Materialien fliegen ein
- [ ] Handy: Logo ganz sichtbar, Texte nicht abgeschnitten

### 5 · Ausliefern

- `webseiten/<name>/` committen.
- Nur erfundene Firmen oder Kunden mit Auftrag als Artifact veröffentlichen
  (`publish_files`, index.html + alle `img/...`). Seiten mit Marke oder
  Bildern einer echten Firma ohne deren Auftrag nicht veröffentlichen.
- Kurz sagen: Annahmen, Bildquellen, was der Kunde noch liefern muss.
