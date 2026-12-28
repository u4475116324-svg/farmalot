// Dane gry: narzędzia, czasy pracy, rośliny, zwierzęta, budynki, katalog zamówień.
import { PRODUCTS } from './przepisy.js';
import { _t, EN } from '../jezyk/t.js';
export const N = 32; // bok wyspy w kratkach

export const TOOLS = {
  hoe: {
    n: _t('Motyka'),
    d: _t('Spulchnia ziemię pod grządki. Rękami trwa to pięć razy dłużej.'),
    price: 18,
    craft: { wood: 2, stone: 1 },
  },
  can: { n: _t('Konewka'), d: _t('Mieści osiem porcji wody. Napełnisz ją przy studni albo stawie.'), price: 22 },
  sickle: { n: _t('Sierp'), d: _t('Zbiór plonów w sekundę zamiast w trzy i pół.'), price: 30, craft: { wood: 1, stone: 2 } },
  basket: { n: _t('Koszyk'), d: _t('Bez niego nie pozbierasz jajek. Przyspiesza też zrywanie jabłek.'), price: 16, craft: { wood: 3 } },
  axe: { n: _t('Siekiera'), d: _t('Do ścinania drzew i karczowania pni.'), price: 35, craft: { wood: 3, stone: 3 } },
  saw: { n: _t('Piła'), d: _t('Ścina drzewo prawie dwa razy szybciej niż siekiera.'), price: 80 },
  pick: { n: _t('Kilof'), d: _t('Rozbija skały na kamień do budowy.'), price: 38, craft: { wood: 3, stone: 4 } },
  hammer: { n: _t('Młotek'), d: _t('Praca na budowie idzie z nim ponad dwa razy szybciej.'), price: 20, craft: { wood: 2, stone: 2 } },
  rope: { n: _t('Lina'), d: _t('Do pętania i prowadzenia dużych zwierząt.'), price: 15, many: 1 },
  bucket: { n: _t('Wiadro'), d: _t('Potrzebne do dojenia krów i kóz.'), price: 24 },
  shears: { n: _t('Nożyce'), d: _t('Do strzyżenia owiec.'), price: 28 },
  fork: {
    n: _t('Widły'),
    d: _t('Ładują obornik ponad dwa razy szybciej i po pięć porcji naraz.'),
    price: 26,
    craft: { wood: 2, stone: 2 },
  },
  scythe: { n: _t('Kosa'), d: _t('Kosisz nią trawę na siano, czyli karmę dla zwierząt.'), price: 32, craft: { wood: 3, stone: 2 } },
  brush: { n: _t('Szczotka'), d: _t('Czyste zwierzę ma lepszą kondycję, więcej daje i jest więcej warte.'), price: 14, craft: { wood: 2 } },
  lupa: {
    n: _t('Lupa hodowcy'),
    d: _t(
      'Dokładnie mierzy zwierzę, przy którym stoisz: siłę, szybkość, wydajność, długość życia i resztę. Pobiera też próbkę dla gabinetu.',
    ),
    price: 40,
    cat: _t('Zagroda i ogród'),
  },
  saddle: {
    n: _t('Siodło'),
    d: _t('Na konia, kucyka, krowę albo alpakę. Przypniesz do niego liny i poprowadzisz kilka zwierząt naraz.'),
    price: 80,
    cat: _t('Wyprawy'),
    many: 1,
  },
  saddle2: {
    n: _t('Siodło robocze'),
    d: _t('Mocne okucia i pasy. Silny koń albo krowa pociągnie z nim dwa razy tyle co ze zwykłym.'),
    price: 240,
    cat: _t('Wyprawy'),
    many: 1,
  },
  lasso: {
    n: _t('Lasso'),
    d: _t('Na duże dzikie zwierzęta. Trzymaj napiętą linę, aż opadną z sił. Silne ciągną, więc rzucajcie we dwoje albo z siodła.'),
    price: 70,
    cat: _t('Wyprawy'),
  },
  net: {
    n: _t('Sieć'),
    d: _t('Rzucasz ją na zwierzę w biegu. Trzyma je przez chwilę, małe dłużej. Jedyny sposób na dzikie ptaki.'),
    price: 45,
    pack: 3,
    cat: _t('Wyprawy'),
    many: 1,
  },
  trap: {
    n: _t('Pułapka'),
    d: _t('Klatka z przynętą. Odejdź i poczekaj, aż coś wejdzie. Wraca do torby po zabraniu zwierzęcia.'),
    price: 60,
    cat: _t('Wyprawy'),
    many: 1,
  },
  cage: {
    n: _t('Klatka juczna'),
    d: _t('Na grzbiet konia, kucyka, krowy, alpaki albo kozy. Mieści małe zwierzę, a owca, koza i świnia zajmują dwa miejsca.'),
    price: 40,
    cat: _t('Wyprawy'),
    many: 1,
  },
};
// ile sekund trwa czynność: gołymi rękami (hand) albo narzędziem; brak hand = bez narzędzia się nie da
export const WORK = {
  till: { hand: 9, hoe: 1.8 },
  sow: { hand: 0.9 },
  water: { can: 1 },
  refill: { can: 1.8 },
  fert: { hand: 1.6 },
  harvest: { hand: 3.5, sickle: 1 },
  chop: { axe: 4.4, saw: 2.6 },
  log: { axe: 1, saw: 0.6 },
  pave: { hand: 0.8 },
  stump: { axe: 4 },
  mine: { pick: 5 },
  apple: { hand: 3.4, basket: 1.7 },
  egg: { basket: 0.8 },
  dung: { hand: 2.2, fork: 0.9 },
  mow: { scythe: 1.3 },
  brush: { brush: 3 },
  pour: { can: 1.6 },
  sellani: { hand: 2.2 },
  feed: { hand: 1 },
  pet: { hand: 1.4 },
  milk: { bucket: 4 },
  shear: { shears: 4.5 },
  carry: { hand: 1 },
  rope: { rope: 2 },
  treat: { hand: 0.8 },
  unpack: { hand: 1.6 },
  deliver: { hand: 1.2 },
  build: { hand: 5, hammer: 2.2 },
  sleep: { hand: 2 },
  quick: { hand: 0 },
  off: { hand: 0.6 },
};
export function best(act, tools) {
  // najszybszy sposób, na jaki cię stać
  let t = null,
    s = 1e9;
  for (const [k, v] of Object.entries(WORK[act]))
    if ((k === 'hand' || tools[k]) && v < s) {
      s = v;
      t = k;
    }
  return t
    ? { tool: t === 'hand' ? null : t, time: s }
    : {
        miss: Object.keys(WORK[act])
          .map((k) => TOOLS[k].n.toLowerCase())
          .join(_t(' albo ')),
      };
}

