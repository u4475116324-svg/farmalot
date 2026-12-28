// Modele z klocków. Każda funkcja rysuje wokół lokalnego punktu 0,0,0 (y=0 to grunt).
import * as THREE from 'three';
import { show } from './fauna.js';
import { Geo, M, rng } from './engine.js';
import { target } from './ruchy.js';

/* ---------- Teren ---------- */
export const BIO = {
  meadow: { a: '#8ccb54', b: '#82c14c', side: '#6fae3f', dirt: '#a8734a', rock: '#8b8480', fl: ['#ffffff', '#f7c93e', '#e8709a'] },
  autumn: { a: '#c9b84c', b: '#beac43', side: '#a8923a', dirt: '#96613f', rock: '#857b78', fl: ['#e2622f', '#f2b92c', '#b8244f'] },
  forest: { a: '#6fb24d', b: '#66a746', side: '#54923c', dirt: '#7f5639', rock: '#77736f', fl: ['#ffffff', '#c7a4ea'] },
  snow: { a: '#f3f8fc', b: '#e8f0f7', side: '#dbe7f0', dirt: '#8d857f', rock: '#74767c', fl: ['#9fc4dd'] },
  sand: { a: '#f0d998', b: '#e9d08c', side: '#dfc27a', dirt: '#d39a5d', rock: '#b9774c', fl: ['#e8709a', '#f7c93e'] },
  swamp: { a: '#5f8f68', b: '#578660', side: '#456f52', dirt: '#5b4a44', rock: '#5c5a63', fl: ['#c7a4ea', '#7fe3d0'] },
  heath: { a: '#94bf62', b: '#8ab559', side: '#769f49', dirt: '#a06a52', rock: '#8a807e', fl: ['#ffffff', '#c7a4ea'] },
};
export function chunk(k, bio, o = {}) {
  // join: [lewa, prawa, tył, przód] = 1 tam, gdzie styka się inna parcela (bez krawędzi i skarpy); tone: kolor kratki
  const c = BIO[bio],
    w = o.w || 8,
    d = o.d || 8,
    g = k.g,
    r = k.r,
    [jw, je, jn, js] = o.join || [0, 0, 0, 0],
    // bryły pod ziemią wchodzą kawałek pod sąsiada, żeby nie było szpary
    lay = (y, h, cut, color, q) => {
      const x0 = -w / 2 + (jw ? -0.2 : cut),
        x1 = w / 2 - (je ? -0.2 : cut),
        z0 = -d / 2 + (jn ? -0.2 : cut),
        z1 = d / 2 - (js ? -0.2 : cut);
      g.box((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, h, z1 - z0, color, q);
    };
  lay(-0.36, 0.355, 0, c.a, { ch: 0.09, j: 0, ao: 0.25 });
  for (let i = 0; i < w; i++)
    for (let j = 0; j < d; j++) {
      const a = i === 0 && !jw ? 0.09 : 0,
        b = i === w - 1 && !je ? 0.09 : 0,
        e = j === 0 && !jn ? 0.09 : 0,
        f = j === d - 1 && !js ? 0.09 : 0,
        x = i - w / 2 + 0.5,
        z = j - d / 2 + 0.5,
        n = (i + j) % 2;
      g.quad(x + (a - b) / 2, 0, z + (e - f) / 2, 1 - a - b, 1 - e - f, o.tone ? o.tone(x, z, n ? 0 : 1) : n ? c.a : c.b, { j: 0.022 });
    }
  lay(-1.1, 0.78, 0.05, c.dirt, { ch: 0.03, j: 0, ao: 0.25 });
  lay(-2.2, 1.12, 0.11, c.rock, { j: 0 });
  for (const [n, len, ax] of [
    [w, d, 0],
    [d, w, 1],
  ])
    for (const s of [-1, 1]) {
      if (ax ? (s < 0 ? jw : je) : s < 0 ? jn : js) continue;
      for (let i = 0; i < n * 2; i++) {
        const t = i / 2 - n / 2 + 0.25,
          h = 0.12 + r() * 0.3,
          at = (s * (len - 0.02)) / 2;
        ax
          ? g.box(at, -0.36 - h + 0.05, t, 0.1, h, 0.5, c.side, { j: 0.05 })
          : g.box(t, -0.36 - h + 0.05, at, 0.5, h, 0.1, c.side, { j: 0.05 });
        if (r() < 0.28) {
          const hh = 0.13 + r() * 0.12,
            y = -0.62 - r() * 0.35,
            q = (s * (len - 0.1)) / 2,
            u = 0.2 + r() * 0.25;
          ax ? g.box(q, y, t, 0.08, hh, u, r() < 0.5 ? c.rock : '#7a5236') : g.box(t, y, q, u, hh, 0.08, r() < 0.5 ? c.rock : '#7a5236');
        }
      }
    }
  const av = o.avoid || [],
    free = (x, z) => !av.some((q) => x > q[0] && x < q[2] && z > q[1] && z < q[3]);
  for (let i = 0; i < (o.tufts ?? 26); i++) {
    const x = (r() - 0.5) * (w - 0.8),
      z = (r() - 0.5) * (d - 0.8);
    if (!free(x, z)) continue;
    r() < 0.68 ? tuft(k, x, z, c.side) : flower(k, x, z, c.fl[(r() * c.fl.length) | 0]);
  }
}
export function tuft(k, x, z, color) {
  for (let i = 0; i < 3; i++)
    k.l.box(x + (k.r() - 0.5) * 0.2, 0, z + (k.r() - 0.5) * 0.2, 0.06, 0.12 + k.r() * 0.14, 0.06, color, { ch: 0, sw: 0.25 });
}
export function flower(k, x, z, color) {
  k.l.at(x, 0, z, k.r() * 3, (l) => {
    l.box(0, 0, 0, 0.04, 0.24, 0.04, '#4a8f52', { ch: 0, sw: 0.2 });
    l.box(0, 0.22, 0, 0.17, 0.06, 0.17, color, { ch: 0.02, sw: 0.2 });
    l.box(0, 0.27, 0, 0.06, 0.04, 0.06, '#f7d23e', { ch: 0, sw: 0.2 });
  });
}
export const soil = (k, x, z, w = 0.94, d = 0.94, c = '#6d4630') => {
  k.g.box(x, -0.02, z, w, 0.1, d, c, { ch: 0.03, j: 0.05 });
  for (let i = -1; i <= 1; i++) k.g.box(x + i * w * 0.3, 0.06, z, w * 0.17, 0.05, d * 0.94, '#7d5237', { j: 0.06, ch: 0.02 });
};
export const path = (k, pts, c = '#d9bd86') => {
  for (const [x, z] of pts)
    k.g.box(x + (k.r() - 0.5) * 0.1, -0.03, z + (k.r() - 0.5) * 0.1, 0.72 + k.r() * 0.18, 0.06, 0.72 + k.r() * 0.18, c, {
      ry: (k.r() - 0.5) * 0.25,
      j: 0.05,
      ch: 0.02,
    });
};

/* ---------- Przyroda ---------- */
export function tree(k, x, z, kind = 'round', s = 1) {
  const r = k.r,
    ry = r() * 6;
  k.at(
    x,
    0,
    z,
    ry,
    (k) => {
      const { g, l } = k;
      if (kind === 'pine' || kind === 'pinesnow') {
        g.cyl(0, 0, 0, 0.16, 0.13, 0.7, '#7b5136', 6);
        const n = 4;
        for (let i = 0; i < n; i++) {
          const R = 0.85 - i * 0.18,
            y = 0.5 + i * 0.5;
          l.cyl(0, y, 0, R, R * 0.42, 0.62, ['#2f7a58', '#348462', '#2c7254'][i % 3], 7, { ao: 0.3, off: i, sw: 0.03 });
          if (kind === 'pinesnow') l.cyl(0, y + 0.3, 0, R * 0.72, R * 0.36, 0.34, '#f4f9fd', 7, { off: i, sw: 0.03 });
        }
      } else if (kind === 'palm') {
        for (let i = 0; i < 6; i++)
          g.cyl(i * i * 0.022, i * 0.36, 0, 0.17 - i * 0.012, 0.13 - i * 0.012, 0.4, i % 2 ? '#a9794c' : '#9c6d43', 7);
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * 6.28;
          l.at(0.75, 2.2, 0, a, (l) => {
            l.box(0.42, 0.06, 0, 0.8, 0.07, 0.3, '#3fae7c', { rz: 0.12 });
            l.box(1.0, -0.02, 0, 0.62, 0.06, 0.24, '#5cbd63', { rz: -0.55 });
          });
        }
        for (let i = 0; i < 3; i++) g.blob(0.75 + Math.cos(i * 2.1) * 0.2, 2.0, Math.sin(i * 2.1) * 0.2, 0.2, 0.2, 0.2, '#7b4a2c');
      } else {
        const P = {
          round: ['#5cab46', '#68b84f', '#52a040'],
          apple: ['#6bb850', '#79c55b', '#5dab46'],
          gold: ['#e8a02e', '#f0b63c', '#d98a26'],
          red: ['#d5522e', '#e26a35', '#bf3f2c'],
          birch: ['#9ccb55', '#aad761', '#8dbd4b'],
          pink: ['#f2a0bd', '#f7b7cd', '#e98cae'],
        }[kind];
        const bark = kind === 'birch' ? '#efeae0' : '#8a5b3b',
          h = kind === 'birch' ? 1.4 : 0.95;
        g.cyl(0, 0, 0, 0.19, 0.13, h, bark, 6);
        g.box(0.2, h * 0.62, 0, 0.36, 0.1, 0.1, bark, { rz: 0.6 });
        if (kind === 'birch') for (let i = 0; i < 4; i++) g.box(0.1, 0.2 + i * 0.28, 0.08, 0.12, 0.05, 0.1, '#4b4642', { ch: 0 });
        const o = { sw: 0.03, j: 0.05 };
        l.blob(0, h - 0.15, 0, 1.5, 1.05, 1.45, P[0], o);
        l.blob(0.08, h + 0.62, -0.05, 1.08, 0.82, 1.1, P[1], { ...o, ry: 0.4 });
        l.blob(0.6, h + 0.08, 0.32, 0.75, 0.68, 0.75, P[2], { ...o, ry: 0.7 });
        l.blob(-0.55, h + 0.25, -0.35, 0.72, 0.66, 0.74, P[1], { ...o, ry: 0.3 });
        if (kind === 'apple')
          for (let i = 0; i < 9; i++) {
            const a = i * 2.4;
            l.blob(Math.cos(a) * 0.78, h + 0.1 + (i % 4) * 0.22, Math.sin(a) * 0.76, 0.19, 0.19, 0.19, '#d92f3a', o);
          }
      }
    },
    s,
  );
}
export const bush = (k, x, z, c = '#5aa548', berry) => {
  k.l.blob(x, -0.05, z, 0.72, 0.5, 0.66, c, { ry: k.r() * 2 });
  k.l.blob(x + 0.3, -0.05, z + 0.16, 0.46, 0.36, 0.46, c, { ry: 0.5 });
  if (berry)
    for (let i = 0; i < 6; i++)
      k.l.blob(x + Math.cos(i * 1.1) * 0.36, 0.12 + (i % 3) * 0.12, z + Math.sin(i * 1.1) * 0.34, 0.11, 0.11, 0.11, berry);
};
export const rock = (k, x, z, s = 1, c = '#9b9692') => {
  k.g.box(x, -0.08, z, 0.7 * s, 0.46 * s, 0.58 * s, c, { ry: k.r() * 3, ch: 0.12 * s, ao: 0.3 });
  k.g.box(x + 0.42 * s, -0.06, z + 0.2 * s, 0.36 * s, 0.26 * s, 0.34 * s, c, { ry: k.r() * 3, ch: 0.07 * s });
};
export function cactus(k, x, z, s = 1) {
  k.at(
    x,
    0,
    z,
    k.r() * 6,
    ({ g }) => {
      const c = '#4c9a63';
      g.box(0, 0, 0, 0.36, 1.5, 0.36, c, { ch: 0.09 });
      g.box(0.36, 0.6, 0, 0.42, 0.22, 0.24, c, { ch: 0.06 });
      g.box(0.5, 0.62, 0, 0.24, 0.6, 0.24, c, { ch: 0.06 });
      g.box(-0.32, 0.85, 0, 0.36, 0.2, 0.22, c, { ch: 0.06 });
      g.box(-0.42, 0.87, 0, 0.22, 0.42, 0.22, c, { ch: 0.06 });
      g.blob(0, 1.48, 0, 0.24, 0.18, 0.24, '#e8527e');
      g.blob(0.5, 1.2, 0, 0.18, 0.15, 0.18, '#e8527e');
    },
    s,
  );
}
export function shroom(k, x, z, s = 1, cap = '#8e5bd0', gl = '#8ff0de') {
  k.at(
    x,
    0,
    z,
    k.r() * 6,
    ({ g, w }) => {
      g.cyl(0, 0, 0, 0.2, 0.13, 1.1, '#efe3d4', 8, { ao: 0.3 });
      g.cyl(0, 0.62, 0, 0.27, 0.14, 0.12, '#e2d2bf', 8);
      w.cyl(0, 1.02, 0, 0.16, 0.66, 0.1, gl, 9);
      g.cyl(0, 1.12, 0, 0.8, 0.66, 0.26, cap, 9, { ao: 0.25 });
      g.cyl(0, 1.38, 0, 0.66, 0.28, 0.24, cap, 9);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26;
        w.box(Math.cos(a) * 0.6, 1.34, Math.sin(a) * 0.6, 0.17, 0.1, 0.17, gl, { ry: -a, rz: -0.5 });
      }
      w.box(0, 1.6, 0, 0.18, 0.06, 0.18, gl);
    },
    s,
  );
}
export const pond = (k, x, z, w, d, c = '#4fb6c4') => {
  k.g.box(x, -0.05, z, w + 0.34, 0.1, d + 0.34, '#c9b27d', { ch: 0.04 });
  k.g.quad(x, 0.056, z, w, d, c, { j: 0 });
  for (let i = 0; i < 5; i++) {
    const a = k.r() * 6.28;
    k.l.at(x + Math.cos(a) * w * 0.46, 0, z + Math.sin(a) * d * 0.46, 0, (l) => {
      for (let j = 0; j < 3; j++) l.box(j * 0.09 - 0.09, 0, (j % 2) * 0.08, 0.05, 0.5 + j * 0.12, 0.05, '#5e9a44', { ch: 0, sw: 0.15 });
      l.box(0, 0.5, 0, 0.09, 0.2, 0.09, '#7a4a2d', { sw: 0.15 });
    });
  }
};

