// 改過任何檔案後，把 VERSION 加一，使用者下次開啟就會更新
const VERSION = 'twres-v1';
const CORE = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'assets/taiwan-dem.png', 'assets/fonts/title.woff2', 'assets/fonts/gauge.woff2', 'icons/icon-192.png', 'icons/icon-512.png',
  'lib/gsap.min.js', 'lib/three/three.module.min.js', 'lib/three/addons/OrbitControls.js', 'lib/three/addons/BufferGeometryUtils.js',
  'js/main.js', 'js/live.js', 'js/sim.js', 'js/speech.js', 'js/audio.js', 'js/physics.js', 'js/realmap.js', 'js/dash.js', 'js/dialogs.js', 'js/pwa.js', 'js/data/index.js', 'js/data/reservoirs-a.js', 'js/data/reservoirs-b.js',
  'js/world/batch.js', 'js/world/terrain.js', 'js/world/water.js', 'js/world/dam.js', 'js/world/props.js', 'js/world/landmarks.js', 'js/world/site.js', 'js/world/taiwan.js'];
const EXTRA = ['lib/Tone.js', 'lib/rapier.es.js', 'lib/maplibre-gl.js', 'lib/maplibre-gl.css']; // 較大的選用函式庫，失敗不影響安裝
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(async c => { await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))); await Promise.allSettled(EXTRA.map(u => c.add(u))); await self.skipWaiting(); })));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('twres-') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return; // 水情與地圖圖磚一律走網路
  const page = e.request.mode === 'navigate', put = r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(k => k.put(page ? 'index.html' : e.request, c)); } return r; };
  if (page || /\.(js|css|webmanifest)$/.test(u.pathname) && !u.pathname.includes('/lib/')) e.respondWith(fetch(e.request).then(put).catch(() => caches.match(page ? 'index.html' : e.request, { ignoreSearch: true })));
  else e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(put)));
});
