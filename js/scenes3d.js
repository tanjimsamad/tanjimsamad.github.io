/* 3D hardware and concept models for the project cards (three.js r128). */
{
if (!window.THREE || !window.CG || !CG.parts) { /* library missing: the SVG drawings stay */ }
else {
const T = THREE;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MAX_LIVE = matchMedia("(max-width: 700px)").matches ? 2 : 3;

/* ---------- small helpers ---------- */
const mat = (c, o = {}) => { const m = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .55, metalness: .1, envMapIntensity: .45 }, o)); m.color.convertSRGBToLinear(); if (o.emissive) m.emissive.convertSRGBToLinear(); return m; };
const mesh = (g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };
const box = (w, h, d, c, x, y, z, o) => mesh(window.CG ? CG.rbox(w, h, d) : new T.BoxGeometry(w, h, d), typeof c === 'object' ? c : mat(c, o), x, y, z);
const cyl = (rt, rb, h, c, x, y, z, seg = 28, o) => mesh(new T.CylinderGeometry(rt, rb, h, seg), typeof c === 'object' ? c : mat(c, o), x, y, z);
const sph = (r, c, x, y, z, o) => mesh(new T.SphereGeometry(r, 24, 16), typeof c === 'object' ? c : mat(c, o), x, y, z);
const glow = (c, i = 1.2) => mat(c, { emissive: c, emissiveIntensity: i, roughness: .4 });
const grp = (...a) => { const g = new T.Group(); a.forEach(o => o && g.add(o)); return g; };

function label(text, { color = '#e6f5c8', bg = 'rgba(0,42,36,.88)', border = '#c6f36b', size = 30, scale = .0068 } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  x.font = `600 ${size}px Inter, "Noto Sans Bengali", sans-serif`;
  const w = Math.ceil(x.measureText(text).width) + 28, h = size + 22;
  c.width = w; c.height = h;
  x.font = `600 ${size}px Inter, "Noto Sans Bengali", sans-serif`;
  x.fillStyle = bg; x.strokeStyle = border; x.lineWidth = 3;
  const r = 12; x.beginPath(); x.moveTo(r, 2); x.arcTo(w - 2, 2, w - 2, h - 2, r); x.arcTo(w - 2, h - 2, 2, h - 2, r); x.arcTo(2, h - 2, 2, 2, r); x.arcTo(2, 2, w - 2, 2, r); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = color; x.textBaseline = 'middle'; x.fillText(text, 14, h / 2 + 1);
  const tex = new T.CanvasTexture(c); tex.anisotropy = 4;
  const s = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true, toneMapped: false })); tex.encoding = T.sRGBEncoding;
  s.scale.set(w * scale, h * scale, 1); s.renderOrder = 10; return s;
}
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };

/* PCB with chip and header pins */
function pcb(w, d, c, chipC = '#111', pins = true) {
  const g = grp(box(w, .05, d, mat(c, { roughness: .4 }), 0, 0, 0));
  g.add(box(w * .34, .07, d * .34, mat(chipC, { roughness: .3, metalness: .3 }), 0, .06, 0));
  if (pins) for (let i = 0; i < 10; i++) { g.add(box(.035, .1, .035, mat('#d4af37', { metalness: .9, roughness: .3 }), -w / 2 + .1 + i * (w - .2) / 9, .07, d / 2 - .06)); }
  return g;
}
function wire(points, c = '#e53935', r = .02) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  return mesh(new T.TubeGeometry(curve, 40, r, 8), mat(c, { roughness: .6 }), 0, 0, 0, false);
}
function wheel(r, w, tire = '#1b1b1b', hub = '#fbc02d') {
  const g = new T.Group();
  const t = cyl(r, r, w, mat(tire, { roughness: .9 })); t.rotation.x = Math.PI / 2; g.add(t);
  const h = cyl(r * .62, r * .62, w * 1.05, mat(hub, { roughness: .4 })); h.rotation.x = Math.PI / 2; g.add(h);
  for (let i = 0; i < 4; i++) { const s = box(r * 1.1, r * .12, w * 1.1, mat('#333')); s.rotation.z = i * Math.PI / 4; g.add(s); }
  return g;
}
function ringPulse(c = '#c6f36b') {
  const m = new T.Mesh(new T.TorusGeometry(.3, .025, 8, 48), new T.MeshBasicMaterial({ color: c, transparent: true }));
  return m;
}
function ground(size = 14, c = '#0b2e28') {
  const g = new T.Group();
  const p = new T.Mesh(new T.PlaneGeometry(90, 90), mat(c, { roughness: .95 })); p.rotation.x = -Math.PI / 2; p.receiveShadow = true; g.add(p);
  const gh = new T.GridHelper(60, 120, 0x1f6b5f, 0x14463f); gh.position.y = .002; gh.material.transparent = true; gh.material.opacity = .45; g.add(gh);
  return g;
}

/* ---------- scenes: each returns {root, update(t,dt), cam:[x,y,z], look:[x,y,z]} ---------- */
const S = {}, K = window.CG && CG.parts;

S.defect_sorter = () => {
  const root = grp(ground());
  const W = CG.world();
  root.add(box(7.2, .5, 1.4, '#37474f', 0, .45, 0, { metalness: .6, roughness: .35 }));
  root.add(box(7, .06, 1.2, mat('#1d1f20', { roughness: .95 }), 0, .73, 0));
  for (const x of [-3.2, 3.2]) for (const z of [-.6, .6]) root.add(box(.12, .5, .12, '#546e7a', x, .1, z, { metalness: .7, roughness: .3 }));
  const rollers = []; for (const x of [-3.55, 3.55]) { const r = cyl(.28, .28, 1.3, mat('#90a4ae', { metalness: .8, roughness: .25 })); r.rotation.x = Math.PI / 2; r.position.set(x, .58, 0); root.add(r); rollers.push(r); }
  const stripes = []; for (let i = 0; i < 14; i++) { const s = box(.08, .012, 1.15, '#3d4446', 0, .765, 0); root.add(s); stripes.push(s); }
  // physics statics: floor, belt top, bin
  if (W) { CG.sBox(W, 30, .2, 30, 0, -.1, 0); const beltMat = new CANNON.Material('belt'); W.addContactMaterial(new CANNON.ContactMaterial(beltMat, W.defaultMaterial, { friction: 0, restitution: .02 })); const bt = CG.sBox(W, 7.2, .06, 1.2, 0, .73, 0); bt.material = beltMat; const bs = CG.sBox(W, 7.2, .5, 1.4, 0, .45, 0); bs.material = beltMat; }
  const BX = 2.6, BZ = 1.25;
  const binParts = [[1.2, .06, 1.0, 0, .03, 0], [1.2, .55, .06, 0, .3, -.5], [1.2, .55, .06, 0, .3, .5], [.06, .55, 1.0, .6, .3, 0], [.06, .55, 1.0, -.6, .3, 0]];
  binParts.forEach(([w, h, d, x, y, z]) => { root.add(box(w, h, d, mat('#5d4037', { roughness: .8 }), BX + x, y, BZ + z)); if (W) CG.sBox(W, w, h, d, BX + x, y, BZ + z); });
  // cartons (dynamic rigid bodies)
  /* printed carton faces: a correct print, and the same artwork faded and out of register */
  const art = bad => CG.canvasTex(256, 176, (x, w, h) => { x.fillStyle = '#f4f3ef'; x.fillRect(0, 0, w, h); x.save(); if (bad) { x.globalAlpha = .38; x.translate(34, 30); x.rotate(.13); } x.fillStyle = '#1565c0'; x.fillRect(14, 16, 228, 44); x.fillStyle = '#fff'; x.font = '700 27px Inter, sans-serif'; x.fillText('Tablets', 26, 48); x.fillStyle = '#e25b4a'; x.fillRect(14, 68, 90, 10); x.fillStyle = '#5b6670'; for (let k = 0; k < 4; k++) x.fillRect(14, 92 + k * 15, 130 - k * 14, 6); for (let k = 0; k < 22; k++) x.fillRect(172 + k * 3.2, 104, k % 3 ? 1.4 : 2.4, 44); x.restore(); });
  const okM = new T.MeshStandardMaterial({ map: art(false), roughness: .55, envMapIntensity: .4 }), badM = new T.MeshStandardMaterial({ map: art(true), roughness: .6, envMapIntensity: .4 });
  const cartons = []; for (let i = 0; i < 5; i++) {
    const c = grp(box(.8, .55, .6, mat('#f1f0ec', { roughness: .7 }))); const face = new T.Mesh(new T.PlaneGeometry(.74, .54), okM); face.rotation.x = -Math.PI / 2; face.position.y = .279; face.receiveShadow = true; c.add(face, box(.004, .5, .02, '#d8d6cf', .4, 0, .1));
    const edges = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(.92, .67, .72)), new T.LineBasicMaterial({ color: 0xc6f36b })); c.add(edges);
    const body = W ? CG.sBox(W, .8, .55, .6, -99, -5, 0, 1.2) : null; if (body) { body.allowSleep = false; body.sleep(); }
    c.userData = { body, edges, face, bad: false, alive: false, kicked: false, age: 0 }; c.visible = false; root.add(c); cartons.push(c);
  }
  // camera gantry + scan beam
  // webcam on a plain white upright, as on the test bench
  const cs = .0085; root.add(box(.5, 2.95, .07, mat('#eceae4', { roughness: .75 }), 0, 1.475, -1.05), box(.9, .06, .5, mat('#eceae4', { roughness: .75 }), 0, .03, -1.05), box(.16, .07, 1.1, mat('#eceae4', { roughness: .75 }), 0, 2.93, -.52));
  const cam = new T.Group(); { const w = K.webcam(cs, true); w.rotation.z = -Math.PI / 2; w.rotation.y = 0; w.position.set(-46 * cs, .12, 0); const h = new T.Group(); h.rotation.y = Math.PI / 2; h.add(w); cam.add(h); } cam.position.set(0, 2.72, 0); root.add(CG.bake(cam)); root.add(K.wire([[0, 2.8, -.2], [.12, 2.5, -.95], [.1, .5, -1.1], [-1.4, .08, -.9], [-2.6, .06, .6]], '#1a1a1a', .016));
  const beam = new T.Mesh(new T.ConeGeometry(.7, 1.75, 32, 1, true), new T.MeshBasicMaterial({ color: 0xc6f36b, transparent: true, opacity: .1, side: T.DoubleSide, depthWrite: false }));
  beam.position.set(0, 1.62, 0); root.add(beam);
  const sx = 2.6;
  { const v = K.servoMG996(.0092, true); v.position.set(sx, 1.05, -.82); v.rotation.y = Math.PI / 2; root.add(CG.bake(v), box(.3, .42, .06, mat('#78909c', { metalness: .7, roughness: .35 }), sx, .82, -.7)); }
  const armPivot = new T.Group(); armPivot.position.set(sx, 1.08, -.82); armPivot.add(box(.08, .06, .95, mat('#eceff1', { roughness: .3 }), 0, 0, .45)); root.add(armPivot);
  const ard = CG.bake(K.uno(.0125)); ard.position.set(-2.2, .06, -1.7); root.add(ard);
  root.add(wire([[-2.2, .1, -1.4], [-1.2, .3, -1.3], [1.6, .4, -1.2], [sx, .9, -.95]], '#ff6f59'));
  const lap = grp(box(1.3, .05, .9, '#2b2f33', 0, 0, 0));
  const scr = grp(box(1.3, .85, .04, '#2b2f33'), box(1.2, .75, .01, glow('#0e2a24', .6), 0, 0, .025));
  [[-.25, .05, '#c6f36b'], [.25, -.1, '#ff6f59']].forEach(([x, y, c]) => { const r = new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(.3, .25)), new T.LineBasicMaterial({ color: c })); r.position.set(x, y, .035); scr.add(r); });
  scr.position.set(0, .42, -.45); scr.rotation.x = -.2; lap.add(scr); lap.position.set(-2.4, .03, 1.5); lap.rotation.y = .5; root.add(lap);
  root.add(at(label('Camera + YOLOv11'), 0, 3.25, 0), at(label('Servo reject gate'), sx + .1, 1.7, -1.05), at(label('Arduino'), -2.2, .6, -1.7), at(label('Reject bin', { border: '#ff6f59' }), BX, 1.0, BZ + .4), at(label('Laptop: live detections'), -2.4, 1.35, 1.6));
  let spawnT = 0, n = 0, swing = 0;
  const spawn = () => { const c = cartons.find(c => !c.userData.alive); if (!c || !W) return; if (cartons.some(o => o.userData.alive && o.userData.body.position.x < -2.3 && o.userData.body.position.y > .7)) { spawnT = .3; return; } const u = c.userData, b = u.body;
    u.bad = (n++ % 3) === 1; u.alive = true; u.kicked = false; u.age = 0; c.visible = true;
    u.face.material = u.bad ? badM : okM; u.edges.material.color.set(u.bad ? 0xff6f59 : 0xc6f36b);
    b.position.set(-3.3, 1.05, (Math.random() - .5) * .1); b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); b.quaternion.set(0, 0, 0, 1); b.wakeUp(); };
  return { root, cam: [5.5, 4.6, 6.2], look: [0, .9, 0], update(t, dt) {
    rollers.forEach(r => r.rotation.y = -t * 2.2);
    stripes.forEach((s, i) => { s.position.x = ((i * .5 + t * .8) % 7) - 3.5; });
    beam.material.opacity = .07 + .06 * (Math.sin(t * 6) * .5 + .5);
    if (!W) return;
    spawnT -= dt; if (spawnT <= 0) { spawnT = 2.3; spawn(); }
    swing = Math.max(0, swing - dt * 2.5);
    cartons.forEach(c => { const u = c.userData, b = u.body; if (!u.alive) return; u.age += dt;
      const p = b.position, onBelt = !u.kicked && Math.abs(p.x) < 3.6 && Math.abs(p.z) < .65 && p.y < 1.2 && p.y > .8;
      if (onBelt) { b.velocity.x = .8; b.velocity.z *= .8; b.angularVelocity.y *= .8; }
      if (u.bad && !u.kicked && p.x > sx - .05) { u.kicked = true; swing = 1; b.velocity.set(.1, 1.25, 2.6); b.angularVelocity.set(2.4, .3, -.4); }
      if (p.y < -1 || p.x > 6 || u.age > 11) { u.alive = false; c.visible = false; b.position.set(-99, -5, 0); b.velocity.set(0, 0, 0); b.sleep(); }
      u.edges.visible = Math.abs(p.x) < .7 || (u.bad && p.x > 0 && !u.kicked);
    });
    W.step(1 / 90, dt, 4);
    cartons.forEach(c => c.userData.alive && CG.sync(c, c.userData.body));
    armPivot.rotation.y = -Math.sin(Math.min(1, swing) * Math.PI) * 1.2;
  } };
};

