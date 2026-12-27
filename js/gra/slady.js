// Trawa rozchodzi się pod nogami i kołami, a tam, gdzie często się chodzi, wydeptuje się w ścieżkę.
// Mapa wydeptania liczy się u każdego gracza z tych samych ruchów; gospodarz trzyma ją w zapisie (s.tr).
// Metody trafiają do klasy Game (patrz game.js).
import { BOX } from '../grafika/vehicles.js';
import { KINDS } from '../dane/data.js';
import * as K from '../grafika/models.js';
import { MASK, U, clamp, lerp } from '../grafika/engine.js';
import { WR, WZ, wear, tone, flushTone, push, PUSH } from '../grafika/trawa.js';
import { FL } from './wspolne.js';

const HM = MASK / 2,
  LUSH = { meadow: 1, heath: 0.95, forest: 0.7, steppe: 1, swamp: 0.8, rocky: 0.3, sand: 0.06 },
  idx = (x, z) => {
    const i = FL((x + HM) * WR),
      j = FL((z + HM) * WR);
    return i > 0 && j > 0 && i < WZ - 1 && j < WZ - 1 ? j * WZ + i : -1;
  };

export class Trails {
  initTrails() {
    wear.fill(0);
    this.stepAt = new Map(); // kto i na którym punkcie mapy stał ostatnio
    const t = this.s.tr;
    if (typeof t === 'string')
      try {
        // pary bajtów: ile takich samych punktów pod rząd i jak bardzo wydeptane
        const b = atob(t);
        for (let i = 0, p = 0; i + 1 < b.length && p < wear.length; i += 2) {
          const n = b.charCodeAt(i) + 1,
            v = b.charCodeAt(i + 1);
          if (v) wear.fill(v, p, p + n);
          p += n;
        }
      } catch (e) {
        /* uszkodzona mapa: zaczynam od czystej trawy */
      }
    U.wear.value.needsUpdate = true;
  }
  packTrails() {
    if (!this.trNew && this.s.tr !== undefined) return this.s.tr;
    this.trNew = 0;
    const o = [];
    for (let i = 0; i < wear.length;) {
      const v = wear[i] < 24 ? 0 : wear[i] & 0xf0;
      let n = 1;
      while (n < 256 && i + n < wear.length && (wear[i + n] < 24 ? 0 : wear[i + n] & 0xf0) === v) n++;
      o.push(String.fromCharCode(n - 1, v));
      i += n;
    }
    // koniec bez śladów nie jest potrzebny
    while (o.length && o[o.length - 1].charCodeAt(1) === 0) o.pop();
    return (this.s.tr = o.length ? btoa(o.join('')) : '');
  }
  // kolory i gęstość trawy dla karty graficznej, liczone razem z ziemią
  paintTone() {
    tone.fill(0);
    for (let j = 0; j < MASK; j++)
      for (let i = 0; i < MASK; i++) {
        const x = i - HM,
          z = j - HM,
          L = this.isLand(x, z);
        if (!L || L === 'quay') continue;
        let c = null,
          n = 1;
        if (L[0] === '@') c = K.BIO.meadow[(i + j) % 2 ? 'a' : 'b'];
        else {
          c = this.toneAt(x + 0.5, z + 0.5, (i + j) % 2 ? 0 : 1);
          n = LUSH[this.GD.get(L)?.bio] ?? 1;
          // plac przy porcie: wydeptany, z nieregularnym brzegiem
          if (L === 'home')
            n *= clamp((Math.hypot(Math.max(0, 13.6 - x), Math.max(0, Math.abs(z) - 5.5)) - 0.6 + Math.sin(z * 1.7 + x) * 0.7) / 3.2);
        }
        if (this.R0.some((q) => x + 1 > q[0] - 0.4 && x < q[2] + 0.4 && z + 1 > q[1] - 0.4 && z < q[3] + 0.4)) n = 0;
        const k = (j * MASK + i) * 4;
        tone[k] = parseInt(c.slice(1, 3), 16);
        tone[k + 1] = parseInt(c.slice(3, 5), 16);
        tone[k + 2] = parseInt(c.slice(5, 7), 16);
        tone[k + 3] = Math.round(255 * n);
      }
    flushTone();
  }
  tread(id, x, z, n, cap = 255) {
    const i = idx(x, z);
    if (i < 0 || this.stepAt.get(id) === i) return;
    this.stepAt.set(id, i);
    const add = (q, m) => {
      if (wear[q] < cap) wear[q] = Math.min(cap, wear[q] + m);
    };
    add(i, n);
    const s = n * 0.45;
    add(i + 1, s);
    add(i - 1, s);
    add(i + WZ, s);
    add(i - WZ, s);
    this.trD = this.trNew = 1;
  }
  runTrails(dt) {
    // kto odchyla źdźbła: gracze, pojazdy i najbliższe zwierzęta
    const me = this.me.G.position,
      l = [];
    const T = (this.lagP ||= [me.x, me.z]);
    // trawa za plecami prostuje się dopiero po chwili
    T[0] = lerp(T[0], me.x, Math.min(1, dt * 3));
    T[1] = lerp(T[1], me.z, Math.min(1, dt * 3));
    if (Math.hypot(T[0] - me.x, T[1] - me.z) > 3) [T[0], T[1]] = [me.x, me.z];
    const y = me.y > 0.4 ? 0 : 1;
    l.push([me.x, me.z, 0.72, y], [T[0], T[1], 0.6, 0.65 * y]);
    if (!this.me.sit && y) this.tread('me', me.x, me.z, 5);
    for (const p of this.O.values()) {
      const g = p.G.position;
      if (Math.abs(g.x - me.x) + Math.abs(g.z - me.z) < 34) l.push([g.x, g.z, 0.72, 1]);
      if (!p.sit) this.tread(p, g.x, g.z, 5);
    }
    for (const v of this.s.veh) {
      const G = this.VV?.get(v.i)?.G,
        g = G ? G.position : v;
      if (Math.abs(g.x - me.x) + Math.abs(g.z - me.z) > 36) continue;
      const [hw, hl] = BOX[v.t],
        a = G ? G.rotation.y : v.r,
        s = Math.sin(a),
        c = Math.cos(a),
        q = hl * 0.55;
      l.push([g.x + s * q, g.z + c * q, hw + 0.45, 1.1], [g.x - s * q, g.z - c * q, hw + 0.45, 1.1]);
      // koleiny pod kołami
      for (const e of [-1, 1]) this.tread(v.i * 2 + e, g.x + c * e * hw * 0.8, g.z - s * e * hw * 0.8, 9 + 9 * U.mud.value); // w błocie koleiny są głębsze
    }
    const near = [];
    for (const a of this.s.ani) {
      if (a.held) continue;
      const g = this.AV.get(a.i)?.G.position || a,
        d = Math.abs(g.x - me.x) + Math.abs(g.z - me.z),
        big = KINDS[a.k].big;
      if (d < 26) near.push([d, g.x, g.z, big ? 0.85 : 0.42]);
      // luźne zwierzęta tylko przerzedzają trawę, prowadzone i dosiadane wydeptują szlak
      const led = a.ride || (a.rope && a.rope.p);
      this.tread(a, g.x, g.z, led ? 6 : big ? 2 : 1, led ? 255 : 90);
    }
    near.sort((a, b) => a[0] - b[0]);
    for (const n of near) {
      if (l.length >= PUSH) break;
      l.push([n[1], n[2], n[3], 0.9]);
    }
    // wskazane miejsce też się rozchyla, żeby znacznik nie ginął w trawie
    if (this.mark?.visible) l.splice(2, 0, [this.mark.position.x, this.mark.position.z, 1, 0.75]);
    for (let i = 0; i < PUSH; i++) {
      const q = l[i];
      q ? push[i].set(q[0], q[1], q[2], q[3]) : push[i].set(0, 0, 0, 0);
    }
    // odrastanie: pełna ścieżka zarasta w kilka dób, w deszczu szybciej, zimą wcale
    this.regrT = (this.regrT || 0) + dt * (this.ck.winter ? 0 : 1 + 1.5 * this.wx.rain);
    if (this.regrT > 45) {
      this.regrT = 0;
      for (let i = 0; i < wear.length; i++) if (wear[i]) wear[i]--;
      this.trD = this.trNew = 1;
    }
    this.trT = (this.trT || 0) + dt;
    if (this.trD && this.trT > 0.4) {
      this.trT = this.trD = 0;
      U.wear.value.needsUpdate = true;
    }
  }
  // jak bardzo wydeptane jest to miejsce, 0..1
  wornAt(x, z) {
    const i = idx(x, z);
    return i < 0 ? 0 : clamp(wear[i] / 200);
  }
}
