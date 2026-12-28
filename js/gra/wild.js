// Wyprawy: losowa kraina z parceli daleko od gospodarstwa. Teren powstaje u każdego z tego samego ziarna, a po wyjściu ostatniej osoby znika.
// Łapanie liczy gospodarz: siły zwierzęcia, naciąg lassa, sieci i pułapki.
import * as THREE from 'three';
import * as K from '../grafika/models.js';
import { Kit, Geo, M, SEA, rng, clamp, turnTo } from '../grafika/engine.js';
import { KINDS, GOODS, aniName, aniLow, likes } from '../dane/data.js';
import { look, randomDna, gear, TIER } from '../genetyka/genes.js';
import { PORT } from './dock.js';
import { DAY } from './time.js';
import { RZUT } from './rzut.js';
import { FOOD } from '../dane/przepisy.js';
import { _t, DOT } from '../jezyk/t.js';

export const XB = 250; // na wschód od tej linii jest kraina wypraw
const X0 = 320,
  FL = Math.floor,
  R = Math.random,
  key = (x, z) => x + ',' + z,
  small = (k) => !KINDS[k].big,
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const THEMES = [
  {
    id: 'zielen',
    n: _t('Zielone Łęgi'),
    bio: ['meadow', 'heath', 'forest', 'meadow'],
    k: { sheep: 3, hen: 2, hen2: 2, duck: 1, pony: 1, pig: 2, cow: 1 },
    d: _t('owce, drób, świnie i kucyki'),
  },
  {
    id: 'step',
    n: _t('Złote Stepy'),
    bio: ['steppe', 'autumn', 'steppe', 'sand'],
    k: { horse: 3, pony: 2, cowred: 2, goat: 1, dog: 1 },
    d: _t('konie, kucyki, krowy i dzikie psy'),
  },
  {
    id: 'bagna',
    n: _t('Mgliste Bagna'),
    bio: ['swamp', 'forest', 'swamp'],
    k: { duck: 4, pig: 3, cat: 2, cow: 1, hen2: 1 },
    d: _t('kaczki, świnie i dzikie koty'),
  },
  {
    id: 'turnie',
    n: _t('Lodowe Turnie'),
    bio: ['snow', 'rocky', 'snow'],
    k: { alpaca: 3, goat: 3, sheep: 2, horse: 1, dog: 1 },
    d: _t('alpaki, kozy, owce i konie'),
  },
  {
    id: 'piaski',
    n: _t('Ogniste Piaski'),
    bio: ['sand', 'rocky', 'sand'],
    k: { goat: 2, alpaca: 2, cowred: 1, cat: 2, pony: 2 },
    d: _t('kozy, alpaki, koty i kucyki'),
  },
];
export const LEVELS = [
  { n: _t('łatwa'), cost: 60, isl: 8, time: 360, best: 2, rare: 1, top: 60 },
  { n: _t('średnia'), cost: 220, isl: 14, time: 540, best: 5, rare: 2, top: 350 },
  { n: _t('trudna'), cost: 650, isl: 20, time: 720, best: 12, rare: 3, top: 1200 },
];
// jak łapać: re po ilu sekundach złapane odzyskuje pełnię sił, see z ilu metrów ucieka, sp szybkość, dr jak szybko się męczy, m siła i masa
export const WAY = {
  horse: { re: 55, see: 8, sp: 6.3, dr: 0.09, m: 3, t: _t('zmęcz lassem') },
  pony: { re: 65, see: 7.5, sp: 5.7, dr: 0.1, m: 2, t: _t('zmęcz lassem') },
  alpaca: { re: 80, see: 7, sp: 5.2, dr: 0.12, m: 1.3, t: _t('zmęcz lassem') },
  goat: { re: 60, see: 6.5, sp: 5.4, dr: 0.11, m: 1, t: _t('zagoń albo lasso') },
  sheep: { re: 100, see: 6, sp: 4.7, dr: 0.13, m: 1, herd: 1, t: _t('zagoń do brzegu') },
  cow: { re: 90, see: 5.5, sp: 4.5, dr: 0.08, m: 3.4, herd: 1, t: _t('silna, lepiej we dwoje') },
  cowred: { re: 90, see: 5.5, sp: 4.5, dr: 0.08, m: 3.4, herd: 1, t: _t('silna, lepiej we dwoje') },
  pig: { re: 80, see: 5.5, sp: 5, dr: 0.15, m: 1.7, t: _t('szybko się męczy') },
  hen: { re: 45, see: 5, sp: 4.9, dr: 0.07, m: 0.1, zig: 1, t: _t('rzuć sieć') },
  hen2: { re: 45, see: 5, sp: 5, dr: 0.07, m: 0.1, zig: 1, t: _t('rzuć sieć') },
  duck: { re: 45, see: 5.5, sp: 5, dr: 0.07, m: 0.1, zig: 1, t: _t('rzuć sieć') },
  cat: { re: 60, see: 7, sp: 6.3, dr: 0.1, m: 0.15, zig: 1, t: _t('sieć albo pułapka') },
  dog: { re: 60, see: 6, sp: 6, dr: 0.06, m: 0.5, t: _t('sieć albo pułapka') },
};
export const slotsOf = (a) => {
  const L = look(a.k, a.d),
    b = { horse: 4, cow: 4, cowred: 4, pony: 2, alpaca: 2, goat: 1 }[a.k] || 0;
  return a.ag !== undefined || !b ? 0 : Math.max(1, b + (L.size > 1.1 ? 1 : L.size < 0.88 ? -1 : 0));
};
export const boxOf = (a) => (small(a.k) ? 1 : { sheep: 2, goat: 2, pig: 2 }[a.k] || 0); // ile miejsca zajmuje klatka; 0: za duże
export const offers = (tm) => {
  const day = Math.floor(tm / DAY + 1 / 3);
  return LEVELS.map((L, i) => {
    const T = THEMES[(day * 2 + i * 3 + (day >> 2)) % 5];
    return { i, T, L };
  });
};

/* ---------- krainy ---------- */
const S = 20,
  EDGE = X0 - S / 2; // bok parceli; zachodni brzeg pierwszej, przy nim stoi łódź
