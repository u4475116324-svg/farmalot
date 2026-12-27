// Silnik prototypu: budowanie brył z klocków, materiały, woda, cząsteczki, światło i postprocess.
import * as THREE from 'three';

export const SEA = -0.95;
export const cfg = { hq: true, calm: matchMedia('(prefers-reduced-motion:reduce)').matches };
export const U = { time: { value: 0 }, wind: { value: 0 }, glow: { value: 0.35 }, season: { value: new THREE.Vector4(0, 0, 0, 0) } }; // season: jesień, śnieg, gołe drzewa

// maska kratek zajętych przez budynki i grządki: trawa i kwiatki chowają się pod nimi
export const MASK = 160,
  mask = new Uint8Array(MASK * MASK);
U.mask = { value: new THREE.DataTexture(mask, MASK, MASK, THREE.RedFormat) };
// wyjedzona trawa: jeden punkt na kwadrat 4×4 m, 255 to goła ziemia
export const GZ = MASK / 4,
  graze = new Uint8Array(GZ * GZ);
U.graze = { value: new THREE.DataTexture(graze, GZ, GZ, THREE.RedFormat) };
U.graze.value.magFilter = U.graze.value.minFilter = THREE.LinearFilter;

U.dense = { value: 0 }; // 1, gdy rośnie gęsta trawa: pojedyncze stare kępki są wtedy niepotrzebne
U.cut = { value: new THREE.Vector4(0, 0, 0, 1) }; // koło prześwitu: środek na ekranie, promień, proporcje ekranu
U.cutP = { value: new THREE.Vector4(0, 0, 0, 1) }; // gracz i kierunek do kamery
U.mud = { value: 0 }; // rozmokła ziemia 0..1 (grunt.js)
U.wear = { value: null }; // wydeptana trawa, wypełnia ją trawa.js

export function rng(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const turnTo = (a, b, k) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * clamp(k);
};

