// Soluna – begehbarer 3D-Rundgang (Three.js, lokal gehostet)
// Illustrierte Nachbildung: Terrasse, Eingang, Gastraum, Vitrine, Matcha-Bar, Soluna-Wand, Galerie.
import * as THREE from '../vendor/three.module.min.js';

const IMG = n => `img/${n}-720.webp`;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const EYE = 1.6, ROOM = { x: 9, z: 7, h: 3.4 }, DOOR = 0.85;

const SPOTS = [
  { id: 'terrasse', label: 'Terrasse', at: [-4.5, 10.4], view: [[-1.6, EYE, 12.8], [-4.6, 0.75, 10.4]], img: 'fruehstueck-tuerkisch', tag: 'Draußen',
    title: 'Frühstück auf der Terrasse', text: 'Ein Tisch voller kleiner Schalen: Menemen in der Kupferpfanne, Käse, Oliven, Honig, frisches Brot und Çay im Tulpenglas. An sonnigen Tagen der schönste Platz.' },
  { id: 'eingang', label: 'Eingang', at: [0, 8.2], view: [[0, EYE, 10.2], [0, 2.2, 6]], img: 'logo-wand', tag: 'Willkommen',
    title: 'Komm rein', text: 'Helle Räume, viel Grün, warmes Licht. Geh einfach durch die Tür und schau dich um.' },
  { id: 'vitrine', label: 'Vitrine', at: [-6, -3.7], view: [[-6, 1.5, -2.7], [-6, 1.0, -5.3]], img: 'vitrine', tag: 'Patisserie',
    title: 'Die Vitrine', text: 'Torten, Mousse-Törtchen in Fruchtform, Pistazien-Cheesecake und Baklava. Jeden Tag ein bisschen anders.' },
  { id: 'matcha', label: 'Matcha-Bar', at: [6, -3.7], view: [[6, 1.5, -2.8], [6, 1.15, -5.4]], img: 'matcha-duo', tag: 'Drinks',
    title: 'Matcha in Schichten', text: 'Strawberry Matcha, Iced Matcha Latte oder warm in der dunklen Tasse. Dazu Kaffee und Tee.' },
  { id: 'kuchen', label: 'Kaffeeklatsch', at: [3, 0.2], view: [[3.9, 1.42, 0.05], [3, 0.8, -1.8]], img: 'kuchen-tisch', tag: 'Lieblingstisch',
    title: 'Red Velvet, Pistazie, Mango', text: 'Der Klassiker unserer Gäste: drei Kuchen zum Teilen und zwei Matcha auf Eis.' },
  { id: 'soluna', label: 'Soluna-Wand', at: [0, -3.9], view: [[0, 1.55, -1.6], [0, 2.1, -7]], img: 'logo-wand', tag: 'Sol & Luna',
    title: 'Sonne trifft Mond', text: 'Morgens Frühstück in der Sonne, nachmittags Patisserie und Matcha, abends warme Küche bei goldenem Licht.' },
  { id: 'galerie', label: 'Galerie', at: [7.2, 2.6], view: [[5.8, EYE, 2.6], [9, 1.65, 2.6]], img: 'fruehstueck-lachs', tag: 'Fotos',
    title: 'Echte Fotos unserer Gäste', text: 'An den Wänden hängen Bilder aus dem Café. Tipp eins an, um es groß zu sehen.' },
  { id: 'reservieren', label: 'Dein Tisch', at: [-3, 3.1], view: [[-1.9, 1.45, 3.2], [-3, 0.8, 4.4]], img: 'fruehstueck-lachs', tag: 'Reserviert',
    title: 'Dieser Tisch könnte deiner sein', text: 'Wähle Tag, Uhrzeit und Personen. Wir bestätigen deine Reservierung so schnell wie möglich.', cta: true },
];

let el, renderer, scene, camera, raf = 0, open = false, built = false, last = 0, mo;
const st = { yaw: 0, pitch: -0.03, pos: new THREE.Vector3(0, EYE, 13.4), keys: {}, tween: null, walk: null, spot: -1 };
const clickables = [], obstacles = [], anim = [], doors = [];
const L = {};

/* ------------------------------ Oberfläche ------------------------------ */
const CSS = `
#tour{position:fixed;inset:0;z-index:150;background:#120c09;color:#f3e6d6;font-family:Jost,system-ui,sans-serif;opacity:0;visibility:hidden;transition:opacity .6s,visibility 0s .6s;overflow:hidden;touch-action:none}
#tour.on{opacity:1;visibility:visible;transition:opacity .6s}
#tour .t-cv{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}
#tour .t-cv.drag{cursor:grabbing}#tour .t-cv.ptr{cursor:pointer}
#tour .t-top{position:absolute;inset:0 0 auto;display:flex;justify-content:space-between;align-items:center;padding:1rem clamp(1rem,3vw,2rem);background:linear-gradient(rgba(18,12,9,.7),transparent);pointer-events:none}
#tour .t-brand{font-family:"Cormorant Garamond",serif;letter-spacing:.3em;font-size:1.3rem}
#tour .t-brand span{font-family:Jost,sans-serif;letter-spacing:.25em;font-size:.62rem;text-transform:uppercase;color:#e2b673;margin-left:.8rem}
#tour button{font:inherit;color:inherit;cursor:pointer}
#tour .t-close,#tour .t-x{pointer-events:auto;width:46px;height:46px;border-radius:50%;border:1px solid rgba(226,182,115,.7);background:rgba(18,12,9,.55);backdrop-filter:blur(8px);font-size:1.1rem}
#tour .t-close:hover,#tour .t-x:hover{background:#e2b673;color:#1c130d}
#tour .t-spots{position:absolute;inset:0;pointer-events:none}
#tour .t-spot{position:absolute;left:0;top:0;pointer-events:auto;transform:translate(-50%,-50%);display:flex;align-items:center;gap:.5rem;padding:.45rem .9rem .45rem .5rem;border-radius:99px;border:1px solid rgba(226,182,115,.6);background:rgba(18,12,9,.6);backdrop-filter:blur(8px);font-size:.72rem;letter-spacing:.14em;text-transform:uppercase;white-space:nowrap;transition:opacity .3s,background .3s}
#tour .t-spot i{width:10px;height:10px;border-radius:50%;background:#e2b673;box-shadow:0 0 0 0 rgba(226,182,115,.7);animation:tping 2s infinite}
#tour .t-spot:hover,#tour .t-spot.cur{background:#e2b673;color:#1c130d}
#tour .t-spot[hidden]{display:none}
@keyframes tping{70%{box-shadow:0 0 0 10px rgba(226,182,115,0)}100%{box-shadow:0 0 0 0 rgba(226,182,115,0)}}
#tour .t-hint{position:absolute;left:50%;bottom:5.4rem;transform:translateX(-50%);padding:.7rem 1.2rem;border-radius:99px;background:rgba(18,12,9,.65);backdrop-filter:blur(8px);font-size:.8rem;letter-spacing:.06em;text-align:center;transition:opacity .8s;pointer-events:none;max-width:92vw}
#tour .t-nav{position:absolute;left:50%;bottom:1.4rem;transform:translateX(-50%);display:flex;align-items:center;gap:.4rem;padding:.35rem;border-radius:99px;background:rgba(18,12,9,.65);backdrop-filter:blur(8px);border:1px solid rgba(226,182,115,.35)}
#tour .t-nav button{width:42px;height:42px;border-radius:50%;border:0;background:transparent;font-size:1.4rem;line-height:1}
#tour .t-nav button:hover{background:rgba(226,182,115,.25)}
#tour .t-nav span{font-size:.7rem;letter-spacing:.2em;text-transform:uppercase;min-width:9.5rem;text-align:center}
#tour .t-note{position:absolute;right:1rem;bottom:1.6rem;font-size:.62rem;letter-spacing:.12em;opacity:.55;margin:0}
#tour .t-card{position:absolute;right:clamp(1rem,3vw,2rem);top:5rem;width:min(360px,calc(100vw - 2rem));border-radius:16px;overflow:hidden;background:rgba(28,19,13,.92);backdrop-filter:blur(14px);border:1px solid rgba(226,182,115,.3);box-shadow:0 30px 60px -20px rgba(0,0,0,.6);transform:translateX(30px);opacity:0;transition:transform .6s cubic-bezier(.22,1,.36,1),opacity .5s}
#tour .t-card.on{transform:none;opacity:1}
#tour .t-card img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block}
#tour .t-card .t-x{position:absolute;top:.7rem;right:.7rem;width:38px;height:38px}
#tour .t-body{padding:1.2rem 1.3rem 1.4rem}
#tour .t-tag{font-size:.62rem;letter-spacing:.32em;text-transform:uppercase;color:#e2b673}
#tour .t-card h3{font-family:"Cormorant Garamond",serif;font-weight:400;font-size:1.9rem;line-height:1.05;margin:.35rem 0 .5rem}
#tour .t-card p{font-size:.9rem;line-height:1.55;color:#d9c6b0;margin:0}
#tour .t-actions{display:flex;gap:.6rem;flex-wrap:wrap;margin-top:1rem}
#tour .t-actions button,#tour .t-actions a{padding:.7rem 1.1rem;border-radius:99px;border:1px solid #e2b673;background:transparent;font-size:.68rem;letter-spacing:.18em;text-transform:uppercase;text-decoration:none;color:inherit}
#tour .t-actions .fill{background:#e2b673;color:#1c130d}
#tour .t-load{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:1rem;background:#120c09;transition:opacity .8s,visibility 0s .8s;z-index:3}
#tour .t-load.done{opacity:0;visibility:hidden}
#tour .t-ring{width:64px;height:64px;border-radius:50%;border:1px solid rgba(226,182,115,.25);border-top-color:#e2b673;animation:tspin 1s linear infinite}
#tour .t-load p{font-family:"Cormorant Garamond",serif;font-style:italic;font-size:1.4rem;margin:0}
#tour .t-load b{font-weight:400;font-size:.7rem;letter-spacing:.3em;opacity:.6}
#tour .t-err{max-width:30ch;text-align:center;line-height:1.6}
@keyframes tspin{to{transform:rotate(360deg)}}
@media (max-width:700px){#tour .t-card{top:auto;bottom:5rem;right:50%;transform:translate(50%,30px);width:calc(100vw - 2rem);display:grid;grid-template-columns:96px 1fr}#tour .t-card.on{transform:translate(50%,0)}#tour .t-card img{aspect-ratio:auto;height:100%;min-height:120px}#tour .t-body{padding:.8rem .9rem .9rem}#tour .t-card h3{font-size:1.3rem;margin:.2rem 2rem .3rem 0}#tour .t-card p{font-size:.78rem;line-height:1.45;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}#tour .t-actions{margin-top:.6rem;gap:.4rem}#tour .t-actions button{padding:.55rem .8rem;font-size:.6rem}#tour .t-card .t-x{width:32px;height:32px;top:.5rem;right:.5rem}#tour .t-nav span{min-width:7.5rem;font-size:.62rem;white-space:nowrap}#tour .t-note{display:none}#tour .t-hint{bottom:5.2rem}#tour .t-brand span{display:none}}
@media (prefers-reduced-motion:reduce){#tour *{animation:none!important;transition:none!important}}
`;

