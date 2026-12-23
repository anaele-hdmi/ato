// 湖畔。x:右 y:上 z:手前。焚火は原点、水辺は z=-6 あたりから奥へ。
import { THREE, U, SKY_GLSL, lam, Build, jag, rng, fbm, noise2, col } from './common.js';
export const WL = -.42;
const bump = (x, z, a, b, r) => r - Math.hypot((x - a) * .7, z - b);
export function water(x, z) { // 正なら水の中（岸からのおおよその距離）
  let w = Math.min(-6.1 - z + 1.3 * Math.sin(x * .16 + .6) + (fbm(x * .22 + 5, z * .22) - .5) * 3 - .012 * x * x, z + 118 + 12 * Math.sin(x * .035) + (fbm(x * .06, 3) - .5) * 26);
  w = Math.min(w, -bump(x, z, -46, -52, 17) + (fbm(x * .1, z * .1) - .5) * 9, -bump(x, z, 40, -76, 15) + (fbm(x * .1 + 9, z * .1) - .5) * 9, -bump(x, z, 13.5, -39, 2.6) + (fbm(x * .4, z * .4) - .5) * 2);
  return w;
}
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function height(x, z) {
  const w = water(x, z), n = fbm(x * .3, z * .3) - .5;
  if (w > 0) return WL - .03 - 4.5 * (1 - Math.exp(-w * .055)) - .1 * n * ss(0, 2, w);
  const d = -w, r = Math.hypot(x, z), far = ss(9, 34, r);
  return WL + (-WL) * ss(0, 2.6, d) + n * .5 * ss(3.2, 8, r) + far * (Math.min(d, 70) * .11 + (fbm(x * .05, z * .05) - .5) * 5 * ss(4, 20, d));
}
export class World {
  constructor(scene) { const g = this.g = new THREE.Group(); scene.add(g); this.terrain(); this.mountains(); this.trees(); this.ground(); this.jetty(); this.camp(); this.mistLayer(); }
  put(m, reflect = true) { if (reflect) m.traverse(o => o.layers.enable(1)); this.g.add(m); return m; }
  terrain() {
    const S = 132, R = 74, p = [], c = [], pt = (i, j) => { const r = i === 0 ? 0 : 1.0 * i * .34 * Math.exp(i * .0315) , a = (j + (i % 2) * .5) / S * Math.PI * 2, k = i > 14 ? 1 + (noise2(i * 7.3, j * 3.1) - .5) * .05 : 1, x = Math.cos(a) * r * k, z = Math.sin(a) * r * k; return [x, height(x, z), z]; };
    const grid = Array.from({ length:R + 1 }, (_, i) => Array.from({ length:S + 1 }, (_, j) => pt(i, j % S))), T = new THREE.Color(), cs = { sand:col(0xa08e74), wet:col(0x5b5044), dirt:col(0x7a6248), grass:col(0x8a8046), moss:col(0x55643a), bed:col(0x4d5a4e) };
    const tri = (a, b, d) => { const x = (a[0] + b[0] + d[0]) / 3, z = (a[2] + b[2] + d[2]) / 3, w = water(x, z), r = Math.hypot(x, z), n = fbm(x * .35 + 40, z * .35);
      if (w > 0) T.copy(cs.wet).lerp(cs.bed, ss(0, 6, w)); else { T.copy(cs.wet).lerp(cs.sand, ss(0, .7, -w)); T.lerp(cs.grass, ss(2.2, 5, -w + n * 2)); T.lerp(cs.moss, ss(.42, .62, n) * ss(3, 7, -w)); T.lerp(cs.dirt, 1 - ss(1.6, 3.8, r + (n - .5) * 3)); }
      T.multiplyScalar(.9 + .2 * noise2(x * 5.1, z * 5.1)); for (const q of [a, b, d]) { p.push(...q); c.push(T.r, T.g, T.b); } };
    for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = grid[i][j], b = grid[i][j + 1], d = grid[i + 1][j], e = grid[i + 1][j + 1]; if (i % 2) { tri(a, b, e); tri(a, e, d); } else { tri(a, b, d); tri(b, e, d); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, lam()); m.receiveShadow = true; this.put(m);
  }
  mountains() {
    for (const [R, H, c1, c2, seed, base] of [[205, 34, 0x3c4b3c, 0x59593c, 3, 9], [300, 78, 0x3b4a55, 0x50584f, 11, 12], [450, 165, 0x44525f, 0x5c6570, 23, 20]]) {
      const N = 130, M = 7, p = [], c = [], A = col(c1), B = col(c2), S = col(0xdfe6ee), T = new THREE.Color();
      const ridge = a => { const v = 1 - Math.abs(fbm(a * 2.6 + seed, seed * 1.7, 5) * 2 - 1); return base + H * Math.pow(v, 2.2) * (1 + .5 * noise2(a * 1.3 + seed, 5)) * (seed === 23 ? .45 + .8 * Math.exp(-Math.pow((a + .16) * 2.6, 2)) : 1); };
      const pt = (i, j) => { const a = (i / N - .5) * Math.PI * 2, k = j / M, h = ridge(a) + (base + H * .35 - ridge(a)) * ss(2.5, 3.14, Math.abs(a)), jx = (noise2((i % N) * 3.7, j * 9.1 + seed) - .5), r = R + (1 - k) * -H * .75 + jx * H * .3; return [Math.sin(a + jx * .012) * r, -3 + h * Math.pow(k, 1.15) * (1 + (k < 1 ? jx * .3 : 0)), -Math.cos(a) * r]; };
      const tri = (a, b, d) => { const y = (a[1] + b[1] + d[1]) / 3; T.copy(A).lerp(B, noise2(a[0] * .07, y * .2)); if (seed === 23) T.lerp(S, ss(78, 104, y + noise2(a[0] * .09, a[2]) * 34)); for (const q of [a, b, d]) { p.push(...q); c.push(T.r, T.g, T.b); } };
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = pt(i, j), b = pt(i + 1, j), d = pt(i, j + 1), e = pt(i + 1, j + 1); if ((i + j) % 2) { tri(a, b, d); tri(b, e, d); } else { tri(a, b, e); tri(a, e, d); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); this.put(new THREE.Mesh(g, lam({ side:THREE.DoubleSide })));
    }
  }
  inst(geo, mat, list, shadow, reflect = true) {
    const m = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    list.forEach((t, i) => { M.compose(new THREE.Vector3(...t.p), q.setFromEuler(e.set(t.tx || 0, t.r, t.tz || 0)), new THREE.Vector3(...(t.s.length ? t.s : [t.s, t.s, t.s]))); m.setMatrixAt(i, M); m.setColorAt(i, t.c); });
    m.castShadow = shadow; m.receiveShadow = shadow; m.frustumCulled = false; return this.put(m, reflect);
  }
  trees() {
    const r = rng(42), con = seed => { const b = new Build(seed), rr = rng(seed + 90); b.add(new THREE.CylinderGeometry(.012, .022, .3, 5), 0x4b3a2c, { p:[0, .12, 0] }); const n = 6;
      for (let i = 0; i < n; i++) { const k = i / (n - 1), R = .19 * (1 - k * .86), h = .3 - k * .1; b.add(jag(new THREE.ConeGeometry(R, h, 7, 1, true), .28, rr), new THREE.Color(.62 + k * .3, .66 + k * .3, .6 + k * .25), { p:[(rr() - .5) * .012, .2 + k * .68, 0], r:[(rr() - .5) * .12, rr() * 6, (rr() - .5) * .12], j:.16 }); } return b.geo(); };
    const bir = (seed, N = 13, S = 1) => { const b = new Build(seed), rr = rng(seed + 50); for (let i = 0; i < 5; i++) b.add(new THREE.CylinderGeometry(.011 - i * .0014, .0125 - i * .0014, .17, 6), i % 2 ? 0xd9d4c8 : 0xe6e1d6, { p:[Math.sin(i * .9 + seed) * .008, .085 + i * .168, 0], r:[0, i, (rr() - .5) * .06] });
      for (let i = 0; i < 5; i++) b.add(new THREE.BoxGeometry(.013, .006, .024), 0x2f2b28, { p:[0, .08 + rr() * .4, .001], r:[0, rr() * 6, 0] });
      for (let i = 0; i < N; i++) { const a = rr() * 6.3, k = rr(), R = (N > 20 ? .25 * Math.sqrt(rr()) : .2) * Math.sin(Math.PI * (.2 + k * .75)); b.add(jag(new THREE.IcosahedronGeometry((.075 + rr() * .05) * S, 0), .5, rr), new THREE.Color().setHSL(.115 + rr() * .035, .72, .4 + rr() * .1), { p:[Math.cos(a) * R, .45 + k * .52, Math.sin(a) * R], s:[1.1, .8, 1.1], r:[rr(), rr(), rr()], j:.14 }); } return b.geo(); };
    const cg = [con(1), con(2), con(3)], bg = [bir(1), bir(2), bir(3, 95, .42)], cl = [[], [], []], bl = [[], [], []], tc = () => r() < .16 ? new THREE.Color().setHSL(.105 + r() * .03, .55, .36) : new THREE.Color().setHSL(.26 + r() * .1, .26 + r() * .14, .13 + r() * .08);
    const ok = (x, z) => water(x, z) < -1.6;
    for (let i = 0, n = 0; i < 9000 && n < 860; i++) { const a = r() * Math.PI * 2, R = 9 + Math.pow(r(), .72) * 170, x = Math.sin(a) * R, z = -Math.cos(a) * R; if (!ok(x, z) || fbm(x * .06 + 3, z * .06) < .36) continue; if (R < 26 && z < 5 && Math.abs(x) < 5.2) continue; n++;
      const edge = -water(x, z); if (edge < 14 && r() < .26) bl[n % 2].push({ p:[x, height(x, z) - .1, z], r:r() * 6, s:[8, 7 + r() * 5, 8], c:col(0xffffff, .85 + r() * .3) }); else { const h = 6 + r() * 8; cl[n % 3].push({ p:[x, height(x, z) - .3, z], r:r() * 6, s:[h * .95, h, h * .95], c:tc() }); } }
    for (const [x, z, s, k] of [[-2.05, -4.9, 6.6, 2], [-3.7, -5.6, 8.4, 2], [4.6, -4.4, 8, 2]]) bl[k].push({ p:[x, height(x, z) - .05, z], r:x * 2, s:[8, s, 8], c:col(0xffffff) });
    for (const [x, z, s, k] of [[6.4, -2.4, 11, 0], [-6.2, -3.2, 12, 1], [8.2, -5.0, 9, 2], [-8, -.4, 13, 2]]) cl[k].push({ p:[x, height(x, z) - .2, z], r:x, s:[s * .9, s, s * .9], c:tc() });
    const cm = lam({ sway:.012, side:THREE.DoubleSide }), bm = lam({ sway:.014 }); const near = t => Math.hypot(t.p[0], t.p[2]) < 19, both = (g, m, l) => { for (const [L, s] of [[l.filter(near), true], [l.filter(t => !near(t)), false]]) if (L.length) this.inst(g, m, L, s); }; // 影は近くの木だけ
    cg.forEach((g, i) => both(g, cm, cl[i])); bg.forEach((g, i) => both(g, bm, bl[i]));
  }
  ground() {
    const r = rng(5), rock = jag(new THREE.IcosahedronGeometry(1, 1), .5, r), rl = [], gl = [], wl = []; new THREE.Color();
    { const n = rock.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i += 3) a.fill(.85 + r() * .3, i * 3, i * 3 + 9); rock.setAttribute('color', new THREE.BufferAttribute(a, 3)); rock.computeVertexNormals(); }
    for (let i = 0; i < 1500 && rl.length < 230; i++) { const x = (r() - .5) * 44, z = -13 + r() * 20, w = water(x, z), R = Math.hypot(x, z); if (R < 2.3 || w > 2 || (w < -2.4 && r() < .8)) continue; if (Math.abs(x) < 1.2 && z > 0) continue; const s = .05 + Math.pow(r(), 3.5) * .55; rl.push({ p:[x, height(x, z) + s * .1, z], r:r() * 6, tx:r(), s:[s * 1.2, s * .75, s], c:new THREE.Color().setHSL(.07 + r() * .5, .06, .27 + r() * .16) }); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + .2, s = .1 + r() * .05; rl.push({ p:[Math.cos(a) * .62, height(0, 0) + .03, Math.sin(a) * .62], r:r() * 6, s:[s * 1.2, s * .8, s], c:col(0x77716a, .8 + r() * .4) }); }
    this.inst(rock, lam(), rl, true);
    const bl = (h, w, seed) => { const b = new Build(seed), q = rng(seed); for (let i = 0; i < 7; i++) { const g = new THREE.BufferGeometry(), a = q() * 6.3, d = .03 + q() * .05, H = h * (.6 + q() * .5), l = .1 + q() * .22; const x = Math.cos(a), z = Math.sin(a); g.setAttribute('position', new THREE.Float32BufferAttribute([x * d - z * w, 0, z * d + x * w, x * d + z * w, 0, z * d - x * w, x * (d + l * H), H, z * (d + l * H)], 3)); b.add(g, new THREE.Color(.8 + q() * .4, .8 + q() * .35, .8), {}); } return b.geo(); };
    for (let i = 0; i < 14000 && gl.length < 2600; i++) { const a = r() * 6.3, R = 1.9 + Math.pow(r(), .8) * 19, x = Math.cos(a) * R, z = Math.sin(a) * R, w = water(x, z); if (w > -1.8 || fbm(x * .35 + 40, z * .35) < .35 || (R < 2.6 && r() < .5)) continue; const s = .5 + r() * .9; gl.push({ p:[x, height(x, z) - .01, z], r:r() * 6, s:[s, s * (.7 + r() * .8), s], c:new THREE.Color().setHSL(.115 + r() * .08, .42, .24 + r() * .17) }); }
    for (let i = 0; i < 6000 && wl.length < 330; i++) { const x = (r() - .5) * 40, z = -4 - r() * 9, w = water(x, z); if (w > .9 || w < -.5 || Math.abs(x) < 2.3 || fbm(x * .4, 8) < .46) continue; wl.push({ p:[x, Math.min(height(x, z), WL), z], r:r() * 6, s:[1, 1 + r() * .7, 1], c:new THREE.Color().setHSL(.11 + r() * .03, .4, .33 + r() * .1) }); }
    const lf = new Build(31); { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -1, -.6, .25, 0, 0, .06, 1, 0, 0, -1, 0, .06, 1, .6, .2, 0], 3)); lf.add(g, 0xffffff, { j:.1 }); } const ll = []; for (let i = 0; i < 900; i++) { const a = r() * 6.3, R = .75 + Math.pow(r(), .7) * 9, x = Math.cos(a) * R - .6, z = Math.sin(a) * R - .5; if (water(x, z) > -.15 || Math.hypot(x, z) < .8) continue; const s = .022 + r() * .024; ll.push({ p:[x, height(x, z) + .012, z], r:r() * 6, tx:(r() - .5) * .7, s, c:new THREE.Color().setHSL(.045 + r() * .09, .75, .3 + r() * .2) }); } this.inst(lf.geo(), lam({ side:THREE.DoubleSide }), ll, false, false);
    const gm = lam({ sway:.35, side:THREE.DoubleSide }); this.inst(bl(.3, .009, 3), gm, gl, false, false); this.inst(bl(1.15, .012, 8), lam({ sway:.05, side:THREE.DoubleSide }), wl, false);
  }
  jetty() {
    const b = new Build(9), r = rng(4), X = 1.9; for (let i = 0; i < 25; i++) b.add(new THREE.BoxGeometry(1.05 + r() * .06, .045, .25), [0x7d6a55, 0x6f5e4b, 0x8a7862][i % 3], { p:[X + (r() - .5) * .04, .0 + (r() - .5) * .012, -5.1 - i * .28], r:[0, (r() - .5) * .03, 0] });
    for (const s of [-1, 1]) { b.add(new THREE.BoxGeometry(.07, .1, 7), 0x57483a, { p:[X + s * .4, -.07, -8.4] }); for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(.05, .055, 2.2, 6), 0x4d4034, { p:[X + s * .5, -.86 + (i === 3 ? .3 : 0), -5.9 - i * 1.9] }); }
    this.put(b.mesh());
    const o = new Build(12), P = [], hull = (t, s) => { const w = .52 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t), 2.6))), y = .3 + .16 * t * t; return [[s * w * .55, .0 + .1 * t * t, t * 1.5], [s * w, y, t * 1.62]]; };
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const [a, c] = hull(i / 4 - 1, s), [d, e] = hull((i + 1) / 4 - 1, s); P.push(...a, ...d, ...c, ...c, ...d, ...e); const m = [0, a[1], a[2]], n = [0, d[1], d[2]]; P.push(...a, ...m, ...d, ...d, ...m, ...n); }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.add(hg, 0x3f5a5e, { j:.1 }); for (const z of [-.7, .1, .8]) o.add(new THREE.BoxGeometry(.86, .035, .2), 0x9a7c58, { p:[0, .24, z] }); o.add(new THREE.CylinderGeometry(.014, .014, 1.9, 5), 0xa98a62, { p:[.12, .34, 0], r:[Math.PI / 2, 0, .09] });
    this.boat = this.put(o.mesh(lam({ side:THREE.DoubleSide }))); this.boat.position.set(.55, WL - .1, -9.6); this.boat.rotation.y = .22;
  }
  camp() {
    const t = new Build(6), W = 1.15, H = 1.5, L = 1.25, q = (a, b, c, d) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); return g; };
    t.add(q([-W, 0, L], [-W, 0, -L], [0, H, -L], [0, H, L]), 0xb9a276).add(q([W, 0, -L], [W, 0, L], [0, H, L], [0, H, -L]), 0xc4ad80).add(q([-W, 0, -L], [W, 0, -L], [0, H, -L], [0, H, -L]), 0xa99368).add(q([-W, 0, L], [-.35, 0, L], [0, H, L], [0, H, L]), 0xc4ad80).add(q([W, 0, L], [0, H, L], [.35, 0, L], [.35, 0, L]), 0xb9a276);
    t.add(new THREE.CylinderGeometry(.018, .018, H + .12, 5), 0x6a5038, { p:[0, H / 2, L + .02] }); const m = this.put(t.mesh(lam({ side:THREE.DoubleSide }))); m.position.set(-3.7, height(-3.7, -1.5), -1.5); m.rotation.y = .75;
    this.tent = new THREE.PointLight(0xffa552, 0, 5, 2); this.tent.position.set(-3.6, .55, -1.4); this.g.add(this.tent);
    const p = new Build(15), r = rng(3); for (let i = 0; i < 13; i++) { const row = i < 6 ? 0 : i < 10 ? 1 : 2, k = i - [0, 6, 10][row]; p.add(new THREE.CylinderGeometry(.068, .074, .42, 6, 1), [0x6b513c, 0xc79a68, 0x5b4636][i % 3], { p:[(k - (5 - row) / 2) * .15, .07 + row * .125, r() * .05], r:[Math.PI / 2, r() * 3, 0], j:.14 }); }
    const pm = this.put(p.mesh()); pm.position.set(-1.45, 0, -.7); pm.rotation.y = .5;
    const s = new Build(21); s.add(new THREE.CylinderGeometry(.2, .23, .36, 9), 0x6a5240, { p:[0, .18, 0], j:.15 }).add(new THREE.CylinderGeometry(.185, .185, .015, 9), 0xcaa270, { p:[0, .367, 0] }).add(new THREE.BoxGeometry(.03, .44, .035), 0xa97c4c, { p:[.05, .6, 0], r:[0, 0, -.32] }).add(new THREE.BoxGeometry(.17, .075, .03), 0x8d959b, { p:[-.03, .42, 0], r:[0, 0, -.32] });
    const sm = this.put(s.mesh()); sm.position.set(1.65, 0, -.9); sm.rotation.y = -.5;
  }
  mistLayer() {
    const mat = this.mistMat = new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide, uniforms:U, vertexShader:`varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader:`varying vec2 vU; varying vec3 vW; ${SKY_GLSL} void main(){ vec2 p=vec2(vW.x*.011+uTime*.0035+vW.z*.13,vU.y*.32); float n=texture2D(uNoise,p).r*.65+texture2D(uNoise,p*2.7-uTime*.002).g*.35; float a=smoothstep(.36,.78,n)*pow(1.-vU.y,1.6)*smoothstep(0.,.08,vU.x)*smoothstep(1.,.92,vU.x)*uMist*.85; vec3 d=normalize(vW-cameraPosition); gl_FragColor=vec4(skyBase(vec3(d.x,.03,d.z))*1.04+uAmb*.04,a); }` });
    [[-24, 2.6, 80], [-42, 4.5, 130], [-68, 7, 190], [-100, 10, 250]].forEach(([z, h, w], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(0, WL + h / 2, z); m.renderOrder = 6 - i; this.g.add(m); });
  }
  update(t, fireK, night) { this.boat.position.y = WL - .1 + Math.sin(t * .7) * .018; this.boat.rotation.z = Math.sin(t * .55) * .025; this.boat.rotation.x = Math.sin(t * .43 + 1) * .012; this.tent.intensity = night * 1.1 * (1 + .04 * Math.sin(t * 7)); }
}
