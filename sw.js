/* 메이비즈 스튜디오 — Service Worker
   설치 조건(안드로이드 크롬 정식 PWA 설치) 충족용.
   네트워크 우선 + 실패 시 캐시 → 배포 후 새 내용이 바로 반영되고, 오프라인에서도 열린다. */
const CACHE = 'maybeads-studio-v11';
const CORE = ['./', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(CORE)).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    try {
      // 화면(index.html)은 HTTP 캐시를 건너뛰고 항상 새로 받아 온다 → 새 배포가 바로 반영
      const res = await fetch(req, req.mode === 'navigate' ? { cache: 'reload' } : undefined);
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    } catch (e) {
      const hit = await caches.match(req);
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const shell = await caches.match('./');
        if (shell) return shell;
      }
      throw e;
    }
  })());
});
