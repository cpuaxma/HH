// Shared material helpers and shader injections (ghost, fake SSS, wet ground reflections).
import * as THREE from 'three';

// Global uniforms shared across injected materials
export const U = {
  ghost: { value: 0 },
  reflTex: { value: null },
  reflMatrix: { value: new THREE.Matrix4() },
  reflStrength: { value: 0.5 },
  wet: { value: 0.6 },
  time: { value: 0 },
  keyDirView: { value: new THREE.Vector3(0, 1, 0) },
  sss: { value: 1 },
  warm: { value: 0 },
};

export function phys(opts) {
  return new THREE.MeshPhysicalMaterial(opts);
}

// Fabric: sheen + soft roughness
export function fabric(color, { sheen = 0.6, sheenColor = null, roughness = 0.85, map = null } = {}) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness, map,
    sheen, sheenRoughness: 0.5, sheenColor: sheenColor || new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.35),
  });
}

export function skin(color = '#e0a37f') {
  return new THREE.MeshPhysicalMaterial({
    color, roughness: 0.5, sheen: 0.35, sheenColor: new THREE.Color('#ff9f80'), sheenRoughness: 0.6,
    clearcoat: 0.08, clearcoatRoughness: 0.5, specularIntensity: 0.5,
  });
}

// Ghost effect: fresnel glow + alpha. Applied to Sal's materials.
export function ghostify(mat) {
  mat.userData.ghost = true;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uGhost = U.ghost;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGhost;')
      .replace('#include <opaque_fragment>', `
        {
          float gF = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);
          outgoingLight = mix(outgoingLight, outgoingLight * 0.35 + vec3(0.55, 0.78, 1.0) * (0.25 + gF * 2.2), uGhost);
          diffuseColor.a *= mix(1.0, 0.12 + gF * 0.75, uGhost);
        }
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'ghost' + (prev ? 'p' : '');
  return mat;
}

// Fake subsurface scattering for thin waxy skin (pepper). Needs 'thin' attribute on geometry (0..1).
export function sssify(mat, sssColor = new THREE.Color('#ff3a10'), strength = 1.0, useAttr = true) {
  mat.userData.sss = true;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uKeyDirView = U.keyDirView;
    sh.uniforms.uSSSColor = { value: sssColor };
    sh.uniforms.uSSS = { value: strength };
    sh.uniforms.uSSSGlobal = U.sss;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${useAttr ? 'attribute float thin;' : ''}\nvarying float vThin;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvThin = ${useAttr ? 'thin' : '0.3'};`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uKeyDirView; uniform vec3 uSSSColor; uniform float uSSS; uniform float uSSSGlobal; varying float vThin;')
      .replace('#include <opaque_fragment>', `
        {
          vec3 Vv = normalize(vViewPosition);
          float NdV = saturate(dot(normal, Vv));
          float rim = pow(1.0 - NdV, 3.0);
          float back = pow(saturate(dot(Vv, -uKeyDirView)), 3.0);
          float wrap = saturate(dot(-normal, uKeyDirView) * 0.5 + 0.5);
          vec3 sss = uSSSColor * (rim * 0.22 + vThin * 0.35 * wrap + back * (0.35 + vThin * 1.2));
          outgoingLight += sss * uSSS * uSSSGlobal * 0.6;
        }
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'sss' + (useAttr ? 'a' : 'n');
  return mat;
}

// Wet ground: puddle mask (world XZ), darker + glossy water, planar reflections.
export function wetGround(mat, puddleTex, area = { x0: -16, z0: -1, w: 30, d: 18 }, puddleAmount = 1) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uPuddle = { value: puddleTex };
    sh.uniforms.uArea = { value: new THREE.Vector4(area.x0, area.z0, area.w, area.d) };
    sh.uniforms.uReflTex = U.reflTex;
    sh.uniforms.uReflMatrix = U.reflMatrix;
    sh.uniforms.uReflStrength = U.reflStrength;
    sh.uniforms.uWet = U.wet;
    sh.uniforms.uTime = U.time;
    sh.uniforms.uPuddleAmt = { value: puddleAmount };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWPos; uniform sampler2D uPuddle; uniform vec4 uArea; uniform sampler2D uReflTex; uniform mat4 uReflMatrix;
        uniform float uReflStrength; uniform float uWet; uniform float uTime; uniform float uPuddleAmt;
        float puddleAt(vec3 p){
          vec2 uv = (p.xz - uArea.xy) / uArea.zw;
          float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
          return texture2D(uPuddle, uv).r * inside * uPuddleAmt;
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float pud = puddleAt(vWPos) * uWet;
        diffuseColor.rgb *= mix(1.0, 0.45, saturate(pud * 1.4)) * mix(1.0, 0.82, uWet);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor * mix(1.0, 0.72, uWet), 0.03, saturate(pud * 1.5));`)
      .replace('#include <opaque_fragment>', `
        {
          vec4 rc = uReflMatrix * vec4(vWPos, 1.0);
          vec2 ruv = rc.xy / rc.w;
          ruv.x += sin(vWPos.x * 9.0 + uTime * 1.3) * 0.0016 + sin(vWPos.z * 13.0 - uTime) * 0.0012;
          vec3 refl = texture2D(uReflTex, ruv).rgb;
          vec3 Vv = normalize(vViewPosition);
          float fres = 0.08 + 0.92 * pow(1.0 - saturate(dot(normal, Vv)), 4.0);
          float m = saturate(pud * 1.3);
          outgoingLight = mix(outgoingLight, outgoingLight * 0.35 + refl * fres * 1.15, m * uReflStrength);
          outgoingLight += refl * fres * 0.10 * uWet * uReflStrength * (1.0 - m);
        }
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'wet';
  return mat;
}
