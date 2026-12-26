// Badanie zwierząt: co widać na oko, co pokazuje lupa, a co dopiero gabinet. Same obliczenia, bez wyglądu okien.
import { G, PAT, look, gear, randomDna, cross, diet, klass, alleleColor, MAGIC } from './genes.js';

export const OKO = [36, 28, 21, 14, 8, 0]; // o ile może się pomylić oko hodowcy na kolejnych stopniach
export const oko = (n) => Math.min(5, Math.floor(Math.sqrt(n || 0))); // stopnie po 1, 4, 9, 16 i 25 badaniach
const WORK = ['horse', 'pony', 'cow', 'cowred', 'alpaca', 'goat'],
  GIVE = { cow: 'mleko', cowred: 'mleko', goat: 'mleko', hen: 'jajka', hen2: 'jajka', duck: 'jajka', sheep: 'wełna', alpaca: 'wełna' },
  x2 = (v) => '×' + v.toFixed(2).replace('.', ',');
// cecha: nazwa, wartość do porównań, opis dokładnej wartości, dla kogo
const TRAITS = [
  ['pow', 'Siła', (L) => gear(L).pow, () => 'ile uciągnie i jak mocno trzyma na lassie', (k) => WORK.includes(k)],
  ['run', 'Szybkość', (L) => gear(L).run, () => 'pod siodłem', (k) => k === 'horse' || k === 'pony'],
  ['tough', 'Odporność', (L) => L.tough, (L) => `na głód, pragnienie i zmęczenie, ${x2(L.tough)}`, () => true],
  ['yield', 'Wydajność', (L) => L.yield, (L, k) => `${GIVE[k]}, ${x2(L.yield)}`, (k) => !!GIVE[k]],
  ['fert', 'Płodność', (L) => L.fert, (L) => `tempo rozmnażania ${x2(L.fert)}`, (k) => k !== 'dog' && k !== 'cat'],
  ['life', 'Długość życia', (L) => L.life, (L) => `z natury około ${Math.round(L.life)} lat`, () => true],
  ['size', 'Rozmiar', (L) => L.size, (L) => `${x2(L.size)} zwykłego`, () => true],
  ['build', 'Masywność', (L) => L.build, (L) => `${x2(L.build)}`, () => true],
  ['leg', 'Długość nóg', (L) => L.leg, (L) => `${x2(L.leg)}`, () => true],
  ['fur', 'Futro', (L) => L.fur, (L) => `długość ${Math.round(L.fur * 100)}%, chroni przed zimnem`, () => true],
];
const ranks = new Map();
function rank(kind) {
  // rozkład cech u 260 losowych zwierząt tego gatunku: z niego bierze się „lepsze niż X%"
  let R = ranks.get(kind);
  if (!R) {
    const l = Array.from({ length: 260 }, (_, i) => look(kind, randomDna(kind, 5000 + i * 7)));
    R = {};
    for (const [id, , f] of TRAITS) R[id] = l.map(f).sort((a, b) => a - b);
    ranks.set(kind, R);
  }
  return R;
}
const pct = (l, v) => {
  let lo = 0,
    hi = 0;
  for (const x of l) {
    if (x < v - 1e-9) lo++;
    if (x <= v + 1e-9) hi++;
  }
  return Math.round(((lo + hi) / 2 / l.length) * 100);
};
const hash = (s) => {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return ((h >>> 0) % 1000) / 1000;
};
// lista cech; exact: po badaniu lupą, inaczej widełki zależne od stopnia oka hodowcy
export function traits(kind, dna, exact, lv) {
  const L = look(kind, dna),
    R = rank(kind),
    e = exact ? 0 : OKO[lv];
  return TRAITS.filter((t) => t[4](kind)).map(([id, n, f, txt]) => {
    const p = pct(R[id], f(L));
    if (!e) return { id, n, lo: p, hi: p, p, text: txt(L, kind) };
    const c = p + (hash(dna + id) - 0.5) * e,
      r5 = (v, g) => g(v / 5) * 5;
    return { id, n, lo: Math.max(0, r5(c - e, Math.floor)), hi: Math.min(100, r5(c + e, Math.ceil)), text: '' };
  });
}

