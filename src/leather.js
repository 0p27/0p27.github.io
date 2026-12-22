// Leather covers, generated in the browser: a height map becomes the normal map, so grain,
// tooling and foil all catch the light like the real thing.
import * as THREE from 'three';

const W = 1024, H = 1434;
const FOIL = [246, 226, 196];

// Tileable pebbled grain: distance to the nearest two cell centres gives creases between pebbles
const N = 512;
const grain = (() => {
  const cells = 74, size = N / cells, px = [], py = [];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < cells * cells; i++) { px.push(rnd()); py.push(rnd()); }
  const out = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const cx = Math.floor(x / size), cy = Math.floor(y / size);
    let a = 9, b = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const k = ((cy + j + cells) % cells) * cells + ((cx + i + cells) % cells);
      const d = Math.hypot(cx + i + px[k] - x / size, cy + j + py[k] - y / size);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    out[y * N + x] = Math.min(1, (b - a) * 2.4);
  }
  return out;
})();

function canvas(w, h) { return Object.assign(document.createElement('canvas'), { width: w, height: h }); }

function blur(src, w, h, r) {
  const tmp = new Float32Array(src.length), n = 2 * r + 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0;
    for (let k = -r; k <= r; k++) s += src[y * w + Math.min(w - 1, Math.max(0, x + k))];
    tmp[y * w + x] = s / n;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0;
    for (let k = -r; k <= r; k++) s += tmp[Math.min(h - 1, Math.max(0, y + k)) * w + x];
    src[y * w + x] = s / n;
  }
  return src;
}

// height (0..1 per pixel), foil mask (0..1) and base colour -> three textures
function bake(w, h, height, foil, color, strength) {
  const c = canvas(w, h), n = canvas(w, h), o = canvas(w, h);
  const cg = c.getContext('2d'), ng = n.getContext('2d'), og = o.getContext('2d');
  const ci = cg.createImageData(w, h), ni = ng.createImageData(w, h), oi = og.createImageData(w, h);
  const base = new THREE.Color(color).getRGB({}, THREE.SRGBColorSpace);
  const at = (x, y) => height[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p++) {
    const i = p * 4, f = foil ? foil[p] : 0, g = grain[(y % N) * N + (x % N)];
    const cloud = Math.sin(x * .009 + Math.sin(y * .007) * 2) * Math.sin(y * .011 + Math.sin(x * .006) * 2);
    const shade = .8 + g * .2 + cloud * .05;
    [base.r, base.g, base.b].forEach((v, k) => { ci.data[i + k] = v * 255 * shade * (1 - f) + FOIL[k] * f; });
    let nx = (at(x - 1, y) - at(x + 1, y)) * strength, ny = (at(x, y + 1) - at(x, y - 1)) * strength;
    const l = 1 / Math.hypot(nx, ny, 1);
    ni.data[i] = (nx * l * .5 + .5) * 255; ni.data[i + 1] = (ny * l * .5 + .5) * 255; ni.data[i + 2] = (l * .5 + .5) * 255;
    oi.data[i + 1] = (f * .36 + (1 - f) * (.66 - g * .16)) * 255; oi.data[i + 2] = f * 255;
    ci.data[i + 3] = ni.data[i + 3] = oi.data[i + 3] = 255;
  }
  cg.putImageData(ci, 0, 0); ng.putImageData(ni, 0, 0); og.putImageData(oi, 0, 0);
  const tex = (cv, srgb) => {
    const t = new THREE.CanvasTexture(cv);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: tex(c, true), normalMap: tex(n), orm: tex(o) };
}

function material(t) {
  return new THREE.MeshPhysicalMaterial({
    map: t.map, normalMap: t.normalMap, roughnessMap: t.orm, metalnessMap: t.orm, roughness: 1, metalness: 1,
    clearcoat: .18, clearcoatRoughness: .45,
  });
}

// Plain leather for the spine and back
export function plainLeather(color) {
  const m = material(bake(N, N, grain, null, color, 1.1));
  for (const t of [m.map, m.normalMap, m.roughnessMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); }
  return m;
}

