// Silos przy nabrzeżu: zsypywanie plonów, elewator, rękaw nad statek i hurtowy załadunek. Do tego przyczepa wywrotka.
// Zamówiony odbiór leży w this.s.blk: { b: silos, l: [[co, ile, klasa]], n, v: monety }.
// Metody trafiają do klasy Game (patrz game.js).
import * as THREE from 'three';
import { CROPS, GOODS } from '../dane/data.js';
import { VEH } from '../grafika/vehicles.js';
import * as BL from '../grafika/buildings.js';
import { siloBoom, siloLift } from '../grafika/models.js';
import { clamp, lerp } from '../grafika/engine.js';
import { R, FL, inc } from './wspolne.js';
import { bulk } from './magazyn.js';
import { perk, lvl } from './poziomy.js';
import { _t } from '../jezyk/t.js';

export const BULKUP = 1.2, // hurtem statek płaci o tyle więcej niż Skup
  MINB = 50;
const smooth = (t) => t * t * (3 - 2 * t);

export class Silos {
  // silos musi stać na głównej wyspie tak, żeby rękaw sięgnął statku (21.1, 1.6)
  siloSpot(x, z) {
    return x >= 5 && x <= 11 && Math.hypot(21.1 - (x + 4.5), 1.6 - (z + 1.9)) <= 12.2;
  }
  /* ---------- wywrotka ---------- */
  tows(pl, v) {
    return v.dr === pl.id || this.s.veh.some((q) => q.h === v.i && q.dr === pl.id);
  }
  // przesypuje z B {k, n, q} na wywrotkę; zwraca, ile weszło
  pour(u, B, pl) {
    const S = VEH[u.t].bulk;
    if (this.used(u.i)) {
      this.say('to', pl.id, _t('Na przyczepie leżą już baloty albo palety.'));
      return 0;
    }
    if (u.bk && u.bk.k !== B.k) {
      this.say('to', pl.id, _t`Na przyczepie jest już ${GOODS[u.bk.k].n}. Najpierw ją opróżnij.`);
      return 0;
    }
    const h = u.bk ? u.bk.n : 0,
      n = Math.min(B.n, S - h);
    if (n < 1) {
      this.say('to', pl.id, _t('Przyczepa jest pełna.'));
      return 0;
    }
    u.bk = { k: B.k, n: h + n, q: +(((u.bk ? (u.bk.q ?? 0.5) : 0) * h + (B.q ?? 0.5) * n) / (h + n)).toFixed(3) };
    B.n -= n;
    this.tx('v');
    this.say('fx', u.x, 1.2, u.z, 8, GOODS[B.k].c || '#d9c25a', 1, 0.1);
    return n;
  }
  c_tipin(pl, i) {
    // z torby na wywrotkę: to samo, co już na niej leży, albo największy zapas plonów
    const u = this.veh(i),
      G = this.s.goods;
    if (!u || !VEH[u.t].bulk || Math.hypot(u.x - pl.x, u.z - pl.z) > 4) return;
    const k = this.tipKind(u);
    if (!k) return;
    const B = { k, n: G[k], q: this.s.gq[k] },
      n = this.pour(u, B, pl);
    if (!n) return;
    inc(G, k, -n);
    this.tx('s');
    this.say('pop', u.x, 1.6, u.z, `${GOODS[k].n} ${u.bk.n}`);
  }
  tipKind(u) {
    const G = this.s.goods;
    if (u.bk) return G[u.bk.k] > 0 ? u.bk.k : null;
    return (
      Object.keys(G)
        .filter((k) => CROPS[k])
        .sort((a, b) => G[b] - G[a])[0] || null
    );
  }
  c_tipout(pl, i) {
    const u = this.veh(i),
      B = u && u.bk;
    if (!B || Math.hypot(u.x - pl.x, u.z - pl.z) > 4) return;
    const n = Math.min(10, B.n, FL(this.spare()));
    if (n < 1) return this.say('to', pl.id, _t('Więcej nie udźwigniesz.'));
    this.gain(B.k, n, B.q ?? 0.5);
    B.n -= n;
    if (B.n < 1) u.bk = null;
    this.tx('v', 's');
    this.say('pop', u.x, 1.6, u.z, `+${n} ${GOODS[B.k].n}`);
  }
  back(v) {
    return [v.x - Math.sin(v.r) * 1.5, v.z - Math.cos(v.r) * 1.5];
  }
  // kosz zasypowy silosa w pobliżu: wystarczy stanąć obok kraty, nie trzeba w nią trafić tyłem
  pitNear(x, z) {
    for (const b of this.s.bld) {
      if (b.t !== 'silo' || b.s < 4) continue;
      const [a, c] = BL.toWorld(b, -1.55, 1.05);
      if (Math.hypot(a - x, c - z) < 3) return [FL(a), FL(c), this.boxAt(FL(a), FL(c))];
    }
    return null;
  }
  c_tipload(pl, i) {
    // przyczepa przechyla się i zsuwa za siebie baloty, palety i big bagi
    const v = this.veh(i);
    if (!v || !this.tows(pl, v)) return;
    const l = this.s.bags.filter((b) => b.on === 'v' + i),
      s = Math.sin(v.r),
      c = Math.cos(v.r);
    if (!l.length) return;
    l.forEach((b, j) => {
      const d = 1.75 + (j >> 1) * 0.95,
        o = l.length > 1 ? (j % 2 ? 0.5 : -0.5) : 0,
        x = v.x - s * d + c * o,
        z = v.z - c * d - s * o,
        ok = this.isLand(FL(x), FL(z));
      b.on = null;
      delete b.y;
      delete b.o;
      if (b.ty === 'sack') {
        const [X, y, Z] = this.pileSpot(v.x - s * (1.9 + R() * 0.5) + c * (R() - 0.5), v.z - c * (1.9 + R() * 0.5) - s * (R() - 0.5), b);
        if (this.isLand(FL(X), FL(Z))) {
          [b.x, b.y, b.z] = [X, y, Z];
          this.say('sack', b.i, +(v.x - s).toFixed(2), 0.9, +(v.z - c).toFixed(2));
          return;
        }
      }
      b.x = ok ? x : v.x + c * (1.3 + j * 0.3);
      b.z = ok ? z : v.z - s * (1.3 + j * 0.3);
    });
    this.say('tip', i);
    this.say('fx', v.x - s * 1.8, 0.3, v.z - c * 1.8, 9, '#d8c39a', 1.3, 0.11);
    this.tx('g');
  }
  scanTipper(u) {
    const B = u.bk,
      A = { once: 1 };
    if (!B) return { ...A, label: VEH[u.t].n, sub: _t`pusta, wejdzie ${VEH[u.t].bulk}`, time: 0 };
    const s = `${GOODS[B.k].n} ${B.n}`,
      [x, z] = this.back(u);
    if (this.atSale(8) && B.k !== 'dung') return { ...A, label: _t('Sprzedaj'), sub: s, time: 1.2, cmd: ['sellbags', 'b' + u.i] };
    const q = this.pitNear(x, z) || this.pitNear(u.x, u.z) || this.nearBoxAt(x, z) || this.nearBoxAt(u.x, u.z);
    if (q && (!q[2].only || q[2].only(B.k)))
      return { ...A, label: q[2].silo ? _t('Do silosa') : _t('Do środka'), sub: s, time: 0.8, cmd: ['tipb', u.i, 'b', q[0], q[1]] };
    return { ...A, label: _t('Wysyp'), sub: s, time: 0.8, cmd: ['tipb', u.i, 'g'] };
  }
  /* ---------- statek po plony ---------- */
  siloOf(q) {
    return q && this.s.bld.find((b) => b.i === q.b && b.t === 'silo' && b.s >= 4);
  }
  bulkOffer(b, k = '*') {
    const T = (b.st && b.st.goods) || {},
      l = Object.entries(T)
        .filter(([g, n]) => n > 0 && (k === '*' || g === k))
        .map(([g, n]) => [g, n, b.st.gq?.[g] ?? 0.5]);
    return { l, n: l.reduce((s, e) => s + e[1], 0), v: Math.round(l.reduce((s, [g, n, q]) => s + n * this.price(g, q), 0) * BULKUP) };
  }
  c_bulk(pl, i, k) {
    const b = this.s.bld.find((q) => q.i === i && q.t === 'silo' && q.s >= 4 && this.works(q));
    if (!b || this.cf || typeof k !== 'string') return;
    if (this.s.blk) return this.say('to', pl.id, _t('Statek już płynie po poprzedni ładunek.'));
    const o = this.bulkOffer(b, k);
    if (o.n < MINB) return this.say('to', pl.id, _t`Statek przypłynie po co najmniej ${MINB} sztuk.`);
    for (const [g] of o.l) {
      delete b.st.goods[g];
      if (b.st.gq) delete b.st.gq[g];
    }
    this.s.blk = { b: i, ...o };
    const S = this.ship;
    if (S.st === 'away') {
      S.st = 'in';
      S.t = 0;
      S.q = [];
      this.load();
    }
    this.tx('b', 's', 'h');
    this.say('toast', _t`Statek płynie po plony: ${o.n} sztuk za ${o.v} monet.`);
  }
  // załadunek przy nabrzeżu; 1, dopóki statek ma czekać
  loadBulk(dt) {
    const S = this.ship,
      q = this.s.blk,
      b = this.siloOf(q),
      N = b && this.SB?.get(b.i);
    if (q && !b && this.auth) this.paid(q);
    if (!N) {
      S.bm = 0;
      return !!q;
    }
    const go = q && (S.ld || 0) < 1;
    S.bm = clamp((S.bm || 0) + (go ? dt : -dt) / 2.2);
    if (go && S.bm >= 1) {
      S.ld = (S.ld || 0) + dt / clamp(4 + q.n / 80, 5, 14);
      S.G.cargo(clamp(S.ld) * clamp(0.35 + q.n / 600, 0.35, 1), GOODS[q.l[0][0].replace('*', '')].c);
      if (R() < dt * 40) {
        const e = N.end,
          k = q.l[FL(R() * q.l.length)][0].replace('*', '');
        this.app.fx.add(e.x + (R() - 0.5) * 0.12, e.y - 0.05, e.z + (R() - 0.5) * 0.12, 0, -1.2, 0, GOODS[k].c, 0.55, 0.12, 5, 1);
      }
    }
    if (q && (S.ld || 0) >= 1 && this.auth) this.paid(q);
    return !!q || S.bm > 0;
  }
  paid(q) {
    this.s.coins += q.v;
    this.s.blk = null;
    inc(this.st, 'sold');
    inc(this.st, 'bulk', q.n);
    this.tx('s');
    this.say('toast', _t`Statek załadowany: ${q.n} sztuk za ${q.v} monet.`);
    this.say('pop', 18, 2.6, 1.5, '+' + q.v);
  }
  /* ---------- wygląd ---------- */
  viewSilo(dt, t) {
    const M = (this.SB ||= new Map()),
      S = this.ship;
    for (const b of this.s.bld) {
      if (b.t !== 'silo' || b.s < 4) continue;
      let N = M.get(b.i);
      if (!N) {
        N = { G: new THREE.Group(), B: siloBoom(), L: siloLift(), end: new THREE.Vector3(), on: 0, lv: 0 };
        const [cx, cz] = BL.centre(b);
        N.G.position.set(cx, 0, cz);
        N.B.position.set(2, 4.35, -0.1);
        N.G.add(N.B, N.L);
        this.root.add(N.G);
        M.set(b.i, N);
      }
      N.G.visible = !b.f;
      const my = this.s.blk ? this.s.blk.b === b.i : N.used;
      N.used = my && (S.bm > 0 || !!this.s.blk);
      const k = my ? smooth(S.bm || 0) : 0,
        x = N.G.position.x + 2,
        z = N.G.position.z - 0.1,
        tx = 21.1 - x,
        tz = 1.6 - z,
        a = Math.atan2(-tz, tx),
        r = lerp(3.4, Math.hypot(tx, tz), clamp(k * 1.6 - 0.6)),
        w = lerp(Math.PI / 2, a, clamp(k * 1.7));
      N.B.set(w, r);
      N.end.set(x + Math.cos(w) * r, 3.05, z - Math.sin(w) * r);
      N.lv = lerp(N.lv, b.st ? bulk(b.st) / perk('silo', lvl(b)) : 0, Math.min(1, dt * 1.5));
      N.on = Math.max(0, N.on - dt);
      N.L.run(dt, N.on > 0, N.lv);
    }
    for (const [i, N] of M)
      if (!this.s.bld.some((b) => b.i === i)) {
        this.root.remove(N.G);
        M.delete(i);
      }
    for (const v of this.s.veh) {
      // skrzynia wywrotki: podnosi się, gdy wysypuje, a zawartość ubywa płynnie
      if (!VEH[v.t].bulk) continue;
      const m = this.VV.get(v.i);
      if (!m) continue;
      const n = v.bk ? v.bk.n / VEH[v.t].bulk : 0,
        e = m.tp === undefined ? 9 : t - m.tp;
      m.fl = lerp(m.fl ?? n, n, Math.min(1, dt * (n < (m.fl ?? n) ? 1.6 : 4)));
      if (v.bk) m.fc = GOODS[v.bk.k].c || '#7d5237';
      m.G.fillB(m.fl < 0.01 ? 0 : m.fl, m.fc);
      m.G.tipB?.(e < 3 ? smooth(clamp(Math.min(e / 0.9, (3 - e) / 0.9))) : 0);
      if (e > 0.5 && e < 2.2 && m.fl > 0.01 && R() < dt * 45) {
        const r = m.G.rotation.y,
          g = m.G.position,
          o = (R() - 0.5) * 1.1;
        this.app.fx.add(
          g.x - Math.sin(r) * 1.25 + Math.cos(r) * o,
          0.55,
          g.z - Math.cos(r) * 1.25 - Math.sin(r) * o,
          -Math.sin(r) * 0.9,
          0.2,
          -Math.cos(r) * 0.9,
          m.fc || '#d9c25a',
          0.6,
          0.12,
          5,
          1,
        );
      }
    }
  }
  tipSeen(i, box) {
    const m = this.VV?.get(i);
    if (m) m.tp = this.t;
    if (box) for (const N of this.SB?.values() || []) if (Math.hypot(N.G.position.x - box[0], N.G.position.z - box[1]) < 4) N.on = 4.5;
  }
}
