/* عالم صقر — صفحة Cova Chat (page: friends + chat as a real tab)
   Route: #/community. Guests get a sign-in gate; signed-in visitors get the
   friends and chat UI mounted inline (friends.js renders into this page). */
(function () {
  'use strict';
  var API = 'https://saqr-ahmed.ahmedsakr5326.workers.dev';
  var S = { page: null, ready: false };

  function lang() { try { return localStorage.getItem('pf-lang') === 'en' ? 'en' : 'ar'; } catch (e) { return 'ar'; } }
  function T(ar, en) { return lang() === 'en' ? en : ar; }
  function token() { try { return localStorage.getItem('pf-acct-token') || ''; } catch (e) { return ''; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var css = ''
    + '.pf-com{position:fixed;inset:0;z-index:9400;background:linear-gradient(180deg,#0b1220 0%,#0e1729 40%,#0b1220 100%);color:#e8eefc;display:flex;flex-direction:column;font-family:inherit}'
    + '.pf-com-h{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.16);background:linear-gradient(135deg,#4B2DE0,#8B5CF6);position:relative;z-index:2}'
    + '.pf-com-stats{display:flex;gap:6px;align-items:center}'
    + '.pf-com-bell{position:relative;width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,255,255,.24);background:rgba(255,255,255,.16);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:0 0 36px;padding:0}'
    + '.pf-com-bell svg{width:19px;height:19px;fill:#fff}'
    + '.pf-com-belln{position:absolute;top:-5px;inset-inline-end:-5px;min-width:18px;height:18px;border-radius:999px;background:#e11d48;color:#fff;font-size:10.5px;font-weight:800;font-style:normal;display:none;align-items:center;justify-content:center;padding:0 4px;border:1.5px solid #6d3ce0;line-height:1}'
    + '.pf-com-belln:not(:empty){animation:pf-bellpulse 2.4s ease-in-out infinite}'
    + '@keyframes pf-bellpulse{0%,100%{box-shadow:0 0 0 0 rgba(225,29,72,.55)}50%{box-shadow:0 0 0 6px rgba(225,29,72,0)}}'
    + '.pf-com-search{display:flex;align-items:center;gap:8px;margin:10px 12px 2px;padding:0 14px;background:rgba(10,18,32,.92);border:1px solid rgba(96,126,186,.22);border-radius:999px;height:44px;flex:0 0 auto}'
    + '.pf-com-mag{display:flex;align-items:center;justify-content:center;width:18px;height:18px;flex:0 0 18px}'
    + '.pf-com-mag svg{width:18px;height:18px;fill:#7f8da8}'
    + '.pf-com-search input{flex:1;background:transparent;border:0;outline:0;color:#e8eefc;font-size:16px;font-family:inherit;padding:0;min-width:0}'
    + '.pf-com-search input::placeholder{color:#7f8da8}'
    + '.pf-com-search input::-webkit-search-cancel-button{display:none}'
    + '.pf-com-t{min-width:0}'
    + '.pf-com-t span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '@media (max-width:380px){.pf-com-t span{display:none}.pf-com-h{padding:10px 12px}}'
    + '.pf-com-st{background:rgba(27,39,64,.85);border:1px solid rgba(96,126,186,.22);border-radius:999px;padding:5px 10px;font-size:11px;font-weight:800;color:#c8d6ee;display:flex;align-items:center;gap:5px}'
    + '.pf-com-st b{font-size:12.5px;color:#fff}'
    + '.pf-com-st.hot{background:linear-gradient(180deg,#3ea6ff,#2b8ae6);border-color:transparent;color:#03121f}'
    + '.pf-com-st.hot b{color:#03121f}'
    + '.pf-com-back{border:1px solid #22304d;background:#131d33;color:#e8eefc;border-radius:12px;width:36px;height:36px;font-size:20px;line-height:1;cursor:pointer}'
    + '.pf-com-t{flex:1;display:flex;flex-direction:column}'
    + '.pf-com-t b{font-size:16px;letter-spacing:.2px}'
    + '.pf-com-t span{font-size:11.5px;color:#8fa0c0}'
    + '.pf-com-ico{width:38px;height:38px;border-radius:12px;background:rgba(255,255,255,.18);box-shadow:inset 0 0 0 1px rgba(255,255,255,.28);display:flex;align-items:center;justify-content:center}'
    + '.pf-com-ico svg{width:22px;height:22px;fill:#fff;color:#fff}'
    + '.pf-com-ico img{width:26px;height:26px;display:block}'
    + '.pf-com-b{flex:1;overflow-y:auto;padding:14px 12px 20px;max-width:560px;width:100%;margin:0 auto;background-image:radial-gradient(120% 80% at 85% 0%,rgba(139,92,246,.30),rgba(75,45,224,.10) 45%,transparent 70%),linear-gradient(180deg,#120C2C,#1B1440);background-size:cover;background-position:center}'
    + '.pf-gate{background:rgba(27,20,64,.72);border:1px solid rgba(139,92,246,.35);border-radius:18px;padding:22px 18px;text-align:center;margin-top:8vh;backdrop-filter:blur(6px)}'
    + '.pf-gate h3{margin:0 0 8px;font-size:17px;color:#F4F2FF}'
    + '.pf-gate p{color:#D9D2FB;font-size:13px;line-height:1.9;margin:0 0 16px}'
    + '.pf-gate button{background:#8B5CF6;color:#fff;border:0;border-radius:14px;padding:12px 20px;font-size:14px;font-weight:800;cursor:pointer;font-family:inherit}'
    + '.pf-gate .pf-gate-note{font-size:11.5px;color:#B9AEE6;margin-top:12px}'
    + 'html[data-theme="light"] .pf-gate{background:rgba(255,255,255,.94);border-color:rgba(75,45,224,.22);box-shadow:0 10px 30px rgba(27,20,64,.08)}'
    + 'html[data-theme="light"] .pf-gate h3{color:#1B1440}'
    + 'html[data-theme="light"] .pf-gate p{color:#2c5a61}'
    + 'html[data-theme="light"] .pf-gate .pf-gate-note{color:#4a7a80}'
    + 'html[data-theme="light"] .pf-com-h{border-bottom-color:rgba(27,20,64,.12)}'
    + '#pf-hero3{display:flex;justify-content:center;align-items:stretch;gap:10px;width:100%;margin:16px 0 6px;flex-wrap:nowrap}'
    + '.pf-sq{flex:1 1 0;max-width:118px;min-width:0;aspect-ratio:1/1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;border-radius:22px;color:#fff;text-decoration:none;font-weight:800;font-size:12.5px;line-height:1.25;text-align:center;padding:8px 6px;border:1px solid rgba(255,255,255,.18)}'
    + '.pf-sq svg{width:26px;height:26px;fill:#fff;flex:0 0 26px}'
    + '.pf-sq img{width:30px;height:30px;display:block;flex:0 0 30px}'
    + '@media (max-width:380px){.pf-sq{border-radius:18px;font-size:11.5px;gap:5px}.pf-sq svg{width:22px;height:22px;flex:0 0 22px}.pf-sq img{width:26px;height:26px;flex:0 0 26px}}'
    + '@media (min-width:900px){.pf-com-b{max-width:100%;padding:22px 32px 28px}.pf-com-in,.pf-gate{max-width:980px;margin-inline:auto}}'
    + '.pf-hero-btn{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-width:112px;height:112px;padding:12px;border-radius:24px;text-decoration:none;font-weight:800;font-size:14px;line-height:1.2;color:#fff;background:linear-gradient(150deg,#6c4cf1,#9b6bff);box-shadow:0 14px 34px rgba(108,76,241,.38),inset 0 1px 0 rgba(255,255,255,.25);flex:0 0 auto;border:1px solid rgba(255,255,255,.16)}'
    + '.pf-hero-btn svg{width:26px;height:26px}'
    + '@media (max-width:430px){.pf-hero-btn{min-width:96px;height:96px;font-size:13px;border-radius:22px}.pf-hero-btn svg{width:24px;height:24px}}'
    + '.pf-hero-btn svg{width:18px;height:18px;fill:currentColor}';

  function style() {
    if (document.getElementById('pf-com-css')) return;
    var s = document.createElement('style'); s.id = 'pf-com-css'; s.textContent = css; document.head.appendChild(s);
  }

  var MAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 3a7.5 7.5 0 1 0 4.6 13.4l4.2 4.2 1.4-1.4-4.2-4.2A7.5 7.5 0 0 0 10.5 3zm0 2a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11z"/></svg>';
  /* لوجو كوفا شات: فقاعة كلام وفيها حرف C — مش أيقونة شخص عامة */
  /* لوجو Cova Chat كونسبت B: فقاعتين متداخلتين بنقط — ملف واحد مستخدم في كل مكان */
  var LOGO_SRC = 'photos/cova-logo.svg?v=288';
  var ICON = '<img class="pf-com-logo" src="' + LOGO_SRC + '" alt="" width="22" height="22">';

  function page() {
    if (S.page) return S.page;
    var el = document.createElement('div');
    el.className = 'pf-com';
    el.innerHTML = '<div class="pf-com-h">'
      + '<button class="pf-com-back" id="pf-com-back" aria-label="back">‹</button>'
      + '<div class="pf-com-ico">' + ICON + '</div>'
      + '<div class="pf-com-t"><b>' + 'Cova Chat' + '</b><span>' + esc(T('أصدقاؤك وشاتك في مكان واحد', 'Your friends and chats in one place')) + '</span></div>'
      + '<button class="pf-com-bell" id="pf-com-bell" aria-label="' + esc(T('الإشعارات', 'Notifications')) + '" title="' + esc(T('الإشعارات', 'Notifications')) + '">'
      + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6a6.4 6.4 0 0 0-6.4 6.4v3.1L4 14.7a1.1 1.1 0 0 0 1 1.6h14a1.1 1.1 0 0 0 1-1.6l-1.6-2.6V9A6.4 6.4 0 0 0 12 2.6zm0 18.8a2.7 2.7 0 0 0 2.6-2.1H9.4A2.7 2.7 0 0 0 12 21.4z"/></svg>'
      + '<i class="pf-com-belln" id="pf-com-belln"></i></button>'
      + '<div class="pf-com-stats" id="pf-com-stats"></div>'
      + '</div><div class="pf-com-b" id="pf-com-body"></div>';
    document.body.appendChild(el);
    try { S.prevTitle = document.title; document.title = 'Cova Chat | ' + (lang() === 'en' ? 'Ahmed Sakr' : 'أحمد صقر'); } catch (e) {}
    el.querySelector('#pf-com-back').onclick = function () { leave(); };
    var bell = el.querySelector('#pf-com-bell');
    if (bell) bell.onclick = function () {
      if (window.pfFriends && window.pfFriends.notifs) window.pfFriends.notifs();
      else if (window.pfAccount && window.pfAccount.open) window.pfAccount.open();
    };
    if (window.pfFriends && window.pfFriends.notifRefresh) setTimeout(function () { window.pfFriends.notifRefresh(); }, 800);
    S.page = el;
    return el;
  }

  function leave() {
    if (window.pfFriends && window.pfFriends.detach) { try { window.pfFriends.detach(); } catch (e) {} }
    if (S.page) { S.page.remove(); S.page = null; }
    if (S.prevTitle) { try { document.title = S.prevTitle; } catch (e) {} S.prevTitle = ''; }
    fitEl = null;
    if (location.hash.indexOf('#/community') === 0) {
      history.replaceState(null, '', location.pathname + location.search);
    }
  }

  function gate(body) {
    body.innerHTML = '<div class="pf-gate">'
      + '<h3>' + esc(T('Cova Chat محتاج حساب', 'Cova Chat needs an account')) + '</h3>'
      + '<p>' + esc(T('سجّل بجوجل الأول عشان تلاقي أصحابك، تبعتلهم طلبات صداقة، وتتكلم معاهم. النقط والسلسلة بتاعتك هتفضل معاك على كل أجهزتك.', 'Sign in with Google first to find your friends, send requests and chat. Your points and streak follow you on every device.')) + '</p>'
      + '<button id="pf-gate-in">' + esc(T('سجّل الدخول بجوجل', 'Sign in with Google')) + '</button>'
      + '<div class="pf-gate-note">' + esc(T('بعد ما تسجّل هتدخل هنا على طول.', 'Once you sign in you land right here.')) + '</div>'
      + '</div>';
    body.querySelector('#pf-gate-in').onclick = function () {
      if (window.pfAccount && window.pfAccount.open) window.pfAccount.open();
    };
  }

  var fitEl = null;
  function offsetIn(el, root) {
    var y = 0;
    while (el && el !== root) { y += el.offsetTop || 0; el = el.offsetParent; }
    return y;
  }
  function fitHost(host) {
    if (!host) return;
    fitEl = host;
    var vv = window.visualViewport;
    var vh = vv ? vv.height : window.innerHeight;
    var root = host.closest ? host.closest('.pf-com') : null;
    var top = root ? offsetIn(host, root) : host.getBoundingClientRect().top;
    var h = Math.round(vh - top - 14);
    if (h < 320) h = 320;
    host.style.height = h + 'px';
  }
  function watchFit() {
    if (!window.visualViewport || watchFit.on) return;
    watchFit.on = true;
    var go = function () { if (fitEl && document.body.contains(fitEl)) fitHost(fitEl); };
    window.visualViewport.addEventListener('resize', go);
    window.visualViewport.addEventListener('scroll', go);
  }

  function mountFriends(body) {
    if (!window.pfFriends || !window.pfFriends.attach) return false;
    var host = document.createElement('div');
    host.style.cssText = 'display:flex;flex-direction:column;height:calc(100dvh - 160px);min-height:340px;background:#0f1728;border:1px solid #22304d;border-radius:18px;overflow:hidden';
    host.innerHTML = '<div class="pf-com-search"><span class="pf-com-mag">' + MAG + '</span>'
      + '<input id="pf-com-q" type="search" autocomplete="off" enterkeyhint="search" placeholder="' + esc(T('ابحث عن شخص أو إيميل', 'Search a person or email')) + '"></div>'
      + '<div class="pf-fr-tabs" id="pf-fr-tabs" style="display:flex"></div><div class="pf-fr-body" id="pf-fr-body" style="flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:8px 12px 14px"></div>';
    body.innerHTML = '';
    body.appendChild(host);
    fitHost(host);
    try { window.pfFriends.attach(host); } catch (e) { return false; }
    var q = host.querySelector('#pf-com-q');
    if (q) {
      var tmr = null;
      q.addEventListener('input', function () {
        var v = q.value;
        clearTimeout(tmr);
        tmr = setTimeout(function () { if (window.pfFriends && window.pfFriends.search) window.pfFriends.search(v); }, 280);
      });
      q.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { clearTimeout(tmr); e.preventDefault(); if (window.pfFriends && window.pfFriends.search) window.pfFriends.search(q.value); }
      });
    }
    watchFit();
    return true;
  }

  function paintStats(d) {
    var box = S.page && S.page.querySelector('#pf-com-stats');
    if (!box) return;
    d = d || { friends: 0, unread: 0, incoming: 0 };
    var nf = function (n) { n = Number(n || 0); if (!isFinite(n)) return '0'; if (Math.abs(n) < 1000) return String(Math.round(n)); if (Math.abs(n) < 1e6) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K'; return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M'; };
    var hot = (d.unread || 0) + (d.incoming || 0);
    box.innerHTML = '<span class="pf-com-st"><b>' + esc(nf(d.friends)) + '</b>' + esc(T('صديق', 'friends')) + '</span>'
      + (hot ? '<span class="pf-com-st hot"><b>' + esc(nf(hot)) + '</b>' + esc(T('جديد', 'new')) + '</span>' : '');
  }
  if (typeof window !== 'undefined') window.addEventListener('pf-fr-data', function (e) { paintStats(e && e.detail); });

  function render() {
    style();
    var el = page();
    var body = el.querySelector('#pf-com-body');
    paintStats(null);
    if (!token()) return gate(body);
    if (!mountFriends(body)) {
      body.innerHTML = '<div class="pf-gate"><h3>' + esc(T('لحظة…', 'One moment…')) + '</h3></div>';
      setTimeout(render, 600);
      return;
    }
    // if the visitor signs in from the gate while the page is open, swap in the app
    if (!S.watch) {
      S.watch = setInterval(function () {
        if (token() && S.page && !S.page.querySelector('.pf-fr-tabs')) { clearInterval(S.watch); S.watch = null; render(); }
      }, 1500);
    }
  }

  /* homepage entry point: a second button beside «ابدأ من الأكاديمية» */
  var CHAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C6.9 3 3 6.5 3 10.8c0 2.3 1.2 4.4 3.2 5.8L5.4 20l3.6-1.6c1 .2 2 .4 3 .4 5.1 0 9-3.5 9-7.9S17.1 3 12 3zm-3.2 9.1a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4zm3.2 0a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4zm3.2 0a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4z"/></svg>';

  var ICON_CAP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 1 8l11 5 9-4.1V15h2V8L12 3zM5 12.6V17c0 1.9 3.1 3.5 7 3.5s7-1.6 7-3.5v-4.4l-7 3.2-7-3.2z"/></svg>';
  var ICON_PAD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 6h9A4.5 4.5 0 0 1 21 10.5v3A4.5 4.5 0 0 1 16.5 18c-1.3 0-2.4-.6-3.2-1.6l-.7-.9h-1.2l-.7.9A4 4 0 0 1 7.5 18 4.5 4.5 0 0 1 3 13.5v-3A4.5 4.5 0 0 1 7.5 6zM8 9v1.6H6.4v1.8H8V14h1.8v-1.6h1.6v-1.8H9.8V9H8zm7.6 1.2a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zm2.2 2.6a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z"/></svg>';

  function findBtn(txt) {
    var list = document.querySelectorAll('a,button');
    for (var i = 0; i < list.length; i++) {
      if ((list[i].innerText || '').trim().indexOf(txt) === 0) return list[i];
    }
    return null;
  }

  function square(href, label, icon, bg, shadow) {
    var a = document.createElement('a');
    a.className = 'pf-sq';
    a.href = href;
    a.style.background = bg;
    a.style.boxShadow = shadow;
    a.innerHTML = icon + '<span>' + esc(label) + '</span>';
    return a;
  }

  function heroButton() {
    var acad = findBtn('ابدأ من الأكاديمية') || findBtn('الأكاديمية');
    var tools = findBtn('الأدوات والألعاب');
    if (!acad || !tools) return;
    if (document.getElementById('pf-hero3')) return;
    var row = document.createElement('div');
    row.id = 'pf-hero3';
    var com = square('#/community', 'Cova Chat', ICON, 'linear-gradient(150deg,#4B2DE0,#8B5CF6)', '0 14px 30px rgba(75,45,224,.34)');
    var t2 = square(tools.getAttribute('href') || '#', T('الأدوات والألعاب', 'Tools & games'), ICON_PAD, 'linear-gradient(150deg,#0e8a9e,#16b9cf)', '0 14px 30px rgba(14,138,158,.3)');
    var a2 = square(acad.getAttribute('href') || '#', T('الأكاديمية', 'Academy'), ICON_CAP, 'linear-gradient(150deg,#1f5fd0,#3f8bff)', '0 14px 30px rgba(31,95,208,.3)');
    row.appendChild(com); row.appendChild(t2); row.appendChild(a2);
    var host = acad.parentNode;
    if (host && host.parentNode) host.parentNode.insertBefore(row, host.nextSibling);
    else if (host) host.appendChild(row);
    acad.style.display = 'none';
    tools.style.display = 'none';
  }

  function route() {
    if (location.hash.indexOf('#/community') === 0) render();
    else if (S.page) leave();
  }

  function boot() {
    style();
    window.addEventListener('hashchange', route);
    setTimeout(route, 400);
    new MutationObserver(function () { heroButton(); }).observe(document.body, { childList: true, subtree: true });
    setInterval(heroButton, 4000);
    window.pfCommunity = { open: function () { location.hash = '#/community'; }, close: leave };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
