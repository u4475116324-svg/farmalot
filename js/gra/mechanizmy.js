// Mechanizmy: taśmy, ramiona, młyn; statek handlowy i palety.
// Metody trafiają do klasy Game (patrz game.js).
// Świat gry. Gospodarz (albo gra solo) liczy wszystko; goście wysyłają polecenia i dostają wyniki.
import * as THREE from 'three';
import * as K from '../grafika/models.js';
import { bulk } from './magazyn.js';
import { heap } from '../grafika/vehicles.js';
import { Geo, SEA, clamp, lerp, smooth, turnTo } from '../grafika/engine.js';
import { PARTS, Batch, model, cargo } from '../dane/parts.js';
import { GOODS, worth } from '../dane/data.js';
import { R, V3, key, DIR, SPOTS, inc } from './wspolne.js';
import { EL } from './instalacje.js';
import { _t } from '../jezyk/t.js';

const REST = [-Math.PI / 2, 1.5, 3.1]; // dźwig statku w podróży: złożony, wzdłuż pokładu, hak podniesiony
export class Machines {
  /* ================= mechanizmy ================= */
  spawn(p, x, z) {
    const O = new THREE.Group(),
      q = { p, x, z, O, k: 0 };
    O.position.set(x + 0.5, 0, z + 0.5);
    this.root.add(O);
    this.live.add(q);
    const fx = this.app.fx;
    if (PARTS[p.t].need) {
      q.led = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), new THREE.MeshBasicMaterial({ color: '#e5342f' }));
      q.led.position.set(
        p.t === 'sprinkler' ? 0.2 : 0.34,
        p.t === 'mill' ? 1.18 : 0.28,
        p.t === 'sprinkler' ? 0.12 : p.t === 'mill' ? 0.34 : -0.3,
      );
      O.add(q.led);
    }
    if (p.t === 'turbine') {
      const b = K.rotor();
      b.position.set(0, 2.55, 0.28);
      O.rotation.y = 0.6;
      O.add(b);
      q.tick = (dt) => {
        b.rotation.z -= dt * (0.25 + 3.6 * (this.wnd ?? 0.6)); // kręci się tak, jak wieje
      };
    }
    if (p.t === 'sprinkler') {
      const h = K.sprayHead();
      h.position.y = 0.46;
      O.add(h);
      q.tick = (dt, t, on) => {
        if (!on) return;
        h.rotation.y += dt * 4 * q.u;
        q.k += dt;
        if (q.k > 0.5) {
          q.k = 0;
          const far = q.u >= 0.7 ? 2 : 1; // słabe ciśnienie sięga tylko o kratkę
          for (let i = -far; i <= far; i++)
            for (let j = -far; j <= far; j++) {
              const w = this.find(q.x + i, q.z + j, 'plot');
              if (w) {
                if (w.w <= 0) this.dirty = true;
                w.w = Math.max(w.w, 4);
              }
            }
        }
        for (const s of [-1, 1])
          if (R() < dt * 30) {
            const a = h.rotation.y + (s > 0 ? 0 : Math.PI),
              v = (1.6 + R() * 1.4) * (0.35 + 0.65 * q.u);
            fx.add(
              q.x + 0.5 + Math.cos(a) * 0.32,
              0.58,
              q.z + 0.5 - Math.sin(a) * 0.32,
              Math.cos(a) * v,
              1.8,
              -Math.sin(a) * v,
              '#8fd8ee',
              0.85,
              0.075,
              4.4,
            );
          }
      };
    }
    if (p.t === 'aku' || p.t === 'zbiornik') {
      // pasek zapasu: rośnie i zmienia kolor
      const w = p.t === 'zbiornik',
        max = EL[p.t][w ? 'tank' : 'bat'],
        m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.02), new THREE.MeshBasicMaterial({ color: w ? '#4fc3f0' : '#5fe07a' }));
      O.add(m);
      q.tick = () => {
        const v = clamp((p.e || 0) / max);
        if (w) {
          m.scale.set(0.12, Math.max(0.02, v * 0.62), 1);
          m.position.set(0, 0.72 + v * 0.31, 0.41);
        } else {
          m.scale.set(Math.max(0.02, v * 0.5), 0.2, 1);
          m.position.set(-0.25 + v * 0.25, 0.36, 0.29);
          m.material.color.set(v > 0.5 ? '#5fe07a' : v > 0.2 ? '#ffb347' : '#e5342f');
        }
      };
    }
    if (p.t === 'pompa') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.08), new THREE.MeshBasicMaterial({ color: '#4a5257' }));
      m.position.set(-0.14, 0.61, 0);
      O.add(m);
      q.tick = (dt, t, on) => {
        if (on) m.rotation.y += dt * 9 * q.u;
      };
    }
    if (p.t === 'gate') {
      const w = 0.76,
        l = new THREE.Group(),
        e = new Geo(3);
      for (const y of [0.18, 0.46]) e.box(w / 2, y, 0, w, 0.11, 0.07, '#f2b92c');
      e.box(w / 2, 0.32, 0, w, 0.09, 0.06, '#f2b92c', { rz: 0.35 });
      l.add(e.mesh());
      l.position.set(-w / 2, 0.02, 0);
      O.add(l);
      q.tick = (dt) => {
        O.rotation.y = (p.x * Math.PI) / 2;
        let near = 0;
        for (const c of this.people) if (Math.hypot(c.G.position.x - q.x - 0.5, c.G.position.z - q.z - 0.5) < 1.25) near = 1;
        l.rotation.y = lerp(l.rotation.y, near ? -1.5 : 0, Math.min(1, dt * 9));
      };
    }
    if (p.t === 'brama') {
      const lv = [-1, 1].map((s) => {
        const l = new THREE.Group(),
          e = new Geo(3),
          w = 1.3;
        for (const y of [0.16, 0.42, 0.68]) e.box((-s * w) / 2, y, 0, w, 0.11, 0.07, '#d9ab77');
        e.box((-s * w) / 2, 0.42, 0.02, 1.32, 0.09, 0.05, '#c99762', { rz: s * 0.38 });
        l.add(e.mesh());
        l.position.set(s * 1.36, 0.02, 0);
        O.add(l);
        return [l, s];
      });
      q.tick = (dt) => {
        O.rotation.y = (p.r * Math.PI) / 2;
        let near = 0;
        for (const c of this.people) {
          const d = Math.hypot(c.G.position.x - q.x - 0.5, c.G.position.z - q.z - 0.5);
          if (d < (c.sit ? 4.2 : 2)) near = 1;
        }
        for (const [l, s] of lv) l.rotation.y = lerp(l.rotation.y, near ? s * 1.65 : 0, Math.min(1, dt * 7));
      };
    }
    if (p.t === 'mill')
      q.tick = (dt, t, on) => {
        p.q ||= [];
        if (on && p.q.length && !p.out) {
          q.k += dt * q.u;
          if (R() < dt * 6) fx.add(q.x + 0.76, 1.55, q.z + 0.3, 0.1, 0.6, 0, '#f3f0ec', 1.4, 0.1, -0.05, 1.8);
          if (q.k > 3.2) {
            q.k = 0;
            p.out = { k: p.q.shift().k, m: 1 };
          }
        }
        if (p.out && this.give(q.x + DIR[p.r][0], q.z + DIR[p.r][1], p.out, p.r)) p.out = null;
      };
    if (p.t === 'arm') this.armTick(q);
    return q;
  }
  armTick(q) {
    const { p, O } = q,
      A = K.arm(),
      S = 0.6;
    A.scale.setScalar(S);
    A.position.y = 0.06;
    O.add(A);
    const hold = model('crate', false);
    hold.scale.setScalar(0.7);
    hold.visible = false;
    this.root.add(hold);
    let tgt = null,
      u = 0,
      it = null;
    const cx = q.x + 0.5,
      cz = q.z + 0.5;
    const ang = (dx, dz) => ({ a: Math.atan2(-dz, dx), r: Math.max(0.55, Math.hypot(dx, dz)) / S }),
      rest = () => ({ ...ang(DIR[p.r][0] * 0.8, DIR[p.r][1] * 0.8), y: 1.75 });
    let cur = rest();
    const aim = (n, e) => {
      const c = { a: turnTo(cur.a, n.a, e), r: lerp(cur.r, n.r, e), y: lerp(cur.y, n.y, e) };
      A.reach(c.a, c.r, c.y);
      return c;
    };
    q.gone = () => this.root.remove(hold);
    q.tick = (dt, t, on) => {
      const F = [q.x + DIR[p.r][0], q.z + DIR[p.r][1]];
      if (u === 0) {
        cur = aim(rest(), dt * 5);
        if (!on) return;
        q.k += dt * q.u;
        if (q.k < 0.3) return;
        q.k = 0;
        for (let i = -1; i <= 1 && !tgt; i++)
          for (let j = -1; j <= 1; j++) {
            if ((q.x + i === F[0] && q.z + j === F[1]) || (!i && !j)) continue;
            const w = this.find(q.x + i, q.z + j, 'plot');
            if (w && w.c && w.g >= 1) {
              tgt = { i, j, w };
              break;
            }
          }
        if (tgt && this.accepts(F[0], F[1], p.r)) u = 0.001;
        else tgt = null;
        return;
      }
      if (on) u += dt * q.u;
      const P = { ...ang(tgt.i, tgt.j), y: 1.0 },
        D = { ...ang(DIR[p.r][0], DIR[p.r][1]), y: 1.35 },
        up = (v) => ({ ...v, y: 1.9 });
      if (u < 0.6) cur = aim(up(P), dt * 8);
      else if (u < 1) cur = aim(P, dt * 10);
      else if (!it) {
        const w = tgt.w;
        if (w.c && w.g >= 1) {
          it = { k: w.c };
          w.g = 0;
          this.cropT = 0;
          if (this.auth) {
            w.q = Math.max(0.1, w.q - 0.06);
            this.withF(this.farmAt(q.x, q.z), () => {
              if (this.s.seeds[w.c] > 0) inc(this.s.seeds, w.c, -1);
              else if (R() < 0.35) w.c = null;
            });
            this.tc(q.x + tgt.i, q.z + tgt.j);
            this.tx('s');
          }
        } else {
          u = 0;
          tgt = null;
        }
      } else if (u < 1.4) cur = aim(up(P), dt * 8);
      else if (u < 2.1) cur = aim(up(D), dt * 7);
      else if (u < 2.5) cur = aim(D, dt * 10);
      else if (this.give(F[0], F[1], it, p.r)) {
        it = null;
        u = 0;
        tgt = null;
        if (this.auth) inc(this.st, 'auto');
      } else cur = aim(D, dt * 10);
      hold.visible = !!it;
      if (it) hold.position.set(cx + Math.cos(cur.a) * cur.r * S, 0.06 + (cur.y - 0.5) * S - 0.12, cz - Math.sin(cur.a) * cur.r * S);
    };
  }
  accepts(x, z, from) {
    if (this.sale.has(key(x, z))) return true;
    if (this.find(x, z, 'chest')) return bulk(this.at(x, z).st) < 120;
    const b = this.find(x, z, 'belt');
    if (b) return !b.i && (b.r + 2) % 4 !== from;
    const m = this.find(x, z, 'mill');
    return !!m && (m.q || []).length < 3 && (m.r + 2) % 4 !== from;
  }
  give(x, z, it, from) {
    if (!this.accepts(x, z, from)) return false;
    if (this.sale.has(key(x, z))) {
      if (this.auth) {
        const v = worth(it.k + (it.m ? '*' : ''));
        this.withF(this.farmAt(x, z), () => {
          this.s.coins += v;
          inc(this.st, 'belt');
        });
        this.tx('s', 'd');
        this.say('pop', x + 0.5, 2.3, z + 0.5, '+' + v);
      }
      return true;
    }
    if (this.find(x, z, 'chest')) return this.chestPut(x, z, it);
    const b = this.find(x, z, 'belt');
    if (b) {
      b.i = it;
      b.p = 0;
      b.f = from;
      return true;
    }
    const m = this.find(x, z, 'mill');
    if (it.m) return false;
    (m.q ||= []).push(it);
    return true;
  }
  runBelts(dt) {
    const cr = [],
      fi = [],
      cl = [],
      off = (this.t * 0.9) % 0.5;
    for (const { x, z, p } of this.belts) {
      const d = DIR[p.r],
        X = x + 0.5,
        Z = z + 0.5;
      for (const o of [-0.5, 0]) {
        const e = o + off;
        if (Math.abs(e) < 0.44) cl.push({ x: X + d[0] * e, y: 0.242, z: Z + d[1] * e, r: (p.r * Math.PI) / 2 });
      }
      if (!p.i) continue;
      p.p = Math.min(1, (p.p || 0) + dt * 0.95);
      if (p.p >= 1 && this.give(x + d[0], z + d[1], p.i, p.r)) {
        p.i = null;
        continue;
      }
      const f = DIR[p.f ?? p.r],
        a = p.p < 0.5 ? p.p - 0.5 : 0,
        b = p.p >= 0.5 ? p.p - 0.5 : 0,
        q = { x: X + f[0] * a + d[0] * b, y: 0.25, z: Z + f[1] * a + d[1] * b, r: (p.r * Math.PI) / 2 };
      cr.push({ ...q, c: p.i.m ? '#8fd3cf' : '#c98f5a' });
      fi.push({ ...q, c: p.i.m ? '#fff4e6' : (GOODS[p.i.k] || GOODS.egg).c });
    }
    const S = (id, a) => {
      this.B2 ||= {};
      if (!this.B2[id]) {
        if (!a.length) return;
        this.B2[id] = new Batch(this.root, id, id !== 'cleat');
      }
      this.B2[id].set(a);
    };
    S('crate', cr);
    S('fill', fi);
    S('cleat', cl);
  }
  /* ================= statek i palety ================= */
  spots() {
    return SPOTS.map((_, i) => i).filter((i) => !this.s.pal.some((p) => p.i === i));
  }
  syncPals() {
    for (const [i, G] of this.pals)
      if (!this.s.pal.some((p) => p.i === i && p.t === G.t)) {
        this.root.remove(G);
        this.pals.delete(i);
      }
    for (const p of this.s.pal)
      if (!this.pals.has(p.i) && SPOTS[p.i]) {
        const G = cargo(p);
        G.t = p.t;
        G.position.set(SPOTS[p.i][0] + 0.5, 0, SPOTS[p.i][1] + 0.5);
        this.root.add(G);
        this.pals.set(p.i, G);
      }
  }
  initShip() {
    const S = (this.ship = { G: K.ship(), st: 'away', t: 0, q: [], x: 21.75 });
    this.root.add(S.G);
    {
      // plony wsypane do ładowni
      const h = heap('#e3b85c');
      h.position.set(0, 0.93, 1.1);
      h.visible = false;
      S.G.add(h);
      S.G.cargo = (n, c) => {
        h.visible = n > 0;
        if (n <= 0) return;
        h.paint(c);
        h.scale.set(0.5 + 0.75 * n, 0.4 + 0.9 * n, 0.6 + 1.3 * n);
      };
    }
    S.G.position.set(S.x, SEA, -70);
    S.G.hook(...REST);
    if (this.s.order || this.s.blk) {
      S.st = 'in';
      S.t = this.s.first ? 0.3 : 0;
      S.q = this.s.order || [];
      this.s.first = 0;
    }
    if (this.s.sh) {
      Object.assign(S, { st: this.s.sh[0], t: this.s.sh[1] });
      S.q = this.s.order || [];
    }
    this.load();
  }
  load() {
    const S = this.ship;
    for (const c of S.c || []) this.root.remove(c.G);
    S.now = null;
    S.c = (S.q || []).map((p, i) => {
      const G = cargo(p);
      this.root.add(G);
      return { p, G, o: [i % 2 ? 0.62 : -0.62, 0.95, 0.1 + (i >> 1) * 1.1] };
    });
  }
  get canOrder() {
    return !this.ship.next && (this.ship.st === 'away' || this.ship.st === 'out');
  }
  runShip(dt) {
    const S = this.ship,
      G = S.G,
      z0 = -70,
      dock = 0.2;
    S.t += dt / (S.st === 'in' ? 13 : S.st === 'out' ? 12 : 1);
    if (S.st === 'away') {
      G.visible = false;
      G.cargo(0);
      S.ld = S.bm = 0;
      if (S.next || (this.auth && this.s.blk)) {
        S.q = S.next || [];
        S.next = null;
        S.st = 'in';
        S.t = 0;
        this.load();
        this.tx('h');
      }
      return;
    }
    G.visible = true;
    const bob = Math.sin(this.t * 1.1) * 0.035;
    let z = dock;
    if (S.st === 'in') {
      const e = 1 - Math.pow(1 - clamp(S.t), 2.4);
      z = lerp(z0, dock, e);
      if (S.t >= 1) {
        S.st = 'dock';
        S.t = 0;
        S.u = 0;
        this.app.toast(_t('Statek dobił do nabrzeża.'));
      }
    }
    if (S.st === 'out') {
      const e = Math.pow(clamp(S.t), 2);
      z = lerp(dock, 76, e);
      if (S.t >= 1) S.st = 'away';
    }
    G.position.set(S.x, SEA + bob, z);
    if (S.st !== 'dock')
      for (let i = 0; i < 2; i++)
        if (R() < dt * 22)
          this.app.fx.add(S.x + (R() - 0.5) * 2.4, SEA + 0.04, z - 4 + R(), (R() - 0.5) * 0.6, 0.15, -0.4, '#ffffff', 1.3, 0.2, 0.2, 0.9);
    if (R() < dt * 5) this.app.fx.add(S.x + 0.35, SEA + 3.3, z - 3.25, 0.2, 0.7, -0.15, '#efece8', 2, 0.16, -0.05, 2);
    const mx = S.x,
      mz = z - 1.45,
      deck = (o) => V3(S.x + o[0], SEA + bob + o[1], z + o[2]);
    for (const c of S.c) if (!c.done && c !== S.now) c.G.position.copy(deck(c.o));
    if (S.st !== 'dock') {
      S.last = null;
      G.hook(...REST);
      return;
    }
    if (!S.now) {
      const c = S.c.find((q) => !q.done),
        f = this.spots();
      if (!c && S.last) {
        // po rozładunku dźwig się składa, dopiero potem statek rusza
        S.fo = (S.fo || 0) + dt / 2.2;
        const k = smooth(clamp(S.fo)),
          w = S.last;
        G.hook(turnTo(w.a, REST[0], k), lerp(w.r, REST[1], k), lerp(w.y - SEA + 1.05, REST[2], Math.min(1, k * 1.8)));
        if (S.fo < 1) return;
        S.last = null;
      }
      if (!c && this.loadBulk(dt)) return;
      if (!c) {
        S.st = 'out';
        S.ld = 0;
        S.fo = 0;
        S.t = 0;
        if (this.auth) {
          this.s.order = null;
          this.tx('s', 'h');
        }
        return;
      }
      if (!f.length) {
        if (!S.last) G.hook(...REST);
        return;
      }
      S.now = c;
      c.spot = f[0];
      S.u = 0;
    }
    const c = S.now,
      [sx, sz] = SPOTS[c.spot],
      A = deck(c.o),
      E = V3(sx + 0.5, 0, sz + 0.5);
    S.u += dt / 2.6;
    const u = S.u,
      P = (v) => ({ a: Math.atan2(-(v.z - mz), v.x - mx), r: Math.hypot(v.x - mx, v.z - mz), y: v.y }),
      a = P(A),
      e = P(E),
      T = u < 0.3 ? 0 : smooth((u - 0.3) / 0.45),
      lift = 1.5 * (u < 0.3 ? smooth((u - 0.15) / 0.15) : u < 0.75 ? 1 : 1 - smooth((u - 0.75) / 0.25));
    let q = { a: turnTo(a.a, e.a, T), r: lerp(a.r, e.r, T), y: lerp(a.y, e.y, T) + lift };
    if (u < 0.15) {
      const w = S.last || { a: REST[0], r: REST[1], y: REST[2] + SEA - 1.05 },
        k = smooth(u / 0.15);
      q = { a: turnTo(w.a, a.a, k), r: lerp(w.r, a.r, k), y: lerp(w.y, a.y, k) };
    } else c.G.position.set(mx + Math.cos(q.a) * q.r, q.y, mz - Math.sin(q.a) * q.r);
    G.hook(q.a, q.r, q.y - SEA + 1.05);
    if (u >= 1) {
      c.done = 1;
      this.root.remove(c.G);
      S.last = { a: q.a, r: q.r, y: q.y + 0.6 };
      S.now = null;
      if (this.auth) {
        if (!c.p.f || (this.docks.has(c.p.f) && !this.docks.get(c.p.f).out)) this.s.pal.push({ ...c.p, i: c.spot });
        this.s.order = S.c.filter((w) => !w.done).map((w) => w.p);
        this.tx('p', 's');
      }
      this.app.fx.burst(E.x, 0.05, E.z, 6, '#efe6d3', 1, 0.1);
    }
  }
}
