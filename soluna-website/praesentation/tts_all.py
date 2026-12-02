import re, json, time, torch, torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
exec(open('script.py').read().split('import subprocess')[0])  # lädt S (Texte)
m = ChatterboxMultilingualTTS.from_pretrained(device='cpu')
dur = {}
for k, t in S.items():
    t = t.replace('„', '').replace('“', '')
    sents = [x.strip() for x in re.split(r'(?<=[.!?:])\s+', t) if x.strip()]
    parts = []
    for i, s in enumerate(sents):
        torch.manual_seed(11 + i)
        w = m.generate(s, language_id='de', audio_prompt_path='vo2/ref.wav', exaggeration=0.62, cfg_weight=0.45, temperature=0.72)
        parts += [w, torch.zeros(1, int(m.sr * 0.3))]
    wav = torch.cat(parts[:-1], dim=1)
    ta.save(f'vo2/{k}.wav', wav, m.sr); dur[k] = round(wav.shape[-1] / m.sr, 2); print(k, dur[k], flush=True)
json.dump(dur, open('vo2/dur.json', 'w'))
