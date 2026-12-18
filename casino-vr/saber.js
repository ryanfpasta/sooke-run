// Your lightsaber (gym duel and saber training): held in your right hand / controller, or follows the mouse on a flat screen.
import { THREE, scene, camera, renderer, HANDS, handPos, handRay, joint, onFrame, pulse, AC, audio } from './core.js';

export const SABER = { on: false, base: new THREE.Vector3(), tip: new THREE.Vector3(), dir: new THREE.Vector3(0, 1, 0), len: .95, H: null, speed: 0 };
const grp = new THREE.Group(); grp.visible = false; scene.add(grp);
const hilt = new THREE.Mesh(new THREE.CylinderGeometry(.018, .02, .24, 14), new THREE.MeshPhongMaterial({ color: '#b9bcc4', shininess: 120 })); hilt.position.y = -.08; grp.add(hilt);
const core = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, SABER.len, 10), new THREE.MeshBasicMaterial({ color: '#f2fbff' })); core.position.y = .04 + SABER.len / 2; grp.add(core);
const glow = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, SABER.len + .02, 12), new THREE.MeshBasicMaterial({ color: '#3aa8ff', transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false })); glow.position.copy(core.position); grp.add(glow);
export function saberColor(c) { glow.material.color.set(c); }
export function saberShow(v) { grp.visible = v; } // a game can hide the blade and draw its own tool at SABER.base / SABER.dir
export function setSaber(on) { SABER.on = on; grp.visible = on; if (on) { HUM.start(); } else HUM.stop(); }
// a soft hum that rises when you swing
const HUM = { o: null, g: null, start() { try { audio(); if (!AC || this.o) return; this.o = AC.createOscillator(); this.o.type = 'sawtooth'; this.o.frequency.value = 90; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; this.g = AC.createGain(); this.g.gain.value = .02; this.o.connect(f); f.connect(this.g); this.g.connect(AC.destination); this.o.start(); } catch (e) {} },
  stop() { try { if (this.o) { this.o.stop(); this.o = null; } } catch (e) {} } };
const mouse = new THREE.Vector2(.35, -.2); renderer.domElement.addEventListener('pointermove', e => { const r = renderer.domElement.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); });
const ray = new THREE.Raycaster(), prevTip = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
onFrame((dt) => {
  if (!SABER.on) return;
  if (renderer.xr.isPresenting) {
    const H = HANDS.find(h => h.src && h.src.handedness === 'right') || HANDS.find(h => h.src); SABER.H = H || null; if (!H) return;
    const [o, d] = handRay(H); const w = H.isHand ? joint(H, 'wrist') : null; SABER.base.copy(H.isHand && w ? w.clone().lerp(o, .5) : handPos(H)); SABER.dir.copy(d).normalize();
  } else {
    SABER.H = null; ray.setFromCamera(mouse, camera); const target = ray.ray.origin.clone().addScaledVector(ray.ray.direction, 1.5);
    SABER.base.set(.22, -.42, -.45).applyMatrix4(camera.matrixWorld); SABER.dir.copy(target).sub(SABER.base).normalize();
  }
  SABER.tip.copy(SABER.base).addScaledVector(SABER.dir, SABER.len + .04);
  SABER.speed = prevTip.distanceTo(SABER.tip) / Math.max(dt, .001); prevTip.copy(SABER.tip);
  grp.position.copy(SABER.base); grp.quaternion.setFromUnitVectors(Y, SABER.dir);
  glow.material.opacity = .4 + Math.min(.4, SABER.speed * .05) + Math.random() * .05;
  if (HUM.g) { HUM.g.gain.value = .015 + Math.min(.05, SABER.speed * .006); HUM.o.frequency.value = 85 + Math.min(60, SABER.speed * 8); }
});
// for vehicles: after you've been moved, keep the blade in your hand (and the hit test with it)
export function carrySaber(base, tip) { SABER.base.copy(base); SABER.tip.copy(tip); SABER.dir.copy(tip).sub(base).normalize(); grp.position.copy(base); grp.quaternion.setFromUnitVectors(Y, SABER.dir); }
// closest distance between segments p1-q1 and p2-q2 (+ the point on the first one)
export function segDist(p1, q1, p2, q2) {
  const d1 = q1.clone().sub(p1), d2 = q2.clone().sub(p2), r = p1.clone().sub(p2), a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r); let s, t;
  if (a < 1e-9 && e < 1e-9) return [p1.distanceTo(p2), p1.clone()];
  if (a < 1e-9) { s = 0; t = THREE.MathUtils.clamp(f / e, 0, 1); }
  else { const c = d1.dot(r); if (e < 1e-9) { t = 0; s = THREE.MathUtils.clamp(-c / a, 0, 1); } else { const b = d1.dot(d2), den = a * e - b * b; s = den !== 0 ? THREE.MathUtils.clamp((b * f - c * e) / den, 0, 1) : 0; t = (b * s + f) / e; if (t < 0) { t = 0; s = THREE.MathUtils.clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = THREE.MathUtils.clamp((b - c) / a, 0, 1); } } }
  const c1 = p1.clone().addScaledVector(d1, s), c2 = p2.clone().addScaledVector(d2, t); return [c1.distanceTo(c2), c1.lerp(c2, .5)];
}
