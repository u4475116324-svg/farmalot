// Okno budynku: poziom, stan, co da rozbudowa, czego do niej trzeba.
import { BUILDS, MATS } from '../dane/data.js';
import { lvl, cond, perk, upNeed, canGrow, TOP, LEAK, OPEN, DEAD, TAKESV } from '../gra/poziomy.js';
import { _t } from '../jezyk/t.js';

const num = (n) => String(n).replace(/(\d)(?=(\d{3})+$)/g, '$1 ');
const GIVES = {
  store: [_t('Wysokość stosu'), (n) => _t`${n} worków`],
  silo: [_t('Pojemność'), (n) => _t`${num(n)} sztuk`],
  coop: [_t('Miejsce'), (n) => _t`do ${Math.floor(n / 0.3)} kur`],
  barn: [_t('Miejsce'), (n) => _t`${n} dużych zwierząt`],
  stable: [_t('Miejsce'), (n) => _t`${n} koni`],
  green: [_t('Wzrost roślin'), (n) => _t`${n} razy szybciej`],
  lab: [_t('Badanie genów'), (n) => _t`${n} monet`],
  shed: [_t('Serwis maszyny'), (n) => _t`działa ${n} ${n < 5 ? _t('minuty') : _t('minut')}`],
  workshop: [_t('Palety z jednej roboty'), (n) => _t`${n}, pasze +${Math.round((n - 2) * 30)}%`],
};
const HOW = [
  [LEAK, _t('Dobry stan, wszystko działa w pełni.'), '#7fbf6a'],
  [OPEN, _t('Przecieka. W deszczu moknie wszystko w środku: zwierzęta słabną, a towar traci jakość.'), '#f2c14e'],
  [DEAD, _t('Dziury w ścianach i dachu. W środku jest jak na dworze, zimą zwierzęta marzną.'), '#ee8b3c'],
  [-1, _t('Nie nadaje się do użytku. Zawartość jest bezpieczna, ale dostaniesz się do niej dopiero po naprawie.'), '#d6453d'],
];

export function budynek({ $, el, row, pic, icons, world, close }) {
  let id = 0,
    was = '',
    arm = 0; // pierwsze naciśnięcie „Zburz” tylko pyta
  const self = (i) => {
    if (i !== undefined) {
      id = i;
      was = '';
      arm = 0;
    }
    const W = world(),
      b = W.isGame && W.s.bld.find((q) => q.i === id);
    if (!b || b.s < 4) return close();
    const L = lvl(b),
      D = Math.round(cond(b) * 100),
      have = W.matNear(b),
      left = b.up ? W.lack(b) : null,
      no = W.razeNo(b),
      key = JSON.stringify([id, L, D, b.up, have, no, arm > performance.now()]);
    if (key === was) return;
    was = key;
    $('buH').textContent = canGrow(b.t) ? _t`${BUILDS[b.t].n}, poziom ${L}` : BUILDS[b.t].n;
    const l = $('buL'),
      out = [],
      say = (t) => out.push(el('p', '', t));
    // burzenie: na dole okna, z pytaniem i listą tego, co wróci
    const raze = () => {
      const g = Object.entries(W.razeGives(b)).map(([m, n]) => `${MATS[m].n} ${n}`),
        on = arm > performance.now(),
        e = el('button', 'one1 wide' + (on ? ' brak' : ''), on ? _t('Na pewno? Naciśnij jeszcze raz') : _t('Zburz budynek'));
      out.push(el('h3', '', _t('Burzenie')));
      say(
        no ||
          _t`Odzyskasz plan i połowę materiałów: ${g.join(', ') || _t('prawie nic')}. Z planem postawisz budynek w innym miejscu, od poziomu 1.`,
      );
      e.disabled = !!no;
      e.onclick = () => {
        if (arm < performance.now()) {
          arm = performance.now() + 5000;
          was = '';
          return self();
        }
        arm = 0;
        close();
        W.razeStart(b);
      };
      out.push(e);
      l.replaceChildren(...out);
    };
    if (!canGrow(b.t)) {
      say(BUILDS[b.t].d);
      return raze();
    }
    // stan
    const how = HOW.find((h) => cond(b) >= h[0]),
      bar = el('div', 'stan'),
      f = el('i');
    f.style.width = D + '%';
    f.style.background = how[2];
    bar.append(f);
    for (const q of [LEAK, OPEN, DEAD]) {
      const u = el('u');
      u.style.left = q * 100 + '%';
      bar.append(u);
    }
    bar.append(el('b', '', _t`Stan ${D}%`));
    out.push(bar);
    say(
      L > 1
        ? how[1]
        : _t('Prosty budynek, pogoda mu nie szkodzi. Wyższe poziomy dają więcej, ale deszcz i śnieg je niszczą i trzeba je naprawiać.'),
    );
    if (L > 1 && D < 98) {
      const c = Object.entries(W.fixCost(b)).map(([m, n]) => `${MATS[m].n} ${n}`);
      say(_t`Naprawiasz, stojąc przy ścianie. Do pełnego remontu: ${c.join(', ') || _t('prawie nic')}.`);
    }
    // co daje
    const t = el('table', 'porow'),
      tr = (a, b, c, h) => {
        const r = el('tr');
        for (const q of L < TOP ? [a, b, c] : [a, b]) r.append(el(h ? 'th' : 'td', '', q));
        t.append(r);
      },
      [n, fmt] = GIVES[b.t];
    tr('', _t`Teraz`, _t`Poziom ${L + 1}`, 1);
    tr(n, fmt(perk(b.t, L)), L < TOP ? fmt(perk(b.t, L + 1)) : '');
    if (TAKESV[b.t] && L < 2) tr(_t('Wjazd'), _t('tylko taczka'), _t('taczka i maszyny'));
    if (L > 1) tr(_t('Odporność na pogodę'), L > 2 ? _t('duża') : _t('średnia'), _t('duża'));
    out.push(t);
    // rozbudowa
    if (L < TOP) {
      const N = upNeed(b.t, L);
      icons(Object.keys(N).map((m) => 'M:' + m));
      out.push(el('h3', '', b.up ? _t('Trwa rozbudowa') : _t('Do rozbudowy potrzeba')));
      for (const [m, q] of Object.entries(N)) {
        const done = q - (left ? left[m] || 0 : q);
        out.push(
          row(
            pic('M:' + m),
            MATS[m].N,
            b.up
              ? _t`Przywiezione ${done} z ${q}. Przy sobie i obok budynku: ${have[m] || 0}.`
              : _t`Masz przy sobie i obok budynku: ${have[m] || 0}.`,
            null,
            el('strong', '', String(q)),
          ),
        );
      }
      if (b.up)
        say(
          Object.keys(left).length
            ? _t('Postaw palety z materiałem przy ścianie i wybierz „Donieś”. Budynek cały czas działa.')
            : _t('Wszystko jest na miejscu. Podejdź do ściany i wybierz „Rozbuduj”.'),
        );
      else {
        const go = el('button', 'one1 wide', _t('Zacznij rozbudowę'));
        go.disabled = cond(b) < LEAK;
        go.onclick = () => W.send('upg', b.i);
        out.push(go);
        say(
          cond(b) < LEAK
            ? _t('Najpierw napraw budynek do co najmniej 75%.')
            : _t('Materiały dowozisz partiami, najlepiej na paletach. Budynek w tym czasie normalnie działa.'),
        );
      }
    } else say(_t('To najwyższy poziom.'));
    raze();
  };
  return self;
}
