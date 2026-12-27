// Badanie zwierząt w świecie gry: lupa działa z bliska, gabinet na próbkach pobranych lupą. Zapamiętuje to a.xm (1 lupa, 2 geny).
import * as BL from '../grafika/buildings.js';
import { aniName } from '../dane/data.js';
import { oko } from '../genetyka/badanie.js';
import { inc } from './wspolne.js';
import { perk, lvl } from './poziomy.js';
import { _t } from '../jezyk/t.js';

export class Exams {
  eyeLv() {
    return oko(this.v.st.ins);
  }
  // gotowy gabinet, przy którym stoi gracz
  labNear(p) {
    return this.s.bld.find((b) => {
      if (b.t !== 'lab' || b.s < 4 || !this.works(b)) return false;
      const [x, z] = BL.centre(b);
      return Math.hypot(p.x - x, p.z - z) < 5.2;
    });
  }
  // monety za badanie genów, w lepszym gabinecie taniej
  labCost(p) {
    const b = this.labNear(p);
    return perk('lab', b ? lvl(b) : 1);
  }
  hasLab() {
    return this.s.bld.some((b) => b.t === 'lab' && b.s >= 4 && this.farmAt(b.x, b.z) === this.here);
  }
  calmFor(a) {
    // dzikie da się obejrzeć przez lupę dopiero, gdy nie ucieka
    return !a.wild || a.T >= 0.5 || a.zt > 0 || a.nt > 0 || a.tt || (a.ls && a.ls.length > 0);
  }
  // dlaczego nie można teraz zbadać; null: można
  noExam(a, lv, p, S) {
    if (lv === 1) {
      if (!(S.tools.lupa > 0)) return _t('Potrzebna Lupa hodowcy. Zamówisz ją przy tablicy, w dziale Zagroda i ogród.');
      if (Math.hypot(a.x - p.x, a.z - p.z) > 3.6) return _t('Podejdź do zwierzęcia, żeby obejrzeć je przez lupę.');
      if (!this.calmFor(a)) return _t('Dzikie zwierzę musi być spokojne: złap je na lasso, w sieć albo oswój.');
      return null;
    }
    if (!(a.xm & 1)) return _t('Najpierw obejrzyj zwierzę przez lupę, to da próbkę dla gabinetu.');
    if (a.wild) return _t('Dzikie zwierzę zbadasz po złapaniu.');
    if (!this.labNear(p))
      return this.hasLab() ? _t('Próbka czeka. Podejdź do gabinetu.') : _t('Potrzebny budynek: Gabinet hodowcy. Plan kupisz przy tablicy.');
    const n = this.labCost(p);
    if (S.coins < n) return _t`Badanie kosztuje ${n} monet.`;
    return null;
  }
  c_exam(pl, i, lv) {
    const a = this.ani(i);
    if (!a || (lv !== 1 && lv !== 2) || a.xm & lv) return;
    const no = this.noExam(a, lv, pl, this.s);
    if (no) return this.say('to', pl.id, no);
    if (lv === 2) this.s.coins -= this.labCost(pl);
    a.xm = (a.xm || 0) | lv;
    const n = oko(this.st.ins);
    inc(this.st, 'ins');
    const m = oko(this.st.ins);
    this.say('exam', pl.id, i);
    this.say(
      'to',
      pl.id,
      m > n
        ? _t`Oko hodowcy: ${m} z 5. Na pierwszy rzut oka ocenisz zwierzęta dokładniej.`
        : `${aniName(a)}: ${lv === 1 ? _t('zmierzone, próbka pobrana') : _t('geny zbadane')}.`,
    );
    this.tx('a', 's');
  }
}
