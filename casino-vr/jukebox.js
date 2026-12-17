// The Wookiee & Whistle jukebox: pick the pub's music, or turn it off. It uses the site's own music tracks.
import { THREE, station, onFrame, PICK, RIG, SANS, mkCanvas, canvasTex, rr, box, toast, setMusic, toggleMusic, SAVE, VRS, saveVR } from './core.js';
import { M, cyl } from './cantina.js';
import { A } from './pub.js';

const AX = -300, AZ = 300; // the pub's origin (same as pub.js)
const st = station('jukebox', 'JUKEBOX (THE PUB)', AX + 2.2, AZ + 2.2, Math.PI, 'pub', { place: 'Rooms', noSign: true }); const T = st.grp;
st.desk = [new THREE.Vector3(0, 1.65, 0), new THREE.Vector3(0, 1.05, -2.25)]; // relative to the rig, 1.15 m behind the station

export const TUNES = [['SOCK HOP', 'vo/music_sockhop.mp3', '#ff4fa3'], ['HEP CATS', 'vo/music_hepcats.mp3', '#4fd8ff'], ["ROLLIN'", 'vo/music_rollin.mp3', '#ffd54a'], ['QUIET', '', '#9aa6a0']];
export const JB = { i: Math.max(0, Math.min(TUNES.length - 1, VRS.pubTune || 0)), t: 0 };
// the pub area plays whatever was chosen, also after you leave and come back
function apply() { const [, src] = TUNES[JB.i]; if (src) { A.music = src; A.musMul = .9; } else A.musMul = 0; if (RIG.area === 'pub') setMusic(A.music, A.musMul); }
apply();

// ---- the cabinet ----
const C = new THREE.Group(); C.position.set(0, 0, -1.1); T.add(C);
const wood = M('#5a2a16'), dark = M('#1c0d07'), chrome = new THREE.MeshPhongMaterial({ color: '#d8d8e0', shininess: 90 });
box(C, 1.0, 1.05, .46, wood, 0, .53, 0); box(C, 1.06, .08, .5, dark, 0, .04, 0); box(C, 1.04, .05, .5, chrome, 0, 1.07, 0);
{ const top = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .42, 32, 1, false, Math.PI / 2, Math.PI), wood); top.rotation.x = Math.PI / 2; top.position.set(0, 1.09, -.02); C.add(top); }
// neon arches
const neon = [0, 1].map(k => { const m = new THREE.Mesh(new THREE.TorusGeometry(.47 - k * .08, .022, 8, 48, Math.PI), new THREE.MeshBasicMaterial({ color: '#ff4fa3' })); m.position.set(0, 1.09, .2 + k * .012); C.add(m); return m; });
const pipes = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, .95, 10), new THREE.MeshBasicMaterial({ color: '#4fd8ff' })); m.position.set(s * .46, .58, .24); C.add(m); return m; });
// the record window
const [rc, rg] = mkCanvas(256, 256); rg.fillStyle = '#0b0b0b'; rg.beginPath(); rg.arc(128, 128, 126, 0, 7); rg.fill(); rg.strokeStyle = 'rgba(255,255,255,.12)'; for (let r = 60; r < 122; r += 7) { rg.beginPath(); rg.arc(128, 128, r, 0, 7); rg.stroke(); } rg.fillStyle = '#c4161c'; rg.beginPath(); rg.arc(128, 128, 46, 0, 7); rg.fill(); rg.fillStyle = '#ffe08a'; rg.font = `900 26px ${SANS}`; rg.textAlign = 'center'; rg.fillText('W & W', 128, 112); rg.fillRect(96, 140, 64, 6); rg.fillStyle = '#111'; rg.beginPath(); rg.arc(128, 128, 6, 0, 7); rg.fill();
const rec = new THREE.Mesh(new THREE.CircleGeometry(.24, 40), new THREE.MeshBasicMaterial({ map: canvasTex(rc) })); rec.position.set(0, 1.23, .2); C.add(rec);
// grille
for (let i = -4; i <= 4; i++) box(C, .035, .34, .02, chrome, i * .08, .28, .235);
// the song panel: one button per tune
const [pc, pg] = mkCanvas(768, 384); const pt = canvasTex(pc);
const panel = new THREE.Mesh(new THREE.PlaneGeometry(.82, .41), new THREE.MeshBasicMaterial({ map: pt })); panel.position.set(0, .73, .236); C.add(panel);
function draw() { const g = pg; g.fillStyle = '#20100a'; g.fillRect(0, 0, 768, 384); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe08a'; g.font = `900 46px ${SANS}`; g.fillText('WOOKIEE & WHISTLE HITS', 384, 36);
  TUNES.forEach(([name, , col], i) => { const x = 24 + (i % 2) * 372, y = 78 + Math.floor(i / 2) * 148, on = i === JB.i; g.fillStyle = on ? col : '#3a2014'; rr(g, x, y, 348, 128, 22); g.fill(); g.lineWidth = 6; g.strokeStyle = col; g.stroke(); g.fillStyle = on ? '#14080a' : '#fff'; g.font = `900 48px ${SANS}`; g.fillText(name, x + 174, y + 50); g.font = `700 28px ${SANS}`; g.fillText(on ? (i === 3 ? 'resting' : 'now playing') : 'touch to play', x + 174, y + 100); });
  pt.needsUpdate = true; }
