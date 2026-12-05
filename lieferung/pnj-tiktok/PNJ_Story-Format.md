# PNJ: TikTok-Storyformat "Familie erklärt"

Entwurf. Nichts davon ist gepostet.

## 1. Was das Vorbild-Video macht (92 Sek., 9:16)

| Zeit | Teil | Was passiert |
|---|---|---|
| 0 bis 3 s | Hook | Animierte Mutter (3D-Trickfilm-Look) erwischt den Sohn im Flur. Konflikt sofort da. |
| 3 bis 30 s | Streit | Schnelle Schnitte Nahaufnahme / Halbtotale, Wort-für-Wort-Untertitel in der Mitte. |
| 30 bis 40 s | Wende | Sohn hält das Handy hin, darauf läuft das Video vom echten Gründer. Mutter ist erst skeptisch, dann neugierig. |
| 40 bis 75 s | Erklärung | Harter Schnitt zum echten Menschen vor der Kamera. Ein Schlagwort pro Satz groß im Bild (BUILT, AUTOMATED, DELIVER), dazu Icons, B-Roll (Laptop, Lager, Shop-Screenshot). |
| 75 bis 88 s | Einwände | Grünes Strichmännchen mit Denkblase: "Was, wenn ich es nicht hinkriege?", "Warum nur so billig?". Jeder Einwand wird in einem Satz entkräftet. |
| 88 bis 92 s | CTA | "Klick den Button unten." |

Warum es funktioniert: Der Zuschauer kennt die Szene (Eltern zweifeln an deinem Plan), der animierte Look ist im Feed ungewohnt und hält, und das Handy im Video ist die Brücke zum eigentlichen Angebot.

## 2. Unsere zwei Avatare

Namen sind Platzhalter, bitte ersetzen.

![Avatar 1](avatare/avatar-1-jonas.png) ![Avatar 2](avatare/avatar-2-lea.png)

**Avatar 1: Jonas, 19, "der Macher"**
Baut Webseiten. Locker, frech, wird unterschätzt.
Fest: dunkelblonde, wuschelige Haare, leichter Bart, anthrazit Hoodie, dünne Silberkette, Handy in der Hand.

**Avatar 2: Lea, 21, "die Agent-Bauerin"**
Baut KI-Agents (Telefon, WhatsApp, Termine). Ruhig, schlau, hat immer die Zahlen parat.
Fest: schulterlange, wellige rotbraune Haare, Sommersprossen, runde goldene Brille, salbeigrüner Strickpullover, Laptop.

**Regeln, damit alles einheitlich bleibt**
1. Die zwei Bilder im Ordner `avatare/` sind die Referenz. Jede neue Szene wird mit Bildreferenz erzeugt, nie nur mit Text.
2. Kleidung wechselt nie. Das ist das Erkennungszeichen.
3. Gleicher Stil-Satz in jedem Prompt (siehe unten), gleiche Stimme pro Avatar.
4. Nebenfiguren (Mama, Papa, Opa, Kumpel, Bäckerin) bekommen ebenfalls je ein festes Referenzbild, sobald sie zweimal vorkommen.
5. Auf dem Laptop von Lea kein Apple-Logo (im Referenzbild vor dem Einsatz wegretuschieren).

**Stil-Satz (immer gleich, englisch für die Bild-KI)**
```
stylized 3D animated feature film look, soft cinematic lighting, expressive big eyes,
detailed skin and fabric textures, warm German home interior, vertical 9:16
```

**Bild-Prompt Avatar 1**
```
[Stil-Satz]. A 19-year-old German young man, slim, short dark-blond messy textured hair,
light stubble, friendly confident half smile, plain charcoal hoodie, thin silver chain,
holding a smartphone
```

**Bild-Prompt Avatar 2**
```
[Stil-Satz]. A 21-year-old German young woman, shoulder-length wavy auburn hair, freckles,
round thin gold glasses, curious sharp look, oversized sage green sweater, holding a laptop
```

## 3. Schablone für jedes Video (ca. 60 Sek.)

| Zeit | Block | Inhalt |
|---|---|---|
| 0 bis 3 s | Hook | Jemand erwischt den Avatar und sagt einen Satz mit Konflikt. |
| 3 bis 20 s | Zweifel | Die Person hält das für Quatsch. 3 bis 4 kurze Wechsel. |
| 20 bis 35 s | Beweis | Avatar zeigt das Handy: echte Anfrage, Buchung, Agent-Antwort um 3 Uhr nachts. |
| 35 bis 45 s | Kipp-Moment | Person wird neugierig: "Und das geht auch für mich?" |
| 45 bis 57 s | PNJ-Teil | Schnitt zu PNJ (echte Person vor der Kamera oder Avatar direkt in die Kamera): was wir bauen, ein Einwand, eine Antwort. |
| 57 bis 60 s | CTA | Ein einziger Aufruf. |

Untertitel: Wort für Wort, weiße fette Schrift mit Schatten, Bildmitte. Schlagwörter im PNJ-Teil groß in einer Markenfarbe (Vorschlag: ein kräftiges Blau oder Grün, nicht wechseln).

## 4. Zehn fertige Skripte

