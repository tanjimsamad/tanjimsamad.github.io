/* CGI reconstruction of the BengaliRoboNLP thesis pipeline (three.js r128).
   Built from the thesis: 5-DoF PLA arm on a plywood 4-wheel base, gear-driven gripper,
   webcam, ESP32 + L298N, LiPo; Google ASR -> MuRIL -> YOLOv11m + MiDaS -> serial -> ESP32. */
{
const T = window.THREE, CG = window.CG;
const host = document.getElementById('film');
if (host && T && CG && CG.parts) {
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lin = c => new T.Color(c).convertSRGBToLinear();
const M = (c, o = {}) => { const m = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .5, metalness: .05, envMapIntensity: .55 }, o)); m.color.convertSRGBToLinear(); if (o.emissive) m.emissive.convertSRGBToLinear(); return m; };
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const box = (w, h, d, m, x, y, z) => mesh(CG.rbox(w, h, d), m, x, y, z);
const cyl = (rt, rb, h, m, x, y, z, s = 32) => mesh(new T.CylinderGeometry(rt, rb, h, s), m, x, y, z);
const G = (...a) => { const g = new T.Group(); a.forEach(o => o && g.add(o)); return g; };

/* ---------- scene ---------- */
const scene = new T.Scene();
scene.background = lin('#8f8a82'); scene.fog = new T.Fog(lin('#8f8a82').getHex(), 12, 30);
let renderer;
try { renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }
if (renderer) {
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .82;
renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; // one shadow pass per frame, reused by the depth-of-field pass
 renderer.shadowMap.type = T.PCFSoftShadowMap;
const env = CG.env(renderer); if (env) scene.environment = env;
scene.add(new T.HemisphereLight(0xffffff, 0x8a7f70, .22));
const key = new T.DirectionalLight(0xfff3e0, 1.15); key.position.set(4, 8, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004;
key.shadow.radius = 5; Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 25 }); scene.add(key);
const fill = new T.DirectionalLight(0xdbe8ff, .3); fill.position.set(-6, 4, -3); scene.add(fill);

/* host laptop: runs ASR, MuRIL, YOLOv11m and MiDaS, and talks to the ESP32 over USB serial */
const LAP = new T.Vector3(-1.9, 0, -5.7), lap = new T.Group(); lap.position.copy(LAP); lap.rotation.y = -.12; scene.add(lap);
const lapC = document.createElement('canvas'); lapC.width = 768; lapC.height = 456; const lapT = new T.CanvasTexture(lapC); lapT.encoding = T.sRGBEncoding; lapT.anisotropy = 4;
{ const dk = M('#23262a', { roughness: .5, metalness: .35 }), lid = new T.Group(); lap.add(box(3.8, .16, 2.6, dk, 0, .1, 0), box(3.2, .012, 1.15, M('#0f1012', { roughness: .8 }), 0, .182, -.35), box(1.15, .01, .7, M('#1b1d20', { roughness: .45 }), 0, .182, .82));
  for (let i = 0; i < 5; i++) for (let j = 0; j < 14; j++) lap.add(box(.19, .02, .18, M('#191b1e', { roughness: .7 }), -1.43 + j * .22, .195, -.8 + i * .22));
  lid.position.set(0, .16, -1.28); lid.rotation.x = -.28; const sc = mesh(new T.PlaneGeometry(3.56, 2.12), new T.MeshStandardMaterial({ map: lapT, emissive: 0xffffff, emissiveMap: lapT, emissiveIntensity: .55, roughness: .35 }), 0, 1.18, .05); lid.add(box(3.8, 2.4, .08, dk, 0, 1.18, 0), sc); lid.userData.live = true; lap.add(lid); if (CG.bake) CG.bake(lap); }

