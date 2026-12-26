// Dane gry: narzędzia, czasy pracy, rośliny, zwierzęta, budynki, katalog zamówień.
export const N = 32; // bok wyspy w kratkach

export const TOOLS = {
  hoe: { n: 'Motyka', d: 'Spulchnia ziemię pod grządki. Rękami trwa to pięć razy dłużej.', price: 18, craft: { wood: 2, stone: 1 } },
  can: { n: 'Konewka', d: 'Mieści osiem porcji wody. Napełnisz ją przy studni albo stawie.', price: 22 },
  sickle: { n: 'Sierp', d: 'Zbiór plonów w sekundę zamiast w trzy i pół.', price: 30, craft: { wood: 1, stone: 2 } },
  basket: { n: 'Koszyk', d: 'Bez niego nie pozbierasz jajek. Przyspiesza też zrywanie jabłek.', price: 16, craft: { wood: 3 } },
  axe: { n: 'Siekiera', d: 'Do ścinania drzew i karczowania pni.', price: 35, craft: { wood: 3, stone: 3 } },
  saw: { n: 'Piła', d: 'Ścina drzewo prawie dwa razy szybciej niż siekiera.', price: 80 },
  pick: { n: 'Kilof', d: 'Rozbija skały na kamień do budowy.', price: 38, craft: { wood: 3, stone: 4 } },
  hammer: { n: 'Młotek', d: 'Praca na budowie idzie z nim ponad dwa razy szybciej.', price: 20, craft: { wood: 2, stone: 2 } },
  rope: { n: 'Lina', d: 'Do pętania i prowadzenia dużych zwierząt.', price: 15 },
  bucket: { n: 'Wiadro', d: 'Potrzebne do dojenia krów i kóz.', price: 24 },
  shears: { n: 'Nożyce', d: 'Do strzyżenia owiec.', price: 28 },
};
// ile sekund trwa czynność: gołymi rękami (hand) albo narzędziem; brak hand = bez narzędzia się nie da
export const WORK = {
  till: { hand: 9, hoe: 1.8 }, sow: { hand: 0.9 }, water: { can: 1 }, refill: { can: 1.8 }, fert: { hand: 1.6 }, harvest: { hand: 3.5, sickle: 1 },
  chop: { axe: 5.5, saw: 3.2 }, stump: { axe: 4 }, mine: { pick: 5 }, apple: { hand: 3.4, basket: 1.7 }, egg: { basket: 0.8 }, dung: { hand: 2.2 },
  milk: { bucket: 4 }, shear: { shears: 4.5 }, carry: { hand: 1 }, rope: { rope: 2 }, treat: { hand: 0.8 }, unpack: { hand: 1.6 }, deliver: { hand: 1.2 }, build: { hand: 5, hammer: 2.2 }, sleep: { hand: 2 }, quick: { hand: 0 }, off: { hand: 0.6 },
};
export function best(act, tools) { // najszybszy sposób, na jaki cię stać
  let t = null, s = 1e9; for (const [k, v] of Object.entries(WORK[act])) if ((k === 'hand' || tools[k]) && v < s) { s = v; t = k; }
  return t ? { tool: t === 'hand' ? null : t, time: s } : { miss: Object.keys(WORK[act]).map((k) => TOOLS[k].n.toLowerCase()).join(' albo ') };
}

export const CROPS = {
  carrot: { n: 'marchew', v: 9, T: 55, c: '#f07a24', seed: 12, p: [[-0.24, -0.24], [0.24, -0.22], [-0.23, 0.24], [0.24, 0.23]], s: 0.95 },
  beet: { n: 'burak', v: 11, T: 70, c: '#a3204a', seed: 14, p: [[-0.24, -0.22], [0.24, -0.24], [0, 0.24]], s: 1 },
  cabbage: { n: 'kapusta', v: 14, T: 90, c: '#a9d977', seed: 18, p: [[-0.22, -0.22], [0.22, 0.2]], s: 1.05 },
  tomato: { n: 'pomidor', v: 17, T: 110, c: '#e5342f', seed: 24, p: [[-0.23, -0.2], [0.22, 0.22], [0.2, -0.24]], s: 0.95 },
  corn: { n: 'kukurydza', v: 20, T: 130, c: '#f7cf3e', seed: 28, p: [[-0.23, -0.2], [0.22, 0.05], [-0.15, 0.26]], s: 0.95 },
};
export const GOODS = { ...CROPS, apple: { n: 'jabłko', v: 7, c: '#d92f3a' }, egg: { n: 'jajko', v: 9, c: '#fff7ea' }, milk: { n: 'mleko', v: 24, c: '#e8f3fa' }, wool: { n: 'wełna', v: 32, c: '#fffdf6' }, dung: { n: 'nawóz', v: 2, c: '#6b4630' } };
export const worth = (k) => (k.endsWith('*') ? GOODS[k.slice(0, -1)].v * 2 : GOODS[k].v);
export const goodName = (k) => (k.endsWith('*') ? GOODS[k.slice(0, -1)].n + ', przetwór' : GOODS[k].n);
export const MATS = { wood: { n: 'drewno', N: 'Drewno', d: 'Belki i deski na budynki. Zetniesz je też sam.', pack: 12, price: 40 }, stone: { n: 'kamień', N: 'Kamień', d: 'Na fundamenty. W kamieniołomie jest go pod dostatkiem.', pack: 10, price: 42 }, glass: { n: 'szkło', N: 'Szkło', d: 'Tafle do szklarni. Tylko ze statku.', pack: 8, price: 60 } };

