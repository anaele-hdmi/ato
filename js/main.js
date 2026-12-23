import { THREE, U, makeNoise } from './common.js';
import { Sky } from './sky.js'; import { World, WL, height } from './world.js'; import { Water } from './water.js'; import { Fire } from './fire.js'; import { Post } from './post.js'; import { Sound } from './audio.js';
import { newFire, add, step, applyIgnition, autoTend } from './sim.js';
const $ = i => document.getElementById(i), Q = new URLSearchParams(location.search), store = { get(k, d) { try { return JSON.parse(localStorage.getItem('takibi.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('takibi.' + k, JSON.stringify(v)); } catch {} } };
const cv = $('view'), r = new THREE.WebGLRenderer({ canvas:cv, antialias:false, powerPreference:'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false; r.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .1, 1200); U.uNoise.value = makeNoise();
const sky = new Sky(scene), world = new World(scene), water = new Water(scene), fire = new Fire(scene), post = new Post(r), snd = new Sound();
let hour = +(Q.get('h') ?? store.get('hour', 17.25)), speed = store.get('speed', 10), cloud = .42, uiOn = true, idle = 0, sleepAt = 0, sleepLen = 0, dim = 1, dead = false, soundOn = false, blowing = 0, fps = 0, ql = Q.has('q') ? +Q.get('q') : 1, t = 0, tend = 0, fr = 0;
// 火は育った状態から始める
const f = newFire({ wind:.7, hum:55, temp:9 }); for (const [k, w, n] of [['tinder', 'sugi', 2], ['kindling', 'sugi', 3]]) for (let i = 0; i < n; i++) add(f, k, w, 'asa'); while (!applyIgnition(f, .5, .1)); step(f, 90); add(f, 'mid', 'shira'); add(f, 'mid', 'nara'); for (let i = 0; i < 60; i++) { autoTend(f, {}, true); step(f, 20); }
// 視点：pos と向きを自由に動かす。goal へ滑らかに追従する
const seat = () => cam.aspect < .8 ? { x:0, y:1.02, z:3.5, yaw:0, pitch:.03 } : { x:0, y:1.02, z:3.7, yaw:0, pitch:-.027 };
const goal = {}, view = {}; let away = false; const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function resize() { const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, 2) * ql; r.setPixelRatio(pr); r.setSize(w, h, false); const W = Math.round(w * pr), H = Math.round(h * pr); post.size(W, H); water.size(W * .6, H * .6); cam.aspect = w / h; const p = cam.aspect; cam.fov = p < .8 ? 60 : p < 1.2 ? 50 : 40; cam.updateProjectionMatrix(); fire.uH.value = H / (2 * Math.tan(cam.fov * Math.PI / 360)); fire.vu.uRes.value.set(W >> 1, H >> 1); }
addEventListener('resize', () => { resize(); if (!away) Object.assign(goal, seat()); }); resize(); Object.assign(goal, seat()); Object.assign(view, goal);
// 操作：1本指で見回す、2本指で移動、つまんで前後、2回タップでそこへ歩く。薪の山に触れるとくべ、火を長押しすると吹く
const pts = new Map(), keys = new Set(); let moved = 0, multi = false, hold = 0, tapT = 0, tapN = 0;
function move(right, up, fwd, fly) { const s = Math.sin(goal.yaw), c = Math.cos(goal.yaw), h = fly ? Math.cos(goal.pitch) : 1; goal.x += right * c - fwd * s * h; goal.z += -right * s - fwd * c * h; goal.y += up + (fly ? fwd * Math.sin(goal.pitch) : 0); away = true; limit(); }
function limit() { const R = Math.hypot(goal.x, goal.z); if (R > 42) { goal.x *= 42 / R; goal.z *= 42 / R; } const r0 = Math.hypot(goal.x, goal.z); if (r0 < .75 && goal.y < 1.5) { const k = .75 / (r0 || 1); goal.x = r0 ? goal.x * k : 0; goal.z = r0 ? goal.z * k : .75; } goal.y = Math.max(ground(goal.x, goal.z) + .22, Math.min(22, goal.y)); }
const onJetty = (x, z) => Math.abs(x - 1.9) < .75 && z < -4.8 && z > -12.1, ground = (x, z) => onJetty(x, z) ? .03 : Math.max(WL, height(x, z));
function look(dx, dy) { const k = cam.fov * Math.PI / 180 / innerHeight * 1.15; goal.yaw += dx * k; goal.pitch = Math.max(-1.45, Math.min(1.5, goal.pitch + dy * k)); away = true; }
const ray = new THREE.Raycaster(), sph = (x, y, z, r) => new THREE.Sphere(V3(x, y, z), r), PILE = sph(-1.45, .22, -.7, .5), PIT = sph(0, .55, 0, .42);
function pick(x, y) { ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); const d = s => { const p = ray.ray.intersectSphere(s, V3()); return p ? p.distanceTo(cam.position) : 1e9; }, a = d(PIT), b = d(PILE); return a < 1e9 && a < b ? 'fire' : b < 1e9 ? 'pile' : ''; }
function walk(x, y) { pick(x, y); const o = ray.ray.origin, d = ray.ray.direction; for (let s = .3; s < 45; s += .08) { const X = o.x + d.x * s, Z = o.z + d.z * s; if (o.y + d.y * s < ground(X, Z)) { goal.x = X; goal.z = Z; goal.y = ground(X, Z) + 1.05; away = true; limit(); return; } } }
const mid = () => { const a = [...pts.values()]; return [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2, Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1])]; };
cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch {} if (!pts.size) { moved = 0; multi = false; } pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size > 1) { multi = true; clearTimeout(hold); blowing = 0; } else if (pick(e.clientX, e.clientY) === 'fire') hold = setTimeout(() => { if (moved < 8 && pts.size === 1) blowing = 1; }, 220); });
cv.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const m = pts.size === 2 && mid(), dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (blowing) return; const k = 6 / innerHeight;
  if (m) { const n = mid(); move(-(n[0] - m[0]) * k, (n[1] - m[1]) * k, (n[2] - m[2]) * k * 1.4, true); } else if (pts.size === 1 && !multi) { if (e.buttons & 2 || e.shiftKey) move(-dx * k, dy * k, 0); else look(dx, dy); } });
