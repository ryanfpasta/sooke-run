// Humanoid characters for the shoot-up: the free Universal Animation Library mannequin, dressed as Han Solo, armoured troopers or the Dark Lord
// by painting each vertex by the bone that moves it (so sleeves, vest, trousers, boots, armour plates land in the right places), plus a few attached parts.
import { THREE } from './core.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import * as K from './shootkit.js';

let BASE = null, CLIPS = {}, loading = null; const DRESSED = {};
export function loadHumans() {
  if (loading) return loading;
  const ld = new GLTFLoader().setPath('shoot/m/');
  loading = Promise.all([ld.loadAsync('ual1.glb'), ld.loadAsync('ual2.glb'), K.loadAll(['e_Gun_Pistol', 'e_Gun_Rifle'])]).then(([a, b]) => { BASE = a.scene; for (const c of [...a.animations, ...b.animations]) CLIPS[c.name] = c; return true; });
  return loading;
}
export const clipNames = () => Object.keys(CLIPS);

const zoneOf = n => /head|neck/.test(n) ? 'head' : /hand|f_|thumb/.test(n) ? 'hand' : /forearm/.test(n) ? 'forearm' : /upper_arm|shoulder/.test(n) ? 'uarm' : /spine/.test(n) ? 'torso' : /hips|root/.test(n) ? 'hips' : /thigh/.test(n) ? 'thigh' : /shin/.test(n) ? 'shin' : /foot|toe/.test(n) ? 'foot' : 'torso';
const SCHEMES = {
  han: { head: '#d6a07a', hand: '#d6a07a', forearm: '#ece7da', uarm: '#ece7da', torso: '#1c1c20', hips: '#222a40', thigh: '#26324e', shin: '#26324e', foot: '#181310', joints: null },
  trooper: { head: '#e8e8ea', hand: '#17171a', forearm: '#e2e2e4', uarm: '#e6e6e8', torso: '#ececee', hips: '#e0e0e2', thigh: '#e2e2e4', shin: '#e6e6e8', foot: '#e8e8ea', joints: '#141418' },
  sith: { head: '#0c0c10', hand: '#0a0a0c', forearm: '#101014', uarm: '#101014', torso: '#0e0e12', hips: '#0e0e12', thigh: '#0e0e12', shin: '#0c0c10', foot: '#08080a', joints: '#08080a' },
  ember: { head: '#7a1218', hand: '#2a0a0c', forearm: '#8a1a20', uarm: '#8a1a20', torso: '#9a1c24', hips: '#6a1016', thigh: '#7a1218', shin: '#8a1a20', foot: '#2a0a0c', joints: '#1a0608' },
  hunter: { head: '#2e4a36', hand: '#1a1a1a', forearm: '#3a5a44', uarm: '#3a5a44', torso: '#46684e', hips: '#2a3e30', thigh: '#34503c', shin: '#8a7a3a', foot: '#2a2418', joints: '#1a2a1e' },
  marshal: { head: '#d6a07a', hand: '#111114', forearm: '#2c3038', uarm: '#2c3038', torso: '#30343c', hips: '#22252c', thigh: '#22252c', shin: '#16181c', foot: '#0c0c0e', joints: '#16181c' },
  acolyte: { head: '#2a2430', hand: '#16121a', forearm: '#241c2c', uarm: '#241c2c', torso: '#2a2034', hips: '#1c1624', thigh: '#1c1624', shin: '#16121c', foot: '#0c0a10', joints: '#0c0a10' },
  skarn: { head: '#2a2a30', hand: '#1a1a1e', forearm: '#151518', uarm: '#151518', torso: '#1c1c20', hips: '#101012', thigh: '#141416', shin: '#e8731a', foot: '#0c0c0e', joints: '#0c0c0e' },
  guard: { head: '#4a5a3a', hand: '#1a1a1a', forearm: '#55664a', uarm: '#55664a', torso: '#4a5a3a', hips: '#3a4a30', thigh: '#3a4a30', shin: '#33422a', foot: '#171717', joints: '#1a1f16' },
};
function dressed(scheme) {
  if (DRESSED[scheme]) return DRESSED[scheme]; const S = SCHEMES[scheme] || SCHEMES.trooper; const root = cloneSkinned(BASE); const col = {}; for (const k in S) if (S[k]) col[k] = new THREE.Color(S[k]);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  root.traverse(o => { if (!o.isSkinnedMesh) return; const g = o.geometry = o.geometry.clone(), sk = o.skeleton, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = si.count, c = new Float32Array(n * 3), isJoint = /Joints/.test(o.material.name || '');
    for (let i = 0; i < n; i++) { let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; best = si.getComponent(i, k); } } const z = zoneOf(sk.bones[best].name); const cc = (isJoint && S.joints) ? new THREE.Color(S.joints) : col[z]; c[i * 3] = cc.r; c[i * 3 + 1] = cc.g; c[i * 3 + 2] = cc.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); o.material = mat; o.frustumCulled = false; });
  return DRESSED[scheme] = root;
}
const bone = (root, n) => root.getObjectByName(n);

