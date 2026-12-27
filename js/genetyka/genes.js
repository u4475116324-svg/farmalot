// Genetyka zwierząt. Każde zwierzę ma kod: litera wersji i 20 genów po dwa allele (jeden od matki, jeden od ojca), każdy allel to znak 0-9a-z.
// Z kodu powstaje wygląd: kolory, wzór, futro, rozmiar, budowa i nogi. Kod jest krótkim tekstem, więc da się go przesłać i wycenić.
import * as THREE from 'three';
import { ODDS } from './odds.js';
import { _t, DOT } from '../jezyk/t.js';

const V = 'a',
  c36 = (n) => Math.max(0, Math.min(35, Math.round(n))).toString(36),
  d36 = (s, i) => parseInt(s[i], 36) || 0,
  cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  mix = (a, b, t) => a + (b - a) * t;
export const G = {
  h: 0,
  l: 1,
  q: 2,
  m: 3,
  p: 4,
  d: 5,
  c: 6,
  u: 7,
  b: 8,
  f: 9,
  z: 10,
  w: 11,
  g: 12,
  k: 13,
  x: 14,
  y: 15,
  t: 16,
  n: 17,
  e: 18,
  r: 19,
}; // t długość życia, n płodność, e wydajność (mleko, jajka, wełna), r odporność na głód i pragnienie
export const okDna = (d) => typeof d === 'string' && /^a[0-9a-z]{40}$/.test(d);

// wzory: nazwa, dominacja (większa wygrywa, więc rzadkie trzeba odziedziczyć po obojgu), punkty rzadkości
export const PAT = {
  0: [_t('jednolite'), 9, 0],
  1: [_t('łaty'), 8, 0.2],
  2: [_t('cętki'), 4, 2.4],
  3: [_t('rozetki'), 2, 4.2],
  4: [_t('prążki'), 5, 1.8],
  5: [_t('ciemny grzbiet'), 7, 0.8],
  6: [_t('podpalania'), 6, 0.9],
  7: [_t('pas'), 6, 1.2],
  8: [_t('nakrapianie'), 7, 0.7],
  9: [_t('znaczenia'), 5, 1.3],
  10: [_t('żyrafie łaty'), 1, 5],
  11: [_t('cieniowanie'), 3, 2.8],
  12: [_t('tęcza'), 0, 7.5],
  13: [_t('chimera'), 0, 6.5],
  14: [_t('marmurek'), 4, 2.2],
  15: [_t('gwiazdki'), 1, 5],
};
const RARE = { 0: [_t('albinos')], 1: [_t('czarna perła')], 2: [_t('złote')] };

const NAT = {
  cow: ['#fbf6ef', '#ead9b8', '#c9965c', '#a5502f', '#6e3a24', '#34302f', '#1f1d1f', '#8f8a86'],
  horse: ['#f6efe4', '#e6c98f', '#c98a4a', '#a5673c', '#7a4527', '#4a352a', '#26201e', '#8d8a88'],
  sheep: ['#fffdf6', '#efe2c8', '#c7a27a', '#8a6248', '#5a4438', '#2f2a28', '#a9a5a0'],
  goat: ['#f7f1e6', '#d9b98c', '#a77f5c', '#7c4f33', '#4a3a30', '#2c2826', '#a39d96'],
  pig: ['#f5aab5', '#f2c1b2', '#e39a7c', '#c46f4a', '#7a5545', '#3a3436', '#f7ece4'],
  dog: ['#fff7ea', '#ecd2a0', '#d59a50', '#a8622f', '#6b412a', '#2c2826', '#8a8d94'],
  cat: ['#fffaf2', '#f0cfa0', '#e58a3a', '#b8622a', '#6b4a38', '#2a2728', '#8b9098'],
  hen: ['#fff9ee', '#efcf96', '#d08a45', '#b5602f', '#7d4a2b', '#2f2a2c', '#8f97a5'],
  duck: ['#ffffff', '#e8d9b8', '#a98a66', '#7a5a42', '#4a463f', '#2c3a36', '#8fa0ab'],
  alpaca: ['#fffaf0', '#ecd9b8', '#cfa67a', '#9a6a48', '#5f4636', '#2d2828', '#a7a5a6'],
};
NAT.cowred = NAT.cow;
NAT.hen2 = NAT.hen;
NAT.pony = NAT.horse;

