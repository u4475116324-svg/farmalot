// Gęsta trawa wokół kamery: płaskie obrazki kępek, zawsze przodem do kamery (tak robi się to w dużych grach).
// Całą partię liczy karta graficzna, procesor podaje tylko miejsce kamery i punkty, od których kępki się odchylają.
import * as THREE from 'three';
import { U, MASK, cfg } from './engine.js';

export const WR = 2, // gęstość mapy wydeptania: punkty na metr
  WZ = MASK * WR,
  wear = new Uint8Array(WZ * WZ),
  tone = new Uint8Array(MASK * MASK * 4), // kolor kratki i ile na niej trawy
  PUSH = 14;
U.wear.value = new THREE.DataTexture(wear, WZ, WZ, THREE.RedFormat);
U.wear.value.magFilter = U.wear.value.minFilter = THREE.LinearFilter;
const toneT = new THREE.DataTexture(tone, MASK, MASK, THREE.RGBAFormat);
toneT.colorSpace = THREE.SRGBColorSpace;
export const flushTone = () => (toneT.needsUpdate = true);

const uF = { value: new THREE.Vector4(0, 0, 40, 1) },
  uP = { value: Array.from({ length: PUSH }, () => new THREE.Vector4(0, 0, 0, 0)) };
export const push = uP.value;
const MAX = 9000,
  COUNT = [9000, 7500, 5500, 3200, 0, 0, 0]; // kępek na każdym poziomie jakości

const h = (MASK / 2).toFixed(1),
  m = MASK.toFixed(1);
// obrazek z ośmioma kępkami w rzędzie; czerwony kanał to jasność źdźbła, przezroczystość to kształt
const KIND = 8,
  PX = 128;
function atlas() {
  const c = document.createElement('canvas');
  c.width = KIND * PX;
  c.height = PX;
  const x = c.getContext('2d', { willReadFrequently: true });
  let q = 11;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < KIND; k++) {
    const n = 8 + (k % 4) * 2,
      l = [];
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n - 0.5;
      l.push({
        x: PX * (0.5 + u * 0.5 + (r() - 0.5) * 0.06),
        lean: PX * (u * 0.62 + (r() - 0.5) * 0.2),
        h: PX * (0.94 - Math.abs(u) * 0.75) * (0.66 + r() * 0.34),
        w: PX * (0.05 + r() * 0.028),
        z: r(),
      });
    }
    l.sort((a, b) => a.z - b.z); // z tyłu ciemniejsze, z przodu jaśniejsze
    x.save();
    x.beginPath();
    x.rect(k * PX + 1, 0, PX - 2, PX);
    x.clip();
    for (const b of l) {
      const X = k * PX + b.x,
        tx = X + b.lean,
        ty = PX - b.h,
        mx = X + b.lean * 0.28,
        my = PX - b.h * 0.55,
        side = (d, t0, t1) => {
          // połowa źdźbła: jedna strona jaśniejsza, jak na załamaniu liścia
          const g = x.createLinearGradient(0, PX, 0, ty),
            c2 = (v) => `rgb(${Math.round(255 * v)},0,0)`;
          g.addColorStop(0, c2(t0));
          g.addColorStop(1, c2(t1));
          x.fillStyle = g;
          x.beginPath();
          x.moveTo(X, PX);
          x.lineTo(X + d * b.w, PX);
          x.quadraticCurveTo(mx + d * b.w * 0.9, my, tx, ty);
          x.quadraticCurveTo(mx, my, X, PX);
          x.fill();
        };
      side(-1, 0.02 + b.z * 0.18, 0.45 + b.z * 0.42);
      side(1, 0.08 + b.z * 0.22, 0.6 + b.z * 0.4);
    }
    x.restore();
  }
  const d = x.getImageData(0, 0, c.width, PX);
  // przezroczyste punkty też dostają średnią jasność, żeby brzegi nie ciemniały przy pomniejszaniu
  for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 8) d.data[i] = 110;
  const t = new THREE.DataTexture(new Uint8Array(d.data.buffer), c.width, PX, THREE.RGBAFormat);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
const uA = { value: null },
  mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
