// Ruchy postaci: osobna poza dla każdej czynności. Numer ruchu idzie przez sieć, więc koledzy widzą to samo.
// Każda poza ustawia cele dla stawów, a person() w models.js płynnie do nich dochodzi.
// Znaki: ramię i udo ujemne = do przodu, łokieć ujemny = zgięty w górę, kolano dodatnie = zgięte w tył, tułów dodatni = pochylony.
import { clamp, lerp, smooth } from './engine.js';

export const ACT = {
  work: 1,
  carry: 2,
  ride: 3,
  hoe: 4,
  chop: 5,
  saw: 6,
  mine: 7,
  hammer: 8,
  sow: 9,
  water: 10,
  sickle: 11,
  mow: 12,
  fruit: 13,
  fork: 14,
  milk: 15,
  shear: 16,
  brush: 17,
  pet: 18,
  rope: 19,
  lift: 20,
  refill: 21,
  pour: 22,
  crank: 23,
  press: 24,
  churn: 25,
  weave: 26,
  bake: 27,
  eat: 28,
  push: 29,
  pluck: 30,
  pull: 31,
  drive: 32,
  jump: 33,
  stump: 34,
  climb: 35,
  petlow: 36,
  toss: 37,
  whirl: 38,
};
const A = ACT;
// co trzyma, gdy czynność nie ma narzędzia z listy TOOLS
export const PROP = { [A.sow]: 'pouch', [A.bake]: 'peel' };
// ile sekund trwa jeden ruch; 0 = jeden ruch na całą czynność
const BEAT = {
  [A.work]: 0.7,
  [A.hoe]: 0.9,
  [A.chop]: 0.88,
  [A.saw]: 0.44,
  [A.mine]: 1,
  [A.hammer]: 0.55,
  [A.sow]: 0.9,
  [A.sickle]: 0.5,
  [A.mow]: 0.65,
  [A.fruit]: 0.85,
  [A.fork]: 0,
  [A.milk]: 0.62,
  [A.shear]: 0.7,
  [A.brush]: 0.75,
  [A.pet]: 0.7,
  [A.petlow]: 0.7,
  [A.rope]: 0.65,
  [A.crank]: 0.7,
  [A.press]: 1.2,
  [A.churn]: 0.55,
  [A.weave]: 0.8,
  [A.eat]: 0.7,
  [A.pluck]: 0.7,
  [A.stump]: 0.95,
};
// ile ruchów zmieści się w czynności, żeby ostatni skończył się razem z nią
export const beats = (act, time) => (BEAT[act] ? Math.max(1, Math.round(time / BEAT[act])) : 1);
// w którym miejscu ruchu narzędzie uderza
export const HIT = {
  [A.hoe]: 0.64,
  [A.chop]: 0.64,
  [A.mine]: 0.64,
  [A.stump]: 0.64,
  [A.hammer]: 0.6,
  [A.sickle]: 0.5,
  [A.mow]: 0.5,
  [A.saw]: 0.5,
};

// zamach: 0 u góry, 1 w dole; wolno w górę, szybko w dół
const swing = (c) => (c < 0.48 ? 1 - smooth(c / 0.48) : c < 0.54 ? 0 : c < 0.64 ? ((c - 0.54) / 0.1) ** 2 : 1);
const wave = (c) => Math.sin(c * 6.2832);
const bend = (o, k) => {
  // przysiad: stopy zostają na ziemi
  const a = k * 1.25;
  o.lL = o.lR = -a;
  o.kL = o.kR = 2 * a;
  o.y -= 0.37 * (1 - Math.cos(a));
  o.z -= 0.12 * k;
};
const both = (o, x, e, z = 0.22) => {
  o.aR = [x, 0, -z];
  o.aL = [x, 0, z];
  o.eR = o.eL = e;
};
// długi trzonek: druga ręka chwyta go dalej, więc idzie mocno do środka
const two = (o, x, e) => {
  o.aR = [x, 0, -0.14];
  o.eR = e;
  o.aL = [x - 0.14, 0, 0.74];
  o.eL = e * 0.45;
};
const step = (o, a) => {
  // wykrok: jedna noga z przodu
  o.lL = -a;
  o.kL = a * 0.7;
  o.lR = a * 0.8;
  o.kR = a * 0.25;
  o.y -= a * a * 0.12;
};
const chopper =
  (up, dn, lean, tw, yaw = 0) =>
  (o, c) => {
    const k = swing(c);
    two(o, lerp(up, dn, k), lerp(-0.7, -0.12, k));
    o.b = [lerp(-0.12, lean, k), lerp(yaw, -yaw * 0.4, k), 0];
    o.tw = lerp(up * 0.86, tw, k);
    o.h = [lerp(0.1, -lean * 0.4, k), 0];
    step(o, 0.3);
  };