// gatunki: wzory z wagami, zakresy rozmiaru i nóg, największa długość futra; magic: 1 kolory bajkowe z jednego allelu, 2 potrzebne dwa
const S = {
  cow: { p: { 0: 3, 1: 6, 7: 1, 6: 0.6, 5: 0.8, 8: 1, 9: 0.4, 2: 0.25, 4: 0.15, 13: 0.04 }, z: [0.82, 1.2], g: [0.72, 1.15], f: 1 },
  horse: { p: { 0: 4, 1: 2, 9: 1.4, 8: 1, 2: 0.7, 6: 0.3, 4: 0.2, 11: 0.25, 13: 0.04 }, z: [0.86, 1.16], g: [0.86, 1.14], f: 1 },
  pony: {
    p: { 0: 3, 1: 2, 9: 1, 8: 1, 2: 0.8, 11: 0.8, 4: 0.4, 15: 0.5, 12: 0.16, 13: 0.1 },
    z: [0.8, 1.2],
    g: [0.7, 1.15],
    f: 1,
    magic: 1,
  },
  sheep: { p: { 0: 5, 1: 1.2, 6: 0.6, 5: 0.5, 9: 1, 2: 0.25, 8: 0.5, 13: 0.04 }, z: [0.8, 1.2], g: [0.7, 1.2], f: 1 },
  alpaca: {
    p: { 0: 4, 1: 1.4, 9: 1, 11: 0.6, 2: 0.45, 4: 0.25, 3: 0.15, 10: 0.15, 12: 0.1, 13: 0.06 },
    z: [0.82, 1.18],
    g: [0.75, 1.15],
    f: 1,
    magic: 2,
  },
  goat: { p: { 0: 3, 1: 2, 5: 1.5, 6: 1, 7: 0.8, 2: 0.4, 9: 1, 13: 0.04 }, z: [0.78, 1.2], g: [0.65, 1.2], f: 1 },
  pig: { p: { 0: 4, 1: 2, 7: 1.4, 2: 0.7, 8: 0.6, 4: 0.35, 6: 0.4, 13: 0.04 }, z: [0.75, 1.28], g: [0.7, 1.3], f: 0.8 },
  dog: { p: { 0: 2.5, 1: 1.6, 5: 1.2, 2: 0.8, 6: 1.2, 9: 0.8, 8: 0.6, 4: 0.5, 14: 0.5, 13: 0.04 }, z: [0.66, 1.34], g: [0.5, 1.22], f: 1 },
  cat: { p: { 0: 2.5, 4: 2.2, 14: 0.8, 1: 1.1, 9: 0.9, 2: 0.5, 3: 0.2, 6: 0.4, 13: 0.08 }, z: [0.8, 1.26], g: [0.62, 1.15], f: 1 },
  hen: { p: { 0: 4, 8: 1.6, 4: 0.8, 9: 0.8, 2: 0.4, 11: 0.25, 5: 0.4, 13: 0.04 }, z: [0.76, 1.26], g: [0.6, 1.35], f: 1 },
  duck: { p: { 0: 3, 9: 1.4, 6: 0.8, 5: 0.8, 1: 0.8, 8: 0.7, 2: 0.3, 13: 0.04 }, z: [0.78, 1.24], g: [0.7, 1.3], f: 0.8 },
};
S.cowred = S.cow;
S.hen2 = S.hen;
export const MAGIC = Object.fromEntries(Object.entries(S).map(([k, s]) => [k, s.magic || 0]));
// typowe rasy na start: zakresy genów (0-35), reszta losowa
const BREED = {
  cow: [
    [6, { h: [0, 1], q: [24, 29], p: 1, f: [0, 8] }],
    [1, { h: [15, 19], p: 0 }],
    [1, {}],
  ],
  cowred: [
    [5, { h: [14, 18], p: 0, f: [2, 12] }],
    [1, { h: [14, 20], p: 8, q: [0, 3] }],
    [1, {}],
  ],
  hen: [
    [5, { h: [0, 1], p: 0 }],
    [1, { h: [0, 4], p: 8, q: [24, 30] }],
    [1, {}],
  ],
  hen2: [
    [4, { h: [12, 18], p: 0, q: [22, 28] }],
    [2, { h: [12, 19], p: 9, q: [0, 8] }],
    [1, {}],
  ],
  duck: [
    [4, { h: [0, 1], p: 0 }],
    [2, { h: [12, 18], p: 9, q: [26, 31] }],
    [1, {}],
  ],
  sheep: [
    [5, { h: [0, 3], p: 0, y: [24, 34], f: [10, 24] }],
    [2, { h: [0, 3], p: 0, y: [0, 4] }],
    [1, {}],
  ],
  goat: [
    [3, { h: [0, 5], p: 5, q: [10, 18] }],
    [2, {}],
  ],
  pig: [
    [5, { h: [0, 3], p: 0, f: [0, 6] }],
    [1, { h: [0, 3], p: 1, q: [26, 30] }],
    [1, {}],
  ],
  horse: [
    [4, { h: [12, 18], p: 0, y: [18, 30] }],
    [2, {}],
  ],
  dog: [
    [3, { h: [25, 29], p: 0, u: [22, 35], b: [22, 35], f: [10, 22] }],
    [4, {}],
  ],
  cat: [
    [3, { h: [10, 14], p: 4, q: [15, 19], b: [14, 32] }],
    [4, {}],
  ],
  alpaca: [
    [4, { h: [0, 12], p: 0, f: [14, 28] }],
    [2, {}],
  ],
  pony: [[4, {}]],
};
const pickW = (l, r) => {
  let s = 0;
  for (const [w] of l) s += w;
  let t = r() * s;
  for (const e of l) if ((t -= e[0]) <= 0) return e[1];
  return l[0][1];
};
const seeded = (a) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export function randomDna(kind, seed) {
  // nowe zwierzę: zwykle typowe dla rasy, czasem niespodzianka
  const r = seed === undefined ? Math.random : seeded((seed + 11) * 7919 + kind.length * 131 + kind.charCodeAt(0)),
    s = S[kind] || S.cow,
    br = pickW(BREED[kind] || [[1, {}]], r),
    pl = Object.entries(s.p).map(([k, w]) => [w, +k]);
  let o = V;
  for (const n in G)
    for (let a = 0; a < 2; a++) {
      const e = r() < 0.86 ? br[n] : undefined;
      let v;
      if (n === 'p') v = e === undefined ? pickW(pl, r) : e;
      else if (n === 'k') {
        const t = r();
        v = t < 0.022 ? 0 : t < 0.045 ? 1 : t < 0.062 ? 2 : s.magic && t < (s.magic === 1 ? 0.5 : 0.36) ? 24 + r() * 11 : 5 + r() * 17;
      } else if (Array.isArray(e)) v = e[0] + r() * (e[1] - e[0]);
      else if (n === 'f') v = r() * r() * 35;
      else v = r() * 35;
      o += c36(v);
    }
  return o;
}
// dieta matki popycha geny młodego w jedną stronę: g to gen, d kierunek; opis pokazuje karta zwierzęcia
export const MIX = [
  { a: ['wheat', 'corn'], g: 'z', d: 1, t: _t('większy rozmiar') },
  { a: ['hay', 'cabbage'], g: 'f', d: 1, t: _t('dłuższe futro') },
  { a: ['apple', 'carrot'], g: 't', d: 1, t: _t('dłuższe życie') },
  { a: ['corn', 'carrot'], g: 'k', v: 2, t: _t('szansa na złote umaszczenie') },
  { a: ['beet', 'tomato'], g: 'k', v: 28, t: _t('szansa na bajkowy kolor') },
  { a: ['cabbage', 'beet'], g: 'p', t: _t('nowe wzory') },
  { a: ['wheat', 'carrot'], g: 'e', d: 1, t: _t('większa wydajność') },
  { a: ['hay', 'beet'], g: 'r', d: 1, t: _t('większa odporność') },
  { a: ['apple', 'tomato'], g: 'n', d: 1, t: _t('większa płodność') },
  { a: ['hay', 'tomato'], g: 'z', d: -1, t: _t('mniejszy rozmiar') },
];
// di: udziały karmy z ostatnich posiłków {siano: 0.4, ...}, q: jakość 0..1; wynik: [mieszanki z siłą, ocena diety 0..1]
export function diet(di, q = 0.5) {
  const sum = Object.values(di || {}).reduce((a, b) => a + b, 0);
  if (sum < 0.05) return { mix: [], score: 0 };
  const s = (k) => (di[k] || 0) / sum,
    grp = [
      ['corn', 'wheat'],
      ['carrot', 'beet', 'tomato', 'apple'],
      ['hay', 'cabbage'],
    ].map((l) => Math.min(1, l.reduce((a, k) => a + s(k), 0) / 0.2)),
    score = cl(((grp[0] + grp[1] + grp[2]) / 3) * 0.55 + q * 0.45) * Math.min(1, sum * 1.5);
  const mix = MIX.map((m) => ({ ...m, s: Math.min(s(m.a[0]), s(m.a[1])) * 2 * (0.4 + 0.6 * q) }))
    .filter((m) => m.s > 0.35)
    .sort((a, b) => b.s - a.s)
    .slice(0, 2);
  return { mix, score };
}
export function cross(a, b, kind, D) {
  // po jednym allelu od każdego rodzica, czasem mutacja; dieta D zmienia jej kierunek
  const pl = Object.entries((S[kind] || S.cow).p).map(([k, w]) => [w, +k]);
  let o = V;
  for (const n in G) {
    const i = 1 + G[n] * 2;
    for (const p of [a, b]) {
      let v = d36(p, i + (Math.random() < 0.5 ? 0 : 1));
      const t = Math.random();
      if (n === 'p') {
        if (t < 0.015) v = pickW(pl, Math.random);
      } else if (n === 'k') {
        if (t < 0.01) v = Math.floor(Math.random() * 3);
      } else if (n === 'x') {
        if (t < 0.5) v = Math.random() * 35;
      } else if (t < 0.09) {
        const e = (Math.random() - 0.5) * 9;
        v += e > 0 ? e * (1 - v / 42) : e * (0.25 + v / 47);
      } else if (t < 0.3 && 'tner'.includes(n) && v > 18) v -= Math.random() * (v - 18) * 0.12;
      if (D)
        for (const m of D.mix)
          if (m.g === n && Math.random() < m.s * 0.55) {
            if (m.d) v += m.d * Math.random() * 4.5 * (m.d > 0 ? 1 - v / 38 : v / 35 + 0.08);
            else if (n === 'p') {
              if (Math.random() < 0.3) v = pickW(pl, Math.random);
            } else if (Math.random() < (m.v > 20 ? 0.22 : 0.12)) v = m.v;
          }
      o += c36(v);
    }
  }
  return o;
}
export const LIFE = {
  hen: [5, 11],
  hen2: [6, 12],
  duck: [7, 13],
  sheep: [9, 15],
  goat: [11, 18],
  pig: [11, 19],
  cow: [14, 23],
  cowred: [16, 25],
  horse: [22, 34],
  pony: [24, 38],
  alpaca: [14, 23],
  dog: [9, 17],
  cat: [11, 21],
}; // lata

