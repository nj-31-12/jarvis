# Soluna – Café & Restaurant (Webseite)

Statische One-Page-Webseite für Soluna, Daimlerstraße 4, 63741 Aschaffenburg.
Kein Build nötig: `index.html` und den Ordner `img/` auf einen beliebigen Webspace hochladen.

## Echte Fotos und Film
- `video/rundgang.mp4` (2 MB, ohne Ton): Film durch das Café. Läuft am Handy als Hintergrund im Startbild und auf allen Geräten im Bogen-Rahmen im Bereich „Ambiente“. Er wird erst geladen, wenn er sichtbar ist. Bei „Datensparen“ oder „reduzierter Bewegung“ startet er nicht automatisch.
- Innenfotos: `innen-olivenbaum`, `bar`, `soluna-schild`, `bogen-nischen`, `innen-fenster`.

## Inhalte aus Instagram (@soluna.ab)
Aus der Bildschirmaufnahme übernommen: Stulle der Woche (Mo–Sa), Serpme Delux für 2, Frühstücksteller, Sucuk Toast, Triple Choc Cookies, Vitrine, Q&A-Antworten (Angebot, Verlobungen/Events, Eventservice mit Matcha-, Coffee- und Cocktail-Bar, @events.soluna). Bilder: `img/woche-*`, `serpme-delux`, `fruehstuecksteller`, `triple-choc-cookies`, `vitrine-torten`, `terrasse-abend`.
Bitte prüfen: Belag der Stullen (aus den Fotos abgelesen) und der Freitag (im Reel nicht zu sehen, als „Überraschung“ gesetzt).

## Extra 2: Soluna Card (Kundengewinnung)
Bereich `#card`: 3D-Karte zum Neigen, Umdrehen (Tippen) und Wischen zwischen zwei Karten.
- **Soluna Club:** Gäste melden sich mit Name, E-Mail und optional Geburtstag an und bekommen sofort eine Mitgliedsnummer. Das Café baut damit eine eigene Kundenliste auf (Newsletter, Geburtstagsaktionen, Events). Für E-Mail-Werbung braucht es ein Double-Opt-in, z. B. über Mailchimp oder Brevo.
- **Geschenkkarte:** Betrag 25–100 €, Empfänger und Nachricht erscheinen live auf der Karte; Anfrage geht ans Café, bezahlt und abgeholt wird vor Ort. Das bringt Umsatz im Voraus und neue Gäste.
- Vom Café festzulegen: was das Willkommensgeschenk ist und was es zum Geburtstag gibt.

## Events & Bars
Bereich `#events`: Swipe-Kartenstapel mit vier Paketen (Iced Matcha Bar, Iced Coffee Bar, Cocktail & Refresher Bar, Feiern im Soluna) und Anfrageformular (Datum, Gäste, Ort, Kontakt). Inhalte aus den Instagram-Q&As.

## Fragen & Antworten
Bereich `#fragen`: Antworten aus den Instagram-Q&As, spart Rückfragen per Telefon und DM.

Alle Formulare (Reservierung, Club, Geschenkkarte, Event) nutzen denselben Empfänger aus `RES` (siehe unten).

## Video im Startbild
- Computer: `video/hero-quer.mp4` (1280×720, scharf, ohne Weichzeichner): Vitrine, Serpme und Stulle der Woche im Querformat, aus der höchsten verfügbaren Auflösung (Instagram-Aufnahme, 1320 px breit) geschnitten. Startet 1,5 s nach dem Laden.
- Handy: `video/rundgang.mp4` im Hochformat.
- Für echtes 4K: Querformat-Clips mit dem iPhone in 4K aufnehmen (10–20 s, ruhige Kamerafahrt) und als `video/hero-quer.mp4` (z. B. 2560×1440 oder 3840×2160, H.264) ersetzen.

## Rechtliches
`impressum.html`, `datenschutz.html` (erweitert um Club/Newsletter, Geschenkkarten, Events, Videos, Instagram), `agb.html` (Reservierung, Geschenkkarten, Club, Events, Allergene), `kontakt.html`. Alle sind Vorlagen: gelb markierte Stellen ausfüllen und vor dem Livegang prüfen lassen.

## Live-Videos (Story-Player)
Bereich `#live`: echte Videos im Instagram-Story-Stil in einem Bogen-Rahmen, mit Fortschrittsbalken, Tippen/Wischen zum Weiterschalten, Kapitel-Liste und Pause-Knopf. Startet automatisch, wenn der Bereich sichtbar ist, und lädt erst dann.
1. Ein Gang durchs Café (`video/rundgang.mp4`)
2. Frisch aus der Vitrine (`video/live-vitrine.mp4`)
3. Serpme wird angerichtet (`video/live-serpme.mp4`)
4. Die Stulle der Woche (`video/live-woche.mp4`)
Die Clips stammen aus der Instagram-Bildschirmaufnahme (ohne Instagram-Oberfläche, ohne Ton). Weitere Videos: Datei nach `video/` legen und im Skript bei `CLIPS` sowie in der Kapitel-Liste ergänzen.

## Animationen
- Preloader mit gezeichnetem Sonne/Mond-Logo und aufgehendem Vorhang
- Hero mit 3D-Buchstaben, Ken-Burns-Zoom, Parallax und interaktivem Goldstaub (Canvas)
- Tag/Nacht-Schalter (Sol/Luna), ab 18 Uhr automatisch Nachtmodus
- Wort-für-Wort-Text beim Scrollen, Bild-Reveals per Clip-Path, rotierender Stempel
- Gestapelte Sticky-Karten, horizontale Scroll-Galerie, 3D-Tilt-Karten mit Glanz
- Magnetische Buttons, eigener Cursor, Zähler, Lightbox, Filter-Tabs
- `prefers-reduced-motion` wird respektiert

## Vor dem Livegang (Checkliste)
- [ ] `impressum.html`, `datenschutz.html`, `agb.html`, `kontakt.html`: alle gelb markierten Stellen ausfüllen, rechtlich prüfen lassen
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
Geprüft werden (108 Tests): kein seitliches Scrollen und keine Fehler auf 8 Bildschirmbreiten von 320 bis 1920 px,
alle Bilder und Dateien vorhanden, Barrierefreiheit nach WCAG 2.1 AA mit axe im Tag- und Nachtmodus,
die komplette Reservierung (Pflichtfelder, E-Mail, große Gruppen, vergangene Uhrzeiten, Versand, Serverfehler),
Tastaturbedienung, Handy-Menü, Betrieb ohne JavaScript, reduzierte Bewegung, Unterseiten, 404, SEO-Grundlagen, Stulle der Woche, Soluna Card, Events und der Live-Video-Player.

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
