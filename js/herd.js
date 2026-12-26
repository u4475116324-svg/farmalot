// Stado: wszystkie zwierzęta jednego rodzaju idą do karty graficznej w jednej partii na część ciała (tułów, nogi, głowa).
// Stan zwierząt (dane), ich zachowanie (farm.js, game.js) i rysowanie (tutaj) są rozdzielone.
import * as THREE from 'three';

export class Herd {
  constructor(root) { this.root = root; this.b = new Map(); }
  // przejmuje model: siatki dostają wspólną geometrię, a sam model zostaje tylko szkieletem do liczenia ruchu
  adopt(key, G) {
    const ms = []; G.traverse((o) => o.isMesh && ms.push(o)); let b = this.b.get(key);
    if (!b) this.b.set(key, (b = { p: ms.map((m) => ({ geo: m.geometry, mat: m.material, sh: m.castShadow })), cap: 0, n: 0, I: [] })); else for (const m of ms) m.geometry.dispose();
    return { b, ms };
  }
  begin() { for (const b of this.b.values()) b.n = 0; }
  add(h, G) {
    const { b, ms } = h, i = b.n++; if (i >= b.cap) this.grow(b); G.updateMatrixWorld(true); for (let j = 0; j < ms.length; j++) b.I[j].setMatrixAt(i, ms[j].matrixWorld);
  }
  grow(b) {
    const old = b.I; b.cap = Math.max(8, b.cap * 2); b.I = b.p.map((p, j) => { const m = new THREE.InstancedMesh(p.geo, p.mat, b.cap); m.castShadow = p.sh; m.receiveShadow = true; m.frustumCulled = false; if (old[j]) { m.instanceMatrix.array.set(old[j].instanceMatrix.array); this.root.remove(old[j]); old[j].dispose(); } this.root.add(m); return m; });
  }
  end() { for (const b of this.b.values()) for (const m of b.I) { m.count = b.n; m.visible = b.n > 0; if (b.n) m.instanceMatrix.needsUpdate = true; } }
}
