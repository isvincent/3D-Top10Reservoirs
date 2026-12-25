// 水利署開放資料：水庫水情（近 24 小時，逐時）。離線時使用上次快取。
import { RES } from './data/index.js';
const U = 'https://opendata.wra.gov.tw/api/v2/2be9044c-6e44-4856-aad5-dd108c2e6679?format=JSON', K = 'twres-live';
export const live = { ok: false, old: false, d: {} };
const n = v => v === '' || v == null || isNaN(+v) ? null : +v;
function use(j) { for (const r of RES) { if (!r.wra) continue; const a = j.filter(x => x.reservoiridentifier === r.wra).map(x => ({ t: x.observationtime, s: n(x.effectivewaterstoragecapacity), y: n(x.waterlevel), i: n(x.inflowdischarge), o: n(x.totaloutflow), rain: n(x.accumulaterainfallincatchment), p: n(x.poweroutletoutflow), w: n(x.waterdraw) })).sort((a, b) => a.t < b.t ? -1 : 1), v = a.filter(x => x.s != null); if (!v.length) continue; const l = v.at(-1); live.d[r.id] = { ...l, pct: l.s / r.cap, h: v }; } }
export async function loadLive() {
  try { const c = new AbortController(), t = setTimeout(() => c.abort(), 15000), r = await fetch(U, { signal: c.signal, cache: 'no-store' }); clearTimeout(t); if (!r.ok) throw r.status; const j = await r.json(), ids = new Set(RES.map(r => r.wra)); const f = j.filter(x => ids.has(x.reservoiridentifier)); use(f); live.ok = true; live.old = false; try { localStorage.setItem(K, JSON.stringify(f)); } catch { } }
  catch { try { const j = JSON.parse(localStorage.getItem(K)); if (j) { use(j); live.old = true; } } catch { } }
  return live;
}
export const pct = r => live.d[r.id] ? live.d[r.id].pct : null;
