import { A } from './reservoirs-a.js';
import { B } from './reservoirs-b.js';
export const RES = [...A, ...B];
export const byId = Object.fromEntries(RES.map(r => [r.id, r]));
// 目前總容量占設計總容量比例，反推已淤積（或庫容減少）的比例
RES.forEach(r => { r.cap = r.cap || r.live; r.lost = Math.max(0, 1 - r.now / r.design); });
export const fmtCap = w => w >= 10000 ? (w / 10000).toFixed(2) + ' 億 m³' : Math.round(w).toLocaleString('zh-TW') + ' 萬 m³';
