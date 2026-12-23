// 一夜を過ごす：割る、組む、着ける、世話する、消す。物に触れて進める
import { THREE, U } from './common.js';
import { BED } from './fire.js'; import { BLOCK } from './props.js';
import { WOODS, TINDERS } from './data.js';
import { STACKS, add, applyIgnition, sparkChance, sparkCatch, douse, isHot, autoTend, poke } from './sim.js';
import { NAME, NEXT, total, firstWood, strike, bite, split, autoSplit, nextUp, rub } from './craft.js';
const $ = i => document.getElementById(i), V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const n0 = f => f.flameP > .02;
export const TOOLS = { match:'マッチ', ferro:'火打ち棒', torch:'ガストーチ' };
export class Night {
  constructor(x) { Object.assign(this, x); this.on = false; this.act = ''; this.lab = new Map(); this.m = null; this.ac = 0; }
  begin(n) { this.n = n; this.on = true; this.act = ''; this.auto = false; this.checked = false; this.gone = !!n.gone; this.fp = undefined; this.trend = 0; this.cue = 0; this.props.night(true); this.props.tinder(n.prep.tinder); this.picked = false; this.stage(); this.props.pile(n.stock); $('labels').hidden = false; }
  end() { this.on = false; this.act = ''; this.props.night(false); this.props.hideMatch(); this.props.stand(null); $('labels').hidden = true; $('stand').hidden = true; $('guide').style.opacity = $('trail').style.opacity = 0; this.m = null; }
  leave() { this.act = ''; this.props.hideMatch(); this.m = null; $('stand').hidden = true; $('guide').style.opacity = $('trail').style.opacity = 0; }
  // ── 薪割り
  goChop() { this.act = 'chop'; const p = this.cam.aspect < .8; this.pose({ x:BLOCK[0], y:p ? 1.62 : 1.45, z:BLOCK[2] + (p ? 1.05 : .95), yaw:0, pitch:p ? -.78 : -.72 }); if (!this.props.item) this.stage(); this.choose(); if (!this.n.splits) this.say('白い線を、上から下へ。\n指で、すばやくなぞる。', 9); }
  stage() { const s = this.n.stock; if (!(this.picked && s[this.kind]?.[this.wood] > 0)) { this.picked = false; [this.kind, this.wood] = nextUp(s); } const w = this.wood; // 自分で選んだ木は、なくなるまで続ける
    this.props.stand(this.kind, w); this.choose(); }
  choose() { // 次に立てる木
    const e = $('stand'); e.hidden = this.act !== 'chop'; if (e.hidden) return; const s = this.n.stock, o = []; for (const k of ['round', 'log', 'mid']) for (const w in s[k]) if (s[k][w] > 0) o.push([k, w, s[k][w]]);
    e.replaceChildren(...o.map(([k, w, c]) => { const b = document.createElement('button'); const on = k === this.kind && w === this.wood; b.textContent = `${WOODS[w].name}の${NAME[k]} ${c}${on ? ` → ${NAME[NEXT[k]]}` : ''}`; b.setAttribute('aria-pressed', on); b.onclick = () => { this.picked = true; this.kind = k; this.wood = w; this.stage(); }; return b; }), Object.assign(document.createElement('button'), { textContent:'まとめて割る', onclick:() => { const c = autoSplit(this.n.stock); this.say(c ? '' : 'もう足りている'); if (c) { this.snd.thud(); this.n.byHand = false; } this.stage(); } }));
  }
  swipeChop(a, b, sec) {
    const it = this.props.item; if (!it || this.props.swing?.cb) return; const W = innerWidth, H = innerHeight, sc = v => [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H], [c0, c, c1] = this.props.crackLine(this.cam).map(sc), len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < H * .06) return;
    let d = Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(c1[1] - c0[1], c1[0] - c0[0])) * 180 / Math.PI % 180; d = Math.min(d, 180 - d); const off = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / len / (Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) / 2), cr = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * Math.sign(b[1] - a[1] || 1), r = strike({ angle:d, off, speed:len / H / Math.max(.02, sec), side:Math.sign(cr) }); this.last = { d, off, r };
    this.props.chop(() => { const g = bite(r.q, it.kind, it.wood); this.missed = r.q < .4; it.prog += g; this.snd.thud(); if (r.why) this.say(r.why, 1.6); if (it.prog >= 1) { this.snd.crack(); split(this.n.stock, it.kind, it.wood); this.n.splits++; if (r.q > .72) this.n.clean++; this.props.halves(it.kind, it.wood, it.ang); this.stage(); } else if (g) this.props.crack.scale.set(1 + it.prog * 2.2, 1, 1.05); });
  }
  // なぞる線（木口の割れ目の延長）を画面に描き、手本の点を上から下へ走らせる
  line() { if (!this.props.item) return null; const sc = v => [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; let [a, c, b] = this.props.crackLine(this.cam).map(sc); if (a[1] > b[1]) [a, b] = [b, a]; const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1, u = [d[0] / l, d[1] / l]; return { a, b, c, u, l }; }
  crossed(p, q) { const L = this.line(); if (!L) return false; const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy); return len > innerHeight * .1 && (dx * (q[0] - L.c[0]) + dy * (q[1] - L.c[1])) / len > L.l * .45; }
  trail(x, y, first) { if (first) this.tr = []; (this.tr ||= []).push([x, y]); this.trT = 1; }
  guideLine(dt) {
    const g = $('guide'), on = this.act === 'chop' && !this.props.swing?.cb && this.props.item; $('trail').setAttribute('points', (this.tr || []).map(p => p.join()).join(' ')); this.trT = Math.max(0, (this.trT || 0) - dt * 1.4); $('trail').style.opacity = this.act === 'chop' ? this.trT : 0; g.style.opacity = on ? 1 : 0; if (!on) return;
    const { a, b, u, l } = this.line(), H = innerHeight, m = H * .085, p = [a[0] - u[0] * m, a[1] - u[1] * m], q = [b[0] + u[0] * m, b[1] + u[1] * m]; const set = (e, o) => { for (const k in o) e.setAttribute(k, o[k].toFixed(1)); }; set($('g1'), { x1:p[0], y1:p[1], x2:q[0], y2:q[1] });
    this.gt = ((this.gt || 0) + dt / 1.7) % 1; const k = Math.min(1, this.gt / .42), e = k * k, show = this.n.splits < 6 || this.missed; set($('g2'), { cx:p[0] + (q[0] - p[0]) * e, cy:p[1] + (q[1] - p[1]) * e }); $('g2').style.opacity = show ? Math.min(1, this.gt * 12) * (1 - Math.max(0, (this.gt - .42) / .2)) : 0; set($('g3'), { cx:p[0], cy:p[1] });
  }
  // ── 着火
  goLight() { const f = this.n.fire; if (f.flameP > .02) return; if (!f.pieces.length) return this.say('まだ何も組んでいない。'); if (this.n.tool === 0) return this.say('マッチがもうない。'); this.act = 'light'; const p = this.cam.aspect < .8; this.pose({ x:0, y:p ? 1.12 : .98, z:p ? 1.0 : 1.0, yaw:0, pitch:p ? -.62 : -.55 }); this.say({ match:'指ですばやく擦る。\n火がついたら、離さずに火口へ。', ferro:'火口のそばで、\n何度もすばやく擦る。', torch:'火口を長く押す。' }[this.n.prep.tool], 7); if (!f.pieces.some(p => p.kind === 'tinder')) this.say('火口がない。これでは着きにくい。', 5); }
  at(x, y) { // 指の位置を火口の高さの面へ
    const r = this.ray; r.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), this.cam); const o = r.ray.origin, d = r.ray.direction, k = d.y < -.05 ? (BED + .07 - o.y) / d.y : 1.4; const p = V(o.x + d.x * k, BED + .07, o.z + d.z * k), R = Math.hypot(p.x, p.z); if (R > .24) p.y += Math.min(.2, (R - .24) * 1.2); if (R > .8) { p.x *= .8 / R; p.z *= .8 / R; } return p; }
  drag(x, y, speed, dt, down) {
    const n = this.n, f = n.fire, p = this.at(x, y), tool = n.prep.tool; if (down) { this.m = { lit:false, peak:0, life:1, ex:0, p, done:false }; return; } const m = this.m; if (!m || m.done) return; m.p = p; m.peak = Math.max(m.peak * .9, speed);
    if (tool === 'match' && !m.lit) { m.run = speed > .9 ? (m.run || 0) + speed * dt : 0; if (m.run > .09) { const r = rub(m.peak); if (r.ok) { m.lit = true; n.tool--; n.used++; this.snd.burst(2600, .7, .3, .4); } else if (r.broke) { n.tool--; n.used++; m.done = true; this.say(r.why); this.props.hideMatch(); } } }
    if (tool === 'ferro' && speed > 1.2) { m.run = (m.run || 0) + speed * dt; if (m.run > .16) { m.run = 0; const near = clamp(1.25 - Math.hypot(p.x, p.z) / .22, 0, 1); this.snd.burst(5200, 1, .16, .06); this.fire.sparkAt(p, 9); n.used++; if (Math.random() < sparkChance(f, near * clamp(speed / 3.5, .3, 1)) * .3 && sparkCatch(f)) this.caught(); } }
  }
  release() { const m = this.m; if (m && !m.lit && !m.done && this.n.prep.tool === 'match' && m.peak > .15) this.say('擦りが弱い'); this.m = null; this.props.hideMatch(); }
  caught() { const n = this.n; this.say('火が移った。\n細い薪で育てる。', 6); this.cue = 7; this.pace(4); n.how = n.prep.tool; if (this.m) this.m.done = true; this.props.hideMatch(); setTimeout(() => { if (this.act === 'light') this.act = ''; }, 900); /* 火のそばに留まって育てる */ }
  // ── 育てる：火の様子を言葉で伝える
  guide(dt, f) {
    if (this.act || !n0(f)) { return; } const sum = (k, g) => f.pieces.filter(p => p.kind === k).reduce((a, p) => a + g(p), 0), burn = k => sum(k, p => p.lit ? p.b * Math.min(1, p.m / p.m0 * 2) : 0), kin = sum('kindling', p => p.m > p.m0 * .3 ? 1 : 0), mid = burn('mid') + burn('log') * 1.5, d = f.flameP - (this.fp ?? f.flameP); this.trend = (this.trend || 0) * Math.exp(-dt / 3) + d; this.fp = f.flameP; this.cue = (this.cue || 0) - dt;
    if (!this.n.grown && mid > .9) { this.n.grown = true; this.pace(10); this.say('火が落ち着いた。', 5); this.cue = 20; return; }
    if (f.blow > .75 && f.P < 5) { if (this.warned !== 1) { this.warned = 1; this.say('息が強すぎる。', 1.6); } return; } this.warned = 0; if (this.cue > 0 || this.auto) return;
    const s = f.air < .5 ? '詰めすぎて、\n息ができない。' : !this.n.grown && f.pieces.some(p => p.kind === 'tinder' && p.lit) && kin < 1 ? '火口が燃え尽きる。\n細割を足す。' : this.trend < -.05 && f.flameP < 5 ? '炎が痩せてきた。' : !this.n.grown && burn('kindling') > 1.6 && !sum('mid', () => 1) ? '細割に火が回った。\n中割を載せられる。' : !this.n.grown && f.flameP < 2.5 && f.blow < .1 && burn('tinder') + burn('kindling') > .2 ? '火のそばを長く押して、\nそっと息を送る。' : '';
    if (s) { this.say(s, 4); this.cue = 13; }
  }
  // ── くべる・消す
  put(kind) { const n = this.n, f = n.fire; if (kind === 'tinder') { if (!n.tinder) return this.say('火口はもうない'); n.tinder--; add(f, 'tinder', 'sugi', n.prep.tinder); return; } if (!total(n.stock, kind)) return this.say(`${NAME[kind]}がない。薪を割る。`); if (f.pieces.filter(p => p.kind !== 'tinder').length >= 11) return this.say('台がいっぱい'); const w = firstWood(n.stock, kind); n.stock[kind][w]--; add(f, kind, w); if (kind === 'mid' || kind === 'log') f.pieces.forEach(p => { if (p.lit && f.P < 4) p.b *= .8; }); if (f.P > 1) setTimeout(() => { this.snd.thud(); if (f.P > 3) this.fire.burst(kind === 'kindling' ? 3 : Math.min(13, f.P)); }, 330); }
  tapFire() { const f = this.n.fire; if (f.flameP > .02 || isHot(f)) { poke(f); this.fire.burst(18); this.snd.burst(700, 1, .12, .1); } else if (this.gone) this.feel(); else this.goLight(); }
  water() { const f = this.n.fire; if (!this.gone && !isHot(f)) return this.say('まだ火はない'); if (isHot(f)) { this.fire.steam(); this.snd.steam(); this.n.wet = true; this.say('湯気が上がる。'); } douse(f, 'water'); this.gone = true; }
  feel() { const f = this.n.fire; if (isHot(f)) { this.say('まだ熱い。'); return; } this.checked = true; this.say('もう冷たい。'); }
  finish() { const n = this.n; this.done({ d:n.started, wood:n.prep, how:n.how || '', used:n.used, splits:n.splits, clean:n.clean, h:n.fire.litTime < 3600 ? n.fire.litTime / 3600 : Math.round(n.fire.litTime / 360) / 10, wet:!!n.wet }); }
  labels() {
    const n = this.n, f = n.fire, s = n.stock, hot = isHot(f), L = []; if (this.act) return L; const T = (id, text, p, fn, dim) => L.push({ id, text, p, fn, dim });
    T('chop', '薪を割る', [BLOCK[0], .98, BLOCK[2]], () => this.goChop()); T('round', `玉 ${total(s, 'round')}`, [-1.45, .62, -.7], () => this.goChop(), !total(s, 'round'));
    for (const [k, p] of [['kindling', [.98, .24, -.15]], ['mid', [1.0, .32, -.72]], ['log', [.92, .42, -1.4]]]) T(k, `${NAME[k]} ${total(s, k)}`, p, () => this.put(k), !total(s, k));
    T('tinder', `${TINDERS[n.prep.tinder].name} ${n.tinder}`, [-.98, .34, -.06], () => this.put('tinder'), !n.tinder); T('water', '水', [-.85, .42, -1.5], () => this.water());
    if (f.flameP < .02 && f.flame < .05) { if (!this.gone || f.pieces.length) T('tool', TOOLS[n.prep.tool] + (n.tool >= 0 ? ` ${n.tool}` : ''), [.62, .16, .72], () => this.goLight()); if (this.gone) T('feel', this.checked && !hot ? '夜を終える' : '手をかざす', [0, .62, 0], () => this.checked && !isHot(f) ? this.finish() : this.feel()); else if (f.pieces.length) T('stack', `組み方　${STACKS[f.stack].name}`, [0, .78, 0], () => { const k = Object.keys(STACKS); f.stack = k[(k.indexOf(f.stack) + 1) % k.length]; this.say(STACKS[f.stack].note); }); }
    return L;
  }
  layout() { // 名前を物のそばへ。画面の外にある物は端に寄せ、重なりはずらす
    const L = this.labels(), W = innerWidth, H = innerHeight, box = $('labels'), seen = new Set(), pos = []; for (const l of L) { const v = V(...l.p).applyMatrix4(this.cam.matrixWorldInverse); if (v.z > -.2) continue; v.applyMatrix4(this.cam.projectionMatrix); const far = !['kindling', 'mid', 'log', 'tinder'].includes(l.id); if (Math.abs(v.x) > (far ? 1.9 : 6) || Math.abs(v.y) > (far ? 1 : 3)) continue; seen.add(l.id); let e = this.lab.get(l.id); if (!e) { e = document.createElement('button'); e.dataset.id = l.id; box.append(e); this.lab.set(l.id, e); } if (e.textContent !== l.text) { e.textContent = l.text; e.w = 0; } e.w ||= e.offsetWidth; e.onclick = l.fn; e.classList.toggle('dim', !!l.dim); pos.push({ e, w:e.w, x:clamp((v.x + 1) / 2 * W, 8 + e.w / 2, W - 8 - e.w / 2), y:clamp((1 - v.y) / 2 * H, 80, H - 96) }); }
    pos.sort((a, b) => b.y - a.y); pos.forEach((p, i) => { for (let g = 0; g < 8; g++) { const o = pos.slice(0, i).find(q => Math.abs(q.x - p.x) < (q.w + p.w) / 2 && Math.abs(q.y - p.y) < 36); if (!o) break; p.y = o.y - 36; } p.e.style.transform = `translate(${(p.x - p.w / 2).toFixed(1)}px,${(p.y - 22).toFixed(1)}px)`; });
    for (const [id, e] of this.lab) if (!seen.has(id)) { e.remove(); this.lab.delete(id); }
  }
  update(dt, g, gust) {
    const n = this.n, f = n.fire; if (f.flameP > .02) { if (!n.lit && f.pieces.some(p => p.was && p.kind !== 'tinder')) { n.lit = true; } this.gone = false; this.checked = false; } else if (n.lit && f.flame < .03 && f.ember > .004) this.gone = true; else if (n.lit && !this.gone && f.flame < .03) { n.lit = false; n.grown = false; this.say('火が消えた。\n火口から、もう一度。', 5); } n.gone = this.gone;
    this.guide(dt, f);
    if (this.auto) { this.ac += g; if (this.ac > 25) { this.ac = 0; if (total(n.stock, 'kindling') < 2 || total(n.stock, 'mid') < 2) autoSplit(n.stock); autoTend(f, n.stock, false); } }
    const m = this.m; if (this.act === 'light' && m && !m.done) { const R = Math.hypot(m.p.x, m.p.z), tool = n.prep.tool, on = m.lit || tool === 'torch';
      if (on) { if (m.lit) { m.life -= dt / 11; m.ex += dt * Math.max(0, gust * n.env.wind - .35) * (R < .24 ? .16 : .75); } if (m.life <= 0 || m.ex > 1) { m.done = true; this.say(m.life <= 0 ? '燃え尽きた。' : '風で消えた。'); this.props.hideMatch(); return; } if (R < .2 && applyIgnition(f, tool === 'torch' ? 1.6 : .36, dt)) { this.snd.burst(500, .8, .15, .35); this.caught(); return; } }
      if (tool !== 'ferro') this.props.hold(m.p, on, tool === 'torch' ? 1.5 : clamp(m.life * 2.5, .35, 1) * (1 - .45 * Math.min(1, m.ex)), gust * n.env.wind); }
    this.guideLine(dt); this.props.pile(n.stock); this.layout();
  }
}
