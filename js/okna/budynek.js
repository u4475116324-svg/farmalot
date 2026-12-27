// Okno budynku: poziom, stan, co da rozbudowa, czego do niej trzeba.
import { BUILDS, MATS } from '../dane/data.js';
import { lvl, cond, perk, upNeed, canGrow, TOP, LEAK, OPEN, DEAD, TAKESV } from '../gra/poziomy.js';

const num = (n) => String(n).replace(/(\d)(?=(\d{3})+$)/g, '$1 ');
const GIVES = {
  store: ['Pojemność', (n) => `${num(n)} rzeczy`],
  silo: ['Pojemność', (n) => `${num(n)} sztuk`],
  coop: ['Miejsce', (n) => `do ${Math.floor(n / 0.3)} kur`],
  barn: ['Miejsce', (n) => `${n} dużych zwierząt`],
  stable: ['Miejsce', (n) => `${n} koni`],
  green: ['Wzrost roślin', (n) => `${n} razy szybciej`],
  lab: ['Badanie genów', (n) => `${n} monet`],
  shed: ['Serwis maszyny', (n) => `działa ${n} ${n < 5 ? 'minuty' : 'minut'}`],
  workshop: ['Palety z jednej roboty', (n) => `${n}, pasze +${Math.round((n - 2) * 30)}%`],
};
const HOW = [
  [LEAK, 'Dobry stan, wszystko działa w pełni.', '#7fbf6a'],
  [OPEN, 'Przecieka. W deszczu moknie wszystko w środku: zwierzęta słabną, a towar traci jakość.', '#f2c14e'],
  [DEAD, 'Dziury w ścianach i dachu. W środku jest jak na dworze, zimą zwierzęta marzną.', '#ee8b3c'],
  [-1, 'Nie nadaje się do użytku. Zawartość jest bezpieczna, ale dostaniesz się do niej dopiero po naprawie.', '#d6453d'],
];

export function budynek({ $, el, row, pic, icons, world, close }) {
  let id = 0,
    was = '';
  return (i) => {
    if (i !== undefined) {
      id = i;
      was = '';
    }
    const W = world(),
      b = W.isGame && W.s.bld.find((q) => q.i === id);
    if (!b || b.s < 4 || !canGrow(b.t)) return close();
    const L = lvl(b),
      D = Math.round(cond(b) * 100),
      have = W.matNear(b),
      left = b.up ? W.lack(b) : null,
      key = JSON.stringify([id, L, D, b.up, have]);
    if (key === was) return;
    was = key;
    $('buH').textContent = `${BUILDS[b.t].n}, poziom ${L}`;
    const l = $('buL'),
      out = [],
      say = (t) => out.push(el('p', '', t));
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
    bar.append(el('b', '', `Stan ${D}%`));
    out.push(bar);
    say(
      L > 1
        ? how[1]
        : 'Prosty budynek, pogoda mu nie szkodzi. Wyższe poziomy dają więcej, ale deszcz i śnieg je niszczą i trzeba je naprawiać.',
    );
    if (L > 1 && D < 98) {
      const c = Object.entries(W.fixCost(b)).map(([m, n]) => `${MATS[m].n} ${n}`);
      say(`Naprawiasz, stojąc przy ścianie. Do pełnego remontu: ${c.join(', ') || 'prawie nic'}.`);
    }
    // co daje
    const t = el('table', 'porow'),
      tr = (a, b, c, h) => {
        const r = el('tr');
        for (const q of L < TOP ? [a, b, c] : [a, b]) r.append(el(h ? 'th' : 'td', '', q));
        t.append(r);
      },
      [n, fmt] = GIVES[b.t];
    tr('', `Teraz`, `Poziom ${L + 1}`, 1);
    tr(n, fmt(perk(b.t, L)), L < TOP ? fmt(perk(b.t, L + 1)) : '');
    if (TAKESV[b.t] && L < 2) tr('Wjazd', 'tylko taczka', 'taczka i maszyny');
    if (L > 1) tr('Odporność na pogodę', L > 2 ? 'duża' : 'średnia', 'duża');
    out.push(t);
    // rozbudowa
    if (L < TOP) {
      const N = upNeed(b.t, L);
      icons(Object.keys(N).map((m) => 'M:' + m));
      out.push(el('h3', '', b.up ? 'Trwa rozbudowa' : 'Do rozbudowy potrzeba'));
      for (const [m, q] of Object.entries(N)) {
        const done = q - (left ? left[m] || 0 : q);
        out.push(
          row(
            pic('M:' + m),
            MATS[m].N,
            b.up
              ? `Przywiezione ${done} z ${q}. Przy sobie i obok budynku: ${have[m] || 0}.`
              : `Masz przy sobie i obok budynku: ${have[m] || 0}.`,
            null,
            el('strong', '', String(q)),
          ),
        );
      }
      if (b.up)
        say(
          Object.keys(left).length
            ? 'Postaw palety z materiałem przy ścianie i wybierz „Donieś”. Budynek cały czas działa.'
            : 'Wszystko jest na miejscu. Podejdź do ściany i wybierz „Rozbuduj”.',
        );
      else {
        const go = el('button', 'one1 wide', 'Zacznij rozbudowę');
        go.disabled = cond(b) < LEAK;
        go.onclick = () => W.send('upg', b.i);
        out.push(go);
        say(
          cond(b) < LEAK
            ? 'Najpierw napraw budynek do co najmniej 75%.'
            : 'Materiały dowozisz partiami, najlepiej na paletach. Budynek w tym czasie normalnie działa.',
        );
      }
    } else say('To najwyższy poziom.');
    l.replaceChildren(...out);
  };
}
