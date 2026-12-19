/* 3D hardware and concept models for the project cards (three.js r128). */
{
if (!window.THREE) { /* library missing: the SVG drawings stay */ }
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
  const p = new T.Mesh(new T.PlaneGeometry(size, size), mat(c, { roughness: .95 })); p.rotation.x = -Math.PI / 2; p.receiveShadow = true; g.add(p);
  const gh = new T.GridHelper(size, size * 2, 0x1f6b5f, 0x14463f); gh.position.y = .002; gh.material.transparent = true; gh.material.opacity = .45; g.add(gh);
  return g;
}

/* ---------- scenes: each returns {root, update(t,dt), cam:[x,y,z], look:[x,y,z]} ---------- */
const S = {};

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
  const cartons = []; for (let i = 0; i < 5; i++) {
    const c = grp(box(.8, .55, .6, mat('#fafafa', { roughness: .75 })));
    const band = box(.6, .012, .2, mat('#1565c0'), 0, .28, 0); c.add(band); c.add(box(.45, .012, .08, mat('#90a4ae'), 0, .28, .2));
    const edges = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(.92, .67, .72)), new T.LineBasicMaterial({ color: 0xc6f36b })); c.add(edges);
    const body = W ? CG.sBox(W, .8, .55, .6, -99, -5, 0, 1.2) : null; if (body) { body.allowSleep = false; body.sleep(); }
    c.userData = { body, edges, band, bad: false, alive: false, kicked: false, age: 0 }; c.visible = false; root.add(c); cartons.push(c);
  }
  // camera gantry + scan beam
  root.add(box(.12, 2.6, .12, '#78909c', 0, 1.6, -1.05, { metalness: .7, roughness: .3 }), box(.12, .12, 1.2, '#78909c', 0, 2.85, -.5, { metalness: .7, roughness: .3 }));
  const cam = grp(box(.42, .3, .34, mat('#263238', { roughness: .3, metalness: .3 })), (() => { const l = cyl(.11, .13, .14, mat('#0d47a1', { metalness: .6, roughness: .15 })); l.position.y = -.2; return l; })());
  cam.position.set(0, 2.62, 0); root.add(cam);
  const beam = new T.Mesh(new T.ConeGeometry(.7, 1.75, 32, 1, true), new T.MeshBasicMaterial({ color: 0xc6f36b, transparent: true, opacity: .1, side: T.DoubleSide, depthWrite: false }));
  beam.position.set(0, 1.62, 0); root.add(beam);
  const sx = 2.6;
  root.add(box(.32, .4, .25, mat('#1565c0', { roughness: .3 }), sx, 1.0, -.95));
  const armPivot = new T.Group(); armPivot.position.set(sx, 1.08, -.82); armPivot.add(box(.08, .06, .95, mat('#eceff1', { roughness: .3 }), 0, 0, .45)); root.add(armPivot);
  const ard = pcb(.9, .6, '#0b5fa5'); ard.position.set(-2.2, .03, -1.7); root.add(ard);
  root.add(wire([[-2.2, .1, -1.4], [-1.2, .3, -1.3], [1.6, .4, -1.2], [sx, .9, -.95]], '#ff6f59'));
  const lap = grp(box(1.3, .05, .9, '#2b2f33', 0, 0, 0));
  const scr = grp(box(1.3, .85, .04, '#2b2f33'), box(1.2, .75, .01, glow('#0e2a24', .6), 0, 0, .025));
  [[-.25, .05, '#c6f36b'], [.25, -.1, '#ff6f59']].forEach(([x, y, c]) => { const r = new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(.3, .25)), new T.LineBasicMaterial({ color: c })); r.position.set(x, y, .035); scr.add(r); });
  scr.position.set(0, .42, -.45); scr.rotation.x = -.2; lap.add(scr); lap.position.set(-2.4, .03, 1.5); lap.rotation.y = .5; root.add(lap);
  root.add(at(label('Camera + YOLOv11'), 0, 3.25, 0), at(label('Servo reject gate'), sx + .1, 1.7, -1.05), at(label('Arduino'), -2.2, .6, -1.7), at(label('Reject bin', { border: '#ff6f59' }), BX, 1.0, BZ + .4), at(label('Laptop: live detections'), -2.4, 1.35, 1.6));
  let spawnT = 0, n = 0, swing = 0;
  const spawn = () => { const c = cartons.find(c => !c.userData.alive); if (!c || !W) return; if (cartons.some(o => o.userData.alive && o.userData.body.position.x < -2.3 && o.userData.body.position.y > .7)) { spawnT = .3; return; } const u = c.userData, b = u.body;
    u.bad = (n++ % 3) === 1; u.alive = true; u.kicked = false; u.age = 0; c.visible = true;
    u.band.material.color.set(u.bad ? '#b8a27a' : '#1565c0'); u.band.rotation.y = u.bad ? .3 : 0; u.edges.material.color.set(u.bad ? 0xff6f59 : 0xc6f36b);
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
      if (u.bad && !u.kicked && p.x > sx - .05) { u.kicked = true; swing = 1; b.velocity.set(.1, 1.7, 2.55); b.angularVelocity.set(3.2, .3, -.6); }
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
  const acr = new T.MeshPhysicalMaterial({ color: 0xcfe8ff, transparent: true, opacity: .2, roughness: .05, metalness: 0, clearcoat: 1, envMapIntensity: .8 });
  bodyG.add(box(1.2, 2.2, .9, acr, 0, 1.15, 0));
  bodyG.add(box(1.22, .05, .92, '#cfd8dc', 0, .05, 0), box(1.22, .05, .92, '#cfd8dc', 0, 2.25, 0));
  const uno = pcb(.9, .6, '#0b5fa5'); uno.position.set(0, 1.55, 0); bodyG.add(uno);
  const l298 = grp(box(.6, .05, .6, '#c62828', 0, 0, 0), box(.3, .35, .25, mat('#212121', { metalness: .3 }), 0, .2, 0)); l298.position.set(0, .95, 0); bodyG.add(l298);
  const mpu = pcb(.32, .22, '#283593', '#111', false); mpu.position.set(0, 2.0, 0); bodyG.add(mpu);
  bodyG.add(box(.8, .25, .4, '#37474f', 0, .35, 0));
  for (const z of [-.5, .5]) bodyG.add(box(.35, .3, .3, mat('#fdd835', { roughness: .5 }), 0, .2, z * 1.05));
  bodyG.add(wire([[.3, 1.0, .2], [.5, 1.3, .3], [.3, 1.55, .2]], '#ff6f59', .018), wire([[-.3, 1.0, -.2], [-.5, 1.6, -.3], [-.1, 2.0, -.05]], '#c6f36b', .018));
  const wl = wheel(.42, .26, '#1b1b1b', '#fbc02d'), wr = wheel(.42, .26, '#1b1b1b', '#fbc02d');
  wl.position.set(0, 0, .72); wr.position.set(0, 0, -.72); pivot.add(wl, wr);
  const sp = new T.Mesh(new T.CylinderGeometry(.01, .01, 3, 6), new T.MeshBasicMaterial({ color: 0xc6f36b, transparent: true, opacity: .45 })); sp.position.y = 1.9; root.add(sp);
  bodyG.add(at(label('MPU gyro'), 1.25, 2.05, 0), at(label('Arduino Uno'), 1.35, 1.55, 0), at(label('L298N driver'), 1.35, .98, 0));
  root.add(at(label('Setpoint: upright'), .2, 3.55, 0));
  // push arrow
  const arrow = grp(cyl(.04, .04, .7, glow('#ff6f59', 1.2), 0, 0, 0), (() => { const c = mesh(new T.ConeGeometry(.12, .25, 16), glow('#ff6f59', 1.2)); c.position.y = .45; return c; })());
  root.add(arrow); const pushL = label('push!', { border: '#ff6f59' }); root.add(pushL);
  // live readout (updated a few times a second)
  let ro = label('θ  0.0°   u  0.0'); root.add(at(ro, -2.1, 3.05, 0)); let roT = 0;
  const refresh = (th, u) => { root.remove(ro); ro.material.map.dispose(); ro.material.dispose(); ro = label(`θ ${(th * 57.3).toFixed(1)}°  ·  u ${u.toFixed(1)} m/s²`, { border: '#ff6f59' }); at(ro, -2.1, 3.05, 0); root.add(ro); };
  // inverted pendulum on wheels, PID + position hold (simulated at 240 Hz)
  const g = 9.81, L = 1.0, K = { p: 35, i: 1, d: 9, x: 2, v: 3 };
  let th = .05, w = 0, x = 0, v = 0, I = 0, u = 0, nextPush = 2.5, pushDir = 1, pushT = 0;
  return { root, cam: [3.4, 3.0, 6.0], look: [0, 1.4, 0], update(t, dt) {
    if (t > nextPush) { w += .95 * pushDir; pushDir *= -1; nextPush = t + 3.8; pushT = .45; }
    let acc = dt; while (acc > 1e-6) { const h = Math.min(1 / 240, acc); acc -= h;
      I += th * h; u = Math.max(-14, Math.min(14, K.p * th + K.i * I + K.d * w + K.x * x + K.v * v));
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
  const root = grp(ground(14, '#2a1f17'));
  const W = CG.world();
  root.add(box(7, .2, 4.4, mat('#6d4c41', { roughness: .95 }), .6, .1, 0));
  const walls = [[.6, -2.25, 7, .1], [.6, 2.25, 7, .1], [-2.95, 0, .1, 4.4], [4.15, 0, .1, 4.4]];
  walls.forEach(([x, z, w, d]) => { root.add(box(w, .5, d, mat('#8d6e63', { roughness: .8 }), x, .45, z)); if (W) CG.sBox(W, w, .9, d, x, .45, z); });
  if (W) CG.sBox(W, 7, .2, 4.4, .6, .1, 0);
  const bot = new T.Group();
  bot.add(box(1.4, .38, 1.1, mat('#b0bec5', { metalness: .9, roughness: .22 }), 0, .45, 0));
  const wedgeG = new T.BufferGeometry(); wedgeG.setAttribute('position', new T.BufferAttribute(new Float32Array([
    .7, .26, -.55, .7, .26, .55, 1.35, .02, -.55, 1.35, .02, -.55, .7, .26, .55, 1.35, .02, .55,
    .7, .26, -.55, 1.35, .02, -.55, .7, .02, -.55, .7, .26, .55, .7, .02, .55, 1.35, .02, .55]), 3)); wedgeG.computeVertexNormals();
  const wedge = mesh(wedgeG, mat('#cfd8dc', { metalness: .95, roughness: .18, side: T.DoubleSide })); wedge.position.y = .3; bot.add(wedge);
  const top = pcb(.6, .4, '#0b5fa5'); top.position.set(-.2, .66, 0); bot.add(top);
  const bw = [[-.4, .6], [-.4, -.6], [.4, .6], [.4, -.6]].map(([x, z]) => { const w = wheel(.24, .16, '#0d47a1', '#1e88e5'); w.position.set(x, .3, z); bot.add(w); return w; });
  bot.add(at(label('Arduino Mega'), -.2, 1.15, 0)); root.add(bot);
  // kinematic body for the bot: pushes loose debris with real contacts
  let botB = null;
  if (W) { botB = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC }); botB.addShape(new CANNON.Box(new CANNON.Vec3(.7, .25, .55)), new CANNON.Vec3(0, .45, 0));
    botB.addShape(new CANNON.Box(new CANNON.Vec3(.3, .08, .55)), new CANNON.Vec3(1.0, .28, 0), new CANNON.Quaternion().setFromAxisAngle(new CANNON.Vec3(0, 0, 1), -.35)); W.addBody(botB); }
  // loose debris: crates and balls
  const debris = [];
  const addD = (kind, x, z) => { let m, b; if (kind === 'b') { m = sph(.2, mat('#ff6f59', { roughness: .35, metalness: .1 }), 0, 0, 0); b = W && new CANNON.Body({ mass: .5, shape: new CANNON.Sphere(.2) }); }
    else { m = box(.4, .4, .4, mat('#c69c6d', { roughness: .85 }), 0, 0, 0); b = W && new CANNON.Body({ mass: .7, shape: new CANNON.Box(new CANNON.Vec3(.2, .2, .2)) }); }
    root.add(m); if (b) { b.linearDamping = .15; b.angularDamping = .2; W.addBody(b); } debris.push({ m, b, home: [x, z], kind }); };
  [['c', 2.2, -.9], ['c', 2.2, .9], ['b', 3.0, 0], ['c', -1.6, .4], ['b', -1.2, -1.2], ['c', 1.2, 1.5]].forEach(d => addD(...d));
  const reset = () => debris.forEach(d => { if (!d.b) return; d.b.position.set(d.home[0], .45 + (d.kind === 'b' ? 0 : .02), d.home[1]); d.b.velocity.set(0, 0, 0); d.b.angularVelocity.set(0, 0, 0); d.b.quaternion.set(0, 0, 0, 1); d.b.wakeUp(); });
  reset();
  const sparks = CG.particles(160, '#ffb74d', .07); root.add(sparks);
  const tx = grp(box(.9, 1.2, .35, mat('#263238', { roughness: .5 }), 0, 0, 0), cyl(.03, .03, .9, '#90a4ae', .3, .95, 0));
  const st1 = cyl(.05, .05, .25, '#e0e0e0', -.2, .1, .22), st2 = cyl(.05, .05, .25, '#e0e0e0', .2, .1, .22); st1.rotation.x = st2.rotation.x = Math.PI / 2; tx.add(st1, st2);
  tx.position.set(-3.9, 1.2, 1.8); tx.rotation.y = .6; root.add(tx); root.add(at(label('FlySky transmitter'), -3.9, 2.55, 1.8));
  const rings = [0, 1, 2].map(() => { const r = ringPulse(); r.rotation.y = Math.PI / 2; root.add(r); return r; });
  root.add(at(label('ROBOTRONICS 2.0 arena'), .6, 1.3, -2.3));
  let px = 0, pz = 0, pyaw = 0, nextReset = 14;
  return { root, cam: [4.5, 5.2, 7], look: [0, .4, 0], update(t, dt) {
    const x = .6 + Math.sin(t * .8) * 2.3, z = Math.sin(t * .4) * 1.1;
    const vx = (x - px) / Math.max(dt, 1e-3), vz = (z - pz) / Math.max(dt, 1e-3);
    const yaw = Math.atan2(-vz, vx || 1e-4); const ya = isFinite(yaw) && Math.hypot(vx, vz) > .05 ? yaw : pyaw;
    bot.position.set(x, 0, z); bot.rotation.y = ya;
    if (botB && dt > 0) { botB.position.set(x, 0, z); botB.velocity.set(vx, 0, vz); botB.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), ya); }
    bw.forEach(w => w.rotation.z = -t * 8);
    st1.rotation.z = Math.sin(t * .8) * .5; st2.rotation.z = Math.sin(t * .4) * .4;
    rings.forEach((r, i) => { const k = (t * .7 + i / 3) % 1; r.position.set(-3.6 + k * 3.2, 1.9, 1.8 - k * 1.4); r.scale.setScalar(.6 + k * 1.6); r.material.opacity = 1 - k; });
    if (W && dt > 0) {
      W.step(1 / 90, dt, 4);
      debris.forEach(d => { CG.sync(d.m, d.b); const dx = d.b.position.x - x, dz = d.b.position.z - z;
        if (Math.hypot(dx, dz) < 1.3 && d.b.velocity.length() > 1.2) for (let i = 0; i < 2; i++) sparks.emit(d.b.position.x, d.b.position.y, d.b.position.z, (Math.random() - .5) * 3, 1.5 + Math.random() * 2, (Math.random() - .5) * 3, .5); });
      if (t > nextReset) { reset(); nextReset = t + 14; }
    }
    sparks.step(dt, -9, .5, .2, .2);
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
  tr.add(box(1.6, .5, .8, '#d32f2f', 0, .75, 0, { roughness: .35, metalness: .2 }));
  tr.add(box(.7, .3, .7, '#c62828', .75, .62, 0));
  const cab = grp(box(.75, .75, .78, mat('#b71c1c', { roughness: .35 }), -.3, 1.38, 0), box(.7, .55, .8, mat('#90caf9', { transparent: true, opacity: .55, roughness: .05, metalness: .2 }), -.3, 1.42, 0));
  tr.add(cab, box(.82, .06, .86, '#424242', -.3, 1.78, 0), cyl(.05, .05, .5, '#333', .5, 1.2, .2));
  const wh = [[-.45, .55, .5, .28], [-.45, .55, -.5, .28], [.7, .33, .45, .18], [.7, .33, -.45, .18]].map(([x, r, z, w]) => { const g = wheel(r, w, '#1b1b1b', '#fbc02d'); g.position.set(x, r, z); tr.add(g); return g; });
  const esp = pcb(.36, .26, '#1a237e'); esp.position.set(-.3, 1.83, 0); tr.add(esp);
  const led = sph(.04, glow('#c6f36b', 2), -.18, 1.9, .08); tr.add(led);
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
      if (dt > 0) for (let i = 0; i < 3; i++) { const bx = x - fx * .7 + rx * (Math.random() > .5 ? .5 : -.5), bz = z - fz * .7 + rz * (Math.random() > .5 ? .5 : -.5);
        dust.emit(bx, H(bx, bz) + .1, bz, -fx * .6 + (Math.random() - .5) * .8, .5 + Math.random() * .7, -fz * .6 + (Math.random() - .5) * .8, 1.4 + Math.random()); } }
    dust.step(dt, -.25, 1.2, -1, 0);
    wh.forEach(w => w.rotation.z = -t * 3);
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
  const sc = make(); const spin = new T.Group(); spin.add(sc.root); scene.add(spin);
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
  const loop = now => {
    const dt = Math.max(0, Math.min(.05, (now - st.last) / 1000)); st.last = now; st.t += dt; st.idle += dt;
    if (!st.drag && st.idle > 2.5) st.tyaw += dt * .12;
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
