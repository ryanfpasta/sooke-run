// Kaylee's dance-off: arrows come up one at a time, press the same way before the next beat.
import { ART } from './tracks.js';
import { rumble } from './rides.js';

export const MOVES = 16, NEED = 10;
const ARROW = { l: '⬅', u: '⬆', r: '➡', d: '⬇' };
let song = null, dancers = 0;

export function newDance(me) {
  song = song || new Audio('../casino-vr/vo/music_sockhop.mp3'); if (!dancers++) { song.currentTime = 0; song.play().catch(() => {}); }
  return { me, n: 0, hits: 0, cue: null, t: 0, wait: 2.5, said: 'Watch the arrow and copy it!', pose: '' };
}
export function endDance() { if (dancers > 0 && !--dancers && song) song.pause(); }
export function stopDance() { dancers = 0; if (song) song.pause(); }

// press: the direction just pressed, if any. Returns true or false once it is over, otherwise nothing.
export function danceTick(d, dt, press, pl) {
  if (d.cue) { d.t -= dt;
    if (press) { if (press === d.cue) { d.hits++; d.said = ['YES!', 'NICE MOVES!', 'WOO!', 'SO GOOD!'][d.hits % 4]; d.pose = d.cue; rumble(pl, .3, 120); } else { d.said = 'Oops!'; d.pose = 'x'; } d.cue = null; d.wait = .45; }
    else if (d.t <= 0) { d.said = 'Too slow!'; d.pose = 'x'; d.cue = null; d.wait = .45; }
    return; }
  d.wait -= dt; if (d.wait > 0) return;
  if (d.n >= MOVES || d.hits >= NEED) return d.hits >= NEED;
  d.n++; d.cue = 'lurd'[Math.floor(Math.random() * 4)]; d.t = 1.8 - d.n * .04; d.said = ''; d.pose = '';
}

export function danceHtml(d, keyboard) {
  return `<h2>Dance-off with Kaylee</h2><div class="floor"><img class="${d.pose || 'idle'}" src="${ART}kaylee.webp" alt="Kaylee"><div class="cue">${d.cue ? ARROW[d.cue] : ''}</div><img class="${d.pose || 'idle'}" src="${ART + d.me}.webp" alt=""></div>
    <b>${d.said || '&nbsp;'}</b><p>${d.hits} of ${NEED} moves · ${MOVES - d.n} to go</p><small>${keyboard ? 'arrow keys or WASD' : 'd-pad or left stick'}</small>`;
}
