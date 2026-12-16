// Custom realism post pipeline:
// subframe accumulation motion blur -> SSAO (depth-based) -> DOF (bokeh gather, focus pulls)
// -> bloom -> final (whip blur, anamorphic lens flares, ACES filmic, grading, flash, vignette, grain)
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const VS = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const IGN = /* glsl */`float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }`;

const ACCUM_FS = /* glsl */`uniform sampler2D tSrc; uniform float uW; varying vec2 vUv;
void main(){ gl_FragColor = vec4(texture2D(tSrc, vUv).rgb * uW, 1.0); }`;

const AO_FS = /* glsl */`
uniform sampler2D tDepth; uniform mat4 uProj; uniform mat4 uProjInv; uniform vec2 uRes; uniform float uRadius; uniform float uPower; uniform float uBias; uniform int uSamples; uniform float uSeed;
varying vec2 vUv;
${IGN}
vec3 vpos(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 c = vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); vec4 v = uProjInv * c; return v.xyz / v.w; }
void main(){
  float d = texture2D(tDepth, vUv).x;
  if (d >= 0.99999) { gl_FragColor = vec4(1.0); return; }
  vec3 p = vpos(vUv);
  vec2 px = 1.0 / uRes;
  vec3 pr = vpos(vUv + vec2(px.x, 0.0)), pl = vpos(vUv - vec2(px.x, 0.0));
  vec3 pu = vpos(vUv + vec2(0.0, px.y)), pd = vpos(vUv - vec2(0.0, px.y));
  vec3 dx = abs(pr.z - p.z) < abs(pl.z - p.z) ? pr - p : p - pl;
  vec3 dy = abs(pu.z - p.z) < abs(pd.z - p.z) ? pu - p : p - pd;
  vec3 n = normalize(cross(dx, dy));
  vec3 tt = normalize(cross(abs(n.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), n));
  vec3 bb = cross(n, tt);
  float rnd = ign(gl_FragCoord.xy + uSeed * 7.0) * 6.2831853;
  float occ = 0.0;
  float rad = uRadius * clamp(-p.z / 4.0, 0.6, 2.5);
  for (int i = 0; i < 32; i++) {
    if (i >= uSamples) break;
    float fi = (float(i) + 0.5) / float(uSamples);
    float phi = fi * 6.2831853 * 5.0 + rnd;
    float cz = sqrt(1.0 - fi * 0.9);
    float sr = sqrt(1.0 - cz * cz);
    vec3 dir = tt * cos(phi) * sr + bb * sin(phi) * sr + n * cz;
    float sc = mix(0.12, 1.0, fi * fi);
    vec3 sp = p + dir * rad * sc;
    vec4 c = uProj * vec4(sp, 1.0);
    vec2 suv = c.xy / c.w * 0.5 + 0.5;
    if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
    float sz = vpos(suv).z;
    float range = smoothstep(0.0, 1.0, rad / max(1e-4, abs(p.z - sz)));
    occ += (sz >= sp.z + uBias ? 1.0 : 0.0) * range;
  }
  float ao = 1.0 - occ / float(uSamples);
  gl_FragColor = vec4(vec3(pow(clamp(ao, 0.0, 1.0), uPower)), 1.0);
}`;

const AOAPPLY_FS = /* glsl */`
uniform sampler2D tColor; uniform sampler2D tAO; uniform sampler2D tDepth; uniform vec2 uAORes; uniform float uAmount; uniform float uNear; uniform float uFar;
varying vec2 vUv;
float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
void main(){
  vec3 c = texture2D(tColor, vUv).rgb;
  float z0 = lin(texture2D(tDepth, vUv).x);
  float a = 0.0, w = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
    vec2 o = vec2(float(x), float(y)) * 1.5 / uAORes;
    float z = lin(texture2D(tDepth, vUv + o).x);
    float ww = exp(-abs(z - z0) / (0.05 * z0 + 0.01));
    a += texture2D(tAO, vUv + o).r * ww; w += ww;
  }
  float ao = a / max(w, 1e-4);
  gl_FragColor = vec4(c * mix(1.0, ao, uAmount), 1.0);
}`;

