// 水庫操作模擬：依水量平衡計算蓄水率。單位 cms＝每秒立方公尺，庫容＝萬立方公尺。
import { ss } from './world/batch.js';
import { levelY } from './world/site.js';
export class Sim {
  constructor(r, lv) { this.r = r; this.lv = lv; this.w = { s: 1, gate: 0, power: false, units: 0, pump: false, silt: 0, rain: 0, wind: .25, mud: 0, night: 0 }; this.speed = 900; this.free = !r.geo.gates && !r.geo.bellTower && !r.lm.some(l => l.k === 'outlet'); this.reset(); }
  get maxU() { const m = this.r.mw; return !m ? 0 : m > 1000 ? 4 : m > 80 ? 3 : m > 20 ? 2 : 1; }
  reset() { const l = this.lv; this.sim = false; Object.assign(this.w, { s: l ? Math.min(1.02, l.pct) : .82, gate: 0, silt: 0, pump: false, mud: 0, wind: .25 }); this.rain = 0; this.w.units = l?.p > 0 || (!l && this.maxU) ? 1 : 0; this.w.power = this.w.units > 0; this.game = null; }
  touch() { this.sim = true; }
  flows() {
    const { r, w } = this, H = r.geo.H, y = levelY(w.s, H), sill = this.r.dam === 'arch' || r.dam === 'gravity' ? -4 : -3.4, l = !this.sim && this.lv;
    const base = this.lv?.i ?? r.basin * .02, runoff = this.rain / 3.6e6 * r.basin * 1e6 * .7;
    const jet = r.lm.some(l => l.k === 'outlet'), spill = this.free ? r.spillMax * ss(-.35, .3, y) : jet ? 144 * w.gate + r.spillMax * ss(-.1, .4, y) : w.gate * r.spillMax * ss(sill, 0, y);
    const q = r.mw ? r.mw * 1e6 / (9810 * r.head * .88) * (w.units / this.maxU) * (w.power ? 1 : 0) : 0, silt = w.silt * Math.min(1000, r.spillMax * .12), draw = r.cap / 2000;
    if (l) return { in: l.i, spill: l.o != null ? Math.max(0, l.o - (l.p || 0)) : null, power: l.p, silt: 0, draw: l.w, out: l.o, mw: l.p ? l.p * 9810 * r.head * .88 / 1e6 : null, y };
    return { in: base + runoff, spill, power: w.pump ? -q * .75 : q, silt, draw, out: spill + Math.max(0, w.pump ? 0 : q) + silt, mw: (w.pump ? -1 : 1) * (w.units / (this.maxU || 1)) * r.mw * (w.power ? 1 : 0), y };
  }
  el() { const r = this.r; return this.lv && !this.sim ? this.lv.y : r.full + levelY(this.w.s, r.geo.H) / r.geo.H * r.height * .9; }
  tick(dt) {
    const w = this.w; w.rain += (Math.min(1, this.rain / 90) - w.rain) * Math.min(1, dt * 1.5); const m = Math.min(.95, this.rain / 170 + w.silt * .25); w.mud += (m - w.mud) * Math.min(1, dt * .35); const wd = this.windy ?? .22 + this.rain / 150 * .7; w.wind += (wd - w.wind) * Math.min(1, dt * .8);
    if (!this.sim || this.hold) return; const f = this.flows(), n = 6; for (let i = 0; i < n; i++) { const q = this.flows(); w.s += (q.in - q.spill - q.power - q.silt - q.draw) * dt / n * this.speed / (this.r.cap * 1e4); w.s = Math.min(1.08, Math.max(.02, w.s)); } this.lastOut = f.out;
    const g = this.game; if (g) { g.t += dt; const k = g.t / g.T; this.rain = 150 * Math.exp(-(((k - .42) / .2) ** 2)); g.max = Math.max(g.max, w.s); g.peak = Math.max(g.peak, f.out); if (w.s > 1.03) g.over += dt; if (f.out > this.r.spillMax * .62) g.flood += dt; if (g.t >= g.T) { this.game = null; this.rain = 0; g.end(g, w.s); } }
  }
  start(end) { this.reset(); this.sim = true; this.speed = Math.min(21600, 900 * Math.max(1, this.r.cap * 1e4 * .55 / (this.r.basin * 1e6 * .7 * .150 / 3600 * 900 * 14))); this.w.s = .86; this.game = { t: 0, T: 45, max: 0, over: 0, flood: 0, peak: 0, end }; }
}
