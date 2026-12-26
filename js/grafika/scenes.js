// Trzy sceny prototypu. Każda zwraca obiekt World z własną aktualizacją, trasami i rzeczami do dotknięcia.
import * as THREE from 'three';
import * as K from './models.js';
import { Kit, Geo, M, SEA, clamp, lerp, smooth, turnTo, rng } from './engine.js';

const R = Math.random;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export const FRIENDS = {
  me: { n: 'Ty', shirt: '#c13560', pants: '#35557d', hat: 'straw', hair: '#5a3620' },
  kuba: { n: 'Kuba', shirt: '#f2b92c', pants: '#4a5257', hat: 'cap', hc: '#3f8f8f', hair: '#2c211c', skin: '#d9a075' },
  ola: { n: 'Ola', shirt: '#3f8f8f', pants: '#7a4a6b', hair: '#d98a3a', long: 1 },
  magda: { n: 'Magda', shirt: '#7c62c9', pants: '#3d5a48', hat: 'wool', hc: '#c13560', hair: '#33241c', long: 1, skin: '#c98d63' },
};

/* Rasy i odmiany pokazywane po dotknięciu: cechy to pomysł na system krzyżowania */
export const INFO = {
  hen2: [
    'Zielononóżka',
    'Niesie mało, ale sama szuka karmy i rzadko choruje. Dobra na początek i do krzyżowania.',
    { Jajka: 2, Odporność: 5, 'Szuka karmy': 5 },
  ],
  hen: ['Leghorn', 'Dużo białych jaj, za to potrzebuje paszy i ciepłego kurnika zimą.', { Jajka: 5, Odporność: 2, 'Szuka karmy': 2 }],
  cow: ['Krowa czarno-biała', 'Rekordzistka mleka. Je najwięcej ze stada i źle znosi upał.', { Mleko: 5, Odporność: 2, Apetyt: 5 }],
  cowred: [
    'Polska czerwona',
    'Mniej mleka, ale tłustszego, idealnego na ser. Skrzyżuj z czarno-białą i sprawdź cielę.',
    { Mleko: 3, Odporność: 5, 'Ser z mleka': 5 },
  ],
  sheep: ['Wrzosówka', 'Pasie się na najgorszej trawie i nawozi blok, na którym stoi.', { Wełna: 3, Odporność: 5, Nawożenie: 4 }],
  goat: ['Koza karpacka', 'Jedyna radzi sobie w górach. Wejdzie wszędzie, także do sadu.', { Mleko: 3, Odporność: 5, 'Psuje płoty': 4 }],
  pig: ['Złotnicka pstra', 'Wyszukuje grzyby i trufle, a przy okazji spulchnia ziemię pod uprawę.', { Węch: 5, Odporność: 4, Apetyt: 4 }],
  duck: [
    'Kaczka biała',
    'Trzymana przy grządkach zjada ślimaki, więc szkodniki prawie znikają.',
    { Jajka: 3, Odporność: 4, 'Zjada szkodniki': 5 },
  ],
  wheat: [
    'Pszenica płaskurka',
    'Stara odmiana: skromny plon, ale rośnie na słabej ziemi i lubi suszę.',
    { Plon: 3, 'Na suszę': 5, Smak: 4 },
  ],
  green: [
    'Szklarnia do krzyżowania',
    'Dwie rośliny obok siebie dają nasiona z wymieszanymi cechami. Najlepsze zachowujesz i siejesz dalej.',
    { Pokolenie: 4, Stabilność: 3 },
  ],
  arm: [
    'Ramię pakujące',
    'Bierze skrzynkę z taśmy i układa na palecie. Kolejność ruchów ustawia gracz.',
    { Szybkość: 3, Udźwig: 2, Prąd: 3 },
  ],
  mill: ['Młyn elektryczny', 'Zboże wchodzi z jednej strony, mąka w skrzynkach wychodzi z drugiej.', { Szybkość: 4, Hałas: 3, Prąd: 4 }],
  drone: ['Dron z konewką', 'Podlewa grządki po kolei. Gdy zabraknie słońca, ląduje przy panelach.', { Zasięg: 3, Woda: 2, Prąd: 2 }],
  combine: [
    'Kombajn',
    'Prowadzi go Ola. Kosi pas szerokości dwóch kratek i zsypuje ziarno przy taśmie.',
    { Szybkość: 3, Zbiornik: 4, Paliwo: 4 },
  ],
  hive: ['Ule', 'Pszczoły zapylają wszystko w okolicy. Miód smakuje tym, co kwitnie obok.', { Miód: 4, Zapylanie: 5 }],
  shroom: [
    'Świetlik olbrzymi',
    'Rośnie tylko na bagnie i świeci nocą. Wyciąg z niego daje farby i lampy.',
    { Światło: 5, Wilgoć: 5, Wzrost: 1 },
  ],
  cactus: ['Opuncja', 'Nie trzeba jej podlewać. Owoce dojrzewają tylko w pełnym słońcu.', { Plon: 2, 'Na suszę': 5, Cena: 4 }],
  lavender: ['Lawenda', 'Zapach odstrasza szkodniki, a pszczoły robią z niej najdroższy miód.', { Plon: 3, 'Na suszę': 4, Zapach: 5 }],
  pumpkin: [
    'Dynia olbrzymia',
    'Zostaw jedną na krzaku, a urośnie na konkurs. Zostaw trzy, będą zwykłe.',
    { Plon: 3, Rozmiar: 5, Wzrost: 2 },
  ],
};

