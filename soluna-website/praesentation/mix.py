import json,subprocess,os
VO=os.environ.get('VO','vo')
t=json.load(open('timing.json')); m=t['marks']
total=round(t['tEnd']-t['tStart'],2)
chords=[[174.61,220.0,261.63,329.63],[220.0,261.63,329.63,392.0],[146.83,220.0,261.63,329.63],[130.81,196.0,246.94,329.63]]
seg=6.0; n=int(total//seg)+2; expr=[]
for i in range(n):
    c=chords[i%4]; t0=i*seg; env=f"(between(t,{t0},{t0+7.5})*sin(PI*min(1,max(0,(t-{t0})/7.5))))"
    for f in c: expr.append(f"{env}*(0.5*sin(2*PI*{f}*t)+0.18*sin(2*PI*{f*2}*t+0.3))")
e="+".join(expr)
subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i',f"aevalsrc='({e})*0.05':s=44100:d={total}",'-af',f'lowpass=f=1800,aecho=0.8:0.6:120|260:0.3|0.2,afade=t=in:d=3,afade=t=out:st={total-4}:d=4','music.wav'],check=True)
inputs=[]; filt=[]
for i,k in enumerate(['s1','s2','s3','s4','s5','s6','s7','s8','s9','s10']):
    d=int((m[k]+(0.8 if k=='s1' else 0.4))*1000); inputs+=['-i',f'{VO}/{k}.wav']; filt.append(f'[{i}:a]aresample=44100,adelay={d}|{d}[v{i}]')
filt.append(''.join(f'[v{i}]' for i in range(10))+f'amix=inputs=10:normalize=0,apad,atrim=0:{total}[vo]')
subprocess.run(['ffmpeg','-v','error','-y',*inputs,'-filter_complex',';'.join(filt),'-map','[vo]','-ac','1','vo_track.wav'],check=True)
subprocess.run(['ffmpeg','-v','error','-y','-i','vo_track.wav','-i','music.wav','-filter_complex','[0:a]aformat=channel_layouts=stereo,asplit=2[vo][sc];[1:a]aformat=channel_layouts=stereo,volume=0.55[mu];[mu][sc]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=600[md];[vo]highpass=f=70,acompressor=threshold=0.2:ratio=2.5,volume=1.6[vv];[vv][md]amix=inputs=2:normalize=0,alimiter=limit=0.95[out]','-map','[out]','mix.wav'],check=True)
subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t['tStart']),'-t',str(total),'-i',t['vid'],'-i','mix.wav','-map','0:v','-map','1:a','-vf','fps=25,format=yuv420p','-c:v','libx264','-preset','slow','-crf','22','-tune','film','-profile:v','high','-c:a','aac','-b:a','128k','-movflags','+faststart','-shortest',os.environ.get('OUT','Soluna-Webseite-PNJ.mp4')],check=True)
print(total)
