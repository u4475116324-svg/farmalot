// Ładunki: big bagi, baloty, palety i hałdy, a do tego łyżka i widły ładowarki, taczka i przyczepka.
// Ładunek leży w this.s.bags: { i, ty, x, z, on, f } i treść: k, n, q (jeden towar) albo l (lista [rodzaj, co, ile, klasa] na palecie).
// ty: brak = big bag, 'bale' balot siana, 'pal' paleta, 'heap' hałda luzem. on: 'v12' na maszynie 12, 'p…' w rękach gracza.
// Metody trafiają do klasy Game (patrz game.js).
import { GOODS, MATS, FEED } from '../dane/data.js';
import { PARTS, SHOP, cargo } from '../dane/parts.js';
import { VEH, bigbag, bale, heap, sackG, ladder } from '../grafika/vehicles.js';
import * as BL from '../grafika/buildings.js';
import * as THREE from 'three';
import { Kit, clamp, lerp } from '../grafika/engine.js';
import { pallet } from '../grafika/models.js';
import { FL, inc, key, SPOTS } from './wspolne.js';
import { bulk, stPut, SIZE } from './magazyn.js';
import { sizeOf, isEmpty } from './worki.js';
import { sackCap, LAD } from './stosy.js';
import { qClass } from '../genetyka/plants.js';
import { _t } from '../jezyk/t.js';

const LT = ['goods', 'seeds', 'mat', 'inv', 'tools', 'plans'],
  CODE = { T: 'tools', S: 'seeds', P: 'plans', M: 'mat', C: 'inv', F: 'goods' },
  BUCKET = 40, // tyle mieści łyżka
  HEAP = 80,
  BALE = 16;
const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d);

// sprawdza ładunek z zapisu albo od gościa
export function cleanLoad(b) {
  const o = { x: num(b.x), z: num(b.z), on: typeof b.on === 'string' ? b.on : null };
  if (b.y > 0) o.y = clamp(num(b.y), 0, 4);
  if (b.ty === 'sack' && b.o) o.o = b.o === 2 ? 2 : 1;
  if (b.ty === 'pal' || b.ty === 'sack') {
    o.ty = b.ty;
    o.l = (Array.isArray(b.l) ? b.l : [])
      .slice(0, 40)
      .filter((e) => Array.isArray(e) && LT.includes(e[0]) && typeof e[1] === 'string' && e[1].length < 60 && e[2] > 0)
      .map(([t, k, n, q]) => [t, k, clamp(n | 0, 1, 200), ...(q === undefined ? [] : [clamp(num(q, 0.5))])]);
    if (b.ty === 'sack') return o.l.length ? { ...o, l: o.l.slice(0, 1) } : null;
    if (b.e > 1 && !o.l.length) o.e = clamp(b.e | 0, 1, 10);
    o.lk = typeof b.lk === 'string' && (b.lk === 'box' || SHOP[b.lk]) ? b.lk : 'box';
    return o;
  }
  if (b.ty === 'lad') return { ...o, y: undefined, ty: 'lad', l: [], a: clamp(b.a | 0, 0, 7) };
  if (!GOODS[b.k]) return null;
  if (b.ty === 'bale' || b.ty === 'heap') o.ty = b.ty;
  o.k = b.k;
  o.n = clamp(b.n | 0, 1, b.ty === 'heap' ? HEAP : 20);
  o.q = clamp(num(b.q, 0.5));
  if (b.ty === 'bale' && b.w) {
    o.w = 1;
    o.wt = num(b.wt);
  }
  return o;
}
const stuff = (b) => (b.l ? b.l : [['goods', b.k, b.n, b.q ?? 0.5]]);
const partName = ([t, k]) =>
  t === 'goods'
    ? GOODS[k.replace('*', '')]?.n
    : t === 'mat'
      ? MATS[k]?.n
      : t === 'seeds'
        ? _t('nasiona')
        : t === 'inv'
          ? PARTS[k]?.n.toLowerCase()
          : _t('narzędzia');
export const loadKind = (b) =>
  b.ty === 'lad'
    ? _t('drabina')
    : b.ty === 'bale'
      ? b.w
        ? _t('balot w folii')
        : _t('balot')
      : b.ty === 'pal'
        ? b.e > 1
          ? _t('stos palet')
          : _t('paleta')
        : b.ty === 'heap'
          ? _t('hałda')
          : b.ty === 'sack'
            ? _t('worek')
            : _t('big bag');
export const loadName = (b) => {
  const l = stuff(b);
  if (b.ty === 'lad') return _t('drabina');
  if (!l.length) return b.e > 1 ? _t`stos palet: ${b.e}` : _t('pusta paleta');
  return `${loadKind(b)}: ${partName(l[0])} ${l[0][2]}${l.length > 1 ? _t(' i inne') : ''}`;
};