S.balance_pid = () => {
  const root = grp(ground());
  const pivot = new T.Group(); pivot.position.y = .42; root.add(pivot);
  const bodyG = new T.Group(); pivot.add(bodyG);
  /* frame from the build photo: grey sheet box, open front and back, electronics above, cells below, sensor on the roof */
  const BS = .0129, sheet = mat('#8b9094', { roughness: .62 }), edge = mat('#dcdedf', { roughness: .7 }), fr = new T.Group();
  for (const z of [-.6, .6]) fr.add(box(.66, 1.95, .045, sheet, 0, 1.03, z), box(.012, 1.95, .047, edge, .33, 1.03, z)); for (const y of [.08, .62, 1.99]) fr.add(box(.66, .045, 1.16, sheet, 0, y, 0), box(.012, .047, 1.16, edge, .33, y, 0));
  const cells = K.cells(BS); cells.rotation.y = Math.PI / 2; cells.position.set(0, .11, 0); const uno = K.uno(BS); uno.rotation.y = Math.PI / 2; uno.position.set(0, .7, -.17); uno.scale.setScalar(.86); const l298 = K.l298n(BS); l298.rotation.y = Math.PI / 2; l298.position.set(.02, .67, .3); l298.scale.setScalar(.82);
  const pf = K.perf(BS, 46, 30); pf.position.set(0, 2.03, 0); const mpu = K.mpu(BS); mpu.position.set(0, 2.06, 0); fr.add(cells, uno, l298, pf, mpu);
  for (const z of [-1, 1]) { const m = K.ttMotor(BS); m.position.set(0, 0, z * .74); fr.add(m); }
  [['#e58a1c', 0], ['#e8e4da', .05], ['#7a3bb0', .1], ['#1b5fc2', .15], ['#c0261c', .2]].forEach(([c, k]) => fr.add(K.wire([[.02, 2.12, -.08 + k * .5], [.1, 2.3, -.1 + k], [.4, 2.1, -.2 + k * .4], [.3, 1.5, -.3 + k], [.12, .82, -.42 + k * 1.6]], c, .011)));
  fr.add(K.wire([[.2, .75, .3], [.42, .5, .5], [.36, .3, .7], [.05, .62, .78]], '#c0261c', .012), K.wire([[.2, .75, .22], [.44, .4, .1], [.36, .3, -.6], [.05, .62, -.78]], '#e8e4da', .012), K.wire([[-.2, .75, .42], [-.4, .5, .4], [-.3, .22, .2]], '#151515', .012));
  bodyG.add(CG.bake(fr));
  const wl = CG.bake(K.wheel(.42, .33, { rim: K.mats.ttY(), spokes: 6, sw: .13 })), wr = CG.bake(K.wheel(.42, .33, { rim: K.mats.ttY(), spokes: 6, sw: .13 }));
  wl.position.set(0, 0, 1.04); wr.position.set(0, 0, -1.04); pivot.add(wl, wr);
  const sp = new T.Mesh(new T.CylinderGeometry(.01, .01, 3, 6), new T.MeshBasicMaterial({ color: 0xc6f36b, transparent: true, opacity: .45 })); sp.position.y = 1.9; root.add(sp);
  bodyG.add(at(label('MPU gyro'), .5, 2.5, -1.0), at(label('Arduino Uno'), .5, 1.35, -1.25), at(label('L298N driver'), .4, 1.25, 1.75), at(label('Battery'), .7, .3, -.95));
  root.add(at(label('Setpoint: upright'), .2, 3.55, 0));
  // push arrow
  const arrow = grp(cyl(.04, .04, .7, glow('#ff6f59', 1.2), 0, 0, 0), (() => { const c = mesh(new T.ConeGeometry(.12, .25, 16), glow('#ff6f59', 1.2)); c.position.y = .45; return c; })());
  root.add(arrow); const pushL = label('push!', { border: '#ff6f59' }); root.add(pushL);
  // live readout (updated a few times a second)
  let ro = label('θ  0.0°   u  0.0'); root.add(at(ro, -1.7, 3.2, .6)); let roT = 0;
  const refresh = (th, u) => { root.remove(ro); ro.material.map.dispose(); ro.material.dispose(); ro = label(`θ ${(th * 57.3).toFixed(1)}°  ·  u ${u.toFixed(1)} m/s²`, { border: '#ff6f59' }); at(ro, -1.7, 3.2, .6); root.add(ro); };
  // inverted pendulum on wheels, PID + position hold (simulated at 240 Hz)
  const g = 9.81, L = 1.0, C = { p: 35, i: 1, d: 9, x: 2, v: 3 };
  let th = .05, w = 0, x = 0, v = 0, I = 0, u = 0, nextPush = 2.5, pushDir = 1, pushT = 0;
  return { root, swing: .3, cam: [5.5, 2.8, 4.0], look: [0, 1.5, 0], update(t, dt) {
    if (t > nextPush) { w += .95 * pushDir; pushDir *= -1; nextPush = t + 3.8; pushT = .45; }
    let acc = dt; while (acc > 1e-6) { const h = Math.min(1 / 240, acc); acc -= h;
      I += th * h; u = Math.max(-14, Math.min(14, C.p * th + C.i * I + C.d * w + C.x * x + C.v * v));
      const al = (g * Math.sin(th) - u * Math.cos(th)) / L; w += al * h; th += w * h; v += u * h; x += v * h; }
    pivot.rotation.z = -th; pivot.position.x = x * .8;
    wl.rotation.z = wr.rotation.z = -(x * .8) / .42;
    pushT = Math.max(0, pushT - dt); const side = -pushDir;
    arrow.visible = pushL.visible = pushT > 0; arrow.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    arrow.position.set(pivot.position.x - side * (1.25 + pushT), 2.1, 0); pushL.position.set(arrow.position.x, 2.55, 0);
    roT -= dt; if (roT <= 0) { roT = .25; refresh(th, u); }
  } };
};

