// 燃焼モデル。描画に依存しない純粋なロジック（Node でテストする）。時間の単位はゲーム内の秒、熱は kW 相当。
import { WOODS, SIZES, TINDERS } from './data.js';
const KJ = 15000, clamp = (x, a=0, b=1) => Math.max(a, Math.min(b, x));
export const STACKS = {
  teepee:{ name:'円錐', air:1.12, coup:1.0, cap:5.5, note:'立ち上がりが速い' },
  crib:  { name:'井桁', air:1.2,  coup:.9,  cap:7.5, note:'空気が通り、大きな炎' },
  flat:  { name:'並べ', air:.88,  coup:1.05,cap:5,   note:'静かに長く、熾向き' },
};
export function newFire(env = {}) {
  return { env:{ wind:.7, hum:55, temp:10, rain:0, cover:0, air:1, keep:1, pitSmoke:1, ...env },
    stack:'teepee', pieces:[], ember:0, emberT:0, ash:0, blow:0, P:0, flame:0, smoke:0, air:1, peak:0, burned:0, id:1, time:0, litTime:0, spread:0 };
}
export function moistureOf(kind, env, tinder) { // 含水率の初期値
  if (kind === 'tinder') return .06 + Math.max(0, env.hum - 40) / 100 * .32 * TINDERS[tinder].hum;
  return .13 + Math.max(0, env.hum - 50) / 100 * .16;
}
export function add(f, kind, wood, tinder) {
  const s = SIZES[kind], w = WOODS[wood] || WOODS.sugi;
  const p = { id:f.id++, kind, wood, tinder, m0:s.m, m:s.m, moist:moistureOf(kind, f.env, tinder || 'asa'), T:0, lit:false, char:0, p:0, born:f.time, was:false };
  f.pieces.push(p); return p;
}
export function kindle(p, b) { p.lit = p.was = true; p.T = 1; p.b = b; }
const windEff = f => f.env.wind * (1 - .5 * f.env.cover);
// 外からの着火。power は毎秒の加熱量。着いたら true。
export function applyIgnition(f, power, dt) {
  const t = f.pieces.filter(p => (p.kind === 'tinder' || p.kind === 'feather') && !p.lit).sort((a, b) => ease(b) - ease(a))[0]
    || f.pieces.filter(p => !p.lit).sort((a, b) => SIZES[a.kind].C - SIZES[b.kind].C)[0];
  if (!t) return false;
  t.T += power * ease(t) * dt / (SIZES[t.kind].C / 26);
  if (t.T >= 1) { kindle(t, .06); return true; }
  return false;
}
function ease(p) {
  const k = p.kind === 'tinder' ? TINDERS[p.tinder].flame : p.kind === 'feather' ? .9 * WOODS[p.wood].ign : .5 * WOODS[p.wood].ign;
  return k * clamp(1.25 - p.moist * 3.2, .06, 1.2);
}
// 火花一回で着く確率
export function sparkChance(f, quality) {
  let best = 0;
  for (const p of f.pieces) if (!p.lit) {
    const k = p.kind === 'tinder' ? TINDERS[p.tinder].spark : p.kind === 'feather' ? .13 : 0;
    best = Math.max(best, k * clamp(1.3 - p.moist * 4.5, .02, 1) * quality);
  }
  return clamp(best * (1 - .12 * windEff(f)), 0, .9);
}
export function sparkCatch(f) {
  const t = f.pieces.filter(p => !p.lit && (p.kind === 'tinder' || p.kind === 'feather')).sort((a, b) => (b.tinder ? TINDERS[b.tinder].spark : .13) - (a.tinder ? TINDERS[a.tinder].spark : .13))[0];
  if (t) kindle(t, .03);
  return !!t;
}
export function step(f, dt) {
  while (dt > 0) { const h = Math.min(dt, 4); sub(f, h); dt -= h; }
}
function sub(f, dt) {
  f.time += dt;
  const e = f.env, st = STACKS[f.stack], wind = windEff(f), rain = e.rain * (1 - e.cover);
  const vol = f.pieces.reduce((a, p) => a + SIZES[p.kind].vol * (p.m / p.m0), 0) + f.ash * .5;
  const cap = Math.min(st.cap, 1.5 + f.P * .42 + f.ember * 9), over = Math.max(0, vol - cap); // 小さな火は、少しの薪でも息が詰まる
  const air = f.air = e.air * st.air * (1 + .06 * Math.min(wind, 3)) / (1 + over * over * (cap < st.cap ? .4 : .12)) + f.blow * .75;
  // 熾
  const emberP = f.ember * 5.5 * clamp(.35 + .65 * air, .2, 1.9) * f.emberT;
  let P = emberP;
  for (const p of f.pieces) P += p.p;
  let flameP = 0, smoke = 0;
  const strong = f.blow > .6 && P < 5 && emberP < .6; // 小さな火への吹きすぎ
  for (const p of f.pieces) {
    const s = SIZES[p.kind], w = WOODS[p.wood] || WOODS.sugi, thin = p.kind === 'tinder';
    const loss = s.loss * (1 + .16 * wind + .5 * rain + Math.max(0, 10 - e.temp) * .008) / clamp(air, .45, 1.35);
    const qin = st.coup * (P - p.p * .75) * (1 + f.blow * .35);
    if (rain > 0) p.moist = Math.min(.5, p.moist + rain * dt * (p.lit ? 2e-6 : 5e-5));
    const net = qin - loss;
    if (!p.lit) {
      if (net > 0) {
        if (p.moist > .1) { const ev = Math.min(p.moist - .1, net * dt * 2.2e-5 / p.m0); p.moist -= ev; smoke += ev / dt * p.m0 * 900; }
        p.T += net * (thin ? TINDERS[p.tinder].flame : w.ign) * dt / (s.C * (1 + Math.max(0, p.moist - .12) * 8));
        if (p.T >= 1) kindle(p, .07);
      } else p.T = Math.max(0, p.T + net * dt / s.C * .5);
      p.p = 0; p.char = Math.max(p.char, clamp(p.T * .8));
    } else {
      // 燃え広がり b：一点に着いた火が、まわりの熱と空気に支えられて全体へ広がる。支えが足りなければ痩せて消える
      p.b ??= 1; p.T = 1;
      const support = thin || p.kind === 'feather' ? 1.6 - .12 * wind * (1 - p.b) - Math.max(0, .55 - air) * 5 : (qin + p.p * (p.kind === 'kindling' ? .8 : .4)) / loss;
      const breath = 1 + Math.min(f.blow, .55) * 1.6, dry = clamp(1.25 - p.moist * 2.4, .2, 1.1);
      const s1 = clamp(support - .75, -.9, 1); p.b *= Math.exp(dt / s.grow * (s1 > 0 ? s1 * breath * dry * clamp(air, .3, 1.3) : s1 * 1.6));
      if (strong) p.b *= Math.exp(-dt * .3 * (f.blow - .6) / .4);
      p.b = Math.min(1, p.b);
      if (p.b < .02) { p.lit = false; p.b = 0; p.T = .45; p.p = 0; smoke += .5; continue; }
      const dur = s.burn * (thin ? (p.tinder === 'matsu' ? 1.8 : 1) : w.dur);
      const tail = clamp(p.m / p.m0 * 3.5, .3, 1);
      const rate = p.m0 / dur * p.b * clamp(.45 + .55 * air, .3, 1.5) * tail * (1 - .8 * Math.max(0, p.moist - .1));
      const dm = Math.min(p.m, rate * dt);
      p.m -= dm; f.burned += dm; p.p = dm / dt * KJ;
      p.moist = Math.max(.05, p.moist - dt * 2e-4);
      p.char = Math.max(p.char, clamp(1.25 - p.m / p.m0));
      const em = thin ? .02 : w.ember; f.ember += dm * em; f.emberT = Math.min(1, f.emberT + dm * 6); f.ash += dm * .02;
      flameP += p.p;
      smoke += (w.smoke * .12 + Math.max(0, p.moist - .15) * 3 + Math.max(0, .7 - air) * 1.6) * p.p / 5;
    }
  }
  f.pieces = f.pieces.filter(p => p.m > p.m0 * (p.kind === 'tinder' ? .04 : .07) || (!p.lit && p.m > p.m0 * .2));
  // 熾の減衰と温度
  if (f.ember > 0) {
    const tau = 5200 * e.keep / clamp(air, .4, 2.2) / (1 + f.spread * 7);
    const de = f.ember * (1 - Math.exp(-dt / tau)); f.ember -= de; f.ash += de * .1; f.burned += de;
    const hold = clamp(f.ember * 9 + flameP * .3), drop = (1 - hold) * dt / (1500 * e.keep) + f.spread * dt / 700 + rain * dt / 2500;
    f.emberT = clamp(f.emberT + (flameP > 1 ? dt * .004 : 0) + f.blow * dt * .012 * (f.emberT > .06 ? 1 : 0) - drop);
    if (f.ember < .002 && flameP < .05) { f.ember = 0; f.emberT = 0; }
  }
  f.P = flameP + emberP; f.flameP = flameP; f.emberP = emberP;
  const target = flameP > .02 ? .105 * Math.pow(flameP, .62) : 0;
  f.flame += (target - f.flame) * (1 - Math.exp(-dt / 14));
  if (flameP < .02 && f.flame < .02) f.flame = 0;
  f.smoke += (clamp(smoke * e.pitSmoke, 0, 3) - f.smoke) * (1 - Math.exp(-dt / 20));
  f.peak = Math.max(f.peak, flameP); if (flameP > .3) f.litTime += dt;
}
// 火ばさみで崩す：灰が落ち、くすぶる薪が少し勢いづく
export function poke(f) { f.ash *= .8; for (const p of f.pieces) if (p.lit) p.b = Math.min(1, (p.b ?? 1) * 1.08); if (f.emberT > .1) f.emberT = Math.min(1, f.emberT + .03); }
export const isHot = f => f.emberP > .12 || (f.flameP || 0) > .05 || (f.ember * f.emberT) > .015;
export function douse(f, how) {
  for (const p of f.pieces) { p.lit = false; p.p = 0; p.T = 0; if (how === 'water') p.moist = .5; }
  if (how === 'water') { f.emberT = 0; f.ember *= .5; } else { f.pieces = []; f.ember = 0; f.emberT = 0; }
  f.flameP = f.emberP = f.P = 0;
}
// 自動でくべるときの判断。stock は {kind:{wood:n}}、infinite なら減らさない。
export function autoTend(f, stock, infinite, wood = 'nara') {
  if (f.P < .3) return null;
  const vol = f.pieces.reduce((a, p) => a + SIZES[p.kind].vol * p.m / p.m0, 0), room = Math.min(STACKS[f.stack].cap, 1.5 + f.P * .42 + f.ember * 9) + .3 - vol;
  const kin = f.pieces.filter(p => p.kind === 'kindling' && p.m > p.m0 * .35).length, bigs = f.pieces.filter(p => p.kind === 'mid' || p.kind === 'log'), big = bigs.reduce((a, p) => a + SIZES[p.kind].vol * p.m / p.m0, 0), grown = bigs.reduce((a, p) => a + (p.lit ? p.b * SIZES[p.kind].vol * Math.min(1, p.m / p.m0 * 2) : 0), 0);
  const want = []; if (grown < 1.2 || f.P < 5) { if (kin < 3) want.push('kindling'); if (f.P > 3 && bigs.filter(p => !(p.b > .3)).length < 2) want.push('mid'); } else if (big < 4.4 && (f.P < 15 || big < 2.4)) want.push(...(f.P > 6 ? ['log', 'mid'] : ['mid', 'kindling']));
  for (const k of want) { if (SIZES[k].vol > room) continue; if (infinite) return add(f, k, k === 'kindling' ? 'sugi' : wood); const s = Object.keys(stock[k] || {}).find(x => stock[k][x] > 0); if (s) { stock[k][s]--; return add(f, k, s); } }
  return null;
}
export function describe(f) {
  const a = f.flameP || 0;
  if (a < .05) return f.ember * f.emberT > .1 ? '熾火' : f.ember * f.emberT > .01 ? '消えかけの熾' : f.time && f.burned > .01 ? '火は消えている' : 'まだ火はない';
  if (f.air < .55) return '空気が足りない';
  if (a < 4) return '小さな火';
  if (a < 9) return '火が育っている';
  return a < 22 ? '安定した炎' : '大きな炎';
}
