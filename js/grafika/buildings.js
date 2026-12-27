// Gotowe budynki: rysowane etapami (fundament, szkielet, ściany, dach), z wnętrzem i ścianami, które się obniżają, gdy wejdziesz.
import * as THREE from 'three';
import * as K from './models.js';
import { Kit, M, cutOf } from './engine.js';

const { WOOD, DWOOD, BEET, WALL } = K,
  STONE = '#a39b95';
const win = (x, w = 0.9) => ({ x, w, b: 0.62, h: 0.8, win: 1 }),
  dr = (w, h) => ({ x: 0, w, b: 0, h, door: 1 });
// open: otwory w ścianach: przód (+z), prawa (+x), tył, lewa
export const DEF = {
  dom: {
    w: 7,
    d: 6,
    h: 1.95,
    rh: 2.1,
    skin: 'plaster',
    roof: BEET,
    leaf: '#3f8f8f',
    floor: '#d3a06c',
    chim: 1,
    flowers: 1,
    open: [[dr(1.25, 1.55), win(-2.2, 1), win(2.2, 1)], [win(-1.3), win(1.3)], [win(-1.6), win(1.6)], [win(0, 1.2)]],
  },
  coop: {
    w: 4,
    d: 4,
    h: 1.5,
    rh: 1.3,
    skin: 'plank',
    c: '#d9a76f',
    c2: '#fff4e6',
    roof: '#3f8f8f',
    leaf: BEET,
    floor: '#d9b86a',
    gap: 1,
    open: [[dr(1.15, 1.35)], [win(0, 0.8)], [], [win(0, 0.8)]],
  },
  lab: {
    w: 5,
    d: 5,
    h: 1.95,
    rh: 1.5,
    skin: 'plaster',
    c: '#e9f3ef',
    c2: '#fff4e6',
    roof: '#2f8a8a',
    leaf: '#2f8a8a',
    floor: '#cfd9d4',
    open: [[dr(1.3, 1.55), win(-1.75, 0.8), win(1.75, 0.8)], [win(0, 1.4)], [], [win(0, 1.4)]],
  },
  store: {
    w: 6,
    d: 5,
    h: 2,
    rh: 1.7,
    skin: 'plank',
    c: '#6f9a8d',
    c2: '#fff4e6',
    roof: '#8a5b3b',
    leaf: DWOOD,
    floor: '#b98a5c',
    open: [[dr(1.4, 1.6), win(-2.1, 0.8), win(2.1, 0.8)], [win(0, 1)], [], [win(0, 1)]],
  },
  workshop: {
    w: 5,
    d: 5,
    h: 1.85,
    rh: 1.6,
    skin: 'stone',
    c: '#c98f5a',
    c2: DWOOD,
    roof: '#e07a2e',
    leaf: DWOOD,
    floor: '#b98a5c',
    chim: 1,
    open: [[dr(1.25, 1.5), win(-1.65, 0.8)], [win(-1, 0.9), win(1, 0.9)], [win(0, 1.2)], []],
  },
  barn: {
    w: 8,
    d: 6,
    h: 2.2,
    rh: 2.4,
    skin: 'plank',
    c: '#b5473f',
    c2: '#fff4e6',
    roof: '#5f6b74',
    leaf: '#8e322f',
    floor: '#d9b86a',
    open: [
      [dr(2, 1.9), win(-2.7, 0.8), win(2.7, 0.8)],
      [win(-1.5), win(1.5)],
      [win(-2), win(2)],
      [win(-1.5), win(1.5)],
    ],
  },
  stable: {
    w: 8,
    d: 6,
    h: 2.2,
    rh: 2.2,
    skin: 'stone',
    c: '#a5673c',
    c2: '#fff4e6',
    roof: '#8b1639',
    leaf: DWOOD,
    floor: '#d9b86a',
    open: [
      [dr(2, 1.9), win(-2.7, 0.8), win(2.7, 0.8)],
      [win(-1.5), win(1.5)],
      [win(-2.4), win(0), win(2.4)],
      [win(-1.5), win(1.5)],
    ],
  },
  arena: { w: 12, d: 9, h: 1, rh: 0.1, skin: 'plank', c: WOOD, c2: '#fff7ea', roof: null, floor: null, air: 2, open: [[], [], [], []] },
  shed: {
    w: 10,
    d: 6,
    h: 2.5,
    rh: 1.3,
    skin: 'plank',
    c: '#b98351',
    c2: DWOOD,
    roof: '#5f6b74',
    floor: '#a8a5a2',
    air: 1,
    open: [[], [], [], []],
  },
  silo: {
    w: 5,
    d: 4,
    h: 4.6,
    rh: 1.3,
    skin: 'stone',
    c: '#dfe5e6',
    c2: '#aab3b8',
    roof: null,
    floor: null,
    air: 3,
    open: [[], [], [], []],
  },
  studnia: {
    w: 2,
    d: 2,
    h: 1.2,
    rh: 0.8,
    skin: 'stone',
    roof: null,
    floor: null,
    air: 4,
    open: [[], [], [], []],
  },
  green: {
    w: 6,
    d: 5,
    h: 1.6,
    rh: 1.4,
    skin: 'glass',
    c: '#fff7ea',
    c2: '#fff7ea',
    roof: null,
    leaf: '#fff7ea',
    floor: null,
    open: [[dr(1.25, 1.5)], [], [], []],
  },
};
// wyższe poziomy: wyższe ściany, inny dach, a gdzie trzeba, szerokie wrota dla maszyn
const ROOFS = [null, null, '#48708c', '#2e4053'],
  WIDE = { barn: 2.9, stable: 2.9, store: 2.6, green: 2.5 },
  LVD = new Map();
export function def(t, lv = 1) {
  if (lv < 2 || !DEF[t]) return DEF[t];
  const k = t + lv;
  let d = LVD.get(k);
  if (!d) {
    const D = DEF[t],
      up = t === 'silo' ? 0 : 0.32 * (lv - 1),
      open = D.open.map((l) =>
        l.map((o) =>
          o.door && WIDE[t]
            ? { ...o, w: WIDE[t], h: Math.min(D.h + up - 0.25, 2.1) }
            : // okna obok szerokich wrót odsuwają się na boki
              WIDE[t] && l.some((q) => q.door) && Math.abs(o.x) - o.w / 2 < WIDE[t] / 2 + 0.15
              ? { ...o, x: Math.sign(o.x) * (WIDE[t] / 2 + 0.55), w: 0.6 }
              : o,
        ),
      );
    LVD.set(k, (d = { ...D, lv, h: D.h + up, roof: D.roof && ROOFS[lv], open, wide: WIDE[t] ? 1 : 0 }));
  }
  return d;
}
const sides = (W, D) => [
  [0, D / 2, 0, W],
  [W / 2, 0, Math.PI / 2, D],
  [0, -D / 2, Math.PI, W],
  [-W / 2, 0, -Math.PI / 2, D],
];