function makeUI() {
  const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  el = document.createElement('div'); el.id = 'tour';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '3D-Rundgang durch Soluna');
  el.innerHTML = `
    <canvas class="t-cv" aria-label="3D-Ansicht des Cafés. Mit den Pfeiltasten gehen, mit der Maus umsehen."></canvas>
    <div class="t-spots"></div>
    <div class="t-top"><div class="t-brand">SOLUNA<span>3D-Rundgang</span></div><button class="t-close" aria-label="Rundgang schließen">✕</button></div>
    <div class="t-hint">${coarse ? 'Wischen zum Umsehen · Tippen zum Gehen' : 'Ziehen zum Umsehen · Klicken oder W A S D zum Gehen'}</div>
    <div class="t-nav"><button data-go="-1" aria-label="Vorherige Station">‹</button><span aria-live="polite">Stationen</span><button data-go="1" aria-label="Nächste Station">›</button></div>
    <p class="t-note">Illustrierte 3D-Ansicht · nicht maßstabsgetreu</p>
    <aside class="t-card" hidden aria-live="polite"><button class="t-x" aria-label="Info schließen">✕</button><img alt=""><div class="t-body"><div class="t-tag"></div><h3></h3><p></p><div class="t-actions"></div></div></aside>
    <div class="t-load"><div class="t-ring"></div><p>Wir öffnen die Tür …</p><b class="t-pct">0%</b></div>`;
  document.body.appendChild(el);
  const box = el.querySelector('.t-spots');
  SPOTS.forEach((s, i) => {
    const b = document.createElement('button'); b.className = 't-spot'; b.innerHTML = `<i></i>${s.label}`;
    b.addEventListener('click', e => { e.stopPropagation(); goSpot(i); }); s.btn = b; box.appendChild(b);
  });
  el.querySelector('.t-close').addEventListener('click', close);
  el.querySelector('.t-x').addEventListener('click', hideCard);
  el.querySelectorAll('.t-nav button').forEach(b => b.addEventListener('click', () => goSpot((st.spot + +b.dataset.go + SPOTS.length) % SPOTS.length)));
}

/* ------------------------------ Texturen ------------------------------ */
function ctex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);
function speckle(g, w, h, n, a) { for (let i = 0; i < n; i++) { const v = rnd(-a, a); g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(60,40,20,${-v})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3)); } }
function sunMoon(g, cx, cy, r, col) {
  g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = r * 0.07; g.lineCap = 'round';
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, l = i % 2 ? 1.32 : 1.5; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 1.13, cy + Math.sin(a) * r * 1.13); g.lineTo(cx + Math.cos(a) * r * l, cy + Math.sin(a) * r * l); g.stroke(); }
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(cx, cy, r * 0.98, Math.PI * 0.62, Math.PI * 1.38 + Math.PI, true); g.arc(cx + r * 0.32, cy, r * 0.78, Math.PI * 1.38 + Math.PI, Math.PI * 0.62, false); g.fill();
  g.restore();
}
function makeTextures() {
  const T = {};
  T.floor = ctex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#d9ccb9'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = `hsl(33,${rnd(18, 26)}%,${rnd(76, 82)}%)`; g.fillRect(x * 512 + 3, y * 512 + 3, 506, 506); }
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(150,120,90,${rnd(.04, .12)})`; g.lineWidth = rnd(1, 3); g.beginPath(); const x = rnd(0, w), y = rnd(0, h); g.moveTo(x, y); g.bezierCurveTo(x + rnd(-200, 200), y + rnd(-60, 60), x + rnd(-200, 200), y + rnd(-60, 60), x + rnd(-300, 300), y + rnd(-80, 80)); g.stroke(); }
    speckle(g, w, h, 9000, .06);
  }, [ROOM.x, ROOM.z]);
  T.plaster = ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#efe5d8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(20, 90), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${Math.random() > .5 ? '255,250,240' : '190,165,135'},${rnd(.05, .14)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    speckle(g, w, h, 6000, .05);
  }, [4, 2]);
  T.marble = ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#e2d6c6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(140,115,95,${rnd(.08, .25)})`; g.lineWidth = rnd(.6, 2.2); g.beginPath(); let x = rnd(0, w), y = rnd(0, h); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rnd(-80, 80); y += rnd(-30, 90); g.lineTo(x, y); } g.stroke(); }
    speckle(g, w, h, 4000, .05);
  });
  T.pavers = ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#4f4b47'; g.fillRect(0, 0, w, h);
    const rows = 8; for (let r = 0; r < rows; r++) { let x = (r % 2) * -32; while (x < w) { const bw = rnd(50, 110); g.fillStyle = `hsl(30,${rnd(3, 8)}%,${rnd(38, 52)}%)`; g.fillRect(x + 2, r * 64 + 2, bw - 4, 60); x += bw; } }
    speckle(g, w, h, 5000, .08);
  }, [6, 3]);
  T.ceiling = ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#f4efe8'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,100,80,.18)'; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); }
    speckle(g, w, h, 2500, .04);
  }, [ROOM.x / 2, ROOM.z / 2]);
  T.sign = ctex(2048, 900, (g, w, h) => {
    const gold = '#f0c27a', ink = '#3b2617';
    g.font = '400 330px "Cormorant Garamond", Georgia, serif'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    const parts = ['S', null, 'LUNA'], sp = 40; let widths = parts.map(p => p ? g.measureText(p).width + sp * p.length : 300);
    let x = (w - widths.reduce((a, b) => a + b, 0)) / 2; const base = 520;
    g.shadowColor = gold; g.shadowBlur = 70; g.fillStyle = ink;
    for (let pass = 0; pass < 2; pass++) {
      let xx = x;
      parts.forEach((p, i) => {
        if (p) { for (const ch of p) { g.fillText(ch, xx, base); xx += g.measureText(ch).width + sp; } }
        else { sunMoon(g, xx + 140, base - 115, 105, ink); xx += 300; }
      });
      g.shadowBlur = 25;
    }
    g.shadowBlur = 18; g.font = '500 70px Jost, system-ui, sans-serif'; g.textAlign = 'center';
    const sub = 'C A F É   &   R E S T A U R A N T'; g.fillText(sub, w / 2 + 120, 700);
    g.fillRect(w / 2 - 860, 678, 260, 4);
  });
  T.menu = ctex(768, 1024, (g, w, h) => {
    g.fillStyle = '#231a14'; g.fillRect(0, 0, w, h); speckle(g, w, h, 5000, .05);
    g.strokeStyle = '#c9a063'; g.lineWidth = 6; g.strokeRect(24, 24, w - 48, h - 48);
    g.fillStyle = '#f3e6d6'; g.textAlign = 'center'; g.font = 'italic 400 84px "Cormorant Garamond", serif'; g.fillText('Matcha & Kaffee', w / 2, 150);
    g.font = '300 40px Jost, sans-serif'; const items = ['Strawberry Matcha', 'Iced Matcha Latte', 'Matcha Latte', 'Cappuccino', 'Latte Macchiato', 'Çay', 'Frische Limonade'];
    items.forEach((t, i) => { g.fillStyle = '#e2b673'; g.fillText('✦', w / 2, 250 + i * 104 - 40); g.fillStyle = '#f3e6d6'; g.fillText(t, w / 2, 250 + i * 104); });
  });
  T.reserved = ctex(256, 160, (g, w, h) => { g.fillStyle = '#fbf6ef'; g.fillRect(0, 0, w, h); g.fillStyle = '#86591f'; g.textAlign = 'center'; g.font = 'italic 52px "Cormorant Garamond", serif'; g.fillText('Reserviert', w / 2, 92); g.font = '300 22px Jost, sans-serif'; g.fillText('für dich', w / 2, 130); });
  T.baklava = ctex(256, 256, (g, w, h) => { g.fillStyle = '#c9893a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a3f12'; g.lineWidth = 6; for (let i = -h; i < w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } speckle(g, w, h, 1500, .15); }, [2, 1]);
  return T;
}

