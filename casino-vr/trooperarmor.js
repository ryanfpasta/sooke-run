// Trooper armour: an original design of weathered plates over a dark undersuit. All plates are merged into ONE skinned mesh,
// each rigidly bound to a bone of the mannequin, so a fully armoured trooper costs a single extra draw call (Quest 2 matters).
// Coordinates are the mannequin's bind pose: T-pose, facing +z, 1.83 m tall.
import { THREE } from './core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PLATE = '#aeaba2', PLATE2 = '#8f8d86', METAL = '#3b3e44', DARK = '#17181b', VISOR = '#05070a', STRIPE = '#7c241d';
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

export function addArmour(root) {
  let src = null; root.traverse(o => { if (o.isSkinnedMesh && !src) src = o; }); if (!src) return;
  const bones = src.skeleton.bones, parts = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), c = new THREE.Color();
  const put = (bone, geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => {
    const bi = bones.findIndex(b => b.name === 'DEF-' + bone); if (bi < 0) return;
    geo.computeBoundingBox(); const bb = geo.boundingBox, P0 = geo.attributes.position, n = P0.count, edge = new Float32Array(n);
    for (let i = 0; i < n; i++) { const y = P0.getY(i), h = bb.max.y - bb.min.y; edge[i] = h > .06 && (y - bb.min.y < h * .06 || bb.max.y - y < h * .06) ? .72 : 1; } // worn, shadowed rims
    geo.applyMatrix4(M.compose(new THREE.Vector3(...p), Q.setFromEuler(E.set(...r)), new THREE.Vector3(...s)));
    const P = geo.attributes.position, col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), clean = color === VISOR;
    for (let i = 0; i < n; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      const grime = clean ? 1 : edge[i] * (.84 + .16 * hash(Math.round(x * 28), Math.round(y * 28), Math.round(z * 28))) * (y < .45 ? .62 + .38 * Math.max(0, y) / .45 : 1);
      c.set(color).multiplyScalar(grime); col.set([c.r, c.g, c.b], i * 3); si[i * 4] = bi; sw[i * 4] = 1;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); parts.push(geo);
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d, 3, 3, 1);
  const tube = (rt, rb, h, a = Math.PI, mid = 0) => new THREE.CylinderGeometry(rt, rb, h, 18, 6, true, mid - a, a * 2);
  const dome = (r, sq = .5) => new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI * sq);

  // helmet: shell with a flared neck guard, wrap visor under a heavy brow, breather and ear housings
  put('head', new THREE.LatheGeometry([[.138, 1.585], [.121, 1.62], [.117, 1.67], [.122, 1.73], [.113, 1.785], [.086, 1.83], [.045, 1.856], [.001, 1.864]].map(([r, y]) => new THREE.Vector2(r, y)), 26), PLATE, [0, 0, .004], [0, 0, 0], [1, 1, 1.1]);
  put('head', tube(.128, .126, .04, 1.2), VISOR, [0, 1.708, .006], [0, 0, 0], [1, 1, 1.1]);
  put('head', tube(.133, .133, .018, 1.35), PLATE2, [0, 1.737, .006], [0, 0, 0], [1, 1, 1.11]);
  put('head', box(.075, .06, .035), METAL, [0, 1.632, .128], [.12, 0, 0]);
  for (const x of [-.022, 0, .022]) put('head', box(.009, .038, .008), DARK, [x, 1.63, .147], [.12, 0, 0]);
  for (const sx of [-1, 1]) { put('head', new THREE.CylinderGeometry(.033, .033, .028, 14), METAL, [sx * .124, 1.672, 0], [0, 0, Math.PI / 2]); put('head', tube(.129, .129, .014, .5, sx * 1.85), DARK, [0, 1.71, .006], [0, 0, 0], [1, 1, 1.1]); }
  put('head', box(.022, .022, .17), PLATE2, [0, 1.855, -.005]);
  put('neck', new THREE.CylinderGeometry(.072, .085, .06, 16, 2, true), DARK, [0, 1.52, -.01]);

  // torso
  put('spine003', tube(.172, .15, .2, 1.4), PLATE, [0, 1.37, .004], [0, 0, 0], [1.06, 1, .86]);
  put('spine003', tube(.176, .158, .22, 1.3, Math.PI), PLATE, [0, 1.37, -.006], [0, 0, 0], [1.05, 1, .98]);
  for (const sx of [-1, 1]) put('spine003', box(.075, .022, .25), PLATE2, [sx * .1, 1.49, -.015]);
  put('spine003', box(.085, .05, .02), METAL, [-.06, 1.37, .158]);
  put('spine003', box(.012, .012, .006), STRIPE, [-.085, 1.378, .17]);
  put('spine003', box(.2, .2, .075), METAL, [0, 1.36, -.19]);
  for (const sx of [-1, 1]) put('spine003', new THREE.CylinderGeometry(.027, .027, .17, 10), DARK, [sx * .065, 1.365, -.232]);
  put('spine002', tube(.152, .146, .075), METAL, [0, 1.215, .005], [0, 0, 0], [1.02, 1, .86]);
  put('spine001', tube(.146, .142, .075), METAL, [0, 1.125, .008], [0, 0, 0], [1.02, 1, .88]);
  put('hips', tube(.152, .156, .06), DARK, [0, 1.052, .0], [0, 0, 0], [1.04, 1, .86]);
  put('hips', box(.06, .05, .03), PLATE2, [0, 1.052, .14]);
  for (const sx of [-1, 1]) { put('hips', box(.055, .075, .045), METAL, [sx * .095, 1.035, .118], [0, sx * .55, 0]); put('hips', box(.05, .09, .09), METAL, [sx * .165, 1.015, -.01]); }
  put('hips', tube(.15, .1, .13, .7), PLATE2, [0, .955, .002], [0, 0, 0], [1, 1, .86]);
  put('hips', tube(.155, .12, .14, .9, Math.PI), PLATE2, [0, .955, -.006], [0, 0, 0], [1, 1, .9]);

  // arms (along x in the bind pose) and legs
  for (const [L, sx] of [['L', 1], ['R', -1]]) {
    const along = [0, 0, sx * -Math.PI / 2]; // tube +y points outward along the arm
    put('upper_arm' + L, dome(.098, .52), PLATE, [sx * .215, 1.455, -.068], [0, 0, sx * -.55], [1.12, .95, 1]);
    put('upper_arm' + L, tube(.1, .1, .022, Math.PI), sx > 0 ? STRIPE : PLATE2, [sx * .245, 1.445, -.068], [0, 0, sx * -1.02], [1, 1, 1]);
    put('upper_arm' + L, tube(.064, .072, .15), PLATE, [sx * .36, 1.442, -.07], along);
    put('forearm' + L, dome(.047), METAL, [sx * .485, 1.44, -.108], [-Math.PI / 2, 0, 0]);
    put('forearm' + L, tube(.058, .07, .175), PLATE, [sx * .625, 1.44, -.07], along);
    put('forearm' + L, box(.11, .022, .06), METAL, [sx * .625, 1.508, -.07]);
    put('thigh' + L, tube(.09, .108, .27), PLATE, [sx * .093, .735, .002], [0, 0, 0], [1, 1, 1.04]);
    put('shin' + L, dome(.058), PLATE2, [sx * .092, .525, .062], [Math.PI / 2, 0, 0], [1, .8, 1.2]);
    put('shin' + L, tube(.084, .07, .33), PLATE, [sx * .092, .305, -.012], [0, 0, 0], [1, 1, 1.2]);
    put('shin' + L, box(.03, .25, .018), PLATE2, [sx * .092, .31, .09], [-.03, 0, 0]);
    put('foot' + L, box(.12, .125, .2), METAL, [sx * .095, .068, -.008]);
    put('foot' + L, box(.128, .03, .212), DARK, [sx * .095, .012, -.006]);
    put('toe' + L, box(.116, .065, .1), METAL, [sx * .095, .038, .148]);
  }

  const geo = mergeGeometries(parts); for (const g of parts) g.dispose();
  const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 34, specular: 0x3a3c40 }));
  mesh.name = 'armour'; mesh.frustumCulled = false; src.parent.add(mesh); mesh.bind(src.skeleton, src.bindMatrix);
}