/* ---------- Geo: zbiera wypukłe bryły w jedną siatkę z kolorami w wierzchołkach ---------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const YAX = V(0, 1, 0);
const cache = new Map();
const col = (c) => {
  let k = cache.get(c);
  if (!k) cache.set(c, (k = new THREE.Color(c)));
  return k;
};

export class Geo {
  constructor(seed = 7, sway = false) {
    this.p = [];
    this.n = [];
    this.c = [];
    this.w = sway ? [] : null;
    this.st = [new THREE.Matrix4()];
    this.r = rng(seed);
  }
  get m() {
    return this.st[this.st.length - 1];
  }
  push(x, y, z, ry = 0, s = 1) {
    const l = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(YAX, ry), V(s, s, s));
    this.st.push(new THREE.Matrix4().multiplyMatrices(this.m, l));
  }
  pop() {
    this.st.pop();
  }
  at(x, y, z, ry, fn, s = 1) {
    this.push(x, y, z, ry, s);
    fn(this);
    this.pop();
    return this;
  }

  // polys: lista wielokątów z punktów [x,y,z]; bryła jest wypukła, więc normalne liczę od środka
  hull(polys, x, y, z, color, o = {}) {
    let y0 = 1e9,
      y1 = -1e9,
      cx = 0,
      cy = 0,
      cz = 0,
      k = 0;
    for (const q of polys)
      for (const a of q) {
        y0 = Math.min(y0, a[1]);
        y1 = Math.max(y1, a[1]);
        cx += a[0];
        cy += a[1];
        cz += a[2];
        k++;
      }
    const L = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')).setPosition(x, y, z);
    const M = new THREE.Matrix4().multiplyMatrices(this.m, L);
    const cen = V(cx / k, cy / k, cz / k).applyMatrix4(M);
    const base = col(color),
      j = 1 + (this.r() - 0.5) * 2 * (o.j ?? 0.035),
      ao = o.ao ?? 0.16,
      h = y1 - y0 || 1;
    const e1 = V(),
      e2 = V(),
      nn = V(),
      f = V(),
      lp = V();
    for (const q of polys) {
      const w = q.map((a) => V(a[0], a[1], a[2]).applyMatrix4(M));
      nn.set(0, 0, 0);
      for (let i = 1; i < w.length - 1; i++) nn.add(f.crossVectors(e1.subVectors(w[i], w[0]), e2.subVectors(w[i + 1], w[0])));
      if (nn.lengthSq() < 1e-12) continue;
      nn.normalize();
      const flip = f.subVectors(w[0], cen).dot(nn) < 0;
      if (flip) nn.negate();
      for (let i = 1; i < w.length - 1; i++) {
        for (const id of flip ? [0, i + 1, i] : [0, i, i + 1]) {
          const a = q[id],
            s = j * (1 - ao * (1 - (a[1] - y0) / h));
          this.p.push(w[id].x, w[id].y, w[id].z);
          this.n.push(nn.x, nn.y, nn.z);
          this.c.push(base.r * s, base.g * s, base.b * s);
          if (this.w) this.w.push(Math.max(0, lp.set(a[0], a[1], a[2]).applyMatrix4(L).y) * (o.sw ?? 0.05));
        }
      }
    }
    return this;
  }
  // klocek: y to spód; w wersji ulepszonej ma ścięte krawędzie, które łapią światło
  box(x, y, z, w, h, d, color, o = {}) {
    const a = w / 2,
      b = h / 2,
      e = d / 2,
      c =
        cfg.hq && Math.min(w, h, d) >= 0.075 ? Math.min(o.ch ?? Math.min(0.05, Math.min(w, h, d) * 0.2), a * 0.98, b * 0.98, e * 0.98) : 0;
    const S = [-1, 1],
      P = [];
    if (c <= 0.0001) {
      const v = (i, j, k) => [i * a, b + j * b, k * e];
      for (const s of S)
        P.push(
          [v(s, -1, -1), v(s, 1, -1), v(s, 1, 1), v(s, -1, 1)],
          [v(-1, s, -1), v(1, s, -1), v(1, s, 1), v(-1, s, 1)],
          [v(-1, -1, s), v(1, -1, s), v(1, 1, s), v(-1, 1, s)],
        );
    } else {
      const X = (i, j, k) => [i * a, b + j * (b - c), k * (e - c)],
        Y = (i, j, k) => [i * (a - c), b + j * b, k * (e - c)],
        Z = (i, j, k) => [i * (a - c), b + j * (b - c), k * e];
      for (const s of S) {
        P.push(
          [X(s, -1, -1), X(s, 1, -1), X(s, 1, 1), X(s, -1, 1)],
          [Y(-1, s, -1), Y(1, s, -1), Y(1, s, 1), Y(-1, s, 1)],
          [Z(-1, -1, s), Z(1, -1, s), Z(1, 1, s), Z(-1, 1, s)],
        );
        for (const t of S) {
          P.push(
            [X(s, t, -1), X(s, t, 1), Y(s, t, 1), Y(s, t, -1)],
            [X(s, -1, t), X(s, 1, t), Z(s, 1, t), Z(s, -1, t)],
            [Y(-1, s, t), Y(1, s, t), Z(1, s, t), Z(-1, s, t)],
          );
          for (const u of S) P.push([X(s, t, u), Y(s, t, u), Z(s, t, u)]);
        }
      }
    }
    return this.hull(P, x, y, z, color, o);
  }
  blob(x, y, z, w, h, d, color, o = {}) {
    return this.box(x, y, z, w, h, d, color, { ch: Math.min(w, h, d) * 0.29, ao: 0.3, ...o });
  }
  // walec lub stożek ścięty
  cyl(x, y, z, r0, r1, h, color, seg = 8, o = {}) {
    if (!cfg.hq) seg = Math.max(4, Math.min(6, seg - 2));
    const B = [],
      T = [],
      P = [],
      off = o.off ?? Math.PI / seg;
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2 + off,
        c = Math.cos(a),
        s = Math.sin(a);
      B.push([c * r0, 0, s * r0]);
      T.push([c * r1, h, s * r1]);
    }
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      P.push([B[i], B[j], T[j], T[i]]);
    }
    if (r0 > 0.001) P.push(B);
    if (r1 > 0.001) P.push(T);
    return this.hull(P, x, y, z, color, o);
  }
  // dwa obrysy o tej samej liczbie punktów [x,z] na dwóch wysokościach
  loft(b, t, h, x, y, z, color, o = {}) {
    const B = b.map((q) => [q[0], 0, q[1]]),
      T = t.map((q) => [q[0], h, q[1]]),
      P = [B, T];
    for (let i = 0; i < b.length; i++) {
      const j = (i + 1) % b.length;
      P.push([B[i], B[j], T[j], T[i]]);
    }
    return this.hull(P, x, y, z, color, o);
  }
  prism(x, y, z, w, h, d, color, o = {}) {
    // szczyt dachu, kalenica wzdłuż z
    const a = w / 2,
      e = d / 2,
      F = (k) => [
        [-a, 0, k],
        [a, 0, k],
        [0, h, k],
      ],
      f = F(-e),
      g = F(e);
    return this.hull([f, g, [f[0], g[0], g[2], f[2]], [f[1], g[1], g[2], f[2]], [f[0], f[1], g[1], g[0]]], x, y, z, color, o);
  }
  quad(x, y, z, w, d, color, o = {}) {
    const a = w / 2,
      e = d / 2;
    return this.hull(
      [
        [
          [-a, 0, -e],
          [-a, 0, e],
          [a, 0, e],
          [a, 0, -e],
        ],
      ],
      x,
      y,
      z,
      color,
      { ao: 0, ...o },
    );
  }
  // dach z rzędów gontów
  roof(x, y, z, w, h, d, color, o = {}) {
    const n = o.n || 4,
      L = Math.hypot(w / 2, h),
      an = Math.atan2(h, w / 2);
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        this.box(x + (s * t * w) / 2, y + h * (1 - t) - 0.03 + i * 0.004, z, L / n + 0.07, 0.11, d + (i % 2) * 0.05, color, {
          rz: -s * (an - 0.07),
          j: 0.07,
        });
      }
    return this.box(x, y + h, z, 0.2, 0.12, d + 0.12, color, { j: 0 });
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.w) g.setAttribute('sway', new THREE.Float32BufferAttribute(this.w, 1));
    return g;
  }
  mesh(mat = M.solid, shadow = true) {
    const m = new THREE.Mesh(this.geometry(), mat);
    m.castShadow = shadow;
    m.receiveShadow = mat !== M.glow;
    return m;
  }
}

/* ---------- Tańszy cień: 4 próbki z wygładzeniem zamiast 17 ---------- */
{
  const C = THREE.ShaderChunk,
    t = C.shadowmap_pars_fragment,
    a = t.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'),
    b = t.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  if (a > 0 && b > a)
    C.shadowmap_pars_fragment =
      t.slice(0, a) +
      `#if defined( SHADOWMAP_TYPE_PCF )
  vec2 kT=vec2(1.)/shadowMapSize,kQ=shadowCoord.xy*shadowMapSize-.5,kF=fract(kQ),kB=(floor(kQ)+.5)*kT;
  shadow=mix(mix(texture2DCompare(shadowMap,kB,shadowCoord.z),texture2DCompare(shadowMap,kB+vec2(kT.x,0.),shadowCoord.z),kF.x),mix(texture2DCompare(shadowMap,kB+vec2(0.,kT.y),shadowCoord.z),texture2DCompare(shadowMap,kB+kT,shadowCoord.z),kF.x),kF.y);
` +
      t.slice(b);
}

