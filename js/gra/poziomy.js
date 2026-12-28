// Poziomy budynków: rozbudowa za duże ilości materiałów, niszczenie przez pogodę, naprawy i to, co z tego wynika.
// b.lv: poziom 1–3 (brak = 1), b.du: stan 0..1 (brak = 1), b.up: trwająca rozbudowa { m: materiały, w: praca }, b.fx: ułamki kosztu naprawy.
// Metody trafiają do klasy Game (patrz game.js).
import { BUILDS, MATS } from '../dane/data.js';
import * as BL from '../grafika/buildings.js';
import { clamp } from '../grafika/engine.js';
import { FL, inc } from './wspolne.js';
import { spoilDays } from './worki.js';
import { DAY } from './time.js';
import { _t } from '../jezyk/t.js';

export const TOP = 3,
  LEAK = 0.75, // poniżej tego stanu przecieka
  OPEN = 0.5, // poniżej: w środku jest jak na dworze
  DEAD = 0.25; // poniżej: do niczego się nie nadaje, dopóki go nie naprawisz
const MULT = [0, 4, 10], // ile razy materiały pierwszej budowy kosztuje wejście na poziom 2 i 3
  FIXC = 0.15, // pełny remont kosztuje taką część wszystkich włożonych materiałów
  STEP = 0.1, // tyle stanu wraca za jednym razem
  LIST = {
    store: [6, 8, 10], // ile worków w stosie
    silo: [2000, 5000, 10000],
    coop: [10, 17, 25],
    barn: [8, 14, 20],
    stable: [6, 10, 15],
    green: [4, 5, 6],
    lab: [15, 10, 6],
    shed: [3, 5, 8],
    workshop: [2, 3, 4],
  };
export const lvl = (b) => b.lv || 1;
export const cond = (b) => b.du ?? 1;
export const perk = (t, lv) => (LIST[t] ? LIST[t][lv - 1] : 0);
export const canGrow = (t) => !!LIST[t];
export const TAKESV = { barn: 1, stable: 1, store: 1, green: 1 }; // od drugiego poziomu wjadą tu maszyny
const base = (t) => {
  const o = {};
  for (const e of BUILDS[t].need) for (const m in e) o[m] = (o[m] || 0) + e[m];
  return o;
};
const times = (o, k) => Object.fromEntries(Object.entries(o).map(([m, n]) => [m, Math.round(n * k)]));
export const upNeed = (t, lv) => times(base(t), MULT[lv]); // koszt wejścia z poziomu lv na następny
export const worthAll = (b) => times(base(b.t), lvl(b) > 2 ? 15 : lvl(b) > 1 ? 5 : 1);

