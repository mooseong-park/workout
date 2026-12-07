// 오프라인용 캐시: 헬스장에서 신호가 약해도 열리게 한다.
const V = 'workout-v6';
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(c => c.addAll(['./', 'index.html', 'manifest.json', 'icon.svg', 'icon-192.png'])));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const put = (req, res) => { if (res && res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(req, cp)); } return res; };
// 페이지는 네트워크 우선(새 버전 반영)이되 3초 안에 답이 없으면 캐시를 쓴다. 이미지는 캐시 우선.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.destination === 'image') {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => put(req, res))));
    return;
  }
  e.respondWith(new Promise(resolve => {
    let done = false;
    const fallback = () => caches.match(req).then(r => { if (r && !done) { done = true; resolve(r); } return r; });
    const timer = setTimeout(fallback, 3000);
    fetch(req, { cache: 'no-cache' }).then(res => { clearTimeout(timer); put(req, res); if (!done) { done = true; resolve(res); } })
      .catch(() => { clearTimeout(timer); fallback().then(r => { if (!done) { done = true; resolve(r || Response.error()); } }); });
  }));
});
