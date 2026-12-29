// Offline: app files network first, data and fonts cache first, verse recordings kept after the first listen.
const V = 'itqan-app-24', DATA = 'itqan-data-1', AUDIO = 'itqan-audio'; // raise DATA when files in data/ or fonts/ change
const APP = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'data/meta.json', 'icon-192.png', 'icon-512.png', ...['app', 'core', 'ui', 'verse', 'lesson', 'match', 'voice', 'words', 'player', 'plan', 'reciters', 'pwa', 'mark'].map(f => `js/${f}.js`)];
const BASE = ['fonts/hafs.woff2', 'fonts/readex-latin.woff2', 'fonts/readex-ext.woff2', 'fonts/naskh.woff2', 'data/roots.json.gz', 'data/timing.json.gz', 'data/cl/28.json.gz', 'data/cl/27-2.json.gz', 'data/cl/s46-50.json.gz', 'data/cl/s41-45.json.gz', 'data/cl/s39-40.json.gz', 'data/cl/s36-38.json.gz', 'data/cl/s33-35.json.gz', 'data/cl/s29-32.json.gz', 'data/cl/s26-28.json.gz', 'data/cl/s23-25.json.gz', 'data/cl/s20-22.json.gz', 'data/cl/s17-19.json.gz', 'data/cl/s14-16.json.gz', 'data/cl/s11-13.json.gz', 'data/cl/s9-10.json.gz', 'data/cl/s7-8.json.gz', 'data/cl/s5-6.json.gz', 'data/cl/s4-4.json.gz', 'data/cl/s3-3.json.gz', 'data/cl/s2-2.json.gz', ...Array.from({ length: 16 }, (_, i) => `data/q/${i}.json.gz`), ...Array.from({ length: 6 }, (_, i) => `data/w/${i}.json.gz`), 'data/t/0.json.gz', 'data/t/1.json.gz'];
self.addEventListener('install', e => e.waitUntil((async () => {
  await (await caches.open(V)).addAll(APP.map(u => new Request(u, { cache: 'reload' }))); const c = await caches.open(DATA);
  await Promise.all(BASE.map(async u => { if (!await c.match(u)) await c.add(u); })); await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('itqan-') && ![V, DATA, AUDIO].includes(k)) await caches.delete(k); await self.clients.claim(); })()));
/** media elements ask for byte ranges; answer them from the whole file */
async function part(req, res) {
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.get('range') || ''); if (!m) return res;
  const b = await res.blob(), a = +m[1], z = m[2] ? Math.min(+m[2], b.size - 1) : b.size - 1; if (a >= b.size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${b.size}` } });
  return new Response(b.slice(a, z + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': z - a + 1, 'Content-Range': `bytes ${a}-${z}/${b.size}`, 'Accept-Ranges': 'bytes' } });
}
async function audio(req, keep) {
  const c = await caches.open(AUDIO), hit = await c.match(req.url); if (hit) return part(req, hit);
  if (!keep) return fetch(req);
  const r = await fetch(req.url); if (!r.ok) return r; const x = r.clone(); await c.put(req.url, r).catch(() => {}); return part(req, x);
}
async function first(req) { const c = await caches.open(DATA), hit = await c.match(req); if (hit) return hit; const r = await fetch(req); if (r.ok) await c.put(req, r.clone()).catch(() => {}); return r; }
async function fresh(req) {
  const c = await caches.open(V); const old = await c.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await c.match('index.html') : null);
  const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()).catch(() => {}); return r; }); if (!old) return net;
  return Promise.race([net.catch(() => old), new Promise(r => setTimeout(r, 2500, old))]);
}
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (u.host === 'everyayah.com') return e.respondWith(audio(q, true)); if (u.host === 'cdn.mp3quran.net') return e.respondWith(audio(q, false));
  if (u.origin !== location.origin) return; const p = u.pathname; e.respondWith(/\/(fonts|data)\//.test(p) && !p.endsWith('meta.json') ? first(q) : fresh(q));
});
