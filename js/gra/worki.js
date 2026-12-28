// Worki, palety, stosy i psucie się towaru na dworze. Do tego baloty owijane folią, które dojrzewają na kiszonkę.
// Ładunki leżą w this.s.bags (opis w ladunki.js). y: wysokość na stosie, w: owinięty folią, wt: kiedy.
// Metody trafiają do klasy Game (patrz game.js).
import { GOODS } from '../dane/data.js';
import { SHOP } from '../dane/parts.js';
import { VEH } from '../grafika/vehicles.js';
import { FL, R, inc } from './wspolne.js';
import * as BL from '../grafika/buildings.js';
import { SIZE } from './magazyn.js';
import { DAY } from './time.js';
import { TAKESV, lvl } from './poziomy.js';
import { PRODUCTS } from '../dane/przepisy.js';
import { _t } from '../jezyk/t.js';

export const SACK = 20, // tyle mieści worek
  PALLET = 60;
// ile dób pod gołym niebem zmarnuje towar do cna; czego tu nie ma, to się nie psuje
const SPOIL = {
    carrot: 3,
    beet: 4,
    cabbage: 2.5,
    tomato: 1.5,
    wheat: 5,
    corn: 5,
    hay: 5,
    sil: 3,
    apple: 3,
    egg: 2,
    milk: 0.7,
    wool: 8,
    pd: 4,
    pb: 4,
    pk: 4,
    pw: 4,
    ...Object.fromEntries(
      Object.entries(PRODUCTS)
        .filter((e) => e[1].life)
        .map(([k, d]) => [k, d.life]),
    ),
  },
  MATLIFE = { wood: 20 },
  SEEDS = 4,
  COVER = { sack: 1.6, bag: 1.6, pal: 1, bale: 1, heap: 0.6, veh: 0.8 }; // worek chroni, hałda najmniej
export const sizeOf = (b) => (b.ty === 'bale' ? 0.5 : b.ty === 'sack' ? 0.25 : 1); // ile miejsca zajmuje na przyczepie
export const tall = (b) =>
  b.ty === 'lad'
    ? 0
    : b.ty === 'bale'
      ? 0.84
      : b.ty === 'sack'
        ? 0.3
        : b.ty === 'heap'
          ? 0
          : b.ty === 'pal'
            ? b.l.length
              ? 0.86
              : 0.14 * (b.e || 1)
            : 0.86;
export const isEmpty = (b) => b.ty === 'pal' && !b.l.length;
const STACK = 10; // tyle pustych palet w jednym stosie
const LEVELS = { bale: 3, bag: 2, pal: 2 };
export const spoilDays = (t, k) => life(t, k);
const life = (t, k) => (t === 'goods' ? SPOIL[k.replace('*', '')] : t === 'mat' ? MATLIFE[k] : t === 'seeds' ? SEEDS : 0) || 0;

