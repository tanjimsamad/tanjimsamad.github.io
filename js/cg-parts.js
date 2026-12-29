/* Real components used on the prototypes, modelled from build photos and public datasheet outlines.
   Sizes are in millimetres times S, so one library serves every scene. Illustration, not CAD. */
{
const T = window.THREE, CG = window.CG;
if (T && CG) {
const lin = c => new T.Color(c).convertSRGBToLinear();
const cache = {};
const M = (key, c, o = {}) => cache[key] || (cache[key] = (() => { const m = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .5, metalness: .05, envMapIntensity: .5 }, o)); m.color.convertSRGBToLinear(); return m; })());
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const box = (w, h, d, m, x, y, z) => mesh(CG.rbox(w, h, d, Math.min(w, h, d) * .08), m, x, y, z);
const sbox = (w, h, d, m, x, y, z) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z);
const cyl = (r1, r2, h, m, x, y, z, s = 24) => mesh(new T.CylinderGeometry(r1, r2, h, s), m, x, y, z);
const G = (...a) => { const g = new T.Group(); a.forEach(o => o && g.add(o)); return g; };
const tex = (w, h, f, rep) => CG.canvasTex(w, h, f, rep);
const bump = (w, h, f, rep) => { const t = CG.canvasTex(w, h, f, rep || [1, 1]); t.encoding = T.LinearEncoding; return t; };

/* ---------- surface textures ---------- */
let _layer, _tread, _veneer, _edge;
const layerTex = () => _layer || (_layer = bump(8, 16, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#333'); g.addColorStop(.5, '#fff'); g.addColorStop(1, '#333'); x.fillStyle = g; x.fillRect(0, 0, w, h); }));
const pla = (key, c, lines) => { if (cache[key]) return cache[key]; const t = layerTex().clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, lines); return M(key, c, { roughness: .58, metalness: 0, bumpMap: t, bumpScale: .0009, envMapIntensity: .42 }); };
const treadTex = () => _tread || (_tread = bump(128, 128, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff';
  [[4, 6, 38, 14], [28, 6, 14, 40], [50, 4, 14, 34], [50, 28, 40, 12], [74, 4, 48, 14], [100, 26, 22, 34], [4, 56, 46, 14], [4, 78, 16, 44], [30, 78, 42, 16], [58, 50, 14, 36], [80, 68, 44, 14], [30, 104, 60, 16], [100, 92, 22, 30]].forEach(r => x.fillRect(...r)); }));
const veneer = () => _veneer || (_veneer = tex(1024, 512, (x, w, h) => { x.fillStyle = '#a3805c'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) { const y = Math.random() * h, l = 60 + Math.random() * 500, x0 = Math.random() * w; x.strokeStyle = `rgba(${60 + Math.random() * 50},${38 + Math.random() * 25},20,${.06 + Math.random() * .2})`; x.lineWidth = .6 + Math.random() * 1.6; x.beginPath(); x.moveTo(x0, y); x.lineTo(x0 + l, y + (Math.random() - .5) * 5); x.stroke(); }
  for (let i = 0; i < 9; i++) { const g = x.createRadialGradient(0, 0, 4, 0, 0, 90); g.addColorStop(0, 'rgba(70,42,22,.16)'); g.addColorStop(1, 'rgba(70,42,22,0)'); x.save(); x.translate(Math.random() * w, Math.random() * h); x.scale(1.8, .5); x.fillStyle = g; x.fillRect(-90, -90, 180, 180); x.restore(); } }));
const plyEdge = () => _edge || (_edge = tex(256, 32, (x, w, h) => { ['#d0ab7c', '#8e6846', '#d8b588', '#86603f', '#cfa877'].forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * h / 5, w, h / 5 + 1); }); for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(50,30,15,${Math.random() * .22})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 6, 1); } }));