/* ------------------------------ Bausteine ------------------------------ */
let M, T;
const std = o => new THREE.MeshStandardMaterial(o);
function mats() {
  M = {
    plaster: std({ map: T.plaster, roughness: .95 }), floor: std({ map: T.floor, roughness: .55 }), marble: std({ map: T.marble, roughness: .3 }),
    ceiling: std({ map: T.ceiling, roughness: .9, emissive: 0xffffff, emissiveMap: T.ceiling, emissiveIntensity: .35 }), pavers: std({ map: T.pavers, roughness: .95 }),
    wood: std({ color: 0xb07a4a, roughness: .55 }), darkwood: std({ color: 0x4a3122, roughness: .6 }),
    cream: std({ color: 0xece0cb, roughness: .75 }), leather: std({ color: 0x8c5236, roughness: .5 }),
    metal: std({ color: 0x2a2a2d, roughness: .35, metalness: .7 }), chrome: std({ color: 0xd8d8dc, roughness: .15, metalness: 1 }),
    gold: std({ color: 0xd1a660, roughness: .25, metalness: .9 }), white: std({ color: 0xfbf8f3, roughness: .35 }),
    glass: std({ color: 0xd8eef4, roughness: .05, metalness: .2, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide }),
    win: std({ color: 0xbfe0ff, roughness: .05, metalness: .1, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide }),
    leaf: std({ color: 0x3f6b35, roughness: .8, flatShading: true, side: THREE.DoubleSide }), leaf2: std({ color: 0x5f8f3c, roughness: .8, flatShading: true }),
    pot: std({ color: 0xf2ede5, roughness: .6 }), outchair: std({ color: 0x2e3032, roughness: .7 }), outtable: std({ color: 0x3a3b3d, roughness: .5 }),
    pink: std({ color: 0xd07aa8, roughness: .9 }), led: new THREE.MeshBasicMaterial({ color: 0xffd28a }),
  };
}
function mesh(geo, mat, x = 0, y = 0, z = 0, parent = scene, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, s = 24, ...a) => new THREE.CylinderGeometry(rt, rb, h, s, 1, ...a);

function roundTable(x, z, top = M.marble) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  mesh(cyl(.55, .55, .04, 40), top, 0, .76, 0, g); mesh(cyl(.045, .045, .72, 12), M.metal, 0, .38, 0, g); mesh(cyl(.26, .3, .03, 24), M.metal, 0, .015, 0, g);
  obstacles.push({ x, z, r: .95 }); return g;
}
function squareTable(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  mesh(box(.8, .035, .8), M.outtable, 0, .74, 0, g);
  for (const [a, b] of [[-.35, -.35], [.35, -.35], [-.35, .35], [.35, .35]]) mesh(box(.04, .72, .04), M.metal, a, .36, b, g);
  obstacles.push({ x, z, r: .95 }); return g;
}
function chair(tx, tz, ang, kind, dist = .78) {
  const g = new THREE.Group(); g.position.set(tx + Math.sin(ang) * dist, 0, tz + Math.cos(ang) * dist); g.rotation.y = ang + Math.PI; scene.add(g);
  if (kind === 'tuft') {
    mesh(box(.66, .4, .6), M.cream, 0, .22, 0, g); mesh(box(.66, .5, .14), M.cream, 0, .62, -.25, g);
    mesh(box(.1, .22, .58), M.cream, -.33, .52, 0, g); mesh(box(.1, .22, .58), M.cream, .33, .52, 0, g);
    const b = new THREE.SphereGeometry(.018, 6, 6); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) mesh(b, M.cream, -.18 + i * .18, .52 + j * .16, -.175, g, false);
    for (const [a, c] of [[-.25, -.22], [.25, -.22], [-.25, .22], [.25, .22]]) mesh(cyl(.02, .015, .06, 8), M.wood, a, .02, c, g, false);
  } else if (kind === 'wood') {
    for (const [a, c] of [[-.2, -.18], [.2, -.18], [-.2, .2], [.2, .2]]) mesh(cyl(.022, .018, .46, 8), M.wood, a, .23, c, g);
    mesh(box(.48, .07, .46), M.leather, 0, .49, 0, g);
    const back = mesh(cyl(.3, .3, .42, 18, true, Math.PI * .62, Math.PI * .76), M.leather, 0, .78, .05, g); back.material = M.leather.clone(); back.material.side = THREE.DoubleSide;
    mesh(cyl(.305, .305, .04, 18, true, Math.PI * .62, Math.PI * .76), M.wood, 0, 1.0, .05, g).material = Object.assign(M.wood.clone(), { side: THREE.DoubleSide });
  } else {
    mesh(box(.46, .04, .44), M.outchair, 0, .46, 0, g);
    for (const [a, c] of [[-.21, -.2], [.21, -.2], [-.21, .2], [.21, .2]]) mesh(box(.03, .46, .03), M.metal, a, .23, c, g);
    mesh(box(.46, .5, .03), M.outchair, 0, .74, -.21, g).rotation.x = -.08;
    mesh(box(.04, .22, .44), M.metal, -.23, .58, 0, g); mesh(box(.04, .22, .44), M.metal, .23, .58, 0, g);
  }
  return g;
}
function plant(x, z, s = 1, palm = false) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
  mesh(cyl(.28, .22, .55, 20), M.pot, 0, .275, 0, g); mesh(cyl(.26, .26, .02, 20), M.darkwood, 0, .54, 0, g, false);
  if (palm) {
    mesh(cyl(.035, .05, 1.5, 8), M.wood, 0, 1.25, 0, g);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2 + rnd(-.1, .1), tilt = rnd(.9, 1.6), len = rnd(.75, 1.05);
      const piv = new THREE.Group(); piv.position.set(0, 1.98, 0); piv.rotation.set(0, a, 0); g.add(piv);
      const arm = new THREE.Group(); arm.rotation.x = tilt; piv.add(arm);
      const leaf = mesh(new THREE.ConeGeometry(.07, len, 3, 1), i % 2 ? M.leaf : M.leaf2, 0, len / 2, 0, arm); leaf.scale.set(1, 1, .18);
    }
  } else {
    for (let i = 0; i < 9; i++) mesh(new THREE.IcosahedronGeometry(rnd(.18, .3), 0), i % 2 ? M.leaf : M.leaf2, rnd(-.2, .2), .7 + rnd(0, .55), rnd(-.2, .2), g);
  }
  obstacles.push({ x, z, r: .45 * s + .2 });
  anim.push(t => { g.rotation.z = Math.sin(t * .6 + x) * .012; });
}
function frame(img, w, h, x, y, z, ry, title) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
  mesh(box(w + .12, h + .12, .05), M.gold, 0, 0, -.01, g, false);
  const mat = std({ color: 0xffffff, roughness: .8 }); const pic = mesh(new THREE.PlaneGeometry(w, h), mat, 0, 0, .02, g, false);
  pic.userData.photo = { img, title }; clickables.push(pic); loadTex(IMG(img), t => { mat.map = t; mat.needsUpdate = true; });
  return g;
}