export class Sacks {
  /* ---------- palety ---------- */
  c_mkpal(pl) {
    if ((this.s.mat.wood || 0) < 3) return;
    inc(this.s.mat, 'wood', -3);
    const n = this.shopLv();
    this.empties(n, ...(this.spotFor(pl) || [pl.x, pl.z]));
    this.tx('s');
    this.say('to', pl.id, _t`Gotowe palety: ${n}. Leżą obok ciebie.`);
  }
  // puste palety zawsze leżą w świecie, jedna na drugiej; e: ile ich jest w stosie
  empties(n, x, z) {
    const f = this.farmAt(x, z) || null;
    while (n > 0) {
      let t = this.s.bags.find(
        (q) =>
          isEmpty(q) &&
          !q.on &&
          (q.f || null) === f &&
          (q.e || 1) < STACK &&
          !(q.y > 0) &&
          Math.hypot(q.x - x, q.z - z) < 2.6 &&
          this.onTop(q) === q,
      );
      if (!t) {
        const at = this.clearSpot(x, z) || [x, z];
        t = this.addLoad({ ty: 'pal', l: [], lk: 'box', e: 0 }, ...at);
      }
      const k = Math.min(n, STACK - (t.e ?? 1));
      t.e = (t.e ?? 1) + k;
      n -= k;
    }
    this.tx('g');
  }
  // dawne palety z toreb, skrzyń i worków wychodzą na podwórko
  noPallets() {
    const out = (o, x, z) => {
      const n = o?.mat?.pallet;
      if (o?.mat && 'pallet' in o.mat) delete o.mat.pallet;
      if (n > 0) this.empties(n, x, z);
      return n > 0;
    };
    const m = this.saleAt;
    if (out(this.s, m[0] - 3, m[1] - 2)) this.tx('s');
    for (const D of this.docks.values()) if (out(D.s, D.sale[0] - 3, D.sale[1] - 2)) this.tx('s', 'd');
    if (this.palOk) return;
    this.palOk = 1;
    for (const b of this.s.bld)
      if (b.st) {
        const [x, z] = BL.toWorld(b, 0, BL.DEF[b.t].d / 2 + 1.5);
        if (out(b.st, x, z)) this.tx('b');
      }
    // maszyna zostawiona w budynku pierwszego poziomu nie wyjechałaby przez wąskie drzwi
    for (const v of this.s.veh) {
      const b = !v.dr && !v.pu && !VEH[v.t].push && this.bAt(v.x, v.z);
      if (!b || b.s < 4 || !TAKESV[b.t] || lvl(b) > 1) continue;
      [v.x, v.z] = BL.toWorld(b, 0, BL.DEF[b.t].d / 2 + 2.2);
      this.tx('v');
    }
    for (const [k, p] of this.C)
      if (p.st) {
        const [x, z] = k.split(',').map(Number);
        if (out(p.st, x + 0.5, z + 1.5)) this.tc(x, z);
      }
    for (const b of [...this.s.bags]) {
      if (!b.l) continue;
      const e = b.l.find((q) => q[0] === 'mat' && q[1] === 'pallet');
      if (!e) continue;
      const at = this.where(b);
      b.l.splice(b.l.indexOf(e), 1);
      this.trimLoad(b);
      this.empties(e[2], at[0], at[1] + 1);
    }
  }
  // jedna paleta ze stosu do rąk
  c_pal1(pl, i) {
    const b = this.bag(i),
      L = this.lifter(pl);
    if (!b || !isEmpty(b) || !L) return;
    if (L[1]) return this.c_bag(pl, i);
    if (this.loadOn(L[0]) || (b.on && !(b.on[0] === 'v' && VEH[this.veh(+b.on.slice(1))?.t]?.cap > 0))) return;
    const [x, z] = this.where(b);
    if (Math.hypot(x - pl.x, z - pl.z) > 4.5) return;
    if (this.onTop(b) !== b) return this.say('to', pl.id, _t('Najpierw zdejmij to, co leży na wierzchu.'));
    if ((b.e || 1) > 1) {
      b.e--;
      this.s.bags.push({ i: this.s.nid++, ty: 'pal', l: [], lk: 'box', e: 1, x, z, on: L[0], ...(b.f ? { f: b.f } : {}) });
    } else {
      b.on = L[0];
      delete b.y;
      this.settle();
    }
    this.tx('g', 's');
  }
  // dokłada puste palety na stos t; reszta, która się nie zmieści, zostaje w b
  heapUp(b, t) {
    const k = Math.min(b.e || 1, STACK - (t.e || 1));
    t.e = (t.e || 1) + k;
    b.e = (b.e || 1) - k;
    if (b.e < 1) this.dropLoad(b);
    this.tx('g');
    return b.e < 1;
  }
  // zdejmuje jedną paletę ze stosu i kładzie obok, żeby dało się na niej układać
  c_pallet(pl, i) {
    const b = this.bag(i);
    if (!b || !isEmpty(b) || (b.e || 1) < 2 || b.on || (b.f || null) !== this.cf || Math.hypot(b.x - pl.x, b.z - pl.z) > 4.5) return;
    if (this.onTop(b) !== b) return this.say('to', pl.id, _t('Najpierw zdejmij to, co leży na wierzchu.'));
    const at = this.clearSpot(b.x, b.z);
    if (!at) return this.say('to', pl.id, _t('Tu nie ma miejsca na paletę.'));
    b.e--;
    this.addLoad({ ty: 'pal', l: [], lk: 'box', e: 1 }, ...at);
  }
  // najbliższa paleta, na którą da się coś położyć; many: szuka stosu pustych
  palHere(many) {
    const m = this.me.G.position;
    let u = null,
      bd = 3.6;
    for (const b of this.s.bags) {
      if (b.ty !== 'pal' || (b.on && (many || b.on[0] === 'p')) || (b.e || 1) > 1 !== !!many || (b.f || null) !== this.here) continue;
      const [x, z] = this.where(b),
        d = Math.hypot(x - m.x, z - m.z);
      if (d < bd && (!many || this.onTop(b) === b)) {
        bd = d;
        u = b;
      }
    }
    return u;
  }
  spotFor(pl) {
    // wolne miejsce tuż przed graczem
    for (const [d, a] of [
      [1.1, 0],
      [1.2, 0.7],
      [1.2, -0.7],
      [1.2, 1.57],
      [1.2, -1.57],
      [1.6, 0],
    ]) {
      const x = pl.x + Math.sin(pl.r + a) * d,
        z = pl.z + Math.cos(pl.r + a) * d;
      if (this.isLand(FL(x), FL(z)) && this.free(x, z, 0.4, 0)) return [x, z];
    }
    return null;
  }
  relook(b) {
    // wygląd palety: to, czego leży na niej najwięcej
    if (b.ty !== 'pal') return;
    const e = b.l.reduce((a, q) => (!a || q[2] > a[2] ? q : a), null);
    b.lk = !e ? 'box' : e[0] === 'mat' ? 'M:' + e[1] : e[0] === 'inv' && SHOP['C:' + e[1]] ? 'C:' + e[1] : 'box';
  }
  // zawartość palety w układzie okna skrzyni
  palBox(i) {
    const b = this.bag(i);
    if (!b || b.ty !== 'pal' || (b.on && b.on[0] === 'p') || (b.e || 1) > 1) return null;
    const T = { gq: {} };
    for (const [t, k, n, q] of b.l) {
      (T[t] ||= {})[k] = n;
      if (q !== undefined) T.gq[k] = q;
    }
    return { T, cap: PALLET, n: _t('Paleta'), pal: b };
  }
  c_palmv(pl, i, l, back) {
    // przekładanie między torbą a paletą: tylko to, co gracz wybierze
    const b = this.bag(i);
    if (!b || b.ty !== 'pal' || (b.e || 1) > 1 || !Array.isArray(l) || (b.f || null) !== this.cf) return;
    const [x, z] = this.where(b);
    if (Math.hypot(x - pl.x, z - pl.z) > 5) return;
    let room = back ? this.spare() : PALLET - b.l.reduce((s, e) => s + e[2] * (SIZE[e[0]] || 0), 0),
      n = 0,
      full = 0;
    for (const e of l.slice(0, 60)) {
      if (!Array.isArray(e) || typeof e[1] !== 'string') continue;
      const [t, k] = e,
        z = SIZE[t] || 0;
      if (back) {
        const r = b.l.find((q) => q[0] === t && q[1] === k);
        if (!r) continue;
        const q = Math.min(FL(+e[2]) || 0, r[2], z ? FL(room / z + 1e-6) : 999);
        if (q < Math.min(FL(+e[2]) || 0, r[2])) full = 1;
        if (q < 1) continue;
        this.take1(t, k, q, r[3]);
        r[2] -= q;
        if (r[2] <= 0) b.l.splice(b.l.indexOf(r), 1);
        room -= q * z;
        n += q;
      } else {
        if (!z || !Object.hasOwn(this.s[t], k)) continue;
        const have = this.s[t][k],
          q = Math.min(FL(+e[2]) || 0, have, FL(room / z + 1e-6));
        if (q < Math.min(FL(+e[2]) || 0, have)) full = 1;
        if (q < 1) continue;
        const c = t === 'goods' ? (this.s.gq[k] ?? 0.5) : undefined,
          r = b.l.find((w) => w[0] === t && w[1] === k);
        if (r) {
          if (c !== undefined) r[3] = +(((r[3] ?? 0.5) * r[2] + c * q) / (r[2] + q)).toFixed(3);
          r[2] += q;
        } else b.l.push([t, k, q, ...(c === undefined ? [] : [c])]);
        inc(this.s[t], k, -q);
        room -= q * z;
        n += q;
      }
    }
    if (full) this.say('to', pl.id, back ? _t('Więcej nie udźwigniesz. Podstaw taczkę albo przyczepkę.') : _t('Paleta jest pełna.'));
    if (!n) return;
    this.relook(b);
    this.tx('g', 's');
  }
  /* ---------- wózek w oknie: to samo, tylko że rzeczy obok ciebie i tak są pod ręką ---------- */
  cartBox(i) {
    const v = this.veh(i);
    if (!v || !VEH[v.t].hold) return null;
    const T = { gq: this.v.gq };
    for (const [t, k, n] of this.onCart(v, this.v)) (T[t] ||= {})[k] = n;
    return { T, cap: VEH[v.t].hold, n: VEH[v.t].n, cart: v };
  }
  c_cartmv(pl, i, l, back) {
    const v = this.veh(i);
    if (!v || !VEH[v.t].hold || (v.f || null) !== this.cf || !Array.isArray(l) || Math.hypot(v.x - pl.x, v.z - pl.z) > 6) return;
    if (!back) return this.c_cart(pl, i, l);
    const P = v.pt || {};
    for (const [t, k, n] of l.slice(0, 60)) {
      const e = t + ':' + k;
      if (P[e] > 0) P[e] = Math.min(P[e], this.s[t]?.[k] || 0) - Math.max(0, FL(+n) || 0);
      if (!(P[e] > 0)) delete P[e];
    }
    v.pt = Object.keys(P).length ? P : null;
    this.tx('v');
  }
  /* ---------- worki ---------- */
  c_sack(pl, t, k, n) {
    if (!SIZE[t] || pl.x > 250 || typeof k !== 'string' || !Object.hasOwn(this.s[t], k)) return;
    const q = Math.min(FL(+n) || 0, this.s[t][k], FL(SACK / SIZE[t] + 1e-6));
    if (q < 1) return;
    const c = t === 'goods' ? [this.s.gq[k] ?? 0.5] : [];
    inc(this.s[t], k, -q);
    this.toss1(
      { ty: 'sack', l: [[t, k, q, ...c]] },
      pl.x + Math.sin(pl.r) * 0.4,
      1,
      pl.z + Math.cos(pl.r) * 0.4,
      pl.x + Math.sin(pl.r) * 1.35,
      pl.z + Math.cos(pl.r) * 1.35,
    );
    this.tx('s');
  }
  // rzut workiem: ląduje, stacza się z innych albo zostaje na wierzchu
  toss1(o, x0, y0, z0, x, z) {
    const u = this.aimSack(o, x, z, Math.atan2(x - x0, z - z0)),
      [a, y, b] = u ? [u[0], u[2], u[1]] : this.pileSpot(x + (R() - 0.5) * 0.35, z + (R() - 0.5) * 0.35),
      ok = this.isLand(FL(a), FL(b)),
      l = this.addLoad({ ...o, y, ...(u ? { o: u[3] } : {}) }, ok ? a : x0, ok ? b : z0);
    l.tf = this.t + 0.7; // w locie jeszcze się nie łączy
    this.say('sack', l.i, +x0.toFixed(2), y0, +z0.toFixed(2));
    return l;
  }
  pileSpot(x, z, me) {
    for (let j = 0; j < 10; j++) {
      let u = null,
        h = 0;
      for (const b of this.s.bags) {
        if (b.on || b === me || b.ty === 'heap' || Math.hypot(b.x - x, b.z - z) > 0.46) continue;
        const e = (b.y || 0) + tall(b);
        if (e > h) {
          h = e;
          u = b;
        }
      }
      if (!u) return [x, 0, z];
      const dx = x - u.x,
        dz = z - u.z,
        d = Math.hypot(dx, dz);
      // blisko środka i niezbyt wysoko: leży na wierzchu, w innym razie stacza się na bok
      if ((d < 0.27 || j > 7) && h < 1.15) return [x, +h.toFixed(2), z];
      const a = d > 0.05 ? Math.atan2(dx, dz) + (R() - 0.5) * 0.7 : R() * 6.28,
        k = 0.5 + R() * 0.12;
      x = u.x + Math.sin(a) * k;
      z = u.z + Math.cos(a) * k;
    }
    return [x, 0, z];
  }
  /* ---------- stosy ---------- */
  // to, co leży na samej górze stosu
  onTop(b) {
    if (!b || b.on) return b;
    for (let j = 0; j < 8; j++) {
      const u = this.s.bags.find(
        (q) => !q.on && q !== b && (q.y || 0) > (b.y || 0) + 0.1 && Math.hypot(q.x - b.x, q.z - b.z) < (q.ty === 'sack' ? 0.3 : 0.45),
      );
      if (!u) return b;
      b = u;
    }
    return b;
  }
  // na czym można postawić: [x, z, wysokość] albo null
  stackAt(b, x, z, hand) {
    if (b.ty === 'sack' || b.ty === 'heap' || b.ty === 'lad') return null;
    let u = null,
      bd = 0.75;
    for (const q of this.s.bags) {
      if (q.on || q === b || !LEVELS[q.ty || 'bag'] || (q.y || 0) > 0.01) continue;
      const d = Math.hypot(q.x - x, q.z - z);
      if (d < bd) {
        bd = d;
        u = q;
      }
    }
    if (!u) return null;
    const t = this.onTop(u);
    if (t.ty === 'sack') return null;
    const y = (t.y || 0) + tall(t),
      flat = b.ty === 'pal' && !b.l.length && t.ty === 'pal' && !t.l.length; // puste palety układa się wysoko
    if (
      flat ? (t.e || 1) >= STACK || y > 1.4 : y > (Math.min(LEVELS[t.ty || 'bag'], LEVELS[b.ty || 'bag'], hand ? 2 : 9) - 1) * 0.87 + 0.02
    )
      return null;
    return [u.x, u.z, +y.toFixed(2)];
  }
  settle() {
    // spadają rzeczy, spod których coś zabrano
    const l = this.s.bags.filter((b) => !b.on && b.y > 0).sort((a, b) => a.y - b.y);
    for (const b of l) {
      let h = 0;
      for (const q of this.s.bags)
        if (!q.on && q !== b && q.ty !== 'heap' && Math.hypot(q.x - b.x, q.z - b.z) < 0.46) {
          const e = (q.y || 0) + tall(q);
          if (e <= b.y + 0.06 && e > h) h = e;
        }
      if (h < b.y - 0.02) b.y = +h.toFixed(2);
    }
  }
  /* ---------- folia i kiszonka ---------- */
  c_wrap(pl, i) {
    const b = this.bag(i);
    if (!b || b.ty !== 'bale' || b.w || b.k !== 'hay' || !(this.s.mat.film > 0)) return;
    const [x, z] = this.where(b);
    if (Math.hypot(x - pl.x, z - pl.z) > 4) return;
    inc(this.s.mat, 'film', -1);
    this.film(b);
    this.tx('g', 's');
    this.say('to', pl.id, _t('Balot owinięty. Po dobie będzie w nim kiszonka, a deszcz i słońce już mu nie szkodzą.'));
  }
  film(b) {
    b.w = 1;
    b.wt = Math.round(this.s.tm || 0);
    inc(this.st, 'wrap');
  }
  /* ---------- psucie się na dworze ---------- */
  spoils(b) {
    // czy ten ładunek teraz traci; obornik rozpada się wszędzie, ale pod dachem bardzo wolno
    if (b.w) return false;
    const [x, z] = this.where(b);
    if (this.roofAt(x, z)) return this.wetAt(x, z) > 0.02 && !b.l?.every((e) => e[1] === 'dung') && b.k !== 'dung';
    return (b.l || [['goods', b.k]]).some((e) => e[1] === 'dung' || life(e[0], e[1]));
  }
  // ile obornika ubywa: pod dachem w kilkanaście dób, na dworze w dobę z kawałkiem, w ulewie kilka razy szybciej
  dungLoss(o, n, days, roof, cover) {
    const L = roof ? 14 : (1.2 * cover) / (1 + 3 * this.wx.rain);
    o.lz = (o.lz || 0) + (Math.max(3, n) * 1.3 * days) / L;
    const q = Math.min(n, FL(o.lz));
    o.lz -= q;
    return q;
  }
  simDung(days) {
    let ch = 0;
    for (const e of [...this.s.items]) {
      if (e.k !== 'dung' || e.x > 250) continue;
      const roof = !!this.roofAt(e.x, e.z),
        q = this.dungLoss(e, e.n || 1, days, roof, 1);
      if (!q) continue;
      ch = 1;
      e.n = (e.n || 1) - q;
      if (e.n < 1) this.s.items.splice(this.s.items.indexOf(e), 1);
      if (!roof) this.feedGrass(e.x, e.z, q);
    }
    if (ch) this.tx('i');
  }
  decay(e, d, o) {
    // e: [rodzaj, co, ile, stan]; d: ile dób minęło (z osłoną). Najpierw spada stan, a przy najgorszym ubywa sztuk
    const L = life(e[0], e[1]);
    if (!L) return 0;
    const q0 = e[3] ?? 1,
      q = q0 - d / L;
    if (q > 0.05) {
      e[3] = +q.toFixed(4);
      return FL(q0 * 10) !== FL(q * 10) ? 1 : 0;
    }
    e[3] = 0.05;
    o.lz = (o.lz || 0) + (Math.max(6, e[2]) * d * 4) / L;
    const n = FL(o.lz);
    if (n < 1) return 0;
    o.lz -= n;
    e[2] = Math.max(0, e[2] - n);
    return 1;
  }
  simLoads(dt) {
    if ((this.ldT = (this.ldT || 0) + dt) < 2) return;
    const days = this.ldT / DAY,
      d1 = days * (this.ck.snow > 0.3 ? 0.6 : 1) * (1 + 1.4 * this.wx.rain); // mróz konserwuje, deszcz szkodzi
    this.ldT = 0;
    this.simDung(days);
    this.noPallets();
    this.noLadders();
    this.emptyStores();
    let ch = 0,
      gone = null,
      seen = 0;
    for (const b of [...this.s.bags]) {
      if (b.w) {
        if (b.k === 'hay' && (this.s.tm || 0) - (b.wt || 0) > DAY) {
          b.k = 'sil';
          b.q = +Math.min(1, (b.q ?? 0.5) + 0.2).toFixed(2);
          ch = 1;
        }
        continue;
      }
      const l = b.l || [['goods', b.k, b.n, b.q ?? 0.5]],
        under = !!this.roofAt(...this.where(b)),
        roof = !this.spoils(b),
        // pod dziurawym dachem moknie tylko trochę, zależnie od ulewy i dziur
        d = under ? days * 1.2 * this.wetAt(...this.where(b)) : d1,
        cover = COVER[b.ty || 'bag'] || 1;
      if (roof && !l.some((e) => e[1] === 'dung')) continue;
      for (const e of [...l]) {
        if (e[1] === 'dung') {
          const q = this.dungLoss(b, e[2], days, under, b.ty === 'heap' ? 1 : cover * 2);
          if (!q) continue;
          e[2] -= q;
          ch = 1;
          if (!under) this.feedGrass(...this.where(b), q);
        } else if (!roof) {
          seen = 1;
          ch |= this.decay(e, d / cover, b);
          if (e[2] <= 0) gone = e[1];
        }
        if (e[2] <= 0 && b.l) b.l.splice(b.l.indexOf(e), 1);
      }
      if (b.l) {
        this.relook(b);
        if (!b.l.length && b.ty === 'sack') this.dropLoad(b);
      } else {
        b.n = l[0][2];
        b.q = l[0][3];
        if (b.n <= 0) this.dropLoad(b);
      }
    }
    for (const v of this.s.veh)
      if (VEH[v.t].bulk && v.bk && !this.roofAt(v.x, v.z)) {
        const e = ['goods', v.bk.k, v.bk.n, v.bk.q ?? 0.5],
          q = e[1] === 'dung' ? this.dungLoss(v.bk, e[2], days, 0, 1.5) : 0;
        e[2] -= q;
        if (q || (e[1] !== 'dung' && this.decay(e, d1 / COVER.veh, v.bk))) this.tx('v');
        v.bk.n = e[2];
        v.bk.q = e[3];
        if (v.bk.n <= 0) {
          if (e[1] !== 'dung') gone = v.bk.k;
          v.bk = null;
        }
      }
    if (gone) this.say('toast', _t`Na dworze zmarnowało się: ${GOODS[gone.replace('*', '')]?.n || 'towar'}. Trzymaj zapasy pod dachem.`);
    if (seen && (this.st.spo || 0) < 2 && !(this.spT > this.t)) {
      this.spT = this.t + 600;
      inc(this.st, 'spo');
      this.say('toast', _t('Towar leżący na dworze traci jakość, a potem znika. Zwieź go pod wiatę albo do magazynu.'));
    }
    if (ch || gone) {
      this.settle();
      this.tx('g');
    }
  }
}
