// Zapis gry i zmiany przychodzące od gospodarza.
// Metody trafiają do klasy Game (patrz game.js).
// Świat gry. Gospodarz (albo gra solo) liczy wszystko; goście wysyłają polecenia i dostają wyniki.
import { unpack } from '../jezyk/t.js';
import { PARTS } from '../dane/parts.js';
import { GOODS, KINDS, LANDS } from '../dane/data.js';
import { VEH } from '../grafika/vehicles.js';
import { PORT, slotKey } from './dock.js';
import * as SCH from './schowek.js';
import { key, un, nat, START, START2 } from './wspolne.js';

export function fresh() {
  const dz = !window.__stara; // testy ze starym początkiem ustawiają __stara
  return {
    v: 3,
    ...(dz ? { dz: 1 } : {}),
    coins: 90,
    inv: {},
    mat: {},
    goods: {},
    seeds: {},
    tools: {},
    plans: {},
    own: [],
    q: 0,
    st: {},
    pal: [],
    order: (dz ? START2 : START).map((p) => ({ ...p })),
    first: 1,
    nid: 10,
  };
}
export function readSave() {
  const now = SCH.read(slotKey());
  if (now) {
    SCH.note(`wczytana wyspa ${slotKey()}, zapis nr ${now.rev | 0}, budynków ${(now.bld || []).length}`);
    const l = SCH.mend(slotKey(), now);
    if (l.length) now.oddane = l.map((b) => b.t);
    return now;
  }
  if (slotKey() !== 'kepa-3') return null;
  try {
    // wersja 0.2: monety, wyspy i sprzęt przechodzą, klocki zamieniają się w materiały
    const o = JSON.parse(localStorage.getItem('kepa-2'));
    if (!o || o.v !== 2) return null;
    const s = fresh();
    delete s.dz;
    const all = { ...o.inv };
    for (const [, , a] of o.cells || []) for (const p of a) all[p.t] = (all[p.t] || 0) + 1;
    for (const p of o.pal || []) all[p.t] = (all[p.t] || 0) + p.n;
    for (const t of ['fence', 'gate', 'lamp', 'turbine', 'sprinkler', 'belt', 'arm', 'mill']) if (all[t]) s.inv[t] = all[t];
    const w = (all.wood || 0) + (all.door || 0) * 3 + (all.roof || 0) + (all.floor || 0) + (all.window || 0) * 2;
    if (w) s.mat.wood = Math.ceil(w / 3);
    if (all.stone) s.mat.stone = Math.ceil(all.stone / 3);
    s.coins += o.coins || 0;
    s.own = (o.own || []).filter((q) => LANDS.some((L) => L.id === q));
    for (const [k, n] of Object.entries(o.basket || {})) if (GOODS[k]) s.goods[k] = n;
    s.from2 = 1;
    return s;
  } catch (e) {
    return null;
  }
}
export const wipe = () => {
  SCH.drop(slotKey());
  try {
    if (slotKey() === 'kepa-3') localStorage.removeItem('kepa-2');
  } catch (e) {
    /* nic */
  }
};

