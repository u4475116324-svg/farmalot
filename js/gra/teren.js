// Ziemia działek: sąsiednie parcele łączą się bez krawędzi, a kolory trawy przechodzą jeden w drugi.
// Metody trafiają do klasy Game (patrz game.js).
import * as K from '../grafika/models.js';
import { Kit, M } from '../grafika/engine.js';
import { N } from '../dane/data.js';
import { H, key } from './wspolne.js';

const B = 4.5, // na tylu metrach od granicy mieszają się kolory
  mixed = new Map();
// łagodny szum w metrach: granica kolorów faluje, a nie biegnie od linijki
const wave = (a, b) => Math.sin(a * 0.41 + b * 0.23) * 1.5 + Math.sin(a * 0.17 - b * 0.53 + 2) * 1.1 + Math.sin(a * 1.3 + b * 0.9) * 0.35;
const rgb = (h) => {
  let c = mixed.get(h);
  if (!c) mixed.set(h, (c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))));
  return c;
};

export const Ground = {
  setGround(L, G, bio, o) {
    (this.GD ||= new Map()).set(L.id, { L, G, bio, o, m: null, k: '' });
  },
  // kolor kratki o środku x, z; n: 0 jasna, 1 ciemna
  toneAt(x, z, n) {
    const u = x + wave(z, x),
      v = z + wave(x + 40, z),
      p = n ? 'b' : 'a',
      c = [0, 0, 0];
    let sum = 0,
      one = null,
      many = 0;
    for (const D of this.GD.values()) {
      if (!D.on) continue;
      // waga 1 w głębi parceli, pół na granicy, zero kilka metrów dalej
      const w = 0.5 + (H - Math.max(Math.abs(u - D.L.x), Math.abs(v - D.L.z))) / (2 * B);
      if (w <= 0) continue;
      const k = Math.min(1, w),
        q = rgb(K.BIO[D.bio][p]);
      for (let i = 0; i < 3; i++) c[i] += q[i] * k;
      sum += k;
      if (one && one !== D.bio) many = 1;
      one = D.bio;
    }
    if (!one) return '#8ccb54';
    if (!many) return K.BIO[one][p];
    // paleta co kilka odcieni, żeby nie tworzyć tysięcy kolorów
    return '#' + c.map((q) => (Math.min(255, Math.round(q / sum / 3) * 3) | 256).toString(16).slice(1)).join('');
  },
  // układa ziemię wszystkich parceli, którym zmienili się sąsiedzi
  layGround() {
    if (!this.GD) return;
    for (const D of this.GD.values()) D.on = this.own.get(key(D.L.x / N, D.L.z / N)) === D.L.id;
    for (const D of this.GD.values()) {
      const { L } = D,
        nb = [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ].map(([i, j]) => {
          const id = this.own.get(key(L.x / N + i, L.z / N + j));
          return D.on && id && id[0] !== '@' ? 1 : 0;
        }),
        near = [];
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) near.push(this.own.get(key(L.x / N + i, L.z / N + j)) || '');
      const k = D.on ? near.join() : 'sama';
      if (k === D.k) continue;
      D.k = k;
      if (D.m) {
        D.G.remove(D.m);
        D.m.traverse((o) => o.geometry && o.geometry.dispose());
      }
      const kit = new Kit(41 + L.x + L.z * 2);
      K.chunk(kit, D.bio, { w: N, d: N, ...D.o, join: nb, tone: D.on ? (x, z, n) => this.toneAt(x + L.x, z + L.z, n) : null });
      D.m = kit.build(D.G, M.deco, false, M.ground);
    }
    this.paintTone();
  },
};