S.battle_bot = () => {
  /* plywood wrestling platform with a red cloth skirt, and a welded sheet-metal wedge robot with two driven wheels (from the match photo) */
  const gd = ground(14, '#2a1f17'); gd.position.y = -.85; const root = grp(gd); const W = CG.world();
  const oc = [[-3.1, -2.8], [4.3, -2.8], [5.2, -1.9], [5.2, 1.9], [4.3, 2.8], [-3.1, 2.8], [-4.0, 1.9], [-4.0, -1.9]];
  { const sh = new T.Shape(); oc.forEach(([x, z], i) => i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)); sh.closePath(); const g = new T.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: false }); const vt = K.veneer().clone(); vt.needsUpdate = true; vt.wrapS = vt.wrapT = T.RepeatWrapping; vt.repeat.set(.2, .34); const et = K.plyEdge().clone(); et.needsUpdate = true; et.wrapS = et.wrapT = T.RepeatWrapping; et.repeat.set(1, 8);
    const pf = mesh(g, [new T.MeshStandardMaterial({ map: vt, roughness: .85, envMapIntensity: .3 }), new T.MeshStandardMaterial({ map: et, roughness: .85, envMapIntensity: .3 })]); pf.rotation.x = -Math.PI / 2; pf.position.y = .08; root.add(pf);
    const P = [], ix = []; let n = 0; oc.forEach((a, i) => { const b = oc[(i + 1) % 8], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(L * 14), nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; for (let k = 0; k <= m; k++) { const q = k / m, en = Math.min(1, 6 * Math.min(q, 1 - q)), f = (Math.sin(q * L * 9 + i) * .05 + Math.sin(q * L * 21) * .018) * en; for (let y = 0; y < 2; y++) P.push(a[0] + (b[0] - a[0]) * q + nx * (.0 + (y ? f + .03 * en : .004)), y ? -.84 : .1, a[1] + (b[1] - a[1]) * q + nz * (.0 + (y ? f + .03 * en : .004))); if (k < m) ix.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); n += 2; } });
    const c = new T.BufferGeometry(); c.setAttribute('position', new T.Float32BufferAttribute(P, 3)); c.setIndex(ix); c.computeVertexNormals(); root.add(mesh(c, mat('#9c1f22', { roughness: .9, side: T.DoubleSide }))); }
  if (W) { CG.sBox(W, 8.6, .2, 4.6, .6, .1, 0); CG.sBox(W, 30, .2, 30, .6, -.95, 0); }
  const bot = new T.Group(), shell = new T.Group(), RW = .27;
  const tin = new T.MeshStandardMaterial({ metalness: .8, roughness: .42, envMapIntensity: .8, map: CG.canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#b9b8ae'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${Math.random() > .6 ? '92,74,48' : '225,225,215'},${Math.random() * .12})`; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 2 + Math.random() * 26, 1 + Math.random() * 7, Math.random() * 3, 0, 7); x.fill(); } }) });
  const plate = mat('#73797d', { metalness: .85, roughness: .38 }), weld = mat('#5c4327', { metalness: .3, roughness: .85 });
  const cheek = new T.Shape(); [[-.8, .1], [-.8, .62], [.62, .55], [.62, .07], [-.18, .07]].forEach((q, i) => i ? cheek.lineTo(...q) : cheek.moveTo(...q)); cheek.absarc(-.46, RW, .34, -.63, Math.PI + .52, false); cheek.closePath();
  const cg = new T.ExtrudeGeometry(cheek, { depth: .025, bevelEnabled: false }); for (const z of [-.6, .575]) shell.add(mesh(cg, tin, 0, 0, z));
  { const tp = box(1.43, .025, 1.2, tin, -.09, .595, 0); tp.rotation.z = -.049; shell.add(tp, box(.025, .5, 1.2, tin, -.8, .36, 0), box(.025, .2, 1.2, tin, .62, .45, 0), box(.02, .1, .26, K.mats.black(), .636, .46, .1), box(1.3, .02, 1.1, tin, -.1, .1, 0)); }
  { const wd = new T.Shape(); [[-.56, 0], [.56, 0], [.66, .74], [-.66, .74]].forEach((q, i) => i ? wd.lineTo(...q) : wd.moveTo(...q)); wd.closePath(); for (let a = 0; a < 2; a++) for (let b = 0; b < 8; b++) { const h = new T.Path(); h.absarc(-.42 + b * .12, .2 + a * .16, .018, 0, 7, true); wd.holes.push(h); }
    const g = new T.ExtrudeGeometry(wd, { depth: .022, bevelEnabled: false }), m = mesh(g, plate), b = .456; m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(Math.cos(b), -Math.sin(b), 0), new T.Vector3(Math.sin(b), Math.cos(b), 0))); m.position.set(.62, .345, 0); shell.add(m); }
  const seam = (a, b) => shell.add(K.wire([a, a.map((v, i) => (v + b[i]) / 2 + (i === 1 ? .006 : 0)), b], '#5c4327', .016)); void weld;
  for (const z of [-.6, .6]) { seam([-.8, .62, z], [.62, .55, z]); seam([.62, .55, z], [.62, .1, z]); seam([-.8, .1, z], [-.8, .62, z]); } seam([.62, .55, -.6], [.62, .55, .6]); seam([.64, .345, -.56], [.64, .345, .56]);
  bot.add(CG.bake(shell)); const blueRim = mat('#1763b8', { metalness: .35, roughness: .4 });
  const bw = [.5, -.5].map(z => { const w = CG.bake(K.wheel(RW, .15, { rim: blueRim, spokes: 8, sw: .11 })); w.position.set(-.46, RW, z); bot.add(w); return w; });
  bot.position.y = .2; bot.add(at(label('Arduino Mega inside'), -.2, 1.1, 0)); root.add(bot);
  // kinematic body for the bot: pushes loose debris with real contacts
  let botB = null;
  if (W) { botB = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC }); botB.addShape(new CANNON.Box(new CANNON.Vec3(.72, .24, .6)), new CANNON.Vec3(-.09, .56, 0));
    botB.addShape(new CANNON.Box(new CANNON.Vec3(.36, .03, .58)), new CANNON.Vec3(.97, .37, 0), new CANNON.Quaternion().setFromAxisAngle(new CANNON.Vec3(0, 0, 1), -.42)); W.addBody(botB); }
  // loose debris: crates and balls
  const debris = [];
  const addD = (kind, x, z) => { let m, b; if (kind === 'b') { m = sph(.2, mat('#ff6f59', { roughness: .35, metalness: .1 }), 0, 0, 0); b = W && new CANNON.Body({ mass: .5, shape: new CANNON.Sphere(.2) }); }
    else { m = box(.4, .4, .4, mat('#c69c6d', { roughness: .85 }), 0, 0, 0); b = W && new CANNON.Body({ mass: .7, shape: new CANNON.Box(new CANNON.Vec3(.2, .2, .2)) }); }
    root.add(m); if (b) { b.linearDamping = .15; b.angularDamping = .2; W.addBody(b); } debris.push({ m, b, home: [x, z], kind }); };
  [['c', 2.2, -.9], ['c', 2.2, .9], ['b', 3.0, 0], ['c', -1.6, .4], ['b', -1.2, -1.2], ['c', 1.2, 1.5]].forEach(d => addD(...d));
  const reset = () => debris.forEach(d => { if (!d.b) return; d.b.position.set(d.home[0], .42 + (d.kind === 'b' ? 0 : .02), d.home[1]); d.b.velocity.set(0, 0, 0); d.b.angularVelocity.set(0, 0, 0); d.b.quaternion.set(0, 0, 0, 1); d.b.wakeUp(); });
  reset();
  // handheld RC transmitter: body, grips, two gimbals, display, folding antenna
  const dkp = mat('#202427', { roughness: .55 }), tx = grp(box(1.15, .85, .26, dkp, 0, 0, 0), box(.3, .5, .3, dkp, -.45, -.5, -.02), box(.3, .5, .3, dkp, .45, -.5, -.02), box(.42, .2, .02, glow('#3b6b57', .35), 0, -.22, .135), cyl(.035, .035, .75, K.mats.black(), 0, .72, -.05), box(.5, .1, .14, dkp, 0, .46, -.04));
  for (const x of [-.36, .36]) { const g = cyl(.17, .17, .03, K.mats.alu(), x, .12, .135); g.rotation.x = Math.PI / 2; tx.add(g); } for (const x of [-.5, -.38, .38, .5]) tx.add(cyl(.018, .018, .1, K.mats.steel(), x, .46, .05));
  const st1 = cyl(.035, .045, .24, K.mats.alu(), -.36, .12, .24), st2 = cyl(.035, .045, .24, K.mats.alu(), .36, .12, .24); st1.rotation.x = st2.rotation.x = Math.PI / 2; tx.add(st1, st2);
  tx.position.set(-3.3, 1.3, 3.4); tx.rotation.y = .6; root.add(tx); root.add(at(label('FlySky transmitter'), -3.1, 2.65, 3.4));
  const rings = [0, 1, 2].map(() => { const r = ringPulse(); r.rotation.y = Math.PI / 2; root.add(r); return r; });
  root.add(at(label('ROBOTRONICS 2.0 platform'), 1.2, .9, -2.9));
  let px = 0, pz = 0, pyaw = 0, nextReset = 14, roll = 0;
  return { root, swing: .2, cam: [5.0, 4.9, 9.2], look: [.3, .2, .2], update(t, dt) {
    const x = .6 + Math.sin(t * .8) * 2.3, z = Math.sin(t * .4) * 1.1;
    const vx = (x - px) / Math.max(dt, 1e-3), vz = (z - pz) / Math.max(dt, 1e-3);
    const yaw = Math.atan2(-vz, vx || 1e-4); const ya = isFinite(yaw) && Math.hypot(vx, vz) > .05 ? yaw : pyaw;
    bot.position.set(x, .2, z); bot.rotation.y = ya; if (dt > 0 && t > .1) roll += Math.min(6, Math.hypot(vx, vz)) * dt / RW;
    if (botB && dt > 0) { botB.position.set(x, 0, z); botB.velocity.set(vx, 0, vz); botB.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), ya); }
    bw.forEach(w => w.rotation.z = -roll);
    st1.rotation.z = Math.sin(t * .8) * .5; st2.rotation.z = Math.sin(t * .4) * .4;
    rings.forEach((r, i) => { const k = (t * .7 + i / 3) % 1; r.position.set(-3.1 + k * 2.9, 2.0 - k * .6, 3.2 - k * 2.2); r.scale.setScalar(.6 + k * 1.6); r.material.opacity = 1 - k; });
    if (W && dt > 0) {
      W.step(1 / 90, dt, 4);
      debris.forEach(d => CG.sync(d.m, d.b));
      if (t > nextReset) { reset(); nextReset = t + 14; }
    }
    px = x; pz = z; pyaw = ya;
  } };
};

S.tractor_tracker = () => {
  const root = new T.Group();
  const H = (x, z) => .09 * Math.sin(x * 1.9) * Math.cos(z * 1.6) + .05 * Math.sin(x * 4.3 + z * 2.7) + .025 * Math.sin(z * 9 + x);
  const tg = new T.PlaneGeometry(18, 18, 120, 120); tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position, tc = new Float32Array(tp.count * 3), soil = new T.Color('#4a3a28').convertSRGBToLinear(), crop = new T.Color('#2e6b34').convertSRGBToLinear();
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i); tp.setY(i, H(x, z)); const row = (Math.sin(z * 7) > .2) ? crop : soil; const c = row.clone().multiplyScalar(.85 + Math.random() * .3); tc.set([c.r, c.g, c.b], i * 3); }
  tg.setAttribute('color', new T.BufferAttribute(tc, 3)); tg.computeVertexNormals();
  const terr = new T.Mesh(tg, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: .3 })); terr.receiveShadow = true; root.add(terr);
  const dust = CG.particles(260, '#a1887f', .12); dust.material.blending = T.NormalBlending; root.add(dust);
  // geofence posts
  const fence = [[-5, -4], [5, -4.5], [5.6, 4], [-5.4, 4.4]], posts = [];
  for (let i = 0; i < fence.length; i++) {
    const [a, b] = [fence[i], fence[(i + 1) % fence.length]];
    for (let k = 0; k < 6; k++) { const x = a[0] + (b[0] - a[0]) * k / 6, z = a[1] + (b[1] - a[1]) * k / 6; const p = cyl(.05, .05, .7, glow('#c6f36b', .5), x, .35 + H(x, z), z, 8); root.add(p); posts.push(p); }
  }
  const line = new T.LineLoop(new T.BufferGeometry().setFromPoints(fence.map(([x, z]) => new T.Vector3(x, .55, z))), new T.LineDashedMaterial({ color: 0xc6f36b, dashSize: .3, gapSize: .2 })); line.computeLineDistances(); root.add(line);
  // tractor
  const tr = new T.Group();
  const red = mat('#b3211f', { roughness: .32, metalness: .25 }), iron = mat('#2a2d2f', { roughness: .6, metalness: .4 }), glassT = mat('#a9c7d6', { transparent: true, opacity: .28, roughness: .05, metalness: .2, envMapIntensity: 1 }), st = new T.Group(), yel = mat('#e3b01c', { roughness: .45, metalness: .2 });
  st.add(box(1.0, .34, .5, red, .48, .93, 0), box(.05, .3, .46, iron, .99, .9, 0), box(.95, .24, .34, iron, .4, .66, 0), box(.7, .4, .42, iron, -.35, .66, 0), box(.3, .1, .3, iron, .72, .42, 0));
  for (let i = 0; i < 5; i++) st.add(box(.012, .02, .42, K.mats.alu(), 1.02, .8 + i * .05, 0)); for (const z of [-.16, .16]) st.add(cyl(.05, .05, .03, glow('#fff2cf', .7), 1.02, 1.0, z).rotateZ(Math.PI / 2));
  st.add(cyl(.03, .03, .5, iron, .62, 1.3, .16), cyl(.045, .045, .2, K.mats.alu(), .62, 1.25, .16), box(.16, .12, .7, iron, .72, .33, 0));
  for (const z of [-1, 1]) for (let i = 0; i <= 13; i++) { const a = .25 + i * .19, f = box(.032, .13, .33, red, -.45 + Math.cos(a) * .66, .55 + Math.sin(a) * .66, z * .5); f.rotation.z = a; st.add(f); } // mudguards follow the tyre
  for (const x of [-.72, .06]) for (const z of [-.33, .33]) st.add(box(.05, .85, .05, iron, x, 1.38, z)); st.add(box(.92, .06, .8, red, -.33, 1.82, 0), box(.3, .08, .32, iron, -.45, 1.02, 0), box(.07, .34, .32, iron, -.6, 1.2, 0)); { const wv = mesh(new T.TorusGeometry(.12, .016, 8, 24), iron, -.12, 1.22, 0); wv.rotation.set(0, Math.PI / 2, 0); st.add(wv); }
  CG.bake(st); tr.add(st); for (const [w, h, d, x, y, z] of [[.74, .7, .01, -.33, 1.42, .33], [.74, .7, .01, -.33, 1.42, -.33], [.01, .7, .6, .06, 1.42, 0], [.01, .6, .6, -.72, 1.45, 0]]) { const g = new T.Mesh(new T.BoxGeometry(w, h, d), glassT); g.position.set(x, y, z); tr.add(g); }
  /* farm tyres: angled bar lugs, larger driven wheels at the back */
  const farm = (r, w) => { const g = new T.Group(), rb = K.mats.rubberS(), t = mesh(new T.TorusGeometry(r * .78, w * .5, 12, 40), rb); t.scale.z = 1.05; g.add(t); const n = Math.round(r * 32); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = (i + (s > 0 ? .5 : 0)) / n * 2 * Math.PI, l = box(r * .1, .035, w * .62, rb, Math.cos(a) * r * .97, Math.sin(a) * r * .97, s * w * .24); l.rotation.order = 'ZYX'; l.rotation.set(s * .0, s * .55, a); g.add(l); }
    const d = cyl(r * .56, r * .56, w * .55, yel, 0, 0, 0, 30), h = cyl(r * .2, r * .2, w * .8, iron, 0, 0, 0, 20); d.rotation.x = h.rotation.x = Math.PI / 2; g.add(d, h); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; for (const s of [-1, 1]) { const b = cyl(r * .04, r * .04, w * .62, K.mats.steel(), Math.cos(a) * r * .36, Math.sin(a) * r * .36, 0, 6); b.rotation.x = Math.PI / 2; if (s > 0) g.add(b); } } return CG.bake(g); };
  const wh = [[-.45, .55, .5, .28], [-.45, .55, -.5, .28], [.7, .33, .42, .17], [.7, .33, -.42, .17]].map(([x, r, z, w]) => { const g = farm(r, w), h = new T.Group(); h.position.set(x, r, z); h.add(g); tr.add(h); g.userData.r = r; g.userData.h = h; return g; });
  const esp = CG.bake(grp(at(K.esp32(.0062), -.12, 0, 0), at(K.gps(.0062), .14, 0, 0))); esp.position.set(-.33, 1.88, 0); tr.add(esp);
  const led = sph(.04, glow('#c6f36b', 2), -.55, 1.9, .06); tr.add(led);
  tr.add(at(label('ESP32 + GPS'), -.3, 2.4, 0));
  const ping = ringPulse(); ping.rotation.x = Math.PI / 2; ping.position.y = 2.0; tr.add(ping);
  root.add(tr);
  // satellite
  const sat = grp(box(.4, .4, .4, mat('#b0bec5', { metalness: .8, roughness: .3 })), box(1.1, .03, .45, mat('#1e88e5', { metalness: .4, roughness: .3 }), -.8, 0, 0), box(1.1, .03, .45, mat('#1e88e5', { metalness: .4, roughness: .3 }), .8, 0, 0));
  root.add(sat); const satL = label('GNSS satellite'); root.add(satL);
  const beam = new T.Mesh(new T.CylinderGeometry(.01, .01, 1, 6), new T.MeshBasicMaterial({ color: 0xc6f36b, transparent: true, opacity: .5 })); root.add(beam);
  root.add(at(label('Geofence boundary'), -5, 1.3, -4));
  const eng = at(label('Engine cutoff ready', { border: '#ff6f59' }), 0, 0, 0); tr.add(at(eng, .8, 1.25, 0));
  return { root, cam: [6.4, 5.4, 7.2], look: [0, .6, 0], update(t, dt) {
    const a = t * .35, x = Math.cos(a) * 3.6, z = Math.sin(a) * 2.4;
    tr.position.set(x, 0, z); tr.rotation.y = -Math.atan2(Math.cos(a) * 2.4, -Math.sin(a) * 3.6) + Math.PI;
    { const fx = Math.cos(tr.rotation.y), fz = -Math.sin(tr.rotation.y), rx = -fz, rz = fx;
      const hf = H(x + fx * .7, z + fz * .7), hb = H(x - fx * .45, z - fz * .45), hl = H(x + rx * .5, z + rz * .5), hr = H(x - rx * .5, z - rz * .5);
      tr.position.y = (hf + hb + hl + hr) / 4 + .02 * Math.sin(t * 23); tr.rotation.z = Math.atan2(hf - hb, 1.15); tr.rotation.x = -Math.atan2(hl - hr, 1.0);
      if (dt > 0) for (let i = 0; i < 1; i++) { const bx = x - fx * .7 + rx * (Math.random() > .5 ? .5 : -.5), bz = z - fz * .7 + rz * (Math.random() > .5 ? .5 : -.5);
        dust.emit(bx, H(bx, bz) + .1, bz, -fx * .6 + (Math.random() - .5) * .8, .5 + Math.random() * .7, -fz * .6 + (Math.random() - .5) * .8, 1.4 + Math.random()); } }
    dust.step(dt, -.25, 1.2, -1, 0);
    { const v = .35 * Math.hypot(Math.sin(a) * 3.6, Math.cos(a) * 2.4); wh.forEach((w, i) => { w.rotation.z -= v * dt / w.userData.r; if (i > 1) w.userData.h.rotation.y = -.2; }); }
    const k = (t * .8) % 1; ping.scale.setScalar(1 + k * 3); ping.material.opacity = 1 - k;
    led.material.emissiveIntensity = (Math.sin(t * 8) > 0) ? 2.2 : .2;
    sat.position.set(Math.cos(t * .15) * 4, 6.2, -3 + Math.sin(t * .15) * 2); sat.rotation.y = t * .3;
    satL.position.set(sat.position.x, 6.95, sat.position.z);
    const from = sat.position, to = new T.Vector3(x, 2, z), mid = from.clone().add(to).multiplyScalar(.5);
    beam.position.copy(mid); beam.scale.y = from.distanceTo(to); beam.lookAt(to); beam.rotateX(Math.PI / 2);
    beam.material.opacity = .25 + .25 * Math.sin(t * 5);
  } };
};

