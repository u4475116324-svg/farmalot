// Skrzynie i magazyn: co w nich leży i sprytne przekładanie między torbą a schowkiem.
// Schowek trzyma rzeczy w polu st: { goods, gq, seeds, mat, inv }, tak samo jak torba (this.s albo this.v).
import * as BL from '../grafika/buildings.js';
import { VEH } from '../grafika/vehicles.js';
import { perk, lvl } from './poziomy.js';
import { CROPS } from '../dane/data.js';
import { clamp } from '../grafika/engine.js';
import { inc } from './wspolne.js';

export const KINDS4 = ['goods', 'seeds', 'mat', 'inv'];
export const SIZE = { goods: 1, seeds: 0.1, mat: 1, inv: 1 }; // ile miejsca zajmuje jedna sztuka
const CHEST = 120,
  KEEP = { goods: { apple: 6, carrot: 6, hay: 10 }, seeds: 12 }; // tyle zostaje w torbie przy „Odłóż zapasy”
export const BAG = 40; // tyle uniesie jedna osoba; więcej tylko z taczką albo przyczepką obok
export const bulk = (o) =>
  Math.ceil(KINDS4.reduce((s, t) => s + Object.values((o && o[t]) || {}).reduce((x, y) => x + (y > 0 ? y : 0), 0) * SIZE[t], 0) - 1e-6);

// dokłada towar do schowka; klasa plonu to średnia z tego, co się miesza
export function stPut(T, t, k, n, q) {
  T[t] ||= {};
  if (t === 'goods') {
    const h = T.goods[k] || 0;
    T.gq ||= {};
    T.gq[k] = +(((T.gq[k] ?? q ?? 0.5) * h + (q ?? 0.5) * n) / (h + n)).toFixed(3);
  }
  inc(T[t], k, n);
}
export class Storage {
  boxAt(x, z) {
    const p = this.at(x, z);
    if (p && p.t === 'chest') return { p, cap: CHEST, n: 'Skrzynia', x: x + 0.5, z: z + 0.5, r: 3.6 };
    const b = this.s.bld.find((q) => (q.t === 'store' || q.t === 'silo') && q.s >= 4 && this.works(q) && BL.inside(q, x + 0.5, z + 0.5, 0));
    if (!b) return null;
    const [X, Z] = BL.centre(b);
    if (b.t === 'silo')
      return { p: b, cap: perk('silo', lvl(b)), n: 'Silos', x: X, z: Z, r: 6, b, silo: 1, only: (k) => !!CROPS[k.replace('*', '')] };
    return { p: b, cap: perk('store', lvl(b)), n: 'Magazyn', x: X, z: Z, r: 6, b };
  }
  // torba jest wspólna dla ludzi z jednej wyspy, więc im was więcej, tym więcej uniesiecie
  bagMax(f = this.here) {
    let n = this.ownerAt(this.myId, this.me.G.position.x, this.me.G.position.z) === f ? 1 : 0;
    for (const [id, { G }] of this.O) if (this.ownerAt(id, G.position.x, G.position.z) === f) n++;
    return BAG * (1 + (Math.max(1, n) - 1) * 0.5) + this.carts(f).reduce((s, v) => s + VEH[v.t].hold, 0);
  }
  heavy() {
    return clamp(1.25 - 0.25 * (bulk(this.v) / this.bagMax()), 0.5, 1);
  }
  c_stow(pl, x, z, l, back) {
    // back: ze schowka do torby
    const B = Number.isInteger(x) && Number.isInteger(z) && this.boxAt(x, z);
    if (!B || !Array.isArray(l) || Math.hypot(pl.x - B.x, pl.z - B.z) > B.r + 1.5) return;
    const S = this.s,
      T = (B.p.st ||= {});
    let free = back ? Math.max(0, this.bagMax(this.cf) - bulk(S)) : B.cap - bulk(T),
      n = 0,
      full = 0;
    for (const e of l.slice(0, 200)) {
      if (!Array.isArray(e)) continue;
      const [t, k] = e;
      if (!KINDS4.includes(t) || typeof k !== 'string' || (!back && B.only && !(t === 'goods' && B.only(k)))) continue;
      const from = back ? T : S,
        to = back ? S : T;
      if (!from[t] || !Object.hasOwn(from[t], k)) continue;
      let q = Math.min(Math.floor(+e[2]) || 0, from[t][k]);
      const m = Math.floor((free + 1e-6) / SIZE[t]);
      if (q > m) {
        q = m;
        full = 1;
      }
      if (q < 1) continue;
      to[t] ||= {};
      if (t === 'goods' && from.gq && from.gq[k] !== undefined) {
        const h = to[t][k] || 0; // klasa plonu to średnia z tego, co się miesza
        to.gq ||= {};
        to.gq[k] = +(((to.gq[k] ?? from.gq[k]) * h + from.gq[k] * q) / (h + q)).toFixed(3);
      }
      inc(from[t], k, -q);
      inc(to[t], k, q);
      if (!from[t][k] && t === 'goods' && from.gq) delete from.gq[k];
      free -= q * SIZE[t];
      n += q;
    }
    if (full) this.say('to', pl.id, back ? 'Więcej nie udźwigniesz. Podstaw taczkę albo przyczepkę.' : `${B.n}: brak miejsca na resztę.`);
    if (!n) return;
    inc(this.st, 'stow');
    if (B.b) this.tx('b');
    else this.tc(x, z);
    this.tx('s');
  }
  // taśma może wrzucać plony prosto do skrzyni
  chestPut(x, z, it) {
    const B = this.boxAt(x, z);
    if (!B || B.b) return false;
    const T = (B.p.st ||= {});
    if (bulk(T) >= B.cap) return false;
    if (this.auth) {
      T.goods ||= {};
      inc(T.goods, it.k + (it.m ? '*' : ''));
      this.tc(x, z);
    }
    return true;
  }
  /* ---------- sprytne zestawy: listy do c_stow ---------- */
  all(o) {
    return KINDS4.flatMap((t) =>
      Object.entries((o && o[t]) || {})
        .filter((e) => e[1] > 0)
        .map(([k, n]) => [t, k, n]),
    );
  }
  matching(T) {
    // to, czego trochę już leży w schowku
    return this.all(this.v).filter(([t, k]) => T && T[t] && T[t][k] > 0);
  }
  needs() {
    // materiały na zaczęte budowy
    const o = {};
    for (const b of this.s.bld)
      if (b.s < 4 && this.farmAt(b.x, b.z) === this.here) for (const [m, n] of Object.entries(this.lack(b))) o[m] = (o[m] || 0) + n;
    return o;
  }
  surplus() {
    const need = this.needs();
    return this.all(this.v)
      .map(([t, k, n]) => [t, k, n - (t === 'goods' ? KEEP.goods[k] || 0 : t === 'seeds' ? KEEP.seeds : t === 'mat' ? need[k] || 0 : 0)])
      .filter((e) => e[2] > 0);
  }
  forSite(T) {
    return Object.entries(this.needs())
      .map(([k, n]) => ['mat', k, Math.min(n - (this.v.mat[k] || 0), (T && T.mat && T.mat[k]) || 0)])
      .filter((e) => e[2] > 0);
  }
}
