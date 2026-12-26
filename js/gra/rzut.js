// Celowanie i rzut lassem albo siecią. Pierwsze naciśnięcie przygotowuje rzut, drugie rzuca.
// this.tg to cel gracza: { k, x, z } jako przesunięcie od gracza. Trafienie liczy gospodarz w chwili, gdy lina spadnie na ziemię.
import * as THREE from 'three';
import { KINDS } from '../dane/data.js';
import { look } from '../genetyka/genes.js';
import { GIRTH, inc } from './wspolne.js';
import { WAY, XB } from './wild.js';

export const RZUT = {
  lasso: { n: 'lasso', far: 8.5, r: 1.15 },
  net: { n: 'sieć', far: 7, r: 1.35 },
};
const R = Math.random,
  czas = (d) => 0.32 + d * 0.045, // lot liny w sekundach
  wide = (a) => GIRTH[a.k] * look(a.k, a.d).size * 0.7;
let ringG = null,
  dotG = null;

export class Throwing {
  /* ---------- gracz: celowanie ---------- */
  prep(k, a) {
    const m = this.me.G.position,
      g = a && this.AV.get(a.i)?.G.position,
      h = this.mount();
    this.sel1 = null;
    this.tg = {
      k,
      x: g ? g.x - m.x : Math.sin(this.look) * 4,
      z: g ? g.z - m.z : Math.cos(this.look) * 4,
      go: h ? [this.lvx || 0, this.lvz || 0] : null, // wierzchowiec biegnie dalej, gdy celujesz
    };
    this.tg.t = 0;
    this.reach();
  }
  reach() {
    const T = this.tg,
      d = Math.hypot(T.x, T.z),
      far = RZUT[T.k].far;
    if (d > far) {
      T.x *= far / d;
      T.z *= far / d;
    }
  }
  aimBy(x, z, dt) {
    // gałka przesuwa celownik; im dalej wychylona, tym szybciej
    const m = Math.hypot(x, z);
    if (m < 0.12) return;
    const v = 1.5 + 6.5 * m;
    this.tg.x += x * v * dt;
    this.tg.z += z * v * dt;
    this.reach();
  }
  aimAt(x, z) {
    const m = this.me.G.position;
    this.tg.x = x - m.x;
    this.tg.z = z - m.z;
    this.reach();
  }
  throwNow() {
    const T = this.tg,
      m = this.me.G.position;
    if (!T) return;
    if ((this.stm ?? 1) < 0.07) return this.app.toast('Złap oddech, brakuje ci sił na rzut.');
    this.stm = Math.max(0.01, (this.stm ?? 1) - 0.05);
    this.tg = null;
    this.send('throw', T.k, +(m.x + T.x).toFixed(2), +(m.z + T.z).toFixed(2));
  }
  aimStep(dt) {
    const T = this.tg,
      m = this.me.G.position;
    if (T && (m.x < XB || this.held() || this.drv() || this.spent || this.tpq || !(this.v.tools[T.k] > 0))) this.tg = null;
    if (!this.tg) {
      if (Math.hypot(this.vx || 0, this.vz || 0) > 0.3) {
        this.lvx = this.vx;
        this.lvz = this.vz;
      } else this.lvx = this.lvz = 0;
      return;
    }
    if (T.go && !this.vx && !this.vz) {
      const k = Math.exp(-dt * 0.3);
      T.go[0] *= k;
      T.go[1] *= k;
      this.vx = T.go[0];
      this.vz = T.go[1];
    }
    if ((T.t += dt) > 15) this.tg = null; // zapomniane celowanie samo się wyłącza
    this.reach();
  }
  // czy cel zostanie trafiony, jeśli zwierzę nie zmieni kierunku
  aimed() {
    const T = this.tg,
      m = this.me.G.position,
      X = m.x + T.x,
      Z = m.z + T.z,
      t = czas(Math.hypot(T.x, T.z));
    for (const a of this.s.ani) {
      if (!a.wild || (T.k === 'lasso' && !KINDS[a.k].big)) continue;
      const w = this.pace?.get(a.i);
      if (w && Math.hypot(w[0] + w[2] * t - X, w[1] + w[3] * t - Z) < RZUT[T.k].r + wide(a)) return a;
    }
    return null;
  }
  viewAim(dt) {
    if (!this.xG) {
      this.pace = null;
      if (this.aimG) this.aimG.visible = false;
      return;
    }
    const P = (this.pace ||= new Map()),
      T = this.tg,
      m = this.me.G.position;
    for (const a of this.s.ani) {
      // szybkość widoczna u każdego gracza tak samo, także u gości
      const g = a.wild && this.AV.get(a.i)?.G.position;
      if (!g) continue;
      const w = P.get(a.i),
        q = Math.min(1, dt * 7);
      if (!w) P.set(a.i, [g.x, g.z, 0, 0]);
      else if (dt > 0) {
        w[2] += ((g.x - w[0]) / dt - w[2]) * q;
        w[3] += ((g.z - w[1]) / dt - w[3]) * q;
        w[0] = g.x;
        w[1] = g.z;
      }
    }
    if (!this.aimG) {
      ringG ||= new THREE.RingGeometry(0.86, 1, 36).rotateX(-Math.PI / 2);
      dotG ||= new THREE.CircleGeometry(0.09, 10).rotateX(-Math.PI / 2);
      const M = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.92, depthTest: false }),
        G = (this.aimG = new THREE.Group());
      G.M = M;
      G.ring = new THREE.Mesh(ringG, M);
      G.mid = new THREE.Mesh(dotG, M);
      G.dots = [...Array(9)].map(() => new THREE.Mesh(dotG, M));
      G.loop = new THREE.Mesh(
        new THREE.TorusGeometry(0.5, 0.035, 4, 18).rotateX(Math.PI / 2),
        new THREE.MeshLambertMaterial({ color: '#e0c078' }),
      );
      G.add(G.ring, G.mid, ...G.dots, G.loop);
      for (const o of [G.ring, G.mid, ...G.dots]) o.renderOrder = 20;
      this.root.add(G);
    }
    const G = this.aimG;
    G.visible = !!T;
    if (!T) return;
    const X = m.x + T.x,
      Z = m.z + T.z,
      r = RZUT[T.k].r,
      ok = this.aimed();
    G.M.color.set(ok ? '#7dff8a' : '#ffffff');
    G.ring.position.set(X, 0.07, Z);
    G.ring.scale.setScalar(r * (1 + Math.sin(this.t * 6) * 0.03));
    G.mid.position.set(X, 0.07, Z);
    G.dots.forEach((o, i) => {
      const k = (i + 1) / 10,
        d = Math.hypot(T.x, T.z);
      o.position.set(m.x + T.x * k, m.y + 1.3 * (1 - k) + Math.sin(Math.PI * k) * d * 0.16, m.z + T.z * k);
    });
    G.loop.visible = T.k === 'lasso';
    const h = m.y + (this.me.sit ? 2.9 : 2.05);
    G.loop.position.set(m.x + Math.sin(this.t * 9) * 0.22, h, m.z + Math.cos(this.t * 9) * 0.22);
    G.loop.rotation.z = Math.sin(this.t * 9) * 0.25;
    this.look = Math.atan2(T.x, T.z);
  }
  /* ---------- gospodarz: lot i trafienie ---------- */
  c_throw(pl, k, x, z) {
    const D = RZUT[k];
    if (!D || !(this.s.tools[k] > 0) || pl.x < XB || !Number.isFinite(x) || !Number.isFinite(z)) return;
    const d = Math.hypot(x - pl.x, z - pl.z);
    if (d > D.far + 1.5) return;
    const u = R() * 6.28,
      s = d * 0.045 * R() * (this.boost(pl.id).luck ? 0.4 : 1); // im dalej, tym mniej dokładnie
    x += Math.sin(u) * s;
    z += Math.cos(u) * s;
    const t = czas(d);
    (this.fly ||= []).push({ k, id: pl.id, f: this.cf || 0, x, z, t });
    this.say('thr', k, +pl.x.toFixed(1), +pl.z.toFixed(1), +x.toFixed(1), +z.toFixed(1), +t.toFixed(2));
  }
  runFly(dt) {
    const l = this.fly;
    if (!l || !l.length) return;
    for (let i = l.length; i--;) {
      l[i].t -= dt;
      if (l[i].t > 0) continue;
      const [q] = l.splice(i, 1);
      if (this.s.ex) this.withF(q.f, () => this.landed(q));
    }
  }
  landed({ k, id, x, z }) {
    const D = RZUT[k],
      luck = this.boost(id).luck ? 0.3 : 0,
      far = (a) => Math.hypot(a.x - x, a.z - z) - wide(a),
      near = this.s.ani.filter((a) => a.wild && !a.tt && !(a.nt > 0) && !(a.ls || []).includes(id)).sort((a, b) => far(a) - far(b)),
      a = near.find((q) => k === 'net' || KINDS[q.k].big);
    if (!(this.s.tools[k] > 0)) return;
    if (a && far(a) < D.r + luck) {
      a.run = 0;
      if (k === 'lasso') {
        a.ls = [...(a.ls || []), id];
        a.vx = a.vz = 0;
      } else {
        inc(this.s.tools, 'net', -1);
        a.nt = 16 / (0.6 + WAY[a.k].m * 0.55);
        a.v = 0;
        delete a.ls;
      }
      inc(this.st, k);
      this.say('pop', a.x, 1.6, a.z, 'trafione!');
      this.tx('a', 's');
      return;
    }
    this.say('pop', x, 0.8, z, 'pudło');
    for (const q of near)
      if (far(q) < 4 && !q.ls) {
        q.run = 1.6;
        this.flee(q, { x, z });
      }
    if (k === 'lasso' && near[0] && far(near[0]) < D.r) this.say('to', id, 'Na małe zwierzęta lasso jest za duże. Użyj sieci.');
    if (k === 'net' && R() < 0.35) {
      inc(this.s.tools, 'net', -1);
      this.say('to', id, 'Sieć się podarła.');
    }
    this.tx('s');
  }
}