/* ---------- Materiały ---------- */
const windy = (sh) => {
  sh.uniforms.uT = U.time;
  sh.uniforms.uW = U.wind;
  sh.vertexShader =
    'attribute float sway;uniform float uT,uW;\n' +
    sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
  #ifdef USE_INSTANCING
  vec4 wq=modelMatrix*instanceMatrix*vec4(position,1.);
  #else
  vec4 wq=modelMatrix*vec4(position,1.);
  #endif
  float wk=sway*uW; transformed.x+=wk*(sin(uT*1.7+wq.x*.6+wq.z*.4)+.35*sin(uT*4.1+wq.x*2.)); transformed.z+=wk*.7*sin(uT*1.3+wq.z*.7);`,
    );
};
export const M = {
  solid: new THREE.MeshLambertMaterial({ vertexColors: true }),
  leaf: new THREE.MeshLambertMaterial({ vertexColors: true }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  glass: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false }),
  ghost: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.2, depthWrite: false }),
};
// macierz stojącego przedmiotu wprost do bufora partii: miejsce, obrót wokół pionu i skala
export const putY = (a, i, x, y, z, r, s, sy) => {
  const c = Math.cos(r) * s,
    n = Math.sin(r) * s;
  i *= 16;
  a[i] = c;
  a[i + 1] = 0;
  a[i + 2] = -n;
  a[i + 3] = 0;
  a[i + 4] = 0;
  a[i + 5] = sy;
  a[i + 6] = 0;
  a[i + 7] = 0;
  a[i + 8] = n;
  a[i + 9] = 0;
  a[i + 10] = c;
  a[i + 11] = 0;
  a[i + 12] = x;
  a[i + 13] = y;
  a[i + 14] = z;
  a[i + 15] = 1;
};
// osobna kopia materiału dla partii (InstancedMesh): ten sam materiał na zmianę w partiach i pojedynczo kazałby three.js co klatkę dobierać program od nowa
const TWIN = new Map();
export const inst = (m, tint) => {
  const k = m.uuid + (tint ? 't' : '');
  let t = TWIN.get(k);
  if (!t) {
    t = m.clone();
    t.onBeforeCompile = m.onBeforeCompile;
    t.customProgramCacheKey = m.customProgramCacheKey;
    TWIN.set(k, t);
  }
  return t;
};
export const instDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); // to samo dla cieni partii
// pory roku: x jesień, y śnieg, z gołe drzewa; mode 0 ziemia, 1 liście, 2 tylko śnieg na wierzchu
const seasonal = (sh, mode) => {
  sh.uniforms.uS = U.season;
  sh.vertexShader =
    'uniform vec4 uS;\n' +
    sh.vertexShader.replace(
      '#include <color_vertex>',
      `#include <color_vertex>
  { vec3 c=vColor.rgb; float up=smoothstep(.3,.75,normal.y), gr=smoothstep(.0,.08,c.g-c.r)*smoothstep(.0,.05,c.g-c.b), ev=smoothstep(.3,.42,c.b/max(c.g,.001));
  ${
    mode === 1
      ? `
  #ifdef USE_INSTANCING
  float hs=fract(sin(dot(floor(instanceMatrix[3].xz),vec2(12.99,78.23)))*43758.5);
  #else
  float hs=.4;
  #endif
  float l=c.g*1.25; vec3 au=mix(mix(vec3(1.5,.95,.1),vec3(1.7,.42,.05),smoothstep(.25,.5,hs)),vec3(1.25,.17,.07),smoothstep(.62,.85,hs))*l;
  c=mix(c,au,gr*(1.-ev)*uS.x); c=mix(c,vec3(.30,.235,.19)*(.6+l*.9),gr*(1.-ev)*uS.z*.85); c=mix(c,vec3(.84,.9,.96),uS.y*up*.93);`
      : mode === 0
        ? `
  c=mix(c,vec3(c.g*1.02,c.g*.72,c.b*.75),gr*uS.x*.66); c=mix(c,vec3(.80,.87,.95)*(.93+c.g*.16),uS.y*max(gr*.94,up*.55)); c*=1.-.17*uS.w;`
        : `
  c=mix(c,vec3(.82,.88,.95),uS.y*up*.95);`
  }
  vColor.rgb=c; }`,
    );
};
M.leaf.onBeforeCompile = (sh) => {
  windy(sh);
  seasonal(sh, 1);
};
M.leaf.name = 'lisc';
M.leaf.customProgramCacheKey = () => 'lisc';
export const wind = windy;
M.ground = new THREE.MeshLambertMaterial({ vertexColors: true });
M.ground.onBeforeCompile = (sh) => {
  seasonal(sh, 0);
  sh.uniforms.uGz = U.graze;
  sh.uniforms.uWr = U.wear;
  sh.uniforms.uMd = U.mud;
  sh.vertexShader =
    'varying vec3 vGz;\n' +
    sh.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n vGz=vec3((modelMatrix*vec4(position,1.)).xz,smoothstep(.0,.08,color.g-color.r)*step(.5,normal.y));',
    );
  sh.fragmentShader =
    'uniform sampler2D uGz,uWr;uniform float uMd;varying vec3 vGz;\n' +
    sh.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
 { float q=texture2D(uGz,(vGz.xy+${(MASK / 2).toFixed(1)})/${MASK.toFixed(1)}).r*vGz.z, wr=smoothstep(.12,.8,texture2D(uWr,(vGz.xy+${(MASK / 2).toFixed(1)})/${MASK.toFixed(1)}).r)*vGz.z, l=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.43,.23)*(l*1.35+.1),max(q*.82,wr*.88));
  // po deszczu ziemia ciemnieje, a wyjeżdżone miejsca zamieniają się w błoto z kałużami
  if(uMd>.01){ float b=max(q*.6,wr); diffuseColor.rgb*=1.-.15*uMd; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.20,.12)*(l*1.1+.2),b*smoothstep(.1,.7,uMd)*.8);
   float n=sin(vGz.x*2.9+sin(vGz.y*3.1+1.)*1.3)*sin(vGz.y*2.5+sin(vGz.x*2.2)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.17,.14,.11),vec3(.36,.45,.49),smoothstep(.62,.8,n)),smoothstep(.45,.6,n)*smoothstep(.3,.6,wr)*smoothstep(.35,.7,uMd)*.8); } }`,
    );
};
M.ground.customProgramCacheKey = () => 'ziemia';
// Ścieżki to osobna cienka warstwa, rysowana tylko tam, gdzie leżą: miękki, nierówny brzeg i pas gołej ziemi dookoła.
// Nie może trafić do materiału ziemi, bo wtedy liczyłby ją każdy piksel wyspy, a na telefonie to dużo kosztuje.
M.road = new THREE.MeshLambertMaterial({
  transparent: true,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -2,
});
M.road.onBeforeCompile = (sh) => {
  sh.uniforms.uMd = U.mud;
  sh.vertexShader =
    'attribute vec3 pa;varying vec3 vPa;varying vec2 vRd;\n' +
    sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPa=pa; vRd=(modelMatrix*vec4(position,1.)).xz;');
  sh.fragmentShader =
    'uniform float uMd;varying vec3 vPa;varying vec2 vRd;\n' +
    sh.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
 { vec2 e=vRd; float wv=sin(e.x*3.1+sin(e.y*2.3))*sin(e.y*2.7+sin(e.x*3.7)), gr=fract(sin(dot(floor(e*11.),vec2(12.99,78.23)))*43758.5)-.5, g2=fract(sin(dot(floor(e*5.+3.),vec2(39.3,11.1)))*43758.5)-.5;
  float a=smoothstep(.1,.5,vPa.r+vPa.g+vPa.b+wv*.12+gr*.16)*.85, z=smoothstep(.36,.6,vPa.r+wv*.13+gr*.2), k=smoothstep(.4,.58,vPa.g+wv*.08+gr*.14);
  vec3 c=mix(vec3(.33,.225,.125)*(1.-.3*uMd)*(1.+gr*.18)*a,vec3(.56,.465,.315)*(1.-.22*uMd)*(1.+gr*.3+g2*.16),z); a=mix(a,1.,z);
  c=mix(c,vec3(.27,.255,.235)*(1.-.2*uMd)*(1.+gr*.2),k); a=mix(a,1.,k);
  if(a<.02) discard; diffuseColor=vec4(c/a,a); }`,
    );
};
M.road.customProgramCacheKey = () => 'droga';
// cells: Map „x,z” -> [żwir, kamień, deski]; land(x, z) mówi, czy kratka jest lądem, żeby warstwa nie wisiała nad wodą
export function roadGeo(cells, land) {
  const P = [],
    A = [],
    I = [],
    ZERO = [0, 0, 0],
    seen = new Set(),
    at = (x, z) => cells.get(x + ',' + z) || ZERO;
  // wartość w dowolnym punkcie: przejście liniowe między środkami kratek
  const val = (x, z) => {
    const i = Math.floor(x - 0.5),
      j = Math.floor(z - 0.5),
      u = x - 0.5 - i,
      v = z - 0.5 - j,
      a = at(i, j),
      b = at(i + 1, j),
      c = at(i, j + 1),
      d = at(i + 1, j + 1);
    for (let q = 0; q < 3; q++) A.push((a[q] * (1 - u) + b[q] * u) * (1 - v) + (c[q] * (1 - u) + d[q] * u) * v);
  };
  for (const k of cells.keys()) {
    const [x, z] = k.split(',').map(Number);
    for (let i = x - 1; i <= x + 1; i++)
      for (let j = z - 1; j <= z + 1; j++) {
        const id = i + ',' + j;
        if (seen.has(id)) continue;
        seen.add(id);
        if (!cells.has(id) && !land(i, j)) continue;
        const n = P.length / 3;
        for (let v = 0; v < 3; v++)
          for (let u = 0; u < 3; u++) {
            P.push(i + u / 2, 0.012, j + v / 2);
            val(i + u / 2, j + v / 2);
          }
        for (const o of [0, 1, 3, 4]) I.push(n + o, n + o + 3, n + o + 1, n + o + 1, n + o + 3, n + o + 4);
      }
  }
  const g = new THREE.BufferGeometry(),
    N = new Float32Array(P.length);
  for (let i = 1; i < N.length; i += 3) N[i] = 1;
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('pa', new THREE.Float32BufferAttribute(A, 3));
  g.setIndex(I);
  return g;
}
M.top = new THREE.MeshLambertMaterial({ vertexColors: true });
M.top.onBeforeCompile = (sh) => seasonal(sh, 2);
M.top.customProgramCacheKey = () => 'dach';
M.deco = new THREE.MeshLambertMaterial({ vertexColors: true });
M.deco.customProgramCacheKey = () => 'trawa';
M.deco.onBeforeCompile = (sh) => {
  windy(sh);
  seasonal(sh, 0);
  sh.uniforms.uM = U.mask;
  sh.uniforms.uGz = U.graze;
  sh.uniforms.uWr = U.wear;
  sh.uniforms.uDn = U.dense;
  sh.vertexShader =
    'uniform float uDn;uniform sampler2D uM,uGz,uWr;\n' +
    sh.vertexShader.replace(
      'float wk=sway*uW;',
      `float wk=sway*uW; if((uDn>.5&&abs(wq.x)<80.&&color.g>color.r*1.25&&color.g>color.b*4.)||texture2D(uWr,(wq.xz+${(MASK / 2).toFixed(1)})/${MASK.toFixed(1)}).r>.4||texture2D(uM,(floor(wq.xz)+${(MASK / 2 + 0.5).toFixed(1)})/${MASK.toFixed(1)}).r>.5||texture2D(uGz,(wq.xz+${(MASK / 2).toFixed(1)})/${MASK.toFixed(1)}).r>.25+.7*fract(wq.x*.61+wq.z*.29)||uS.y>.45+.4*fract(wq.x*.37+wq.z*.71)) transformed.y=-3.;`,
    );
};
M.glow.onBeforeCompile = (sh) => {
  sh.uniforms.uG = U.glow;
  sh.fragmentShader =
    'uniform float uG;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=uG;');
};

// ten sam materiał, ale znikający w kole wokół gracza, gdy stoi przed nim (budynki)
const CUT = new Map();
export const cutOf = (m) => {
  let t = CUT.get(m);
  if (!t) {
    t = m.clone();
    const own = m.onBeforeCompile;
    t.onBeforeCompile = (sh, r) => {
      own.call(m, sh, r);
      sh.uniforms.uCut = U.cut;
      sh.uniforms.uCp = U.cutP;
      sh.vertexShader =
        'varying vec3 vCw;varying vec2 vCn;\n' +
        sh.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n vCw=(modelMatrix*vec4(transformed,1.)).xyz; vCn=gl_Position.xy/gl_Position.w;',
        );
      sh.fragmentShader =
        'uniform vec4 uCut,uCp;varying vec3 vCw;varying vec2 vCn;\n' +
        sh.fragmentShader.replace(
          'void main() {',
          `void main() {
  if(uCut.z>.001&&vCw.y>.22&&dot(vCw.xz-uCp.xy,uCp.zw)>.15){
    float l=length((vCn-uCut.xy)*vec2(uCut.w,1.))/uCut.z, n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
    if(l<.8+.2*n) discard; }`,
        );
    };
    t.customProgramCacheKey = () => m.customProgramCacheKey() + '|koło';
    CUT.set(m, t);
  }
  return t;
};

/* ---------- Kit: komplet siatek (bryły, liście, światła, szkło) jednego kawałka sceny ---------- */
export class Kit {
  constructor(seed = 1) {
    this.g = new Geo(seed);
    this.l = new Geo(seed + 1, true);
    this.w = new Geo(seed + 2);
    this.q = new Geo(seed + 3);
    this.r = rng(seed + 9);
    this.all = [this.g, this.l, this.w, this.q];
  }
  at(x, y, z, ry, fn, s = 1) {
    for (const a of this.all) a.push(x, y, z, ry, s);
    fn(this);
    for (const a of this.all) a.pop();
    return this;
  }
  build(parent, leaf = M.leaf, cast = true, solid = M.solid) {
    const G = new THREE.Group();
    if (this.g.p.length) G.add(this.g.mesh(solid, cast));
    if (this.l.p.length) G.add(this.l.mesh(leaf, cast));
    if (this.w.p.length) G.add(this.w.mesh(M.glow, false));
    if (this.q.p.length) {
      const m = this.q.mesh(M.glass, false);
      m.renderOrder = 2;
      G.add(m);
    }
    parent.add(G);
    return G;
  }
}

/* ---------- Woda: płytki brzeg i piana liczone z odległości do bloków lądu ---------- */
export const MAXB = 14;
export function makeWater() {
  const u = {
    uT: U.time,
    deep: { value: new THREE.Color() },
    shal: { value: new THREE.Color() },
    foam: { value: new THREE.Color() },
    B: { value: Array.from({ length: MAXB }, () => new THREE.Vector4(0, 0, -99, -99)) },
    K: { value: new Float32Array(MAXB) },
    hq: { value: 1 },
    N: { value: 0 },
    ax: { value: new THREE.Vector2(0.7, 0.7) },
    sun: { value: new THREE.Vector2(0.5, 0.3) },
    shade: { value: 0.3 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: 'varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `precision highp float;varying vec2 p;uniform float uT,hq,shade;uniform vec3 deep,shal,foam;uniform vec4 B[${MAXB}];uniform float K[${MAXB}];uniform vec2 sun,ax;uniform int N;
    float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
    float ns(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    float land(vec2 q){float d=60.;for(int i=0;i<${MAXB};i++){if(i>=N)break;vec2 a=abs(q-B[i].xy)-B[i].zw+.25;d=min(d,length(max(a,0.))+min(max(a.x,a.y),0.)-.25+(1.-K[i])*7.);}return d;}
    void main(){
      float n=ns(p*.35+uT*.05),d=land(p);
      vec3 c=mix(deep,shal,.12+.16*(n-.5));
      if(hq<.5){c=mix(c,shal,step(d,.7)*.6);}
      else{
        c=mix(c,shal,exp(-max(d,0.)*.42)*.95);
        c*=1.-shade*smoothstep(.35,-.5,land(p-sun*1.5));
        float wb=(ns(p*1.6+uT*.25)-.5)*.42;
        float e=smoothstep(.1,.0,abs(d-.12-wb*.3)-.05);
        float r=fract(d*.55-uT*.14+wb*.35);
        float ring=smoothstep(.07,.0,abs(r-.5)-.02)*smoothstep(3.1,.5,d)*step(.3,ns(p*.9+3.));
        vec2 q=vec2(p.x*ax.y-p.y*ax.x,p.x*ax.x+p.y*ax.y);q.x+=uT*.25;vec2 g=vec2(q.x*.42,q.y*1.25);vec2 id=floor(g),f=fract(g);
        float rr=h2(id),life=sin(uT*.8+rr*40.);
        float dash=step(.86,rr)*smoothstep(.06,.0,abs(f.y-.5)-.025)*smoothstep(.45*max(life,0.),.0,abs(f.x-.5))*step(1.4,d);
        c=mix(c,foam,clamp(e*.9+ring*.55+dash*.5,0.,1.));
      }
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), mat);
  m.position.y = SEA;
  m.frustumCulled = false;
  m.renderOrder = 5; // po lądzie: drogi shader liczy się tylko tam, gdzie wodę widać
  return { mesh: m, u };
}

/* ---------- Cząsteczki: małe sześciany ---------- */
export class Fx {
  constructor(scene, n = 260) {
    this.n = n;
    this.i = 0;
    this.a = Array.from({ length: n }, () => ({ l: 0 }));
    this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), n);
    this.m.frustumCulled = false;
    this.o = new THREE.Object3D();
    for (let i = 0; i < n; i++) this.m.setColorAt(i, col('#ffffff'));
    scene.add(this.m);
    this.tick(0);
  }
  add(x, y, z, vx, vy, vz, color, life = 1, size = 0.1, g = 4, grow = 0) {
    if (!cfg.hq || cfg.calm) return;
    const k = (this.i = (this.i + 1) % this.n);
    this.a[k] = { x, y, z, vx, vy, vz, l: life, L: life, s: size, g, grow, r: Math.random() * 3 };
    this.m.setColorAt(k, col(color));
    this.m.instanceColor.needsUpdate = true;
  }
  burst(x, y, z, n, color, v = 1.6, size = 0.12) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        s = v * (0.4 + Math.random());
      this.add(x, y, z, Math.cos(a) * s, 1.2 + Math.random() * v, Math.sin(a) * s, color, 0.7 + Math.random() * 0.5, size, 5);
    }
  }
  tick(dt) {
    if (!this.a.some((p) => p.l > 0)) {
      if (this.off) return;
      this.off = 1;
    } else this.off = 0;
    this.m.visible = !this.off;
    const o = this.o;
    this.a.forEach((p, i) => {
      if (p.l > 0) {
        p.l -= dt;
        p.vy -= p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.y < SEA) p.l = 0;
        const t = clamp(p.l / p.L),
          s = p.s * (p.grow ? (1 + p.grow * (1 - t)) * Math.min(1, t * 3) : Math.sqrt(t));
        o.position.set(p.x, p.y, p.z);
        o.rotation.set(p.r, p.r + p.l * 2, 0);
        o.scale.setScalar(Math.max(0.0001, s));
        p.on = 1;
      } else {
        if (p.on === 0) return; // zgasła już wcześniej i jest schowana
        p.on = 0;
        o.position.set(0, -50, 0);
        o.scale.setScalar(0.0001);
      }
      o.updateMatrix();
      this.m.setMatrixAt(i, o.matrix);
    });
    this.m.instanceMatrix.needsUpdate = true;
  }
}

