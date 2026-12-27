// Zwierzęta na wyspach: ruch, potrzeby, zagrody i rysowanie.
// Metody trafiają do klasy Game (patrz game.js).
// Świat gry. Gospodarz (albo gra solo) liczy wszystko; goście wysyłają polecenia i dostają wyniki.
import { TEMPO } from './time.js';
import { Geo, M, clamp, lerp, turnTo } from '../grafika/engine.js';
import { PARTS, Batch } from '../dane/parts.js';
import { KINDS, aniName } from '../dane/data.js';
import { XB } from './wild.js';
import { Herd } from './herd.js';
import { rig } from '../grafika/fauna.js';
import { look } from '../genetyka/genes.js';
import { R, V3, key, un, FL, small, GIRTH, PEN } from './wspolne.js';
import { _t } from '../jezyk/t.js';

const NONE = [0, 0];
const CELL = 2.4, // bok kratki, w której szukam sąsiadów
  // koła ciała od zadu do głowy: środek wzdłuż tułowia i promień, w ułamkach GIRTH (zmierzone na modelach)
  SHAPE = {
    cow: [-0.47, 0.58, 0.56, 0.58, 1.33, 0.45],
    cowred: [-0.47, 0.57, 0.56, 0.57, 1.3, 0.45],
    horse: [-0.53, 0.52, 0.61, 0.52, 1.6, 0.45],
    pony: [-0.5, 0.58, 0.6, 0.58, 1.65, 0.45],
    alpaca: [-0.42, 0.78, 0.47, 0.78, 1.23, 0.4],
    sheep: [-0.27, 0.92, 0.27, 0.92, 1.14, 0.46],
    goat: [-0.46, 0.56, 0.46, 0.56, 1.15, 0.5],
    pig: [-0.46, 0.58, 0.46, 0.58, 1.35, 0.48],
    hen: [-0.45, 0.9, 0.23, 0.9, 1.2, 0.5],
    hen2: [-0.45, 0.9, 0.23, 0.9, 1.2, 0.5],
    duck: [-0.45, 0.9, 0.23, 0.9, 1.3, 0.5],
    dog: [-0.5, 0.5, 0.5, 0.5, 1.5, 0.65],
    cat: [-0.55, 0.5, 0.5, 0.5, 1.3, 0.55],
  };
