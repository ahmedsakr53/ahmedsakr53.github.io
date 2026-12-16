/* الخريطة الذهنية: عقدة رئيسية، عقد فرعية، سحب حر، تعديل النص، حذف، حفظ على الجهاز بأكتر من خريطة، وتصدير PNG.
   كل حاجة على الجهاز — مفيش أي إرسال لأي سيرفر. */
(function () {
  'use strict';
  var host = null, AR = true;
  var KEY = 'pf-mindmaps';
  var MAXNODES = 120;
  var state = { maps: [], active: 0, sel: null };
  var view = { tx: 0, ty: 0, s: 1 };
  var wrap = null, world = null, svg = null, nodesEl = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function t(ar, en) { return AR ? ar : en; }
  function uid() { return 'n' + Math.random().toString(36).slice(2, 9); }
  function mapId() { return 'm' + Math.random().toString(36).slice(2, 8); }

  /* ===== التخزين ===== */
  function newMap(name) {
    return { id: mapId(), name: name || t('خريطة جديدة', 'New map'), nodes: [{ id: uid(), parent: null, x: 0, y: 0, text: t('الموضوع الرئيسي', 'Main topic') }] };
  }
  function load() {
    var ok = false;
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && d.maps && d.maps.length) {
          state.maps = d.maps.filter(function (m) { return m && m.nodes && m.nodes.length; });
          state.active = Math.min(Math.max(0, d.active | 0), state.maps.length - 1);
          ok = state.maps.length > 0;
        }
      }
    } catch (e) { ok = false; }
    if (!ok) { state.maps = [newMap(t('خريطتي', 'My map'))]; state.active = 0; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ maps: state.maps, active: state.active })); } catch (e) {} }
  function cur() { return state.maps[state.active]; }
  function byId(id) { var n = cur().nodes; for (var i = 0; i < n.length; i++) if (n[i].id === id) return n[i]; return null; }
  function children(id) { return cur().nodes.filter(function (n) { return n.parent === id; }); }

  /* ===== الرسم ===== */
  function render() {
    if (!world) return;
    var m = cur();
    nodesEl.innerHTML = m.nodes.map(function (n) {
      return '<div class="mm-node' + (state.sel === n.id ? ' mm-sel' : '') + (n.parent === null ? ' mm-root' : '') + '" data-id="' + n.id + '" style="left:' + n.x + 'px;top:' + n.y + 'px"><span class="mm-tx">' + esc(n.text) + '</span></div>';
    }).join('');
    drawEdges();
    var selInfo = document.getElementById('mm-selinfo');
    if (selInfo) selInfo.textContent = state.sel ? '' : t('اختار عقدة الأول', 'Select a node first');
    applyView();
  }

  function drawEdges() {
    var m = cur(), out = '';
    m.nodes.forEach(function (n) {
      if (!n.parent) return;
      var p = byId(n.parent); if (!p) return;
      out += '<path d="M' + p.x + ' ' + p.y + ' C' + ((p.x + n.x) / 2) + ' ' + p.y + ' ' + ((p.x + n.x) / 2) + ' ' + n.y + ' ' + n.x + ' ' + n.y + '" />';
    });
    svg.innerHTML = out;
  }

  function applyView() {
    world.style.transform = 'translate(' + view.tx + 'px,' + view.ty + 'px) scale(' + view.s + ')';
  }

  function centreView() {
    var r = wrap.getBoundingClientRect();
    view.tx = Math.round(r.width / 2);
    view.ty = Math.round(r.height / 2);
    view.s = 1;
    applyView();
  }

  function fitView() {
    var m = cur();
    if (!m.nodes.length) return centreView();
    var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    m.nodes.forEach(function (n) {
      var el = nodesEl.querySelector('[data-id="' + n.id + '"]');
      var w = el ? el.offsetWidth : 140, h = el ? el.offsetHeight : 44;
      minX = Math.min(minX, n.x - w / 2); maxX = Math.max(maxX, n.x + w / 2);
      minY = Math.min(minY, n.y - h / 2); maxY = Math.max(maxY, n.y + h / 2);
    });
    var r = wrap.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var pad = 26;
    var s = Math.min(1, (r.width - pad * 2) / Math.max(1, maxX - minX), (r.height - pad * 2) / Math.max(1, maxY - minY));
    s = Math.max(0.5, Math.min(1, s));
    view.s = s;
    view.tx = Math.round(r.width / 2 - ((minX + maxX) / 2) * s);
    view.ty = Math.round(r.height / 2 - ((minY + maxY) / 2) * s);
    applyView();
  }

  /* ===== عمليات ===== */
  function addChild() {
    if (!state.sel) return flash(t('اختار عقدة الأول', 'Select a node first'));
    var m = cur();
    if (m.nodes.length >= MAXNODES) return flash(t('الخريطة وصلت للحد الأقصى', 'This map is at the node limit'));
    var p = byId(state.sel); if (!p) return;
    var kids = children(p.id).length;
    var dx = AR ? -190 : 190;
    var node = { id: uid(), parent: p.id, x: p.x + dx, y: p.y + (kids ? kids * 76 : 0), text: t('عقدة جديدة', 'New node') };
    m.nodes.push(node);
    state.sel = node.id;
    save(); render(); editNode(node.id);
  }

  function delNode() {
    if (!state.sel) return flash(t('اختار عقدة الأول', 'Select a node first'));
    var m = cur(), id = state.sel;
    var root = m.nodes.filter(function (n) { return n.id === id; })[0];
    if (!root) return;
    if (root.parent === null) return flash(t('مش بنحذف العقدة الرئيسية — امسح الخريطة كلها لو عايز', 'The main node cannot be deleted — delete the whole map instead'));
    var kill = [id];
    var guard = 0;
    while (kill.length && guard++ < 500) {
      var cid = kill.shift();
      m.nodes.filter(function (n) { return n.parent === cid; }).forEach(function (n) { kill.push(n.id); });
      m.nodes = m.nodes.filter(function (n) { return n.id !== cid; });
    }
    state.sel = root.parent;
    save(); render();
  }

  function editNode(id) {
    var el = nodesEl.querySelector('[data-id="' + id + '"] .mm-tx');
    if (!el) return;
    el.setAttribute('contenteditable', 'true');
    el.focus();
    try {
      var rg = document.createRange(); rg.selectNodeContents(el);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(rg);
    } catch (e) {}
    var commit = function () {
      if (!el || !el.isConnected) return;
      el.removeAttribute('contenteditable');
      var v = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 90);
      var n = byId(id);
      if (n) { n.text = v || t('عقدة', 'Node'); }
      save(); render();
    };
    el.addEventListener('input', function () {
      var n = byId(id);
      if (n) { n.text = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 90) || t('عقدة', 'Node'); save(); }
    });
    el.addEventListener('blur', commit);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); el.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); el.textContent = (byId(id) || {}).text || ''; el.blur(); }
    });
    setTimeout(function () { try { el.focus(); } catch (e) {} }, 30);
  }

  function flash(msg) {
    var el = document.getElementById('mm-msg');
    if (!el) return;
    el.textContent = msg;
    clearTimeout(flash._t);
    flash._t = setTimeout(function () { if (el.textContent === msg) el.textContent = ''; }, 2600);
  }

  /* ===== تصدير PNG ===== */
  function exportPNG() {
    var m = cur();
    if (!m.nodes.length) return;
    var pad = 40, minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    var boxes = m.nodes.map(function (n) {
      var el = nodesEl.querySelector('[data-id="' + n.id + '"]');
      var w = el ? el.offsetWidth : 140, h = el ? el.offsetHeight : 44;
      var b = { n: n, w: w, h: h, l: n.x - w / 2, t: n.y - h / 2 };
      minX = Math.min(minX, b.l); minY = Math.min(minY, b.t);
      maxX = Math.max(maxX, b.l + w); maxY = Math.max(maxY, b.t + h);
      return b;
    });
    var W = Math.ceil(maxX - minX + pad * 2), H = Math.ceil(maxY - minY + pad * 2);
    var sc = 2;
    var cv = document.createElement('canvas');
    cv.width = W * sc; cv.height = H * sc;
    var g = cv.getContext('2d');
    g.scale(sc, sc);
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    g.fillStyle = dark ? '#0b1220' : '#ffffff';
    g.fillRect(0, 0, W, H);
    g.translate(pad - minX, pad - minY);
    var bx = function (n) { for (var i = 0; i < boxes.length; i++) if (boxes[i].n.id === n.id) return boxes[i]; return null; };
    g.strokeStyle = dark ? 'rgba(69,200,221,.55)' : 'rgba(14,138,158,.55)';
    g.lineWidth = 2;
    m.nodes.forEach(function (n) {
      if (!n.parent) return;
      var p = byId(n.parent); if (!p) return;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.bezierCurveTo((p.x + n.x) / 2, p.y, (p.x + n.x) / 2, n.y, n.x, n.y);
      g.stroke();
    });
    boxes.forEach(function (b) {
      var isRoot = b.n.parent === null;
      var r = 14;
      g.beginPath();
      var x = b.l, y = b.t, w = b.w, h = b.h;
      g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
      g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
      g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
      if (isRoot) { g.fillStyle = dark ? '#12435a' : '#d6f3fb'; } else { g.fillStyle = dark ? '#151d2e' : '#f7fafc'; }
      g.fill();
      g.strokeStyle = isRoot ? (dark ? '#45c8dd' : '#0e8a9e') : (dark ? 'rgba(120,140,170,.6)' : 'rgba(20,40,60,.25)');
      g.lineWidth = isRoot ? 2 : 1.5;
      g.stroke();
      g.fillStyle = dark ? '#e8edf7' : '#12202e';
      g.font = '700 14px "IBM Plex Sans Arabic","Segoe UI",system-ui,sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      var words = String(b.n.text).split(' ');
      var lines = [], line = '';
      words.forEach(function (wd) {
        var test = line ? line + ' ' + wd : wd;
        if (g.measureText(test).width > b.w - 20 && line) { lines.push(line); line = wd; } else { line = test; }
      });
      if (line) lines.push(line);
      lines = lines.slice(0, 3);
      var lh = 18, y0 = b.n.y - ((lines.length - 1) * lh) / 2;
      lines.forEach(function (ln, i) { g.fillText(ln, b.n.x, y0 + i * lh); });
    });
    var url = cv.toDataURL('image/png');
    var a = document.createElement('a');
    a.href = url;
    a.download = 'mindmap-' + (m.name || 'map').replace(/[^\w\u0600-\u06FF-]+/g, '-').slice(0, 30) + '.png';
    document.body.appendChild(a); a.click(); a.remove();
    flash(t('اتصدّرت الصورة', 'PNG exported'));
  }

  /* ===== الشاشة ===== */
  function mount(el, ar) {
    host = el; AR = !!ar;
    load();
    host.innerHTML =
      '<div class="mm-bar">' +
      '<select class="mm-maps" id="mm-maps" aria-label="' + esc(t('الخرايط', 'Maps')) + '">' + state.maps.map(function (m, i) { return '<option value="' + i + '"' + (i === state.active ? ' selected' : '') + '>' + esc(m.name) + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="mm-btn" id="mm-new" title="' + esc(t('خريطة جديدة', 'New map')) + '">' + esc(t('جديدة', 'New')) + '</button>' +
      '<button type="button" class="mm-btn" id="mm-ren" title="' + esc(t('غيّر اسم الخريطة', 'Rename map')) + '">' + esc(t('اسم', 'Name')) + '</button>' +
      '<button type="button" class="mm-btn mm-danger" id="mm-delmap" title="' + esc(t('امسح الخريطة', 'Delete map')) + '">' + esc(t('امسح', 'Del')) + '</button>' +
      '</div>' +
      '<div class="mm-bar">' +
      '<button type="button" class="mm-btn mm-pri" id="mm-add" title="' + esc(t('عقدة فرعية جديدة', 'Add a child node')) + '">' + esc(t('+ فرعية', '+ Child')) + '</button>' +
      '<button type="button" class="mm-btn" id="mm-edit" title="' + esc(t('عدّل نص العقدة', 'Edit the node text')) + '">' + esc(t('تعديل', 'Edit')) + '</button>' +
      '<button type="button" class="mm-btn mm-danger" id="mm-del" title="' + esc(t('احذف العقدة وفروعها', 'Delete the node and its branches')) + '">' + esc(t('حذف', 'Delete')) + '</button>' +
      '<button type="button" class="mm-btn" id="mm-png" title="' + esc(t('تصدير الخريطة صورة PNG', 'Export the map as a PNG')) + '">PNG</button>' +
      '</div>' +
      '<div class="mm-wrap" id="mm-wrap"><div class="mm-world" id="mm-world"><svg class="mm-edges" id="mm-edges" width="6000" height="6000" viewBox="-3000 -3000 6000 6000" preserveAspectRatio="none"></svg><div class="mm-nodes" id="mm-nodes"></div></div>' +
      '<div class="mm-zoom"><button type="button" class="mm-z" id="mm-zo" aria-label="-">−</button><button type="button" class="mm-z" id="mm-zi" aria-label="+">+</button><button type="button" class="mm-z mm-zr" id="mm-zr">' + esc(t('ضبط', 'Fit')) + '</button></div>' +
      '</div>' +
      '<p class="mm-hint">' + esc(t('دوس على العقدة تختارها، دبل كليك تعدّل النص، واسحب في الفراغ تحرّك الخريطة. كل حاجة بتتحفظ على جهازك.', 'Tap a node to select it, double-tap to edit the text, drag the empty area to pan. Everything is saved on your device.')) + '</p>' +
      '<p class="mm-msg" id="mm-msg"></p>';

    wrap = document.getElementById('mm-wrap');
    world = document.getElementById('mm-world');
    svg = document.getElementById('mm-edges');
    nodesEl = document.getElementById('mm-nodes');
    state.sel = cur().nodes.length ? cur().nodes[0].id : null;
    render();
    fitView();
    wire();
  }

  function wire() {
    var on = function (id, ev, fn) { var e = document.getElementById(id); if (e) e.addEventListener(ev, fn); };

    on('mm-maps', 'change', function (e) {
      state.active = parseInt(e.target.value, 10) || 0;
      state.sel = cur().nodes.length ? cur().nodes[0].id : null;
      save(); render(); fitView();
    });
    on('mm-new', 'click', function () {
      if (state.maps.length >= 20) return flash(t('وصلت للحد الأقصى من الخرايط', 'Map limit reached'));
      var name = t('خريطة ' + (state.maps.length + 1), 'Map ' + (state.maps.length + 1));
      state.maps.push(newMap(name));
      state.active = state.maps.length - 1;
      state.sel = cur().nodes[0].id;
      save(); mount(host, AR);
    });
    on('mm-ren', 'click', function () {
      var m = cur();
      var v = window.prompt(t('اسم الخريطة', 'Map name'), m.name);
      if (v == null) return;
      v = String(v).trim().slice(0, 40);
      if (!v) return;
      m.name = v; save(); mount(host, AR);
    });
    on('mm-delmap', 'click', function () {
      if (state.maps.length < 2) return flash(t('لازم تفضل خريطة واحدة على الأقل', 'At least one map must remain'));
      if (!window.confirm(t('تمسح الخريطة دي؟', 'Delete this map?'))) return;
      state.maps.splice(state.active, 1);
      state.active = Math.max(0, state.active - 1);
      state.sel = cur().nodes[0].id;
      save(); mount(host, AR);
    });
    on('mm-add', 'click', addChild);
    on('mm-edit', 'click', function () { if (state.sel) editNode(state.sel); else flash(t('اختار عقدة الأول', 'Select a node first')); });
    on('mm-del', 'click', delNode);
    on('mm-png', 'click', exportPNG);
    on('mm-zi', 'click', function () { view.s = Math.min(2, view.s + 0.15); applyView(); });
    on('mm-zo', 'click', function () { view.s = Math.max(0.5, view.s - 0.15); applyView(); });
    on('mm-zr', 'click', fitView);

    nodesEl.addEventListener('pointerdown', function (e) {
      var el = e.target.closest ? e.target.closest('.mm-node') : null;
      if (!el) return;
      var id = el.getAttribute('data-id');
      state.sel = id;
      nodesEl.querySelectorAll('.mm-node').forEach(function (n) { n.classList.toggle('mm-sel', n === el); });
      if (e.target && e.target.classList && e.target.classList.contains('mm-tx') && e.target.getAttribute('contenteditable') === 'true') return;
      var node = byId(id); if (!node) return;
      var sx = e.clientX, sy = e.clientY, ox = node.x, oy = node.y;
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      var move = function (ev) {
        node.x = Math.round(ox + (ev.clientX - sx) / view.s);
        node.y = Math.round(oy + (ev.clientY - sy) / view.s);
        el.style.left = node.x + 'px';
        el.style.top = node.y + 'px';
        drawEdges();
      };
      var up = function () {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
        save();
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    });

    nodesEl.addEventListener('dblclick', function (e) {
      var el = e.target.closest ? e.target.closest('.mm-node') : null;
      if (!el) return;
      editNode(el.getAttribute('data-id'));
    });

    wrap.addEventListener('pointerdown', function (e) {
      if (e.target.closest && e.target.closest('.mm-node')) return;
      var sx = e.clientX, sy = e.clientY, ox = view.tx, oy = view.ty;
      try { wrap.setPointerCapture(e.pointerId); } catch (err) {}
      var move = function (ev) { view.tx = ox + (ev.clientX - sx); view.ty = oy + (ev.clientY - sy); applyView(); };
      var up = function () {
        wrap.removeEventListener('pointermove', move);
        wrap.removeEventListener('pointerup', up);
        wrap.removeEventListener('pointercancel', up);
      };
      wrap.addEventListener('pointermove', move);
      wrap.addEventListener('pointerup', up);
      wrap.addEventListener('pointercancel', up);
    });
  }

  window.pfMindmap = { mount: mount };
})();