S.butterworth_lpf = () => {
  const root = grp(ground(14, '#0b2e28'));
  const N = 160;
  const mk = c => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3)); return new T.Line(g, new T.LineBasicMaterial({ color: c })); };
  const noisy = mk(0xff6f59), clean = mk(0x9ccc65);
  root.add(noisy, clean);
  const ribbon = (y, z, c) => box(4.2, .02, .6, mat(c, { transparent: true, opacity: .15 }), 0, y, z);
  const r1 = ribbon(.02, 0, '#ff6f59'); r1.position.set(-3.1, .02, 0); const r2 = ribbon(.02, 0, '#c6f36b'); r2.position.set(3.1, .02, 0); root.add(r1, r2);
  // filter block
  const fb = grp(box(1.4, 1.4, 1.4, mat('#0a5247', { transparent: true, opacity: .55, roughness: .1, metalness: .3 })), new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.42, 1.42, 1.42)), new T.LineBasicMaterial({ color: 0xc6f36b })));
  fb.position.y = 1.2; root.add(fb);
  const core = mesh(new T.IcosahedronGeometry(.35, 1), glow('#c6f36b', .8), 0, 1.2, 0); root.add(core);
  // s-plane disk with poles
  const disk = new T.Mesh(new T.CircleGeometry(1.2, 64), new T.MeshBasicMaterial({ color: 0x0a5247, transparent: true, opacity: .6, side: T.DoubleSide }));
  disk.rotation.x = -Math.PI / 2; disk.position.set(0, .03, 2.6); root.add(disk);
  const circ = new T.LineLoop(new T.BufferGeometry().setFromPoints([...Array(64)].map((_, i) => new T.Vector3(Math.cos(i / 64 * 6.283) * 1, .05, 2.6 + Math.sin(i / 64 * 6.283) * 1))), new T.LineBasicMaterial({ color: 0x1f6b5f })); root.add(circ);
  const poles = [...Array(8)].map((_, i) => { const a = Math.PI / 2 + Math.PI * (2 * i + 1) / 16; const p = sph(.07, glow('#ff6f59', 1), Math.cos(a), .1, 2.6 - Math.sin(a)); root.add(p); return p; });
  root.add(at(label('Noisy ECG + 50 Hz', { border: '#ff6f59' }), -3.1, 2.4, 0), at(label('Butterworth LPF'), 0, 2.3, 0), at(label('Clean output'), 3.1, 2.4, 0), at(label('Poles: left half-plane'), -.2, .7, 3.9));
  const P1 = noisy.geometry.attributes.position, P2 = clean.geometry.attributes.position;
  return { root, cam: [1.4, 5.0, 8.6], look: [0, .9, 1.2], update(t) {
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), x = -5.2 + u * 4.5, ph = u * 18 - t * 4;
      P1.setXYZ(i, x, 1.2 + Math.sin(ph) * .45 + Math.sin(ph * 6.3 + t * 9) * .16 + Math.sin(ph * 13) * .06, 0);
      P2.setXYZ(i, .7 + u * 4.5, 1.2 + Math.sin(u * 18 - t * 4 - 1.2) * .45, 0);
    }
    P1.needsUpdate = P2.needsUpdate = true;
    core.rotation.x = t * .6; core.rotation.y = t * .9;
    poles.forEach((p, i) => p.scale.setScalar(1 + .3 * Math.sin(t * 3 + i)));
  } };
};

S.voltage_protector = () => {
  const root = grp(ground());
  const board = pcb(3.2, 2.2, '#145a32', '#111', false); board.position.set(0, .05, 0); root.add(board);
  const mcu = grp(box(.9, .12, .9, mat('#1a1a1a', { roughness: .3 })), at(label('MCU'), 0, .5, 0)); mcu.position.set(-.8, .14, -.3);
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) mcu.add(box(.05, .03, .14, mat('#d4af37', { metalness: .9 }), -.35 + i * .1, -.03, s * .5));
  root.add(mcu);
  const relay = box(.7, .55, .5, mat('#1565c0', { roughness: .3 }), .8, .35, -.4); root.add(relay); root.add(at(label('Relay'), .8, 1.0, -.4));
  const led = sph(.08, glow('#c6f36b', 1.8), 1.3, .2, .6); root.add(led);
  const term = box(.9, .3, .35, '#2e7d32', -1.0, .2, .8); root.add(term);
  // scope screen
  const scr = grp(box(2.6, 1.6, .12, '#263238'), box(2.4, 1.4, .02, mat('#04140f', { roughness: .9 }), 0, 0, .07));
  scr.position.set(-.4, 1.6, -1.6); root.add(scr);
  const N = 120, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3));
  const wave = new T.Line(g, new T.LineBasicMaterial({ color: 0xc6f36b })); wave.position.set(-.4, 1.6, -1.52); root.add(wave);
  const trip = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(-1.15, .45, 0), new T.Vector3(1.15, .45, 0)]), new T.LineDashedMaterial({ color: 0xff6f59, dashSize: .08, gapSize: .06 })); trip.computeLineDistances(); trip.position.set(-.4, 1.6, -1.52); root.add(trip);
  root.add(at(label('Trip limit', { border: '#ff6f59' }), -1.9, 2.25, -1.5));
  // load bulb
  const bulb = sph(.35, glow('#fff59d', 1.2), 2.6, 1.1, .6); const base = cyl(.18, .2, .3, '#9e9e9e', 2.6, .7, .6); root.add(bulb, base, box(.6, .55, .6, '#37474f', 2.6, .28, .6));
  root.add(wire([[1.1, .4, -.3], [1.9, .6, 0], [2.6, .6, .6]], '#ff6f59'), wire([[-1.0, .3, .9], [0, .4, 1.3], [2.4, .5, .9]], '#212121'));
  root.add(at(label('Protected load'), 2.6, 1.85, .6));
  // PC link
  const pc = grp(box(1, .7, .06, '#263238'), box(.9, .6, .01, glow('#0e2a24', .5), 0, 0, .035)); pc.position.set(-2.6, 1.0, .8); pc.rotation.y = .7; root.add(pc, box(.2, .5, .2, '#455a64', -2.6, .4, .8));
  root.add(wire([[-.8, .2, -.1], [-1.8, .3, .4], [-2.5, .7, .8]], '#1e88e5', .015), at(label('PC monitor'), -2.6, 1.6, .8));
  const P = g.attributes.position; const sparks = CG.particles(200, '#ffcc80', .06); root.add(sparks); let was = false;
  return { root, cam: [3.6, 4.4, 6], look: [0, .9, -.2], update(t, dt) {
    const cyc = t % 6, spike = cyc > 3 && cyc < 4.2;
    for (let i = 0; i < N; i++) { const u = i / (N - 1), ph = u * 22 - t * 6; const amp = .32 * (spike && u > .7 ? 1.9 : 1); P.setXYZ(i, -1.15 + u * 2.3, Math.sin(ph) * amp, 0); }
    P.needsUpdate = true;
    const tripped = cyc > 3.3 && cyc < 5.6;
    if (tripped && !was) for (let i = 0; i < 90; i++) { const a = Math.random() * 6.283, sp = 1 + Math.random() * 2.5; sparks.emit(.8, .65, -.15, Math.cos(a) * sp, 1 + Math.random() * 3, Math.sin(a) * sp, .4 + Math.random() * .5); }
    was = tripped; sparks.step(dt, -9.8, .4, .1, .35);
    led.material.color.set(tripped ? '#ff6f59' : '#c6f36b'); led.material.emissive.set(tripped ? '#ff6f59' : '#c6f36b');
    led.material.emissiveIntensity = tripped ? (Math.sin(t * 14) > 0 ? 2.4 : .3) : 1.6;
    bulb.material.emissiveIntensity = tripped ? .02 : 1.2; bulb.material.color.set(tripped ? '#5d5d5d' : '#fff59d');
  } };
};

