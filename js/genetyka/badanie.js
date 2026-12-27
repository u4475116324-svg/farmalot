// Badanie zwierząt: co widać na oko, co pokazuje lupa, a co dopiero gabinet. Same obliczenia, bez wyglądu okien.
import { G, PAT, css, look, gear, randomDna, cross, diet, klass, alleleColor, MAGIC } from './genes.js';
import { _t, DOT } from '../jezyk/t.js';

export const OKO = [36, 28, 21, 14, 8, 0]; // o ile może się pomylić oko hodowcy na kolejnych stopniach
export const oko = (n) => Math.min(5, Math.floor(Math.sqrt(n || 0))); // stopnie po 1, 4, 9, 16 i 25 badaniach
const WORK = ['horse', 'pony', 'cow', 'cowred', 'alpaca', 'goat'],
  GIVE = {
    cow: _t('mleko'),
    cowred: _t('mleko'),
    goat: _t('mleko'),
    hen: _t('jajka'),
    hen2: _t('jajka'),
    duck: _t('jajka'),
    sheep: _t('wełna'),
    alpaca: _t('wełna'),
  },
  x2 = (v) => '×' + v.toFixed(2).replace('.', DOT);
export const p2 = (v) => v.toFixed(2).replace('.', DOT) + '%';
// cecha: gen, od którego zależy (pusty: liczona z kilku), nazwa, wartość do porównań, opis dokładnej wartości, dla kogo
const TRAITS = [
  ['pow', '', _t('Siła'), (L) => gear(L).pow, () => _t('ile uciągnie i jak mocno trzyma na lassie'), (k) => WORK.includes(k)],
  ['run', '', _t('Szybkość'), (L) => gear(L).run, () => _t('pod siodłem'), (k) => k === 'horse' || k === 'pony'],
  ['tough', 'r', _t('Odporność'), (L) => L.tough, (L) => _t`na głód, pragnienie i zmęczenie, ${x2(L.tough)}`, () => true],
  ['yield', 'e', _t('Wydajność'), (L) => L.yield, (L, k) => `${GIVE[k]}, ${x2(L.yield)}`, (k) => !!GIVE[k]],
  ['fert', 'n', _t('Płodność'), (L) => L.fert, (L) => _t`tempo rozmnażania ${x2(L.fert)}`, (k) => k !== 'dog' && k !== 'cat'],
  ['life', 't', _t('Długość życia'), (L) => L.life, (L) => _t`z natury około ${Math.round(L.life)} lat`, () => true],
  ['size', 'z', _t('Rozmiar'), (L) => L.size, (L) => _t`${x2(L.size)} zwykłego`, () => true],
  ['build', 'w', _t('Masywność'), (L) => L.build, (L) => `${x2(L.build)}`, () => true],
  ['leg', 'g', _t('Długość nóg'), (L) => L.leg, (L) => `${x2(L.leg)}`, () => true],
  ['fur', 'f', _t('Futro'), (L) => L.fur, (L) => _t`długość ${Math.round(L.fur * 100)}%, chroni przed zimnem`, () => true],
];
// miejsce na skali gatunku: 0% to najsłabszy możliwy zestaw wersji genu, 100% najmocniejszy
const put = (dna, g, v) => dna.slice(0, 1 + G[g] * 2) + v + v + dna.slice(3 + G[g] * 2);
const ends = new Map();
function scale(kind, dna, g, f) {
  const v = f(look(kind, dna));
  if (!g) return Math.max(0, Math.min(1, v)) * 100;
  let e = ends.get(kind + g); // krańce skali zależą tylko od gatunku i genu
  if (!e) ends.set(kind + g, (e = [f(look(kind, put(dna, g, '0'))), f(look(kind, put(dna, g, 'z')))]));
  const [lo, hi] = e;
  return hi - lo < 1e-9 ? 50 : Math.max(0, Math.min(1, (v - lo) / (hi - lo))) * 100;
}
const ranks = new Map();
function rank(kind) {
  // rozkład cech u 260 losowych zwierząt tego gatunku: z niego bierze się „lepsze niż X%"
  let R = ranks.get(kind);
  if (!R) {
    const l = Array.from({ length: 260 }, (_, i) => look(kind, randomDna(kind, 5000 + i * 7)));
    R = {};
    for (const [id, , , f] of TRAITS) R[id] = l.map(f).sort((a, b) => a - b);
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
  return TRAITS.filter((t) => t[5](kind)).map(([id, g, n, f, txt]) => {
    const v = scale(kind, dna, g, f);
    if (!e) return { id, n, v, lo: v, hi: v, p: pct(R[id], f(L)), text: txt(L, kind) };
    const c = v + (hash(dna + id) - 0.5) * e,
      r5 = (x, q) => q(x / 5) * 5;
    return { id, n, v, lo: Math.max(0, r5(c - e, Math.floor)), hi: Math.min(100, r5(c + e, Math.ceil)), text: '' };
  });
}

/* ---------- geny: każdy ma dwie wersje, pierwszą od matki, drugą od ojca ---------- */
const NAMES = [
  [
    _t('Kolory'),
    [
      ['h', _t('Umaszczenie'), 'kolor'],
      ['l', _t('Jasność sierści'), 'słupek'],
      ['q', _t('Kolor wzoru'), 'kolor'],
      ['m', _t('Jasność wzoru'), 'słupek'],
      ['y', _t('Grzywa, runo, ogon'), 'kolor'],
    ],
  ],
  [
    _t('Wzór'),
    [
      ['p', _t('Rodzaj wzoru'), 'wzór'],
      ['d', _t('Gęstość wzoru'), 'słupek'],
      ['c', _t('Ile ciała pokrywa'), 'słupek'],
      ['u', _t('Skarpetki'), 'słupek'],
      ['b', _t('Łysina i jasny brzuch'), 'słupek'],
    ],
  ],
  [
    _t('Budowa'),
    [
      ['z', _t('Rozmiar'), 'słupek'],
      ['w', _t('Masywność'), 'słupek'],
      ['g', _t('Długość nóg'), 'słupek'],
      ['f', _t('Długość futra'), 'słupek'],
    ],
  ],
  [
    _t('Użytkowość'),
    [
      ['e', _t('Wydajność'), 'słupek'],
      ['n', _t('Płodność'), 'słupek'],
      ['t', _t('Długość życia'), 'słupek'],
      ['r', _t('Odporność'), 'słupek'],
    ],
  ],
  [_t('Rzadkie'), [['k', _t('Gen niezwykłości'), 'k']]],
];
const at = (d, n) => [0, 1].map((j) => parseInt(d[1 + G[n] * 2 + j], 36) || 0),
  special = (v, kind) =>
    v < 3 ? [_t('albinos'), _t('czarna perła'), _t('złote')][v] : v >= 24 && MAGIC[kind] ? _t('bajkowy kolor') : _t('zwykły');
const LET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
// próg, od którego coś widać na zwierzęciu
const SEEN = {
  u: [_t('Skarpetki widać, gdy jedna z wersji ma ponad 62%.'), (v) => Math.max(...v) / 35 > 0.62],
  b: [_t('Łysinę widać, gdy jedna z wersji ma ponad 70%.'), (v) => Math.max(...v) / 35 > 0.7],
};
export function genome(kind, dna) {
  const L = look(kind, dna),
    plainCol = L.rare < 0;
  return NAMES.map(([title, l]) => ({
    title,
    list: l.map(([g, n, type]) => {
      const v = at(dna, g),
        id = v.map((x) => g.toUpperCase() + LET[x]),
        o = { g, n, type, v, id, code: `${g.toUpperCase()}-${LET[v[0]]}${LET[v[1]]}`, p: v.map((x) => (x / 35) * 100) };
      if (type === 'kolor') {
        o.c = v.map((x) => alleleColor(kind, x, L));
        o.out = css({ h: L.base, q: L.pat, y: L.mane }[g]);
        o.note = !plainCol
          ? _t('Rzadka cecha zakrywa ten kolor, ale młode i tak go odziedziczy.')
          : v[0] === v[1]
            ? _t('Obie wersje takie same.')
            : _t`Przeważa wersja ${v[0] > v[1] ? _t('od matki') : _t('od ojca')} (78%), druga dodaje 22%. Resztę robi gen jasności.`;
      }
      if (type === 'słupek') {
        o.mid = ((v[0] + v[1]) / 70) * 100;
        if (SEEN[g]) o.note = _t`${SEEN[g][0]} Tutaj ${SEEN[g][1](v) && L.rare !== 1 ? _t('widać') : _t('nie widać')}.`;
      }
      if (type === 'wzór') {
        o.t = v.map((x) => (PAT[x] || PAT[0])[0]);
        o.note =
          v[0] === v[1]
            ? _t('Obie wersje takie same, więc młode na pewno to dostanie.')
            : _t`Widać: ${PAT[L.type][0]}. Ukryte: ${PAT[L.other][0]}.`;
      }
      if (type === 'k') {
        o.t = v.map((x) => special(x, kind));
        o.note =
          L.rare >= 0 || L.magic
            ? _t('Cecha jest widoczna.')
            : v.some((x) => special(x, kind) !== _t('zwykły'))
              ? _t('Cecha ukryta. Pokaże się u młodego, które dostanie ją od obojga rodziców.')
              : _t('Nie nosi żadnej rzadkiej cechy.');
      }
      return o;
    }),
  }));
}
// cały zapis genetyczny, do porównywania zwierząt
export const code = (dna) =>
  Object.keys(G)
    .map(
      (g) =>
        g.toUpperCase() +
        at(dna, g)
          .map((x) => LET[x])
          .join(''),
    )
    .join(' ');

/* ---------- przewidywanie młodych: dwa tysiące prób krzyżowania tych dwojga ---------- */
export function forecast(ma, pa, N = 2000) {
  const D = diet(ma.di, ma.dq),
    kinds = ma.k === pa.k ? [ma.k] : [ma.k, pa.k],
    kl = Array(10).fill(0),
    pat = {},
    sum = {},
    T = TRAITS.filter((t) => t[5](ma.k)),
    sp = { [_t('albinos')]: 0, [_t('czarna perła')]: 0, [_t('złote')]: 0, [_t('bajkowy kolor')]: 0 };
  let best = -1;
  for (let i = 0; i < N; i++) {
    const k = kinds[i % kinds.length],
      L = look(k, cross(ma.d, pa.d, k, D)),
      c = klass(L.odds);
    kl[c]++;
    if (c > best) best = c;
    pat[L.type] = (pat[L.type] || 0) + 1;
    if (L.rare >= 0) sp[[_t('albinos'), _t('czarna perła'), _t('złote')][L.rare]]++;
    if (L.magic) sp[_t('bajkowy kolor')]++;
    for (const [id, g, , f] of T) (sum[id] ||= []).push(scale(k, L.dna, g, f));
  }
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
    tr: T.map(([id, , n]) => {
      const l = sum[id].sort((a, b) => a - b),
        q = (u) => l[Math.floor(u * (l.length - 1))];
      return { id, n, lo: q(0.1), mid: q(0.5), hi: q(0.9) };
    }),
    mix: D.mix.map((m) => m.t),
  };
}
