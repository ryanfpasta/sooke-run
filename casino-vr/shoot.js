// BLASTER RUN: a single-player shoot-up (Han Solo fights beside you) through the station, built from free CC0 3D models.
// Engine: weapons, visible dodgeable bolts, enemy AI with cover, Han as the AI partner, pickups, barrels, shootable panels, HUD, checkpoints.
// The missions themselves are in shootmission.js.
import { THREE, area, station, onFrame, KEYS, BUTTONS, HANDS, pulse, RIG, playerW, renderer, camera, WORLD, toast, mkCanvas, canvasTex, SANS, rr, teleportTo, applyRig, addChips, VRS, saveVR, goStation } from './core.js';
import { makeVoice } from './tts.js';
import * as K from './shootkit.js';
import * as LV from './shootlevel.js';
import * as HU from './shoothuman.js';
import { makeBolts, makeParticles, makeDecals, SFX, listenerUpdate, hum } from './shootfx.js';
import { LEVELS } from './shootmission.js';
import { makeSaber, BLADE, segDist, SS } from './saberx.js';
import { makeBoss } from './shootboss.js';

export const AX = 300, AZ = 300;
const A = area('blaster', AX, AZ, { r: 9999, floor: false, bg: '#04060a', fog: [8, 46], music: null });
const G = A.grp;
export const blasterDoorPic = (() => { const W = 512, H = 860, [c, g] = mkCanvas(W, H); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#04060b'); gr.addColorStop(.55, '#101826'); gr.addColorStop(1, '#2a1014'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(120,170,255,.08)'; g.lineWidth = 1; for (let y = 0; y < H; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  // crosshair with laser bolts
  g.strokeStyle = '#ff3b2e'; g.lineWidth = 7; g.beginPath(); g.arc(256, 400, 150, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(256, 400, 105, 0, 7); g.stroke(); for (const [x0, y0, x1, y1] of [[256, 215, 256, 290], [256, 510, 256, 585], [71, 400, 146, 400], [366, 400, 441, 400]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  const bolt = (x0, y0, x1, y1, col) => { g.lineCap = 'round'; g.strokeStyle = col + '55'; g.lineWidth = 16; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = col; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  bolt(60, 700, 210, 470, '#ff3b2e'); bolt(450, 690, 300, 450, '#58ff8a'); bolt(110, 760, 230, 520, '#62b4ff');
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `900 92px ${SANS}`; g.lineWidth = 8; g.strokeStyle = '#c4161c'; g.strokeText('BLASTER', 256, 120); g.fillText('BLASTER', 256, 120); g.font = `900 120px ${SANS}`; g.strokeText('RUN', 256, 225); g.fillText('RUN', 256, 225);
  g.fillStyle = '#ffd54a'; g.font = `800 34px ${SANS}`; g.fillText('3 MISSIONS', 256, 640); g.font = `700 28px ${SANS}`; g.fillStyle = '#cfe6ff'; g.fillText('WITH CAPTAIN ROOK', 256, 690); g.fillText('SABER DUEL FINALE', 256, 730);
  g.fillStyle = '#c4161c'; g.fillRect(40, 780, 432, 8); g.fillStyle = '#ffd54a'; g.font = `800 24px ${SANS}`; g.fillText('SOLO', 256, 830); return canvasTex(c); })();

const st = station('blaster', 'BLASTER RUN', AX, AZ, -Math.PI / 2, 'blaster', { place: 'Rooms', noSign: true });
st.desk = [new THREE.Vector3(0, 1.7, -.1), new THREE.Vector3(0, 1.6, -6)];
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), UPQ = new THREE.Quaternion(), RAY = new THREE.Raycaster();
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const HQ = /Quest 3|Quest Pro/.test(navigator.userAgent) || /[?&]hq/.test(location.search);

// ---------------- state ----------------
export const GS = { L: null, idx: 0, active: false, loading: false, hp: 100, shield: 60, shT: 0, score: 0, kills: 0, wep: 'pistol', has: { pistol: true, rifle: false, saber: false }, ammo: { pistol: { mag: 12, res: 48 }, rifle: { mag: 30, res: 0 }, saber: { mag: 0, res: 0 } }, key: false, gore: VRS.shootGore !== 0, t: 0, cp: null, deadT: 0, obj: '', sub: '', subT: 0, hint: '', hintT: 0, hurtT: 0, over: false, time: 0, dmgTaken: 0 };
const WEP = { saber: { name: 'LIGHTSABER', mag: 0, dmg: 0, rate: .3, auto: false, spread: 0, reload: 0, model: null, scale: 1, kick: 0 }, pistol: { name: 'BLASTER', mag: 12, dmg: 34, rate: .22, auto: false, spread: .006, reload: 1.3, model: 'e_Gun_Pistol', scale: .9, kick: .05 }, rifle: { name: 'RIFLE', mag: 30, dmg: 22, rate: .11, auto: true, spread: .012, reload: 1.9, model: 'e_Gun_Rifle', scale: .62, kick: .035 } };
let level = null, bolts = null, FX = null, decals = null, flashLight = null, HAN = null, ready = false;
const ENEMIES = [], TARGETS = [], PICKUPS = [], TRIGGERS = [], HOOKS = [], BODIES = [];
export const origin = new THREE.Vector3();
const toL = (w, out = new THREE.Vector3()) => out.copy(w).sub(origin), toW = (l, out = new THREE.Vector3()) => out.copy(l).add(origin);
const sw2l = (v, out = new THREE.Vector3()) => { out.copy(v); WORLD.worldToLocal(out); return out.sub(origin); };
const sd2l = (d, out = new THREE.Vector3()) => { out.copy(d); return out.applyQuaternion(WORLD.getWorldQuaternion(UPQ).invert()); };
const xr = () => renderer.xr.isPresenting;
const playerL = (out = new THREE.Vector3()) => toL(playerW(), out);
const HV = makeVoice({ kind: 'male', pitch: .6, rate: 1.04, npc: 'han' });

// ---------------- pools: sounds in world space ----------------
const sfxAt = (fn, l, ...a) => { toW(l, V3); fn.call(SFX, V3.clone(), ...a); };

// ---------------- HUD (flat view: bottom bar; VR: left wrist) + subtitles ----------------
const hudC = document.createElement('canvas'); hudC.width = 512; hudC.height = 200; const hudG = hudC.getContext('2d'), hudT = new THREE.CanvasTexture(hudC); hudT.colorSpace = THREE.SRGBColorSpace;
const subC = document.createElement('canvas'); subC.width = 1024; subC.height = 200; const subG = subC.getContext('2d'), subT = new THREE.CanvasTexture(subC); subT.colorSpace = THREE.SRGBColorSpace;
const hudM = new THREE.Mesh(new THREE.PlaneGeometry(.5, .195), new THREE.MeshBasicMaterial({ map: hudT, transparent: true, depthTest: false, depthWrite: false })); hudM.renderOrder = 998; hudM.frustumCulled = false;
const wristM = new THREE.Mesh(new THREE.PlaneGeometry(.15, .0586), new THREE.MeshBasicMaterial({ map: hudT, transparent: true })); wristM.rotation.x = -Math.PI / 2; wristM.position.set(0, .015, .11);
const subM = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .195), new THREE.MeshBasicMaterial({ map: subT, transparent: true, depthTest: false, depthWrite: false })); subM.renderOrder = 998; subM.position.set(0, .3, -1.1); subM.frustumCulled = false; subM.visible = false;
const hurtM = new THREE.Mesh(new THREE.PlaneGeometry(.7, .7), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 18, 64, 64, 64); r.addColorStop(0, 'rgba(200,0,0,0)'); r.addColorStop(.6, 'rgba(180,0,0,.35)'); r.addColorStop(1, 'rgba(120,0,0,.95)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })(), transparent: true, opacity: 0, depthTest: false, depthWrite: false })); hurtM.position.z = -.25; hurtM.renderOrder = 997; hurtM.frustumCulled = false;
const xhairM = new THREE.Mesh(new THREE.RingGeometry(.012, .016, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75, depthTest: false, depthWrite: false })); xhairM.renderOrder = 998; xhairM.frustumCulled = false;
const barC = document.createElement('canvas'); barC.width = 1024; barC.height = 90; const barG = barC.getContext('2d'), barT = new THREE.CanvasTexture(barC); barT.colorSpace = THREE.SRGBColorSpace;
const barM = new THREE.Mesh(new THREE.PlaneGeometry(.9, .079), new THREE.MeshBasicMaterial({ map: barT, transparent: true, depthTest: false, depthWrite: false })); barM.renderOrder = 998; barM.position.set(0, .5, -1.1); barM.frustumCulled = false; barM.visible = false; let barLast = -1;
function drawBar(b) { const g = barG; g.clearRect(0, 0, 1024, 90); g.fillStyle = 'rgba(0,0,0,.65)'; rr(g, 4, 4, 1016, 82, 14); g.fill(); g.fillStyle = '#ff6a5a'; g.font = `800 28px ${SANS}`; g.textAlign = 'left'; g.fillText(b.name, 24, 34); const w = 976 * Math.max(0, b.hp / b.max); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(24, 46, 976, 26); g.fillStyle = b.phase === 3 ? '#ff2a2a' : b.phase === 2 ? '#ff7a2a' : '#d8362a'; g.fillRect(24, 46, w, 26); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(24 + 976 * .66, 44, 3, 30); g.fillRect(24 + 976 * .33, 44, 3, 30); barT.needsUpdate = true; }
let hudDirty = true;
function drawHud() { const g = hudG, W = 512; g.clearRect(0, 0, W, 200); g.fillStyle = 'rgba(6,10,16,.72)'; rr(g, 2, 2, W - 4, 196, 18); g.fill(); g.strokeStyle = 'rgba(120,200,255,.5)'; g.lineWidth = 2; rr(g, 2, 2, W - 4, 196, 18); g.stroke();
  const bar = (y, v, m, c, lab) => { g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(20, y, 270, 22); g.fillStyle = c; g.fillRect(20, y, 270 * clamp(v / m, 0, 1), 22); g.fillStyle = '#fff'; g.font = `700 16px ${SANS}`; g.textAlign = 'left'; g.fillText(lab + ' ' + Math.ceil(v), 26, y + 17); };
  bar(18, GS.hp, 100, GS.hp > 35 ? '#3ddc84' : '#ff4b3a', 'HEALTH'); bar(48, GS.shield, 60, '#4aa8ff', 'SHIELD');
  const w = WEP[GS.wep], a = GS.ammo[GS.wep]; g.fillStyle = '#ffd54a'; g.font = `800 20px ${SANS}`; g.textAlign = 'right'; g.fillText(w.name, W - 22, 36); g.fillStyle = a.mag === 0 && GS.wep !== 'saber' ? '#ff5a4a' : '#fff'; g.font = `900 58px ${SANS}`; g.fillText(GS.wep === 'saber' ? 'INF' : String(a.mag), W - 92, 102); g.fillStyle = '#9ab'; g.font = `700 26px ${SANS}`; g.textAlign = 'left'; if (GS.wep !== 'saber') g.fillText('/ ' + a.res, W - 84, 102);
  g.fillStyle = '#ffd54a'; g.font = `700 20px ${SANS}`; g.textAlign = 'left'; g.fillText('SCORE ' + GS.score, 20, 100); g.fillStyle = GS.key ? '#6aff9a' : '#556'; g.fillText(GS.key ? 'KEYCARD' : 'no keycard', 20, 126);
  g.fillStyle = '#7f93a8'; g.font = `700 13px ${SANS}`; g.textAlign = 'right'; g.fillText(xr() ? 'LEFT MENU BUTTON = LEAVE' : 'P = MENU / LEAVE', W - 14, 190);
  g.fillStyle = '#c9d6e6'; g.font = `600 17px ${SANS}`; g.textAlign = 'left'; wrap(g, GS.obj ? 'OBJECTIVE: ' + GS.obj : '', 20, 154, W - 40, 21); hudT.needsUpdate = true; hudDirty = false; }
function wrap(g, text, x, y, w, lh) { const ws = text.split(' '); let l = ''; for (const s of ws) { const t = l ? l + ' ' + s : s; if (g.measureText(t).width > w && l) { g.fillText(l, x, y); y += lh; l = s; } else l = t; } if (l) g.fillText(l, x, y); }
function drawSub() { const g = subG; g.clearRect(0, 0, 1024, 200); if (!GS.sub) { subM.visible = false; return; } subM.visible = true; g.fillStyle = 'rgba(0,0,0,.62)'; rr(g, 6, 6, 1012, 188, 20); g.fill(); g.textAlign = 'left'; g.font = `800 40px ${SANS}`; g.fillStyle = GS.subWho === 'han' ? '#ffd54a' : '#9fd0ff'; g.fillText(GS.subWho === 'han' ? 'ROOK' : GS.subWho === 'sith' ? 'DARTH SANCHEZ' : (GS.subWho || '').toUpperCase(), 28, 56); g.fillStyle = '#fff'; g.font = `600 38px ${SANS}`; wrap(g, GS.sub, 28, 108, 968, 46); subT.needsUpdate = true; }
export function say(who, text, ms = 3600) { GS.subWho = who; GS.sub = text; GS.subT = ms / 1000; drawSub(); if (who === 'han' && HV && now() - lastVoice > 6) { lastVoice = now(); try { HV.speak(text); } catch (e) {} } }
let lastVoice = 0; const now = () => performance.now() / 1000;
export function objective(t) { GS.obj = t; hudDirty = true; if (t) toast('OBJECTIVE: ' + t, 3.5); }
const hint = (t, s = 2.5) => { GS.hint = t; GS.hintT = s; };

// ---------------- weapons ----------------
let gunFlat = null, gunVR = null, nextShot = 0, reloadT = 0, trig = false, recoil = 0, flashT = 0, gunOwner = null;
function makeGun(name) { const holder = new THREE.Group(), m = K.make(WEP[name].model); m.rotation.y = -Math.PI / 2; m.scale.setScalar(WEP[name].scale); holder.add(m); const mz = new THREE.Object3D(); mz.position.set(name === 'rifle' ? -.62 * .62 / .62 * .62 : -.34 * .9 / .9 * .9, .06, 0); holder.add(mz);
  // muzzle position in the model's own x (barrel along -x), after rotation it points -z
  const len = name === 'rifle' ? .75 * WEP.rifle.scale : .37 * WEP.pistol.scale; mz.position.set(0, .05 * WEP[name].scale, -len - .02);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(.16, .16), new THREE.MeshBasicMaterial({ map: flashTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); fl.visible = false; fl.position.copy(mz.position); fl.position.z -= .03; holder.add(fl);
  const fl2 = fl.clone(); fl2.rotation.y = Math.PI / 2; holder.add(fl2);
  const dc = document.createElement('canvas'); dc.width = 128; dc.height = 64; const dg = dc.getContext('2d'), dt = new THREE.CanvasTexture(dc); const disp = new THREE.Mesh(new THREE.PlaneGeometry(.05, .025), new THREE.MeshBasicMaterial({ map: dt, transparent: true })); disp.position.set(.013, .06 * WEP[name].scale + .03, -.06); disp.rotation.y = Math.PI / 2 - .35; disp.position.x = .028; disp.position.y = .07; holder.add(disp);
  return { holder, muzzle: mz, flash: [fl, fl2], disp: { dc, dg, dt, last: '' }, name }; }
let FT = null; function flashTex() { if (FT) return FT; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,220,150,.9)'); r.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); FT = new THREE.CanvasTexture(c); return FT; }
function buildGuns() { for (const o of [gunFlat, gunVR]) if (o) o.holder.parent && o.holder.parent.remove(o.holder); gunFlat = gunVR = null; if (GS.wep === 'saber') { mountSaber(); hudDirty = true; return; } if (SAB && SAB.target) { SAB.retract(); }
  gunFlat = makeGun(GS.wep); gunFlat.holder.position.set(.17, -.17, -.45); gunFlat.holder.rotation.set(.04, -.06, 0); gunFlat.holder.scale.setScalar(.7); camera.add(gunFlat.holder); gunFlat.base = gunFlat.holder.position.clone();
  gunVR = makeGun(GS.wep); gunVR.holder.position.set(0, -.04, .02); gunVR.holder.rotation.x = .0; const H = rightHand(); if (H) H.ctl.add(gunVR.holder); gunOwner = H; gunVR.base = gunVR.holder.position.clone(); updateDisp(true); }
const rightHand = () => HANDS.find(h => h.src && !h.isHand && h.src.handedness === 'right') || HANDS.find(h => h.src && !h.isHand) || null;
function curGun() { return GS.wep === 'saber' ? null : xr() ? gunVR : gunFlat; }
function updateDisp(force) { if (GS.wep === 'saber') { hudDirty = true; return; } for (const gn of [gunFlat, gunVR]) { if (!gn) continue; const a = GS.ammo[GS.wep], s = reloadT > 0 ? 'RLD' : String(a.mag); if (!force && gn.disp.last === s) continue; gn.disp.last = s; const g = gn.disp.dg; g.fillStyle = '#06141c'; g.fillRect(0, 0, 128, 64); g.fillStyle = reloadT > 0 || a.mag <= 3 ? '#ff5a4a' : '#6ff0ff'; g.font = `900 46px ${SANS}`; g.textAlign = 'center'; g.fillText(s, 64, 48); gn.disp.dt.needsUpdate = true; } hudDirty = true; }
function aimRay(out) { // returns muzzle (level coords) and direction (level coords)
  const gn = curGun(); if (!gn) return null; gn.muzzle.getWorldPosition(V); sw2l(V, out.o);
  if (xr()) { const H = gunOwner || rightHand(); if (!H) return null; H.ctl.updateMatrixWorld(); V2.set(0, 0, -1).transformDirection(H.ctl.matrixWorld); sd2l(V2, out.d);
    const off = HANDS.find(h => h !== H && h.src && !h.isHand); if (off) { // two-handed steadying: aim along the line from the gun hand to the support hand when it is close and in front
      const ph = new THREE.Vector3().setFromMatrixPosition(H.ctl.matrixWorld), po = new THREE.Vector3().setFromMatrixPosition((off.grip || off.ctl).matrixWorld), dv = po.clone().sub(ph), dl = dv.length(); if (dl > .12 && dl < .5) { dv.divideScalar(dl); if (dv.dot(V2) > .8) { sd2l(dv, V); out.d.lerp(V, .75).normalize(); } } }
    return out; }
  RAY.setFromCamera(mouseN, camera); sw2l(RAY.ray.origin, V); sd2l(RAY.ray.direction, V2).normalize(); const rc = LV.raycast(level, V, V2, 60); let hitD = rc ? rc.t : 60; // converge on what the cursor points at (enemies too)
  let best = hitD; for (const e of ENEMIES) { if (e.dead) continue; const dx = e.x - V.x, dy = (e.y + (e.type === 'drone' ? 0 : .9)) - V.y, dz = e.z - V.z, t = dx * V2.x + dy * V2.y + dz * V2.z; if (t < 0 || t > best) continue; const px = V.x + V2.x * t - e.x, py = V.y + V2.y * t - (e.y + (e.type === 'drone' ? 0 : .9)), pz = V.z + V2.z * t - e.z; if (Math.hypot(px, py * .6, pz) < (e.r || .5)) best = t; }
  V3.copy(V).addScaledVector(V2, best); out.d.subVectors(V3, out.o).normalize(); return out; }
const AIM = { o: new THREE.Vector3(), d: new THREE.Vector3() };
function fire() { if (!GS.active || GS.deadT > 0) return; if (GS.wep === 'saber') { slash(); return; } const w = WEP[GS.wep], a = GS.ammo[GS.wep], t = now(); if (t < nextShot || reloadT > 0) return; if (a.mag <= 0) { SFX.empty(); nextShot = t + .3; startReload(); return; }
  if (!aimRay(AIM)) return; a.mag--; nextShot = t + w.rate; const d = AIM.d.clone(); d.x += rnd(-1, 1) * w.spread; d.y += rnd(-1, 1) * w.spread; d.z += rnd(-1, 1) * w.spread; d.normalize();
  bolts.fire('player', AIM.o, d, 64, w.dmg, { owner: 'player', len: 1.1 }); sfxAt(SFX.shot, AIM.o, 'player'); recoil = 1; flashT = .05; const gn = curGun(); gn.flash.forEach(f => f.visible = true); flashLight.position.copy(AIM.o); flashLight.intensity = 3.5; flashLight.visible = true;
  if (xr()) { const H = gunOwner; if (H) pulse(H, .55, 45); const o = HANDS.find(h => h !== H && h.src); if (o && .5 < 0) pulse(o, .2, 20); } updateDisp(); if (a.mag <= 0) hint('RELOAD: press A or R', 2); hudDirty = true; }
function startReload() { if (GS.wep === 'saber') return; const a = GS.ammo[GS.wep], w = WEP[GS.wep]; if (reloadT > 0 || a.mag >= w.mag || a.res <= 0) { if (a.res <= 0 && a.mag <= 0) hint('OUT OF AMMO: find a pickup', 2.5); return; } reloadT = w.reload; sfxAt(SFX.reload, playerL()); updateDisp(true); }
function finishReload() { const a = GS.ammo[GS.wep], w = WEP[GS.wep], n = Math.min(w.mag - a.mag, a.res); a.mag += n; a.res -= n; updateDisp(true); }
function switchWeapon() { const list = ['pistol', 'rifle', 'saber'].filter(k => GS.has[k]); if (list.length < 2) return; GS.wep = list[(list.indexOf(GS.wep) + 1) % list.length]; reloadT = 0; buildGuns(); if (GS.wep === 'saber') SAB.ignite(); sfxAt(SFX.pick, playerL()); hudDirty = true; }


// ---------------- lightsaber ----------------
let SAB = null, slashT = 0, slashDir = 1, sabXR = null;
function mountSaber() { if (!SAB) { SAB = makeSaber({ color: BLADE.blue, len: 1.05, toLocal: (w, out) => sw2l(w, out), parent: level.root, originW: origin, lightMax: 1.4 }); level.root.add(SAB.trail); } SAB.root.visible = true; const wantXR = xr(); if (wantXR) { const H = rightHand(); gunOwner = H; if (H) { H.ctl.add(SAB.root); SAB.root.position.set(0, -.01, .08); SAB.root.rotation.set(0, 0, 0); } } else { camera.add(SAB.root); SAB.root.position.set(.2, -.32, -.5); } sabXR = wantXR; SAB.ignite(); }
function slash() { if (slashT > 0 || xr()) return; slashT = .3; slashDir = -slashDir; sfxAt(SFX.servo, playerL()); }
const SQ = new THREE.Quaternion();
function saberPose(dt) { if (!SAB) return; if (GS.wep === 'saber' && sabXR !== xr()) mountSaber(); if (xr()) return; // flat view: the blade follows the cursor, a click makes a slash
  const fov = camera.fov * Math.PI / 180, hh = Math.tan(fov / 2), hw = hh * camera.aspect, d = .9; let tx = mouseN.x * hw * d, ty = mouseN.y * hh * d + .1; if (slashT > 0) { slashT -= dt; const p = 1 - Math.max(0, slashT) / .3, e = Math.sin(p * Math.PI * .5); tx = (slashDir > 0 ? -.7 + 1.4 * e : .7 - 1.4 * e) * .6 * d; ty = (.55 - Math.sin(p * Math.PI) * .55 - .1) * .5; }
  if (guard && slashT <= 0) { tx = 0; ty = .2; } V.set(tx, ty, -d).sub(SAB.root.position).normalize(); SQ.setFromUnitVectors(new THREE.Vector3(0, 0, -1), V); SAB.root.quaternion.slerp(SQ, 1 - Math.exp(-dt * (slashT > 0 ? 38 : 16))); }
function deflectBolt(bo, a, b) { const sp = bo.p.clone(); bo.dead = true; let dir; const ow = bo.owner; if (ow && typeof ow === 'object' && ow.x !== undefined && !ow.dead) { const tp = V2.set(ow.x, (ow.type === 'drone' ? ow.y : headY(ow) * .65), ow.z); dir = tp.clone().sub(sp).normalize(); dir.x += rnd(-.04, .04); dir.y += rnd(-.04, .04); } else { dir = bo.d.clone().negate(); dir.x += rnd(-.3, .3); dir.y += rnd(-.15, .3); dir.z += rnd(-.3, .3); dir.normalize(); }
  bolts.fire('player', sp, dir, 58, 80, { owner: 'player', len: 1.4 }); impact(sp, V3.copy(bo.d).negate(), 'metal'); SS.zap(toW(sp)); for (let i = 0; i < 14; i++) FX.sparks.emit(sp, V2.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(rnd(2, 6)), rnd(.15, .4), .09, BLADE.blue, { g: 2 }); flashLight.position.copy(sp); flashLight.intensity = 4; flashT = Math.max(flashT, .08); if (!GS.deflectTold) { GS.deflectTold = true; hint('DEFLECTED! The shot goes back at them', 2.5); } if (xr() && gunOwner) pulse(gunOwner, .9, 70); GS.score += 5; hudDirty = true; }
function saberTick(dt, t) { if (!SAB) return; saberPose(dt); SAB.update(dt, t); if (GS.wep !== 'saber' && SAB.ext === 0) { SAB.root.visible = false; return; } if (!SAB.on) return; const a = SAB.base, b = SAB.tip, hv = SAB.vel;
  for (const bo of bolts.list) { if (bo.dead || bo.kind !== 'enemy') continue; if (segDist(a, b, bo.p) < (xr() ? .5 : guard ? 1.3 : .9)) deflectBolt(bo, a, b); }
  for (const e of ENEMIES) { if (e.dead || e.boss) continue; if (e.sabCd > 0) { e.sabCd -= dt; continue; } let hit = false, hp = null; const ys = e.type === 'drone' ? [e.y] : e.type === 'trooper' ? [.5, 1.0, 1.5] : e.type === 'hound' ? [.6, 1.1] : [1.0, 2.0, 3.0]; for (const y of ys) { const c = V.set(e.x, y + (e.type === 'drone' ? 0 : e.y), e.z); if (segDist(a, b, c) < (e.type === 'drone' ? .6 : e.type === 'trooper' ? .45 : e.r + .2)) { hit = true; hp = c.clone(); break; } }
    if (hit && hv > (xr() ? 2.4 : 1.4)) { e.sabCd = .45; const dmg = (e.type === 'walker' ? 28 : 75) + hv * 6; const nrm = V2.set(rnd(-1, 1), .3, rnd(-1, 1)).normalize().clone(); damage(e, dmg, 'body', true, hp, nrm); SS.sizzle(toW(hp)); if (GS.gore && e.type === 'trooper') blood(hp, nrm, 1.2); for (let i = 0; i < 8; i++) FX.sparks.emit(hp, V2.set(rnd(-1, 1), rnd(-.5, 1), rnd(-1, 1)).multiplyScalar(rnd(2, 5)), rnd(.2, .45), .07, BLADE.blue, { g: 5 }); if (xr() && gunOwner) pulse(gunOwner, 1, 90); } }
  for (const tg of TARGETS) { if (tg.dead || !tg.onHit || tg.panel) continue; if (hv > 2 && segDist(a, b, V.set(tg.x, .6, tg.z)) < tg.r + .3) { tg.onHit(70, { owner: 'player' }); } }
  for (const tg of TARGETS) { if (!tg.panel || tg.dead || !tg.onHit) continue; if (segDist(a, b, V.set(tg.x, tg.y, tg.z)) < .75) { tg.onHit(0, { owner: 'player' }); if (xr() && gunOwner) pulse(gunOwner, .8, 80); } }
  if (xr() && gunOwner && SAB.on) { gunOwner.hapT = (gunOwner.hapT || 0) - dt; if (gunOwner.hapT <= 0) { gunOwner.hapT = .08; pulse(gunOwner, .05 + Math.min(.35, hv * .03), 40); } } }

// ---------------- input ----------------
let guard = false, dashT = 0, dashCd = 0, yawV = 0, strafeLast = 1; const vel = { x: 0, z: 0 }, dashV = { x: 0, z: 0 }; const PEND = [];
const mouseN = new THREE.Vector2(.25, -.1), keys = {}; const cv = renderer.domElement;
cv.addEventListener('pointermove', e => { if (!GS.active) return; const r = cv.getBoundingClientRect(); mouseN.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); });
cv.addEventListener('contextmenu', e => { if (GS.active && RIG.area === 'blaster') e.preventDefault(); });
cv.addEventListener('pointerdown', e => { if (GS.active && e.button === 2 && !xr()) { guard = true; e.preventDefault(); } });
cv.addEventListener('pointerdown', e => { if (!GS.active || xr() || e.button !== 0) return; trig = true; fire(); });
addEventListener('pointerup', e => { trig = false; if (e.button === 2) guard = false; });
addEventListener('keydown', e => { if (!GS.active || RIG.area !== 'blaster' || xr()) return; const k = e.code;
  if (['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight', 'KeyC'].includes(k)) { keys[k] = true; e.stopImmediatePropagation(); e.preventDefault(); return; }
  if (k === 'KeyR') { startReload(); e.stopImmediatePropagation(); } else if (k === 'Tab' || k === 'KeyX') { switchWeapon(); e.preventDefault(); e.stopImmediatePropagation(); } else if (k === 'KeyF') { useKey(); e.stopImmediatePropagation(); } else if (k === 'KeyG') { setGore(!GS.gore); e.stopImmediatePropagation(); }
  else if (k === 'KeyV') { guard = true; e.stopImmediatePropagation(); } else if (k === 'Space') { trig = true; fire(); e.preventDefault(); e.stopImmediatePropagation(); } }, true);
addEventListener('keyup', e => { delete keys[e.code]; if (e.code === 'Space') trig = false; if (e.code === 'KeyV') guard = false; }, true);
BUTTONS.push((b) => { if (!GS.active || RIG.area !== 'blaster') return; if (b === 'a') startReload(); else if (b === 'b') switchWeapon(); });
for (const H of HANDS) { H.ctl.addEventListener('selectstart', () => { if (GS.active && RIG.area === 'blaster' && xr() && (!gunOwner || H === gunOwner)) { trig = true; fire(); } }); H.ctl.addEventListener('selectend', () => { trig = false; }); }
function setGore(on) { GS.gore = on; VRS.shootGore = on ? 1 : 0; try { saveVR(); } catch (e) {} toast('Gore: ' + (on ? 'ON' : 'OFF'), 2); }
function useKey() { /* interact: pickups auto-collect; this opens nearby locked-with-key doors */ const p = playerL(); for (const id in level.doors) { const d = level.doors[id]; if (d.locked && d.needsKey && GS.key && Math.hypot(p.x - d.i * 4, p.z - d.j * 4) < 4.5) { unlock(id); GS.key = false; hudDirty = true; sfxAt(SFX.chime, p, true); say('', 'Keycard accepted.'); } } }
function unlock(id) { const d = level.doors[id]; if (!d) return; d.locked = false; d.needsKey = false; d.target = 1; setDoorLight(d); sfxAt(SFX.door, new THREE.Vector3(d.i * 4, 1.5, d.j * 4), true); }
function setDoorLight(d) { if (d.lamp) d.lamp.material.color.set(d.locked ? (d.needsKey ? '#ffb020' : '#ff2a2a') : '#3dff7a'); }

// ---------------- damage to the player ----------------
function guideTick(dt, t) { const p = playerL(); GS.nudgeT = (GS.nudgeT || 0) - dt; let nearPanel = false;
  for (const tg of TARGETS) { if (!tg.panel || tg.dead) continue; if (tg.beam) tg.beam.material.opacity = .22 + .18 * Math.sin(t * 5); tg.led.material.color.set(Math.sin(t * 7) > 0 ? '#ff2a2a' : '#ffb020'); if (Math.hypot(p.x - tg.x, p.z - tg.z) < 14) nearPanel = true; }
  if (nearPanel && GS.nudgeT <= 0) { GS.nudgeT = 22; hint(GS.wep === 'saber' ? 'Touch the glowing panel with your lightsaber, or press Tab / B to switch to the blaster and shoot it' : 'Shoot the glowing panel to continue', 5); }
  if (GS.key) { GS.keyT = (GS.keyT || 0) - dt; if (GS.keyT <= 0) { GS.keyT = .3; useKey(); } }
  else { GS.lockT = (GS.lockT || 0) - dt; if (GS.lockT <= 0) for (const id in level.doors) { const d = level.doors[id]; if (d.locked && d.needsKey && Math.hypot(p.x - d.i * 4, p.z - d.j * 4) < 4.5) { GS.lockT = 8; hint('Locked. Find the keycard first', 3); } } } }
function hurtPlayer(n, from) { if (GS.deadT > 0 || GS.over) return; GS.shT = 4; GS.dmgTaken += n; if (GS.shield > 0) { const s = Math.min(GS.shield, n); GS.shield -= s; n -= s; if (GS.shield <= 0) SFX.shieldDown(); } if (n > 0) { GS.hp -= n; SFX.hurt(); GS.hurtT = .6; } else { GS.hurtT = Math.max(GS.hurtT, .25); sfxAt(SFX.hit, playerL()); }
  if (xr()) for (const H of HANDS) pulse(H, .5, 80); hudDirty = true; if (GS.hp <= 0) die(); }
function die() { GS.deadT = 3.2; GS.hp = 0; say('', 'You are down...', 2800); SFX.hurt(); }
function respawn() { GS.hp = 100; GS.shield = 60; GS.deadT = 0; const cp = GS.cp || level.start; teleportTo(toW(new THREE.Vector3(cp.x, 1.7, cp.z))); for (const k in GS.ammo) { const a = GS.ammo[k], w = WEP[k]; if (GS.has[k]) { a.res = Math.max(a.res, w.mag * 2); a.mag = w.mag; } } updateDisp(true); say('han', 'Up you get, pal. Let\'s try that again.'); hudDirty = true; if (HAN) { HAN.x = cp.x - 1.2; HAN.z = cp.z; } }

// ---------------- effects helpers ----------------
function impact(p, n, kind = 'wall', size = .3) { if (!FX) return; const up = V.set(0, 0, 0); for (let i = 0; i < 6; i++) { V2.set(n.x + rnd(-.7, .7), n.y + rnd(-.3, .9), n.z + rnd(-.7, .7)).multiplyScalar(rnd(1.5, 4)); FX.sparks.emit(p, V2, rnd(.18, .45), rnd(.05, .09), kind === 'blood' ? '#ff2a1a' : '#ffb347', { g: 7 }); }
  if (kind === 'wall') { decals.add('scorch', p, n, size); FX.smoke.emit(p, V2.set(0, .5, 0).addScaledVector(n, .3), .9, .14, '#5a5a5a', { grow: .35, drag: 1.2 }); } void up; }
function blood(p, n, amt = 1) { if (!GS.gore || !FX) return; for (let i = 0; i < 5 * amt; i++) { V2.set(n.x * rnd(.5, 2) + rnd(-1, 1), rnd(.2, 1.6), n.z * rnd(.5, 2) + rnd(-1, 1)); FX.sparks.emit(p, V2, rnd(.3, .7), rnd(.045, .08), '#a30c10', { g: 9 }); } FX.smoke.emit(p, V2.set(n.x * .4, .3, n.z * .4), .6, .2, '#7a0b0d', { grow: .3, drag: 1.5 }); if (Math.random() < .55) decals.add('blood', V.set(p.x + n.x * 1.2, .02, p.z + n.z * 1.2), V2.set(0, 1, 0), rnd(.35, .7)); }
function explosion(p, rad = 4.5, dmg = 120, byPlayer = true) { sfxAt(SFX.explode, p, 1); for (let i = 0; i < 40; i++) { V2.set(rnd(-1, 1), rnd(-.2, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(2, 9)); FX.sparks.emit(p, V2, rnd(.3, .9), rnd(.06, .14), pick(['#ffcf6a', '#ff8a2a', '#fff3c0']), { g: 4, drag: .6 }); } for (let i = 0; i < 14; i++) { V2.set(rnd(-1, 1), rnd(.2, 1.4), rnd(-1, 1)).multiplyScalar(rnd(.5, 2)); FX.smoke.emit(p, V2, rnd(1, 2), rnd(.4, .7), pick(['#3a3a3a', '#555', '#ff7a2a']), { grow: 1.2, drag: .8 }); }
  decals.add('scorch', V.set(p.x, .02, p.z), V2.set(0, 1, 0), 2.2); flashLight.position.copy(p); flashLight.intensity = 8; flashLight.visible = true; flashT = .12;
  for (const e of ENEMIES) { if (e.dead) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < rad) damage(e, dmg * (1 - d / rad * .7), 'body', byPlayer); }
  for (const t of TARGETS) { if (t.dead || !t.explodes && !t.hp) continue; const d = Math.hypot(t.x - p.x, t.z - p.z); if (d < rad && d > .01 && t.onHit) t.onHit(80, null); }
  const pl = playerL(); const d = Math.hypot(pl.x - p.x, pl.z - p.z); if (d < rad) hurtPlayer(Math.round(40 * (1 - d / rad)) + 4); if (HAN) { const dh = Math.hypot(HAN.x - p.x, HAN.z - p.z); if (dh < rad) hurtHan(30); }
  if (xr()) for (const H of HANDS) pulse(H, .9, 150); }

// ---------------- enemies ----------------
const DEF = { trooper: { hp: 60, score: 100, r: .4, speed: 2.3 }, drone: { hp: 24, score: 120, r: .5, speed: 3.4 }, hound: { hp: 70, score: 150, r: .8, speed: 6.2 }, walker: { hp: 420, score: 800, r: 1.2, speed: 1.3 } };
export function spawn(type, x, z, o = {}) { const d = DEF[type]; const e = { type, x, z, y: 0, yaw: o.yaw || 0, hp: d.hp * (o.hpMul || 1), max: d.hp * (o.hpMul || 1), r: d.r, speed: d.speed, state: o.idle === false ? 'alert' : 'idle', st: 0, t: rnd(1), dead: false, tag: o.tag || '', cd: rnd(1, 2), burst: 0, bcd: 0, crouch: false, cover: null, score: d.score, hurt: 0, rifle: !!o.rifle, anchor: { x, z }, strafe: rnd() < .5 ? 1 : -1, stT: 0, patrol: o.patrol || null, pi: 0, fl: 0, group: o.group || '' };
  if (type === 'trooper') { const h = HU.makeHuman('trooper', { gun: e.rifle ? 'rifle' : 'pistol', gunScale: e.rifle ? 1 : 1.2 }); e.h = h; e.root = h.root; h.play('Pistol_Idle_Loop'); }
  else { const m = K.make(type === 'drone' ? 'e_Enemy_EyeDrone' : type === 'hound' ? 'e_Enemy_Trilobite' : 'e_Enemy_QuadShell'); const mix = new THREE.AnimationMixer(m), acts = {}; const clips = m.userData.anims || []; for (const c of clips) acts[c.name] = mix.clipAction(c); e.root = m; e.mix = mix; e.acts = acts; e.play = (n, once) => { const a = acts[n]; if (!a || e.cur === n) return; if (e.curA) e.curA.fadeOut(.15); a.reset().setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity).setEffectiveWeight(1).fadeIn(.15).play(); a.clampWhenFinished = !!once; e.curA = a; e.cur = n; }; e.play(type === 'hound' ? 'Walk' : 'Idle'); if (type === 'walker') { m.scale.setScalar(1.4); e.r = 1.5; } if (type === 'hound') m.scale.setScalar(.8); if (type === 'drone') { e.y = o.y || 1.9; e.hum = hum(new THREE.Vector3(), 110, .035); } }
  e.root.position.set(x, e.y, z); level.root.add(e.root); ENEMIES.push(e); return e; }
