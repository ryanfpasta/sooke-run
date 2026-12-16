// "Places" menu: a floating panel with every table and room. Open it with the left Y button, the ⌂ badge on your left wrist,
// or the "Go to" list on a flat screen.
import { THREE, STATIONS, goStation, RIG, mkCanvas, canvasTex, rr, SANS, PICK, onFrame, camW, renderer, camera, HANDS, handPos, joint, BUTTONS, KEYS, sfx, WORLD, scene, pulse, VRS, SAVE, AREA_LISTENERS } from './core.js';

export const PLACES = []; // { st, label, group }
export function place(st, group, label) { PLACES.push({ st, group, label: label || STATIONS[st].label }); }
const COLS = 3, BW = 330, BH = 92, PAD = 14, TOP = 120;
let panel = null, cv = null, g = null, tx = null, hovI = -1;
function layout() { const rows = []; let y = TOP; let lastG = null, col = 0;
  for (const p of PLACES) { if (p.group !== lastG) { if (col) { y += BH + PAD; col = 0; } rows.push({ head: p.group, y }); y += 56; lastG = p.group; }
    p.x = PAD + col * (BW + PAD); p.y = y; col++; if (col === COLS) { col = 0; y += BH + PAD; } }
  if (col) y += BH + PAD; return { rows, H: y + 110 }; }
function draw() { const L = layout(); if (!cv || cv.height !== L.H) { [cv, g] = mkCanvas(COLS * (BW + PAD) + PAD, L.H); if (tx) tx.dispose(); tx = canvasTex(cv); if (panel) { panel.material.map = tx; panel.scale.set(1, L.H / cv.width, 1); } }
  g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = 'rgba(20,6,12,.95)'; rr(g, 0, 0, cv.width, cv.height, 36); g.fill(); g.lineWidth = 8; g.strokeStyle = '#ffd54a'; rr(g, 5, 5, cv.width - 10, cv.height - 10, 32); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd54a'; g.font = `900 58px ${SANS}`; g.fillText('WHERE TO?', cv.width / 2, 62);
  for (const r of L.rows) { g.fillStyle = '#ff9fd6'; g.font = `800 34px ${SANS}`; g.textAlign = 'left'; g.fillText(r.head, PAD + 6, r.y + 26); }
  g.textAlign = 'center'; PLACES.forEach((p, i) => { const on = RIG.at === p.st, hv = i === hovI; g.fillStyle = on ? '#7a1020' : hv ? '#5a3410' : '#2a140c'; rr(g, p.x, p.y, BW, BH, 18); g.fill(); g.lineWidth = 4; g.strokeStyle = hv ? '#fff' : '#d9a93e'; rr(g, p.x, p.y, BW, BH, 18); g.stroke();
    g.fillStyle = '#fff'; g.font = `800 ${p.label.length > 16 ? 27 : 32}px ${SANS}`; g.fillText(p.label, p.x + BW / 2, p.y + BH / 2 + 2); });
  g.fillStyle = '#f3d9b0'; g.font = `700 28px ${SANS}`; g.fillText(`Freak Chips ${SAVE.chips.toLocaleString()} · Holocrons ${VRS.holo.length}/8 · Photos ${VRS.photos} · Duel wins ${VRS.duelWins}`, cv.width / 2, L.H - 64);
  g.font = `600 24px ${SANS}`; g.fillText('Your progress is saved on this headset', cv.width / 2, L.H - 28); tx.needsUpdate = true; }
function hitIndex(hit) { if (!hit || !hit.uv) return -1; const x = hit.uv.x * cv.width, y = (1 - hit.uv.y) * cv.height; return PLACES.findIndex(p => x >= p.x && x <= p.x + BW && y >= p.y && y <= p.y + BH); }
export function openMenu(show = !(panel && panel.visible)) {
  if (!panel) { draw(); panel = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthTest: false })); panel.renderOrder = 20; panel.scale.set(1, cv.height / cv.width, 1); scene.add(panel);
    panel.userData.click = (hit) => { const i = hitIndex(hit); if (i >= 0) { panel.visible = false; if (PLACES[i].act) PLACES[i].act(); else goStation(PLACES[i].st); } };
    panel.userData.hover = (hit) => { const i = hitIndex(hit); if (i !== hovI) { hovI = i; draw(); } }; PICK.push(panel); }
  panel.visible = show; if (!show) return; draw(); sfx('click');
  const cam = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera; const f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; f.normalize();
  const vr = renderer.xr.isPresenting; if (vr) { panel.position.copy(camW).addScaledVector(f, .9); panel.position.y = camW.y - .12; } else { const f3 = new THREE.Vector3(); cam.getWorldDirection(f3); panel.position.copy(camW).addScaledVector(f3, 1.25); } panel.lookAt(camW.x, panel.position.y, camW.z);
}
BUTTONS.push((k, H) => { if (k === 'menu') openMenu(); });
KEYS.push(e => { if (e.code === 'Tab' || e.code === 'KeyP') { e.preventDefault(); openMenu(); } else if (e.code === 'Escape' && panel) panel.visible = false; });
AREA_LISTENERS.push(() => { if (panel) panel.visible = false; });
// wrist badge on the left hand / controller
const badge = (() => { const [c, gg] = mkCanvas(256, 256); gg.fillStyle = '#7a1020'; gg.beginPath(); gg.arc(128, 128, 120, 0, 7); gg.fill(); gg.lineWidth = 14; gg.strokeStyle = '#ffd54a'; gg.stroke(); gg.fillStyle = '#fff'; gg.font = `900 70px ${SANS}`; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('GO', 128, 134);
  const m = new THREE.Mesh(new THREE.CircleGeometry(.035, 24), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true })); m.visible = false; scene.add(m); m.userData.click = () => openMenu(); PICK.push(m); return m; })();
onFrame(() => {
  const L = HANDS.find(H => H.src && H.src.handedness === 'left'); badge.visible = !!(L && renderer.xr.isPresenting);
  if (badge.visible) { const w = L.isHand ? joint(L, 'wrist') : null; const p = w || handPos(L); badge.position.copy(p).add(new THREE.Vector3(0, L.isHand ? .07 : .09, 0)); badge.lookAt(camW); }
  if (panel && panel.visible && camW.distanceTo(panel.position) > 3) panel.visible = false;
});
export function refreshMenu() { if (panel && panel.visible) draw(); }

import { toggleSeated, recenter, COMFORT, adjustHeight, resetHeight } from './core.js';
import { shootSettings } from './shoot.js';
setTimeout(() => PLACES.push({ group: 'Comfort', get label() { return COMFORT.seated ? 'Seated mode: ON' : 'Seated mode: OFF'; }, act: toggleSeated }, { group: 'Comfort', label: 'Recenter to table', act: recenter }, { group: 'Comfort', label: 'Lower the room 5 cm', act: () => adjustHeight(.05) }, { group: 'Comfort', label: 'Raise the room 5 cm', act: () => adjustHeight(-.05) }, { group: 'Comfort', label: 'Reset height', act: resetHeight }), 0);
setTimeout(() => PLACES.push({ group: 'Blaster Run', get label() { return 'Gore: ' + (shootSettings.gore ? 'ON' : 'OFF'); }, act: () => shootSettings.setGore(!shootSettings.gore) }, { group: 'Blaster Run', label: 'Restart mission 1', act: () => shootSettings.restart() }), 0);
