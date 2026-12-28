// Przetwórstwo: produkty, stanowiska i przepisy. Sama praca przy stanowiskach jest w gra/przetwory.js.
import { ACT } from '../grafika/ruchy.js';
import { _t } from '../jezyk/t.js';

// v: cena, c: kolor, life: po ilu dobach na dworze się psuje (brak = nie psuje się)
export const PRODUCTS = {
  flour: { n: _t('mąka'), v: 18, c: '#f6efe0', life: 12 },
  sugar: { n: _t('cukier'), v: 33, c: '#ffffff', life: 30 },
  juice: { n: _t('sok jabłkowy'), v: 56, c: '#e8b23a', life: 10 },
  cjuice: { n: _t('sok marchwiowy'), v: 72, c: '#ee7a24', life: 10 },
  sauce: { n: _t('sos pomidorowy'), v: 102, c: '#cf2a22', life: 12 },
  butter: { n: _t('masło'), v: 96, c: '#ffe27a', life: 5 },
  cheese: { n: _t('ser'), v: 160, c: '#f2b92c', life: 14 },
  kraut: { n: _t('kiszona kapusta'), v: 84, c: '#d8dc9a', life: 14 },
  cloth: { n: _t('tkanina'), v: 128, c: '#d9869f' },
  sweater: { n: _t('sweter'), v: 460, c: '#c13560' },
  pasta: { n: _t('makaron'), v: 112, c: '#f0cf72', life: 20 },
  popcorn: { n: _t('popcorn'), v: 78, c: '#fff3c9', life: 4 },
  bread: { n: _t('chleb'), v: 75, c: '#c98a45', life: 4 },
  pie: { n: _t('szarlotka'), v: 390, c: '#d99a4e', life: 3 },
  pizza: { n: _t('pizza'), v: 540, c: '#e06a2e', life: 2 },
};
// act: poza przy pracy, job: napis na przycisku, cap: ile porcji naraz, wood: drewno na jedno rozpalenie
// wait: robi się samo, bez korbki; reszta idzie ręcznie, a po podłączeniu kabla sama
export const STATIONS = {
  zarna: { act: ACT.crank, job: _t('Miel'), cap: 10 },
  prasa: { act: ACT.press, job: _t('Tłocz'), cap: 10 },
  maslnica: { act: ACT.churn, job: _t('Ubijaj'), cap: 10 },
  krosno: { act: ACT.weave, job: _t('Tkaj'), cap: 10 },
  beczka: { act: ACT.toss, job: _t('Kisi się'), put: _t('Wsyp'), cap: 8, wait: 1 },
  piec: { act: ACT.bake, job: _t('Piecze się'), put: _t('Wsuń do pieca'), cap: 8, wait: 1, wood: 1 },
};
// st: stanowisko, i: składniki na porcję, n: ile wychodzi, w: sekundy pracy na porcję, t: sekundy czekania na cały wsad
export const RECIPES = {
  flour: { st: 'zarna', i: { wheat: 3 }, n: 2, w: 2.1 },
  pasta: { st: 'zarna', i: { flour: 2, egg: 2 }, n: 1, w: 2.8 },
  juice: { st: 'prasa', i: { apple: 4 }, n: 1, w: 2.4 },
  cjuice: { st: 'prasa', i: { carrot: 4 }, n: 1, w: 2.4 },
  sauce: { st: 'prasa', i: { tomato: 3 }, n: 1, w: 2.4 },
  sugar: { st: 'prasa', i: { beet: 3 }, n: 2, w: 3.6 },
  butter: { st: 'maslnica', i: { milk: 2 }, n: 1, w: 3.3 },
  cloth: { st: 'krosno', i: { wool: 2 }, n: 1, w: 4 },
  sweater: { st: 'krosno', i: { cloth: 2 }, n: 1, w: 7.2 },
  kraut: { st: 'beczka', i: { cabbage: 3 }, n: 1, t: 240 },
  cheese: { st: 'beczka', i: { milk: 3 }, n: 1, t: 300 },
  popcorn: { st: 'piec', i: { corn: 2 }, n: 1, t: 20 },
  bread: { st: 'piec', i: { flour: 2 }, n: 1, t: 45 },
  pie: { st: 'piec', i: { flour: 2, sugar: 1, butter: 1, egg: 2, apple: 3 }, n: 1, t: 70 },
  pizza: { st: 'piec', i: { flour: 2, sauce: 1, cheese: 1 }, n: 1, t: 60 },
};
// co elektryczna przetwórnia robi z pojedynczego składnika, który przyjedzie taśmą
export const AUTO1 = {};
for (const [k, r] of Object.entries(RECIPES)) {
  const l = Object.keys(r.i);
  if (l.length === 1 && !PRODUCTS[l[0]] && !AUTO1[l[0]]) AUTO1[l[0]] = k;
}
// jedzenie: s: przez ile sekund pracujesz szybciej, p: ile sił wraca na wyprawie
export const FOOD = {
  popcorn: { s: 60, p: 0.35 },
  bread: { s: 120, p: 0.5 },
  juice: { s: 90, p: 0.55 },
  cjuice: { s: 100, p: 0.6 },
  cheese: { s: 150, p: 0.6 },
  pie: { s: 360, p: 1 },
  pizza: { s: 480, p: 1 },
};