const alive = (tag) => ENEMIES.filter(e => !e.dead && (!tag || e.tag === tag || e.group === tag)).length;
const headY = e => e.type === 'drone' ? e.y : e.type === 'trooper' ? (e.crouch ? 1.15 : 1.5) : e.type === 'walker' ? 2.5 : 1.0;
function hitTest(e, p) { if (e.dead) return null; const dx = p.x - e.x, dz = p.z - e.z, hd = Math.hypot(dx, dz), dy = p.y - e.y; if (e.type === 'drone') return Math.hypot(dx, dz, p.y - e.y) < .55 ? 'body' : null;
  if (e.type === 'trooper' || e.type === 'boss') { const top = e.crouch ? 1.2 : 1.9; if (dy < 0 || dy > top) return null; const hy = e.crouch ? 1.0 : 1.38; if (dy > hy && hd < .2) return 'head'; return hd < .36 ? 'body' : null; }
  if (e.type === 'hound') return hd < .95 && dy > 0 && dy < 1.7 ? 'body' : null;
  return hd < 1.5 && dy > 0 && dy < 3.2 ? (dy > 2.3 ? 'head' : 'body') : null; }
function damage(e, n, zone, byPlayer = true, p, nrm) { if (e.dead) return; if (e.takeDamage) return e.takeDamage(n, zone, byPlayer, p, nrm); if (zone === 'head') n *= 2.2; if (e.type === 'walker') n *= zone === 'head' ? 1 : .55; e.hp -= n; e.hurt = .25; if (e.state === 'idle') { e.state = 'alert'; alertNear(e); } sfxAt(SFX.hit, V.set(e.x, e.y + 1, e.z));
  if (p) { if (e.type === 'trooper') { impact(p, nrm || V2.set(0, 1, 0), 'blood'); if (e.hp < e.max * .6 || zone === 'head') blood(p, nrm || V2.set(0, 0, 0), zone === 'head' ? 1.6 : .8); } else { impact(p, nrm || V2.set(0, 1, 0), 'metal'); } }
  if (e.h && e.hp > 0 && n > 8 && Math.random() < .5) e.h.shoot('Hit_Chest'); if (e.hp <= 0) kill(e, byPlayer, zone); else if (e.type === 'drone') e.fl = .12; }
