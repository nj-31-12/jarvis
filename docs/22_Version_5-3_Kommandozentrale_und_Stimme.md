# 22 – Version 5.3: PNJ-Kommandozentrale und neues Sprachmodul

**Stand:** 03.12.2026 · 414 Tests grün · weiterhin 0 € · nichts wird installiert, nichts wird gesendet.

## Was ist neu?
| Baustein | Was du siehst |
|---|---|
| **Kommandozentrale** `/kommando` | Ein Glas-HUD über all deine Projekte unter dem Firmennamen **PNJ** |
| **Projekt-Galaxie** | PNJ im Zentrum, jedes Projekt ist ein Planet. Innen: Vorrang/Aufbau, Mitte: aktiv, außen: Ideen. Größe und Ring = Fortschritt, Linien = Synergien |
| **Spieler-Karte** | Level, Rang und XP – wie in einem Spiel |
| **Quest-Log** | Die nächsten Aufgaben, Ausbildung zuerst, Ideen zuletzt |
| **Missionsplan** | Zeitleiste Dezember 2026 bis Juni 2027 mit „heute“-Linie |
| **Logbuch** | Alles, was wir bisher zusammen gebaut haben |
| **Realitätscheck** | Feste Regeln (zu viele Projekte, fehlende Webseite, Überschneidung Scent Edit / WYLD NOTES) |
| **Sprachmodul** | JARVIS liest Antworten vor und hört auf Knopfdruck zu |

## So startest du es
```bash
python3 -m jarvis web
```
Dann in Firefox oder Safari: http://127.0.0.1:8765/kommando

## Deine Projekte bearbeiten
Alles steht in **`config/projekte.json`**. Du kannst die Datei mit jedem Texteditor ändern:
- `fortschritt`: deine Einschätzung von 0 bis 100
- `schritte` und `meilensteine`: setze `"erledigt": true`, wenn etwas fertig ist. Dafür gibt es XP.
- `planung`: Zeitraum als `JJJJ-MM`
- `firma.webseite.adresse`: hier die PNJ-Domain eintragen, sobald sie steht

JARVIS liest die Datei nur. Ist sie fehlerhaft, zeigt die Seite genau an, wo.

**XP-Regeln:** erreichter Meilenstein = 150 XP, erledigter Schritt = 50 XP, gemeinsamer Logbuch-Eintrag = 80 XP. Level *n* braucht 100 · n² XP.

## Das Sprachmodul (neu aufgebaut)
**Neuer Ansatz:** Die Stimme läuft direkt im Browser über die Systemstimmen. Keine Installation, keine Kosten, auf dem Mac offline.

| Funktion | Firefox | Safari (Mac) | Chrome |
|---|---|---|---|
| Vorlesen | ja | ja | ja |
| Spracheingabe („Sprechen“) | nein, dort tippen | ja | ja, **schickt das Audio an Google** |

- Klang: Erzählerprofil aus `speech.py` (etwas langsamer, tiefer). Unter „Stimme einstellen“ wählst du Stimme, Tempo und Tiefe; der Browser merkt sich das.
- Für die beste deutsche Stimme auf dem Mac: *Systemeinstellungen → Bedienungshilfen → Gesprochene Inhalte → Systemstimme → Anpassen →* eine deutsche Stimme (z. B. Markus oder Anna) laden.
- Tastatur: **J** = zuhören, **Esc** = Stopp.
- Das Mikrofon ist **nur auf dieser Seite** erlaubt und startet **nur**, wenn du „Sprechen“ drückst.
- Den Notaus löst JARVIS **nie** per Stimme aus.

**Was JARVIS per Stimme versteht** (lokal, ohne KI): „Lagebericht“, „Was steht an?“, „Wie läuft NYoung / JARVIS / Scent Edit / Young Living?“, „Was ist geplant?“, „Welches Level habe ich?“, „Was haben wir zusammen gebaut?“, „Welche Risiken siehst du?“, „Haben wir eine Webseite?“.
Freie Fragen beantwortet später das echte Sprachmodell im Chat (nach deiner Freigabe, siehe docs/21).

## Recherche zur Webseite (03.12.2026)
- Zu **PNJ**, **NYoung.Coaching** und **Scent Edit** war online keine eigene Webseite auffindbar.
- **WYLD NOTES** ist laut Presseberichten eine 2025 gestartete Duft-Schwesterfirma von **Young Living**; Young-Living-Partner verdienen dort Provision. Deshalb warnt der Realitätscheck: Scent Edit (eigenständig) und WYLD NOTES klar trennen und Werbung kennzeichnen.
- Nächster Schritt: Domain für PNJ wählen (Quest in der Karte).

## Sicherheit
- Neue Seite nur mit Anmeldung, Frage-Endpunkt nur mit Prüfzeichen (CSRF).
- Projektdaten werden so eingebettet, dass Text in der Datei keinen Code einschleusen kann (getestet).
- Weiterhin keine Einbindungen aus dem Internet, kein Inline-JavaScript.
- Effekte (Glas-Unschärfe, Bewegung) mit dem Knopf **„Effekte“** abschaltbar – wichtig für das MacBook 2012. Bei „Bewegung reduzieren“ im System ist die Bewegung automatisch aus.

## Rückweg
Version 5.2 bleibt im Git-Verlauf. Die neuen Dateien sind `config/projekte.json`, `jarvis/projects.py`, `jarvis/web_static/kommando.css`, `jarvis/web_static/kommando.js`, `tests/test_v5_3_kommando.py`. Geändert: `jarvis/web.py`, `jarvis/speech.py`, `config/persona.md`, `README.md`.
