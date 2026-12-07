---
name: create-by-pnj
description: >-
  "Create by PNJ" – baut Kunden-Webseiten im PNJ-Motion-Stil (wie pnj-digital.de):
  dunkle Premium-Optik, 3D-Bildkarten, die beim Scrollen schweben, einen Zylinder,
  ein schräges Raster, Ring, Karussell, Stapel und eine Spur bilden; Buchstaben
  mit Farbversatz, Leistungs-Liste mit wechselnder Formation, durchlaufende
  Riesenzeile, Browser-Vorführung des Ablaufs, Bild-Effekte zum Ausprobieren,
  Chat-Vorschau, Handy-Attrappe, Preis-Pakete, FAQ, Visitenkarte, Kontakt.
  Für jeden Betrieb anpassbar (Bau, Restaurant, Praxis, Beauty, Handwerk,
  Autohaus, Immobilien …), als Skizze für Kunden und danach als echte Seite.
  Nutze diesen Skill bei "Create by PNJ", "pnj@", "Seite im PNJ-Stil",
  "wie unsere Seite", oder wenn eine Webseite für einen Kunden entworfen werden soll.
---

# Create by PNJ

Eine Vorlage, ein Ablauf, jedes Mal gleiche Qualität. Die Vorlage
`vorlage/index.html` ist die fertige PNJ-Digital-Seite. Alle Texte, Farben und
Bilder stehen in **einem** Block `CONFIG` oben im Script. Für einen Kunden wird
nur dieser Block neu geschrieben, die Technik bleibt gleich.

## Was die Seite zeigt (Reihenfolge)

| # | Abschnitt | CONFIG | Pflicht? |
|---|---|---|---|
| 1 | **Start:** Karten schweben frei → drehender Zylinder → schräges Raster neben dem zweiten Text. Großer Titel links und rechts, Kurztext, Knöpfe, Preis-Hinweis | `hero`, `cards` | ja |
| 2 | **Leistungen:** Liste links, aktiver Eintrag mit Pfeil, Details darunter, rechts wechselt die Karten-Formation je Leistung | `services[]` (3–7) | ja |
| 3 | **Riesenzeile** läuft quer, Kartenstapel in der Mitte, Wort in (Klammern) kursiv-gold | `kinetic` | nein |
| 4 | **Ablauf:** Browser-Attrappe ändert sich mit jedem Schritt (Wunsch, Plan, Farben zum Klicken, Geräte, Online, danach) | `steps` | nein |
| 5 | **Erlebnis:** Foto mit Effekt-Reglern (Aus, Glanz, Prisma, Biegen, Stärke) | `experience` | nein |
| 6 | **Chips + Chat-Vorschau** (bei PNJ: KI-Mitarbeiter) mit optionaler Balken-Rechnung | `ki`, `ki.calc` | nein |
| 7 | **Handy** mit laufender Seite, Karten-Spur in die Tiefe | `device` | nein |
| 8 | **Projekte / Referenzen** mit Foto und Handy-Bild | `projects` | nein |
| 9 | **Chips zum Antippen** + dunkle Karte mit Ring, darunter 4 Vertrauens-Kacheln | `publish` | nein |
| 10 | **Pakete / Preise**, optional Umschalter (Zusatzleistung) | `packages`, `packages.toggle` | nein |
| 11 | **Häufige Fragen** | `faq` | nein |
| 12 | **Visitenkarte** zum Umdrehen | `card` | nein |
| 13 | **Kontakt:** Karten schweben am Rand, großer Satz, Mail-Knopf | `contact` | ja |
| 14 | Footer mit Riesen-Wortmarke, Chat-Knopf | `legal`, `footer`, `chat` | `chat` nein |

Fehlt ein Block im CONFIG (oder wird er gelöscht), verschwindet der Abschnitt
samt Technik. Nichts muss im HTML angefasst werden.

**Karten-Formationen** (Feld `form` je Leistung, sonst `data-forms` an der Sektion):
`scatter` frei · `frame` am Rand · `cylinder` Zylinder · `carousel` Karussell ·
`grid` schräges Raster · `ring` Ring · `roll` große Karte wechselt · `field` Wolke ·
`stack` Fächer · `trail` Spur in die Tiefe · `none` aus.