const floor = new T.Mesh(new T.PlaneGeometry(40, 40), M('#bdb7ad', { map: CG.tiles([20, 20]), roughness: .4, metalness: 0 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

/* ---------- robot: rebuilt from the build photos and thesis figures 3.6 and 4.1 ----------
   Proportions are read from photographs, so this is a visual reconstruction, not a CAD model. */
const K9 = CG.parts, MT = K9.mats, U = 1 / 92;
const robot = new T.Group(); scene.add(robot);
const put = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const body = new T.Group(); robot.add(body);
robot.add(put(K9.ply(2.4, .075, 1.6), 0, .52, 0), put(K9.ply(1.36, .075, 1.42), .5, .595, 0));
for (const [x, z] of [[-.12, -.62], [-.12, .62], [1.1, -.62], [1.1, .62]]) body.add(put(K9.screw(.045), x, .632, z));
// four 12 V gear motors on brackets under the deck, spoked wheels
const wheels = [];
for (const [x, z] of [[.82, .98], [.82, -.98], [-.82, .98], [-.82, -.98]]) {
  const m = K9.gearmotor(U); m.position.set(x, .325, Math.sign(z) * .72); if (z < 0) m.rotation.y = Math.PI; body.add(m);
  const w = CG.bake(K9.wheel(.34, .27)); w.position.set(x, .34, z); robot.add(w); wheels.push(w); }
// electronics, placed as in figure 4.1: battery rear left, ESP32 on perfboard rear right, servo driver and webcam beside the arm
const ry = .5575; // top of the lower deck
body.add(put(K9.lipo(U), -.62, ry + .14, -.42), put(K9.xt60(U), .02, ry + .13, -.05, 0, .5), put(K9.perf(U, 96, 50), -.62, ry + .05, .42), put(K9.esp32(U), -.62, ry + .13, .42, 0, 0, 0));
for (const [x, z] of [[-1.05, .2], [-1.05, .64], [-.19, .2], [-.19, .64]]) body.add(cyl(.018, .018, .05, MT.alu(), x, ry + .02, z, 8));
body.add(put(K9.pca9685(U), .5, .66, .58, 0, 0, 0), put(K9.l298n(U), -1.0 + .02, ry + .02, .0, 0, Math.PI / 2, 0).translateX(0), put(K9.l298n(U), -.45, ry + .02, .0, 0, Math.PI / 2, 0));
const camMount = put(K9.webcam(U), .62, .632, -.5); body.add(camMount);
const camDot = new T.Mesh(new T.SphereGeometry(.012), M('#7dff9a', { emissive: '#4dff7a', emissiveIntensity: 1 })); camDot.position.set(.79, 1.13, -.36); robot.add(camDot);
const led = new T.Mesh(new T.SphereGeometry(.016, 12, 8), M('#ff4a3a', { emissive: '#ff2a1a', emissiveIntensity: 3 })); led.position.set(-.78, ry + .16, .5); robot.add(led);
body.add(K9.wire([[-.08, ry + .14, -.36], [.0, ry + .22, -.25], [.0, ry + .15, -.09]], '#a51616', .017), K9.wire([[-.08, ry + .14, -.44], [.06, ry + .24, -.28], [.05, ry + .15, -.09]], '#151515', .017),
  K9.wire([[.0, ry + .13, .06], [-.1, ry + .2, .12], [-.3, ry + .1, .16]], '#a51616', .012), K9.wire([[.04, ry + .13, .06], [-.2, ry + .24, .2], [-.8, ry + .12, .17]], '#151515', .012),
  K9.wire([[-.5, ry + .14, .3], [-.3, ry + .3, .26], [-.32, ry + .14, .08]], '#e8e4da', .008), K9.wire([[-.55, ry + .14, .3], [-.5, ry + .34, .2], [-.36, ry + .14, .02]], '#4a57c8', .008), K9.wire([[-.8, ry + .14, .3], [-.95, ry + .32, .24], [-.86, ry + .14, .06]], '#e8e4da', .008),
  K9.wire([[-.42, ry + .14, .54], [-.1, ry + .32, .7], [.2, .72, .56]], '#e5a11a', .008), K9.wire([[-.46, ry + .14, .54], [-.12, ry + .36, .74], [.2, .72, .6]], '#7a3bb0', .008), K9.wire([[.06, ry + .14, .02], [.18, .84, .3], [.5, .74, .5]], '#a51616', .01));
for (const z of [-.72, .72]) for (const x of [-.82, .82]) body.add(K9.wire([[x, .4, z * .5], [x * .7, .44, z * .3], [-.5, .47, z * .15]], z > 0 ? '#a51616' : '#151515', .009));

/* arm: vented base -> waist -> shoulder -> lattice upper link -> elbow -> forearm -> wrist pitch -> wrist roll -> gripper */
const AX = .5, L1 = 1.05, L2 = .46, WR = .24, TIP = .5, L3 = WR + TIP;
const armRoot = new T.Group(); armRoot.position.set(AX, .632, 0); robot.add(armRoot);
const GR = MT.plaGrey(), GV = MT.plaGreyV(), BK = MT.plaBlack(), BL = MT.plaBlue();
armRoot.add(K9.slotted({ h: .52, r: t => .205 + .135 * Math.pow(1 - t, 2.1), th: .03, n: 12, slots: [[.06, .46, .42]], mat: GR }), cyl(.205, .205, .02, GV, 0, .51, 0, 40), cyl(.345, .35, .03, GV, 0, .015, 0, 48));
for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; armRoot.add(put(K9.screw(.022), Math.cos(a) * .318, .028, Math.sin(a) * .318)); }
CG.bake(armRoot);
const waist = new T.Group(); waist.position.y = .53; armRoot.add(waist);
const SH = .368; // shoulder axis above the waist joint
const zc = (r, z0, z1, m, y = 0) => { const c = cyl(r, r, z1 - z0, m, 0, y, (z0 + z1) / 2, 36); c.rotation.x = Math.PI / 2; return c; };
waist.add(cyl(.2, .205, .13, GV, 0, .065, 0, 40), box(.3, .3, .26, GV, 0, .24, .0), zc(.185, -.13, .13, GV, SH));
{ const s = K9.servoMG996(U); s.rotation.set(Math.PI / 2, 0, 0); const h = new T.Group(); h.rotation.z = -Math.PI / 2; h.add(s); h.position.set(0, SH, -.05); waist.add(h); }
for (const [x, y] of [[-.15, .13], [.15, .13], [-.12, .5], [.12, .5]]) waist.add(put(K9.screw(.02), x, y, .131, Math.PI / 2));
CG.bake(waist);
const shoulder = new T.Group(); shoulder.position.y = SH; waist.add(shoulder);
const OZ = .31, RB = .16, RT = .128;
shoulder.add(zc(RB, .14, OZ, GV), mesh(new T.SphereGeometry(RB, 32, 20), GV, 0, 0, OZ), put(K9.slotted({ h: L1 - .06, r: t => RB + (RT - RB) * t, th: .024, n: 8, slots: [[.1, .34, .5], [.4, .92, .6]], mat: GR, rows: 60 }), 0, .03, OZ), mesh(new T.SphereGeometry(RT, 32, 20), GV, 0, L1, OZ), zc(RT, .13, OZ, GV, L1));
{ const s = K9.servoMG996(U), h = new T.Group(); s.rotation.x = -Math.PI / 2; h.rotation.z = Math.PI / 2; h.add(s); h.scale.setScalar(.82); h.position.set(0, L1, OZ - .2); shoulder.add(h); }
CG.bake(shoulder);
const elbow = new T.Group(); elbow.position.y = L1; shoulder.add(elbow);
elbow.add(zc(.135, -.13, .12, GV), cyl(.12, .13, .2, GV, 0, .15, 0, 36), cyl(.118, .118, .012, BK, 0, .256, 0, 36), cyl(.118, .12, .11, BK, 0, .315, 0, 36), box(.17, .15, .2, BK, 0, .42, 0), zc(.085, -.12, .12, BK, L2));
for (const s of [-1, 1]) elbow.add(put(K9.screw(.024), 0, 0, s < 0 ? -.13 : .12, s * Math.PI / 2));
{ const s = K9.servoSG90(U); s.rotation.set(-Math.PI / 2, 0, 0); const h = new T.Group(); h.rotation.z = Math.PI / 2; h.add(s); h.position.set(0, L2, -.1); elbow.add(h); }
CG.bake(elbow);
const wristP = new T.Group(); wristP.position.y = L2; elbow.add(wristP);
wristP.add(box(.05, .16, .17, BK, 0, .05, 0), cyl(.11, .1, .1, BK, 0, .15, 0, 36)); for (const s of [-1, 1]) wristP.add(put(K9.screw(.02), 0, 0, s * .122, s * Math.PI / 2)); CG.bake(wristP);
const wristR = new T.Group(); wristR.position.y = WR; wristP.add(wristR);
/* gear-driven parallel gripper. Each printed gear carries its outer link; a second link of equal length closes the
   parallelogram, so both jaws stay parallel. The gears share one pitch point, so one SG90 closes both sides equally. */
const grip = new T.Group(); wristR.add(grip);
const GP = .085, GY = .1, HX = .04, HY = .225, LK = .18, ZG = .035, ZJ = .072; // pitch radius, pivots, link length, layers
const base = new T.Group(); grip.add(base);
{ const s = new T.Shape(); [[-.12, -.01], [.12, -.01], [.19, .06], [.19, .15], [.1, .255], [-.1, .255], [-.19, .15], [-.19, .06]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 1 }); base.add(mesh(g, BL, 0, 0, -.022), cyl(.112, .112, .045, BL, 0, -.02, 0, 36));
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; base.add(cyl(.011, .011, .047, MT.black(), Math.cos(a) * .09, -.02, Math.sin(a) * .09, 8)); }
  const sv = K9.servoSG90(U); sv.rotation.set(Math.PI / 2, 0, 0); const h = new T.Group(); h.rotation.z = -Math.PI / 2; h.add(sv); h.position.set(-GP, GY, -.03); base.add(h);
  for (const k of [-1, 1]) base.add(put(K9.screw(.018), k * HX, HY, ZG + .018, Math.PI / 2)); CG.bake(base); }
