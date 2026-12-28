// Świat gry. Gospodarz (albo gra solo) liczy wszystko; goście wysyłają polecenia i dostają wyniki.
import * as THREE from 'three';
import * as K from '../grafika/models.js';
import { Kit, M, U, MASK, mask, roadGeo, clamp, lerp, smooth, turnTo, rng, instDepth, putY } from '../grafika/engine.js';
import { World } from '../grafika/scenes.js';
import { PARTS, Batch, flushParts } from '../dane/parts.js';
import { N, CROPS, BUILDS, LANDS, KINDS } from '../dane/data.js';
import * as BL from '../grafika/buildings.js';
import { Farm } from './farm.js';
import { Shelter } from './shelter.js';
import { Wild, XB } from './wild.js';
import { GROW, TEMPO, DAY } from './time.js';
import { Throwing } from './rzut.js';
import { Storage } from './magazyn.js';
import { Leading } from './lina.js';
import { Exams } from './badania.js';
import { Crashes } from './potracenia.js';
import { Pasture } from './pastwisko.js';
import { Loads } from './ladunki.js';
import { Silos } from './silos.js';
import { Bumps } from './zderzenia.js';
import { Sacks } from './worki.js';
import { Felling } from './drzewa.js';
import { Trails } from './slady.js';
import { Paths } from './sciezki.js';
import { Auto } from './auto.js';
import { Piles } from './stosy.js';
import { Stores } from './skladowanie.js';
import { Soil } from './grunt.js';
import { Raze, under } from './burzenie.js';
import { Moves } from './czynnosci.js';
import { Grid, LOWV, EL } from './instalacje.js';
import { Cooking } from './przetwory.js';
import { Ground } from './teren.js';
import { Levels, lvl, cond, perk, upNeed } from './poziomy.js';
import { VEH, BOX } from '../grafika/vehicles.js';
import { flushFauna } from '../grafika/fauna.js';
import { plant, tintable, MP } from '../genetyka/plants.js';
import { Dock } from './dock.js';
import { R, key, un, FL, H, DIR, SPOTS, nat, HOUSE, PEN } from './wspolne.js';
import { fresh, readSave } from './zapis.js';
import { Commands } from './polecenia.js';
import { Machines } from './mechanizmy.js';
import { Animals } from './zwierzeta.js';
import { Player } from './gracz.js';
import { Building } from './budowanie.js';
import { Quests } from './zadania.js';
import { Saving } from './zapis.js';
import { _t } from '../jezyk/t.js';

