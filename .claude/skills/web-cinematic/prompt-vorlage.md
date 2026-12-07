# Der "eine Prompt"

Das ist der Prompt, den man im Internet kaufen kann, nur offen. Kopieren,
die Klammern ausfüllen, an Claude Code schicken. Weil der Skill
`web-cinematic` im Repo liegt, reicht auch der Kurzbefehl:

> web@ Baufirma "Muster Bau" aus Köln, Orange, LKW unten

## Lang-Version

```
Baue mir eine Cinematic-Scroll-Webseite mit dem Skill web-cinematic.

Firma: [Name], [Branche], [Stadt]. Was sie tun: [ein Satz].
Zielgruppe: [wer soll anfragen?]
Farben: Akzent [#hex], Hintergrund [hell/dunkel]
Hero-Szene: [z. B. Turm wächst Stockwerk für Stockwerk, Tag wird Abend]
Fahr-Objekt unten: [z. B. Kipper-LKW mit Logo, kippt am Ende]
Abschnitte: Über uns, Zahlen ([Zahl] Projekte, [Zahl] m², [Zahl] Jahre),
Leistungen ([4 Stück]), Projekte ([4 Stück]), Kontaktformular "Projekt starten".
Assets: [keine → zeichne die Szene | Frames liegen in ./frames]
Sprache: Deutsch. Prüfe mit Screenshots auf Desktop und Handy, dann veröffentliche.
```

## Bild-Prompts für Variante A (fotorealistisch)

Gleiche Kamera in allen Bildern, sonst springt das Video.

1. **Start** – `cinematic wide shot, empty construction site at sunrise,
   yellow excavator digging, workers in orange vests, white concrete,
   35mm, eye level, centered composition, photorealistic, 16:9`
2. **Mitte** – `same camera, same site, high-rise under construction,
   tower crane, half finished glass facade, golden hour, photorealistic, 16:9`
3. **Ende** – `same camera, finished glass skyscraper in a modern city
   skyline at blue hour, lights on, photorealistic, 16:9`
4. **Fahr-Objekt** – `side view of a grey dump truck with orange panel,
   flat illustration, isolated on white, no shadow` (danach Hintergrund
   entfernen, als PNG/SVG einbauen)

## Video-Prompt (Kling / Veo / Runway, Start- und Endbild)

```
Smooth continuous camera push-in. The building rises floor by floor,
time-lapse, crane moves, sky changes from morning to dusk.
No cuts, no text, stable camera, 6 seconds.
```

Danach: `bash .claude/skills/web-cinematic/frames.sh clip.mp4 frames 120`
