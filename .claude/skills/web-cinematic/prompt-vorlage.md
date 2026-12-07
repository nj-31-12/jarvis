# Der "eine Prompt"

Das ist der Prompt, den man im Internet kaufen kann, nur offen. Weil der
Skill `web-cinematic` im Repo liegt, reicht ein Kurzbefehl:

> web@ Bäckerei "Sonnenkorn" in Köln, warmes Braun, Lastenrad unten

## Lang-Version zum Kopieren

```
Baue mir eine Cinematic-Scroll-Webseite mit dem Skill web-cinematic.

Firma: [Name], [Branche], [Ort]. Was sie tun: [ein Satz]. Für wen: [Zielgruppe].
Farben: Akzent [#hex oder "passend zur Branche"], Grund [hell/dunkel].
Hero-Geschichte in 5 Fotos: [Marke als Objekt] → [Anfang] → [Arbeit] → [Ergebnis] → [Menschen].
Fahr-Objekt unten: [z. B. Lieferwagen mit Logo].
Leistungen: [4 Stück]. Referenzen/Projekte: [4 Stück].
Zahlen: [z. B. 25 Jahre, 1.200 Kunden, 4,9 Sterne] (nur echte!).
Kontakt: [Telefon], [Mail], Formular fragt nach [Feld].
Bilder: fotorealistisch, mit KI erzeugen | eigene Fotos liegen in [Ordner].
Sprache: Deutsch. Prüfe Desktop und Handy mit Screenshots, dann veröffentliche.
```

## Beispiel: Baufirma (so ist `webseiten/korvan` entstanden)

Hero-Prompts, alle 16:9:

1. `Photorealistic cinematic shot: giant three-dimensional letters spelling "KORVAN" made of raw grey concrete blocks standing on a bright clean construction site, a yellow excavator beside the letters lifting a concrete block into place, light grey misty sky, soft daylight, centered composition, architectural photography, high detail`
2. `Photorealistic cinematic wide shot of a modern construction site at sunrise: a large yellow excavator digging in the foreground, workers in orange safety vests and white helmets, concrete foundations, a tower crane, soft golden light, 35mm, eye level, high detail`
3. `Photorealistic cinematic aerial shot of a glass skyscraper under construction in the center of a modern city at dusk, tower cranes on top, upper floors still steel frame, city lights starting to glow, dramatic blue and orange sky, high detail`
4. `Photorealistic cinematic wide shot of a finished modern glass skyscraper towering over a city skyline at golden hour sunset, warm orange light reflecting on the facade, river in the foreground, high detail`
5. `Photorealistic cinematic street-level shot of a busy modern city avenue at blue hour, tall office towers with lit windows, blurred car lights, wet asphalt reflections, one-point perspective, high detail`

Fahr-Objekt:
`Photorealistic exact side view (profile, facing right) of a modern grey four-axle dump truck with a white cab, the dump body has a large orange panel with the white word "KORVAN", isolated on a pure white background, no shadow, no ground, studio product photo`

## Video-Prompt (Start- und Endbild, für fließende Übergänge)

```
Smooth continuous cinematic camera push-in from the first frame to the last.
Time-lapse feeling, natural motion, light changes gradually.
No cuts, no text overlays, stable camera, 5 seconds.
```

Danach: `bash .claude/skills/web-cinematic/frames.sh film.mp4 frames 150`
