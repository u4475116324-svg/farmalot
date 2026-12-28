// Gracz: ruch, skok, praca rękami i podpowiedź, co można teraz zrobić.
// Metody trafiają do klasy Game (patrz game.js).
// Świat gry. Gospodarz (albo gra solo) liczy wszystko; goście wysyłają polecenia i dostają wyniki.
import * as THREE from 'three';
import * as K from '../grafika/models.js';
import { goodModel } from '../grafika/goods.js';
import { clamp, lerp, turnTo, instDepth } from '../grafika/engine.js';
import { PARTS, SHOP } from '../dane/parts.js';
import { N, TOOLS, CROPS, GOODS, MATS, KINDS, BUILDS, STAGES, LANDS, COLORS, aniName, aniLow, aniWord, best } from '../dane/data.js';
import * as BL from '../grafika/buildings.js';
import { XB, EDGE } from './wild.js';
import { VEH } from '../grafika/vehicles.js';
import { seatY } from '../grafika/fauna.js';
import { plant, seedName } from '../genetyka/plants.js';
import { look } from '../genetyka/genes.js';
import { PORT } from './dock.js';
import { loadName } from './ladunki.js';
import { bulk } from './magazyn.js';
import { R, key, FL, H, SPOTS, small, tree, xz } from './wspolne.js';
import { _t } from '../jezyk/t.js';

// czynności, po których przybywa rzeczy do niesienia
const GET = { harv: 1, log: 1, stump: 1, mine: 1, apple: 1, item: 1, milk: 1, shear: 1, mow: 1, unpack: 1 };

