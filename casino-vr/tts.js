// Spoken replies for the live (AI) answers, using the browser's own speech voices. Nothing is sent anywhere.
// Where a device has no English voice (some headset browsers), replies stay captions only.
import { SAVE, playBytes, toast } from './core.js';
import * as TALK from './talk.js';
const synth = window.speechSynthesis; let voices = [];
const load = () => { voices = synth ? synth.getVoices().filter(v => /^en/i.test(v.lang)) : []; };
if (synth) { load(); synth.addEventListener && synth.addEventListener('voiceschanged', load); }
const FEMALE = /zira|hazel|susan|samantha|victoria|karen|moira|jenny|aria|female/i;
const MALE = /david|mark|guy|daniel|george|james|alex|fred|ryan|male|arthur|google uk english male|microsoft (?!.*(zira|hazel|susan|jenny|aria))/i;
const male = () => voices.find(v => MALE.test(v.name) && !/female/i.test(v.name)) || voices.find(v => !FEMALE.test(v.name)) || voices[0];
const robot = () => { const m = male(); return voices.find(v => FEMALE.test(v.name) && v !== m) || voices.find(v => v !== m) || m; };
// kind: 'male' (Han) or 'robot' (the bartender bot, a different voice and higher)
export function makeVoice({ kind = 'male', pitch = 1, rate = 1, npc = 'bartender' } = {}) {
  let endAt = 0, seq = 0, fetching = false, el = null;
  const browser = text => { if (synth && !voices.length) load(); if (!synth || !voices.length) { toast('No voice: ' + (TALK.why || 'this device has no speech voice'), 6); if (!synth) return; } try { synth.cancel(); } catch (e) {}
    try { const u = new SpeechSynthesisUtterance(text), v = kind === 'robot' ? robot() : male(); if (v) { u.voice = v; u.lang = v.lang; } u.pitch = pitch; u.rate = rate; u.volume = 1; endAt = Date.now() + 4000 + text.length * 110; synth.speak(u); } catch (e) {} };
  const stop = () => { seq++; fetching = false; endAt = 0; if (el) { try { el.onended = null; el.stop(); } catch (e) {} el = null; } try { synth && synth.cancel(); } catch (e) {} };
  return {
    // the relay's voice first (a real, natural one); the browser's own voice if the relay has none
    speak(text) { if (!SAVE.voices) return; stop(); const my = seq; fetching = true; endAt = Date.now() + 20000;
      TALK.speech(text, npc).then(blob => blob && blob.arrayBuffer()).then(bytes => { if (my !== seq) return;
        if (!bytes) { fetching = false; browser(text); return; }
        return playBytes(bytes, () => { if (my === seq) { endAt = 0; el = null; } }).then(src => { if (my !== seq) { try { src && src.stop(); } catch (e) {} return; }
          fetching = false; el = src; if (!src) browser(text); }); }).catch(() => { if (my === seq) { fetching = false; browser(text); } }); },
    stop,
    busy() { return fetching || !!el || (!!synth && (synth.speaking || synth.pending) && Date.now() < endAt); },
  };
}
