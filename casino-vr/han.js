// Han Solo and Chewbacca at their booth in the Cantina. Han is a Claude-powered character: he answers out loud-style (captions)
// and stays Han Solo. Same relay and family code as the Bartender Bot; the relay picks Han's personality from npc: 'han'.
import { THREE, station, onFrame, camW, RIG, say, sfx, PICK, renderer, UI, mkCanvas, canvasTex, rr, SANS, me, CNAME, audio, toast, SAVE } from './core.js';
import { makeBoard, BOARDS } from './craps.js';
import { AX, AZ, G, M, sph, cyl, cone, eye } from './cantina.js';
import * as VOICE from './voice.js';
import * as TALK from './talk.js';
import { KEYS } from './core.js';

const st = station('han', 'HAN & CHEWIE', AX - 3.7, AZ + .2, 1.0, 'cantina', { place: 'Rooms', noSign: true }); const T = st.grp;
st.desk = [new THREE.Vector3(.1, 1.7, 2.0), new THREE.Vector3(.1, 1.2, -.3)];
const box = (p, w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); p.add(b); return b; };

// ---- the booth: curved bench behind a round table ----
const wood = M('#4a2e1a'), leather = M('#6a2a22'), dark = M('#1a1208');
box(T, 2.3, .42, .46, leather, 0, .21, -.95); box(T, 2.3, .95, .12, leather, 0, .9, -1.2); box(T, 2.3, .06, .5, wood, 0, .43, -.95);
cyl(T, .64, .64, .05, wood, 0, .76, 0, 28); cyl(T, .07, .12, .76, M('#2a1a10'), 0, .38, 0, 10); cyl(T, .66, .66, .015, M('#c9a56e'), 0, .79, 0, 28);
// drinks on the table (Chewie's is a very big one)
const glass = M('#cfe8ff', { transparent: true, opacity: .55 });
cyl(T, .06, .05, .16, glass, -.2, .88, .2, 12); cyl(T, .05, .045, .12, M('#7a2a1a'), -.2, .85, .2, 10);
cyl(T, .1, .09, .26, glass, .5, .93, .22, 14); cyl(T, .085, .08, .2, M('#3a7a3a'), .5, .9, .22, 12);

// ---- Han ----
const HAN = new THREE.Group(); HAN.position.set(-.38, 0, -.6); T.add(HAN);
const skin = M('#e8b890'), white = M('#f4f1ea'), vest = M('#17171c'), pants = M('#2a3a6a'), red = M('#b22222'), boot = M('#141414'), brown = M('#4a2a14'), hair = M('#5a3a1e');
const hanBody = new THREE.Group(); HAN.add(hanBody);
for (const s of [-1, 1]) { box(hanBody, .15, .15, .46, pants, s * .1, .52, .22); box(hanBody, .018, .152, .46, red, s * .1 + s * .07, .52, .22); cyl(hanBody, .065, .06, .48, pants, s * .1, .26, .43, 10); box(hanBody, .12, .09, .22, boot, s * .1, .05, .5); }
box(hanBody, .34, .06, .22, M('#2a1a0e'), 0, .6, .02); box(hanBody, .075, .22, .07, brown, .24, .43, .22); box(hanBody, .04, .1, .04, dark, .24, .55, .22); // belt, holster, grip
box(hanBody, .34, .5, .2, white, 0, .88, 0); for (const s of [-1, 1]) box(hanBody, .1, .5, .045, vest, s * .1, .88, .115); box(hanBody, .03, .1, .01, white, 0, 1.08, .12);
const hanArms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * .2, 1.06, 0); hanBody.add(a); const up = cyl(a, .05, .045, .34, white, 0, -.17, 0, 10); void up; a.rotation.x = -.9; a.rotation.z = -s * .08; const hand = sph(a, .045, skin, 0, -.36, 0); void hand; return a; });
const hanHead = new THREE.Group(); hanHead.position.set(0, 1.28, 0); hanBody.add(hanHead); cyl(hanBody, .05, .05, .1, skin, 0, 1.16, 0, 8);
sph(hanHead, .11, skin, 0, 0, 0, .95, 1.1, 1); const hr = sph(hanHead, .115, hair, 0, .035, -.02, 1, .85, 1); void hr; sph(hanHead, .045, hair, 0, .09, .07, 1.5, .7, .8);
eye(hanHead, -.04, .015, .095, .017, '#3a2a1a'); eye(hanHead, .04, .015, .095, .017, '#3a2a1a'); box(hanHead, .1, .012, .01, M('#3a2a1a'), 0, -.04, .108).rotation.z = .08; // smirk
box(hanHead, .06, .008, .01, hair, -.045, .045, .105).rotation.z = .2;

