// Doors around the casino floor to every room, and the spots you come back to.
import { THREE, WORLD, door, station, mkCanvas, canvasTex, SANS } from './core.js';
import './gym.js';
import './theatre.js';
import './falcon.js';
import './drums.js';
import './london.js';
// Speeder Race is closed for now (Ryan 2026-12-28): to bring it back, import './speeder.js' and add ['speeder', 'SPEEDER RACE', 'st_ride', <angle>] below.
import './potholes.js';
import './kitchen.js';
import './cantina.js';
import { duckDoorPic } from './duckhunt.js';
import { pubDoorPic } from './pub.js';
import './whack.js';
import './jukebox.js';
import { blasterDoorPic } from './shoot.js';
import { snowDoorPic } from './snowball.js';

const londonPic = (() => { const [c, g] = mkCanvas(512, 860); const gr = g.createLinearGradient(0, 0, 0, 860); gr.addColorStop(0, '#1b1f4a'); gr.addColorStop(1, '#ff7f9f'); g.fillStyle = gr; g.fillRect(0, 0, 512, 860);
  g.fillStyle = '#141428'; g.fillRect(200, 200, 90, 660); g.fillRect(185, 300, 120, 80); g.beginPath(); g.moveTo(195, 200); g.lineTo(245, 90); g.lineTo(295, 200); g.fill(); g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(245, 340, 30, 0, 7); g.fill();
  g.strokeStyle = '#cfe6ff'; g.lineWidth = 6; g.beginPath(); g.arc(420, 640, 140, 0, 7); g.stroke(); g.fillStyle = '#c41a1a'; g.fillRect(20, 740, 170, 90); g.fillStyle = '#fff'; g.font = `900 70px ${SANS}`; g.textAlign = 'center'; g.fillText('LONDON', 256, 70); return canvasTex(c); })();
const ROOMS = [
  ['gym', "SANCHEZ'S GYM", 'ryan', 30, '#ff4a5a'], ['theatre', 'CINEMA', 'poster', 60], ['falcon', 'FALCON RIDE', 'st_farm', 120], ['artfarm', 'ART FARM DRUMS', 'st_drums', 150],
  ['london', 'VR LONDON RIDE', londonPic, 210], ['snow', 'SNOWBALL FIGHT', snowDoorPic, 240, '#bfe6ff'], ['potholes', 'SOOKE POTHOLES', 'potholes', 300, '#bfffcf'], ['kitchen', 'KITCHEN (HOME)', 'st_kitchen', 330], ['cantina', 'MOS EISLEY CANTINA', 'lounge', 90, '#ffb05a'], ['duckhunt', 'DUCK SHOOT', duckDoorPic, 270, '#ffd54a'], ['darts', 'THE WOOKIEE & WHISTLE', pubDoorPic, 180, '#ffb05a'], ['blaster', 'BLASTER RUN', blasterDoorPic, 0, '#ff4a3a'],
];
for (const [name, label, img, deg, glow] of ROOMS) {
  const a = deg * Math.PI / 180, R = 9.4;
  door(WORLD, label, img, Math.sin(a) * R, Math.cos(a) * R, a + Math.PI, name, { glow });
  const b = station('back_' + name, '', Math.sin(a) * 7.0, Math.cos(a) * 7.0, a, 'casino', { noSign: true }); b.noNear = true;
}
