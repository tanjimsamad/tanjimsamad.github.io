/* Shared rendering helpers: studio reflections, bloom, procedural textures. */
{
const T = window.THREE;
if (T) {
  const envCache = new WeakMap();
  const CG = {
    /* Image-based lighting from three.js RoomEnvironment, for realistic reflections. */
    env(renderer) {
      if (!T.RoomEnvironment || !T.PMREMGenerator) return null;
      if (envCache.has(renderer)) return envCache.get(renderer);
      const pm = new T.PMREMGenerator(renderer);
      const tex = pm.fromScene(new T.RoomEnvironment(), .04).texture;
      pm.dispose(); envCache.set(renderer, tex); return tex;
    },
    /* Bloom post-processing for emissive parts (LEDs, screens, scan beams). */
    composer(renderer, scene, cam, w, h, { strength = .55, radius = .45, threshold = .82 } = {}) {
      if (!T.EffectComposer || !T.UnrealBloomPass) return null;
      let rt;
      try {
        if (renderer.capabilities.isWebGL2 && T.WebGLMultisampleRenderTarget) {
          rt = new T.WebGLMultisampleRenderTarget(w, h, { format: T.RGBAFormat, encoding: T.sRGBEncoding });
          rt.samples = 4;
        }
      } catch (e) { rt = undefined; }
      const c = new T.EffectComposer(renderer, rt);
      c.addPass(new T.RenderPass(scene, cam));
      const bloom = new T.UnrealBloomPass(new T.Vector2(w, h), strength, radius, threshold);
      c.addPass(bloom); c.bloom = bloom;
      return c;
    },
    canvasTex(w, h, draw, repeat) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
      if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); }
      return t;
    },
    wood(repeat = [1, 1]) {
      return CG.canvasTex(512, 256, (x, w, h) => {
        x.fillStyle = '#b98a5a'; x.fillRect(0, 0, w, h);
        for (let i = 0; i < 90; i++) {
          const y = Math.random() * h, a = .05 + Math.random() * .12;
          x.strokeStyle = `rgba(${90 + Math.random() * 40},${55 + Math.random() * 25},25,${a})`; x.lineWidth = 1 + Math.random() * 3;
          x.beginPath(); x.moveTo(0, y); for (let k = 0; k <= w; k += 32) x.lineTo(k, y + Math.sin(k / 70 + i) * 4); x.stroke();
        }
      }, repeat);
    },
    tiles(repeat = [8, 8]) {
      return CG.canvasTex(256, 256, (x, w, h) => {
        x.fillStyle = '#d9d4cb'; x.fillRect(0, 0, w, h);
        for (let i = 0; i < 2000; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * .035})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
        x.strokeStyle = 'rgba(120,112,100,.55)'; x.lineWidth = 3; x.strokeRect(0, 0, w, h);
      }, repeat);
    },
    gearGeo(teeth = 12, r = .2, depth = .05, toothH = .04) {
      const s = new T.Shape();
      for (let i = 0; i < teeth * 2; i++) {
        const a0 = i / (teeth * 2) * Math.PI * 2, a1 = (i + 1) / (teeth * 2) * Math.PI * 2, rr = i % 2 ? r : r + toothH;
        const p = (a, R) => [Math.cos(a) * R, Math.sin(a) * R];
        if (i === 0) s.moveTo(...p(a0, rr)); else s.lineTo(...p(a0, rr));
        s.lineTo(...p(a1, rr));
      }
      const hole = new T.Path(); hole.absarc(0, 0, r * .25, 0, Math.PI * 2, true); s.holes.push(hole);
      const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 1 });
      g.center(); return g;
    },

    /* Rounded-edge box geometry (soft highlights on edges, like a CG render). */
    rbox(w, h, d, r) {
      const m = Math.min(w, h, d); r = r == null ? Math.min(.05, m * .14) : r;
      if (T.RoundedBoxGeometry && m > .04) return new T.RoundedBoxGeometry(w, h, d, 3, r);
      return new T.BoxGeometry(w, h, d);
    },
    /* Final grade: vignette, gentle film grain and warm/cool split toning. */
    finishPass(strength = 1) {
      if (!T.ShaderPass) return null;
      const p = new T.ShaderPass({
        uniforms: { tDiffuse: { value: null }, time: { value: 0 }, amt: { value: strength } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        fragmentShader: `uniform sampler2D tDiffuse; uniform float time; uniform float amt; varying vec2 vUv;
          float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
          void main(){ vec4 c = texture2D(tDiffuse, vUv);
            vec2 q = vUv - .5; float v = smoothstep(.85, .25, length(q * vec2(1.1, 1.))); c.rgb *= mix(1., .72 + .28 * v, amt);
            float l = dot(c.rgb, vec3(.299,.587,.114)); c.rgb += amt * (vec3(.012,.004,-.01) * l - vec3(.004,-.002,-.008) * (1. - l));
            c.rgb += amt * (h(vUv * 1000. + time) - .5) * .028; gl_FragColor = c; }`
      });
      p.onTick = t => p.uniforms.time.value = t % 100;
      return p;
    },
    /* Physics world (cannon.js) with sensible defaults. */
    world(g = -9.82) {
      if (!window.CANNON) return null;
      const w = new CANNON.World(); w.gravity.set(0, g, 0); w.broadphase = new CANNON.NaiveBroadphase(); w.solver.iterations = 12; w.allowSleep = true;
      const m = new CANNON.Material('d'); w.defaultContactMaterial = new CANNON.ContactMaterial(m, m, { friction: .45, restitution: .25 }); w.defaultMaterial = m;
      return w;
    },
    sBox(world, w, h, d, x, y, z, mass = 0, ry = 0) {
      const b = new CANNON.Body({ mass, shape: new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)), position: new CANNON.Vec3(x, y, z) });
      if (ry) b.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), ry);
      b.material = world.defaultMaterial; b.sleepSpeedLimit = .08; b.sleepTimeLimit = .6; world.addBody(b); return b;
    },
    sync(mesh, body) { mesh.position.set(body.position.x, body.position.y, body.position.z); mesh.quaternion.set(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w); },
    /* simple ballistic particle system (dust, sparks) */
    particles(n, color, size = .06) {
      const g = new T.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
      const m = new T.PointsMaterial({ size: size * 1.5, map: CG._dot || (CG._dot = CG.canvasTex(32, 32, x => { const q = x.createRadialGradient(16, 16, 1, 16, 16, 15); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 32, 32); })), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .9 });
      const pts = new T.Points(g, m); pts.frustumCulled = false;
      const P = [...Array(n)].map(() => ({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1 }));
      const base = new T.Color(color);
      let k = 0;
      pts.emit = (x, y, z, vx, vy, vz, life = 1) => { const p = P[k = (k + 1) % n]; Object.assign(p, { x, y, z, vx, vy, vz, life, max: life }); };
      pts.step = (dt, grav = -3, drag = 1.5, floor = 0, bounce = .3) => {
        P.forEach((p, i) => { if (p.life <= 0) { pos[i * 3 + 1] = -99; return; }
          p.life -= dt; p.vy += grav * dt; const f = Math.exp(-drag * dt); p.vx *= f; p.vz *= f;
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < floor) { p.y = floor; p.vy *= -bounce; p.vx *= .6; p.vz *= .6; }
          const a = Math.max(0, p.life / p.max); pos.set([p.x, p.y, p.z], i * 3); col.set([base.r * a, base.g * a, base.b * a], i * 3); });
        g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; };
      return pts;
    },
    ease: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    clamp01: t => Math.max(0, Math.min(1, t))
  };
  window.CG = CG;
}
}