/* ---------- Budynki i drobiazgi ---------- */
const WOOD = '#b98351',
  DWOOD = '#875836',
  BEET = '#c13560',
  WALL = '#f6ecdd';
export function fence(k, x0, z0, x1, z1, c = '#c99762') {
  const L = Math.hypot(x1 - x0, z1 - z0),
    n = Math.max(1, Math.round(L)),
    a = -Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i <= n; i++) k.g.box(x0 + ((x1 - x0) * i) / n, 0, z0 + ((z1 - z0) * i) / n, 0.13, 0.58, 0.13, c);
  for (const y of [0.2, 0.4]) k.g.box((x0 + x1) / 2, y, (z0 + z1) / 2, L, 0.09, 0.06, c, { ry: a });
}
export function cottage(k, x, z, ry = 0, o = {}) {
  k.at(x, 0, z, ry, ({ g, w, l }) => {
    const roof = o.roof || BEET,
      W = 2.7,
      D = 2.3,
      H = 1.35;
    g.box(0, -0.05, 0, W + 0.16, 0.24, D + 0.16, '#a39b95');
    g.box(0, 0.15, 0, W, H, D, WALL, { ao: 0.1 });
    g.prism(0, H + 0.14, 0, W, 1.12, D - 0.06, WALL, { ao: 0 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.box((a * W) / 2, 0.15, (b * D) / 2, 0.17, H, 0.17, DWOOD);
    g.box(0, H + 0.08, D / 2, W + 0.1, 0.13, 0.13, DWOOD);
    g.box(0, H + 0.08, -D / 2, W + 0.1, 0.13, 0.13, DWOOD);
    g.roof(0, H + 0.1, 0, W + 0.75, 1.3, D + 0.6, roof, { n: 5 });
    g.box(0.6, H + 0.75, -0.5, 0.42, 1.2, 0.42, '#b7a9a0');
    g.box(0.6, H + 1.92, -0.5, 0.54, 0.13, 0.54, '#8f827b');
    g.box(-0.55, 0.15, D / 2 + 0.03, 0.62, 1.0, 0.1, '#3f8f8f');
    g.box(-0.36, 0.6, D / 2 + 0.1, 0.07, 0.07, 0.06, '#f2b92c');
    g.box(-0.55, -0.02, D / 2 + 0.3, 0.85, 0.14, 0.45, '#a39b95');
    const win = (X, Z, r) => {
      g.at(X, 0.62, Z, r, (g) => {
        g.box(0, -0.06, 0, 0.74, 0.72, 0.09, WOOD);
        g.box(0, -0.16, 0.12, 0.76, 0.17, 0.2, DWOOD);
      });
      w.at(X, 0.62, Z, r, (w) => {
        for (const a of [-1, 1]) for (const b of [0, 1]) w.box(a * 0.15, 0.02 + b * 0.28, 0.035, 0.25, 0.24, 0.06, '#ffd889', { ch: 0 });
      });
      l.at(X, 0.62, Z, r, (l) => {
        for (let i = 0; i < 4; i++)
          l.blob(-0.27 + i * 0.18, -0.03, 0.13, 0.17, 0.17, 0.17, ['#e8709a', '#5aa548', '#f7c93e', '#5aa548'][i], { sw: 0 });
      });
    };
    win(0.62, D / 2 + 0.02, 0);
    win(W / 2 + 0.02, 0, Math.PI / 2);
    win(-W / 2 - 0.02, 0, -Math.PI / 2);
  });
}
export function barn(k, x, z, ry = 0) {
  k.at(x, 0, z, ry, ({ g, w }) => {
    const W = 4.2,
      D = 2.9,
      H = 1.75,
      c = '#b5473f';
    g.box(0, -0.05, 0, W + 0.12, 0.2, D + 0.12, '#9a928d');
    g.box(0, 0.1, 0, W, H, D, c, { ao: 0.12 });
    g.prism(0, H + 0.08, 0, W, 1.3, D - 0.06, c, { ao: 0 });
    for (let i = 0; i < 9; i++) g.box(-W / 2 + 0.26 + i * 0.46, 0.12, D / 2 + 0.01, 0.06, H, 0.04, '#9c3a35', { ch: 0 });
    g.roof(0, H + 0.02, 0, W + 0.7, 1.55, D + 0.5, '#5f6b74', { n: 5 });
    g.box(0, 0.1, D / 2 + 0.05, 1.7, 1.45, 0.08, '#8e322f');
    for (const a of [-1, 0, 1]) g.box(a * 0.85, 0.1, D / 2 + 0.1, 0.11, 1.5, 0.08, '#fff4e6');
    g.box(0, 1.5, D / 2 + 0.1, 1.85, 0.12, 0.08, '#fff4e6');
    g.box(0, 0.1, D / 2 + 0.1, 1.7, 0.1, 0.07, '#fff4e6');
    for (const s of [-1, 1])
      for (const t of [-1, 1]) g.box(s * 0.425, 0.75, D / 2 + 0.09, 1.55, 0.09, 0.05, '#fff4e6', { rz: t * 1.03, ch: 0.01 });
    w.box(0, H + 0.32, D / 2 + 0.0, 0.5, 0.46, 0.06, '#ffd889');
    g.box(0, H + 0.25, D / 2 - 0.02, 0.66, 0.62, 0.06, '#fff4e6');
  });
}
export function windmill(k, x, z, ry, parent, s = 1) {
  // zwraca wirnik do obracania
  k.at(
    x,
    0,
    z,
    ry,
    ({ g, w }) => {
      g.cyl(0, -0.05, 0, 1.28, 1.2, 0.4, '#9d958f', 10);
      g.cyl(0, 0.3, 0, 1.1, 0.74, 2.7, WALL, 10, { ao: 0.12 });
      g.cyl(0, 1.5, 0, 1.02, 1.0, 0.12, DWOOD, 10);
      g.cyl(0, 3.0, 0, 0.92, 0.86, 0.16, DWOOD, 10);
      g.cyl(0, 3.14, 0, 0.88, 0.12, 0.95, BEET, 10);
      g.box(0, -0.05, 1.05, 0.62, 1.05, 0.3, '#3f8f8f');
      w.box(0, 1.85, 0.87, 0.36, 0.42, 0.14, '#ffd889');
      g.box(0, 1.78, 0.84, 0.5, 0.56, 0.14, WOOD);
      g.box(0, 3.2, 0.75, 0.2, 0.2, 0.8, DWOOD);
    },
    s,
  );
  const b = new Geo(5);
  b.box(0, -0.16, 0, 0.32, 0.32, 0.22, DWOOD);
  for (let i = 0; i < 4; i++) {
    const q = new THREE.Matrix4().makeRotationZ((i * Math.PI) / 2);
    b.st.push(q);
    b.box(0, 0, 0, 0.1, 2.25, 0.08, DWOOD);
    for (let j = 0; j < 5; j++) b.box(0.24, 0.52 + j * 0.4, 0, 0.5, 0.05, 0.05, WOOD);
    b.box(0.26, 0.5, 0.03, 0.42, 1.68, 0.03, '#fff7ea', { ch: 0 });
    b.pop();
  }
  const m = b.mesh(),
    p = new THREE.Group();
  p.position.set(x + Math.sin(ry) * 1.2 * s, 3.3 * s, z + Math.cos(ry) * 1.2 * s);
  p.rotation.y = ry;
  p.scale.setScalar(s);
  p.add(m);
  parent.add(p);
  return m;
}
export const silo = (k, x, z, s = 1) =>
  k.at(
    x,
    0,
    z,
    0,
    ({ g }) => {
      g.cyl(0, -0.05, 0, 0.78, 0.78, 0.25, '#9d958f', 10);
      for (let i = 0; i < 5; i++) {
        g.cyl(0, 0.2 + i * 0.5, 0, 0.7, 0.7, 0.46, '#c9d2d6', 10, { ao: 0.08, j: 0.02 });
        g.cyl(0, 0.65 + i * 0.5, 0, 0.74, 0.74, 0.07, '#a4b0b6', 10);
      }
      g.cyl(0, 2.7, 0, 0.74, 0.3, 0.42, BEET, 10);
      g.cyl(0, 3.12, 0, 0.3, 0.05, 0.18, BEET, 10);
      for (let i = 0; i < 6; i++) g.box(0, 0.35 + i * 0.4, 0.75, 0.3, 0.05, 0.05, '#7f8a90');
    },
    s,
  );
export const well = (k, x, z) =>
  k.at(x, 0, z, 0.3, ({ g, w }) => {
    g.cyl(0, 0, 0, 0.56, 0.5, 0.5, '#aaa39e', 8);
    g.cyl(0, 0.46, 0, 0.6, 0.6, 0.1, '#c2bbb5', 8);
    g.cyl(0, 0.5, 0, 0.38, 0.38, 0.07, '#3f9fb5', 8);
    for (const s of [-1, 1]) g.box(s * 0.48, 0.5, 0, 0.12, 0.95, 0.12, DWOOD);
    g.box(0, 1.1, 0, 1.0, 0.09, 0.09, WOOD);
    g.roof(0, 1.36, 0, 1.35, 0.5, 1.0, BEET, { n: 3 });
    g.box(0.1, 0.72, 0, 0.2, 0.2, 0.2, WOOD);
    g.box(0.1, 0.9, 0, 0.03, 0.24, 0.03, '#e8dcc6', { ch: 0 });
  });
export const crate = (k, x, y, z, fill, s = 1, ry = 0) =>
  k.at(
    x,
    y,
    z,
    ry,
    ({ g }) => {
      g.box(0, 0, 0, 0.56, 0.36, 0.44, WOOD);
      for (const a of [0.05, 0.22]) for (const b of [-1, 1]) g.box(0, a, b * 0.22, 0.6, 0.1, 0.04, '#d3a06c', { ch: 0.01 });
      if (fill) for (let i = 0; i < 6; i++) g.blob(-0.17 + (i % 3) * 0.17, 0.27, -0.1 + ((i / 3) | 0) * 0.2, 0.2, 0.2, 0.2, fill);
    },
    s,
  );
export const barrel = (k, x, z) => {
  k.g.cyl(x, 0, z, 0.24, 0.28, 0.34, WOOD, 8);
  k.g.cyl(x, 0.34, z, 0.28, 0.24, 0.34, WOOD, 8);
  k.g.cyl(x, 0.12, z, 0.275, 0.285, 0.06, '#6f7a80', 8);
  k.g.cyl(x, 0.5, z, 0.285, 0.275, 0.06, '#6f7a80', 8);
};
export function lantern(k, x, z, h = 1.35) {
  k.g.box(x, 0, z, 0.12, h, 0.12, DWOOD);
  k.g.box(x + 0.16, h - 0.1, z, 0.42, 0.09, 0.09, DWOOD);
  k.g.box(x + 0.32, h - 0.17, z, 0.24, 0.06, 0.24, '#4b4642');
  k.w.box(x + 0.32, h - 0.42, z, 0.18, 0.25, 0.18, '#ffd27a');
  k.g.box(x + 0.32, h - 0.47, z, 0.24, 0.05, 0.24, '#4b4642');
  return [x + 0.32, h - 0.1, z + 0.1];
}
export const hive = (k, x, z, c = '#f2b92c') =>
  k.at(x, 0, z, 0.1, ({ g }) => {
    for (const a of [-1, 1]) g.box(a * 0.2, 0, 0, 0.08, 0.2, 0.4, DWOOD);
    g.box(0, 0.18, 0, 0.56, 0.3, 0.5, c);
    g.box(0, 0.5, 0, 0.56, 0.26, 0.5, '#fff4e0');
    g.box(0, 0.77, 0, 0.68, 0.1, 0.62, '#7f8a90');
    g.box(0, 0.23, 0.26, 0.3, 0.06, 0.04, '#4b3426');
  });
export function stall(k, x, z, ry, c1, fills) {
  k.at(x, 0, z, ry, (k) => {
    const { g } = k;
    g.box(0, 0, 0, 1.9, 0.62, 0.7, WOOD);
    g.box(0, 0.6, 0.05, 2.05, 0.09, 0.9, '#d9ab77');
    for (const a of [-1, 1]) {
      g.box(a * 0.95, 0, 0.42, 0.1, 1.55, 0.1, DWOOD);
      g.box(a * 0.95, 0, -0.42, 0.1, 1.95, 0.1, DWOOD);
    }
    for (let i = 0; i < 6; i++) g.box(-0.94 + i * 0.376, 1.7, 0.06, 0.376, 0.08, 1.35, i % 2 ? '#fff7ea' : c1, { rx: 0.3, ch: 0.02 });
    for (let i = 0; i < 6; i++) g.box(-0.94 + i * 0.376, 1.32, 0.71, 0.376, 0.2, 0.06, i % 2 ? '#fff7ea' : c1, { ch: 0.02 });
    fills.forEach((f, i) => crate(k, -0.62 + i * 0.62, 0.68, 0.1, f, 0.9));
  });
}
export function lighthouse(k, x, z, parent) {
  k.at(x, 0, z, 0, ({ g, w }) => {
    g.cyl(0, -0.1, 0, 1.2, 1.1, 0.5, '#9d958f', 10);
    for (let i = 0; i < 5; i++)
      g.cyl(0, 0.4 + i * 0.75, 0, 0.92 - i * 0.075, 0.845 - i * 0.075, 0.75, i % 2 ? '#fff7ea' : BEET, 10, { ao: 0.06 });
    g.cyl(0, 4.12, 0, 0.8, 0.8, 0.13, '#4b4642', 10);
    w.cyl(0, 4.25, 0, 0.4, 0.4, 0.62, '#ffe9a8', 8);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      g.box(Math.cos(a) * 0.48, 4.25, Math.sin(a) * 0.48, 0.07, 0.64, 0.07, '#4b4642');
    }
    g.cyl(0, 4.87, 0, 0.66, 0.1, 0.55, BEET, 10);
    g.box(0, 0.35, 0.86, 0.5, 0.86, 0.2, '#3f8f8f');
  });
  const L = new THREE.Group();
  L.position.set(x, 4.55, z);
  const mat = new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.22, 15, 12, 1, true).rotateZ(-Math.PI / 2).translate(7.6, 0, 0), mat);
  L.add(cone);
  parent.add(L);
  return { L, mat };
}
export function bridge(k, x0, z0, x1, z1) {
  const L = Math.hypot(x1 - x0, z1 - z0),
    a = -Math.atan2(z1 - z0, x1 - x0),
    n = Math.round(L / 0.34);
  k.at((x0 + x1) / 2, 0, (z0 + z1) / 2, a, ({ g }) => {
    for (let i = 0; i < n; i++) g.box(-L / 2 + ((i + 0.5) * L) / n, -0.1, 0, L / n - 0.04, 0.12, 1.35, WOOD, { j: 0.09 });
    for (const s of [-1, 1]) {
      g.box(0, -0.22, s * 0.5, L, 0.14, 0.14, DWOOD);
      g.box(0, 0.42, s * 0.64, L, 0.09, 0.09, '#d3a06c');
      for (let i = 0; i <= 3; i++) g.box(-L / 2 + (i * L) / 3, -0.75, s * 0.64, 0.13, 1.3, 0.13, DWOOD);
    }
  });
}
export function jetty(k, x, z, ry, L = 2.4) {
  k.at(x, 0, z, ry, ({ g }) => {
    const n = Math.round(L / 0.34);
    for (let i = 0; i < n; i++) g.box(0, -0.42, 0.2 + i * 0.34, 1.15, 0.1, 0.3, WOOD, { j: 0.09 });
    for (const s of [-1, 1]) for (const t of [0.4, L - 0.1]) g.box(s * 0.56, -1.4, t, 0.16, 1.35, 0.16, DWOOD);
  });
}
export function boat(o = {}) {
  const g = new Geo(3),
    hull = [
      [-0.5, -1.0],
      [0.5, -1.0],
      [0.58, 0.2],
      [0, 1.25],
      [-0.58, 0.2],
    ],
    sm = hull.map((p) => [p[0] * 0.68, p[1] * 0.78]);
  g.loft(sm, hull, 0.5, 0, 0, 0, o.c || '#3f8f8f', { ao: 0.25 });
  g.loft(
    hull.map((p) => [p[0] * 1.06, p[1] * 1.04]),
    hull.map((p) => [p[0] * 1.06, p[1] * 1.04]),
    0.09,
    0,
    0.47,
    0,
    '#fff4e6',
  );
  g.loft(
    hull.map((p) => [p[0] * 0.86, p[1] * 0.88]),
    hull.map((p) => [p[0] * 0.86, p[1] * 0.88]),
    0.03,
    0,
    0.545,
    0,
    WOOD,
  );
  if (o.sail) {
    g.box(0, 0.5, 0.1, 0.1, 2.3, 0.1, DWOOD);
    g.loft(
      [
        [0.03, 0.02],
        [0.03, -1.05],
        [-0.03, -1.05],
        [-0.03, 0.02],
      ],
      [
        [0.03, 0.02],
        [0.03, -0.12],
        [-0.03, -0.12],
        [-0.03, 0.02],
      ],
      1.7,
      0.02,
      0.85,
      0,
      '#fff7ea',
      { ao: 0.05 },
    );
    g.box(0, 2.75, -0.12, 0.03, 0.2, 0.36, BEET);
  }
  const k = {
    g,
    r: rng(3),
    l: g,
    at: (x, y, z, ry, f, s) => {
      g.push(x, y, z, ry, s);
      f(k);
      g.pop();
    },
  };
  if (o.cargo) {
    crate(k, 0.0, 0.56, -0.62, o.cargo[0], 0.9);
    crate(k, 0.05, 0.56, 0.42, o.cargo[1], 0.8, 0.3);
  } else g.box(0, 0.5, 0, 0.95, 0.08, 0.24, '#d3a06c');
  const G = new THREE.Group();
  G.add(g.mesh());
  return G;
}
export function solar(k, x, z, ry = 0) {
  k.at(x, 0, z, ry, ({ g }) => {
    g.box(0, 0, 0, 0.13, 0.7, 0.13, '#7f8a90');
    g.at(0, 0.62, 0, 0, (g) => {
      g.box(0, 0, 0, 1.7, 0.08, 1.05, '#e6ecef', { rx: 0.55 });
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 2; j++)
          g.box(-0.6 + i * 0.4, 0.075 - (j ? 1 : -1) * 0.13, (j ? 1 : -1) * 0.21, 0.36, 0.03, 0.44, '#2b5ea8', { rx: 0.55, ch: 0.01 });
    });
  });
}
export function balloon() {
  const g = new Geo(8),
    cs = [BEET, '#fff4e6'];
  const prof = [
    [0.35, 0],
    [0.9, 0.55],
    [1.18, 1.15],
    [1.1, 1.75],
    [0.72, 2.25],
    [0.15, 2.5],
  ];
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 5; j++) {
      const A = (i / 10) * 6.283,
        B = ((i + 1) / 10) * 6.283,
        [r0, y0] = prof[j],
        [r1, y1] = prof[j + 1];
      const P = (r, y, a) => [Math.cos(a) * r, y, Math.sin(a) * r];
      g.hull(
        [
          [P(r0, y0, A), P(r0, y0, B), P(r1, y1, B), P(r1, y1, A)],
          [
            [0, (y0 + y1) / 2, 0],
            [0.001, (y0 + y1) / 2, 0],
            [0, (y0 + y1) / 2, 0.001],
          ],
        ],
        0,
        1.1,
        0,
        cs[i % 2],
        { ao: 0.08, j: 0.01 },
      );
    }
  g.box(0, 0.05, 0, 0.62, 0.42, 0.62, WOOD);
  g.box(0, 0.44, 0, 0.7, 0.09, 0.7, DWOOD);
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * 0.28, 0.5, b * 0.28, 0.03, 0.65, 0.03, DWOOD, { ch: 0 });
  const G = new THREE.Group();
  G.add(g.mesh());
  return G;
}
export function gull() {
  const G = new THREE.Group(),
    b = new Geo(2);
  b.box(0, 0, 0, 0.13, 0.12, 0.42, '#ffffff');
  b.box(0, 0.04, 0.24, 0.05, 0.05, 0.1, '#f2a02c');
  G.add(b.mesh());
  G.w = [-1, 1].map((s) => {
    const g = new Geo(2);
    g.box(s * 0.27, 0, 0, 0.54, 0.04, 0.2, '#f4f7f9');
    g.box(s * 0.56, 0, 0, 0.14, 0.045, 0.16, '#5b6468');
    const m = g.mesh();
    m.position.y = 0.08;
    G.add(m);
    return m;
  });
  return G;
}

