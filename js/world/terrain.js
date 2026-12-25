// 示意縮景地形：以「湖與河谷的有號距離場」決定水岸，再疊上雜訊山勢與整平範圍
import * as THREE from 'three';
import { fbm, ss, mix, noise, rng, canvasTex } from './batch.js';
export const X0 = -215, X1 = 215, Z0 = -275, Z1 = 175;
function capsule(px, pz, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t) - mix(a[2], b[2], t); }
const smin = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k / 4; };
export class Terrain {
  constructor(geo, seed) { this.g = geo; this.seed = seed * 13.7; this.pads = []; }
  // 整平：pts 為 [x,z,y]，w 半寬，f 邊坡寬
  pad(pts, w, f = 6, mode) { const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]), r = w + f; this.pads.push({ pts, w, f, mode, b: [Math.min(...xs) - r, Math.max(...xs) + r, Math.min(...zs) - r, Math.max(...zs) + r] }); return this; }
  sdf(x, z) {
    const g = this.g; let d = 1e3;
    for (const br of g.lake) for (let i = 1; i < br.length; i++) d = smin(d, capsule(x, z, br[i - 1], br[i]), 6);
    let e = 1e3; for (let i = 1; i < g.down.length; i++) e = smin(e, capsule(x, z, g.down[i - 1], g.down[i]), 6);
    // 上游湖盆不可越過壩軸，下游河谷不可侵入上游
    if (z > 0) d += z * 2.2; else e -= z * 2.2;
    let r = smin(d, e, 4);
    r += (fbm(x * .045 + this.seed, z * .045, 3) - .5) * 9 * ss(8, 40, Math.abs(z));
    if (z < 0) for (const i of g.islands) r = Math.max(r, (i[2] - Math.hypot(x - i[0], z - i[1])) * 1.1);
    return r;
  }
  river(x, z) { const r = this.g.river; let d = 1e3; for (let i = 1; i < r.length; i++) d = Math.min(d, capsule(x, z, [...r[i - 1], this.g.rw], [...r[i], this.g.rw])); return d; }
  base(x, z) {
    const g = this.g, d = this.sdf(x, z); let h;
    if (d < 0) {
      const dep = g.H * (z < 0 ? mix(1, .3, ss(0, 230, -z)) : 1), w = Math.max(6, g.L / 2 * g.bank);
      h = -dep * ss(0, 1, Math.min(1, -d / w)) ** .8;
      if (z < -20) h += (fbm(x * .08, z * .08 + this.seed, 3) - .5) * 2.4 * ss(0, 10, -d);
      if (z > 0) { h += (fbm(x * .05, z * .05, 2) - .5) * .8 * ss(30, 70, z); }
    } else {
      const n = fbm(x * .017 + this.seed, z * .017 + 3, 5), rid = 1 - Math.abs(2 * fbm(x * .021 + 40, z * .021 + this.seed, 4) - 1);
      const far = ss(60, 200, Math.hypot(x, z + 40));
      h = Math.min(d * .42, 4) + g.amp * (1 - Math.exp(-d / g.scale)) * (.25 + .75 * n + .55 * rid * rid) * (1 + far * .35);
      if (z < 0) for (const i of g.islands) if (Math.hypot(x - i[0], z - i[1]) < i[2] + 5) { h = 2.6 * (1 - Math.exp(-d * .5)) + (n - .4) * 2.2 * Math.min(1, d * .4); break; }
    }
    if (z > -4) { const r = this.river(x, z); if (r < 3 && h < -g.H + 6) h = Math.min(h, -g.H - 1.9 * ss(3, -3, r)); }
    return h;
  }
  h(x, z) {
    let h = this.base(x, z); const h0 = h;
    for (const p of this.pads) {
      const b = p.b; if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) continue;
      let D = 1e3, y = 0; const q = p.pts;
      if (q.length === 1) { D = Math.hypot(x - q[0][0], z - q[0][1]); y = q[0][2]; }
      for (let i = 1; i < q.length; i++) { const a = q[i - 1], c = q[i], dx = c[0] - a[0], dz = c[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), dd = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (dd < D) { D = dd; y = mix(a[2], c[2], t); } }
      if (D >= p.w + p.f) continue;
      const t = mix(y, h, ss(p.w, p.w + p.f, D));
      h = p.mode === 'cut' ? Math.min(h, t) : p.mode === 'fill' ? Math.max(h, t) : t;
    }
    if (this.cap) { const c = this.cap(x, z); if (h > c) h = this.capSide * x > 0 ? c : h > h0 ? Math.max(h0, c) : h; } // 整平填土不可穿出壩面
    return h;
  }
  build() {
    const g = this.g, nx = 236, nz = 262, pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), col = new Float32Array(nx * nz * 3), D = new Float32Array(nx * nz);
    const wx = u => { const s = u * 2 - 1; return (s * .55 + s * Math.abs(s) * .45) * 215; }, wz = v => { const s = v * 2 - 1.24; const m = s < 0 ? 275 / 1.24 / (.55 + .45 * 1.24) : 175 / .76 / (.55 + .45 * .76); return (s * .55 + s * Math.abs(s) * .45) * m; };
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
      const x = wx(i / (nx - 1)), z = wz(j / (nz - 1)); pos[k * 3] = x; pos[k * 3 + 1] = this.h(x, z); pos[k * 3 + 2] = z; uv[k * 2] = (x + pos[k * 3 + 1] * .8) / 14; uv[k * 2 + 1] = (z + pos[k * 3 + 1] * .8) / 14; D[k] = this.sdf(x, z);
    }
    const idx = new Uint32Array((nx - 1) * (nz - 1) * 6); for (let j = 0, k = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; idx[k++] = a; idx[k++] = a + nx; idx[k++] = a + 1; idx[k++] = a + 1; idx[k++] = a + nx; idx[k++] = a + nx + 1; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
    const N = geo.attributes.normal.array, c = new THREE.Color(), t = new THREE.Color();
    const F = { broad: ['#3f6b35', '#5d8640', '#86a357'], conifer: ['#2c5236', '#41683f', '#768a52'], tropic: ['#4a7a35', '#6d9641', '#9db05a'] }[g.forest];
    for (let k = 0; k < nx * nz; k++) {
      const x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2], sl = 1 - N[k * 3 + 1], n = fbm(x * .06, z * .06, 3), n2 = noise(x * .4, z * .4);
      if (y < .4 && z < 4 && D[k] < 3) { // 湖床：越深越灰，水岸帶是裸露土石
        c.set('#a8946c').lerp(t.set('#7a7058'), ss(0, -g.H * .7, y)).lerp(t.set('#5f5a4a'), n * .4); const band = Math.abs(((y * 2.1) % 1) - .5); c.multiplyScalar(.9 + band * .2);
        if (g.silted && z < -50) c.lerp(t.set('#8d8778'), .7);
      } else {
        c.set(F[0]).lerp(t.set(F[1]), ss(.3, .62, n)).lerp(t.set(F[2]), ss(.58, .85, n2) * .5);
        if (z > 0 && y < -g.H + 5) { // 下游河階與農田
          c.lerp(t.set('#93a85c'), .55);
          if (g.plain && D[k] < -14 && this.river(x, z) > 9 && z > 42) { const a = Math.floor(x / 9 + 40), b = Math.floor(z / 6 + 40), q = noise(a * 3.1, b * 5.7); c.set(q < .3 ? '#7fae45' : q < .55 ? '#a9bf56' : q < .8 ? '#c9b566' : '#5f9a58'); if ((x / 9 + 40) % 1 < .09 || (z / 6 + 40) % 1 < .12) c.set('#8d8361'); }
          const r = this.river(x, z); if (r < 4) c.lerp(t.set('#a9a08a'), ss(4, 0, r));
        }
        c.lerp(t.set('#aaa18b'), ss(.36, .64, sl) * .8);
      }
      for (const p of this.pads) if (p.col) { const b = p.b; if (x > b[0] && x < b[1] && z > b[2] && z < b[3]) { let d = 1e3; const q = p.pts; if (q.length === 1) d = Math.hypot(x - q[0][0], z - q[0][1]); for (let i = 1; i < q.length; i++) d = Math.min(d, capsule(x, z, [q[i - 1][0], q[i - 1][1], 0], [q[i][0], q[i][1], 0])); c.lerp(t.set(p.col), ss(p.w + 1.5, p.w - .5, d)); } }
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const map = canvasTex(256, 256, (q, w) => { const r = rng(5), im = q.createImageData(w, w); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const a = i / w * Math.PI * 2, b = j / w * Math.PI * 2, v = 205 + (fbm(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + Math.cos(b) * 3 + 9 + Math.sin(b) * 7, 4) - .5) * 90 + (r() - .5) * 46, o = (j * w + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = v; im.data[o + 3] = 255; } q.putImageData(im, 0, 0); }, true);
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, map })); m.receiveShadow = true; m.name = 'terrain';
    // 供水面著色器查詢的高度圖
    const R = 256, a = new Uint16Array(R * R); this.R = R; this.grid = new Float32Array(R * R);
    for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { const v = this.h(mix(X0, X1, (i + .5) / R), mix(Z0, Z1, (j + .5) / R)); this.grid[j * R + i] = v; a[j * R + i] = THREE.DataUtils.toHalfFloat(v); }
    const tex = new THREE.DataTexture(a, R, R, THREE.RedFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; this.tex = tex; this.mesh = m; return m;
  }
  fast(x, z) { const R = this.R, i = Math.min(R - 1, Math.max(0, (x - X0) / (X1 - X0) * R | 0)), j = Math.min(R - 1, Math.max(0, (z - Z0) / (Z1 - Z0) * R | 0)); return this.grid[j * R + i]; }
  // 從湖內某點朝某方向走到岸邊
  shore(x, z, dx, dz) { const l = Math.hypot(dx, dz); dx /= l; dz /= l; for (let i = 0; i < 160; i++) { if (this.h(x, z) > .3) break; x += dx; z += dz; } return [x, z]; }
}
