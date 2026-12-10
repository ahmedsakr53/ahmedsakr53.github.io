/* حاسبة النجاح: كم محتاج في الباقي عشان توصل للدرجة اللي عايزها. كل الحساب على الجهاز. */
(function () {
  'use strict';
  var KEY = 'pf-target-v1';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var svg = {
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>'
  };

  var state = null;
  function blank() { return { total: 100, earned: '', maxSoFar: '', target: 70 }; }
  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { var o = JSON.parse(raw); if (o && typeof o === 'object') return { total: o.total, earned: o.earned, maxSoFar: o.maxSoFar, target: o.target }; } } catch (e) { }
    return blank();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { } }
  function num(v) { var n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; }
  function fmt(n, d) { return (Math.round(n * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  /* الحساب: المتبقي = الكلية - اللي اتصحح. المطلوب = (الهدف - اللي معاك) / المتبقي */
  function calc() {
    var total = num(state.total), earned = num(state.earned), maxSo = num(state.maxSoFar), target = num(state.target);
    if (total == null || total <= 0) return { ok: false, why: 'total' };
    if (earned == null) earned = 0;
    if (maxSo == null) maxSo = 0;
    if (target == null) target = 0;
    total = clamp(total, 1, 2000); earned = clamp(earned, 0, total); maxSo = clamp(maxSo, 0, total); target = clamp(target, 0, 100);
    var left = total - maxSo;
    var needPts = target / 100 * total - earned;
    var out = { ok: true, total: total, earned: earned, maxSo: maxSo, target: target, left: left, needPts: needPts, pct: earned / total * 100 };
    if (left <= 0) { out.done = true; return out; }
    out.need = needPts / left * 100;
    return out;
  }

  function fieldHTML(id, label, hint, val, ar) {
    return '<label class="pf-tg-f"><span class="pf-tg-l">' + esc(label) + '</span>' +
      '<input class="pf-tg-i" id="' + id + '" type="number" inputmode="decimal" step="0.5" min="0" dir="ltr" value="' + esc(val) + '" aria-label="' + esc(label) + '">' +
      (hint ? '<span class="pf-tg-h">' + esc(hint) + '</span>' : '') + '</label>';
  }

  function mount(host, ar) {
    state = load();
    host.innerHTML = '<div class="pf-tg">' +
      '<div class="pf-tg-sum"><span class="pf-tg-cap">' + (ar ? 'محتاج في الباقي' : 'You need in the rest') + '</span>' +
      '<div class="pf-tg-big"><b id="pf-tg-need">—</b><i>%</i></div>' +
      '<span class="pf-tg-verd" id="pf-tg-verd"></span>' +
      '<div class="pf-tg-bar"><i id="pf-tg-fill" style="width:0%"></i></div>' +
      '<span class="pf-tg-meta" id="pf-tg-meta" dir="ltr"></span></div>' +
      '<div class="pf-tg-form">' +
      fieldHTML('pf-tg-total', ar ? 'الدرجة الكلية للمادة' : 'Total marks', ar ? 'مثلاً 100' : 'e.g. 100', state.total, ar) +
      fieldHTML('pf-tg-earned', ar ? 'الدرجة اللي جبتها' : 'Marks you have', ar ? 'مثلاً 22' : 'e.g. 22', state.earned, ar) +
      fieldHTML('pf-tg-max', ar ? 'الدرجة الكاملة للي اتصحح' : 'Marks graded so far', ar ? 'مثلاً 30' : 'e.g. 30', state.maxSoFar, ar) +
      fieldHTML('pf-tg-target', ar ? 'الدرجة اللي عايزها %' : 'Target %', ar ? 'مثلاً 70' : 'e.g. 70', state.target, ar) +
      '</div>' +
      '<div class="pf-tg-table"><h3>' + (ar ? 'لو جبت في الباقي' : 'If you score in the rest') + '</h3><div id="pf-tg-rows"></div></div>' +
      '<div class="pf-tg-acts"><button type="button" class="pf-tg-btn" id="pf-tg-reset">' + svg.reset + '<span>' + (ar ? 'تصفير' : 'Reset') + '</span></button></div>' +
      '<p class="pf-tg-note">' + (ar ? 'الدرجة الكلية هي درجة المادة كاملة، و«اتصحح» هي الدرجة الكاملة لأي حاجة اتقيّمت لحد دلوقتي. كل الحساب على جهازك.' : 'Total is the full mark of the course, and "graded" is the maximum for whatever has been marked so far. Everything is calculated on your device.') + '</p>' +
      '</div>';

    function paint() {
      var r = calc();
      var needEl = host.querySelector('#pf-tg-need'), verd = host.querySelector('#pf-tg-verd'),
        fill = host.querySelector('#pf-tg-fill'), meta = host.querySelector('#pf-tg-meta'), rows = host.querySelector('#pf-tg-rows');
      if (!r.ok) {
        needEl.textContent = '—'; verd.textContent = ar ? 'اكتب الدرجة الكلية الأول' : 'Enter the total first'; verd.className = 'pf-tg-verd';
        fill.style.width = '0%'; meta.textContent = ''; rows.innerHTML = ''; save(); return;
      }
      fill.style.width = clamp(r.pct, 0, 100) + '%';
      meta.textContent = fmt(r.earned, 1) + ' / ' + fmt(r.total, 1) + (ar ? ' · فاضل ' : ' · left ') + fmt(r.left, 1);
      if (r.done) {
        needEl.textContent = fmt(r.pct, 1);
        verd.textContent = ar ? 'المادة خلصت — دي درجتك النهائية' : 'Course finished - that is your final score';
        verd.className = 'pf-tg-verd pf-tg-verd-ok';
        rows.innerHTML = '';
        save(); return;
      }
      var need = r.need;
      needEl.textContent = need < 0 ? '0' : fmt(need, 1);
      if (need <= 0) { verd.textContent = ar ? 'وصلت للهدف خلاص' : 'Target already secured'; verd.className = 'pf-tg-verd pf-tg-verd-ok'; }
      else if (need <= 100) { verd.textContent = ar ? 'ممكن توصلها' : 'Within reach'; verd.className = 'pf-tg-verd pf-tg-verd-ok'; }
      else { verd.textContent = ar ? 'الهدف أعلى من الباقي' : 'Out of reach'; verd.className = 'pf-tg-verd pf-tg-verd-bad'; }
      var out = [];
      [50, 60, 70, 80, 90, 100].forEach(function (p) {
        var got = r.earned + p / 100 * r.left;
        var pct = got / r.total * 100;
        out.push('<div class="pf-tg-row' + (Math.abs(p - Math.round(clamp(need, 0, 100))) < 5 ? ' pf-tg-row-hi' : '') + '"><span dir="ltr">' + p + '%</span><b dir="ltr">' + fmt(pct, 1) + '%</b></div>');
      });
      rows.innerHTML = out.join('');
      save();
    }

    host.querySelector('.pf-tg-form').addEventListener('input', function (e) {
      var id = e.target.id;
      if (id === 'pf-tg-total') state.total = e.target.value;
      else if (id === 'pf-tg-earned') state.earned = e.target.value;
      else if (id === 'pf-tg-max') state.maxSoFar = e.target.value;
      else if (id === 'pf-tg-target') state.target = e.target.value;
      else return;
      paint();
    });
    host.querySelector('#pf-tg-reset').addEventListener('click', function () {
      state = blank();
      host.querySelector('#pf-tg-total').value = state.total;
      host.querySelector('#pf-tg-earned').value = '';
      host.querySelector('#pf-tg-max').value = '';
      host.querySelector('#pf-tg-target').value = state.target;
      paint();
    });
    paint();
  }
  window.pfTarget = { mount: mount };
})();