export function plan(seed, th, lv) {
  // jedna kraina z kwadratowych parceli stykających się bokami, z zatokami, stawami i skalnymi zakątkami
  const r = rng(seed),
    T = THEMES[th] || THEMES[0],
    L = LEVELS[lv] || LEVELS[0],
    isl = [],
    at = new Map(),
    D4 = [
      [1, 0],
      [0, 1],
      [0, -1],
      [-1, 0],
    ],
    add = (gx, gz) => {
      at.set(key(gx, gz), isl.length);
      isl.push({ gx, gz, x: X0 + gx * S, z: gz * S, w: S, d: S, bio: T.bio[isl.length ? FL(r() * T.bio.length) : 0] });
    };
  add(0, 0);
  add(1, 0);
  for (let g = 0; isl.length < L.isl && g < 4000; g++) {
    const A = isl[FL(r() * isl.length)],
      [i, k] = D4[FL(r() * 4)],
      x = A.gx + i,
      z = A.gz + k;
    if (x < 1 || Math.abs(z) > 3 || x > 8 || at.has(key(x, z))) continue;
    const n = D4.filter(([a, b]) => at.has(key(x + a, z + b))).length;
    if (n > 2 && r() < 0.75) continue;
    if (n === 1 && r() < 0.35) continue;
    add(x, z);
  }
  const TR = {
      meadow: ['round', 'birch'],
      heath: ['round', 'birch'],
      forest: ['pine', 'round', 'pine', 'birch'],
      steppe: ['round'],
      autumn: ['birch', 'round'],
      swamp: ['birch', 'round'],
      snow: ['pine'],
      rocky: ['pine'],
      sand: [],
    },
    dens = { forest: 0.075, swamp: 0.045, steppe: 0.012, sand: 0.012, snow: 0.045 },
    cells = [],
    ponds = [];
  isl.forEach((I, n) => {
    const q = dens[I.bio] || 0.03,
      busy = new Set(),
      no = new Set(),
      put = (x, z, t, a = FL(r() * 4)) => {
        busy.add(key(x, z));
        cells.push([x, z, { t, r: a }]);
      },
      x0 = I.x - S / 2,
      z0 = I.z - S / 2;
    const f = n > 1 ? r() : 1;
    if (f < ({ swamp: 0.55, sand: 0.3 }[I.bio] || 0.16)) {
      const w = 6 + FL(r() * 2) * 2,
        d = 6,
        X = I.x + FL((r() - 0.5) * 6),
        Z = I.z + FL((r() - 0.5) * 6);
      ponds.push({ n, x: X, z: Z, w, d });
      for (let x = X - w / 2 - 1; x <= X + w / 2; x++) for (let z = Z - d / 2 - 1; z <= Z + d / 2; z++) no.add(key(x, z));
    } else if (f < 0.42) {
      const X = x0 + 4 + FL(r() * 6),
        Z = z0 + 4 + FL(r() * 6),
        o = FL(r() * 4),
        W = 6;
      for (let i = 0; i < W; i++)
        for (let k = 0; k < W; k++) {
          no.add(key(X + i, Z + k));
          const s = [i === W - 1, k === W - 1, i === 0, k === 0];
          if ((i === 0 || k === 0 || i === W - 1 || k === W - 1) && !(s[o] && (o % 2 ? i : k) > 0 && (o % 2 ? i : k) < W - 1))
            put(X + i, Z + k, 'rock');
        }
    } // zakątek ze skał, otwarty z jednej strony: dobre miejsce do zaganiania
    for (let x = x0; x < x0 + S; x++)
      for (let z = z0; z < z0 + S; z++) {
        const v = r(),
          t = TR[I.bio],
          rock = r() < (I.bio === 'rocky' ? 0.5 : I.bio === 'sand' ? 0.7 : 0.18),
          a = FL(r() * 4),
          k = r();
        if (
          v > q ||
          no.has(key(x, z)) ||
          (!n && x < X0 + 4 && Math.abs(z) < 8) ||
          [...Array(9)].some((_, i) => busy.has(key(x - 1 + (i % 3), z - 1 + FL(i / 3))))
        )
          continue;
        put(x, z, rock || !t.length ? 'rock' : k < 0.05 ? 't_apple' : 't_' + t[FL(k * t.length)], a);
      }
  });
  return { T, L, isl, ponds, cells, r };
}

/* ---------- ciała, które lecą i odbijają się: sieć, lasso, klatka ---------- */
let NETG = null,
  LOOPG = null;
const netGeo = () => (NETG ||= new THREE.SphereGeometry(1, 9, 5, 0, 6.2832, 0, 1.75)),
  loopGeo = () => (LOOPG ||= new THREE.TorusGeometry(0.42, 0.035, 4, 16).rotateX(Math.PI / 2));
const netM = new THREE.MeshBasicMaterial({ color: '#f3e3bd', wireframe: true, transparent: true, opacity: 0.85 }),
  loopM = new THREE.MeshLambertMaterial({ color: '#e0c078' });

