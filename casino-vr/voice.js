// Voice ordering: a small speech recognizer (Vosk, Apache-2.0) that runs in the browser itself. The Quest browser has
// no built-in speech recognition, and this way nothing said ever leaves the headset. It only listens after you press the button.
import { audio, hush } from './core.js';

let modelP = null, live = null;
export const supported = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.WebAssembly && window.Worker);
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
export function loadModel() { // about 40 MB the first time, then kept by the browser
  if (modelP) return modelP;
  modelP = (async () => { if (!window.Vosk) await script('lib/vosk.js'); const m = await window.Vosk.createModel(new URL('lib/vosk-model-en.tar.gz', location.href).href, -1); if (!m.ready) throw new Error('model'); return m; })();
  modelP.catch(() => { modelP = null; });
  return modelP;
}
const mic = () => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
// ask for the mic (do this before putting the headset into VR) and fetch the recognizer
export async function enable() { const s = await mic(); s.getTracks().forEach(t => t.stop()); await loadModel(); }

export function stop() { const L = live; if (!L) return; live = null; L.dead = true; clearTimeout(L.timer); if (L.node) { L.node.onaudioprocess = null; L.node.disconnect(); L.src.disconnect(); }
  if (L.stream) L.stream.getTracks().forEach(t => t.stop()); if (L.rec) L.rec.remove(); hush(false); }

// Listen until onText(words) returns true, or for ten seconds (fifteen when words is null: open conversation). onState: 'loading' | 'listening' | 'timeout' | 'blocked' | 'nomic' | 'failed'
export async function listen(words, onText, onState) {
  if (window.__fakeListen && /debug/.test(location.search)) { live = { fake: true }; window.__fakeListen(words, onText, onState); return; } // test hook (needs ?debug)
  stop(); const L = live = {}; const AC = audio(); hush(true);
  const end = why => { if (live !== L) return; stop(); if (why) onState(why); };
  try {
    onState('loading');
    const stream = await mic(); if (L.dead) { stream.getTracks().forEach(t => t.stop()); return; } L.stream = stream;
    const model = await loadModel(); if (L.dead) return;
    L.rec = words ? new model.KaldiRecognizer(AC.sampleRate, JSON.stringify([...words, '[unk]'])) : new model.KaldiRecognizer(AC.sampleRate);
    L.rec.on('result', m => { const t = (m.result.text || '').replace(/\[unk\]/g, ' ').replace(/\s+/g, ' ').trim(); if (live === L && t && onText(t)) end(); });
    L.src = AC.createMediaStreamSource(stream); L.node = AC.createScriptProcessor(4096, 1, 1);
    L.node.onaudioprocess = e => { try { L.rec.acceptWaveform(e.inputBuffer); } catch (er) { end('failed'); } };
    L.src.connect(L.node); L.node.connect(AC.destination); // the node writes silence; it has to be connected to run
    L.timer = setTimeout(() => end('timeout'), words ? 10000 : 15000);
    onState('listening');
  } catch (e) { end(e && e.name === 'NotAllowedError' ? 'blocked' : e && e.name === 'NotFoundError' ? 'nomic' : 'failed'); }
}

// for testing without a mic: recognise a sound file
export async function hearFile(words, url) {
  const model = await loadModel(), AC = audio(), buf = await AC.decodeAudioData(await (await fetch(url)).arrayBuffer());
  const rec = new model.KaldiRecognizer(buf.sampleRate, JSON.stringify([...words, '[unk]'])), out = [];
  rec.on('result', m => out.push(m.result.text));
  const data = new Float32Array(buf.length + buf.sampleRate); data.set(buf.getChannelData(0));
  for (let i = 0; i < data.length; i += 4096) rec.acceptWaveformFloat(data.slice(i, i + 4096), buf.sampleRate);
  rec.retrieveFinalResult(); await new Promise(r => setTimeout(r, 2500)); rec.remove(); return out.join(' ').trim();
}
