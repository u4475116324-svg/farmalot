// Worki na ziemi: dają się przepychać, niepełne worki z tym samym towarem łączą się w jeden,
// a worek odkładany z rąk trafia na równy stos (b.o: 1 albo 2, czyli kierunek ułożenia).
// Metody trafiają do klasy Game (patrz game.js).
import { BOX } from '../grafika/vehicles.js';
import { clamp } from '../grafika/engine.js';
import { FL, R, inc } from './wspolne.js';
import { lvl, perk } from './poziomy.js';
import { SIZE } from './magazyn.js';
import { SACK, tall } from './worki.js';
import { GOODS, MATS, CROPS } from '../dane/data.js';
import { PARTS } from '../dane/parts.js';

const HIGH = 5, // tyle worków w jednym równym stosie; w magazynie więcej
  REACH = 1.25; // na taką wysokość sięga się z miejsca, w którym się stoi
export const LAD = 2.1, // wysokość drabiny
  LADW = 0.31;
const LONG = 0.7, // odstępy między równymi stosami: wzdłuż worka i w poprzek
  WIDE = 0.52,
  near = (a, b, r) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < r * r;
export const sackCap = (e) => FL(SACK / (SIZE[e[0]] || 1) + 1e-6);
export const nazwa = ([t, k]) =>
  t === 'goods'
    ? GOODS[k.replace('*', '')]?.n
    : t === 'mat'
      ? MATS[k]?.n
      : t === 'inv'
        ? PARTS[k]?.n.toLowerCase()
        : 'nasiona' + (CROPS[k] ? ' ' + CROPS[k].n.toLowerCase() : '');