// ---- Chewbacca ----
const CH = new THREE.Group(); CH.position.set(.52, 0, -.55); T.add(CH);
const fur = new THREE.MeshLambertMaterial({ color: '#7a4a24', flatShading: true }), fur2 = new THREE.MeshLambertMaterial({ color: '#5a3216', flatShading: true });
const ico = (p, r, m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); p.add(o); return o; };
const chBody = new THREE.Group(); CH.add(chBody);
for (const s of [-1, 1]) { const th = cyl(chBody, .11, .1, .55, fur2, s * .17, .6, .3, 8); th.rotation.x = Math.PI / 2; cyl(chBody, .09, .08, .55, fur2, s * .17, .27, .56, 8); box(chBody, .13, .08, .26, M('#1a1208'), s * .17, .04, .66); }
ico(chBody, .5, fur, 0, 1.05, 0, .72, 1.05, .52); ico(chBody, .3, fur2, 0, .8, .1, 1, .7, .8);
const band = box(chBody, .95, .09, .05, M('#2a1a0e'), 0, 1.1, .27); band.rotation.z = .75; for (let i = -3; i <= 3; i++) { const c = cyl(chBody, .018, .018, .07, M('#c8c8d0'), i * .1 * .7, 1.1 + i * .1 * .7, .3, 6); c.rotation.x = Math.PI / 2; }
const chArms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * .38, 1.5, 0); chBody.add(a); const up = cyl(a, .09, .08, .6, fur, 0, -.3, 0, 8); void up; a.rotation.x = -.7; a.rotation.z = -s * .12; ico(a, .09, fur2, 0, -.62, 0, 1, 1, 1); return a; });
const chHead = new THREE.Group(); chHead.position.set(0, 1.95, .02); chBody.add(chHead); cyl(chBody, .1, .12, .14, fur, 0, 1.78, 0, 8);
ico(chHead, .23, fur, 0, 0, 0, 1, 1.05, 1); ico(chHead, .14, M('#3a2418'), 0, -.07, .17, 1, .75, 1); ico(chHead, .06, M('#111'), 0, -.01, .3, 1.4, .8, 1); ico(chHead, .1, M('#8a5a30'), 0, -.2, .15, 1, 1, .8);
eye(chHead, -.09, .06, .2, .036, '#2a5a8a'); eye(chHead, .09, .06, .2, .036, '#2a5a8a'); box(chHead, .08, .03, .02, fur2, -.09, .12, .22).rotation.z = -.35; box(chHead, .08, .03, .02, fur2, .09, .12, .22).rotation.z = .35;
for (let i = -2; i <= 2; i++) cone(chHead, .03, .14, fur, i * .09, .22, -.04, 5);
const mouth = box(chHead, .1, .02, .02, M('#3a0a0a'), 0, -.13, .27);

// hit boxes: click Han for a quip, Chewie for a growl
const hit = (g, y, w, f) => { const h = new THREE.Mesh(new THREE.BoxGeometry(w, y * 2, .6), new THREE.MeshBasicMaterial({ visible: false })); h.position.set(0, y, 0); h.userData.invisiblePick = true; h.userData.click = f; g.add(h); PICK.push(h); };
const growl = () => { const ac = audio(); if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(), fl = ac.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(95, t); o.frequency.linearRampToValueAtTime(150, t + .35); o.frequency.linearRampToValueAtTime(70, t + 1.1); l.frequency.value = 22; lg.gain.value = 40; l.connect(lg); lg.connect(o.frequency);
  fl.type = 'lowpass'; fl.frequency.setValueAtTime(500, t); fl.frequency.linearRampToValueAtTime(1400, t + .4); fl.frequency.linearRampToValueAtTime(400, t + 1.1);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22, t + .08); g.gain.exponentialRampToValueAtTime(.0001, t + 1.2); o.connect(fl); fl.connect(g); g.connect(ac.destination); o.start(t); l.start(t); o.stop(t + 1.25); l.stop(t + 1.25); };