Jeweils: Szene, Dialog, Beweis-Bild, PNJ-Teil, CTA. Sprechzeit je ca. 55 bis 60 Sek.

### 1. Mama und der Friseursalon (Jonas)
Szene: Küche, Mama mit Kaffeetasse, Jonas am Laptop.
- MAMA: "Jonas, du sitzt seit drei Tagen an diesem Ding. Such dir endlich einen Nebenjob."
- JONAS: "Ist ein Nebenjob. Ich bau Sabines Salon eine Webseite."
- MAMA: "Sabine hat doch Instagram. Wofür braucht die eine Webseite?"
- JONAS: "Weil bei Instagram keiner um elf Uhr abends einen Termin buchen kann."
- MAMA: "Und das bringt was?"
- JONAS: (dreht den Laptop) "Seit Montag 14 Online-Buchungen. Sabine hat mir gerade 600 Euro überwiesen."
- MAMA: (lange Pause) "...Machst du so was auch für meine Praxis?"
Beweis-Bild: Buchungskalender, der sich füllt.
PNJ-Teil: "Fast jeder kleine Laden verliert Kunden, weil man ihn nachts nicht erreicht. Wir bauen dir die Webseite mit Online-Buchung. Du musst nichts programmieren und nichts selbst pflegen."
CTA: "Link in der Bio, kostenloses Erstgespräch."

### 2. Papa und der Agent am Telefon (Lea)
Szene: Wohnzimmer, Papa liest Zeitung, Lea mit Laptop.
- PAPA: "Lea, warum telefonierst du mit deinem Laptop?"
- LEA: "Ich teste einen KI-Agenten. Der geht für Onkel Mehmets Werkstatt ans Telefon."
- PAPA: "Ein Roboter? Die Kunden legen doch sofort auf."
- LEA: "Hör zu." (Laptop-Lautsprecher: Agent vergibt einen Ölwechsel-Termin)
- PAPA: "...Das war keine Person?"
- LEA: "Nein. Letzte Woche 31 Anrufe angenommen, die sonst auf der Mailbox gelandet wären."
- PAPA: "Mein Steuerberater geht nie ans Telefon. Bau dem das mal."
PNJ-Teil: "Jeder verpasste Anruf ist ein verlorener Auftrag. Unser Agent nimmt ab, beantwortet Fragen und trägt Termine ein, rund um die Uhr."
CTA: "Schreib AGENT in die Kommentare."

### 3. Opa und der Bäcker (Jonas)
- OPA: "Junge, in meinem Alter hat man noch richtig gearbeitet."
- JONAS: "Opa, ich arbeite. Ich hab für Bäcker Krause die Vorbestellung online gebaut."
- OPA: "Krause? Der hat doch nicht mal ein Handy."
- JONAS: "Braucht er auch nicht. Die Bestellungen kommen als Liste auf seinen Drucker."
- OPA: "Und die Leute machen das?"
- JONAS: "Samstag waren um sieben alle Brötchen weg. Vorbestellt."
- OPA: "...Kann man da auch Streuselkuchen bestellen?"
PNJ-Teil: "Du brauchst kein Technikwissen. Wir bauen es so, dass es zu deinem Laden passt, nicht andersrum."

### 4. Der beste Kumpel und die 3-Uhr-Nachricht (Lea + Kumpel)
- KUMPEL: "Lea, wieso vibriert dein Handy um drei Uhr nachts?"
- LEA: "Das ist der Agent vom Ferienhaus meiner Tante. Ein Gast aus Holland hat gefragt, ob Hunde erlaubt sind."
- KUMPEL: "Und du antwortest jetzt?"
- LEA: "Nein. Der Agent hat schon geantwortet. Und gebucht. Fünf Nächte."
- KUMPEL: "Während du geschlafen hast?"
- LEA: "Ich bekomm nur die Bestätigung."
- KUMPEL: "Okay, ich will das für meinen Foodtruck."

### 5. Die große Schwester zweifelt (Jonas)
- SCHWESTER: "Webseiten? Die macht doch heute jeder mit Baukasten in zehn Minuten."
- JONAS: "Klar. Und dann sieht keiner sie, und sie bringt null Kunden."
- SCHWESTER: "Und deine schon?"
- JONAS: "Die vom Physio um die Ecke ist bei Google auf Platz eins für 'Physiotherapie Südstadt'."
- SCHWESTER: (googelt) "...Okay. Das ist tatsächlich ganz oben."
PNJ-Teil: "Eine Webseite, die keiner findet, ist ein Flyer im Keller. Wir bauen sie so, dass Google und deine Kunden sie finden."

### 6. Mama findet die Rechnung (Lea)
- MAMA: "Lea, was ist das für eine Rechnung über 1.200 Euro auf deinen Namen?"
- LEA: "Die hab ich nicht bezahlt. Die hab ich geschrieben."
- MAMA: "Für was?"
- LEA: "Für einen Agenten, der in einer Zahnarztpraxis Termine verschiebt. Die Arzthelferin spart jeden Tag zwei Stunden am Telefon."
- MAMA: "Und die zahlen das einfach?"
- LEA: "Die haben schon den zweiten Standort angefragt."