export function sack({ g }, k, c) {
  // worek paszy albo kostka siana
  if (k === 'hay') {
    g.box(0, 0, 0, 0.9, 0.46, 0.55, '#e0bd4c', { j: 0.05 });
    for (const x of [-0.24, 0.24]) g.box(x, -0.005, 0, 0.05, 0.475, 0.565, '#b8443f', { ch: 0 });
    return;
  }
  g.box(0, 0, 0, 0.56, 0.72, 0.4, '#e6d3ac', { ch: 0.09 });
  g.box(0, 0.7, 0, 0.34, 0.12, 0.2, '#d9c094', { ch: 0.03 });
  g.box(0, 0.66, 0, 0.38, 0.05, 0.24, '#8a5b3b');
  g.box(0, 0.2, 0.2, 0.36, 0.3, 0.03, c, { ch: 0.01 });
}
/* ---------- Rośliny uprawne: jedna roślina, wysokość docelowa ---------- */
export function crop(kind) {
  const l = new Geo(kind.length * 7 + 3, true);
  const D = {
    wheat() {
      for (let i = 0; i < 6; i++) {
        const x = ((i % 3) - 1) * 0.13,
          z = (i > 2 ? 0.09 : -0.09) + (i % 2) * 0.04,
          h = 0.46 + ((i * 5) % 4) * 0.05,
          q = (((i * 7) % 5) - 2) * 0.05;
        l.box(x, 0, z, 0.03, h, 0.03, '#dcb653', { ch: 0, sw: 0.22, rz: q });
        l.box(x - q * h, h - 0.03, z, 0.1, 0.3, 0.1, i % 2 ? '#ffdd6e' : '#f6cc52', { ch: 0.03, sw: 0.22, rz: q * 2 });
      }
    },
    carrot() {
      l.cyl(0, 0.0, 0, 0.11, 0.15, 0.19, '#f07a24', 6, { sw: 0 });
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        l.box(Math.cos(a) * 0.08, 0.17, Math.sin(a) * 0.09, 0.06, 0.32, 0.09, i % 2 ? '#4fa446' : '#5fb552', {
          rz: -Math.cos(a) * 0.35,
          rx: Math.sin(a) * 0.35,
        });
      }
    },
    cabbage() {
      l.blob(0, 0, 0, 0.4, 0.34, 0.4, '#a9d977');
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        l.box(Math.cos(a) * 0.2, 0.01, Math.sin(a) * 0.2, 0.09, 0.26, 0.3, '#6fb861', { ry: -a, rz: -0.45, sw: 0.02 });
      }
    },
    beet() {
      l.blob(0, 0, 0, 0.32, 0.27, 0.32, '#a3204a', { sw: 0 });
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        l.box(Math.cos(a) * 0.1, 0.12, Math.sin(a) * 0.1, 0.05, 0.34, 0.14, '#4e9a4a', { ry: -a, rz: -0.32 });
        l.box(Math.cos(a) * 0.09, 0.1, Math.sin(a) * 0.09, 0.055, 0.2, 0.04, '#c8325f', { ry: -a, rz: -0.32, ch: 0 });
      }
    },
    corn() {
      l.box(0, 0, 0, 0.08, 1.15, 0.08, '#5fa648', { sw: 0.12 });
      for (let i = 0; i < 5; i++) {
        const a = i * 2.4;
        l.box(Math.cos(a) * 0.16, 0.2 + i * 0.17, Math.sin(a) * 0.16, 0.36, 0.04, 0.1, '#74bd55', { ry: -a, rz: 0.55, sw: 0.12 });
      }
      l.box(0.09, 0.55, 0.06, 0.13, 0.32, 0.13, '#f7cf3e', { rz: -0.25, sw: 0.12 });
      l.box(-0.09, 0.42, -0.05, 0.12, 0.28, 0.12, '#f7cf3e', { rz: 0.25, sw: 0.12 });
      l.box(0, 1.12, 0, 0.12, 0.16, 0.12, '#e3b85c', { sw: 0.12 });
    },
    tomato() {
      l.box(0, 0, 0, 0.05, 0.95, 0.05, WOOD, { ch: 0, sw: 0 });
      l.blob(0, 0.12, 0, 0.36, 0.4, 0.36, '#4f9f48');
      l.blob(0.02, 0.48, 0, 0.28, 0.34, 0.28, '#5bb052');
      for (let i = 0; i < 6; i++) {
        const a = i * 2.1;
        l.blob(Math.cos(a) * 0.18, 0.2 + (i % 4) * 0.14, Math.sin(a) * 0.18, 0.13, 0.13, 0.13, '#e5342f');
      }
    },
    pumpkin() {
      l.blob(0, 0, 0, 0.52, 0.38, 0.52, '#ee7d22', { sw: 0 });
      for (let i = 0; i < 3; i++) l.blob(0, 0.005, 0, 0.56, 0.35, 0.2, '#f58f30', { ry: i * 1.047, sw: 0 });
      l.box(0, 0.36, 0, 0.09, 0.14, 0.09, '#5c8a3c', { rz: 0.25, sw: 0 });
      l.box(0.36, 0.03, 0.12, 0.3, 0.05, 0.24, '#5fa648', { rz: 0.2, sw: 0.02 });
      l.box(-0.3, 0.05, -0.22, 0.24, 0.05, 0.2, '#5fa648', { sw: 0.02 });
    },
    lavender() {
      l.blob(0, 0, 0, 0.36, 0.2, 0.36, '#7da36c');
      for (let i = 0; i < 9; i++) {
        const x = ((i % 3) - 1) * 0.12,
          z = (((i / 3) | 0) - 1) * 0.12;
        l.box(x * 1.35, 0.12, z * 1.35, 0.025, 0.24, 0.025, '#7da36c', { ch: 0, sw: 0.2 });
        l.box(x * 1.5, 0.3, z * 1.5, 0.07, 0.24, 0.07, i % 2 ? '#8b62d6' : '#a37be6', { ch: 0.02, sw: 0.2 });
      }
    },
    sun() {
      l.box(0, 0, 0, 0.07, 1.2, 0.07, '#5fa648', { sw: 0.12 });
      l.box(0.14, 0.5, 0, 0.3, 0.04, 0.18, '#6fb552', { rz: 0.4, sw: 0.12 });
      l.box(-0.14, 0.7, 0, 0.3, 0.04, 0.18, '#6fb552', { rz: -0.4, sw: 0.12 });
      for (let i = 0; i < 4; i++) l.box(0, 1.02, 0.1, 0.56, 0.17, 0.05, '#f7c12e', { rz: (i * Math.PI) / 4, ch: 0.02, sw: 0.12 });
      l.box(0, 0.99, 0.14, 0.24, 0.24, 0.07, '#6b4226', { sw: 0.12 });
    },
  };
  D[kind]();
  return l.geometry();
}

