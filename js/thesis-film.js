/* CGI reconstruction of the BengaliRoboNLP thesis pipeline (three.js r128).
   Built from the thesis: 5-DoF PLA arm on a plywood 4-wheel base, gear-driven gripper,
   webcam, ESP32 + L298N, LiPo; Google ASR -> MuRIL -> YOLOv11m + MiDaS -> serial -> ESP32. */
{
const T = window.THREE, CG = window.CG;
const host = document.getElementById('film');
if (host && T && CG) {
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lin = c => new T.Color(c).convertSRGBToLinear();
const M = (c, o = {}) => { const m = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .5, metalness: .05, envMapIntensity: .55 }, o)); m.color.convertSRGBToLinear(); if (o.emissive) m.emissive.convertSRGBToLinear(); return m; };
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const box = (w, h, d, m, x, y, z) => mesh(CG.rbox(w, h, d), m, x, y, z);
const cyl = (rt, rb, h, m, x, y, z, s = 32) => mesh(new T.CylinderGeometry(rt, rb, h, s), m, x, y, z);
const G = (...a) => { const g = new T.Group(); a.forEach(o => o && g.add(o)); return g; };

/* ---------- materials ---------- */
const PLA = M('#8f9499', { roughness: .62 }), SERVO = M('#151515', { roughness: .35, metalness: .2 }), RUB = M('#121212', { roughness: .92 });
const BLUE = M('#1f4fd1', { roughness: .45 }), GEAR = M('#8e1b1b', { roughness: .4 }), WOOD = M('#ffffff', { map: CG.wood([1, 1]), roughness: .8 });
const BRASS = M('#c9a227', { metalness: .9, roughness: .3 });

/* ---------- scene ---------- */
const scene = new T.Scene();
scene.background = lin('#8f8a82'); scene.fog = new T.Fog(lin('#8f8a82').getHex(), 12, 30);
let renderer;
try { renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }
if (renderer) {
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .82;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
const env = CG.env(renderer); if (env) scene.environment = env;
scene.add(new T.HemisphereLight(0xffffff, 0x8a7f70, .22));
const key = new T.DirectionalLight(0xfff3e0, 1.15); key.position.set(4, 8, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004;
key.shadow.radius = 5; Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 25 }); scene.add(key);
const fill = new T.DirectionalLight(0xdbe8ff, .3); fill.position.set(-6, 4, -3); scene.add(fill);

