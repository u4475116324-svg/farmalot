// Powroty na noc: każde zwierzę zna drogę do kurnika, obory albo stajni, śpi w środku i rano wychodzi.

import { KINDS, GOODS, likes } from '../dane/data.js';
import { qClass } from '../genetyka/plants.js';
import * as BL from '../grafika/buildings.js';
import { clock, weatherAt, DAY, SAY, TEMPO } from './time.js';
import { _t } from '../jezyk/t.js';

const clamp = (v) => Math.min(1, Math.max(0, v)),
  FL = Math.floor,
  R = Math.random,
  key = (x, z) => x + ',' + z,
  FAR = 30,
  D8 = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
const small = (k) => !KINDS[k].big,
  HORSE = { horse: 1, pony: 1 };
export const homeFit = (t, k) =>
  KINDS[k].pet ? 0 : t === 'coop' ? +small(k) : t === 'barn' ? (small(k) ? 0 : HORSE[k] ? 1 : 2) : t === 'stable' ? (HORSE[k] ? 2 : 0) : 0;

export const Shelter = {
  get ck() {
    return this.ck0 && this.ckT === this.s.tm ? this.ck0 : ((this.ckT = this.s.tm), (this.ck0 = clock(this.s.tm)));
  },
  // pogoda w tej chwili: rain, snow, cloud od 0 do 1
  get wx() {
    return this.wx0 && this.wxT === this.s.tm ? this.wx0 : ((this.wxT = this.s.tm), (this.wx0 = weatherAt(this.s.tm || 0)));
  },
  runClock(dt) {
    // u wszystkich płynnie, gospodarz co jakiś czas poprawia gościom
    this.s.tm = (this.s.tm || 0) + dt;
    this.runSoak(dt);
    const k = this.ck;
    if (this.sea0 !== k.s) {
      const first = this.sea0 === undefined;
      this.sea0 = k.s;
      if (!first) this.app.toast(SAY[k.s]);
    }
    const w = this.wx,
      on = w.rain > 0.1 ? 1 : w.snow > 0.1 ? 2 : 0;
    if (this.wxS !== on) {
      if (this.wxS !== undefined && on && (this.wxN = (this.wxN || 0) + 1) < 4)
        this.app.toast(
          on === 1
            ? _t('Zaczyna padać. Grządki podlewają się same, ale towar i obornik na dworze niszczeją szybciej.')
            : _t('Zaczyna padać śnieg.'),
        );
      this.wxS = on;
    }
    if (!this.auth) return;
    if (k.s === 2 && k.n === 2 && this.sw !== k.day) {
      this.sw = k.day;
      if (this.sw0) this.say('toast', _t('Jutro zima. Zrób zapas siana albo zamów paszę.'));
      this.sw0 = 1;
    }
    this.sw0 ||= 1;
    if (k.h >= 6 && k.h < 6.4 && this.cock !== k.day) {
      this.cock = k.day;
      const l = this.s.ani.filter((a) => a.sx === 'm' && KINDS[a.k].g === _t('kury') && a.ag === undefined && !a.wild);
      if (l.length) {
        const a = l[FL(R() * l.length)];
        this.say('pop', a.x, 1.1, a.z, 'kukuryku!');
      }
    }
  },
  c_nap(pl) {
    // noc mija od razu, ale zwierzęta i rośliny żyją przez ten czas normalnie
    const k = this.ck;
    if (!(k.h >= 18 || k.h < 6)) {
      this.say('to', pl.id, _t`Położysz się od 18:00. Teraz jest ${k.text}.`);
      return;
    }
    const left = (((30 - k.h) % 24) / 24) * DAY;
    for (const a of this.s.ani)
      if (!a.wild) {
        const b = this.homeOf(a) || this.pickHome(a);
        if (b && !a.rope && !a.held && !a.ride && !this.shutOut(a, b)) {
          const F = this.paths(b),
            p = F.beds[this.rank(a, b) % F.beds.length];
          a.hm = b.i;
          if (p) {
            a.x = p[0];
            a.z = p[1];
          }
        }
        a.zz = 1;
      }
    for (let t = 0; t < left;) {
      // po kawałku, żeby nocny deszcz też zdążył podlać grządki i zmoczyć towar
      const q = Math.min(5 * TEMPO, left - t);
      this.simPens(q);
      this.grow(q);
      this.s.tm += q;
      this.simLoads(q);
      t += q;
    }
    this.tx('s', 'a', 'b');
    this.say('toast', _t('Minęła noc. Dzień dobry!'));
  },
  c_doors(pl, i) {
    const b = this.s.bld.find((q) => q.i === i);
    if (!b || !(b.t === 'barn' || b.t === 'stable')) return;
    b.cl = b.cl ? 0 : 1;
    this.tx('b');
    this.say(
      'to',
      pl.id,
      b.cl ? _t('Wrota zamknięte. Zwierzęta zostają w środku.') : _t('Wrota otwarte. W dzień zwierzęta wychodzą, na noc wracają.'),
    );
  },
  /* ---------- drogi ---------- */
  paths(b) {
    // z każdej kratki w okolicy: następna kratka w stronę wejścia
    const M = (this.flds ||= new Map());
    let F = M.get(b.i);
    if (F && F.k === this.fldK && F.t === b.t + b.x + ',' + b.z) return F;
    // po zmianie płotów drogi liczą się po jednym budynku na klatkę, reszta chwilę korzysta ze starych
    if (F && F.t === b.t + b.x + ',' + b.z && this.pfT === this.t) return F;
    this.pfT = this.t;
    const rr = b.t === 'coop' ? 0.2 : 0.36,
      d = BL.DEF[b.t].d / 2,
      out = BL.toWorld(b, 0, d + 0.75),
      inn = BL.toWorld(b, 0, d - 0.95),
      m = new Map(),
      ok = (x, z) => !this.bAt(x + 0.5, z + 0.5) && this.free(x + 0.5, z + 0.5, rr, 5);
    let Q = [];
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const x = FL(out[0]) + i,
          z = FL(out[1]) + j;
        if (Math.hypot(x + 0.5 - out[0], z + 0.5 - out[1]) < 1.1 && ok(x, z)) {
          m.set(key(x, z), 0);
          Q.push([x, z]);
        }
      }
    for (let s = 0; Q.length && s < FAR; s++) {
      const N = [];
      for (const [x, z] of Q)
        for (const [i, j] of D8) {
          const k = key(x + i, z + j);
          if (m.has(k)) continue;
          if (i && j && !(ok(x + i, z) && ok(x, z + j))) continue;
          if (!ok(x + i, z + j)) continue;
          m.set(k, [x + 0.5, z + 0.5, s + 1]);
          N.push([x + i, z + j]);
        }
      Q = N;
    }
    F = { k: this.fldK, t: b.t + b.x + ',' + b.z, m, out, inn, beds: BL.beds(b, rr).filter(([x, z]) => this.free(x, z, rr * 0.9, 5)) };
    M.set(b.i, F);
    return F;
  },
  homeOf(a) {
    if (a.hm === undefined) return null;
    const b = this.blds.find((q) => q.i === a.hm);
    return b && b.s >= 4 && this.works(b) && homeFit(b.t, a.k) ? b : null;
  },
  members(b) {
    return this.s.ani.filter((a) => a.hm === b.i);
  },
  rank(a, b) {
    let n = 0;
    for (const q of this.s.ani) {
      if (q === a) return n;
      if (q.hm === b.i) n++;
    }
    return n;
  },
  shutOut(a, b) {
    return !BL.inside(b, a.x, a.z, 0) && !this.paths(b).m.has(key(FL(a.x), FL(a.z)));
  }, // płot albo woda zagradza drogę
  pickHome(a) {
    let w = null,
      bs = -1;
    const at = this.bAt(a.x, a.z);
    if (at && at.s >= 4 && homeFit(at.t, a.k)) return at;
    for (const b of this.blds) {
      if (b.s < 4 || !this.works(b)) continue;
      const f = homeFit(b.t, a.k);
      if (!f || Math.hypot(b.x - a.x, b.z - a.z) > FAR + 6) continue;
      if (this.weigh(this.members(b).filter((q) => q !== a)) + (small(a.k) ? 0.3 : 1) > this.room({ b })) continue;
      const e = this.paths(b).m.get(key(FL(a.x), FL(a.z)));
      if (e === undefined) continue;
      const s = f * 100 - (e ? e[2] : 0);
      if (s > bs) {
        bs = s;
        w = b;
      }
    }
    return w;
  },
  // dokąd teraz: null (samo decyduje), 2 (śpi), [x, z] (idzie do domu albo na dwór)
  nav(a, dt) {
    const k = this.ck,
      D = KINDS[a.k];
    let b = this.homeOf(a);
    const at = this.bAt(a.x, a.z),
      late = ((a.i * 37) % 17) / 10,
      bed = k.h >= 18.8 + late * 0.8 || k.h < 6 + late * 0.35;
    a.zz = 0;
    if (a.sk0 > this.t) return bed ? this.doze(a, b && at === b) : null;
    const hungry = b && this.crib(b).f > 0 && a.n1 < (a.hg ? 0.72 : 0.42);
    a.hg = hungry ? 1 : 0;
    const wet = D.g === _t('kury') && a.k !== 'duck' && this.wx.rain > 0.3; // kury chowają się przed deszczem
    const want = bed || (k.winter && k.snow > 0.3) || hungry || wet || (b && b.cl);
    const ins = at && at.s >= 4 && homeFit(at.t, a.k) ? at : null;
    if (want) {
      if (!b) {
        if (!((this.t * 2 + a.i) % 6 < dt * 2.2) && !ins) return bed ? this.doze(a) : null;
        b = this.pickHome(a);
        if (!b) return bed ? this.doze(a) : null;
        a.hm = b.i;
      }
      const F = this.paths(b);
      if (at === b) {
        a.stp = 0;
        if (!bed && !(a.nd > 0)) return null;
        const p = F.beds.length ? F.beds[this.rank(a, b) % F.beds.length] : F.inn;
        if (Math.hypot(p[0] - a.x, p[1] - a.z) < 0.22) {
          a.nd = 0;
          return bed ? this.doze(a, 1) : null;
        }
        return this.go(a, p, dt, bed, 1);
      }
      if (at) return this.leave(a, at, dt);
      const e = F.m.get(key(FL(a.x), FL(a.z)));
      if (e === undefined) {
        a.hm = undefined;
        return bed ? this.doze(a) : null;
      }
      a.nd = 1;
      if (e === 0 || a.stp) {
        const near = Math.hypot(F.out[0] - a.x, F.out[1] - a.z);
        if (near < 0.3) a.stp = 1;
        if (near > 2.2) a.stp = 0;
        return this.go(a, a.stp ? F.inn : F.out, dt, bed);
      }
      a.stp = 0;
      return this.go(a, e, dt, bed);
    }
    a.stp = 0;
    if (ins && !ins.cl) return this.leave(a, ins, dt);
    if (a.lv) {
      a.lv = 0;
      a.w = 0.2 + R();
      a.tx = a.x;
      a.tz = a.z;
    }
    return null;
  },
  leave(a, b, dt) {
    // na dwór: najpierw próg, potem kawałek za drzwi
    const F = this.paths(b);
    if (!F.m.size) return null;
    if (!a.lv) {
      if (R() > dt / 5) return null;
      a.lv = 1;
    }
    if (a.lv === 1 && Math.hypot(F.inn[0] - a.x, F.inn[1] - a.z) < 0.35) a.lv = 2;
    return this.go(a, a.lv === 1 ? F.inn : BL.toWorld(b, ((a.i % 3) - 1) * 0.25, BL.DEF[b.t].d / 2 + 1.1), dt);
  },
  go(a, p, dt, bed, ins) {
    // utknęło w tłoku: odpuszcza na chwilę
    if (!a.np || Math.hypot(a.x - a.np[0], a.z - a.np[1]) > 0.35) a.np = [a.x, a.z, 0];
    else if ((a.np[2] += dt) > (ins ? 1.6 : 5)) {
      if (ins) {
        a.nd = 0;
        a.np = null;
        a.sk0 = bed ? this.t + 45 : 0;
        return bed ? this.doze(a, 1) : null;
      }
      a.np = null;
      a.sk0 = this.t + 4 + R() * 6;
      a.lv = 0;
      a.stp = 0;
      return bed ? this.doze(a) : null;
    }
    return p;
  },
  /* ---------- wabienie przysmakiem trzymanym w ręce ---------- */
  c_lure(pl, k) {
    const M = (this.lures ||= new Map());
    if (!k || !(this.s.goods[k] > 0)) M.delete(pl.id);
    else M.set(pl.id, { k, e: 3, t: 0, on: new Map() });
    this.say('lure', pl.id, M.has(pl.id) ? k : null);
  },
  runLures(dt, P) {
    const M = this.lures;
    if (!M || !M.size) return;
    for (const [id, L] of M) {
      const p = P.find((q) => q.id === id);
      if (!p) {
        M.delete(id);
        continue;
      }
      if ((L.t -= dt) <= 0) {
        L.t = 0.5;
        this.withF(this.ownerAt(id, p.x, p.z), () => {
          L.n = this.s.goods[L.k] || 0;
          L.q = this.s.gq[L.k] ?? 0.5;
        });
        if (!(L.n > 0)) {
          M.delete(id);
          this.say('lure', id, null);
          this.say('to', id, _t`Skończyła się przynęta: ${GOODS[L.k].n}.`);
          continue;
        }
        const R0 = (5 + 6 * L.q) * (this.boost(id).charm ? 1.5 : 1),
          max = 2 + qClass(L.q),
          l = [];
        for (const a of this.s.ani) {
          if (a.held || a.ride || a.rope || a.zz === 2 || a.tt || a.nt > 0 || (KINDS[a.k].pet && !a.wild) || !likes(a.k, L.k)) continue;
          const d = Math.hypot(a.x - p.x, a.z - p.z);
          if (d > (a.wild ? R0 * 0.75 : R0) + (L.on.has(a.i) ? 2 : 0) || (a.wild && p.v > 2.4 && a.T < 0.5)) continue;
          l.push([d, a]);
        }
        l.sort((x, y) => x[0] - y[0]);
        L.on = new Map(l.slice(0, max).map(([, a], i) => [a.i, i]));
      }
      if ((L.e -= dt) <= 0) {
        L.e = 9;
        let b = null,
          bd = 2.4;
        for (const a of this.s.ani)
          if (L.on.has(a.i)) {
            const d = Math.hypot(a.x - p.x, a.z - p.z) + (a.n1 > 0.95 ? 0.6 : 0);
            if (d < bd) {
              bd = d;
              b = a;
            }
          }
        if (b)
          this.withF(this.ownerAt(id, p.x, p.z), () => {
            const g = this.s.goods;
            if (!(g[L.k] > 0)) return;
            if (--g[L.k] <= 0) delete g[L.k];
            b.T = clamp(b.T + 0.07 + 0.13 * L.q);
            b.n1 = clamp(b.n1 + 0.12);
            this.taste(b, L.k, L.q, 0.2);
            this.tx('a', 's');
            this.say('pop', b.x, KINDS[b.k].big ? 1.6 : 0.9, b.z, b.T > 0.99 ? _t('mniam') : _t`zaufanie ${Math.round(b.T * 100)}%`);
          });
      }
    }
  },
  lured(a, P) {
    // miejsce wokół gracza, który wabi to zwierzę
    const M = this.lures;
    if (!M || !M.size) return null;
    for (const [id, L] of M) {
      const i = L.on.get(a.i);
      if (i === undefined) continue;
      const p = P.find((q) => q.id === id);
      if (!p) continue;
      const an = p.r + Math.PI + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.55,
        rd = (KINDS[a.k].big ? 1.5 : 0.95) + (i >> 2) * 0.7,
        x = p.x + Math.sin(an) * rd,
        z = p.z + Math.cos(an) * rd,
        d = Math.hypot(x - a.x, z - a.z);
      return { x, z, d, p };
    }
    return null;
  },
  doze(a, home) {
    if (a.run > 0) return null;
    a.zz = home ? 2 : 1;
    return 2;
  },
};
export const cosy = (W, a) => {
  const b = W.bAt(a.x, a.z, 0.05);
  return !!b && b.s >= 4 && b.t !== 'arena' && b.t !== 'shed' && b.t !== 'silo' && b.t !== 'studnia' && (b.du ?? 1) > 0.5; // dziurawy budynek nie grzeje
};
