# Präsentationsvideo „Soluna × PNJ“

Erzeugt das Vorstellungsvideo der Webseite (ca. 2 Minuten, 1280×720, ~13 MB, per Mail versendbar).

1. `script.py` – Sprechertext pro Kapitel, Stimme mit Piper (`de_DE-thorsten-high`, ruhig, length-scale 1.13)
2. `promo.html` – animierte Bühne: Laptop und Handy mit der echten Webseite, Kapitel, Bildunterschriften, PNJ-Leistungen
3. `record.js` – nimmt die Bühne mit Playwright auf (Seite muss unter `http://localhost:8765` laufen)
4. `mix.py` – legt Stimme an die Kapitelmarken, erzeugt dezente Hintergrundmusik, mischt und kodiert das MP4

Text ändern: in `script.py` anpassen, dann Schritte 1, 3 und 4 neu ausführen.