const floor = new T.Mesh(new T.PlaneGeometry(40, 40), M('#bdb7ad', { map: CG.tiles([20, 20]), roughness: .4, metalness: 0 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

/* ---------- robot ---------- */
const robot = new T.Group(); scene.add(robot);
const chassis = box(2.4, .1, 1.7, WOOD, 0, .5, 0); robot.add(chassis);
const deck2 = box(1.0, .08, 1.0, WOOD, -.6, .59, 0); robot.add(deck2);
// motors + wheels
const wheels = [];
for (const [x, z] of [[.85, .98], [.85, -.98], [-.85, .98], [-.85, -.98]]) {
  robot.add(box(.4, .2, .22, M('#f2c230', { roughness: .5 }), x, .36, z * .72));
  const w = new T.Group(); w.position.set(x, .34, z);
  const tire = cyl(.34, .34, .26, RUB); tire.rotation.x = Math.PI / 2; w.add(tire);
  for (let i = 0; i < 22; i++) { const tr = box(.06, .022, .27, RUB); const a = i / 22 * Math.PI * 2; tr.position.set(Math.cos(a) * .34, Math.sin(a) * .34, 0); tr.rotation.z = a; w.add(tr); }
  const rim = cyl(.2, .2, .27, M('#2a2a2a', { metalness: .4, roughness: .4 })); rim.rotation.x = Math.PI / 2; w.add(rim);
  robot.add(w); wheels.push(w);
}
// electronics: LiPo, breadboard + ESP32, L298N x2
const lipo = box(.75, .16, .36, M('#e8eaed', { roughness: .4 }), -.6, .71, -.25); robot.add(lipo);
robot.add(box(.62, .165, .12, M('#1565c0', { roughness: .4 }), -.6, .71, -.25));
const bb = box(.7, .05, .4, M('#f1f1ef', { roughness: .7 }), -.6, .66, .25); robot.add(bb);
const esp = box(.42, .04, .2, M('#0f2f6b', { roughness: .4 }), -.6, .71, .25); robot.add(esp);
robot.add(box(.13, .03, .11, M('#9aa3ad', { metalness: .8, roughness: .25 }), -.53, .74, .25));
const led = new T.Mesh(new T.SphereGeometry(.025, 12, 8), M('#7CFF6B', { emissive: '#7CFF6B', emissiveIntensity: 3 })); led.position.set(-.83, .75, .3); robot.add(led);
for (const z of [-.45, .45]) { robot.add(box(.3, .04, .3, M('#c62828'), .85, .57, z)); robot.add(box(.13, .14, .1, M('#151515', { metalness: .3 }), .85, .66, z)); }
// wires
const tube = (pts, c, r = .015) => { const cu = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))); const m = new T.Mesh(new T.TubeGeometry(cu, 48, r, 6), M(c, { roughness: .6 })); m.castShadow = true; return m; };
robot.add(tube([[-.5, .74, .2], [-.1, .9, .15], [.15, 1.1, .12], [.2, 1.3, .1]], '#e2731c'), tube([[-.6, .74, .35], [.2, .8, .5], [.85, .7, .45]], '#d32f2f'), tube([[-.6, .8, -.25], [-.4, .9, 0], [-.6, .74, .2]], '#222'), tube([[-.55, .74, .3], [.4, .8, -.4], [.85, .7, -.45]], '#d32f2f', .012));
// webcam on mount (front-left of arm base)
const camMount = G(cyl(.03, .03, .45, M('#333'), 0, .22, 0), box(.32, .14, .16, M('#cfd2d6', { roughness: .4 }), 0, .5, 0));
const lens = cyl(.06, .06, .05, M('#0a0a0a', { metalness: .5, roughness: .1 })); lens.rotation.x = Math.PI / 2; lens.position.set(0, .5, .09); camMount.add(lens);
const camDot = new T.Mesh(new T.SphereGeometry(.012), M('#ff3b30', { emissive: '#ff3b30', emissiveIntensity: 3 })); camDot.position.set(.11, .55, .085); camMount.add(camDot);
camMount.position.set(.75, .55, .55); camMount.rotation.y = Math.PI / 2; robot.add(camMount);

/* arm: base cone (waist yaw) -> shoulder -> upper link -> elbow -> forearm -> wrist pitch -> wrist roll -> gripper */
const armRoot = new T.Group(); armRoot.position.set(.25, .55, 0); robot.add(armRoot);
armRoot.add(cyl(.22, .38, .6, PLA, 0, .3, 0, 40));
const waist = new T.Group(); waist.position.y = .6; armRoot.add(waist);
waist.add(cyl(.2, .22, .12, PLA, 0, .06, 0, 40), box(.22, .34, .4, SERVO, 0, .27, 0));
const shoulder = new T.Group(); shoulder.position.y = .38; waist.add(shoulder);
shoulder.add(box(.16, .9, .2, PLA, 0, .45, 0), cyl(.14, .14, .26, PLA, 0, 0, 0).rotateX(Math.PI / 2));
const elbow = new T.Group(); elbow.position.y = .9; shoulder.add(elbow);
elbow.add(box(.2, .26, .34, SERVO, 0, 0, 0), box(.14, .85, .17, PLA, 0, .45, 0));
const wristP = new T.Group(); wristP.position.y = .86; elbow.add(wristP);
wristP.add(box(.18, .2, .26, SERVO, 0, .05, 0), box(.12, .26, .14, PLA, 0, .22, 0));
const wristR = new T.Group(); wristR.position.y = .36; wristP.add(wristR);
// gear-driven parallel gripper (blue jaws, red drive gears, single servo)
const grip = new T.Group(); wristR.add(grip);
grip.add(box(.32, .05, .2, BLUE, 0, 0, 0), box(.14, .12, .12, SERVO, 0, -.06, -.02));
const gearGeo = CG.gearGeo(12, .06, .035, .016);
const gL = mesh(gearGeo, GEAR, -.07, .06, .06), gR = mesh(gearGeo, GEAR, .07, .06, .06); grip.add(gL, gR);
const jawL = new T.Group(), jawR = new T.Group(); jawL.position.set(-.07, .06, 0); jawR.position.set(.07, .06, 0); grip.add(jawL, jawR);
const jaw = s => G(box(.04, .26, .05, BLUE, s * .02, .13, 0), box(.05, .1, .07, BLUE, s * .035, .28, 0));
jawL.add(jaw(-1)); jawR.add(jaw(1));
const tip = new T.Object3D(); tip.position.y = .3; grip.add(tip);