function alertNear(e) { for (const o of ENEMIES) if (!o.dead && o.state === 'idle' && Math.hypot(o.x - e.x, o.z - e.z) < 12) o.state = 'alert'; }
function kill(e, byPlayer, zone) { e.dead = true; e.deadT = 0; GS.kills++; if (byPlayer) { GS.score += e.score + (zone === 'head' ? 50 : 0); if (zone === 'head') toast('HEADSHOT +50', 1); } hudDirty = true;
  if (e.type === 'trooper') { e.h.play('Death01', { once: true, fade: .08 }); if (GS.gore) blood(V.set(e.x, 1.3, e.z), V2.set(rnd(-1, 1), 0, rnd(-1, 1)), 1.4); decals.add(GS.gore ? 'blood' : 'scorch', V.set(e.x, .02, e.z), V2.set(0, 1, 0), GS.gore ? 1.0 : .7); BODIES.push(e); if (BODIES.length > 4) { const o = BODIES.shift(); o.remove = true; } if (Math.random() < .28) dropPickup(e.x, e.z); }
  else if (e.type === 'drone') { explosion(V.set(e.x, e.y, e.z), 2.2, 20, byPlayer); e.remove = true; if (e.hum) e.hum.stop(); if (Math.random() < .3) dropPickup(e.x, e.z); }
  else if (e.type === 'hound') { if (e.play) e.play('TurnOff', true); sfxAt(SFX.explode, V.set(e.x, 1, e.z), .5); for (let i = 0; i < 20; i++) FX.sparks.emit(V.set(e.x, 1, e.z), V2.set(rnd(-1, 1), rnd(.2, 1.2), rnd(-1, 1)).multiplyScalar(rnd(2, 6)), rnd(.3, .7), rnd(.05, .1), '#ffd070', { g: 6 }); BODIES.push(e); if (BODIES.length > 4) BODIES.shift().remove = true; }
  else { explosion(V.set(e.x, 1.3, e.z), 5, 60, byPlayer); if (e.play) e.play('TurnOff', true); BODIES.push(e); } HOOKS.forEach(f => f('kill', e)); }
