/* build: 2026-12-27-360 */
/* Service worker: بيخلي الموقع يفتح من غير نت.
   - HTML و التنقل: من الشبكة الأول، ولو مفيش نت من الكاش.
   - الملفات (js/css/صور/خطوط): من الكاش على طول، وبيتحدث في الخلفية.
   - اسم الكاش بيتغيّر مع كل نشر (من version.json) فالكاش القديم بيتمسح. */
var CACHE = 'pf-v12';
var WAIT_MS = 4000;

self.addEventListener('install', function (e) {
  e.waitUntil(
    fetch('version.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && j.v) CACHE = 'pf-' + String(j.v).replace(/[^0-9A-Za-z._-]/g, ''); })
      .catch(function () { })
      /* v231: مش بنحمّل الكاش على أول فتح — بنستنى ٨ ثواني بعد التركيب وبنستنى الشبكة تبقى فاضية.
         على نت بطيء (2G/3G أو Data Saver) منعملش precache خالص عشان ما نزاحمش تحميل الصفحة. */
      .then(function () { return self.skipWaiting(); })
      .then(function () {
        var c = navigator.connection || {};
        var slow = c.saveData === true || /(^|-)2g$/.test(c.effectiveType || '') || c.effectiveType === '3g';
        if (slow) return null;
        return new Promise(function (res) { setTimeout(res, 8000); }).then(precache).catch(function () { });
      })
  );
});

self.addEventListener('message', function (e) { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* app shell: الصفحة نفسها + ملفاتها الأساسية بس */
function precache() {
  return caches.open(CACHE).then(function (cache) {
    return fetch('/', { cache: 'no-store' }).then(function (res) {
      if (!res || !res.ok) return null;
      return res.clone().text().then(function (html) {
        var puts = [cache.put('/', res.clone()), cache.put('/index.html', res)];
        var re = /(?:src|href)="([^"]+\.(?:js|css)(?:\?[^"]*)?)"/g, m, urls = [];
        while ((m = re.exec(html))) { if (urls.indexOf(m[1]) < 0) urls.push(m[1]); }
        urls.forEach(function (u) {
          puts.push(fetch(u, { cache: 'reload' }).then(function (r) {
            if (r && r.ok) return cache.put(u, r);
          }).catch(function () { }));
        });
        return Promise.all(puts);
      });
    }).catch(function () { return null; });
  });
}

function isCode(url) { return /\.(js|css|json|webmanifest)$/i.test(url.pathname); }
function isAsset(url) {
  return /\.(js|css|json|webmanifest|webp|jpg|jpeg|png|svg|gif|ico|woff2?|ttf)$/i.test(url.pathname);
}
function isVersion(url) { return /\/version\.json$/.test(url.pathname); }
function save(cache, req, res) {
  if (!res || res.status !== 200 || res.type !== 'basic') return;
  var u = new URL(req.url);
  cache.keys().then(function (ks) {
    ks.forEach(function (k) { var ku = new URL(k.url); if (ku.pathname === u.pathname && ku.search !== u.search) cache.delete(k); });
  }).catch(function () { });
  cache.put(req, res.clone()).catch(function () { });
}

self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (isVersion(url)) return;                 /* version.json دايمًا من الشبكة */
  if (req.headers.has('range')) return;

  /* v325: الكود (js/css/json) من الشبكة الأول بمهلة قصيرة — أي تحديث بيوصل فورًا من غير ما المستخدم يمسح حاجة */
  if (isCode(url) && req.mode !== 'navigate') {
    e.respondWith(caches.open(CACHE).then(function (cache) {
      return new Promise(function (resolve) {
        var done = false;
        var timer = setTimeout(function () {
          cache.match(req).then(function (hit) { if (!done && hit) { done = true; resolve(hit); } });
        }, 2500);
        fetch(req, { cache: 'no-store' }).then(function (res) {
          if (done) return;
          done = true; clearTimeout(timer); save(cache, req, res); resolve(res);
        }).catch(function () {
          clearTimeout(timer);
          cache.match(req).then(function (hit) { if (done) return; done = true; if (hit) resolve(hit); });
        });
      });
    }));
    return;
  }

  /* الصور والأصوات والخطوط: من الكاش فورًا وبيتحدث في الخلفية */
  if (isAsset(url) && req.mode !== 'navigate') {
    e.respondWith(caches.open(CACHE).then(function (cache) {
      return cache.match(req).then(function (hit) {
        var net = fetch(req).then(function (res) { save(cache, req, res); return res; }).catch(function () { return hit; });
        return hit || net;
      });
    }));
    return;
  }

  /* التنقل والصفحات: الشبكة الأول، والكاش لو النت قطع أو بطيء */
  e.respondWith(caches.open(CACHE).then(function (cache) {
    var key = req.mode === 'navigate' ? new Request(url.origin + url.pathname) : req;
    var net = fetch(req).then(function (res) { save(cache, key, res); return res; });
    var fallback = function () {
      return cache.match(key, { ignoreSearch: req.mode === 'navigate' }).then(function (hit) {
        return hit || (req.mode === 'navigate' ? cache.match(url.origin + '/') : hit);
      });
    };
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