// sp: szybkość, big: na linie, reszta na ręce, like: przysmaki, stub: upór
export const KINDS = {
  hen2: { n: 'Kura zielononóżka', sp: 1.1, like: ['corn', 'cabbage', 'carrot'], price: 25, egg: 60, d: 'Niesie mniej, ale sama szuka karmy.' },
  hen: { n: 'Kura leghorn', sp: 1.1, like: ['corn', 'cabbage', 'carrot'], price: 32, egg: 42, d: 'Dużo białych jaj.' },
  duck: { n: 'Kaczka', sp: 1, like: ['cabbage', 'corn'], price: 28, egg: 65, d: 'Znosi jajka i nie rusza grządek.' },
  sheep: { n: 'Owca', big: 1, sp: 0.6, like: ['cabbage', 'carrot', 'apple'], stub: 0.6, price: 110, wool: 90, d: 'Wełna co półtorej minuty.' },
  goat: { n: 'Koza', big: 1, sp: 0.8, like: ['cabbage', 'apple', 'carrot', 'corn', 'beet'], stub: 1, price: 120, milk: 80, d: 'Mleko i charakterek. Najbardziej uparta.' },
  pig: { n: 'Świnia', big: 1, sp: 0.6, like: ['apple', 'beet', 'corn', 'carrot', 'cabbage', 'tomato'], stub: 0.7, price: 130, d: 'Zostawia najwięcej nawozu.' },
  cowred: { n: 'Krowa polska czerwona', big: 1, sp: 0.5, like: ['apple', 'carrot', 'beet'], stub: 0.75, price: 190, milk: 75, d: 'Spokojna i odporna.' },
  cow: { n: 'Krowa czarno-biała', big: 1, sp: 0.5, like: ['apple', 'carrot', 'beet'], stub: 0.8, price: 215, milk: 55, d: 'Rekordzistka mleka.' },
};

// etapy: materiały na fundament, szkielet, ściany i dach; work: ile razy trzeba popracować na etap
export const STAGES = ['fundament', 'szkielet', 'ściany', 'dach'];
export const BUILDS = {
  coop: { n: 'Kurnik', d: 'Zanieś kury do środka: niosą się tu dwa razy szybciej i nie chodzą po grządkach.', w: 4, d2: 4, price: 60, need: [{ stone: 4 }, { wood: 6 }, { wood: 6 }, { wood: 4 }], work: 2 },
  workshop: { n: 'Warsztat', d: 'Przy stole zrobisz narzędzia z drewna i kamienia zamiast je kupować.', w: 5, d2: 5, price: 90, need: [{ stone: 8 }, { wood: 8 }, { stone: 6, wood: 4 }, { wood: 6 }], work: 3 },
  green: { n: 'Szklarnia', d: 'W środku zaorasz grządki, które rosną dwa razy szybciej i nie wysychają.', w: 6, d2: 5, price: 130, need: [{ stone: 6 }, { wood: 6 }, { glass: 8 }, { glass: 8 }], work: 3 },
  barn: { n: 'Obora', d: 'Krowy, kozy i owce w boksach szybciej dają mleko i wełnę.', w: 8, d2: 6, price: 160, need: [{ stone: 10 }, { wood: 12 }, { wood: 12 }, { wood: 10 }], work: 4 },
};

export const LANDS = [
  { id: 'meadow', x: 0, z: N, name: 'Łąka: dzikie owce i krowy', price: 280 },
  { id: 'forest', x: -N, z: 0, name: 'Las: drewno, świnie i kury', price: 340 },
  { id: 'quarry', x: 0, z: -N, name: 'Kamieniołom: kamień i kozy', price: 420 },
  { id: 'orchard', x: -N, z: N, name: 'Sad z pasieką i kaczkami', price: 600, need: ['meadow', 'forest'] },
];
export const COLORS = ['#c13560', '#f2b92c', '#3f8f8f', '#7c62c9', '#e07a2e', '#4b93b8'];
