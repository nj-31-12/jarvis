// Soluna – begehbarer 3D-Rundgang (Three.js, lokal gehostet)
// Nachgebaut nach echten Fotos und Video aus dem Café: Holzwolle-Decke mit Downlights, Lichthof mit Olivenbaum
// und grüner Samt-Lounge, Bar mit Putzfront, SOLUNA-Schild über den Vitrinen, beleuchtete Bogen-Nischen,
// Halbmond-Relief, Terrasse. Mit Bodenspiegelung (Environment Map) und Leucht-Effekt (Bloom).
import * as THREE from '../vendor/three.module.min.js';
import { RoomEnvironment } from '../vendor/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from '../vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/jsm/postprocessing/OutputPass.js';

const IMG = n => `img/${n}-720.webp`;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const EYE = 1.6, ROOM = { x: 10, z: 7, h: 3.3 }, DOOR = 0.95;
const TREE = [1.5, 0];

const SPOTS = [
  { id: 'terrasse', label: 'Terrasse', at: [-4.5, 10.4], view: [[-1.6, EYE, 12.8], [-4.6, 0.75, 10.4]], img: 'fruehstueck-tuerkisch', tag: 'Draußen',
    title: 'Frühstück auf der Terrasse', text: 'Ein Tisch voller kleiner Schalen: Menemen in der Kupferpfanne, Käse, Oliven, Honig, frisches Brot und Çay im Tulpenglas.' },
  { id: 'eingang', label: 'Eingang', at: [0, 8.3], view: [[0, EYE, 10.4], [0, 1.7, 0]], img: 'innen-fenster', tag: 'Willkommen',
    title: 'Komm rein', text: 'Große Fenster, warmes Licht, Holzwolle-Decke und viel Grün. Geh einfach durch die Tür und schau dich um.' },
  { id: 'olive', label: 'Olivenbaum', at: [TREE[0], 3.9], view: [[TREE[0] + .4, EYE, 5.2], [TREE[0], 1.9, 0]], img: 'innen-olivenbaum', tag: 'Herzstück',
    title: 'Der Olivenbaum im Lichthof', text: 'Unter dem Glasdach wächst ein echter Olivenbaum, rundherum die grüne Samt-Lounge. Der gemütlichste Platz im Haus.' },
  { id: 'vitrine', label: 'Vitrine', at: [-1, -3.9], view: [[-1, EYE, -2.5], [-1, 1.55, -7]], img: 'soluna-schild', tag: 'Patisserie',
    title: 'Unter dem goldenen Schild', text: 'Zwei Vitrinen voller Torten, Törtchen und Baklava. Jeden Tag ein bisschen anders.' },
  { id: 'bar', label: 'Bar', at: [-6.6, -3.7], view: [[-5.9, EYE, -2.5], [-6.7, 1.3, -6.8]], img: 'bar', tag: 'Kaffee & Matcha',
    title: 'Die Bar', text: 'Kaffee, Matcha-Kreationen, Çay und frische Limonaden. Hinter der Putzfront mit warmem Licht.' },
  { id: 'nischen', label: 'Bogen-Nischen', at: [-6.6, .4], view: [[-5.4, EYE, .5], [-10, 1.35, .4]], img: 'bogen-nischen', tag: 'Ruhige Ecke',
    title: 'Die Bogen-Nischen', text: 'Beleuchtete Bögen, Lederstühle und kleine Holztische. Perfekt für Kaffee zu zweit.' },
  { id: 'kuchen', label: 'Kaffeeklatsch', at: [4.9, -2.85], view: [[4.95, 1.42, -3.3], [4.2, .78, -4.4]], img: 'kuchen-tisch', tag: 'Lieblingstisch',
    title: 'Red Velvet, Pistazie, Mango', text: 'Der Klassiker unserer Gäste: drei Kuchen zum Teilen und zwei Matcha auf Eis.' },
  { id: 'reservieren', label: 'Dein Tisch', at: [5.6, 3.2], view: [[5.35, 1.45, 3.55], [7.1, .8, 3.2]], img: 'innen-fenster', tag: 'Reserviert',
    title: 'Dieser Tisch könnte deiner sein', text: 'Wähle Tag, Uhrzeit und Personen. Wir bestätigen deine Reservierung so schnell wie möglich.', cta: true },
];

let el, renderer, scene, camera, composer, bloom, raf = 0, open = false, built = false, last = 0, mo;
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
function ctex(w, h, draw, rep, color = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);
function speckle(g, w, h, n, a, dark = '60,40,20') { for (let i = 0; i < n; i++) { const v = rnd(-a, a); g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(${dark},${-v})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3)); } }
function blotch(g, w, h, n, rmin, rmax, light, dark, amin, amax) {
  for (let i = 0; i < n; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(rmin, rmax), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${Math.random() > .5 ? light : dark},${rnd(amin, amax)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
}
// Grauwert-Rauschen als Relief (Putz, Bouclé, Travertin)
function bumpTex(n, scale, rep, size = 512) {
  return ctex(size, size, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); blotch(g, w, h, n, scale * .4, scale, '255,255,255', '0,0,0', .08, .35); speckle(g, w, h, size * 12, .25, '0,0,0'); }, rep, false);
}
function sunGlyph(g, cx, cy, r, gold, dark) {
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < 22; i++) { const a = -Math.PI / 2 + i / 21 * Math.PI, l = i % 2 ? 1.38 : 1.62, wv = Math.sin(i * 1.7) * .08; g.strokeStyle = gold; g.lineWidth = r * .09; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 1.08, cy + Math.sin(a) * r * 1.08); g.quadraticCurveTo(cx + Math.cos(a + wv) * r * 1.3, cy + Math.sin(a + wv) * r * 1.3, cx + Math.cos(a + wv * 2) * r * l, cy + Math.sin(a + wv * 2) * r * l); g.stroke(); }
  g.fillStyle = gold; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = dark; g.beginPath(); g.arc(cx, cy, r * .86, Math.PI / 2, Math.PI * 1.5); g.arc(cx + r * .1, cy, r * .86, Math.PI * 1.5, Math.PI / 2, true); g.fill();
  g.restore();
}
function makeTextures() {
  const T = {};
  T.floor = ctex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#cfc6ba'; g.fillRect(0, 0, w, h);
    blotch(g, w, h, 120, 60, 200, '245,240,232', '160,145,128', .02, .07); speckle(g, w, h, 9000, .035);
    g.strokeStyle = 'rgba(95,85,75,.55)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2);
  }, [ROOM.x * 2 / 1.2, ROOM.z * 2 / 1.2]);
  T.ceiling = ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#b99a72'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const x = rnd(0, w), y = rnd(0, h), a = rnd(0, Math.PI), l = rnd(4, 14); g.strokeStyle = `hsla(${rnd(28, 40)},${rnd(30, 50)}%,${rnd(45, 78)}%,.8)`; g.lineWidth = rnd(.6, 1.6); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    g.fillStyle = '#e9e2d6'; g.fillRect(0, 0, w, 6); g.fillRect(0, 0, 6, h);
  }, [ROOM.x * 2 / 1.25, ROOM.z * 2 / 1.25]);
  T.ceilingBump = ctex(256, 256, (g, w, h) => { g.fillStyle = '#777'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { const x = rnd(0, w), y = rnd(0, h), a = rnd(0, Math.PI); g.strokeStyle = `rgba(255,255,255,${rnd(.2, .7)})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); g.stroke(); } g.fillStyle = '#fff'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); }, [ROOM.x * 2 / 1.25, ROOM.z * 2 / 1.25], false);
  T.plasterBump = bumpTex(240, 70, [3, 2]);
  T.roughBump = bumpTex(420, 40, [1, 1]);
  T.boucle = bumpTex(30, 10, [4, 4], 256);
  T.wall = ctex(512, 512, (g, w, h) => { g.fillStyle = '#ece3d4'; g.fillRect(0, 0, w, h); blotch(g, w, h, 60, 30, 110, '255,252,245', '200,180,150', .04, .1); speckle(g, w, h, 4000, .03); }, [6, 2]);
  T.stone = ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#e3dacc'; g.fillRect(0, 0, w, h); blotch(g, w, h, 60, 20, 90, '250,246,240', '170,150,125', .05, .15);
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(170,150,125,${rnd(.08, .22)})`; g.lineWidth = rnd(.5, 2); g.beginPath(); const y = rnd(0, h); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rnd(-20, 20), w * .6, y + rnd(-20, 20), w, y + rnd(-25, 25)); g.stroke(); }
    speckle(g, w, h, 3000, .05);
  });
  T.velvetBump = ctex(512, 64, (g, w, h) => { for (let x = 0; x < w; x++) { const v = 128 + Math.cos(x / w * Math.PI * 2 * 16) * 110; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); } }, null, false);
  T.velvetBump.wrapS = THREE.RepeatWrapping;
  T.tuft = ctex(256, 256, (g, w, h) => { g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const cx = x * 64 + (y % 2) * 32, cy = y * 64, gr = g.createRadialGradient(cx, cy, 2, cx, cy, 30); gr.addColorStop(0, '#000'); gr.addColorStop(.3, '#555'); gr.addColorStop(1, 'rgba(200,200,200,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 30, 0, 7); g.fill(); } }, [2, 2], false);
  T.flute = ctex(256, 32, (g, w, h) => { for (let x = 0; x < w; x++) { const v = 128 + Math.cos(x / w * Math.PI * 2 * 24) * 120; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); } }, null, false);
  T.pavers = ctex(512, 512, (g, w, h) => { g.fillStyle = '#4f4b47'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) { let x = (r % 2) * -32; while (x < w) { const bw = rnd(50, 110); g.fillStyle = `hsl(30,${rnd(3, 8)}%,${rnd(38, 52)}%)`; g.fillRect(x + 2, r * 64 + 2, bw - 4, 60); x += bw; } } speckle(g, w, h, 5000, .08); }, [6, 3]);
  // SOLUNA-Schild wie im Laden: goldene Buchstaben, Sonne mit dunkler Hälfte, warmer Lichtkranz
  T.sign = ctex(2048, 600, (g, w, h) => {
    const gold = g.createLinearGradient(0, 120, 0, 460); gold.addColorStop(0, '#f6dc9c'); gold.addColorStop(.5, '#c8963f'); gold.addColorStop(1, '#8a5f22');
    g.font = '400 300px Jost, "Century Gothic", system-ui, sans-serif'; g.textBaseline = 'alphabetic';
    const parts = [['S'], ['sun'], ['L'], ['U'], ['N'], ['a']], sp = 18;
    const wd = p => p === 'sun' ? 280 : g.measureText(p).width + sp; let x = (w - parts.reduce((s, [p]) => s + wd(p), 0)) / 2; const base = 420;
    for (const pass of [0, 1]) {
      let xx = x; g.shadowColor = 'rgba(255,196,110,.95)'; g.shadowBlur = pass ? 18 : 80;
      for (const [p] of parts) { if (p === 'sun') sunGlyph(g, xx + 135, base - 105, 92, gold, '#3a2412'); else { g.fillStyle = gold; g.fillText(p, xx, base); } xx += wd(p); }
    }
  });
  T.menu = ctex(768, 1024, (g, w, h) => {
    g.fillStyle = '#f7f1e8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b98a48'; g.lineWidth = 5; g.strokeRect(24, 24, w - 48, h - 48);
    g.fillStyle = '#3b2617'; g.textAlign = 'center'; g.font = 'italic 400 80px "Cormorant Garamond", serif'; g.fillText('Kaffee & Matcha', w / 2, 150);
    g.font = '300 40px Jost, sans-serif'; ['Strawberry Matcha', 'Iced Matcha Latte', 'Matcha Latte', 'Cappuccino', 'Latte Macchiato', 'Çay', 'Limonade'].forEach((t, i) => { g.fillStyle = '#b98a48'; g.fillText('✦', w / 2, 210 + i * 104); g.fillStyle = '#3b2617'; g.fillText(t, w / 2, 250 + i * 104); });
  });
  T.reserved = ctex(256, 160, (g, w, h) => { g.fillStyle = '#fbf6ef'; g.fillRect(0, 0, w, h); g.fillStyle = '#86591f'; g.textAlign = 'center'; g.font = 'italic 52px "Cormorant Garamond", serif'; g.fillText('Reserviert', w / 2, 92); g.font = '300 22px Jost, sans-serif'; g.fillText('für dich', w / 2, 130); });
  T.relief = ctex(1024, 512, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h, 40, w / 2, h, w / 2); gr.addColorStop(0, '#fff6e2'); gr.addColorStop(.75, '#f4dfb8'); gr.addColorStop(.96, '#ffd58a'); gr.addColorStop(1, 'rgba(255,213,138,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h, w / 2, Math.PI, 0); g.fill();
    g.strokeStyle = 'rgba(150,120,80,.45)'; g.fillStyle = 'rgba(150,120,80,.32)'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(w / 2, h); g.bezierCurveTo(w / 2 - 30, h * .6, w / 2 + 40, h * .45, w / 2, h * .25); g.stroke();
    for (let i = 0; i < 5; i++) { g.lineWidth = 4; g.beginPath(); const sy = h * (.75 - i * .1), dir = i % 2 ? 1 : -1; g.moveTo(w / 2, sy); g.quadraticCurveTo(w / 2 + dir * 120, sy - 60, w / 2 + dir * rnd(220, 330), sy - rnd(80, 140)); g.stroke();
      for (let k = 0; k < 9; k++) { const t = k / 9, lx = w / 2 + dir * t * 300, ly = sy - t * 120 + rnd(-20, 20); g.save(); g.translate(lx, ly); g.rotate(rnd(-1, 1)); g.beginPath(); g.ellipse(0, 0, 26, 7, 0, 0, 7); g.fill(); g.restore(); } }
  });
  T.baklava = ctex(256, 256, (g, w, h) => { g.fillStyle = '#c9893a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a3f12'; g.lineWidth = 6; for (let i = -h; i < w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } speckle(g, w, h, 1500, .15); }, [2, 1]);
  T.glow = ctex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,210,140,.9)'); gr.addColorStop(1, 'rgba(255,210,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  return T;
}