/* ---------- Ruchome postacie ---------- */
const part = (fn, x, y, z, seed = 4) => {
  const g = new Geo(seed);
  fn(g);
  const m = g.mesh();
  m.position.set(x, y, z);
  return m;
};
export function person(o) {
  const G = new THREE.Group(),
    B = new THREE.Group();
  G.add(B);
  const skin = o.skin || '#f0bf94',
    sh = o.shirt,
    pt = o.pants || '#3d5a80';
  // udo z łydką i ramię z przedramieniem, zgięte w kolanie i łokciu
  const leg = (s) => {
    const u = part((g) => g.box(0, -0.2, 0, 0.17, 0.22, 0.19, pt), s * 0.105, 0.37, 0),
      d = part(
        (g) => {
          g.box(0, -0.175, 0, 0.162, 0.19, 0.182, pt);
          g.box(0, -0.19, 0.03, 0.19, 0.13, 0.26, '#5a3a28');
        },
        0,
        -0.18,
        0,
      );
    u.add(d);
    return [u, d];
  };
  const arm = (s) => {
    const u = part((g) => g.box(0, -0.18, 0, 0.13, 0.22, 0.16, sh), s * 0.275, 0.74, 0),
      d = part(
        (g) => {
          g.box(0, -0.06, 0, 0.124, 0.08, 0.15, sh);
          g.box(0, -0.19, 0, 0.115, 0.16, 0.135, skin);
        },
        0,
        -0.16,
        0,
      );
    u.add(d);
    return [u, d];
  };
  const [lL, kL] = leg(-1),
    [lR, kR] = leg(1),
    [aL, eL] = arm(-1),
    [aR, eR] = arm(1);
  const torso = part(
    (g) => {
      g.box(0, 0, 0, 0.42, 0.42, 0.27, sh);
      g.box(0, 0, 0, 0.44, 0.17, 0.29, pt);
      for (const s of [-1, 1]) g.box(s * 0.12, 0.1, 0.0, 0.07, 0.33, 0.29, pt, { ch: 0.01 });
    },
    0,
    0.35,
    0,
  );
  const head = part(
    (g) => {
      g.box(0, 0, 0, 0.38, 0.36, 0.36, skin, { ch: 0.06 });
      for (const s of [-1, 1]) g.box(s * 0.09, 0.13, 0.18, 0.05, 0.08, 0.02, '#2c211c', { ch: 0 });
      const h = o.hair || '#6b3f22';
      g.box(0, 0.12, -0.13, 0.42, 0.28, 0.16, h);
      g.box(0, 0.3, -0.01, 0.42, 0.1, 0.4, h);
      if (o.long) for (const s of [-1, 1]) g.box(s * 0.19, -0.08, -0.08, 0.09, 0.36, 0.13, h);
      if (o.hat === 'straw') {
        g.cyl(0, 0.34, 0, 0.4, 0.38, 0.05, '#efcf7c', 9);
        g.cyl(0, 0.38, 0, 0.24, 0.2, 0.18, '#efcf7c', 9);
        g.cyl(0, 0.385, 0, 0.245, 0.24, 0.05, sh, 9);
      }
      if (o.hat === 'cap') {
        g.box(0, 0.33, 0, 0.43, 0.13, 0.42, o.hc || BEET, { ch: 0.04 });
        g.box(0, 0.33, 0.27, 0.34, 0.05, 0.2, o.hc || BEET);
      }
      if (o.hat === 'wool') {
        g.box(0, 0.27, -0.01, 0.45, 0.22, 0.43, o.hc || '#3f8f8f', { ch: 0.06 });
        g.blob(0, 0.48, 0, 0.16, 0.15, 0.16, '#fff7ea');
      }
    },
    0,
    0.77,
    0,
  );
  const HIP = 0.38,
    up = new THREE.Group();
  up.add(torso, head, aL, aR);
  B.add(up, lL, lR);
  // hold: prawa dłoń, holdL: lewa, put: ziemia przed postacią (wiadro przy dojeniu)
  G.hold = new THREE.Group();
  G.hold.position.set(0, -0.19, 0.06);
  eR.add(G.hold);
  G.holdL = new THREE.Group();
  G.holdL.position.set(0, -0.19, 0.03);
  eL.add(G.holdL);
  G.put = new THREE.Group();
  G.put.position.set(0, 0.25, 0.42);
  G.add(G.put);
  let ph = 0,
    q = null;
  const mixN = (k, o, e) => (q[k] += (o[k] - q[k]) * e),
    mixA = (k, o, e) => {
      for (let i = 0; i < o[k].length; i++) q[k][i] += (o[k][i] - q[k][i]) * e;
    };
  G.pose = (dt, v, act = 0, t = 0, c) => {
    ph += dt * v * 5.2;
    const o = target(v, act, t, c, ph, G.id);
    if (!q) q = o;
    else {
      const e = 1 - Math.exp(-dt * (act ? 20 : 15));
      for (const k of ['eL', 'eR', 'lL', 'lR', 'kL', 'kR', 'sp', 'y', 'z', 'tw']) mixN(k, o, e);
      for (const k of ['aL', 'aR', 'b', 'h']) mixA(k, o, e);
    }
    lL.rotation.set(q.lL, 0, -q.sp);
    lR.rotation.set(q.lR, 0, q.sp);
    kL.rotation.x = q.kL;
    kR.rotation.x = q.kR;
    aL.rotation.set(...q.aL);
    aR.rotation.set(...q.aR);
    eL.rotation.x = q.eL;
    eR.rotation.x = q.eR;
    // góra pochyla się w biodrach, nogi zostają na ziemi
    up.rotation.set(...q.b);
    up.position.set(0, HIP * (1 - Math.cos(q.b[0])), -HIP * Math.sin(q.b[0]));
    head.rotation.set(q.h[0] - q.b[0] * 0.35, q.h[1], 0);
    B.position.set(0, q.y, q.z);
    B.rotation.x = 0;
    // narzędzie trzyma kąt podany w pozie, cokolwiek robi ręka
    G.hold.rotation.x = q.tw ? q.tw - (q.aR[0] + q.eR + q.b[0]) : 0;
    G.holdL.rotation.x = -(q.aL[0] + q.eL + q.b[0]);
  };
  return G;
}
export function can() {
  const g = new Geo(2);
  g.cyl(0, -0.16, 0.05, 0.13, 0.11, 0.22, '#4b93b8', 8);
  g.box(0, -0.06, 0.24, 0.05, 0.05, 0.24, '#4b93b8', { rx: -0.5 });
  g.box(0, 0.04, 0.05, 0.04, 0.05, 0.22, '#2f6f8f');
  return g.mesh();
}

function legs(G, list, h, w, c, foot) {
  const mk = (q) =>
    part(
      (g) => {
        for (const [x, z] of q) {
          g.box(x, -h, z, w, h + 0.05, w, c);
          g.box(x, -h, z, w + 0.015, 0.07, w + 0.015, foot, { ch: 0.01 });
        }
      },
      0,
      h,
      0,
    );
  const a = mk([list[0], list[3]]),
    b = mk([list[1], list[2]]);
  G.add(a, b);
  return [a, b];
}
const legs4 = (G, list, h, w, c, foot) =>
  list.map(([x, z]) => {
    const m = part(
      (g) => {
        g.box(0, -h, 0, w, h + 0.05, w, c);
        g.box(0, -h, 0.01, w + 0.015, 0.07, w + 0.03, foot, { ch: 0.01 });
      },
      x,
      h,
      z,
    );
    G.add(m);
    return m;
  });