const side = [-1, 1].map(k => {
  const gl = new T.Group(); gl.position.set(k * GP, GY, ZG); const ge = K9.gear(10, GP, .015, .03, BL, k > 0); gl.add(ge);
  const arm = new T.Group(); arm.add(K9.bar2(0, 0, 0, LK, .046, .03, BL)); gl.add(arm); gl.add(put(K9.screw(.02), 0, 0, .017, Math.PI / 2), put(K9.screw(.017), 0, LK, .053, Math.PI / 2));
  if (k < 0) { gl.add(K9.bar2(0, 0, 0, .1, .034, .012, MT.black(), .024)); for (let i = 1; i < 5; i++) gl.add(put(cyl(.005, .005, .014, MT.steel(), 0, 0, 0, 8), 0, .02 + i * .017, .025, Math.PI / 2)); }
  CG.bake(gl); grip.add(gl);
  const il = CG.bake(G(K9.bar2(0, 0, 0, LK, .04, .03, BL), put(K9.screw(.017), 0, LK, .053, Math.PI / 2))); il.position.set(k * HX, HY, ZG); grip.add(il);
  /* jaw: origin on the gear link end; coupler to the second link, then a straight finger */
  const bx = -k * (GP - HX), by = HY - GY, jw = CG.bake(G(K9.bar2(0, 0, bx, by, .046, .03, BL), box(.045, .23, .075, BL, bx, by + .1, -.012))); grip.add(jw);
  return { k, gl, il, jw }; });