/* ---------- rzadkość: jak często trafia się tak dobry zestaw genów ----------
   ODDS to tabele policzone na 300 000 losowych zwierzętach każdego gatunku (narzędzie: narzedzia/szanse.mjs).
   Każda cecha rzadsza niż 1 na 4 dodaje punkty (logarytm szansy), a suma punktów zamienia się na „1 na N”. */
const TOP = { z: 2, g: 2, w: 2, f: 1, t: 1, n: 1, e: 1, r: 1 }; // 2: liczą się oba krańce, 1: tylko wysokie wartości
const pt4 = (p) => Math.max(0, -Math.log10(Math.max(p, 0.0008)) - 0.602);
export function surprise(kind, dna, type, rare, magic) {
  const T = ODDS[kind] || ODDS.cow;
  let s = pt4(T.p[type] ?? 0.0008) + (rare >= 0 ? 2.5 : 0) + (magic ? pt4(T.m) : 0);
  for (const n in TOP) {
    const v = d36(dna, 1 + G[n] * 2) + d36(dna, 2 + G[n] * 2);
    if (n === 'f') s += pt4(T.f[v]);
    else {
      const u = (x) => ((71 - x) * (72 - x)) / 2592,
        hi = v > 35 ? u(v) : 1,
        lo = v < 35 ? u(70 - v) : 1;
      s += pt4(TOP[n] === 2 ? 2 * Math.min(hi, lo) : hi);
    }
  }
  return s;
}
export function oddsOf(kind, s) {
  const l = (ODDS[kind] || ODDS.cow).s,
    x = s * 2,
    i = Math.min(l.length - 2, Math.floor(x));
  return Math.max(0, l[i] + (l[i + 1] - l[i]) * (x - i));
} // log10 z N
export const KL = [0.4, 0.8, 1.3, 2, 3, 4.4, 6.3, 8.8, 12]; // progi klas 2 do 10, każdy odstęp większy od poprzedniego
export const klass = (o) => {
  let i = 0;
  while (i < 9 && o >= KL[i]) i++;
  return i;
};
export const oneIn = (o) => {
  const n = Math.pow(10, o);
  if (n < 1.5) return _t('częsty zestaw genów');
  const f = (v, u) =>
    (v < 10
      ? v
          .toFixed(1)
          .replace('.', DOT)
          .replace(DOT + '0', '')
      : Math.round(v)) + u;
  return (
    _t('szansa 1 na ') +
    (n < 1000
      ? Math.round(n)
      : n < 1e6
        ? f(n / 1e3, _t(' tys.'))
        : n < 1e9
          ? f(n / 1e6, _t(' mln'))
          : n < 1e12
            ? f(n / 1e9, _t(' mld'))
            : f(n / 1e12, _t(' bln')))
  );
};