// Large tone-on-tone patterns pressed into each cover
const tooling = {
  building(g) { // courses of brick
    const bh = 84, bw = 210;
    for (let r = 0; r * bh < H; r++) for (let x = -(r % 2) * bw / 2; x < W; x += bw) { g.beginPath(); g.roundRect(x + 7, r * bh + 7, bw - 14, bh - 14, 9); g.stroke(); }
  },
  vfx(g) { // burst from the emblem
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2, r0 = i % 2 ? 330 : 400;
      g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * r0, 520 + Math.sin(a) * r0); g.lineTo(W / 2 + Math.cos(a) * 1400, 520 + Math.sin(a) * 1400); g.stroke();
    }
  },
  scripting(g) { // indented lines of code
    const indent = [0, 1, 1, 2, 2, 1, 0, 0, 1, 2, 3, 2, 1, 0], len = [430, 520, 300, 390, 260, 180, 120, 610, 420, 330, 280, 160, 240, 120];
    g.lineWidth = 17;
    for (let r = 0; r < 30; r++) {
      let x = 80 + indent[r % 14] * 80, y = 60 + r * 50;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 90, y); g.moveTo(x + 135, y); g.lineTo(x + 90 + len[r % 14], y); g.stroke();
    }
  },
  modelling(g) { // triangle mesh
    const s = 150, p = (i, j) => [i * s + (j % 2) * s / 2 + Math.sin(i * 5 + j * 3) * 30 - 75, j * s * .87 + Math.cos(i * 3 + j * 7) * 26 - 20];
    for (let j = 0; j < 12; j++) for (let i = 0; i < 9; i++) for (const q of [p(i + 1, j), p(i + (j % 2), j + 1), p(i - 1 + (j % 2), j + 1)]) {
      g.beginPath(); g.moveTo(...p(i, j)); g.lineTo(...q); g.stroke();
    }
  },
  animation(g) { // onion-skinned swing
    for (let i = 0; i < 17; i++) { g.beginPath(); g.arc(-60, H + 40, 260 + i * 92, -Math.PI / 2, 0); g.stroke(); }
  },
};

export function coverLeather(book) {
  const press = canvas(W, H), foil = canvas(W, H);
  const g = press.getContext('2d', { willReadFrequently: true }), f = foil.getContext('2d', { willReadFrequently: true });
  const rect = (c, m, r) => { c.beginPath(); c.roundRect(m, m, W - 2 * m, H - 2 * m, r); };
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);

  g.save(); rect(g, 84, 26); g.clip();
  g.strokeStyle = '#b4b4b4'; g.lineWidth = 9; g.lineCap = 'round';
  tooling[book.id]?.(g);
  g.restore();

  g.strokeStyle = '#707070'; g.lineWidth = 11; rect(g, 62, 40); g.stroke();
  // round seat for the crystal, and a smooth plate for the title
  g.fillStyle = '#fff'; g.beginPath(); g.arc(W / 2, 520, 326, 0, 7); g.fill();
  g.fillStyle = '#7d7d7d'; g.beginPath(); g.arc(W / 2, 520, 296, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.fillRect(90, 1040, W - 180, 260);

  f.fillStyle = f.strokeStyle = '#fff';
  f.lineWidth = 5; f.beginPath(); f.arc(W / 2, 520, 311, 0, 7); f.stroke();
  let size = 210;
  do f.font = `${size -= 4}px Caprasimo, Georgia, serif`; while (f.measureText(book.title).width > W - 260);
  f.textAlign = 'center'; f.textBaseline = 'alphabetic';
  f.fillText(book.title, W / 2, 1170 + size * .36);

  const pd = g.getImageData(0, 0, W, H).data, fd = f.getImageData(0, 0, W, H).data;
  const height = new Float32Array(W * H), mask = new Float32Array(W * H);
  for (let i = 0; i < mask.length; i++) { mask[i] = fd[i * 4] / 255; height[i] = pd[i * 4] / 255 - mask[i] * .4; }
  blur(height, W, H, 3);
  for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) height[p] = height[p] * 3.4 + grain[(y % N) * N + (x % N)] * (1 - mask[p] * .97) * .55;
  return material(bake(W, H, height, mask, book.leather, 1.5));
}
