// Prąd i woda. Kable i rury leżą pod ziemią (s.nt), więc nie zajmują kratek i widać je tylko w trybie budowania albo gdy oglądasz urządzenie.
// Każda połączona sieć ma swoje napięcie albo ciśnienie: ile dają źródła do tego, ile chcą odbiorniki. Gdy brakuje, wszystko w tej sieci zwalnia.
// Metody trafiają do klasy Game (patrz game.js).
import * as THREE from 'three';
import { PARTS, PATHS } from '../dane/parts.js';
import { clamp } from '../grafika/engine.js';
import { FL, key, un, inc } from './wspolne.js';
import { windAt, sunPower } from './time.js';
import { _t, DOT } from '../jezyk/t.js';

export const NETB = { kabel: 1, rura: 2 }; // bit w s.nt
// moc i woda na sekundę; bat i tank: ile mieści zapas; kind: 1 prąd, 2 woda, 3 oba
export const EL = {
  turbine: { k: 1, gen: 4 },
  solar: { k: 1, gen: 3 },
  aku: { k: 1, bat: 1200 },
  arm: { k: 1, use: 1.5 },
  mill: { k: 1, use: 3 },
  // opt: działa też bez prądu, na korbkę
  zarna: { k: 1, use: 1.5, opt: 1 },
  prasa: { k: 1, use: 1.5, opt: 1 },
  maslnica: { k: 1, use: 1, opt: 1 },
  krosno: { k: 1, use: 1.5, opt: 1 },
  pompa: { k: 3, use: 2, pump: 6 },
  zbiornik: { k: 2, tank: 400 },
  sprinkler: { k: 2, wet: 2 },
  poidlo: { k: 2, wet: 0.5 },
};
const SUCK = 6; // z tylu kratek pompa sama zasysa wodę
export const LOWV = 0.35; // poniżej urządzenie staje
const SLOW = 0.4, // tyle pompa daje bez prądu: wystarcza na jeden zraszacz
  RATE = 4, // najszybsze ładowanie i oddawanie jednego akumulatora
  FLOW = 6, // to samo dla zbiornika
  LOSS = { 1: 40, 2: 30 }, // tyle kratek kabla albo rury zjada jedną jednostkę
  N4 = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
  pr = (v) => Math.round(v * 100) + '%',
  one = (v) =>
    v
      .toFixed(1)
      .replace('.', DOT)
      .replace(DOT + '0', '');

