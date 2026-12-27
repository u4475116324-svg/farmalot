// Genetyka roślin. Odmiana to 14 znaków: 7 genów po dwa allele (0-9a-z). Nasiona odmiany leżą w magazynie pod nazwą „marchew#kod”.
// Zwykłe nasiona ze sklepu są niejednorodne: każda roślina losuje własne geny z niskiego zakresu, więc od czasu do czasu trafia się lepsza.
import * as THREE from 'three';
import { CROPS } from '../dane/data.js';
import { wind } from '../grafika/engine.js';
import { _t, EN } from '../jezyk/t.js';

const P = { s: 0, c: 1, v: 2, y: 3, t: 4, r: 5, m: 6 }; // s wielkość, c kolor, v smak, y plenność, t tempo wzrostu, r odporność na suszę, m odcień
const LEN = 14,
  cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  d36 = (s, i) => parseInt(s[i], 36) || 0,
  c36 = (n) => Math.round(cl(n, 0, 35)).toString(36),
  av = (d, n) => (d36(d, P[n] * 2) + d36(d, P[n] * 2 + 1)) / 70;
export const okVar = (d) => typeof d === 'string' && /^[0-9a-z]{14}$/.test(d);
export const seedKey = (k) => {
  const [c, d] = k.split('#');
  return [c, okVar(d) ? d : null];
};
// kolory od najzwyklejszego do najrzadszego; zwyklejszy wygrywa, więc rzadki trzeba dostać po obu stronach
const TONE = {
  carrot: [
    [_t('pomarańczowa'), '#f07a24'],
    [_t('żółta'), '#f4c430'],
    [_t('czerwona'), '#d8352a'],
    [_t('biała'), '#f6ead0'],
    [_t('fioletowa'), '#75358f'],
    [_t('czarna'), '#3a2140'],
  ],
  beet: [
    [_t('ciemnoczerwony'), '#a3204a'],
    [_t('różowy'), '#e8568f'],
    [_t('pomarańczowy'), '#ea8430'],
    [_t('złoty'), '#edbd3c'],
    [_t('biały'), '#f6e8e0'],
    [_t('czarny'), '#451330'],
  ],
  cabbage: [
    [_t('zielona'), '#a9d977'],
    [_t('jasna'), '#dcec92'],
    [_t('sinozielona'), '#7ccba8'],
    [_t('fioletowa'), '#9150a4'],
    [_t('czerwona'), '#bd4370'],
    [_t('błękitna'), '#7db0e4'],
  ],
  tomato: [
    [_t('czerwony'), '#e5342f'],
    [_t('pomarańczowy'), '#f28a2a'],
    [_t('żółty'), '#f6cc36'],
    [_t('różowy'), '#f57f9f'],
    [_t('zielony'), '#9fd640'],
    [_t('czarny'), '#47202a'],
  ],
  corn: [
    [_t('żółta'), '#f7cf3e'],
    [_t('biała'), '#f9f1d8'],
    [_t('pomarańczowa'), '#f3982e'],
    [_t('czerwona'), '#bb322c'],
    [_t('fioletowa'), '#7340a4'],
    [_t('niebieska'), '#3f62b8'],
  ],
  wheat: [
    [_t('złota'), '#f6cc52'],
    [_t('jasna'), '#f8ebb4'],
    [_t('ruda'), '#cf7c38'],
    [_t('czerwona'), '#b8503a'],
    [_t('fioletowa'), '#80509a'],
    [_t('czarna'), '#443833'],
  ],
};
const MASC = { beet: 1, tomato: 1 };
export function plain(r = Math.random) {
  let o = '';
  for (const n in P)
    for (let i = 0; i < 2; i++)
      o += c36(n === 'c' ? (r() < 0.74 ? r() * 5 : r() * 35) : n === 'm' ? r() * 35 : r() < 0.05 ? 18 + r() * 8 : 5 + r() * 14);
  return o;
}
export function crossPlant(a, b) {
  // po jednym allelu od każdej rośliny; im wyższa cecha, tym rzadziej mutacja ją poprawia
  let o = '';
  for (const n in P)
    for (const p of [a, b]) {
      let v = d36(p, P[n] * 2 + (Math.random() < 0.5 ? 0 : 1));
      const t = Math.random();
      if (n === 'c') {
        if (t < 0.03) v = Math.random() * 35;
      } else if (n === 'm') {
        if (t < 0.4) v = Math.random() * 35;
      } else if (t < 0.13) {
        const e = (Math.random() - 0.45) * 11;
        v += e > 0 ? e * (1 - v / 41) : e * 0.8;
      }
      o += c36(v);
    }
  return o;
}
const memo = {},
  C = new THREE.Color();
