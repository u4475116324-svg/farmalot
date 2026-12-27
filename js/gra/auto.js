// Auto: z dobrym narzędziem gracz sam zbiera wszystko z kratek dookoła, także idąc powoli.
// Metody trafiają do klasy Game (patrz game.js).
import { best, MATS } from '../dane/data.js';
import { clamp } from '../grafika/engine.js';
import * as BL from '../grafika/buildings.js';
import { canGrow } from './poziomy.js';
import { tree, key, FL } from './wspolne.js';
import { XB } from './wild.js';
import { _t } from '../jezyk/t.js';

// co robi dany tryb; przycisk wybiera go po tym, co akurat jest pod ręką
export const AUTO = {
  harv: 'plon',
  item: 'plon',
  apple: 'plon',
  sow: 'siew',
  mow: 'siano',
  mine: 'skały',
  chop: 'drewno',
  log: 'drewno',
  deliver: 'budowa',
  work: 'budowa',
  fix: 'naprawa',
  pave: 'ścieżka',
};
const HANDS = { sow: 1, harv: 1, item: 1, apple: 1, deliver: 1, work: 1, fix: 1, pave: 1 }, // to da się robić też gołymi rękami, tylko wolniej
  SITE = { budowa: 1, naprawa: 1, ścieżka: 1 }; // tu torba się opróżnia, a po robocie tryb sam się wyłącza
const WORKS = {
    harv: 'harvest',
    sow: 'sow',
    apple: 'apple',
    mow: 'mow',
    mine: 'mine',
    chop: 'chop',
    log: 'log',
    deliver: 'deliver',
    work: 'build',
    fix: 'build',
    pave: 'pave',
  },
  FAR = 1.75;