/* ---------- Pory dnia ---------- */
const C = (h) => new THREE.Color(h);
export const HOURS = {
  day: {
    name: 'dzień',
    az: 0.55,
    el: 0.92,
    sun: C('#ffefcb'),
    si: 2.75,
    sky: C('#d8eeff'),
    gnd: C('#a3a37c'),
    hi: 2.0,
    deep: C('#1c8d9c'),
    shal: C('#86e0cf'),
    foam: C('#ffffff'),
    glow: 0.5,
    lamp: 0,
    bloom: 0.0,
    shade: 0.24,
  },
  dusk: {
    name: 'wieczór',
    az: 1.05,
    el: 0.42,
    sun: C('#ffa763'),
    si: 3.0,
    sky: C('#d3c1f5'),
    gnd: C('#a07c86'),
    hi: 2.15,
    deep: C('#38508f'),
    shal: C('#e09a9c'),
    foam: C('#ffe3cf'),
    glow: 1.5,
    lamp: 7,
    bloom: 0.35,
    shade: 0.3,
  },
  night: {
    name: 'noc',
    az: -0.5,
    el: 0.8,
    sun: C('#8fb0ff'),
    si: 1.15,
    sky: C('#6f8bd8'),
    gnd: C('#3a4274'),
    hi: 1.5,
    deep: C('#10244a'),
    shal: C('#2e6f8c'),
    foam: C('#a9d2e8'),
    glow: 2.1,
    lamp: 15,
    bloom: 0.6,
    shade: 0.25,
  },
};
export function mixHour(a, b, t) {
  const o = {};
  for (const k in b) o[k] = typeof b[k] === 'number' ? lerp(a[k], b[k], t) : b[k].isColor ? a[k].clone().lerp(b[k], t) : b[k];
  return o;
}