const SKIN = {
  plaster(k, d, a, b, y0, y1) {
    k.g.box((a + b) / 2, y0, -0.1, b - a, y1 - y0, 0.18, WALL, { ao: 0.08, j: 0.01, ch: 0.01 });
    if (y0 < 0.12) k.g.box((a + b) / 2, 0, -0.08, b - a, Math.min(0.32, y1), 0.3, STONE, { j: 0.04 });
  },
  plank(k, d, a, b, y0, y1) {
    const n = Math.max(1, Math.round((b - a) / 0.36)),
      s = (b - a) / n;
    for (let i = 0; i < n; i++) k.g.box(a + (i + 0.5) * s, y0, -0.09, s - 0.015, y1 - y0, 0.16, d.c, { j: 0.05, ch: 0.015, ao: 0.12 });
    if (y0 < 0.12) k.g.box((a + b) / 2, 0, -0.07, b - a, Math.min(0.2, y1), 0.24, STONE, { j: 0.04 });
  },
  stone(k, d, a, b, y0, y1) {
    let y = y0,
      r = 0;
    const C = ['#a8a5a2', '#b4b0ab', '#9f9c9a', '#aeaaa6'];
    while (y < y1 - 0.01 && y < 0.95) {
      const h = Math.min(0.24, y1 - y);
      let x = a,
        i = 0;
      while (x < b - 0.01) {
        const w = Math.min(b - x, 0.34 + ((i * 7 + r * 5) % 4) * 0.09);
        k.g.box(x + w / 2, y, -0.1, w - 0.01, h - 0.01, 0.22, C[(i + r) % 4], { j: 0.04, ch: 0.025 });
        x += w;
        i++;
      }
      y += h;
      r++;
    }
    if (y < y1 - 0.01) SKIN.plank(k, d, a, b, y, y1);
  },
  glass(k, d, a, b, y0, y1) {
    k.q.box((a + b) / 2, Math.max(y0, 0.24), -0.09, b - a, y1 - Math.max(y0, 0.24), 0.03, '#c9f2ee', { ch: 0, ao: 0, j: 0 });
    if (y0 < 0.12) k.g.box((a + b) / 2, 0, -0.08, b - a, 0.26, 0.22, STONE, { j: 0.04 });
    const n = Math.max(1, Math.round((b - a) / 1));
    for (let i = 0; i <= n; i++) k.g.box(a + ((b - a) * i) / n, y0, -0.09, 0.075, y1 - y0, 0.075, d.c);
    if (y1 > 0.9) k.g.box((a + b) / 2, 0.85, -0.09, b - a, 0.06, 0.06, d.c);
  },
};
// silos: wieża z blachy, kosz zasypowy z kratą, słup elewatora
function cembra(k, what) {
  const g = k.g;
  if (what === 'base') g.box(0, 0, 0, 1.9, 0.05, 1.9, '#b4b0ab', { ch: 0.02 });
  else if (what === 'frame')
    for (let i = 0; i < 8; i++)
      g.box(Math.cos(i * 0.785) * 0.5, 0.03, Math.sin(i * 0.785) * 0.5, 0.3, 0.26, 0.3, '#a8a5a2', { ry: -i * 0.785, ch: 0.04 });
  else if (what === 'roof') K.well(k, 0, 0);
}
function silo(k, what) {
  const g = k.g,
    X = 0.75,
    Z = -0.1;
  if (what === 'base') {
    g.box(0, 0, 0, 4.9, 0.05, 3.9, '#b4b0ab', { ch: 0.02 });
    g.cyl(X, 0.04, Z, 1.6, 1.55, 0.3, '#9f9c9a', 16);
    g.box(-1.55, 0.05, 1.05, 1.75, 0.04, 1.6, '#3b3f42', { ch: 0 });
    for (let i = 0; i < 8; i++) g.box(-2.3 + i * 0.215, 0.09, 1.05, 0.06, 0.03, 1.55, '#aab3b8', { ch: 0, ao: 0 });
    for (const s of [-1, 1]) g.box(-1.55, 0.05, 1.05 + s * 0.83, 1.85, 0.09, 0.09, '#f2b92c', { ch: 0.02 });
  } else if (what === 'frame') {
    for (let i = 0; i < 8; i++)
      g.box(X + Math.cos(i * 0.785) * 1.36, 0.3, Z + Math.sin(i * 0.785) * 1.36, 0.1, 4.2, 0.1, '#7d868b', { ry: -i * 0.785 });
    for (const y of [1.4, 2.8, 4.3]) g.cyl(X, y, Z, 1.42, 1.42, 0.07, '#7d868b', 16);
  } else if (what === 'wall') {
    for (let i = 0; i < 9; i++) {
      g.cyl(X, 0.32 + i * 0.47, Z, 1.42, 1.42, 0.42, i % 2 ? '#dfe5e6' : '#d2dadc', 18);
      g.cyl(X, 0.73 + i * 0.47, Z, 1.46, 1.46, 0.07, '#b9c3c7', 18);
    }
    g.box(X + 0.95, 0.3, Z + 1.12, 0.05, 4.4, 0.05, '#7d868b', { ry: 0.7 });
    g.box(X + 1.2, 0.3, Z + 0.86, 0.05, 4.4, 0.05, '#7d868b', { ry: 0.7 });
    for (let i = 0; i < 12; i++) g.box(X + 1.075, 0.6 + i * 0.34, Z + 0.99, 0.36, 0.04, 0.04, '#7d868b', { ry: 0.8, ch: 0 });
  } else {
    g.cyl(X, 4.55, Z, 1.6, 0.35, 0.95, BEET, 18);
    g.cyl(X, 5.48, Z, 0.36, 0.3, 0.2, '#fff4e6', 10);
    for (const s of [-1, 1]) for (const q of [-1, 1]) g.box(-1.15 + s * 0.24, 0.05, Z + q * 0.24, 0.07, 6.1, 0.07, '#f2b92c', { ch: 0 });
    for (let i = 0; i < 6; i++) g.box(-1.15, 0.9 + i, Z - 0.24, 0.5, 0.06, 0.05, '#d9971a', { ch: 0 });
    g.box(-1.15, 6.0, Z, 0.8, 0.45, 0.72, '#f2b92c', { ch: 0.06 });
    g.box(-0.2, 5.62, Z, 1.55, 0.24, 0.26, '#aab3b8', { rz: -0.32 });
    g.box(1.95, 3.95, Z, 0.35, 0.3, 0.6, '#7d868b', { ch: 0.03 });
    g.cyl(2, 4.1, Z, 0.2, 0.2, 0.3, '#4a5257', 9);
  }
}
function wall(k, d, i, low) {
  if (d.air === 3) return i ? null : silo(k, 'wall');
  if (d.air === 4) return i ? null : cembra(k, 'wall');
  if (d.air === 2) {
    const [cx, cz, ry, L] = sides(d.w - 0.2, d.d - 0.2)[i],
      n = Math.round(L / 1.5);
    k.at(cx, 0, cz, ry, ({ g }) => {
      for (let q = 0; q <= n; q++) {
        const x = -L / 2 + (q * L) / n;
        if (i || Math.abs(x) > 1.2) g.box(x, 0, 0, 0.17, 1.05, 0.17, '#fff7ea');
      }
      for (const y of [0.42, 0.82])
        for (const s of i ? [0] : [-1, 1]) {
          const w = i ? L : L / 2 - 1.5;
          g.box(i ? 0 : s * (L / 2 - w / 2), y, 0, w, 0.12, 0.08, y > 0.5 ? BEET : '#fff7ea');
        }
    });
    return;
  }
  if (d.air && i !== 2) {
    const [cx, cz, ry, L] = sides(d.w - 0.3, d.d - 0.3)[i],
      n = i ? 1 : 3;
    k.at(cx, 0, cz, ry, ({ g }) => {
      for (let q = 0; q <= n; q++) g.box(-L / 2 + (q * L) / n, 0, 0, 0.24, low ? 0.4 : d.h, 0.24, DWOOD);
      if (!low) {
        g.box(0, d.h - 0.16, 0, L, 0.2, 0.2, DWOOD);
        for (let q = 0; q <= n; q++)
          for (const s of [-1, 1])
            if (Math.abs(-L / 2 + (q * L) / n + s * 0.4) < L / 2)
              g.box(-L / 2 + (q * L) / n + s * 0.35, d.h - 0.85, 0, 0.12, 0.85, 0.12, WOOD, { rz: -s * 0.75 });
      }
    });
    return;
  }
  const [cx, cz, ry, L] = sides(d.w - 0.08, d.d - 0.08)[i],
    H = d.h,
    cut = low ? 0.4 : 99,
    tr = d.skin === 'plaster' ? DWOOD : d.c2;
  k.at(cx, 0, cz, ry, (k) => {
    const bx = (a, b, y0, y1) => {
      y1 = Math.min(y1, cut);
      if (y1 - y0 > 0.02 && b - a > 0.02) SKIN[d.skin](k, d, a, b, y0, y1);
    };
    let x = -L / 2;
    for (const o of [...d.open[i]].sort((p, q) => p.x - q.x)) {
      const a = o.x - o.w / 2,
        b = o.x + o.w / 2;
      bx(x, a, 0, H);
      if (o.b) bx(a, b, 0, o.b);
      bx(a, b, o.b + o.h, H);
      x = b;
      if (o.door) {
        for (const s of [-1, 1]) k.g.box(o.x + (s * (o.w + 0.1)) / 2, 0, -0.08, 0.13, Math.min(o.h + 0.06, cut + 0.04), 0.28, tr);
        if (!low) k.g.box(o.x, o.h, -0.08, o.w + 0.26, 0.15, 0.3, tr);
        if (d.gap) {
          k.g.box(o.x, -0.02, 0.38, o.w - 0.1, 0.07, 0.85, WOOD, { rx: 0.05 });
          for (let q = 0; q < 4; q++) k.g.box(o.x, 0.05 - q * 0.012, 0.08 + q * 0.2, o.w - 0.16, 0.035, 0.05, DWOOD, { ch: 0 });
        } else k.g.box(o.x, -0.03, 0.3, o.w + 0.4, 0.11, 0.6, STONE);
      }
      if (o.win && !low) {
        k.g.box(o.x, o.b - 0.05, -0.08, o.w + 0.12, 0.09, 0.3, tr);
        k.g.box(o.x, o.b + o.h - 0.03, -0.08, o.w + 0.12, 0.09, 0.28, tr);
        for (const s of [-1, 1]) k.g.box(o.x + (s * o.w) / 2, o.b, -0.08, 0.09, o.h, 0.26, tr);
        k.g.box(o.x, o.b, -0.06, 0.05, o.h, 0.06, tr);
        k.g.box(o.x, o.b + o.h * 0.48, -0.06, o.w, 0.05, 0.06, tr);
        k.w.box(o.x, o.b, -0.09, o.w, o.h, 0.05, '#ffd889', { ch: 0, ao: 0 });
        if (d.flowers) {
          k.g.box(o.x, o.b - 0.2, 0.12, o.w + 0.05, 0.18, 0.22, DWOOD);
          const n = Math.round(o.w / 0.17);
          for (let q = 0; q < n; q++)
            k.l.blob(
              o.x - o.w / 2 + (q + 0.5) * (o.w / n),
              o.b - 0.06,
              0.13,
              0.18,
              0.18,
              0.18,
              ['#e8709a', '#5aa548', '#f7c93e', '#5aa548'][q % 4],
              { sw: 0 },
            );
        }
      }
    }
    bx(x, L / 2, 0, H);
    for (const s of [-1, 1]) k.g.box((s * L) / 2, 0, -0.08, 0.2, Math.min(H, cut + 0.06), 0.26, tr);
    if (!low) {
      k.g.box(0, H - 0.1, -0.08, L, 0.15, 0.26, tr);
      if (d.skin === 'plaster')
        for (const s of [-1, 1]) for (const t of [0.3]) if (L > 5.5) k.g.box(s * L * t * 0.45, 0.3, -0.02, 0.12, H - 0.4, 0.1, DWOOD);
    }
  });
}
function roof(k, d) {
  if (d.air === 3) return silo(k, 'roof');
  if (d.air === 4) return cembra(k, 'roof');
  const { g, w, q } = k,
    W = d.w,
    D = d.d,
    H = d.h;
  if (d.air === 2) {
    for (const [a, b] of [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ]) {
      g.box((a * W) / 2 - a * 0.1, 1.05, (b * D) / 2 - b * 0.1, 0.08, 1.3, 0.08, DWOOD);
      g.box((a * W) / 2 - a * 0.1 + 0.3, 1.95, (b * D) / 2 - b * 0.1, 0.55, 0.36, 0.04, a * b > 0 ? BEET : '#3f8f8f', { ch: 0 });
    }
    return;
  }
  if (d.skin === 'glass') {
    const an = Math.atan2(d.rh, W / 2),
      L = Math.hypot(W / 2, d.rh);
    for (const s of [-1, 1]) {
      q.box((s * W) / 4, H + d.rh / 2 - 0.01, 0, L, 0.03, D, '#c9f2ee', { rz: -s * an, ch: 0, ao: 0, j: 0 });
      for (let i = 0; i <= 5; i++)
        g.box((s * W) / 4, H + d.rh / 2 - 0.03, -D / 2 + 0.05 + (i * (D - 0.1)) / 5, L, 0.07, 0.07, d.c, { rz: -s * an });
    }
    for (const s of [-1, 1]) {
      q.prism(0, H, s * (D / 2 - 0.05), W, d.rh, 0.03, '#c9f2ee', { ao: 0, j: 0 });
      g.box(0, H - 0.02, s * (D / 2 - 0.05), W, 0.08, 0.09, d.c);
      g.box(0, H, s * (D / 2 - 0.05), 0.07, d.rh, 0.07, d.c);
    }
    g.box(0, H + d.rh - 0.03, 0, 0.13, 0.11, D + 0.1, d.c);
    return;
  }
  const c = d.skin === 'plaster' ? WALL : d.c;
  for (const s of [-1, 1]) g.prism(0, H - 0.02, s * (D / 2 - 0.12), W - 0.1, d.rh - 0.12, 0.18, c, { ao: 0, j: 0.01 });
  g.roof(0, H - 0.08, 0, W + 0.95, d.rh + 0.18, D + 0.8, d.roof, { n: Math.round(W * 0.95) + 1 });
  if (d.skin === 'plaster') {
    g.box(0, H, D / 2 - 0.02, 0.13, d.rh - 0.3, 0.1, DWOOD);
    g.box(0, H + d.rh * 0.42, D / 2 - 0.02, W * 0.5, 0.12, 0.1, DWOOD);
  } else if (d.w > 6) {
    w.box(0, H + 0.5, D / 2 - 0.02, 0.7, 0.62, 0.06, '#ffd889');
    g.box(0, H + 0.42, D / 2 - 0.04, 0.9, 0.8, 0.06, d.c2);
  }
  if (d.chim) {
    g.box(W * 0.24, H + 0.6, -D * 0.22, 0.55, d.rh + 0.25, 0.55, '#b7a9a0');
    g.box(W * 0.24, H + d.rh + 0.82, -D * 0.22, 0.7, 0.15, 0.7, '#8f827b');
  }
}
function frame(k, d) {
  if (d.air === 3) return silo(k, 'frame');
  if (d.air === 4) return cembra(k, 'frame');
  if (d.air === 2) {
    for (let i = 0; i < 4; i++) {
      const [cx, cz, ry, L] = sides(d.w - 0.2, d.d - 0.2)[i];
      k.g.at(cx, 0, cz, ry, (g) => {
        for (let q = 0; q <= 4; q++) if (i || q !== 2) g.box(-L / 2 + (q * L) / 4, 0, 0, 0.17, 1.05, 0.17, '#d9ab77');
      });
    }
    return;
  }
  const g = k.g,
    W = d.w - 0.2,
    D = d.d - 0.2,
    H = d.h;
  for (const [cx, cz, ry, L] of sides(W, D))
    g.at(cx, 0, cz, ry, (g) => {
      const n = Math.round(L / 1.5);
      for (let i = 0; i <= n; i++) g.box(-L / 2 + (L * i) / n, 0.1, 0, 0.14, H - 0.1, 0.14, '#d9ab77');
      g.box(0, H - 0.08, 0, L, 0.14, 0.14, '#d9ab77');
      g.box(-L * 0.36, H * 0.45, 0, 0.1, 1.1, 0.08, '#c99762', { rz: 0.8 });
    });
  const n = Math.round(D / 1.4),
    an = Math.atan2(d.rh, W / 2),
    L = Math.hypot(W / 2, d.rh);
  for (let i = 0; i <= n; i++)
    for (const s of [-1, 1]) g.box((s * W) / 4, H + d.rh / 2 - 0.05, -D / 2 + (D * i) / n, L, 0.12, 0.1, '#d9ab77', { rz: -s * an });
  g.box(0, H + d.rh - 0.06, 0, 0.14, 0.14, D + 0.2, '#c99762');
}
function base(k, d) {
  if (d.air === 3) return silo(k, 'base');
  if (d.air === 4) return cembra(k, 'base');
  const g = k.g;
  if (d.air === 2) {
    g.box(0, -0.05, 0, d.w, 0.09, d.d, '#e8cf94', { ch: 0.03, j: 0 });
    for (let i = 0; i < 26; i++)
      g.box((k.r() - 0.5) * (d.w - 1), 0.035, (k.r() - 0.5) * (d.d - 1), 0.5 + k.r() * 0.5, 0.008 + i * 0.0008, 0.2, '#dcc083', {
        ry: k.r() * 3,
        ch: 0,
      });
    return;
  }
  if (!d.floor) {
    for (const [cx, cz, ry, L] of sides(d.w - 0.1, d.d - 0.1))
      g.at(cx, 0, cz, ry, (g) => g.box(0, -0.04, -0.08, L, 0.16, 0.3, STONE, { j: 0.03 }));
    return;
  }
  g.box(0, -0.06, 0, d.w + 0.1, 0.1, d.d + 0.1, STONE, { j: 0 });
  const n = Math.round(d.w / 0.42);
  for (let i = 0; i < n; i++)
    g.box(-d.w / 2 + 0.14 + ((i + 0.5) * (d.w - 0.28)) / n, 0.02, 0, (d.w - 0.28) / n - 0.012, 0.045, d.d - 0.3, d.floor, {
      j: 0.06,
      ch: 0.01,
    });
}

