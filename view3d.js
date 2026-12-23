/* Brausealarm: 3D-Darstellung mit Three.js. Alle Modelle entstehen hier aus Grundformen.
   Zeigt nur an, was sim.js berechnet hat. Fehlt WebGL, zeichnet main.js die flache Ansicht. */
import * as T from './three.module.min.js';
const S = self.Sim, A = self.Art, { W, H, MAPS, at } = S, INK = '#2a1430', PI = Math.PI;
const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const O = new T.Object3D(), COL = new T.Color(), V3 = new T.Vector3();

/* ---------- Bausteine ---------- */
function mat(x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
  O.position.set(x, y, z); O.scale.set(sx, sy, sz); O.rotation.set(rx, ry, rz); O.updateMatrix(); return O.matrix.clone();
}
/* Viele Teile zu einer Form mit Farben je Ecke verschmelzen */
function bake(parts) {
  const p = [], n = [], c = [];
  for (const [geo, color, m] of parts) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()); if (m) g.applyMatrix4(m);
    COL.set(color); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) c.push(COL.r, COL.g, COL.b);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g;
}
const std = (color, roughness = .5, metalness = 0, more) => new T.MeshStandardMaterial({ color, roughness, metalness, ...more });
const vinyl = (color, more) => new T.MeshPhysicalMaterial({ color, roughness: .42, clearcoat: .7, clearcoatRoughness: .22, ...more });
const box = (x, y, z) => new T.BoxGeometry(x, y, z), cyl = (a, b, h, n = 20, open = false) => new T.CylinderGeometry(a, b, h, n, 1, open), ball = (r, a = 20, b = 14) => new T.SphereGeometry(r, a, b);
const lathe = (pts, n = 28, smooth = 0) => { let v = pts.map(q => new T.Vector2(q[0], q[1])); if (smooth) v = new T.SplineCurve(v).getPoints(smooth).map(q => (q.x = Math.max(0, q.x), q)); return new T.LatheGeometry(v, n); };
function tex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
const mesh = (g, m, x = 0, y = 0, z = 0, shadow = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = shadow; return o; };
const vc = (r = .5, m = 0, more) => std('#ffffff', r, m, { vertexColors: true, ...more });