export class Piles {
  // worki leżące dokładnie nad workiem b i on sam, od dołu
  column(b) {
    return this.s.bags
      .filter((q) => !q.on && q.ty === 'sack' && (q === b || ((q.y || 0) > (b.y || 0) && near(q, b, 0.3))))
      .sort((p, q) => (p.y || 0) - (q.y || 0));
  }
  // worek z tym samym towarem, w którym jest jeszcze miejsce
  roomy(e, f, x, z, r, me) {
    let u = null,
      bd = r;
    for (const b of this.s.bags) {
      if (b === me || b.on || b.ty !== 'sack' || (b.f || null) !== f || !b.l.length) continue;
      const q = b.l[0];
      if (q[0] !== e[0] || q[1] !== e[1] || q[2] >= sackCap(q)) continue;
      const d = Math.hypot(b.x - x, b.z - z);
      if (d < bd) {
        bd = d;
        u = b;
      }
    }
    return u;
  }
  // przesypuje z worka b do a, ile się zmieści
  fuse(a, b) {
    const p = a.l[0],
      q = b.l[0],
      n = Math.min(q[2], sackCap(p) - p[2]);
    if (n < 1) return;
    if (p[3] !== undefined || q[3] !== undefined) p[3] = +(((p[3] ?? 0.5) * p[2] + (q[3] ?? 0.5) * n) / (p[2] + n)).toFixed(3);
    p[2] += n;
    q[2] -= n;
    if (q[2] < 1) {
      this.dropLoad(b);
      this.settle();
    }
    this.tx('g');
    this.say('fx', a.x, (a.y || 0) + 0.3, a.z, 5, '#d8c39a', 0.9, 0.08);
    this.say('pop', a.x, (a.y || 0) + 1, a.z, `${nazwa(p)} ${p[2]} z ${sackCap(p)}`);
  }
  /* ---------- równe stosy ---------- */
  highAt(x, z) {
    const b = this.bAt(x, z);
    return b && b.s >= 4 && b.t === 'store' ? perk('store', lvl(b)) : HIGH;
  }
  // gdzie trafi worek odkładany w x, z: [x, z, wysokość, kierunek, który w stosie]; g: jak wysoko stoi ten, kto odkłada
  rowSpot(b, x, z, r, g = 0) {
    const f = b.f || null,
      e = b.l && b.l[0],
      // stos z tym samym towarem ma pierwszeństwo przed bliższym z innym
      far = (q) => Math.hypot(q.x - x, q.z - z) - (e && q.l[0] && q.l[0][1] === e[1] ? 0.7 : 0),
      base = this.s.bags
        .filter((q) => q !== b && !q.on && q.ty === 'sack' && !(q.y > 0.01) && (q.f || null) === f && near(q, { x, z }, 1.15))
        .sort((p, q) => far(p) - far(q));
    for (const u of base) {
      const c = this.column(u),
        t = c[c.length - 1],
        y = (t.y || 0) + tall(t);
      const H = this.highAt(u.x, u.z);
      if (c.length < H && y < H * 0.3 - 0.2 && y <= g + REACH) return [u.x, u.z, +y.toFixed(2), u.o || this.lies(u), c.length + 1];
    }
    // wszystkie stosy obok są pełne: nowy staje równo przy najbliższym
    for (const u of base) {
      const o = u.o || this.lies(u),
        l = [];
      for (const [i, j] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const X = u.x + i * (o === 1 ? LONG : WIDE),
          Z = u.z + j * (o === 1 ? WIDE : LONG);
        if (this.emptyAt(X, Z, b)) l.push([X, Z, 0, o, 1]);
      }
      l.sort((p, q) => Math.hypot(p[0] - x, p[1] - z) - Math.hypot(q[0] - x, q[1] - z));
      if (l.length) return l[0];
    }
    if (!base.length && this.emptyAt(x, z, b)) return [x, z, 0, Math.round((r || 0) / 1.5708) % 2 ? 2 : 1, 1];
    return null;
  }
  // w którą stronę mniej więcej leży luźny worek
  lies(b) {
    return Math.abs(Math.cos((b.i % 11) * 0.57)) > 0.7 ? 1 : 2;
  }
  emptyAt(x, z, me) {
    return (
      this.isLand(FL(x), FL(z)) &&
      this.free(x, z, 0.2, 3) &&
      !this.s.bags.some((q) => q !== me && !q.on && q.ty !== 'heap' && near(q, { x, z }, q.ty === 'sack' ? 0.46 : 0.68))
    );
  }
  // odkłada worek z rąk; false: nie ma tu miejsca na równe ułożenie
  stackSack(b, x, z, r, g) {
    const s = this.rowSpot(b, x, z, r, g);
    if (!s) return false;
    if (s[2] > 0) {
      const u = this.s.bags.find((q) => !q.on && q.ty === 'sack' && !(q.y > 0.01) && Math.hypot(q.x - s[0], q.z - s[1]) < 0.01);
      // luźne worki pod spodem też się wyrównują
      if (u) for (const q of this.column(u)) Object.assign(q, { x: u.x, z: u.z, o: s[3] });
    }
    b.on = null;
    [b.x, b.z] = s;
    b.o = s[3];
    if (s[2] > 0) b.y = s[2];
    else delete b.y;
    this.tx('g');
    return true;
  }
  /* ---------- co klatkę: przepychanie i łączenie ---------- */
  simSacks(dt) {
    const l = [];
    for (const b of this.s.bags) if (b.ty === 'sack' && !b.on) l.push(b);
    const car = this.loadOn('p' + this.myId);
    this.hs = !!car && car.ty === 'sack';
    if (!l.length) return;
    if ((this.shT = (this.shT || 0) - dt) <= 0) {
      this.shT = 0.25;
      // równy stos i wysoka sterta stoją twardo, reszta się przesuwa
      for (const b of l) b.hi = 0;
      for (const b of l) if ((b.y || 0) > (b.o ? 0.2 : 0.85)) for (const q of l) if (near(q, b, 0.3)) q.hi = 1;
      if (this.auth) this.joinSacks(l);
    }
    const m = this.me.G.position;
    if (!this.drv() && this.jy < 0.12)
      for (const b of l) if (!b.hi && !(b.y > 0.3) && near(b, m, 0.56) && !(this.hs && b.o)) this.shv = this.t; // pchanie spowalnia krok
    if (!this.auth) return;
    let ch = 0;
    const who = [[this.myId, m.x, m.z, this.jy]];
    for (const [id, { G }] of this.O) who.push([id, G.position.x, G.position.z, G.position.y]);
    for (const [id, x, z, y] of who) {
      // kto podskoczył albo stoi na workach, ten ich nie popycha
      if (x > 250 || y > 0.12 || this.s.veh.some((v) => v.dr === id)) continue;
      const h = this.loadOn('p' + id),
        hs = h && h.ty === 'sack';
      for (const b of l) {
        if (b.y > 0.01 || b.hi || (hs && b.o)) continue;
        const dx = b.x - x,
          dz = b.z - z,
          d = Math.hypot(dx, dz);
        if (d >= 0.52) continue;
        const k = d > 0.02 ? (0.52 - d) / d : 0;
        ch |= this.shove(b, k ? dx * k : 0.05, k ? dz * k : 0.05, 0, l, 0);
      }
    }
    for (const v of this.s.veh) {
      const g = this.VV?.get(v.i)?.G;
      if (!g || !(v.dr || v.pu || this.s.veh.some((q) => q.h === v.i && q.dr))) continue;
      const [hw, hl] = BOX[v.t],
        c = Math.cos(g.rotation.y),
        s = Math.sin(g.rotation.y);
      for (const b of l) {
        if (b.y > 0.01 || b.hi) continue;
        const dx = b.x - g.position.x,
          dz = b.z - g.position.z;
        if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue;
        const u = dx * c - dz * s,
          w = dx * s + dz * c,
          pu = hw + 0.28 - Math.abs(u),
          pw = hl + 0.28 - Math.abs(w);
        if (pu <= 0 || pw <= 0) continue;
        const a = pu < pw ? Math.sign(u || 1) * pu : 0,
          e = pu < pw ? 0 : Math.sign(w || 1) * pw;
        ch |= this.shove(b, a * c + e * s, -a * s + e * c, 3, l, 0);
      }
    }
    if (ch) {
      this.shC = 1;
      this.settle();
    }
    if (this.shC && (this.shS = (this.shS || 0) - dt) <= 0) {
      this.shS = 0.15;
      this.shC = 0;
      this.tx('g');
    }
  }
  // przesuwa worek razem z tym, co na nim leży; trafia w inny worek: popycha i jego
  shove(b, dx, dz, who, l, deep) {
    const ok = (x, z) => this.isLand(FL(x), FL(z)) && this.farmAt(x, z) === (b.f || null) && this.free(x, z, 0.2, who),
      stuck = !ok(b.x, b.z);
    for (const a of [0, 0.8, -0.8, 1.4, -1.4]) {
      const k = Math.cos(a),
        x = b.x + (dx * Math.cos(a) - dz * Math.sin(a)) * k,
        z = b.z + (dx * Math.sin(a) + dz * Math.cos(a)) * k;
      if (!stuck && !ok(x, z)) continue;
      if (stuck && !this.isLand(FL(x), FL(z))) continue;
      const mx = x - b.x,
        mz = z - b.z;
      for (const q of l)
        if (q !== b && q.y > 0.01 && near(q, b, 0.2)) {
          q.x += mx;
          q.z += mz;
        }
      b.x = x;
      b.z = z;
      if (deep < 4)
        for (const q of l) {
          if (q === b || q.y > 0.01 || q.hi || !near(q, b, 0.46)) continue;
          const ex = q.x - b.x,
            ez = q.z - b.z,
            d = Math.hypot(ex, ez) || 0.01;
          this.shove(q, (ex / d) * (0.47 - d), (ez / d) * (0.47 - d), who, l, deep + 1);
        }
      return 1;
    }
    return 0;
  }
  // niepełne worki z tym samym towarem, które się stykają, łączą się w jeden
  joinSacks(l) {
    for (const b of l) {
      const e = b.l[0];
      if (!e || b.tf > this.t || e[2] >= sackCap(e)) continue;
      for (const a of l) {
        const p = a.l[0];
        if (a === b || !p || a.tf > this.t || p[0] !== e[0] || p[1] !== e[1] || p[2] >= sackCap(p)) continue;
        if ((a.f || null) !== (b.f || null) || !near(a, b, 0.62)) continue;
        // zostaje ten niżej, a przy równych ten pełniejszy
        const low = (a.y || 0) - (b.y || 0) || e[2] - p[2];
        if (low <= 0) this.fuse(a, b);
        else this.fuse(b, a);
        return;
      }
    }
  }
  /* ---------- drabina: ładunek „lad”, a: kierunek wchodzenia co 45 stopni ---------- */
  addLadder(x, z, a = 0) {
    const at = this.clearSpot(x, z) || [x, z];
    return this.addLoad({ ty: 'lad', l: [], a }, ...at);
  }
  c_mklad(pl) {
    if ((this.s.mat.wood || 0) < 6) return;
    inc(this.s.mat, 'wood', -6);
    this.addLadder(...(this.spotFor(pl) || [pl.x, pl.z]));
    this.tx('s');
    this.say('to', pl.id, 'Drabina stoi obok ciebie. Przeniesiesz ją w rękach.');
  }
  // drabina wyjęta z paczki albo z palety nie mieści się w torbie, więc staje obok portu
  noLadders() {
    const out = (o, x, z) => {
      const n = o?.mat?.ladder || 0;
      if (!n) return;
      delete o.mat.ladder;
      for (let i = 0; i < Math.min(n, 5); i++) this.addLadder(x + i, z);
      this.tx('s', 'd');
    };
    out(this.s, this.saleAt[0] - 3, this.saleAt[1] - 3);
    for (const D of this.docks.values()) out(D.s, D.sale[0] - 3, D.sale[1] - 3);
  }
  // stawia drabinę przed graczem tak, żeby dało się na nią od razu wejść
  putLadder(b, pl) {
    const a = ((Math.round(pl.r / 0.7854) % 8) + 8) % 8,
      s = Math.sin(a * 0.7854),
      c = Math.cos(a * 0.7854);
    for (const d of [1.15, 1, 0.85, 0.7, 0.55]) {
      const x = pl.x + s * d,
        z = pl.z + c * d,
        bad = (q) => {
          if (q === b || q.on || q.ty === 'heap') return false;
          const dx = q.x - x,
            dz = q.z - z;
          return Math.abs(dx * c - dz * s) < 0.5 && dx * s + dz * c > -0.85 && dx * s + dz * c < 0.55 + (q.ty === 'sack' ? 0.24 : 0.4);
        };
      if (!this.isLand(FL(x), FL(z)) || !this.free(x + s * 0.3, z + c * 0.3, 0.22, 3) || !this.free(x, z, 0.22, 3) || this.s.bags.some(bad))
        continue;
      Object.assign(b, { on: null, x, z, a });
      delete b.y;
      this.tx('g');
      return true;
    }
    return false;
  }
  // wysokość szczebla pod punktem x, z; m: zapas dookoła. null: to nie jest drabina
  ladAt(b, x, z, m, back = m) {
    const s = Math.sin((b.a || 0) * 0.7854),
      c = Math.cos((b.a || 0) * 0.7854),
      dx = x - b.x,
      dz = z - b.z,
      w = dx * s + dz * c;
    if (Math.abs(dx * c - dz * s) > LADW + m || w < -0.6 - m || w > 0.55 + back) return null;
    return clamp((w + 0.6) / 0.8) * LAD;
  }
  // co z ładunków podpiera gracza: worki, palety i drabina. Skok wynosi tylko na wysokość jednego worka
  supLoads(x, z, y, g) {
    let lad = 0;
    for (const b of this.s.bags) {
      if (b.on || b.ty === 'heap') continue;
      const dx = x - b.x,
        dz = z - b.z;
      if (dx * dx + dz * dz > 1.2) continue;
      if (b.ty === 'lad') {
        const h = this.ladAt(b, x, z, 0.12, 0.24);
        if (h !== null && h > g && h <= y + 0.35) {
          g = h;
          lad = 1;
        }
        continue;
      }
      const h = (b.y || 0) + this.tallOf(b),
        r = b.ty === 'sack' ? 0.5 : 0.62;
      if (h > g && h <= y + 0.09 && h <= (this.g0 || 0) + 0.37 && dx * dx + dz * dz < r * r) {
        g = h;
        lad = 0;
      }
    }
    this.onLad = lad;
    return g;
  }
  tallOf(b) {
    return tall(b);
  }
  // krawędź wysokiego stosu albo podestu: idąc, się z niej nie spada, trzeba skoczyć
  steep(x, z) {
    const l = this.onLad,
      g = this.sup(x, z, this.jy)[0];
    this.onLad = l;
    return g < this.jy - 0.7;
  }
  // czy ładunek b zatrzymuje kogoś w x, z; y: jak wysoko jest
  loadStops(b, x, z, r, who, y) {
    const dx = x - b.x,
      dz = z - b.z,
      d = dx * dx + dz * dz;
    if (d > 2.2) return false;
    if (b.ty === 'lad') {
      if (who) return d < (0.42 + r) ** 2;
      const h = this.ladAt(b, x, z, r);
      return h !== null && h > y + 0.35;
    }
    // luźne worki człowiek przepycha, więc go nie zatrzymują
    if (!who && b.ty === 'sack' && !b.hi && !(this.hs && b.o)) return false;
    if (d >= ((b.ty === 'sack' && !who ? 0.26 : 0.38) + r) ** 2) return false;
    return !(!who && y > 0 && (b.y || 0) + tall(b) <= Math.min(y + 0.09, (this.g0 || 0) + 0.37));
  }
  // gdzie rzucić worek: na niepełny z tym samym towarem, jeśli leży obok
  aimSack(e, x, z) {
    const u = this.roomy(e, this.farmAt(x, z) || null, x, z, 1.5);
    return u && (u.y || 0) < 1.3 ? [u.x + (R() - 0.5) * 0.1, u.z + (R() - 0.5) * 0.1, +((this.onTop(u).y || 0) + 0.3).toFixed(2)] : null;
  }
}
