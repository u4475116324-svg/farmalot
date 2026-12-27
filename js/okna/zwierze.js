// Okno zwierzęcia: stan, ciało, geny i dobieranie pary. Dane liczy genetyka/badanie.js, badanie zleca gra/badania.js.
import { KINDS, GOODS, aniName, kindName } from '../dane/data.js';
import { look, coat, TIER, TIERC, oneIn, diet, gear, sizeName, furName } from '../genetyka/genes.js';
import { traits, genome, code, forecast, OKO, p2 } from '../genetyka/badanie.js';
import { nice } from '../genetyka/cert.js';
import { WAY, slotsOf } from '../gra/wild.js';
import { _t, DOT } from '../jezyk/t.js';

const TABS = [
    ['stan', _t('Stan')],
    ['cialo', _t('Ciało')],
    ['geny', _t('Geny')],
    ['para', _t('Para')],
  ],
  pc = (v) => p2(v * 100),
  lat = (v) => {
    v = Math.round(v);
    return v + (v === 1 ? _t(' rok') : v % 10 > 1 && v % 10 < 5 && (v % 100 < 12 || v % 100 > 14) ? _t(' lata') : _t(' lat'));
  };

export function zwierze({ $, el, face, shoot, openSheet, world, isOpen, back }) {
  let id = 0,
    tab = 'stan',
    mate = 0,
    key = '',
    plan = null, // policzona prognoza { k, f }
    from = '', // skąd otwarto: lista stada albo gabinetu
    edit = false, // trwa wpisywanie imienia
    big = null; // powiększony obrazek { rot, zoom, y }
  const W = () => world(),
    get = () => W().ani && W().ani(id),
    who = (a) => `${aniName(a)}, ${TIER[look(a.k, a.d).tier]}`;
  const bar = (lo, hi, c) => {
    // pasek 0–100; dla widełek zaznaczony tylko możliwy zakres
    const e = el('div', 'rng'),
      i = el('i', c || '');
    i.style.left = (hi === lo ? 0 : lo) + '%';
    i.style.width = Math.max(2, hi === lo ? hi : hi - lo) + '%';
    if (hi !== lo && !c) i.className = 'est'; // tylko niepewne widełki są w paski
    e.append(i);
    return e;
  };
  const line = (n, v, extra) => {
    const e = el('div', 'fact');
    e.append(el('span', '', n), el('b', '', v));
    if (extra) e.append(extra);
    return e;
  };
  const rowTr = (t) => {
    const e = el('div', 'trait');
    e.append(
      el('strong', '', t.n),
      el('em', '', t.lo === t.hi ? p2(t.v) : `${t.lo}–${t.hi}%`),
      bar(t.lo, t.hi),
      ...(t.text
        ? [
            el(
              'p',
              'mut',
              _t`${t.text}. ${['size', 'build', 'leg', 'fur'].includes(t.id) ? _t('Więcej') : _t('Lepiej')} niż u ${t.p}% gatunku`,
            ),
          ]
        : []),
    );
    return e;
  };
  // przycisk badania albo powód, czemu się nie da
  const exam = (a, lv, text) => {
    const w = W(),
      no = w.noExam(a, lv, w.me.G.position, w.v),
      b = el('button', 'go wide', text);
    b.disabled = !!no;
    b.onclick = () => {
      if (w.job) return;
      b.disabled = true;
      w.send('exam', a.i, lv);
    };
    return no ? [b, el('p', 'mut', no)] : [b];
  };

  function stan(a) {
    const w = W(),
      D = KINDS[a.k],
      o = [];
    if (a.wild) {
      o.push(
        line(_t('Zaufanie'), Math.round(a.T * 100) + '%', bar(0, a.T * 100, 'v')),
        line(_t('Jak złapać'), WAY[a.k] ? WAY[a.k].t : _t('podchodź powoli')),
        line(_t('Lubi'), D.like.map((q) => GOODS[q].n).join(', ')),
      );
      return o;
    }
    const life = w.lifeOf(a),
      E = diet(a.di, a.dq),
      V = w.appraise(a),
      sure = a.xm & 1,
      g = (n, v) => line(n, Math.round((v ?? 0) * 100) + '%', bar(0, (v ?? 0) * 100, v < 0.3 ? 'v low' : 'v'));
    o.push(g(_t('Zdrowie'), a.hl ?? 1), g(_t('Najedzenie'), a.n1), g(_t('Napojenie'), a.n2));
    if (D.big) o.push(g(_t('Pielęgnacja'), a.n3));
    if (!D.pet)
      o.push(
        line(
          _t('Pastwisko'),
          a.gz > 0.08
            ? _t`${a.gz > 0.7 ? _t('bardzo dobre') : a.gz > 0.4 ? _t('dobre') : _t('słabe')}, wydajność +${Math.round(a.gz * 15)}%`
            : _t('nie korzysta'),
        ),
      );
    o.push(g(_t('Wypoczynek'), a.rs ?? 0.8), g(_t('Zaufanie'), a.T));
    if (D.ride) o.push(g(_t('Wyszkolenie'), a.tr || 0));
    o.push(el('h3', '', _t('Wiek i waga')));
    o.push(line(_t('Wiek'), a.y < 1 ? _t`${Math.max(1, Math.round(a.y * 12))} mies.` : lat(a.y)));
    if (a.ag !== undefined) o.push(line(_t('Dorastanie'), Math.round(a.ag * 100) + '%', bar(0, a.ag * 100, 'v')));
    const r = sure ? 0.08 : 0.3;
    o.push(line(_t('Dożyje'), _t`${Math.floor(life * (1 - r))}–${Math.ceil(life * (1 + r))} lat`));
    o.push(line(_t('Waga'), _t`${a.kg >= 10 ? Math.round(a.kg) : a.kg.toFixed(1).replace('.', DOT)} kg`));
    o.push(el('h3', '', _t('Dieta')));
    o.push(line(_t('Ocena diety'), _t`${Math.round(E.score * 5)} na 5`, bar(0, E.score * 100, 'v')));
    const eat = Object.entries(a.di || {}).sort((p, q) => q[1] - p[1]),
      s = eat.reduce((x, y) => x + y[1], 0);
    if (s > 0.05)
      o.push(
        line(
          _t('Ostatnio je'),
          eat
            .slice(0, 4)
            .map(([k, v]) => `${GOODS[k] ? GOODS[k].n : k} ${Math.round((v / s) * 100)}%`)
            .join(', '),
        ),
      );
    if (a.sx === 'f' && D.br) {
      o.push(line(_t('Wpływ na młode'), E.mix.length ? E.mix.map((m) => m.t).join(', ') : _t('żaden, mieszaj dwie karmy')));
      if (a.br > 0)
        o.push(
          line(
            _t('Do narodzin'),
            Math.round(Math.min(1, a.br / W().brood(D)) * 100) + '%',
            bar(0, Math.min(1, a.br / W().brood(D)) * 100, 'v'),
          ),
        );
    }
    o.push(el('h3', '', _t`Wartość: około ${V.sum} monet`));
    o.push(
      line(_t('Gatunek'), String(Math.round(V.kind))),
      line(_t('Geny'), String(Math.round(V.gene))),
      line(_t('Praca hodowcy'), String(Math.round(V.work))),
    );
    if (a.sd) o.push(line(a.sd > 1 ? _t('Siodło robocze') : _t('Siodło'), _t`uciągnie ${w.pull(a)}, przypięte ${w.pulled(a)}`));
    const by = (u) => u && w.s.ani.find((q) => q.u === u),
      [m, f] = a.pa || [],
      kids = a.u ? w.s.ani.filter((q) => q.pa && q.pa.includes(a.u)) : [];
    o.push(el('h3', '', _t('Rodzina')));
    o.push(line(_t('Pokolenie'), a.gn ? _t`${a.gn} z twojej hodowli` : _t('nie z hodowli')));
    if (a.pa) o.push(link(_t('Matka'), by(m)), link(_t('Ojciec'), by(f)));
    o.push(line(_t('Młode w stadzie'), String(kids.length)));
    for (const k of kids.slice(0, 6)) o.push(link(k.ag !== undefined ? _t('młode') : _t('potomek'), k));
    if (a.u) o.push(el('p', 'mut', _t`Nr ${nice(a.u)}`));
    return o;
    function link(n, q) {
      if (!q) return line(n, _t('już nie ma w stadzie'));
      const e = el('button', 'fact lnk');
      e.append(el('span', '', n), el('b', '', who(q)));
      e.onclick = () => open(q);
      return e;
    }
  }

  function cialo(a) {
    const w = W(),
      L = look(a.k, a.d),
      sure = a.xm & 1,
      lv = w.eyeLv(),
      o = [
        el('p', '', _t`Umaszczenie: ${coat(L)}. Zwierzę ${sizeName(L)}, futro ${furName(L)}.`),
        el(
          'p',
          'mut',
          sure
            ? _t('Zmierzone lupą. 0% to najsłabszy możliwy wynik u tego gatunku, 100% najmocniejszy.')
            : _t`Ocena na oko (oko hodowcy ${lv} z 5), stąd widełki${OKO[lv] ? '' : _t(' już dokładne')}. Oko ćwiczysz, badając kolejne zwierzęta.`,
        ),
      ];
    if (!sure) o.push(...exam(a, 1, _t('Obejrzyj przez lupę')));
    o.push(...traits(a.k, a.d, sure, lv).map(rowTr));
    const gr = gear(L),
      sl = slotsOf(a);
    if ((KINDS[a.k].ride || sl) && !a.wild) {
      o.push(el('h3', '', _t('Na wyprawie')));
      if (sl) o.push(line(_t('Miejsca na klatki'), String(sl)));
      if (gr.perk) o.push(line(_t('Talent'), gr.perk));
    }
    return o;
  }

  function geny(a) {
    if (!(a.xm & 2))
      return [
        el(
          'p',
          '',
          _t(
            'Każdy gen ma dwie wersje: jedną od matki, drugą od ojca. Młode dostaje po jednej losowej od każdego rodzica. Część wersji się nie ujawnia, a może wyjść dopiero u młodych.',
          ),
        ),
        ...exam(a, 2, _t`Zbadaj geny za ${world().labCost(world().me.G.position)} monet`),
        el('p', 'mut', a.xm & 1 ? '' : _t('Kolejność: lupa przy zwierzęciu, potem gabinet.')),
      ];
    const o = [];
    {
      const d = document.createElement('details'),
        t = el('summary', '', _t('Jak to czytać?'));
      d.className = 'help';
      d.append(
        t,
        el(
          'p',
          '',
          _t(
            'Każdy gen zwierzę ma w dwóch wersjach obok siebie: po lewej od matki, po prawej od ojca. To, co widzisz na zwierzęciu, powstaje z obu naraz i jest podane jako Wynik.',
          ),
        ),
        el(
          'p',
          '',
          _t(
            'Młode dostaje od każdego rodzica tylko jedną z jego dwóch wersji, losową. Dlatego dwa podobne zwierzęta mogą mieć zupełnie różne młode.',
          ),
        ),
        el(
          'p',
          '',
          _t(
            'Kod, na przykład H-3K, to nazwa genu i jego dwie wersje. Wersji jest 36: od 0 do 9 i od A do Z. Te same znaki to dokładnie ta sama wersja, więc po kodzie poznasz, co się powtarza w rodzinie.',
          ),
        ),
        el('p', '', _t('Pasek pokazuje, jak mocna jest wersja: 0% to wersja 0, a 100% to wersja Z.')),
      );
      o.push(d);
    }
    for (const { title, list } of genome(a.k, a.d)) {
      o.push(el('h3', '', title));
      for (const g of list) {
        const e = el('div', 'gen'),
          h = el('div', 'gh'),
          two = el('div', 'two');
        h.append(el('strong', '', g.n), el('code', '', g.code));
        for (const j of [0, 1]) {
          const c = el('div', 'al'),
            cap = el('div', 'cap');
          cap.append(
            el('span', '', j ? _t('ojciec') : _t('matka')),
            el('b', '', g.c ? g.c[j] : g.type === 'słupek' ? p2(g.p[j]) : g.id[j]),
          );
          c.append(cap);
          if (g.c) {
            const s = el('i', 'swt');
            s.style.background = g.c[j];
            c.append(s);
          } else if (g.t) c.append(el('b', 'vt', g.t[j]));
          else c.append(bar(0, g.p[j], 'v'));
          two.append(c);
        }
        e.append(h, two);
        if (g.out) {
          const w = el('p', 'out', _t('Wynik: ')),
            s = el('i', 'dotc');
          s.style.background = g.out;
          w.append(s, el('b', '', g.out));
          e.append(w);
        }
        if (g.mid !== undefined) {
          const w = el('p', 'out', _t('Wynik: '));
          w.append(el('b', '', p2(g.mid)));
          e.append(w);
        }
        if (g.note) e.append(el('p', 'mut', g.note));
        o.push(e);
      }
    }
    o.push(el('h3', '', _t('Pełny kod genetyczny')), el('code', 'dna', code(a.d)));
    return o;
  }

  function para(a) {
    const w = W(),
      D = KINDS[a.k];
    if (a.wild || !D.br)
      return [el('p', '', a.wild ? _t('Parę dobierzesz po złapaniu.') : _t('To zwierzę nie jest z hodowli użytkowej, nie ma młodych.'))];
    if (a.ag !== undefined) return [el('p', '', _t('Jest jeszcze za młode.'))];
    const l = w.s.ani
      .filter((q) => !q.wild && (q.f || null) === (a.f || null) && q.ag === undefined && KINDS[q.k].g === D.g && q.sx !== a.sx)
      .sort((p, q) => look(q.k, q.d).odds - look(p.k, p.d).odds);
    if (!l.length)
      return [el('p', '', _t`Nie masz dorosłego ${a.sx === 'm' ? _t('zwierzęcia płci żeńskiej') : _t('samca')} tego gatunku.`)];
    const o = [el('p', 'mut', _t('Wybierz partnera, a gabinet policzy dwa tysiące możliwych młodych.'))],
      g = el('div', 'mates');
    if (!l.some((q) => q.i === mate)) mate = 0;
    for (const q of l.slice(0, 24)) {
      const e = el('button', 'mt' + (q.i === mate ? ' sel' : '')),
        im = new Image(),
        u = el('u', '', TIER[look(q.k, q.d).tier]);
      im.src = face(q);
      im.alt = '';
      u.style.background = TIERC[look(q.k, q.d).tier];
      e.append(im, u, el('small', '', q.xm & 2 ? _t('zbadane') : _t('bez badania')));
      e.onclick = () => {
        mate = q.i;
        draw(1);
      };
      g.append(e);
    }
    o.push(g);
    const q = mate && w.ani(mate);
    if (!q) return o;
    const no = [a, q].filter((v) => !(v.xm & 2));
    if (no.length) {
      o.push(el('p', 'bill bad', _t`Do prognozy trzeba zbadać geny obojga. Brakuje: ${no.map(who).join(_t(' i '))}.`));
      return o;
    }
    const [ma, pa] = a.sx === 'f' ? [a, q] : [q, a],
      k = [ma.d, pa.d, JSON.stringify(ma.di), ma.k, pa.k].join();
    if (!plan || plan.k !== k) plan = { k, f: forecast(ma, pa) };
    const f = plan.f,
      T = Math.max(look(a.k, a.d).tier, look(q.k, q.d).tier),
      up = f.kl.slice(T + 1).reduce((x, y) => x + y, 0),
      mx = Math.max(...f.kl);
    o.push(
      el('h3', '', _t('Klasa młodego')),
      el(
        'p',
        '',
        up > 0 ? _t`Szansa na młode lepsze od obojga rodziców: ${pc(up)}.` : _t('Ta para raczej nie da młodego lepszego od siebie.'),
      ),
    );
    f.kl.forEach((v, i) => {
      if (!v) return;
      const e = el('div', 'fact'),
        b = bar(0, (v / mx) * 100, 'v');
      b.firstChild.style.background = TIERC[i];
      e.append(el('span', '', TIER[i]), el('b', '', pc(v)), b);
      o.push(e);
    });
    o.push(el('h3', '', _t('Wygląd')), line(_t('Wzór'), f.pat.map(([n, v]) => `${n} ${pc(v)}`).join(', ')));
    for (const [n, v] of f.sp) o.push(line(n[0].toUpperCase() + n.slice(1), pc(v)));
    o.push(el('h3', '', _t('Cechy młodych')), el('p', 'mut', _t('Zakres, w którym mieści się 8 na 10 młodych.')));
    for (const t of f.tr) {
      const e = el('div', 'trait');
      e.append(
        el('strong', '', t.n),
        el('em', '', _t`najczęściej ${p2(t.mid)}`),
        bar(t.lo, t.hi === t.lo ? t.hi + 0.5 : t.hi),
        el('p', 'mut', _t`od ${p2(t.lo)} do ${p2(t.hi)}`),
      );
      o.push(e);
    }
    o.push(
      el(
        'p',
        'mut',
        f.mix.length
          ? _t`Dieta matki już liczona: ${f.mix.join(', ')}.`
          : _t('Dieta matki nic nie zmienia. Dwie dobrane karmy potrafią popchnąć geny młodych.'),
      ),
    );
    if (ma.gn && pa.pa && ma.pa && ma.pa.some((u) => u && pa.pa.includes(u)))
      o.push(el('p', 'mut', _t('To rodzeństwo, więc młode będą do siebie bardzo podobne.')));
    return o;
  }

  /* ---------- obrazek: mały w nagłówku, po dotknięciu duży z obracaniem i zbliżeniem ---------- */
  function photo(a) {
    if (!big) {
      const b = el('button', 'pho'),
        im = new Image();
      im.src = face(a);
      im.alt = '';
      b.ariaLabel = _t('Powiększ obrazek');
      b.append(im, el('span', '', _t('powiększ')));
      b.onclick = () => {
        big = { rot: 1.05, zoom: 1, y: 0 };
        draw(1);
      };
      return b;
    }
    const e = el('div', 'bigp'),
      c = document.createElement('canvas'),
      row = el('div', 'opts four');
    c.width = c.height = 560;
    let t = 0,
      at = null;
    const paint = () => {
      t = 0;
      if (big && isOpen()) shoot(a, c, big);
    };
    const soon = () => (t ||= setTimeout(paint, 60));
    c.onpointerdown = (q) => {
      c.setPointerCapture(q.pointerId);
      at = [q.clientX, q.clientY];
    };
    c.onpointermove = (q) => {
      if (!at) return;
      big.rot += (q.clientX - at[0]) * 0.012;
      big.y = Math.max(-0.7, Math.min(0.7, big.y + ((q.clientY - at[1]) * 0.004) / big.zoom));
      at = [q.clientX, q.clientY];
      soon();
    };
    c.onpointerup = c.onpointercancel = () => (at = null);
    for (const z of [1, 2, 3]) {
      const b = el('button', '', '×' + z);
      b.setAttribute('aria-pressed', big.zoom === z);
      b.onclick = () => {
        big.zoom = z;
        if (z === 1) big.y = 0;
        for (const q of row.children) q.setAttribute('aria-pressed', q === b);
        paint();
      };
      row.append(b);
    }
    const x = el('button', '', _t('Zmniejsz'));
    x.onclick = () => {
      big = null;
      draw(1);
    };
    row.append(x);
    e.append(c, row, el('p', 'mut', _t('Przeciągnij obrazek, żeby obrócić zwierzę.')));
    paint();
    return e;
  }
  // imię: przycisk, a po dotknięciu pole do wpisania
  function naming(a) {
    if (a.wild) return [];
    if (!edit) {
      const b = el('button', 'nmb', a.nm ? _t('Zmień imię') : _t('Nadaj imię'));
      b.onclick = () => {
        edit = true;
        draw(1);
        $('inN').focus();
      };
      return [b];
    }
    const f = document.createElement('form'),
      i = document.createElement('input'),
      ok = el('button', 'go', _t('Zapisz'));
    f.className = 'nmf';
    i.id = 'inN';
    i.maxLength = 16;
    i.value = a.nm || '';
    i.placeholder = _t('np. Burek');
    i.autocomplete = 'off';
    i.ariaLabel = _t('Imię zwierzęcia');
    ok.type = 'submit';
    f.onsubmit = (q) => {
      q.preventDefault();
      edit = false;
      W().send('name', a.i, i.value);
      i.blur();
      draw(1);
    };
    f.append(i, ok);
    return [f];
  }

  function draw(force) {
    const a = get();
    if (!a) return openSheet(null);
    if (edit && !force) return; // nie przerywam wpisywania imienia
    const w = W(),
      p = w.me.G.position,
      k = [
        id,
        tab,
        mate,
        a.xm,
        a.nm,
        a.wild,
        tab === 'stan' ? [a.hl, a.n1, a.n2, a.n3, a.rs, a.T].map((v) => Math.round((v || 0) * 50)) : '',
        w.noExam(a, 1, p, w.v),
        w.noExam(a, 2, p, w.v),
      ].join();
    if (k === key && !force) return;
    key = k;
    const L = look(a.k, a.d),
      B = $('inL'),
      y = B.scrollTop,
      top = el('div', big ? 'intop wide' : 'intop'),
      m = el('div'),
      u = el('u', '', TIER[L.tier]),
      seg = el('div', 'opts four');
    u.style.background = TIERC[L.tier];
    const sx = KINDS[a.k].pet ? '' : a.ag !== undefined ? _t('młode') : a.sx === 'm' ? _t('samiec') : _t('samica'),
      done = [a.xm & 1 ? _t('zmierzone') : '', a.xm & 2 ? _t('geny zbadane') : ''].filter(Boolean).join(', ');
    m.append(
      u,
      el('p', '', oneIn(L.odds)),
      el('p', 'mut', [a.wild ? _t('dzikie') : '', a.nm ? kindName(a) : '', sx, done || _t('niezbadane')].filter(Boolean).join(', ')),
      ...naming(a),
    );
    top.append(photo(a), m);
    $('inH').textContent = aniName(a);
    $('inB').hidden = !from;
    for (const [t, n] of TABS) {
      const e = el('button', '', n);
      e.setAttribute('aria-pressed', t === tab);
      e.onclick = () => {
        tab = t;
        B.scrollTop = 0;
        draw(1);
      };
      seg.append(e);
    }
    B.replaceChildren(top, seg, ...{ stan, cialo, geny, para }[tab](a));
    B.scrollTop = y;
  }
  function open(a, t, src) {
    if (a.i !== id) {
      mate = 0;
      big = null;
    }
    edit = false;
    id = a.i;
    if (t) tab = t;
    if (src !== undefined || !isOpen()) from = src || '';
    if (!isOpen()) openSheet('insp');
    $('inL').scrollTop = 0;
    draw(1);
  }
  $('inB').onclick = () => back(from);
  return { open, draw, done: (i) => isOpen() && i === id && draw(1) };
}