/* ---------- geny: każdy ma dwie wersje, pierwszą od matki, drugą od ojca ---------- */
const NAMES = [
  [
    'Kolory',
    [
      ['h', 'Umaszczenie', 'kolor'],
      ['l', 'Jasność sierści', 'słupek'],
      ['q', 'Kolor wzoru', 'kolor'],
      ['m', 'Jasność wzoru', 'słupek'],
      ['y', 'Grzywa, runo, ogon', 'kolor'],
    ],
  ],
  [
    'Wzór',
    [
      ['p', 'Rodzaj wzoru', 'wzór'],
      ['d', 'Gęstość wzoru', 'słupek'],
      ['c', 'Ile ciała pokrywa', 'słupek'],
      ['u', 'Skarpetki', 'słupek'],
      ['b', 'Łysina i jasny brzuch', 'słupek'],
    ],
  ],
  [
    'Budowa',
    [
      ['z', 'Rozmiar', 'słupek'],
      ['w', 'Masywność', 'słupek'],
      ['g', 'Długość nóg', 'słupek'],
      ['f', 'Długość futra', 'słupek'],
    ],
  ],
  [
    'Użytkowość',
    [
      ['e', 'Wydajność', 'słupek'],
      ['n', 'Płodność', 'słupek'],
      ['t', 'Długość życia', 'słupek'],
      ['r', 'Odporność', 'słupek'],
    ],
  ],
  ['Rzadkie', [['k', 'Gen niezwykłości', 'k']]],
];
const at = (d, n) => [0, 1].map((j) => parseInt(d[1 + G[n] * 2 + j], 36) || 0),
  special = (v, kind) => (v < 3 ? ['albinos', 'czarna perła', 'złote'][v] : v >= 24 && MAGIC[kind] ? 'bajkowy kolor' : 'zwykły');
export function genome(kind, dna) {
  const L = look(kind, dna);
  return NAMES.map(([title, l]) => ({
    title,
    list: l.map(([g, n, type]) => {
      const v = at(dna, g),
        o = { g, n, type, v };
      if (type === 'kolor') o.c = v.map((x) => alleleColor(kind, x, L));
      if (type === 'wzór') {
        o.t = v.map((x) => (PAT[x] || PAT[0])[0]);
        o.note =
          v[0] === v[1] ? 'Oba takie same, więc młode na pewno to dostanie.' : `Widać: ${PAT[L.type][0]}. Ukryte: ${PAT[L.other][0]}.`;
      }
      if (type === 'k') {
        o.t = v.map((x) => special(x, kind));
        o.note =
          L.rare >= 0 || L.magic
            ? 'Cecha jest widoczna.'
            : v.some((x) => special(x, kind) !== 'zwykły')
              ? 'Cecha ukryta. Pokaże się u młodego, które dostanie ją od obojga rodziców.'
              : 'Nie nosi żadnej rzadkiej cechy.';
      }
      return o;
    }),
  }));
}

/* ---------- przewidywanie młodych: tysiąc prób krzyżowania tych dwojga ---------- */
export function forecast(ma, pa, N = 1000) {
  const D = diet(ma.di, ma.dq),
    kinds = ma.k === pa.k ? [ma.k] : [ma.k, pa.k],
    kl = Array(10).fill(0),
    pat = {},
    sum = {},
    T = TRAITS.filter((t) => t[4](ma.k)),
    sp = { albinos: 0, 'czarna perła': 0, złote: 0, 'bajkowy kolor': 0 };
  let best = -1;
  for (let i = 0; i < N; i++) {
    const k = kinds[i % kinds.length],
      L = look(k, cross(ma.d, pa.d, k, D)),
      c = klass(L.odds);
    kl[c]++;
    if (c > best) best = c;
    pat[L.type] = (pat[L.type] || 0) + 1;
    if (L.rare >= 0) sp[['albinos', 'czarna perła', 'złote'][L.rare]]++;
    if (L.magic) sp['bajkowy kolor']++;
    for (const [id, , f] of T) (sum[id] ||= []).push(f(L));
  }
  const R = rank(ma.k);
  return {
    kl: kl.map((n) => n / N),
    best,
    pat: Object.entries(pat)
      .map(([p, n]) => [PAT[p][0], n / N])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5),
    sp: Object.entries(sp)
      .map(([n, v]) => [n, v / N])
      .filter((e) => e[1] >= 0.002),
    tr: T.map(([id, n]) => {
      const l = sum[id].sort((a, b) => a - b),
        q = (u) => pct(R[id], l[Math.floor(u * (l.length - 1))]);
      return { id, n, lo: q(0.1), mid: q(0.5), hi: q(0.9) };
    }),
    mix: D.mix.map((m) => m.t),
  };
}