const DOF_FS = /* glsl */`
uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uRes; uniform float uFocus; uniform float uAperture; uniform float uMaxCoc; uniform float uNear; uniform float uFar; uniform int uSamples; uniform float uSeed;
varying vec2 vUv;
${IGN}
float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
float coc(float z){ return clamp(uAperture * (z - uFocus) / max(z, 1e-3), -uMaxCoc, uMaxCoc); }
void main(){
  vec3 c0 = texture2D(tColor, vUv).rgb;
  if (uAperture <= 0.001) { gl_FragColor = vec4(c0, 1.0); return; }
  float z0 = lin(texture2D(tDepth, vUv).x);
  float r0 = abs(coc(z0));
  vec3 acc = c0; float tot = 1.0;
  float rot = ign(gl_FragCoord.xy + uSeed) * 6.2831853;
  for (int i = 0; i < 96; i++) {
    if (i >= uSamples) break;
    float fi = (float(i) + 0.5) / float(uSamples);
    float r = sqrt(fi) * uMaxCoc;
    float a = float(i) * 2.39996323 + rot;
    vec2 uv = vUv + vec2(cos(a), sin(a)) * r / uRes;
    vec3 c = texture2D(tColor, uv).rgb;
    float z = lin(texture2D(tDepth, uv).x);
    float rs = abs(coc(z));
    if (z > z0) rs = min(rs, r0 * 2.0 + 0.5);
    float w = smoothstep(r - 1.5, r + 0.5, rs);
    acc += c * w; tot += w;
  }
  gl_FragColor = vec4(acc / tot, 1.0);
}`;

