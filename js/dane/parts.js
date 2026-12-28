// Katalog komponentów do budowania. y=0 to spód elementu, środek kratki w 0,0. Obrót r=0 patrzy w stronę +z.
import * as THREE from 'three';
import * as K from '../grafika/models.js';
import { Kit, M, inst, instDepth, putY } from '../grafika/engine.js';
import { TOOLS, CROPS, MATS, KINDS, BUILDS, GOODS, PASZE } from './data.js';
import { goodModel } from '../grafika/goods.js';
import { VEH, vehicle, ladderG } from '../grafika/vehicles.js';
import { DRAW } from '../grafika/stanowiska.js';
import { wholeModel } from '../grafika/buildings.js';
import { _t } from '../jezyk/t.js';

const { WOOD, DWOOD, BEET } = K;
// h: wysokość; step: można na tym stanąć i budować wyżej; solid: blokuje przejście; pass: gracz przechodzi, zwierzęta nie
const MUR = (g) => {
  g.box(0, 0, 0.36, 0.4, 0.27, 0.32, '#b0aca8', { ch: 0.05 });
  g.box(0, 0.26, 0.35, 0.36, 0.26, 0.34, '#9f9c9a', { ch: 0.05 });
  g.box(0, 0.5, 0.36, 0.46, 0.1, 0.32, '#c2bbb5', { ch: 0.02 });
};
export const PARTS = {
  fence: {
    n: _t('Płot'),
    d: _t('Zamknięty krąg z ogrodzenia sam staje się zagrodą. Do słupka przywiążesz linę.'),
    cat: _t('Ogrodzenia'),
    pack: 16,
    price: 20,
    h: 0.7,
    solid: 1,
    link: 1,
    draw: ({ g }, still) => {
      g.box(0, 0, 0, 0.16, 0.7, 0.16, '#c99762');
      if (still) {
        for (const x of [-0.45, 0.45]) g.box(x, 0, 0, 0.14, 0.64, 0.14, '#c99762');
        for (const y of [0.22, 0.46]) g.box(0, y, 0, 1.0, 0.1, 0.07, '#d9ab77');
      }
    },
  },
  gate: {
    n: _t('Furtka'),
    d: _t('Wąskie przejście w ogrodzeniu dla ludzi i zwierząt na linie.'),
    cat: _t('Ogrodzenia'),
    pack: 2,
    price: 14,
    h: 0.7,
    pass: 1,
    link: 1,
    draw: ({ g }, still) => {
      if (still) {
        for (const x of [-0.45, 0.45]) g.box(x, 0, 0, 0.16, 0.8, 0.16, DWOOD);
        for (const y of [0.18, 0.46]) g.box(0, y, 0, 0.76, 0.11, 0.07, '#f2b92c');
        g.box(0, 0.32, 0, 0.8, 0.09, 0.06, '#f2b92c', { rz: 0.35 });
      }
    },
  },
  brama: {
    n: _t('Brama'),
    d: _t('Szeroka na trzy kratki, przejadą nią maszyny. Zwierzęta luzem nie przejdą. Przyciskiem Obróć ustawisz kierunek.'),
    cat: _t('Ogrodzenia'),
    pack: 1,
    price: 26,
    h: 0.8,
    pass: 1,
    link: 1,
    wide: 1,
    draw: ({ g }, still) => {
      for (const s of [-1, 1]) {
        g.box(s * 1.42, 0, 0, 0.2, 1.05, 0.2, DWOOD);
        g.box(s * 1.42, 1.05, 0, 0.26, 0.09, 0.26, BEET);
      }
      if (still) for (const y of [0.16, 0.42, 0.68]) g.box(0, y, 0, 2.7, 0.11, 0.07, '#d9ab77');
    },
  },
  bramb: { n: _t('Brama'), hid: 1, h: 0.1, pass: 1, link: 1, wide: 1, draw: ({ g }) => g.box(0, -0.2, 0, 0.1, 0.1, 0.1, DWOOD) },
  hedge: {
    n: _t('Żywopłot'),
    d: _t('Zielone ogrodzenie. Zamyka zagrodę tak samo jak płot.'),
    cat: _t('Ogrodzenia'),
    pack: 10,
    price: 24,
    h: 0.9,
    solid: 1,
    link: 1,
    draw: ({ l }, still) => {
      l.blob(0, -0.04, 0, 0.66, 0.92, 0.66, '#5aa548', { sw: 0.02 });
      if (still) for (const s of [-1, 1]) l.blob(s * 0.3, -0.04, 0.02, 0.5, 0.84, 0.58, '#529b41', { sw: 0.02, ry: 0.1 });
    },
  },
  murek: {
    n: _t('Kamienny murek'),
    d: _t('Najtrwalsze ogrodzenie zagrody.'),
    cat: _t('Ogrodzenia'),
    pack: 10,
    price: 30,
    h: 0.7,
    solid: 1,
    link: 1,
    draw: ({ g }, still) => {
      g.box(0, 0, 0, 0.52, 0.3, 0.52, '#a8a5a2', { ch: 0.05 });
      g.box(0, 0.29, 0, 0.48, 0.28, 0.48, '#b4b0ab', { ch: 0.05 });
      g.box(0, 0.56, 0, 0.58, 0.12, 0.58, '#c9c2bc', { ch: 0.03 });
      if (still) for (const s of [-1, 1]) g.at(0, 0, 0, (s * Math.PI) / 2, (g) => MUR(g));
    },
  },
  chest: {
    n: _t('Skrzynia'),
    d: _t('Schowek na 120 sztuk plonów, nasion, materiałów i części. Taśma może wrzucać do niej plony.'),
    cat: _t('Zagroda i ogród'),
    pack: 1,
    price: 30,
    h: 0.6,
    solid: 1,
    face: 1,
    draw: ({ g }) => {
      g.box(0, 0.04, 0, 0.86, 0.36, 0.58, WOOD);
      g.box(0, 0.4, 0, 0.9, 0.2, 0.62, '#d9a066', { ch: 0.08 });
      for (const s of [-0.3, 0.3]) g.box(s, 0.03, 0, 0.09, 0.59, 0.64, DWOOD, { ch: 0.03 });
      g.box(0, 0.32, 0.31, 0.16, 0.16, 0.05, '#f2b92c', { ch: 0.02 });
      for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * 0.36, 0, b * 0.22, 0.12, 0.06, 0.12, DWOOD);
    },
  },
  trough: {
    n: _t('Koryto'),
    d: _t('Nasyp siana, zboża albo warzyw. Zwierzęta w zagrodzie jedzą z niego same, a najedzona para ma młode.'),
    cat: _t('Zagroda i ogród'),
    pack: 1,
    price: 18,
    h: 0.4,
    solid: 1,
    draw: ({ g }) => {
      g.box(0, 0.1, 0, 0.96, 0.12, 0.5, WOOD);
      for (const s of [-1, 1]) {
        g.box(0, 0.16, s * 0.24, 0.98, 0.26, 0.07, WOOD);
        g.box(s * 0.46, 0, 0, 0.1, 0.42, 0.56, DWOOD);
      }
    },
  },
  poidlo: {
    n: _t('Poidło'),
    d: _t('Napełniasz je konewką. W kurniku, oborze i stajni woda jest na miejscu.'),
    cat: _t('Zagroda i ogród'),
    pack: 1,
    price: 16,
    h: 0.4,
    solid: 1,
    draw: ({ g }) => {
      g.box(0, 0, 0, 0.92, 0.12, 0.62, '#8b949a');
      for (const s of [-1, 1]) {
        g.box(0, 0.1, s * 0.29, 0.94, 0.28, 0.08, '#aab3b8');
        g.box(s * 0.44, 0.1, 0, 0.08, 0.28, 0.6, '#aab3b8');
      }
    },
  },
  sc_zwir: {
    n: _t('Ścieżka żwirowa'),
    d: _t('Tania nawierzchnia. Idziesz i jedziesz po niej szybciej, a trawa się nie wydeptuje.'),
    cat: _t('Ścieżki'),
    pack: 20,
    price: 14,
    h: 0.04,
    flat: 1,
    // samo podłoże rysuje ziemia (engine.js, U.road), tu są tylko kamyki; na obrazku w sklepie cała płytka
    draw: ({ g, r }, still) => {
      if (still) g.box(0, -0.03, 0, 1, 0.06, 1, '#c9b99b', { ch: 0, ao: 0 });
      for (let i = 0; i < 9; i++)
        g.box(
          -0.36 + (i % 3) * 0.36 + (r() - 0.5) * 0.2,
          0.025,
          -0.36 + ((i / 3) | 0) * 0.36 + (r() - 0.5) * 0.2,
          0.13,
          0.03,
          0.11,
          i % 2 ? '#b3a284' : '#ddcfb3',
          { ry: r() * 3, ch: 0 },
        );
    },
  },
  sc_kam: {
    n: _t('Chodnik z kamienia'),
    d: _t('Równe płyty. Najszybsza nawierzchnia dla ludzi i maszyn.'),
    cat: _t('Ścieżki'),
    pack: 16,
    price: 30,
    h: 0.05,
    flat: 1,
    draw: ({ g }, still) => {
      if (still) g.box(0, -0.03, 0, 1, 0.05, 1, '#8f8b86', { ch: 0, ao: 0 });
      for (const [x, z, w, d, c] of [
        [-0.25, -0.25, 0.46, 0.46, '#b9b4ae'],
        [0.25, -0.3, 0.46, 0.36, '#aaa59f'],
        [-0.3, 0.25, 0.36, 0.46, '#a7a29d'],
        [0.21, 0.2, 0.54, 0.54, '#c2bdb6'],
      ])
        g.box(x, 0, z, w, 0.055, d, c, { ch: 0.015 });
    },
  },
  sc_des: {
    n: _t('Pomost z desek'),
    d: _t('Drewniane deski, dobre na błoto przy zagrodach.'),
    cat: _t('Ścieżki'),
    pack: 16,
    price: 24,
    h: 0.06,
    flat: 1,
    draw: ({ g }) => {
      for (const x of [-0.36, 0.36]) g.box(x, -0.03, 0, 0.1, 0.05, 1, DWOOD, { ch: 0 });
      for (let i = 0; i < 4; i++) g.box(0, 0.015, -0.375 + i * 0.25, 0.98, 0.05, 0.22, i % 2 ? WOOD : '#d0995f', { ch: 0.012 });
    },
  },
  sc_plan: {
    n: _t('Plan ścieżki'),
    d: '',
    h: 0.02,
    flat: 1,
    hid: 1,
    draw: ({ g }) => {
      for (const s of [-1, 1]) {
        g.box(s * 0.42, 0, 0, 0.05, 0.03, 0.5, '#ffffff', { ch: 0, ao: 0 });
        g.box(0, 0, s * 0.42, 0.5, 0.03, 0.05, '#ffffff', { ch: 0, ao: 0 });
      }
      g.box(0, 0, 0, 0.16, 0.03, 0.16, '#f2b92c', { ch: 0, ao: 0 });
    },
  },
  plot: { n: _t('Grządka'), d: '', h: 0.1, flat: 1, hid: 1, draw: (k) => K.soil(k, 0, 0, 0.94, 0.94) },
  lamp: {
    n: _t('Latarnia'),
    d: _t('Świeci wieczorem i w nocy.'),
    cat: _t('Zagroda i ogród'),
    pack: 3,
    price: 18,
    h: 1.4,
    solid: 1,
    draw: (k) => {
      K.lantern(k, -0.1, 0, 1.45);
    },
  },
  turbine: {
    n: _t('Wiatraczek'),
    d: _t('Daje prąd zależnie od wiatru. Połącz go kablem z urządzeniami.'),
    cat: _t('Prąd i woda'),
    pack: 1,
    price: 60,
    h: 2.6,
    solid: 1,
    mech: 1,
    draw: ({ g }, still) => {
      K.pole(g, 2.45);
      g.box(0, 2.42, 0, 0.24, 0.22, 0.42, '#e6ecef');
      if (still) {
        g.box(0, 2.44, 0.26, 0.2, 0.2, 0.2, BEET);
        for (let i = 0; i < 3; i++) g.box(0, 2.54, 0.28, 0.2, 1.0, 0.06, '#ffffff', { rz: i * 2.094, ao: 0 });
      }
    },
  },
  solar: {
    n: _t('Panel słoneczny'),
    d: _t('Daje prąd w dzień, najwięcej w południe i bez chmur. Nocą nic.'),
    cat: _t('Prąd i woda'),
    pack: 1,
    price: 90,
    h: 0.9,
    solid: 1,
    mech: 1,
    draw: ({ g }) => {
      for (const s of [-1, 1]) {
        g.box(s * 0.32, 0, 0.26, 0.07, 0.34, 0.07, '#8b949a', { ch: 0.01 });
        g.box(s * 0.32, 0, -0.26, 0.07, 0.68, 0.07, '#8b949a', { ch: 0.01 });
      }
      g.box(0, 0.47, 0, 0.98, 0.06, 0.92, '#dfe6e8', { rx: 0.58, ch: 0.01 });
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          const v = -0.28 + j * 0.28;
          g.box(
            -0.31 + i * 0.31,
            0.535 - v * Math.sin(0.58),
            v * Math.cos(0.58) + 0.02,
            0.28,
            0.02,
            0.255,
            (i + j) % 2 ? '#24508f' : '#2f64ad',
            { rx: 0.58, ch: 0 },
          );
        }
    },
  },
  aku: {
    n: _t('Akumulator'),
    d: _t('Zbiera nadwyżkę prądu i oddaje ją, gdy nie wieje albo jest noc.'),
    cat: _t('Prąd i woda'),
    pack: 1,
    price: 120,
    h: 0.75,
    solid: 1,
    mech: 1,
    draw: ({ g }) => {
      g.box(0, 0, 0, 0.8, 0.1, 0.6, '#6f7a80');
      g.box(0, 0.1, 0, 0.74, 0.52, 0.54, '#3f8f8f', { ch: 0.05 });
      g.box(0, 0.6, 0, 0.78, 0.08, 0.58, '#fff4e6', { ch: 0.02 });
      g.box(-0.2, 0.67, 0, 0.13, 0.1, 0.13, '#e5342f');
      g.box(0.2, 0.67, 0, 0.13, 0.1, 0.13, '#4a5257');
      g.box(0, 0.18, 0.275, 0.56, 0.36, 0.02, '#22282b', { ch: 0 });
    },
  },
  pompa: {
    n: _t('Pompa'),
    d: _t(
      'Postaw najwyżej 6 kratek od studni albo stawu. Wtłacza wodę do rur. Bez prądu wystarcza na jeden zraszacz, z prądem na kilka. Ze stawu weźmie więcej niż ze studni.',
    ),
    cat: _t('Prąd i woda'),
    pack: 1,
    price: 70,
    h: 0.7,
    solid: 1,
    need: 1,
    mech: 1,
    draw: ({ g }) => {
      g.box(0, 0, 0, 0.82, 0.1, 0.62, '#8b8480');
      g.cyl(-0.14, 0.1, 0, 0.26, 0.24, 0.42, '#4b93b8', 10);
      g.box(-0.14, 0.5, 0, 0.34, 0.08, 0.34, '#dfe6e8', { ch: 0.02 });
      g.box(0.22, 0.12, 0, 0.3, 0.26, 0.28, '#f2b92c', { ch: 0.04 });
      g.box(0.22, 0.2, 0.2, 0.12, 0.12, 0.26, '#6f7a80');
    },
  },
  zbiornik: {
    n: _t('Zbiornik na wodę'),
    d: _t('Mieści zapas wody i trzyma ciśnienie w rurach, gdy pompa nie nadąża. Zbiera też deszcz.'),
    cat: _t('Prąd i woda'),
    pack: 1,
    price: 85,
    h: 1.7,
    solid: 1,
    mech: 1,
    draw: ({ g }) => {
      for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * 0.3, 0, b * 0.3, 0.09, 0.6, 0.09, DWOOD, { ch: 0.01 });
      g.box(0, 0.56, 0, 0.84, 0.08, 0.84, WOOD);
      g.cyl(0, 0.64, 0, 0.4, 0.4, 0.82, '#aab3b8', 12);
      for (const y of [0.74, 1.3]) g.cyl(0, y, 0, 0.42, 0.42, 0.06, '#7f898f', 12);
      g.cyl(0, 1.46, 0, 0.43, 0.08, 0.2, '#4b93b8', 12);
    },
  },
  kabel: {
    n: _t('Kabel'),
    d: _t('Biegnie pod ziemią, więc nie zajmuje miejsca. Wybierz go w budowaniu, wskaż początek i koniec.'),
    cat: _t('Prąd i woda'),
    pack: 20,
    price: 16,
    h: 0.2,
    net: 1,
    draw: ({ g }) => {
      for (let i = 0; i < 3; i++) g.cyl(0, i * 0.09, 0, 0.36 - i * 0.03, 0.36 - i * 0.03, 0.08, i % 2 ? '#22282b' : '#3b4145', 14);
      g.cyl(0, 0.26, 0, 0.14, 0.14, 0.02, '#f2b92c', 10);
      g.box(0.34, 0.1, 0.12, 0.3, 0.07, 0.07, '#f2b92c', { ry: 0.5 });
    },
  },
  rura: {
    n: _t('Rura'),
    d: _t('Biegnie pod ziemią i rozprowadza wodę z pompy albo zbiornika. Długie odcinki gubią trochę ciśnienia.'),
    cat: _t('Prąd i woda'),
    pack: 20,
    price: 20,
    h: 0.2,
    net: 1,
    draw: ({ g }) => {
      for (const [x, y] of [
        [-0.2, 0.05],
        [0, 0.05],
        [0.2, 0.05],
        [-0.1, 0.22],
        [0.1, 0.22],
      ]) {
        g.box(x, y, 0, 0.17, 0.17, 0.9, '#4b93b8', { ch: 0.05 });
        g.box(x, y + 0.035, 0.455, 0.1, 0.1, 0.01, '#22384a', { ch: 0 });
      }
    },
  },
  sprinkler: {
    n: _t('Zraszacz'),
    d: _t('Podlewa grządki dwie kratki dookoła. Nie potrzebuje prądu, tylko wody z rury. Przy słabym ciśnieniu sięga bliżej.'),
    cat: _t('Prąd i woda'),
    pack: 2,
    price: 50,
    h: 0.6,
    solid: 1,
    range: 2,
    need: 2,
    mech: 1,
    draw: ({ g }, still) => {
      g.cyl(0, 0, 0, 0.3, 0.26, 0.14, '#8b8480', 8);
      g.cyl(0, 0.12, 0, 0.1, 0.08, 0.36, '#4a5257', 7);
      g.box(0.2, 0.05, 0.12, 0.16, 0.2, 0.16, '#f2b92c');
      if (still) {
        g.box(0, 0.54, 0, 0.62, 0.07, 0.09, '#4b93b8');
        g.cyl(0, 0.46, 0, 0.09, 0.07, 0.12, '#4b93b8', 7);
      }
    },
  },
  belt: {
    n: _t('Taśma'),
    d: _t('Wiezie towar w stronę, w którą idziesz przy układaniu. Prądu nie potrzebuje.'),
    cat: _t('Mechanizmy'),
    pack: 12,
    price: 48,
    h: 0.34,
    face: 1,
    flat: 1,
    belt: 1,
    draw: ({ g }, still) => {
      g.box(0, 0.12, 0, 0.74, 0.12, 1.0, '#3b4145', { ch: 0.01 });
      for (const s of [-1, 1]) {
        g.box(s * 0.42, 0.08, 0, 0.09, 0.22, 1.0, '#f2b92c', { ch: 0.02 });
        for (const z of [-0.36, 0.36]) g.box(s * 0.38, 0, z, 0.1, 0.12, 0.1, '#6f7a80');
      }
      if (still)
        for (const s of [-1, 1])
          for (const z of [-0.2, 0.2]) g.box(s * 0.12, 0.24, z, 0.34, 0.012, 0.09, '#ffd64a', { ry: s * 0.7, ch: 0 });
    },
  },
  arm: {
    n: _t('Ramię'),
    d: _t('Zbiera dojrzałe grządki dookoła i odkłada przed siebie: na taśmę, do przetwórni albo skupu.'),
    cat: _t('Mechanizmy'),
    pack: 1,
    price: 110,
    h: 1.6,
    solid: 1,
    range: 1,
    need: 1,
    face: 1,
    mech: 1,
    draw: ({ g }, still) => {
      g.cyl(0, 0, 0, 0.42, 0.38, 0.12, '#8b8480', 9);
      g.box(0, 0.02, 0.4, 0.2, 0.1, 0.16, '#ffd64a');
      if (still) {
        g.cyl(0, 0.1, 0, 0.28, 0.24, 0.24, '#4a5257', 9);
        g.box(0, 0.3, 0, 0.3, 0.3, 0.3, '#f28c28');
        g.box(0, 0.46, 0.0, 0.17, 0.92, 0.17, '#f28c28', { rx: -0.25 });
        g.box(0, 1.28, -0.24, 0.13, 0.8, 0.13, '#f28c28', { rx: 1.95 });
        g.box(0, 0.78, 0.52, 0.3, 0.1, 0.12, '#4a5257');
        for (const s of [-1, 1]) g.box(s * 0.15, 0.64, 0.52, 0.04, 0.16, 0.12, '#4a5257');
      }
    },
  },
  mill: {
    n: _t('Przetwórnia'),
    d: _t(
      'Na prąd i taśmę. Sama robi z pszenicy mąkę, z jabłek sok, z pomidorów sos i tak dalej. Bierze towar z taśmy albo z ramienia, a gotowy wydaje przodem.',
    ),
    cat: _t('Mechanizmy'),
    pack: 1,
    price: 140,
    h: 1.3,
    solid: 1,
    need: 1,
    face: 1,
    mech: 1,
    draw: ({ g, w }) => {
      g.box(0, 0, 0, 0.99, 0.14, 0.99, '#6f7a80');
      g.box(0, 0.12, -0.02, 0.9, 0.92, 0.86, '#3f8f8f', { ch: 0.07 });
      g.box(0, 1.02, -0.02, 0.96, 0.1, 0.92, '#fff4e6');
      g.cyl(-0.2, 1.1, -0.12, 0.12, 0.27, 0.26, '#c9d2d6', 8);
      g.cyl(0.26, 1.1, -0.2, 0.08, 0.08, 0.42, '#4a5257', 8);
      g.box(0, 0.16, 0.41, 0.6, 0.42, 0.06, '#22282b');
      g.box(0, 0.62, 0.42, 0.44, 0.26, 0.05, '#fff4e6');
      w.box(0.1, 0.7, 0.45, 0.1, 0.1, 0.03, '#ffd27a');
      w.box(-0.1, 0.7, 0.45, 0.1, 0.1, 0.03, '#7be08a');
    },
  },
};
// nawierzchnie: przyspieszenie, przepis na warsztat i kolor pyłu
export const PATHS = {
  sc_zwir: { fast: 1.12, make: 12, craft: { stone: 2 }, c: '#d8c9a8' },
  sc_kam: { fast: 1.18, make: 8, craft: { stone: 4 }, c: '#b9b4ae' },
  sc_des: { fast: 1.14, make: 8, craft: { wood: 4 }, c: '#e8c495' },
};
// stanowiska do przetwarzania: co się przy nich robi, jest w przepisy.js, a modele w grafika/stanowiska.js
for (const [k, n, d, price, craft, h] of [
  ['zarna', _t('Młynek'), _t('Kręcisz korbą: z pszenicy wychodzi mąka, a z mąki i jajek makaron.'), 70, { wood: 6, stone: 6 }, 1],
  ['prasa', _t('Prasa'), _t('Wyciska sok z jabłek i marchwi, sos z pomidorów i cukier z buraków.'), 90, { wood: 12, stone: 3 }, 1],
  ['maslnica', _t('Maselnica'), _t('Ubijasz w niej mleko na masło.'), 60, { wood: 9 }, 1],
  ['krosno', _t('Krosno'), _t('Z wełny tka tkaninę, a z tkaniny swetry, najdroższą rzecz z zagrody.'), 130, { wood: 16 }, 1.15],
  ['beczka', _t('Beczka'), _t('Kapusta kisi się w niej sama, a mleko dojrzewa na ser. Trwa to kilka godzin gry.'), 55, { wood: 9 }, 0.9],
  [
    'piec',
    _t('Piec'),
    _t('Piecze chleb, szarlotkę, pizzę i popcorn. Na każde rozpalenie bierze kawałek drewna z torby.'),
    150,
    { stone: 18, wood: 4 },
    1.35,
  ],
])
  PARTS[k] = { n, d, cat: _t('Przetwórstwo'), pack: 1, price, craft, h, solid: 1, face: 1, mech: 1, stn: 1, draw: DRAW[k] };
