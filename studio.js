/* Photo studio: filters + frames for a photo, and a logo / cover maker. Loaded only on #/studio. Runs fully in the browser, nothing is uploaded or stored. */
(function () {
  var FONT = '"Cairo","IBM Plex Sans Arabic",sans-serif';
  var FILTERS = [['none', 'أصلي', 'Original'], ['bw', 'أبيض وأسود', 'B&W'], ['noir', 'نوار', 'Noir'], ['warm', 'دافئ', 'Warm'], ['cool', 'بارد', 'Cool'], ['vivid', 'حيوي', 'Vivid'], ['vintage', 'قديم', 'Vintage'], ['fade', 'باهت', 'Fade'], ['dream', 'حالم', 'Dream']];
  var FRAMES = [['none', 'بدون', 'None'], ['white', 'أبيض', 'White'], ['polaroid', 'بولارويد', 'Polaroid'], ['gold', 'ذهبي', 'Gold'], ['neon', 'نيون', 'Neon'], ['double', 'مزدوج', 'Double'], ['round', 'دايرة الحواف', 'Rounded'], ['film', 'فيلم', 'Film'], ['hearts', 'قلوب', 'Hearts']];
  var PAL = [['#7c3aed', '#06b6d4'], ['#f97316', '#e11d48'], ['#10b981', '#0ea5e9'], ['#1e293b', '#475569'], ['#f472b6', '#fbbf24'], ['#0f172a', '#22d3ee']];
  var COVERS = [['fb', 'فيسبوك', 'Facebook', 1640, 624], ['yt', 'يوتيوب', 'YouTube', 1920, 1080], ['tw', 'تويتر / X', 'X', 1500, 500], ['li', 'لينكدإن', 'LinkedIn', 1584, 396]];
  var T = {
    ar: { title: 'استوديو الصور', note: 'فلاتر وإطارات لصورتك، وصانع لوجو وغلاف. كله على موبايلك ومفيش حاجة بتترفع.', t1: 'صورة', t2: 'لوجو', t3: 'غلاف', pick: 'اختار صورة', again: 'غيّر الصورة', none: 'اختار صورة عشان تبدأ.', fil: 'الفلتر', fr: 'الإطار', asp: 'المقاس', a0: 'أصلي', a1: 'مربع', a2: 'ستوري', dl: 'نزّل', sh: 'شارك', err: 'مقدرناش نفتح الصورة. جرّب صورة تانية.', name: 'الاسم', tag: 'سطر صغير (اختياري)', shape: 'الشكل', s0: 'دايرة', s1: 'مربع مدوّر', s2: 'بدون', col: 'الألوان', ttl: 'العنوان', sub: 'سطر ثاني', size: 'المقاس', bgp: 'صورة خلفية (اختياري)', clr: 'شيل الصورة', emo: 'رمز أو إيموجي (اختياري)' },
    en: { title: 'Photo studio', note: 'Filters and frames for your photo, plus a logo and cover maker. Everything stays on your phone.', t1: 'Photo', t2: 'Logo', t3: 'Cover', pick: 'Choose a photo', again: 'Change photo', none: 'Choose a photo to start.', fil: 'Filter', fr: 'Frame', asp: 'Size', a0: 'Original', a1: 'Square', a2: 'Story', dl: 'Download', sh: 'Share', err: 'Could not open that photo. Try another.', name: 'Name', tag: 'Small line (optional)', shape: 'Shape', s0: 'Circle', s1: 'Rounded', s2: 'None', col: 'Colors', ttl: 'Title', sub: 'Second line', size: 'Size', bgp: 'Background photo (optional)', clr: 'Remove photo', emo: 'Symbol or emoji (optional)' }
  };
  function grad(c, a, b, x0, y0, x1, y1) { var g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  function clamp(v) { return v < 0 ? 0 : v > 255 ? 255 : v; }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function isAr(t) { return /[\u0600-\u06ff]/.test(t); }
  function text(c, t, x, y, size, color, w, weight) {
    c.font = (weight || 800) + ' ' + size + 'px ' + FONT; c.direction = isAr(t) ? 'rtl' : 'ltr'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color;
    while (size > 14 && c.measureText(t).width > w) { size -= 4; c.font = (weight || 800) + ' ' + size + 'px ' + FONT; }
    c.fillText(t, x, y);
  }
  function filterPx(d, f) {
    var i, r, g, b, l;
    for (i = 0; i < d.length; i += 4) {
      r = d[i]; g = d[i + 1]; b = d[i + 2]; l = 0.3 * r + 0.59 * g + 0.11 * b;
      if (f === 'bw') { r = g = b = l; }
      else if (f === 'noir') { l = clamp((l - 128) * 1.5 + 120); r = g = b = l; }
      else if (f === 'warm') { r = r * 1.1 + 12; g = g * 1.02 + 4; b = b * 0.88; }
      else if (f === 'cool') { r = r * 0.9; g = g * 1.02 + 2; b = b * 1.12 + 10; }
      else if (f === 'vivid') { r = l + (r - l) * 1.6; g = l + (g - l) * 1.6; b = l + (b - l) * 1.6; r = (r - 128) * 1.1 + 128; g = (g - 128) * 1.1 + 128; b = (b - 128) * 1.1 + 128; }
      else if (f === 'vintage') { r = r * 0.9 + g * 0.35 + b * 0.1 + 12; g = r * 0.1 + g * 0.8 + b * 0.1 + 8; b = g * 0.7 + b * 0.5 - 6; }
      else if (f === 'fade') { r = r * 0.8 + 45; g = g * 0.8 + 45; b = b * 0.8 + 52; }
      else if (f === 'dream') { r = r * 1.08 + 18; g = g * 1.04 + 14; b = b * 1.1 + 22; }
      d[i] = clamp(r); d[i + 1] = clamp(g); d[i + 2] = clamp(b);
    }
  }
  function frameOn(c, f, W, H) {
    var m = Math.round(Math.min(W, H) * 0.035), k;
    if (f === 'white') { c.strokeStyle = '#fff'; c.lineWidth = m * 2; c.strokeRect(0, 0, W, H); }
    else if (f === 'gold') { c.strokeStyle = grad(c, '#fde68a', '#b45309', 0, 0, W, H); c.lineWidth = m * 1.6; c.strokeRect(m * 0.8, m * 0.8, W - m * 1.6, H - m * 1.6); c.strokeStyle = '#fff8'; c.lineWidth = 3; c.strokeRect(m * 1.9, m * 1.9, W - m * 3.8, H - m * 3.8); }
    else if (f === 'neon') { c.save(); c.shadowColor = '#22d3ee'; c.shadowBlur = m * 1.2; c.strokeStyle = '#a5f3fc'; c.lineWidth = m * 0.5; c.strokeRect(m, m, W - m * 2, H - m * 2); c.restore(); }
    else if (f === 'double') { c.strokeStyle = '#fff'; c.lineWidth = m * 0.5; c.strokeRect(m * 0.8, m * 0.8, W - m * 1.6, H - m * 1.6); c.lineWidth = m * 0.25; c.strokeRect(m * 1.8, m * 1.8, W - m * 3.6, H - m * 3.6); }
    else if (f === 'film') { var bw = m * 2.4; c.fillStyle = '#0b0b0b'; c.fillRect(0, 0, bw, H); c.fillRect(W - bw, 0, bw, H); c.fillStyle = '#e5e5e5'; for (k = m; k < H; k += m * 2.6) { rr(c, bw * 0.3, k, bw * 0.4, m * 1.2, 4); c.fill(); rr(c, W - bw * 0.7, k, bw * 0.4, m * 1.2, 4); c.fill(); } }
    else if (f === 'hearts') { c.fillStyle = '#ff5d9e'; c.font = '700 ' + m * 2.6 + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'ltr'; var n = Math.max(6, Math.round(W / (m * 3.4))), j; for (j = 0; j <= n; j++) { var x = W * j / n; c.fillText('♥', x, m * 1.1); c.fillText('♥', x, H - m * 1.1); } var v = Math.max(6, Math.round(H / (m * 3.4))); for (j = 1; j < v; j++) { var y = H * j / v; c.fillText('♥', m * 1.1, y); c.fillText('♥', W - m * 1.1, y); } }
  }
  function render(root) {
    var ar = document.documentElement.lang !== 'en', s = T[ar ? 'ar' : 'en'];
    var cfg = (((window.pfGamesCfg || {}).memes || {}).ph) || {}, off = cfg.off || [];
    var fils = FILTERS.filter(function (x) { return off.indexOf(x[0]) < 0; }); if (!fils.length) fils = FILTERS.slice(0, 1);
    var frs = FRAMES.filter(function (x) { return off.indexOf(x[0]) < 0; }); if (!frs.length) frs = FRAMES.slice(0, 1);
    var tabs = [['p', s.t1, 'pf-ph-p'], ['l', s.t2, 'pf-ph-l'], ['c', s.t3, 'pf-ph-c']].filter(function (x) { return off.indexOf('tab-' + x[0]) < 0; }); if (!tabs.length) tabs = [['p', s.t1]];
    var st = { tab: tabs[0][0], fil: fils[0][0], fr: frs[0][0], asp: 0, pal: 0, shape: 0, cv: 0 }, photo = null, bgp = null, base = null, blob = null, raf = 0;
    var palH = PAL.map(function (p, i) { return '<button type="button" class="pf-av-bg' + (i === 0 ? ' on' : '') + '" data-p="' + i + '" style="background:linear-gradient(135deg,' + p[0] + ',' + p[1] + ')" aria-label="c"></button>'; }).join('');
    var oc = function (arr, key, i) { return arr.map(function (x, j) { return '<button type="button" class="pf-qr-oc' + (j === i ? ' on' : '') + '" data-' + key + '="' + x[0] + '" style="--a:#7c3aed;--b:#f472b6">' + (ar ? x[1] : x[2]) + '</button>'; }).join(''); };
    var inp = 'class="pf-mm-in"';
    root.innerHTML = '<a class="pf-g-exit pf-x-av" href="#/fun">' + (ar ? '✕ خروج' : '✕ Exit') + '</a><div class="pf-pagehead"><div class="pf-eyebrow">STUDIO</div><h2 class="pf-h2">' + s.title + '</h2></div><p class="pf-para">' + s.note + '</p>' +
      '<div class="pf-qr-occ" id="pf-ph-tabs">' + tabs.map(function (t, i) { return '<button type="button" class="pf-qr-oc' + (i === 0 ? ' on' : '') + '" data-t="' + t[0] + '" style="--a:#22d3ee;--b:#7c3aed">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="pf-st-prev pf-av-prev"><canvas id="pf-ph-c" width="600" height="600" style="max-width:100%;height:auto"></canvas></div><p class="pf-mm-note" id="pf-ph-e">' + s.none + '</p>' +
      '<div id="pf-ph-pp"><label class="pf-mm-btn pf-mm-own" for="pf-ph-f" id="pf-ph-pick">' + s.pick + '</label><input type="file" id="pf-ph-f" accept="image/*" hidden>' +
      '<div id="pf-ph-ctl" hidden><div class="pf-mm-lab">' + s.fil + '</div><div class="pf-qr-occ" id="pf-ph-fil">' + oc(fils, 'f', 0) + '</div><div class="pf-mm-lab">' + s.fr + '</div><div class="pf-qr-occ" id="pf-ph-fr">' + oc(frs, 'r', 0) + '</div>' +
      '<div class="pf-mm-lab">' + s.asp + '</div><div class="pf-qr-occ" id="pf-ph-as"><button type="button" class="pf-qr-oc on" data-a="0" style="--a:#7c3aed;--b:#f472b6">' + s.a0 + '</button><button type="button" class="pf-qr-oc" data-a="1" style="--a:#7c3aed;--b:#f472b6">' + s.a1 + '</button><button type="button" class="pf-qr-oc" data-a="2" style="--a:#7c3aed;--b:#f472b6">' + s.a2 + '</button></div></div></div>' +
      '<div id="pf-ph-lp" hidden><label class="pf-mm-lab" for="pf-ph-n">' + s.name + '</label><input ' + inp + ' id="pf-ph-n" maxlength="24"><label class="pf-mm-lab" for="pf-ph-t">' + s.tag + '</label><input ' + inp + ' id="pf-ph-t" maxlength="40"><label class="pf-mm-lab" for="pf-ph-e2">' + s.emo + '</label><input ' + inp + ' id="pf-ph-e2" maxlength="4"><div class="pf-mm-lab">' + s.shape + '</div><div class="pf-qr-occ" id="pf-ph-sh"><button type="button" class="pf-qr-oc on" data-s="0" style="--a:#7c3aed;--b:#f472b6">' + s.s0 + '</button><button type="button" class="pf-qr-oc" data-s="1" style="--a:#7c3aed;--b:#f472b6">' + s.s1 + '</button><button type="button" class="pf-qr-oc" data-s="2" style="--a:#7c3aed;--b:#f472b6">' + s.s2 + '</button></div></div>' +
      '<div id="pf-ph-cp" hidden><label class="pf-mm-lab" for="pf-ph-ct">' + s.ttl + '</label><input ' + inp + ' id="pf-ph-ct" maxlength="40"><label class="pf-mm-lab" for="pf-ph-cs">' + s.sub + '</label><input ' + inp + ' id="pf-ph-cs" maxlength="60"><div class="pf-mm-lab">' + s.size + '</div><div class="pf-qr-occ" id="pf-ph-cz">' + COVERS.map(function (x, i) { return '<button type="button" class="pf-qr-oc' + (i === 0 ? ' on' : '') + '" data-z="' + i + '" style="--a:#7c3aed;--b:#f472b6">' + (ar ? x[1] : x[2]) + '</button>'; }).join('') + '</div>' +
      '<label class="pf-mm-btn pf-mm-own" for="pf-ph-bg">' + s.bgp + '</label><input type="file" id="pf-ph-bg" accept="image/*" hidden><button type="button" class="pf-mm-btn" id="pf-ph-bgx" hidden>' + s.clr + '</button></div>' +
      '<div id="pf-ph-pl" hidden><div class="pf-mm-lab">' + s.col + '</div><div class="pf-av-bgs" id="pf-ph-pal">' + palH + '</div></div>' +
      '<div class="pf-mm-btns" id="pf-ph-act" hidden><button type="button" class="pf-mm-btn pf-mm-pri" id="pf-ph-dl">' + s.dl + '</button><button type="button" class="pf-mm-btn" id="pf-ph-sh2">' + s.sh + '</button></div>';
    var $ = function (id) { return document.getElementById(id); };
    function size(tab) {
      if (tab === 'l') return [1024, 1024];
      if (tab === 'c') { var z = COVERS[st.cv]; return [z[3], z[4]]; }
      if (!photo) return [600, 600];
      if (st.asp === 1) return [1080, 1080]; if (st.asp === 2) return [810, 1440];
      var k = 1080 / Math.max(photo.width, photo.height); return [Math.round(photo.width * k), Math.round(photo.height * k)];
    }
    function cover(c, img, W, H) { var k = Math.max(W / img.width, H / img.height), w = img.width * k, h = img.height * k; c.drawImage(img, (W - w) / 2, (H - h) / 2, w, h); }
    function makeBase() {
      var d = size('p'), cv = document.createElement('canvas'); cv.width = d[0]; cv.height = d[1]; var c = cv.getContext('2d');
      c.imageSmoothingQuality = 'high'; cover(c, photo, d[0], d[1]);
      if (st.fil !== 'none') { var im = c.getImageData(0, 0, d[0], d[1]); filterPx(im.data, st.fil); c.putImageData(im, 0, 0); }
      base = cv;
    }
    function draw() {
      raf = 0; blob = null; var cv = $('pf-ph-c'), d = size(st.tab); if (cv.width !== d[0]) cv.width = d[0]; if (cv.height !== d[1]) cv.height = d[1];
      var c = cv.getContext('2d'), W = d[0], H = d[1], P = PAL[st.pal]; c.clearRect(0, 0, W, H);
      if (st.tab === 'p') {
        if (!photo) return; if (!base || base.width !== W || base.height !== H || base.f !== st.fil) { makeBase(); base.f = st.fil; }
        if (st.fr === 'polaroid') { var m = Math.round(Math.min(W, H) * 0.05); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); var iw = W - m * 2, ih = H - m * 4.2; c.drawImage(base, 0, 0, W, H, m, m, iw, ih); return; }
        if (st.fr === 'round') { c.save(); rr(c, 0, 0, W, H, Math.min(W, H) * 0.09); c.clip(); c.drawImage(base, 0, 0); c.restore(); return; }
        c.drawImage(base, 0, 0); frameOn(c, st.fr, W, H);
      } else if (st.tab === 'l') {
        var n = ($('pf-ph-n').value || '').trim(), tg = ($('pf-ph-t').value || '').trim(), em = ($('pf-ph-e2').value || '').trim();
        c.fillStyle = '#0f172a'; c.fillRect(0, 0, W, H);
        c.save(); if (st.shape === 0) { c.beginPath(); c.arc(512, 512, 480, 0, 6.2832); c.clip(); } else if (st.shape === 1) { rr(c, 32, 32, 960, 960, 200); c.clip(); }
        c.fillStyle = grad(c, P[0], P[1], 0, 0, W, H); c.fillRect(0, 0, W, H); c.restore();
        var mark = em || (n ? Array.from(n)[0].toUpperCase() : ''), ty = tg ? 470 : 512;
        if (mark) text(c, mark, 512, 360, 260, '#fff', 700, 900);
        if (n) text(c, n, 512, mark ? 640 : ty, mark ? 120 : 190, '#fff', 800, 800);
        if (tg) text(c, tg, 512, 780, 60, '#ffffffcc', 760, 600);
      } else {
        var t1 = ($('pf-ph-ct').value || '').trim(), t2 = ($('pf-ph-cs').value || '').trim();
        c.fillStyle = grad(c, P[0], P[1], 0, 0, W, H); c.fillRect(0, 0, W, H);
        if (bgp) { cover(c, bgp, W, H); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 0, W, H); }
        var u = Math.min(W / 12, H / 3.2);
        if (t1) text(c, t1, W / 2, t2 ? H * 0.43 : H / 2, u, '#fff', W * 0.86, 800);
        if (t2) text(c, t2, W / 2, H * 0.68, u * 0.42, '#ffffffd0', W * 0.8, 600);
      }
    }
    function sched() { if (!raf) raf = requestAnimationFrame(draw); }
    function showTab() {
      var p = st.tab === 'p'; $('pf-ph-pp').hidden = !p; $('pf-ph-lp').hidden = st.tab !== 'l'; $('pf-ph-cp').hidden = st.tab !== 'c'; $('pf-ph-pl').hidden = p;
      $('pf-ph-e').hidden = !(p && !photo); $('pf-ph-act').hidden = p && !photo; sched();
    }
    function onPhoto(file, cb) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () { URL.revokeObjectURL(url); cb(im); }; im.onerror = function () { URL.revokeObjectURL(url); $('pf-ph-e').hidden = false; $('pf-ph-e').textContent = s.err; }; im.src = url;
    }
    function mark(box, el) { Array.prototype.forEach.call(box.children, function (x) { x.classList.toggle('on', x === el); }); }
    function pick(id, attr, fn) { $(id).addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || b.parentNode !== this) return; fn(b.getAttribute('data-' + attr)); mark(this, b); sched(); }); }
    $('pf-ph-f').addEventListener('change', function () { var f = this.files && this.files[0]; if (!f) return; onPhoto(f, function (im) { photo = im; base = null; $('pf-ph-e').hidden = true; $('pf-ph-ctl').hidden = false; $('pf-ph-act').hidden = false; $('pf-ph-pick').textContent = s.again; sched(); }); });
    $('pf-ph-bg').addEventListener('change', function () { var f = this.files && this.files[0]; if (!f) return; onPhoto(f, function (im) { bgp = im; $('pf-ph-bgx').hidden = false; sched(); }); });
    $('pf-ph-bgx').addEventListener('click', function () { bgp = null; this.hidden = true; sched(); });
    pick('pf-ph-tabs', 't', function (v) { st.tab = v; showTab(); });
    pick('pf-ph-fil', 'f', function (v) { st.fil = v; });
    pick('pf-ph-fr', 'r', function (v) { st.fr = v; });
    pick('pf-ph-as', 'a', function (v) { st.asp = +v; base = null; });
    pick('pf-ph-sh', 's', function (v) { st.shape = +v; });
    pick('pf-ph-cz', 'z', function (v) { st.cv = +v; });
    $('pf-ph-pal').addEventListener('click', function (e) { var b = e.target.closest('.pf-av-bg'); if (!b) return; st.pal = +b.dataset.p; mark(this, b); sched(); });
    ['pf-ph-n', 'pf-ph-t', 'pf-ph-e2', 'pf-ph-ct', 'pf-ph-cs'].forEach(function (id) { $(id).addEventListener('input', sched); });
    var nm = { p: 'photo', l: 'logo', c: 'cover' };
    function getBlob(cb) { var cv = $('pf-ph-c'); if (blob) return cb(blob); if (!cv.toBlob) return cb(null); cv.toBlob(function (b) { blob = b; cb(b); }, 'image/png'); }
    function save(b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nm[st.tab] + '.png'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
    $('pf-ph-dl').addEventListener('click', function () { getBlob(function (b) { if (b) save(b); }); });
    $('pf-ph-sh2').addEventListener('click', function () { getBlob(function (b) { if (!b) return; var f; try { f = new File([b], nm[st.tab] + '.png', { type: 'image/png' }); } catch (e) { f = null; } if (f && navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(function () {}); else save(b); }); });
    showTab();
  }
  window.pfStudio = { render: render };
})();