/* inner face of a finger is at x = HX + LK sin(a) - .0225 */
const FACE = w => Math.asin((w - HX + .0225) / LK), A_SHUT = FACE(.11), A_OPEN = FACE(.172);
const setGrip = o => { const a = A_SHUT + (A_OPEN - A_SHUT) * o; side.forEach(s => { s.gl.rotation.z = s.il.rotation.z = -s.k * a; s.jw.position.set(s.k * (GP + LK * Math.sin(a)), GY + LK * Math.cos(a), ZJ); }); };
const tip = new T.Object3D(); tip.position.set(0, TIP, ZJ - .012); grip.add(tip); grip.position.z = -(ZJ - .012);
CG.bake(body); body.children.forEach(o => { if (!o.isMesh) return; o.geometry.computeBoundingSphere(); if (o.geometry.attributes.position.count < 1500) o.castShadow = false; });
/* servo leads and the USB tether follow the moving parts */
const lead1 = K9.lead(['#6b3410', '#c0261c', '#e58a1c']), lead2 = K9.lead(['#6b3410', '#c0261c', '#e58a1c']), usb = K9.lead(['#dcdcd8'], .024, 60); scene.add(lead1, lead2, usb);
const wp = (o, x, y, z) => o.localToWorld(new T.Vector3(x, y, z));
const cables = () => { const a = wp(grip, -.1, .1, -.24), d = wp(waist, .1, .5, -.32), m = a.clone().lerp(d, .5), out = wp(robot, 1, 0, 0).sub(wp(robot, 0, 0, 0)); m.addScaledVector(out, .1); const sd = wp(robot, 0, 0, -1).sub(wp(robot, 0, 0, 0)); m.addScaledVector(sd, .34); m.y -= .1;
  lead1.set([a, a.clone().addScaledVector(sd, .14), m, d.clone().addScaledVector(sd, .1), d, wp(robot, .3, .9, -.28), wp(robot, .1, .74, .2), wp(robot, .3, .74, .56)]);
  const e = wp(shoulder, -.06, L1 - .1, .5), f = wp(robot, .42, .74, .62), n = e.clone().lerp(f, .5); n.addScaledVector(sd, -.3); n.addScaledVector(out, -.12); lead2.set([e, e.clone().addScaledVector(sd, -.13), n, f]);
  const p0 = wp(robot, -.9, ry + .155, .42), p1 = wp(robot, -1.32, ry + .1, .45), p2 = wp(robot, -1.75, .035, .5), q = wp(lap, -1.9, .1, -.3), q1 = wp(lap, -2.5, .035, .4); const mid = p2.clone().lerp(q1, .5); mid.y = .035; mid.x -= .5; mid.z += .5; usb.set([p0, p1, p2, mid, q1, q]); };
