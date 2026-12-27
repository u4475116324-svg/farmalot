// Zderzenia pojazdów: bryła jadącego i jego przyczepy nie wjeżdża w inne pojazdy, ładunki ani w ściany.
// Gdy coś już na siebie zachodzi (stary zapis, cudzy ruch), wolno się tylko oddalać.
// Metody trafiają do klasy Game (patrz game.js).
import { VEH, BOX } from '../grafika/vehicles.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// czy dwa obrócone prostokąty na siebie zachodzą
const cross = (x, z, r, [w, l], X, Z, R, [W, L]) => {
  const dx = X - x,
    dz = Z - z,
    far = w + l + W + L;
  if (dx * dx + dz * dz > far * far) return false;
  const c = Math.abs(Math.cos(R - r)),
    s = Math.abs(Math.sin(R - r)),
    on = (a) => [Math.abs(dx * Math.cos(a) - dz * Math.sin(a)), Math.abs(dx * Math.sin(a) + dz * Math.cos(a))],
    [u, v] = on(r),
    [p, q] = on(R);
  return u < w + W * c + L * s && v < l + W * s + L * c && p < W + w * c + l * s && q < L + w * s + l * c;
};
const ROUND = [0.36, 0.36];

export class Bumps {
  // v jedzie z (q, r0) do (x, z, r); true, gdy on albo jego przyczepa w coś uderzy
  bumps(v, tow, x, z, r, q, r0) {
    const B = BOX[v.t];
    let g = null,
      tx = 0,
      tz = 0,
      ta = 0;
    if (tow && (g = this.VV.get(tow.i)?.G)) {
      // gdzie znajdzie się przyczepa po tym ruchu
      const H = VEH[v.t].hitch || 1,
        n = VEH[tow.t].len,
        hx = x - Math.sin(r) * H,
        hz = z - Math.cos(r) * H;
      ta = Math.atan2(hx - g.position.x, hz - g.position.z);
      const d = wrap(ta - r);
      if (Math.abs(d) > 1.25) ta = r + Math.sign(d) * 1.25;
      tx = hx - Math.sin(ta) * n;
      tz = hz - Math.cos(ta) * n;
    }
    // uderza, jeśli teraz zachodzi, a przedtem nie zachodziło albo było dalej
    const hit = (b, x1, z1, r1, x0, z0, rr, X, Z, R, W) =>
      cross(x1, z1, r1, b, X, Z, R, W) &&
      (!cross(x0, z0, rr, b, X, Z, R, W) || Math.hypot(X - x1, Z - z1) < Math.hypot(X - x0, Z - z0) - 1e-4);
    for (const u of this.s.veh) {
      if (u === v || u === tow) continue;
      const m = this.VV.get(u.i)?.G;
      if (!m) continue;
      const X = m.position.x,
        Z = m.position.z,
        R = m.rotation.y,
        W = BOX[u.t];
      if (hit(B, x, z, r, q.x, q.z, r0, X, Z, R, W)) return true;
      if (g && hit(BOX[tow.t], tx, tz, ta, g.position.x, g.position.z, g.rotation.y, X, Z, R, W)) return true;
    }
    for (const b of this.s.bags)
      if (!b.on && b.ty !== 'heap' && !(b.ty === 'sack' && !b.hi) && hit(B, x, z, r, q.x, q.z, r0, b.x, b.z, 0, ROUND)) return true;
    // ściany budynków: przyczepa nie wjedzie w nie, ale jeśli już w nich stoi, może wyjechać
    return !!g && this.inWall(BOX[tow.t], tx, tz, ta) && !this.inWall(BOX[tow.t], g.position.x, g.position.z, g.rotation.y);
  }
  inWall(b, x, z, r) {
    for (const w of this.RR)
      if (!(w[4] && w[6]) && cross(x, z, r, b, (w[0] + w[2]) / 2, (w[1] + w[3]) / 2, 0, [(w[2] - w[0]) / 2, (w[3] - w[1]) / 2]))
        return true;
    return false;
  }
  // pchana taczka: czy zmieści się przed graczem stojącym w x, z i patrzącym w stronę r
  barrowOk(w, x, z, r) {
    const d = VEH[w.t].push,
      s = Math.sin(r),
      c = Math.cos(r);
    return this.free(x + s * (d - 0.1), z + c * (d - 0.1), 0.26, 0) && this.free(x + s * (d + 0.3), z + c * (d + 0.3), 0.22, 0);
  }
  thud(q) {
    // mocniejsze uderzenie: kurz i lekkie odbicie
    const v = this.vs;
    if (Math.abs(v) < 1.2 || (this.thT || 0) > this.t) return;
    this.thT = this.t + 0.5;
    const s = Math.sign(v);
    this.app.fx.burst(q.x + Math.sin(this.vr) * s, 0.4, q.z + Math.cos(this.vr) * s, 7, '#d8c39a', 1.3, 0.11);
    this.vs = -v * 0.9; // po przemnożeniu przez 0,2 zostaje małe cofnięcie
  }
}