const NIL = [];
export class Game extends World {
  constructor(app, opt = {}) {
    super(app, 11);
    flushParts();
    BL.flushBuildings();
    flushFauna();
    this.isGame = true;
    this.auth = !opt.guest;
    this.myId = opt.id || 'me';
    const s = opt.s || (opt.reset || app.srv ? null : readSave());
    this.s = s || fresh();
    this.st = this.s.st;
    if (this.auth && this.s.tp !== TEMPO) {
      this.s.tm = (this.s.tm || 0) * (TEMPO / (this.s.tp || 1)); // starsze zapisy miały krótszą dobę, data zostaje ta sama
      this.s.tp = TEMPO;
    }
    this.C = new Map();
    this.own = new Map();
    this.R0 = [];
    this.wet = [];
    this.sale = new Set();
    this.live = new Set();
    this.B = {};
    this.cropB = {};
    this.AV = new Map();
    this.BV = new Map();
    this.O = new Map();
    this.pals = new Map();
    this.dirty = true;
    this.cropT = 0;
    this.cropN = 0;
    this.build = false;
    this.rot = 0;
    this.sel = null;
    this.seed = 'carrot';
    this.can = 0;
    this.job = null;
    this.hold = 0;
    this.pend = new Map();
    this.prog = 0;
    this.dc = new Set();
    this.ch = {};
    this.out = [];
    const neu = !this.s.cells;
    this.s.bld ||= [];
    this.s.ani ||= [];
    this.s.items ||= [];
    this.s.veh ||= [];
    this.s.bags ||= [];
    this.s.gq ||= {};
    this.s.cert ||= {};
    this.dx = new Map();
    this.fk = 'hay';
    for (const a of this.s.ani) this.unpackAni(a);
    this.pens = [];
    this.penAt = new Map();
    this.penT = 0;
    this.mood = 0;
    this.jy = this.jv = this.gy = this.fy = 0;
    this.vs = 0;
    this.vr = 0;
    this.addLand({ id: 'home', x: 0, z: 0 }, neu);
    for (const L of LANDS) if (this.s.own.includes(L.id)) this.addLand(L, neu);
    this.initTrails();
    this.layGround();
    if (!neu) for (const [x, z, p] of this.s.cells) this.C.set(key(x, z), { ...p });
    else if (!this.s.dz) this.plan();
    for (const a of this.s.ani) this.fixAni(a);
    this.dockInit(this.s);
    this.initNet();
    this.walls();
    this.s.ex ||= null;
    this.initMe(opt);
    if (this.auth && this.s.dz) this.gift();
    this.initShip();
    this.initUi();
    this.syncPals();
    if (this.s.ex) this.buildEx(0);
    this.view = { x: 0, z: 0, w: 16.5, h: 17, follow: 1 };
    this.hour = 'day';
    this.rebuild();
    if (this.s.from2) {
      delete this.s.from2;
      this.note = _t('Zapis z wersji 0.2 przeniesiony. Klocki zamieniły się w drewno i kamień na budowę.');
    }
  }
  /* ================= teren ================= */
  isLand(cx, cz) {
    if (cx > XB) return this.xl ? this.xl.get(key(cx, cz)) : undefined;
    if (cx >= 16 && cx <= 19 && cz >= -5 && cz <= 4) return 'quay';
    return this.own.get(key(FL((cx + H) / N), FL((cz + H) / N)));
  }
  addLand(L, neu, rise) {
    const G = new THREE.Group();
    G.position.set(L.x, 0, L.z);
    this.root.add(G);
    const k = new Kit(40 + L.x + L.z * 2),
      gk = new Kit(41 + L.x + L.z * 2),
      r = rng(77 + L.x * 3 + L.z),
      nt = [];
    this.own.set(key(L.x / N, L.z / N), L.id);
    const bio = this.landType(L.id);
    const l = this.block(L.x, L.z, N, N, rise ? 0 : 1);
    const st = (x0, z0, x1, z1) => this.R0.push([L.x + x0, L.z + z0, L.x + x1, L.z + z1, 0]),
      busy = new Set(),
      keep = [];
    const put = (t, x, z, o = {}) => {
        nt.push([L.x + x, L.z + z, { t, r: (r() * 4) | 0, ...o }]);
        busy.add(key(x, z));
      },
      area = (a, b, c, d) => keep.push([a, b, c, d]);
    const spread = (n, gap, fn, ok) => {
      for (let i = 0, g = 0; i < n && g < 2500; g++) {
        const x = FL(r() * N) - H,
          z = FL(r() * N) - H;
        let c = keep.some((q) => x >= q[0] - 1 && x <= q[2] && z >= q[1] - 1 && z <= q[3]) || (ok && !ok(x, z));
        for (let a = -gap; a <= gap && !c; a++) for (let b = -gap; b <= gap; b++) if (busy.has(key(x + a, z + b))) c = 1;
        if (c) continue;
        fn(x, z);
        i++;
      }
    };
    const ani = (kind, x, z, o = {}) => {
      if (neu) this.s.ani.push(this.fixAni({ i: this.s.nid++, k: kind, x: L.x + x, z: L.z + z, r: r() * 6, T: 0, wild: 1, L: L.id, ...o }));
    };
    if (L.id === 'home') {
      // nowsze wyspy zaczynają dziko: tylko port, tablica i Skup; starsze mają dom, studnię i zagrodę
      const wild = this.s.dz;
      area(9, -10, 16, 10);
      if (!wild) {
        area(-13, -15, -4, -5);
        area(-13, 3, -4, 11);
        area(-3, -3, 5, 6);
        area(-3, -8, 0, -4);
      }
      this.setGround(L, G, 'meadow', {
        tufts: 420,
        avoid: wild
          ? [[10, -9, 16, 9]]
          : [
              [-12.6, -14.6, -4.6, -7],
              [-3, -1, 3, 4],
              [10, -9, 16, 9],
            ],
      });
      if (!wild) {
        K.well(k, -1.5, -6.5);
        st(-2.1, -7.1, -0.9, -5.9);
        this.wet.push([-1.5, -6.5, 0.9]);
      }
      K.board(k, 13, -7.5);
      st(12, -7.8, 14, -7.2);
      this.board0 = [13, -7.5];
      k.at(13, 0, 7.5, 0, (k) => K.stall(k, 0, 0, 0, '#c13560', ['#f07a24', '#a9d977', '#e5342f']), 1.2);
      st(11.8, 7, 14.2, 8);
      this.sale0 = [13, 7.5];
      for (const x of [12, 13]) for (const z of [7]) this.sale.add(key(x, z));
      K.quay(k, 16, -5, 20, 5);
      const P = [];
      for (let i = 0; i < 26; i++) P.push([-8.3 + i * 0.86, -6.9 + Math.sin(i * 0.5) * 0.4 + i * 0.27]);
      if (!wild) K.path(k, P);
      K.path(
        k,
        [...Array(16)].map((_, i) => [14 + Math.sin(i) * 0.15, -6.4 + i * 0.86]),
      );
      this.land.push({ x: 18, z: 0, w: 4, d: 10, k: 1 });
      this.lamps0 = [K.lantern(k, 15.4, -5.6), K.lantern(k, 15.4, 5.6)];
      if (!wild) this.lamps0.unshift(K.lantern(k, -5.3, -7.3));
      put('t_apple', -14, -3);
      put('t_apple', 3, -13);
      put('t_apple', 6, -12);
      spread(
        wild ? 46 : 20,
        1,
        (x, z) => put('t_' + ['round', 'pine', 'birch', 'round'][FL(r() * 4)], x, z),
        (x, z) => (wild ? x < 6 || Math.abs(z) > 9 : Math.abs(x) > 8 || Math.abs(z) > 9),
      );
      spread(
        wild ? 18 : 7,
        1,
        (x, z) => put('rock', x, z),
        (x, z) => (wild ? x < 7 || Math.abs(z) > 9 : Math.abs(x) > 7 || Math.abs(z) > 8),
      );
      if (!wild) {
        const T = { T: 0.7, wild: 0 };
        ani('hen2', -9, 7, T);
        ani('hen', -8, 8.4, T);
        ani('hen2', 4.5, 8.5, { T: 0.35, wild: 0, esc: 1 });
      }
    } else if (bio === 'meadow') {
      area(-13, 3, -4, 12);
      area(6, 6, 11, 11);
      this.setGround(L, G, 'meadow', { tufts: 620 });
      K.pond(k, -8, 7.5, 7, 6);
      st(-11.3, 4.7, -4.7, 10.3);
      this.wet.push([L.x - 8, L.z + 7.5, 4.4]);
      for (const [x, z] of [
        [8, 8],
        [10.2, 9.4],
      ]) {
        k.at(x, 0, z, x, ({ g }) => {
          g.cyl(0, 0, 0, 0.75, 0.85, 0.5, '#e8c04f', 9);
          g.cyl(0, 0.48, 0, 0.85, 0.15, 0.75, '#f0cc60', 9);
          g.box(0, 1.0, 0, 0.07, 0.6, 0.07, K.DWOOD);
        });
        st(x - 0.75, z - 0.75, x + 0.75, z + 0.75);
      }
      spread(22, 1, (x, z) => put('t_birch', x, z));
      for (const [q, x, z] of [
        ['cowred', 4, -4],
        ['cow', 8, -7],
        ['sheep', -4, -6],
        ['sheep', -6, -4],
        ['sheep', -2, -9],
        ['sheep', 2, 2],
      ])
        ani(q, x, z);
    } else if (bio === 'forest') {
      area(-4, -4, 4, 4);
      this.setGround(L, G, 'forest', { tufts: 320 });
      spread(
        105,
        1,
        (x, z) => put('t_' + ['pine', 'pine', 'round', 'birch'][FL(r() * 4)], x, z),
        (x, z) => x < 12 || Math.abs(z) > 5,
      );
      spread(6, 1, (x, z) => put('rock', x, z));
      for (let i = 0; i < 40; i++) {
        const x = (r() - 0.5) * 30,
          z = (r() - 0.5) * 30;
        k.g.cyl(x, 0, z, 0.06, 0.05, 0.16, '#f6ecdd', 6);
        k.g.cyl(x, 0.14, z, 0.17, 0.06, 0.12, '#c9552f', 7);
      }
      for (const [q, x, z] of [
        ['pig', 0, 0],
        ['pig', 2, 2],
        ['pig', -2, 1],
        ['hen2', 1, -2],
        ['hen2', -1, -3],
        ['hen2', 3, -1],
      ])
        ani(q, x, z);
    } else if (bio === 'quarry') {
      this.setGround(L, G, 'rocky', { tufts: 150 });
      for (const [x, y, z, w, h, d] of [
        [-9, 0, -10, 11, 2, 9],
        [-11, 2, -12, 6, 1.8, 5],
        [9, 0, -12, 10, 1.4, 6],
        [11, 1.4, -13, 5, 1.2, 3],
      ]) {
        gk.g.box(x, y, z, w, h, d, '#85828a', { ch: 0.2, ao: 0.3 });
        gk.g.box(x, y + h - 0.02, z, w - 0.25, 0.1, d - 0.25, '#a9b08a', { ch: 0.04 });
        if (!y) {
          st(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
          area(FL(x - w / 2), FL(z - d / 2), Math.ceil(x + w / 2), Math.ceil(z + d / 2));
        }
      }
      spread(
        75,
        1,
        (x, z) => put('rock', x, z),
        (x, z) => z < 11,
      );
      spread(12, 1, (x, z) => put('t_pine', x, z));
      for (const [x, z] of [
        [0, 8],
        [3, 10],
        [-4, 9],
        [6, 5],
      ])
        ani('goat', x, z);
    } else if (bio === 'hala') {
      this.setGround(L, G, 'rocky', { tufts: 380 });
      for (const [x, y, z, w, h, d] of [
        [-10, 0, -10, 9, 1.2, 9],
        [-11, 1.2, -11, 6, 1.1, 6],
        [10, 0, -11, 9, 1.3, 7],
      ]) {
        gk.g.box(x, y, z, w, h, d, '#8a8790', { ch: 0.2, ao: 0.3 });
        gk.g.box(x, y + h - 0.02, z, w - 0.25, 0.1, d - 0.25, '#9dbb6e', { ch: 0.04 });
        if (!y) {
          st(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
          area(FL(x - w / 2), FL(z - d / 2), Math.ceil(x + w / 2), Math.ceil(z + d / 2));
        }
      }
      spread(26, 1, (x, z) => put('t_pine', x, z));
      spread(14, 1, (x, z) => put('rock', x, z));
      for (const [q, x, z] of [
        ['alpaca', 0, 2],
        ['alpaca', 3, 4],
        ['alpaca', -3, 6],
        ['sheep', 6, 8],
        ['sheep', 8, 6],
      ])
        ani(q, x, z);
    } else if (bio === 'marsh') {
      area(-12, -12, -3, -4);
      area(3, 4, 13, 12);
      this.setGround(L, G, 'swamp', { tufts: 520 });
      K.pond(k, -7.5, -8, 7, 6);
      st(-10.8, -10.8, -4.2, -5.2);
      this.wet.push([L.x - 7.5, L.z - 8, 4.4]);
      K.pond(k, 8, 8, 8, 6);
      st(4.3, 5.2, 11.7, 10.8);
      this.wet.push([L.x + 8, L.z + 8, 4.6]);
      spread(34, 1, (x, z) => put('t_' + ['birch', 'round', 'birch'][FL(r() * 3)], x, z));
      for (const [q, x, z] of [
        ['duck', 0, 0],
        ['duck', 2, -2],
        ['duck', -1, 3],
        ['pig', 6, -6],
        ['pig', 8, -4],
      ])
        ani(q, x, z);
    } else if (bio === 'steppe') {
      this.setGround(L, G, 'steppe', { tufts: 820 });
      spread(
        10,
        2,
        (x, z) => put('t_round', x, z),
        (x, z) => Math.abs(x) > 8 || Math.abs(z) > 8,
      );
      spread(6, 1, (x, z) => put('rock', x, z));
      for (const [q, x, z] of [
        ['horse', 0, 0],
        ['horse', 4, 2],
        ['horse', -4, 4],
        ['pony', 6, -6],
        ['pony', 8, -4],
      ])
        ani(q, x, z);
    } else if (bio === 'dunes') {
      area(-5, -5, 5, 5);
      this.setGround(L, G, 'sand', { tufts: 90 });
      K.pond(k, 0, 0, 7, 6);
      st(-3.3, -2.8, 3.3, 2.8);
      this.wet.push([L.x, L.z, 4.4]);
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4,
          q = 5.6 + (i % 3) * 2.4,
          x = Math.cos(a) * q,
          z = Math.sin(a) * q;
        K.tree(k, x, z, 'palm', 0.9 + r() * 0.35);
        st(x - 0.3, z - 0.3, x + 0.3, z + 0.3);
        busy.add(key(FL(x), FL(z)));
      }
      spread(16, 1, (x, z) => put('rock', x, z));
      for (const [q, x, z] of [
        ['goat', 8, 8],
        ['goat', 10, 6],
        ['cowred', -9, 8],
        ['cow', -10, 5],
        ['alpaca', 9, -9],
      ])
        ani(q, x, z);
    } else {
      area(8, 8, 15, 15);
      this.setGround(L, G, 'heath', { tufts: 380 });
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) put('t_apple', -12 + i * 4, -12 + j * 4, { g: r() });
      K.hive(k, 11, 11);
      K.hive(k, 12.2, 10.8, '#7fc4c0');
      K.hive(k, 11.6, 12.2, '#e8709a');
      st(10.5, 10.4, 12.7, 12.6);
      const root = this.root;
      this.root = G;
      this.bees(11.6, 11.4, 2.8, 14);
      this.root = root;
      for (const [x, z] of [
        [8, 0],
        [10, -3],
        [9, 3],
      ])
        ani('duck', x, z);
    }
    gk.build(G, M.deco, false, M.ground);
    k.build(G);
    if (neu) for (const [x, z, p] of nt) if (!this.C.has(key(x, z))) this.C.set(key(x, z), p);
    return { G, l };
  }
  plan() {
    const put = (x, z, p) => this.C.set(key(x, z), { r: 0, ...p }),
      [a, b, c, d] = PEN;
    for (let x = a; x <= c; x++) for (const z of [b, d]) put(x, z, { t: 'fence' });
    for (let z = b + 1; z < d; z++) {
      put(a, z, { t: 'fence' });
      if (z < 7 || z > 8) put(c, z, { t: 'fence' });
    }
    for (let i = 0; i < 4; i++) put(-1 + i, 1, { t: 'plot', c: 'carrot', g: 1, w: 0, q: 0.5 });
    for (let i = 0; i < 4; i++) put(-1 + i, 2, { t: 'plot', c: i < 2 ? 'beet' : null, g: 0.4, w: 0, q: 0.5 });
  }
  get blds() {
    // lista jest potrzebna dziesiątki razy na klatkę, więc składam ją raz, dopóki nic się nie zmieni
    const b = this.s.bld,
      n = this.docks ? this.docks.size : 0,
      c = (this.bl0 ||= {});
    if (c.b !== b || c.l !== b.length || c.e !== b[b.length - 1] || c.n !== n || c.t !== this.t) {
      c.b = b;
      c.l = b.length;
      c.e = b[b.length - 1];
      c.n = n;
      c.t = this.t;
      c.a = this.s.dz ? [...b] : [HOUSE, ...b];
      if (n) for (const D of this.docks.values()) if (D.house) c.a.push(D.house);
    }
    return c.a;
  }
  get saleAt() {
    const D = this.cf && this.docks.get(this.cf);
    return D ? D.sale : this.sale0;
  }
  get boardAt() {
    const D = this.cf && this.docks.get(this.cf);
    return D ? D.board : this.board0;
  }
  get here() {
    const m = this.me.G.position;
    return this.ownerAt(this.myId, m.x, m.z);
  }
  get v() {
    const D = this.docks.get(this.here);
    return D ? D.s : this.s;
  } // magazyn wyspy, na której stoję
  walls() {
    this.RR = [...this.R0];
    this.wells = [];
    for (const b of this.blds)
      if (b.s >= 4) {
        this.RR.push(...BL.rects(b));
        if (b.t === 'studnia') this.wells.push([...BL.centre(b), 0.9]);
      }
  }
  bAt(x, z, m = 0) {
    return this.blds.find((b) => BL.inside(b, x, z, m));
  }
  // who: 0 gracz, 1 zwierzę luzem, 2 zwierzę na linie
  top(p) {
    return p.t === 'rock' ? 0.5 : PARTS[p.t] && PARTS[p.t].h <= 0.92 && p.t !== 'plot' ? PARTS[p.t].h : nat(p.t) ? 9 : PARTS[p.t].h;
  }
  sup(x, z, y) {
    let g = 0,
      thin = 0;
    const r = 0.24;
    for (let i = FL(x - 0.74); i <= FL(x + 0.74); i++)
      for (let j = FL(z - 0.74); j <= FL(z + 0.74); j++) {
        const p = this.C.get(key(i, j));
        if (!p || p.t === 'mown') continue;
        const d = PARTS[p.t];
        if (d ? !d.solid : p.t !== 'rock') continue;
        const h = this.top(p),
          m = (d ? 0.5 : 0.34) + r;
        if (h > g && h <= y + 0.09 && Math.abs(x - i - 0.5) < m && Math.abs(z - j - 0.5) < m) {
          g = h;
          thin = p.t === 'fence' ? 1 : 0;
        }
      }
    const l = this.supLoads(x, z, y, g);
    return [l, l > g ? 0 : thin];
  } // na czym stoję: murek, żywopłot, skała, koryto
  free(x, z, r, who = 0, y = 0) {
    const x0 = FL(x - r),
      x1 = FL(x + r),
      z0 = FL(z - r),
      z1 = FL(z + r);
    if (!this.isLand(x0, z0)) return false;
    if (x1 !== x0 && !this.isLand(x1, z0)) return false;
    if (z1 !== z0 && (!this.isLand(x0, z1) || (x1 !== x0 && !this.isLand(x1, z1)))) return false;
    for (const q of this.RR)
      if (
        x > q[0] - r &&
        x < q[2] + r &&
        z > q[1] - r &&
        z < q[3] + r &&
        (!q[4] || who === 1 || (who === 3 && !q[6])) &&
        !(y > 0 && q[5] && q[5] <= y + 0.09)
      )
        return false;
    for (let i = FL(x - r - 0.5); i <= FL(x + r + 0.5); i++)
      for (let j = FL(z - r - 0.5); j <= FL(z + r + 0.5); j++) {
        const p = this.C.get(key(i, j));
        if (!p) continue;
        let h = 0;
        if (nat(p.t)) h = who === 2 || p.t === 'stump' || p.t === 'mown' ? 0 : who === 4 ? 0.2 : 0.34;
        else {
          const d = PARTS[p.t];
          if (d.solid || (d.pass && (who === 1 || who === 5 || (who === 3 && !d.wide)))) h = who === 4 && d.link ? 0 : 0.5;
        }
        if (h && y > 0 && this.top(p) <= y + 0.09) h = 0;
        if (h && Math.abs(x - i - 0.5) < h + r && Math.abs(z - j - 0.5) < h + r) return false;
      }
    for (const v of this.s.veh) {
      if ((v.pu && !who) || who === 3) continue; // pojazd z pojazdem: zderzenia.js
      const m = this.VV && this.VV.get(v.i),
        g = m ? m.G.position : v,
        a = m ? m.G.rotation.y : v.r,
        dx = x - g.x,
        dz = z - g.z,
        [hw, hl] = BOX[v.t];
      if (dx * dx + dz * dz > (hw + hl + r) ** 2) continue;
      const u = Math.max(0, Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) - hw),
        w = Math.max(0, Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) - hl);
      if (u * u + w * w < r * r * 0.8) return false;
    }
    if (who !== 3) for (const b of this.s.bags) if (!b.on && b.ty !== 'heap' && this.loadStops(b, x, z, r, who, y)) return false;
    if (!who || who === 3)
      for (const p of this.s.pal) {
        const s = SPOTS[p.i];
        if (Math.abs(x - s[0] - 0.5) < 0.52 + r && Math.abs(z - s[1] - 0.5) < 0.52 + r) return false;
      }
    return true;
  }
  at(x, z) {
    return this.C.get(key(x, z));
  }
  find(x, z, t) {
    const p = this.at(x, z);
    return p && p.t === t ? p : null;
  }
  power(x, z) {
    return this.drive1(x, z) >= LOWV;
  }
  hot(x, z) {
    const b = this.bAt(x + 0.5, z + 0.5);
    return b && b.t === 'green' && b.s >= 4 && this.works(b) ? perk('green', lvl(b)) * this.eff(b) : 0; // ile razy szybciej tu rośnie
  }
  okCell(x, z, t, r = 0) {
    const L = this.isLand(x, z),
      q = this.at(x, z);
    // na zaoranej ziemi można stawiać wszystko, tylko nie orać jej drugi raz
    if (!L || L === 'quay' || L[0] === 'x' || (q && q.t !== 'mown' && (q.t !== 'plot' || t === 'plot'))) return false;
    if (t === 'brama') return this.brama(x, z, r).every(([i, j]) => this.okCell(i, j, 'bramb'));
    const X = x + 0.5,
      Z = z + 0.5;
    if (this.RR.some((q) => X > q[0] - 0.4 && X < q[2] + 0.4 && Z > q[1] - 0.4 && Z < q[3] + 0.4)) return false;
    const b = this.bAt(X, Z, 0);
    return !b || (b.t === 'green' && b.s >= 4 && t === 'plot');
  }
  brama(x, z, r) {
    const [i, j] = r % 2 ? [0, 1] : [1, 0];
    return [
      [x - i, z - j],
      [x, z],
      [x + i, z + j],
    ];
  }
  okSite(t, x, z, r) {
    if (t === 'silo' && !(r % 4 === 0 && this.siloSpot(x, z))) return false;
    const [w, d] = BL.size(t, r),
      f = this.farmAt(x, z);
    for (let i = 0; i < w; i++)
      for (let j = 0; j < d; j++) {
        const L = this.isLand(x + i, z + j);
        if (this.farmAt(x + i, z + j) !== f) return false; // budynek nie może stać na dwóch wyspach różnych graczy
        if (!L || L === 'quay' || L[0] === 'x' || !under(this.at(x + i, z + j))) return false;
      }
    if (this.R0.some((q) => x < q[2] && x + w > q[0] && z < q[3] && z + d > q[1])) return false;
    return !this.blds.some((b) => {
      const [a, c] = BL.size(b.t, b.r);
      return x < b.x + a + 1 && x + w > b.x - 1 && z < b.z + c + 1 && z + d > b.z - 1;
    });
  }

  /* ================= rysowanie siatki ================= */
  linked(x, z) {
    const p = this.at(x, z);
    return !!p && !!PARTS[p.t] && !!PARTS[p.t].link;
  }
  // view: nic się nie zmieniło na mapie, tylko gracz przeszedł kawałek i widać inne kratki
  rebuild(view) {
    this.did |= view ? 2 : 1;
    const cx = this.cx ?? 0,
      cz = this.cz ?? 0,
      R2 = (this.cr || 60) ** 2,
      L = {},
      add = (id, q) => {
        if (cd) {
          (cd.L[id] ||= []).push({ ...q, x: q.x - cd.x, z: q.z - cd.z });
          return;
        }
        if ((q.x - cx) ** 2 + (q.z - cz) ** 2 < R2) (L[id] ||= []).push(q);
      },
      seen = new Set(),
      now = this.t;
    let hot = false,
      sg = 1,
      cd = null;
    this.belts = [];
    for (const D of this.docks.values()) D.L = {};
    for (const [ks, p] of this.C) {
      cd = null;
      const [x, z] = un(ks),
        d = PARTS[p.t],
        e = { x: x + 0.5, y: 0, z: z + 0.5, r: (p.r * Math.PI) / 2, s: 1 };
      if (p.b !== undefined) {
        const q = (now - p.b) / 0.2;
        if (q < 1 && q >= 0) {
          e.s = 0.6 + (0.4 * Math.sin(clamp(q) * 1.9)) / Math.sin(1.9);
          hot = true;
        } else delete p.b;
      }
      cd = this.moving(x, z);
      if (d && (d.link || d.solid)) sg += (x + 200) * 733 + (z + 200) * 40009 + p.t.length; // zagrody liczę od nowa tylko wtedy, gdy zmieniło się ogrodzenie
      if (p.t === 'mown') {
        e.r = 0;
        add('mown', e);
        continue;
      }
      if (!d) {
        const j = (Math.abs(x * 7 + z * 13) % 9) / 9;
        e.r = j * 6;
        e.s *= p.t === 'stump' ? 1 : p.t === 'rock' ? 0.95 + j * 0.35 : 1 + j * 0.3;
        add(p.t, e);
        continue;
      }
      if (p.t === 'plot') {
        if (p.ov >= 0.5) e.y = -0.03 - (FL(p.ov * 10) - 5) * 0.022;
        const wet = p.w > 0 || this.hot(x, z),
          q = p.q ?? 0.5;
        e.c = '#' + new THREE.Color().setHSL(0.06, 0.12 + q * 0.2, (wet ? 0.62 : 0.93) - q * 0.17).getHexString();
      }
      if (p.t === 'bramb') continue;
      if (p.t === 'trough' && p.f > 0) add('feed', { ...e, y: -0.12 + 0.12 * clamp(p.f / 30) });
      if (p.t === 'poidlo' && p.f > 0) add('woda', { ...e, y: -0.16 + 0.16 * clamp(p.f / 24) });
      if (p.t === 'gate') {
        p.x = this.linked(x + 1, z) || this.linked(x - 1, z) ? 0 : 1;
        add('gatepost', { ...e, r: (p.x * Math.PI) / 2 });
      } else add(p.t, e);
      if (p.t === 'fence')
        for (let i = 0; i < 4; i++) if (this.linked(x + DIR[i][0], z + DIR[i][1])) add('rail', { ...e, r: (i * Math.PI) / 2, s: 1 });
      if (p.t === 'murek' || p.t === 'hedge')
        for (let i = 0; i < 4; i++)
          if (this.linked(x + DIR[i][0], z + DIR[i][1])) add(p.t === 'murek' ? 'murseg' : 'hedgeseg', { ...e, r: (i * Math.PI) / 2, s: 1 });
      if (cd) continue;
      if (p.t === 'belt') this.belts.push({ x, z, p });
      if (d.mech || p.t === 'gate' || p.t === 'brama') {
        if (!p.o) p.o = this.spawn(p, x, z);
        seen.add(p.o);
      }
    }
    for (const q of this.live)
      if (!seen.has(q)) {
        this.root.remove(q.O);
        if (q.gone) q.gone();
        this.live.delete(q);
        q.p.o = null;
      }
    for (const id of new Set([...Object.keys(L), ...Object.keys(this.B)])) {
      if (!this.B[id]) this.B[id] = new Batch(this.root, id, id === 'plot');
      this.B[id].set(L[id] || []);
    }
    for (const D of this.docks.values()) {
      D.B ||= {};
      for (const id of new Set([...Object.keys(D.L), ...Object.keys(D.B)])) {
        D.B[id] ||= new Batch(D.G, id, id === 'plot');
        D.B[id].set(D.L[id] || []);
      }
    }
    if (!view) this.layRoads();
    this.dirty = hot;
    this.cropT = 0;
    if (view) return;
    for (const b of this.blds) if (b.s >= 4) sg += b.x * 977 + b.z * 131 + b.i;
    sg += this.own.size * 7919;
    if (sg !== this.penS) {
      this.penS = sg;
      this.penT = 0.4;
    }
    this.hide();
  }
  // warstwa ścieżek: buduję ją od nowa tylko wtedy, gdy zmieniła się jakaś ścieżka albo ruszyła wyspa gościa
  layRoads() {
    const by = new Map([[null, new Map()]]);
    let sg = '';
    for (const [ks, p] of this.C) {
      const c = p.t === 'sc_zwir' ? 0 : p.t === 'sc_kam' ? 1 : p.t === 'sc_des' ? 2 : -1;
      if (c < 0) continue;
      const [x, z] = un(ks),
        D = this.moving(x, z) || null;
      if (!by.has(D)) by.set(D, new Map());
      by.get(D).set(ks, [+(c === 0), +(c === 1), +(c === 2)]);
      sg += ks + c + (D ? 'm' : '') + ';';
    }
    sg += this.own.size;
    if (sg === this.rdS) return;
    this.rdS = sg;
    for (const m of this.rdM || []) {
      m.removeFromParent();
      m.geometry.dispose();
    }
    this.rdM = [];
    for (const [D, cells] of by) {
      if (!cells.size) continue;
      const m = new THREE.Mesh(
        roadGeo(cells, (x, z) => !!this.isLand(x, z)),
        M.road,
      );
      if (D) m.position.set(-D.x, 0, -D.z);
      m.receiveShadow = true;
      m.renderOrder = -1;
      (D ? D.G : this.root).add(m);
      this.rdM.push(m);
    }
  }
  hide() {
    mask.fill(0);
    const on = (x, z) => {
      const i = x + MASK / 2,
        j = z + MASK / 2;
      if (i >= 0 && j >= 0 && i < MASK && j < MASK) mask[j * MASK + i] = 255;
    };
    for (const [k, p] of this.C) if ((!nat(p.t) || p.t === 'mown') && !(p.ov >= 0.5)) on(...un(k)); // przez zarastającą grządkę przebija się trawa
    for (const b of this.blds)
      if (b.s >= 1) {
        const [w, d] = BL.size(b.t, b.r);
        for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) on(b.x + i, b.z + j);
      }
    U.mask.value.needsUpdate = true;
  }
  crops() {
    this.did |= 4;
    const cx = this.cx ?? 0,
      cz = this.cz ?? 0,
      R2 = (this.cr || 60) ** 2,
      L = {};
    for (const [ks, p] of this.C)
      if (p.t === 'plot' && p.c && CROPS[p.c]) {
        const [x, z] = un(ks);
        if ((x - cx) ** 2 + (z - cz) ** 2 > R2 || this.moving(x, z)) continue;
        const c = CROPS[p.c],
          g = smooth(clamp(p.g)),
          k = lerp(0.16, 1, g),
          V = plant(p.c, p.v),
          e = c.s * V.size;
        (L[p.c] ||= []).push(x + 0.5, z + 0.5, x, e * lerp(0.35, 1, g), e * k, V);
      }
    for (const id in CROPS) {
      let m = this.cropB[id];
      const a = L[id] || NIL,
        P = CROPS[id].p,
        n = (a.length / 6) * P.length;
      if (!m) {
        if (!n) continue;
        m = this.cropB[id] = { cap: 0, n: 0, geo: tintable(K.crop(id), id) };
      }
      if (!n && !m.n) continue;
      m.n = n;
      if (n > m.cap) {
        if (m.m) {
          this.root.remove(m.m);
          m.m.dispose();
        }
        m.cap = Math.max(48, n * 2);
        m.tint = new THREE.InstancedBufferAttribute(new Float32Array(m.cap * 4), 4);
        m.geo.setAttribute('aT', m.tint);
        m.m = new THREE.InstancedMesh(m.geo, MP, m.cap);
        m.m.customDepthMaterial = instDepth;
        m.m.castShadow = m.m.receiveShadow = true;
        m.m.frustumCulled = false;
        this.root.add(m.m);
      }
      const A = m.m.instanceMatrix.array,
        T = m.tint.array;
      for (let q = 0, i = 0; q < a.length; q += 6) {
        const V = a[q + 5],
          t = V.rgb;
        for (let j = 0; j < P.length; j++, i++) {
          putY(A, i, a[q] + P[j][0], 0.07, a[q + 1] + P[j][1], j * 2 + a[q + 2], a[q + 3], a[q + 4]);
          T[i * 4] = t[0];
          T[i * 4 + 1] = t[1];
          T[i * 4 + 2] = t[2];
          T[i * 4 + 3] = V.alt ? 1 : 0.35;
        }
      }
      m.tint.needsUpdate = true;
      m.m.count = n;
      m.m.instanceMatrix.needsUpdate = true;
    }
  }
  runBuildings(dt) {
    const m = this.me.G.position,
      yaw = this.app.yaw || 0;
    for (const b of this.blds) {
      let v = this.BV.get(b.i);
      const du = cond(b),
        sig =
          b.s +
          (b.s < 4
            ? JSON.stringify(b.m)
            : 'p' + lvl(b) + (du >= 0.75 ? 0 : du >= 0.5 ? 1 : du >= 0.25 ? 2 : 3) + (b.up ? JSON.stringify(b.up.m) : ''));
      if (!v || v.sig !== sig) {
        const old = v;
        if (old) this.root.remove(old.G);
        v = { sig };
        if (b.s >= 4) {
          v.h = BL.house(b.t, lvl(b));
          v.G = v.h.G;
          if (sig[3] > 0) v.h.over(BL.wreck(b.t, lvl(b), +sig[3]));
          if (b.up) {
            // rusztowanie i przywiezione materiały
            v.G.add(BL.scaffold(b.t, lvl(b)));
            const k = new Kit(4),
              N = upNeed(b.t, lvl(b));
            let i = 0;
            for (const [q, n] of Object.entries(b.up.m))
              k.at(-BL.DEF[b.t].w / 2 + 0.8 + i++ * 1.3, 0, BL.DEF[b.t].d / 2 + 1.3, 0.1, (k) => K.matPile(k, q, n / (N[q] || n)), 0.95);
            if (i) k.build(v.G);
          }
          if (BL.DEF[b.t].chim) {
            const [x, z] = BL.toWorld(b, BL.DEF[b.t].w * 0.24, -BL.DEF[b.t].d * 0.22);
            const D = BL.def(b.t, lvl(b));
            v.sm = [x, D.h + D.rh + 1.05, z];
          }
        } else {
          v.G = BL.site(b.t, b.s);
          const k = new Kit(4);
          let i = 0;
          for (const [q, n] of Object.entries(b.m))
            k.at(
              -BL.DEF[b.t].w / 2 + 0.8 + i++ * 1.3,
              0,
              BL.DEF[b.t].d / 2 + 0.8,
              0.1,
              (k) => K.matPile(k, q, n / (BUILDS[b.t].need[b.s][q] || n)),
              0.85,
            );
          if (i) k.build(v.G);
        }
        const [x, z] = BL.centre(b);
        v.G.position.set(x, 0, z);
        v.G.rotation.y = (b.r * Math.PI) / 2;
        this.root.add(v.G);
        this.BV.set(b.i, v);
        v.pop = old && old.sig[0] !== sig[0] ? 1 : 0;
        if (b.s >= 4 || (old && old.sig[0] === '4')) this.walls();
        this.hide();
      }
      if (b.f && this.mvN) {
        const [x, z] = BL.centre(b),
          o = this.dOff(b.x, b.z);
        v.G.position.set(x + o[0], 0, z + o[1]);
      }
      if (v.pop > 0) {
        v.pop = Math.max(0, v.pop - dt * 3);
        v.G.scale.y = 1 - Math.sin(v.pop * Math.PI) * 0.08;
      }
      if (!v.h) continue;
      const inn = BL.inside(b, m.x, m.z, 0);
      v.h.shut.visible = !inn;
      v.h.inside.visible = inn;
      const ry = (b.r * Math.PI) / 2,
        cx = Math.sin(yaw - ry),
        cz = Math.cos(yaw - ry);
      for (const w of v.h.walls) {
        const lo = inn && w.nx * cx + w.nz * cz > 0.05;
        w.f.visible = !lo;
        w.l.visible = lo;
      }
      if (!v.door || b.f) v.door = BL.toWorld(b, 0, BL.DEF[b.t].d / 2);
      const [dx, dz] = v.door;
      let near = 0;
      for (const p of this.people) if (Math.hypot(p.G.position.x - dx, p.G.position.z - dz) < (p.sit ? 3.6 : 1.7)) near = 1; // kierowcy wrota otwierają się wcześniej
      if (!near && v.h.leaves.length && (b.t === 'barn' || b.t === 'stable'))
        for (const a of this.s.ani)
          if (Math.abs(a.x - dx) < 1.5 && Math.abs(a.z - dz) < 1.5 && !a.zz && Math.hypot(a.x - dx, a.z - dz) < 1.5) {
            near = 1;
            break;
          }
      for (const l of v.h.leaves) l.P.rotation.y = lerp(l.P.rotation.y, near ? l.s * 1.7 : 0, Math.min(1, dt * 7));
      if (v.sm && !(b.f && this.moving(b.x, b.z)) && R() < dt * 2.6)
        this.app.fx.add(v.sm[0] + (R() - 0.5) * 0.15, v.sm[1], v.sm[2], 0.15, 0.6, 0.08, '#f3f0ec', 2.6, 0.16, -0.05, 2.2);
    }
    for (const [i, v] of this.BV)
      if (!this.blds.some((b) => b.i === i)) {
        this.root.remove(v.G);
        this.BV.delete(i);
        this.walls();
        this.hide();
      }
  }
  /* ================= krok ================= */
  // nieobsiana grządka po dobie zaczyna zarastać, po dwóch jest z niej znowu trawa; zimą i w szklarni nie
  weeds(ks, p, D) {
    const [x, z] = un(ks);
    if (this.hot(x, z)) return false;
    const o = p.ov || 0;
    p.ov = Math.min(1, o + (D * TEMPO * (this.wx.rain > 0.15 ? 1.5 : 1)) / (2 * DAY));
    // ziemia osiada i zielenieje etapami
    if (FL(o * 10) !== FL(p.ov * 10) && p.ov >= 0.5) this.dirty = true;
    if (o < 0.5 && p.ov >= 0.5) this.tc(x, z);
    if (p.ov < 1 || !this.auth) return false;
    this.C.delete(ks);
    this.tc(x, z);
    this.dirty = true;
    return true;
  }
  grow(D) {
    D /= TEMPO;
    const se = GROW[this.ck.s],
      rain = this.wx.rain > 0.15;
    for (const [ks, p] of this.C) {
      if (p.t === 'plot') {
        if (p.c) {
          if (p.ov) {
            p.ov = 0;
            this.dirty = true;
          }
        } else if (se > 0 && this.weeds(ks, p, D)) continue;
        if (p.c && CROPS[p.c] && p.g < 1) {
          const [x, z] = un(ks),
            h = this.hot(x, z);
          if (h || se > 0) {
            const V = plant(p.c, p.v),
              g =
                (D / CROPS[p.c].T) *
                (h ? h : p.w > 0 ? 2 : 1 + V.dry * 0.9) *
                (0.7 + (p.q ?? 0.5) * 0.6) *
                V.quick *
                (h ? 1 : se) *
                (!h && this.soggy(x, z) ? 0.8 : 1);
            p.g = Math.min(1, Math.max(0, p.g) + g);
            p.hu = Math.min(1, (p.hu || 0) + g * (h || p.w > 0 ? 1 : V.dry * 0.85));
          }
        }
        if (rain && p.w < 25) {
          // deszcz podlewa grządki pod chmurką
          const [x, z] = un(ks);
          if (!this.hot(x, z)) {
            if (!(p.w > 0)) this.dirty = true;
            p.w = 25;
          }
        }
        if (p.w > 0) {
          // wilgotna ziemia trzyma wodę dłużej, latem i na piachu schnie szybciej
          p.w -= D * (this.soak > 0.3 ? 0.55 : this.ck.s === 1 ? 1.2 : 1);
          if (p.w <= 0) this.dirty = true;
        }
      } else if (p.t === 't_apple' && p.g < 1) p.g += (D / 120) * se;
      else if (p.t === 'mown' && this.auth && (p.back -= D) < 0) {
        const [x, z] = un(ks);
        this.C.delete(ks);
        this.tc(x, z);
      } else if (p.t === 'stump' && this.auth && (p.back -= D) < 0) {
        p.t = p.was;
        p.b = this.t;
        const [x, z] = un(ks);
        this.tc(x, z);
      }
    }
  }
  update(dt) {
    this.t += dt;
    this.fdt = dt;
    this.did = 0; // co cięższego policzyła ta klatka: 1 i 2 kratki, 4 uprawy (dla pomiaru wydajności)
    this.runClock(dt);
    const t = this.t,
      m = this.me.G.position,
      rad = (this.app.radius || 56) + 4;
    for (const f of this.up) f(dt, t);
    this.runMe(dt, t);
    if (this.cx === undefined || Math.hypot(m.x - this.cx, m.z - this.cz) > 3.5 || Math.abs(rad - this.cr) > 3) {
      this.cx = m.x;
      this.cz = m.z;
      this.cr = rad;
      this.shift = 1;
    } // rysuję tylko to, co może być w kadrze
    for (const [pid, p] of this.O) {
      const g = p.G.position,
        k = Math.min(1, dt * 11);
      if (Math.hypot(p.tx - g.x, p.tz - g.z) > 6) g.set(p.tx, 0, p.tz);
      g.x += (p.tx - g.x) * k;
      g.z += (p.tz - g.z) * k;
      g.y += ((p.ty || 0) - g.y) * Math.min(1, dt * 16);
      p.G.rotation.y = turnTo(p.G.rotation.y, p.tr, k);
      {
        const v = this.s.veh.find((v) => v.dr === pid),
          h = !v && this.s.ani.find((a) => a.ride === pid);
        p.sit = v ? VEH[v.t].seat : h ? this.saddle(h) : null;
        p.cab = !!v;
      }
      this.sit(p, dt, t, p.act | 0);
    }
    this.runDocks(dt);
    this.runShip(dt);
    this.runEx(dt);
    if (this.auth) {
      this.simAnimals(dt);
      this.spread(dt);
      this.simRide(dt);
      this.simVeh();
      this.simCarts(dt);
      this.simLoads(dt);
      this.simWear(dt);
      this.hT = (this.hT || 0) + dt;
      if (this.hT >= 0.5) {
        this.simPens(this.hT);
        this.hT = 0;
      }
    }
    if (this.penT > 0 && (this.penT -= dt) <= 0) this.findPens();
    this.viewFarm(dt, t);
    this.viewAnimals(dt, t);
    this.runBelts(dt);
    this.runBuildings(dt);
    this.runLogs(dt);
    this.runTrails(dt);
    this.simSacks(dt);
    this.simNet(dt);
    this.viewNet();
    this.ready1(dt);
    this.eatEnd();
    for (const q of this.live) {
      q.u = PARTS[q.p.t].need || EL[q.p.t]?.opt ? this.drive1(q.x, q.z) : 1;
      q.on = q.u >= LOWV;
      if (q.led) q.led.material.color.set(q.u >= 0.85 ? (q.p.t === 'sprinkler' ? '#46b4f0' : '#5fe07a') : q.on ? '#ffb347' : '#e5342f');
      if (q.tick) q.tick(dt, t, q.on);
    }
    const force = this.cropT === 0; // ktoś zasiał, zebrał albo przebudował: rysuj uprawy od razu
    this.cropT -= dt;
    if (this.cropT <= 0) {
      const D = 0.25;
      this.cropT = D;
      this.grow(D);
      this.guardHouses('krok gry');
      if (force || (this.cropN = (this.cropN + 1) % 6) === 0) this.crops(); // samo rośnięcie widać dopiero po sekundach
      this.quest();
      this.paintGrass();
      if (this.me.G.position.x > XB && this.s.ex) this.goal = this.exGoal();
      this.lamps = this.near4();
      this.saveT = (this.saveT || 0) + D;
      if (this.saveT > (this.did1 ? 6 : 20)) {
        this.did1 = 0;
        this.saveT = 0;
        this.app.idle(() => this.save()); // zapis całej wyspy zajmuje chwilę, więc czeka na wolny moment
      }
    }
    if (this.palN !== this.s.pal.length) {
      this.palN = this.s.pal.length;
      this.syncPals();
    }
    if (this.dirty) this.rebuild();
    else if (this.shift) this.rebuild(1);
    this.shift = 0;
    this.app.coins(this.v.coins);
    this.mark.visible = false;
    this.preview();
    const hr = this.here,
      sc = this.build ? [null, null] : this.withF(hr, () => this.scan());
    if (hr !== this.hr0) {
      if (this.hr0 !== undefined && this.build) this.setBuild(false);
      const D = this.docks.get(hr);
      if (this.hr0 !== undefined)
        this.app.toast(
          D
            ? hr === this.myId
              ? _t('Jesteś na swojej wyspie. Używasz swojego magazynu.')
              : _t`Jesteś na wyspie gracza ${D.n}. Pracujesz dla jego magazynu.`
            : this.auth
              ? _t('Jesteś na swojej wyspie.')
              : _t('Jesteś na wyspie gospodarza. Pracujesz dla jego magazynu.'),
        );
      this.hr0 = hr;
    }
    this.act = this.job ? this.job.d : sc[0];
    this.act2 = this.job ? null : sc[1];
    this.act3 = this.job ? null : sc[2] || null;
    if (!this.job) this.many = !this.build && !this.me.sit && sc[0] ? this.around().length : 0;
    if (this.act && this.act.x !== undefined) {
      this.mark.visible = true;
      this.mark.position.set(this.act.x, U.dense.value ? 0.14 : 0.08, this.act.z);
      this.mark.material.color.set(this.sel1 || (this.trk && this.act.ai === this.trk) ? '#ffd64a' : '#ffffff');
      this.mark.scale.setScalar(1.05 + Math.sin(t * 6) * 0.05);
    } else if (!this.build) this.mark.scale.setScalar(1);
    this.showCell();
    const tk = this.trkAt(),
      g = tk
        ? (this.trkV ||= new THREE.Vector3()).set(tk.x, KINDS[this.ani(this.trk).k].big ? 1.5 : 0.75, tk.z)
        : this.goal && this.goal.at;
    this.arr.visible = !!g;
    if (g) {
      this.arr.position.set(g.x, g.y + 0.35 + Math.abs(Math.sin(t * 3)) * 0.25, g.z);
      this.arr.rotation.y = t * 2;
    }
    for (const [L, q] of this.lines) q.visible = !this.s.own.includes(L.id) && this.canBuy(L);
    if (this.note) {
      this.app.toast(this.note);
      this.note = null;
    }
    if (!this.app.net || !this.app.net.live) {
      this.dc.clear();
      this.ch = {};
      this.out.length = 0;
    }
  }
  near4() {
    const m = this.me.G.position,
      a = [...this.lamps0];
    for (const [ks, p] of this.C)
      if (p.t === 'lamp') {
        const [x, z] = un(ks);
        a.push([x + 0.75, 1.35, z + 0.6]);
      }
    for (const b of this.blds)
      if (b.s >= 4) {
        const [x, z] = BL.centre(b);
        a.push([x, 1.5, z]);
      }
    return a.sort((p, q) => Math.hypot(p[0] - m.x, p[2] - m.z) - Math.hypot(q[0] - m.x, q[2] - m.z)).slice(0, 4);
  }
}
// Metody z osobnych plików. Kolejność ma znaczenie: późniejszy plik może nadpisać wcześniejszy.
for (const part of [
  Commands,
  Machines,
  Animals,
  Player,
  Building,
  Quests,
  Saving,
  Throwing,
  Storage,
  Leading,
  Exams,
  Crashes,
  Pasture,
  Loads,
  Silos,
  Bumps,
  Sacks,
  Levels,
  Felling,
  Trails,
  Paths,
  Auto,
  Piles,
  Stores,
  Grid,
  Soil,
  Raze,
  Moves,
  Cooking,
]) {
  const { constructor: _, ...d } = Object.getOwnPropertyDescriptors(part.prototype);
  Object.defineProperties(Game.prototype, d);
}
Object.assign(Game.prototype, Farm, Dock, Ground);
Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(Shelter));
Object.assign(Game.prototype, Wild);
