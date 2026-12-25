// 把大量小零件合併成一個帶頂點色的網格，減少繪製次數
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const C = new THREE.Color(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const mtl = {
  solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: .04, side: THREE.DoubleSide }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .55 }),
  glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .3, transparent: true, opacity: .38, depthWrite: false }),
  glow: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, emissive: '#ffca7a', emissiveIntensity: 0 }),
  leaf: new THREE.MeshLambertMaterial({ vertexColors: true })
};
export class Batch {
  constructor() { this.g = []; this.m = new THREE.Matrix4(); this.st = []; }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.st.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), S.setScalar(s))); return this; }
  pop() { this.m = this.st.pop(); return this; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)));
    g.applyMatrix4(this.m);
    const n = g.attributes.position.count, a = new Float32Array(n * 3); C.set(color);
    for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.g.push(g); return this;
  }
  // y 一律是底部高度
  box(w, h, d, x, y, z, c, ry = 0, rx = 0, rz = 0) { return this.add(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, rx, ry, rz); }
  cyl(r1, r2, h, x, y, z, c, n = 12) { return this.add(new THREE.CylinderGeometry(r1, r2, h, n), c, x, y + h / 2, z); }
  // 兩點之間的圓桿
  rod(a, b, r, c, n = 6) {
    const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), n);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()));
    const m = a.clone().add(b).multiplyScalar(.5); return this.add(g, c, m.x, m.y, m.z);
  }
  sph(r, x, y, z, c, sy = 1, d = 10) { return this.add(new THREE.SphereGeometry(r, d, Math.max(6, d * .7 | 0)), c, x, y, z, 0, 0, 0, 1, sy, 1); }
  cone(r, h, x, y, z, c, n = 12, ry = 0) { return this.add(new THREE.ConeGeometry(r, h, n), c, x, y + h / 2, z, 0, ry, 0); }
  torus(R, r, x, y, z, c, rx = 0, ry = 0, arc = Math.PI * 2) { return this.add(new THREE.TorusGeometry(R, r, 8, 24, arc), c, x, y, z, rx, ry); }
  // 兩坡屋頂
  roof(w, h, d, x, y, z, c, ry = 0) {
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return this.add(g, c, x, y, z, 0, ry, 0);
  }
  // 四坡微翹屋頂
  hip(w, h, d, x, y, z, c, ry = 0) {
    const g = new THREE.CylinderGeometry(.42, .7071, 1, 4, 3); g.rotateY(Math.PI / 4); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = .5 - p.getY(i), k = Math.abs(p.getX(i)) * Math.abs(p.getZ(i)) * 4; p.setY(i, p.getY(i) + (t > .8 ? k * .22 : -Math.sin(t * Math.PI) * .12)); }
    g.computeVertexNormals(); return this.add(g, c, x, y + h / 2, z, 0, ry, 0, w, h, d);
  }
  raw(g, c) { return this.add(g, c); }
  mesh(mat = mtl.solid, cast = true) {
    if (!this.g.length) return new THREE.Group();
    const g = mergeGeometries(this.g.map(q => { if (!q.attributes.normal) q.computeVertexNormals(); return q; })), m = new THREE.Mesh(g, mat);
    this.g.forEach(q => q.dispose()); this.g = []; m.castShadow = cast; m.receiveShadow = true; return m;
  }
}
// 決定性亂數與雜訊
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x, y, o = 4) => { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s / n; };
export const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const mix = (a, b, t) => a + (b - a) * t;
export function canvasTex(w, h, fn, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