/* ---------- Figuren ---------- */
const DARK = std(INK, .35), WHITE = std('#ffffff', .25), PINK = std('#ff6f8d', .6, 0, { transparent: true, opacity: .55 }), MOUTH = std('#7d1836', .5);
const eyeG = ball(1, 18, 12), grinG = new T.SphereGeometry(1, 20, 10, 0, PI * 2, PI / 2, PI / 2), smileG = new T.TorusGeometry(.068, .015, 8, 18, PI), armG = new T.CapsuleGeometry(.05, .14, 4, 10), handG = ball(.078, 14, 10), bootG = ball(1, 16, 12);
function deform(g, f) { const p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
const BODY = [
  () => lathe([[0, -.4], [.055, -.39], [.1, -.345], [.22, -.27], [.325, -.13], [.352, .01], [.32, .15], [.215, .28], [.1, .35], [.06, .4], [0, .425]], 36, 48),
  () => deform(ball(.385, 40, 30), v => { const r = Math.hypot(v.x, v.z); v.y *= .94; if (v.y > 0) v.y -= .17 * Math.exp(-r * r / .022); v.x *= 1 + .06 * Math.max(0, v.y) / .3; }),
  () => deform(ball(.4, 48, 44), v => { const k = v.y / .4; v.x *= (1 - .55 * Math.max(0, k) ** 2) * (1 + .05 * Math.cos(v.y * 34) * Math.min(1, Math.abs(v.x) / .3) ** 3); v.z *= .7 * (1 - .4 * Math.max(0, k) ** 2); v.y *= k > 0 ? 1.28 : .98; if (k > .5) v.x += (k - .5) * .16; }),
  () => ball(.375, 36, 26)
];
const leaf = (l, w) => { const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(l * .35, w, l, 0); s.quadraticCurveTo(l * .35, -w, 0, 0); return new T.ExtrudeGeometry(s, { depth: .012, bevelSize: .012, bevelThickness: .012, bevelSegments: 3, curveSegments: 12 }); };
const tube = (pts, r) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 14, r, 8);
let bodyGeo = [], umbrellaG;
function umbrella() {
  if (!umbrellaG) {
    const parts = [[cyl(.017, .017, .42, 8), '#9a6a35', mat(0, .1, 0)], [ball(.035, 10, 8), '#ffd23c', mat(0, .34, 0)]];
    for (let i = 0; i < 12; i++) parts.push([new T.ConeGeometry(.42, .2, 3, 1, true, i * PI / 6, PI / 6), i % 2 ? '#ffffff' : '#ff5f98', mat(0, .23, 0)]);
    umbrellaG = bake(parts);
  }
  return mesh(umbrellaG, umbrella.m || (umbrella.m = vc(.5, 0, { side: T.DoubleSide })));
}
function hero(ch) {
  const C = { ...A.CHARS[ch], ...(ch === 0 ? { c: '#ffe02a', d: '#f0b400' } : 0) }, root = new T.Group(), tilt = new T.Group(), turn = new T.Group(), body = new T.Group(), skin = vinyl(C.c), dark = vinyl(C.d);
  root.add(tilt); tilt.add(turn); turn.add(body); body.position.y = .5;
  body.add(mesh(bodyGeo[ch] || (bodyGeo[ch] = BODY[ch]()), skin));
  const zf = [.29, .33, .245, .335][ch], ey = .075;
  const eyes = [], face = new T.Group(); body.add(face);
  for (const s of [-1, 1]) {
    const e = new T.Group(); e.position.set(s * .118, ey, zf - .01); e.rotation.y = s * .22; e.rotation.x = -.1;
    const w = mesh(eyeG, WHITE); w.scale.set(.088, .118, .05); const p = mesh(eyeG, DARK, -s * .012, .004, .035, false); p.scale.set(.05, .073, .028); const q = mesh(eyeG, WHITE, -s * .012 + .02, .034, .057, false); q.scale.set(.02, .022, .012);
    e.add(w, p, q); face.add(e); eyes.push(e);
    const c = mesh(eyeG, PINK, s * .215, -.055, zf - .055, false); c.scale.set(.05, .032, .025); c.rotation.y = s * .6; face.add(c);
  }
  const mz = zf + [.045, .055, .05, .035][ch], smile = mesh(smileG, DARK, 0, -.06, mz, false); smile.rotation.z = PI;
  const open = mesh(grinG, MOUTH, 0, -.055, mz - .012, false); open.scale.set(.1, .1, .04);
  const sad = mesh(smileG, DARK, 0, -.125, mz, false); sad.scale.setScalar(.85); face.add(smile, open, sad);
  const arms = [-1, 1].map(s => { const a = new T.Group(); a.position.set(s * .315, .02, .02); a.add(mesh(armG, dark, 0, -.1, 0), mesh(handG, skin, 0, -.22, 0)); body.add(a); return a; });
  const legs = [-1, 1].map(s => { const l = new T.Group(); l.position.set(s * .135, .2, 0); l.add(mesh(armG, dark, 0, -.02, 0)); const b = mesh(bootG, DARK, 0, -.115, .035); b.scale.set(.105, .075, .145); const k = mesh(bootG, WHITE, 0, -.155, .035); k.scale.set(.112, .035, .152); l.add(b, k); turn.add(l); return l; });
  const top = new T.Group(); body.add(top); const green = std('#3aa655', .5, 0, { side: T.DoubleSide }), stem = std('#6f8f2e', .7);
  if (ch === 0) { top.position.y = .4; top.add(mesh(cyl(.02, .028, .09, 8), stem, 0, .02, 0)); const l = mesh(leaf(.3, .11), green, .01, .05, 0); l.rotation.set(-.9, -.2, .45); top.add(l); }
  if (ch === 1) { top.position.y = .2; top.add(mesh(tube([[0, -.02, 0], [.02, .16, 0], [.09, .28, -.01], [.2, .37, 0]], .02), stem)); const l = mesh(leaf(.22, .08), green, .17, .35, 0); l.rotation.set(-1, .2, -.35); top.add(l); }
  if (ch === 2) { top.position.y = .4; for (const s of [-1, 1]) { const l = mesh(leaf(.24, .09), dark, 0, -.02, -.02); l.rotation.set(-.8, s > 0 ? 0 : PI, s > 0 ? .35 : -.35); top.add(l); } body.add(mesh(tube([[.04, .42, -.05], [0, .2, -.225], [0, -.1, -.29], [0, -.3, -.2]], .014), std('#c9ffd9', .5))); }
  if (ch === 3) { top.position.y = .335; top.add(mesh(cyl(.09, .12, .05, 14), DARK, 0, .01, 0)); for (let i = 0; i < 5; i++) { const a = i * PI * .4, c = mesh(new T.ConeGeometry(.055, .17, 4), dark, Math.cos(a) * .125, .06, Math.sin(a) * .125); c.rotation.set(Math.sin(a) * .75, 0, -Math.cos(a) * .75); top.add(c); } }
  const shade = umbrella(); shade.position.y = ch === 1 || ch === 2 ? .62 : .5; body.add(shade);
  const h = { root, tilt, turn, body, skin, eyes, smile, open, sad, arms, legs, top, shade, yaw: 0, ch };
  h.pose = (t, o) => {
    const run = o.mv ? Math.sin(t * 15) : 0, hop = o.mv ? Math.abs(Math.cos(t * 15)) : 0, br = Math.sin(t * 3 + ch) * .015;
    body.position.y = .5 + hop * .06 + (o.jump || 0); body.scale.set(1 - br - (hop - .5) * (o.mv ? .05 : 0), 1 + br + (hop - .5) * (o.mv ? .07 : 0), 1 - br); body.rotation.set(o.mv ? .12 : 0, 0, run * .05);
    legs.forEach((l, i) => { l.rotation.x = run * (i ? .85 : -.85); l.position.y = .2 + (o.jump || 0); });
    arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.set(o.cheer ? 0 : run * (i ? -.9 : .9), 0, o.cheer ? s * (2.55 + Math.sin(t * 9 + i) * .2) : s * .42); });
    top.rotation.z = Math.sin(t * (o.mv ? 15 : 2.5)) * (o.mv ? .13 : .05);
    const blink = !o.sad && (t * .7 + ch * .31) % 1 > .96; eyes.forEach(e => { e.scale.y = blink ? .12 : 1; });
    smile.visible = !o.cheer && !o.sad; open.visible = !!o.cheer; sad.visible = !!o.sad; shade.visible = !!o.shield; if (o.shield) shade.rotation.y = t * 1.5;
    if (o.slow !== h.ice) { h.ice = o.slow; skin.color.set(o.slow ? '#a8dfff' : C.c); }
  };
  return h;
}

/* ---------- Dosen ---------- */
const canBody = cyl(.235, .235, .44, 28, true), canG = bake([[lathe([[0, 0], [.17, 0], [.19, .02], [.235, .075]]), '#dfe6ee'], [lathe([[.235, .515], [.195, .585], [.195, .605], [.175, .605], [.17, .585], [0, .58]]), '#eef3f8'], [cyl(.05, .05, .012, 14), '#8b98aa', mat(.03, .592, 0, 1.2, 1, .8)], [cyl(.035, .035, .008, 12), INK, mat(-.08, .588, 0)]]);
const steel = vc(.25, .85), canMats = {};
function canMat(col, kind) {
  return canMats[col + kind] || (canMats[col + kind] = new T.MeshStandardMaterial({ roughness: .28, metalness: .35, map: tex(512, 256, (g, w, h) => {
    g.fillStyle = col; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 2; k++) {
      g.save(); g.translate(k * 256, 0);
      if (kind === 1) { g.fillStyle = '#ffe14d'; g.beginPath(); g.moveTo(0, 60); for (let i = 0; i <= 8; i++) g.lineTo(i * 32, i % 2 ? 24 : 78); for (let i = 8; i >= 0; i--) g.lineTo(i * 32, i % 2 ? 232 : 178); g.fill(); g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 20, 78); g.lineTo(128 + s * 74, 128); g.lineTo(128 + s * 20, 178); g.lineTo(128 + s * 20, 146); g.lineTo(128, 146); g.lineTo(128, 110); g.lineTo(128 + s * 20, 110); g.fill(); } }
      else if (kind === 2) { g.fillStyle = '#ff9d2e'; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(256, 90); for (let i = 3; i >= 0; i--) { const d = [190, 120, 225, 150][i]; g.bezierCurveTo(i * 64 + 58, d + 40, i * 64 + 20, d + 40, i * 64 + 16, 100); g.quadraticCurveTo(i * 64 + 8, 70, i * 64, 90); } g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(150, 100, 8, 70); }
      else { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 150); g.bezierCurveTo(80, 90, 170, 210, 256, 150); g.lineTo(256, 212); g.bezierCurveTo(170, 272, 80, 152, 0, 212); g.fill(); for (const [a, b, r] of [[128, 92, 17], [92, 62, 11], [166, 54, 9]]) { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); } }
      g.restore();
    }
  }) }));
}
let glowT;
const glowMat = () => new T.MeshBasicMaterial({ map: glowT || (glowT = tex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); })), color: '#ff4030', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending });
const flat = new T.PlaneGeometry(1, 1).rotateX(-PI / 2);
function can(col, kind) {
  const root = new T.Group(), b = new T.Group(); b.add(mesh(canBody, canMat(col, kind), 0, .295, 0), mesh(canG, steel)); const glow = mesh(flat, glowMat(), 0, .03, 0, false); glow.scale.setScalar(1.7); root.add(glow, b);
  return { root, b, glow, pose(t, left) { const p = Math.max(0, Math.min(1, 1 - left)), s = 1.12 + Math.sin(t * (8 + p * 22)) * (.03 + p * .06) + p * .1; b.scale.set(s, 2.25 - s + p * .1, s); b.rotation.set(Math.cos(t * (9 + p * 26)) * (.02 + p * .07), .5, Math.sin(t * (10 + p * 30)) * (.02 + p * .09)); glow.material.opacity = Math.max(0, p - .5) * (1.1 + .7 * Math.sin(t * 24)); } };
}