/* Kuchen, Getränke, Frühstück */
function plate(x, y, z, r = .13, p = scene) { return mesh(cyl(r, r * .85, .02, 28), M.white, x, y + .01, z, p); }
function pistachio(x, y, z, ry = 0, p = scene) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  mesh(cyl(.13, .13, .012, 20, false, 0, Math.PI / 4.5), std({ color: 0xb89462, roughness: .9 }), 0, .006, 0, g);
  mesh(cyl(.13, .13, .07, 20, false, 0, Math.PI / 4.5), std({ color: 0xc7d36f, roughness: .7 }), 0, .047, 0, g);
  mesh(cyl(.13, .13, .012, 20, false, 0, Math.PI / 4.5), std({ color: 0x4f6e28, roughness: 1 }), 0, .088, 0, g);
  return g;
}
function redVelvet(x, y, z, ry = 0, p = scene) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  const red = std({ color: 0x6e1424, roughness: .8 }), pink = std({ color: 0xf1b9c2, roughness: .6 });
  for (let i = 0; i < 5; i++) mesh(box(.2, i % 2 ? .016 : .024, .07), i % 2 ? pink : red, 0, .012 + i * .021, 0, g);
  mesh(new THREE.SphereGeometry(.022, 12, 10), std({ color: 0xd2232e, roughness: .4 }), -.03, .13, 0, g);
  mesh(new THREE.SphereGeometry(.016, 10, 8), std({ color: 0xb51d4a, roughness: .6 }), .03, .125, 0, g);
  return g;
}
function mango(x, y, z, r = .065, p = scene) {
  const geo = new THREE.SphereGeometry(r, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2); geo.scale(1.25, 1, 1);
  const c = new THREE.Color(), cols = [], pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const k = pos.getY(i) / r; if (k > .75) c.set(0x5d7f2a); else if (k > .35) c.set(0xc4302b).lerp(new THREE.Color(0x5d7f2a), (k - .35) / .4); else c.set(0xf0a53a).lerp(new THREE.Color(0xc4302b), k / .35); cols.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  return mesh(geo, std({ vertexColors: true, roughness: .15, metalness: .1 }), x, y, z, p);
}
function matcha(x, y, z, berry = true, p = scene) {
  const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
  const layers = berry ? [[0xb3172c, .025], [0xf3efe6, .05], [0x7ea341, .055]] : [[0xf3efe6, .06], [0x8aab4c, .07]];
  let yy = 0; for (const [col, h] of layers) { mesh(cyl(.039, .039, h, 18), std({ color: col, roughness: .5 }), 0, yy + h / 2, 0, g, false); yy += h; }
  mesh(cyl(.045, .042, .15, 18, true), M.glass, 0, .075, 0, g, false);
  const straw = mesh(cyl(.005, .005, .2, 6), M.metal, .015, .14, 0, g, false); straw.rotation.z = -.15;
  return g;
}
function teaGlass(x, y, z, p = scene) {
  const pts = [[0, 0], [.028, 0], [.022, .03], [.02, .05], [.028, .085], [.03, .1]].map(([a, b]) => new THREE.Vector2(a, b));
  mesh(new THREE.LatheGeometry(pts, 18), std({ color: 0x9a2a12, roughness: .1, transparent: true, opacity: .85 }), x, y, z, p, false);
  mesh(cyl(.05, .05, .006, 18), M.glass, x, y - .002, z, p, false);
}
function breakfast(t) {
  const y = .78; const g = new THREE.Group(); g.position.copy(t.position); scene.add(g);
  const cols = [0x6a7d2e, 0x9a2a12, 0xd8b04a, 0xf3efe6, 0x3b2c1e, 0xc96a2a, 0xe9e0c8, 0x8c3a1a];
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, rr = .26; mesh(cyl(.045, .035, .03, 14), M.white, Math.cos(a) * rr, y + .015, Math.sin(a) * rr, g); mesh(cyl(.038, .038, .01, 14), std({ color: cols[i], roughness: .6 }), Math.cos(a) * rr, y + .028, Math.sin(a) * rr, g, false); }
  mesh(cyl(.11, .1, .04, 24), std({ color: 0xb8733e, roughness: .3, metalness: .8 }), 0, y + .02, 0, g); mesh(cyl(.095, .095, .01, 24), std({ color: 0xd65a2a, roughness: .7 }), 0, y + .04, 0, g, false);
  mesh(cyl(.09, .07, .07, 16), std({ color: 0x9c7446, roughness: 1 }), -.18, y + .035, .12, g);
  for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(.045, 10, 8), std({ color: 0xc98a45, roughness: .8 }), -.18 + rnd(-.03, .03), y + .08, .12 + rnd(-.03, .03), g);
  teaGlass(.16, y, .14, g); teaGlass(-.12, y, -.16, g);
}

/* ------------------------------ Szene ------------------------------ */
const loader = new THREE.TextureLoader();
let pending = 0, done = 0, onAllLoaded = null;
function loadTex(url, cb) {
  pending++;
  loader.load(url, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; cb(t); tick(); }, undefined, tick);
  function tick() { done++; const p = el.querySelector('.t-pct'); if (p) p.textContent = Math.round(done / pending * 100) + '%'; if (done >= pending && onAllLoaded) { const f = onAllLoaded; onAllLoaded = null; f(); } }
}

