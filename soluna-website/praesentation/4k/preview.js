const {chromium}=require('playwright');const fs=require('fs');const D=__dirname;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:Number(process.env.DPR||0.5)});
await p.route('http://localhost:8765/__compose.html',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync(D+'/compose.html')}));
await p.route('http://localhost:8765/__shots/**',r=>r.fulfill({contentType:'image/png',body:fs.readFileSync(D+'/shots/'+r.request().url().split('/__shots/')[1])}));
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/__compose.html');console.log('imgs',await p.evaluate(()=>window.loaded()),'total',await p.evaluate(()=>TOTAL));
const ts=(process.env.TS||'3,12,22,34,40,46,55,58,66,72,82,90,98,104,112,120,128').split(',').map(Number);
for(const t of ts){await p.evaluate(t=>render(t),t);await p.screenshot({path:D+'/pv/'+String(t).padStart(5,'0')+'.jpg',type:'jpeg',quality:80});}
console.log(errs);await b.close();})();