mat.customProgramCacheKey = () => 'zdzbla';
mat.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, {
    uF,
    uP,
    uA,
    uC: { value: toneT },
    uM: U.mask,
    uWr: U.wear,
    uGz: U.graze,
    uS: U.season,
    uT: U.time,
    uW: U.wind,
  });
  sh.vertexShader =
    `attribute vec4 aR;uniform vec4 uF,uS,uP[${PUSH}];uniform sampler2D uC,uM,uWr,uGz;uniform float uT,uW;varying vec3 vG;varying vec2 vT;
  float hs(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); }
  float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y); }\n` +
    sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace(
      '#include <begin_vertex>',
      `
  vec2 w=aR.xy*uF.z; w+=uF.z*floor((uF.xy-w)/uF.z+.5);
  vec2 cell=(floor(w)+${h}+.5)/${m};
  vec4 tn=texture2D(uC,cell);
  float rn=fract(aR.w*7.31), rq=fract(aR.w*31.7);
  // plamy: gdzieniegdzie wysoka, gęsta trawa, gdzie indziej prawie goła murawa
  float pt=ns(w*.42)*.62+ns(w*1.15+7.)*.38, lush=smoothstep(.34,.66,pt);
  float k=step(aR.w,tn.a*(.16+.84*lush))*step(texture2D(uM,cell).r,.5);
  float wr=texture2D(uWr,(w+${h})/${m}).r, gz=texture2D(uGz,(w+${h})/${m}).r;
  k*=(1.-smoothstep(.1,.5,wr+rn*.12))*(1.-smoothstep(.15,.7,gz+rn*.2))*(1.-smoothstep(.15,.5,uS.y+rn*.1));
  vec2 ed=abs(w-uF.xy)/(uF.z*.5); k*=1.-smoothstep(.82,1.,max(ed.x,ed.y));
  float fl=0.; vec2 off=vec2(0.);
  if(k>.02) for(int i=0;i<${PUSH};i++){ vec2 q=w-uP[i].xy; float r=uP[i].z, l=length(q); if(l<r){ float f=1.-l/r; off+=q/max(l,.04)*f*uP[i].w; fl=max(fl,f*uP[i].w); } }
  off+=uW*vec2(.1*sin(uT*1.7+w.x*.6+w.y*.4)+.04*sin(uT*4.1+w.x*2.),.07*sin(uT*1.3+w.y*.7));
  float H=k*uF.w*(.25+.13*rn+.3*lush*(.45+rq)), y=position.y, wd=uF.w*(.5+.2*rn)*mix(.75,1.1,lush);
  // obrazek stoi pionowo i patrzy w kamerę; kamera widzi go z góry, więc jest trochę wyższy
  vec2 rt=normalize(vec2(viewMatrix[0][0],viewMatrix[2][0]));
  float flat1=min(1.,fl);
  vec3 transformed=vec3(w.x,y*H*(1.-.6*flat1),w.y);
  transformed.xz+=rt*position.x*wd*(1.+.25*flat1)+off*y*H*1.5;
  vT=vec2((floor(rq*${KIND}.)+(rn>.5?.5+position.x:.5-position.x))/${KIND}.,1.-y);
  if(k<.03) transformed=vec3(w.x,-40.,w.y);
  vec3 cc=tn.rgb; float gr=smoothstep(.0,.08,cc.g-cc.r)*smoothstep(.0,.05,cc.g-cc.b);
  // każda kępka ma własny odcień: od chłodnej zieleni w gęstwinie po żółtawą na skraju
  cc*=mix(vec3(1.12,1.05,.8),vec3(.66,.87,.86),clamp(lush*.7+(rq-.5)*.9,0.,1.));
  cc=mix(cc,vec3(cc.g*1.02,cc.g*.72,cc.b*.75),gr*uS.x*.66); cc=mix(cc,vec3(.80,.87,.95),uS.y*.9); cc*=1.-.17*uS.w;
  vG=cc;`,
    );
  sh.fragmentShader =
    'uniform sampler2D uA;varying vec3 vG;varying vec2 vT;\n' +
    sh.fragmentShader
      // światło takie samo jak na ziemi pod kępką, inaczej połowa wychodziła prawie czarna
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
  vec4 g=texture2D(uA,vT); if(g.a<.45) discard;
  // ciemna u nasady, jasna na czubku: kępki odcinają się od ziemi i od siebie
  diffuseColor.rgb=vG*mix(vec3(.36,.5,.36),vec3(1.36,1.3,.95),g.r);`,
      );
};

function build() {
  uA.value ||= atlas();
  const G = new THREE.InstancedBufferGeometry();
  G.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3));
  G.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new Float32Array(MAX * 4);
  let q = 7;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < MAX; i++) {
    // równomierny rozkład bez skupisk (ciąg R2), pierwsze n kępek zawsze pokrywa cały kwadrat
    a[i * 4] = (0.5 + i * 0.7548776662466927 + r() * 0.006) % 1;
    a[i * 4 + 1] = (0.5 + i * 0.5698402909980532 + r() * 0.006) % 1;
    a[i * 4 + 2] = r() * 6.28;
    a[i * 4 + 3] = 0.004 + r() * 0.99;
  }
  G.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4));
  const M = new THREE.Mesh(G, mat);
  M.frustumCulled = false;
  M.receiveShadow = true;
  M.castShadow = false;
  return M;
}
let mesh = null;
export const grass = { mode: 1 }; // 0 wyłączona, 1 według jakości grafiki
export function runGrass(scene, x, z, zoom, lv, on) {
  const n = on && grass.mode && cfg.hq ? COUNT[lv] : 0;
  U.dense.value = n ? 1 : 0;
  if (!n) {
    if (mesh) mesh.visible = false;
    return;
  }
  if (!mesh) scene.add((mesh = build()));
  mesh.visible = true;
  mesh.geometry.instanceCount = n;
  const S = zoom > 1.45 ? 24 : zoom > 0.95 ? 36 : 50;
  uF.value.set(x, z, S, zoom > 1.45 ? 1 : zoom > 0.95 ? 1.12 : 1.3);
}