function buildScene() {
  scene = new THREE.Scene();
  T = makeTextures(); mats();
  const W = ROOM.x * 2, D = ROOM.z * 2, H = ROOM.h;

  // Boden, Decke, Wände
  mesh(new THREE.PlaneGeometry(W, D), M.floor, 0, 0, 0, scene, false).rotation.x = -Math.PI / 2;
  const ceil = mesh(new THREE.PlaneGeometry(W, D), M.ceiling, 0, H, 0, scene, false); ceil.rotation.x = Math.PI / 2;
  L.sky = mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, H - .01, .5, scene, false); L.sky.rotation.x = Math.PI / 2;
  mesh(box(W, H, .2), M.plaster, 0, H / 2, -ROOM.z - .1);
  mesh(box(.2, H, D), M.plaster, -ROOM.x - .1, H / 2, 0); mesh(box(.2, H, D), M.plaster, ROOM.x + .1, H / 2, 0);
  // Sockelleisten
  for (const [x, z, w, d] of [[0, -ROOM.z + .01, W, .02], [-ROOM.x + .01, 0, .02, D], [ROOM.x - .01, 0, .02, D]]) mesh(box(w, .1, d), M.darkwood, x, .05, z, scene, false);

  // Front mit Fenstern und Tür
  const fz = ROOM.z;
  for (const s of [-1, 1]) {
    const cx = s * (ROOM.x + DOOR + .35) / 2, w = ROOM.x - DOOR - .35;
    mesh(box(w, .45, .2), M.plaster, cx, .225, fz); mesh(box(w, H - 2.75, .2), M.plaster, cx, (H + 2.75) / 2, fz);
    mesh(box(w, 2.3, .02), M.win, cx, 1.6, fz, scene, false);
    for (let i = 0; i <= 4; i++) mesh(box(.06, 2.3, .1), M.metal, s * (DOOR + .35) + s * i * w / 4, 1.6, fz);
    mesh(box(w, .06, .1), M.metal, cx, .45, fz); mesh(box(w, .06, .1), M.metal, cx, 2.75, fz);
  }
  mesh(box(2 * (DOOR + .35), H - 2.6, .2), M.plaster, 0, (H + 2.6) / 2, fz);
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * (DOOR + .35), 0, fz); scene.add(pivot);
    const leaf = new THREE.Group(); leaf.position.x = -s * (DOOR + .35) / 2; pivot.add(leaf);
    mesh(box(DOOR + .33, 2.55, .03), M.glass, 0, 1.3, 0, leaf, false);
    mesh(box(DOOR + .35, .07, .06), M.metal, 0, .04, 0, leaf); mesh(box(DOOR + .35, .07, .06), M.metal, 0, 2.56, 0, leaf);
    mesh(box(.06, 2.55, .06), M.metal, -s * (DOOR + .35) / 2, 1.3, 0, leaf); mesh(box(.06, 2.55, .06), M.metal, s * (DOOR + .35) / 2, 1.3, 0, leaf);
    mesh(cyl(.015, .015, .8, 8), M.gold, -s * ((DOOR + .35) / 2 - .12), 1.1, .06, leaf);
    doors.push({ pivot, s });
  }
  // Außenfassade
  mesh(box(W + .4, 1.1, .5), std({ color: 0x2b211b, roughness: .7 }), 0, H + .45, fz + .05);
  mesh(box(W + .4, 4.5, .2), M.plaster, 0, 2.25, -ROOM.z - .3);
  const outSign = mesh(new THREE.PlaneGeometry(3.2, 1.4), new THREE.MeshBasicMaterial({ map: T.sign, transparent: true, color: 0xfff2dd }), 0, H + .45, fz + .31, scene, false);
  L.outSign = outSign;

  // Terrasse
  const ter = mesh(new THREE.PlaneGeometry(W + 6, 9), M.pavers, 0, -.001, fz + 4.5, scene, false); ter.rotation.x = -Math.PI / 2;
  const street = mesh(new THREE.PlaneGeometry(80, 40), std({ color: 0x3a3836, roughness: 1 }), 0, -.01, fz + 29, scene, false); street.rotation.x = -Math.PI / 2;
  for (const x of [-6.2, -3, 3, 6.2]) for (const z of [9.6, 11.9]) {
    if (x === -3 && z === 9.6) continue;
    const t = squareTable(x, z);
    if (x === -6.2 && z === 9.6) breakfast(t);
    chair(x, z, 0, 'out', .62); chair(x, z, Math.PI, 'out', .62);
  }
  // Frühstückstisch neben dem Eingang (Station Terrasse)
  const bt = squareTable(-4.5, 10.4); breakfast(bt); chair(-4.5, 10.4, Math.PI / 2, 'out', .62); chair(-4.5, 10.4, -Math.PI / 2, 'out', .62);
  for (const s of [-1, 1]) {
    const pl = new THREE.Group(); pl.position.set(s * (ROOM.x + .6), 0, fz + 4.2); scene.add(pl);
    mesh(box(.5, .5, 7.5), std({ color: 0x55504a, roughness: .9 }), 0, .25, 0, pl);
    for (let i = 0; i < 26; i++) mesh(new THREE.IcosahedronGeometry(rnd(.1, .17), 0), i % 3 ? M.pink : M.leaf2, rnd(-.18, .18), .55 + rnd(0, .12), rnd(-3.6, 3.6), pl, false);
  }
  plant(-2.3, fz + .8, .85, true); plant(2.3, fz + .8, .85, true);
  L.outside = [-5, 0, 5].map(x => { const p = new THREE.PointLight(0xffcf8f, 0, 10, 2); p.position.set(x, 2.9, fz + 1.4); scene.add(p); mesh(box(.18, .3, .12), M.gold, x, 2.95, fz + .18, scene, false); return p; });
  L.string = [];
  for (const side of [-1, 1]) {
    const pts = []; for (let i = 0; i <= 24; i++) { const k = i / 24; pts.push(new THREE.Vector3(side * 8.4, 3.0 - Math.sin(k * Math.PI) * .45, fz + .3 + k * 6.6)); }
    const curve = new THREE.CatmullRomCurve3(pts);
    mesh(new THREE.TubeGeometry(curve, 40, .006, 4), M.metal, 0, 0, 0, scene, false);
    for (let i = 1; i < 24; i += 2) L.string.push(mesh(new THREE.SphereGeometry(.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd28a }), ...curve.getPoint(i / 24).toArray(), scene, false));
    mesh(cyl(.04, .05, 3.1, 8), M.metal, side * 8.4, 1.55, fz + 6.9);
  }

  // Soluna-Wand mit Bogen und Leuchtschrift
  const sh = new THREE.Shape(); sh.moveTo(-2.7, 0); sh.lineTo(2.7, 0); sh.lineTo(2.7, 2.15); sh.absellipse(0, 2.15, 2.7, 1.05, 0, Math.PI, false); sh.lineTo(-2.7, 0);
  const arch = mesh(new THREE.ExtrudeGeometry(sh, { depth: .18, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 40 }), M.plaster, 0, 0, -ROOM.z, scene, false);
  arch.material = M.plaster.clone(); arch.material.color.set(0xf3e7d6);
  const pts = []; for (let i = 0; i <= 40; i++) { const a = Math.PI - i / 40 * Math.PI; pts.push(new THREE.Vector3(Math.cos(a) * 2.76, 2.15 + Math.sin(a) * 1.11, -ROOM.z + .02)); }
  L.archLed = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .02, 6), M.led, 0, 0, 0, scene, false);
  const glow = ctex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,200,120,.75)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  L.glow = mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 0, 2.05, -ROOM.z + .2, scene, false);
  const sign = mesh(new THREE.PlaneGeometry(4.3, 1.9), new THREE.MeshBasicMaterial({ map: T.sign, transparent: true }), 0, 1.95, -ROOM.z + .22, scene, false);
  sign.userData.spot = 'soluna'; clickables.push(sign);
  // Olivenzweig
  for (let i = 0; i < 14; i++) { const lf = mesh(new THREE.ConeGeometry(.03, .22, 4), M.leaf, -2.4 + i * .09, 3.0 - i * .04 + rnd(-.05, .05), -ROOM.z + .3, scene, false); lf.rotation.z = rnd(-1.4, 1.4); lf.scale.z = .3; }
  // Tisch vor der Wand mit Cheesecake
  const st0 = roundTable(0, -5.3); chair(0, -5.3, Math.PI / 2, 'tuft'); chair(0, -5.3, -Math.PI / 2, 'tuft');
  plate(-.12, .78, -5.3, .12); mesh(box(.14, .08, .09), std({ color: 0xf2d9a0, roughness: .7 }), -.12, .83, -5.3);
  for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(.018, 8, 6), std({ color: [0x3a1d4a, 0xb3172c, 0x5a1f6a, 0xd2232e][i] }), -.16 + i * .025, .885, -5.3 + rnd(-.02, .02));
  mesh(cyl(.045, .035, .07, 16), M.white, .14, .815, -5.25);

  // Vitrine
  const vx = -6, vz = -5.35, vw = 4.8;
  mesh(box(vw, .95, .9), M.darkwood, vx, .475, vz); mesh(box(vw + .04, .04, .94), M.marble, vx, .97, vz);
  mesh(box(vw, .62, .86), M.glass, vx, 1.3, vz, scene, false);
  for (const yy of [1.0, 1.25]) mesh(box(vw - .1, .015, .8), M.glass, vx, yy, vz, scene, false);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(box(.03, .62, .03), M.chrome, vx + a * vw / 2, 1.3, vz + b * .43, scene, false);
  mesh(box(vw, .03, .86), M.chrome, vx, 1.62, vz, scene, false);
  L.vitLed = mesh(box(vw - .1, .01, .04), M.led, vx, 1.6, vz + .35, scene, false);
  const cakeCols = [[0x3b2216, 0x2a160e], [0x6b1f3a, 0xb3172c], [0xc7d36f, 0x4f6e28], [0xf2d9a0, 0xb3172c], [0xe8b3c0, 0xffffff]];
  for (let i = 0; i < 7; i++) {
    const [c1, c2] = cakeCols[i % 5], x = vx - vw / 2 + .4 + i * .66;
    mesh(cyl(.15, .15, .12, 28), std({ color: c1, roughness: .7 }), x, 1.07 + .01, vz - .12);
    mesh(new THREE.SphereGeometry(.03, 10, 8), std({ color: c2, roughness: .4 }), x, 1.15, vz - .12);
    const r2 = i % 3; const yy = 1.27;
    if (r2 === 0) mango(x - .12, yy, vz + .12, .055); else if (r2 === 1) { mesh(cyl(.05, .05, .09, 18), std({ color: 0xc7d36f, roughness: .6 }), x - .12, yy + .045, vz + .12); mesh(new THREE.SphereGeometry(.025, 10, 8), std({ color: 0xd2232e }), x - .12, yy + .1, vz + .12); }
    else { const gg = mango(x - .12, yy, vz + .12, .055); gg.material = gg.material.clone(); gg.material.color.set(0xffd0d0); }
    if (i % 2) mango(x + .14, yy, vz + .1, .05);
  }
  mesh(box(1.4, .05, .5), std({ map: T.baklava, roughness: .6 }), vx + 1.4, .64, vz + .05);
  L.vitLight = new THREE.PointLight(0xffe2b0, 3, 4, 2); L.vitLight.position.set(vx, 1.5, vz + .2); scene.add(L.vitLight);
  obstacles.push({ box: [vx - vw / 2 - .25, vx + vw / 2 + .25, vz - .7, vz + .7] });
  frame('vitrine', .8, 1.0, -8.95, 1.75, -3.2, Math.PI / 2, 'Die Vitrine');

  // Matcha-Bar
  const bx = 6, bz = -5.4, bw = 4.8;
  mesh(box(bw, 1.0, .8), M.white, bx, .5, bz);
  for (let i = 0; i < 24; i++) mesh(box(.12, .96, .03), M.wood, bx - bw / 2 + .1 + i * .2, .5, bz + .41, scene, false);
  mesh(box(bw + .06, .05, .86), M.marble, bx, 1.03, bz);
  const em = new THREE.Group(); em.position.set(bx + 1.2, 1.05, bz - .1); scene.add(em);
  mesh(box(.7, .42, .45), M.chrome, 0, .21, 0, em); mesh(box(.72, .06, .47), M.metal, 0, .45, 0, em);
  for (const a of [-.18, .18]) mesh(cyl(.035, .035, .1, 12), M.metal, a, .12, .26, em);
  for (let i = 0; i < 6; i++) matcha(bx - 1.9 + i * .22, 1.055, bz + .22, i % 2 === 0);
  for (let i = 0; i < 3; i++) mesh(cyl(.07, .07, .22, 16), M.glass, bx - .1 + i * .2, 1.165, bz - .2, scene, false);
  mesh(box(bw - .4, .04, .28), M.wood, bx, 2.0, -ROOM.z + .14); mesh(box(bw - .4, .04, .28), M.wood, bx, 2.45, -ROOM.z + .14);
  for (let i = 0; i < 9; i++) mesh(cyl(.05, .05, .14 + (i % 3) * .04, 12), i % 3 ? M.white : std({ color: 0x6b8a3a, roughness: .6 }), bx - 2 + i * .5, 2.1 + (i % 3) * .02, -ROOM.z + .14);
  for (let i = 0; i < 5; i++) mesh(new THREE.IcosahedronGeometry(.1, 0), M.leaf2, bx - 1.9 + i * .95, 2.55, -ROOM.z + .14, scene, false);
  const menu = mesh(new THREE.PlaneGeometry(.9, 1.2), std({ map: T.menu, roughness: .9 }), 8.94, 1.75, -3.1, scene, false); menu.rotation.y = -Math.PI / 2;
  obstacles.push({ box: [bx - bw / 2 - .25, bx + bw / 2 + .25, bz - .7, bz + .65] });

  // Tische im Gastraum
  const layout = [[-6, -1.6, 'tuft'], [-3, -1.6, 'wood'], [3, -1.8, 'tuft'], [6, -1.6, 'wood'], [-6, 1.5, 'wood'], [3, 1.5, 'wood'], [6, 1.5, 'tuft'], [-6, 4.6, 'tuft'], [-3, 4.4, 'wood'], [3, 4.6, 'tuft'], [6, 4.6, 'wood']];
  for (const [x, z, k] of layout) {
    roundTable(x, z);
    const n = k === 'tuft' ? 2 : 3;
    for (let i = 0; i < n; i++) chair(x, z, (n === 2 ? Math.PI / 2 : Math.PI / 6) + i * Math.PI * 2 / n, k);
  }
  // Kaffeeklatsch-Tisch
  plate(3.08, .78, -1.72, .14); pistachio(3.08, .8, -1.72, 1.2); plate(2.82, .78, -1.95, .14); mango(2.82, .8, -1.95);
  plate(2.8, .78, -1.62, .14); redVelvet(2.8, .8, -1.62, .3);
  matcha(3.3, .78, -2.0, true); matcha(3.32, .78, -1.5, false);
  // Lachs-Frühstück am reservierten Tisch
  plate(-3, .78, 4.4, .2); mesh(box(.16, .02, .1), std({ color: 0xf08a6a, roughness: .5 }), -3.02, .8, 4.38); mesh(new THREE.SphereGeometry(.03, 12, 10), M.white, -2.88, .82, 4.48); mesh(cyl(.05, .05, .02, 14), std({ color: 0xe0a030, roughness: .2 }), -3.1, .8, 4.5);
  teaGlass(-2.75, .78, 4.25);
  const card = mesh(new THREE.PlaneGeometry(.2, .125), new THREE.MeshBasicMaterial({ map: T.reserved }), -3, .86, 4.12, scene, false); card.rotation.x = -.3;
  anim.push(t => { card.position.y = .86 + Math.sin(t * 2) * .006; });
  // Frühstück und Matcha an weiteren Tischen
  matcha(-6.1, .78, -1.5, true); matcha(-5.9, .78, -1.7, false); pistachio(6, .8, 1.5, .4); plate(6, .78, 1.5, .14);
  matcha(-6, .78, 4.6, true); teaGlass(6.1, .78, 4.6); teaGlass(5.9, .78, 4.5);

  // Pflanzen, Ballons
  plant(-8.3, -6.3, 1.3, true); plant(8.3, -6.3, 1.3, true); plant(-8.3, 6.3, 1.1); plant(8.3, 6.3, 1.1); plant(-3.6, -6.4, 1); plant(3.6, -6.4, 1);
  plant(-8.2, 2.3, .9);
  const bal = new THREE.Group(); bal.position.set(7.6, 0, 6); scene.add(bal);
  for (let i = 0; i < 5; i++) { const b = mesh(new THREE.SphereGeometry(.22, 18, 14), i % 2 ? M.gold : M.cream, rnd(-.35, .35), 2.6 + rnd(0, .5), rnd(-.35, .35), bal, false); b.scale.y = 1.15; anim.push(t => { b.position.y += Math.sin(t * 1.3 + i) * .0006; }); }

  // Galerie
  frame('kuchen-tisch', .8, 1.0, 8.95, 1.7, -0.2, -Math.PI / 2, 'Kaffeeklatsch');
  frame('fruehstueck-lachs', .8, 1.0, 8.95, 1.7, 1.4, -Math.PI / 2, 'Lachs-Teller');
  frame('pistazien-cheesecake', .8, 1.0, 8.95, 1.7, 3.0, -Math.PI / 2, 'Pistazien-Cheesecake');
  frame('salat', .8, 1.0, 8.95, 1.7, 4.6, -Math.PI / 2, 'Hähnchen-Salat');
  frame('matcha-latte', .8, 1.0, -8.95, 1.7, -0.2, Math.PI / 2, 'Matcha Latte');
  frame('fruehstueck-tuerkisch', .8, 1.0, -8.95, 1.7, 1.4, Math.PI / 2, 'Türkisches Frühstück');
  frame('matcha-duo', 1.18, 1.0, -8.95, 1.7, 3.2, Math.PI / 2, 'Strawberry Matcha');

  // Pendelleuchten
  const lampPos = [[-6, 0], [-3, -1.6], [3, -1.8], [6, 0], [-6, 4.6], [3, 4.6], [-3, 4.4], [6, 4.6]];
  L.bulbs = [];
  for (const [x, z] of lampPos) {
    mesh(cyl(.006, .006, .9, 4), M.metal, x, H - .45, z, scene, false);
    mesh(new THREE.SphereGeometry(.22, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), std({ color: 0xf7f2ea, roughness: .5, side: THREE.DoubleSide }), x, H - .9, z, scene, false);
    L.bulbs.push(mesh(new THREE.SphereGeometry(.07, 12, 10), M.led, x, H - .93, z, scene, false));
  }
  L.points = [[-4.5, 0], [4.5, 0], [-4.5, 4.5], [4.5, 4.5], [0, 2]].map(([x, z]) => { const p = new THREE.PointLight(0xffd8a8, 6, 9, 2); p.position.set(x, H - 1.1, z); scene.add(p); return p; });
  L.signLight = new THREE.PointLight(0xffc77a, 6, 6, 2); L.signLight.position.set(0, 2.2, -ROOM.z + 1); scene.add(L.signLight);

  // Licht und Himmel
  L.hemi = new THREE.HemisphereLight(0xfff4e6, 0x8a7458, 1.4); scene.add(L.hemi);
  L.sun = new THREE.DirectionalLight(0xfff0d8, 2.6); L.sun.position.set(6, 9, 18); L.sun.target.position.set(0, 0, 0); scene.add(L.sun, L.sun.target);
  if (!coarse) { L.sun.castShadow = true; L.sun.shadow.mapSize.set(2048, 2048); Object.assign(L.sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 }); L.sun.shadow.bias = -.0004; L.sun.shadow.normalBias = .02; }
  const starG = new THREE.BufferGeometry(), sp = []; for (let i = 0; i < 700; i++) { const a = rnd(0, Math.PI * 2), e = rnd(.08, 1.2), r = 90; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  starG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  L.stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: 0xfff6e0, size: .35, sizeAttenuation: true })); scene.add(L.stars);
  L.moon = mesh(new THREE.SphereGeometry(2.2, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff3d6 }), -30, 34, 70, scene, false);

  // Stationsringe
  const ringGeo = new THREE.RingGeometry(.26, .34, 40); ringGeo.rotateX(-Math.PI / 2);
  SPOTS.forEach((s, i) => {
    const r = mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xe2b673, transparent: true, opacity: .9, depthWrite: false }), s.at[0], .02, s.at[1], scene, false);
    r.userData.spotIndex = i; clickables.push(r); s.ring = r;
    anim.push(t => { const k = (t * .6 + i * .13) % 1; r.scale.setScalar(1 + k * .5); r.material.opacity = .9 * (1 - k); });
  });
  applyTheme();
}