const FINAL_FS = /* glsl */`
uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uRes; uniform float uExposure;
uniform vec3 uLift; uniform vec3 uGamma; uniform vec3 uGain; uniform float uSat; uniform float uContrast; uniform vec3 uShadowTint; uniform vec3 uHighTint;
uniform float uFlash; uniform vec3 uFlashColor; uniform float uVignette; uniform float uGrain; uniform float uSeed; uniform float uCA; uniform float uBlack;
uniform vec4 uFlare[3]; uniform vec3 uFlareCol[3]; uniform vec2 uWhip; uniform sampler2D tMask; uniform float uHeroSat;
varying vec2 vUv;
${IGN}
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec3 aces(vec3 v){
  const mat3 IM = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  const mat3 OM = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  v = IM * v;
  vec3 a = v * (v + 0.0245786) - 0.000090537;
  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return clamp(OM * (a / b), 0.0, 1.0);
}
vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main(){
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;
  vec3 col;
  if (dot(uWhip, uWhip) > 1e-7) {
    col = vec3(0.0); float rnd = ign(gl_FragCoord.xy);
    for (int i = 0; i < 16; i++) { float k = (float(i) + rnd) / 16.0 - 0.5; col += texture2D(tColor, uv + uWhip * k).rgb; }
    col /= 16.0;
  } else {
    vec2 dc = (uv - 0.5);
    float ca = uCA * dot(dc, dc);
    col.r = texture2D(tColor, uv - dc * ca).r;
    col.g = texture2D(tColor, uv).g;
    col.b = texture2D(tColor, uv + dc * ca).b;
  }
  // anamorphic lens flares
  for (int k = 0; k < 3; k++) {
    float I = uFlare[k].z;
    if (I <= 0.0) continue;
    vec2 lp = uFlare[k].xy;
    float vis = step(uFlare[k].w, texture2D(tDepth, clamp(lp, 0.001, 0.999)).x + 0.0005);
    vis *= step(0.0, lp.x) * step(lp.x, 1.0) * step(0.0, lp.y) * step(lp.y, 1.0) * 0.85 + 0.15;
    I *= vis;
    vec2 d = uv - lp; d.x *= aspect;
    float streak = exp(-abs(d.y) * 260.0) * (exp(-abs(d.x) * 2.5) * 0.9 + exp(-abs(d.x) * 12.0));
    float glow = exp(-length(d) * 14.0) + exp(-length(d) * 4.0) * 0.25;
    vec3 fc = uFlareCol[k];
    col += fc * I * (streak * 1.4 + glow * 0.6);
    // ghosts along the line through the center
    for (int j = 0; j < 4; j++) {
      float gf = j == 0 ? -0.35 : j == 1 ? 0.45 : j == 2 ? 0.9 : 1.4;
      float gr = j == 0 ? 0.05 : j == 1 ? 0.09 : j == 2 ? 0.03 : 0.14;
      vec2 gp = vec2(0.5) + (vec2(0.5) - lp) * gf;
      vec2 gd = uv - gp; gd.x *= aspect;
      float ring = smoothstep(gr, gr * 0.75, length(gd)) * (0.6 + 0.4 * smoothstep(gr * 0.6, gr, length(gd)));
      col += fc * mix(vec3(0.6, 0.9, 1.0), vec3(1.0, 0.7, 0.4), float(j) / 3.0) * ring * I * 0.05;
    }
  }
  col *= uExposure / 0.6;
  col = aces(col);
  col = toSRGB(col);
  // grading (display space)
  col = pow(max(col * uGain + uLift * (1.0 - col), 0.0), 1.0 / uGamma);
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col += uShadowTint * (1.0 - smoothstep(0.0, 0.5, l)) + uHighTint * smoothstep(0.45, 1.0, l);
  l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  vec2 mp = 1.5 / uRes;
  float hero = (texture2D(tMask, uv).r * 2.0 + texture2D(tMask, uv + vec2(mp.x, 0.0)).r + texture2D(tMask, uv - vec2(mp.x, 0.0)).r + texture2D(tMask, uv + vec2(0.0, mp.y)).r + texture2D(tMask, uv - vec2(0.0, mp.y)).r) / 6.0;
  col = mix(vec3(l), col, mix(uSat, max(uSat, uHeroSat), hero));
  col = (col - 0.5) * uContrast + 0.5;
  // vignette
  vec2 vc = (uv - 0.5) * vec2(1.0, 1.0 / aspect) * vec2(aspect, aspect);
  float vig = 1.0 - uVignette * smoothstep(0.25, 0.95, length((uv - 0.5) * vec2(1.1, 0.95)) * 1.25);
  col *= vig;
  col = mix(col, uFlashColor, clamp(uFlash, 0.0, 1.0));
  col *= 1.0 - uBlack;
  // film grain (luma-weighted)
  float g = h12(gl_FragCoord.xy + uSeed * 91.7) + h12(gl_FragCoord.xy * 1.37 + uSeed * 13.1) - 1.0;
  col += g * uGrain * (0.6 + 0.4 * (1.0 - l));
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export class Pipeline {
  constructor(renderer, W, H, q) {
    this.r = renderer; this.q = q; this.W = W; this.H = H;
    const hf = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    const dt = new THREE.DepthTexture(W, H); dt.type = THREE.UnsignedIntType;
    this.sceneRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: q.msaa, depthTexture: dt });
    this.accumRT = new THREE.WebGLRenderTarget(W, H, { ...hf, type: THREE.FloatType });
    this.aoRT = new THREE.WebGLRenderTarget(Math.round(W * q.aoScale), Math.round(H * q.aoScale), { depthBuffer: false });
    this.rtA = new THREE.WebGLRenderTarget(W, H, hf);
    this.rtB = new THREE.WebGLRenderTarget(W, H, hf);
    const rs = q.reflectionScale;
    this.reflRT = new THREE.WebGLRenderTarget(Math.round(W * rs), Math.round(H * rs), { type: THREE.HalfFloatType });
    this.reflCam = new THREE.PerspectiveCamera();
    this.maskRT = new THREE.WebGLRenderTarget(Math.round(W / 2), Math.round(H / 2), { depthBuffer: true });
    this.maskMat = new THREE.ShaderMaterial({
      uniforms: { tDepth: { value: dt }, uRes: { value: new THREE.Vector2(this.maskRT.width, this.maskRT.height) } },
      vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D tDepth; uniform vec2 uRes; void main(){ float sd = texture2D(tDepth, gl_FragCoord.xy / uRes).x; if (gl_FragCoord.z > sd + 0.0015) discard; gl_FragColor = vec4(1.0); }',
    });
    this.texMatrix = new THREE.Matrix4();

    const mk = (fs, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, ...extra });
    this.accumMat = mk(ACCUM_FS, { tSrc: { value: null }, uW: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
    this.aoMat = mk(AO_FS, {
      tDepth: { value: dt }, uProj: { value: new THREE.Matrix4() }, uProjInv: { value: new THREE.Matrix4() },
      uRes: { value: new THREE.Vector2(this.aoRT.width, this.aoRT.height) }, uRadius: { value: 0.45 }, uPower: { value: 1.6 }, uBias: { value: 0.02 },
      uSamples: { value: q.aoSamples }, uSeed: { value: 0 },
    });
    this.aoApplyMat = mk(AOAPPLY_FS, { tColor: { value: null }, tAO: { value: this.aoRT.texture }, tDepth: { value: dt }, uAORes: { value: new THREE.Vector2(this.aoRT.width, this.aoRT.height) }, uAmount: { value: 0.85 }, uNear: { value: 0.1 }, uFar: { value: 1000 } });
    this.dofMat = mk(DOF_FS, { tColor: { value: this.rtA.texture }, tDepth: { value: dt }, uRes: { value: new THREE.Vector2(W, H) }, uFocus: { value: 5 }, uAperture: { value: 0 }, uMaxCoc: { value: 20 }, uNear: { value: 0.1 }, uFar: { value: 1000 }, uSamples: { value: q.dofSamples }, uSeed: { value: 0 } });
    this.finalMat = mk(FINAL_FS, {
      tColor: { value: this.rtB.texture }, tDepth: { value: dt }, uRes: { value: new THREE.Vector2(W, H) }, uExposure: { value: 1 },
      uLift: { value: new THREE.Vector3() }, uGamma: { value: new THREE.Vector3(1, 1, 1) }, uGain: { value: new THREE.Vector3(1, 1, 1) },
      uSat: { value: 1 }, uContrast: { value: 1 }, uShadowTint: { value: new THREE.Vector3() }, uHighTint: { value: new THREE.Vector3() },
      uFlash: { value: 0 }, uFlashColor: { value: new THREE.Color(1, 1, 1) }, uVignette: { value: 0.35 }, uGrain: { value: 0.035 }, uSeed: { value: 0 }, uCA: { value: 0.012 }, uBlack: { value: 0 },
      uFlare: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, uFlareCol: { value: [new THREE.Color(), new THREE.Color(), new THREE.Color()] },
      uWhip: { value: new THREE.Vector2() }, tMask: { value: this.maskRT.texture }, uHeroSat: { value: 1.2 },
    });
    this.quad = new FullScreenQuad(null);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(Math.round(W * q.bloomScale * 2), Math.round(H * q.bloomScale * 2)), 0.5, 0.55, 0.9);
  }

  _pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.quad.render(this.r); }

  // Planar reflection of the scene across y = planeY (for wet pavement)
  renderReflection(scene, camera, hide, planeY = 0.0) {
    const rc = this.reflCam;
    rc.copy(camera);
    const p = camera.getWorldPosition(new THREE.Vector3());
    const dir = camera.getWorldDirection(new THREE.Vector3());
    const tgt = p.clone().add(dir);
    p.y = 2 * planeY - p.y; tgt.y = 2 * planeY - tgt.y;
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()));
    up.y = -up.y;
    rc.position.copy(p); rc.up.copy(up); rc.lookAt(tgt);
    rc.updateMatrixWorld(); rc.projectionMatrix.copy(camera.projectionMatrix);
    this.texMatrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    this.texMatrix.multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
    const vis = hide.map((m) => m.visible); hide.forEach((m) => (m.visible = false));
    const sh = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false;
    this.r.setRenderTarget(this.reflRT); this.r.clear(); this.r.render(scene, rc);
    this.r.shadowMap.autoUpdate = sh;
    hide.forEach((m, i) => (m.visible = vis[i]));
    return { texture: this.reflRT.texture, matrix: this.texMatrix };
  }

  // renderSub(i) must set the world to subframe i (last = center) before each scene render.
  render(scene, camera, renderSub, N, P) {
    const r = this.r;
    r.autoClear = false;
    for (let i = 0; i < N; i++) {
      renderSub(i);
      r.setRenderTarget(this.sceneRT); r.setClearColor(0x000000, 1); r.clear(); r.render(scene, camera);
      if (N > 1) {
        if (i === 0) { r.setRenderTarget(this.accumRT); r.clear(); }
        this.accumMat.uniforms.tSrc.value = this.sceneRT.texture; this.accumMat.uniforms.uW.value = 1 / N;
        this._pass(this.accumMat, this.accumRT);
      }
    }
    const src = N > 1 ? this.accumRT.texture : this.sceneRT.texture;
    // hero mask (layer 1 objects keep their color in the grey world)
    {
      const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
      const ov = scene.overrideMaterial, bg = scene.background, fog = scene.fog;
      scene.overrideMaterial = this.maskMat; scene.fog = null;
      camera.layers.set(1);
      r.setRenderTarget(this.maskRT); r.setClearColor(0x000000, 1); r.clear();
      if (P.heroMask !== false) r.render(scene, camera);
      camera.layers.set(0);
      scene.overrideMaterial = ov; scene.fog = fog;
      r.shadowMap.autoUpdate = sh;
    }
    // SSAO
    const near = camera.near, far = camera.far;
    this.aoMat.uniforms.uProj.value.copy(camera.projectionMatrix);
    this.aoMat.uniforms.uProjInv.value.copy(camera.projectionMatrixInverse);
    this.aoMat.uniforms.uSeed.value = P.seed % 64;
    this.aoMat.uniforms.uRadius.value = P.aoRadius ?? 0.45;
    this._pass(this.aoMat, this.aoRT);
    this.aoApplyMat.uniforms.tColor.value = src;
    this.aoApplyMat.uniforms.uNear.value = near; this.aoApplyMat.uniforms.uFar.value = far;
    this.aoApplyMat.uniforms.uAmount.value = P.aoAmount ?? 0.85;
    this._pass(this.aoApplyMat, this.rtA);
    // DOF
    const du = this.dofMat.uniforms;
    du.uFocus.value = P.focus; du.uAperture.value = P.aperture * (this.H / 1920); du.uMaxCoc.value = (P.maxCoc ?? 22) * (this.H / 1920);
    du.uNear.value = near; du.uFar.value = far; du.uSeed.value = P.seed % 64;
    this._pass(this.dofMat, this.rtB);
    // bloom (additive in place on rtB)
    this.bloom.strength = P.bloom; this.bloom.radius = P.bloomRadius ?? 0.55; this.bloom.threshold = P.bloomThreshold ?? 0.9;
    this.bloom.render(r, null, this.rtB, 0, false);
    // final
    const fu = this.finalMat.uniforms;
    fu.uExposure.value = P.exposure; fu.uSat.value = P.sat; fu.uContrast.value = P.contrast;
    fu.uLift.value.copy(P.lift); fu.uGamma.value.copy(P.gamma); fu.uGain.value.copy(P.gain);
    fu.uShadowTint.value.copy(P.shadowTint); fu.uHighTint.value.copy(P.highTint);
    fu.uFlash.value = P.flash; fu.uFlashColor.value.copy(P.flashColor); fu.uVignette.value = P.vignette;
    fu.uGrain.value = P.grain; fu.uSeed.value = P.seed % 997; fu.uCA.value = P.ca ?? 0.012; fu.uBlack.value = P.black || 0;
    for (let k = 0; k < 3; k++) {
      const f = P.flares[k];
      if (f) { fu.uFlare.value[k].set(f.x, f.y, f.i, f.depth); fu.uFlareCol.value[k].copy(f.color); } else fu.uFlare.value[k].set(0, 0, 0, 1);
    }
    fu.uHeroSat.value = P.heroSat ?? 1.2;
    fu.uWhip.value.set(P.whip ? P.whip[0] : 0, P.whip ? P.whip[1] : 0);
    this._pass(this.finalMat, null);
    r.autoClear = true;
  }
}
