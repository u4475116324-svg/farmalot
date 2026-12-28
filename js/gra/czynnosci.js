// Która poza pasuje do której czynności, i co widać w chwili uderzenia narzędzia: ziemia, wióry, iskry, krople.
// Same pozy są w grafika/ruchy.js. Metody trafiają do klasy Game (patrz game.js).
import { ACT, PROP, HIT, beats } from '../grafika/ruchy.js';
import { small } from './wspolne.js';

const A = ACT;
// rodzaj pracy z tabeli WORK; po ukośniku: gdy robisz to tym narzędziem
const KIND = {
  till: A.hoe,
  'till/': A.pluck, // bez motyki, rękami
  sow: A.sow,
  water: A.water,
  refill: A.refill,
  fert: A.toss,
  harvest: A.pluck,
  'harvest/sickle': A.sickle,
  chop: A.chop,
  'chop/saw': A.saw,
  log: A.stump,
  'log/saw': A.saw,
  stump: A.stump,
  pave: A.pluck,
  mine: A.mine,
  apple: A.fruit,
  egg: A.lift,
  dung: A.lift,
  'dung/fork': A.fork,
  mow: A.mow,
  brush: A.brush,
  pour: A.pour,
  sellani: A.pet,
  feed: A.toss,
  pet: A.pet,
  milk: A.milk,
  shear: A.shear,
  carry: A.lift,
  rope: A.rope,
  treat: A.pet,
  unpack: A.lift,
  deliver: A.lift,
  build: A.work,
  'build/hammer': A.hammer,
  sleep: A.lift,
};
// czynności bez wpisu w WORK, po nazwie polecenia
const CMD = {
  tie: A.rope,
  free: A.rope,
  unlasso: A.rope,
  hitch: A.rope,
  tow: A.rope,
  ride: A.lift,
  doors: A.pet,
  belt: A.lift,
  dig: A.stump,
  gravel: A.toss,
};
export const actOf = (d) => {
  if (d.act) return d.act;
  const k = d.kind;
  return (k && (KIND[k + '/' + (d.tool || '')] || KIND[k])) || (d.cmd && CMD[d.cmd[0]]) || (d.cmd ? A.lift : A.work);
};
// co leci spod narzędzia: kolor, ile, rozmiar, prędkość, na jakiej wysokości i jak daleko od gracza
const CHIPS = {
  [A.hoe]: ['#8a5f3f', 5, 0.1, 1.5, 0.06, 0.85],
  [A.stump]: ['#d8a978', 5, 0.09, 1.7, 0.2, 0.8],
  [A.chop]: ['#e2b98a', 6, 0.09, 1.9, 0.55, 0.85],
  [A.saw]: ['#ecd2a4', 3, 0.05, 0.9, 0.5, 0.75],
  [A.mine]: ['#c9c5c0', 6, 0.1, 2, 0.35, 0.9],
  [A.hammer]: ['#e8d3a8', 2, 0.06, 1.1, 0.75, 0.6],
  [A.sickle]: ['#b9cf6a', 3, 0.07, 1.1, 0.25, 0.8],
  [A.mow]: ['#8fc454', 6, 0.08, 1.4, 0.12, 1.05],
};

export class Moves {
  // zwierzę małe: gracz kuca, duże: głaszcze na stojąco
  poseOf(d) {
    const a = actOf(d);
    if (a !== A.pet || !d.ai) return a;
    const w = this.ani(d.ai);
    return w && (small(w.k) || w.ag !== undefined || w.k === 'cat' || w.k === 'dog') ? A.petlow : a;
  }
  propOf(d) {
    return d.tool || PROP[d.pose] || null;
  }
  // pozycja w ruchu zależy od postępu pracy, więc ostatnie uderzenie wypada na jej koniec
  jobPose(j) {
    const d = j.d,
      n = beats(d.pose, d.time),
      f = Math.min(0.9999, j.t / d.time) * n,
      c = f % 1,
      h = HIT[d.pose];
    this.me.ph = c;
    if (h !== undefined) {
      const k = Math.floor(f - h);
      if (k !== j.hit && f >= h) {
        j.hit = k;
        this.chips(this.me, d.pose, d.time);
      }
    } else if (d.pose === A.water || d.pose === A.pour) this.drops(d, c);
    else if (d.pose === A.sow && Math.random() < 0.35) this.seeds();
    return d.pose;
  }
  chips(p, a, time) {
    const e = CHIPS[a];
    if (!e) return;
    const g = p.G,
      r = g.rotation.y;
    // przy szybkiej robocie mniej okruchów, bo uderzeń jest więcej
    this.app.fx.burst(
      g.position.x + Math.sin(r) * e[5],
      g.position.y + e[4],
      g.position.z + Math.cos(r) * e[5],
      time < 0.8 ? 2 : e[1],
      e[0],
      e[3],
      e[2],
    );
  }
  drops(d, c) {
    if (c < 0.2 || c > 0.86) return;
    const g = this.me.G,
      r = g.rotation.y,
      s = Math.sin(r),
      k = Math.cos(r);
    for (let i = 0; i < 2; i++) {
      const u = (Math.random() - 0.5) * 0.3;
      this.app.fx.add(
        g.position.x + s * 0.72 + k * u,
        g.position.y + 0.52,
        g.position.z + k * 0.72 - s * u,
        s * 0.5,
        -0.1,
        k * 0.5,
        '#8fd8ee',
        0.4,
        0.05,
        6,
      );
    }
  }
  seeds() {
    const g = this.me.G,
      r = g.rotation.y,
      u = (Math.random() - 0.5) * 0.9;
    this.app.fx.add(
      g.position.x + Math.sin(r + u) * 0.45,
      0.62,
      g.position.z + Math.cos(r + u) * 0.45,
      Math.sin(r + u) * 1.1,
      0.4,
      Math.cos(r + u) * 1.1,
      '#e8cf8a',
      0.5,
      0.045,
      6,
    );
  }
  // pozy bez pracy: skok, wspinanie, pchanie, ciągnięcie, celowanie
  idlePose(pull, horse) {
    if (horse) return A.ride;
    if (this.held() || this.loadOn('p' + this.myId)) return A.carry;
    if (this.pushed()) return A.push;
    if (this.eatT > this.t) return A.eat;
    if (this.onLad && this.gy > 0.05) return A.climb;
    if (this.jy > this.gy + 0.12) return A.jump;
    if (this.tg) return A.whirl;
    if (pull) return A.pull;
    return 0;
  }
}
