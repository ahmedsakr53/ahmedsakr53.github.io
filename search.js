/* بحث سريع في الموقع: بيدوّر في الصفحات والأدوات والكورسات اللي على الموقع. كله على الجهاز. */
(function () {
  'use strict';
  var IDX = [
    ['#/', 'الرئيسية', 'Home', 'الصفحة الأولى', 'Home page', 'الرئيسيه home main البداية'],
    ['#/about', 'عني', 'About', 'نبذة وسيرة', 'About me', 'about سيرة نبذه'],
    ['#/certifications', 'الشهادات', 'Certifications', 'شهادات واعتمادات', 'Certificates', 'شهاده شهادات cert'],
    ['#/projects', 'المشاريع', 'Projects', 'أعمال ومشاريع', 'Projects', 'مشروع projects اعمال'],
    ['#/services', 'خدماتي', 'Services', 'خدمات وأسعار', 'Services', 'خدمه خدمات سعر اسعار تكلفه store متجر'],
    ['#/checkup', 'فحص الأمان', 'Security checkup', 'فحص سريع لحسابك', 'Quick safety check', 'فحص امان security checkup'],
    ['#/map', 'الخريطة', 'Map', 'مكاني على الخريطة', 'Map', 'خريطه map موقع'],
    ['#/podcast', 'البودكاست', 'Podcast', 'حلقات صوتية', 'Episodes', 'بودكاست حلقات صوت فيديو podcast'],
    ['#/academy', 'صقر أكاديمي', 'Sakr Academy', 'كورسات وامتحانات', 'Courses and exams', 'اكاديميه كورس كورسات امتحان academy course'],
    ['#/fun', 'الأدوات والألعاب', 'Tools & games', 'كل الأدوات في مكان', 'All tools', 'ادوات العاب fun tools'],
    ['#/gpa', 'حاسبة المعدل', 'GPA calculator', 'أداة', 'Tool', 'معدل gpa درجات تقدير'],
    ['#/plan', 'خطة المذاكرة', 'Study planner', 'أداة', 'Tool', 'خطه مذاكره امتحان plan'],
    ['#/target', 'حاسبة النجاح', 'Target score', 'أداة', 'Tool', 'نجاح درجه محتاج target'],
    ['#/timer', 'مؤقت المذاكرة', 'Study timer', 'أداة', 'Tool', 'مؤقت وقت تركيز بومودورو timer'],
    ['#/today', 'النهاردة', 'Today', 'أداة', 'Tool', 'النهارده خطة اليوم today'],
    ['#/cards', 'كروت المراجعة', 'Flashcards', 'أداة', 'Tool', 'كروت مراجعه بطاقات حفظ flashcards cards'],
    ['#/subnet', 'حاسبة الشبكات', 'Subnet calculator', 'أداة', 'Tool', 'شبكة شبكات subnet cidr اقنعه subnetting ip عنوان'],
    ['#/lab', 'مختبر الشبكة', 'Network lab', 'أداة', 'Tool', 'مختبر شبكة شبكات لاب lab network راوتر سويتش تجارب'],
    ['#/mindmap', 'الخريطة الذهنية', 'Mind map', 'أداة', 'Tool', 'خريطة ذهنية عقل افكار mindmap خرايط تفريعات'],
    ['#/challenge', 'وضع التحدي', 'Challenge', 'أداة', 'Tool', 'تحدي اسئلة كويز امتحان quiz challenge اختبر نفسك'],
    ['#/trend', 'تريند', 'Trend', 'أدوات سريعة', 'Quick tools', 'تريند كارت اسم trend'],
    ['#/games', 'الألعاب', 'Games', 'ألعاب ومتصدرين', 'Games', 'لعبه العاب games'],
    ['#/xo', 'إكس أو', 'Tic tac toe', 'لعبة', 'Game', 'xo اكس او لعبه'],
    ['#/memes', 'الميمز', 'Memes', 'صور وترفيه', 'Memes', 'ميمز صور memes'],
    ['#/stickers', 'الاستيكرات', 'Stickers', 'ستيكرات', 'Stickers', 'استيكر ستيكر stickers'],
    ['#/qr', 'كود QR', 'QR code', 'توليد كود', 'QR generator', 'qr كود باركود'],
    ['#/avatar', 'صانع الأفاتار', 'Avatar maker', 'أفاتار مرسوم', 'Avatar', 'افاتار صوره avatar'],
    ['#/studio', 'استوديو الصور', 'Photo studio', 'فلاتر ولوجو', 'Filters and logo', 'استوديو فلاتر لوجو studio'],
    ['#/app', 'التطبيق', 'App', 'حمّل التطبيق', 'Download the app', 'تطبيق ابلكيشن تحميل app download apk موبايل'],
    ['#/new', 'الجديد', 'What is new', 'آخر الإضافات', 'Latest', 'جديد تحديث new'],
    ['#/contact', 'تواصل', 'Contact', 'كلمني', 'Get in touch', 'تواصل اتصل contact']
  ];
  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ').trim();
  }
  var normed = IDX.map(function (r) { return { r: r, t: norm(r[1] + ' ' + r[2]), k: norm(r[5] + ' ' + r[3] + ' ' + r[4]) }; });

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function open(ar) {
    var old = document.getElementById('pf-sr');
    if (old) { old.remove(); }
    var wrap = document.createElement('div');
    wrap.id = 'pf-sr';
    wrap.className = 'pf-sr';
    wrap.innerHTML = '<div class="pf-sr-box" role="dialog" aria-modal="true" aria-label="' + (ar ? 'بحث' : 'Search') + '">' +
      '<div class="pf-sr-top"><input id="pf-sr-in" class="pf-sr-in" type="search" dir="auto" autocomplete="off" placeholder="' + (ar ? 'دوّر على أداة أو صفحة…' : 'Find a tool or a page…') + '" aria-label="' + (ar ? 'بحث' : 'Search') + '">' +
      '<button type="button" class="pf-sr-x" id="pf-sr-x" aria-label="' + (ar ? 'قفل' : 'Close') + '">✕</button></div>' +
      '<div class="pf-sr-list" id="pf-sr-list"></div>' +
      '<p class="pf-sr-hint">' + (ar ? 'مثال: معدل، خطة، امتحان، ألعاب' : 'Try: gpa, plan, exam, games') + '</p></div>';
    document.body.appendChild(wrap);
    var inp = wrap.querySelector('#pf-sr-in'), list = wrap.querySelector('#pf-sr-list');
    function close() { wrap.remove(); }
    function paint() {
      var q = norm(inp.value);
      var hits = [];
      if (q) {
        normed.forEach(function (o) {
          var s = 0;
          if (o.t.indexOf(q) === 0) s = 3;
          else if (o.t.indexOf(q) > -1) s = 2;
          else if (o.k.indexOf(q) > -1) s = 1;
          if (s) hits.push({ o: o, s: s });
        });
        hits.sort(function (a, b) { return b.s - a.s; });
      } else {
        hits = normed.slice(0, 6).map(function (o) { return { o: o, s: 0 }; });
      }
      list.innerHTML = hits.length ? hits.slice(0, 8).map(function (h, i) {
        var r = h.o.r;
        return '<a class="pf-sr-row" href="' + r[0] + '" data-i="' + i + '"><b>' + esc(ar ? r[1] : r[2]) + '</b><span>' + esc(ar ? r[3] : r[4]) + '</span></a>';
      }).join('') : '<p class="pf-sr-none">' + (ar ? 'مفيش نتايج. جرّب كلمة تانية.' : 'No results. Try another word.') + '</p>';
    }
    inp.addEventListener('input', paint);
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { close(); }
      if (e.key === 'Enter') {
        var first = list.querySelector('.pf-sr-row');
        if (first) { e.preventDefault(); var h = first.getAttribute('href'); close(); location.hash = h.replace(/^#/, ''); }
      }
    });
    list.addEventListener('click', function (e) {
      var a = e.target.closest('.pf-sr-row');
      if (a) { var h = a.getAttribute('href'); e.preventDefault(); close(); location.hash = h.replace(/^#/, ''); }
    });
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    wrap.querySelector('#pf-sr-x').addEventListener('click', close);
    document.addEventListener('keydown', function esc2(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc2); } });
    paint();
    setTimeout(function () { try { inp.focus(); } catch (e) { } }, 30);
  }
  window.pfSearch = { open: open };
})();