/* soft contact shade where the light cannot reach, under the deck */
const shade = new T.Mesh(new T.PlaneGeometry(3.6, 3), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: .5, map: CG.canvasTex(128, 128, (x, w, h) => { const g = x.createRadialGradient(64, 64, 8, 64, 64, 62); g.addColorStop(0, 'rgba(20,16,12,.95)'); g.addColorStop(.55, 'rgba(20,16,12,.55)'); g.addColorStop(1, 'rgba(20,16,12,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }) })); shade.rotation.x = -Math.PI / 2; shade.position.y = .006; robot.add(shade);

/* ---------- workspace objects (8-class dataset style) ---------- */
const objects = new T.Group(); scene.add(objects);
const RED = new T.Vector3(3.4, 0, .9), BINP = new T.Vector3(3.3, 0, -2.4);
const redCube = box(.22, .22, .22, M('#e53935', { roughness: .45 }), RED.x, .11, RED.z); objects.add(redCube);
const bin = G(box(.9, .05, .7, M('#1e5bd8'), 0, .025, 0), box(.9, .35, .05, M('#1e5bd8'), 0, .18, .33), box(.9, .35, .05, M('#1e5bd8'), 0, .18, -.33), box(.05, .35, .7, M('#1e5bd8'), .43, .18, 0), box(.05, .35, .7, M('#1e5bd8'), -.43, .18, 0));
bin.position.copy(BINP); objects.add(bin);
const ball = mesh(new T.SphereGeometry(.13, 32, 20), M('#f9c80e', { roughness: .4 }), 3.7, .13, 2.5); objects.add(ball);
const pyr = mesh(new T.ConeGeometry(.16, .26, 4), M('#43a047'), 4.2, .13, .2); objects.add(pyr);
const boxO = box(.4, .22, .3, M('#ff7a1a'), 4.4, .11, 1.8); objects.add(boxO);
const star = box(.2, .2, .2, M('#fdd835'), 4.0, .1, -.9); objects.add(star);
const targets = [[redCube, 'Square Cube', '#ff6f59', .3], [bin, 'Container', '#c6f36b', .5], [ball, 'Ball', '#c6f36b', .25], [pyr, 'Pyramid Cube', '#c6f36b', .3], [boxO, 'Box', '#c6f36b', .4], [star, 'Star Cube', '#c6f36b', .28]];

/* label sprites + 3D detection boxes */
function tag(text, fg = '#00342d', bg = '#c6f36b') {
  const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = '600 34px Inter, sans-serif';
  const w = Math.ceil(x.measureText(text).width) + 30, h = 54; c.width = w; c.height = h;
  x.font = '600 34px Inter, sans-serif'; x.fillStyle = bg; x.beginPath(); x.roundRect ? x.roundRect(0, 0, w, h, 10) : x.rect(0, 0, w, h); x.fill();
  x.fillStyle = fg; x.textBaseline = 'middle'; x.fillText(text, 15, h / 2 + 2);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(w * .0034, h * .0034, 1); s.renderOrder = 20; return s;
}
const dets = targets.map(([o, n, c, s]) => {
  const bb3 = new T.Box3().setFromObject(o), size = bb3.getSize(new T.Vector3()).addScalar(.08), ctr = bb3.getCenter(new T.Vector3());
  const e = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(size.x, size.y, size.z)), new T.LineBasicMaterial({ color: lin(c), transparent: true, depthTest: false }));
  e.position.copy(ctr); e.renderOrder = 19; const l = tag(n, '#00342d', c); l.position.set(ctr.x, bb3.max.y + .22, ctr.z);
  scene.add(e, l); return { e, l, o };
});
const scanRing = new T.Mesh(new T.RingGeometry(.2, .26, 64), new T.MeshBasicMaterial({ color: lin('#c6f36b'), transparent: true, side: T.DoubleSide, depthWrite: false }));
scanRing.rotation.x = -Math.PI / 2; scanRing.position.y = .01; scene.add(scanRing);
const frustum = new T.Mesh(new T.ConeGeometry(1.6, 3.4, 4, 1, true), new T.MeshBasicMaterial({ color: lin('#c6f36b'), transparent: true, opacity: .08, side: T.DoubleSide, depthWrite: false }));
frustum.rotation.z = Math.PI / 2; frustum.rotation.y = Math.PI / 4; scene.add(frustum);

/* ---------- physics: cube release into the bin (cannon.js) ---------- */
const PW = CG.world();
let cubeB = null, simT = null;
if (PW) { CG.sBox(PW, 40, .2, 40, 0, -.1, 0);
  [[.9, .05, .7, 0, .025, 0], [.9, .35, .05, 0, .18, .33], [.9, .35, .05, 0, .18, -.33], [.05, .35, .7, .43, .18, 0], [.05, .35, .7, -.43, .18, 0]].forEach(([w, h, d, x, y, z]) => CG.sBox(PW, w, h, d, BINP.x + x, y, BINP.z + z));
  cubeB = CG.sBox(PW, .22, .22, .22, 0, -5, 0, .3); cubeB.allowSleep = false; }
const RELEASE = 31.02, relP = new T.Vector3(), relQ = new T.Quaternion();
function physAt(t) { if (!cubeB) return false; if (t < RELEASE) { simT = null; return false; }
  if (simT === null || t < simT - 1e-3 || t - simT > .25) { cubeB.position.set(relP.x, relP.y, relP.z); cubeB.velocity.set(0, 0, 0); cubeB.angularVelocity.set(.35, .1, -.5); cubeB.quaternion.set(relQ.x, relQ.y, relQ.z, relQ.w); simT = RELEASE; }
  while (simT < t) { PW.step(1 / 120); simT += 1 / 120; }
  CG.sync(redCube, cubeB); return true; }
/* chassis + arm follow-through springs */
const spr = { p: 0, pv: 0, s: 0, sv: 0, lx: null, lv: 0, lt: null };

/* ---------- arm poses [waistYaw, shoulder, elbow, wristPitch, wristRoll, gripOpen] ---------- */
const P = { home: [0, -.25, 1.15, .75, 0, .25] };
const applyPose = p => { waist.rotation.y = p[0]; shoulder.rotation.z = -p[1]; elbow.rotation.z = -p[2]; wristP.rotation.z = -p[3]; wristR.rotation.y = p[4];
  setGrip(p[5]); };
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/* the arm faces +x (robot forward), so pivots rotate about z */
armRoot.rotation.y = 0;

/* ---------- timeline (seconds) ---------- */
const DUR = 36;
const CH = [
  { t: 0, n: 'Command', s: '1 · Bilingual voice command', c: 'User speaks a Bengali-English code-switched command.' },
  { t: 4.5, n: 'Google ASR', s: '2 · Speech recognition', c: 'Google ASR turns the speech into text, in Bengali and English.' },
  { t: 8, n: 'MuRIL NLU', s: '3 · Intent and colour slots', c: 'MuRIL classifies the intent. Rule-based post-processing then reads the object and target colours.' },
  { t: 11.5, n: 'YOLOv11m + MiDaS', s: '4 · Detect + estimate depth', c: 'YOLOv11m finds the red object in the webcam image. MiDaS v3.1 then estimates its depth.' },
  { t: 15.5, n: 'ESP32', s: '5 · Serial command to ESP32', c: 'Language and vision are fused into one command. The laptop sends it over USB; the ESP32 drives the motors and servos.' },
  { t: 18, n: 'Navigate', s: '6 · Navigate to the object', c: 'Four DC motors drive the mobile base toward the detected object.' },
  { t: 22, n: 'Grasp', s: '7 · Grasp with the gear-driven gripper', c: 'The 5-DoF arm aligns; one servo turns the gears and the jaws close symmetrically.' },
  { t: 26.5, n: 'Place', s: '8 · Place in the container', c: 'The base turns to the blue container and the arm releases the cube.' },
  { t: 31.5, n: 'Home', s: '9 · Return home', c: 'The robot returns to standby, ready for the next command.' },
];
const seg = (t, a, b) => CG.clamp01((t - a) / (b - a));
const E = CG.ease;
/* geometric inverse kinematics of the shoulder-elbow-wrist chain (law of cosines, as in thesis eq. 4.2 to 4.4), gripper pointing down */
const HS = .632 + .53 + SH;
const ik = (x, y, o = 1) => { const dx = x - AX, dy = y + L3 - HS, D = Math.min(L1 + L2 - 1e-3, Math.hypot(dx, dy)), e = Math.acos((D * D - L1 * L1 - L2 * L2) / (2 * L1 * L2)), sh = Math.atan2(dx, dy) - Math.atan2(L2 * Math.sin(e), L1 + L2 * Math.cos(e)); return [0, sh, e, Math.PI - sh - e, 0, o]; };
const GX = 1.58, OX = 1.74, CUBE = .115;
P.ready = [0, -.1, 1.45, Math.PI - 1.35 - .25, 0, 1]; P.lift = [0, -.15, 1.5, Math.PI - 1.35, 0, 0];
const HOME = new T.Vector3(0, 0, 0), NEAR_RED = new T.Vector3(RED.x - GX, 0, RED.z), NEAR_BIN = new T.Vector3(BINP.x - OX, 0, BINP.z), PRE_BIN = NEAR_BIN.clone().add(new T.Vector3(-.6, 0, 0)), BACK = NEAR_BIN.clone().add(new T.Vector3(-1.0, 0, 0));
const yawTo = (from, to) => Math.atan2(-(to.z - from.z), to.x - from.x);
const angLerp = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
/* drive: turn toward goal, travel, turn back to face +x */
function drive(t, t0, t1, A, B, y0 = 0) {
  const d = t1 - t0, yt = yawTo(A, B), k1 = E(seg(t, t0, t0 + d * .2)), k2 = E(seg(t, t0 + d * .2, t0 + d * .8)), k3 = E(seg(t, t0 + d * .8, t1));
  const pos = new T.Vector3().lerpVectors(A, B, k2);
  const yaw = t < t0 + d * .8 ? angLerp(y0, yt, k1) : angLerp(yt, 0, k3);
  return { pos, yaw, travel: k2 * A.distanceTo(B) };
}
let held = false;
const D1 = HOME.distanceTo(NEAR_RED), D2 = NEAR_RED.distanceTo(PRE_BIN);
/* pick: over the object -> straight down -> close -> straight up -> carry. The jaws only move while the base is still. */
function robotAt(t) {
  let pos = HOME.clone(), yaw = 0, pose = P.home, roll = 0; const k = (a, b) => E(seg(t, a, b));
  if (t < 18) pose = mix(P.home, P.ready, k(15.6, 17.6));
  else if (t < 22) { const r = drive(t, 18, 22, HOME, NEAR_RED); pos = r.pos; yaw = r.yaw; roll = r.travel; pose = P.ready; }
  else if (t < 26.5) { pos.copy(NEAR_RED); roll = D1;
    pose = t < 22.9 ? mix(P.ready, ik(GX, .62), k(22, 22.9)) : t < 23.65 ? ik(GX, .62 + (CUBE - .62) * k(22.9, 23.65)) : t < 24.6 ? ik(GX, CUBE, 1 - k(23.7, 24.35)) : t < 25.4 ? ik(GX, CUBE + (.62 - CUBE) * k(24.6, 25.4), 0) : mix(ik(GX, .62, 0), P.lift, k(25.4, 26.4)); }
  else if (t < 29.1) { const r = drive(t, 26.5, 29.1, NEAR_RED, PRE_BIN); pos = r.pos; yaw = r.yaw; roll = D1 + r.travel; pose = P.lift; }
  else if (t < 31.8) { const f = k(29.1, 29.8); pos.lerpVectors(PRE_BIN, NEAR_BIN, f); roll = D1 + D2 + .6 * f;
    pose = t < 30.7 ? mix(P.lift, ik(OX, .66, 0), k(29.6, 30.7)) : t < 31.4 ? ik(OX, .66, k(31.0, 31.35)) : mix(ik(OX, .66), P.home, k(31.4, 33)); }
  else { pose = mix(ik(OX, .66), P.home, k(31.4, 33)); const b = D1 + D2 + .6;
    if (t < 33.2) { const f = k(31.8, 33.2); pos.lerpVectors(NEAR_BIN, BACK, f); roll = b - f; } else { const r = drive(t, 33.2, 36, BACK, HOME); pos = r.pos; yaw = r.yaw; roll = b - 1 + r.travel; } }
  return { pos, yaw, pose, spin: roll / .34, turn: yaw * .98 / .34 };
}
{ const r = robotAt(RELEASE); robot.position.copy(r.pos); robot.rotation.y = r.yaw; applyPose(r.pose); robot.updateMatrixWorld(true); tip.getWorldPosition(relP); }
const relRot = (() => { const r = robotAt(24.5), q = new T.Quaternion(); robot.position.copy(r.pos); robot.rotation.y = 0; applyPose(r.pose); robot.updateMatrixWorld(true); tip.getWorldQuaternion(q); return q.invert(); })();
{ const r = robotAt(RELEASE); robot.position.copy(r.pos); robot.rotation.y = r.yaw; applyPose(r.pose); robot.updateMatrixWorld(true); tip.getWorldQuaternion(relQ).multiply(relRot); }
/* when the arm faces the bin the robot is side-on; arm waist turns toward it */
/* camera rig: [time, camPos, lookAt] keyframes, Catmull-Rom smoothed */
const K = [
  [0, [-5, 4.5, 7.5], [1.2, .8, 0]], [4.5, [-3.4, 3.2, 5.2], [-.3, 1.3, 0]], [8, [-1.4, 3.3, 5.0], [0, 1.3, 0]],
  [11.5, [-2.8, 3.6, 3.4], [3.2, .3, .6]], [15.5, [2.4, 2.7, 3.8], [.4, .8, .3]], [18, [-4, 4.6, 6.6], [1.5, .6, .4]],
  [22, [.4, 3.0, 5.0], [2.6, .9, .8]], [24.7, [2.0, 2.3, 5.0], [3.0, .55, .8]], [26.5, [5.4, 3.8, 3.2], [2.4, .9, -.8]], [30.4, [5.6, 3.0, .6], [2.7, .6, -2.1]], [31.5, [3.8, 4.8, -6.8], [2, .7, -1.6]], [36, [-5, 4.5, 7.5], [1.2, .8, 0]]
];
const camPts = new T.CatmullRomCurve3(K.map(k => new T.Vector3(...k[1]))), lookPts = new T.CatmullRomCurve3(K.map(k => new T.Vector3(...k[2])));
const kTimes = K.map(k => k[0]);
const curveU = t => { let i = 0; while (i < kTimes.length - 2 && t > kTimes[i + 1]) i++; const a = kTimes[i], b = kTimes[i + 1]; return (i + E(seg(t, a, b))) / (kTimes.length - 1); };

/* ---------- camera + composer ---------- */
const cam = new T.PerspectiveCamera(34, 16 / 9, .05, 80);
const stage = host.querySelector('.fstage');
stage.prepend(renderer.domElement);
const comp = CG.composer(renderer, scene, cam, stage.clientWidth || 960, stage.clientHeight || 540, { strength: .35, radius: .4, threshold: .97 });
let bokeh = null;
if (comp && T.BokehPass && (stage.clientWidth || 960) > 700) { bokeh = new T.BokehPass(scene, cam, { focus: 6, aperture: .0016, maxblur: .006, width: stage.clientWidth, height: stage.clientHeight }); comp.insertPass(bokeh, 1); }
const fin = comp && CG.finishPass(1); if (fin) comp.addPass(fin);
const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); comp && comp.setSize(w, h); };
resize(); new ResizeObserver(resize).observe(stage);

