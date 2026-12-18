// Hands-free conversation: walk up to a character and just talk. The mic listens while you are at their station, stops while they
// answer (so it never hears them), then listens again. Tap the character's button to pause or resume. Nothing is recorded or sent:
// the words are worked out inside the browser and only the text of what you said goes to the chat relay.
import { onFrame, RIG, isQuiet } from './core.js';
import * as VOICE from './voice.js';

let started = false; // shared: once you have tapped any character's button, the mic is on for all of them
export function converse({ at, enabled, handle, onStatus, busy = () => false }) {
  let mode = 'idle', paused = false, failed = null, idle = 0, readyAt = 0, status = '', granted = false;
  const now = () => performance.now() / 1000, set = s => { if (s !== status) { status = s; onStatus(s); } };
  try { navigator.permissions && navigator.permissions.query({ name: 'microphone' }).then(p => { granted = p.state === 'granted'; p.onchange = () => { granted = p.state === 'granted'; }; }).catch(() => {}); } catch (e) {}
  async function run(text) { idle = 0; set('thinking'); try { await handle(text); } catch (e) {} mode = 'idle'; readyAt = now() + .9; }
  function start() {
    mode = 'listen';
    VOICE.listen(null, t => { mode = 'think'; setTimeout(() => run(t), 0); return true; }, s => {
      if (mode !== 'listen') return;
      if (s === 'listening') set('listening'); else if (s === 'loading') set('loading');
      else if (s === 'timeout') { mode = 'idle'; readyAt = now() + .2; if (++idle >= 6) { paused = true; set('paused'); } }
      else { mode = 'idle'; failed = s; set(s); } });
  }
  onFrame(() => {
    const here = (typeof at === 'function' ? at() : RIG.at === at) && VOICE.supported && enabled();
    if (!here) { if (mode === 'listen') { VOICE.stop(); mode = 'idle'; } if (status !== 'off') { set('off'); idle = 0; paused = false; failed = null; } return; }
    if (failed) return;
    if (!granted && !started) { set('tap'); return; }
    if (paused) return;
    if (mode !== 'idle') return;
    if (now() >= readyAt && isQuiet() && !busy()) start(); else if (status === 'thinking' || status === 'off' || status === 'tap') set('wait');
  });
  return {
    toggle() { started = true; if (failed) { failed = null; idle = 0; readyAt = 0; set('wait'); return; }
      if (paused || status === 'tap') { paused = false; idle = 0; readyAt = 0; set('wait'); return; }
      paused = true; if (mode === 'listen') { VOICE.stop(); mode = 'idle'; } set('paused'); },
    // something else wants to talk (a click on the character, a menu card): stop listening so it can be heard
    interrupt() { if (mode === 'listen') { VOICE.stop(); mode = 'idle'; } readyAt = Math.max(readyAt, now() + 2); },
  };
}
