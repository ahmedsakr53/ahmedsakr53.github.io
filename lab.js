/* Sakr World - Network Lab (مختبر الشبكة). Canvas 2D, no libraries. */
(function () {
  var AR = true;
  var host = null, cv = null, ctx = null, dpr = 1;
  var nodes = [], links = [], sel = null, hover = null, mode = 'select', linkFrom = null;
  var anim = null, raf = 0, last = 0, log = [], seq = 1, uid = 1;
  var CW = 320, CH = 340, PAD = 18;

  var TYPES = {
    router: { ar: 'راوتر', en: 'Router', c: '#f59e0b' },
    switch: { ar: 'سويتش', en: 'Switch', c: '#22d3ee' },
    pc: { ar: 'كمبيوتر', en: 'Computer', c: '#a78bfa' },
    server: { ar: 'سيرفر', en: 'Server', c: '#34d399' }
  };
  function t(ar, en) { return AR ? ar : en; }
  function q(id) { return host ? host.querySelector('#' + id) : null; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function a(hex, al) {
    var h = hex.replace('#', '');
    return 'rgba(' + parseInt(h.slice(0, 2), 16) + ',' + parseInt(h.slice(2, 4), 16) + ',' + parseInt(h.slice(4, 6), 16) + ',' + al + ')';
  }
  function byId(id) { for (var i = 0; i < nodes.length; i++) if (nodes[i].id === id) return nodes[i]; return null; }
  function name(n) { var b = TYPES[n.type]; return (AR ? b.ar : b.en) + ' ' + (n.num || 1); }

  function layout() {
    var per = CW < 400 ? 3 : 4;
    var rows = Math.max(1, Math.ceil(nodes.length / per));
    var cellW = (CW - PAD * 2) / per;
    var cellH = Math.min(104, (CH - PAD * 2) / rows);
    var startY = PAD + Math.max(0, ((CH - PAD * 2) - cellH * rows) / 2);
    nodes.forEach(function (n, i) {
      var r = Math.floor(i / per), c = i % per;
      n.x = PAD + cellW * c + cellW / 2;
      n.y = startY + cellH * r + cellH / 2;
      n.w = Math.min(106, cellW - 10);
      n.h = 62;
    });
  }

  function resize() {
    if (!cv) return;
    var box = host.querySelector('.pf-lab-canvas');
    if (!box) return;
    var rect = box.getBoundingClientRect();
    CW = Math.max(280, Math.round(rect.width));
    var per = CW < 400 ? 3 : 4, rows = Math.max(1, Math.ceil(nodes.length / per));
    CH = Math.round(Math.max(300, Math.min(430, 40 + rows * 106)));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(CW * dpr);
    cv.height = Math.round(CH * dpr);
    cv.style.height = CH + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    layout(); draw();
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function icon(type, cx, cy, s, col) {
    var lw = Math.max(1.2, s * 0.1);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = col; ctx.fillStyle = col;
    ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var h = s / 2;
    if (type === 'router') {
      rr(-h, -h * 0.62, s, s * 0.62, s * 0.14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-h * 0.55, 0); ctx.lineTo(h * 0.55, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-h * 0.55, 0); ctx.lineTo(-h * 0.2, -h * 0.26); ctx.moveTo(-h * 0.55, 0); ctx.lineTo(-h * 0.2, h * 0.26); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(h * 0.55, 0); ctx.lineTo(h * 0.2, -h * 0.26); ctx.moveTo(h * 0.55, 0); ctx.lineTo(h * 0.2, h * 0.26); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -h * 0.62); ctx.lineTo(0, -h * 0.95); ctx.stroke();
    } else if (type === 'switch') {
      rr(-h, -h * 0.55, s, s * 0.55, s * 0.12); ctx.stroke();
      for (var i = 0; i < 4; i++) {
        var x = -h * 0.62 + i * (s * 0.31);
        ctx.beginPath(); ctx.rect(x, -h * 0.22, s * 0.16, s * 0.12); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(-h * 0.62, -h * 0.78); ctx.lineTo(h * 0.62, -h * 0.78); ctx.stroke();
    } else if (type === 'pc') {
      rr(-h, -h * 0.72, s, s * 0.66, s * 0.1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-h * 0.3, h * 0.42); ctx.lineTo(h * 0.3, h * 0.42); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -h * 0.06); ctx.lineTo(0, h * 0.42); ctx.stroke();
    } else {
      rr(-h * 0.8, -h * 0.75, s * 0.8, s * 0.34, s * 0.08); ctx.stroke();
      rr(-h * 0.8, h * 0.06, s * 0.8, s * 0.34, s * 0.08); ctx.stroke();
      ctx.beginPath(); ctx.arc(-h * 0.42, -h * 0.58, s * 0.045, 0, 6.3); ctx.fill();
      ctx.beginPath(); ctx.arc(-h * 0.42, h * 0.23, s * 0.045, 0, 6.3); ctx.fill();
    }
    ctx.restore();
  }

  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, CW, CH);

    /* links */
    links.forEach(function (l) {
      var A = byId(l.a), B = byId(l.b);
      if (!A || !B) return;
      var p = l.p === undefined ? 1 : l.p;
      var ex = A.x + (B.x - A.x) * p, ey = A.y + (B.y - A.y) * p;
      var closed = A.ports[l.pa] === false || B.ports[l.pb] === false;
      var col = closed ? '#f87171' : '#22d3ee';
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = a(col, closed ? 0.85 : 0.5);
      ctx.lineWidth = closed ? 2 : 2.4;
      ctx.setLineDash(closed ? [6, 5] : []);
      if (!closed) { ctx.shadowColor = a(col, 0.5); ctx.shadowBlur = 8; }
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.restore();
      if (p >= 0.99) {
        ctx.fillStyle = a(col, 0.9);
        [[A.x, A.y], [B.x, B.y]].forEach(function (pt) {
          ctx.beginPath(); ctx.arc(pt[0], pt[1], 2.4, 0, 6.3); ctx.fill();
        });
        var dx = B.x - A.x, dy = B.y - A.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
        var ux = dx / len, uy = dy / len;
        ctx.fillStyle = 'rgba(148,163,184,.9)';
        ctx.font = '700 9px "Cairo", system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if (sel === A.id) ctx.fillText('p' + (l.pa + 1), A.x + ux * (A.w / 2 + 9), A.y + uy * (A.h / 2 + 9) - 2);
        if (sel === B.id) ctx.fillText('p' + (l.pb + 1), B.x - ux * (B.w / 2 + 9), B.y - uy * (B.h / 2 + 9) - 2);
      }
    });

    /* nodes */
    nodes.forEach(function (n) {
      var ty = TYPES[n.type];
      var on = sel === n.id, hv = hover === n.id;
      var x = n.x - n.w / 2, y = n.y - n.h / 2;
      ctx.save();
      ctx.shadowColor = 'rgba(2,6,18,.55)';
      ctx.shadowBlur = on ? 18 : 12;
      ctx.shadowOffsetY = 5;
      var g = ctx.createLinearGradient(0, y, 0, y + n.h);
      g.addColorStop(0, a(ty.c, on ? 0.3 : hv ? 0.22 : 0.16));
      g.addColorStop(1, 'rgba(9,14,26,.92)');
      rr(x, y, n.w, n.h, 15);
      ctx.fillStyle = g; ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = a(ty.c, on ? 1 : hv ? 0.85 : 0.5);
      ctx.lineWidth = on ? 2 : 1.2;
      if (on) { ctx.shadowColor = a(ty.c, 0.7); ctx.shadowBlur = 12; }
      rr(x, y, n.w, n.h, 15); ctx.stroke();
      ctx.restore();
      icon(n.type, n.x, y + 22, 22, ty.c);
      ctx.fillStyle = on ? '#ffffff' : '#e6eaf3';
      ctx.font = '600 11px "Cairo", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(AR ? ty.ar : ty.en, n.x, y + n.h - 18);
      ctx.fillStyle = 'rgba(148,163,184,.85)';
      ctx.font = '600 8.5px "Cairo", system-ui, sans-serif';
      ctx.fillText('p' + n.ports.length, n.x, y + n.h - 7);
    });

    /* packet */
    if (anim && anim.pos) {
      (anim.trail || []).forEach(function (pt, i) {
        var k = (i + 1) / (anim.trail.length + 1);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.5 * k, 0, 6.3);
        ctx.fillStyle = anim.bad ? 'rgba(248,113,113,' + (0.28 * k) + ')' : 'rgba(251,191,36,' + (0.3 * k) + ')';
        ctx.fill();
      });
      var pg = ctx.createRadialGradient(anim.pos.x, anim.pos.y, 1, anim.pos.x, anim.pos.y, 13);
      var core = anim.bad ? '#f87171' : '#fbbf24';
      pg.addColorStop(0, a(core, 0.95));
      pg.addColorStop(0.45, a(core, 0.55));
      pg.addColorStop(1, a(core, 0));
      ctx.beginPath(); ctx.arc(anim.pos.x, anim.pos.y, 13, 0, 6.3); ctx.fillStyle = pg; ctx.fill();
      ctx.beginPath(); ctx.arc(anim.pos.x, anim.pos.y, 5.2, 0, 6.3); ctx.fillStyle = core; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2; ctx.stroke();
    }
  }

  function logPush(kind, ar, en) {
    log.unshift({ id: seq++, kind: kind, ar: ar, en: en });
    if (log.length > 40) log.pop();
    renderLog();
  }

  function renderLog() {
    var box = q('pf-lab-log'); if (!box) return;
    if (!log.length) {
      box.innerHTML = '<li class="pf-lab-empty">' + t('لسه مفيش أحداث. ابعت باكيت عشان تشوف اللي بيحصل.', 'No events yet. Send a packet to see what happens.') + '</li>';
      return;
    }
    box.innerHTML = log.map(function (e) {
      return '<li class="pf-lab-ev pf-lab-' + e.kind + '"><span>' + esc(AR ? e.ar : e.en) + '</span></li>';
    }).join('');
  }

  function syncUi() {
    var from = q('pf-lab-from'), to = q('pf-lab-to');
    if (from && to) {
      var opts = nodes.map(function (n) { return '<option value="' + n.id + '">' + esc(name(n)) + '</option>'; }).join('');
      var fv = from.value, tv = to.value;
      from.innerHTML = opts; to.innerHTML = opts;
      if (byId(fv)) from.value = fv;
      if (byId(tv)) to.value = tv; else if (nodes.length > 1) to.value = nodes[nodes.length - 1].id;
      if (!byId(from.value) && nodes.length) from.value = nodes[0].id;
    }
    var p = q('pf-lab-panel');
    if (p) {
      var n = sel ? byId(sel) : null;
      if (!n) {
        p.innerHTML = '<p class="pf-lab-hint">' + t('دوس على أي جهاز عشان تختاره وتشوف البورتات.', 'Tap a device to select it and see its ports.') + '</p>';
      } else {
        var ports = n.ports.map(function (open, i) {
          return '<button type="button" class="pf-lab-port' + (open ? ' on' : '') + '" data-port="' + i + '"' + (canClose(n) ? '' : ' disabled') + '><i aria-hidden="true"></i>p' + (i + 1) + ' ' + (open ? t('مفتوح', 'open') : t('مقفول', 'closed')) + '</button>';
        }).join('');
        p.innerHTML = '<div class="pf-lab-pinfo"><b>' + esc(name(n)) + '</b><small>' + t('نوع الجهاز', 'Device type') + ': ' + esc(AR ? TYPES[n.type].ar : TYPES[n.type].en) + '</small></div>' +
          '<div class="pf-lab-ports">' + (ports || '<span class="pf-lab-hint">' + t('مفيش بورتات لسه — اربطه بجهاز تاني.', 'No ports yet. Link it to another device.') + '</span>') + '</div>' +
          '<button type="button" class="pf-lab-del" id="pf-lab-del">' + t('احذف الجهاز', 'Delete device') + '</button>' +
          (canClose(n) ? '<p class="pf-lab-hint">' + t('قفل أي بورت بيقطع الخط اللي عليه.', 'Closing a port cuts the link on it.') + '</p>' : '');
        p.querySelectorAll('.pf-lab-port').forEach(function (b) {
          b.addEventListener('click', function () {
            var i = +b.dataset.port;
            n.ports[i] = n.ports[i] === false;
            logPush(n.ports[i] ? 'info' : 'bad',
              (n.ports[i] ? 'اتفتح البورت p' : 'اتقفل البورت p') + (i + 1) + ' على ' + name(n),
              'Port p' + (i + 1) + (n.ports[i] ? ' opened on ' : ' closed on ') + name(n));
            draw(); syncUi();
          });
        });
        var del = p.querySelector('#pf-lab-del');
        if (del) del.addEventListener('click', function () { removeNode(n.id); });
      }
    }
    var lb = q('pf-lab-linkbtn');
    if (lb) lb.classList.toggle('on', mode === 'link');
    var hint = q('pf-lab-mode');
    if (hint) hint.textContent = mode === 'link' ? (linkFrom ? t('اختار الجهاز التاني', 'Pick the second device') : t('اختار أول جهاز للخط', 'Pick the first device')) : '';
  }

  function canClose(n) { return n.type === 'switch' || n.type === 'router'; }
  function portClosed(nodeId, p) { var n = byId(nodeId); if (!n) return false; return n.ports[p] === false; }

  function addNode(type, quiet) {
    var num = 1;
    nodes.forEach(function (x) { if (x.type === type && x.num >= num) num = x.num + 1; });
    var n = { id: 'n' + (uid++), type: type, num: num, ports: [], x: 0, y: 0, w: 78, h: 62 };
    nodes.push(n);
    if (!quiet) logPush('info', t('اتضاف ' + TYPES[type].ar, 'Added ' + TYPES[type].en), 'Added ' + TYPES[type].en);
    layout(); draw(); syncUi();
    return n;
  }

  function addLink(aid, bid) {
    if (!aid || !bid || aid === bid) return false;
    for (var i = 0; i < links.length; i++) {
      var l = links[i];
      if ((l.a === aid && l.b === bid) || (l.a === bid && l.b === aid)) return false;
    }
    var na = byId(aid), nb = byId(bid);
    var pa = na.ports.length, pb = nb.ports.length;
    na.ports.push(true); nb.ports.push(true);
    links.push({ a: aid, b: bid, pa: pa, pb: pb, p: 0 });
    logPush('info', t('خط جديد بين ' + name(na) + ' و' + name(nb), 'New link ' + name(na) + ' - ' + name(nb)), 'New link ' + name(na) + ' - ' + name(nb));
    kick(); syncUi();
    return true;
  }

  function removeNode(id) {
    nodes = nodes.filter(function (n) { return n.id !== id; });
    links = links.filter(function (l) { return l.a !== id && l.b !== id; });
    if (sel === id) sel = null;
    if (linkFrom === id) linkFrom = null;
    layout(); draw(); syncUi();
  }

  function pathOf(src, dst) {
    var prev = {}, seen = {}, queue = [src];
    seen[src] = 1;
    while (queue.length) {
      var cur = queue.shift();
      if (cur === dst) break;
      for (var i = 0; i < links.length; i++) {
        var l = links[i], nx = null;
        if (l.a === cur) nx = l.b; else if (l.b === cur) nx = l.a;
        if (nx && !seen[nx]) { seen[nx] = 1; prev[nx] = { from: cur, link: l }; queue.push(nx); }
      }
    }
    if (!seen[dst]) return null;
    var out = [], at = dst;
    while (at !== src) { var p = prev[at]; out.unshift({ from: p.from, to: at, link: p.link }); at = p.from; }
    return out;
  }

  function send() {
    if (anim) return;
    var from = q('pf-lab-from'), to = q('pf-lab-to');
    if (!from || !to || !nodes.length) return;
    var A = byId(from.value), B = byId(to.value);
    if (!A || !B || A.id === B.id) { logPush('bad', t('اختار جهازين مختلفين.', 'Pick two different devices.'), 'Pick two different devices.'); return; }
    var path = pathOf(A.id, B.id);
    if (!path) {
      logPush('bad', t('مفيش طريق بين ' + name(A) + ' و' + name(B) + ' — اربطهم بخط الأول.', 'No path between ' + name(A) + ' and ' + name(B) + '. Link them first.'), 'No path between ' + name(A) + ' and ' + name(B) + '.');
      return;
    }
    var failAt = -1, reasonAr = '', reasonEn = '';
    for (var i = 0; i < path.length && failAt < 0; i++) {
      var st = path[i];
      var ends = [[st.link.a, st.link.pa], [st.link.b, st.link.pb]];
      for (var j = 0; j < ends.length; j++) {
        var nid = ends[j][0], p = ends[j][1];
        if (portClosed(nid, p)) {
          var nd = byId(nid);
          failAt = i;
          reasonAr = 'الباكيت اترفض عند ' + name(nd) + ': البورت p' + (p + 1) + ' مقفول.';
          reasonEn = 'Packet rejected at ' + name(nd) + ': port p' + (p + 1) + ' is closed.';
          break;
        }
      }
    }
    var pts = [{ x: A.x, y: A.y }];
    var lim = failAt < 0 ? path.length : failAt;
    for (var k = 0; k < lim; k++) { var nn = byId(path[k].to); pts.push({ x: nn.x, y: nn.y }); }
    if (failAt >= 0) {
      var nx2 = byId(path[failAt].to), lp = pts[pts.length - 1];
      pts.push({ x: (lp.x + nx2.x) / 2, y: (lp.y + nx2.y) / 2 });
    }
    logPush('info', t(name(A) + ' بعت باكيت لـ' + name(B), name(A) + ' sent a packet to ' + name(B)), name(A) + ' sent a packet to ' + name(B));
    anim = { pts: pts, i: 0, f: 0, pos: { x: pts[0].x, y: pts[0].y }, bad: false, failAt: failAt, reasonAr: reasonAr, reasonEn: reasonEn, path: path, A: A, B: B, hops: [], trail: [] };
    kick();
  }

  function tick(ts) {
    var dt = last ? Math.min(48, ts - last) : 16;
    last = ts;
    var busy = false;
    links.forEach(function (l) { if (l.p !== undefined && l.p < 1) { l.p = Math.min(1, l.p + dt / 300); busy = true; } });
    if (anim) {
      busy = true;
      anim.f += dt / 430;
      while (anim.f >= 1 && anim.i < anim.pts.length - 1) {
        anim.f -= 1; anim.i++;
        if (anim.i - 1 < anim.path.length - 1) {
          var hn = byId(anim.path[anim.i - 1].to);
          if (hn) { anim.hops.push(name(hn)); logPush('info', t('عدّى على ' + name(hn), 'Passed through ' + name(hn)), 'Passed through ' + name(hn)); }
        }
      }
      if (anim.i >= anim.pts.length - 1) {
        anim.pos = { x: anim.pts[anim.pts.length - 1].x, y: anim.pts[anim.pts.length - 1].y };
        if (anim.failAt >= 0) {
          anim.bad = true; draw();
          logPush('bad', anim.reasonAr, anim.reasonEn);
        } else {
          logPush('ok', t('الباكيت وصل ' + name(anim.B) + ' بعد ' + anim.hops.length + ' خطوة.', 'Packet reached ' + name(anim.B) + ' in ' + anim.hops.length + ' hops.'), 'Packet reached ' + name(anim.B) + ' in ' + anim.hops.length + ' hops.');
        }
        anim = null;
      } else {
        var p0 = anim.pts[anim.i], p1 = anim.pts[anim.i + 1];
        var e = anim.f < 0.5 ? 2 * anim.f * anim.f : 1 - Math.pow(-2 * anim.f + 2, 2) / 2;
        anim.pos = { x: p0.x + (p1.x - p0.x) * e, y: p0.y + (p1.y - p0.y) * e };
        anim.trail.push({ x: anim.pos.x, y: anim.pos.y });
        if (anim.trail.length > 7) anim.trail.shift();
      }
    }
    draw();
    if (busy) raf = requestAnimationFrame(tick);
    else { raf = 0; last = 0; }
  }
  function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }

  function hit(x, y) {
    for (var i = nodes.length - 1; i >= 0; i--) {
      var n = nodes[i];
      if (x >= n.x - n.w / 2 - 4 && x <= n.x + n.w / 2 + 4 && y >= n.y - n.h / 2 - 4 && y <= n.y + n.h / 2 + 4) return n;
    }
    return null;
  }

  function seed() {
    var r = addNode('router', true), s = addNode('switch', true), c1 = addNode('pc', true), c2 = addNode('pc', true), sv = addNode('server', true);
    addLink(r.id, s.id); addLink(s.id, c1.id); addLink(s.id, c2.id); addLink(s.id, sv.id);
    log.length = 0;
    logPush('info', t('شبكة جاهزة: راوتر وسويتش وجهازين وسيرفر. جرّب تبعت باكيت.', 'Starter network: router, switch, two computers and a server. Try sending a packet.'), 'Starter network ready.');
  }

  function mount(node, ar) {
    AR = !!ar;
    host = node;
    var kinds = ['router', 'switch', 'pc', 'server'];
    host.innerHTML =
      '<div class="pf-lab-bar">' +
      kinds.map(function (k) {
        return '<button type="button" class="pf-lab-add" data-add="' + k + '"><i aria-hidden="true">+</i>' + esc(AR ? TYPES[k].ar : TYPES[k].en) + '</button>';
      }).join('') +
      '<button type="button" class="pf-lab-link" id="pf-lab-linkbtn">' + t('ربط جهازين', 'Link two') + '</button>' +
      '<button type="button" class="pf-lab-reset" id="pf-lab-reset">' + t('ابدأ من جديد', 'Reset') + '</button>' +
      '</div>' +
      '<p class="pf-lab-mode" id="pf-lab-mode"></p>' +
      '<div class="pf-lab-canvas"><canvas id="pf-lab-cv"></canvas></div>' +
      '<div class="pf-lab-send"><label>' + t('من', 'From') + '<select id="pf-lab-from"></select></label>' +
      '<label>' + t('إلى', 'To') + '<select id="pf-lab-to"></select></label>' +
      '<button type="button" class="pf-lab-go" id="pf-lab-go">' + t('ابعت باكيت', 'Send packet') + '</button></div>' +
      '<div class="pf-lab-panel" id="pf-lab-panel"></div>' +
      '<h3 class="pf-lab-h">' + t('سجل الأحداث', 'Event log') + '</h3>' +
      '<ol class="pf-lab-log" id="pf-lab-log"></ol>';

    cv = q('pf-lab-cv');
    ctx = cv.getContext('2d');

    host.querySelectorAll('.pf-lab-add').forEach(function (b) {
      b.addEventListener('click', function () { addNode(b.dataset.add); });
    });
    q('pf-lab-linkbtn').addEventListener('click', function () {
      mode = mode === 'link' ? 'select' : 'link';
      linkFrom = null; syncUi();
    });
    q('pf-lab-reset').addEventListener('click', function () {
      nodes = []; links = []; sel = null; linkFrom = null; mode = 'select'; hover = null;
      seed(); layout(); draw(); syncUi();
    });
    q('pf-lab-go').addEventListener('click', send);
    cv.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var rect = cv.getBoundingClientRect();
      var n = hit(e.clientX - rect.left, e.clientY - rect.top);
      var id = n ? n.id : null;
      if (id !== hover) { hover = id; cv.style.cursor = id ? 'pointer' : 'default'; draw(); }
    });
    cv.addEventListener('pointerleave', function () { if (hover) { hover = null; draw(); } });
    cv.addEventListener('pointerdown', function (e) {
      var rect = cv.getBoundingClientRect();
      var n = hit(e.clientX - rect.left, e.clientY - rect.top);
      if (mode === 'link') {
        if (!n) return;
        if (!linkFrom) { linkFrom = n.id; sel = n.id; }
        else if (linkFrom === n.id) { linkFrom = null; }
        else { addLink(linkFrom, n.id); linkFrom = null; mode = 'select'; }
        draw(); syncUi();
        return;
      }
      sel = n ? n.id : null;
      draw(); syncUi();
    });
    if (!mount.wired) { window.addEventListener('resize', resize); mount.wired = 1; }
    seed();
    resize();
    renderLog();
    syncUi();
  }

  window.pfLab = { mount: mount };
})();