/* ---------- Kisten, Kessel, Extras ---------- */
function crateGeo(th) {
  const p = [], bot = [['#a8651a', '#ffe066'], ['#3f9c5c', '#ffffff'], ['#cfe6f2', '#ff5f8c'], ['#b8405f', '#8ff0bd']];
  p.push([box(.86, .06, .86), th.boxD, mat(0, .05, 0)]);
  for (const s of [-1, 1]) {
    p.push([box(.9, .2, .06), th.box, mat(0, .13, s * .42)], [box(.9, .07, .06), th.box, mat(0, .5, s * .42)], [box(.9, .11, .055), th.boxD, mat(0, .285, s * .418)], [box(.3, .13, .02), '#ffffff', mat(0, .15, s * .455)], [box(.2, .035, .012), th.boxD, mat(0, .15, s * .468)]);
    p.push([box(.06, .2, .8), th.box, mat(s * .42, .13, 0)], [box(.06, .07, .8), th.box, mat(s * .42, .5, 0)], [box(.055, .11, .8), th.boxD, mat(s * .418, .285, 0)]);
    for (const z of [-1, 1]) p.push([box(.1, .54, .1), th.box, mat(s * .405, .27, z * .405)]);
  }
  const glass = lathe([[0, .08], [.105, .08], [.11, .12], [.11, .36], [.09, .42], [.045, .5], [.042, .59]], 10), cap = cyl(.062, .07, .045, 10);
  for (let i = 0; i < 9; i++) { const c = bot[(i * 5 + (i > 4 ? 1 : 0)) % 4], x = (i % 3 - 1) * .25, z = (Math.floor(i / 3) - 1) * .25; if (i === 5) continue; p.push([glass, c[0], mat(x, 0, z)], [cap, c[1], mat(x, .605, z)]); }
  return bake(p);
}
function kettleGeo(th) {
  const p = [[lathe([[.44, 0], [.45, .04], [.45, .1], [.425, .12], [.425, .5], [.45, .52], [.45, .6], [.42, .63], [.36, .72], [.25, .79], [.12, .82], [0, .825]], 30), th.wall], [cyl(.455, .455, .05, 30), th.wallD, mat(0, .31, 0)]];
  for (let i = 0; i < 12; i++) { const a = i * PI / 6; p.push([ball(.03, 8, 6), th.wallL, mat(Math.cos(a) * .455, .56, Math.sin(a) * .455)], [ball(.03, 8, 6), th.wallL, mat(Math.cos(a) * .455, .07, Math.sin(a) * .455)]); }
  return bake(p);
}
const wheelG = c => { const p = [[new T.TorusGeometry(.19, .035, 10, 26).rotateX(PI / 2), c, mat(0, .97, 0)], [cyl(.035, .045, .2, 10), '#8b98aa', mat(0, .88, 0)], [ball(.055, 10, 8), '#ffffff', mat(0, .98, 0)]]; for (let i = 0; i < 3; i++) p.push([box(.36, .035, .045), c, mat(0, .97, 0, 1, 1, 1, 0, i * PI / 3 + .3)]); return bake(p); };
const dialT = () => tex(128, 128, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.lineWidth = 13; g.strokeStyle = '#54b96a'; g.beginPath(); g.arc(64, 66, 42, PI, PI * 1.6); g.stroke(); g.strokeStyle = '#e02f3f'; g.beginPath(); g.arc(64, 66, 42, PI * 1.6, PI * 2); g.stroke(); g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 9; g.beginPath(); g.moveTo(64, 72); g.lineTo(84, 42); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(64, 72, 10, 0, 7); g.fill(); });
const tokenG = cyl(.35, .35, .1, 34).rotateY(PI / 2), tokenM = {};
const token = k => { const rim = tokenM.rim || (tokenM.rim = std('#ffd76a', .25, .8)); tokenM[k] = tokenM[k] || std('#ffffff', .35, 0, { map: tex(256, 256, g => A.item(g, 128, 128, 336, k, 0)), emissive: '#ffffff', emissiveIntensity: .12 }); const r = new T.Group(), m = mesh(tokenG, [rim, tokenM[k], tokenM[k]]); r.add(m); r.disc = m; return r; };

