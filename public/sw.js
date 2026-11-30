// PF Ready service worker: lets the app open offline after the first visit.
// Only the app's own files are cached. Photos and document fields are never cached
// here (they live in page memory only), and Firebase / Gemini requests are not touched.
const CACHE = 'pf-ready-v3'
const SHELL = ['/', '/index.html', '/favicon.svg', '/manifest.webmanifest', '/icon-192.png']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)

  // Pages: network first so judges and users always get the latest build; cached copy when offline.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put('/index.html', copy))
          return res
        })
        .catch(() => caches.match('/index.html')),
    )
    return
  }

  // Hashed build files and Google Fonts never change: cache first.
  const immutable = (url.origin === location.origin && (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/tesseract/'))) || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com'
  // Sample images, photos and icons can change between releases: network first, cached copy offline.
  const images = url.origin === location.origin && (url.pathname.startsWith('/specimens/') || url.pathname.startsWith('/photos/') || url.pathname.startsWith('/people/') || url.pathname.endsWith('.png') || url.pathname.endsWith('.svg'))
  if (!immutable && !images) return
  const save = (res) => {
    if (res.ok || res.type === 'opaque') {
      const copy = res.clone()
      caches.open(CACHE).then((c) => c.put(req, copy))
    }
    return res
  }
  e.respondWith(immutable ? caches.match(req).then((hit) => hit || fetch(req).then(save)) : fetch(req).then(save).catch(() => caches.match(req)))
})