export function plant(kind, d) {
  const shelf = (memo[kind] ||= new Map()),
    key = d;
  let L = shelf.get(d);
  if (L) return L;
  if (!okVar(d)) d = 'cc00cccccccccc';
  const T = TONE[kind] || TONE.carrot,
    i = Math.min(5, Math.floor(Math.min(d36(d, 2), d36(d, 3)) / 6)),
    s = av(d, 's'),
    v = av(d, 'v'),
    y = av(d, 'y'),
    t = av(d, 't'),
    r = av(d, 'r'),
    up = (x) => cl((x - 0.36) / 0.64);
  const pw = v * 0.34 + y * 0.2 + t * 0.15 + r * 0.13 + s * 0.12 + (i / 5) * 0.06;
  let q = 0;
  while (q < 9 && pw >= PL[q]) q++;
  C.set(T[i][1]);
  const k = 0.86 + av(d, 'm') * 0.28;
  L = {
    kind,
    d,
    kl: q,
    pw,
    tone: T[i][0],
    hex: T[i][1],
    rgb: [C.r * k, C.g * k, C.b * k],
    alt: i > 0,
    size: 0.82 + s * 0.5,
    taste: v,
    more: y,
    quick: 1 + up(t) * 0.55,
    dry: up(r),
    s,
    v,
    y,
    t,
    r,
    two: Math.abs(d36(d, 2) - d36(d, 3)) > 11,
  };
  const m = MASC[kind];
  L.big =
    s > 0.84
      ? m
        ? _t('olbrzymi')
        : _t('olbrzymia')
      : s > 0.6
        ? m
          ? _t('duży')
          : _t('duża')
        : s < 0.2
          ? m
            ? _t('drobny')
            : _t('drobna')
          : '';
  L.name = EN ? `${L.big ? L.big + ' ' : ''}${L.tone} ${CROPS[kind].n}` : `${CROPS[kind].n} ${L.tone}${L.big ? ', ' + L.big : ''}`;
  L.text = [
    [v, _t('smak')],
    [y, _t('plenność')],
    [t, _t('tempo')],
    [r, _t('susza')],
  ]
    .map(([x, n]) => `${n} ${Math.round(x * 100)}`)
    .join(', ');
  if (shelf.size > 1500) shelf.clear();
  shelf.set(key, L);
  return L;
}
export const PL = [0.33, 0.4, 0.47, 0.545, 0.62, 0.695, 0.77, 0.845, 0.915]; // progi klas odmiany 2 do 10
export const seedName = (k) => {
  const [c, d] = seedKey(k);
  return d ? plant(c, d).name : CROPS[c].n;
};
export const seedClass = (k) => {
  const [c, d] = seedKey(k);
  return d ? plant(c, d).kl : -1;
};

/* ---------- jakość plonu ---------- */
const QL = [0.15, 0.3, 0.44, 0.56, 0.66, 0.75, 0.83, 0.9, 0.96],
  QV = [0.7, 0.8, 0.9, 1, 1.15, 1.35, 1.65, 2.1, 2.8, 4];
export const qClass = (q) => {
  let i = 0;
  while (i < 9 && q >= QL[i]) i++;
  return i;
};
export const qPrice = (q) => QV[qClass(q)];
export const quality = (care, taste) => cl(0.03 + 0.43 * care + 0.55 * Math.sqrt(care) * Math.pow(taste, 1.5)); // opieka 0..1, smak odmiany 0..1

/* ---------- barwienie owocu bez zmiany liści ---------- */
const own = {
  cabbage: () => 1,
  wheat: () => 1,
  carrot: (r, g, b) => (r > g * 1.7 ? 1 : 0),
  beet: (r, g) => (r > g * 1.6 ? 1 : 0),
  tomato: (r, g, b) => (r > g * 5 ? 1 : 0),
  corn: (r, g, b) => (r > g * 1.1 && b < 0.085 ? 1 : 0),
};
export function tintable(geo, kind) {
  // aF: czy wierzchołek należy do owocu i jak jasny jest względem jego średniej barwy
  const c = geo.attributes.color,
    n = c.count,
    f = new Float32Array(n),
    fn = own[kind];
  if (!fn || !c) return geo;
  let s = 0,
    m = 0;
  const lum = (i) => c.getX(i) * 0.3 + c.getY(i) * 0.59 + c.getZ(i) * 0.11;
  for (let i = 0; i < n; i++)
    if (fn(c.getX(i), c.getY(i), c.getZ(i))) {
      f[i] = lum(i);
      s += f[i];
      m++;
    }
  if (m) {
    s /= m;
    for (let i = 0; i < n; i++) if (f[i]) f[i] = cl(f[i] / s, 0.35, 1.5);
  }
  geo.setAttribute('aF', new THREE.BufferAttribute(f, 1));
  return geo;
}
export const MP = new THREE.MeshLambertMaterial({ vertexColors: true });
MP.onBeforeCompile = (sh) => {
  wind(sh);
  sh.vertexShader =
    'attribute float aF;attribute vec4 aT;\n' +
    sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb=mix(vColor.rgb,aT.rgb*aF,step(.01,aF)*aT.a);');
};
MP.customProgramCacheKey = () => 'roslina';