export class Levels {
  // jak dobrze budynek działa: 1 w dobrym stanie, w miarę niszczenia coraz mniej
  eff(b) {
    return 0.4 + 0.6 * clamp((cond(b) - DEAD) / (LEAK - DEAD));
  }
  works(b) {
    return cond(b) >= DEAD;
  }
  // budynek, który naprawdę chroni to miejsce przed pogodą
  roofAt(x, z) {
    const b = this.bAt(x, z);
    return b && b.s >= 4 && b.t !== 'arena' && b.t !== 'studnia' && cond(b) > OPEN ? b : null;
  }
  // jak mocno kapie w środku: zależy od ulewy i od tego, jak bardzo dach jest dziurawy
  leak(b) {
    return b ? this.wx.rain * clamp((LEAK - cond(b)) / (LEAK - OPEN)) : 0;
  }
  // ile deszczu dociera do tego miejsca, od 0 do 1
  wetAt(x, z) {
    const b = this.roofAt(x, z);
    return b ? this.leak(b) : this.wx.rain;
  }
  /* ---------- niszczenie ---------- */
  simWear(dt) {
    if ((this.wrT = (this.wrT || 0) + dt) < 5) return;
    const days = this.wrT / DAY,
      w = this.wx;
    this.wrT = 0;
    let ch = 0;
    for (const b of this.s.bld) {
      if (b.s < 4) continue;
      const d0 = cond(b);
      if (lvl(b) > 1 && canGrow(b.t)) {
        // proste budynki pierwszego poziomu się nie sypią; trzeci poziom jest solidniejszy od drugiego
        const d = Math.max(0.1, d0 - days * (0.02 + 0.2 * w.rain + 0.16 * w.snow) * (lvl(b) > 2 ? 0.65 : 1));
        b.du = +d.toFixed(5);
        if (FL(d * 100) !== FL(d0 * 100)) ch = 1;
        for (const [q, t] of [
          [LEAK, _t('przecieka dach. W deszczu moknie wszystko w środku')],
          [OPEN, _t('dziury w ścianach i dachu. W środku jest jak na dworze')],
          [DEAD, _t('nadaje się tylko do remontu')],
        ])
          if (d0 >= q && d < q && (b.f || null) === null) this.say('toast', _t`${BUILDS[b.t].n}: ${t}. Napraw go młotkiem przy ścianie.`);
      }
      this.rotIn(b, days);
    }
    if (ch) this.tx('b');
  }
  rotIn(b, days) {
    // zapasy w dziurawym magazynie i silosie tracą klasę
    const T = b.st;
    if (!T || !T.goods || cond(b) >= LEAK) return;
    const k = cond(b) > OPEN ? this.leak(b) * 0.6 : 0.6 + this.wx.rain;
    if (k <= 0) return;
    T.gq ||= {};
    for (const g in T.goods) {
      const L = spoilDays('goods', g);
      if (L) T.gq[g] = +Math.max(0.05, (T.gq[g] ?? 0.5) - (days * k) / (L * 1.5)).toFixed(4);
    }
  }
  /* ---------- materiały z torby i z ładunków stojących przy budynku ---------- */
  matLoads(b) {
    return this.s.bags.filter((q) => {
      if (!q.l || (q.f || null) !== (b.f || null) || (q.on && q.on[0] === 'p')) return false;
      const [x, z] = this.where(q);
      return BL.inside(b, x, z, -3.5);
    });
  }
  matNear(b) {
    const o = { ...(this.cf === (b.f || null) ? this.s.mat : this.v.mat) };
    for (const q of this.matLoads(b)) for (const [t, k, n] of q.l) if (t === 'mat') o[k] = (o[k] || 0) + n;
    return o;
  }
  // zdejmuje do n sztuk: najpierw z palet i worków obok, potem z torby
  takeMat(b, k, n) {
    let got = 0;
    for (const q of this.matLoads(b)) {
      const e = q.l.find((w) => w[0] === 'mat' && w[1] === k);
      if (!e || got >= n) continue;
      const m = Math.min(e[2], n - got);
      e[2] -= m;
      got += m;
      if (e[2] <= 0) q.l.splice(q.l.indexOf(e), 1);
      this.trimLoad(q);
      this.tx('g');
    }
    const m = Math.min(n - got, this.s.mat[k] || 0);
    if (m > 0) inc(this.s.mat, k, -m);
    return got + Math.max(0, m);
  }
  // ile sztuk daje jedna robota w warsztacie tej wyspy
  shopLv() {
    const f = this.cf !== undefined && this.cf !== null ? this.cf : this.here;
    return this.s.bld.reduce(
      (n, b) =>
        b.t === 'workshop' && b.s >= 4 && this.works(b) && (b.f || null) === (f || null) ? Math.max(n, perk('workshop', lvl(b))) : n,
      2,
    );
  }
  /* ---------- rozbudowa ---------- */
  c_upg(pl, i) {
    const b = this.s.bld.find((q) => q.i === i);
    if (b && b.s >= 4 && this.fast(pl) && canGrow(b.t) && lvl(b) < TOP) {
      this.grown(b);
      return this.tx('b', 's');
    }
    if (!b || b.s < 4 || b.up || !canGrow(b.t) || lvl(b) >= TOP) return;
    if (cond(b) < LEAK) return this.say('to', pl.id, _t('Najpierw napraw budynek, potem go rozbudujesz.'));
    b.up = { m: {}, w: 0 };
    this.saveT = 99;
    this.tx('b');
    this.say(
      'toast',
      _t`${BUILDS[b.t].n}: zaczynamy rozbudowę do poziomu ${lvl(b) + 1}. Donieś ${Object.entries(upNeed(b.t, lvl(b)))
        .map(([m, n]) => `${MATS[m].n} ${n}`)
        .join(', ')}. Najszybciej z palet ustawionych przy ścianie.`,
    );
  }
  grown(b) {
    b.lv = lvl(b) + 1;
    b.up = null;
    b.du = 1;
    b.fx = null;
    this.saveT = 99;
    inc(this.st, 'grown');
    const [x, z] = BL.centre(b);
    this.say('fx', x, 1.4, z, 14, '#f2b92c', 3, 0.2);
    this.say(
      'toast',
      _t`${BUILDS[b.t].n}: poziom ${b.lv} gotowy!${b.lv === 2 && TAKESV[b.t] ? _t(' Wrota są szerokie, więc wjedziesz tu maszyną.') : ''}`,
    );
  }
  /* ---------- naprawa ---------- */
  fixCost(b) {
    // materiały na pełny remont z obecnego stanu
    const o = times(worthAll(b), FIXC * (1 - cond(b)));
    for (const m in o) if (!o[m]) delete o[m];
    return o;
  }
  c_fix(pl, i) {
    const b = this.s.bld.find((q) => q.i === i);
    if (!b || b.s < 4 || cond(b) > 0.985) return;
    if (this.fast(pl)) {
      b.du = 1;
      return this.tx('b');
    }
    const up = Math.min(STEP, 1 - cond(b)),
      F = (b.fx ||= {}),
      all = worthAll(b),
      have = this.matNear(b);
    for (const m in all)
      if (FL((F[m] || 0) + all[m] * FIXC * up) > (have[m] || 0))
        return this.say('to', pl.id, _t`Do naprawy brakuje: ${MATS[m].n}. Weź trochę do torby albo postaw paletę obok.`);
    for (const m in all) {
      F[m] = +((F[m] || 0) + all[m] * FIXC * up).toFixed(3);
      const n = FL(F[m]);
      if (n > 0) F[m] = +(F[m] - this.takeMat(b, m, n)).toFixed(3);
    }
    b.du = Math.min(1, +(cond(b) + up).toFixed(4));
    inc(this.st, 'fix');
    this.tx('b', 's');
    this.say('fx', pl.x + Math.sin(pl.r) * 0.8, 0.6, pl.z + Math.cos(pl.r) * 0.8, 6, '#e8c495', 1.2, 0.09);
    this.say('pop', pl.x, 1.8, pl.z, _t`stan ${Math.round(b.du * 100)}%`);
  }
  /* ---------- podpowiedzi ---------- */
  scanHouse(c, b, px, pz) {
    // przy ścianie: rozbudowa albo naprawa; przed wejściem: okno budynku
    const [w, d] = BL.size(b.t, b.r),
      x = clamp(px, b.x, b.x + w),
      z = clamp(pz, b.z, b.z + d),
      D = cond(b);
    let w1 = null,
      bias = 0.05;
    if (b.up) {
      const L = this.lack(b),
        have = this.matNear(b),
        ls = Object.entries(L)
          .map(([q, n]) => `${MATS[q].n} ${n}`)
          .join(', '),
        k = _t('poziom ') + (lvl(b) + 1);
      bias = -0.1;
      w1 = !ls
        ? this.mk('build', _t('Rozbuduj'), ['work', b.i], { sub: `${k}, ${Math.round(b.up.w * 100)}%` })
        : Object.keys(L).some((q) => have[q] > 0)
          ? this.mk('deliver', _t('Donieś'), ['deliver', b.i], { sub: ls })
          : {
              label: _t('Donieś'),
              sub: _t('brak: ') + ls,
              miss: _t`Do rozbudowy brakuje: ${ls}. Postaw paletę z materiałem przy ścianie.`,
              time: 1,
            };
    } else if (D < 0.985) {
      if (D >= LEAK) bias = -0.45;
      w1 = this.mk('build', _t('Napraw'), ['fix', b.i], { sub: _t`${BUILDS[b.t].n.toLowerCase()}, stan ${Math.round(D * 100)}%` });
    }
    if (w1) c(x, z, bias, w1);
    const urgent = w1 && (b.up || D < LEAK) ? w1 : null;
    if (canGrow(b.t) && b.t !== 'store') {
      const [X, Z] = BL.toWorld(b, b.t === 'silo' ? 0.7 : 0, d0(b) + 0.9);
      c(X, Z, b.t === 'silo' ? -0.3 : 0.1, this.houseAct(b), 0.45, urgent);
    }
    return urgent; // druga czynność przy wejściu
  }
  houseAct(b) {
    return { label: BUILDS[b.t].n, sub: _t`poziom ${lvl(b)}`, time: 0, run: () => this.app.open('bud', b.i), once: 1 };
  }
}
const d0 = (b) => BL.DEF[b.t].d / 2;
