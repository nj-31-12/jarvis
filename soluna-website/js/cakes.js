// Soluna – 3D-Kuchenvitrine: drehbare Kuchenmodelle auf einem Steinpodest
import * as THREE from '../vendor/three.module.min.js';
import { RoomEnvironment } from '../vendor/jsm/environments/RoomEnvironment.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);

export const CAKES = [
  { id: 'pistazie', name: 'Pistazien-Cheesecake', tag: 'Bestseller', text: 'Cremiger Cheesecake mit Pistazienstücken, gemahlener Pistazie obendrauf und Schokoladensauce.' },
  { id: 'redvelvet', name: 'Red Velvet', tag: 'Schichttorte', text: 'Rote Biskuitschichten, zarte Frischkäsecreme, frische Erdbeeren und Himbeeren.' },
  { id: 'mango', name: 'Mango-Mousse', tag: 'Fruchtform', text: 'Luftige Mango-Mousse mit glänzendem Spiegel, geformt wie eine echte Mango.' },
  { id: 'schoko', name: 'Schokoladentorte', tag: 'Für Schokofans', text: 'Saftiger Schokoladenboden, dunkle Ganache und Schokoladenspäne.' },
  { id: 'beeren', name: 'Beeren-Cheesecake', tag: 'Fruchtig', text: 'Gebackener Cheesecake mit Beerenkompott, Heidelbeeren, Himbeeren und Brombeeren.' },
  { id: 'baklava', name: 'Baklava', tag: 'Hausgemacht', text: 'Hauchdünner Teig, Butter, Sirup und viel gehackte Pistazie.' },
  { id: 'cookie', name: 'Triple Choc Cookie', tag: 'Neu', text: 'Frisch gebacken, außen knusprig, innen weich, mit dunkler und weißer Schokolade.' },
];

let renderer, scene, camera, root, holder, current = -1, raf = 0, visible = false, drag = null, spin = 0, vel = .004, last = 0, switching = null;
const env = {};