/* ---------- z genów do wyglądu ---------- */
const C = new THREE.Color(),
  hexs = new Map(),
  hx = (h) => {
    let c = hexs.get(h);
    if (!c) {
      C.set(h);
      hexs.set(h, (c = [C.r, C.g, C.b]));
    }
    return c;
  };
const ramp = (l, t) => {
  const x = cl(t) * (l.length - 1),
    i = Math.min(l.length - 2, Math.floor(x)),
    f = x - i,
    a = hx(l[i]),
    b = hx(l[i + 1]);
  return a.map((v, j) => mix(v, b[j], f * f * (3 - 2 * f)));
};
const hsl = (h, s, l) => {
  C.setHSL(((h % 1) + 1) % 1, s, l);
  return [C.r, C.g, C.b];
};
// kolor z obliczeń jako #RRGGBB, bez światła i cienia
export const css = (c) => '#' + C.setRGB(c[0], c[1], c[2]).getHexString().toUpperCase();
// kolor, jaki daje pojedyncza wersja genu (do okna badania)
export function alleleColor(kind, v, L) {
  const c = L.magic ? hsl(v / 36, 0.62, 0.7) : ramp(NAT[kind] || NAT.cow, v / 35);
  return css(c);
}
const light = (c, t) => {
  const k = Math.pow(2, (t - 0.5) * 0.9);
  return c.map((v) => cl(v * k + (t > 0.5 ? (t - 0.5) * 0.06 : 0)));
};
const memo = {}; // osobna półka na gatunek: sklejanie gatunku z genami przy każdym pytaniu robiło najwięcej śmieci
export function look(kind, dna) {
  const shelf = (memo[kind] ||= new Map());
  let L = shelf.get(dna);
  if (L) return L;
  const key = dna;
  if (!okDna(dna)) dna = randomDna(kind, 1);
  const s = S[kind] || S.cow,
    A = (n) => [d36(dna, 1 + G[n] * 2), d36(dna, 2 + G[n] * 2)],
    av = (n) => {
      const [a, b] = A(n);
      return (a + b) / 70;
    },
    max = (n) => Math.max(...A(n)) / 35;
  const [p1, p2] = A('p'),
    r1 = (PAT[p1] || PAT[0])[1],
    r2 = (PAT[p2] || PAT[0])[1],
    type = r1 >= r2 ? p1 : p2,
    other = r1 >= r2 ? p2 : p1,
    [k1, k2] = A('k'),
    mg = (k1 >= 24) + (k2 >= 24),
    magic = s.magic && mg >= s.magic ? 1 : 0,
    rare = k1 === k2 && k1 < 3 ? k1 : -1;
  const pal = (g) => {
    const [a, b] = A(g),
      one = (v) => (magic ? hsl(v / 36, 0.42 + 0.4 * av('m'), 0.6 + 0.2 * av('l')) : ramp(NAT[kind] || NAT.cow, v / 35)),
      d = a >= b ? [a, b] : [b, a],
      x = one(d[0]),
      y = one(d[1]);
    return x.map((v, i) => mix(v, y[i], 0.22));
  };
  let base = light(pal('h'), av('l')),
    pat = light(pal('q'), av('m')),
    mane = light(pal('y'), av('m'));
  if (magic) mane = hsl(av('y') * 1.3, 0.62, 0.66);
  const lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11,
    dl = Math.abs(lum(base) - lum(pat));
  if (type && !magic && dl < 0.09) pat = lum(base) > 0.25 ? pat.map((v) => v * 0.32) : pat.map((v) => mix(v, 0.82, 0.62)); // wzór musi być widać
  if (rare === 0) {
    base = [0.98, 0.95, 0.92];
    pat = [0.95, 0.88, 0.85];
    mane = [1, 0.97, 0.94];
  }
  if (rare === 1) {
    base = [0.012, 0.012, 0.016];
    pat = [0.045, 0.045, 0.06];
    mane = [0.01, 0.01, 0.014];
  }
  if (rare === 2) {
    base = [0.86, 0.47, 0.06];
    pat = [0.95, 0.72, 0.25];
    mane = [0.98, 0.82, 0.45];
  }
  const sock = max('u') > 0.62 && rare !== 1 ? (av('u') - 0.2) * 1.2 : 0,
    blaze = max('b') > 0.7 && rare !== 1 ? 1 : 0,
    belly = rare === 1 ? 0 : cl((av('b') - 0.35) * 1.8),
    fur = cl(Math.pow(av('f'), 1.25) * 1.15) * s.f,
    z = av('z'),
    g = av('g'),
    w = av('w');
  L = {
    kind,
    dna,
    type,
    other,
    base,
    pat,
    mane,
    dens: av('d'),
    cov: cl(av('c'), 0.02, 0.98),
    seed: (d36(dna, 1 + G.x * 2) * 36 + d36(dna, 2 + G.x * 2)) / 1296,
    sock: cl(sock),
    blaze,
    belly,
    fur,
    size: mix(s.z[0], s.z[1], z),
    leg: mix(s.g[0], s.g[1], g),
    build: mix(0.88, 1.16, w),
    head: mix(0.94, 1.08, d36(dna, 2 + G.x * 2) / 35),
    magic,
    rare,
    life: mix(LIFE[kind][0], LIFE[kind][1], av('t')),
    fert: mix(0.7, 1.4, av('n')),
    yield: mix(0.75, 1.3, av('e')),
    tough: mix(0.75, 1.35, av('r')),
  };
  L.pts = surprise(kind, dna, type, rare, magic);
  L.odds = oddsOf(kind, L.pts);
  L.tier = klass(L.odds);
  const hid = [];
  if (other !== type) hid.push(PAT[other][0]);
  for (const v of [k1, k2]) if (v < 3 && rare < 0) hid.push(RARE[v][0]);
  if (s.magic === 2 && mg === 1) hid.push(_t('bajkowy kolor'));
  const [f1, f2] = A('f');
  if (Math.max(f1, f2) > 24 && fur < 0.5) hid.push(_t('długie futro'));
  L.hidden = [...new Set(hid)];
  L.A = [...base, type + L.cov * 0.98];
  L.B = [...pat, L.dens];
  L.C = [L.sock, blaze * 2 + belly * 0.98, fur, L.seed * 40];
  L.D = [...mane, rare === 0 ? 1 : 0];
  if (shelf.size > 1500) shelf.clear();
  shelf.set(key, L);
  return L;
}