export function choose(i) { JB.i = i; VRS.pubTune = i; saveVR(); if (TUNES[i][1] && !SAVE.music) toggleMusic(); apply(); draw(); toast(TUNES[i][1] ? 'Jukebox: ' + TUNES[i][0] : 'Jukebox off. Peace and quiet.', 3); }
for (let i = 0; i < TUNES.length; i++) { const x = (24 + (i % 2) * 372 + 174) / 768, y = (78 + Math.floor(i / 2) * 148 + 64) / 384; const h = new THREE.Mesh(new THREE.PlaneGeometry(348 / 768 * .82, 128 / 384 * .41), new THREE.MeshBasicMaterial({ visible: false })); h.position.set((x - .5) * .82, (.5 - y) * .41, .006); h.userData.invisiblePick = true; h.userData.click = () => choose(i); panel.add(h); PICK.push(h); }
draw();
// little notes that float up while a song plays
const [nc, ng] = mkCanvas(64, 64); ng.fillStyle = '#fff'; ng.font = `900 52px ${SANS}`; ng.textAlign = 'center'; ng.textBaseline = 'middle'; ng.fillText('♪', 32, 34); const noteTex = canvasTex(nc);
const NOTES = [0, 1, 2, 3].map(k => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteTex, transparent: true, depthWrite: false })); s.scale.setScalar(.11); C.add(s); return { s, ph: k / 4 }; });
const col = new THREE.Color();
onFrame((dt, t) => {
  if (RIG.area !== 'pub') return; const playing = !!TUNES[JB.i][1] && !!SAVE.music;
  if (playing) { rec.rotation.z -= dt * 3.5; JB.t += dt; }
  const beat = playing ? 1 + Math.abs(Math.sin(t * 5.6)) * .06 : 1; neon.forEach((m, i) => { m.material.color.copy(col.setHSL((t * (playing ? .12 : .02) + i * .5) % 1, .9, playing ? .6 : .3)); m.scale.setScalar(beat); }); pipes.forEach((m, i) => m.material.color.copy(col.setHSL((t * .09 + .3 + i * .2) % 1, .85, playing ? .55 : .25)));
  for (const n of NOTES) { const u = (JB.t * .35 + n.ph) % 1; n.s.visible = playing; n.s.position.set(Math.sin(u * 6 + n.ph * 9) * .28, 1.55 + u * .55, .22); n.s.material.opacity = Math.sin(u * Math.PI); n.s.material.color.copy(col.setHSL((n.ph + u * .2) % 1, .9, .7)); } });
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { JUKE: { JB, TUNES, choose, A } });
