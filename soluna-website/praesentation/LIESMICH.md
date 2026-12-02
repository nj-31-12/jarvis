# Präsentationsvideo „Soluna × PNJ“

Erzeugt das Vorstellungsvideo der Webseite (ca. 2 Minuten, 1280×720, ~13 MB, per Mail versendbar).

1. `script.py` – Sprechertext pro Kapitel, Stimme mit Piper (`de_DE-thorsten-high`, ruhig, length-scale 1.13)
2. `promo.html` – animierte Bühne: Laptop und Handy mit der echten Webseite, Kapitel, Bildunterschriften, PNJ-Leistungen
3. `record.js` – nimmt die Bühne mit Playwright auf (Seite muss unter `http://localhost:8765` laufen)
4. `mix.py` – legt Stimme an die Kapitelmarken, erzeugt dezente Hintergrundmusik, mischt und kodiert das MP4

Text ändern: in `script.py` anpassen, dann Schritte 1, 3 und 4 neu ausführen.

## Realistische Stimme (Version 2)
- `tts_all.py` / `tts_fix.py`: Chatterbox Multilingual (Resemble AI, MIT-Lizenz, mit unhörbarem Wasserzeichen) auf CPU.
- Stimmvorlage: echte Aufnahmen von Thorsten-Voice (TV-44kHz-Full, CC0), etwa 14 s als `vo2/ref.wav`.
- Einstellungen: exaggeration 0.6, cfg 0.45–0.5, temperature 0.65–0.72; Sätze einzeln erzeugt, kurze Sätze zusammengefasst.
- Kontrolle: jedes Kapitel per Whisper (small) zurückgelesen.
- Aufnahme/Mischung mit `VO=vo2 REC=rec4 node record.js` und `VO=vo2 OUT=Soluna-Webseite-PNJ-v2.mp4 python3 mix.py`.
