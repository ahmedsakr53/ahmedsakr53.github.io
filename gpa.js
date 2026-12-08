/* حاسبة المعدل: حساب المعدل الفصلي والتراكمي بالكامل على جهاز المستخدم. Lazy loaded, nothing leaves the device. */
(function () {
  'use strict';
  var KEY = 'pf-gpa-v1';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var svg = {
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M15 5.5A2.5 2.5 0 0 0 12.5 3H6.5A2.5 2.5 0 0 0 4 5.5v6A2.5 2.5 0 0 0 6.5 14"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>'
  };
  /* نسبة مئوية -> تقدير -> نقاط من 4 */
  var SCALE = [
    [95, 'A+', 4.0], [90, 'A', 4.0], [85, 'A-', 3.7], [80, 'B+', 3.3], [75, 'B', 3.0],
    [70, 'B-', 2.7], [65, 'C+', 2.3], [60, 'C', 2.0], [55, 'C-', 1.7], [50, 'D', 1.0], [0, 'F', 0]
  ];
  function band(p) { for (var i = 0; i < SCALE.length; i++) { if (p >= SCALE[i][0]) return SCALE[i]; } return SCALE[SCALE.length - 1]; }
  function num(v) { var n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; }
  function fmt(n, d) { return (Math.round(n * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d); }

  var state = null;
  function blank() { return { sems: [{ n: 'الفصل الأول', c: [{ n: '', h: 3, g: '' }] }] }; }
  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { var o = JSON.parse(raw); if (o && o.sems && o.sems.length) return o; } } catch (e) { }
    return blank();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { } }

  function totals() {
    var hrs = 0, pts = 0, pct = 0, cnt = 0;
    state.sems.forEach(function (s) {
      s.c.forEach(function (c) {
        var g = num(c.g), h = num(c.h);
        if (g == null || h == null || h <= 0) return;
        g = Math.max(0, Math.min(100, g));
        hrs += h; pts += band(g)[2] * h; pct += g * h; cnt++;
      });
    });
    return { hrs: hrs, gpa: hrs ? pts / hrs : 0, pct: hrs ? pct / hrs : 0, cnt: cnt };
  }
  function semTotals(s) {
    var hrs = 0, pts = 0, pct = 0;
    s.c.forEach(function (c) {
      var g = num(c.g), h = num(c.h);
      if (g == null || h == null || h <= 0) return;
      g = Math.max(0, Math.min(100, g));
      hrs += h; pts += band(g)[2] * h; pct += g * h;
    });
    return { hrs: hrs, gpa: hrs ? pts / hrs : 0, pct: hrs ? pct / hrs : 0 };
  }

  function rowHTML(c, ar) {
    return '<div class="pf-gpa-row">' +
      '<input class="pf-gpa-n" type="text" placeholder="' + (ar ? 'اسم المادة' : 'Course') + '" value="' + esc(c.n) + '" aria-label="' + (ar ? 'اسم المادة' : 'Course name') + '">' +
      '<input class="pf-gpa-g" type="number" inputmode="decimal" min="0" max="100" step="0.5" dir="ltr" placeholder="' + (ar ? 'الدرجة' : 'Grade') + '" value="' + esc(c.g) + '" aria-label="' + (ar ? 'الدرجة من 100' : 'Grade out of 100') + '">' +
      '<input class="pf-gpa-h" type="number" inputmode="numeric" min="1" max="12" step="1" dir="ltr" value="' + esc(c.h) + '" aria-label="' + (ar ? 'عدد الساعات' : 'Credit hours') + '">' +
      '<button type="button" class="pf-gpa-rm" aria-label="' + (ar ? 'حذف المادة' : 'Remove course') + '">' + svg.x + '</button>' +
      '</div>';
  }
  function semHTML(s, i, ar) {
    var t = semTotals(s);
    return '<section class="pf-gpa-sem" data-i="' + i + '">' +
      '<header class="pf-gpa-head"><input class="pf-gpa-sname" type="text" value="' + esc(s.n) + '" aria-label="' + (ar ? 'اسم الفصل' : 'Term name') + '">' +
      '<button type="button" class="pf-gpa-sdel" aria-label="' + (ar ? 'حذف الفصل' : 'Remove term') + '">' + svg.x + '</button></header>' +
      '<div class="pf-gpa-rows">' + s.c.map(function (c) { return rowHTML(c, ar); }).join('') + '</div>' +
      '<footer class="pf-gpa-foot"><button type="button" class="pf-gpa-addc">' + svg.plus + '<span>' + (ar ? 'مادة' : 'Course') + '</span></button>' +
      '<span class="pf-gpa-semres" dir="ltr">' + (t.hrs ? fmt(t.gpa, 2) + ' / 4 · ' + fmt(t.pct, 1) + '%' : (ar ? 'لسه مفيش درجات' : 'No grades yet')) + '</span></footer>' +
      '</section>';
  }

  function mount(host, ar) {
    state = load();
    host.innerHTML = '<div class="pf-gpa">' +
      '<div class="pf-gpa-sum"><div class="pf-gpa-big"><b id="pf-gpa-cum">0.00</b><i>/ 4</i></div>' +
      '<div class="pf-gpa-meta"><span id="pf-gpa-pct">0%</span><span id="pf-gpa-hrs">0</span></div>' +
      '<p class="pf-gpa-cap">' + (ar ? 'المعدل التراكمي · النسبة المرجحة · الساعات' : 'Cumulative GPA · weighted % · hours') + '</p></div>' +
      '<div id="pf-gpa-sems"></div>' +
      '<div class="pf-gpa-acts"><button type="button" class="pf-gpa-btn pf-gpa-primary" id="pf-gpa-addsem">' + svg.plus + '<span>' + (ar ? 'فصل جديد' : 'New term') + '</span></button>' +
      '<button type="button" class="pf-gpa-btn" id="pf-gpa-copy">' + svg.copy + '<span>' + (ar ? 'انسخ النتيجة' : 'Copy result') + '</span></button>' +
      '<button type="button" class="pf-gpa-btn pf-gpa-ghost" id="pf-gpa-reset">' + svg.reset + '<span>' + (ar ? 'تصفير' : 'Reset') + '</span></button></div>' +
      '<p class="pf-gpa-note">' + (ar ? 'الدرجة من 100 وعدد الساعات لكل مادة. كل الحساب على جهازك، ومفيش أي بيانات بتترفع.' : 'Grade out of 100 and credit hours per course. Everything is calculated on your device; nothing is uploaded.') + '</p>' +
      '</div>';
    var sems = host.querySelector('#pf-gpa-sems');
    function paint() {
      sems.innerHTML = state.sems.map(function (s, i) { return semHTML(s, i, ar); }).join('');
      var t = totals();
      host.querySelector('#pf-gpa-cum').textContent = fmt(t.gpa, 2);
      host.querySelector('#pf-gpa-pct').textContent = fmt(t.pct, 1) + '%';
      host.querySelector('#pf-gpa-hrs').textContent = fmt(t.hrs, 0) + (ar ? ' ساعة' : ' h');
      save();
    }
    sems.addEventListener('input', function (e) {
      var row = e.target.closest('.pf-gpa-row'), sec = e.target.closest('.pf-gpa-sem');
      if (sec && e.target.classList.contains('pf-gpa-sname')) { state.sems[+sec.dataset.i].n = e.target.value; save(); return; }
      if (!row || !sec) return;
      var i = +sec.dataset.i, idx = Array.prototype.indexOf.call(sec.querySelectorAll('.pf-gpa-row'), row), c = state.sems[i].c[idx];
      if (!c) return;
      if (e.target.classList.contains('pf-gpa-n')) c.n = e.target.value;
      if (e.target.classList.contains('pf-gpa-g')) c.g = e.target.value;
      if (e.target.classList.contains('pf-gpa-h')) c.h = e.target.value;
      var t = totals();
      host.querySelector('#pf-gpa-cum').textContent = fmt(t.gpa, 2);
      host.querySelector('#pf-gpa-pct').textContent = fmt(t.pct, 1) + '%';
      host.querySelector('#pf-gpa-hrs').textContent = fmt(t.hrs, 0) + (ar ? ' ساعة' : ' h');
      var st = semTotals(state.sems[i]);
      var res = sec.querySelector('.pf-gpa-semres');
      if (res) res.textContent = st.hrs ? fmt(st.gpa, 2) + ' / 4 · ' + fmt(st.pct, 1) + '%' : (ar ? 'لسه مفيش درجات' : 'No grades yet');
      save();
    });
    sems.addEventListener('click', function (e) {
      var sec = e.target.closest('.pf-gpa-sem'); if (!sec) return;
      var i = +sec.dataset.i;
      if (e.target.closest('.pf-gpa-addc')) { state.sems[i].c.push({ n: '', h: 3, g: '' }); paint(); var rows = sems.querySelectorAll('.pf-gpa-sem')[i].querySelectorAll('.pf-gpa-n'); var last = rows[rows.length - 1]; if (last) last.focus(); return; }
      if (e.target.closest('.pf-gpa-sdel')) { if (state.sems.length > 1) { state.sems.splice(i, 1); paint(); } return; }
      var rm = e.target.closest('.pf-gpa-rm');
      if (rm) {
        var row = rm.closest('.pf-gpa-row'), idx = Array.prototype.indexOf.call(sec.querySelectorAll('.pf-gpa-row'), row);
        if (state.sems[i].c.length > 1) { state.sems[i].c.splice(idx, 1); paint(); } else { state.sems[i].c[0] = { n: '', h: 3, g: '' }; paint(); }
      }
    });
    host.querySelector('#pf-gpa-addsem').addEventListener('click', function () {
      state.sems.push({ n: (ar ? 'فصل ' : 'Term ') + (state.sems.length + 1), c: [{ n: '', h: 3, g: '' }] });
      paint();
    });
    host.querySelector('#pf-gpa-reset').addEventListener('click', function () {
      state = blank(); paint();
    });
    host.querySelector('#pf-gpa-copy').addEventListener('click', function () {
      var t = totals();
      var lines = [(ar ? 'معدلي من عالم صقر: ' : 'My GPA from Sakr World: ') + fmt(t.gpa, 2) + '/4 · ' + fmt(t.pct, 1) + '% · ' + fmt(t.hrs, 0) + (ar ? ' ساعة' : ' h')];
      state.sems.forEach(function (s) { var st = semTotals(s); if (st.hrs) lines.push('• ' + s.n + ': ' + fmt(st.gpa, 2) + '/4 (' + fmt(st.pct, 1) + '%)'); });
      var text = lines.join('\n');
      var btn = host.querySelector('#pf-gpa-copy');
      var done = function () { var o = btn.querySelector('span').textContent; btn.querySelector('span').textContent = ar ? 'اتنسخ' : 'Copied'; setTimeout(function () { btn.querySelector('span').textContent = o; }, 1400); };
      var fb = function () { var ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { } document.body.removeChild(ta); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fb); else fb();
    });
    paint();
  }
  window.pfGpa = { mount: mount };
})();
