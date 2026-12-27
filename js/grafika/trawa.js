// Gęsta trawa wokół kamery: jedna partia kępek, którą w całości liczy karta graficzna. Procesor podaje tylko
// miejsce kamery i kilkanaście punktów, od których źdźbła się odchylają.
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
const MAX = 13000,
  COUNT = [13000, 10000, 7000, 3800, 0]; // na każdym poziomie jakości

const h = (MASK / 2).toFixed(1),
  m = MASK.toFixed(1);
const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
mat.customProgramCacheKey = () => 'zdzbla';
mat.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, { uF, uP, uC: { value: toneT }, uM: U.mask, uWr: U.wear, uGz: U.graze, uS: U.season, uT: U.time, uW: U.wind });
  sh.vertexShader =
    `attribute vec4 aR;uniform vec4 uF,uS,uP[${PUSH}];uniform sampler2D uC,uM,uWr,uGz;uniform float uT,uW;varying vec3 vG;\n` +
    sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace(
      '#include <begin_vertex>',
      `
  vec2 w=aR.xy*uF.z; w+=uF.z*floor((uF.xy-w)/uF.z+.5);
  vec2 cell=(floor(w)+${h}+.5)/${m};
  vec4 tn=texture2D(uC,cell);
  float rn=fract(aR.w*7.31), k=step(aR.w,tn.a)*step(texture2D(uM,cell).r,.5);
  float wr=texture2D(uWr,(w+${h})/${m}).r, gz=texture2D(uGz,(w+${h})/${m}).r;
  k*=(1.-smoothstep(.1,.5,wr+rn*.12))*(1.-smoothstep(.15,.7,gz+rn*.2))*(1.-smoothstep(.15,.5,uS.y+rn*.1));
  vec2 ed=abs(w-uF.xy)/(uF.z*.5); k*=1.-smoothstep(.82,1.,max(ed.x,ed.y));
  float fl=0.; vec2 off=vec2(0.);
  if(k>.02) for(int i=0;i<${PUSH};i++){ vec2 q=w-uP[i].xy; float r=uP[i].z, l=length(q); if(l<r){ float f=1.-l/r; off+=q/max(l,.04)*f*uP[i].w; fl=max(fl,f*uP[i].w); } }
  off+=uW*vec2(.1*sin(uT*1.7+w.x*.6+w.y*.4)+.04*sin(uT*4.1+w.x*2.),.07*sin(uT*1.3+w.y*.7));
  float H=k*uF.w*(.19+.24*rn), y=position.y;
  float cs=cos(aR.z), sn=sin(aR.z); vec2 b=position.xz*(.75+.5*rn); b=vec2(b.x*cs-b.y*sn,b.x*sn+b.y*cs);
  vec3 transformed=vec3(w.x+b.x,y*H*(1.-.62*min(1.,fl)),w.y+b.y);
  transformed.xz+=off*y*H*1.7;
  if(k<.03) transformed=vec3(w.x,-40.,w.y);
  vec3 cc=tn.rgb; float gr=smoothstep(.0,.08,cc.g-cc.r)*smoothstep(.0,.05,cc.g-cc.b);
  cc=mix(cc,vec3(cc.g*1.02,cc.g*.72,cc.b*.75),gr*uS.x*.66); cc=mix(cc,vec3(.80,.87,.95),uS.y*.9); cc*=1.-.17*uS.w;
  vG=cc*mix(vec3(.74,.8,.72),vec3(1.16+.18*rn,1.17,.92),y);`,
    );
  sh.fragmentShader =
    'varying vec3 vG;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb=vG;');
};

function build() {
  // kępka: trzy źdźbła, każde z jednego trójkąta
  const P = [],
    G = new THREE.InstancedBufferGeometry();
  for (const [x, z, a, t] of [
    [0, 0, 0.3, 1],
    [0.13, 0.07, 2.3, 0.78],
    [-0.09, 0.12, 4.2, 0.88],
  ]) {
    const c = Math.cos(a) * 0.045,
      s = Math.sin(a) * 0.045;
    P.push(x - c, 0, z - s, x + c, 0, z + s, x * 1.7 + s * 1.5, t, z * 1.7 - c * 1.5);
  }
  G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
  const a = new Float32Array(MAX * 4);
  let q = 7;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < MAX; i++) {
    // równomierny rozkład bez skupisk (ciąg R2), pierwsze n kępek zawsze pokrywa cały kwadrat
    a[i * 4] = (0.5 + i * 0.7548776662466927 + r() * 0.004) % 1;
    a[i * 4 + 1] = (0.5 + i * 0.5698402909980532 + r() * 0.004) % 1;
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
