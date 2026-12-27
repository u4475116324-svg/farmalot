// Lista zwierząt: szukanie, filtry i sortowanie. Ta sama lista służy w gabinecie, tam z przyciskiem badania genów przy każdym zwierzęciu.
import { KINDS, aniName, kindName } from '../dane/data.js';
import { look, coat, TIER, TIERC, oneIn, PAT } from '../genetyka/genes.js';
import { traits, p2 } from '../genetyka/badanie.js';
import { nice } from '../genetyka/cert.js';
import { _t, DOT } from '../jezyk/t.js';

const plain = (t) =>
  String(t)
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
const group = (k) => ({ dog: _t('Psy'), cat: _t('Koty') })[k] || KINDS[k].g[0].toUpperCase() + KINDS[k].g.slice(1);
const SHOW = [
  ['', _t('Wszystkie')],
  ['l', _t('Do lupy')],
  ['g', _t('Do gabinetu')],
  ['z', _t('Zbadane')],
  ['f', _t('Samice')],
  ['m', _t('Samce')],
  ['y', _t('Młode')],
  ['c', _t('Do opieki')],
];
const SORT = [
  ['odds', _t('Najrzadsze')],
  ['val', _t('Najcenniejsze')],
  ['name', _t('Imię i gatunek')],
  ['new', _t('Najnowsze')],
  ['old', _t('Najstarsze')],
  ['t:pow', _t('Najsilniejsze')],
  ['t:run', _t('Najszybsze')],
  ['t:yield', _t('Najwydajniejsze')],
  ['t:fert', _t('Najpłodniejsze')],
  ['t:tough', _t('Najodporniejsze')],
  ['t:life', _t('Najdłużej żyjące')],
  ['t:size', _t('Największe')],
];
const OK = {
  l: (a) => !(a.xm & 1),
  g: (a) => (a.xm & 3) === 1,
  z: (a) => a.xm & 2,
  f: (a) => a.sx === 'f' && a.ag === undefined && !KINDS[a.k].pet,
  m: (a) => a.sx === 'm' && a.ag === undefined && !KINDS[a.k].pet,
  y: (a) => a.ag !== undefined,
  c: (a) => a.n1 < 0.35 || a.n2 < 0.35 || (a.hl ?? 1) < 0.6 || (KINDS[a.k].big && a.n3 < 0.25),
};