/* ---------- Materialien ---------- */
function ctex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function speckleTex(base, dots, n, rmin, rmax) {
  return ctex(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(255,255,255,${rnd(0, .08)})`; g.fillRect(rnd(0, w), rnd(0, h), 2, 2); } for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h), rnd(rmin, rmax), rnd(rmin, rmax) * .7, rnd(0, 3), 0, 7); g.fill(); } });
}
const phys = o => new THREE.MeshPhysicalMaterial(o);
let M;
function mats() {
  M = {
    plate: phys({ color: 0xfbf8f3, roughness: .18, clearcoat: .6 }),
    rim: phys({ color: 0xd4a95f, metalness: 1, roughness: .25 }),
    stone: phys({ map: ctex(512, 512, (g, w, h) => { g.fillStyle = '#e4dbcf'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(160,140,115,${rnd(.08, .25)})`; g.lineWidth = rnd(.5, 2); g.beginPath(); const y = rnd(0, h); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rnd(-30, 30), w * .6, y + rnd(-30, 30), w, y + rnd(-30, 30)); g.stroke(); } }), roughness: .3, clearcoat: .3 }),
    crust: phys({ map: speckleTex('#b88b56', ['#8a5d2e', '#d9b07a'], 900, 1, 3), roughness: .95 }),
    pistBody: phys({ map: speckleTex('#cdd986', ['#5d7d2a', '#3f5e1c', '#9a6a3a', '#e9efb8'], 260, 3, 8), roughness: .55, sheen: .4, sheenColor: 0xffffff }),
    pistTop: phys({ color: 0x5b7a2c, roughness: 1 }),
    choc: phys({ color: 0x2a140b, roughness: .18, clearcoat: 1, clearcoatRoughness: .1 }),
    chocSponge: phys({ map: speckleTex('#3b2216', ['#2a160d', '#4d2d1d'], 500, 1, 3), roughness: .9 }),
    redSponge: phys({ map: speckleTex('#7a1626', ['#5a0e1b', '#9a2234'], 600, 1, 3), roughness: .9 }),
    cream: phys({ color: 0xf6ece2, roughness: .55, sheen: .5, sheenColor: 0xffffff }),
    pinkCream: phys({ color: 0xf3c2c8, roughness: .5, sheen: .4, sheenColor: 0xffffff }),
    straw: phys({ color: 0xd21f2c, roughness: .25, clearcoat: 1, clearcoatRoughness: .2 }),
    seed: phys({ color: 0xf2d06b, roughness: .5 }),
    leaf: phys({ color: 0x3f7a2a, roughness: .6, side: THREE.DoubleSide }),
    rasp: phys({ color: 0xb8173f, roughness: .35, clearcoat: .6 }),
    blue: phys({ color: 0x2c3566, roughness: .45, sheen: .6, sheenColor: 0x8899cc }),
    black: phys({ color: 0x1a0f1e, roughness: .3, clearcoat: .8 }),
    cheese: phys({ map: speckleTex('#f3dca3', ['#e8c983', '#fbe9bf'], 300, 2, 6), roughness: .6 }),
    compote: phys({ color: 0x6e0f2a, roughness: .12, clearcoat: 1, transparent: true, opacity: .95 }),
    gold: phys({ color: 0xd8b04a, metalness: .9, roughness: .3 }),
    pastry: phys({ map: speckleTex('#d49a45', ['#a86a26', '#e9bd6e'], 900, 1, 4), roughness: .45, clearcoat: .7, clearcoatRoughness: .3 }),
    pistCrumb: phys({ color: 0x6f8f2e, roughness: .9 }),
    cookie: phys({ map: speckleTex('#3a2116', ['#2a160d', '#4f2e1e', '#5c3826'], 1400, 1, 4), roughness: .85 }),
    whiteChoc: phys({ color: 0xf1e4c8, roughness: .45 }), darkChip: phys({ color: 0x1a0d08, roughness: .25, clearcoat: .6 }),
  };
}
const mesh = (geo, mat, p, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
// Tortenstück als echter Keil mit Schnittflächen
function wedge(r, h, ang, mat) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(0, 0, r, -ang / 2, ang / 2, false); s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 3, curveSegments: 48 });
  g.rotateX(-Math.PI / 2); g.translate(0, 0, 0); g.computeVertexNormals();
  const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) * 2 + p.getY(i), p.getZ(i) * 2 + p.getY(i));
  return new THREE.Mesh(g, mat);
}
function scatter(parent, geo, mat, n, place) {
  const inst = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { place(o, i); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }
  inst.castShadow = true; parent.add(inst); return inst;
}
function strawberry(p, x, y, z, s = 1, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.set(rnd(-.2, .2), ry, rnd(-.2, .2)); p.add(g);
  const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector2(Math.sin(t * Math.PI) ** .8 * .05 * (1 - t * .35), t * .1)); }
  const geo = new THREE.LatheGeometry(pts, 28); geo.rotateX(Math.PI); geo.translate(0, .1, 0);
  mesh(geo, M.straw, g);
  scatter(g, new THREE.SphereGeometry(.0028, 5, 4), M.seed, 60, (o, i) => { const t = rnd(.15, .9), a = rnd(0, Math.PI * 2), rr = Math.sin(t * Math.PI) ** .8 * .05 * (1 - t * .35) + .001; o.position.set(Math.cos(a) * rr, .1 - t * .1, Math.sin(a) * rr); o.scale.set(1, 1.4, 1); });
  for (let i = 0; i < 6; i++) { const lf = mesh(new THREE.ConeGeometry(.012, .045, 3), M.leaf, g, 0, .1, 0); lf.rotation.set(Math.PI / 2 - .4, i / 6 * Math.PI * 2, 0); lf.translateY(.02); lf.scale.z = .3; }
}
function raspberry(p, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); p.add(g);
  scatter(g, new THREE.SphereGeometry(.009, 10, 8), M.rasp, 34, (o, i) => { const t = i / 34, a = i * 2.4, yy = t * .045, r = Math.sin(.3 + t * 2.6) * .022; o.position.set(Math.cos(a) * r, yy, Math.sin(a) * r); });
}
function berries(p, mat, n, area, y) { scatter(p, new THREE.SphereGeometry(.012, 14, 10), mat, n, o => { o.position.set(rnd(-area, area), y, rnd(-area, area)); o.scale.setScalar(rnd(.8, 1.2)); }); }
function drizzle(p, pts, r, mat) { mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => new THREE.Vector3(...a))), 64, r, 8), mat, p); }

