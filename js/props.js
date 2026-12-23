// 場面に置く物：薪の山、火口、バケツ、斧、マッチの火、湯気
import { THREE, U, lam, Build, jag, rng, col } from './common.js';
import { splitGeo, sticks, BED } from './fire.js';
import { WOODS, TINDERS } from './data.js';
export const BLOCK = [1.65, .367, -.9];
const SPOT = { round:[-1.45, -.7, .5], kindling:[.98, -.15, .1], mid:[1.0, -.72, -.05], log:[.92, -1.4, .1] };
export class Props {
  constructor(scene) {
    const g = this.g = new THREE.Group(); scene.add(g); this.mat = lam(); this.cache = {}; this.stacks = {}; this.key = {}; this.t = 0; this.fly = [];
    for (const k in SPOT) { const s = this.stacks[k] = new THREE.Group(); s.position.set(SPOT[k][0], 0, SPOT[k][1]); s.rotation.y = SPOT[k][2]; g.add(s); }
    const only = this.only = new THREE.Group(); g.add(only);
    const b = new Build(41); b.add(new THREE.CylinderGeometry(.13, .1, .17, 9, 1, true), 0xa8855a, { j:.18 }).add(new THREE.CylinderGeometry(.1, .1, .01, 9), 0x7a5c3c, { p:[0, -.08, 0] }).add(new THREE.TorusGeometry(.13, .012, 4, 9), 0x8a6a45, { p:[0, .085, 0], r:[Math.PI / 2, 0, 0] }); this.basket = b.mesh(lam({ side:THREE.DoubleSide })); this.basket.position.set(-.98, .09, -.06); only.add(this.basket);
    this.fluff = new THREE.Mesh(this.tuft(0xcfae78, .1), this.mat); this.fluff.position.set(-.98, .17, -.06); only.add(this.fluff);
    const c = new Build(42); c.add(new THREE.CylinderGeometry(.14, .11, .24, 10, 1, true), 0x7f8d94, { j:.05 }).add(new THREE.CylinderGeometry(.132, .132, .004, 10), 0x2c4a56, { p:[0, .08, 0], j:0 }).add(new THREE.TorusGeometry(.14, .007, 4, 12, Math.PI), 0x50585c, { p:[0, .11, 0], r:[-.9, 0, 0] }); this.bucket = c.mesh(lam({ side:THREE.DoubleSide })); this.bucket.position.set(-.85, .12, -1.5); only.add(this.bucket);
    const d = new Build(43); d.add(jag(new THREE.IcosahedronGeometry(.13, 1), .3, rng(4)), 0x6d6862, { s:[1.2, .45, 1] }).add(new THREE.BoxGeometry(.075, .022, .05), 0xb7a58a, { p:[0, .066, 0], r:[0, .5, 0], j:0 }).add(new THREE.BoxGeometry(.077, .014, .008), 0x4a2c24, { p:[.012, .066, .024], r:[0, .5, 0], j:0 }); this.box = d.mesh(); this.box.position.set(.62, .05, .72); only.add(this.box);
    // 斧
    const a = new Build(44); a.add(new THREE.BoxGeometry(.03, .5, .036), 0xa97c4c, { p:[0, .25, .0] }).add(new THREE.CylinderGeometry(.045, .018, .17, 4, 1), 0x8d959b, { p:[0, .0, -.07], r:[-Math.PI / 2, Math.PI / 4, 0], s:[.55, 1, 1.05] }); this.axe = a.mesh(lam({ spec:true, specular:0x888888, shininess:30 })); g.add(this.axe); this.restAxe();
    this.work = new THREE.Group(); this.work.position.set(...BLOCK); g.add(this.work); this.crack = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color:0x120b07 }));
    // マッチと小さな火
    this.match = new THREE.Group(); const st = new THREE.Mesh(new THREE.BoxGeometry(.0045, .0045, .075), new THREE.MeshLambertMaterial({ color:0xe2c79a })); st.position.z = .037; this.head = new THREE.Mesh(new THREE.SphereGeometry(.0055, 6, 5), new THREE.MeshLambertMaterial({ color:0x8c2f22 })); this.match.add(st, this.head); g.add(this.match);
    this.tip = new THREE.Mesh(new THREE.PlaneGeometry(.09, .15).translate(0, .045, 0), new THREE.ShaderMaterial({ transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, uniforms:{ uTime:U.uTime, k:{ value:0 }, lean:{ value:0 } }, vertexShader:`varying vec2 v; uniform float lean; void main(){ v=uv; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy; p.x+=lean*uv.y*uv.y*.07; gl_Position=projectionMatrix*p; }`, fragmentShader:`varying vec2 v; uniform float uTime,k; void main(){ vec2 p=v*vec2(2.,1.)-vec2(1.,.18); float h=p.y/(.62*k+.01); p.x+=.12*h*sin(uTime*13.+h*4.); float w=.42*sqrt(max(h,0.))*(1.-h)*1.9*k; float d=smoothstep(w,w*.25,abs(p.x))*step(0.,h)*step(h,1.); vec3 c=mix(vec3(.12,.25,1.)*.5,mix(vec3(1.,.66,.25),vec3(1.,.28,.04),h),smoothstep(.0,.25,h)); float gl=exp(-dot(p-vec2(0.,.2),p-vec2(0.,.2))*9.)*.22*k; gl_FragColor=vec4(c*d*3.2+vec3(1.,.4,.1)*gl,1.); }` })); this.tip.frustumCulled = false; this.tip.renderOrder = 13; g.add(this.tip); this.ml = new THREE.PointLight(0xffa050, 0, 3, 1.8); g.add(this.ml); this.hideMatch(); this.night(false);
    // 火口（焚火台の中）
    this.nest = new THREE.Group(); g.add(this.nest); this.nk = '';
  }
  tuft(c, R) { const b = new Build(5), r = rng(9); for (let i = 0; i < 26; i++) { const a = r() * 6.3, k = Math.sqrt(r()); b.add(new THREE.BoxGeometry(R * .9, .004, .005), new THREE.Color(c).multiplyScalar(.75 + r() * .5), { p:[Math.cos(a) * k * R * .5, r() * R * .5, Math.sin(a) * k * R * .5], r:[r() * .9, r() * 6, (r() - .5) * 1.1] }); } return b.geo(); }
  geo(kind, wood, v) { const k = kind + wood + v; if (this.cache[k]) return this.cache[k]; const w = WOODS[wood]; let g; if (kind === 'round') { const b = new Build(v + 3), n = 11; b.add(jag(new THREE.CylinderGeometry(.115, .122, .3, n, 1, true), .06, rng(v)), w.bark, { j:.2 }); for (const s of [1, -1]) { b.add(new THREE.CylinderGeometry(.115, .115, .004, n), w.wood, { p:[0, s * .15, 0], j:.05 }); b.add(new THREE.CylinderGeometry(.07, .07, .006, n), col(w.wood, .86), { p:[.006, s * .15, 0], j:.05 }); b.add(new THREE.CylinderGeometry(.03, .03, .009, 7), col(w.wood, .72), { p:[.01, s * .15, .004], j:.05 }); } g = b.geo(); } else g = kind === 'kindling' ? sticks(w) : splitGeo(kind, w); return this.cache[k] = g; }
  pile(stock) { // 在庫の数がそのまま見える
    for (const k in this.stacks) { const list = Object.entries(stock[k]).flatMap(([w, n]) => Array(Math.max(0, n)).fill(w)).slice(0, 18), key = list.join(); if (this.key[k] === key) continue; this.key[k] = key; const g = this.stacks[k]; g.clear(); const W = k === 'round' ? 5 : 4, sp = { round:.25, log:.17, mid:.12, kindling:.15 }[k], h = { round:.215, log:.125, mid:.08, kindling:.06 }[k], y0 = { round:.12, log:.065, mid:.04, kindling:.035 }[k];
      let i = 0, row = 0; const r = rng(7); while (i < list.length) { const n = Math.max(2, W - row); for (let c = 0; c < n && i < list.length; c++, i++) { const m = new THREE.Mesh(this.geo(k, list[i], i % 4), this.mat); m.castShadow = m.receiveShadow = true; m.position.set((c - (n - 1) / 2) * sp, y0 + row * h, (r() - .5) * .04); if (k === 'round') m.rotation.set(Math.PI / 2, r() * 3, 0); else m.rotation.set(0, Math.PI / 2, (r() - .5) * .3 - (k === 'log' || k === 'mid' ? .0 : 0)); g.add(m); } row++; } }
  }
  night(on) { this.only.visible = on; }
  tinder(id) { this.fluff.geometry.dispose(); this.fluff.geometry = this.tuft(TINDERS[id].col, .1); this.tcol = TINDERS[id].col; }
  restAxe() { this.axe.position.set(BLOCK[0] - .05, .4, BLOCK[2] + .03); this.axe.rotation.set(-.75, .9, 0); this.swing = null; }
  // 割る木を切り株に立てる
  stand(kind, wood, r = Math.random) {
    this.work.clear(); if (!kind) { this.item = null; return; } const g = this.geo(kind, wood, r() * 4 | 0), m = new THREE.Mesh(g, this.mat), H = { round:.3, log:.42, mid:.38 }[kind], R = { round:.115, log:.08, mid:.05 }[kind]; m.castShadow = true; if (kind !== 'round') m.rotation.z = Math.PI / 2; m.position.y = H / 2; this.work.add(m);
    const ang = (r() - .5) * 1.15, w = { round:.009, log:.007, mid:.005 }[kind], L = R * 1.75, cg = new Build(3), rr = rng(r() * 999 | 0); for (let i = 0; i < 5; i++) cg.add(new THREE.BoxGeometry(w * (1.2 - Math.abs(i - 2) * .3), .006, L / 5 * 1.1), 0xffffff, { p:[(rr() - .5) * w * .7, 0, (i - 2) * L / 5], r:[0, (rr() - .5) * .3, 0], j:0 }); this.crack.geometry.dispose(); this.crack.geometry = cg.geo(); this.crack.position.set(0, H + .003, 0); this.crack.rotation.y = ang; this.crack.scale.set(1, 1, 1); this.work.add(this.crack); this.item = { kind, wood, H, R, ang, m, prog:0 };
  }
  crackLine(cam) { const i = this.item, p = s => new THREE.Vector3(BLOCK[0] + Math.sin(i.ang) * s * i.R, BLOCK[1] + i.H, BLOCK[2] + Math.cos(i.ang) * s * i.R).project(cam); return [p(-1), p(0), p(1)]; }
  chop(cb) { this.swing = { t:0, cb, ang:this.item.ang, y:BLOCK[1] + this.item.H }; }
  halves(kind, wood, ang) { // 左右へ割れて飛ぶ
    const n = { round:'log', log:'mid', mid:'kindling' }[kind]; for (const s of [-1, 1]) for (let i = 0; i < (kind === 'round' ? 2 : 1); i++) { const m = new THREE.Mesh(this.geo(n, wood, i), this.mat); m.castShadow = true; m.position.set(BLOCK[0] + Math.cos(ang) * s * .05, BLOCK[1] + .2, BLOCK[2] - Math.sin(ang) * s * .05 + (i - .5) * .05); m.rotation.z = Math.PI / 2; this.g.add(m); this.fly.push({ m, vx:Math.cos(ang) * s * (1.1 + Math.random() * .5), vy:.9 + Math.random() * .5, vz:-Math.sin(ang) * s, w:s * (4 + Math.random() * 3), t:0 }); }
  }
  hideMatch() { this.match.visible = this.tip.visible = false; this.ml.intensity = 0; }
  hold(p, lit, k, lean) { this.match.visible = true; this.match.position.copy(p); this.match.rotation.set(-.35, .5, 0); this.tip.visible = lit; this.tip.position.copy(p); this.tip.material.uniforms.k.value = k; this.tip.material.uniforms.lean.value = lean; this.ml.position.copy(p).y += .06; this.ml.intensity = lit ? .55 * k * (.9 + .1 * Math.sin(U.uTime.value * 23)) : 0; this.head.material.color.set(lit ? 0x1a1210 : 0x8c2f22); }
  update(dt, f) {
    const s = this.swing; if (s) { s.t += dt / .2; const k = Math.min(1, s.t), e = k * k, up = 1 - e; this.axe.position.set(BLOCK[0], s.y + .012 + up * .62, BLOCK[2] + .07 + up * .28); this.axe.rotation.set(-1.45 + up * 1.5, 0, 0); this.axe.position.x += Math.sin(s.ang) * .02; if (s.t >= 1 && s.cb) { s.cb(); s.cb = null; } if (s.t > 3.2) this.restAxe(); }
    this.fly = this.fly.filter(o => { o.t += dt; o.vy -= 6.5 * dt; const p = o.m.position; p.x += o.vx * dt; p.y += o.vy * dt; p.z += o.vz * dt; o.m.rotation.x += o.w * dt; if (p.y < .06) { p.y = .06; o.vy *= -.25; o.vx *= .5; o.vz *= .5; o.w *= .4; } if (o.t > 1.5) { this.g.remove(o.m); return false; } return true; });
    const t = f.pieces.filter(p => p.kind === 'tinder'), key = t.map(p => p.id + p.tinder + Math.round(p.char * 4)).join(); if (key !== this.nk) { this.nk = key; this.nest.children.forEach(c => c.geometry.dispose()); this.nest.clear(); t.forEach((p, i) => { const m = new THREE.Mesh(this.tuft(new THREE.Color(TINDERS[p.tinder].col).multiplyScalar(1 - p.char * .9), .13), this.mat); m.position.set(((i % 3) - (t.length - 1) / 2) * .05, BED - .045 + i * .018, (i % 2) * .05 - .02); m.rotation.y = i * 1.7; this.nest.add(m); }); }
  }
}
