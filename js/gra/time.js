// Zegar świata: pora dnia i pora roku. Jedna liczba (s.tm, sekundy gry) rośnie u gospodarza i idzie do gości, reszta jest z niej policzona.
import { HOURS, mixHour, U, clamp } from '../grafika/engine.js';
import * as THREE from 'three';
import { _t } from '../jezyk/t.js';

// TEMPO zwalnia wszystko, co żyje: dobę, wzrost roślin, jajka, mleko, wełnę, obornik, głód i narodziny. Liczby w danych są dla TEMPO 1 (doba 6 minut).
export const TEMPO = 5,
  DAY = 360 * TEMPO,
  SDAYS = 2,
  YEAR = DAY * SDAYS * 4; // doba: 30 minut, pora roku: 2 doby, rok: 4 godziny
export const SEASONS = [_t('wiosna'), _t('lato'), _t('jesień'), _t('zima')];
const T0 = 8 / 24,
  ramp = (x, a, b) => clamp((x - a) / (b - a));
export function clock(tm = 0) {
  const d = tm / DAY + T0,
    h = (d % 1) * 24,
    day = Math.floor(d),
    y = (((d / SDAYS) % 4) + 4) % 4,
    s = Math.floor(day / SDAYS) % 4;
  return {
    h,
    day,
    s,
    y,
    n: (day % SDAYS) + 1,
    year: Math.floor(day / (SDAYS * 4)) + 1,
    night: h >= 20 || h < 6,
    bed: h >= 19 || h < 6,
    winter: s === 3,
    snow: ramp(y, 2.98, 3.2) * (1 - ramp(y, 3.8, 3.98)),
    text: `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 6) * 10).padStart(2, '0')}`,
  };
}
/* ---------- pogoda ----------
   Wynika z samego zegara, więc gospodarz i goście widzą tę samą chmurę bez wysyłania czegokolwiek.
   Doba dzieli się na sześć okien po 4 godziny; w każdym może zacząć się jeden deszcz albo śnieg. */
const WIN = DAY / 6,
  CH = [0.3, 0.2, 0.4, 0.42], // szansa na opad w oknie: wiosna, lato, jesień, zima
  hash = (i, n) => {
    let t = Math.imul(i * 2 + 7919 * (n + 1), 0x9e3779b1);
    t = Math.imul(t ^ (t >>> 15), 0x85ebca6b);
    return ((t ^ (t >>> 13)) >>> 0) / 4294967296;
  };
// opad zaczynający się w oknie i: [początek, koniec, siła] w sekundach gry
function shower(i) {
  if (i < 4) return null; // na początku gry zawsze słońce
  const k = clock(i * WIN);
  if (hash(i, 0) >= CH[k.s]) return null;
  const a = (i + hash(i, 1) * 0.5) * WIN;
  return [a, a + (0.35 + hash(i, 2) * 0.9) * WIN, 0.45 + hash(i, 3) * 0.55];
}
export function weatherAt(tm) {
  const i = Math.floor(tm / WIN),
    R = WIN * 0.1;
  let r = 0,
    c = 0,
    end = 0;
  for (let j = i - 1; j <= i + 1; j++) {
    const e = shower(j);
    if (!e) continue;
    const f = ramp(tm, e[0], e[0] + R) * (1 - ramp(tm, e[1] - R, e[1])) * e[2];
    if (f > r) {
      r = f;
      end = e[1];
    }
    c = Math.max(c, ramp(tm, e[0] - R * 1.6, e[0]) * (1 - ramp(tm, e[1], e[1] + R * 1.6)) * (0.55 + e[2] * 0.45));
  }
  const cold = clock(tm).snow > 0.25;
  return { rain: cold ? 0 : r, snow: cold ? r : 0, cloud: c, end };
}
// wilgoć ziemi 0..1: deszcz ją moczy, słońce suszy (latem szybciej), topniejący śnieg też moczy. Liczona wstecz z zegara, więc u wszystkich taka sama
const SK = 40;
let skI = NaN,
  skV = 0;
const soakStep = (w, t, d) => {
  const k = clock(t),
    r = weatherAt(t).rain,
    melt = k.y > 3.78 && k.snow < 0.95 ? 0.0022 : 0;
  w += d * (r / 270 + melt);
  return clamp(w * Math.exp(-d * (r > 0.1 ? 0 : (k.night ? 0.6 : 1) / (k.s === 1 ? 330 : k.s === 3 ? 900 : 430))));
};
export function soakAt(tm) {
  const i = Math.floor(tm / SK);
  if (i !== skI) {
    skI = i;
    skV = 0;
    for (let j = i - 60; j < i; j++) if (j >= 0) skV = soakStep(skV, j * SK, SK);
  }
  return soakStep(skV, i * SK, tm - i * SK);
}
export const frostAt = (tm) => clock(tm).snow > 0.3; // zamarznięta ziemia jest twarda
// wiatr od 0 do około 1.3: faluje wolno, w deszczu się wzmaga. Też wynika z zegara, więc u wszystkich jest taki sam
export function windAt(tm, rain = 0) {
  const x = tm / DAY,
    w = 0.52 + 0.3 * Math.sin(x * 17.3 + 1.1) + 0.2 * Math.sin(x * 41.7 + 2.3) + 0.12 * Math.sin(x * 97 + 0.4);
  return clamp(w + 0.35 * rain, 0.04, 1.3);
}
export const windText = (w) =>
  w < 0.25 ? _t('prawie bez wiatru') : w < 0.55 ? _t('słaby wiatr') : w < 0.9 ? _t('dobry wiatr') : _t('silny wiatr');
