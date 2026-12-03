# Verlustfreie Nachbearbeitung im Stil von LosslessCut (ffmpeg stream copy, keine Neukodierung)
import subprocess, json, sys, os
D = os.path.dirname(os.path.abspath(__file__))
SC = [('Intro',7),('Erster Eindruck',11),('Live-Einblicke',11),('Stulle der Woche',11),('Online-Reservierung',14),
      ('Soluna Card',14),('Events & Bars',12),('Mobil',10),('Schnell & sicher',9),('Ihr Mehrwert',13),('PNJ Betreuung',12),('Abschluss',8)]
src = sys.argv[1] if len(sys.argv) > 1 else D + '/master-4k.mp4'
# 1) Kapitelmarken setzen (Video wird nur kopiert)
meta = [';FFMETADATA1', 'title=Soluna – Ihre neue Webseite']
t = 0
for name, d in SC:
    meta += ['[CHAPTER]', 'TIMEBASE=1/1000', f'START={t*1000}', f'END={(t+d)*1000}', f'title={name}']; t += d
open(D + '/chapters.txt', 'w').write('\n'.join(meta) + '\n')
subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-i',D+'/chapters.txt','-map_metadata','1','-map_chapters','1','-c','copy','-movflags','+faststart',D+'/Soluna-4K-Kapitel.mp4'],check=True)
# 2) Jede Szene als eigener Clip, verlustfrei (Schnitt an Keyframes = Szenenanfängen)
os.makedirs(D + '/szenen', exist_ok=True); t = 0
for i, (name, d) in enumerate(SC, 1):
    fn = f"{D}/szenen/{i:02d}-{name.replace(' ','-').replace('&','und')}.mp4"
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',src,'-t',str(d),'-c','copy','-avoid_negative_ts','make_zero',fn],check=True); t += d
print('ok')
