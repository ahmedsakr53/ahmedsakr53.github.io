/* Site search: pages, tools, games, academy tracks and episodes. Loaded only when the visitor opens search. */
(function () {
  var css = '.pf-sr{position:fixed;inset:0;z-index:120;display:flex;flex-direction:column;background:rgb(6 10 18 / .78);backdrop-filter:blur(6px)}' +
    '.pf-sr-box{margin:56px 12px 0;max-width:560px;width:calc(100% - 24px);align-self:center;background:#111622;color:#eaf2ff;border:1px solid rgb(255 255 255 / .12);border-radius:20px;padding:12px;display:flex;flex-direction:column;max-height:calc(100dvh - 90px);font-family:var(--ds-font-text,inherit)}' +
    'html[data-theme="light"] .pf-sr-box{background:#fff;color:#0b1220;border-color:rgb(0 0 0 / .12)}' +
    '.pf-sr-row{display:flex;gap:8px;align-items:center}' +
    '.pf-sr-in{flex:1;min-width:0;font:inherit;font-size:16px;padding:12px 14px;border-radius:14px;border:1px solid rgb(127 127 127 / .35);background:rgb(127 127 127 / .12);color:inherit;outline:none}' +
    '.pf-sr-in:focus{border-color:#22d3ee}' +
    '.pf-sr-x{font:inherit;font-size:14px;padding:11px 14px;border-radius:14px;border:1px solid rgb(127 127 127 / .35);background:transparent;color:inherit;cursor:pointer}' +
    '.pf-sr-list{list-style:none;margin:10px 0 0;padding:0;overflow:auto;overscroll-behavior:contain}' +
    '.pf-sr-list a{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:12px 10px;border-radius:12px;color:inherit;text-decoration:none;font-weight:600;font-size:15px}' +
    '.pf-sr-list a:active,.pf-sr-list a:focus{background:rgb(34 211 238 / .16)}' +
    '.pf-sr-list small{opacity:.65;font-weight:500;font-size:12px;white-space:nowrap}' +
    '.pf-sr-empty{padding:16px 8px;opacity:.7;font-size:14px;text-align:center}';

  function norm(s) {
    return String(s || '').toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^a-z0-9\u0600-\u06ff ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  var PAGES = [
    ['#/', 'الرئيسية', 'Home', 'home الصفحه الرئيسيه'],
    ['#/services', 'خدماتي والمتجر', 'Services and store', 'متجر store خدمات شراء pdf قالب'],
    ['#/projects', 'مشاريعي', 'Projects', 'projects اعمال تطبيق'],
    ['#/certifications', 'الشهادات', 'Certificates', 'certificates شهادات'],
    ['#/about', 'عن أحمد', 'About Ahmed', 'about نبذه سيره'],
    ['#/app', 'التطبيق', 'The app', 'app تحميل apk'],
    ['#/contact', 'تواصل معي', 'Contact', 'contact تيليجرام واتساب'],
    ['#/checkup', 'الخلية: أدوات الأمان', 'Safety tools', 'امان فحص رابط كلمه سر password link checker security'],
    ['#/map', 'خريطة الزوار', 'Visitor map', 'globe خريطه كوكب زوار live'],
    ['#/fun', 'الألعاب والترفيه', 'Games and fun', 'العاب ترفيه games fun'],
    ['#/academy', 'صقر أكاديمي', 'Sakr Academy', 'courses كورسات دورات academy تعلم']
  ];
  var TOOLS = [
    ['#/memes', 'ميمز', 'Memes', 'memes ميمز قوالب', 'state'],
    ['#/stickers', 'ستيكرز', 'Stickers', 'stickers ملصقات'],
    ['#/qr', 'مولد QR', 'QR maker', 'qr كود باركود', 'qr'],
    ['#/avatar', 'صانع الأفاتار', 'Avatar maker', 'avatar افاتار صوره شخصيه', 'av'],
    ['#/studio', 'استوديو الصور', 'Photo studio', 'studio photo صور تعديل', 'ph'],
    ['#/podcast', 'البودكاست', 'Podcast', 'podcast بودكاست حلقات'],
    ['#/trend', 'الترند', 'Trends', 'trend ترند']
  ];

  function build(X) {
    var ar = X.ar, out = [], cfg = X.gamesCfg && X.gamesCfg.memes ? X.gamesCfg : null;
    function add(href, a, e, kw, tag) { out.push({ href: href, label: ar ? a : e, tag: tag, hay: norm(a + ' ' + e + ' ' + kw) }); }
    var pg = ar ? 'قسم' : 'Page', tl = ar ? 'أداة' : 'Tool', gm = ar ? 'لعبة' : 'Game', cs = ar ? 'كورس' : 'Course', ep = ar ? 'حلقة' : 'Episode';
    PAGES.forEach(function (p) { add(p[0], p[1], p[2], p[3], pg); });
    TOOLS.forEach(function (t) {
      var st = cfg && cfg.memes ? (t[4] === 'state' ? cfg.memes.state : (t[4] && cfg.memes[t[4]] ? cfg.memes[t[4]].state : '')) : '';
      if (st === 'hidden' || st === 'soon') return;
      if (t[0] === '#/trend' && window.pfTrendHidden) return;
      add(t[0], t[1], t[2], t[3], tl);
    });
    (X.games || []).forEach(function (g) {
      var st = X.gameState(g.id); if (st === 'hidden' || st === 'soon') return;
      add(g.href, g.ar, g.en, g.id + ' لعبه game', gm);
    });
    var A = window.pfAcademy, ac = X.acadCfg;
    if (A && A.tracks) A.tracks.forEach(function (t) {
      if (ac && ac.tracks && ac.tracks[t.id] && ac.tracks[t.id].visible === false) return;
      add('#/academy/' + t.id, t.ar, t.en, (t.dAr || '') + ' ' + (t.dEn || '') + ' course', cs);
      (t.eps || []).forEach(function (e) { add('#/academy/' + t.id, e[0], e[1], t.ar + ' ' + t.en, ep); });
    });
    return out;
  }

  function open(X) {
    if (document.getElementById('pf-sr')) return;
    if (!document.getElementById('pf-sr-css')) { var st = document.createElement('style'); st.id = 'pf-sr-css'; st.textContent = css; document.head.appendChild(st); }
    var ar = X.ar, idx = build(X);
    var root = document.createElement('div'); root.className = 'pf-sr'; root.id = 'pf-sr'; root.setAttribute('role', 'dialog');
    root.innerHTML = '<div class="pf-sr-box"><div class="pf-sr-row"><input class="pf-sr-in" type="search" enterkeyhint="search" autocomplete="off" placeholder="' + (ar ? 'ابحث في الأدوات والكورسات والألعاب…' : 'Search tools, courses and games…') + '" aria-label="' + (ar ? 'بحث' : 'Search') + '"><button type="button" class="pf-sr-x">' + (ar ? 'إغلاق' : 'Close') + '</button></div><ul class="pf-sr-list"></ul></div>';
    document.body.appendChild(root);
    var inp = root.querySelector('.pf-sr-in'), list = root.querySelector('.pf-sr-list');
    function close() { document.removeEventListener('keydown', onKey); if (root.parentNode) root.parentNode.removeChild(root); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function draw() {
      var q = norm(inp.value), toks = q ? q.split(' ').map(function (w) { if (w.length > 3 && w.indexOf('ال') === 0) w = w.slice(2); if (w.length > 4 && /[هي]$/.test(w)) w = w.slice(0, -1); return w; }) : [], res = [];
      if (!toks.length) res = idx.filter(function (r) { return r.tag === (ar ? 'أداة' : 'Tool') || r.tag === (ar ? 'لعبة' : 'Game') || r.tag === (ar ? 'كورس' : 'Course'); }).slice(0, 12);
      else {
        for (var i = 0; i < idx.length && res.length < 40; i++) {
          var h = idx[i].hay, ok = true;
          for (var j = 0; j < toks.length; j++) if (h.indexOf(toks[j]) < 0) { ok = false; break; }
          if (ok) res.push(idx[i]);
        }
      }
      list.innerHTML = res.length ? res.map(function (r) { return '<li><a href="' + esc(r.href) + '"><span>' + esc(r.label) + '</span><small>' + esc(r.tag) + '</small></a></li>'; }).join('') : '<li class="pf-sr-empty">' + (ar ? 'مفيش نتيجة. جرّب كلمة تانية.' : 'No results. Try another word.') + '</li>';
    }
    inp.addEventListener('input', draw);
    list.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
    root.addEventListener('click', function (e) { if (e.target === root) close(); });
    root.querySelector('.pf-sr-x').addEventListener('click', close);
    draw();
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 60);
    // Academy data arrives after first paint on a cold start: rebuild once when it lands.
    if (!window.pfAcademy) {
      var sc = document.createElement('script'); sc.src = 'academy.js?v=96';
      sc.onload = function () { if (document.getElementById('pf-sr')) { idx = build(X); draw(); } };
      document.head.appendChild(sc);
    }
  }
  window.pfSearch = { open: open };
})();
