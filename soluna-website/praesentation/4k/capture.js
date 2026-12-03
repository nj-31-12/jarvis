// 4K-Aufnahmen der Webseite in festen Zuständen (Nachtmodus, Animationen eingefroren)
const {chromium}=require('playwright');const O=__dirname+'/shots/';
const FIX=`.reveal,.line-mask>span{opacity:1!important;transform:none!important;transition:none!important}
.cursor,.cursor-dot,.skip,.demo,#doneDemo{display:none!important} #loader{display:none!important} html{scroll-behavior:auto!important}
.hero-vid{display:none!important} .hero .bg{transform:none!important} header{transition:none!important}`;
(async()=>{const b=await chromium.launch();
async function ctx(vp,dpr){const c=await b.newContext({viewport:vp,deviceScaleFactor:dpr});await c.addInitScript(()=>{try{localStorage.setItem('soluna-theme','night')}catch(e){}});const p=await c.newPage();await p.goto('http://localhost:8765/index.html');await p.addStyleTag({content:FIX});await p.waitForTimeout(2600);await p.addStyleTag({content:FIX});return p;}
const shot=async(p,name,ms=900)=>{await p.waitForTimeout(ms);await p.screenshot({path:O+name+'.png'});console.log(name);};
const to=async(p,sel,off=0)=>{await p.evaluate(([s,o])=>{const e=document.querySelector(s);scrollTo(0,e.getBoundingClientRect().top+scrollY+o)},[sel,off]);};
// ---- Desktop 1440x900 @2x = 2880x1800
let p=await ctx({width:1440,height:900},2);
await shot(p,'d-hero',1500);
await to(p,'#geschichte',-40);await shot(p,'d-about');
await to(p,'#live',-10);await p.evaluate(()=>{const v=document.getElementById('liveVid');v.pause();});await shot(p,'d-live');
await to(p,'#woche',30);await shot(p,'d-woche1');await p.click('.flow-btn.next');await shot(p,'d-woche2',1100);await p.click('.flow-btn.next');await shot(p,'d-woche3',1100);
await to(p,'#signature',0);await p.evaluate(()=>scrollBy(0,innerHeight*1.15));await shot(p,'d-sig');
await to(p,'#reservieren',60);await shot(p,'d-res1');
await p.click('#slots .chip >> nth=4');await p.click('#pPlus');await p.click('#area .chip[data-v="Terrasse"]');await p.click('#occasion .chip[data-v="Frühstück"]');
await p.fill('#rName','Elif Yılmaz');await p.fill('#rTel','0171 2345678');await p.fill('#rMail','elif@beispiel.de');await p.check('#rConsent');
await to(p,'#reservieren',260);await shot(p,'d-res2');await p.click('#resSubmit');await to(p,'#reservieren',60);await shot(p,'d-res3',1600);
await to(p,'#card',-30);await shot(p,'d-card1');await p.fill('#clName','Elif Yılmaz');await shot(p,'d-card2');
await p.click('#c3d');await shot(p,'d-card3',1300);await p.click('#c3d');await p.waitForTimeout(1100);
await p.click('.ctabs button[data-k="gift"]');await p.waitForTimeout(1300);await p.click('.amounts .chip[data-v="100"]');await p.fill('#gTo','Lena');await p.fill('#gMsg','Alles Liebe zum Geburtstag!');await p.click('#gTo');await shot(p,'d-card4',1300);
await to(p,'#events',-20);await shot(p,'d-ev1');await p.click('#deckNext');await shot(p,'d-ev2',900);await p.click('#deckNext');await shot(p,'d-ev3',900);
await p.click('#deckAsk');await p.waitForTimeout(1200);await to(p,'#evForm',-180);await shot(p,'d-ev4');
await to(p,'#fragen',-20);await shot(p,'d-faq');
await to(p,'#besuch',-20);await shot(p,'d-besuch');
await p.goto('http://localhost:8765/agb.html');await shot(p,'d-agb',500);
// ---- Handy 390x844 @3x = 1170x2532
p=await ctx({width:390,height:844},3);
await shot(p,'m-hero',1500);
await to(p,'#live',-60);await p.evaluate(()=>document.getElementById('liveVid').pause());await shot(p,'m-live');
await to(p,'#woche',300);await shot(p,'m-woche');
await to(p,'#reservieren',-10);await shot(p,'m-res');
await to(p,'#card',140);await shot(p,'m-card');
await to(p,'#events',300);await shot(p,'m-events');
await b.close();})();
