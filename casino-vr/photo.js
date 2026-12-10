// Photo booth: the family squeezes in around you, 3-2-1, and a camera bot snaps a picture you can keep.
import { THREE, rnd, standee, hOf, me, say, sfx, PICK, station, onFrame, renderer, scene, pop, toast, UI, mkCanvas, canvasTex, rr, MAT, box, tex, VRS, saveVR, KEYS, BUTTONS, RIG, SANS, pulseAll, STANDEES } from './core.js';
import { railButton, btnText, BTNS, redraw } from './craps.js';
import { person, PEOPLE, FLAGS } from './life.js';

const st = station('photo', 'PHOTO BOOTH', 4.3, -4.7, Math.atan2(4.3, -4.7) + Math.PI); const T = st.grp;
// the camera on a tripod in front of you, a curtain backdrop behind you
const camGrp = new THREE.Group(); camGrp.position.set(0, 0, -.35); T.add(camGrp);
for (const a of [0, 2.1, 4.2]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1.45), MAT.dark); leg.position.set(Math.sin(a) * .15, .7, Math.cos(a) * .15); leg.rotation.set(Math.cos(a) * .12, 0, -Math.sin(a) * .12); camGrp.add(leg); }
box(camGrp, .3, .2, .16, new THREE.MeshPhongMaterial({ color: '#202020', shininess: 80 }), 0, 1.5, 0);
const lens = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, .12, 24), new THREE.MeshPhongMaterial({ color: '#111', shininess: 120 })); lens.rotation.x = Math.PI / 2; lens.position.set(0, 1.5, .12); camGrp.add(lens);
const flash = new THREE.Mesh(new THREE.PlaneGeometry(.12, .05), new THREE.MeshBasicMaterial({ color: '#fff8d0' })); flash.position.set(0, 1.64, .08); camGrp.add(flash);
const curtain = (() => { const [c, g] = mkCanvas(1024, 768); const gr = g.createLinearGradient(0, 0, 1024, 0); for (let i = 0; i <= 16; i++) gr.addColorStop(i / 16, i % 2 ? '#7a1020' : '#a3172c'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 768);
  g.fillStyle = '#ffd54a'; g.font = `900 92px ${SANS}`; g.textAlign = 'center'; g.shadowColor = '#000'; g.shadowBlur = 16; g.fillText('CASINO FREAKINATOR', 512, 120); g.font = `700 48px ${SANS}`; g.fillText('★ Phantom Disturbance ★', 512, 190);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.55), new THREE.MeshLambertMaterial({ map: canvasTex(c) })); m.position.set(0, 1.28, 2.35); m.rotation.y = Math.PI; T.add(m); return m; })();
// the family that jumps into the picture
const SQUAD = ['stef', 'leanne', 'joe', 'jamie', 'kaylee', 'kane', 'dylan', 'cayden'].filter(c => c !== me() && !((me() === 'ryan' || me() === 'nibs') && c === 'nibs')).slice(0, 6);
const SPOTS = [[-.55, 1.4], [.55, 1.4], [-1.05, 1.6], [1.05, 1.6], [-.35, .95], [.35, .95]];
const POSERS = SQUAD.map((c, i) => { const s = standee(T, c, hOf(c), SPOTS[i][0], SPOTS[i][1]); s.grp.visible = false; return s; });
const MEPOSE = standee(T, me() === 'mom' ? 'mom' : me(), hOf(me()), 0, 1.2); MEPOSE.grp.visible = false; // you, only in the picture
const DOGPOSE = [standee(T, 'garry', .55, -.2, .55), standee(T, 'mezzi', .6, .2, .55)]; DOGPOSE.forEach(s => s.grp.visible = false);
// gallery: the last photos on the side wall + the print that slides out
const PRINT = new THREE.Mesh(new THREE.PlaneGeometry(.52, .42), new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide })); PRINT.position.set(.55, 1.3, -.2); PRINT.rotation.y = -.35; PRINT.visible = false; T.add(PRINT);
const GAL = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, .4), new THREE.MeshBasicMaterial({ color: '#2a1015' })); const fr = new THREE.Mesh(new THREE.BoxGeometry(.54, .44, .02), MAT.gold); fr.position.z = -.012; m.add(fr); m.position.set(-1.45, 1.75 - (i % 2) * .5, -.1 + Math.floor(i / 2) * .6); m.rotation.y = Math.PI / 2 - .25; T.add(m); GAL.push(m); }
let photos = []; try { photos = JSON.parse(localStorage.getItem('pdVRPhotos') || '[]'); } catch (e) {}
function showGallery() { photos.slice(-4).reverse().forEach((u, i) => { const tx = new THREE.TextureLoader().load(u); tx.colorSpace = THREE.SRGBColorSpace; GAL[i].material = new THREE.MeshBasicMaterial({ map: tx }); }); }
showGallery();

