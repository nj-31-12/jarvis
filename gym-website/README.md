# AURA – Gym-Website (Grundmodell)

Statische, sofort lauffähige Website für ein gesundheitsorientiertes Fitnessstudio.
Konzept abgeleitet aus der Analyse von ellevital.com, ergänzt um Funktionen, die
große Ketten wie Clever Fit und McFit/MACFit auszeichnen.

**Starten:** `index.html` im Browser öffnen oder `python3 -m http.server` im Ordner
`gym-website` ausführen und `http://localhost:8000` aufrufen. Kein Build, keine Abhängigkeiten.

## Seiten
| Datei | Inhalt |
|---|---|
| `index.html` | Startseite: Hero, Angebot, Live-Auslastung, Methode, Angebots-Finder, Kurse heute, Tarife, Stimmen, App, Studio/Öffnungszeiten, FAQ, CTA |
| `kurse.html` | Wochenplan (7 Tage), Filter nach Kategorie, Reservieren / Stornieren / Warteliste, alle Kurse |
| `preise.html` | Tarife mit Laufzeit-Umschalter, Tarifrechner mit Extras, Vergleichstabelle, Einzelpreise, FAQ, Anfrage-Formular |
| `probetraining.html` | Buchungs-Wizard in 3 Schritten (Angebot → Termin → Daten) mit Validierung und Bestätigung |

## Übernommene Funktionen
- **Clever Fit:** Probetraining-Buchung, Kursplan mit Online-Reservierung, Tarifvergleich, Startpaket-Transparenz, App-Teaser, Newsletter
- **McFit / MACFit:** Live-Auslastung mit Tagesverlauf, „Jetzt geöffnet“-Status, Online-Mitgliedschaft, klare Tarifstufen, Sticky-CTA auf dem Handy
- **Aus der ellevital-Analyse verbessert:** sichtbare Preise statt nur Eversports, Kursplan direkt auf der Seite, einheitliche Ansprache (du), konsistente Adresse, eigene Buchung statt Anker-Links
- **Pflicht in DE:** Kündigungsbutton (§ 312k BGB) im Footer, Cookie-Hinweis, Datenschutz-Checkbox, Impressum/Datenschutz-Links (Seiten noch anlegen)
- **SEO:** `HealthClub`- und `FAQPage`-Schema (JSON-LD), Meta-Description je Seite, semantisches HTML

## Projektstruktur
```
gym-website/
├── index.html, kurse.html, preise.html, probetraining.html
├── assets/
│   ├── css/style.css    Design-System (Farben, Schriften, Komponenten)
│   ├── js/data.js       ALLE Inhalte: Kontakt, Zeiten, Tarife, Kurse, Plan, FAQ
│   ├── js/main.js       Interaktion (Module starten nur, wenn das Element existiert)
│   └── img/             Fotos hier ablegen (siehe unten)
└── src/                 Inhalte der Unterseiten + build.py
```

## So baust du darauf auf
1. **Name, Adresse, Preise, Kurse:** nur `assets/js/data.js` bearbeiten. Zusätzlich Name/Adresse im JSON-LD-Block in `index.html`.
2. **Fotos:** echte Studiofotos als `hero.jpg`, `zirkel.jpg`, `reformer.jpg`, `kurse.jpg`, `sauna.jpg`, `coaching.jpg`, `lounge.jpg` in `assets/img/` legen. Solange eine Datei fehlt, zeigt die Seite eine beschriftete Fläche.
3. **Header/Footer ändern:** in `index.html` ändern, dann `python3 src/build.py` ausführen. Die Unterseiten werden daraus neu erzeugt. Inhalte der Unterseiten stehen in `src/*.main.html`.
4. **Farben/Schriften:** Variablen ganz oben in `style.css` (`--ink`, `--gold`, `--cream` …).
5. **Backend anbinden:** die Stellen sind mit `TODO Backend` in `main.js` markiert (Probetraining, Formulare). Kursreservierungen und Probetrainings werden bis dahin nur im Browser (localStorage) gespeichert. Mögliche Anbindungen: Magicline, Eversports, eigenes API, Formular-Service.
6. **Live-Auslastung:** derzeit Demo-Kurve aus `occupancyProfile`. Für echte Werte die Funktion `occupancyAt()` durch einen Abruf der Check-in-Zahlen ersetzen.

## Platzhalter, die vor dem Livegang ersetzt werden müssen
Markenname „AURA“, Adresse, Telefon, E-Mail, alle Preise, Bewertungszahlen (4,9 ★ / 180, 94 %, 850+),
Mitgliederstimmen, App-Store-Links, Impressum, Datenschutz, AGB.