/* ---------- HUD ---------- */
const $ = s => host.querySelector(s);
const hud = { step: $('#fStep'), cap: $('#fCap'), say: $('#fSay'), nlu: $('#fNlu'), ser: $('#fSer'), wave: $('#fWave'), bar: $('#fBar'), play: $('#fPlay'), chips: $('#fChips') };
const cap2 = host.querySelector('#fCap2');
const SAY = 'লাল cube টা তুলে blue container এ রাখো';
hud.chips.innerHTML = CH.map((c, i) => `<button type="button" data-i="${i}">${c.n}</button>`).join('');
hud.wave.innerHTML = '<i></i>'.repeat(28);
const bars = [...hud.wave.children];

/* laptop screen: shows which module is running now, on the host side of the USB cable */
let scrKey = '';
function screen(t) { const st = t < 4.5 ? 0 : t < 8 ? 1 : t < 11.5 ? 2 : t < 13.6 ? 3 : t < 15.5 ? 4 : t < 18 ? 5 : 6, key = String(st); if (key === scrKey) return; scrKey = key; const x = lapC.getContext('2d'), W = lapC.width, H = lapC.height;
  x.fillStyle = '#0f1614'; x.fillRect(0, 0, W, H); x.fillStyle = '#1b2623'; x.fillRect(0, 0, W, 44); x.fillStyle = '#d6e4dc'; x.font = '600 24px Inter, sans-serif'; x.fillText('Host laptop', 22, 31);
  ['Microphone', 'Google ASR', 'MuRIL + colour rules', 'YOLOv11m', 'MiDaS v3.1', 'Fusion → USB serial'].forEach((n, i) => { const y = 66 + i * 62, on = i === st; x.fillStyle = on ? '#c6f36b' : i < st ? '#24443a' : '#18211f'; x.fillRect(22, y, 350, 48); x.fillStyle = on ? '#00342d' : '#cfe0d6'; x.font = `${on ? 700 : 500} 25px Inter, sans-serif`; x.fillText(n, 40, y + 33); });
  const depth = st === 4, ox = 400, oy = 66; if (depth) { const g = x.createLinearGradient(0, oy, 0, oy + 270); g.addColorStop(0, '#1b0c41'); g.addColorStop(.5, '#a52c60'); g.addColorStop(1, '#fcb519'); x.fillStyle = g; } else x.fillStyle = st >= 3 ? '#b9b2a6' : '#18211f'; x.fillRect(ox, oy, 346, 270);
  if (st >= 3) [[150, 130, 30, '#e53935', '#fb8d3c'], [270, 90, 34, '#ff7a1a', '#c43c4e'], [60, 80, 60, '#1e5bd8', '#8f2469']].forEach(([a, b, s, c, d], i) => { x.fillStyle = depth ? d : c; x.fillRect(ox + a, oy + b, s, s * .8); if (!depth) { x.strokeStyle = i ? '#c6f36b' : '#ff6f59'; x.lineWidth = 4; x.strokeRect(ox + a - 6, oy + b - 6, s + 12, s * .8 + 12); } });
  x.fillStyle = '#b4d2c4'; x.font = '500 21px Inter, sans-serif'; x.fillText(st < 3 ? 'camera idle' : depth ? 'relative depth map' : 'webcam detections', ox, oy + 302); lapT.needsUpdate = true; }

