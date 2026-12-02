S = {
 's1': "Willkommen bei Soluna. Wir haben für Ihr Café eine Webseite gestaltet, die Ihre Gäste schon vor dem ersten Besuch spüren lässt, was Soluna ausmacht: Wärme, Eleganz und echte Gastfreundschaft.",
 's2': "Gleich beim Öffnen sehen Ihre Gäste Ihre Räume in Bewegung. Am Computer im Querformat, auf dem Handy im Hochformat. So, wie man heute Inhalte erlebt.",
 's3': "Im Bereich „Live aus dem Soluna“ laufen Ihre echten Videos, wie Storys auf Instagram. Ein Tippen genügt, und der Gast steht mitten vor Ihrer Vitrine oder an Ihrem Frühstückstisch.",
 's4': "Die Stulle der Woche dreht sich räumlich durch die Tage. Der heutige Tag ist automatisch markiert. So entsteht Vorfreude, und Gäste kommen gezielt wieder.",
 's5': "Einen Tisch reservieren Ihre Gäste rund um die Uhr selbst. Tag, Uhrzeit, Personen, fertig. Die Anfrage landet direkt bei Ihnen, und Ihr Team spart sich viele Telefonate.",
 's6': "Mit der Soluna Card gewinnen Sie Stammgäste. Der Club baut Ihre eigene Kundenliste auf, für Geburtstagsgrüße und Aktionen. Und die Geschenkkarte bringt Umsatz im Voraus und neue Gäste in Ihr Café.",
 's7': "Für Verlobungen, Hochzeiten und Feiern stellen Sie Ihre Matcha-, Kaffee- und Cocktailbars vor. Interessenten fragen direkt an, mit Datum und Gästezahl.",
 's8': "Alles ist für das Handy gemacht, lädt in Sekundenbruchteilen und ist mit Datenschutz, Impressum und allgemeinen Geschäftsbedingungen rechtlich vorbereitet.",
 's9': "Und das Wichtigste: Bei Pe En Jot endet unsere Arbeit nicht mit dem Start. Wir begleiten Sie persönlich, pflegen Ihre Inhalte, setzen Ihre Wünsche schnell um und sind für Sie da, wenn Sie uns brauchen.",
 's10': "Soluna verdient eine Webseite, die so besonders ist wie das Café selbst. Wir freuen uns darauf, sie gemeinsam mit Ihnen online zu bringen.",
}
import subprocess, json, wave
dur = {}
for k, t in S.items():
    subprocess.run(['python3', '-m', 'piper', '-m', 'voices/de_DE-thorsten-high.onnx', '-f', f'vo/{k}.wav', '--length-scale', '1.13', '--sentence-silence', '0.45', '--noise-scale', '0.55'], input=t.encode(), check=True, capture_output=True)
    w = wave.open(f'vo/{k}.wav'); dur[k] = round(w.getnframes() / w.getframerate(), 2)
json.dump(dur, open('vo/dur.json', 'w')); print(dur, round(sum(dur.values()), 1))