// wnętrza; prostokąty kolizji mebli: [x0,z0,x1,z1]
const straw = (k, x, z, w, d) => {
  for (let i = 0; i < 9; i++)
    k.g.box(x + (k.r() - 0.5) * w, 0.05 + i * 0.005, z + (k.r() - 0.5) * d, 0.42, 0.04, 0.12, i % 2 ? '#f0cc60' : '#e0b445', {
      ry: k.r() * 3,
      ch: 0,
    });
};
const ROOM = {
  dom: [
    (k) => {
      const { g, w } = k;
      g.box(-2.45, 0.06, -1.75, 1.5, 0.32, 2.1, DWOOD);
      g.box(-2.45, 0.36, -1.7, 1.4, 0.2, 1.95, '#fff7ea', { ch: 0.05 });
      g.box(-2.45, 0.42, -1.25, 1.46, 0.2, 1.15, '#3f8f8f', { ch: 0.05 });
      g.box(-2.45, 0.54, -2.35, 0.9, 0.17, 0.45, '#ffffff', { ch: 0.06 });
      g.box(-2.45, 0.06, -2.78, 1.5, 0.95, 0.12, DWOOD);
      g.box(0.9, 0.065, 0.55, 2.3, 0.02, 1.7, BEET, { ch: 0 });
      g.box(0.9, 0.08, 0.55, 1.9, 0.02, 1.3, '#f2b92c', { ch: 0 });
      g.box(0.9, 0.62, 0.45, 1.25, 0.09, 0.85, WOOD);
      for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(0.9 + a * 0.52, 0.06, 0.45 + b * 0.32, 0.09, 0.58, 0.09, DWOOD);
      g.cyl(0.75, 0.71, 0.4, 0.16, 0.2, 0.09, '#fff7ea', 8);
      for (let i = 0; i < 3; i++) g.blob(0.7 + i * 0.07, 0.75, 0.38 + (i % 2) * 0.08, 0.11, 0.11, 0.11, '#d92f3a');
      for (const s of [-1, 1]) {
        g.box(0.9 + s * 0.98, 0.06, 0.45, 0.42, 0.36, 0.42, WOOD);
        g.box(0.9 + s * 1.16, 0.4, 0.45, 0.08, 0.5, 0.42, DWOOD);
      }
      g.box(1.7, 0.06, -2.5, 1.35, 1.5, 0.6, '#b7a9a0');
      g.box(1.7, 0.1, -2.2, 0.8, 0.75, 0.1, '#3b2c26');
      w.cyl(1.7, 0.14, -2.14, 0.2, 0.02, 0.42, '#ff9a3c', 6);
      g.box(1.7, 1.12, -2.3, 1.6, 0.12, 0.75, DWOOD);
      g.box(-0.2, 0.06, -2.65, 1.2, 1.5, 0.36, DWOOD);
      for (let i = 0; i < 9; i++)
        g.box(
          -0.62 + (i % 5) * 0.2,
          0.45 + ((i / 5) | 0) * 0.5,
          -2.5,
          0.13,
          0.3,
          0.2,
          ['#c13560', '#3f8f8f', '#f2b92c', '#7c62c9', '#fff7ea'][i % 5],
        );
      g.box(2.8, 0.06, 1.9, 0.75, 0.55, 0.55, WOOD);
      g.box(2.8, 0.58, 1.9, 0.8, 0.12, 0.6, DWOOD);
    },
    [
      [-3.25, -2.85, -1.65, -0.65],
      [0.25, 0.05, 1.55, 0.9],
      [1, -2.9, 2.4, -2.15],
      [-0.85, -2.9, 0.45, -2.4],
      [2.4, 1.6, 3.2, 2.2],
    ],
  ],
  coop: [
    (k) => {
      const { g } = k;
      straw(k, 0, 0, 3, 3);
      for (let i = 0; i < 3; i++) {
        const x = -1.15 + i * 1.15;
        g.box(x, 0.06, -1.45, 0.95, 0.5, 0.7, WOOD);
        g.box(x, 0.5, -1.4, 0.75, 0.09, 0.5, '#f0cc60');
        g.box(x, 0.5, -1.76, 1.02, 0.55, 0.08, DWOOD);
      }
      for (let i = 0; i < 3; i++) g.box(-1.72 + i * 0.22, 0.55 + i * 0.3, 0.2, 0.08, 0.08, 2.0, DWOOD);
      g.cyl(1.35, 0.06, 0.9, 0.26, 0.26, 0.16, '#aab3b8', 9);
      g.cyl(1.35, 0.18, 0.9, 0.21, 0.21, 0.05, '#e0b445', 9);
    },
    [[-1.7, -1.85, 1.7, -1.05]],
  ],
  lab: [
    (k) => {
      const { g, w } = k;
      // blat z mikroskopem, regał ze słoikami i stół do badania
      g.box(-1.1, 0.06, -1.95, 2.1, 0.72, 0.7, '#f7fbf9');
      g.box(-1.1, 0.78, -1.95, 2.2, 0.08, 0.8, '#2f8a8a');
      g.box(-1.5, 0.86, -1.95, 0.34, 0.06, 0.34, '#3b4449');
      g.box(-1.5, 0.92, -2.08, 0.1, 0.42, 0.1, '#3b4449');
      g.box(-1.5, 1.2, -1.94, 0.12, 0.3, 0.14, '#8b949a', { ch: 0.03 });
      g.box(-1.5, 0.98, -1.92, 0.28, 0.04, 0.24, '#8b949a');
      for (const [i, c] of ['#f07a24', '#7ab8f0', '#a9d977', '#e8709a'].entries())
        g.cyl(-0.85 + i * 0.22, 0.86, -2.02, 0.07, 0.07, 0.24, c, 8);
      w.box(-0.5, 1.05, -2.3, 0.6, 0.5, 0.04, '#bfe9ff');
      for (const y of [0.3, 0.85, 1.4]) g.box(1.55, y, -2.05, 1.1, 0.07, 0.5, WOOD);
      for (const a of [-0.5, 0.5]) g.box(1.55 + a, 0.06, -2.05, 0.08, 1.45, 0.48, DWOOD);
      for (const [i, c] of ['#fff4e6', '#c13560', '#f2b92c', '#5d8a55', '#5458bf', '#e8c495'].entries())
        g.box(1.2 + (i % 3) * 0.33, i < 3 ? 0.37 : 0.92, -2.05, 0.24, 0.3, 0.3, c);
      g.box(0, 0.06, 0.1, 0.24, 0.42, 0.5, '#8b949a');
      g.box(0, 0.48, 0.1, 1.5, 0.12, 0.85, '#f7fbf9');
    },
    [
      [-2.25, -2.35, 0.05, -1.55],
      [0.95, -2.35, 2.15, -1.75],
      [-0.75, -0.32, 0.75, 0.52],
    ],
  ],
  store: [
    (k) => {
      const { g } = k;
      for (const x of [-1.7, 0, 1.7]) {
        for (const a of [-0.72, 0.72]) g.box(x + a, 0.06, -1.95, 0.09, 1.5, 0.5, DWOOD);
        for (const y of [0.3, 0.85, 1.4]) g.box(x, y, -1.95, 1.5, 0.07, 0.55, WOOD);
        g.box(x - 0.35, 0.37, -1.95, 0.5, 0.36, 0.42, '#d9a066');
        g.box(x + 0.32, 0.37, -1.95, 0.42, 0.28, 0.42, '#c98f5a');
        g.blob(x - 0.3, 0.92, -1.95, 0.4, 0.34, 0.34, '#e6d3ac');
        g.blob(x + 0.3, 0.92, -1.95, 0.36, 0.3, 0.34, ['#f07a24', '#a9d977', '#f7cf3e'][Math.round(x / 1.7) + 1]);
      }
      g.box(-2.3, 0.06, 0.4, 0.75, 0.6, 0.75, '#d9a066');
      g.box(-2.3, 0.66, 0.4, 0.55, 0.45, 0.55, '#c98f5a');
      k.at(2.25, 0.06, 0.5, Math.PI / 2, (k) => K.matPile(k, 'wood', 0.8), 0.8);
    },
    [
      [-2.5, -2.3, 2.5, -1.6],
      [-2.7, 0, -1.9, 0.8],
      [1.8, 0, 2.7, 1],
    ],
  ],
  workshop: [
    (k) => {
      const { g, w } = k;
      g.box(-0.7, 0.68, -1.9, 2.6, 0.13, 0.85, WOOD);
      for (const a of [-1.8, 0.4]) for (const b of [-2.15, -1.65]) g.box(a, 0.06, b, 0.13, 0.62, 0.13, DWOOD);
      g.box(-1.4, 0.81, -1.85, 0.3, 0.2, 0.24, '#4a5257');
      g.box(-0.5, 0.81, -1.8, 0.7, 0.06, 0.2, '#e8c495');
      g.box(0.2, 0.81, -1.9, 0.16, 0.18, 0.4, '#c13560');
      g.box(1.75, 0.06, -1.7, 0.85, 1.05, 0.85, '#8b8480');
      g.box(1.75, 0.3, -1.25, 0.5, 0.4, 0.1, '#3b2c26');
      w.box(1.75, 0.34, -1.2, 0.36, 0.2, 0.05, '#ff9a3c');
      g.box(1.4, 0.06, 0.6, 0.5, 0.5, 0.5, DWOOD);
      g.box(1.4, 0.55, 0.6, 0.62, 0.22, 0.34, '#6f7a80');
      g.box(1.78, 0.6, 0.6, 0.3, 0.12, 0.2, '#6f7a80');
      k.at(-1.9, 0.06, 1.2, Math.PI / 2, (k) => K.matPile(k, 'wood', 0.8), 0.8);
    },
    [
      [-2.05, -2.35, 0.65, -1.45],
      [1.3, -2.2, 2.3, -1.2],
      [1.1, 0.3, 1.9, 0.9],
      [-2.35, 0.8, -1.45, 1.6],
    ],
  ],
  barn: [
    (k) => {
      const { g } = k;
      straw(k, -2.6, -1, 2, 3);
      straw(k, 2.6, -1, 2, 3);
      straw(k, 0, 0, 2, 4);
      for (const s of [-1, 1]) {
        for (const z of [-0.95, 0.95]) {
          g.box(s * 2.85, 0.55, z, 1.9, 0.12, 0.1, WOOD);
          g.box(s * 2.85, 0.28, z, 1.9, 0.12, 0.1, WOOD);
          g.box(s * 1.9, 0.06, z, 0.14, 0.85, 0.14, DWOOD);
        }
        g.box(s * 3.65, 0.06, 0, 0.45, 0.4, 5.2, '#9d958f');
        g.box(s * 3.65, 0.4, 0, 0.3, 0.08, 5.0, '#f0cc60');
      }
      for (const [x, y] of [
        [-0.55, 0],
        [0.55, 0],
        [0, 0.62],
      ]) {
        const q = new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(x + 0.45, y + 0.42, -2.35);
        g.st.push(new THREE.Matrix4().multiplyMatrices(g.m, q));
        g.cyl(0, 0, 0, 0.36, 0.36, 0.9, '#e8c04f', 9);
        g.cyl(0, 0.42, 0, 0.375, 0.375, 0.06, BEET, 9);
        g.pop();
      }
    },
    [
      [-3.95, -2.7, -3.4, 2.7],
      [3.4, -2.7, 3.95, 2.7],
      [-1.1, -2.9, 1.1, -1.95],
      [1.9, -1.02, 3.6, -0.88],
      [1.9, 0.88, 3.6, 1.02],
      [-3.6, -1.02, -1.9, -0.88],
      [-3.6, 0.88, -1.9, 1.02],
    ],
  ],
  stable: [
    (k) => {
      const { g } = k;
      straw(k, -2.6, -1, 2, 3);
      straw(k, 2.6, -1, 2, 3);
      straw(k, 0, 0, 2, 4);
      for (const s of [-1, 1])
        for (const z of [-0.95, 0.95]) {
          for (const y of [0.3, 0.62, 0.94]) g.box(s * 2.85, y, z, 1.9, 0.12, 0.1, WOOD);
          g.box(s * 1.9, 0.06, z, 0.16, 1.2, 0.16, DWOOD);
        }
      for (const s of [-1, 1])
        for (const z of [-1.95, 0, 1.95]) {
          g.box(s * 3.6, 0.5, z, 0.4, 0.3, 0.8, '#4b93b8');
          g.box(s * 3.6, 0.74, z, 0.32, 0.08, 0.7, '#d9c25a');
        }
      for (let i = 0; i < 3; i++) {
        g.box(-0.6 + i * 0.6, 1.2, -2.7, 0.1, 0.1, 0.2, DWOOD);
        g.box(-0.6 + i * 0.6, 0.98, -2.62, 0.3, 0.24, 0.12, ['#c13560', '#3f8f8f', '#f2b92c'][i], { ch: 0.04 });
      }
    },
    [
      [-3.85, -2.4, -3.35, 2.4],
      [3.35, -2.4, 3.85, 2.4],
      [1.9, -1.02, 3.6, -0.88],
      [1.9, 0.88, 3.6, 1.02],
      [-3.6, -1.02, -1.9, -0.88],
      [-3.6, 0.88, -1.9, 1.02],
    ],
  ],
  studnia: [() => 0, []],
  arena: [
    (k) => {
      const { g } = k;
      for (const [x, z, r, c] of [
        [-3.2, -1.2, 0, BEET],
        [3.2, 0.6, 0, '#3f8f8f'],
        [0, -2.6, Math.PI / 2, '#f2b92c'],
      ])
        g.at(x, 0, z, r, (g) => {
          for (const s of [-1, 1]) g.box(s * 0.95, 0.03, 0, 0.14, 0.75, 0.3, '#fff7ea');
          for (const y of [0.16, 0.36]) for (let i = 0; i < 4; i++) g.box(-0.66 + i * 0.44, y, 0, 0.43, 0.09, 0.09, i % 2 ? '#fff7ea' : c);
        });
      for (let i = 0; i < 3; i++) g.cyl(-4 + i * 4, 0.03, 2.4, 0.2, 0.05, 0.45, '#e07a2e', 7);
    },
    [
      [-4.3, -1.3, -2.1, -1.1],
      [2.1, 0.5, 4.3, 0.7],
      [-0.1, -3.7, 0.1, -1.5],
    ],
  ],
  shed: [
    (k) => {
      K.barrel(k, -4.5, -2.4);
      K.barrel(k, -3.9, -2.5);
      k.g.box(4.2, 0.06, -2.4, 0.9, 0.7, 0.5, '#c13560');
      for (let i = 1; i < 3; i++) k.g.box(-5 + (i * 10) / 3, 0.066, 0.4, 0.07, 0.01, 4.6, '#fff4e6', { ch: 0 });
    },
    [],
  ],
  silo: [() => {}, []],
  green: [
    (k) => {
      k.g.box(2.5, 0, 1.9, 0.5, 0.7, 0.5, '#4b93b8');
      for (const x of [-1.5, 1.5]) k.w.box(x, 1.62, 0, 1.1, 0.05, 0.12, '#f7a8ff', { ch: 0 });
    },
    [],
  ],
};

