// Pojazdy i maszyny: modele, siedzenia, zaczepy. Przód w stronę +z, y=0 to grunt.
import * as THREE from 'three';
import * as K from './models.js';
import { Geo, M } from './engine.js';
import { _t } from '../jezyk/t.js';

const { part } = K,
  RED = '#d8433a',
  DK = '#3b3f42',
  YEL = '#f2b92c',
  GRY = '#aab3b8',
  RIM = '#f2b92c';
// acc: przyspieszenie, hamowanie i toczenie bez gazu (m/s²)
// sp: szybkość, turn: najszybszy obrót na sekundę, arc: najmniejszy promień skrętu
// połowa szerokości i długości bryły do zderzeń (bez dyszla, wideł i łyżki)
export const BOX = {
  quad: [0.5, 0.7],
  tractor: [0.78, 1.08],
  loader: [0.72, 0.95],
  combine: [1.35, 1.5],
  trailer: [0.72, 1.05],
  tipper: [0.78, 1.08],
  cart: [0.55, 0.68],
  barrow: [0.3, 0.5],
  baler: [0.85, 0.7],
  plough: [1.25, 0.3],
  seeder: [1.2, 0.32],
};
// hold: ile sztuk dokłada do udźwigu, gdy stoi obok, cap: ile mieści dużych ładunków, bed: wysokość podłogi, push: pchana ręcznie, tak daleko przed tobą
export const VEH = {
  barrow: {
    n: _t('Taczka'),
    d: _t(
      'Pchasz ją przed sobą. Gdy jest obok, udźwigniesz 40 sztuk więcej, a nadmiar zostaje na niej. Przewiezie też jeden duży ładunek.',
    ),
    price: 45,
    rad: 0.4,
    push: 0.85,
    hold: 40,
    cap: 1,
    bed: 0.42,
    bz: 0.05,
  },
  cart: {
    n: _t('Przyczepka do quada'),
    d: _t('Mieści 120 sztuk: plony, materiały i części. Gdy stoi obok ciebie, działa jak większa torba.'),
    price: 150,
    tow: 1,
    len: 1.25,
    rad: 0.5,
    hold: 120,
    cap: 1,
    bed: 0.4,
  },
  quad: {
    n: _t('Quad'),
    d: _t('Najszybszy środek transportu po wyspach.'),
    price: 240,
    sp: 5.7,
    acc: [3.8, 8, 2.4],
    turn: 3.6,
    arc: 1.25,
    rad: 0.5,
    seat: [0, 0.3, -0.12],
    hitch: 0.66,
  },
  tractor: {
    n: _t('Ciągnik'),
    d: _t('Ciągnie pług, siewnik i przyczepę.'),
    price: 520,
    sp: 3.8,
    acc: [1.9, 5.5, 1.8],
    turn: 2.6,
    arc: 1.6,
    rad: 0.72,
    seat: [0, 0.62, -0.38],
    hitch: 1.15,
  },
  loader: {
    n: _t('Ładowarka'),
    d: _t('Widłami podnosi baloty, palety i big bagi, łyżką zbiera obornik i hałdy. Układa wszystko na przyczepie.'),
    price: 640,
    sp: 3.2,
    acc: [2, 5.5, 2],
    turn: 2.6,
    arc: 1.4,
    rad: 0.72,
    seat: [0, 0.66, -0.3],
    fork: 1.55,
  },
  combine: {
    n: _t('Kombajn'),
    d: _t('Kosi dojrzałą pszenicę i kukurydzę pasem trzech kratek. Ziarno wysypuje do big baga.'),
    price: 980,
    sp: 2.5,
    acc: [1.3, 4.2, 1.6],
    turn: 1.8,
    arc: 1.9,
    rad: 0.9,
    seat: [0, 0.9, 0.2],
    tank: 60,
  },
  trailer: {
    n: _t('Przyczepa'),
    d: _t('Mieści cztery big bagi albo palety, osiem balotów, albo 80 sztuk luzem z łyżki. Podepnij ją do ciągnika.'),
    bulk: 80,
    price: 260,
    tow: 1,
    len: 2.0,
    rad: 0.7,
    cap: 4,
  },
  plough: { n: _t('Pług'), d: _t('Podpięty do ciągnika orze pas trzech kratek.'), price: 180, tow: 1, len: 1.25, rad: 0.5, wide: 3 },
  tipper: {
    n: _t('Wywrotka'),
    d: _t(
      'Przyczepa z wysokimi burtami. Mieści 200 sztuk jednego plonu luzem albo obornika i sama się wysypuje: do silosa, na hałdę albo w Skupie.',
    ),
    price: 380,
    tow: 1,
    len: 2.0,
    rad: 0.75,
    bulk: 200,
  },
  baler: {
    n: _t('Prasa do siana'),
    d: _t('Podpięta do ciągnika kosi trawę i zwija ją w baloty po 16 siana.'),
    price: 320,
    tow: 1,
    len: 1.55,
    rad: 0.6,
    wide: 3,
  },
  seeder: {
    n: _t('Siewnik'),
    d: _t('Sieje wybrane nasiona na zaoranej ziemi, trzy rzędy naraz.'),
    price: 210,
    tow: 1,
    len: 1.25,
    rad: 0.5,
    wide: 3,
  },
};
const wheel = (G, r, w, x, z) => {
  const m = part(
    (g) => {
      const q = new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(w / 2, 0, 0);
      g.st.push(q);
      g.cyl(0, 0, 0, r, r, w, '#33373a', 10);
      g.cyl(0, -0.02, 0, r * 0.52, r * 0.52, w + 0.04, RIM, 8);
      g.pop();
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698;
        g.box(0, Math.cos(a) * r - 0.02, Math.sin(a) * r, w, 0.06, 0.09, '#4a4f52', { rx: a, ch: 0 });
      }
    },
    x,
    r,
    z,
  );
  G.add(m);
  m.rr = r;
  return m;
};
const glass = (G, fn) => {
  const g = new Geo(3);
  fn(g);
  G.add(g.mesh(M.glass, false));
};
const cab = (g, y, z, c, w = 0.86, d = 0.8, h = 0.82) => {
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.box((a * w) / 2, y, z + (b * d) / 2, 0.07, h, 0.07, DK);
  g.box(0, y + h, z, w + 0.18, 0.1, d + 0.18, c, { ch: 0.04 });
};

