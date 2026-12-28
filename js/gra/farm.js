// Zagrody, potrzeby i rozmnażanie zwierząt, jazda konna, pojazdy i big bagi. Rozszerza klasę Game.
import { clamp, lerp } from '../grafika/engine.js';
import { PARTS } from '../dane/parts.js';
import { bulk, BAG, SIZE } from './magazyn.js';
import { VEH, vehicle } from '../grafika/vehicles.js';
import { CROPS, GOODS, KINDS, KG, FEED, PASZE, raw, rawMix, likes, aniName, cleanName, aniLow } from '../dane/data.js';
import * as BL from '../grafika/buildings.js';
import { look, randomDna, okDna, cross, diet, coat, furName, sizeName, kgOf, TIER, TIERV, KL, oneIn, gear } from '../genetyka/genes.js';
import { WAY } from './wild.js';
import { plant, seedName } from '../genetyka/plants.js';
import { cosy } from './shelter.js';
import { perk, lvl } from './poziomy.js';
import { TEMPO, YEAR, BIRTH } from './time.js';
import { issue, nice } from '../genetyka/cert.js';
import { ACT } from '../grafika/ruchy.js';
import { _t, DOT } from '../jezyk/t.js';

const R = Math.random,
  FL = Math.floor,
  key = (x, z) => x + ',' + z,
  un = (k) => k.split(',').map(Number),
  DIR = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ];
const inc = (o, k, n = 1) => {
    o[k] = (o[k] || 0) + n;
    if (o[k] <= 0) delete o[k];
  },
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  MAXPEN = 700,
  MAXANI = 150;
const HOMES = { coop: 'kurnik', barn: 'obora', stable: 'stajnia' };

