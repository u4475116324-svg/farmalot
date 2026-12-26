// Stado: wszystkie zwierzęta jednego rodzaju idą do karty graficznej w jednej partii na część ciała (tułów, nogi, głowa).
// Stan zwierząt (dane), ich zachowanie (farm.js, game.js) i rysowanie (tutaj) są rozdzielone. Umaszczenie każdego zwierzęcia to cztery wektory liczone z genów.
import * as THREE from 'three';

let uid = 0;
const AT = ['iA', 'iB', 'iC', 'iD'];
export class Herd {
  constructor(root) {
    this.root = root;
    this.b = new Map();
  }
  adopt(key, G) {
    // siatki są wspólne, a sam model zostaje tylko szkieletem do liczenia ruchu
    const ms = G.meshes || [];
    if (!G.meshes) G.traverse((o) => o.isMesh && ms.push(o));
    let b = this.b.get(key);
    if (!b) {
      const p = ms.map((m) => {
        const g = new THREE.BufferGeometry();
        for (const k in m.geometry.attributes) g.setAttribute(k, m.geometry.attributes[k]);
        return { geo: g, mat: m.material, sh: m.castShadow };
      });
      this.b.set(key, (b = { p, cap: 0, n: 0, I: [], fur: !!G.K, who: [] }));
    }
    return { b, ms, K: G.K, id: ++uid };
  }
  begin() {
    for (const b of this.b.values()) b.n = 0;
  }
  add(h, G) {
    const { b, ms } = h,
      i = b.n++;
    if (i >= b.cap) this.grow(b);
    G.updateMatrixWorld(true);
    for (let j = 0; j < ms.length; j++) b.I[j].setMatrixAt(i, ms[j].matrixWorld);
    if (b.fur && b.who[i] !== h.id) {
      b.who[i] = h.id;
      const K = h.K;
      b.at[0].array.set(K.A, i * 4);
      b.at[1].array.set(K.B, i * 4);
      b.at[2].array.set(K.C, i * 4);
      b.at[3].array.set(K.D, i * 4);
      b.ch = 1;
    }
  }
  grow(b) {
    const old = b.I;
    b.cap = Math.max(8, b.cap * 2);
    if (b.fur) {
      const o = b.at;
      b.at = AT.map((_, q) => {
        const a = new THREE.InstancedBufferAttribute(new Float32Array(b.cap * 4), 4);
        if (o) a.array.set(o[q].array);
        return a;
      });
      for (const p of b.p) AT.forEach((k, q) => p.geo.setAttribute(k, b.at[q]));
    }
    b.I = b.p.map((p, j) => {
      const m = new THREE.InstancedMesh(p.geo, p.mat, b.cap);
      m.castShadow = p.sh;
      m.receiveShadow = true;
      m.frustumCulled = false;
      if (old[j]) {
        m.instanceMatrix.array.set(old[j].instanceMatrix.array);
        this.root.remove(old[j]);
        old[j].dispose();
      }
      this.root.add(m);
      return m;
    });
  }
  end() {
    for (const b of this.b.values()) {
      for (const m of b.I) {
        m.count = b.n;
        m.visible = b.n > 0;
        if (b.n) m.instanceMatrix.needsUpdate = true;
      }
      if (b.ch) {
        b.ch = 0;
        for (const a of b.at) a.needsUpdate = true;
      }
    }
  }
}