/* ------------------------------ Bausteine ------------------------------ */
let M, T;
const std = o => new THREE.MeshStandardMaterial(o);
function mats() {
  M = {
    floor: std({ map: T.floor, roughness: .22, metalness: 0, envMapIntensity: .9 }),
    ceiling: std({ map: T.ceiling, bumpMap: T.ceilingBump, bumpScale: 1.5, roughness: 1 }),
    wall: std({ map: T.wall, roughness: .95 }),
    plaster: std({ color: 0xf1e8d8, bumpMap: T.plasterBump, bumpScale: 6, roughness: .95 }),
    rough: std({ color: 0xf3e9d6, bumpMap: T.roughBump, bumpScale: 8, roughness: 1, emissive: 0xffd9a0, emissiveIntensity: .02 }),
    stone: std({ map: T.stone, roughness: .35, envMapIntensity: .7 }),
    travertine: std({ map: T.stone, bumpMap: T.roughBump, bumpScale: 3, roughness: .8 }),
    boucle: std({ color: 0x9a8b7b, bumpMap: T.boucle, bumpScale: 4, roughness: 1 }),
    boucleLight: std({ color: 0xb7a896, bumpMap: T.boucle, bumpScale: 4, roughness: 1 }),
    cream: std({ color: 0xebe0cc, bumpMap: T.tuft, bumpScale: 2, roughness: .7 }),
    leather: std({ color: 0x8e4f2c, bumpMap: T.tuft, bumpScale: 3, roughness: .45, envMapIntensity: .6 }),
    leatherPlain: std({ color: 0x8e4f2c, roughness: .42, envMapIntensity: .6 }),
    velvet: std({ color: 0x4d5a3e, bumpMap: T.velvetBump, bumpScale: 5, roughness: .85 }),
    darkwood: std({ color: 0x4a2c20, roughness: .5 }), wood: std({ color: 0xc58e58, roughness: .5 }),
    white: std({ color: 0xfbf8f3, roughness: .35 }), whiteMetal: std({ color: 0xf4f2ee, roughness: .3, metalness: .3 }),
    metal: std({ color: 0x2a2a2d, roughness: .35, metalness: .7 }), chrome: std({ color: 0xdedee2, roughness: .12, metalness: 1 }),
    gold: std({ color: 0xd1a660, roughness: .25, metalness: .9 }),
    glass: std({ color: 0xe8f4f8, roughness: .02, metalness: .1, transparent: true, opacity: .14, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5 }),
    win: std({ color: 0x9fb8c8, roughness: .02, metalness: .3, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.2 }),
    leaf: std({ color: 0x3f6b35, roughness: .7, side: THREE.DoubleSide }), leaf2: std({ color: 0x5f8f3c, roughness: .7, side: THREE.DoubleSide }),
    olive: std({ color: 0x7d8a5f, roughness: .8, side: THREE.DoubleSide }), bark: std({ color: 0x5e5246, bumpMap: T.roughBump, bumpScale: 10, roughness: 1 }),
    pot: std({ color: 0xf2ede5, roughness: .6 }), soil: std({ color: 0x2e2118, roughness: 1 }),
    pink: std({ color: 0xe48bb2, roughness: .8 }), outchair: std({ color: 0x2e3032, roughness: .7 }), outtable: std({ color: 0x3a3b3d, roughness: .5 }),
    led: new THREE.MeshBasicMaterial({ color: 0xffe0a8 }), ledCool: new THREE.MeshBasicMaterial({ color: 0xe6f6ff }), down: new THREE.MeshBasicMaterial({ color: 0xfff6e6 }),
  };
  for (const k of ['velvet']) { M[k].bumpMap = T.velvetBump.clone(); M[k].bumpMap.wrapS = THREE.RepeatWrapping; M[k].bumpMap.repeat.set(4, 1); }
}
function mesh(geo, mat, x = 0, y = 0, z = 0, parent = scene, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, s = 24, ...a) => new THREE.CylinderGeometry(rt, rb, h, s, 1, ...a);
const group = (x, z, ry = 0, p = scene) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); return g; };
function roundedRect(w, h, d, r) {
  const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -d / 2); return g;
}