function dropPickup(x, z) { const r = Math.random(); addPickup(r < .5 ? 'ammo' : 'health', x + rnd(-.3, .3), z + rnd(-.3, .3)); }

const sees = (e, from, to, range = 30) => { const dx = to.x - from.x, dz = to.z - from.z; if (dx * dx + dz * dz > range * range) return false; return LV.hasLOS(level, from, to); };
function stepTo(e, tx, tz, sp, dt) { const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz); if (d < .05) return 0; const s = Math.min(d, sp * dt), [nx, nz] = LV.slide(level, e.x, e.z, dx / d * s, dz / d * s, e.type === 'walker' ? 1 : e.type === 'hound' ? .6 : .35); const moved = Math.hypot(nx - e.x, nz - e.z); e.x = nx; e.z = nz; return moved; }
// grid path (BFS over floor cells, doors are passable) so enemies and Han can find their way through rooms
function pathNext(fx, fz, tx, tz) { const L = level, fi = Math.round(fx / 4), fj = Math.round(fz / 4), ti = Math.round(tx / 4), tj = Math.round(tz / 4); if (fi === ti && fj === tj) return [tx, tz]; const key = (i, j) => j * 200 + i, prev = new Map([[key(fi, fj), null]]), q = [[fi, fj]]; let found = false;
  for (let h = 0; h < q.length && !found; h++) { const [i, j] = q[h]; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || b >= L.h || a >= L.w || !L.cells[b][a].floor || prev.has(key(a, b))) continue; const dr = L.cells[b][a].door; if (dr && dr.locked) continue; prev.set(key(a, b), [i, j]); if (a === ti && b === tj) { found = true; break; } q.push([a, b]); } }
  if (!found) return null; let c = [ti, tj], p = prev.get(key(ti, tj)), last = c; while (p && !(p[0] === fi && p[1] === fj)) { last = p; p = prev.get(key(p[0], p[1])); } return [last[0] * 4, last[1] * 4]; }
