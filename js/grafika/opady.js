// Deszcz i śnieg: jedna siatka smug, które shader zapętla wokół widoku. Jedno rysowanie, bez pracy procesora na kroplę.
import * as THREE from 'three';

const N = 520,
  SPAN = 34, // bok kwadratu wokół gracza, w którym pada
  TOP = 13;

export class Opady {
  constructor(scene) {
    const p = new Float32Array(N * 4 * 3),
      c = new Float32Array(N * 4 * 2),
      ix = new Uint16Array(N * 6);
    for (let i = 0; i < N; i++) {
      const x = Math.random() * SPAN,
        z = Math.random() * SPAN,
        h = Math.random();
      for (let j = 0; j < 4; j++) {
        p.set([x, h, z], (i * 4 + j) * 3);
        c.set([j & 1, j >> 1], (i * 4 + j) * 2);
      }
      ix.set(
        [0, 1, 2, 2, 1, 3].map((q) => q + i * 4),
        i * 6,
      );
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('aC', new THREE.BufferAttribute(c, 2));
    g.setIndex(new THREE.BufferAttribute(ix, 1));
    this.u = { uT: { value: 0 }, uC: { value: new THREE.Vector2() }, uS: { value: 0 }, uA: { value: 0 }, uL: { value: 1 } };
    this.m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: `uniform float uT,uS; uniform vec2 uC; attribute vec2 aC; varying float vA; varying vec2 vC;
void main(){
  float h=${TOP.toFixed(1)}-mod(position.y*${TOP.toFixed(1)}+uT*mix(15.,1.5,uS),${TOP.toFixed(1)});
  vec2 w=vec2(position.x,position.z);
  w+=uS*vec2(sin(uT*.9+position.y*40.),cos(uT*.7+position.y*31.))*.35;
  vec2 q=w+${SPAN.toFixed(1)}*floor((uC-w)/${SPAN.toFixed(1)}+.5);
  vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  vec3 p=vec3(q.x,h,q.y), dir=normalize(vec3(.13,1.,.06));
  p.xz+=(1.-uS)*dir.xz*h;
  p+=R*(aC.x-.5)*mix(.05,.23,uS)+mix(dir*.95,U*.23,uS)*aC.y;
  vA=smoothstep(0.,1.2,h)*(1.-smoothstep(${(TOP - 2).toFixed(1)},${TOP.toFixed(1)},h)); vC=aC;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,
        fragmentShader: `uniform float uA,uS,uL; varying float vA; varying vec2 vC;
void main(){
  float d=mix(1.-abs(vC.x-.5)*1.4,1.-smoothstep(.3,.5,length(vC-.5)),uS);
  gl_FragColor=vec4(mix(vec3(.80,.89,.98),vec3(1.),uS)*uL,uA*vA*d);
}`,
      }),
    );
    this.m.frustumCulled = false;
    this.m.visible = false;
    this.m.renderOrder = 6;
    scene.add(this.m);
  }
  // r: deszcz, s: śnieg (0..1), k: jaka część kropli (słaby telefon), l: jasność dnia
  run(dt, x, z, r, s, k, l) {
    const a = Math.max(r, s);
    this.m.visible = a > 0.02 && k > 0;
    if (!this.m.visible) return;
    this.u.uT.value = (this.u.uT.value + dt) % 2600;
    this.u.uC.value.set(x, z);
    this.u.uS.value = s > r ? 1 : 0;
    this.u.uA.value = (s > r ? 1 : 0.78) * Math.min(1, a * 1.6);
    this.u.uL.value = s > r ? Math.min(1.15, l * 1.9) : l;
    this.m.geometry.setDrawRange(0, 6 * Math.floor(N * k * (0.35 + 0.65 * a)));
  }
}