/* Tische */
function decor(g, y, pink = true) {
  mesh(cyl(.028, .034, .1, 14), M.white, .05, y + .05, -.04, g, false);
  if (pink) for (let i = 0; i < 4; i++) mesh(new THREE.IcosahedronGeometry(.022, 1), M.pink, .05 + rnd(-.03, .03), y + .14 + rnd(0, .05), -.04 + rnd(-.03, .03), g, false);
  const c = mesh(cyl(.026, .026, .05, 12), std({ color: 0xffc9b8, transparent: true, opacity: .55, roughness: .1 }), -.08, y + .025, .05, g, false);
  const fl = mesh(new THREE.SphereGeometry(.009, 8, 6), M.led, -.08, y + .055, .05, g, false); L.candles.push(fl);
}
function flutedTable(x, z) {
  const g = group(x, z);
  mesh(cyl(.52, .52, .035, 48), M.stone, 0, .76, 0, g);
  const pm = std({ color: 0xd9cfbf, bumpMap: T.flute, bumpScale: 4, roughness: .7 }); pm.bumpMap = T.flute.clone(); pm.bumpMap.wrapS = THREE.RepeatWrapping; pm.bumpMap.repeat.set(2, 1);
  mesh(cyl(.17, .3, .74, 40), pm, 0, .37, 0, g);
  decor(g, .78); obstacles.push({ x, z, r: .95 }); return g;
}
function squareTable(x, z, ry = 0) {
  const g = group(x, z, ry);
  mesh(roundedRect(.82, .82, .035, .06), M.stone, 0, .76, 0, g).rotation.x = -Math.PI / 2;
  for (const [a, b] of [[.33, .33], [-.33, .33], [.33, -.33], [-.33, -.33]]) { const leg = mesh(box(.035, .78, .035), M.whiteMetal, a * .55, .38, b * .55, g); leg.rotation.set(b > 0 ? .28 : -.28, 0, a > 0 ? -.28 : .28); }
  decor(g, .78); obstacles.push({ x, z, r: .95 }); return g;
}
function woodTable(x, z) {
  const g = group(x, z);
  mesh(cyl(.4, .4, .03, 40), M.wood, 0, .7, 0, g); mesh(cyl(.035, .035, .3, 12), M.wood, 0, .54, 0, g);
  mesh(cyl(.26, .26, .4, 32), M.travertine, 0, .2, 0, g);
  decor(g, .715); obstacles.push({ x, z, r: .85 }); return g;
}
function squareOut(x, z) {
  const g = group(x, z); mesh(box(.8, .035, .8), M.outtable, 0, .74, 0, g);
  for (const [a, b] of [[-.35, -.35], [.35, -.35], [-.35, .35], [.35, .35]]) mesh(box(.04, .72, .04), M.metal, a, .36, b, g);
  obstacles.push({ x, z, r: .95 }); return g;
}
/* Stühle – Typen nach den Fotos */
function chair(tx, tz, ang, kind, dist = .74) {
  const g = group(tx + Math.sin(ang) * dist, tz + Math.cos(ang) * dist, ang + Math.PI);
  if (kind === 'boucle') { // Bouclé-Schale mit dunklem Holzrahmen
    mesh(roundedRect(.5, .46, .1, .05), M.boucle, 0, .47, .02, g).rotation.x = -Math.PI / 2;
    mesh(cyl(.27, .27, .3, 28, true, Math.PI * .55, Math.PI * .9), Object.assign(M.boucle.clone(), { side: THREE.DoubleSide }), 0, .72, .04, g);
    mesh(new THREE.TorusGeometry(.27, .05, 10, 28, Math.PI * .9), M.boucle, 0, .86, .04, g).rotation.set(Math.PI / 2, 0, Math.PI * .05);
    for (const [a, b] of [[-.24, .2], [.24, .2], [-.22, -.18], [.22, -.18]]) mesh(box(.045, .86, .045), M.darkwood, a, .43, b, g);
    for (const s of [-1, 1]) mesh(box(.045, .045, .42), M.darkwood, s * .24, .72, .01, g);
  } else if (kind === 'woodleg') { // Bouclé-Schale auf hellen Holzbeinen
    mesh(roundedRect(.48, .44, .09, .05), M.boucleLight, 0, .47, .02, g).rotation.x = -Math.PI / 2;
    const back = mesh(cyl(.27, .27, .26, 28, true, Math.PI * .58, Math.PI * .84), Object.assign(M.boucleLight.clone(), { side: THREE.DoubleSide }), 0, .72, .05, g); back.scale.z = .9;
    for (const [a, b, rx, rz] of [[-.2, .17, .12, .1], [.2, .17, .12, -.1], [-.2, -.17, -.12, .1], [.2, -.17, -.12, -.1]]) { const l = mesh(cyl(.022, .016, .5, 8), M.wood, a, .22, b, g); l.rotation.set(rx, 0, rz); }
  } else if (kind === 'leather') { // Holzrahmen, gesteppte Lederschale
    for (const [a, b] of [[-.22, .2], [.22, .2], [-.22, -.2], [.22, -.2]]) mesh(cyl(.022, .02, .42, 8), M.wood, a, .21, b, g);
    mesh(roundedRect(.56, .5, .08, .08), M.leatherPlain, 0, .45, .02, g).rotation.x = -Math.PI / 2;
    const bk = new THREE.Group(); bk.position.set(0, .78, -.2); bk.rotation.x = -.18; g.add(bk);
    mesh(new THREE.CylinderGeometry(.29, .29, .05, 36), M.wood, 0, 0, -.02, bk).rotation.x = Math.PI / 2;
    const face = mesh(new THREE.CylinderGeometry(.26, .26, .05, 36), M.leather, 0, 0, .01, bk); face.rotation.x = Math.PI / 2; face.scale.set(1, 1, 1.15);
    bk.scale.set(1, 1.2, 1);
    for (const s of [-1, 1]) mesh(box(.03, .4, .03), M.wood, s * .2, .58, -.2, g);
  } else if (kind === 'cream') { // cremefarbene gesteppte Rückenlehne
    for (const [a, b] of [[-.2, .19], [.2, .19], [-.2, -.19], [.2, -.19]]) mesh(cyl(.02, .018, .46, 8), M.wood, a, .23, b, g);
    mesh(roundedRect(.48, .44, .08, .05), M.cream, 0, .48, .02, g).rotation.x = -Math.PI / 2;
    const b = mesh(cyl(.25, .25, .36, 24, true, Math.PI * .65, Math.PI * .7), Object.assign(M.cream.clone(), { side: THREE.DoubleSide }), 0, .82, .02, g);
  } else if (kind === 'lounge') { // Bouclé-Sessel
    mesh(cyl(.42, .42, .22, 32), M.boucleLight, 0, .34, 0, g);
    mesh(cyl(.44, .44, .34, 32, true, Math.PI * .45, Math.PI * 1.1), Object.assign(M.boucleLight.clone(), { side: THREE.DoubleSide }), 0, .62, 0, g);
    mesh(new THREE.TorusGeometry(.44, .07, 10, 32, Math.PI * 1.1), M.boucleLight, 0, .8, 0, g).rotation.set(Math.PI / 2, 0, Math.PI * .95);
    for (const [a, b] of [[-.3, .28], [.3, .28], [-.3, -.28], [.3, -.28]]) mesh(cyl(.025, .02, .24, 8), M.darkwood, a, .12, b, g);
  } else {
    mesh(box(.46, .04, .44), M.outchair, 0, .46, 0, g);
    for (const [a, c] of [[-.21, -.2], [.21, -.2], [-.21, .2], [.21, .2]]) mesh(box(.03, .46, .03), M.metal, a, .23, c, g);
    mesh(box(.46, .5, .03), M.outchair, 0, .74, -.21, g).rotation.x = -.08;
  }
  return g;
}
function palm(x, z, s = 1) {
  const g = group(x, z); g.scale.setScalar(s);
  mesh(cyl(.26, .2, .5, 24), M.pot, 0, .25, 0, g); mesh(cyl(.24, .24, .02, 20), M.soil, 0, .49, 0, g, false);
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2 + rnd(-.1, .1), tilt = rnd(.5, 1.3), len = rnd(.6, 1.0);
    const piv = new THREE.Group(); piv.position.set(0, .5 + rnd(0, .4), 0); piv.rotation.y = a; g.add(piv);
    const arm = new THREE.Group(); arm.rotation.x = tilt; piv.add(arm);
    mesh(cyl(.006, .008, len, 4), M.leaf, 0, len / 2, 0, arm, false);
    for (let k = 1; k < 9; k++) for (const sd of [-1, 1]) { const lf = mesh(new THREE.PlaneGeometry(.025, .18 * (1 - k / 12)), k % 2 ? M.leaf : M.leaf2, sd * .05, k / 9 * len, 0, arm, false); lf.rotation.z = sd * 1.0; }
  }
  obstacles.push({ x, z, r: .45 * s + .15 });
  anim.push(t => { g.rotation.z = Math.sin(t * .6 + x) * .01; });
}
function alocasia(g, x, z, h, ry) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(.22, .1, .26, .42, 0, .62); s.bezierCurveTo(-.26, .42, -.22, .1, 0, 0);
  const geo = new THREE.ShapeGeometry(s, 16);
  const stem = mesh(cyl(.012, .016, h, 6), M.leaf2, x, .55 + h / 2, z, g, false); stem.rotation.z = rnd(-.15, .15);
  const lf = mesh(geo, M.leaf, x, .55 + h, z, g, false); lf.rotation.set(-.9 + rnd(-.2, .2), ry, 0); lf.scale.setScalar(rnd(.8, 1.2));
}
function planterBox(x, z, len, ry = 0) {
  const g = group(x, z, ry);
  mesh(box(len, .62, .55), std({ color: 0xf3efe2, roughness: .5 }), 0, .31, 0, g); mesh(box(len - .06, .02, .49), M.soil, 0, .6, 0, g, false);
  for (let i = 0; i < len * 3; i++) alocasia(g, rnd(-len / 2 + .2, len / 2 - .2), rnd(-.15, .15), rnd(.3, .8), rnd(0, Math.PI * 2));
  for (let i = 0; i < len * 4; i++) { const b = mesh(new THREE.PlaneGeometry(.04, rnd(.3, .55)), M.leaf2, rnd(-len / 2 + .15, len / 2 - .15), .8, rnd(-.18, .18), g, false); b.rotation.set(rnd(-.3, .3), rnd(0, 3), rnd(-.3, .3)); }
  obstacles.push(ry ? { box: [x - .4, x + .4, z - len / 2 - .3, z + len / 2 + .3] } : { box: [x - len / 2 - .3, x + len / 2 + .3, z - .45, z + .45] });
}
function oliveTree(x, z) {
  const g = group(x, z);
  const pts = [[0, 0, 0], [.08, .6, .05], [-.05, 1.2, .1], [.12, 1.8, -.05], [0, 2.3, 0]].map(p => new THREE.Vector3(...p));
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .16, 10), M.bark, 0, .55, 0, g);
  const tips = [];
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2, s = new THREE.Vector3(Math.cos(a) * .05, 2.2 + rnd(-.4, .3), Math.sin(a) * .05);
    const e = new THREE.Vector3(Math.cos(a) * rnd(.9, 1.5), 3.2 + rnd(0, .6), Math.sin(a) * rnd(.9, 1.5));
    const m = s.clone().lerp(e, .5).add(new THREE.Vector3(rnd(-.2, .2), .2, rnd(-.2, .2)));
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([s, m, e]), 12, .05, 6), M.bark, 0, .55, 0, g); tips.push(e, m);
  }
  const leafGeo = new THREE.PlaneGeometry(.035, .13); const N = coarse ? 1400 : 2600;
  const inst = new THREE.InstancedMesh(leafGeo, M.olive, N); const o = new THREE.Object3D();
  for (let i = 0; i < N; i++) { const c = tips[i % tips.length]; o.position.set(c.x + rnd(-.55, .55), c.y + .55 + rnd(-.4, .45), c.z + rnd(-.55, .55)); o.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }
  inst.castShadow = true; g.add(inst);
  anim.push(t => { inst.rotation.y = Math.sin(t * .3) * .015; });
  return g;
}
function pendant(x, z, drop = .9) {
  mesh(cyl(.004, .004, drop, 4), M.white, x, ROOM.h - drop / 2, z, scene, false);
  const shade = mesh(new THREE.SphereGeometry(.24, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2.1), std({ color: 0xf5f0e8, bumpMap: T.roughBump, bumpScale: 4, roughness: .9, side: THREE.DoubleSide }), x, ROOM.h - drop - .05, z, scene, false);
  shade.scale.set(1, .62, 1);
  L.bulbs.push(mesh(new THREE.SphereGeometry(.05, 10, 8), M.led, x, ROOM.h - drop - .07, z, scene, false));
}
/* Kuchen, Getränke, Frühstück */
function plate(x, y, z, r = .13, p = scene) { return mesh(cyl(r, r * .85, .02, 28), M.white, x, y + .01, z, p); }
function pistachio(x, y, z, ry = 0, p = scene) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  mesh(cyl(.13, .13, .012, 20, false, 0, Math.PI / 4.5), std({ color: 0xb89462, roughness: .9 }), 0, .006, 0, g);
  mesh(cyl(.13, .13, .07, 20, false, 0, Math.PI / 4.5), std({ color: 0xc7d36f, roughness: .7 }), 0, .047, 0, g);
  mesh(cyl(.13, .13, .012, 20, false, 0, Math.PI / 4.5), std({ color: 0x4f6e28, roughness: 1 }), 0, .088, 0, g);
}
function redVelvet(x, y, z, ry = 0, p = scene) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  const red = std({ color: 0x6e1424, roughness: .8 }), pink = std({ color: 0xf1b9c2, roughness: .6 });
  for (let i = 0; i < 5; i++) mesh(box(.2, i % 2 ? .016 : .024, .07), i % 2 ? pink : red, 0, .012 + i * .021, 0, g);
  mesh(new THREE.SphereGeometry(.022, 12, 10), std({ color: 0xd2232e, roughness: .4 }), -.03, .13, 0, g);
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
}
function teaGlass(x, y, z, p = scene) {
  const pts = [[0, 0], [.028, 0], [.022, .03], [.02, .05], [.028, .085], [.03, .1]].map(([a, b]) => new THREE.Vector2(a, b));
  mesh(new THREE.LatheGeometry(pts, 18), std({ color: 0x9a2a12, roughness: .1, transparent: true, opacity: .85 }), x, y, z, p, false);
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

/* ------------------------------ Menschen ------------------------------ */
// Figuren im Stil von Architektur-Visualisierungen: Gäste sitzen, trinken, reden; Bedienung läuft mit Tablett.
const SKIN = [0xf1c7a5, 0xe0ac86, 0xc68c64, 0x9a6544, 0x6e452d, 0xf6d4bb];
const HAIR = [0x2b1d14, 0x4a3020, 0x7a5232, 0xc9a36b, 0x1a1412, 0x8a8178];
const TOPS = [0xf1ece4, 0x2c3a4f, 0x6b6f4a, 0xb98a5a, 0x1f1f22, 0xd9b8b0, 0x8a2f3a, 0x5a6b78];
const BOTS = [0x2a2b30, 0x3c4a5e, 0xc9bca8, 0x4a3a30, 0x1c1c1e];
const any = a => a[(Math.random() * a.length) | 0];
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);
function limb(parent, r, l, mat, x, y, z) { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); mesh(cap(r, l), mat, 0, -(l / 2 + r * .6), 0, j); return j; }
function person(o = {}) {
  const g = new THREE.Group();
  const skin = std({ color: o.skin ?? any(SKIN), roughness: .55 }), top = std({ color: o.top ?? any(TOPS), roughness: .85 }), bot = std({ color: o.bottom ?? any(BOTS), roughness: .85 });
  const hair = std({ color: o.hair ?? any(HAIR), roughness: .6 }), shoe = std({ color: o.shoe ?? 0x1d1a18, roughness: .4 });
  const fem = o.female ?? Math.random() > .5, seated = o.seated !== false, hipY = seated ? .52 : .93;
  const P = { g, seated };
  // Becken und Beine
  const pel = mesh(cap(.11, .1), bot, 0, hipY, seated ? -.02 : 0, g); pel.rotation.z = Math.PI / 2; pel.scale.set(1, fem ? 1.08 : 1, .9);
  P.legs = [-1, 1].map(s => {
    const th = limb(g, .062, .34, bot, s * .085, hipY, seated ? -.02 : 0);
    const kn = new THREE.Group(); kn.position.y = -.43; th.add(kn); mesh(cap(.048, .34), o.skirt && fem ? skin : bot, 0, -.21, 0, kn);
    const ft = mesh(new THREE.BoxGeometry(.085, .06, .2), shoe, 0, -.44, .05, kn); ft.geometry.translate(0, 0, 0);
    if (seated) { th.rotation.x = -Math.PI / 2 + .08; th.rotation.y = s * .06; kn.rotation.x = Math.PI / 2 - .05; }
    return { th, kn };
  });
  // Oberkörper
  const torso = new THREE.Group(); torso.position.set(0, hipY + .05, seated ? -.04 : 0); g.add(torso); P.torso = torso;
  if (seated) torso.rotation.x = .1;
  const chest = mesh(cap(.13, .24), top, 0, .25, 0, torso); chest.scale.set(fem ? 1.08 : 1.22, 1, .72);
  if (o.apron) { const ap = mesh(new THREE.CylinderGeometry(.155, .19, .55, 20, 1, true, -Math.PI * .45, Math.PI * .9), std({ color: 0x1b1b1d, roughness: .8, side: THREE.DoubleSide }), 0, .05, .0, torso); ap.scale.z = .75; }
  mesh(cap(.042, .05), skin, 0, .5, 0, torso);
  const head = new THREE.Group(); head.position.set(0, .64, .01); torso.add(head); P.head = head;
  mesh(new THREE.SphereGeometry(.098, 24, 18), skin, 0, 0, 0, head).scale.set(.88, 1.08, .96);
  mesh(new THREE.SphereGeometry(.016, 8, 6), skin, 0, -.01, .095, head).scale.set(1, 1.3, 1);
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(.009, 8, 6), std({ color: 0x1a1210 }), s * .034, .018, .084, head, false);
  const style = o.hairStyle ?? (fem ? any(['long', 'bun', 'long']) : any(['short', 'short', 'cap']));
  const hcap = mesh(new THREE.SphereGeometry(.106, 24, 14, 0, Math.PI * 2, 0, Math.PI * .55), hair, 0, .012, -.008, head); hcap.scale.set(.92, 1.08, 1.02); hcap.rotation.x = -.25;
  if (style === 'long') { const lh = mesh(cap(.085, .2), hair, 0, -.12, -.05, head); lh.scale.set(1.15, 1, .6); }
  if (style === 'bun') mesh(new THREE.SphereGeometry(.05, 14, 10), hair, 0, .07, -.09, head);
  // Arme
  P.arms = [-1, 1].map(s => {
    const sh = limb(torso, .043, .2, top, s * (fem ? .17 : .195), .42, 0);
    const el = new THREE.Group(); el.position.y = -.3; sh.add(el); mesh(cap(.036, .19), skin, 0, -.13, 0, el);
    const hand = new THREE.Group(); hand.position.y = -.27; el.add(hand); mesh(new THREE.SphereGeometry(.034, 10, 8), skin, 0, 0, 0, hand).scale.set(.85, 1.1, .6);
    sh.rotation.z = s * .08; return { sh, el, hand };
  });
  return P;
}
function cup(hand, kind) {
  if (kind === 'matcha') { const c = new THREE.Group(); c.position.set(0, -.02, .03); hand.add(c); mesh(cyl(.032, .03, .1, 14, true), M.glass, 0, .02, 0, c, false); mesh(cyl(.029, .029, .05, 14), std({ color: 0x8aab4c }), 0, .01, 0, c, false); mesh(cyl(.029, .029, .03, 14), std({ color: 0xf3efe6 }), 0, -.03, 0, c, false); return c; }
  const c = new THREE.Group(); c.position.set(0, -.02, .03); hand.add(c); mesh(cyl(.034, .028, .07, 16), M.white, 0, 0, 0, c, false); mesh(new THREE.TorusGeometry(.018, .005, 6, 12), M.white, .04, 0, 0, c, false); return c;
}
const guests = [];
function seat(tx, tz, ang, dist, o = {}) {
  const P = person(o); const g = P.g;
  g.position.set(tx + Math.sin(ang) * dist, 0, tz + Math.cos(ang) * dist); g.rotation.y = ang + Math.PI; scene.add(g);
  // Arme auf dem Tisch
  for (const a of P.arms) { a.sh.rotation.x = -.5; a.el.rotation.x = -1.15; }
  P.arms[0].sh.rotation.z = -.25; P.arms[1].sh.rotation.z = .25; P.arms[0].sh.rotation.y = .3; P.arms[1].sh.rotation.y = -.3;
  P.drink = o.drink ?? (Math.random() > .4);
  if (P.drink) cup(P.arms[1].hand, o.cupKind ?? (Math.random() > .5 ? 'matcha' : 'coffee'));
  P.phase = rnd(0, 20); P.talk = rnd(.6, 1.4); guests.push(P);
  return P;
}
function animateGuests(t) {
  for (const P of guests) {
    const k = (t + P.phase) % 14;
    // Trinken: alle 14 s für ca. 3 s
    const sip = P.drink ? (k < 3 ? Math.sin(k / 3 * Math.PI) : 0) : 0;
    const R = P.arms[1]; R.sh.rotation.x = -.5 - sip * .85; R.el.rotation.x = -1.15 - sip * 1.05; R.sh.rotation.y = -.3 + sip * .25;
    P.head.rotation.x = -sip * .25 + Math.sin(t * P.talk + P.phase) * .04;
    P.head.rotation.y = Math.sin(t * .35 + P.phase) * .35;
    P.torso.rotation.x = .1 + Math.sin(t * .5 + P.phase) * .025;
    const L0 = P.arms[0]; L0.el.rotation.x = -1.15 + Math.sin(t * P.talk * 1.7 + P.phase) * .12 * (k > 5 && k < 10 ? 1 : 0);
  }
}
// Bedienung: läuft eine Runde durch den Gastraum, bleibt an Tischen stehen
let waiter, route, routeLen;
function makeWaiter() {
  const P = person({ seated: false, female: false, top: 0xf4f1ea, bottom: 0x1b1b1d, hair: 0x2b1d14, hairStyle: 'short', apron: true });
  scene.add(P.g); waiter = P;
  const L = P.arms[0]; L.sh.rotation.set(-.35, 0, -.25); L.el.rotation.x = -1.45;
  const tray = new THREE.Group(); tray.position.set(0, -.02, .02); L.hand.add(tray); tray.rotation.x = 1.8;
  mesh(cyl(.17, .17, .012, 28), M.chrome, 0, 0, 0, tray, false);
  const c1 = new THREE.Group(); c1.position.set(.05, .01, .03); tray.add(c1); matcha(0, 0, 0, true, c1);
  const c2 = new THREE.Group(); c2.position.set(-.06, .01, -.02); tray.add(c2); mesh(cyl(.034, .028, .07, 16), M.white, 0, .035, 0, c2, false);
  plate(.02, 0, -.09, .07, tray);
  route = new THREE.CatmullRomCurve3([[-4.6, -3.9], [-2.4, -4.25], [.4, -4.25], [3.0, -3.1], [5.6, -1.0], [5.8, 1.7], [4.1, 3.7], [1.5, 4.35], [-.3, 3.6], [-2.4, .6], [-3.1, -1.9]].map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', .4);
  routeLen = route.getLength();
  P.u = 0; P.wait = 0; P.stops = [.27, .5, .83]; P.stopped = -1;
}
function animateWaiter(t, dt) {
  const P = waiter; if (!P) return;
  let moving = true;
  if (P.wait > 0) { P.wait -= dt; moving = false; }
  else {
    const prevU = P.u; P.u = (P.u + dt * .95 / routeLen) % 1;
    for (const sp of P.stops) if (prevU < sp && P.u >= sp && P.stopped !== sp) { P.wait = 3.2; P.stopped = sp; }
  }
  const pos = route.getPointAt(P.u), tan = route.getTangentAt(P.u);
  P.g.position.set(pos.x, 0, pos.z);
  const yaw = Math.atan2(tan.x, tan.z); P.g.rotation.y += Math.atan2(Math.sin(yaw - P.g.rotation.y), Math.cos(yaw - P.g.rotation.y)) * Math.min(1, dt * 5);
  const w = moving ? Math.sin(t * 7.2) : 0;
  P.legs.forEach((l, i) => { const s = i ? -w : w; l.th.rotation.x = s * .42; l.kn.rotation.x = Math.max(0, -s) * .6 + (moving ? .08 : 0); });
  P.arms[1].sh.rotation.x = moving ? w * .35 : -.6; P.arms[1].el.rotation.x = moving ? -.25 : -.9;
  P.g.position.y = moving ? Math.abs(Math.cos(t * 7.2)) * .02 : 0;
  P.head.rotation.y = moving ? 0 : Math.sin(t * 1.5) * .2;
  L.waiterPos = P.g.position;
}
function populate() {
  const [tx, tz] = TREE; const ta = a => Math.atan2(Math.cos(a), Math.sin(a));
  const tp = a => [tx + Math.cos(a) * 2.25, tz + Math.sin(a) * 2.25];
  let [x, z] = tp(.35); seat(x, z, ta(.35), .74, { female: true }); seat(x, z, ta(.35) + Math.PI * .5, .74, { female: false });
  [x, z] = tp(2.9); seat(x, z, ta(2.9), .74, { female: true, cupKind: 'matcha' });
  [x, z] = tp(4.2); seat(x, z, ta(4.2), .74, { female: false }); seat(x, z, ta(4.2) + Math.PI * .5, .74, { female: true });
  seat(6.2, -4.6, Math.PI, .74, { female: true }); seat(6.2, -4.6, Math.PI * .6, .74, { female: true, cupKind: 'matcha' });
  seat(-8.1, 1.8, Math.PI * .5, .62, { female: true }); seat(-8.1, 1.8, -Math.PI * .5, .62, { female: false });
  seat(8.4, -1.6, Math.PI / 2, .74, { female: false }); seat(8.4, -1.6, -Math.PI / 2, .74, { female: true });
  seat(-6.6, 0, Math.PI * .5, .62, { female: true, cupKind: 'coffee' });
  seat(7, 9.6, 0, .62, { female: true }); seat(7, 9.6, Math.PI, .62, { female: false });
  // Barista hinter der Bar
  const B = person({ seated: false, female: true, top: 0xf4f1ea, bottom: 0x1b1b1d, hairStyle: 'bun', apron: true });
  B.g.position.set(-5.4, 0, -6.4); B.g.rotation.y = 0; scene.add(B.g);
  for (const a of B.arms) { a.sh.rotation.x = -.6; a.el.rotation.x = -.9; }
  anim.push(t => { B.arms[0].el.rotation.x = -.9 + Math.sin(t * 2.2) * .25; B.arms[1].sh.rotation.x = -.6 + Math.sin(t * 1.3) * .15; B.head.rotation.y = Math.sin(t * .4) * .5; B.torso.rotation.x = Math.sin(t * .8) * .04; });
  makeWaiter();
  let lastT = null;
  anim.push(t => { const dt = lastT === null ? 0 : Math.min(.1, t - lastT); lastT = t; animateGuests(t); animateWaiter(t, dt); });
}

/* ------------------------------ Szene ------------------------------ */
const loader = new THREE.TextureLoader();
let pending = 0, done = 0, onAllLoaded = null;
function loadTex(url, cb) {
  pending++;
  loader.load(url, t => { t.colorSpace = THREE.SRGBColorSpace; cb(t); tick(); }, undefined, tick);
  function tick() { done++; const p = el.querySelector('.t-pct'); if (p) p.textContent = Math.round(done / pending * 100) + '%'; if (done >= pending && onAllLoaded) { const f = onAllLoaded; onAllLoaded = null; f(); } }
}

function buildScene() {
  scene = new THREE.Scene();
  T = makeTextures(); mats(); L.candles = []; L.bulbs = []; L.downs = [];
  const W = ROOM.x * 2, D = ROOM.z * 2, H = ROOM.h, X = ROOM.x, Z = ROOM.z;
  const [tx, tz] = TREE, SK = { w: 4.2, d: 3.6 };

  // Boden und Decke (mit Lichthof-Öffnung)
  mesh(new THREE.PlaneGeometry(W, D), M.floor, 0, 0, 0, scene, false).rotation.x = -Math.PI / 2;
  const cs = new THREE.Shape(); cs.moveTo(-X, -Z); cs.lineTo(X, -Z); cs.lineTo(X, Z); cs.lineTo(-X, Z); cs.lineTo(-X, -Z);
  const hole = new THREE.Path(); hole.moveTo(tx - SK.w / 2, tz - SK.d / 2); hole.lineTo(tx - SK.w / 2, tz + SK.d / 2); hole.lineTo(tx + SK.w / 2, tz + SK.d / 2); hole.lineTo(tx + SK.w / 2, tz - SK.d / 2); hole.lineTo(tx - SK.w / 2, tz - SK.d / 2); cs.holes.push(hole);
  const cg = new THREE.ShapeGeometry(cs); cg.rotateX(Math.PI / 2);
  const uv = cg.attributes.uv, p = cg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + X) / W, (p.getZ(i) + Z) / D);
  mesh(cg, M.ceiling, 0, H, 0, scene, false);
  // Lichthof: leuchtender Natursteinrahmen, Glasdach
  for (const [w, d, x, z] of [[SK.w + .5, .25, tx, tz - SK.d / 2 - .12], [SK.w + .5, .25, tx, tz + SK.d / 2 + .12], [.25, SK.d, tx - SK.w / 2 - .12, tz], [.25, SK.d, tx + SK.w / 2 + .12, tz]]) {
    mesh(box(w, .3, d), M.rough, x, H - .15, z, scene, false);
  }
  L.skyLed = []; for (const [w, d, x, z] of [[SK.w + .6, .03, tx, tz - SK.d / 2 - .26], [SK.w + .6, .03, tx, tz + SK.d / 2 + .26], [.03, SK.d + .5, tx - SK.w / 2 - .26, tz], [.03, SK.d + .5, tx + SK.w / 2 + .26, tz]]) L.skyLed.push(mesh(box(w, .02, d), M.led, x, H - .31, z, scene, false));
  for (const s of [-1, 1]) { mesh(box(SK.w, 1.2, .05), M.wall, tx, H + .6, tz + s * SK.d / 2, scene, false); mesh(box(.05, 1.2, SK.d), M.wall, tx + s * SK.w / 2, H + .6, tz, scene, false); }
  L.skyGlass = mesh(new THREE.PlaneGeometry(SK.w, SK.d), new THREE.MeshBasicMaterial({ color: 0x1a2238 }), tx, H + 1.2, tz, scene, false); L.skyGlass.rotation.x = Math.PI / 2;
  for (let i = 1; i < 4; i++) mesh(box(.04, .06, SK.d), M.metal, tx - SK.w / 2 + i * SK.w / 4, H + 1.17, tz, scene, false);

  // Downlights im Raster
  const dg = new THREE.CircleGeometry(.09, 24); dg.rotateX(Math.PI / 2);
  for (let x = -X + 1.25; x < X; x += 2.5) for (let z = -Z + 1.25; z < Z; z += 2.5) {
    if (Math.abs(x - tx) < SK.w / 2 + .4 && Math.abs(z - tz) < SK.d / 2 + .4) continue;
    mesh(new THREE.RingGeometry(.09, .11, 24).rotateX(Math.PI / 2), M.white, x, H - .004, z, scene, false);
    L.downs.push(mesh(dg, M.down, x, H - .005, z, scene, false));
  }

  // Wände
  mesh(box(W, H, .2), M.wall, 0, H / 2, -Z - .1);
  mesh(box(.2, H, D), M.wall, -X - .1, H / 2, 0);
  for (const [x, z, w, d] of [[0, -Z + .01, W, .02], [-X + .01, 0, .02, D]]) mesh(box(w, .08, d), M.white, x, .04, z, scene, false);
  // rechte Fensterfront
  mesh(box(.2, .4, D), M.wall, X + .1, .2, 0); mesh(box(.2, H - 2.75, D), M.wall, X + .1, (H + 2.75) / 2, 0);
  mesh(box(.02, 2.35, D), M.win, X, 1.575, 0, scene, false);
  for (let z = -Z; z <= Z + .01; z += D / 6) mesh(box(.1, 2.35, .08), M.whiteMetal, X, 1.575, z);
  mesh(box(.1, .06, D), M.whiteMetal, X, .42, 0); mesh(box(.1, .06, D), M.whiteMetal, X, 2.73, 0);

  // Front mit Schiebetüren
  const fz = Z;
  for (const s of [-1, 1]) {
    const cx = s * (X + DOOR + .2) / 2, w = X - DOOR - .2;
    mesh(box(w, .4, .2), M.wall, cx, .2, fz); mesh(box(w, H - 2.75, .2), M.wall, cx, (H + 2.75) / 2, fz);
    mesh(box(w, 2.35, .02), M.win, cx, 1.575, fz, scene, false);
    for (let i = 0; i <= 4; i++) mesh(box(.07, 2.35, .1), M.whiteMetal, s * (DOOR + .2) + s * i * w / 4, 1.575, fz);
    mesh(box(w, .06, .1), M.whiteMetal, cx, .42, fz); mesh(box(w, .06, .1), M.whiteMetal, cx, 2.73, fz);
  }
  mesh(box(2 * (DOOR + .2), H - 2.6, .2), M.wall, 0, (H + 2.6) / 2, fz);
  for (const s of [-1, 1]) {
    const leaf = new THREE.Group(); leaf.position.set(s * DOOR / 2, 0, fz + .06 * s); scene.add(leaf);
    mesh(box(DOOR, 2.5, .02), M.glass, 0, 1.3, 0, leaf, false);
    for (const [w, h, x, y] of [[DOOR, .06, 0, .05], [DOOR, .06, 0, 2.55], [.06, 2.5, -DOOR / 2, 1.3], [.06, 2.5, DOOR / 2, 1.3]]) mesh(box(w, h, .06), M.whiteMetal, x, y, 0, leaf);
    mesh(box(.03, .5, .04), M.chrome, -s * (DOOR / 2 - .1), 1.1, .05, leaf);
    doors.push({ leaf, s, x0: s * DOOR / 2 });
  }
  // Außen
  mesh(box(W + .4, 1.0, .5), std({ color: 0x2b211b, roughness: .7 }), 0, H + .4, fz + .05);
  L.outSign = mesh(new THREE.PlaneGeometry(3.4, 1.0), new THREE.MeshBasicMaterial({ map: T.sign, transparent: true }), 0, H + .42, fz + .31, scene, false);
  mesh(box(W + .4, 5, .2), M.wall, 0, 2.5, -Z - .3);
  const ter = mesh(new THREE.PlaneGeometry(W + 6, 9), M.pavers = std({ map: T.pavers, roughness: .95 }), 0, -.001, fz + 4.5, scene, false); ter.rotation.x = -Math.PI / 2;
  const street = mesh(new THREE.PlaneGeometry(90, 40), std({ color: 0x3a3836, roughness: 1 }), 0, -.01, fz + 29, scene, false); street.rotation.x = -Math.PI / 2;
  for (const x of [-7, -3.6, 3.6, 7]) for (const z of [9.6, 11.9]) { const t = squareOut(x, z); chair(x, z, 0, 'out', .62); chair(x, z, Math.PI, 'out', .62); if (x === 7 && z === 11.9) breakfast(t); }
  const bt = squareOut(-4.5, 10.4); breakfast(bt); chair(-4.5, 10.4, Math.PI / 2, 'out', .62); chair(-4.5, 10.4, -Math.PI / 2, 'out', .62);
  obstacles.splice(obstacles.findIndex(o => o.x === -3.6 && o.z === 9.6), 1);
  palm(-2.2, fz + .8, .9); palm(2.2, fz + .8, .9);
  L.outside = [-5, 0, 5].map(x => { const pl = new THREE.PointLight(0xffcf8f, 0, 10, 2); pl.position.set(x, 2.9, fz + 1.4); scene.add(pl); return pl; });
  L.string = [];
  for (const side of [-1, 1]) {
    const pts = []; for (let i = 0; i <= 24; i++) { const k = i / 24; pts.push(new THREE.Vector3(side * 8.8, 3.0 - Math.sin(k * Math.PI) * .45, fz + .3 + k * 6.6)); }
    const curve = new THREE.CatmullRomCurve3(pts); mesh(new THREE.TubeGeometry(curve, 40, .006, 4), M.metal, 0, 0, 0, scene, false);
    for (let i = 1; i < 24; i += 2) L.string.push(mesh(new THREE.SphereGeometry(.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd28a }), ...curve.getPoint(i / 24).toArray(), scene, false));
    mesh(cyl(.04, .05, 3.1, 8), M.metal, side * 8.8, 1.55, fz + 6.9);
  }

  // Lichthof: Olivenbaum, runde Samt-Lounge
  oliveTree(tx, tz);
  mesh(cyl(.62, .62, .55, 40), M.soil, tx, .275, tz);
  const ring = mesh(new THREE.TorusGeometry(1.05, .42, 16, 64), M.velvet, tx, .45, tz); ring.rotation.x = Math.PI / 2; ring.scale.set(1, 1, .45);
  const backRest = mesh(cyl(.78, .78, .5, 64, true), Object.assign(M.velvet.clone(), { side: THREE.DoubleSide }), tx, .82, tz); backRest.scale.set(1, 1, 1);
  mesh(new THREE.TorusGeometry(.78, .1, 12, 64), M.velvet, tx, 1.07, tz).rotation.x = Math.PI / 2;
  mesh(cyl(1.42, 1.42, .06, 64), M.gold, tx, .03, tz);
  obstacles.push({ x: tx, z: tz, r: 1.9 });
  const tAng = [.35, 1.6, 2.9, 4.2, 5.4];
  tAng.forEach((a, i) => { const x = tx + Math.cos(a) * 2.25, z = tz + Math.sin(a) * 2.25; flutedTable(x, z); chair(x, z, Math.atan2(Math.cos(a), Math.sin(a)), 'boucle', .74); chair(x, z, Math.atan2(Math.cos(a), Math.sin(a)) + Math.PI * .5, 'boucle', .74); });

  // Bar links hinten
  const bx = -6.7, bz = -5.75, bw = 5;
  mesh(box(bw, 1.08, .75), M.rough, bx, .54, bz);
  mesh(box(bw + .08, .05, .85), M.stone, bx, 1.105, bz);
  L.barLed = mesh(box(bw, .015, .02), M.led, bx, 1.07, bz + .39, scene, false);
  const shelfBack = mesh(new THREE.PlaneGeometry(bw - .4, 1.3), std({ color: 0xf5e7e6, emissive: 0xffe9e2, emissiveIntensity: .08, roughness: .9 }), bx, 1.95, -Z + .02, scene, false);
  for (let r = 0; r < 4; r++) {
    mesh(box(bw - .4, .025, .3), M.white, bx, 1.35 + r * .3, -Z + .16, scene, false);
    for (let i = 0; i < 18; i++) mesh(cyl(.035, .03, .1 + (i % 3) * .03, 10), r === 3 && i % 2 ? std({ color: [0x7a2a12, 0xc58a2a, 0x2a4a2a][i % 3], roughness: .1, transparent: true, opacity: .85 }) : M.glass, bx - (bw - .6) / 2 + i * (bw - .6) / 17, 1.42 + r * .3, -Z + .16, scene, false);
  }
  for (let i = 0; i < 4; i++) mesh(box(.03, 1.3, .32), M.white, bx - (bw - .4) / 2 + i * (bw - .4) / 3, 1.95, -Z + .16, scene, false);
  const wave = (x, w, y) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); for (let i = 0; i <= 40; i++) s.lineTo(-w / 2 + i / 40 * w, .18 + Math.sin(i * .9) * .05 + Math.sin(i * 2.3) * .03); s.lineTo(w / 2, .5); s.lineTo(-w / 2, .5); const m = mesh(new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false }), M.rough, x, y, -Z, scene, false); return m; };
  wave(bx, bw, 2.75);
  const em = group(bx + 1.5, bz - .1); em.position.y = 1.13;
  mesh(box(.75, .45, .5), M.chrome, 0, .225, 0, em); mesh(box(.77, .06, .52), M.metal, 0, .48, 0, em);
  for (let i = 0; i < 5; i++) matcha(bx - 1.6 + i * .24, 1.13, bz + .2, i % 2 === 0);
  const menu = mesh(new THREE.PlaneGeometry(.45, .6), std({ map: T.menu, roughness: .9 }), bx + 2.1, 1.45, bz - .2, scene, false); menu.rotation.x = -.2;
  obstacles.push({ box: [bx - bw / 2 - .3, bx + bw / 2 + .3, bz - .6, bz + .7] });
  L.barLight = new THREE.PointLight(0xffd9b0, 1.2, 4, 2); L.barLight.position.set(bx, 2.4, -Z + 1.6); scene.add(L.barLight);

  // SOLUNA-Schild über zwei Vitrinen
  const sx = -1, sz = -Z;
  mesh(box(5.6, H, .12), M.wall, sx, H / 2, sz + .06, scene, false);
  wave(sx, 5.4, 1.9); const topWave = wave(sx, 5.4, 3.1); topWave.rotation.x = Math.PI; topWave.position.y = 3.3; topWave.position.z = -Z + .12;
  const sign = mesh(new THREE.PlaneGeometry(4.6, 1.35), new THREE.MeshBasicMaterial({ map: T.sign, transparent: true, toneMapped: false }), sx, 2.55, sz + .14, scene, false);
  sign.userData.spot = 'vitrine'; clickables.push(sign);
  L.signLight = new THREE.PointLight(0xffc77a, 1.6, 4, 2); L.signLight.position.set(sx, 2.6, sz + 1.6); scene.add(L.signLight);
  mesh(box(4.8, .95, .8), M.rough, sx, .475, sz + .75);
  for (const s of [-1, 1]) {
    const vx = sx + s * 1.18, vz = sz + .75;
    mesh(box(2.25, .62, .78), M.glass, vx, 1.26, vz, scene, false);
    mesh(box(2.25, .04, .8), M.metal, vx, .97, vz); mesh(box(2.25, .04, .8), M.metal, vx, 1.58, vz);
    for (const e of [-1, 1]) mesh(box(.04, .62, .8), M.metal, vx + e * 1.12, 1.27, vz);
    mesh(box(2.15, .012, .7), M.glass, vx, 1.27, vz, scene, false);
    L.vitLed = mesh(box(2.1, .01, .03), M.ledCool, vx, 1.55, vz + .3, scene, false);
    for (let i = 0; i < 6; i++) {
      const x = vx - .9 + i * .36, cols = [0x3b2216, 0x6b1f3a, 0xc7d36f, 0xf2d9a0, 0xe8b3c0, 0xc9893a];
      mesh(box(.3, .05, .25), M.white, x, 1.015, vz, scene, false);
      if (i % 3 === 2) mesh(box(.26, .05, .2), std({ map: T.baklava, roughness: .6 }), x, 1.06, vz, scene, false);
      else for (let k = 0; k < 3; k++) mesh(box(.07, .06, .07), std({ color: cols[(i + k) % 6], roughness: .6 }), x - .09 + k * .09, 1.07, vz, scene, false);
      if (i % 2) mango(x, 1.285, vz, .05); else { mesh(cyl(.1, .1, .09, 24), std({ color: cols[(i + 3) % 6], roughness: .6 }), x, 1.32, vz, scene, false); mesh(new THREE.SphereGeometry(.025, 8, 6), std({ color: 0xd2232e }), x, 1.38, vz, scene, false); }
    }
  }
  L.vitLight = new THREE.PointLight(0xe6f4ff, .8, 3, 2); L.vitLight.position.set(sx, 1.4, sz + 1.4); scene.add(L.vitLight);
  const pl = group(sx + 2.6, sz + 1.1); alocasia(pl, 0, 0, .4, 0); alocasia(pl, .1, .1, .3, 2); alocasia(pl, -.1, .05, .5, 4);
  obstacles.push({ box: [sx - 2.7, sx + 2.7, sz, sz + 1.45] });

  // Halbmond-Relief mit grüner Bank rechts hinten
  const rx = 6.1;
  const relief = mesh(new THREE.PlaneGeometry(4.4, 2.2), new THREE.MeshBasicMaterial({ map: T.relief, transparent: true }), rx, 1.1 + .9, -Z + .02, scene, false);
  L.relief = relief;
  mesh(box(5.8, .45, .6), M.velvet, rx, .225, -Z + .35); mesh(box(5.8, .5, .2), M.velvet, rx, .7, -Z + .12);
  [[6.2, -4.6], [8.1, -4.6]].forEach(([x, z]) => { flutedTable(x, z); chair(x, z, Math.PI, 'boucle'); chair(x, z, Math.PI * .6, 'boucle'); });
  obstacles.push({ box: [rx - 3, rx + 3, -Z, -Z + .75] });
  // Kaffeeklatsch-Tisch
  const kx = 4.2, kz = -4.4; flutedTable(kx, kz); chair(kx, kz, Math.PI * 1.5, 'boucle');
  plate(kx + .08, .78, kz + .1, .14); pistachio(kx + .08, .8, kz + .1, 1.2); plate(kx - .18, .78, kz - .08, .14); mango(kx - .18, .8, kz - .08); plate(kx - .2, .78, kz + .2, .14); redVelvet(kx - .2, .8, kz + .2, .3);
  matcha(kx + .25, .78, kz - .2, true); matcha(kx + .3, .78, kz + .28, false);

  // Bogen-Nischen links
  L.arches = [];
  for (const z of [-2.7, -.9, .9, 2.7]) {
    const s = new THREE.Shape(); s.moveTo(-.55, 0); s.lineTo(.55, 0); s.lineTo(.55, 1.9); s.absarc(0, 1.9, .55, 0, Math.PI, false); s.lineTo(-.55, 0);
    const a = mesh(new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 24 }), M.rough, -X + .02, .25, z, scene, false);
    a.rotation.y = Math.PI / 2; L.arches.push(a);
    const gl = mesh(new THREE.PlaneGeometry(1.5, 3), new THREE.MeshBasicMaterial({ map: T.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55 }), -X + .01, 1.45, z, scene, false); gl.rotation.y = Math.PI / 2;
  }
  const olivePot = group(-X + .45, 0); mesh(cyl(.18, .14, .4, 16), M.white, 0, .2, 0, olivePot); mesh(cyl(.015, .02, 1.1, 6), M.bark, 0, .9, 0, olivePot);
  for (let i = 0; i < 60; i++) { const lf = mesh(new THREE.PlaneGeometry(.025, .09), M.olive, rnd(-.2, .2), 1.3 + rnd(0, .5), rnd(-.2, .2), olivePot, false); lf.rotation.set(rnd(0, 3), rnd(0, 3), 0); }
  [[-8.1, -1.8], [-8.1, 1.8], [-6.6, 0]].forEach(([x, z], i) => { woodTable(x, z); chair(x, z, Math.PI * .5, 'leather', .62); chair(x, z, -Math.PI * .5, 'leather', .62); });
  [[-8.2, 4.7], [-5.9, 3.2]].forEach(([x, z]) => { squareTable(x, z); chair(x, z, 0, 'cream'); chair(x, z, Math.PI, 'cream'); });
  for (let i = 0; i < 2; i++) pendant(-6.6 + i * 1.2, 0, 1.0);

  // Fensterseite rechts: quadratische Tische mit Holzbein-Stühlen
  [[8.4, -1.6], [8.4, .8], [7.1, 3.2], [8.4, 5.4], [5.6, 5.5]].forEach(([x, z]) => { squareTable(x, z); chair(x, z, Math.PI / 2, 'woodleg'); chair(x, z, -Math.PI / 2, 'woodleg'); });
  for (const z of [-1.6, .8, 3.2]) pendant(8.4, z, .85);
  // Reservierter Tisch (7.1/3.2)
  plate(7.1, .78, 3.2, .2); mesh(box(.16, .02, .1), std({ color: 0xf08a6a, roughness: .5 }), 7.08, .8, 3.18); mesh(new THREE.SphereGeometry(.03, 12, 10), M.white, 7.2, .82, 3.28); teaGlass(6.9, .78, 3.05);
  const card = mesh(new THREE.PlaneGeometry(.2, .125), new THREE.MeshBasicMaterial({ map: T.reserved }), 6.86, .86, 3.2, scene, false); card.rotation.set(0, -Math.PI / 2, 0); card.rotateX(-.3);
  // Eingangsbereich: Pflanzkasten, Lounge-Sessel
  planterBox(-3.4, 4.4, 2.6);
  [[-1.2, 2.2], [-3.4, 2.0]].forEach(([x, z]) => { flutedTable(x, z); chair(x, z, .4, 'boucle'); chair(x, z, Math.PI + .4, 'boucle'); });
  for (const [x, z] of [[4.6, 5.6], [3.2, 5.7]]) { const g = group(x, z); mesh(cyl(.3, .3, .02, 32), M.stone, 0, .58, 0, g); mesh(cyl(.2, .28, .57, 32), M.travertine, 0, .285, 0, g); obstacles.push({ x, z, r: .45 }); }
  chair(3.9, 5.6, Math.PI / 2, 'lounge', .9); chair(3.9, 5.6, -Math.PI / 2, 'lounge', .9);
  palm(9.3, -6.3, 1.1); palm(-9.3, 6.3, 1); palm(9.3, 6.3, 1); palm(3.3, -6.3, .9);

  // Licht
  L.points = [[-6, -3], [-1, -3], [5, -3], [-6, 2.5], [4.5, 3], [7.5, 0]].map(([x, z]) => { const pt = new THREE.PointLight(0xffdcb0, 5, 8, 2); pt.position.set(x, H - .35, z); scene.add(pt); return pt; });
  L.treeLight = new THREE.SpotLight(0xfff0d8, 25, 9, .55, .6, 1.5); L.treeLight.position.set(tx, H + 1.1, tz); L.treeLight.target.position.set(tx, 0, tz); scene.add(L.treeLight, L.treeLight.target);
  L.hemi = new THREE.HemisphereLight(0xfff1de, 0x8a7458, .7); scene.add(L.hemi);
  L.sun = new THREE.DirectionalLight(0xfff0d8, 2.4); L.sun.position.set(14, 10, 12); L.sun.target.position.set(0, 0, 0); scene.add(L.sun, L.sun.target);
  if (!coarse) { L.sun.castShadow = true; L.sun.shadow.mapSize.set(2048, 2048); Object.assign(L.sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 }); L.sun.shadow.bias = -.0004; L.sun.shadow.normalBias = .02; }
  const starG = new THREE.BufferGeometry(), sp = []; for (let i = 0; i < 700; i++) { const a = rnd(0, Math.PI * 2), e = rnd(.08, 1.2), r = 90; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  starG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  L.stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: 0xfff6e0, size: .35 })); scene.add(L.stars);
  L.moon = mesh(new THREE.SphereGeometry(2.2, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff3d6 }), -30, 34, 70, scene, false);

  // Stationsringe
  const ringGeo = new THREE.RingGeometry(.26, .34, 40); ringGeo.rotateX(-Math.PI / 2);
  SPOTS.forEach((s, i) => {
    const r = mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xe2b673, transparent: true, opacity: .9, depthWrite: false }), s.at[0], .02, s.at[1], scene, false);
    r.userData.spotIndex = i; clickables.push(r); s.ring = r;
    anim.push(t => { const k = (t * .6 + i * .13) % 1; r.scale.setScalar(1 + k * .5); r.material.opacity = .9 * (1 - k); });
  });
  anim.push(t => { for (const c of L.candles) c.scale.setScalar(.85 + Math.sin(t * 9 + c.position.x * 7) * .15); });
  populate();
  applyTheme();
}