const face = (e, tx, tz, dt, rate = 8) => { const want = Math.atan2(tx - e.x, tz - e.z); let d = want - e.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; e.yaw += d * Math.min(1, dt * rate); };
function enemyShot(e, from, speed = 17, dmg = 8, spread = .07) { PEND.push({ e, f: from.clone(), speed: speed * .62, dmg, spread, t: .27 }); for (let i = 0; i < 2; i++) FX.sparks.emit(from, V2.set(0, 0, 0), .27, .55, '#ff4a2a', {}); if (!GS.has.saber || GS.wep !== 'saber') { if (!GS.sabTold && GS.has.saber) { GS.sabTold = true; hint('Switch to the lightsaber (Tab / B) to bat shots back', 3); } } }
function fireEnemyShot(e, from, speed, dmg, spread) { const pl = playerL(V); const tgt = V2.set(pl.x + rnd(-.3, .3), pl.y - .45 + rnd(-.2, .2), pl.z + rnd(-.3, .3)); const dir = V3.copy(tgt).sub(from).normalize(); dir.x += rnd(-1, 1) * spread; dir.y += rnd(-1, 1) * spread * .6; dir.z += rnd(-1, 1) * spread; bolts.fire('enemy', from, dir, speed, dmg, { owner: e, len: 1.5, life: 4.5 }); sfxAt(SFX.shot, from, 'enemy'); }
function pendTick(dt) { for (let i = PEND.length - 1; i >= 0; i--) { const p = PEND[i]; p.t -= dt; if (p.e.dead) { PEND.splice(i, 1); continue; } if (p.t <= 0) { fireEnemyShot(p.e, p.f, p.speed, p.dmg, p.spread); PEND.splice(i, 1); } }
  for (const b of bolts.list) if (!b.dead && b.kind === 'enemy') { b.tr = (b.tr || 0) + dt; if (b.tr > .028) { b.tr = 0; FX.sparks.emit(b.p, V2.set(0, 0, 0), .24, .17, '#ff6a3a', {}); } } }
function coverFor(e) { const pl = playerL(); let best = null, bd = 1e9; for (const t of TARGETS) { if (!t.cover || t.dead) continue; const d = Math.hypot(t.x - e.x, t.z - e.z); if (d > 9 || t.taken && t.taken !== e) continue; const dx = t.x - pl.x, dz = t.z - pl.z, dl = Math.hypot(dx, dz) || 1; const sx = t.x + dx / dl * .9, sz = t.z + dz / dl * .9; if (!LV.canStand(level, sx, sz, .35)) continue; if (Math.hypot(sx - pl.x, sz - pl.z) < 4) continue; if (d < bd) { bd = d; best = { t, x: sx, z: sz }; } } if (best) best.t.taken = e; return best; }
function updTrooper(e, dt) { const h = e.h, pl = playerL(); const eye = V.set(e.x, 1.55, e.z); const vis = sees(e, eye, V2.set(pl.x, pl.y - .3, pl.z), 28), dist = Math.hypot(pl.x - e.x, pl.z - e.z);
  if (e.state === 'idle') { if (e.patrol) { const p = e.patrol[e.pi % e.patrol.length]; if (stepTo(e, p[0], p[1], 1.4, dt) < .001 || Math.hypot(p[0] - e.x, p[1] - e.z) < .4) e.pi++; face(e, p[0], p[1], dt, 4); h.play('Walk_Loop'); } else h.play('Pistol_Idle_Loop'); if (vis && dist < 14) { e.state = 'alert'; alertNear(e); say('', '', 0); } e.moving = false; }
  else { e.stT -= dt;
    if (e.crouch) { // behind cover: pop up, burst, drop down
      face(e, pl.x, pl.z, dt, 6); e.cd -= dt; if (e.cd > 0 && e.burst === 0) { h.play('Crouch_Idle_Loop'); } else { if (e.burst === 0) { e.burst = 3; e.bcd = 0; e.crouch = false; h.play('Pistol_Aim_Neutral'); } } }
    else {
      let mv = 0; const wantD = e.rifle ? 11 : 8;
      if (!vis) { const nx = pathNext(e.x, e.z, pl.x, pl.z); if (nx) { mv = stepTo(e, nx[0], nx[1], e.speed * 1.3, dt); face(e, nx[0], nx[1], dt, 6); } h.play('Jog_Fwd_Loop'); e.burst = 0; }
      else { face(e, pl.x, pl.z, dt, 9); if (e.burst > 0) { e.bcd -= dt; h.play('Pistol_Aim_Neutral'); if (e.bcd <= 0) { e.bcd = .36; e.burst--; const m = V.set(e.x + Math.sin(e.yaw) * .55, 1.35, e.z + Math.cos(e.yaw) * .55); enemyShot(e, m, 14, e.rifle ? 3 : 5, .13); h.shoot('Pistol_Shoot'); e.muz = .06; if (e.burst === 0) { e.cd = rnd(1.4, 2.6); if (!e.cover && Math.random() < .7) { e.cover = coverFor(e); } e.restT = rnd(.5, 1.2); } } }
        else { e.cd -= dt; e.restT = (e.restT || 0) - dt; if (e.cover && !e.atCover) { mv = stepTo(e, e.cover.x, e.cover.z, e.speed * 1.5, dt); h.play('Jog_Fwd_Loop'); if (Math.hypot(e.cover.x - e.x, e.cover.z - e.z) < .3) { e.atCover = true; e.crouch = true; e.cd = rnd(1.2, 2.2); } }
          else if (dist > wantD + 3) { mv = stepTo(e, pl.x, pl.z, e.speed, dt); h.play('Walk_Loop'); } else if (dist < wantD - 3) { mv = stepTo(e, e.x - (pl.x - e.x), e.z - (pl.z - e.z), e.speed * .8, dt); h.play('Walk_Loop'); }
          else { if (e.stT <= 0) { e.stT = rnd(1, 2.2); e.strafe = -e.strafe; } const sx = Math.cos(e.yaw) * e.strafe, sz = -Math.sin(e.yaw) * e.strafe; mv = stepTo(e, e.x + sx, e.z + sz, e.speed * .6, dt); h.play(mv > .001 ? 'Walk_Loop' : 'Pistol_Aim_Neutral'); }
          if (e.cd <= 0 && e.restT <= 0) { e.burst = e.rifle ? 4 : 3; e.bcd = .1; } } } }
  }
  h.root.position.set(e.x, 0, e.z); h.root.rotation.y = e.yaw; h.update(dt); if (e.muz > 0) e.muz -= dt; }
function updDrone(e, dt, t) { e.t += dt; const pl = playerL(), vis = LV.hasLOS(level, V.set(e.x, e.y, e.z), V2.set(pl.x, pl.y - .3, pl.z)), dist = Math.hypot(pl.x - e.x, pl.z - e.z);
  if (e.state === 'idle') { e.y = (e.anchor.y || 1.9) + Math.sin(t * 1.5 + e.x) * .12; if (vis && dist < 14) { e.state = 'alert'; alertNear(e); } }
  else { face(e, pl.x, pl.z, dt, 5); const want = 6.5; if (!vis) { const nx = pathNext(e.x, e.z, pl.x, pl.z); if (nx) stepTo(e, nx[0], nx[1], e.speed, dt); } else { const a = Math.atan2(e.x - pl.x, e.z - pl.z) + e.strafe * .35 * dt * 3; if (Math.abs(dist - want) > 1) stepTo(e, e.x + Math.sin(a) * 0 + (pl.x - e.x) * Math.sign(dist - want), e.z + (pl.z - e.z) * Math.sign(dist - want), e.speed * .8, dt); stepTo(e, e.x + Math.cos(e.yaw) * e.strafe, e.z - Math.sin(e.yaw) * e.strafe, e.speed * .6, dt); if (Math.random() < dt * .35) e.strafe = -e.strafe; }
    e.y += ((1.6 + Math.sin(t * 1.3 + e.x) * .5) - e.y) * Math.min(1, dt * 1.5); e.cd -= dt; if (vis && e.cd <= 0 && dist < 22) { e.burst = 2; e.cd = rnd(1.6, 2.8); e.bcd = 0; } if (e.burst > 0) { e.bcd -= dt; if (e.bcd <= 0) { e.bcd = .22; e.burst--; enemyShot(e, V.set(e.x + Math.sin(e.yaw) * .5, e.y, e.z + Math.cos(e.yaw) * .5), 14, 4, .07); if (e.play) { e.cur = null; e.play('Attack', true); } } } }
  e.root.position.set(e.x, e.y, e.z); e.root.rotation.y = e.yaw + (e.fl > 0 ? Math.sin(t * 90) * .1 : 0); e.fl -= dt; e.mix.update(dt); if (e.hum) e.hum.move(toW(V.set(e.x, e.y, e.z), V3)); }