export const CROPS = {
  carrot: {
    n: _t('marchew'),
    v: 9,
    T: 55,
    c: '#f07a24',
    seed: 12,
    p: [
      [-0.24, -0.24],
      [0.24, -0.22],
      [-0.23, 0.24],
      [0.24, 0.23],
    ],
    s: 0.95,
  },
  beet: {
    n: _t('burak'),
    v: 11,
    T: 70,
    c: '#a3204a',
    seed: 14,
    p: [
      [-0.24, -0.22],
      [0.24, -0.24],
      [0, 0.24],
    ],
    s: 1,
  },
  cabbage: {
    n: _t('kapusta'),
    v: 14,
    T: 90,
    c: '#a9d977',
    seed: 18,
    p: [
      [-0.22, -0.22],
      [0.22, 0.2],
    ],
    s: 1.05,
  },
  tomato: {
    n: _t('pomidor'),
    v: 17,
    T: 110,
    c: '#e5342f',
    seed: 24,
    p: [
      [-0.23, -0.2],
      [0.22, 0.22],
      [0.2, -0.24],
    ],
    s: 0.95,
  },
  corn: {
    n: _t('kukurydza'),
    v: 20,
    T: 130,
    c: '#f7cf3e',
    seed: 28,
    p: [
      [-0.23, -0.2],
      [0.22, 0.05],
      [-0.15, 0.26],
    ],
    s: 0.95,
  },
};
CROPS.wheat = {
  n: _t('pszenica'),
  v: 6,
  T: 80,
  c: '#e3b85c',
  seed: 16,
  pack: 24,
  grain: 1,
  p: [
    [-0.24, -0.22],
    [0.22, -0.24],
    [-0.2, 0.22],
    [0.24, 0.2],
    [0, 0],
  ],
  s: 0.95,
};
CROPS.corn.grain = 1;
export const GOODS = {
  ...CROPS,
  hay: { n: _t('siano'), v: 2, c: '#d9c25a' },
  apple: { n: _t('jabłko'), v: 7, c: '#d92f3a' },
  egg: { n: _t('jajko'), v: 9, c: '#fff7ea' },
  milk: { n: _t('mleko'), v: 24, c: '#e8f3fa' },
  wool: { n: _t('wełna'), v: 32, c: '#fffdf6' },
  dung: { n: _t('obornik'), v: 2, c: '#6b4630' },
  sil: { n: _t('kiszonka'), v: 5, c: '#8a8f3a' },
};
// pasze: z czego się robi (po 3 sztuki), dla kogo, ile wychodzi; działają jak mieszanka swoich składników
export const PASZE = {
  hay: { N: _t('Siano'), d: _t('Dwie kostki na zapas, gdy nie masz kosy albo leży śnieg. Porcja: 2.'), pack: 12, price: 30 },
  pd: {
    N: _t('Pasza dla drobiu'),
    a: ['wheat', 'corn'],
    who: ['hen', 'hen2', 'duck'],
    d: _t('Pszenica z kukurydzą. Młode rosną większe. Porcja: 4.'),
    pack: 10,
    price: 60,
  },
  pb: {
    N: _t('Pasza dla bydła'),
    a: ['hay', 'beet'],
    who: ['cow', 'cowred', 'goat', 'pig'],
    d: _t('Siano z burakiem. Młode są odporniejsze. Porcja: 4.'),
    pack: 10,
    price: 55,
  },
  pk: {
    N: _t('Musli dla koni'),
    a: ['apple', 'carrot'],
    who: ['horse', 'pony'],
    d: _t('Jabłko z marchwią. Młode żyją dłużej. Porcja: 4.'),
    pack: 10,
    price: 60,
  },
  pw: {
    N: _t('Sianokiszonka'),
    a: ['hay', 'cabbage'],
    who: ['sheep', 'alpaca', 'cow', 'cowred'],
    d: _t('Siano z kapustą. Młode mają dłuższe futro. Porcja: 4.'),
    pack: 10,
    price: 50,
  },
};
Object.assign(GOODS, {
  pd: { n: _t('pasza dla drobiu'), v: 4, c: '#e0a83a' },
  pb: { n: _t('pasza dla bydła'), v: 4, c: '#a3405a' },
  pk: { n: _t('musli dla koni'), v: 4, c: '#e07a2e' },
  pw: { n: _t('sianokiszonka'), v: 3, c: '#7fa648' },
});
Object.assign(GOODS, PRODUCTS);
export const raw = (k) => (k === 'sil' ? ['hay', 'cabbage'] : (PASZE[k] && PASZE[k].a) || [k]); // kiszonka działa jak siano z kapustą
export const rawMix = (m) => {
  const o = {};
  for (const k in m || {}) {
    const l = raw(k);
    for (const q of l) o[q] = (o[q] || 0) + m[k] / l.length;
  }
  return o;
};
export const likes = (kind, k) =>
  KINDS[kind].like.includes(k) ||
  (k === 'sil' && KINDS[kind].big && KINDS[kind].like.includes('hay')) ||
  !!(PASZE[k] && PASZE[k].who && PASZE[k].who.includes(kind));