export const ORDER = Object.keys(PARTS).filter((k) => !PARTS[k].hid);

const kitCache = new Map();
export const flushParts = () => kitCache.clear();
export function geos(id, still) {
  // siatki jednego elementu, wspólne dla wszystkich egzemplarzy
  const key = id + (still ? '!' : '');
  let r = kitCache.get(key);
  if (!r) {
    const k = new Kit(id.length * 5 + 3);
    (PARTS[id] ? PARTS[id].draw : EXTRA[id])(k, still);
    r = [
      [k.g, id === 'rock' || id.startsWith('t_') ? M.top : M.solid],
      [k.l, M.leaf],
      [k.w, M.glow],
      [k.q, M.glass],
    ]
      .filter((q) => q[0].p.length)
      .map(([a, mat]) => ({ geo: a.geometry(), mat }));
    kitCache.set(key, r);
  }
  return r;
}
export const model = (id, still = true, mat) => {
  const G = new THREE.Group();
  for (const p of geos(id, still)) {
    const m = new THREE.Mesh(p.geo, mat || p.mat);
    m.castShadow = !mat;
    m.receiveShadow = !mat;
    G.add(m);
  }
  return G;
};

// rzeczy, których się nie zamawia, ale rysuje się je tak samo
export const EXTRA = {
  rail: ({ g }) => {
    for (const y of [0.22, 0.46]) g.box(0, y, 0.25, 0.07, 0.1, 0.5, '#d9ab77');
  },
  murseg: ({ g }) => MUR(g),
  hedgeseg: ({ l }) => l.blob(0, -0.04, 0.36, 0.56, 0.84, 0.5, '#529b41', { sw: 0.02 }),
  gatepost: ({ g }) => {
    for (const x of [-0.45, 0.45]) g.box(x, 0, 0, 0.16, 0.8, 0.16, DWOOD);
  },
  cleat: ({ g }) => {
    for (const s of [-1, 1]) g.box(s * 0.12, 0, 0, 0.34, 0.014, 0.09, '#ffd64a', { ry: s * 0.7, ch: 0, ao: 0 });
  },
  crate: ({ g }) => {
    g.box(0, 0, 0, 0.5, 0.26, 0.42, '#ffffff');
    for (const b of [-1, 1]) g.box(0, 0.13, b * 0.2, 0.53, 0.09, 0.05, '#fff4e6');
  },
  fill: ({ g }) => {
    for (let i = 0; i < 6; i++) g.blob(-0.15 + (i % 3) * 0.15, 0.2, -0.09 + ((i / 3) | 0) * 0.18, 0.18, 0.18, 0.18, '#ffffff', { j: 0.1 });
  },
  egg: ({ g }) => {
    g.box(0, 0, 0, 0.3, 0.07, 0.3, '#d9b86a');
    g.blob(0, 0.04, 0, 0.17, 0.22, 0.17, '#fff7ea');
  },
  pallet: (k) => K.pallet(k),
  dung: (k) => K.dungG(k),
  woda: ({ g }) => g.quad(0, 0.3, 0, 0.82, 0.5, '#4fb6c4', { j: 0 }),
  mown: ({ g }) => g.quad(0, 0.012, 0, 0.98, 0.98, '#b9dc74', { j: 0.03 }),
  feed: ({ g }) => {
    g.box(0, 0.2, 0, 0.84, 0.14, 0.4, '#d9c25a', { ch: 0.04 });
    for (let i = 0; i < 5; i++) g.box(-0.32 + i * 0.16, 0.33, (i % 2) * 0.12 - 0.06, 0.22, 0.03, 0.05, '#ecd97a', { ry: i, ch: 0 });
  },
  stump: ({ g }) => {
    g.cyl(0, -0.02, 0, 0.27, 0.21, 0.24, '#8a5b3b', 7);
    g.cyl(0, 0.21, 0, 0.18, 0.18, 0.03, '#e2b98a', 7);
  },
  rock: (k) => K.rock(k, 0, 0, 1.15, '#a19d9a'),
};
for (const t of ['round', 'pine', 'birch', 'apple', 'gold']) EXTRA['t_' + t] = (k) => K.tree(k, 0, 0, t, 1);