const mats = {
  plaGrey: () => pla('plaGrey', '#6f757b', 120), plaGreyV: () => pla('plaGreyV', '#6f757b', 40), plaBlack: () => pla('plaBlack', '#26282b', 26), plaBlue: () => pla('plaBlue', '#1546c4', 20),
  servo: () => M('servo', '#17181a', { roughness: .42 }), servoBlue: () => M('servoBlue', '#14265c', { roughness: .32 }), steel: () => M('steel', '#c3c7cc', { metalness: .95, roughness: .3, envMapIntensity: .8 }),
  dark: () => M('dark', '#1b1c1e', { roughness: .55 }), brass: () => M('brass', '#c8a24a', { metalness: .9, roughness: .34 }), rubber: () => M('rubber', '#1a1a1b', { roughness: .93, bumpMap: (() => { const t = treadTex(); t.repeat.set(12, 2); return t; })(), bumpScale: .03, envMapIntensity: .25 }),
  rubberS: () => M('rubberS', '#1a1a1b', { roughness: .9, envMapIntensity: .25 }), rim: () => M('rim', '#1d2f42', { metalness: .85, roughness: .32, envMapIntensity: .8 }), alu: () => M('alu', '#aab0b5', { metalness: .85, roughness: .42 }),
  white: () => M('white', '#e9e9e4', { roughness: .6 }), black: () => M('black', '#0d0d0e', { roughness: .4 }), cap: () => M('cap', '#23262c', { roughness: .35 }), green: () => M('green', '#1f8f4a', { roughness: .45 }), blueT: () => M('blueT', '#1b5fc2', { roughness: .4 }), yellow: () => M('yellow', '#f0b90b', { roughness: .45 }), ttY: () => M('ttY', '#f2c21a', { roughness: .42 })
};

/* ---------- geometry helpers ---------- */
/* merge the static meshes of a group by material: many small parts, few draw calls */
CG.bake = root => { root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), kill = [];
  root.traverse(o => { if (!o.isMesh || o.userData.live || Array.isArray(o.material)) return; for (let p = o; p && p !== root; p = p.parent) if (p.userData.live) return; const k = o.material.uuid; if (!by.has(k)) by.set(k, { m: o.material, l: [] }); by.get(k).l.push(o); kill.push(o); });
  by.forEach(({ m, l }) => { const P = [], N = [], U = []; const nm = new T.Matrix3(), v = new T.Vector3();
    l.forEach(o => { const mx = inv.clone().multiply(o.matrixWorld), g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; nm.getNormalMatrix(mx);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mx); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); u ? U.push(u.getX(i), u.getY(i)) : U.push(0, 0); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); root.add(mesh(g, m)); });
  kill.forEach(o => { o.parent.remove(o); o.geometry.dispose(); }); return root; };

