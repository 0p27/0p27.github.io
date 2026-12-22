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
  vfx() { // sword slash
    const blade = (r, width, from, to) => {
      const s = new THREE.Shape(), n = 48, at = (k, d) => {
        const a = from + (to - from) * k;
        return new THREE.Vector2(Math.cos(a) * d, Math.sin(a) * d);
      };
      const pts = [];
      for (let i = 0; i <= n; i++) pts.push(at(i / n, r + Math.sin(Math.PI * i / n) * width));
      for (let i = n - 1; i > 0; i--) pts.push(at(i / n, r - Math.sin(Math.PI * i / n) * width * .15));
      s.setFromPoints(pts);
      return extrude(s, .1);
    };
    // one long diagonal cut with a thinner one trailing it
    return [blade(.8, .2, 1.45, 3.3), blade(.56, .08, 1.6, 3.15)];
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
  modelling() { return [new THREE.BoxGeometry(.56, .56, .56).rotateY(Math.PI / 4).rotateX(.6)]; },
};

// A running figure. Each limb is two joints so the knees and elbows bend.
function runner(glass) {
  const g = new THREE.Group();
  const bone = (parent, len, r) => {
    const joint = new THREE.Group();
    joint.add(new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 20).translate(0, -len / 2, 0), glass));
    parent.add(joint);
    return joint;
  };
  const body = new THREE.Group();
  body.rotation.z = -.2; // leaning into the run
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.12, 32, 24), glass);
  head.position.y = .42;
  body.add(head);
  bone(body, .28, .08).position.y = .24;
  const limbs = [[.21, .2, .055, 0], [.21, .2, .055, Math.PI], [-.06, .24, .065, Math.PI], [-.06, .24, .065, 0]]
    .map(([y, len, r, phase], i) => {
      const upper = bone(body, len, r), lower = bone(upper, len, r * .9);
      upper.position.set(0, y, i % 2 ? -.07 : .07);
      lower.position.y = -len;
      return { upper, lower, phase, leg: i > 1 };
    });
  g.userData.pose = (time) => {
    const a = time * 7;
    for (const { upper, lower, phase, leg } of limbs) {
      const swing = Math.sin(a + phase);
      upper.rotation.z = swing * (leg ? .85 : 1);
      lower.rotation.z = leg ? -.25 - .95 * Math.max(0, Math.cos(a + phase)) : 1.3;
    }
    body.position.y = Math.abs(Math.cos(a)) * .05;
  };
  g.userData.pose(.2);
  return g;
}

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
  if (book.id === 'animation') {
    const figure = runner(glass);
    group.add(figure);
    group.userData.pose = figure.userData.pose;
  } else {
    // centre the whole logo so it sits in the middle of the gold ring
    const parts = shapes[book.id](), box = new THREE.Box3();
    for (const g of parts) { g.computeBoundingBox(); box.union(g.boundingBox); }
    const mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    group.scale.setScalar(Math.min(1, 1 / Math.max(size.x, size.y))); // every logo fits its ring
    for (const g of parts) group.add(new THREE.Mesh(g.translate(-mid.x, -mid.y, 0), glass));
  }
  const holder = new THREE.Group().add(group); // stage.js sets the holder's scale, so this one survives
  holder.userData.pose = group.userData.pose;
  holder.traverse((o) => o.layers.set(1)); // kept out of the floor reflection, which would double the glass cost
  return holder;
}