export const Wild = {
  exAt(x) {
    return x > XB;
  },
  ownerAt(id, x, z) {
    if (x > XB) {
      const D = this.docks.get(id);
      return D && D.k >= 1 && !D.out ? id : null;
    }
    return this.farmAt(x, z);
  },
  /* ---------- teren ---------- */
  buildEx(fill) {
    const e = this.s.ex;
    if (!e) return;
    this.dropEx(1);
    const P = plan(e.seed, e.th, e.lv),
      G = new THREE.Group();
    this.root.add(G);
    this.xl = new Map();
    this.xG = G;
    this.xs = e.seed;
    this.xland = [];
    this.xP = P;
    this.xr0 = [];
    P.isl.forEach((I, n) => {
      const id = 'x' + n;
      for (let x = I.x - I.w / 2; x < I.x + I.w / 2; x++) for (let z = I.z - I.d / 2; z < I.z + I.d / 2; z++) this.xl.set(key(x, z), id);
      const g = new THREE.Group(),
        k = new Kit(n + 3),
        q = new Kit(n + 60);
      g.position.set(I.x, 0, I.z);
      K.chunk(q, I.bio, { w: I.w, d: I.d, tufts: Math.round(I.w * I.d * (I.bio === 'steppe' ? 0.7 : I.bio === 'sand' ? 0.08 : 0.4)) });
      if (!n) {
        K.lantern(k, -8.6, -2.4);
        K.lantern(k, -8.6, 2.4);
        k.g.prism(-5.5, 0, -5.6, 2, 1.45, 1.8, '#c13560');
        k.g.prism(-5.5, 0, -4.72, 1.1, 1.0, 0.08, '#5a1a30');
        K.jetty(k, -10, 0, -Math.PI / 2, 2.4);
        for (let i = 0; i < 7; i++) k.g.box(-4 + Math.cos(i * 0.9) * 0.4, 0, 5 + Math.sin(i * 0.9) * 0.4, 0.2, 0.16, 0.2, '#8b8480');
        k.w.box(-4, 0.05, 5, 0.25, 0.4, 0.25, '#ff9a3c', { ry: 0.6 });
      }
      for (const o of P.ponds)
        if (o.n === n) {
          K.pond(k, o.x - I.x, o.z - I.z, o.w, o.d);
          this.xr0.push([o.x - o.w / 2 + 0.2, o.z - o.d / 2 + 0.2, o.x + o.w / 2 - 0.2, o.z + o.d / 2 - 0.2, 0]);
        }
      q.build(g, M.deco, false, M.ground);
      k.build(g);
      G.add(g);
      const l = { x: I.x, z: I.z, w: I.w, d: I.d, k: 1 };
      this.xland.push(l);
      this.land.push(l);
    });
    const bt = K.boat({ sail: 1, c: '#c13560' });
    bt.position.set(EDGE - 3.2, SEA + 0.1, 0.3);
    bt.scale.setScalar(1.5);
    G.add(bt);
    this.xboat = bt;
    this.lamps0.push((this.xlamp = [X0 - 4, 1.1, 5]));
    this.xr0.push([X0 - 6.5, -6.5, X0 - 4.5, -4.7, 0]);
    this.R0.push(...this.xr0);
    this.walls();
    if (fill) {
      for (const [x, z, p] of P.cells) this.C.set(key(x, z), { ...p, b: this.t });
      if (this.auth) this.stock1(P);
    }
    this.dirty = true;
  },
  stock1(P) {
    // zwierzęta: stada na losowych parcelach, a kilka sztuk ma wyjątkowe geny
    const w = Object.entries(P.T.k),
      sum = w.reduce((s, q) => s + q[1], 0),
      pick = () => {
        let t = R() * sum;
        for (const [k, v] of w) if ((t -= v) <= 0) return k;
        return w[0][0];
      },
      dna = (k, n) => {
        let b = null,
          bo = -1;
        for (let i = 0; i < n; i++) {
          const d = randomDna(k),
            o = look(k, d).odds;
          if (o > bo) {
            bo = o;
            b = d;
          }
        }
        return b;
      };
    const put = (n, k, d) => {
      const I = P.isl[n];
      for (let i = 0; i < 40; i++) {
        const x = I.x + (R() - 0.5) * (I.w - 3),
          z = I.z + (R() - 0.5) * (I.d - 3);
        if (!this.free(x, z, small(k) ? 0.2 : 0.4, 1)) continue;
        const a = this.fixAni({
          i: this.s.nid++,
          k,
          d,
          x,
          z,
          r: R() * 6,
          T: 0,
          wild: 1,
          L: 'x' + n,
          sx: R() < 0.5 ? 'm' : 'f',
          y: 0.6 + R() * 3,
          sn: 1,
          w: R() * 3,
        });
        this.s.ani.push(a);
        return a;
      }
      return null;
    };
    for (let n = 1; n < P.isl.length; n++) {
      if (R() < 0.12) continue;
      const k = pick(),
        m = WAY[k].herd ? 2 + FL(R() * 2) : R() < 0.45 ? 2 : 1;
      for (let i = 0; i < m; i++) put(n, k, dna(k, P.L.best));
    }
    for (let i = 0; i < P.L.rare; i++) {
      const n = 1 + FL((0.35 + 0.65 * R()) * (P.isl.length - 1)),
        k = pick(),
        a = put(n, k, dna(k, P.L.top));
      if (a) a.star = 1;
    }
    this.tx('a');
  },
  dropEx(quiet) {
    if (!this.xG) return;
    this.root.remove(this.xG);
    this.xG.traverse((o) => o.geometry && o.geometry.dispose());
    this.xG = null;
    this.xl = null;
    this.xs = 0;
    this.land = this.land.filter((l) => !this.xland.includes(l));
    this.lamps0 = this.lamps0.filter((l) => l !== this.xlamp);
    this.R0 = this.R0.filter((q) => !(this.xr0 || []).includes(q));
    this.walls();
    for (const k of [...this.C.keys()]) if (+k.split(',')[0] > XB) this.C.delete(k);
    if (this.trG) for (const g of this.trG.values()) this.root.remove(g);
    this.trG = null;
    this.dirty = true;
    if (!quiet) this.app.relabel();
  },
  exStrip(s) {
    // do zapisu: wyprawa nie zostaje, a wszystko, co zabrano, wraca do portu
    s.cells = s.cells.filter((c) => c[0] <= XB);
    s.items = s.items.filter((c) => c.x <= XB);
    s.bags = s.bags.filter((c) => !(c.x > XB));
    s.ani = s.ani.filter((a) => !(a.wild && String(a.L)[0] === 'x'));
    for (const a of s.ani)
      if (a.x > XB) {
        a.x = 12 + R() * 3;
        a.z = -2 + R() * 4;
        delete a.rope;
        delete a.ls;
      }
    if (s.me[0] > XB) s.me = [...PORT];
    if (s.ex) {
      const n = (s.ex.tr || []).filter((t) => !t.f).length;
      if (n) s.tools = { ...s.tools, trap: (s.tools.trap || 0) + n };
    }
    s.ex = null;
    return s;
  },
  runEx(dt) {
    const e = this.s.ex;
    if (e && this.xs !== e.seed) this.buildEx(0);
    if (!e && this.xG) this.dropEx();
    if (this.tpq) {
      const [x, z] = this.tpq;
      if (x < XB || this.xl) {
        const g = this.me.G.position;
        g.set(x, 0, z);
        this.sel1 = null;
        this.stop();
        this.tpq = null;
        this.cx = undefined;
        this.app.jump(x, z);
        this.hr0 = undefined;
      }
    }
    if (this.auth) this.runFly(dt);
    this.runBodies(dt);
    this.viewEx(dt);
    if (this.xboat) this.xboat.position.y = SEA + 0.1 + Math.sin(this.t * 1.3) * 0.04;
    if (!this.auth || !e) return;
    this.exT = (this.exT || 0) + dt;
    if (this.exT < 0.5) return;
    const d = this.exT;
    this.exT = 0;
    const P = [this.pl(this.myId), ...[...this.O.keys()].map((i) => this.pl(i))].filter((p) => p && p.x > XB);
    this.runTraps(d, P);
    const t0 = e.t ?? 600;
    if (!e.over) e.t = t0 - (P.length ? d : 0);
    for (const [q, m] of [
      [120, _t('Zostały 2 minuty. Prowadź zwierzęta do łodzi.')],
      [30, _t('Zostało 30 sekund! Łódź zaraz odpływa.')],
    ])
      if (t0 > q && e.t <= q) this.say('toast', m);
    if (e.t <= 0 && P.length && !e.over) {
      for (const p of P) this.hop(p, PORT[0] + R(), PORT[1] - 1 - R(), Math.hypot(p.x - EDGE, p.z) > 9);
      this.say('toast', _t('Czas minął, łódź odpłynęła do portu.'));
      this.exW = 5;
      e.t = 1;
      e.over = 1;
      return;
    }
    if (P.length && !e.over) {
      this.exW = 0;
      return;
    } // po czasie nie czekam na nikogo: uśpiony telefon nie może blokować następnej wyprawy
    this.exW = (this.exW || 0) + d;
    if (this.exW < 7) return;
    const n = (e.tr || []).filter((t) => !t.f).length;
    if (n) this.s.tools.trap = (this.s.tools.trap || 0) + n;
    this.exStripLive();
    this.s.ex = null;
    this.exW = 0;
    this.dropEx();
    this.tx('s', 'a', 'i');
    this.say('toast', _t('Wyprawa zakończona. Kraina zniknęła we mgle.'));
  },
  exStripLive() {
    this.s.ani = this.s.ani.filter((a) => !(a.x > XB && (a.fr || (a.wild && String(a.L)[0] === 'x'))));
    this.s.items = this.s.items.filter((q) => q.x <= XB);
    for (const a of this.s.ani) if (a.x > XB) this.bring(a, 12.5, 0);
  },
  bring(a, x, z) {
    const q = 1.2 + R() * 1.4,
      u = R() * 6.28;
    a.x = x + Math.sin(u) * q;
    a.z = z + Math.cos(u) * q;
    if (!this.free(a.x, a.z, small(a.k) ? 0.18 : 0.36, 2)) {
      a.x = x;
      a.z = z;
    }
    a.tx = a.x;
    a.tz = a.z;
    a.w = 1;
    a.run = 0;
    a.L = undefined;
    a.hm = undefined;
  },
  crew(pl) {
    return this.s.ani.filter((a) => !a.wild && dist(a, pl) < 14 && (a.held === pl.id || this.boss(a) === pl.id));
  },
  hop(pl, x, z, far) {
    // far: z daleka od łodzi świeżo złapane zwierzęta z liny i z rąk nie zdążą wsiąść
    let lost = 0;
    for (const a of this.crew(pl)) {
      if (far && a.fr) {
        a.rope = null;
        a.held = null;
        lost++;
        continue;
      }
      if (x < XB) {
        a.fr = 0;
        a.sn = 1;
        if (KINDS[a.k].big) a.fo = null;
      }
      this.bring(a, x, z);
    }
    if (lost) this.say('to', pl.id, _t`Zostały na brzegu: ${lost}. Zwierzęta z lin i z rąk wracają tylko łodzią, klatki zawsze.`);
    this.say('tp', pl.id, x, z);
    this.tx('a');
  },
  /* ---------- polecenia ---------- */
  c_exgo(pl, i) {
    if (this.s.ex) {
      this.say('to', pl.id, _t('Wyprawa już trwa. Możesz do niej dołączyć.'));
      return;
    }
    const o = offers(this.s.tm)[i];
    if (!o || this.farBoat(pl)) return;
    const own = this.payer(pl.id); // gość z własną wyspą płaci ze swoich monet
    if (own === undefined) {
      this.say('to', pl.id, _t('Łódź wynajmuje gospodarz, partner albo gość z własną wyspą. Do trwającej wyprawy dołączysz bez opłat.'));
      return;
    }
    const paid = this.withF(own, () => {
      if (this.s.coins < o.L.cost) {
        this.say('to', pl.id, _t`Brakuje ${o.L.cost - this.s.coins} monet na łódź.`);
        return false;
      }
      this.s.coins -= o.L.cost;
      inc(this.st, 'exp');
      return true;
    });
    if (!paid) return;
    if (own) this.tx('d');
    this.s.ex = { seed: 1 + FL(R() * 1e9), th: THEMES.indexOf(o.T), lv: i, tr: [], got: 0, t: o.L.time };
    this.buildEx(1);
    for (const k of this.C.keys()) if (+k.split(',')[0] > XB) this.dc.add(k);
    this.exW = 0;
    this.tx('s');
    this.hop(pl, EDGE + 2.2, 0);
    this.say('toast', _t`${o.T.n}: wyprawa rusza. Kto jest w porcie, może dołączyć przy łodzi.`);
  },
  farFromBoat(p) {
    return Math.hypot(p.x - EDGE, p.z) > 8;
  },
  farBoat(pl) {
    if (Math.hypot(pl.x - 18, pl.z - 4) <= 7.5) return false;
    this.say('to', pl.id, _t('Podejdź bliżej do łodzi.'));
    return true;
  },
  payer(id) {
    const D = this.docks.get(id);
    return D && D.k >= 1 && !D.out ? id : this.full(id, null) ? null : undefined;
  },
  c_exjoin(pl) {
    if (this.farBoat(pl)) return;
    if (!this.s.ex || this.s.ex.over) {
      this.say('to', pl.id, _t('Ta wyprawa już się kończy. Za chwilę wypłyniesz na nową.'));
      return;
    }
    this.hop(pl, EDGE + 2.2 + R(), (R() - 0.5) * 3);
  },
  c_exback(pl) {
    // wraca się od łodzi albo z menu, z każdego miejsca, ale wtedy bez zwierząt prowadzonych na linie, które zostały daleko
    if (pl.x < XB) return;
    const far = this.farFromBoat(pl),
      n = this.crew(pl).filter((a) => a.ride !== pl.id && !(far && a.fr)).length;
    for (const a of this.s.ani)
      if (a.ls && a.ls.includes(pl.id)) {
        a.ls = a.ls.filter((q) => q !== pl.id);
        if (!a.ls.length) delete a.ls;
      }
    this.say('to', pl.id, n ? _t`Wracasz do portu. Zwierzęta z tobą: ${n}.` : _t('Wracasz do portu.'));
    this.hop(pl, PORT[0], PORT[1] - 1.2, far);
  },
  c_unlasso(pl, i) {
    const a = this.ani(i);
    if (!a || !a.ls) return;
    a.ls = a.ls.filter((q) => q !== pl.id);
    if (!a.ls.length) delete a.ls;
    this.tx('a');
  },
  easy(a) {
    return a.wild && (a.nt > 0 || a.tt || (a.zt || 0) > 0 || a.T >= 0.6);
  },
  c_grab(pl, i) {
    // zmęczone, złapane w sieć, z pułapki albo oswojone przysmakiem
    const a = this.ani(i);
    if (!a || !this.easy(a) || dist(a, pl) > 3.6) return;
    if (small(a.k)) {
      if (!KINDS[a.k].pet && this.s.ani.some((q) => q.held === pl.id)) return;
    } else if (this.s.ani.some((q) => q.ride === pl.id)) {
      this.say('to', pl.id, _t('Zsiądź, żeby założyć linę.'));
      return;
    } else if (this.handFull(pl.id, a)) {
      this.say('to', pl.id, _t('Masz pełne ręce. Przypnij zwierzę do siodła albo poproś drugą osobę.'));
      return;
    } else if (this.ropes() < 1) {
      this.say('to', pl.id, _t('Brakuje wolnej liny.'));
      return;
    }
    if (a.nt > 0 && R() < 0.7) inc(this.s.tools, 'net', 1);
    if (a.tt) {
      const e = this.s.ex,
        t = e && e.tr.find((q) => q.i === a.tt);
      if (t) {
        e.tr.splice(e.tr.indexOf(t), 1);
        inc(this.s.tools, 'trap', 1);
      }
    }
    a.wild = 0;
    a.L = undefined;
    if (this.s.ex && !KINDS[a.k].pet) {
      a.fr = 1;
      a.sn = Math.min(a.sn ?? 0, a.T >= 0.6 ? 0 : 0.25);
      a.ft = 0;
    }
    a.nt = a.zt = 0;
    a.tt = 0;
    delete a.ls;
    a.T = Math.max(a.T, 0.3);
    a.run = 0;
    a.w = 1;
    if (this.cf) a.f = this.cf;
    if (KINDS[a.k].pet) a.fo = pl.id;
    else if (small(a.k)) a.held = pl.id;
    else {
      a.rope = { p: pl.id };
      a.mt = 5;
      a.mul = 0;
    }
    if (this.s.ex) this.s.ex.got++;
    inc(this.st, 'tame');
    inc(this.st, 'wildgot');
    const L = look(a.k, a.d);
    this.tx('a', 's');
    this.say('toast', _t`Złapane: ${aniLow(a)}, ${TIER[L.tier]}!`);
    this.say('fx', a.x, 1, a.z, 12, L.tier > 3 ? '#f2b92c' : '#e8709a', 1, 0.14);
  },
  restless(a, p, dt) {
    // świeżo złapane: odpoczywa na linie, a potem szarpie się i ucieka; oswojone i nakarmione jest spokojne
    const W = WAY[a.k];
    if (!a.fr || !W || p.x < XB) return false;
    a.sn = Math.min(1, (a.sn ?? 0) + (dt / W.re) * (p.v > 2.5 ? 0.65 : 1) * (0.7 + 0.3 * look(a.k, a.d).tough) * (1 - 0.6 * a.T));
    if (a.sn < 0.6 || a.T >= 0.8) return false;
    a.ft = (a.ft || 0) - dt;
    if (a.ft > 0) return false;
    a.ft = 3.5;
    if (!a.fw) {
      a.fw = 1;
      this.say(
        'to',
        p.id,
        _t`${aniName(a)} odzyskuje siły. Spiesz się do łodzi${boxOf(a) ? _t(', daj przysmak albo włóż do klatki') : _t(' albo daj przysmak')}.`,
      );
    }
    this.say('pop', a.x, small(a.k) ? 1.2 : 1.7, a.z, _t('szarpie się'));
    if (R() > (a.sn - 0.5) * 0.8 * (1 - 0.7 * a.T) * (p.l ? 0.65 - 0.35 * gear(look(p.l.k, p.l.d)).pow : 1)) {
      // silny wierzchowiec trzyma mocniej niż człowiek
      a.x += (R() - 0.5) * 0.3;
      a.z += (R() - 0.5) * 0.3;
      return false;
    }
    a.wild = 1;
    a.L = 'x0';
    a.fr = a.fw = 0;
    a.rope = null;
    a.held = null;
    delete a.f;
    a.run = 3;
    a.sn = Math.min(a.sn, 0.7);
    this.flee(a, p);
    if (this.s.ex) this.s.ex.got = Math.max(0, this.s.ex.got - 1);
    this.tx('a', 's');
    this.say('to', p.id, _t`${aniName(a)}: wyrwało się i ucieka!`);
    return true;
  },
  c_snack(pl, k) {
    const F = Object.hasOwn(FOOD, k) ? FOOD[k] : null;
    if ((!F && !SNACK.includes(k)) || !(this.s.goods[k] > 0)) return;
    const q = this.s.gq[k] ?? 0.5;
    inc(this.s.goods, k, -1);
    this.tx('s');
    this.say('snack', pl.id, F ? F.p : +(0.28 + 0.3 * q).toFixed(2));
    if (F) this.say('fed', pl.id, k);
  },
  // siły gracza na wyprawie; liczy je każdy u siebie
  effort(dt, v, pull, horse) {
    const q = this.me.G.position;
    if (q.x < XB) {
      this.stm = 1;
      this.spent = 0;
      return;
    }
    let s = this.stm ?? 1;
    const run = v > 3.3 && !horse,
      T = pull ? Math.hypot(pull[0], pull[1]) : 0,
      fire = Math.hypot(q.x - X0 + 4, q.z - 5) < 4.5;
    s +=
      dt *
      (T
        ? -(0.016 + 0.017 * T) * (horse ? 0.45 : 1)
        : run
          ? -0.024 * (this.held() ? 1.3 : 1)
          : (v < 0.3 ? 0.075 : 0.032) * (fire ? 2.4 : 1));
    if (s <= 0) {
      s = 0;
      if (!this.spent) {
        this.app.toast(_t('Brakuje ci sił. Odpocznij chwilę albo coś zjedz.'));
        for (const a of this.s.ani) if (a.ls && a.ls.includes(this.myId)) this.send('unlasso', a.i);
      }
      this.spent = 1;
    } else if (s > 0.22) this.spent = 0;
    this.stm = Math.min(1, s);
  },
  c_trap(pl, x, z, k) {
    const e = this.s.ex;
    if (
      !e ||
      !(this.s.tools.trap > 0) ||
      !(this.s.goods[k] > 0) ||
      e.tr.length > 11 ||
      Math.hypot(x - pl.x, z - pl.z) > 3 ||
      !this.free(x, z, 0.4, 0)
    )
      return;
    inc(this.s.tools, 'trap', -1);
    inc(this.s.goods, k, -1);
    e.tr.push({ i: this.s.nid++, x: +x.toFixed(2), z: +z.toFixed(2), k, q: this.s.gq[k] ?? 0.5 });
    this.tx('s');
  },
  c_untrap(pl, i) {
    const e = this.s.ex,
      n = e ? e.tr.findIndex((t) => t.i === i) : -1;
    if (n < 0 || e.tr[n].f) return;
    e.tr.splice(n, 1);
    inc(this.s.tools, 'trap', 1);
    this.tx('s');
  },
  c_cage(pl, i, j) {
    // klatka na grzbiet jucznego zwierzęcia
    const a = this.ani(i),
      b = this.ani(j);
    if (!a || !b || a === b || a.wild || b.wild || !(this.s.tools.cage > 0) || dist(a, pl) > 5 || dist(b, pl) > 4.5) return;
    const n = boxOf(a),
      u = (b.cg || []).reduce((s, q) => s + boxOf(q), 0);
    if (!n || u + n > slotsOf(b) || (a.cg && a.cg.length)) {
      this.say('to', pl.id, _t('Na tym zwierzęciu nie ma już miejsca.'));
      return;
    }
    inc(this.s.tools, 'cage', -1);
    if (!a.u) this.register(a);
    a.held = null;
    a.rope = null;
    const q = this.aniData(a);
    for (const k of ['held', 'rope', 'ride', 'fo', 'wild', 'L']) delete q[k];
    b.cg = [...(b.cg || []), q];
    this.s.ani.splice(this.s.ani.indexOf(a), 1);
    this.tx('a', 's');
    this.say('pop', b.x, 1.9, b.z, _t('klatka załadowana'));
  },
  c_uncage(pl, j) {
    const b = this.ani(j);
    if (!b || !b.cg || !b.cg.length || dist(b, pl) > 4) return;
    this.unload(b, 1);
  },
  unload(b, one) {
    while (b.cg && b.cg.length) {
      const q = this.unpackAni({ ...b.cg.pop() }),
        a = this.fixAni(q);
      a.i = this.s.nid++;
      a.wild = 0;
      a.w = 1.5;
      this.bring(a, b.x, b.z);
      if (b.f) a.f = b.f;
      else delete a.f;
      this.s.ani.push(a);
      inc(this.s.tools, 'cage', 1);
      this.say('pop', a.x, 1.2, a.z, aniLow(a));
      if (one) break;
    }
    if (b.cg && !b.cg.length) delete b.cg;
    this.tx('a', 's');
  },
  boost(id) {
    const h = this.s.ani.find((q) => q.ride === id);
    return h ? gear(look(h.k, h.d)) : NONE;
  },
  /* ---------- pułapki ---------- */
  runTraps(dt, P) {
    const e = this.s.ex;
    if (!e.tr.length) return;
    for (const t of e.tr) {
      if (t.f) {
        if (!this.s.ani.some((a) => a.tt === t.i)) {
          t.f = 0;
          this.tx('s');
        }
        continue;
      }
      if (P.some((p) => dist(p, t) < 4.5)) continue;
      for (const a of this.s.ani) {
        if (!a.wild || a.tt || a.nt > 0 || a.zz || a.run > 0 || (a.ls && a.ls.length)) continue;
        const d = dist(a, t);
        if (d > 11 || !likes(a.k, t.k)) continue;
        if (d < 0.75) {
          t.f = a.i;
          a.tt = t.i;
          a.tb = 0;
          a.x = t.x;
          a.z = t.z;
          a.v = 0;
          this.tx('s', 'a');
          this.say('toast', _t`Pułapka się zatrzasnęła: ${aniLow(a)}!`);
          break;
        }
        if (!a.tb && R() < dt * (0.05 + 0.12 * t.q)) a.tb = t.i;
      }
    }
  },
  /* ---------- zachowanie dzikich ---------- */
  flee(a, p) {
    let b = null,
      bs = -1e9;
    const u0 = Math.atan2(a.x - p.x, a.z - p.z);
    for (let i = 0; i < 9; i++) {
      const u = u0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.42 + (R() - 0.5) * 0.3;
      let l = 0;
      for (let s = 0.8; s <= 4; s += 0.8) {
        if (!this.roam(a, a.x + Math.sin(u) * s, a.z + Math.cos(u) * s)) break;
        l = s;
      }
      const v = l - Math.abs(u - u0) * 0.9;
      if (v > bs) {
        bs = v;
        b = [u, l];
      }
    }
    a.hd = b[0];
    return b[1];
  },
  roam(a, x, z) {
    return !!this.isLand(FL(x), FL(z)) && this.free(x, z, small(a.k) ? 0.18 : 0.36, 1);
  },
  slide(a, vx, vz, dt) {
    const nx = a.x + vx * dt,
      nz = a.z + vz * dt,
      st = !this.roam(a, a.x, a.z),
      x = st || this.roam(a, nx, a.z),
      z = st || this.roam(a, x ? nx : a.x, nz);
    if (x) a.x = nx;
    if (z) a.z = nz;
    const v = Math.hypot(x ? vx : 0, z ? vz : 0);
    a.v = v;
    if (Math.hypot(vx, vz) > 0.2) a.r = turnTo(a.r, Math.atan2(vx, vz), dt * 9);
    return (x ? 1 : 0) + (z ? 1 : 0);
  },
  wildStep(a, dt, P0) {
    const W = WAY[a.k],
      L = look(a.k, a.d),
      P = P0.filter((p) => p.x > XB),
      night = this.ck.night;
    a.sn ??= 1;
    a.eat = 0;
    a.zz = 0;
    a.mk = 25;
    if (a.tt) {
      a.v = 0;
      return;
    }
    const rest = (k) => (a.sn = Math.min(1, a.sn + (dt / 26) * k));
    if (a.nt > 0) {
      a.v = 0;
      a.nt -= dt;
      a.sn = Math.max(0.05, a.sn - dt * 0.03);
      a.r += Math.sin(this.t * 9 + a.i) * dt * 1.5;
      if (a.nt <= 0) {
        a.nt = 0;
        a.run = 2.5;
        this.say('pop', a.x, 1.2, a.z, _t('uwolniło się!'));
        if (P[0]) this.flee(a, P[0]);
        this.tx('a');
      }
      return;
    }
    if (a.zt > 0) {
      a.v = 0;
      a.zt -= dt;
      if (a.zt <= 0) {
        a.sn = 0.4;
        this.tx('a');
      }
      if (a.ls) {
        const l = a.ls.filter((id) => P.some((p) => p.id === id && dist(p, a) < 9.6));
        if (l.length !== a.ls.length) {
          a.ls = l.length ? l : undefined;
          this.tx('a');
        }
      }
      return;
    }
    if (a.lo) {
      // luźna pętla na szyi: spłoszone odchodzi, ale lina je hamuje
      const p = P.find((q) => q.id === a.lo);
      if (p) {
        const d = dist(p, a) || 1,
          s = W.sp * 0.3;
        a.run = 0.6;
        if (this.slide(a, ((a.x - p.x) / d) * s, ((a.z - p.z) / d) * s, dt) < 0.4) a.v = 0;
      }
      return;
    }
    if (a.ls && a.ls.length) {
      a.lg = Math.max(0, (a.lg || 0) - dt); // tuż po zaciągnięciu lina wytrzymuje więcej
      // lasso: sprężyna między zwierzęciem a każdym, kto trzyma
      const H = a.ls.map((id) => P.find((p) => p.id === id)),
        keep = [];
      let cx = 0,
        cz = 0,
        n = 0,
        T = 0,
        fx = 0,
        fz = 0;
      H.forEach((p, i) => {
        if (!p) return;
        const d = dist(p, a);
        if (d > (a.lg > 0 ? 13 : 9.4)) {
          this.say('to', p.id, _t('Lasso się zsunęło. Nie daj się wyprzedzić.'));
          return;
        }
        keep.push(a.ls[i]);
        const m = this.boost(p.id),
          k = (d > 3 ? d - 3 : 0) * (1 + m.pow * 0.9);
        fx += ((p.x - a.x) / (d || 1)) * k;
        fz += ((p.z - a.z) / (d || 1)) * k;
        T += k;
        cx += p.x;
        cz += p.z;
        n++;
      });
      if (keep.length !== a.ls.length) {
        a.ls = keep.length ? keep : undefined;
        this.tx('a');
      }
      if (!n) {
        a.run = 1.5;
        return;
      }
      const dx = a.x - cx / n,
        dz = a.z - cz / n,
        l = Math.hypot(dx, dz) || 1,
        jig = Math.sin(this.t * 1.7 + a.i) * 0.9,
        sp = W.sp * (0.28 + 0.6 * a.sn),
        ux = dx / l + (dz / l) * jig * 0.6,
        uz = dz / l - (dx / l) * jig * 0.6,
        k = 2.1 / (0.5 + W.m * 0.55),
        tx = ux * sp + fx * k,
        tz = uz * sp + fz * k,
        q = Math.min(1, dt * 4.5);
      a.vx = (a.vx || 0) + (tx - (a.vx || 0)) * q;
      a.vz = (a.vz || 0) + (tz - (a.vz || 0)) * q;
      this.slide(a, a.vx, a.vz, dt);
      a.sn = Math.max(
        0,
        a.sn - (dt * (0.022 + 0.034 * Math.min(4, T)) * (n > 1 ? 1.7 : 1)) / (0.55 + 0.45 * L.tough) / (0.55 + W.m * 0.33),
      );
      if (a.sn <= 0.02) this.tire(a);
      return;
    }
    const lu = this.lured(a, P0);
    if (lu) {
      a.run = 0;
      const s = clamp(0.4 + lu.d * 0.8, 0.4, 1.6);
      if (lu.d > 0.5) this.slide(a, ((lu.x - a.x) / lu.d) * s, ((lu.z - a.z) / lu.d) * s, dt);
      else a.v = 0;
      rest(0.6);
      return;
    }
    let near = null,
      nd = 1e9;
    for (const p of P) {
      const d = dist(p, a);
      if (d < nd) {
        nd = d;
        near = p;
      }
    }
    if (!near || (nd > 30 && !a.tb)) {
      a.v = 0;
      rest(1.5);
      if (night) a.zz = 1;
      return;
    }
    const B = this.boost(near.id),
      see =
        W.see *
        (near.v < 1.9 ? (near.v < 0.2 ? 0.34 : 0.5) : 1) *
        (1 - a.T * 0.7) *
        (B.hide ? 0.7 : 1) *
        (night ? (B.dark ? 0.4 : 0.6) : 1);
    if (nd < see && !(a.run > 0)) {
      a.run = 1.3 + R() * 1.2;
      this.flee(a, near);
      a.tb = 0;
      if (W.herd)
        for (const q of this.s.ani)
          if (q !== a && q.wild && q.k === a.k && !(q.run > 0) && !q.tt && !q.nt && dist(q, a) < 7) {
            q.run = 1.2;
            q.hd = a.hd;
          }
    }
    if (a.run > 0) {
      a.run -= dt;
      a.tk = (a.tk || 0) - dt;
      if (a.tk <= 0) {
        a.tk = W.zig ? 0.35 + R() * 0.4 : 0.5;
        const room = this.flee(a, near);
        if (W.zig) a.hd += (R() - 0.5) * 1.3;
        if (room < 1.4 && nd < 4) {
          a.sn = Math.max(0, a.sn - 0.09);
          a.cor = 1;
        } else a.cor = 0;
      }
      const s = W.sp * (0.42 + 0.58 * a.sn) * (0.85 + 0.15 * L.leg);
      this.slide(a, Math.sin(a.hd) * s, Math.cos(a.hd) * s, dt);
      a.sn = Math.max(0, a.sn - (dt * W.dr) / (0.5 + 0.5 * L.tough));
      if (a.sn <= 0.02) this.tire(a);
      else if (a.run <= 0 && nd < W.see * 1.15 && near.v > 1.9) a.run = 0.8;
      return;
    }
    rest(1);
    if (a.tb) {
      const t = this.s.ex && this.s.ex.tr.find((q) => q.i === a.tb && !q.f);
      if (!t) a.tb = 0;
      else {
        const d = dist(t, a) || 1;
        const j = Math.sin(this.t * 0.7 + a.i) * (a.bl || 0);
        if (this.slide(a, ((t.x - a.x) / d) * 1.1 + ((t.z - a.z) / d) * j, ((t.z - a.z) / d) * 1.1 - ((t.x - a.x) / d) * j, dt) < 2)
          a.bl = Math.min(1.6, (a.bl || 0) + dt);
        else a.bl = Math.max(0, (a.bl || 0) - dt * 0.2);
        return;
      }
    }
    if (night && nd > 6) {
      a.zz = 1;
      a.v = 0;
      return;
    }
    a.w = (a.w || 0) - dt;
    if (a.w <= 0) {
      a.w = 2 + R() * 5;
      a.go = R() < 0.6 ? 1 : 0;
      a.hd = R() * 6.28;
    }
    if (a.go && a.w > 1) {
      if (this.slide(a, Math.sin(a.hd) * KINDS[a.k].sp, Math.cos(a.hd) * KINDS[a.k].sp, dt) < 2) a.go = 0;
    } else {
      a.v = 0;
      a.eat = 1;
    }
  },
  tire(a) {
    a.sn = 0;
    a.zt = 9;
    a.run = 0;
    a.v = 0;
    this.say('pop', a.x, 1.5, a.z, _t('opadło z sił'));
    this.tx('a');
  },
  /* ---------- co widać i co można zrobić ---------- */
  toss(kind, x0, z0, x1, z1, T) {
    const m = new THREE.Mesh(kind === 'net' ? netGeo() : loopGeo(), kind === 'net' ? netM : loopM);
    m.scale.setScalar(kind === 'net' ? 0.5 : 1);
    m.position.set(x0, 1.1, z0);
    this.root.add(m);
    (this.bodies ||= []).push({
      m,
      vx: (x1 - x0) / T,
      vz: (z1 - z0) / T,
      vy: 5.5 * T - 1 / T,
      w: kind === 'net' ? 3 : 11,
      l: T + 0.5,
    });
  },
  runBodies(dt) {
    const l = this.bodies;
    if (!l || !l.length) return;
    for (let i = l.length; i--;) {
      const b = l[i],
        p = b.m.position;
      b.l -= dt;
      b.vy -= 11 * dt;
      p.x += b.vx * dt;
      p.y += b.vy * dt;
      p.z += b.vz * dt;
      b.m.rotation.y += b.w * dt;
      const land = this.isLand(FL(p.x), FL(p.z));
      if (p.y < 0.06 && land) {
        p.y = 0.06;
        b.vy = Math.abs(b.vy) * 0.35;
        b.vx *= 0.45;
        b.vz *= 0.45;
        b.w *= 0.5;
        if (b.vy < 0.5) b.vy = 0;
      }
      if (b.l <= 0 || p.y < SEA) {
        if (p.y < SEA) this.app.fx.burst(p.x, SEA + 0.1, p.z, 6, '#ffffff', 1, 0.09);
        this.root.remove(b.m);
        l.splice(i, 1);
      }
    }
  },
  viewEx() {
    this.viewAim(this.fdt || 0);
    const nets = (this.nets ||= []);
    let n = 0,
      on = this.xG;
    if (on)
      for (const a of this.s.ani)
        if (a.nt > 0 && this.AV.get(a.i)) {
          let m = nets[n];
          if (!m) {
            m = nets[n] = new THREE.Mesh(netGeo(), netM);
            this.root.add(m);
          }
          const g = this.AV.get(a.i).G.position,
            s = (small(a.k) ? 0.42 : 1.05) * look(a.k, a.d).size,
            q = 1 + Math.sin(this.t * 13 + a.i) * 0.04;
          m.visible = true;
          m.position.set(g.x, 0.12, g.z);
          m.scale.set(s * q, s * (small(a.k) ? 1.2 : 1.1), s / q);
          m.rotation.y = a.i;
          n++;
        }
    for (; n < nets.length; n++) nets[n].visible = false;
    const T = (this.trG ||= new Map()),
      tr = (on && this.s.ex && this.s.ex.tr) || [],
      seen = new Set();
    for (const t of tr) {
      seen.add(t.i);
      let g = T.get(t.i);
      if (!g) {
        g = trapModel(GOODS[t.k] ? GOODS[t.k].c : '#fff');
        g.position.set(t.x, 0, t.z);
        g.rotation.y = t.i;
        this.root.add(g);
        T.set(t.i, g);
      }
      const q = t.f ? 0 : 1.9;
      g.door.rotation.x += (-q - g.door.rotation.x) * 0.25;
      g.bait.visible = !t.f;
    }
    for (const [i, g] of T)
      if (!seen.has(i)) {
        this.root.remove(g);
        T.delete(i);
      }
    const C = (this.cgV ||= new Map()),
      cs = new Set();
    for (const a of this.s.ani)
      if (a.cg && a.cg.length) {
        cs.add(a.i);
        let g = C.get(a.i);
        if (!g || g.n !== a.cg.length) {
          if (g) this.root.remove(g);
          g = packModel(a.cg);
          g.n = a.cg.length;
          this.root.add(g);
          C.set(a.i, g);
        }
        const v = this.AV.get(a.i);
        if (!v) continue;
        g.visible = v.G.visible;
        g.position.copy(v.G.position);
        g.position.y += (this.saddle(a)[1] + 0.36) * (a.zz ? 0.45 : 1);
        g.rotation.y = v.G.rotation.y;
      }
    for (const [i, g] of C)
      if (!cs.has(i)) {
        this.root.remove(g);
        C.delete(i);
      }
    if (!this.pboat) {
      this.pboat = K.boat({ sail: 1, c: '#c13560' });
      this.pboat.scale.setScalar(1.35);
      this.pboat.rotation.y = Math.PI / 2;
      this.root.add(this.pboat);
    }
    this.pboat.position.set(18, SEA + 0.08 + Math.sin(this.t * 1.1) * 0.035, 6.9);
    this.pboat.visible = this.me.G.position.x < XB;
  },
  exGoal() {
    // strzałka: do rzadkiego tropu, a gdy coś już prowadzisz, do łodzi
    const e = this.s.ex,
      m = this.me.G.position,
      h = this.mount(),
      cargo = this.s.ani.some(
        (a) =>
          a.held === this.myId || (a.rope && this.boss(a) === this.myId && !slotsOf(a)) || (this.boss(a) === this.myId && (a.cg || a.fr)),
      );
    let b = null;
    if (!cargo) for (const a of this.s.ani) if (a.star && a.wild && a.x > XB && (!b || dist(a, m) < dist(b, m))) b = a;
    const far = b && dist(b, m),
      bt = dist({ x: EDGE + 0.6, z: 0 }, m);
    return {
      t: `${THEMES[e.th].n}. ${b ? _t`Strzałka prowadzi do rzadkiego zwierzęcia: ${aniLow(b)}, ${TIER[look(b.k, b.d).tier]}` : _t('Strzałka prowadzi do łodzi, którą wrócisz do portu')}.`,
      p: _t`${b ? Math.round(far) : Math.round(bt)} m, złapane ${e.got || 0}${h ? _t`, koń ${Math.round((h.sn ?? 1) * 10) * 10}%` : ''}`,
      at: b ? (far > 7 ? new THREE.Vector3(b.x, 1.4, b.z) : null) : bt > 5 ? new THREE.Vector3(EDGE - 0.6, 1, 0) : null,
    };
  },
  drag(q) {
    // ile lasso ciągnie mnie w tej chwili
    let x = 0,
      z = 0;
    if (!this.xl) return null;
    for (const a of this.s.ani)
      if (a.ls && a.ls.includes(this.myId) && !(a.zt > 0)) {
        const g = this.AV.get(a.i)?.G.position;
        if (!g) continue;
        const d = Math.hypot(g.x - q.x, g.z - q.z);
        if (d <= 3.2) continue;
        const m = WAY[a.k].m,
          k =
            ((Math.min(d, 7) - 3.2) * (this.spent ? 2.4 : 1.55) * m * (0.35 + 0.65 * (a.sn ?? 1))) /
            (m + 1 + this.boost(this.myId).pow * 2.2);
        x += ((g.x - q.x) / d) * k;
        z += ((g.z - q.z) / d) * k;
      }
    return x || z ? [x, z] : null;
  },
  scanEx(m) {
    const S = this.s,
      h = this.held(),
      at = (x, z, o) => ({ x, z, once: 1, ...o });
    const pack = (a) =>
        S.ani.find(
          (q) =>
            q !== a &&
            !q.wild &&
            slotsOf(q) &&
            dist(q, m) < 3.6 &&
            (q.cg || []).reduce((s, c) => s + boxOf(c), 0) + boxOf(a) <= slotsOf(q) &&
            this.boss(q) === this.myId,
        ),
      hs = this.mount(),
      cap = hs && hs.sd && this.inHand(this.myId).length && this.tackAct(hs);
    const boat = m.x > XB && Math.hypot(m.x - EDGE - 0.4, m.z) < 3.6;
    if (this.tg && !boat)
      return [
        at(m.x + this.tg.x, m.z + this.tg.z, { label: _t('Rzuć'), sub: RZUT[this.tg.k].n, time: 0, run: () => this.throwNow() }),
        at(m.x, m.z, { label: _t('Anuluj'), time: 0, run: () => (this.tg = null) }),
      ];
    if (boat) {
      const X = m.x + Math.sin(this.look) * 0.75,
        Z = m.z + Math.cos(this.look) * 0.75,
        lz = S.ani.find((a) => a.ls && a.ls.includes(this.myId));
      return [
        at(EDGE + 0.4, 0, { label: _t('Wracaj'), sub: _t('do portu'), time: 0, run: () => (this.tg = null), cmd: ['exback'] }),
        h
          ? at(X, Z, { label: _t('Postaw'), time: 0, cmd: ['drop', X, Z] })
          : lz
            ? at(lz.x, lz.z, { label: _t('Puść lasso'), time: 0, cmd: ['unlasso', lz.i] })
            : null,
      ];
    }
    if (h) {
      const b = S.tools.cage > 0 && pack(h);
      if (!b) return null;
      const g = this.AV.get(b.i)?.G.position || b;
      return [
        at(g.x, g.z, { label: _t('Do klatki'), sub: _t`wolne ${S.tools.cage}`, time: 0.8, cmd: ['cage', h.i, b.i] }),
        at(m.x + Math.sin(this.look) * 0.75, m.z + Math.cos(this.look) * 0.75, {
          label: _t('Postaw'),
          time: 0,
          cmd: ['drop', m.x + Math.sin(this.look) * 0.75, m.z + Math.cos(this.look) * 0.75],
        }),
      ];
    }
    if (m.x < XB) {
      const b = S.ani.find((q) => q.cg && q.cg.length && !q.ride && dist(q, m) < 2.2);
      if (b && !this.sel1 && !this.mount())
        return [at(b.x, b.z, { label: _t('Wypuść'), sub: _t`z klatki, ${b.cg.length}`, time: 0.8, cmd: ['uncage', b.i] }), null];
      if (!this.sel1 && Math.hypot(m.x - 18, m.z - 4.2) < 1.7 && (m.z > 3.4 || !(S.pal || []).some((p) => [0, 4].includes(p.i))))
        return [
          at(18, 4.6, { label: _t('Wyprawa'), sub: S.ex ? _t('trwa, dołącz') : _t('łódź'), time: 0, run: () => this.app.open('exp') }),
          null,
        ];
      return null;
    }
    if (cap && !cap.miss) return [at(m.x, m.z, cap), null];
    const lo = this.looped();
    if (lo) return [at(lo.x, lo.z, { label: _t('Zaciągnij!'), sub: _t('albo odbiegnij'), time: 0, cmd: ['cinch', lo.i] }), null];
    const mine = S.ani.find((a) => a.ls && a.ls.includes(this.myId));
    let w = this.sel1 && this.sel1.key[0] === 'a' ? this.ani(+this.sel1.key.slice(1)) : null;
    if (w && !w.wild) return null;
    w ||= mine;
    if (!w) {
      let bs = 11;
      for (const a of S.ani) {
        if (!a.wild) continue;
        const g = this.AV.get(a.i)?.G.position;
        if (!g) continue;
        const d = Math.hypot(g.x - m.x, g.z - m.z);
        if (d > 10) continue;
        const u = Math.abs(
            Math.atan2(Math.sin(Math.atan2(g.x - m.x, g.z - m.z) - this.look), Math.cos(Math.atan2(g.x - m.x, g.z - m.z) - this.look)),
          ),
          s = d + u * 1.6 - (this.easy(a) ? 2 : 0);
        if (s < bs) {
          bs = s;
          w = a;
        }
      }
    }
    if (w) {
      const g = this.AV.get(w.i)?.G.position || w,
        d = Math.hypot(g.x - m.x, g.z - m.z),
        big = !small(w.k),
        e = this.easy(w),
        o = { ai0: w.i },
        un = w.ls && w.ls.includes(this.myId) ? at(g.x, g.z, { ...o, label: _t('Puść lasso'), time: 0, cmd: ['unlasso', w.i] }) : null;
      const near = !hs && !this.held() && this.mountNear(m),
        up =
          near &&
          at(near.x, near.z, {
            ...o,
            label: _t('Dosiądź'),
            sub: un ? _t('trzymasz lasso') : '',
            time: un ? 0 : 0.5,
            cmd: ['ride', near.i],
          }),
        tie = hs ? null : this.tackNear(m);
      if (e && big && hs) return [at(g.x, g.z, { ...o, label: _t('Zsiądź'), sub: _t('i załóż linę'), time: 0, cmd: ['unride', hs.i] }), un];
      if (tie && !un) return [tie, up];
      if (e && big && d < 3 && this.handFull(this.myId, w))
        return [
          at(g.x, g.z, {
            ...o,
            label: _t('Załóż linę'),
            sub: _t('pełne ręce'),
            miss: _t('Masz pełne ręce. Przypnij zwierzę do siodła albo poproś drugą osobę.'),
            time: 1,
          }),
          up || un,
        ];
      if (e)
        return d < 3
          ? [
              at(g.x, g.z, {
                ...o,
                ...(big && this.ropes() < 1
                  ? { label: _t('Załóż linę'), sub: _t('brak liny'), miss: _t('Wszystkie liny są zajęte. Zamów więcej w porcie.'), time: 1 }
                  : { label: big ? _t('Załóż linę') : KINDS[w.k].pet ? _t('Oswój') : _t('Weź na ręce'), time: 0.7, cmd: ['grab', w.i] }),
              }),
              un,
            ]
          : [at(g.x, g.z, { ...o, label: _t('Podejdź'), sub: _t('jest twoje'), time: 0 }), un];
      if (un && up) return [up, un];
      if (un)
        return [
          at(g.x, g.z, { ...o, label: _t('Trzymaj'), sub: _t`siły ${Math.round((w.sn ?? 1) * 100)}%`, time: 0 }),
          S.tools.net > 0 && d < 5
            ? at(g.x, g.z, { ...o, label: _t('Sieć'), sub: _t('celuj'), time: 0, run: () => this.prep('net', w) })
            : un,
        ];
      const rl = this.reeling(),
        breath = rl > 0 ? _t('Zwijasz linę po rzucie.') : (this.stm ?? 1) < 0.07 ? _t('Złap oddech, brakuje ci sił na rzut.') : null,
        ls = big
          ? at(g.x, g.z, {
              ...o,
              label: _t('Lasso'),
              sub: S.tools.lasso ? (rl > 0 ? _t`zwijasz ${rl.toFixed(1).replace('.', DOT)}` : _t('celuj')) : _t('nie masz'),
              miss: S.tools.lasso ? breath : _t('Lasso kupisz w porcie, przed wyprawą.'),
              run: () => this.prep('lasso', w),
              time: 0,
            })
          : null,
        nt = at(g.x, g.z, {
          ...o,
          label: _t('Sieć'),
          sub: S.tools.net > 0 ? _t`masz ${S.tools.net}` : _t('nie masz'),
          miss: S.tools.net > 0 ? breath : _t('Sieci kupisz w porcie, przed wyprawą.'),
          run: () => this.prep('net', w),
          time: 0,
        });
      return ls ? [ls, up || nt] : [nt, up || null];
    }
    if (this.mount()) return null;
    for (const t of (S.ex && S.ex.tr) || [])
      if (!t.f && Math.hypot(t.x - m.x, t.z - m.z) < 1.8)
        return [at(t.x, t.z, { label: _t('Zwiń'), sub: _t('pułapkę'), time: 0.6, cmd: ['untrap', t.i] }), null];
    if (S.tools.cage > 0) {
      const c = S.ani.find((a) => !a.wild && !small(a.k) && boxOf(a) && a.rope && a.rope.p === this.myId && dist(a, m) < 4 && pack(a));
      if (c) {
        const b = pack(c);
        return [at(c.x, c.z, { label: _t('Do klatki'), sub: aniLow(c), time: 1.4, cmd: ['cage', c.i, b.i] }), null];
      }
    }
    return null;
  },
  trapAct(m) {
    // gdy nie ma nic innego do roboty
    const S = this.s,
      k = this.feedKind(),
      x = m.x + Math.sin(this.look),
      z = m.z + Math.cos(this.look);
    return S.tools.trap > 0
      ? {
          x,
          z,
          once: 1,
          feed: 1,
          label: _t('Pułapka'),
          sub: k ? GOODS[k].n : _t('brak przynęty'),
          miss: k ? null : _t('Weź na wyprawę warzywa, owoce albo paszę na przynętę.'),
          time: 1,
          cmd: ['trap', x, z, k],
        }
      : null;
  },
};
export const SNACK = ['apple', 'carrot', 'tomato', ...Object.keys(FOOD)];
const NONE = { pow: 0, run: 0, stam: 0, warm: 0, perk: '' },
  inc = (o, k, n = 1) => {
    o[k] = (o[k] || 0) + n;
    if (o[k] <= 0) delete o[k];
  };
