var CACHE = 'pf-v7';
var WAIT_MS = 5000; // slow network: fall back to the saved copy after this long
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('message', function (e) { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// Only the site shell is saved for offline use. Audio, video, PDFs and the APK are never cached.
function cacheable(url) { return /(\/|\.html|\.js|\.css|\.json|\.webmanifest|\.webp|\.jpg|\.png|\.svg|\.woff2?)$/.test(url.pathname) && url.pathname.slice(-12) !== 'version.json'; }
function save(cache, req, res) {
  if (!res || res.status !== 200 || res.type !== 'basic') return;
  var u = new URL(req.url);
  // keep one copy per file: drop older ?v= copies of the same path
  cache.keys().then(function (ks) {
    ks.forEach(function (k) { var ku = new URL(k.url); if (ku.pathname === u.pathname && ku.search !== u.search) cache.delete(k); });
  }).catch(function () {});
  cache.put(req, res.clone()).catch(function () {});
}
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.slice(-12) === 'version.json') return;
  if (req.headers.has('range')) return;
  var isStatic = /^\/(photos|fonts)\//.test(url.pathname);
  if (isStatic) {
    e.respondWith(caches.open(CACHE).then(function (cache) {
      return cache.match(req).then(function (hit) {
        var fetcher = fetch(req).then(function (res) {
          save(cache, req, res);
          return res;
        }).catch(function () { return hit; });
        return hit || fetcher;
      });
    }));
    return;
  }
  if (!cacheable(url) && req.mode !== 'navigate') return;
  // Network first, so updates always arrive. The saved copy is used only when offline or very slow.
  e.respondWith(caches.open(CACHE).then(function (cache) {
    var key = req.mode === 'navigate' ? new Request(url.origin + url.pathname) : req;
    var net = fetch(req).then(function (res) { save(cache, key, res); return res; });
    var fallback = function () { return cache.match(key, { ignoreSearch: req.mode === 'navigate' }).then(function (hit) { return hit || (req.mode === 'navigate' ? cache.match(url.origin + '/') : hit); }); };
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () { fallback().then(function (hit) { if (hit && !done) { done = true; resolve(hit); } }); }, WAIT_MS);
      net.then(function (res) { if (!done) { done = true; clearTimeout(timer); resolve(res); } }, function (err) {
        clearTimeout(timer);
        if (done) return;
        fallback().then(function (hit) { if (done) return; done = true; if (hit) resolve(hit); else reject(err); });
      });
    });
  }));
});
