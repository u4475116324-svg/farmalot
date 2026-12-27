// Celowanie i rzut lassem albo siecią. Pierwsze naciśnięcie przygotowuje rzut, drugie rzuca.
// this.tg to cel gracza: { k, x, z } jako przesunięcie od gracza. Trafienie liczy gospodarz w chwili, gdy lina spadnie na ziemię.
import * as THREE from 'three';
import { KINDS } from '../dane/data.js';
import { look } from '../genetyka/genes.js';
import { Lasso } from '../grafika/linka.js';
import { FL, GIRTH, inc } from './wspolne.js';
import { WAY, XB } from './wild.js';
import { _t } from '../jezyk/t.js';

export const RZUT = {
  lasso: { n: 'lasso', far: 9.5, r: 1.25 },
  net: { n: _t('sieć'), far: 7, r: 1.35 },
};
const R = Math.random,
  czas = (d) => 0.28 + d * 0.036, // lot liny w sekundach
  wide = (a) => GIRTH[a.k] * look(a.k, a.d).size * 0.7;
const NECK = { horse: 1.02, pony: 0.78, cow: 0.86, cowred: 0.86, alpaca: 0.95, sheep: 0.6, goat: 0.62, pig: 0.5 };
export const wprawa = (n) => Math.min(5, FL(Math.sqrt(n || 0))); // 1, 4, 9, 16 i 25 złapań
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
      a: a ? a.i : 0,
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
    if ((this.stm ?? 1) < 0.07) return this.app.toast(_t('Złap oddech, brakuje ci sił na rzut.'));
    if (this.reeling() > 0) return this.app.toast(_t('Najpierw zwiń linę.'));
    this.rlT = this.t + czas(Math.hypot(T.x, T.z)) + 0.4;
    this.stm = Math.max(0.01, (this.stm ?? 1) - 0.05);
    this.tg = null;
    this.send('throw', T.k, +(m.x + T.x).toFixed(2), +(m.z + T.z).toFixed(2));
  }
  reeling() {
    return Math.max(0, (this.rlT || 0) - this.t);
  }
  looped() {
    // zwierzę, które ma na szyi moją luźną pętlę
    return this.s.ani.find((a) => a.lo === this.myId);
  }
  aimStep(dt) {
    const T = this.tg,
      m = this.me.G.position,
      lo = this.looped();
    if (lo) {
      // odbiegając od zwierzęcia, sam zaciągasz pętlę
      const g = this.AV.get(lo.i)?.G.position || lo,
        d = Math.hypot(m.x - g.x, m.z - g.z) || 1,
        away = ((this.vx || 0) * (m.x - g.x) + (this.vz || 0) * (m.z - g.z)) / d;
      this.ci = away > 1.6 ? (this.ci || 0) + dt : 0;
      if (this.ci > 0.16) {
        this.ci = -9;
        this.send('cinch', lo.i);
      }
    } else this.ci = 0;
    if (T && (m.x < XB || this.held() || this.drv() || this.spent || this.tpq || !(this.v.tools[T.k] > 0))) this.tg = null;
    if (!this.tg) {
      if (Math.hypot(this.vx || 0, this.vz || 0) > 0.3) {
        this.lvx = this.vx;
        this.lvz = this.vz;
      } else this.lvx = this.lvz = 0;
      return;
    }
    if (T.go && !this.vx && !this.vz) {
      // w siodle: wierzchowiec sam goni zwierzę, na które celujesz, i trzyma odstęp do rzutu
      const a = this.nearAim() || (T.a && this.ani(T.a)),
        g = a && a.wild && this.AV.get(a.i)?.G.position,
        d = g ? Math.hypot(g.x - m.x, g.z - m.z) : 0;
      if (g && d < 16) {
        T.a = a.i;
        const w = this.pace?.get(a.i) || [0, 0, 0, 0],
          v = d > 5.5 ? 4.7 : d > 3.5 ? Math.min(4.7, Math.hypot(w[2], w[3]) * 0.7) : 0,
          q = Math.min(1, dt * 5);
        T.go[0] += (((g.x - m.x) / d) * v - T.go[0]) * q;
        T.go[1] += (((g.z - m.z) / d) * v - T.go[1]) * q;
      } else {
        const k = Math.exp(-dt * 0.3);
        T.go[0] *= k;
        T.go[1] *= k;
      }
      if (Math.hypot(...T.go) > 0.2) [this.vx, this.vz] = T.go;
    }
    {
      // celownik blisko zwierzęcia płynie razem z nim, kciuk tylko poprawia
      const a = this.nearAim(),
        w = a && this.pace.get(a.i),
        dx = m.x - (T.px ?? m.x),
        dz = m.z - (T.pz ?? m.z);
      if (w) {
        T.x += w[2] * dt * 0.92 - dx;
        T.z += w[3] * dt * 0.92 - dz;
      }
      T.px = m.x;
      T.pz = m.z;
    }
    if ((T.t += dt) > 15) this.tg = null; // zapomniane celowanie samo się wyłącza
    this.reach();
  }
  // czy cel zostanie trafiony, jeśli zwierzę nie zmieni kierunku
  aimed(more = 0) {
    const T = this.tg,
      m = this.me.G.position,
      X = m.x + T.x,
      Z = m.z + T.z,
      t = czas(Math.hypot(T.x, T.z));
    for (const a of this.s.ani) {
      if (!a.wild || (T.k === 'lasso' && !KINDS[a.k].big)) continue;
      const w = this.pace?.get(a.i);
      if (w && Math.hypot(w[0] + w[2] * t - X, w[1] + w[3] * t - Z) < RZUT[T.k].r + wide(a) + more) return a;
    }
    return null;
  }
  nearAim() {
    return this.pace && this.tg ? this.aimed(1.3) : null;
  }
  viewAim(dt) {
    this.viewLasso(dt);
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
  /* ---------- wygląd lassa: pętla i lina z fizyką ---------- */
  handOf(id) {
    const p = id === this.myId ? this.me : this.O.get(id);
    if (!p) return null;
    const g = p.G.position,
      q = p.G.rotation.y;
    return new THREE.Vector3(
      g.x + Math.sin(q) * 0.3 + Math.cos(q) * 0.2,
      g.y + (p.sit ? 1.45 : 0.72),
      g.z + Math.cos(q) * 0.3 - Math.sin(q) * 0.2,
    );
  }
  neckOf(a) {
    const v = this.AV.get(a.i);
    if (!v) return null;
    const g = v.G.position,
      q = v.G.rotation.y,
      z = look(a.k, a.d).size;
    return new THREE.Vector3(g.x + Math.sin(q) * 0.42 * z, (NECK[a.k] || 0.5) * z * (a.zt > 0 ? 0.5 : 1), g.z + Math.cos(q) * 0.42 * z);
  }
  tossLasso(id, x, z, T) {
    const h = this.handOf(id);
    if (!h || !this.xG) return;
    const L = new Lasso(h);
    L.fly(h, x, z, T);
    (this.las ||= new Map()).set(id, L);
  }
  viewLasso(dt) {
    const M = (this.las ||= new Map());
    this.lasP = [];
    if (!this.xG) return M.clear();
    const on = new Map();
    for (const a of this.s.ani) {
      if (a.lo) on.set(a.lo, [a, 'on']);
      if (a.ls && !a.rope) for (const id of a.ls) on.set(id, [a, 'tight']);
    }
    for (const [id, [a, mode]] of on) {
      let L = M.get(id);
      if (!L) {
        const h = this.handOf(id);
        if (!h) continue;
        M.set(id, (L = new Lasso(this.neckOf(a) || h)));
      }
      if (L.mode === 'fly' && mode === 'on' && L.t < L.T * 0.8) continue;
      L.mode = mode;
      L.a = a.i;
    }
    for (const [id, L] of M) {
      const h = this.handOf(id),
        q = on.get(id);
      if (!h) {
        M.delete(id);
        continue;
      }
      if (!q && L.mode !== 'fly' && L.mode !== 'reel' && (L.mode !== 'drop' || L.t > L.T + 0.25)) {
        L.mode = 'reel';
        L.t = 0;
      }
      if (L.mode === 'reel' && L.t > 1) {
        M.delete(id);
        continue;
      }
      L.step(dt, h, q ? this.neckOf(q[0]) || L.c : L.c, 1);
      this.lasP.push(...L.paths());
    }
  }
  /* ---------- gospodarz: lot i trafienie ---------- */
  skill() {
    return wprawa(this.st.lasso);
  }
  c_throw(pl, k, x, z) {
    const D = RZUT[k];
    if (!D || !(this.s.tools[k] > 0) || pl.x < XB || !Number.isFinite(x) || !Number.isFinite(z)) return;
    const d = Math.hypot(x - pl.x, z - pl.z),
      R0 = (this.reel ||= new Map());
    if (d > D.far + 1.5 || (R0.get(pl.id) || 0) > this.t || this.s.ani.some((a) => a.lo === pl.id)) return;
    const t = czas(d),
      vx = (a) => Math.sin(a.r) * (a.v || 0) * t,
      vz = (a) => Math.cos(a.r) * (a.v || 0) * t,
      aim = this.s.ani.find((a) => a.wild && !a.tt && Math.hypot(a.x + vx(a) - x, a.z + vz(a) - z) < D.r + wide(a) + 0.3), // celny rzut: pętla da się jeszcze poprawić w locie
      u = R() * 6.28,
      s = d * 0.03 * R() * (this.boost(pl.id).luck ? 0.4 : 1); // im dalej, tym mniej dokładnie
    x += Math.sin(u) * s;
    z += Math.cos(u) * s;
    R0.set(pl.id, this.t + t + 0.3);
    (this.fly ||= []).push({ k, id: pl.id, f: this.cf || 0, x, z, t, d, i: aim ? aim.i : 0 });
    this.say('thr', k, +pl.x.toFixed(1), +pl.z.toFixed(1), +x.toFixed(1), +z.toFixed(1), +t.toFixed(2), pl.id);
  }
  // po rzucie trzeba zwinąć linę; z wprawą idzie szybciej
  rest(id, sec) {
    (this.reel ||= new Map()).set(id, this.t + sec);
    this.say('reel', id, +sec.toFixed(2));
  }
  c_cinch(pl, i) {
    const a = this.ani(i);
    if (!a || a.lo !== pl.id) return;
    a.lo = null;
    a.ls = [...(a.ls || []), pl.id];
    a.vx = a.vz = 0;
    a.lg = 3;
    const n = this.skill();
    inc(this.st, 'lasso');
    if (this.skill() > n)
      this.say('to', pl.id, _t`Wprawa z lassem: ${this.skill()} z 5. Łapiesz z większej odległości i szybciej zwijasz linę.`);
    this.say('pop', a.x, 1.7, a.z, _t('zaciągnięte!'));
    this.tx('a', 's');
  }
  runFly(dt) {
    for (const a of this.s.ani) {
      if (!a.lo) continue;
      const p = this.pl(a.lo);
      a.lt = (a.lt || 0) - dt;
      if (p && a.wild && a.lt > 0 && Math.hypot(p.x - a.x, p.z - a.z) < 11.5) continue;
      if (p) {
        this.say('to', a.lo, _t('Pętla się zsunęła. Zaciągnij ją od razu: przycisk albo odbiegnij w tył.'));
        this.rest(a.lo, 1.2);
      }
      a.lo = null;
      a.run = 1.5;
      this.tx('a');
    }
    const l = this.fly;
    if (!l || !l.length) return;
    for (let i = l.length; i--;) {
      l[i].t -= dt;
      if (l[i].t > 0) continue;
      const [q] = l.splice(i, 1);
      if (this.s.ex) this.withF(q.f, () => this.landed(q));
    }
  }
  landed({ k, id, x, z, i, d }) {
    const D = RZUT[k],
      lv = this.skill(),
      luck = (this.boost(id).luck ? 0.3 : 0) + (k === 'lasso' ? lv * 0.08 : 0),
      far = (a) => Math.hypot(a.x - x, a.z - z) - wide(a) - (a.i === i ? 1.1 : 0),
      near = this.s.ani
        .filter((a) => a.wild && !a.tt && !(a.nt > 0) && !a.lo && !(a.ls || []).includes(id))
        .sort((a, b) => far(a) - far(b)),
      a = near.find((q) => k === 'net' || KINDS[q.k].big);
    if (!(this.s.tools[k] > 0)) return;
    if (a && far(a) < D.r + luck) {
      a.run = 0;
      if (k === 'lasso') {
        a.lo = id; // luźna pętla na szyi: teraz trzeba ją zaciągnąć
        a.lt = 1.8 + lv * 0.12;
      } else {
        this.rest(id, 0.9);
        inc(this.st, k);
        inc(this.s.tools, 'net', -1);
        a.nt = 16 / (0.6 + WAY[a.k].m * 0.55);
        a.v = 0;
        delete a.ls;
      }
      this.say('pop', a.x, 1.6, a.z, k === 'lasso' ? _t('pętla na szyi!') : 'trafione!');
      this.tx('a', 's');
      return;
    }
    this.say('pop', x, 0.8, z, _t('pudło'));
    this.rest(id, k === 'lasso' ? (0.9 + (d || 5) * 0.13) * (1 - lv * 0.09) : 1.1);
    for (const q of near)
      if (far(q) < 4 && !q.ls) {
        q.run = 1.6;
        this.flee(q, { x, z });
      }
    if (k === 'lasso' && near[0] && far(near[0]) < D.r) this.say('to', id, _t('Na małe zwierzęta lasso jest za duże. Użyj sieci.'));
    if (k === 'net' && R() < 0.35) {
      inc(this.s.tools, 'net', -1);
      this.say('to', id, _t('Sieć się podarła.'));
    }
    this.tx('s');
  }
}