function updHound(e, dt) { const pl = playerL(), vis = sees(e, V.set(e.x, 1, e.z), V2.set(pl.x, pl.y - .5, pl.z), 26), dist = Math.hypot(pl.x - e.x, pl.z - e.z);
  if (e.state === 'idle') { if (vis && dist < 16) { e.state = 'alert'; alertNear(e); } }
  else { e.cd -= dt; if (dist > 1.9) { let tx = pl.x, tz = pl.z; if (!vis) { const nx = pathNext(e.x, e.z, pl.x, pl.z); if (nx) { tx = nx[0]; tz = nx[1]; } } face(e, tx, tz, dt, 10); stepTo(e, tx, tz, e.speed, dt); e.play('Run'); } else { face(e, pl.x, pl.z, dt, 14); if (e.cd <= 0) { e.cd = 1.1; e.cur = null; e.play('Attack', true); setTimeout(() => { if (!e.dead && Math.hypot(playerL().x - e.x, playerL().z - e.z) < 2.4) hurtPlayer(10); }, 280); } } }
  e.root.position.set(e.x, 0, e.z); e.root.rotation.y = e.yaw; e.mix.update(dt); }
function updWalker(e, dt) { const pl = playerL(), vis = sees(e, V.set(e.x, 2.6, e.z), V2.set(pl.x, pl.y - .3, pl.z), 30), dist = Math.hypot(pl.x - e.x, pl.z - e.z);
  if (e.state === 'idle') { if (vis && dist < 22) { e.state = 'alert'; say('han', 'Oh, that is a BIG one. Aim for the barrels!', 3500); } }
  else { face(e, pl.x, pl.z, dt, 2); e.cd -= dt; if (dist > 9) { stepTo(e, pl.x, pl.z, e.speed, dt); e.play('Walk'); } else e.play('Idle');
    if (vis && e.cd <= 0) { e.burst = 8; e.cd = rnd(3.2, 4.6); e.bcd = 0; e.play('Attack', true); } if (e.burst > 0) { e.bcd -= dt; if (e.bcd <= 0) { e.bcd = .14; e.burst--; const fo = V.set(e.x + Math.sin(e.yaw) * 1.6, 2.1, e.z + Math.cos(e.yaw) * 1.6); enemyShot(e, fo, 18, 6, .11); } } }
  e.root.position.set(e.x, 0, e.z); e.root.rotation.y = e.yaw; e.mix.update(dt); }

// ---------------- Han Solo (AI partner) ----------------
const QUIPS = { kill: ['That\'s one!', 'Got him!', 'Nice shooting, kid!', 'Stay down, buddy.', 'Next!'], hurt: ['Ow! That one stung!', 'Hey! I just washed this vest!', 'Okay, now I\'m annoyed.'], idle: ['This place gives me the creeps.', 'Keep moving, we are on the clock.', 'Remind me why I agreed to this?', 'Stay close, kid.'], reload: ['Covering you, reload!'], clear: ['All clear. I think.', 'That\'s the last of them. For now.'], low: ['You look terrible. Grab a medpack.', 'Watch your health, kid!'] };
let quipT = 8; const quip = (k) => { if (quipT > 0 || GS.subT > 0) return; quipT = rnd(7, 12); say('han', pick(QUIPS[k])); };
function spawnHan(x, z) { if (HAN) { level.root.remove(HAN.root); } const h = HU.makeHuman('han', { gun: 'pistol' }); h.play('Pistol_Idle_Loop'); HAN = { h, root: h.root, x, z, yaw: -Math.PI / 2, hp: 100, down: 0, cd: 1, burst: 0, bcd: 0, tgt: null, strafe: 1, stT: 0, idleT: rnd(10, 18), r: .4, y: 0, free: true }; level.root.add(h.root); h.root.position.set(x, 0, z); return HAN; }
function hurtHan(n) { if (!HAN || HAN.down > 0) return; HAN.hp -= n; HAN.h.shoot('Hit_Chest'); quip('hurt'); if (HAN.hp <= 0) { HAN.down = 5; HAN.h.play('Death01', { once: true, fade: .1 }); say('han', 'Argh... give me a second, I\'m fine!'); } }
function updHan(dt) { const H = HAN; if (!H) return; if (!H.free) { H.h.update(dt); return; } const h = H.h, pl = playerL(); quipT -= dt; if (H.down > 0) { H.down -= dt; if (H.down <= 0) { H.hp = 100; h.play('Pistol_Idle_Loop', { fade: .3 }); say('han', 'Okay, okay. Back in the game.'); } h.update(dt); return; }
  // pick the closest visible enemy
  let tg = null, td = 1e9; const eye = V.set(H.x, 1.4, H.z); for (const e of ENEMIES) { if (e.dead) continue; const d = Math.hypot(e.x - H.x, e.z - H.z); if (d < 22 && d < td && LV.hasLOS(level, eye, V2.set(e.x, headY(e) * .7 + (e.type === 'drone' ? 0 : .3), e.z))) { td = d; tg = e; } } H.tgt = tg;
  const dp = Math.hypot(pl.x - H.x, pl.z - H.z); let mv = 0;
  if (tg) { face(H, tg.x, tg.z, dt, 12); H.cd -= dt; if (H.cd <= 0) { H.cd = rnd(.45, .8); const m = V.set(H.x + Math.sin(H.yaw) * .55, 1.35, H.z + Math.cos(H.yaw) * .55), tp = V2.set(tg.x + rnd(-.25, .25), (tg.type === 'drone' ? tg.y : headY(tg) * .65) + rnd(-.2, .2), tg.z + rnd(-.25, .25)), dir = V3.copy(tp).sub(m).normalize(); bolts.fire('han', m, dir, 52, 14, { owner: 'han', len: 1 }); sfxAt(SFX.shot, m, 'han'); h.shoot('Pistol_Shoot'); H.muz = .06; }
    if (dp > 7) { const nx = pathNext(H.x, H.z, pl.x, pl.z); if (nx) mv = stepTo(H, nx[0], nx[1], 3.0, dt); } else if (dp < 1.8) mv = stepTo(H, H.x + (H.x - pl.x), H.z + (H.z - pl.z), 1.6, dt); else { H.stT -= dt; if (H.stT <= 0) { H.stT = rnd(1.2, 2.5); H.strafe = -H.strafe; } mv = stepTo(H, H.x + Math.cos(H.yaw) * H.strafe, H.z - Math.sin(H.yaw) * H.strafe, 1.1, dt); }
    h.play(mv > .001 ? 'Walk_Loop' : 'Pistol_Aim_Neutral'); }
  else { // follow, a couple of steps behind the player's shoulder
    if (dp > 3.4) { const nx = LV.hasLOS(level, V.set(H.x, 1, H.z), V2.set(pl.x, 1, pl.z)) ? [pl.x, pl.z] : pathNext(H.x, H.z, pl.x, pl.z); if (nx) { mv = stepTo(H, nx[0], nx[1], dp > 8 ? 5.2 : 3.2, dt); face(H, nx[0], nx[1], dt, 8); } h.play(dp > 8 ? 'Jog_Fwd_Loop' : 'Walk_Loop'); }
    else { face(H, pl.x + (pl.x - H.x) * 3, pl.z + (pl.z - H.z) * 3, dt, 3); h.play('Pistol_Idle_Loop'); H.idleT -= dt; if (H.idleT <= 0) { H.idleT = rnd(14, 24); quip('idle'); } } }
  if (GS.hp < 30 && !H.warned) { H.warned = true; quip('low'); } if (GS.hp > 60) H.warned = false;
  h.root.position.set(H.x, 0, H.z); h.root.rotation.y = H.yaw; h.update(dt); }

// ---------------- pickups, targets (barrels, panels, crates), triggers ----------------
const PK = { saber: [null, 1, 1.0], health: ['e_Prop_HealthPack', .9, 1.0], ammo: ['e_Prop_Ammo', .9, .5], rifle: ['e_Gun_Rifle', 1.1, 1.0], key: ['e_Prop_KeyCard', 1.6, 1.0] };
export function addPickup(kind, x, z, y = .65) { const d = PK[kind]; let m; if (kind === 'saber') { const ps = makeSaber({ light: false }); m = ps.root; m.rotation.x = Math.PI / 2; m.rotation.y = .5; m.scale.setScalar(2.2); } else { m = K.make(d[0]); m.scale.setScalar(d[1]); } const g = new THREE.Group(); g.add(m); if (kind === 'rifle') m.rotation.y = -Math.PI / 2; g.position.set(x, y, z); level.root.add(g); const glow = new THREE.Mesh(new THREE.CircleGeometry(.55, 20), new THREE.MeshBasicMaterial({ color: kind === 'health' ? '#3dff9a' : kind === 'key' ? '#ffb020' : kind === 'saber' ? '#7ac0ff' : '#4aa8ff', transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending })); glow.rotation.x = -Math.PI / 2; glow.position.set(x, .03, z); level.root.add(glow); const p = { kind, x, z, y, g, glow, t: rnd(6) }; PICKUPS.push(p); return p; }
function collect(p) { const k = p.kind; if (k === 'health') { if (GS.hp >= 100 && GS.shield >= 60) return false; GS.hp = Math.min(100, GS.hp + 45); GS.shield = 60; } else if (k === 'ammo') { GS.ammo.pistol.res += 24; if (GS.has.rifle) GS.ammo.rifle.res += 30; } else if (k === 'rifle') { GS.has.rifle = true; GS.ammo.rifle.res += 60; GS.ammo.rifle.mag = 30; GS.wep = 'rifle'; buildGuns(); say('han', 'Now THAT is a proper blaster. Tab or B swaps weapons.', 3800); } else if (k === 'saber') { GS.has.saber = true; GS.wep = 'saber'; buildGuns(); SAB.ignite(); say('han', 'A lightsaber! Swing it at the bolts, kid. Tab or B swaps weapons.', 5000); } else if (k === 'key') { GS.key = true; say('', 'Keycard found. Walk up to the locked door.', 4200); }
  p.g.parent.remove(p.g); p.glow.parent.remove(p.glow); sfxAt(SFX.pick, V.set(p.x, 1, p.z)); hudDirty = true; updateDisp(true); if (xr()) for (const H of HANDS) pulse(H, .4, 40); HOOKS.forEach(f => f('pickup', p)); return true; }
