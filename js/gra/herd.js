// Stado: wszystkie zwierzęta jednego rodzaju idą do karty graficznej jednym rysowaniem, razem z nogami, głową i ogonem.
// Stan zwierząt (dane), ich zachowanie (farm.js, zwierzeta.js) i rysowanie (tutaj) są rozdzielone. Umaszczenie każdego zwierzęcia to cztery wektory liczone z genów.
// Położenia części ciała całego stada leżą w jednej teksturze, wysyłanej raz na klatkę. Każde widoczne zwierzę ma w niej swoje stałe miejsce.
import * as THREE from 'three';
import { SLOT, ROW, BONES, herdMat, herdDepth } from '../grafika/fauna.js';
import { inst, instDepth } from '../grafika/engine.js';

let uid = 0;
const AT = ['iA', 'iB', 'iC', 'iD'],
  F4 = SLOT * 12; // liczb na jedno zwierzę

// części ciała sklejone w jedną siatkę; aI mówi, do której części należy wierzchołek
function join(ms) {
  const g = new THREE.BufferGeometry(),
    A = ms.map((m) => m.geometry.attributes),
    n = A.reduce((s, a) => s + a.position.count, 0);
  for (const k in A[0]) {
    const w = A[0][k].itemSize,
      r = new Float32Array(n * w);
    let o = 0;
    for (const a of A) {
      r.set(a[k].array, o);
      o += a[k].array.length;
    }
    g.setAttribute(k, new THREE.BufferAttribute(r, w));
  }
  const id = new Float32Array(n);
  let o = 0;
  A.forEach((a, i) => {
    id.fill(i, o, (o += a.position.count));
  });
  g.setAttribute('aI', new THREE.BufferAttribute(id, 1));
  return g;
}
export class Herd {
  constructor(root) {
    this.root = root;
    this.b = new Map();
    this.fr = 0;
    this.slots = []; // kto zajmuje które miejsce w teksturze
    this.used = 0;
    this.room(16);
  }
  room(n) {
    const old = this.tex,
      a = new Float32Array(Math.ceil(n / 4) * ROW * 4);
    if (old) {
      a.set(old.image.data);
      old.dispose();
    }
    this.cap = n;
    this.tex = new THREE.DataTexture(a, ROW, Math.ceil(n / 4), THREE.RGBAFormat, THREE.FloatType);
  }
  adopt(key, G) {
    // siatki są wspólne, a sam model zostaje tylko szkieletem do liczenia ruchu
    const ms = G.meshes || [];
    if (!G.meshes) G.traverse((o) => o.isMesh && ms.push(o));
    let b = this.b.get(key);
    if (!b) {
      const fur = !!G.K;
      this.b.set(
        key,
        (b = { geo: fur ? join(ms) : ms[0].geometry, mat: ms[0].material, sh: ms[0].castShadow, cap: 0, n: 0, I: null, fur, who: [] }),
      );
    }
    return { b, ms, K: G.K, id: 0, slot: -1, fr: 0 };
  }
  begin() {
    this.fr++;
    this.used = 0;
    for (const b of this.b.values()) b.n = 0;
  }
  // miejsce w teksturze: pierwsze wolne albo po kimś, kogo nie widać
  seat(h) {
    const S = this.slots;
    let i = S.findIndex((q) => !q || q.fr < this.fr - 1);
    if (i < 0) i = S.length;
    if (S[i]) S[i].slot = -1;
    if (i >= this.cap) this.room(this.cap * 2);
    S[i] = h;
    h.slot = i;
    h.id = ++uid;
  }
  add(h, G) {
    const { b, ms } = h,
      i = b.n++;
    if (i >= b.cap) this.grow(b);
    G.updateMatrixWorld(true);
    if (!b.fur) {
      b.I.setMatrixAt(i, ms[0].matrixWorld);
      return;
    }
    h.fr = this.fr;
    if (h.slot < 0) this.seat(h);
    this.used++;
    const a = this.tex.image.data;
    let o = h.slot * F4;
    for (let j = 0; j < ms.length; j++) {
      const e = ms[j].matrixWorld.elements;
      a[o++] = e[0];
      a[o++] = e[4];
      a[o++] = e[8];
      a[o++] = e[12];
      a[o++] = e[1];
      a[o++] = e[5];
      a[o++] = e[9];
      a[o++] = e[13];
      a[o++] = e[2];
      a[o++] = e[6];
      a[o++] = e[10];
      a[o++] = e[14];
    }
    if (b.who[i] !== h.id) {
      b.who[i] = h.id;
      const K = h.K;
      b.at[0].array.set(K.A, i * 4);
      b.at[1].array.set(K.B, i * 4);
      b.at[2].array.set(K.C, i * 4);
      b.at[3].array.set(K.D, i * 4);
      b.at[4].array[i] = h.slot * SLOT * 3;
      b.ch = 1;
    }
  }
  grow(b) {
    const old = b.I;
    b.cap = Math.max(8, b.cap * 2);
    if (b.fur) {
      const o = b.at;
      b.at = [...AT, 'iO'].map((k, q) => {
        const w = q < 4 ? 4 : 1,
          a = new THREE.InstancedBufferAttribute(new Float32Array(b.cap * w), w);
        if (o) a.array.set(o[q].array);
        b.geo.setAttribute(k, a);
        return a;
      });
    }
    const m = new THREE.InstancedMesh(b.geo, b.fur ? herdMat : inst(b.mat), b.cap);
    m.customDepthMaterial = b.fur ? herdDepth : instDepth;
    m.castShadow = b.sh;
    m.receiveShadow = true;
    m.frustumCulled = false;
    if (old) {
      m.instanceMatrix.array.set(old.instanceMatrix.array);
      this.root.remove(old);
      old.dispose();
    }
    this.root.add(m);
    b.I = m;
  }
  end() {
    BONES.value = this.tex;
    if (this.used) this.tex.needsUpdate = true;
    for (const b of this.b.values()) {
      const m = b.I;
      if (!m) continue;
      m.count = b.n;
      m.visible = b.n > 0 && !this.off;
      if (b.n && !b.fur) m.instanceMatrix.needsUpdate = true;
      if (b.ch) {
        b.ch = 0;
        for (const a of b.at) a.needsUpdate = true;
      }
    }
  }
  free() {
    this.tex.dispose();
  }
}