export function vehicle(t) {
  const G = new THREE.Group(),
    W = [];
  if (t === 'quad') {
    G.add(
      part(
        (g) => {
          g.box(0, 0.3, 0, 0.4, 0.2, 1.05, DK);
          g.box(0, 0.46, 0.38, 0.5, 0.16, 0.42, '#3f8f8f', { ch: 0.05 });
          g.box(0, 0.46, -0.16, 0.34, 0.14, 0.62, '#22282b', { ch: 0.04 });
          for (const s of [-1, 1]) {
            g.box(s * 0.38, 0.5, 0.42, 0.3, 0.07, 0.5, '#3f8f8f', { ch: 0.03 });
            g.box(s * 0.38, 0.5, -0.42, 0.3, 0.07, 0.5, '#3f8f8f', { ch: 0.03 });
            g.box(s * 0.13, 0.5, 0.6, 0.1, 0.1, 0.05, '#fff3c4');
          }
          g.box(0, 0.6, 0.24, 0.07, 0.24, 0.07, DK);
          g.box(0, 0.82, 0.22, 0.62, 0.06, 0.06, DK);
          g.box(0, 0.58, -0.52, 0.6, 0.05, 0.36, GRY);
        },
        0,
        0,
        0,
      ),
    );
    for (const [x, z] of [
      [-0.4, 0.42],
      [0.4, 0.42],
      [-0.4, -0.42],
      [0.4, -0.42],
    ])
      W.push(wheel(G, 0.27, 0.22, x, z));
  } else if (t === 'tractor') {
    G.add(
      part(
        (g) => {
          g.box(0, 0.45, 0.5, 0.56, 0.5, 1.05, RED, { ch: 0.07 });
          g.box(0, 0.5, 1.03, 0.5, 0.36, 0.06, DK);
          for (const s of [-1, 1]) {
            g.box(s * 0.16, 0.72, 1.05, 0.13, 0.11, 0.05, '#fff3c4');
            g.box(s * 0.62, 0.95, -0.42, 0.34, 0.09, 0.95, RED, { ch: 0.04 });
          }
          g.box(0, 0.42, -0.4, 0.8, 0.4, 0.8, DK);
          g.box(0.2, 0.95, 0.62, 0.08, 0.5, 0.08, DK);
          g.box(0, 0.4, -0.95, 0.12, 0.12, 0.4, GRY);
          cab(g, 0.95, -0.36, RED, 0.8, 0.76, 0.78);
          g.box(0, 1.0, 0.05, 0.3, 0.05, 0.3, DK, { rx: -0.6 });
        },
        0,
        0,
        0,
      ),
    );
    glass(G, (g) => g.box(0, 0.98, -0.36, 0.74, 0.72, 0.7, '#bfe9f5'));
    W.push(
      wheel(G, 0.56, 0.3, -0.62, -0.42),
      wheel(G, 0.56, 0.3, 0.62, -0.42),
      wheel(G, 0.34, 0.2, -0.46, 0.72),
      wheel(G, 0.34, 0.2, 0.46, 0.72),
    );
  } else if (t === 'loader') {
    G.add(
      part(
        (g) => {
          g.box(0, 0.4, -0.35, 0.92, 0.55, 1.3, YEL, { ch: 0.08 });
          g.box(0, 0.95, -0.8, 0.8, 0.22, 0.42, '#d9971a', { ch: 0.05 });
          g.box(0, 0.4, 0.45, 0.7, 0.35, 0.5, DK);
          cab(g, 0.92, -0.22, YEL, 0.78, 0.7, 0.82);
        },
        0,
        0,
        0,
      ),
    );
    glass(G, (g) => g.box(0, 0.95, -0.22, 0.72, 0.76, 0.64, '#bfe9f5'));
    for (const [x, z] of [
      [-0.56, 0.42],
      [0.56, 0.42],
      [-0.56, -0.72],
      [0.56, -0.72],
    ])
      W.push(wheel(G, 0.42, 0.28, x, z));
    const A = new THREE.Group();
    A.position.set(0, 0.95, 0.1);
    G.add(A);
    A.add(
      part(
        (g) => {
          for (const s of [-1, 1]) g.box(s * 0.36, -0.06, 0.62, 0.11, 0.13, 1.35, YEL, { ch: 0.03 });
          g.box(0, -0.05, 0.75, 0.7, 0.1, 0.1, YEL);
        },
        0,
        0,
        0,
      ),
    );
    const F = new THREE.Group();
    F.position.set(0, 0, 1.28);
    A.add(F);
    F.add(
      part(
        (g) => {
          g.box(0, -0.3, 0.05, 0.95, 0.5, 0.08, DK);
          for (const s of [-1, 1]) g.box(s * 0.28, -0.32, 0.45, 0.12, 0.06, 0.85, GRY);
        },
        0,
        0,
        0,
      ),
    );
    const forks = F.children[0],
      B = part(
        (g) => {
          g.box(0, -0.42, 0.06, 1.3, 0.56, 0.07, YEL, { ch: 0.02 });
          g.box(0, -0.42, 0.42, 1.3, 0.07, 0.75, YEL, { ch: 0.02 });
          for (const s of [-1, 1]) g.box(s * 0.64, -0.42, 0.34, 0.06, 0.42, 0.62, '#d9971a', { ch: 0.02 });
          g.box(0, -0.42, 0.82, 1.32, 0.05, 0.1, GRY);
        },
        0,
        0,
        0,
      ),
      H = heap('#6b4630');
    B.visible = false;
    B.position.y = 0.17; // spód łyżki nad trawą, także gdy nadwozie nurkuje
    H.position.set(0, -0.36, 0.42);
    B.add(H);
    F.add(B);
    let tilt = 0,
      was = 0,
      pour = 0;
    G.gear = (b, n, c, dt) => {
      forks.visible = !b;
      B.visible = b;
      H.visible = n > 0;
      if (b && n < was - 0.01) pour = 0.8; // wysypuje: łyżka przechyla się w dół
      was = n;
      pour -= dt;
      tilt += ((pour > 0 ? -0.95 : b && n > 0 ? 0.3 : 0) - tilt) * Math.min(1, dt * 9);
      if (n > 0) {
        H.scale.set(0.62, 0.35 + 0.5 * n, 0.4);
        H.paint(c);
      }
    };
    G.lift = (k) => {
      const a = 0.52 - k * 0.85;
      A.rotation.x = a;
      F.rotation.x = -a - tilt * Math.min(1, k * 4);
    };
    G.lift(0);
    G.tip = (k) => 0.95 - Math.sin(0.52 - k * 0.85) * 1.28 - 0.28;
  } else if (t === 'combine') {
    const C = K.combine();
    G.add(C);
    G.drive0 = C.drive;
  } else if (t === 'tipper') {
    G.add(
      part(
        (g) => {
          g.box(0, 0.34, 0, 0.6, 0.12, 2.0, DK);
          g.box(0, 0.36, 1.45, 0.09, 0.09, 0.95, DK);
          g.box(0, 0.05, 1.7, 0.07, 0.36, 0.07, DK);
          g.box(0, 0.44, 0.35, 0.16, 0.12, 0.5, GRY);
        },
        0,
        0,
        0,
      ),
    );
    W.push(wheel(G, 0.36, 0.24, -0.66, -0.3), wheel(G, 0.36, 0.24, 0.66, -0.3));
    const P = new THREE.Group(),
      D = new THREE.Group(),
      H = heap('#e3b85c');
    P.position.set(0, 0.5, -1.05);
    D.position.set(0, 0.78, 0);
    P.add(
      part(
        (g) => {
          g.box(0, 0, 1.05, 1.42, 0.08, 2.1, '#3f7f33', { ch: 0.02 });
          for (const s of [-1, 1]) {
            g.box(s * 0.71, 0.06, 1.05, 0.07, 0.74, 2.1, '#4f9a3f', { ch: 0.02 });
            for (let i = 0; i < 4; i++) g.box(s * 0.76, 0.06, 0.2 + i * 0.57, 0.05, 0.74, 0.08, '#3f7f33', { ch: 0 });
          }
          g.box(0, 0.06, 2.07, 1.42, 0.82, 0.07, '#4f9a3f', { ch: 0.02 });
        },
        0,
        0,
        0,
      ),
      D,
      H,
    );
    D.add(part((g) => g.box(0, -0.72, -0.01, 1.4, 0.74, 0.07, '#4f9a3f', { ch: 0.02 }), 0, 0, 0));
    G.add(P);
    H.position.set(0, 0.06, 1.05);
    G.fillB = (n, c) => {
      H.visible = n > 0;
      if (n > 0) {
        H.scale.set(0.69, 0.5 + n * 1.05, 1.04);
        H.paint(c);
      }
    };
    G.tipB = (k) => {
      P.rotation.x = -k * 0.75;
      D.rotation.x = k * 1.15;
    };
    G.fillB(0);
  } else if (t === 'barrow') {
    G.add(barrow());
    const H = heap('#c9a06a');
    H.position.set(0, 0.5, 0.1);
    G.add(H);
    G.fill = (n, c) => {
      H.visible = n > 0;
      if (n > 0) H.paint(c || '#c9a06a');
      H.scale.set(0.36, 0.3 + 0.35 * n, 0.46);
    };
    G.fill(0);
  } else if (t === 'cart') {
    G.add(
      part(
        (g) => {
          g.box(0, 0.32, 0, 0.98, 0.08, 1.3, K.WOOD);
          for (const s of [-1, 1]) {
            g.box(s * 0.5, 0.36, 0, 0.06, 0.32, 1.3, '#3f8f8f', { ch: 0.02 });
            g.box(0, 0.36, s * 0.64, 0.98, 0.32, 0.06, '#3f8f8f', { ch: 0.02 });
          }
          g.box(0, 0.28, 0.9, 0.07, 0.07, 0.7, DK);
          g.box(0, 0.03, 0.95, 0.06, 0.28, 0.06, DK);
        },
        0,
        0,
        0,
      ),
    );
    W.push(wheel(G, 0.25, 0.16, -0.58, -0.05), wheel(G, 0.25, 0.16, 0.58, -0.05));
    const L = [1, 2, 3].map((n) =>
      part(
        (g) => {
          if (n === 1) {
            g.box(-0.22, 0.38, 0.28, 0.42, 0.34, 0.5, '#c98f5a', { ch: 0.03 });
            g.box(0.24, 0.38, 0.3, 0.38, 0.26, 0.42, '#e3cf9a', { ch: 0.08 });
          } else if (n === 2) {
            g.box(0.2, 0.38, -0.28, 0.46, 0.36, 0.5, '#d9ab77', { ch: 0.03 });
            g.box(-0.24, 0.38, -0.3, 0.38, 0.3, 0.46, '#e3cf9a', { ch: 0.08 });
          } else {
            g.box(-0.05, 0.74, 0.1, 0.55, 0.32, 0.5, '#c98f5a', { ch: 0.03 });
            g.box(0.1, 0.72, -0.35, 0.4, 0.26, 0.36, '#e3cf9a', { ch: 0.08 });
          }
        },
        0,
        0,
        0,
      ),
    );
    G.add(...L);
    const H = heap('#e3b85c');
    H.position.set(0, 0.38, 0);
    G.add(H);
    // c: kolor towaru luzem; bez niego widać skrzynki
    G.fill = (n, c) => {
      H.visible = n > 0 && !!c;
      if (H.visible) {
        H.scale.set(0.47, 0.6 + 0.6 * n, 0.62);
        H.paint(c);
      }
      L.forEach((m, i) => (m.visible = !c && n > [0, 0.35, 0.7][i]));
    };
    G.fill(0);
  } else if (t === 'baler') {
    const P = new THREE.Group();
    G.add(
      part(
        (g) => {
          g.box(0, 0.42, -0.1, 1.15, 0.75, 1.05, '#4f9a3f', { ch: 0.16 });
          g.box(0, 0.62, -0.68, 1.05, 0.55, 0.16, '#3f7f33', { ch: 0.06 });
          g.box(0, 1.15, -0.1, 0.8, 0.08, 0.7, '#f2b92c', { ch: 0.03 });
          g.box(0, 0.45, 0.95, 0.12, 0.1, 1.25, DK);
        },
        0,
        0,
        0,
      ),
      P,
    );
    P.add(
      part(
        (g) => {
          g.box(0, 0.12, 0.55, 2.3, 0.14, 0.2, RED);
          for (let i = 0; i < 9; i++) g.box(-1.08 + i * 0.27, 0.02, 0.66, 0.04, 0.18, 0.12, GRY);
        },
        0,
        0,
        0,
      ),
    );
    W.push(wheel(G, 0.34, 0.2, -0.7, -0.15), wheel(G, 0.34, 0.2, 0.7, -0.15));
    G.low = (k) => {
      P.position.y = 0.22 - k * 0.2;
    };
    G.low(0);
  } else if (t === 'trailer') {
    G.add(
      part(
        (g) => {
          g.box(0, 0.3, 0, 0.5, 0.12, 2.0, DK);
          g.box(0, 0.36, 1.45, 0.09, 0.09, 0.95, DK);
          g.box(0, 0.05, 1.7, 0.07, 0.36, 0.07, DK);
        },
        0,
        0,
        0,
      ),
    );
    W.push(wheel(G, 0.32, 0.2, -0.62, -0.32), wheel(G, 0.32, 0.2, 0.62, -0.32));
    // skrzynia przechyla się wokół tylnej krawędzi, a tylna burta opada
    const P = new THREE.Group(),
      D = new THREE.Group(),
      H = heap('#e3b85c');
    P.position.set(0, 0.42, -1.03);
    D.position.set(0, 0.08, 0);
    P.add(
      part(
        (g) => {
          g.box(0, 0, 1.03, 1.35, 0.1, 2.1, K.WOOD);
          for (const s of [-1, 1]) g.box(s * 0.68, 0.08, 1.03, 0.07, 0.26, 2.1, RED);
          g.box(0, 0.08, 2.06, 1.35, 0.26, 0.07, RED);
        },
        0,
        0,
        0,
      ),
      D,
      H,
    );
    D.add(part((g) => g.box(0, 0, 0, 1.35, 0.26, 0.07, RED), 0, 0, 0));
    G.add(P);
    H.position.set(0, 0.09, 1.03);
    G.fillB = (n, c) => {
      H.visible = n > 0;
      if (n > 0) {
        H.scale.set(0.64, 0.35 + n * 0.6, 1);
        H.paint(c);
      }
    };
    G.tipB = (k) => {
      P.rotation.x = -k * 0.7;
      D.rotation.x = -k * 1.5;
    };
    G.fillB(0);
  } else {
    const P = new THREE.Group();
    G.add(P);
    G.tool = P;
    P.add(
      part(
        (g) => {
          g.box(0, 0.5, 0, 2.5, 0.12, 0.14, RED);
          g.box(0, 0.5, 0.45, 0.12, 0.1, 0.95, DK);
          if (t === 'plough')
            for (let i = 0; i < 5; i++) {
              g.box(-1.0 + i * 0.5, 0.1, -0.12, 0.08, 0.45, 0.1, DK);
              g.box(-1.0 + i * 0.5, 0.02, -0.05, 0.3, 0.2, 0.08, GRY, { ry: 0.6, rx: -0.35 });
            }
          else {
            g.box(0, 0.62, -0.05, 2.3, 0.42, 0.42, '#3f8f8f', { ch: 0.05 });
            g.box(0, 1.02, -0.05, 2.34, 0.06, 0.46, '#fff4e6');
            for (let i = 0; i < 7; i++) g.box(-1.02 + i * 0.34, 0.06, -0.15, 0.05, 0.5, 0.05, DK);
          }
        },
        0,
        0,
        0,
      ),
    );
    W.push(wheel(G, 0.24, 0.14, -1.3, -0.1), wheel(G, 0.24, 0.14, 1.3, -0.1));
    G.low = (k) => {
      P.position.y = 0.2 - k * 0.2;
    };
    G.low(0);
  }
  G.drive = (d) => {
    for (const w of W) w.rotation.x += d / w.rr;
    if (G.drive0) G.drive0(d);
  };
  return G;
}
// balot siana: walec na boku
export const bale = (film) =>
  part(
    (g) => {
      g.st.push(new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(0.42, 0.42, 0));
      if (film) {
        // owinięty folią
        g.cyl(0, 0, 0, 0.42, 0.42, 0.84, film, 14);
        g.cyl(0, 0.2, 0, 0.428, 0.428, 0.05, '#dfe6e4', 14);
        g.cyl(0, 0.52, 0, 0.428, 0.428, 0.05, '#dfe6e4', 14);
        g.cyl(0, -0.012, 0, 0.3, 0.3, 0.865, film, 12);
        g.pop();
        return;
      }
      g.cyl(0, 0, 0, 0.42, 0.42, 0.84, '#d9b84e', 12);
      for (const y of [0.18, 0.42, 0.66]) g.cyl(0, y - 0.03, 0, 0.435, 0.435, 0.06, '#f3ead0', 12);
      g.cyl(0, -0.015, 0, 0.27, 0.27, 0.87, '#c49f3c', 10);
      g.cyl(0, -0.03, 0, 0.12, 0.12, 0.9, '#b08c30', 8);
      g.pop();
    },
    0,
    0,
    0,
  );