// target: shootable thing. o: {x,z,y,r,h, hp, cover, explodes, onHit(dmg), obj}
export function addTarget(name, x, z, ry, o = {}) { const rec = LV.addProp(level, name, x, o.py || 0, z, ry, Object.assign({ hx: o.hx || .5, hz: o.hz || .5, h: o.h || 1, solid: true }, o.scale ? { scale: o.scale } : {})); const t = Object.assign({ x, z, y: 0, r: .5, h: 1, hp: 0, cover: false, explodes: false, dead: false, rec, obj: rec.obj }, o); TARGETS.push(t); return t; }
export function addBarrel(x, z) { const t = addTarget('e_Prop_Barrel1', x, z, rnd(6), { hx: .38, hz: .38, h: 1.1, r: .42, hp: 40, explodes: true, scale: 1.0, onHit(n) { if (t.dead) return; t.hp -= n; if (t.hp <= 0) { t.dead = true; t.rec.on = false; t.obj.visible = false; setTimeout(() => explosion(V.set(t.x, .7, t.z).clone(), 4.8, 130, true), 60); } } }); return t; }
export function addCrate(x, z, ry = 0) { return addTarget('e_Prop_Crate', x, z, ry, { hx: .62, hz: .62, h: 1.05, r: .62, cover: true, scale: .7, hp: 0 }); }
export function addPanel(x, z, ry, fn, y = 1.2) { const m = K.make('Prop_AccessPoint'); m.position.set(x, 0, z); m.rotation.y = ry; level.root.add(m); const led = new THREE.Mesh(new THREE.PlaneGeometry(.5, .32), new THREE.MeshBasicMaterial({ color: '#ff2a2a' })); led.position.set(x + Math.sin(ry) * .22, y, z + Math.cos(ry) * .22); led.rotation.y = ry; level.root.add(led); const beam = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 3.2, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.set(x + Math.sin(ry) * .5, 1.6, z + Math.cos(ry) * .5); level.root.add(beam); const t = { beam,  x, z, y, r: .5, h: 2, panel: true, dead: false, led, hp: 0, onHit(n, b) { if (t.dead || !b || b.owner !== 'player') return; t.dead = true; beam.visible = false; led.material.color.set('#3dff7a'); sfxAt(SFX.chime, V.set(x, y, z), true); if (fn) fn(t); } }; TARGETS.push(t); return t; }
export function addTrigger(x, z, r, fn, once = true) { const t = { x, z, r, fn, once, done: false }; TRIGGERS.push(t); return t; }
export const E = { THREE, GS, spawn, alive, say, objective, addPickup, addTarget, addBarrel, addCrate, addPanel, addTrigger, unlock, spawnHan, hook: f => HOOKS.push(f), get L() { return level; }, get HAN() { return HAN; }, explosion, playerL, hint, door: id => level.doors[id], cell: (i, j, dx = 0, dz = 0) => ({ x: i * 4 + dx, z: j * 4 + dz }), lockDoor, checkpoint: (x, z) => { GS.cp = { x, z }; }, complete: () => complete(), sfxAt, SFX, FX: () => FX, decals: () => decals, bolts: () => bolts, ENEMIES, TARGETS, K, LV, HU, hurtPlayer, hurtHan, damage, setObjective: objective, now, boss: (o) => makeBoss(E, o), stepTo, face, sw2l, origin, impact, blood, toW, sab: () => SAB, pulseH: (a, ms) => { if (xr() && gunOwner) pulse(gunOwner, a, ms); }, xr, HQ, hookFire: (ev, e) => HOOKS.forEach(f => f(ev, e)) };
function lockDoor(id, needsKey = false) { const d = level.doors[id]; d.locked = true; d.needsKey = needsKey; d.target = 0; setDoorLight(d); }

// ---------------- bolts ----------------
function hitCyl(p, c) { const dy = p.y - (c.y || 0); return dy > -.1 && dy < (c.h || 1.8) && Math.hypot(p.x - c.x, p.z - c.z) < (c.r || .4); }
function stepBolt(b, dt) { const dist = b.v * dt, n = Math.max(1, Math.ceil(dist / .32)), step = dist / n; for (let k = 0; k < n; k++) { const prev = V.copy(b.p); b.p.addScaledVector(b.d, step); const p = b.p;
    if (LV.solidAt(level, p.x, p.y, p.z)) { // wall: pick the surface normal by testing which axis crossed into solid
      const nrm = V2.set(0, 0, 0); for (const ax of ['x', 'y', 'z']) { const q = V3.copy(prev); q[ax] = p[ax]; if (LV.solidAt(level, q.x, q.y, q.z)) { nrm[ax] = -Math.sign(b.d[ax]); break; } } if (nrm.lengthSq() < .1) nrm.copy(b.d).negate(); impact(prev, nrm.clone(), 'wall', b.kind === 'enemy' ? .22 : .3); sfxAt(SFX.ricochet, prev); b.dead = true; return; }
    if (b.kind === 'player' || b.kind === 'han') { for (const e of ENEMIES) { const z = hitTest(e, p); if (z) { if (e.boss && e.deflect && e.deflect(b)) { b.dead = true; return; } damage(e, b.dmg, z, b.kind === 'player', p.clone(), b.d.clone().negate()); b.dead = true; return; } }
      for (const t of TARGETS) { if (t.dead || !t.onHit && !t.cover) continue; if (hitCyl(p, { x: t.x, z: t.z, y: t.y > 1 ? t.y - t.r : 0, h: t.panel ? t.y + t.r : t.h, r: t.r })) { if (t.onHit) t.onHit(b.dmg, b); impact(p, b.d.clone().negate(), 'wall', .2); b.dead = true; return; } } }
    else { const pl = playerL(V3); if (hitCyl(p, { x: pl.x, z: pl.z, y: Math.max(0, pl.y - 1.4), h: 1.5, r: .3 }) || p.distanceTo(V3.set(pl.x, pl.y - .1, pl.z)) < .22) { hurtPlayer(b.dmg); b.dead = true; return; }
      if (HAN && HAN.down <= 0 && HAN.free && hitCyl(p, { x: HAN.x, z: HAN.z, y: 0, h: 1.8, r: .38 })) { hurtHan(b.dmg); impact(p, b.d.clone().negate(), 'blood'); b.dead = true; return; } } } }

// ---------------- level lifecycle ----------------
function clearLevel() { if (SAB) { SAB.dispose(); if (SAB.root.parent) SAB.root.parent.remove(SAB.root); SAB = null; } for (const e of ENEMIES) { if (e.hum) e.hum.stop(); } ENEMIES.length = 0; PEND.length = 0; TARGETS.length = 0; PICKUPS.length = 0; TRIGGERS.length = 0; HOOKS.length = 0; BODIES.length = 0; HAN = null; if (level) G.remove(level.root); level = null; }
async function loadLevel(idx) { GS.loading = true; clearLevel(); const def = LEVELS[idx]; await K.loadAll([...LV.PIECES, 'e_Enemy_EyeDrone', 'e_Enemy_QuadShell', 'e_Enemy_Trilobite', 'e_Gun_Pistol', 'e_Gun_Rifle', 'e_Prop_Barrel1', 'e_Prop_Crate', 'e_Prop_HealthPack', 'e_Prop_Ammo', 'e_Prop_KeyCard', ...(def.models || [])]); await HU.loadHumans();
  level = LV.build(def.rows(), {}); const S = level.marks.S[0]; level.root.position.set(-S.x, 0, -S.z); G.add(level.root); origin.set(AX - S.x, 0, AZ - S.z); level.origin = origin; level.start = { x: S.x, z: S.z };
  for (const id in level.doors) { const d = level.doors[id]; d.locked = false; const lamp = new THREE.Mesh(new THREE.PlaneGeometry(.34, .1), new THREE.MeshBasicMaterial({ color: '#3dff7a' })); lamp.position.set(0, 3.15, .12); d.group.add(lamp); const l2 = lamp.clone(); l2.rotation.y = Math.PI; l2.position.z = -.12; d.group.add(l2); d.lamp = lamp; d.lamp2 = l2; }
  bolts = makeBolts(level.root); FX = makeParticles(level.root); decals = makeDecals(level.root, HQ ? 60 : 36);
  if (!flashLight) { flashLight = new THREE.PointLight('#ffb36a', 0, 12, 1.6); flashLight.visible = true; } level.root.add(flashLight); flashLight.intensity = 0;
  GS.cp = null; GS.key = false; GS.time = 0; GS.dmgTaken = 0; GS.kills = 0; GS.hp = 100; GS.shield = 60; GS.over = false; GS.deadT = 0; GS.obj = ''; GS.idx = idx;
  def.setup(E); updateDisp(true); GS.loading = false; hudDirty = true; return level; }
function complete() { if (GS.over) return; GS.over = true; const last = GS.idx + 1 >= LEVELS.length; const bonus = Math.max(0, 500 - Math.round(GS.dmgTaken)) + GS.kills * 10 + (last ? 2500 : 0); GS.score += bonus; const chips = Math.round(GS.score / 8); addChips(chips); VRS.shootBest = Math.max(VRS.shootBest || 0, GS.score); try { saveVR(); } catch (e) {} SFX.chime(true); say('', 'MISSION COMPLETE. Score ' + GS.score + '  +' + chips + ' chips', 7000); objective(''); setTimeout(() => { if (!GS.active) return; if (GS.idx + 1 < LEVELS.length) startMission(GS.idx + 1, true); else { say('han', 'That is the lot, kid. Drinks are on me. Press the Arcade button to head back to the casino.', 9000); VRS.shootWins = (VRS.shootWins || 0) + 1; try { saveVR(); } catch (e) {} } }, 7500); }
export async function startMission(idx = 0, keep = false) { if (GS.loading) return; hint('Loading mission...', 8); await loadLevel(idx); const def = LEVELS[idx]; if (!keep) { GS.score = 0; GS.has = { pistol: true, rifle: false, saber: false }; GS.wep = 'pistol'; GS.ammo = { pistol: { mag: 12, res: 48 }, rifle: { mag: 30, res: 0 }, saber: { mag: 0, res: 0 } }; GS.has.saber = false; } buildGuns(); teleportTo(toW(new THREE.Vector3(level.start.x, 1.7, level.start.z))); RIG.yaw = -Math.PI / 2; applyRig(); GS.active = true; hud(true); if (!xr()) hint('WASD move · Shift sprint · C dodge-roll · right-click or V guard · P = menu / leave to casino', 8); say('', def.name.toUpperCase(), 3000); objective(def.objective || ''); hudDirty = true; }
function hud(on) { if (on) { camera.add(hudM, subM, hurtM, xhairM, barM); hudM.position.set(-.3, -.255, -.8); hudM.scale.setScalar(.8); } else { camera.remove(hudM, subM, hurtM, xhairM, barM); } }

