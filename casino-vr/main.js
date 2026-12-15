// Boot: start screen (who are you, play together), Enter VR, table jumps.
import { THREE, renderer, camera, audio, startMusic, getBuf, SAVE, save, CAST, CNAME, goStation, RIG, NAV, setStarted, startLoop, fitDesk, STATIONS } from './core.js';
import { crapsGreet } from './craps.js';
import { NET, host, join } from './net.js';
import './roulette.js';
import './blackjack.js';
import './slots.js';
import { PEOPLE } from './life.js';
import './buffet.js';
import './photo.js';
import { place, openMenu, PLACES } from './menu.js';
import './rooms.js';
import './bar.js';
import './han.js';
import * as VOICE from './voice.js';
import * as TALK from './talk.js';
const $ = id => document.getElementById(id);
// who are you?
const sel = $('who'); CAST.forEach(c => { const o = document.createElement('option'); o.value = c; o.textContent = CNAME[c]; sel.appendChild(o); }); sel.value = CAST.includes(SAVE.char) ? SAVE.char : 'stef';
sel.onchange = () => { SAVE.char = sel.value; save(); location.reload(); };
// play together
NET.listeners.push(s => { $('netStatus').textContent = s; $('hudNet').textContent = NET.on ? s : ''; });
$('bHost').onclick = () => { host(); $('bHost').disabled = $('bJoin').disabled = true; };
$('bJoin').onclick = () => { const c = $('code').value.trim(); if (!/^\d{4}$/.test(c)) { $('netStatus').textContent = 'Type the 4-digit table code first'; return; } join(c); $('bHost').disabled = $('bJoin').disabled = true; };
// places: the casino tables and the rooms
for (const [k, grp] of [['craps', 'Casino'], ['roulette', 'Casino'], ['blackjack', 'Casino'], ['slots', 'Casino'], ['buffet', 'Casino'], ['photo', 'Casino'], ['hover', 'Casino']]) place(k, grp);
for (const k in STATIONS) if (STATIONS[k].place) place(k, STATIONS[k].place);
const nav = $('nav'); const navSel = document.createElement('select'); navSel.id = 'navSel'; nav.appendChild(navSel);
{ let lastG = null, og = null; for (const p of PLACES) { if (p.group !== lastG) { og = document.createElement('optgroup'); og.label = p.group; navSel.appendChild(og); lastG = p.group; } const o = document.createElement('option'); o.value = p.st; o.textContent = p.label; og.appendChild(o); } navSel.value = RIG.at; }
navSel.onchange = () => { goStation(navSel.value); navSel.blur(); };
NAV.push(n => { navSel.value = n; });
let begun = false;
function begin() { if (begun) return; begun = true; setStarted(); audio(); startMusic(); ['pit_subaru', 'joe_roll', 'num_7', 'craps_point', 'you_know', 'kane_dropped'].forEach(getBuf); crapsGreet(); }
$('bFlat').onclick = () => { $('start').style.display = 'none'; begin(); };
async function enterVR() { try { audio(); startMusic(); const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
  s.addEventListener('end', () => fitDesk()); await renderer.xr.setSession(s); $('start').style.display = 'none'; begin(); } catch (e) { $('vrnote').textContent = 'Could not start VR: ' + (e && e.message || e); } }
const bVR = $('bVR');
if (navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (ok) { bVR.disabled = false; bVR.textContent = 'Enter VR'; bVR.onclick = enterVR; bVR.focus(); } else { bVR.textContent = 'VR not available here'; $('vrnote').textContent = 'No VR headset found on this device. Play on this screen, or open this page in the Meta Quest browser.'; } }).catch(() => { bVR.textContent = 'VR not available here'; });
else { bVR.textContent = 'VR not available here'; $('vrnote').textContent = 'This browser has no WebXR. Play on this screen, or open this page in the Meta Quest browser.'; }
// voice ordering: ask for the mic on this flat page, before going into VR
if (!VOICE.supported) $('micRow').style.display = 'none';
$('bMic').onclick = async () => { const b = $('bMic'); b.disabled = true; b.textContent = '🎤 Getting ready (one-time download, about 40 MB)...';
  try { await VOICE.enable(); b.textContent = '🎤 Voice ordering is ready'; }
  catch (e) { b.disabled = false; b.textContent = e && e.name === 'NotAllowedError' ? '🎤 Mic blocked: allow it for this site, then press again' : '🎤 That did not work. Press to try again'; } };
if (!TALK.ready || !VOICE.supported) $('codeRow').style.display = 'none';
// microphone self-test: shows each thing voice chat needs, then what the recognizer heard
const note = s => { $('testOut').textContent = s; };
$('bTest').onclick = async () => {
  const have = [`Voice support: ${VOICE.supported ? 'yes' : 'NO (this browser cannot do it)'}`, `Chat relay: ${TALK.ready ? 'set' : 'NOT set'}`, `Family code: ${TALK.hasCode() ? 'typed' : 'NOT typed yet'}`];
  note(have.join(' · ') + ' — getting the microphone ready...');
  if (!VOICE.supported) return;
  const states = { loading: 'getting the microphone ready (the first time downloads about 40 MB)...', listening: 'LISTENING: say a sentence now', timeout: 'I heard nothing. Check the mic is not muted, then press again.', blocked: 'The mic is BLOCKED for this site. Allow it in the browser settings, then press again.', nomic: 'No microphone found.', failed: 'Voice failed to start. Press again.' };
  VOICE.listen(null, t => { note(`${have.join(' · ')} — I heard: "${t}". Voice is working.`); return true; }, s => note(`${have.join(' · ')} — ${states[s]}`));
};
$('fcode').value = TALK.getCode(); $('fcode').oninput = () => TALK.setCode($('fcode').value);
$('songBtn').onclick = () => { $('songBtn').classList.remove('pulse'); import('./drums.js').then(m => m.addSongs()); };
setInterval(() => { $('reVR').style.display = begun && !renderer.xr.isPresenting && !bVR.disabled ? '' : 'none'; }, 500); $('reVR').onclick = () => enterVR();
$('home').onclick = e => { e.preventDefault(); import('./craps.js').then(m => m.leaveAll()); };
goStation('craps', true); startLoop();
if (/debug/.test(location.search)) window.DBG = Object.assign(window.DBG || {}, { begin, goStation, RIG, NET, camera, THREE, openMenu, STATIONS, renderer, PEOPLE });