export function animal(kind) {
  const G = new THREE.Group();
  let L, H, hy;
  const four = (x, z) => [
    [-x, z],
    [x, z],
    [-x, -z],
    [x, -z],
  ];
  if (kind === 'cow' || kind === 'cowred') {
    const w = kind === 'cow' ? '#fbf6ef' : '#a5502f',
      p = kind === 'cow' ? '#34302f' : '#8c4024';
    L = legs(G, four(0.2, 0.42), 0.36, 0.16, w, '#4b4039');
    G.add(
      part(
        (g) => {
          g.box(0, 0.34, 0, 0.66, 0.6, 1.22, w, { ch: 0.09 });
          g.box(0.2, 0.56, 0.12, 0.3, 0.4, 0.5, p, { ch: 0.05 });
          g.box(-0.18, 0.52, -0.3, 0.33, 0.44, 0.42, p, { ch: 0.05 });
          g.box(0.17, 0.44, -0.47, 0.34, 0.3, 0.3, p, { ch: 0.05 });
          g.box(0, 0.25, -0.26, 0.3, 0.14, 0.3, '#f2a7b1');
          g.box(0, 0.45, -0.63, 0.05, 0.42, 0.05, w);
          g.box(0, 0.36, -0.64, 0.09, 0.14, 0.08, p);
        },
        0,
        0,
        0,
      ),
    );
    hy = 0.78;
    H = part(
      (g) => {
        g.box(0, -0.13, 0.16, 0.38, 0.4, 0.36, w, { ch: 0.06 });
        g.box(0, -0.17, 0.36, 0.34, 0.22, 0.2, '#f2b3ad', { ch: 0.05 });
        g.box(0.1, 0.05, 0.2, 0.2, 0.2, 0.3, p, { ch: 0.04 });
        for (const s of [-1, 1]) {
          g.box(s * 0.27, 0.12, 0.08, 0.2, 0.1, 0.08, p);
          g.box(s * 0.15, 0.27, 0.1, 0.07, 0.14, 0.07, '#efe3cd');
          g.box(s * 0.11, 0.08, 0.35, 0.05, 0.07, 0.03, '#241c19', { ch: 0 });
          g.box(s * 0.08, -0.08, 0.465, 0.05, 0.05, 0.02, '#b56a6a', { ch: 0 });
        }
      },
      0,
      hy,
      0.58,
    );
  } else if (kind === 'sheep') {
    L = legs(G, four(0.15, 0.24), 0.28, 0.11, '#4b4039', '#2f2825');
    G.add(
      part(
        (g) => {
          g.blob(0, 0.24, 0, 0.6, 0.54, 0.84, '#fbf7ee', { ao: 0.2 });
          for (let i = 0; i < 9; i++)
            g.blob(Math.cos(i * 2.4) * 0.22, 0.42 + (i % 3) * 0.1, ((i % 5) - 2) * 0.16, 0.3, 0.28, 0.3, '#fffdf6', { ao: 0.12, ry: i });
        },
        0,
        0,
        0,
      ),
    );
    hy = 0.6;
    H = part(
      (g) => {
        g.box(0, -0.14, 0.1, 0.25, 0.28, 0.3, '#4b4039', { ch: 0.05 });
        g.blob(0, 0.08, 0.04, 0.3, 0.17, 0.26, '#fffdf6');
        for (const s of [-1, 1]) {
          g.box(s * 0.18, 0.02, 0.04, 0.14, 0.08, 0.07, '#4b4039');
          g.box(s * 0.075, 0.03, 0.25, 0.04, 0.05, 0.02, '#ffffff', { ch: 0 });
        }
      },
      0,
      hy,
      0.38,
    );
  } else if (kind === 'goat') {
    L = legs(G, four(0.13, 0.25), 0.34, 0.1, '#d9cdbd', '#4b4039');
    G.add(
      part(
        (g) => {
          g.box(0, 0.3, 0, 0.42, 0.42, 0.8, '#efe6d8', { ch: 0.07 });
          g.box(0, 0.45, 0.14, 0.44, 0.28, 0.34, '#a77f5c', { ch: 0.05 });
          g.box(0, 0.62, -0.42, 0.1, 0.18, 0.08, '#a77f5c');
        },
        0,
        0,
        0,
      ),
    );
    hy = 0.74;
    H = part(
      (g) => {
        g.box(0, -0.1, 0.1, 0.24, 0.28, 0.32, '#efe6d8', { ch: 0.05 });
        g.box(0, -0.24, 0.2, 0.08, 0.16, 0.07, '#d9cdbd');
        for (const s of [-1, 1]) {
          g.box(s * 0.08, 0.15, 0.02, 0.06, 0.26, 0.07, '#6f655c', { rx: -0.45 });
          g.box(s * 0.17, 0.05, 0.03, 0.14, 0.07, 0.06, '#a77f5c');
          g.box(s * 0.075, 0.03, 0.26, 0.04, 0.05, 0.02, '#241c19', { ch: 0 });
        }
      },
      0,
      hy,
      0.38,
    );
  } else if (kind === 'pig') {
    L = legs(G, four(0.15, 0.24), 0.18, 0.13, '#eb95a3', '#a85c6c');
    G.add(
      part(
        (g) => {
          g.box(0, 0.14, 0, 0.52, 0.46, 0.84, '#f5aab5', { ch: 0.1 });
          g.box(0.05, 0.42, -0.44, 0.07, 0.12, 0.07, '#eb95a3', { rz: 0.5 });
          g.box(-0.12, 0.4, -0.12, 0.3, 0.22, 0.3, '#d9808f', { ch: 0.04 });
        },
        0,
        0,
        0,
      ),
    );
    hy = 0.4;
    H = part(
      (g) => {
        g.box(0, -0.16, 0.1, 0.38, 0.36, 0.3, '#f5aab5', { ch: 0.07 });
        g.box(0, -0.09, 0.28, 0.2, 0.15, 0.1, '#e58595');
        for (const s of [-1, 1]) {
          g.box(s * 0.13, 0.16, 0.12, 0.13, 0.13, 0.06, '#e58595', { rx: 0.4 });
          g.box(s * 0.1, 0.05, 0.25, 0.045, 0.06, 0.02, '#241c19', { ch: 0 });
          g.box(s * 0.045, -0.04, 0.33, 0.03, 0.05, 0.01, '#8c4150', { ch: 0 });
        }
      },
      0,
      hy,
      0.4,
    );
  } else {
    // kura, kaczka
    const d = kind === 'duck',
      c = d ? '#ffffff' : kind === 'hen2' ? '#c8743a' : '#fff6e8',
      b = '#f2a02c';
    L = legs(
      G,
      [
        [-0.07, 0],
        [0.07, 0],
        [0.07, 0],
        [-0.07, 0],
      ].map((q) => [q[0], q[1]]),
      0.13,
      0.045,
      b,
      b,
    );
    G.add(
      part(
        (g) => {
          g.box(0, 0.12, 0, 0.3, 0.27, 0.42, c, { ch: 0.07 });
          g.box(0, 0.26, -0.23, 0.2, 0.2, 0.12, d ? c : '#7d4a2b', { rx: 0.35 });
          for (const s of [-1, 1]) g.box(s * 0.16, 0.17, -0.02, 0.05, 0.15, 0.26, d ? '#eef3f5' : kind === 'hen2' ? '#a95c2c' : '#f0dcc0');
        },
        0,
        0,
        0,
      ),
    );
    hy = 0.4;
    H = part(
      (g) => {
        g.box(0, -0.06, 0.02, 0.18, 0.27, 0.18, c, { ch: 0.04 });
        g.box(0, 0.05, 0.14, d ? 0.13 : 0.07, 0.06, d ? 0.14 : 0.1, b);
        if (!d) {
          g.box(0, 0.2, 0.01, 0.05, 0.1, 0.16, '#d92f3a');
          g.box(0, -0.04, 0.12, 0.05, 0.09, 0.05, '#d92f3a');
        }
        for (const s of [-1, 1]) g.box(s * 0.085, 0.1, 0.05, 0.02, 0.05, 0.04, '#241c19', { ch: 0 });
      },
      0,
      hy,
      0.17,
    );
  }
  const B = G.children[2],
    bird = kind === 'hen' || kind === 'hen2' || kind === 'duck',
    len = L[0].position.y;
  G.add(H);
  let ph = Math.random() * 6,
    sp = 0;
  const hz = H.position.z;
  G.pose = (dt, v, eat, t) => {
    sp += (v - sp) * Math.min(1, dt * 10);
    if (sp < 0.04) sp = 0;
    const A = (0.32 + 0.3 * Math.min(1, sp / (len * 9))) * Math.min(1, sp / 0.3),
      w = Math.min(1, sp / 0.4);
    ph += dt * Math.min(16, (sp * 1.25) / (len * 0.42));
    const q = Math.sin(ph),
      s = q * A;
    L[0].rotation.x = s;
    L[1].rotation.x = -s;
    const up = Math.abs(Math.cos(ph)) * len * 0.12 * w;
    B.position.y = up;
    B.rotation.z = bird ? q * w * (kind === 'duck' ? 0.13 : 0.05) : q * w * 0.025;
    const k = eat && sp < 0.1 ? 0.75 + Math.sin(t * 6 + ph) * 0.16 : Math.sin(t * 0.9 + ph) * 0.06;
    H.rotation.x += (k - H.rotation.x) * Math.min(1, dt * 6);
    H.rotation.y += ((sp ? 0 : Math.sin(t * 0.5 + G.id * 1.7) * 0.4) - H.rotation.y) * Math.min(1, dt * 3);
    H.position.y = hy + up - Math.max(0, H.rotation.x) * hy * 0.34;
    H.position.z = hz + (bird ? Math.sin(ph * 2) * 0.035 * w : 0);
  };
  return G;
}

