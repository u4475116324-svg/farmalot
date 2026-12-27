// TYLKO DO TESTÓW. Klucz daje nieskończone monety w jednej wersji gry. W repo leży wyłącznie skrót klucza (SHA-256).
// Skrót ustawia narzedzia/wydanie.py. Wydanie komercyjne (--komercyjne) zostawia go pustego: wtedy okno klucza w ogóle się nie pokazuje.
export const SKROT = '365e5b6a77e4ace77893cbc4e82733d364142503d012e7f71299e4b5cf9ccc6a';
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
