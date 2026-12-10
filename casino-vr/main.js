// Boot: start screen (who are you, play together), Enter VR, table jumps.
import { THREE, renderer, camera, audio, startMusic, getBuf, SAVE, save, CAST, CNAME, goStation, RIG, NAV, setStarted, startLoop, fitDesk, STATIONS } from './core.js';
import { crapsGreet } from './craps.js';
import { NET, host, join } from './net.js';
import './roulette.js';
import './blackjack.js';
import './slots.js';
const $ = id => document.getElementById(id);
// who are you?
const sel = $('who'); CAST.forEach(c => { const o = document.createElement('option'); o.value = c; o.textContent = CNAME[c]; sel.appendChild(o); }); sel.value = CAST.includes(SAVE.char) ? SAVE.char : 'stef';
sel.onchange = () => { SAVE.char = sel.value; save(); location.reload(); };
// play together
NET.listeners.push(s => { $('netStatus').textContent = s; $('hudNet').textContent = NET.on ? s : ''; });
$('bHost').onclick = () => { host(); $('bHost').disabled = $('bJoin').disabled = true; };
$('bJoin').onclick = () => { const c = $('code').value.trim(); if (!/^\d{4}$/.test(c)) { $('netStatus').textContent = 'Type the 4-digit table code first'; return; } join(c); $('bHost').disabled = $('bJoin').disabled = true; };
// table jump buttons (flat screen)
const nav = $('nav'); for (const k in STATIONS) { const b = document.createElement('button'); b.textContent = STATIONS[k].label; b.dataset.st = k; b.onclick = () => goStation(k); nav.appendChild(b); }
NAV.push(n => { for (const b of nav.children) b.classList.toggle('on', b.dataset.st === n); }); NAV.forEach(f => f(RIG.at));
let begun = false;
function begin() { if (begun) return; begun = true; setStarted(); audio(); startMusic(); ['pit_subaru', 'joe_roll', 'num_7', 'craps_point', 'you_know', 'kane_dropped'].forEach(getBuf); crapsGreet(); }
$('bFlat').onclick = () => { $('start').style.display = 'none'; begin(); };
async function enterVR() { try { audio(); startMusic(); const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
  s.addEventListener('end', () => fitDesk()); await renderer.xr.setSession(s); $('start').style.display = 'none'; begin(); } catch (e) { $('vrnote').textContent = 'Could not start VR: ' + (e && e.message || e); } }
const bVR = $('bVR');
if (navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (ok) { bVR.disabled = false; bVR.textContent = 'Enter VR'; bVR.onclick = enterVR; bVR.focus(); } else { bVR.textContent = 'VR not available here'; $('vrnote').textContent = 'No VR headset found on this device. Play on this screen, or open this page in the Meta Quest browser.'; } }).catch(() => { bVR.textContent = 'VR not available here'; });
else { bVR.textContent = 'VR not available here'; $('vrnote').textContent = 'This browser has no WebXR. Play on this screen, or open this page in the Meta Quest browser.'; }
$('home').onclick = e => { e.preventDefault(); import('./craps.js').then(m => m.leaveAll()); };
goStation('craps', true); startLoop();
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { begin, goStation, RIG, NET, camera, THREE });