/* printed shell with rows of long rounded windows, like the lattice links on the thesis arm */
function slotted({ h, r, th = .02, n = 8, slots = [], mat, rows = 44, seg = 5, phase = 0 }) {
  const P = [], N = [], U = [], hw = t => { let a = 0; slots.forEach(([t0, t1, f]) => { if (t > t0 && t < t1) { const k = (t - t0) / (t1 - t0), e = Math.min(k, 1 - k) / .16; a = f * Math.PI / n * (e < 1 ? Math.sqrt(1 - (1 - e) * (1 - e)) : 1); } }); return a; };
  const ts = []; for (let i = 0; i <= rows; i++) ts.push(i / rows); slots.forEach(([a, b]) => [a, b].forEach(e => [-.004, 0, .004, .012, .024].forEach(d => { const q = e === a ? a + d : b - d; if (q > 0 && q < 1) ts.push(q); }))); ts.sort((a, b) => a - b);
  const pt = (t, a, inner) => { const R = r(t) - (inner ? th : 0); return [Math.cos(a) * R, t * h, Math.sin(a) * R]; }, nr = (t, a, s) => { const d = (r(Math.min(1, t + .01)) - r(Math.max(0, t - .01))) / (.02 * h), l = Math.hypot(1, d); return [Math.cos(a) / l * s, -d / l * s, Math.sin(a) / l * s]; };
  const quad = (a, b, c, d, na, nb, nc, nd, ua, ub, uc, ud) => { P.push(...a, ...b, ...c, ...a, ...c, ...d); N.push(...na, ...nb, ...nc, ...na, ...nc, ...nd); U.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud); };
  for (let k = 0; k < n; k++) { const c0 = phase + k / n * 2 * Math.PI, c1 = phase + (k + 1) / n * 2 * Math.PI;
    for (let i = 0; i < ts.length - 1; i++) { const t0 = ts[i], t1 = ts[i + 1]; if (t1 - t0 < 1e-5) continue; const w0 = hw(t0), w1 = hw(t1);
      for (let j = 0; j < seg; j++) { const f = (w, q) => c0 + w + (c1 - c0 - 2 * w) * q / seg, a0 = f(w0, j), a1 = f(w0, j + 1), b0 = f(w1, j), b1 = f(w1, j + 1), u = (a, t) => [a, t * h];
        quad(pt(t0, a0), pt(t1, b0), pt(t1, b1), pt(t0, a1), nr(t0, a0, 1), nr(t1, b0, 1), nr(t1, b1, 1), nr(t0, a1, 1), u(a0, t0), u(b0, t1), u(b1, t1), u(a1, t0));
        if (slots.length) quad(pt(t0, a1, 1), pt(t1, b1, 1), pt(t1, b0, 1), pt(t0, a0, 1), nr(t0, a1, -1), nr(t1, b1, -1), nr(t1, b0, -1), nr(t0, a0, -1), u(a1, t0), u(b1, t1), u(b0, t1), u(a0, t0)); }
      if (w0 > 1e-4 || w1 > 1e-4) { const a = c0 + w0, b = c0 + w1, c = c1 - w0, d = c1 - w1, na = [Math.sin(a), 0, -Math.cos(a)], nc = [-Math.sin(c), 0, Math.cos(c)], z = [0, 0];
        quad(pt(t0, a, 1), pt(t1, b, 1), pt(t1, b), pt(t0, a), na, na, na, na, z, z, z, z); quad(pt(t0, c), pt(t1, d), pt(t1, d, 1), pt(t0, c, 1), nc, nc, nc, nc, z, z, z, z); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return mesh(g, mat);
}
const bar2 = (x0, y0, x1, y1, w, d, m, z = 0) => { const L = Math.hypot(x1 - x0, y1 - y0), s = new T.Shape(); s.absarc(0, 0, w / 2, Math.PI / 2, Math.PI * 1.5); s.lineTo(L, -w / 2); s.absarc(L, 0, w / 2, -Math.PI / 2, Math.PI / 2); s.lineTo(0, w / 2);
  const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 1, curveSegments: 10 }); const o = mesh(g, m, x0, y0, z - d / 2); o.rotation.z = Math.atan2(y1 - y0, x1 - x0); return o; };
/* rounded involute-like gear: n teeth, pitch radius p, tooth on angle 0 (or gap, when gap = true) */
const gear = (n, p, h, d, m, gap) => { const s = new T.Shape(), K = n * 14; for (let i = 0; i <= K; i++) { const a = i / K * 2 * Math.PI, c = Math.max(-1, Math.min(1, 1.7 * Math.cos(n * a + (gap ? Math.PI + n * Math.PI : 0)))), R = p + h * c * .92; i ? s.lineTo(Math.cos(a) * R, Math.sin(a) * R) : s.moveTo(R, 0); }
  const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelSegments: 1 }); g.translate(0, 0, -d / 2); return mesh(g, m); };