const upf = e => { if (!pts.delete(e.pointerId)) return; clearTimeout(hold); const was = blowing; if (!pts.size) blowing = 0; if (e.type !== 'pointerup' || moved > 8 || multi || was) return;
  if (pick(e.clientX, e.clientY) === 'pile') return feed(); if (e.timeStamp - tapT < 330) { clearTimeout(tapN); tapT = 0; return walk(e.clientX, e.clientY); } tapT = e.timeStamp; tapN = setTimeout(() => ui(!uiOn), 300); };
cv.addEventListener('pointerup', upf); cv.addEventListener('pointercancel', upf); cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('wheel', e => { e.preventDefault(); move(0, 0, -e.deltaY * .003, true); }, { passive:false });
const KM = { KeyW:[0, 0, 1], KeyS:[0, 0, -1], KeyA:[-1, 0, 0], KeyD:[1, 0, 0], KeyQ:[0, -1, 0], KeyE:[0, 1, 0], ArrowUp:[0, 0, 1], ArrowDown:[0, 0, -1], ArrowLeft:[-1, 0, 0], ArrowRight:[1, 0, 0] };
addEventListener('keydown', e => { if (e.target.tagName !== 'INPUT' && KM[e.code]) { e.preventDefault(); keys.add(e.code); } }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
$('home').onclick = () => { const s = seat(); s.yaw = Math.round(goal.yaw / (2 * Math.PI)) * 2 * Math.PI; Object.assign(goal, s); away = false; };
function ui(on) { uiOn = on; idle = 0; document.body.classList.toggle('quiet', !on); $('panel').inert = !on; }
for (const ev of ['pointerdown', 'keydown', 'input']) addEventListener(ev, () => { idle = 0; if (dead) { dead = false; sleepAt = 0; dim = 0; $('night').hidden = true; mark(); } });
const slider = $('time'); slider.addEventListener('input', () => { hour = (+slider.value + 12) % 24; });
const SP = [[1, '等倍'], [10, '10倍'], [480, '早回し']], SL = [0, 15, 30, 60];
function mark() { const L = SP.find(s => s[0] === speed)?.[1] ?? '10倍'; $('speed').textContent = L; $('speed').setAttribute('aria-label', '時間の速さ ' + L); $('sound').setAttribute('aria-pressed', soundOn); $('sleep').textContent = sleepAt ? `${Math.max(1, Math.ceil((sleepAt - Date.now()) / 6e4))}分` : '眠る'; $('home').hidden = !away; }
$('speed').onclick = () => { const i = SP.findIndex(s => s[0] === speed); speed = SP[(i + 1) % SP.length][0]; store.set('speed', speed); mark(); };
$('sound').onclick = () => { if (!snd.c) snd.start(); snd.c.resume(); soundOn = !soundOn; mark(); };
$('sleep').onclick = () => { sleepLen = SL[(SL.indexOf(sleepLen) + 1) % SL.length]; sleepAt = sleepLen ? Date.now() + sleepLen * 6e4 : 0; mark(); };
function feed() { if (f.pieces.filter(p => p.kind === 'mid' || p.kind === 'log').length >= 8) return say('台がいっぱいです'); add(f, 'mid', ['nara', 'shira', 'sakura', 'matsu'][Math.random() * 4 | 0]); setTimeout(() => { snd.thud(); fire.burst(14); }, 330); }
$('log').onclick = feed;
const bl = $('blow'), bs = v => e => { e.preventDefault(); blowing = v; }; bl.addEventListener('pointerdown', bs(1)); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) bl.addEventListener(e, bs(0)); bl.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); blowing = 1; } }); bl.addEventListener('keyup', () => blowing = 0); bl.addEventListener('contextmenu', e => e.preventDefault());
function say(s) { $('state').textContent = s; say.t = 2.5; }
const wind = U.uWind.value;
function frame(dt) {
  t += dt; const g = dt * speed; hour = (hour + g / 3600) % 24; U.uTime.value = t % 3600; idle += dt; if (uiOn && idle > 9 && !Q.has('ui')) ui(false);
  const gu = Math.sin(t * .13) * Math.sin(t * .071 + 2), ws = .6 + .45 * gu; wind.set(ws * .8, 0, ws * -.25); f.blow += (blowing - f.blow) * (1 - Math.exp(-dt * 6)); if (blowing && Math.random() < dt * 14 && f.emberT > .1) fire.burst(1, 1.1);
  const fg = Math.min(g, dt * 60); tend += fg; if (tend > 25) { tend = 0; autoTend(f, {}, true, ['nara', 'sakura', 'kashi'][Math.random() * 3 | 0]); if (f.P < .5) { const k = add(f, 'kindling', 'sugi'); k.lit = k.was = true; k.T = 1; } } step(f, fg);
  sky.update(hour, cloud); const night = Math.max(0, Math.min(1, (-sky.alt - 2) / 8)); fire.update(f, dt, wind); world.update(t, U.uFireK.value, night);
  if (keys.size) { const v = [0, 0, 0]; for (const k of keys) KM[k].forEach((n, i) => v[i] += n); move(v[0] * dt * 2.4, v[1] * dt * 1.6, v[2] * dt * 2.4); }
  { const e = 1 - Math.exp(-dt * 6), m = 1 - Math.exp(-dt * 3.2); for (const k of ['x', 'y', 'z']) view[k] += (goal[k] - view[k]) * m; for (const k of ['yaw', 'pitch']) view[k] += (goal[k] - view[k]) * e; }
  cam.position.set(view.x, Math.max(view.y, ground(view.x, view.z) + .2) + Math.sin(t * .5) * .005, view.z); cam.rotation.set(view.pitch, view.yaw + Math.sin(t * .11) * .004, 0, 'YXZ'); cam.updateMatrixWorld();
  if (sleepAt) { const left = (sleepAt - Date.now()) / 1000; dim = Math.max(0, Math.min(1, left / Math.min(120, sleepLen * 20))); if (left <= 0) { dead = true; $('night').hidden = false; } } else dim = Math.min(1, dim + dt * .6);
  snd.update(dt, { flame:f.flame, night, wind:ws, vol:soundOn ? .9 * dim : 0, pop:fire.pop, blow:f.blow, t }); fire.pop = 0;
  if (dead) return; fr++; if (fr % 2) fire.light.shadow.needsUpdate = true; if (fr < 3 || fr % (speed > 100 ? 2 : 12) === 0) sky.sun.shadow.needsUpdate = true; r.info.reset(); water.render(r, scene, cam); r.setRenderTarget(post.main); r.clear(); r.render(scene, cam);
  fire.vu.tZ.value = post.main.depthTexture; fire.vu.uNF.value.set(cam.near, cam.far); cam.getWorldDirection(fire.vu.uFwd.value); r.setRenderTarget(post.fx); r.setClearColor(0, 0); r.clear(); r.render(fire.vs, cam); post.finish(t, dim, 1.12 - .1 * night);
}
let last = 0, slow = 0, uiT = 0;
function loop(now) { requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (document.hidden) return; const dt = Math.min(.05, raw || .016); frame(dt); if (raw < .5) fps += (1 / raw - fps) * .05;
  // 重い端末では解像度を下げて滑らかさを優先する
  if (!Q.has('q')) { slow = fps < 27 && t > 4 ? slow + dt : Math.max(0, slow - dt); if (slow > 2.5 && ql > .45) { ql *= .82; slow = -3; resize(); } }
  uiT += dt; if (uiT > .25) { uiT = 0; const h = Math.floor(hour), m = Math.floor((hour - h) * 60); $('clock').textContent = `${h}:${String(m).padStart(2, '0')}`; if (document.activeElement !== slider || !pts.size) slider.value = (hour + 12) % 24; slider.setAttribute('aria-valuetext', $('clock').textContent); say.t = (say.t || 0) - .25; if (say.t <= 0) $('state').textContent = ''; mark(); if (Math.random() < .05) store.set('hour', hour); if (Q.has('fps')) $('state').textContent = `${fps.toFixed(0)}fps q${ql.toFixed(2)} ${r.info.render.calls}c ${(r.info.render.triangles / 1000) | 0}k`; } }
window.dbg = { cam, blowing:() => blowing, frame, f, view, goal, set:h => hour = h, r, fire }; mark(); ui(true); if (!store.get('seen', 0)) { say('薪の山に触れると、くべる。\n火を長く押すと、息を吹く。\n指で見回し、二本指で歩く。'); say.t = 11; store.set('seen', 1); } $('load').remove(); if (!Q.has('still')) requestAnimationFrame(n => { last = n; loop(n); });
