// Makes the corridor kit look used: darker cooler metal, blotchy grime, dirty run-down streaks, filth near the floor,
// and pools of light in the middle of each 4 m cell. All in the shader, so it costs no extra draw calls.
import { THREE } from './core.js';

let NOISE = null;
function noiseTex() {
  if (NOISE) return NOISE; const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 1400; i++) { const x = Math.random() * N, y = Math.random() * N, r = 2 + Math.pow(Math.random(), 3) * 26, v = Math.random() < .55 ? 0 : 255;
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, `rgba(${v},${v},${v},.22)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } }
  NOISE = new THREE.CanvasTexture(c); NOISE.wrapS = NOISE.wrapT = THREE.RepeatWrapping; return NOISE;
}
const done = new Map();
function grimy(src) {
  if (done.has(src)) return done.get(src); const m = src.clone();
  m.onBeforeCompile = s => {
    s.uniforms.grime = { value: noiseTex() };
    s.vertexShader = 'varying vec3 vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vG = position;'); // merged level meshes are already in level coordinates
    s.fragmentShader = 'uniform sampler2D grime; varying vec3 vG;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float along = vG.x + vG.z;
      float blot = texture2D(grime, vec2(along, vG.y + vG.x * .5) * .21).r;
      float streak = texture2D(grime, vec2(along * .83, vG.y * .07)).r;
      float dirt = mix(.5, 1., smoothstep(0., 1.2, vG.y));
      float lamp = mix(.34, 1.12, smoothstep(2.35, .6, distance(vG.xz, floor(vG.xz / 4. + .5) * 4.)));
      diffuseColor.rgb *= vec3(.76, .8, .9) * clamp(blot * 1.7 + .12, .35, 1.15) * clamp(streak * 1.2 + .4, .6, 1.08) * dirt * lamp;`);
  };
  m.customProgramCacheKey = () => 'grime'; done.set(src, m); return m;
}
export const addGrime = group => group.traverse(o => { if (o.isMesh) o.material = grimy(o.material); });