const P = {
  [A.work](o, c) {
    const q = wave(c);
    both(o, -1.05, -0.5 + q * 0.35, 0.12);
    o.eL = -0.5 - q * 0.35;
    o.b = [0.26, 0, 0];
  },
  [A.carry](o) {
    both(o, -1.05, -0.35, 0.04);
    o.b = [-0.05, 0, 0];
  },
  [A.ride](o, c, t) {
    o.lL = o.lR = -1.35;
    o.kL = o.kR = 1.05;
    o.sp = 0.42;
    both(o, -0.75 + Math.sin(t * 5) * 0.03, -0.55, 0.16);
    o.b = [0.06, 0, 0];
  },
  [A.drive](o, c, t) {
    o.lL = o.lR = -1.45;
    o.kL = o.kR = 1.3;
    both(o, -1.05, -0.35, 0.1);
    o.aR[0] += Math.sin(t * 1.3) * 0.08;
    o.aL[0] -= Math.sin(t * 1.3) * 0.08;
  },
  [A.hoe]: chopper(-2.5, -0.72, 0.42, 0.8),
  [A.mine]: chopper(-2.85, -0.95, 0.42, 0.62),
  [A.stump]: chopper(-2.7, -0.7, 0.55, 0.7),
  [A.chop](o, c) {
    chopper(-2.45, -1.12, 0.16, 0.08, 0.75)(o, c);
  },
  [A.saw](o, c) {
    const q = wave(c);
    o.aR = [-0.62 - q * 0.42, 0, -0.05];
    o.eR = -0.85 + q * 0.62;
    o.aL = [-1.05, 0, 0.55];
    o.eL = -0.2;
    o.tw = 0.06;
    o.b = [0.34 + q * 0.06, -0.12 * q, 0];
    bend(o, 0.42);
    o.h = [-0.1, 0];
  },
  [A.hammer](o, c) {
    const k = swing(c);
    o.aR = [lerp(-1.9, -1.2, k), 0, 0];
    o.eR = lerp(-1.35, -0.2, k);
    o.tw = lerp(-2.3, 0.05, k);
    o.aL = [-1.25, 0, 0.32];
    o.eL = -0.25;
    o.b = [0.14, lerp(0.14, -0.06, k), 0];
  },
  [A.sow](o, c) {
    const q = wave(c);
    o.aL = [-0.55, 0, 0.42];
    o.eL = -1.25;
    o.aR = [-0.95 + Math.cos(c * 6.2832) * 0.2, 0, -0.35 - q * 0.45];
    o.eR = -0.45 - q * 0.2;
    o.b = [0.3, -q * 0.22, 0];
    o.h = [0.12, 0];
  },
  [A.water](o, c, t) {
    const k = smooth(clamp(c * 5)) * smooth(clamp((1 - c) * 6));
    o.aR = [-0.98 + Math.sin(t * 6) * 0.04 * k, Math.sin(t * 3) * 0.12 * k, 0.05];
    o.eR = -0.3;
    o.tw = lerp(-1.57, -0.72, k);
    o.aL = [-0.25, 0, 0.1];
    o.eL = -0.4;
    o.b = [0.2 + 0.1 * k, 0.12, 0.04];
    o.h = [0.15, 0];
  },
  [A.refill](o, c) {
    const k = Math.sin(clamp(c) * Math.PI);
    bend(o, 0.62 * k);
    o.b = [0.15 + 0.45 * k, 0, 0];
    o.aR = [-0.85, 0, 0.02];
    o.eR = -0.15;
    o.tw = lerp(-1.57, -0.85, Math.sin(clamp(c * 1.6) * Math.PI));
    o.aL = [-0.55, 0, 0.2];
    o.eL = -0.6;
  },
  [A.pour](o, c) {
    const k = smooth(clamp(c * 3)) * smooth(clamp((1 - c) * 7));
    both(o, -1.2, -0.35, 0.3);
    o.tw = lerp(-1.57, -0.2, k);
    o.b = [0.1 + 0.12 * k, 0, 0];
  },
  [A.sickle](o, c) {
    const k = c < 0.35 ? 1 - smooth(c / 0.35) : c < 0.6 ? smooth((c - 0.35) / 0.25) : 1;
    bend(o, 0.62);
    o.b = [0.5, lerp(0.35, -0.2, k), 0];
    o.aR = [-0.72, lerp(0.75, -0.55, k), lerp(0.35, -0.3, k)];
    o.eR = -0.25;
    o.tw = 0.25;
    o.aL = [-1.0, 0, 0.3];
    o.eL = -0.3;
    o.h = [-0.25, 0];
  },
  [A.pluck](o, c) {
    // zbieranie rękami: chwyta raz jedną, raz drugą
    const q = wave(c);
    bend(o, 0.62);
    o.b = [0.5, q * 0.08, 0];
    o.aR = [-0.85 + Math.max(0, q) * 0.3, 0, -0.15];
    o.aL = [-0.85 + Math.max(0, -q) * 0.3, 0, 0.15];
    o.eR = -0.2 - Math.max(0, q) * 1.1;
    o.eL = -0.2 - Math.max(0, -q) * 1.1;
    o.h = [-0.25, 0];
  },
  [A.mow](o, c) {
    // szeroki łuk całym tułowiem, z prawej na lewą
    const k = c < 0.38 ? 1 - smooth(c / 0.38) : c < 0.72 ? smooth((c - 0.38) / 0.34) : 1;
    o.b = [0.26, lerp(0.85, -0.75, k), 0];
    o.aR = [-0.7, 0, -0.1];
    o.eR = -0.35;
    o.aL = [-0.9, 0, 0.75];
    o.eL = -0.15;
    o.tw = 0.62;
    o.lL = lerp(-0.25, 0.1, k);
    o.lR = lerp(0.1, -0.25, k);
    o.h = [0, lerp(-0.4, 0.4, k)];
  },
  [A.fruit](o, c) {
    const k = c < 0.45 ? smooth(c / 0.45) : 1 - smooth((c - 0.45) / 0.4);
    o.aR = [lerp(-1.3, -2.75, k), 0, lerp(-0.35, 0.05, k)];
    o.eR = lerp(-1.3, -0.12, k);
    o.aL = [-0.45, 0, 0.1];
    o.eL = -1.15;
    o.b = [-0.1, 0.1, 0];
    o.h = [-0.42 * k, 0];
    o.y += 0.035 * k;
    o.kL = o.kR = 0.1 * (1 - k);
  },
  [A.fork](o, c) {
    const dn = smooth(clamp(c / 0.35)) * (1 - smooth(clamp((c - 0.4) / 0.2))),
      up = smooth(clamp((c - 0.45) / 0.25)) * (1 - smooth(clamp((c - 0.86) / 0.14)));
    two(o, -0.8 - up * 0.45, -0.35);
    o.b = [0.18 + dn * 0.34, lerp(0.1, -0.7, up), 0];
    o.tw = 0.45 + dn * 0.3 - up * 0.85;
    step(o, 0.25 + dn * 0.2);
  },
  [A.toss](o, c) {
    // sypie z rąk: karma, obornik bez wideł
    const k = c < 0.4 ? smooth(c / 0.4) : 1;
    const f = clamp((c - 0.45) / 0.2);
    both(o, lerp(-0.5, -1.35, k) - f * 0.1, lerp(-0.9, -0.55, k) + f * 0.45, 0.12);
    o.b = [lerp(0.35, 0.12, k) + f * 0.12, 0, 0];
  },
  [A.milk](o, c) {
    const q = wave(c);
    bend(o, 0.86);
    o.b = [0.26, 0, 0];
    o.aR = [-1.12 + q * 0.14, 0, -0.12];
    o.aL = [-1.12 - q * 0.14, 0, 0.12];
    o.eR = -0.3 - q * 0.22;
    o.eL = -0.3 + q * 0.22;
    o.h = [0.05, 0.35];
  },
  [A.shear](o, c) {
    const q = wave(c);
    bend(o, 0.38);
    o.b = [0.36, q * 0.1, 0];
    o.aR = [-1.0 + q * 0.12, 0, -0.1 - q * 0.3];
    o.eR = -0.35;
    o.tw = 0.12;
    o.aL = [-1.2, 0, 0.12];
    o.eL = -0.2;
  },
  [A.brush](o, c) {
    const q = wave(c);
    o.aR = [-1.35 + q * 0.22, 0, -0.05 - q * 0.4];
    o.eR = -0.25;
    o.tw = -1.9;
    o.aL = [-1.15, 0, 0.1];
    o.eL = -0.3;
    o.b = [0.16, -q * 0.14, 0];
  },
  [A.pet](o, c) {
    const q = wave(c);
    o.aR = [-1.3 + q * 0.1, 0, -0.05 - q * 0.22];
    o.eR = -0.2 - Math.abs(q) * 0.12;
    o.aL = [-0.3, 0, 0.1];
    o.eL = -0.35;
    o.b = [0.16, 0, 0];
    o.h = [0.08, 0];
  },
  [A.petlow](o, c) {
    P[A.pet](o, c);
    o.aR[0] += 0.35;
    bend(o, 0.72);
    o.b = [0.34, 0, 0];
  },
  [A.rope](o, c) {
    const a = c * 6.2832;
    both(o, -1.05, -0.85, 0.32);
    o.aR[0] += Math.sin(a) * 0.22;
    o.eR += Math.cos(a) * 0.32;
    o.aL[0] -= Math.sin(a) * 0.22;
    o.eL -= Math.cos(a) * 0.32;
    o.b = [0.18, 0, 0];
  },
  [A.lift](o, c) {
    // schyla się, chwyta i podnosi
    const k = c < 0.45 ? smooth(c / 0.45) : 1 - smooth((c - 0.5) / 0.45);
    bend(o, 0.78 * k);
    o.b = [0.12 + 0.48 * k, 0, 0];
    both(o, -0.85 - (1 - k) * 0.25, -0.12 - (1 - k) * 0.6, 0.1);
  },
  [A.crank](o, c) {
    const a = c * 6.2832;
    o.aR = [-1.0 - Math.sin(a) * 0.3, 0, -0.02];
    o.eR = -0.62 + Math.cos(a) * 0.45;
    o.aL = [-1.05, 0, 0.12];
    o.eL = -0.4;
    o.b = [0.16 + Math.sin(a) * 0.05, -0.1, Math.cos(a) * 0.03];
  },
  [A.press](o, c) {
    // obraca poprzeczkę śruby: pcha jedną ręką, ciągnie drugą
    const q = wave(c);
    o.aR = [-1.5 - q * 0.22, 0, -0.02];
    o.aL = [-1.5 + q * 0.22, 0, 0.02];
    o.eR = -0.45 + q * 0.42;
    o.eL = -0.45 - q * 0.42;
    o.b = [0.14, q * 0.32, 0];
    o.lL = -0.15 - q * 0.18;
    o.lR = 0.1 + q * 0.18;
    o.h = [0, -q * 0.25];
  },
  [A.churn](o, c) {
    const q = wave(c);
    both(o, -1.12 - q * 0.38, -0.95 + q * 0.42, 0.34);
    o.b = [0.12 - q * 0.08, 0, 0];
    bend(o, 0.12 - q * 0.08);
    o.b[0] += 0.04;
  },
  [A.weave](o, c) {
    // jedna ręka rzuca czółenko, druga dobija nitkę
    const q = wave(c),
      p = Math.max(0, Math.cos(c * 6.2832));
    o.aR = [-1.15, 0, -0.1 - q * 0.42];
    o.eR = -0.3 - Math.abs(q) * 0.15;
    o.aL = [-1.2 + p * 0.35, 0, 0.1];
    o.eL = -0.25 - p * 0.75;
    o.b = [0.18, -q * 0.12, 0];
    o.h = [0.1, -q * 0.2];
  },
  [A.bake](o, c) {
    // łopata wjeżdża do pieca i wraca
    const k = c < 0.45 ? smooth(c / 0.45) : c < 0.6 ? 1 : 1 - smooth((c - 0.6) / 0.4);
    o.aR = [lerp(-0.35, -1.05, k), 0, -0.1];
    o.eR = lerp(-1.2, -0.25, k);
    o.aL = [lerp(-0.75, -1.3, k), 0, 0.62];
    o.eL = lerp(-0.5, -0.1, k);
    o.tw = 0.02;
    o.b = [lerp(0.05, 0.3, k), 0, 0];
    step(o, 0.15 + 0.3 * k);
    o.z += 0.1 * k;
  },
  [A.eat](o, c) {
    const k = smooth(clamp(Math.sin(c * 6.2832) * 0.8 + 0.5));
    o.aR = [-1.05 - k * 0.25, 0, 0.28];
    o.eR = -1.15 - k * 0.75;
    o.aL = [-0.1, 0, 0.08];
    o.eL = -0.25;
    o.h = [k * 0.12, 0];
  },
  [A.push](o) {
    both(o, -0.72, -0.12, 0.02);
    o.b = [0.2, 0, 0];
  },
  [A.pull](o, c, t) {
    const q = Math.sin(t * 5) * 0.06;
    both(o, -1.35 + q, -0.35 - q, 0.24);
    o.b = [-0.34 + q, 0, 0];
    o.lL = -0.5;
    o.kL = 0.15;
    o.lR = -0.15;
    o.kR = 0.55;
    o.z -= 0.08;
  },
  [A.whirl](o, c, t) {
    // kręci lassem nad głową
    const a = t * 9;
    o.aR = [-2.7 + Math.sin(a) * 0.18, 0, Math.cos(a) * 0.2];
    o.eR = -0.35 + Math.cos(a) * 0.15;
    o.aL = [-1.1, 0, 0.1];
    o.eL = -0.5;
    o.b = [0.02, Math.sin(a) * 0.06, 0];
    step(o, 0.25);
  },
  [A.jump](o) {
    o.aR = [-0.5, 0, -0.95];
    o.aL = [-0.5, 0, 0.95];
    o.eR = o.eL = -0.45;
    o.lL = -0.75;
    o.kL = 1.15;
    o.lR = -0.1;
    o.kR = 0.75;
    o.b = [0.08, 0, 0];
  },
  [A.climb](o, c, t, v) {
    const q = Math.sin(t * 7) * Math.min(1, v * 3);
    o.aR = [-2.35 - q * 0.35, 0, 0.05];
    o.aL = [-2.35 + q * 0.35, 0, -0.05];
    o.eR = -0.55 + q * 0.4;
    o.eL = -0.55 - q * 0.4;
    o.lL = -0.5 - q * 0.4;
    o.kL = 0.95 + q * 0.5;
    o.lR = -0.5 + q * 0.4;
    o.kR = 0.95 - q * 0.5;
    o.h = [-0.25, 0];
  },
};
const LEGS = { [A.carry]: 1, [A.push]: 1, [A.eat]: 1, [A.whirl]: 1 }; // przy tych ruchach nogi dalej idą
const zero = () => ({
  aL: [0, 0, 0],
  aR: [0, 0, 0],
  eL: 0,
  eR: 0,
  lL: 0,
  lR: 0,
  kL: 0,
  kR: 0,
  sp: 0,
  b: [0, 0, 0],
  y: 0,
  z: 0,
  h: [0, 0],
  tw: 0,
});
// cele stawów: v prędkość (1 = zwykły krok), act ruch, t czas, c miejsce w ruchu (bez niego liczy się z czasu), ph faza kroku
export function target(v, act, t, c, ph, id) {
  const o = zero(),
    w = Math.min(1, v),
    run = clamp((v - 1.25) / 0.5),
    s = Math.sin(ph) * w;
  o.lL = s * (0.62 + run * 0.2);
  o.lR = -s * (0.62 + run * 0.2);
  o.kL = Math.max(0, -Math.cos(ph)) * w * (0.85 + run * 0.4) + 0.05;
  o.kR = Math.max(0, Math.cos(ph)) * w * (0.85 + run * 0.4) + 0.05;
  o.aL = [-s * (0.6 + run * 0.25), 0, 0.07];
  o.aR = [s * (0.6 + run * 0.25), 0, -0.07];
  o.eL = o.eR = -0.16 - w * 0.2 - run * 0.75;
  o.b = [w * 0.05 + run * 0.1 + (1 - w) * Math.sin(t * 1.9 + id) * 0.012, s * 0.09, 0];
  o.y = Math.abs(Math.cos(ph)) * 0.05 * w;
  o.h = [0, v > 0.1 ? 0 : Math.sin(t * 0.7 + id) * 0.35];
  const f = P[act];
  if (f) {
    const L = LEGS[act] && [o.lL, o.lR, o.kL, o.kR, o.y];
    if (!L) {
      o.lL = o.lR = 0;
      o.kL = o.kR = 0.05;
      o.y = 0;
    }
    o.h = [0, 0];
    o.b = [0, 0, 0];
    f(o, c ?? (BEAT[act] ? (t / BEAT[act]) % 1 : (t / 1.4) % 1), t, v);
    if (L) [o.lL, o.lR, o.kL, o.kR, o.y] = L;
  }
  return o;
}