/* ---------- Maszyny ---------- */
export function combine() {
  const G = new THREE.Group(),
    c = '#d8433a';
  G.add(
    part(
      (g) => {
        g.box(0, 0.42, -0.35, 1.25, 0.85, 1.9, c, { ch: 0.09 });
        g.box(0, 1.24, -0.7, 1.05, 0.22, 1.1, '#b8332e');
        g.box(0, 0.42, -0.35, 1.3, 0.14, 1.95, '#3b3f42');
        g.box(0, 1.2, 0.35, 0.95, 0.08, 0.75, '#3b3f42');
        g.box(0, 2.0, 0.35, 1.08, 0.1, 0.9, c);
        for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * 0.46, 1.25, 0.35 + b * 0.34, 0.07, 0.78, 0.07, '#3b3f42');
        g.box(-0.72, 1.3, -0.5, 0.2, 0.2, 0.2, '#f2b92c');
        g.box(-1.15, 1.36, -0.5, 0.95, 0.17, 0.17, '#f2b92c', { rz: -0.12 });
        g.box(0.4, 1.4, -1.0, 0.13, 0.5, 0.13, '#3b3f42');
        g.box(0, 0.3, 0.85, 0.7, 0.35, 0.7, '#3b3f42', { rx: 0.2 });
        g.box(0, 0.12, 1.32, 2.0, 0.14, 0.62, '#f2b92c');
        g.box(0, 0.12, 1.02, 2.0, 0.5, 0.1, '#f2b92c');
        for (const s of [-1, 1]) g.box(s * 1.0, 0.12, 1.36, 0.09, 0.4, 0.72, '#d9971a');
        for (const s of [-1, 1]) g.box(s * 0.42, 0.72, 0.62, 0.22, 0.17, 0.06, '#fff3c4');
      },
      0,
      0,
      0,
    ),
  );
  const gl = new Geo(3);
  gl.box(0, 1.28, 0.35, 0.88, 0.72, 0.68, '#bfe9f5');
  const gm = gl.mesh(M.glass, false);
  G.add(gm);
  const wheel = (r, w, x, z) => {
    const m = part(
      (g) => {
        const q = new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(w / 2, 0, 0);
        g.st.push(q);
        g.cyl(0, 0, 0, r, r, w, '#33373a', 10);
        g.cyl(0, -0.02, 0, r * 0.5, r * 0.5, w + 0.04, '#f2b92c', 8);
        g.pop();
        for (let i = 0; i < 10; i++) {
          const a = i * 0.628;
          g.box(0, Math.cos(a) * r - 0.03, Math.sin(a) * r, w, 0.07, 0.08, '#4a4f52', { rx: a, ch: 0 });
        }
      },
      x,
      r,
      z,
    );
    G.add(m);
    return m;
  };
  const wh = [wheel(0.46, 0.3, -0.7, 0.3), wheel(0.46, 0.3, 0.7, 0.3), wheel(0.3, 0.24, -0.62, -1.05), wheel(0.3, 0.24, 0.62, -1.05)];
  const reel = part(
    (g) => {
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        g.box(0, Math.cos(a) * 0.33 - 0.03, Math.sin(a) * 0.33, 1.86, 0.06, 0.05, '#fff3c4', { rx: a });
      }
      for (const s of [-1, 0, 1])
        for (let i = 0; i < 3; i++) {
          const a = i * 1.047;
          g.box(s * 0.9, -Math.cos(a) * 0.33, -Math.sin(a) * 0.33, 0.05, 0.66, 0.05, '#b8332e', { ch: 0, rx: a });
        }
    },
    0,
    0.55,
    1.45,
  );
  G.add(reel);
  G.drive = (d) => {
    wh.forEach((w, i) => (w.rotation.x += d / (i < 2 ? 0.46 : 0.3)));
    reel.rotation.x += d * 3;
  };
  return G;
}
export function arm() {
  // ramię na dwóch przegubach, kinematyka odwrotna w płaszczyźnie
  const G = new THREE.Group(),
    c = '#f28c28',
    L1 = 1.35,
    L2 = 1.2;
  G.add(
    part(
      (g) => {
        g.cyl(0, 0, 0, 0.5, 0.44, 0.22, '#4a5257', 10);
        g.cyl(0, 0.2, 0, 0.36, 0.34, 0.14, '#6f7a80', 10);
      },
      0,
      0,
      0,
    ),
  );
  const T = new THREE.Group();
  T.position.y = 0.34;
  G.add(T);
  T.add(
    part(
      (g) => {
        g.box(0, 0, 0, 0.5, 0.42, 0.46, c, { ch: 0.06 });
        g.box(-0.3, 0.05, 0, 0.26, 0.3, 0.34, '#4a5257');
      },
      0,
      0,
      0,
    ),
  );
  const S = new THREE.Group();
  S.position.y = 0.36;
  T.add(S);
  S.add(
    part(
      (g) => {
        g.box(L1 / 2, -0.12, 0, L1 + 0.24, 0.24, 0.26, c, { ch: 0.06 });
        g.box(0, -0.16, 0, 0.3, 0.32, 0.42, '#4a5257');
        g.box(L1 * 0.5, -0.05, 0.14, 0.6, 0.1, 0.03, '#fff4e6');
      },
      0,
      0,
      0,
    ),
  );
  const E = new THREE.Group();
  E.position.x = L1;
  S.add(E);
  E.add(
    part(
      (g) => {
        g.box(L2 / 2, -0.095, 0, L2 + 0.1, 0.19, 0.2, c, { ch: 0.05 });
        g.box(0, -0.14, 0, 0.28, 0.28, 0.36, '#4a5257');
      },
      0,
      0,
      0,
    ),
  );
  const W = new THREE.Group();
  W.position.x = L2;
  E.add(W);
  W.add(
    part(
      (g) => {
        g.box(0, -0.1, 0, 0.18, 0.2, 0.18, '#4a5257');
        g.box(0, -0.2, 0, 0.6, 0.1, 0.16, '#6f7a80');
        for (const s of [-1, 1]) g.box(s * 0.31, -0.42, 0, 0.05, 0.26, 0.2, '#4a5257');
      },
      0,
      0,
      0,
    ),
  );
  G.reach = (yaw, r, y) => {
    y -= 0.7;
    const D = Math.min(1, Math.max(-1, (r * r + y * y - L1 * L1 - L2 * L2) / (2 * L1 * L2))),
      b = -Math.acos(D),
      a = Math.atan2(y, r) - Math.atan2(L2 * Math.sin(b), L1 + L2 * Math.cos(b));
    T.rotation.y = yaw;
    S.rotation.z = a;
    E.rotation.z = b;
    W.rotation.z = -(a + b);
  };
  return G;
}
export function drone() {
  const G = new THREE.Group();
  G.add(
    part(
      (g) => {
        g.box(0, 0, 0, 0.44, 0.18, 0.44, '#fff7ea', { ch: 0.05 });
        g.box(0, 0.16, 0, 0.26, 0.07, 0.26, BEET);
        for (const a of [-1, 1]) {
          g.box(0, 0.07, 0, 1.0, 0.06, 0.08, '#4a5257', { ry: a * 0.785 });
          for (const b of [-1, 1]) g.cyl(a * 0.35, 0.06, b * 0.35, 0.06, 0.05, 0.13, '#4a5257', 6);
        }
        g.cyl(0, -0.27, 0, 0.17, 0.2, 0.26, '#4b93b8', 8);
        g.cyl(0, -0.33, 0, 0.13, 0.05, 0.07, '#4a5257', 8);
      },
      0,
      0,
      0,
    ),
  );
  G.rot = [];
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const m = part(
        (g) => {
          g.box(0, 0, 0, 0.5, 0.02, 0.06, '#2f3437', { ch: 0 });
        },
        a * 0.35,
        0.2,
        b * 0.35,
      );
      G.add(m);
      G.rot.push(m);
    }
  return G;
}
export function belt(k, x0, x1, z, y = 0.42) {
  const L = x1 - x0,
    g = k.g;
  g.box((x0 + x1) / 2, y - 0.1, z, L, 0.12, 0.72, '#3b4145');
  for (const s of [-1, 1]) g.box((x0 + x1) / 2, y - 0.14, z + s * 0.4, L, 0.22, 0.08, '#f2b92c');
  const n = Math.round(L / 1.3);
  for (let i = 0; i <= n; i++)
    for (const s of [-1, 1]) g.box(x0 + 0.2 + ((L - 0.4) * i) / n, 0, z + s * 0.32, 0.1, y - 0.1, 0.1, '#6f7a80');
  for (let i = 0; i < L / 0.3; i++) g.box(x0 + 0.15 + i * 0.3, y + 0.012, z, 0.05, 0.012, 0.66, '#59636a', { ch: 0 });
}
export function millbox(k, x, z) {
  k.at(x, 0, z, 0, ({ g, w }) => {
    g.box(0, 0, 0, 1.9, 0.3, 1.7, '#6f7a80');
    g.box(0, 0.26, -0.05, 1.7, 1.35, 1.5, '#3f8f8f', { ch: 0.08 });
    g.box(0, 1.56, -0.05, 1.8, 0.14, 1.6, '#fff4e6');
    g.cyl(-0.35, 1.68, -0.1, 0.25, 0.52, 0.5, '#c9d2d6', 8);
    g.cyl(0.55, 1.68, -0.35, 0.13, 0.13, 0.72, '#4a5257', 8);
    g.cyl(0.55, 2.36, -0.35, 0.19, 0.17, 0.1, '#4a5257', 8);
    for (const s of [-1, 1]) g.box(s * 0.88, 0.36, -0.05, 0.06, 0.62, 0.84, '#22282b');
    g.box(0.3, 0.75, 0.72, 0.62, 0.45, 0.06, '#fff4e6');
    w.box(0.14, 0.94, 0.75, 0.13, 0.13, 0.05, '#7be08a');
    w.box(0.36, 0.94, 0.75, 0.13, 0.13, 0.05, '#ffd27a');
  });
}
export function greenhouse(k, x, z, W = 4.4, D = 2.8) {
  k.at(x, 0, z, 0, ({ g, q, w }) => {
    const H = 1.35,
      R = 0.95,
      c = '#fff7ea';
    g.box(0, -0.05, 0, W + 0.1, 0.28, D + 0.1, '#a39b95');
    g.box(0, 0.2, 0, W - 0.2, 0.04, D - 0.2, '#c9b27d');
    for (let i = 0; i <= 4; i++) {
      const X = -W / 2 + (i * W) / 4;
      for (const s of [-1, 1]) {
        g.box(X, 0.2, (s * D) / 2, 0.09, H, 0.09, c);
        g.box(X, H + 0.2 + R / 2 - 0.045, (s * D) / 4, 0.08, 0.08, Math.hypot(D / 2, R), c, { rx: s * Math.atan2(R, D / 2) });
      }
    }
    for (const s of [-1, 1]) {
      g.box(0, H + 0.16, (s * D) / 2, W, 0.09, 0.09, c);
      g.box(0, 0.75, (s * D) / 2, W, 0.06, 0.06, c);
      g.box((s * W) / 2, 0.75, 0, 0.06, 0.06, D, c);
      g.box((s * W) / 2, H + 0.16, 0, 0.09, 0.09, D, c);
    }
    g.box(0, H + R + 0.14, 0, W + 0.1, 0.11, 0.11, c);
    q.box(0, 0.2, 0, W, H, D, '#c9f2ee', { ch: 0, ao: 0, j: 0 });
    q.at(0, H + 0.2, 0, Math.PI / 2, (q) => q.prism(0, 0, 0, D, R, W, '#c9f2ee', { ao: 0, j: 0 }));
    for (const X of [-1.1, 1.1]) w.box(X, H + 0.05, 0, 0.9, 0.05, 0.12, '#f7a8ff', { ch: 0 });
  });
}

