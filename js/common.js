// 共有ユニフォーム、空の色関数、霧つきマテリアル、ローポリ形状の組み立て
import * as THREE from '../vendor/three.module.min.js';
export { THREE };
const C = () => ({ value:new THREE.Color() }), V = () => ({ value:new THREE.Vector3() }), F = v => ({ value:v });
export const U = { uTime:F(0), uZen:C(), uMid:C(), uHor:C(), uGlow:C(), uGlowK:F(1), uGlowDir:V(), uSunDir:V(), uMoonDir:V(), uSunCol:C(), uMoonK:F(0),
  uFogK:F(1), uMist:F(0), uWind:V(), uAmb:C(), uFireK:F(0), uFirePos:V(), uNoise:F(null) };
export const SKY_GLSL = /* glsl */`
uniform float uTime,uGlowK,uFogK,uMist,uFireK,uMoonK; uniform vec3 uZen,uMid,uHor,uGlow,uGlowDir,uSunDir,uMoonDir,uSunCol,uWind,uAmb,uFirePos; uniform sampler2D uNoise;
vec3 skyBase(vec3 d){
  float h=max(d.y,0.);
  vec3 c=mix(uHor,uMid,smoothstep(0.,.24,h)); c=mix(c,uZen,smoothstep(.12,.8,h));
  vec2 a=normalize(d.xz+1e-5); float s=max(dot(a,normalize(uGlowDir.xz)),0.);
  return mix(c,uGlow,clamp(uGlowK*(.35*s*s+.65*pow(s,7.))*exp(-h*6.5),0.,1.));
}
vec3 applyFog(vec3 col,vec3 wp){
  vec3 d=wp-cameraPosition; float l=length(d); d/=l;
  float f=1.-exp(-pow(l*uFogK,1.25));
  f=1.-(1.-f)*(1.-uMist*.85*exp(-max(wp.y+.5,0.)*.16)*(1.-exp(-l*.013)));
  return mix(col,skyBase(vec3(d.x,max(d.y,.015),d.z)),f);
}`;
export const col = (h, k = 1) => new THREE.Color(h).multiplyScalar(k);
// 種つき乱数
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
export function noise2(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; }
export const fbm = (x, y, o = 4) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * noise2(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s; };

