// Spoken replies for the live (AI) answers, using the browser's own speech voices. Nothing is sent anywhere.
// Where a device has no English voice (some headset browsers), replies stay captions only.
import { SAVE } from './core.js';
const synth = window.speechSynthesis; let voices = [];
const load = () => { voices = synth ? synth.getVoices().filter(v => /^en/i.test(v.lang)) : []; };
if (synth) { load(); synth.addEventListener && synth.addEventListener('voiceschanged', load); }
const FEMALE = /zira|hazel|susan|samantha|victoria|karen|moira|jenny|aria|female/i;
const MALE = /david|mark|guy|daniel|george|james|alex|fred|ryan|male|arthur|google uk english male|microsoft (?!.*(zira|hazel|susan|jenny|aria))/i;
const male = () => voices.find(v => MALE.test(v.name) && !/female/i.test(v.name)) || voices.find(v => !FEMALE.test(v.name)) || voices[0];
const robot = () => { const m = male(); return voices.find(v => FEMALE.test(v.name) && v !== m) || voices.find(v => v !== m) || m; };
// kind: 'male' (Han) or 'robot' (the bartender bot, a different voice and higher)
export function makeVoice({ kind = 'male', pitch = 1, rate = 1 } = {}) {
  let endAt = 0;
  return {
    speak(text) { if (!synth || !SAVE.voices) return; if (!voices.length) load(); try { synth.cancel(); } catch (e) {}
      try { const u = new SpeechSynthesisUtterance(text), v = kind === 'robot' ? robot() : male(); if (v) { u.voice = v; u.lang = v.lang; } u.pitch = pitch; u.rate = rate; u.volume = 1; endAt = Date.now() + 4000 + text.length * 110; synth.speak(u); } catch (e) {} },
    stop() { endAt = 0; try { synth && synth.cancel(); } catch (e) {} },
    busy() { return !!synth && (synth.speaking || synth.pending) && Date.now() < endAt; },
  };
}
