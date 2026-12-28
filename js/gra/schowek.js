// Schowek: jedyne miejsce, które zapisuje i czyta wyspy w przeglądarce.
// Pilnuje trzech rzeczy: zapisuje tylko karta, w której wyspę otwarto ostatnio; każdy zapis ma numer i drugą kopię,
// więc nieaktualna karta nic nie skasuje; a starsze stany zostają na liście kopii do przywrócenia.
import { _t } from '../jezyk/t.js';
const TAB = Math.random().toString(36).slice(2),
  OWNER = (k) => k + '-karta',
  COPY = (k) => k + '-kopia',
  KEEP = 20, // tyle kopii na wyspę
  EVERY = 600000; // kopia najwyżej co 10 minut

const get = (k) => {
  try {
    return localStorage.getItem(k);
  } catch (e) {
    return null;
  }
};
const parse = (t) => {
  try {
    const s = JSON.parse(t);
    return s && s.v === 3 ? s : null;
  } catch (e) {
    return null;
  }
};
const rev = (s) => (s && Number.isFinite(s.rev) ? s.rev : 0);
let top = 0, // najwyższy znany numer zapisu
  last = {}, // kiedy była ostatnia kopia
  mine = null;
export const status = { fail: null, late: null, back: null, at: 0 }; // main.js podpina komunikaty: nieudany zapis, spóźnione odzyskanie, przywrócone budynki

/* ---------- dziennik: krótka historia zapisów, żeby dało się ustalić, co i kiedy zginęło ---------- */
const LOG = 'farmalot-dziennik';
export const journal = () => {
  try {
    return JSON.parse(get(LOG)) || [];
  } catch (e) {
    return [];
  }
};
export function note(t) {
  const l = journal(),
    d = new Date();
  l.push(`${d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'numeric' })} ${d.toTimeString().slice(0, 8)} ${t}`);
  try {
    localStorage.setItem(LOG, JSON.stringify(l.slice(-60)));
  } catch (e) {
    /* nic */
  }
}
const houses = (s) => (s && s.bld ? s.bld.filter((b) => b.s >= 4) : []),
  names = (l) => l.map((b) => `${b.t} ${b.x},${b.z}`).join('; ') || 'brak';

/* ---------- strażnik budynków ----------
   Zburzone budynki są na liście s.rz. Jeśli więc jakiś był w zapisie, a teraz go nie ma i nikt go nie zburzył, to jest to błąd:
   budynek wraca, a dziennik notuje, kiedy zniknął. Lista leży w tej samej pewnej bazie co zapis. */
const guard = {}, // wyspa -> lista gotowych budynków
  at = (b) => `${b.t},${b.x},${b.z}`,
  slim = (b) => ({
    t: b.t,
    x: b.x,
    z: b.z,
    r: b.r,
    s: 4,
    w: 0,
    m: {},
    ...(b.lv ? { lv: b.lv } : {}),
    ...(b.du !== undefined ? { du: b.du } : {}),
  });
let ctx = null; // zapis.js podaje opis sytuacji w grze do dziennika
export const tell = (f) => (ctx = f);
export function mend(k, s, live) {
  // dopisuje do stanu s brakujące budynki; zwraca te, które przywrócił
  const l = guard[k];
  if (!l || !l.length || !Array.isArray(s.bld)) return [];
  const have = new Set(houses(s).map(at)),
    gone = new Set((s.rz || []).map((q) => q.join())),
    miss = l.filter((b) => !have.has(at(b)) && !gone.has(at(b)));
  if (!miss.length) return [];
  const out = [];
  for (const b of miss) {
    // w tym samym miejscu może stać plac budowy z tego budynku albo coś nowego
    s.bld = s.bld.filter((q) => q.s >= 4 || Math.abs(q.x - b.x) > 1 || Math.abs(q.z - b.z) > 1);
    if (s.bld.some((q) => Math.abs(q.x - b.x) < 3 && Math.abs(q.z - b.z) < 3)) continue;
    const n = { ...slim(b), i: (s.nid = Math.max(s.nid | 0, 10) + 1) };
    s.nid++;
    s.bld.push(n);
    out.push(n);
  }
  if (out.length) {
    let q = '';
    try {
      q = live && ctx ? ctx(out) : '';
    } catch (e) {
      q = e.message;
    }
    note(`${live ? 'BRAK W GRZE' : 'BRAK W ZAPISIE'} nr ${rev(s)}: ${names(out)}. Przywrócone. ${q}`);
  }
  return out;
}
export const forget = (k) => {
  guard[k] = [];
};
function watch(k, s) {
  const l = houses(s).map(slim),
    t = JSON.stringify(l.map((b) => [at(b), b.lv || 1]));
  if (guard[k] && guard[k].key === t) return;
  guard[k] = l;
  guard[k].key = t;
  note(`zapis nr ${rev(s)}, budynki: ${names(l)}`);
  safe
    .then(open)
    .then((d) =>
      d
        .transaction('teraz', 'readwrite', { durability: 'strict' })
        .objectStore('teraz')
        .put({ k: k + '#domy', l }),
    )
    .catch(() => {});
}
let safeOk,
  safe = new Promise((r) => (safeOk = r)); // do pewnej bazy piszę dopiero, gdy wiadomo, co w niej jest