/* ---------- słowa ---------- */
const NAMES = [
    [_t('białe'), '#fffaf2'],
    [_t('kremowe'), '#ecd9b4'],
    [_t('płowe'), '#c9a06a'],
    [_t('rude'), '#c8702f'],
    [_t('kasztanowe'), '#a04a2a'],
    [_t('brązowe'), '#7a4a30'],
    [_t('czekoladowe'), '#4a3226'],
    [_t('czarne'), '#262324'],
    [_t('grafitowe'), '#5a5a60'],
    [_t('szare'), '#8f8f92'],
    [_t('srebrne'), '#c2c4c8'],
    [_t('złote'), '#e0a83a'],
    [_t('różowe'), '#f0a0b8'],
    [_t('brzoskwiniowe'), '#f2b48e'],
  ],
  FAIRY = [
    [_t('czerwone'), '#e05a5a'],
    [_t('koralowe'), '#f08a6a'],
    [_t('pomarańczowe'), '#f0a24a'],
    [_t('żółte'), '#f0d85a'],
    [_t('limonkowe'), '#b8e05a'],
    [_t('zielone'), '#6acb6a'],
    [_t('miętowe'), '#7ee0b8'],
    [_t('turkusowe'), '#5cc8c8'],
    [_t('błękitne'), '#7ab8f0'],
    [_t('niebieskie'), '#6a80e8'],
    [_t('fioletowe'), '#9a6ae0'],
    [_t('lawendowe'), '#c0a0f0'],
    [_t('malinowe'), '#e05aa0'],
    [_t('różowe'), '#f59ac8'],
    [_t('pudrowe'), '#f8c8d8'],
  ];