// worek z obrazkiem towaru na wierzchu; tex: obrazek z app.label3
const LAB = new THREE.PlaneGeometry(0.48, 0.48).rotateX(-Math.PI / 2);
// drabina magazynowa z podestem: wchodzi się od strony -z, podest jest z tyłu
export const ladderG = (g) => {
  const W = '#d9ab77',
    D = '#8a5b3b',
    a = Math.atan2(0.8, 2.1);
  for (const s of [-1, 1]) {
    g.box(s * 0.29, 0, -0.6, 0.07, 2.25, 0.1, W, { rx: a, ch: 0.01 });
    g.box(s * 0.29, 0, 0.5, 0.07, 2.05, 0.08, D, { ch: 0.01 });
    g.box(s * 0.29, 0.75, 0.1, 0.05, 0.07, 0.8, D, { ch: 0.01 });
  }
  for (let i = 1; i < 8; i++) g.box(0, i * 0.262 - 0.02, -0.6 + i * 0.1, 0.56, 0.05, 0.15, i % 2 ? '#e2b98a' : W, { ch: 0.01 });
  g.box(0, 2.04, 0.36, 0.64, 0.06, 0.4, '#e2b98a', { ch: 0.015 });
};
export const ladder = () => {
  const o = new THREE.Group();
  o.add(part(ladderG, 0, 0, 0));
  return o;
};
export const sackG = (tex) => {
  const G = part(
    (g) => {
      g.box(-0.02, 0, 0, 0.8, 0.29, 0.62, '#dcc59a', { ch: 0.11 });
      g.box(-0.02, 0.05, 0, 0.84, 0.17, 0.55, '#d2b888', { ch: 0.08 });
      g.box(0.42, 0.09, 0, 0.09, 0.12, 0.26, '#c9ac78', { ch: 0.03 });
      g.box(0.385, 0.08, 0, 0.04, 0.15, 0.3, '#8a5b3b', { ch: 0.01 });
    },
    0,
    0,
    0,
  );
  const o = new THREE.Group();
  o.add(G);
  if (tex) {
    const m = new THREE.Mesh(LAB, tex);
    m.position.set(-0.03, 0.297, 0);
    o.add(m);
  }
  return o;
};
// hałda luzem: niski stożek, kolor zależy od towaru
export const heap = (c) => {
  const o = new THREE.Group(),
    m = new Map();
  o.paint = (c) => {
    if (o.c === c) return;
    o.c = c;
    let q = m.get(c);
    if (!q) {
      q = part(
        (g) => {
          g.cyl(0, 0, 0, 0.98, 0.72, 0.24, c, 9);
          g.cyl(0.03, 0.22, -0.02, 0.74, 0.4, 0.26, c, 8);
          g.cyl(-0.02, 0.46, 0.03, 0.42, 0.1, 0.2, c, 7);
          for (let i = 0; i < 9; i++)
            g.box(Math.cos(i * 2.4) * (0.35 + i * 0.06), 0.42 - i * 0.045, Math.sin(i * 2.4) * (0.35 + i * 0.06), 0.13, 0.1, 0.13, c, {
              ry: i,
            });
        },
        0,
        0,
        0,
      );
      m.set(c, q);
    }
    o.clear();
    o.add(q);
  };
  o.paint(c);
  return o;
};
export function bigbag(k) {
  return part(
    (g) => {
      g.box(0, 0.06, 0, 0.84, 0.78, 0.84, '#f3efe6', { ch: 0.13 });
      g.box(0, 0.4, 0, 0.87, 0.16, 0.87, '#3f8f8f', { ch: 0.05 });
      g.box(0, 0.8, 0, 0.62, 0.1, 0.62, k === 'corn' ? '#f7cf3e' : '#e3b85c', { ch: 0.05 });
      for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * 0.33, 0.78, b * 0.33, 0.07, 0.24, 0.07, '#2f6f8f');
      for (const s of [-1, 1]) g.box(s * 0.33, 0.99, 0, 0.07, 0.05, 0.72, '#2f6f8f');
    },
    0,
    0,
    0,
  );
}
export const barrow = () =>
  part(
    (g) => {
      g.box(0, 0.32, 0.1, 0.62, 0.26, 0.85, '#3f8f8f', { ch: 0.05 });
      for (const s of [-1, 1]) {
        g.box(s * 0.25, 0.32, -0.62, 0.06, 0.06, 0.8, K.WOOD);
        g.box(s * 0.25, 0.02, -0.2, 0.06, 0.32, 0.06, DK);
      }
      g.st.push(new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(0.06, 0.2, 0.62));
      g.cyl(0, 0, 0, 0.2, 0.2, 0.12, '#33373a', 9);
      g.pop();
    },
    0,
    0,
    0,
  );
