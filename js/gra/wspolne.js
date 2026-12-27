// Drobne funkcje i stałe wspólne dla modułów świata gry.
// Świat gry. Gospodarz (albo gra solo) liczy wszystko; goście wysyłają polecenia i dostają wyniki.
import * as THREE from 'three';
import { N, KINDS } from '../dane/data.js';

export const R = Math.random,
  V3 = (x, y, z) => new THREE.Vector3(x, y, z),
  FL = Math.floor,
  H = N / 2;
// Klucz kratki to napis 'x,z'. Gra pyta o kratki tysiące razy na sekundę, więc każdy napis i każda para liczb powstaje raz i zostaje.
const KS = 512,
  KT = [],
  KU = new Map();
export const key = (x, z) => {
  const i = x + KS,
    j = z + KS;
  if (i >>> 0 !== i || j >>> 0 !== j || i > 1023 || j > 1023) return x + ',' + z;
  const r = (KT[i] ||= []);
  return (r[j] ||= x + ',' + z);
};
export const un = (k) => {
  let p = KU.get(k);
  if (!p) KU.set(k, (p = Object.freeze(k.split(',').map(Number))));
  return p;
};
export const DIR = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ],
  SOIL = { home: 0.5, meadow: 0.75, forest: 0.65, quarry: 0.25, orchard: 0.6, hala: 0.45, marsh: 0.9, steppe: 0.7, dunes: 0.3 };
export const SPOTS = [
  [17, 2],
  [17, 0],
  [17, -2],
  [17, -4],
  [19, 2],
  [19, 0],
  [19, -2],
  [19, -4],
]; // miejsca na palety na nabrzeżu
export const small = (k) => !KINDS[k].big,
  tree = (t) => t.startsWith('t_'),
  nat = (t) => tree(t) || t === 'rock' || t === 'stump' || t === 'mown';
export const GIRTH = {
  hen: 0.2,
  hen2: 0.2,
  duck: 0.2,
  cat: 0.22,
  dog: 0.32,
  sheep: 0.42,
  goat: 0.4,
  pig: 0.42,
  cow: 0.6,
  cowred: 0.6,
  horse: 0.62,
  pony: 0.5,
  alpaca: 0.44,
};
export const xz = (x, z) => x.toFixed(1) + ',' + z.toFixed(1);
export const inc = (o, k, n = 1) => {
  o[k] = (o[k] || 0) + n;
  if (o[k] <= 0) delete o[k];
};
export const START = [
  {
    t: 'box',
    l: [
      ['T:hoe', 1],
      ['T:can', 1],
      ['T:hammer', 1],
      ['T:rope', 1],
      ['S:carrot', 8],
      ['S:beet', 6],
    ],
  },
  { t: 'C:fence', n: 6 },
  { t: 'M:wood', n: 8 },
];
// dzika wyspa: narzędzia do karczowania, plany i komplet na pierwszą zagrodę
export const START2 = [
  {
    t: 'box',
    l: [
      ['T:axe', 1],
      ['T:pick', 1],
      ['T:scythe', 1],
      ['T:bucket', 1],
      ['T:hammer', 1],
      ['T:hoe', 1],
      ['T:can', 1],
      ['T:rope', 1],
      ['S:carrot', 8],
      ['S:beet', 6],
    ],
  },
  {
    t: 'box',
    l: [
      ['P:dom', 1],
      ['P:studnia', 1],
      ['C:gate', 1],
      ['C:trough', 1],
      ['C:poidlo', 1],
    ],
  },
  { t: 'C:fence', n: 20 },
];
export const HENS = ['A:hen', 'A:hen2', 'A:hen:m']; // dwie kury i kogut na początek, czekają w klatkach na nabrzeżu
export const HOUSE = { i: 0, t: 'dom', x: -12, z: -14, r: 0, s: 4 };
export const PEN = [-12, 4, -5, 10]; // zagroda startowa: kratki płotu
export const MAXVAR = 8; // tyle odmian jednej rośliny mieści magazyn
