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

## Vor dem Livegang
- Impressum und Datenschutzerklärung ergänzen (Pflicht in Deutschland)
- Öffnungszeiten und Telefonnummer prüfen und eintragen
- Bildrechte klären: einige Fotos stammen von Gästen auf Google Maps
- Google Fonts für DSGVO lokal einbinden (oder Schriften selbst hosten)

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