const PALS = new Map();
function pallets(n) {
  // stos pustych palet w jednym rysowaniu
  if (!PALS.has(n)) {
    const k = new Kit(4),
      G = new THREE.Group();
    for (let i = 0; i < n; i++) k.at(0, i * 0.14, 0, ((i * 7) % 5) * 0.03 - 0.06, pallet);
    k.build(G);
    PALS.set(n, G);
  }
  return PALS.get(n).clone();
}
export class Loads {
  /* ---------- udźwig: taczka i przyczepka obok ciebie działają jak większa torba ---------- */
  carts(f) {
    const l = [],
      m = this.me.G.position;
    for (const v of this.s.veh) {
      if (!VEH[v.t].hold || (v.f || null) !== f || this.farmAt(v.x, v.z) !== f) continue;
      let ok = Math.hypot(m.x - v.x, m.z - v.z) < 6;
      if (!ok) for (const { G } of this.O.values()) if (Math.hypot(G.position.x - v.x, G.position.z - v.z) < 6) ok = true;
      if (ok) l.push(v);
    }
    return l;
  }
  simCarts(dt) {
    if ((this.crT = (this.crT || 0) - dt) > 0) return;
    this.crT = 0.35;
    if (this.s.tools.barrow) {
      // dawniej taczka była narzędziem w torbie
      delete this.s.tools.barrow;
      this.spawnVeh('barrow');
      this.tx('v', 's');
      this.say('toast', _t('Taczka stoi teraz na dworze, przy porcie. Podejdź i weź ją za rączki.'));
    }
    const all = this.s.veh.filter((v) => VEH[v.t].hold);
    if (!all.length) return;
    const by = new Map();
    for (const v of all) {
      const f = v.f || null;
      if (!by.has(f)) by.set(f, new Set(this.carts(f)));
      const near = by.get(f).has(v);
      if (near && v.st && bulk(v.st))
        this.withF(f, () => {
          // wracasz do wózka: to, co na nim leży, znów masz pod ręką
          v.pt = {};
          for (const [t, k, n] of this.all(v.st)) {
            this.take1(t, k, n, v.st.gq?.[k]);
            v.pt[t + ':' + k] = n;
          }
          v.st = null;
          this.tx('s', 'v');
        });
      if (!near && (v.nr || (v.nr === undefined && v.pt)))
        this.withF(f, () => {
          // odchodzisz: na wózku zostaje to, co na niego położono, a potem nadmiar ponad udźwig
          const T = (v.st ||= {}),
            put = this.onCart(v, this.s);
          v.pt = null;
          for (const [t, k, n] of put) {
            const q = Math.min(n, Math.floor((VEH[v.t].hold - bulk(T)) / SIZE[t] + 1e-6));
            if (q < 1) continue;
            stPut(T, t, k, q, this.s.gq[k]);
            inc(this.s[t], k, -q);
          }
          let over = bulk(this.s) - this.bagMax(f);
          const l = this.all(this.s).sort((a, b) => b[2] * SIZE[b[0]] - a[2] * SIZE[a[0]]);
          for (const [t, k, n] of l) {
            const room = VEH[v.t].hold - bulk(T),
              q = Math.min(n, Math.ceil(Math.min(over, room) / SIZE[t]));
            if (over <= 0 || room <= 0 || q < 1) break;
            stPut(T, t, k, q, this.s.gq[k]);
            inc(this.s[t], k, -q);
            over -= q * SIZE[t];
          }
          if (!bulk(T)) v.st = null;
          this.tx('s', 'v');
        });
      v.nr = near;
    }
  }
  // to, co leży na wózku stojącym obok: część wspólnego zapasu, z której jeszcze nie skorzystano
  onCart(v, S) {
    return Object.entries(v.pt || {})
      .map(([e, n]) => {
        const i = e.indexOf(':'),
          t = e.slice(0, i),
          k = e.slice(i + 1);
        return [t, k, Math.min(n, (S[t] && S[t][k]) || 0)];
      })
      .filter((e) => e[2] > 0 && SIZE[e[0]]);
  }
  c_cart(pl, i, l) {
    // z torby na wózek (l: lista rzeczy) albo z wózka do torby (bez listy)
    const v = this.veh(i);
    if (!v || !VEH[v.t].hold || (v.f || null) !== this.cf || Math.hypot(v.x - pl.x, v.z - pl.z) > 5) return;
    if (!Array.isArray(l)) v.pt = null;
    else {
      const P = (v.pt ||= {});
      let room = VEH[v.t].hold - this.onCart(v, this.s).reduce((s, e) => s + e[2] * SIZE[e[0]], 0);
      for (const [t, k, n] of l.slice(0, 40)) {
        const have = SIZE[t] && typeof k === 'string' && Object.hasOwn(this.s[t], k) ? this.s[t][k] : 0,
          was = Math.min(P[t + ':' + k] || 0, have),
          q = Math.min(FL(num(n)), have - was, Math.floor(room / (SIZE[t] || 1) + 1e-6));
        if (q < 1) continue;
        P[t + ':' + k] = was + q;
        room -= q * SIZE[t];
      }
    }
    this.tx('v');
    this.say('fx', v.x, 0.7, v.z, 6, '#d3a06c', 1, 0.09);
  }
  // przyciski przy wózku: [połóż na nim kolejne rzeczy, zabierz z niego]
  cartActs(v) {
    const on = this.onCart(v, this.v),
      n = Math.ceil(on.reduce((s, e) => s + e[2] * SIZE[e[0]], 0)),
      was = new Map(on.map((e) => [e[0] + ':' + e[1], e[2]])),
      up = this.surplus()
        .map(([t, k, q]) => [t, k, q - (was.get(t + ':' + k) || 0)])
        .filter((e) => e[2] > 0),
      free = VEH[v.t].hold - n;
    return [
      up.length && free >= 1
        ? { label: _t('Połóż rzeczy'), sub: _t`z torby, wolne ${free}`, time: 0.6, cmd: ['cart', v.i, up], once: 1 }
        : null,
      on.length ? { label: _t('Weź do torby'), sub: _t`z wózka ${n}`, time: 0.6, cmd: ['cart', v.i], once: 1 } : null,
    ].filter(Boolean);
  }
  take1(t, k, n, q) {
    if (t === 'goods') this.gain(k, n, q ?? 0.5);
    else inc(this.s[t], k, n);
  }
  tired() {
    return this.me.G.position.x < 250 && bulk(this.v) >= this.bagMax();
  }
  /* ---------- wózek ręczny ---------- */
  pushed(id = this.myId) {
    return this.s.veh.find((v) => v.pu === id);
  }
  c_push(pl, i) {
    const v = this.veh(i);
    if (!v || !VEH[v.t].push || v.pu || Math.hypot(v.x - pl.x, v.z - pl.z) > 3 || this.pushed(pl.id)) return;
    if (this.s.ani.some((a) => a.held === pl.id || a.ride === pl.id) || this.loadOn('p' + pl.id)) return;
    v.pu = pl.id;
    this.tx('v');
  }
  c_unpush(pl) {
    const v = this.pushed(pl.id);
    if (!v) return;
    v.pu = null;
    this.tx('v');
  }
  /* ---------- ładunki ---------- */
  bag(i) {
    return this.s.bags.find((b) => b.i === i);
  }
  loadOn(on) {
    return this.s.bags.find((b) => b.on === on);
  }
  // zajęte miejsca: balot to pół miejsca, bo baloty układa się w dwie warstwy
  used(i) {
    return this.s.bags.reduce((s, b) => s + (b.on === 'v' + i ? sizeOf(b) : 0), 0);
  }
  addLoad(o, x, z) {
    const f = this.farmAt(x, z);
    const b = { i: this.s.nid++, ...o, x, z, on: o.on || null, ...(f ? { f } : {}) };
    this.s.bags.push(b);
    this.tx('g', 's');
    return b;
  }
  dropLoad(b) {
    const i = this.s.bags.indexOf(b);
    if (i >= 0) this.s.bags.splice(i, 1);
  }
  // po wyjęciu czegoś: pusty worek, balot i big bag znikają, a paleta zostaje
  trimLoad(b) {
    if (b.ty === 'pal') this.relook(b);
    else if (b.ty === 'lad') return;
    else if (b.l ? !b.l.length : b.n <= 0) this.dropLoad(b);
    this.settle();
  }
  // czy na tym, czym podnoszę, jest jeszcze miejsce
  roomOn(on, b) {
    const v = on[0] === 'v' && this.veh(+on.slice(1));
    return v && VEH[v.t].cap > 0 ? this.used(v.i) + sizeOf(b) <= VEH[v.t].cap : !this.loadOn(on);
  }
  lifter(pl) {
    // czym gracz może teraz podnieść ładunek: [gdzie trafi, czy wszystko]
    const v = this.s.veh.find((q) => q.dr === pl.id);
    if (v) return v.t === 'loader' && v.at !== 'l' ? ['v' + v.i, 1] : null;
    const w = this.pushed(pl.id);
    return w ? ['v' + w.i, 1] : ['p' + pl.id, 0];
  }
  where(b) {
    const v = b.on && b.on[0] === 'v' && this.veh(+b.on.slice(1));
    return v ? [v.x, v.z] : [b.x, b.z];
  }
  c_bag(pl, i) {
    const b = this.onTop(this.bag(i)),
      L = this.lifter(pl);
    if (!b || !L || b.ty === 'heap' || (!L[1] && b.ty !== 'bale' && b.ty !== 'sack' && b.ty !== 'lad') || !this.roomOn(L[0], b)) return;
    if (b.on && !(b.on[0] === 'v' && VEH[this.veh(+b.on.slice(1))?.t]?.cap > 1)) return;
    const [x, z] = this.where(b);
    if (Math.hypot(x - pl.x, z - pl.z) > 4.5) return;
    if (!L[1] && (b.y || 0) > pl.y + 1.4) return this.say('to', pl.id, _t('Za wysoko. Podstaw drabinę albo wejdź po workach.'));
    b.on = L[0];
    delete b.y;
    delete b.o;
    this.settle();
    this.tx('g');
  }
  c_lift(pl, n) {
    // paleta ze statku na widły albo taczkę
    const p = this.s.pal.find((q) => q.i === n),
      L = this.lifter(pl);
    if (!p || !L || !L[1] || !this.roomOn(L[0], { ty: 'pal', l: [] }) || p.t[0] === 'A' || p.t[0] === 'V') return;
    const l = (p.t === 'box' ? p.l : [[p.t, p.n]])
      .map(([id, q]) => {
        const [t, k] = id.split(':');
        return CODE[t] && [CODE[t], k, q, ...(t === 'F' ? [0.45] : [])];
      })
      .filter(Boolean);
    this.s.pal.splice(this.s.pal.indexOf(p), 1);
    const w = l.findIndex((q) => q[0] === 'mat' && q[1] === 'pallet'),
      e = w < 0 ? 0 : l.splice(w, 1)[0][2]; // zamówione puste palety
    const b = {
      i: this.s.nid++,
      ty: 'pal',
      l,
      lk: l.length && p.t !== 'M:pallet' ? p.t : 'box',
      x: pl.x,
      z: pl.z,
      on: L[0],
      ...(p.f ? { f: p.f } : {}),
    };
    if (!l.length) b.e = Math.min(10, e);
    this.s.bags.push(b);
    if (e > (b.e || 0)) this.empties(e - (b.e || 0), SPOTS[n][0] + 0.5, SPOTS[n][1] + 0.5);
    inc(this.st, 'unp');
    this.tx('p', 'g', 's');
  }
  c_bagdown(pl, i, x, z) {
    const b = this.bag(i);
    if (!b || !b.on || Math.hypot(x - pl.x, z - pl.z) > (b.ty === 'sack' ? 6.6 : 4)) return;
    if (b.ty === 'lad') {
      if (!this.putLadder(b, pl, x, z)) this.say('to', pl.id, _t('Drabina się tu nie zmieści. Cofnij się albo stań obok.'));
      return;
    }
    if (b.ty === 'sack') {
      if (!this.stackSack(b, x, z, pl.r, pl.y)) return this.say('to', pl.id, this.rowNo || _t('Tu worek się nie zmieści.'));
      b.tf = this.t + 0.7;
      // rzucony leci łukiem, odłożony tylko opada z rąk
      this.say('sack', b.i, +(pl.x + Math.sin(pl.r) * 0.5).toFixed(2), +(pl.y + 0.8).toFixed(2), +(pl.z + Math.cos(pl.r) * 0.5).toFixed(2));
      return;
    }
    const from = b.on,
      up = this.stackAt(b, x, z, from[0] === 'p' || VEH[this.veh(+from.slice(1))?.t]?.push);
    if (!up && b.ty !== 'sack') {
      // stos pełny albo coś już tu leży: stawiam tuż obok
      const at = this.clearSpot(x, z);
      if (!at) return this.say('to', pl.id, _t('Tu nie ma już miejsca. Odstaw obok.'));
      [x, z] = at;
    }
    if (up && isEmpty(b)) {
      // pusta paleta dołącza do stosu pustych
      const t = this.s.bags
        .filter((q) => q !== b && !q.on && isEmpty(q) && Math.hypot(q.x - up[0], q.z - up[1]) < 0.3)
        .sort((p, q) => (q.y || 0) - (p.y || 0))[0];
      if (t && this.heapUp(b, t)) return;
      if (t) return this.say('to', pl.id, _t`Stos jest pełny. Zostało: ${b.e}.`);
    }
    b.on = null;
    const ok = this.isLand(FL(x), FL(z));
    b.x = ok ? x : pl.x;
    b.z = ok ? z : pl.z;
    delete b.y;
    if (up) [b.x, b.z, b.y] = up;
    else if (b.ty === 'sack') {
      const [X, y, Z] = this.pileSpot(b.x, b.z, b);
      if (this.isLand(FL(X), FL(Z))) [b.x, b.y, b.z] = [X, y, Z];
      this.say('sack', b.i, +(pl.x + Math.sin(pl.r) * 0.5).toFixed(2), 0.9, +(pl.z + Math.cos(pl.r) * 0.5).toFixed(2));
    }
    this.tx('g');
  }
  clearSpot(x, z) {
    const free = (a, c) =>
      this.isLand(FL(a), FL(c)) &&
      !this.s.bags.some((q) => !q.on && q.ty !== 'heap' && q.ty !== 'sack' && Math.hypot(q.x - a, q.z - c) < 0.72);
    if (free(x, z)) return [x, z];
    for (const r of [0.9, 1.3])
      for (let j = 0; j < 8; j++) {
        const a = x + Math.sin(j * 0.785) * r,
          c = z + Math.cos(j * 0.785) * r;
        if (free(a, c) && this.free(a, c, 0.3, 3)) return [a, c];
      }
    return null;
  }
  c_bagon(pl, i, t) {
    const b = this.bag(i),
      v = this.veh(t);
    const e = b && isEmpty(b) && this.s.bags.find((q) => q.on === 'v' + t && isEmpty(q) && (q.e || 1) < 10);
    if (e && b.on && VEH[v?.t]?.cap > 0 && this.heapUp(b, e)) return;
    if (!b || !b.on || !v || v.bk || !(VEH[v.t].cap > 0) || this.used(t) + sizeOf(b) > VEH[v.t].cap) return;
    b.on = 'v' + t;
    delete b.y;
    delete b.o;
    this.tx('g');
  }
  // ile gracz jeszcze udźwignie
  spare() {
    return Math.max(0, this.bagMax(this.cf) - bulk(this.s));
  }
  c_bagtake(pl, i) {
    const b = this.bag(i);
    if (!b || (b.on && b.on[0] === 'p')) return;
    const [x, z] = this.where(b);
    if (Math.hypot(x - pl.x, z - pl.z) > 4.5) return;
    let free = this.spare(),
      got = 0,
      say = '';
    for (const e of [...stuff(b)]) {
      const s = SIZE[e[0]] || 0,
        q = Math.min(e[2], b.l ? 999 : 10, s ? Math.floor(free / s + 1e-6) : 999);
      if (q < 1) continue;
      this.take1(e[0], e[1], q, e[3]);
      free -= q * s;
      got += q;
      say ||= `+${q} ${partName(e)}`;
      if (b.l) {
        e[2] -= q;
        if (e[2] <= 0) b.l.splice(b.l.indexOf(e), 1);
      } else b.n -= q;
    }
    if (!got) return this.say('to', pl.id, _t('Więcej nie udźwigniesz. Podstaw taczkę albo odłóż coś.'));
    delete b.w; // rozcięta folia już nie chroni
    this.trimLoad(b);
    this.tx('g', 's');
    this.say('pop', x, 1.3, z, say);
  }
  c_bagin(pl, i, x, z) {
    // cały ładunek prosto do skrzyni albo magazynu
    const b = this.bag(i),
      B = Number.isInteger(x) && Number.isInteger(z) && this.boxAt(x, z);
    if (!b || !B || (b.f || null) !== this.cf || Math.hypot(pl.x - B.x, pl.z - B.z) > B.r + 3) return;
    const T = (B.p.st ||= {});
    let n = 0;
    for (const e of [...stuff(b)]) {
      if (B.only && !(e[0] === 'goods' && B.only(e[1]))) continue;
      if (!SIZE[e[0]]) {
        this.take1(e[0], e[1], e[2]);
        b.l.splice(b.l.indexOf(e), 1);
        n++;
        continue;
      }
      const q = Math.min(e[2], Math.floor((B.cap - bulk(T)) / SIZE[e[0]] + 1e-6));
      if (q < 1) continue;
      stPut(T, e[0], e[1], q, e[3]);
      n += q;
      if (b.l) {
        e[2] -= q;
        if (e[2] <= 0) b.l.splice(b.l.indexOf(e), 1);
      } else b.n -= q;
    }
    if (!n) return this.say('to', pl.id, B.only ? _t('Silos przyjmuje tylko plony.') : _t`${B.n}: brak miejsca.`);
    this.trimLoad(b);
    if (B.b) this.tx('b');
    else this.tc(x, z);
    this.tx('g', 's');
    this.say('pop', B.x, 1.8, B.z, `${B.n}: +${n}`);
  }
  c_bagfeed(pl, i, x, z) {
    // karma z ładunku albo z łyżki do koryta lub żłobu
    const v = i < 0 ? this.veh(-i) : null,
      b = v ? v.bk : this.bag(i),
      h = this.feeder(x, z);
    if (!b || !b.k || !h || !FEED.includes(b.k) || Math.hypot(pl.x - x, pl.z - z) > 5) return;
    const per = b.k === 'hay' ? 2 : 4,
      n = Math.min(b.n, Math.ceil((h.cap - (h.p.f || 0)) / per));
    if (n < 1) return;
    const q = this.s.gq[b.k];
    this.s.gq[b.k] = b.q ?? 0.5;
    this.pourFeed(h.p, b.k, n, h.cap, pl);
    if (q === undefined) delete this.s.gq[b.k];
    else this.s.gq[b.k] = q;
    b.n -= n;
    delete b.w;
    if (b.n <= 0) {
      if (v) v.bk = null;
      else this.dropLoad(b);
    }
    inc(this.st, 'feed');
    if (h.b) this.tx('b');
    else this.tc(h.x, h.z);
    this.tx('g', 'v', 's');
    this.say('pop', x, 1.4, z, _t('karma'));
  }
  feeder(x, z, r = 1.2) {
    // koryto w pobliżu albo budynek ze żłobem
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const X = FL(x) + i,
          Z = FL(z) + j,
          p = this.find(X, Z, 'trough');
        if (p && Math.hypot(X + 0.5 - x, Z + 0.5 - z) < r) return { p, x: X, z: Z, cap: 40 };
      }
    const b = this.s.bld.find((q) => q.s >= 4 && { coop: 1, barn: 1, stable: 1 }[q.t] && BL.inside(q, x, z, 0.7));
    return b ? { p: this.crib(b), b, cap: 60 } : null;
  }
  loadValue(b) {
    return stuff(b).reduce((s, [t, k, n, q]) => s + (t === 'goods' ? n * this.price(k, q ?? 0.5) : 0), 0);
  }
  c_sellbags(pl, on) {
    if (typeof on !== 'string' || Math.hypot(pl.x - this.saleAt[0], pl.z - this.saleAt[1]) > 9) return;
    let v = 0,
      n = 0;
    if (on[0] === 'b') {
      const w = this.veh(+on.slice(1));
      if (!w || !this.tows(pl, w) || !w.bk) return;
      v = w.bk.n * this.price(w.bk.k, w.bk.q ?? 0.5);
      w.bk = null;
      this.tx('v');
    } else {
      const l = this.s.bags.filter((b) => b.on === on && (b.f || null) === this.cf);
      if (!l.length) {
        this.say('to', pl.id, _t('Ten ładunek należy do innej wyspy.'));
        return;
      }
      for (const b of l) {
        const w = this.loadValue(b);
        if (!w) continue;
        v += w;
        n++;
        if (b.l) b.l = b.l.filter((e) => e[0] !== 'goods');
        else b.n = 0;
        this.trimLoad(b);
      }
      if (!v) return this.say('to', pl.id, _t('Skup nie przyjmuje materiałów ani części.'));
    }
    this.s.coins += v;
    inc(this.st, 'sold');
    inc(this.st, 'soldbag', n);
    this.tx('g', 's');
    this.say('pop', this.saleAt[0], 2.6, this.saleAt[1], '+' + v);
    this.say('fx', this.saleAt[0], 1.2, this.saleAt[1] + 0.6, 12, '#f2b92c', 1.8, 0.12);
  }
  /* ---------- łyżka ---------- */
  c_vtool(pl, i) {
    const v = this.veh(i);
    if (!v || v.t !== 'loader' || v.dr !== pl.id || this.loadOn('v' + i)) return;
    if (v.bk) return this.say('to', pl.id, _t('Najpierw wysyp łyżkę.'));
    if (v.at === 'l') delete v.at;
    else v.at = 'l';
    this.tx('v');
  }
  // co leży przed łyżką: obornik albo hałda
  loose(x, z, k) {
    for (const e of this.s.items) if (e.k === 'dung' && (!k || k === 'dung') && Math.hypot(e.x - x, e.z - z) < 1.05) return e;
    for (const b of this.s.bags) if (b.ty === 'heap' && (!k || b.k === k) && Math.hypot(b.x - x, b.z - z) < 1.15) return b;
    return null;
  }
  c_scoop(pl, x, z, i) {
    const v = this.veh(i);
    if (!v || v.dr !== pl.id || v.at !== 'l' || Math.hypot(x - pl.x, z - pl.z) > 3.5) return;
    let got = 0;
    for (let j = 0; j < 6; j++) {
      const free = BUCKET - (v.bk ? v.bk.n : 0),
        e = free > 0 && this.loose(x, z, v.bk && v.bk.k);
      if (!e) break;
      const n = Math.min(free, e.n || 1, 14 - got);
      if (n < 1) break;
      const q = e.q ?? 0.5;
      v.bk ||= { k: e.k, n: 0, q };
      v.bk.q = +((v.bk.q * v.bk.n + q * n) / (v.bk.n + n)).toFixed(3);
      v.bk.n += n;
      got += n;
      if (e.ty) {
        e.n -= n;
        if (e.n <= 0) this.dropLoad(e);
      } else if ((e.n || 1) > n) e.n -= n;
      else this.s.items.splice(this.s.items.indexOf(e), 1);
    }
    if (!got) return;
    this.tx('i', 'g', 'v');
    if (v.bk.n >= BUCKET) this.say('pop', x, 1.2, z, _t('łyżka pełna'));
    this.say('fx', x, 0.2, z, 5, GOODS[v.bk.k].c || '#7d5237', 1, 0.1);
  }
  // hałda: dosypuje do tej, która już leży obok
  addHeap(k, n, q, x, z) {
    const f = this.farmAt(x, z);
    while (n > 0) {
      const h = this.s.bags.find(
        (b) => b.ty === 'heap' && b.k === k && b.n < HEAP && (b.f || null) === f && Math.hypot(b.x - x, b.z - z) < 1.6,
      );
      if (!h) {
        const m = Math.min(n, HEAP);
        for (let j = 0; j < 12 && this.s.bags.some((b) => b.ty === 'heap' && Math.hypot(b.x - x, b.z - z) < 1.4); j++) {
          x += Math.sin(j * 2.4) * 0.7;
          z += Math.cos(j * 2.4) * 0.7;
        }
        this.addLoad({ ty: 'heap', k, n: m, q }, x, z);
        n -= m;
        continue;
      }
      const m = Math.min(n, HEAP - h.n);
      h.q = +(((h.q ?? 0.5) * h.n + q * m) / (h.n + m)).toFixed(3);
      h.n += m;
      n -= m;
    }
    this.tx('g');
  }
  c_tipb(pl, i, w, a, b) {
    // opróżnia łyżkę: g na ziemię, c na wózek, b do skrzyni, p rozrzuca obornik po grządkach
    const v = this.veh(i),
      B = v && v.bk;
    if (!B || !this.tows(pl, v)) return;
    const tip = VEH[v.t].bulk,
      [x, z] = tip ? this.back(v) : [pl.x + Math.sin(pl.r) * 1.8, pl.z + Math.cos(pl.r) * 1.8];
    if (w === 'c') {
      const u = this.veh(a);
      if (!u || Math.hypot(u.x - pl.x, u.z - pl.z) > 5) return;
      if (VEH[u.t].bulk) {
        if (!this.pour(u, B, pl)) return;
      } else {
        const T = (u.st ||= {}),
          // gdy stoisz obok, na wózku leży wszystko ponad twój udźwig
          n = Math.min(B.n, FL(u.nr ? this.spare() : VEH[u.t].hold - bulk(T)));
        if (!(VEH[u.t].hold > 0) || n < 1) return this.say('to', pl.id, _t('Wózek jest pełny.'));
        if (u.nr) {
          // stoisz obok, więc towar jest od razu pod ręką, ale leży na wózku
          this.gain(B.k, n, B.q ?? 0.5);
          const P = (u.pt ||= {}),
            e = 'goods:' + B.k;
          P[e] = Math.min(P[e] || 0, this.s.goods[B.k] - n) + n;
        } else stPut(T, 'goods', B.k, n, B.q);
        if (!bulk(T)) u.st = null;
        B.n -= n;
      }
    } else if (w === 'b') {
      const S = Number.isInteger(a) && Number.isInteger(b) && this.boxAt(a, b);
      if (!S || Math.hypot(pl.x - S.x, pl.z - S.z) > S.r + 3) return;
      const T = (S.p.st ||= {}),
        n = Math.min(B.n, FL(S.cap - bulk(T)));
      if (S.only && !S.only(B.k)) return this.say('to', pl.id, _t('Silos przyjmuje tylko plony.'));
      if (n < 1) return this.say('to', pl.id, _t`${S.n}: brak miejsca.`);
      if (S.silo) this.say('silo', S.x, S.z);
      stPut(T, 'goods', B.k, n, B.q);
      B.n -= n;
      if (S.b) this.tx('b');
      else this.tc(a, b);
    } else if (w === 'p') {
      if (B.k !== 'dung') return;
      let n = 0;
      for (const [X, Z] of this.poorPlots(x, z)) {
        if (B.n < 1) break;
        const p = this.at(X, Z);
        p.q = Math.min(1, p.q + 0.45);
        B.n--;
        n++;
        this.tc(X, Z);
      }
      if (!n) return;
      this.say('pop', x, 1.2, z, _t`nawiezione grządki: ${n}`);
    } else {
      const ok = this.isLand(FL(x), FL(z));
      this.addHeap(B.k, B.n, B.q ?? 0.5, ok ? x : pl.x, ok ? z : pl.z);
      B.n = 0;
    }
    if (tip) this.say('tip', v.i);
    if (B.n < 1) v.bk = null;
    this.tx('v', 's');
    if (!tip) this.say('fx', x, 0.7, z, 8, GOODS[B.k].c || '#7d5237', 1.1, 0.11);
  }
  poorPlots(x, z) {
    const l = [];
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const p = this.find(FL(x) + i, FL(z) + j, 'plot');
        if (p && p.q < 0.8) l.push([FL(x) + i, FL(z) + j]);
      }
    return l;
  }
  /* ---------- prasa: kosi trawę i zwija ją w baloty ---------- */
  c_vmow(pl, i, l) {
    const v = this.veh(i);
    if (!v || v.t !== 'baler' || !Array.isArray(l) || !this.s.veh.some((q) => q.dr === pl.id && q.h === i)) return;
    if (this.ck.snow > 0.4) return this.say('to', pl.id, _t('Pod śniegiem nie ma trawy na siano.'));
    const T = (v.tk ||= { k: 'hay', n: 0, q: 0.5 });
    for (const [a, b] of l.slice(0, 5)) {
      const x = a | 0,
        z = b | 0;
      if (this.at(x, z) || !this.okCell(x, z, 'plot') || this.grassAt(x, z) < 0.3) continue;
      this.C.set(key(x, z), { t: 'mown', r: 0, back: 110 });
      this.tc(x, z);
      T.n += this.ck.s === 2 ? 1 : 2;
      this.say('fx', x + 0.5, 0.2, z + 0.5, 3, '#8ccb54', 1, 0.08);
    }
    if (T.n >= BALE) {
      T.n -= BALE;
      const r = v.r,
        x = v.x - Math.sin(r) * 1.5,
        z = v.z - Math.cos(r) * 1.5,
        ok = this.isLand(FL(x), FL(z));
      const b = this.addLoad({ ty: 'bale', k: 'hay', n: BALE, q: this.wx.rain > 0.2 ? 0.3 : 0.55 }, ok ? x : v.x, ok ? z : v.z);
      inc(this.st, 'bale');
      if (this.s.mat.film > 0) {
        // prasa sama owija, dopóki masz folię w torbie
        inc(this.s.mat, 'film', -1);
        this.film(b);
        this.tx('s');
      }
      this.say('pop', x, 1.2, z, b.w ? _t('balot w folii') : _t('balot siana'));
    }
    this.tx('v');
  }
  /* ================= podpowiedzi ================= */
  nearVeh(x, z, r, fn) {
    let b = null,
      bd = r;
    for (const u of this.s.veh) {
      const g = fn(u) && this.VV?.get(u.i)?.G.position;
      if (!g) continue;
      const d = Math.hypot(g.x - x, g.z - z);
      if (d < bd) {
        bd = d;
        b = u;
      }
    }
    return b;
  }
  nearLoad(x, z, r, fn = () => true) {
    let b = null,
      bd = r;
    for (const q of this.s.bags) {
      if (q.on && (q.on[0] === 'p' || !(VEH[this.veh(+q.on.slice(1))?.t]?.cap > 1))) continue;
      if (!fn(q)) continue;
      const g = q.on ? this.BG?.get(q.i)?.position : q,
        d = g ? Math.hypot(g.x - x, g.z - z) - (q.on ? 0.5 : 0) - (q.y || 0) * 0.2 : 99;
      if (d < bd) {
        bd = d;
        b = q;
      }
    }
    return b;
  }
  nearBoxAt(x, z) {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const B = this.boxAt(FL(x) + i, FL(z) + j);
        if (B) return [FL(x) + i, FL(z) + j, B];
      }
    return null;
  }
  // co zrobić z niesionym ładunkiem w punkcie x, z
  scanLoad(b, x, z, o = {}) {
    const s = loadKind(b),
      A = { x, z, once: 1 },
      row = b.ty === 'sack' ? this.rowSpot(b, x, z, this.look, this.gy) : null,
      no = b.ty === 'sack' && !row ? this.rowNo : null,
      far = b.ty === 'sack' && o.hand && Math.hypot(x - this.me.G.position.x, z - this.me.G.position.z) > 1.95,
      dn = {
        ...A,
        label: far ? _t('Rzuć') : (row ? row[4] > 1 : this.stackAt(b, x, z, !!o.hand)) ? _t('Na stos') : _t('Odłóż'),
        sub: row && row[4] > 1 ? _t`worek ${row[4]} z ${row[5]}` : s,
        time: 0.5,
        cmd: ['bagdown', b.i, x, z],
        ...(no ? { miss: no } : {}),
      },
      on = b.on;
    if (b.ty === 'lad' && o.hand) return [{ ...dn, label: _t('Postaw'), sub: _t('drabina') }, null];
    if (this.atSale(o.sale || 4.5) && this.loadValue(b))
      return [{ ...A, label: _t('Sprzedaj'), sub: s, time: 1.2, cmd: ['sellbags', on] }, dn];
    const t = this.nearVeh(x, z, 2.3, (u) => VEH[u.t].cap > 0 && 'v' + u.i !== on && !u.pu);
    if (t) {
      const full =
        !!t.bk ||
        (this.used(t.i) + sizeOf(b) > VEH[t.t].cap &&
          !(isEmpty(b) && this.s.bags.some((q) => q.on === 'v' + t.i && isEmpty(q) && (q.e || 1) < 10)));
      return [
        {
          ...A,
          label: _t('Na przyczepę'),
          sub: full ? _t('brak miejsca') : _t`${s}, zajęte ${this.used(t.i)} z ${VEH[t.t].cap}`,
          time: 0.9,
          cmd: ['bagon', b.i, t.i],
          miss: t.bk ? _t('Na przyczepie leży towar luzem. Najpierw go wysyp.') : full ? _t('Przyczepa jest pełna.') : null,
          ...(o.hop ? { run: () => this.jump() } : {}),
        },
        dn,
      ];
    }
    const h = b.k && FEED.includes(b.k) && this.feeder(x, z);
    if (h && (h.p.f || 0) < h.cap - 4)
      return [{ ...A, label: _t('Do koryta'), sub: _t`${Math.ceil(h.p.f || 0)} z ${h.cap}`, time: 1, cmd: ['bagfeed', b.i, x, z] }, dn];
    const B = !isEmpty(b) && b.ty !== 'lad' && this.nearBoxAt(x, z);
    if (B && (!B[2].only || (b.k && B[2].only(b.k)))) {
      return [
        { ...A, label: B[2].silo ? _t('Do silosa') : _t('Do środka'), sub: B[2].n.toLowerCase(), time: 1, cmd: ['bagin', b.i, B[0], B[1]] },
        dn,
      ];
    }
    return [dn, null];
  }
  scanLoader(v) {
    const m = this.me.G.position,
      fx = Math.sin(this.vr),
      fz = Math.cos(this.vr),
      x = m.x + fx * 1.75,
      z = m.z + fz * 1.75,
      A = { x, z, once: 1 },
      sw = { ...A, label: v.at === 'l' ? _t('Widły') : _t('Łyżka'), sub: _t('zmień'), time: 0.6, cmd: ['vtool', v.i] };
    if (v.at === 'l') {
      const B = v.bk;
      if (!B) return [{ ...A, label: _t('Łyżka'), sub: _t('wjedź w obornik albo hałdę'), time: 0 }, sw];
      const s = `${GOODS[B.k].n} ${B.n}`,
        dn = { ...A, label: _t('Wysyp'), sub: s, time: 0.6, cmd: ['tipb', v.i, 'g'] };
      const u = this.nearVeh(x, z, 2.2, (q) => VEH[q.t].hold > 0 || VEH[q.t].bulk > 0);
      if (u)
        return [
          {
            ...A,
            label: VEH[u.t].bulk || u.t === 'cart' ? _t('Na przyczepę') : _t('Na taczkę'),
            sub: s,
            time: 0.8,
            cmd: ['tipb', v.i, 'c', u.i],
          },
          dn,
        ];
      if (this.atSale(5.5) && B.k !== 'dung') return [{ ...A, label: _t('Sprzedaj'), sub: s, time: 1, cmd: ['sellbags', 'b' + v.i] }, dn];
      const h = FEED.includes(B.k) && this.feeder(x, z);
      if (h && (h.p.f || 0) < h.cap - 4) return [{ ...A, label: _t('Do koryta'), sub: s, time: 0.8, cmd: ['bagfeed', -v.i, x, z] }, dn];
      const q = this.nearBoxAt(x, z);
      if (q && (!q[2].only || q[2].only(B.k)))
        return [{ ...A, label: q[2].silo ? _t('Do silosa') : _t('Do środka'), sub: s, time: 0.8, cmd: ['tipb', v.i, 'b', q[0], q[1]] }, dn];
      if (B.k === 'dung' && this.poorPlots(x, z).length)
        return [{ ...A, label: _t('Nawieź'), sub: _t('grządki przed łyżką'), time: 0.8, cmd: ['tipb', v.i, 'p'] }, dn];
      return [dn, null];
    }
    const c = this.loadOn('v' + v.i);
    if (c) return this.scanLoad(c, x, z, { sale: 5.5 });
    const b = this.nearLoad(x, z, 1.7, (q) => q.ty !== 'heap');
    if (b)
      return [{ x: b.x, z: b.z, once: 1, label: b.on ? _t('Zdejmij') : _t('Podnieś'), sub: loadName(b), time: 0.8, cmd: ['bag', b.i] }, sw];
    const p = this.palNear(x, z);
    if (p) return [{ ...A, label: _t('Podnieś'), sub: _t('paleta ze statku'), time: 0.8, cmd: ['lift', p.i] }, sw];
    return [{ ...A, label: _t('Widły'), sub: _t('podjedź do balotu, palety albo big baga'), time: 0 }, sw];
  }
  palNear(x, z) {
    return this.s.pal.find((p) => p.t[0] !== 'A' && p.t[0] !== 'V' && Math.hypot(SPOTS[p.i][0] + 0.5 - x, SPOTS[p.i][1] + 0.5 - z) < 1.35);
  }
  // na piechotę z ładunkiem w rękach albo z taczką; null, gdy masz wolne ręce
  scanHands(m, fx, fz) {
    const w = this.pushed(),
      b = this.loadOn(w ? 'v' + w.i : 'p' + this.myId);
    if (!w && !b) return null;
    const [x, z] = w ? [m.x + fx * 1.75, m.z + fz * 1.75] : this.cellAt(b),
      off = { x, z, label: _t('Puść taczkę'), time: 0, cmd: ['unpush'], once: 1 };
    if (b) {
      // na taczkę wejdą cztery worki
      const more = w && b.ty === 'sack' && this.nearLoad(x, z, 1.4, (e) => e.ty === 'sack' && this.roomOn('v' + w.i, e));
      if (more)
        return [{ x: more.x, z: more.z, label: _t('Na taczkę'), sub: loadName(more), time: 0.7, cmd: ['bag', more.i], once: 1 }, off];
      const l = this.scanLoad(b, x, z, { hop: !w, hand: 1 });
      if (w && (l[0].label === _t('Odłóż') || l[0].label === _t('Na stos'))) l[1] = off;
      if (!w && b.ty === 'sack' && !l[1] && l[0].label !== _t('Rzuć')) {
        // rzut przed siebie bez wybierania kratki
        const t = this.nearCell(b, m.x + fx * 3.5, m.z + fz * 3.5, this.look, this.gy, 1);
        if (t)
          l[1] = { x: t[0], z: t[1], label: _t('Rzuć'), sub: _t('przed siebie'), time: 0.35, cmd: ['bagdown', b.i, t[0], t[1]], once: 1 };
      }
      return l;
    }
    const q = this.nearLoad(x, z, 1.4, (e) => e.ty !== 'heap');
    if (q) return [{ x: q.x, z: q.z, label: _t('Na taczkę'), sub: loadName(q), time: 1.2, cmd: ['bag', q.i], once: 1 }, off];
    const p = this.palNear(x, z);
    if (p) return [{ x, z, label: _t('Na taczkę'), sub: _t('paleta'), time: 1.2, cmd: ['lift', p.i], once: 1 }, off];
    return [{ ...off, sub: _t`niesiesz ${bulk(this.v)} z ${this.bagMax()}` }, null];
  }
  scanLoads(c, px, pz) {
    // wolne ręce: co można wziąć z ładunków leżących i stojących na przyczepach
    for (const b of this.s.bags) {
      const g = b.on ? this.BG?.get(b.i)?.position : b;
      if (!g || (b.on && b.on[0] === 'p') || Math.abs(g.x - px) > 2.5 || Math.abs(g.z - pz) > 2.5) continue;
      if (b.on && !(VEH[this.veh(+b.on.slice(1))?.t]?.cap > 0)) continue;
      const l = stuff(b),
        bad = this.spoils(b) ? (l[0] && l[0][1] === 'dung' ? _t(', rozpada się') : _t(', psuje się')) : '',
        kl = l.length === 1 && l[0][0] === 'goods' && l[0][3] !== undefined ? _t`, kl. ${qClass(l[0][3]) + 1}` : '',
        tk = { label: _t('Weź'), sub: loadName(b) + kl + bad, time: 0.8, cmd: ['bagtake', b.i] },
        up = b.on ? 0.35 : (b.y || 0) * 0.15;
      if (b.ty === 'lad') {
        // z góry się jej nie zabiera
        if (this.gy < 0.3) c(g.x, g.z, 0.3, { label: _t('Weź drabinę'), sub: _t('na ręce'), time: 0.6, cmd: ['bag', b.i], once: 1 }, 0.4);
        continue;
      }
      if (b.ty === 'sack' && !b.on && this.onTop(b) !== b) continue; // ze stosu bierze się zawsze z góry
      if (!b.on && b.y > this.gy + 1.4) {
        if (b.ty === 'sack')
          c(
            g.x,
            g.z,
            0.05,
            { label: _t('Weź'), sub: _t('za wysoko'), time: 0.8, miss: _t('Worek z góry jest za wysoko. Podstaw drabinę.') },
            0.35,
          );
        continue;
      }
      if (b.ty === 'bale')
        c(
          g.x,
          g.z,
          0.05 + up,
          {
            label: b.on ? _t('Zdejmij') : _t('Weź balot'),
            sub: b.w ? (b.k === 'sil' ? _t('kiszonka') : _t('kisi się')) : _t('na ręce') + bad,
            time: 1,
            cmd: ['bag', b.i],
            once: 1,
          },
          0.5,
          !b.w && b.k === 'hay' && this.v.mat.film > 0
            ? { label: _t('Owiń'), sub: _t('folią'), time: 2.5, cmd: ['wrap', b.i], once: 1 }
            : tk,
        );
      else if (b.ty === 'pal')
        c(
          g.x,
          g.z,
          0.05 + up,
          {
            ...(b.e > 1
              ? { label: _t('Weź paletę'), sub: _t`ze stosu, jest ${b.e}`, time: 0.6, cmd: ['pal1', b.i] }
              : {
                  label: _t('Paleta'),
                  sub: l.length ? loadName(b).slice(8) + bad : _t('pusta'),
                  time: 0,
                  run: () => this.app.open('box', { l: b.i }),
                  bg: b.i,
                }),
            once: 1,
          },
          0.45,
          l.length
            ? { ...tk, sub: _t('ile udźwigniesz') }
            : b.e > 1
              ? undefined
              : { label: _t('Weź paletę'), sub: _t('na ręce'), time: 0.5, cmd: ['pal1', b.i], once: 1 },
        );
      else if (b.ty === 'sack')
        c(g.x, g.z, 0.1 + up, { ...tk, sub: loadName(b).slice(7) + (bad || kl) }, 0.35, {
          label: _t('Na ręce'),
          sub: _t('worek'),
          time: 0.5,
          cmd: ['bag', b.i],
          once: 1,
        });
      else if (l.length) c(g.x, g.z, up, tk, 0.45);
    }
  }
  /* ================= wygląd ================= */
  viewLoads() {
    const bs = new Set(),
      sl = {};
    const rest = [],
      me = this.me.G.position,
      rad = (this.app.radius || 56) + 4;
    for (const b of this.s.bags) {
      if (b.ty === 'sack' && !b.on && !this.flyQ?.has(b.i) && !this.BG.get(b.i)?.fly) {
        if (Math.abs(b.x - me.x) < rad && Math.abs(b.z - me.z) < rad) rest.push(b);
        continue;
      }
      bs.add(b.i);
      let m = this.BG.get(b.i);
      const lk =
        b.ty === 'pal'
          ? b.l.length
            ? b.lk + Math.min(8, b.l[0][2])
            : 'pusta' + (b.e || 1)
          : b.ty === 'sack'
            ? b.l[0][0] + b.l[0][1]
            : b.w
              ? 'folia' + b.k
              : 0;
      if (m && m.lk !== lk) {
        this.root.remove(m);
        m = null;
      }
      if (!m) {
        m =
          b.ty === 'lad'
            ? ladder()
            : b.ty === 'bale'
              ? bale(b.w && (b.k === 'sil' ? '#4f6f4a' : '#f2f5f4'))
              : b.ty === 'heap'
                ? heap(GOODS[b.k].c || '#7d5237')
                : b.ty === 'pal'
                  ? b.l.length
                    ? cargo({ t: b.lk, n: b.l[0][2] })
                    : pallets(b.e || 1)
                  : b.ty === 'sack'
                    ? sackG(this.app.label3?.(b.l[0][0], b.l[0][1]))
                    : bigbag(b.k);
        m.lk = lk;
        this.root.add(m);
        this.BG.set(b.i, m);
        const f = this.flyQ?.get(b.i);
        if (f) {
          m.fly = f;
          this.flyQ.delete(b.i);
        }
      }
      if (!b.on) {
        const o = this.mvN ? this.dOff(b.x, b.z) : [0, 0];
        m.yy = m.yy === undefined || m.yy < (b.y || 0) ? b.y || 0 : lerp(m.yy, b.y || 0, 0.25); // spada, gdy zabraknie podparcia
        const X = b.x + o[0],
          Z = b.z + o[1];
        m.position.set(X, m.yy, Z);
        m.rotation.set(0, b.ty === 'lad' ? (b.a || 0) * 0.7854 : (b.i % 7) * 0.2, 0);
        if (b.ty === 'sack') {
          if (b.o) m.rotation.set(0, (b.o - 1) * 1.5708 + ((b.i % 5) - 2) * 0.025, 0);
          else m.rotation.set(((b.i % 5) - 2) * 0.05, (b.i % 11) * 0.57, ((b.i % 3) - 1) * 0.07);
          if (m.fly) this.flySack(m, b, o);
        }
        if (b.ty === 'heap') {
          const k = 0.45 + 0.75 * Math.cbrt(b.n / HEAP);
          m.scale.set(k, k * 0.9, k);
        } else if (b.ty === 'sack') {
          const k = clamp(b.l[0][2] / sackCap(b.l[0])); // widać, ile jest w środku
          m.scale.set(0.8 + 0.2 * k, 0.72 + 0.28 * k, 0.8 + 0.2 * k);
        } else m.scale.setScalar(b.ty ? 1 : 0.7 + 0.3 * clamp(b.n / 20));
        continue;
      }
      if (b.on[0] === 'v') {
        const V = this.VV.get(+b.on.slice(1)),
          v = this.veh(+b.on.slice(1));
        if (!V || !v) continue;
        const S = VEH[v.t],
          r = V.G.rotation.y;
        let p;
        if (v.t === 'loader') p = [0, V.G.tip(V.k) - 0.22, S.fork + 0.2, 0.85];
        else if (S.cap > 1) {
          // najpierw pełne miejsca, baloty po dwa jeden na drugim
          const s = (sl[b.on] ||= { n: 0, half: -1 });
          let i, up;
          if (b.ty === 'sack') {
            i = s.k = (s.k ?? -1) + 1;
            p = [((i % 3) - 1) * 0.42, 0.5 + (s.n ? 0.8 : 0) + FL(i / 12) * 0.28, (FL(i / 3) % 4) * 0.48 - 0.72, 0.62];
          } else if (b.ty === 'bale' && s.half >= 0) {
            i = s.half;
            up = 0.62;
            s.half = -1;
          } else {
            i = s.n++;
            up = 0;
            if (b.ty === 'bale') s.half = i;
          }
          p ||= [i % 2 ? 0.33 : -0.33, 0.5 + up, i > 1 ? -0.5 : 0.5, 0.74];
        } else if (b.ty === 'sack') {
          const s = (sl[b.on] ||= { n: 0 }),
            i = s.n++;
          p = [i % 2 ? 0.02 : -0.02, S.bed + FL(i / 2) * 0.24, (S.bz || 0) + (i % 2 ? 0.2 : -0.2), 0.6];
        } else p = [0, S.bed, S.bz || 0, S.push ? 0.62 : 0.8];
        m.scale.setScalar(p[3]);
        m.position.set(
          V.G.position.x + Math.cos(r) * p[0] + Math.sin(r) * p[2],
          p[1],
          V.G.position.z - Math.sin(r) * p[0] + Math.cos(r) * p[2],
        );
        m.rotation.set(0, r, 0);
      } else {
        const id = b.on.slice(1),
          g = id === this.myId ? this.me.G : this.O.get(id)?.G;
        if (!g) continue;
        const r = g.rotation.y;
        m.scale.setScalar(b.ty === 'sack' ? 0.62 : 0.72);
        m.position.set(g.position.x + Math.sin(r) * 0.52, g.position.y + 0.62, g.position.z + Math.cos(r) * 0.52);
        m.rotation.set(0, r, 0);
        if (b.ty === 'lad') {
          // niesie się ją na ramieniu, poziomo
          m.scale.setScalar(0.9);
          m.rotation.set(0, r, 0, 'YXZ');
          m.rotation.x = 1.45;
          m.position.set(
            g.position.x + Math.cos(r) * 0.3 - Math.sin(r) * (LAD / 2),
            g.position.y + 0.9,
            g.position.z - Math.sin(r) * 0.3 - Math.cos(r) * (LAD / 2),
          );
        }
      }
    }
    this.viewSacks(rest);
    for (const [i, m] of this.BG)
      if (!bs.has(i)) {
        this.root.remove(m);
        this.BG.delete(i);
      }
  }
  // wyrzucony worek: leci łukiem, odbija się dwa razy i kładzie
  sackSeen(i, x, y, z) {
    const m = this.BG?.get(i);
    if (m) m.fly = { t: this.t, x, y, z };
    else (this.flyQ ||= new Map()).set(i, { t: this.t, x, y, z });
  }
  flySack(m, b, o) {
    const f = m.fly,
      T = 0.5,
      e = this.t - f.t,
      y1 = b.y || 0;
    if (e > 1.15) {
      m.fly = null;
      return;
    }
    const k = Math.min(1, e / T),
      far = Math.min(1, e / 0.8);
    m.position.x = lerp(f.x, b.x + o[0], far);
    m.position.z = lerp(f.z, b.z + o[1], far);
    const hop = e < T ? 0 : e < 0.85 ? 0.17 * Math.sin(((e - T) / 0.35) * Math.PI) : 0.05 * Math.sin(((e - 0.85) / 0.3) * Math.PI);
    m.position.y = e < T ? lerp(f.y, y1, k * k) + 0.35 * Math.sin(k * Math.PI) : y1 + hop;
    const w = (1 - Math.min(1, e / 0.95)) ** 2;
    m.rotation.x += w * 5;
    m.rotation.z += w * 2.2;
    if (!f.hit && e > T) {
      f.hit = 1;
      this.app.fx.burst(b.x, y1 + 0.06, b.z, 5, '#d8c39a', 0.9, 0.09);
    }
  }
}
