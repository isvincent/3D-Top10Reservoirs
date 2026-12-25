// 大壩、溢洪道、閘門、電廠、取水塔、剖面模型
import * as THREE from 'three';
import { Batch, V3, mtl, canvasTex, rng, mix, ss, noise } from './batch.js';
import { flowMat, ribbon, skyU } from './water.js';
export const CR = 1.6; // 壩頂高於滿水位
const once = {}; const memo = (k, f) => once[k] || (once[k] = f());
const conc = () => memo('conc', () => canvasTex(512, 512, (q, w) => {
  const r = rng(3); q.fillStyle = '#b9b7ad'; q.fillRect(0, 0, w, w);
  for (let i = 0; i < 9000; i++) { const v = 150 + r() * 70 | 0; q.fillStyle = `rgba(${v},${v - 2},${v - 10},.16)`; q.fillRect(r() * w, r() * w, 1 + r() * 7, 1 + r() * 4); }
  for (let y = 0; y < w; y += 64) { q.fillStyle = 'rgba(70,70,64,.32)'; q.fillRect(0, y, w, 1.6); } for (let x = 0; x < w; x += 128) { q.fillStyle = 'rgba(60,60,56,.45)'; q.fillRect(x, 0, 2, w); }
  for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * w, h = 40 + r() * 190, g = q.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(56,58,48,.3)'); g.addColorStop(1, 'rgba(56,58,48,0)'); q.fillStyle = g; q.fillRect(x, y, 3 + r() * 12, h); }
}, true));
const rocks = () => memo('rocks', () => canvasTex(512, 512, (q, w) => {
  const r = rng(8); q.fillStyle = '#5f5b50'; q.fillRect(0, 0, w, w);
  for (let i = 0; i < 1500; i++) { const x = r() * w, y = r() * w, s = 6 + r() * 13, v = 120 + r() * 75 | 0; for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, w], [0, -w]]) { q.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28 + i, d = s * (.7 + ((k * 7 + i) % 5) * .09); q.lineTo(x + ox + Math.cos(a) * d, y + oy + Math.sin(a) * d * .8); } q.closePath(); q.fillStyle = `rgb(${v},${v - 5},${v - 20})`; q.fill(); q.strokeStyle = 'rgba(40,38,30,.5)'; q.stroke(); } }
}, true));
const turf = () => memo('turf', () => canvasTex(256, 256, (q, w) => { const r = rng(4); q.fillStyle = '#7d9a4e'; q.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { q.fillStyle = `hsla(${72 + r() * 28},${32 + r() * 22}%,${32 + r() * 20}%,.5)`; q.fillRect(r() * w, r() * w, 1.5, 2 + r() * 4); } }, true));
export const asphalt = () => memo('asph', () => canvasTex(64, 256, (q, w, h) => { const r = rng(2); q.fillStyle = '#5b5d5f'; q.fillRect(0, 0, w, h); for (let i = 0; i < 2200; i++) { const v = 70 + r() * 50 | 0; q.fillStyle = `rgba(${v},${v},${v},.5)`; q.fillRect(r() * w, r() * h, 1.5, 1.5); } q.fillStyle = '#e8e4d2'; q.fillRect(3, 0, 2, h); q.fillRect(w - 5, 0, 2, h); q.fillStyle = '#e8c24a'; q.fillRect(w / 2 - 1.5, 0, 3, h * .55); }, true));
export const lam = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: .9, ...o });

export function archZ(g, x, y) { const q = x / (g.L / 2), t = Math.min(1, Math.max(0, (CR - y) / (g.H + CR))); return -g.bulge * (1 - q * q) * (1 - .55 * (t - .42) ** 2); }
export const thick = (g, y, grav) => { const t = Math.min(1, Math.max(0, (CR - y) / (g.H + CR))); return grav ? mix(3.4, 17, t ** 1.08) : mix(2.2, 5.2, t); };

