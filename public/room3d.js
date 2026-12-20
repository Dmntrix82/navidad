/* =====================================================
   SALA 100% HECHA CON CÓDIGO (Three.js)
   Todo se construye aquí: paredes, piso de madera, árbol, guirnaldas,
   pesebre, sofá, cortina de luces, alfombra y mascotas.
   Se renderiza en baja resolución y se muestra con efecto "dot-matrix".
   ===================================================== */
import * as THREE from './vendor/three.module.min.js';

const T = { nat: 0.3, garland: 1.0, curtain: 3.0, tree: 4.0, star: 7.3, flash: 8.0, done: 9.9 };
const ramp = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const lerp = (a, b, u) => a + (b - a) * u;
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = rng(2026);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- escena base ---------- */
let renderer, scene, camera, rt, postScene, postCam, postMat, cv;
let W = 0, H = 0, cell = 4, ready = false;
let mode = 'dark', frozenT = 0, t0 = 0, tNow = 0, flashed = false, finished = false, cb = {};
let px = 0, py = 0, tx = 0, ty = 0, lastNow = performance.now();
const clock = { time: 0 };
const timedLights = [];      // {light, base, a, b}
const timedGlow = [];        // {mat, base, a, b}
const animators = [];        // fn(time)
const pets = [];             // {update(t, dt)}
let bulbMat, ambient, fill, starPos = new THREE.Vector3(1.6, 2.5, 1.15);
const STAR_T = new THREE.Vector3();

const mats = new Map();
function mat(color, rough = 0.85, extra = {}) {
  const key = color + '|' + rough + '|' + JSON.stringify(extra);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra }));
  return mats.get(key);
}
function add(parent, mesh, x = 0, y = 0, z = 0) { mesh.position.set(x, y, z); parent.add(mesh); return mesh; }
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
const cyl = (rt_, rb, h, m, seg = 16) => new THREE.Mesh(new THREE.CylinderGeometry(rt_, rb, h, seg), m);
function ell(rx, ry, rz, color, rough = 1, extra) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), typeof color === 'string' || typeof color === 'number' ? mat(color, rough, extra) : color);
  m.scale.set(rx, ry, rz); return m;
}
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function glowMat(color, emissive, base, a, b, rough = 0.6) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, emissive, emissiveIntensity: 0 });
  timedGlow.push({ mat: m, base, a, b }); return m;
}
function tLight(color, intensity, dist, pos, a, b) {
  const l = new THREE.PointLight(color, 0, dist, 2); l.position.copy(pos); scene.add(l);
  timedLights.push({ light: l, base: intensity, a, b }); return l;
}