/* ---------- Kuchen ---------- */
function build(id) {
  const g = new THREE.Group();
  if (id === 'pistazie') {
    const ang = Math.PI / 4.2, r = .32;
    const c = wedge(r, .03, ang, M.crust); g.add(c);
    const b = wedge(r - .004, .12, ang, M.pistBody); b.position.y = .03; g.add(b);
    const t = wedge(r - .004, .012, ang, M.pistTop); t.position.y = .15; g.add(t);
    scatter(g, new THREE.DodecahedronGeometry(.006, 0), M.pistCrumb, 600, o => { const a = rnd(-ang / 2 + .02, ang / 2 - .02), rr = Math.sqrt(Math.random()) * (r - .015); o.position.set(Math.cos(a) * rr, .164 + rnd(0, .006), -Math.sin(a) * rr); o.rotation.set(rnd(0, 3), rnd(0, 3), 0); o.scale.setScalar(rnd(.6, 1.5)); });
    g.children.forEach(m => m.position.x -= .15);
    drizzle(g, Array.from({ length: 9 }, (_, i) => [-.2 + i * .05, .011, .2 + (i % 2 ? .04 : -.02)]), .007, M.choc);
    g.rotation.y = -.6;
  } else if (id === 'redvelvet') {
    const W = .34, D = .12; let y = 0;
    [[M.redSponge, .045], [M.pinkCream, .02], [M.redSponge, .045], [M.pinkCream, .02], [M.redSponge, .045], [M.cream, .015]].forEach(([m, h]) => { const bx = new THREE.Mesh(new THREE.BoxGeometry(W, h, D), m); bx.position.y = y + h / 2; bx.castShadow = true; g.add(bx); y += h; });
    for (let i = 0; i < 5; i++) { const sw = mesh(new THREE.TorusKnotGeometry(.016, .008, 48, 8, 2, 3), M.cream, g, -.14 + i * .07, y + .012, 0); sw.rotation.x = Math.PI / 2; sw.scale.set(1, 1, .7); }
    strawberry(g, -.05, y + .01, 0, 1.15, .4); strawberry(g, .055, y + .01, .01, .9, 2);
    raspberry(g, .12, y + .01, -.02, 1); raspberry(g, -.13, y + .01, .02, .9);
  } else if (id === 'mango') {
    const geo = new THREE.SphereGeometry(.15, 64, 40); const p = geo.attributes.position, cols = [], c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = (y + .15) / .3; x *= 1.25 - k * .2; z *= .95; y = y * .85 + Math.sin(x * 10) * .008; p.setXYZ(i, x + (k > .7 ? (k - .7) * .1 : 0), Math.max(y, -.06), z);
      if (k > .78) c.set(0x5d7f2a).lerp(new THREE.Color(0x8aa03a), rnd(0, .3)); else if (k > .45) c.set(0xd23a2a).lerp(new THREE.Color(0x5d7f2a), (k - .45) / .33); else c.set(0xf5b23e).lerp(new THREE.Color(0xd23a2a), k / .45); cols.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
    mesh(geo, phys({ vertexColors: true, roughness: .08, clearcoat: 1, clearcoatRoughness: .05 }), g, 0, .135, 0);
    mesh(new THREE.BoxGeometry(.3, .004, .3), M.gold, g, 0, .002, 0).rotation.y = .3;
    const stem = mesh(new THREE.CylinderGeometry(.004, .006, .03, 8), phys({ color: 0x4a3a1a }), g, .03, .26, 0); stem.rotation.z = -.4;
    const lf = mesh(new THREE.SphereGeometry(.03, 12, 8), M.leaf, g, .055, .265, 0); lf.scale.set(1.6, .15, .6); lf.rotation.z = .3;
  } else if (id === 'schoko') {
    const ang = Math.PI / 4.4, r = .32;
    g.add(wedge(r, .05, ang, M.chocSponge)); const l1 = wedge(r - .002, .015, ang, M.choc); l1.position.y = .05; g.add(l1);
    const s2 = wedge(r, .05, ang, M.chocSponge); s2.position.y = .065; g.add(s2); const top = wedge(r + .004, .018, ang, M.choc); top.position.y = .115; g.add(top);
    for (let i = 0; i < 7; i++) { const a = -ang / 2 + (i + .5) / 7 * ang, len = rnd(.03, .07); drizzle(g, [[Math.cos(a) * (r + .004), .13, -Math.sin(a) * (r + .004)], [Math.cos(a) * (r + .006), .13 - len, -Math.sin(a) * (r + .006)]], .007, M.choc); }
    scatter(g, new THREE.BoxGeometry(.03, .004, .01), phys({ color: 0x4a2a18, roughness: .5 }), 40, o => { const a = rnd(-ang / 2 + .05, ang / 2 - .05), rr = rnd(.06, r - .03); o.position.set(Math.cos(a) * rr, .138, -Math.sin(a) * rr); o.rotation.set(rnd(-.4, .4), rnd(0, 3), rnd(-.4, .4)); });
    g.children.forEach(m => m.position.x -= .15); g.rotation.y = -.6;
    raspberry(g, .1, .005, .16, 1.1);
  } else if (id === 'beeren') {
    const W = .26;
    mesh(new THREE.BoxGeometry(W, .03, W), M.crust, g, 0, .015, 0); mesh(new THREE.BoxGeometry(W - .004, .11, W - .004), M.cheese, g, 0, .085, 0);
    mesh(new THREE.BoxGeometry(W, .012, W), M.compote, g, 0, .146, 0);
    for (let i = 0; i < 5; i++) drizzle(g, [[-.1 + i * .05, .15, W / 2 + .002], [-.1 + i * .05, .15 - rnd(.03, .09), W / 2 + .004]], .008, M.compote);
    berries(g, M.blue, 14, .09, .165); berries(g, M.black, 6, .08, .168);
    for (let i = 0; i < 5; i++) raspberry(g, rnd(-.08, .08), .152, rnd(-.08, .08), .8);
  } else if (id === 'baklava') {
    const s = new THREE.Shape(); s.moveTo(0, -.07); s.lineTo(.05, 0); s.lineTo(0, .07); s.lineTo(-.05, 0); s.lineTo(0, -.07);
    const lay = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 2 }); lay.rotateX(-Math.PI / 2);
    const pos = [[-.06, -.05], [.06, -.05], [0, .06], [-.12, .06], [.12, .06]];
    pos.forEach(([x, z], i) => { const b = mesh(lay, M.pastry, g, x, 0, z); b.rotation.y = rnd(-.1, .1);
      for (let k = 1; k < 5; k++) { const line = mesh(new THREE.ExtrudeGeometry(s, { depth: .002, bevelEnabled: false }).rotateX(-Math.PI / 2), phys({ color: 0xf1c77a, roughness: .6 }), g, x, k * .01, z); line.scale.setScalar(1.01); line.rotation.y = b.rotation.y; }
      scatter(g, new THREE.DodecahedronGeometry(.005, 0), M.pistCrumb, 70, o => { o.position.set(x + rnd(-.025, .025), .056, z + rnd(-.035, .035)); o.rotation.set(rnd(0, 3), rnd(0, 3), 0); });
    });
  }
  else if (id === 'cookie') {
    const ck = (x, y, z, s, rx, rz, chunks) => {
      const geo = new THREE.CylinderGeometry(.11, .113, .024, 56, 3); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const px = p.getX(i), pz = p.getZ(i), py = p.getY(i), r = Math.hypot(px, pz), a = Math.atan2(pz, px), e = 1 + Math.sin(a * 7 + x * 9) * .035 + Math.sin(a * 13) * .015;
        p.setXYZ(i, px * e, py > 0 ? py + (1 - r / .113) * .016 + Math.sin(px * 70) * Math.cos(pz * 64) * .004 : py, pz * e); }
      geo.computeVertexNormals(); const m = mesh(geo, M.cookie, g, x, y, z); m.scale.setScalar(s); m.rotation.set(rx, 0, rz);
      if (chunks) { scatter(g, new THREE.BoxGeometry(.02, .013, .016), M.whiteChoc, 9, o => { const a = rnd(0, 6.28), rr = rnd(.01, .085) * s; o.position.set(x + Math.cos(a) * rr, y + .018 * s + (1 - rr / (.113 * s)) * .012, z + Math.sin(a) * rr); o.rotation.set(rnd(-.4, .4), rnd(0, 3), rnd(-.4, .4)); });
        scatter(g, new THREE.DodecahedronGeometry(.008, 0), M.darkChip, 14, o => { const a = rnd(0, 6.28), rr = rnd(.01, .09) * s; o.position.set(x + Math.cos(a) * rr, y + .017 * s + (1 - rr / (.113 * s)) * .012, z + Math.sin(a) * rr); o.scale.setScalar(rnd(.7, 1.3)); }); }
    };
    ck(-.03, .014, .02, 1.15, 0, 0, false); ck(.0, .044, 0, 1.1, 0, 0, true); ck(.22, .06, -.08, 1, .1, -.55, false);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

