// Sky, procedural HDR environments (overcast + golden hour), lights, fog.
import * as THREE from 'three';

const SKY_VERT = /* glsl */`
varying vec3 vDir;
void main(){ vDir = normalize((modelMatrix * vec4(position,0.0)).xyz); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`;
const SKY_FRAG = /* glsl */`
uniform float uWarm; uniform vec3 uSunDir; uniform float uEnv; varying vec3 vDir;
float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*vnoise(p); p*=2.03; a*=0.5;} return s; }
void main(){
  vec3 d = normalize(vDir);
  float y = d.y;
  // overcast: flat grey, slightly brighter at zenith
  vec3 cold = mix(vec3(0.50,0.54,0.58), vec3(0.72,0.75,0.78), smoothstep(-0.05, 0.6, y));
  float clouds = fbm(d.xz / max(0.08, y + 0.15) * 1.6);
  cold *= 0.85 + clouds * 0.3;
  cold = mix(vec3(0.20,0.21,0.22), cold, smoothstep(-0.25, 0.02, y));
  // golden hour: deep blue -> orange -> gold horizon, sun glow
  vec3 zen = vec3(0.10, 0.12, 0.32);
  vec3 mid = vec3(0.95, 0.38, 0.22);
  vec3 hor = vec3(2.6, 1.25, 0.45);
  vec3 warm = mix(hor, mid, smoothstep(0.0, 0.18, y));
  warm = mix(warm, zen, smoothstep(0.15, 0.75, y));
  float sun = max(dot(d, normalize(uSunDir)), 0.0);
  warm += vec3(3.0, 1.6, 0.6) * pow(sun, 8.0) + vec3(40.0, 26.0, 12.0) * pow(sun, 900.0);
  float wc = fbm(d.xz / max(0.08, y + 0.12) * 1.3 + 3.0);
  warm = mix(warm, warm * vec3(1.25, 0.75, 0.65) + vec3(0.25,0.06,0.04) * wc, smoothstep(0.45, 0.8, wc) * smoothstep(0.0, 0.3, y));
  warm = mix(vec3(0.18,0.06,0.04), warm, smoothstep(-0.25, 0.02, y));
  vec3 col = mix(cold, warm, uWarm) * uEnv;
  gl_FragColor = vec4(col, 1.0);
}`;

export function makeSky() {
  const mat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uWarm: { value: 0 }, uSunDir: { value: new THREE.Vector3(-0.8, 0.12, 0.55).normalize() }, uEnv: { value: 1 } },
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}

// Build two prefiltered environment maps: overcast and golden hour with neon accents.
export function makeEnvironments(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const out = {};
  // overcast env = soft studio room (neutral) blended with grey sky dome
  {
    const s = new THREE.Scene();
    const sky = makeSky(); sky.material.uniforms.uWarm.value = 0; s.add(sky);
    const card = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color('#dfe6ee').multiplyScalar(1.6), side: THREE.DoubleSide }));
    card.position.set(0, 30, 5); card.rotation.x = Math.PI / 2; s.add(card); // soft overcast top light
    out.cold = pmrem.fromScene(s, 0.04).texture;
  }
  {
    const s = new THREE.Scene();
    const sky = makeSky(); sky.material.uniforms.uWarm.value = 1; s.add(sky);
    // neon / city light cards for colorful reflections
    const cards = [
      ['#ff2a14', 18, [-30, 3, 8], [16, 3]], ['#ff8a1a', 10, [-25, 6, -20], [10, 4]],
      ['#ff3d7f', 8, [20, 4, 20], [8, 3]], ['#ffd25a', 6, [0, 25, 10], [30, 10]],
      ['#ff4a1a', 12, [8, 2, 25], [14, 2]], ['#40a0ff', 3, [30, 8, -20], [10, 6]],
    ];
    for (const [c, i, p, sz] of cards) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(sz[0], sz[1]), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
      m.position.set(...p); m.lookAt(0, 2, 0); s.add(m);
    }
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: new THREE.Color('#2a1410') }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -1; s.add(ground);
    out.warm = pmrem.fromScene(s, 0.03).texture;
  }
  {
    // end card: dark studio with warm key cards
    const s = new THREE.Scene();
    s.background = new THREE.Color('#050202');
    const cards = [['#ffb070', 14, [6, 6, 8], [6, 6]], ['#ff3010', 10, [-8, 2, 4], [4, 10]], ['#ffffff', 6, [0, 10, -6], [10, 3]], ['#ff7a20', 5, [0, -6, 6], [12, 3]]];
    for (const [c, i, p, sz] of cards) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(sz[0], sz[1]), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
      m.position.set(...p); m.lookAt(0, 0, 0); s.add(m);
    }
    out.studio = pmrem.fromScene(s, 0.04).texture;
  }
  pmrem.dispose();
  return out;
}

export function makeLights(scene, q) {
  const L = {};
  L.hemi = new THREE.HemisphereLight(0xc4ccd6, 0x40403f, 1.0);
  scene.add(L.hemi);

  L.sun = new THREE.DirectionalLight(0xffffff, 1.5);
  L.sun.castShadow = true;
  L.sun.shadow.mapSize.set(q.shadowMap, q.shadowMap);
  const sc = L.sun.shadow.camera;
  sc.left = -11; sc.right = 11; sc.top = 11; sc.bottom = -11; sc.near = 1; sc.far = 90;
  L.sun.shadow.bias = -0.0004; L.sun.shadow.normalBias = 0.025;
  L.sun.shadow.radius = 4;
  scene.add(L.sun); scene.add(L.sun.target);

  L.spot = new THREE.SpotLight(0xff2a12, 0, 40, 0.32, 0.55, 1.2);
  L.spot.castShadow = true;
  L.spot.shadow.mapSize.set(q.shadowMap / 2, q.shadowMap / 2);
  L.spot.shadow.bias = -0.0005;
  L.spot.shadow.camera.near = 1; L.spot.shadow.camera.far = 40;
  scene.add(L.spot); scene.add(L.spot.target);

  L.neon = new THREE.PointLight(0xff3020, 0, 9, 1.6);
  L.neon.position.set(-0.8, 3.8, 1.0);
  scene.add(L.neon);

  L.interior = new THREE.PointLight(0xffb070, 0, 9, 1.5);
  L.interior.position.set(-1.0, 2.2, -1.6);
  scene.add(L.interior);

  L.hole = new THREE.PointLight(0xff6a20, 0, 8, 1.4);
  L.hole.position.set(-4.7, 1.3, -0.6);
  scene.add(L.hole);

  L.rim = new THREE.SpotLight(0xffa060, 0, 18, 0.5, 0.8, 1.2);
  L.rim.position.set(-3, 3.5, -1.5);
  scene.add(L.rim); scene.add(L.rim.target);

  L.key = new THREE.PointLight(0xfff0e0, 0, 12, 1.6); // soft character key for close-ups
  scene.add(L.key);

  L.lamps = [];
  for (const x of [-9.5, 5.5]) {
    const p = new THREE.PointLight(0xffb060, 0, 10, 1.6);
    p.position.set(x, 4.3, 3.9);
    scene.add(p); L.lamps.push(p);
  }
  return L;
}