const cache = new Map();
export const flushBuildings = () => cache.clear();
const grp = (draw, seed = 5) => {
  const k = new Kit(seed);
  draw(k);
  return [
    [k.g, M.solid],
    [k.l, M.leaf],
    [k.w, M.glow],
    [k.q, M.glass],
  ]
    .filter((q) => q[0].p.length)
    .map(([a, mat]) => ({ geo: a.geometry(), mat }));
};
const get = (key, draw, seed) => {
  let r = cache.get(key);
  if (!r) {
    cache.set(key, (r = grp(draw, seed)));
    if (key[0] === 'r' && !key.startsWith('room')) for (const p of r) if (p.mat === M.solid) p.mat = M.top;
  }
  return r;
};
const mesh = (parts, mat) => {
  const G = new THREE.Group();
  for (const p of parts) {
    const m = new THREE.Mesh(p.geo, mat || cutOf(p.mat));
    const s = !mat && p.mat !== M.glow && p.mat !== M.glass;
    m.castShadow = s;
    m.receiveShadow = !mat && p.mat !== M.glow;
    if (p.mat === M.glass) m.renderOrder = 3;
    G.add(m);
  }
  return G;
};

// ozdoby wyższych poziomów: kamienny cokół i lampy przy wejściu, a na trzecim kopułka z wiatrowskazem
function deco(k, d) {
  if (!d.lv || d.air === 2) return;
  const { g, w } = k,
    W = d.w,
    D = d.d,
    o = d.open[0].find((q) => q.door);
  if (d.air === 3) {
    for (let i = 0; i < d.lv - 1; i++) g.cyl(0.75, 1.55 + i * 1.4, -0.1, 1.475, 1.475, 0.3, i ? '#f2b92c' : BEET, 18);
    return;
  }
  if (!d.air) {
    for (const s of [-1, 1]) g.box(s * (W / 2 + 0.02), 0, 0, 0.12, 0.34, D + 0.1, STONE, { ch: 0.03 });
    g.box(0, 0, -D / 2 - 0.02, W + 0.1, 0.34, 0.12, STONE, { ch: 0.03 });
    if (o) for (const s of [-1, 1]) g.box(s * (W / 4 + o.w / 4), 0, D / 2 + 0.02, W / 2 - o.w / 2, 0.34, 0.12, STONE, { ch: 0.03 });
  }
  const x = o ? o.w / 2 + 0.24 : W / 2 - 0.4;
  for (const s of [-1, 1]) {
    g.box(s * x, 1.42, D / 2 + 0.1, 0.08, 0.08, 0.2, '#33373a', { ch: 0 });
    w.box(s * x, 1.2, D / 2 + 0.17, 0.15, 0.22, 0.15, '#ffd889', { ch: 0.02 });
  }
  if (d.lv > 2 && d.roof) {
    const y = d.h + d.rh - 0.16;
    g.box(0, y, 0, 0.8, 0.62, 0.8, d.c2 || '#fff7ea', { ch: 0.03 });
    for (const s of [-1, 1]) w.box(s * 0.41, y + 0.16, 0, 0.03, 0.3, 0.44, '#ffd889', { ch: 0 });
    g.cyl(0, y + 0.6, 0, 0.72, 0.05, 0.5, '#f2b92c', 4, { ry: 0.785 });
    g.box(0, y + 1.05, 0, 0.05, 0.4, 0.05, '#4a5257', { ch: 0 });
    g.box(0.12, y + 1.36, 0, 0.5, 0.05, 0.03, '#4a5257', { ch: 0 });
    g.box(0.34, y + 1.31, 0, 0.12, 0.15, 0.03, BEET, { ch: 0 });
  }
}
// dziury i łaty na dachu; n: 1–3, im więcej, tym gorszy stan
export function wreck(t, lv, n) {
  const d = def(t, lv);
  return mesh(
    get('zniszcz' + t + lv + n, ({ g, r }) => {
      const N = [0, 4, 9, 15][n];
      if (d.air === 3) {
        for (let i = 0; i < N; i++) {
          const a = i * 2.4;
          g.box(
            0.75 + Math.cos(a) * 1.44,
            0.6 + ((i * 0.93) % 3.6),
            -0.1 + Math.sin(a) * 1.44,
            0.1,
            0.5,
            0.55,
            i % 2 ? '#8a5a3a' : '#5a3a28',
            {
              ry: -a,
              ch: 0,
            },
          );
        }
        return;
      }
      const W = d.w + 0.5,
        an = Math.atan2(d.rh, d.w / 2);
      for (let i = 0; i < N; i++) {
        const s = i % 2 ? 1 : -1,
          u = 0.16 + ((i * 0.37) % 0.66),
          z = (((i * 0.61 + 0.2) % 1) - 0.5) * (d.d - 0.8),
          x = (s * W * u) / 2,
          y = d.h + d.rh * (1 - (Math.abs(x) * 2) / d.w) + 0.17;
        g.box(x, y, z, 0.75, 0.07, 0.62, '#2b211c', { rz: -s * an, ch: 0 });
        if (i % 3 !== 1) g.box(x + 0.1, y + 0.06, z + 0.1, 0.95, 0.05, 0.16, '#b98a5c', { rz: -s * an, ry: 0.3 * s, ch: 0 });
      }
      if (n > 1 && !d.air)
        for (let i = 0; i < n * 2; i++)
          g.box((i % 2 ? 1 : -1) * (d.w / 2 + 0.04), 0.5 + r() * 0.7, (i / (n * 2) - 0.4) * d.d, 0.12, 0.5, 0.35, '#3b2c26', { ch: 0 });
    }),
  );
}
export function scaffold(t, lv) {
  const d = def(t, lv);
  return mesh(
    get('podest' + t + lv, ({ g }) => {
      const H = d.h + 0.5,
        n = Math.max(2, Math.round(d.w / 2));
      for (const s of [-1, 1])
        for (let i = 0; i <= n; i++) {
          const x = -d.w / 2 + (i * d.w) / n;
          if (s > 0 && Math.abs(x) < 1.6) continue;
          g.box(x, 0, s * (d.d / 2 + 0.55), 0.08, H, 0.08, '#e8c495', { ch: 0 });
        }
      for (const y of [1.1, 2.1]) {
        g.box(0, y, -(d.d / 2 + 0.45), d.w + 0.2, 0.06, 0.4, WOOD, { ch: 0 });
        for (const s of [-1, 1])
          g.box((s * (d.w / 2 + 1.6)) / 2, y, d.d / 2 + 0.45, Math.max(0.4, d.w / 2 - 1.5), 0.06, 0.4, WOOD, { ch: 0 });
      }
    }),
  );
}
export function site(t, stage) {
  // rusztowanie danego etapu: 0 paliki, 1 fundament, 2 szkielet, 3 ściany
  const d = DEF[t],
    G = new THREE.Group();
  G.add(
    mesh(
      get('site' + t, (k) => {
        const g = k.g;
        for (const [cx, cz, ry, L] of sides(d.w, d.d))
          g.at(cx, 0, cz, ry, (g) => {
            g.box(-L / 2, 0, 0, 0.12, 0.62, 0.12, '#e8c495');
            g.box(-L / 2, 0.56, 0, 0.14, 0.1, 0.14, BEET);
            g.box(0, 0.42, 0, L, 0.025, 0.025, '#ffffff', { ch: 0, ao: 0 });
          });
        g.box(d.w / 2 - 0.5, 0, d.d / 2 + 0.35, 0.1, 0.9, 0.1, DWOOD);
        g.box(d.w / 2 - 0.5, 0.6, d.d / 2 + 0.41, 0.95, 0.6, 0.06, WOOD);
        g.box(d.w / 2 - 0.5, 0.67, d.d / 2 + 0.45, 0.78, 0.46, 0.03, '#2b5ea8', { ch: 0 });
        g.box(d.w / 2 - 0.5, 0.75, d.d / 2 + 0.47, 0.42, 0.24, 0.01, '#ffffff', { ch: 0 });
      }),
    ),
  );
  if (stage >= 1) G.add(mesh(get('base' + t, (k) => base(k, d))));
  if (stage >= 2) G.add(mesh(get('frame' + t, (k) => frame(k, d))));
  if (stage >= 3) for (let i = 0; i < 4; i++) G.add(mesh(get('w' + t + '_' + i, (k) => wall(k, d, i, false), 9 + i)));
  return G;
}
// kilka kawałków budynku sklejonych w jeden komplet: po jednej siatce na materiał
function whole(key, lists) {
  let r = cache.get(key);
  if (r) return r;
  const by = new Map();
  for (const p of lists.flat()) by.has(p.mat) ? by.get(p.mat).push(p.geo) : by.set(p.mat, [p.geo]);
  r = [...by].map(([mat, gs]) => {
    const geo = new THREE.BufferGeometry();
    for (const n in gs[0].attributes) {
      const w = gs[0].attributes[n].itemSize,
        a = new Float32Array(gs.reduce((s, g) => s + g.attributes[n].array.length, 0));
      let o = 0;
      for (const g of gs) {
        a.set(g.attributes[n].array, o);
        o += g.attributes[n].array.length;
      }
      geo.setAttribute(n, new THREE.BufferAttribute(a, w));
    }
    return { geo, mat };
  });
  cache.set(key, r);
  return r;
}
export function house(t, lv = 1) {
  // Gotowy budynek w dwóch postaciach: pusty jest jedną sklejoną bryłą (mało rysowania),
  // a gdy ktoś wejdzie do środka, pokazują się osobne ściany bez dachu.
  const d = def(t, lv),
    K1 = t + (lv > 1 ? lv : ''),
    H = new THREE.Group(),
    G = new THREE.Group(),
    pc = {
      base: get('base' + K1, (k) => base(k, d)),
      room: get('room' + t, (k) => ROOM[t][0](k), 21),
      roof: get('r' + K1, (k) => (roof(k, d), deco(k, d)), 17),
      f: [0, 1, 2, 3].map((i) => get('w' + K1 + '_' + i, (k) => wall(k, d, i, false), 9 + i)),
    },
    shut = mesh(whole('caly' + K1, [pc.base, pc.room, ...pc.f, pc.roof]));
  H.add(shut, G);
  const over = (m) => (d.air > 2 ? H : shut).add(m); // to, co znika razem z dachem
  G.visible = false;
  if (d.air > 2) {
    H.remove(G);
    return { G: H, inside: G, shut: G, walls: [], leaves: [], d, over };
  }
  G.add(mesh(pc.base), mesh(pc.room));
  const walls = [];
  for (let i = 0; i < 4; i++) {
    const f = mesh(pc.f[i]),
      l = mesh(get('l' + K1 + '_' + i, (k) => wall(k, d, i, true), 9 + i));
    l.visible = false;
    G.add(f, l);
    const a = sides(1, 1)[i];
    walls.push({ f, l, nx: Math.sign(a[0]), nz: Math.sign(a[1]) });
  }
  const o = d.open[0].find((q) => q.door),
    dbl = o && o.w > 1.6,
    leaves =
      !o || d.gap
        ? []
        : (dbl ? [-1, 1] : [-1]).map((s) => {
            const w = dbl ? o.w / 2 : o.w,
              l = K.leafDoor(w - 0.03, o.h - 0.03, d.leaf),
              P = new THREE.Group();
            P.position.set((s * o.w) / 2, 0.02, d.d / 2 - 0.13);
            if (s > 0) l.rotation.y = Math.PI;
            P.add(l);
            H.add(P);
            return { P, s };
          });
  return { G: H, inside: G, shut, walls, leaves, d, over };
}
export function wholeModel(t, mat) {
  const h = house(t);
  h.G.remove(h.inside);
  if (mat)
    h.G.traverse((o) => {
      if (o.isMesh) {
        o.material = mat;
        o.castShadow = o.receiveShadow = false;
      }
    });
  return h.G;
}

