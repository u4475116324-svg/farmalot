// Zwierzęta i jadące pojazdy: ucieczka spod kół i potrącenia. Liczy tylko gospodarz.
// Metody trafiają do klasy Game (patrz game.js).
import { KINDS, aniName, aniLow } from '../dane/data.js';
import { VEH } from '../grafika/vehicles.js';
import { look } from '../genetyka/genes.js';
import { clamp } from '../grafika/engine.js';
import { R, GIRTH, small, inc } from './wspolne.js';
import { _t } from '../jezyk/t.js';

// połowa szerokości i długości pojazdu, ciężar w kg i siła uderzenia
const BODY = {
    quad: [0.5, 0.65, 350, 1],
    tractor: [0.75, 1.1, 2500, 2],
    loader: [0.72, 1.3, 3500, 2],
    combine: [1.35, 1.6, 5000, 2.5],
    trailer: [0.7, 1.05, 700, 1.2],
    cart: [0.45, 0.6, 120, 0.7],
    baler: [0.9, 0.7, 900, 1.2],
    tipper: [0.75, 1.15, 900, 1.4],
    plough: [1.2, 0.3, 400, 1],
    seeder: [1.2, 0.35, 400, 1],
  },
  // najszybszy bieg gatunku, m/s
  RUN = { hen: 3.1, duck: 2.6, pig: 3.3, sheep: 3.9, goat: 4.6, cow: 3.4, horse: 6.6, pony: 5.6, alpaca: 4.6, dog: 6.2, cat: 6.4 },
  // ile sekund mija, zanim ruszy, i jak często w panice biegnie prosto przed maską zamiast w bok
  WAKE = {
    hen: [0.3, 0.4],
    duck: [0.45, 0.35],
    pig: [0.42, 0.2],
    sheep: [0.4, 0.35],
    goat: [0.25, 0.1],
    cow: [0.5, 0.12],
    horse: [0.3, 0.08],
    pony: [0.35, 0.1],
    alpaca: [0.4, 0.15],
    dog: [0.15, 0.08],
    cat: [0.1, 0.04],
  },
  kin = (a) => (KINDS[a.k].g === _t('krowy') ? 'cow' : KINDS[a.k].g === _t('kury') && a.k !== 'duck' ? 'hen' : a.k),
  SAFE = 2.2; // wolniej niż tyle zwierzę zostaje tylko odepchnięte

