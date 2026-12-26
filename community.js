/* عالم صقر — صفحة «المجتمع» (community page: friends + chat as a real tab)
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
    + '.pf-com{position:fixed;inset:0;z-index:8200;background:linear-gradient(180deg,#0b1220 0%,#0e1729 40%,#0b1220 100%);color:#e8eefc;display:flex;flex-direction:column;font-family:inherit}'
    + '.pf-com-h{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid rgba(62,166,255,.18);background:rgba(11,18,32,.9)}'
    + '.pf-com-back{border:1px solid #22304d;background:#131d33;color:#e8eefc;border-radius:12px;width:36px;height:36px;font-size:20px;line-height:1;cursor:pointer}'
    + '.pf-com-t{flex:1;display:flex;flex-direction:column}'
    + '.pf-com-t b{font-size:16px;letter-spacing:.2px}'
    + '.pf-com-t span{font-size:11.5px;color:#8fa0c0}'
    + '.pf-com-ico{width:38px;height:38px;border-radius:12px;background:linear-gradient(135deg,#3ea6ff,#7ee787);display:flex;align-items:center;justify-content:center}'
    + '.pf-com-ico svg{width:22px;height:22px;fill:#04121f}'
    + '.pf-com-b{flex:1;overflow-y:auto;padding:14px 12px 20px;max-width:560px;width:100%;margin:0 auto}'
    + '.pf-gate{background:#121a2e;border:1px solid #22304d;border-radius:18px;padding:22px 18px;text-align:center;margin-top:8vh}'
    + '.pf-gate h3{margin:0 0 8px;font-size:17px}'
    + '.pf-gate p{color:#a7b4d0;font-size:13px;line-height:1.9;margin:0 0 16px}'
    + '.pf-gate button{background:#3ea6ff;color:#04121f;border:0;border-radius:14px;padding:12px 20px;font-size:14px;font-weight:800;cursor:pointer;font-family:inherit}'
    + '.pf-gate .pf-gate-note{font-size:11.5px;color:#7f8da8;margin-top:12px}'
    + '.pf-hero-btn{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-width:112px;height:112px;padding:12px;border-radius:24px;text-decoration:none;font-weight:800;font-size:14px;line-height:1.2;color:#fff;background:linear-gradient(150deg,#6c4cf1,#9b6bff);box-shadow:0 14px 34px rgba(108,76,241,.38),inset 0 1px 0 rgba(255,255,255,.25);flex:0 0 auto;border:1px solid rgba(255,255,255,.16)}'
    + '.pf-hero-btn svg{width:26px;height:26px}'
    + '@media (max-width:430px){.pf-hero-btn{min-width:96px;height:96px;font-size:13px;border-radius:22px}.pf-hero-btn svg{width:24px;height:24px}}'
    + '.pf-hero-btn svg{width:18px;height:18px;fill:currentColor}';

  function style() {
    if (document.getElementById('pf-com-css')) return;
    var s = document.createElement('style'); s.id = 'pf-com-css'; s.textContent = css; document.head.appendChild(s);
  }

  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5z"/></svg>';

  function page() {
    if (S.page) return S.page;
    var el = document.createElement('div');
    el.className = 'pf-com';
    el.innerHTML = '<div class="pf-com-h">'
      + '<button class="pf-com-back" id="pf-com-back" aria-label="back">‹</button>'
      + '<div class="pf-com-ico">' + ICON + '</div>'
      + '<div class="pf-com-t"><b>' + esc(T('المجتمع', 'Community')) + '</b><span>' + esc(T('أصدقاؤك وشاتك في مكان واحد', 'Your friends and chats in one place')) + '</span></div>'
      + '</div><div class="pf-com-b" id="pf-com-body"></div>';
    document.body.appendChild(el);
    el.querySelector('#pf-com-back').onclick = function () { leave(); };
    S.page = el;
    return el;
  }

  function leave() {
    if (window.pfFriends && window.pfFriends.detach) { try { window.pfFriends.detach(); } catch (e) {} }
    if (S.page) { S.page.remove(); S.page = null; }
    if (location.hash.indexOf('#/community') === 0) {
      history.replaceState(null, '', location.pathname + location.search);
    }
  }

  function gate(body) {
    body.innerHTML = '<div class="pf-gate">'
      + '<h3>' + esc(T('المجتمع محتاج حساب', 'Community needs an account')) + '</h3>'
      + '<p>' + esc(T('سجّل بجوجل الأول عشان تلاقي أصحابك، تبعتلهم طلبات صداقة، وتتكلم معاهم. النقط والسلسلة بتاعتك هتفضل معاك على كل أجهزتك.', 'Sign in with Google first to find your friends, send requests and chat. Your points and streak follow you on every device.')) + '</p>'
      + '<button id="pf-gate-in">' + esc(T('سجّل الدخول بجوجل', 'Sign in with Google')) + '</button>'
      + '<div class="pf-gate-note">' + esc(T('بعد ما تسجّل هتدخل هنا على طول.', 'Once you sign in you land right here.')) + '</div>'
      + '</div>';
    body.querySelector('#pf-gate-in').onclick = function () {
      if (window.pfAccount && window.pfAccount.open) window.pfAccount.open();
    };
  }

  function mountFriends(body) {
    if (!window.pfFriends || !window.pfFriends.attach) return false;
    var host = document.createElement('div');
    host.style.cssText = 'display:flex;flex-direction:column;min-height:60vh;background:#0f1728;border:1px solid #22304d;border-radius:18px;overflow:hidden';
    host.innerHTML = '<div class="pf-fr-tabs" id="pf-fr-tabs" style="display:flex"></div><div class="pf-fr-body" id="pf-fr-body" style="flex:1;overflow:visible;padding:8px 12px 14px"></div>';
    body.innerHTML = '';
    body.appendChild(host);
    try { window.pfFriends.attach(host); } catch (e) { return false; }
    return true;
  }

  function render() {
    style();
    var el = page();
    var body = el.querySelector('#pf-com-body');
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

  function heroButton() {
    var target = null;
    var btns = document.querySelectorAll('a,button');
    for (var i = 0; i < btns.length; i++) {
      var t = (btns[i].innerText || '').trim();
      if (t.indexOf('ابدأ من الأكاديمية') === 0) { target = btns[i]; break; }
    }
    if (!target || !target.parentNode) return;
    if (document.getElementById('pf-com-btn')) return;
    var row = target.parentNode;
    var wrap = document.createElement('div');
    wrap.id = 'pf-com-wrap';
    wrap.style.cssText = 'display:flex;justify-content:center;width:100%;margin:14px 0 4px';
    var b = document.createElement('a');
    b.id = 'pf-com-btn';
    b.href = '#/community';
    b.className = 'pf-hero-btn';
    b.innerHTML = CHAT + '<span>' + esc(T('المجتمع', 'Community')) + '</span>';
    wrap.appendChild(b);
    if (row.parentNode) row.parentNode.insertBefore(wrap, row.nextSibling);
    else row.appendChild(wrap);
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
