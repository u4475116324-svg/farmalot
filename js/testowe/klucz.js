// TYLKO DO TESTÓW. Klucz daje nieskończone monety w jednej wersji gry. W repo leży wyłącznie skrót klucza (SHA-256).
// Skrót ustawia narzedzia/wydanie.py. Wydanie komercyjne (--komercyjne) zostawia go pustego: wtedy okno klucza w ogóle się nie pokazuje.
export const SKROT = 'c7242dc5c747c1c4835fd2d2f8769cc9b37cd74263fc1c69f31cbd5c265a3c48';
export const MOZNA = SKROT.length === 64;
const LS = 'farmalot-klucz',
  DUZO = 1e6;
const norm = (k) =>
  String(k || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
const read = () => {
  try {
    return localStorage.getItem(LS) || '';
  } catch (e) {
    return '';
  }
};
const write = (k) => {
  try {
    if (k) localStorage.setItem(LS, k);
    else localStorage.removeItem(LS);
  } catch (e) {
    /* brak pamięci */
  }
};
let on = false;
export const dziala = () => on;
export async function odblokuj(k) {
  if (!MOZNA || typeof crypto === 'undefined' || !crypto.subtle) return false;
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(norm(k))),
    h = [...new Uint8Array(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
  on = h === SKROT;
  if (on) write(norm(k));
  return on;
}
export async function wznow() {
  const k = read();
  if (k && !(await odblokuj(k))) write('');
} // klucz ze starej wersji sam znika
// budowa od razu: razem z kluczem, bez materiałów i pracy
const LF = 'farmalot-odrazu';
let quick = (() => {
  try {
    return localStorage.getItem(LF) === '1';
  } catch (e) {
    return false;
  }
})();
export const odRazu = () => on && quick;
export function przelacz() {
  quick = !quick;
  try {
    localStorage.setItem(LF, quick ? '1' : '');
  } catch (e) {
    /* nic */
  }
  return quick;
}
export function wylacz() {
  on = false;
  write('');
}
export function monety(W) {
  // prawdziwy stan konta czeka w s.tk i wraca po wyłączeniu klucza albo w nowej wersji
  if (!W.auth) return;
  if (on) {
    W.s.tk ||= { c: W.s.coins };
    if (W.s.coins !== DUZO) {
      W.s.coins = DUZO;
      W.tx('s');
    }
  } else if (W.s.tk) {
    W.s.coins = W.s.tk.c;
    delete W.s.tk;
    W.tx('s');
  }
}