/* ---------- Postprocess: makieta (rozmycie góry i dołu), poświata, winieta ---------- */
export class Post {
  constructor(r) {
    this.r = r;
    this.n = -1;
    this.a = null;
    this.samples(4);
    this.b = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.c = this.b.clone();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scene = new THREE.Scene();
    const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
    this.blur = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } },
      vertexShader: vs,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      fragmentShader:
        'varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec4 s=texture2D(t,v)*.227;s+=(texture2D(t,v+d*1.385)+texture2D(t,v-d*1.385))*.3162;s+=(texture2D(t,v+d*3.231)+texture2D(t,v-d*3.231))*.0703;gl_FragColor=min(s,vec4(8.));}',
    });
    this.fin = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, b: { value: null }, bl: { value: 0 }, mid: { value: 0.5 }, asp: { value: 1 } },
      vertexShader: vs,
      depthTest: false,
      depthWrite: false,
      fragmentShader: `varying vec2 v;uniform sampler2D t,b;uniform float bl,mid,asp;void main(){vec3 s=texture2D(t,v).rgb,q=texture2D(b,v).rgb;
      float k=smoothstep(.27,.6,abs(v.y-mid));vec3 c=mix(s,q,k);c+=max(q-.85,0.)*bl;
      vec2 e=(v-vec2(.5,mid))*vec2(min(asp,1.4),1.);c*=1.-.32*smoothstep(.35,1.05,length(e));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    });
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.blur);
    this.q.frustumCulled = false;
    this.scene.add(this.q);
  }
  samples(n) {
    // format 11/11/10 bitów: dwa razy mniej danych niż 16 bitów na kanał
    if (n === this.n) return;
    this.n = n;
    const w = this.a ? this.a.width : 4,
      h = this.a ? this.a.height : 4;
    if (this.a) this.a.dispose();
    this.a = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      format: THREE.RGBFormat,
      internalFormat: 'R11F_G11F_B10F',
      samples: n,
    });
  }
  size(w, h) {
    this.a.setSize(w, h);
    const a = Math.max(2, w >> 2),
      b = Math.max(2, h >> 2);
    this.b.setSize(a, b);
    this.c.setSize(a, b);
    this.w = a;
    this.h = b;
    this.fin.uniforms.asp.value = w / h;
  }
  pass(mat, to) {
    this.q.material = mat;
    this.r.setRenderTarget(to);
    this.r.render(this.scene, this.cam);
  }
  render(scene, cam, bloom, mid) {
    const r = this.r,
      u = this.blur.uniforms;
    r.setRenderTarget(this.a);
    r.render(scene, cam);
    let src = this.a.texture;
    for (const s of [1, 1.7]) {
      u.t.value = src;
      u.d.value.set(s / this.w, 0);
      this.pass(this.blur, this.c);
      u.t.value = this.c.texture;
      u.d.value.set(0, s / this.h);
      this.pass(this.blur, this.b);
      src = this.b.texture;
    }
    this.fin.uniforms.t.value = this.a.texture;
    this.fin.uniforms.b.value = this.b.texture;
    this.fin.uniforms.bl.value = bloom;
    this.fin.uniforms.mid.value = mid;
    this.pass(this.fin, null);
  }
}
