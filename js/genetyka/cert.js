// Metryki zwierząt. Numer to skrót (SHA-256) danych urodzenia: gatunek, geny, płeć, chwila urodzenia, numery rodziców i klucz hodowcy.
// Zmiana czegokolwiek zmienia numer, a podpis kluczem hodowcy pokazuje, kto metrykę wystawił.
// Uwaga: bez wspólnego rejestru na serwerze nie da się wykryć dwóch kopii tej samej metryki; tym zajmie się targ.
const E32 = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ',
  enc = new TextEncoder(),
  ok = () => typeof crypto !== 'undefined' && !!crypto.subtle,
  b64 = (b) =>
    btoa(String.fromCharCode(...new Uint8Array(b)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, ''),
  un64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const b32 = (b, n) => {
  let o = '',
    v = 0,
    k = 0;
  for (const x of new Uint8Array(b)) {
    v = ((v << 8) | x) >>> 0;
    k += 8;
    while (k >= 5 && o.length < n) {
      k -= 5;
      o += E32[(v >>> k) & 31];
      v &= (1 << k) - 1;
    }
    if (o.length >= n) break;
  }
  return o;
};
const sha = (t) => crypto.subtle.digest('SHA-256', enc.encode(t)),
  ALG = { name: 'ECDSA', namedCurve: 'P-256' },
  SIG = { name: 'ECDSA', hash: 'SHA-256' };
const db = () =>
  new Promise((y, n) => {
    const r = indexedDB.open('farmalot', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('k');
    r.onsuccess = () => y(r.result);
    r.onerror = () => n(r.error);
  });
const get = async () => {
    const d = await db();
    return new Promise((y, n) => {
      const r = d.transaction('k').objectStore('k').get('hodowca');
      r.onsuccess = () => y(r.result);
      r.onerror = () => n(r.error);
    });
  },
  set = async (v) => {
    const d = await db();
    return new Promise((y, n) => {
      const t = d.transaction('k', 'readwrite');
      t.objectStore('k').put(v, 'hodowca');
      t.oncomplete = () => y();
      t.onerror = () => n(t.error);
    });
  };
let me = null; // para kluczy hodowcy; klucz prywatny jest niewyciągalny i nie opuszcza przeglądarki
export function breeder() {
  return (me ||= (async () => {
    if (!ok()) return null;
    let k = null;
    try {
      k = await get();
    } catch (e) {
      /* brak bazy */
    }
    if (!k) {
      const p = await crypto.subtle.generateKey(ALG, false, ['sign', 'verify']),
        j = await crypto.subtle.exportKey('jwk', p.publicKey);
      k = { priv: p.privateKey, x: j.x, y: j.y };
      try {
        await set(k);
      } catch (e) {
        /* tylko na tę sesję */
      }
    }
    k.id = b32(await sha(k.x + '.' + k.y), 8);
    return k;
  })().catch(() => null));
}
export async function issue({ k, d, sx, born, m, p }) {
  const b = await breeder();
  if (!b) {
    let u = '';
    for (let i = 0; i < 12; i++) u += E32[(Math.random() * 32) | 0];
    return { u: 'X' + u.slice(1), c: null };
  }
  const t = JSON.stringify([1, k, d, sx, born, m || '', p || '', b.id]),
    u = b32(await sha(t), 12),
    s = b64(await crypto.subtle.sign(SIG, b.priv, enc.encode(t)));
  return { u, c: [t, s, b.x, b.y] };
}
export async function check(a, c) {
  // 1 metryka zgadza się ze zwierzęciem i podpisem, 0 brak metryki, -1 coś zostało zmienione
  if (!c || !ok()) return 0;
  try {
    const [t, s, x, y] = c,
      v = JSON.parse(t);
    if (b32(await sha(t), 12) !== a.u || v[1] !== a.k || v[2] !== a.d || v[3] !== a.sx || b32(await sha(x + '.' + y), 8) !== v[7])
      return -1;
    const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x, y, ext: true }, ALG, true, ['verify']);
    return (await crypto.subtle.verify(SIG, key, un64(s), enc.encode(t))) ? 1 : -1;
  } catch (e) {
    return -1;
  }
}
export const nice = (u) => (u ? 'FA-' + u.match(/.{1,4}/g).join('-') : '');