function applyTheme() {
  if (!scene) return;
  const night = document.documentElement.classList.contains('night');
  scene.background = new THREE.Color(night ? 0x0b1020 : 0xcfe3ef);
  scene.fog = new THREE.Fog(scene.background, 30, 110);
  L.hemi.intensity = night ? .35 : 1.5; L.hemi.color.set(night ? 0x8a93b8 : 0xfff4e6);
  L.sun.intensity = night ? .25 : 2.8; L.sun.color.set(night ? 0x9fb2ff : 0xfff0d8); L.sun.position.set(night ? -8 : 6, night ? 14 : 9, 18);
  L.points.forEach(p => p.intensity = night ? 9 : 3.5);
  L.signLight.intensity = night ? 9 : 4; L.vitLight.intensity = night ? 4 : 2.5;
  L.sky.material.color.set(night ? 0x1a2238 : 0xffffff);
  L.stars.visible = L.moon.visible = night;
  L.outside.forEach(p => p.intensity = night ? 10 : 0);
  L.string.forEach(b => b.material.color.set(night ? 0xffd28a : 0x8a7a66));
  L.glow.material.opacity = night ? 1 : .55;
  renderer && (renderer.toneMappingExposure = night ? 1.05 : 1.0);
}

/* ------------------------------ Steuerung ------------------------------ */
function resolve(p, prev) {
  const inside = p.z < ROOM.z;
  p.x = THREE.MathUtils.clamp(p.x, -ROOM.x + .45, ROOM.x - .45);
  p.z = THREE.MathUtils.clamp(p.z, -ROOM.z + .45, ROOM.z + 6.8);
  if (p.z > ROOM.z - .45 && p.z < ROOM.z + .45 && Math.abs(p.x) > DOOR - .15) {
    if (prev.z <= ROOM.z - .45 || prev.z >= ROOM.z + .45) p.z = prev.z; else p.x = Math.sign(p.x) * (DOOR - .15);
  }
  for (const o of obstacles) {
    if (o.box) { const [x1, x2, z1, z2] = o.box; if (p.x > x1 && p.x < x2 && p.z > z1 && p.z < z2) { const d = [p.x - x1, x2 - p.x, p.z - z1, z2 - p.z], m = Math.min(...d); if (m === d[0]) p.x = x1; else if (m === d[1]) p.x = x2; else if (m === d[2]) p.z = z1; else p.z = z2; } }
    else { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz); if (d < o.r) { const k = o.r / (d || 1); p.x = o.x + dx * k; p.z = o.z + dz * k; } }
  }
  return inside;
}
function lookAtAngles(from, to) { const d = new THREE.Vector3().subVectors(to, from); return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) }; }
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function tweenTo(pos, look, dur = 1.8, after) {
  const a = lookAtAngles(new THREE.Vector3(...pos), new THREE.Vector3(...look));
  let dy = a.yaw - st.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  st.walk = null;
  const portrait = el.clientHeight > el.clientWidth;
  st.tween = { t: 0, dur: reduce ? .01 : dur, p0: st.pos.clone(), p1: new THREE.Vector3(...pos), y0: st.yaw, y1: st.yaw + dy, q0: st.pitch, q1: a.pitch - (portrait && after ? .2 : 0), after };
}
function goSpot(i) {
  st.spot = i; const s = SPOTS[i];
  el.querySelector('.t-nav span').textContent = `${i + 1} / ${SPOTS.length} · ${s.label}`;
  SPOTS.forEach((x, k) => x.btn.classList.toggle('cur', k === i));
  hideCard(true);
  tweenTo(s.view[0], s.view[1], 2.0, () => showCard(s));
}
function showCard(s, photo) {
  const c = el.querySelector('.t-card');
  c.querySelector('img').src = IMG(photo ? photo.img : s.img); c.querySelector('img').alt = photo ? photo.title : s.title;
  c.querySelector('.t-tag').textContent = photo ? 'Foto aus dem Café' : s.tag;
  c.querySelector('h3').textContent = photo ? photo.title : s.title;
  c.querySelector('p').textContent = photo ? 'Ein echtes Foto aus dem Soluna.' : s.text;
  const act = c.querySelector('.t-actions'); act.innerHTML = '';
  const add = (txt, fn, fill) => { const b = document.createElement('button'); b.textContent = txt; if (fill) b.className = 'fill'; b.onclick = fn; act.appendChild(b); };
  if (!photo && s.cta || !photo && s.id === 'kuchen') add('Tisch reservieren', () => { close(); setTimeout(() => document.getElementById('reservieren')?.scrollIntoView({ behavior: 'smooth' }), 400); }, true);
  if (!photo) add('Nächste Station', () => goSpot((st.spot + 1) % SPOTS.length), !s.cta && s.id !== 'kuchen');
  c.hidden = false; requestAnimationFrame(() => c.classList.add('on'));
}
function hideCard(quick) { const c = el.querySelector('.t-card'); c.classList.remove('on'); if (quick === true) c.hidden = true; else setTimeout(() => { if (!c.classList.contains('on')) c.hidden = true; }, 500); }

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(e) {
  const r = renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera); return ray;
}
function bindControls() {
  const cv = renderer.domElement; let down = null, moved = 0;
  cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch }; moved = 0; cv.setPointerCapture(e.pointerId); cv.classList.add('drag'); });
  cv.addEventListener('pointermove', e => {
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y; moved = Math.max(moved, Math.hypot(dx, dy));
      if (moved > 4) { st.tween = null; const k = coarse ? .005 : .0035; st.yaw = down.yaw + dx * k; st.pitch = THREE.MathUtils.clamp(down.pitch + dy * k, -1.2, 1.2); }
    } else if (!coarse) {
      const hit = pick(e).intersectObjects(clickables, false)[0]; cv.classList.toggle('ptr', !!hit);
    }
  });
  const up = e => {
    cv.classList.remove('drag'); if (!down) return; const wasClick = moved < 6; down = null; if (!wasClick) return;
    const rc = pick(e), hit = rc.intersectObjects(clickables, false)[0];
    if (hit) {
      const u = hit.object.userData;
      if (u.spotIndex !== undefined) return goSpot(u.spotIndex);
      if (u.spot) return goSpot(SPOTS.findIndex(s => s.id === u.spot));
      if (u.photo) { const wp = hit.object.getWorldPosition(new THREE.Vector3()), n = new THREE.Vector3(0, 0, 1).applyQuaternion(hit.object.getWorldQuaternion(new THREE.Quaternion())); const p = wp.clone().add(n.multiplyScalar(1.7)); p.y = EYE; resolve(p, st.pos.clone()); tweenTo(p.toArray(), wp.toArray(), 1.4, () => showCard(null, u.photo)); return; }
    }
    const fl = rc.ray.direction.y < -0.02 ? rc.ray.origin.clone().add(rc.ray.direction.clone().multiplyScalar(-rc.ray.origin.y / rc.ray.direction.y)) : null;
    if (fl && fl.distanceTo(st.pos) < 18) { fl.y = EYE; st.tween = null; st.walk = fl; hideCard(); }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { down = null; cv.classList.remove('drag'); });
  cv.addEventListener('wheel', e => { e.preventDefault(); const f = new THREE.Vector3(-Math.sin(st.yaw), 0, -Math.cos(st.yaw)); const prev = st.pos.clone(); st.pos.addScaledVector(f, -Math.sign(e.deltaY) * .35); resolve(st.pos, prev); st.tween = null; }, { passive: false });
  addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') { el.querySelector('.t-card').classList.contains('on') ? hideCard() : close(); return; }
    if (e.target.closest && e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return;
    st.keys[e.key.toLowerCase()] = true; if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
  });
  addEventListener('keyup', e => { st.keys[e.key.toLowerCase()] = false; });
  addEventListener('resize', size);
}

