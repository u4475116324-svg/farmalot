// Test wydajności na telefonie: gra sama przechodzi etapy, w każdym wyłączam inną jej część i zapisuję każdą klatkę.
// Etap, w którym przycinki znikają, wskazuje winnego. Wynik można zapisać do pliku.
import { _t, DOT } from '../jezyk/t.js';
import { askGpu } from '../grafika/karta.js';
const SEC = 7,
  WARM = 1.2; // pierwsza chwila etapu to przełączanie, nie liczę jej
// w: chodzi, st: liczy świat, dr: rysuje, sh: odświeża cienie, post: rozmycie, res: rozdzielczość, ui: przyciski na ekranie
const FULL = { w: 1, st: 1, dr: 1, sh: 1, post: 1, res: 1, ui: 1, gr: 1, ani: 1 };
const PH = [
  [_t('Zwykła gra, stoi'), { w: 0 }],
  [_t('Zwykła gra, chodzi'), {}],
  [_t('Bez cieni'), { sh: 0 }, 1],
  [_t('Bez rozmycia'), { post: 0 }, 2],
  [_t('Bez gęstej trawy'), { gr: 0 }],
  [_t('Bez zwierząt'), { ani: 0 }],
  [_t('Połowa rozdzielczości'), { res: 0.5 }],
  [_t('Bez przycisków'), { ui: 0 }],
  [_t('Tylko świat, bez rysowania'), { dr: 0 }],
  [_t('Tylko rysowanie, świat stoi'), { st: 0, w: 0 }],
  [_t('Pusta pętla, bez gry'), { st: 0, dr: 0, w: 0, ui: 0 }],
];
// gdy tnie każda klatka, przeglądarka zgłasza je wszystkie: zostawiam zdarzenia gry i 40 najdłuższych
const notes = (l) => {
  const slow = new Set(
    l
      .filter((n) => /^long/.test(n[1]))
      .sort((a, b) => parseInt(b[1].split(' ')[1]) - parseInt(a[1].split(' ')[1]))
      .slice(0, 40),
  );
  return l.filter((n) => !/^long/.test(n[1]) || slow.has(n)).sort((a, b) => a[0] - b[0]);
};
const f1 = (v) => v.toFixed(1).replace('.', DOT);

