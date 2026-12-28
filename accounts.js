/* عالم صقر — حساب اختياري بجوجل (Sakr World optional Google account) v2
   Sign-in button sits in the site's top bar (.pf-fabs) and pulses softly while
   the visitor has no account; it settles once signed in. If anything fails the
   site keeps working. */
(function () {
  'use strict';
  var API = 'https://saqr-ahmed.ahmedsakr5326.workers.dev';
  var CLIENT_ID = '1067455892861-s763onpn6qms6tsdq39k7f3h6lqgfrg0.apps.googleusercontent.com';
  var TOKEN_KEY = 'pf-acct-token';
  var DAYS_KEY = 'pf-acad-att';
  var state = { user: null, busy: false, open: false, msg: '', seats: null };

  function lang() { try { return localStorage.getItem('pf-lang') === 'en' ? 'en' : 'ar'; } catch (e) { return 'ar'; } }
  function T(ar, en) { return lang() === 'en' ? en : ar; }
  function token() { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }
  function setToken(t) { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch (e) {} }
  function days() { try { var a = JSON.parse(localStorage.getItem(DAYS_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function api(path, opts) {
    opts = opts || {};
    var h = { 'content-type': 'application/json' };
    var t = token();
    if (t) h.Authorization = 'Bearer ' + t;
    return fetch(API + path, {
      method: opts.method || 'GET',
      headers: h,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      if (r.status === 401) {
        setToken(''); state.user = null; state.open = false;
        state.msg = T('انتهت الجلسة، سجّل الدخول تاني.', 'Session ended, please sign in again.');
        render();
      }
      return r.json().catch(function () { return {}; });
    });
  }

  var css = ''
    + '.pf-acct{position:relative;display:inline-flex;align-items:center}'
    + '.pf-acct-lbl{white-space:nowrap}'
    + '@media (max-width:360px){.pf-acct-btn .pf-acct-nm{display:none}}'
    + '.pf-acct-btn{display:inline-flex;align-items:center;gap:7px;background:rgba(18,26,46,.94);color:#e8eefc;border:1px solid #2b3d61;border-radius:999px;padding:7px 13px;font-size:12.5px;font-weight:800;cursor:pointer;font-family:inherit;white-space:nowrap;line-height:1}'
    + '.pf-acct-btn:hover{border-color:#3ea6ff}'
    + '.pf-acct-btn.pf-pulse{animation:pf-glow 2.8s ease-in-out infinite}'
    + '@keyframes pf-glow{0%,100%{box-shadow:0 0 0 0 rgba(62,166,255,.55)}55%{box-shadow:0 0 0 9px rgba(62,166,255,0)}}'
    + '@media (prefers-reduced-motion: reduce){.pf-acct-btn.pf-pulse{animation:none}}'
    + '.pf-acct-av{width:24px;height:24px;border-radius:50%;object-fit:cover;border:1px solid #22304d;background:#22304d}'
    + '.pf-acct-acts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}'
    + '.pf-acct-act{display:flex;flex-direction:column;align-items:center;gap:5px;background:rgba(30,42,68,.6);border:1px solid #22304d;border-radius:14px;padding:10px 4px;color:#cfd9ee;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit;transition:border-color .15s,background .15s}'
    + '.pf-acct-act:hover{border-color:#3ea6ff;background:rgba(62,166,255,.12)}'
    + '.pf-acct-act svg{width:20px;height:20px;fill:#9fc4ff}'
    + '.pf-acct-act-out svg{fill:#ff9aa5}'
    + '.pf-acct-x{border:0;background:#1b2740;color:#e8eefc;border-radius:10px;width:28px;height:28px;font-size:16px;line-height:1;cursor:pointer;font-family:inherit}'
    + '.pf-own-mark{display:inline-flex;align-items:center;gap:3px;background:linear-gradient(135deg,#2f2405,#4a3708);border:1px solid #b8860b;border-radius:999px;padding:1px 6px 1px 3px;vertical-align:middle;margin-inline-start:4px}'
    + '.pf-own-svg{width:12px;height:12px;flex:0 0 12px}'
    + '.pf-own-mark b{font-size:9.5px;color:#ffd76a;font-weight:800}'
    + '.pf-acct-g{width:16px;height:16px;border-radius:50%;background:#fff;color:#4285f4;display:inline-flex;align-items:center;justify-content:center;font-weight:900;font-size:11px}'
    + '.pf-acct-panel{position:fixed;top:58px;right:10px;left:auto;display:block;width:290px;max-width:calc(100vw - 24px);max-height:70vh;overflow-y:auto;-webkit-overflow-scrolling:touch;background:#121a2e;color:#e8eefc;border:1px solid #22304d;border-radius:16px;padding:14px;box-shadow:0 18px 50px rgba(0,0,0,.5);z-index:9600}'
    + '.pf-acct-panel h4{margin:0 0 10px;font-size:14px;display:flex;align-items:center;gap:8px}'
    + '.pf-acct-row{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px;color:#a7b4d0;margin:6px 0}'
    + '.pf-acct-row b{color:#e8eefc;font-size:14px}'
    + '.pf-acct input{width:100%;background:#0b1020;border:1px solid #22304d;border-radius:10px;color:#e8eefc;padding:10px;font-size:14px;margin:4px 0 8px;font-family:inherit}'
    + '.pf-acct-save,.pf-acct-out{width:100%;border-radius:10px;padding:11px 10px;font-size:13.5px;font-weight:800;cursor:pointer;border:1px solid #22304d;background:#1b2740;color:#e8eefc;margin-top:6px;font-family:inherit}'
    + '.pf-acct-save{background:#3ea6ff;color:#04121f;border-color:#3ea6ff}'
    + '.pf-acct-msg{font-size:12px;margin-top:8px;min-height:16px;font-weight:700}'
    + '.pf-acct-msg.ok{color:#7ee787}.pf-acct-msg.err{color:#ff8b98}'
    + '.pf-acct-link{display:block;text-align:center;margin-top:10px;font-size:12px;color:#a7b4d0;text-decoration:none}'
    + '.pf-acct-link:hover{color:#3ea6ff}'
    + '.pf-acct-note{font-size:11.5px;color:#a7b4d0;margin-top:8px;line-height:1.7}'
    + '.pf-acct-vip{display:flex;align-items:flex-start;gap:7px;margin-top:10px;padding:8px 10px;border-radius:10px;background:linear-gradient(180deg,rgba(247,215,116,.16),rgba(224,179,42,.08));border:1px solid rgba(224,179,42,.45);font-size:11.5px;line-height:1.6;color:#f4e2a8;font-weight:700}'
    + '.pf-acct-vip.done{background:rgba(255,255,255,.04);border-color:#2b3d61;color:#a7b4d0}'
    + '.pf-acct-vip svg{width:15px;height:15px;flex:0 0 15px;margin-top:1px}'
    + '.pf-acct-vip b{color:#ffe9a8}'
    + '.pf-acct-foot{display:block;text-align:center;padding:18px 10px 26px;font-size:12px;color:#a7b4d0}'
    + '.pf-acct-foot a{color:inherit;text-decoration:underline}';

  function style() {
    if (document.getElementById('pf-acct-css')) return;
    var s = document.createElement('style'); s.id = 'pf-acct-css'; s.textContent = css; document.head.appendChild(s);
  }

  var box;
  function host() {
    if (!box) { box = document.createElement('div'); box.className = 'pf-acct'; }
    // top-right corner, physically: the site's own pills sit top-left in both languages
    box.style.position = 'fixed';
    box.style.top = '10px';
    box.style.right = '10px';
    box.style.left = 'auto';
    box.style.zIndex = '9000';
    if (!box.parentNode) document.body.appendChild(box);
  }


  function ownerMark(withText) {
    var svg = '<svg class="pf-own-svg" viewBox="0 0 24 24" aria-hidden="true">'
      + '<path fill="#f7c948" d="M3.5 8.2l4 3.1 4.5-5.6 4.5 5.6 4-3.1-1.9 10.3H5.4L3.5 8.2z"/>'
      + '<path fill="#b8860b" d="M5.4 18.5h13.2l.5 2.5H4.9l.5-2.5z"/>'
      + '<circle cx="12" cy="12.6" r="1.5" fill="#7a5a06"/></svg>';
    return '<span class="pf-own-mark" title="' + esc(T('المالك', 'Owner')) + '">' + svg + (withText ? '<b>' + esc(T('المالك', 'Owner')) + '</b>' : '') + '</span>';
  }

  function render() {
    if (!box) return;
    var u = state.user;
    var inner;
    if (!u) {
      inner = '<button type="button" class="pf-acct-btn' + (state.busy ? '' : ' pf-pulse') + '" id="pf-acct-open">'
        + '<span class="pf-acct-g">G</span><span class="pf-acct-lbl">' + esc(T('دخول', 'Sign in')) + '</span></button>';
      box.innerHTML = inner;
      var b2 = box.querySelector('#pf-acct-open');
      if (b2) b2.onclick = function (e) { e.preventDefault(); e.stopPropagation(); toggle(true); };
      paintPanel(null, '');
      return;
    }
    var av = u.picture ? '<img class="pf-acct-av" src="' + esc(u.picture) + '" alt="" referrerpolicy="no-referrer">' : '<span class="pf-acct-av"></span>';
    inner = '<button type="button" class="pf-acct-btn" id="pf-acct-open">' + av + '<span class="pf-acct-nm">' + esc(String(u.name || '').slice(0, 14)) + '</span>' + (u.owner ? ownerMark(false) : '') + '</button>';
    box.innerHTML = inner;
    var chipBtn = box.querySelector('#pf-acct-open');
    if (chipBtn) chipBtn.onclick = function (e) { e.preventDefault(); e.stopPropagation(); toggle(!state.open); };
    paintPanel(u, av);
  }


  var panelEl = null;
  function paintPanel(u, av) {
    if (!state.open) { if (panelEl) { panelEl.remove(); panelEl = null; } return; }
    var html = u ? panel(u, av) : signInPanel();
    if (!panelEl) {
      panelEl = document.createElement('div');
      panelEl.className = 'pf-acct-wrap';
      panelEl.style.cssText = 'position:fixed;inset:0;z-index:9550';
      panelEl.addEventListener('click', function (e) { if (e.target === panelEl) closePanel(); });
      document.body.appendChild(panelEl);
    }
    panelEl.innerHTML = html;
    var f = panelEl.querySelector('#pf-acct-form');
    if (f) f.onsubmit = function (e) { e.preventDefault(); saveName(); };
    var ou = panelEl.querySelector('#pf-acct-out');
    if (ou) ou.onclick = signOut;
    var sx = panelEl.querySelector('#pf-acct-close');
    if (sx) sx.onclick = closePanel;
    var cm = panelEl.querySelector('#pf-acct-friends2');
    if (cm) cm.onclick = function (e) { e.stopPropagation(); closePanel(); if (window.pfCommunity) window.pfCommunity.open(); };
    var st = panelEl.querySelector('#pf-acct-settings');
    if (st) st.onclick = function (e) { e.stopPropagation(); openSettings(); };
    var myav = panelEl.querySelector('#pf-acct-myav');
    if (myav && u.picture) myav.onclick = function (e) { e.stopPropagation(); if (window.pfFriends && window.pfFriends.zoom) window.pfFriends.zoom(u.picture); };
    var x = panelEl.querySelector('#pf-acct-close');
    if (x) x.onclick = closePanel;
  }
  function closePanel() {
    state.open = false;
    if (panelEl) { panelEl.remove(); panelEl = null; }
  }

  function vipCrown() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#f7c948" d="M3 8.2l4 3.1 5-5.6 5 5.6 4-3.1-1.9 10.3H4.9L3 8.2z"/><path fill="#b8860b" d="M4.9 18.5h14.2l.5 2.5H4.4l.5-2.5z"/></svg>';
  }

  function loadSeats() {
    if (state.seats !== null) return;
    fetch(API + '/vip/seats').then(function (r) { return r.json(); }).then(function (r) {
      if (r && r.ok && typeof r.left === 'number') { state.seats = r; render(); }
    }).catch(function () {});
  }

  function vipLine() {
    var s = state.seats;
    if (!s) return '';
    if (s.left > 0) {
      return '<div class="pf-acct-vip">' + vipCrown() + '<span>' + esc(T('عرض الإطلاق: أول ' + s.total + ' حساب ياخدوا شارة VIP مجانًا لمدة شهر — فاضل ', 'Launch offer: the first ' + s.total + ' accounts get a free VIP badge for a month — ')) + '<b>' + s.left + '</b>' + esc(T(' مقاعد', ' seats left')) + '</span></div>';
    }
    return '<div class="pf-acct-vip done">' + vipCrown() + '<span>' + esc(T('عرض الإطلاق خلص — الـ' + s.total + ' مقاعد VIP اتاخدوا', 'Launch offer is over — all ' + s.total + ' VIP seats are taken')) + '</span></div>';
  }

  function vipDay(iso) {
    var t = Date.parse(String(iso || ''));
    if (!t) return '';
    var d = new Date(t);
    return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
  }

  function signInPanel() {
    return '<div class="pf-acct-panel">'
      + '<div style="display:flex;align-items:center;gap:8px"><h4 style="flex:1">' + esc(T('حسابك في عالم صقر', 'Your Sakr World account')) + '</h4>'
      + '<button type="button" class="pf-acct-x" id="pf-acct-close" aria-label="close">×</button></div>'
      + '<div class="pf-acct-note">' + esc(T('سجّل بجوجل عشان النقط والسلسلة يفضلوا معاك على أي جهاز. الاسم وصورة البروفايل بس اللي بيوصلنا.', 'Sign in with Google so your points and streak follow you across devices. We only receive your name and profile photo.')) + '</div>'
      + vipLine()
      + '<div id="pf-acct-gsi" style="margin-top:10px;display:flex;justify-content:center"></div>'
      + '<div class="pf-acct-msg' + (state.msg ? ' err' : '') + '">' + esc(state.msg || '') + '</div>'
      + '<a class="pf-acct-link" href="privacy.html">' + esc(T('سياسة الخصوصية', 'Privacy policy')) + '</a>'
      + '</div>';
  }

  function panel(u, av) {
    return '<div class="pf-acct-panel">'
      + '<div style="display:flex;align-items:center;gap:8px"><h4 style="flex:1">' + av + esc(u.name || '') + (u.owner ? ' ' + ownerMark(true) : '') + '</h4>'
      + '<button type="button" class="pf-acct-x" id="pf-acct-close" aria-label="close">×</button></div>'
      + '<div class="pf-acct-row"><span>' + esc(T('النقط', 'Points')) + '</span><b>' + (u.points || 0) + '</b></div>'
      + '<div class="pf-acct-row"><span>' + esc(T('سلسلة الأيام', 'Streak')) + '</span><b>' + (u.streak || 0) + '</b></div>'
      + ((u.tier === 'vip' || u.tier === 'vvip') && (u.tierUntil || u.vip_until) ? '<div class="pf-acct-row"><span>' + (u.tier === 'vvip' ? 'VVIP' : 'VIP') + '</span><b>' + esc(vipDay(u.tierUntil || u.vip_until)) + '</b></div>' : '')
      + (u.bio ? '<div class="pf-acct-note" style="color:#cfd9ee">' + esc(u.bio) + '</div>' : '')
      + '<div class="pf-acct-msg' + (state.msg === T('اتحفظ ✓', 'Saved ✓') ? ' ok' : (state.msg ? ' err' : '')) + '" id="pf-acct-msg">' + esc(state.msg || '') + '</div>'
      + '<div class="pf-acct-acts">'
      + '<button type="button" class="pf-acct-act" id="pf-acct-settings" title="' + esc(T('الضبط', 'Settings')) + '">'
      + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm8.4 4a6.4 6.4 0 0 0-.1-1.1l2-1.5-2-3.4-2.3 1a6.6 6.6 0 0 0-1.9-1.1L15.7 3h-3.9l-.4 2.5a6.6 6.6 0 0 0-1.9 1.1l-2.3-1-2 3.4 2 1.5a6.4 6.4 0 0 0 0 2.2l-2 1.5 2 3.4 2.3-1a6.6 6.6 0 0 0 1.9 1.1l.4 2.5h3.9l.4-2.5a6.6 6.6 0 0 0 1.9-1.1l2.3 1 2-3.4-2-1.5c.1-.4.1-.7.1-1.1z"/></svg>'
      + '<span>' + esc(T('الضبط', 'Settings')) + '</span></button>'
      + '<button type="button" class="pf-acct-act" id="pf-acct-friends2" title="' + 'Cova Chat' + '">'
      + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5z"/></svg>'
      + '<span>' + 'Cova Chat' + '</span></button>'
      + '<button type="button" class="pf-acct-act pf-acct-act-out" id="pf-acct-out" title="' + esc(T('خروج', 'Sign out')) + '">'
      + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4v-2H6V5h4V3zm7.6 5.6L16.2 10l1.9 1.9H9v2h9.1l-1.9 1.9 1.4 1.4L22 12l-4.4-3.4z"/></svg>'
      + '<span>' + esc(T('خروج', 'Sign out')) + '</span></button>'
      + '</div>'
      + '<div class="pf-acct-note">' + esc(T('النقط والسلسلة بيتزامنوا مع حسابك على كل أجهزتك.', 'Your points and streak sync with your account on every device.')) + '</div>'
      + '<a class="pf-acct-link" href="privacy.html">' + esc(T('سياسة الخصوصية', 'Privacy policy')) + '</a>'
      + '</div>';
  }

  function toggle(v) {
    state.open = !!v;
    state.msg = '';
    if (state.open && window.pfFriends && window.pfFriends.close) { try { window.pfFriends.close(); } catch (e) {} }
    render();
    if (state.open && !state.user) { loadSeats(); mountGoogle(); }
    if (state.open && state.user) {
      api('/me').then(function (r) {
        if (r && r.ok && r.user) { if (r.token) setToken(r.token); state.user = r.user; render(); }
      }).catch(function () {});
    }
  }

  function loadGis(cb) {
    if (window.google && window.google.accounts && window.google.accounts.id) return cb();
    var s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true; s.defer = true; s.onload = cb; s.onerror = function () {};
    document.head.appendChild(s);
  }

  function mountGoogle() {
    loadGis(function () {
      try {
        google.accounts.id.initialize({ client_id: CLIENT_ID, callback: onCredential, auto_select: false, ux_mode: 'popup' });
        var holder = document.getElementById('pf-acct-gsi');
        if (!holder) return;
        holder.innerHTML = '';
        google.accounts.id.renderButton(holder, { theme: 'filled_blue', size: 'large', shape: 'pill', text: 'signin_with', locale: lang() === 'en' ? 'en' : 'ar' });
      } catch (e) {}
    });
  }

  function onCredential(resp) {
    if (!resp || !resp.credential) return;
    state.busy = true; state.msg = '';
    api('/auth/google', { method: 'POST', body: { credential: resp.credential } })
      .then(function (r) {
        state.busy = false;
        if (r && r.ok && r.token) {
          setToken(r.token);
          state.user = r.user;
          state.open = false;
          state.msg = r.gift ? T('🎁 ' + r.gift + ' نقطة هدية على أول تسجيل', '🎁 ' + r.gift + ' welcome points for your first sign-in') : '';
          if (r.vip && r.vip.granted) {
            state.seats = null;
            state.msg = T('مبروك! خدت شارة VIP مجانًا لمدة ٣٠ يوم — هتلاقيها على بروفايلك وبوستاتك.', 'Congrats! You got a free VIP badge for 30 days — it shows on your profile and posts.');
          }
          render();
          sync();
        } else {
          state.msg = T('مش قادر أسجل دخول دلوقتي. جرّب تاني.', 'Could not sign in right now. Try again.');
          render();
        }
      })
      .catch(function () {
        state.busy = false;
        state.msg = T('النت قطع؟ جرّب تاني.', 'Network problem? Try again.');
        render();
      });
  }

  function saveName() {
    var el = document.getElementById('pf-acct-name');
    if (!el) return;
    var v = (el.value || '').replace(/\s+/g, ' ').trim();
    if (v.length < 2) {
      state.msg = T('اكتب اسم من حرفين على الأقل.', 'Use at least two letters.');
      var m0 = document.getElementById('pf-acct-msg');
      if (m0) { m0.textContent = state.msg; m0.className = 'pf-acct-msg err'; }
      return;
    }
    var btn = document.getElementById('pf-acct-save');
    if (btn) { btn.disabled = true; btn.textContent = T('بيتحفظ…', 'Saving…'); }
    api('/me/profile', { method: 'POST', body: { name: v } }).then(function (r) {
      if (btn) { btn.disabled = false; btn.textContent = T('حفظ الاسم', 'Save name'); }
      if (r && r.ok && r.user) {
        state.msg = T('اتحفظ ✓', 'Saved ✓');
        try { if (window.__pfLog) window.__pfLog('profile', 'name/bio updated'); } catch (e) {}
        // read the profile back from the server so nothing stale can overwrite it
        return api('/me').then(function (m) {
          if (m && m.ok && m.user) { if (m.token) setToken(m.token); state.user = m.user; }
          else { state.user.name = r.user.name; }
          render();
        }).catch(function () { state.user.name = r.user.name; render(); });
      } else {
        state.msg = T('مش قادر أحفظ، جرّب تاني.', 'Could not save, try again.');
        var m = document.getElementById('pf-acct-msg');
        if (m) { m.textContent = state.msg; m.className = 'pf-acct-msg err'; }
      }
    }).catch(function () {
      if (btn) { btn.disabled = false; btn.textContent = T('حفظ الاسم', 'Save name'); }
      state.msg = T('النت قطع؟ جرّب تاني.', 'Network problem? Try again.');
      var m2 = document.getElementById('pf-acct-msg');
      if (m2) { m2.textContent = state.msg; m2.className = 'pf-acct-msg err'; }
    });
  }


  var settingsEl = null;
  function closeSettings() { if (settingsEl) { settingsEl.remove(); settingsEl = null; } }
  function openSettings() {
    var u = state.user || {};
    var wrap = document.createElement('div');
    wrap.className = 'pf-acct-wrap';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9650';
    wrap.innerHTML = '<div class="pf-acct-panel" style="top:12vh;right:10px;left:auto;width:320px;max-height:76vh">'
      + '<div style="display:flex;align-items:center;gap:8px"><h4 style="flex:1">' + esc(T('ضبط الحساب', 'Account settings')) + '</h4>'
      + '<button type="button" class="pf-acct-x" id="pf-set-x">×</button></div>'
      + '<div style="display:flex;justify-content:center;margin:6px 0 12px"><span id="pf-set-pic">' + (u.picture ? '<img src="' + esc(u.picture) + '" alt="" referrerpolicy="no-referrer" style="width:74px;height:74px;border-radius:50%;object-fit:cover">' : '') + '</span></div>'
      + '<label class="pf-acct-row" style="display:block">' + esc(T('الاسم', 'Name')) + '</label>'
      + '<input id="pf-set-name" maxlength="40" value="' + esc(u.name || '') + '">'
      + '<label class="pf-acct-row" style="display:block">' + esc(T('البايو', 'Bio')) + '</label>'
      + '<input id="pf-set-bio" maxlength="160" placeholder="' + esc(T('سطر عنك', 'One line about you')) + '" value="' + esc(u.bio || '') + '">'
      + '<label class="pf-acct-row" style="display:block">' + esc(T('التعليم', 'Education')) + '</label>'
      + '<input id="pf-set-edu" maxlength="60" placeholder="' + esc(T('كلية / مدرسة وسنة', 'School or university, year')) + '" value="' + esc(u.education || '') + '">'
      + '<div style="display:flex;gap:8px">'
      + '<div style="flex:1"><label class="pf-acct-row" style="display:block">' + esc(T('السن', 'Age')) + '</label>'
      + '<input id="pf-set-age" type="number" min="13" max="100" inputmode="numeric" value="' + (u.age ? esc(String(u.age)) : '') + '"></div>'
      + '<div style="flex:1.6"><label class="pf-acct-row" style="display:block">' + esc(T('المدينة', 'City')) + '</label>'
      + '<input id="pf-set-city" maxlength="60" value="' + esc(u.city || '') + '"></div></div>'
      + '<label class="pf-acct-row" style="display:block">' + esc(T('مين يشوف بروفايلي', 'Who can see my profile')) + '</label>'
      + '<select id="pf-set-pvis" style="width:100%;padding:12px 14px;border-radius:12px;border:1px solid #22304d;background:#131d33;color:#e8eefc;font-family:inherit;font-size:13.5px">'
      + '<option value="public"' + ((u.pvis || 'public') === 'public' ? ' selected' : '') + '>' + esc(T('الكل', 'Everyone')) + '</option>'
      + '<option value="friends"' + (u.pvis === 'friends' ? ' selected' : '') + '>' + esc(T('أصدقائي بس', 'Friends only')) + '</option></select>'
      + '<label class="pf-acct-row" style="display:block">' + esc(T('لينك الصورة', 'Photo link')) + '</label>'
      + '<input id="pf-set-pic-url" placeholder="https://…" value="' + esc(u.picture || '') + '">'
      + '<label class="pf-acct-row" style="display:flex;align-items:center;gap:8px;margin-top:10px">'
      + '<input type="checkbox" id="pf-set-rr" style="width:auto;margin:0" ' + ((localStorage.getItem('pf-rr') || 'on') === 'off' ? '' : 'checked') + '>'
      + '<span>' + esc(T('علامات القراءة (✓✓) في الشات', 'Read receipts (✓✓) in chat')) + '</span></label>'
      + '<label class="pf-acct-row" style="display:flex;align-items:center;gap:8px;margin-top:10px">'
      + '<input type="checkbox" id="pf-set-snd" style="width:auto;margin:0" ' + ((localStorage.getItem('pf-snd') || 'on') === 'off' ? '' : 'checked') + '>'
      + '<span>' + esc(T('أصوات الشات (رسالة جاية، إرسال، استلام)', 'Chat sounds (incoming, sent, received)')) + '</span></label>'
      + '<button type="button" class="pf-acct-save" id="pf-set-save">' + esc(T('حفظ', 'Save')) + '</button>'
      + '<button type="button" class="pf-acct-out" id="pf-set-reset">' + esc(T('رجّع صورة جوجل', 'Use my Google photo')) + '</button>'
      + '<button type="button" class="pf-acct-out" id="pf-set-hard">' + esc(T('تحديث قوي — امسح الكاش وأعد التحميل', 'Hard refresh — clear cache and reload')) + '</button>'
      + '<div class="pf-acct-msg" id="pf-set-msg"></div>'
      + '</div>';
    document.body.appendChild(wrap); settingsEl = wrap;
    function close() { wrap.remove(); settingsEl = null; }
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    wrap.querySelector('#pf-set-x').onclick = close;
    /* v325: تحديث قوي — يلغي الـservice worker ويمسح كل الكاشات ويعيد التحميل بنسخة جديدة */
    wrap.querySelector('#pf-set-hard').onclick = function () {
      var m = wrap.querySelector('#pf-set-msg');
      m.className = 'pf-acct-msg'; m.textContent = T('بيمسح الكاش…', 'Clearing cache…');
      var delCaches = function () {
        if (!window.caches || !caches.keys) return Promise.resolve();
        return caches.keys().then(function (ks) {
          return Promise.all(ks.map(function (k) { return caches.delete(k); }));
        });
      };
      var go = function () { location.replace(location.pathname + '?fresh=' + Date.now() + (location.hash || '')); };
      var unreg = function () {
        if (!navigator.serviceWorker || !navigator.serviceWorker.getRegistrations) return Promise.resolve();
        return navigator.serviceWorker.getRegistrations().then(function (rs) {
          return Promise.all(rs.map(function (r) { return r.unregister(); }));
        });
      };
      unreg().catch(function () { }).then(delCaches).catch(function () { }).then(go);
    };
    function send(body) {
      var m = wrap.querySelector('#pf-set-msg');
      m.className = 'pf-acct-msg'; m.textContent = T('بيتحفظ…', 'Saving…');
      api('/me/profile', { method: 'POST', body: body }).then(function (r) {
        if (r && r.ok && r.user) {
          state.user = r.user;
          m.className = 'pf-acct-msg ok'; m.textContent = T('اتحفظ ✓', 'Saved ✓');
          var pv = wrap.querySelector('#pf-set-pic');
          if (pv && r.user.picture) pv.innerHTML = '<img src="' + esc(r.user.picture) + '" alt="" referrerpolicy="no-referrer" style="width:74px;height:74px;border-radius:50%;object-fit:cover">';
          render();
        } else {
          m.className = 'pf-acct-msg err'; m.textContent = T('مش قادر أحفظ، جرّب تاني.', 'Could not save, try again.');
        }
      }).catch(function () { m.className = 'pf-acct-msg err'; m.textContent = T('النت قطع؟ جرّب تاني.', 'Network problem? Try again.'); });
    }
    wrap.querySelector('#pf-set-save').onclick = function () {
      send({ name: wrap.querySelector('#pf-set-name').value, bio: wrap.querySelector('#pf-set-bio').value,
        education: wrap.querySelector('#pf-set-edu').value, age: wrap.querySelector('#pf-set-age').value,
        city: wrap.querySelector('#pf-set-city').value, picture: wrap.querySelector('#pf-set-pic-url').value,
        pvis: (wrap.querySelector('#pf-set-pvis') || {}).value || 'public' });
    };
    wrap.querySelector('#pf-set-rr').onchange = function () {
      var on = wrap.querySelector('#pf-set-rr').checked;
      try { localStorage.setItem('pf-rr', on ? 'on' : 'off'); } catch (e) {}
      api('/me/rr', { method: 'POST', body: { on: on } }).then(function () {
        var m = wrap.querySelector('#pf-set-msg');
        m.className = 'pf-acct-msg ok';
        m.textContent = on ? T('علامات القراءة اتفتحت', 'Read receipts on') : T('علامات القراءة اتقفلت', 'Read receipts off');
      }).catch(function () {});
    };
    wrap.querySelector('#pf-set-snd').onchange = function () {
      var on = wrap.querySelector('#pf-set-snd').checked;
      try { localStorage.setItem('pf-snd', on ? 'on' : 'off'); } catch (e) {}
      var m = wrap.querySelector('#pf-set-msg');
      m.className = 'pf-acct-msg ok';
      m.textContent = on ? T('الأصوات اتفتحت', 'Sounds on') : T('الأصوات اتقفلت', 'Sounds off');
      if (on && window.pfFriends && window.pfFriends.preview) { try { window.pfFriends.preview('in'); } catch (e) {} }
    };
    wrap.querySelector('#pf-set-reset').onclick = function () {
      wrap.querySelector('#pf-set-pic-url').value = '';
      send({ picture: '' });
    };
  }

  function signOut() {
    setToken(''); state.user = null; state.open = false; state.msg = '';
    render();
    try { if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect(); } catch (e) {}
  }

  var syncTimer = null;
  function sync() {
    if (!token()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      api('/me/sync', { method: 'POST', body: { days: days() } }).then(function (r) {
        if (r && r.ok && state.user) {
          state.user.points = r.points;
          state.user.streak = r.streak;
          render();
        }
      }).catch(function () {});
    }, 600);
  }

  function boot() {
    style();
    host();
    render();

    var foot = document.createElement('div');
    foot.className = 'pf-acct-foot';
    foot.innerHTML = '<a href="privacy.html">' + esc(T('سياسة الخصوصية', 'Privacy policy')) + '</a>';
    document.body.appendChild(foot);

    if (token()) {
      api('/me').then(function (r) {
        if (r && r.ok && r.user) {
          if (r.token) setToken(r.token);
          state.user = r.user; render(); sync();
        }
      }).catch(function () {});
    }

    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#pf-att-btn') || t.closest('.pf-att-btn') || t.closest('.pf-daily-home')) setTimeout(sync, 1200);
      if (state.open && !t.closest('.pf-acct') && !t.closest('.pf-acct-wrap')) closePanel();
    }, true);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) sync(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && state.open) closePanel(); });

    // the site re-renders its top bar on route changes: keep the button mounted
    new MutationObserver(function () { host(); }).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', function () { host(); });
  }

  window.pfAccount = { close: function () { closePanel(); closeSettings(); }, open: function () { toggle(true); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
