// Virtual hands while holding Quest controllers: the WebXR generic hand mesh, wrapped around the grip.
// Fingers close with the grip button, the index finger with the trigger, the thumb when it rests on a button.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const SRC = {}; const loader = new GLTFLoader();
function load(side) { return SRC[side] || (SRC[side] = loader.loadAsync('lib/hands/' + side + '.glb').then(g => g.scene)); }
const FINGERS = ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'], PH = ['phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal'];
const _x = new THREE.Vector3(1, 0, 0); export const CURL = { ax: _x, sign: -1 }, _q = new THREE.Quaternion();

export function makeCtlHand(side) {
  const root = new THREE.Group(); const H = { root, sgn: side === 'right' ? 1 : -1, ready: false, bones: {}, rest: {}, curl: { g: .55, i: .35, t: .3 } };
  load(side).then(src => {
    const m = SkeletonUtils.clone(src); root.add(m); m.updateMatrixWorld(true);
    m.traverse(o => { if (o.isBone || o.type === 'Bone' || o.name) { H.bones[o.name] = o; H.rest[o.name] = o.quaternion.clone(); } if (o.isMesh || o.isSkinnedMesh) { o.frustumCulled = false; o.material = new THREE.MeshStandardMaterial({ color: '#e0ac8a', roughness: .7, metalness: 0 }); } });
    root.updateMatrixWorld(true); const P = n => root.worldToLocal(H.bones[n].getWorldPosition(new THREE.Vector3()));
    const wrist = P('wrist'), mid = P('middle-finger-phalanx-proximal'), F = mid.clone().sub(wrist).normalize();
    let S = P('index-finger-metacarpal').sub(P('pinky-finger-metacarpal')); S.addScaledVector(F, -S.dot(F)).normalize();
    const Mm = new THREE.Matrix4().makeBasis(F, S, F.clone().cross(S));
    // grip space: knuckles forward (-Z, tipped down a little), thumb side up, palm against the handle
    const Ft = new THREE.Vector3(0, -.35, -1).normalize(), St = new THREE.Vector3(0, 1, -.35).normalize();
    const Mt = new THREE.Matrix4().makeBasis(Ft, St, Ft.clone().cross(St));
    const q = new THREE.Quaternion().setFromRotationMatrix(Mt.multiply(Mm.invert())); m.quaternion.premultiply(q); root.updateMatrixWorld(true);
    // the hand's bones are flat (all siblings), so curling is done here as a chain: each joint turns the rest of its finger
    const arm = H.bones.wrist.parent; H.restP = {}; for (const n in H.bones) if (H.bones[n].parent === arm) H.restP[n] = H.bones[n].position.clone();
    const LP = n => H.restP[n]; const Fl = LP('middle-finger-phalanx-proximal').clone().sub(LP('wrist')).normalize(); const Sl = LP('index-finger-metacarpal').clone().sub(LP('pinky-finger-metacarpal')); Sl.addScaledVector(Fl, -Sl.dot(Fl)).normalize(); H.lat = Sl;
    root.updateMatrixWorld(true); const palm = P('wrist').lerp(P('middle-finger-metacarpal'), 1).lerp(P('middle-finger-phalanx-proximal'), .35);
    m.position.sub(palm).add(new THREE.Vector3(side === 'right' ? .028 : -.028, -.005, .045)); H.ready = true; });
  return H;
}

const _p = new THREE.Vector3();
function chain(H, names, angles, axis) { // names: [joint that turns first, ..., tip]
  for (const n of names) { const b = H.bones[n]; if (!b) return; b.position.copy(H.restP[n]); b.quaternion.copy(H.rest[n]); }
  for (let k = 0; k < angles.length; k++) { const piv = H.bones[names[k]].position.clone(); _q.setFromAxisAngle(axis, H.sgn * angles[k]);
    for (let j = k; j < names.length; j++) { const b = H.bones[names[j]]; _p.copy(b.position).sub(piv).applyQuaternion(_q).add(piv); b.position.copy(_p); b.quaternion.premultiply(_q); } } }
// gp: XR gamepad (or null). Smoothly follows the buttons.
export function poseCtlHand(H, gp, dt) {
  if (!H.ready) return; const v = i => gp && gp.buttons[i] ? gp.buttons[i].value || (gp.buttons[i].pressed ? 1 : 0) : 0, touch = i => !!(gp && gp.buttons[i] && (gp.buttons[i].touched || gp.buttons[i].pressed));
  const want = { g: .7 + .3 * v(1), i: (touch(0) ? .3 : .08) + .7 * v(0), t: touch(3) || touch(4) || touch(5) ? .55 : .2 }, k = Math.min(1, dt * 18);
  for (const n in want) H.curl[n] += (want[n] - H.curl[n]) * k;
  FINGERS.forEach(f => { const c = f === 'index-finger' ? H.curl.i : H.curl.g; chain(H, [f + '-phalanx-proximal', f + '-phalanx-intermediate', f + '-phalanx-distal', f + '-tip'], [c * 1.25, c * 1.4, c * .9], H.lat); });
  chain(H, ['thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'], [H.curl.t * .5, H.curl.t * .7], H.lat);
}