function frame(t) {
  const r = robotAt(t);
  robot.position.copy(r.pos); robot.rotation.y = r.yaw;
  applyPose(r.pose);
  { const fwd = new T.Vector3(Math.cos(r.yaw), 0, -Math.sin(r.yaw)), sx = r.pos.dot(fwd);
    if (spr.lt === null || Math.abs(t - spr.lt) > .2) { spr.lx = r.pos.clone(); spr.lv = 0; spr.lt = t; spr.p = spr.pv = spr.s = spr.sv = 0; }
    const dt = Math.max(1e-3, t - spr.lt), vel = r.pos.clone().sub(spr.lx).dot(fwd) / dt, acc = (vel - spr.lv) / dt;
    if (t !== spr.lt) { const a = Math.max(-6, Math.min(6, acc));
      spr.pv += (-60 * spr.p - 7 * spr.pv - a * .012) * dt; spr.p += spr.pv * dt;
      spr.sv += (-90 * spr.s - 5 * spr.sv - a * .03) * dt; spr.s += spr.sv * dt; spr.lv = vel; }
    spr.lx.copy(r.pos); spr.lt = t;
    robot.rotation.z = spr.p; wristP.rotation.z += spr.s; elbow.rotation.z += spr.s * .4; }
  wheels.forEach((w, i) => w.rotation.z = -(r.spin + (i % 2 ? -1 : 1) * r.turn)); // skid steer: sides turn opposite ways
  // arm faces the bin while placing (waist yaw), otherwise forward
  robot.updateMatrixWorld(true);
  // cube: on floor -> follows gripper tip -> dropped into bin
  const tipW = tip.getWorldPosition(new T.Vector3());
  held = t >= 24.35 && t < RELEASE;
  if (held) { redCube.position.copy(tipW); tip.getWorldQuaternion(redCube.quaternion).multiply(relRot); }
  else if (t >= RELEASE) { if (!physAt(t)) redCube.position.set(BINP.x, .16, BINP.z); }
  else { physAt(t); redCube.position.set(RED.x, .11, RED.z); redCube.rotation.set(0, 0, 0); }
  cables(); screen(t);
  // vision overlays
  const vis = seg(t, 11.6, 12.4) * (1 - seg(t, 17.5, 18.2));
  dets.forEach((d, i) => { const on = CG.clamp01((t - 11.8 - i * .25) * 3) * (1 - seg(t, 17.5, 18.2)); d.e.material.opacity = on; d.l.material.opacity = on; d.e.visible = d.l.visible = on > .01; });
  const camW = robot.localToWorld(new T.Vector3(.8, 1.13, -.5));
  frustum.position.copy(camW).add(new T.Vector3(1.7, -.3, .25)); frustum.material.opacity = .08 * vis; frustum.visible = vis > .01;
  const sk = ((t - 12) % 1.6) / 1.6; scanRing.position.set(RED.x, .01, RED.z); scanRing.scale.setScalar(1 + sk * 5); scanRing.material.opacity = vis * (1 - sk) * .9; scanRing.visible = vis > .01;
  led.material.emissiveIntensity = t > 15.6 && t < 17 ? (Math.sin(t * 20) > 0 ? 4 : .6) : 2.2;
  camDot.material.emissiveIntensity = vis > .1 ? 3 : .8;
  // camera
  const u = curveU(t % DUR), lk = lookPts.getPoint(u); cam.position.copy(camPts.getPoint(u)); cam.lookAt(lk);
  if (bokeh) bokeh.uniforms.focus.value = cam.position.distanceTo(lk);
  if (fin) fin.onTick(t);
  // HUD
  let ci = 0; CH.forEach((c, i) => { if (t >= c.t) ci = i; });
  hud.step.textContent = CH[ci].s; hud.cap.textContent = CH[ci].c; if (cap2.textContent !== CH[ci].c) cap2.textContent = CH[ci].c;
  [...hud.chips.children].forEach((b, i) => b.setAttribute('aria-current', i === ci ? 'step' : 'false'));
  const typed = Math.floor(SAY.length * seg(t, 1.2, 4.2)); hud.say.textContent = t < 1.2 ? '🎙 listening…' : '“' + SAY.slice(0, typed) + (typed < SAY.length ? '▌' : '') + '”';
  hud.say.dataset.on = t < 11.5 ? 1 : 0;
  bars.forEach((b, i) => { const a = t > .4 && t < 4.4 ? Math.abs(Math.sin(t * 9 + i * .7) * Math.sin(t * 3.1 + i)) : .05; b.style.transform = `scaleY(${.08 + a})`; });
  hud.wave.dataset.on = t < 5 ? 1 : 0;
  hud.nlu.dataset.on = t >= 8 && t < 15.5 ? 1 : 0;
  const nk = seg(t, 8.2, 10.4), vk = seg(t, 12, 14.8), dots = '…';
  hud.nlu.innerHTML = t < 11.5 ? `<b>MuRIL</b><span>intent</span><em>${nk > .2 ? 'pick_and_place' : dots}</em><b>Colour rules</b><span>object_color</span><em>${nk > .55 ? 'red' : dots}</em><span>target_color</span><em>${nk > .9 ? 'blue' : dots}</em>`
    : `<b>YOLOv11m</b><span>object</span><em>${vk > .15 ? 'red · Square Cube' : dots}</em><span>centre</span><em>${vk > .4 ? '(xc, yc)' : dots}</em><b>MiDaS v3.1</b><span>depth at centre</span><em>${vk > .65 ? 'relative' : dots}</em><span>distance</span><em>${vk > .9 ? 'scaled by reference' : dots}</em>`;
  const ack = t >= 34.4; hud.ser.dataset.on = (t >= 15.5 && t < 21) || ack ? 1 : 0;
  const sl = 'PICK_PLACE,red,blue\\n', sn = Math.floor(sl.length * seg(t, 15.6, 16.8));
  hud.ser.innerHTML = ack ? '<span>ESP32 → laptop, task complete</span><code>&lt; ACK\\n</code>' : `<span>USB serial · 115200 baud → ESP32</span><code>&gt; ${sl.slice(0, sn)}${sn < sl.length ? '▌' : ''}</code>`;
  hud.bar.style.width = (t / DUR * 100).toFixed(2) + '%';
  renderer.shadowMap.needsUpdate = true; comp ? comp.render() : renderer.render(scene, cam);
}

/* ---------- playback ---------- */
let t = RM ? 23 : 0, playing = !RM, inView = false, last = 0, raf = 0;
const adapt = CG.adaptive(renderer, pr => { if (comp) comp.setPixelRatio(pr); resize(); });
const tick = now => { const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; adapt(dt); if (playing) t = (t + dt) % DUR; frame(t); raf = inView && playing ? requestAnimationFrame(tick) : 0; };
const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
const setPlay = p => { playing = p; hud.play.textContent = p ? 'Pause' : 'Play'; hud.play.setAttribute('aria-pressed', p); if (p) kick(); else frame(t); };
hud.play.addEventListener('click', () => setPlay(!playing));
hud.chips.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; t = CH[+b.dataset.i].t + .01; frame(t); if (playing) kick(); });
$('#fTrack').addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(); t = CG.clamp01((e.clientX - r.left) / r.width) * DUR; frame(t); if (playing) kick(); });
new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView) { frame(t); if (playing) kick(); } }, { threshold: .15 }).observe(stage);
setPlay(playing); frame(t);
host.classList.add('ready');
}
}
}