/* ------------------------------ Schleife ------------------------------ */
function size() { if (!renderer) return; const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 78 : 62; camera.updateProjectionMatrix(); }
const v3 = new THREE.Vector3();
function frameLoop(now) {
  raf = requestAnimationFrame(frameLoop);
  const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; const t = now / 1000;
  // Tastatur
  const k = st.keys, f = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0), sd = (k.d ? 1 : 0) - (k.a ? 1 : 0), turn = (k.arrowleft || k.q ? 1 : 0) - (k.arrowright || k.e ? 1 : 0);
  if (f || sd || turn) {
    st.tween = null; st.walk = null; st.yaw += turn * dt * 1.6;
    const prev = st.pos.clone();
    st.pos.x += (-Math.sin(st.yaw) * f + Math.cos(st.yaw) * sd) * dt * 2.4; st.pos.z += (-Math.cos(st.yaw) * f - Math.sin(st.yaw) * sd) * dt * 2.4;
    resolve(st.pos, prev);
  }
  if (st.walk) {
    const prev = st.pos.clone(), d = v3.subVectors(st.walk, st.pos); d.y = 0; const dist = d.length();
    if (dist < .05) st.walk = null; else {
      const tgtYaw = Math.atan2(-d.x, -d.z); let dy = Math.atan2(Math.sin(tgtYaw - st.yaw), Math.cos(tgtYaw - st.yaw)); st.yaw += dy * Math.min(1, dt * 3);
      st.pos.addScaledVector(d.normalize(), Math.min(dist, dt * 2.6)); resolve(st.pos, prev);
      if (st.pos.distanceTo(prev) < dt * .3) st.walk = null;
    }
  }
  if (st.tween) {
    const w = st.tween; w.t += dt / w.dur; const e = ease(Math.min(1, w.t));
    st.pos.lerpVectors(w.p0, w.p1, e); st.yaw = w.y0 + (w.y1 - w.y0) * e; st.pitch = w.q0 + (w.q1 - w.q0) * e;
    if (w.t >= 1) { st.tween = null; w.after && w.after(); }
  }
  const bob = st.walk || f || sd ? Math.sin(t * 9) * .012 : 0;
  camera.position.set(st.pos.x, st.pos.y + bob, st.pos.z); camera.rotation.set(st.pitch, st.yaw, 0, 'YXZ');
  // Türen öffnen sich, wenn man nah ist
  const near = Math.abs(st.pos.z - ROOM.z) < 3.2 && Math.abs(st.pos.x) < 3;
  for (const d of doors) { const target = near || st.intro ? d.s * 1.35 : 0; d.pivot.rotation.y += (target - d.pivot.rotation.y) * Math.min(1, dt * 3); }
  anim.forEach(fn => fn(t));
  renderer.render(scene, camera);
  // Beschriftungen
  const W = el.clientWidth, H = el.clientHeight;
  SPOTS.forEach(s => {
    v3.set(s.at[0], .9, s.at[1]); const dist = v3.distanceTo(camera.position); v3.project(camera);
    const vis = v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1 && dist < 15 && dist > .9;
    s.btn.hidden = !vis; if (vis) { s.btn.style.transform = `translate(${(v3.x + 1) / 2 * W}px,${(1 - v3.y) / 2 * H}px) translate(-50%,-50%)`; s.btn.style.opacity = Math.min(1, (15 - dist) / 4); }
  });
}