const PH = { t: -1, lastURL: null };
const pcam = new THREE.PerspectiveCamera(52, 4 / 3, .05, 40); T.add(pcam); pcam.position.set(0, 1.5, -.2); pcam.lookAt(T.localToWorld(new THREE.Vector3(0, 1.3, 1.4)).sub(T.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3()));
const RT = new THREE.WebGLRenderTarget(1024, 768); RT.texture.colorSpace = THREE.SRGBColorSpace;
function snapNow() {
  POSERS.forEach(s => s.grp.visible = true); MEPOSE.grp.visible = true; DOGPOSE.forEach(s => s.grp.visible = true);
  pcam.position.set(0, 1.5, -.2); pcam.rotation.set(0, Math.PI, 0); pcam.rotateX(-.06); pcam.updateMatrixWorld(true);
  // everyone faces the camera for the photo
  const keep = STANDEES.map(s => s.grp.rotation.y); for (const s of [...POSERS, MEPOSE, ...DOGPOSE]) s.grp.rotation.y = Math.PI;
  const xr = renderer.xr.enabled; renderer.xr.enabled = false; const old = renderer.getRenderTarget(); renderer.setRenderTarget(RT); renderer.render(scene, pcam); renderer.setRenderTarget(old); renderer.xr.enabled = xr;
  STANDEES.forEach((s, i) => s.grp.rotation.y = keep[i]); MEPOSE.grp.visible = false;
  const px = new Uint8Array(1024 * 768 * 4); renderer.readRenderTargetPixels(RT, 0, 0, 1024, 768, px);
  const [c, g] = mkCanvas(1024, 768); const id = g.createImageData(1024, 768); for (let y = 0; y < 768; y++) id.data.set(px.subarray((767 - y) * 4096, (768 - y) * 4096), y * 4096); g.putImageData(id, 0, 0);
  // frame + caption
  g.strokeStyle = '#ffd54a'; g.lineWidth = 18; g.strokeRect(9, 9, 1006, 750); g.fillStyle = 'rgba(22,8,14,.8)'; g.fillRect(0, 690, 1024, 78); g.fillStyle = '#ffd54a'; g.font = `800 34px ${SANS}`; g.textAlign = 'center'; g.fillText('Casino Freakinator · ' + new Date().toLocaleDateString(), 512, 742);
  const url = c.toDataURL('image/jpeg', .82); PH.lastURL = url; const small = (() => { const [c2, g2] = mkCanvas(512, 384); g2.drawImage(c, 0, 0, 512, 384); return c2.toDataURL('image/jpeg', .7); })();
  photos.push(small); photos = photos.slice(-8); try { localStorage.setItem('pdVRPhotos', JSON.stringify(photos)); } catch (e) {} VRS.photos++; saveVR();
  const tx = canvasTex(c); PRINT.material = new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide }); PRINT.visible = true; PRINT.userData.t = 0; showGallery();
}
function snap() { if (PH.t >= 0) return; PH.t = 0; PH.shot = false; say('photo_say', 'Photo Bot', 'Everybody squeeze in! Say Freakinator!', { now: true }); POSERS.forEach(s => s.grp.visible = true); DOGPOSE.forEach(s => s.grp.visible = true); sfx('whoosh'); BTNS.forEach(redraw);
  // the people jumping into the picture walk over from where they were, so they aren't in two places at once
  PH.away = PEOPLE.filter(p => SQUAD.includes(p.c) && p.s.grp.visible).map(p => p.s.grp); PH.away.forEach(g => g.visible = false); FLAGS.dogsAway = true; }
function download() { if (!PH.lastURL) { toast('Take a photo first!'); return; } const a = document.createElement('a'); a.href = PH.lastURL; a.download = 'casino-freakinator-photo.jpg'; document.body.appendChild(a); a.click(); a.remove(); toast('Photo saved to your downloads'); }
railButton(T, .3, -.2, 1.0, .5, btnText(() => PH.t >= 0 ? Math.max(1, 3 - Math.floor(PH.t)) + '...' : 'SNAP!', 'take a photo'), () => snap(), .5);
railButton(T, .3, .2, 1.0, .5, btnText('SAVE', 'download it'), () => download(), .5);
box(T, .8, .95, .25, MAT.wood, 0, .47, .5);
onFrame((dt, t) => {
  if (PH.t >= 0) { const before = PH.t; PH.t += dt; if (Math.floor(before) !== Math.floor(PH.t) && PH.t < 3.2) { sfx('tick'); BTNS.forEach(redraw); pop(T, String(3 - Math.floor(PH.t)), 0, 2.1, 0, .6, .8); }
    if (PH.t > 3.2 && !PH.shot) { PH.shot = true; flash.material.color.set('#ffffff'); sfx('stop'); snapNow(); pulseAll(.4, 60); }
    if (PH.t > 4.2) { PH.t = -1; POSERS.forEach(s => s.grp.visible = false); DOGPOSE.forEach(s => s.grp.visible = false); (PH.away || []).forEach(g => g.visible = true); PH.away = null; FLAGS.dogsAway = false; say('photo_done', 'Photo Bot', "Gorgeous, darling! It's in your photo album."); BTNS.forEach(redraw); } }
  if (PRINT.visible) { const u = PRINT.userData.t += dt; PRINT.position.y = 1.0 + Math.min(1, u * 1.5) * .35; }
  flash.material.color.lerp(new THREE.Color('#665f40'), Math.min(1, dt * 3));
});
st.onEnter = () => { toast('Photo booth: press SNAP!, the family squeezes in. SAVE downloads the photo.'); UI.dirty = true; };
KEYS.push(e => { if (RIG.at !== 'photo') return; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); snap(); } else if (e.code === 'KeyS' && e.shiftKey) download(); });
BUTTONS.push(k => { if (RIG.at === 'photo' && k === 'a') snap(); });
st.desk = [new THREE.Vector3(0, 1.7, 1.3), new THREE.Vector3(0, 1.2, -.5)];
