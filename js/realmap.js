// 實景地圖：MapLibre GL JS＋衛星影像＋真實高程
import { RES } from './data/index.js';
let map, orb = 0; const add = (t, o) => new Promise((r, j) => { const e = Object.assign(document.createElement(t), o); e.onload = r; e.onerror = j; document.head.append(e); });
export async function openMap(r, pick) {
  if (!window.maplibregl) { await Promise.all([add('link', { rel: 'stylesheet', href: 'lib/maplibre-gl.css' }), add('script', { src: 'lib/maplibre-gl.js' })]); }
  const M = window.maplibregl, v = r ? { center: [r.lon, r.lat], zoom: 14.1, pitch: 62, bearing: 20 } : { center: [120.95, 23.75], zoom: 7.3, pitch: 40, bearing: 0 };
  if (!map) { map = new M.Map({ container: 'map', ...v, maxPitch: 80, attributionControl: { compact: false }, style: { version: 8, sources: { sat: { type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 18, attribution: '影像 © Esri, Maxar, Earthstar Geographics' }, dem: { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], tileSize: 256, encoding: 'terrarium', maxzoom: 14, attribution: '高程 Mapzen / AWS Terrain Tiles' } }, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#0f3d3c' } }, { id: 'sat', type: 'raster', source: 'sat' }], terrain: { source: 'dem', exaggeration: 1.25 } } }); map.addControl(new M.NavigationControl({ visualizePitch: true }), 'bottom-right'); map.addControl(new M.ScaleControl(), 'bottom-left'); window.__map = map;
    for (const q of RES) { const e = document.createElement('div'); e.className = 'mk'; e.title = q.name; const p = new M.Popup({ offset: 16 }).setHTML(`<b>${q.name}</b><br>${q.type}，高 ${q.height} 公尺，長 ${q.length.toLocaleString()} 公尺<br>${q.place}`); new M.Marker({ element: e }).setLngLat([q.lon, q.lat]).setPopup(p).addTo(map); } }
  else { map.resize(); map.jumpTo(v); } setOrb(false);
}
export function setOrb(on) { cancelAnimationFrame(orb); orb = 0; if (on && map) { const f = () => { map.setBearing(map.getBearing() + .12); orb = requestAnimationFrame(f); }; f(); } return !!orb; }
export const orbiting = () => !!orb;