export class Grid {
  initNet() {
    const l = Array.isArray(this.s.nt) ? this.s.nt : null;
    this.NT = new Map();
    this.NE = new Map();
    this.netV = 0;
    if (l) this.readNet(l);
    else if (this.auth) this.firstNet();
  }
  readNet(l) {
    this.NT.clear();
    for (let i = 0; i + 2 < l.length; i += 3) if (l[i + 2] & 3) this.NT.set(key(l[i] | 0, l[i + 1] | 0), l[i + 2] & 3);
    this.ntSrc = l;
    this.netV++;
    this.netT = 0;
  }
  // spis do zapisu i sieci; ok: które kratki
  packNet(ok = () => true) {
    const o = [];
    for (const [k, b] of this.NT) {
      const [x, z] = un(k);
      if (ok(x, z)) o.push(x, z, b);
    }
    return o;
  }
  netChanged() {
    this.s.nt = this.ntSrc = this.packNet();
    this.netV++;
    this.netT = 0;
    this.tx('s');
  }
  // starsze zapisy: wiatraczek działał na odległość, więc dostają gotowe kable, a do zraszaczy pompę i rury w torbie
  firstNet() {
    const el = [...this.C].filter(([, p]) => EL[p.t]).map(([k, p]) => [...un(k), p]),
      T = el.filter((e) => e[2].t === 'turbine');
    let spr = 0;
    for (const [x, z, p] of el) {
      if (p.t === 'sprinkler') spr++;
      if (!(p.t === 'arm' || p.t === 'mill')) continue;
      const t = T.map((e) => [Math.hypot(e[0] - x, e[1] - z), e]).sort((a, b) => a[0] - b[0])[0];
      if (t && t[0] <= 6.4) for (const [i, j] of this.pathCells(t[1][0], t[1][1], x, z)) this.NT.set(key(i, j), 1);
    }
    this.s.nt = this.ntSrc = this.packNet();
    if (spr) {
      inc(this.s.inv, 'pompa', 1);
      inc(this.s.inv, 'rura', 40);
      inc(this.s.inv, 'kabel', 20);
      this.note = _t(
        'Zraszacze potrzebują teraz wody z rur. Masz w torbie pompę, rury i kable: postaw pompę przy studni albo stawie i połącz.',
      );
    }
  }
  // czy pod tą kratką leży kabel albo rura; bez t: co leży, najpierw rura
  netAt(x, z, t) {
    const b = this.NT.get(key(x, z)) || 0;
    return t ? !!(b & NETB[t]) : b & 2 ? 'rura' : b & 1 ? 'kabel' : null;
  }
  netOk(x, z, t) {
    const L = this.isLand(x, z);
    return !!L && L[0] !== 'x' && !((this.NT.get(key(x, z)) || 0) & NETB[t]);
  }
  c_net(pl, t, ax, az, bx, bz) {
    const b = NETB[t];
    if (!b || ![ax, az, bx, bz].every(Number.isInteger)) return;
    const free = this.fast(pl),
      f = this.farmAt(ax + 0.5, az + 0.5);
    let n = 0,
      no = 0;
    for (const [x, z] of this.pathCells(ax, az, bx, bz, 1)) {
      if (!this.netOk(x, z, t) || this.farmAt(x + 0.5, z + 0.5) !== f) continue;
      if (!free) {
        if (!(this.s.inv[t] > 0)) {
          no++;
          continue;
        }
        inc(this.s.inv, t, -1);
      }
      this.NT.set(key(x, z), (this.NT.get(key(x, z)) || 0) | b);
      n++;
      if (n % 3 === 1) this.say('fx', x + 0.5, 0.08, z + 0.5, 3, '#7d5237', 0.9, 0.09);
    }
    if (n) {
      inc(this.st, 'net', n);
      this.netChanged();
    }
    if (no) this.say('to', pl.id, _t`Zabrakło: ${PARTS[t].n.toLowerCase()} ${no}. Zamów przy tablicy.`);
    else if (n) this.say('to', pl.id, _t`Ułożone pod ziemią: ${n} kratek.`);
  }
  // odcinek od rozgałęzienia do rozgałęzienia: zbiór kratek
  netRun(t, x, z) {
    const b = NETB[t],
      has = (i, j) => (this.NT.get(key(i, j)) || 0) & b,
      go = new Set();
    if (!b || !has(x, z)) return go;
    const st = [[x, z]];
    go.add(key(x, z));
    while (st.length && go.size < 200) {
      const [i, j] = st.pop(),
        l = N4.map(([u, v]) => [i + u, j + v]).filter((q) => has(...q));
      if (l.length > 2 && !(i === x && j === z)) {
        go.delete(key(i, j));
        continue;
      }
      for (const q of l)
        if (!go.has(key(...q))) {
          go.add(key(...q));
          st.push(q);
        }
    }
    return go;
  }
  // co wykopie przycisk w budowaniu: [kabel albo rura, x, z]. Palec nie musi trafić co do kratki, kursor i układanie rur tak
  digAt() {
    if (!this.build || !this.tc0 || this.pA) return null;
    const t = this.sel && this.sel[0] === 'Q' ? this.sel.slice(2) : '',
      [x, z] = this.tc0;
    if (t && !NETB[t]) return null;
    for (const [i, j] of t || this.byMouse ? [[0, 0]] : [[0, 0], ...N4]) {
      const X = x + i,
        Z = z + j,
        p = this.at(X, Z);
      // pod grządką i ścieżką też; płot czy maszynę zabiera się najpierw, chyba że w ręku jest kabel albo rura
      if (!t && p && !(p.t === 'plot' || PATHS[p.t] || p.t === 'sc_plan' || p.t === 'mown')) {
        if (!i && !j) return null;
        continue;
      }
      const w = t && this.netAt(X, Z, t) ? t : this.netAt(X, Z); // to, co mam w ręku, ma pierwszeństwo
      if (w) return [w, X, Z];
    }
    return null;
  }
  // zaznacza odcinek, który zostanie wykopany
  digView(d) {
    const M = this.planM(),
      k = 'k' + this.netV + d.join();
    M.visible = true;
    if (k === this.pvK) return;
    this.pvK = k;
    const m = new THREE.Matrix4(),
      c = new THREE.Color('#ffd64a');
    let n = 0;
    for (const q of this.netRun(...d)) {
      const [x, z] = un(q);
      m.makeTranslation(x + 0.5, 0.1, z + 0.5);
      M.setMatrixAt(n, m);
      M.setColorAt(n++, c);
    }
    M.count = n;
    M.instanceMatrix.needsUpdate = true;
    if (M.instanceColor) M.instanceColor.needsUpdate = true;
  }
  // wykopuje odcinek, materiał wraca do torby
  c_netoff(pl, t, x, z) {
    const b = NETB[t],
      go = this.netRun(t, x, z);
    if (!go.size) return;
    for (const k of go) {
      const v = this.NT.get(k) & ~b;
      if (v) this.NT.set(k, v);
      else this.NT.delete(k);
    }
    inc(this.s.inv, t, go.size);
    this.netChanged();
    this.say('to', pl.id, _t`Wykopane i w torbie: ${PARTS[t].n.toLowerCase()} ${go.size}.`);
  }
  /* ---------- liczenie sieci ---------- */
  // skąd pompa bierze wodę: najbliższa studnia albo staw w zasięgu; morze jest słone
  source(x, z, far = SUCK) {
    let b = null,
      bd = 1e9;
    for (const q of [...this.wet, ...(this.wells || [])]) {
      if (!(q[2] > 0)) continue;
      const d = Math.hypot(q[0] - x - 0.5, q[1] - z - 0.5) - q[2];
      if (d < far && d < bd) {
        bd = d;
        b = q;
      }
    }
    return b;
  }
  findNets() {
    // nic się nie zmieniło: zostaje poprzedni wynik
    let same = this.nets && this.nfV === this.netV && this.nfW === this.wet.length + (this.wells || []).length,
      c = 0;
    if (same) for (const [k, p] of this.C) if (EL[p.t] && (c++, this.NE.get(k)?.p !== p)) same = false;
    if (same && c === this.NE.size) return;
    this.nfV = this.netV;
    this.nfW = this.wet.length + (this.wells || []).length;
    const el = [];
    for (const [k, p] of this.C) if (EL[p.t]) el.push({ k, p, x: un(k)[0], z: un(k)[1], E: EL[p.t], n: {} });
    this.nets = [];
    for (const b of [1, 2]) {
      const up = new Map(),
        root = (k) => {
          while (up.get(k) !== k) {
            up.set(k, up.get(up.get(k)));
            k = up.get(k);
          }
          return k;
        },
        join = (a, c) => up.set(root(a), root(c));
      for (const [k, v] of this.NT) if (v & b) up.set(k, k);
      for (const k of up.keys()) {
        const [x, z] = un(k);
        for (const [i, j] of [
          [1, 0],
          [0, 1],
        ])
          if (up.has(key(x + i, z + j))) join(k, key(x + i, z + j));
      }
      const mine = el.filter((e) => e.E.k & b);
      for (const e of mine) {
        // urządzenie łączy się z kablem pod sobą i na sąsiednich kratkach, a dwa urządzenia obok siebie łączą się same
        const me = 'e' + e.k;
        up.set(me, me);
      }
      for (const e of mine) {
        const me = 'e' + e.k;
        if (up.has(e.k)) join(me, e.k);
        for (const [i, j] of N4) {
          const q = key(e.x + i, e.z + j);
          if (up.has(q)) join(me, q);
          if (up.has('e' + q)) join(me, 'e' + q);
        }
      }
      const by = new Map(),
        of = (k) => {
          const r = root(k);
          let n = by.get(r);
          if (!n) {
            by.set(r, (n = { b, len: 0, el: [], gen: 0, use: 0, u: 0, cells: [] }));
            this.nets.push(n);
          }
          return n;
        };
      for (const k of up.keys())
        if (k[0] !== 'e') {
          const n = of(k);
          n.len++;
          n.cells.push(k);
        }
      for (const e of mine) {
        const n = of('e' + e.k);
        n.el.push(e);
        e.n[b] = n;
      }
    }
    // woda dla pomp: ze studni albo stawu w pobliżu, a z daleka rurą dociągniętą do wody
    const src = new Map();
    for (const e of el)
      if (e.p.t === 'pompa') {
        e.src = this.source(e.x, e.z);
        if (!e.src && e.n[2]) for (const k of e.n[2].cells) if ((e.src = this.source(...un(k), 2.4))) break;
        if (e.src) src.set(e.src, (src.get(e.src) || 0) + 1);
      }
    for (const e of el) if (e.src) e.max = Math.min(e.E.pump, (e.src[2] < 2 ? 6 : 14) / src.get(e.src));
    this.NE = new Map(el.map((e) => [e.k, e]));
  }
  // czy urządzenie ma teraz co robić
  busy(e) {
    const p = e.p;
    if (p.t === 'mill') return (p.q && p.q.length) || p.out ? 1 : 0.1;
    if (e.E.opt) return p.bn > 0 ? 1 : 0;
    if (p.t === 'arm') return 1;
    if (p.t === 'pompa') return e.src ? (e.n[2] && e.n[2].want ? 1 : 0.1) : 0;
    if (p.t === 'poidlo') return (p.f || 0) < 23 ? 1 : 0;
    if (p.t === 'sprinkler') {
      if (this.wx.rain > 0.15 || this.ck.winter) return 0;
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (this.at(e.x + i, e.z + j)?.t === 'plot') return 1;
      return 0;
    }
    return 1;
  }
  simNet(dt) {
    if (this.s.nt !== this.ntSrc && Array.isArray(this.s.nt)) this.readNet(this.s.nt); // przyszło od gospodarza
    if ((this.netT = (this.netT || 0) - dt) <= 0) {
      this.netT = 1;
      this.findNets();
    }
    if ((this.netS = (this.netS || 0) + dt) < 0.25) return;
    const D = this.netS;
    this.netS = 0;
    this.wnd = windAt(this.s.tm || 0, this.wx.rain);
    this.sun = sunPower(this.ck, this.wx);
    // najpierw woda mówi, czego chce, potem prąd, a na końcu tyle wody, ile pompy dały radę wypompować
    for (const n of this.nets)
      if (n.b === 2) {
        n.use = n.el.reduce((s, e) => s + (e.E.wet ? e.E.wet * this.busy(e) : 0), 0);
        n.want = n.use > 0 || n.el.some((e) => e.E.tank && (e.p.e || 0) < e.E.tank - 1);
      }
    for (const b of [1, 2])
      for (const n of this.nets) {
        if (n.b !== b) continue;
        const cap = b === 1 ? 'bat' : 'tank',
          rate = b === 1 ? RATE : FLOW,
          st = n.el.filter((e) => e.E[cap]);
        n.gen = 0;
        if (b === 1) {
          n.use = 0;
          for (const e of n.el) {
            e.out = e.p.t === 'turbine' ? e.E.gen * this.wnd : e.p.t === 'solar' ? e.E.gen * this.sun : 0;
            n.gen += e.out;
            if (e.E.use) n.use += e.E.use * this.busy(e);
          }
        } else
          for (const e of n.el)
            if (e.p.t === 'pompa') {
              const u = e.n[1] ? e.n[1].u : 0;
              e.out = e.src ? e.max * Math.max(SLOW, u >= LOWV ? u : 0) : 0;
              n.gen += e.out;
            } else if (e.E.tank && this.wx.rain > 0.1) n.gen += 0.6 * this.wx.rain; // deszczówka
        n.loss = n.use > 0 ? n.len / LOSS[b] : 0;
        const need = n.use + n.loss,
          left = n.gen - need;
        n.mv = 0;
        if (st.length && left > 0) {
          for (const e of st) {
            const q = Math.min(rate, left / st.length, (e.E[cap] - (e.p.e || 0)) / D);
            if (q > 0) {
              this.fill(e, q * D, cap);
              n.mv += q;
            }
          }
        } else if (st.length && left < 0) {
          const full = st.filter((e) => (e.p.e || 0) > 0);
          for (const e of full) {
            const q = Math.min(rate, -left / full.length, e.p.e / D);
            this.fill(e, -q * D, cap);
            n.mv -= q;
          }
        }
        const on = n.gen + Math.max(0, -n.mv);
        n.u = need > 0.01 ? clamp(on / need) : on > 0 || st.some((e) => e.p.e > 0) ? 1 : 0;
      }
    this.netBad();
    if (!this.auth) return;
    // poidła na rurze napełniają się same
    for (const e of this.NE.values())
      if (e.p.t === 'poidlo' && e.n[2] && e.n[2].u >= LOWV && (e.p.f || 0) < 24) {
        const w = e.p.f || 0;
        e.p.f = Math.min(24, w + D * 1.6 * e.n[2].u);
        if (FL(w / 3) !== FL(e.p.f / 3)) {
          this.dc.add(e.k);
          this.dirty = true;
        }
      }
  }
  // dlaczego nie działa, w kilku słowach; null: działa albo nie ma nic do roboty
  why(e) {
    const p = e.p,
      w = e.n[2],
      a = e.n[1];
    if (p.t === 'pompa') return e.src ? null : _t('za daleko od wody');
    if (e.E.opt) return a.len && p.bn > 0 && a.u < LOWV ? (a.gen > 0 ? _t('za mało prądu') : _t('brak prądu')) : null;
    if (p.t === 'arm' || p.t === 'mill') return a.u >= LOWV ? null : a.gen > 0 ? _t('za mało prądu') : _t('brak prądu');
    if (p.t === 'poidlo' && !w.len && w.el.length < 2) return null; // zwykłe poidło na konewkę
    if (!e.E.wet || w.u >= LOWV || !this.busy(e)) return null;
    const P = w.el.filter((q) => q.p.t === 'pompa');
    if (P.length) return P.some((q) => q.src) ? _t('za mało wody') : _t('pompa nie ma wody');
    return w.el.some((q) => q.E.tank) ? _t('zbiornik pusty') : w.len ? _t('rura bez pompy') : _t('podłącz rurę');
  }
  // spis tego, co stoi z braku prądu albo wody: napisy nad urządzeniami
  netBad() {
    const l = [];
    for (const e of this.NE.values()) {
      const t = this.why(e);
      if (t) l.push([e.x + 0.5, e.z + 0.5, t]);
    }
    const k = l.join();
    if (k === this.badK) return;
    this.badK = k;
    this.bad = l;
    this.app.relabel && this.app.relabel();
  }
  // zapas zmienia się u wszystkich tak samo, a gospodarz co jakiś czas wysyła swoją liczbę
  fill(e, d, cap) {
    const w = e.p.e || 0,
      m = e.E[cap];
    e.p.e = clamp(w + d, 0, m);
    if (this.auth && FL((w / m) * 20) !== FL((e.p.e / m) * 20)) this.dc.add(e.k);
  }
  // jak mocno pracuje urządzenie w tej kratce: 0..1
  drive1(x, z) {
    const e = this.NE.get(key(x, z));
    if (!e) return 0;
    if (e.p.t === 'pompa') return e.src ? Math.max(SLOW, e.n[1] ? e.n[1].u : 0) : 0; // bez prądu też działa, tylko wolno
    const n = e.n[e.p.t === 'sprinkler' || e.p.t === 'poidlo' ? 2 : 1];
    return n ? n.u : 0;
  }
  /* ---------- opis na pasku i w oknie ---------- */
  netInfo(x, z) {
    const e = this.NE.get(key(x, z));
    if (!e) return null;
    const a = e.n[1],
      w = e.n[2],
      p = e.p,
      E = e.E,
      volt = (n) => _t`prąd ${one(n.gen + Math.max(0, -n.mv))} z ${one(n.use + n.loss)}, napięcie ${pr(n.u)}`,
      pres = (n) => _t`woda ${one(n.gen + Math.max(0, -n.mv))} z ${one(n.use + n.loss)}, ciśnienie ${pr(n.u)}`;
    let t = '';
    if (p.t === 'turbine') t = _t`wiatr ${pr(this.wnd)}, daje ${one(e.out || 0)} z ${E.gen}; cała sieć: ${volt(a)}`;
    else if (p.t === 'solar') t = _t`słońce ${pr(this.sun)}, daje ${one(e.out || 0)} z ${E.gen}; cała sieć: ${volt(a)}`;
    else if (E.bat)
      t = _t`naładowany ${pr((p.e || 0) / E.bat)}${a.mv > 0.05 ? _t(', ładuje się') : a.mv < -0.05 ? _t(', oddaje prąd') : ''}; ${volt(a)}`;
    else if (E.tank)
      t = _t`pełny w ${pr((p.e || 0) / E.tank)}${w.mv > 0.05 ? _t(', napełnia się') : w.mv < -0.05 ? _t(', oddaje wodę') : ''}; ${pres(w)}`;
    else if (p.t === 'pompa')
      t = !e.src
        ? _t`za daleko od wody: przestaw ją bliżej studni albo stawu (do ${SUCK} kratek) albo dociągnij tam rurę`
        : a.u < LOWV
          ? `${a.len || a.el.length > 1 ? _t`prąd za słaby (${pr(a.u)}), działa wolno` : _t('działa bez prądu, ale wolno, z kablem da więcej')}: ${one(e.out || 0)} z ${one(e.max)}; ${pres(w)}`
          : _t`pompuje ${one(e.out || 0)} z ${one(e.max)}; ${pres(w)}, napięcie ${pr(a.u)}`;
    else if (E.wet) t = !w.gen && w.u < LOWV ? _t('brak wody (prądu nie potrzebuje): połącz rurą z pompą albo zbiornikiem') : pres(w);
    else t = !a.gen && a.u < LOWV ? _t('brak prądu: połącz kablem z wiatraczkiem, panelem albo akumulatorem') : volt(a);
    return [PARTS[p.t].n, t];
  }
  /* ---------- podgląd instalacji ---------- */
  viewNet() {
    const A = this.act,
      see = A && A.nk && this.NE.get(A.nk),
      q = this.build && this.sel && this.sel[0] === 'Q' && NETB[this.sel.slice(2)],
      on = this.build || !!see;
    if (!on) {
      if (this.nvG) this.nvG.visible = false;
      return;
    }
    if (!this.nvG) {
      this.nvG = new THREE.Group();
      this.root.add(this.nvG);
      this.nvM = [1, 2].map((b) => {
        const m = new THREE.InstancedMesh(
          new THREE.BoxGeometry(1, 0.05, 1),
          new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false }),
          4000,
        );
        m.frustumCulled = false;
        m.renderOrder = 6 + b;
        this.nvG.add(m);
        return m;
      });
    }
    this.nvG.visible = true;
    // rodzaj, który właśnie układam, jest wyraźny, drugi blednie
    this.nvM.forEach((m, i) => (m.material.opacity = q ? (q === i + 1 ? 0.95 : 0.3) : 0.8));
    const sg = this.netV + '/' + (this.nets || []).map((n) => (n.u >= 0.85 ? 2 : n.u >= LOWV ? 1 : 0)).join('') + (this.nets || []).length;
    if (sg === this.nvS && this.nvT > this.t) return;
    this.nvS = sg;
    this.nvT = this.t + 1;
    const M = new THREE.Matrix4(),
      C = new THREE.Color(),
      n = [0, 0];
    for (const w of this.nets || []) {
      const i = w.b - 1,
        m = this.nvM[i],
        o = i ? 0.13 : -0.13,
        idle = !w.el.length;
      C.set(idle ? '#cfd6d8' : w.u >= 0.85 ? (i ? '#46b4f0' : '#ffd23e') : w.u >= LOWV ? '#ff9a3c' : '#ff4d4d');
      const put = (x, z, a, d) => {
        if (n[i] >= 4000) return;
        M.makeScale(a, 1, d).setPosition(x, 0.12, z);
        m.setMatrixAt(n[i], M);
        m.setColorAt(n[i]++, C);
      };
      for (const k of w.cells) {
        const [x, z] = un(k),
          X = x + 0.5 + o,
          Z = z + 0.5 + o;
        put(X, Z, 0.2, 0.2);
        for (const [a, d] of N4) {
          const r = key(x + a, z + d),
            e = this.NE.get(r);
          if ((a > 0 || d > 0) && (this.NT.get(r) || 0) & w.b) put(X + a * 0.5, Z + d * 0.5, a ? 1 : 0.09, d ? 1 : 0.09);
          else if (e && e.E.k & w.b && !((this.NT.get(r) || 0) & w.b)) put(X + a * 0.3, Z + d * 0.3, a ? 0.6 : 0.09, d ? 0.6 : 0.09);
        }
      }
    }
    // skąd pompa zasysa wodę
    C.set('#46b4f0');
    for (const e of this.NE.values()) {
      if (e.p.t !== 'pompa' || !e.src) continue;
      const [sx, sz, sr] = e.src,
        dx = e.x + 0.5 - sx,
        dz = e.z + 0.5 - sz,
        d = Math.hypot(dx, dz);
      if (d - sr > SUCK) continue;
      for (let q = sr * 0.6; q < d - 0.4; q += 0.42) {
        if (n[1] >= 4000) break;
        M.makeScale(0.16, 1, 0.16).setPosition(sx + (dx / d) * q, 0.12, sz + (dz / d) * q);
        this.nvM[1].setMatrixAt(n[1], M);
        this.nvM[1].setColorAt(n[1]++, C);
      }
    }
    this.nvM.forEach((m, i) => {
      m.count = n[i];
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
  }
}
