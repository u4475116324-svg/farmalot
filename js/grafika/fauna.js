// Modele zwierząt malowane genami: jedna siatka na część ciała, a kolor, wzór, znaczenia i futro liczy cieniowanie na podstawie danych każdego zwierzęcia.
import * as THREE from 'three';
import { Geo } from './engine.js';
import { DWOOD, BEET } from './models.js';
import { look as genes, randomDna } from '../genetyka/genes.js';

/* ---------- materiał ---------- */
const MF = new THREE.MeshLambertMaterial({ vertexColors: true });
const fur = (sh) => {
  sh.vertexShader =
    'attribute vec2 aS;attribute vec3 aP;attribute vec4 iA,iB,iC,iD;varying vec2 vS;varying vec3 vP;varying vec4 vA,vB,vC,vD;\n' +
    sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS=aS;vP=aP;vA=iA;vB=iB;vC=iC;vD=iD;');
  sh.fragmentShader =
    `varying vec2 vS;varying vec3 vP;varying vec4 vA,vB,vC,vD;
  float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
  vec2 cel(vec3 p,float j){vec3 b=floor(p-.5);float d=9.,e=9.;for(int k=0;k<8;k++){vec3 c=b+vec3(float(k&1),float((k>>1)&1),float(k>>2)),q=c+.5+(vec3(h3(c),h3(c+7.3),h3(c+13.7))-.5)*j;float l=length(p-q);if(l<d){e=d;d=l;}else if(l<e)e=l;}return vec2(d,e);}
  vec3 coat(vec3 p,float part){
    float t=floor(vA.w+.001),cov=fract(vA.w+.001),de=vB.w,sd=vC.w,m=0.;vec3 a=vA.rgb,b=vB.rgb;vec3 s=vec3(sd*1.7,sd*2.3,sd);bool leg=part>.5&&part<1.5,head=part>1.5&&part<2.5,tail=part>2.5;
    if(t<.5)m=0.;
    else if(t<1.5)m=step(mix(.66,.4,cov),n3(p*mix(2.1,5.2,de)+s));
    else if(t<2.5)m=step(cel(p*mix(5.,10.,de)+s,.45).x,mix(.24,.42,cov));
    else if(t<3.5){float d=cel(p*mix(4.2,7.5,de)+s,.35).x,r=mix(.36,.46,cov);m=step(d,r)*step(r*.55,d);a=mix(a,b,.35*step(d,r*.55));}
    else if(t<4.5){float q=(leg?p.y*1.5:p.z+abs(p.x)*.35)*mix(4.,9.,de)+(n3(p*4.+s)-.5)*1.1;m=step(mix(.72,.42,cov),.5+.5*sin(q*6.2832));}
    else if(t<5.5)m=(leg?0.:1.)*step(mix(.86,.55,cov),p.y+(n3(p*7.+s)-.5)*.3);
    else if(t<6.5)m=step(p.y+(n3(p*6.+s)-.5)*.22,mix(.42,.66,cov));
    else if(t<7.5)m=(part<.5?1.:0.)*step(abs(p.z-mix(-.22,.24,de)+(n3(p*6.+s)-.5)*.1),mix(.1,.24,cov));
    else if(t<8.5)m=step(h3(floor(p*mix(16.,30.,de))+floor(s*9.)),mix(.12,.42,cov));
    else if(t<9.5)m=head||tail?1.:leg?step(p.y,mix(.2,.5,cov)+(n3(p*9.+s)-.5)*.12):step(.62,p.z+(n3(p*5.+s)-.5)*.2);
    else if(t<10.5){vec2 c=cel(p*mix(4.,6.5,de)+s,.55);m=step(mix(.16,.09,cov),c.y-c.x);}
    else if(t<11.5)m=smoothstep(.05,.95,(de>.5?p.y:p.z*.55+.5)+(n3(p*5.+s)-.5)*.14);
    else if(t<12.5){float q=p.z*.8+p.y*.5+sd;a=.7+.27*cos(6.2832*(q+vec3(0.,.33,.67)));a*=a;}
    else if(t<13.5)m=step(0.,p.x+(n3(p*8.+s)-.5)*.04);
    else if(t<14.5)m=step(mix(.68,.45,cov),.5+.5*sin((n3(p*mix(2.4,4.,de)+s)*3.2+p.z*1.4)*6.2832));
    else{vec2 q=vec2(p.z,p.y)*mix(3.2,4.8,de)+s.xy,c=floor(q),f=fract(q)-.5;float an=atan(f.x,f.y),r=.25+.13*cos(an*5.);a=a*.92;b=mix(b,vec3(1.,.97,.86),.55);m=step(length(f),r)*step(.35,h3(vec3(c,sign(p.x)+sd)))*(leg?0.:1.);}
    vec3 c=mix(a,b,m),w=vec3(.93,.89,.82);
    if(leg&&p.y<vC.x*.5+(n3(p*12.+s)-.5)*.05)c=w;
    float bl=floor(vC.y*.5+.001),be=fract(vC.y*.5)*2.;if(head&&bl>.5&&abs(p.x)<.075)c=w;if(part<.5&&be>.05)c=mix(c,max(c,w*.92),.8*smoothstep(.62,.42,p.y+.18-be*.2));if(tail&&vS.y>3.5&&(vC.x>.01||bl>.5))c=w;
    float f=vC.z;if(f>.12)c*=1.-min(.26,f*.3)*step(.52,h3(vec3(floor(p.x*22.),floor(p.y*5.+h3(vec3(floor(p.x*22.),0.,floor(p.z*22.)))*3.),floor(p.z*22.))));return c;}
  ` +
    sh.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
   if(vS.x>.5){if(vS.x<1.5)diffuseColor.rgb*=coat(vP,vS.y);else if(vS.x<2.5)diffuseColor.rgb*=vD.rgb;else if(vS.x<3.5)diffuseColor.rgb*=mix(vA.rgb,vec3(.8,.36,.4),.34)*.92;else if(vD.w>.5)diffuseColor.rgb=vec3(.75,.12,.16);}`,
    );
};
MF.onBeforeCompile = fur;
export const furMat = MF;

/* ---------- stado: całe zwierzę jednym rysowaniem. Położenie każdej części ciała leży w teksturze, a wierzchołek zna numer swojej części ---------- */
export const SLOT = 12, // tyle części ciała mieści jedno zwierzę w teksturze
  ROW = SLOT * 3 * 4; // szerokość tekstury: cztery zwierzęta w rzędzie, trzy teksele na część
export const BONES = { value: null };
const bones = (sh) => {
  sh.uniforms.tB = BONES;
  sh.vertexShader =
    `uniform sampler2D tB;attribute float iO,aI;mat4 kB;
#define instanceMatrix kB
` +
    sh.vertexShader.replace(
      'void main() {',
      `void main() {
  {int o=int(iO+aI*3.+.5);ivec2 q=ivec2(o%${ROW},o/${ROW});vec4 a=texelFetch(tB,q,0),b=texelFetch(tB,q+ivec2(1,0),0),c=texelFetch(tB,q+ivec2(2,0),0);
  kB=mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}`,
    );
};
export const herdMat = new THREE.MeshLambertMaterial({ vertexColors: true });
herdMat.onBeforeCompile = (sh) => {
  fur(sh);
  bones(sh);
};
herdMat.customProgramCacheKey = () => 'stado';
export const herdDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
herdDepth.onBeforeCompile = bones;
herdDepth.customProgramCacheKey = () => 'stado-cien';

/* ---------- siatki: raz zbudowane, wspólne dla wszystkich zwierząt tego rodzaju ---------- */
const store = new Map();
export const flushFauna = () => store.clear();
class FGeo extends Geo {
  constructor(seed) {
    super(seed);
    this.sl = [];
    this.k = 0;
    this.pt = 0;
  }
  hull(...a) {
    const n = this.p.length;
    super.hull(...a);
    for (let i = n; i < this.p.length; i += 3) this.sl.push(this.k, this.pt);
    return this;
  }
  as(k, pt) {
    this.k = k;
    if (pt !== undefined) this.pt = pt;
    return this;
  }
}
const W = '#ffffff',
  EYE = '#1f1917',
  HOOF = '#37302c',
  HORN = '#e9dcc4';
const COAT = 1,
  MANE = 2,
  SKIN = 3,
  EY = 4; // miejsca na kolor: 0 stały

// skeleton: legs, B tułów, H głowa, T ogon, F frędzle długiego futra na tułowiu, X na głowie
function build(kind, male) {
  const key = kind + (male ? 'm' : ''),
    hit = store.get(key),
    parts = hit || [],
    G = new THREE.Group();
  let n = 0;
  const list = [];
  const part = (pt, x, y, z, fn) => {
    let geo = parts[n];
    if (!hit) {
      const g = new FGeo(5 + n * 3);
      g.as(COAT, pt);
      fn(g);
      geo = g.geometry();
      geo.setAttribute('aS', new THREE.Float32BufferAttribute(g.sl, 2));
      parts.push(geo);
    }
    n++;
    const m = new THREE.Mesh(geo, MF);
    m.castShadow = m.receiveShadow = true;
    m.position.set(x, y, z);
    list.push(m);
    return m;
  };
  const S = MODEL[kind](part, male, G);
  if (!hit) {
    G.updateMatrixWorld(true);
    const v = new THREE.Vector3(),
      u = S.unit;
    for (const m of list) {
      const p = m.geometry.attributes.position,
        a = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
        a[i * 3] = v.x / u;
        a[i * 3 + 1] = v.y / S.top;
        a[i * 3 + 2] = v.z / u;
      }
      m.geometry.setAttribute('aP', new THREE.Float32BufferAttribute(a, 3));
    }
    store.set(key, parts);
  }
  G.S = S;
  G.meshes = list;
  return G;
}
const legs = (part, G, l, h, w, foot = HOOF, d = 0) =>
  l.map(([x, z]) => {
    const m = part(1, x, h, z, (g) => {
      g.box(0, -h, 0, w, h + 0.06, w, W);
      g.as(0).box(0, -h, 0.005 + d, w + 0.012, Math.min(0.08, h * 0.3), w + 0.02 + d * 2, foot, { ch: 0.01 });
    });
    G.add(m);
    return m;
  });
const four = (x, z) => [
    [-x, z],
    [x, z],
    [-x, -z],
    [x, -z],
  ],
  eyes = (g, x, y, z, s = 0.05) => {
    g.as(EY);
    for (const q of [-1, 1]) g.box(q * x, y, z, s * 0.5, s, s, EYE, { ch: 0 });
    g.as(COAT);
  };
const fringe = (g, x, zs, l, w = 0.13, tp = 0) => {
  for (const s of [-1, 1])
    zs.forEach((z, i) =>
      g.box(s * x * (1 - tp * (z / zs[0]) ** 2), -l * (0.8 + (i % 3) * 0.14), z, 0.07, l * (0.8 + (i % 3) * 0.14), w, W, {
        ch: 0.015,
        j: 0.07,
      }),
    );
};

const cow = (part, male, G) => {
  const L = legs(part, G, four(0.2, 0.42), 0.36, 0.16);
  const B = part(0, 0, 0, 0, (g) => {
    g.box(0, 0.34, 0, 0.66, 0.6, 1.22, W, { ch: 0.09 });
    g.box(0, 0.4, 0.5, 0.5, 0.5, 0.34, W, { ch: 0.08 });
    if (male) g.box(0, 0.8, 0.34, 0.42, 0.2, 0.44, W, { ch: 0.07 });
    else g.as(0).box(0, 0.25, -0.26, 0.3, 0.14, 0.3, '#f2a7b1');
  });
  const H = part(2, 0, 0.78, 0.58, (g) => {
    g.box(0, -0.13, 0.16, 0.38, 0.4, 0.36, W, { ch: 0.06 });
    g.as(SKIN).box(0, -0.17, 0.36, 0.34, 0.22, 0.2, W, { ch: 0.05 });
    g.as(COAT);
    for (const s of [-1, 1]) {
      g.box(s * 0.27, 0.1, 0.08, 0.22, 0.11, 0.08, W);
      g.as(0).box(s * (male ? 0.24 : 0.15), 0.25, 0.1, male ? 0.2 : 0.07, male ? 0.08 : 0.14, 0.08, HORN);
      if (male) g.box(s * 0.34, 0.27, 0.1, 0.08, 0.2, 0.08, HORN);
      g.box(s * 0.08, -0.08, 0.465, 0.05, 0.05, 0.02, '#8a4a50', { ch: 0 });
      g.as(COAT);
    }
    if (male) g.as(0).cyl(0, -0.16, 0.48, 0.06, 0.06, 0.03, '#f2b92c', 7);
    eyes(g, 0.115, 0.07, 0.34, 0.06);
  });
  const T = part(3, 0, 0.86, -0.61, (g) => {
      g.box(0, -0.5, 0, 0.055, 0.52, 0.055, W);
      g.as(MANE).box(0, -0.62, 0, 0.12, 0.18, 0.11, W);
    }),
    F = part(0, 0, 0.46, 0, (g) => fringe(g, 0.33, [-0.5, -0.34, -0.17, 0, 0.17, 0.34, 0.52], 0.36, 0.17)),
    X = part(2, 0, 0.27, 0.2, (g) => {
      for (let i = 0; i < 4; i++) g.box(-0.14 + i * 0.093, -0.3 - (i % 2) * 0.05, 0.13, 0.09, 0.32 + (i % 2) * 0.05, 0.06, W, { j: 0.07 });
    });
  B.add(T, F);
  H.add(X);
  G.add(B, H);
  return {
    L,
    B,
    H,
    T,
    F,
    X,
    len: 0.36,
    unit: 1,
    top: 0.96,
    hy: 0.78,
    eat: 0.34,
    drop: 0.3,
    sy: 0.64,
    zf: 0.4,
    gal: [2.2, 1.6],
    back: 0.94,
  };
};
const horse = (q) => (part, male, G) => {
  // q: 0 koń, 1 kucyk
  const l = q ? 0.38 : 0.62,
    w = q ? 0.52 : 0.56,
    h = q ? 0.5 : 0.58,
    d = q ? 0.98 : 1.22,
    L = legs(part, G, four(q ? 0.17 : 0.19, q ? 0.33 : 0.42), l, q ? 0.15 : 0.15),
    top = l - 0.04 + h,
    nz = q ? 0.46 : 0.6;
  const B = part(0, 0, 0, 0, (g) => {
    g.box(0, l - 0.04, 0, w, h, d, W, { ch: 0.11 });
    g.box(0, top - 0.31, nz, 0.3, q ? 0.56 : 0.72, 0.36, W, { rx: 0.5, ch: 0.08 });
    g.as(MANE).box(0, top - 0.21, nz - 0.1, 0.13, q ? 0.6 : 0.72, 0.2, W, { rx: 0.5 });
    for (const s of [-1, 1]) g.box(s * 0.13, top - 0.2, nz - 0.02, 0.07, q ? 0.46 : 0.5, 0.2, W, { rx: 0.5, j: 0.05 });
  });
  const hy = q ? top + 0.27 : 1.42,
    H = part(2, 0, hy, q ? 0.6 : 0.76, (g) => {
      const k = q ? 1.02 : 1;
      g.box(0, -0.08, 0.14, 0.28 * k, 0.32, 0.42, W, { ch: 0.06 });
      g.box(0, -0.15, 0.38, 0.24 * k, 0.24, q ? 0.22 : 0.3, W, { ch: 0.05 });
      g.as(SKIN).box(0, -0.16, q ? 0.5 : 0.54, 0.22 * k, 0.16, 0.05, W, { ch: 0.02 });
      g.as(COAT);
      for (const s of [-1, 1]) g.box(s * 0.09, 0.22, 0.02, 0.075, 0.16, 0.07, W);
      eyes(g, 0.15 * k, 0.06, 0.24, 0.07);
      g.as(MANE).box(0, 0.18, 0.08, 0.13, 0.12, 0.24, W);
    });
  const T = part(3, 0, top - 0.02, -d / 2 + 0.01, (g) => g.as(MANE).box(0, -l * 1.05, 0, 0.15, l * 1.12, 0.15, W, { ch: 0.04 })),
    F = part(1, 0, 0, 0, (g) => {
      for (const [x, z] of four(q ? 0.17 : 0.19, q ? 0.33 : 0.42))
        g.as(MANE).box(x, 0.02, z - 0.02, 0.23, l * 0.42, 0.23, W, { ch: 0.03, j: 0.06 });
    }),
    X = part(2, 0, 0.29, 0.16, (g) => {
      g.as(MANE);
      for (let i = 0; i < 3; i++) g.box(-0.09 + i * 0.09, -0.26 - (i % 2) * 0.05, 0.09, 0.09, 0.28, 0.07, W, { j: 0.06 });
    });
  const D = part(0, 0, top - 0.005, -0.06, (g) => {
    g.as(0).box(0, 0, 0, 0.42, 0.07, 0.46, BEET);
    g.box(0, 0.06, 0, 0.34, 0.07, 0.4, DWOOD, { ch: 0.03 });
    for (const s of [-1, 1]) g.box(s * (w / 2 + 0.02), -0.32, 0.02, 0.03, 0.34, 0.08, DWOOD);
  });
  B.add(T, D);
  G.add(F);
  H.add(X);
  G.add(B, H);
  return {
    L,
    B,
    H,
    T,
    F,
    X,
    D,
    feet: 1,
    len: l,
    unit: q ? 0.82 : 1,
    top: top,
    hy,
    eat: 0.9,
    drop: q ? 0.42 : 0.55,
    sy: l + h * 0.5,
    zf: d * 0.37,
    gal: q ? [3, 2] : [4.2, 2.4],
    back: top + 0.12,
    bmin: 0.35,
  };
};
const sheep = (part, male, G) => {
  const L = legs(part, G, four(0.15, 0.24), 0.28, 0.11),
    B = part(0, 0, 0, 0, (g) => {
      g.blob(0, 0.24, 0, 0.6, 0.54, 0.84, W, { ao: 0.2 });
      for (let i = 0; i < 9; i++)
        g.blob(Math.cos(i * 2.4) * 0.22, 0.42 + (i % 3) * 0.1, ((i % 5) - 2) * 0.16, 0.3, 0.28, 0.3, W, { ao: 0.12, ry: i });
    });
  const H = part(2, 0, 0.6, 0.38, (g) => {
    g.as(MANE).box(0, -0.14, 0.1, 0.25, 0.28, 0.3, W, { ch: 0.05 });
    for (const s of [-1, 1]) g.box(s * 0.18, 0.02, 0.04, 0.14, 0.08, 0.07, W);
    eyes(g, 0.128, 0.03, 0.18, 0.055);
    if (male)
      for (const s of [-1, 1]) {
        g.as(0).box(s * 0.2, 0.06, -0.02, 0.09, 0.16, 0.2, '#b8a88c', { ch: 0.03 });
        g.box(s * 0.24, -0.06, 0.04, 0.08, 0.14, 0.14, '#a8987c', { ch: 0.03 });
      }
  });
  const T = part(3, 0, 0.6, -0.42, (g) => g.blob(0, -0.12, 0, 0.14, 0.2, 0.12, W)),
    F = part(0, 0, 0.42, 0, (g) => fringe(g, 0.27, [-0.26, -0.13, 0, 0.13, 0.26], 0.26, 0.15, 0.32)),
    X = part(2, 0, 0.12, 0.04, (g) => {
      g.blob(0, -0.04, 0, 0.3, 0.18, 0.28, W);
      g.blob(0, -0.02, 0.14, 0.18, 0.12, 0.12, W);
    });
  B.add(T, F);
  H.add(X);
  G.add(B, H);
  return {
    L,
    B,
    H,
    T,
    F,
    X,
    wool: 1,
    len: 0.28,
    unit: 0.72,
    top: 0.82,
    hy: 0.6,
    eat: 0.8,
    drop: 0.34,
    sy: 0.5,
    zf: 0.26,
    gal: [2.4, 1.4],
    back: 0.8,
    xmin: 0.85,
    dark: 1,
  };
};
const alpaca = (part, male, G) => {
  const L = legs(part, G, four(0.15, 0.25), 0.42, 0.12),
    B = part(0, 0, 0, 0, (g) => {
      g.blob(0, 0.38, -0.02, 0.56, 0.5, 0.86, W, { ao: 0.18 });
      for (let i = 0; i < 7; i++)
        g.blob(Math.cos(i * 2.4) * 0.17, 0.58 + (i % 2) * 0.06, ((i % 5) - 2) * 0.16, 0.28, 0.26, 0.28, W, { ao: 0.12, ry: i });
      g.blob(0, 0.62, 0.36, 0.3, 0.66, 0.3, W, { rx: 0.12, ao: 0.1 });
    });
  const H = part(2, 0, 1.24, 0.46, (g) => {
    g.box(0, -0.08, 0.04, 0.25, 0.25, 0.26, W, { ch: 0.06 });
    g.as(SKIN).box(0, -0.08, 0.2, 0.17, 0.15, 0.13, W, { ch: 0.04 });
    g.as(COAT);
    for (const s of [-1, 1]) g.box(s * 0.09, 0.15, 0, 0.07, 0.17, 0.05, W, { rz: -s * 0.15 });
    eyes(g, 0.128, 0.03, 0.12, 0.06);
  });
  const T = part(3, 0, 0.74, -0.44, (g) => g.blob(0, -0.2, 0, 0.17, 0.26, 0.15, W)),
    F = part(0, 0, 0.56, 0, (g) => {
      fringe(g, 0.25, [-0.26, -0.13, 0, 0.13, 0.26], 0.34, 0.15, 0.32);
      for (const s of [-1, 1]) g.box(s * 0.13, 0, 0.36, 0.07, 0.4, 0.22, W, { j: 0.06 });
    }),
    X = part(2, 0, 0.14, 0.04, (g) => {
      g.blob(0, -0.02, 0.02, 0.26, 0.2, 0.24, W);
      g.blob(0, -0.03, 0.12, 0.2, 0.14, 0.12, W);
    });
  B.add(T, F);
  H.add(X);
  G.add(B, H);
  return {
    L,
    B,
    H,
    T,
    F,
    X,
    wool: 1,
    len: 0.42,
    unit: 0.8,
    top: 0.92,
    hy: 1.24,
    eat: 0.7,
    drop: 0.7,
    fwd: 0.26,
    sy: 0.62,
    zf: 0.28,
    gal: [2.6, 1.4],
    back: 0.95,
    xmin: 0.8,
  };
};
const goat = (part, male, G) => {
  const L = legs(part, G, four(0.13, 0.25), 0.34, 0.1),
    B = part(0, 0, 0, 0, (g) => g.box(0, 0.3, 0, 0.42, 0.42, 0.8, W, { ch: 0.07 }));
  const H = part(2, 0, 0.74, 0.38, (g) => {
    g.box(0, -0.1, 0.1, 0.24, 0.28, 0.32, W, { ch: 0.05 });
    g.as(MANE).box(0, -0.25, 0.2, 0.08, 0.17, 0.07, W);
    g.as(0);
    for (const s of [-1, 1]) {
      g.box(s * 0.08, 0.15, 0.02, 0.06, male ? 0.36 : 0.24, 0.08, '#6f655c', { rx: -0.45 });
      if (male) g.box(s * 0.1, 0.4, -0.16, 0.06, 0.08, 0.2, '#6f655c');
    }
    g.as(COAT);
    for (const s of [-1, 1]) g.box(s * 0.17, 0.05, 0.03, 0.15, 0.07, 0.07, W);
    eyes(g, 0.123, 0.03, 0.2, 0.05);
  });
  const T = part(3, 0, 0.68, -0.39, (g) => g.box(0, 0, 0, 0.1, 0.17, 0.08, W)),
    F = part(0, 0, 0.42, 0, (g) => fringe(g, 0.21, [-0.32, -0.16, 0, 0.16, 0.32], 0.33, 0.16)),
    X = part(2, 0, 0.18, 0.2, (g) => {
      for (let i = 0; i < 2; i++) g.box(-0.05 + i * 0.1, -0.2, 0.08, 0.09, 0.22, 0.05, W);
    });
  B.add(T, F);
  H.add(X);
  G.add(B, H);
  return {
    L,
    B,
    H,
    T,
    F,
    X,
    len: 0.34,
    unit: 0.7,
    top: 0.74,
    hy: 0.74,
    eat: 0.8,
    drop: 0.32,
    sy: 0.5,
    zf: 0.26,
    gal: [2.4, 1.4],
    back: 0.72,
  };
};
const pig = (part, male, G) => {
  const L = legs(part, G, four(0.15, 0.24), 0.18, 0.13, '#8a5a5c'),
    B = part(0, 0, 0, 0, (g) => g.box(0, 0.14, 0, 0.52, 0.46, 0.84, W, { ch: 0.1 }));
  const H = part(2, 0, 0.4, 0.4, (g) => {
    g.box(0, -0.16, 0.1, 0.38, 0.36, 0.3, W, { ch: 0.07 });
    g.as(SKIN).box(0, -0.09, 0.28, 0.2, 0.15, 0.1, W);
    g.as(COAT);
    for (const s of [-1, 1]) g.box(s * 0.13, 0.15, 0.12, 0.14, 0.14, 0.06, W, { rx: 0.5 });
    eyes(g, 0.1, 0.05, 0.25, 0.05);
    g.as(0);
    for (const s of [-1, 1]) {
      g.box(s * 0.045, -0.04, 0.332, 0.03, 0.05, 0.01, '#5a2a34', { ch: 0 });
      if (male) g.box(s * 0.1, -0.12, 0.31, 0.04, 0.1, 0.05, '#fff7ea', { ch: 0 });
    }
  });
  const T = part(3, 0, 0.44, -0.42, (g) => {
      g.box(0, 0, 0, 0.06, 0.12, 0.05, W, { rz: 0.5 });
    }),
    F = part(0, 0, 0.34, 0, (g) => fringe(g, 0.26, [-0.32, -0.16, 0, 0.16, 0.32], 0.22, 0.16)),
    X = part(2, 0, 0.2, 0.05, (g) => {
      for (let i = 0; i < 3; i++) g.box(-0.08 + i * 0.08, -0.04, 0, 0.07, 0.14, 0.16, W, { j: 0.06 });
    });
  B.add(T, F);
  H.add(X);
  G.add(B, H);
  return {
    L,
    B,
    H,
    T,
    F,
    X,
    len: 0.18,
    unit: 0.76,
    top: 0.6,
    hy: 0.4,
    eat: 0.6,
    drop: 0.12,
    sy: 0.36,
    zf: 0.28,
    gal: [2.4, 1.4],
    back: 0.6,
  };
};
const dog = (part, male, G) => {
  const L = legs(part, G, four(0.1, 0.21), 0.24, 0.08, '#e9dcc8'),
    B = part(0, 0, 0, 0, (g) => {
      g.box(0, 0.22, 0, 0.3, 0.28, 0.62, W, { ch: 0.06 });
      g.as(0).box(0, 0.42, 0.25, 0.325, 0.06, 0.12, BEET);
    });
  const H = part(2, 0, 0.54, 0.3, (g) => {
    g.box(0, -0.08, 0.06, 0.28, 0.26, 0.26, W, { ch: 0.05 });
    g.box(0, -0.08, 0.26, 0.15, 0.13, 0.18, W, { ch: 0.03 });
    g.as(0).box(0, 0.0, 0.36, 0.07, 0.05, 0.04, '#17120f');
    g.as(MANE);
    for (const s of [-1, 1]) g.box(s * 0.13, 0.11, 0.02, 0.09, 0.15, 0.08, W, { rz: -s * 0.3 });
    eyes(g, 0.082, 0.06, 0.18, 0.05);
  });
  const T = part(3, 0, 0.44, -0.29, (g) => {
      g.box(0, 0, 0, 0.09, 0.26, 0.09, W);
      g.as(COAT, 4).box(0, 0.24, 0, 0.1, 0.1, 0.1, W);
    }),
    F = part(0, 0, 0.3, 0, (g) => {
      fringe(g, 0.15, [-0.22, -0.08, 0.06, 0.2], 0.19, 0.13);
      g.box(0, -0.17, 0.29, 0.22, 0.2, 0.07, W);
    }),
    X = part(2, 0, 0.1, 0.04, (g) => {
      for (const s of [-1, 1]) g.box(s * 0.14, -0.26, 0.03, 0.06, 0.28, 0.16, W, { j: 0.05 });
      g.box(0, 0.05, 0.04, 0.2, 0.07, 0.2, W);
    });
  B.add(T, F);
  H.add(X);
  G.add(B, H);
  return {
    L,
    B,
    H,
    T,
    F,
    X,
    dog: 1,
    len: 0.24,
    unit: 0.54,
    top: 0.52,
    hy: 0.54,
    eat: 0,
    drop: 0,
    sy: 0.4,
    zf: 0.24,
    gal: [2.6, 1.8],
    back: 0.5,
    sit: 0.55,
  };
};
const cat = (part, male, G) => {
  const L = legs(part, G, four(0.07, 0.14), 0.16, 0.055, '#efe2d0'),
    B = part(0, 0, 0, 0, (g) => g.box(0, 0.14, 0, 0.21, 0.19, 0.42, W, { ch: 0.05 }));
  const H = part(2, 0, 0.36, 0.2, (g) => {
    g.box(0, -0.06, 0.05, 0.22, 0.19, 0.18, W, { ch: 0.04 });
    g.as(0).box(0, 0.0, 0.142, 0.035, 0.03, 0.02, '#e8709a', { ch: 0 });
    g.as(COAT);
    for (const s of [-1, 1]) g.cyl(s * 0.07, 0.11, 0.04, 0.05, 0.0, 0.11, W, 4);
    g.as(EY);
    for (const s of [-1, 1]) g.box(s * 0.06, 0.035, 0.14, 0.036, 0.05, 0.02, '#3f7a4a', { ch: 0 });
  });
  const T = part(3, 0, 0.29, -0.2, (g) => {
      g.box(0, 0, 0, 0.055, 0.26, 0.055, W);
      g.as(COAT, 4).box(0, 0.24, 0, 0.06, 0.1, 0.06, W);
    }),
    F = part(0, 0, 0.2, 0, (g) => {
      fringe(g, 0.1, [-0.14, -0.04, 0.06, 0.15], 0.11, 0.09);
      g.box(0, -0.1, 0.19, 0.16, 0.14, 0.06, W);
    }),
    X = part(2, 0, 0, 0.04, (g) => {
      for (const s of [-1, 1]) g.box(s * 0.115, -0.09, 0, 0.05, 0.13, 0.12, W, { rz: s * 0.25 });
    });
  B.add(T, F);
  H.add(X);
  G.add(B, H);
  return {
    L,
    B,
    H,
    T,
    F,
    X,
    cat: 1,
    len: 0.16,
    unit: 0.36,
    top: 0.34,
    hy: 0.36,
    eat: 0,
    drop: 0,
    sy: 0.25,
    zf: 0.16,
    gal: [1.8, 1.6],
    back: 0.33,
    sit: 0.62,
  };
};
const bird = (d) => (part, male, G) => {
  // kura albo kaczka
  const b = '#f2a02c',
    L = [-0.07, 0.07].map((x) => {
      const m = part(1, x, 0.13, 0, (g) => {
        g.as(0).box(0, -0.13, 0, 0.045, 0.17, 0.045, b);
        g.box(0, -0.13, 0.025, d ? 0.1 : 0.07, 0.025, 0.1, b, { ch: 0 });
      });
      G.add(m);
      return m;
    });
  const B = part(0, 0, 0, 0, (g) => {
    g.box(0, 0.12, 0, 0.3, 0.27, 0.42, W, { ch: 0.07 });
    g.as(d ? COAT : MANE).box(0, 0.26, -0.23, 0.2, 0.2, 0.12, W, { rx: 0.35 });
    g.as(d ? COAT : MANE);
    for (const s of [-1, 1]) g.box(s * 0.16, 0.17, -0.02, 0.05, 0.15, 0.26, W);
    if (d && male) g.as(0).box(0, 0.36, 0.17, 0.2, 0.035, 0.2, '#fff7ea');
  });
  const H = part(2, 0, 0.4, 0.17, (g) => {
    g.as(d && male ? MANE : COAT).box(0, -0.06, 0.02, 0.18, 0.27, 0.18, W, { ch: 0.04 });
    g.as(0).box(0, 0.05, 0.14, d ? 0.13 : 0.07, 0.06, d ? 0.14 : 0.1, b);
    if (!d) {
      g.box(0, 0.2, 0.01, 0.05, male ? 0.19 : 0.1, male ? 0.2 : 0.16, '#d92f3a');
      g.box(0, male ? -0.08 : -0.04, 0.12, male ? 0.07 : 0.05, male ? 0.14 : 0.09, 0.05, '#d92f3a');
    }
    eyes(g, 0.09, 0.1, 0.06, 0.045);
  });
  const T = part(3, 0, 0.3, -0.24, (g) => {
      if (male && !d)
        for (let i = 0; i < 4; i++) g.as(i % 2 ? COAT : MANE).box((i - 1.5) * 0.05, 0, 0, 0.05, 0.34, 0.1, W, { rx: -0.45 - i * 0.1 });
      else g.as(d ? COAT : MANE).box(0, 0, 0, 0.13, 0.12, 0.08, W, { rx: -0.6 });
    }),
    F = part(1, 0, 0.17, 0, (g) => {
      for (const s of [-1, 1]) g.box(s * 0.08, -0.12, 0, 0.11, 0.14, 0.13, W, { j: 0.06 });
    }),
    X = part(2, 0, 0.19, -0.03, (g) => {
      g.blob(0, 0, 0, 0.16, 0.13, 0.17, W);
    });
  B.add(T, F);
  H.add(X);
  G.add(B, H);
  return {
    L,
    B,
    H,
    T,
    F,
    X,
    bird: 1,
    duck: d,
    len: 0.13,
    unit: 0.42,
    top: 0.42,
    hy: 0.4,
    eat: 0.75,
    drop: 0.14,
    sy: 0.25,
    zf: 0.12,
    back: 0.4,
  };
};
const MODEL = {
  cow,
  cowred: cow,
  horse: horse(0),
  pony: horse(1),
  sheep,
  alpaca,
  goat,
  pig,
  dog,
  cat,
  hen: bird(0),
  hen2: bird(0),
  duck: bird(1),
};
export const seatY = (kind, L) => {
  const q = { horse: [1.28, 0.62], pony: [0.96, 0.38] }[kind] || [0.9, 0.4];
  return (q[0] + q[1] * (L.leg - 1)) * L.size - 0.4;
};

/* ---------- szkielet w ruchu ---------- */
export function rig(kind, male, dna) {
  // model bez rysowania: siatki zbiera stado (herd.js) albo podgląd
  const G = build(kind, male),
    S = G.S,
    { L: Q, B, H, T, F, X, D, len, hy } = S,
    K = genes(kind, dna),
    hz = H.position.z,
    lz = Q.map((l) => l.position.z),
    bx = B.position,
    ty = T.position.y;
  G.K = K;
  let ph = Math.random() * 6,
    sp = 0,
    st = 0,
    ly = 0;
  const leg = K.leg,
    up0 = len * (leg - 1),
    fl = K.fur,
    lead = S.fwd || 0;
  H.scale.setScalar(K.head);
  const long = (f) => {
    const v = Math.max(0, f - 0.16) / 0.84;
    if (v > 0.02) F.scale.set(1, 0.25 + v * (S.feet ? 0.9 : 0.95), 1);
    else F.scale.setScalar(0);
    X.scale.setScalar(Math.max(S.xmin || 0, v > 0.02 ? 0.55 + v * 0.55 : 0));
    return v;
  };
  G.pose = (dt, v, eat, t, o = {}) => {
    sp += (v - sp) * Math.min(1, dt * 10);
    if (sp < 0.04) sp = 0;
    st += ((o.sit && S.sit && sp < 0.1 ? 1 : 0) - st) * Math.min(1, dt * 6);
    if (st < 0.005) st = 0;
    ly += ((o.lie && !S.sit && sp < 0.1 ? 1 : 0) - ly) * Math.min(1, dt * 3);
    if (ly < 0.005) ly = 0;
    const lie = (y) => {
      if (!ly) return;
      for (const l of Q) {
        l.scale.y *= 1 - 0.8 * ly;
        l.position.y *= 1 - 0.76 * ly;
      }
      B.position.y -= y * 0.76 * ly;
      H.position.y -= y * (0.76 + (S.bird ? 0.2 : 0)) * ly;
    };
    const f = S.wool ? fl * (0.25 + 0.75 * (o.wool ?? 1)) : fl,
      lv = long(f),
      fat = K.build * (1 + lv * (S.wool ? 0.26 : 0.09));
    B.scale.set(fat, S.wool ? 1 + lv * 0.14 : 1, 1 + (fat - 1) * 0.35);
    if (D) D.scale.setScalar(o.ride ? 1 : 0);
    const le = len * leg,
      w = Math.min(1, sp / 0.4);
    if (S.bird) {
      const A = (0.32 + 0.3 * Math.min(1, sp / (len * 9))) * Math.min(1, sp / 0.3);
      ph += dt * Math.min(16, (sp * 1.25) / (le * 0.42));
      const q = Math.sin(ph),
        up = Math.abs(Math.cos(ph)) * len * 0.12 * w + up0;
      Q[0].rotation.x = q * A;
      Q[1].rotation.x = -q * A;
      for (const l of Q) {
        l.scale.y = leg;
        l.position.y = le;
      }
      B.position.y = up;
      B.rotation.z = q * w * (S.duck ? 0.13 : 0.05);
      F.position.y = 0.17;
      const k = eat && sp < 0.1 ? S.eat + Math.sin(t * 6 + ph) * 0.16 : Math.sin(t * 0.9 + ph) * 0.06;
      H.rotation.x += (k - H.rotation.x) * Math.min(1, dt * 6);
      H.rotation.y += ((sp ? 0 : Math.sin(t * 0.5 + G.id * 1.7) * 0.4) - H.rotation.y) * Math.min(1, dt * 3);
      H.position.y = hy + up - Math.max(0, H.rotation.x) * (S.drop + up0);
      H.position.z = hz + Math.sin(ph * 2) * 0.035 * w;
      lie(le);
      return;
    }
    // kłus: nogi po przekątnej razem; galop: przednie i tylne na zmianę, a grzbiet się kołysze
    const u = Math.max(0, Math.min(1, (sp - S.gal[0]) / S.gal[1])),
      g = u * u * (3 - 2 * u),
      A = (0.3 + 0.28 * Math.min(1, sp / (len * 9)) + 0.12 * g) * Math.min(1, sp / 0.35);
    ph += dt * Math.min(len > 0.5 ? 13 : 16, (sp * 1.25) / (le * 0.45));
    const of = [0, Math.PI * (1 - g) + 0.6 * g, Math.PI, (Math.PI + 0.6) * g],
      up = Math.abs(Math.cos(ph)) * len * 0.1 * w * (1 - g) + (0.5 + 0.5 * Math.sin(ph + 1)) * len * 0.42 * g + up0;
    for (let i = 0; i < 4; i++) {
      const hind = i > 1,
        l = Q[i];
      l.scale.y = leg;
      l.rotation.x = Math.sin(ph + of[i]) * A * (1 - (hind ? st : 0)) - (hind ? st * 1.32 : 0);
      l.position.y = le * (1 - (hind ? st * 0.74 : 0)) + (up - up0) * 0.6;
      l.position.z = lz[i] + (hind ? st * len * 0.25 : 0);
    }
    const r = Math.sin(ph + 2.2) * 0.12 * g - st * (S.sit || 0),
      c = Math.cos(r),
      s = Math.sin(r);
    B.rotation.x = r;
    B.position.set(0, S.sy - (S.sy * c - S.zf * s) + up, S.zf - (S.sy * s + S.zf * c));
    B.rotation.z = Math.sin(ph) * w * 0.02;
    if (S.feet) F.scale.y *= leg;
    const k =
      ly > 0.3
        ? 0.22 + Math.sin(t * 0.8 + ph) * 0.04
        : eat && S.eat && sp < 0.1
          ? S.eat + Math.sin(t * 5 + ph) * 0.05
          : Math.sin(t * 0.9 + ph) * 0.05 + g * 0.12;
    H.rotation.x += (k - H.rotation.x) * Math.min(1, dt * 5);
    const dn = S.eat ? Math.max(0, H.rotation.x - 0.12) / S.eat : 0;
    H.rotation.y += ((sp > 0.2 ? 0 : Math.sin(t * 0.6 + G.id) * (st > 0.5 ? 0.55 : 0.35) * (1 - dn)) - H.rotation.y) * Math.min(1, dt * 4);
    H.position.y = hy + up + st * len * 0.12 - (S.drop + up0) * dn;
    H.position.z = hz + g * len * 0.12 + lead * dn;
    if (S.dog) {
      T.rotation.x = -0.75 - g * 0.6 + st * 0.35;
      T.rotation.z = Math.sin(t * (sp > 0.2 ? 8 : 6.5)) * (sp > 0.2 ? 0.3 : 0.5) * (1 - g * 0.7);
    } else if (S.cat) {
      T.rotation.x = -0.35 - g * 0.8 + st * 0.2;
      T.rotation.z = Math.sin(t * 1.5 + G.id) * 0.4;
    } else if (S.feet) {
      T.rotation.x = 0.16 + g * 0.7 + Math.sin(t * 1.3 + G.id) * 0.05;
      T.rotation.z = Math.sin(t * 1.7 + G.id) * 0.12;
    } else T.rotation.z = Math.sin(t * 2.1 + G.id) * 0.2;
    lie(le);
  };
  G.scale.setScalar(K.size);
  G.pose(0.016, 0, false, 0);
  return G;
}
/* ---------- pojedynczy egzemplarz: podgląd, klatka na statku, karta ---------- */
export function show(kind, male, dna) {
  const G = rig(kind, male, dna || SHOWN[kind] || randomDna(kind, 3)),
    K = G.K,
    I = new THREE.Matrix4(),
    at = { iA: K.A, iB: K.B, iC: K.C, iD: K.D };
  for (const m of G.meshes) {
    const g = new THREE.BufferGeometry();
    for (const k in m.geometry.attributes) g.setAttribute(k, m.geometry.attributes[k]);
    for (const k in at) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(at[k]), 4));
    const n = new THREE.InstancedMesh(g, MF, 1);
    n.setMatrixAt(0, I);
    n.castShadow = n.receiveShadow = true;
    n.frustumCulled = false;
    n.position.set(0, 0, 0);
    m.add(n);
    m.isMesh = false;
    m.geometry = new THREE.BufferGeometry();
    m.material = MF;
    m.visible = true;
  }
  return G;
}
export const SHOWN = {};
for (const k in MODEL)
  SHOWN[k] = randomDna(
    k,
    { cow: 1, cowred: 2, hen: 2, hen2: 1, sheep: 2, dog: 1, cat: 1, horse: 2, pony: 4, alpaca: 2, pig: 1, goat: 2, duck: 1 }[k] || 1,
  );