function trapModel(c) {
  const G = new THREE.Group(),
    g = new Geo(3),
    W = '#c98f5a',
    D = '#8a5b3b';
  g.box(0, 0, 0, 1.1, 0.07, 1.3, D);
  g.box(0, 1.0, 0, 1.1, 0.07, 1.3, D);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.box(s * 0.52, 0.05, -0.6 + i * 0.24, 0.06, 0.98, 0.06, W);
  for (let i = 0; i < 5; i++) g.box(-0.5 + i * 0.25, 0.05, -0.62, 0.06, 0.98, 0.06, W);
  G.add(g.mesh());
  const d = new Geo(2);
  for (let i = 0; i < 5; i++) d.box(-0.44 + i * 0.22, -0.95, 0, 0.06, 0.95, 0.06, W);
  d.box(0, -0.08, 0, 1.0, 0.08, 0.08, D);
  G.door = d.mesh();
  G.door.position.set(0, 1.03, 0.62);
  G.door.rotation.x = -1.9;
  G.add(G.door);
  const b = new Geo(1);
  for (let i = 0; i < 3; i++) b.blob(-0.14 + i * 0.14, 0.07, -0.2 + (i % 2) * 0.1, 0.18, 0.16, 0.18, c);
  G.bait = b.mesh();
  G.add(G.bait);
  return G;
}
function packModel(l) {
  const g = new Geo(4),
    W = '#c98f5a',
    D = '#8a5b3b';
  l.forEach((q, i) => {
    const s = i % 2 ? 1 : -1,
      y = (i >> 1) * 0.42 - (l.length > 1 ? 0.1 : 0),
      x = l.length > 1 ? s * 0.36 : 0,
      b = boxOf(q) > 1 ? 1.25 : 1;
    g.box(x, y, -0.05, 0.42 * b, 0.05, 0.55 * b, D);
    g.box(x, y + 0.34 * b, -0.05, 0.42 * b, 0.05, 0.55 * b, D);
    for (const a of [-1, 1])
      for (let j = 0; j < 4; j++) {
        g.box(x + a * 0.19 * b, y, -0.05 + (-0.25 + j * 0.165) * b, 0.035, 0.36 * b, 0.035, W);
        g.box(x + (-0.18 + j * 0.12) * b, y, -0.05 + a * 0.26 * b, 0.035, 0.36 * b, 0.035, W);
      }
    g.blob(
      x,
      y + 0.05,
      -0.05,
      0.27 * b,
      0.24 * b,
      0.36 * b,
      { hen: '#fff7ea', hen2: '#c8702f', duck: '#ffffff', sheep: '#fffdf6', goat: '#c9a06a', pig: '#f2a6b0' }[q.k] || '#d9b98c',
    );
  });
  g.box(0, -0.12, -0.05, 0.75, 0.06, 0.5, '#b8244f');
  const G = new THREE.Group();
  G.add(g.mesh());
  return G;
}
export { EDGE };
