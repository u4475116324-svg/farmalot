// World: podstawa sceny z ziemią, ludźmi i ruchem po trasach. Klasa Game dokłada do niej całą grę.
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