/* ================= 0.2: nabrzeże, statek, palety ================= */
export function quay(k, x0, z0, x1, z1) {
  // pomost na palach, poziom gruntu
  const g = k.g,
    w = x1 - x0,
    d = z1 - z0,
    cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    n = Math.round(d / 0.36);
  g.box(cx, -0.42, cz, w - 0.1, 0.3, d - 0.1, '#6b4630', { j: 0 });
  for (let i = 0; i < n; i++) g.box(cx, -0.13, z0 + ((i + 0.5) * d) / n, w, 0.13, d / n - 0.03, WOOD, { j: 0.09 });
  for (let z = z0 + 0.3; z <= z1 - 0.2; z += (d - 0.6) / 4)
    for (const x of [x0 + 0.5, x1 - 0.12]) g.cyl(x, -1.9, z, 0.17, 0.17, 1.75, DWOOD, 7);
  for (const z of [z0 + 0.35, z1 - 0.35]) {
    g.cyl(x1 - 0.22, -0.02, z, 0.15, 0.13, 0.42, '#4a5257', 8);
    g.cyl(x1 - 0.22, 0.38, z, 0.2, 0.2, 0.08, '#4a5257', 8);
  }
  for (let i = 0; i < 4; i++) g.cyl(x1 + 0.1, -0.75, z0 + 1 + (i * (d - 2)) / 3, 0.26, 0.26, 0.5, '#33373a', 8);
}
export function board(k, x, z) {
  // tablica zamówień
  k.at(x, 0, z, 0, ({ g, w }) => {
    for (const s of [-1, 1]) g.box(s * 0.82, 0, 0, 0.15, 1.75, 0.15, DWOOD);
    g.box(0, 0.55, 0, 1.75, 1.0, 0.1, WOOD);
    g.box(0, 0.62, 0.05, 1.55, 0.86, 0.05, '#3f8f8f');
    g.roof(0, 1.62, 0, 0.6, 0.22, 0.6, BEET, { n: 2 });
    g.box(0, 1.6, 0, 2.1, 0.1, 0.5, BEET);
    for (const [a, b, c, q] of [
      [-0.5, 1.08, '#fff7ea', 0.05],
      [0.05, 1.05, '#f7cf3e', -0.06],
      [0.52, 1.1, '#fff7ea', 0.04],
      [-0.42, 0.7, '#f7b7cd', -0.05],
      [0.2, 0.68, '#fff7ea', 0.05],
    ]) {
      g.box(a, b, 0.09, 0.36, 0.3, 0.02, c, { rz: q, ch: 0 });
      g.box(a, b + 0.19, 0.105, 0.22, 0.03, 0.01, '#4b4642', { rz: q, ch: 0 });
      g.box(a - 0.03, b + 0.1, 0.105, 0.16, 0.03, 0.01, '#4b4642', { rz: q, ch: 0 });
    }
  });
}
export const pallet = (k) => {
  const g = k.g;
  for (const z of [-0.38, 0, 0.38]) g.box(0, 0, z, 1.02, 0.09, 0.13, DWOOD);
  for (let i = 0; i < 5; i++) g.box(-0.42 + i * 0.21, 0.09, 0, 0.17, 0.05, 0.96, '#d3a06c');
};
// rękaw silosa: rura wysuwana teleskopowo nad ładownię, z lejem na końcu
export function siloBoom() {
  const G = new THREE.Group(),
    P = [
      part((g) => g.box(1.65, -0.13, 0, 3.5, 0.3, 0.3, '#f2b92c', { ch: 0.05 }), 0, 0, 0),
      part((g) => g.box(-1.6, -0.09, 0, 3.4, 0.22, 0.22, '#ffd15c', { ch: 0.04 }), 0, 0, 0),
      part(
        (g) => {
          g.box(-1.5, -0.05, 0, 3.2, 0.15, 0.15, '#e6ecef', { ch: 0.03 });
          g.box(0, -0.3, 0, 0.34, 0.46, 0.34, '#4a5257', { ch: 0.05 });
          g.cyl(0, -1.25, 0, 0.17, 0.13, 1, '#c9d2d6', 9);
        },
        0,
        0,
        0,
      ),
    ];
  G.add(...P);
  G.set = (a, r) => {
    G.rotation.y = a;
    P[2].position.x = r;
    P[1].position.x = 3.3 + Math.max(0, r - 3.3) * 0.5;
  };
  G.set(Math.PI / 2, 3.4);
  return G;
}
// kubełki elewatora i wskaźnik, ile jest w środku
export function siloLift() {
  const G = new THREE.Group(),
    q = [];
  for (let i = 0; i < 7; i++) {
    const m = part((g) => g.box(0, 0, 0, 0.3, 0.2, 0.24, '#e07a2e', { ch: 0.03 }), -1.15, 0, 0);
    q.push(m);
    G.add(m);
  }
  const bar = part((g) => g.box(0, 0, 0, 0.2, 1, 0.07, '#f2b92c', { ch: 0 }), 0.75, 0.5, 1.36),
    bg = part((g) => g.box(0, 0, 0, 0.32, 3.7, 0.05, '#4a5257', { ch: 0.02 }), 0.75, 0.42, 1.33);
  G.add(bar, bg);
  let p = 0;
  G.run = (dt, on, n) => {
    if (on) p = (p + dt * 0.55) % 1;
    q.forEach((m, i) => (m.position.y = 0.2 + (((i + p * 7) / 7) % 1) * 5.8));
    bar.visible = n > 0.004;
    bar.scale.y = Math.max(0.02, n * 3.55);
  };
  G.run(0, 0, 0);
  return G;
}
export function ship() {
  // statek towarowy, dziób w stronę +z, y=0 to lustro wody
  const G = new THREE.Group(),
    g = new Geo(12),
    w = new Geo(13);
  const o = [
      [-1.25, -4.1],
      [1.25, -4.1],
      [1.5, -2.6],
      [1.5, 1.6],
      [0.95, 3.6],
      [0, 4.8],
      [-0.95, 3.6],
      [-1.5, 1.6],
      [-1.5, -2.6],
    ],
    sc = (a, b) => o.map((p) => [p[0] * a, p[1] * b]);
  g.loft(sc(0.78, 0.88), sc(0.9, 0.95), 0.55, 0, -0.35, 0, '#8b1639', { ao: 0.2 });
  g.loft(sc(0.9, 0.95), sc(1, 1), 0.62, 0, 0.2, 0, '#2f7f86', { ao: 0.12 });
  g.loft(sc(1.03, 1.02), sc(1.03, 1.02), 0.12, 0, 0.8, 0, '#fff4e6');
  g.loft(sc(0.92, 0.93), sc(0.92, 0.93), 0.03, 0, 0.91, 0, WOOD);
  g.box(0, 0.92, -2.95, 2.0, 0.85, 1.5, '#fff7ea', { ch: 0.08 });
  g.box(0, 1.75, -2.85, 1.6, 0.72, 1.1, '#fff7ea', { ch: 0.07 });
  g.box(0, 2.45, -2.85, 1.85, 0.11, 1.4, BEET);
  w.box(0, 1.95, -2.85, 1.64, 0.34, 1.14, '#ffe2a0', { ch: 0 });
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) w.cyl(s * 1.0, 1.32, -3.4 + i * 0.45, 0.001, 0.12, 0.03, '#ffe2a0', 8, { rz: -s * 1.571 });
  g.cyl(0.35, 2.5, -3.25, 0.24, 0.21, 0.72, BEET, 9);
  g.cyl(0.35, 2.95, -3.25, 0.225, 0.22, 0.14, '#fff4e6', 9);
  g.box(-0.5, 2.5, -2.9, 0.05, 0.8, 0.05, '#4a5257');
  g.box(-0.5, 3.1, -3.05, 0.03, 0.2, 0.32, '#f2b92c');
  g.box(0, 0.94, 3.35, 0.7, 0.22, 0.4, '#4a5257');
  g.cyl(0, 0.94, 4.1, 0.09, 0.08, 0.3, '#4a5257', 7);
  g.cyl(0, 0.92, -1.45, 0.42, 0.36, 0.3, '#4a5257', 9);
  G.add(g.mesh(), w.mesh(M.glow, false));
  const B = new THREE.Group();
  B.position.set(0, 1.2, -1.45);
  G.add(B); // dźwig obracany wokół masztu, wysięg wzdłuż +x
  B.add(
    part(
      (g) => {
        g.box(0, 0, 0, 0.34, 2.5, 0.34, '#f2b92c', { ch: 0.05 });
        g.box(-0.42, 1.7, 0, 0.5, 0.5, 0.5, '#4a5257');
        g.box(0.05, 0.5, 0.3, 0.5, 0.6, 0.4, '#fff7ea', { ch: 0.05 });
        g.box(1.55, 2.4, 0, 3.3, 0.24, 0.26, '#f2b92c', { ch: 0.03 });
        for (let i = 0; i < 4; i++) g.box(0.5 + i * 0.85, 2.39, 0, 0.1, 0.27, 0.29, '#d9971a', { ch: 0 });
      },
      0,
      0,
      0,
    ),
  );
  // wysięgnik teleskopowy: dwa człony wysuwają się z pierwszego tylko tak daleko, jak trzeba
  const X1 = part((g) => g.box(-1.35, 2.44, 0, 2.7, 0.17, 0.18, '#ffd15c', { ch: 0.02 }), 0, 0, 0),
    X2 = part(
      (g) => {
        g.box(-1.2, 2.47, 0, 2.4, 0.11, 0.11, '#e6ecef', { ch: 0.02 });
        g.box(-0.05, 2.4, 0, 0.16, 0.22, 0.24, '#4a5257', { ch: 0.03 });
      },
      0,
      0,
      0,
    );
  B.add(X1, X2);
  const T = part(
      (g) => {
        g.box(0, -0.1, 0, 0.34, 0.14, 0.34, '#4a5257');
      },
      1,
      2.42,
      0,
    ),
    L = part(
      (g) => {
        g.box(0, -1, 0, 0.045, 1, 0.045, '#33373a', { ch: 0, ao: 0 });
      },
      1,
      2.35,
      0,
    );
  B.add(T, L);
  // yaw i promień w układzie statku, y to wysokość haka nad lustrem wody
  G.hook = (yaw, r, y) => {
    B.rotation.y = yaw;
    T.position.x = L.position.x = r;
    const end = Math.max(3.2, r + 0.22); // koniec wysięgnika
    X2.position.x = end;
    X1.position.x = 3.2 + (end - 3.2) * 0.5;
    L.scale.y = Math.max(0.05, 3.55 - y);
  };
  G.mast = [0, -1.45];
  return G;
}
export const pole = (g, h, c = '#e6ecef') => {
  g.cyl(0, 0, 0, 0.3, 0.26, 0.16, '#8b8480', 8);
  g.cyl(0, 0.14, 0, 0.11, 0.07, h, c, 8);
};
export function rotor() {
  return part(
    (g) => {
      g.blob(0, -0.12, 0.02, 0.24, 0.24, 0.26, BEET);
      for (let i = 0; i < 3; i++) {
        const q = new THREE.Matrix4().makeRotationZ((i * Math.PI * 2) / 3);
        g.st.push(new THREE.Matrix4().multiplyMatrices(g.m, q));
        g.box(0.04, 0.08, 0, 0.17, 0.95, 0.05, '#ffffff');
        g.box(0.04, 0.88, 0, 0.17, 0.16, 0.055, BEET);
        g.pop();
      }
    },
    0,
    0,
    0,
  );
}
export function sprayHead() {
  return part(
    (g) => {
      g.cyl(0, 0, 0, 0.09, 0.07, 0.12, '#4b93b8', 7);
      g.box(0, 0.08, 0, 0.62, 0.06, 0.08, '#4b93b8');
      for (const s of [-1, 1]) g.box(s * 0.3, 0.08, 0, 0.07, 0.12, 0.1, '#f2b92c');
    },
    0,
    0,
    0,
  );
}
export const arrow = () => {
  const g = new Geo(3);
  g.cyl(0, 0, 0, 0.0, 0.3, 0.42, '#ffd64a', 4, { ao: 0, j: 0 });
  g.box(0, 0.42, 0, 0.2, 0.3, 0.2, '#ffd64a', { ao: 0, j: 0 });
  return new THREE.Mesh(g.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true }));
};
export const leafDoor = (w, h, c) =>
  part(
    (g) => {
      g.box(w / 2, 0, 0, w, h, 0.09, c);
      g.box(w / 2, h * 0.25, 0, w + 0.01, 0.08, 0.12, DWOOD);
      g.box(w / 2, h * 0.7, 0, w + 0.01, 0.08, 0.12, DWOOD);
      g.box(w - 0.12, h * 0.48, 0, 0.07, 0.07, 0.17, '#f2b92c');
    },
    0,
    0,
    0,
  );
export { part, WOOD, DWOOD, BEET, WALL };
BIO.steppe = { a: '#a9c257', b: '#a0b94e', side: '#8aa142', dirt: '#a8784a', rock: '#8b8480', fl: ['#f7c93e', '#ffffff', '#e2622f'] };
BIO.rocky = { a: '#a9b08a', b: '#a0a881', side: '#8c9470', dirt: '#8f857c', rock: '#77747a', fl: ['#ffffff', '#c7a4ea'] };