const own = (b, D) => b.s >= 4 && !(b.f && D.has(b.f));
export class Saving {
  // pilnuje gotowych budynków w trakcie gry: dziennik ma dostać chwilę i powód, gdy któryś zniknie, a nie dopiero brak w zapisie
  guardHouses(why) {
    if (!this.auth || !this.s.bld) return;
    const l = this.s.bld;
    // budynek z podpisem gracza, którego tu nie ma, nie zapisałby się: na własnej ziemi oddaję go wyspie
    for (const b of l)
      if (typeof b.f === 'number') this.crib(b);
      else if (b.f && !this.docks.has(b.f)) {
        SCH.note(`budynek ${b.t} ${b.x},${b.z} miał obcy podpis ${String(b.f).slice(0, 6)} (${why})`);
        delete b.f;
      }
    const have = new Set();
    for (const b of l) if (own(b, this.docks)) have.add(`${b.t} ${b.x},${b.z}`);
    if (this.hsW) for (const k of this.hsW) if (!have.has(k)) SCH.note(`ZNIKŁ W GRZE ${k} przy: ${why}; ${this.houseState()}`);
    this.hsW = have;
  }
  houseState() {
    return `lista: ${this.s.bld.map((b) => `${b.t} ${b.x},${b.z} s${b.s}${b.f ? ' f' : ''}`).join('; ') || 'pusta'}; tryb ${this.app.net?.mode || 'sam'}, wysp obok ${this.docks.size}, gra od ${Math.round(this.t)} s, ostatnio: ${(this.lastC || []).join(' ')}`;
  }
  cell(x, z) {
    const p = this.at(x, z);
    if (!p) return 0;
    const { o, b, ...q } = p;
    if (q.g !== undefined) q.g = +q.g.toFixed(3);
    if (q.w !== undefined) q.w = +Math.max(0, q.w).toFixed(1);
    if (q.back) q.back = Math.round(q.back);
    if (q.hu !== undefined) q.hu = +q.hu.toFixed(2);
    if (q.fq !== undefined) q.fq = +q.fq.toFixed(2);
    if (q.q !== undefined && !Array.isArray(q.q)) q.q = +q.q.toFixed(2);
    if (q.ov !== undefined) q.ov = +q.ov.toFixed(3);
    if (q.e !== undefined) q.e = Math.round(q.e);
    if (q.p !== undefined) q.p = +q.p.toFixed(2);
    return q;
  }
  dump(live) {
    const c = [],
      my = (q) => live || !q.f,
      at = (x, z) => live || !this.dockAt(x, z);
    for (const k of this.C.keys()) {
      const [x, z] = un(k);
      if (at(x, z)) c.push([x, z, this.cell(x, z)]);
    }
    const S = this.ship,
      m = this.me.G.position,
      s = {
        ...this.s,
        cells: c,
        bld: this.s.bld.filter(my),
        items: this.s.items.filter((e) => at(e.x, e.z)),
        tr: this.packTrails(),
        nt: this.packNet(live ? undefined : at),
        logs: live ? this.s.logs || [] : this.keepLogs(at),
        pal: this.s.pal.filter(my),
        order: this.s.order && this.s.order.filter(my),
        ani: this.s.ani.filter(my).map((a) => {
          const q = this.aniData(a);
          if (!live) {
            delete q.held;
            delete q.ride;
            delete q.fo;
            if (q.rope && q.rope.p) delete q.rope;
          }
          return q;
        }),
        cert: this.certs(live),
        veh: this.vehData(live).filter(my),
        bags: this.bagData(live).filter(my),
        me: at(m.x, m.z) ? [+m.x.toFixed(2), +m.z.toFixed(2)] : [...PORT],
      };
    if (live) {
      s.sh = [S.st, +S.t.toFixed(2)];
      s.dk = this.dockData();
      s.ro = this.ro;
      delete s.part;
    } else {
      delete s.sh;
      this.exStrip(s);
    }
    return s;
  }
  save() {
    if (this.nosave) return;
    try {
      this.save1();
    } catch (e) {
      console.error(e);
      SCH.note(`błąd przy zapisie: ${e.message}`);
      SCH.status.fail && SCH.status.fail();
    }
  }
  save1() {
    if (!this.auth) {
      this.saveDock();
      return;
    }
    if (this.app.srv) {
      this.app.srv(JSON.stringify(this.dump(false)));
      return;
    }
    if (SCH.stale(slotKey())) return; // wyspę otwarto w innej karcie i tylko tamta zapisuje
    this.guardHouses('zapis');
    SCH.tell(() => this.houseState());
    const s = this.dump(false);
    if (SCH.write(slotKey(), s)) this.s.rev = s.rev;
  }
  /* ================= zmiany od gospodarza ================= */
  merge(d) {
    if (d.e)
      for (const [i, dn, u] of d.e) {
        this.dx.set(i, [dn, u]);
        const a = this.ani(i);
        if (a) {
          a.d = dn;
          if (u) a.u = u;
        }
      }
    if (d.d) this.mergeDocks(d.d);
    if (d.ro) this.ro = d.ro;
    if (d.c)
      for (const [x, z, p] of d.c) {
        const k = key(x | 0, z | 0),
          o = this.C.get(k);
        if (!p) {
          if (o) {
            this.C.delete(k);
            this.dirty = true;
          }
          continue;
        }
        if (!(PARTS[p.t] || nat(String(p.t)))) continue;
        if (o && o.t === p.t && o.r === p.r) {
          if (
            o.c !== p.c ||
            o.w > 0 !== p.w > 0 ||
            o.q !== p.q ||
            (o.ov || 0) >= 0.5 !== (p.ov || 0) >= 0.5 ||
            (o.f || 0) >> 2 !== (p.f || 0) >> 2
          )
            this.dirty = true;
          if (p.t === 'belt' && !p.i) p.i = null;
          if (p.t === 'mill') p.out = p.out || null;
          Object.assign(o, p);
        } else {
          this.C.set(k, { ...p, b: this.t });
          this.dirty = true;
        }
      }
    if (d.s) {
      const own = this.s.own;
      Object.assign(this.s, d.s);
      this.st = this.s.st;
      for (const id of this.s.own) if (!own.includes(id)) this.rise(id);
    }
    if (d.b) this.s.bld = d.b;
    if (d.i) {
      this.s.items = d.i;
      this.itN = -1;
    }
    if (d.p) {
      this.s.pal = d.p;
      this.syncPals();
    }
    if (d.a2) {
      const [id, i, n, l] = d.a2;
      if (!this.a2 || this.a2.id !== id) this.a2 = { id, m: new Map() };
      for (let j = 0; j < l.length; j++) this.a2.m.set(i + j, l[j]);
      if (this.a2.m.size >= n) {
        d.a = [...this.a2.m.values()];
        this.a2 = null;
      }
    }
    if (d.a) {
      const old = new Map(this.s.ani.map((a) => [a.i, a]));
      this.s.ani = d.a
        .filter((a) => KINDS[a.k])
        .map((a) => {
          const o = old.get(a.i);
          this.unpackAni(a);
          const e = this.dx.get(a.i);
          if (e) {
            a.d = e[0];
            if (e[1]) a.u = e[1];
          }
          return o ? Object.assign(o, a, { x: o.x, z: o.z, r: o.r }) : a;
        });
      const D = this.docks.get(this.myId);
      if (D && !D.ok && (this.s.ani.some((a) => a.f === this.myId) || !this.app.dockN)) D.ok = 1;
    }
    if (d.v) {
      const old = new Map(this.s.veh.map((v) => [v.i, v]));
      this.s.veh = d.v
        .filter((v) => VEH[v.t])
        .map((v) => {
          const o = old.get(v.i);
          v = { dr: null, pu: null, h: null, tk: null, at: null, bk: null, st: null, pt: null, sv: 0, mk: 0, dg: 0, ln: 0, ...v }; // puste pola nie przychodzą
          if (v.svl) v.sv = this.t + v.svl;
          return o ? Object.assign(o, v) : v;
        });
    }
    if (d.g) this.s.bags = d.g;
    if (d.h) {
      const S = this.ship;
      S.st = d.h[0];
      S.t = d.h[1];
      S.q = d.h[2] || [];
      this.load();
    }
    if (d.f) for (const e of d.f) this.show(e.map(unpack)); // zdania od gospodarza w moim języku
  }
  moves(l) {
    const m = new Map(this.s.ani.map((a) => [a.i, a]));
    for (const [i, x, z, r, f] of l) {
      const a = m.get(i);
      if (a) {
        a.x = x / 20;
        a.z = z / 20;
        a.r = r / 20;
        a.eat = f & 1;
        a.zz = f & 2;
        a.nt = f & 4 ? 1 : 0;
        a.zt = f & 8 ? 1 : 0;
        if (f >> 4) a.sn = ((f >> 4) - 1) / 14;
      }
    }
  }
}
