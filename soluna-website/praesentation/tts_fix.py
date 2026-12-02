import re, json, sys, torch, torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
FIX = {
 's1': "Willkommen bei Soluna! Wir haben für Ihr Café eine Webseite gestaltet, die Ihre Gäste schon vor dem ersten Besuch spüren lässt, was Soluna ausmacht. Wärme, Eleganz und echte Gastfreundschaft.",
 's5': "Einen Tisch reservieren Ihre Gäste rund um die Uhr selbst. Sie wählen Tag, Uhrzeit und Personen, und schon ist alles erledigt. Die Anfrage landet direkt bei Ihnen, und Ihr Team spart sich viele Telefonate.",
 's6': "Mit der Soluna Card gewinnen Sie Stammgäste. Der Club baut Ihre eigene Kundenliste auf, für Geburtstagsgrüße und Aktionen. Und die Geschenkkarte bringt schon vorab Umsatz und neue Gäste in Ihr Café.",
 's9': "Das Wichtigste für uns ist aber die Betreuung. Bei Pe En Jot endet unsere Arbeit nicht mit dem Start. Wir begleiten Sie persönlich, pflegen Ihre Inhalte, setzen Ihre Wünsche schnell um und sind für Sie da, wenn Sie uns brauchen.",
}
keys = sys.argv[1:] or list(FIX)
m = ChatterboxMultilingualTTS.from_pretrained(device='cpu')
dur = json.load(open('vo2/dur.json'))
for k in keys:
    raw = [x.strip() for x in re.split(r'(?<=[.!?])\s+', FIX[k]) if x.strip()]
    sents = []
    for s in raw:
        if sents and len(sents[-1]) < 45: sents[-1] += ' ' + s
        else: sents.append(s)
    parts = []
    for i, s in enumerate(sents):
        torch.manual_seed(23 + i)
        w = m.generate(s, language_id='de', audio_prompt_path='vo2/ref.wav', exaggeration=0.6, cfg_weight=0.5, temperature=0.65)
        parts += [w, torch.zeros(1, int(m.sr * 0.3))]
    wav = torch.cat(parts[:-1], dim=1); ta.save(f'vo2/{k}.wav', wav, m.sr); dur[k] = round(wav.shape[-1] / m.sr, 2); print(k, dur[k], sents, flush=True)
json.dump(dur, open('vo2/dur.json', 'w'))