/* ---------- luces (puntos brillantes) ---------- */
const bulbs = { pos: [], col: [], tOn: [], size: [], ph: [] };
const BULB_COLORS = [[1, 0.82, 0.4], [1, 0.3, 0.25], [1, 0.62, 0.25], [1, 0.95, 0.8], [0.55, 0.85, 1], [0.5, 0.95, 0.55]];
function bulb(p, t, size = 0.075, ci) {
  const c = BULB_COLORS[ci ?? Math.floor(R() * BULB_COLORS.length)];
  bulbs.pos.push(p.x, p.y, p.z); bulbs.col.push(...c); bulbs.tOn.push(t); bulbs.size.push(size); bulbs.ph.push(R() * 6.28);
}
function buildBulbPoints() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(bulbs.pos, 3));
  g.setAttribute('col', new THREE.Float32BufferAttribute(bulbs.col, 3));
  g.setAttribute('tOn', new THREE.Float32BufferAttribute(bulbs.tOn, 1));
  g.setAttribute('size', new THREE.Float32BufferAttribute(bulbs.size, 1));
  g.setAttribute('ph', new THREE.Float32BufferAttribute(bulbs.ph, 1));
  bulbMat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, tNow: { value: 0 }, pxScale: { value: 100 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 col; attribute float tOn; attribute float size; attribute float ph;
      uniform float time, tNow, pxScale; varying vec3 vCol; varying float vA;
      void main(){ vCol=col; float on=smoothstep(tOn,tOn+.35,tNow); float tw=.62+.38*sin(time*(2.+mod(ph,1.7))+ph); vA=on*tw;
        vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*pxScale/(-mv.z)*(.6+on*.8); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 vCol; varying float vA;
      void main(){ float d=length(gl_PointCoord-.5); float a=pow(smoothstep(.5,0.,d),1.5); gl_FragColor=vec4(vCol*vA*2.4,a); }`,
  });
  scene.add(new THREE.Points(g, bulbMat));
}

/* ---------- curvas ---------- */
function festoon(a, b, sag, steps = 24) {
  const pts = [];
  for (let i = 0; i <= steps; i++) { const u = i / steps; const p = a.clone().lerp(b, u); p.y -= Math.sin(u * Math.PI) * sag; pts.push(p); }
  return new THREE.CatmullRomCurve3(pts);
}

/* =====================================================
   HABITACIÓN
   ===================================================== */
function buildRoom() {
  const room = new THREE.Group(); scene.add(room);
  const L = 7.5, Hh = 2.65;
  const floorTex = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#a9693a'; g.fillRect(0, 0, w, h);
    const n = 10, pw = w / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 4; j++) {
        const sh = 150 + R() * 50, y0 = (j + (i % 2) * 0.5) * (h / 4);
        g.fillStyle = `rgb(${sh},${sh * 0.58 | 0},${sh * 0.33 | 0})`; g.fillRect(i * pw + 1, y0 + 1, pw - 2, h / 4 - 2);
        g.strokeStyle = 'rgba(70,35,15,.25)'; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(i * pw + 4, y0 + R() * h / 4); g.lineTo((i + 1) * pw - 4, y0 + R() * h / 4); g.stroke(); }
      }
    }
  }, [2, 2]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(L, L), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.32, metalness: 0.05 }));
  floor.rotation.x = -Math.PI / 2; add(room, floor, L / 2, 0, L / 2);
  const wallL = new THREE.Mesh(new THREE.PlaneGeometry(L, Hh), mat('#f0cb9a', 0.95));    // pared beige (x=0)
  wallL.rotation.y = Math.PI / 2; add(room, wallL, 0, Hh / 2, L / 2);
  const wallB = new THREE.Mesh(new THREE.PlaneGeometry(L, Hh), mat('#74492f', 0.95));    // pared marrón (z=0)
  add(room, wallB, L / 2, Hh / 2, 0);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(L, L), mat('#dcb98a', 1)); ceil.rotation.x = Math.PI / 2; add(room, ceil, L / 2, Hh, L / 2);
  // zócalos
  add(room, box(0.05, 0.12, L, mat('#f2e6d0', 0.6)), 0.025, 0.06, L / 2);
  add(room, box(L, 0.12, 0.05, mat('#f2e6d0', 0.6)), L / 2, 0.06, 0.025);

  // ---- guirnaldas del techo (con luces) ----
  const garlandPath = [];
  const gm = mat('#1f5a32', 1), berry = mat('#c8323a', 0.5), cone = mat('#7a5230', 1);
  const segs = [];
  for (let z = 7.2; z > 0.2; z -= 1.25) segs.push([new THREE.Vector3(0.09, 2.5, z), new THREE.Vector3(0.09, 2.5, Math.max(0.12, z - 1.25))]);
  for (let x = 0.12; x < 7.0; x += 1.25) segs.push([new THREE.Vector3(x, 2.5, 0.09), new THREE.Vector3(Math.min(7.2, x + 1.25), 2.5, 0.09)]);
  const total = segs.length;
  segs.forEach(([a, b], si) => {
    const cu = festoon(a, b, 0.17);
    add(room, new THREE.Mesh(new THREE.TubeGeometry(cu, 24, 0.045, 6), gm));
    for (let i = 0; i < 16; i++) {                                   // follaje + bayas + piñas
      const p = cu.getPoint(i / 15), s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06 + R() * 0.03, 0), i % 5 === 0 ? berry : i % 7 === 3 ? cone : gm);
      s.position.copy(p).add(new THREE.Vector3((R() - .5) * .05, (R() - .5) * .06, (R() - .5) * .05)); room.add(s);
    }
    for (let i = 0; i < 12; i++) {                                   // bombillos
      const u = (i + 0.5) / 12, p = cu.getPoint(u); p.y -= 0.045;
      bulb(p, T.garland + 2.7 * ((si + u) / total));
    }
    if (si % 3 === 1) {                                              // luz que ilumina la pared
      const mid = cu.getPoint(0.5); mid.y -= 0.7; mid.x += a.x === 0.09 ? 0.45 : 0; mid.z += a.z === 0.09 ? 0.45 : 0;
      const ts = T.garland + 2.7 * ((si + 0.5) / total);
      tLight(0xffc88a, 1.0, 5.5, mid, ts - 0.2, ts + 0.8);
    }
  });
  // lazos rojos en las esquinas
  [[0.15, 2.45, 0.15], [0.12, 2.5, 3.8], [4.2, 2.5, 0.12]].forEach(([x, y, z]) => {
    const g = new THREE.Group(); const m = mat('#c1272d', 0.6);
    add(g, ell(0.12, 0.07, 0.04, m), -0.1, 0, 0); add(g, ell(0.12, 0.07, 0.04, m), 0.1, 0, 0); add(g, ell(0.04, 0.04, 0.04, mat('#8a1a20')), 0, 0, 0);
    g.position.set(x, y, z); room.add(g);
  });

  // ---- campana y calcetín ----
  const bell = new THREE.Group(); const gold = mat('#e0b040', 0.3, { metalness: 0.6 });
  add(bell, cyl(0.002, 0.002, 0.5, mat('#c1272d')), 0, 0.3, 0);
  const lathe = new THREE.Mesh(new THREE.LatheGeometry([[0.01, 0], [0.12, 0], [0.14, -0.02], [0.1, -0.12], [0.05, -0.2], [0.015, -0.22]].map(([r, y]) => new THREE.Vector2(r, y)), 20), gold);
  lathe.material = gold; add(bell, lathe, 0, 0.02, 0); add(bell, ell(0.03, 0.03, 0.03, gold), 0, -0.2, 0);
  add(bell, ell(0.11, 0.06, 0.03, mat('#c1272d', 0.6)), 0, 0.5, 0);
  bell.position.set(5.0, 1.75, 0.12); room.add(bell);
  animators.push((t) => { bell.rotation.z = Math.sin(t * 1.6) * 0.07; });
  const stock = new THREE.Group();
  add(stock, box(0.2, 0.36, 0.05, mat('#c1272d', 0.9)), 0, 0, 0); add(stock, box(0.3, 0.14, 0.06, mat('#c1272d', 0.9)), 0.07, -0.18, 0);
  add(stock, box(0.24, 0.09, 0.07, mat('#f5efe6', 1)), 0, 0.2, 0); add(stock, ell(0.035, 0.035, 0.02, mat('#f5efe6')), 0, 0.01, 0.04);
  stock.position.set(5.35, 1.45, 0.08); stock.rotation.z = 0.12; room.add(stock);
  // puerta (marco claro)
  add(room, box(0.14, 2.1, 0.08, mat('#e9d2a8', 0.7)), 6.45, 1.05, 0.05); add(room, box(1.2, 0.14, 0.08, mat('#e9d2a8', 0.7)), 7.0, 2.1, 0.05);
  add(room, box(1.1, 2.0, 0.02, mat('#3a2418', 0.9)), 7.0, 1.0, 0.02);

  // ---- ventana + cortina de luces ----
  const wx = 3.05;
  add(room, box(1.5, 1.85, 0.05, mat('#1c2b4d', 0.3)), wx, 1.4, 0.03);                              // vidrio nocturno
  add(room, box(0.05, 1.85, 0.08, mat('#e9d2a8', 0.6)), wx, 1.4, 0.06); add(room, box(1.5, 0.05, 0.08, mat('#e9d2a8', 0.6)), wx, 1.4, 0.06);
  add(room, box(1.6, 0.06, 0.1, mat('#e9d2a8', 0.6)), wx, 2.35, 0.06); add(room, box(1.6, 0.06, 0.1, mat('#e9d2a8', 0.6)), wx, 0.46, 0.08);
  const sheerM = glowMat('#fff1d6', '#ffc878', 0.2, T.curtain + 0.3, T.curtain + 2.5, 1);
  sheerM.transparent = true; sheerM.opacity = 0.72;
  add(room, new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.1), sheerM), wx, 1.35, 0.3);               // visillo
  for (let i = 0; i < 11; i++) for (let y = 0.4; y < 2.38; y += 0.1) {
    bulb(new THREE.Vector3(wx - 0.95 + i * 0.19, y + (i % 2) * 0.04, 0.34), T.curtain + i * 0.12 + ((2.4 - y) / 2) * 1.3, 0.06, i % 4 === 0 ? 3 : 0);
  }
  tLight(0xffd29a, 2.2, 6, new THREE.Vector3(wx, 1.4, 0.9), T.curtain, T.curtain + 1.8);
  const brocade = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#3d2518'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a07a45'; g.lineWidth = 2;
    for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.beginPath(); g.ellipse(x + 32, y + 32, 10, 24, 0, 0, 6.3); g.stroke(); g.beginPath(); g.ellipse(x + 32, y + 32, 24, 10, 0, 0, 6.3); g.stroke(); }
  }, [1, 3]);
  const curtainR = add(room, new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.35, 0.12), new THREE.MeshStandardMaterial({ map: brocade, roughness: 0.95 })), 4.35, 1.3, 0.3);
  add(room, box(0.6, 0.06, 0.14, mat('#e0b040', 0.4)), 4.35, 2.5, 0.3);
  add(room, ell(0.04, 0.09, 0.04, mat('#e0b040', 0.4)), 4.2, 0.95, 0.4);                              // borla
  void curtainR;

  // ---- ángel (en la pared beige) ----
  const angel = new THREE.Group(); const white = glowMat('#fbf1e2', '#ffe3b0', 0.35, T.garland + 1, T.garland + 2.2, 0.7);
  add(angel, new THREE.Mesh(new THREE.LatheGeometry([[0.01, 0], [0.22, 0.02], [0.3, 0.1], [0.28, 0.18], [0.2, 0.2]].map(([r, y]) => new THREE.Vector2(r, y)), 20), white), 0, -0.18, 0);
  add(angel, ell(0.11, 0.16, 0.1, white), 0.02, 0.0, 0.05); add(angel, ell(0.09, 0.09, 0.09, white), 0.03, 0.2, 0.06);
  add(angel, ell(0.02, 0.15, 0.1, white), -0.02, 0.1, -0.12).rotation.z = 0.6; add(angel, ell(0.02, 0.15, 0.1, white), 0.02, 0.1, 0.2).rotation.z = -0.6;
  angel.position.set(0.28, 2.0, 2.75); angel.rotation.y = Math.PI / 2; room.add(angel);

  buildTree(room); buildNativity(room); buildSofa(room); buildRugs(room);
  return room;
}

/* =====================================================
   ÁRBOL
   ===================================================== */
function buildTree(room) {
  const tree = new THREE.Group(); tree.position.set(1.65, 0, 1.2); room.add(tree);
  const green = new THREE.MeshStandardMaterial({ color: '#1f6a35', roughness: 1, flatShading: true });
  add(tree, cyl(0.07, 0.09, 0.4, mat('#4a2e18')), 0, 0.2, 0);
  const tiers = [[0.35, 0.95, 0.95], [0.9, 0.76, 0.85], [1.4, 0.58, 0.8], [1.85, 0.4, 0.7]];
  tiers.forEach(([y, r, h]) => {
    const g = new THREE.ConeGeometry(r, h, 22, 3);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getY(i) > -h / 2 + 0.01 && p.getY(i) < h / 2 - 0.01) { p.setX(i, p.getX(i) * (0.92 + R() * 0.16)); p.setZ(i, p.getZ(i) * (0.92 + R() * 0.16)); } }
    g.computeVertexNormals(); add(tree, new THREE.Mesh(g, green), 0, y + h / 2, 0);
  });
  const rad = (h) => Math.max(0.03, 0.92 * (1 - (h - 0.3) / 2.1));
  // falda de árbol
  const skirt = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#a3212a'; g.beginPath(); g.arc(128, 128, 126, 0, 6.3); g.fill(); g.strokeStyle = '#f0cc7a'; g.lineWidth = 4; g.beginPath(); g.arc(128, 128, 112, 0, 6.3); g.stroke();
    g.lineWidth = 3; for (let k = 0; k < 6; k++) { g.save(); g.translate(128, 128); g.rotate(k * Math.PI / 3 + 0.3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -90); for (const d of [30, 55, 78]) { g.moveTo(0, -d); g.lineTo(14, -d - 12); g.moveTo(0, -d); g.lineTo(-14, -d - 12); } g.stroke(); g.restore(); }
  });
  const sk = new THREE.Mesh(new THREE.CircleGeometry(1.0, 40), new THREE.MeshStandardMaterial({ map: skirt, roughness: 1 })); sk.rotation.x = -Math.PI / 2; add(tree, sk, 0, 0.012, 0.1);
  // cintas doradas en espiral
  const ribbon = glowMat('#e8c46a', '#ffcf6a', 0.9, T.tree, T.tree + 3.4, 0.4);
  const rp = []; for (let i = 0; i <= 90; i++) { const u = i / 90, h = 0.42 + u * 1.75, a = u * Math.PI * 2 * 3.1; rp.push(new THREE.Vector3(Math.cos(a) * (rad(h) + 0.06), h, Math.sin(a) * (rad(h) + 0.06))); }
  add(tree, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp), 140, 0.028, 6), ribbon));
  // adornos
  const orn = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 12, 10), new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.5 }), 34);
  const col = new THREE.Color(); const dm = new THREE.Object3D();
  for (let i = 0; i < 34; i++) {
    const h = 0.5 + R() * 1.6, a = R() * 6.28, r = rad(h) + 0.05; dm.position.set(Math.cos(a) * r, h, Math.sin(a) * r); dm.updateMatrix(); orn.setMatrixAt(i, dm.matrix);
    orn.setColorAt(i, col.set(['#c1272d', '#e8b84a', '#c1272d', '#d97a2a'][i % 4]));
  }
  tree.add(orn);
  // lazos rojos
  const red = mat('#c1272d', 0.6);
  [[0.7, 0.9, 0.3], [1.15, 0.7, 2.1], [1.55, 0.55, 3.9], [0.55, 0.85, 5.0]].forEach(([h, s, a]) => {
    const b = new THREE.Group(); add(b, ell(0.1 * s, 0.06 * s, 0.03, red), -0.1 * s, 0, 0); add(b, ell(0.1 * s, 0.06 * s, 0.03, red), 0.1 * s, 0, 0); add(b, ell(0.035, 0.035, 0.03, mat('#8a1a20')), 0, 0, 0);
    const r = rad(h) + 0.09; b.position.set(Math.cos(a) * r, h, Math.sin(a) * r); b.lookAt(b.position.x * 3, h, b.position.z * 3); tree.add(b);
  });
  // gran lazo + estrella
  const big = new THREE.Group(); add(big, ell(0.3, 0.16, 0.05, red), -0.28, 0, 0).rotation.z = 0.35; add(big, ell(0.3, 0.16, 0.05, red), 0.28, 0, 0).rotation.z = -0.35; add(big, ell(0.07, 0.07, 0.05, mat('#8a1a20')), 0, 0, 0);
  add(big, ell(0.07, 0.3, 0.03, red), -0.18, -0.3, 0).rotation.z = 0.35; add(big, ell(0.07, 0.3, 0.03, red), 0.18, -0.3, 0).rotation.z = -0.35;
  big.position.set(0, 2.05, 0.26); tree.add(big);
  const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.07 : 0.17, a = (i / 10) * Math.PI * 2 + Math.PI / 2; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const starM = glowMat('#f4c430', '#ffd860', 2.2, T.star, T.star + 0.8, 0.3);
  const star = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }), starM); star.position.set(0, 2.45, -0.02); tree.add(star);
  animators.push((t) => { star.rotation.y = Math.sin(t * 0.9) * 0.4; });
  starPos.set(1.65, 2.5, 1.2);
  // luces del árbol (suben en espiral)
  for (let i = 0; i < 200; i++) {
    const u = i / 199, h = 0.4 + u * 1.85, a = u * Math.PI * 2 * 7.3, r = rad(h) + 0.035;
    bulb(new THREE.Vector3(1.65 + Math.cos(a) * r, h, 1.2 + Math.sin(a) * r), T.tree + 3.2 * u, 0.072);
  }
  bulb(new THREE.Vector3(1.65, 2.5, 1.2), T.star, 0.5, 0);
  [[0.9, 0], [1.5, 0.3], [2.0, 0.7]].forEach(([h, d]) => tLight(0xffc27a, 1.8, 4.6, new THREE.Vector3(1.65, h, 1.2 + 0.55), T.tree + d * 4, T.tree + d * 4 + 1.5));
  tLight(0xffe6b0, 2.2, 7, new THREE.Vector3(1.65, 2.3, 1.6), T.star, T.star + 0.8);
  // regalitos
  [[2.15, 1.55, '#2f6fb0'], [2.35, 1.35, '#c1272d'], [1.1, 1.75, '#2f8a4a']].forEach(([x, z, c], i) => {
    const g = new THREE.Group(); add(g, box(0.26 - i * 0.02, 0.2, 0.26 - i * 0.02, mat(c, 0.6))); add(g, box(0.05, 0.205, 0.27, mat('#f0cc7a', 0.4))); g.position.set(x, 0.1, z); g.rotation.y = i; room.add(g);
  });
}

/* =====================================================
   PESEBRE
   ===================================================== */
function buildNativity(room) {
  const cab = new THREE.Group(); cab.position.set(0.32, 0, 1.55); room.add(cab);
  const wood = mat('#9a6a3a', 0.7);
  add(cab, box(0.6, 0.72, 1.35, wood), 0, 0.36, 0); add(cab, box(0.62, 0.04, 1.37, mat('#b8844a', 0.6)), 0, 0.74, 0);
  const st = new THREE.Group(); st.position.set(0, 0.76, 0.12); cab.add(st);
  const glowWood = glowMat('#8a5a2b', '#ffb458', 0.35, T.nat, T.nat + 1.2, 0.8);
  add(st, box(0.32, 0.5, 0.9, glowWood), -0.08, 0.25, 0);
  const roofM = glowMat('#7a4a22', '#ff9c3a', 0.3, T.nat, T.nat + 1.2, 0.8);
  [-1, 1].forEach((s) => { const r = box(0.5, 0.04, 0.78, roofM); r.position.set(0.0, 0.58, s * 0.33); r.rotation.x = s * 0.55; st.add(r); });
  // personajes
  const mary = new THREE.Group(); add(mary, cyl(0.02, 0.085, 0.24, mat('#3b6fb6')), 0, 0.12, 0); add(mary, ell(0.045, 0.05, 0.045, mat('#f0c8a0')), 0, 0.28, 0); add(mary, ell(0.055, 0.06, 0.05, mat('#dfe9f7')), 0, 0.29, -0.01);
  mary.position.set(0.17, 0.0, -0.22); st.add(mary);
  const jose = new THREE.Group(); add(jose, cyl(0.02, 0.085, 0.27, mat('#a46a3a')), 0, 0.135, 0); add(jose, ell(0.045, 0.05, 0.045, mat('#f0c8a0')), 0, 0.31, 0); add(jose, ell(0.05, 0.035, 0.05, mat('#3a2418')), 0, 0.33, -0.01);
  jose.position.set(0.17, 0.0, 0.26); st.add(jose);
  add(st, box(0.12, 0.05, 0.2, mat('#8a5a2b')), 0.17, 0.03, 0.02); add(st, ell(0.045, 0.028, 0.08, mat('#f6efe0')), 0.17, 0.075, 0.02); add(st, ell(0.034, 0.034, 0.034, mat('#f0c8a0')), 0.17, 0.11, -0.04);
  const lamb = new THREE.Group(); add(lamb, ell(0.07, 0.05, 0.045, mat('#fffaf0'))); add(lamb, ell(0.035, 0.035, 0.035, mat('#fffaf0')), 0.075, 0.03, 0); lamb.position.set(0.3, 0.06, 0.02); lamb.rotation.y = 1.5; st.add(lamb);
  // estrella del techo + luces
  const nstar = glowMat('#ffe9a8', '#fff0b0', 2.4, T.nat + 0.8, T.nat + 1.6, 0.3); add(st, ell(0.06, 0.06, 0.03, nstar), 0.18, 0.78, 0);
  for (let i = 0; i < 16; i++) { const s = i < 8 ? -1 : 1, u = (i % 8) / 7; bulb(V(0.5, 1.33 - u * 0.24, 1.67 + s * (0.04 + u * 0.5)), T.nat + (1 - u) * 0.9, 0.06); }
  // farol
  const lan = new THREE.Group(); add(lan, box(0.16, 0.26, 0.16, mat('#1d1510', 0.5))); const fl = glowMat('#ffd36b', '#ffd36b', 3, T.nat + 1, T.nat + 1.8, 0.4); add(lan, ell(0.04, 0.07, 0.04, fl), 0, 0, 0);
  lan.position.set(0.32, 0.89, 1.05); room.add(lan);
  tLight(0xffa640, 2.2, 4.2, new THREE.Vector3(0.8, 0.5, 1.2), T.nat + 1, T.nat + 2); tLight(0xffc880, 3.2, 5, new THREE.Vector3(0.9, 1.4, 1.55), T.nat, T.nat + 1.3);
  animators.push((t) => { fl.emissiveIntensity *= 0.9 + 0.1 * Math.sin(t * 20); });
}

/* =====================================================
   SOFÁ, COJINES, GATO
   ===================================================== */
function buildSofa(room) {
  const sofa = new THREE.Group(); sofa.position.set(0.55, 0, 4.0); room.add(sofa);
  const fab = mat('#b07c4c', 1), fab2 = mat('#c08a58', 1);
  add(sofa, box(0.95, 0.4, 2.5, fab), 0.15, 0.2, 0);                                          // base
  add(sofa, box(0.3, 0.95, 2.5, fab), -0.2, 0.48, 0);                                          // respaldo
  [-1, 1].forEach((s) => add(sofa, box(0.95, 0.62, 0.3, fab), 0.15, 0.31, s * 1.2));            // brazos
  add(sofa, box(0.62, 0.14, 1.0, fab2), 0.28, 0.47, -0.5); add(sofa, box(0.62, 0.14, 1.0, fab2), 0.28, 0.47, 0.5);
  add(sofa, box(0.3, 0.55, 1.0, fab2), -0.02, 0.77, -0.5); add(sofa, box(0.3, 0.55, 1.0, fab2), -0.02, 0.77, 0.5);
  // cojines
  const rein = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f2e5cc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a3212a'; g.fillStyle = '#a3212a'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.ellipse(120, 140, 42, 26, 0, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(168, 105, 16, 14, 0, 0, 6.3); g.fill();
    [[85, 160, 80, 210], [105, 165, 102, 215], [140, 162, 145, 212], [155, 155, 168, 205], [168, 95, 150, 55], [150, 55, 130, 40], [150, 55, 160, 30], [175, 92, 195, 60], [195, 60, 215, 50]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); });
    g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(30 + R() * 190, 30 + R() * 190, 6, 0, 6.3); g.stroke(); }
  });
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.55), [mat('#f2e5cc'), mat('#f2e5cc'), mat('#f2e5cc'), mat('#f2e5cc'), new THREE.MeshStandardMaterial({ map: rein, roughness: 1 }), mat('#f2e5cc')]);
  p1.position.set(0.12, 0.85, -0.82); p1.rotation.set(0.2, -0.4, 0.15); p1.material[0] = new THREE.MeshStandardMaterial({ map: rein, roughness: 1 }); p1.material[1] = mat('#f2e5cc'); sofa.add(p1);
  const p2 = box(0.14, 0.5, 0.5, mat('#8a1a22', 1)); p2.position.set(0.05, 0.85, -0.3); p2.rotation.set(0, 0.2, -0.1); sofa.add(p2);
  const blanket = mat('#b0242c', 1); add(sofa, box(0.75, 0.1, 0.7, blanket), 0.18, 0.66, -1.2); add(sofa, box(0.1, 0.8, 0.7, blanket), 0.6, 0.35, -1.2);
  const mia = makeCat(3.2, 4.8); mia.root.scale.setScalar(1.15); room.add(mia.root); tLight(0xffd29a, 2.4, 5, new THREE.Vector3(1.6, 1.5, 4.0), T.garland + 1.5, T.garland + 3.5); pets.push(mia);
}

/* =====================================================
   ALFOMBRA + PERROS
   ===================================================== */
/* =====================================================
   MASCOTAS: shih tzus y gato, cada uno con su rutina
   ===================================================== */
const lerpAngle = (a, b, k) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * Math.min(1, k); };
const rr = (a, b) => a + R() * (b - a);
const POSE = {            // sit, lie, walk, scratch, spin
  stand:   [0, 0, 0, 0, 0], sit: [1, 0, 0, 0, 0], lie: [0, 1, 0, 0, 0],
  walk:    [0, 0, 1, 0, 0], scratch: [1, 0, 0, 1, 0], spin: [0, 0, 0.3, 0, 1],
};
const POSE_KEYS = ['sit', 'lie', 'walk', 'scratch', 'spin'];

const dogList = [];
const roamPoint = () => V(rr(1.55, 4.6), 0, rr(2.7, 4.85));
function makeDog(o) {
  const root = new THREE.Group();
  const fur = mat(o.fur, 1), light = mat(o.light, 1), face = mat(o.face || o.light, 1), earM = mat(o.ear, 1), sn = mat(o.snout, 1), beardM = mat(o.beard || o.light, 1);
  const black = mat('#120c0a', 0.4), red = mat('#c1272d', 0.5);

  // cuerpo alargado (como en la foto), pelaje largo sin tapar las patas
  const rear = add(root, ell(0.075, 0.08, 0.1, fur), 0, 0.15, -0.09);
  const front = new THREE.Group(); front.position.set(0, 0.15, -0.04); root.add(front);       // pivote del tren delantero
  add(front, ell(0.075, 0.08, 0.13, fur), 0, 0, 0.08);
  add(front, ell(0.05, 0.05, 0.04, light), 0, -0.015, 0.17);                                     // pecho claro
  const skirt = { position: { y: 0 }, scale: { y: 0 } };

  // patas normales con patitas
  const legs = [];
  [[-1, 1, 0], [1, 1, Math.PI], [-1, -1, Math.PI], [1, -1, 0]].forEach(([sx, sz, ph]) => {
    const g = new THREE.Group(); g.position.set(sx * 0.045, 0.11, sz * 0.11 - (sz < 0 ? 0.02 : -0.04)); root.add(g);
    add(g, cyl(0.02, 0.018, 0.09, fur, 8), 0, -0.045, 0);
    add(g, ell(0.024, 0.015, 0.032, light), 0, -0.098, 0.01);
    g.userData = { ph, sz }; legs.push(g);
  });
  const sLeg = new THREE.Group(); sLeg.position.set(0.055, 0.12, -0.1); root.add(sLeg);          // pata trasera para rascarse
  add(sLeg, cyl(0.02, 0.018, 0.09, fur, 8), 0, -0.045, 0); add(sLeg, ell(0.024, 0.015, 0.032, light), 0, -0.098, 0.01);

  // cabeza pequeña: cara chata, nariz chiquita, orejas largas colgando
  const head = new THREE.Group(); head.position.set(0, 0.255, 0.2); front.add(head); head.position.set(0, 0.07, 0.17);
  add(front, ell(0.07, 0.075, 0.06, light), 0, 0.06, 0.12);                                      // cuello/pecho esponjoso
  add(head, ell(0.062, 0.058, 0.06, face));                                                      // cráneo
  add(head, ell(0.036, 0.027, 0.03, sn), 0, -0.02, 0.05);                                        // hocico corto
  add(head, ell(0.042, 0.026, 0.026, beardM), 0, -0.044, 0.04);                                  // barbita
  add(head, ell(0.012, 0.009, 0.008, black), 0, -0.004, 0.078);                                  // nariz pequeña
  const eyes = new THREE.Group(); head.add(eyes);
  [-1, 1].forEach((s) => { add(eyes, ell(0.0115, 0.0135, 0.007, black), s * 0.027, 0.014, 0.054); add(eyes, ell(0.0035, 0.0035, 0.003, mat('#fff', 0.2)), s * 0.0295, 0.019, 0.06); });
  const ears = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(s * 0.056, 0.03, -0.004); head.add(g);
    add(g, ell(0.018, 0.07, 0.04, earM), s * 0.008, -0.06, 0); add(g, ell(0.016, 0.03, 0.03, earM), s * 0.01, -0.12, 0);
    g.rotation.z = s * 0.08; return g;
  });
  const tongue = add(head, ell(0.011, 0.003, 0.02, mat('#f08aa0', 0.5)), 0, -0.047, 0.058); const tY = tongue.scale.y;
  add(head, ell(0.026, 0.028, 0.024, fur), 0, 0.058, 0.012);                                     // copete
  if (o.bow !== false) { add(head, ell(0.02, 0.012, 0.007, red), -0.02, 0.087, 0.02); add(head, ell(0.02, 0.012, 0.007, red), 0.02, 0.087, 0.02); add(head, ell(0.007, 0.007, 0.007, mat('#8a1a20')), 0, 0.087, 0.02); }
  const collar = add(front, new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.009, 8, 18), red), 0, 0.075, 0.15); collar.rotation.x = Math.PI / 2 - 0.55;
  add(front, ell(0.012, 0.012, 0.012, mat('#f5c542', 0.3, { metalness: 0.6 })), 0, 0.03, 0.2);

  // cola en penacho curvada sobre el lomo
  const tail = new THREE.Group(); tail.position.set(0, 0.19, -0.17); root.add(tail);
  add(tail, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, 0.04, -0.035), V(0, 0.1, -0.03), V(0, 0.14, 0.02), V(0, 0.13, 0.08)]), 12, 0.017, 6), fur));
  add(tail, ell(0.03, 0.03, 0.05, light), 0, 0.125, 0.085);

  // ---- rutina ----
  const S = { sit: 0, lie: 0, walk: 0, scratch: 0, spin: 0 };
  const home = o.home.clone(); root.position.copy(home);
  let idx = Math.floor(R() * o.script.length), cur = 'sit', timer = 0, face_ = Math.PI / 4, target = home.clone(), phase = R() * 6;
  const next = () => {
    const [st, a, b] = o.script[idx++ % o.script.length]; cur = st; timer = rr(a, b);
    if (st === 'walk') {
      // a veces va a olfatear a otro perro, a veces recorre la sala
      const others = dogList.filter((d) => d.root !== root);
      if (others.length && R() < 0.4) { const f = others[Math.floor(R() * others.length)].root.position; target = V(f.x + rr(-0.25, 0.25), 0, f.z + rr(-0.25, 0.25)); }
      else target = roamPoint();
      target.x = Math.min(4.7, Math.max(1.5, target.x)); target.z = Math.min(4.9, Math.max(2.6, target.z));
      timer = 14;
    } else face_ = root.rotation.y + rr(-0.8, 0.8);
  };
  next();
  let barkT = 0;
  const self = {
    root,
    alert(x, z) { cur = 'stand'; timer = 2.4; barkT = 2.2; face_ = Math.atan2(x - root.position.x, z - root.position.z); },
    update(t, dt) {
      timer -= dt; if (timer <= 0) next(); barkT = Math.max(0, barkT - dt);
      const tg = POSE[cur] || POSE.stand, k = Math.min(1, dt * 5);
      POSE_KEYS.forEach((key, i) => { S[key] += (tg[i] - S[key]) * k; });
      if (cur === 'walk') {
        const dx = target.x - root.position.x, dz = target.z - root.position.z, d = Math.hypot(dx, dz);
        if (d < 0.05) timer = 0; else { root.rotation.y = lerpAngle(root.rotation.y, Math.atan2(dx, dz), dt * 6); const sp = Math.min(d, 0.4 * dt); root.position.x += (dx / d) * sp; root.position.z += (dz / d) * sp; }
      } else if (cur === 'spin') { root.rotation.y += dt * 4.2; }
      else root.rotation.y = lerpAngle(root.rotation.y, face_, dt * 3);
      dogList.forEach((o2) => { if (o2.root === root) return; const ax = root.position.x - o2.root.position.x, az = root.position.z - o2.root.position.z, dd = Math.hypot(ax, az); if (dd < 0.3 && dd > 1e-4) { root.position.x += (ax / dd) * (0.3 - dd) * dt * 3; root.position.z += (az / dd) * (0.3 - dd) * dt * 3; } });
      const w = S.walk;
      root.position.y = (cur === 'spin' ? Math.abs(Math.sin(t * 7)) * 0.02 : 0) + Math.abs(Math.sin(t * 9 + phase)) * 0.008 * w;
      rear.position.y = 0.15 - 0.06 * S.sit - 0.075 * S.lie; rear.scale.y = 0.08 * (1 - 0.1 * S.lie);
      front.position.y = 0.15 - 0.025 * S.sit - 0.075 * S.lie; front.rotation.x = -0.35 * S.sit + 0.025 * Math.sin(t * 2 + phase);
      legs.forEach((g) => {
        const hind = g.userData.sz < 0;
        g.rotation.x = Math.sin(t * 10 + g.userData.ph) * 0.75 * w + (hind ? -0.9 * S.sit : 0);
        g.scale.y = 1 - 0.85 * S.lie - (hind ? 0.35 * S.sit : 0); g.position.y = 0.11 - (hind ? 0.055 * S.sit : 0) - 0.04 * S.lie;
      });
      sLeg.scale.setScalar(Math.max(0.001, S.scratch)); sLeg.rotation.x = -2.1 * S.scratch + Math.sin(t * 17) * 0.28 * S.scratch; sLeg.rotation.z = -0.45 * S.scratch;
      head.rotation.z = 0.28 * S.scratch + Math.sin(t * 17) * 0.05 * S.scratch + Math.sin(t * 0.9 + phase) * 0.05;
      head.rotation.x = Math.sin(t * 1.3 + phase) * 0.04 - 0.12 * S.lie - 0.1 * S.sit - (barkT > 0 ? Math.max(0, Math.sin(t * 22)) * 0.16 : 0);
      ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (0.08 + 0.2 * Math.abs(Math.sin(t * 9)) * w + (cur === 'spin' ? 0.3 : 0)); });
      tail.rotation.z = Math.sin(t * (cur === 'lie' ? 4 : 11) + phase) * 0.4;
      tongue.scale.y = tY * (1 + 0.5 * Math.sin(t * 8 + phase));
      eyes.scale.y = Math.sin(t * 0.8 + phase * 3) > 0.985 ? 0.1 : 1;
    },
  };
  dogList.push(self);
  return self;
}

const catRef = { cat: null, emit: null };
function makeCat(zMin, zMax) {
  const root = new THREE.Group(); root.position.set(0.95, 0.55, (zMin + zMax) / 2); root.rotation.order = 'YXZ';
  const white = mat('#fdfdfb', 1), tab = mat('#b88b5c', 1), dark = mat('#4a3320', 1), black = mat('#222226', 1);
  const body = add(root, ell(0.085, 0.085, 0.2, white), 0, 0.15, 0);
  add(body, ell(0.9, 0.9, 0.5, white), 0, 0, 0.25);
  const legs = [[-1, 1, 0], [1, 1, Math.PI], [-1, -1, Math.PI], [1, -1, 0]].map(([sx, sz, ph]) => {
    const g = new THREE.Group(); g.position.set(sx * 0.05, 0.12, sz * 0.13); root.add(g);
    add(g, cyl(0.02, 0.022, 0.11, white, 8), 0, -0.055, 0); add(g, ell(0.026, 0.018, 0.034, white), 0, -0.115, 0.01); g.userData = { ph, sz }; return g;
  });
  const head = new THREE.Group(); head.position.set(0, 0.22, 0.2); root.add(head);
  add(head, ell(0.07, 0.065, 0.065, tab)); add(head, ell(0.04, 0.03, 0.03, white), 0, -0.025, 0.05); add(head, ell(0.014, 0.05, 0.02, white), 0, 0.02, 0.055);
  [-1, 1].forEach((s) => {
    const e = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.065, 4), tab); e.position.set(s * 0.042, 0.075, 0); e.rotation.z = -s * 0.2; head.add(e);
    add(head, ell(0.013, 0.02, 0.01, mat('#8fd16a', 0.3)), s * 0.03, 0.012, 0.058); add(head, ell(0.004, 0.015, 0.004, black), s * 0.03, 0.012, 0.067);
    [0.02, 0.045].forEach((x) => add(head, box(0.003, 0.03, 0.006, dark), s * x, 0.055, 0.045));
  });
  add(head, ell(0.01, 0.007, 0.006, mat('#f08aa0', 0.5)), 0, -0.008, 0.066);
  const tail = new THREE.Group(); tail.position.set(0, 0.17, -0.19); root.add(tail);
  add(tail, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, 0.05, -0.07), V(0, 0.15, -0.1), V(0, 0.23, -0.06)]), 12, 0.02, 6), black));
  const S = { sit: 0, lie: 0, walk: 0 }; let cur = 'walk', timer = 3, dir = 1, wait = 0;
  const script = [['walk', 6, 9], ['sit', 3, 5], ['walk', 5, 8], ['lie', 4, 7]]; let idx = 0;
  root.rotation.y = 0;
  // aventura: baja del sillón → va al árbol → intenta trepar → regaño → susto → vuelve
  let adv = null, clock = 0, nextAdv = 4, puff = 0;
  const bs = body.scale.clone();
  const FLOOR_X = 1.75;
  const startAdv = () => { adv = { ph: 'turn', t: 0, from: root.position.clone() }; };
  const goPh = (ph) => { adv.ph = ph; adv.t = 0; adv.from = root.position.clone(); };
  const stepAdv = (dt) => {
    adv.t += dt; const a = adv, p = root.position;
    const walkTo = (tx, tz, sp) => { const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (d < 0.04) return true; root.rotation.y = lerpAngle(root.rotation.y, Math.atan2(dx, dz), dt * 8); const s = Math.min(d, sp * dt); p.x += dx / d * s; p.z += dz / d * s; return false; };
    S.walk += (1 - S.walk) * Math.min(1, dt * 6); S.sit *= 0.8; S.lie *= 0.8; gait = 8;
    if (a.ph === 'turn') { root.rotation.y = lerpAngle(root.rotation.y, Math.PI / 2, dt * 8); if (a.t > 0.5) { a.jz = p.z; goPh('down'); } }
    else if (a.ph === 'down') { const s = Math.min(1, a.t / 0.55); p.x = a.from.x + (FLOOR_X - a.from.x) * s; p.y = 0.55 * (1 - s) + Math.sin(s * Math.PI) * 0.2; if (s >= 1) { p.y = 0; a.roam = 1 + Math.floor(R() * 2); goPh('roam'); } }
    else if (a.ph === 'roam') { gait = 9; if (!a.pt) a.pt = V(rr(2.0, 4.0), 0, rr(2.9, 4.6)); if (walkTo(a.pt.x, a.pt.z, 0.45)) { a.pt = null; if (--a.roam <= 0) goPh('toTree'); } }
    else if (a.ph === 'toTree') { gait = 9; if (walkTo(1.7, 2.62, 0.4)) goPh('climb'); }
    else if (a.ph === 'climb') { gait = 12; root.rotation.y = lerpAngle(root.rotation.y, Math.PI, dt * 8); const s = Math.min(1, a.t / 2.4); root.rotation.x = -1.15 * Math.min(1, a.t / 0.4); p.y = 0.78 * s; p.z = 2.62 - 0.55 * s; if (s >= 1) { goPh('hang'); } }
    else if (a.ph === 'hang') { gait = 3; if (a.t > 0.55 && !a.said) { a.said = true; catRef.emit && catRef.emit('scold', p.x, p.z); } if (a.t > 1.25) goPh('scare'); }
    else if (a.ph === 'scare') { const s = Math.min(1, a.t / 0.7); root.rotation.x = -1.15 * (1 - s); p.y = Math.max(0, a.from.y * (1 - s) + Math.sin(s * Math.PI) * 0.35); p.z = a.from.z + 0.9 * s; puff = 1; if (s >= 1) { p.y = 0; goPh('run'); } }
    else if (a.ph === 'run') { gait = 18; puff = Math.max(0, puff - dt * 0.5); if (walkTo(FLOOR_X, a.jz || 4, 1.25)) goPh('turnUp'); }
    else if (a.ph === 'turnUp') { root.rotation.y = lerpAngle(root.rotation.y, -Math.PI / 2, dt * 10); if (a.t > 0.3) goPh('up'); }
    else if (a.ph === 'up') { const s = Math.min(1, a.t / 0.6); p.x = FLOOR_X + (0.95 - FLOOR_X) * s; p.y = 0.55 * s + Math.sin(s * Math.PI) * 0.22; if (s >= 1) { p.y = 0.55; p.x = 0.95; root.rotation.y = Math.PI; dir = -1; adv = null; nextAdv = clock + rr(5, 9); cur = 'sit'; timer = 3; puff = 0; } }
  };
  let gait = 8;
  const api = {
    root, startAdv,
    update(t, dt) {
      clock += dt; gait = 8;
      if (!adv && clock > nextAdv && mode === 'idle') startAdv();
      if (adv) { stepAdv(dt); } else timer -= dt;
      if (adv) { body.scale.copy(bs).multiplyScalar(1 + puff * 0.18); head.position.y = 0.22; head.rotation.x = 0; tail.rotation.z = Math.sin(t * 12) * 0.5; tail.scale.set(1 + puff * 0.6, 1, 1 + puff * 0.6); legs.forEach((g) => { g.rotation.x = Math.sin(t * gait + g.userData.ph) * 0.7; g.scale.y = 1; }); body.position.y = 0.15; body.rotation.x = 0; return; }
      body.scale.copy(bs); tail.scale.set(1, 1, 1);
 if (timer <= 0) { const [s, a, b] = script[idx++ % script.length]; cur = s; timer = rr(a, b); }
      const tg = { sit: cur === 'sit' ? 1 : 0, lie: cur === 'lie' ? 1 : 0, walk: cur === 'walk' ? 1 : 0 }, k = Math.min(1, dt * 5);
      for (const key in S) S[key] += (tg[key] - S[key]) * k;
      if (cur === 'walk') {
        const nz = root.position.z + dir * 0.17 * dt;
        if (nz > zMax) dir = -1; else if (nz < zMin) dir = 1; else root.position.z = nz;
        root.rotation.y = lerpAngle(root.rotation.y, dir > 0 ? 0 : Math.PI, dt * 5);
      }
      body.position.y = 0.15 - 0.06 * S.lie - 0.02 * S.sit + Math.abs(Math.sin(t * 8)) * 0.006 * S.walk;
      body.rotation.x = -0.35 * S.sit;
      legs.forEach((g) => { g.rotation.x = Math.sin(t * 8 + g.userData.ph) * 0.6 * S.walk; g.scale.y = 1 - 0.9 * S.lie; });
      head.position.y = 0.22 + 0.03 * S.sit - 0.07 * S.lie; head.rotation.x = Math.sin(t * 1.2) * 0.05 + 0.1 * S.lie;
      tail.rotation.z = Math.sin(t * 2.2) * 0.35; tail.rotation.x = -0.2 * S.lie;
    },
  };
  catRef.cat = api;
  return api;
}


function buildRugs(room) {
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.03, 40), mat('#f4ead6', 1)); rug.position.set(3.3, 0.016, 3.3); room.add(rug);
  const fur = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 8, 40), mat('#efe2c8', 1)); fur.rotation.x = Math.PI / 2; add(room, fur, 3.3, 0.04, 3.3);
  const SC = {
    leya: [['walk', 1, 1], ['sit', 2, 3], ['scratch', 2.5, 3.5], ['walk', 1, 1], ['spin', 1.8, 2.4], ['walk', 1, 1], ['sit', 2, 4]],
    wiked: [['walk', 1, 1], ['lie', 3, 5], ['walk', 1, 1], ['stand', 1.5, 2.5], ['walk', 1, 1], ['spin', 1.5, 2], ['scratch', 2, 3]],
    tibu: [['walk', 1, 1], ['walk', 1, 1], ['sit', 2, 3], ['scratch', 2.5, 3.5], ['walk', 1, 1], ['spin', 1.8, 2.2], ['stand', 2, 3]],
  };
  const defs = [
    { fur: '#e8a14f', light: '#fbe3c2', face: '#f6d3a2', ear: '#a8631f', snout: '#3a2418', beard: '#fbe3c2', home: V(2.85, 0, 3.5), script: SC.leya, range: 0.28 },
    { fur: '#c96f26', light: '#f0cfa0', face: '#dd9448', ear: '#8a4414', snout: '#2e1a10', beard: '#e7b97c', home: V(3.3, 0, 3.35), script: SC.wiked, bow: false, range: 0.25 },
    { fur: '#241d1d', light: '#3d3434', face: '#2f2727', ear: '#120d0d', snout: '#0a0606', beard: '#3d3434', home: V(3.8, 0, 3.0), script: SC.tibu, bow: false, range: 0.25 },
  ];
  defs.forEach((d) => { const p = makeDog(d); p.root.scale.setScalar(1.15); room.add(p.root); pets.push(p); });
  catRef.emit = (ev, x, z) => { window.Room.onEvent && window.Room.onEvent(ev); dogList.forEach((d) => d.alert(x, z)); };
  tLight(0xffd29a, 2.6, 5, new THREE.Vector3(3.1, 1.5, 3.0), T.garland + 1.2, T.garland + 3);
}

/* =====================================================
   POST-PROCESO: dot-matrix + bloom + destello
   ===================================================== */
function buildPost() {
  postScene = new THREE.Scene(); postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  postMat = new THREE.ShaderMaterial({
    uniforms: { tex: { value: null }, res: { value: new THREE.Vector2(100, 100) }, aspect: { value: 1 }, flash: { value: 0 }, rays: { value: 0 }, starUV: { value: new THREE.Vector2(0.5, 0.7) }, time: { value: 0 }, expo: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `uniform sampler2D tex; uniform vec2 res, starUV; uniform float aspect, flash, rays, time, expo; varying vec2 vUv;
      void main(){
        vec2 g=vUv*res; vec2 id=floor(g); vec2 f=fract(g)-.5; vec2 uv=(id+.5)/res;
        vec3 c=texture2D(tex,uv).rgb;
        vec3 b=vec3(0.); for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++){ vec3 s=texture2D(tex,uv+vec2(float(i),float(j))/res*1.6).rgb; b+=max(s-.85,0.); } b/=25.;
        float d=length(f); float dotm=smoothstep(.54,.3,d);
        vec3 col=c*(.14+dotm*1.0)+b*1.5;
        vec2 q=(vUv-starUV)*vec2(aspect,1.); float r=length(q); float a=atan(q.y,q.x);
        col+=vec3(1.,.86,.55)*flash*exp(-r*3.2)*1.6;
        col+=vec3(1.,.82,.5)*rays*pow(abs(sin(a*9.+time*.25)),10.)*exp(-r*2.2)*.9;
        col*=expo; col=1.-exp(-col*1.35); col=pow(col,vec3(.86));
        gl_FragColor=vec4(col,1.);
      }`,
  });
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));
}

/* ---------- cámara ---------- */
function poses(portrait) {
  const fin = portrait ? [V(5.0, 1.3, 5.3), V(1.8, 0.5, 1.7)] : [V(5.0, 1.4, 5.2), V(1.9, 0.8, 2.0)];
  return [
    [0, V(2.6, 1.4, 4.4), V(0.3, 0.9, 1.7)],
    [2.2, V(2.9, 1.5, 4.0), V(0.4, 1.3, 1.2)],
    [4.0, V(4.7, 1.7, 5.0), V(1.4, 1.6, 0.5)],
    [6.0, V(4.9, 1.5, 5.0), V(1.65, 1.0, 1.2)],
    [8.0, V(5.0, 1.4, 5.1), V(1.65, 1.4, 1.2)],
    [T.done, fin[0], fin[1]],
  ];
}
const camPos = new THREE.Vector3(), camTarget = new THREE.Vector3();
let camOverride = null;
function updateCamera(t, idle) {
  if (camOverride) { camera.position.copy(camOverride[0]); camera.lookAt(camOverride[1]); return; }
  const portrait = W / H < 0.9, P = poses(portrait);
  let a = P[0], b = P[0], u = 0;
  if (t >= P[P.length - 1][0]) { a = b = P[P.length - 1]; } else for (let i = 1; i < P.length; i++) if (t <= P[i][0]) { a = P[i - 1]; b = P[i]; u = (t - a[0]) / (b[0] - a[0]); u = u * u * (3 - 2 * u); break; }
  camPos.copy(a[1]).lerp(b[1], u); camTarget.copy(a[2]).lerp(b[2], u);
  const sway = idle ? 1 : 0.4;
  camPos.x += px * 0.25 + Math.sin(t * 0.3) * 0.05 * sway; camPos.y += py * 0.12;
  camera.position.copy(camPos); camera.lookAt(camTarget);
}

/* ---------- bucle ---------- */
function frame(now) {
  requestAnimationFrame(frame);
  if (!ready || document.hidden) return;
  if (mode === 'dark') { tNow = 0; } else if (mode === 'frozen') { tNow = frozenT; } else tNow = (now - t0) / 1000;
  clock.time = now / 1000;
  px += (tx - px) * 0.05; py += (ty - py) * 0.05;
  updateCamera(tNow, mode === 'idle');

  // luces según el tiempo
  const idle = mode === 'idle';
  const tt = idle ? 99 : tNow;
  timedLights.forEach((o) => { o.light.intensity = o.base * ramp(tt, o.a, o.b) * (1 + (idle ? 0.04 * Math.sin(clock.time * 3 + o.a) : 0)); });
  timedGlow.forEach((o) => { o.mat.emissiveIntensity = o.base * ramp(tt, o.a, o.b); });
  const fl = ramp(tt, T.flash, T.flash + 1.5);
  ambient.intensity = 0.04 + 0.6 * fl; fill.intensity = 3.2 * fl;
  bulbMat.uniforms.tNow.value = tt; bulbMat.uniforms.time.value = clock.time;
  const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000)); lastNow = now;
  animators.forEach((f) => f(clock.time));
  pets.forEach((p) => p.update(clock.time, dt));

  // destello
  const u = tt - T.flash; let fa = 0, ra = 0;
  if (u > 0 && u < 3) { fa = u < 0.25 ? u / 0.25 : Math.max(0, 1 - (u - 0.25) / 1.6); ra = Math.max(0, 1 - u / 2.8); }
  STAR_T.copy(starPos).project(camera);
  postMat.uniforms.starUV.value.set(STAR_T.x * 0.5 + 0.5, STAR_T.y * 0.5 + 0.5);
  postMat.uniforms.flash.value = fa; postMat.uniforms.rays.value = ra; postMat.uniforms.time.value = clock.time;
  postMat.uniforms.expo.value = 0.85 + 0.1 * fl;

  renderer.setRenderTarget(rt); renderer.render(scene, camera);
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);

  if (mode === 'intro') {
    if (!flashed && tNow >= T.flash) { flashed = true; cb.flash && cb.flash(); }
    if (!finished && tNow >= T.done) { finished = true; mode = 'idle'; cb.done && cb.done(); }
  }
}

function resize() {
  if (!renderer) return;
  W = innerWidth; H = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
  cell = Math.max(3, Math.min(5, Math.round(Math.min(W, H) / 190)));
  const rw = Math.max(40, Math.round(W / cell)), rh = Math.max(40, Math.round(H / cell));
  rt.setSize(rw, rh);
  postMat.uniforms.res.value.set(rw, rh); postMat.uniforms.aspect.value = W / H;
  camera.aspect = W / H;
  camera.fov = Math.min(80, Math.max(46, 46 + Math.max(0, 1 - W / H) * 70)); camera.updateProjectionMatrix();
  bulbMat.uniforms.pxScale.value = rh / (2 * Math.tan((camera.fov * Math.PI / 180) / 2));
}

/* ---------- API pública ---------- */
window.Room = {
  init(canvas, onReady) {
    cv = canvas;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.setClearColor(0x050201);
    scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(50, 1, 0.1, 40);
    ambient = new THREE.AmbientLight(0xffd2a0, 0.05); scene.add(ambient);
    fill = new THREE.PointLight(0xffd6a0, 0, 30, 2); fill.position.set(3.4, 1.5, 3.4); scene.add(fill);
    rt = new THREE.WebGLRenderTarget(160, 90, { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthBuffer: true });
    buildRoom(); buildBulbPoints(); buildPost();
    postMat.uniforms.tex.value = rt.texture;
    resize(); addEventListener('resize', resize);
    addEventListener('pointermove', (e) => { tx = -(e.clientX / innerWidth - 0.5) * 1.0; ty = -(e.clientY / innerHeight - 0.5) * 0.8; }, { passive: true });
    ready = true; t0 = performance.now(); onReady && onReady();
    requestAnimationFrame(frame);
  },
  start(callbacks) { cb = callbacks || {}; mode = 'intro'; flashed = finished = false; t0 = performance.now(); },
  debugAdv() { catRef.cat && catRef.cat.startAdv(); },
  debugCam(p, t) { camOverride = p ? [V(...p), V(...t)] : null; },
  freeze(t) { mode = 'frozen'; frozenT = t; },
  skip() { mode = 'idle'; flashed = finished = true; t0 = performance.now() - (T.done + 2) * 1000; },
  toScreen(kind) {
    const p = kind === 'tree' ? V(1.65, 1.3, 1.6) : V(0.6, 1.2, 1.6); p.project(camera);
    return [(p.x * 0.5 + 0.5) * innerWidth, (-p.y * 0.5 + 0.5) * innerHeight];
  },
  get ready() { return ready; },
};
