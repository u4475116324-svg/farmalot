// Czy przeglądarka naprawdę używa karty graficznej. Bez niej obraz maluje procesor i nawet mocny komputer ma kilkanaście klatek.
import { _t } from '../jezyk/t.js';
const probe = (o) => {
  const g = document.createElement('canvas').getContext('webgl2', o);
  if (!g) return null;
  const e = g.getExtension('WEBGL_debug_renderer_info'),
    n = String(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER));
  g.getExtension('WEBGL_lose_context')?.loseContext();
  return n;
};
export const SOFT = (() => {
  if (typeof window !== 'undefined' && window.__manual && window.__soft === undefined) return false; // testy
  try {
    // przeglądarka odmawia takiego płótna, gdy miałaby malować je procesorem
    const n = probe({ failIfMajorPerformanceCaveat: true });
    if (n === null) return probe({}) !== null;
    return /swiftshader|llvmpipe|softpipe|basic render|software/i.test(n);
  } catch (e) {
    return false;
  }
})();
// przedrostek adresów z ustawieniami, np. brave://settings
export const browser = () => {
  const u = navigator.userAgent;
  if (/Android|iPhone|iPad|Firefox/.test(u) || !/Chrome\//.test(u)) return '';
  return navigator.brave ? 'brave' : /Edg\//.test(u) ? 'edge' : /OPR\//.test(u) ? 'opera' : 'chrome';
};
let name = 'nie wiadomo';
export const gpuName = () => name;
export const askGpu = async () => {
  try {
    if (!navigator.gpu) return (name = 'brak');
    const a = await navigator.gpu.requestAdapter();
    const i = a && (a.info || {});
    name = a
      ? [i.vendor, i.architecture, i.device, i.description, i.isFallbackAdapter || a.isFallbackAdapter ? 'zastępcza' : '']
          .filter(Boolean)
          .join(' ') || 'jest'
      : 'brak karty';
  } catch (e) {
    name = 'błąd';
  }
};