S.bnbc_rag = () => {
  const root = grp(ground());
  const pages = []; for (let i = 0; i < 6; i++) { const p = box(1.3, .04, 1.7, mat(i % 2 ? '#eceff1' : '#f5f5f5', { roughness: .9 }), -3, .05 + i * .07, 0); p.rotation.y = (i - 3) * .04; root.add(p); pages.push(p); }
  root.add(at(label('BNBC 2020 code pages'), -3, 1.1, 0));
  const nodes = [[-.6, 1.6, -.8], [.4, 2.3, .2], [-.2, 1.1, .9], [1.0, 1.4, -.6], [.6, .7, .9], [-1.0, 2.4, .5]].map(p => { const s = sph(.16, glow('#1f6b5f', .4), ...p); root.add(s); return s; });
  const edges = [[0, 1], [1, 2], [0, 3], [3, 4], [2, 4], [1, 5], [5, 0], [1, 3]];
  edges.forEach(([a, b]) => root.add(new T.Line(new T.BufferGeometry().setFromPoints([nodes[a].position, nodes[b].position]), new T.LineBasicMaterial({ color: 0x1f6b5f }))));
  const core = mesh(new T.IcosahedronGeometry(.6, 1), mat('#0a5247', { emissive: '#ff6f59', emissiveIntensity: .35, flatShading: true, metalness: .3 }), 3, 1.4, 0); root.add(core);
  const wire1 = new T.LineSegments(new T.EdgesGeometry(new T.IcosahedronGeometry(.62, 1)), new T.LineBasicMaterial({ color: 0xff6f59 })); wire1.position.copy(core.position); root.add(wire1);
  root.add(at(label('Reasoning layer (LLM)', { border: '#ff6f59' }), 3, 2.5, 0), at(label('Retrieval graph'), .1, 3.1, 0));
  const q = at(label('Q: setback rules for a 6-storey building?', { bg: '#c6f36b', color: '#00342d', border: '#c6f36b' }), -2.2, 2.6, 0); root.add(q);
  const ans = at(label('Answer, grounded in cited clauses', { border: '#c6f36b' }), 3, .35, .4); root.add(ans);
  const pk = sph(.09, glow('#e6f5c8', 2), 0, 0, 0); root.add(pk);
  const path = [new T.Vector3(-3, .6, 0), nodes[0].position, nodes[1].position, nodes[3].position, new T.Vector3(3, 1.4, 0)];
  const curve = new T.CatmullRomCurve3(path);
  return { root, cam: [1.5, 4, 7.4], look: [0, 1.2, 0], update(t) {
    const k = (t * .25) % 1; pk.position.copy(curve.getPoint(k));
    nodes.forEach((n, i) => { const on = Math.abs(((t * .5 + i * .17) % 1) - .5) < .12; n.material.emissive.set(on ? '#c6f36b' : '#1f6b5f'); n.material.emissiveIntensity = on ? 1.6 : .4; });
    core.rotation.y = wire1.rotation.y = t * .5; core.rotation.x = wire1.rotation.x = t * .2;
    pages.forEach((p, i) => p.position.y = .05 + i * .07 + (i === 5 ? Math.max(0, Math.sin(t * 1.5)) * .25 : 0));
    ans.material.opacity = k > .8 ? 1 : .35; q.position.y = 2.6 + Math.sin(t * 1.2) * .08;
  } };
};

S.medbanglatrust_exp3 = () => {
  const root = grp(ground());
  const words = ['স্বাস্থ্য', 'পরামর্শ', 'বিশ্বাস', 'তথ্য', 'ওষুধ', 'চিকিৎসা'];
  const toks = words.map((w, i) => { const s = label(w, { size: 34 }); root.add(s); s.userData.off = i / words.length; return s; });
  const names = ['IndicBERTv2', 'mBERT', 'XLM-R', 'MuRIL', 'BanglaBERT'];
  const layers = names.map((n, i) => { const l = box(2.2, .12, 1.8, mat('#00463c', { transparent: true, opacity: .55 + i * .08, roughness: .2, metalness: .2, emissive: '#c6f36b', emissiveIntensity: .0 }), 0, .4 + i * .42, 0); root.add(l, at(label(n), .95, .48 + i * .42, 1.05)); return l; });
  root.add(at(label('5 fine-tuned transformers'), 0, 2.85, 0));
  const cls = [['Highly relevant', '#c6f36b'], ['Partially relevant', '#e6f5c8'], ['Not relevant', '#ff6f59']].map(([n, c], i) => { const b = box(.4, 1, .4, mat(c, { roughness: .4 }), 2.8, .5, -1 + i); b.geometry.translate(0, .5, 0); b.position.y = 0; root.add(b, at(label(n, { border: c }), 3.6, 1.6 - i * .15, -1 + i)); return b; });
  root.add(at(label('3 seeds · macro-F1 · MCC'), 2.9, .25, 1.7));
  return { root, cam: [2.4, 3.8, 7.2], look: [0, 1.2, 0], update(t) {
    toks.forEach(s => { const k = (t * .18 + s.userData.off) % 1; s.position.set(-4.6 + k * 3.4, .6 + Math.sin(k * 6.28 + s.userData.off * 6) * .3 + s.userData.off * 1.6, -1 + s.userData.off * 2); s.material.opacity = k > .85 ? (1 - k) / .15 : 1; });
    layers.forEach((l, i) => l.material.emissiveIntensity = Math.max(0, Math.sin(t * 2 - i * .6)) * .35);
    cls.forEach((b, i) => b.scale.y = .25 + (.5 + .5 * Math.sin(t * .9 - i * .9)) * (1.3 - i * .3));
  } };
};

/* ---------- projects added December 2026 ---------- */
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const capsule = (r, l, m) => grp(cyl(r, r, l, m, 0, 0, 0, 20), sph(r, m, 0, l / 2, 0), sph(r, m, 0, -l / 2, 0));

/* Five-bar parallel robot. Real inverse kinematics; released chocolates fall as rigid bodies. */
S.choco_5bar = () => {
  const root = grp(ground()); const W = CG.world();
  const steel = mat('#cfd8dc', { metalness: .85, roughness: .24 }), dark = mat('#263238', { metalness: .5, roughness: .35 });
  root.add(box(5.6, .16, 4.4, mat('#37474f', { metalness: .55, roughness: .38 }), 0, .5, .1));
  for (const x of [-2.6, 2.6]) for (const z of [-1.9, 2.1]) root.add(box(.16, .44, .16, dark, x, .22, z));
  if (W) { CG.sBox(W, 5.6, .16, 4.4, 0, .5, .1); CG.sBox(W, 30, .2, 30, 0, -.1, 0); }
  const TOP = .58, B = [[-.5, -1.45], [.5, -1.45]], L1 = 1.6, L2 = 1.9, H = 1.62;
  root.add(box(1.9, .14, .7, dark, 0, 1.2, -1.5)); for (const x of [-.8, .8]) root.add(box(.14, .62, .5, steel, x, .87, -1.55));
  B.forEach(([x, z]) => { root.add(cyl(.24, .24, .5, mat('#1565c0', { metalness: .4, roughness: .3 }), x, 1.0, z), cyl(.12, .12, .62, steel, x, 1.4, z)); });
  const linkBar = (len, m, y) => { const g = new T.Group(); g.add(box(len, .07, .15, m, len / 2, y, 0), cyl(.13, .13, .12, dark, 0, y, 0), cyl(.13, .13, .12, dark, len, y, 0), box(len * .6, .02, .05, dark, len / 2, y + .045, 0)); return g; };
  const P = [linkBar(L1, steel, 0), linkBar(L1, steel, 0)], Q = [linkBar(L2, mat('#c6f36b', { roughness: .35 }), .1), linkBar(L2, mat('#c6f36b', { roughness: .35 }), -.1)];
  P.forEach((g, i) => { g.position.set(B[i][0], H, B[i][1]); root.add(g); }); Q.forEach(g => root.add(g));
  const tool = grp(cyl(.05, .05, .9, steel, 0, .2, 0), cyl(.11, .07, .1, mat('#ff6f59', { roughness: .5 }), 0, -.28, 0)); root.add(tool);
  // feed belt
  const PX = -1.75, PZ = .35; root.add(box(.72, .1, 2.6, mat('#1d1f20', { roughness: .9 }), PX, TOP + .05, 1.0));
  for (const s of [-.39, .39]) root.add(box(.05, .16, 2.6, steel, PX + s, TOP + .08, 1.0));
  const bars = [...Array(9)].map(() => { const b = box(.68, .01, .04, '#4a5254', PX, TOP + .106, 0); root.add(b); return b; });
  // tray
  const NX = 4, NZ = 3, CX = .44, CZ = .44, TX = .85, TZ = .95, cell = i => [TX + ((i % NX) - (NX - 1) / 2) * CX, TZ + (Math.floor(i / NX) - (NZ - 1) / 2) * CZ];
  const tray = new T.Group(); root.add(tray); const gold = mat('#d4a63a', { metalness: .75, roughness: .3 });
  const tb = (w, h, d, x, y, z) => { tray.add(box(w, h, d, gold, x, y, z)); if (W) CG.sBox(W, w, h, d, x, y, z); };
  tb(NX * CX + .1, .04, NZ * CZ + .1, TX, TOP + .02, TZ);
  for (let i = 0; i <= NX; i++) tb(.03, .17, NZ * CZ, TX + (i - NX / 2) * CX, TOP + .11, TZ);
  for (let i = 0; i <= NZ; i++) tb(NX * CX, .17, .03, TX, TOP + .11, TZ + (i - NZ / 2) * CZ);
  const kinds = ['#4e2a14', '#6d3f22', '#e8d3b0'], R = .13;
  const chocs = [...Array(NX * NZ)].map((_, i) => { const m = mat(kinds[i % 3], { roughness: .28 }); const g = grp(box(.27, .15, .27, m), sph(.09, m, 0, .06, 0)); g.add(box(.2, .012, .025, mat(i % 3 === 2 ? '#6d3f22' : '#f3e3c8'), 0, .085, .07)); root.add(g); const b = W && CG.sBox(W, .27, .15, .27, 0, -5, 0, .2); if (b) { b.allowSleep = false; b.angularDamping = .4; } g.userData = { b, st: 0 }; return g; });
  const trail = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(180), 3)), new T.LineBasicMaterial({ color: 0xff6f59, transparent: true, opacity: .8 })); trail.frustumCulled = false; root.add(trail); const tp = [];
  root.add(at(label('Two fixed motors'), 0, 2.35, -1.6), at(label('Tray'), 2.35, 1.15, 1.2), at(label('Feed belt'), -2.3, 1.2, 1.7), at(label('Kinematics tested in MATLAB', { border: '#ff6f59', size: 26 }), 2.6, 2.05, -1.9));
  const C = 1.9, N = NX * NZ, full = N * C + 2.2; let loop = -1;
  const pose = (x, z, y) => {
    B.forEach(([bx, bz], i) => { const dx = x - bx, dz = z - bz, d = Math.min(L1 + L2 - .001, Math.hypot(dx, dz)), a = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)), th = Math.atan2(dz, dx) + (i ? -a : a);
      const ex = bx + Math.cos(th) * L1, ez = bz + Math.sin(th) * L1; P[i].rotation.y = -th; Q[i].position.set(ex, H, ez); Q[i].rotation.y = -Math.atan2(z - ez, x - ex); });
    tool.position.set(x, y + .4, z);
  };
  return { root, swing: .38, cam: [3.9, 5.3, 5.9], look: [0, .75, .15], update(t, dt) {
    const T0 = t % full, lp = Math.floor(t / full); if (lp !== loop) { loop = lp; chocs.forEach(c => c.userData.st = 0); tp.length = 0; }
    const i = Math.min(N, Math.floor(T0 / C)), k = i < N ? (T0 - i * C) / C : 0, out = T0 > N * C + .3 ? smooth((T0 - N * C - .3) / 1.5) : 0;
    const dwell = TOP + .17, up = 1.12, [cx, cz] = cell(Math.min(i, N - 1)); let x, z, y, hold = false;
    if (k < .12) { x = PX; z = PZ; y = lerp(up, dwell + .1, smooth(k / .12)); }
    else if (k < .24) { x = PX; z = PZ; y = lerp(dwell + .1, up, smooth((k - .12) / .12)); hold = true; }
    else if (k < .6) { const e = smooth((k - .24) / .36); x = lerp(PX, cx, e); z = lerp(PZ, cz, e); y = up; hold = true; }
    else if (k < .7) { x = cx; z = cz; y = lerp(up, dwell + .22, smooth((k - .6) / .1)); hold = true; }
    else { const e = smooth((k - .74) / .26); x = lerp(cx, PX, e); z = lerp(cz, PZ, e); y = lerp(dwell + .22, up, smooth((k - .7) / .1)); }
    if (i >= N) { x = PX; z = PZ; y = up; }
    pose(x, z, y);
    chocs.forEach((c, n) => { const u = c.userData, b = u.b; if (!b) return;
      if (n > i || (n === i && k < .12)) { const q = n - i - (i < N ? smooth(Math.max(0, (k - .5) / .4)) * (n > i ? 1 : 0) : 0); b.position.set(PX, TOP + .18, PZ + q * .42); b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); b.quaternion.set(0, 0, 0, 1); c.visible = b.position.z < 2.35; u.st = 0; }
      else if (n === i && hold) { b.position.set(x, y - .1, z); b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); c.visible = true; u.st = 1; }
      else if (u.st < 2) { u.st = 2; if (dt === 0 || Math.abs(b.position.x - cell(n)[0]) > .3) { const q = cell(n); b.position.set(q[0], TOP + .13, q[1]); } b.velocity.set(0, 0, 0); b.angularVelocity.set((n % 3 - 1) * 1.2, 0, (n % 2 - .5) * 1.5); c.visible = true; } });
    if (W && dt) W.step(1 / 60, dt, 3);
    chocs.forEach(c => { if (c.userData.b) { CG.sync(c, c.userData.b); if (c.userData.st === 2) c.position.x += out * 4; } }); tray.position.x = out * 4; const vis = out < .75; tray.visible = vis; chocs.forEach(c => { if (c.userData.st === 2) c.visible = vis; });
    bars.forEach((b, n) => b.position.z = 2.25 - ((n * .29 + t * .25) % 2.6));
    if (dt) { tp.push([x, H + .16, z]); if (tp.length > 60) tp.shift(); } const p = trail.geometry.attributes.position; for (let n = 0; n < 60; n++) { const q = tp[Math.min(n, tp.length - 1)] || [x, H, z]; p.setXYZ(n, ...q); } p.needsUpdate = true;
  } };
};