export function pomiar({ $, el, r, step, draw, res, world, open, toast, info, plan, OV }) {
  let L = null, // przebieg testu
    file = '',
    brief = '';
  const gl = r.getContext();
  const P = {
    on: false,
    walk: 0,
    note(t) {
      if (L) L.notes.push([performance.now(), t]);
    },
    // każde wołanie ekranu, także to bez rysowania: sprawdzam, czy karta skończyła poprzednie klatki
    raf(t) {
      L.raf.push(t - L.lr);
      L.lr = t;
      while (L.sy.length && gl.getSyncParameter(L.sy[0][0], gl.SYNC_STATUS) === gl.SIGNALED) {
        const [s, q, a] = L.sy.shift();
        q.gpu = performance.now() - a;
        gl.deleteSync(s);
      }
    },
    frame(t, raw) {
      const now = performance.now(),
        lag = now - t;
      if (now >= L.end) return next();
      const o = L.o,
        q = { p: L.i, t, iv: raw * 1000, lag, st: 0, dr: 0, gpu: -1, f: 0, c: 0, ok: now > L.warm };
      const u0 = OV.ui.n,
        a = performance.now();
      P.walk = o.w ? ((now - L.t0) / 5500) * Math.PI * 2 : 0;
      if (o.st) {
        step(Math.min(0.05, raw));
        q.f = world().did | 0;
      }
      const b = performance.now();
      q.st = b - a;
      if (o.dr) {
        r.info.reset();
        if (OV.shadowDue()) q.f |= 8;
        draw();
        q.c = r.info.render.calls;
        q.dr = performance.now() - b;
        if (OV.ui.n !== u0) q.f |= 32;
        if (L.sy.length < 12) {
          const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          if (s) L.sy.push([s, q, performance.now()]);
        }
        const n = r.info.programs.length;
        if (n !== L.pg) {
          if (L.pg) P.note(`nowe programy karty: ${L.pg} → ${n}`);
          L.pg = n;
          q.f |= 16;
        }
      }
      L.F.push(q);
    },
    start() {
      if (P.on) return;
      askGpu();
      open(null);
      const W = world();
      if (W.build) W.setBuild(false);
      L = {
        F: [],
        notes: [],
        raf: [],
        sum: [],
        sy: [],
        lr: performance.now(),
        i: -1,
        t0: performance.now(),
        pg: 0,
        lvl: info().lvl,
        hid: 0,
      };
      L.list = PH.filter((p) => !p[2] || (p[2] === 2 ? info().post : info().hq));
      r.info.autoReset = false;
      for (const type of ['long-animation-frame', 'longtask'])
        try {
          const ob = new PerformanceObserver((l) => {
            for (const e of l.getEntries())
              if (L)
                L.notes.push([
                  e.startTime,
                  `${type} ${Math.round(e.duration)} ms ${(e.scripts || [])
                    .map((s) => `${s.invoker || s.name}:${s.sourceFunctionName || ''} ${Math.round(s.duration)} ms`)
                    .join(', ')}`,
                ]);
          });
          ob.observe({ type });
          (L.ob ||= []).push(ob);
        } catch (e) {
          /* przeglądarka tego nie ma */
        }
      $('pmO').hidden = false;
      P.on = true;
      next();
    },
    stop(t) {
      if (!P.on) return;
      clean();
      L = null;
      toast(t || _t('Test przerwany.'));
    },
    async share() {
      const f = new File([file], name(), { type: 'text/plain' });
      try {
        if (navigator.canShare && navigator.canShare({ files: [f] })) return await navigator.share({ files: [f], title: 'Test Farmalot' });
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
      P.save();
    },
    save() {
      const a = document.createElement('a'),
        u = URL.createObjectURL(new Blob([file], { type: 'text/plain' }));
      a.href = u;
      a.download = name();
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 20000);
      toast(_t('Zapisuję plik w Pobranych.'));
    },
    async copy() {
      try {
        await navigator.clipboard.writeText(brief);
        toast(_t('Skopiowane.'));
      } catch (e) {
        toast(_t('Przeglądarka nie pozwoliła skopiować. Zapisz plik.'));
      }
    },
  };
  let stamp = '';
  const name = () => `farmalot-test-${stamp}.txt`;
  document.addEventListener('visibilitychange', () => document.hidden && P.on && P.stop(_t('Test przerwany, bo gra zeszła z ekranu.')));

  function set(o) {
    OV.sh = o.sh;
    OV.gr = o.gr;
    OV.post = o.post;
    if (world().herd) world().herd.off = !o.ani;
    res(o.res);
    document.body.classList.toggle('noui', !o.ui);
  }
  function next() {
    L.i++;
    const now = performance.now(),
      p = L.list[L.i];
    if (!p) return finish();
    L.o = { ...FULL, ...p[1] };
    set(L.o);
    L.warm = now + WARM * 1000;
    L.end = L.warm + SEC * 1000;
    P.note(`etap ${L.i + 1}: ${p[0]}`);
    $('pmS').textContent = _t`Test ${L.i + 1} z ${L.list.length}: ${p[0]}. Nie dotykaj ekranu.`;
  }
  function clean() {
    P.on = false;
    P.walk = 0;
    set(FULL);
    r.info.autoReset = true;
    for (const o of L.ob || []) o.disconnect();
    for (const [s] of L.sy) gl.deleteSync(s);
    $('pmO').hidden = true;
  }
  function finish() {
    const S = plan(),
      I = info();
    clean();
    const out = L.list.map(([n], i) => {
      const F = L.F.filter((q) => q.p === i && q.ok),
        k = Math.max(1, F.length),
        av = (g) => F.reduce((s, q) => s + g(q), 0) / k,
        late = F.filter((q) => q.iv > S * 1.3),
        own = late.filter((q) => q.lag + q.st + q.dr > S * 0.8),
        G = F.filter((q) => q.gpu >= 0),
        // odstępy między przycinkami: stały rytm zdradza zegar albo sprzątanie pamięci
        gap = late.slice(1).map((q, j) => (q.t - late[j].t) / 1000);
      return {
        n,
        k: F.length,
        fps:
          1000 /
          Math.max(
            1,
            av((q) => q.iv),
          ),
        late: late.length,
        own: own.length,
        max: Math.max(0, ...F.map((q) => q.iv)),
        work: av((q) => q.st + q.dr),
        wmax: Math.max(0, ...F.map((q) => q.st + q.dr)),
        gpu: G.length ? G.reduce((s, q) => s + q.gpu, 0) / G.length : -1,
        gap: gap.length ? gap.sort((a, b) => a - b)[gap.length >> 1] : 0,
      };
    });
    stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    const base = out[1],
      row = (o) =>
        `${o.n}: ${f1(o.fps)} kl./s, spóźnionych ${o.late} z ${o.k}, najdłuższa ${Math.round(o.max)} ms, praca śr. ${f1(o.work)} i maks. ${f1(o.wmax)} ms` +
        (o.gpu >= 0 ? `, karta ok. ${f1(o.gpu)} ms` : ''),
      head = [`Farmalot ${I.ver}, ${I.text}`, `Plan klatki ${f1(S)} ms, ekran ${Math.round(1000 / I.per)} Hz`, I.world, I.phone];
    brief = [...head, '', ...out.map(row)].join('\n');
    const t0 = L.F[0].t,
      T = (t) => ((t - t0) / 1000).toFixed(3);
    file = [
      brief,
      '',
      'SZCZEGÓŁY ETAPÓW (spóźnione przez pracę gry, typowy odstęp między przycinkami w s)',
      ...out.map((o) => `${o.n}: ${o.own}, ${f1(o.gap)}`),
      '',
      'ZDARZENIA (sekunda; co)',
      ...notes(L.notes).map((n) => `${T(n[0])}; ${n[1]}`),
      '',
      'WOŁANIA EKRANU (ms: ile razy)',
      Object.entries(
        L.raf.reduce((o, v) => {
          const k = Math.round(v);
          o[k] = (o[k] || 0) + 1;
          return o;
        }, {}),
      )
        .map((e) => e.join(':'))
        .join(' '),
      '',
      'KLATKI (etap;sekunda;odstęp;opóźnienie;świat;rysowanie;karta;flagi;rysowań) flagi: 1 i 2 kratki, 4 uprawy, 8 cienie, 16 nowy program, 32 zmiana na przyciskach',
      ...L.F.filter((q) => q.p < 2) // reszta etapów jest w podsumowaniu, a plik ma się dać wkleić
        .slice(0, 400)
        .map((q) => [q.p + 1, T(q.t), ...[q.iv, q.lag, q.st, q.dr, q.gpu].map((v) => v.toFixed(1)), q.f, q.c].join(';')),
    ].join('\n');
    L = null;
    const best = out.slice(2).filter((o) => o.late < base.late * 0.35),
      empty = out.at(-1);
    let say;
    if (base.late < 5) say = _t('W czasie testu prawie nie było przycinek.');
    else if (empty.late > base.late * 0.5) say = _t('Klatki giną nawet w pustej pętli, bez gry. To wskazuje na telefon albo przeglądarkę.');
    else if (best.length) say = _t('Przycinki prawie znikają w etapach: ') + best.map((o) => o.n.toLowerCase()).join('; ') + '.';
    else say = _t('Żaden pojedynczy element nie usuwa przycinek. Potrzebny będzie zapisany plik.');
    $('pmL').replaceChildren(
      el('p', '', say),
      ...out.map((o) => {
        const e = el('div', 'fact');
        e.append(el('span', '', o.n), el('b', '', _t`${f1(o.fps)} kl./s, spóźnionych ${o.late}`));
        return e;
      }),
      el(
        'p',
        'mut',
        _t('Zapisz plik i wyślij go w rozmowie. Są w nim czasy klatek oraz model telefonu i przeglądarka, nic więcej o tobie.'),
      ),
    );
    open('pom');
  }
  return P;
}
