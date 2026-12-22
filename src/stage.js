// The 3D side: a shelf of five books, and one move (t, from 0 to 1) that brings a book to the
// camera and opens it. Closing runs the same move backwards, so it is always as smooth going out.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { coverLeather, plainLeather } from './leather.js';
import { emblem } from './emblems.js';

const BW = 2, BH = 2.8, BD = .5, CT = .07;       // book width, height, depth, cover thickness
const PW = BW - .13, PH = BH - .2, PT = BD - 2 * CT; // page block
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
const part = (t, a, b) => ease(clamp((t - a) / (b - a)));

export function createStage(canvas, data) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // once a frame, shared by the reflection and the main view
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 60);
  camera.layers.enable(1);

  // ---------- Light: soft boxes that the leather, foil and crystal reflect ----------
  {
    const room = new THREE.Scene();
    room.background = new THREE.Color(.035, .03, .03);
    const box = (color, power, x, y, z, w, h) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
    };
    box('#fff3e2', 9, -5, 5, 4, 3, 5);
    box('#ffffff', 5, 6, 2, 3, 1.2, 7);
    box('#ffd9b8', 3, 0, 7, -2, 8, 2);
    box('#b9c8ff', 5, -6, 0, -4, 1, 6);
    box('#ffc4dc', 4, 5, -1, -5, 1, 6);
    box('#fff1e0', 2.2, -1.5, 1.5, 8, 7, 5);
    box('#ffffff', 9, 1.4, .5, 8, .35, 6);
    box('#fff1e0', 3.4, 7, 1, 7, 5, 6);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(room, .015).texture;
    scene.environmentIntensity = .55;
  }
  const key = new THREE.SpotLight('#fff0dc', 260, 0, .5, .8, 2);
  key.position.set(-3, 7, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 7; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  key.shadow.camera.near = 4; key.shadow.camera.far = 22;
  scene.add(key, key.target);

  // ---------- Room: wall and polished floor in the colour of the front book ----------
  const tint = new THREE.Color(data[0].leather);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(70, 34), new THREE.ShaderMaterial({
    uniforms: { tint: { value: tint } },
    vertexShader: 'varying vec3 p; void main(){ p = position + vec3(0., 17., 0.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 tint; varying vec3 p;
      float hash(vec2 v){ return fract(sin(dot(v, vec2(12.98, 78.23))) * 43758.5); }
      void main(){
        float d = length((p.xy - vec2(0., 2.6)) * vec2(.8, 1.));
        vec3 c = tint * mix(.1, 1.05, exp(-d * d * .045));
        gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - .5) * .004, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  wall.position.set(0, 17, -7);
  scene.add(wall);

  const floor = new Reflector(new THREE.PlaneGeometry(70, 26), {
    textureWidth: 1024, textureHeight: 1024, multisample: 0,
    shader: {
      name: 'Floor',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tint: { value: null } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 w; void main(){ vUv = textureMatrix * vec4(position, 1.); w = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 tint; varying vec4 vUv; varying vec3 w;
        float hash(vec2 v){ return fract(sin(dot(v, vec2(12.98, 78.23))) * 43758.5); }
        void main(){
          vec2 uv = vUv.xy / vUv.w; vec3 c = vec3(0.);
          float a = hash(gl_FragCoord.xy) * 6.283, r = .009;
          for (int i = 0; i < 22; i++) { float k = (float(i) + .5) / 22.; c += texture2D(tDiffuse, uv + r * sqrt(k) * vec2(cos(a + float(i) * 2.4), sin(a + float(i) * 2.4) * 1.6)).rgb; }
          c /= 22.;
          float pool = exp(-dot(w.xz, w.xz) * .03);
          float far = smoothstep(-7., -2., w.z);
          vec3 base = tint * mix(.12, .9, pool);
          gl_FragColor = vec4(mix(c, base * .55 + c * .42, far), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  });
  floor.material.uniforms.tint.value = tint;
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 6);
  scene.add(floor);
  const reflect = floor.onBeforeRender; // run once a frame below, not once per glass pass
  floor.onBeforeRender = () => {};
  floor.getReflectionCamera(camera).layers.set(0);

  // Soft shadow under each book
  const blob = (() => {
    const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(0,0,0,.85)'); r.addColorStop(.45, 'rgba(0,0,0,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  })();

  // ---------- Books ----------
  const coverShape = new THREE.Shape();
  {
    const r = .1, y = BH / 2, s = coverShape;
    s.moveTo(0, -y); s.lineTo(BW - r, -y); s.quadraticCurveTo(BW, -y, BW, -y + r); s.lineTo(BW, y - r); s.quadraticCurveTo(BW, y, BW - r, y); s.lineTo(0, y); s.closePath();
  }
  const bevel = .018;
  const coverGeo = new THREE.ExtrudeGeometry(coverShape, { depth: CT - 2 * bevel, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 10 })
    .translate(0, 0, -CT / 2 + bevel);
  const edgeTex = (() => { // the fine lines of a stack of pages
    const c = Object.assign(document.createElement('canvas'), { width: 64, height: 8 }), g = c.getContext('2d');
    for (let x = 0; x < 64; x++) { const v = 150 + Math.random() * 105; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, 8); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const gilt = new THREE.MeshStandardMaterial({ map: edgeTex, color: '#e9c795', metalness: .85, roughness: .38 });
  const giltFlat = new THREE.MeshStandardMaterial({ color: '#c9a878', metalness: .85, roughness: .42 });

  function paperTexture(color, gutterLeft) { // dyed paper, darker towards the fold
    const c = Object.assign(document.createElement('canvas'), { width: 256, height: 358 }), g = c.getContext('2d');
    g.fillStyle = color; g.fillRect(0, 0, 256, 358);
    const s = g.createLinearGradient(gutterLeft ? 0 : 256, 0, gutterLeft ? 90 : 166, 0);
    s.addColorStop(0, 'rgba(0,0,0,.42)'); s.addColorStop(.35, 'rgba(0,0,0,.12)'); s.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = s; g.fillRect(0, 0, 256, 358);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  function makeBook(d) {
    const leather = plainLeather(d.leather), cover = coverLeather(d);
    for (const t of [cover.map, cover.normalMap, cover.roughnessMap]) { t.repeat.set(1 / BW, 1 / BH); t.offset.set(0, .5); }
    const paper = '#' + new THREE.Color(d.leather).multiplyScalar(.62).getHexString();
    const page = (left) => new THREE.MeshStandardMaterial({ map: paperTexture(paper, left), roughness: .85 });
    const rightPage = page(true), leftPage = page(false);

    const g = new THREE.Group();
    const back = new THREE.Mesh(coverGeo, leather);
    back.position.set(-BW / 2, 0, -BD / 2 + CT / 2);
    const right = new THREE.Mesh(new THREE.BoxGeometry(PW, PH, 1), [gilt, giltFlat, giltFlat, giltFlat, rightPage, rightPage]);
    right.position.x = -BW / 2 + PW / 2;

    const hinge = new THREE.Group();
    const front = new THREE.Mesh(coverGeo, [cover, leather]);
    const left = new THREE.Mesh(new THREE.BoxGeometry(PW, PH, 1), [gilt, giltFlat, giltFlat, giltFlat, leftPage, leftPage]);
    left.position.x = PW / 2;
    hinge.add(front, left);

    const spine = new THREE.Group();
    const half = (r, h) => new THREE.CylinderGeometry(r, r, h, 40, 1, false, Math.PI, Math.PI);
    const curve = new THREE.Mesh(half(BD / 2, BH - .01), leather);
    curve.scale.x = .5;
    spine.add(curve);
    for (const y of [-.95, -.42, .42, .95]) {
      const band = new THREE.Mesh(half(BD / 2 + .018, .085), leather);
      band.scale.x = .56; band.position.y = y; spine.add(band);
      for (const o of [-.085, .085]) {
        const line = new THREE.Mesh(half(BD / 2 + .003, .014), giltFlat);
        line.scale.x = .5; line.position.y = y + o; spine.add(line);
      }
    }
    spine.position.x = -BW / 2;

    g.add(back, right, hinge, spine);
    g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    const crystal = emblem(d);
    g.add(crystal);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(BW * 1.55, 1.7), blob);
    shadow.rotation.x = -Math.PI / 2;
    scene.add(g, shadow);
    return { d, g, right, left, hinge, spine, crystal, shadow, rightPage, leftPage };
  }

  // Loose pages that turn when the book opens and when the chapter changes
  const SEG = 22;
  const leaves = [0, 1, 2, 3].map(() => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH, SEG, 1), new THREE.MeshStandardMaterial({ roughness: .85, side: THREE.DoubleSide }));
    m.castShadow = m.receiveShadow = true; m.visible = false; m.frustumCulled = false;
    return m;
  });
  function bendLeaf(m, k) { // k: 0 lying right, 1 lying left; the free edge lags behind
    m.visible = k > .001 && k < .999;
    if (!m.visible) return;
    const pos = m.geometry.attributes.position, th = k * Math.PI, ds = PW / SEG;
    let x = 0, z = 0;
    for (let i = 0; i <= SEG; i++) {
      pos.setXYZ(i, x, PH / 2, z); pos.setXYZ(i + SEG + 1, x, -PH / 2, z);
      const a = th + Math.sin(th) * (.5 - 1.25 * i / SEG);
      x += Math.cos(a) * ds; z += Math.max(Math.sin(a) * ds, -z);
    }
    pos.needsUpdate = true;
    m.geometry.computeVertexNormals();
  }

  // ---------- State ----------
  const books = [];
  let vw = 1, vh = 1, spread = true;
  let shelf = 0, shown = 0;                 // where the scroll says we are, and the eased version
  let active = null, target = 0, t = 0;     // the book being read
  let scrollTo = 0, scrolled = 0;           // reading scroll, turns the crystal
  let turn = null;                          // chapter page turn
  const aim = { x: 0, y: 0 }, tilt = { x: 0, y: 0 };
  let intro = still ? 1 : 0;
  let dirty = true, last = 0;
  let sharp = 2, slow = 0;                  // render resolution, lowered on devices that cannot keep up
  const grey = new THREE.Color();
  const colors = data.map((d) => new THREE.Color(d.leather));
  const api = { onProgress() {} };

  // The open page, in world units: how tall the view is at the page, and what it is centred on
  function reading() {
    const a = vw / vh;
    if (spread) return { height: Math.max(BH / .965, (BW * 2) / .975 / a), x: -BW / 2 };
    return { height: Math.min(PH * .985, PW * .985 / a), x: (PW - BW) / 2 };
  }
  api.pageRect = () => { // where the two pages land on screen, for the HTML on top
    if (!spread) return null;
    const px = vh / reading().height;
    return { x: vw / 2 - PW * px, y: vh / 2 - PH / 2 * px, w: PW * px, h: PH * px };
  };

  function pose() {
    const f = clamp(shown, 0, data.length - 1), i = Math.min(data.length - 2, Math.floor(f));
    tint.copy(colors[i]).lerp(colors[i + 1], ease(f - i));

    tint.lerp(grey.setScalar((tint.r + tint.g + tint.b) / 3), .18);

    const move = part(t, 0, .72), open = part(t, .2, .86);
    const wide = vw / vh, reach = mix(1.8, 2.75, clamp((wide - .5) / .8));
    books.forEach((b, n) => {
      const a = n - shown, s = clamp(a, -1, 1), far = Math.sign(a) * Math.max(0, Math.abs(a) - 1);
      const me = b === active ? move : 0, others = active && b !== active ? move : 0;
      const hx = s * reach + far * 2.05 + s * others * 3.5, hz = -Math.abs(s) * 1.5 - Math.abs(far) * .8;
      const hr = .36 - s * .62;
      b.g.position.set(mix(hx, 0, me), BH / 2 + .001 + Math.sin(me * Math.PI) * .12, mix(hz, 2.4, me));
      b.g.rotation.set(tilt.y * .05 * (1 - me), mix(hr + tilt.x * .12, 0, me), 0);
      b.shadow.position.set(b.g.position.x, .004, b.g.position.z);
      b.shadow.rotation.z = b.g.rotation.y;
      b.shadow.visible = me < .3;
      b.g.visible = Math.abs(a) < 3.2;

      const o = b === active ? open : 0;
      b.hinge.position.set(-BW / 2, 0, mix(BD / 2 - CT / 2, -BD / 2 + CT / 2, o));
      b.hinge.rotation.y = -o * Math.PI;
      const rt = PT * (1 - .5 * o), lt = Math.max(.001, PT * .5 * o);
      b.right.scale.z = rt; b.right.position.z = -BD / 2 + CT + rt / 2;
      b.left.scale.z = lt; b.left.position.z = -CT / 2 - lt / 2; b.left.visible = o > .01;
      b.spine.rotation.y = -o * Math.PI / 2; b.spine.position.z = -o * (BD / 2 - .02);

      // the crystal lifts out of the cover and settles over the page
      const c = b.crystal, up = b === active ? part(t, .02, .9) : 0;
      const hover = b === active ? part(t, .02, .35) * (1 - part(t, .74, 1)) : 0; // stays above the turning pages
      const rest = spread ? [-BW / 2 - PW * .5, -.08, .5] : [reading().height * (vw / vh) * (vw > vh ? .2 : .27), reading().height * .27, .3];
      // on the shelf it lies close and nearly flat to the cover, so it stays inside the ring from any angle
      const face = s * .1;
      c.position.set(mix(0, rest[0], up), mix(BH * (.5 - 520 / 1434), rest[1], up), mix(BD / 2 + .09, rest[2], up) + hover * 1.8);
      const size = mix(.84, spread ? .9 : .33 * Math.min(1, reading().height / 2), up) * (1 - hover * .35);
      c.scale.set(size, size, size * mix(.5, 1, up)); // shallow while on the cover
      c.rotation.set(tilt.y * .08 + up * .12, face + tilt.x * .12 + up * (Math.PI * 2 - .12) + scrolled * .0055, 0);
    });

    if (active) {
      const top = -BD / 2 + CT + PT * .5 + .004;
      leaves.forEach((m, n) => {
        if (m.parent !== active.g) { active.g.add(m); m.material.map = active.rightPage.map; m.material.needsUpdate = true; }
        m.position.set(-BW / 2, 0, top + n * .001);
        if (turn) bendLeaf(m, n ? 0 : turn.dir > 0 ? ease(turn.k) : 1 - ease(turn.k));
        else bendLeaf(m, part(t, .36 + n * .08, .74 + n * .08));
      });
    }

    // Camera
    const half = Math.tan(THREE.MathUtils.degToRad(15)) * 2;
    const dist = Math.max(9.2, BW / (wide < .8 ? .62 : .66) / (half * wide)) + (1 - ease(intro)) * 3;
    const r = reading(), near = r.height / half;
    const lift = wide < .8 ? .17 : .02; // keep the book clear of the name on phones
    camera.position.set(mix(tilt.x * .35, r.x, move), mix(1.85 + dist * lift * .5, BH / 2, move), mix(dist, near + 2.4 + .02, move));
    camera.lookAt(mix(0, r.x, move), mix(1.3 + dist * lift * .35, BH / 2, move), mix(0, 2.4, move));
    key.target.position.set(0, 1.2, mix(0, 2, move));
      }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, .05); last = now;
    if (!books.length) return;
    const k = still ? 1 : 1 - Math.exp(-dt * 9);
    const chase = (from, to, e) => { if (Math.abs(to - from) < e) return to; dirty = true; return mix(from, to, k); };
    shown = chase(shown, shelf, .0005);
    scrolled = chase(scrolled, scrollTo, .3);
    tilt.x = chase(tilt.x, aim.x, .002); tilt.y = chase(tilt.y, aim.y, .002);
    if (intro < 1) { intro = Math.min(1, intro + dt / 1.6); dirty = true; }
    if (t !== target) {
      t = still ? target : target > t ? Math.min(target, t + dt / 1.7) : Math.max(target, t - dt / 1.35);
      dirty = true;
      pose();
      api.onProgress(t, target);
      if (t === 0) active = null;
    }
    // the running figure keeps moving while its book is in view
    const runner = !still && books.find((b) => b.crystal.userData.pose && (b === active || (!active && Math.abs(books.indexOf(b) - shown) < 1.5)));
    if (runner) { runner.crystal.userData.pose(now / 1000); dirty = true; }
    if (turn) { turn.k += dt / .75; dirty = true; if (turn.k >= 1) turn = null; }
    if (!dirty) return; // nothing moved: leave the battery alone
    dirty = false;
    slow = Math.max(0, slow + (dt > .028 ? 1 : -1));
    if (slow > 24 && sharp > 1) { sharp -= .5; slow = 0; api.resize(vw, vh, spread); }
    pose();
    renderer.shadowMap.needsUpdate = true;
    if (t < .9) { /* the floor is out of sight once a book is open */ scene.updateMatrixWorld(); camera.updateMatrixWorld(); reflect.call(floor, renderer, scene, camera); }
    renderer.render(scene, camera);
  }

  Object.assign(api, {
    async build(onFirst) {
      for (const d of data) {
        books.push(makeBook(d));
        dirty = true;
        if (books.length === 1) { onFirst(); last = performance.now(); requestAnimationFrame(frame); }
        await new Promise((r) => setTimeout(r)); // let the page breathe between covers
      }
    },
    resize(w, h, isSpread) {
      vw = w; vh = h; spread = isSpread;
      renderer.setPixelRatio(Math.min(devicePixelRatio, sharp));
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      dirty = true;
    },
    shelf(v) { shelf = v; },
    open(i) { shelf = shown = i; active = books[i]; target = 1; scrollTo = scrolled = 0; },
    close() { target = 0; turn = null; scrollTo = 0; },
    turn(dir) { if (!still && t === 1) turn = { dir, k: 0 }; },
    scroll(px) { scrollTo = px; },
    aim(x, y) { aim.x = x; aim.y = y; },
    busy: () => t !== target,
    has: (i) => !!books[i],
    hit(x, y) {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(x / vw * 2 - 1, 1 - y / vh * 2), camera);
      const h = ray.intersectObjects(books.map((b) => b.g), true)[0];
      return h ? books.findIndex((b) => { let o = h.object; while (o && o !== b.g) o = o.parent; return !!o; }) : -1;
    },
  });
  return api;
}