/* ---------- workspace objects (8-class dataset style) ---------- */
const objects = new T.Group(); scene.add(objects);
const RED = new T.Vector3(3.4, 0, .9), BINP = new T.Vector3(3.3, 0, -2.4);
const redCube = box(.22, .22, .22, M('#e53935', { roughness: .45 }), RED.x, .11, RED.z); objects.add(redCube);
const bin = G(box(.9, .05, .7, M('#1e5bd8'), 0, .025, 0), box(.9, .35, .05, M('#1e5bd8'), 0, .18, .33), box(.9, .35, .05, M('#1e5bd8'), 0, .18, -.33), box(.05, .35, .7, M('#1e5bd8'), .43, .18, 0), box(.05, .35, .7, M('#1e5bd8'), -.43, .18, 0));
bin.position.copy(BINP); objects.add(bin);
const ball = mesh(new T.SphereGeometry(.13, 32, 20), M('#f9c80e', { roughness: .4 }), 2.6, .13, 1.9); objects.add(ball);
const pyr = mesh(new T.ConeGeometry(.16, .26, 4), M('#43a047'), 4.2, .13, .2); objects.add(pyr);
const boxO = box(.4, .22, .3, M('#ff7a1a'), 4.4, .11, 1.8); objects.add(boxO);
const star = box(.2, .2, .2, M('#fdd835'), 2.3, .1, -.6); objects.add(star);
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
const RELEASE = 31.1;
function physAt(t) { if (!cubeB) return false; if (t < RELEASE) { simT = null; return false; }
  if (simT === null || t < simT - 1e-3 || t - simT > .25) { cubeB.position.set(BINP.x + .03, .63, BINP.z - .02); cubeB.velocity.set(.15, -.2, .05); cubeB.angularVelocity.set(1.2, .6, -.9); cubeB.quaternion.set(0, 0, 0, 1); simT = RELEASE; }
  while (simT < t) { PW.step(1 / 120); simT += 1 / 120; }
  CG.sync(redCube, cubeB); return true; }
/* chassis + arm follow-through springs */
const spr = { p: 0, pv: 0, s: 0, sv: 0, lx: null, lv: 0, lt: null };

/* ---------- arm poses [waistYaw, shoulder, elbow, wristPitch, wristRoll, gripOpen] ---------- */
const P = {
  home: [0, -.1, .55, .9, 0, .2],
  ready: [0, .15, .7, .8, 0, 1],
  reach: [0, .62, 1.05, 1.0, 0, 1],
  grasp: [0, .62, 1.05, 1.0, 0, 0],
  lift: [0, .2, .75, .8, 0, 0],
  over: [0, .5, .75, .9, 0, 0],
  drop: [0, .5, .75, .9, 0, 1],
};
const applyPose = p => { waist.rotation.y = p[0]; shoulder.rotation.z = -p[1]; elbow.rotation.z = -p[2]; wristP.rotation.z = -p[3]; wristR.rotation.y = p[4];
  const o = p[5]; jawL.position.x = -.07 - o * .05; jawR.position.x = .07 + o * .05; gL.rotation.z = o * 2.2; gR.rotation.z = -o * 2.2; };
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/* the arm faces +x (robot forward), so pivots rotate about z */
armRoot.rotation.y = 0;