export class World {
  constructor(app, seed) {
    this.app = app;
    this.root = new THREE.Group();
    this.kit = new Kit(seed);
    this.r = rng(seed + 50);
    this.up = [];
    this.rects = [];
    this.obs = [];
    this.picks = [];
    this.tags = [];
    this.land = [];
    this.lamps = [];
    this.people = [];
    this.t = 0;
  }
  block(x, z, w = 8, d = 8, k = 1) {
    this.rects.push([x - w / 2 + 0.3, z - d / 2 + 0.3, x + w / 2 - 0.3, z + d / 2 - 0.3]);
    const l = { x, z, w, d, k };
    this.land.push(l);
    return l;
  }
  // bloki stykające się krawędzią mają nachodzić na siebie w siatce przejść
  join(x0, z0, x1, z1) {
    this.rects.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]);
  }
  done() {
    this.kit.build(this.root);
    this.kit = null;
    return this;
  }
  hit(x, z, r) {
    this.obs.push([x, z, r]);
  }
  pick(key, get, r = 30) {
    const [name, text, stats] = INFO[key];
    this.picks.push({ name, text, stats, get, r });
  }
  // chodzenie gałką po prostokątach (sceny-makiety)
  drive(vx, vz, dt) {
    const p = this.me,
      G = p.G,
      ok = (x, z) => this.rects.some((q) => x > q[0] - 0.15 && x < q[2] + 0.15 && z > q[1] - 0.15 && z < q[3] + 0.15);
    let v = Math.hypot(vx, vz);
    if (v < 0.05) return;
    p.way = [];
    const x = G.position.x + vx * dt,
      z = G.position.z + vz * dt;
    if (ok(x, G.position.z)) G.position.x = x;
    if (ok(G.position.x, z)) G.position.z = z;
    for (const [ox, oz, r] of this.obs) {
      const ex = G.position.x - ox,
        ez = G.position.z - oz,
        e = Math.hypot(ex, ez) || 0.01;
      if (e < r) {
        G.position.x = ox + (ex / e) * r;
        G.position.z = oz + (ez / e) * r;
      }
    }
    p.look = Math.atan2(vx, vz);
    p.v = v / 2.6;
  }
  near() {
    const q = this.me.G.position;
    let b = null,
      bd = 2.6;
    for (const p of this.picks) {
      const v = p.get(),
        d = Math.hypot(v.x - q.x, v.z - q.z);
      if (d < bd) {
        bd = d;
        b = p;
      }
    }
    return b;
  }
  update(dt) {
    this.t += dt;
    for (const f of this.up) f(dt, this.t);
    for (const p of this.people) p.tick(dt, this.t);
  }

  route(ax, az, bx, bz) {
    // przejście po blokach: BFS po zachodzących prostokątach
    const inR = (q, x, z) => x >= q[0] - 0.01 && x <= q[2] + 0.01 && z >= q[1] - 0.01 && z <= q[3] + 0.01,
      near = (x, z) => {
        let b = 0,
          bd = 1e9;
        this.rects.forEach((q, i) => {
          const d = Math.hypot(x - clamp(x, q[0], q[2]), z - clamp(z, q[1], q[3]));
          if (d < bd) {
            bd = d;
            b = i;
          }
        });
        return b;
      };
    const s = near(ax, az),
      e = near(bx, bz),
      prev = new Map([[s, -1]]),
      Q = [s];
    while (Q.length) {
      const c = Q.shift();
      if (c === e) break;
      this.rects.forEach((q, i) => {
        const a = this.rects[c];
        if (!prev.has(i) && Math.min(a[2], q[2]) - Math.max(a[0], q[0]) >= 0 && Math.min(a[3], q[3]) - Math.max(a[1], q[1]) >= 0) {
          prev.set(i, c);
          Q.push(i);
        }
      });
    }
    if (!prev.has(e)) return [];
    const chain = [];
    for (let c = e; c !== -1; c = prev.get(c)) chain.unshift(c);
    const E = this.rects[e];
    bx = clamp(bx, E[0], E[2]);
    bz = clamp(bz, E[1], E[3]);
    const out = [];
    let x = ax,
      z = az;
    for (let i = 1; i < chain.length; i++) {
      const a = this.rects[chain[i - 1]],
        b = this.rects[chain[i]],
        X0 = Math.max(a[0], b[0]),
        X1 = Math.min(a[2], b[2]),
        Z0 = Math.max(a[1], b[1]),
        Z1 = Math.min(a[3], b[3]);
      x = clamp(lerp(x, bx, 0.5), X0, X1);
      z = clamp(lerp(z, bz, 0.5), Z0, Z1);
      out.push([x, z]);
    }
    out.push([bx, bz]);
    return out;
  }
  person(id, x, z, o = {}) {
    const f = FRIENDS[id],
      G = K.person(f);
    G.position.set(x, 0, z);
    G.rotation.y = o.ry ?? 0.6;
    this.root.add(G);
    const p = { G, f, way: [], act: o.act || 0, idle: o.act || 0, cb: null, wait: 0, y: o.y ?? 1.42, held: null };
    if (o.can) {
      p.held = K.can();
      G.hold.add(p.held);
    }
    p.go = (tx, tz, cb) => {
      p.way = this.route(G.position.x, G.position.z, tx, tz);
      p.cb = cb || null;
      p.wait = 0;
      p.act = 0;
    };
    p.do = (act, time, cb) => {
      p.act = act;
      p.wait = time;
      p.cb = cb || null;
      p.way = [];
    };
    p.face = (tx, tz) => {
      p.look = Math.atan2(tx - G.position.x, tz - G.position.z);
    };
    p.tick = (dt, t) => {
      let v = p.v || 0;
      p.v = 0;
      if (p.way.length) {
        const [tx, tz] = p.way[0],
          dx = tx - G.position.x,
          dz = tz - G.position.z,
          d = Math.hypot(dx, dz),
          sp = 2.6;
        if (d < 0.09) p.way.shift();
        else {
          const m = Math.min(d, sp * dt);
          G.position.x += (dx / d) * m;
          G.position.z += (dz / d) * m;
          p.look = Math.atan2(dx, dz);
          v = 1;
        }
        for (const [ox, oz, r] of this.obs) {
          const ex = G.position.x - ox,
            ez = G.position.z - oz,
            e = Math.hypot(ex, ez) || 0.01;
          if (e < r) {
            const s = r - e,
              q = ex * dz - ez * dx > 0 ? 1 : -1;
            G.position.x += (ex / e) * s + (dz / d) * q * dt * 1.6;
            G.position.z += (ez / e) * s - (dx / d) * q * dt * 1.6;
            if (Math.hypot(tx - ox, tz - oz) < r && e < r + 0.1 && p.way.length === 1) p.way.length = 0;
          }
        }
        if (!p.way.length && p.cb) {
          const c = p.cb;
          p.cb = null;
          c();
        }
      } else if (p.wait > 0) {
        p.wait -= dt;
        if (p.wait <= 0) {
          p.act = p.idle;
          const c = p.cb;
          p.cb = null;
          c && c();
        }
      }
      if (p.look !== undefined) G.rotation.y = turnTo(G.rotation.y, p.look, dt * 10);
      G.pose(dt, v, v ? (p.held && p.idle === 2 ? 0 : 0) : p.act, t);
    };
    this.people.push(p);
    return p;
  }
  roam(kind, rect, x, z, s = 1, speed = 0.5) {
    const G = K.animal(kind);
    G.position.set(x, 0, z);
    G.scale.setScalar(s);
    G.rotation.y = R() * 6;
    this.root.add(G);
    let tx = x,
      tz = z,
      w = R() * 3,
      eat = R() < 0.6;
    const small = kind[0] === 'h' || kind === 'duck';
    if (small) speed *= 1.3;
    this.up.push((dt, t) => {
      let v = 0;
      if (w > 0) {
        w -= dt;
        if (w <= 0) {
          tx = lerp(rect[0], rect[2], R());
          tz = lerp(rect[1], rect[3], R());
        }
      } else {
        const dx = tx - G.position.x,
          dz = tz - G.position.z,
          d = Math.hypot(dx, dz);
        if (d < 0.08) {
          w = 1.5 + R() * 5;
          eat = R() < 0.7;
        } else {
          G.rotation.y = turnTo(G.rotation.y, Math.atan2(dx, dz), dt * 3.5);
          const m = Math.min(d, speed * dt);
          G.position.x += Math.sin(G.rotation.y) * m * 0.6 + (dx / d) * m * 0.4;
          G.position.z += Math.cos(G.rotation.y) * m * 0.6 + (dz / d) * m * 0.4;
          v = speed;
        }
      }
      G.pose(dt, v, !v && eat, t);
    });
    this.pick(kind, () => V3(G.position.x, 0.4, G.position.z));
    return G;
  }
  field(kind, pts, o = {}) {
    // pole: jedna siatka, wiele egzemplarzy
    const m = new THREE.InstancedMesh(K.crop(kind), M.leaf, pts.length),
      ob = new THREE.Object3D(),
      a = pts.map(([x, z]) => ({
        x: x + (this.r() - 0.5) * (o.j ?? 0.12),
        z: z + (this.r() - 0.5) * (o.j ?? 0.12),
        r: this.r() * 6,
        s: (o.s || 1) * (0.88 + this.r() * 0.24),
        g: o.g ? o.g(x, z) : 1,
      }));
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    this.root.add(m);
    const f = {
      a,
      apply() {
        a.forEach((p, i) => {
          ob.position.set(p.x, o.y || 0.06, p.z);
          ob.rotation.y = p.r;
          const g = clamp(p.g);
          ob.scale.set(p.s * lerp(0.35, 1, g), p.s * Math.max(0.03, g), p.s * lerp(0.35, 1, g));
          ob.updateMatrix();
          m.setMatrixAt(i, ob.matrix);
        });
        m.instanceMatrix.needsUpdate = true;
      },
    };
    f.apply();
    return f;
  }
  smoke(x, y, z, every = 0.32) {
    let a = 0;
    this.up.push((dt) => {
      a += dt;
      if (a > every) {
        a = 0;
        this.app.fx.add(x + (R() - 0.5) * 0.1, y, z + (R() - 0.5) * 0.1, 0.15 + R() * 0.12, 0.55, 0.08, '#f3f0ec', 2.6, 0.13, -0.05, 2.2);
      }
    });
  }
  gulls(n, x, z, r, y) {
    for (let i = 0; i < n; i++) {
      const g = K.gull(),
        o = R() * 6,
        q = r * (0.8 + R() * 0.4),
        h = y + R() * 1.5;
      this.root.add(g);
      this.up.push((dt, t) => {
        const a = t * 0.28 + o;
        g.position.set(x + Math.cos(a) * q, h + Math.sin(t + o) * 0.3, z + Math.sin(a) * q);
        g.rotation.y = -a;
        const f = Math.sin(t * 6 + o) * 0.45 * (Math.sin(t * 0.7 + o) > -0.2 ? 1 : 0.15);
        g.w[0].rotation.z = -f;
        g.w[1].rotation.z = f;
      });
    }
  }
  bees(x, z, r = 1.6, n = 9) {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 0.09), new THREE.MeshBasicMaterial({ color: '#f7c12e' }), n),
      o = new THREE.Object3D(),
      s = Array.from({ length: n }, () => [R() * 6, 0.7 + R(), R() * 6]);
    m.frustumCulled = false;
    this.root.add(m);
    this.up.push((dt, t) => {
      s.forEach(([a, k, b], i) => {
        o.position.set(x + Math.sin(t * k + a) * r, 0.75 + Math.sin(t * 2.3 * k + b) * 0.35, z + Math.cos(t * k * 1.3 + b) * r);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    });
  }
  sail(o, pts, T, ph = 0) {
    const b = K.boat(o);
    this.root.add(b);
    const c = new THREE.CatmullRomCurve3(
      pts.map(([x, z]) => V3(x, 0, z)),
      true,
    );
    this.up.push((dt, t) => {
      const u = (t / T + ph) % 1,
        p = c.getPointAt(u),
        q = c.getTangentAt(u);
      b.position.set(p.x, SEA - 0.16 + Math.sin(t * 1.3 + ph * 9) * 0.05, p.z);
      b.rotation.set(Math.sin(t * 1.1) * 0.04, Math.atan2(q.x, q.z), Math.sin(t * 0.9 + 1) * 0.05);
      if (R() < dt * 5)
        this.app.fx.add(
          p.x - q.x * 0.9,
          SEA + 0.03,
          p.z - q.z * 0.9,
          (R() - 0.5) * 0.3,
          0.1,
          (R() - 0.5) * 0.3,
          '#ffffff',
          0.9,
          0.12,
          0.2,
          0.8,
        );
    });
    return b;
  }
  ghost(x, z, name, price, o = {}) {
    // blok do kupienia: zarys w wodzie i cena
    const g = new Geo(3),
      L = 8,
      n = 9;
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const p = -L / 2 + 0.22 + (i * (L - 0.44)) / (n - 1);
        g.box(p, 0, (s * L) / 2 - s * 0.1, 0.5, 0.1, 0.16, '#ffffff', { ao: 0, j: 0 });
        g.box((s * L) / 2 - s * 0.1, 0, p, 0.16, 0.1, 0.5, '#ffffff', { ao: 0, j: 0 });
      }
    const G = new THREE.Group(),
      e = new THREE.Mesh(g.geometry(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 })),
      f = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6).rotateX(-Math.PI / 2), M.ghost);
    f.position.y = 0.04;
    G.add(e, f);
    G.position.set(x, SEA + 0.08, z);
    this.root.add(G);
    const q = { x, z, G, name, price, ...o };
    this.tags.push(q);
    this.up.push((dt, t) => {
      if (G.visible) {
        G.position.y = SEA + 0.1 + Math.sin(t * 1.6 + x) * 0.05;
      }
    });
    return q;
  }
}

