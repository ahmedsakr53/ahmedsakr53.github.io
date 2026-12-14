/* كروت المراجعة: كروت سؤال وإجابة، واللي مش عارفه بيرجعلك تاني في نفس الجلسة. كل حاجة على الجهاز. */
(function () {
  'use strict';
  var KEY = 'pf-cards-v1';
  var MAXD = 40, MAXC = 400, MAXL = 400;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var svg = {
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M8 5.5v13l11-6.5z"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>'
  };

  var state = null, ar0 = true, host0 = null;
  var view = { mode: 'list', deck: '' };
  var sess = null, flash = '';

  function uid() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && Array.isArray(o.decks)) {
          o.decks.forEach(function (d) {
            if (!Array.isArray(d.cards)) d.cards = [];
            d.cards.forEach(function (c) { c.box = c.box | 0; if (c.box < 0 || c.box > 3) c.box = 0; });
          });
          return { decks: o.decks };
        }
      }
    } catch (e) { }
    return { decks: [] };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { } }
  function deck(id) { for (var i = 0; i < state.decks.length; i++) { if (state.decks[i].id === id) return state.decks[i]; } return null; }
  function weak(d) { var n = 0; d.cards.forEach(function (c) { if (!c.box) n++; }); return n; }

  function start(host, ar) { host0 = host; ar0 = ar; }
  function paint() {
    var ar = ar0;
    if (sess) return paintStudy();
    if (view.mode === 'deck') return paintDeck();
    paintList();
  }

  /* ===== قائمة الأقسام ===== */
  function paintList() {
    var ar = ar0, host = host0;
    var total = 0, weakAll = 0;
    state.decks.forEach(function (d) { total += d.cards.length; weakAll += weak(d); });
    var rows = state.decks.map(function (d) {
      var n = d.cards.length, w = weak(d);
      return '<div class="pf-cd-row" data-id="' + d.id + '">' +
        '<button type="button" class="pf-cd-open" data-act="open" data-id="' + d.id + '">' +
        '<b>' + esc(d.name || (ar ? 'قسم بدون اسم' : 'Untitled deck')) + '</b>' +
        '<span>' + (n ? (n + (ar ? ' كارت' : ' cards')) : (ar ? 'لسه فاضي' : 'Empty')) + (w ? ' · ' + (ar ? w + ' محتاج مراجعة' : w + ' to review') : '') + '</span>' +
        '</button>' +
        '<button type="button" class="pf-cd-go" data-act="study" data-id="' + d.id + '"' + (n ? '' : ' disabled') + ' aria-label="' + (ar ? 'ابدأ المراجعة' : 'Start review') + '">' + svg.play + '</button>' +
        '</div>';
    }).join('');

    host.innerHTML = '<div class="pf-cd">' +
      '<div class="pf-cd-sum"><b>' + (total ? (total + (ar ? ' كارت' : ' cards')) : (ar ? 'ابدأ بأول قسم' : 'Start your first deck')) + '</b>' +
      '<p class="pf-cd-cap">' + (total ? (ar ? 'محتاج مراجعة: ' + weakAll + ' كارت' : 'To review: ' + weakAll) : (ar ? 'الكروت بتفضل على جهازك' : 'Cards stay on your device')) + '</p></div>' +
      (state.decks.length ? '<div class="pf-cd-rows">' + rows + '</div>' : '') +
      '<div class="pf-cd-acts">' +
      '<button type="button" class="pf-cd-btn pf-cd-primary" data-act="newdeck">' + svg.plus + '<span>' + (ar ? 'قسم جديد' : 'New deck') + '</span></button>' +
      (state.decks.length ? '' : '<button type="button" class="pf-cd-btn pf-cd-ghost" data-act="demo">' + (ar ? 'قسم جاهز للتجربة' : 'Try a sample deck') + '</button>') +
      '</div>' +
      '</div>';
  }

  /* ===== تعديل قسم ===== */
  function paintDeck() {
    var ar = ar0, host = host0, d = deck(view.deck);
    if (!d) { view = { mode: 'list', deck: '' }; return paintList(); }
    var rows = d.cards.map(function (c, i) {
      return '<div class="pf-cd-card" data-i="' + i + '">' +
        '<div class="pf-cd-ch"><span class="pf-cd-n">' + (i + 1) + '</span>' +
        '<button type="button" class="pf-cd-rm" data-act="rmcard" data-i="' + i + '" aria-label="' + (ar ? 'حذف الكارت' : 'Delete card') + '">' + svg.x + '</button></div>' +
        '<input class="pf-cd-q" type="text" data-i="' + i + '" data-f="q" maxlength="' + MAXL + '" value="' + esc(c.q) + '" placeholder="' + (ar ? 'السؤال' : 'Question') + '" aria-label="' + (ar ? 'السؤال' : 'Question') + '">' +
        '<textarea class="pf-cd-a" rows="2" data-i="' + i + '" data-f="a" maxlength="' + MAXL + '" placeholder="' + (ar ? 'الإجابة' : 'Answer') + '" aria-label="' + (ar ? 'الإجابة' : 'Answer') + '">' + esc(c.a) + '</textarea>' +
        '</div>';
    }).join('');

    host.innerHTML = '<div class="pf-cd">' +
      '<div class="pf-cd-top"><button type="button" class="pf-cd-back" data-act="list" aria-label="' + (ar ? 'رجوع' : 'Back') + '">' + svg.back + '</button>' +
      '<input class="pf-cd-name" type="text" maxlength="60" value="' + esc(d.name) + '" placeholder="' + (ar ? 'اسم القسم (مثلاً: شبكات)' : 'Deck name') + '" aria-label="' + (ar ? 'اسم القسم' : 'Deck name') + '"></div>' +
      (d.cards.length ? '<div class="pf-cd-cards">' + rows + '</div>' : '<p class="pf-cd-empty">' + (ar ? 'لسه مفيش كروت. اكتب أول سؤال وإجابته تحت.' : 'No cards yet. Add your first question below.') + '</p>') +
      '<div class="pf-cd-add">' +
      '<input class="pf-cd-nq" type="text" maxlength="' + MAXL + '" placeholder="' + (ar ? 'سؤال جديد' : 'New question') + '" aria-label="' + (ar ? 'سؤال جديد' : 'New question') + '">' +
      '<textarea class="pf-cd-na" rows="2" maxlength="' + MAXL + '" placeholder="' + (ar ? 'الإجابة' : 'Answer') + '" aria-label="' + (ar ? 'إجابة الكارت الجديد' : 'New answer') + '"></textarea>' +
      '<button type="button" class="pf-cd-btn pf-cd-primary" data-act="addcard">' + svg.plus + '<span>' + (ar ? 'ضيف كارت' : 'Add card') + '</span></button>' +
      '</div>' +
      '<div class="pf-cd-acts">' +
      '<button type="button" class="pf-cd-btn pf-cd-primary" data-act="study" data-id="' + d.id + '"' + (d.cards.length ? '' : ' disabled') + '>' + svg.play + '<span>' + (ar ? 'ابدأ المراجعة' : 'Start review') + '</span></button>' +
      '<button type="button" class="pf-cd-btn pf-cd-ghost" data-act="rmdeck" data-id="' + d.id + '">' + (ar ? 'حذف القسم' : 'Delete deck') + '</button>' +
      '</div>' +
      (flash ? '<p class="pf-cd-flash">' + esc(flash) + '</p>' : '') +
      '</div>';
    flash = '';
  }

  /* ===== جلسة المراجعة ===== */
  function beginStudy(id) {
    var d = deck(id);
    if (!d || !d.cards.length) return;
    var q = d.cards.map(function (c) { return { id: c.id, pass: 0 }; });
    for (var i = q.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = q[i]; q[i] = q[j]; q[j] = t; }
    sess = { deck: id, queue: q, total: q.length, done: 0, known: 0, missed: 0, reveal: false };
    setLive(true);
    try { window.scrollTo(0, 0); } catch (e) { }
    view = { mode: 'deck', deck: id };
    paint();
  }
  function setLive(on) {
    try { var pg = host0 && host0.closest('.pf-page'); if (pg) pg.classList.toggle('pf-cd-live', !!on); } catch (e) { }
  }
  function cardById(d, id) { for (var i = 0; i < d.cards.length; i++) { if (d.cards[i].id === id) return d.cards[i]; } return null; }

  function paintStudy() {
    var ar = ar0, host = host0, d = deck(sess.deck);
    if (!d || !sess.queue.length) return finishStudy();
    var cur = cardById(d, sess.queue[0].id);
    if (!cur) { sess.queue.shift(); return paintStudy(); }
    var pct = sess.total ? Math.round(sess.done / sess.total * 100) : 0;
    host.innerHTML = '<div class="pf-cd">' +
      '<div class="pf-cd-shead"><button type="button" class="pf-cd-back" data-act="quit" aria-label="' + (ar ? 'خروج' : 'Exit') + '">' + svg.x + '</button>' +
      '<span class="pf-cd-prog" dir="ltr">' + sess.done + '/' + sess.total + '</span></div>' +
      '<div class="pf-cd-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="pf-cd-scard' + (sess.reveal ? ' on' : '') + '">' +
      '<p class="pf-cd-lab">' + (sess.reveal ? (ar ? 'الإجابة' : 'Answer') : (ar ? 'السؤال' : 'Question')) + '</p>' +
      '<p class="pf-cd-txt">' + esc(sess.reveal ? cur.a : cur.q) + '</p></div>' +
      (sess.reveal
        ? '<div class="pf-cd-acts pf-cd-acts-2"><button type="button" class="pf-cd-btn pf-cd-no" data-act="no">' + (ar ? 'مش عارفها' : "Didn't know") + '</button>' +
        '<button type="button" class="pf-cd-btn pf-cd-yes" data-act="yes">' + (ar ? 'عرفتها' : 'Knew it') + '</button></div>'
        : '<button type="button" class="pf-cd-btn pf-cd-primary pf-cd-wide" data-act="reveal">' + (ar ? 'شوف الإجابة' : 'Show answer') + '</button>') +
      '<p class="pf-cd-note pf-cd-note-c">' + (ar ? 'اللي مش عارفه بيرجعلك تاني في آخر الجلسة.' : "Cards you miss come back at the end of the session.") + '</p>' +
      '</div>';
  }

  function finishStudy() {
    var ar = ar0, d = deck(sess.deck);
    var known = sess.known, missed = sess.missed, total = sess.total;
    sess = null;
    setLive(false);
    view = { mode: 'deck', deck: d ? d.id : '' };
    paint();
    if (!d) return;
    host0.querySelector('.pf-cd').insertAdjacentHTML('afterbegin',
      '<div class="pf-cd-done"><b>' + (ar ? 'خلصت ' + total + ' كارت' : 'Finished ' + total + ' cards') + '</b>' +
      '<p class="pf-cd-cap">' + (ar ? 'عرفت ' + known + ' · مش عارف ' + missed : 'Knew ' + known + ' · missed ' + missed) + '</p></div>');
  }

  /* ===== الأحداث ===== */
  function onInput(e) {
    var t = e.target, ar = ar0;
    if (t.classList.contains('pf-cd-name')) { var d = deck(view.deck); if (d) { d.name = t.value; save(); } return; }
    var card = t.closest ? t.closest('.pf-cd-card') : null;
    if (card && (t.classList.contains('pf-cd-q') || t.classList.contains('pf-cd-a'))) {
      var dd = deck(view.deck); if (!dd) return;
      var c = dd.cards[+card.dataset.i]; if (!c) return;
      c[t.dataset.f] = t.value; save(); return;
    }
  }
  function addCard() {
    var ar = ar0, d = deck(view.deck); if (!d) return;
    var qEl = host0.querySelector('.pf-cd-nq'), aEl = host0.querySelector('.pf-cd-na');
    var q = (qEl.value || '').trim(), a = (aEl.value || '').trim();
    if (!q || !a) { flash = ar ? 'اكتب السؤال والإجابة الأول.' : 'Write the question and the answer first.'; paint(); var n = host0.querySelector('.pf-cd-nq'); if (n) n.focus(); return; }
    if (d.cards.length >= MAXC) { flash = ar ? 'القسم وصل للحد الأقصى.' : 'This deck is full.'; paint(); return; }
    d.cards.push({ id: uid(), q: q.slice(0, MAXL), a: a.slice(0, MAXL), box: 0 });
    save(); paint();
    var last = host0.querySelector('.pf-cd-cards .pf-cd-card:last-child .pf-cd-q');
    if (last) { last.focus(); }
    var nq = host0.querySelector('.pf-cd-nq'); if (nq) nq.focus();
  }
  function onClick(e) {
    var b = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!b || b.disabled) return;
    var act = b.dataset.act, ar = ar0;
    if (act === 'newdeck') {
      if (state.decks.length >= MAXD) { flash = ar ? 'وصلت للحد الأقصى من الأقسام.' : 'Deck limit reached.'; paint(); return; }
      var nd = { id: uid(), name: '', cards: [] };
      state.decks.push(nd); save();
      view = { mode: 'deck', deck: nd.id }; paint();
      var nm = host0.querySelector('.pf-cd-name'); if (nm) nm.focus();
      return;
    }
    if (act === 'demo') {
      var dm = { id: uid(), name: ar ? 'أساسيات الشبكات' : 'Networking basics', cards: [
        { id: uid(), q: ar ? 'الـ IP بيعمل إيه؟' : 'What does an IP address do?', a: ar ? 'بيدّي كل جهاز عنوان على الشبكة عشان البيانات تعرف توصل له.' : 'Gives each device an address on the network so data can reach it.', box: 0 },
        { id: uid(), q: ar ? 'الفرق بين TCP و UDP في سطر؟' : 'TCP vs UDP in one line?', a: ar ? 'TCP بيتأكد إن كل حاجة وصلت، وUDP أسرع بس من غير تأكيد.' : 'TCP confirms delivery; UDP is faster without confirmation.', box: 0 },
        { id: uid(), q: ar ? 'الـ DNS بيعمل إيه؟' : 'What does DNS do?', a: ar ? 'بيحوّل اسم الموقع لعنوان IP.' : 'Turns a site name into an IP address.', box: 0 }
      ] };
      state.decks.push(dm); save();
      view = { mode: 'deck', deck: dm.id }; paint(); return;
    }
    if (act === 'open') { view = { mode: 'deck', deck: b.dataset.id }; flash = ''; paint(); return; }
    if (act === 'list') { view = { mode: 'list', deck: '' }; flash = ''; paint(); return; }
    if (act === 'study') { beginStudy(b.dataset.id); return; }
    if (act === 'addcard') { addCard(); return; }
    if (act === 'rmcard') {
      var d = deck(view.deck); if (!d) return;
      d.cards.splice(+b.dataset.i, 1); save(); paint(); return;
    }
    if (act === 'rmdeck') {
      var id = b.dataset.id;
      if (!b.dataset.arm) { b.dataset.arm = '1'; b.textContent = ar ? 'متأكد؟ دوس تاني' : 'Sure? Tap again'; return; }
      state.decks = state.decks.filter(function (x) { return x.id !== id; });
      save(); view = { mode: 'list', deck: '' }; paint(); return;
    }
    if (act === 'reveal') { sess.reveal = true; paintStudy(); return; }
    if (act === 'quit') { sess = null; setLive(false); view = { mode: 'deck', deck: view.deck }; paint(); return; }
    if (act === 'yes' || act === 'no') {
      var dd = deck(sess.deck); if (!dd) { sess = null; paint(); return; }
      var cur = cardById(dd, sess.queue[0].id);
      if (cur) {
        if (act === 'yes') { cur.box = Math.min(3, (cur.box | 0) + 1); sess.known++; sess.done++; sess.queue.shift(); }
        else {
          cur.box = 0; sess.missed++;
          var first = sess.queue[0].pass === 0;
          sess.queue.shift();
          if (first) sess.queue.push({ id: cur.id, pass: 1 }); else sess.done++;
        }
        save();
      } else { sess.queue.shift(); sess.done++; }
      sess.reveal = false;
      if (!sess.queue.length) return finishStudy();
      paintStudy(); return;
    }
  }
  function onKey(e) {
    if (e.key !== 'Enter') return;
    if (e.target.classList.contains('pf-cd-nq')) { var a = host0.querySelector('.pf-cd-na'); if (a) a.focus(); e.preventDefault(); return; }
    if (e.target.classList.contains('pf-cd-na')) { e.preventDefault(); addCard(); return; }
    if (e.target.classList.contains('pf-cd-q') || e.target.classList.contains('pf-cd-a')) { e.preventDefault(); var nq = host0.querySelector('.pf-cd-nq'); if (nq) nq.focus(); }
  }

  function mount(host, ar) {
    start(host, ar);
    state = load();
    view = { mode: 'list', deck: '' };
    sess = null; flash = '';
    setLive(false);
    host.addEventListener('click', onClick);
    host.addEventListener('input', onInput);
    host.addEventListener('keydown', onKey);
    paint();
  }
  window.pfCards = { mount: mount };
})();