const near = (c, l) => {
  let b = '',
    d = 1e9;
  for (const [n, h] of l) {
    const q = hx(h),
      e = q.reduce((s, v, i) => s + (Math.sqrt(v) - Math.sqrt(c[i])) ** 2 * [1, 1.6, 0.7][i], 0);
    if (e < d) {
      d = e;
      b = n;
    }
  }
  return b;
};
export const TIER = Array.from({ length: 10 }, (_, i) => _t('klasa ') + (i + 1)),
  TIERC = ['#78857e', '#5d8a55', '#33885e', '#1f8390', '#2f6fb8', '#5458bf', '#8447b8', '#b03a8c', '#c23b33', '#b0730a'],
  TIERV = [1, 1.12, 1.3, 1.6, 2.1, 3, 4.8, 8.5, 16, 36];
export function coat(L) {
  if (L.rare === 0) return _t('albinos');
  const l = L.magic ? [...FAIRY] : NAMES,
    a = L.rare === 2 ? _t('złote') : L.rare === 1 ? _t('czarne') : near(L.base, l),
    b = near(L.pat, l),
    same = a === b;
  if (L.rare === 1) return _t('czarna perła');
  return {
    0: a,
    1: same ? _t`${a}, łaciate` : _t`${a} w ${b} łaty`,
    2: _t`${a} w ${b} cętki`,
    3: _t`${a} w ${b} rozetki`,
    4: _t`${a} w ${b} prążki`,
    5: _t`${a}, na grzbiecie ${b}`,
    6: _t`${a}, od spodu ${b}`,
    7: _t`${a} z pasem, pas ${b}`,
    8: _t`${a}, ${b} nakrapiane`,
    9: _t`${a}, głowa i nogi ${b}`,
    10: _t`${a} w ${b} żyrafie łaty`,
    11: _t`${a}, przechodzące w ${b}`,
    12: _t('tęczowe'),
    13: _t`pół ${a}, pół ${b}`,
    14: _t`${a} w ${b} marmurkowe smugi`,
    15: _t`${a} w ${b} gwiazdki`,
  }[L.type];
}
export const furName = (L) =>
  L.fur > 0.72 ? _t('bardzo długie') : L.fur > 0.45 ? _t('długie') : L.fur > 0.18 ? _t('średnie') : _t('krótkie');
