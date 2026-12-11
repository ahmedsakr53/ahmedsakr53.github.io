/* مؤقت المذاكرة: جلسات تركيز وراحة، والساعات بتتحسب على جهاز المستخدم. */
(function () {
  'use strict';
  var KEY = 'pf-timer-v1';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var svg = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.8l-10-6.5A1 1 0 0 0 8 5.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="7" y="5" width="3.6" height="14" rx="1.3"/><rect x="13.4" y="5" width="3.6" height="14" rx="1.3"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>'
  };
  var DAY = 86400000;
  function dkey(d) { var x = d || new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
  function blank() { return { focus: 25, brk: 5, mode: 'focus', running: false, endAt: 0, left: 25 * 60000, log: {}, sess: {}, task: null }; }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          var s = blank();
          ['focus', 'brk', 'mode', 'running', 'endAt', 'left'].forEach(function (k) { if (o[k] != null) s[k] = o[k]; });
          s.log = o.log && typeof o.log === 'object' ? o.log : {};
          s.sess = o.sess && typeof o.sess === 'object' ? o.sess : {};
          if (!(s.focus > 0)) s.focus = 25;
          if (!(s.brk > 0)) s.brk = 5;
          s.task = o.task && typeof o.task === 'object' && o.task.list && o.task.list.length ? o.task : null;
          return s;
        }
      }
    } catch (e) { }
    return blank();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { } }

  var state = null;
  var timer = null;
  /* لو الجلسة جاية من شاشة «النهاردة» بنعلّم بند الخطة لما تخلص */
  function markPlan(task) {
    try {
      var raw = localStorage.getItem('pf-plan-v1'); if (!raw) return;
      var p = JSON.parse(raw); if (!p || !p.subs || !p.subs.length) return;
      var sub = p.subs[task.si];
      if (!sub || (task.n && sub.n && sub.n !== task.n)) { for (var i = 0; i < p.subs.length; i++) { if (p.subs[i].n === task.n) { sub = p.subs[i]; break; } } }
      if (!sub) return;
      if (!sub.done || typeof sub.done !== 'object') sub.done = {};
      (task.list || []).forEach(function (k) { sub.done[k] = true; });
      localStorage.setItem('pf-plan-v1', JSON.stringify(p));
    } catch (e) { }
  }

  function mount(host, ar) {
    state = load();
    var durMs = function () { return (state.mode === 'focus' ? state.focus : state.brk) * 60000; };
    /* لو الصفحة اتقفلت والوقت خلص وهو مش موجود، بنقفل الجلسة ونحسبها */
    if (state.running && state.endAt && Date.now() >= state.endAt) { finish(true); }

    host.innerHTML = '<div class="pf-tm">' +
      '<div class="pf-tm-card">' +
      '<div class="pf-tm-tabs"><button type="button" class="pf-tm-tab' + (state.mode === 'focus' ? ' pf-tm-tab-on' : '') + '" data-mode="focus">' + (ar ? 'مذاكرة' : 'Focus') + '</button>' +
      '<button type="button" class="pf-tm-tab' + (state.mode === 'break' ? ' pf-tm-tab-on' : '') + '" data-mode="break">' + (ar ? 'راحة' : 'Break') + '</button></div>' +
      '<div class="pf-tm-time" id="pf-tm-time" dir="ltr">25:00</div>' +
      '<div class="pf-tm-label" id="pf-tm-label"></div>' +
      '<div class="pf-tm-bar"><i id="pf-tm-fill" style="width:0%"></i></div>' +
      '<div class="pf-tm-acts"><button type="button" class="pf-tm-btn pf-tm-main" id="pf-tm-go"></button>' +
      '<button type="button" class="pf-tm-btn pf-tm-ghost" id="pf-tm-reset">' + svg.reset + '<span>' + (ar ? 'تصفير' : 'Reset') + '</span></button></div>' +
      '<div class="pf-tm-adj"><button type="button" class="pf-tm-mini" data-adj="-5" dir="ltr">−5</button><span>' + (ar ? 'مدة الجلسة' : 'Session length') + '</span><button type="button" class="pf-tm-mini" data-adj="5" dir="ltr">+5</button></div>' +
      '</div>' +
      '<div class="pf-tm-stats"><div class="pf-tm-today"><b id="pf-tm-min">0</b><span>' + (ar ? 'دقيقة النهاردة' : 'minutes today') + '</span></div>' +
      '<div class="pf-tm-today"><b id="pf-tm-ses">0</b><span>' + (ar ? 'جلسة خلصتها' : 'sessions done') + '</span></div></div>' +
      '<div class="pf-tm-week"><h3>' + (ar ? 'آخر 7 أيام' : 'Last 7 days') + '</h3><div class="pf-tm-bars" id="pf-tm-bars"></div></div>' +
      '<p class="pf-tm-note">' + (ar ? 'المؤقت شغال على جهازك، ولو قفلت الصفحة ورجعت بيكمل من حيث ما وقف. الساعات بتتسجل عندك بس.' : 'The timer runs on your device, and it picks up where it left off if you come back. Your hours stay with you.') + '</p>' +
      '</div>';

    var timeEl = host.querySelector('#pf-tm-time'), labelEl = host.querySelector('#pf-tm-label'),
      fillEl = host.querySelector('#pf-tm-fill'), goEl = host.querySelector('#pf-tm-go');

    function mmss(ms) {
      var t = Math.max(0, Math.round(ms / 1000));
      return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
    }
    function leftMs() {
      if (state.running) return Math.max(0, state.endAt - Date.now());
      return state.left == null ? durMs() : state.left;
    }
    function paintTime() {
      var l = leftMs(), total = durMs();
      timeEl.textContent = mmss(l);
      fillEl.style.width = Math.max(0, Math.min(100, 100 - (l / total * 100))) + '%';
      labelEl.textContent = state.mode === 'focus' ? (ar ? 'وقت المذاكرة' : 'Focus time') : (ar ? 'وقت الراحة' : 'Break time');
      document.title = state.running ? mmss(l) + ' · ' + (state.mode === 'focus' ? (ar ? 'مذاكرة' : 'Focus') : (ar ? 'راحة' : 'Break')) : (ar ? 'أحمد صقر | Ahmed Sakr' : 'Ahmed Sakr | أحمد صقر');
    }
    function paintGo() {
      goEl.innerHTML = state.running ? svg.pause + '<span>' + (ar ? 'وقفة' : 'Pause') + '</span>' : svg.play + '<span>' + (ar ? 'ابدأ' : 'Start') + '</span>';
      goEl.className = 'pf-tm-btn pf-tm-main' + (state.running ? ' pf-tm-pause' : '');
    }
    function paintStats() {
      var t = dkey();
      host.querySelector('#pf-tm-min').textContent = state.log[t] || 0;
      host.querySelector('#pf-tm-ses').textContent = state.sess[t] || 0;
      var days = [], max = 1;
      for (var i = 6; i >= 0; i--) {
        var d = new Date(Date.now() - i * DAY), k = dkey(d), m = state.log[k] || 0;
        if (m > max) max = m;
        days.push({ k: k, m: m, lab: ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'][d.getDay()] });
      }
      host.querySelector('#pf-tm-bars').innerHTML = days.map(function (x) {
        var h = Math.round(x.m / max * 100);
        return '<div class="pf-tm-bar-w' + (x.k === t ? ' pf-tm-bar-now' : '') + '"><i style="height:' + Math.max(3, h) + '%"></i><span>' + (ar ? x.lab : ['S', 'M', 'T', 'W', 'T', 'F', 'S'][(new Date(x.k)).getDay()]) + '</span></div>';
      }).join('');
    }
    function finish(silent) {
      if (state.mode === 'focus') {
        var k = dkey();
        state.log[k] = (state.log[k] || 0) + state.focus;
        state.sess[k] = (state.sess[k] || 0) + 1;
        if (state.task) { markPlan(state.task); state.task = null; }
      }
      state.mode = state.mode === 'focus' ? 'break' : 'focus';
      state.running = false;
      state.endAt = 0;
      state.left = durMs();
      save();
      if (!silent) { paintAll(); }
    }
    function tick() {
      if (!document.getElementById('pf-tm-time')) { if (timer) { clearInterval(timer); timer = null; } return; }
      if (!state.running) return;
      var l = state.endAt - Date.now();
      if (l <= 0) { finish(); return; }
      paintTime();
    }
    function paintAll() {
      paintTime(); paintGo(); paintStats();
      host.querySelectorAll('.pf-tm-tab').forEach(function (b) {
        b.className = 'pf-tm-tab' + (b.dataset.mode === state.mode ? ' pf-tm-tab-on' : '');
      });
    }
    function startLoop() { if (!timer) timer = setInterval(tick, 500); }

    goEl.addEventListener('click', function () {
      if (state.running) {
        state.left = Math.max(0, state.endAt - Date.now());
        state.running = false; state.endAt = 0;
      } else {
        if (state.left == null || state.left <= 0) state.left = durMs();
        state.endAt = Date.now() + state.left;
        state.running = true;
        startLoop();
      }
      save(); paintAll();
    });
    host.querySelector('#pf-tm-reset').addEventListener('click', function () {
      state.running = false; state.endAt = 0; state.left = durMs();
      save(); paintAll();
    });
    host.querySelector('.pf-tm-tabs').addEventListener('click', function (e) {
      var b = e.target.closest('.pf-tm-tab'); if (!b) return;
      if (state.running) return;
      state.mode = b.dataset.mode; state.left = durMs();
      save(); paintAll();
    });
    host.querySelector('.pf-tm-adj').addEventListener('click', function (e) {
      var b = e.target.closest('.pf-tm-mini'); if (!b || state.running) return;
      var d = parseInt(b.dataset.adj, 10) || 0;
      if (state.mode === 'focus') state.focus = Math.max(5, Math.min(90, state.focus + d));
      else state.brk = Math.max(1, Math.min(30, state.brk + d));
      state.left = durMs();
      save(); paintAll();
    });
    paintAll();
    if (state.running) startLoop();
    window.pfTimerStop = function () { if (timer) { clearInterval(timer); timer = null; } };
  }
  window.pfTimer = { mount: mount };
})();
