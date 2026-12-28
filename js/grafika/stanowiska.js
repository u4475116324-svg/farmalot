// Modele stanowisk do przetwarzania. draw rysuje część nieruchomą, a MOVE dokłada to, co się rusza (korba, śruba, ubijak, czółenko, ogień).
import * as THREE from 'three';
import { Geo } from './engine.js';

const W1 = '#c98f5a',
  W2 = '#a8713f',
  W3 = '#8a5b3b',
  IRON = '#6f7a80',
  STONE = '#b4b0ab';
const staves = (g, y, h, r0, r1, c, x = 0, z = 0) => {
  g.cyl(x, y, z, r0, r1, h, c, 10);
  for (const q of [0.16, 0.8]) g.cyl(x, y + h * q, z, (r0 + (r1 - r0) * q) * 1.05, (r0 + (r1 - r0) * q) * 1.05, h * 0.07, IRON, 10);
};
const PART = {
  crank(g) {
    // wał z korbą na dwie ręce, kręci się wokół osi x
    g.box(0, -0.03, 0, 0.86, 0.06, 0.06, IRON);
    for (const s of [-1, 1]) g.box(s * 0.2, -0.03, 0.0, 0.05, 0.24, 0.05, IRON);
    g.box(0, 0.16, 0, 0.46, 0.075, 0.075, W1);
  },
  screw(g) {
    g.cyl(0, -0.34, 0, 0.055, 0.055, 0.5, IRON, 8);
    g.cyl(0, 0.1, 0, 0.1, 0.1, 0.1, W3, 8);
    g.box(0, 0.12, 0, 1.0, 0.07, 0.07, W1);
    for (const s of [-1, 1]) g.box(s * 0.48, 0.1, 0, 0.09, 0.11, 0.11, W3, { ch: 0.02 });
  },
  rod(g) {
    g.cyl(0, -0.45, 0, 0.035, 0.035, 0.95, W1, 7);
    g.box(0, 0.4, 0, 0.3, 0.06, 0.06, W3);
  },
  beater(g) {
    g.box(0, 0.4, 0, 0.74, 0.07, 0.05, W3);
    for (const s of [-1, 1]) g.box(s * 0.35, 0, 0, 0.05, 0.44, 0.05, W2);
    for (let i = 0; i < 9; i++) g.box(-0.28 + i * 0.07, 0.1, 0, 0.012, 0.3, 0.02, '#e8dcc0', { ch: 0 });
  },
  shuttle(g) {
    g.box(0, 0, 0, 0.17, 0.05, 0.06, '#c13560', { ch: 0.02 });
  },
};
export const DRAW = {
  zarna({ g }, still) {
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * 0.34, 0, b * 0.28 - 0.06, 0.1, 0.5, 0.1, W3);
    g.box(0, 0.46, -0.06, 0.88, 0.09, 0.72, W1);
    g.cyl(0, 0.55, -0.12, 0.27, 0.27, 0.13, STONE, 12);
    g.cyl(0, 0.68, -0.12, 0.26, 0.25, 0.12, '#cdc8c2', 12);
    g.cyl(0, 0.8, -0.12, 0.08, 0.22, 0.26, W2, 8);
    g.box(0, 0.36, 0.26, 0.3, 0.12, 0.2, '#e9dcc0', { ch: 0.02 });
    for (const s of [-1, 1]) g.box(s * 0.38, 0.54, 0.27, 0.07, 0.24, 0.1, W3);
    if (still) g.at(0, 0.72, 0.3, 0, (g) => PART.crank(g));
  },
  prasa({ g }, still) {
    g.box(0, 0, 0, 0.92, 0.12, 0.8, W3);
    staves(g, 0.14, 0.32, 0.26, 0.28, W1, 0, -0.04);
    for (const s of [-1, 1]) g.box(s * 0.38, 0.1, -0.04, 0.11, 0.58, 0.14, W2);
    g.box(0, 0.62, -0.04, 0.9, 0.12, 0.18, W2);
    g.box(0, 0.12, 0.33, 0.14, 0.05, 0.2, IRON);
    g.cyl(0.0, -0.0, 0.46, 0.1, 0.13, 0.15, '#aab3b8', 9);
    if (still) g.at(0, 0.78, -0.04, 0.5, (g) => PART.screw(g));
  },
  maslnica({ g }, still) {
    g.cyl(0, 0, 0, 0.36, 0.36, 0.07, W3, 10);
    staves(g, 0.05, 0.54, 0.29, 0.21, W1);
    g.cyl(0, 0.59, 0, 0.23, 0.2, 0.07, W3, 10);
    g.cyl(0.32, 0, 0.26, 0.1, 0.13, 0.17, '#e8f3fa', 9);
    if (still) g.at(0, 0.62, 0, 0.3, (g) => PART.rod(g));
  },
  krosno({ g }, still) {
    for (const s of [-1, 1]) {
      g.box(s * 0.42, 0, -0.3, 0.09, 1.14, 0.09, W2);
      g.box(s * 0.42, 0, 0.3, 0.09, 0.62, 0.09, W2);
      g.box(s * 0.42, 0.5, 0, 0.07, 0.08, 0.62, W3);
    }
    g.box(0, 1.08, -0.3, 0.94, 0.09, 0.1, W3);
    g.cyl(0, 0, 0, 0.01, 0.01, 0.01, W3, 5);
    g.box(0, 0.54, 0.32, 0.78, 0.11, 0.11, W1);
    // osnowa i gotowy kawałek tkaniny
    for (let i = 0; i < 13; i++) g.box(-0.3 + i * 0.05, 0.64, 0.0, 0.014, 0.014, 0.74, '#fff6e2', { ch: 0, rx: 0.72 });
    g.box(0, 0.6, 0.22, 0.64, 0.025, 0.22, '#d9869f', { ch: 0, rx: 0.4 });
    g.cyl(-0.3, 0, 0.42, 0.09, 0.09, 0.1, '#fffaf0', 8);
    g.cyl(0.3, 0, 0.42, 0.09, 0.09, 0.1, '#c13560', 8);
    if (still) g.at(0, 0.5, -0.02, 0, (g) => PART.beater(g));
  },
  beczka({ g }) {
    g.box(0, 0, 0, 0.78, 0.08, 0.78, W3);
    staves(g, 0.08, 0.4, 0.31, 0.37, W1);
    staves(g, 0.46, 0.36, 0.37, 0.31, W1);
    g.cyl(0, 0.8, 0, 0.27, 0.27, 0.05, W2, 10);
    g.blob(0.02, 0.84, 0, 0.26, 0.15, 0.22, STONE);
    g.cyl(0, 0.2, 0.36, 0.035, 0.035, 0.05, IRON, 6);
  },
  piec({ g }) {
    g.box(0, 0, 0, 0.98, 0.42, 0.94, '#a8a5a2', { ch: 0.05 });
    for (let i = 0; i < 4; i++)
      g.box(-0.36 + i * 0.24, 0.05 + (i % 2) * 0.17, 0.475, 0.2, 0.13, 0.03, i % 2 ? '#bdb8b2' : '#96928e', { ch: 0.02 });
    g.box(0, 0.4, 0.06, 1.0, 0.07, 1.0, '#8b8480', { ch: 0.02 });
    g.cyl(0, 0.46, -0.05, 0.45, 0.4, 0.22, '#c8775a', 12);
    g.cyl(0, 0.68, -0.05, 0.4, 0.2, 0.2, '#c8775a', 12);
    g.box(0, 0.46, 0.33, 0.52, 0.32, 0.16, '#b4654a', { ch: 0.06 });
    g.box(0, 0.47, 0.405, 0.34, 0.22, 0.03, '#2a2320', { ch: 0.02 });
    g.box(0, 0.8, -0.18, 0.2, 0.5, 0.2, '#a8a5a2', { ch: 0.03 });
    g.box(0, 1.28, -0.18, 0.26, 0.07, 0.26, '#8b8480', { ch: 0.02 });
  },
};
const mesh = (n) => {
  const g = new Geo(4);
  PART[n](g);
  return g.mesh();
};
// część ruchoma: funkcja (dt, ile: 0..1 jak szybko pracuje, czy pali się ogień) => ruch
export function moving(t, O) {
  let a = 0;
  if (t === 'zarna') {
    const m = mesh('crank');
    m.position.set(0, 0.72, 0.3);
    O.add(m);
    return (dt, k) => (m.rotation.x = a += dt * k * 9);
  }
  if (t === 'prasa') {
    const m = mesh('screw');
    m.position.set(0, 0.78, -0.04);
    O.add(m);
    return (dt, k) => {
      a += dt * k * 2.6;
      m.rotation.y = a;
      m.position.y = 0.78 - 0.06 * Math.abs(Math.sin(a * 0.25));
    };
  }
  if (t === 'maslnica') {
    const m = mesh('rod');
    m.position.set(0, 0.62, 0);
    m.rotation.y = 0.3;
    O.add(m);
    return (dt, k) => {
      a += dt * k * 11.4;
      m.position.y = 0.66 + 0.12 * Math.sin(a);
    };
  }
  if (t === 'krosno') {
    const b = mesh('beater'),
      s = mesh('shuttle');
    b.position.set(0, 0.5, -0.02);
    s.position.set(0, 0.72, 0.12);
    O.add(b, s);
    return (dt, k) => {
      a += dt * k * 7.8;
      b.rotation.x = 0.12 + 0.3 * Math.max(0, Math.cos(a));
      s.position.x = 0.26 * Math.sin(a);
    };
  }
  if (t === 'piec') {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.18), new THREE.MeshBasicMaterial({ color: '#ff9a3c' }));
    m.position.set(0, 0.58, 0.425);
    m.visible = false;
    O.add(m);
    return (dt, k, fire) => {
      a += dt;
      m.visible = fire;
      if (fire) m.material.color.setHSL(0.07 + 0.02 * Math.sin(a * 9), 1, 0.56 + 0.08 * Math.sin(a * 13) + 0.05 * Math.sin(a * 5));
    };
  }
  return () => {};
}