/* ---------- geometria w siatce ---------- */
export const size = (t, r) => {
  const d = DEF[t];
  return r % 2 ? [d.d, d.w] : [d.w, d.d];
};
export const centre = (b) => {
  const [w, d] = size(b.t, b.r);
  return [b.x + w / 2, b.z + d / 2];
};
export function local(b, x, z) {
  const [cx, cz] = centre(b),
    a = (b.r * Math.PI) / 2,
    c = Math.cos(a),
    s = Math.sin(a),
    dx = x - cx,
    dz = z - cz;
  return [dx * c - dz * s, dx * s + dz * c];
}
export function toWorld(b, x, z) {
  const [cx, cz] = centre(b),
    a = (b.r * Math.PI) / 2,
    c = Math.cos(a),
    s = Math.sin(a);
  return [cx + x * c + z * s, cz - x * s + z * c];
}
export function rects(b) {
  // ściany i meble gotowego budynku w świecie; piąty element 1 = drzwi (stop tylko dla zwierząt luzem)
  const d = def(b.t, b.lv),
    W = d.w / 2,
    D = d.d / 2,
    o = d.air ? 0 : d.open[0].find((q) => q.door).w / 2,
    t = 0.22,
    L =
      d.air === 4
        ? [[-0.6, -0.6, 0.6, 0.6]]
        : d.air === 3
          ? [
              [-0.55, -1.4, 2.05, 1.2],
              [-1.45, -0.42, -0.85, 0.22],
            ]
          : d.air === 2
            ? [
                [-W, -D, W, -D + t],
                [-W, -D, -W + t, D],
                [W - t, -D, W, D],
                [-W, D - t, -1.5, D],
                [1.5, D - t, W, D],
                [-1.5, D - t, 1.5, D, 1, 0, 1],
                ...ROOM.arena[1].map((q) => [...q, 0, 0.55]),
              ]
            : d.air
              ? [[-W, -D, W, -D + t], ...[-W, -W / 3, W / 3, W].map((x) => [x - 0.16, D - 0.3, x + 0.16, D])]
              : [
                  [-W, D - t, -o, D],
                  [o, D - t, W, D],
                  [W - t, -D, W, D],
                  [-W, -D, W, -D + t],
                  [-W, -D, -W + t, D],
                  [-o, D - t, o, D, 1, 0, d.wide], // siódmy element 1: szerokie wrota, przejedzie maszyna
                  ...ROOM[b.t][1],
                ];
  return L.map((q) => {
    const [ax, az] = toWorld(b, q[0], q[1]),
      [bx, bz] = toWorld(b, q[2], q[3]);
    return [Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), q[4] || 0, q[5] || 0, q[6] || 0];
  });
}
// miejsca do spania wewnątrz: rzędy punktów z dala od mebli i wejścia, w świecie
export function beds(b, r) {
  const d = DEF[b.t],
    W = d.w / 2 - 0.3 - r,
    D = d.d / 2 - 0.3 - r,
    st = b.t === 'coop' ? 0.5 : 1.15,
    F = ROOM[b.t][1],
    out = [];
  for (let z = -D; z <= D - (b.t === 'coop' ? 0.35 : 0.9); z += st)
    for (let x = -W; x <= W + 0.01; x += (2 * W) / Math.max(1, Math.round((2 * W) / st)))
      if (!F.some((q) => x > q[0] - r && x < q[2] + r && z > q[1] - r && z < q[3] + r)) out.push(toWorld(b, x, z));
  return out;
}
export const inside = (b, x, z, m = 0.1) => {
  const [w, d] = size(b.t, b.r);
  return x > b.x + m && x < b.x + w - m && z > b.z + m && z < b.z + d - m;
};