/* ---------- kto może zapisywać ---------- */
export const claim = (k) => {
  mine = k;
  try {
    localStorage.setItem(OWNER(k), TAB);
  } catch (e) {
    /* brak dostępu */
  }
};
export const stale = (k = mine) => {
  const o = k && get(OWNER(k));
  return !!o && o !== TAB;
};

/* ---------- zapis i odczyt ---------- */
export function write(k, s) {
  if (stale(k)) return false;
  const lost = mend(k, s, 1);
  s.rev = top = Math.max(top, rev(s)) + 1;
  const t = JSON.stringify(s);
  try {
    localStorage.setItem(k, t);
    localStorage.setItem(COPY(k), t);
  } catch (e) {
    note(`zapis nieudany: ${e.name || e}`);
    status.fail && status.fail();
    return false;
  }
  watch(k, s);
  if (lost.length && status.back) status.back(k, lost);
  keep(k, t, s.rev);
  if (Date.now() - (last[k] || 0) > EVERY) backup(k, t, _t('w trakcie gry'));
  return true;
}
/* ---------- pewny zapis ----------
   localStorage trafia na dysk z opóźnieniem, po dłuższej grze nawet kilkuminutowym. Gdy telefon ubije wtedy przeglądarkę,
   wraca stary stan. Dlatego każdy zapis idzie też do IndexedDB z trybem strict, który od razu ląduje na dysku. */
function keep(k, t, n) {
  safe
    .then(open)
    .then((d) => {
      const x = d.transaction('teraz', 'readwrite', { durability: 'strict' });
      x.objectStore('teraz').put({ k, t, rev: n, at: Date.now() });
      x.commit && x.commit();
      x.oncomplete = () => (status.at = Date.now());
    })
    .catch(() => {});
}
// Przed startem gry: jeśli w pewnym zapisie jest nowszy stan niż w localStorage, przywraca go. Zwraca listę naprawionych wysp.
export async function heal() {
  const fixed = [];
  let late = false;
  const work = (async () => {
    const d = await open(),
      l = await ask(d.transaction('teraz').objectStore('teraz').getAll());
    for (const e of l) {
      if (String(e.k).endsWith('#domy')) {
        guard[e.k.slice(0, -5)] ||= e.l || []; // spóźniona odpowiedź nie nadpisuje listy z trwającej gry
        continue;
      }
      const now = Math.max(rev(parse(get(e.k))), rev(parse(get(COPY(e.k)))));
      if (!parse(e.t) || e.rev <= now) continue;
      note(`pamięć przeglądarki cofnęła się: był zapis nr ${now}, wraca nr ${e.rev}`);
      localStorage.setItem(e.k, e.t);
      localStorage.setItem(COPY(e.k), e.t);
      fixed.push(e.k);
    }
  })()
    .catch((e) => note(`pewna baza nie odpowiada: ${e && e.name}`))
    .then(() => {
      // telefon odpowiedział za późno, gra już ruszyła ze starszego stanu: trzeba wczytać ją od nowa
      if (late && fixed.length && status.late) return status.late();
      safeOk();
    });
  await Promise.race([work, new Promise((r) => setTimeout(r, 7000))]);
  late = true;
  return fixed;
}
export function read(k) {
  const a = get(k),
    b = get(COPY(k)),
    A = parse(a),
    B = parse(b);
  if (!A && !B) return null;
  // karta ze starszą wersją gry mogła nadpisać główny zapis: wygrywa wyższy numer, a drugi stan ląduje w kopiach
  const useB = !!B && (!A || rev(B) > rev(A)),
    s = useB ? B : A;
  top = Math.max(top, rev(A), rev(B));
  if (useB && A && a !== b) backup(k, a, _t('z innej karty'));
  if (useB)
    try {
      localStorage.setItem(k, b);
    } catch (e) {
      /* nic */
    }
  return s;
}
export function drop(k) {
  forget(k);
  const t = get(COPY(k)) || get(k);
  if (parse(t)) backup(k, t, _t('przed usunięciem'));
  try {
    for (const q of [k, COPY(k), OWNER(k)]) localStorage.removeItem(q);
  } catch (e) {
    /* nic */
  }
  open()
    .then((d) => {
      const o = d.transaction('teraz', 'readwrite', { durability: 'strict' }).objectStore('teraz');
      o.delete(k);
      o.delete(k + '#domy');
    })
    .catch(() => {});
}