/* ================= 2. MASZYNY ================= */
export function machines(app) {
  const w = new World(app, 21),
    k = w.kit;
  const cs = [
      [-8, -4, 'meadow'],
      [0, -4, 'heath'],
      [8, -4, 'meadow'],
      [-8, 4, 'heath'],
      [0, 4, 'meadow'],
      [8, 4, 'heath'],
    ],
    av = {
      '-8,-4': [[-3.6, -3.7, 3.8, 1.4]],
      '0,-4': [[-3.4, -3.6, 2.4, -0.2]],
      '8,-4': [[-3.4, -3.6, 3.4, 3.4]],
      '-8,4': [[-3.6, -2.2, 3.9, 2.6]],
      '0,4': [[-1.8, -3.4, 4, 3.4]],
      '8,4': [[-4, -3.4, 2.2, 3.4]],
    };
  for (const [x, z, b] of cs) {
    w.block(x, z);
    k.at(x, 0, z, 0, (k) => K.chunk(k, b, { avoid: av[x + ',' + z], tufts: 34 }));
  }
  w.join(-11.7, -0.5, 11.7, 0.5);
  w.join(-4.5, -7.7, -3.5, 7.7);
  w.join(3.5, -7.7, 4.5, 7.7);
  // zagroda i wiatrak
  K.cottage(k, -9.9, -5.4, 0, { roof: '#3f8f8f' });
  w.hit(-9.9, -5.4, 1.85);
  w.smoke(-9.3, 2.1, -5.9);
  const mill = K.windmill(k, -6.1, -5.7, 0.55, w.root, 1.12);
  w.hit(-6.1, -5.7, 1.7);
  w.up.push((dt) => (mill.rotation.z -= dt * 1.1));
  K.silo(k, -4.9, -2.7, 0.95);
  K.silo(k, -6.4, -2.4, 0.8);
  w.hit(-4.9, -2.7, 0.95);
  w.hit(-6.4, -2.4, 0.85);
  K.tree(k, -11.2, -2.6, 'round');
  w.hit(-11.2, -2.6, 0.5);
  K.bush(k, -8, -7.2, '#5aa548', '#e5342f');
  w.lamps.push(K.lantern(k, -8.1, -3.4));
  K.path(
    k,
    [...Array(11)].map((_, i) => [-10.5 + i * 0.82, -3.2 + Math.sin(i * 0.9) * 0.25 + i * 0.28]),
  );
  K.path(
    k,
    [...Array(17)].map((_, i) => [-1.6 + i * 0.8, 0.1 + Math.sin(i) * 0.12]),
  );
  // obora i krowy
  K.barn(k, -0.5, -6.1);
  w.hit(-0.5, -6.1, 2.4);
  K.fence(k, -3.5, -4.3, -2.8, -4.3);
  K.fence(k, 1.9, -4.3, 3.6, -4.3);
  K.fence(k, 3.6, -4.3, 3.6, -0.7);
  K.fence(k, 3.6, -0.7, -3.5, -0.7);
  K.fence(k, -3.5, -0.7, -3.5, -4.3);
  k.at(2.6, 0, -6.2, 0, ({ g }) => {
    for (const [x, y, z] of [
      [0, 0, 0],
      [0, 0, 0.75],
      [0, 0.62, 0.35],
    ]) {
      const q = new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(0.45 + x, y + 0.34, z);
      g.st.push(new THREE.Matrix4().multiplyMatrices(g.m, q));
      g.cyl(0, 0, 0, 0.36, 0.36, 0.9, '#e8c04f', 9);
      g.cyl(0, 0.28, 0, 0.375, 0.375, 0.06, '#c13560', 9);
      g.cyl(0, 0.58, 0, 0.375, 0.375, 0.06, '#c13560', 9);
      g.pop();
    }
  });
  k.at(-1.2, 0, -1.25, 0, ({ g, w }) => {
    g.box(0, 0, 0, 1.9, 0.34, 0.5, '#9d958f');
    g.box(0, 0.26, 0, 1.7, 0.1, 0.32, '#4fb6c4');
  });
  const pas = [-2.8, -3.7, 3, -1.9];
  for (const [q, x, z, s] of [
    ['cow', -2, -3],
    ['cowred', 0.4, -2.4],
    ['cow', 2.2, -3.2],
    ['cowred', 1.4, -2, 0.62],
  ])
    w.roam(q, pas, x, z, s || 1, 0.4);
  // szklarnia, panele, warzywnik z dronem
  K.greenhouse(k, 7.3, -6.0);
  w.hit(7.3, -6.0, 2.5);
  w.pick('green', () => V3(7.3, 1.2, -6), 44);
  for (const z of [-6.7, -5.1]) K.solar(k, 11, z, 0);
  w.hit(11, -6, 1.1);
  w.lamps.push(K.lantern(k, 9.7, -3.9));
  const gp = [],
    sun = [];
  for (let i = 0; i < 5; i++) {
    gp.push([5.6 + i * 0.85, -6.6]);
    sun.push([5.6 + i * 0.85, -5.4]);
  }
  w.field('tomato', gp, { y: 0.24, s: 1.15 });
  w.field('sun', sun, { y: 0.24, s: 0.85, j: 0.04 });
  const beds = [
      ['cabbage', -3.1],
      ['beet', -2.2],
      ['carrot', -1.3],
    ],
    bp = [];
  for (const [q, z] of beds) {
    K.soil(k, 8, z, 6.4, 0.74);
    const p = [];
    for (let i = 0; i < 13; i++) {
      p.push([5.1 + i * 0.485, z]);
      bp.push([5.1 + i * 0.485, z]);
    }
    w.field(q, p, { j: 0.06, s: q === 'cabbage' ? 1 : 1.1 });
  }
  // linia: taśma, młyn, ramię, paleta
  K.belt(k, -6.4, -3.3, 3);
  K.millbox(k, -7.25, 3);
  K.belt(k, -10.3, -8.1, 3);
  w.hit(-7.25, 3, 1.3);
  w.hit(-9.3, 3, 0.7);
  w.hit(-4.8, 3, 0.7);
  w.pick('mill', () => V3(-7.25, 1.1, 3), 38);
  const PAL = [-8.5, 5.9];
  k.at(PAL[0], 0, PAL[1], 0, ({ g }) => {
    for (const z of [-0.5, 0, 0.5]) g.box(0, 0, z, 1.45, 0.08, 0.16, '#875836');
    for (let i = 0; i < 6; i++) g.box(-0.6 + i * 0.24, 0.08, 0, 0.18, 0.06, 1.3, '#c99762');
  });
  w.hit(PAL[0], PAL[1], 1);
  for (const [x, z, f] of [
    [-11.3, 7.2, '#f6ecdd'],
    [-10.6, 7.3, '#f6ecdd'],
    [-5.6, 6.6, '#f2c84f'],
    [-4.9, 6.2, '#f2c84f'],
    [-5.3, 7.3, '#a9d977'],
  ])
    K.crate(k, x, 0, z, f, 1, w.r() - 0.5);
  K.barrel(k, -11.4, 1.0);
  K.barrel(k, -10.9, 0.7);
  K.jetty(k, -12, 5, -Math.PI / 2, 2.6);
  w.lamps.push(K.lantern(k, -11.4, 4.0), K.lantern(k, -3.2, 5.2));
  // pole zboża
  for (let i = 0; i < 12; i++) K.soil(k, 4.2, 1.18 + i * 0.52, 11.7, 0.5, '#8a5f3e');
  const wp = [];
  for (let x = -1.45; x < 10; x += 0.46) for (let z = 1.18; z < 7.1; z += 0.52) wp.push([x, z]);
  const wheat = w.field('wheat', wp, { j: 0.16, s: 1.08 });
  w.pick('wheat', () => V3(8.5, 0.5, 2), 40);
  w.done();
  // kombajn: cztery przejazdy w pętli
  const com = K.combine();
  com.scale.setScalar(1.02);
  w.root.add(com);
  const ola = w.person('ola', 0, 0, { act: 3, y: 1.3 });
  com.add(ola.G);
  ola.G.position.set(0, 0.92, 0.2);
  ola.G.scale.setScalar(0.82);
  ola.look = 0;
  w.pick('combine', () => V3(com.position.x, 0.9, com.position.z), 36);
  const way = [
    [-2.6, 2],
    [11, 2],
    [11, 4],
    [-2.6, 4],
    [-2.6, 6],
    [11, 6],
    [11, 4],
    [-2.6, 4],
  ];
  let wi = 1;
  com.position.set(1.2, 0, 2);
  com.rotation.y = Math.PI / 2;
  w.up.push((dt, t) => {
    const [tx, tz] = way[wi],
      dx = tx - com.position.x,
      dz = tz - com.position.z,
      d = Math.hypot(dx, dz),
      sp = 1.25;
    if (d < 0.12) wi = (wi + 1) % way.length;
    else {
      com.rotation.y = turnTo(com.rotation.y, Math.atan2(dx, dz), dt * 2.2);
      const al = Math.cos(com.rotation.y - Math.atan2(dx, dz)),
        m = Math.min(d, sp * dt * Math.max(0.12, al));
      com.position.x += (dx / d) * m;
      com.position.z += (dz / d) * m;
      com.drive(sp * dt);
    }
    com.position.y = Math.sin(t * 22) * 0.008;
    const fx = com.position.x + Math.sin(com.rotation.y) * 1.35,
      fz = com.position.z + Math.cos(com.rotation.y) * 1.35;
    let cut = 0;
    for (const p of wheat.a) {
      if (Math.abs(p.x - fx) < 0.45 && Math.abs(p.z - fz) < 1.02 && p.g > 0.3) {
        p.g = -0.12;
        cut++;
        if (R() < 0.5)
          app.fx.add(p.x, 0.4, p.z, -Math.sin(com.rotation.y) + (R() - 0.5), 1.4 + R(), (R() - 0.5) * 1.5, '#f2c84f', 0.8, 0.09, 4);
      } else if (p.g < 1) p.g += dt / 26;
    }
    wheat.apply();
    if (R() < dt * 7)
      app.fx.add(
        com.position.x - Math.sin(com.rotation.y) * 1 + 0.2,
        1.95,
        com.position.z - Math.cos(com.rotation.y),
        0,
        0.8,
        0,
        '#d8d2cb',
        1.1,
        0.1,
        -0.1,
        1.5,
      );
  });
  // taśma: snopki wchodzą, skrzynki wychodzą, ramię pakuje
  const mk = (fn, n) =>
    Array.from({ length: n }, () => {
      const q = new Kit(4);
      fn(q);
      const G = q.build(w.root);
      return G;
    });
  const sheaf = mk(
      (q) =>
        q.at(0, 0, 0, 0, ({ g }) => {
          g.box(0, 0, 0, 0.42, 0.17, 0.24, '#e0b445');
          g.box(0.24, -0.02, 0, 0.16, 0.22, 0.3, '#f2c84f');
          g.box(-0.02, -0.01, 0, 0.06, 0.2, 0.27, '#c13560');
        }),
      5,
    ),
    box = mk((q) => K.crate(q, 0, 0, 0, '#f6ecdd'), 10);
  const arm = K.arm();
  arm.position.set(-10.35, 0, 5.0);
  w.root.add(arm);
  w.hit(-10.35, 5, 0.8);
  w.pick('arm', () => V3(-10.35, 1.3, 5), 38);
  const T = 4.2,
    END = [-10.0, 3],
    TOP = 0.44,
    H = 0.42,
    base = [-10.35, 5.0],
    slot = (i) => [PAL[0] - 0.34 + (i % 2) * 0.68, 0.14 + ((i / 4) | 0) * 0.37, PAL[1] - 0.27 + (((i / 2) | 0) % 2) * 0.54],
    pol = ([x, y, z]) => ({ a: Math.atan2(-(z - base[1]), x - base[0]), r: Math.hypot(x - base[0], z - base[1]), y: y + H });
  let last = -1;
  w.up.push((dt, t) => {
    const c = Math.floor(t / T),
      u = t / T - c,
      n = c % 8;
    if (c !== last) {
      if (n === 0 && last >= 0)
        for (let i = 0; i < 8; i++) {
          const s = slot(i);
          app.fx.burst(s[0], s[1] + 0.2, s[2], 3, '#ffe9a8', 1, 0.08);
        }
      last = c;
    }
    sheaf.forEach((s, i) => {
      const q = (t * 0.5 + i * 0.62) % 3.1;
      s.position.set(-3.4 - q, TOP, 3);
    });
    const P = pol([END[0], TOP, END[1]]),
      S = slot(n),
      Q = pol(S),
      up = 0.75;
    let a, r, y;
    const seg = (A, B) => smooth((u - A) / (B - A));
    if (u < 0.1) {
      a = P.a;
      r = P.r;
      y = P.y + up * (1 - seg(0, 0.1));
    } else if (u < 0.2) {
      a = P.a;
      r = P.r;
      y = P.y + up * seg(0.1, 0.2);
    } else if (u < 0.48) {
      const e = seg(0.2, 0.48);
      a = turnTo(P.a, Q.a, e);
      r = lerp(P.r, Q.r, e);
      y = lerp(P.y, Q.y, e) + up;
    } else if (u < 0.6) {
      a = Q.a;
      r = Q.r;
      y = Q.y + up * (1 - seg(0.48, 0.6));
    } else if (u < 0.7) {
      a = Q.a;
      r = Q.r;
      y = Q.y + up * seg(0.6, 0.7);
    } else {
      const e = seg(0.7, 1);
      a = turnTo(Q.a, P.a, e);
      r = lerp(Q.r, P.r, e);
      y = lerp(Q.y, P.y, e) + up;
    }
    arm.reach(a, r, y);
    for (let i = 0; i < 8; i++) {
      const b = box[i],
        s = slot(i);
      b.visible = i < n || (i === n && u >= 0.6);
      b.position.set(...s);
      b.rotation.y = 0;
    }
    const h = box[8];
    h.visible = u < 0.6;
    h.position.set(u < 0.1 ? END[0] : base[0] + Math.cos(a) * r, u < 0.1 ? TOP : y - H, u < 0.1 ? END[1] : base[1] - Math.sin(a) * r);
    h.rotation.y = u < 0.1 ? 0 : lerp(0, a - P.a, 0) + (a - P.a) * (1 - seg(0.2, 0.48));
    const f = box[9];
    f.visible = u > 0.15;
    f.position.set(lerp(-7.9, END[0], smooth((u - 0.15) / 0.85)), TOP, 3);
  });
  w.smoke(-6.7, 2.5, 2.65, 0.5);
  // dron
  const dr = K.drone();
  w.root.add(dr);
  w.pick('drone', () => dr.position.clone(), 36);
  let di = 0,
    dw = 0;
  dr.position.set(6, 1.7, -2.2);
  w.up.push((dt, t) => {
    const p = bp[(di * 5) % bp.length],
      dx = p[0] - dr.position.x,
      dz = p[1] - dr.position.z,
      d = Math.hypot(dx, dz);
    dr.rot.forEach((q, i) => (q.rotation.y += dt * (i % 2 ? 31 : -31)));
    if (d > 0.06) {
      const m = Math.min(d, dt * 1.5);
      dr.position.x += (dx / d) * m;
      dr.position.z += (dz / d) * m;
      dr.rotation.x = lerp(dr.rotation.x, dz * 0.12, dt * 4);
      dr.rotation.z = lerp(dr.rotation.z, -dx * 0.08, dt * 4);
    } else {
      dw += dt;
      if (R() < dt * 40)
        app.fx.add(
          dr.position.x + (R() - 0.5) * 0.25,
          dr.position.y - 0.35,
          dr.position.z + (R() - 0.5) * 0.25,
          0,
          -0.5,
          0,
          '#8fd8ee',
          0.7,
          0.07,
          4,
        );
      if (dw > 1.1) {
        dw = 0;
        di++;
      }
    }
    dr.position.y = 1.75 + Math.sin(t * 2) * 0.07;
  });
  // ekipa
  w.me = w.person('me', 2.6, 0.1, { ry: 0.4 });
  const kuba = w.person('kuba', 5, -3.8, { can: 1 });
  const kq = () => {
    const x = 5 + R() * 6;
    kuba.go(x, -3.85, () => {
      kuba.face(x, -3);
      kuba.do(2, 2.2, kq);
    });
  };
  kq();
  const mg = w.person('magda', -7.2, 6.6),
    mq = () =>
      mg.go(-5.3, 5.9, () => {
        mg.face(-5.3, 7);
        mg.do(1, 1.2, () =>
          mg.go(-7.0, 6.1, () => {
            mg.face(-8.4, 5.9);
            mg.do(1, 1.6, mq);
          }),
        );
      });
  mq();
  w.sail(
    { cargo: ['#f6ecdd', '#f2c84f'], c: '#c13560' },
    [
      [-14.6, 5.2],
      [-16, 10],
      [-22, 14],
      [-26, 6],
      [-19, 1],
    ],
    46,
    0.02,
  );
  w.gulls(3, -6, 4, 12, 6);
  w.obs.forEach((o) => (o[2] += 0.05));
  const g = w.ghost(0, 12.2, 'Następny: port i chłodnia', 900);
  g.buy = () => app.info({ name: 'Port i chłodnia', text: 'To makieta do oglądania. Wyspy dokupujesz w trybie Gra.' });
  return Object.assign(w, {
    view: { x: -0.4, z: 0.3, w: 29, h: 21, crop: 0.74 },
    hour: 'day',
    say: 'Kombajn kosi, taśma wozi zboże do młyna, ramię pakuje mąkę, dron podlewa. Dotknij maszyny, żeby ją poznać.',
    coins: 1840,
  });
}

