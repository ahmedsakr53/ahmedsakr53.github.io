/* Rotating globe: dot-matrix Earth drawn from the land grid already in the app (no image texture).
   Lazy loaded after the app is interactive. Adaptive tiers, FPS cap, pauses when hidden/scrolling/heavy pages.
   Beams use only the coarse points the existing live map endpoint already returns. */
(function () {
  'use strict';
  var TIERS = {
    hi: { dpr: 2, fps: 30, s: 1.25, scale: 1 },   /* v231: على الشاشات الصغيرة بننزل لـ mid تلقائيًا */
    mid: { dpr: 1.5, fps: 24, s: 2.25, scale: 1 },
    low: { dpr: 1, fps: 15, s: 3.5, scale: 0.7 }
  };
  var ORDER = ['hi', 'mid', 'low'];
  var D2R = Math.PI / 180;
  var grid = null, pointsCache = {}, beams = [], beamTimer = 0, liveUrl = '', bgInst = null, lastScroll = 0;
  window.addEventListener('scroll', function () { lastScroll = Date.now(); }, { passive: true });

  function loadGrid() {
    if (grid) return grid;
    var M = window.pfLandMap; if (!M) return null;
    var raw = atob(M.data), bits = new Uint8Array(M.cols * M.rows), n = 0;
    for (var i = 0; i < raw.length && n < bits.length; i++) { var b = raw.charCodeAt(i); for (var k = 7; k >= 0 && n < bits.length; k--) bits[n++] = (b >> k) & 1; }
    grid = { bits: bits, cols: M.cols, rows: M.rows, top: M.top, step: M.step };
    return grid;
  }
  function val(g, r, c) { if (r < 0) r = 0; if (r >= g.rows) r = g.rows - 1; c = ((c % g.cols) + g.cols) % g.cols; return g.bits[r * g.cols + c]; }
  function land(g, lat, lon) {
    var u = (lon + 180) / g.step - 0.5, v = (g.top - lat) / g.step - 0.5;
    var c0 = Math.floor(u), r0 = Math.floor(v), fu = u - c0, fv = v - r0;
    var a = val(g, r0, c0) * (1 - fu) + val(g, r0, c0 + 1) * fu, b = val(g, r0 + 1, c0) * (1 - fu) + val(g, r0 + 1, c0 + 1) * fu;
    return a * (1 - fv) + b * fv > 0.5;
  }
  function points(tier) {
    var key = TIERS[tier].s; if (pointsCache[key]) return pointsCache[key];
    var g = loadGrid(); if (!g) return null;
    var s = TIERS[tier].s, xs = [], h = 0;
    for (var lat = g.top - 0.5; lat > -58; lat -= s) {
      var cl = Math.cos(lat * D2R), step = s / Math.max(cl, 0.2);
      for (var lon = -180; lon < 180; lon += step) {
        if (!land(g, lat, lon)) continue;
        var la = lat * D2R, lo = lon * D2R; h = (h * 1664525 + 1013904223) >>> 0;
        xs.push(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo), (h >>> 8) / 16777216);
      }
    }
    pointsCache[key] = { a: new Float32Array(xs), n: xs.length / 4 };
    return pointsCache[key];
  }
  function ll(lat, lon) { var la = lat * D2R, lo = lon * D2R; return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)]; }


  function rot(p, cL, sL, cT, sT) {
    var x1 = p[0] * cL - p[2] * sL, z1 = p[0] * sL + p[2] * cL, y2 = p[1] * cT - z1 * sT, z2 = p[1] * sT + z1 * cT;
    return [x1, y2, z2];
  }
  function gratOn(ctx, W, R, cL, sL, cT, sT) {
    var cx = W / 2;
    ctx.strokeStyle = 'rgba(120,200,255,0.18)'; ctx.lineWidth = Math.max(1, W / 360); ctx.beginPath();
    var la, lo, p, first;
    for (la = -60; la <= 60; la += 30) { first = true; for (lo = -180; lo <= 180; lo += 10) { p = rot(ll(la, lo), cL, sL, cT, sT); if (p[2] <= 0) { first = true; continue; } if (first) { ctx.moveTo(cx + p[0] * R, cx - p[1] * R); first = false; } else ctx.lineTo(cx + p[0] * R, cx - p[1] * R); } }
    for (lo = -180; lo < 180; lo += 30) { first = true; for (la = -80; la <= 80; la += 10) { p = rot(ll(la, lo), cL, sL, cT, sT); if (p[2] <= 0) { first = true; continue; } if (first) { ctx.moveTo(cx + p[0] * R, cx - p[1] * R); first = false; } else ctx.lineTo(cx + p[0] * R, cx - p[1] * R); } }
    ctx.stroke();
  }
  function beamsOn(ctx, W, R, t, cL, sL, cT, sT) {
    if (!beams.length) return;
    var cx = W / 2, lw = Math.max(1.2, W / 260);
    for (var i = 0; i < beams.length; i++) {
      var bm = beams[i], p = rot(bm.v, cL, sL, cT, sT); if (p[2] < 0.05) continue;
      var pulse = 0.65 + 0.35 * Math.sin(t * 3 + i * 1.7), hgt = bm.h * (0.8 + 0.2 * pulse);
      var e = rot([bm.v[0] * (1 + hgt), bm.v[1] * (1 + hgt), bm.v[2] * (1 + hgt)], cL, sL, cT, sT);
      var x0 = cx + p[0] * R, y0 = cx - p[1] * R, x1 = cx + e[0] * R, y1 = cx - e[1] * R, on = bm.on;
      ctx.strokeStyle = on ? 'rgba(57,255,20,' + (0.28 * pulse) + ')' : 'rgba(120,220,255,' + (0.22 * pulse) + ')'; ctx.lineWidth = lw * 3;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.strokeStyle = on ? 'rgba(190,255,170,' + (0.95 * pulse) + ')' : 'rgba(210,245,255,' + (0.85 * pulse) + ')'; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.fillStyle = on ? 'rgba(57,255,20,0.95)' : 'rgba(255,255,255,0.9)'; ctx.fillRect(x1 - lw, y1 - lw, lw * 2, lw * 2);
    }
  }

  function pickTier(mode) {
    if (TIERS[mode]) return mode;
    try { var ov = localStorage.getItem('pf-gtier'); if (TIERS[ov]) return ov; } catch (e) { }
    var nav = navigator, mem = nav.deviceMemory || 4, cores = nav.hardwareConcurrency || 4, t = 'hi';
    if (mem <= 2 || cores <= 2) t = 'low'; else if (mem <= 3 || cores <= 4) t = 'mid';
    /* v231: موبايل بشاشة صغيرة = مفيش داعي لـ dpr 2 — نفس الشكل بتكلفة أقل */
    try { if (t === 'hi' && Math.min(window.innerWidth, window.innerHeight) <= 430) t = 'mid'; } catch (e) { }
    try { if (nav.connection && nav.connection.saveData) t = 'low'; } catch (e) { }
    return t;
  }

  /* Globe renderer bound to one canvas. opts: {size(): css px, hud, route-aware pause fn, onCoords} */
  function Globe(cv, opts) {
    var ctx = cv.getContext('2d', { alpha: true }), tier = opts.tier, T = TIERS[tier], reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
    var css = 0, W = 0, R = 0, pts = null, bk = [], cnt = [0, 0, 0, 0, 0], oceanG, atmoG, lon0 = 20, t0 = 0, last = 0, raf = 0, stopped = false;
    var costs = [], gaps = [], fpsCap = reduce ? Math.min(T.fps, 12) : T.fps, coordT = 0, lowSlow = 0;
    var SUN = [-0.45, 0.35, 0.82];
    function setup() {
      T = TIERS[tier]; css = opts.size();
      var dpr = Math.min(window.devicePixelRatio || 1, T.dpr) * T.scale;
      W = Math.max(64, Math.round(css * dpr)); cv.width = W; cv.height = W; cv.style.width = css + 'px'; cv.style.height = css + 'px';
      R = W * 0.4;
      pts = points(tier); if (!pts) return;
      for (var i = 0; i < 5; i++) bk[i] = new Float32Array(pts.n * 2);
      oceanG = ctx.createRadialGradient(W * 0.42, W * 0.38, R * 0.1, W / 2, W / 2, R);
      oceanG.addColorStop(0, '#12507a'); oceanG.addColorStop(0.6, '#0a2f52'); oceanG.addColorStop(1, '#04101f');
      atmoG = ctx.createRadialGradient(W / 2, W / 2, R * 0.96, W / 2, W / 2, R * 1.2);
      atmoG.addColorStop(0, 'rgba(90,190,255,0.55)'); atmoG.addColorStop(0.35, 'rgba(60,140,255,0.22)'); atmoG.addColorStop(1, 'rgba(40,100,255,0)');
    }
    function frame(now) {
      if (stopped) return;
      raf = requestAnimationFrame(frame);
      if (document.hidden || !visOn(cv) || (opts.paused && opts.paused())) { last = now; return; }
      if (Date.now() - lastScroll < 140) return;
      var dt = now - last; if (dt < 1000 / fpsCap - 3) return;
      var started = performance.now();
      if (!last) dt = 16; last = now;
      if (!pts) { setup(); if (!pts) return; }
      var t = now / 1000, spin = reduce ? 2.5 : 7;
      lon0 += spin * Math.min(dt, 100) / 1000;
      var tilt = (20 + Math.sin(t * 0.18) * 5) * D2R, cL = Math.cos(lon0 * D2R), sL = Math.sin(lon0 * D2R), cT = Math.cos(tilt), sT = Math.sin(tilt);
      var cx = W / 2, A = pts.a, n = pts.n, ds = Math.max(1.2, R * TIERS[tier].s * D2R * 0.62), i, j;
      ctx.clearRect(0, 0, W, W);
      ctx.fillStyle = atmoG; ctx.beginPath(); ctx.arc(cx, cx, R * 1.2, 0, 6.2832); ctx.fill();
      ctx.fillStyle = oceanG; ctx.beginPath(); ctx.arc(cx, cx, R, 0, 6.2832); ctx.fill();
      cnt[0] = cnt[1] = cnt[2] = cnt[3] = cnt[4] = 0;
      for (i = 0; i < n; i++) {
        var o = i * 4, x = A[o], y = A[o + 1], z = A[o + 2];
        var x1 = x * cL - z * sL, z1 = x * sL + z * cL, y2 = y * cT - z1 * sT, z2 = y * sT + z1 * cT;
        if (z2 <= 0.02) continue;
        var l = x1 * SUN[0] + y2 * SUN[1] + z2 * SUN[2], b;
        if (l > 0.5) b = 2; else if (l > 0.12) b = 1; else if (l > -0.05) b = 0; else b = A[o + 3] > 0.8 ? 4 : 3;
        var k = cnt[b]; cnt[b] = k + 2; bk[b][k] = cx + x1 * R; bk[b][k + 1] = cx - y2 * R;
      }
      var cols = ['rgba(70,200,170,0.5)', 'rgba(80,225,185,0.78)', 'rgba(140,255,205,0.98)', 'rgba(70,110,180,0.45)', 'rgba(255,205,100,0.95)'];
      for (j = 0; j < 5; j++) { if (!cnt[j]) continue; ctx.fillStyle = cols[j]; var q = bk[j], sz = j === 4 ? ds * 1.15 : ds; ctx.beginPath(); for (i = 0; i < cnt[j]; i += 2) ctx.rect(q[i], q[i + 1], sz, sz); ctx.fill(); }
      if (opts.hud) gratOn(ctx, W, R, cL, sL, cT, sT);
      beamsOn(ctx, W, R, t, cL, sL, cT, sT);
      if (opts.hud && opts.onCoords && now - coordT > 250) { coordT = now; opts.onCoords(tilt / D2R, ((lon0 + 180) % 360 + 360) % 360 - 180); }
      adapt(performance.now() - started, dt);
    }
    function adapt(cost, gap) {
      costs.push(cost); gaps.push(gap);
      if (costs.length < 45) return;
      var c = 0, g = 0, i; for (i = 0; i < costs.length; i++) { c += costs[i]; g += gaps[i]; } c /= costs.length; g /= gaps.length; costs = []; gaps = [];
      var budget = 1000 / fpsCap; window.pfGlobeStat = { tier: tier, cost: +c.toFixed(1), gap: +g.toFixed(1), fps: fpsCap };
      if (c > budget * 0.6 || g > budget * 2.4) {
        var ix = ORDER.indexOf(tier);
        if (ix < ORDER.length - 1 && !opts.fixed) { tier = ORDER[ix + 1]; T = TIERS[tier]; fpsCap = reduce ? Math.min(T.fps, 12) : T.fps; pts = null; }
        else if (fpsCap > 8) { fpsCap = Math.max(8, Math.round(fpsCap * 0.75)); }
      }
    }
    this.start = function () { stopped = false; setup(); raf = requestAnimationFrame(frame); };
    this.stop = function () { stopped = true; cancelAnimationFrame(raf); };
    this.resize = function () { pts = null; };
    this.tier = function () { return tier; };
  }

  function setBeams(d) {
    var out = [];
    ((d && d.dots) || []).slice(0, 80).forEach(function (p) {
      if (typeof p.la !== 'number' || typeof p.lo !== 'number') return;
      var n = Math.max(1, p.n || 1);
      out.push({ v: ll(p.la, p.lo), h: 0.1 + 0.1 * Math.min(1, Math.log(n + 1) / 4), on: p.on > 0 });
    });
    beams = out;
  }
  function fetchBeams() {
    if (!liveUrl || document.hidden) return;
    fetch(liveUrl).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { if (d && d.ok) setBeams(d); }).catch(function () { });
  }
  function ensureBeams(url) {
    if (!url || liveUrl) return;
    liveUrl = url; fetchBeams(); beamTimer = setInterval(fetchBeams, 120000);
  }


  /* ---- Realistic Earth (procedural texture from the land grid, per-pixel shading, night lights, clouds, atmosphere) ---- */
  var RT = { hi: { S: 340, tw: 1024, dpr: 2.5, fps: 30 }, mid: { S: 240, tw: 640, dpr: 2, fps: 24 }, low: { S: 170, tw: 384, dpr: 1, fps: 20 }, min: { S: 120, tw: 320, dpr: 0.85, fps: 20 } };
  function h3(x, y, z) { var h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function sm(t) { return t * t * (3 - 2 * t); }
  function vn(x, y, z) {
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = sm(x - xi), fy = sm(y - yi), fz = sm(z - zi);
    var a = h3(xi, yi, zi), b = h3(xi + 1, yi, zi), c = h3(xi, yi + 1, zi), d = h3(xi + 1, yi + 1, zi), e = h3(xi, yi, zi + 1), f = h3(xi + 1, yi, zi + 1), g2 = h3(xi, yi + 1, zi + 1), h = h3(xi + 1, yi + 1, zi + 1);
    var x1 = a + (b - a) * fx, x2 = c + (d - c) * fx, x3 = e + (f - e) * fx, x4 = g2 + (h - g2) * fx;
    var y1 = x1 + (x2 - x1) * fy, y2 = x3 + (x4 - x3) * fy; return y1 + (y2 - y1) * fz;
  }
  function fbm(x, y, z, o) { var s = 0, a = 0.5, f = 1; for (var i = 0; i < o; i++) { s += a * vn(x * f, y * f, z * f); f *= 2.03; a *= 0.5; } return s; }
  function landF(g, lat, lon) {
    var u = (lon + 180) / g.step - 0.5, v = (g.top - lat) / g.step - 0.5, c0 = Math.floor(u), r0 = Math.floor(v), fu = u - c0, fv = v - r0;
    var a = val(g, r0, c0) * (1 - fu) + val(g, r0, c0 + 1) * fu, b = val(g, r0 + 1, c0) * (1 - fu) + val(g, r0 + 1, c0 + 1) * fu; return a * (1 - fv) + b * fv;
  }
  var texCache = {};
  /* Builds texture in row chunks so the main thread never blocks. cb(tex) when done. */
  function buildTex(tw, cb) {
    if (texCache[tw]) return cb(texCache[tw]);
    var g = loadGrid(); if (!g) return;
    var th = tw >> 1, col = new Uint8ClampedArray(tw * th * 3), lit = new Uint8Array(tw * th), cl = new Uint8Array(tw * th), ld = new Uint8Array(tw * th), row = 0, per = Math.max(3, Math.round(th / 48));
    function chunk() {
      var end = Math.min(th, row + per);
      for (; row < end; row++) {
        var lat = 90 - (row + 0.5) * 180 / th, la = lat * D2R, cla = Math.cos(la), sla = Math.sin(la), al = Math.abs(lat);
        for (var c = 0; c < tw; c++) {
          var lon = (c + 0.5) * 360 / tw - 180, lo = lon * D2R, x = cla * Math.sin(lo), z = cla * Math.cos(lo), i = row * tw + c, o = i * 3;
          var n1 = fbm(x * 5 + 7, sla * 5, z * 5, 4), n2 = fbm(x * 14 + 3, sla * 14 + 9, z * 14, 3), m = landF(g, lat, lon) + (n1 - 0.5) * 0.55 + (n2 - 0.5) * 0.22;
          var isLand = m > 0.5 ? 1 : 0, r, gg, b;
          if (isLand) {
            var dry = Math.max(0, 1 - Math.abs(al - 24) / 13) * (0.55 + 0.9 * n1), ice = al > 64 ? Math.min(1, (al - 64) / 8 + (n2 - 0.5)) : 0;
            var hgt = n2;
            r = 40 + 50 * hgt; gg = 82 + 55 * hgt; b = 36 + 22 * hgt;
            var tw2 = Math.min(1, dry * 1.25); r = r + (186 - r) * tw2; gg = gg + (150 - gg) * tw2; b = b + (96 - b) * tw2;
            if (al < 12) { r *= 0.8; gg *= 0.95; b *= 0.8; }
            if (ice > 0) { var k = Math.max(0, Math.min(1, ice)); r += (238 - r) * k; gg += (244 - gg) * k; b += (250 - b) * k; }
            var shade = 0.82 + 0.4 * (n2 - 0.4); r *= shade; gg *= shade; b *= shade;
            lit[i] = (n1 > 0.46 && al < 62 && h3(c, row, 5) < 0.42 + 0.5 * Math.max(0, n2 - 0.45) * 2) ? (120 + 135 * h3(c, row, 9)) : 0;
            if (n1 < 0.42) lit[i] = 0;
          } else {
            var sh = Math.max(0, Math.min(1, (m - 0.15) / 0.35)); r = 6 + 22 * sh; gg = 38 + 70 * sh; b = 92 + 90 * sh;
            if (al > 70 && n2 > 0.5) { r = 210; gg = 225; b = 240; }
            lit[i] = 0;
          }
          ld[i] = isLand; col[o] = r; col[o + 1] = gg; col[o + 2] = b;
          var cv = fbm(x * 3.2 + 40, sla * 3.2 * 1.6 + 11, z * 3.2, 5) + 0.18 * fbm(x * 9, sla * 9, z * 9 + 5, 2) - 0.1 * Math.abs(sla) * 0.0;
          cv = (cv - 0.56) * 3.2; cl[i] = cv <= 0 ? 0 : cv >= 1 ? 255 : Math.round(sm(cv) * 255);
        }
      }
      if (row < th) setTimeout(chunk, 0); else { texCache[tw] = { w: tw, h: th, col: col, lit: lit, cl: cl, ld: ld }; cb(texCache[tw]); }
    }
    chunk();
  }

  /* v235: وقّف الرسم لما الكانفس يطلع برة الشاشة (توفير المين ثريد وقت القراءة والاسكرول) */
  var VIS = new WeakMap();
  function visOn(el) {
    var v = VIS.get(el);
    if (v === undefined) { VIS.set(el, true); try { var io = new IntersectionObserver(function (es) { VIS.set(el, es[0].isIntersecting); }, { rootMargin: '160px' }); io.observe(el); } catch (e) { } }
    return VIS.get(el);
  }
  function Earth(cv, opts) {
    var ctx = cv.getContext('2d', { alpha: true }), tier = opts.tier, T = RT[tier], reduce = false, tex = null, stopped = false, raf = 0, last = 0, lon0 = 40, costs = [], gaps = [], fpsCap = T.fps, css = 0, W = 0, R = 0, S = 0;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
    if (reduce) fpsCap = Math.min(fpsCap, 12);
    var TILT = 20 * D2R, cT = Math.cos(TILT), sT = Math.sin(TILT);
    var off = document.createElement('canvas'), octx = off.getContext('2d'), img = null, buf = null, atmoG;
    var AL, U0, VA, VB, FV, KR, KB, SPK, RIM, CB, NT;
    function pre() {
      T = RT[tier]; S = T.S; off.width = S; off.height = S; img = octx.createImageData(S, S); buf = img.data;
      var n = S * S; AL = new Uint8Array(n); U0 = new Float32Array(n); VA = new Int32Array(n); VB = new Int32Array(n); FV = new Float32Array(n);
      KR = new Float32Array(n); KB = new Float32Array(n); SPK = new Float32Array(n); RIM = new Float32Array(n); CB = new Float32Array(n); NT = new Float32Array(n);
      var sun = [-0.55, 0.38, 0.74], sl = Math.sqrt(sun[0] * sun[0] + sun[1] * sun[1] + sun[2] * sun[2]); sun[0] /= sl; sun[1] /= sl; sun[2] /= sl;
      var tw = T.tw, th = tw >> 1;
      for (var j = 0; j < S; j++) for (var i = 0; i < S; i++) {
        var x = (i + 0.5) / S * 2 - 1, y = 1 - (j + 0.5) / S * 2, r2 = x * x + y * y, k = j * S + i, rr = Math.sqrt(r2);
        var ea = (1 - rr) * S * 0.5 / 1.3; if (ea <= 0) { AL[k] = 0; continue; } AL[k] = ea >= 1 ? 255 : Math.round(ea * 255);
        var z = Math.sqrt(Math.max(0, 1 - r2)), z1 = y * sT + z * cT, yy = y * cT - z * sT, L = x * sun[0] + y * sun[1] + z * sun[2];
        U0[k] = (Math.atan2(x, z1) / (2 * Math.PI) + 0.5) * tw - 0.5;
        var vf = (0.5 - Math.asin(Math.max(-1, Math.min(1, yy))) / Math.PI) * th - 0.5, v0 = Math.floor(vf); FV[k] = vf - v0; var v1 = v0 + 1; if (v0 < 0) v0 = 0; if (v1 < 0) v1 = 0; if (v0 > th - 1) v0 = th - 1; if (v1 > th - 1) v1 = th - 1; VA[k] = v0 * tw; VB[k] = v1 * tw;
        var dayf = (L + 0.12) / 0.4; dayf = dayf < 0 ? 0 : dayf > 1 ? 1 : dayf; dayf = dayf * dayf * (3 - 2 * dayf); var nt = 1 - dayf, lightk = 0.1 + 0.95 * (L > 0 ? L : 0);
        NT[k] = nt; KR[k] = lightk + 0.055 * nt; KB[k] = lightk + 0.1 * nt;
        var rz = 2 * L * z - sun[2]; SPK[k] = Math.pow(Math.max(0, rz), 40) * dayf * 190;
        RIM[k] = Math.min(1, Math.pow(1 - z, 3) * (0.45 + 0.85 * dayf) * 0.9); CB[k] = 14 + 232 * (0.12 + 0.88 * dayf);
      }
    }
    function setup() {
      T = RT[tier]; css = opts.size(); var dpr = Math.min(window.devicePixelRatio || 1, T.dpr);
      W = Math.max(96, Math.round(css * dpr)); cv.width = W; cv.height = W; cv.style.width = css + 'px'; cv.style.height = css + 'px'; R = W * 0.36;
      atmoG = ctx.createRadialGradient(W / 2, W / 2, R * 0.97, W / 2, W / 2, R * 1.28);
      atmoG.addColorStop(0, 'rgba(110,190,255,0.62)'); atmoG.addColorStop(0.22, 'rgba(70,150,255,0.30)'); atmoG.addColorStop(0.6, 'rgba(40,100,255,0.08)'); atmoG.addColorStop(1, 'rgba(30,80,255,0)');
      ctx.imageSmoothingEnabled = true; try { ctx.imageSmoothingQuality = 'high'; } catch (e) { }
      pre(); tex = null; buildTex(T.tw, function (t) { tex = t; });
    }
    function frame(now) {
      if (stopped) return; raf = requestAnimationFrame(frame);
      if (document.hidden || !visOn(cv) || (opts.paused && opts.paused())) { last = now; return; }
      var scrolling = Date.now() - lastScroll < 220;            /* v245: الكرة تفضل بتلف وقت الاسكرول، بس بإطارات أقل */
      var capNow = scrolling ? Math.min(fpsCap, 8) : fpsCap;
      var dt = now - last; if (dt < 1000 / capNow - 3) return;
      var started = performance.now(); if (!last) dt = 16; last = now;
      if (!img) { setup(); return; }
      if (!tex) return;
      var st = scrolling ? 2 : 1;
      var t = now / 1000; lon0 += (reduce ? 1.2 : 2.4) * Math.min(dt, 100) / 1000;
      var cL = Math.cos(lon0 * D2R), sL = Math.sin(lon0 * D2R);
      var tw = tex.w, col = tex.col, lit = tex.lit, cl = tex.cl, ld = tex.ld, sh = lon0 / 360 * tw, csh = t * tw * 0.004;
      var shi = Math.floor(sh), shf = sh - shi, csi = Math.floor(csh), csf = csh - csi;
      for (var j = 0; j < S; j += st) {
        for (var i = 0; i < S; i += st) {
          var k = j * S + i, o = k * 4, al = AL[k];
          if (!al) { buf[o + 3] = 0; if (st > 1) { buf[o + 7] = 0; buf[o + 3 + S * 4] = 0; buf[o + 7 + S * 4] = 0; } continue; }
          var uf = U0[k] + shf, ui = Math.floor(uf), fu = uf - ui, fv = FV[k]; ui += shi; ui %= tw; if (ui < 0) ui += tw; var uj = ui + 1; if (uj >= tw) uj = 0;
          var wa = (1 - fu) * (1 - fv), wb = fu * (1 - fv), wc = (1 - fu) * fv, wd = fu * fv, va = VA[k], vb = VB[k];
          var i00 = va + ui, i01 = va + uj, i10 = vb + ui, i11 = vb + uj, c0 = i00 * 3, c1 = i01 * 3, c2 = i10 * 3, c3 = i11 * 3;
          var cr = col[c0] * wa + col[c1] * wb + col[c2] * wc + col[c3] * wd, cg = col[c0 + 1] * wa + col[c1 + 1] * wb + col[c2 + 1] * wc + col[c3 + 1] * wd, cb2 = col[c0 + 2] * wa + col[c1 + 2] * wb + col[c2 + 2] * wc + col[c3 + 2] * wd;
          var lf = ld[i00], li = lit[i00];
          var kr = KR[k], kb = KB[k], nt = NT[k], sp = SPK[k] * (1 - lf);
          var r = cr * kr + sp * 0.8, g2 = cg * kr + sp * 0.9, b = cb2 * kb + sp + 6 * nt;
          if (li > 1 && nt > 0.02) { var q = li * nt * 1.15; r += q; g2 += q * 0.78; b += q * 0.36; }
          var cu = ui + csi; cu %= tw; var cj = cu + 1; if (cj >= tw) cj = 0; var cf = csf;
          var cc = cl[va + cu] * 0.0039216;
          if (cc > 0.01) { var ck = cc * 0.8, cbv = CB[k]; r += (cbv - r) * ck; g2 += (cbv - g2) * ck; b += (cbv * 1.02 - b) * ck; }
          var rm = RIM[k]; if (rm > 0.002) { r += (90 - r) * rm; g2 += (170 - g2) * rm; b += (255 - b) * rm; }
          r = r > 255 ? 255 : r; g2 = g2 > 255 ? 255 : g2; b = b > 255 ? 255 : b;
          buf[o] = r; buf[o + 1] = g2; buf[o + 2] = b; buf[o + 3] = al;
          if (st > 1) { buf[o + 4] = r; buf[o + 5] = g2; buf[o + 6] = b; buf[o + 7] = AL[k + 1] ? al : 0; var o2 = o + S * 4; buf[o2] = r; buf[o2 + 1] = g2; buf[o2 + 2] = b; buf[o2 + 3] = AL[k + S] ? al : 0; buf[o2 + 4] = r; buf[o2 + 5] = g2; buf[o2 + 6] = b; buf[o2 + 7] = AL[k + S + 1] ? al : 0; }
        }
      }
      octx.putImageData(img, 0, 0);
      ctx.clearRect(0, 0, W, W);
      ctx.fillStyle = atmoG; ctx.beginPath(); ctx.arc(W / 2, W / 2, R * 1.28, 0, 6.2832); ctx.fill();
      ctx.drawImage(off, W / 2 - R, W / 2 - R, R * 2, R * 2);
      beamsOn(ctx, W, R, t, cL, sL, cT, sT);
      if (!scrolling) {
        var cost = performance.now() - started; costs.push(cost); gaps.push(dt);
        if (costs.length >= 45) {
          var c = 0, gp = 0, ii; for (ii = 0; ii < costs.length; ii++) { c += costs[ii]; gp += gaps[ii]; } c /= costs.length; gp /= gaps.length; costs = []; gaps = [];
          var budget = 1000 / fpsCap; window.pfGlobeStat = { tier: tier, cost: +c.toFixed(1), gap: +gp.toFixed(1), fps: fpsCap, S: S };
          if (c > budget * 0.55 || gp > budget * 2.4) { var ix = ORDER.indexOf(tier); if (ix < ORDER.length - 1 && !opts.fixed) { tier = ORDER[ix + 1]; fpsCap = reduce ? Math.min(RT[tier].fps, 12) : RT[tier].fps; img = null; } else if (fpsCap > 8) fpsCap = Math.max(8, Math.round(fpsCap * 0.75)); }
        }
      }
    }
    this.start = function () { stopped = false; raf = requestAnimationFrame(frame); };
    this.stop = function () { stopped = true; cancelAnimationFrame(raf); };
    this.resize = function () { img = null; };
  }


  /* ---- WebGL Earth: same look, shaded per pixel on the GPU at full devicePixelRatio ---- */
  var GLV = 'attribute vec2 a;varying vec2 p;void main(){p=a;gl_Position=vec4(a,0.,1.);}';
  var GLF = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
    'varying vec2 p;uniform sampler2D t1,t2;uniform float uR,uRpx,uLon,uCT,uST,uCl;\n' +
    'void main(){vec2 q=p/uR;float r=length(q);vec4 at=vec4(0.);\n' +
    'if(r>0.97){float t=clamp((r-0.97)/0.31,0.,1.);vec4 A=vec4(110.,190.,255.,.62);vec4 B=vec4(70.,150.,255.,.30);vec4 C=vec4(40.,100.,255.,.08);vec4 D=vec4(30.,80.,255.,0.);\n' +
    'vec4 m=t<0.22?mix(A,B,t/0.22):(t<0.6?mix(B,C,(t-0.22)/0.38):mix(C,D,(t-0.6)/0.4));at=vec4(m.rgb/255.*m.a,m.a);}\n' +
    'vec4 d=vec4(0.);\n' +
    'if(r<1.02){float x=q.x,y=q.y,z=sqrt(max(0.,1.-r*r));vec3 sun=normalize(vec3(-.55,.38,.74));\n' +
    'float z1=y*uST+z*uCT,yy=y*uCT-z*uST;float lon=atan(x,z1)+uLon,lat=asin(clamp(yy,-1.,1.));\n' +
    'vec2 uv=vec2(lon/6.2831853+.5,.5-lat/3.14159265);vec4 a1=texture2D(t1,uv);vec4 a2=texture2D(t2,uv);vec2 cu=vec2(uv.x+uCl,uv.y);float cc=texture2D(t2,cu).g;\n' +
    'float L=x*sun.x+y*sun.y+z*sun.z;float dayf=smoothstep(-.12,.28,L);float nt=1.-dayf;float lk=.1+.95*max(L,0.);\n' +
    'vec3 c=a1.rgb;vec3 col=vec3(c.r*(lk+.055*nt),c.g*(lk+.055*nt),c.b*(lk+.1*nt));\n' +
    'float rz=2.*L*z-sun.z;float sp=pow(max(rz,0.),40.)*dayf*.745*(1.-a1.a);col+=sp*vec3(.8,.9,1.);col.b+=.024*nt;\n' +
    'float li=a2.r;col+=li*nt*1.7*vec3(1.,.78,.36);\n' +
    'float cb=(14.+232.*(.12+.88*dayf))/255.;col=mix(col,vec3(cb,cb,cb*1.02),clamp(cc*.82,0.,1.));\n' +
    'float rim=min(1.,pow(1.-z,3.)*(.45+.85*dayf)*.9);col=mix(col,vec3(.353,.667,1.),rim);\n' +
    'float al=clamp((1.-r)*uRpx/1.2,0.,1.);d=vec4(min(col,1.)*al,al);}\n' +
    'gl_FragColor=d+at*(1.-d.a);}';
  function EarthGL(cv, opts) {
    var gl = null, self = {};
    try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); } catch (e) { }
    if (!gl) { window.pfGlWhy = 'noctx'; return null; }
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; }
    var vs = sh(gl.VERTEX_SHADER, GLV), fs = sh(gl.FRAGMENT_SHADER, GLF); if (!vs || !fs) { window.pfGlWhy = 'compile:' + (gl.getShaderInfoLog(vs||fs)||'') ; return null; }
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { window.pfGlWhy = 'link'; return null; }
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['t1', 't2', 'uR', 'uRpx', 'uLon', 'uCT', 'uST', 'uCl'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    var ov = document.createElement('canvas'); ov.className = cv.className; ov.setAttribute('aria-hidden', 'true'); cv.parentNode.insertBefore(ov, cv.nextSibling);
    var o2 = ov.getContext('2d'), reduce = false, stopped = false, raf = 0, last = 0, lon0 = 40, ready = false, scale = 1, gaps = [], W = 0, css = 0, lostCb = opts.onFail, beamT = 0, tier = opts.tier;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
    var TILT = 20 * D2R, cT = Math.cos(TILT), sT = Math.sin(TILT), tw = tier === 'hi' ? 1024 : 512, maxDpr = tier === 'hi' ? 2.5 : (tier === 'low' ? 1.25 : 2), bad = 0, liveSet = false;
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); window.pfGlWhy = 'lost'; stopped = true; cancelAnimationFrame(raf); if (ov.parentNode) ov.parentNode.removeChild(ov); if (lostCb) lostCb(); }, false);
    function mk(unit, w, h, data) {
      var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    function size() {
      css = opts.size(); var dpr = Math.min(window.devicePixelRatio || 1, maxDpr) * scale; W = Math.max(128, Math.round(css * dpr));
      cv.width = W; cv.height = W; cv.style.width = css + 'px'; cv.style.height = css + 'px'; gl.viewport(0, 0, W, W);
      ov.width = Math.round(W / 2); ov.height = Math.round(W / 2); ov.style.width = css + 'px'; ov.style.height = css + 'px';
      gl.uniform1f(U.uR, 0.72); gl.uniform1f(U.uRpx, 0.36 * W);
    }
    function init() {
      buildTex(tw, function (t) {
        var n = t.w * t.h, a = new Uint8Array(n * 4), b = new Uint8Array(n * 4), i;
        for (i = 0; i < n; i++) { a[i * 4] = t.col[i * 3]; a[i * 4 + 1] = t.col[i * 3 + 1]; a[i * 4 + 2] = t.col[i * 3 + 2]; a[i * 4 + 3] = t.ld[i] ? 255 : 0; b[i * 4] = t.lit[i]; b[i * 4 + 1] = t.cl[i]; b[i * 4 + 3] = 255; }
        mk(0, t.w, t.h, a); mk(1, t.w, t.h, b); gl.uniform1i(U.t1, 0); gl.uniform1i(U.t2, 1); gl.uniform1f(U.uCT, cT); gl.uniform1f(U.uST, sT); size(); ready = true;
      });
    }
    function frame(now) {
      if (stopped) return; raf = requestAnimationFrame(frame);
      if (document.hidden || !visOn(cv) || (opts.paused && opts.paused())) { last = now; return; }
      if (!ready) return;
      var scrollOn = Date.now() - lastScroll < 180;               /* v245: نفس الفكرة على مسار WebGL */
      var capG = scrollOn ? 8 : (tier === 'hi' ? 30 : (tier === 'low' ? 20 : 24));
      if (last && now - last < 1000 / capG - 3) return;
      var dt = last ? now - last : 16; last = now;
      lon0 += (reduce ? 1.2 : 2.4) * Math.min(dt, 100) / 1000;
      var t = now / 1000;
      gl.uniform1f(U.uLon, lon0 * D2R); gl.uniform1f(U.uCl, t * 0.004);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (!liveSet) { liveSet = true; document.documentElement.classList.add('pf-gbg-live'); }
      if (now - beamT > 66) { beamT = now; var w2 = ov.width; o2.clearRect(0, 0, w2, w2); beamsOn(o2, w2, w2 * 0.36, t, Math.cos(lon0 * D2R), Math.sin(lon0 * D2R), cT, sT); }
      gaps.push(dt);
      if (gaps.length >= 90) {
        var s = 0, i; for (i = 0; i < gaps.length; i++) s += gaps[i]; s /= gaps.length; gaps = [];
        window.pfGlobeStat = { tier: 'gl-' + tier, gap: +s.toFixed(1), scale: scale, W: W };
        if (s > 58 && !opts.fixed) { bad++; if (bad >= 2 && scale > 0.5) { bad = 0; scale = scale > 0.8 ? 0.75 : 0.55; size(); } } else bad = 0;
      }
    }
    self.start = function () { stopped = false; init(); raf = requestAnimationFrame(frame); };
    self.stop = function () { stopped = true; cancelAnimationFrame(raf); };
    self.resize = function () { if (ready) size(); };
    return self;
  }

  function stars() {
    var cv = document.createElement('canvas'); cv.className = 'pf-stars-cv'; cv.setAttribute('aria-hidden', 'true'); document.body.insertBefore(cv, document.body.firstChild);
    var cv2 = document.createElement('canvas'); cv2.className = 'pf-stars-cv pf-stars-tw'; cv2.setAttribute('aria-hidden', 'true'); document.body.insertBefore(cv2, document.body.firstChild);
    function draw() {
      var w = window.innerWidth, h = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2), s = 0x9e3779b9;
      function rnd() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
      [cv, cv2].forEach(function (c, idx) {
        c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); var x = c.getContext('2d'); x.scale(dpr, dpr);
        var n = Math.min(520, Math.round(w * h / (idx ? 4200 : 1300)));
        for (var i = 0; i < n; i++) {
          var px = rnd() * w, py = rnd() * h, big = rnd(), r = idx ? 1.1 + big * 1.1 : 0.55 + big * big * 1.3, tint = rnd();
          x.fillStyle = tint < 0.15 ? 'rgba(170,200,255,' : tint < 0.25 ? 'rgba(255,225,190,' : 'rgba(255,255,255,'; x.fillStyle += (idx ? 1 : 0.55 + rnd() * 0.45) + ')';
          x.beginPath(); x.arc(px, py, r, 0, 6.2832); x.fill();
        }
      });
    }
    draw(); var rz = 0; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(draw, 300); });
  }

  /* Always-on background (mode: '' auto | hi | mid | low). */
  function bg(cfg, url) {
    if (bgInst) return;
    var mode = (cfg && cfg.mode) || '';
    if (mode === 'off') return;
    stars();
    var cv = document.createElement('canvas'); cv.className = 'pf-gbg-cv'; cv.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(cv, document.body.firstChild);
    function size() { return Math.round(Math.min(window.innerWidth * 1.35, window.innerHeight * 1.05, 820)); }
    var paused = function () { var h = location.hash || ''; return h === '#/map' || h.indexOf('#/g/') === 0 || h.indexOf('#/academy') === 0; };
    var tr = pickTier(mode), g = null, fixed = !!RT[mode];
    function cpu() { setTimeout(function () { document.documentElement.classList.add('pf-gbg-live'); }, 500); var c2 = document.createElement('canvas'); c2.className = 'pf-gbg-cv'; c2.setAttribute('aria-hidden', 'true'); if (cv.parentNode) cv.parentNode.replaceChild(c2, cv); cv = c2; var e = new Earth(c2, { tier: 'min', fixed: false, size: size, paused: paused }); bgInst = e; e.start(); }
    if (true) { try { g = EarthGL(cv, { tier: tr, fixed: fixed, size: size, paused: paused, onFail: cpu }); } catch (e) { window.pfGlWhy = 'throw:' + e.message; g = null; } }
    if (g) { bgInst = g; g.start(); } else { cpu(); }
    document.documentElement.classList.add('pf-gbg');
    ensureBeams(url);
    var rz = 0; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (bgInst) bgInst.resize(); }, 250); });
  }

  /* Visitors page globe with a HUD look (styling only). */
  function hud(el, ar, cfg, url) {
    if (!el || el.getAttribute('data-g')) return; el.setAttribute('data-g', '1');
    var T = function (a, e) { return ar ? a : e; };
    el.innerHTML = '<div class="pf-gh-in"><canvas class="pf-gh-cv" aria-hidden="true"></canvas><div class="pf-gh-scan"></div><i class="pf-gh-c pf-gh-c1"></i><i class="pf-gh-c pf-gh-c2"></i><i class="pf-gh-c pf-gh-c3"></i><i class="pf-gh-c pf-gh-c4"></i>' +
      '<span class="pf-gh-live"><i></i>LIVE</span><span class="pf-gh-lbl">' + T('زوار آخر ٢٤ ساعة', 'Visitors, last 24h') + '</span><span class="pf-gh-xy" dir="ltr">LAT 00.0&deg; LON 000.0&deg;</span></div>';
    var cv = el.querySelector('canvas'), xy = el.querySelector('.pf-gh-xy');
    var mode = (cfg && cfg.mode) || '';
    function size() { return Math.round(Math.min(el.clientWidth || 320, 520)); }
    var g = new Globe(cv, {
      tier: pickTier(mode), fixed: !!TIERS[mode], hud: true, size: size,
      paused: function () { return !el.isConnected || (location.hash !== '#/map'); },
      onCoords: function (la, lo) {
        if (!el.isConnected) { g.stop(); return; }
        xy.innerHTML = 'LAT ' + (la < 0 ? '-' : '') + Math.abs(la).toFixed(1) + '&deg; LON ' + (lo < 0 ? '-' : '') + Math.abs(lo).toFixed(1) + '&deg;';
      }
    });
    g.start(); ensureBeams(url);
    window.addEventListener('hashchange', function () { if (location.hash !== '#/map') g.stop(); }, { once: true });
  }
  window.pfGlobe = { bg: bg, hud: hud };
})();