/* ---------- kopie zapasowe (IndexedDB) ---------- */
let base = null;
// Strona zamknięta w trakcie zakładania bazy zostawia ją pustą, bez półki na kopie. Wtedy zakładam ją jeszcze raz z wyższym numerem.
const door = (ver) =>
  new Promise((ok, no) => {
    const q = indexedDB.open('farmalot', ver);
    q.onupgradeneeded = () => {
      if (!q.result.objectStoreNames.contains('kopie'))
        q.result.createObjectStore('kopie', { keyPath: 'id', autoIncrement: true }).createIndex('k', 'k');
      if (!q.result.objectStoreNames.contains('teraz')) q.result.createObjectStore('teraz', { keyPath: 'k' });
    };
    q.onsuccess = () => {
      const d = q.result;
      d.onversionchange = () => {
        d.close();
        base = null;
      };
      if (d.objectStoreNames.contains('kopie') && d.objectStoreNames.contains('teraz')) return ok(d);
      d.close();
      door(d.version + 1).then(ok, no);
    };
    q.onerror = () => no(q.error);
  });
const open = () =>
  (base ||= door().catch((e) => {
    base = null;
    throw e;
  }));
const ask = (q) =>
  new Promise((ok, no) => {
    q.onsuccess = () => ok(q.result);
    q.onerror = () => no(q.error);
  });
// hand: kopia zrobiona ręcznie; trzy ostatnie ręczne nie znikają, gdy przybywa automatycznych
export async function backup(k, t, why, hand) {
  last[k] = Date.now();
  try {
    const s = parse(t);
    if (!s) return;
    const d = await open(),
      S = () => d.transaction('kopie', 'readwrite').objectStore('kopie'),
      old = await ask(S().index('k').getAll(k));
    if (old.length && old.at(-1).t === t) {
      // ten sam stan już jest, ale znacznik „przed…” musi zostać: starszych kopii strażnik nie ogląda
      if (BEFORE.test(why) || hand) S().put({ ...old.at(-1), why, ...(hand ? { hand: 1, at: Date.now() } : {}) });
      return;
    }
    await ask(
      S().add({
        k,
        t,
        why,
        at: Date.now(),
        rev: rev(s),
        coins: s.coins | 0,
        ani: (s.ani || []).filter((a) => !a.wild).length,
        bld: (s.bld || []).map((b) => b.t),
        lands: 1 + (s.own || []).length,
        ...(hand ? { hand: 1 } : {}),
      }),
    );
    const mine = new Set(old.filter((q) => q.hand).slice(hand ? -2 : -3));
    for (const q of old.filter((q) => !mine.has(q)).slice(0, Math.max(0, old.length + 1 - KEEP))) S().delete(q.id);
  } catch (e) {
    /* kopie to dodatek, gra działa bez nich */
  }
}
const BEFORE = /^(przed|before) /; // kopie sprzed świadomej zmiany, w obu językach
export async function copies(k) {
  try {
    const d = await open();
    return (await ask(d.transaction('kopie').objectStore('kopie').index('k').getAll(k))).reverse();
  } catch (e) {
    return [];
  }
}

// Pierwszy start po dodaniu strażnika: budynki, które zginęły wcześniej, odzyskuję z kopii. Kopie sprzed świadomego wczytania
// innego stanu albo zaczęcia od nowa się nie liczą.
export async function rescue(k) {
  if (guard[k]) return;
  const m = new Map();
  for (const c of await copies(k)) {
    if (BEFORE.test(c.why)) break;
    for (const b of houses(parse(c.t))) if (!m.has(at(b))) m.set(at(b), slim(b));
  }
  if (guard[k]) return; // w tym czasie gra już ruszyła i ma aktualną listę
  const s = parse(get(k));
  for (const b of houses(s)) m.set(at(b), slim(b));
  guard[k] = [...m.values()];
}
