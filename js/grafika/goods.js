// Małe modele rzeczy z torby: używane na obrazkach w torbie, skrzyni i Skupie.
import * as THREE from 'three';
import { Kit, M } from './engine.js';
import * as K from './models.js';
import { GOODS } from '../dane/data.js';

const D = {
  carrot: ({ g }) => {
    for (const [x, z, r] of [
      [-0.16, 0, 0.2],
      [0.16, 0.05, -0.25],
    ]) {
      g.cyl(x, 0.02, z, 0.03, 0.15, 0.5, '#f07a24', 8, { rz: r });
      for (const s of [-1, 0, 1])
        g.box(x - Math.sin(r) * 0.5 + s * 0.07, 0.48, z, 0.05, 0.28, 0.05, '#5fae45', { rz: r - s * 0.35, ch: 0.01 });
    }
  },
  beet: ({ g }) => {
    g.blob(0, 0, 0, 0.5, 0.46, 0.5, '#b8244f');
    for (const s of [-1, 0, 1]) {
      g.box(s * 0.08, 0.42, 0, 0.05, 0.2, 0.05, '#d8547c', { rz: -s * 0.35, ch: 0.01 });
      g.box(s * 0.17, 0.56, 0, 0.18, 0.24, 0.07, '#5fae45', { rz: -s * 0.35, ch: 0.02 });
    }
  },
  tomato: ({ g }) => {
    for (const [x, z] of [
      [-0.19, 0.04],
      [0.2, 0.1],
      [0.02, -0.2],
    ]) {
      g.blob(x, 0, z, 0.36, 0.32, 0.36, '#e5342f');
      g.box(x, 0.3, z, 0.16, 0.04, 0.16, '#5fae45', { ch: 0.01 });
    }
  },
  egg: ({ g }) => {
    for (const [x, z, s] of [
      [-0.17, 0.04, 1],
      [0.17, 0.06, 0.95],
      [0.0, -0.18, 1.05],
    ])
      g.blob(x, 0.05, z, 0.27 * s, 0.36 * s, 0.27 * s, s > 1 ? '#e9b98a' : '#fff7ea');
    g.cyl(0, 0, 0, 0.36, 0.44, 0.12, '#d9b45a', 10);
  },
  milk: ({ g }) => {
    g.cyl(0, 0, 0, 0.24, 0.24, 0.5, '#c3d3da', 12);
    g.cyl(0, 0.5, 0, 0.24, 0.14, 0.14, '#c3d3da', 12);
    g.cyl(0, 0.63, 0, 0.17, 0.17, 0.09, '#7f929b', 12);
    g.box(0, 0.16, 0.235, 0.26, 0.2, 0.03, '#ffffff', { ch: 0.01 });
    for (const s of [-1, 1]) g.box(s * 0.27, 0.36, 0, 0.06, 0.18, 0.09, '#7f929b');
  },
  wool: ({ g }) => {
    for (const [x, y, z, s] of [
      [0, 0, 0, 0.5],
      [-0.24, 0, 0.12, 0.36],
      [0.25, 0, 0.08, 0.38],
      [0.05, 0, 0.26, 0.34],
      [0, 0.24, 0, 0.38],
    ])
      g.blob(x, y, z, s, s * 0.85, s, '#fffaf0');
  },
  dung: ({ g }) => {
    g.blob(0, 0, 0, 0.66, 0.24, 0.6, '#5e3e2a');
    g.blob(0.02, 0.15, 0, 0.44, 0.22, 0.42, '#6b4630');
    g.blob(0, 0.3, 0, 0.22, 0.18, 0.22, '#7a5238');
  },
  apple: ({ g }) => {
    g.blob(0, 0, 0, 0.5, 0.46, 0.5, '#d92f3a');
    g.box(0.02, 0.42, 0, 0.05, 0.16, 0.05, '#6b4630', { rz: 0.2 });
    g.box(0.13, 0.5, 0, 0.2, 0.04, 0.11, '#5fae45', { rz: 0.35, ch: 0.01 });
  },
};
const loaf = (g, x, y, z, s = 1) => {
  g.blob(x, y, z, 0.62 * s, 0.34 * s, 0.4 * s, '#c98a45');
  for (const q of [-0.16, 0, 0.16]) g.box(x + q * s, y + 0.3 * s, z, 0.045 * s, 0.035 * s, 0.24 * s, '#f0d3a0', { ry: 0.5, ch: 0.01 });
};
const bottle =
  (c) =>
  ({ g }) => {
    g.cyl(0, 0, 0, 0.19, 0.19, 0.42, c, 11);
    g.cyl(0, 0.42, 0, 0.19, 0.07, 0.14, c, 11);
    g.cyl(0, 0.55, 0, 0.07, 0.07, 0.12, '#c98f5a', 9);
    g.box(0, 0.12, 0.185, 0.22, 0.18, 0.03, '#fffaf0', { ch: 0.01 });
  };