/* ---------- timeline (seconds) ---------- */
const DUR = 36;
const CH = [
  { t: 0, n: 'Command', s: '1 · Bilingual voice command', c: 'User speaks a Bengali-English code-switched command.' },
  { t: 4.5, n: 'Google ASR', s: '2 · Speech recognition', c: 'Google ASR turns the speech into text, in Bengali and English.' },
  { t: 8, n: 'MuRIL NLU', s: '3 · Intent + slots (MuRIL)', c: 'MuRIL classifies the intent and fills the object and target slots.' },
  { t: 11.5, n: 'YOLOv11m + MiDaS', s: '4 · Detect + estimate depth', c: 'YOLOv11m finds the objects; MiDaS estimates depth to place the target in 3D.' },
  { t: 15.5, n: 'ESP32', s: '5 · Serial command to ESP32', c: 'The laptop sends a serial command; the ESP32 drives the L298N motors and servos.' },
  { t: 18, n: 'Navigate', s: '6 · Navigate to the object', c: 'Four DC motors drive the mobile base toward the detected object.' },
  { t: 22, n: 'Grasp', s: '7 · Grasp with the gear-driven gripper', c: 'The 5-DoF arm aligns; one servo turns the gears and the jaws close symmetrically.' },
  { t: 26.5, n: 'Place', s: '8 · Place in the container', c: 'The base turns to the blue container and the arm releases the cube.' },
  { t: 31.5, n: 'Home', s: '9 · Return home', c: 'The robot returns to standby, ready for the next command.' },
];
const seg = (t, a, b) => CG.clamp01((t - a) / (b - a));
const E = CG.ease;
/* solve arm poses so the gripper tip really reaches the cube and the container (gripper pointing down) */
const _v = new T.Vector3();
function solve(targetY, minX) { let best = null;
  for (let sh = -.3; sh <= 1.7; sh += .01) for (let e = 0; e <= 2.2; e += .02) { applyPose([0, sh, e, Math.PI - sh - e, 0, 1]); robot.position.set(0, 0, 0); robot.rotation.y = 0; robot.updateMatrixWorld(true);
    tip.getWorldPosition(_v); const pen = Math.abs(_v.y - targetY) + Math.max(0, minX - _v.x) * 3 + Math.abs(_v.x - minX - .1) * .05; if (!best || pen < best.err) best = { sh, e, err: pen, x: _v.x, z: _v.z }; }
  return best; }
