// Worki na ziemi: dają się przepychać, niepełne worki z tym samym towarem łączą się w jeden,
// a worek odkładany z rąk trafia na równy stos (b.o: 1 albo 2, czyli kierunek ułożenia).
// Metody trafiają do klasy Game (patrz game.js).
import { BOX, sackG } from '../grafika/vehicles.js';
import * as BL from '../grafika/buildings.js';
import { clamp } from '../grafika/engine.js';
import { FL, R, inc } from './wspolne.js';
import { lvl, perk } from './poziomy.js';
import { SIZE } from './magazyn.js';
import { SACK, tall } from './worki.js';
import { GOODS, MATS, CROPS } from '../dane/data.js';
import { PARTS } from '../dane/parts.js';
import { _t } from '../jezyk/t.js';

const HIGH = 5, // tyle worków w jednym równym stosie; w magazynie więcej
  REACH = 1.25; // na taką wysokość sięga się z miejsca, w którym się stoi
export const LAD = 2.1, // wysokość drabiny
  LADW = 0.44; // łapie z całej szerokości kratki
const THROW = 5.5, // tak daleko da się rzucić worek
  near = (a, b, r) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < r * r;
export const sackCap = (e) => FL(SACK / (SIZE[e[0]] || 1) + 1e-6);
export const nazwa = ([t, k]) =>
  t === 'goods'
    ? GOODS[k.replace('*', '')]?.n
    : t === 'mat'
      ? MATS[k]?.n
      : t === 'inv'
        ? PARTS[k]?.n.toLowerCase()
        : _t('nasiona') + (CROPS[k] ? ' ' + CROPS[k].n.toLowerCase() : '');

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
    this.say('pop', a.x, (a.y || 0) + 1, a.z, _t`${nazwa(p)} ${p[2]} z ${sackCap(p)}`);
  }
  /* ---------- równe stosy ---------- */
  highAt(x, z) {
    const b = this.bAt(x, z);
    return b && b.s >= 4 && b.t === 'store' ? perk('store', lvl(b)) : HIGH;
  }
  // worki leżące w kratce, od dołu
  cellSacks(cx, cz, me) {
    return this.s.bags
      .filter((q) => !q.on && q.ty === 'sack' && q !== me && FL(q.x) === cx && FL(q.z) === cz)
      .sort((p, q) => (p.y || 0) - (q.y || 0));
  }
  // jeden stos na kratkę. Zwraca [x, z, wysokość, kierunek, który w stosie, ile się mieści] albo null, a powód w this.rowNo.
  // g: jak wysoko stoi ten, kto odkłada
  rowSpot(b, x, z, r, g = 0) {
    const cx = FL(x),
      cz = FL(z),
      X = cx + 0.5,
      Z = cz + 0.5,
      l = this.cellSacks(cx, cz, b);
    this.rowNo = null;
    if (!l.length) {
      if (this.emptyAt(X, Z, b)) return [X, Z, 0, this.layDir(X, Z, r), 1, this.highAt(X, Z)];
      this.rowNo = _t('Ta kratka jest zajęta. Wybierz inną.');
      return null;
    }
    const t = l[l.length - 1],
      y = +((t.y || 0) + tall(t)).toFixed(2),
      H = this.highAt(X, Z);
    if (l.some((q) => (q.f || null) !== (b.f || null))) this.rowNo = _t('To worki z innej wyspy.');
    else if (l.length >= H || y > H * 0.3 - 0.2) this.rowNo = _t`Ten stos jest pełny: ${H} worków.`;
    else if (y > g + REACH) this.rowNo = _t('Za wysoko. Podstaw drabinę albo wybierz niższy stos.');
    else return [X, Z, y, l[0].o || this.layDir(X, Z, r), l.length + 1, H];
    return null;
  }
  // kierunek worka: przy ścianie wzdłuż niej, w innym miejscu tak, jak patrzy gracz
  layDir(X, Z, r) {
    const b = this.bAt(X, Z);
    if (b && b.s >= 4) {
      const [w, d] = BL.size(b.t, b.r);
      if (X - b.x < 1 || b.x + w - X < 1) return 2;
      if (Z - b.z < 1 || b.z + d - Z < 1) return 1;
    }
    return Math.round((r || 0) / 1.5708) % 2 ? 2 : 1;
  }
  // najbliższa kratka, w której worek się zmieści
  nearCell(b, x, z, r, g, far = 2) {
    const l = [];
    for (let i = -far; i <= far; i++) for (let j = -far; j <= far; j++) l.push([FL(x) + i + 0.5, FL(z) + j + 0.5]);
    l.sort((p, q) => Math.hypot(p[0] - x, p[1] - z) - Math.hypot(q[0] - x, q[1] - z));
    for (const [X, Z] of l) {
      const s = this.farmAt(X, Z) === this.farmAt(x, z) && this.rowSpot(b, X, Z, r, g);
      if (s) return s;
    }
    return null;
  }
  emptyAt(x, z, me) {
    return (
      this.isLand(FL(x), FL(z)) &&
      this.free(x, z, 0.2, 3) &&
      !this.s.bags.some((q) => q !== me && !q.on && q.ty !== 'heap' && near(q, { x, z }, q.ty === 'sack' ? 0.5 : 0.72)) &&
      !this.s.veh.some((v) => {
        const [hw, hl] = BOX[v.t],
          c = Math.cos(v.r),
          s = Math.sin(v.r),
          dx = x - v.x,
          dz = z - v.z;
        return Math.abs(dx * c - dz * s) < hw + 0.3 && Math.abs(dx * s + dz * c) < hl + 0.3;
      })
    );
  }
  // odkłada worek na kratkę; false: nie ma tu miejsca
  stackSack(b, x, z, r, g) {
    const s = this.rowSpot(b, x, z, r, g);
    if (!s) return false;
    // luźne worki pod spodem też się wyrównują
    for (const q of this.cellSacks(FL(x), FL(z), b)) Object.assign(q, { x: s[0], z: s[1], o: s[3] });
    b.on = null;
    [b.x, b.z] = s;
    b.o = s[3];
    if (s[2] > 0) b.y = s[2];
    else delete b.y;
    this.tx('g');
    return true;
  }
  /* ---------- podgląd: co leży na stosie, od góry ---------- */
  // zwraca [tytuł, opis] dla stosu worków, palet albo balotów, na który gracz celuje; w magazynie bez celu: spis całości
  peek(A) {
    const m = this.me.G.position,
      c = A && A.cmd,
      b = A && A.bg ? this.bag(A.bg) : c && ['bag', 'bagtake', 'pal1'].includes(c[0]) ? this.bag(c[1]) : null;
    let l = null;
    if (c && (c[0] === 'bagdown' || c[0] === 'putsack') && A.x !== undefined)
      l = this.cellSacks(FL(A.x), FL(A.z), this.loadOn('p' + this.myId));
    else if (b && !b.on && b.ty !== 'heap')
      l =
        b.ty === 'sack' && b.o
          ? this.cellSacks(FL(b.x), FL(b.z))
          : this.s.bags.filter((q) => !q.on && q.ty !== 'heap' && q.ty !== 'lad' && near(q, b, 0.35));
    if (l && l.length) {
      l = [...l].sort((p, q) => (q.y || 0) - (p.y || 0));
      const e = l.flatMap((q) => (q.l ? q.l : [['goods', q.k, q.n, q.q]])),
        pal = l.some((q) => q.ty === 'pal');
      if (l.length < 2 && e.length < 2) return null;
      const g = [];
      for (const [t, k, n] of e) {
        const p = g[g.length - 1];
        if (p && p[0] === t + k) p[2] += n;
        else g.push([t + k, nazwa([t, k]), n]);
      }
      const d = g.slice(0, 8).map((q) => `${q[1]} ${q[2]}`);
      if (g.length > 8) d.push('…');
      return [
        pal
          ? l.length > 1
            ? _t`Stos palet: ${l.length}`
            : _t('Paleta')
          : l[0].ty === 'sack'
            ? _t`Stos worków: ${l.length} z ${this.highAt(l[0].x, l[0].z)}`
            : _t`Stos: ${l.length}`,
        d.length ? (l.length > 1 ? _t('od góry: ') : '') + d.join(', ') : _t('pusta'),
      ];
    }
    const S = this.inStore(m.x, m.z);
    if (!S) return null;
    if (this.pkT > this.t && this.pkS === S) return this.pkV;
    const o = new Map();
    for (const q of this.s.bags)
      if (!q.on && q.ty !== 'lad' && BL.inside(S, q.x, q.z, 0))
        for (const [t, k, n] of q.l || [['goods', q.k, q.n]]) o.set(nazwa([t, k]), (o.get(nazwa([t, k])) || 0) + n);
    const a = [...o].sort((p, q) => q[1] - p[1]);
    this.pkT = this.t + 0.7;
    this.pkS = S;
    return (this.pkV = [
      _t('W magazynie'),
      a.length
        ? a
            .slice(0, 10)
            .map((q) => q.join(' '))
            .join(', ') + (a.length > 10 ? _t(' i inne') : '')
        : _t('pusto'),
    ]);
  }
  /* ---------- wybór kratki palcem albo kursorem ---------- */
  // co teraz odkładam: ładunek z rąk albo zapas z torby w magazynie
  cellLoad() {
    if (this.build || this.drv() || this.pushed() || this.me.G.position.x > 250) return null;
    return this.loadOn('p' + this.myId) || (this.act && this.act.cmd && this.act.cmd[0] === 'putsack' ? { ty: 'sack', bag: 1 } : null);
  }
  pointCell(x, z) {
    const m = this.me.G.position;
    this.cpt = [x, z, m.x, m.z];
  }
  dragCell(dx, dz) {
    const [x, z] = this.cpt || this.cellAt(this.cellLoad());
    this.pointCell(x + dx, z + dz);
  }
  // środek wybranej kratki; bez wyboru ta przed graczem
  cellAt(b) {
    const m = this.me.G.position,
      R = b && b.ty === 'sack' && !b.bag ? THROW : 2.3,
      own = (x, z) => FL(x) === FL(m.x) && FL(z) === FL(m.z) && this.gy < 0.2;
    if (this.cpt && !this.cpt[4] && Math.hypot(this.cpt[2] - m.x, this.cpt[3] - m.z) > 0.7) this.cpt = null; // gracz odszedł, wybór przepada
    let [x, z] = this.cpt || [0, 0];
    if (this.cpt) {
      const d = Math.hypot(x - m.x, z - m.z);
      if (d > R) {
        x = m.x + ((x - m.x) / d) * R;
        z = m.z + ((z - m.z) / d) * R;
        if (!this.cpt[4]) [this.cpt[0], this.cpt[1]] = [x, z];
      }
    }
    if (!this.cpt || own(x, z)) {
      const a = this.cpt && Math.hypot(x - m.x, z - m.z) > 0.15 ? Math.atan2(x - m.x, z - m.z) : this.look;
      for (const d of [1.05, 1.25, 1.45]) {
        x = m.x + Math.sin(a) * d;
        z = m.z + Math.cos(a) * d;
        if (!own(x, z)) break;
      }
    }
    return [FL(x) + 0.5, FL(z) + 0.5];
  }
  // półprzezroczysty worek pokazuje, gdzie wyląduje ten z rąk
  showCell() {
    const b = this.cellLoad(),
      a = this.act;
    if (!b || b.ty !== 'sack' || !a || a.x === undefined) {
      if (this.cgh) this.cgh.visible = false;
      return;
    }
    if (!this.cgh) {
      this.cgh = sackG();
      this.cgh.traverse((m) => {
        m.castShadow = m.receiveShadow = false;
        m.renderOrder = 3;
      });
      this.root.add(this.cgh);
    }
    const s = this.rowSpot(b, a.x, a.z, this.look, this.gy),
      l = s ? null : this.cellSacks(FL(a.x), FL(a.z), b),
      t = l && l[l.length - 1],
      y = s ? s[2] : t ? (t.y || 0) + tall(t) : 0;
    this.cgh.visible = true;
    this.cgh.traverse((m) => m.isMesh && (m.material = s ? this.okM : this.noM));
    this.cgh.position.set(FL(a.x) + 0.5, y + 0.02, FL(a.z) + 0.5);
    this.cgh.rotation.y = ((s ? s[3] : (t && t.o) || 1) - 1) * 1.5708;
    this.mark.position.y = Math.max(this.mark.position.y, y + 0.04);
  }
  /* ---------- wyrównywanie: worek zepchnięty z kratki sam na nią wraca ---------- */
  gridSacks(l) {
    const who = [this.me.G.position];
    for (const { G } of this.O.values()) who.push(G.position);
    let n = 0;
    for (const b of l) {
      if (b.y > 0.01 || b.tf > this.t || b.sh > this.t - 0.7) continue;
      const cx = FL(b.x),
        cz = FL(b.z);
      if (b.o && Math.abs(b.x - cx - 0.5) < 0.02 && Math.abs(b.z - cz - 0.5) < 0.02) continue;
      if (who.some((p) => (p.x - b.x) ** 2 + (p.z - b.z) ** 2 < 0.7)) continue;
      const up = l.filter((q) => q !== b && q.y > 0.01 && near(q, b, 0.3)),
        ok = (x, z) =>
          this.farmAt(x, z) === (b.f || null) &&
          !l.some((q) => q !== b && !up.includes(q) && FL(q.x) === FL(x) && FL(q.z) === FL(z) && (q.o || !(q.y > 0.01))) &&
          !who.some((p) => FL(p.x) === FL(x) && FL(p.z) === FL(z)) &&
          this.emptyAt2(x, z);
      const c = [];
      for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) c.push([cx + i + 0.5, cz + j + 0.5]);
      c.sort((p, q) => Math.hypot(p[0] - b.x, p[1] - b.z) - Math.hypot(q[0] - b.x, q[1] - b.z));
      const s = c.find((q) => ok(...q));
      if (!s) continue;
      const o = b.o || this.layDir(...s, this.lies(b) === 2 ? 1.5708 : 0);
      for (const q of [b, ...up]) Object.assign(q, { x: s[0], z: s[1], o });
      if (++n > 5) break;
    }
    if (n) {
      this.settle();
      this.tx('g');
    }
  }
  // jak emptyAt, ale bez patrzenia na luźne worki dookoła, bo one też zaraz się wyrównają
  emptyAt2(x, z) {
    return (
      this.isLand(FL(x), FL(z)) &&
      this.free(x, z, 0.2, 3) &&
      !this.s.bags.some((q) => !q.on && q.ty !== 'heap' && q.ty !== 'sack' && near(q, { x, z }, 0.72))
    );
  }
  // w którą stronę mniej więcej leży luźny worek
  lies(b) {
    return Math.abs(Math.cos((b.i % 11) * 0.57)) > 0.7 ? 1 : 2;
  }
  /* ---------- co klatkę: przepychanie i łączenie ---------- */
  simSacks(dt) {
    const l = [];
    for (const b of this.s.bags) if (b.ty === 'sack' && !b.on) l.push(b);
    const car = this.loadOn('p' + this.myId);
    const hs = !!car && car.ty === 'sack';
    if (hs && !this.hs && (this.hintS = (this.hintS || 0) + 1) < 3) this.app.toast(this.app.cellHint());
    this.hs = hs;
    if (!l.length) return;
    if ((this.shT = (this.shT || 0) - dt) <= 0) {
      this.shT = 0.25;
      // równy stos i wysoka sterta stoją twardo, reszta się przesuwa
      for (const b of l) b.hi = 0;
      for (const b of l) if ((b.y || 0) > (b.o ? 0.2 : 0.85)) for (const q of l) if (near(q, b, 0.3)) q.hi = 1;
      if (this.auth) {
        this.joinSacks(l);
        this.gridSacks(l);
      }
    }
    const m = this.me.G.position;
    if (!this.drv() && this.jy < 0.12)
      for (const b of l) if (!b.hi && !(b.y > 0.3) && near(b, m, 0.62) && !(this.hs && b.o)) this.shv = this.t; // pchanie spowalnia krok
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
        if (d >= 0.58) continue;
        const k = d > 0.02 ? (0.58 - d) / d : 0;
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
          pu = hw + 0.36 - Math.abs(u),
          pw = hl + 0.36 - Math.abs(w);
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
      b.sh = this.t;
      if (deep < 4)
        for (const q of l) {
          if (q === b || q.y > 0.01 || q.hi || !near(q, b, 0.66)) continue;
          const ex = q.x - b.x,
            ez = q.z - b.z,
            d = Math.hypot(ex, ez) || 0.01;
          this.shove(q, (ex / d) * (0.67 - d), (ez / d) * (0.67 - d), who, l, deep + 1);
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
        if ((a.f || null) !== (b.f || null) || !near(a, b, 0.72) || FL(a.x) !== FL(b.x) || FL(a.z) !== FL(b.z)) continue;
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
    this.say('to', pl.id, _t('Drabina stoi obok ciebie. Przeniesiesz ją w rękach.'));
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
  // stawia drabinę na kratce x, z, szczeblami w stronę gracza
  putLadder(b, pl, x, z) {
    const X = FL(x) + 0.5,
      Z = FL(z) + 0.5,
      dx = X - pl.x,
      dz = Z - pl.z,
      a = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 2 : 6) : dz > 0 ? 0 : 4;
    if (!this.emptyAt(X, Z, b)) return false;
    Object.assign(b, { on: null, x: X, z: Z, a });
    delete b.y;
    this.tx('g');
    return true;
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
        r = b.ty === 'sack' ? 0.6 : 0.62;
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
    if (d >= ((b.ty === 'sack' && !who ? 0.32 : 0.38) + r) ** 2) return false;
    return !(!who && y > 0 && (b.y || 0) + tall(b) <= Math.min(y + 0.09, (this.g0 || 0) + 0.37));
  }
  // gdzie wyrzucić worek z torby: na niepełny z tym samym towarem obok, a gdy go nie ma, na najbliższą wolną kratkę
  aimSack(o, x, z, r) {
    const e = o.l[0],
      f = this.farmAt(x, z) || null,
      u = this.roomy(e, f, x, z, 1.5);
    if (u && this.onTop(u) === u && (u.y || 0) < 1.3) return [u.x, u.z, +((u.y || 0) + 0.3).toFixed(2), u.o || 1];
    return this.nearCell({ ...o, f }, x, z, r, 0);
  }
}
