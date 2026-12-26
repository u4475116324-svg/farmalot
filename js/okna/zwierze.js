// Okno zwierzęcia: stan, ciało, geny i dobieranie pary. Dane liczy genetyka/badanie.js, badanie zleca gra/badania.js.
import { KINDS, GOODS, aniName } from '../dane/data.js';
import { look, coat, TIER, TIERC, oneIn, diet, gear, sizeName, furName } from '../genetyka/genes.js';
import { traits, genome, forecast, OKO } from '../genetyka/badanie.js';
import { nice } from '../genetyka/cert.js';
import { LAB } from '../gra/badania.js';
import { WAY, slotsOf } from '../gra/wild.js';

const TABS = [
    ['stan', 'Stan'],
    ['cialo', 'Ciało'],
    ['geny', 'Geny'],
    ['para', 'Para'],
  ],
  pc = (v) => (v >= 0.1 || !v ? Math.round(v * 100) : (v * 100).toFixed(1).replace('.', ',')) + '%',
  lat = (v) => {
    v = Math.round(v);
    return v + (v === 1 ? ' rok' : v % 10 > 1 && v % 10 < 5 && (v % 100 < 12 || v % 100 > 14) ? ' lata' : ' lat');
  };

export function zwierze({ $, el, face, openSheet, world, isOpen }) {
  let id = 0,
    tab = 'stan',
    mate = 0,
    key = '',
    plan = null; // policzona prognoza { k, f }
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
      el(
        'em',
        '',
        t.lo === t.hi ? `${['size', 'build', 'leg', 'fur'].includes(t.id) ? 'większe' : 'lepsze'} niż u ${t.p}%` : `${t.lo}–${t.hi}%`,
      ),
      bar(t.lo, t.hi),
      ...(t.text ? [el('p', 'mut', t.text)] : []),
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
        line('Zaufanie', Math.round(a.T * 100) + '%', bar(0, a.T * 100, 'v')),
        line('Jak złapać', WAY[a.k] ? WAY[a.k].t : 'podchodź powoli'),
        line('Lubi', D.like.map((q) => GOODS[q].n).join(', ')),
      );
      return o;
    }
    const life = w.lifeOf(a),
      E = diet(a.di, a.dq),
      V = w.appraise(a),
      sure = a.xm & 1,
      g = (n, v) => line(n, Math.round((v ?? 0) * 100) + '%', bar(0, (v ?? 0) * 100, v < 0.3 ? 'v low' : 'v'));
    o.push(g('Zdrowie', a.hl ?? 1), g('Najedzenie', a.n1), g('Napojenie', a.n2));
    if (D.big) o.push(g('Pielęgnacja', a.n3));
    o.push(g('Wypoczynek', a.rs ?? 0.8), g('Zaufanie', a.T));
    if (D.ride) o.push(g('Wyszkolenie', a.tr || 0));
    o.push(el('h3', '', 'Wiek i waga'));
    o.push(line('Wiek', a.y < 1 ? `${Math.max(1, Math.round(a.y * 12))} mies.` : lat(a.y)));
    if (a.ag !== undefined) o.push(line('Dorastanie', Math.round(a.ag * 100) + '%', bar(0, a.ag * 100, 'v')));
    const r = sure ? 0.08 : 0.3;
    o.push(line('Dożyje', `${Math.floor(life * (1 - r))}–${Math.ceil(life * (1 + r))} lat`));
    o.push(line('Waga', `${a.kg >= 10 ? Math.round(a.kg) : a.kg.toFixed(1).replace('.', ',')} kg`));
    o.push(el('h3', '', 'Dieta'));
    o.push(line('Ocena diety', `${Math.round(E.score * 5)} na 5`, bar(0, E.score * 100, 'v')));
    const eat = Object.entries(a.di || {}).sort((p, q) => q[1] - p[1]),
      s = eat.reduce((x, y) => x + y[1], 0);
    if (s > 0.05)
      o.push(
        line(
          'Ostatnio je',
          eat
            .slice(0, 4)
            .map(([k, v]) => `${GOODS[k] ? GOODS[k].n : k} ${Math.round((v / s) * 100)}%`)
            .join(', '),
        ),
      );
    if (a.sx === 'f' && D.br) {
      o.push(line('Wpływ na młode', E.mix.length ? E.mix.map((m) => m.t).join(', ') : 'żaden, mieszaj dwie karmy'));
      if (a.br > 0)
        o.push(line('Do narodzin', Math.round(Math.min(1, a.br / D.br) * 100) + '%', bar(0, Math.min(1, a.br / D.br) * 100, 'v')));
    }
    o.push(el('h3', '', `Wartość: około ${V.sum} monet`));
    o.push(
      line('Gatunek', String(Math.round(V.kind))),
      line('Geny', String(Math.round(V.gene))),
      line('Praca hodowcy', String(Math.round(V.work))),
    );
    if (a.sd) o.push(line(a.sd > 1 ? 'Siodło robocze' : 'Siodło', `uciągnie ${w.pull(a)}, przypięte ${w.pulled(a)}`));
    const by = (u) => u && w.s.ani.find((q) => q.u === u),
      [m, f] = a.pa || [],
      kids = a.u ? w.s.ani.filter((q) => q.pa && q.pa.includes(a.u)) : [];
    o.push(el('h3', '', 'Rodzina'));
    o.push(line('Pokolenie', a.gn ? `${a.gn} z twojej hodowli` : 'nie z hodowli'));
    if (a.pa) o.push(link('Matka', by(m)), link('Ojciec', by(f)));
    o.push(line('Młode w stadzie', String(kids.length)));
    for (const k of kids.slice(0, 6)) o.push(link(k.ag !== undefined ? 'młode' : 'potomek', k));
    if (a.u) o.push(el('p', 'mut', `Nr ${nice(a.u)}`));
    return o;
    function link(n, q) {
      if (!q) return line(n, 'już nie ma w stadzie');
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
        el('p', '', `Umaszczenie: ${coat(L)}. Zwierzę ${sizeName(L)}, futro ${furName(L)}.`),
        el(
          'p',
          'mut',
          sure
            ? 'Zmierzone lupą. Procent to porównanie z innymi zwierzętami tego gatunku.'
            : `Ocena na oko (oko hodowcy ${lv} z 5), stąd widełki${OKO[lv] ? '' : ' już dokładne'}. Oko ćwiczysz, badając kolejne zwierzęta.`,
        ),
      ];
    if (!sure) o.push(...exam(a, 1, 'Obejrzyj przez lupę'));
    o.push(...traits(a.k, a.d, sure, lv).map(rowTr));
    const gr = gear(L),
      sl = slotsOf(a);
    if ((KINDS[a.k].ride || sl) && !a.wild) {
      o.push(el('h3', '', 'Na wyprawie'));
      if (sl) o.push(line('Miejsca na klatki', String(sl)));
      if (gr.perk) o.push(line('Talent', gr.perk));
    }
    return o;
  }

  function geny(a) {
    if (!(a.xm & 2))
      return [
        el(
          'p',
          '',
          'Każdy gen ma dwie wersje: jedną od matki, drugą od ojca. Młode dostaje po jednej losowej od każdego rodzica. Część wersji się nie ujawnia, a może wyjść dopiero u młodych.',
        ),
        ...exam(a, 2, `Zbadaj geny za ${LAB} monet`),
        el('p', 'mut', a.xm & 1 ? '' : 'Kolejność: lupa przy zwierzęciu, potem gabinet.'),
      ];
    const o = [el('p', 'mut', 'Po lewej wersja od matki, po prawej od ojca.')];
    for (const { title, list } of genome(a.k, a.d)) {
      o.push(el('h3', '', title));
      for (const g of list) {
        const e = el('div', 'gen'),
          two = el('div', 'two');
        for (const j of [0, 1]) {
          const c = el('div', 'al');
          if (g.c) {
            const s = el('i', 'swt');
            s.style.background = g.c[j];
            c.append(s);
          } else if (g.t) c.append(el('b', '', g.t[j]));
          else c.append(bar(0, (g.v[j] / 35) * 100, 'v'));
          two.append(c);
        }
        e.append(el('strong', '', g.n), two);
        if (g.note) e.append(el('p', 'mut', g.note));
        o.push(e);
      }
    }
    return o;
  }

  function para(a) {
    const w = W(),
      D = KINDS[a.k];
    if (a.wild || !D.br)
      return [el('p', '', a.wild ? 'Parę dobierzesz po złapaniu.' : 'To zwierzę nie jest z hodowli użytkowej, nie ma młodych.')];
    if (a.ag !== undefined) return [el('p', '', 'Jest jeszcze za młode.')];
    const l = w.s.ani
      .filter((q) => !q.wild && (q.f || null) === (a.f || null) && q.ag === undefined && KINDS[q.k].g === D.g && q.sx !== a.sx)
      .sort((p, q) => look(q.k, q.d).odds - look(p.k, p.d).odds);
    if (!l.length) return [el('p', '', `Nie masz dorosłego ${a.sx === 'm' ? 'zwierzęcia płci żeńskiej' : 'samca'} tego gatunku.`)];
    const o = [el('p', 'mut', 'Wybierz partnera, a gabinet policzy tysiąc możliwych młodych.')],
      g = el('div', 'mates');
    if (!l.some((q) => q.i === mate)) mate = 0;
    for (const q of l.slice(0, 24)) {
      const e = el('button', 'mt' + (q.i === mate ? ' sel' : '')),
        im = new Image(),
        u = el('u', '', TIER[look(q.k, q.d).tier]);
      im.src = face(q);
      im.alt = '';
      u.style.background = TIERC[look(q.k, q.d).tier];
      e.append(im, u, el('small', '', q.xm & 2 ? 'zbadane' : 'bez badania'));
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
      o.push(el('p', 'bill bad', `Do prognozy trzeba zbadać geny obojga. Brakuje: ${no.map(who).join(' i ')}.`));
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
      el('h3', '', 'Klasa młodego'),
      el('p', '', up > 0 ? `Szansa na młode lepsze od obojga rodziców: ${pc(up)}.` : 'Ta para raczej nie da młodego lepszego od siebie.'),
    );
    f.kl.forEach((v, i) => {
      if (!v) return;
      const e = el('div', 'fact'),
        b = bar(0, (v / mx) * 100, 'v');
      b.firstChild.style.background = TIERC[i];
      e.append(el('span', '', TIER[i]), el('b', '', pc(v)), b);
      o.push(e);
    });
    o.push(el('h3', '', 'Wygląd'), line('Wzór', f.pat.map(([n, v]) => `${n} ${pc(v)}`).join(', ')));
    for (const [n, v] of f.sp) o.push(line(n[0].toUpperCase() + n.slice(1), pc(v)));
    o.push(el('h3', '', 'Cechy młodych'), el('p', 'mut', 'Zakres, w którym mieści się 8 na 10 młodych.'));
    for (const t of f.tr) {
      const e = el('div', 'trait');
      e.append(
        el('strong', '', t.n),
        el('em', '', t.lo === t.hi ? `${t.mid}%` : `${t.lo}–${t.hi}%`),
        bar(t.lo, t.hi === t.lo ? t.hi + 0.5 : t.hi),
      );
      o.push(e);
    }
    o.push(
      el(
        'p',
        'mut',
        f.mix.length
          ? `Dieta matki już liczona: ${f.mix.join(', ')}.`
          : 'Dieta matki nic nie zmienia. Dwie dobrane karmy potrafią popchnąć geny młodych.',
      ),
    );
    if (ma.gn && pa.pa && ma.pa && ma.pa.some((u) => u && pa.pa.includes(u)))
      o.push(el('p', 'mut', 'To rodzeństwo, więc młode będą do siebie bardzo podobne.'));
    return o;
  }

  function draw(force) {
    const a = get();
    if (!a) return openSheet(null);
    const w = W(),
      p = w.me.G.position,
      k = [
        id,
        tab,
        mate,
        a.xm,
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
      top = el('div', 'intop'),
      im = new Image(),
      m = el('div'),
      u = el('u', '', TIER[L.tier]),
      seg = el('div', 'opts four');
    im.src = face(a);
    im.alt = '';
    u.style.background = TIERC[L.tier];
    const sx = KINDS[a.k].pet ? '' : a.ag !== undefined ? 'młode' : a.sx === 'm' ? 'samiec' : 'samica',
      done = [a.xm & 1 ? 'zmierzone' : '', a.xm & 2 ? 'geny zbadane' : ''].filter(Boolean).join(', ');
    m.append(
      u,
      el('p', '', `${oneIn(L.odds)}`),
      el('p', 'mut', [a.wild ? 'dzikie' : '', sx, done || 'niezbadane'].filter(Boolean).join(', ')),
    );
    top.append(im, m);
    $('inH').textContent = aniName(a);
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
  function open(a, t) {
    if (a.i !== id) mate = 0;
    id = a.i;
    if (t) tab = t;
    if (!isOpen()) openSheet('insp');
    $('inL').scrollTop = 0;
    draw(1);
  }
  return { open, draw, done: (i) => isOpen() && i === id && draw(1) };
}
