// Język gry. Teksty w kodzie są po polsku i same są kluczem: _t('Zaoraj') albo _t`masz ${n}`.
// Po angielsku szuka tłumaczenia w en.js; czego tam nie ma, zostaje po polsku. Zmiana języka wczytuje stronę od nowa.
const KEY = 'farmalot-jezyk';
const pick = () => {
  if (typeof window !== 'undefined' && window.__manual && !window.__lang) return 'pl'; // testy
  let v = (typeof window !== 'undefined' && window.__lang) || '';
  try {
    v ||= localStorage.getItem(KEY) || '';
  } catch (e) {
    /* brak dostępu do pamięci */
  }
  if (v === 'pl' || v === 'en') return v;
  // pierwszy znany język z listy przeglądarki; dla reszty świata angielski
  for (const l of navigator.languages || [navigator.language || '']) {
    if (/^pl\b/i.test(l)) return 'pl';
    if (/^en\b/i.test(l)) return 'en';
  }
  return 'en';
};
export const lang = pick();
export const EN = lang === 'en';
const D = EN ? (await import('./en.js')).default : null;
export const DOT = EN ? '.' : ','; // znak dziesiętny
export const LOC = EN ? 'en-GB' : 'pl-PL';
export const setLang = (l) => {
  try {
    l ? localStorage.setItem(KEY, l) : localStorage.removeItem(KEY);
  } catch (e) {
    /* nic */
  }
  location.reload();
};
const keys = new WeakMap();
const keyOf = (s) => {
  let k = keys.get(s);
  if (k === undefined) {
    k = s[0];
    for (let i = 1; i < s.length; i++) k += `{${i - 1}}` + s[i];
    keys.set(s, k);
  }
  return k;
};
const fill = (p, v) => p.replace(/\{(\d+)\}/g, (_, i) => v[i]);
// gospodarz wysyła gościom klucz zamiast gotowego zdania, żeby każdy przeczytał je w swoim języku
export const sent = { on: false, m: new Map() };
const note = (o, k, v) => {
  if (sent.m.size > 600) sent.m.clear();
  sent.m.set(o, [k, ...v]);
  return o;
};
export function _t(s, ...v) {
  let o;
  if (typeof s === 'string') o = D ? (D[s] ?? s) : s;
  else {
    const k = keyOf(s);
    o = fill(D ? (D[k] ?? k) : k, v);
    s = k;
  }
  return sent.on ? note(o, s, v) : o;
}
// nazwy rzeczy powstają raz, przy starcie, więc nie ma ich w spisie: po angielsku odszukuję polski klucz od tyłu
const cap = (x) => x[0].toUpperCase() + x.slice(1);
let REV = null;
const back = (x) => {
  if (!D || !x) return x;
  if (!REV) {
    REV = new Map();
    for (const k in D) if (!k.includes('{')) REV.set(D[k], k);
  }
  return REV.get(x) ?? REV.get(cap(x))?.toLowerCase() ?? x;
};
const look = (x) => (D && x ? (D[x] ?? D[cap(x)]?.toLowerCase() ?? x) : x);
export const pack = (x, in1) => {
  if (typeof x !== 'string') return x;
  const e = sent.m.get(x);
  if (e) return { t: e.map((q, i) => (i ? pack(typeof q === 'number' ? q : String(q), 1) : q)) };
  return in1 === 1 ? { t: [back(x)] } : x;
};
export const unpack = (x) => {
  if (!x || typeof x !== 'object' || !Array.isArray(x.t)) return x;
  const [k, ...v] = x.t;
  return fill(look(String(k)), v.map(unpack));
};

// napisy wpisane na stałe w index.html
export function page() {
  document.documentElement.lang = lang;
  if (!D) return;
  document.title = 'Farmalot';
  const h = document.getElementById('meH');
  if (h) h.textContent = h.textContent.replace('prototyp ', 'prototype ');
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT),
    l = [];
  while (w.nextNode()) l.push(w.currentNode);
  for (const n of l) {
    const s = n.data.trim();
    if (s && D[s] && !/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) n.data = n.data.replace(s, D[s]);
  }
  for (const a of ['placeholder', 'aria-label', 'title', 'alt'])
    for (const e of document.querySelectorAll(`[${a}]`)) if (D[e.getAttribute(a)]) e.setAttribute(a, D[e.getAttribute(a)]);
}