/* Smart bin: item lands on the flap, the camera scans it, the flap tips to the matching side. */
S.ecosort_cam = () => {
  const root = grp(ground()); const W = CG.world(); const FY = 2.05, HW = 1.2, D = .62;
  const shell = mat('#2f6f5e', { roughness: .35, metalness: .25 }), glass = new T.MeshStandardMaterial({ color: 0xbfe9df, transparent: true, opacity: .12, roughness: .05, metalness: .1, depthWrite: false });
  const wall = (w, h, d, x, y, z, m, show = true) => { if (show) root.add(box(w, h, d, m, x, y, z)); if (W) CG.sBox(W, w, h, d, x, y, z); };
  if (W) CG.sBox(W, 30, .2, 30, 0, -.1, 0);
  wall(HW * 2 + .16, .1, D * 2 + .16, 0, .05, 0, shell); wall(.08, 3.0, D * 2 + .1, -HW - .04, 1.5, 0, shell); wall(.08, 3.0, D * 2 + .1, HW + .04, 1.5, 0, shell);
  wall(HW * 2 + .16, 3.0, .08, 0, 1.5, -D - .04, shell); wall(HW * 2, 3.0, .08, 0, 1.5, D + .04, null, false); { const g = mesh(new T.BoxGeometry(HW * 2, 2.9, .03), glass, 0, 1.5, D + .02, false); root.add(g); }
  wall(.06, 1.75, D * 2, 0, .95, 0, mat('#90a4ae', { metalness: .6, roughness: .3 }));
  root.add(box(HW - .08, .02, D * 2 - .05, mat('#c6f36b', { roughness: .6 }), -HW / 2, .115, 0), box(HW - .08, .02, D * 2 - .05, mat('#ff6f59', { roughness: .6 }), HW / 2, .115, 0));
  const flap = grp(box(2.1, .06, D * 2 - .08, mat('#eceff1', { roughness: .3, metalness: .2 })), (() => { const c = cyl(.06, .06, D * 2 - .02, mat('#455a64', { metalness: .8, roughness: .25 })); c.rotation.x = Math.PI / 2; c.position.y = -.05; return c; })()); flap.position.y = FY; root.add(flap);
  let fb; if (W) { fb = CG.sBox(W, 2.1, .06, D * 2 - .08, 0, FY, 0); fb.type = CANNON.Body.KINEMATIC; const fm = new CANNON.Material('flap'); W.addContactMaterial(new CANNON.ContactMaterial(fm, W.defaultMaterial, { friction: .16, restitution: .08 })); fb.material = fm; }
  { const v = K.servoMG996(.0078, true); v.rotation.x = Math.PI / 2; v.position.set(0, FY, -D - .1); root.add(CG.bake(v)); }
  const lid = new T.Group(); lid.position.set(0, 3.02, -D - .04); lid.add(box(HW * 2 + .2, .08, D * 2 + .2, shell, 0, .04, D + .04), box(.5, .05, .06, mat('#eceff1'), 0, .09, D * 2 + .06)); root.add(lid);
  const camM = CG.bake(K.esp32cam(.0105)); camM.position.set(0, 2.8, -D + .2); camM.rotation.x = Math.PI - .35; root.add(camM);
  const led = sph(.045, glow('#c6f36b', 1.6), .13, 2.93, -D + .2); root.add(led);
  const cone = new T.Mesh(new T.ConeGeometry(.62, .95, 32, 1, true), new T.MeshBasicMaterial({ color: 0xc6f36b, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })); cone.position.set(0, 2.48, -.08); root.add(cone);
  const son = CG.bake(K.sonar(.0098)); son.position.set(.7, 2.75, D + .12); root.add(son);
  const sim = pcb(.6, .42, '#0b5fa5'); sim.rotation.z = -Math.PI / 2; sim.position.set(HW + .12, 1.6, 0); root.add(sim); const rings = [0, 1, 2].map(() => { const r = ringPulse('#ff6f59'); r.position.set(HW + .4, 2.2, 0); r.visible = false; root.add(r); return r; });
  root.add(box(HW * 2, .05, .9, mat('#90a4ae', { metalness: .7, roughness: .3 }), 0, .025, 0));
  root.add(at(label('ESP32-CAM + AI model'), -1.75, 3.5, -.5), at(label('Plastic'), -.62, .42, .95), at(label('Non-plastic', { border: '#ff6f59' }), .66, .42, .95), at(label('Servo flap'), -1.95, FY + .12, .3), at(label('Sonar'), 1.75, 2.95, .7));
  const call = at(label('Bin full: calling the city corporation', { border: '#ff6f59', size: 26 }), .3, 4.25, 0); root.add(call); let tag = null; const tags = [at(label('plastic'), 1.05, 3.45, 0), at(label('non-plastic', { border: '#ff6f59' }), 1.05, 3.45, 0)]; tags.forEach(x => { x.visible = false; root.add(x); });
  // items: plastic bottle, paper ball, plastic cup, carton, bottle, apple
  const pet = c => { const m = new T.MeshStandardMaterial({ color: new T.Color(c).convertSRGBToLinear(), roughness: .08, transparent: true, opacity: .72, envMapIntensity: 1 }); return grp(cyl(.15, .15, .42, m, 0, -.06, 0), cyl(.05, .15, .13, m, 0, .215, 0), cyl(.058, .058, .06, mat('#e53935'), 0, .3, 0), cyl(.153, .153, .14, mat('#1e88e5', { roughness: .4 }), 0, -.05, 0)); };
  const defs = [[1, () => pet('#9be7ff'), [.3, .62, .3]], [0, () => mesh(new T.IcosahedronGeometry(.18, 1), mat('#f5efe0', { roughness: .95, flatShading: true })), .18], [1, () => grp(cyl(.17, .12, .34, mat('#ff8a65', { roughness: .25 }), 0, 0, 0), cyl(.18, .18, .03, mat('#fff'), 0, .17, 0)), [.3, .36, .3]], [0, () => box(.36, .26, .24, mat('#b98a5a', { roughness: .85 }), 0, 0, 0), [.36, .26, .24]], [1, () => pet('#b9f6ca'), [.3, .62, .3]], [0, () => grp(sph(.17, mat('#d32f2f', { roughness: .3 }), 0, 0, 0), cyl(.012, .012, .1, mat('#5d4037'), 0, .19, 0)), .17]];
  const items = defs.map(([pl, mk, s]) => { const g = mk(); root.add(g); let b = null; if (W) { b = new CANNON.Body({ mass: .5, shape: typeof s === 'number' ? new CANNON.Sphere(s) : new CANNON.Box(new CANNON.Vec3(s[0] / 2, s[1] / 2, s[2] / 2)) }); b.material = W.defaultMaterial; b.allowSleep = false; b.angularDamping = .35; b.linearDamping = .05; W.addBody(b); } g.userData = { pl, b, live: false }; g.visible = false; return g; });
  const C = 4.2, full = C * items.length + 3.6; let loop = -1; const hide = g => { g.visible = false; g.userData.live = false; if (g.userData.b) { g.userData.b.position.set(items.indexOf(g) * 3 - 8, 1, -14); g.userData.b.velocity.set(0, 0, 0); } };
  let last = 0;
  return { root, swing: .38, cam: [2.7, 4.3, 7.2], look: [0, 1.95, 0], update(t, dt) {
    const T0 = t % full, lp = Math.floor(t / full); if (lp !== loop) { loop = lp; items.forEach(hide); }
    const i = Math.floor(T0 / C), k = T0 - i * C, it = items[i]; let ang = 0;
    lid.rotation.x = -1.25 * (it ? smooth(k / .45) * (1 - smooth((k - 1.25) / .5)) : 0);
    if (it) { const dir = it.userData.pl ? 1 : -1; ang = dir * 1.08 * smooth((k - 2.35) / .28) * (1 - smooth((k - 3.45) / .4));
      if (k > .45 && !it.userData.live) { it.userData.live = true; it.visible = true; const b = it.userData.b; if (b) { b.position.set(0, 3.9, .05); b.velocity.set(0, -1, 0); b.angularVelocity.set(.3, .6, dir * .8); b.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), 1.45); } } }
    const scan = it && k > 1.45 && k < 2.3; cone.material.opacity = scan ? .16 + .1 * Math.sin(t * 22) : 0; led.material.emissiveIntensity = scan ? 3 : .8; led.material.emissive.set(scan ? '#ffffff' : '#7fae32');
    tags.forEach((s, n) => s.visible = !!it && k > 2.0 && k < 3.3 && (it.userData.pl ? 0 : 1) === n);
    if (fb) { fb.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 0, 1), ang); fb.angularVelocity.set(0, 0, dt ? Math.max(-6, Math.min(6, (ang - last) / dt)) : 0); fb.velocity.set(0, 0, 0); fb.position.set(0, FY, 0); }
    last = ang; flap.rotation.z = ang;
    if (W && dt) W.step(1 / 60, dt, 3); items.forEach(g => g.userData.live && g.userData.b && CG.sync(g, g.userData.b));
    const alarm = !it; call.visible = alarm; rings.forEach((r, n) => { r.visible = alarm; const f = (t * .8 + n / 3) % 1; r.scale.setScalar(.4 + f * 2.6); r.material.opacity = 1 - f; });
  } };
};

