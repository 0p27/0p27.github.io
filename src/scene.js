// 3D background: a blocky Roblox-style character that turns, walks and drifts as you scroll.
// Scrolling down plays it forward, scrolling up plays it back.
// After editing this file, rebuild (with three installed via npm): npx esbuild src/scene.js --bundle --minify --format=esm --outfile=scene.js
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const canvas = document.getElementById('scene');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.set(0, 1, 13);

scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1c24, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.position.set(4, 6, 5);
scene.add(sun);
const rim = new THREE.DirectionalLight(0xda8541, 4); // coloured rim light from behind
rim.position.set(-5, 2, -4);
scene.add(rim);

const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 });
const box = (w, h, d, c) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.08), mat(c));

// Face drawn on a canvas so no image file is needed
const faceCanvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
const f = faceCanvas.getContext('2d');
f.fillStyle = '#f5cd30'; f.fillRect(0, 0, 128, 128);
f.fillStyle = '#1b1d22';
f.fillRect(40, 44, 12, 20); f.fillRect(76, 44, 12, 20);
f.lineWidth = 8; f.beginPath(); f.arc(64, 70, 26, 0.2 * Math.PI, 0.8 * Math.PI); f.stroke();
const faceTex = new THREE.CanvasTexture(faceCanvas);
faceTex.colorSpace = THREE.SRGBColorSpace;

// R6 proportions: torso 2x2x1, limbs 1x2x1, head about 1.2 wide
const rig = new THREE.Group();
const torso = box(2, 2, 1, 0x0d69ac); rig.add(torso);
const head = box(1.25, 1.2, 1.2, 0xf5cd30); head.position.y = 1.65; rig.add(head);
const face = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.45 }));
face.position.set(0, 1.65, 0.61); rig.add(face);
const limb = (x, y, c) => {
  const pivot = new THREE.Group(); // pivot at the shoulder or hip so limbs swing naturally
  pivot.position.set(x, y, 0);
  const m = box(0.95, 2, 0.95, c); m.position.y = -1; pivot.add(m);
  rig.add(pivot); return pivot;
};
const armL = limb(-1.5, 1, 0xf5cd30), armR = limb(1.5, 1, 0xf5cd30);
const legL = limb(-0.5, -1, 0x4b974b), legR = limb(0.5, -1, 0x4b974b);
scene.add(rig);

// Floating bricks in the skill colours
const colors = [0x0d69ac, 0xda8541, 0x4b974b, 0xc4281c, 0xf5cd30];
const bricks = Array.from({ length: 14 }, (_, i) => {
  const b = box(0.9, 0.45, 0.9, colors[i % 5]);
  b.position.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 10, -2 - Math.random() * 8);
  b.rotation.set(Math.random() * 3, Math.random() * 3, 0);
  b.userData.speed = 0.5 + Math.random();
  b.userData.y0 = b.position.y;
  scene.add(b);
  return b;
});

const wide = () => innerWidth >= 1000;
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  rig.scale.setScalar(wide() ? 1.15 : 0.7);
}

// The rim light takes the colour of the skill section you're reading
const sections = [...document.querySelectorAll('.block')];
const glow = new THREE.Color(0xda8541), target = new THREE.Color(0xda8541);
function sectionColor() {
  const mid = innerHeight / 2;
  const s = sections.find((el) => { const r = el.getBoundingClientRect(); return r.top < mid && r.bottom > mid; });
  return s ? getComputedStyle(s).borderTopColor : '#da8541';
}

// Eased values: the model glides to where scroll says, like the reference sites
let cur = 0;
function frame() {
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const goal = still ? 0 : scrollY / max; // 0 at the top, 1 at the bottom
  cur += (goal - cur) * 0.08;
  const p = cur, y = p * max;
  const walk = Math.sin(y * 0.012) * 0.7;
  rig.rotation.y = -0.5 + p * Math.PI * 4;   // two full turns over the page
  rig.position.x = wide() ? 3.4 + Math.sin(p * Math.PI * 4) * 0.6 : 1.4;
  rig.position.y = 0.2 + Math.sin(p * Math.PI * 6) * 0.4;
  armL.rotation.x = walk; armR.rotation.x = -walk;
  legL.rotation.x = -walk; legR.rotation.x = walk;
  for (const b of bricks) {
    b.rotation.x = b.userData.speed * p * 8;
    b.rotation.y = b.userData.speed * p * 6;
    b.position.y = b.userData.y0 + p * b.userData.speed * 6; // bricks drift past at different speeds
  }
  target.setStyle(sectionColor());
  glow.lerp(target, 0.08);
  rim.color.copy(glow);
  camera.position.y = 1 - p * 2;
  renderer.render(scene, camera);
  if (Math.abs(goal - cur) > 0.0005) requestAnimationFrame(frame); else running = false;
}

let running = false;
const request = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
addEventListener('scroll', request, { passive: true });
addEventListener('resize', () => { resize(); request(); });
resize();
running = true;
frame();