/* ---------- Ansicht ---------- */
class View {
  constructor() {
    const r = this.r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    this.el = r.domElement; this.el.className = 'gl'; this.el.setAttribute('aria-hidden', 'true');
    this.level = 0; this.slow = 0; this.grace = performance.now() + 2500; this.cam = new T.PerspectiveCamera(30, 1, .5, 160); this.m = -1; this.cans = new Map(); this.heroes = []; this.items = new Map(); this.bits = []; this.flash = 0;
    // Spiegelungen: ein einfacher Raum mit Leuchtflächen
    const e = new T.Scene(); e.add(new T.Mesh(box(20, 12, 20), new T.MeshBasicMaterial({ color: '#8a7688', side: T.BackSide })));
    for (const [x, y, z, a, b] of [[0, 5.8, 0, 9, 3], [-6, 5.8, 4, 3, 8], [6, 5.8, -4, 3, 8]]) { const l = new T.Mesh(box(a, .1, b), new T.MeshBasicMaterial()); l.material.color.setScalar(9); l.position.set(x, y, z); e.add(l); }
    const g = new T.PMREMGenerator(r); this.env = g.fromScene(e, .03).texture; g.dispose();
    this.shared(); this.portraits(); this.posterScene();
  }
  light(sc, x, z, size, shadow = 2048) {
    sc.environment = this.env; sc.environmentIntensity = .55; sc.add(new T.HemisphereLight('#fff6ea', '#a88bb0', 1.25));
    const front = new T.DirectionalLight('#ffeedd', 1.15); front.position.set(x + 2, 5, z + 12); front.target.position.set(x, 0, z); sc.add(front, front.target);
    const d = new T.DirectionalLight('#fff3da', 2.1); d.position.set(x - 5, 13, z + 5.5); d.target.position.set(x, 0, z); d.castShadow = true; d.shadow.mapSize.set(shadow, shadow);
    Object.assign(d.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 34 }); d.shadow.bias = -.0004; d.shadow.normalBias = .03; d.shadow.radius = 3; sc.add(d, d.target); return d;
  }
  shared() {
    const s = this.sc = new T.Scene(); this.sun = this.light(s, 7, 5, 11);
    this.burstLight = new T.PointLight('#ffd0ea', 0, 9, 1.6); this.burstLight.position.y = 1.4; s.add(this.burstLight);
    const inst = (g, m, n, shadow = true) => { const i = new T.InstancedMesh(g, m, n); i.count = 0; i.castShadow = shadow; i.receiveShadow = shadow; i.frustumCulled = false; s.add(i); return i; };
    this.foam = inst(ball(1, 12, 9), std('#ffffff', .3, 0, { emissive: '#ffc4de', emissiveIntensity: .3 }), W * H * 11);
    this.mud = inst(ball(1, 14, 8), std('#ff6f00', .16, 0, { envMapIntensity: .5 }), W * H * 5); this.mud.castShadow = false;
    this.bitM = inst(box(1, 1, 1), std('#ffffff', .5), 220); this.drops = inst(ball(1, 8, 6), std('#ffffff', .15, 0, { transparent: true, opacity: .85 }), 220, false);
    this.arrow = mesh(new T.ConeGeometry(.13, .24, 4), std('#ffffff', .3, 0, { emissive: '#ffffff', emissiveIntensity: .45 }), 0, 0, 0, false); this.arrow.rotation.x = PI; s.add(this.arrow);
    this.soapG = ball(.62, 28, 20); this.soapM = new T.MeshPhysicalMaterial({ color: '#d5f3ff', roughness: .04, metalness: 0, transparent: true, opacity: .3, clearcoat: 1, iridescence: 1, depthWrite: false });
    const puff = tex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
    this.puffs = Array.from({ length: 24 }, () => { const p = new T.Sprite(new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0 })); s.add(p); return p; });
  }

  /* Halle und Spielfeld für eine Arena aufbauen */
  arena(m) {
    if (this.m === m) return; this.m = m; this.grace = performance.now() + 1500;
    if (this.hall) { this.sc.remove(this.hall); this.hall.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); if (o.material) for (const q of [].concat(o.material)) { if (q.map) q.map.dispose(); q.dispose(); } }); }
    const th = A.THEMES[m], M = MAPS[m], h = this.hall = new T.Group(); this.sc.add(h);
    const wallC = ['#a3295a', '#2d57a0', '#6d3a86'][m], floorC = ['#6d1f4c', '#23407c', '#472259'][m];
    this.sc.background = new T.Color(floorC).multiplyScalar(.45); this.sc.fog = new T.Fog(this.sc.background, 30, 60);
    const X = (W - 1) / 2, Z = (H - 1) / 2, metal = std(th.wall, .26, .45), metalD = std(th.wallD, .35, .45);
    // Spielfläche auf einem Podest
    const top = mesh(new T.PlaneGeometry(W, H).rotateX(-PI / 2), std('#c4c0c8', .5, .02, { map: tex(W * 96, H * 96, g => A.floor(g, m, 96, true)) }), X, 0, Z); top.castShadow = false; h.add(top);
    h.add(mesh(box(W + .9, .7, H + .9), std(th.edge, .6), X, -.36, Z), mesh(box(W + 1.3, .3, H + 1.3), metalD, X, -.75, Z));
    // Rohrrahmen mit Flanschen
    for (const s of [-1, 1]) {
      const a = mesh(cyl(.17, .17, W + .62, 18), metal, X, .13, Z + s * (H / 2 + .31)); a.rotation.z = PI / 2; const b = mesh(cyl(.17, .17, H + .62, 18), metal, X + s * (W / 2 + .31), .13, Z); b.rotation.x = PI / 2; h.add(a, b);
      for (const q of [-1, 1]) h.add(mesh(ball(.24, 18, 14), metal, X + s * (W / 2 + .31), .13, Z + q * (H / 2 + .31)));
      for (let i = 0; i < 5; i++) { const f = mesh(cyl(.235, .235, .13, 18), metalD, X + (i - 2) * 3, .13, Z + s * (H / 2 + .31)); f.rotation.z = PI / 2; h.add(f); }
      for (let i = 0; i < 3; i++) { const f = mesh(cyl(.235, .235, .13, 18), metalD, X + s * (W / 2 + .31), .13, Z + (i - 1) * 3.4); f.rotation.x = PI / 2; h.add(f); }
    }
    // Feste Teile je Feld
    const ket = [], dial = [], wheel = [], ice = [], belt = [], cell = (x, z, k) => { (k ? ket : ice).push(mat(x, 0, z)); };
    this.vents = [];
    for (let i = 0; i < M.s.length; i++) {
      const x = i % W, z = Math.floor(i / W), k = M.s[i];
      if (k === '#') { cell(x, z, 1); if ((x * 3 + z) % 2) dial.push(mat(x, .84, z + .03, 1, 1, 1, .34, 0, 0)); else wheel.push(mat(x, 0, z, 1, 1, 1, 0, rnd(i) * 6, 0)); if (i % 5 === 0 && this.vents.length < 8) this.vents.push([x, z, rnd(i, 1)]); }
      if (k === '~') ice.push(mat(x, .035, z));
      if (S.BELT[k]) belt.push([x, z, S.BELT[k]]);
      if (k === 'A' || k === 'B') {
        const c = k === 'A' ? '#ffc22e' : '#ff5c84', r = mesh(new T.TorusGeometry(.37, .1, 14, 34).rotateX(PI / 2), std(c, .25, .55), x, .06, z);
        const hole = mesh(new T.CircleGeometry(.36, 30).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: tex(128, 128, g => { const q = g.createRadialGradient(64, 64, 6, 64, 64, 64); q.addColorStop(0, '#05010a'); q.addColorStop(.55, '#22093a'); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 5; for (let j = 0; j < 3; j++) { g.beginPath(); for (let u = 0; u < 20; u++) g.lineTo(64 + Math.cos(j * 2.1 + u * .13) * (58 - u * 2.3), 64 + Math.sin(j * 2.1 + u * .13) * (58 - u * 2.3)); g.stroke(); } }) }), x, .03, z, false); hole.userData.spin = 1;
        h.add(r, hole); for (let j = 0; j < 8; j++) h.add(mesh(ball(.035, 8, 6), WHITE.clone(), x + Math.cos(j * PI / 4) * .37, .155, z + Math.sin(j * PI / 4) * .37, false));
      }
    }
    const put = (g, mt, list, shadow = true) => { if (!list.length) return; const q = new T.InstancedMesh(g, mt, list.length); list.forEach((a, i) => q.setMatrixAt(i, a)); q.castShadow = q.receiveShadow = shadow; h.add(q); return q; };
    const kg = kettleGeo(th); put(kg, vc(.28, .4), ket); put(wheelG(m === 0 ? '#e8443f' : m === 1 ? '#f08a24' : '#ffc22e'), vc(.35, .1), wheel);
    if (dial.length) { put(cyl(.23, .25, .08, 24).rotateY(PI / 2), [std('#e9eef4', .25, .8), std('#ffffff', .35, 0, { map: dialT() }), metalD.clone()], dial); }
    if (ice.length) { const q = put(box(1, .07, 1), new T.MeshPhysicalMaterial({ color: '#bfe9ff', roughness: .06, transparent: true, opacity: .42, clearcoat: 1, clearcoatRoughness: .04 }), ice); q.castShadow = false; }
    this.beltT = null;
    if (belt.length) {
      this.beltT = tex(128, 128, g => { g.fillStyle = '#34414e'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#26313c'; for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 5, 128); g.strokeStyle = '#a9bccb'; g.lineWidth = 13; g.lineCap = g.lineJoin = 'round'; for (const o of [22, 86]) { g.beginPath(); g.moveTo(o, 34); g.lineTo(o + 24, 64); g.lineTo(o, 94); g.stroke(); } }, true);
      const pos = [], uv = [], nor = [], rail = [], roll = [];
      for (const [x, z, d] of belt) {
        const a = -(d - 2) * PI / 2, R = (u, v) => [x + Math.cos(a) * u + Math.sin(a) * v, .1, z - Math.sin(a) * u + Math.cos(a) * v], q = [[-.5, -.4], [-.5, .4], [.5, .4], [-.5, -.4], [.5, .4], [.5, -.4]];
        for (const [u, v] of q) { pos.push(...R(u, v)); uv.push(u + .5, .5 - v); nor.push(0, 1, 0); }
        for (const s of [-1, 1]) { const b = R(0, s * .44); rail.push(mat(b[0], .08, b[2], 1, 1, 1, 0, a, 0)); }
        for (const u of [-.25, .25]) { const b = R(u, 0); roll.push(mat(b[0], .045, b[2], 1, 1, 1, PI / 2, 0, -a)); }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      const b = mesh(g, std('#ffffff', .75, 0, { map: this.beltT })); b.castShadow = false; h.add(b); put(box(1, .16, .11), std('#ffc72e', .4, .1), rail);
    }
    this.crates = put(crateGeo(th), vc(.48), Array(W * H).fill(mat(0, 0, 0))); this.crates.frustumCulled = false; this.crates.count = 0; this.gridSig = '';
    // Halle ringsum
    const ground = mesh(new T.PlaneGeometry(140, 120).rotateX(-PI / 2), std(floorC, .8, 0, { map: tex(256, 256, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#d9cfe0'; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); g.strokeStyle = 'rgba(40,10,50,.35)'; g.lineWidth = 6; g.strokeRect(0, 0, 128, 128); g.strokeRect(128, 128, 128, 128); }, true) }), X, -.9, Z); ground.material.map.repeat.set(35, 30); ground.castShadow = false; h.add(ground);
    h.add(mesh(box(140, 26, 1), std(wallC, .9), X, 12, -15, false));
    const tankG = lathe([[1.1, 0], [1.15, .15], [1.05, .3], [1.05, 3], [1.15, 3.1], [1.12, 3.3], [.85, 3.75], [.4, 3.98], [0, 4.02]], 34), tanks = [], bands = [];
    const spots = [[-3.4, .2, 1], [-3.7, 5.4, .8], [-6.6, 2.6, 1.3], [17.4, .2, 1], [17.7, 5.4, .8], [20.6, 2.6, 1.3], [-7.4, 8.6, 1], [21.4, 8.6, 1]]; for (let i = 0; i < 9; i++) spots.push([-5 + i * 3, -4.6 - i % 2 * 1.3, .8 + rnd(i) * .5]);
    for (const [x, z, q] of spots) { tanks.push(mat(x, -.9, z, q)); for (const y of [.9, 2.1]) bands.push(mat(x, -.9 + y * q, z, q)); }
    put(tankG, std(['#e8705a', '#7fa8d8', '#9a63b8'][m], .35, .25), tanks); put(cyl(1.08, 1.08, .16, 34), std(m === 1 ? '#f08a24' : '#ffffff', .4, .1), bands);
    const pipe = (pts, r) => { const q = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'catmullrom', .08), 90, r, 12), metal); h.add(q); };
    pipe([[-30, 2.6, -8], [-3, 2.6, -8], [-2.5, 5.2, -8], [16, 5.2, -8], [16.5, 2, -8], [45, 2, -8]], .32); pipe([[-30, -.5, 12.9], [0, -.5, 12.9], [.5, -.5, 14.2], [13, -.5, 14.2], [13.5, -.5, 13], [45, -.5, 13]], .28);
    const stack = []; for (let i = 0; i < 26; i++) { const c = i % 13, s = i < 13 ? -1 : 1; stack.push(mat(X + s * (10.2 + Math.floor(c / 4) * 1.15), -.9 + (c % 4 > 2 ? .82 : 0), 9.2 + (c % 4 % 3) * 1.2, 1.25, 1.25, 1.25, 0, rnd(i) * .3, 0)); }
    for (let i = 0; i < 9; i++) stack.push(mat(1 + i * 1.5 + rnd(i, 2) * .5, -.9, 16.5 + rnd(i, 3) * 2.5, 1.2, 1.2, 1.2, 0, rnd(i, 4) * 2, 0));
    put(crateGeo(th), vc(.5), stack);
    if (this.stageRect) this.layout(this.playRect, this.stageRect);
  }

  /* Kamera so stellen, dass das ganze Feld in den freien Bereich der Seite passt */
  layout(play, stage) {
    this.playRect = play; this.stageRect = stage; const c = this.cam, asp = stage.width / stage.height; if (!(asp > 0) || !play.width) return;
    c.fov = 28; c.aspect = asp; c.clearViewOffset(); const el = asp < 1 ? 1.08 : .99, tgt = V3.clone().set((W - 1) / 2, 0, (H - 1) / 2), dir = new T.Vector3(0, Math.sin(el), Math.cos(el)), v = new T.Vector3(); let lo = 8, hi = 120;
    const pts = [[-1.1, .3, -1.1], [W + .1, .3, -1.1], [-1.1, .1, H + .1], [W + .1, .1, H + .1], [0, 1.6, -.5], [W - 1, 1.6, -.5]];
    const fit = d => { let x = 0, a = 9, b = -9; c.position.copy(tgt).addScaledVector(dir, d); c.lookAt(tgt); c.updateProjectionMatrix(); c.updateMatrixWorld(); for (const p of pts) { v.set(...p).project(c); x = Math.max(x, Math.abs(v.x)); a = Math.min(a, v.y); b = Math.max(b, v.y); } return [x, a, b]; };
    for (let k = 0; k < 5; k++) { lo = 8; hi = 120; for (let i = 0; i < 18; i++) { const d = (lo + hi) / 2, [x, a, b] = fit(d); if (Math.max(x, (b - a) / 2) > .985) lo = d; else hi = d; } const [, a, b] = fit(hi); tgt.z -= (a + b) / 2 * hi * Math.tan(c.fov * PI / 360) / Math.sin(el); }
    fit(hi); if (this.sc.fog) { this.sc.fog.near = hi * 1.15; this.sc.fog.far = hi * 2.1; }
    c.far = hi * 4; c.setViewOffset(stage.width, stage.height, play.left - stage.left, play.top - stage.top, play.width, play.height);
    this.size(play.width, play.height);
  }
  size(w, h) { const d = Math.min(self.devicePixelRatio || 1, [2, 1.5, 1, .7][this.level]); this.r.setPixelRatio(d); this.r.setSize(w, h, false); }
  mount(el, before) { if (this.el.parentNode !== el) el.insertBefore(this.el, before || null); }
  /* Langsame Geräte: erst Auflösung, dann Schatten verringern, zuletzt auf die flache Ansicht wechseln */
  pace() {
    const now = performance.now(), r = Math.min(1, (now - (this.last || now)) / 1000); this.last = now;
    if (this.locked || document.hidden || now < this.grace || r > .9) return;
    this.slow = Math.max(0, this.slow + (r > 1 / 38 ? r : -r * .7)); if (this.slow < 1.6) return;
    this.slow = 0; this.grace = now + 700;
    if (this.level === 3) { if (r > 1 / 20 && this.onslow) this.onslow(); return; }
    this.level = r > .12 ? 3 : this.level + 1; if (this.level > 1) this.sun.castShadow = false;
    this.pw = 0; if (this.playRect) this.size(this.playRect.width, this.playRect.height);
  }
  screen(x, y, z) { V3.set(x, y, z).project(this.cam); return [(V3.x + 1) / 2 * this.playRect.width, (1 - V3.y) / 2 * this.playRect.height]; }

  spray(x, z, crate) {
    const th = A.THEMES[this.m]; this.burstLight.position.set(x, 1.4, z); this.flash = 1;
    for (let k = 0; k < (crate ? 11 : 3); k++) { if (this.bits.length > 210) return; const a = Math.random() * 6.3, v = 1 + Math.random() * 2.6; this.bits.push({ x, y: .35, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 2.5 + Math.random() * 3.5, r: Math.random() * 6, w: Math.random() * 14 - 7, t: 0, box: crate && k < 8, s: .06 + Math.random() * .09, c: crate ? [th.box, th.boxD, '#fff', '#ffe066', '#8ff0bd'][k % 5] : k % 2 ? '#fff' : '#ff9cc8' }); }
  }

  /* Ein Bild des laufenden Spiels */
  frame(s, view, t, dt, me, outT, calm) {
    this.arena(s.m); const M = MAPS[s.m], high = (x, z) => { const k = M.s[at(Math.round(x), Math.round(z))]; return k === '~' ? .07 : S.BELT[k] ? .1 : 0; };
    if (s.g !== this.gridSig) {
      this.gridSig = s.g; let n = 0; const seen = new Set();
      for (let i = 0; i < s.g.length; i++) {
        const x = i % W, z = Math.floor(i / W), k = s.g[i];
        if (k === 'c') this.crates.setMatrixAt(n++, mat(x, 0, z, 1, 1, 1, 0, (rnd(i, 5) - .5) * .09 + Math.floor(rnd(i, 6) * 4) * PI / 2, 0));
        else if (S.ITEMS.includes(k)) { let o = this.items.get(i); if (o && o.k !== k) { this.sc.remove(o); o = null; } if (!o) { o = token(k); o.k = k; o.born = t; o.position.set(x, 0, z); this.sc.add(o); this.items.set(i, o); } seen.add(i); }
      }
      this.crates.count = n; this.crates.instanceMatrix.needsUpdate = true;
      for (const [i, o] of this.items) if (!seen.has(i)) { this.sc.remove(o); this.items.delete(i); }
    }
    for (const [i, o] of this.items) { const q = calm ? 1 : Math.min(1, (t - o.born) * 4); o.scale.setScalar(Math.max(.01, q * (1 + .5 * Math.sin(q * PI)))); o.disc.position.y = .42 + high(i % W, Math.floor(i / W)) + (calm ? 0 : Math.sin(t * 3 + i) * .05); o.disc.rotation.set(.62, 0, calm ? 0 : Math.sin(t * 2 + i) * .28); }
    if (this.beltT && !calm) this.beltT.offset.x = -(t * 1.6 % 1);
    if (!calm) for (const o of this.hall.children) if (o.userData.spin) o.rotation.y = -t * 2.4;
    // Dosen
    const live = new Set();
    for (const c of view.c) {
      live.add(c); let o = this.cans.get(c); if (!o) { const q = s.s[c.o]; o = can(c.o < 0 || !q ? '#4a4458' : A.CHARS[q[2]].c, c.k); this.cans.set(c, o); this.sc.add(o.root); }
      o.root.position.set(c.x, high(c.x, c.y), c.y); o.pose(calm ? 0 : t, c.f / S.FUSE);
    }
    for (const [c, o] of this.cans) if (!live.has(c)) { this.sc.remove(o.root); o.glow.material.dispose(); this.cans.delete(c); }
    // Figuren
    s.p.forEach((p, i) => {
      const ch = s.s[i][2]; let h = this.heroes[i]; if (!h || h.ch !== ch) { if (h) this.sc.remove(h.root); h = this.heroes[i] = hero(ch); h.soap = mesh(this.soapG, this.soapM, 0, .5, 0, false); h.root.add(h.soap); this.sc.add(h.root); }
      const v = view.p[i], k = p[3] ? 0 : outT[i] ? (performance.now() - outT[i]) / 1700 : 2, win = s.ph >= S.PH.ROUND && s.w === i;
      h.root.visible = k < 1 && !(p[3] && p[7] > 0 && Math.floor(t * 12) % 2); h.soap.visible = !p[3];
      h.root.position.set(v.x + (k ? Math.sin(k * 9) * .15 : 0), high(v.x, v.y) + k * 3.2, v.y); h.root.scale.setScalar(k ? Math.min(1, (1 - k) * 5) : 1.12);
      const want = win || k ? 0 : [0, PI, 1.2, 0, -1.2][v.dir || 3]; let d = (want - h.yaw + PI * 3) % (PI * 2) - PI; h.yaw += d * (1 - Math.exp(-16 * dt)); h.turn.rotation.y = h.yaw;
      h.tilt.rotation.x = -.3 * Math.max(0, Math.cos(h.yaw)) - .04; h.pose(t + i, { mv: v.mv && !k, cheer: win, sad: !p[3], shield: p[5], slow: p[6] > 0, jump: win && !calm ? Math.abs(Math.sin(t * 6)) * .25 : 0 });
    });
    for (let i = s.p.length; i < this.heroes.length; i++) if (this.heroes[i]) this.heroes[i].root.visible = false;
    const my = me >= 0 && s.p[me] && s.p[me][3] && view.p[me]; this.arrow.visible = !!my && s.ph !== S.PH.MATCH; if (my) { this.arrow.position.set(my.x, 1.42 + (s.p[me][5] ? .5 : .12) + (calm ? 0 : Math.sin(t * 5) * .06), my.y - .1); this.arrow.rotation.y = calm ? 0 : t * 2.5; }
    this.suds(s.F, t); this.sticky(s.z, high);
    this.flash = Math.max(0, this.flash - dt * 3.5); this.burstLight.intensity = this.flash * 26;
    // Bruchstücke und Tropfen
    let nb = 0, nd = 0; this.bits = this.bits.filter(b => (b.t += dt) < 1.1);
    for (const b of this.bits) { b.vy -= 13 * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; if (b.y < .06) { b.y = .06; b.vy *= -.4; b.vx *= .7; b.vz *= .7; } b.r += b.w * dt; const q = b.s * Math.min(1, (1.1 - b.t) * 4), me2 = b.box ? this.bitM : this.drops, i = b.box ? nb++ : nd++; me2.setMatrixAt(i, mat(b.x, b.y, b.z, b.box ? q * 1.9 : q, b.box ? q * .7 : q, q, b.r, b.r * .7, 0)); me2.setColorAt(i, COL.set(b.c)); }
    for (const [q, n] of [[this.bitM, nb], [this.drops, nd]]) { q.count = n; if (n) { q.instanceMatrix.needsUpdate = true; q.instanceColor.needsUpdate = true; } }
    this.puffs.forEach((p, i) => { const v = this.vents[Math.floor(i / 3)]; p.visible = !!v && !calm; if (!p.visible) return; const k = (t * .35 + i % 3 / 3 + v[2]) % 1; p.position.set(v[0] + Math.sin(k * 5 + i) * .12, .95 + k * 1.2, v[1]); p.scale.setScalar(.25 + k * .75); p.material.opacity = (1 - k) * Math.min(1, k * 5) * .42; });
    this.r.render(this.sc, this.cam); this.pace();
  }
  suds(F, t) {
    let n = 0; const add = (x, y, z, r, k) => { O.position.set(x, y, z); O.rotation.set(0, 0, 0); O.scale.setScalar(r); O.updateMatrix(); this.foam.setMatrixAt(n, O.matrix); this.foam.setColorAt(n++, COL.set(k < .5 ? '#ffffff' : k < .8 ? '#ffe3f0' : '#ff9cc8')); };
    const wet = (x, y) => x < W && y < H && F[at(x, y)] > 0;
    for (let i = 0; i < F.length; i++) {
      if (!(F[i] > 0)) continue; const x = i % W, z = Math.floor(i / W), a = F[i] / S.SPRAY, w = Math.min(1, (1 - a) * 6 + .45) * Math.min(1, a * 2.2);
      add(x, .2 * w, z, .36 * w, 0);
      for (let k = 0; k < 6; k++) { const q = k * 1.05 + i, o = (.24 + rnd(i, k) * .12) * w; add(x + Math.cos(q) * o, (.14 + rnd(k, i) * .32) * w + Math.sin(t * 14 + k + i) * .02, z + Math.sin(q) * o, (.13 + rnd(i, k + 9) * .13) * w, rnd(i, k + 20)); }
      for (const [p, s] of [[1, 0], [0, 1]]) if (wet(x + p, z + s)) { add(x + p * .5, .17 * w, z + s * .5, .3 * w, 0); add(x + p * .5 + s * .2, .2 * w, z + s * .5 + p * .2, .15 * w, .9); }
    }
    this.foam.count = n; if (n) { this.foam.instanceMatrix.needsUpdate = true; this.foam.instanceColor.needsUpdate = true; }
  }
  sticky(z, high) {
    let n = 0; for (let i = 0; i < z.length; i++) if (+z[i]) { const x = i % W, y = Math.floor(i / W), w = z[i] === '1' ? .55 : 1, h = high(x, y) + .02; for (let k = 0; k < 5; k++) { const a = k * 1.257 + i * 1.7, o = k ? .24 * w : 0, r = (k ? .15 + rnd(i, k) * .08 : .3) * w; this.mud.setMatrixAt(n++, mat(x + Math.cos(a) * o, h, y + Math.sin(a) * o, r, .06, r)); } }
    this.mud.count = n; if (n) this.mud.instanceMatrix.needsUpdate = true;
  }

  /* Porträts einmal rendern und danach als Bild verwenden */
  portraits() {
    const s = new T.Scene(); this.light(s, 0, 0, 2, 512); const c = new T.PerspectiveCamera(19.5, 224 / 240, .1, 20); c.position.set(0, 1.25, 3.7); c.lookAt(0, .57, 0); this.r.setPixelRatio(1); this.r.setSize(224, 240, false); this.r.setClearColor(0, 0); this.shots = {};
    for (let ch = 0; ch < 4; ch++) { const h = hero(ch); s.add(h.root); for (const k of ['n', 'cheer', 'sad']) { h.pose(.2, { [k]: true }); this.r.render(s, c); const cv = document.createElement('canvas'); cv.width = 224; cv.height = 240; cv.getContext('2d').drawImage(this.el, 0, 0); this.shots[ch + k] = cv; } s.remove(h.root); }
  }
  portrait(cv, ch, o = {}) { const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'high'; g.drawImage(this.shots[ch + (o.sad ? 'sad' : o.cheer ? 'cheer' : 'n')], 0, 0, cv.width, cv.height); }

  /* Startbild */
  posterScene() {
    const s = this.ps = new T.Scene(); this.light(s, 0, 0, 5); this.pc = new T.PerspectiveCamera(30, 1, .5, 60);
    const g = mesh(cyl(4.6, 4.9, .5, 60), std('#12707c', .5), 0, -.25, 0); s.add(g, mesh(cyl(4.95, 4.95, .22, 60), std('#ffb52e', .25, .75), 0, -.45, 0));
    this.ph = [[-1.95, .75, 0, .5], [-.72, 1.35, 1, .12], [.72, 1.35, 2, -.12], [1.95, .75, 3, -.5]].map(([x, z, ch, ry]) => { const h = hero(ch); h.root.position.set(x, 0, z); h.root.rotation.y = ry; h.root.scale.setScalar(1.45); s.add(h.root); return h; });
    this.pcan = can('#ff3f5c', 0); this.pcan.root.scale.setScalar(2.5); this.pcan.root.position.set(0, .55, -.9); s.add(this.pcan.root);
    const f = this.pf = new T.InstancedMesh(ball(1, 18, 14), std('#ffffff', .3, 0, { emissive: '#ffc4de', emissiveIntensity: .3 }), 70); f.castShadow = f.receiveShadow = true; s.add(f);
    const cg = crateGeo(A.THEMES[0]), cg2 = crateGeo(A.THEMES[2]), m = vc(.48); for (const [x, y, z, r, q] of [[-3.1, 0, -.9, .2, 0], [-3.05, .8, -.95, -.1, 1], [3.1, 0, -.9, -.2, 1], [3.05, .8, -.95, .15, 0]]) { const c = mesh(q ? cg2 : cg, m, x, y, z); c.rotation.y = r; c.scale.setScalar(1.35); s.add(c); }
    const k = kettleGeo(A.THEMES[1]), km = vc(.24, .75); for (const x of [-1.75, 1.75]) { const q = mesh(k, km, x * 1.12, 0, -2.1); q.scale.setScalar(1.9); s.add(q); }
  }
  poster(t, w, h, calm) {
    if (!w || !h) return; const c = this.pc, asp = w / h; if (this.pw !== w || this.phh !== h) { this.pw = w; this.phh = h; this.size(w, h); c.aspect = asp; const d = Math.max(8.4, 10.5 / asp); c.position.set(0, 1.4 + d * .22, d); c.lookAt(0, 1.75, 0); c.updateProjectionMatrix(); }
    this.ph.forEach((q, i) => { const j = calm ? 0 : Math.max(0, Math.sin(t * 3.2 + i * 1.6)) * .2; q.pose(calm ? .2 : t + i, { cheer: i % 2 === 0, shield: i === 3, jump: j }); q.tilt.rotation.x = -.06; });
    this.pcan.pose(calm ? 0 : t * .6, .45); this.pcan.glow.visible = false;
    for (let i = 0; i < 70; i++) { let m; if (i < 34) { const a = i * 2.4, r = .75 + rnd(i) * .75; m = mat(Math.cos(a) * r * 1.25, .22 + rnd(i, 1) * .5, -.9 + Math.sin(a) * r * .8, .26 + rnd(i, 2) * .3 + (calm ? 0 : Math.sin(t * 3 + i) * .015)); } else { const k = calm ? rnd(i) : (t * (.35 + rnd(i, 3) * .3) + rnd(i)) % 1, a = i * 2.4; m = mat(Math.cos(a) * k * 2.4, 2.2 + Math.sin(k * PI) * (1.2 + rnd(i, 4) * 1.4) - k * 1.2, -.9 + Math.sin(a) * k * 1.3, (.07 + rnd(i, 5) * .13) * (1 - k * .7)); } this.pf.setMatrixAt(i, m); this.pf.setColorAt(i, COL.set(rnd(i, 6) < .6 ? '#ffffff' : rnd(i, 6) < .85 ? '#ffd9ea' : '#ff9cc8')); }
    this.pf.instanceMatrix.needsUpdate = true; this.pf.instanceColor.needsUpdate = true; this.r.render(this.ps, c); this.pace();
  }
}
self.View3D = View; dispatchEvent(new Event('view3d'));