let chewT = 0, hanT = 0;
const QUIPS = ["Don't worry about the Wookiee. He only bites people who touch his drink.", "I've got a good feeling about you, kid. Mostly because you're not asking for money.", "Fast ship, fair prices, and absolutely no questions. Well, a few questions.", "Great, kid. Don't get cocky."];
hit(HAN, .9, .5, () => { hanT = 2; stopSpeech(); const i = Math.floor(Math.random() * QUIPS.length); say('han_q' + i, 'Han Solo', QUIPS[i], { now: true }); });
hit(CH, 1.2, .8, () => { chewT = 1.3; stopSpeech(); growl(); say('chew_q', 'Chewbacca', 'Rrrrrwwwaaaarrgh!', { now: true }); setTimeout(() => say('han_chewie', 'Han Solo', "He says he likes you. I think. It's hard to tell sometimes.", { ifQuiet: true }), 1400); });

// ---- Han's voice for his live answers: the browser's own speech (a low male English voice if the device has one).
// His fixed lines are recorded clips (vo/han_*.mp3), so they play even where the browser has no voice.
const synth = window.speechSynthesis; let hanVoice = null;
function chooseVoice() { if (!synth) return; const vs = synth.getVoices().filter(v => /^en/i.test(v.lang)); if (!vs.length) return;
  const male = /david|mark|guy|daniel|george|james|alex|fred|ryan|male|arthur|google uk english male|microsoft (?!.*(zira|hazel|susan|jenny|aria))/i;
  hanVoice = vs.find(v => male.test(v.name) && !/female/i.test(v.name)) || vs.find(v => !/zira|hazel|susan|samantha|victoria|karen|moira|jenny|aria|female/i.test(v.name)) || vs[0]; }
if (synth) { chooseVoice(); synth.addEventListener && synth.addEventListener('voiceschanged', chooseVoice); }
const stopSpeech = () => { try { synth && synth.cancel(); } catch (e) {} };
function speak(text) { if (!synth || !SAVE.voices) return; if (!hanVoice) chooseVoice(); stopSpeech();
  try { const u = new SpeechSynthesisUtterance(text); if (hanVoice) { u.voice = hanVoice; u.lang = hanVoice.lang; } u.pitch = .6; u.rate = 1.04; u.volume = 1; synth.speak(u); } catch (e) {} }

