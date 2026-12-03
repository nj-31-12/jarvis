// Rendert jedes Einzelbild in 3840x2160 und streamt es an ffmpeg (keine Echtzeitaufnahme, daher ruckelfrei)
const {chromium}=require('playwright');const fs=require('fs');const {spawn}=require('child_process');const D=__dirname;
const FPS=Number(process.env.FPS||30), OUT=process.env.OUT||D+'/master-4k.mp4';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:2});
await p.route('http://localhost:8765/__compose.html',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync(D+'/compose.html')}));
await p.route('http://localhost:8765/__shots/**',r=>r.fulfill({contentType:'image/png',body:fs.readFileSync(D+'/shots/'+r.request().url().split('/__shots/')[1])}));
await p.goto('http://localhost:8765/__compose.html');await p.evaluate(()=>window.loaded());
const total=await p.evaluate(()=>TOTAL), N=Math.round(total*FPS);
const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p','-profile:v','high','-force_key_frames',process.env.KF||'0,7,18,29,40,54,68,80,90,99,112,124','-movflags','+faststart',OUT],{stdio:['pipe','inherit','inherit']});
const t0=Date.now();
for(let f=0;f<N;f++){await p.evaluate(t=>render(t),f/FPS);const buf=await p.screenshot({type:'jpeg',quality:94});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(f%300===0)console.log('frame',f,'/',N,Math.round((Date.now()-t0)/1000)+'s');}
ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log('done',N,'frames',Math.round((Date.now()-t0)/1000)+'s');await b.close();})();