const gS = solve(.24, 1.55), oS = solve(.72, 1.6);
P.reach = [0, gS.sh, gS.e, Math.PI - gS.sh - gS.e, 0, 1]; P.grasp = [...P.reach.slice(0, 5), 0];
P.over = [0, oS.sh, oS.e, Math.PI - oS.sh - oS.e, 0, 0]; P.drop = [...P.over.slice(0, 5), 1];
P.lift = [0, .35, 1.0, Math.PI - .35 - 1.0 - .2, 0, 0]; P.ready = [0, .2, .9, Math.PI - .2 - .9 - .3, 0, 1];
const HOME = new T.Vector3(0, 0, 0), NEAR_RED = new T.Vector3(RED.x - gS.x, 0, RED.z - gS.z), NEAR_BIN = new T.Vector3(BINP.x - oS.x, 0, BINP.z - oS.z);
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
function robotAt(t) {
  let pos = HOME.clone(), yaw = 0, pose = P.home, roll = 0;
  if (t < 18) pose = mix(P.home, P.ready, E(seg(t, 15.6, 17.6)));
  else if (t < 22) { const r = drive(t, 18, 22, HOME, NEAR_RED); pos = r.pos; yaw = r.yaw; roll = r.travel; pose = P.ready; }
  else if (t < 26.5) { pos.copy(NEAR_RED); roll = HOME.distanceTo(NEAR_RED);
    pose = t < 23.6 ? mix(P.ready, P.reach, E(seg(t, 22, 23.6))) : t < 24.4 ? mix(P.reach, P.grasp, E(seg(t, 23.6, 24.4))) : mix(P.grasp, P.lift, E(seg(t, 24.6, 26.2))); }
  else if (t < 31.5) { const r = drive(t, 26.5, 29.6, NEAR_RED, NEAR_BIN); pos = r.pos; yaw = r.yaw; roll = HOME.distanceTo(NEAR_RED) + r.travel;
    pose = t < 29.6 ? P.lift : t < 30.4 ? mix(P.lift, P.over, E(seg(t, 29.6, 30.4))) : mix(P.over, P.drop, E(seg(t, 30.4, 31.0))); }
  else { const BACK = NEAR_BIN.clone().add(new T.Vector3(-.9, 0, .5)), base = HOME.distanceTo(NEAR_RED) + NEAR_RED.distanceTo(NEAR_BIN);
    pose = mix(P.drop, P.home, E(seg(t, 31.4, 33)));
    if (t < 33.2) { const k = E(seg(t, 31.8, 33.2)); pos.lerpVectors(NEAR_BIN, BACK, k); roll = base - k * NEAR_BIN.distanceTo(BACK); }
    else { const r = drive(t, 33.2, 36, BACK, HOME); pos = r.pos; yaw = r.yaw; roll = base - NEAR_BIN.distanceTo(BACK) + r.travel; } }
  return { pos, yaw, pose, spin: roll / .34 };
}
/* when the arm faces the bin the robot is side-on; arm waist turns toward it */
/* camera rig: [time, camPos, lookAt] keyframes, Catmull-Rom smoothed */
const K = [
  [0, [-5, 4.5, 7.5], [1.2, .8, 0]], [4.5, [-3.4, 3.2, 5.2], [-.3, 1.3, 0]], [8, [-1.4, 3.3, 5.0], [0, 1.3, 0]],
  [11.5, [-2.8, 3.6, 3.4], [3.2, .3, .6]], [15.5, [2.4, 2.7, 3.8], [.4, .8, .3]], [18, [-4, 4.6, 6.6], [1.5, .6, .4]],
  [22, [.4, 3.0, 5.0], [2.6, .9, .8]], [26.5, [5.4, 3.8, 3.2], [2.4, .9, -.8]], [31.5, [3.8, 4.8, -6.8], [2, .7, -1.6]], [36, [-5, 4.5, 7.5], [1.2, .8, 0]]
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
  wheels.forEach(w => w.rotation.z = -r.spin);
  // arm faces the bin while placing (waist yaw), otherwise forward
  robot.updateMatrixWorld(true);
  // cube: on floor -> follows gripper tip -> dropped into bin
  const tipW = tip.getWorldPosition(new T.Vector3());
  if (t >= 24.3 && t < 31.1) { held = true; const k = E(seg(t, 24.3, 24.45)); redCube.position.lerpVectors(new T.Vector3(RED.x, .11, RED.z), tipW.clone().add(new T.Vector3(0, -.09, 0)), k); redCube.rotation.y = r.yaw; }
  else if (t >= 31.1) { held = false; if (!physAt(t)) { const D = tipW, k = seg(t, 31.1, 31.5); redCube.position.set(D.x + (BINP.x - D.x) * k, Math.max(.16, D.y - k * k * (D.y - .16)), D.z + (BINP.z - D.z) * k); } }
  else { held = false; physAt(t); redCube.position.set(RED.x, .11, RED.z); redCube.rotation.set(0, 0, 0); }
  // vision overlays
  const vis = seg(t, 11.6, 12.4) * (1 - seg(t, 17.5, 18.2));
  dets.forEach((d, i) => { const on = CG.clamp01((t - 11.8 - i * .25) * 3) * (1 - seg(t, 17.5, 18.2)); d.e.material.opacity = on; d.l.material.opacity = on; d.e.visible = d.l.visible = on > .01; });
  const camW = camMount.localToWorld(new T.Vector3(0, .5, .1));
  frustum.position.copy(camW).add(new T.Vector3(1.7, -.3, .25)); frustum.material.opacity = .08 * vis; frustum.visible = vis > .01;
  const sk = ((t - 12) % 1.6) / 1.6; scanRing.position.set(RED.x, .01, RED.z); scanRing.scale.setScalar(1 + sk * 5); scanRing.material.opacity = vis * (1 - sk) * .9; scanRing.visible = vis > .01;
  led.material.emissiveIntensity = t > 15.6 && t < 32 ? (Math.sin(t * 20) > 0 ? 4 : .4) : 1.5;
  camDot.material.emissiveIntensity = vis > .1 ? 4 : .6;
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
  const nk = seg(t, 8.2, 10.4);
  hud.nlu.innerHTML = `<b>MuRIL</b><span>intent</span><em>${nk > .2 ? 'PICK_PLACE' : '…'}</em><span>object</span><em>${nk > .55 ? 'red · Square Cube' : '…'}</em><span>target</span><em>${nk > .9 ? 'blue · Container' : '…'}</em>`;
  hud.ser.dataset.on = t >= 15.5 && t < 21 ? 1 : 0;
  const sl = 'PICK_PLACE,red,blue\\n', sn = Math.floor(sl.length * seg(t, 15.6, 16.8));
  hud.ser.innerHTML = `<span>USB serial · 115200 baud → ESP32</span><code>&gt; ${sl.slice(0, sn)}${sn < sl.length ? '▌' : ''}</code>`;
  hud.bar.style.width = (t / DUR * 100).toFixed(2) + '%';
  comp ? comp.render() : renderer.render(scene, cam);
}

/* ---------- playback ---------- */
let t = RM ? 23 : 0, playing = !RM, inView = false, last = 0, raf = 0;
const tick = now => { const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; if (playing) t = (t + dt) % DUR; frame(t); raf = inView && playing ? requestAnimationFrame(tick) : 0; };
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