const screw = (r, m = mats.steel()) => { const g = G(cyl(r, r * 1.05, r * .7, m, 0, r * .35, 0, 14), cyl(r * .45, r * .45, r * .1, mats.black(), 0, r * .7, 0, 6)); return g; };
/* three-core servo lead that is re-shaped every frame between two moving points */
function lead(colors, r = .008, n = 22) { const rs = 5, g = new T.Group(); g.userData.live = true; const parts = colors.map(c => { const geo = new T.BufferGeometry(), idx = []; geo.setAttribute('position', new T.BufferAttribute(new Float32Array((n + 1) * rs * 3), 3)); geo.setAttribute('normal', new T.BufferAttribute(new Float32Array((n + 1) * rs * 3), 3));
    for (let i = 0; i < n; i++) for (let j = 0; j < rs; j++) { const a = i * rs + j, b = i * rs + (j + 1) % rs; idx.push(a, a + rs, b, b, a + rs, b + rs); } geo.setIndex(idx); const m = mesh(geo, M('wire' + c, c, { roughness: .55 })); m.frustumCulled = false; m.receiveShadow = false; g.add(m); return geo; });
  const cu = new T.CatmullRomCurve3([], false, 'centripetal'), p = new T.Vector3(), q = new T.Vector3(), tg = new T.Vector3(), sd = new T.Vector3(), up = new T.Vector3(), Y = new T.Vector3(.13, .97, .2).normalize();
  g.set = pts => { cu.points = pts; for (let i = 0; i <= n; i++) { cu.getPoint(i / n, p); cu.getPoint(Math.min(1, i / n + .01), q); if (i === n) { cu.getPoint(.99, tg); tg.subVectors(p, tg); } else tg.subVectors(q, p); tg.normalize(); sd.crossVectors(tg, Y).normalize(); up.crossVectors(sd, tg);
      parts.forEach((geo, k) => { const o = (k - (colors.length - 1) / 2) * r * 1.9, P = geo.attributes.position, N = geo.attributes.normal; for (let j = 0; j < rs; j++) { const a = j / rs * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a), nx = sd.x * ca + up.x * sa, ny = sd.y * ca + up.y * sa, nz = sd.z * ca + up.z * sa; P.setXYZ(i * rs + j, p.x + sd.x * o + nx * r, p.y + sd.y * o + ny * r, p.z + sd.z * o + nz * r); N.setXYZ(i * rs + j, nx, ny, nz); } }); }
    parts.forEach(geo => { geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; }); };
  return g; }
const wire = (pts, c, r = .01) => { const o = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 36, r, 7), M('wire' + c, c, { roughness: .5 })); return o; };