// 滾壓或淤填土石壩：梯形斷面，下游面帶平台
export function embankment(L, H, o = {}) {
  const G = new THREE.Group(), x0 = -L / 2 - 3, x1 = L / 2 + 3, dn = o.dn || 1.65, up = [[-2.6, CR], [-2.6 - (H + 3) * 1.95, -H - 1.4]], mid = [[-2.6, CR], [2.6, CR]], down = [[2.6, CR]], S = H > 13 ? 3 : 2;
  let z = 2.6, y = CR; for (let i = 0; i < S; i++) { const h = (H + CR) / S; z += h * dn; y -= h; down.push([z, y]); if (i < S - 1) { z += 1.6; down.push([z, y]); } } down.push([z + 2, y - 1.4]);
  const strip = (pr, mat, us) => { const p = [], uv = [], n = 12; let d = 0, ix = []; pr.forEach((a, i) => { if (i) d += Math.hypot(a[0] - pr[i - 1][0], a[1] - pr[i - 1][1]); }); d = 0;
    for (let i = 1; i < pr.length; i++) { const a = pr[i - 1], b = pr[i], e = d + Math.hypot(b[0] - a[0], b[1] - a[1]), o0 = p.length / 3; for (let k = 0; k <= n; k++) { const x = mix(x0, x1, k / n); p.push(x, a[1], a[0], x, b[1], b[0]); uv.push(x / us, -d / us, x / us, -e / us); if (k < n) { const q = o0 + k * 2; ix.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } } d = e; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; G.add(m); return m; };
  strip(up.slice().reverse(), lam(rocks(), { color: '#d6d2c4' }), 9); strip(down, lam(o.rock ? rocks() : turf(), { color: o.rock ? '#d6d2c4' : '#c3c8a8' }), o.rock ? 9 : 7);
  const top = strip(mid, lam(asphalt()), 5); const a = top.geometry.attributes.uv; for (let i = 0; i < a.count; i++) { const X = top.geometry.attributes.position; a.setXY(i, (X.getZ(i) + 2.6) / 5.2, X.getX(i) / 6); }
  const b = new Batch(); for (const zz of [-2.4, 2.4]) { b.box(x1 - x0, .42, .16, 0, CR, zz, '#d9d6ca'); for (let x = x0 + 2; x < x1; x += 4) b.box(.24, .62, .24, x, CR, zz, '#eceadf'); }
  if (o.stairs !== false) { const p0 = down[0], p1 = down.at(-2), n = 40; for (let i = 0; i < n; i++) { const t = i / n; let yy = mix(p0[1], p1[1], t); // 下游面檢修階梯
      let zz = 0; for (let k = 1; k < down.length; k++) if (down[k - 1][1] >= yy && down[k][1] <= yy && down[k - 1][1] !== down[k][1]) { zz = mix(down[k - 1][0], down[k][0], (down[k - 1][1] - yy) / (down[k - 1][1] - down[k][1])); break; } b.box(1.5, .3, .7, 0, yy - .12, zz, '#d8d4c6'); } }
  G.add(b.mesh()); G.userData.toe = z; G.userData.prof = [...up.slice().reverse(), ...down]; return G;
}
// 拱壩／拱形重力壩
export function arch(g, grav, col = '#ffffff') {
  const G = new THREE.Group(), nx = 60, ny = 16, mat = lam(conc(), { color: col }), w = g.L / 2 + 5, y0 = -g.H - 2;
  const face = f => { const p = [], uv = [], ix = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = mix(-w, w, i / nx), y = mix(CR, y0, j / ny); p.push(x, y, archZ(g, x, y) + (f ? thick(g, y, grav) : 0)); uv.push(x / 13, y / 13); if (i < nx && j < ny) { const a = j * (nx + 1) + i, b = a + nx + 1; f ? ix.push(a, b, a + 1, a + 1, b, b + 1) : ix.push(a, a + 1, b, a + 1, b + 1, b); } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); const m = new THREE.Mesh(q, mat); m.castShadow = m.receiveShadow = true; G.add(m); };
  face(0); face(1);
  const T = thick(g, CR, grav), cp = []; for (let i = 0; i <= nx; i++) { const x = mix(-w, w, i / nx); cp.push(V3(x, CR, archZ(g, x, CR) + T / 2)); }
  const road = new THREE.Mesh(ribbon(cp, T, V3(0, 0, 1)), lam(asphalt(), { side: THREE.DoubleSide })); road.position.y = .02; road.receiveShadow = true; G.add(road);
  const b = new Batch(); for (let i = 0; i < nx; i++) for (const o of [.12, T - .12]) { const a = cp[i], c = cp[i + 1], d = Math.hypot(c.x - a.x, c.z - a.z); b.box(d + .05, .5, .16, (a.x + c.x) / 2, CR, (a.z + c.z) / 2 - T / 2 + o, '#dcdad0', -Math.atan2(c.z - a.z, c.x - a.x)); }
  for (let i = 4; i < nx; i += 7) { const a = cp[i]; b.cyl(.05, .07, 2.2, a.x, CR, a.z - T / 2 + .2, '#7e8a8c', 6); b.box(.5, .1, .2, a.x, CR + 2.2, a.z - T / 2 + .35, '#f2efe0'); }
  G.add(b.mesh()); G.userData.toe = thick(g, -g.H, grav); return G;
}
// 弧形閘門：回傳 group 與 set(開度 0–1)
export function radialGate(w, h) {
  const R = h * 1.25, G = new THREE.Group(), pv = new THREE.Group(), b = new Batch(), span = h / R;
  // 直接重建弧面，避免旋轉方向混淆
  const pp = [], ix = [], n = 12; for (let i = 0; i <= n; i++) { const a = mix(-span / 2, span / 2, i / n); for (const x of [-w / 2 + .08, w / 2 - .08]) pp.push(x, Math.sin(a) * R, -Math.cos(a) * R); if (i) { const o = i * 2; ix.push(o - 2, o - 1, o, o, o - 1, o + 1, o - 2, o, o - 1, o, o + 1, o - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); g.setIndex(ix); g.computeVertexNormals(); b.raw(g, '#c4512f');
  for (const x of [-w * .34, w * .34]) for (const a of [-span * .32, span * .32]) b.rod(V3(x, 0, 0), V3(x, Math.sin(a) * R, -Math.cos(a) * R), .1, '#8f3c25');
  for (let i = 1; i < 4; i++) { const a = mix(-span / 2, span / 2, i / 4); b.box(w - .3, .12, .14, 0, Math.sin(a) * R, -Math.cos(a) * R + .1, '#9c4228'); }
  pv.add(b.mesh(mtl.metal)); G.add(pv); pv.position.set(0, h / 2, 0); G.userData.set = o => { pv.rotation.x = o * span * .95; }; G.userData.R = R; return G;
}
// 溢洪道：path 為中心線
export function chute(ctx, path, w, kind, gates) {
  const { root, ter } = ctx, curve = new THREE.CatmullRomCurve3(path, false, 'centripetal', .5), P = curve.getPoints(70);
  const m = new THREE.Mesh(ribbon(P, w), lam(conc(), { side: THREE.DoubleSide })); m.receiveShadow = true; root.add(m);
  const b = ctx.b, wall = (sgn) => { const p = [], ix = []; P.forEach((c, i) => { const a = P[Math.max(0, i - 1)], e = P[Math.min(P.length - 1, i + 1)], s = V3(-(e.z - a.z), 0, e.x - a.x).normalize().multiplyScalar(sgn * w / 2), s2 = s.clone().multiplyScalar(1 + 1.1 / w), hh = c.z < 3 ? CR - c.y : 2; p.push(c.x + s.x, c.y - .5, c.z + s.z, c.x + s.x, c.y + hh, c.z + s.z, c.x + s2.x, c.y + hh, c.z + s2.z, c.x + s2.x, c.y - 2.5, c.z + s2.z); if (i) for (let k = 0; k < 3; k++) { const o = i * 4 + k, q = o - 4; ix.push(q, q + 1, o, o, q + 1, o + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const f = g.toNonIndexed(); f.computeVertexNormals(); f.setIndex(ix.map((_, i) => i)); b.raw(f, '#c9c6ba'); };
  wall(1); wall(-1);
  const x = path[1].x, sill = path[1].y, fm = flowMat(), i0 = P.findIndex(p => p.z > -1), F = new THREE.Mesh(ribbon(P.slice(Math.max(0, i0)).map(p => p.clone().add(V3(0, .45, 0))), w - .5), fm); F.renderOrder = 4; root.add(F);
  // 跨越溢洪道的壩頂橋
  b.box(w + 3, .5, 4.6, x, CR - .5, 0, '#cfccc0'); for (const z of [-2.2, 2.2]) b.box(w + 3, .5, .14, x, CR, z, '#e3e0d5');
  const out = { gates: [], flow: fm, x, end: P.at(-1), sill };
  if (kind === 'labyrinth') { // 鋸齒堰
    const n = 9, d = 11, top = -.35; for (let i = 0; i < n * 2; i++) { const a = x - w / 2 + i * w / (n * 2), c = a + w / (n * 2), z0 = i % 2 ? -3 : -3 - d, z1 = i % 2 ? -3 - d : -3, l = Math.hypot(c - a, z1 - z0); b.box(l + .25, top - sill + .6, .42, (a + c) / 2, sill - .6, (z0 + z1) / 2, '#d9d6cb', -Math.atan2(z1 - z0, c - a)); }
    const v = []; for (let i = 0; i < n * 2; i++) { const a = x - w / 2 + i * w / (n * 2), c = a + w / (n * 2), z0 = i % 2 ? -3 : -3 - d, z1 = i % 2 ? -3 - d : -3, q = ribbon([V3((a + c) / 2, top + .12, (z0 + z1) / 2), V3((a + c) / 2 + (i % 2 ? -.35 : .35), sill + .3, (z0 + z1) / 2 + .1)], Math.hypot(c - a, z1 - z0), V3(c - a, 0, z1 - z0).normalize()); v.push(q); }
    for (const q of v) { const k = new THREE.Mesh(q, fm); k.renderOrder = 4; root.add(k); }
    out.free = true; out.sill = top;
  } else if (kind === 'free') { const g = new THREE.CylinderGeometry(1.5, 1.5, w, 16, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); b.add(new THREE.CylinderGeometry(1.7, 1.7, w, 20), '#d6d3c8', x, sill + 1.05, -4, 0, 0, Math.PI / 2); out.free = true; out.sill = -.35; b.box(w, sill + 5, 1.4, x, -4.6 - (sill + 5) + (sill + 4.6), -4, '#c9c6ba');
  } else { const n = gates, gw = w / n; for (let i = 0; i <= n; i++) { const X = x - w / 2 + i * gw; b.box(.9, CR - sill + 1.2, 9, X, sill - 1.2, 0, '#cdcabf'); b.box(1, 3.4, 1.4, X, CR, -.6, '#c0bdb1'); }
    b.box(w + 1.2, .5, 2.6, x, CR + 3.4, -.6, '#d8d5ca'); for (let i = 0; i < n; i++) { const X = x - w / 2 + (i + .5) * gw, G = radialGate(gw - .9, -sill + .5); G.position.set(X, sill, 1.2); root.add(G); out.gates.push(G); b.box(1.6, 1, 1.4, X, CR + 3.9, -.6, '#5d7f8c'); b.rod(V3(X - gw * .28, CR + 3.4, -1.6), V3(X - gw * .28, sill + 2, -1.9), .05, '#333'); b.rod(V3(X + gw * .28, CR + 3.4, -1.6), V3(X + gw * .28, sill + 2, -1.9), .05, '#333'); G.traverse(o => o.userData.act = 'gate'); ctx.pick.push(G); } }
  return out;
}
// 壩頂溢流（拱壩、拱形重力壩）
export function crestGates(ctx, g, n, grav) {
  const { root, b } = ctx, gw = grav ? 6.4 : Math.min(4.6, g.L * .62 / n), W = n * gw, T = thick(g, CR, grav), fm = flowMat(), out = { gates: [], flow: fm, sill: -4, land: [] };
  for (let i = 0; i <= n; i++) { const x = -W / 2 + i * gw, z = archZ(g, x, 0); b.box(.7, 6.4, T + 3.4, x, -3.6, z + T / 2 + .4, '#cbc8bd'); b.box(.9, 2.6, 1.6, x, CR, z + T / 2, '#bdb9ad'); }
  for (let i = 0; i < n; i++) {
    const x = -W / 2 + (i + .5) * gw, z = archZ(g, x, 0), G = radialGate(gw - .7, 4); G.position.set(x, -3.7, z + T + 2.6); root.add(G); out.gates.push(G); G.traverse(o => o.userData.act = 'gate'); ctx.pick.push(G);
    b.box(gw + .3, .4, 2, x, CR + 2.6, z + T / 2, '#d8d5ca'); b.box(1.3, .9, 1.2, x, CR + 3, z + T / 2, '#5d7f8c'); b.box(gw - .6, .5, T + 1.4, x, -4.2, z + T / 2 + .4, '#bdbab0');
    const p = [], z0 = z + T + .8; if (grav) for (let k = 0; k <= 26; k++) { const y = mix(-3.6, -g.H - .6, k / 26); p.push(V3(x, y, archZ(g, x, y) + thick(g, y, 1) + .5)); } else { const f = Math.sqrt(2 * (g.H - 4) / 9.8); for (let k = 0; k <= 26; k++) { const t = f * k / 26 * 1.02; p.push(V3(x * (1 - k / 26 * .22), -3.7 - 4.9 * t * t, z0 + t * 7.2)); } }
    const m = new THREE.Mesh(ribbon(p, u => (gw - .8) * (1 + (grav ? 0 : u * .25)), V3(1, 0, 0)), fm); m.renderOrder = 4; root.add(m); out.land.push(p.at(-1));
  }
  out.end = out.land[n >> 1]; return out;
}
// 喇叭口溢洪：湖中圓形豎井
export function bellmouth(ctx, x, z, H, tower) {
  const { root, b } = ctx, top = -.35, pr = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pr.push(new THREE.Vector2(1.9 + 3.6 * (1 - t) ** 3, top - t * 5)); } pr.unshift(new THREE.Vector2(5.9, top - .1), new THREE.Vector2(6, top - 1)); pr.reverse();
  const g = new THREE.LatheGeometry(pr, 40); const m = new THREE.Mesh(g, lam(conc(), { side: THREE.DoubleSide })); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; root.add(m);
  b.push(x, 0, z); b.cyl(6, 5.2, H, 0, top - 1 - H, 0, '#c5c2b6', 32); const well = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24), new THREE.MeshBasicMaterial({ color: '#0b1a1c' })); well.rotation.x = -Math.PI / 2; well.position.set(x, top - 4.4, z); root.add(well);
  const n = tower ? 24 : 12; for (let i = 0; i < n; i++) { const a = i / n * 6.283; b.box(.3, tower ? 2.6 : .7, .8, Math.cos(a) * 5.7, top - .4, Math.sin(a) * 5.7, '#d5d2c7', -a); }
  if (tower) { b.torus(5.7, .28, 0, 2.4, 0, '#e0ddd2', Math.PI / 2); b.cyl(6.3, 6.3, .3, 0, 2.3, 0, '#d8d5ca', 32); b.cyl(2.6, 2.6, 2.6, 0, 2.6, 0, '#eeebdf', 16); b.cone(3.4, 1.5, 0, 5.2, 0, '#b34a34', 16); } b.pop();
  const fm = flowMat(), p = []; for (let i = 0; i <= 14; i++) { const t = i / 14; p.push([1.95 + 3.6 * (1 - t) ** 3, top + .12 - t * 4.6]); } const q = [], uv = [], ix = []; p.forEach((a, i) => { for (let k = 0; k <= 40; k++) { const an = k / 40 * 6.283; q.push(Math.cos(an) * a[0], a[1], Math.sin(an) * a[0]); uv.push(.1 + .8 * Math.abs((k / 5) % 2 - 1), i / 6); if (i && k < 40) { const o = i * 41 + k; ix.push(o - 41, o, o - 40, o - 40, o, o + 1); } } });
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); f.setIndex(ix); const F = new THREE.Mesh(f, fm); F.position.set(x, 0, z); F.renderOrder = 4; root.add(F);
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.4, 5, 16), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(x, 0, z); hit.userData.act = 'gate'; root.add(hit); ctx.pick.push(hit);
  return { gates: [], flow: fm, free: !tower, sill: tower ? -5 : top, x, z };
}
// 隧道出口：回傳水流材質
export function portal(ctx, x, y, z, ry, mud = 0, len = 9, act = 'silt') {
  const { b, root } = ctx; b.push(x, y, z, ry); b.box(8, 6.4, 1.6, 0, -1, -.8, '#bdb9ad'); b.add(new THREE.CylinderGeometry(2.3, 2.3, .2, 24), '#161c1e', 0, 2.2, .1, Math.PI / 2); b.torus(2.4, .28, 0, 2.2, .1, '#dedbd0'); b.box(6, .4, len, 0, -.6, len / 2, '#c2beb2'); b.box(.4, 2, len, -3, -.6, len / 2, '#c9c6ba'); b.box(.4, 2, len, 3, -.6, len / 2, '#c9c6ba'); b.pop();
  const fm = flowMat(mud), c = Math.cos(ry), s = Math.sin(ry), at = (d, h) => V3(x + s * d, y + h, z + c * d), m = new THREE.Mesh(ribbon([at(-.6, 2.4), at(1.5, 2.1), at(3.4, 1.1), at(5, .4), at(len, .1), at(len + 3, -.9)], 4.4, V3(c, 0, -s)), fm); m.renderOrder = 4; root.add(m);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(8, 7, 3), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(x, y + 2, z); hit.userData.act = act; root.add(hit); ctx.pick.push(hit);
  return { flow: fm, end: at(len + 2, 0), out: V3(s * 5, 0, c * 5) };
}
// 電廠：前牆透明，可看到水輪機與發電機
export function powerhouse(ctx, x, y, z, ry, units, title) {
  const { b, root, bg, gl, bm } = ctx, W = 6 + units * 5.2, D = 9, G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = ry; root.add(G);
  for (const q of [b, bg, gl, bm]) q.push(x, y, z, ry);
  b.box(W + 1, .5, D + 1, 0, -.4, 0, '#bfbbb0'); b.box(W, 5.4, .4, 0, 0, -D / 2, '#e6e1d2'); b.box(.4, 5.4, D, -W / 2, 0, 0, '#ddd8c8'); b.box(.4, 5.4, D, W / 2, 0, 0, '#ddd8c8');
  b.box(W + .8, .4, D * .55, 0, 5.4, -D * .23, '#6d8790'); b.box(W, .5, .4, 0, 5, D / 2, '#6d8790'); for (let i = 0; i <= units * 2; i++) b.box(.22, 5, .22, -W / 2 + i * W / (units * 2), 0, D / 2, '#7f959c');
  bg.box(W, 5, .08, 0, 0, D / 2, '#bfe0e6'); bg.box(W, .08, D * .45, 0, 5.4, D * .27, '#bfe0e6'); for (let i = 0; i < units * 3; i++) gl.box(.9, .9, .1, -W / 2 + 1.4 + i * (W - 2.4) / (units * 3 - 1 || 1), 3.4, -D / 2 + .26, '#fff3cf');
  bm.box(W - 1, .35, .5, 0, 4.5, -1.4, '#d9a62e'); bm.box(1.2, .7, 1.2, W * .2, 3.8, -1.4, '#c1902a'); // 天車
  const rot = []; for (let i = 0; i < units; i++) {
    const X = -W / 2 + 3 + 2.6 + i * 5.2 - (units > 1 ? 0 : 0); b.cyl(1.9, 2, 1.1, X, 0, .4, '#5b7680', 24); bm.torus(1.6, .42, X, .2, 2.4, '#3f6f86', Math.PI / 2); // 蝸殼
    const r = new THREE.Group(), q = new Batch(); q.cyl(1.45, 1.45, .5, 0, 1.2, 0, '#d8842c', 24); q.cyl(.22, .22, 1.6, 0, 1.2, 0, '#cfd6d8', 10); for (let k = 0; k < 8; k++) q.box(.34, .12, 1.1, Math.cos(k * .785) * .85, 1.7, Math.sin(k * .785) * .85, k % 2 ? '#fff' : '#c4412f', -k * .785 + 1.57); q.cyl(.62, .62, .4, 0, 2.5, 0, '#c4412f', 16); r.add(q.mesh(mtl.metal)); r.position.set(X, 0, .4); r.userData.act = 'power'; r.children[0].userData.act = 'power'; G.add(r); rot.push(r); ctx.pick.push(r);
    // 尾水
    b.box(2.6, 1.4, .6, X, -1.6, D / 2 + .8, '#aaa79c');
  }
  // 變電設備
  for (let i = 0; i < 3; i++) { b.box(1.4, 1.5, 1.2, W / 2 + 3, 0, -2.6 + i * 2.6, '#7d929a'); for (const o of [-.4, 0, .4]) bm.cyl(.07, .13, .9, W / 2 + 3 + o, 1.5, -2.6 + i * 2.6, '#b9563c', 8); }
  b.box(5, .12, 9.4, W / 2 + 3, -.05, 0, '#b8b4a8'); for (let i = 0; i < 9; i++) bm.box(.06, 1.3, .06, W / 2 + .8 + i * .55, 0, 4.7, '#5b6f73'); bm.box(4.6, .06, .06, W / 2 + 3, 1.2, 4.7, '#5b6f73');
  for (const q of [b, bg, gl, bm]) q.pop();
  if (title) G.add(sign(title, 5.4, 1, 0, 6.3, D / 2 - 1.8)); return { G, rot, W, tail: V3(x, y - 1.2, z + D / 2 + 2) };
}
export function sign(t, w, h, x, y, z, ry = 0, bg = '#14504e', fg = '#fff') { const T = canvasTex(512, 512 * h / w | 0, (q, a, c) => { q.fillStyle = bg; q.fillRect(0, 0, a, c); q.strokeStyle = fg; q.lineWidth = 4; q.strokeRect(6, 6, a - 12, c - 12); q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle'; let s = c * .62; do { q.font = `900 ${s}px "Noto Sans TC","Microsoft JhengHei",sans-serif`; s -= 2; } while (q.measureText(t).width > a - 36); q.fillText(t, a / 2, c / 2 + 2); }); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .14), [0, 0, 0, 0, 1, 1].map(i => i ? new THREE.MeshLambertMaterial({ map: T }) : new THREE.MeshLambertMaterial({ color: bg }))); m.position.set(x, y, z); m.rotation.y = ry; return m; }
// 進水塔與聯絡橋
export function intake(ctx, x, z, zc, H) {
  const { b, bg, gl } = ctx, top = 3.2; b.push(x, 0, z); b.cyl(2, 2.4, H + top, 0, -H, 0, '#cfccc0', 20); b.cyl(2.9, 2.9, .4, 0, top, 0, '#dedbd0', 20); b.cyl(2.2, 2.2, 2.6, 0, top + .4, 0, '#efece0', 16); b.cone(3.1, 1.5, 0, top + 3, 0, '#2f6f73', 16); for (let i = 0; i < 8; i++) { const a = i * .785; gl.box(.7, 1, .1, Math.cos(a) * 2.2, top + 1.1, Math.sin(a) * 2.2, '#fff3cf', -a + 1.57); } for (let y = -H + 3; y < -1; y += 4) for (let i = 0; i < 4; i++) { const a = i * 1.57 + .4; b.box(1.3, 2, .3, Math.cos(a) * 2.2, y, Math.sin(a) * 2.2, '#3c4a4c', -a + 1.57); } b.pop();
  const l = zc - z - 2; b.box(1.6, .3, l, x, CR - .1, z + 2 + l / 2, '#d2cfc4'); for (const s of [-.75, .75]) { b.box(.08, .08, l, x + s, CR + .9, z + 2 + l / 2, '#5a6f72'); for (let i = 0; i <= l; i += 1.4) b.box(.07, .9, .07, x + s, CR + .1, z + 2 + i, '#5a6f72'); }
}
// 象鼻引水鋼管
export function trunk(ctx, x, z, H) { const c = new THREE.CatmullRomCurve3([V3(x, -1, z + 14), V3(x, 1.4, z + 8), V3(x, .8, z + 3), V3(x, -H * .4, z - 1), V3(x, -H * .78, z - 4), V3(x, -H * .86, z - 9)]); ctx.bm.add(new THREE.TubeGeometry(c, 40, 1.5, 16), '#d08a3a'); for (let i = 1; i < 9; i++) { const p = c.getPoint(i / 9), t = c.getTangent(i / 9); ctx.bm.add(new THREE.TorusGeometry(1.62, .16, 6, 20), '#8f5a22', p.x, p.y, p.z, Math.atan2(-t.y, t.z), 0, 0); } ctx.b.box(6, 3.4, 5, x, -1.6, z + 14, '#c8c5b9'); }
// 可拆解的剖面展示模型
export function sectionModel(kind) {
  const G = new THREE.Group(), b = new Batch(), lay = []; b.box(10, .8, 5, 0, 0, 0, '#3d5152'); b.box(10.4, .14, 5.4, 0, .8, 0, '#e9e5d8'); b.box(4.4, 1.1, 3.6, -2.7, .94, 0, '#3f9aa8'); G.add(b.mesh());
  const tr = (p, c, d, name) => { const s = new THREE.Shape(p.map(a => new THREE.Vector2(...a))), g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); const q = new Batch(); q.raw(g, c); const m = q.mesh(); m.position.y = .94; m.userData = { y0: .94, name }; G.add(m); lay.push(m); };
  if (kind === 'arch' || kind === 'gravity') { const gr = kind === 'gravity'; const q = new Batch(), n = 18; for (let i = 0; i < n; i++) { const a = mix(-.95, .95, (i + .5) / n), R = 3; q.box(R * 1.9 / n + .05, 2.6, gr ? .5 : .32, Math.sin(a) * R, 0, -Math.cos(a) * R + 2.4, i % 2 ? '#d6d3c8' : '#c4c1b6', -a); if (gr) for (let k = 0; k < 4; k++) q.box(R * 1.9 / n, 2.1 - k * .5, .3, Math.sin(a) * (R - .4 - k * .28), 0, -Math.cos(a) * (R - .4 - k * .28) + 2.4, '#b9b6aa', -a); } const m = q.mesh(); m.rotation.y = Math.PI / 2; m.position.y = .94; m.userData = { y0: .94, name: gr ? '拱形重力壩體' : '薄拱壩體' }; G.add(m); lay.push(m);
    const r = new Batch(); for (const s of [-1, 1]) r.box(3.6, 3, 1.1, .6, 0, s * 2.5 * .92, '#7d7564'); for (const s of [-1, 1]) { r.rod(V3(0, 2.9, s * .3), V3(1, 2.9, s * 1.5), .07, '#c4412f'); r.cone(.2, .45, 1.05, 2.75, s * 1.6, '#c4412f', 8); } const m2 = r.mesh(); m2.position.y = .94; m2.userData = { y0: .94, name: '兩岸岩盤與推力方向' }; G.add(m2); lay.push(m2); }
  else { tr([[-4.4, 0], [-.4, 2.6], [-.25, 2.6], [-1.1, 0]], '#8d8674', 3.4, '上游殼層與塊石護坡'); tr([[-1.1, 0], [-.25, 2.6], [-.15, 2.6], [-.75, 0]], '#d9b95f', 3.4, '濾層'); tr([[-.75, 0], [-.15, 2.6], [.15, 2.6], [.75, 0]], '#7a4a2c', 3.4, '不透水心層'); tr([[.75, 0], [.15, 2.6], [.25, 2.6], [1.1, 0]], '#d9b95f', 3.4, '濾層'); tr([[1.1, 0], [.25, 2.6], [.4, 2.6], [4.6, 0]], '#a39a7c', 3.4, '下游殼層'); }
  G.traverse(o => o.userData.act = 'section'); let open = 0, tgt = 0; const c = (lay.length - 1) / 2;
  G.userData.toggle = () => { tgt = tgt ? 0 : 1; return tgt; }; G.userData.names = lay.map(l => l.userData.name); G.userData.lay = lay; G.userData.tick = dt => { if (Math.abs(open - tgt) < .001) return; open += (tgt - open) * Math.min(1, dt * 3); lay.forEach((l, i) => { l.position.y = .94 + open * (1.1 + Math.abs(i - c) * -.25); l.position.x = (i - c) * open * .75; }); }; return G;
}