Object.assign(D, {
  flour: ({ g }) => {
    g.box(0, 0, 0, 0.46, 0.5, 0.32, '#f3ead6', { ch: 0.08 });
    g.box(0, 0.48, 0, 0.32, 0.1, 0.2, '#e0d2b4', { ch: 0.03 });
    g.box(0, 0.14, 0.16, 0.26, 0.2, 0.02, '#e3b85c', { ch: 0.01 });
  },
  sugar: ({ g }) => {
    for (const [x, y, z] of [
      [-0.17, 0, 0.04],
      [0.15, 0, 0.1],
      [0.02, 0, -0.18],
      [0, 0.24, 0.02],
    ])
      g.box(x, y, z, 0.25, 0.24, 0.25, '#ffffff', { ch: 0.03, ry: x * 2 });
  },
  juice: bottle('#e8b23a'),
  cjuice: bottle('#ee7a24'),
  sauce: bottle('#cf2a22'),
  butter: ({ g }) => {
    g.box(0, 0, 0, 0.7, 0.06, 0.46, '#8fc7cf', { ch: 0.02 });
    g.box(-0.04, 0.06, 0, 0.44, 0.24, 0.28, '#ffe27a', { ch: 0.02 });
    g.box(0.24, 0.06, 0, 0.05, 0.22, 0.27, '#fff0ab', { ch: 0.01, rz: -0.25 });
  },
  cheese: ({ g }) => {
    g.cyl(0, 0, 0, 0.36, 0.36, 0.3, '#f2b92c', 14);
    g.cyl(0, 0.29, 0, 0.33, 0.33, 0.03, '#ffd766', 14);
    for (const [x, z] of [
      [0.12, 0.14],
      [-0.14, 0.05],
      [0.05, -0.17],
    ])
      g.cyl(x, 0.31, z, 0.055, 0.055, 0.02, '#d99a1e', 7);
  },
  kraut: ({ g }) => {
    g.cyl(0, 0, 0, 0.24, 0.29, 0.22, '#c98f5a', 10);
    g.cyl(0, 0.22, 0, 0.29, 0.25, 0.2, '#c98f5a', 10);
    for (const y of [0.06, 0.32]) g.cyl(0, y, 0, 0.292, 0.292, 0.04, '#6f7a80', 10);
    for (let i = 0; i < 5; i++)
      g.box(Math.cos(i * 1.3) * 0.1, 0.4, Math.sin(i * 1.3) * 0.1, 0.2, 0.06, 0.08, '#e3e6ac', { ry: i, ch: 0.02 });
  },
  cloth: ({ g }) => {
    for (let i = 0; i < 3; i++) g.box(0, i * 0.12, 0, 0.62 - i * 0.03, 0.11, 0.46, ['#d9869f', '#fff4e6', '#c13560'][i], { ch: 0.04 });
  },
  sweater: ({ g }) => {
    g.box(0, 0, 0, 0.46, 0.5, 0.2, '#c13560', { ch: 0.05 });
    for (const s of [-1, 1]) g.box(s * 0.29, 0.08, 0, 0.17, 0.42, 0.17, '#c13560', { ch: 0.05, rz: s * 0.28 });
    g.box(0, 0.24, 0.1, 0.47, 0.07, 0.02, '#fff4e6', { ch: 0 });
    for (const x of [-0.15, 0, 0.15]) g.box(x, 0.14, 0.1, 0.07, 0.07, 0.02, '#f2b92c', { ch: 0, rz: 0.78 });
    g.box(0, 0.47, 0, 0.22, 0.08, 0.17, '#e06f92', { ch: 0.03 });
  },
  pasta: ({ g }) => {
    for (let i = 0; i < 11; i++)
      g.box(Math.cos(i * 2.4) * 0.05, 0.02, Math.sin(i * 2.4) * 0.05, 0.035, 0.66, 0.035, i % 2 ? '#f0cf72' : '#e6bf58', {
        ch: 0,
        rz: Math.cos(i * 2.4) * 0.22,
        rx: Math.sin(i * 2.4) * 0.22,
      });
    g.cyl(0, 0.24, 0, 0.12, 0.12, 0.08, '#c13560', 9);
  },
  popcorn: ({ g }) => {
    for (let i = 0; i < 8; i++)
      g.box(Math.cos(i * 0.785) * 0.17, 0, Math.sin(i * 0.785) * 0.17, 0.14, 0.36, 0.06, i % 2 ? '#c13560' : '#fffaf0', {
        ry: -i * 0.785 + 1.57,
        ch: 0,
      });
    for (let i = 0; i < 9; i++)
      g.blob(
        Math.cos(i * 2.4) * 0.05 * (i % 4),
        0.32 + (i % 3) * 0.05,
        Math.sin(i * 2.4) * 0.05 * (i % 4),
        0.17,
        0.15,
        0.17,
        i % 3 ? '#fff6d8' : '#ffe08a',
      );
  },
  bread: ({ g }) => loaf(g, 0, 0, 0, 1.1),
  pie: ({ g }) => {
    g.cyl(0, 0, 0, 0.36, 0.4, 0.15, '#c98a45', 14);
    g.cyl(0, 0.14, 0, 0.35, 0.35, 0.03, '#f3cf7a', 14);
    for (const q of [-0.18, 0, 0.18]) {
      g.box(q, 0.165, 0, 0.07, 0.03, 0.64 - Math.abs(q), '#b97633', { ch: 0.01 });
      g.box(0, 0.175, q, 0.64 - Math.abs(q), 0.03, 0.07, '#c98a45', { ch: 0.01 });
    }
  },
  pizza: ({ g }) => {
    g.cyl(0, 0, 0, 0.42, 0.42, 0.06, '#d9a35c', 14);
    g.cyl(0, 0.055, 0, 0.36, 0.36, 0.025, '#d8372c', 14);
    for (let i = 0; i < 7; i++)
      g.cyl(
        Math.cos(i * 2.4) * 0.06 * (1 + (i % 4)),
        0.075,
        Math.sin(i * 2.4) * 0.06 * (1 + (i % 4)),
        0.075,
        0.075,
        0.02,
        i % 2 ? '#ffe08a' : '#fff3c4',
        7,
      );
    for (let i = 0; i < 4; i++)
      g.box(Math.cos(i * 1.7 + 0.5) * 0.2, 0.09, Math.sin(i * 1.7 + 0.5) * 0.2, 0.1, 0.015, 0.05, '#4f9a45', { ry: i, ch: 0 });
  },
});
const jar = (k, c) => {
  // przetwory z młyna
  const g = k.g;
  g.cyl(0, 0, 0, 0.25, 0.25, 0.42, c, 12);
  g.cyl(0, 0.42, 0, 0.21, 0.21, 0.06, '#fff4e6', 12);
  g.cyl(0, 0.47, 0, 0.25, 0.25, 0.1, '#c13560', 12);
  g.box(0, 0.11, 0.245, 0.27, 0.2, 0.03, '#fffaf0', { ch: 0.01 });
};
const packet = (k, c) => {
  // torebka nasion w kolorze rośliny
  const g = k.g;
  g.box(0, 0, 0, 0.5, 0.62, 0.14, '#f3e6c8', { ch: 0.04 });
  g.box(0, 0.6, 0, 0.42, 0.08, 0.09, '#d9c094', { ch: 0.02 });
  g.box(0, 0.12, 0.07, 0.38, 0.34, 0.03, c, { ch: 0.01 });
  for (const [x, z] of [
    [-0.34, 0.12],
    [0.33, 0.16],
    [0.24, 0.27],
    [-0.22, 0.26],
  ])
    g.blob(x, 0, z, 0.09, 0.07, 0.09, '#a8763f');
};
export function goodModel(id) {
  // G:nazwa to plon albo produkt, N:nazwa to nasiona
  const [t, n] = id.split(':'),
    G = new THREE.Group(),
    k = new Kit(5),
    raw = n.replace('*', ''),
    c = (GOODS[raw] || GOODS.egg).c;
  if (t === 'N') packet(k, c);
  else if (n !== raw) jar(k, c);
  else if (D[n]) D[n](k);
  else if (GOODS[n] && GOODS[n].T) {
    G.add(new THREE.Mesh(K.crop(n), M.leaf));
    return G;
  } else K.sack(k, n, c);
  k.build(G);
  return G;
}