/* ================= 0.3: narzędzia, klatki, lina ================= */
// narzędzie trzymane w dłoni: trzonek w górę (+y), ostrze do przodu (+z)
export const TOOLG = {
  hoe: (g) => {
    g.box(0, -0.25, 0, 0.055, 1.05, 0.055, WOOD);
    g.box(0, 0.74, 0.13, 0.24, 0.05, 0.3, '#8b949a', { rx: 0.35 });
  },
  axe: (g) => {
    g.box(0, -0.2, 0, 0.055, 0.8, 0.055, WOOD);
    g.box(0, 0.45, 0.1, 0.07, 0.2, 0.22, '#aab3b8');
    g.box(0, 0.41, 0.22, 0.05, 0.28, 0.07, '#dfe5e8');
  },
  saw: (g) => {
    g.box(0, -0.1, 0, 0.08, 0.2, 0.16, WOOD);
    g.box(0, 0.08, 0.02, 0.025, 0.78, 0.17, '#cfd8dc', { ch: 0 });
    for (let i = 0; i < 8; i++) g.box(0, 0.1 + i * 0.09, 0.115, 0.025, 0.05, 0.04, '#aab3b8', { ch: 0 });
  },
  pick: (g) => {
    g.box(0, -0.2, 0, 0.06, 0.9, 0.06, WOOD);
    g.box(0, 0.62, 0, 0.09, 0.1, 0.62, '#8b949a');
    for (const s of [-1, 1]) g.box(0, 0.57, s * 0.32, 0.06, 0.08, 0.18, '#aab3b8', { rx: s * 0.5 });
  },
  sickle: (g) => {
    g.box(0, -0.14, 0, 0.06, 0.26, 0.06, WOOD);
    for (let i = 0; i < 6; i++) {
      const a = -0.5 + i * 0.5;
      g.box(0, 0.28 - Math.cos(a) * 0.19, 0.12 + Math.sin(a) * 0.19, 0.03, 0.07, 0.12, '#cfd8dc', { rx: -a, ch: 0 });
    }
  },
  hammer: (g) => {
    g.box(0, -0.14, 0, 0.055, 0.5, 0.055, WOOD);
    g.box(0, 0.32, 0.02, 0.12, 0.13, 0.32, '#6f7a80');
  },
  can: (g) => {
    g.cyl(0, -0.2, 0.08, 0.15, 0.13, 0.26, '#4b93b8', 8);
    g.box(0, -0.08, 0.3, 0.05, 0.05, 0.3, '#4b93b8', { rx: -0.5 });
    g.box(0, 0.06, 0.08, 0.04, 0.05, 0.24, '#2f6f8f');
  },
  basket: (g) => {
    g.cyl(0, -0.22, 0.08, 0.13, 0.19, 0.2, '#c98f5a', 8);
    g.cyl(0, -0.04, 0.08, 0.2, 0.2, 0.05, '#8a5b3b', 8);
    g.box(0, 0.16, 0.08, 0.34, 0.04, 0.05, '#8a5b3b');
    for (const s of [-1, 1]) g.box(s * 0.17, -0.02, 0.08, 0.04, 0.2, 0.05, '#8a5b3b');
  },
  bucket: (g) => {
    g.cyl(0, -0.24, 0.06, 0.13, 0.18, 0.28, '#aab3b8', 9);
    g.cyl(0, 0.02, 0.06, 0.19, 0.19, 0.035, '#8b949a', 9);
    g.cyl(0, 0.03, 0.06, 0.16, 0.16, 0.02, '#ffffff', 9);
  },
  shears: (g) => {
    for (const s of [-1, 1]) {
      g.box(s * 0.05, -0.1, 0, 0.05, 0.22, 0.06, BEET, { rz: s * 0.2 });
      g.box(s * 0.02, 0.1, 0, 0.05, 0.38, 0.03, '#dfe5e8', { rz: -s * 0.16, ch: 0 });
    }
  },
  rope: (g) => {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 6.283;
        g.box(Math.cos(a) * 0.15, -0.06 + j * 0.05, Math.sin(a) * 0.15 + 0.06, 0.06, 0.05, 0.12, j % 2 ? '#d9b86a' : '#c9a552', {
          ry: -a,
          ch: 0,
        });
      }
  },
};
Object.assign(TOOLG, {
  lupa(g) {
    g.st.push(g.m.clone());
    g.box(0, -0.34, 0, 0.09, 0.34, 0.09, '#9a5b32', { ch: 0.03 });
    g.box(0, -0.02, 0, 0.11, 0.06, 0.11, '#f2b92c', { ch: 0.02 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.2832;
      g.box(Math.cos(a) * 0.2, 0.2 + Math.sin(a) * 0.2, 0, 0.09, 0.09, 0.08, '#f2b92c', { ch: 0.02 });
    }
    g.box(0, 0.05, 0, 0.27, 0.3, 0.03, '#cfeaf2', { ch: 0.01 });
    g.pop();
  },
  saddle(g) {
    g.box(0, -0.06, 0, 0.36, 0.12, 0.42, '#9a5b32', { ch: 0.05 });
    g.box(0, 0.05, 0.17, 0.2, 0.12, 0.07, '#7a4526', { ch: 0.03 });
    g.box(0, 0.05, -0.18, 0.28, 0.14, 0.07, '#7a4526', { ch: 0.03 });
    for (const s of [-1, 1]) g.box(s * 0.2, -0.26, 0, 0.05, 0.24, 0.1, '#c9a257');
  },
  saddle2(g) {
    g.box(0, -0.08, 0, 0.44, 0.08, 0.54, '#c13560', { ch: 0.03 });
    g.box(0, -0.01, 0, 0.36, 0.13, 0.42, '#5a3620', { ch: 0.05 });
    g.box(0, 0.1, 0.18, 0.2, 0.14, 0.08, '#3b2c26', { ch: 0.03 });
    g.box(0, 0.1, -0.19, 0.3, 0.16, 0.08, '#3b2c26', { ch: 0.03 });
    for (const s of [-1, 1]) {
      g.box(s * 0.22, -0.32, 0, 0.06, 0.28, 0.12, '#8b949a');
      g.box(s * 0.2, 0.0, -0.24, 0.1, 0.1, 0.1, '#f2b92c', { ch: 0.03 });
    }
  },
  lasso(g) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283;
      g.box(Math.cos(a) * 0.2, 0.1 + Math.sin(a) * 0.2, 0, 0.12, 0.05, 0.05, '#e0c078', { rz: a + 1.57 });
    }
    for (let i = 0; i < 4; i++) g.box(0.02, -0.12 - i * 0.07, 0, 0.06, 0.08, 0.05, i % 2 ? '#e0c078' : '#c9a257');
  },
  net(g) {
    for (let i = 0; i < 5; i++) {
      g.box(-0.2 + i * 0.1, -0.2, 0, 0.025, 0.42, 0.025, '#f3e3bd');
      g.box(0, -0.2 + i * 0.1, 0.01, 0.42, 0.025, 0.025, '#f3e3bd');
    }
    for (const x of [-0.21, 0.21]) for (const y of [-0.21, 0.21]) g.box(x, y, 0, 0.07, 0.07, 0.07, '#8b8480');
  },
  trap(g) {
    g.box(0, -0.22, 0, 0.4, 0.04, 0.44, '#8a5b3b');
    g.box(0, 0.16, 0, 0.4, 0.04, 0.44, '#8a5b3b');
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.box(s * 0.18, -0.2, -0.19 + i * 0.125, 0.03, 0.37, 0.03, '#c98f5a');
    g.box(0, 0.2, 0.3, 0.36, 0.03, 0.3, '#c98f5a', { rx: -0.5 });
    g.blob(0, -0.18, 0, 0.14, 0.13, 0.14, '#f07a24');
  },
  cage(g) {
    g.box(0, -0.2, 0, 0.34, 0.04, 0.34, '#8a5b3b');
    g.box(0, 0.12, 0, 0.34, 0.04, 0.34, '#8a5b3b');
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        g.box(s * 0.15, -0.18, -0.15 + i * 0.1, 0.028, 0.31, 0.028, '#c98f5a');
        g.box(-0.15 + i * 0.1, -0.18, s * 0.15, 0.028, 0.31, 0.028, '#c98f5a');
      }
    g.box(0, 0.17, 0, 0.05, 0.08, 0.16, '#b8244f');
  },
});
export const tool = (id) => part(TOOLG[id], 0, 0, 0, 6);
export function cage(kind, male, dna) {
  const G = new THREE.Group(),
    g = new Geo(4),
    big = !['hen', 'hen2', 'duck', 'dog', 'cat'].includes(kind),
    w = big ? 0.98 : 0.8,
    h = big ? 1.15 : 0.62;
  g.box(0, 0.14, 0, w, 0.07, w, DWOOD);
  g.box(0, 0.14 + h, 0, w, 0.06, w, DWOOD);
  for (const a of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const q = (-0.5 + i / 4) * (w - 0.08);
      g.box(q, 0.18, (a * (w - 0.08)) / 2, 0.05, h, 0.05, WOOD);
      g.box((a * (w - 0.08)) / 2, 0.18, q, 0.05, h, 0.05, WOOD);
    }
  G.add(g.mesh());
  const an = creature(kind, male, dna),
    s0 = an.scale.x;
  an.position.y = 0.2;
  an.scale.setScalar(s0 * (kind === 'horse' ? 0.55 : big ? 0.68 : 0.9));
  G.add(an);
  return G;
}
export function matPile(k, id, q = 1) {
  // stosik materiału, q: 0..1
  const g = k.g;
  if (id === 'wood') {
    const n = Math.max(1, Math.round(q * 6)),
      P = [
        [-0.27, 0],
        [0, 0],
        [0.27, 0],
        [-0.14, 0.23],
        [0.14, 0.23],
        [0, 0.46],
      ];
    for (let i = 0; i < n; i++) {
      g.box(P[i][0], P[i][1], 0, 0.25, 0.24, 1.0, ['#b9804e', '#c98f5a', '#ad7746'][i % 3], { ch: 0.07 });
      g.box(P[i][0], P[i][1] + 0.04, 0.505, 0.16, 0.16, 0.01, '#e8c495', { ch: 0 });
    }
  }
  if (id === 'stone') {
    const n = Math.max(1, Math.round(q * 8));
    for (let i = 0; i < n; i++)
      g.box(
        -0.24 + (i % 2) * 0.48 + (i > 3 ? 0.06 : 0),
        i > 3 ? 0.28 : 0,
        -0.24 + (((i / 2) | 0) % 2) * 0.48,
        0.44,
        0.28,
        0.42,
        ['#a8a5a2', '#b4b0ab', '#9f9c9a'][i % 3],
        { ch: 0.07, ry: i * 0.2 - 0.3 },
      );
  }
  if (id === 'pallet') {
    const n = Math.max(1, Math.round(q * 4));
    for (let i = 0; i < n; i++) {
      for (const x of [-0.38, 0, 0.38]) g.box(x, i * 0.15, 0, 0.12, 0.09, 0.8, DWOOD, { ch: 0.01 });
      for (let j = 0; j < 4; j++) g.box(0, i * 0.15 + 0.09, -0.32 + j * 0.213, 0.9, 0.04, 0.15, i % 2 ? '#c98f5a' : '#d9ab77', { ch: 0 });
    }
  }
  if (id === 'film')
    for (const [x, z, y] of [
      [-0.22, 0.12, 0],
      [0.22, 0.12, 0],
      [0, -0.2, 0],
      [0, 0, 0.55],
    ]) {
      g.cyl(x, y, z, 0.19, 0.19, 0.52, '#eef3f3', 11);
      g.cyl(x, y + 0.5, z, 0.07, 0.07, 0.05, '#c98f5a', 8);
    }
  if (id === 'glass') {
    g.box(0, 0, 0, 0.9, 0.08, 0.5, WOOD);
    for (let i = 0; i < 5; i++) g.box(0, 0.08, -0.18 + i * 0.09, 0.82, 0.62, 0.035, i % 2 ? '#bfe9ee' : '#d5f3f5', { ch: 0, rx: 0.08 });
    for (const s of [-1, 1]) g.box(s * 0.44, 0, 0, 0.07, 0.74, 0.5, WOOD);
  }
}
export const dungG = (k) => {
  k.g.blob(0, -0.03, 0, 0.36, 0.16, 0.34, '#6b4630');
  k.g.blob(0.03, 0.08, 0, 0.23, 0.13, 0.22, '#7a5137');
  k.g.blob(0, 0.17, 0.02, 0.12, 0.1, 0.12, '#6b4630');
};

/* ================= 0.6: ogrodzenia, zwierzęta domowe, samce ================= */
Object.assign(TOOLG, {
  // rekwizyty do ruchów (ruchy.js), nie da się ich kupić
  pouch: (g) => {
    g.blob(0, -0.16, 0.02, 0.24, 0.22, 0.2, '#d9b86a');
    g.box(0, 0.03, 0.02, 0.17, 0.05, 0.14, '#8a5b3b', { ch: 0.02 });
  },
  peel: (g) => {
    g.box(0, -0.3, 0, 0.05, 1.0, 0.05, WOOD);
    g.box(0, 0.68, 0, 0.36, 0.4, 0.035, '#d9ab77', { ch: 0.02 });
  },
  fork: (g) => {
    g.box(0, -0.35, 0, 0.055, 1.05, 0.055, WOOD);
    g.box(0, 0.68, 0, 0.3, 0.05, 0.05, '#8b949a');
    for (const x of [-0.13, -0.045, 0.045, 0.13]) g.box(x, 0.7, 0.02, 0.03, 0.34, 0.03, '#aab3b8', { ch: 0, rx: 0.12 });
  },
  scythe: (g) => {
    g.box(0, -0.4, 0, 0.05, 1.3, 0.05, WOOD);
    g.box(0, 0.05, 0.1, 0.05, 0.05, 0.2, WOOD);
    g.box(0.28, 0.84, 0.1, 0.62, 0.03, 0.12, '#cfd8dc', { ry: -0.25, ch: 0 });
    g.box(0.6, 0.84, 0.22, 0.3, 0.03, 0.08, '#cfd8dc', { ry: -0.6, ch: 0 });
  },
  brush: (g) => {
    g.box(0, 0, 0.05, 0.14, 0.07, 0.3, WOOD, { ch: 0.02 });
    g.box(0, -0.06, 0.05, 0.12, 0.06, 0.26, '#f0cc60', { ch: 0 });
  },
  barrow: (g) => {
    g.box(0, 0, 0.1, 0.36, 0.16, 0.5, '#3f8f8f', { ch: 0.03 });
    for (const s of [-1, 1]) g.box(s * 0.15, 0, -0.35, 0.04, 0.04, 0.5, WOOD);
    g.box(0, -0.12, 0.32, 0.07, 0.2, 0.2, '#33373a');
  },
});
export const creature = (kind, male, dna) => show(kind, male, dna); // egzemplarz do podglądu, z umaszczeniem z genów
