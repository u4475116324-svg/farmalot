// Ziemia: po deszczu mięknie i powoli schnie. Ciężkie maszyny grzęzną, aż się zakopią; utwardzona droga trzyma zawsze.
// Zakopaną maszynę wyciąga ciągnik na linie, można ją też odkopać albo podsypać żwirem. Wilgoć widać na ziemi i czują ją uprawy.
// Metody trafiają do klasy Game (patrz game.js).
import { PATHS } from '../dane/parts.js';
import { U, clamp, lerp } from '../grafika/engine.js';
import { VEH, BOX } from '../grafika/vehicles.js';
import { FL, R, V3, key, inc } from './wspolne.js';
import { soakAt, frostAt } from './time.js';
import { _t } from '../jezyk/t.js';

// jak miękka ziemia zatrzymuje maszynę: powyżej tej liczby zaczyna się zakopywać
const HOLD = { quad: 1.2, tractor: 2.05, loader: 0.72, combine: 0.62 },
  // bagno mięknie najbardziej, piach i skała prawie wcale
  SOFT = { swamp: 1.5, meadow: 1, forest: 0.95, autumn: 0.95, heath: 0.85, steppe: 0.75, rocky: 0.35, sand: 0.25, snow: 0.8 },
  ROPE = 2.6, // długość liny holowniczej
  STREW = 3, // tyle żwiru idzie pod koła
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const groundText = (w, ice) =>
  ice
    ? _t('ziemia zamarznięta, twarda')
    : w < 0.15
      ? _t('ziemia sucha')
      : w < 0.45
        ? _t('ziemia wilgotna')
        : w < 0.8
          ? _t('ziemia mokra, miejscami błoto')
          : _t('ziemia rozmokła, ciężkie maszyny się zakopują');

