/* النهاردة: بنود خطة المذاكرة النهاردة + مؤقت مربوط بكل بند. كله على الجهاز. */
(function () {
  'use strict';
  var PKEY = 'pf-plan-v1', TKEY = 'pf-timer-v1';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var svg = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.8l-10-6.5A1 1 0 0 0 8 5.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="7" y="5" width="3.6" height="14" rx="1.3"/><rect x="13.4" y="5" width="3.6" height="14" rx="1.3"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };
  var DAY = 86400000;

  function read(key) { try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
  function write(key, o) { try { localStorage.setItem(key, JSON.stringify(o)); } catch (e) { } }
  function dkey(d) { var x = d || new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }

  function plan() {
    var o = read(PKEY);
    if (!o || !o.subs || !o.subs.length) return null;
    o.subs.forEach(function (s) { if (!s.done || typeof s.done !== 'object') s.done = {}; });
    return o;
  }
  function topics(s) { var t = parseInt(s.t, 10); return isFinite(t) && t > 0 ? Math.min(60, t) : 0; }
  function leftDays(s) {
    if (!s.d || !/^\d{4}-\d{2}-\d{2}$/.test(s.d)) return null;
    var p = s.d.split('-'), ex = new Date(+p[0], +p[1] - 1, +p[2]);
    if (!isFinite(ex.getTime())) return null;
    var t = new Date(); var mid = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    return Math.round((ex.getTime() - mid.getTime()) / DAY);
  }
  function todayTopics(s) {
    var t = topics(s), left = leftDays(s), rem = [];
    for (var i = 1; i <= t; i++) { if (!s.done[i]) rem.push(i); }
    if (!rem.length || left == null || left < 0) return [];
    var days = Math.max(1, left + 1);
    var n = Math.max(1, Math.ceil(rem.length / days));
    return rem.slice(0, n);
  }
  function items(p) {
    var out = [];
    p.subs.forEach(function (s, si) {
      var list = todayTopics(s);
      if (list.length) out.push({ si: si, n: s.n || '', list: list });
    });
    return out;
  }
  function markDone(p, si, n, list) {
    var s = p.subs[si];
    if (!s || (n && s.n && s.n !== n)) {
      for (var i = 0; i < p.subs.length; i++) { if (p.subs[i].n === n) { s = p.subs[i]; break; } }
    }
    if (!s) return false;
    list.forEach(function (k) { s.done[k] = true; });
    return true;
  }

  function mount(host, ar) {
    var tick = null;
    /* كارت الجلسة الشغالة لازم يبان كامل فوق شريط التنقّل الثابت */
    function focusLive() {
      try {
        var el = host.querySelector('.pf-td-live');
        if (!el) return;
        var nav = document.querySelector('.pf-nav');
        var navH = nav ? Math.round(nav.getBoundingClientRect().height) : 0;
        var r = el.getBoundingClientRect();
        var safeBottom = window.innerHeight - navH - 16;
        if (r.bottom <= safeBottom && r.top >= 8) return;
        var target = window.scrollY + r.top - Math.max(12, (window.innerHeight - navH - r.height) / 2);
        window.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
      } catch (e) { }
    }
    function T() { return read(TKEY) || { focus: 25, brk: 5, mode: 'focus', running: false, endAt: 0, left: 25 * 60000, log: {}, sess: {} }; }
    function saveT(o) { write(TKEY, o); }
    function mmss(ms) { var t = Math.max(0, Math.round(ms / 1000)); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); }

    host.innerHTML = '<div class="pf-td">' +
      '<div class="pf-td-sum"><span class="pf-td-cap">' + (ar ? 'خطة النهاردة' : "Today's plan") + '</span>' +
      '<b id="pf-td-count" dir="ltr">0/0</b>' +
      '<div class="pf-td-bar"><i id="pf-td-fill" style="width:0%"></i></div>' +
      '<span class="pf-td-hint" id="pf-td-hint"></span></div>' +
      '<div id="pf-td-empty"></div>' +
      '<div id="pf-td-active"></div>' +
      '<div class="pf-td-list" id="pf-td-list"></div>' +
      '<div class="pf-td-stats"><div class="pf-td-stat"><b id="pf-td-min">0</b><span>' + (ar ? 'دقيقة النهاردة' : 'minutes today') + '</span></div>' +
      '<div class="pf-td-stat"><b id="pf-td-ses">0</b><span>' + (ar ? 'جلسة خلصتها' : 'sessions done') + '</span></div></div>' +
      '<p class="pf-td-note">' + (ar ? 'البنود جاية من خطة المذاكرة، والجلسة اللي بتخلصها هنا بتعلّم البند لوحده. كل حاجة على جهازك.' : 'Items come from your study plan, and finishing a session here ticks the item off. Everything stays on your device.') + '</p>' +
      '</div>';

    var listEl = host.querySelector('#pf-td-list'), activeEl = host.querySelector('#pf-td-active');

    function paint() {
      var p = plan(), t = T(), its = p ? items(p) : [];
      var doneToday = 0, totalToday = 0;
      its.forEach(function (it) { totalToday += it.list.length; });
      var today = dkey();
      var mins = (t.log && t.log[today]) || 0, ses = (t.sess && t.sess[today]) || 0;
      host.querySelector('#pf-td-min').textContent = mins;
      host.querySelector('#pf-td-ses').textContent = ses;
      /* التقدم = بنود اتعلمت من بداية اليوم مقارنة ببنود النهاردة + اللي خلص */
      var doneCount = (t.doneToday && t.doneToday[today]) || 0;
      var totalShown = totalToday + doneCount;
      host.querySelector('#pf-td-count').textContent = doneCount + '/' + Math.max(totalShown, doneCount);
      host.querySelector('#pf-td-fill').style.width = (totalShown ? Math.round(doneCount / totalShown * 100) : 0) + '%';
      host.querySelector('#pf-td-hint').textContent = !p ? (ar ? 'لسه مفيش خطة — ضيف موادك في خطة المذاكرة' : 'No plan yet - add your subjects in the study planner')
        : (!its.length ? (ar ? 'خلصت بنود النهاردة كلها' : "All of today's items are done") : (ar ? its.length + ' بند مستني النهاردة' : its.length + ' items for today'));

      activeEl.innerHTML = '';
      var active = t.task && t.task.list && t.task.list.length ? t.task : null;
      if (active) {
        var left = t.running ? Math.max(0, t.endAt - Date.now()) : (t.left || 0);
        activeEl.innerHTML = '<div class="pf-td-live"><div class="pf-td-live-top"><span>' + (ar ? 'بتذاكر' : 'Studying') + '</span><b>' + esc(active.n || (ar ? 'مادة' : 'Subject')) + '</b>' +
          '<i>' + (ar ? 'فصول ' : 'topics ') + active.list.join('، ') + '</i></div>' +
          '<div class="pf-td-clock" dir="ltr">' + mmss(left) + '</div>' +
          '<div class="pf-td-live-acts"><button type="button" class="pf-td-btn pf-td-primary" id="pf-td-toggle">' + (t.running ? svg.pause + '<span>' + (ar ? 'وقفة' : 'Pause') + '</span>' : svg.play + '<span>' + (ar ? 'كمّل' : 'Resume') + '</span>') + '</button>' +
          '<button type="button" class="pf-td-btn pf-td-ghost" id="pf-td-stop">' + svg.x + '<span>' + (ar ? 'إلغاء' : 'Cancel') + '</span></button></div></div>';
        host.querySelector('#pf-td-toggle').addEventListener('click', function () {
          var s = T();
          if (!s.task) return;
          if (s.running) { s.left = Math.max(0, s.endAt - Date.now()); s.running = false; s.endAt = 0; }
          else { if (!s.left || s.left <= 0) s.left = (s.focus || 25) * 60000; s.endAt = Date.now() + s.left; s.running = true; startLoop(); }
          saveT(s); paint();
        });
        host.querySelector('#pf-td-stop').addEventListener('click', function () {
          var s = T(); s.running = false; s.endAt = 0; s.task = null; s.left = (s.focus || 25) * 60000; s.mode = 'focus';
          saveT(s); stopLoop(); paint();
        });
      }

      /* الحالات الفاضية: مفيش خطة، خطة قديمة، أو خلصت النهاردة */
      var emptyEl = host.querySelector('#pf-td-empty');
      var futureSub = false, pastSub = false, withTopics = 0;
      if (p) {
        p.subs.forEach(function (sb) {
          if (topics(sb) > 0) withTopics++;
          var l = leftDays(sb);
          if (l != null && l >= 0) futureSub = true;
          if (l != null && l < 0) pastSub = true;
        });
      }
      var empty = '';
      if (!p || !withTopics) {
        empty = '<div class="pf-td-empty-card"><b>' + (ar ? 'لسه مفيش خطة' : 'No plan yet') + '</b>' +
          '<p>' + (ar ? 'اعمل خطتك في 30 ثانية: اكتب اسم كل مادة وتاريخ امتحانها وعدد الفصول، والخطة هتتقسم على الأيام لوحدها.' : 'Set your plan up in 30 seconds: add each subject with its exam date and topic count, and the plan spreads itself over the days.') + '</p>' +
          '<a class="pf-td-cta" href="#/plan">' + (ar ? 'اعمل خطتك في 30 ثانية' : 'Build your plan in 30 seconds') + '</a>' +
          '<ol class="pf-td-steps"><li>' + (ar ? 'المادة وتاريخ امتحانها' : 'Subject and exam date') + '</li><li>' + (ar ? 'عدد الفصول' : 'Topic count') + '</li><li>' + (ar ? 'ابدأ جلسة من هنا' : 'Start a session here') + '</li></ol></div>';
      } else if (!its.length && !futureSub && pastSub) {
        empty = '<div class="pf-td-empty-card"><b>' + (ar ? 'خطتك قديمة' : 'Your plan is out of date') + '</b>' +
          '<p>' + (ar ? 'كل الامتحانات اللي في خططتك عدّت. حدّث التواريخ أو ضيف مواد الفصل الجديد عشان الشاشة ترجع تشتغل.' : 'Every exam in your plan has passed. Update the dates or add the new term\'s subjects and this screen comes back to life.') + '</p>' +
          '<a class="pf-td-cta" href="#/plan">' + (ar ? 'حدّث التواريخ' : 'Update the dates') + '</a></div>';
      } else if (!its.length) {
        empty = '<div class="pf-td-empty-card pf-td-empty-ok"><b>' + (ar ? 'خلصت بنود النهاردة كلها' : "All of today's items are done") + '</b>' +
          '<p>' + (ar ? 'شغل النهاردة خلص. لو عايز تكمل، افتح المؤقت وخد جلسة زيادة، أو راجع اللي خلصته.' : 'Today is done. Want more? Open the timer for an extra session, or review what you finished.') + '</p>' +
          '<a class="pf-td-cta pf-td-cta-soft" href="#/timer">' + (ar ? 'جلسة زيادة' : 'One more session') + '</a></div>';
      }
      emptyEl.innerHTML = empty;
      var sumEl = host.querySelector('.pf-td-sum');
      if (sumEl) sumEl.style.display = empty ? 'none' : '';

      listEl.innerHTML = its.length ? its.map(function (it) {
        var lab = it.list.length === 1 ? (ar ? 'فصل ' : 'topic ') + it.list[0] : (ar ? 'فصول ' : 'topics ') + it.list.join('، ');
        return '<div class="pf-td-item" data-si="' + it.si + '"><div class="pf-td-item-b"><b>' + esc(it.n || (ar ? 'مادة بدون اسم' : 'Untitled')) + '</b><span>' + esc(lab) + '</span></div>' +
          '<button type="button" class="pf-td-btn pf-td-start" data-si="' + it.si + '">' + svg.play + '<span>' + (ar ? 'ابدأ' : 'Start') + '</span></button>' +
          '<button type="button" class="pf-td-tick" data-si="' + it.si + '" aria-label="' + (ar ? 'علّم كخلصت' : 'Mark done') + '">' + svg.check + '</button></div>';
      }).join('') : '<p class="pf-td-empty">' + (ar ? (p ? 'مفيش بنود النهاردة — راجع خطة المذاكرة.' : 'لسه مفيش خطة. افتح «خطة المذاكرة» وضيف موادك.') : (p ? 'Nothing for today - check your plan.' : 'No plan yet. Open the study planner and add your subjects.')) + '</p>';
      if (empty && !its.length) listEl.innerHTML = '';
    }

    function complete() {
      var s = T(), p = plan(), k = dkey();
      if (s.task && p) {
        if (markDone(p, s.task.si, s.task.n, s.task.list)) write(PKEY, p);
        s.doneToday = s.doneToday || {};
        s.doneToday[k] = (s.doneToday[k] || 0) + s.task.list.length;
      }
      s.log = s.log || {}; s.sess = s.sess || {};
      s.log[k] = (s.log[k] || 0) + (s.focus || 25);
      s.sess[k] = (s.sess[k] || 0) + 1;
      s.task = null; s.running = false; s.endAt = 0; s.mode = 'break'; s.left = (s.brk || 5) * 60000;
      saveT(s); stopLoop(); paint();
    }

    function loop() {
      if (!document.getElementById('pf-td-count')) { stopLoop(); return; }
      var s = T();
      if (!s.running || !s.task) { if (s.task && !s.running) return; stopLoop(); return; }
      var left = s.endAt - Date.now();
      if (left <= 0) { complete(); return; }
      var clock = host.querySelector('.pf-td-clock');
      if (clock) clock.textContent = mmss(left);
    }
    function startLoop() { if (!tick) tick = setInterval(loop, 500); }
    function stopLoop() { if (tick) { clearInterval(tick); tick = null; } }

    listEl.addEventListener('click', function (e) {
      var st = e.target.closest('.pf-td-start');
      var tk = e.target.closest('.pf-td-tick');
      if (st) {
        var si = +st.dataset.si, p = plan(); if (!p || !p.subs[si]) return;
        var list = todayTopics(p.subs[si]);
        var s = T();
        s.mode = 'focus'; s.focus = s.focus || 25; s.running = true;
        s.left = s.focus * 60000; s.endAt = Date.now() + s.left;
        s.task = { si: si, n: p.subs[si].n || '', list: list };
        saveT(s); startLoop(); paint();
        focusLive();
        return;
      }
      if (tk) {
        var si2 = +tk.dataset.si, p2 = plan(); if (!p2 || !p2.subs[si2]) return;
        var l2 = todayTopics(p2.subs[si2]);
        if (markDone(p2, si2, p2.subs[si2].n || '', l2)) {
          write(PKEY, p2);
          var s2 = T(); s2.doneToday = s2.doneToday || {};
          s2.doneToday[dkey()] = (s2.doneToday[dkey()] || 0) + l2.length;
          saveT(s2); paint();
        }
      }
    });

    /* استكمال جلسة كانت شغالة (حتى لو خلصت وهو بره) */
    var cur = T();
    if (cur.task && cur.running && cur.endAt && Date.now() >= cur.endAt) { complete(); }
    else { paint(); if (cur.task && cur.running) { startLoop(); focusLive(); } }
    window.pfTodayStop = stopLoop;
  }
  window.pfToday = { mount: mount };
})();
