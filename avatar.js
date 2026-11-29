/* Avatar maker. Loaded only on #/avatar. The photo never leaves the phone: it is drawn and processed on a canvas, nothing is uploaded or stored. */
(function () {
  var S = 512;
  var BGS = [['b1', ['#7c3aed', '#06b6d4']], ['b2', ['#f97316', '#e11d48']], ['b3', ['#10b981', '#0ea5e9']], ['b4', ['#1e293b', '#475569']], ['b5', ['#f472b6', '#fbbf24']], ['b6', ['#fde68a', '#fb923c']]];
  var ACCS = [['glasses', 'نظارة', 'Glasses'], ['shades', 'نظارة شمس', 'Sunglasses'], ['cap', 'كاب', 'Cap'], ['crown', 'تاج', 'Crown'], ['phones', 'سماعات', 'Headphones'], ['party', 'قبعة حفلة', 'Party hat'], ['stars', 'نجوم', 'Stars'], ['hearts', 'قلوب', 'Hearts']];
  var FRAMES = [['ring', 'حلقة', 'Ring'], ['gold', 'ذهبي', 'Gold'], ['neon', 'نيون', 'Neon'], ['none', 'بدون', 'None']];
  var T = {
    ar: { title: 'صانع أفاتار', note: 'اختار صورتك وهتتحول لأفاتار مرسوم. كله على موبايلك ومفيش حاجة بتترفع.', pick: 'اختار صورة', again: 'غيّر الصورة', bg: 'الخلفية', fr: 'الإطار', ac: 'إكسسوارات', st: 'درجة الرسم', pos: 'الإكسسوار فوق وتحت', posx: 'الإكسسوار يمين وشمال', siz: 'حجمه', dl: 'تنزيل PNG', sh: 'مشاركة', err: 'الصورة ما اتفتحتش، جرب صورة تانية.', none: 'اختار صورة الأول.' },
    en: { title: 'Avatar maker', note: 'Pick a photo and it turns into a drawn avatar. Everything stays on your phone.', pick: 'Choose a photo', again: 'Change photo', bg: 'Background', fr: 'Frame', ac: 'Accessories', st: 'Cartoon strength', pos: 'Accessory up and down', posx: 'Accessory left and right', siz: 'Size', dl: 'Download PNG', sh: 'Share', err: 'Could not open this photo, try another.', none: 'Choose a photo first.' }
  };
  function grad(c, a, b, x0, y0, x1, y1) { var g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  // cartoon: blur, quantize colours, dark edges. Work at 256px so it stays instant.
  function cartoon(img, strength) {
    var N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; var c = cv.getContext('2d');
    var sc = Math.max(N / img.width, N / img.height), w = img.width * sc, h = img.height * sc;
    c.imageSmoothingQuality = 'high'; c.drawImage(img, (N - w) / 2, h > N ? (N - h) * (h > N * 2 ? 0 : 0.12) : (N - h) / 2, w, h);
    var d = c.getImageData(0, 0, N, N), px = d.data, i, x, y, k;
    var tmp = new Uint8ClampedArray(px.length);
    for (var pass = 0; pass < 2; pass++) {
      for (y = 1; y < N - 1; y++) for (x = 1; x < N - 1; x++) for (k = 0; k < 3; k++) {
        var o = (y * N + x) * 4 + k;
        tmp[o] = (px[o] * 4 + px[o - 4] + px[o + 4] + px[o - N * 4] + px[o + N * 4]) / 8;
      }
      for (y = 1; y < N - 1; y++) for (x = 1; x < N - 1; x++) for (k = 0; k < 3; k++) { o = (y * N + x) * 4 + k; px[o] = tmp[o]; }
    }
    var lum = new Float32Array(N * N); for (i = 0; i < N * N; i++) lum[i] = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11;
    var lv = 3 + Math.round((100 - strength) / 100 * 7), step = 255 / (lv - 1);
    for (i = 0; i < N * N; i++) {
      var r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2], l = lum[i];
      r = l + (r - l) * 1.35; g = l + (g - l) * 1.35; b = l + (b - l) * 1.35;
      px[i * 4] = Math.max(0, Math.min(255, Math.round(r / step) * step));
      px[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(g / step) * step));
      px[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(b / step) * step));
    }
    var thr = 70 - strength * 0.35;
    for (y = 1; y < N - 1; y++) for (x = 1; x < N - 1; x++) {
      var p = y * N + x, gx = -lum[p - N - 1] - 2 * lum[p - 1] - lum[p + N - 1] + lum[p - N + 1] + 2 * lum[p + 1] + lum[p + N + 1], gy = -lum[p - N - 1] - 2 * lum[p - N] - lum[p - N + 1] + lum[p + N - 1] + 2 * lum[p + N] + lum[p + N + 1];
      var m = Math.sqrt(gx * gx + gy * gy);
      if (m > thr) { var a = Math.min(1, (m - thr) / 60) * 0.85; px[p * 4] *= 1 - a; px[p * 4 + 1] *= 1 - a; px[p * 4 + 2] *= 1 - a; }
    }
    c.putImageData(d, 0, 0); return cv;
  }
  function acc(c, id, cx, cy, s) {
    c.save(); c.translate(cx, cy); c.scale(s, s); c.lineJoin = 'round'; c.lineCap = 'round';
    if (id === 'glasses' || id === 'shades') {
      c.lineWidth = 9; c.strokeStyle = '#111827'; c.fillStyle = id === 'shades' ? 'rgba(15,23,42,.9)' : 'rgba(186,230,253,.28)';
      [-62, 62].forEach(function (dx) { c.beginPath(); c.arc(dx, 0, 44, 0, 6.2832); c.fill(); c.stroke(); });
      c.beginPath(); c.moveTo(-18, -6); c.quadraticCurveTo(0, -18, 18, -6); c.stroke();
      c.beginPath(); c.moveTo(-106, -4); c.lineTo(-136, -14); c.moveTo(106, -4); c.lineTo(136, -14); c.stroke();
      if (id === 'glasses') { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 5; [-62, 62].forEach(function (dx) { c.beginPath(); c.arc(dx, 0, 30, 3.6, 4.5); c.stroke(); }); }
    } else if (id === 'cap') {
      c.lineWidth = 8; c.strokeStyle = '#111827'; c.fillStyle = '#ef4444';
      c.beginPath(); c.moveTo(-120, 0); c.bezierCurveTo(-120, -110, 120, -110, 120, 0); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#b91c1c'; c.beginPath(); c.moveTo(-120, 0); c.quadraticCurveTo(0, 22, 120, 0); c.quadraticCurveTo(190, 8, 175, 34); c.quadraticCurveTo(0, 36, -120, 18); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -78, 11, 0, 6.2832); c.fill();
    } else if (id === 'crown') {
      c.lineWidth = 8; c.strokeStyle = '#7c2d12'; c.fillStyle = '#facc15';
      c.beginPath(); c.moveTo(-100, 40); c.lineTo(-110, -50); c.lineTo(-52, -10); c.lineTo(0, -80); c.lineTo(52, -10); c.lineTo(110, -50); c.lineTo(100, 40); c.closePath(); c.fill(); c.stroke();
      [['#ef4444', -60], ['#38bdf8', 0], ['#22c55e', 60]].forEach(function (g) { c.fillStyle = g[0]; c.beginPath(); c.arc(g[1], 14, 12, 0, 6.2832); c.fill(); c.stroke(); });
    } else if (id === 'phones') {
      c.lineWidth = 14; c.strokeStyle = '#1e293b'; c.beginPath(); c.arc(0, 40, 160, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
      c.fillStyle = '#7c3aed'; c.strokeStyle = '#111827'; c.lineWidth = 6;
      [-1, 1].forEach(function (sd) { c.beginPath(); c.ellipse(sd * 158, 66, 26, 48, 0, 0, 6.2832); c.fill(); c.stroke(); });
    } else if (id === 'party') {
      c.lineWidth = 7; c.strokeStyle = '#111827'; c.fillStyle = '#ec4899';
      c.beginPath(); c.moveTo(-70, 50); c.lineTo(0, -120); c.lineTo(70, 50); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = '#fde047'; c.lineWidth = 9; c.beginPath(); c.moveTo(-42, -10); c.lineTo(42, 12); c.moveTo(-22, -58); c.lineTo(22, -40); c.stroke();
      c.fillStyle = '#fde047'; c.beginPath(); c.arc(0, -124, 14, 0, 6.2832); c.fill();
    } else if (id === 'stars') {
      [[-170, -60, 22], [168, -90, 28], [-150, 120, 16], [160, 110, 20], [0, -170, 18]].forEach(function (a) { star(c, a[0], a[1], a[2] * 1.4, '#fde047'); });
    } else if (id === 'hearts') {
      [[-170, -70, 40], [165, -80, 52], [-150, 110, 30], [150, 120, 36]].forEach(function (a) { heart(c, a[0], a[1], a[2], '#fb7185'); });
    }
    c.restore();
  }
  function star(c, x, y, r, col) { c.fillStyle = col; c.strokeStyle = '#a16207'; c.lineWidth = 3; c.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); } c.closePath(); c.fill(); c.stroke(); }
  function heart(c, x, y, s, col) { c.fillStyle = col; c.strokeStyle = '#be123c'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + s * 0.35); c.bezierCurveTo(x - s * 0.9, y - s * 0.4, x - s * 0.2, y - s * 0.9, x, y - s * 0.25); c.bezierCurveTo(x + s * 0.2, y - s * 0.9, x + s * 0.9, y - s * 0.4, x, y + s * 0.35); c.fill(); c.stroke(); }
  var ACC_Y = { glasses: -20, shades: -20, cap: -110, crown: -170, phones: 0, party: -190, stars: 0, hearts: 0 };

  function render(root) {
    var ar = document.documentElement.lang !== 'en', s = T[ar ? 'ar' : 'en'];
    var cfg = (((window.pfGamesCfg || {}).memes || {}).av) || {}, off = cfg.off || [];
    var bgs = BGS.filter(function (b) { return off.indexOf(b[0]) < 0; }); if (!bgs.length) bgs = BGS.slice(0, 1);
    var accs = ACCS.filter(function (a) { return off.indexOf(a[0]) < 0; });
    var st = { bg: bgs[0], fr: 'ring', on: {}, strength: 60, px: 0, py: 0, size: 100 }, photo = null, toon = null, blob = null, raf = 0;
    var cv0 = null;
    root.innerHTML = '<a class="pf-g-exit pf-x-av" href="#/fun">' + (ar ? '✕ خروج' : '✕ Exit') + '</a><div class="pf-pagehead"><div class="pf-eyebrow">AVATAR</div><h2 class="pf-h2">' + s.title + '</h2></div><p class="pf-para">' + s.note + '</p>' +
      '<div class="pf-st-prev pf-av-prev"><canvas id="pf-av-c" width="' + S + '" height="' + S + '"></canvas></div><p class="pf-mm-note" id="pf-av-e">' + s.none + '</p>' +
      '<label class="pf-mm-btn pf-mm-own" for="pf-av-f" id="pf-av-pick">' + s.pick + '</label><input type="file" id="pf-av-f" accept="image/*" hidden>' +
      '<div id="pf-av-ctl" hidden><div class="pf-mm-lab">' + s.bg + '</div><div class="pf-av-bgs" id="pf-av-bgs"></div>' +
      '<div class="pf-mm-lab">' + s.fr + '</div><div class="pf-qr-occ" id="pf-av-frs"></div>' +
      '<div class="pf-mm-lab">' + s.ac + '</div><div class="pf-qr-occ" id="pf-av-acs"></div>' +
      '<label class="pf-mm-lab" for="pf-av-st">' + s.st + '</label><input type="range" id="pf-av-st" min="0" max="100" value="60" class="pf-av-rg">' +
      '<label class="pf-mm-lab" for="pf-av-px">' + s.posx + '</label><input type="range" id="pf-av-px" min="-120" max="120" value="0" class="pf-av-rg">' +
      '<label class="pf-mm-lab" for="pf-av-py">' + s.pos + '</label><input type="range" id="pf-av-py" min="-80" max="80" value="0" class="pf-av-rg">' +
      '<label class="pf-mm-lab" for="pf-av-sz">' + s.siz + '</label><input type="range" id="pf-av-sz" min="60" max="160" value="100" class="pf-av-rg">' +
      '<div class="pf-mm-btns"><button type="button" class="pf-mm-btn pf-mm-pri" id="pf-av-dl">' + s.dl + '</button><button type="button" class="pf-mm-btn" id="pf-av-sh">' + s.sh + '</button></div></div>';
    var $ = function (id) { return document.getElementById(id); };
    $('pf-av-bgs').innerHTML = bgs.map(function (b, i) { return '<button type="button" class="pf-av-bg' + (i === 0 ? ' on' : '') + '" data-b="' + b[0] + '" style="background:linear-gradient(135deg,' + b[1][0] + ',' + b[1][1] + ')" aria-label="bg"></button>'; }).join('');
    $('pf-av-frs').innerHTML = FRAMES.map(function (f, i) { return '<button type="button" class="pf-qr-oc' + (i === 0 ? ' on' : '') + '" data-f="' + f[0] + '" style="--a:#7c3aed;--b:#f472b6">' + (ar ? f[1] : f[2]) + '</button>'; }).join('');
    $('pf-av-acs').innerHTML = accs.map(function (a) { return '<button type="button" class="pf-qr-oc" data-a="' + a[0] + '" style="--a:#0ea5e9;--b:#22c55e">' + (ar ? a[1] : a[2]) + '</button>'; }).join('');
    function draw() {
      raf = 0; blob = null; var cv = $('pf-av-c'), c = cv.getContext('2d'); c.clearRect(0, 0, S, S);
      if (!toon) return;
      c.save(); c.beginPath(); c.arc(S / 2, S / 2, 236, 0, 6.2832); c.clip();
      c.fillStyle = grad(c, st.bg[1][0], st.bg[1][1], 0, 0, S, S); c.fillRect(0, 0, S, S);
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(toon, 36, 36, S - 72, S - 72);
      c.restore();
      if (st.fr === 'ring') { c.lineWidth = 14; c.strokeStyle = '#fff'; c.beginPath(); c.arc(S / 2, S / 2, 240, 0, 6.2832); c.stroke(); }
      else if (st.fr === 'gold') { c.lineWidth = 18; c.strokeStyle = grad(c, '#fde68a', '#b45309', 0, 0, S, S); c.beginPath(); c.arc(S / 2, S / 2, 238, 0, 6.2832); c.stroke(); c.lineWidth = 3; c.strokeStyle = '#fff7'; c.beginPath(); c.arc(S / 2, S / 2, 228, 0, 6.2832); c.stroke(); }
      else if (st.fr === 'neon') { c.save(); c.shadowColor = '#22d3ee'; c.shadowBlur = 22; c.lineWidth = 10; c.strokeStyle = '#a5f3fc'; c.beginPath(); c.arc(S / 2, S / 2, 238, 0, 6.2832); c.stroke(); c.restore(); }
      var sc = st.size / 100;
      accs.forEach(function (a) { if (st.on[a[0]]) acc(c, a[0], S / 2 + st.px, S / 2 + st.py + (ACC_Y[a[0]] || 0) * sc * 0.9 + 6, 0.9 * sc); });
    }
    function sched() { if (!raf) raf = requestAnimationFrame(draw); }
    function rebuild() { if (photo) { toon = cartoon(photo, st.strength); sched(); } }
    $('pf-av-f').addEventListener('change', function () {
      var f = this.files && this.files[0]; if (!f) return;
      var url = URL.createObjectURL(f), im = new Image();
      im.onload = function () { URL.revokeObjectURL(url); photo = im; $('pf-av-e').hidden = true; $('pf-av-ctl').hidden = false; $('pf-av-pick').textContent = s.again; rebuild(); };
      im.onerror = function () { URL.revokeObjectURL(url); $('pf-av-e').hidden = false; $('pf-av-e').textContent = s.err; };
      im.src = url;
    });
    $('pf-av-bgs').addEventListener('click', function (e) { var b = e.target.closest('.pf-av-bg'); if (!b) return; st.bg = bgs.filter(function (x) { return x[0] === b.dataset.b; })[0]; Array.prototype.forEach.call(this.children, function (x) { x.classList.toggle('on', x === b); }); sched(); });
    $('pf-av-frs').addEventListener('click', function (e) { var b = e.target.closest('.pf-qr-oc'); if (!b) return; st.fr = b.dataset.f; Array.prototype.forEach.call(this.children, function (x) { x.classList.toggle('on', x === b); }); sched(); });
    $('pf-av-acs').addEventListener('click', function (e) { var b = e.target.closest('.pf-qr-oc'); if (!b) return; var k = b.dataset.a; st.on[k] = !st.on[k]; b.classList.toggle('on', !!st.on[k]); sched(); });
    var t = 0; $('pf-av-st').addEventListener('input', function () { st.strength = +this.value; clearTimeout(t); t = setTimeout(rebuild, 120); });
    $('pf-av-px').addEventListener('input', function () { st.px = +this.value; sched(); });
    $('pf-av-py').addEventListener('input', function () { st.py = +this.value; sched(); });
    $('pf-av-sz').addEventListener('input', function () { st.size = +this.value; sched(); });
    function getBlob(cb) { var cv = $('pf-av-c'); if (blob) return cb(blob); if (!cv.toBlob) return cb(null); cv.toBlob(function (b) { blob = b; cb(b); }, 'image/png'); }
    function save(b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'avatar.png'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
    $('pf-av-dl').addEventListener('click', function () { getBlob(function (b) { if (b) save(b); }); });
    $('pf-av-sh').addEventListener('click', function () { getBlob(function (b) { if (!b) return; var f; try { f = new File([b], 'avatar.png', { type: 'image/png' }); } catch (e) { f = null; } if (f && navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(function () {}); else save(b); }); });
  }
  window.pfAvatar = { render: render };
})();
