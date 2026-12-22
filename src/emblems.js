// One crystal per book. They sit in the cover and turn as you scroll.
import * as THREE from 'three';

const extrude = (shape, depth = .2) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: .05, bevelThickness: .1, bevelSegments: 8, curveSegments: 28 });
  return g.translate(0, 0, -depth / 2);
};

const shapes = {
  building() { // house with an arched door
    const s = new THREE.Shape();
    s.moveTo(-.36, -.44); s.lineTo(.36, -.44); s.lineTo(.36, .06); s.lineTo(.46, .06); s.lineTo(0, .5); s.lineTo(-.46, .06); s.lineTo(-.36, .06); s.closePath();
    const door = new THREE.Path();
    door.moveTo(-.13, -.36); door.lineTo(-.13, -.08); door.absarc(0, -.08, .13, Math.PI, 0, true); door.lineTo(.13, -.36); door.closePath();
    s.holes.push(door);
    return [extrude(s, .3)];
  },
  vfx() { // flame
    const flame = (p, k, y) => {
      p.moveTo(0, -.5 * k + y);
      p.bezierCurveTo(.3 * k, -.5 * k + y, .42 * k, -.28 * k + y, .38 * k, -.04 * k + y);
      p.bezierCurveTo(.35 * k, .12 * k + y, .22 * k, .16 * k + y, .2 * k, .3 * k + y);
      p.bezierCurveTo(.1 * k, .2 * k + y, .1 * k, .4 * k + y, -.06 * k, .58 * k + y);
      p.bezierCurveTo(-.06 * k, .3 * k + y, -.38 * k, .16 * k + y, -.38 * k, -.14 * k + y);
      p.bezierCurveTo(-.4 * k, -.36 * k + y, -.24 * k, -.5 * k + y, 0, -.5 * k + y);
      return p;
    };
    const s = flame(new THREE.Shape(), 1, 0);
    s.holes.push(flame(new THREE.Path(), .4, -.18));
    return [extrude(s, .22)];
  },
  scripting() { // { }
    const out = [];
    for (const d of [-1, 1]) {
      const pts = [[.16, .46], [.3, .43], [.32, .3], [.32, .12], [.46, 0], [.32, -.12], [.32, -.3], [.3, -.43], [.16, -.46]]
        .map(([x, y]) => new THREE.Vector3(x * d, y, 0));
      out.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 90, .078, 20));
      for (const p of [pts[0], pts.at(-1)]) out.push(new THREE.SphereGeometry(.078, 20, 14).translate(p.x, p.y, 0));
    }
    return out;
  },
  modelling() { return [new THREE.IcosahedronGeometry(.5, 0).rotateX(.3)]; },
  animation() { // a ball caught in five frames
    return [[-.44, -.34, .07], [-.34, .02, .1], [-.14, .27, .13], [.12, .22, .165], [.32, -.14, .22]]
      .map(([x, y, r]) => new THREE.SphereGeometry(r, 40, 28).translate(x, y, 0));
  },
};

export function emblem(book) {
  const glass = new THREE.MeshPhysicalMaterial({
    transmission: 1, thickness: .9, ior: 1.62, roughness: .03, dispersion: 5, iridescence: .3, iridescenceIOR: 1.35,
    attenuationColor: new THREE.Color(book.leather).lerp(new THREE.Color('#fff'), .75), attenuationDistance: 1.6,
    envMapIntensity: 3.2, flatShading: book.id === 'modelling',
  });
  // pale rainbow light along the edges, like cut crystal
  glass.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float rim = 1. - abs(dot(normal, normalize(vViewPosition)));
      vec3 prism = .72 + .28 * cos(6.283 * (rim * 1.1 + normal.x * .35 + vec3(0., .33, .67)) + 1.);
      outgoingLight += prism * (pow(rim, 2.2) * .85 + .035 + .16 * smoothstep(-.2, 1., normal.y));
      #include <opaque_fragment>`);
  };
  const group = new THREE.Group();
  // centre each logo so it sits in the middle of its gold ring
  const parts = shapes[book.id](), box = new THREE.Box3();
  for (const g of parts) { g.computeBoundingBox(); box.union(g.boundingBox); }
  const mid = box.getCenter(new THREE.Vector3());
  for (const g of parts) group.add(new THREE.Mesh(g.translate(-mid.x, -mid.y, 0), glass));
  group.traverse((o) => o.layers.set(1)); // kept out of the floor reflection, which would double the glass cost
  return group;
}