const exitBtn = document.createElement('button'); exitBtn.textContent = '⟵ Leave to casino'; Object.assign(exitBtn.style, { position: 'fixed', right: '12px', bottom: '44px', zIndex: 6, display: 'none', padding: '8px 14px', borderRadius: '10px', border: '2px solid #ffd54a', background: 'rgba(20,10,10,.85)', color: '#ffe9a8', font: '700 14px system-ui,sans-serif', cursor: 'pointer' }); exitBtn.onclick = () => { exitBtn.style.display = 'none'; goStation('back_blaster'); }; document.body.appendChild(exitBtn);
st.onEnter = () => { if (!ready) { ready = true; } startMission(0); exitBtn.style.display = xr() ? 'none' : 'block'; };
st.onLeave = () => { exitBtn.style.display = 'none'; GS.active = false; hud(false); for (const gn of [gunFlat, gunVR]) if (gn && gn.holder.parent) gn.holder.parent.remove(gn.holder); for (const e of ENEMIES) if (e.hum) e.hum.stop(); try { HV.stop(); } catch (e) {} clearLevel(); };
// wire the level's walls into the player's movement
A.speed = 3.1; // VR walking speed (core eases it in and sprints when the stick is pushed right out)
A.walk = (dx, dz) => { if (!level || GS.deadT > 0) return [0, 0]; const p = playerW(), lx = p.x - origin.x, lz = p.z - origin.z; const [nx, nz] = LV.slide(level, lx, lz, dx, dz, .3); return [nx - lx, nz - lz]; };

// ---------------- frame ----------------
onFrame((dt, t) => {
  if (!GS.active || !level || RIG.area !== 'blaster') return; GS.time += dt; listenerUpdate();
  // keyboard movement (flat screen)
  if (!xr() && GS.deadT <= 0) { const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), sd = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), sprint = keys.ShiftLeft || keys.ShiftRight, spd = sprint && f > 0 ? 6.0 : 3.9;
    // turning: Q/E, plus the screen edges (push the cursor to the side and you swing round, faster the further you go)
    const edge = Math.max(0, Math.abs(mouseN.x) - .74) / .26; const tr = (keys.KeyQ || keys.ArrowLeft ? 1 : 0) - (keys.KeyE || keys.ArrowRight ? 1 : 0) - Math.sign(mouseN.x) * edge * edge * 1.15;
    yawV += (tr * 2.1 - yawV) * Math.min(1, dt * 10); if (Math.abs(yawV) > .005) { RIG.yaw += yawV * dt; applyRig(); }
    const y = RIG.yaw; let ix = -Math.sin(y) * f + Math.cos(y) * sd, iz = -Math.cos(y) * f - Math.sin(y) * sd; const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; } if (sd) strafeLast = sd;
    const k = 1 - Math.exp(-dt * (il > 0 ? 12 : 18)); vel.x += (ix * spd - vel.x) * k; vel.z += (iz * spd - vel.z) * k;
    dashCd = Math.max(0, dashCd - dt); if (keys.KeyC && dashCd <= 0 && dashT <= 0) { const m = il || 1, dx = il ? ix / m : Math.cos(y) * strafeLast, dz = il ? iz / m : -Math.sin(y) * strafeLast; dashV.x = dx * 11; dashV.z = dz * 11; dashT = .24; dashCd = 1; sfxAt(SFX.servo, playerL()); }
    let mx = vel.x, mz = vel.z; if (dashT > 0) { dashT -= dt; const e = Math.max(0, dashT / .24); mx += dashV.x * e; mz += dashV.z * e; }
    if (Math.abs(mx) + Math.abs(mz) > .002) { const r = A.walk(mx * dt, mz * dt); RIG.x += r[0]; RIG.z += r[1]; applyRig(); } }
  // shield recharge
  GS.shT -= dt; if (GS.shT <= 0 && GS.shield < 60 && GS.hp > 0) { GS.shield = Math.min(60, GS.shield + 18 * dt); hudDirty = true; if (GS.shield >= 60) SFX.shieldUp(); }
  if (GS.deadT > 0) { GS.deadT -= dt; if (GS.deadT <= 0) respawn(); }
  LV.updateDoors(level, dt); doors(dt);
  if (trig && WEP[GS.wep].auto) fire(); if (reloadT > 0) { reloadT -= dt; if (reloadT <= 0) finishReload(); }
  // gun feel: recoil spring, muzzle flash, reload dip
  if (gunFlat) gunFlat.holder.visible = !xr(); if (gunVR) gunVR.holder.visible = xr();
  const gn = curGun(); if (gn) { recoil = Math.max(0, recoil - dt * 9); const k = recoil * WEP[GS.wep].kick; gn.holder.position.copy(gn.base).add(V.set(0, recoil * .01 + (reloadT > 0 ? -.07 * Math.sin(Math.min(1, (WEP[GS.wep].reload - reloadT) / WEP[GS.wep].reload) * Math.PI) : 0), k)); gn.holder.rotation.x = (xr() ? 0 : .04) + recoil * .08 + (reloadT > 0 ? .5 * Math.sin(Math.min(1, (WEP[GS.wep].reload - reloadT) / WEP[GS.wep].reload) * Math.PI) : 0);
    if (flashT > 0) { flashT -= dt; if (flashT <= 0) { gn.flash.forEach(f => f.visible = false); } } if (flashLight.intensity > 0) { flashLight.intensity = Math.max(0, flashLight.intensity - dt * 60); } if (!xr()) { /* flat: gun swings toward the cursor */ gn.holder.rotation.y = -.06 - mouseN.x * .12; gn.holder.rotation.z = -mouseN.y * .05; } }
  // crosshair follows the cursor (flat view)
  xhairM.visible = !xr(); if (!xr()) { const fov = camera.fov * Math.PI / 180, hh = Math.tan(fov / 2) * .8, hw = hh * camera.aspect; xhairM.position.set(mouseN.x * hw, mouseN.y * hh, -.8); }
  hudM.visible = !xr(); const left = HANDS.find(h => h.src && !h.isHand && h.src.handedness === 'left'); if (left && wristM.parent !== left.grip) left.grip.add(wristM); wristM.visible = xr() && !!left;
  // enemies
  for (let i = ENEMIES.length - 1; i >= 0; i--) { const e = ENEMIES[i]; if (e.dead) { e.deadT += dt; if (e.type === 'boss') e.update(dt, t); else if (e.h) { if (e.deadT < 3.5) e.h.update(dt); } else if (e.mix) { if (e.deadT < 3) e.mix.update(dt); } if (e.remove || e.deadT > 40) { level.root.remove(e.root); ENEMIES.splice(i, 1); } continue; } e.hurt -= dt;
    if (e.type === 'boss') e.update(dt, t); else if (e.type === 'trooper') updTrooper(e, dt); else if (e.type === 'drone') updDrone(e, dt, t); else if (e.type === 'hound') updHound(e, dt); else updWalker(e, dt); }
  pendTick(dt); updHan(dt); saberTick(dt, t); guideTick(dt, t);
  if (xr() && GS.wep !== 'saber' && gunVR && !gunVR.holder.parent) { const H = rightHand(); if (H) { H.ctl.add(gunVR.holder); gunOwner = H; } }
  // bolts
  bolts.update(0); for (const b of bolts.list.slice()) { if (!b.dead) stepBolt(b, dt); } bolts.update(dt); FX.sparks.update(dt); FX.smoke.update(dt);
  // pickups
  const pl = playerL(V); for (let i = PICKUPS.length - 1; i >= 0; i--) { const p = PICKUPS[i]; p.t += dt; p.g.rotation.y = p.t * 1.6; p.g.position.y = p.y + Math.sin(p.t * 2.4) * .06; if (Math.hypot(p.x - pl.x, p.z - pl.z) < 1.05) { if (collect(p)) PICKUPS.splice(i, 1); } }
  for (const tr of TRIGGERS) { if (tr.done) continue; if (Math.hypot(tr.x - pl.x, tr.z - pl.z) < tr.r) { if (tr.once) tr.done = true; tr.fn(E); } }
  { const bb = ENEMIES.find(e => e.boss && !e.dead && e.state !== 'intro'); barM.visible = !!bb; if (bb) { const k = Math.round(bb.hp) + bb.phase * 10000; if (k !== barLast) { barLast = k; drawBar(bb); } } }
  // subtitles, hints, damage flash
  if (GS.subT > 0) { GS.subT -= dt; if (GS.subT <= 0) { GS.sub = ''; drawSub(); } } GS.hurtT = Math.max(0, GS.hurtT - dt); hurtM.material.opacity = GS.deadT > 0 ? .95 : Math.min(.9, GS.hurtT * 1.4 + (GS.hp < 30 ? .12 + Math.sin(t * 5) * .05 : 0));
  if (GS.hintT > 0) { GS.hintT -= dt; } if (hudDirty) drawHud(); updateDisp();
});
function doors(dt) { const pl = playerL(V), han = HAN; if (GS.key) for (const id in level.doors) { const d = level.doors[id]; if (d.locked && d.needsKey && Math.hypot(pl.x - d.i * 4, pl.z - d.j * 4) < 3.6) { unlock(id); GS.key = false; hudDirty = true; sfxAt(SFX.chime, V3.set(d.i * 4, 1.5, d.j * 4), true); say('', 'Keycard accepted.', 2500); } } for (const id in level.doors) { const d = level.doors[id]; if (d.locked) { d.target = 0; continue; } const dx = d.i * 4, dz = d.j * 4; let near = Math.hypot(pl.x - dx, pl.z - dz) < 3.2 || (han && han.free && Math.hypot(han.x - dx, han.z - dz) < 3.7); if (!near) for (const e of ENEMIES) { if (!e.dead && Math.hypot(e.x - dx, e.z - dz) < 3.2 && e.state !== 'idle') { near = true; break; } } const was = d.target; d.target = near ? 1 : 0; if (was !== d.target) sfxAt(SFX.door, V3.set(dx, 1.5, dz), !!d.target); } }
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { SHOOT: { get SAB() { return SAB; }, get level() { return level; }, A, GS, E, startMission, HU, K, LV, get HAN() { return HAN; }, ENEMIES, TARGETS, get bolts() { return bolts; } } });
export const shootSettings = { get gore() { return GS.gore; }, setGore, get active() { return GS.active; }, restart: () => { if (GS.active) startMission(0); } };