/* Assistive cane: sonar warning first, then a physics fall and the emergency call. */
S.safestick = () => {
  const root = grp(ground(18)); const W = CG.world(); if (W) CG.sBox(W, 40, .2, 40, 0, -.1, 0).collisionFilterMask = 3;
  const skin = mat('#cfd8dc', { roughness: .4 }), shirt = mat('#1e88e5', { roughness: .7 }), trous = mat('#37474f', { roughness: .8 }), glove = mat('#ff6f59', { emissive: '#ff6f59', emissiveIntensity: 0, roughness: .5 });
  const torso = grp(capsule(.2, .42, shirt), capsule(.14, .1, trous), sph(.165, skin, 0, .62, 0), cyl(.07, .07, .14, skin, 0, .45, 0), box(.1, .07, .3, mat('#111', { roughness: .15, metalness: .4 }), .12, .65, 0)); torso.children[1].position.y = -.3; torso.children[1].scale.z = 1.25; torso.children[0].scale.z = 1.25;
  const leg = () => { const g = grp(capsule(.095, .72, trous), box(.32, .1, .16, mat('#1b1b1b'), .07, -.45, 0)); return g; }, arm = m => grp(capsule(.065, .46, shirt), sph(.085, m, 0, -.3, 0));
  const legs = [leg(), leg()], arms = [arm(glove), arm(skin)]; const cane = grp(cyl(.022, .022, 1.5, mat('#fafafa', { roughness: .3 }), 0, 0, 0), cyl(.024, .024, .3, mat('#e53935'), 0, -.55, 0), (() => { const g = new T.Group(), n = K.nano(.0042), u = K.sonar(.0042); n.rotation.z = Math.PI / 2; n.position.set(-.045, -.05, 0); u.rotation.y = Math.PI / 2; u.position.set(.05, -.18, 0); g.add(n, u, box(.05, .28, .1, mat('#22272a', { roughness: .6 }), 0, -.1, 0)); return CG.bake(g); })(), cyl(.035, .035, .22, mat('#222'), 0, .68, 0)); const eye = sph(.03, glow('#c6f36b', 2), .15, -.18, .03); cane.add(eye);
  const parts = [torso, ...legs, ...arms, cane]; parts.forEach(p => root.add(p));
  const ob = grp(box(.62, .82, .9, mat('#b9563a', { roughness: .85 }), 0, .41, 0), box(.64, .1, .92, mat('#ffd54f'), 0, .62, 0)); root.add(ob);
  const lines = [...Array(9)].map((_, i) => { const l = box(.7, .012, .1, '#48756b', 0, .008, 1.15); root.add(l); return l; });
  const waves = [0, 1, 2, 3].map(() => { const r = new T.Mesh(new T.TorusGeometry(.26, .014, 8, 40), new T.MeshBasicMaterial({ color: 0xc6f36b, transparent: true, depthWrite: false })); r.rotation.y = Math.PI / 2; root.add(r); return r; });
  const buzz = [0, 1].map(() => { const r = ringPulse('#ff6f59'); root.add(r); return r; }), sos = [0, 1, 2].map(() => { const r = ringPulse('#ff6f59'); r.rotation.x = Math.PI / 2; root.add(r); return r; });
  const phone = grp(box(.62, 1.15, .07, mat('#14191c', { roughness: .2, metalness: .5 })), box(.54, 1.0, .01, glow('#0f4a3c', .7), 0, 0, .042), cyl(.13, .13, .02, glow('#c6f36b', 1.4), 0, -.28, .05)); phone.children[2].rotation.x = Math.PI / 2; phone.position.set(1.9, 1.75, -.7); phone.rotation.y = -.15; root.add(phone);
  const lb = { son: at(label('Sonar finds an obstacle'), 1.5, 2.6, 0), warn: at(label('Glove vibrates + voice warning', { border: '#ff6f59' }), .3, 2.75, 0), fall: at(label('Inertial sensor: fall detected', { border: '#ff6f59' }), -.4, 1.75, 0), call: at(label('SIM module calls a close contact'), 1.2, 2.75, -.7) }; Object.values(lb).forEach(l => root.add(l));
  const HIP = .98, sz = [.13, -.13], shY = 1.68; let bodies = null, fallen = false, cons = [], loop = -1; const V = (x, y, z) => new CANNON.Vec3(x, y, z);
  if (W) { const mk = (m, w, h, d) => { const b = CG.sBox(W, w, h, d, 0, 60, 0, m); b.allowSleep = false; b.angularDamping = .55; b.linearDamping = .08; b.collisionFilterGroup = 2; b.collisionFilterMask = 1; return b; }; bodies = [mk(12, .36, 1.15, .44), mk(5, .2, .92, .19), mk(5, .2, .92, .19), mk(2, .14, .64, .14), mk(2, .14, .64, .14), mk(.8, .07, 1.5, .07)]; }
  const setLimb = (g, px, py, pz, a, len) => { g.position.set(px + Math.sin(a) * len, py - Math.cos(a) * len, pz); g.rotation.set(0, 0, a); };
  const stand = (t, w, sway) => { const s = Math.sin(t * 5) * w, bob = Math.abs(Math.cos(t * 5)) * .025 * w; torso.position.set(0, 1.38 + bob, sway); torso.rotation.set(0, 0, -.04);
    legs.forEach((g, i) => setLimb(g, 0, HIP + bob, sway + sz[i], (i ? -1 : 1) * s * .42, .47)); const a = .92 + Math.sin(t * 2.5) * .03; setLimb(arms[0], .02, shY + bob, sway + .3, a, .27); setLimb(arms[1], 0, shY + bob, sway - .3, s * .4, .27);
    const hx = .02 + Math.sin(a) * .57, hy = shY + bob - Math.cos(a) * .57, dx = Math.sqrt(Math.max(.01, 1.36 * 1.36 - hy * hy)), th = Math.atan2(dx, hy); cane.position.set(hx + Math.sin(th) * .61, hy - Math.cos(th) * .61, sway + .3 + Math.sin(t * 2.5) * .03); cane.rotation.set(0, 0, th); };
  const F = 7.2, full = 12.5;
  return { root, swing: .38, cam: [2.2, 2.7, 6.7], look: [.55, 1.15, 0], update(t, dt) {
    const T0 = t % full, lp = Math.floor(t / full); if (lp !== loop) { loop = lp; fallen = false; cons.forEach(c => W.removeConstraint(c)); cons = []; }
    const go = T0 < F ? T0 : F, slow = smooth((T0 - 3.0) / .5) * (1 - smooth((T0 - 4.4) / .4)), w = 1 - slow, sway = .95 * smooth((T0 - 4.5) / .9) * (1 - smooth((T0 - 6.2) / .8));
    const dist = go < 3.2 ? go * .9 : go < 4.5 ? 2.88 + (go - 3.2) * .1 : 3.01 + (go - 4.5) * 1.5; ob.position.set(4.6 - dist, 0, -.25); lines.forEach((l, i) => l.position.x = ((i * 1.6 - dist + 40) % 14.4) - 7.2);
    if (T0 < F) stand(t, w, sway);
    else if (bodies) {
      if (!fallen) { fallen = true; parts.forEach((p, i) => { const b = bodies[i]; b.position.set(p.position.x, p.position.y, p.position.z); b.quaternion.set(p.quaternion.x, p.quaternion.y, p.quaternion.z, p.quaternion.w); b.velocity.set(.9, 0, 0); b.angularVelocity.set(0, 0, 0); });
        bodies[0].angularVelocity.set(.35, 0, -2.1); bodies[1].velocity.set(-.5, .2, 0); bodies[2].velocity.set(-.2, 0, 0); bodies[5].angularVelocity.set(1.2, .5, -1.5); bodies[5].velocity.set(.8, .8, .5);
        const add = (a, pa, b, pb) => { const c = new CANNON.PointToPointConstraint(bodies[a], pa, bodies[b], pb, 900); c.collideConnected = false; W.addConstraint(c); cons.push(c); };
        add(0, V(0, -.42, .13), 1, V(0, .47, 0)); add(0, V(0, -.42, -.13), 2, V(0, .47, 0)); add(0, V(0, .3, .3), 3, V(0, .27, 0)); add(0, V(0, .3, -.3), 4, V(0, .27, 0)); }
      if (dt) { const up = b => b.quaternion.vmult(V(0, 1, 0)), u0 = up(bodies[0]); [1, 2].forEach(i => { const x = up(bodies[i]).cross(u0), g = dt * 55; bodies[i].angularVelocity.set(bodies[i].angularVelocity.x + x.x * g, bodies[i].angularVelocity.y + x.y * g, bodies[i].angularVelocity.z + x.z * g); bodies[0].angularVelocity.set(bodies[0].angularVelocity.x - x.x * g * .4, bodies[0].angularVelocity.y - x.y * g * .4, bodies[0].angularVelocity.z - x.z * g * .4); }); W.step(1 / 60, dt, 3); }
      parts.forEach((p, i) => CG.sync(p, bodies[i]));
    }
    const near = T0 > 2.7 && T0 < 5.4, walk = T0 < 5.6; eye.updateWorldMatrix(true, false); const ep = root.worldToLocal(eye.getWorldPosition(new T.Vector3())); const reach = Math.max(.3, ob.position.x - .32 - ep.x);
    waves.forEach((r, n) => { const f = (t * .9 + n / 4) % 1; r.visible = walk && reach > .3; r.position.set(ep.x + f * Math.min(2.6, reach), ep.y, ep.z); r.scale.setScalar(.25 + f * 1.1); r.material.opacity = (1 - f) * .9; r.material.color.set(near ? 0xff6f59 : 0xc6f36b); });
    glove.emissiveIntensity = near ? 1.2 + Math.sin(t * 40) * .8 : 0; if (near) arms[0].position.y += Math.sin(t * 70) * .006;
    buzz.forEach((r, n) => { r.visible = near; const f = (t * 2 + n / 2) % 1; r.position.set(arms[0].position.x + .2, arms[0].position.y - .15, arms[0].position.z); r.scale.setScalar(.35 + f * .8); r.material.opacity = 1 - f; });
    const dn = T0 > F + 1.2, cl = T0 > F + 2.2; sos.forEach((r, n) => { r.visible = dn; const f = (t * .8 + n / 3) % 1; r.position.set(cane.position.x, .1 + f * .1, cane.position.z); r.scale.setScalar(.4 + f * 3); r.material.opacity = 1 - f; });
    phone.visible = cl; phone.rotation.z = cl ? Math.sin(t * 38) * .035 * (Math.sin(t * 3) > 0 ? 1 : 0) : 0; phone.scale.setScalar(cl ? smooth((T0 - F - 2.2) / .35) + .001 : .001); phone.position.set(1.95, 1.7, -.7);
    lb.son.visible = T0 > .5 && T0 < 2.7; lb.warn.visible = near; lb.fall.visible = dn && !cl; lb.call.visible = cl; ob.visible = ob.position.x > -4.5 && ob.position.x < 6;
  } };
};

