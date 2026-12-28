// Wyspy graczy: kilka własnych gospodarstw w przeglądarce, cumowanie wyspy gościa u gospodarza i role w pokoju.
// Zasada: na czyjej wyspie stoisz, tego magazynu i monet używasz. Zwierzęta, pojazdy i worki mają właściciela (pole f).
import * as SCH from './schowek.js';
import * as THREE from 'three';
import * as K from '../grafika/models.js';
import { Kit, M, clamp } from '../grafika/engine.js';
import { PARTS, SHOP } from '../dane/parts.js';
import { VEH } from '../grafika/vehicles.js';
import { cleanLoad } from './ladunki.js';
import * as BL from '../grafika/buildings.js';
import { N, KINDS, BUILDS, GOODS, LANDS, COLORS } from '../dane/data.js';
import { _t } from '../jezyk/t.js';

const H = N / 2,
  FL = Math.floor,
  R = Math.random,
  key = (x, z) => x + ',' + z,
  un = (k) => k.split(',').map(Number),
  inc = (o, k, n = 1) => {
    o[k] = (o[k] || 0) + n;
    if (o[k] <= 0) delete o[k];
  };
export const PK = ['coins', 'inv', 'mat', 'goods', 'seeds', 'tools', 'plans', 'st', 'gq'],
  MAXDOCK = 4,
  PORT = [17.3, 3.9];
const nat = (t) => t.startsWith('t_') || t === 'rock' || t === 'stump' || t === 'mown',
  num = (v, d = 0) => (Number.isFinite(+v) ? +v : d),
  inHome = (x, z) => x >= -H && x < H && z >= -H && z < H,
  // budynek na granicy działek należy do tej, na której ma środek
  homeB = (b) => {
    if (!BUILDS[b.t]) return false;
    const [w, d] = BL.size(b.t, b.r || 0);
    return inHome(b.x + w / 2, b.z + d / 2);
  },
  grid = (v) => FL((v + H) / N);
const HARD = {
    name: 1,
    order: 1,
    sell: 1,
    sells: 1,
    sellani: 1,
    sellbags: 1,
    bulk: 1,
    upg: 1,
    buy: 1,
    nap: 1,
    path: 1,
    unpath: 1,
    net: 1,
    netoff: 1,
    place: 1,
    take: 1,
    site: 1,
    raze: 1,
  },
  XZ0 = {
    brew: 1,
    crank: 1,
    fetch: 1,
    unbrew: 1,
    stow: 1,
    till: 1,
    sow: 1,
    water: 1,
    fert: 1,
    harv: 1,
    chop: 1,
    stump: 1,
    mine: 1,
    apple: 1,
    take: 1,
    belt: 1,
    mow: 1,
    pave: 1,
    unpath: 1,
    feed: 1,
    pour: 1,
    scoop: 1,
  };

/* ================= własne wyspy: do pięciu zapisów ================= */
export const MAXSLOT = 5;
const META = 'farmalot-wyspy';
let meta = { cur: 1, n: {} };
try {
  const m = JSON.parse(localStorage.getItem(META));
  if (m && m.n) meta = { cur: clamp(m.cur | 0, 1, MAXSLOT), n: m.n };
} catch (e) {
  /* pierwsza wyspa */
}
const keep = () => {
  try {
    localStorage.setItem(META, JSON.stringify(meta));
  } catch (e) {
    /* nic */
  }
};
export const slotKey = (i = meta.cur) => (i === 1 ? 'kepa-3' : 'kepa-3-' + i);
export const slot = {
  get cur() {
    return meta.cur;
  },
  set(i) {
    meta.cur = i;
    keep();
  },
  name: (i = meta.cur) => meta.n[i] || (i === 1 ? _t('Pierwsza wyspa') : _t('Wyspa ') + i),
  rename(i, t) {
    meta.n[i] = String(t).slice(0, 20);
    keep();
  },
  list() {
    const l = [];
    for (let i = 1; i <= MAXSLOT; i++) {
      const s = SCH.read(slotKey(i));
      if (s && s.v === 3)
        l.push({
          i,
          name: this.name(i),
          coins: s.coins | 0,
          lands: 1 + (s.own || []).length,
          ani: (s.ani || []).filter((a) => !a.wild).length,
        });
      else if (i === meta.cur) l.push({ i, name: this.name(i), coins: 90, lands: 1, ani: 3 });
    }
    return l;
  },
  free() {
    for (let i = 1; i <= MAXSLOT; i++) if (i !== meta.cur && !localStorage.getItem(slotKey(i))) return i;
    return 0;
  },
  del(i) {
    SCH.drop(slotKey(i));
    delete meta.n[i];
    keep();
  },
  read(i = meta.cur) {
    return SCH.read(slotKey(i));
  },
  write(s) {
    SCH.write(slotKey(), s);
  },
};

