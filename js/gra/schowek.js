// Schowek: jedyne miejsce, które zapisuje i czyta wyspy w przeglądarce.
// Pilnuje trzech rzeczy: zapisuje tylko karta, w której wyspę otwarto ostatnio; każdy zapis ma numer i drugą kopię,
// więc nieaktualna karta nic nie skasuje; a starsze stany zostają na liście kopii do przywrócenia.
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
export const status = { fail: null, at: 0 }; // main.js podpina komunikat o nieudanym zapisie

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
  s.rev = top = Math.max(top, rev(s)) + 1;
  const t = JSON.stringify(s);
  try {
    localStorage.setItem(k, t);
    localStorage.setItem(COPY(k), t);
  } catch (e) {
    status.fail && status.fail();
    return false;
  }
  keep(k, t, s.rev);
  if (Date.now() - (last[k] || 0) > EVERY) backup(k, t, 'w trakcie gry');
  return true;
}
/* ---------- pewny zapis ----------
   localStorage trafia na dysk z opóźnieniem, po dłuższej grze nawet kilkuminutowym. Gdy telefon ubije wtedy przeglądarkę,
   wraca stary stan. Dlatego każdy zapis idzie też do IndexedDB z trybem strict, który od razu ląduje na dysku. */
function keep(k, t, n) {
  open()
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
  const fixed = [],
    work = (async () => {
      const d = await open(),
        l = await ask(d.transaction('teraz').objectStore('teraz').getAll());
      for (const e of l) {
        const now = Math.max(rev(parse(get(e.k))), rev(parse(get(COPY(e.k)))));
        if (!parse(e.t) || e.rev <= now) continue;
        localStorage.setItem(e.k, e.t);
        localStorage.setItem(COPY(e.k), e.t);
        fixed.push(e.k);
      }
    })().catch(() => {});
  await Promise.race([work, new Promise((r) => setTimeout(r, 2500))]);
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
  if (useB && A && a !== b) backup(k, a, 'z innej karty');
  if (useB)
    try {
      localStorage.setItem(k, b);
    } catch (e) {
      /* nic */
    }
  return s;
}
export function drop(k) {
  const t = get(COPY(k)) || get(k);
  if (parse(t)) backup(k, t, 'przed usunięciem');
  try {
    for (const q of [k, COPY(k), OWNER(k)]) localStorage.removeItem(q);
  } catch (e) {
    /* nic */
  }
  open()
    .then((d) => d.transaction('teraz', 'readwrite', { durability: 'strict' }).objectStore('teraz').delete(k))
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
export async function backup(k, t, why) {
  last[k] = Date.now();
  try {
    const s = parse(t);
    if (!s) return;
    const d = await open(),
      S = () => d.transaction('kopie', 'readwrite').objectStore('kopie'),
      old = await ask(S().index('k').getAll(k));
    if (old.length && old.at(-1).t === t) return;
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
      }),
    );
    for (const q of old.slice(0, Math.max(0, old.length + 1 - KEEP))) S().delete(q.id);
  } catch (e) {
    /* kopie to dodatek, gra działa bez nich */
  }
}
export async function copies(k) {
  try {
    const d = await open();
    return (await ask(d.transaction('kopie').objectStore('kopie').index('k').getAll(k))).reverse();
  } catch (e) {
    return [];
  }
}