function applyTheme() {
  if (!scene) return;
  const night = document.documentElement.classList.contains('night');
  scene.background = new THREE.Color(night ? 0x0b1020 : 0xcfe3ef);
  scene.fog = new THREE.Fog(scene.background, 30, 110);
  L.hemi.intensity = night ? .4 : 1.1; L.hemi.color.set(night ? 0xffe2c0 : 0xfff4e6);
  L.sun.intensity = night ? .15 : 2.6; L.sun.color.set(night ? 0x9fb2ff : 0xfff0d8);
  L.points.forEach(p => p.intensity = night ? 4 : 2);
  L.treeLight.intensity = night ? 18 : 35; L.treeLight.color.set(night ? 0xffd9a8 : 0xfff6e8);
  L.skyGlass.material.color.set(night ? 0x141b2e : 0xeaf4ff);
  L.stars.visible = L.moon.visible = night;
  L.outside.forEach(p => p.intensity = night ? 10 : 0);
  L.string.forEach(b => b.material.color.set(night ? 0xffd28a : 0x8a7a66));
  if (scene.environment) scene.environmentIntensity = night ? .22 : .45;
  if (bloom) bloom.strength = night ? .4 : .22;
  if (renderer) renderer.toneMappingExposure = night ? .92 : 1.0;
}

