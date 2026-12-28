// Polecenia graczy (c_*). Wykonuje je tylko gospodarz.
// Metody trafiają do klasy Game (patrz game.js).
// Świat gry. Gospodarz (albo gra solo) liczy wszystko; goście wysyłają polecenia i dostają wyniki.
import { bulk } from './magazyn.js';
import { odRazu } from '../testowe/klucz.js';
import { upNeed, lvl } from './poziomy.js';
import { clamp } from '../grafika/engine.js';
import { PARTS, SHOP, PATHS } from '../dane/parts.js';
import { TOOLS, CROPS, GOODS, MATS, KINDS, BUILDS, STAGES, LANDS, LANDW, worth } from '../dane/data.js';
import * as BL from '../grafika/buildings.js';
import { VEH } from '../grafika/vehicles.js';
import { plant, plain, crossPlant, seedKey, quality, qClass, qPrice } from '../genetyka/plants.js';
import { look, randomDna } from '../genetyka/genes.js';
import { R, key, un, FL, SOIL, SPOTS, small, tree, nat, inc, MAXVAR, HENS } from './wspolne.js';
import { _t, sent, pack } from '../jezyk/t.js';

export class Commands {
  /* ================= polecenia: wykonuje je tylko gospodarz ================= */
  send(name, ...a) {
    const no = this.no(name, a);
    if (no) {
      this.app.toast(no);
      return false;
    }
    if (this.auth) this.exec(this.myId, name, a);
    else this.app.net.push(name, a);
    return true;
  }
  no(name, a) {
    return this.deny(this.myId, name, this.farmFor(this.pl(this.myId), name, a));
  }
  exec(id, name, a) {
    const f = this['c_' + name],
      pl = this.pl(id);
    if (!f || !pl) return;
    (this.lastC ||= []).push(name);
    if (this.lastC.length > 8) this.lastC.shift();
    const F = this.farmFor(pl, name, a),
      no = this.deny(id, name, F);
    if (no) {
      this.say('to', id, no);
      return;
    }
    try {
      this.withF(F, () => f.call(this, pl, ...a));
      this.did1 = 1; // coś się wydarzyło: zapis najdalej po kilku sekundach
      if (F) this.tx('d');
    } catch (e) {
      console.error(name, e);
    }
  }
  pl(id) {
    if (id === this.myId) {
      const g = this.me.G;
      return { id, x: g.position.x, z: g.position.z, r: g.rotation.y, v: this.me.v || 0, y: this.gy || 0 };
    }
    const o = this.O.get(id);
    return o ? { id, x: o.tx, z: o.tz, r: o.tr, v: o.v, y: o.ty || 0 } : null;
  }
  tc(x, z) {
    this.dc.add(key(x, z));
    this.dirty = true;
  }
  tx(...k) {
    for (const q of k) this.ch[q] = 1;
  }
  say(...e) {
    this.out.push(sent.on ? e.map((x) => pack(x)) : e);
    this.show(e);
  } // zdarzenie dla wszystkich graczy
  show([t, ...a]) {
    const A = this.app;
    if (t === 'pop' && this.popSum(a[0], a[2], a[3])) return;
    if (t === 'pop') A.pop(a[0], a[1], a[2], a[3]);
    else if (t === 'fx') A.fx.burst(a[0], a[1], a[2], Math.min(14, a[3]), a[4], a[5], a[6]);
    else if (t === 'toast') A.toast(a[0]);
    else if (t === 'to') {
      if (a[0] === this.myId) A.toast(a[1]);
    } else if (t === 'tp') {
      if (a[0] === this.myId) this.tpq = [a[1], a[2]];
    } else if (t === 'thr') {
      if (a[0] === 'lasso') this.tossLasso(a[6], a[3], a[4], a[5]);
      else this.toss(...a);
    } else if (t === 'exam') {
      if (a[0] === this.myId) this.app.exam?.(a[1]);
    } else if (t === 'reel') {
      if (a[0] === this.myId) this.rlT = this.t + a[1];
    } else if (t === 'snack') {
      if (a[0] === this.myId) {
        this.stm = Math.min(1, (this.stm ?? 1) + a[1]);
        this.spent = 0;
      }
    } else if (t === 'fed') {
      if (a[0] === this.myId) this.fed(a[1]);
    } else if (t === 'lure') {
      if (a[0] === this.myId) {
        this.lure = a[1];
        if (!this.job) this.me.setTool(a[1] ? 'G:' + a[1] : null);
      }
    } else if (t === 'tip') this.tipSeen(a[0]);
    else if (t === 'silo') this.tipSeen(-1, a);
    else if (t === 'sack') this.sackSeen(...a);
    else if (t === 'fell') this.fellSeen(...a);
    else if (t === 'cut') this.cutSeen(...a);
    else if (t === 'bump') {
      if (a[0] === this.myId) {
        this.vs *= a[1];
        this.va = 0;
      }
    } else if (t === 'rise') this.rise(a[0], a[1]);
    else if (t === 'cert') {
      if (a[0] === this.myId) (A.certs ||= {})[a[1]] = a[2];
    } else if (t === 'dno') {
      if (a[0] === this.myId) {
        this.dockNo = 1;
        A.toast(a[1]);
      }
    } else if (t === 'mood' && a[0] === this.myId) {
      this.mood = this.t + 90;
      A.toast(_t('Kot mruczy. Przez półtorej minuty pracujesz szybciej.'));
    }
  }
  ani(i) {
    return this.s.ani.find((a) => a.i === i);
  }
  c_till(pl, x, z) {
    if (!this.okCell(x, z, 'plot')) return;
    this.C.set(key(x, z), { t: 'plot', r: 0, q: SOIL[this.landType(this.isLand(x, z))] || 0.5, w: 0, g: 0, b: this.t });
    inc(this.st, 'till');
    this.tc(x, z);
    this.tx('s');
    this.say('fx', x + 0.5, 0.1, z + 0.5, 8, '#7d5237', 1.2, 0.12);
  }
  c_sow(pl, x, z, id) {
    const p = this.find(x, z, 'plot');
    if (!p || p.c || typeof id !== 'string') return;
    const [c, d] = seedKey(id);
    if (!CROPS[c] || !(this.s.seeds[id] > 0)) return;
    inc(this.s.seeds, id, -1);
    p.c = c;
    p.v = d || plain();
    p.g = 0;
    p.hu = 0;
    inc(this.st, 'sow');
    this.tc(x, z);
    this.tx('s');
  }
  c_water(pl, x, z) {
    const p = this.find(x, z, 'plot');
    if (!p) return;
    p.w = 50;
    inc(this.st, 'water');
    this.tc(x, z);
    this.tx('s');
    for (let i = 0; i < 2; i++) this.say('fx', x + 0.5, 0.5, z + 0.5, 6, '#8fd8ee', 0.7, 0.08);
  }
  c_fert(pl, x, z) {
    const p = this.find(x, z, 'plot');
    if (!p || !(this.s.goods.dung > 0)) return;
    inc(this.s.goods, 'dung', -1);
    p.q = Math.min(1, p.q + 0.45);
    p.ov = 0;
    this.tc(x, z);
    this.tx('s');
    this.say('pop', x + 0.5, 0.8, z + 0.5, _t`żyzność ${Math.round(p.q * 100)}%`);
  }
  c_harv(pl, x, z) {
    const p = this.find(x, z, 'plot');
    if (!p || !p.c || p.g < 1) return;
    const c = p.c,
      L = plant(c, p.v),
      n = 1 + (p.q > 0.4 ? 1 : 0) + (p.q > 0.8 ? 1 : 0) + Math.floor(Math.max(0, L.more - 0.36) * 3.2 + R()),
      ql = this.cropQ(p);
    this.gain(c, n, ql);
    this.reseed(pl, x, z, p, L);
    p.q = Math.max(0.1, p.q - 0.1 - (p.l === c ? 0.1 : 0));
    p.l = c;
    p.c = null;
    p.v = undefined;
    p.g = 0;
    p.hu = 0;
    inc(this.st, 'harv', n);
    this.tc(x, z);
    this.tx('s');
    this.say('pop', x + 0.5, 0.9, z + 0.5, _t`+${n} ${CROPS[c].n}, klasa ${qClass(ql) + 1}`);
    this.say('fx', x + 0.5, 0.25, z + 0.5, 8, CROPS[c].c, 1.3, 0.11);
  }
  c_stump(pl, x, z) {
    if (!this.find(x, z, 'stump')) return;
    this.C.delete(key(x, z));
    inc(this.s.mat, 'wood', 1);
    this.tc(x, z);
    this.tx('s');
    this.say('pop', x + 0.5, 0.8, z + 0.5, _t('+1 drewno'));
  }
  c_mine(pl, x, z) {
    if (!this.find(x, z, 'rock') || !this.s.tools.pick) return;
    this.C.delete(key(x, z));
    inc(this.s.mat, 'stone', 3);
    inc(this.st, 'mine');
    this.tc(x, z);
    this.tx('s');
    this.say('pop', x + 0.5, 1, z + 0.5, _t('+3 kamień'));
    this.say('fx', x + 0.5, 0.3, z + 0.5, 12, '#a19d9a', 1.8, 0.15);
  }
  c_apple(pl, x, z) {
    const p = this.find(x, z, 't_apple');
    if (!p || (p.g ?? 1) < 1) return;
    p.g = 0;
    this.gain('apple', 3, 0.4 + R() * 0.2);
    this.tc(x, z);
    this.tx('s');
    this.say('pop', x + 0.5, 1.8, z + 0.5, _t('+3 jabłka'));
    this.say('fx', x + 0.5, 1.5, z + 0.5, 6, '#d92f3a', 1, 0.12);
  }
  c_item(pl, i) {
    const n = this.s.items.findIndex((q) => q.i === i);
    if (n < 0) return;
    const e = this.s.items[n];
    if (e.k === 'egg' && !this.s.tools.basket) return;
    const q = Math.min(e.k === 'dung' ? (this.s.tools.fork ? 5 : 1) : 1, e.n || 1);
    if ((e.n || 1) > q) e.n -= q;
    else this.s.items.splice(n, 1);
    inc(this.s.goods, e.k, q);
    inc(this.st, e.k, q);
    this.tx('i', 's');
    this.say('pop', e.x, 0.8, e.z, `+${q} ${GOODS[e.k].n}`);
  }
  c_calm(pl, i, t) {
    const a = this.ani(i);
    if (!a) return;
    a.w = clamp(+t || 1, 0, 7);
    a.run = 0;
    a.tx = a.x;
    a.tz = a.z;
  }
  c_milk(pl, i) {
    const a = this.ani(i);
    if (!a || !KINDS[a.k].milk || a.sx === 'm' || !this.adult(a) || (a.mk || 0) > 0 || !this.s.tools.bucket) return;
    const n = this.cond(a) > 0.72 ? 2 : 1;
    a.mk = KINDS[a.k].milk;
    a.T = Math.min(1, a.T + 0.02);
    inc(this.s.goods, 'milk', n);
    inc(this.st, 'milk', n);
    this.tx('a', 's');
    this.say('pop', a.x, 1.6, a.z, _t`+${n} mleko`);
  }
  c_shear(pl, i) {
    const a = this.ani(i);
    if (!a || !KINDS[a.k].wool || !this.adult(a) || (a.mk || 0) > 0 || !this.s.tools.shears) return;
    const n = (this.cond(a) > 0.72 ? 2 : 1) + (look(a.k, a.d).fur > 0.45 ? 1 : 0);
    a.mk = KINDS[a.k].wool;
    inc(this.s.goods, 'wool', n);
    this.tx('a', 's');
    this.say('pop', a.x, 1.4, a.z, _t`+${n} wełna`);
    this.say('fx', a.x, 0.7, a.z, 8, '#fffdf6', 1, 0.14);
  }
  c_carry(pl, i) {
    const a = this.ani(i);
    if (
      !a ||
      !small(a.k) ||
      KINDS[a.k].pet ||
      a.held ||
      this.s.ani.some((q) => q.held === pl.id) ||
      Math.hypot(a.x - pl.x, a.z - pl.z) > 2.6
    )
      return;
    a.held = pl.id;
    a.run = 0;
    if (a.wild) {
      a.wild = 0;
      a.T = Math.max(a.T, 0.3);
      inc(this.st, 'tame');
    }
    inc(this.st, 'carry');
    this.tx('a', 's');
  }
  c_drop(pl, x, z) {
    const a = this.s.ani.find((q) => q.held === pl.id);
    if (!a) return;
    a.held = null;
    const ok = this.free(x, z, 0.18, 2);
    a.x = ok ? x : pl.x;
    a.z = ok ? z : pl.z;
    a.w = 1.5;
    a.tx = a.x;
    a.tz = a.z;
    a.T = Math.min(1, a.T + 0.05);
    this.tx('a');
  }
  c_treat(pl, i, g) {
    const a = this.ani(i);
    if (!a || !(this.s.goods[g] > 0) || !KINDS[a.k].like.includes(g)) return;
    const first = KINDS[a.k].like[0] === g;
    inc(this.s.goods, g, -1);
    {
      const q = this.s.gq[g] ?? 0.5;
      a.T = Math.min(1, a.T + (first ? 0.34 : 0.22) * (0.75 + 0.5 * q));
    }
    a.n1 = clamp((a.n1 ?? 0.8) + 0.12);
    this.taste(a, g, this.s.gq[g] ?? 0.5, 0.3);
    if (a.fr) {
      a.sn = Math.max(0, (a.sn ?? 0) - 0.4);
      a.ft = 5;
    }
    a.eag = 30;
    a.mul = 0;
    a.w = 1.6;
    a.run = 0;
    a.tx = a.x;
    a.tz = a.z;
    inc(this.st, 'treat');
    this.tx('a', 's');
    this.say('fx', a.x, 1.1, a.z, 7, '#e8709a', 0.8, 0.13);
    this.say('pop', a.x, 1.6, a.z, _t`zaufanie ${Math.round(a.T * 100)}%`);
  }
  // jakość plonu: żyzna ziemia i podlewanie przez cały wzrost; magazyn pamięta średnią jakość każdego towaru
  cropQ(p) {
    return quality(0.55 * (p.q ?? 0.5) + 0.45 * (p.hu || 0), plant(p.c, p.v).taste);
  }
  // nasiona ze zbioru: gdy obok rośnie inna roślina tego gatunku, ponad połowa zbiorów daje mieszańca; dobre odmiany zostają osobno
  reseed(pl, x, z, p, L) {
    const S = this.s.seeds,
      c = p.c,
      me = p.v || L.d,
      near = [];
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        if (i || j) {
          const q = this.at(x + i, z + j);
          if (q && q.t === 'plot' && q.c === c && q.g >= 0.5 && q.v && q.v !== me) near.push(q.v);
        }
    const mix = near.length && R() < 0.55,
      d = mix ? crossPlant(me, near[FL(R() * near.length)]) : L.kl > 1 && R() < 0.12 ? crossPlant(me, me) : me,
      Q = plant(c, d),
      id = c + '#' + d,
      good = Q.kl > 1,
      n = good ? 2 + (R() < 0.6 ? 1 : 0) : R() < 0.6 ? 1 + (R() < 0.4 ? 1 : 0) : 0;
    if (!n) return 0;
    if (!good) inc(S, c, n);
    else {
      const top = Math.max(
        -1,
        ...Object.keys(S)
          .filter((k) => k.startsWith(c + '#'))
          .map((k) => plant(c, k.split('#')[1]).kl),
      );
      inc(S, id, n);
      if (Q.kl > top) this.say('to', pl.id, _t`Lepsza odmiana: ${Q.name}, klasa ${Q.kl + 1}. Zasiej ją osobno.`);
    }
    const l = Object.keys(S)
      .filter((k) => k.startsWith(c + '#'))
      .sort((a, b) => plant(c, b.split('#')[1]).pw - plant(c, a.split('#')[1]).pw);
    for (const k of l.slice(MAXVAR)) {
      inc(S, c, S[k]);
      delete S[k];
    }
    return n; // najsłabsze odmiany ponad limit wracają do zwykłych nasion
  }
  gain(k, n, q) {
    const h = this.s.goods[k] || 0;
    this.s.gq[k] = +(((this.s.gq[k] ?? q) * h + q * n) / (h + n)).toFixed(3);
    inc(this.s.goods, k, n);
  }
  price(k, q) {
    const j = q ?? this.v.gq?.[k];
    return j === undefined ? worth(k) : Math.max(1, Math.round(worth(k) * qPrice(j)));
  }
  ropes() {
    return (this.s.tools.rope || 0) - this.s.ani.filter((a) => a.rope && (a.f || null) === this.cf).length;
  }
  c_rope(pl, i) {
    const a = this.ani(i);
    if (!a || small(a.k) || a.rope || a.ride || a.T < 0.25 || this.ropes() < 1) return;
    if (this.handFull(pl.id, a)) {
      this.say('to', pl.id, _t('W ręce utrzymasz jedną krowę albo konia, albo trzy owce. Przypnij resztę do siodła.'));
      return;
    }
    a.fo = null;
    a.rope = { p: pl.id };
    a.mt = 3;
    a.mul = 0;
    if (a.wild) {
      a.wild = 0;
      inc(this.st, 'tame');
    }
    inc(this.st, 'rope');
    this.tx('a', 's');
  }
  c_free(pl, i) {
    const a = this.ani(i);
    if (!a || !a.rope) return;
    a.rope = null;
    a.tx = a.x;
    a.tz = a.z;
    a.w = 1;
    this.tx('a');
  }
  c_tie(pl, i, x, z) {
    const a = this.ani(i),
      p = this.at(x, z);
    if (!a || !a.rope || !p || !PARTS[p.t] || !PARTS[p.t].solid) return;
    a.rope = { x: x + 0.5, z: z + 0.5 };
    a.w = 1;
    this.tx('a');
  }
  c_unpack(pl, i) {
    const n = this.s.pal.findIndex((p) => p.i === i);
    if (n < 0) return;
    const p = this.s.pal[n],
      [x, z] = SPOTS[i];
    this.s.pal.splice(n, 1);
    const got = [],
      give = (id, q, dna) => {
        if (id === 'T:barrow') id = 'V:barrow'; // stare zamówienia
        const [t, k, g] = id.split(':');
        if (t === 'V') {
          if (VEH[k]) this.spawnVeh(k);
          this.tx('v');
        } else if (t === 'A') {
          if (KINDS[k])
            this.s.ani.push(
              this.fixAni({
                i: this.s.nid++,
                k,
                x: x - 0.4,
                z: z + 0.5,
                r: -1.5,
                T: KINDS[k].pet ? 0.7 : 0.5,
                wild: 0,
                w: 2,
                sx: g === 'm' ? 'm' : 'f',
                y: 0.4 + R() * 1.2,
                ...(dna ? { d: dna } : {}),
                ...(this.cf ? { f: this.cf } : {}),
                ...(KINDS[k].pet ? { fo: pl.id } : {}),
              }),
            );
          this.tx('a');
        } else if (id === 'M:ladder') this.addLadder(x - 0.8, z + 0.5);
        else if (id === 'M:pallet') this.empties(q, x - 0.6, z + 0.5);
        else inc(this.s[{ T: 'tools', S: 'seeds', P: 'plans', M: 'mat', C: 'inv', F: 'goods' }[t]], k, q);
        if (t === 'F') {
          inc(this.s.goods, k, -q);
          this.gain(k, q, 0.45);
        }
        got.push((q > 1 ? q + ' ' : '') + SHOP[id].n.toLowerCase());
      };
    if (p.t === 'box') for (const [id, q] of p.l) give(id, q);
    else give(p.t, p.n, p.d);
    inc(this.st, 'unp');
    this.saveT = 99;
    this.tx('p', 's');
    this.say('fx', x + 0.5, 0.3, z + 0.5, 10, '#d3a06c', 1.6, 0.12);
    this.say('toast', _t`W paczce: ${got.join(', ')}.`);
  }
  c_sells(pl, l) {
    if (!Array.isArray(l)) return;
    let v = 0;
    for (const [k, n] of l.slice(0, 40)) {
      const m = Math.min(this.s.goods[k] || 0, Math.max(0, n | 0));
      if (m > 0) {
        v += m * this.price(k);
        inc(this.s.goods, k, -m);
      }
    }
    if (!v) return;
    this.s.coins += v;
    inc(this.st, 'sold');
    this.tx('s');
    this.say('pop', this.saleAt[0], 2.6, this.saleAt[1], '+' + v);
    this.say('fx', this.saleAt[0], 1.2, this.saleAt[1] + 0.6, 10, '#f2b92c', 1.6, 0.11);
  }
  c_sell(pl, k, n) {
    const g = this.s.goods;
    let v = 0;
    for (const q of k === '*' ? Object.keys(g) : [k]) {
      const m = Math.min(g[q] || 0, k === '*' ? 1e9 : n);
      if (m > 0 && (k !== '*' || q !== 'dung')) {
        v += m * worth(q);
        inc(g, q, -m);
      }
    }
    if (!v) return;
    this.s.coins += v;
    inc(this.st, 'sold');
    this.tx('s');
    this.say('pop', this.saleAt[0], 2.6, this.saleAt[1], '+' + v);
    this.say('fx', this.saleAt[0], 1.2, this.saleAt[1] + 0.6, 10, '#f2b92c', 1.6, 0.11);
  }
  c_place(pl, t, x, z, r) {
    const d = PARTS[t];
    if (!d || !(this.s.inv[t] > 0) || d.hid || d.net || !this.okCell(x, z, t, r)) return;
    if (t === 'brama') {
      for (const [i, j] of this.brama(x, z, r)) {
        this.C.set(key(i, j), i === x && j === z ? { t, r: r & 1, b: this.t } : { t: 'bramb', r: r & 1, m: [x, z] });
        this.tc(i, j);
      }
      inc(this.s.inv, t, -1);
      inc(this.st, 'put');
      this.tx('s');
      return;
    }
    if (d.solid) for (const a of this.s.ani) if (!a.held && Math.abs(a.x - x - 0.5) < 0.7 && Math.abs(a.z - z - 0.5) < 0.7) return;
    const p = { t, r: (r | 0) & 3, b: this.t };
    if (t === 'belt') p.p = 0;
    this.C.set(key(x, z), p);
    inc(this.s.inv, t, -1);
    inc(this.st, 'put');
    this.tc(x, z);
    this.tx('s');
    this.say('fx', x + 0.5, 0.08, z + 0.5, 5, '#efe6d3', 1, 0.09);
  }
  c_take(pl, x, z) {
    const p = this.at(x, z);
    if (p) {
      if (nat(p.t)) return;
      if (p.t === 'brama' || p.t === 'bramb') {
        const [i, j] = p.m || [x, z];
        for (const [u, v] of this.brama(i, j, p.r)) {
          this.C.delete(key(u, v));
          this.tc(u, v);
        }
        inc(this.s.inv, 'brama');
        this.tx('s');
        return;
      }
      if (p.bn > 0 || p.rd > 0) return this.say('to', pl.id, _t('Najpierw wyjmij to, co jest w środku.'));
      if (p.t === 'chest' && bulk(p.st)) {
        this.say('to', pl.id, _t('Najpierw opróżnij skrzynię.'));
        return;
      }
      this.C.delete(key(x, z));
      if (p.t !== 'plot' && p.t !== 'sc_plan') inc(this.s.inv, p.t);
      if (p.t === 'trough' && p.f > 0) inc(this.s.goods, 'hay', Math.floor(p.f / 2));
      if (p.i && GOODS[p.i.k]) inc(this.s.goods, p.i.k + (p.i.m ? '*' : ''));
      for (const a of this.s.ani) if (a.rope && a.rope.x === x + 0.5 && a.rope.z === z + 0.5) a.rope = null;
      this.tc(x, z);
      this.tx('s', 'a');
      return;
    }
    const b = this.s.bld.find((q) => BL.inside(q, x + 0.5, z + 0.5, 0));
    if (!b) return;
    if (b.s >= 4) {
      return; // gotowy budynek burzy się w jego oknie (burzenie.js)
    }
    for (let i = 0; i <= b.s; i++) for (const [m, n] of Object.entries(i < b.s ? BUILDS[b.t].need[i] : b.m)) inc(this.s.mat, m, n);
    inc(this.s.plans, b.t);
    this.s.bld.splice(this.s.bld.indexOf(b), 1);
    this.tx('b', 's');
  }
  c_site(pl, t, x, z, r) {
    if (!BUILDS[t] || !(this.s.plans[t] > 0) || !this.okSite(t, x, z, r)) return;
    inc(this.s.plans, t, -1);
    const [w, d] = BL.size(t, r);
    for (let i = 0; i < w; i++)
      for (let j = 0; j < d; j++) {
        // grządki i ścierń pod budynkiem znikają, ułożona ścieżka wraca do torby
        const p = this.at(x + i, z + j);
        if (p && PATHS[p.t]) inc(this.s.inv, p.t);
        if (this.C.delete(key(x + i, z + j))) this.tc(x + i, z + j);
      }
    if (this.s.rz) this.s.rz = this.s.rz.filter((q) => !(q[0] === t && q[1] === x && q[2] === z));
    this.s.bld.push({ i: this.s.nid++, t, x, z, r: r & 3, s: 0, m: {}, w: 0, ...(this.cf ? { f: this.cf } : {}) });
    inc(this.st, 'site');
    this.saveT = 99;
    this.tx('b', 's');
    if (this.fast(pl)) return this.ready(this.s.bld.at(-1));
    this.say('toast', _t`Plac pod ${BUILDS[t].n.toLowerCase()} wytyczony. Donieś materiały.`);
  }
  lack(b) {
    const o = {};
    const N = b.up ? upNeed(b.t, lvl(b)) : BUILDS[b.t].need[b.s] || {},
      M = b.up ? b.up.m : b.m;
    for (const [m, n] of Object.entries(N)) if ((M[m] || 0) < n) o[m] = n - (M[m] || 0);
    return o;
  }
  c_deliver(pl, i) {
    const b = this.s.bld.find((q) => q.i === i);
    if (!b || (b.s >= 4 && !b.up)) return;
    if (this.fast(pl)) {
      if (b.up) this.grown(b);
      else this.ready(b);
      return this.tx('b', 's');
    }
    const M = b.up ? b.up.m : b.m;
    let c = b.up ? 30 : 8;
    for (const [m, n] of Object.entries(this.lack(b))) {
      const q = c > 0 ? this.takeMat(b, m, Math.min(n, c)) : 0;
      if (q > 0) {
        inc(M, m, q);
        c -= q;
        const [x, z] = BL.centre(b);
        this.say('pop', x, 1.4, z, `${q} ${MATS[m].n}`);
      }
    }
    this.tx('b', 's');
  }
  c_work(pl, i) {
    const b = this.s.bld.find((q) => q.i === i);
    if (!b || (b.s >= 4 && !b.up) || Object.keys(this.lack(b)).length) return;
    if (b.up) {
      b.up.w += 1 / (BUILDS[b.t].work * (lvl(b) > 1 ? 6 : 4));
      this.say('fx', pl.x + Math.sin(pl.r) * 0.8, 0.6, pl.z + Math.cos(pl.r) * 0.8, 6, '#e8c495', 1.2, 0.09);
      if (b.up.w > 0.99) this.grown(b);
      this.tx('b', 's');
      return;
    }
    b.w += 1 / BUILDS[b.t].work;
    const [x, z] = BL.centre(b);
    this.say('fx', pl.x + Math.sin(pl.r) * 0.8, 0.6, pl.z + Math.cos(pl.r) * 0.8, 6, '#e8c495', 1.2, 0.09);
    if (b.w > 0.99) {
      b.s++;
      b.w = 0;
      b.m = {};
      this.saveT = 99; // ważna rzecz: zapis od razu, bez czekania na kolejkę
      this.say('fx', x, 1, z, 14, '#efe6d3', 3, 0.22);
      if (b.s >= 4) {
        this.ready(b);
      } else this.say('pop', x, 2, z, _t`${STAGES[b.s - 1]} gotowe`);
    }
    this.tx('b', 's');
  }
  // prezent na start dzikiej wyspy; dostają go też wyspy założone, zanim był
  gift() {
    const S = this.s;
    if (S.k3) return;
    const l = HENS.map((t) => ({ t, n: 1, d: randomDna(t.split(':')[1]) }));
    if (S.order) S.order.push(...l);
    else {
      const free = SPOTS.map((_, i) => i).filter((i) => !S.pal.some((p) => p.i === i));
      if (free.length < l.length) return;
      l.forEach((p, j) => S.pal.push({ ...p, i: free[j] }));
    }
    S.k3 = 1;
  }
  ready(b) {
    b.s = 4;
    b.w = 0;
    b.m = {};
    this.saveT = 99;
    inc(this.st, 'built');
    this.say('toast', _t`${BUILDS[b.t].n}: gotowe!${b.t === 'studnia' || b.t === 'silo' ? '' : _t(' Można wejść.')}`);
    this.C.forEach((p, k) => {
      const [u, v] = un(k);
      if (BL.inside(b, u + 0.5, v + 0.5, 0)) {
        this.C.delete(k);
        this.tc(u, v);
      }
    });
    this.tx('b', 's');
  }
  // klucz testowy: gospodarz buduje bez materiałów i czekania
  fast(pl) {
    return odRazu() && pl.id === this.myId;
  }
  c_buy(pl, id) {
    const L = LANDS.find((q) => q.id === id);
    if (!L || this.s.own.includes(id) || !this.canBuy(L)) return;
    const c = this.landPrice();
    if (this.s.coins < c) {
      this.say('to', pl.id, _t`Nowa ziemia kosztuje ${c}. Brakuje ${c - this.s.coins} monet.`);
      return;
    }
    this.s.coins -= c;
    (this.s.lt ||= {})[id] = this.drawLand();
    this.s.own.push(id);
    this.saveT = 99;
    this.tx('s');
    this.say('rise', id, this.s.lt[id]);
  }
  // pierwsza działka za grosze, każda następna droższa, ale coraz wolniej (logarytm)
  landPrice() {
    return 10 + Math.round((300 * Math.log(1 + this.s.own.length)) / 5) * 5;
  }
  // rodzaj ziemi okazuje się dopiero po zakupie; najczęściej łąka albo las, a to, co już masz, trafia się rzadziej
  drawLand() {
    const own = this.s.own.map((q) => this.landType(q)),
      l = Object.entries(LANDW).map(([t, w]) => [t, w * 0.6 ** own.filter((q) => q === t).length]);
    let k = R() * l.reduce((s, e) => s + e[1], 0);
    for (const [t, w] of l) if ((k -= w) <= 0) return t;
    return 'meadow';
  }
  // starsze zapisy nie mają wylosowanych rodzajów: tam rodzaj wynika z miejsca
  landType(id) {
    return (this.s.lt && this.s.lt[id]) || id;
  }
  c_order(pl, list) {
    if (!this.canOrder || !Array.isArray(list)) return;
    let c = 0;
    const box = [],
      out = [];
    for (const [id, n] of list) {
      const d = SHOP[id],
        q = Math.min(20, n | 0);
      if (!d || q < 1) continue;
      c += d.price * q;
      if (d.small) box.push([id, d.pack * q]);
      else
        for (let i = 0; i < q; i++) {
          const [t, k] = id.split(':');
          out.push({ t: id, n: d.pack, ...(t === 'A' ? { d: randomDna(k) } : {}) });
        }
    }
    if (box.length) out.unshift({ t: 'box', l: box });
    if (this.cf) for (const p of out) p.f = this.cf;
    if (!out.length || c > this.s.coins || out.length > this.spots().length) return;
    this.s.coins -= c;
    inc(this.st, 'ord');
    this.s.order = out;
    const S = this.ship;
    if (S.st === 'away') {
      S.st = 'in';
      S.t = 0;
      S.q = out;
      this.load();
    } else S.next = out;
    this.tx('s', 'h');
    this.say('toast', _t('Zamówienie przyjęte. Statek już płynie.'));
  }
  c_craft(pl, t) {
    const c = TOOLS[t] && TOOLS[t].craft;
    if (!c || Object.entries(c).some(([m, n]) => (this.s.mat[m] || 0) < n)) return;
    for (const [m, n] of Object.entries(c)) inc(this.s.mat, m, -n);
    inc(this.s.tools, t);
    inc(this.st, 'craft');
    this.tx('s');
    this.say('to', pl.id, _t`${TOOLS[t].n} gotowa do pracy.`);
  }
  c_belt(pl, x, z, k) {
    const p = this.find(x, z, 'belt');
    if (!p || p.i || !(this.s.goods[k] > 0)) return;
    inc(this.s.goods, k, -1);
    p.i = { k: k.replace('*', ''), m: k.endsWith('*') ? 1 : 0 };
    p.p = 0.5;
    p.f = p.r;
    this.tc(x, z);
    this.tx('s');
  }
  canBuy(L) {
    return !this.dockAt(L.x, L.z) && !!(!L.need || L.need.some((n) => this.s.own.includes(n)));
  }
}
