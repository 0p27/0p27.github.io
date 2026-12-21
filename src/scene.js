// Leather book shelf. Each <article class="panel" data-icon> in index.html becomes a book.
// Pick a book (arrows, swipe, tap a side book), tap the front book to zoom in and open it,
// Esc or Close zooms back out.
// After editing this file, rebuild (with three installed via npm):
//   npx esbuild src/scene.js --bundle --minify --format=esm --outfile=scene.js
import * as THREE from 'three';

const canvas = document.getElementById('scene');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

scene.add(new THREE.HemisphereLight(0xfff4e6, 0x080808, 0.9));
const key = new THREE.DirectionalLight(0xffe9cc, 2.6);
key.position.set(3, 4, 6);
scene.add(key);
const rim = new THREE.DirectionalLight(0xbcd2ff, 1.4);
rim.position.set(-4, 3, -3);
scene.add(rim);

// Soft glow behind the front book, like the lit items in the reference
const glowTex = (() => {
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
  const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
})();
const glow = new THREE.Mesh(new THREE.PlaneGeometry(7, 7),
  new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.35, depthWrite: false }));
glow.position.set(0, 0, -1.2);
scene.add(glow);

// ---------- Book covers, drawn on a canvas so no image files are needed ----------
const W = 512, H = 716;
function grain(g, base) {
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  const img = g.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 18; // fine leather grain
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  const v = g.createRadialGradient(W / 2, H / 2, W * 0.2, W / 2, H / 2, W * 0.85);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
}
const icons = {
  building(g) { // house with bricks
    g.beginPath(); g.moveTo(-70, -10); g.lineTo(0, -75); g.lineTo(70, -10); g.stroke();
    g.strokeRect(-55, -10, 110, 85);
    for (const y of [18, 46]) { g.beginPath(); g.moveTo(-55, y); g.lineTo(55, y); g.stroke(); }
    for (const [x, y0, y1] of [[-18, -10, 18], [18, -10, 18], [0, 18, 46], [-30, 46, 75], [30, 46, 75]]) {
      g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke();
    }
  },
  vfx(g) { // spark burst
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, r0 = 22, r1 = i % 2 ? 50 : 80;
      g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke();
    }
    g.beginPath(); g.arc(0, 0, 10, 0, Math.PI * 2); g.stroke();
  },
  scripting(g) { // { } with a cursor
    g.font = '400 150px Cinzel, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('{ }', 0, 4);
  },
  modeling(g) { // wireframe cube
    const p = [[0, -70], [62, -36], [62, 36], [0, 70], [-62, 36], [-62, -36], [0, 0]];
    const e = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [6, 1], [6, 3], [6, 5]];
    for (const [a, b] of e) { g.beginPath(); g.moveTo(...p[a]); g.lineTo(...p[b]); g.stroke(); }
  },
  animation(g) { // motion curve with keyframes
    g.beginPath(); g.moveTo(-80, 40); g.bezierCurveTo(-30, -80, 30, 80, 80, -40); g.stroke();
    for (const [x, y] of [[-80, 40], [0, 0], [80, -40]]) {
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-10, -10, 20, 20); g.restore();
    }
  },
};
function coverTexture(el) {
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = c.getContext('2d');
  grain(g, el.dataset.leather || '#3a2a20');
  const foil = g.createLinearGradient(0, 0, W, H);
  foil.addColorStop(0, '#f3dfa8'); foil.addColorStop(0.5, '#c79f55'); foil.addColorStop(1, '#ecd292');
  // stitching
  g.setLineDash([10, 8]); g.lineWidth = 2; g.strokeStyle = 'rgba(230,210,170,.35)';
  g.strokeRect(26, 26, W - 52, H - 52);
  g.setLineDash([]);
  g.strokeStyle = foil; g.fillStyle = foil; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
  g.save(); g.translate(W / 2, 290); (icons[el.dataset.icon] || (() => {}))(g); g.restore();
  g.lineWidth = 1.5;
  for (const y of [470, 580]) { g.beginPath(); g.moveTo(120, y); g.lineTo(W - 120, y); g.stroke(); }
  g.font = '700 54px Cinzel, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(el.dataset.title, W / 2, 525);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

function endpaper(el) { // inside of the front cover: paper with the title in ink
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = c.getContext('2d');
  g.fillStyle = '#efe5cf'; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(60,40,20,.75)'; g.textAlign = 'center';
  g.font = '700 46px Cinzel, serif'; g.fillText(el.dataset.title, W / 2, H / 2);
  g.fillRect(W / 2 - 40, H / 2 + 30, 80, 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
}

// ---------- Book model ----------
const BW = 2, BH = 2.8, BD = 0.42, CT = 0.05; // width, height, depth, cover thickness
function makeBook(el) {
  const leather = new THREE.MeshStandardMaterial({ color: el.dataset.leather || '#3a2a20', roughness: 0.62 });
  const front = new THREE.MeshStandardMaterial({ map: coverTexture(el), roughness: 0.55 });
  const pages = new THREE.MeshStandardMaterial({ color: 0xe2d6bd, roughness: 0.9 });
  const book = new THREE.Group();
  const block = new THREE.Mesh(new THREE.BoxGeometry(BW - 0.08, BH - 0.1, BD - CT * 2), pages);
  block.position.x = 0.02;
  const back = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, CT), leather);
  back.position.z = -BD / 2 + CT / 2;
  const spine = new THREE.Mesh(new THREE.BoxGeometry(CT * 1.6, BH, BD), leather);
  spine.position.x = -BW / 2;
  const hinge = new THREE.Group(); // front cover swings open around the spine
  hinge.position.set(-BW / 2, 0, BD / 2 - CT / 2);
  const cover = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, CT), [leather, leather, leather, leather, front, endpaper(el)]);
  cover.position.x = BW / 2;
  hinge.add(cover);
  book.add(block, back, spine, hinge);
  book.userData = { el, hinge, open: 0 };
  book.traverse((m) => { m.userData.book = book; });
  return book;
}

