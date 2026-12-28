// Zadania i wynurzanie nowych wysp.
// Metody trafiają do klasy Game (patrz game.js).
// Świat gry. Gospodarz (albo gra solo) liczy wszystko; goście wysyłają polecenia i dostają wyniki.
import { SEA, cfg, clamp, lerp } from '../grafika/engine.js';
import { N, KINDS, LANDS } from '../dane/data.js';
import * as BL from '../grafika/buildings.js';
import { R, V3, key, un, H, SPOTS, PEN } from './wspolne.js';
import { _t } from '../jezyk/t.js';

export class Quests {
  /* ================= zadania ================= */
  quest() {
    const s = this.st,
      S = this.s,
      n = (v, m) => _t`${Math.min(v || 0, m)} z ${m}`,
      pal = S.pal[0],
      esc = S.ani.find((a) => a.esc),
      gap = [7, 8].filter((z) => this.linked(PEN[2], z)).length,
      site = S.bld.find((b) => b.s < 4),
      sc = site && BL.centre(site);
    const Q = [
      [
        _t('Podejdź gałką do marchwi i zbierz ją rękami. Dotknij przycisku i nie ruszaj się'),
        () => (s.harv || 0) >= 4,
        () => n(s.harv, 4),
        () => V3(0.5, 0.9, 1.5),
      ],
      [
        _t('Rozpakuj skrzynię z narzędziami na nabrzeżu'),
        () => S.tools.hoe && S.tools.can,
        () => '',
        () => (pal ? V3(SPOTS[pal.i][0] + 0.5, 1.2, SPOTS[pal.i][1] + 0.5) : V3(18, 1, 0)),
      ],
      [
        _t('Motyką zaoraj trzy pola na trawie i zasiej je'),
        () => (s.till || 0) >= 3 && (s.sow || 0) >= 3,
        () => n(s.sow, 3),
        () => V3(1.5, 0.9, 4),
      ],
      [
        _t('Nabierz wody w studni i podlej dwie grządki'),
        () => (s.water || 0) >= 2,
        () => n(s.water, 2),
        () => (this.can ? V3(0.5, 0.9, 1.5) : V3(-1.5, 1.9, -6.5)),
      ],
      [
        _t('Kura uciekła. Podejdź powoli, weź ją na ręce i zanieś do zagrody'),
        () => !esc,
        () => '',
        () => (this.held() ? V3(-8, 1, 7.5) : esc ? V3(esc.x, 0.9, esc.z) : null),
      ],
      [_t('Naciśnij Buduj i domknij płot zagrody'), () => gap >= 2, () => n(gap, 2), () => V3(PEN[2] + 0.5, 0.9, 8)],
      [_t('Sprzedaj zbiory w skupie'), () => (s.sold || 0) >= 1, () => '', () => V3(13, 2.8, 7.5)],
      [
        _t('Zamów przy tablicy koszyk i podnieś jajko'),
        () => (s.egg || 0) >= 1,
        () => '',
        () => (S.tools.basket ? V3(-8, 1, 7.5) : V3(13, 2.3, -7.5)),
      ],
      [
        _t('Zamów siekierę i zetnij dwa drzewa'),
        () => (s.chop || 0) >= 2,
        () => n(s.chop, 2),
        () => (S.tools.axe || S.tools.saw ? null : V3(13, 2.3, -7.5)),
      ],
      [
        _t('Kup plan kurnika i wytycz plac przyciskiem Buduj'),
        () => (s.site || 0) >= 1,
        () => '',
        () => (S.plans.coop ? null : V3(13, 2.3, -7.5)),
      ],
      [
        _t('Donieś materiały i zbuduj kurnik, etap po etapie'),
        () => (s.built || 0) >= 1,
        () => (site ? n(site.s, 4) : ''),
        () => (sc ? V3(sc[0], 3, sc[1]) : null),
      ],
      [
        _t('Poczekaj do wieczora: kury same pójdą spać do kurnika'),
        () => S.ani.some((a) => a.zz === 2 && !KINDS[a.k].big),
        () => this.ck.text,
        () => null,
      ],
      [
        _t('Dokup ziemię: podejdź do brzegu przy przerywanej linii. Pierwsza kosztuje tylko 10 monet'),
        () => S.own.length >= 1,
        () => '',
        null,
      ],
      [_t('Oswój dzikie zwierzę przysmakiem i załóż mu linę'), () => (s.tame || 0) >= 1 && (s.rope || 0) >= 1, () => '', null],
      [
        _t('Kup koryto, postaw je w zagrodzie i nasyp karmy'),
        () => (s.feed || 0) >= 1,
        () => '',
        () => (S.inv.trough || [...this.C.values()].some((p) => p.t === 'trough') ? null : V3(13, 2.3, -7.5)),
      ],
      [_t('Kup koguta i trzymaj go z kurami: nakarmiona para będzie miała kurczaka'), () => (s.born || 0) >= 1, () => '', null],
      [_t('Zamów ciągnik i pług, podepnij pług i zaoraj maszyną 12 pól'), () => (s.plough || 0) >= 12, () => n(s.plough, 12), null],
      [_t('Skoś kombajnem pszenicę, wysyp ją do big baga i sprzedaj'), () => (s.soldbag || 0) >= 1, () => '', null],
      [_t('Zbuduj ujeżdżalnię i wyszkól konia'), () => S.ani.some((a) => (a.tr || 0) >= 0.5), () => '', null],
      [
        _t('Zamów lasso i sieci, a potem wypłyń łodzią z końca portu na wyprawę'),
        () => (s.exp || 0) >= 1,
        () => '',
        () => V3(18, 1.6, 5.2),
      ],
      [
        _t('Złap dzikie zwierzę na wyprawie i wróć z nim do portu'),
        () => (s.wildgot || 0) >= 1 && !S.ex,
        () => '',
        () => (S.ex ? V3(18, 1.6, 5.2) : null),
      ],
      [_t('Zbuduj silos przy nabrzeżu, wsyp plony i załaduj nimi statek'), () => (s.bulk || 0) >= 1, () => '', null],
      [
        _t('Postaw młynek (kupisz go przy tablicy albo zrobisz w warsztacie) i zmiel 6 mąki'),
        () => (s.mk_flour || 0) >= 6,
        () => n(s.mk_flour, 6),
        null,
      ],
      [_t('Postaw piec i upiecz 3 chleby'), () => (s.mk_bread || 0) >= 3, () => n(s.mk_bread, 3), null],
      [
        _t('Upiecz szarlotkę albo pizzę. Potrzebne rzeczy zrobisz w prasie, maselnicy i beczce'),
        () => (s.mk_pie || 0) + (s.mk_pizza || 0) >= 1,
        () => '',
        null,
      ],
    ];
    if (S.dz) this.wildQuests(Q, s, S, n, pal, site, sc);
    if (this.auth)
      while (S.q < Q.length && Q[S.q][1]()) {
        const v = S.q > 13 ? 80 : 20;
        S.q++;
        S.coins += v;
        this.tx('s');
        this.say('toast', _t`Zadanie zrobione! +${v} monet`);
      }
    const c = Q[S.q],
      D = this.docks.get(this.myId);
    if (D && D.on && this.here === this.myId) D.seen = 1;
    if (D && D.on && !D.seen) {
      this.goal = { t: _t('Twoja wyspa stoi przy brzegu. Strzałka pokazuje drogę'), p: '', at: V3(D.x + 4, 1.2, D.z) };
      return;
    }
    this.goal = c ? { t: c[0], p: c[2](), at: c[3] && c[3]() } : { t: _t('Gospodarstwo jest wasze. Rozwijajcie je po swojemu.'), p: '' };
  }
  // na dzikiej wyspie najpierw karczowanie, dom i studnia, potem dopiero pole i zagroda; dalej idzie to samo co dawniej
  wildQuests(Q, s, S, n, pal, site, sc) {
    const has = (t) => S.bld.some((b) => b.t === t && b.s >= 4),
      find = (t) => {
        const m = this.me.G.position;
        let b = null,
          d = 1e9;
        for (const [k, p] of this.C)
          if (t(p.t)) {
            const [x, z] = un(k),
              q = Math.hypot(x - m.x, z - m.z);
            if (q < d) {
              d = q;
              b = V3(x + 0.5, t('rock') ? 1.2 : 2.6, z + 0.5);
            }
          }
        return b;
      },
      build = (t, name) => [
        _t`${name}: wytycz plac przyciskiem Buduj, donieś materiały i buduj`,
        () => has(t),
        () => (site ? n(site.s, 4) : S.plans[t] ? _t('plan masz w torbie') : ''),
        () => (sc ? V3(sc[0], 3, sc[1]) : null),
      ],
      log = (S.logs || [])[0];
    Q.splice(
      0,
      11,
      [
        _t('Rozpakuj skrzynie na nabrzeżu. Kury mogą poczekać w klatkach, aż zbudujesz zagrodę'),
        () => S.tools.axe && (S.plans.dom > 0 || S.bld.length > 0),
        () => '',
        () => (pal ? V3(SPOTS[pal.i][0] + 0.5, 1.2, SPOTS[pal.i][1] + 0.5) : V3(18, 1, 0)),
      ],
      [
        _t('Zetnij siekierą trzy drzewa'),
        () => (s.chop || 0) >= 3,
        () => n(s.chop, 3),
        () => find((t) => t.startsWith('t_') && t !== 't_apple'),
      ],
      [_t('Porąb powalone pnie na drewno'), () => (s.log || 0) >= 9, () => n(s.log, 9), () => (log ? V3(log.x, 1, log.z) : null)],
      [_t('Rozbij kilofem trzy skały na kamień'), () => (s.mine || 0) >= 3, () => n(s.mine, 3), () => find((t) => t === 'rock')],
      build('dom', _t('Zbuduj dom')),
      build('studnia', _t('Zbuduj studnię')),
      [_t('Motyką zaoraj trzy pola na trawie i zasiej je'), () => (s.till || 0) >= 3 && (s.sow || 0) >= 3, () => n(s.sow, 3), null],
      [_t('Nabierz wody ze studni i podlej dwie grządki'), () => (s.water || 0) >= 2, () => n(s.water, 2), null],
      [_t('Zbierz plony i sprzedaj je w skupie'), () => (s.sold || 0) >= 1, () => '', () => V3(13, 2.8, 7.5)],
      [_t('Ogrodź zagrodę płotem i wstaw furtkę'), () => this.pens.some((P) => !P.b), () => '', null],
      [
        _t('Wpuść kury i koguta do zagrody, zamów koszyk i podnieś pierwsze jajko'),
        () => (s.egg || 0) >= 1,
        () => '',
        () => (S.tools.basket ? null : V3(13, 2.3, -7.5)),
      ],
      build('coop', _t('Kup plan kurnika i zbuduj go')),
    );
  }
  rise(id, type) {
    if (type) (this.s.lt ||= {})[id] = type;
    // nowa wyspa wynurza się z morza
    const L = LANDS.find((q) => q.id === id);
    this.rz ||= new Set();
    if (!L || this.rz.has(id) || this.own.has(key(L.x / N, L.z / N))) return;
    this.rz.add(id);
    if (!this.s.own.includes(id)) this.s.own.push(id);
    const n0 = this.s.ani.length,
      C0 = new Set(this.C.keys()),
      { G, l } = this.addLand(L, this.auth, true),
      kk = key(L.x / N, L.z / N);
    this.own.delete(kk);
    this.layGround(); // nowa ziemia na razie osobno, połączy się po wynurzeniu
    this.app.relabel();
    this.app.toast(_t('Nowa ziemia wynurza się z morza. Zaraz się okaże, co to jest!'));
    const wait = this.s.ani.splice(n0),
      cells = [...this.C].filter(([k]) => !C0.has(k));
    for (const [k] of cells) this.C.delete(k);
    G.position.y = -4.5;
    let e = 0;
    const RR = this.R0;
    this.walls();
    this.up.push((dt) => {
      if (e >= 1) return;
      e = Math.min(1, e + dt / (cfg.calm ? 0.1 : 2.6));
      G.position.y = lerp(-4.5, 0, 1 - Math.pow(1 - e, 3));
      l.k = clamp((e - 0.2) / 0.6);
      if (e < 0.75)
        for (let i = 0; i < 6; i++) {
          const s = R() < 0.5 ? -1 : 1,
            a = (R() - 0.5) * N,
            h = R() < 0.5;
          this.app.fx.add(
            L.x + (h ? s * (H + 0.1) : a),
            SEA + 0.05,
            L.z + (h ? a : s * (H + 0.1)),
            (R() - 0.5) * 1.4,
            1.8 + R() * 2,
            (R() - 0.5) * 1.4,
            R() < 0.5 ? '#ffffff' : '#a8ecdf',
            0.9,
            0.2,
            5,
          );
        }
      if (e >= 1) {
        this.own.set(kk, L.id);
        for (const [k, p] of cells) {
          p.b = this.t + R() * 0.2;
          this.C.set(k, p);
          const [x, z] = un(k);
          this.tc(x, z);
        }
        this.s.ani.push(...wait);
        this.tx('a');
        this.layGround();
        this.dirty = true;
        this.walls();
        this.app.toast(`${LANDS.find((q) => q.id === this.landType(id))?.name || _t('Nowa ziemia')}.`);
      }
    });
  }
}