/* ================= 3. ARCHIPELAG ================= */
export function islands(app) {
  const w = new World(app, 33),
    k = w.kit,
    isl = (x, z, bio, o, fn) => {
      w.block(x, z);
      k.at(x, 0, z, 0, (q) => {
        K.chunk(q, bio, o);
        fn && fn(q);
      });
    };
  // wyspa główna
  isl(-4, -4, 'autumn', { tufts: 44 }, (k) => {
    [
      [-2.6, -2.5, 'red'],
      [0, -2.6, 'gold'],
      [2.6, -2.7, 'red'],
      [-2.6, 0.1, 'gold'],
      [0.2, 0.3, 'red'],
      [-2.4, 2.6, 'gold'],
    ].forEach(([x, z, t]) => {
      K.tree(k, x, z, t, 1.05);
      w.hit(x - 4, z - 4, 0.5);
    });
    K.crate(k, 2.4, 0, 0.6, '#d92f3a', 1, 0.3);
    K.crate(k, 2.9, 0, 1.2, '#f2b92c', 1, -0.3);
  });
  isl(4, -4, 'heath', { avoid: [[-3.6, -3.8, 3.6, 0.5]], tufts: 34 }, (k) => {
    K.cottage(k, -1.7, -1.9);
    K.tree(k, 0.9, -3, 'gold', 0.9);
    K.bush(k, -3.4, 0.2, '#b8a23c', '#c13560');
    K.path(
      k,
      [...Array(9)].map((_, i) => [-2.3 + i * 0.35, 0.0 + i * 0.5]),
    );
  });
  w.hit(2.3, -5.9, 1.85);
  w.smoke(2.9, 2.1, -6.4);
  const lh = K.lighthouse(k, 6.3, -6.2, w.root);
  w.hit(6.3, -6.2, 1.4);
  isl(-4, 4, 'autumn', { avoid: [[-3.7, -3.4, 3.6, 3.6]], tufts: 26 }, (k) => {
    for (let i = 0; i < 4; i++) K.soil(k, 0, -2.4 + i * 1.55, 6.8, 1.0);
    K.fence(k, -3.7, 3.75, 3.7, 3.75);
    K.fence(k, -3.75, -0.4, -3.75, 3.7);
  });
  isl(4, 4, 'heath', { avoid: [[-3.6, -3.6, 3.6, 3.6]], tufts: 20 }, (k) => {
    const pv = [];
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) if (Math.hypot(i - 3.5, j - 3.5) < 4.2) pv.push([-2.9 + i * 0.83, -2.9 + j * 0.83]);
    K.path(k, pv, '#cfc6ba');
    K.stall(k, -1.9, -2.6, 0, '#c13560', ['#f07a24', '#a9d977', '#e5342f']);
    K.stall(k, 1.5, -2.7, 0, '#3f8f8f', ['#f7cf3e', '#8b62d6', '#f2c84f']);
    K.stall(k, -3.1, 1.2, Math.PI / 2, '#f2b92c', ['#fff7ea', '#d92f3a', '#ee7d22']);
    k.at(0.4, 0, 0.5, 0, ({ g, w }) => {
      for (let i = 0; i < 8; i++) g.box(Math.cos(i * 0.785) * 0.5, 0, Math.sin(i * 0.785) * 0.5, 0.24, 0.17, 0.24, '#8b8480', { ry: i });
      for (let i = 0; i < 3; i++) g.box(0, 0.05, 0, 0.7, 0.11, 0.13, '#6b4630', { ry: i * 1.05 });
      w.cyl(0, 0.14, 0, 0.25, 0.02, 0.55, '#ff9a3c', 6);
      w.cyl(0.05, 0.12, 0.05, 0.14, 0.01, 0.36, '#ffe08a', 5);
    });
    for (const [x, z, r] of [
      [0.4, 1.95, 0],
      [1.9, 0.5, Math.PI / 2],
    ])
      k.at(x, 0, z, r, ({ g }) => g.box(0, 0, 0, 1.6, 0.24, 0.34, '#875836', { ch: 0.07 }));
  });
  w.join(-7.7, -0.5, 7.7, 0.5);
  w.join(-0.5, -7.7, 0.5, 7.7);
  w.hit(4.4, 4.5, 0.75);
  w.hit(2.1, 1.4, 1.05);
  w.hit(5.5, 1.3, 1.05);
  w.hit(0.9, 5.2, 1.05);
  w.lamps.push([4.4, 0.8, 4.5], K.lantern(k, 7.2, 1.2, 1.6), K.lantern(k, 0.4, 7.3, 1.6));
  K.lantern(k, 0.3, 1.0, 1.6);
  K.lantern(k, 7.2, 7.2, 1.6);
  K.lantern(k, -7.3, 0.2);
  K.lantern(k, 0.5, -3.3);
  const string = (x0, z0, x1, z1) => {
    const n = 11;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        y = 1.75 - Math.sin(t * Math.PI) * 0.42,
        x = lerp(x0, x1, t),
        z = lerp(z0, z1, t);
      k.g.box(x, y, z, 0.32, 0.02, 0.02, '#4b4642', { ch: 0, ry: -Math.atan2(z1 - z0, x1 - x0) });
      if (i % 2) k.w.box(x, y - 0.13, z, 0.11, 0.13, 0.11, ['#ffd27a', '#ff9f8a', '#a8ecdf'][(i >> 1) % 3], { j: 0 });
    }
  };
  string(0.3, 1.0, 7.2, 1.2);
  string(7.2, 1.2, 7.2, 7.2);
  string(0.4, 7.3, 7.2, 7.2);
  const pp = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) pp.push([-7 + j, 1.6 + i * 1.55]);
  w.field('pumpkin', pp, { j: 0.2, s: 1.15 });
  w.pick('pumpkin', () => V3(-4, 0.3, 4.6), 46);
  // góry
  isl(-15, -4, 'snow', { avoid: [[-4, -4, 2, 0.6]], tufts: 10 }, (k) => {
    const { g } = k;
    const hill = (x, y, z, W, H, D) => {
      g.box(x, y, z, W, H - 0.3, D, '#7f8087', { ch: 0.1, ao: 0.3 });
      g.box(x, y + H - 0.3, z, W + 0.12, 0.32, D + 0.12, '#f7fbff', { ch: 0.1 });
      for (let i = 0; i < 5; i++)
        g.box(x - W / 2 + (i + 0.5) * (W / 5), y + H - 0.5 - k.r() * 0.2, z + D / 2 + 0.03, W / 6, 0.4, 0.1, '#f7fbff');
    };
    hill(-1.6, 0, -2.1, 4.6, 1.5, 3.6);
    hill(-2.4, 1.5, -2.7, 2.9, 1.4, 2.3);
    hill(-2.8, 2.9, -3.1, 1.5, 1.0, 1.3);
    g.box(0.15, 0.02, -0.28, 0.8, 1.5, 0.08, '#8fdcf0');
    g.box(0.15, 1.5, -0.8, 0.8, 0.04, 1.1, '#8fdcf0');
    K.pond(k, 0.2, 0.7, 1.5, 1.4, '#8fdcf0');
    for (const [x, z, s] of [
      [2.9, -2.9, 1.15],
      [1.7, -3.2, 0.9],
      [3, -0.4, 0.85],
      [-3.1, 2.8, 1],
      [-3.2, 1.0, 0.75],
    ])
      K.tree(k, x, z, 'pinesnow', s);
    k.at(0.0, 1.5, -2.6, 0, (k) => K.tree(k, 0, 0, 'pinesnow', 0.8));
    K.fence(k, -1.5, 3.6, 3.6, 3.6);
    K.rock(k, 1.6, 0.3, 0.8, '#8a8c94');
  });
  w.hit(-17, -6, 2.6);
  w.hit(-14.8, -3.3, 1.1);
  for (const [x, z, s] of [
    [-14, -1.4, 1],
    [-15.6, -0.8, 1],
    [-12.6, -2, 0.65],
  ])
    w.roam('goat', [-17, -2.2, -12, -0.7], x, z, s);
  // lawenda i pasieka
  isl(-4, -15, 'heath', { avoid: [[-3.7, -3.6, 3.7, 1.7]], tufts: 26 }, (k) => {
    for (let i = 0; i < 5; i++) K.soil(k, 0, -3 + i, 7, 0.6, '#8a6750');
    K.hive(k, 2.6, 2.6);
    K.hive(k, 1.6, 2.8, '#7fc4c0');
    K.hive(k, 3.4, 2.2, '#e8709a');
    K.tree(k, -3, 2.9, 'pink', 0.95);
    K.bush(k, -1.6, 3.2, '#7da36c', '#c7a4ea');
  });
  const lv = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 12; j++) lv.push([-7.2 + j * 0.58, -18 + i]);
  w.field('lavender', lv, { j: 0.08, s: 1.1 });
  w.bees(-1.6, -12.4, 1.8, 12);
  w.pick('lavender', () => V3(-4, 0.4, -16), 46);
  w.pick('hive', () => V3(-1.4, 0.6, -12.4));
  w.lamps.push(K.lantern(k, -5.0, -11.6));
  // pustynia
  isl(15, 3, 'sand', { avoid: [[-1.4, -2.8, 3.4, 1.4]], tufts: 10 }, (k) => {
    K.pond(k, 1.0, -0.8, 3, 2.4, '#46c6c0');
    for (const [x, z, s] of [
      [-2.4, -2.8, 1.15],
      [-0.6, -3.2, 0.85],
      [-3.1, 2.6, 0.95],
      [-1.0, 2.7, 1.1],
      [0.9, 3.1, 0.75],
      [2.8, 2.2, 1],
    ]) {
      K.cactus(k, x, z, s);
    }
    K.tree(k, 2.9, -2.6, 'palm', 1);
    K.tree(k, -0.9, -0.2, 'palm', 0.85);
    K.solar(k, -2.8, 0.7, 0.2);
    K.rock(k, 3.3, 0.9, 0.9, '#c98a5a');
    K.rock(k, -3.3, -1.2, 0.7, '#c98a5a');
  });
  w.hit(16, 2.2, 1.7);
  w.pick('cactus', () => V3(14, 0.8, 5.7), 40);
  w.hit(14, 5.7, 0.5);
  w.hit(12.6, 0.2, 0.5);
  w.hit(12.2, 3.7, 0.8);
  // bagno
  isl(3, 15, 'swamp', { avoid: [[-1.8, -1.4, 2.6, 1.8]], tufts: 44 }, (k) => {
    K.pond(k, 0.5, 0.2, 3.4, 2.4, '#3f8f86');
    for (const [x, z, s, c] of [
      [-2.6, -2.5, 1.5],
      [-0.8, -3.1, 0.85, '#c13560'],
      [3.0, -2.5, 1.2, '#c13560'],
      [-3.0, 0.6, 0.9],
      [-2.2, 2.7, 1.25, '#c13560'],
      [1.9, 2.9, 1.0],
      [3.3, 0.9, 0.7, '#5b7bd6'],
      [0.1, 2.9, 0.55, '#5b7bd6'],
    ])
      K.shroom(k, x, z, s, c || '#8e5bd0');
    K.rock(k, 3.2, 2.6, 0.8, '#6c6a74');
  });
  w.hit(3.5, 15.2, 1.8);
  w.pick('shroom', () => V3(0.4, 1.5, 12.5), 44);
  w.hit(0.4, 12.5, 0.6);
  w.roam('duck', [2.4, 14.6, 4.6, 15.8], 3, 15, 1.1);
  for (const b of [
    [-11.2, -4, -7.8, -4],
    [-4, -11.2, -4, -7.8],
    [7.8, 3, 11.2, 3],
    [3, 7.8, 3, 11.2],
  ]) {
    K.bridge(k, ...b);
    b[0] === b[2] ? w.join(b[0] - 0.4, b[1] - 0.6, b[0] + 0.4, b[3] + 0.6) : w.join(b[0] - 0.6, b[1] - 0.4, b[2] + 0.6, b[1] + 0.4);
  }
  K.jetty(k, -8, 5.6, -Math.PI / 2, 2.4);
  w.done();
  w.up.push((dt, t) => {
    const on = clamp((app.hour.lamp || 0) / 12);
    lh.L.rotation.y = t * 0.5;
    lh.mat.opacity = on * on * 0.15;
    if (R() < dt * 9 && app.hour.lamp > 2)
      app.fx.add(
        4.4 + (R() - 0.5) * 0.2,
        0.5,
        4.5 + (R() - 0.5) * 0.2,
        (R() - 0.5) * 0.3,
        1.1,
        (R() - 0.5) * 0.3,
        '#ffb04a',
        1.1,
        0.06,
        -0.3,
      );
  });
  w.me = w.person('me', 2.6, 3.4, { ry: 0.9 });
  const ku = w.person('kuba', 4.4, 5.85, { act: 3, y: 1.25 });
  ku.G.position.y = -0.1;
  ku.look = Math.PI;
  const ol = w.person('ola', 5.85, 4.5, { act: 3, y: 1.55 });
  ol.G.position.y = -0.1;
  ol.look = -Math.PI / 2;
  const mg = w.person('magda', -12, -3.9),
    S = [
      [-13, -1.2],
      [-3, -4.3],
      [-3.6, -12.2],
      [1.8, 2.6],
    ];
  let mi = 0;
  const mq = () => mg.go(...S[mi++ % S.length], () => mg.do(1, 2.4, mq));
  mg.do(0, 1.5, mq);
  w.sail(
    { cargo: ['#ee7d22', '#d92f3a'], c: '#c13560' },
    [
      [-10.8, 5.8],
      [-11.5, 11],
      [-7, 16],
      [-13, 20],
      [-21, 14],
      [-20, 5],
    ],
    60,
    0.03,
  );
  w.sail(
    { sail: 1 },
    [
      [10, -10],
      [17, -8],
      [21, -14],
      [13, -20],
      [7, -16],
    ],
    55,
    0.2,
  );
  const ba = K.balloon();
  w.root.add(ba);
  w.up.push((dt, t) => {
    ba.position.set(11.5 + Math.sin(t * 0.13) * 2.5, 3.6 + Math.sin(t * 0.5) * 0.35, -9.5 + Math.cos(t * 0.11) * 2);
    ba.rotation.y = t * 0.08;
  });
  w.gulls(4, 0, 0, 15, 6);
  const g = w.ghost(13.4, 13.4, 'Wyspa wulkaniczna', 2400);
  g.buy = () =>
    app.info({
      name: 'Wyspa wulkaniczna',
      text: 'Najżyźniejsza ziemia w grze, ale co kilka dni sypie popiołem. W tej scenie tylko do obejrzenia.',
    });
  return Object.assign(w, {
    view: { x: 0, z: 0, w: 33, h: 30, crop: 0.8, turn: 1 },
    hour: 'dusk',
    say: 'Późna gra: inny klimat to inne rośliny i zwierzęta. Wyspy łączą mosty i łodzie, a w środku jest targ.',
    coins: 12460,
  });
}
