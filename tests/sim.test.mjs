import test from 'node:test'; import assert from 'node:assert/strict';
import { newFire, add, step, applyIgnition, sparkChance, douse, isHot, autoTend } from '../js/sim.js';
const light = f => { for (let i = 0; i < 400 && !applyIgnition(f, .5, .1); i++); };
const build = (f, k) => { for (const [kind, wood, n, t] of k) for (let i = 0; i < n; i++) add(f, kind, wood, t); };
const good = [['tinder','sugi',2,'asa'],['kindling','sugi',2]];
const grow = w => [[60,['kindling','sugi',2]],[200,['kindling','sugi',2]],[330,['mid',w,1]],[420,['kindling','sugi',2]],[500,['mid',w,1]],[800,['mid',w,2]]];
function run(env, list, later = [], secs = 2400) {
  const f = newFire(env); build(f, list); light(f); let log = [];
  for (let t = 0; t < secs; t += 5) { for (const l of later) if (l[0] === t) build(f, [l[1]]); step(f, 5); if (t % 200 === 0) log.push(f.P.toFixed(1)); }
  if (process.env.V) console.log(log.join(' ')); return f;
}
test('手順どおりなら太割まで育つ', () => { const f = run({}, good, [...grow('sugi'),[1400,['log','nara',1]],[1700,['log','nara',1]]], 3200); assert.ok(f.pieces.some(p => p.kind === 'log' && p.lit), 'log lit'); assert.ok(f.P > 5); });
test('火口に太割を直接載せても着かない', () => { const f = run({}, [['tinder','sugi',2,'asa'],['log','nara',2]]); assert.ok(!f.pieces.some(p => p.was && p.kind === 'log')); });
test('火口だけで中割には移らない', () => { const f = run({}, [['tinder','sugi',2,'asa'],['mid','nara',2]]); assert.ok(!f.pieces.some(p => p.was)); });
test('薪一本だけの火は続かない', () => { const f = run({}, good, [[60,['kindling','sugi',2]],[300,['log','kashi',1]]], 6000); assert.ok(f.P < 3.5, 'P=' + f.P); });
test('湿度が高いと火花は着きにくい', () => { const p = h => { const f = newFire({ hum:h }); add(f,'tinder','sugi','asa'); return sparkChance(f, 1); }; assert.ok(p(45) > 2 * p(85), p(45) + ' ' + p(85)); });
test('詰め込みすぎると空気が足りない', () => { const f = newFire(); build(f, [...good, ['mid','nara',9]]); light(f); step(f, 60); assert.ok(f.air < .6, 'air=' + f.air); });
test('楢は杉より熾が残る', () => { const r = w => run({}, good, [...grow(w),[1300,['mid',w,2]]], 5400).ember; assert.ok(r('nara') > 1.5 * r('sugi'), r('nara') + ' ' + r('sugi')); });
test('小さな火は吹きすぎると消え、熾は吹くと戻る', () => {
  const f = newFire(); add(f,'tinder','sugi','asa'); light(f); f.blow = 1; step(f, 30); assert.ok(!f.pieces.some(p => p.lit));
  const g = run({}, good, [...grow('nara'),[1300,['mid','nara',3]]], 3000); let n = 0; while (g.pieces.some(p => p.lit) && n++ < 3000) step(g, 5);
  assert.ok(g.ember * g.emberT > .05, 'ember=' + g.ember + ' T=' + g.emberT); add(g,'kindling','sugi'); g.blow = .9; step(g, 200); assert.ok(g.pieces.some(p => p.lit), 'relit');
});
test('自動でくべれば一晩もち、放っておけば消える', () => {
  const f = run({}, good, [[60,['kindling','sugi',2]]], 100); let lo = 99, hi = 0;
  for (let t = 0; t < 36000; t += 20) { if (t % 60 === 0) autoTend(f, {}, true); step(f, 20); if (t > 2000) { lo = Math.min(lo, f.P); hi = Math.max(hi, f.P); } }
  if (process.env.V) console.log('auto', lo, hi); assert.ok(lo > 3 && hi < 30, lo + ' ' + hi);
  let t = 0; while (isHot(f) && t < 60000) { step(f, 20); t += 20; } if (process.env.V) console.log('cool h', t / 3600); assert.ok(t < 36000 && t > 1800, 't=' + t);
});
test('水で消える', () => { const f = run({}, good, grow('sugi'), 600); douse(f, 'water'); step(f, 60); assert.ok(!isHot(f)); });
test('着いた直後は小さく、数分かけて育つ', () => { const f = newFire(); build(f, good); light(f); step(f, 15); assert.ok(f.flame < .06, '15秒 ' + f.flame); step(f, 45); assert.ok(f.flame < .25, '60秒 ' + f.flame); build(f, [['kindling','sugi',2]]); step(f, 180); assert.ok(f.flame > .2 && f.flame < .55, '240秒 ' + f.flame); });
test('火口だけ、または細割を足さない火は痩せて消える', () => { for (const g of [[['tinder','sugi',2,'asa']], good]) { const f = run({}, g, [], 1800); assert.ok(!f.pieces.some(p => p.lit)); } });
test('はじめから詰め込むと息が詰まる', () => { const f = run({}, [...good, ['mid','sugi',4]], [], 900); assert.ok(f.flameP < .3, 'P=' + f.flameP); });
test('小さな火には、やさしい息が効く', () => { const g = b => { const f = newFire(); build(f, good); light(f); for (let i = 0; i < 40; i++) { f.blow = b; step(f, 1); } return f.flameP; }; assert.ok(g(.45) > 1.25 * g(0), g(.45) + ' ' + g(0)); assert.ok(g(1) < g(0) * .5); });
