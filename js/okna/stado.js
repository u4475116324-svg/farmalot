// Lista zwierząt: szukanie, filtry i sortowanie. Ta sama lista służy w gabinecie, tam z przyciskiem badania genów przy każdym zwierzęciu.
import { KINDS, aniName, kindName } from '../dane/data.js';
import { look, coat, TIER, TIERC, oneIn, PAT } from '../genetyka/genes.js';
import { traits, p2 } from '../genetyka/badanie.js';
import { nice } from '../genetyka/cert.js';

const plain = (t) =>
  String(t)
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
const group = (k) => ({ dog: 'Psy', cat: 'Koty' })[k] || KINDS[k].g[0].toUpperCase() + KINDS[k].g.slice(1);
const SHOW = [
  ['', 'Wszystkie'],
  ['l', 'Do lupy'],
  ['g', 'Do gabinetu'],
  ['z', 'Zbadane'],
  ['f', 'Samice'],
  ['m', 'Samce'],
  ['y', 'Młode'],
  ['c', 'Do opieki'],
];
const SORT = [
  ['odds', 'Najrzadsze'],
  ['val', 'Najcenniejsze'],
  ['name', 'Imię i gatunek'],
  ['new', 'Najnowsze'],
  ['old', 'Najstarsze'],
  ['t:pow', 'Najsilniejsze'],
  ['t:run', 'Najszybsze'],
  ['t:yield', 'Najwydajniejsze'],
  ['t:fert', 'Najpłodniejsze'],
  ['t:tough', 'Najodporniejsze'],
  ['t:life', 'Najdłużej żyjące'],
  ['t:size', 'Największe'],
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
        a.sx === 'm' ? 'samiec' : 'samica',
        a.ag !== undefined ? 'młode' : 'dorosłe',
        a.xm & 2 ? L.hidden.join(' ') : '',
        L.magic ? 'bajkowe' : '',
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
    q.placeholder = 'Szukaj: imię, gatunek, kolor, klasa';
    q.ariaLabel = 'Szukaj zwierzęcia';
    q.autocomplete = 'off';
    q.oninput = () => {
      f.q = q.value;
      list();
    };
    const row = el('div', 'flt');
    row.append(
      sel([['', 'Gatunki'], ...groups], f.k, 'Gatunek', (v) => (f.k = v)),
      sel(SHOW, f.s, 'Które pokazać', (v) => (f.s = v)),
      sel(SORT, f.o, 'Kolejność', (v) => (f.o = v)),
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
    $('flT').textContent = mode === 'lab' ? 'Gabinet hodowcy' : 'Stado';
    clearInterval(timer);
    todo = [];
    const R = $('flR');
    R.replaceChildren(
      el('p', 'mut', l.length === A.length ? `Zwierząt: ${A.length}` : `Pokazuję ${l.length} z ${A.length}`),
      ...l.map((e) => row(e, by)),
      ...(l.length
        ? []
        : [
            el(
              'p',
              '',
              !A.length
                ? 'Na tej wyspie nie masz jeszcze swoich zwierząt.'
                : mode === 'lab' && f.s === 'g' && !f.q && !f.k
                  ? 'Żadna próbka nie czeka. Obejrzyj zwierzę przez lupę, a pojawi się tutaj. Zbadane znajdziesz, zmieniając filtr.'
                  : 'Nic nie pasuje. Zmień filtry albo szukane słowo.',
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
      y = a.y < 1 ? `${Math.max(1, Math.round(a.y * 12))} mies.` : Math.round(a.y) + ' l.',
      kg = a.kg >= 10 ? Math.round(a.kg) : a.kg.toFixed(1).replace('.', ',');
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
          a.xm & 2 ? 'geny zbadane' : a.xm & 1 ? 'zmierzone' : 'niezbadane',
          KINDS[a.k].pet ? '' : a.sx === 'm' ? 'samiec' : 'samica',
          y,
          kg + ' kg',
          a.xm & 2 && L.hidden.length ? 'ukryte: ' + L.hidden.join(', ') : '',
        ]
          .filter(Boolean)
          .join(', '),
      ),
    );
    if (by && t) m.append(el('p', 'tv', a.xm & 1 ? `${t.n}: ${p2(t.v)}` : `${t.n}: nie zmierzono`));
    e.append(i, m, price(String(v)));
    e.onclick = () => pick(a, mode);
    box.append(e);
    if (mode !== 'lab') {
      const k = el('button', 'celuj');
      k.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></svg>';
      k.setAttribute('aria-label', 'Zaznacz: ' + aniName(a));
      k.onclick = () => mark(a);
      box.append(k);
    }
    if (mode === 'lab' && !(a.xm & 2)) {
      const b = el('button', 'one1 wide', `Zbadaj geny, ${world().labCost(world().me.G.position)} monet`),
        no = w.noExam(a, 2, w.me.G.position, w.v);
      b.disabled = !!no;
      if (no) b.textContent = a.xm & 1 ? no : 'Najpierw lupa';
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
