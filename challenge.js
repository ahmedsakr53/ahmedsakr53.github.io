/* وضع التحدي — أسئلة الأكاديمية، مؤقت، نتيجة، وأفضل نتيجة على الجهاز فقط. */
(function () {
  'use strict';
  var Q = [
    ['كام بت في عنوان IPv4؟', ['32', '64', '128', '16'], 0, 'عنوان IPv4 مكوّن من 32 بت، يعني 4 بايت.'],
    ['الـ DNS بيحوّل إيه؟', ['اسم الدومين لعنوان IP', 'الصور لملفات', 'الملفات لمضغوطة', 'الاسم لكلمة سر'], 0, 'الـ DNS هو دفتر تليفونات الإنترنت: اسم ← عنوان IP.'],
    ['المنفذ الافتراضي لـ HTTPS؟', ['443', '80', '22', '25'], 0, 'HTTP على 80 و HTTPS على 443.'],
    ['كام عنوان في شبكة /24؟', ['256', '254', '512', '128'], 0, '2^8 = 256 عنوان، منهم عنوان شبكة وبث.'],
    ['أنهي بروتوكول بيضمن وصول البيانات بالترتيب؟', ['TCP', 'UDP', 'ICMP', 'ARP'], 0, 'TCP بيعيد الإرسال ويرتّب، UDP أسرع بدون ضمان.'],
    ['وظيفة الـ Gateway؟', ['يربط شبكتك بشبكة تانية', 'يخزّن الملفات', 'يشفّر كلمة السر', 'يضغط الصور'], 0, 'الـ Gateway هو الباب اللي بيخرج منه الترافيك لبرّه.'],
    ['العنوان 192.168.1.1 إيه نوعه؟', ['عنوان خاص داخل الشبكة', 'عنوان عام على الإنترنت', 'عنوان بث', 'عنوان متعدد البث'], 0, '192.168.x.x من نطاقات IPv4 الخاصة.'],
    ['أمر ping بيستخدم أنهي بروتوكول؟', ['ICMP', 'TCP', 'HTTP', 'FTP'], 0, 'ping بيبعت ICMP Echo Request ويستنى الرد.'],
    ['الـ VPN بيعمل إيه؟', ['نفق مشفّر بين جهازك والشبكة', 'يسرّع النت دايمًا', 'يمسح الملفات', 'يغيّر كلمة السر'], 0, 'الـ VPN بيشفّر الترافيك ويخفيه عن الشبكة المحلية.'],
    ['أقوى كلمة سر من دول؟', ['طول وعشوائية وبدون كلمات معروفة', 'اسمك وتاريخ ميلادك', '12345678', 'اسم الشركة'], 0, 'الطول والعشوائية أهم من أي رموز بسيطة.'],
    ['الـ phishing إيه؟', ['رسالة بتنتحل جهة موثوقة عشان تسرق بياناتك', 'برنامج بيضغط الملفات', 'طريقة لتحديث الراوتر', 'نوع من الكابلات'], 0, 'علاماته: استعجال، رابط غريب، وطلب بيانات أو دفع.'],
    ['كام بيت في /26؟', ['64', '32', '128', '16'], 0, '2^(32-26) = 64 عنوان.']
  ];
  var KEY = 'pf-ch-best';
  var T = { i: 0, score: 0, left: 60, timer: 0, locked: false, order: [], wrong: [], total: 10 };

  function best() { try { return parseInt(localStorage.getItem(KEY) || '0', 10) || 0; } catch (e) { return 0; } }
  function setBest(v) { try { if (v > best()) localStorage.setItem(KEY, String(v)); } catch (e) {} }
  function ar() { return (document.documentElement.lang || 'ar').indexOf('ar') === 0; }


  /* v238: تحدي صديق — الأسئلة والنتيجة متشفرة في اللينك، كله على المتصفح */
  var F = null;
  function b64e(o) {
    try {
      var u = encodeURIComponent(JSON.stringify(o)).replace(/%([0-9A-F]{2})/g, function (m, p) { return String.fromCharCode(parseInt(p, 16)); });
      return btoa(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch (e) { return ''; }
  }
  function b64d(t) {
    try {
      var s2 = atob(String(t).replace(/-/g, '+').replace(/_/g, '/'));
      var u = decodeURIComponent(Array.prototype.map.call(s2, function (c) { return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2); }).join(''));
      return JSON.parse(u);
    } catch (e) { return null; }
  }
  function friendFromUrl() {
    try {
      var h = location.hash || '', k = h.indexOf('?c=');
      if (k === -1) return null;
      var raw = h.slice(k + 3), j = raw.indexOf('&'); if (j !== -1) raw = raw.slice(0, j);
      var d = b64d(raw);
      if (!d || !d.q || !d.q.length) return null;
      var ok = true; for (var i = 0; i < d.q.length; i++) { var v = d.q[i]; if (typeof v !== 'number' || v < 0 || v >= Q.length) ok = false; }
      return ok ? d : null;
    } catch (e) { return null; }
  }
  function myName() { try { return (localStorage.getItem('pf-lbname') || '').trim().slice(0, 18); } catch (e) { return ''; } }
  function pick10() {
    var a = Q.map(function (_, k) { return k; });
    for (var k = a.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var t = a[k]; a[k] = a[j]; a[j] = t; }
    return a.slice(0, 10);
  }
  function shareNow(btn) {
    var ni = document.getElementById('ch-name');
    var nm = ni ? String(ni.value || '').trim().slice(0, 18) : '';   /* v246: الاسم اختياري وبس، مفيش سحب تلقائي من البروفايل */
    var d = { q: pick10(), s: best(), n: nm };
    var path = location.pathname.replace(/index\.html$/, '');
    var url = location.origin + path + '#/challenge?c=' + b64e(d);
    var box = document.getElementById('ch-link');
    if (box) { box.value = url; box.hidden = false; try { box.select(); } catch (e) {} }
    try {
      if (navigator.share) { navigator.share({ title: ar() ? 'تحدي من عالم صقر' : 'A challenge from Ahmed Sakr', text: ar() ? 'جرب تحدي ١٠ أسئلة وتغلّب عليّ' : 'Try these 10 questions and beat me', url: url }).catch(function () {}); return; }
    } catch (e) {}
    try { if (navigator.clipboard && navigator.clipboard.writeText) { var pr = navigator.clipboard.writeText(url); if (pr && pr.catch) pr.catch(function () {}); } } catch (e) {}
    if (btn) { var o = btn.textContent; btn.textContent = ar() ? 'اتنسخ اللينك ✓' : 'Link copied ✓'; setTimeout(function () { btn.textContent = o; }, 1800); }
  }
  function shareBlock() {
    return '<button type="button" class="ch-btn ch-alt" id="ch-share">' + (ar() ? '🔗 شارك تحدي مع صاحبك' : '🔗 Challenge a friend') + '</button>' +
      '<label class="ch-name-w"><span>' + (ar() ? 'اسمك في التحدي (اختياري — سيبه فاضي وانت هتظهر «صاحبك»)' : 'Your name in the challenge (optional)') + '</span>' +
      '<input type="text" id="ch-name" class="ch-link" maxlength="18" autocomplete="off" placeholder="' + (ar() ? 'مثال: أحمد' : 'e.g. Ahmed') + '"></label>' +
      '<input type="text" id="ch-link" class="ch-link" readonly hidden>';
  }

  function mount(host) {
    T = { i: 0, score: 0, left: 60, timer: 0, locked: false, order: [], wrong: [], total: 10 };
    F = friendFromUrl();
    host.innerHTML = F ? friendIntro() : intro();
    var st = host.querySelector('#ch-start');
    if (st) st.addEventListener('click', function () { start(host, F ? F.q.slice() : null); });
    var sh = host.querySelector('#ch-share');
    if (sh) sh.addEventListener('click', function () { shareNow(sh); });
  }
  function friendIntro() {
    var who = (F.n || (ar() ? 'صاحبك' : 'Your friend'));
    return '<div class="ch-card">' +
      '<p class="ch-lead">' + (ar() ? 'تحدي من ' : 'A challenge from ') + '<b>' + who.replace(/[<>&]/g, '') + '</b></p>' +
      '<p class="ch-note">' + (ar() ? 'نفس الـ١٠ أسئلة اللي جاوبها. شوف تجيب كام.' : 'The same 10 questions they answered. See how you do.') + '</p>' +
      '<div class="ch-best">' + (ar() ? 'نتيجته' : 'Their score') + ': <b>' + (F.s | 0) + '</b> / ' + F.q.length + '</div>' +
      '<button type="button" class="ch-btn ch-main" id="ch-start">' + (ar() ? 'ابدأ التحدي' : 'Start') + '</button>' +
      '<a class="ch-btn ch-alt" href="#/challenge">' + (ar() ? 'تحدي جديد لنفسي' : 'A fresh challenge') + '</a></div>';
  }

  function intro() {
    var b = best();
    return '<div class="ch-card">' +
      '<p class="ch-lead">' + (ar() ? '١٠ أسئلة من الأكاديمية، ٦٠ ثانية. كل إجابة صح بنقطة.' : '10 academy questions, 60 seconds. One point per correct answer.') + '</p>' +
      '<p class="ch-note">' + (ar() ? 'أفضل نتيجة ليك محفوظة على الجهاز ده بس، وفي الآخر هتشوف غلطاتك بالإجابات الصح. مفيش ترتيب بين الناس.' : 'Your best score is saved on this device only. There is no ranking against other people.') + '</p>' +
      '<div class="ch-best">' + (ar() ? 'أفضل نتيجة' : 'Best score') + ': <b>' + b + '</b> / 10</div>' +
      '<button type="button" class="ch-btn ch-main" id="ch-start">' + (ar() ? 'ابدأ التحدي' : 'Start') + '</button>' + shareBlock() + '</div>';
  }

  function start(host, only) {
    T.i = 0; T.score = 0; T.locked = false; T.wrong = [];
    if (only && only.length) {
      T.order = only.slice();
      for (var m = T.order.length - 1; m > 0; m--) { var jj = Math.floor(Math.random() * (m + 1)); var tt = T.order[m]; T.order[m] = T.order[jj]; T.order[jj] = tt; }
      T.left = Math.max(20, 6 * T.order.length);
    } else {
      T.order = Q.map(function (_, k) { return k; });
      for (var k = T.order.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var tmp = T.order[k]; T.order[k] = T.order[j]; T.order[j] = tmp; }
      T.order = T.order.slice(0, 10);
      T.left = 60;
    }
    T.total = T.order.length;
    host.innerHTML = '<div class="ch-card" id="ch-play"></div>';
    tick(host);
    T.timer = setInterval(function () { T.left--; var el = document.getElementById('ch-left'); if (el) el.textContent = T.left; if (T.left <= 0) finish(host); }, 1000);
    question(host);
  }

  function tick(host) {
    var w = host.querySelector('#ch-play'); if (w) w.innerHTML = '<div class="ch-top"><span id="ch-prog"></span><span class="ch-clock"><b id="ch-left">' + T.left + '</b>s</span></div><div id="ch-q"></div>';
  }

  function question(host) {
    if (T.i >= T.order.length) return finish(host);
    var q = Q[T.order[T.i]];
    var box = document.getElementById('ch-q'); if (!box) return;
    var prog = document.getElementById('ch-prog'); if (prog) prog.textContent = (ar() ? 'سؤال ' : 'Q ') + (T.i + 1) + ' / ' + T.order.length;
    T.locked = false;
    var html = '<p class="ch-q">' + q[0] + '</p><div class="ch-opts">';
    var opts = q[1].map(function (t, k) { return [t, k]; });
    for (var k = opts.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var tmp = opts[k]; opts[k] = opts[j]; opts[j] = tmp; }
    opts.forEach(function (o) { html += '<button type="button" class="ch-opt" data-k="' + o[1] + '">' + o[0] + '</button>'; });
    html += '</div><div class="ch-fb" id="ch-fb"></div>';
    box.innerHTML = html;
    Array.prototype.forEach.call(box.querySelectorAll('.ch-opt'), function (b) {
      b.addEventListener('click', function () { answer(host, box, q, parseInt(b.getAttribute('data-k'), 10)); });
    });
  }

  function answer(host, box, q, k) {
    if (T.locked) return; T.locked = true;
    var ok = k === q[2];
    if (ok) T.score++; else T.wrong.push(T.order[T.i]);
    Array.prototype.forEach.call(box.querySelectorAll('.ch-opt'), function (b) {
      var kk = parseInt(b.getAttribute('data-k'), 10);
      b.disabled = true;
      if (kk === q[2]) b.classList.add('ok');
      else if (kk === k) b.classList.add('no');
    });
    var fb = document.getElementById('ch-fb');
    if (fb) fb.innerHTML = '<div class="ch-note2 ' + (ok ? 'ok' : 'no') + '">' + (ok ? (ar() ? 'صح' : 'Correct') : (ar() ? 'غلط' : 'Wrong')) + '</div><p class="ch-why">' + q[3] + '</p>';
    setTimeout(function () { T.i++; if (T.left > 0) question(host); }, 1100);
  }

  function finish(host) {
    clearInterval(T.timer); T.timer = 0;
    var full = T.total === 10;
    var b = best(); var rec = full && T.score > b;
    if (full) setBest(T.score);
    var pct = Math.round((T.score / T.total) * 100);
    var wrong = T.wrong.slice();
    var html = '<div class="ch-card"><div class="ch-score"><b>' + T.score + '</b> / ' + T.total + '</div>' +
      '<p class="ch-pct">' + pct + '%</p>' +
      (rec ? '<p class="ch-rec">' + (ar() ? 'دي أفضل نتيجة ليك لحد دلوقتي.' : 'That is your best score so far.') + '</p>'
           : (full ? '<p class="ch-note">' + (ar() ? 'أفضل نتيجة: ' : 'Best: ') + best() + ' / 10</p>' : '')) +
      (wrong.length ? '<div class="ch-review"><h4 class="ch-review-h">' + (ar() ? 'راجع غلطاتك' : 'Review your mistakes') + ' (' + wrong.length + ')</h4>' +
        wrong.map(function (qi) {
          var q = Q[qi];
          return '<div class="ch-wrong"><p class="ch-wq">' + q[0] + '</p>' +
            '<p class="ch-wa">' + (ar() ? 'الصح: ' : 'Correct: ') + q[1][q[2]] + '</p>' +
            '<p class="ch-why">' + q[3] + '</p></div>';
        }).join('') + '</div>' : '<p class="ch-note ch-allok">' + (ar() ? 'كل الإجابات صح، مفيش غلطات تراجعها.' : 'All answers correct, nothing to review.') + '</p>') +
      (wrong.length ? '<button type="button" class="ch-btn ch-main" id="ch-wrong-only">' + (ar() ? 'جرّب الغلط بس' : 'Retry only the ones you missed') + '</button>' : '') +
      '<button type="button" class="ch-btn ch-main" id="ch-again">' + (ar() ? 'حاول تاني' : 'Try again') + '</button>' +
      '<a class="ch-btn ch-alt" href="#/fun">' + (ar() ? 'رجوع للترفيه' : 'Back to fun') + '</a></div>';
    if (F) {
      var mine = T.score, theirs = F.s | 0;
      var win = mine > theirs ? 1 : (mine < theirs ? -1 : 0);
      html += '<div class="ch-cmp ' + (win > 0 ? 'win' : win < 0 ? 'lose' : 'tie') + '">' +
        '<b>' + mine + '</b> / ' + T.total + ' &nbsp;—&nbsp; ' + theirs + ' / ' + (F.q.length) + '</div>' +
        '<p class="ch-cmp-v">' + (win > 0 ? (ar() ? 'كسبت التحدي 🔥' : 'You won 🔥') : win < 0 ? (ar() ? 'خسرت التحدي — جرّب تاني' : 'You lost — try again') : (ar() ? 'تعادل' : 'A tie')) + '</p>';
    }
    var cut = html.lastIndexOf('</div>'); if (cut !== -1) html = html.slice(0, cut) + shareBlock() + '</div>';
    host.innerHTML = html;
    var a = host.querySelector('#ch-again'); if (a) a.addEventListener('click', function () { start(host); });
    var w = host.querySelector('#ch-wrong-only'); if (w) w.addEventListener('click', function () { start(host, wrong); });
    var sh2 = host.querySelector('#ch-share'); if (sh2) sh2.addEventListener('click', function () { shareNow(sh2); });
  }

  window.pfChallenge = function (host) { if (host) mount(host); };
})();
