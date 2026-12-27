// Pastwiska: trawa ma stan w kwadratach 4×4 m. Zwierzęta ją zjadają, a ona odrasta, tym szybciej, im mniej jest wyjedzona.
// Metody trafiają do klasy Game (patrz game.js).
import { KINDS } from '../dane/data.js';
import { U, clamp, GZ, graze } from '../grafika/engine.js';
import { look } from '../genetyka/genes.js';
import { FL, R, small } from './wspolne.js';
import { _t } from '../jezyk/t.js';

const B = 4,
  YIELD = 0.35, // tyle najedzenia (1 = cały brzuch krowy) daje pełny kwadrat
  GROWTH = 1 / 1000, // odrost przy połowie trawy, w tych samych jednostkach na chwilę
  PER = 14; // tyle m² trawy potrzebuje latem jedno duże zwierzę
const ramp = (x, a, b) => clamp((x - a) / (b - a));
// ile trawa daje w danym dniu roku: wiosną rusza, latem pełnia, jesienią słabnie, zimą nic
export const lush = (y) => (y < 2 ? 0.45 + 0.55 * ramp(y, 0, 0.4) : (1 - 0.8 * ramp(y, 2, 2.75)) * (1 - ramp(y, 2.75, 2.98)));
const wt = (a) => (KINDS[a.k].big ? 1 : 0.3) * (a.ag === undefined ? 1 : 0.4 + 0.5 * a.ag);

export class Pasture {
  get GR() {
    if (this.grO !== (this.s.gr ||= {})) {
      // u gościa nowy stan przychodzi od gospodarza
      this.grO = this.s.gr;
      this.grM = new Map(Object.entries(this.s.gr));
      this.grV = 1;
    }
    return this.grM;
  }
  grassAt(x, z) {
    return this.GR.get(FL(x / B) + ',' + FL(z / B)) ?? 1;
  }
  lushNow() {
    return lush(this.ck.y) * (1 - this.ck.snow);
  }
  // zwierzę skubie: syci się i ubywa trawy; wynik to jakość pastwiska dla niego
  nibble(a, dt, L) {
    const out = L > 0.04 && !KINDS[a.k].pet && !a.held && !a.ride && !this.bAt(a.x, a.z) && this.isLand(FL(a.x), FL(a.z)) !== 'quay';
    let q = 0;
    if (out) {
      const k = FL(a.x / B) + ',' + FL(a.z / B),
        M = this.GR,
        l = M.get(k) ?? 1;
      q = clamp(l * 1.25) * L;
      if (a.n1 < 0.93 && !a.zz) {
        const eat = Math.min(0.95 - a.n1, (dt / 230) * Math.min(1, l * 1.7) * (0.35 + 0.65 * L));
        a.n1 = clamp(a.n1 + eat);
        M.set(k, Math.max(0, l - (eat * wt(a) * look(a.k, a.d).size) / YIELD));
        if (eat > 0 && R() < 0.04) this.taste(a, 'hay', 0.5 + 0.4 * l, 0.12);
      }
    }
    a.gz = (a.gz || 0) + (q - (a.gz || 0)) * Math.min(1, dt / 60);
  }
  regrow(dt) {
    const S = this.lushNow() * (1 + 0.8 * this.wx.rain), // deszcz pomaga trawie
      M = this.GR;
    if (S > 0)
      for (const [k, l] of M) {
        const n = l + ((dt * GROWTH * S) / YIELD) * Math.max(0.16, 4 * l * (1 - l));
        if (n >= 1) M.delete(k);
        else M.set(k, n);
      }
    if (M.size) this.grS = 1;
    this.grT = (this.grT || 0) + dt;
    if (this.grT > 1 && this.auth) {
      this.grT = 0;
      if (this.grS) {
        this.grS = M.size ? 1 : 0;
        this.grV = 1;
        const o = {};
        for (const [k, l] of M) o[k] = +l.toFixed(3);
        this.s.gr = this.grO = o;
        if (this.app.net && this.app.net.live) this.tx('s');
      }
      this.poor();
    }
  }
  // obornik, który rozpadł się na dworze, użyźnia pastwisko
  feedGrass(x, z, n) {
    const k = FL(x / B) + ',' + FL(z / B),
      l = this.GR.get(k);
    if (l !== undefined) this.GR.set(k, Math.min(1, l + n * 0.03));
  }
  // stan trawy na ekranie: łysiejące miejsca
  paintGrass() {
    const M = this.GR; // odświeża też stan od gospodarza
    if (!this.grV) return;
    this.grV = 0;
    graze.fill(0);
    const H = GZ / 2;
    for (const [k, l] of M) {
      const [x, z] = k.split(',').map(Number);
      if (x > -H && z > -H && x < H - 1 && z < H - 1) graze[(z + H) * GZ + x + H] = Math.round(255 * clamp((0.75 - l) / 0.6));
    }
    U.graze.value.needsUpdate = true;
  }
  penGrass(P) {
    let s = 0,
      n = 0;
    if (P.b) return 0;
    for (const k of P.cells) {
      const i = k.indexOf(',');
      if (++n % 3) continue;
      s += this.grassAt(+k.slice(0, i), +k.slice(i + 1));
    }
    return s / Math.max(1, FL(n / 3));
  }
  // na ile dużych zwierząt wystarczy sama trawa tej zagrody
  feeds(P) {
    return (P.n / PER) * Math.min(1, this.lushNow() * 1.1);
  }
  poor() {
    if (this.lushNow() < 0.3) return;
    for (const P of this.pens || []) {
      if (P.b) continue;
      const l = this.inPen(P).filter((a) => !KINDS[a.k].pet);
      if (!l.length || this.penGrass(P) > 0.25) continue;
      const k = 'g' + Math.round(P.x) + Math.round(P.z);
      this.grW ||= {};
      if (this.t - (this.grW[k] ?? -1e9) < 400) continue;
      this.grW[k] = this.t;
      this.say(
        'toast',
        this.weigh(l) > this.feeds(P) * 1.15
          ? _t('Trawa w zagrodzie wyjedzona, zwierząt jest za dużo. Przenieś część albo dosyp karmy.')
          : _t('Trawa w zagrodzie wyjedzona. Przenieś zwierzęta na jakiś czas, żeby odrosła.'),
      );
    }
  }
  // głodne zwierzę szuka lepszej trawy w pobliżu, w granicach swojej zagrody
  greener(a, P) {
    if (KINDS[a.k].pet || a.n1 > 0.85 || this.lushNow() < 0.05) return;
    let best = this.grassAt(a.tx, a.tz) + 0.08;
    for (let i = 0; i < 6; i++) {
      const u = R() * 6.28,
        d = 2 + R() * 9,
        x = a.x + Math.sin(u) * d,
        z = a.z + Math.cos(u) * d,
        l = this.grassAt(x, z);
      if (l <= best || (P && this.penOf(x, z) !== P) || !this.free(x, z, small(a.k) ? 0.18 : 0.36, 1)) continue;
      best = l;
      a.tx = x;
      a.tz = z;
    }
  }
}