/* Night road: each lamp wakes when a car reaches its infrared sensor. */
S.smartlume = () => {
  const root = new T.Group(); const asphalt = CG.canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#4a4f55'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 50 + Math.random() * 70; x.fillStyle = `rgba(${v},${v},${v + 5},.5)`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, [8, 2]);
  const road = new T.Mesh(new T.PlaneGeometry(24, 3.6), new T.MeshStandardMaterial({ map: asphalt, roughness: .5, metalness: .15 })); road.rotation.x = -Math.PI / 2; road.receiveShadow = true; root.add(road);
  const grass = new T.Mesh(new T.PlaneGeometry(40, 30), mat('#2c5a3f', { roughness: 1 })); grass.rotation.x = -Math.PI / 2; grass.position.y = -.02; root.add(grass);
  for (const z of [-1.9, 1.9]) root.add(box(24, .1, .2, mat('#9aa4a8', { roughness: .8 }), 0, .05, z)); for (let i = 0; i < 16; i++) root.add(box(.8, .01, .08, mat('#f2f2e6'), -11.2 + i * 1.5, .008, 0));
  // skyline with lit windows, stars
  const win = seed => CG.canvasTex(64, 128, (x, w, h) => { x.fillStyle = '#0a1417'; x.fillRect(0, 0, w, h); let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) for (let j = 0; j < 11; j++) { x.fillStyle = r() > .68 ? '#e8b85c' : '#13262a'; x.fillRect(6 + i * 11, 6 + j * 11, 6, 7); } });
  for (let i = 0; i < 11; i++) { const h = 1.6 + ((i * 37) % 23) / 9, tx = win(i * 97 + 11); const m = new T.MeshStandardMaterial({ color: 0x223034, map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .32, roughness: .9 }); root.add(mesh(new T.BoxGeometry(1.35, h, 1), m, -8.6 + i * 1.72, h / 2, -6.2 - (i % 3) * .7, false)); }
  const sg = new T.BufferGeometry(), sp = []; for (let i = 0; i < 140; i++) sp.push((Math.random() - .5) * 34, 3.5 + Math.random() * 9, -12); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); root.add(new T.Points(sg, new T.PointsMaterial({ color: 0xcfe3ff, size: .05, fog: false })));
  for (let i = 0; i < 7; i++) { const x = -7.5 + i * 2.5; root.add(cyl(.06, .08, .5, '#4e342e', x, .25, -3.2), sph(.42, mat('#1f5a38', { roughness: .95 }), x, .85, -3.2), sph(.3, mat('#26693f', { roughness: .95 }), x + .2, 1.15, -3.1)); }
  // lamps with sensors
  const X = [-4.8, -2.4, 0, 2.4, 4.8], lamps = X.map(x => { const metal = mat('#90a4ae', { metalness: .7, roughness: .35 }); root.add(cyl(.04, .06, 2.5, metal, x, 1.25, -2.05)); const arm = cyl(.03, .03, .9, metal, x, 2.5, -1.65); arm.rotation.x = Math.PI / 2; root.add(arm);
    const bulb = box(.2, .05, .4, mat('#fff3d0', { emissive: '#ffdf9a', emissiveIntensity: 0 }), x, 2.44, -1.25); root.add(box(.26, .07, .48, metal, x, 2.5, -1.25), bulb);
    const l = new T.SpotLight(0xffd694, 0, 6.5, .82, .7, 1.1); l.position.set(x, 2.42, -1.25); l.target.position.set(x, 0, -.35); root.add(l, l.target);
    const cm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { k: { value: 0 } }, vertexShader: 'varying float h; void main(){ h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying float h; uniform float k; void main(){ gl_FragColor = vec4(1.,.8,.45, k * .22 * h * h); }' });
    const c = new T.Mesh(new T.ConeGeometry(1.5, 2.4, 40, 1, true), cm); c.position.set(x, 1.22, -.85); c.rotation.x = -.2; root.add(c);
    const s = grp(box(.14, .22, .12, mat('#1565c0', { roughness: .4 }), x, .21, 1.95), sph(.035, glow('#ff6f59', 2), x, .25, 1.87)); root.add(s); const bm = new T.Mesh(new T.CylinderGeometry(.008, .008, 3.7, 6), new T.MeshBasicMaterial({ color: 0xff4a3a, transparent: true, opacity: .4 })); bm.rotation.x = Math.PI / 2; bm.position.set(x, .25, .02); root.add(bm);
    return { x, bulb, l, cm, led: s.children[1], bm, k: 0 }; });
  const car = c => { const m = mat(c, { metalness: .55, roughness: .22, envMapIntensity: .8 }), g = new T.Group(), body = new T.Group(); const sh = new T.Shape(); [[-.86, .16], [-.88, .4], [-.62, .46], [-.4, .7], [.22, .7], [.5, .46], [.86, .38], [.9, .16]].forEach((p, i) => i ? sh.lineTo(...p) : sh.moveTo(...p)); const geo = new T.ExtrudeGeometry(sh, { depth: .66, bevelEnabled: true, bevelSize: .035, bevelThickness: .04, bevelSegments: 3 }); geo.translate(0, 0, -.33); body.add(mesh(geo, m));
    const gl = mat('#5f8ea6', { roughness: .1, metalness: .3 }), ws = new T.Shape(); [[-.53, .48], [-.36, .66], [.18, .66], [.4, .48]].forEach((p, i) => i ? ws.lineTo(...p) : ws.moveTo(...p)); const wg = new T.ExtrudeGeometry(ws, { depth: .76, bevelEnabled: false }); wg.translate(0, 0, -.38); body.add(mesh(wg, gl)); for (const z of [-.24, .24]) body.add(box(.05, .09, .15, glow('#fff6da', 2.4), .91, .31, z), box(.05, .08, .16, glow('#ff2d20', 1.8), -.9, .34, z)); g.add(body);
    const ws2 = []; for (const x of [-.52, .54]) for (const z of [-.36, .36]) { const w = wheel(.16, .11, '#111', '#b0bec5'); w.position.set(x, .16, z); g.add(w); ws2.push(w); }
    const hb = new T.Mesh(new T.ConeGeometry(.5, 1.9, 28, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, vertexShader: 'varying float h; void main(){ h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying float h; void main(){ gl_FragColor = vec4(1.,.95,.8, .16 * h * h); }' })); hb.rotation.z = Math.PI / 2; hb.position.set(1.85, .24, 0); g.add(hb); root.add(g); g.userData = { body, w: ws2, y: 0, v: 0, a: 0, av: 0 }; return g; };
  const cars = [car('#e53935'), car('#1e88e5')]; cars[1].rotation.y = Math.PI; cars[0].position.z = .85; cars[1].position.z = -.85;
  root.add(at(label('IR sensors'), 2.4, .62, 2.35), at(label('Lamp wakes as the car passes'), 0, 3.15, -1.2), at(label('Arduino Uno'), -2.3, .62, 2.6)); const ard = CG.bake(K.uno(.0098)); ard.position.set(-2.3, .06, 2.6); root.add(ard);
  return { root, swing: .38, night: true, cam: [1.6, 3.3, 8.2], look: [0, 1.0, -.4], update(t, dt) {
    const p = [((t * 2.1 + 5) % 15) - 7.5, 7.5 - ((t * 1.55 + 11) % 15)]; cars.forEach((c, i) => { const u = c.userData; c.position.x = p[i]; u.w.forEach(w => w.rotation.z = -t * (i ? 1.55 : 2.1) / .16); if (dt) { const bump = Math.sin(t * 9 + i * 2) > .97 ? 5 : 0; u.v += (-90 * u.y - 7 * u.v + bump) * dt; u.y += u.v * dt; } u.body.position.y = u.y; u.body.rotation.z = u.v * .06; });
    lamps.forEach(l => { const hit = p.some(x => Math.abs(x - l.x) < 1.15); l.k += ((hit ? 1 : 0) - l.k) * (dt ? 1 - Math.exp(-dt * (hit ? 14 : 4)) : 1); l.l.intensity = l.k * 5.5; l.bulb.material.emissiveIntensity = l.k * 2.6; l.cm.uniforms.k.value = l.k; const b = p.some(x => Math.abs(x - l.x) < .9); l.bm.material.opacity = b ? .08 : .45; l.led.material.emissive.set(b ? '#c6f36b' : '#ff6f59'); });
  } };
};

const hemiScale = (scene, k) => scene.children.forEach(o => { if (o.isHemisphereLight) o.intensity *= k; });

/* ---------- viewer: lazy renderers, drag to rotate, pause offscreen ---------- */
const live = new Map();
function start(host) {
  if (live.has(host) || live.size >= MAX_LIVE) return;
  const key = host.dataset.s, make = S[key]; if (!make) return;
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' }); } catch (e) { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
  const scene = new T.Scene(); scene.background = new T.Color('#012820').convertSRGBToLinear(); scene.fog = new T.Fog(scene.background.getHex(), 16, 34);
  scene.add(new T.HemisphereLight(0xe6f5c8, 0x0b2e28, .75));
  const sun = new T.DirectionalLight(0xffffff, 1.05); sun.position.set(5, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); scene.add(sun);
  const rim = new T.DirectionalLight(0xc6f36b, .35); rim.position.set(-6, 4, -5); scene.add(rim);
  const env = window.CG && CG.env(renderer); if (env) { scene.environment = env; hemiScale(scene, .55); }
  const sc = make(); if (sc.night) { scene.environment = null; sun.intensity = .34; sun.color.set(0x9db8ff); rim.intensity = .12; scene.children.forEach(o => { if (o.isHemisphereLight) o.intensity = .42; }); }
  const spin = new T.Group(); spin.add(sc.root); scene.add(spin);
  const cam = new T.PerspectiveCamera(38, 16 / 9, .1, 100); cam.position.set(...sc.cam); cam.lookAt(...sc.look);
  const base = new T.Vector3(...sc.cam), look = new T.Vector3(...sc.look);
  const comp = window.CG && CG.composer(renderer, scene, cam, host.clientWidth || 640, host.clientHeight || 360, { strength: .38, radius: .45, threshold: .96 });
  const fin = comp && CG.finishPass(.75); if (fin) comp.addPass(fin);
  const cvs = renderer.domElement; cvs.className = 'c3d'; host.appendChild(cvs);
  const st = { renderer, scene, cam, sc, spin, comp, t: 0, last: performance.now(), raf: 0, yaw: 0, pitch: 0, tyaw: 0, tpitch: 0, drag: null, idle: 0 };
  const size = () => { const w = host.clientWidth, h = host.clientHeight || w * 9 / 16; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (comp) comp.setSize(w, h); };
  size(); st.ro = new ResizeObserver(() => { size(); if (RM) draw(); }); st.ro.observe(host);
  const draw = () => { spin.rotation.y = st.yaw; spin.rotation.x = st.pitch; if (!RM) { const b = st.t * .25; cam.position.set(base.x + Math.sin(b) * .25, base.y + Math.sin(b * .7) * .12, base.z + Math.cos(b) * .2); cam.lookAt(look); } comp ? comp.render() : renderer.render(scene, cam); };
  st.down = e => { st.drag = { x: e.clientX, y: e.clientY, yaw: st.tyaw, pitch: st.tpitch }; cvs.setPointerCapture?.(e.pointerId); host.classList.add('grab'); };
  st.move = e => { if (!st.drag) return; st.tyaw = st.drag.yaw + (e.clientX - st.drag.x) * .01; st.tpitch = Math.max(-.35, Math.min(.35, st.drag.pitch + (e.clientY - st.drag.y) * .004)); st.idle = 0; if (RM) { st.yaw = st.tyaw; st.pitch = st.tpitch; draw(); } };
  st.up = () => { st.drag = null; host.classList.remove('grab'); };
  cvs.addEventListener('pointerdown', st.down); cvs.addEventListener('pointermove', st.move); cvs.addEventListener('pointerup', st.up); cvs.addEventListener('pointercancel', st.up);
  cvs.style.touchAction = 'pan-y';
  const adapt = CG.adaptive ? CG.adaptive(renderer, pr => { if (comp) comp.setPixelRatio(pr); size(); }) : () => {};
  const loop = now => {
    const dt = Math.max(0, Math.min(.05, (now - st.last) / 1000)); st.last = now; adapt(dt); st.t += dt; st.idle += dt;
    if (!st.drag && st.idle > 2.5) { if (sc.swing) st.tyaw += (Math.sin(st.t * .3) * sc.swing - st.tyaw) * Math.min(1, dt * 1.2); else st.tyaw += dt * .12; }
    st.yaw += (st.tyaw - st.yaw) * .12; st.pitch += (st.tpitch - st.pitch) * .12;
    sc.update(st.t, dt); if (fin) fin.onTick(st.t); draw(); st.raf = requestAnimationFrame(loop);
  };
  if (RM) { sc.update(2.2, 0); draw(); } else st.raf = requestAnimationFrame(loop);
  host.classList.add('on3d'); live.set(host, st);
}
function stop(host) {
  const st = live.get(host); if (!st) return;
  cancelAnimationFrame(st.raf); st.ro.disconnect();
  st.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { const m = o.material; if (m.map) m.map.dispose(); m.dispose(); } });
  if (st.comp) { st.comp.renderTarget1.dispose(); st.comp.renderTarget2.dispose(); }
  st.renderer.dispose(); st.renderer.forceContextLoss?.(); st.renderer.domElement.remove();
  host.classList.remove('on3d'); live.delete(host);
}
const visible = new Set();
const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)); sync(); }, { rootMargin: '120px 0px' });
function sync() {
  for (const h of [...live.keys()]) if (!visible.has(h) || h.closest('.pv').hidden || !h.isConnected) stop(h);
  for (const h of visible) if (!h.closest('.pv').hidden && h.isConnected) start(h);
}
function attach() { document.querySelectorAll('.h3d').forEach(h => { if (!h.dataset.obs) { h.dataset.obs = 1; io.observe(h); } }); for (const h of [...live.keys()]) if (!h.isConnected) stop(h); sync(); }
window.attach3d = attach;
document.addEventListener('click', e => { if (e.target.closest('.mt button,.pfil button')) setTimeout(attach, 30); });
attach();
}
}