/* ------------------------------ Steuerung ------------------------------ */
function resolve(p, prev) {
  const inside = p.z < ROOM.z;
  p.x = THREE.MathUtils.clamp(p.x, -ROOM.x + .45, ROOM.x - .45);
  p.z = THREE.MathUtils.clamp(p.z, -ROOM.z + .45, ROOM.z + 6.8);
  if (p.z > ROOM.z - .45 && p.z < ROOM.z + .45 && Math.abs(p.x) > DOOR - .15) {
    if (prev.z <= ROOM.z - .45 || prev.z >= ROOM.z + .45) p.z = prev.z; else p.x = Math.sign(p.x) * (DOOR - .15);
  }
  if (L.waiterPos) { const dx = p.x - L.waiterPos.x, dz = p.z - L.waiterPos.z, d = Math.hypot(dx, dz); if (d < .55) { p.x = L.waiterPos.x + dx / (d || 1) * .55; p.z = L.waiterPos.z + dz / (d || 1) * .55; } }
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
function size() { if (!renderer) return; const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h, false); if (composer) composer.setSize(w, h); camera.aspect = w / h; camera.fov = w < h ? 78 : 62; camera.updateProjectionMatrix(); }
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
  for (const d of doors) { const target = d.x0 + (near || st.intro ? d.s * (DOOR - .1) : 0); d.leaf.position.x += (target - d.leaf.position.x) * Math.min(1, dt * 3); }
  anim.forEach(fn => fn(t));
  if (composer) composer.render(); else renderer.render(scene, camera);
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
  buildScene();
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  if (!coarse) {
    composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .35, .5, .97); composer.addPass(bloom); composer.addPass(new OutputPass());
  }
  applyTheme(); bindControls(); size();
  mo = new MutationObserver(applyTheme); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(raf); else if (open) { last = performance.now(); raf = requestAnimationFrame(frameLoop); } });
  return true;
}
function intro() {
  st.pos.set(0, EYE, 14.2); st.yaw = 0; st.pitch = .06; st.intro = true;
  const ld = el.querySelector('.t-load'); ld.classList.add('done');
  setTimeout(() => {
    tweenTo([0, EYE, 4.6], [TREE[0] * .4, 1.8, -7], reduce ? .01 : 4.2, () => { st.intro = false; el.querySelector('.t-nav span').textContent = 'Stationen'; setTimeout(() => el.querySelector('.t-hint').style.opacity = 0, 5000); });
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