export function makeHuman(scheme, opt = {}) {
  const base = dressed(scheme), model = cloneSkinned(base), g = new THREE.Group(); g.add(model); const mixer = new THREE.AnimationMixer(model), acts = {}; let cur = null;
  const S = opt.scale || 1; model.scale.setScalar(S);
  const A = n => { if (!acts[n] && CLIPS[n]) acts[n] = mixer.clipAction(CLIPS[n]); return acts[n]; };
  const H = { root: g, model, mixer, scheme, bones: { head: bone(model, 'DEF-head'), handR: bone(model, 'DEF-handR'), handL: bone(model, 'DEF-handL'), spine: bone(model, 'DEF-spine003'), hips: bone(model, 'DEF-hips') }, gun: null, cur: '',
    play(n, o = {}) { const a = A(n); if (!a) return null; if (H.cur === n && !o.restart) return a; a.reset(); a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!o.once; a.timeScale = o.speed || 1; a.setEffectiveWeight(1); if (cur && cur !== a) cur.crossFadeTo(a, o.fade === undefined ? .18 : o.fade, false); a.play(); cur = a; H.cur = n; return a; },
    shoot(n = 'Pistol_Shoot') { const a = A(n); if (!a) return; a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = false; a.setEffectiveWeight(.9); a.play(); }, // overlay
    dur: n => (CLIPS[n] ? CLIPS[n].duration : 0), update(dt) { mixer.update(dt); } };
  // attachments
  const add = (b, m, p, r, s = 1) => { if (!b) return m; m.position.set(...p); m.rotation.set(...r); m.scale.setScalar(s); b.add(m); return m; };
  const mat = (c, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o));
  if (scheme === 'trooper') { // helmet with a dark visor
    const hb = H.bones.head; const helmet = new THREE.Mesh(new THREE.SphereGeometry(.125, 18, 14), mat('#f2f2f4')); helmet.scale.set(1, 1.12, 1.05); add(hb, helmet, [0, .1, .01], [0, 0, 0]);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(.15, .045, .05), mat('#070709')); add(hb, visor, [0, .115, .105], [0, 0, 0]);
    const chin = new THREE.Mesh(new THREE.BoxGeometry(.07, .05, .05), mat('#2a2a2e')); add(hb, chin, [0, .035, .105], [0, 0, 0]);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(.3, .35, .12), mat('#d6d6d8')); add(H.bones.spine, pack, [0, .0, -.18], [0, 0, 0]);
  } else if (scheme === 'sith') { // hooded helm, breath grille and a long cape
    const hb = H.bones.head; const hood = mat('#3a0c14'), bone = mat('#d8d0bc'), dk = mat('#120508'); const helm = new THREE.Mesh(new THREE.SphereGeometry(.15, 20, 14), hood); helm.scale.set(1, 1.1, 1.1); add(hb, helm, [0, .11, -.01], [0, 0, 0]); // crimson hood
    const mask = new THREE.Mesh(new THREE.BoxGeometry(.17, .19, .05), bone); add(hb, mask, [0, .1, .125], [-.06, 0, 0]); // bone mask
    if (opt.photo) { // the real face on the mask: crop it from the photo onto the front of the mask
      const fc = document.createElement('canvas'); fc.width = 128; fc.height = 140; const fg = fc.getContext('2d'); fg.fillStyle = '#d8d0bc'; fg.fillRect(0, 0, 128, 140); const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
      const im = new Image(); im.onload = () => { const w = im.naturalWidth, hh = im.naturalHeight, cx = w * .5, sw = w * .26, sh = sw * 1.1; fg.drawImage(im, cx - sw / 2, hh * .035, sw, sh, 0, 0, 128, 140); ft.needsUpdate = true; }; im.src = opt.photo;
      mask.material = [bone, bone, bone, bone, new THREE.MeshBasicMaterial({ map: ft }), bone]; }
    const brow = new THREE.Mesh(new THREE.BoxGeometry(.19, .03, .06), dk); add(hb, brow, [0, .175, .13], [-.1, 0, 0]);
    for (const sx of [-1, 1]) { const horn = new THREE.Mesh(new THREE.ConeGeometry(.032, .24, 8), bone); add(hb, horn, [sx * .1, .245, -.01], [0, 0, -sx * .55]); const slit = new THREE.Mesh(new THREE.BoxGeometry(.045, .014, .01), new THREE.MeshBasicMaterial({ color: '#ff8a1a' })); add(hb, slit, [sx * .04, .125, .152], [0, 0, sx * -.2]); }
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(.1, .04, .03), dk); add(hb, jaw, [0, .03, .15], [0, 0, 0]); const crest = new THREE.Mesh(new THREE.BoxGeometry(.025, .06, .2), mat('#a8801e')); add(hb, crest, [0, .27, -.02], [0, 0, 0]);
    const capeG = new THREE.PlaneGeometry(.74, 1.5, 6, 10); capeG.translate(0, -.74, 0); const cc = document.createElement('canvas'); cc.width = 64; cc.height = 256; const cg = cc.getContext('2d'); cg.fillStyle = '#3a0c14'; cg.fillRect(0, 0, 64, 256); cg.fillStyle = '#b8bcc8'; cg.fillRect(0, 0, 4, 256); cg.fillRect(60, 0, 4, 256); cg.fillRect(0, 244, 64, 12); cg.fillStyle = '#12050a'; cg.fillRect(4, 0, 2, 256); cg.fillRect(58, 0, 2, 256); const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace;
    const cape = new THREE.Mesh(capeG, new THREE.MeshLambertMaterial({ map: ct, side: THREE.DoubleSide })); add(H.bones.spine, cape, [0, .12, -.14], [0.1, 0, 0]); H.cape = cape; H.capeBase = capeG.attributes.position.array.slice();
    const chest = new THREE.Mesh(new THREE.BoxGeometry(.24, .18, .06), mat('#16161c')); add(H.bones.spine, chest, [0, -.02, .17], [0, 0, 0]);
    for (const [x, c] of [[-.06, '#ff3b2e'], [0, '#2e9bff'], [.06, '#ffd23f']]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.025, .02, .01), new THREE.MeshBasicMaterial({ color: c })); add(H.bones.spine, l, [x, -.02, .205], [0, 0, 0]); }
  } else if (scheme === 'han') { // brown hair and a gun belt
    const hb = H.bones.head; const hair = new THREE.Mesh(new THREE.SphereGeometry(.118, 14, 10, 0, Math.PI * 2, 0, Math.PI * .55), mat('#4a2e18')); add(hb, hair, [0, .12, -.01], [-.15, 0, 0]);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .05, 14), mat('#3a2415')); add(H.bones.hips, belt, [0, .08, 0], [0, 0, 0]);
  } else if (scheme === 'ember') { // crimson guard: tall plumed helm with a slit visor and a red shoulder cloak
    const hb = H.bones.head; const helm = new THREE.Mesh(new THREE.CylinderGeometry(.11, .135, .3, 16), mat('#a01c26')); add(hb, helm, [0, .13, 0], [0, 0, 0]);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(.14, .022, .03), new THREE.MeshBasicMaterial({ color: '#ffb02a' })); add(hb, slit, [0, .14, .118], [0, 0, 0]);
    const plume = new THREE.Mesh(new THREE.ConeGeometry(.05, .26, 8), mat('#e8c24a')); add(hb, plume, [0, .39, -.02], [-.25, 0, 0]);
    for (const sx of [-1, 1]) { const pad = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8), mat('#7a1218')); add(H.bones.spine, pad, [sx * .22, .12, 0], [0, 0, 0]); }
    const cl = new THREE.Mesh(new THREE.BoxGeometry(.5, .8, .03), mat('#5a0c12')); add(H.bones.spine, cl, [0, -.3, -.15], [.08, 0, 0]);
  } else if (scheme === 'hunter') { // green hunter with a T-visor helm and a jetpack
    const hb = H.bones.head; const helm = new THREE.Mesh(new THREE.SphereGeometry(.128, 16, 12), mat('#4a6e52')); helm.scale.set(1, 1.1, 1.05); add(hb, helm, [0, .1, .01], [0, 0, 0]);
    const tv = new THREE.Mesh(new THREE.BoxGeometry(.15, .03, .04), new THREE.MeshBasicMaterial({ color: '#ff3b2a' })); add(hb, tv, [0, .125, .11], [0, 0, 0]); const tv2 = new THREE.Mesh(new THREE.BoxGeometry(.03, .09, .04), new THREE.MeshBasicMaterial({ color: '#ff3b2a' })); add(hb, tv2, [0, .08, .112], [0, 0, 0]);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(.3, .4, .14), mat('#6a6a58')); add(H.bones.spine, pack, [0, 0, -.19], [0, 0, 0]);
    for (const sx of [-1, 1]) { const tube = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, .3, 10), mat('#3a3a34')); add(H.bones.spine, tube, [sx * .09, -.1, -.3], [0, 0, 0]); const fl = new THREE.Mesh(new THREE.ConeGeometry(.04, .16, 8), new THREE.MeshBasicMaterial({ color: '#ff9a2a' })); add(H.bones.spine, fl, [sx * .09, -.3, -.3], [Math.PI, 0, 0]); }
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .05, 14), mat('#8a7a3a')); add(H.bones.hips, belt, [0, .08, 0], [0, 0, 0]);
  } else if (scheme === 'marshal') { // grey-black officer: peaked cap, long coat, red armband
    const hb = H.bones.head; const cap = new THREE.Mesh(new THREE.CylinderGeometry(.13, .14, .08, 18), mat('#1a1c22')); add(hb, cap, [0, .22, 0], [0, 0, 0]); const brim = new THREE.Mesh(new THREE.BoxGeometry(.2, .015, .12), mat('#0a0a0c')); add(hb, brim, [0, .2, .1], [0, 0, 0]);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(.04, .04, .01), new THREE.MeshBasicMaterial({ color: '#d8b84a' })); add(hb, badge, [0, .225, .14], [0, 0, 0]);
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(.2, .34, .75, 14, 1, true), new THREE.MeshLambertMaterial({ color: '#2a2e36', side: THREE.DoubleSide })); add(H.bones.hips, coat, [0, -.25, 0], [0, 0, 0]);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.1, .08, .1), new THREE.MeshBasicMaterial({ color: '#d02a2a' })); add(H.bones.spine, arm, [-.22, .08, 0], [0, 0, 0]); const med = new THREE.Mesh(new THREE.BoxGeometry(.12, .06, .02), new THREE.MeshBasicMaterial({ color: '#d8b84a' })); add(H.bones.spine, med, [.1, .03, .18], [0, 0, 0]);
  } else if (scheme === 'acolyte') { // black-violet hooded shadow with a red blade
    const hb = H.bones.head; const hood = new THREE.Mesh(new THREE.SphereGeometry(.15, 18, 14), mat('#1c1424')); hood.scale.set(1, 1.12, 1.12); add(hb, hood, [0, .11, -.02], [0, 0, 0]);
    const face = new THREE.Mesh(new THREE.BoxGeometry(.13, .14, .03), mat('#0a0810')); add(hb, face, [0, .1, .12], [0, 0, 0]);
    for (const sx of [-1, 1]) { const eye = new THREE.Mesh(new THREE.BoxGeometry(.035, .015, .01), new THREE.MeshBasicMaterial({ color: '#ff2a2a' })); add(hb, eye, [sx * .035, .115, .14], [0, 0, 0]); }
    const rob = new THREE.Mesh(new THREE.ConeGeometry(.3, 1.2, 14, 1, true), new THREE.MeshLambertMaterial({ color: '#1c1424', side: THREE.DoubleSide })); add(H.bones.hips, rob, [0, -.35, 0], [0, 0, 0]); rob.position.y = -.3;
    if (H.bones.handR) { const hilt = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .22, 8), mat('#8a8a94')); const blade = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, 1.0, 8), new THREE.MeshBasicMaterial({ color: '#ff3030' })); const glow = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 1.0, 8), new THREE.MeshBasicMaterial({ color: '#ff2020', transparent: true, opacity: .28, depthWrite: false })); const sg = new THREE.Group(); hilt.position.y = 0; blade.position.y = .61; glow.position.y = .61; sg.add(hilt, blade, glow); sg.rotation.set(Math.PI / 2, 0, 0); H.bones.handR.add(sg); sg.position.set(0, .04, .06); H.saber = sg; }
  } else if (scheme === 'skarn') { // teal-and-bone duelist: spiked crest, face band and a violet double-ended staff
    const hb = H.bones.head; const bone = mat('#ff8a1e'); const band = new THREE.Mesh(new THREE.BoxGeometry(.15, .04, .02), new THREE.MeshBasicMaterial({ color: '#ffa32a' })); add(hb, band, [0, .12, .118], [0, 0, 0]);
    for (const [i, sx] of [-2, -1, 0, 1, 2].entries()) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.022, .17 - Math.abs(sx) * .03, 6), bone); add(hb, sp, [sx * .035, .23, -.04 - Math.abs(sx) * .01], [-.5, 0, -sx * .12]); }
    const chin = new THREE.Mesh(new THREE.BoxGeometry(.11, .05, .03), mat('#e8731a')); add(hb, chin, [0, .03, .12], [0, 0, 0]);
    for (const sx of [-1, 1]) { const sh = new THREE.Mesh(new THREE.SphereGeometry(.11, 12, 8), bone); add(H.bones.spine, sh, [sx * .22, .13, 0], [0, 0, 0]); }
    if (H.bones.handR) { const sg = new THREE.Group(); const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.017, .017, .5, 8), mat('#9a9aa8')); sg.add(shaft); H.sk = []; for (const dir of [-1, 1]) { const bl = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, .85, 8), new THREE.MeshBasicMaterial({ color: '#ffd08a' })); const gl = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .85, 8), new THREE.MeshBasicMaterial({ color: '#ff7a10', transparent: true, opacity: .3, depthWrite: false })); bl.position.y = dir * .67; gl.position.y = dir * .67; sg.add(bl, gl); } sg.rotation.set(Math.PI / 2, 0, 0); H.bones.handR.add(sg); sg.position.set(0, .04, .1); H.saber = sg; }
  } else if (scheme === 'guard') { const hb = H.bones.head; const cap = new THREE.Mesh(new THREE.SphereGeometry(.125, 14, 10, 0, Math.PI * 2, 0, Math.PI * .6), mat('#3a4a2e')); add(hb, cap, [0, .12, 0], [0, 0, 0]); }
  // weapon in the right hand
  if (opt.gun !== false) { const gm = K.make(opt.gun === 'rifle' ? 'e_Gun_Rifle' : 'e_Gun_Pistol'); gm.rotation.y = -Math.PI / 2; const holder = new THREE.Group(); holder.add(gm); H.gunHolder = holder; H.gun = gm; if (H.bones.handR) H.bones.handR.add(holder); holder.position.set(0, .04, .02); holder.rotation.set(0, 0, 0); holder.scale.setScalar(opt.gunScale || 1.2); }
  H.setCape = (t) => { if (!H.cape) return; const p = H.cape.geometry.attributes.position, b = H.capeBase; for (let i = 0; i < p.count; i++) { const y = -b[i * 3 + 1], w = Math.min(1, y / 1.4); p.setZ(i, b[i * 3 + 2] - w * (.16 + .1 * Math.sin(t * 2.2 + b[i * 3] * 4 + y * 2.5)) - w * w * .1 * Math.sin(t * 3.1 + b[i * 3] * 6)); } p.needsUpdate = true; H.cape.geometry.computeVertexNormals(); };
  return H;
}
