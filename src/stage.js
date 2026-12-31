// The arrow, the names along it, the wooden frames, the camera and the old-film finish.
// Units: the shaft lies along x, the collar of the arrowhead sits at x = 0, the tip points right.
import * as THREE from 'three';

const R = .094;            // shaft radius
const FONT = .74;          // size of the names
const CAP = .71 * FONT;    // height of a capital letter
const SPOTS = [{ x: -5.7, up: true }, { x: -4.3 }, { x: -2.8, up: true }, { x: -1.72 }]; // zigzag: over, under, over, under
const rad = THREE.MathUtils.degToRad;

export function createStage(canvas, categories, still) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  gl.autoClear = false;
  const scene = new THREE.Scene(), clean = new THREE.Scene(); // `clean` is drawn after the film finish, so words and work stay sharp
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 200);
  const arrow = new THREE.Group(), words = new THREE.Group();
  arrow.rotation.z = words.rotation.z = rad(-3);
  scene.add(arrow); clean.add(words);

  // ---------- Textures ----------
  const manager = new THREE.LoadingManager(), loader = new THREE.TextureLoader(manager);
  const tex = (file, colour) => {
    const t = loader.load(`assets/${file}.jpg`);
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.MirroredRepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    return t;
  };
  const surface = (name, extra) => new THREE.MeshStandardMaterial({ map: tex(name + '-colour', true), roughnessMap: tex(name + '-rough'), ...extra });
  const wood = surface('shaft'); wood.bumpMap = wood.map; wood.bumpScale = 1.2;
  const cone = surface('cone', { metalness: 1 });
  const face = surface('face', { metalness: 1, envMapIntensity: 1.5, normalMap: tex('face-normal') }); face.color.setScalar(2.2);
  const edge = new THREE.MeshStandardMaterial({ color: '#d8c8c0', metalness: 1, roughness: .34 });
  const frameWood = surface('frame'); frameWood.bumpMap = frameWood.map; frameWood.bumpScale = 1.6; frameWood.color.setScalar(2.4);
  const cord = new THREE.MeshStandardMaterial({ color: '#d9c7b4', roughness: .85 });
  const board = new THREE.MeshStandardMaterial({ color: '#1b1518', roughness: .95 });

  // ---------- Arrow ----------
  function turned(profile, u) { // a shape turned on a lathe around x
    const seg = 48, pos = [], uv = [], idx = [], n = profile.length;
    for (let i = 0; i <= seg; i++) for (const [x, r] of profile) {
      const a = i / seg * Math.PI * 2;
      pos.push(x, r * Math.cos(a), r * Math.sin(a)); uv.push(u(x), i / seg);
    }
    for (let i = 0; i < seg; i++) for (let k = 0; k < n - 1; k++) { const p = i * n + k; idx.push(p, p + n, p + n + 1, p, p + n + 1, p + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  const mesh = (g, m, parent = arrow) => { const o = new THREE.Mesh(g, m); parent.add(o); return o; };
  wood.side = cone.side = edge.side = THREE.DoubleSide;
  mesh(turned([[-90, R], [-30, R], [-12, R], [-6, R], [-.05, R], [-.03, R]], (x) => (x + 8.03) / 8), wood);
  const head = new THREE.Group(); head.scale.x = 1.24; head.rotation.x = rad(12); arrow.add(head);
  mesh(turned([[-.05, R], [-.045, R * 1.09], [-.02, R * 1.1], [-.008, R * 1.04], [0, R], [.03, R * 1.02], [.09, R * .98], [.18, .082], [.32, .066], [.46, .05], [.6, .034], [.66, .024], [.685, .012], [.692, 0]], (x) => (x + .05) / .74), cone, head);
  {
    const curve = (p, c, q, n) => new THREE.QuadraticBezierCurve(new THREE.Vector2(...p), new THREE.Vector2(...c), new THREE.Vector2(...q)).getPoints(n);
    const half = [...curve([.955, 0], [.6, .205], [.135, .335], 40), ...curve([.135, .335], [.1, .13], [0, .085], 18).slice(1)];
    const out = [...half, ...half.slice(1).reverse().map((p) => new THREE.Vector2(p.x, -p.y))], n = out.length;
    const inner = out.map((p, i) => {
      const t = out[(i + 1) % n].clone().sub(out[(i + n - 1) % n]).normalize(), nrm = new THREE.Vector2(-t.y, t.x);
      if (nrm.dot(new THREE.Vector2(.42, 0).sub(p)) < 0) nrm.negate();
      const ground = i <= 40 || i >= n - 40;
      return p.clone().addScaledVector(nrm, (ground ? .04 : .01) * (p.x > .86 ? Math.max(.12, (.955 - p.x) / .095) : 1));
    });
    const tris = THREE.ShapeUtils.triangulateShape(inner, []);
    for (const s of [1, -1]) {
      const f = [], uv = [], e = [];
      for (const t of tris) for (const i of s > 0 ? t : [...t].reverse()) { const p = inner[i]; f.push(p.x, p.y, .014 * s); uv.push(p.x / .96, (p.y + .34) / .68); }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = [out[i].x, out[i].y, 0], b = [out[j].x, out[j].y, 0], c = [inner[j].x, inner[j].y, .014 * s], d = [inner[i].x, inner[i].y, .014 * s];
        e.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
      const make = (v) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      const fg = make(f).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)), eg = make(e);
      fg.computeVertexNormals(); eg.computeVertexNormals();
      mesh(fg, face, head); mesh(eg, edge, head);
    }
  }

  // ---------- Light: the blurred backdrop plus two soft lamps, as reflections ----------
  const backdrop = loader.load('assets/backdrop.jpg');
  backdrop.mapping = THREE.EquirectangularReflectionMapping; backdrop.colorSpace = THREE.SRGBColorSpace;
  scene.background = backdrop; const BACK = Math.PI / 2 + rad(6); scene.backgroundRotation.y = BACK;
  const sun = new THREE.DirectionalLight('#ffd2b4', 2.6); sun.position.set(.6, 3, 2.2); scene.add(sun);
  function reflections() {
    const room = new THREE.Scene(), pm = new THREE.PMREMGenerator(gl);
    room.background = backdrop; room.backgroundRotation.copy(scene.backgroundRotation);
    const lamp = (w, h, p, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); room.add(m); };
    lamp(16, 1.8, [0, 5, 3.2], '#ffd0b0', 13); lamp(2.2, 3, [-5, 1.6, 4.6], '#ffc4a4', 7); lamp(14, 2, [0, -2.6, -5], '#c4b4ff', 2.2); lamp(13, 1.5, [0, 2.6, 5.2], '#dccbe8', 2.6); lamp(3, 2.4, [4.5, 2.4, 4.2], '#d8d0ff', 4);
    scene.environment = pm.fromScene(room, .015, .1, 50).texture;
    pm.dispose();
  }

  // ---------- Words ----------
  function word(text, size, weight = 900) {
    const px = 260, c = document.createElement('canvas'), x = c.getContext('2d'), font = `${weight} ${px}px "Hanken Grotesk", system-ui, sans-serif`;
    x.font = font; if ('letterSpacing' in x) x.letterSpacing = '-6px';
    const w = Math.ceil(x.measureText(text).width) + 24;
    c.width = w; c.height = Math.ceil(px * 1.12);
    x.font = font; if ('letterSpacing' in x) x.letterSpacing = '-6px';
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(text, w / 2, px * .82);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const k = size / px, g = new THREE.PlaneGeometry(w * k, c.height * k);
    g.translate(0, (px * .82 - c.height / 2) * k, 0); // origin on the baseline
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false }));
    m.userData.w = (w - 24) * k;
    return m;
  }

  // ---------- Frames ----------
  const bar = (len, side, depth) => { // one mitred side of a frame, its inner edge along y = 0
    const s = new THREE.Shape([[-len / 2 - side, side], [-len / 2, 0], [len / 2, 0], [len / 2 + side, side]].map((p) => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelSize: .012, bevelThickness: .018, bevelSegments: 3 });
    const p = g.attributes.position, uv = g.attributes.uv, off = Math.random();
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.6 + off, (p.getY(i) + p.getZ(i)) / .15);
    return g;
  };
  let sets = [], tall = null;
  const media = new THREE.TextureLoader(); media.setCrossOrigin('anonymous');
  function hang(mat, work, ratio) { // put a picture or clip in the frame, cropped to fill it
    const fit = (t, w, h) => {
      t.colorSpace = THREE.SRGBColorSpace;
      const r = w / h; if (r > ratio) { t.repeat.x = ratio / r; t.offset.x = (1 - t.repeat.x) / 2; } else { t.repeat.y = r / ratio; t.offset.y = (1 - t.repeat.y) / 2; }
      mat.map = t; mat.opacity = 1; mat.needsUpdate = true; wake();
    };
    const src = work.image || (work.youtube && `https://i.ytimg.com/vi/${work.youtube}/hqdefault.jpg`), file = work.loop || work.video;
    const v = file && Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true });
    let moving = false;
    if (src) media.load(src, (t) => { if (moving) t.dispose(); else fit(t, t.image.width, t.image.height); }, undefined, () => {});
    if (!v) return null;
    v.dataset.src = file; // downloaded when its category opens
    v.addEventListener('playing', () => { moving = true; mat.map?.dispose(); fit(new THREE.VideoTexture(v), v.videoWidth, v.videoHeight); }, { once: true });
    return v;
  }
  function buildFrames() {
    for (const s of sets) for (const g of [s.solid, s.flat]) { g.removeFromParent(); g.traverse((o) => { o.geometry?.dispose(); if (g === s.flat) { o.material?.map?.dispose(); o.material?.dispose(); } }); }
    for (const s of sets) for (const v of s.videos) if (v) { v.pause(); v.removeAttribute('src'); }
    const SIDE = .1, GAP = .14;
    sets = categories.map((cat, i) => {
      const solid = new THREE.Group(), flat = new THREE.Group(), { x, up } = SPOTS[i];
      solid.position.x = flat.position.x = x;
      const top = up ? -.36 : -(R + CAP + .34); // under-the-shaft names sit between the shaft and their frames
      const many = cat.frames.length > 2, cols = !many || tall || cat.frames.length === 4 ? 2 : 3; // more than two hang in rows
      const wide = tall && cat.frames.some((f) => f.works.length); // tall empty frames, wide ones once there are clips to show
      const W = many ? (tall ? 1.24 : 1.5) : wide ? 1.24 : tall ? 1.12 : 1.4, H = many ? W / 2 : wide ? W * 9 / 16 : tall ? 1.6 : .86;
      const outer = W + SIDE * 2, areas = [], clips = [];
      const labels = cat.frames.map((f) => word(f.name, .27, 800)), size = Math.min(1, outer / Math.max(...labels.map((l) => l.userData.w))); // one size for the whole set
      const row = H + SIDE * 2 + .27 * size + .22; let cy = 0;
      cat.frames.forEach((f, j) => {
        const line = Math.floor(j / cols), inLine = Math.min(cols, cat.frames.length - line * cols);
        const cx = (j % cols - (inLine - 1) / 2) * (outer + GAP), edge = top - line * row; // edge: the frame's top
        cy = edge - SIDE - H / 2;
        for (const [len, y, z, r] of [[W, H / 2, 0, 0], [W, -H / 2, 0, Math.PI], [H, 0, -W / 2, Math.PI / 2], [H, 0, W / 2, -Math.PI / 2]]) {
          const b = mesh(bar(len, SIDE, .06), frameWood, solid); b.position.set(cx + z, cy + y, -.03); b.rotation.z = r;
        }
        mesh(new THREE.PlaneGeometry(W + .02, H + .02), board, solid).position.set(cx, cy, -.01);
        for (const q of [-1, 1]) {
          const sx = cx + q * (outer / 2 - .13), tube = (pts, closed) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), closed ? 28 : 12, .0075, 6, closed), cord, solid);
          const mid = inLine < cols ? cx + q * (GAP / 2 + .03) : sx; // a short row hangs from the gap between the frames above, clear of their names
          tube((line ? [[mid, edge + row - H - SIDE * 2 + .01, 0], [mid, edge + .17, .004], [sx, edge + .01, 0]] : [[sx, R * .3, R + .006], [sx, -R * .6, R * .9], [sx, -.17, .02], [sx, top + .01, 0]]).map((p) => new THREE.Vector3(...p)), false);
          if (!line) for (const o of [-.015, 0, .015]) tube([...Array(10)].map((_, k) => new THREE.Vector3(sx + o, (R + .005) * Math.cos(k / 10 * Math.PI * 2), (R + .005) * Math.sin(k / 10 * Math.PI * 2))), true);
        }
        if (f.number && !f.works.length) { const number = word(String(f.number), .56); number.position.set(cx, cy - .2, 0); flat.add(number); }
        const label = labels[j]; label.scale.setScalar(size); label.position.set(cx, cy - H / 2 - SIDE - .27 * size, .02); flat.add(label);
        if (f.under) { const line = word(f.under, .17, 800); line.position.set(cx, label.position.y - .27, .02); flat.add(line); }
        const first = f.works[0]; let clip = null;
        if (first) {
          const m = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false });
          const p = mesh(new THREE.PlaneGeometry(W, H), m, flat); p.position.set(cx, cy, 0); clip = hang(m, first, W / H);
        }
        clips.push(clip);
        areas.push([cx - outer / 2, cy - H / 2 - SIDE - .36 * size - (f.under ? .24 : 0), cx + outer / 2, cy + H / 2 + SIDE]);
      });
      solid.visible = flat.visible = false;
      arrow.add(solid); words.add(flat);
      return { solid, flat, areas, swing: 1, v: 0, videos: clips, bottom: cy - H / 2 - SIDE - .38 * size - (cat.frames.some((f) => f.under) ? .24 : 0), width: (outer + GAP) * cols - GAP };
    });
  }

  // ---------- Film finish ----------
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  function grain() { // R: fine grain, G: coarse grain, B: dust and scratches, A: unused
    const n = 512, d = new Uint8Array(n * n * 4), raw = Float32Array.from({ length: n * n }, () => Math.random() + Math.random() + Math.random() - 1.5);
    const at = (x, y) => raw[((y + n) % n) * n + (x + n) % n];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let a = 0, b = 0;
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const r = i * i + j * j, v = at(x + i, y + j); a += v * Math.exp(-r / .75); b += v * Math.exp(-r / 4.5); }
      const o = (y * n + x) * 4; d[o] = 128 + a * 92; d[o + 1] = 128 + b * 42;
    }
    const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.strokeStyle = g.fillStyle = '#fff';
    for (let i = 0; i < 12; i++) { g.globalAlpha = .15 + Math.random() * .4; g.beginPath(); g.arc(Math.random() * n, Math.random() * n, .4 + Math.random() * .7, 0, 7); g.fill(); }
    for (let i = 0; i < 4; i++) { const x = Math.random() * n, y = Math.random() * n, l = 15 + Math.random() * 50; g.globalAlpha = .12 + Math.random() * .15; g.lineWidth = .6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * (Math.random() - .5) * .35, y + l); g.stroke(); }
    const dust = g.getImageData(0, 0, n, n).data; for (let i = 0; i < n * n; i++) { d[i * 4 + 2] = dust[i * 4]; d[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    return t;
  }
  const film = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { t: { value: target.texture }, g: { value: grain() }, size: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D t, g; uniform vec2 size;
      vec3 srgb(vec3 c){ c = clamp(c, 0., 1.6); return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
      vec3 glow(vec2 p){ vec3 s = vec3(0.); for (int i = 0; i < 8; i++){ float a = float(i) * .7854 + .3; vec3 c = srgb(textureLod(t, p + vec2(cos(a), sin(a)) * (4. + 9. * mod(float(i), 2.)) / size, 3.5).rgb); s += c * max(dot(c, vec3(.3, .59, .11)) - .5, 0.); } return s / 8.; }
      void main(){
        vec2 p = v * size; // css pixels
        vec3 a = srgb(texture2D(t, v).rgb) + glow(v) * vec3(1.25, .62, .5);
        a = mix(vec3(dot(a, vec3(.3, .59, .11))), a, .82);
        a = pow(a, vec3(1.12)) * 1.04 * vec3(.95, .86, .80) + vec3(.055, .045, .105);
        vec3 n = texture2D(g, p / 512.).rgb;
        float m = clamp(1.15 - abs((a.r + a.g + a.b) / 3. - .35) * 1.3, .35, 1.);
        a += ((n.r - .5) * .15 + (n.g - .5) * .085) * m;
        a *= 1. + .014 * sin(p.y * 2.1) + (texture2D(g, vec2(p.x / 700., .37 + p.y / 60000.)).g - .5) * .16;
        a += n.b * .22 * vec3(1., .93, .85);
        vec2 q = v * 2. - 1.; float w = clamp(1.12 - .42 * pow(dot(q, q) * .8, 1.1), .35, 1.);
        gl_FragColor = vec4(mix(vec3(.02, .015, .05), a, w), 1.);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), film); quad.frustumCulled = false;
  const screen = new THREE.Scene(); screen.add(quad);
  const flatCam = new THREE.Camera();

  // ---------- Camera ----------
  let w = 1, h = 1, open = -1, names = [], shown = false;
  const now = { x: 0, y: 0, d: 10, th: 0, el: 0 }, vel = { x: 0, y: 0, d: 0, th: 0, el: 0 }, sway = { x: 0, y: 0 };
  function view(i) {
    const s = SPOTS[i], set = sets[i], rows = i >= 0 && categories[i].frames.length > 2, // rows lean further out of view
       half = i < 0 ? 0 : Math.max(set.width, names[i].userData.w) / 2;
    const box = i < 0 ? { x0: -6.45, x1: 1.28, y0: -R - CAP - .25, y1: R + CAP + .15 }
      : { x0: s.x - half, x1: s.x + half, y0: set.bottom, y1: s.up ? R + CAP + .2 : R + .12 };
    const tv = Math.tan(rad(camera.fov / 2)), bar = Math.min(.24, 84 / h); // keep clear of the top bar
    const wide = (box.x1 - box.x0) * (i < 0 ? (w < h ? 1.05 : 1.1) : rows ? 1.22 : 1.09), high = (box.y1 - box.y0) * (rows ? 1.18 : 1.08);
    const d = Math.max(wide / 2 / tv / camera.aspect, high / 2 / tv / (1 - bar));
    return { x: (box.x0 + box.x1) / 2, y: (box.y0 + box.y1) / 2 + (i < 0 ? 0 : d * tv * bar * .5), d, th: rad(i < 0 ? 8 : s.up ? 14 : -14), el: rad(i < 0 ? 3 : 4) };
  }
  const spring = (o, v, k, to, f, dt, damp = 1) => { v[k] += (f * f * (to - o[k]) - 2 * damp * f * v[k]) * dt; o[k] += v[k] * dt; return Math.abs(to - o[k]) + Math.abs(v[k]) * .2; };
  const P = new THREE.Vector3();
  function step(dt) {
    let move = 0; const to = view(open);
    const reach = rad(open < 0 ? 60 : 46); // a wide half circle, from the tail round to the tip
    to.th = to.th * (1 - Math.abs(sway.x)) + sway.x * reach; to.el += sway.y * rad(7);
    for (const k in now) move = Math.max(move, spring(now, vel, k, to[k], 4.2, dt) / (k === 'th' || k === 'el' ? .3 : 1));
    sets.forEach((s, i) => {
      const on = i === open, state = { a: s.swing }, v = { a: s.v };
      if (on || s.solid.visible) {
        move = Math.max(move, spring(state, v, 'a', on ? 0 : 1, on ? 5.2 : 9, dt, on ? .38 : 1)); s.swing = state.a; s.v = v.a;
        s.solid.visible = s.flat.visible = on || s.swing < .9;
        s.solid.rotation.x = s.flat.rotation.x = s.swing * rad(105);
        s.solid.scale.setScalar(1 - .35 * Math.max(0, s.swing)); s.flat.scale.copy(s.solid.scale);
        s.flat.children.forEach((c) => { if (!(c.material.map === null)) c.material.opacity = THREE.MathUtils.clamp(1.25 - Math.max(0, s.swing) * 2.2, 0, 1); });
      }
    });
    names.forEach((n, i) => {
      const goal = open < 0 || i === open ? 1 : 0, big = n.userData.hot && open < 0 ? 1.05 : 1;
      const o = n.material.opacity += (goal - n.material.opacity) * Math.min(1, dt * 7), k = n.scale.x + (big - n.scale.x) * Math.min(1, dt * 12);
      n.scale.setScalar(k); n.visible = o > .01; move = Math.max(move, Math.abs(goal - o), Math.abs(big - k));
    });
    return move;
  }
  function draw() {
    P.set(now.x, now.y, 0).applyEuler(arrow.rotation);
    camera.position.set(P.x + Math.sin(now.th) * Math.cos(now.el) * now.d, P.y + Math.sin(now.el) * now.d, P.z + Math.cos(now.th) * Math.cos(now.el) * now.d);
    camera.lookAt(P); camera.updateMatrixWorld();
    scene.backgroundRotation.y = BACK + now.th * .55; // the backdrop follows part of the way, so its colours stay in view
    gl.setRenderTarget(target); gl.clear(); gl.render(scene, camera);
    gl.setRenderTarget(null); gl.render(screen, flatCam); gl.render(clean, camera);
    api.onFrame?.();
  }
  let last = 0, raf = 0;
  function tick(t) {
    raf = 0; if (!shown) return;
    let dt = Math.min(.05, (t - last) / 1000 || .016), move = 0; last = t;
    if (still) for (let i = 0; i < 400; i++) move = step(.02); else for (let i = 0; i < 3; i++) move = step(dt / 3);
    draw();
    const playing = open >= 0 && sets[open].videos.some((v) => v && !v.paused);
    if (move > .0008 || playing) raf = requestAnimationFrame(tick);
  }
  function wake() { if (!raf && shown) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  // Where something on the arrow is on screen, as a rectangle in pixels
  function rect(x0, y0, x1, y1) {
    const xs = [], ys = [];
    for (const x of [x0, x1]) for (const y of [y0, y1]) { P.set(x, y, 0).applyEuler(words.rotation).project(camera); xs.push((P.x + 1) / 2 * w); ys.push((1 - P.y) / 2 * h); }
    const l = Math.min(...xs), t = Math.min(...ys);
    return { left: l, top: t, width: Math.max(...xs) - l, height: Math.max(...ys) - t };
  }

  const api = {
    async start() {
      await Promise.all([new Promise((ok, no) => { manager.onLoad = ok; manager.onError = no; }), document.fonts.load('900 100px "Hanken Grotesk"').catch(() => {})]);
      names = categories.map((c, i) => {
        const m = word(c.title, FONT), s = SPOTS[i]; m.position.set(s.x, s.up ? R + .09 : -(R + .1 + CAP), 0); words.add(m); return m;
      });
      reflections(); buildFrames(); Object.assign(now, view(open), { th: rad(still ? 12 : 34), d: view(open).d * (still ? 1 : 1.15) });
      shown = true; wake();
    },
    resize(width, height) {
      w = width; h = height; camera.aspect = w / h;
      camera.fov = w < h ? 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(rad(13)) / camera.aspect)) : 30;
      camera.updateProjectionMatrix();
      const ratio = Math.min(devicePixelRatio, 2);
      gl.setPixelRatio(ratio); gl.setSize(w, h, false); target.setSize(w * ratio, h * ratio); film.uniforms.size.value.set(w, h);
      const t = w < h; if (t !== tall) { tall = t; if (shown) { buildFrames(); if (open >= 0) api.open(open); } }
      wake();
    },
    open(i) { open = i; sets.forEach((s, n) => s.videos.forEach((v) => { if (!v) return; if (n !== i || still) return v.pause(); if (!v.src) v.src = v.dataset.src; v.play().then(wake).catch(() => {}); })); wake(); },
    sway(x, y) { sway.x = x; sway.y = y; wake(); },
    hot(i) { names.forEach((n, k) => { n.userData.hot = k === i; }); wake(); },
    nameRect(i) { const n = names[i], s = SPOTS[i], hw = n.userData.w / 2; return rect(s.x - hw, n.position.y - .06, s.x + hw, n.position.y + CAP + .06); },
    frameRect(i, j) { const a = sets[i].areas[j], x = SPOTS[i].x; return rect(x + a[0], a[1], x + a[2], a[3]); },
    lost(fn) { canvas.addEventListener('webglcontextlost', fn); },
  };
  return api;
}