export class Player {
  /* ================= ludzie ================= */
  makePerson(c, n) {
    const G = K.person({
      shirt: COLORS[c] || COLORS[0],
      pants: ['#35557d', '#4a5257', '#7a4a6b', '#3d5a48', '#35557d', '#5a4a3a'][c] || '#35557d',
      hat: ['straw', 'cap', null, 'wool', 'straw', 'cap'][c],
      hc: COLORS[(c + 2) % 6],
      hair: ['#5a3620', '#2c211c', '#d98a3a', '#33241c', '#6b3f22', '#8a5b3b'][c],
      long: c === 2 || c === 3 ? 1 : 0,
      skin: ['#f0bf94', '#d9a075', '#f0bf94', '#c98d63', '#8d5f42', '#f0bf94'][c],
    });
    this.root.add(G);
    return {
      G,
      n,
      c,
      y: 1.42,
      tool: null,
      setTool(t) {
        if (t === this.tool) return;
        this.tool = t;
        G.hold.clear();
        G.holdL.clear();
        G.put.clear();
        if (t && Object.hasOwn(K.TOOLG, t)) {
          const m = K.tool(t);
          // wiadro stoi na ziemi, koszyk i woreczek z nasionami są w lewej ręce, reszta w prawej
          if (t === 'bucket') G.put.add(m);
          else if (t === 'basket' || t === 'pouch') G.holdL.add(m);
          else {
            m.rotation.x = Math.PI / 2;
            m.position.z = 0.04;
            G.hold.add(m);
          }
        } else if (typeof t === 'string' && t.startsWith('G:') && GOODS[t.slice(2).replace('*', '')]) {
          const m = goodModel(t); // przysmak, którym wabisz
          m.scale.setScalar(0.55);
          m.position.set(0, -0.08, 0.1);
          G.hold.add(m);
        }
      },
    };
  }
  initMe(opt) {
    const q = this.auth ? this.s.me || [4.5, 0.6] : [PORT[0] + R() * 1.2, PORT[1]];
    const me = (this.me = this.makePerson(opt.color || 0, ''));
    this.people.push(me);
    if (!this.free(q[0], q[1], 0.24) && !(this.auth === false)) {
      q[0] = 4.5;
      q[1] = 0.6;
    }
    me.G.position.set(q[0], 0, q[1]);
    me.G.rotation.y = this.look = -1.6;
    const xr = (this.xr = new THREE.MeshBasicMaterial({ color: '#ffc2d3', depthFunc: THREE.GreaterDepth, depthWrite: false })),
      ms = [];
    // sylwetka tylko zza rzeczy, które stoją dalej przed graczem; to, co niesie w rękach, zostaje zwyczajne
    xr.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n gl_Position.z += projectionMatrix[2][2] * 1.3;',
      );
    };
    xr.customProgramCacheKey = () => 'sylwetka';
    me.G.traverse((o) => o.isMesh && ms.push(o));
    for (const o of ms) {
      o.renderOrder = 2;
      const x = new THREE.Mesh(o.geometry, xr);
      x.renderOrder = 1;
      o.add(x);
    } // sylwetka gracza widoczna zza drzew i ścian
    this.ropeM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#e0c078' }), 900);
    this.ropeM.frustumCulled = false;
    this.ropeM.castShadow = true;
    this.ropeM.customDepthMaterial = instDepth;
    this.root.add(this.ropeM);
    this.ropeO = new THREE.Object3D();
  }
  setColor(c) {
    const o = this.me,
      p = o.G.position.clone(),
      r = o.G.rotation.y;
    this.root.remove(o.G);
    this.people.splice(this.people.indexOf(o), 1);
    this.root.remove(this.ropeM);
    this.s.me = [p.x, p.z];
    const a = this.auth;
    this.auth = true;
    this.initMe({ color: c });
    this.auth = a;
    this.look = r;
  }
  held() {
    return this.s.ani.find((a) => a.held === this.myId);
  }
  led() {
    return this.s.ani.find((a) => a.rope && a.rope.p === this.myId);
  }
  runMe(dt, t) {
    const car = this.drv();
    if (car) {
      this.dvh = car.h;
      this.jy = this.jv = 0;
      this.me.G.position.y = 0;
      return this.runDrive(dt, t, car);
    }
    if (this.dvi) this.getOff();
    const horse = this.mount();
    this.me.sit = horse ? this.saddle(horse) : null;
    if (horse && this.ri !== horse.i) {
      this.ri = horse.i;
      const g = this.AV.get(horse.i)?.G.position;
      if (g) {
        this.me.G.position.x = g.x;
        this.me.G.position.z = g.z;
      }
    }
    if (!horse) this.ri = 0;
    const me = this.me,
      G = me.G,
      q = G.position;
    if (this.tpq) {
      me.v = 0;
      if (this.build) this.setBuild(false);
      return;
    }
    this.aimStep(dt);
    let vx = this.vx || 0,
      vz = this.vz || 0,
      v = Math.hypot(vx, vz);
    if (v > 0.05) {
      this.goOn = 0;
      this.sel1 = null;
      this.seenT?.clear();
    } else if (this.sel1) {
      const g = this.walkTo(dt, q);
      if (g) {
        [vx, vz] = g;
        v = Math.hypot(vx, vz);
      }
    }
    const L = this.led();
    if (L) {
      const g = this.AV.get(L.i)?.G.position;
      if (g) {
        const d = Math.hypot(g.x - q.x, g.z - q.z),
          away = (vx * (q.x - g.x) + vz * (q.z - g.z)) / (d * v || 1),
          k = away > 0 ? (d > 3.2 ? 0.2 : d > 2.4 ? 0.5 : 1) : 1;
        vx *= k;
        vz *= k;
        v *= k;
      }
    }
    {
      const k = horse
        ? (horse.k === 'pony' ? 0.82 : 1) *
          (0.86 + 0.14 * look(horse.k, horse.d).leg) *
          (1.25 + 0.6 * (horse.tr || 0)) *
          (q.x > XB ? (0.94 + 0.2 * this.boost(this.myId).run) * ((horse.sn ?? 1) < 0.05 ? 0.62 : 1) : 1) *
          (horse.n1 < 0.1 || horse.n2 < 0.1 ? 0.7 : 1) *
          this.towSlow(horse)
        : this.held()
          ? 0.85
          : this.loadOn('p' + this.myId)
            ? 0.8
            : this.pushed()
              ? (this.loadOn('v' + this.pushed().i) ? 0.72 : 0.92) * this.heavy()
              : this.heavy();
      const k1 = (q.x > XB ? 1 : this.roadAt(q.x, q.z)) * (this.mood > t && !horse ? 1.1 : 1); // najedzony chodzi szybciej
      vx *= k1;
      vz *= k1;
      v *= k1;
      vx *= k;
      vz *= k;
      v *= k;
    }
    if (this.job && this.job.d.auto) {
      // zbieranie w ruchu spowalnia krok
      vx *= 0.6;
      vz *= 0.6;
      v *= 0.6;
    }
    if (this.onLad && this.gy > 0.05) {
      vx *= 0.3;
      vz *= 0.3;
      v *= 0.3;
    }
    if (this.shv > this.t - 0.1) {
      // pcha worek
      vx *= 0.66;
      vz *= 0.66;
      v *= 0.66;
    }
    const face = v > 0.05 ? Math.atan2(vx, vz) : null,
      pull = this.drag(q);
    if (this.spent && !horse) {
      vx *= 0.58;
      vz *= 0.58;
      v *= 0.58;
    }
    this.effort(dt, v, pull, horse);
    if (pull) {
      vx += pull[0];
      vz += pull[1];
      v = Math.hypot(vx, vz);
    }
    if (v > 0.05) {
      if (this.job && !this.job.d.auto) this.stop();
      const jy = this.jy,
        st = !this.free(q.x, q.z, 0.24, 0, jy),
        w = this.pushed(),
        r0 = G.rotation.y,
        // taczka też potrzebuje miejsca; gdy już w czymś tkwi, wolno iść dowolnie, żeby ją wyciągnąć
        wo = !w || !this.barrowOk(w, q.x, q.z, r0),
        x = q.x + vx * dt,
        z = q.z + vz * dt;
      const edge = this.jy > 0.7 && !this.leap && !horse;
      if ((st || this.free(x, q.z, 0.24, 0, jy)) && !(edge && this.steep(x, q.z)) && (wo || this.barrowOk(w, x, q.z, r0))) {
        if (this.isLand(FL(x), FL(q.z))) q.x = x;
      }
      if ((st || this.free(q.x, z, 0.24, 0, jy)) && !(edge && this.steep(q.x, z)) && (wo || this.barrowOk(w, q.x, z, r0))) {
        if (this.isLand(FL(q.x), FL(z))) q.z = z;
      }
      if (face !== null) this.look = face;
      else if (pull) this.look = Math.atan2(pull[0], pull[1]);
      else this.look = Math.atan2(vx, vz);
      if (this.tg) this.look = Math.atan2(this.tg.x, this.tg.z);
    }
    me.v = v;
    {
      const w = this.pushed(),
        r = turnTo(G.rotation.y, this.look, dt * (w ? 8 : 14));
      // obrót z taczką zatrzymuje się na przeszkodzie
      if (!w || this.barrowOk(w, q.x, q.z, r) || !this.barrowOk(w, q.x, q.z, G.rotation.y)) G.rotation.y = r;
    }
    const b = this.bAt(q.x, q.z, 0);
    this.fy = lerp(this.fy, b && b.s >= 1 && BL.DEF[b.t].floor ? 0.065 : 0, Math.min(1, dt * 12));
    this.air(dt, q, b, horse);
    q.y = this.fy + this.jy;
    this.runAuto(dt);
    const act = this.runJob(dt, t);
    if (!act) me.ph = undefined;
    me.cab = false;
    me.act = (!horse && !this.held() && !this.loadOn('p' + this.myId) && act) || this.idlePose(pull, horse);
    this.sit(me, dt, t, me.act);
  }
  runJob(dt, t) {
    const q = this.me.G.position,
      j = this.job;
    if (this.me.sit && j) {
      if (Math.hypot(this.vx || 0, this.vz || 0) > 0.7) this.stop();
      else this.vs *= Math.max(0, 1 - dt * 9);
    }
    let act = 0;
    if (this.job) {
      j.t += dt * (this.mood > t ? 1.35 : 1);
      this.prog = clamp(j.t / j.d.time);
      act = this.jobPose(j);
      if (j.d.ai) {
        const g = this.AV.get(j.d.ai)?.G.position;
        if (!g || Math.hypot(g.x - q.x, g.z - q.z) > 3.4) {
          this.app.toast(_t('Zwierzę odeszło.'));
          this.stop();
        }
      }
      if (this.job && j.t >= j.d.time) {
        const d = j.d;
        this.stop();
        if (d.key && !this.auth) this.pend.set(d.key, t + 0.9);
        if (d.run) d.run();
        if (d.cmd) this.send(...d.cmd);
        if (d.auto) this.autoDone(d);
        this.cool = 0.1;
        this.didC = d.cmd ? d.cmd[0] : 0;
        this.didT = t + 3;
        this.goOn = d.go ? t + 1.5 : 0;
      }
    } else {
      this.prog = 0;
      if (this.cool > 0) this.cool -= dt;
      else if (this.hold && this.act && !this.act.once && !this.act.miss && !this.build && this.act.time > 0) this.begin(this.act);
      // przy korbie, prasie i krośnie praca idzie dalej sama, dopóki stoisz i jest co robić
      else if (this.goOn > t && this.act && this.act.go && !this.build && !this.openWin) this.begin(this.act);
    }
    return act;
  }
  jump() {
    if (this.drv() || this.build || this.jy > this.gy + 0.02 || this.jv > 0) return;
    if (this.job) this.stop();
    this.jv = 5.1;
    this.leap = 1;
    this.hop = 0;
  }
  air(dt, q, b, horse) {
    // skok i lądowanie; przez płot się przeskakuje, na murku można stanąć
    let [g, thin] = this.sup(q.x, q.z, this.jy);
    this.gy = g;
    if (this.onLad && this.jv <= 0 && this.jy > g && this.jy - g < 0.45) this.jy = g; // schodzenie po szczeblach
    if (this.jv <= 0 && this.jy <= g + 0.001) this.g0 = g; // stąd liczy się wysokość skoku
    if (this.jv > 0 || this.jy > g + 0.001) {
      this.jv -= 13.5 * dt;
      this.jy += this.jv * dt;
      if (
        horse &&
        b &&
        b.t === 'arena' &&
        !this.hop &&
        this.RR.some((r) => r[5] && q.x > r[0] - 0.2 && q.x < r[2] + 0.2 && q.z > r[1] - 0.2 && q.z < r[3] + 0.2)
      )
        this.hop = 1;
      if (this.jv <= 0 && this.jy <= g) {
        this.jy = g;
        this.jv = 0;
        this.leap = 0;
        this.app.fx.burst(q.x, g + 0.05, q.z, 4, '#efe6d3', 0.8, 0.08);
        if (this.hop === 1 && horse) {
          this.hop = 0;
          this.send('hop', horse.i);
        }
      }
    } else {
      this.jy = g;
      this.jv = 0;
      if (thin) {
        const a = this.look,
          x = q.x + Math.sin(a) * dt * 2.6,
          z = q.z + Math.cos(a) * dt * 2.6;
        if (this.free(x, z, 0.24, 0, g) && this.isLand(FL(x), FL(z))) {
          q.x = x;
          q.z = z;
        }
      }
    }
    if (
      this.jv === 0 &&
      g === 0 &&
      this.RR.some((r) => r[5] && q.x > r[0] - 0.24 && q.x < r[2] + 0.24 && q.z > r[1] - 0.24 && q.z < r[3] + 0.24)
    ) {
      q.x += Math.sin(this.look) * dt * 3;
      q.z += Math.cos(this.look) * dt * 3;
    } // zeskok z przeszkody
  }
  saddle(a) {
    return [0, seatY(a.k, look(a.k, a.d)), -0.06];
  }
  getOff() {
    // wysiadanie: obok pojazdu, po wolnej stronie
    const g = this.me.G.position,
      r = this.vr,
      x = g.x,
      z = g.z;
    this.dvi = this.dvh = 0;
    this.me.sit = null;
    this.low = false;
    this.stop();
    for (const [s, f] of [
      [1, 0],
      [-1, 0],
      [1, -1],
      [-1, -1],
      [0, -1.6],
      [0, 1.6],
    ])
      for (const d of [1.25, 1.7]) {
        const u = x + Math.cos(r) * s * d + Math.sin(r) * f,
          w = z - Math.sin(r) * s * d + Math.cos(r) * f;
        if (this.free(u, w, 0.24)) {
          g.x = u;
          g.z = w;
          return;
        }
      }
  }
  begin(d) {
    if (this.job && this.job.d.auto && d && !d.auto) this.stop(); // własna decyzja przerywa rundę Auto
    if (d && d.cmd && d.cmd[0] === 'exback') this.sel1 = null;
    if (!d || this.job || (this.sel1 && this.sel1.go)) return;
    if (d.cmd) {
      const no = this.no(d.cmd[0], d.cmd.slice(1));
      if (no) {
        this.app.toast(no);
        return;
      }
    }
    if (d.miss) {
      this.app.toast(d.miss);
      return;
    }
    if (d.cmd && GET[d.cmd[0]] && this.tired()) {
      this.app.toast(_t`Więcej nie udźwigniesz (${this.bagMax()}). Podstaw taczkę albo przyczepkę, odłóż coś do skrzyni lub na paletę.`);
      return;
    }
    if (!d.time) {
      if (d.run) d.run();
      if (d.cmd) this.send(...d.cmd);
      return;
    }
    const m = this.me.G.position;
    if (!this.me.sit && d.x !== undefined && !(d.auto && this.me.v > 0.05) && Math.hypot(d.x - m.x, d.z - m.z) > 0.2)
      this.look = Math.atan2(d.x - m.x, d.z - m.z);
    d.pose = this.poseOf(d);
    this.job = { d, t: 0 };
    this.me.setTool(this.propOf(d));
    if (d.ai) this.send('calm', d.ai, d.time + 0.7);
  }
  stop() {
    this.job = null;
    this.prog = 0;
    this.me.setTool(this.lure ? 'G:' + this.lure : null);
  }
  others(list) {
    // inni gracze: [{id,n,c,P}]
    const seen = new Set();
    for (const o of list) {
      seen.add(o.id);
      let p = this.O.get(o.id);
      if (p && p.c !== o.c) {
        this.root.remove(p.G);
        this.people.splice(this.people.indexOf(p), 1);
        p = null;
      }
      if (!p) {
        p = this.makePerson(o.c, o.n);
        this.O.set(o.id, p);
        this.people.push(p);
        p.G.position.set(o.P[0], 0, o.P[1]);
        this.app.relabel();
      }
      if (p.n !== o.n) {
        p.n = o.n;
        this.app.relabel();
      }
      [p.tx, p.tz, p.tr, p.v, p.act, p.prog] = o.P;
      p.ty = o.P[7] || 0;
      p.setTool(o.P[6] || null);
    }
    for (const [id, p] of this.O)
      if (!seen.has(id)) {
        this.root.remove(p.G);
        this.people.splice(this.people.indexOf(p), 1);
        this.O.delete(id);
        if (this.auth)
          for (const a of this.s.ani) {
            if (a.held === id) a.held = null;
            if (a.rope && a.rope.p === id) a.rope = null;
          }
        this.app.relabel();
      }
  }
  /* ================= co można teraz zrobić ================= */
  mk(kind, label, cmd, o = {}) {
    const b = best(kind, this.s.tools);
    return {
      label,
      cmd,
      kind,
      time: b.time || 0,
      tool: b.tool,
      miss: b.miss ? _t`Potrzebne: ${b.miss}.` : null,
      sub: b.miss ? _t('brak narzędzia') : '',
      ...o,
    };
  }
  scan() {
    const m = this.me.G.position,
      fx = Math.sin(this.look),
      fz = Math.cos(this.look),
      P = this.pickNow(m) || this.trkNow(m),
      nx = m.x + fx * 0.7,
      nz = m.z + fz * 0.7,
      px = P ? P.x : m.x + fx * 0.7,
      pz = P ? P.z : m.z + fz * 0.7,
      t = this.t,
      S = this.s;
    let cur = null,
      B = null,
      bs = 1.5,
      B2 = null,
      B3 = null; // trzecia czynność, na razie tylko przy zwierzętach
    const car = this.drv();
    if (car) return this.scanDrive(car);
    for (const [k, v] of this.pend) if (v < t) this.pend.delete(k);
    const same = t < this.didT ? this.didC : 0,
      near = (this.cands ||= []);
    near.length = 0;
    const c = (x, z, bias, a, r = 0, sec, third) => {
      if (a.key && this.pend.has(a.key)) return;
      if (Math.hypot(x - nx, z - nz) - r < 1.45) near.push(cur || xz(x, z), x, z, a);
      // zaczęta robota ma pierwszeństwo: przy zbieraniu zwierzęta nie wchodzą w drogę
      if (same && a.cmd && a.cmd[0] === same) bias += 0.8;
      if (P && (cur || xz(x, z)) !== P.key) return;
      const d = Math.max(0, Math.hypot(x - px, z - pz) - r) - bias;
      if (d < bs) {
        bs = d;
        B = { x, z, ...a };
        B2 = sec ? { x, z, ...sec } : null;
        B3 = third ? { x, z, ...third } : null;
      }
    };
    const h = this.held(),
      led = this.led();
    if (h) {
      const q = this.scanEx(m);
      if (q) return q;
    }
    if (h) {
      const X = m.x + fx * 0.75,
        Z = m.z + fz * 0.75;
      return [
        { x: X, z: Z, label: _t('Postaw'), sub: aniWord(h), time: 0, cmd: ['drop', X, Z], once: 1 },
        this.atSale()
          ? { x: X, z: Z, ...this.mk('sellani', _t('Sprzedaj'), ['sellani', h.i], { sub: _t('za ') + this.value(h), once: 1 }) }
          : null,
      ];
    }
    const ex = this.scanEx(m);
    if (ex) return ex;
    const hs = this.mount(),
      tack = hs && this.tackAct(hs);
    if (hs && tack && tack.label === _t('Przypnij')) return [{ ...tack, x: m.x, z: m.z }, null];
    if (hs)
      return [
        {
          x: m.x,
          z: m.z,
          label: _t('Koń'),
          sub:
            this.bAt(m.x, m.z)?.t === 'arena'
              ? _t`szkolenie ${Math.round((hs.tr || 0) * 100)}%`
              : _t('wyszkolenie ') + Math.round((hs.tr || 0) * 100) + '%',
          time: 0,
          once: 1,
        },
        tack && tack.label === _t('Odepnij') ? { ...tack, x: m.x, z: m.z } : null,
      ];
    const hands = this.scanHands(m, fx, fz);
    if (hands) return hands;
    const treat = (a) => {
      const g = [this.hand, ...KINDS[a.k].like].find((q) => S.goods[q] > 0 && KINDS[a.k].like.includes(q)); // najpierw to, co w ręce
      return g ? this.mk('treat', _t('Poczęstuj'), ['treat', a.i, g], { sub: GOODS[g].n, ai: a.i }) : null;
    };
    for (const p of S.pal)
      c(
        SPOTS[p.i][0] + 0.5,
        SPOTS[p.i][1] + 0.5,
        0.35,
        this.mk('unpack', p.t[0] === 'A' ? _t('Wypuść') : _t('Rozpakuj'), ['unpack', p.i], {
          key: 'p' + p.i,
          sub: p.f ? _t('dla: ') + (this.docks.get(p.f)?.n || _t('gościa')) : '',
        }),
        0.35,
      );
    const [bx, bz] = this.boardAt,
      [sx, sz] = this.saleAt;
    if (Math.hypot(bx - px, bz - pz) < 2.4) c(bx, bz, 0.3, { label: _t('Zamów'), time: 0, run: () => this.app.open('shop'), once: 1 }, 1);
    if (Math.hypot(sx - px, sz - pz) < 2.6)
      c(sx, sz, 0.3, { label: _t('Sprzedaj'), time: 0, run: () => this.app.open('sell'), once: 1 }, 1.2);
    if (S.tools.can)
      for (const [x, z, r] of this.wet.concat(this.wells || []))
        if (this.can < 8)
          c(
            x,
            z,
            0.2,
            this.mk('refill', _t('Nabierz wody'), null, {
              sub: _t`konewka ${this.can} z 8`,
              run: () => {
                this.can = 8;
                this.st.fill = 1;
              },
            }),
            r,
          );
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const x = FL(px) + i,
          z = FL(pz) + j,
          p = this.at(x, z);
        if (!p || p.t === 'mown' || p.t === 'bramb') continue;
        const X = x + 0.5,
          Z = z + 0.5,
          k = key(x, z);
        if (p.t === 'plot') {
          const w = this.hot(x, z),
            fert =
              S.goods.dung > 0 && p.q < 0.8
                ? this.mk('fert', _t('Nawieź'), ['fert', x, z], { sub: Math.round(p.q * 100) + '%', key: 'f' + k })
                : null;
          if (!p.c) {
            if (!(S.seeds[this.seed] > 0)) {
              const q = this.seed.split('#')[0];
              if (S.seeds[q] > 0) this.seed = q;
            }
            const n = S.seeds[this.seed] || 0;
            c(
              X,
              Z,
              0.05,
              this.mk('sow', _t('Zasiej'), ['sow', x, z, this.seed], {
                sub: n ? seedName(this.seed) + ' ' + n : _t('brak nasion'),
                miss: n ? null : _t('Nie masz tych nasion. Zmień rodzaj albo zamów przy tablicy.'),
                key: k,
                seed: 1,
              }),
              0,
              fert,
            );
          } else if (p.g >= 1)
            c(X, Z, 0.3, this.mk('harvest', _t('Zbierz'), ['harv', x, z], { sub: S.tools.sickle ? '' : _t('rękami'), key: k }), 0, fert);
          else if (p.w <= 0 && !w && !this.ck.winter)
            c(
              X,
              Z,
              -0.1,
              this.can > 0 || !S.tools.can
                ? this.mk('water', _t('Podlej'), ['water', x, z], {
                    sub: S.tools.can ? _t`konewka ${this.can} z 8` : _t('brak konewki'),
                    run: () => this.can--,
                    key: k,
                  })
                : { label: _t('Podlej'), sub: _t('pusta konewka'), miss: _t('Konewka jest pusta. Napełnij ją przy studni.'), time: 1 },
              0,
              fert,
            );
          else
            c(
              X,
              Z,
              -0.5,
              {
                label: !w && this.ck.winter ? _t('Zima') : _t('Rośnie'),
                sub: !w && this.ck.winter ? _t('czeka do wiosny') : Math.round(p.g * 100) + '%',
                time: 0,
                once: 1,
              },
              0,
              fert,
            );
        } else if (p.t === 't_apple') {
          if ((p.g ?? 1) >= 1) c(X, Z, 0, this.mk('apple', _t('Zerwij'), ['apple', x, z], { sub: _t('jabłka'), key: k }), 0.3);
        } else if (tree(p.t)) c(X, Z, 0, this.mk('chop', _t('Zetnij'), ['chop', x, z], { key: k }), 0.3);
        else if (p.t === 'rock') c(X, Z, 0, this.mk('mine', _t('Rozbij'), ['mine', x, z], { key: k }), 0.3);
        else if (p.t === 'stump') c(X, Z, -0.25, this.mk('stump', _t('Wykarcz'), ['stump', x, z], { key: k }), 0.1);
        else if (p.t === 'sc_plan') this.scanPlan(c, p, x, z, X, Z);
        else if (this.cellFarm(c, p, x, z, X, Z)) continue;
        else if (led && PARTS[p.t].solid && PARTS[p.t].link)
          c(X, Z, 0.45, { label: _t('Przywiąż'), time: 1, cmd: ['tie', led.i, x, z], once: 1 }, 0.2, treat(led));
        else if (p.t === 'belt' && !p.i) {
          const g = Object.keys(S.goods).find((q) => q !== 'dung');
          if (g) c(X, Z, -0.2, { label: _t('Połóż'), sub: _t('na taśmę'), time: 0.4, cmd: ['belt', x, z, g], key: k });
        } else if (PARTS[p.t].mech) c(X, Z, -0.4, { label: _t('Sprawdź'), time: 0, run: () => this.check(p, x, z), once: 1, nk: k }, 0.2);
      }
    for (const e of S.items) {
      if (Math.abs(e.x - px) > 2.5 || Math.abs(e.z - pz) > 2.5) continue;
      c(
        e.x,
        e.z,
        0.5, // rzeczy na ziemi przed zwierzętami, które akurat stoją obok
        this.mk(e.k === 'egg' ? 'egg' : 'dung', _t('Podnieś'), ['item', e.i], {
          sub: e.k === 'dung' ? _t`obornik ${e.n || 1}` : GOODS[e.k].n,
          key: (e.n || 1) > (S.tools.fork ? 5 : 1) ? null : 'i' + e.i,
          ...(e.k === 'egg' && !S.tools.basket
            ? { sub: _t('brak koszyka'), miss: _t('Na jajka potrzebujesz koszyka. Zamów go przy tablicy.') }
            : {}),
        }),
      );
    }
    this.scanFarm(c, px, pz, m);
    const tn = this.tackNear(m),
      mn = this.inHand(this.myId).length ? this.mountNear(m, 2.2) : null;
    for (const a of S.ani) {
      if (a.held || a.ride) continue;
      const v = this.AV.get(a.i);
      if (!v) continue;
      const g = v.G.position;
      if (Math.hypot(g.x - px, g.z - pz) > 3) continue;
      const D = KINDS[a.k],
        tr = treat(a);
      const ex = ((cur = 'a' + a.i), { ai: a.i }),
        mine = a.rope && (a.rope.p === this.myId || a.rope.h),
        tk = this.tackAct(a);
      if (D.pet) {
        c(g.x, g.z, 0, this.mk('pet', _t('Pogłaskaj'), ['pet', a.i], { ...ex, once: 1 }), 0.15, {
          label: a.fo === this.myId ? _t('Zostań') : _t('Do nogi'),
          time: 0,
          cmd: ['call', a.i],
          once: 1,
        });
        continue;
      }
      if (small(a.k)) {
        c(g.x, g.z, 0.15, this.mk('carry', _t('Weź na ręce'), ['carry', a.i], { ...ex, once: 1 }), 0.15, tr);
        continue;
      }
      const ride =
        D.ride && this.adult(a) && a.T >= 0.5 && !a.wild
          ? {
              label: _t('Dosiądź'),
              sub: _t('wyszkolenie ') + Math.round((a.tr || 0) * 100) + '%',
              time: 0.7,
              cmd: ['ride', a.i],
              once: 1,
              ...ex,
            }
          : null;
      if (mine) {
        const fr = { label: a.rope.h ? _t('Odepnij') : _t('Puść linę'), time: 0.5, cmd: ['free', a.i], once: 1 };
        if (this.atSale())
          c(g.x, g.z, 0.6, this.mk('sellani', _t('Sprzedaj'), ['sellani', a.i], { sub: _t('za ') + this.value(a), once: 1 }), 1.2, fr);
        else if (a.rope.p && (tn || mn))
          c(
            g.x,
            g.z,
            0.6,
            tn || { label: _t('Dosiądź'), sub: _t('z liną w ręce'), time: 0.7, cmd: ['ride', mn.i], once: 1 },
            1.2,
            tn && mn ? { label: _t('Dosiądź'), sub: _t('z liną w ręce'), time: 0.7, cmd: ['ride', mn.i], once: 1 } : fr,
          );
        else if (tk && !tk.miss) c(g.x, g.z, tk.label === _t('Przypnij') ? 0.5 : 0, tk, 0.3, fr);
        else c(g.x, g.z, -0.4, fr, 0.2, ride || tr);
        continue;
      }
      // wszystko, co da się teraz zrobić, od najpilniejszego: trzy pierwsze dostają przyciski. Lina ma tu zawsze swoje miejsce
      const mk0 =
          !a.wild && this.adult(a) && (a.mk ?? 25) <= 0 && ((D.milk && a.sx !== 'm') || D.wool)
            ? this.mk(D.milk ? 'milk' : 'shear', D.milk ? _t('Wydój') : _t('Ostrzyż'), [D.milk ? 'milk' : 'shear', a.i], ex)
            : null,
        un = a.rope && { label: _t('Odwiąż'), time: 0.8, cmd: ['free', a.i], once: 1, ...ex },
        shy = a.T < 0.25,
        rp =
          !un &&
          !shy &&
          this.mk('rope', _t('Załóż linę'), ['rope', a.i], {
            ...ex,
            once: 1,
            ...(S.tools.rope && this.ropes() < 1
              ? { miss: _t('Wszystkie liny są zajęte. Zamów kolejną.'), sub: _t('brak wolnej liny') }
              : {}),
          }),
        pin = !un && tk && tk.label === _t('Przypnij'),
        l = [
          pin && tk,
          mk0 && !mk0.miss && mk0,
          !a.wild && S.tools.brush && a.n3 < 0.6 && this.mk('brush', _t('Wyczyść'), ['brush', a.i], { ...ex, once: 1 }),
          un,
          !un && !shy && ride,
          rp,
          !un && !shy && !pin && tk,
          tr,
          !un &&
            shy &&
            !tr && {
              label: _t('Oswój'),
              sub: _t('brak przysmaku'),
              miss: _t`Ufa ci za mało. Poczęstuj: ${D.like
                .slice(0, 3)
                .map((q) => GOODS[q].n)
                .join(', ')}.`,
              time: 1,
            },
          mk0 && mk0.miss && mk0,
        ].filter(Boolean);
      c(g.x, g.z, pin ? 0.5 : l[0] === mk0 ? 0.3 : 0.1, l[0], shy && l[0] === tr ? 1.2 : 0.35, l[1], l[2]);
    }
    cur = null;
    let urg = null;
    this.scanLogs(c, px, pz);
    for (const b of S.bld)
      if (b.s < 4) {
        cur = 's' + b.i;
        const [w, d] = BL.size(b.t, b.r),
          x = clamp(px, b.x, b.x + w),
          z = clamp(pz, b.z, b.z + d),
          L = this.lack(b),
          near = this.matNear(b),
          has = Object.keys(L).filter((q) => near[q] > 0),
          ls = Object.entries(L)
            .map(([q, n]) => MATS[q].n + ' ' + n)
            .join(', ');
        if (Object.keys(L).length)
          c(
            x,
            z,
            0.2,
            has.length
              ? this.mk('deliver', _t('Donieś'), ['deliver', b.i], { sub: ls })
              : { label: _t('Donieś'), sub: _t('brak: ') + ls, miss: _t`Na ${STAGES[b.s]} brakuje: ${ls}.`, time: 1 },
          );
        else c(x, z, 0.2, this.mk('build', _t('Buduj'), ['work', b.i], { sub: STAGES[b.s] + ' ' + Math.round(b.w * 100) + '%' }));
      } else if (((urg = this.scanHouse(c, b, px, pz)), !this.works(b))) continue;
      else if (b.t === 'lab') {
        const d = BL.DEF.lab.d / 2;
        for (const v of [d + 0.6, 1.3]) {
          const [x, z] = BL.toWorld(b, 0, v);
          c(x, z, 0.3, { label: _t('Gabinet'), sub: _t('zbadaj geny'), time: 0, run: () => this.app.open('flock', 'lab'), once: 1 }, 0.6);
        }
      } else if (b.t === 'silo') {
        for (const [u, v] of [
          [-1.6, 2.3],
          [0.7, 1.6],
          [-2.8, 1],
        ]) {
          const [x, z] = BL.toWorld(b, u, v);
          c(
            x,
            z,
            0.35,
            {
              label: _t('Silos'),
              sub: _t`w środku ${bulk(b.st)}`,
              time: 0,
              run: () => this.app.open('box', BL.centre(b).map(Math.floor)),
              once: 1,
            },
            0.9,
          );
        }
      } else if (b.t === 'store') {
        const d = BL.DEF.store.d / 2,
          in1 = this.inStore(m.x, m.z) === b && this.scanStore(b, m, px, pz);
        if (in1) c(px, pz, 0.9, in1[0], 0.6, in1[1]); // z zapasem w torbie najpierw się układa
        const [x, z] = BL.toWorld(b, 0, d + 0.9);
        c(x, z, 0.3, { ...this.houseAct(b), label: _t('Magazyn') }, 0.6, urg || undefined);
      } else if (b.t === 'workshop') {
        const [x, z] = BL.toWorld(b, -0.7, -1.9);
        c(x, z, 0.3, { label: _t('Warsztat'), time: 0, run: () => this.app.open('craft'), once: 1 }, 0.9);
      }
    cur = null;
    const hb = this.bAt(m.x, m.z);
    if (!P && hb && hb.s >= 4 && { coop: 1, barn: 1, stable: 1 }[hb.t]) {
      const f = this.crib(hb).f || 0,
        q = this.feedKind(),
        e = { x: m.x + fx * 0.7, z: m.z + fz * 0.7 },
        gt = { label: hb.cl ? _t('Otwórz') : _t('Zamknij'), sub: 'wrota', time: 0.5, cmd: ['doors', hb.i], once: 1 };
      if (f < 55)
        c(
          e.x,
          e.z,
          f < 20 && q ? 0.2 : -0.9,
          q
            ? this.mk('feed', _t('Zadaj karmę'), ['feedb', hb.i, q], { sub: _t`${GOODS[q].n}, ${Math.ceil(f)} z 60`, feed: 1 })
            : {
                label: _t('Zadaj karmę'),
                sub: _t`żłób ${Math.ceil(f)} z 60`,
                miss: _t('Nie masz karmy. Skoś trawę kosą, weź zboże i warzywa albo zamów paszę.'),
                time: 1,
              },
          0,
          hb.t !== 'coop' ? gt : null,
        );
      else if (hb.t !== 'coop') c(e.x, e.z, -0.9, gt);
    }
    for (const b of this.blds) {
      if (b.t !== 'dom' || b.s < 4 || Math.abs(b.x + 3 - px) > 7 || Math.abs(b.z + 3 - pz) > 7) continue;
      const [x, z] = BL.toWorld(b, -2.45, -1.7);
      c(
        x,
        z,
        0.2,
        this.ck.h >= 18 || this.ck.h < 6
          ? this.mk('sleep', _t('Śpij'), ['nap'], { sub: _t('do rana'), once: 1 })
          : { label: _t('Łóżko'), sub: _t('od 18:00'), time: 0, once: 1 },
        0.8,
      );
    }
    const e = P ? null : this.edge();
    if (e && this.s.coins >= this.landPrice() && (!B || bs > 0.2)) {
      B = { x: e.sx, z: e.sz, label: _t('Kup ziemię'), sub: _t`nieznaną, za ${this.landPrice()}`, time: 0, cmd: ['buy', e.L.id], once: 1 };
      B2 = B3 = null;
    }
    if (led) {
      // trzymam linę: puścić ją można zawsze, cokolwiek innego jest obok
      const fr = { x: m.x, z: m.z, label: _t('Puść linę'), sub: aniWord(led), time: 0.5, cmd: ['free', led.i], once: 1 };
      if (![B, B2, B3].some((q) => q && q.cmd && q.cmd[0] === 'free')) {
        if (!B && !P) B = fr;
        else if (B) {
          B3 = B2 || B3; // zawsze to samo miejsce: drugi przycisk
          B2 = fr;
        }
      }
      if (B && !B2) B2 = treat(led);
      else if (B && !B3) B3 = treat(led);
    }
    if (!B) {
      const x = FL(P ? P.x : m.x + fx * 0.95),
        z = FL(P ? P.z : m.z + fz * 0.95);
      if (
        (!P || P.cell) &&
        this.okCell(x, z, 'plot') &&
        !this.pend.has(key(x, z)) &&
        !this.s.veh.some((v) => Math.hypot(v.x - x - 0.5, v.z - z - 0.5) < 1.2)
      )
        B = {
          x: x + 0.5,
          z: z + 0.5,
          ...this.mk('till', _t('Zaoraj'), ['till', x, z], { sub: S.tools.hoe ? '' : _t('rękami'), key: key(x, z), low: 1 }),
        };
      if (B && !B2 && S.tools.scythe && !this.at(x, z) && this.ck.snow < 0.4)
        B2 = { x: x + 0.5, z: z + 0.5, ...this.mk('mow', _t('Skoś'), ['mow', x, z], { sub: _t('na siano') }) };
    }
    if (m.x > XB) {
      if (B && (B.label === _t('Sprawdź') || !B.label)) B = null;
      if (!B && !P) B = this.trapAct(m);
    }
    if (P && !B && P === this.trkP) {
      this.trkP = null; // z oznaczonym nie ma teraz co robić, więc zwykły wybór
      this.trkW = t + 1;
      return this.scan();
    }
    if (P && !B && !this.pend.size) {
      this.sel1 = null;
      return this.scan();
    }
    return [B, B2, B3];
  }
  // cel wybrany dotknięciem: trzyma się go, dopóki gracz nie ruszy gałką
  pickNow(m) {
    const P = this.sel1;
    if (!P) return null;
    if (P.key[0] === 'a') {
      const g = this.AV.get(+P.key.slice(1))?.G.position;
      if (!g) return (this.sel1 = null);
      P.x = g.x;
      P.z = g.z;
    }
    if (P.key[0] === 's') {
      const b = this.s.bld.find((q) => 's' + q.i === P.key && q.s < 4);
      if (!b) return (this.sel1 = null);
      const [w, d] = BL.size(b.t, b.r);
      P.x = clamp(m.x, b.x, b.x + w);
      P.z = clamp(m.z, b.z, b.z + d);
    }
    return Math.hypot(P.x - m.x, P.z - m.z) < 2.3 ? P : null;
  }
  /* ---------- zwierzę oznaczone na liście stada ---------- */
  track(i) {
    this.trk = i || 0;
    this.trkW = 0;
    if (!i) {
      if (this.sel1 && this.sel1.key[0] === 'a') this.sel1 = null;
      return;
    }
    const g = this.trkAt(),
      m = this.me.G.position;
    if (g && !this.me.sit && Math.hypot(g.x - m.x, g.z - m.z) < 14) this.setPick({ key: 'a' + i, x: g.x, z: g.z });
  }
  trkAt() {
    const a = this.trk && this.ani(this.trk);
    if (!a || a.held || a.ride) return (this.trk = 0) || null;
    return this.AV.get(a.i)?.G.position || a;
  }
  trkNow(m) {
    // w zasięgu ręki oznaczone zwierzę wygrywa z innymi
    this.trkP = null;
    if (!this.trk || this.t < (this.trkW || 0)) return null;
    const g = this.trkAt();
    if (!g || Math.hypot(g.x - m.x, g.z - m.z) > 2.2) return null;
    return (this.trkP = { key: 'a' + this.trk, x: g.x, z: g.z });
  }
  /* ---------- przełączanie celu ---------- */
  // rzeczy w zasięgu bez powtórek; grządki liczą się jako jedna, bo i tak robi się je po kolei
  around() {
    const l = [],
      seen = new Set(),
      n = this.cands || [];
    let plot = 0;
    for (let i = 0; i < n.length; i += 4) {
      const k = n[i],
        a = n[i + 3];
      if (seen.has(k)) continue;
      seen.add(k);
      if ({ sow: 1, harv: 1, water: 1 }[a.cmd && a.cmd[0]] || a.label === _t('Rośnie') || a.label === _t('Zima')) {
        if (plot++) continue;
      }
      l.push({ key: k, x: n[i + 1], z: n[i + 2], n: a.label });
    }
    return l;
  }
  nextPick() {
    const l = this.around(),
      A = this.act;
    if (l.length < 2) return;
    const was = (this.seenT ||= new Set()),
      m = this.me.G.position,
      now = this.sel1 ? this.sel1.key : A && (A.ai ? 'a' + A.ai : A.x !== undefined ? xz(A.x, A.z) : '');
    was.add(now);
    let r = l.filter((e) => !was.has(e.key));
    if (!r.length) {
      was.clear();
      was.add(now);
      r = l.filter((e) => e.key !== now);
    }
    r.sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z));
    if (!r.length) return;
    this.setPick(r[0]);
    this.trkW = this.t + 4;
  }
  setPick(e) {
    this.sel1 = e ? { key: e.key, x: e.x, z: e.z, cell: e.cell, stuck: 0 } : null;
    if (this.job) this.stop();
  }
  walkTo(dt, q) {
    // idzie prosto do wybranego celu; do dzikich zwierząt powoli
    const P = this.sel1;
    if (!P || this.job || this.build) return null;
    this.pickNow(q);
    if (!this.sel1) return null;
    const d = Math.hypot(P.x - q.x, P.z - q.z),
      stop = P.go ? 1.25 : 2;
    P.go = d > stop;
    if (!P.go) return null;
    if (d > 16) {
      this.sel1 = null;
      return null;
    }
    if (P.lx !== undefined && Math.hypot(q.x - P.lx, q.z - P.lz) < dt * 0.5) P.stuck += dt;
    else P.stuck = Math.max(0, P.stuck - dt);
    P.lx = q.x;
    P.lz = q.z;
    if (P.stuck > 0.45) {
      this.sel1 = null;
      this.app.toast(_t('Coś stoi na drodze. Podejdź bliżej gałką.'));
      return null;
    }
    const a = P.key[0] === 'a' && this.ani(+P.key.slice(1)),
      v = Math.min(a && (a.wild || a.esc) ? 1.6 : 4.7, 1 + (d - 1.1) * 4);
    return [((P.x - q.x) / d) * v, ((P.z - q.z) / d) * v];
  }
  what(k, p) {
    return p.t === 'plot'
      ? p.c
        ? _t`Grządka: ${p.v ? plant(p.c, p.v).name : CROPS[p.c].n}`
        : _t('Pusta grządka')
      : p.t === 't_apple'
        ? _t('Jabłoń')
        : tree(p.t)
          ? _t('Drzewo')
          : { rock: _t('Skała'), stump: _t('Pniak'), mown: _t('Skoszona trawa') }[p.t] || PARTS[p.t].n;
  }
  targets(hx, hz, px, x, y) {
    // co jest pod palcem: lista od najbliższego
    const m = this.me.G.position,
      out = [],
      add = (key, X, Z, h, r, n, o) => {
        if (Math.hypot(X - m.x, Z - m.z) > 14) return;
        const [a, b] = px({ x: X, y: h, z: Z }),
          d = Math.hypot(a - x, b - y);
        if (d < r) out.push({ key, x: X, z: Z, n, d, ...o });
      };
    for (const a of this.s.ani)
      if (!a.held && !a.ride) {
        const g = this.AV.get(a.i)?.G.position;
        if (g) add('a' + a.i, g.x, g.z, KINDS[a.k].big ? 0.6 : 0.25, KINDS[a.k].big ? 34 : 24, aniName(a));
      }
    for (const e of this.s.items)
      add(xz(e.x, e.z), e.x, e.z, 0.15, 24, e.k === 'dung' ? _t('Obornik ') + (e.n || 1) : GOODS[e.k]?.N || GOODS[e.k]?.n || _t('Jajko'));
    for (const b of this.s.bags)
      if (!b.on && (b.ty !== 'sack' || this.onTop(b) === b))
        add(xz(b.x, b.z), b.x, b.z, 0.4, 28, loadName(b)[0].toUpperCase() + loadName(b).slice(1));
    for (const v of this.s.veh)
      if (!v.dr) {
        const g = this.VV.get(v.i)?.G.position;
        if (g) add(xz(g.x, g.z), g.x, g.z, 0.7, 38, VEH[v.t].n);
      }
    for (const p of this.s.pal) {
      const X = SPOTS[p.i][0] + 0.5,
        Z = SPOTS[p.i][1] + 0.5;
      add(xz(X, Z), X, Z, 0.4, 30, _t('Paczka: ') + (p.t === 'box' ? _t('skrzynia') : SHOP[p.t].n.toLowerCase()));
    }
    for (const [b, q] of [[this.board0, this.sale0], ...[...this.docks.values()].map((D) => [D.board, D.sale])]) {
      add(xz(...b), ...b, 1, 36, _t('Zamówienia'), b === this.boardAt ? { open: 'shop', near: 3.6 } : null);
      add(xz(...q), ...q, 1, 44, _t('Skup'), q === this.saleAt ? { open: 'sell', near: 3.8 } : null);
    }
    if (this.xG) add('xboat', EDGE - 2.2, 0, 0.6, 60, _t('Łódź do portu'), { open: 'exp', near: 7 });
    add('boat', 18, 6.9, 0.5, 44, _t('Łódź na wyprawę'), { open: 'exp', near: 5 });
    if (this.v.tools.can)
      for (const [X, Z, r] of this.wet.concat(this.wells || []))
        if (r < 1.5 && Math.hypot(hx - X, hz - Z) < r + 0.6) out.push({ key: xz(X, Z), x: X, z: Z, n: _t('Studnia'), d: 3 });
    const cx = FL(hx),
      cz = FL(hz);
    for (let i = -1; i <= 3; i++)
      for (let j = -1; j <= 3; j++) {
        const X = cx + i,
          Z = cz + j,
          p = this.at(X, Z);
        if (!p || p.t === 'mown' || p.t === 'bramb') continue;
        if (!i && !j)
          out.push({
            key: xz(X + 0.5, Z + 0.5),
            x: X + 0.5,
            z: Z + 0.5,
            cell: 1,
            n: this.what(0, p),
            d: 9,
            ...(p.t === 'chest' ? { open: 'box', near: 3.4, at: [X, Z] } : null),
          });
        else if (tree(p.t) || (PARTS[p.t] && PARTS[p.t].h > 1)) {
          add(xz(X + 0.5, Z + 0.5), X + 0.5, Z + 0.5, tree(p.t) ? 1.2 : 0.9, 26, this.what(0, p));
        }
      }
    for (const b of this.s.bld)
      if (b.s < 4 && BL.inside(b, hx, hz, 0))
        out.push({ key: 's' + b.i, x: hx, z: hz, n: _t('Budowa: ') + BUILDS[b.t].n.toLowerCase(), d: 4 });
    if (!out.length)
      for (const b of this.s.bld)
        if (b.s >= 4 && BL.inside(b, hx, hz, 0) && !BL.inside(b, m.x, m.z, 0) && (b.f || null) === this.here)
          out.push({ key: 'bud' + b.i, x: hx, z: hz, n: BUILDS[b.t].n, d: 1, open: 'bud', at: b.i, near: 8 });
    if (!out.length && this.isLand(cx, cz) && this.okCell(cx, cz, 'plot') && Math.hypot(hx - m.x, hz - m.z) < 14)
      out.push({ key: xz(cx + 0.5, cz + 0.5), x: cx + 0.5, z: cz + 0.5, cell: 1, n: _t('Trawa'), d: 0 });
    const seen = new Set();
    return out
      .sort((a, b) => a.d - b.d)
      .filter((e) => !seen.has(e.key) && seen.add(e.key))
      .slice(0, 6);
  }
  edge() {
    if (this.here) return null;
    const m = this.me.G.position,
      X = FL((m.x + H) / N),
      Z = FL((m.z + H) / N);
    let b = null,
      bd = 1.7;
    for (const L of LANDS) {
      if (this.s.own.includes(L.id) || !this.canBuy(L)) continue;
      const dx = L.x / N - X,
        dz = L.z / N - Z;
      if (Math.abs(dx) + Math.abs(dz) !== 1) continue;
      const d = dx ? Math.abs(X * N + dx * H - m.x) : Math.abs(Z * N + dz * H - m.z);
      if (d < bd) {
        bd = d;
        b = { L, sx: dx ? X * N + dx * (H - 0.5) : m.x, sz: dz ? Z * N + dz * (H - 0.5) : m.z };
      }
    }
    return b;
  }
  check(p, x, z) {
    const d = PARTS[p.t],
      i = this.netInfo(x, z);
    this.app.info({ name: d.n, text: (i ? i[1][0].toUpperCase() + i[1].slice(1) + '. ' : '') + d.d });
  }
}
