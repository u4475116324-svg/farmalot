// Zegar świata: pora dnia i pora roku. Jedna liczba (s.tm, sekundy gry) rośnie u gospodarza i idzie do gości, reszta jest z niej policzona.
import { HOURS, mixHour, U, clamp } from '../grafika/engine.js';
import * as THREE from 'three';

// TEMPO zwalnia wszystko, co żyje: dobę, wzrost roślin, jajka, mleko, wełnę, obornik, głód i narodziny. Liczby w danych są dla TEMPO 1 (doba 6 minut).
export const TEMPO = 5,
  DAY = 360 * TEMPO,
  SDAYS = 2,
  YEAR = DAY * SDAYS * 4; // doba: 30 minut, pora roku: 2 doby, rok: 4 godziny
export const SEASONS = ['wiosna', 'lato', 'jesień', 'zima'];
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
// co pora roku robi z trawą, plonami i zwierzętami
export const GROW = [1, 1.15, 0.7, 0],
  BIRTH = [1.35, 1.1, 0.9, 0.7];
export const SAY = [
  'Nadeszła wiosna. Trawa odrasta: wypuść zwierzęta, nakarmią się same i chętniej się rozmnażają.',
  'Nadeszło lato. Plony rosną najszybciej: zrób zapas siana na zimę.',
  'Nadeszła jesień. Trawa słabnie z dnia na dzień, więc szykuj siano. Potem będzie zima.',
  'Nadeszła zima. Pod śniegiem nie ma trawy, więc zwierzęta potrzebują karmy, a grządki rosną tylko w szklarni.',
];
const C = (h) => new THREE.Color(h),
  DAWN = {
    ...HOURS.dusk,
    name: 'świt',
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
export function paint(k) {
  U.season.value.set(autumn(k.y), k.snow, ramp(k.y, 2.8, 3.1) * (1 - ramp(k.y, 3.85, 4)), 0);
}
export const smoothKey = (k, day) =>
  (day ? 'd' : k.h > 7.4 && k.h < 17.4 ? 'D' : k.h > 20.8 || k.h < 4.6 ? 'N' : k.h.toFixed(2)) + k.snow.toFixed(2) + autumn(k.y).toFixed(2);
