// Przetwórstwo: stanowiska, przy których z plonów robi się mąkę, sok, ser, chleb i resztę.
// Na kratce stanowiska: rk przepis, bn porcje w środku, pr postęp 0..1, rd gotowe sztuki, rq ich klasa.
// Metody trafiają do klasy Game (patrz game.js).
import { GOODS } from '../dane/data.js';
import { PARTS } from '../dane/parts.js';
import { RECIPES, STATIONS, AUTO1, FOOD } from '../dane/przepisy.js';
import { ACT } from '../grafika/ruchy.js';
import { moving } from '../grafika/stanowiska.js';
import { clamp } from '../grafika/engine.js';
import { DIR, FL, R, inc } from './wspolne.js';
import { _t } from '../jezyk/t.js';

const AUTOW = 0.7, // silnik na prąd robi porcję trochę wolniej niż ręce
  HOLD = 14; // tyle surowca mieści elektryczna przetwórnia
export const canMake = (goods, k) => Math.min(...Object.entries(RECIPES[k].i).map(([g, n]) => FL((goods[g] || 0) / n)));

export class Cooking {
  station(x, z) {
    const p = this.at(x, z);
    return p && STATIONS[p.t] ? p : null;
  }
  // wsypuje składniki na n porcji
  c_brew(pl, x, z, k, n) {
    const p = this.station(x, z),
      r = Object.hasOwn(RECIPES, k) && RECIPES[k];
    if (!p || !r || r.st !== p.t || Math.hypot(pl.x - x - 0.5, pl.z - z - 0.5) > 4) return;
    const S = STATIONS[p.t];
    if ((p.bn > 0 || p.rd > 0) && (p.rk !== k || S.wait)) return this.say('to', pl.id, _t('Najpierw wyjmij to, co jest w środku.'));
    n = Math.min(FL(+n) || 0, S.cap - (p.bn || 0), canMake(this.s.goods, k));
    if (!(n > 0)) return;
    if (S.wood && !((this.s.mat.wood || 0) >= S.wood)) return this.say('to', pl.id, _t('Do pieca potrzeba kawałka drewna na opał.'));
    if (S.wood) inc(this.s.mat, 'wood', -S.wood);
    // klasa wyrobu to średnia klasa składników, a dobry przepis z kilku rzeczy trochę ją podnosi
    const l = Object.entries(r.i),
      m = l.reduce((s, e) => s + e[1], 0),
      q = l.reduce((s, [g, c]) => s + (this.s.gq[g] ?? 0.5) * c, 0) / m + (l.length - 1) * 0.02,
      was = p.bn || 0;
    for (const [g, c] of l) inc(this.s.goods, g, -c * n);
    p.rq = +clamp(((p.rq ?? q) * was + q * n) / (was + n), 0.05, 1).toFixed(3);
    p.rk = k;
    p.bn = was + n;
    p.rd = p.rd || 0;
    if (!was) p.pr = 0;
    this.tc(x, z);
    this.tx('s');
    this.say('fx', x + 0.5, 0.9, z + 0.5, 6, GOODS[l[0][0]].c, 0.9, 0.09);
  }
  // jedna porcja zrobiona ręcznie; po ostatniej wyrób od razu trafia do torby
  c_crank(pl, x, z) {
    const p = this.station(x, z);
    if (!p || !(p.bn > 0) || STATIONS[p.t].wait) return;
    this.batch(p, x, z, 1);
    if (!p.bn) this.c_fetch(pl, x, z);
    else this.say('pop', x + 0.5, 1.5, z + 0.5, '+' + RECIPES[p.rk].n);
  }
  batch(p, x, z, n) {
    p.bn -= n;
    p.pr = 0;
    p.rd = (p.rd || 0) + n * RECIPES[p.rk].n;
    this.tc(x, z);
  }
  c_fetch(pl, x, z) {
    const p = this.station(x, z);
    if (!p || !(p.rd > 0)) return;
    const n = p.rd,
      k = p.rk;
    this.gain(k, n, p.rq ?? 0.5);
    inc(this.st, 'made', n);
    inc(this.st, 'mk_' + k, n);
    p.rd = 0;
    if (!p.bn) p.rk = null;
    this.tc(x, z);
    this.tx('s');
    this.say('pop', x + 0.5, 1.6, z + 0.5, `+${n} ${GOODS[k].n}`);
  }
  // zmiana zdania: składniki wracają do torby
  c_unbrew(pl, x, z) {
    const p = this.station(x, z);
    if (!p || !(p.bn > 0)) return;
    for (const [g, c] of Object.entries(RECIPES[p.rk].i)) this.gain(g, c * p.bn, p.rq ?? 0.5);
    p.bn = p.pr = 0;
    if (!p.rd) p.rk = null;
    this.tc(x, z);
    this.tx('s');
  }
  // stanowiska da się też zrobić w warsztacie
  c_mkst(pl, t) {
    const d = STATIONS[t] && PARTS[t];
    if (!d) return;
    for (const m in d.craft) if ((this.s.mat[m] || 0) < d.craft[m]) return;
    for (const m in d.craft) inc(this.s.mat, m, -d.craft[m]);
    inc(this.s.inv, t);
    this.tx('s');
    this.say('to', pl.id, _t`${d.n}: gotowe. Postaw je przyciskiem Buduj.`);
  }
  /* ---------- przyciski przy stanowisku ---------- */
  scanStation(c, p, x, z, X, Z) {
    const S = STATIONS[p.t],
      open = { label: PARTS[p.t].n, sub: _t('wybierz przepis'), time: 0, run: () => this.app.open('prz', [x, z]), once: 1 },
      get = p.rd > 0 && { label: _t('Odbierz'), sub: `${GOODS[p.rk].n} ${p.rd}`, time: 0.7, act: ACT.lift, cmd: ['fetch', x, z], once: 1 };
    if (p.bn > 0 && S.wait) c(X, Z, 0.15, { ...open, label: S.job, sub: _t`${GOODS[p.rk].n}, ${FL((p.pr || 0) * 100)}%` }, 0.2);
    else if (p.bn > 0) {
      const r = RECIPES[p.rk];
      c(
        X,
        Z,
        0.3,
        { label: S.job, sub: _t`${GOODS[p.rk].n}, zostało ${p.bn}`, time: r.w, act: S.act, cmd: ['crank', x, z], go: 1 },
        0.2,
        get || { ...open, label: _t('Przepisy'), sub: '' },
        get ? { ...open, label: _t('Przepisy'), sub: '' } : null,
      );
    } else if (get) c(X, Z, 0.35, get, 0.2, open);
    else c(X, Z, 0.15, open, 0.2);
  }
  // po wybraniu przepisu: wsypuje i przy ręcznych stanowiskach od razu zabiera się do pracy
  brewNow(x, z, k, n) {
    const p = this.station(x, z),
      S = p && STATIONS[p.t];
    if (!S) return;
    if (this.job) this.stop();
    this.me.G.rotation.y = this.look = Math.atan2(x + 0.5 - this.me.G.position.x, z + 0.5 - this.me.G.position.z);
    this.begin({
      x: x + 0.5,
      z: z + 0.5,
      label: S.put || _t('Wsyp'),
      sub: GOODS[k].n,
      time: S.wood ? 1.8 : 0.9,
      act: S.wood ? ACT.bake : ACT.toss,
      cmd: ['brew', x, z, k, n],
      once: 1,
      go: 1,
    });
  }
  /* ---------- co się dzieje samo ---------- */
  spawnStation(q) {
    const { p, O } = q,
      S = STATIONS[p.t],
      move = moving(p.t, O),
      fx = this.app.fx;
    O.rotation.y = (p.r * Math.PI) / 2;
    q.tick = (dt, t, on) => {
      const r = p.bn > 0 && RECIPES[p.rk];
      let k = 0;
      if (!S.wait) {
        // korba kręci się, gdy ktoś przy niej stoi i pracuje
        for (const h of this.people) if (h.act === S.act && Math.hypot(h.G.position.x - q.x - 0.5, h.G.position.z - q.z - 0.5) < 1.9) k = 1;
        if (r && on) k = Math.max(k, 0.4 + 0.6 * q.u);
      }
      move(dt, k, !!r && !!S.wood);
      if (!r) return;
      if (S.wait || on) {
        const T = S.wait ? r.t : r.w / AUTOW / q.u;
        p.pr = Math.min(0.999, (p.pr || 0) + dt / T);
        if (p.pr >= 0.999 && this.auth) this.batch(p, q.x, q.z, S.wait ? p.bn : 1);
      }
      if (S.wood && R() < dt * 7) {
        const a = (p.r * Math.PI) / 2;
        fx.add(q.x + 0.5 - Math.sin(a) * 0.18, 1.38, q.z + 0.5 - Math.cos(a) * 0.18, 0.12, 0.65, 0.04, '#e4e0da', 1.9, 0.12, -0.05, 1.9);
      }
      if (p.t === 'beczka' && R() < dt * 1.3)
        fx.add(q.x + 0.35 + R() * 0.3, 0.9, q.z + 0.35 + R() * 0.3, 0, 0.35, 0, '#f2f7e2', 0.9, 0.07, -0.02, 0.5);
      if (p.t === 'zarna' && k && R() < dt * 9)
        fx.add(
          q.x + 0.5 + Math.sin((p.r * Math.PI) / 2) * 0.3,
          0.52,
          q.z + 0.5 + Math.cos((p.r * Math.PI) / 2) * 0.3,
          (R() - 0.5) * 0.4,
          0.2,
          (R() - 0.5) * 0.4,
          '#fbf6ea',
          0.8,
          0.07,
          0.5,
          0.8,
        );
      if (p.t === 'prasa' && k && R() < dt * 9) {
        const a = (p.r * Math.PI) / 2;
        fx.add(q.x + 0.5 + Math.sin(a) * 0.42, 0.24, q.z + 0.5 + Math.cos(a) * 0.42, 0, -0.1, 0, GOODS[p.rk].c, 0.35, 0.05, 5);
      }
    };
  }
  /* ---------- elektryczna przetwórnia na taśmie ---------- */
  millLoad(p) {
    return (p.q || []).length;
  }
  millTakes(p, k) {
    // z jednego rodzaju najwyżej dwie porcje na zapas, żeby inne towary z taśmy nie utknęły
    const l = p.q || [];
    if (l.length >= HOLD) return false;
    if (k === undefined) return true;
    const r = RECIPES[AUTO1[k]];
    return l.filter((e) => e.k === k).length < (r ? r.i[k] * 2 : 2);
  }
  // składnik, którego jest już dość na porcję; towar bez przepisu idzie na zwykły przetwór
  millNext(p) {
    for (const e of p.q || []) {
      const r = RECIPES[AUTO1[e.k]];
      if (!r) return { k: e.k, need: 1, out: { k: e.k, m: 1 }, n: 1 };
      if (p.q.filter((w) => w.k === e.k).length >= r.i[e.k]) return { k: e.k, need: r.i[e.k], out: { k: AUTO1[e.k], m: 0 }, n: r.n };
    }
    return null;
  }
  millTick(q, dt, on) {
    const p = q.p;
    p.q ||= [];
    if (on && !p.out) {
      const j = this.millNext(p);
      if (j) {
        q.k += dt * q.u;
        if (R() < dt * 6) this.app.fx.add(q.x + 0.76, 1.55, q.z + 0.3, 0.1, 0.6, 0, '#f3f0ec', 1.4, 0.1, -0.05, 1.8);
        if (q.k > 1.2 + j.need) {
          q.k = 0;
          for (let i = 0; i < j.need; i++)
            p.q.splice(
              p.q.findIndex((e) => e.k === j.k),
              1,
            );
          p.out = j.out;
          p.ox = j.n - 1;
        }
      }
    }
    if (p.out && this.give(q.x + DIR[p.r][0], q.z + DIR[p.r][1], { ...p.out }, p.r)) {
      if (p.ox > 0) p.ox--;
      else p.out = null;
    }
  }
  /* ---------- napisy nad gotowym towarem ---------- */
  ready1(dt) {
    if ((this.rdT = (this.rdT || 0) - dt) > 0) return;
    this.rdT = 0.5;
    const l = [];
    for (const q of this.live) {
      const p = q.p;
      if (STATIONS[p.t] && p.rd > 0 && !p.bn) l.push([q.x + 0.5, q.z + 0.5, `${GOODS[p.rk].n} ${p.rd}`]);
    }
    const k = l.join();
    if (k === this.rdK) return;
    this.rdK = k;
    this.done1 = l;
    this.app.relabel && this.app.relabel();
  }
  /* ---------- jedzenie ---------- */
  fed(k) {
    const f = FOOD[k];
    if (!f) return;
    this.mood = Math.min(this.t + 900, Math.max(this.t, this.mood || 0) + f.s);
    this.eatT = this.t + 1.7;
    if (!this.job) this.me.setTool('G:' + k);
    this.app.toast(
      _t`${GOODS[k].n[0].toUpperCase() + GOODS[k].n.slice(1)}: przez ${Math.round((this.mood - this.t) / 60)} min pracujesz i chodzisz szybciej.`,
    );
  }
  eatEnd() {
    if (this.eatT && this.eatT < this.t) {
      this.eatT = 0;
      if (!this.job) this.me.setTool(this.lure ? 'G:' + this.lure : null);
    }
  }
}
export const needText = (r, goods) => Object.entries(r.i).map(([g, n]) => _t`${GOODS[g].n} ${goods[g] || 0} z ${n}`);