/* ---------- components, S = scene units per millimetre, y up ---------- */
const sticker = (key, w, h, f) => { const m = cache[key] || (cache[key] = new T.MeshStandardMaterial({ map: tex(w, h, f), roughness: .45, envMapIntensity: .4 })); return m; };
const headers = (n, rows, S, m = mats.dark()) => { const g = G(sbox(n * 2.54 * S, 2.6 * S, rows * 2.54 * S, m, 0, 1.3 * S, 0)); for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) g.add(sbox(.7 * S, 6 * S, .7 * S, mats.brass(), (i - (n - 1) / 2) * 2.54 * S, 5 * S, (j - (rows - 1) / 2) * 2.54 * S)); return g; };
const capR = (d, h, S) => G(cyl(d / 2 * S, d / 2 * S, h * S, mats.cap(), 0, h / 2 * S, 0, 18), cyl(d / 2 * .86 * S, d / 2 * .86 * S, .3 * S, mats.alu(), 0, h * S, 0, 18));
const parts = {
  mats, M, slotted, bar2, gear, screw, lead, wire, veneer, plyEdge, sticker, headers,
  /* two 18650 cells in a black holder */
  cells(S) { const g = G(box(76 * S, 20 * S, 41 * S, mats.dark(), 0, 8 * S, 0)); for (const z of [-9.6, 9.6]) { const c = cyl(9.2 * S, 9.2 * S, 65 * S, mats.blueT(), 0, 14 * S, z * S, 26), e = cyl(3 * S, 3 * S, 67 * S, mats.steel(), 0, 14 * S, z * S, 14); c.rotation.z = e.rotation.z = Math.PI / 2; g.add(c, e); } return g; },
  mpu(S) { return G(sbox(21 * S, 1.6 * S, 15.6 * S, M('pcbBlue', '#123f8f', { roughness: .42 })), box(4 * S, .9 * S, 4 * S, mats.dark(), 0, 1.2 * S, 0), (() => { const h = headers(8, 1, S); h.position.set(0, .8 * S, 6 * S); return h; })()); },
  gps(S) { return G(sbox(26 * S, 1.6 * S, 36 * S, M('pcbBlue', '#123f8f')), box(25 * S, 8 * S, 25 * S, M('ceramic', '#c9b78f', { roughness: .55 }), 0, 5 * S, -4 * S), sbox(12 * S, .4 * S, 12 * S, mats.alu(), 0, 9.2 * S, -4 * S)); },
  /* origin on the output shaft at the top of the case; body hangs in -y, long side along x */
  servoMG996(S, plain) { const b = mats.servo(), g = G(box(40.7 * S, 36 * S, 19.7 * S, b, -10 * S, -19 * S, 0), box(54 * S, 2.6 * S, 19.7 * S, b, -10 * S, -10 * S, 0), cyl(9.6 * S, 9.8 * S, 3 * S, b, 0, -.4 * S, 0, 28), cyl(5.4 * S, 5.4 * S, 3 * S, b, -11 * S, -.6 * S, 0, 20), cyl(2.9 * S, 2.9 * S, 5 * S, mats.brass(), 0, 2.5 * S, 0, 20));
    for (const x of [-35, 15]) for (const z of [-5, 5]) { const s = screw(2.2 * S); s.position.set(x * S, -8.7 * S, z * S); g.add(s); }
    for (const x of [-29, 9]) for (const z of [-8.4, 8.4]) g.add(cyl(1 * S, 1 * S, .4 * S, mats.steel(), x * S, -37.1 * S, z * S, 10));
    const st = sticker('st996', 256, 128, (x, w, h) => { x.fillStyle = '#1d1d1f'; x.fillRect(0, 0, w, h); x.fillStyle = '#d9b44a'; x.font = '700 46px Inter, sans-serif'; x.fillText('MG996R', 28, 60); x.font = '500 22px Inter, sans-serif'; x.fillStyle = '#cfcfcf'; x.fillText('metal gear servo', 32, 96); });
    if (!plain) for (const s of [1, -1]) { const p = mesh(new T.PlaneGeometry(30 * S, 15 * S), st, -10 * S, -24 * S, s * 9.95 * S); if (s < 0) p.rotation.y = Math.PI; g.add(p); } return g; },
  servoSG90(S) { const b = mats.servoBlue(); return G(box(22.8 * S, 22 * S, 12.2 * S, b, -5.4 * S, -12 * S, 0), box(32.2 * S, 2.4 * S, 12.2 * S, b, -5.4 * S, -6 * S, 0), cyl(5.9 * S, 5.9 * S, 4 * S, b, 0, .8 * S, 0, 22), cyl(2.9 * S, 2.9 * S, 4 * S, b, -7 * S, .8 * S, 0, 16), cyl(2.3 * S, 2.3 * S, 3 * S, mats.white(), 0, 3.6 * S, 0, 16), mesh(new T.PlaneGeometry(15 * S, 9 * S), sticker('st90', 192, 112, (x, w, h) => { x.fillStyle = '#e8e8ea'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b2a5a'; x.font = '700 44px Inter, sans-serif'; x.fillText('SG90', 34, 72); }), -5.4 * S, -14 * S, 6.2 * S)); },
  esp32(S) { const g = G(sbox(51.5 * S, 1.6 * S, 28 * S, mats.black(), 0, 0, 0), box(18 * S, 3 * S, 16 * S, mats.alu(), 13 * S, 2.6 * S, 0), sbox(6 * S, .4 * S, 18 * S, M('ant', '#151b17', { roughness: .6 }), 25 * S, 1.2 * S, 0), box(6 * S, 2.8 * S, 7.6 * S, mats.steel(), -24 * S, 2.2 * S, 0), box(5 * S, 1.2 * S, 5 * S, mats.dark(), -9 * S, 1.4 * S, 0), box(4 * S, 1.8 * S, 3 * S, mats.dark(), -19 * S, 1.6 * S, 8.5 * S), box(4 * S, 1.8 * S, 3 * S, mats.dark(), -19 * S, 1.6 * S, -8.5 * S));
    for (const s of [-1, 1]) for (let i = 0; i < 15; i++) g.add(sbox(1.6 * S, .5 * S, 1.6 * S, mats.brass(), (i - 7) * 2.54 * S - 2 * S, 1 * S, s * 12.7 * S), sbox(.6 * S, 6 * S, .6 * S, mats.brass(), (i - 7) * 2.54 * S - 2 * S, -3 * S, s * 12.7 * S)); return g; },
  /* green prototyping board that carries the ESP32 on the real robot */
  perf(S, w = 90, d = 50) { return mesh(new T.BoxGeometry(w * S, 1.6 * S, d * S), sticker('perf', 512, 300, (x, W, H) => { x.fillStyle = '#9fb9a4'; x.fillRect(0, 0, W, H); for (let i = 0; i < 34; i++) for (let j = 0; j < 19; j++) { x.fillStyle = '#c9cfbf'; x.beginPath(); x.arc(12 + i * 14.9, 12 + j * 15.3, 4.4, 0, 7); x.fill(); x.fillStyle = '#4b5a4e'; x.beginPath(); x.arc(12 + i * 14.9, 12 + j * 15.3, 1.8, 0, 7); x.fill(); } })); },
  pca9685(S) { const g = G(sbox(62.5 * S, 1.6 * S, 25.4 * S, M('pcbBlue', '#123f8f', { roughness: .42 })), box(9 * S, 1.2 * S, 5 * S, mats.dark(), -14 * S, 1.4 * S, -5 * S), box(8 * S, 8 * S, 7.6 * S, mats.green(), 0, 4.6 * S, -8.6 * S)); const c = capR(8, 11, S); c.position.set(14 * S, .8 * S, -5 * S); g.add(c);
    for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) { const m = [mats.yellow(), M('hdrR', '#b3261e'), mats.dark()][j], x0 = (-24 + k * 16) * S; g.add(sbox(10.2 * S, 2.6 * S, 2.5 * S, m, x0, 2.1 * S, (4 + j * 2.54) * S)); for (let i = 0; i < 4; i++) g.add(sbox(.7 * S, 6 * S, .7 * S, mats.brass(), x0 + (i - 1.5) * 2.54 * S, 5.4 * S, (4 + j * 2.54) * S)); } return g; },
  l298n(S) { const g = G(sbox(43 * S, 1.6 * S, 43 * S, M('pcbRed', '#a31d1d', { roughness: .45 })), box(15 * S, 11 * S, 4 * S, mats.black(), 0, 8 * S, -9 * S)); for (let i = 0; i < 9; i++) g.add(sbox(1 * S, 25 * S, 12 * S, mats.black(), (i - 4) * 2.7 * S, 13.4 * S, -17 * S)); g.add(sbox(24 * S, 25 * S, 2 * S, mats.black(), 0, 13.4 * S, -12 * S));
    for (const s of [-1, 1]) { g.add(box(7.6 * S, 10 * S, 10 * S, mats.blueT(), s * 17.6 * S, 5.8 * S, -1 * S)); const c = capR(8, 11, S); c.position.set(s * 11 * S, .8 * S, 8 * S); g.add(c); } g.add(box(15 * S, 10 * S, 7.6 * S, mats.blueT(), -10 * S, 5.8 * S, 17.4 * S)); const h = headers(6, 1, S); h.position.set(10 * S, .8 * S, 18 * S); g.add(h); return g; },
  uno(S, long) { const w = long ? 101.6 : 68.6, g = G(sbox(w * S, 1.6 * S, 53.4 * S, M('pcbUno', '#0e5a86', { roughness: .42 })), box(16 * S, 11 * S, 12 * S, mats.steel(), (-w / 2 + 2) * S, 6 * S, -14 * S), box(14 * S, 11 * S, 9 * S, mats.dark(), (-w / 2 + 5) * S, 6 * S, 17 * S)); if (long) g.add(box(16 * S, 1.6 * S, 16 * S, mats.dark(), 4 * S, 1.6 * S, 0)); else { g.add(box(35 * S, 4 * S, 7.6 * S, mats.dark(), 10 * S, 3 * S, 8 * S)); for (let i = 0; i < 14; i++) for (const s of [-1, 1]) g.add(sbox(.6 * S, 2.6 * S, 1 * S, mats.steel(), (10 + (i - 6.5) * 2.54) * S, 2 * S, (8 + s * 4.2) * S)); }
    for (const s of [-1, 1]) g.add(sbox((w - 26) * S, 8.5 * S, 2.6 * S, mats.dark(), 10 * S, 5 * S, s * 24.4 * S)); const c = capR(6, 6, S); c.position.set((-w / 2 + 18) * S, .8 * S, 17 * S); g.add(c); return g; },
  nano(S) { const g = G(sbox(45 * S, 1.6 * S, 18 * S, M('pcbUno', '#0e5a86')), box(7 * S, 1.2 * S, 7 * S, mats.dark(), 2 * S, 1.4 * S, 0), box(9 * S, 3.6 * S, 7.6 * S, mats.steel(), -20 * S, 2.4 * S, 0)); for (const s of [-1, 1]) for (let i = 0; i < 15; i++) g.add(sbox(.7 * S, 6 * S, .7 * S, mats.brass(), (i - 7) * 2.54 * S, 0, s * 7.6 * S)); return g; },
  esp32cam(S) { const g = G(sbox(27 * S, 1.6 * S, 40.5 * S, mats.black()), box(16 * S, 3 * S, 18 * S, mats.alu(), 0, -2.4 * S, 6 * S), box(8.5 * S, 3.4 * S, 8.5 * S, mats.dark(), 0, 2.5 * S, -4 * S), cyl(3.4 * S, 3.6 * S, 4 * S, mats.black(), 0, 5.6 * S, -4 * S), cyl(2.3 * S, 2.3 * S, .5 * S, M('glass', '#0a1a2a', { roughness: .05, metalness: .4, envMapIntensity: 1.2 }), 0, 7.7 * S, -4 * S), box(3.5 * S, .8 * S, 3.5 * S, M('flash', '#f7efb0', { roughness: .4 }), 8 * S, 1.2 * S, 12 * S)); return g; },
  sonar(S) { const g = G(sbox(45 * S, 20 * S, 1.6 * S, M('pcbBlue2', '#1b5fae', { roughness: .45 }))); for (const s of [-1, 1]) { const c = cyl(8 * S, 8 * S, 12 * S, mats.alu(), s * 13 * S, 0, 6.8 * S, 26), n = cyl(6.6 * S, 6.6 * S, .4 * S, mats.dark(), s * 13 * S, 0, 12.8 * S, 26); c.rotation.x = n.rotation.x = Math.PI / 2; g.add(c, n); } g.add(box(10 * S, 3.4 * S, 3.6 * S, mats.steel(), 0, 7 * S, 2 * S)); return g; },
  lipo(S) { const face = sticker('lipo', 512, 170, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#1d2730'); g.addColorStop(.55, '#1b7f92'); g.addColorStop(1, '#58b8c6'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '800 76px Inter, sans-serif'; x.fillText('LiPo 2200', 40, 98); x.font = '500 26px Inter, sans-serif'; x.fillText('mAh battery pack', 44, 138); });
    const w = M('lipoW', '#e4e5e4', { roughness: .32, bumpMap: null }), g = G(mesh(CG.rbox(105 * S, 25 * S, 34 * S, 4 * S), w)); const p = mesh(new T.PlaneGeometry(82 * S, 27 * S), face, 2 * S, 13.4 * S, 0); p.rotation.x = -Math.PI / 2; p.castShadow = false; g.add(p); return g; },
  xt60(S) { return G(box(16 * S, 8 * S, 16 * S, mats.yellow()), box(6 * S, 5 * S, 12 * S, mats.yellow(), 9 * S, 0, 0)); },
  webcam(S, bare) { const g = G(), b = capMesh(14 * S, 58 * S, M('camGrey', '#83868d', { roughness: .5 })); b.rotation.x = Math.PI / 2; b.position.y = 46 * S; b.scale.set(.82, 1, 1); g.add(b); const f = cyl(11.5 * S, 11.5 * S, 3 * S, mats.black(), 13.5 * S, 46 * S, 0, 30), l = cyl(6 * S, 6 * S, 1.2 * S, M('glass', '#0a1a2a'), 15.6 * S, 46 * S, 0, 24); f.rotation.z = l.rotation.z = Math.PI / 2; g.add(f, l); if (!bare) g.add(box(16 * S, 10 * S, 20 * S, mats.dark(), 0, 30 * S, 0), box(30 * S, 5 * S, 32 * S, M('camGrey', '#83868d'), -3 * S, 3 * S, 0), box(6 * S, 26 * S, 28 * S, M('camGrey', '#83868d'), -11 * S, 16 * S, 0)); return g; },
  /* 12 V metal gear motor with an L bracket; shaft along +z */
  gearmotor(S) { const m = cyl(12.5 * S, 12.5 * S, 34 * S, mats.alu(), 0, 0, -34 * S, 26), gb = cyl(12.6 * S, 12.6 * S, 19 * S, mats.steel(), 0, 0, -8 * S, 26), sh = cyl(2 * S, 2 * S, 14 * S, mats.steel(), 0, 0, 8 * S, 12); [m, gb, sh].forEach(o => o.rotation.x = Math.PI / 2); return G(m, gb, sh, box(26 * S, 3 * S, 24 * S, mats.alu(), 0, 14.5 * S, -10 * S), box(26 * S, 30 * S, 2.4 * S, mats.alu(), 0, 0, 2 * S)); },
  ttMotor(S) { const m = cyl(10 * S, 10 * S, 24 * S, mats.alu(), 0, 40 * S, 0, 22); return G(box(22 * S, 56 * S, 18.6 * S, mats.ttY(), 0, 9 * S, 0), m, box(20 * S, 8 * S, 16 * S, mats.white(), 0, 50 * S, 0), cyl(2.7 * S, 2.7 * S, 36 * S, mats.white(), 0, 0, 0).rotateX(Math.PI / 2)); },
  /* tyre with moulded tread and a spoked rim; axle along z */
  wheel(r, w, o = {}) { const g = G(), pr = [], R = r, c = w * .16; [[.66, -.5], [.8, -.5], [.93, -.47], [.985, -.4], [1, -.28], [1, .28], [.985, .4], [.93, .47], [.8, .5], [.66, .5]].forEach(([a, b]) => pr.push(new T.Vector2(a * R, b * w)));
    const ty = mesh(new T.LatheGeometry(pr, 56), mats.rubber()); ty.rotation.x = Math.PI / 2; g.add(ty); const rm = o.rim || mats.rim(); const ring = mesh(new T.CylinderGeometry(R * .68, R * .68, w * .92, 40, 1, true), rm); ring.material.side = T.DoubleSide; ring.rotation.x = Math.PI / 2; g.add(ring);
    const hub = cyl(R * .17, R * .17, w * .94, rm, 0, 0, 0, 20); hub.rotation.x = Math.PI / 2; g.add(hub); const n = o.spokes || 10; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const k = box(R * .56, R * (o.sw || .07), w * .1, rm, 0, 0, 0), a = i / n * 2 * Math.PI; k.position.set(Math.cos(a) * R * .41, Math.sin(a) * R * .41, s * w * .38); k.rotation.z = a; g.add(k); }
    const nut = cyl(R * .07, R * .07, w * 1.0, mats.steel(), 0, 0, 0, 6); nut.rotation.x = Math.PI / 2; g.add(nut); void c; return g; },
  /* plywood sheet with veneer faces and visible plies on the edge */
  ply(w, h, d) { const f = cache.plyF || (cache.plyF = new T.MeshStandardMaterial({ map: veneer(), roughness: .78, envMapIntensity: .35 })), e = cache.plyE || (cache.plyE = new T.MeshStandardMaterial({ map: plyEdge(), roughness: .85, envMapIntensity: .3 })); const o = mesh(new T.BoxGeometry(w, h, d), [e, e, f, f, e, e]); return o; }
};
function capMesh(r, l, m) { return G(cyl(r, r, l, m, 0, 0, 0, 26), mesh(new T.SphereGeometry(r, 24, 14), m, 0, l / 2, 0), mesh(new T.SphereGeometry(r, 24, 14), m, 0, -l / 2, 0)); }
CG.parts = parts;

/* keep the frame rate smooth: lower the pixel ratio on slow devices, never raise it above the start value */
CG.adaptive = (renderer, apply) => { let acc = 0, n = 0, pr = renderer.getPixelRatio(); const lo = Math.min(1, pr); return dt => { if (!dt) return; acc += dt; if (++n < 45) return; const avg = acc / n; acc = n = 0; if (avg > .03 && pr > lo * .75) { pr = Math.max(lo * .75, pr * .8); renderer.setPixelRatio(pr); apply(pr); } }; };
}
}