// jednorodna partia egzemplarzy
export class Batch {
  constructor(root, id, tint) {
    this.root = root;
    this.id = id;
    this.tint = tint;
    this.cap = 0;
    this.m = [];
    this.n = 0;
    this.c = new THREE.Color();
  }
  set(a) {
    if (a.length > this.cap) {
      for (const m of this.m) {
        this.root.remove(m);
        m.dispose();
      }
      this.cap = Math.max(32, a.length * 2);
      this.m = geos(this.id).map((p) => {
        const m = new THREE.InstancedMesh(p.geo, inst(p.mat, this.tint), this.cap);
        m.customDepthMaterial = instDepth;
        m.castShadow = p.mat !== M.glow && p.mat !== M.glass;
        m.receiveShadow = p.mat !== M.glow;
        m.frustumCulled = false;
        this.root.add(m);
        return m;
      });
    }
    if (!a.length && !this.n) return;
    this.n = a.length;
    for (let i = 0; i < a.length; i++) {
      const q = a[i],
        s = q.s ?? 1;
      putY(this.m[0].instanceMatrix.array, i, q.x, q.y, q.z, q.r || 0, s, q.sy ?? s);
      if (this.tint) for (const m of this.m) m.setColorAt(i, this.c.set(q.c || '#ffffff'));
    }
    for (const m of this.m) {
      if (m !== this.m[0]) m.instanceMatrix.array.set(this.m[0].instanceMatrix.array);
      m.count = a.length;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}

/* ---------- katalog zamówień: T narzędzia, S nasiona, A zwierzęta, P plany, M materiały, C elementy ---------- */
export const SHOP = {};
for (const [k, t] of Object.entries(TOOLS))
  SHOP['T:' + k] = { n: t.n, d: t.d, pack: t.pack || 1, price: t.price, cat: t.cat || _t('Narzędzia'), small: 1 };
for (const [k, c] of Object.entries(CROPS))
  SHOP['S:' + k] = {
    n: _t('Nasiona: ') + c.n,
    d: _t`Rośnie ${c.T} sekund, podlane połowę tego. Sztuka warta ${c.v}.${c.grain ? _t(' Skosi ją też kombajn.') : ''}`,
    pack: c.pack || 8,
    price: c.seed,
    cat: _t('Nasiona'),
    small: 1,
  };
for (const [k, b] of Object.entries(BUILDS)) {
  const q = {};
  for (const e of b.need) for (const m in e) q[m] = (q[m] || 0) + e[m];
  SHOP['P:' + k] = {
    n: _t('Plan: ') + b.n.toLowerCase(),
    d: _t`${b.d} Materiały: ${Object.entries(q)
      .map(([m, n]) => MATS[m].n + ' ' + n)
      .join(', ')}.`,
    pack: 1,
    price: b.price,
    cat: _t('Plany budynków'),
    small: 1,
  };
}
for (const [k, m] of Object.entries(MATS)) SHOP['M:' + k] = { n: m.N, d: m.d, pack: m.pack, price: m.price, cat: _t('Materiały') };
for (const [k, a] of Object.entries(KINDS)) {
  const d = a.d + _t(' Umaszczenie losowe.') + (a.big ? _t(' Zejdzie na nabrzeże, dalej prowadzisz na linie.') : '');
  SHOP['A:' + k] = { n: a.n, d, pack: 1, price: a.price, cat: _t('Zwierzęta') };
  if (!a.pet)
    SHOP[`A:${k}:m`] = {
      n: a.m,
      d: _t('Samiec. Potrzebny, żeby w zagrodzie pojawiły się młode.'),
      pack: 1,
      price: Math.round((a.price * 0.8) / 5) * 5,
      cat: _t('Zwierzęta'),
    };
}
for (const [k, v] of Object.entries(VEH)) SHOP['V:' + k] = { n: v.n, d: v.d, pack: 1, price: v.price, cat: _t('Maszyny') };
for (const k of ORDER) SHOP['C:' + k] = { n: PARTS[k].n, d: PARTS[k].d, pack: PARTS[k].pack, price: PARTS[k].price, cat: PARTS[k].cat };
for (const [k, f] of Object.entries(PASZE)) SHOP['F:' + k] = { n: f.N, d: f.d, pack: f.pack, price: f.price, cat: _t('Pasze'), small: 1 };
export function shopModel(id) {
  if (id[0] === 'G' || id[0] === 'N') return goodModel(id);
  const [t, k, x] = id.split(':'),
    G = new THREE.Group();
  if (t === 'F') {
    const q = new Kit(4);
    K.sack(q, k, GOODS[k].c);
    q.build(G);
    return G;
  }
  if (t === 'C') return model(k);
  if (t === 'V') {
    G.add(vehicle(k));
    return G;
  }
  if (t === 'P') {
    G.add(wholeModel(k));
    return G;
  }
  if (t === 'A') {
    G.add(K.creature(k, x === 'm'));
    return G;
  }
  if (t === 'T') {
    const m = K.tool(k);
    m.rotation.set(0.25, 0.9, 0.5);
    G.add(m);
    return G;
  }
  if (t === 'M') {
    const q = new Kit(3);
    if (k === 'ladder') q.g.at(0, 0, 0, 0, ladderG, 0.42);
    else K.matPile(q, k);
    q.build(G);
    return G;
  }
  const m = new THREE.Mesh(K.crop(k), M.leaf);
  G.add(m);
  return G;
}
export function cargo(p) {
  // to, co stoi na palecie
  const G = new THREE.Group(),
    [t, k, x] = p.t.split(':');
  if (t === 'A') return K.cage(k, x === 'm', p.d);
  if (t === 'V') {
    const v = vehicle(k);
    v.scale.setScalar(0.55);
    v.position.y = 0.14;
    v.rotation.y = 0.6;
    G.add(v);
  }
  G.add(model('pallet', false));
  if (p.t === 'box') {
    const q = new Kit(6);
    q.g.box(0, 0.14, 0, 0.86, 0.58, 0.8, '#c98f5a');
    for (const y of [0.18, 0.4])
      for (const s of [-1, 1]) {
        q.g.box(0, y, s * 0.41, 0.92, 0.12, 0.05, '#d9ab77');
        q.g.box(s * 0.44, y, 0, 0.05, 0.12, 0.86, '#d9ab77');
      }
    q.g.box(0, 0.7, 0, 0.94, 0.09, 0.88, '#8a5b3b');
    q.g.box(0, 0.35, 0.43, 0.3, 0.2, 0.05, '#f2b92c');
    q.build(G);
  } else if (t === 'M') {
    const q = new Kit(3);
    q.at(0, 0.14, 0, 0, (q) => (k === 'ladder' ? q.g.at(0, 0, 0, 0, ladderG, 0.45) : K.matPile(q, k)), 0.95);
    q.build(G);
  } else if (t === 'C') {
    const d = PARTS[k],
      big = d.mech && !d.belt && k !== 'sprinkler',
      n = big ? 1 : Math.min(p.n, 8),
      s = big ? Math.min(0.8, 1.5 / Math.max(1, d.h)) : 0.42;
    for (let i = 0; i < n; i++) {
      const m = model(k);
      m.scale.setScalar(s);
      if (big) m.position.y = 0.14;
      else if (k === 'fence' || k === 'gate') m.position.set(0, 0.14 + (i % 2) * 0.32, -0.32 + (i >> 1) * 0.2);
      else m.position.set(-0.24 + (i % 2) * 0.48, 0.14 + ((i / 4) | 0) * Math.max(0.09, d.h * s), -0.24 + (((i / 2) | 0) % 2) * 0.48);
      G.add(m);
    }
  }
  return G;
}