/* ================= pakowanie wyspy do podróży ================= */
export function unbox(s) {
  // paczki czekające w porcie wypakowują się same przed wypłynięciem
  let n = 0;
  const give = (id, q, dna) => {
    const [t, k, g] = id.split(':');
    n++;
    if (t === 'A') {
      if (KINDS[k])
        s.ani.push({
          i: s.nid++,
          k,
          x: 8 + R() * 3,
          z: -2 + R() * 4,
          r: 0,
          T: 0.5,
          wild: 0,
          sx: g === 'm' ? 'm' : 'f',
          ...(dna ? { d: dna } : {}),
        });
    } else if (t === 'V') {
      if (VEH[k]) s.veh.push({ i: s.nid++, t: k, x: 6 + (s.veh.length % 3) * 3, z: -3 + (s.veh.length % 2) * 4, r: 0 });
    } else inc(s[{ T: 'tools', S: 'seeds', P: 'plans', M: 'mat', C: 'inv', F: 'goods' }[t]], k, q);
  };
  s.veh ||= [];
  for (const p of [...(s.pal || []), ...(s.order || [])])
    if (p.t === 'box') for (const [id, q] of p.l) give(id, q);
    else if (SHOP[p.t]) give(p.t, p.n, p.d);
  s.pal = [];
  s.order = null;
  if (s.blk) s.coins += s.blk.v | 0;
  s.blk = null;
  s.first = 0;
  return n;
}
export const homePart = (s) => ({
  cells: s.cells.filter(([x, z]) => inHome(x, z)),
  bld: (s.bld || []).filter(homeB),
  ani: (s.ani || []).filter((a) => inHome(a.x, a.z)),
  items: (s.items || []).filter((a) => inHome(a.x, a.z)),
  veh: (s.veh || []).filter((a) => inHome(a.x, a.z)),
  bags: (s.bags || []).filter((a) => inHome(a.x, a.z)),
  s: Object.fromEntries(PK.map((k) => [k, s[k] ?? {}])),
  nt: (Array.isArray(s.nt) ? s.nt : []).reduce(
    (o, v, i, a) => (i % 3 === 0 && inHome(a[i], a[i + 1]) ? [...o, a[i], a[i + 1], a[i + 2]] : o),
    [],
  ),
  ...(s.dz ? { dz: 1 } : {}), // dzika wyspa nie ma domu ani studni na stałe
});

