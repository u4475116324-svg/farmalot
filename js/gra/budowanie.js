// Tryb budowania: wybór części, celowanie i podgląd.
// Metody trafiają do klasy Game (patrz game.js).
// Świat gry. Gospodarz (albo gra solo) liczy wszystko; goście wysyłają polecenia i dostają wyniki.
import * as THREE from 'three';
import * as K from '../grafika/models.js';
import { Geo, SEA } from '../grafika/engine.js';
import { PARTS, PATHS, model } from '../dane/parts.js';
import { N, LANDS, CROPS } from '../dane/data.js';
import * as BL from '../grafika/buildings.js';
import { FL, H, DIR } from './wspolne.js';
import { NETB } from './instalacje.js';
import { _t } from '../jezyk/t.js';

const FAR = 16;
export class Building {
  /* ================= tryb budowania ================= */
  stock() {
    const s = this.v;
    return [
      ...Object.keys(PATHS).map((k) => ['Q:' + k, s.inv[k] || 0]),
      ...Object.keys(NETB).map((k) => ['Q:' + k, s.inv[k] || 0]),
      ...Object.keys(s.plans).map((k) => ['P:' + k, s.plans[k]]),
      ...Object.keys(s.inv)
        .filter((k) => PARTS[k] && !PATHS[k] && !NETB[k])
        .map((k) => ['C:' + k, s.inv[k]]),
    ];
  }
  setBuild(on) {
    if (on) {
      const no = this.deny(this.myId, 'place', this.here);
      if (no) {
        this.app.toast(no);
        return;
      }
    }
    this.build = on;
    this.pA = null;
    this.bpt = null;
    if (this.pvM) this.pvM.visible = false;
    this.sel1 = null;
    this.gk = '';
    this.stop();
    if (on) {
      const l = this.stock();
      if (!l.some((q) => q[0] === this.sel)) this.sel = (l.find((q) => q[0][0] !== 'Q') || l[0] || [null])[0];
      this.st.bopen = 1;
      if ((this.hintN = (this.hintN || 0) + 1) < 3) this.app.toast(this.app.buildHint());
    }
  }
  r4(t) {
    return PARTS[t] && PARTS[t].face ? (this.face + this.rot) % 4 : this.rot;
  }
  get face() {
    return ((Math.round(this.look / (Math.PI / 2)) % 4) + 4) % 4;
  }
  // wskazanie miejsca palcem albo kursorem: środek tego, co stawiam; nie dalej niż FAR od gracza
  point(x, z) {
    const m = this.me.G.position,
      d = Math.hypot(x - m.x, z - m.z),
      k = d > FAR ? FAR / d : 1;
    this.bpt = [m.x + (x - m.x) * k, m.z + (z - m.z) * k];
  }
  // przesunięcie palcem: rzecz jedzie tak samo jak palec, więc go nie zasłania
  dragPut(dx, dz) {
    if (!this.bpt) {
      const [x, z] = this.aim(),
        [t, k] = (this.sel || 'C:x').split(':'),
        [w, d] = t === 'P' ? BL.size(k, this.rot) : [1, 1];
      this.bpt = [x + w / 2, z + d / 2];
    }
    this.point(this.bpt[0] + dx, this.bpt[1] + dz);
  }
  aim() {
    const m = this.me.G.position,
      a = this.look,
      [t, k] = (this.sel || 'C:x').split(':');
    if (this.bpt) {
      if (Math.hypot(this.bpt[0] - m.x, this.bpt[1] - m.z) > FAR) this.point(...this.bpt);
      if (t !== 'P') return [FL(this.bpt[0]), FL(this.bpt[1])];
      const [w, d] = BL.size(k, this.rot);
      return [Math.round(this.bpt[0] - w / 2), Math.round(this.bpt[1] - d / 2)];
    }
    if (t === 'P') {
      const [w, d] = BL.size(k, this.rot),
        q = Math.max(w, d) / 2 + 0.9,
        cx = m.x + Math.sin(a) * q,
        cz = m.z + Math.cos(a) * q;
      return [Math.round(cx - w / 2), Math.round(cz - d / 2)];
    }
    if (PARTS[k] && PARTS[k].face) {
      const f = DIR[this.face];
      return [FL(m.x + f[0] * 0.95), FL(m.z + f[1] * 0.95)];
    }
    return [FL(m.x + Math.sin(a) * 1.02), FL(m.z + Math.cos(a) * 1.02)];
  }
  // co rośnie w miejscu, w którym chcę coś postawić: [nazwa uprawy, ile grządek]
  cropsAt(t, k, x, z) {
    const l = [],
      o = new Map();
    if (t === 'P') {
      const [w, d] = BL.size(k, this.rot);
      for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) l.push([x + i, z + j]);
    } else if (k === 'brama') l.push(...this.brama(x, z, this.r4(k)));
    else if (t === 'C') l.push([x, z]);
    for (const [i, j] of l) {
      const p = this.find(i, j, 'plot');
      if (p && p.c) o.set(CROPS[p.c].n, (o.get(CROPS[p.c].n) || 0) + 1);
    }
    return [...o];
  }
  // pierwsze naciśnięcie tylko ostrzega, drugie w tym samym miejscu stawia
  sure(t, k, x, z) {
    const l = this.cropsAt(t, k, x, z);
    if (!l.length) return true;
    const id = [this.sel, x, z, this.rot].join();
    if (this.askK === id && this.t < this.askT) {
      if (this.app.repeat()) return false; // przytrzymany przycisk się nie liczy
      this.askK = null;
      return true;
    }
    this.askK = id;
    this.askT = this.t + 5;
    this.app.toast(_t`Tu coś rośnie: ${l.map((e) => e.join(' ')).join(', ')}. Naciśnij jeszcze raz, żeby zniszczyć uprawę i postawić.`);
    return false;
  }
  place(x, z) {
    if (!this.sel) return;
    const [t, k] = this.sel.split(':');
    if (t === 'Q') return this.pathPick(x, z);
    if (t === 'P') {
      if (!this.okSite(k, x, z, this.rot)) {
        this.app.toast(
          k === 'silo'
            ? _t('Silos musi stać przy nabrzeżu, wejściem w stronę zagród, na pustym miejscu. Podejdź bliżej portu.')
            : _t('Tu się nie zmieści. Potrzeba pustego, równego miejsca.'),
        );
        return;
      }
      if (!this.sure(t, k, x, z)) return;
      this.send('site', k, x, z, this.rot);
      this.setBuild(false);
      return;
    }
    const m = this.me.G.position;
    if (PARTS[k].solid && Math.abs(m.x - x - 0.5) < 0.74 && Math.abs(m.z - z - 0.5) < 0.74) return;
    if (this.okCell(x, z, k, this.r4(k)) && !this.sure(t, k, x, z)) return;
    this.send('place', k, x, z, this.r4(k));
  }
  initUi() {
    this.okM = new THREE.MeshBasicMaterial({ color: '#7dff9a', transparent: true, opacity: 0.5, depthWrite: false });
    this.noM = new THREE.MeshBasicMaterial({ color: '#ff5a5a', transparent: true, opacity: 0.5, depthWrite: false });
    this.hmM = new THREE.MeshBasicMaterial({ color: '#ffc93d', transparent: true, opacity: 0.55, depthWrite: false });
    this.ghostG = new THREE.Group();
    this.ring = new THREE.Group();
    this.root.add(this.ghostG, this.ring);
    const W = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const g = new Geo(3);
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        g.box(s * 0.34, 0, t * 0.46, 0.24, 0.05, 0.07, '#ffffff', { ao: 0, j: 0, ch: 0 });
        g.box(s * 0.46, 0, t * 0.34, 0.07, 0.05, 0.24, '#ffffff', { ao: 0, j: 0, ch: 0 });
      }
    this.mark = new THREE.Mesh(g.geometry(), W);
    this.root.add(this.mark);
    this.arr = K.arrow();
    this.arr.scale.setScalar(1.5);
    this.root.add(this.arr);
    this.lines = LANDS.map((L) => {
      const q = new Geo(3),
        n = 26;
      for (const s of [-1, 1])
        for (let i = 0; i < n; i++) {
          const p = -H + 0.4 + (i * (N - 0.8)) / (n - 1);
          q.box(p, 0, s * (H - 0.15), 0.65, 0.08, 0.2, '#ffffff', { ao: 0, j: 0, ch: 0 });
          q.box(s * (H - 0.15), 0, p, 0.2, 0.08, 0.65, '#ffffff', { ao: 0, j: 0, ch: 0 });
        }
      const m = new THREE.Mesh(q.geometry(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }));
      m.position.set(L.x, SEA + 0.08, L.z);
      this.root.add(m);
      return [L, m];
    });
    this.gulls(4, 6, 0, 20, 7);
  }
  preview() {
    const on = this.build && !!this.sel && this.stock().some((q) => q[0] === this.sel);
    this.ghostG.visible = on;
    this.ring.visible = false;
    this.tc0 = this.build ? this.aim() : null;
    // w budowaniu znacznik widać na wszystkim: w trawie, na grządkach i w budynku
    this.mark.material.depthTest = !this.build;
    this.mark.renderOrder = this.build ? 12 : 0;
    if (this.pvM) this.pvM.visible = false;
    if (!this.build) return;
    const [x, z] = this.tc0,
      dig = this.digAt();
    this.mark.material.color.set(dig ? '#ffd64a' : '#ffffff');
    if (dig) this.digView(dig);
    if (!on) {
      this.mark.visible = true;
      this.mark.position.set(x + 0.5, 0.05, z + 0.5);
      this.okPut = false;
      return;
    }
    const [t, k] = this.sel.split(':');
    if (t === 'Q') {
      this.ghostG.visible = false;
      this.gk = '';
      this.mark.visible = true;
      this.mark.position.set(x + 0.5, 0.06, z + 0.5);
      if (!dig) this.pathView(x, z);
      this.okPut = !!this.pA || this.pathOk(x, z, k) || this.netAt(x, z, k);
      return;
    }
    this.pA = null;
    if (this.gk !== this.sel) {
      this.gk = this.sel;
      this.ghostG.clear();
      this.ghostG.add(t === 'P' ? BL.wholeModel(k, this.okM) : model(k, true, this.okM));
      this.ring.clear();
      const d = PARTS[k];
      if (t === 'C' && d.range) {
        const s = d.range * 2 + 1,
          g = new Geo(3);
        for (const q of [-1, 1]) {
          g.box(0, 0, (q * s) / 2, s, 0.05, 0.08, '#ffffff', { ao: 0, j: 0, ch: 0 });
          g.box((q * s) / 2, 0, 0, 0.08, 0.05, s, '#ffffff', { ao: 0, j: 0, ch: 0 });
        }
        this.ring.add(new THREE.Mesh(g.geometry(), new THREE.MeshBasicMaterial({ color: '#ffd64a' })));
      }
    }
    const r = t === 'P' ? this.rot : this.r4(k),
      ok = t === 'P' ? this.okSite(k, x, z, r) : this.okCell(x, z, k, r);
    this.over = ok && this.cropsAt(t, k, x, z).length > 0; // żółty podgląd: da się, ale zniszczy uprawę
    const look = !ok ? this.noM : this.over ? this.hmM : this.okM;
    if (this.gl !== look || this.gz !== this.sel) {
      this.gz = this.sel;
      this.gl = look;
      this.ghostG.traverse((m) => {
        if (m.isMesh) m.material = look;
      });
    }
    this.okPut = ok;
    if (t === 'P') {
      const [cx, cz] = BL.centre({ t: k, x, z, r });
      this.ghostG.position.set(cx, 0.02, cz);
    } else {
      this.ghostG.position.set(x + 0.5, 0.01, z + 0.5);
      this.ring.visible = !!PARTS[k].range;
      this.ring.position.set(x + 0.5, 0.06, z + 0.5);
      this.mark.visible = true;
      this.mark.position.set(x + 0.5, 0.04, z + 0.5);
    }
    this.ghostG.rotation.y = (r * Math.PI) / 2;
  }
}
