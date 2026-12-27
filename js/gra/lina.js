// Prowadzenie zwierząt: ile utrzymasz w ręce, siodła i przypinanie do wierzchowca albo wołu.
// a.rope to jedno z: { p: gracz } lina w ręce, { h: numer zwierzęcia } przypięte do siodła, { x, z } przywiązane do słupka.
import { aniName } from '../dane/data.js';
import { gear, look } from '../genetyka/genes.js';
import { inc, small } from './wspolne.js';
import { _t } from '../jezyk/t.js';

export const HAND = 3; // tyle utrzymasz w ręce: krowa albo koń to 3, kucyk, alpaka i świnia 2, owca i koza 1
const UNIT = { sheep: 1, goat: 1, pig: 2, alpaca: 2, pony: 2, cow: 3, cowred: 3, horse: 3 },
  PULL = { horse: 1, cow: 1.15, cowred: 1.15, pony: 0.6, alpaca: 0.5 }; // kto może nosić siodło i jak mocno ciągnie
export const unit = (a) => (a.ag !== undefined ? 1 : UNIT[a.k] || 1);

export class Leading {
  // kto prowadzi to zwierzę: przez linę w ręce, przez siodło albo dlatego, że na nim siedzi
  boss(a, n = 0) {
    if (!a || n > 3) return null;
    if (a.ride) return a.ride;
    if (a.rope && a.rope.p) return a.rope.p;
    if (a.rope && a.rope.h) return this.boss(this.ani(a.rope.h), n + 1);
    return a.fo || null;
  }
  inHand(id) {
    return this.s.ani.filter((a) => a.rope && a.rope.p === id);
  }
  hitched(i) {
    return this.s.ani.filter((a) => a.rope && a.rope.h === i);
  }
  handFull(id, a) {
    return this.inHand(id).reduce((s, q) => s + unit(q), 0) + unit(a) > HAND;
  }
  canSaddle(a) {
    return !!PULL[a.k] && !a.wild && !a.fr && a.ag === undefined;
  }
  pull(a) {
    // ile uciągnie: gatunek, siła z genów i rodzaj siodła
    if (!a.sd || !PULL[a.k]) return 0;
    const p = gear(look(a.k, a.d)).pow;
    return Math.max(1, Math.round((a.sd > 1 ? 5 + 7 * p : 3 + 3 * p) * PULL[a.k]));
  }
  pulled(a) {
    return this.hitched(a.i).reduce((s, q) => s + unit(q), 0);
  }
  roomFor(l, id) {
    // co z tego, co trzymam, zmieści się jeszcze przy siodle
    let free = this.pull(l) - this.pulled(l);
    return this.inHand(id)
      .filter((a) => a !== l && !this.hitched(a.i).length)
      .filter((a) => {
        if (unit(a) > free) return false;
        free -= unit(a);
        return true;
      });
  }
  towSlow(h) {
    // obciążony wierzchowiec idzie wolniej, a na maruderów trzeba poczekać
    const l = this.hitched(h.i);
    if (!l.length) return 1;
    const g = this.AV.get(h.i)?.G.position || h;
    let far = 0;
    for (const a of l) {
      const q = this.AV.get(a.i)?.G.position || a;
      far = Math.max(far, Math.hypot(q.x - g.x, q.z - g.z));
    }
    return (1 - 0.35 * Math.min(1, this.pulled(h) / (this.pull(h) || 1))) * (far > 5.5 ? 0.35 : far > 4.2 ? 0.7 : 1);
  }
  c_saddle(pl, i) {
    const a = this.ani(i),
      T = this.s.tools;
    if (!a || !this.canSaddle(a) || Math.hypot(a.x - pl.x, a.z - pl.z) > 3.6) return;
    const k = T.saddle2 > 0 ? 2 : T.saddle > 0 ? 1 : 0;
    if (!k || k <= (a.sd || 0)) return;
    this.unsaddle(a);
    inc(T, k > 1 ? 'saddle2' : 'saddle', -1);
    a.sd = k;
    inc(this.st, 'saddle');
    this.tx('a', 's');
    this.say('to', pl.id, _t`${aniName(a)} ma siodło. Pociągnie na linach: ${this.pull(a)} (krowa i koń to 3, owca 1).`);
  }
  unsaddle(a) {
    if (!a.sd) return;
    inc(this.s.tools, a.sd > 1 ? 'saddle2' : 'saddle');
    delete a.sd;
  }
  c_tack(pl, i) {
    const l = this.ani(i);
    if (!l || !l.sd || l.wild || Math.hypot(l.x - pl.x, l.z - pl.z) > 4.2) return;
    const by = this.boss(l);
    if (by && by !== pl.id) return;
    const g = this.roomFor(l, pl.id);
    for (const a of g) {
      a.rope = { h: i };
      a.mt = 6;
      a.mul = 0;
    }
    if (!g.length) {
      this.say(
        'to',
        pl.id,
        _t`Więcej nie uciągnie: ${this.pulled(l)} z ${this.pull(l)}. Weź mocniejsze zwierzę, lepsze siodło albo drugą osobę.`,
      );
      return;
    }
    inc(this.st, 'hitch', g.length);
    this.tx('a', 's');
    this.say('pop', l.x, 2, l.z, _t`przypięte ${this.pulled(l)} z ${this.pull(l)}`);
  }
  c_untack(pl, i) {
    const l = this.ani(i);
    if (!l || Math.hypot(l.x - pl.x, l.z - pl.z) > 4.2) return;
    for (const a of this.hitched(i)) {
      a.rope = null;
      a.tx = a.x;
      a.tz = a.z;
      a.w = 3;
    }
    this.tx('a');
  }
  // cel, za którym idzie zwierzę na linie: gracz albo zwierzę z siodłem
  leader(a, P) {
    if (a.rope.p) return P.find((q) => q.id === a.rope.p) || null;
    const l = this.ani(a.rope.h);
    if (!l || l.wild || l.held || !l.sd) return null;
    return { id: this.boss(l), x: l.x, z: l.z, r: l.r, v: l.v || 0, l, n: this.hitched(l.i).findIndex((q) => q === a) };
  }
  /* ---------- przyciski ---------- */
  // druga czynność przy własnym dużym zwierzęciu: przypnij, osiodłaj albo odepnij
  tackAct(a) {
    if (!this.canSaddle(a)) return null;
    const T = this.s.tools,
      ex = { ai: a.i, once: 1 },
      hand = this.inHand(this.myId).filter((q) => q !== a);
    if (a.sd && hand.length) {
      const n = this.roomFor(a, this.myId).length;
      return {
        label: _t('Przypnij'),
        sub: _t`siodło ${this.pulled(a)} z ${this.pull(a)}`,
        time: 0.6,
        cmd: ['tack', a.i],
        miss: n ? null : _t('Więcej nie uciągnie. Weź mocniejsze zwierzę, lepsze siodło albo drugą osobę.'),
        ...ex,
      };
    }
    if ((T.saddle2 > 0 && (a.sd || 0) < 2) || (T.saddle > 0 && !a.sd))
      return { label: _t('Osiodłaj'), time: 1.6, cmd: ['saddle', a.i], ...ex };
    if (a.sd && this.hitched(a.i).length)
      return { label: _t('Odepnij'), sub: _t`wszystkie ${this.hitched(a.i).length}`, time: 0.6, cmd: ['untack', a.i], ...ex };
    return null;
  }
  // trzymam coś na linie, a obok stoi zwierzę z siodłem: od razu proponuję przypięcie
  tackNear(m) {
    if (!this.inHand(this.myId).length) return null;
    let b = null,
      bd = 2.7;
    for (const a of this.s.ani) {
      if (!a.sd || a.ride || !this.canSaddle(a)) continue;
      const g = this.AV.get(a.i)?.G.position || a,
        d = Math.hypot(g.x - m.x, g.z - m.z),
        t = d < bd && this.tackAct(a);
      if (t && t.label === _t('Przypnij') && !t.miss) {
        bd = d;
        b = { ...t, x: g.x, z: g.z };
      }
    }
    return b;
  }
  // własny wierzchowiec w zasięgu ręki
  mountNear(m, r = 2.6) {
    let b = null,
      bd = r;
    for (const a of this.s.ani) {
      if (small(a.k) || a.wild || a.ride || a.fr || !this.canRide(a)) continue;
      const g = this.AV.get(a.i)?.G.position || a,
        d = Math.hypot(g.x - m.x, g.z - m.z);
      if (d < bd) {
        bd = d;
        b = a;
      }
    }
    return b;
  }
}
