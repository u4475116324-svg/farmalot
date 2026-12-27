// Prześwit: gdy budynek zasłania gracza, znika w kole wokół niego, więc widać i gracza, i to, co ma obok.
import * as BL from '../grafika/buildings.js';
import { U, clamp } from '../grafika/engine.js';

const LOW = { studnia: 1, arena: 1 }; // niskie i małe: nie ma czego odsłaniać
// czy na linii od gracza do kamery stoi budynek; dir: kierunek do kamery
function covered(W, dir) {
  const m = W.me.G.position,
    flat = Math.hypot(dir.x, dir.z) || 1,
    dx = dir.x / flat,
    dz = dir.z / flat,
    up = dir.y / flat;
  for (const b of W.blds) {
    if (b.s < 3 || LOW[b.t]) continue;
    const [w, d] = BL.size(b.t, b.r),
      D = BL.def(b.t, b.lv),
      top = D.h + D.rh * 0.8;
    if (Math.abs(b.x + w / 2 - m.x) > 14 || Math.abs(b.z + d / 2 - m.z) > 14 || BL.inside(b, m.x, m.z, 0)) continue;
    for (const o of [0, 0.22, -0.22])
      for (let s = 0.2; 0.5 + s * up < top; s += 0.3) {
        const x = m.x + dx * s - dz * o,
          z = m.z + dz * s + dx * o;
        if (x > b.x - 0.08 && x < b.x + w + 0.08 && z > b.z - 0.08 && z < b.z + d + 0.08) return true;
      }
  }
  return false;
}
let r = 0,
  on = false,
  wait = 0;
// cam: kamera, half: połowa wysokości ekranu w metrach
export function runCut(W, cam, dir, half, dt, v) {
  if (!W.isGame) {
    U.cut.value.z = 0;
    return;
  }
  if ((wait -= dt) < 0) {
    wait = 0.08;
    on = covered(W, dir);
  }
  r = clamp(r + (on ? dt * 5 : -dt * 5), 0, 1);
  const p = W.me.G.position,
    k = r * r * (3 - 2 * r);
  v.set(p.x, p.y + 0.75, p.z).project(cam);
  U.cut.value.set(v.x, v.y, (k * (W.me.sit ? 3 : 2.3)) / half, (cam.right - cam.left) / (cam.top - cam.bottom));
  const f = Math.hypot(dir.x, dir.z) || 1;
  U.cutP.value.set(p.x, p.z, dir.x / f, dir.z / f);
}