/* ------------------------------ Öffnen/Schließen ------------------------------ */
let returnFocus = null;
function build() {
  makeUI();
  const cv = el.querySelector('.t-cv');
  try {
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
  } catch (err) {
    el.querySelector('.t-load').innerHTML = '<p class="t-err">Dein Browser unterstützt leider keine 3D-Grafik (WebGL). Schau dir stattdessen unsere Galerie an.</p>';
    return false;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !coarse; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  camera = new THREE.PerspectiveCamera(62, 1, .05, 200); camera.rotation.order = 'YXZ';
  buildScene(); bindControls(); size();
  mo = new MutationObserver(applyTheme); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else if (open) { last = performance.now(); raf = requestAnimationFrame(frameLoop); } });
  return true;
}
function intro() {
  st.pos.set(0, EYE, 14.2); st.yaw = 0; st.pitch = .06; st.intro = true;
  const ld = el.querySelector('.t-load'); ld.classList.add('done');
  setTimeout(() => {
    tweenTo([0, EYE, 3.6], [0, 1.9, -7], reduce ? .01 : 4.2, () => { st.intro = false; el.querySelector('.t-nav span').textContent = 'Stationen'; setTimeout(() => el.querySelector('.t-hint').style.opacity = 0, 5000); });
  }, reduce ? 0 : 700);
}
export function openTour() {
  returnFocus = document.activeElement;
  if (!built) { if (!build()) { el.classList.add('on'); open = true; return; } built = true; }
  el.classList.add('on'); open = true; document.documentElement.style.overflow = 'hidden';
  el.querySelector('.t-close').focus();
  if (!el.dataset.started) {
    el.dataset.started = '1';
    let fired = false; const go = () => { if (!fired) { fired = true; intro(); } };
    if (done >= pending) setTimeout(go, 300); else { onAllLoaded = go; setTimeout(go, 6000); }
  }
  size(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frameLoop);
}
export function close() {
  open = false; el.classList.remove('on'); cancelAnimationFrame(raf); document.documentElement.style.overflow = ''; st.keys = {};
  returnFocus && returnFocus.focus && returnFocus.focus();
}
export const _debug = { st, SPOTS, goSpot, get scene() { return scene; } };
