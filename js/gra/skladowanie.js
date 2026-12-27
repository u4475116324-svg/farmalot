// Magazyn działa tylko fizycznie: towar leży w nim w workach, na paletach i w balotach. Nie ma okna z zapasami.
// Do tego rysowanie leżących worków jedną partią, bo w magazynie bywa ich kilkaset.
// Metody trafiają do klasy Game (patrz game.js).
import * as THREE from 'three';
import * as BL from '../grafika/buildings.js';
import { inst, instDepth, clamp, lerp } from '../grafika/engine.js';
import { sackG } from '../grafika/vehicles.js';
import { FL, inc } from './wspolne.js';
import { KINDS4, SIZE, bulk } from './magazyn.js';
import { sackCap, nazwa } from './stosy.js';
import { _t } from '../jezyk/t.js';

const O = new THREE.Object3D();
export class Stores {
  // magazyn, w którym stoi gracz
  inStore(x, z) {
    const b = this.bAt(x, z);
    return b && b.t === 'store' && b.s >= 4 && this.works(b) && (b.f || null) === this.farmAt(x, z) ? b : null;
  }
  // co z torby odłożyć najpierw: największy zapas ponad to, co warto mieć przy sobie
  nextSack() {
    const l = this.surplus().filter((e) => e[0] !== 'mat' || !['pallet', 'ladder'].includes(e[1]));
    if (!l.length) return null;
    l.sort((a, b) => b[2] * SIZE[b[0]] - a[2] * SIZE[a[0]]);
    const [t, k, n] = l[0];
    return [t, k, Math.min(n, sackCap([t, k]))];
  }
  // przycisk w magazynie: pakuje zapas z torby do worka i od razu układa go na stosie
  scanStore(b, m, x, z) {
    const e = this.nextSack(),
      [X, Z] = this.cellAt({ ty: 'sack', bag: 1 }),
      A = { x: X, z: Z, once: 0, time: 0.6, act: 1 },
      box = { label: _t('Budynek'), sub: _t`poziom ${b.lv || 1}`, time: 0, run: () => this.app.open('bud', b.i), once: 1 };
    if (!e) return null;
    const row = this.rowSpot({ ty: 'sack', l: [e], f: b.f }, X, Z, this.look, this.gy),
      no = this.rowNo,
      s = this.nearLoad(x, z, 1.5, (q) => q.ty === 'sack' && (q.y || 0) <= this.gy + 1.4);
    return [
      {
        ...A,
        label: _t('Ułóż worek'),
        sub: `${nazwa(e)} ${e[2]}`,
        cmd: ['putsack', e[0], e[1], e[2], X, Z],
        miss: row ? null : no,
      },
      s && !(bulk(this.v) >= this.bagMax())
        ? { label: _t('Weź'), sub: `${nazwa(s.l[0])} ${s.l[0][2]}`, time: 0.6, cmd: ['bagtake', this.onTop(s).i], once: 1 }
        : box,
    ];
  }
  c_putsack(pl, t, k, n, x, z) {
    if (!SIZE[t] || typeof k !== 'string' || !Object.hasOwn(this.s[t], k) || !(Math.hypot(x - pl.x, z - pl.z) < 3)) return;
    let q = Math.min(FL(+n) || 0, this.s[t][k], sackCap([t, k]));
    if (q < 1) return;
    const c = t === 'goods' ? (this.s.gq[k] ?? 0.5) : undefined,
      f = this.farmAt(x, z) || null,
      e = [t, k, q, ...(c === undefined ? [] : [c])];
    // najpierw dosypuje do niepełnego worka obok
    const u = this.cellSacks(FL(x), FL(z)).find(
      (w) => w.l[0][0] === t && w.l[0][1] === k && w.l[0][2] < sackCap(w.l[0]) && (w.f || null) === f,
    );
    if (u) {
      const p = u.l[0];
      q = Math.min(q, sackCap(p) - p[2]);
      if (c !== undefined) p[3] = +(((p[3] ?? 0.5) * p[2] + c * q) / (p[2] + q)).toFixed(3);
      p[2] += q;
      this.say('pop', u.x, (u.y || 0) + 1, u.z, _t`${nazwa(p)} ${p[2]} z ${sackCap(p)}`);
    } else {
      const b = { i: this.s.nid, ty: 'sack', l: [e], on: 'p' + pl.id, x, z, ...(f ? { f } : {}) };
      if (!this.rowSpot(b, x, z, pl.r, pl.y)) return this.say('to', pl.id, this.rowNo || _t('Tu nie ma już miejsca na worek.'));
      this.s.nid++;
      this.s.bags.push(b);
      this.stackSack(b, x, z, pl.r, pl.y);
      this.say('sack', b.i, +(pl.x + Math.sin(pl.r) * 0.4).toFixed(2), +(pl.y + 0.9).toFixed(2), +(pl.z + Math.cos(pl.r) * 0.4).toFixed(2));
      b.tf = this.t + 0.7;
    }
    inc(this.s[t], k, -q);
    inc(this.st, 'stow');
    this.tx('s', 'g');
  }
  // zapasy ze starych magazynów (dawniej lista w oknie) wychodzą na podłogę jako worki; reszta czeka, aż zrobi się miejsce
  emptyStores() {
    for (const b of this.s.bld) {
      if (b.t !== 'store' || b.s < 4 || !b.st) continue;
      const T = b.st,
        l = KINDS4.flatMap((t) =>
          Object.entries(T[t] || {})
            .map(([k, n]) => [t, k, n])
            .filter((e) => e[2] > 0),
        );
      if (!l.length) {
        delete b.st;
        this.tx('b');
        continue;
      }
      const spots = this.storeSpots(b);
      let n = 0;
      for (const [t, k] of l) {
        const cap = sackCap([t, k]);
        while (T[t][k] > 0 && spots.length && n < 60) {
          const s = spots[0],
            q = Math.min(cap, T[t][k]);
          this.addLoad(
            {
              ty: 'sack',
              l: [[t, k, q, ...(t === 'goods' ? [T.gq?.[k] ?? 0.5] : [])]],
              o: s.o,
              ...(s.n ? { y: +(s.n * 0.3).toFixed(2) } : {}),
            },
            s.x,
            s.z,
          );
          T[t][k] -= q;
          n++;
          if (++s.n >= s.h) spots.shift();
        }
        if (!(T[t][k] > 0)) {
          delete T[t][k];
          if (t === 'goods' && T.gq) delete T.gq[k];
        }
      }
      if (n) {
        this.tx('b', 'g');
        if (!b.wk)
          this.say('toast', _t('Magazyn jest teraz prawdziwy: zapasy leżą w nim w workach. Bierzesz je i układasz własnymi rękami.'));
        b.wk = 1;
      }
    }
  }
  // wolne kratki w magazynie, od tylnej ściany; rząd przy drzwiach zostaje pusty, żeby dało się wejść
  storeSpots(b) {
    const D = BL.DEF.store,
      l = [],
      h = this.highAt(...BL.centre(b));
    for (let v = -D.d / 2 + 0.5; v < D.d / 2 - 1; v++)
      for (let u = -D.w / 2 + 0.5; u < D.w / 2; u++) {
        const [x, z] = BL.toWorld(b, u, v),
          X = FL(x) + 0.5,
          Z = FL(z) + 0.5;
        if (!this.cellSacks(FL(X), FL(Z)).length && this.emptyAt(X, Z)) l.push({ x: X, z: Z, o: this.layDir(X, Z, 0), n: 0, h });
      }
    return l;
  }
  /* ---------- leżące worki jedną partią ---------- */
  viewSacks(l) {
    const V = (this.skV ||= { body: null, lab: new Map(), at: new Map() }),
      by = new Map();
    for (const b of l) {
      let s = V.at.get(b.i);
      const o = this.mvN ? this.dOff(b.x, b.z) : [0, 0],
        X = b.x + o[0],
        Z = b.z + o[1],
        y = b.y || 0;
      if (!s) V.at.set(b.i, (s = { x: X, y, z: Z }));
      // przesuwany i wyrównywany worek jedzie płynnie, a nie skokami
      const k = Math.hypot(X - s.x, Z - s.z) > 2.5 ? 1 : this.auth && b.sh > this.t - 0.1 ? 0.6 : 0.2;
      s.x = lerp(s.x, X, k);
      s.z = lerp(s.z, Z, k);
      s.y = s.y < y ? y : lerp(s.y, y, 0.25); // spada, gdy zabraknie podparcia
      s.t = this.t;
      const id = b.l[0][0] + ':' + b.l[0][1];
      if (!by.has(id)) by.set(id, []);
      by.get(id).push([b, s]);
    }
    if (V.at.size > l.length + 40) for (const [i, s] of V.at) if (s.t !== this.t) V.at.delete(i);
    const all = [];
    for (const [id, a] of by) {
      let L = V.lab.get(id);
      if (!L) {
        const [t, k] = id.split(/:(.*)/s),
          m = sackG(this.app.label3?.(t, k)).children;
        if (!V.src) V.src = m[0].isMesh ? m[0] : m[0].children[0];
        V.lab.set(id, (L = m[1] ? this.sackBatch(m[1], false) : { set() {} }));
      }
      L.set(a);
      all.push(...a);
    }
    for (const [id, L] of V.lab) if (!by.has(id)) L.set([]);
    if (V.src) (V.body ||= this.sackBatch(V.src, true)).set(all);
  }
  sackBatch(src, cast) {
    const off = src.position.clone(),
      root = this.root;
    let m = null,
      K = [];
    return {
      set: (a) => {
        if (!m || a.length > m.instanceMatrix.count) {
          if (!a.length) return;
          if (m) {
            root.remove(m);
            m.dispose();
          }
          m = new THREE.InstancedMesh(src.geometry, inst(src.material), Math.max(16, FL(a.length * 1.6)));
          m.customDepthMaterial = instDepth;
          m.castShadow = cast;
          m.receiveShadow = true;
          m.frustumCulled = false;
          root.add(m);
          K = [];
        }
        let ch = m.count !== a.length;
        m.count = a.length;
        for (let i = 0; i < a.length; i++) {
          const [b, s] = a[i],
            f = clamp(b.l[0][2] / sackCap(b.l[0])),
            w = K[i];
          if (w && w[0] === b.i && w[1] === s.x && w[2] === s.y && w[3] === s.z && w[4] === f && w[5] === b.o) continue;
          K[i] = [b.i, s.x, s.y, s.z, f, b.o];
          ch = true;
          O.position.set(s.x, s.y, s.z);
          if (b.o) O.rotation.set(0, (b.o - 1) * 1.5708 + ((b.i % 5) - 2) * 0.025, 0);
          else O.rotation.set(((b.i % 5) - 2) * 0.05, (b.i % 11) * 0.57, ((b.i % 3) - 1) * 0.07);
          O.scale.set(0.8 + 0.2 * f, 0.72 + 0.28 * f, 0.8 + 0.2 * f); // widać, ile jest w środku
          if (off.lengthSq()) O.position.add(off.clone().multiply(O.scale).applyEuler(O.rotation));
          O.updateMatrix();
          m.setMatrixAt(i, O.matrix);
        }
        if (ch) m.instanceMatrix.needsUpdate = true;
        m.visible = a.length > 0;
      },
    };
  }
}