/* ---------- Bühne ---------- */
function stage() {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(28, 1, .05, 50); camera.position.set(0, .5, 1.12); camera.lookAt(0, .09, 0);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
  const key = new THREE.SpotLight(0xfff0dc, 30, 6, .5, .6, 1.5); key.position.set(1.2, 2.2, 1.4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0005; key.shadow.radius = 4; scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd9a8, 1.6); rim.position.set(-1.5, 1, -1.8); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x6b5444, .5));
  root = new THREE.Group(); scene.add(root);
  mats();
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(.52, .55, .5, 80), M.stone); ped.position.y = -.27; ped.receiveShadow = true; root.add(ped);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(.42, .36, .02, 80), M.plate); plate.position.y = -.01; plate.receiveShadow = true; plate.castShadow = true; root.add(plate);
  const rimR = new THREE.Mesh(new THREE.TorusGeometry(.415, .004, 8, 96), M.rim); rimR.rotation.x = Math.PI / 2; rimR.position.y = 0; root.add(rimR);
  holder = new THREE.Group(); root.add(holder);
}
function show(i) {
  if (i === current) return; const old = holder.children[0]; current = i;
  const next = build(CAKES[i].id); next.position.y = .4; next.scale.setScalar(.6); next.traverse(o => { if (o.material) { o.material = o.material; } });
  switching = { t: 0, old, next }; holder.add(next);
}
function size(el) { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.position.z = w < 500 ? 1.3 : 1.12; camera.updateProjectionMatrix(); }
function loop(now) {
  raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (!drag) { spin += vel; vel += ((reduce ? 0 : .0035) - vel) * .02; }
  root.rotation.y = spin;
  if (switching) {
    const s = switching; s.t = Math.min(1, s.t + dt * 1.8); const e = 1 - Math.pow(1 - s.t, 3);
    s.next.position.y = .4 * (1 - e); s.next.scale.setScalar(.6 + .4 * e);
    if (s.old) { s.old.position.y = -.05 * e; s.old.scale.setScalar(1 - e); }
    if (s.t >= 1) { if (s.old) { holder.remove(s.old); s.old.traverse(o => { o.geometry && o.geometry.dispose(); }); } switching = null; }
  }
  renderer.render(scene, camera);
}
export function initCakes(el, onChange) {
  const cv = el.querySelector('canvas');
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage(); size(el); show(0); onChange && onChange(0);
  addEventListener('resize', () => size(el));
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, s: spin }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const ns = drag.s + (e.clientX - drag.x) * .01; vel = ns - spin; spin = ns; });
  const up = () => { drag = null; vel = THREE.MathUtils.clamp(vel, -.08, .08); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(raf); if (visible) { last = performance.now(); raf = requestAnimationFrame(loop); } }).observe(el);
  return { show: i => { show(i); onChange && onChange(i); }, get current() { return current; } };
}
