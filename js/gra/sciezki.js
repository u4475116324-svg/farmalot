// Ścieżki: plan od punktu do punktu, układanie z materiału przy sobie albo z palety obok, szybszy krok i jazda.
// Metody trafiają do klasy Game (patrz game.js).
import * as THREE from 'three';
import { PARTS, PATHS } from '../dane/parts.js';
import { FL, key, inc } from './wspolne.js';
import { NETB } from './instalacje.js';
import { _t } from '../jezyk/t.js';

const LONG = 60, // najdłuższy odcinek jednego planu
  YARD = 14, // największy bok placu
  DO3 = 3; // tyle kratek układa jedna czynność
export const isPath = (t) => !!PATHS[t];

export class Paths {
  // kratki prostego odcinka: kolejne stykają się bokami, więc da się po nich jechać
  pathCells(ax, az, bx, bz, w = 1) {
    const out = [],
      has = new Set(),
      put = (x, z) => {
        const k = key(x, z);
        if (!has.has(k)) {
          has.add(k);
          out.push([x, z]);
        }
      },
      dx = Math.sign(bx - ax),
      dz = Math.sign(bz - az),
      nx = Math.min(LONG, Math.abs(bx - ax)),
      nz = Math.min(LONG, Math.abs(bz - az)),
      lo = -FL((w - 1) / 2),
      hi = lo + w - 1;
    const wide = (x, z) => {
      for (let i = lo; i <= hi; i++) for (let j = lo; j <= hi; j++) put(x + i, z + j);
    };
    if (w === 4) {
      // cały plac od rogu do rogu
      for (let i = 0; i <= Math.min(YARD - 1, Math.abs(bx - ax)); i++)
        for (let j = 0; j <= Math.min(YARD - 1, Math.abs(bz - az)); j++) put(ax + i * dx, az + j * dz);
      return out;
    }
    let x = ax,
      z = az,
      i = 0,
      j = 0;
    wide(x, z);
    while (i < nx || j < nz) {
      if (j >= nz || (i < nx && (i + 0.5) * nz <= (j + 0.5) * nx)) {
        x += dx;
        i++;
      } else {
        z += dz;
        j++;
      }
      wide(x, z);
    }
    return out;
  }
  pathOk(x, z, t) {
    if (NETB[t]) return this.netOk(x, z, t);
    const p = this.at(x, z);
    if (p && (p.t === 'sc_plan' || PATHS[p.t])) return p.t !== t && p.k !== t;
    return !(p && p.c) && this.okCell(x, z, 'sc_plan'); // uprawy ścieżka omija
  }
  c_path(pl, t, ax, az, bx, bz, w) {
    if (!PATHS[t] || ![ax, az, bx, bz].every(Number.isInteger)) return;
    const f = this.farmAt(ax + 0.5, az + 0.5),
      now = this.fast(pl);
    let n = 0;
    for (const [x, z] of this.pathCells(ax, az, bx, bz, Math.min(4, Math.max(1, w | 0)))) {
      if (this.farmAt(x + 0.5, z + 0.5) !== f || !this.pathOk(x, z, t)) continue;
      const o = this.at(x, z);
      if (o && PATHS[o.t]) inc(this.s.inv, o.t); // stara nawierzchnia wraca do torby
      this.C.set(key(x, z), now ? { t, r: 0, b: this.t } : { t: 'sc_plan', k: t, r: 0 });
      this.tc(x, z);
      n++;
    }
    if (!n) return this.say('to', pl.id, _t('Tędy ścieżka nie przejdzie. Wybierz wolne kratki.'));
    this.tx('s');
    if (!now)
      this.say(
        'to',
        pl.id,
        _t`Plan gotowy: ${n} kratek. Potrzeba tyle samo sztuk: ${PARTS[t].n.toLowerCase()}. Stań obok i wybierz „Ułóż”.`,
      );
  }
  // ile materiału na ścieżkę jest w torbie i w ładunkach obok
  pathStock(t, x, z) {
    let n = this.v.inv[t] || 0;
    for (const b of this.pathLoads(x, z)) for (const e of b.l) if (e[0] === 'inv' && e[1] === t) n += e[2];
    return n;
  }
  pathLoads(x, z) {
    return this.s.bags.filter((b) => {
      if (!b.l || (b.on && b.on[0] === 'p')) return false;
      const [i, j] = this.where(b);
      return Math.hypot(i - x, j - z) < 5;
    });
  }
  c_pave(pl, x, z) {
    const p = this.at(x, z);
    if (!p || p.t !== 'sc_plan') return;
    const t = p.k,
      l = [];
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const q = this.at(x + i, z + j);
        if (q && q.t === 'sc_plan' && q.k === t) l.push([Math.abs(i) + Math.abs(j), x + i, z + j]);
      }
    l.sort((a, b) => a[0] - b[0]);
    let n = 0;
    for (const [, i, j] of l.slice(0, DO3)) {
      if (this.s.inv[t] > 0) inc(this.s.inv, t, -1);
      else {
        let ok = 0;
        for (const b of this.pathLoads(x, z)) {
          const e = b.l.find((q) => q[0] === 'inv' && q[1] === t);
          if (!e) continue;
          if (--e[2] < 1) b.l.splice(b.l.indexOf(e), 1);
          this.trimLoad(b);
          this.tx('g');
          ok = 1;
          break;
        }
        if (!ok) break;
      }
      this.C.set(key(i, j), { t, r: 0, b: this.t });
      this.tc(i, j);
      n++;
    }
    if (!n) return;
    inc(this.st, 'pave', n);
    this.tx('s');
    this.say('fx', x + 0.5, 0.08, z + 0.5, 6, PATHS[t].c, 1, 0.09);
  }
  // usuwa cały połączony plan
  c_unpath(pl, x, z) {
    const st = [[x, z]];
    let n = 0;
    while (st.length && n < 600) {
      const [i, j] = st.pop(),
        p = this.at(i, j);
      if (!p || p.t !== 'sc_plan') continue;
      this.C.delete(key(i, j));
      this.tc(i, j);
      n++;
      st.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
  }
  c_mkpath(pl, t) {
    const d = PATHS[t];
    if (!d) return;
    for (const m in d.craft) if ((this.s.mat[m] || 0) < d.craft[m]) return;
    for (const m in d.craft) inc(this.s.mat, m, -d.craft[m]);
    inc(this.s.inv, t, d.make);
    this.tx('s');
    this.say('to', pl.id, _t`${PARTS[t].n}: gotowe ${d.make} sztuk.`);
  }
  scanPlan(c, p, x, z, X, Z) {
    const n = this.pathStock(p.k, X, Z),
      name = PARTS[p.k].n.toLowerCase();
    c(
      X,
      Z,
      0.1,
      n > 0
        ? this.mk('pave', _t('Ułóż'), ['pave', x, z], { sub: _t`${name}, masz ${n}` })
        : {
            label: _t('Ułóż'),
            sub: _t('brak materiału'),
            miss: _t`Brakuje: ${name}. Kup przy tablicy albo zrób w warsztacie. Paleta z materiałem może stać obok.`,
            time: 1,
          },
      0,
      { label: _t('Usuń plan'), sub: '', time: 0.4, cmd: ['unpath', x, z], once: 1 },
    );
  }
  // na ułożonej ścieżce idzie się i jeździ szybciej, na wydeptanej trochę
  roadAt(x, z) {
    const p = this.at(FL(x), FL(z));
    return p && PATHS[p.t] ? PATHS[p.t].fast : 1 + 0.04 * this.wornAt(x, z);
  }
  /* ---------- wybieranie początku i końca ---------- */
  pathPick(x, z) {
    const t = this.sel.slice(2);
    if (!this.pA) {
      // na położonej rurze albo kablu: wykopuję; nowy odcinek zaczyna się obok i sam się łączy
      if (NETB[t] && this.netAt(x, z, t)) return this.t < (this.laidT || 0) ? undefined : this.send('netoff', t, x, z);
      if (!this.pathOk(x, z, t))
        return this.app.toast(NETB[t] ? _t('Tu się nie da. Wskaż inną kratkę.') : _t('Tu nie zaczniesz ścieżki. Wybierz wolną kratkę.'));
      this.pA = [x, z];
      this.app.toast(_t('Początek zaznaczony. Wskaż koniec i naciśnij „Dotąd”.'));
      return;
    }
    this.laidT = this.t + 0.7; // podwójne kliknięcie nie wykopie tego, co właśnie ułożone
    if (NETB[t]) this.send('net', t, ...this.pA, x, z);
    else this.send('path', t, ...this.pA, x, z, (this.rot % 4) + 1);
    this.pA = null;
  }
  // kratki podglądu; widać je też na grządkach i w wysokiej trawie
  planM() {
    return (this.pvM ||= (() => {
      const m = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(0.9, 0.9).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false, depthTest: false }),
        900,
      );
      m.frustumCulled = false;
      m.renderOrder = 5;
      this.root.add(m);
      return m;
    })());
  }
  pathView(x, z) {
    // podgląd kratek od początku do celownika
    const M = this.planM();
    M.visible = true;
    const t = this.sel.slice(2),
      a = this.pA || [x, z],
      w = NETB[t] ? 1 : (this.rot % 4) + 1,
      k = [this.netV, ...a, x, z, w, t].join();
    if (k === this.pvK) return;
    this.pvK = k;
    const m = new THREE.Matrix4(),
      ok = new THREE.Color('#7dff9a'),
      no = new THREE.Color('#ff6a5a');
    let n = 0,
      good = 0;
    for (const [i, j] of this.pathCells(...a, x, z, w)) {
      if (n >= 900) break;
      const g = this.pathOk(i, j, t);
      if (g) good++;
      m.makeTranslation(i + 0.5, 0.07, j + 0.5);
      M.setMatrixAt(n, m);
      M.setColorAt(n++, g ? ok : no);
    }
    M.count = n;
    M.instanceMatrix.needsUpdate = true;
    if (M.instanceColor) M.instanceColor.needsUpdate = true;
    this.pvN = good;
  }
}
