// One silver logo per book, traced from Toby's artwork. They sit in the cover and turn as you scroll.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Points below are pixels on the artwork (y down); emblem() flips, centres and sizes them.
const extrude = (shape) => new THREE.ExtrudeGeometry(shape, { depth: 24, bevelThickness: 7, bevelSize: 3, bevelOffset: -3, bevelSegments: 4, curveSegments: 24 }).translate(0, 0, -12);
const v = ([x, y]) => new THREE.Vector2(x, -y);
const poly = (...pts) => extrude(new THREE.Shape(pts.map(v)));
const dot = (x, y, r) => extrude(new THREE.Shape().absarc(x, -y, r, 0, Math.PI * 2));
// an outline with rounded corners, so each part of a logo is one solid piece with no seams
function smooth(r, ...pts) {
  const p = pts.map(v), s = new THREE.Shape();
  p.forEach((c, i) => {
    const near = (o) => c.clone().lerp(o, Math.min(.45, r / c.distanceTo(o)));
    const a = near(p.at(i - 1)), b = near(p[(i + 1) % p.length]);
    i ? s.lineTo(a.x, a.y) : s.moveTo(a.x, a.y);
    s.quadraticCurveTo(c.x, c.y, b.x, b.y);
  });
  return extrude(s);
}

const shapes = {
  scripting: () => [ // </>
    smooth(10, [157, 387], [171, 401], [122, 450], [171, 496], [157, 510], [97, 450]),
    smooth(9, [227, 367], [245, 372], [197, 531], [179, 526]),
    smooth(10, [263, 387], [323, 450], [263, 510], [249, 496], [298, 450], [249, 401]),
  ],
  modelling() { // cube, shaded per face like the artwork: light top, mid left, dark right
    const g = new RoundedBoxGeometry(118, 118, 118, 3, 5).rotateY(Math.PI / 4).rotateX(.55), n = g.attributes.normal;
    const tone = Array.from({ length: n.count }, (_, i) => Math.min(1.5, Math.max(.3, .55 + 1.1 * Math.max(0, n.getY(i)) - .4 * n.getX(i))));
    g.setAttribute('color', new THREE.Float32BufferAttribute(tone.flatMap((t) => [t, t, t]), 3));
    return [g];
  },
  vfx: () => Array.from({ length: 7 }, (_, n) => { // swirl of seven blades
    const outer = [], inner = [], steps = 32;
    for (let i = 0; i <= steps; i++) {
      const k = i / steps, a = n * Math.PI * 2 / 7 + k * 1.9, r = 34 + 60 * Math.sin(k * Math.PI / 2), w = 15 * Math.sin(Math.PI * k ** .8);
      outer.push([Math.cos(a) * (r + w), Math.sin(a) * (r + w)]);
      if (i && i < steps) inner.unshift([Math.cos(a) * (r - w * .35), Math.sin(a) * (r - w * .35)]);
    }
    return poly(...outer, ...inner);
  }),
  building: () => [ // towers
    poly([1054, 465], [1104, 425], [1104, 539], [1054, 539]),
    poly([1110, 369], [1152, 353], [1152, 539], [1110, 539]),
    poly([1158, 361], [1208, 393], [1208, 420], [1180, 408], [1180, 539], [1158, 539]),
    poly([1184, 418], [1258, 464], [1258, 539], [1237, 539], [1237, 468], [1205, 448], [1205, 539], [1184, 539]),
  ],
  animation: () => [ // runner with speed lines
    dot(1541, 376, 21),
    smooth(11, [1456, 385], [1500, 385], [1522, 399], [1546, 427], [1581, 410], [1594, 416], [1592, 431], [1543, 455], [1530, 450], [1512, 429], [1493, 456],
      [1533, 477], [1537, 490], [1515, 537], [1501, 541], [1490, 530], [1508, 496], [1469, 472], [1450, 508], [1396, 540], [1381, 534], [1381, 520], [1431, 494],
      [1473, 417], [1481, 408], [1469, 408], [1451, 438], [1437, 442], [1430, 430]),
    ...[[1368, 411, 1429], [1364, 435, 1420], [1372, 459, 1430]].map(([x, y, end]) => smooth(3, [x, y - 4], [end, y - 4], [end, y + 4], [x, y + 4])),
  ],
};

export function emblem(book) {
  const silver = new THREE.MeshStandardMaterial({ color: '#c3c8d1', metalness: .9, roughness: .34, envMapIntensity: 2.6, vertexColors: book.id === 'modelling' });
  const parts = shapes[book.id](), box = new THREE.Box3();
  for (const g of parts) { g.computeBoundingBox(); box.union(g.boundingBox); }
  const mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const group = new THREE.Group();
  for (const g of parts) group.add(new THREE.Mesh(g.translate(-mid.x, -mid.y, 0), silver));
  group.scale.setScalar(1.02 / Math.max(size.x, size.y)); // every logo fills its gold ring
  const holder = new THREE.Group().add(group); // stage.js sets the holder's scale
  holder.traverse((o) => o.layers.set(1)); // kept out of the floor reflection
  return holder;
}
