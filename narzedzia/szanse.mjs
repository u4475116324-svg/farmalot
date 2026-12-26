// Liczy js/genetyka/odds.js: jak często u losowych zwierząt trafiają się wzory, futro i suma rzadkości. Uruchom: node narzedzia/szanse.mjs
import { writeFileSync, readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const dir = join(dirname(fileURLToPath(import.meta.url)), '..'),
  tmp = mkdtempSync(join(tmpdir(), 'odds-'));
const load = async (odds, n) => {
  writeFileSync(join(tmp, `odds${n}.mjs`), odds);
  const src = readFileSync(join(dir, 'js/genetyka/genes.js'), 'utf8')
    .replace("from 'three'", `from '${pathToFileURL(join(dir, 'lib/three.module.min.js'))}'`)
    .replace('./odds.js', `./odds${n}.mjs`);
  writeFileSync(join(tmp, `genes${n}.mjs`), src);
  return import(pathToFileURL(join(tmp, `genes${n}.mjs`)));
};
const KINDS = ['cow', 'cowred', 'horse', 'pony', 'sheep', 'alpaca', 'goat', 'pig', 'dog', 'cat', 'hen', 'hen2', 'duck'],
  N = +process.argv[2] || 300000,
  d36 = (s, i) => parseInt(s[i], 36),
  r = (v) => +v.toPrecision(3);
const text = (o) =>
  '// Plik policzony przez narzedzia/szanse.mjs. p: jak częsty wzór, m: bajkowy kolor, f: futro co najmniej tak długie, s: log10 z „1 na N” dla sumy punktów 0, 0.5, 1...\nexport const ODDS = ' +
  JSON.stringify(o) +
  ';\n';
let M = await load('export const ODDS = {};', 0);
const O = {},
  seen = {};
for (const k of KINDS) {
  const p = {},
    f = new Array(71).fill(0);
  let m = 0;
  const l = (seen[k] = []);
  for (let i = 0; i < N; i++) {
    const d = M.randomDna(k),
      a = d36(d, 1 + M.G.p * 2),
      b = d36(d, 2 + M.G.p * 2),
      t = M.PAT[a][1] >= M.PAT[b][1] ? a : b,
      k1 = d36(d, 1 + M.G.k * 2),
      k2 = d36(d, 2 + M.G.k * 2),
      g = (k1 >= 24) + (k2 >= 24),
      mg = M.MAGIC[k] && g >= M.MAGIC[k] ? 1 : 0;
    p[t] = (p[t] || 0) + 1;
    m += mg;
    f[d36(d, 1 + M.G.f * 2) + d36(d, 2 + M.G.f * 2)]++;
    l.push([d, t, k1 === k2 && k1 < 3 ? k1 : -1, mg]);
  }
  for (let i = 69; i >= 0; i--) f[i] += f[i + 1];
  for (const t in p) p[t] = r(p[t] / N);
  O[k] = { p, m: m ? r(m / N) : 1, f: f.map((v) => r(v / N)), s: [0, 1] };
}
M = await load(text(O), 1);
for (const k of KINDS) {
  const h = seen[k].map(([d, t, q, g]) => M.surprise(k, d, t, q, g)).sort((a, b) => a - b),
    s = [];
  for (let x = 0; ; x += 0.5) {
    let a = 0,
      b = N;
    while (a < b) {
      const c = (a + b) >> 1;
      if (h[c] < x) a = c + 1;
      else b = c;
    }
    const n = N - a;
    if (n < 60) break;
    s.push(r(Math.log10(N / n)));
  }
  const e = s.length,
    sl = (s[e - 1] - s[e - 4]) / 3;
  for (let i = 0; i < 2; i++) s.push(r(s[s.length - 1] + sl));
  O[k].s = s;
  console.log(k, s.join(' '));
}
writeFileSync(join(dir, 'js/genetyka/odds.js'), text(O));
