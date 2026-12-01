# Soluna – Café & Restaurant (Webseite)

Statische One-Page-Webseite für Soluna, Daimlerstraße 4, 63741 Aschaffenburg.
Kein Build nötig: `index.html` und den Ordner `img/` auf einen beliebigen Webspace hochladen.

## Animationen
- Preloader mit gezeichnetem Sonne/Mond-Logo und aufgehendem Vorhang
- Hero mit 3D-Buchstaben, Ken-Burns-Zoom, Parallax und interaktivem Goldstaub (Canvas)
- Tag/Nacht-Schalter (Sol/Luna), ab 18 Uhr automatisch Nachtmodus
- Wort-für-Wort-Text beim Scrollen, Bild-Reveals per Clip-Path, rotierender Stempel
- Gestapelte Sticky-Karten, horizontale Scroll-Galerie, 3D-Tilt-Karten mit Glanz
- Magnetische Buttons, eigener Cursor, Zähler, Lightbox, Filter-Tabs
- `prefers-reduced-motion` wird respektiert

## Vor dem Livegang (Checkliste)
- [ ] `impressum.html` und `datenschutz.html`: alle gelb markierten Stellen ausfüllen, Datenschutz prüfen lassen
- [ ] Öffnungszeiten, Ruhetage und Telefonnummer eintragen (Seite + `RES` im Skript)
- [ ] Reservierungs-Empfänger einrichten (siehe unten)
- [ ] Bildrechte klären: einige Fotos stammen von Gästen auf Google Maps
- [ ] Domain eintragen: `www.soluna-aschaffenburg.de` ist ein Platzhalter in `index.html` (canonical, og:image), `robots.txt` und `sitemap.xml`
- [ ] Nach dem Hochladen: Seite in der Google Search Console anmelden und Website-Link im Google-Unternehmensprofil eintragen

## Dateien
| Datei | Zweck |
|---|---|
| `index.html` | die Webseite (CSS und JS eingebettet) |
| `img/` | Fotos als JPG (Fallback) und WebP in 720 px und voller Größe |
| `fonts/` | Schriften lokal gehostet (keine Verbindung zu Google, DSGVO) |
| `impressum.html`, `datenschutz.html` | Vorlagen der Pflichtseiten |
| `404.html` | Fehlerseite |
| `favicon.*`, `apple-touch-icon.png`, `icon-512.png`, `site.webmanifest` | Icons für Browser und Handy-Startbildschirm |
| `robots.txt`, `sitemap.xml` | für Suchmaschinen |
| `.htaccess` | Caching, Komprimierung, 404 und Sicherheits-Header auf Apache-Webspace |
| `tests/run.js` | automatische Tests |

## Tests
```
npm install
npx playwright install chromium   # einmalig
npm test
```
Geprüft werden (76 Tests): kein seitliches Scrollen und keine Fehler auf 8 Bildschirmbreiten von 320 bis 1920 px,
alle Bilder und Dateien vorhanden, Barrierefreiheit nach WCAG 2.1 AA mit axe im Tag- und Nachtmodus,
die komplette Reservierung (Pflichtfelder, E-Mail, große Gruppen, vergangene Uhrzeiten, Versand, Serverfehler),
Tastaturbedienung, Handy-Menü, Betrieb ohne JavaScript, reduzierte Bewegung, Unterseiten, 404 und SEO-Grundlagen.

Lighthouse (lokal gemessen): Performance 99, Barrierefreiheit 100, Best Practices 100, SEO 100.

## Online-Tischreservierung einrichten
Im Skript von `index.html` steht oben bei der Reservierung das Objekt `RES`:
- `endpoint`: Adresse eines Formular-Dienstes, der die Anfrage als E-Mail ans Café schickt
  (z. B. Formspree oder Web3Forms, beide haben einen kostenlosen Tarif). Für Web3Forms zusätzlich `accessKey`.
- `email`: Ersatzweise öffnet sich das E-Mail-Programm des Gastes mit fertig ausgefülltem Text.
- `first`, `last`, `step`: erste und letzte Reservierungszeit und der Takt (Standard 09:00–21:00, alle 30 Min.). **Bitte an die echten Öffnungszeiten anpassen.**
- `closedDays`: Ruhetage, z. B. `[1]` für Montag.
- `maxPersons`: ab wann Gäste lieber anrufen sollen.

Solange nichts eingetragen ist, läuft das Formular im Vorschau-Modus und sendet nichts.
Reservierungen sind Anfragen: Das Café bestätigt sie per Mail oder Telefon.
