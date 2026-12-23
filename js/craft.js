// 薪割りと着火の判定、在庫、夜の状態。描画に依存しない（Node でテストする）
import { WOODS } from './data.js';
import { newFire } from './sim.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const NEXT = { round:'log', log:'mid', mid:'kindling' };
export const NAME = { round:'玉', log:'太割', mid:'中割', kindling:'細割' };
export const total = (s, k) => Object.values(s[k]).reduce((a, b) => a + b, 0);
export const firstWood = (s, k) => Object.keys(s[k]).find(w => s[k][w] > 0);
export function newNight(prep, rnd = Math.random) {
  const wind = .4 + rnd() * rnd() * 2.2, hum = Math.round(42 + rnd() * 42), temp = Math.round(3 + rnd() * 9), stock = { round:{}, log:{}, mid:{}, kindling:{} };
  stock.round[prep.kin] = 4; stock.round[prep.main] = (stock.round[prep.main] || 0) + 5;
  return { prep, stock, tinder:6, tool:prep.tool === 'match' ? 12 : -1, used:0, splits:0, clean:0, lit:false, cloud:.12 + rnd() * .6, hour:17.05, env:{ wind, hum, temp }, fire:newFire({ wind, hum, temp }), started:Date.now() };
}
// 振り下ろしの良し悪し。angle:割れ目とのずれ（度） off:芯からのずれ（半径比） speed:画面の高さ/秒
export function strike({ angle, off, speed, side = 0 }) {
  if (speed < .55) return { q:0, why:'もっと、すばやく。' };
  if (off > 1.4) return { q:0, why:side > 0 ? '線より右に逸れた。' : side < 0 ? '線より左に逸れた。' : '線から逸れた。' };
  const a = clamp(1 - Math.max(0, angle - 8) / 42), o = clamp(1.3 - off * .9), v = clamp(.55 + speed / 4);
  const q = a * o * v; return { q, why:a < .4 ? '線の向きに合わせる。' : q > .78 ? '芯をとらえた。' : q > .4 ? '' : off > .7 ? (side > 0 ? '少し右に逸れた。' : side < 0 ? '少し左に逸れた。' : '浅い。') : '浅い。' };
}
const HARD = { round:1.15, log:.85, mid:.55 };
export const bite = (q, kind, wood) => q < .12 ? 0 : q * 1.25 / (HARD[kind] * WOODS[wood].split);
export function split(s, kind, wood) { if (!(s[kind][wood] > 0)) return false; s[kind][wood]--; const n = NEXT[kind]; s[n][wood] = (s[n][wood] || 0) + 2; return true; }
// 任せる：足りないものから割る。焚き付け向きの木を細く、火持ちのよい木を太く
export function autoSplit(s) {
  let n = 0; const by = (k, dir) => Object.keys(s[k]).filter(w => s[k][w] > 0).sort((a, b) => dir * (WOODS[a].split - WOODS[b].split))[0];
  for (const [k, want, dir] of [['kindling', 4, 1], ['mid', 5, 1], ['log', 4, -1]]) for (let g = 0; g < 40 && total(s, k) < want; g++) {
    const chain = k === 'kindling' ? ['mid', 'log', 'round'] : k === 'mid' ? ['log', 'round'] : ['round'], from = chain.find(c => total(s, c)); if (!from) break; split(s, from, by(from, dir)); n++; }
  return n;
}
// 次に立てる木：細割、中割、太割の順に、足りないものへ近い木を選ぶ
export function nextUp(s) {
  const by = (k, dir) => Object.keys(s[k]).filter(w => s[k][w] > 0).sort((a, b) => dir * (WOODS[a].split - WOODS[b].split))[0];
  for (const [k, want, from, dir] of [['kindling', 4, ['mid', 'log', 'round'], 1], ['mid', 5, ['log', 'round'], 1], ['log', 4, ['round'], -1]]) if (total(s, k) < want) { const c = from.find(x => total(s, x)); if (c) return [c, by(c, dir)]; }
  const c = ['round', 'log', 'mid'].find(x => total(s, x)); return c ? [c, by(c, -1)] : [];
}
export function rub(speed) { return speed < 1.1 ? { ok:false, why:'擦りが弱い' } : speed > 7.5 ? { ok:false, broke:true, why:'軸が折れた' } : { ok:true, why:'' }; }
