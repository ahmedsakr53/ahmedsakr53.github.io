/* Rotating globe: dot-matrix Earth drawn from the land grid already in the app (no image texture).
   Lazy loaded after the app is interactive. Adaptive tiers, FPS cap, pauses when hidden/scrolling/heavy pages.
   Beams use only the coarse points the existing live map endpoint already returns. */
(function () {
  'use strict';
  var TIERS = {
    hi: { dpr: 2, fps: 30, s: 1.25, scale: 1 },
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

  function pickTier(mode) {
    if (TIERS[mode]) return mode;
    try { var ov = localStorage.getItem('pf-gtier'); if (TIERS[ov]) return ov; } catch (e) { }
    var nav = navigator, mem = nav.deviceMemory || 4, cores = nav.hardwareConcurrency || 4, t = 'hi';
    if (mem <= 2 || cores <= 2) t = 'low'; else if (mem <= 3 || cores <= 4) t = 'mid';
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
    function rot(p, cL, sL, cT, sT) {
      var x1 = p[0] * cL - p[2] * sL, z1 = p[0] * sL + p[2] * cL, y2 = p[1] * cT - z1 * sT, z2 = p[1] * sT + z1 * cT;
      return [x1, y2, z2];
    }
    function frame(now) {
      if (stopped) return;
      raf = requestAnimationFrame(frame);
      if (document.hidden || (opts.paused && opts.paused())) { last = now; return; }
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
      if (opts.hud) grat(cL, sL, cT, sT, cx);
      drawBeams(t, cL, sL, cT, sT, cx);
      if (opts.hud && opts.onCoords && now - coordT > 250) { coordT = now; opts.onCoords(tilt / D2R, ((lon0 + 180) % 360 + 360) % 360 - 180); }
      adapt(performance.now() - started, dt);
    }
    function grat(cL, sL, cT, sT, cx) {
      ctx.strokeStyle = 'rgba(120,200,255,0.18)'; ctx.lineWidth = Math.max(1, W / 360); ctx.beginPath();
      var la, lo, p, first;
      for (la = -60; la <= 60; la += 30) { first = true; for (lo = -180; lo <= 180; lo += 10) { p = rot(ll(la, lo), cL, sL, cT, sT); if (p[2] <= 0) { first = true; continue; } if (first) { ctx.moveTo(cx + p[0] * R, cx - p[1] * R); first = false; } else ctx.lineTo(cx + p[0] * R, cx - p[1] * R); } }
      for (lo = -180; lo < 180; lo += 30) { first = true; for (la = -80; la <= 80; la += 10) { p = rot(ll(la, lo), cL, sL, cT, sT); if (p[2] <= 0) { first = true; continue; } if (first) { ctx.moveTo(cx + p[0] * R, cx - p[1] * R); first = false; } else ctx.lineTo(cx + p[0] * R, cx - p[1] * R); } }
      ctx.stroke();
    }
    function drawBeams(t, cL, sL, cT, sT, cx) {
      if (!beams.length) return;
      var lw = Math.max(1.2, W / 260);
      for (var i = 0; i < beams.length; i++) {
        var bm = beams[i], p = rot(bm.v, cL, sL, cT, sT); if (p[2] < 0.05) continue;
        var pulse = 0.65 + 0.35 * Math.sin(t * 3 + i * 1.7), hgt = (bm.h) * (0.8 + 0.2 * pulse);
        var e = rot([bm.v[0] * (1 + hgt), bm.v[1] * (1 + hgt), bm.v[2] * (1 + hgt)], cL, sL, cT, sT);
        var x0 = cx + p[0] * R, y0 = cx - p[1] * R, x1 = cx + e[0] * R, y1 = cx - e[1] * R, on = bm.on;
        ctx.strokeStyle = on ? 'rgba(57,255,20,' + (0.28 * pulse) + ')' : 'rgba(120,220,255,' + (0.22 * pulse) + ')'; ctx.lineWidth = lw * 3;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.strokeStyle = on ? 'rgba(190,255,170,' + (0.95 * pulse) + ')' : 'rgba(210,245,255,' + (0.85 * pulse) + ')'; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.fillStyle = on ? 'rgba(57,255,20,0.95)' : 'rgba(255,255,255,0.9)'; ctx.fillRect(x1 - lw, y1 - lw, lw * 2, lw * 2);
      }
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

  /* Always-on background (mode: '' auto | hi | mid | low). */
  function bg(cfg, url) {
    if (bgInst) return;
    var mode = (cfg && cfg.mode) || '';
    if (mode === 'off') return;
    var cv = document.createElement('canvas'); cv.className = 'pf-gbg-cv'; cv.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(cv, document.body.firstChild);
    function size() { return Math.round(Math.min(window.innerWidth * 1.2, window.innerHeight * 0.95, 760)); }
    var paused = function () { var h = location.hash || ''; return h === '#/map' || h.indexOf('#/g/') === 0 || h.indexOf('#/academy') === 0; };
    var g = new Globe(cv, { tier: pickTier(mode), fixed: !!TIERS[mode], size: size, paused: paused });
    bgInst = g; document.documentElement.classList.add('pf-gbg');
    g.start(); ensureBeams(url);
    var rz = 0; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { g.resize(); }, 250); });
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