export const kgOf = (L) => Math.pow(L.size, 2.5) * L.build * mix(0.94, 1.05, (L.leg - 0.6) / 0.7);
export const sizeName = (L) =>
  L.size > 1.13
    ? _t('bardzo duże')
    : L.size > 1.05
      ? _t('duże')
      : L.size < 0.87
        ? _t('maleńkie')
        : L.size < 0.95
          ? _t('małe')
          : _t('średnie');

/* ---------- co geny dają na wyprawie: wierzchowiec i zwierzę juczne, wartości 0..1 ---------- */
const PERK = {
  4: [_t('Kamuflaż'), _t('dzikie zwierzęta zauważają cię później'), 'hide'],
  3: [_t('Kamuflaż'), _t('dzikie zwierzęta zauważają cię później'), 'hide'],
  10: [_t('Kamuflaż'), _t('dzikie zwierzęta zauważają cię później'), 'hide'],
  12: [_t('Urok'), _t('przynęta wabi z dalsza'), 'charm'],
  15: [_t('Urok'), _t('przynęta wabi z dalsza'), 'charm'],
  13: [_t('Zryw'), _t('wolniej się męczy w galopie'), 'dash'],
  14: [_t('Zryw'), _t('wolniej się męczy w galopie'), 'dash'],
};
const PR = {
  0: [_t('Śnieżny'), _t('zimą nie traci sił'), 'ice'],
  1: [_t('Nocny łowca'), _t('nocą prawie cię nie widać'), 'dark'],
  2: [_t('Szczęście'), _t('lasso i sieć trafiają częściej'), 'luck'],
};
export function gear(L) {
  const c = (v) => cl(v),
    p = L.rare >= 0 ? PR[L.rare] : L.magic ? PERK[12] : PERK[L.type],
    o = {
      pow: c(((L.size - 0.8) / 0.4) * 0.6 + ((L.build - 0.88) / 0.28) * 0.4),
      run: c(((L.leg - 0.7) / 0.45) * 0.75 + ((1.16 - L.build) / 0.28) * 0.25),
      stam: c((L.tough - 0.75) / 0.6),
      warm: c(L.fur),
      perk: p ? `${p[0]}: ${p[1]}` : '',
    };
  if (p) o[p[2]] = 1;
  return o;
}
