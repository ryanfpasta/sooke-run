// Remembering the family dogs who have passed: Nootka, Sabian and Darby, together by the fire.
export const DOGS = ['nootkag', 'sabiang', 'darbyg'];
export const REMEMBER = 14; // seconds the moment lasts if nobody heads out sooner

// Nootka's own line from the movie
export function dogsSpeak(AC) { if (!AC || AC.state !== 'running') return;
  fetch('../casino-vr/vo/s_nootak_help.mp3').then(r => r.arrayBuffer()).then(a => AC.decodeAudioData(a)).then(b => { const s = AC.createBufferSource(); s.buffer = b; s.connect(AC.destination); s.start(AC.currentTime + 1); }).catch(() => {}); }

export function memorialHtml(keyboard) {
  return `<h2>Always with us</h2><div class="dogs">${[['nootkag', 'Nootka'], ['sabiang', 'Sabian'], ['darbyg', 'Darby']].map(([img, name]) => `<figure><img src="../casino-vr/img/${img}.webp" alt="${name}"><figcaption>${name}</figcaption></figure>`).join('')}</div>
    <p>Nootka: "I am always with you all."</p><small>press ○${keyboard ? ' (Backspace)' : ''} when you are ready</small>`; }
