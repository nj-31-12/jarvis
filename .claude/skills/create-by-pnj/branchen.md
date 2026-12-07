# Drehbuch je Branche

Für jede Branche: welche **zentralen Bilder** auf die Karten kommen, Farbwelt,
Formation pro Leistung, Riesenzeile (`kinetic`) und der Kundenwunsch in der
Ablauf-Vorführung (`steps.mock.wish`). Werte sind Vorschläge, Kunde geht vor.

| Branche | Zentrale Karten-Bilder | Farben (`--grund` / Akzent) | Formationen je Leistung | Riesenzeile | Wunsch im Ablauf |
|---|---|---|---|---|---|
| **Bau / Bauunternehmen** | Rohbau, Kran, fertige Fassaden, Baupläne, Details (Beton, Holz, Glas), Team mit Helm (nur echte) | Anthrazit `#0d0f12` / Signal-Orange `#e8692e` | Neubau: grid · Sanierung: roll · Planung: carousel · Ausbau: stack · Gewerbe: ring | „Kein Pfusch. Kein Verzug. Ein (Festpreis).“ | „Wir wollen ein Haus bauen und den Fortschritt online sehen.“ |
| **Handwerk** (Elektro, SHK, Maler, Schreiner) | Werkstatt, Hände bei der Arbeit, Vorher/Nachher, Werkzeug, Fahrzeug | Tiefblau `#0a1424` / Messing `#d6a54a` | Notdienst: field · Bad: roll · Heizung: ring · Montage: grid | „Pünktlich. Sauber. (Erledigt).“ | „Unser Bad ist 30 Jahre alt. Was kostet ein neues?“ |
| **Restaurant / Café** | Gerichte von oben, Gastraum, Küche in Aktion, Getränke, Terrasse | Espresso `#140d0a` / Safran `#e0a43a` | Mittagstisch: carousel · Abendkarte: roll · Feiern: ring · Catering: stack | „Frisch gekocht. Ehrlich gewürzt. (Reserviert).“ | „Wir möchten online Tische reservieren lassen.“ |
| **Bäckerei / Konditorei** | Brote, Torten im Anschnitt, Mehl in der Luft, Theke, Ofen | Nacht `#120e0b` / Kruste `#c8873f` | Brot: grid · Torten: roll · Frühstück: carousel · Bestellung: stack | „Seit 4 Uhr wach. Für Ihr (Frühstück).“ | „Kunden sollen Torten online vorbestellen.“ |
| **Kosmetik / Wellness / Beauty** | Behandlungsraum, Hände mit Öl, Produkte, Pflanzen, Steine, Detailhaut (ohne Gesicht ohne Erlaubnis) | Aubergine `#140c12` / Rosé `#d8a7b1` | Gesicht: roll · Massage: ring · Nägel: grid · Gutscheine: stack | „Kein Stress. Keine Eile. Nur (Sie).“ | „Ich möchte, dass Kundinnen selbst Termine buchen.“ |
| **Friseur / Barber** | Schnitte, Werkzeug, Salon, Spiegel, Produkte | Schwarz `#0b0b0c` / Kupfer `#c97b4a` | Schnitt: grid · Farbe: roll · Bart: carousel · Pflege: stack | „Schnitt. Stil. (Sitzt).“ | „Online-Termine mit Wunsch-Friseur.“ |
| **Arzt / Zahnarzt / Physio** | Praxisräume, Geräte, Empfang, ruhige Details, Team (nur echte) | Klinikblau `#08131c` / Mint `#7fd1c0` | Vorsorge: carousel · Behandlung: grid · Notfall: field · Team: ring | „Zeit für Sie. Klar erklärt. (Gut) versorgt.“ | „Patienten sollen Termine und Rezepte online anfragen.“ |
| **Autohaus / Werkstatt** | Fahrzeuge, Halle, Reifen, Motor, Schlüsselübergabe | Graphit `#0c0d10` / Rennrot `#d8343a` | Verkauf: carousel · Service: grid · Reifen: ring · Leasing: stack | „Probefahrt heute. (Zulassung) morgen.“ | „Kunden sollen Werkstatt-Termine online buchen.“ |
| **Immobilien / Makler** | Objekte außen/innen, Luftbilder, Grundrisse, Schlüssel | Navy `#09111f` / Champagner `#e2c98f` | Verkauf: grid · Vermietung: carousel · Bewertung: roll · Finanzierung: stack | „Bewertet. Verkauft. (Übergeben).“ | „Wir wollen eine kostenlose Online-Bewertung anbieten.“ |
| **Fitness / Studio** | Training, Geräte, Kurse, Bewegung, Duschen/Lounge | Kohle `#0b0c0e` / Neon-Lime `#c6f04a` | Kurse: ring · Personal Training: roll · Geräte: grid · Probetraining: stack | „Kein Vertrag. Keine Ausrede. (Los).“ | „Probetraining online buchen.“ |
| **Kanzlei / Steuerberater** | Büro, Akten, Besprechung, Architektur, Stadt | Mitternacht `#0a0d16` / Gold `#c9a76a` | Beratung: carousel · Steuer: grid · Recht: roll · Firmen: stack | „Klar. Diskret. (Erledigt).“ | „Mandanten sollen Unterlagen sicher hochladen.“ |
| **Agentur / IT (wie PNJ)** | Handy-Screenshots, Projekte, Arbeitsplatz, Visitenkarte | Navy `#02060f` / Gold `#e6c88f` | wie PNJ | „Kein Baukasten. Kein Kleingedrucktes. Ein (Festpreis).“ | „Wir sind ein kleines Café und möchten online reservieren.“ |

## Bild-Prompt-Muster (fotorealistisch)
`Fotorealistisches Foto, <Motiv der Branche>, natürliches Licht, 35 mm, geringe Schärfentiefe,
warme Farben passend zu <Akzentfarbe>, keine Schrift, keine Logos, keine Gesichter in Großaufnahme, Hochformat 3:4`

## Abschnitte je Branche
- **Preise bekannt** → `packages` (3 Karten, mittlere mit `band`).
- **Termine/Reservierung** → im Ablauf-Wunsch und in `publish.items` nennen, Kontakt-Knopf „Termin anfragen“.
- **Viele kleine Leistungen** (Restaurant-Karte, Behandlungen) → `ki`-Abschnitt als Chips + Chat-Vorschau umdeuten (Chip = Gericht/Behandlung, Chat = Kundenfrage + Antwort), `calc` löschen.
- **Referenzen vorhanden** (mit Erlaubnis) → `projects`.
- **Kein Erlebnis-Paket** → `experience` löschen.
