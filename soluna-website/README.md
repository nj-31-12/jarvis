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

## 3D-Kuchenvitrine
Bereich `#karte`: sieben drehbare 3D-Modelle (Pistazien-Cheesecake, Red Velvet, Mango-Mousse, Schokoladentorte, Beeren-Cheesecake, Baklava, Triple Choc Cookie) auf einem Steinpodest. Mit Ziehen drehen, per Auswahl oder Pfeilen wechseln. Code: `js/cakes.js`. Lädt erst, wenn man in die Nähe scrollt.

## 3D-Rundgang
Button „3D-Rundgang starten“ (Bereich `#rundgang`, direkt aufrufbar mit `…/#3d`).
- Nachgebaut nach den echten Fotos und dem Video: Holzwolle-Decke mit Downlights, Lichthof mit Olivenbaum und grüner Samt-Lounge, Bar mit Putzfront und LED, goldenes SOLUNA-Schild über zwei Vitrinen, Halbmond-Relief, beleuchtete Bogen-Nischen mit Lederstühlen, Bouclé-Stühle, Fensterfront, Schiebetüren, Terrasse mit Lichterkette
- Realistisches Licht: Spiegelungen im Boden (Environment Map), Leucht-Effekt (Bloom) und Schatten am Computer; am Handy eine leichtere Variante
- Gäste an den Tischen (trinken, reden, schauen sich um), eine Bedienung mit Tablett läuft durch den Raum und bleibt an Tischen stehen, eine Barista hinter der Bar
- 8 Stationen mit Infokarten, Pfeile zum Durchklicken, „Tisch reservieren“ direkt aus dem Rundgang
- Steuerung: Ziehen/Wischen zum Umsehen, Klicken/Tippen zum Gehen, W A S D oder Pfeiltasten, Mausrad
- Tag/Nacht-Schalter wirkt auch im 3D-Raum (Sonne vs. Lampen, Sterne, Mond)
- Three.js liegt lokal in `vendor/` und lädt erst beim Klick (die Startseite bleibt schnell)
- Code: `js/tour.js`. Läuft nur über einen Webserver, nicht per Doppelklick auf die Datei.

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
| `js/tour.js`, `vendor/` | 3D-Rundgang und Three.js |
| `tests/run.js` | automatische Tests |

## Tests
```
npm install
npx playwright install chromium   # einmalig
npm test
```
Geprüft werden (117 Tests): kein seitliches Scrollen und keine Fehler auf 8 Bildschirmbreiten von 320 bis 1920 px,
alle Bilder und Dateien vorhanden, Barrierefreiheit nach WCAG 2.1 AA mit axe im Tag- und Nachtmodus,
die komplette Reservierung (Pflichtfelder, E-Mail, große Gruppen, vergangene Uhrzeiten, Versand, Serverfehler),
Tastaturbedienung, Handy-Menü, Betrieb ohne JavaScript, reduzierte Bewegung, Unterseiten, 404, SEO-Grundlagen und der 3D-Rundgang (Laden, Stationen, Laufen, Wände, Schließen).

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
