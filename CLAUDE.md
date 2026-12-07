# Hinweise für Claude Code

## Kurzbefehl `insta@`
Wenn eine Nachricht `insta@` enthält, nutze die Instagram-Skills in `.claude/skills/ig-*`:

1. Wähle den passenden Skill für die Bitte:
   - Reel, Video, Hook, Skript → `ig-reel`
   - Caption, Bildunterschrift → `ig-caption`
   - Karussell, Swipe-Post → `ig-carousel`
   - Story → `ig-story`
   - Profil, Bio → `ig-profile`
   - Wochenplan, Contentplan → `ig-plan`
   - Was in der Nische funktioniert, Trends → `ig-viral`
   - Kommentar bei anderen → `ig-comment`
   - Antworten unter eigenem Post → `ig-reply`
   - Direktnachricht, DM, Kooperationsanfrage → `ig-dm`
   - Inhalt umwandeln (Video, Podcast, Newsletter) → `ig-repurpose`
   - Auswertung bisheriger Posts → `ig-audit`
   - Text menschlicher machen → `ig-human`
2. Falls die Skills nicht als Befehl geladen sind, lies die `SKILL.md` des Skills direkt und folge ihr.
3. Ist unklar, welcher Skill gemeint ist, frag kurz nach.
4. Jeder fertige Text läuft am Ende zusätzlich durch `ig-human`.
5. Es wird nur ein Entwurf geschrieben. Nichts wird gepostet oder gesendet.

## Webseiten: Kurzbefehl `web@`
Wenn eine Webseite, Landingpage oder ein Onepager gebaut werden soll (oder eine Nachricht `web@` enthält), nutze immer den Skill `.claude/skills/web-cinematic`:

1. Lies `SKILL.md` und starte von einer Vorlage, nicht bei null: Standard ist `vorlage-motion/index.html` (3D-Bildkarten, Beispiel `webseiten/pnj-digital/`), für Erlebnis-Seiten mit Kamerafahrt `vorlage/index.html`.
2. Gilt für jede Branche. Das Drehbuch (Farben, Schriften, Hero-Geschichte, Fahr-Objekt) steht in `branchen.md`.
3. Bilder sind immer fotorealistisch (KI-generiert oder echte Fotos), nie gezeichnet.
4. Film-Seiten folgen der Choreografie des Referenz-Videos (Tabelle in `SKILL.md`): Logo zerbricht, Kamerafahrt, Name hinter dem Turm, Flug durch den Buchstaben, Fahrzeug kippt Ladung ab, die das Stempel-Wort baut, schräge Panels mit durchsichtigem Haus und Materialien, Projekt-Collage, Kontakt.
5. Fertige Seiten liegen in `webseiten/<name>/`. Vor dem Zeigen mit Screenshots (Desktop und Handy) prüfen.
6. Den Prompt zum Kopieren und die Bild-/Video-Prompts findest du in `prompt-vorlage.md`.
7. Bilder echter Firmen nur mit deren Erlaubnis (`kundenbilder.py --erlaubnis`), Demos immer mit erfundener Firma.
8. Inhalte einer bestehenden Kundenseite werden vollständig übernommen, dazu Farben, Schriften und Knopf-Stil aus ihrem CSS.

## Kurzbefehl `pnj@` / „Create by PNJ“
Wenn eine Nachricht `pnj@` oder „Create by PNJ“ enthält, oder eine Kunden-Webseite im Stil von pnj-digital.de entworfen werden soll, nutze den Skill `.claude/skills/create-by-pnj`:

1. Lies `SKILL.md`, starte von `vorlage/index.html` und ersetze nur den CONFIG-Block.
2. Zentrale Bilder, Farben, Formationen und Texte je Branche stehen in `branchen.md`.
3. Inhalte einer bestehenden Kundenseite vollständig übernehmen; echte Bilder nur mit Erlaubnis, Skizzen ohne Auftrag mit erfundener Firma.
4. Fertige Seiten in `webseiten/<kunde>/`, vor dem Zeigen mit `test.js` auf Desktop und Handy prüfen.
