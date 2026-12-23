import test from 'node:test'; import assert from 'node:assert/strict';
import { newFire, add, step, applyIgnition, sparkChance, douse, isHot, autoTend } from '../js/sim.js';
const light = f => { for (let i = 0; i < 400 && !applyIgnition(f, .5, .1); i++); };
const build = (f, k) => { for (const [kind, wood, n, t] of k) for (let i = 0; i < n; i++) add(f, kind, wood, t); };
const good = [['tinder','sugi',2,'asa'],['kindling','sugi',3]];
function run(env, list, later = [], secs = 2400) {
  const f = newFire(env); build(f, list); light(f); let log = [];
  for (let t = 0; t < secs; t += 5) { for (const l of later) if (l[0] === t) build(f, [l[1]]); step(f, 5); if (t % 200 === 0) log.push(f.P.toFixed(1)); }
  if (process.env.V) console.log(log.join(' ')); return f;
}
test('手順どおりなら太割まで育つ', () => { const f = run({}, good, [[90,['mid','sugi',2]],[500,['log','nara',2]]]); assert.ok(f.pieces.some(p => p.kind === 'log' && p.lit), 'log lit'); assert.ok(f.P > 5); });
test('火口に太割を直接載せても着かない', () => { const f = run({}, [['tinder','sugi',2,'asa'],['log','nara',2]]); assert.ok(!f.pieces.some(p => p.was && p.kind === 'log')); });
test('火口だけで中割には移らない', () => { const f = run({}, [['tinder','sugi',2,'asa'],['mid','nara',2]]); assert.ok(!f.pieces.some(p => p.was)); });
test('薪一本だけの火は続かない', () => { const f = run({}, good, [[90,['mid','sugi',2]],[500,['log','kashi',1]]], 6000); assert.ok(f.P < 3.5, 'P=' + f.P); });
test('湿度が高いと火花は着きにくい', () => { const p = h => { const f = newFire({ hum:h }); add(f,'tinder','sugi','asa'); return sparkChance(f, 1); }; assert.ok(p(45) > 2 * p(85), p(45) + ' ' + p(85)); });
test('詰め込みすぎると空気が足りない', () => { const f = newFire(); build(f, [...good, ['mid','nara',9]]); light(f); step(f, 60); assert.ok(f.air < .6, 'air=' + f.air); });
test('楢は杉より熾が残る', () => { const r = w => run({}, good, [[90,['mid',w,3]],[600,['mid',w,3]]], 4000).ember; assert.ok(r('nara') > 1.5 * r('sugi'), r('nara') + ' ' + r('sugi')); });
test('小さな火は吹きすぎると消え、熾は吹くと戻る', () => {
  const f = newFire(); add(f,'tinder','sugi','asa'); light(f); f.blow = 1; step(f, 30); assert.ok(!f.pieces.some(p => p.lit));
  const g = run({}, good, [[90,['mid','nara',3]],[600,['mid','nara',4]]], 3000); let n = 0; while (g.pieces.some(p => p.lit) && n++ < 3000) step(g, 5);
  assert.ok(g.ember * g.emberT > .05, 'ember=' + g.ember + ' T=' + g.emberT); add(g,'kindling','sugi'); g.blow = .9; step(g, 200); assert.ok(g.pieces.some(p => p.lit), 'relit');
});
test('自動でくべれば一晩もち、放っておけば消える', () => {
  const f = run({}, good, [[90,['mid','sugi',2]]], 500); let lo = 99, hi = 0;
  for (let t = 0; t < 36000; t += 20) { if (t % 60 === 0) autoTend(f, {}, true); step(f, 20); if (t > 2000) { lo = Math.min(lo, f.P); hi = Math.max(hi, f.P); } }
  if (process.env.V) console.log('auto', lo, hi); assert.ok(lo > 4 && hi < 40, lo + ' ' + hi);
  let t = 0; while (isHot(f) && t < 60000) { step(f, 20); t += 20; } if (process.env.V) console.log('cool h', t / 3600); assert.ok(t < 36000 && t > 1800, 't=' + t);
});
test('水で消える', () => { const f = run({}, good, [[90,['mid','sugi',2]]], 600); douse(f, 'water'); step(f, 60); assert.ok(!isHot(f)); });