const Z0 = [0, 0];
export const Dock = {
  dockInit(s) {
    this.docks = new Map();
    this.ro = s.ro || {};
    this.cf = null;
    this.dn = 0;
    this.mvN = 0;
    const l = s.dk;
    delete s.dk;
    delete s.ro;
    if (Array.isArray(l)) for (const d of l) this.addDock(d, 1);
  },
  farmAt(x, z) {
    const id = this.docks.size ? this.own.get(key(grid(x), grid(z))) : 0;
    return id && id[0] === '@' ? id.slice(1) : null;
  },
  dockAt(x, z) {
    if (this.docks.size) for (const D of this.docks.values()) if (x >= D.x - H && x < D.x + H && z >= D.z - H && z < D.z + H) return D;
    return null;
  },
  moving(x, z) {
    if (!this.mvN) return null;
    const D = this.dockAt(x, z);
    return D && D.k < 1 ? D : null;
  },
  dOff(x, z) {
    const D = this.moving(x, z);
    return D ? D.o : Z0;
  },
  // wykonuje fn tak, jakby magazynem świata był magazyn wyspy f
  withF(f, fn) {
    const D = f && this.docks.get(f),
      was = this.cf;
    if (!D || was === f) return fn();
    const s = this.s,
      o = {};
    for (const k of PK) {
      o[k] = s[k];
      s[k] = D.s[k];
    }
    this.st = s.st;
    this.cf = f;
    try {
      return fn();
    } finally {
      for (const k of PK) {
        D.s[k] = s[k];
        s[k] = o[k];
      }
      this.st = s.st;
      this.cf = was;
    }
  },
  farmFor(pl, name, a) {
    if (pl.x > 250) return this.ownerAt(pl.id, pl.x, pl.z);
    let p = null;
    if (XZ0[name]) p = [a[0], a[1]];
    else if (name === 'place' || name === 'site' || name === 'path' || name === 'net' || name === 'netoff') p = [a[1], a[2]];
    else if ((name === 'vtill' || name === 'vsow') && Array.isArray(a[0]) && a[0][0]) p = a[0][0];
    else if (name === 'vharv' && Array.isArray(a[1]) && a[1][0]) p = a[1][0];
    else if (name === 'item') {
      const e = this.s.items.find((q) => q.i === a[0]);
      if (e) p = [e.x, e.z];
    } else if (name === 'raze') {
      const b = this.s.bld.find((q) => q.i === a[0]);
      return (b && b.f) || null;
    } else if (name === 'unpack') {
      const e = this.s.pal.find((q) => q.i === a[0]);
      return (e && e.f) || null;
    } else if (name === 'bagtake') {
      const e = this.bag(a[0]);
      return (e && e.f) || null;
    }
    return p ? this.farmAt(num(p[0]) + 0.5, num(p[1]) + 0.5) : this.farmAt(pl.x, pl.z);
  },
  hostId() {
    return this.auth ? this.myId : this.app.net.host;
  },
  full(id, f) {
    return !!window.KEPA_SERWER || (f ? f === id : id === this.hostId() || this.ro[id] === 'p');
  },
  deny(id, name, f) {
    if (name === 'name' && !this.full(id, f)) return _t('Imiona nadaje gospodarz albo partner.');
    if (!HARD[name] || this.full(id, f)) return name === 'buy' && f ? _t('Wyspy dokupuje gospodarz przy swoim brzegu.') : null;
    return f
      ? _t`To wyspa gracza ${this.docks.get(f)?.n || ''}. Tu możesz tylko pomagać.`
      : _t('Jako pomocnik nie sprzedajesz, nie zamawiasz i nie budujesz. Gospodarz może zrobić cię partnerem.');
  },
  /* ---------- wygląd i ruch zacumowanej wyspy ---------- */
  addDock(d, now) {
    const D = {
        id: String(d.id),
        u: d.u,
        dz: d.dz ? 1 : 0,
        n: String(d.n || _t('Gracz')).slice(0, 14),
        c: clamp(d.c | 0, 0, 5),
        x: num(d.x),
        z: num(d.z),
        m: num(d.m, 1),
        s: d.s,
        k: now && !d.o ? 1 : 0,
        out: 0,
        o: [0, 0],
        ok: now ? 1 : 0,
      },
      G = new THREE.Group(),
      k = new Kit(40),
      gk = new Kit(41);
    this.root.add(G);
    D.G = G;
    K.chunk(gk, 'meadow', {
      w: N,
      d: N,
      tufts: 420,
      avoid: [
        [-12.6, -14.6, -4.6, -7],
        [-3, -1, 3, 4],
      ],
    });
    if (!D.dz) K.well(k, -1.5, -6.5);
    K.board(k, 13, -7.5);
    k.at(13, 0, 7.5, 0, (k) => K.stall(k, 0, 0, 0, COLORS[D.c], ['#f07a24', '#a9d977', '#e5342f']), 1.2);
    const P = [];
    for (let i = 0; i < 26; i++) P.push([-8.3 + i * 0.86, -6.9 + Math.sin(i * 0.5) * 0.4 + i * 0.27]);
    if (!D.dz) K.path(k, P);
    K.path(
      k,
      [...Array(16)].map((_, i) => [14 + Math.sin(i) * 0.15, -6.4 + i * 0.86]),
    );
    const L = K.lantern(k, -5.3, -7.3);
    k.g.box(10.6, 0, -7.4, 0.12, 3.4, 0.12, K.DWOOD);
    k.g.box(11.25, 2.5, -7.4, 1.2, 0.75, 0.05, COLORS[D.c], { ch: 0 });
    k.g.box(10.6, 3.4, -7.4, 0.2, 0.2, 0.2, '#f2b92c');
    gk.build(G, M.deco, false);
    k.build(G);
    const X = D.x,
      Z = D.z;
    D.l = this.block(X, Z, N, N, 1);
    D.r0 = [
      [-2.1, -7.1, -0.9, -5.9],
      [12, -7.8, 14, -7.2],
      [11.8, 7, 14.2, 8],
      [10.5, -7.5, 10.7, -7.3],
    ]
      .slice(D.dz)
      .map(([a, b, c, e]) => [X + a, Z + b, X + c, Z + e, 0]);
    D.wet = D.dz ? [X, Z, -9] : [X - 1.5, Z - 6.5, 0.9];
    D.lamp = [X + L[0], L[1], Z + L[2]];
    D.sale = [X + 13, Z + 7.5];
    D.board = [X + 13, Z - 7.5];
    D.cells = [12, 13].map((q) => key(q + X, 7 + Z));
    D.house = D.dz ? null : { i: -D.m, t: 'dom', x: -12 + X, z: -14 + Z, r: 0, s: 4, f: D.id };
    const r = Math.hypot(X, Z) || 1;
    D.dir = [X / r, Z / r];
    this.docks.set(D.id, D);
    this.mvN = 1;
    if (D.k >= 1) this.dockOn(D);
    this.dirty = true;
    if (this.app) this.app.relabel();
    return D;
  },
  dockOn(D) {
    this.own.set(key(grid(D.x), grid(D.z)), '@' + D.id);
    this.R0.push(...D.r0);
    this.wet.push(D.wet);
    this.lamps0.push(D.lamp);
    for (const c of D.cells) this.sale.add(c);
    D.on = 1;
    D.o = [0, 0];
    if (this.ropeM) {
      this.walls();
      this.dirty = true;
      this.app.relabel();
      this.paintTone();
    }
  },
  dockOff(D) {
    if (!D.on) return;
    D.on = 0;
    this.own.delete(key(grid(D.x), grid(D.z)));
    this.R0 = this.R0.filter((q) => !D.r0.includes(q));
    this.wet = this.wet.filter((q) => q !== D.wet);
    this.lamps0 = this.lamps0.filter((q) => q !== D.lamp);
    for (const c of D.cells) this.sale.delete(c);
    this.paintTone();
    this.walls();
    this.dirty = true;
    this.app.relabel();
  },
  dockGo(D) {
    // wyspa odpływa: kto na niej stał, wraca do portu
    if (D.out) return;
    const m = this.me.G.position,
      here = this.dockAt(m.x, m.z) === D;
    D.out = 1;
    D.k = Math.min(D.k, 0.999);
    this.mvN = 1;
    this.dockOff(D);
    if (here) {
      this.stop();
      this.sel1 = null;
      m.set(PORT[0], 0, PORT[1]);
      if (this.dvi) {
        this.dvi = 0;
        this.me.sit = null;
      }
      this.hr0 = null;
      this.app.toast(_t('Wyspa odpłynęła. Jesteś z powrotem w porcie.'));
    }
  },
  dockDrop(D) {
    this.dockOff(D);
    this.root.remove(D.G);
    D.G.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
    });
    this.land.splice(this.land.indexOf(D.l), 1);
    this.docks.delete(D.id);
    const v = D.house && this.BV.get(D.house.i);
    if (v) {
      this.root.remove(v.G);
      this.BV.delete(D.house.i);
    }
    this.walls();
    this.dirty = true;
    this.app.relabel();
  },
  runDocks(dt) {
    if (!this.docks.size) {
      this.mvN = 0;
      return;
    }
    let mv = 0;
    for (const D of [...this.docks.values()]) {
      if (D.k >= 1 && !D.out) continue;
      mv++;
      D.k = clamp(D.k + (D.out ? -dt / 7 : dt / 8), 0, D.out ? 0.999 : 1);
      const e = 1 - Math.pow(1 - D.k, 2.2),
        q = 72 * (1 - e);
      D.o = [D.dir[0] * q, D.dir[1] * q];
      const b = Math.sin(this.t * 1.3) * 0.07 * Math.min(1, q);
      D.G.position.set(D.x + D.o[0], b, D.z + D.o[1]);
      D.l.x = D.x + D.o[0];
      D.l.z = D.z + D.o[1];
      if (q > 1)
        for (let i = 0; i < 3; i++)
          if (R() < dt * 30) {
            const a = (R() - 0.5) * N,
              s = D.out ? 1 : -1;
            this.app.fx.add(
              D.l.x + D.dir[0] * s * H + D.dir[1] * a,
              -0.45,
              D.l.z + D.dir[1] * s * H - D.dir[0] * a,
              D.dir[0] * s,
              0.8,
              D.dir[1] * s,
              '#ffffff',
              1.2,
              0.24,
              1.6,
              0.6,
            );
          }
      if (D.k >= 1 && !D.out) {
        D.G.position.set(D.x, 0, D.z);
        D.l.x = D.x;
        D.l.z = D.z;
        this.dockOn(D);
        if (D.id === this.myId) this.app.toast(_t('Twoja wyspa stoi przy brzegu. Idź za strzałką.'));
        else this.app.toast(_t`Przypłynęła wyspa gracza ${D.n}.`);
      } else if (D.out && D.k <= 0) {
        if (this.auth) this.dockPurge(D);
        else D.G.visible = false;
      }
    }
    this.mvN = mv;
  },
  /* ---------- gospodarz: przyjęcie i odprawa ---------- */
  berth() {
    // wolne miejsce przy brzegu: styka się z wyspą gospodarza i nie leży na trasie statku
    let b = null,
      bs = 1e9;
    for (let x = -2; x <= 0; x++)
      for (let z = -2; z <= 2; z++) {
        const k = key(x, z);
        if (this.own.has(k) || [...this.docks.values()].some((D) => D.x === x * N && D.z === z * N)) continue;
        if (
          ![
            [0, 1],
            [1, 0],
            [0, -1],
            [-1, 0],
          ].some(([i, j]) => {
            const o = this.own.get(key(x + i, z + j));
            return o && o[0] !== '@';
          })
        )
          continue;
        const s = Math.hypot(x, z) + (LANDS.some((L) => L.x === x * N && L.z === z * N) ? 1.4 : 0) + (z < 0 ? 0.05 : 0);
        if (s < bs) {
          bs = s;
          b = [x * N, z * N];
        }
      }
    return b;
  },
  dock(peer, n, c, u, d) {
    if (!d || !Array.isArray(d.cells) || !d.s) return _t('Nie udało się wczytać twojej wyspy.');
    for (const D of [...this.docks.values()]) if (D.id === peer || (u && D.u === u)) this.dockPurge(D);
    if (this.docks.size >= MAXDOCK) return _t('Przy tej wyspie nie ma już wolnego brzegu. Grasz jako pomocnik.');
    const at = this.berth();
    if (!at) return _t('Przy tej wyspie nie ma wolnego brzegu. Grasz jako pomocnik.');
    const [X, Z] = at,
      s = {};
    for (const k of PK)
      if (k === 'coins') s.coins = clamp(num(d.s.coins) | 0, 0, 1e9);
      else {
        s[k] = {};
        if (d.s[k] && typeof d.s[k] === 'object')
          for (const [q, v] of Object.entries(d.s[k]).slice(0, 80)) if (/^[\w*]{1,16}$/.test(q) && num(v) > 0) s[k][q] = num(v);
      }
    const D = this.addDock({ id: peer, u, n, c, x: X, z: Z, m: ++this.dn, s, dz: d.dz });
    for (const [x, z, p] of d.cells.slice(0, N * N)) {
      const a = x | 0,
        b = z | 0;
      if (!inHome(a, b) || !p || !(PARTS[p.t] || nat(String(p.t)))) continue;
      const q = { ...p };
      delete q.o;
      if (Array.isArray(q.m)) q.m = [q.m[0] + X, q.m[1] + Z];
      this.C.set(key(a + X, b + Z), q);
      this.tc(a + X, b + Z);
    }
    if (Array.isArray(d.nt)) {
      for (let i = 0; i + 2 < Math.min(d.nt.length, 9000); i += 3)
        if (inHome(d.nt[i] | 0, d.nt[i + 1] | 0) && d.nt[i + 2] & 3)
          this.NT.set(key((d.nt[i] | 0) + X, (d.nt[i + 1] | 0) + Z), d.nt[i + 2] & 3);
      this.netChanged();
    }
    const id = new Map(),
      nx = () => this.s.nid++,
      li = (l, n) => (Array.isArray(l) ? l.slice(0, n) : []),
      ok = (q) => inHome(num(q.x, 99), num(q.z, 99));
    for (const b of li(d.bld, 30))
      if (homeB({ ...b, x: num(b.x, 99), z: num(b.z, 99) }))
        this.s.bld.push({ ...b, i: nx(), x: (b.x | 0) + X, z: (b.z | 0) + Z, m: b.m || {}, f: peer });
    for (const a of li(d.ani, 90))
      if (KINDS[a.k] && ok(a)) {
        const q = this.unpackAni({ ...a });
        this.s.ani.push(
          this.fixAni(
            Object.assign(q, {
              i: nx(),
              x: a.x + X,
              z: a.z + Z,
              f: peer,
              held: null,
              ride: null,
              fo: KINDS[a.k].pet ? peer : null,
              rope: a.rope && a.rope.x !== undefined ? { x: a.rope.x + X, z: a.rope.z + Z } : null,
              ...(a.wild ? { L: '@' + peer } : {}),
            }),
          ),
        );
      }
    for (const e of li(d.items, 90))
      if (GOODS[e.k] && ok(e)) this.s.items.push({ i: nx(), k: e.k, ...(e.n > 1 ? { n: e.n | 0 } : {}), x: e.x + X, z: e.z + Z });
    for (const v of li(d.veh, 30))
      if (VEH[v.t] && ok(v)) {
        const i = nx();
        id.set(v.i, i);
        this.s.veh.push({
          ...v,
          ...(v.bk && !GOODS[v.bk.k] ? { bk: null } : {}),
          i,
          x: v.x + X,
          z: v.z + Z,
          r: num(v.r),
          dr: null,
          pu: null,
          mk: v.mk > 0 ? 1 : 0,
          ln: 0,
          f: peer,
        });
      }
    for (const v of this.s.veh) if (v.f === peer) v.h = v.h ? id.get(v.h) || null : null;
    for (const b of li(d.bags, 700))
      if (ok(b)) {
        const o = b.on && b.on[0] === 'v' ? id.get(+b.on.slice(1)) : 0,
          q = cleanLoad(b);
        if (q) this.s.bags.push({ ...q, i: nx(), x: b.x + X, z: b.z + Z, on: o ? 'v' + o : null, f: peer });
      }
    this.tx('d', 'a', 'b', 'i', 'v', 'g');
    this.say('toast', _t`Na horyzoncie widać wyspę gracza ${D.n}.`);
    return '';
  },
  undock(id) {
    // gość wyszedł: jego rzeczy odpływają z nim, cudze zostają w porcie
    const D = this.docks.get(id);
    if (!D || D.out) return;
    const at = (q) => this.dockAt(q.x, q.z) === D,
      port = (q) => {
        q.x = 11.5 + R() * 2.5;
        q.z = -3 + R() * 6;
        q.tx = q.x;
        q.tz = q.z;
      };
    this.s.ani = this.s.ani.filter((a) => {
      if (a.f === id) return at(a) && !a.held;
      if (at(a)) {
        port(a);
        a.rope = null;
        if (a.wild) a.L = 'home';
      }
      return true;
    });
    this.s.veh = this.s.veh.filter((v) => {
      if (v.f === id) return at(v);
      if (at(v)) {
        v.dr = null;
        port(v);
      }
      return true;
    });
    for (const v of this.s.veh) if (v.h && !this.veh(v.h)) v.h = null;
    for (const v of this.s.veh) if (v.ln && !this.veh(v.ln)) v.ln = 0;
    this.s.bags = this.s.bags.filter((b) => {
      if (b.f === id) return !b.on && at(b);
      if (!b.on && at(b)) port(b);
      return !(b.on && b.on[0] === 'v' && !this.veh(+b.on.slice(1)));
    });
    this.s.pal = this.s.pal.filter((p) => p.f !== id);
    this.dockGo(D);
    this.syncPals();
    this.say('toast', _t`Wyspa gracza ${D.n} odpływa.`);
    this.tx('d', 'a', 'v', 'g', 'p');
  },
  dockPurge(D) {
    const at = (q) => this.dockAt(q.x, q.z) === D;
    for (const k of [...this.C.keys()]) {
      const [x, z] = un(k);
      if (at({ x, z })) {
        this.C.delete(k);
        this.tc(x, z);
      }
    }
    this.s.ani = this.s.ani.filter((a) => a.f !== D.id);
    this.s.bld = this.s.bld.filter((a) => a.f !== D.id);
    if (this.s.rz) this.s.rz = this.s.rz.filter((q) => this.dockAt(q[1], q[2]) !== D);
    this.s.veh = this.s.veh.filter((a) => a.f !== D.id);
    this.s.bags = this.s.bags.filter((a) => a.f !== D.id);
    this.s.items = this.s.items.filter((a) => !at(a));
    if (this.s.logs) this.s.logs = this.s.logs.filter((a) => !at(a));
    for (const k of [...this.NT.keys()]) if (at({ x: un(k)[0], z: un(k)[1] })) this.NT.delete(k);
    this.netChanged();
    this.dockDrop(D);
    this.tx('d', 'a', 'b', 'i', 'v', 'g');
  },
  grant(id, u, on) {
    if (on) this.ro[id] = 'p';
    else delete this.ro[id];
    const l = (this.s.part ||= []);
    if (u) {
      const i = l.indexOf(u);
      if (on && i < 0) l.push(u);
      if (!on && i >= 0) l.splice(i, 1);
    }
    this.tx('d');
    this.say('to', id, on ? _t('Jesteś partnerem: możesz sprzedawać, zamawiać i budować.') : _t('Jesteś teraz pomocnikiem.'));
  },
  /* ---------- sieć ---------- */
  dockData() {
    return [...this.docks.values()].map((D) => ({
      id: D.id,
      n: D.n,
      c: D.c,
      x: D.x,
      z: D.z,
      m: D.m,
      ...(D.out ? { o: 1 } : {}),
      ...(D.dz ? { dz: 1 } : {}),
      s: D.s,
    }));
  },
  mergeDocks(l) {
    const has = new Set();
    for (const d of l) {
      has.add(String(d.id));
      const D = this.docks.get(String(d.id));
      if (!D) {
        if (!d.o) this.addDock(d);
      } else {
        D.s = d.s;
        if (d.o) this.dockGo(D);
      }
    }
    for (const D of [...this.docks.values()]) if (!has.has(D.id)) this.dockDrop(D);
  },
  /* ---------- gość: jego wyspa wraca do jego przeglądarki ---------- */
  saveDock() {
    const D = this.docks.get(this.myId),
      o = this.app.dockOrig;
    if (!D || !o || !D.ok || D.k < 1 || D.out) return;
    const X = D.x,
      Z = D.z,
      cells = [];
    for (const k of this.C.keys()) {
      const [x, z] = un(k);
      if (this.dockAt(x, z) !== D) continue;
      const p = this.cell(x, z);
      if (Array.isArray(p.m)) p.m = [p.m[0] - X, p.m[1] - Z];
      cells.push([x - X, z - Z, p]);
    }
    if (cells.length < (D.cnt || this.app.dockC || 0) * 0.7) return;
    D.cnt = cells.length;
    let nid = Math.max(num(o.nid, 10), 10);
    const out = (l) => (l || []).filter((q) => !inHome(q.x, q.z)),
      mine = (q) => q.f === this.myId,
      id = new Map(),
      pos = (q) => {
        if (this.dockAt(q.x, q.z) === D) {
          q.x = +(q.x - X).toFixed(2);
          q.z = +(q.z - Z).toFixed(2);
        } else {
          q.x = 9 + (nid % 5) * 0.8;
          q.z = -2 + (nid % 7) * 0.7;
        }
        return q;
      };
    const ani = this.s.ani.filter(mine).map((a) => {
        const q = pos(this.aniData(a));
        q.i = nid++;
        delete q.f;
        delete q.held;
        delete q.ride;
        delete q.fo;
        if (q.rope) {
          if (q.rope.p || q.rope.h) delete q.rope;
          else q.rope = { x: q.rope.x - X, z: q.rope.z - Z };
        }
        if (q.wild) q.L = 'home';
        return q;
      }),
      bld = this.s.bld.filter(mine).map((b) => {
        const { f, ...q } = b;
        return { ...q, i: nid++, x: b.x - X, z: b.z - Z };
      }),
      rz = (this.s.rz || []).filter((q) => this.dockAt(q[1], q[2]) === D).map(([t, x, z]) => [t, x - X, z - Z]),
      // jeśli budynku nie ma w danych z pokoju i nikt go tam nie zburzył, to dane nie doszły, a on nie zniknął
      lost = (o.bld || [])
        .filter(
          (b) =>
            homeB(b) &&
            b.s >= 4 &&
            !rz.some((q) => q[0] === b.t && q[1] === b.x && q[2] === b.z) &&
            !bld.some((q) => q.t === b.t && q.x === b.x && q.z === b.z),
        )
        .map((b) => ({ ...b, i: nid++ })),
      items = this.s.items
        .filter((e) => this.dockAt(e.x, e.z) === D)
        .map((e) => ({ ...e, i: nid++, x: +(e.x - X).toFixed(2), z: +(e.z - Z).toFixed(2) }));
    const veh = this.vehData(0)
      .filter(mine)
      .map((v) => {
        const i = nid++;
        id.set(v.i, i);
        const { f, ...q } = pos({ ...v });
        return { ...q, i };
      });
    for (const v of veh)
      if (v.h) {
        v.h = id.get(v.h);
        if (!v.h) delete v.h;
      }
    const bags = this.bagData(0)
        .filter(mine)
        .map((b) => {
          const { f, ...q } = pos({ ...b });
          q.i = nid++;
          if (q.on) {
            const j = id.get(+q.on.slice(1));
            if (j) q.on = 'v' + j;
            else delete q.on;
          }
          return q;
        }),
      pal = [...(o.pal || [])],
      used = new Set(pal.map((p) => p.i));
    for (const p of [...this.s.pal, ...(this.ship.st !== 'away' && this.ship.st !== 'out' ? this.s.order || [] : [])])
      if (p.f === this.myId) {
        let i = 0;
        while (used.has(i)) i++;
        if (i > 7) break;
        used.add(i);
        const { f, ...q } = p;
        pal.push({ ...q, i });
      }
    const s = {
      ...o,
      ...JSON.parse(JSON.stringify(D.s)),
      nid,
      rz: [...(o.rz || []), ...rz].slice(-60),
      cells: [...o.cells.filter(([x, z]) => !inHome(x, z)), ...cells],
      ani: [...out(o.ani), ...ani],
      bld: [...(o.bld || []).filter((b) => !homeB(b)), ...bld, ...lost],
      items: [...out(o.items), ...items],
      veh: [...out(o.veh), ...veh],
      bags: [...out(o.bags), ...bags],
      pal,
      cert: { ...(o.cert || {}), ...(this.app.certs || {}) },
      nt: [
        ...(Array.isArray(o.nt) ? o.nt : []).reduce(
          (l, v, i, a) => (i % 3 === 0 && !inHome(a[i], a[i + 1]) ? [...l, a[i], a[i + 1], a[i + 2]] : l),
          [],
        ),
        ...this.packNet((x, z) => this.dockAt(x, z) === D).map((v, i) => (i % 3 === 0 ? v - X : i % 3 === 1 ? v - Z : v)),
      ],
      me: [12, 0],
    };
    slot.write(s);
  },
};