export const worth = (k) => (k.endsWith('*') ? GOODS[k.slice(0, -1)].v * 2 : GOODS[k].v);
export const goodName = (k) => (k.endsWith('*') ? GOODS[k.slice(0, -1)].n + _t(', przetwór') : GOODS[k].n);
export const MATS = {
  wood: { n: _t('drewno'), N: _t('Drewno'), d: _t('Belki i deski na budynki. Zetniesz je też sam.'), pack: 12, price: 40 },
  stone: { n: _t('kamień'), N: _t('Kamień'), d: _t('Na fundamenty. W kamieniołomie jest go pod dostatkiem.'), pack: 10, price: 42 },
  glass: { n: _t('szkło'), N: _t('Szkło'), d: _t('Tafle do szklarni. Tylko ze statku.'), pack: 8, price: 60 },
  pallet: {
    n: _t('palety'),
    N: _t('Palety'),
    d: _t('Każda mieści 60 sztuk i pasuje na widły. W rękach niesiesz jedną, maszyna bierze cały stos. Zrobisz je też w warsztacie.'),
    pack: 6,
    price: 36,
  },
  ladder: {
    n: _t('drabina'),
    N: _t('Drabina'),
    d: _t('Przenosisz ją w rękach i stawiasz, gdzie chcesz. Wejdziesz po niej na wysoki stos worków. Zrobisz ją też w warsztacie.'),
    pack: 1,
    price: 28,
  },
  film: {
    n: _t('folia'),
    N: _t('Folia do balotów'),
    d: _t('Jedna na balot. Owinięty nie psuje się na dworze, a po dobie jest w nim kiszonka.'),
    pack: 10,
    price: 50,
  },
};

