// Service Worker tối thiểu, chỉ để đáp ứng điều kiện cài đặt PWA.
// Không cache gì: mọi request GET cùng origin đi thẳng vào mạng (pass-through).
// Không đụng dữ liệu ứng dụng, Supabase, authentication, token, realtime hay request ghi.
// Không có offline fallback, nên không bao giờ hiển thị dữ liệu cũ.

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(fetch(request));
});