// ---- chat ----
let busy = false, talking = false, msg = 'Press Talk, or pick a question.';
const say2 = m => { msg = m; UI.dirty = true; };
BOARDS.push(makeBoard(T, -1.55, 2.0, .05, .45, 'HAN SOLO & CHEWBACCA', () => ({ right: 'Pretend chat', sub: TALK.hasCode() ? 'Ask him anything' : 'Family code needed', subR: '', msg })));
const CARDS = new THREE.Group(); CARDS.position.set(1.3, 1.3, .35); CARDS.rotation.y = -.5; T.add(CARDS);
function card(w, h, label, col, onClick, x, y, size = 50) { const [c, g] = mkCanvas(Math.round(w * 1200), Math.round(h * 1200)); const paint = on => { g.clearRect(0, 0, c.width, c.height); g.fillStyle = on ? '#0f5a6a' : col; rr(g, 3, 3, c.width - 6, c.height - 6, 26); g.fill(); g.lineWidth = 8; g.strokeStyle = '#7fd3ff'; rr(g, 6, 6, c.width - 12, c.height - 12, 22); g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${size}px ${SANS}`; const words = label.split(' '); if (label.length > 20) { const k = Math.ceil(words.length / 2); g.fillText(words.slice(0, k).join(' '), c.width / 2, c.height / 2 - size * .55); g.fillText(words.slice(k).join(' '), c.width / 2, c.height / 2 + size * .6); } else g.fillText(label, c.width / 2, c.height / 2 + 3); t.needsUpdate = true; };
  const t = canvasTex(c); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(x, y, 0); CARDS.add(m); PICK.push(m); paint(false);
  m.userData.click = () => { onClick(); sfx('click'); }; const hov = {}; m.userData.hover = (h2, src) => { hov[src] = !!h2; const on = Object.values(hov).some(Boolean); m.scale.setScalar(on ? 1.08 : 1); m.position.z = on ? .02 : 0; }; m.userData.paint = paint; return m; }
async function chat(text) {
  if (busy) return; busy = true; say2(`You: ${text}`); talkCard.userData.paint(true);
  const r = await TALK.ask(CNAME[me()], text, 'han');
  busy = false; talkCard.userData.paint(false); if (RIG.at !== 'han') return;
  if (r.error) { say2(r.error); return; }
  say2('Press Talk to answer.'); hanT = 2.5 + r.reply.length * .04; say('han_ai', 'Han Solo', r.reply, { now: true }); speak(r.reply);
}
const STATE = { loading: ['Getting the microphone ready...'], listening: ["I'm listening..."], timeout: ["I didn't catch that. Press Talk and try again."], blocked: ['The mic is blocked. Allow it for this site, then try again.'], nomic: ['No microphone found. Pick a question instead.'], failed: ['Voice is not working. Pick a question instead.'] };
function toggleTalk() {
  if (busy) return;
  stopSpeech();
  if (talking) { VOICE.stop(); talking = false; say2('Press Talk, or pick a question.'); return; }
  if (!TALK.hasCode()) { say2('Type the family code on the start page first, then reload.'); return; }
  if (!VOICE.supported) { say2('No microphone on this device. Pick a question instead.'); return; }
  talking = true;
  VOICE.listen(null, t => { talking = false; setTimeout(() => chat(t), 0); return true; }, s => { say2(STATE[s][0]); if (s !== 'listening' && s !== 'loading') talking = false; });
}
const talkCard = card(.7, .13, '💬 Talk to Han', '#12303a', toggleTalk, 0, .41, 56);
const ask = q => () => { if (!TALK.hasCode()) { say2('Type the family code on the start page first, then reload.'); return; } chat(q); };
[['Tell me about the Falcon', 'Tell me about the Millennium Falcon.'], ['What is Chewie like?', 'What is Chewbacca like?'], ['Any good stories?', 'Tell me your best story.'], ['What happens here?', 'What goes on in this cantina?']]
  .forEach(([label, q], i) => card(.34, .17, label, '#24120a', ask(q), (i % 2 - .5) * .36, .2 - Math.floor(i / 2) * .2, 40));

// a text box for flat screens (on a headset you talk instead)
const box2 = document.createElement('input'); box2.type = 'text'; box2.placeholder = 'Type to Han and press Enter'; box2.maxLength = 200; box2.autocomplete = 'off';
Object.assign(box2.style, { position: 'fixed', left: '50%', bottom: '38px', transform: 'translateX(-50%)', width: 'min(560px,86vw)', font: '700 18px system-ui', padding: '10px 14px', borderRadius: '12px', border: '3px solid #ffd54a', background: '#12050bcc', color: '#fff', zIndex: 4, display: 'none' });
box2.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && box2.value.trim()) { const v = box2.value.trim(); box2.value = ''; if (!TALK.hasCode()) { say2('Type the family code on the start page first, then reload.'); return; } chat(v); } });
box2.addEventListener('keyup', e => e.stopPropagation()); document.body.appendChild(box2);

st.onEnter = () => { stopSpeech(); say2('Press Talk, or pick a question.'); say('han_hello', 'Han Solo', "Sit down, kid. Just keep your hands off the Wookiee's drink.", { ifQuiet: true }); };
void KEYS; void toast;

const _p = new THREE.Vector3();
onFrame((dt, t) => {
  box2.style.display = RIG.at === 'han' && !renderer.xr.isPresenting && TALK.ready ? '' : 'none';
  if (RIG.area !== 'cantina') return;
  if (talking && RIG.at !== 'han') { VOICE.stop(); talking = false; }
  if (RIG.at !== 'han' && synth && synth.speaking) stopSpeech();
  hanT = Math.max(0, hanT - dt); chewT = Math.max(0, chewT - dt);
  for (const [grp, head, lim, k] of [[HAN, hanHead, .8, 2.2], [CH, chHead, .9, 1.4]]) { grp.updateWorldMatrix(true, false); const lp = T.worldToLocal(_p.copy(camW)); const want = Math.max(-lim, Math.min(lim, Math.atan2(lp.x - grp.position.x, lp.z - grp.position.z))); head.rotation.y += (want - head.rotation.y) * Math.min(1, dt * k); }
  hanHead.rotation.x = hanT > 0 ? Math.sin(t * 9) * .06 : Math.sin(t * .9) * .02; hanHead.rotation.z = Math.sin(t * .7) * .03;
  hanArms[1].rotation.x = -.9 - Math.max(0, Math.sin(t * .5)) * .15 - (hanT > 0 ? Math.sin(t * 7) * .1 : 0);
  chHead.rotation.x = chewT > 0 ? -.15 + Math.sin(t * 22) * .05 : Math.sin(t * .8) * .03; mouth.scale.y = chewT > 0 ? 1 + Math.abs(Math.sin(t * 20)) * 4 : 1; chBody.position.y = Math.sin(t * 1.3) * .006;
  chArms[0].rotation.x = -.7 - (chewT > 0 ? .4 : 0); void chArms;
});