// sp: szybkość, big: na linie, reszta na ręce, like: przysmaki, stub: upór
// g: gatunek przy rozmnażaniu, m: samiec, b: młode, br: sekundy do narodzin, pet: zwierzę domowe
export const KINDS = {
  hen2: {
    n: _t('Kura zielononóżka'),
    m: _t('Kogut zielononóżka'),
    b: _t('Kurczak'),
    g: _t('kury'),
    br: 90,
    sp: 1.1,
    like: ['corn', 'wheat', 'cabbage', 'carrot'],
    price: 25,
    egg: 60,
    d: _t('Niesie mniej, ale sama szuka karmy.'),
  },
  hen: {
    n: _t('Kura nioska'),
    m: _t('Kogut'),
    b: _t('Kurczak'),
    g: _t('kury'),
    br: 90,
    sp: 1.1,
    like: ['corn', 'wheat', 'cabbage', 'carrot'],
    price: 32,
    egg: 42,
    d: _t('Znosi dużo jaj.'),
  },
  duck: {
    n: _t('Kaczka'),
    m: _t('Kaczor'),
    b: _t('Kaczątko'),
    g: _t('kaczki'),
    br: 100,
    sp: 1,
    like: ['cabbage', 'corn', 'wheat'],
    price: 28,
    egg: 65,
    d: _t('Znosi jajka i nie rusza grządek.'),
  },
  sheep: {
    n: _t('Owca'),
    m: _t('Baran'),
    b: _t('Jagnię'),
    g: _t('owce'),
    br: 150,
    big: 1,
    sp: 0.6,
    like: ['cabbage', 'hay', 'carrot', 'apple'],
    stub: 0.6,
    price: 110,
    wool: 90,
    d: _t('Wełna co półtorej minuty.'),
  },
  goat: {
    n: _t('Koza'),
    m: _t('Kozioł'),
    b: _t('Koźlę'),
    g: _t('kozy'),
    br: 150,
    big: 1,
    sp: 0.8,
    like: ['cabbage', 'apple', 'hay', 'carrot', 'corn', 'beet'],
    stub: 1,
    price: 120,
    milk: 80,
    d: _t('Mleko i charakterek. Najbardziej uparta.'),
  },
  pig: {
    n: _t('Świnia'),
    m: _t('Knur'),
    b: _t('Prosię'),
    g: _t('świnie'),
    br: 140,
    big: 1,
    sp: 0.6,
    like: ['apple', 'beet', 'corn', 'wheat', 'carrot', 'cabbage', 'tomato'],
    stub: 0.7,
    price: 130,
    d: _t('Zostawia najwięcej obornika.'),
  },
  cowred: {
    n: _t('Krowa polska'),
    m: _t('Byk polski'),
    b: _t('Cielę'),
    g: _t('krowy'),
    br: 200,
    big: 1,
    sp: 0.5,
    like: ['apple', 'hay', 'carrot', 'beet'],
    stub: 0.75,
    price: 190,
    milk: 75,
    d: _t('Spokojna i odporna.'),
  },
  cow: {
    n: _t('Krowa mleczna'),
    m: _t('Byk mleczny'),
    b: _t('Cielę'),
    g: _t('krowy'),
    br: 200,
    big: 1,
    sp: 0.5,
    like: ['apple', 'hay', 'carrot', 'beet'],
    stub: 0.8,
    price: 215,
    milk: 55,
    d: _t('Rekordzistka mleka.'),
  },
  horse: {
    n: _t('Klacz'),
    m: _t('Ogier'),
    b: _t('Źrebię'),
    g: _t('konie'),
    br: 240,
    big: 1,
    sp: 0.8,
    like: ['apple', 'carrot', 'hay'],
    stub: 0.5,
    price: 320,
    ride: 1,
    d: _t('Gdy ci zaufa, dosiądziesz jej i pojedziesz.'),
  },
  pony: {
    n: _t('Kucyk'),
    m: _t('Ogier kucyka'),
    b: _t('Źrebię kucyka'),
    g: _t('kucyki'),
    br: 220,
    big: 1,
    sp: 0.9,
    like: ['apple', 'carrot', 'hay'],
    stub: 0.45,
    price: 260,
    ride: 1,
    d: _t('Mniejszy i wolniejszy od konia, ale trafia się w bajkowych kolorach.'),
  },
  alpaca: {
    n: _t('Alpaka'),
    m: _t('Samiec alpaki'),
    b: _t('Mała alpaka'),
    g: _t('alpaki'),
    br: 180,
    big: 1,
    sp: 0.6,
    like: ['hay', 'carrot', 'apple', 'cabbage'],
    stub: 0.4,
    price: 280,
    wool: 110,
    d: _t('Miękka wełna. Kolory bajkowe są u niej rzadkie i ukryte w genach.'),
  },
  dog: {
    n: _t('Pies'),
    m: _t('Pies'),
    pet: 1,
    sp: 1.4,
    like: ['egg', 'milk'],
    price: 90,
    d: _t('Chodzi za tobą. Kury trzymają się od niego z daleka, a krowy przy nim mniej się upierają.'),
  },
  cat: {
    n: _t('Kot'),
    m: _t('Kot'),
    pet: 1,
    sp: 0.9,
    like: ['milk', 'egg'],
    price: 60,
    d: _t('Pogłaskany poprawia humor: przez półtorej minuty pracujesz szybciej.'),
  },
};
// imię nadane przez gracza: litery, cyfry i kilka znaków, najwyżej 16
export const cleanName = (t) =>
  (typeof t === 'string' ? t : '')
    .replace(/[^\p{L}\p{N} .'-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
export const aniName = (a) => a.nm || kindName(a);
// w środku zdania: imię wielką literą, gatunek małą
export const aniLow = (a) => a.nm || kindName(a).toLowerCase();
// jedno słowo na mały przycisk: imię albo gatunek; po angielsku gatunek stoi na końcu
export const aniWord = (a) => {
  const w = aniLow(a).split(' ');
  return EN && !a.nm ? w[w.length - 1] : w[0];
};
export const kindName = (a) => {
  const K = KINDS[a.k];
  return a.ag !== undefined && K.b ? K.b : a.sx === 'm' ? K.m : K.n;
};
// waga dorosłego zwierzęcia w kilogramach
export const KG = {
  hen2: 2.1,
  hen: 1.9,
  duck: 3,
  sheep: 68,
  goat: 54,
  pig: 190,
  cowred: 560,
  cow: 650,
  horse: 520,
  pony: 210,
  alpaca: 72,
  dog: 21,
  cat: 4,
};
export const FEED = ['hay', 'sil', 'wheat', 'corn', 'cabbage', 'beet', 'carrot', 'tomato', 'apple', 'pd', 'pb', 'pk', 'pw'];

// etapy: materiały na fundament, szkielet, ściany i dach; work: ile razy trzeba popracować na etap
export const STAGES = [_t('fundament'), _t('szkielet'), _t('ściany'), _t('dach')];
export const BUILDS = {
  dom: {
    n: _t('Dom'),
    d: _t('Twój dom z łóżkiem: od 18:00 prześpisz w nim noc.'),
    w: 7,
    d2: 6,
    price: 180,
    need: [{ stone: 8 }, { wood: 12 }, { wood: 10 }, { wood: 8 }],
    work: 3,
  },
  studnia: {
    n: _t('Studnia'),
    d: _t('Woda do konewki. Postaw ją blisko pól, zwierzęta też z niej piją.'),
    w: 2,
    d2: 2,
    price: 45,
    need: [{ stone: 6 }, { stone: 4 }, { wood: 4 }, { wood: 2 }],
    work: 2,
  },
  coop: {
    n: _t('Kurnik'),
    d: _t('Drób sam wraca tu na noc i wychodzi rano. Śpi w cieple, niesie więcej jaj i je ze żłobu. Wejście jest otwarte, bez drzwi.'),
    w: 4,
    d2: 4,
    price: 60,
    need: [{ stone: 4 }, { wood: 6 }, { wood: 6 }, { wood: 4 }],
    work: 2,
  },
  lab: {
    n: _t('Gabinet hodowcy'),
    d: _t('Bada geny zwierząt, od których masz próbkę z lupy. Pokazuje ukryte cechy i pozwala przewidzieć, jakie młode da para.'),
    w: 5,
    d2: 5,
    price: 160,
    need: [{ stone: 8 }, { wood: 8, stone: 4 }, { wood: 6 }, { wood: 4, glass: 4 }],
    work: 3,
  },
  store: {
    n: _t('Magazyn'),
    d: _t(
      'Pusta hala na towar. Układasz w niej worki, palety i baloty własnymi rękami albo maszyną. Nic się tu nie psuje, a stosy mogą być wyższe niż na dworze.',
    ),
    w: 6,
    d2: 5,
    price: 110,
    need: [{ stone: 6 }, { wood: 10 }, { wood: 8 }, { wood: 6 }],
    work: 3,
  },
  silo: {
    n: _t('Silos'),
    d: _t(
      'Mieści 2000 sztuk plonów. Wsypiesz do niego całą wywrotkę, a statek zabierze ładunek hurtem i zapłaci o jedną piątą więcej niż Skup. Musi stać przy nabrzeżu.',
    ),
    w: 5,
    d2: 4,
    price: 320,
    need: [{ stone: 14 }, { wood: 8, stone: 4 }, { stone: 12 }, { wood: 10 }],
    work: 4,
  },
  workshop: {
    n: _t('Warsztat'),
    d: _t('Przy stole zrobisz narzędzia z drewna i kamienia zamiast je kupować.'),
    w: 5,
    d2: 5,
    price: 90,
    need: [{ stone: 8 }, { wood: 8 }, { stone: 6, wood: 4 }, { wood: 6 }],
    work: 3,
  },
  green: {
    n: _t('Szklarnia'),
    d: _t('W środku zaorasz grządki, które rosną dwa razy szybciej i nie wysychają.'),
    w: 6,
    d2: 5,
    price: 130,
    need: [{ stone: 6 }, { wood: 6 }, { glass: 8 }, { glass: 8 }],
    work: 3,
  },
  shed: {
    n: _t('Wiata na maszyny'),
    d: _t('Miejsce na sześć maszyn. Odstawiony tu pojazd dostaje serwis i przez trzy minuty jeździ szybciej.'),
    w: 10,
    d2: 6,
    price: 120,
    need: [{ stone: 6 }, { wood: 14 }, { wood: 6 }, { wood: 12 }],
    work: 3,
  },
  stable: {
    n: _t('Stajnia'),
    d: _t('Konie same wracają tu na noc i na zimę. Boksy, ciepło i miejsce, w którym mogą mieć źrebięta.'),
    w: 8,
    d2: 6,
    price: 170,
    need: [{ stone: 12 }, { wood: 12 }, { stone: 6, wood: 8 }, { wood: 10 }],
    work: 4,
  },
  arena: {
    n: _t('Ujeżdżalnia'),
    d: _t('Jeździj tu na koniu, a będzie się szkolił: wyszkolony biegnie szybciej, nie zrzuca i jest dużo więcej wart.'),
    w: 12,
    d2: 9,
    price: 150,
    need: [{ stone: 6 }, { wood: 10 }, { wood: 8 }, { wood: 4 }],
    work: 2,
  },
  barn: {
    n: _t('Obora'),
    d: _t('Krowy, kozy, owce i świnie same wracają tu na noc i na zimę. Wypoczęte szybciej dają mleko i wełnę.'),
    w: 8,
    d2: 6,
    price: 160,
    need: [{ stone: 10 }, { wood: 12 }, { wood: 12 }, { wood: 10 }],
    work: 4,
  },
};

export const LANDS = [
  { id: 'meadow', x: 0, z: N, name: _t('Łąka: dzikie owce i krowy') },
  { id: 'forest', x: -N, z: 0, name: _t('Las: drewno, świnie i kury') },
  { id: 'quarry', x: 0, z: -N, name: _t('Kamieniołom: kamień i kozy') },
  { id: 'orchard', x: -N, z: N, name: _t('Sad z pasieką i kaczkami'), need: ['meadow', 'forest'] },
  { id: 'hala', x: -N, z: -N, name: _t('Hala: dzikie alpaki i owce'), need: ['quarry', 'forest'] },
  { id: 'marsh', x: -2 * N, z: 0, name: _t('Mokradła: żyzna ziemia, kaczki i świnie'), need: ['forest'] },
  { id: 'steppe', x: -2 * N, z: N, name: _t('Step: dzikie konie i kucyki'), need: ['orchard', 'marsh'] },
  { id: 'dunes', x: -2 * N, z: -N, name: _t('Wydmy: palmy, kozy i krowy'), need: ['hala', 'marsh'] },
];
// szansa na rodzaj kupowanej ziemi
export const LANDW = { meadow: 32, forest: 30, quarry: 14, orchard: 8, hala: 6, marsh: 6, steppe: 2, dunes: 2 };
export const COLORS = ['#c13560', '#f2b92c', '#3f8f8f', '#7c62c9', '#e07a2e', '#4b93b8'];
