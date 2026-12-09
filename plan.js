/* خطة المذاكرة: المستخدم بيدخل مواده وامتحاناتها، والأداة تقسم الفصول على الأيام. كل حاجة على الجهاز. */
(function () {
  'use strict';
  var KEY = 'pf-plan-v1';
  var DAY = 86400000;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var svg = {
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>'
  };

  var state = null;
  function blank() { return { subs: [{ n: '', d: '', t: 6, done: {} }] }; }
  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { var o = JSON.parse(raw); if (o && o.subs && o.subs.length) { o.subs.forEach(function (s) { if (!s.done || typeof s.done !== 'object') s.done = {}; }); return o; } } } catch (e) { }
    return blank();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { } }

  function midnight(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function today() { return midnight(new Date()); }
  function parseDate(v) {
    if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
    var p = v.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return isFinite(d.getTime()) ? midnight(d) : null;
  }
  function topics(s) {
    var t = parseInt(s.t, 10);
    if (!isFinite(t) || t < 1) return 0;
    return Math.min(60, t);
  }
  function doneCount(s) {
    var n = 0, t = topics(s);
    for (var i = 1; i <= t; i++) { if (s.done[i]) n++; }
    return n;
  }
  function daysLeft(s) {
    var d = parseDate(s.d);
    if (!d) return null;
    return Math.round((d.getTime() - today().getTime()) / DAY);
  }
  /* فصول النهاردة: الباقي مقسوم على الأيام الباقية، وبنجبر واحد على الأقل */
  function todayTopics(s) {
    var t = topics(s);
    var left = daysLeft(s);
    var rem = [];
    for (var i = 1; i <= t; i++) { if (!s.done[i]) rem.push(i); }
    if (!rem.length || left == null || left < 0) return [];
    var days = Math.max(1, left + 1);
    var n = Math.max(1, Math.ceil(rem.length / days));
    return rem.slice(0, n);
  }
  function fmtDate(d) {
    var p = d.split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }
  function leftLabel(n, ar) {
    if (n == null) return ar ? 'حدد التاريخ' : 'Pick a date';
    if (n < 0) return ar ? 'عدّى' : 'Past';
    if (n === 0) return ar ? 'النهاردة' : 'Today';
    if (!ar) return n === 1 ? '1 day left' : n + ' days left';
    if (n === 1) return 'باقي يوم';
    if (n === 2) return 'باقي يومين';
    return 'باقي ' + n + ' أيام';
  }
  function sorted() {
    return state.subs.map(function (s, i) { return { s: s, i: i, left: daysLeft(s) }; })
      .sort(function (a, b) {
        var av = a.left == null ? 9999 : a.left, bv = b.left == null ? 9999 : b.left;
        if (av < 0) av = 9000 - av;
        if (bv < 0) bv = 9000 - bv;
        return av - bv;
      });
  }

  function rowHTML(s, i, ar) {
    var t = topics(s), dn = doneCount(s), left = daysLeft(s);
    return '<div class="pf-pl-row" data-i="' + i + '">' +
      '<div class="pf-pl-l1"><input class="pf-pl-n" type="text" placeholder="' + (ar ? 'اسم المادة' : 'Subject') + '" value="' + esc(s.n) + '" aria-label="' + (ar ? 'اسم المادة' : 'Subject name') + '">' +
      '<button type="button" class="pf-pl-rm" aria-label="' + (ar ? 'حذف المادة' : 'Remove subject') + '">' + svg.x + '</button></div>' +
      '<div class="pf-pl-l2"><label class="pf-pl-f"><span>' + (ar ? 'الامتحان' : 'Exam') + '</span><input class="pf-pl-d" type="date" dir="ltr" value="' + esc(s.d) + '" aria-label="' + (ar ? 'تاريخ الامتحان' : 'Exam date') + '"></label>' +
      '<label class="pf-pl-f pf-pl-f-t"><span>' + (ar ? 'فصول' : 'Topics') + '</span><input class="pf-pl-t" type="number" inputmode="numeric" min="1" max="60" step="1" dir="ltr" value="' + esc(t || '') + '" aria-label="' + (ar ? 'عدد الفصول' : 'Number of topics') + '"></label></div>' +
      '<div class="pf-pl-l3"><span class="pf-pl-chip' + (left != null && left < 0 ? ' pf-pl-chip-past' : left === 0 ? ' pf-pl-chip-now' : '') + '">' + esc(leftLabel(left, ar)) + '</span>' +
      '<span class="pf-pl-prog" dir="ltr">' + dn + '/' + t + '</span></div>' +
      '<div class="pf-pl-bar"><i style="width:' + (t ? Math.round(dn / t * 100) : 0) + '%"></i></div>' +
      '</div>';
  }

  function mount(host, ar) {
    state = load();
    host.innerHTML = '<div class="pf-pl">' +
      '<div class="pf-pl-sum"><b id="pf-pl-next">—</b><p class="pf-pl-cap" id="pf-pl-cap"></p>' +
      '<div class="pf-pl-bar pf-pl-bar-big"><i id="pf-pl-fill" style="width:0%"></i></div>' +
      '<span class="pf-pl-total" id="pf-pl-total" dir="ltr">0/0</span></div>' +
      '<div class="pf-pl-today"><h3>' + (ar ? 'خطة النهاردة' : "Today's plan") + '</h3><div id="pf-pl-tasks"></div></div>' +
      '<div class="pf-pl-rows" id="pf-pl-rows"></div>' +
      '<div class="pf-pl-acts"><button type="button" class="pf-pl-btn pf-pl-primary" id="pf-pl-add">' + svg.plus + '<span>' + (ar ? 'ضيف مادة' : 'Add subject') + '</span></button>' +
      '<button type="button" class="pf-pl-btn pf-pl-ghost" id="pf-pl-reset">' + svg.reset + '<span>' + (ar ? 'تصفير' : 'Reset') + '</span></button></div>' +
      '<p class="pf-pl-note">' + (ar ? 'اكتب اسم المادة وتاريخ الامتحان وعدد الفصول، والأداة تقسم الفصول على الأيام الباقية. كل حاجة بتتحفظ على جهازك بس.' : 'Add each subject with its exam date and topic count, and the planner spreads the topics across the days left. Everything stays on your device.') + '</p>' +
      '</div>';
    var rowsEl = host.querySelector('#pf-pl-rows');
    var tasksEl = host.querySelector('#pf-pl-tasks');

    function summary() {
      var list = sorted().filter(function (x) { return x.left != null && topics(x.s) > 0; });
      var next = null;
      for (var i = 0; i < list.length; i++) { if (list[i].left >= 0) { next = list[i]; break; } }
      var nEl = host.querySelector('#pf-pl-next'), cEl = host.querySelector('#pf-pl-cap');
      if (next) {
        nEl.textContent = (next.s.n || (ar ? 'مادة بدون اسم' : 'Untitled')) + ' · ' + leftLabel(next.left, ar);
        cEl.textContent = ar ? 'أقرب امتحان' : 'Next exam';
      } else if (list.length) {
        nEl.textContent = ar ? 'كل الامتحانات عدّت' : 'All exams are done';
        cEl.textContent = ar ? 'حدّث التواريخ' : 'Update the dates';
      } else {
        nEl.textContent = ar ? 'لسه مفيش مواد' : 'No subjects yet';
        cEl.textContent = ar ? 'ضيف أول مادة' : 'Add your first subject';
      }
      var dn = 0, tt = 0;
      state.subs.forEach(function (s) { dn += doneCount(s); tt += topics(s); });
      host.querySelector('#pf-pl-fill').style.width = (tt ? Math.round(dn / tt * 100) : 0) + '%';
      host.querySelector('#pf-pl-total').textContent = dn + '/' + tt;
    }

    function tasks() {
      var out = [], any = false;
      sorted().forEach(function (x) {
        var t = topics(x.s); if (!t) return;
        var list = todayTopics(x.s);
        if (!list.length) return;
        any = true;
        var label = list.length === 1 ? (ar ? 'فصل ' : 'Topic ') + list[0] : (ar ? 'فصول ' : 'Topics ') + list.join('، ');
        out.push('<div class="pf-pl-task" data-i="' + x.i + '"><div class="pf-pl-task-b"><b>' + esc(x.s.n || (ar ? 'مادة بدون اسم' : 'Untitled')) + '</b>' +
          '<span>' + esc(label) + '</span></div>' +
          '<button type="button" class="pf-pl-done" data-i="' + x.i + '">' + svg.check + '<span>' + (ar ? 'خلصت' : 'Done') + '</span></button></div>');
      });
      tasksEl.innerHTML = any ? out.join('') : '<p class="pf-pl-empty">' + (ar ? 'ضيف مادة وتاريخ امتحانها، وهتلاقي هنا فصول النهاردة.' : 'Add a subject with its exam date and today\'s topics will show up here.') + '</p>';
    }

    function paint() {
      rowsEl.innerHTML = state.subs.map(function (s, i) { return rowHTML(s, i, ar); }).join('');
      summary(); tasks(); save();
    }
    function refresh() { summary(); tasks(); save(); }

    rowsEl.addEventListener('input', function (e) {
      var row = e.target.closest('.pf-pl-row'); if (!row) return;
      var s = state.subs[+row.dataset.i]; if (!s) return;
      if (e.target.classList.contains('pf-pl-n')) s.n = e.target.value;
      else if (e.target.classList.contains('pf-pl-d')) s.d = e.target.value;
      else if (e.target.classList.contains('pf-pl-t')) { s.t = e.target.value; s.done = {}; }
      else return;
      var t = topics(s), dn = doneCount(s);
      row.querySelector('.pf-pl-prog').textContent = dn + '/' + t;
      row.querySelector('.pf-pl-bar i').style.width = (t ? Math.round(dn / t * 100) : 0) + '%';
      var chip = row.querySelector('.pf-pl-chip'), left = daysLeft(s);
      chip.textContent = leftLabel(left, ar);
      chip.className = 'pf-pl-chip' + (left != null && left < 0 ? ' pf-pl-chip-past' : left === 0 ? ' pf-pl-chip-now' : '');
      refresh();
    });
    rowsEl.addEventListener('click', function (e) {
      var rm = e.target.closest('.pf-pl-rm'); if (!rm) return;
      var row = rm.closest('.pf-pl-row');
      state.subs.splice(+row.dataset.i, 1);
      if (!state.subs.length) state.subs.push({ n: '', d: '', t: 6, done: {} });
      paint();
    });
    tasksEl.addEventListener('click', function (e) {
      var b = e.target.closest('.pf-pl-done'); if (!b) return;
      var i = +b.dataset.i, s = state.subs[i]; if (!s) return;
      todayTopics(s).forEach(function (n) { s.done[n] = true; });
      paint();
    });
    host.querySelector('#pf-pl-add').addEventListener('click', function () {
      state.subs.push({ n: '', d: '', t: 6, done: {} });
      paint();
      var names = rowsEl.querySelectorAll('.pf-pl-n');
      var last = names[names.length - 1]; if (last) last.focus();
    });
    host.querySelector('#pf-pl-reset').addEventListener('click', function () {
      state = blank(); paint();
    });
    paint();
  }
  window.pfPlan = { mount: mount };
})();
