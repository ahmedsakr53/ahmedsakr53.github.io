/* عالم صقر — حساب اختياري بجوجل (Sakr World optional Google account)
   Self-contained: injects a small account chip + a privacy link, and syncs
   points/streak with the worker. If anything fails, the site keeps working. */
(function () {
  'use strict';
  var API = 'https://saqr-ahmed.ahmedsakr5326.workers.dev';
  var CLIENT_ID = '1067455892861-s763onpn6qms6tsdq39k7f3h6lqgfrg0.apps.googleusercontent.com';
  var TOKEN_KEY = 'pf-acct-token';
  var DAYS_KEY = 'pf-acad-att';
  var state = { user: null, busy: false, open: false };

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
      if (r.status === 401) { setToken(''); state.user = null; render(); }
      return r.json().catch(function () { return {}; });
    });
  }

  /* ---------- styles ---------- */
  var css = ''
    + '.pf-acct{position:fixed;inset-inline-start:14px;bottom:14px;z-index:9000;font-family:inherit;direction:inherit}'
    + '.pf-acct-btn{display:flex;align-items:center;gap:8px;background:rgba(18,26,46,.92);color:#e8eefc;border:1px solid #22304d;border-radius:999px;padding:8px 14px;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 6px 24px rgba(0,0,0,.35);backdrop-filter:blur(6px)}'
    + '.pf-acct-btn:hover{border-color:#3ea6ff}'
    + '.pf-acct-av{width:26px;height:26px;border-radius:50%;object-fit:cover;border:1px solid #22304d;background:#22304d}'
    + '.pf-acct-panel{position:absolute;inset-inline-start:0;bottom:56px;width:288px;background:#121a2e;color:#e8eefc;border:1px solid #22304d;border-radius:16px;padding:14px;box-shadow:0 18px 50px rgba(0,0,0,.45)}'
    + '.pf-acct-panel h4{margin:0 0 10px;font-size:14px;display:flex;align-items:center;gap:8px}'
    + '.pf-acct-row{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px;color:#a7b4d0;margin:6px 0}'
    + '.pf-acct-row b{color:#e8eefc;font-size:14px}'
    + '.pf-acct input{width:100%;background:#0b1020;border:1px solid #22304d;border-radius:10px;color:#e8eefc;padding:8px 10px;font-size:13px;margin:4px 0 8px}'
    + '.pf-acct-save,.pf-acct-out{width:100%;border-radius:10px;padding:8px 10px;font-size:13px;font-weight:700;cursor:pointer;border:1px solid #22304d;background:#1b2740;color:#e8eefc;margin-top:6px}'
    + '.pf-acct-save{background:#3ea6ff;color:#04121f;border-color:#3ea6ff}'
    + '.pf-acct-link{display:block;text-align:center;margin-top:10px;font-size:12px;color:#a7b4d0;text-decoration:none}'
    + '.pf-acct-link:hover{color:#3ea6ff}'
    + '.pf-acct-g{width:16px;height:16px;border-radius:50%;background:#fff;color:#4285f4;display:inline-flex;align-items:center;justify-content:center;font-weight:900;font-size:11px}'
    + '.pf-acct-note{font-size:11.5px;color:#a7b4d0;margin-top:8px;line-height:1.6}'
    + '.pf-acct-foot{display:block;text-align:center;padding:18px 10px 26px;font-size:12px;color:#a7b4d0}'
    + '.pf-acct-foot a{color:inherit;text-decoration:underline}';

  function style() {
    if (document.getElementById('pf-acct-css')) return;
    var s = document.createElement('style');
    s.id = 'pf-acct-css';
    s.textContent = css;
    document.head.appendChild(s);
  }

  /* ---------- render ---------- */
  var box;
  function render() {
    if (!box) return;
    var u = state.user;
    var inner;
    if (!u) {
      inner = '<button class="pf-acct-btn" id="pf-acct-open"><span class="pf-acct-g">G</span>' + esc(T('تسجيل الدخول', 'Sign in')) + '</button>';
      box.innerHTML = inner;
      box.querySelector('#pf-acct-open').onclick = function () { toggle(true); };
      return;
    }
    var av = u.picture ? '<img class="pf-acct-av" src="' + esc(u.picture) + '" alt="" referrerpolicy="no-referrer">' : '<span class="pf-acct-av"></span>';
    inner = '<button class="pf-acct-btn" id="pf-acct-open">' + av + '<span>' + esc(u.name || '') + '</span></button>';
    if (state.open) {
      inner += '<div class="pf-acct-panel">'
        + '<h4>' + av + esc(u.name || '') + '</h4>'
        + '<div class="pf-acct-row"><span>' + esc(T('النقط', 'Points')) + '</span><b>' + (u.points || 0) + '</b></div>'
        + '<div class="pf-acct-row"><span>' + esc(T('سلسلة الأيام', 'Streak')) + '</span><b>' + (u.streak || 0) + '</b></div>'
        + '<label class="pf-acct-row" style="display:block">' + esc(T('اسمك على الموقع', 'Your display name')) + '</label>'
        + '<input id="pf-acct-name" maxlength="40" value="' + esc(u.name || '') + '">'
        + '<button class="pf-acct-save" id="pf-acct-save">' + esc(T('حفظ الاسم', 'Save name')) + '</button>'
        + '<button class="pf-acct-out" id="pf-acct-out">' + esc(T('تسجيل الخروج', 'Sign out')) + '</button>'
        + '<div class="pf-acct-note">' + esc(T('النقط والسلسلة بيتزامنوا مع حسابك على كل أجهزتك.', 'Your points and streak sync with your account on every device.')) + '</div>'
        + '<a class="pf-acct-link" href="privacy.html">' + esc(T('سياسة الخصوصية', 'Privacy policy')) + '</a>'
        + '</div>';
    }
    box.innerHTML = inner;
    box.querySelector('#pf-acct-open').onclick = function () { toggle(!state.open); };
    if (state.open) {
      var sv = box.querySelector('#pf-acct-save');
      if (sv) sv.onclick = saveName;
      var ou = box.querySelector('#pf-acct-out');
      if (ou) ou.onclick = signOut;
    }
  }

  function toggle(v) {
    state.open = !!v;
    render();
    if (state.open && !state.user) mountGoogle();
  }

  /* ---------- google ---------- */
  function loadGis(cb) {
    if (window.google && window.google.accounts && window.google.accounts.id) return cb();
    var s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = cb;
    s.onerror = function () {};
    document.head.appendChild(s);
  }

  function mountGoogle() {
    loadGis(function () {
      try {
        google.accounts.id.initialize({ client_id: CLIENT_ID, callback: onCredential, auto_select: false, ux_mode: 'popup' });
        var holder = document.createElement('div');
        holder.style.marginTop = '10px';
        holder.style.display = 'flex';
        holder.style.justifyContent = 'center';
        var p = document.querySelector('.pf-acct-panel');
        if (!p) {
          p = document.createElement('div');
          p.className = 'pf-acct-panel';
          p.innerHTML = '<h4>' + esc(T('حسابك في عالم صقر', 'Your Sakr World account')) + '</h4>'
            + '<div class="pf-acct-note">' + esc(T('سجّل بجوجل عشان النقط والسلسلة يفضلوا معاك على أي جهاز. الاسم وصورة البروفايل بس اللي بيوصلنا.', 'Sign in with Google so your points and streak follow you across devices. We only receive your name and profile photo.')) + '</div>';
          box.appendChild(p);
        }
        p.appendChild(holder);
        google.accounts.id.renderButton(holder, { theme: 'filled_blue', size: 'large', shape: 'pill', text: 'signin_with', locale: lang() === 'en' ? 'en' : 'ar' });
      } catch (e) {}
    });
  }

  function onCredential(resp) {
    if (!resp || !resp.credential) return;
    state.busy = true;
    api('/auth/google', { method: 'POST', body: { credential: resp.credential } })
      .then(function (r) {
        state.busy = false;
        if (r && r.ok && r.token) {
          setToken(r.token);
          state.user = r.user;
          state.open = true;
          render();
          sync();
        }
      })
      .catch(function () { state.busy = false; });
  }

  /* ---------- profile + sync ---------- */
  function saveName() {
    var el = document.getElementById('pf-acct-name');
    if (!el) return;
    var v = (el.value || '').trim();
    if (v.length < 2) return;
    api('/me/profile', { method: 'POST', body: { name: v } }).then(function (r) {
      if (r && r.ok && r.user) { state.user.name = r.user.name; render(); }
    }).catch(function () {});
  }

  function signOut() {
    setToken('');
    state.user = null;
    state.open = false;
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
    box = document.createElement('div');
    box.className = 'pf-acct';
    document.body.appendChild(box);

    var foot = document.createElement('div');
    foot.className = 'pf-acct-foot';
    foot.innerHTML = '<a href="privacy.html">' + esc(T('سياسة الخصوصية', 'Privacy policy')) + '</a>';
    document.body.appendChild(foot);

    render();

    if (token()) {
      api('/me').then(function (r) {
        if (r && r.ok && r.user) { state.user = r.user; render(); sync(); }
      }).catch(function () {});
    }

    // keep the account in step with check-ins and daily answers
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#pf-att-btn') || t.closest('.pf-att-btn') || t.closest('.pf-daily-home')) setTimeout(sync, 1200);
    }, true);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) sync(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
