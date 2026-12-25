/* حماية تيليجرام — شيك ليست تفاعلية + نسبة حماية على الجهاز. مفيش أي اتصال بتيليجرام. */
(function () {
  'use strict';
  var KEY = 'pf-tg-guard';
  function ar() { return (document.documentElement.lang || 'ar').indexOf('ar') === 0; }
  function get() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function set(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var STEPS = [
    { id: '2fa', t: 'التحقق بخطوتين + كلمة سر', d: 'تيليجرام نفسه بيحمي الحساب بكلمة سر زيادة. افتح: الإعدادات ← الخصوصية والأمان ← التحقق بخطوتين ← اضبط كلمة سر قوية. من غيرها أي حد معاه كود الرسالة بيدخل حسابك.', w: 'Settings → Privacy and Security → Two-Step Verification' },
    { id: 'email', t: 'بريد الاسترجاع', d: 'حط بريد بترتاحله وتقدر توصل له. لو نسيت كلمة السر أو اتقفل الحساب، ده باب الرجوع الوحيد.', w: 'Settings → Privacy and Security → Two-Step Verification → Recovery email' },
    { id: 'sessions', t: 'راجع الأجهزة النشطة', d: 'شوف كل جهاز فاتح عليه حسابك دلوقتي. أي جهاز مش بتعرفه أو مش بتاعك: اقفله فورًا.', w: 'Settings → Devices → Active Sessions → Terminate' },
    { id: 'phone', t: 'إخفاء رقم هاتفك', d: 'الرقم مخفي بيقلل اللي يلاقيك ويحاول يدخل عليك. خليه «لا أحد» أو «جهات الاتصال».', w: 'Settings → Privacy and Security → Phone Number → Nobody' },
    { id: 'lock', t: 'قفل التطبيق ببصمة أو PIN', d: 'لو حد شال تليفونك مفتوح، القفل بيمنعه يفتح تيليجرام. فعّله من إعدادات الخصوصية.', w: 'Settings → Privacy and Security → Passcode Lock' },
    { id: 'groups', t: 'مين يقدر يضيفك لمجموعات', d: 'كثير من عمليات الاحتيال بتبدأ من مجموعة ضفتك من غير إذنك. خليها «جهات الاتصال».', w: 'Settings → Privacy and Security → Groups & Channels → My Contacts' },
    { id: 'login-alert', t: 'إشعارات تسجيل الدخول', d: 'لما حد يدخل حسابك من جهاز جديد، تيليجرام بيبعتلك رسالة. متسيبها مقفولة أبدًا.', w: 'Settings → Privacy and Security → Login alerts (keep on)' },
    { id: 'bots', t: 'احذف أي بوت أو تطبيق مش عارفه', d: 'أي بوت دخلته قبل كده ومش بتستخدمه، شيله. البوتات القديمة بتفضل شايفة اللي بيتبعتلها.', w: 'Settings → Devices → Connected Websites / Bot settings' },
    { id: 'perms', t: 'راجع صلاحيات البوتات', d: 'البوت اللي بيقدر يقرأ رسايل أو يبعت باسمك لازم يكون بوت بتثق فيه. شيل صلاحية أي بوت مش متأكد منه.', w: 'Settings → Privacy and Security → Active Sessions / Bots' },
    { id: 'links', t: 'متضغطش لينك «اربح جائزة»', d: 'أشهر طريقة للسرقة: لينك بيطلب كود الدخول أو يحوّلك لصفحة تسجيل دخول مزيفة. كود تيليجرام مبيتبعتش لحد أبدًا.', w: 'Never share your login code with anyone' }
  ];

  var RECOVER = [
    ['اقفل كل الأجهزة', 'من أي جهاز لسه فاتح: الإعدادات ← الأجهزة ← إنهاء كل الجلسات. ده بيطرد اللي دخل حسابك.'],
    ['بلّغ تيليجرام', 'من داخل التطبيق: الإعدادات ← الخصوصية والأمان ← أو من صفحة الدعم. ولو الحساب اتقفل، استخدم صفحة استرجاع الحساب.'],
    ['رجّع رقمك', 'لو اللي دخل غيّر الرقم، كلّم شركة الاتصال واطلب استرجاع الخط، وبعدها سجّل دخول برقمك.'],
    ['غيّر كلمات السر', 'أي حساب تاني بنفس البريد أو نفس كلمة السر (بريد، فيسبوك، إنستجرام، بنك) غيّره فورًا، وفعّل التحقق بخطوتين فيه.'],
    ['راجع اللي اتبعت', 'شوف الرسايل اللي اتبعتت من حسابك وبلّغ اللي اتبعتلهم إن الحساب كان مسروق.']
  ];

  function pct(a) { return Math.round((a.length / STEPS.length) * 100); }

  function render(host) {
    var a = get(), p = pct(a), isAr = ar();
    var done = a.length;
    host.innerHTML = '<div class="tg-wrap">' +
      '<div class="tg-top"><div class="tg-bar"><i style="width:' + p + '%"></i></div>' +
      '<div class="tg-pct"><b>' + p + '%</b><span>' + (isAr ? 'حماية حسابك' : 'Protection') + '</span></div>' +
      '<p class="tg-sub">' + done + ' / ' + STEPS.length + (isAr ? ' خطوة متعمّلة — كل خطوة بتتحفظ على جهازك' : ' steps done — saved on your device') + '</p></div>' +
      '<div class="tg-list">' + STEPS.map(function (s, i) {
        var on = a.indexOf(s.id) !== -1;
        return '<label class="tg-item' + (on ? ' on' : '') + '" data-id="' + s.id + '">' +
          '<input type="checkbox" class="tg-ck" data-id="' + s.id + '"' + (on ? ' checked' : '') + '>' +
          '<span class="tg-body"><b>' + esc(s.t) + '</b><span class="tg-d">' + esc(s.d) + '</span>' +
          '<span class="tg-w" dir="ltr">' + esc(s.w) + '</span></span></label>';
      }).join('') + '</div>' +
      '<h3 class="tg-h">' + (isAr ? 'لو حسابك اتسرق' : 'If your account is stolen') + '</h3>' +
      '<ol class="tg-rec">' + RECOVER.map(function (r) {
        return '<li><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span></li>';
      }).join('') + '</ol>' +
      '<p class="tg-note">' + (isAr ? 'الصفحة دي بتوجّهك تعمل الخطوات بنفسك على تيليجرام. إحنا مش بنسألك على كود ولا كلمة سر، ومفيش أي اتصال بحسابك.' : 'This page guides you to do the steps yourself. We never ask for your code or password, and nothing connects to your account.') + '</p>' +
      '</div>';
    Array.prototype.forEach.call(host.querySelectorAll('.tg-ck'), function (cb) {
      cb.addEventListener('change', function () {
        var id = cb.getAttribute('data-id'), cur = get(), ix = cur.indexOf(id);
        if (cb.checked && ix === -1) cur.push(id); else if (!cb.checked && ix !== -1) cur.splice(ix, 1);
        set(cur);
        var item = cb.closest('.tg-item'); if (item) item.classList.toggle('on', cb.checked);
        var pr = pct(cur);
        var bar = host.querySelector('.tg-bar i'); if (bar) bar.style.width = pr + '%';
        var pv = host.querySelector('.tg-pct b'); if (pv) pv.textContent = pr + '%';
        var sb = host.querySelector('.tg-sub'); if (sb) sb.textContent = cur.length + ' / ' + STEPS.length + (ar() ? ' خطوة متعمّلة — كل خطوة بتتحفظ على جهازك' : ' steps done — saved on your device');
      });
    });
  }
  window.pfTgGuard = function (host) { if (host) render(host); };
})();