export class Animals {
  // najbliższe wolne miejsce, do 2,4 m stąd
  freeNear(x, z, r, who) {
    for (const d of [0.05, 0.1, 0.18, 0.3, 0.45, 0.65, 0.9, 1.3, 1.8, 2.4])
      for (let i = 0; i < 12; i++) {
        const u = i * 0.5236,
          a = x + Math.sin(u) * d,
          b = z + Math.cos(u) * d;
        if (this.free(a, b, r + 0.01, who)) return [a, b];
      }
    return null;
  }
  // czy da się tam dojść prosto, bez przechodzenia przez płot
  clearTo(a, x, z, r, who) {
    const n = Math.ceil(Math.hypot(x - a.x, z - a.z) / 0.3);
    for (let i = 1; i <= n; i++) if (!this.free(a.x + ((x - a.x) * i) / n, a.z + ((z - a.z) * i) / n, r, who)) return false;
    return true;
  }
  /* ================= zwierzęta ================= */
  simAnimals(dt) {
    // tylko gospodarz
    const P = [this.pl(this.myId), ...[...this.O.keys()].map((i) => this.pl(i))].filter(Boolean);
    this.runLures(dt, P);
    this.carsNow(dt);
    const dogs = this.s.ani.filter((a) => a.k === 'dog'),
      T0 = (this.sf = (this.sf || 0) + 1),
      D0 = dt,
      far = (this.cr || 40) + 2;
    for (const a of [...this.s.ani]) {
      let dt = D0;
      if (this.mvN && this.moving(a.x, a.z)) {
        a.v = 0;
        continue;
      }
      if (!a.held && !a.ride && !a.rope && !a.fo && P.every((p) => Math.abs(p.x - a.x) > far || Math.abs(p.z - a.z) > far)) {
        a.sk = (a.sk || 0) + D0;
        if ((T0 + a.i) % 4) continue;
        dt = a.sk;
      }
      a.sk = 0; // kogo nikt nie widzi, tego liczę cztery razy rzadziej
      const D = KINDS[a.k],
        sm = small(a.k),
        rr = sm ? 0.18 : a.ag !== undefined ? 0.26 : 0.36;
      let v = 0,
        go = null,
        lu = null,
        sp = D.sp * (a.s < 1 ? 1.2 : 1),
        who = 1;
      a.eat = 0;
      a.eag = Math.max(0, (a.eag || 0) - dt);
      const cd = 0.35 + 0.9 * this.cond(a),
        grown = a.ag === undefined;
      if (grown) a.mk = Math.max(0, (a.mk ?? 25) - (dt / TEMPO) * (this.sheltered(a) ? 1.6 : 1) * cd * this.prod(a));
      if (a.ride) {
        a.eat = 0;
        continue;
      }
      if (a.wild && a.sn !== undefined && a.x > XB) {
        this.wildStep(a, dt, P);
        continue;
      }
      if ((this.CA.length || a.zt > 0 || a.cvT > 0) && this.mind(a, dt)) continue;
      if (a.held) {
        const p = P.find((q) => q.id === a.held);
        if (!p) {
          a.held = null;
          continue;
        }
        if (a.fr && this.restless(a, p, dt)) continue;
        a.x = p.x + Math.sin(p.r) * 0.42;
        a.z = p.z + Math.cos(p.r) * 0.42;
        a.r = p.r + 1.2;
        continue;
      }
      if (a.cvT > 0 && !a.rope) {
        // spod kół
        a.cvT -= dt;
        go = a.cv;
        sp = this.runSp(a);
        a.run = 0.4;
        a.tg = 0;
        a.w = 0.5;
        if (a.fo) who = 4;
      } else if (a.rope && (a.rope.p || a.rope.h)) {
        const p = this.leader(a, P),
          near = 1.5 + (p && p.l ? 0.3 + 0.8 * (p.n >> 1) : 0); // przypięte do siodła idą parami, jedna za drugą
        if (!p) {
          a.rope = null;
          this.tx('a');
          continue;
        }
        if (a.fr && this.restless(a, p, dt)) continue;
        who = 2;
        const d = Math.hypot(p.x - a.x, p.z - a.z);
        a.mt = (a.mt ?? 3) - dt;
        a.mul = Math.max(0, (a.mul || 0) - dt);
        if (a.w > 0) a.w -= dt;
        if (a.mt <= 0) {
          a.mt = 2.5 + R() * 4;
          if (
            a.eag <= 0 &&
            R() <
              (p.l ? 0.3 : 1) * ((1 - a.T) * (D.stub || 0.6) + 0.06) * (dogs.some((q) => Math.hypot(q.x - a.x, q.z - a.z) < 9) ? 0.35 : 1)
          ) {
            a.mul = 1.2 + R() * 2.2;
            a.side = R() * 6.28;
            this.say('pop', a.x, 1.6, a.z, [_t('uparła się'), _t('ani kroku'), _t('ciągnie w bok'), _t('skubie trawę')][FL(R() * 4)]);
          }
        }
        if (a.mul > 0) {
          if (d > 3) {
            go = [p.x, p.z];
            sp = 0.7;
          } else if (Math.sin(a.side * 9) > 0 && d < 2.8) {
            go = [a.x + Math.cos(a.side), a.z + Math.sin(a.side)];
            sp = D.sp * 1.4;
          } else a.eat = 1;
        } else if (d > near) {
          go = [p.x, p.z];
          sp = Math.min(p.l ? Math.max(3.4, p.v * 1.15) : a.eag > 0 ? 4.6 : 3.4, 0.6 + (d - near + 0.1) * 3);
        }
        a.T = Math.min(1, a.T + dt * 0.004);
        if (d > (p.l ? 7.5 : 5)) {
          a.snap = (a.snap || 0) + dt;
          if (a.snap > (p.l ? 2.5 : 1)) {
            a.rope = null;
            a.snap = 0;
            a.w = 1;
            this.tx('a');
            this.say('to', p.id, p.l ? _t`${aniName(a)}: lina odpięła się od siodła.` : _t('Lina wyślizgnęła się z ręki.'));
          }
        } else a.snap = 0;
      } else if (a.fo && P.some((q) => q.id === a.fo)) {
        // pies i kot: każde ma swoje miejsce za graczem, żeby nie wchodzić sobie w drogę
        const p = P.find((q) => q.id === a.fo),
          n = this.s.ani.filter((q) => q.fo === a.fo && q.i < a.i).length,
          an = p.r + Math.PI + (n % 2 ? -1 : 1) * (0.62 + 0.4 * (n >> 1)),
          rd = (D.big ? 1.9 : 1.3) + 0.45 * (n >> 1),
          tx = p.x + Math.sin(an) * rd,
          tz = p.z + Math.cos(an) * rd,
          d = Math.hypot(tx - a.x, tz - a.z),
          dp = Math.hypot(p.x - a.x, p.z - a.z),
          mv = p.v > 0.3;
        who = 4;
        if (!a.mv && (mv ? d > 0.75 : dp > 2.5 || dp < 0.55)) a.mv = 1;
        if (a.mv && (d < 0.28 || (!mv && dp < 1.9 && dp > 0.95))) a.mv = 0;
        if (a.mv) {
          go = [tx, tz];
          sp = clamp(mv ? p.v + (d - 0.5) * 2 : d * 2.2, 0.8, 9);
        } else a.r = turnTo(a.r, Math.atan2(p.x - a.x, p.z - a.z), dt * 1.6);
        if (dp > 22 || (a.lost = dp > 4 && a.vs < 0.3 ? (a.lost || 0) + dt : 0) > 2.5) {
          a.x = tx;
          a.z = tz;
          a.lost = 0;
        }
      } else if (this.lures && this.lures.size && !a.rope && (lu = this.lured(a, P))) {
        a.zz = 0;
        a.run = 0;
        a.tg = 0;
        a.w = 0.4;
        who = a.wild ? 1 : 2;
        if (lu.d > 0.5) {
          go = [lu.x, lu.z];
          sp = clamp(0.5 + lu.d * 1.3, 0.6, a.wild ? 1.7 : 3.4);
        } else a.r = turnTo(a.r, Math.atan2(lu.p.x - a.x, lu.p.z - a.z), dt * 3);
      } else {
        const tied = a.rope;
        a.run = Math.max(0, (a.run || 0) - dt);
        if (a.wild || a.esc)
          for (const p of P) {
            const d = Math.hypot(p.x - a.x, p.z - a.z),
              lim = (p.v < 1.8 ? 1.2 : 3.9) * (1 - a.T * 1.3);
            if (d < lim && a.eag <= 0 && !(a.w > 0 && a.run <= 0 && p.v < 0.1)) {
              const u = Math.atan2(a.x - p.x, a.z - p.z) + (R() - 0.5) * 1.2;
              a.tx = a.x + Math.sin(u) * 4;
              a.tz = a.z + Math.cos(u) * 4;
              a.w = 0;
              a.run = 1.1;
            }
          }
        if (tied && Math.hypot(a.x - tied.x, a.z - tied.z) > 3.2) {
          // lina ma swoją długość: zwierzę, które odeszło za daleko, wraca do słupka
          const q = this.freeNear(tied.x, tied.z, rr, who);
          if (q) [a.x, a.z] = q;
          a.tx = a.x;
          a.tz = a.z;
          a.w = 1;
        }
        const nv =
          tied && this.ck.night && !(a.run > 0)
            ? this.doze(a) // przywiązane śpi przy słupku
            : tied || a.esc || a.run > 0
              ? ((a.zz = 0), null)
              : a.wild || D.pet
                ? ((a.zz = this.ck.night && a.v < 0.05 && (D.pet || P.every((p) => Math.hypot(p.x - a.x, p.z - a.z) > 5)) ? 1 : 0),
                  a.zz ? 2 : null)
                : this.nav(a, dt);
        if (!nv) {
          if (a.w > 0) {
            a.w -= dt;
            a.eat = a.g ? 1 : 0;
            if (a.pk) {
              const p = this.find(a.pk[0], a.pk[1], 'plot');
              if (p && p.c && p.g > 0.15) {
                p.g -= dt * 0.04;
                a.eat = 1;
                if (!this.st.peck) {
                  this.st.peck = 1;
                  this.say('toast', _t('Kura dobiera się do grządek! Zanieś ją do zagrody.'));
                }
              }
            }
            if (a.w <= 0) {
              a.pk = null;
              const q = tied ? 1.7 : 5,
                ox = tied ? a.rope.x : a.x,
                oz = tied ? a.rope.z : a.z;
              let P0 = null;
              {
                const P = (P0 = tied || a.wild ? null : this.penOf(a.x, a.z));
                for (let g = 0; g < 8; g++) {
                  a.tx = ox + (R() - 0.5) * q * 2;
                  a.tz = oz + (R() - 0.5) * q * 2;
                  if (tied ? this.clearTo(a, a.tx, a.tz, rr, who) : !P || this.penOf(a.tx, a.tz) === P) break;
                  if (tied) [a.tx, a.tz] = [a.x, a.z];
                }
                if (!tied && !D.pet && R() < 0.3) {
                  const l = this.s.ani.filter(
                      (q) => q !== a && q.k === a.k && !q.held && Math.abs(q.x - a.x) < 9 && Math.abs(q.z - a.z) < 9,
                    ),
                    q = l[FL(R() * l.length)];
                  if (q) {
                    const u = R() * 6.28,
                      e = sm ? 0.8 : 1.6,
                      x = q.x + Math.sin(u) * e,
                      z = q.z + Math.cos(u) * e;
                    if (!P || this.penOf(x, z) === P) {
                      a.tx = x;
                      a.tz = z;
                    }
                  }
                }
                if (P && (a.n1 < 0.8 || a.n2 < 0.8) && R() < 0.55)
                  for (const k of P.cells) {
                    const p = this.C.get(k);
                    if (p && p.f > 0 && ((p.t === 'trough' && a.n1 < 0.8) || (p.t === 'poidlo' && a.n2 < 0.8))) {
                      const [x, z] = un(k),
                        u = R() * 6.28;
                      a.tx = x + 0.5 + Math.sin(u) * 0.95;
                      a.tz = z + 0.5 + Math.cos(u) * 0.95;
                      break;
                    }
                  }
              }
              if (!tied && !a.wild) this.greener(a, P0);
              if (KINDS[a.k].g === _t('kury') && !tied && R() < (a.n1 < 0.55 ? 0.35 : 0.06)) {
                let b = 8,
                  best = null;
                for (const [ks, p] of this.C)
                  if (p.t === 'plot' && p.c && p.g > 0.3) {
                    const [x, z] = un(ks);
                    if (dogs.some((q) => Math.hypot(q.x - x, q.z - z) < 10)) continue;
                    const d = Math.hypot(x + 0.5 - a.x, z + 0.5 - a.z) + R() * 2;
                    if (d < b) {
                      b = d;
                      best = [x, z];
                    }
                  }
                if (best) {
                  a.tx = best[0] + 0.3 + R() * 0.4;
                  a.tz = best[1] + 0.3 + R() * 0.4;
                  a.wt = best;
                }
              }
            }
          } else go = [a.tx ?? a.x, a.tz ?? a.z];
          if (a.run > 0) sp = sm ? 4 : 3.6;
        } else if (nv === 2) a.w = Math.max(a.w || 0, 0.5);
        else {
          go = nv;
          who = 5;
          sp = D.sp * 1.35;
        }
      }
      const x0 = a.x,
        z0 = a.z;
      // wciśnięte w płot albo ścianę: najpierw cofa się na najbliższe wolne miejsce, nigdy na wylot
      let jam = !!go && !this.free(a.x, a.z, rr, who);
      if (jam) {
        const q = this.freeNear(a.x, a.z, rr, who);
        if (q) {
          go = q;
          sp = Math.max(sp, 1.2);
          a.vs = Math.max(a.vs || 0, 0.8);
        } else jam = false;
      }
      if (go) {
        const dx = go[0] - a.x,
          dz = go[1] - a.z,
          d = Math.hypot(dx, dz);
        if (who === 1) a.tg = (a.tg || 0) + dt;
        if ((!jam && d < (who === 1 && a.tg > 4 ? 0.45 : 0.12)) || (!jam && who === 1 && a.tg > 3 + 12 / D.sp)) {
          a.tg = 0;
          /* cel zajęty przez inne zwierzę albo nieosiągalny: nie krąż wokół niego bez końca */ if (!(a.rope && (a.rope.p || a.rope.h))) {
            a.w = sm ? 0.8 + R() * 3.4 : 2.5 + R() * 7;
            a.g = R() < 0.7;
            if (a.wt) {
              a.pk = a.wt;
              a.wt = null;
              a.w = 5;
            }
          }
        } else {
          const ang = jam ? a.r : Math.atan2(dx, dz),
            df = Math.abs(Math.atan2(Math.sin(ang - a.r), Math.cos(ang - a.r)));
          a.r = turnTo(a.r, ang, dt * (a.run > 0 || who === 4 ? 10 : 5));
          a.vs = lerp(a.vs || 0, sp * Math.max(0.15, Math.cos(Math.min(df, 1.5))), Math.min(1, dt * (a.run > 0 || who === 4 ? 9 : 4)));
          const near = clamp(d / 0.7),
            hx = jam ? dx / d : lerp(dx / d, Math.sin(a.r), near),
            hz = jam ? dz / d : lerp(dz / d, Math.cos(a.r), near),
            m = Math.min(d, a.vs * dt),
            nx = a.x + hx * m,
            nz = a.z + hz * m,
            home = !a.wild || this.isLand(FL(nx), FL(nz)) === a.L,
            stuck = !this.free(a.x, a.z, rr, who),
            okx = home && (stuck || this.free(nx, a.z, rr, who)),
            okz = home && (stuck || this.free(okx ? nx : a.x, nz, rr, who));
          if (okx) a.x = nx;
          if (okz) a.z = nz;
          if (okx || okz) v = a.vs;
          if (!okx && !okz) {
            if (who === 1 || who === 5) {
              a.w = 0.3 + R();
              a.wt = null;
            }
            a.run = 0;
          }
        }
      }
      if (who === 1 && v > 0 && Math.hypot(a.x - x0, a.z - z0) < v * dt * 0.35) {
        a.st = (a.st || 0) + dt;
        if (a.st > 0.4) {
          a.st = 0;
          a.run = 0;
          a.wt = null;
          a.w = 0.2 + R() * 0.8;
          v = 0;
        }
      } else a.st = 0; // dreptanie w miejscu przy płocie: wybierz inny cel
      if (!go) a.vs = 0;
      a.v = v;
      if (D.egg) {
        if (grown && a.sx !== 'm') a.egg = (a.egg ?? D.egg * R()) - (dt / TEMPO) * (this.sheltered(a) ? 1.8 : 1) * cd * this.prod(a);
        if (a.egg < 0) {
          a.egg = D.egg * (0.8 + R() * 0.5);
          if (!a.wild && this.s.items.filter((i) => i.k === 'egg' && this.farmAt(i.x, i.z) === this.farmAt(a.x, a.z)).length < 40) {
            this.s.items.push({ i: this.s.nid++, k: 'egg', x: a.x, z: a.z });
            this.tx('i');
          }
        }
      } else if (!a.wild && !D.pet) {
        a.dg = (a.dg ?? 60 * R()) - (dt / TEMPO) * (a.k === 'pig' ? 1.8 : 1) * (grown ? 1 : 0.5);
        if (a.dg < 0) {
          a.dg = 70 + R() * 40;
          const x = a.x - Math.sin(a.r) * 0.7,
            z = a.z - Math.cos(a.r) * 0.7,
            l = this.s.items.filter((i) => i.k === 'dung'),
            h = l.find((i) => (i.n || 1) < 12 && Math.hypot(i.x - x, i.z - z) < 1.8);
          if (h) {
            h.n = (h.n || 1) + 1;
            this.tx('i');
          } else if (l.length < 26 && this.isLand(FL(x), FL(z))) {
            this.s.items.push({ i: this.s.nid++, k: 'dung', n: 1, x, z });
            this.tx('i');
          }
        }
      }
      if (a.esc && a.x > PEN[0] && a.x < PEN[2] + 1 && a.z > PEN[1] && a.z < PEN[3] + 1) {
        a.esc = 0;
        this.st.back = 1;
        this.tx('s', 'a');
      }
    }
  }
  // nikt nie stoi w nikim: zwierzęta delikatnie się odpychają, a graczom ustępują
  spread(dt) {
    // co druga klatka wystarczy, z podwójnym krokiem
    this.spT = (this.spT || 0) + dt;
    if (dt < 0.024 && (this.spN = !this.spN)) return;
    dt = this.spT;
    this.spT = 0;
    const g = new Map(),
      L = [];
    for (const a of this.s.ani) {
      if (a.held || a.ride || (this.mvN && this.moving(a.x, a.z))) continue;
      a.br0 = GIRTH[a.k] * look(a.k, a.d).size * (a.ag === undefined ? 1 : 0.45 + 0.5 * a.ag);
      const k = FL(a.x / CELL) * 4096 + FL(a.z / CELL);
      let c = g.get(k);
      if (!c) g.set(k, (c = []));
      c.push(a);
      L.push(a);
    }
    const mv = (a, x, z) => {
        const w = a.fo ? 4 : a.rope ? 2 : a.stp || a.lv ? 5 : 1,
          nx = a.x + x,
          nz = a.z + z;
        if (this.free(nx, nz, small(a.k) ? 0.18 : 0.3, w)) {
          a.x = nx;
          a.z = nz;
        } else if (this.free(nx, a.z, 0.2, w)) a.x = nx;
        else if (this.free(a.x, nz, 0.2, w)) a.z = nz;
      },
      q = Math.min(0.5, dt * 7);
    for (const a of L)
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const c = g.get((FL(a.x / CELL) + i) * 4096 + FL(a.z / CELL) + j);
          if (c)
            for (const b of c)
              if (a.i < b.i) {
                let x = b.x - a.x,
                  z = b.z - a.z,
                  d = Math.hypot(x, z),
                  m = a.br0 + b.br0;
                if (d > 2.4 * m) continue;
                if (a.zz !== 2 && b.zz !== 2 && d > 0.05) {
                  // zad, przód i głowa każdego zwierzęcia osobno: liczy się ta para, która zachodzi najgłębiej
                  const A = SHAPE[a.k] || SHAPE.cow,
                    B = SHAPE[b.k] || SHAPE.cow,
                    as = Math.sin(a.r) * a.br0,
                    ac = Math.cos(a.r) * a.br0,
                    bs = Math.sin(b.r) * b.br0,
                    bc = Math.cos(b.r) * b.br0;
                  let deep = 0.01,
                    X = 0,
                    Z = 0,
                    D = 0,
                    M = 0;
                  for (let u = 0; u < 6; u += 2)
                    for (let w = 0; w < 6; w += 2) {
                      const dx = b.x + bs * B[w] - a.x - as * A[u],
                        dz = b.z + bc * B[w] - a.z - ac * A[u],
                        r = A[u + 1] * a.br0 + B[w + 1] * b.br0,
                        l = Math.hypot(dx, dz);
                      if (r - l > deep) {
                        deep = r - l;
                        X = dx;
                        Z = dz;
                        D = l;
                        M = r;
                      }
                    }
                  if (!M) continue;
                  x = X;
                  z = Z;
                  d = D;
                  m = M;
                }
                if (d >= m) continue;
                if (d < 0.02) {
                  const u = R() * 6.28;
                  x = Math.sin(u);
                  z = Math.cos(u);
                  d = 1;
                }
                const k = ((m - Math.min(d, m)) * q) / d,
                  sa = b.br0 / m,
                  sb = a.br0 / m;
                mv(a, -x * k * sa * 2, -z * k * sa * 2);
                mv(b, x * k * sb * 2, z * k * sb * 2);
              }
        }
    for (const p of [this.pl(this.myId), ...[...this.O.keys()].map((i) => this.pl(i))])
      if (p)
        for (const a of L) {
          const x = a.x - p.x,
            z = a.z - p.z,
            m = 0.24 + a.br0 * 0.85;
          if (Math.abs(x) > m || Math.abs(z) > m) continue;
          const d = Math.hypot(x, z);
          if (d < m && d > 0.01) {
            const k = ((m - d) * Math.min(1, dt * 10)) / d;
            mv(a, x * k, z * k);
          }
        }
  }
  sheltered(a) {
    if (a.hm !== undefined && this.homeOf(a)) return true;
    const b = this.bAt(a.x, a.z, 0.1);
    return !!b && b.s >= 4 && ((b.t === 'coop' && small(a.k)) || ((b.t === 'barn' || b.t === 'stable') && !small(a.k)));
  }
  viewAnimals(dt, t) {
    const fr = (this.avF = (this.avF || 0) + 1),
      rp = [],
      HD = (this.herd ||= new Herd(this.root));
    HD.begin();
    for (const a of this.s.ani) {
      let v = this.AV.get(a.i);
      const ml = a.sx === 'm' && a.ag === undefined;
      if (v && (v.ml !== ml || v.d !== a.d)) v = null;
      if (!v) {
        const G = rig(a.k, ml, a.d);
        v = { G, k: a.k, ml, d: a.d, o: {}, h: HD.adopt(a.k + (ml ? 'm' : ''), G) };
        if ((KINDS[a.k].milk && !ml) || KINDS[a.k].wool) {
          const g = new Geo(2);
          if (KINDS[a.k].wool) g.blob(0, 0, 0, 0.36, 0.3, 0.36, '#fffdf6');
          else {
            g.box(0, 0, 0, 0.22, 0.28, 0.22, '#ffffff');
            g.box(0, 0.27, 0, 0.13, 0.12, 0.13, '#4b93b8');
          }
          v.sign = g.mesh(M.solid, false);
          v.sh = HD.adopt('znak' + (KINDS[a.k].wool ? 'w' : 'm'), v.sign);
        }
        v.G.position.set(a.x, 0, a.z);
        this.AV.set(a.i, v);
      }
      v.fr = fr;
      const of = this.mvN ? this.dOff(a.x, a.z) : NONE,
        ax = a.x + of[0],
        az = a.z + of[1];
      const sc = (a.ag === undefined ? 1 : 0.42 + 0.5 * a.ag) * v.G.K.size;
      if (v.sc !== sc) v.G.scale.setScalar((v.sc = sc));
      const g = v.G.position,
        lx = g.x,
        lz = g.z;
      let sp = a.v || 0;
      if (!this.auth) {
        const k = Math.min(1, dt * 9),
          dx = ax - g.x,
          dz = az - g.z;
        if (Math.hypot(dx, dz) > 6) g.set(ax, 0, az);
        else {
          g.x += dx * k;
          g.z += dz * k;
        }
        sp = Math.min(4, Math.hypot(dx, dz) * 6);
        if (sp < 0.12) sp = 0;
      } else {
        g.x = ax;
        g.z = az;
      }
      v.G.visible = a.held || (g.x - this.cx) ** 2 + (g.z - this.cz) ** 2 < this.cr ** 2;
      if (a.ride) {
        const q = a.ride === this.myId ? this.me : this.O.get(a.ride);
        if (q) {
          const r = q.G.rotation.y;
          sp = q === this.me ? this.me.v || 0 : q.v || 0;
          g.set(q.G.position.x - Math.sin(r) * 0.05, q.G.position.y, q.G.position.z - Math.cos(r) * 0.05);
          v.G.rotation.y = r;
        }
      } else if (a.held) {
        const p = a.held === this.myId ? this.me.G : this.O.get(a.held)?.G;
        if (p) {
          const r = p.rotation.y;
          g.set(p.position.x + Math.sin(r) * 0.42, p.position.y + 0.42, p.position.z + Math.cos(r) * 0.42);
          v.G.rotation.y = r + 1.2;
        }
        sp = 0;
      } else {
        g.y = 0;
        v.G.rotation.y = turnTo(v.G.rotation.y, a.r, Math.min(1, dt * 10));
      }
      const pet = KINDS[a.k].pet;
      if (!a.ride && !a.held) {
        const w = Math.hypot(g.x - lx, g.z - lz) / Math.max(dt, 0.004);
        v.sp = lerp(v.sp || 0, w > 14 ? 0 : w, Math.min(1, dt * 12));
        sp = v.sp;
        v.idle = sp < 0.12 ? (v.idle || 0) + dt : 0;
        if (pet) {
          const r = v.G.rotation.y,
            c = (q) => {
              const p = this.C.get(key(FL(g.x + Math.sin(r) * q), FL(g.z + Math.cos(r) * q))),
                d = p && PARTS[p.t];
              return d && d.link && d.solid ? d.h : 0;
            },
            h = Math.max(c(0), sp > 1 ? c(0.45) : 0);
          v.hy = lerp(v.hy || 0, h ? h + 0.08 : 0, Math.min(1, dt * (h ? 16 : 9)));
          g.y = v.hy < 0.01 ? 0 : v.hy;
        }
      }
      if (v.G.visible) {
        v.o.sit = pet && v.idle > (a.k === 'cat' ? 1.2 : 2.2);
        v.o.ride = !!a.ride || !!a.sd;
        v.o.lie = (!!a.zz || a.zt > 0 || a.nt > 0) && !a.ride && !a.held;
        if (a.zz && pet) v.o.sit = 1;
        if (a.zz && R() < dt * 0.02 && (g.x - this.cx) ** 2 + (g.z - this.cz) ** 2 < 120)
          this.app.pop(g.x, KINDS[a.k].big ? 1.2 : 0.7, g.z, 'z z z');
        if (KINDS[a.k].wool) v.o.wool = a.ag === undefined ? 1 - clamp((a.mk ?? 25) / KINDS[a.k].wool) : 0.6;
        v.G.pose(dt, sp, !!a.eat, t, v.o);
        HD.add(v.h, v.G);
      }
      if (v.sign) {
        v.sign.visible = (a.mk ?? 25) <= 0 && !a.wild && !a.ride && a.ag === undefined;
        if (v.sign.visible) {
          v.sign.position.set(g.x, 1.6 + Math.sin(t * 3) * 0.07, g.z);
          v.sign.rotation.y = t;
          if (v.G.visible) HD.add(v.sh, v.sign);
        }
      }
      if (a.rope) {
        const h = KINDS[a.k].wool || a.k === 'goat' ? 0.55 : a.k === 'pig' ? 0.4 : 0.75,
          r = v.G.rotation.y,
          A = V3(g.x + Math.sin(r) * 0.42, h, g.z + Math.cos(r) * 0.42);
        let B;
        if (a.rope.p) {
          const p = a.rope.p === this.myId ? this.me.G : this.O.get(a.rope.p)?.G;
          if (p) {
            const q = p.rotation.y;
            B = V3(
              p.position.x + Math.sin(q) * 0.2 - Math.cos(q) * 0.27,
              p.position.y + 0.45,
              p.position.z + Math.cos(q) * 0.2 + Math.sin(q) * 0.27,
            );
          }
        } else if (a.rope.h) {
          const l = this.ani(a.rope.h),
            q = l && this.AV.get(a.rope.h)?.G;
          if (q) {
            const u = q.rotation.y;
            B = V3(q.position.x - Math.sin(u) * 0.3, this.saddle(l)[1] + 0.1, q.position.z - Math.cos(u) * 0.3);
          }
        } else B = V3(a.rope.x, 0.5, a.rope.z);
        if (B) rp.push([A, B]);
      }
    }
    if (this.AV.size > this.s.ani.length) for (const [i, v] of this.AV) if (v.fr !== fr) this.AV.delete(i);
    HD.end();
    rp.push(...this.towRopes());
    const S = 7,
      m = this.ropeM;
    let n = 0;
    const o = this.ropeO;
    const seg = (p, q) => {
      if (n >= 900) return;
      o.position.copy(p).lerp(q, 0.5);
      o.scale.set(0.045, 0.045, p.distanceTo(q) + 0.02);
      o.lookAt(q);
      o.updateMatrix();
      m.setMatrixAt(n++, o.matrix);
    };
    for (const l of this.lasP || []) for (let i = 1; i < l.length; i++) seg(l[i - 1], l[i]);
    for (const [A, B] of rp) {
      const d = A.distanceTo(B),
        sag = Math.max(0, 0.45 * (1 - d / 3.4));
      let p = A;
      for (let i = 1; i <= S; i++) {
        const u = i / S,
          q = V3(lerp(A.x, B.x, u), Math.max(0.05, lerp(A.y, B.y, u) - Math.sin(u * Math.PI) * sag), lerp(A.z, B.z, u));
        seg(p, q);
        p = q;
      }
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
    if (this.itD !== this.s.items) {
      this.itD = this.s.items;
      this.itN = -1;
    }
    const itk =
      this.mvN * 7e7 + this.s.items.reduce((q, e) => q + (e.n || 1), 0) * 31 + this.s.items.length + (this.s.items[0]?.i || 0) * 1000;
    if (this.itN !== itk) {
      this.itN = itk;
      for (const k of ['egg', 'dung']) {
        this.IB ||= {};
        this.IB[k] ||= new Batch(this.root, k);
        this.IB[k].set(
          this.s.items
            .filter((e) => e.k === k && !this.moving(e.x, e.z))
            .map((e) => ({
              x: e.x,
              y: this.bAt(e.x, e.z) ? 0.06 : 0,
              z: e.z,
              r: e.i,
              s: e.k === 'dung' ? 0.62 + 0.11 * Math.min(8, e.n || 1) : 1,
            })),
        );
      }
    }
  }
}