export class Auto {
  // najszybsze narzędzie do tej roboty albo null, gdy bez narzędzia się nie da
  autoTool(c, e) {
    const b = best(c === 'item' ? (e.k === 'egg' ? 'egg' : 'dung') : WORKS[c], this.v.tools);
    return b.tool || (HANDS[c] && !b.miss) ? b : null;
  }
  // budowa, naprawa i układanie ścieżki: co da się teraz zrobić przy najbliższym placu
  siteList(kind) {
    const m = this.me.G.position,
      out = [];
    this.autoNo = null;
    if (kind === 'ścieżka') {
      for (let i = -2; i <= 2; i++)
        for (let j = -2; j <= 2; j++) {
          const x = FL(m.x) + i,
            z = FL(m.z) + j,
            p = this.at(x, z),
            d = Math.hypot(x + 0.5 - m.x, z + 0.5 - m.z);
          if (!p || p.t !== 'sc_plan' || d > 2.4) continue;
          if (this.pathStock(p.k, x + 0.5, z + 0.5) > 0) out.push({ cmd: ['pave', x, z], x: x + 0.5, z: z + 0.5, d });
          else this.autoNo = _t('brakuje materiału na ścieżkę');
        }
    } else
      for (const b of this.s.bld) {
        if ((b.f || null) !== this.here) continue;
        const [w, h] = BL.size(b.t, b.r),
          x = clamp(m.x, b.x, b.x + w),
          z = clamp(m.z, b.z, b.z + h),
          d = Math.hypot(x - m.x, z - m.z);
        if (d > 2.4) continue;
        if (kind === 'naprawa') {
          if (b.s >= 4 && !b.up && canGrow(b.t) && (b.du ?? 1) < 0.985) out.push({ cmd: ['fix', b.i], x, z, d });
          continue;
        }
        if (b.s >= 4 && !b.up) continue;
        const L = Object.entries(this.lack(b)),
          have = this.matNear(b);
        if (!L.length) out.push({ cmd: ['work', b.i], x, z, d });
        else if (L.some(([k]) => have[k] > 0)) out.push({ cmd: ['deliver', b.i], x, z, d });
        else
          this.autoNo =
            _t('brakuje: ') + L.map(([k, n]) => `${MATS[k].n} ${n}`).join(', ') + _t('. Przynieś w torbie albo postaw paletę obok');
      }
    for (const e of out) {
      const b = this.autoTool(e.cmd[0]);
      if (!b) {
        this.autoNo = _t('potrzebne: ') + best(WORKS[e.cmd[0]], this.v.tools).miss;
        return [];
      }
      Object.assign(e, { time: b.time, tool: b.tool });
    }
    return out.sort((a, b) => a.d - b.d);
  }
  autoList(kind) {
    if (SITE[kind]) return this.siteList(kind);
    const m = this.me.G.position,
      out = [],
      S = this.s,
      cx = FL(m.x),
      cz = FL(m.z),
      add = (cmd, x, z, k, e, r = FAR) => {
        const d = Math.hypot(x - m.x, z - m.z);
        if (d > r || (k && this.pend.has(k)) || AUTO[cmd[0]] !== kind) return;
        const b = this.autoTool(cmd[0], e);
        if (b) out.push({ cmd, x, z, d, key: k, time: b.time, tool: b.tool });
      };
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const x = cx + i,
          z = cz + j,
          p = this.at(x, z),
          k = key(x, z),
          near = Math.abs(i) < 2 && Math.abs(j) < 2;
        if (!p) {
          if (kind === 'siano' && near && this.ck.snow < 0.4 && this.okCell(x, z, 'plot'))
            add(['mow', x, z], x + 0.5, z + 0.5, k, null, 2.2);
        } else if (p.t === 'plot') {
          if (p.c && p.g >= 1 && near) add(['harv', x, z], x + 0.5, z + 0.5, k, null, 2.2);
          if (!p.c && near && this.v.seeds[this.seed] > 0) add(['sow', x, z, this.seed], x + 0.5, z + 0.5, k, null, 2.2);
        } else if (p.t === 't_apple') {
          if ((p.g ?? 1) >= 1) add(['apple', x, z], x + 0.5, z + 0.5, k, null, 2.2);
        } else if (tree(p.t)) add(['chop', x, z], x + 0.5, z + 0.5, k, null, 2);
        else if (p.t === 'rock') add(['mine', x, z], x + 0.5, z + 0.5, k, null, 2);
      }
    if (kind === 'plon') for (const e of S.items) if (Math.abs(e.x - m.x) < 2.2) add(['item', e.i], e.x, e.z, 'i' + e.i, e, 2);
    if (kind === 'drewno')
      for (const e of S.logs || []) {
        if (this.fells?.some((q) => q.i === e.i)) continue;
        const [x, z] = this.logNear(e, m.x, m.z);
        add(['log', e.i], x, z, null, null, 2.6);
      }
    out.sort((a, b) => a.d - b.d);
    // najpierw porąbać to, co leży, dopiero potem ścinać następne
    if (kind === 'drewno') out.sort((a, b) => (a.cmd[0] === 'log' ? 0 : 1) - (b.cmd[0] === 'log' ? 0 : 1));
    return out;
  }
  // jaki tryb proponuje przycisk; null, gdy nie ma czego zbierać albo brakuje narzędzia
  autoKind() {
    if (!this.autoFree()) return null;
    const a = this.act && this.act.cmd,
      b = this.act2 && this.act2.cmd;
    for (const c of [a, b]) {
      const k = c && AUTO[c[0]];
      if (k && this.autoList(k).length) return k;
    }
    return ['plon', 'budowa', 'ścieżka', 'siew'].find((k) => this.autoList(k).length) || null;
  }
  autoFree() {
    return !(
      this.build ||
      this.me.sit ||
      this.drv() ||
      this.mount() ||
      this.tg ||
      this.held() ||
      this.pushed() ||
      this.loadOn('p' + this.myId) ||
      this.me.G.position.x > XB
    );
  }
  setAuto(on) {
    if (on) {
      const k = this.autoKind();
      if (!k) return this.app.toast(_t('Nie ma tu nic do zrobienia.'));
      this.auto = k;
      this.sel1 = null;
      if (this.job) this.stop();
    } else {
      this.auto = null;
      if (this.job && this.job.d.auto) this.stop();
    }
  }
  // co pół sekundy: czy pokazać przycisk; a gdy tryb działa, zaczyna następną robotę
  runAuto(dt) {
    this.flushSum();
    if ((this.auT = (this.auT || 0) - dt) < 0) {
      this.auT = 0.4;
      this.auK = this.auto || (this.job ? this.auK : this.autoKind());
    }
    if (!this.auto || this.job || this.cool > 0 || this.sel1) return;
    if (!this.autoFree()) return;
    if ((this.auN = (this.auN || 0) - dt) > 0) return;
    this.auN = 0.15;
    if (this.auto === 'siew' && !(this.v.seeds[this.seed] > 0)) {
      this.auto = null;
      return this.app.toast(_t('Auto wyłączone: skończyły się te nasiona. Zmień rodzaj albo zamów przy tablicy.'));
    }
    if (!SITE[this.auto] && this.auto !== 'siew' && this.tired()) {
      this.auto = null;
      return this.app.toast(_t('Auto wyłączone: więcej nie udźwigniesz. Odłóż coś do skrzyni, na paletę albo podstaw taczkę.'));
    }
    const l = this.autoList(this.auto);
    if (!l.length && SITE[this.auto]) {
      // plac skończony, za daleko albo czegoś brakuje; chwila zwłoki, bo u gościa stan przychodzi z opóźnieniem
      if ((this.auE = (this.auE || 0) + 0.15) < (this.autoNo ? 0.5 : 1.2)) return;
      this.auE = 0;
      this.auto = null;
      if (this.autoNo) this.app.toast(_t`Auto wyłączone: ${this.autoNo}.`);
      return;
    }
    this.auE = 0;
    if (!l.length) return;
    // zawsze jedna rzecz naraz, tak samo szybko jak ręcznie: na duże pola są maszyny
    const c = l[0].cmd[0],
      no = this.no(c, l[0].cmd.slice(1));
    if (no) {
      this.auto = null;
      return this.app.toast(no);
    }
    this.begin({
      auto: 1,
      label: _t('Auto'),
      sub: '',
      ...(this.auto === 'siew' ? { seed: 1 } : {}), // podczas siania nadal można zmienić nasiona
      tool: l[0].tool,
      time: l[0].time,
      x: l[0].x,
      z: l[0].z,
    });
  }
  // zbiera napisy z jednej rundy; true: napis połknięty, pokaże się suma
  popSum(x, z, s) {
    if (!(this.t < (this.sumT || 0))) return false;
    const m = this.me.G.position,
      q = /^\+(\d+) ([^,]+)/.exec(s);
    if (!q || Math.hypot(x - m.x, z - m.z) > 4) return false;
    const S = (this.sums ||= new Map());
    S.set(q[2], (S.get(q[2]) || 0) + +q[1]);
    return true;
  }
  flushSum() {
    if (!this.sums || !this.sums.size || this.t < this.sumT) return;
    const m = this.me.G.position;
    let y = 1.7;
    for (const [n, q] of this.sums) {
      this.app.pop(m.x, y, m.z, `+${q} ${n}`);
      y += 0.4;
    }
    this.sums.clear();
  }
  // koniec roboty: bierze to, co jest najbliżej teraz, bo gracz mógł się przesunąć
  autoDone() {
    this.sumT = this.t + (this.auth ? 0.05 : 0.6);
    const e = this.autoList(this.auto)[0];
    if (!e) return;
    if (e.key && !this.auth) this.pend.set(e.key, this.t + 0.9);
    this.send(...e.cmd);
  }
}