export class Soil {
  // wilgoć całej okolicy, 0..1; wynika z zegara jak pogoda
  runSoak(dt) {
    if ((this.skT = (this.skT || 0) - dt) <= 0) {
      this.skT = 2;
      this.soak = soakAt(this.s.tm || 0);
      this.ice = frostAt(this.s.tm || 0);
    }
    const w = this.ice ? 0 : this.soak;
    U.mud.value = lerp(U.mud.value, w, Math.min(1, dt * 0.8));
  }
  // jak grząsko jest w tym miejscu: 0 twardo, około 1 błoto, na bagnie więcej
  mudAt(x, z) {
    if (this.ice) return 0;
    const i = FL(x),
      j = FL(z),
      p = this.at(i, j);
    if (p && PATHS[p.t]) return p.t === 'sc_zwir' ? 0.08 * this.soak : 0;
    if (this.bAt(x, z)) return 0;
    let w = this.soak || 0,
      f = 1;
    if (p && p.t === 'plot') {
      if (p.w > 0) w = Math.max(w, 0.35);
      f = 1.2; // spulchniona ziemia
    }
    for (const q of this.wet) if (q[2] > 0 && Math.hypot(q[0] - x, q[1] - z) < q[2] + 1.2) w = Math.max(w, 0.5);
    const L = this.isLand(i, j);
    f *= L && L !== 'quay' ? (SOFT[this.GD.get(L)?.bio] ?? 1) : L ? 0 : 1;
    return w * f * (1 + 0.35 * this.wornAt(x, z)); // wyjeżdżona ziemia mięknie najbardziej
  }
  holdOf(v, tow) {
    const full = tow && (tow.bk || this.used(tow.i) > 0 || tow.st);
    return HOLD[v.t] * (tow ? (full ? 0.8 : 0.9) : 1);
  }
  // mnożnik prędkości w tej chwili; liczy też zakopywanie. Woła to runDrive u kierowcy
  grip(dt, v, tow, gas) {
    const soft = (this.soft = this.mudAt(v.dr === this.myId ? this.me.G.position.x : v.x, v.dr === this.myId ? this.me.G.position.z : v.z)),
      h = this.holdOf(v, tow);
    if (this.snkI !== v.i) {
      this.snkI = v.i;
      this.snk = 0;
      this.grc = 0;
    }
    if (v.dg) {
      // świeżo odkopany: chwila na wyjechanie
      v.dg = 0;
      this.snk = 0;
      this.grc = 7;
      this.send('mud', v.i, 2);
    }
    if (v.mk > 0) {
      this.snk = 1;
      if (soft < h * 0.7 && gas > 0.1) {
        v.mk = this.snk = 0;
        this.send('mud', v.i, 0);
      } else {
        this.vs *= 0.8;
        return 0;
      }
    }
    if (gas > 0.1 && this.grc > 0) this.grc -= dt;
    else if (soft > h) {
      if (Math.abs(this.vs) > 0.2) this.snk += dt * Math.min(0.45, 0.12 + 0.35 * (soft - h));
      if (this.snk > 0.25 && !this.snW) {
        this.snW = 1;
        this.app.toast(_t('Koła grzęzną! Zawróć na twardsze albo na żwir, zanim się zakopie.'));
      }
      if (this.snk >= 1) {
        this.snk = 1;
        v.mk = 1;
        this.send('mud', v.i, 1);
        this.app.toast(_t('Zakopany. Wyciągnie go ciągnik z liną, możesz też wysiąść i odkopać koła albo podsypać żwirem.'));
        return 0;
      }
    } else {
      this.snk = Math.max(0, this.snk - dt * 0.5);
      if (!this.snk) this.snW = 0;
    }
    let k = (1 - 0.35 * clamp((soft - 0.5 * h) / (0.5 * h))) * (1 - 0.65 * this.snk);
    const q = v.ln && this.ropeEnd(v);
    if (q && q.d > ROPE - 0.05) k *= q.u.mk > 0 ? 0.2 : 0.75; // ciągnie
    return k;
  }
  /* ---------- polecenia ---------- */
  c_mud(pl, i, on) {
    const v = this.veh(i);
    if (!v || v.dr !== pl.id) return;
    if (on === 2) v.dg = 0;
    else {
      v.mk = on ? 1 : 0;
      if (on) inc(this.st, 'bog');
    }
    this.tx('v');
  }
  c_dig(pl, i) {
    const v = this.veh(i);
    if (!v || !(v.mk > 0) || v.dr || Math.hypot(v.x - pl.x, v.z - pl.z) > 4) return;
    v.mk = 0;
    v.dg = 1;
    this.tx('v');
    this.say('to', pl.id, _t('Koła odkopane. Wsiadaj i od razu wyjedź na twardsze.'));
  }
  // żwir pod koła: zostaje jako kawałek drogi
  c_strew(pl, i) {
    const v = this.veh(i),
      t = 'sc_zwir';
    if (!v || !(v.mk > 0) || v.dr || Math.hypot(v.x - pl.x, v.z - pl.z) > 4 || (this.s.inv[t] || 0) < STREW) return;
    inc(this.s.inv, t, -STREW);
    let n = STREW;
    for (const d of [0, 1, -1, 2]) {
      const x = FL(v.x + Math.sin(v.r) * d),
        z = FL(v.z + Math.cos(v.r) * d);
      if (n < 1 || PATHS[this.at(x, z)?.t] || !this.pathOk(x, z, t)) continue;
      this.C.set(key(x, z), { t, r: 0, b: this.t });
      this.tc(x, z);
      n--;
    }
    v.mk = 0;
    v.dg = 1;
    this.tx('v', 's');
    this.say('fx', v.x, 0.1, v.z, 8, PATHS[t].c, 1.2, 0.1);
  }
  c_towln(pl, i, u) {
    const v = this.veh(i),
      w = this.veh(u);
    if (!v || !w || v === w || v.dr !== pl.id || v.t !== 'tractor' || v.h || v.ln || !VEH[w.t].sp || !(this.s.tools.rope > 0)) return;
    if (w.ln || this.roped(w.i) || Math.hypot(v.x - w.x, v.z - w.z) > 7) return;
    // lina idzie do bliższego końca maszyny
    const hx = v.x - Math.sin(v.r) * VEH[v.t].hitch,
      hz = v.z - Math.cos(v.r) * VEH[v.t].hitch,
      at = (e) => Math.hypot(w.x + Math.sin(w.r) * BOX[w.t][1] * e - hx, w.z + Math.cos(w.r) * BOX[w.t][1] * e - hz);
    v.le = at(1) <= at(-1) ? 1 : -1;
    v.ln = u;
    this.tx('v');
  }
  c_unln(pl, i) {
    const v = this.veh(i);
    if (!v || !v.ln || Math.hypot(v.x - pl.x, v.z - pl.z) > 6) return;
    v.ln = 0;
    this.tx('v');
  }
  /* ---------- lina ---------- */
  roped(i) {
    return this.s.veh.find((q) => q.ln === i);
  }
  ropeEnd(v, x, z, r) {
    const u = this.veh(v.ln),
      T = this.VV.get(v.i)?.G,
      m = u && this.VV.get(u.i)?.G;
    if (!m || !T) return null;
    if (x === undefined) [x, z, r] = [T.position.x, T.position.z, T.rotation.y];
    const H = VEH[v.t].hitch,
      l = BOX[u.t][1] * (v.le || 1),
      hx = x - Math.sin(r) * H,
      hz = z - Math.cos(r) * H,
      px = m.position.x + Math.sin(m.rotation.y) * l,
      pz = m.position.z + Math.cos(m.rotation.y) * l;
    return { u, m, l, hx, hz, px, pz, d: Math.hypot(hx - px, hz - pz) };
  }
  // czy lina pozwala stanąć ciągnikowi w tym miejscu
  ropeOk(v, x, z, r) {
    if (!v.ln) return true;
    const a = this.ropeEnd(v, x, z, r);
    if (!a || a.d < ROPE + 0.35) return true;
    const q = this.me.G.position;
    return a.d <= this.ropeEnd(v, q.x, q.z, this.me.G.rotation.y).d + 1e-4;
  }
  // holowana maszyna jedzie za ciągnikiem, gdy lina jest napięta
  viewTow(dt) {
    for (const v of this.s.veh) {
      if (!v.ln) continue;
      const a = this.ropeEnd(v);
      if (!a || a.d > 9) {
        if (this.auth && !(this.veh(v.ln) && a === null)) {
          v.ln = 0;
          this.tx('v');
        }
        continue;
      }
      const { u, m } = a,
        g = m.position;
      let mv = Math.max(0, a.d - ROPE);
      if (u.mk > 0) mv = Math.min(mv, 0.55 * dt);
      if (mv > 1e-4) {
        const px = a.px + ((a.hx - a.px) / a.d) * mv,
          pz = a.pz + ((a.hz - a.pz) / a.d) * mv,
          e = Math.sign(a.l);
        let r = Math.atan2((px - g.x) * e, (pz - g.z) * e);
        r = m.rotation.y + clamp(wrap(r - m.rotation.y), -3 * dt, 3 * dt);
        const x = px - Math.sin(r) * a.l,
          z = pz - Math.cos(r) * a.l;
        if (this.free(x, z, VEH[u.t].rad * 0.7, 3) || !this.free(g.x, g.z, VEH[u.t].rad * 0.7, 3)) {
          const VM = this.VV.get(u.i);
          m.drive((x - g.x) * Math.sin(r) + (z - g.z) * Math.cos(r));
          VM.sp = mv / Math.max(dt, 0.001);
          g.x = x;
          g.z = z;
          m.rotation.y = r;
          if (u.mk > 0 && this.auth) {
            u.mk = Math.max(0, u.mk - mv / 1.3);
            if (!u.mk) {
              u.dg = 0;
              inc(this.st, 'pullout');
              this.tx('v');
              this.say('fx', x, 0.2, z, 10, '#5b3d26', 2, 0.12);
              if (v.dr) this.say('to', v.dr, _t('Wyciągnięty! Zaciągnij go na twarde i odczep linę.'));
            }
          }
          if (u.mk > 0 && R() < dt * 14) this.splash(x, z, r);
        }
      }
      if (this.auth) {
        u.x = g.x;
        u.z = g.z;
        u.r = m.rotation.y;
      }
    }
  }
  // końce lin do narysowania
  towRopes() {
    const o = [];
    for (const v of this.s.veh) {
      const a = v.ln && this.ropeEnd(v);
      if (a) o.push([V3(a.hx, 0.5, a.hz), V3(a.px, 0.45, a.pz)]);
    }
    return o;
  }
  splash(x, z, r, s = 1) {
    this.app.fx.add(
      x - Math.sin(r) * 0.8 * s,
      0.1,
      z - Math.cos(r) * 0.8 * s,
      (R() - 0.5) * 1.2,
      1.1 + R(),
      (R() - 0.5) * 1.2,
      '#5b3d26',
      0.7,
      0.09,
      5,
      1,
    );
  }
  // jak głęboko siedzi maszyna, do rysowania
  sunk(v) {
    return v.mk > 0 ? 1 : v.dr === this.myId && this.snkI === v.i ? this.snk || 0 : 0;
  }
  /* ---------- przyciski ---------- */
  // z kabiny ciągnika: komu zaczepić linę
  scanTow(v) {
    if (v.t !== 'tractor' || v.h) return null;
    if (v.ln) {
      const u = this.veh(v.ln);
      return { label: _t('Odczep linę'), sub: u ? VEH[u.t].n.toLowerCase() : '', time: 0.4, cmd: ['unln', v.i], once: 1 };
    }
    let b = null,
      bd = 4.6;
    const m = this.me.G.position;
    for (const u of this.s.veh) {
      if (u === v || !VEH[u.t].sp || u.ln || this.roped(u.i)) continue;
      const g = this.VV.get(u.i)?.G.position,
        d = g ? Math.hypot(g.x - m.x, g.z - m.z) - (u.mk > 0 ? 1 : 0) : 99;
      if (d < bd) {
        bd = d;
        b = u;
      }
    }
    if (!b) return null;
    const n = VEH[b.t].n.toLowerCase();
    return this.s.tools.rope > 0
      ? { label: _t('Zaczep linę'), sub: b.mk > 0 ? n + _t(', zakopany') : n, time: 0.8, cmd: ['towln', v.i, b.i], once: 1, mk: b.mk }
      : {
          label: _t('Zaczep linę'),
          sub: _t('brak liny'),
          time: 0,
          miss: _t('Potrzebujesz liny. Zamów ją przy tablicy, w narzędziach.'),
          once: 1,
          mk: b.mk,
        };
  }
  // pieszo przy zakopanej maszynie
  digAct(v) {
    return (this.s.inv.sc_zwir || 0) >= STREW
      ? { label: _t('Podsyp żwir'), sub: _t`${STREW} z ${this.s.inv.sc_zwir}`, time: 2, cmd: ['strew', v.i], once: 1 }
      : { label: _t('Odkop'), sub: VEH[v.t].n.toLowerCase(), time: 9, cmd: ['dig', v.i], once: 1 };
  }
  // pasek u góry podczas jazdy
  mudTip() {
    const v = this.drv();
    if (!v || this.soft === undefined) return null;
    if (v.mk > 0) return [_t('Zakopany'), this.roped(v.i) ? _t('ciągnik cię wyciąga') : _t('ciągnik z liną, odkopanie albo żwir')];
    const h = this.holdOf(v, v.h && this.veh(v.h));
    if (this.snk > 0.02) return [_t('Grzęźnie'), _t`zakopany w ${Math.round(this.snk * 100)}%`];
    if (this.soft > h) return [_t('Za grząsko'), _t('szukaj twardszej drogi')];
    if (this.soft > h * 0.65) return [_t('Miękko'), _t('jedzie wolniej')];
    return null;
  }
  // uprawy: rozmokła ziemia spowalnia wzrost, wilgotna długo trzyma wodę, piach schnie szybciej
  soilOf(x, z) {
    const L = this.isLand(x, z);
    return (L && SOFT[this.GD.get(L)?.bio]) || 1;
  }
  soggy(x, z) {
    return !this.ice && this.soak * this.soilOf(x, z) > 0.95;
  }
}