## Ablauf für jeden Kunden

### 1 · Kunde lesen (5 Minuten)
- Hat der Kunde eine Webseite? Dann **alle** Inhalte übernehmen: Leistungen,
  Preise, Öffnungszeiten, Ablauf, FAQ, Team, Kontakt, Impressum. Nichts weglassen.
- Marke aus seinem CSS/Logo: Hauptfarbe, Akzent, Schriften, Knopf-Stil.
- Fehlt etwas: höchstens 5 kurze Fragen (Name, Ort, Leistungen, Preise, Kontakt).

### 2 · Drehbuch wählen
In `branchen.md` die Branche suchen: zentrale Bilder für die Karten, Farbwelt,
Formation je Leistung, Text für die Riesenzeile, Wunsch in der Ablauf-Vorführung.

### 3 · Bilder
- **Karten (20–30):** echte Fotos des Kunden (nur mit seiner Erlaubnis) und
  Handy-Screenshots seiner Seite. Mischung Foto + Screenshot wirkt am besten.
  Mit `python3 karten.py <ordner-mit-fotos> <ziel>/img/karten` auf 420×560 WebP bringen.
- Fehlende Bilder fotorealistisch per KI (nie gezeichnet). Fehlt ein Bild ganz,
  zeigt die Karte automatisch einen Farbverlauf in Markenfarben.
- Für `experience` 2–3 große Querformate (≤1600 px), für `device` ein langes
  Handy-Bild (390 px breit).
- Demos und Skizzen ohne Auftrag: **erfundener Firmenname**, keine fremden Logos/Fotos.

### 4 · CONFIG schreiben
`vorlage/index.html` nach `webseiten/<kunde>/index.html` kopieren. Dann nur den
CONFIG-Block ersetzen. Farben stehen oben in `:root` (`--grund`, `--navy`,
`--gold`, `--eis`, Schriften `--serif`/`--sans`). Für helle Marken:
`--grund` hell, `--ink`/`--text` dunkel setzen.
Texte: kurz, konkret, Sie-Form, keine erfundenen Zahlen oder Kundenstimmen.

### 5 · Prüfen
```bash
cd webseiten && python3 -m http.server 8765      # im Hintergrund
node .claude/skills/create-by-pnj/test.js d <kunde>   # Desktop
node .claude/skills/create-by-pnj/test.js m <kunde>   # Handy
```
Screenshots ansehen: Karten liegen nie auf Text, kein seitlicher Überlauf,
keine Konsolenfehler (außer `/api/chat` lokal), Titel nicht abgeschnitten.

### 6 · Zeigen
- **Skizze für den Kunden:** Screenshots schicken oder als privaten Link
  veröffentlichen (nur eigene Firma, erfundene Demos oder Kunden mit Auftrag).
- **Übernahme auf seine Webseite:** Ordner `webseiten/<kunde>/` ist komplett
  (HTML, `img/`, `fonts/`) und läuft auf jedem Hosting (Netlify, Strato, IONOS …).
  Chat nur, wenn es eine `/api/chat`-Funktion gibt, sonst `chat` löschen.

## Im Chat (claude.ai) nutzen
Wenn kein Dateisystem da ist: `vorlage/index.html` lesen, CONFIG für den Kunden
schreiben und die ganze Seite als **eine** HTML-Datei ausgeben. Bilder, die der
Nutzer hochlädt, als Karten verwenden; ohne Bilder bleiben die Markenverläufe.
Externe Bild-Links laden in einer Claude-Vorschau nicht, deshalb Bilder einbetten
oder später auf dem Hosting ergänzen.

## Regeln
- Jede Seite: Desktop **und** Handy geprüft, bevor sie gezeigt wird.
- Echte Firmen: Bilder, Namen, Logos nur mit Auftrag. Ohne Auftrag erfundene Firma.
- Keine erfundenen Preise, Bewertungen, Auszeichnungen. Fehlendes als Frage melden.
- Pflicht-Links: Impressum und Datenschutz im Footer (`legal`).
