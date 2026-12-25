// 離線安裝：註冊 service worker 與安裝按鈕
let ev = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; });
addEventListener('twres-help', () => { const b = document.querySelector('#inst'); if (ev && b) { b.innerHTML = '<button class="go" style="margin:12px 0 0;padding-inline:22px">安裝到桌面或主畫面</button>'; b.firstChild.onclick = async () => { ev.prompt(); await ev.userChoice; ev = null; b.innerHTML = ''; }; } });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.warn('service worker', e.message)));
