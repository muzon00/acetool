/* 산업위생 공부 서비스 워커 — 늘 최신 화면을 먼저 받고(네트워크 우선), 인터넷이 끊기거나 4초 넘게 응답이 없으면 저장해 둔 화면을 보여줌.
   책 PDF · 필기 · 문제는 여기(캐시)가 아니라 기기 안 IndexedDB에 있음. 다른 앱 캐시는 건드리지 않음 (study- 로 시작하는 것만 정리)
   pdf.js 버전 바꾸면 CACHE 이름도 바꾼다 */
const CACHE = 'study-v1';
const PRE = ['./', './manifest.webmanifest', './icon.svg', './icon-180.png', './icon-192.png', './icon-512.png', './vendor/pdfjs-4.10.38/pdf.mjs', './vendor/pdfjs-4.10.38/pdf.worker.mjs'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRE)).catch(() => { }).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('study-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.search.includes('b=')) return;
  /* 브라우저 저장본을 그냥 쓰지 않고 서버에 바뀌었는지 물어봄 */
  const req = r.mode === 'navigate' ? new Request(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(r, { cache: 'no-cache' });
  const net = fetch(req).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(ca => ca.put(r, c)); } return res; });
  /* 주소가 똑같은 것 먼저, 화면 요청은 ?v= 번호를 빼고도 찾음 (cmaps · 글꼴은 쓸 때 저장됨) */
  const cached = () => caches.match(r).then(m => m || (r.mode === 'navigate' ? caches.match(r, { ignoreSearch: true }).then(x => x || caches.match('./', { ignoreSearch: true })) : undefined));
  /* 4초 안에 오면 새 것, 늦으면 저장된 것 먼저 (저장된 게 없으면 계속 기다림) */
  e.respondWith(new Promise(resolve => {
    let done = false; const fin = v => { if (!done && v) { done = true; resolve(v); } };
    const t = setTimeout(() => cached().then(fin), 4000);
    net.then(res => { clearTimeout(t); fin(res); }).catch(() => { clearTimeout(t); cached().then(m => { if (m) fin(m); else { done = true; resolve(Response.error()); } }); });
  }));
});