// ile daje panel: zależy od wysokości słońca, chmur i pory roku
export const sunPower = (k, wx) =>
  k.h < 5.5 || k.h > 20 ? 0 : Math.sin(((k.h - 5.5) / 14.5) * Math.PI) ** 0.7 * (1 - 0.75 * wx.cloud) * (1 - 0.45 * k.snow);
const godz = (n) => (n < 1.5 ? _t('godzinę') : Math.round(n) < 5 ? Math.round(n) + _t(' godziny') : Math.round(n) + _t(' godzin'));
export function forecast(tm) {
  // jedno zdanie: co pada teraz albo kiedy zacznie
  const w = weatherAt(tm),
    H = DAY / 24;
  if (w.rain > 0.05 || w.snow > 0.05) return _t`${w.rain ? _t('Pada deszcz') : _t('Pada śnieg')}, jeszcze około ${godz((w.end - tm) / H)}.`;
  for (let j = Math.floor(tm / WIN); j < tm / WIN + 5; j++) {
    const e = shower(j);
    if (e && e[0] > tm) return _t`Za około ${godz((e[0] - tm) / H)} ${clock(e[0]).snow > 0.25 ? _t('śnieg') : _t('deszcz')}.`;
  }
  return _t('Najbliższa doba bez opadów.');
}
// chmury przygaszają słońce i szarzą niebo
export function gloom(H, c) {
  if (c < 0.02) return H;
  const g = C('#8f9aa6').multiplyScalar(Math.max(0.25, Math.min(1, H.si / 2.6)));
  return {
    ...H,
    sun: H.sun.clone().lerp(C('#c3ccd6'), c * 0.6),
    si: H.si * (1 - 0.52 * c),
    sky: H.sky.clone().lerp(g, c * 0.4),
    hi: H.hi * (1 - 0.1 * c),
    deep: H.deep.clone().lerp(g, c * 0.28),
    shal: H.shal.clone().lerp(g, c * 0.4),
  };
}
// co pora roku robi z trawą, plonami i zwierzętami
export const GROW = [1, 1.15, 0.7, 0],
  BIRTH = [1.35, 1.1, 0.9, 0.7];
export const SAY = [
  _t('Nadeszła wiosna. Trawa odrasta: wypuść zwierzęta, nakarmią się same i chętniej się rozmnażają.'),
  _t('Nadeszło lato. Plony rosną najszybciej: zrób zapas siana na zimę.'),
  _t('Nadeszła jesień. Trawa słabnie z dnia na dzień, więc szykuj siano. Potem będzie zima.'),
  _t('Nadeszła zima. Pod śniegiem nie ma trawy, więc zwierzęta potrzebują karmy, a grządki rosną tylko w szklarni.'),
];
const C = (h) => new THREE.Color(h),
  DAWN = {
    ...HOURS.dusk,
    name: _t('świt'),
    az: 0.1,
    el: 0.5,
    sun: C('#ffc890'),
    si: 2.4,
    sky: C('#d9d6f2'),
    gnd: C('#9a8a86'),
    deep: C('#2f6a93'),
    shal: C('#d9b7a4'),
    glow: 1.1,
    lamp: 5,
    bloom: 0.2,
  };
const KEY = [
    [0, HOURS.night],
    [4.6, HOURS.night],
    [6, DAWN],
    [7.4, HOURS.day],
    [17.4, HOURS.day],
    [19.2, HOURS.dusk],
    [20.8, HOURS.night],
    [24, HOURS.night],
  ],
  cold = C('#dfe9ff'),
  wood = C('#ffe2b8');
// skąd świeci słońce, a nocą księżyc: [kierunek, wysokość]; wędruje bez przerwy i bez skoków przez całą dobę
export function sunPath(k, day) {
  const h = day ? 12 : k.h,
    up = h > 5.3 && h < 20.3,
    u = up ? (h - 5.3) / 15 : ((h < 12 ? h + 24 : h) - 20.3) / 9;
  return up ? [1.1 * u, 0.42 + 0.53 * Math.sin(u * Math.PI)] : [0.55 + 0.55 * Math.cos(u * Math.PI), 0.42 + 0.38 * Math.sin(u * Math.PI)];
}
export function light(k, day) {
  // światło na daną godzinę; day: zawsze dzień
  const h = day ? 12 : k.h;
  let i = 0;
  while (i < KEY.length - 2 && h >= KEY[i + 1][0]) i++;
  const [a, A] = KEY[i],
    [b, B] = KEY[i + 1],
    t = (h - a) / (b - a),
    H = A === B ? { ...A } : mixHour(A, B, t * t * (3 - 2 * t)),
    au = autumn(k.y);
  H.sun = H.sun
    .clone()
    .lerp(cold, k.snow * 0.55)
    .lerp(wood, au * 0.4);
  H.si *= 1 - 0.16 * k.snow;
  H.hi *= 1 - 0.1 * k.snow;
  return H;
}
const autumn = (y) => ramp(y, 1.8, 2.5) * (1 - ramp(y, 2.95, 3.15));
export function paint(k, wet = 0) {
  U.season.value.set(autumn(k.y), k.snow, ramp(k.y, 2.8, 3.1) * (1 - ramp(k.y, 3.85, 4)), wet);
}
export const smoothKey = (k, day, w) =>
  w.cloud.toFixed(1) +
  '/' +
  w.rain.toFixed(1) +
  (day ? 'd' : k.h > 7.4 && k.h < 17.4 ? 'D' : k.h > 20.8 || k.h < 4.6 ? 'N' : k.h.toFixed(2)) +
  k.snow.toFixed(2) +
  autumn(k.y).toFixed(2);
