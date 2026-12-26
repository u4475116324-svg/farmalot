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
