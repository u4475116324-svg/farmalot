// Fizyka liny: łańcuch punktów (metoda Verleta) z grawitacją, ziemią i stałą długością odcinków. Używa jej lasso.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export class Chain {
  constructor(n, at, closed) {
    this.p = Array.from({ length: n }, () => at.clone());
    this.q = this.p.map((v) => v.clone());
    this.closed = !!closed;
  }
  // a, b: punkty trzymane (mogą być puste), len: długość całej liny, pull: miejsca, do których ciągną poszczególne punkty
  step(dt, a, b, len, pull, k = 0) {
    const { p, q } = this,
      n = p.length,
      seg = len / (this.closed ? n : n - 1),
      sub = 2,
      h = Math.min(0.05, dt) / sub;
    for (let s = 0; s < sub; s++) {
      for (let i = 0; i < n; i++) {
        const P = p[i],
          Q = q[i],
          x = P.x - Q.x,
          y = P.y - Q.y,
          z = P.z - Q.z,
          low = P.y < 0.06 ? 0.6 : 0.975; // tarcie o ziemię
        Q.copy(P);
        P.x += x * low;
        P.y += y * 0.975 - 11 * h * h;
        P.z += z * low;
        if (pull) P.lerp(pull[i], k);
      }
      for (let it = 0; it < 5; it++) {
        if (a) p[0].copy(a);
        if (b) p[n - 1].copy(b);
        for (let i = 0; i < (this.closed ? n : n - 1); i++) {
          const A = p[i],
            B = p[(i + 1) % n],
            d = A.distanceTo(B);
          if (d <= seg && !this.closed) continue; // lina może być luźna, ale się nie rozciąga
          const f = d > 1e-5 ? ((d - seg) / d) * 0.5 : 0,
            dx = (B.x - A.x) * f,
            dy = (B.y - A.y) * f,
            dz = (B.z - A.z) * f;
          A.x += dx;
          A.y += dy;
          A.z += dz;
          B.x -= dx;
          B.y -= dy;
          B.z -= dz;
        }
      }
      if (a) p[0].copy(a);
      if (b) p[n - 1].copy(b);
      for (const P of p) if (P.y < 0.045) P.y = 0.045;
    }
  }
}
const N = 12;
// całe lasso: pętla i lina od ręki
export class Lasso {
  constructor(hand) {
    this.ring = new Chain(N, hand, true);
    this.line = new Chain(12, hand);
    this.mode = 'fly';
    this.t = 0;
    this.r = 0.35;
    this.c = hand.clone();
    this.sp = 0;
  }
  fly(from, x, z, T) {
    this.from = from.clone();
    this.to = V(x, 0.5, z);
    this.T = T;
  }
  // środek pętli i jej promień dyktuje tryb, resztę robi fizyka
  step(dt, hand, neck, done) {
    this.t += dt;
    const c = this.c;
    let k = 0.35,
      want = 0.62;
    if (this.mode === 'fly') {
      const u = Math.min(1, this.t / this.T);
      c.lerpVectors(this.from, this.to, u);
      c.y += Math.sin(Math.PI * u) * (0.5 + this.from.distanceTo(this.to) * 0.13);
      want = 0.4 + 0.4 * u;
      this.sp += dt * 13;
      if (u >= 1) this.mode = 'drop';
    } else if (this.mode === 'drop') {
      k = 0; // pętla spada i leży, zaraz ktoś ją zwinie
    } else if (this.mode === 'on') {
      c.copy(neck);
      k = 0.1;
      want = 0.56 + Math.sin(this.t * 9) * 0.04;
    } else if (this.mode === 'tight') {
      c.copy(neck);
      k = 0.4;
      want = 0.24;
    } else k = 0;
    this.r += (want - this.r) * Math.min(1, dt * 9);
    const pull = k
      ? this.ring.p.map((_, i) => {
          const a = this.sp + (i / N) * 6.2832;
          return V(c.x + Math.cos(a) * this.r, c.y + (this.mode === 'fly' ? Math.sin(a) * 0.06 : 0), c.z + Math.sin(a) * this.r);
        })
      : null;
    const r0 = this.ring.p[0];
    if (this.mode === 'reel') {
      // ciągnę pętlę z powrotem po ziemi
      const u = Math.min(1, dt / Math.max(0.05, done - this.t));
      this.ring.p[0].lerp(hand, u);
      this.r = Math.max(0.2, this.r - dt * 0.3);
    }
    this.ring.step(dt, null, null, this.r * 6.2, pull, k);
    const d = hand.distanceTo(r0);
    this.line.step(dt, hand, r0, this.mode === 'tight' ? Math.max(d * 1.002, 3.1) : d * (this.mode === 'fly' ? 1.06 : 1.14) + 0.15);
  }
  // łamane do narysowania
  paths() {
    return [this.line.p, [...this.ring.p, this.ring.p[0]]];
  }
}
