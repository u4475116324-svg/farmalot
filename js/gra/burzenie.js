// Burzenie gotowych budynków i podpowiedzi przy stawianiu: co przeszkadza i gdzie zmieści się silos.
// s.rz: zburzone budynki [rodzaj, x, z]. Strażnik zapisu (schowek.js) nie przywraca tych, które są na tej liście.
// Metody trafiają do klasy Game (patrz game.js).
import * as THREE from 'three';
import { BUILDS } from '../dane/data.js';
import { PATHS } from '../dane/parts.js';
import * as BL from '../grafika/buildings.js';
import { inc, key } from './wspolne.js';
import { bulk } from './magazyn.js';
import { sackCap } from './stosy.js';
import { worthAll } from './poziomy.js';
import { _t } from '../jezyk/t.js';

const BACK = 0.5, // tyle materiałów daje się odzyskać
  PAL = 60, // tyle mieści paleta
  FREE = { mown: 1, plot: 1, sc_plan: 1 }; // to znika pod budynkiem samo, a ułożona ścieżka wraca do torby
export const under = (p) => !p || !!FREE[p.t] || !!PATHS[p.t];

export class Raze {
  /* ---------- burzenie ---------- */
  // powód, dla którego nie można burzyć, albo nic
  razeNo(b) {
    if (this.s.blk && this.s.blk.b === b.i) return _t('Statek właśnie zabiera ładunek z tego silosu. Poczekaj, aż odpłynie.');
    if (b.st && bulk(b.st) > 0) return _t('Najpierw opróżnij budynek, bo zawartość by przepadła.');
    return null;
  }
  // co wróci: połowa wszystkiego, co poszło na budowę i rozbudowy, a materiał z niedokończonej rozbudowy cały
  razeGives(b, all) {
    const o = {};
    for (const [m, n] of Object.entries(worthAll(b))) o[m] = Math.floor(n * (all ? 1 : BACK));
    for (const [m, n] of Object.entries((b.up && b.up.m) || {})) inc(o, m, n);
    return Object.fromEntries(Object.entries(o).filter((e) => e[1] > 0));
  }
  c_raze(pl, i) {
    const b = this.s.bld.find((q) => q.i === i);
    if (!b || b.s < 4 || !BL.inside(b, pl.x, pl.z, -8)) return;
    const no = this.razeNo(b);
    if (no) return this.say('to', pl.id, no);
    const [cx, cz] = BL.centre(b),
      [w, d] = BL.size(b.t, b.r),
      give = this.razeGives(b, this.fast(pl));
    this.s.bld.splice(this.s.bld.indexOf(b), 1);
    inc(this.s.plans, b.t);
    (this.s.rz ||= []).push([b.t, b.x, b.z]);
    if (this.s.rz.length > 60) this.s.rz.shift();
    // materiały zostają na miejscu: małe ilości w workach, większe na paletach
    let k = 0;
    const cols = Math.max(1, Math.floor((w - 0.6) / 1.3)),
      rows = Math.max(1, Math.floor((d - 0.6) / 1.3));
    for (const [m, n] of Object.entries(give))
      for (let left = n; left > 0; k++) {
        const pal = left > sackCap(['mat', m]),
          q = Math.min(left, pal ? PAL : left),
          u = k % (cols * rows),
          x = cx + ((u % cols) - (cols - 1) / 2) * 1.3,
          z = cz + (Math.floor(u / cols) - (rows - 1) / 2) * 1.3;
        left -= q;
        const e = this.addLoad(pal ? { ty: 'pal', l: [['mat', m, q]], lk: 'box', e: 0 } : { ty: 'sack', l: [['mat', m, q]] }, x, z);
        if (pal) this.relook(e);
      }
    this.settle();
    this.netChanged?.();
    for (let j = 0; j < 5; j++)
      this.say('fx', b.x + ((j * 0.37 + 0.2) % 1) * w, 0.5 + j * 0.3, b.z + ((j * 0.61 + 0.1) % 1) * d, 12, '#d9cdb8', 2.2, 0.16);
    this.say('toast', _t`${BUILDS[b.t].n}: zburzone. Plan wrócił do ciebie, a materiały leżą na miejscu.`);
    this.saveT = 99;
    this.tx('b', 's', 'g');
  }
  // przycisk w oknie budynku: praca z pierścieniem, jak każda inna
  razeStart(b) {
    const [x, z] = BL.centre(b),
      m = this.me.G.position;
    if (!BL.inside(b, m.x, m.z, -4)) return this.app.toast(_t('Podejdź do budynku, żeby go zburzyć.'));
    const a = this.mk('build', _t('Burzysz'), ['raze', b.i], { sub: BUILDS[b.t].n.toLowerCase(), x, z, once: 1, miss: null });
    a.time = Math.max(3, (a.time || 1) * 3 * (b.lv || 1));
    this.begin(a);
  }
  // gotowy budynek pod znacznikiem budowania
  razeAt() {
    if (!this.build || !this.tc0) return null;
    const [x, z] = this.tc0;
    const p = this.at(x, z);
    return p && p.t !== 'mown'
      ? null
      : this.s.bld.find((b) => b.s >= 4 && (b.f || null) === this.here && BL.inside(b, x + 0.5, z + 0.5, 0)) || null;
  }
  /* ---------- stawianie ---------- */
  // silos ma zawsze ten sam kierunek, bo rękaw musi sięgnąć statku
  rotP(k) {
    return k === 'silo' ? 0 : this.rot;
  }
  // co przeszkadza postawić budynek: [nazwa, x, z] dla każdej zajętej kratki
  blockers(t, x, z, r) {
    const [w, d] = BL.size(t, r),
      f = this.farmAt(x, z),
      o = [];
    for (let i = x; i < x + w; i++)
      for (let j = z; j < z + d; j++) {
        const L = this.isLand(i, j),
          p = this.at(i, j);
        if (!L) o.push([_t('woda'), i, j]);
        else if (L === 'quay' || L[0] === 'x') o.push([_t('nabrzeże'), i, j]);
        else if (this.farmAt(i, j) !== f) o.push([_t('brzeg innej wyspy'), i, j]);
        else if (!under(p)) o.push([this.what(0, p.t === 'bramb' ? { t: 'brama' } : p).toLowerCase(), i, j]);
        else if (this.R0.some((q) => i < q[2] && i + 1 > q[0] && j < q[3] && j + 1 > q[1])) o.push([_t('stoisko portowe'), i, j]);
      }
    for (const b of this.blds) {
      const [a, c] = BL.size(b.t, b.r);
      if (x < b.x + a + 1 && x + w > b.x - 1 && z < b.z + c + 1 && z + d > b.z - 1)
        o.push([_t`${BUILDS[b.t].n.toLowerCase()} (musi zostać kratka odstępu)`, b.x + a / 2 - 0.5, b.z + c / 2 - 0.5]);
    }
    return o;
  }
  siteWhy(t, x, z, r) {
    if (t === 'silo') {
      if (this.here) return _t('Silos może stać tylko na wyspie gospodarza, przy nabrzeżu.');
      const S = this.siloSites();
      if (S.ok.length) return _t('Silos zmieści się tylko na zielonym polu przy nabrzeżu.');
      return _t`Przy nabrzeżu nie ma wolnych 5 na 4 kratek. Najłatwiej zwolnić czerwone miejsce, przeszkadza: ${S.names}.`;
    }
    const l = [...new Set(this.blockers(t, x, z, r).map((e) => e[0]))];
    return l.length ? _t`Tu się nie zmieści. Przeszkadza: ${l.join(', ')}.` : _t('Tu się nie zmieści. Potrzeba pustego, równego miejsca.');
  }
  // wszystkie miejsca na silos; gdy żadne nie jest wolne, to najłatwiejsze do zwolnienia. Liczę najwyżej dwa razy na sekundę
  siloSites() {
    const c = this.sloC;
    if (c && this.t - c.t < 0.5 && this.t >= c.t) return c;
    const o = { t: this.t, ok: [], cells: new Map(), names: '' };
    let best = null;
    for (let x = 5; x <= 11; x++)
      for (let z = -12; z <= 11; z++) {
        if (!this.siloSpot(x, z)) continue;
        if (this.okSite('silo', x, z, 0)) {
          o.ok.push([x, z]);
          for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) o.cells.set(key(x + i, z + j), 1);
        } else if (!o.ok.length) {
          const l = this.blockers('silo', x, z, 0),
            n = l.reduce((s, e) => s + (e[0] === _t('woda') || e[0] === _t('nabrzeże') || e[0] === _t('stoisko portowe') ? 99 : 1), 0);
          if (!best || n < best.n) best = { n, l, x, z };
        }
      }
    if (!o.ok.length && best) {
      for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) o.cells.set(key(best.x + i, best.z + j), 0);
      o.names = [...new Set(best.l.map((e) => e[0]))].slice(0, 4).join(', ');
    }
    return (this.sloC = o);
  }
  // palec albo kursor blisko dobrego miejsca: silos sam do niego przyskakuje
  siloSnap([x, z]) {
    let b = null,
      s = 3.6;
    for (const q of this.siloSites().ok) {
      const d = Math.hypot(q[0] - x, q[1] - z);
      if (d < s) {
        s = d;
        b = q;
      }
    }
    return b || [x, z];
  }
  siloView(on) {
    const M = this.sloM;
    if (!on) {
      if (M) M.visible = false;
      return;
    }
    const S = this.siloSites();
    if (!M) {
      const g = new THREE.PlaneGeometry(0.94, 0.94).rotateX(-Math.PI / 2);
      this.sloM = new THREE.InstancedMesh(
        g,
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.38, depthWrite: false }),
        400,
      );
      this.sloM.frustumCulled = false;
      this.sloM.renderOrder = 9;
      this.root.add(this.sloM);
      return this.siloView(on);
    }
    M.visible = S.cells.size > 0;
    if (M.of === S) return;
    M.of = S;
    const m = new THREE.Matrix4(),
      c = new THREE.Color();
    let n = 0;
    for (const [k, v] of S.cells) {
      const [x, z] = k.split(',');
      M.setMatrixAt(n, m.makeTranslation(+x + 0.5, 0.07, +z + 0.5));
      M.setColorAt(n++, c.set(v ? '#7dff9a' : '#ff5a5a'));
    }
    M.count = n;
    M.instanceMatrix.needsUpdate = true;
    if (M.instanceColor) M.instanceColor.needsUpdate = true;
  }
}