// ---------- State ----------
const panels = [...document.querySelectorAll('.panel[data-icon]')];
const books = [];
const label = document.getElementById('label');
let sel = 0, shown = 0;      // selected book, and the eased position of the carousel
let reading = null;          // the open book, or null
let rd = 0;                  // eased 0..1, how far into reading mode we are
const cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), toPos: new THREE.Vector3(), toLook: new THREE.Vector3() };

const narrow = () => innerWidth < 760;
function homeCamera() {
  const dist = 9.5 / Math.min(1, camera.aspect * 1.25); // back off on tall phone screens
  cam.toPos.set(0, 0.5, dist);
  cam.toLook.set(0, 0, 0);
}
function readCamera() {
  // Book sits left of the panel on wide screens, centred and close behind the glass on phones
  // The open spread runs from x = -3 to 1 (cover flat on the left)
  if (narrow()) { cam.toPos.set(-1, 0.3, 11); cam.toLook.set(-1, 0, 0); }
  else { cam.toPos.set(1.2, 0.2, 10.5); cam.toLook.set(1.2, 0, 0); }
}

function select(i) {
  sel = (i + books.length) % books.length;
  label.textContent = books[sel].userData.el.dataset.title;
}
function openPanel(el) {
  document.querySelectorAll('.panel.open').forEach((p) => p.classList.remove('open'));
  el.classList.add('open');
  document.body.classList.add('reading');
  el.querySelector('.close').focus({ preventScroll: true });
  history.replaceState(null, '', '#' + el.id);
}
function openBook(i) {
  select(i);
  reading = books[sel];
  readCamera();
  setTimeout(() => reading && openPanel(reading.userData.el), still ? 0 : 450);
}
function closeAll() {
  document.querySelectorAll('.panel.open').forEach((p) => p.classList.remove('open'));
  document.body.classList.remove('reading');
  reading = null;
  homeCamera();
  history.replaceState(null, '', location.pathname);
}

// ---------- Input ----------
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
function hit(e) {
  ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const h = ray.intersectObjects(books, true)[0];
  return h ? books.indexOf(h.object.userData.book) : -1;
}
let downX = null;
canvas.addEventListener('pointerdown', (e) => { downX = e.clientX; });
canvas.addEventListener('pointerup', (e) => {
  const dx = e.clientX - (downX ?? e.clientX); downX = null;
  if (document.body.classList.contains('reading')) return closeAll(); // tapping the scene while reading goes back
  if (Math.abs(dx) > 40) return select(sel + (dx < 0 ? 1 : -1)); // swipe
  const i = hit(e);
  if (i === sel) openBook(i); else if (i >= 0) select(i);
});
canvas.addEventListener('pointermove', (e) => { canvas.style.cursor = !reading && hit(e) >= 0 ? 'pointer' : ''; });
document.getElementById('prev').onclick = () => select(sel - 1);
document.getElementById('next').onclick = () => select(sel + 1);
document.querySelectorAll('.close').forEach((b) => { b.onclick = closeAll; });
document.querySelectorAll('[data-open]').forEach((b) => {
  b.onclick = () => openPanel(document.getElementById(b.dataset.open));
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeAll();
  else if (document.body.classList.contains('reading')) return;
  else if (e.key === 'ArrowLeft') select(sel - 1);
  else if (e.key === 'ArrowRight') select(sel + 1);
  else if (e.key === 'Enter' && e.target === document.body) openBook(sel);
});

// ---------- Loop ----------
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  reading ? readCamera() : homeCamera();
}
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const k = still ? 1 : 1 - Math.exp(-dt * 5); // smooth ease-out for every moving value
  shown += (sel - shown) * k;
  rd += ((reading ? 1 : 0) - rd) * k;
  books.forEach((b, i) => {
    const a = (i - shown) * 0.5;                // books sit on an arc around the front one
    const front = reading ? (b === reading ? 1 : 0) : Math.max(0, 1 - Math.abs(i - shown));
    const away = b === reading ? 0 : rd * 6;    // other books sink out of view while reading
    b.position.set(Math.sin(a) * 6, -Math.abs(a) * 0.35 - away, Math.cos(a) * 6 - 6 + front * 0.6);
    b.rotation.y = -a * 0.9;
    const u = b.userData;
    u.open += ((b === reading ? 1 : 0) - u.open) * k;
    u.hinge.rotation.y = -u.open * Math.PI * 0.97; // cover swings open and lies flat
  });
  cam.pos.lerp(cam.toPos, k);
  cam.look.lerp(cam.toLook, k);
  camera.position.copy(cam.pos);
  camera.lookAt(cam.look);
  glow.material.opacity = 0.18 + 0.17 * (reading ? 1 : 1 - Math.min(1, Math.abs(sel - shown)));
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// Wait for the cover font so the titles draw in Cinzel
document.fonts.load('700 54px Cinzel').catch(() => {}).finally(() => {
  panels.forEach((el) => { const b = makeBook(el); books.push(b); scene.add(b); });
  addEventListener('resize', resize);
  resize();
  cam.pos.copy(cam.toPos).add(new THREE.Vector3(0, 0, 4)); // short pull-in on load
  const start = panels.findIndex((p) => '#' + p.id === location.hash);
  select(Math.max(0, start));
  if (start >= 0) openBook(start);
  else if (location.hash) { const p = document.getElementById(location.hash.slice(1)); if (p?.classList.contains('panel')) openPanel(p); }
  frame();
});