export class Crashes {
  // jadące pojazdy w tej klatce: miejsce, kierunek i prędkość
  carsNow(dt) {
    const L = (this.CA ||= []),
      M = (this.cM ||= new Map());
    L.length = 0;
    for (const v of this.s.veh) {
      if (!v.dr) continue;
      const [x, z, r] = this.vpose(v),
        fx = Math.sin(r),
        fz = Math.cos(r);
      let m = M.get(v.i);
      if (!m || Math.hypot(m.x - x, m.z - z) > 3) M.set(v.i, (m = { x, z, sp: 0 }));
      // swoją prędkość znam dokładnie, cudzą liczę z drogi
      m.sp =
        v.dr === this.myId ? this.vs || 0 : m.sp + (((x - m.x) * fx + (z - m.z) * fz) / Math.max(dt, 0.004) - m.sp) * Math.min(1, dt * 10);
      m.x = x;
      m.z = z;
      if (Math.abs(m.sp) < 0.4) continue;
      L.push({ v, id: v.dr, x, z, r, fx, fz, sp: m.sp, b: BODY[v.t] || BODY.quad });
      const u = v.h && this.veh(v.h),
        g = u && this.VV?.get(u.i)?.G;
      if (g) {
        const q = g.rotation.y;
        L.push({
          v: u,
          id: v.dr,
          x: g.position.x,
          z: g.position.z,
          r: q,
          fx: Math.sin(q),
          fz: Math.cos(q),
          sp: m.sp,
          b: BODY[u.t] || BODY.trailer,
          tow: 1,
        });
      }
    }
    return L;
  }
  runSp(a) {
    return (
      (RUN[kin(a)] || 3.6) * (0.75 + 0.25 * look(a.k, a.d).leg) * (0.45 + 0.55 * clamp((a.hl ?? 1) / 0.7)) * (a.ag === undefined ? 1 : 0.8)
    );
  }
  // Zwraca 1, gdy zwierzę leży po uderzeniu. Ustawia a.cv (dokąd uskoczyć), gdy coś nadjeżdża.
  mind(a, dt) {
    if (a.wild && a.x > 250) return 0;
    if (a.zt > 0) {
      // przewrócone: chwilę leży, a siła uderzenia jeszcze je przesuwa
      a.zt -= dt;
      a.v = 0;
      if (a.kx || a.kz) {
        const x = a.x + a.kx * dt,
          z = a.z + a.kz * dt;
        if (this.free(x, z, small(a.k) ? 0.18 : 0.34, 2)) {
          a.x = x;
          a.z = z;
        } else a.kx = a.kz = 0;
        const k = Math.max(0, 1 - dt * 4);
        a.kx *= k;
        a.kz *= k;
      }
      if (a.zt <= 0) {
        a.zt = a.kx = a.kz = 0;
        a.w = 0;
        a.run = 1.2;
        a.tx = a.x + (R() - 0.5) * 7;
        a.tz = a.z + (R() - 0.5) * 7;
        this.tx('a');
      }
      return 1;
    }
    let near = 0;
    const ra = (GIRTH[a.k] || 0.4) * (a.ag === undefined ? 1 : 0.7);
    for (const c of this.CA) {
      const dx = a.x - c.x,
        dz = a.z - c.z,
        v = Math.abs(c.sp),
        reach = 3 + v * 1.2;
      if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue;
      const s = Math.sign(c.sp),
        lon = dx * c.fx + dz * c.fz,
        lat = dx * c.fz - dz * c.fx,
        [hw, hl, kgV, pow] = c.b;
      if (Math.abs(lat) < hw + ra * 0.8 && Math.abs(lon) < hl + ra * 0.8) {
        const own = (a.v || 0) * (Math.sin(a.r) * c.fx + Math.cos(a.r) * c.fz) * s,
          rel = v - own;
        if (rel < SAFE) {
          // wolna jazda: zwierzę schodzi z drogi, nic mu się nie dzieje
          const k = Math.min(1, dt * 7) * (hw + ra * 0.8 - Math.abs(lat) + 0.06) * (lat < 0 ? -1 : 1),
            x = a.x + c.fz * k + c.fx * s * v * dt,
            z = a.z - c.fx * k + c.fz * s * v * dt;
          if (this.free(x, z, 0.2, 2)) {
            a.x = x;
            a.z = z;
          }
        } else if (!(a.hc > this.t) && !a.held) return this.crash(a, c, rel, s, kgV, pow);
      }
      if (a.rope || a.held || v < 0.8) continue;
      const ahead = lon * s - hl;
      if (ahead < -1 || Math.abs(lat) > hw + ra + 0.9 || ahead / v > 1.05) continue;
      near = 1;
      const [wake, panic] = WAKE[kin(a)] || [0.4, 0.15];
      if (!a.rc) {
        a.rw = wake * (0.5 + R() * 0.9) + (a.zz ? 0.6 : 0);
        a.pn = R() < panic;
      }
      a.rc = (a.rc || 0) + dt;
      if (a.rc < a.rw) continue; // zanim zauważy
      let q = lat >= 0 ? 1 : -1;
      if (Math.abs(lat) < 0.25) q = a.i % 2 ? 1 : -1;
      const go = (q) => [a.x + c.fz * q * 2.6 + c.fx * s * 0.9, a.z - c.fx * q * 2.6 + c.fz * s * 0.9];
      let t = go(q);
      if (!this.free(a.x + c.fz * q * 0.8, a.z - c.fx * q * 0.8, 0.25, 2)) t = go(-q);
      if (a.pn) t = [a.x + c.fx * s * 4 + c.fz * q * 0.7, a.z + c.fz * s * 4 - c.fx * q * 0.7];
      a.cv = t;
      a.cvT = 0.55;
      a.zz = 0;
    }
    if (!near) a.rc = Math.max(0, (a.rc || 0) - dt);
    return 0;
  }
  crash(a, c, rel, s, kgV, pow) {
    const kg = Math.max(1, a.kg || 50),
      pet = KINDS[a.k].pet,
      hurt = (0.8 * (rel - 2) ** 2 * pow) / (8 + kg ** 0.6),
      low = pet ? 0.15 : 0; // pies i kot zawsze wyjdą z tego żywe
    a.hc = this.t + 1.3;
    a.hl = Math.max(low, (a.hl ?? 1) - hurt);
    a.T = Math.max(0, a.T - 0.12 - hurt * 0.2);
    a.zt = Math.min(4, 0.9 + hurt * 3);
    const f = (rel * 0.9) / (1 + kg / 160);
    a.kx = c.fx * s * f;
    a.kz = c.fz * s * f;
    a.zz = 0;
    a.cvT = 0;
    this.say('bump', c.id, clamp(1 - (1.2 * kg) / (kg + kgV)));
    this.say('fx', a.x, 0.3, a.z, 8, '#d8c39a', 1.4, 0.12);
    this.tx('a', 's');
    if (a.hl <= 0) {
      this.gone(a, _t`${aniName(a)}: nie przeżyło potrącenia.`);
      return 2;
    }
    inc(this.st, 'hit');
    if (!c.tow || hurt > 0.05)
      this.say(
        'to',
        c.id,
        _t`Potrącone: ${aniLow(a)}. Zdrowie ${Math.round(a.hl * 100)}%.${a.hl < 0.5 ? _t(' Daj mu odpocząć, karmy i wody.') : ''}`,
      );
    return 1;
  }
  // zwierzę odchodzi na zawsze
  gone(a, text) {
    if (a.cg) this.unload(a);
    this.unsaddle(a);
    const i = this.s.ani.indexOf(a);
    if (i < 0) return;
    this.s.ani.splice(i, 1);
    inc(this.st, 'died');
    this.tx('a', 's');
    this.say('toast', text);
    delete this.s.cert[a.u];
    this.say('fx', a.x, 0.4, a.z, 12, '#d8d2cb', 1, 0.14);
  }
}
