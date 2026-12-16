// Instanced billboard particles + instanced mesh debris. All analytic functions of time.
import * as THREE from 'three';

const VERT = /* glsl */`
attribute vec3 iPos; attribute float iSize; attribute float iAlpha; attribute vec3 iColor; attribute float iRot; attribute float iStretch;
varying vec2 vUv; varying float vAlpha; varying vec3 vColor;
#include <fog_pars_vertex>
void main(){
  vUv = uv; vAlpha = iAlpha; vColor = iColor;
  vec4 mvPosition = modelViewMatrix * vec4(iPos, 1.0);
  float c = cos(iRot), s = sin(iRot);
  vec2 p = position.xy; p.y *= iStretch;
  p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  mvPosition.xy += p * iSize;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = /* glsl */`
uniform sampler2D map; uniform float uSoft;
varying vec2 vUv; varying float vAlpha; varying vec3 vColor;
#include <fog_pars_fragment>
void main(){
  vec4 t = texture2D(map, vUv);
  gl_FragColor = vec4(vColor * t.rgb, t.a * vAlpha);
  if (gl_FragColor.a < 0.002) discard;
  #include <fog_fragment>
}`;

export class Billboards {
  constructor(count, texture, { additive = false, fog = true, depthWrite = false, renderOrder = 5 } = {}) {
    this.count = count;
    const base = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.attributes.position = base.attributes.position; g.attributes.uv = base.attributes.uv;
    this.pos = new Float32Array(count * 3); this.size = new Float32Array(count); this.alpha = new Float32Array(count);
    this.color = new Float32Array(count * 3).fill(1); this.rot = new Float32Array(count); this.stretch = new Float32Array(count).fill(1);
    const ia = (arr, n) => { const a = new THREE.InstancedBufferAttribute(arr, n); a.setUsage(THREE.DynamicDrawUsage); return a; };
    g.setAttribute('iPos', ia(this.pos, 3)); g.setAttribute('iSize', ia(this.size, 1)); g.setAttribute('iAlpha', ia(this.alpha, 1));
    g.setAttribute('iColor', ia(this.color, 3)); g.setAttribute('iRot', ia(this.rot, 1)); g.setAttribute('iStretch', ia(this.stretch, 1));
    g.instanceCount = count;
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: texture }, uSoft: { value: 1 } }]),
      transparent: true, depthWrite, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog,
    });
    mat.uniforms.map.value = texture;
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = renderOrder;
    this.geo = g;
  }
  // fn(i, out) -> fill out {x,y,z,size,alpha,r,g,b,rot,stretch}; return false to hide
  update(fn) {
    const o = { x: 0, y: 0, z: 0, size: 0, alpha: 0, r: 1, g: 1, b: 1, rot: 0, stretch: 1 };
    let any = false;
    for (let i = 0; i < this.count; i++) {
      o.r = o.g = o.b = 1; o.rot = 0; o.stretch = 1;
      const vis = fn(i, o);
      if (!vis || o.alpha <= 0.001 || o.size <= 0) { this.alpha[i] = 0; this.size[i] = 0; continue; }
      any = true;
      this.pos[i * 3] = o.x; this.pos[i * 3 + 1] = o.y; this.pos[i * 3 + 2] = o.z;
      this.size[i] = o.size; this.alpha[i] = o.alpha; this.rot[i] = o.rot; this.stretch[i] = o.stretch;
      this.color[i * 3] = o.r; this.color[i * 3 + 1] = o.g; this.color[i * 3 + 2] = o.b;
    }
    this.mesh.visible = any;
    for (const k of ['iPos', 'iSize', 'iAlpha', 'iColor', 'iRot', 'iStretch']) this.geo.attributes[k].needsUpdate = true;
  }
}

// Instanced mesh helper with analytic transform function
export class InstancedProps {
  constructor(geo, mat, count, { shadow = true } = {}) {
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.castShadow = shadow; this.mesh.receiveShadow = shadow;
    this.mesh.frustumCulled = false;
    this.count = count;
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3();
  }
  // fn(i, o) fills o {x,y,z,rx,ry,rz,s} ; returns false to hide
  update(fn) {
    const o = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, sx: 1, sy: 1, sz: 1 };
    let any = false;
    for (let i = 0; i < this.count; i++) {
      o.sx = o.sy = o.sz = 1; o.rx = o.ry = o.rz = 0; o.s = 1;
      const vis = fn(i, o);
      if (!vis) { this.m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, this.m); continue; }
      any = true;
      this.q.setFromEuler(this.e.set(o.rx, o.ry, o.rz));
      this.s.set(o.s * o.sx, o.s * o.sy, o.s * o.sz);
      this.m.compose(this.p.set(o.x, o.y, o.z), this.q, this.s);
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.visible = any;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// Ballistic position with drag (analytic), ground bounce
export function ballistic(age, p0, v0, g = -9.8, drag = 0.0, floor = -Infinity, bounce = 0.35) {
  const k = drag;
  const f = k > 0 ? (1 - Math.exp(-k * age)) / k : age;
  let x = p0[0] + v0[0] * f, z = p0[2] + v0[2] * f;
  let y = p0[1] + v0[1] * f + 0.5 * g * age * age;
  if (y < floor) {
    // single bounce approximation
    const vy = v0[1];
    const tHit = (-vy - Math.sqrt(Math.max(0, vy * vy - 2 * g * (p0[1] - floor)))) / g;
    const a2 = age - tHit;
    const vyHit = (vy + g * tHit) * -bounce;
    y = floor + Math.max(0, vyHit * a2 + 0.5 * g * a2 * a2);
    const slow = Math.exp(-3 * a2);
    x = p0[0] + v0[0] * (k > 0 ? (1 - Math.exp(-k * tHit)) / k : tHit) + v0[0] * 0.3 * (1 - slow) / 3;
    z = p0[2] + v0[2] * (k > 0 ? (1 - Math.exp(-k * tHit)) / k : tHit) + v0[2] * 0.3 * (1 - slow) / 3;
    return [x, y, z, true];
  }
  return [x, y, z, false];
}