### 7. Der Onkel mit dem Restaurant (Jonas)
- ONKEL: "Online-Bestellung? Lieferando nimmt mir 30 Prozent, ich hab genug von dem Kram."
- JONAS: "Deshalb bauen wir dir deine eigene. Ohne Provision."
- ONKEL: "Und wer findet die?"
- JONAS: "Jeder, der schon mal bei dir war. QR-Code auf jede Pizzaschachtel."
- ONKEL (zwei Wochen später, Handy in der Hand): "Jonas... 80 Bestellungen über die Seite. Keine Gebühr."

### 8. Papa will nicht, dass Lea "mit Computern spielt"
- PAPA: "Studier was Richtiges."
- LEA: "Ich hab heute einen Agenten verkauft, der für ein Autohaus Probefahrten vereinbart."
- PAPA: "Und wenn der Mist erzählt?"
- LEA: "Der darf nur, was ich ihm erlaube. Preise, Öffnungszeiten, Termine. Alles andere leitet er an einen Menschen weiter."
- PAPA: "...Wie viel kostet das?"

### 9. Jonas und Lea treffen sich zum ersten Mal (Crossover)
- JONAS: "Du baust Agents? Ich bau Webseiten."
- LEA: "Und deine Webseiten beantworten nachts keine Fragen."
- JONAS: "Und deine Agents haben keine schöne Seite, auf der man sie findet."
- (beide schauen sich an)
- BEIDE: "...Team?"
PNJ-Teil: "Genau das ist PNJ: Webseite und KI-Agent aus einer Hand."
Hinweis: gut als angepinntes Video, erklärt die Marke.

### 10. Die Nachbarin hört mit (Jonas)
- NACHBARIN (über den Gartenzaun): "Ich hab gehört, du machst Webseiten. Was kostet so was?"
- JONAS: "Kommt drauf an. Was verkaufen Sie?"
- NACHBARIN: "Ich nähe Hundemäntel. Bisher nur auf dem Wochenmarkt."
- JONAS: "Dann bauen wir einen kleinen Shop, und ein Agent beantwortet die Größenfragen."
- NACHBARIN (Wochen später, ruft über den Zaun): "Jonas! Ich hab nach Österreich verschickt!"

Weitere Ideen für die Liste: Lehrer in der Schule, Oma am Telefon, Freundin beim Date, Chef im Nebenjob, Fitnesstrainer, Kumpel mit Barbershop, Tante mit Blumenladen, Vermieter, Fußballtrainer.

## 5. Produktion: so kommen 5 bis 10 Videos pro Tag zustande

**Werkzeuge (Beispiele, alle mit Bildreferenz nutzbar)**
| Schritt | Werkzeug |
|---|---|
| Standbilder pro Szene mit festen Figuren | Midjourney (Character Reference), Flux Kontext, Ideogram Character |
| Bild zu Bewegung | Kling, Runway, Veo, Hailuo |
| Lippensynchron sprechen | Hedra, Kling Lip Sync, HeyGen |
| Stimmen | ElevenLabs, eine feste Stimme pro Figur |
| Schnitt + Wort-Untertitel | CapCut (Vorlage einmal bauen, dann nur Clips tauschen) |

**Ablauf pro Video (ca. 30 bis 45 Min., wenn eingespielt)**
1. Skript aus der Liste nehmen oder neu schreiben (Schablone Abschnitt 3).
2. Dialog als Audio erzeugen, pro Figur eigene Stimme.
3. 6 bis 10 Standbilder: 1 Totale, dann abwechselnd Nahaufnahmen. Immer mit Referenzbild.
4. Jedes Standbild 3 bis 5 Sek. animieren, die Sprech-Shots lippensynchron.
5. PNJ-Teil: einmal im Monat 10 bis 15 Versionen vor der Kamera aufnehmen (verschiedene Einwände), dann wiederverwenden.
6. In die CapCut-Vorlage: Untertitel, Schlagwörter, Musik leise, Endkarte.

**Tagesplan für 5 bis 10 Videos**
- Montag: 10 Skripte schreiben, alle Audios erzeugen.
- Dienstag bis Mittwoch: Bilder und Animation im Stapel.
- Donnerstag bis Freitag: Schnitt.
- So entstehen pro Woche 25 bis 50 Videos, die über die Tage verteilt gepostet werden. Mehrere Hook-Varianten pro Story testen (gleicher Inhalt, anderer erster Satz).

## 6. Bitte beachten
- TikTok und Instagram verlangen, dass KI-generierte Inhalte gekennzeichnet werden. Den KI-Schalter beim Hochladen aktivieren.
- Nur Zahlen nennen, die stimmen oder klar als Beispiel erkennbar sind. Erfundene Umsätze sind ein Werbe-Problem (irreführende Werbung) und kosten Vertrauen.
- Keine echten Marken-Logos im Bild (Apple, Shopify usw.) ohne Erlaubnis, keine echten Personen als Vorlage für Figuren.
- Den Trickfilm-Look eigenständig halten: eigene Figuren, keine Figuren oder Szenen aus bekannten Filmen.
