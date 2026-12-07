#!/usr/bin/env bash
# Zerlegt ein Video in eine Bildsequenz für den Scroll-Hero.
# Aufruf: bash frames.sh VIDEO ZIELORDNER [ANZAHL=120] [BREITE=1600]
# Ergebnis: ZIELORDNER/0001.webp … plus die Zahl für CONFIG.frames.count
set -euo pipefail
in="${1:?Video fehlt}"; out="${2:?Zielordner fehlt}"; n="${3:-120}"; w="${4:-1600}"
command -v ffmpeg >/dev/null || { echo "ffmpeg fehlt (brew/apt install ffmpeg)"; exit 1; }
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$in")
fps=$(python3 -c "print(round($n/$dur, 4))")
mkdir -p "$out"
ffmpeg -v error -y -i "$in" -vf "fps=$fps,scale=$w:-2:flags=lanczos" -c:v libwebp -quality 72 -compression_level 6 "$out/%04d.webp"
count=$(ls "$out"/*.webp | wc -l | tr -d ' ')
size=$(du -sh "$out" | cut -f1)
echo "Fertig: $count Bilder, $size in $out"
echo "In index.html eintragen:  frames: { folder: \"$(basename "$out")/\", count: $count, ext: \"webp\" }"