export function stado({ $, el, face, price, world, isOpen, pick, mark }) {
  const W = () => world(),
    fresh = () => ({ q: '', k: '', s: '', o: 'odds' });
  let mode = 'flock', // osobne filtry dla stada i gabinetu
    todo = [],
    timer = 0,
    key = '';
  const F = { flock: fresh(), lab: { ...fresh(), s: 'g' } };
  const all = () => W().s.ani.filter((a) => !a.wild && (a.f || null) === W().here);
  // wszystko, po czym można szukać
  const hay = (a, L) =>
    plain(
      [
        aniName(a),
        kindName(a),
        KINDS[a.k].n,
        group(a.k),
        TIER[L.tier],
        coat(L),
        PAT[L.type][0],
        a.sx === 'm' ? _t('samiec') : _t('samica'),
        a.ag !== undefined ? _t('młode') : _t('dorosłe'),
        a.xm & 2 ? L.hidden.join(' ') : '',
        L.magic ? _t('bajkowe') : '',
        a.u ? nice(a.u) + ' ' + a.u : '',
      ].join(' '),
    );
  const trait = (a, id) => traits(a.k, a.d, 1, 5).find((t) => t.id === id);

  function bar() {
    // pasek filtrów stoi osobno, żeby pisanie w wyszukiwarce nie gubiło kursora
    const f = F[mode],
      B = $('flF'),
      q = document.createElement('input'),
      sel = (opts, cur, label, set) => {
        const s = document.createElement('select');
        s.ariaLabel = label;
        for (const [v, t] of opts) s.add(new Option(t, v, false, v === cur));
        s.onchange = () => {
          set(s.value);
          list();
        };
        return s;
      },
      groups = [...new Map(all().map((a) => [KINDS[a.k].g || a.k, group(a.k)])).entries()].sort((x, y) => x[1].localeCompare(y[1], 'pl'));
    if (f.k && !groups.some((g) => g[0] === f.k)) f.k = '';
    q.type = 'search';
    q.value = f.q;
    q.placeholder = _t('Szukaj: imię, gatunek, kolor, klasa');
    q.ariaLabel = _t('Szukaj zwierzęcia');
    q.autocomplete = 'off';
    q.oninput = () => {
      f.q = q.value;
      list();
    };
    const row = el('div', 'flt');
    row.append(
      sel([['', _t('Gatunki')], ...groups], f.k, _t('Gatunek'), (v) => (f.k = v)),
      sel(SHOW, f.s, _t('Które pokazać'), (v) => (f.s = v)),
      sel(SORT, f.o, _t('Kolejność'), (v) => (f.o = v)),
    );
    B.replaceChildren(q, row);
  }
  function list() {
    const w = W(),
      f = F[mode],
      by = f.o.startsWith('t:') ? f.o.slice(2) : '',
      words = plain(f.q).split(/\s+/).filter(Boolean),
      A = all(),
      l = A.filter((a) => (!f.k || (KINDS[a.k].g || a.k) === f.k) && (!f.s || OK[f.s](a)))
        .map((a) => ({ a, L: look(a.k, a.d), v: w.value(a) }))
        .filter(({ a, L }) => {
          const h = words.length ? hay(a, L) : '';
          return words.every((x) => h.includes(x));
        });
    if (by) for (const e of l) e.t = trait(e.a, by);
    const N = (e) => plain(aniName(e.a)),
      cmp = {
        odds: (p, q) => q.L.odds - p.L.odds,
        val: (p, q) => q.v - p.v,
        name: (p, q) => !!q.a.nm - !!p.a.nm || N(p).localeCompare(N(q), 'pl'),
        new: (p, q) => q.a.i - p.a.i,
        old: (p, q) => q.a.y - p.a.y,
      }[f.o];
    // przy sortowaniu po cesze liczą się tylko zmierzone, reszta idzie na koniec
    l.sort(cmp || ((p, q) => (q.a.xm & 1) - (p.a.xm & 1) || (q.a.xm & 1 ? (q.t ? q.t.v : -1) - (p.t ? p.t.v : -1) : q.L.odds - p.L.odds)));
    $('flT').textContent = mode === 'lab' ? _t('Gabinet hodowcy') : _t('Stado');
    clearInterval(timer);
    todo = [];
    const R = $('flR');
    R.replaceChildren(
      el('p', 'mut', l.length === A.length ? _t`Zwierząt: ${A.length}` : _t`Pokazuję ${l.length} z ${A.length}`),
      ...l.map((e) => row(e, by)),
      ...(l.length
        ? []
        : [
            el(
              'p',
              '',
              !A.length
                ? _t('Na tej wyspie nie masz jeszcze swoich zwierząt.')
                : mode === 'lab' && f.s === 'g' && !f.q && !f.k
                  ? _t('Żadna próbka nie czeka. Obejrzyj zwierzę przez lupę, a pojawi się tutaj. Zbadane znajdziesz, zmieniając filtr.')
                  : _t('Nic nie pasuje. Zmień filtry albo szukane słowo.'),
            ),
          ]),
    );
    key = sig();
    timer = setInterval(() => {
      for (let n = 0; n < 3 && todo.length; n++) {
        const [i, a] = todo.shift();
        i.src = face(a);
      }
      if (!todo.length || !isOpen()) clearInterval(timer);
    }, 40);
  }
  function row({ a, L, v, t }, by) {
    const w = W(),
      box = el('div', 'beastrow' + (mode === 'lab' ? '' : ' cel')),
      e = el('button', 'beast'),
      i = new Image(),
      m = el('div'),
      n = el('strong', '', aniName(a)),
      c = el('u', '', TIER[L.tier]),
      y = a.y < 1 ? _t`${Math.max(1, Math.round(a.y * 12))} mies.` : Math.round(a.y) + _t(' l.'),
      kg = a.kg >= 10 ? Math.round(a.kg) : a.kg.toFixed(1).replace('.', DOT);
    i.alt = '';
    todo.push([i, a]);
    c.style.background = TIERC[L.tier];
    n.append(c);
    m.append(
      n,
      el('p', '', `${a.nm ? kindName(a) + ', ' : ''}${coat(L)}${L.tier > 2 ? ', ' + oneIn(L.odds) : ''}`),
      el(
        'p',
        'mut',
        [
          a.xm & 2 ? _t('geny zbadane') : a.xm & 1 ? _t('zmierzone') : _t('niezbadane'),
          KINDS[a.k].pet ? '' : a.sx === 'm' ? _t('samiec') : _t('samica'),
          y,
          kg + _t(' kg'),
          a.xm & 2 && L.hidden.length ? _t('ukryte: ') + L.hidden.join(', ') : '',
        ]
          .filter(Boolean)
          .join(', '),
      ),
    );
    if (by && t) m.append(el('p', 'tv', a.xm & 1 ? `${t.n}: ${p2(t.v)}` : _t`${t.n}: nie zmierzono`));
    e.append(i, m, price(String(v)));
    e.onclick = () => pick(a, mode);
    box.append(e);
    if (mode !== 'lab') {
      const k = el('button', 'celuj');
      k.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></svg>';
      k.setAttribute('aria-label', _t('Zaznacz: ') + aniName(a));
      k.onclick = () => mark(a);
      box.append(k);
    }
    if (mode === 'lab' && !(a.xm & 2)) {
      const b = el('button', 'one1 wide', _t`Zbadaj geny, ${world().labCost(world().me.G.position)} monet`),
        no = w.noExam(a, 2, w.me.G.position, w.v);
      b.disabled = !!no;
      if (no) b.textContent = a.xm & 1 ? no : _t('Najpierw lupa');
      b.onclick = () => {
        b.disabled = true;
        w.send('exam', a.i, 2);
      };
      box.append(b);
    }
    return box;
  }
  const sig = () =>
    all()
      .map((a) => [a.i, a.xm || 0, a.nm || '', a.ag !== undefined].join())
      .join(';') +
    W().v.coins * (mode === 'lab');
  return {
    all,
    open(m) {
      if (m) mode = m;
      bar();
      list();
    },
    mode: () => mode,
    // odświeża listę, gdy ktoś coś zbadał, nazwał albo kupił
    tick() {
      if (sig() !== key) {
        const L = $('flL'),
          y = L.scrollTop;
        list();
        L.scrollTop = y;
      }
    },
  };
}
