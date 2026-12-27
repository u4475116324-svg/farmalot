// Ścinanie drzew: drzewo wali się na ziemię, liście i gałązki opadają, a pień rąbie się na kawałki.
// s.logs: leżące pnie { i, x, z, r: kierunek upadku, t: gatunek, n: ile kawałków zostało, f: właściciel }.
// Metody trafiają do klasy Game (patrz game.js).
import * as THREE from 'three';
import { Kit, clamp } from '../grafika/engine.js';
import { model } from '../dane/parts.js';
import { R, FL, inc, nat } from './wspolne.js';
import { XB } from './wild.js';
import { _t } from '../jezyk/t.js';

export const CUTS = 4; // na tyle kawałków dzieli się pień
const LEN = 0.56, // długość kawałka
  MAXLOG = 60,
  BARK = { birch: '#efeae0', pine: '#7b5136', palm: '#a9794c' },
  LEAF = { birch: ['#9ccb55', '#aad761', '#8dbd4b'], pine: ['#2f7a58', '#348462', '#2c7254'], palm: ['#3fae7c', '#5cbd63', '#3fae7c'] },
  GREEN = ['#5cab46', '#68b84f', '#52a040'];
const kind = (t) => t.slice(2);

export class Felling {
  // w którą stronę może upaść: najlepiej od gracza, byle nie na budynek, płot ani do wody
  fallDir(x, z, px, pz) {
    const a0 = Math.atan2(x - px, z - pz);
    for (const d of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.1]) {
      const a = a0 + d;
      let ok = 1;
      for (let q = 0.6; q <= 2.6 && ok; q += 0.5) {
        const X = x + Math.sin(a) * q,
          Z = z + Math.cos(a) * q,
          p = this.at(FL(X), FL(Z));
        if (!this.isLand(FL(X), FL(Z)) || this.bAt(X, Z, 0.2) || (p && !nat(p.t) && p.t !== 'plot')) ok = 0;
      }
      if (ok) return a;
    }
    return a0;
  }
  c_chop(pl, x, z) {
    const p = this.at(x, z);
    if (!p || !p.t.startsWith('t_') || p.t === 't_apple' || !(this.s.tools.axe || this.s.tools.saw)) return;
    const l = (this.s.logs ||= []),
      r = +this.fallDir(x + 0.5, z + 0.5, pl.x, pl.z).toFixed(2),
      f = this.farmAt(x + 0.5, z + 0.5),
      e = { i: this.s.nid++, x: x + 0.5, z: z + 0.5, r, t: p.t, n: CUTS, ...(f ? { f } : {}) };
    l.push(e);
    if (l.length > MAXLOG) {
      // bardzo stare pnie trafiają od razu na stertę
      inc(this.s.mat, 'wood', l[0].n);
      l.shift();
    }
    inc(this.st, 'chop');
    p.was = p.t;
    p.t = 'stump';
    p.back = 260;
    this.tc(x, z);
    this.tx('s');
    this.say('fell', e.i, e.x, e.z, r, e.t);
  }
  c_log(pl, i) {
    const l = this.s.logs || [],
      e = l.find((q) => q.i === i);
    if (!e || !(this.s.tools.axe || this.s.tools.saw)) return;
    const [x, z] = this.logTip(e),
      n = e.n === 1 ? 2 : 1; // z ostatniego, najgrubszego kawałka jest więcej
    inc(this.s.mat, 'wood', n);
    inc(this.st, 'log');
    if (--e.n < 1) l.splice(l.indexOf(e), 1);
    this.tx('s');
    this.say('pop', x, 0.9, z, _t`+${n} drewno`);
    this.say('cut', x, z, e.r);
  }
  // środek kawałka, który teraz się odcina: od czubka w stronę pniaka
  logTip(e) {
    const q = 0.42 + (e.n - 0.5) * LEN;
    return [e.x + Math.sin(e.r) * q, e.z + Math.cos(e.r) * q];
  }
  // najbliższe miejsce pnia: wystarczy stanąć gdziekolwiek przy nim
  logNear(e, px, pz) {
    const dx = Math.sin(e.r),
      dz = Math.cos(e.r),
      q = clamp((px - e.x) * dx + (pz - e.z) * dz, 0.5, 0.42 + e.n * LEN);
    return [e.x + dx * q, e.z + dz * q];
  }
  scanLogs(c, px, pz) {
    for (const e of this.s.logs || []) {
      if (Math.abs(e.x - px) > 5 || Math.abs(e.z - pz) > 5 || this.fells?.some((q) => q.i === e.i)) continue;
      const [x, z] = this.logNear(e, px, pz);
      c(x, z, 0.35, this.mk('log', this.s.tools.saw ? _t('Potnij') : _t('Porąb'), ['log', e.i], { sub: _t`pień, zostało ${e.n}` }), 0.25);
    }
  }
  /* ---------- obraz ---------- */
  fellSeen(i, x, z, r, t) {
    // drzewo stoi, chwieje się i pada; pień leży dopiero, gdy uderzy o ziemię
    const G = model(t),
      j = (Math.abs(FL(x) * 7 + FL(z) * 13) % 9) / 9,
      P = new THREE.Group();
    G.rotation.y = j * 6;
    G.scale.setScalar(1 + j * 0.3);
    P.add(G);
    P.position.set(x, 0.12, z);
    this.root.add(P);
    (this.fells ||= []).push({ i, P, G, r, t, x, z, a: 0, h: 0, ax: new THREE.Vector3(Math.cos(r), 0, -Math.sin(r)), v: 0.3, hit: 0 });
    this.app.fx.burst(x, 0.4, z, 6, '#e2b98a', 1.4, 0.1);
  }
  cutSeen(x, z, r) {
    const fx = this.app.fx;
    fx.burst(x, 0.25, z, 7, '#e2b98a', 1.3, 0.09);
    for (const s of [-1, 1]) fx.add(x, 0.3, z, Math.cos(r) * s * 1.3, 2.2, -Math.sin(r) * s * 1.3, '#a9744a', 1, 0.26, 7);
  }
  leaves(q, k) {
    // chmura liści i gałązek wzdłuż korony
    const fx = this.app.fx,
      C = LEAF[kind(q.t)] || GREEN,
      dx = Math.sin(q.r),
      dz = Math.cos(q.r);
    for (let i = 0; i < k; i++) {
      const u = 0.8 + R() * 1.7,
        w = (R() - 0.5) * 1.5,
        s = (R() - 0.5) * 2.4;
      fx.add(
        q.x + dx * u + dz * w,
        0.25 + R() * 0.9,
        q.z + dz * u - dx * w,
        dz * s + (R() - 0.5),
        1 + R() * 1.8,
        -dx * s + (R() - 0.5),
        C[FL(R() * 3)],
        1.3 + R() * 1.1,
        0.1 + R() * 0.12,
        2.2,
      );
    }
    for (let i = 0; i < k / 4; i++) {
      const u = 0.7 + R() * 1.7;
      fx.add(q.x + dx * u, 0.3, q.z + dz * u, (R() - 0.5) * 2.4, 1.6 + R(), (R() - 0.5) * 2.4, '#8a5b3b', 1.4 + R() * 0.6, 0.09, 5);
    }
  }
  runLogs(dt) {
    const F = this.fells;
    if (F && F.length)
      for (const q of [...F]) {
        if (!q.hit) {
          // coraz szybciej, jak prawdziwe drzewo podcięte u dołu
          q.v += (0.25 + Math.sin(q.a) * 5.2) * dt;
          q.a = Math.min(Math.PI / 2, q.a + q.v * dt);
          if (R() < dt * 9 * q.a) this.leaves(q, 2);
          if (q.a >= Math.PI / 2 - 0.02) {
            q.hit = 1;
            this.leaves(q, 30);
            this.app.fx.burst(q.x + Math.sin(q.r) * 1.3, 0.1, q.z + Math.cos(q.r) * 1.3, 8, '#d9c9a5', 1.6, 0.16);
          }
        } else {
          q.h += dt;
          q.a = Math.PI / 2 - Math.abs(Math.sin(q.h * 9)) * 0.07 * Math.max(0, 1 - q.h * 2.2);
          const k = clamp(1 - q.h / 0.55);
          for (const m of q.G.children) if (m.material.name === 'lisc') m.scale.setScalar(Math.max(0.01, k));
          if (q.h > 0.6) {
            this.root.remove(q.P);
            F.splice(F.indexOf(q), 1);
            continue;
          }
        }
        q.P.quaternion.setFromAxisAngle(q.ax, q.a);
      }
    this.drawLogs();
  }
  drawLogs() {
    const V = (this.LV ||= new Map()),
      l = this.s.logs || [];
    if (!l.length && !V.size) return;
    for (const e of l) {
      const sig = e.n + e.t + e.r,
        v = V.get(e.i);
      if (v && v.sig === sig) continue;
      if (this.fells?.some((q) => q.i === e.i)) continue;
      if (v) this.dropLogView(e.i, v);
      const k = new Kit(e.i),
        c = BARK[kind(e.t)] || '#8a5b3b',
        G = new THREE.Group();
      for (let i = 0; i < e.n; i++) {
        const a = 0.17 - i * 0.014;
        k.g.cyl(0, 0.17, 0.42 + i * LEN, a, a - 0.012, LEN - 0.03, c, 7, { rx: Math.PI / 2 });
        if (i && i < 4)
          k.g.box((i % 2 ? 1 : -1) * 0.2, 0.2, 0.42 + (i + 0.4) * LEN, 0.26, 0.07, 0.07, c, { rz: i % 2 ? 0.5 : -0.5, ch: 0 });
      }
      const z = 0.42 + e.n * LEN - 0.03,
        q = 0.15 - (e.n - 1) * 0.014;
      k.g.cyl(0, 0.17, z, q, q, 0.02, '#e2b98a', 7, { rx: Math.PI / 2 });
      k.build(G);
      G.position.set(e.x, 0, e.z);
      G.rotation.y = e.r;
      this.root.add(G);
      V.set(e.i, { G, sig });
    }
    if (V.size > l.length || this.logN !== l.length) {
      this.logN = l.length;
      const has = new Set(l.map((e) => e.i));
      for (const [i, v] of V) if (!has.has(i)) this.dropLogView(i, v);
    }
  }
  dropLogView(i, v) {
    this.root.remove(v.G);
    v.G.traverse((o) => o.geometry && o.geometry.dispose());
    this.LV.delete(i);
  }
  keepLogs(at) {
    return (this.s.logs || []).filter((e) => !e.f && e.x <= XB && at(e.x, e.z));
  }
}