// ローポリ用ランバート材質。sway:風の揺れ mode:'log' は炭化と赤熱
export function lam({ sway = 0, log = false, spec = false, ...o } = {}) {
  const m = new (spec ? THREE.MeshPhongMaterial : THREE.MeshLambertMaterial)({ flatShading:true, vertexColors:true, ...o });
  const own = m.userData.u = log ? { uChar:F(0), uHeat:F(0), uAshy:F(0), uSeed:F(Math.random() * 9) } : {};
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vL; uniform float uTime; uniform vec3 uWind;`)
      .replace('#include <project_vertex>', `vL=position;
      ${sway ? `{ vec3 ph=vec3(0.);
        #ifdef USE_INSTANCING
        ph=instanceMatrix[3].xyz;
        #endif
        float k=${sway.toFixed(3)}*position.y*position.y*(.4+length(uWind)); transformed.x+=k*(sin(uTime*1.1+ph.x*.7+ph.z*.5)+.4*sin(uTime*2.7+ph.x*2.+position.y*3.)); transformed.z+=k*.6*sin(uTime*.9+ph.z); }` : ''}
      #include <project_vertex>
      { vec4 w=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        w=instanceMatrix*w;
        #endif
        vW=(modelMatrix*w).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vL;\n${SKY_GLSL}${log ? 'uniform float uChar,uHeat,uAshy,uSeed;' : ''}`)
      .replace('#include <opaque_fragment>', `{ vec3 q=vW-uFirePos; outgoingLight+=diffuseColor.rgb*vec3(1.,.4,.15)*uFireK*.08/(1.+dot(q,q)*.12); }\n#include <opaque_fragment>\ngl_FragColor.rgb=applyFog(gl_FragColor.rgb,vW);`);
    if (log) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `
      { vec2 q=vec2(atan(vL.y,vL.z)*.5+uSeed,vL.x*2.6); float n=texture2D(uNoise,q*vec2(.35,.55)).r, n2=texture2D(uNoise,q*vec2(1.1,1.7)+.3).r;
        float c=smoothstep(.62-uChar*.8,.75-uChar*.75,n*.7+n2*.3+.12);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.014,.012,.012),c*min(uChar*3.,1.));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.32,.31),uAshy*smoothstep(.45,.7,n2));
        float crack=smoothstep(.13,.0,abs(n-.5))+.5*smoothstep(.1,.0,abs(n2-.52));
        float pulse=.7+.3*sin(uTime*1.7+n*22.)+.25*sin(uTime*5.3+n2*30.);
        totalEmissiveRadiance+=vec3(1.,.17,.025)*uHeat*pulse*(crack*2.4+.16)*c; }`);
  };
  m.customProgramCacheKey = () => `lam${sway}${log}${spec}`;
  return m;
}
// 複数の形状を頂点色つきでひとつにまとめる
export class Build {
  constructor(seed = 1) { this.p = []; this.c = []; this.r = rng(seed); }
  add(g, color, { p = [0,0,0], r = [0,0,0], s = 1, j = .06 } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
    const n = g.index ? g.toNonIndexed() : g.clone(); n.applyMatrix4(m); const a = n.attributes.position.array, b = new THREE.Color(color);
    for (let i = 0; i < a.length; i += 9) { const k = 1 + (this.r() - .5) * 2 * j; for (let v = 0; v < 3; v++) { this.p.push(a[i + v * 3], a[i + v * 3 + 1], a[i + v * 3 + 2]); this.c.push(b.r * k, b.g * k, b.b * k); } }
    return this;
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); return g; }
  mesh(mat, shadow = true) { const m = new THREE.Mesh(this.geo(), mat || lam()); m.castShadow = m.receiveShadow = shadow; return m; }
}
export function jag(g, k, r) { // 同じ位置の頂点を揃えて歪ませる
  const a = g.attributes.position, mp = new Map();
  for (let i = 0; i < a.count; i++) { const key = [a.getX(i), a.getY(i), a.getZ(i)].map(v => v.toFixed(3)).join(); if (!mp.has(key)) mp.set(key, [1 + (r() - .5) * k, 1 + (r() - .5) * k, 1 + (r() - .5) * k]); const s = mp.get(key); a.setXYZ(i, a.getX(i) * s[0], a.getY(i) * s[1], a.getZ(i) * s[2]); }
  return g;
}
export function makeNoise() { // 周期的な fbm を RG に、傾きを BA に
  const N = 256, r = rng(7), h = [0, 1].map(() => { const out = new Float32Array(N * N);
    for (let o = 0, a = .5, f = 6; o < 5; o++, a *= .52, f *= 2) { const g = Float32Array.from({ length:f * f }, r);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / N * f, Y = y / N * f, i = X | 0, j = Y | 0; let u = X - i, v = Y - j; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10);
        const q = (a, b) => g[(b % f) * f + a % f]; out[y * N + x] += a * ((q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v); } }
    let lo = 9, hi = -9; for (const v of out) { lo = Math.min(lo, v); hi = Math.max(hi, v); } return out.map(v => (v - lo) / (hi - lo)); });
  const d = new Uint8Array(N * N * 4), A = h[0], at = (x, y) => A[((y + N) % N) * N + (x + N) % N];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; d[i * 4] = A[i] * 255; d[i * 4 + 1] = h[1][i] * 255;
    d[i * 4 + 2] = 127.5 + Math.max(-1, Math.min(1, (at(x + 1, y) - at(x - 1, y)) * 5)) * 127.5; d[i * 4 + 3] = 127.5 + Math.max(-1, Math.min(1, (at(x, y + 1) - at(x, y - 1)) * 5)) * 127.5; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