export const Farm = {
  /* ================= stan zwierzęcia ================= */
  fixAni(a) {
    const D = KINDS[a.k];
    a.sx ??= a.wild ? (a.i % 3 === 0 ? 'm' : 'f') : 'f';
    a.n1 ??= 0.8;
    a.n2 ??= 0.8;
    a.n3 ??= 0.7;
    a.hl ??= 1;
    if (!okDna(a.d)) a.d = this.auth === false ? randomDna(a.k, a.i * 31 + 7) : randomDna(a.k);
    a.y ??= a.ag !== undefined ? 0.1 : 0.6 + ((a.i * 53) % 25) / 10;
    a.li ??= 1;
    a.di ||= {};
    a.dq ??= 0.5;
    a.kg ??= this.kg0(a) * (a.ag === undefined ? 1 : 0.1 + 0.9 * a.ag);
    if (D.ride) a.tr ??= 0;
    return a;
  },
  // przez sieć i do zapisu idą liczby bez ułamków; w grze są to pola n1 (najedzenie), n2 (napojenie), n3 (pielęgnacja), tr (wyszkolenie), kg, ag (dorastanie), br (czas do narodzin)
  aniData(a, lite) {
    const c = (v) => Math.round((v || 0) * 100),
      o = {
        i: a.i,
        k: a.k,
        x: +a.x.toFixed(2),
        z: +a.z.toFixed(2),
        r: +a.r.toFixed(2),
        T: +a.T.toFixed(2),
        mk: Math.round(a.mk ?? 25),
        sx: a.sx,
        n: [
          c(a.n1),
          c(a.n2),
          c(a.n3),
          c(a.tr),
          +a.kg.toFixed(a.kg < 20 ? 1 : 0),
          a.ag === undefined ? -1 : c(a.ag),
          Math.round(a.br || 0),
          c(a.hl ?? 1),
          c(a.y),
          c(a.li ?? 1),
          c(a.dq ?? 0.5),
          c(a.rs ?? 0.8),
        ],
      };
    if (a.gn) o.gn = a.gn;
    if (a.cg && a.cg.length) o.cg = a.cg;
    if (a.ls && a.ls.length) o.ls = a.ls;
    if (a.lo) o.lo = a.lo;
    if (a.tt) o.tt = a.tt;
    if (a.fr) o.fr = 1;
    if (a.star && a.wild) o.star = 1;
    if (a.nm) o.nm = a.nm;
    if (a.gz > 0.05) o.gz = +a.gz.toFixed(2);
    if (a.xm) o.xm = a.xm; // zbadane: 1 lupą, 2 w gabinecie
    if (!lite) {
      o.d = a.d;
      if (a.u) o.u = a.u;
    }
    const di = {};
    for (const k in a.di || {}) if (a.di[k] > 0.04) di[k] = +a.di[k].toFixed(2);
    if (Object.keys(di).length) o.di = di;
    if (a.wild) {
      o.wild = 1;
      o.L = a.L;
    }
    if (a.rope) o.rope = a.rope;
    for (const k of ['held', 'esc', 'ride', 'fo', 'f', 'sd']) if (a[k]) o[k] = a[k];
    return o;
  },
  c_name(pl, i, t) {
    const a = this.ani(i);
    if (!a || a.wild || (a.f || null) !== (this.cf || null)) return;
    const n = cleanName(t);
    if (n) a.nm = n;
    else delete a.nm;
    this.tx('a');
    this.say('to', pl.id, n ? _t`Od teraz nazywa się ${n}.` : _t('Imię usunięte.'));
  },
  unpackAni(a) {
    if (!a.n) return a;
    const [n1, n2, n3, tr, kg, ag, br, hl = 100, y, li = 100, dq = 50, rs = 80] = a.n;
    a.rs = rs / 100;
    if (a.nm) a.nm = cleanName(a.nm);
    if (y !== undefined) {
      a.y = y / 100;
      a.li = li / 100;
      a.dq = dq / 100;
    }
    a.di ||= {};
    Object.assign(a, {
      n1: n1 / 100,
      n2: n2 / 100,
      n3: n3 / 100,
      tr: tr / 100,
      hl: hl / 100,
      kg,
      ag: ag < 0 ? undefined : ag / 100,
      br,
      wild: a.wild || 0,
      rope: a.rope || null,
      held: a.held || null,
      ride: a.ride || null,
      fo: a.fo || null,
      esc: a.esc || 0,
    });
    delete a.n;
    return a;
  },
  vehData(live) {
    return this.s.veh.map((v) => {
      const o = { i: v.i, t: v.t, x: +v.x.toFixed(2), z: +v.z.toFixed(2), r: +v.r.toFixed(2) };
      if (live && v.dr) o.dr = v.dr;
      if (v.h) o.h = v.h;
      if (v.f) o.f = v.f;
      if (live && v.pu) o.pu = v.pu;
      if (v.mk > 0) o.mk = +v.mk.toFixed(2);
      if (v.dg) o.dg = 1;
      if (live && v.ln) {
        o.ln = v.ln;
        o.le = v.le;
      }
      if (v.at) o.at = v.at;
      if (v.bk) o.bk = v.bk;
      if (v.st) o.st = v.st;
      if (v.pt) o.pt = v.pt;
      if (v.tk && v.tk.n) o.tk = { ...v.tk, q: +(v.tk.q ?? 0.5).toFixed(2) };
      if (live && v.sv > this.t) o.svl = Math.round(v.sv - this.t);
      return o;
    });
  },
  bagData(live) {
    return this.s.bags.map((b) => {
      const o = { i: b.i, x: +b.x.toFixed(2), z: +b.z.toFixed(2) };
      for (const k of ['k', 'n', 'q', 'ty', 'l', 'lk', 'y', 'o', 'a', 'w', 'wt', 'e']) if (b[k] !== undefined) o[k] = b[k];
      if (b.on && (live || b.on[0] === 'v')) o.on = b.on;
      if (b.f) o.f = b.f;
      return o;
    });
  },
  kg0(a) {
    return KG[a.k] * kgOf(look(a.k, a.d));
  },
  prod(a) {
    const L = look(a.k, a.d),
      o = a.y / this.lifeOf(a);
    return L.yield * (o > 0.75 ? Math.max(0.3, 1 - (o - 0.75) * 2.8) : 1) * (1 + 0.15 * (a.gz || 0));
  }, // wydajność z genów i wieku
  lifeOf(a) {
    return look(a.k, a.d).life * (a.li ?? 1) * (0.95 + ((a.i * 29) % 11) / 100);
  },
  taste(a, k, q, w = 0.22) {
    a.di ||= {};
    for (const j in a.di) {
      a.di[j] *= 1 - w;
      if (a.di[j] < 0.03) delete a.di[j];
    }
    {
      const l = raw(k);
      for (const e of l) a.di[e] = (a.di[e] || 0) + w / l.length;
    }
    a.dq = lerp(a.dq ?? 0.5, q, w);
  },
  // koryto albo żłób pamięta, co w nim jest: fm porcje każdej karmy, fq średnia jakość, f razem
  // żłób budynku leży osobno w b.kr; b.f to podpis właściciela wyspy, a kiedyś to samo pole trzymało też karmę
  // ile trwa oczekiwanie na młode; drób mnoży się wolniej, niż wynikałoby z samej tabeli
  brood: (D) => D.br * (D.big ? 2 : 3),
  crib(b) {
    if (typeof b.f === 'number') {
      if (!(b.kr && b.kr.f > 0) && b.f > 0) b.kr = { f: b.f, ...(b.fm ? { fm: b.fm } : {}), ...(b.fq !== undefined ? { fq: b.fq } : {}) };
      delete b.f;
      delete b.fm;
      delete b.fq;
    }
    return (b.kr ||= { f: 0 });
  },
  pourFeed(p, g, n, cap, pl) {
    const was = diet(rawMix(p.fm), p.fq).mix.map((m) => m.t);
    const add = Math.min(cap - (p.f || 0), n * (g === 'hay' ? 2 : 4)),
      q = this.s.gq[g] ?? 0.5;
    if (add <= 0) return;
    p.fm ||= p.f > 0 ? { hay: p.f } : {};
    p.fq = ((p.fq ?? 0.5) * (p.f || 0) + q * add) / ((p.f || 0) + add);
    p.fm[g] = (p.fm[g] || 0) + add;
    p.f = (p.f || 0) + add;
    const neu = diet(rawMix(p.fm), p.fq).mix.filter((m) => !was.includes(m.t));
    if (neu.length && pl) this.say('to', pl.id, _t`Dobra mieszanka! Młode mogą dostać: ${neu.map((m) => m.t).join(', ')}.`);
  },
  bite(a, p, w) {
    const m = (p.fm ||= { hay: p.f }),
      like = { includes: (k) => likes(a.k, k) },
      l = Object.entries(m).filter((e) => e[1] > 0);
    let s = 0;
    for (const [k, v] of l) s += v * (like.includes(k) ? 1.8 : 1);
    let t = R() * s,
      g = l.length ? l[0][0] : 'hay';
    for (const [k, v] of l)
      if ((t -= v * (like.includes(k) ? 1.8 : 1)) <= 0) {
        g = k;
        break;
      }
    m[g] = Math.max(0, (m[g] || 0) - w);
    if (m[g] < 0.01) delete m[g];
    p.f = Math.max(0, p.f - w);
    this.taste(a, g, p.fq ?? 0.5);
  },
  feedKind() {
    const G = this.s.goods;
    return G[this.fk] > 0 ? this.fk : FEED.find((q) => G[q] > 0);
  },
  certs(live) {
    const o = {},
      C = this.s.cert || {};
    for (const a of this.s.ani) if (a.u && C[a.u] && (live || !a.f)) o[a.u] = C[a.u];
    return live ? {} : o;
  },
  register(a) {
    if (a.u || a.rq) return;
    a.rq = 1;
    const p = a.pa || [];
    issue({ k: a.k, d: a.d, sx: a.sx, born: Math.floor(Date.now() / 1000), m: p[0], p: p[1] })
      .then(({ u, c }) => {
        a.u = u;
        delete a.rq;
        if (c) {
          this.s.cert[u] = c;
          if (a.f) this.say('cert', a.f, u, c);
        }
        this.tx('a');
      })
      .catch(() => {
        delete a.rq;
      });
  },
  cond(a) {
    return a.wild ? 0.7 : clamp(0.36 * a.n1 + 0.31 * a.n2 + 0.17 * (KINDS[a.k].big ? a.n3 : 0.8) + 0.16 * (a.rs ?? 0.8));
  },
  // wycena: gatunek + szansa na takie geny + praca hodowcy, razy stan zwierzęcia; oceny sędziów (a.st) dojdą razem z rynkiem
  appraise(a) {
    const D = KINDS[a.k],
      L = look(a.k, a.d),
      i = L.tier,
      lo = i ? KL[i - 1] : 0,
      hi = i < 9 ? KL[i] : lo + 5,
      f = clamp((L.odds - lo) / (hi - lo)),
      m = Math.exp(lerp(Math.log(TIERV[i]), Math.log(TIERV[i + 1] ?? TIERV[i] * 2), f)),
      b = D.price * 0.72;
    const st =
      (1 - 0.65 * clamp((a.y / this.lifeOf(a) - 0.6) / 0.4)) *
      (a.sx === 'm' && !D.pet ? 0.85 : 1) *
      (a.ag === undefined ? 1 : 0.35 + 0.55 * a.ag) *
      (0.45 + 0.55 * this.cond(a)) *
      clamp(a.kg / (KG[a.k] * (a.ag === undefined ? 1 : 0.1 + 0.9 * a.ag)), 0.7, 1.25) *
      (0.4 + 0.6 * (a.hl ?? 1));
    const kind = b * (0.8 + 0.2 * L.yield) * st,
      gene = b * (m - 1) * st,
      work = D.price * (0.05 * Math.min(60, a.gn || 0) + 0.6 * (a.tr || 0) + 1.2 * Math.max(0, (a.li ?? 1) - 1) + 0.1 * a.T) * st;
    return { kind, gene, work, sum: Math.max(3, Math.round(kind + gene + work)) };
  },
  value(a) {
    return this.appraise(a).sum;
  },
  adult(a) {
    return a.ag === undefined;
  },
  bar5: (v) => Math.round(clamp(v) * 5),
  aniInfo(a) {
    const D = KINDS[a.k],
      L = look(a.k, a.d),
      kg = a.kg >= 10 ? Math.round(a.kg) : a.kg.toFixed(1).replace('.', DOT),
      sex = D.pet
        ? ''
        : this.adult(a)
          ? a.sx === 'm'
            ? _t('Samiec. ')
            : _t('Samica. ')
          : _t`Młode, dorośnie w ${Math.round(a.ag * 100)}%. `,
      how = _t`Umaszczenie: ${coat(L)}. Zwierzę ${sizeName(L)}, futro ${furName(L)}, ${kg} kg.${a.xm & 2 && L.hidden.length ? _t` Ukryte w genach: ${L.hidden.join(', ')}.` : ''}`,
      base = { id: a.i, tier: L.tier, rank: TIER[L.tier], odds: oneIn(L.odds) };
    if (a.wild)
      return {
        ...base,
        name: _t('Dzikie: ') + aniLow(a),
        text: _t`${sex}${how} ${a.sn !== undefined && WAY[a.k] ? _t`Jak złapać: ${WAY[a.k].t}. ` : _t('Podchodź powoli, bieg płoszy. ')}Lubi: ${D.like.map((q) => GOODS[q].n).join(', ')}.`,
        stats: { [_t('Zaufanie')]: this.bar5(a.T) },
      };
    const E = diet(a.di, a.dq),
      life = this.lifeOf(a),
      n = Math.round(a.y),
      age =
        a.y < 1
          ? _t`${Math.max(1, Math.round(a.y * 12))} mies.`
          : `${n} ${n === 1 ? _t('rok') : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? _t('lata') : _t('lat')}`;
    const st = {
        [_t('Zdrowie')]: this.bar5(a.hl),
        [_t('Najedzenie')]: this.bar5(a.n1),
        [_t('Napojenie')]: this.bar5(a.n2),
        ...(D.big ? { [_t('Pielęgnacja')]: this.bar5(a.n3) } : {}),
        [_t('Dieta')]: Math.round(E.score * 5),
        [_t('Wypoczynek')]: this.bar5(a.rs ?? 0.8),
        [_t('Zaufanie')]: this.bar5(a.T),
        ...(D.ride ? { [_t('Wyszkolenie')]: this.bar5(a.tr) } : {}),
      },
      need =
        a.hl < 0.6
          ? _t(' Słabnie z zaniedbania i może paść!')
          : a.n2 < 0.3
            ? _t(' Chce pić.')
            : a.n1 < 0.3
              ? _t(' Jest głodne.')
              : this.chill(a)
                ? _t(' Marznie na dworze: potrzebuje budynku.')
                : (a.rs ?? 1) < 0.25
                  ? _t(' Jest niewyspane.')
                  : D.big && a.n3 < 0.3
                    ? _t(' Przydałoby się czyszczenie.')
                    : a.y > life * 0.9
                      ? _t(' Jest już bardzo stare.')
                      : '';
    return {
      ...base,
      name: aniName(a),
      text: _t`${sex}Wiek: ${age}. Warte około ${this.value(a)} monet.${need}${a.zz ? _t(' Śpi.') : ''} ${how}`,
      stats: st,
      foot: a.u ? _t('Nr ') + nice(a.u) : _t('Numer w przygotowaniu'),
      u: a.u,
    };
  },
  /* ================= zagrody: zamknięte obszary znajdowane same ================= */
  findPens() {
    const bm = new Map();
    for (const b of this.blds)
      if (b.s >= 4 && !(BL.DEF[b.t].air === 1)) {
        const [w, d] = BL.size(b.t, b.r);
        for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) bm.set(key(b.x + i, b.z + j), b);
      }
    const st = new Set();
    for (const q of this.R0)
      for (let x = FL(q[0] + 0.35); x < q[2] - 0.35; x++) for (let z = FL(q[1] + 0.35); z < q[3] - 0.35; z++) st.add(key(x, z));
    const wall = (k) => {
      if (st.has(k)) return true;
      const p = this.C.get(k),
        d = p && PARTS[p.t];
      return !!d && (!!d.link || (!!d.solid && !['trough', 'poidlo', 'lamp'].includes(p.t)));
    };
    const pen = new Map(),
      pens = [],
      seen = new Set();
    for (const s of this.C.keys()) {
      const p = this.C.get(s),
        d = PARTS[p.t];
      if (d && (d.link || p.t === 'trough' || p.t === 'poidlo')) {
        const [x, z] = un(s);
        for (const [i, j] of [...DIR, [0, 0]]) this.flood(x + i, z + j, bm, wall, pen, pens, seen);
      }
    }
    for (const b of this.blds)
      if (b.s >= 4 && HOMES[b.t]) {
        const [x, z] = BL.centre(b);
        this.flood(FL(x), FL(z), bm, wall, pen, pens, seen);
      }
    if (this.blds.some((b) => b.t === 'arena' && b.s >= 4))
      for (const b of this.blds)
        if (b.t === 'arena') {
          const [x, z] = BL.centre(b);
          this.flood(FL(x), FL(z), bm, wall, pen, pens, seen);
        }
    this.pens = pens;
    this.penAt = pen;
    this.fldK = (this.fldK || 0) + 1;
  },
  flood(x, z, bm, wall, pen, pens, seen) {
    const k0 = key(x, z);
    if (seen.has(k0) || wall(k0) || !this.isLand(x, z) || this.isLand(x, z) === 'quay' || x > 250) return;
    const Q = [[x, z]],
      own = [k0],
      loc = new Set([k0]);
    let big = false,
      sx = 0,
      sz = 0;
    while (Q.length) {
      const [a, b] = Q.pop();
      sx += a;
      sz += b;
      const bb = bm.get(key(a, b));
      for (const [i, j] of DIR) {
        const k = key(a + i, b + j);
        if (loc.has(k) || wall(k)) continue;
        const L = this.isLand(a + i, b + j);
        if (!L || L === 'quay' || bm.get(k) !== bb) continue;
        loc.add(k);
        own.push(k);
        Q.push([a + i, b + j]);
      }
      if (own.length > MAXPEN) {
        big = true;
        break;
      }
    }
    for (const k of own) seen.add(k);
    if (big || own.length < 4) return;
    const id = pens.length,
      b = bm.get(k0),
      P = { id, n: own.length, x: sx / own.length + 0.5, z: sz / own.length + 0.5, b, cells: loc };
    pens.push(P);
    for (const k of own) pen.set(k, id);
  },
  penOf(x, z) {
    const i = this.penAt && this.penAt.get(key(FL(x), FL(z)));
    return i === undefined ? null : this.pens[i];
  },
  room(P) {
    return P.b ? perk(P.b.t, lvl(P.b)) || { arena: 2 }[P.b.t] || 6 : Math.max(2, FL(P.n / 5));
  },
  inPen(P) {
    return this.s.ani.filter((a) => !a.wild && !a.held && !a.ride && !(a.rope && (a.rope.p || a.rope.h)) && this.penOf(a.x, a.z) === P);
  },
  chill(a) {
    return !a.wild && !KINDS[a.k].pet && this.ck.snow > 0.5 && !cosy(this, a);
  },
  weigh(l) {
    return l.reduce((s, a) => s + (KINDS[a.k].big ? 1 : 0.3), 0);
  },
  penText(P) {
    const l = this.inPen(P),
      g = {};
    let yg = 0;
    for (const a of l) {
      const q = KINDS[a.k].g || (a.k === 'dog' ? _t('pies') : _t('kot'));
      g[q] = (g[q] || 0) + 1;
      if (!this.adult(a)) yg++;
    }
    const nm = P.b
      ? {
          coop: _t('Kurnik'),
          barn: _t('Obora'),
          stable: _t('Stajnia'),
          arena: _t('Ujeżdżalnia'),
          green: _t('Szklarnia'),
          dom: _t('Dom'),
          workshop: _t('Warsztat'),
          store: _t('Magazyn'),
          lab: _t('Gabinet hodowcy'),
        }[P.b.t]
      : _t('Zagroda');
    if (P.b && ['green', 'dom', 'workshop', 'store', 'lab'].includes(P.b.t)) return null;
    if (!l.length) return [`${nm}, ${P.n} m²`, P.b && P.b.t === 'arena' ? _t('tu szkolisz konie') : _t('pusta')];
    const F = [...P.cells].map((k) => this.C.get(k)).filter(Boolean),
      f = F.filter((p) => p.t === 'trough').reduce((s, p) => s + (p.f || 0), P.b ? this.crib(P.b).f || 0 : 0),
      w = !!(P.b && HOMES[P.b.t]) || F.some((p) => p.t === 'poidlo' && p.f > 0),
      pr = l.reduce((m, a) => Math.max(m, a.br ? a.br / this.brood(KINDS[a.k]) : 0), 0),
      gr = this.pairs(l),
      full = this.weigh(l) >= this.room(P);
    return [
      `${nm}: ${Object.entries(g)
        .map(([n, c]) => n + ' ' + c)
        .slice(0, 4)
        .join(', ')}`,
      (yg ? _t`młode ${yg}, ` : '') +
        (!f
          ? l.some((a) => a.hl < 0.6)
            ? _t('słabną, pilnie karma i woda!')
            : l.some((a) => a.n1 < 0.35)
              ? _t('głodne, koryto puste')
              : P.b || this.lushNow() < 0.15
                ? _t('koryto puste, dosyp karmy')
                : _t`trawa ${Math.round(this.penGrass(P) * 100)}%, ${this.weigh(l) > this.feeds(P) * 1.15 ? _t('za dużo zwierząt, dokarmiaj') : _t('pasą się same')}`
          : _t`karma ${Math.ceil(f)}, ` +
            (!w
              ? _t('brak wody')
              : full
                ? _t('za ciasno na młode')
                : gr
                  ? _t`młode za chwilę, ${Math.round(pr * 100)}%`
                  : _t('nie ma pary do rozmnażania'))),
    ];
  },
  pairs(l) {
    const m = {},
      f = {};
    for (const a of l) if (this.adult(a) && !KINDS[a.k].pet) (a.sx === 'm' ? m : f)[KINDS[a.k].g] = 1;
    return Object.keys(f).some((g) => m[g]);
  },
  simPens(real) {
    // co pół sekundy, tylko gospodarz
    const dt = real / TEMPO;
    const CK = this.ck,
      LU = this.lushNow(),
      dead = [];
    this.regrow(dt);
    for (const a of this.s.ani) {
      this.fixAni(a);
      if (a.wild) continue;
      if (!a.u) this.register(a);
      const D = KINDS[a.k],
        P = this.penOf(a.x, a.z);
      const cold = this.chill(a),
        dark = CK.night;
      const hs = this.bAt(a.x, a.z),
        wet = this.wetAt(a.x, a.z); // ile leje się na głowę
      if (hs && hs.t !== 'arena' && wet > 0.05 && !D.pet) {
        // mokro w środku: zwierzę słabnie i szybciej się starzeje
        if (a.hl > 0.5) a.hl -= (dt * wet) / 160;
        a.y += ((real / YEAR) * wet) / 2;
      }
      const L = look(a.k, a.d);
      a.n1 = clamp(a.n1 - (dt / (1000 * L.tough)) * (cold ? (dark ? 2.6 : 1.7) : a.zz ? 0.5 : 1));
      this.nibble(a, dt, LU);
      a.rs = clamp(
        (a.rs ?? 0.8) +
          (a.zz === 2
            ? (dt / 110) * (cold ? 0.3 : hs && hs.s >= 4 ? this.eff(hs) : 1) - (dt / 160) * wet
            : a.zz
              ? cold
                ? -dt / 500
                : dt / 260
              : cosy(this, a)
                ? 0
                : -dt / 620),
      );
      if (cold && dark && a.hl > 0.45 && !D.pet) {
        a.hl -= dt / (700 * L.tough);
        if (!this.cw || this.t - this.cw > 240) {
          this.cw = this.t;
          this.say('toast', _t`${aniName(a)} marznie na dworze. Zimą zwierzęta potrzebują kurnika, obory albo stajni.`);
        }
      }
      a.n2 = clamp(a.n2 - dt / (800 * L.tough));
      if (!P) a.n2 = Math.max(a.n2, 0.35); // luzem znajdzie sobie wodę, w zagrodzie zależy od ciebie
      a.n3 = clamp(a.n3 - (dt / 700) * (1 - 0.4 * a.gz) * (1 + 1.3 * wet)); // w deszczu brudzi się szybciej, na dobrym pastwisku zwierzę mniej się brudzi
      if (D.pet) {
        a.n1 = Math.max(a.n1, 0.5);
        a.n2 = Math.max(a.n2, 0.5);
      }
      if (this.wet.concat(this.wells || []).some(([x, z, r]) => Math.hypot(a.x - x, a.z - z) < r + 2.5)) a.n2 = 1;
      if (P) {
        if (P.b && HOMES[P.b.t]) {
          a.n2 = 1;
          if (a.n1 < 0.65 && this.crib(P.b).f > 0) {
            this.bite(a, P.b.kr, D.big ? 1 : 0.25);
            a.n1 = clamp(a.n1 + 0.4);
          }
        }
      }
      if (a.n1 < 0.65 || a.n2 < 0.6) {
        let cells = P && P.cells;
        if (!cells) {
          cells = [];
          const cx = Math.floor(a.x),
            cz = Math.floor(a.z);
          for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) cells.push(cx + i + ',' + (cz + j));
        }
        for (const k of cells) {
          const p = this.C.get(k);
          if (!p || !(p.f > 0)) continue;
          if (p.t === 'trough' && a.n1 < 0.65) {
            a.n1 = clamp(a.n1 + 0.4);
            this.bite(a, p, D.big ? 1 : 0.25);
            this.dc.add(k);
            if (Math.ceil(p.f) % 4 === 0) this.dirty = true;
            this.say('pop', a.x, 1, a.z, _t('mniam'));
          }
          if (p.t === 'poidlo' && a.n2 < 0.6) {
            a.n2 = clamp(a.n2 + 0.5);
            this.sip(k, p, D.big);
          }
        }
      }
      const bad = (a.n1 < 0.03 ? 1 : 0) + (a.n2 < 0.03 ? 1.4 : 0);
      if (bad) {
        a.hl = Math.max(0, a.hl - (dt / (480 * L.tough)) * bad);
        if (a.hl < 0.6 && !a.wr) {
          a.wr = 1;
          this.say('toast', _t`${aniName(a)} słabnie: ${a.n2 < 0.03 ? _t('daj wody') : _t('daj karmy')}, bo padnie.`);
          this.tx('a');
        }
        if (a.hl <= 0) dead.push(a);
      } else if (a.n1 > 0.3 && a.n2 > 0.3) {
        a.hl = Math.min(1, a.hl + dt / 240);
        if (a.hl > 0.8) a.wr = 0;
      }
      a.y += real / YEAR;
      a.li = clamp(a.li + ((this.cond(a) - 0.6) * 0.06 * real) / YEAR, 0.75, 1.2);
      {
        const lf = this.lifeOf(a);
        if (a.y > lf) {
          a.oldd = 1;
          dead.push(a);
        } else if (a.y > lf * 0.93 && !a.wo) {
          a.wo = 1;
          this.say('toast', _t`${aniName(a)} jest już bardzo stare i niedługo odejdzie.`);
        }
      } // rok to cztery pory roku, 4 godziny gry
      const full = this.kg0(a) * (a.ag === undefined ? 1 : 0.08 + 0.92 * a.ag),
        to = full * (0.78 + 0.36 * a.n1);
      a.kg += (to - a.kg) * Math.min(1, dt / 60);
      if (a.ag !== undefined) {
        a.ag += (dt / 260) * (0.5 + this.cond(a));
        if (a.ag >= 1) {
          delete a.ag;
          this.tx('a');
          this.say('pop', a.x, 1.5, a.z, _t('dorosło'));
        }
      }
      if (this.cond(a) < 0.15) a.T = Math.max(0.1, a.T - dt / 400);
    }
    for (const a of new Set(dead))
      this.gone(
        a,
        a.oldd
          ? _t`${aniName(a)}: odeszło ze starości, miało ${Math.floor(a.y)} lat.`
          : _t`${aniName(a)}: padło z ${a.n2 < 0.03 ? _t('pragnienia') : _t('głodu')}.`,
      );
    const done = new Set();
    for (const P of [...(this.pens || [])].sort((p, q) => !!(q.b && HOMES[q.b.t]) - !!(p.b && HOMES[p.b.t]))) {
      const l =
        P.b && HOMES[P.b.t]
          ? [...new Set([...this.inPen(P), ...this.s.ani.filter((a) => a.hm === P.b.i && !a.held && !a.rope && !a.ride && !a.wild)])]
          : this.inPen(P).filter((a) => !done.has(a));
      for (const a of l) done.add(a);
      if (l.length < 2 || this.s.ani.filter((a) => a.f === l[0].f).length >= MAXANI || this.weigh(l) >= this.room(P)) continue;
      for (const a of l) {
        const D = KINDS[a.k];
        if (a.sx !== 'f' || !this.adult(a) || !D.br || a.n1 < 0.5 || a.n2 < 0.3 || a.y > this.lifeOf(a) * 0.8) continue;
        const m = this.mate(a, l);
        if (!m) {
          a.br = 0;
          continue;
        }
        const L = look(a.k, a.d),
          E = diet(a.di, a.dq);
        // im ciaśniej w budynku, tym rzadziej młode
        a.br =
          (a.br || 0) +
          dt *
            (1 - 0.55 * clamp(this.weigh(l) / this.room(P))) *
            (0.35 + 0.65 * this.cond(a)) *
            (0.7 + 0.6 * E.score) *
            L.fert *
            BIRTH[CK.s];
        if (a.br < this.brood(D)) continue;
        a.br = 0;
        const tw = clamp((L.fert - 0.9) * 0.5 + E.score * 0.22, 0.03, 0.5),
          n = R() < tw ? (D.big ? 2 : R() < 0.4 ? 3 : 2) : 1;
        let top = null; // dobra i urozmaicona karma: szybciej i więcej młodych
        for (let i = 0; i < n; i++) {
          const k = R() < 0.5 ? a.k : m.k,
            dn = cross(a.d, m.d, k, E),
            b = this.fixAni({
              i: this.s.nid++,
              k,
              d: dn,
              x: a.x,
              z: a.z,
              r: a.r,
              T: 0.6,
              wild: 0,
              w: 2,
              ag: 0,
              y: 0,
              gn: Math.max(a.gn || 0, m.gn || 0) + 1,
              pa: [a.u, m.u],
              ...(a.f ? { f: a.f } : {}),
              sx: R() < 0.5 ? 'm' : 'f',
              n1: 0.9,
              n2: 0.9,
              n3: 0.9,
              di: { ...a.di },
              dq: a.dq,
            }),
            Q = look(k, dn);
          if (KINDS[k].ride) b.tr = 0;
          this.s.ani.push(b);
          inc(this.st, 'born');
          if (Q.tier > 3) inc(this.st, 'rare');
          if (!top || Q.tier > top[1].tier) top = [b, Q];
        }
        this.tx('a', 's');
        this.say(
          'toast',
          _t`Nowe życie: ${KINDS[top[0].k].b.toLowerCase()}${n > 1 ? _t` i jeszcze ${n - 1}` : ''}, ${coat(top[1])}${`, ${TIER[top[1].tier]}${top[1].tier > 2 ? '!' : '.'}`}`,
        );
        this.say('fx', a.x, 1.2, a.z, 10, top[1].tier > 2 ? '#f2b92c' : '#e8709a', 1, 0.14);
      }
    }
  },
  mate(a, l) {
    const g = KINDS[a.k].g;
    let b = null,
      bd = 1e9;
    for (const q of l)
      if (q.sx === 'm' && this.adult(q) && KINDS[q.k].g === g && q.n1 >= 0.5 && q.n2 >= 0.3 && q.y < this.lifeOf(q) * 0.9) {
        const d = Math.hypot(q.x - a.x, q.z - a.z);
        if (d < bd) {
          bd = d;
          b = q;
        }
      }
    return b;
  }, // ojcem zostaje najbliższy samiec
  sip(k, p, big) {
    p.f = Math.max(0, p.f - (big ? 1 : 0.25));
    this.dc.add(k);
    if (p.f % 4 === 0) this.dirty = true;
  },
  c_feedb(pl, i, g) {
    const b = this.s.bld.find((q) => q.i === i),
      n = Math.min(5, this.s.goods[g] || 0);
    if (!b || !HOMES[b.t] || b.s < 4 || n < 1 || !FEED.includes(g)) return;
    inc(this.s.goods, g, -n);
    this.pourFeed(this.crib(b), g, n, 60, pl);
    inc(this.st, 'feed');
    this.tx('b', 's');
  },
  /* ================= polecenia ================= */
  c_mow(pl, x, z) {
    const p = this.at(x, z);
    if (p || !this.okCell(x, z, 'plot') || !this.s.tools.scythe) return;
    this.C.set(key(x, z), { t: 'mown', r: 0, back: 110 });
    {
      const w = this.ck;
      if (w.snow > 0.4) {
        this.C.delete(key(x, z));
        this.tc(x, z);
        this.say('to', pl.id, _t('Pod śniegiem nie ma trawy na siano.'));
        return;
      }
    }
    const hn = this.ck.s === 2 ? 1 : 2;
    this.gain('hay', hn, (0.3 + R() * 0.25) * (this.wx.rain > 0.2 ? 0.55 : 1)); // mokre siano jest gorsze
    this.tc(x, z);
    this.tx('s');
    this.say('fx', x + 0.5, 0.2, z + 0.5, 7, '#8ccb54', 1.2, 0.08);
    this.say('pop', x + 0.5, 0.8, z + 0.5, _t`+${hn} siano`);
  },
  c_feed(pl, x, z, g) {
    const p = this.find(x, z, 'trough'),
      n = Math.min(5, this.s.goods[g] || 0);
    if (!p || n < 1 || !FEED.includes(g)) return;
    inc(this.s.goods, g, -n);
    this.pourFeed(p, g, n, 40, pl);
    inc(this.st, 'feed');
    this.tc(x, z);
    this.tx('s');
  },
  c_mixf(pl, k, n = 1) {
    const f = PASZE[k];
    if (!f || !f.a || f.a.some((q) => (this.s.goods[q] || 0) < 3)) return;
    const q = f.a.reduce((s, e) => s + (this.s.gq[e] ?? 0.5), 0) / 2;
    for (const e of f.a) inc(this.s.goods, e, -3);
    const m = Math.round(f.pack * (1 + (this.shopLv() - 2) * 0.3)); // lepszy warsztat, mniej strat
    this.gain(k, m, q);
    inc(this.st, 'mixf');
    this.tx('s');
    this.say('to', pl.id, _t`${f.N}: gotowe ${m} porcji.`);
  },
  c_pour(pl, x, z) {
    const p = this.find(x, z, 'poidlo');
    if (!p) return;
    p.f = 24;
    this.tc(x, z);
    this.say('fx', x + 0.5, 0.5, z + 0.5, 7, '#8fd8ee', 0.8, 0.09);
  },
  c_brush(pl, i) {
    const a = this.ani(i);
    if (!a || !this.s.tools.brush) return;
    a.n3 = 1;
    a.T = Math.min(1, a.T + 0.1);
    inc(this.st, 'brush');
    this.tx('a', 's');
    this.say('fx', a.x, 1, a.z, 8, '#fff7ea', 0.9, 0.1);
  },
  c_pet(pl, i) {
    const a = this.ani(i);
    if (!a) return;
    a.T = Math.min(1, a.T + 0.08);
    this.tx('a');
    this.say('fx', a.x, 0.8, a.z, 5, '#e8709a', 0.6, 0.11);
    if (a.k === 'cat') this.say('mood', pl.id);
  },
  c_call(pl, i) {
    const a = this.ani(i);
    if (!a || !KINDS[a.k].pet) return;
    a.fo = a.fo === pl.id ? null : pl.id;
    a.w = 0.2;
    this.tx('a');
  },
  c_sellani(pl, i) {
    const a = this.ani(i);
    if (
      !a ||
      a.wild ||
      !(a.held === pl.id || (a.rope && (a.rope.p === pl.id || a.rope.h))) ||
      Math.hypot(pl.x - this.saleAt[0], pl.z - this.saleAt[1]) > 5.5
    )
      return;
    if ((a.f || null) !== this.cf) {
      this.say('to', pl.id, _t('To zwierzę należy do innej wyspy. Sprzeda je tylko właściciel u siebie.'));
      return;
    }
    if (a.cg) this.unload(a);
    this.unsaddle(a);
    const v = this.value(a);
    this.s.coins += v;
    this.s.ani.splice(this.s.ani.indexOf(a), 1);
    inc(this.st, 'sold');
    inc(this.st, 'soldani');
    this.tx('a', 's');
    this.say('pop', this.saleAt[0], 2.6, this.saleAt[1], '+' + v);
    this.say('toast', _t`Sprzedane: ${aniLow(a)} za ${v} monet.`);
  },
  canRide(a) {
    return !!KINDS[a.k].ride && this.adult(a) && !a.ride && !a.wild && a.T >= 0.5;
  },
  c_ride(pl, i) {
    // lasso i liny w ręce zostają, gdy wsiadasz
    const a = this.ani(i);
    if (!a || !this.canRide(a) || Math.hypot(a.x - pl.x, a.z - pl.z) > 3.5) return;
    a.ride = pl.id;
    a.rope = null;
    a.fo = null;
    this.tx('a');
    inc(this.st, 'ride');
  },
  c_hop(pl, i) {
    const a = this.ani(i);
    if (!a || a.ride !== pl.id || (a.hp || 0) > this.t) return;
    a.hp = this.t + 0.8;
    a.tr = Math.min(1, (a.tr || 0) + 0.03);
    inc(this.st, 'hop');
    this.tx('a', 's');
    this.say('pop', pl.x, 2.6, pl.z, _t`skok! wyszkolenie ${Math.round(a.tr * 100)}%`);
  },
  c_unride(pl, i) {
    const a = this.ani(i);
    if (!a || a.ride !== pl.id) return;
    a.ride = null;
    a.x = pl.x;
    a.z = pl.z;
    a.w = 60; // czeka na ciebie, a na wyprawie chodzi za tobą
    if (pl.x > 250) a.fo = pl.id;
    a.tx = a.x;
    a.tz = a.z;
    this.tx('a');
  },
  /* pojazdy */
  veh(i) {
    return this.s.veh.find((v) => v.i === i);
  },
  c_in(pl, i) {
    const v = this.veh(i);
    if (!v || v.dr || VEH[v.t].tow || VEH[v.t].push || Math.hypot(v.x - pl.x, v.z - pl.z) > 3.6 || this.s.veh.some((q) => q.dr === pl.id))
      return;
    for (const a of this.s.ani) {
      if (a.held === pl.id) a.held = null;
      if (a.ride === pl.id) a.ride = null;
      if (a.rope && a.rope.p === pl.id) a.rope = null;
    }
    this.c_unpush(pl);
    v.dr = pl.id;
    this.tx('v', 'a');
  },
  c_out(pl, i) {
    const v = this.veh(i);
    if (!v || v.dr !== pl.id) return;
    v.dr = null;
    const b = this.bAt(v.x, v.z);
    if (b && b.t === 'shed' && b.s >= 4 && this.works(b)) {
      const m = perk('shed', lvl(b));
      v.sv = Math.round(this.t) + m * 60;
      this.say('to', pl.id, _t`Serwis pod wiatą zrobiony. Przez ${m} ${m < 5 ? _t('minuty') : _t('minut')} pojedzie szybciej.`);
    }
    this.tx('v');
  },
  c_hitch(pl, i, u) {
    const v = this.veh(i),
      w = this.veh(u);
    if (!v || !w || v.dr !== pl.id || v.h || !this.pulls(v, w) || this.s.veh.some((q) => q.h === u)) return;
    v.h = u;
    this.tx('v');
  },
  // quad uciągnie tylko lekką przyczepkę, ciągnik wszystko
  pulls(v, w) {
    return !!VEH[w.t].tow && (v.t === 'tractor' || (v.t === 'quad' && w.t === 'cart'));
  },
  c_unhitch(pl, i) {
    const v = this.veh(i);
    if (!v || v.dr !== pl.id) return;
    v.h = null;
    this.tx('v');
  },
  c_vtill(pl, l) {
    if (Array.isArray(l))
      for (const [x, z] of l.slice(0, 5)) {
        const n = this.st.till;
        this.c_till(pl, x | 0, z | 0);
        if (this.st.till !== n) inc(this.st, 'plough');
      }
  },
  c_vsow(pl, l, c) {
    if (Array.isArray(l)) for (const [x, z] of l.slice(0, 5)) this.c_sow(pl, x | 0, z | 0, c);
  },
  c_vharv(pl, i, l) {
    const v = this.veh(i);
    if (!v || v.t !== 'combine' || v.dr !== pl.id || !Array.isArray(l)) return;
    for (const [x, z] of l.slice(0, 5)) {
      const p = this.find(x | 0, z | 0, 'plot');
      if (!p || !p.c || p.g < 1 || !CROPS[p.c].grain) continue;
      v.tk ||= { k: p.c, n: 0 };
      if (v.tk.n <= 0) v.tk.k = p.c;
      if (v.tk.k !== p.c || v.tk.n >= VEH.combine.tank) {
        if (R() < 0.2)
          this.say(
            'to',
            pl.id,
            v.tk.k !== p.c ? _t('W zbiorniku jest inne ziarno. Najpierw je wysyp.') : _t('Zbiornik pełny. Wysyp ziarno do big baga.'),
          );
        continue;
      }
      {
        const a = 2 + (p.q > 0.5 ? 1 : 0) + Math.floor(Math.max(0, plant(p.c, p.v).more - 0.36) * 2.4 + R());
        v.tk.q = ((v.tk.q ?? 0.5) * v.tk.n + this.cropQ(p) * a) / (v.tk.n + a);
        v.tk.n += a;
        p.hu = 0;
      }
      p.q = Math.max(0.1, p.q - 0.08);
      p.l = p.c;
      p.c = null;
      p.v = undefined;
      p.g = 0;
      inc(this.st, 'harv');
      this.tc(p.x ?? x, z);
      this.tx('v');
      this.say('fx', x + 0.5, 0.4, z + 0.5, 4, '#f2c84f', 1.3, 0.09);
    }
  },
  c_dump(pl, i, j) {
    const v = this.veh(i);
    if (!v || !v.tk || v.tk.n < 5) return;
    const u = j && this.veh(j);
    if (u && VEH[u.t].bulk && Math.hypot(u.x - v.x, u.z - v.z) < 5) {
      // ze zbiornika prosto na wywrotkę
      if (this.pour(u, v.tk, pl)) inc(this.st, 'bag');
      this.tx('s');
      return;
    }
    const n = Math.min(20, v.tk.n);
    v.tk.n -= n;
    let x = v.x - Math.sin(v.r) * 2.4,
      z = v.z - Math.cos(v.r) * 2.4;
    if (!this.isLand(FL(x), FL(z))) {
      x = v.x + Math.cos(v.r) * 1.7;
      z = v.z - Math.sin(v.r) * 1.7;
    }
    {
      const f = this.farmAt(x, z);
      this.s.bags.push({ i: this.s.nid++, k: v.tk.k, n, x, z, q: +(v.tk.q ?? 0.5).toFixed(2), ...(f ? { f } : {}) });
    }
    inc(this.st, 'bag');
    this.tx('v', 'g', 's');
    this.say('fx', x, 0.9, z, 10, '#f2c84f', 1.2, 0.1);
  },
  simVeh() {
    // gospodarz: pozycja pojazdu to pozycja kierowcy; kto zniknął z gry, ten wysiada
    for (const v of this.s.veh)
      if (v.dr) {
        const p = this.pl(v.dr);
        if (!p) {
          v.dr = null;
          this.tx('v');
          continue;
        }
        if (this.roped(v.i)) continue; // ciągnięty na linie: pozycję ustala lina
        if (v.dr === this.myId ? this.dvi === v.i : (this.O.get(v.dr).act | 0) === 3) {
          v.x = p.x;
          v.z = p.z;
          v.r = p.r;
        }
      }
    for (const v of this.s.veh)
      if (v.pu) {
        const p = this.pl(v.pu);
        if (!p || p.x > 250) {
          v.pu = null;
          this.tx('v');
          continue;
        }
        v.x = p.x + Math.sin(p.r) * VEH[v.t].push;
        v.z = p.z + Math.cos(p.r) * VEH[v.t].push;
        v.r = p.r;
      }
    for (const b of this.s.bags)
      if (b.on && b.on[0] === 'p') {
        const p = this.pl(b.on.slice(1));
        if (p) {
          b.x = p.x;
          b.z = p.z;
        } else {
          b.on = null;
          this.tx('g');
        }
      }
  },
  /* ================= prowadzenie ================= */
  drv() {
    return this.s.veh.find((v) => v.dr === this.myId);
  },
  mount() {
    return this.s.ani.find((a) => a.ride === this.myId);
  },
  vpose(v) {
    if (v.pu) {
      const g = v.pu === this.myId ? this.me.G : this.O.get(v.pu)?.G,
        d = VEH[v.t].push;
      if (g) return [g.position.x + Math.sin(g.rotation.y) * d, g.position.z + Math.cos(g.rotation.y) * d, g.rotation.y];
    }
    if (v.dr) {
      const o = this.O.get(v.dr),
        g = v.dr === this.myId ? (this.dvi === v.i ? this.me.G : null) : o && (o.act | 0) === 3 ? o.G : null;
      if (g) return [g.position.x, g.position.z, g.rotation.y];
    }
    if (this.mvN) {
      const o = this.dOff(v.x, v.z);
      return [v.x + o[0], v.z + o[1], v.r];
    }
    return [v.x, v.z, v.r];
  },
  runDrive(dt, t, v) {
    const S = VEH[v.t],
      G = this.me.G,
      q = G.position,
      kd = this.keys, // klawiatura: [gaz albo hamulec, skręt w lewo albo w prawo]; gałka podaje kierunek
      m = kd ? Math.abs(kd[0]) : clamp(Math.hypot(this.vx || 0, this.vz || 0) / 4.7),
      tow = v.h && this.veh(v.h),
      led = this.roped(v.i) && this.VV.get(v.i)?.G;
    if (this.dvi !== v.i) {
      this.dvi = v.i;
      q.x = v.x;
      q.z = v.z;
      this.vr = v.r;
      this.vs = this.va = 0;
      this.bkT = 0;
      this.gear = 1;
      this.steer = 0;
      this.low = false;
      G.rotation.y = v.r;
    }
    if (led) {
      // ktoś ciągnie mnie na linie: siedzę i trzymam kierownicę
      q.x = led.position.x;
      q.z = led.position.z;
      G.rotation.y = this.vr = this.look = led.rotation.y;
      this.vs = this.va = this.me.v = this.snk = 0;
      this.grc = 5; // po odczepieniu chwila na odjechanie
      this.me.act = 3;
      this.me.cab = true;
      this.me.sit = S.seat;
      this.runJob(dt, t);
      this.sit(this.me, dt, t, 3);
      return;
    }
    const slow = this.grip(dt, v, tow, m);
    // pojazd skręca tylko w ruchu, po łuku; gałka do tyłu to hamulec, a potem cofanie
    let want = 0,
      e = 0;
    if (m > 0.1) {
      const a = Math.atan2(this.vx, this.vz),
        d = wrap(a - this.vr);
      if (kd) this.gear = kd[0] < 0 ? -1 : 1;
      else if (Math.abs(d) > (this.gear < 0 ? 1.3 : 2)) this.gear = -1;
      else this.gear = 1;
      const sp =
        S.sp *
        this.roadAt(v.x, v.z) *
        slow *
        (v.sv > this.t ? 1.2 : 1) *
        (tow ? (tow.t === 'cart' ? 0.92 : 0.85) : 1) *
        (this.low ? 0.6 : 1) *
        (v.t === 'combine' && this.cutT > t ? 0.62 : 1);
      e = kd ? 0 : this.gear < 0 ? wrap(a + Math.PI - this.vr) : d;
      this.wd = kd ? 0 : d;
      if (kd) this.bkT = 0;
      if (this.bkT > t) {
        // przód zablokowany, a gałka w bok: pojazd sam cofa i ustawia się w tę stronę
        this.gear = -1;
        e = d;
      }
      want =
        this.bkT > t ? -sp * 0.4 * m : this.gear < 0 ? -sp * 0.55 * m * Math.max(0.6, Math.cos(e)) : sp * m * Math.max(0.42, Math.cos(e));
    } else if (Math.abs(this.vs) < 0.3) this.gear = 1;
    {
      // rozpędzanie, toczenie i hamowanie mają własną siłę zależną od pojazdu, a samo przyspieszenie narasta płynnie
      const [ac, br, roll] = S.acc,
        hv = tow ? (tow.t === 'cart' ? 0.88 : 0.72) : 1,
        v0 = this.vs,
        back = want * v0 < 0,
        lim = back
          ? br * (0.75 + 0.25 * hv)
          : !want
            ? roll
            : Math.abs(want) < Math.abs(v0)
              ? roll * 1.6
              : ac * hv * (1.25 - 0.6 * clamp(Math.abs(v0) / S.sp)),
        aim = clamp((want - v0) * 5, -lim, lim);
      this.va = lerp(this.va || 0, aim, Math.min(1, dt * (back ? 14 : 8)));
      let v1 = v0 + this.va * dt;
      if (back && v0 * v1 <= 0) v1 = this.va = 0; // najpierw pełne zatrzymanie, potem zmiana kierunku
      if (!want && Math.abs(v1) < 0.12) v1 = this.va = 0;
      this.vs = v1;
    }
    // z klawiatury kierownica obraca się łagodniej, a przy dużej prędkości skręca mniej; na wstecznym jak w prawdziwym aucie
    this.steer = lerp(
      this.steer || 0,
      kd ? kd[1] * (1 - 0.45 * clamp(Math.abs(this.vs) / S.sp)) : clamp(e * 2.2, -1, 1),
      Math.min(1, dt * (kd ? 6 : 9)),
    );
    const r0 = this.vr;
    if (kd) this.vr = wrap(this.vr + clamp((this.vs / S.arc) * this.steer, -Math.min(S.turn, 1.8), Math.min(S.turn, 1.8)) * dt);
    else if (this.gear * this.vs > 0) this.vr = wrap(this.vr + clamp((Math.abs(this.vs) / S.arc) * this.steer, -S.turn, S.turn) * dt);
    const mv = this.vs * dt,
      nx = q.x + Math.sin(this.vr) * mv,
      nz = q.z + Math.cos(this.vr) * mv,
      nx0 = q.x + Math.sin(r0) * mv,
      nz0 = q.z + Math.cos(r0) * mv,
      L = S.rad * 0.75,
      ok = (x, z, r) =>
        this.free(x + Math.sin(r) * L, z + Math.cos(r) * L, S.rad * 0.8, 3) &&
        this.free(x - Math.sin(r) * L, z - Math.cos(r) * L, S.rad * 0.8, 3),
      go = (x, z, r) => ok(x, z, r) && !this.bumps(v, tow, x, z, r, q, r0) && this.ropeOk(v, x, z, r);
    const stuck = !ok(q.x, q.z, r0);
    if (stuck ? !this.bumps(v, tow, nx, nz, this.vr, q, r0) : go(nx, nz, this.vr)) {
      if (this.isLand(FL(nx), FL(nz))) {
        q.x = nx;
        q.z = nz;
      } else this.vs = this.va = 0;
    } else if (go(nx, q.z, this.vr)) {
      q.x = nx;
      this.vs *= 0.9;
    } else if (go(q.x, nz, this.vr)) {
      q.z = nz;
      this.vs *= 0.9;
    } else if (this.vr !== r0 && go(nx0, nz0, r0) && this.isLand(FL(nx0), FL(nz0))) {
      // skręt blokuje bok, ale prosto da się jechać: tak wyjeżdża się spod przyczepy
      this.vr = r0;
      q.x = nx0;
      q.z = nz0;
    } else {
      if (this.gear > 0 && m > 0.1 && Math.abs(this.wd) > 0.45) this.bkT = t + 0.9;
      this.thud(q);
      this.vs *= 0.2;
      this.va = 0;
      if (!go(q.x, q.z, this.vr)) this.vr = r0;
    }
    G.rotation.y = this.vr;
    this.look = this.vr;
    this.me.v = Math.abs(this.vs);
    this.me.act = 3;
    this.me.cab = true;
    this.me.sit = S.seat;
    if (this.auth) {
      v.x = q.x;
      v.z = q.z;
      v.r = this.vr;
    }
    this.runJob(dt, t);
    this.sit(this.me, dt, t, 3);
    this.scoopStep(v, q, t);
    // praca maszyny: kratki pod narzędziem
    const fw = Math.sin(this.vr),
      fz = Math.cos(this.vr),
      tool =
        v.t === 'combine'
          ? [q.x + fw * 1.5, q.z + fz * 1.5, this.vr, 3]
          : tow && VEH[tow.t].wide && this.low
            ? (() => {
                const g = this.VV.get(tow.i);
                return g ? [g.G.position.x, g.G.position.z, g.G.rotation.y, 3] : null;
              })()
            : null;
    if (tool) {
      const k = key(FL(tool[0]), FL(tool[1]));
      if (k !== this.lastK || this.kT < t) {
        this.lastK = k;
        this.kT = t + 0.35;
        const px = Math.cos(tool[2]),
          pz = -Math.sin(tool[2]),
          c = new Map();
        for (let i = -1; i <= 1; i += 0.5) {
          const x = FL(tool[0] + px * i),
            z = FL(tool[1] + pz * i);
          c.set(key(x, z), [x, z]);
        }
        let l = [...c.values()];
        if (v.t === 'combine') {
          l = l.filter(([x, z]) => {
            const p = this.find(x, z, 'plot');
            return p && p.c && p.g >= 1 && CROPS[p.c].grain;
          });
          if (l.length) {
            this.cutT = t + 0.6;
            this.send('vharv', v.i, l);
          }
        } else if (tow.t === 'plough') {
          l = l.filter(([x, z]) => this.okCell(x, z, 'plot'));
          if (l.length) this.send('vtill', l);
        } else if (tow.t === 'baler') {
          l = l.filter(([x, z]) => !this.at(x, z) && this.okCell(x, z, 'plot'));
          if (l.length) this.send('vmow', tow.i, l);
        } else {
          l = l.filter(([x, z]) => {
            const p = this.find(x, z, 'plot');
            return p && !p.c;
          });
          if (l.length && this.v.seeds[this.seed] > 0) this.send('vsow', l, this.seed);
        }
      }
    }
  },
  scoopStep(v, q, t) {
    // łyżka sama zbiera to, w co wjedzie
    if (v.t !== 'loader' || v.at !== 'l' || this.vs < 0.15 || (this.scT || 0) > t || (v.bk && v.bk.n >= 40)) return;
    const x = q.x + Math.sin(this.vr) * 1.75,
      z = q.z + Math.cos(this.vr) * 1.75;
    if (!this.loose(x, z, v.bk && v.bk.k)) return;
    this.scT = t + 0.3;
    this.send('scoop', x, z, v.i);
  },
  sit(p, dt, t, act) {
    const g = p.G,
      B = g.children[0],
      s = p.sit;
    // na koniu nogi po bokach, w kabinie razem i ręce na kierownicy
    g.pose(dt, s ? 0 : p.v / 2.6, s ? (p.cab ? ACT.drive : ACT.ride) : act, t, p.ph);
    if (s) B.position.set(s[0], B.position.y + s[1], s[2]);
    p.y = 1.42 + (s ? s[1] : 0);
  },
  simRide(dt) {
    for (const a of this.s.ani)
      if (a.ride) {
        const p = this.pl(a.ride);
        if (!p) {
          a.ride = null;
          this.tx('a');
          continue;
        }
        a.x = p.x;
        a.z = p.z;
        a.r = p.r;
        a.v = p.v;
        {
          const g = gear(look(a.k, a.d)),
            w = this.ck;
          a.sn = clamp(
            (a.sn ?? 1) +
              (p.x > 250 && p.v > 4.6
                ? -dt / ((26 + 60 * g.stam) * (g.dash ? 1.6 : 1) * (w.winter && !g.ice ? 0.6 + 0.4 * g.warm : 1))
                : dt / 22),
          );
        }
        a.n1 = clamp(a.n1 - (p.v > 1 ? dt / 500 : 0));
        const b = this.bAt(a.x, a.z),
          ar = b && b.t === 'arena' && b.s >= 4;
        if (p.v > 1.5 && ar && a.tr < 1) {
          const o = a.tr;
          a.tr = Math.min(1, a.tr + dt / 140);
          if (FL(o * 10) !== FL(a.tr * 10)) {
            this.tx('a');
            this.say('pop', a.x, 2.4, a.z, _t`wyszkolenie ${Math.round(a.tr * 100)}%`);
          }
        }
        if (!ar && p.v > 3 && a.tr < 0.3 && R() < dt * 0.09 * (1 - a.tr * 3)) {
          a.ride = null;
          a.w = 0;
          a.run = 1.5;
          a.tx = a.x + (R() - 0.5) * 9;
          a.tz = a.z + (R() - 0.5) * 9;
          this.tx('a');
          this.say('to', p.id, _t('Koń cię zrzucił. Poszkol go na ujeżdżalni.'));
        }
      }
  },
  viewFarm(dt, t) {
    // modele pojazdów i big bagów
    this.VV ||= new Map();
    this.BG ||= new Map();
    const seen = new Set();
    for (const v of this.s.veh) {
      let m = this.VV.get(v.i);
      if (!m) {
        m = { G: vehicle(v.t), d: 0, k: 0 };
        m.G.position.set(v.x, 0, v.z);
        m.G.rotation.y = v.r;
        this.root.add(m.G);
        this.VV.set(v.i, m);
      }
      seen.add(v.i);
      if (VEH[v.t].tow && this.s.veh.some((q) => q.h === v.i)) continue;
      m.sk = lerp(m.sk || 0, this.sunk(v), Math.min(1, dt * 4));
      if (this.roped(v.i)) {
        m.G.position.y = -0.2 * m.sk;
        continue;
      }
      const [x, z, r] = this.vpose(v),
        g = m.G.position,
        d = (x - g.x) * Math.sin(r) + (z - g.z) * Math.cos(r);
      g.set(x, (this.bAt(x, z) ? 0.05 : 0) - 0.2 * m.sk, z);
      m.G.rotation.y = r;
      const spin = v.dr === this.myId && v.mk > 0 && Math.hypot(this.vx || 0, this.vz || 0) > 0.5; // koła buksują w miejscu
      m.G.drive(spin ? dt * 4 : d);
      if (spin && R() < dt * 16) this.splash(x, z, r);
      {
        // nadwozie lekko siada przy ruszaniu i nurkuje przy hamowaniu
        const s1 = d / Math.max(dt, 0.001),
          ac = clamp((s1 - (m.sp || 0)) / Math.max(dt, 0.004), -9, 9);
        m.sp = s1;
        m.lean = lerp(m.lean || 0, v.dr ? -ac * 0.0075 : 0, Math.min(1, dt * 7));
        m.G.rotation.order = 'YXZ';
        m.G.rotation.x = m.lean;
      }
      if (v.t === 'loader') {
        const B = v.at === 'l',
          u = B && v.dr && this.nearVeh(x + Math.sin(r) * 1.75, z + Math.cos(r) * 1.75, 2.6, (q) => VEH[q.t].hold > 0 || VEH[q.t].bulk > 0),
          up = u
            ? u.t === 'tipper'
              ? 1.45
              : 1
            : B
              ? v.dr && m.sp > 0.1 && (!v.bk || v.bk.n < 40)
                ? 0
                : v.bk
                  ? 0.5
                  : 0.25
              : this.loadOn('v' + v.i)
                ? 1
                : 0;
        m.k = lerp(m.k, up, Math.min(1, dt * 3));
        m.G.lift(m.k);
        m.G.gear(B, v.bk ? v.bk.n / 40 : 0, v.bk && (GOODS[v.bk.k].c || '#7d5237'), dt);
      }
      if (m.G.fill) this.viewFill(v, m, t);
      if (v.dr && Math.abs(m.sp) > 0.4 && v.t !== 'quad' && R() < dt * 7)
        this.app.fx.add(x + Math.cos(r) * 0.2, 1.5, z - Math.sin(r) * 0.2, 0, 0.8, 0, '#d8d2cb', 1, 0.09, -0.1, 1.4);
      const soft = Math.abs(m.sp) > 0.6 && R() < dt * 9 ? this.mudAt(x, z) : -1;
      if (soft > 0.35) this.splash(x, z, r);
      else if (soft >= 0 && soft < 0.12 && Math.abs(m.sp) > 1.5)
        this.app.fx.add(
          x - Math.sin(r) * 0.8,
          0.08,
          z - Math.cos(r) * 0.8,
          (R() - 0.5) * 0.6,
          0.4,
          (R() - 0.5) * 0.6,
          '#d8c39a',
          0.8,
          0.12,
          0.6,
          1,
        );
    }
    this.viewTow(dt);
    for (const v of this.s.veh)
      if (v.h) {
        const u = this.veh(v.h),
          m = this.VV.get(v.h),
          T = this.VV.get(v.i);
        if (!u || !m || !T) continue;
        const r = T.G.rotation.y,
          H = VEH[v.t].hitch || 1,
          hx = T.G.position.x - Math.sin(r) * H,
          hz = T.G.position.z - Math.cos(r) * H,
          g = m.G.position,
          L = VEH[u.t].len;
        let a = Math.atan2(hx - g.x, hz - g.z);
        const df = wrap(a - r);
        if (Math.abs(df) > 1.25) a = r + Math.sign(df) * 1.25;
        const ox = g.x,
          oz = g.z;
        g.set(hx - Math.sin(a) * L, 0, hz - Math.cos(a) * L);
        m.G.rotation.y = a;
        m.G.drive((g.x - ox) * Math.sin(a) + (g.z - oz) * Math.cos(a));
        if (m.G.fill) this.viewFill(u, m, t);
        if (this.auth) {
          u.x = g.x;
          u.z = g.z;
          u.r = a;
        }
        if (m.G.low) {
          m.k = lerp(m.k, v.dr === this.myId ? (this.low ? 1 : 0) : Math.abs(T.sp) > 0.3 ? 1 : 0, Math.min(1, dt * 5));
          m.G.low(m.k);
        }
      } else {
        const m = this.VV.get(v.i);
        if (m && m.G.low && !this.s.veh.some((q) => q.h === v.i)) {
          m.k = lerp(m.k, 1, 0.1);
          m.G.low(m.k);
        }
      }
    for (const [i, m] of this.VV)
      if (!seen.has(i)) {
        this.root.remove(m.G);
        this.VV.delete(i);
      }
    this.viewLoads();
    this.viewSilo(dt, t);
  },
  viewFill(v, m, t) {
    // ile leży na taczce albo przyczepce: to, co na niej zostało, a gdy stoisz obok, wszystko ponad twój udźwig
    if ((m.fT || 0) > t) return;
    m.fT = t + 0.4 + R() * 0.2;
    const S = VEH[v.t];
    let n = 0,
      l = [];
    if (v.st) {
      n = bulk(v.st);
      l = this.all(v.st);
    } else if ((v.f || null) === this.here && this.carts(this.here).includes(v)) {
      const on = this.onCart(v, this.v),
        w = on.reduce((s, e) => s + e[2] * SIZE[e[0]], 0);
      n = Math.max(w, bulk(this.v) - BAG);
      l = w ? on : this.all(this.v);
    }
    // kolor ładunku: największy zapas, jeśli to plon albo inny towar luzem
    const top = l.reduce((a, e) => (!a || e[2] * SIZE[e[0]] > a[2] * SIZE[a[0]] ? e : a), null);
    m.G.fill(clamp(n / S.hold), top && top[0] === 'goods' ? GOODS[top[1].replace('*', '')]?.c || '#e3b85c' : null);
  },
  spawnVeh(t) {
    const S = VEH[t],
      f = this.cf ? { f: this.cf } : {};
    for (const [x, z] of [
      [13.5, 0],
      [13.5, 3],
      [13.5, -3],
      [10.5, 1.5],
      [10.5, -1.5],
      [8, 3],
      [8, 0],
      [8, -3],
      [6, 1.5],
    ])
      if (this.free(x, z, S.rad + 0.2, 3) && !this.s.veh.some((v) => Math.hypot(v.x - x, v.z - z) < 2.6))
        return this.s.veh.push({ i: this.s.nid++, t, x, z, r: -1.57, ...f });
    this.s.veh.push({ i: this.s.nid++, t, x: 13.5, z: 0, r: -1.57, ...f });
  },
  /* ================= co można zrobić z kabiny i przy maszynach ================= */
  atSale(d = 5) {
    const m = this.me.G.position;
    return Math.hypot(m.x - this.saleAt[0], m.z - this.saleAt[1]) < d;
  },
  scanDrive(v) {
    const m = this.me.G.position,
      fx = Math.sin(this.vr),
      fz = Math.cos(this.vr),
      tow = v.h && this.veh(v.h);
    let A = null,
      B = null;
    if (VEH[v.t].hitch) {
      if (!tow) {
        let b = null,
          bd = 2.6;
        for (const u of this.s.veh)
          if (this.pulls(v, u) && !this.s.veh.some((q) => q.h === u.i)) {
            const g = this.VV.get(u.i)?.G;
            if (!g) continue;
            const L = VEH[u.t].len,
              r = g.rotation.y,
              d = Math.hypot(
                g.position.x + Math.sin(r) * L - (m.x - fx * VEH[v.t].hitch),
                g.position.z + Math.cos(r) * L - (m.z - fz * VEH[v.t].hitch),
              );
            if (d < bd) {
              bd = d;
              b = u;
            }
          }
        A = b
          ? { label: _t('Podepnij'), sub: VEH[b.t].n.toLowerCase(), time: 0.8, cmd: ['hitch', v.i, b.i], x: b.x, z: b.z, once: 1 }
          : { label: VEH[v.t].n, sub: v.t === 'quad' ? _t('pełny gaz') : _t('podjedź tyłem do maszyny'), time: 0, once: 1 };
      } else {
        if (tow.t === 'trailer' && !tow.bk) {
          const n = this.s.bags.filter((b) => b.on === 'v' + tow.i).length;
          A =
            n && this.atSale(8)
              ? { label: _t('Sprzedaj'), sub: _t('ładunek: ') + n, time: 1.5, cmd: ['sellbags', 'v' + tow.i], once: 1 }
              : n
                ? { label: _t('Zrzuć'), sub: _t`ładunek: ${n}`, time: 0.8, cmd: ['tipload', tow.i], once: 1 }
                : { label: _t('Przyczepa'), sub: _t('pusta'), time: 0, once: 1 };
          const B = n && !this.atSale(8) && this.nearBoxAt(tow.x, tow.z),
            l = B && this.s.bags.find((b) => b.on === 'v' + tow.i);
          if (l) A = { label: _t('Do środka'), sub: B[2].n.toLowerCase(), time: 1, cmd: ['bagin', l.i, B[0], B[1]] };
        } else if (VEH[tow.t].bulk) A = this.scanTipper(tow);
        else if (tow.t === 'cart') A = { label: _t('Przyczepka'), sub: _t`niesiesz ${bulk(this.v)} z ${this.bagMax()}`, time: 0, once: 1 };
        else
          A = {
            label: this.low ? _t('Podnieś') : _t('Opuść'),
            sub:
              tow.t === 'plough'
                ? _t('pług')
                : tow.t === 'baler'
                  ? _t`prasa, siano ${tow.tk ? tow.tk.n : 0} z 16`
                  : _t`siewnik: ${seedName(this.seed)} ${this.s.seeds[this.seed] || 0}`,
            time: 0,
            run: () => {
              this.low = !this.low;
            },
            once: 1,
            seed: tow.t === 'seeder' ? 1 : 0,
          };
        B = { label: _t('Odepnij'), time: 0.6, cmd: ['unhitch', v.i], once: 1 };
      }
    }
    if (v.t === 'combine') {
      const n = v.tk ? v.tk.n : 0,
        u = n >= 5 && this.nearVeh(m.x, m.z, 3.6, (q) => VEH[q.t].bulk > 0 && (!q.bk || q.bk.k === v.tk.k));
      if (u) B = { label: _t('Do big baga'), time: 1.4, cmd: ['dump', v.i], once: 1 };
      A = u
        ? { label: _t('Na przyczepę'), sub: _t`ziarno ${n} z 60`, time: 1.4, cmd: ['dump', v.i, u.i], once: 1 }
        : n >= 5
          ? { label: _t('Wysyp'), sub: _t`ziarno ${n} z 60`, time: 1.4, cmd: ['dump', v.i], once: 1 }
          : { label: _t('Kombajn'), sub: _t('wjedź w dojrzałe zboże'), time: 0, once: 1 };
    }
    const T = v.mk > 0 ? null : this.scanTow(v);
    if (T && (v.ln || T.mk > 0)) {
      B = T.mk > 0 && tow ? B : null;
      A = T;
    } else if (T && !B) B = T;
    if (v.mk > 0 && v.t !== 'loader')
      A = {
        label: _t('Zakopany'),
        sub: _t('odkop pieszo'),
        time: 1,
        miss: _t('Wysiądź i odkop koła albo podsyp żwir. Ciągnik z liną zrobi to szybciej.'),
        once: 1,
      };
    if (v.t === 'loader') return this.scanLoader(v);
    return [A && { x: m.x, z: m.z, still: 1, ...A }, B && { x: m.x, z: m.z, still: 1, ...B }];
  },
  scanFarm(c, px, pz, m) {
    // na piechotę: maszyny, big bagi, koryta, zwierzęta domowe
    for (const v of this.s.veh) {
      if (v.dr || v.pu) continue;
      const g = this.VV.get(v.i)?.G.position;
      if (!g) continue;
      const S = VEH[v.t],
        n = v.st ? bulk(v.st) : 0;
      if (S.push) {
        c(
          g.x,
          g.z,
          0.2,
          { label: _t('Weź taczkę'), sub: n ? _t`leży ${n}` : _t`udźwig +${S.hold}`, time: 0, cmd: ['push', v.i], once: 1 },
          0.5,
          {
            label: _t('Otwórz'),
            sub: _t('wybierz rzeczy'),
            time: 0,
            run: () => this.app.open('box', { v: v.i }),
            once: 1,
          },
        );
        continue;
      }
      if (v.t === 'cart') {
        const [a, b] = this.cartActs(v);
        c(
          g.x,
          g.z,
          0,
          { label: _t('Otwórz'), sub: _t('wybierz rzeczy'), time: 0, run: () => this.app.open('box', { v: v.i }), once: 1 },
          0.5,
          b || a,
        );
      } else if (S.bulk && !this.used(v.i)) {
        const k = this.tipKind(v);
        c(
          g.x,
          g.z,
          -0.2,
          k
            ? { label: _t('Wsyp'), sub: `${GOODS[k].n} ${this.s.goods[k]}`, time: 1, cmd: ['tipin', v.i], once: 1 }
            : { label: S.n, sub: _t('podepnij ciągnikiem'), time: 0, run: () => this.app.info({ name: S.n, text: S.d }), once: 1 },
          0.6,
          v.bk ? { label: _t('Weź'), sub: `${GOODS[v.bk.k].n} ${v.bk.n}`, time: 0.8, cmd: ['tipout', v.i] } : null,
        );
      } else if (S.tow)
        c(
          g.x,
          g.z,
          -0.35,
          {
            label: S.n,
            sub: v.t === 'cart' ? _t('podepnij quadem') : _t('podepnij ciągnikiem'),
            time: 0,
            run: () => this.app.info({ name: S.n, text: S.d }),
            once: 1,
          },
          0.5,
        );
      else {
        const go = { label: _t('Wsiądź'), sub: S.n.toLowerCase(), time: 0, cmd: ['in', v.i], once: 1 };
        v.mk > 0 ? c(g.x, g.z, 0.3, this.digAct(v), 0.7, go) : c(g.x, g.z, 0.5, go, 0.7);
      }
    }
    this.scanLoads(c, px, pz);
  },
  cellFarm(c, p, x, z, X, Z) {
    if (PARTS[p.t]?.stn) {
      this.scanStation(c, p, x, z, X, Z);
      return true;
    }
    if (p.t === 'chest') {
      c(X, Z, 0.2, { label: _t('Otwórz'), sub: _t('skrzynia'), time: 0, run: () => this.app.open('box', [x, z]), once: 1 }, 0.3);
      return true;
    }
    if (p.t === 'trough') {
      const g = this.feedKind(),
        f = p.f || 0;
      c(
        X,
        Z,
        0.15,
        g && f < 36
          ? this.mk('feed', _t('Nasyp'), ['feed', x, z, g], { sub: _t`${GOODS[g].n}, ${Math.ceil(f)} z 40`, feed: 1 })
          : {
              label: _t('Koryto'),
              sub: _t`${Math.ceil(f)} z 40`,
              miss: f >= 36 ? null : _t('Nie masz karmy. Skoś trawę kosą albo weź zboże i warzywa.'),
              time: f >= 36 ? 0 : 1,
              once: 1,
            },
        0.2,
      );
      return true;
    }
    if (p.t === 'poidlo') {
      const f = p.f || 0,
        can = this.can > 0 && this.s.tools.can;
      c(
        X,
        Z,
        0.15,
        f > 16
          ? { label: _t('Poidło'), sub: _t`${Math.ceil(f)} z 24`, time: 0, once: 1 }
          : can
            ? this.mk('pour', _t('Nalej wody'), ['pour', x, z], {
                sub: _t`${Math.ceil(f)} z 24`,
                run: () => {
                  this.can = 0;
                },
              })
            : { label: _t('Nalej wody'), sub: _t('pusta konewka'), miss: _t('Napełnij konewkę przy studni albo stawie i wróć.'), time: 1 },
        0.2,
      );
      return true;
    }
    return false;
  },
};
