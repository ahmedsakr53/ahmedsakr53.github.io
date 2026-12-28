/* عالم صقر — الأصدقاء والشات (friends + chat, phase 2/3)
   Depends on the account session from accounts.js (localStorage pf-acct-token). */
(function () {
  'use strict';
  var API = 'https://saqr-ahmed.ahmedsakr5326.workers.dev';
  var S = { data: null, tab: 'friends', chat: null, msgs: [], lastId: 0, timer: null, unread: 0, open: false, el: null, people: {}, search: null };

  function lang() { try { return localStorage.getItem('pf-lang') === 'en' ? 'en' : 'ar'; } catch (e) { return 'ar'; } }
  function T(ar, en) { return lang() === 'en' ? en : ar; }
  function token() { try { return localStorage.getItem('pf-acct-token') || ''; } catch (e) { return ''; } }
  function covaCfgLocal() {
    try { return JSON.parse(localStorage.getItem('pf-cova-cfg') || '{}') || {}; } catch (e) { return {}; }
  }
  // ألوان فقاعات الشات بتيجي من البانل (الوارد رمادي، الصادر أزرق افتراضيًا)
  function applyCovaColors() {
    var c = covaCfgLocal();
    var root = document.querySelector('.pf-fr');
    if (!root) return;
    if (/^#[0-9a-fA-F]{6}$/.test(c.inColor || '')) root.style.setProperty('--cova-in', c.inColor);
    if (/^#[0-9a-fA-F]{6}$/.test(c.outColor || '')) root.style.setProperty('--cova-out', c.outColor);
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function api(path, opts) {
    opts = opts || {};
    var h = { 'content-type': 'application/json' };
    var t = token();
    if (t) h.Authorization = 'Bearer ' + t;
    return fetch(API + path, { method: opts.method || 'GET', headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }); });
  }
  function fmtN(n) {
    n = Number(n || 0);
    if (!isFinite(n)) return '0';
    var a = Math.abs(n);
    if (a < 1000) return String(Math.round(n));
    if (a < 1e6) { var k = n / 1000; return (Math.abs(k) >= 100 ? String(Math.round(k)) : k.toFixed(1).replace(/\.0$/, '')) + 'K'; }
    var m = n / 1e6;
    return (Math.abs(m) >= 100 ? String(Math.round(m)) : m.toFixed(1).replace(/\.0$/, '')) + 'M';
  }
  function initial(name) {
    var t = String(name || '')
      .replace(/[\u200b-\u200f\u061c\u064b-\u0652\u0670\u0640]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!t) return '?';
    var w = t.split(' ')[0] || t;
    // «كريم» → ك، «المصري» → م: نشيل «ال» التعريف قبل ما ناخد أول حرف
    var bare = w.replace(/^ال/, '');
    if (Array.from(bare).length >= 1 && bare !== w) w = bare;
    var ch = Array.from(w)[0] || '';
    return ch;
  }
  function av(pic, name, size) {
    var s = 'width:' + size + 'px;height:' + size + 'px;border-radius:50%;object-fit:cover;flex:0 0 ' + size + 'px;background:#22304d';
    return pic ? '<img src="' + esc(pic) + '" alt="" referrerpolicy="no-referrer" style="' + s + '">'
      : '<span style="' + s + ';display:inline-flex;align-items:center;justify-content:center;font-weight:800;color:#9fb0d0">' + esc(initial(name) || '?') + '</span>';
  }
  function timeOf(iso) {
    try {
      var d = new Date(iso.indexOf('Z') > -1 || iso.indexOf('+') > -1 ? iso : iso + 'Z');
      return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }

  /* v343: ستايل الإشعارات (صف + توست) */
  var NOTIF_CSS = ''
    + '.pf-fr-nrow{display:flex;align-items:center;gap:10px;width:100%;margin:0 0 10px;padding:12px 14px;border-radius:16px;border:1px solid rgba(139,92,246,.42);background:rgba(139,92,246,.16);color:#EDE9FE;cursor:pointer;font:inherit;text-align:start}'
    + '.pf-fr-nrow svg{width:20px;height:20px;fill:#C4B5FD;flex:0 0 20px}'
    + '.pf-fr-nrow-t{flex:1;font-weight:700;font-size:14px}'
    + '.pf-fr-nrow-n{min-width:22px;height:22px;border-radius:999px;background:#e11d48;color:#fff;font-size:12px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;padding:0 6px}'
    + '.pf-fr-nrow-g{display:inline-flex;align-items:center;flex:0 0 18px}'
    + '.pf-fr-nrow-g svg{width:18px;height:18px;fill:#A78BFA}'
    + '.pf-fr-nrow:active{transform:scale(.995);background:rgba(139,92,246,.24)}'
    + '.pf-notif-toast{position:fixed;inset-inline:12px;bottom:78px;z-index:2147483000;display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:16px;background:#141a2b;color:#E9EDF7;border:1px solid rgba(139,92,246,.5);box-shadow:0 18px 44px rgba(0,0,0,.45);font:600 13.5px/1.45 Tajawal,system-ui,sans-serif;cursor:pointer;transform:translateY(16px);opacity:0;transition:transform .28s,opacity .28s;max-width:520px;margin-inline:auto}'
    + '.pf-notif-toast.on{transform:none;opacity:1}'
    + '.pf-notif-toast .pf-nt-t{flex:1;min-width:0}'
    + '.pf-notif-toast .pf-nt-n{min-width:22px;height:22px;border-radius:999px;background:#e11d48;color:#fff;font-size:12px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;padding:0 6px}'
    + '.pf-nt-dot{width:12px;height:12px;border-radius:50%;background:#8B5CF6;flex:0 0 12px;margin:11px}'
    + '';
  var css = ''
    + '.pf-fr-ov{position:fixed;left:0;right:0;top:0;bottom:0;background:rgba(4,8,18,.62);z-index:9500;display:flex;align-items:flex-end;justify-content:center;backdrop-filter:blur(3px);overscroll-behavior:contain;touch-action:pan-y}'
    + '.pf-fr{width:100%;max-width:520px;height:100%;background:#0f1728;color:#e8eefc;border:1px solid #22304d;border-radius:20px 20px 0 0;display:flex;flex-direction:column;overflow:hidden;font-family:inherit}'
    + '.pf-fr-row{gap:13px;padding:14px 8px;min-height:82px}'
    + '.pf-fr-nm b{font-size:16px;line-height:1.35}'
    + '.pf-fr-nm span{font-size:13px;line-height:1.5;margin-top:3px;color:#b6c3dc}'
    + '.pf-fr-meta i{font-size:11.5px}'
    + '.pf-sug-h{margin-top:28px;padding-top:18px}'
    + '@media (max-width:900px){'
    + '.pf-fr-row{gap:14px;padding:16px 10px;min-height:88px}'
    + '.pf-fr-nm b{font-size:17.5px;line-height:1.35}'
    + '.pf-fr-nm span{font-size:14px;line-height:1.5;margin-top:4px;color:#b6c3dc}'
    + '.pf-fr-meta i{font-size:12px}'
    + '.pf-fr-conv{padding:16px 6px}'
    + '.pf-sug-h{margin-top:28px;padding-top:18px}'
    + '.pf-sug-row{padding-top:8px}'
    + '}'
    + '@media (min-width:901px){'
    + '.pf-sug-h{margin-top:30px;padding-top:20px}'
    + '}'
    + '@media(min-width:600px){.pf-fr-ov{align-items:center}.pf-fr{height:80vh;max-height:760px;border-radius:20px}}'
    + '@media(min-width:900px){.pf-fr{max-width:1040px;height:88vh;max-height:860px}}'
    + '.pf-fr-h{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid #22304d}'
    + '.pf-fr-h b{font-size:15px;flex:1}'
    + '.pf-fr-bell{position:relative;width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.14);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:0 0 36px;padding:0}'
    + '.pf-fr-bell svg{width:19px;height:19px;fill:#fff}'
    + '.pf-fr-belln{position:absolute;top:-4px;inset-inline-end:-4px;min-width:17px;height:17px;border-radius:999px;background:#e11d48;color:#fff;font-size:10.5px;font-weight:800;font-style:normal;display:none;align-items:center;justify-content:center;padding:0 4px;border:1.5px solid #4B2DE0}'
    + '.pf-notif{position:fixed;inset-inline-end:10px;top:10vh;width:min(360px,94vw);max-height:74vh;overflow-y:auto;background:#101a2c;border:1px solid #24334f;border-radius:16px;z-index:9700;box-shadow:0 18px 44px rgba(0,0,0,.5)}'
    + '.pf-notif-h{position:sticky;top:0;background:#101a2c;display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #1e2b45}'
    + '.pf-notif-h b{flex:1;font-size:14px;color:#e8eefc}'
    + '.pf-notif-all{border:1px solid #2a3a5c;background:#16203a;color:#b9c8e4;border-radius:999px;padding:6px 10px;font-family:inherit;font-size:11.5px;font-weight:700;cursor:pointer}'
    + '.pf-notif-x{border:0;background:none;color:#93a3c2;font-size:20px;line-height:1;cursor:pointer;padding:0 2px}'
    + '.pf-notif-row{display:flex;gap:10px;align-items:flex-start;padding:11px 14px;cursor:pointer;border-bottom:1px solid rgba(34,48,77,.55)}'
    + '.pf-notif-row:hover{background:rgba(62,166,255,.07)}'
    + '.pf-notif-row.un{background:rgba(139,92,246,.10)}'
    + '.pf-notif-t{flex:1;min-width:0;font-size:12.5px;color:#dbe6f7;line-height:1.5}'
    + '.pf-notif-t b{color:#fff;font-weight:800}'
    + '.pf-notif-w{display:block;font-size:10.5px;color:#8fa0c0;margin-top:2px}'
    + '.pf-notif-bd{display:block;font-size:11.5px;color:#9fb0d0;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.pf-notif-dot{width:8px;height:8px;border-radius:50%;background:#8B5CF6;flex:0 0 8px;margin-top:6px}'
    + '.pf-notif-empty{font-size:12.5px;color:#8fa0c0;text-align:center;padding:22px 10px}'
    + 'html[data-theme="light"] .pf-notif{background:#fff;border-color:#E4E0FB}'
    + 'html[data-theme="light"] .pf-notif-h{background:#fff;border-color:#eee}'
    + 'html[data-theme="light"] .pf-notif-h b{color:#1B1440}'
    + 'html[data-theme="light"] .pf-notif-t{color:#1B1440}'
    + 'html[data-theme="light"] .pf-notif-t b{color:#1B1440}'
    + 'html[data-theme="light"] .pf-notif-empty{color:#5a4f86}'
    + 'html[data-theme="light"] .pf-notif-w,html[data-theme="light"] .pf-notif-bd{color:#6b6191}'
    + 'html[data-theme="light"] .pf-notif-row{border-color:#eee}'
    + 'html[data-theme="light"] .pf-notif-row.un{background:rgba(139,92,246,.08)}'
    + '.pf-fr-x{border:0;background:#1b2740;color:#e8eefc;border-radius:10px;padding:6px 12px;font-size:13px;cursor:pointer;font-family:inherit}'
    + '.pf-fr-tabs{display:flex;gap:6px;padding:10px 12px;border-bottom:1px solid #22304d}'
    + '.pf-fr-tab{flex:1;border:1px solid #22304d;background:#131d33;color:#a7b4d0;border-radius:999px;padding:7px 8px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;position:relative}'
    + '.pf-fr-tab.on{background:#3ea6ff;border-color:#3ea6ff;color:#04121f}'
    + '.pf-fr-body{flex:1;min-height:0;overflow-y:auto;padding:8px 12px 16px;background-image:radial-gradient(120% 80% at 85% 0%,rgba(139,92,246,.30),rgba(75,45,224,.10) 45%,transparent 70%),linear-gradient(180deg,#120C2C,#1B1440);background-size:cover;background-position:center}'
    + '.pf-fr-row{display:flex;align-items:center;gap:10px;padding:9px 6px;border-bottom:1px solid rgba(34,48,77,.7);cursor:pointer}'
    + '.pf-fr-row:hover{background:rgba(62,166,255,.07)}'
    + '.pf-fr-nm{flex:1;min-width:0}'
    + '.pf-fr-nm b{display:block;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.pf-fr-nm span{font-size:11.5px;color:#a7b4d0}'
    + '.pf-fr-bdg{background:#3ea6ff;color:#04121f;border-radius:999px;font-size:11px;font-weight:800;padding:2px 8px}'
    + '.pf-fr-mini{border:1px solid #22304d;background:#1b2740;color:#e8eefc;border-radius:999px;padding:5px 12px;font-size:12px;cursor:pointer;font-family:inherit}'
    + '.pf-fr-mini.pri{background:#3ea6ff;border-color:#3ea6ff;color:#04121f;font-weight:700}'
    + '.pf-fr-empty{color:#a7b4d0;font-size:12.5px;text-align:center;padding:28px 12px;line-height:1.9}'
    + '.pf-fr-search{display:flex;gap:8px;padding:6px 2px 10px}'
    + '.pf-fr-search input{flex:1;background:#0b1020;border:1px solid #22304d;border-radius:12px;color:#e8eefc;padding:9px 12px;font-size:16px;font-family:inherit}'
    + '.pf-fr-msgs{flex:1;min-height:0;overflow-y:auto;padding:14px 14px 8px;display:flex;flex-direction:column;gap:8px}'
    + '.pf-fr-m{max-width:80%;padding:9px 13px;border-radius:18px;font-size:13.5px;line-height:1.6;word-wrap:break-word;white-space:pre-wrap}'
    + '.pf-fr-m.me{align-self:flex-start;background:#4B2DE0;color:#F4F2FF;border-bottom-left-radius:6px}'
    + '.pf-fr-m.them{align-self:flex-end;background:#1b2740;border-bottom-right-radius:6px}'
    + '.pf-fr-t{font-size:10.5px;color:#8fa0c0;margin-top:3px}'
    + '.pf-fr-comp{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #22304d;background:#0d1524}'
    + '.pf-fr-comp input{flex:1;background:#0b1020;border:1px solid #22304d;border-radius:12px;color:#e8eefc;padding:10px 12px;font-size:13.5px;font-family:inherit}'
    + '.pf-fr-send{background:#3ea6ff;color:#04121f;border:0;border-radius:12px;padding:0 16px;font-weight:800;font-size:13px;cursor:pointer;font-family:inherit}'
    + '.pf-fr-conv{padding:10px 4px}'
    + '.pf-fr-meta{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:44px}'
    + '.pf-fr-meta i{font-style:normal;font-size:10.5px;color:#8fa0c0}'
    + '.pf-fr-del{border:0;background:transparent;color:#6f7f9d;font-size:15px;padding:0 2px;cursor:pointer}'
    + '.pf-chat-h{display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid #22304d;background:#0f1728}'
    + '.pf-chat-back{border:0;background:transparent;color:#3ea6ff;font-size:26px;line-height:1;cursor:pointer;padding:0 4px}'
    + '.pf-chat-who{display:flex;flex-direction:column;min-width:0}'
    + '.pf-chat-who b{font-size:14px}.pf-chat-who span{font-size:11px;color:#8fa0c0}'
    + '.pf-chat-comp{padding:8px 10px 12px;border-top:1px solid #22304d;background:#0d1524}'
    + '.pf-chat-bar{display:flex;align-items:center;gap:8px;background:#1b2740;border:1px solid #22304d;border-radius:999px;padding:4px 4px 4px 14px}'
    + '.pf-chat-bar input{flex:1;background:transparent;border:0;color:#e8eefc;padding:10px 0;font-size:16px;font-family:inherit;outline:none}'
    + '.pf-chat-send{width:34px;height:34px;border-radius:50%;border:0;background:#3ea6ff;color:#04121f;font-size:15px;cursor:pointer;flex:0 0 34px}'
    + '.pf-own-mark{display:inline-flex;align-items:center;gap:3px;background:linear-gradient(135deg,#2f2405,#4a3708);border:1px solid #b8860b;border-radius:999px;padding:1px 6px 1px 3px;vertical-align:middle;margin-inline-start:4px}'
    + '.pf-own-svg{width:12px;height:12px;flex:0 0 12px}'
    + '.pf-own-mark b{font-size:9.5px;color:#ffd76a;font-weight:800;letter-spacing:.2px}'
    + '.pf-ask{background:#121a2e;border:1px solid #22304d;border-radius:18px;padding:18px;width:100%;max-width:320px;color:#e8eefc;text-align:center}'
    + '.pf-ask p{margin:0 0 14px;font-size:14px;line-height:1.8}'
    + '.pf-ask-b{display:flex;gap:8px;justify-content:center}'
    + '.pf-ask-danger{background:#ff4d5e;border-color:#ff4d5e;color:#fff;font-weight:800}'
    + '.pf-zoom{width:100%;height:100%;display:flex;align-items:center;justify-content:center}'
    + '.pf-zoom img{max-width:94vw;max-height:86vh;border-radius:14px}'
    + '.pf-prof{position:relative;background:#0f1728;color:#e8eefc;border:1px solid #22304d;border-radius:20px;padding:26px 20px 20px;width:100%;max-width:360px;text-align:center}'
    + '.pf-prof-pic{display:flex;justify-content:center;cursor:zoom-in}'
    + '.pf-prof-nm{margin-top:12px;font-size:17px;font-weight:800}'
    + '.pf-own{font-size:11px;font-weight:800;background:#3ea6ff;color:#04121f;border-radius:999px;padding:2px 8px;vertical-align:middle}'
    + '.pf-prof-info{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:10px 14px 0}'
    + '.pf-prof-i{display:inline-flex;align-items:center;gap:5px;background:rgba(27,39,64,.9);border:1px solid rgba(96,126,186,.18);border-radius:999px;padding:5px 10px;font-size:11.5px;color:#c8d6ee}'
    + '.pf-prof-i svg{width:13px;height:13px;fill:#7f9dc9;flex:0 0 13px}'
    + '.pf-prof-bio{color:#cfd9ee;font-size:12.5px;line-height:1.9;text-align:center;margin:10px 14px 0;padding:10px 12px;background:#131d33;border:1px solid #22304d;border-radius:14px}'
    + '.pf-prof-stats{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:14px 0 2px}'
    + '.pf-prof-st{background:#131d33;border:1px solid #22304d;border-radius:14px;padding:8px 12px;min-width:74px;text-align:center}'
    + '.pf-prof-st b{display:block;font-size:15px}'
    + '.pf-prof-st span{font-size:10.5px;color:#8fa0c0}'
    + '.pf-prof-acts{display:flex;gap:8px;justify-content:center;margin-top:16px;flex-wrap:wrap}'
    + '.pf-fr-dot{position:absolute;top:-3px;inset-inline-end:-3px;min-width:16px;height:16px;border-radius:999px;background:#ff4d5e;color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;padding:0 4px}'
/* ---------- visual pass: depth, segmented tabs, richer rows ---------- */
    + '.pf-fr-ov{background:rgba(3,6,14,.66);backdrop-filter:blur(7px)}'
    + '.pf-fr{background:linear-gradient(180deg,#101a2e 0%,#0c1424 62%,#0a1120 100%);border:1px solid rgba(96,126,186,.22);box-shadow:0 -24px 70px rgba(0,0,0,.55)}'
    + '.pf-fr-h{padding:14px 16px;background:linear-gradient(135deg,#4B2DE0,#8B5CF6);border-bottom:1px solid rgba(255,255,255,.16)}'
    + 'html[data-theme="light"] .pf-fr-h{background:linear-gradient(135deg,#4B2DE0,#8B5CF6)}'
    + 'html[data-theme="light"] .pf-fr-h b,html[data-theme="light"] .pf-chat-who b{color:#fff}'
    + 'html[data-theme="light"] .pf-chat-who span{color:rgba(244,242,255,.82)}'
    + 'html[data-theme="light"] .pf-chat-back{color:#fff;background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.2)}'
    + '.pf-fr-h b{font-size:16px;letter-spacing:.2px}'
    + '.pf-fr-x{background:rgba(30,44,70,.75);border:1px solid rgba(96,126,186,.22);border-radius:999px;padding:6px 14px;font-size:12.5px;font-weight:800}'
    + '.pf-fr-tabs{gap:4px;padding:8px 10px;background:rgba(12,20,36,.72);border-bottom:1px solid rgba(96,126,186,.14)}'
    + '.pf-fr-tab{flex:1;border:0;background:transparent;color:#93a3c0;border-radius:999px;padding:9px 8px;font-size:12.5px;font-weight:800;transition:background .18s,color .18s}'
    + '.pf-fr-tab{display:flex;align-items:center;justify-content:center;min-height:42px}'
    + '.pf-fr-tab svg{width:22px;height:22px;fill:currentColor;display:block}'
    + '.pf-fr-tab:not(.on){color:#93a3c0}'
    + '.pf-fr-tab:not(.on):hover{background:rgba(139,92,246,.14);color:#c8d4ea}'
    + '.pf-fr-tab.on{background:linear-gradient(180deg,#8B5CF6,#4B2DE0);color:#04191c;box-shadow:0 6px 16px rgba(139,92,246,.26)}'
    + '.pf-fr-row{gap:12px;padding:12px 8px;border-bottom:0;position:relative;transition:background .15s}'
    + '.pf-fr-row:after{content:"";position:absolute;inset-inline:62px 10px;bottom:0;height:1px;background:linear-gradient(90deg,rgba(120,150,200,0),rgba(120,150,200,.2),rgba(120,150,200,0))}'
    + '.pf-fr-row:last-child:after{display:none}'
    + '.pf-fr-row img,.pf-fr-row > span:first-child{box-shadow:0 0 0 2px rgba(62,166,255,.2),0 6px 16px rgba(0,0,0,.26)}'
    + '.pf-fr-nm b{font-size:14px;font-weight:800;letter-spacing:.1px}'
    + '.pf-fr-nm > span{font-size:12px;color:#8fa0c0;margin-top:2px;display:block}'
    + '.pf-fr-meta i{font-size:10.5px;color:#7f8da8;font-style:normal}'
    + '.pf-fr-bdg{background:linear-gradient(180deg,#3ea6ff,#2b8ae6);color:#03121f;font-size:10.5px;font-weight:900;padding:1px 7px;box-shadow:0 4px 10px rgba(62,166,255,.3)}'
    + '.pf-fr-empty{padding:34px 18px;line-height:2;color:#8fa0c0;background:linear-gradient(180deg,rgba(23,34,56,.55),rgba(16,25,42,.55));border:1px solid rgba(96,126,186,.16);border-radius:16px;margin:10px 2px}'
    + '.pf-fr-search input{background:rgba(10,18,32,.92);border:1px solid rgba(96,126,186,.24);border-radius:14px;padding:11px 14px}'
    + '.pf-fr-mini{border:1px solid rgba(96,126,186,.26);background:rgba(27,39,64,.92);padding:7px 14px;font-size:12.5px;font-weight:800}'
    + '.pf-fr-mini.pri{background:linear-gradient(180deg,#8B5CF6,#4B2DE0);border-color:transparent;color:#fff;box-shadow:0 6px 14px rgba(139,92,246,.26)}'
    + '.pf-chat-h{padding:10px 12px;background:linear-gradient(135deg,#4B2DE0,#8B5CF6);border-bottom:1px solid rgba(255,255,255,.16);gap:10px}'
    + '.pf-chat-h b{color:#fff}'
    + '.pf-chat-who span{color:rgba(244,242,255,.85)}'
    + '.pf-chat-back{background:rgba(255,255,255,.18);border-color:rgba(255,255,255,.26);color:#fff}'
    + '.pf-chat-h img,.pf-chat-h > span{box-shadow:0 0 0 2px rgba(255,255,255,.28)}'
    + '.pf-chat-back{width:34px;height:34px;border-radius:50%;border:1px solid rgba(96,126,186,.22);background:rgba(27,39,64,.88);color:#dbe6f7;font-size:18px;line-height:1;cursor:pointer}'
    + '.pf-chat-h img,.pf-chat-h > span{box-shadow:0 0 0 2px rgba(62,166,255,.2)}'
    + '.pf-chat-who b{font-size:14px;font-weight:800}'
    + '.pf-chat-who span{font-size:11px;color:#7fd0a0}'
    + '.pf-chat-comp{background:linear-gradient(180deg,rgba(13,21,36,.65),rgba(13,21,36,.97));border-top:1px solid rgba(96,126,186,.16);padding:8px 10px}'
    + '.pf-chat-bar{background:rgba(10,18,32,.95);border:1px solid rgba(96,126,186,.22);border-radius:999px;padding:4px 4px 4px 14px;display:flex;align-items:center;gap:6px;min-height:44px}'
    + '.pf-chat-mute{margin-inline-start:auto;width:30px;height:30px;border-radius:50%;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.14);color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}'
    + '.pf-chat-mute svg{width:15px;height:15px;fill:currentColor}'
    + '.pf-chat-mute svg .wv{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round}'
    + '.pf-chat-mute.off{background:rgba(255,77,109,.22);border-color:rgba(255,77,109,.5);color:#ffc7d1}'
    + '.pf-chat-send{width:32px;height:32px;flex:0 0 32px;border-radius:50%;border:0;background:linear-gradient(180deg,#8B5CF6,#4B2DE0);color:#fff;font-size:15px;box-shadow:0 4px 10px rgba(139,92,246,.3);display:inline-flex;align-items:center;justify-content:center;cursor:pointer}'
    + '.pf-chat-send:disabled{opacity:.55;cursor:default}'
    + '.pf-chat-err{font-size:11px;color:#ff9aa6;padding:4px 6px 0;min-height:0}'
    + 'html[data-theme="light"] .pf-chat-comp{background:#fff;border-top:1px solid #E4E0FB}'
    + 'html[data-theme="light"] .pf-chat-bar{background:#F7F5FF;border:1px solid #D9D2FB}'
    + 'html[data-theme="light"] .pf-chat-bar input{color:#1B1440}'
    + 'html[data-theme="light"] .pf-chat-bar input::placeholder{color:#7A6FA8}'
    + 'html[data-theme="light"] .pf-chat-send{color:#fff}'
    + '.pf-fr-m{font-size:14px;padding:10px 14px;box-shadow:0 2px 8px rgba(0,0,0,.16)}'
    + '.pf-fr-m.me{background:linear-gradient(180deg,#8B5CF6,#4B2DE0);color:#F4F2FF}'
    + '.pf-fr-m.them{background:rgba(27,39,64,.96)}'
    + '.pf-prof{border-radius:24px 24px 0 0;background:linear-gradient(180deg,#121d33,#0c1424);border:1px solid rgba(96,126,186,.22);box-shadow:0 -24px 70px rgba(0,0,0,.5)}'
    + '.pf-prof-st{background:linear-gradient(180deg,rgba(27,39,64,.95),rgba(19,29,51,.95));border:1px solid rgba(96,126,186,.18)}'
    + '.pf-prof-nm{font-size:17px}'
    + '.pf-own-mark{filter:drop-shadow(0 2px 6px rgba(247,201,72,.35))}'
    + '.pf-sug-h{display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:800;color:#c8d4ea;padding:16px 4px 10px;border-top:1px solid rgba(96,126,186,.16);margin-top:12px}'
    + '.pf-sug-all{border:1px solid #2a3a5c;background:#16203a;color:#c8d4ea;border-radius:999px;padding:6px 12px;font-family:inherit;font-size:11.5px;font-weight:800;cursor:pointer;white-space:nowrap;flex:0 0 auto}'
    + '.pf-sug-all:hover{border-color:#3ea6ff;color:#e8eefc}'
    + '.pf-sug-row{display:flex;gap:12px;overflow-x:auto;padding:2px 2px 12px;scrollbar-width:none;-webkit-overflow-scrolling:touch;scroll-snap-type:x mandatory}'
    + '.pf-sug-row::-webkit-scrollbar{display:none}'
    + '.pf-sug{flex:0 0 calc((100% - 24px)/3);min-width:200px;max-width:300px;background:linear-gradient(180deg,#17223a,#131d33);border:1px solid #22304d;border-radius:18px;padding:16px 14px 14px;display:flex;flex-direction:column;align-items:center;gap:8px;position:relative;scroll-snap-align:start}'
    + '@media (max-width:760px){.pf-sug{flex:0 0 78%;min-width:0}}'
    + '.pf-sug-av{width:96px;height:96px;border-radius:50%;overflow:hidden;display:block;cursor:pointer;box-shadow:0 0 0 2px rgba(139,92,246,.45),0 10px 22px rgba(0,0,0,.35)}'
    + '.pf-sug-av img,.pf-sug-av>span{width:96px!important;height:96px!important;border-radius:50%!important;object-fit:cover}'
    + '.pf-sug b{font-size:13.5px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:4px;cursor:pointer;color:#e8eefc;max-width:100%}'
    + '.pf-sug-nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}'
    + '.pf-vf{width:14px;height:14px;flex:0 0 14px;fill:#3d8bff}'
    + '.pf-sug-mut{font-size:11.5px;color:#93a3c2;display:flex;align-items:center;gap:6px;min-height:22px;justify-content:center;text-align:center}'
    + '.pf-sug-mps{display:inline-flex;align-items:center}'
    + '.pf-sug-mp{position:relative;overflow:hidden;width:20px;height:20px;border-radius:50%;border:2px solid #17223a;background:#2a3a5c;color:#dbe6f7;font-size:9px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;line-height:1}'
    + '.pf-sug-mp img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%}'
    + '.pf-sug-mp1{margin-inline-start:-8px}.pf-sug-mp2{margin-inline-start:-8px}'
    + '.pf-sug-add{width:100%;border:0;border-radius:11px;padding:10px;font-family:inherit;font-size:12.5px;font-weight:800;color:#fff;background:linear-gradient(180deg,#8B5CF6,#4B2DE0);cursor:pointer;margin-top:2px}'
    + '.pf-sug-x{position:absolute;inset-inline-end:10px;top:10px;width:22px;height:22px;border-radius:50%;border:0;background:rgba(9,14,24,.55);color:#c9d5ea;font-size:14px;line-height:1;cursor:pointer;z-index:2}'
    + 'html[data-theme="light"] .pf-sug{background:#fff;border-color:#E4E0FB}'
    + 'html[data-theme="light"] .pf-sug-all{background:#F7F5FF;border-color:#D9D2FB;color:#1B1440}'
    + 'html[data-theme="light"] .pf-sug b{color:#1B1440}'
    + 'html[data-theme="light"] .pf-sug-rm{background:#F3F0FF;border-color:#D9D2FB;color:#3a2f63}'
    + 'html[data-theme="light"] .pf-sug-mp{border-color:#fff}'
    + '.pf-sug-own{background:linear-gradient(180deg,rgba(46,38,20,.95),rgba(28,24,14,.95));border-color:rgba(247,201,72,.45);box-shadow:0 10px 26px rgba(247,201,72,.14)}'
    + '.pf-sug-own .pf-sug-x{border-color:rgba(247,201,72,.35);color:#e7cf8a}'
    + '.pf-sug-own > span{color:#c9b071}'
    + '.pf-sug-own .pf-sug-av img,.pf-sug-own .pf-sug-av > span{box-shadow:0 0 0 2px rgba(247,201,72,.45),0 8px 18px rgba(0,0,0,.3)}'
    + '.pf-sug > span{font-size:10.5px;color:#8fa0c0}'
    + '.pf-sug .pf-fr-mini{padding:6px 12px;font-size:11.5px}'
    + '.pf-sug-x{position:absolute;top:6px;inset-inline-end:6px;width:22px;height:22px;border-radius:50%;border:1px solid rgba(96,126,186,.22);background:rgba(12,20,36,.85);color:#93a3c0;font-size:13px;line-height:1;cursor:pointer}'
    + '.pf-sug-x:active{background:rgba(62,166,255,.18)}'
    + '.pf-pg-ov{position:fixed;inset:0;background:rgba(4,8,18,.72);z-index:9600;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(3px)}'
    + '.pf-pg{width:100%;max-width:560px;height:100%;background:#0f1728;color:#e8eefc;display:flex;flex-direction:column;overflow:hidden;font-family:inherit}'
    + '@media(min-width:900px){.pf-pg{max-width:1040px;height:92vh;max-height:900px;border-radius:22px;border:1px solid rgba(139,92,246,.18)}}'
    + '.pf-pg-scroll{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch}'
    + '.pf-pg-cover{position:relative;height:132px;background:radial-gradient(120% 120% at 80% 0%,#8B5CF6,#4B2DE0 45%,#1B1440);overflow:hidden}'
    + '.pf-pg-coverimg{position:absolute;inset:0;background-size:cover;background-position:center;background-repeat:no-repeat}'
    + '.pf-pg-cam{position:absolute;bottom:9px;inset-inline-start:10px;z-index:2;display:none;align-items:center;gap:6px;border:1px solid rgba(255,255,255,.34);background:rgba(9,12,26,.62);color:#fff;font-size:11.5px;font-weight:800;padding:7px 12px;border-radius:999px;cursor:pointer;font-family:inherit;backdrop-filter:blur(4px)}'
    + '.pf-pg-cam svg{width:14px;height:14px;fill:#fff}'
    + '.pf-pg-avwrap{position:relative;width:96px;margin:-46px auto 8px}'
    + '.pf-pg-avwrap .pf-pg-av{margin:0}'
    + '.pf-pg-avcam{position:absolute;bottom:0;inset-inline-end:0;width:30px;height:30px;border-radius:50%;border:2px solid #0f1728;background:#8B5CF6;color:#fff;display:none;align-items:center;justify-content:center;cursor:pointer;padding:0}'
    + '.pf-pg-avcam svg{width:15px;height:15px;fill:#fff}'
    + '.pf-pg-cnt>div[data-cnt]{cursor:pointer}'
    + '@media(min-width:900px){.pf-pg-cover{height:200px}}'
    + '.pf-pg-x{position:absolute;top:10px;inset-inline-end:10px;width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.28);background:rgba(10,12,26,.55);color:#fff;font-size:20px;line-height:1;cursor:pointer}'
    + '.pf-pg-head{position:relative;padding:0 16px 4px;text-align:center}'
    + '.pf-pg-av{width:96px;height:96px;margin:-46px auto 8px;border-radius:50%;overflow:hidden;border:3px solid #0f1728;background:#1b2740;box-shadow:0 8px 22px rgba(0,0,0,.35)}'
    + '.pf-pg-av img,.pf-pg-av>span{width:100%;height:100%;display:block;object-fit:cover}'
    + '.pf-pg-av>span{display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:800;color:#c9d4ec}'
    + '.pf-pg-nm{font-size:19px;font-weight:800;line-height:1.35}'
    + '.pf-pg-sub{font-size:12px;color:#9fb0d0;margin-top:2px}'
    + '.pf-pg-rank{margin-top:6px;display:flex;gap:6px;justify-content:center;flex-wrap:wrap}'
    + '.pf-rank{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;border:1px solid transparent}'
    + '.pf-rank.r-vip{color:#1b1206;background:linear-gradient(180deg,#f7d774,#e0b32a);border-color:#c79a18}'
    + '.pf-rank.r-vvip{position:relative;overflow:hidden;color:#08243a;background:linear-gradient(180deg,#eaf6ff,#b9dcf7 45%,#8fc4ec);border-color:#9ccbea;box-shadow:0 0 10px rgba(186,224,255,.55),inset 0 0 0 1px rgba(255,255,255,.6)}'
    + '.pf-rank.r-vvip::after{content:"";position:absolute;top:-60%;left:-130%;width:55%;height:220%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.95),transparent);transform:rotate(14deg);animation:pf-vip-shine 4s ease-in-out infinite}'
    + '.pf-pg-rank{display:flex;flex-direction:column;align-items:center;gap:5px}'
    + '.pf-rank.r-owner{color:#2a1d00;background:linear-gradient(180deg,#ffe9a8,#f2c14e);border-color:#d9a72e}'
    + '.pf-rank .pf-crown{width:13px;height:13px}'
    + '.pf-rank.r-sub{color:#04222a;background:linear-gradient(180deg,#6ef0c8,#17b890);border-color:#12a07e}'
    + '.pf-rank.r-new{color:#04222a;background:linear-gradient(180deg,#7ee7f5,#25c6dd);border-color:#1aa8bd}'
    + '.pf-rank.sm{font-size:9.5px;padding:1px 6px;gap:3px;margin-inline-start:5px;vertical-align:middle;line-height:1.5;white-space:nowrap}'
    + '.pf-rank.sm .pf-crown{width:10px;height:10px}'
    + '.pf-rank.r-vip{position:relative;overflow:hidden;box-shadow:0 0 10px rgba(247,215,116,.5),inset 0 0 0 1px rgba(255,255,255,.35)}'
    + '.pf-rank.r-vip::after{content:"";position:absolute;top:-60%;left:-130%;width:55%;height:220%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.9),transparent);transform:rotate(14deg);animation:pf-vip-shine 3.4s ease-in-out infinite}'
    + '@keyframes pf-vip-shine{0%{left:-130%}55%{left:140%}100%{left:140%}}'
    + '.pf-rank.r-vip.sm::after{animation-duration:4.2s}'
    + '.pf-vc-gold{color:#f7d774!important;text-shadow:0 0 8px rgba(247,215,116,.5)}'
    + '.pf-vc-teal{color:#6ef0c8!important;text-shadow:0 0 8px rgba(110,240,200,.45)}'
    + '.pf-vc-violet{color:#b79cff!important;text-shadow:0 0 8px rgba(139,92,246,.5)}'
    + '.pf-vc-rose{color:#ff9ec4!important;text-shadow:0 0 8px rgba(255,158,196,.45)}'
    + '.pf-vc-ice{color:#9fe8ff!important;text-shadow:0 0 8px rgba(159,232,255,.45)}'
    + '.pf-vc-lime{color:#c9f77a!important;text-shadow:0 0 8px rgba(201,247,122,.45)}'
    + '.pf-vf-gold{border-radius:50%!important;box-shadow:0 0 0 2px #f7d774,0 0 12px rgba(247,215,116,.55)!important}'
    + '.pf-vf-aurora{border-radius:50%!important;box-shadow:0 0 0 2px #6ef0c8,0 0 14px rgba(139,92,246,.6)!important}'
    + '.pf-vf-holo{border-radius:50%!important;background:conic-gradient(from 0deg,#f7d774,#6ef0c8,#8b5cf6,#ff9ec4,#f7d774);padding:2px}'
    + '.pf-pg-pin{display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:800;color:#f7d774;margin-inline-start:6px}'
    + '.pf-pg-pin svg{width:11px;height:11px}'
    + '.pf-pin-btn{background:transparent;border:1px solid rgba(247,215,116,.5);color:#f7d774;border-radius:999px;padding:2px 8px;font-size:10.5px;font-weight:800;cursor:pointer;font-family:inherit;margin-inline-start:6px}'
    + '.pf-vip-set{margin-top:10px;border:1px solid rgba(247,215,116,.35);background:rgba(247,215,116,.07);border-radius:12px;padding:10px}'
    + '.pf-vip-set>b{display:block;font-size:12px;color:#f7d774;margin-bottom:7px}'
    + '.pf-vip-sw{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:9px}'
    + '.pf-vip-sw button{width:26px;height:26px;border-radius:50%;border:2px solid transparent;cursor:pointer;padding:0}'
    + '.pf-vip-sw button.on{border-color:#fff;box-shadow:0 0 0 2px rgba(255,255,255,.35)}'
    + '.pf-vip-fr{display:flex;gap:6px;flex-wrap:wrap}'
    + '.pf-vip-fr button{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.18);color:#dfe7f7;border-radius:999px;padding:4px 10px;font-size:11px;font-weight:800;cursor:pointer;font-family:inherit}'
    + '.pf-vip-fr button.on{background:#f7d774;color:#1b1206;border-color:#f7d774}'
    + '.pf-fr-mn{display:flex;align-items:center;flex-wrap:wrap;font-size:10.5px;font-weight:800;opacity:.9;margin-bottom:4px}'
    + '.pf-fr-mn .pf-rank.sm{font-size:9px;padding:0 5px;margin-inline-start:4px}'
    + '.pf-fr-nm .pf-rank.sm,.pf-chat-who .pf-rank.sm{display:inline-flex;align-items:center;margin-top:0;width:auto;vertical-align:middle}'
    + '.pf-pg-info{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:8px}'
    + '.pf-prof-i{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;color:#a9b8d4;background:#16203a;border:1px solid #22304d;border-radius:999px;padding:4px 9px}'
    + '.pf-prof-i svg{width:12px;height:12px;fill:#7f8fb0}'
    + '.pf-pg-cnt{display:flex;gap:8px;padding:12px 16px 0}'
    + '.pf-pg-cnt div{flex:1;background:#131d33;border:1px solid #22304d;border-radius:12px;padding:9px 6px;text-align:center}'
    + '.pf-pg-cnt b{display:block;font-size:15px}'
    + '.pf-pg-cnt span{font-size:10.5px;color:#93a3c0}'
    + '.pf-pg-acts{display:flex;gap:8px;padding:12px 16px}'
    + '.pf-pg-acts button{flex:1;font-family:inherit;font-size:13px;font-weight:700;border-radius:11px;padding:10px 8px;cursor:pointer;border:1px solid #2a3a5c;background:#16203a;color:#dbe6f7;display:inline-flex;align-items:center;justify-content:center;gap:6px}'
    + '.pf-pg-acts button.pri{background:linear-gradient(180deg,#8B5CF6,#6d3ce0);border-color:#7a45e0;color:#fff}'
    + '.pf-own-tools{display:flex;flex-wrap:wrap;gap:6px;width:100%;margin-top:8px}'
    + '.pf-own-tools button{flex:1 1 auto;font-size:11.5px!important;padding:7px 8px!important;border-radius:9px!important;border:1px solid #3a2a6b!important;background:#1d1740!important;color:#cbb8ff!important;font-family:inherit;font-weight:700;cursor:pointer}'
    + '.pf-pg-acts button.pf-yes{background:#1f7a4d;border-color:#2a8f5c;color:#fff}'
    + '.pf-pg-sec{padding:4px 16px 16px}'
    + '.pf-pg-sec>b{display:block;font-size:13px;margin:10px 0 8px;color:#cdd8ee}'
    + '.pf-pg-fr{display:flex;flex-direction:column;gap:6px}'
    + '.pf-pg-frrow{display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:10px;background:#131d33;border:1px solid #1e2b45;cursor:pointer;line-height:1.2}'
    + '.pf-pg-frrow b{font-size:12.5px;flex:1;text-align:start;display:flex;align-items:center;gap:5px;justify-content:flex-start;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.pf-pg-fr{display:flex;flex-direction:column;gap:4px}'
    + '.pf-pg-frrow .pf-rank{font-size:9.5px;padding:1px 6px}'
    + '.pf-pg-more{width:100%;margin-top:8px;background:#16203a;border:1px solid #2a3a5c;color:#b9c8e4;border-radius:10px;padding:9px;font-size:12px;font-family:inherit;cursor:pointer}'
    + '.pf-pg-new{display:flex;gap:8px;margin-bottom:10px}'
    + '.pf-pg-new textarea{flex:1;min-height:44px;max-height:120px;resize:none;background:#131d33;border:1px solid #22304d;color:#e8eefc;border-radius:12px;padding:10px;font-family:inherit;font-size:13px}'
    + '.pf-pg-new button{background:linear-gradient(180deg,#8B5CF6,#6d3ce0);border:0;color:#fff;border-radius:12px;padding:0 16px;font-family:inherit;font-weight:800;font-size:13px;cursor:pointer}'
    + '.pf-pg-pf{display:flex;align-items:center;gap:8px;margin-top:8px}'
    + '.pf-pg-post{position:relative}'
    + '.pf-inv-btn{display:flex;align-items:center;gap:8px;width:100%;border:1px solid #2b3f63;background:linear-gradient(180deg,#16233a,#131d30);color:#dbe7fb;border-radius:14px;padding:11px 13px;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer;margin-bottom:10px}'
    + '.pf-inv-btn svg{width:17px;height:17px;fill:#5aa2ff;flex:0 0 17px}'
    + '.pf-inv-btn b{margin-inline-start:auto;font-size:11px;color:#8fb6f5;font-weight:700}'
    + '.pf-inst-btn{display:flex;align-items:center;gap:8px;width:100%;border:1px dashed #2f4666;background:rgba(44,107,237,.10);color:#cfe0fb;border-radius:14px;padding:10px 13px;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;margin-bottom:10px}'
    + '.pf-inst-btn svg{width:17px;height:17px;fill:#7fb0ff;flex:0 0 17px}'
    + '.pf-inst-btn b{margin-inline-start:auto;font-size:10.5px;color:#9fc0f0;font-weight:700;border:1px solid #33507a;border-radius:999px;padding:2px 8px}'
    + 'html[data-theme="light"] .pf-inst-btn{background:rgba(44,107,237,.07);border-color:#c3d4ee;color:#1b3357}'
    + 'html[data-theme="light"] .pf-inst-btn svg{fill:#2C6BED}'
    + 'html[data-theme="light"] .pf-inst-btn b{color:#3d5b86;border-color:#c3d4ee}'
    + '.pf-inv{background:#111c2e;border:1px solid #26374f;border-radius:20px;padding:16px;width:min(340px,92vw);color:#e8eefc}'
    + '.pf-inv h4{font-size:15px;margin:0 0 6px;font-weight:800}'
    + '.pf-inv p{font-size:12.5px;color:#93a7c4;margin:0 0 10px;line-height:1.7}'
    + '.pf-inv-txt{background:#0d1524;border:1px solid #24344c;border-radius:12px;padding:10px 12px;font-size:12.5px;line-height:1.8;color:#cfdcef;word-break:break-word}'
    + '.pf-inv-acts{display:flex;flex-direction:column;gap:8px;margin-top:12px}'
    + '.pf-inv-acts button{display:flex;align-items:center;gap:9px;border:0;border-radius:13px;padding:12px 14px;font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer;background:#1b2a41;color:#e8eefc}'
    + '.pf-inv-acts button svg{width:17px;height:17px;flex:0 0 17px;fill:currentColor}'
    + '.pf-inv-acts button.wa{background:#1f8f5f;color:#fff}'
    + '.pf-inv-acts button.sh{background:#2C6BED;color:#fff}'
    + '.pf-inv-note{margin-top:10px;font-size:11.5px;color:#7f95b5;text-align:center;min-height:14px}'
    + '.pf-inv-x{width:100%;margin-top:10px;border:0;background:transparent;color:#8fb6f5;font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer;padding:8px}'
    + 'html[data-theme="light"] .pf-inv{background:#fff;border-color:#E1E6F0;color:#16202E}'
    + 'html[data-theme="light"] .pf-inv p{color:#5B6B84}'
    + 'html[data-theme="light"] .pf-inv-txt{background:#F4F6FA;border-color:#E1E6F0;color:#243043}'
    + 'html[data-theme="light"] .pf-inv-btn{background:#F4F6FA;border-color:#E1E6F0;color:#16202E}'
    + '.pf-feed-pin{display:flex;align-items:center;gap:6px;margin:0 2px 6px;color:#a78bfa;font-size:11px;font-weight:800}'
    + '.pf-feed-pin svg{width:13px;height:13px;fill:#a78bfa;flex:0 0 13px}'
    + '.pf-feed-new{background:#16203a;border:1px solid #22304d;border-radius:14px;padding:10px 12px 8px;margin-bottom:10px}'
    + '.pf-post-img{display:block;width:100%;max-height:430px;object-fit:cover;border-radius:14px;margin:8px 0 2px;background:#0d1524;border:1px solid #22304d;cursor:zoom-in}'
    + '.pf-share-box{border:1px solid #2b3f63;border-radius:14px;padding:10px 12px;margin-top:8px;background:#101a2e}'
    + '.pf-share-box .pf-share-h{display:flex;align-items:center;gap:7px;font-size:12px;color:#9fb0d0;margin-bottom:6px}'
    + '.pf-share-box .pf-share-b{font-size:13px;color:#dfe8f8;line-height:1.8;white-space:pre-wrap;word-break:break-word}'
    + '.pf-share-box .pf-share-img{display:block;width:100%;max-height:280px;object-fit:cover;border-radius:10px;margin-top:8px}'
    + '.pf-new-prev{position:relative;margin-top:8px}'
    + '.pf-new-prev img{display:block;width:100%;max-height:220px;object-fit:cover;border-radius:12px;border:1px solid #22304d}'
    + '.pf-new-prev>button{position:absolute;top:6px;inset-inline-end:6px;width:28px;height:28px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(9,12,26,.78);color:#fff;font-size:16px;line-height:1;cursor:pointer;padding:0}'
    + '.pf-attach{display:inline-flex;align-items:center;gap:6px;border:1px solid #2b3f63;background:#131f36;color:#cfe0fb;border-radius:12px;padding:8px 11px;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer}'
    + '.pf-attach svg{width:16px;height:16px;fill:#7fb0ff}'
    + '.pf-vis{background:#131f36;border:1px solid #2b3f63;color:#cfe0fb;border-radius:12px;padding:8px 10px;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer}'
    + '.pf-vis-tag{display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:800;color:#9fb0d0;border:1px solid #2b3f63;border-radius:999px;padding:1px 7px;margin-inline-start:6px}'
    + '.pf-lock{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:26px 16px;border:1px dashed #2b3f63;border-radius:16px;color:#9fb0d0;font-size:13px;line-height:1.8}'
    + '.pf-lock svg{width:26px;height:26px;fill:#8B5CF6}'
    + '.pf-notif-chips{display:flex;gap:6px;padding:2px 0 10px;overflow-x:auto}'
    + '.pf-notif-chip{border:1px solid #2b3f63;background:#131f36;color:#c6d5ee;border-radius:999px;padding:6px 12px;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap}'
    + '.pf-notif-chip.on{background:linear-gradient(180deg,#8B5CF6,#6d3ce0);border-color:transparent;color:#fff}'
    + '.pf-notif-sep{display:flex;align-items:center;gap:8px;margin:10px 2px 6px;color:#8fa0c0;font-size:11px;font-weight:800}'
    + '.pf-notif-sep:after{content:"";flex:1;height:1px;background:#24344c}'
    + '.pf-share-sheet{background:#111c2e;border:1px solid #26374f;border-radius:20px;padding:16px;width:min(360px,92vw);color:#e8eefc}'
    + '.pf-share-sheet h4{margin:0 0 8px;font-size:15px;font-weight:800}'
    + '.pf-share-sheet textarea{width:100%;min-height:72px;resize:none;background:#0d1524;border:1px solid #24344c;border-radius:12px;padding:10px;color:#e8eefc;font-family:inherit;font-size:13px}'
    + '.pf-share-sheet .pf-ss-acts{display:flex;gap:8px;margin-top:10px}'
    + '.pf-share-sheet button{flex:1;border:0;border-radius:13px;padding:11px;font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer;background:#1b2a41;color:#e8eefc}'
    + '.pf-share-sheet button.pri{background:linear-gradient(180deg,#8B5CF6,#6d3ce0);color:#fff}'
    + 'html[data-theme="light"] .pf-share-box{background:#F4F6FA;border-color:#DDE4EF}'
    + 'html[data-theme="light"] .pf-share-box .pf-share-b{color:#1c2b40}'
    + 'html[data-theme="light"] .pf-share-sheet{background:#fff;border-color:#E1E6F0;color:#16202E}'
    + 'html[data-theme="light"] .pf-share-sheet textarea{background:#F4F6FA;border-color:#E1E6F0;color:#16202E}'
    + '.pf-feed-new textarea{display:block;width:100%;height:46px;min-height:46px;max-height:140px;background:transparent;border:0;color:#e8eefc;font-family:inherit;font-size:13.5px;line-height:1.5;resize:none;outline:none;padding:2px 0}'
    + '.pf-feed-row{display:flex;align-items:center;justify-content:flex-start;gap:10px;margin-top:4px}'
    + '.pf-feed-row span{font-size:11px;color:#7f8fb0;margin-inline-start:auto}'
    + '.pf-feed-row button{border:0;background:linear-gradient(180deg,#8B5CF6,#4B2DE0);color:#fff;border-radius:11px;padding:10px 26px;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer;min-width:104px}'
    + 'html[data-theme="light"] .pf-feed-new{background:#F7F5FF;border-color:#E4E0FB}'
    + 'html[data-theme="light"] .pf-feed-new textarea{color:#1B1440}'
    + '.pf-pg-sum{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}'
    + '.pf-rxs{display:inline-flex;align-items:center;gap:3px;background:#16203a;border:1px solid #24334f;border-radius:999px;padding:1px 7px 1px 3px;font-size:11px;font-weight:800;color:#c8d4ea}'
    + '.pf-rxi{width:16px;height:16px}'
    + '.pf-rx-pick{position:fixed;display:flex;gap:6px;background:#101a2c;border:1px solid #2b3b5c;border-radius:999px;padding:7px 9px;box-shadow:0 14px 30px rgba(0,0,0,.5);z-index:10050}'
    + '.pf-rx-pick button{background:none;border:0;padding:1px;cursor:pointer;line-height:0;transition:transform .12s}'
    + '.pf-rx-pick button:hover{transform:scale(1.18)}'
    + '.pf-rx-pick .pf-rxi{width:26px;height:26px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}'
    + '.pf-cmt-tog{display:inline-flex;align-items:center;gap:6px;border:1px solid #2a3a5c;background:#16203a;color:#a9b8d4;border-radius:999px;padding:5px 11px;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer}'
    + '.pf-cmt-ic{width:14px;height:14px;fill:currentColor}'
    + '.pf-pg-cm{margin-top:8px}'
    + '.pf-cm{display:flex;align-items:flex-start;gap:8px;padding:5px 0}'
    + '.pf-pg-cm .pf-cm .pf-cm-b{display:flex;flex-direction:column;gap:2px;flex:0 1 auto;max-width:84%;width:fit-content}'
    + '.pf-cm-like{align-self:flex-start;margin-top:2px;border:0;background:none;display:inline-flex;align-items:center;gap:4px;color:#8fa0c0;font-size:10.5px;font-family:inherit;cursor:pointer;padding:0}'
    + '.pf-cm-b{flex:1;min-width:0;background:#16203a;border:1px solid #22304d;border-radius:12px;padding:6px 10px}'
    + '.pf-cm-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11.5px;color:#a9b8d4}'
    + '.pf-cm-h b{font-size:12px;color:#e8eefc}'
    + '.pf-cm-h i{font-style:normal;font-size:10.5px;color:#7f8fb0}'
    + '.pf-cm-t{font-size:12.5px;line-height:1.6;color:#dbe6f7;margin-top:3px;word-wrap:break-word}'
    + '.pf-cm-del{border:0;background:none;color:#ff9aa6;font-size:10.5px;font-family:inherit;cursor:pointer;padding:0 2px}'
    + '.pf-cm-like.on{color:#ff4d6d}'
    + '.pf-cm-like b{font-weight:800}'
    + '.pf-cm-new{display:flex;align-items:center;gap:6px;margin-top:6px}'
    + '.pf-cm-new input{flex:1;background:#16203a;border:1px solid #22304d;border-radius:999px;color:#e8eefc;padding:8px 12px;font-size:12.5px;font-family:inherit;outline:none}'
    + '.pf-cm-new button{border:0;background:linear-gradient(180deg,#8B5CF6,#4B2DE0);color:#fff;border-radius:999px;padding:8px 14px;font-size:12px;font-weight:800;font-family:inherit;cursor:pointer}'
    + 'html[data-theme="light"] .pf-cm-b{background:#F7F5FF;border-color:#E4E0FB}'
    + 'html[data-theme="light"] .pf-cm-t{color:#1B1440}'
    + 'html[data-theme="light"] .pf-cm-new input{background:#F7F5FF;border-color:#E4E0FB;color:#1B1440}'
    + 'html[data-theme="light"] .pf-rxs,html[data-theme="light"] .pf-like,html[data-theme="light"] .pf-cmt-tog{background:#F7F5FF;border-color:#D9D2FB;color:#4a3d78}'
    + '.pf-likers{width:min(360px,92vw);max-height:70vh;overflow-y:auto;background:#111a2c;border:1px solid #24334f;border-radius:16px;padding:14px}'
    + '.pf-likers>b{display:block;font-size:13px;margin-bottom:10px;color:#dbe6f7}'
    + '.pf-likers .pf-pg-frrow{padding:6px 4px;border-radius:10px;cursor:pointer}'
    + 'html[data-theme="light"] .pf-likers{background:#fff;border-color:#E4E0FB}'
    + 'html[data-theme="light"] .pf-likers>b{color:#1B1440}'
    + '.pf-like{display:inline-flex;align-items:center;gap:6px;border:1px solid #2a3a5c;background:#16203a;color:#a9b8d4;border-radius:999px;padding:5px 11px;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer}'
    + '.pf-like svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2}'
    + '.pf-like.on{color:#ff4d6d;border-color:#5d2740;background:#2a1220}'
    + '.pf-like.on svg{fill:#ff4d6d;stroke:#ff4d6d}'
    + '.pf-like-n{font-size:12px;font-weight:800;color:#a9b8d4;cursor:pointer;padding:4px 6px;border-radius:8px}'
    + 'html[data-theme="light"] .pf-like{background:#F7F5FF;border-color:#D9D2FB;color:#4a3d78}'
    + 'html[data-theme="light"] .pf-like.on{background:#FFE9EF;border-color:#F3BFCE;color:#D02A50}'
    + '.pf-pg-post{background:#131d33;border:1px solid #1e2b45;border-radius:14px;padding:10px 12px;margin-bottom:6px}'
    + '.pf-pg-post>*:last-child{margin-bottom:0}'
    + '.pf-pg-cm:empty,.pf-pg-sum:empty{display:none}'
    + '#pf-feed-list .pf-pg-post+.pf-pg-post{margin-top:6px}'
    + '.pf-pg-ph{display:flex;align-items:center;gap:8px;margin-bottom:6px}'
    + '.pf-pg-ph b{font-size:12.5px;flex:1;text-align:start}'
    + '.pf-pg-who,.pf-pg-nm,.pf-cm-who,.pf-cm-nm{cursor:pointer}'
    + '.pf-pg-who,.pf-cm-who{display:inline-flex;align-items:center}'
    + '.pf-pg-nm:hover,.pf-cm-nm:hover{text-decoration:underline}'
    + '.pf-pg-nm{display:inline-flex;align-items:center;gap:5px;max-width:100%}'
    + '.pf-pg-ph span{font-size:10.5px;color:#8fa0c0}'
    + '.pf-pg-pb{font-size:13.5px;line-height:1.75;white-space:pre-wrap;word-break:break-word;text-align:start}'
    + '.pf-pg-del{border:1px solid #4a2436;background:#2a1522;color:#ff9db0;border-radius:9px;font-size:11px;padding:4px 8px;cursor:pointer;font-family:inherit}'
    + '.pf-pg-empty{font-size:12px;color:#8fa0c0;text-align:center;padding:14px 0}'
    + 'html[data-theme="light"] .pf-pg{background:#fff;color:#1B1440}'
    + 'html[data-theme="light"] .pf-pg-av{border-color:#fff}'
    + 'html[data-theme="light"] .pf-pg-sub,html[data-theme="light"] .pf-pg-cnt span,html[data-theme="light"] .pf-pg-ph span{color:#7b719e}'
    + 'html[data-theme="light"] .pf-pg-cnt div,html[data-theme="light"] .pf-pg-frrow,html[data-theme="light"] .pf-pg-post{background:#F7F5FF;border-color:#E4E0FB}'
    + 'html[data-theme="light"] .pf-pg-acts button{background:#F7F5FF;border-color:#D9D2FB;color:#1B1440}'
    + 'html[data-theme="light"] .pf-pg-acts button.pri{color:#fff}'
    + 'html[data-theme="light"] .pf-pg-new textarea{background:#F7F5FF;border-color:#D9D2FB;color:#1B1440}'
    + 'html[data-theme="light"] .pf-prof-i{background:#F7F5FF;border-color:#E4E0FB;color:#5a4f86}'
    + 'html[data-theme="light"] .pf-prof-i svg{fill:#8a7fc0}'
    /* v338: ألوان الشات — الوارد رمادي والصادر أزرق، والهيدر والخلفية رمادي/أزرق هادي */
    + '.pf-fr{--cova-in:#3B4657;--cova-out:#2C6BED}'
    + '.pf-fr-msgs{background:linear-gradient(180deg,#101722,#131b27 60%,#151d2a)}'
    + '.pf-chat-h{background:linear-gradient(135deg,#1C2637,#243349);border-bottom:1px solid rgba(140,165,205,.18)}'
    + '.pf-chat-h b{color:#fff}'
    + '.pf-chat-who span{color:#9fb3cf}'
    + '.pf-chat-back{background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.18);color:#e6eefb}'
    + '.pf-fr-m.me{background:var(--cova-out);color:#fff;border-bottom-left-radius:6px}'
    + '.pf-fr-m.them{background:var(--cova-in);color:#eaf0f9;border-bottom-right-radius:6px}'
    + '.pf-fr-m .pf-fr-t{color:rgba(233,240,250,.62)}'
    + '.pf-fr-m.them .pf-fr-t{color:rgba(214,225,240,.6)}'
    + '.pf-chat-comp{background:#0f1622;border-top:1px solid rgba(140,165,205,.16)}'
    + '.pf-chat-bar{background:#1a2333;border:1px solid rgba(140,165,205,.2)}'
    + '.pf-chat-send{background:var(--cova-out);color:#fff;box-shadow:0 4px 12px rgba(44,107,237,.35)}'
    + '.pf-fr-mn{color:#9fb3cf}'
    + 'html[data-theme="light"] .pf-fr{--cova-in:#EEF1F5;--cova-out:#2C6BED}'
    + 'html[data-theme="light"] .pf-fr-msgs{background:#F4F6FA}'
    + 'html[data-theme="light"] .pf-chat-h{background:linear-gradient(135deg,#33425C,#3E5170)}'
    + 'html[data-theme="light"] .pf-chat-who b{color:#fff}'
    + 'html[data-theme="light"] .pf-fr-m.me{color:#fff}'
    + 'html[data-theme="light"] .pf-fr-m.them{color:#1B2434}'
    + 'html[data-theme="light"] .pf-fr-m.them .pf-fr-t{color:rgba(30,42,60,.55)}'
    + 'html[data-theme="light"] .pf-chat-comp{background:#fff;border-top:1px solid #E2E8F1}'
    + 'html[data-theme="light"] .pf-chat-bar{background:#F3F5F9;border:1px solid #DEE4EE}'
    + 'html[data-theme="light"] .pf-chat-bar input{color:#16202E}'
    + 'html[data-theme="light"] .pf-fr-mn{color:#5B6B84}'
    /* v340: طبقة أخيرة تضمن ألوان الفقاعات (الوارد رمادي/الصادر أزرق) مهما كان ترتيب القواعد القديمة */
    + '.pf-fr .pf-fr-m.me{background:var(--cova-out) !important;background-image:none !important;color:#fff !important}'
    + '.pf-fr .pf-fr-m.them{background:var(--cova-in) !important;background-image:none !important;color:#E7ECF3 !important}'
    + '.pf-fr .pf-fr-m.me .pf-fr-t{color:rgba(255,255,255,.72) !important}'
    + '.pf-fr .pf-fr-m.them .pf-fr-t{color:rgba(214,225,240,.62) !important}'
    + 'html[data-theme="light"] .pf-fr .pf-fr-m.me{color:#fff !important}'
    + 'html[data-theme="light"] .pf-fr .pf-fr-m.them{color:#1B2434 !important}'
    + 'html[data-theme="light"] .pf-fr .pf-fr-m.them .pf-fr-t{color:rgba(30,42,60,.55) !important}';


  var ICON_IMG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm1 13h14l-4.2-5.6-3.1 4-2.2-2.6L5 17zm3.2-6.4a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8z"/></svg>';
  var ICON_SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 9V5.2c0-.6.7-.9 1.1-.5l7 6.4c.3.3.3.8 0 1l-7 6.4c-.4.4-1.1.1-1.1-.5V14c-5 0-8.2 1.6-10.4 4.6-.3.4-.9.2-.9-.3C2.7 12.7 6.6 9.3 14 9z"/></svg>';
  var CAM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 7.6 6H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-2.6L15 4H9zm3 5.2a4.8 4.8 0 1 1 0 9.6 4.8 4.8 0 0 1 0-9.6z"/></svg>';
  function covaFlag(k) { var c = (S.data && S.data.cfg) || {}; return c[k] !== false; }
  function pickImage(maxW, maxH, cb) {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.style.display = 'none';
    document.body.appendChild(inp);
    inp.onchange = function () {
      var file = inp.files && inp.files[0];
      if (inp.parentNode) inp.parentNode.removeChild(inp);
      if (!file) return;
      var rd = new FileReader();
      rd.onload = function () {
        var im = new Image();
        im.onload = function () {
          try {
            var sc = Math.min(1, maxW / im.width, maxH / im.height);
            var w = Math.max(1, Math.round(im.width * sc)), h = Math.max(1, Math.round(im.height * sc));
            var cv = document.createElement('canvas');
            cv.width = w; cv.height = h;
            var cx = cv.getContext('2d');
            cx.fillStyle = '#0f1728';
            cx.fillRect(0, 0, w, h);
            cx.drawImage(im, 0, 0, w, h);
            var du = cv.toDataURL('image/jpeg', 0.72);
            cb((du.split(',')[1] || ''), 'image/jpeg');
          } catch (e) { cb('', ''); }
        };
        im.onerror = function () { cb('', ''); };
        im.src = rd.result;
      };
      rd.onerror = function () { cb('', ''); };
      rd.readAsDataURL(file);
    };
    inp.click();
  }
  function uploadPic(kind, cb) {
    pickImage(kind === 'cover' ? 1200 : 480, kind === 'cover' ? 600 : 480, function (b64, mime) {
      if (!b64) { cb(null); return; }
      api('/profile/' + kind, { method: 'POST', body: { image: b64, mime: mime } }).then(function (r) {
        cb(r && r.ok ? r : null);
      }).catch(function () { cb(null); });
    });
  }
  function peopleList(title, path) {
    var o = overlay('<div class="pf-likers"><b>' + esc(title) + '</b><div id="pf-ppl"><div class="pf-pg-empty">' + esc(T('بيحمّل…', 'Loading…')) + '</div></div></div>');
    var box = o.querySelector('#pf-ppl');
    var after = 0, done = false, painted = false;
    function draw(list, append) {
      var html = list.map(function (u) {
        return '<div class="pf-pg-frrow" data-pick="' + u.id + '">' + av(u.picture, u.name, 38) + '<b>' + esc(u.name) + (u.owner ? ' ' + CROWN : '') + '</b></div>';
      }).join('');
      if (!list.length && !append) html = '<div class="pf-pg-empty">' + esc(T('مفيش حد لسه.', 'Nobody yet.')) + '</div>';
      if (append) box.insertAdjacentHTML('beforeend', html); else box.innerHTML = html;
      painted = true;
      Array.prototype.forEach.call(box.querySelectorAll('[data-pick]'), function (row) {
        row.onclick = function () { var nid = +row.getAttribute('data-pick'); o.remove(); openProfile(nid); };
      });
      if (!done && list.length) {
        var more = document.createElement('button');
        more.className = 'pf-pg-more';
        more.textContent = T('شوف أكتر', 'More');
        more.onclick = function () { more.remove(); load(); };
        box.appendChild(more);
      }
    }
    function load() {
      api(path + (after ? '&after=' + after : '')).then(function (r) {
        if (!r || !r.ok) {
          if (!painted) box.innerHTML = '<div class="pf-pg-empty">' + esc(T('مش متاح دلوقتي.', 'Not available right now.')) + '</div>';
          return;
        }
        var items = r.items || [];
        if (!r.next) done = true; else after = r.next;
        draw(items, painted);
      }).catch(function () {
        if (!painted) box.innerHTML = '<div class="pf-pg-empty">' + esc(T('مشكلة في الاتصال.', 'Connection problem.')) + '</div>';
      });
    }
    load();
    return o;
  }
  function style() {
    try { rxDefs(); } catch (e) {}
    if (document.getElementById('pf-fr-css')) return;
    var s = document.createElement('style'); s.id = 'pf-fr-css'; s.textContent = css + NOTIF_CSS; document.head.appendChild(s);
  }


  function fitOverlay() {
    if (!S.el || !S.open) return;
    if (!S.el.classList || !S.el.classList.contains('pf-fr-ov')) return; // community page host is sized by community.js
    var vv = window.visualViewport;
    if (!vv) return;
    S.el.style.height = vv.height + 'px';
    S.el.style.top = vv.offsetTop + 'px';
    S.el.style.bottom = 'auto';
  }
  function lockPage(on) {
    try {
      document.documentElement.style.overflow = on ? 'hidden' : '';
      document.body.style.overflow = on ? 'hidden' : '';
    } catch (e) {}
  }

  /* ---------- overlay ---------- */
  var TAB_IC = {
    feed: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.6h16a1 1 0 0 1 1 1v2.2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5.6a1 1 0 0 1 1-1zm0 5.8h16a1 1 0 0 1 1 1v2.2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2.2a1 1 0 0 1 1-1zm0 5.8h9.5a1 1 0 0 1 1 1v2.2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2.2a1 1 0 0 1 1-1z"/></svg>',
    friends: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2c4.9 0 8.8 3.2 8.8 7.2s-3.9 7.2-8.8 7.2c-.9 0-1.8-.1-2.6-.3l-4 1.9 1.2-3.2C4.6 14.9 3.2 13 3.2 10.4c0-4 3.9-7.2 8.8-7.2zm-3.4 6.1a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zm3.4 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zm3.4 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z"/></svg>',
    req: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11.2a4.1 4.1 0 1 0 0-8.2 4.1 4.1 0 0 0 0 8.2zm0 1.9c-3.4 0-6.2 1.9-6.2 4.2v2h12.4v-2c0-2.3-2.8-4.2-6.2-4.2zm9.9-8.1h1.9v2.6h2.6v1.9h-2.6v2.6h-1.9v-2.6h-2.6V7.6h2.6z"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.6 3a7.6 7.6 0 1 0 4.7 13.5l4.1 4.1 1.5-1.5-4.1-4.1A7.6 7.6 0 0 0 10.6 3zm0 2a5.6 5.6 0 1 1 0 11.2 5.6 5.6 0 0 1 0-11.2z"/></svg>',
    me: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12.1a4.6 4.6 0 1 0 0-9.2 4.6 4.6 0 0 0 0 9.2zm0 1.9c-3.7 0-7 1.9-7 4.3V20h14v-1.7c0-2.4-3.3-4.3-7-4.3z"/></svg>'
  };
  var BELL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6a6.4 6.4 0 0 0-6.4 6.4v3.1L4 14.7a1.1 1.1 0 0 0 1 1.6h14a1.1 1.1 0 0 0 1-1.6l-1.6-2.6V9A6.4 6.4 0 0 0 12 2.6zm0 18.8a2.7 2.7 0 0 0 2.6-2.1H9.4A2.7 2.7 0 0 0 12 21.4z"/></svg>';
  function notifBadge(n) {
    ['pf-fr-belln', 'pf-com-belln'].forEach(function (id) {
      var b = document.getElementById(id);
      if (!b) return;
      if (n > 0) { b.textContent = n > 99 ? '99+' : String(n); b.style.display = 'inline-flex'; }
      else b.style.display = 'none';
    });
  }
  function notifLoad() {
    if (!token()) return;
    api('/notifs').then(function (r) {
      if (!r || !r.ok) return;
      var prev = S.unread;
      S.notifs = r.items || [];
      S.unread = r.unread || 0;
      notifBadge(S.unread);
      var open = document.getElementById('pf-notif');
      if (open) paintNotifs(S.notifs);
      else if (prev !== undefined && S.unread > prev) notifToast();
      var nr = document.getElementById('pf-fr-nrow-n');
      if (nr) nr.textContent = S.unread > 99 ? '99+' : String(S.unread);
      if (!S.unread) { var row = document.getElementById('pf-fr-nrow'); if (row) row.remove(); }
    }).catch(function () {});
  }
  /* v343: توست إشعار لايف — أول ما يوصل إشعار جديد يبان في الآخر */
  function notifToast() {
    var items = S.notifs || [];
    if (!items.length) return;
    var old = document.getElementById('pf-notif-toast');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var it = items.filter(function (x) { return !x.read; })[0] || items[0];
    var w = document.createElement('div');
    w.id = 'pf-notif-toast';
    w.className = 'pf-notif-toast';
    w.innerHTML = (it.kind === 'sys' ? '<span class="pf-nt-dot"></span>' : av(it.picture, it.name, 34))
      + '<div class="pf-nt-t"><b>' + esc(it.kind === 'sys' ? T('عالم صقر', 'Sakr World') : (it.name || '')) + '</b> '
      + esc(notifText(it)) + '</div>'
      + (S.unread > 1 ? '<span class="pf-nt-n">' + (S.unread > 99 ? '99+' : S.unread) + '</span>' : '');
    document.body.appendChild(w);
    setTimeout(function () { w.classList.add('on'); }, 30);
    w.onclick = function () { if (w.parentNode) w.parentNode.removeChild(w); openNotifs(); };
    setTimeout(function () { if (w.parentNode) w.parentNode.removeChild(w); }, 7000);
  }
  /* v343: صف الإشعارات في أول تاب الأصدقاء */
  var ICON_GO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.4 4.6 8 12l7.4 7.4 1.4-1.4L10.8 12l6-6z"/></svg>';
  function notifRow() {
    var n = S.unread || 0;
    if (!n) return '';
    return '<button class="pf-fr-nrow" id="pf-fr-nrow">' + BELL
      + '<span class="pf-fr-nrow-t">' + esc(T('الإشعارات', 'Notifications')) + '</span>'
      + '<span class="pf-fr-nrow-n" id="pf-fr-nrow-n">' + (n > 99 ? '99+' : n) + '</span>'
      + '<span class="pf-fr-nrow-g">' + ICON_GO + '</span></button>';
  }
  function bindNotifRow(scope) {
    var r = scope && scope.querySelector('#pf-fr-nrow');
    if (r) r.onclick = function () { openNotifs(); };
  }
  function notifText(it) {
    var k = it.kind;
    if (k === 'react') return T('تفاعل مع بوستك', 'reacted to your post');
    if (k === 'comment') return T('علّق على بوستك', 'commented on your post');
    if (k === 'reply') return T('رد على تعليقك', 'replied to your comment');
    if (k === 'friend_req') return T('بعتلك طلب صداقة', 'sent you a friend request');
    if (k === 'friend_acc') return T('قبل طلب الصداقة', 'accepted your friend request');
    if (k === 'follow') return T('بدأ يتابعك', 'started following you');
    if (k === 'post') return T('نشر بوست جديد على الحائط', 'posted on the wall');
    if (k === 'share') return T('شارك بوستك', 'shared your post');
    if (k === 'follow') return T('بدأ يتابعك', 'started following you');
    return T('أهلاً بيك في عالم صقر — دي أول إشعاراتك.', 'Welcome to Sakr World — these are your first notifications.');
  }
  function notifGo(it) {
    api('/notifs/read', { method: 'POST', body: { id: it.id } }).then(function () { notifLoad(); }).catch(function () {});
    closeNotifs();
    if (it.kind === 'friend_req') { S.tab = 'req'; render(); load(); return; }
    if (it.kind === 'react' || it.kind === 'comment' || it.kind === 'reply') {
      S.tab = 'feed'; render(); loadFeed(true);
      setTimeout(function () {
        var post = document.querySelector('#pf-feed-list [data-post="' + it.post + '"]');
        if (post && post.scrollIntoView) post.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 900);
      return;
    }
    if (it.actor) openProfile(it.actor);
  }
  function bindChips(box) {
    Array.prototype.forEach.call(box.querySelectorAll('[data-nf]'), function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        S.nf = b.getAttribute('data-nf');
        paintNotifs(S.notifs || []);
      };
    });
  }
  function paintNotifs(items) {
    var box = document.getElementById('pf-notif-list');
    if (!box) return;
    if (!items || !items.length) { box.innerHTML = '<div class="pf-notif-empty">' + esc(T('مفيش إشعارات لسه.', 'No notifications yet.')) + '</div>'; return; }
    var NF = [['all', T('الكل', 'All')], ['social', T('صداقة ومتابعة', 'Friends & follows')], ['react', T('تفاعلات وتعليقات', 'Likes & comments')]];
    var pick = S.nf || 'all';
    var keep = function (it) {
      if (pick === 'social') return ['friend_req', 'friend_acc', 'follow', 'share', 'post'].indexOf(it.kind) >= 0;
      if (pick === 'react') return ['react', 'like', 'comment', 'reply'].indexOf(it.kind) >= 0;
      return true;
    };
    var shown = items.filter(keep);
    var chips = '<div class="pf-notif-chips">' + NF.map(function (x) {
      return '<button type="button" class="pf-notif-chip' + (pick === x[0] ? ' on' : '') + '" data-nf="' + x[0] + '">' + esc(x[1]) + '</button>';
    }).join('') + '</div>';
    if (!shown.length) { box.innerHTML = chips + '<div class="pf-notif-empty">' + esc(T('مفيش إشعارات في القسم ده.', 'Nothing in this tab.')) + '</div>'; bindChips(box); return; }
    var firstRead = -1;
    for (var i = 0; i < shown.length; i++) { if (shown[i].read) { firstRead = i; break; } }
    box.innerHTML = chips + shown.map(function (it, idx) {
      var sep = (idx === firstRead) ? '<div class="pf-notif-sep">' + esc(T('أقدم', 'Earlier')) + '</div>' : '';
      var who = it.kind === 'sys' ? esc(T('عالم صقر', 'Sakr World')) : esc(it.name || '');
      return sep + '<div class="pf-notif-row' + (it.read ? '' : ' un') + '" data-nid="' + it.id + '">'
        + (it.kind === 'sys' ? '<span class="pf-notif-dot" style="background:#0e8a9e"></span>' : av(it.picture, it.name, 34))
        + '<div class="pf-notif-t"><b>' + who + '</b> ' + esc(notifText(it))
        + (it.body && it.kind !== 'sys' ? '<span class="pf-notif-bd">' + esc(it.body) + '</span>' : '')
        + '<span class="pf-notif-w"><bdi dir="ltr">' + esc(ago(it.created_at)) + '</bdi></span></div>'
        + (it.read ? '' : '<span class="pf-notif-dot"></span>') + '</div>';
    }).join('');
    bindChips(box);
    Array.prototype.forEach.call(box.querySelectorAll('[data-nid]'), function (row) {
      row.onclick = function () {
        var id = +row.getAttribute('data-nid');
        var it = (S.notifs || []).filter(function (x) { return x.id === id; })[0];
        if (it) notifGo(it);
      };
    });
  }
  function closeNotifs() { var n = document.getElementById('pf-notif'); if (n) n.remove(); }
  function openNotifs() {
    closeNotifs();
    var w = document.createElement('div');
    w.id = 'pf-notif';
    w.className = 'pf-notif';
    w.innerHTML = '<div class="pf-notif-h"><b>' + esc(T('الإشعارات', 'Notifications')) + '</b>'
      + '<button class="pf-notif-all" id="pf-notif-all">' + esc(T('تحديد الكل كمقروء', 'Mark all read')) + '</button>'
      + '<button class="pf-notif-x" id="pf-notif-x" aria-label="' + esc(T('إغلاق', 'Close')) + '">×</button></div>'
      + '<div id="pf-notif-list"></div>';
    document.body.appendChild(w);
    paintNotifs(S.notifs || []);
    w.querySelector('#pf-notif-x').onclick = closeNotifs;
    w.querySelector('#pf-notif-all').onclick = function () {
      api('/notifs/read', { method: 'POST', body: { all: true } }).then(function () { notifLoad(); }).catch(function () {});
    };
    notifLoad();
  }

  function build() {
    if (S.el) return S.el;
    var ov = document.createElement('div');
    ov.className = 'pf-fr-ov';
    ov.innerHTML = '<div class="pf-fr"><div class="pf-fr-h"><b>' + esc(T('الأصدقاء', 'Friends')) + '</b>'
      + '<button class="pf-fr-bell" id="pf-fr-bell" aria-label="' + esc(T('الإشعارات', 'Notifications')) + '">' + BELL + '<i class="pf-fr-belln" id="pf-fr-belln"></i></button>'
      + '<button class="pf-fr-x" id="pf-fr-close">' + esc(T('إغلاق', 'Close')) + '</button></div>'
      + '<div class="pf-fr-tabs" id="pf-fr-tabs"></div><div class="pf-fr-body" id="pf-fr-body"></div></div>';
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.body.appendChild(ov);
    ov.querySelector('#pf-fr-close').onclick = close;
    var bell = ov.querySelector('#pf-fr-bell');
    if (bell) bell.onclick = function (e) { e.stopPropagation(); openNotifs(); };
    S.el = ov;
    return ov;
  }

  function close() {
    if (S.el) { S.el.remove(); S.el = null; }
    S.open = false; S.chat = null; clearInterval(S.timer); S.timer = null;
    lockPage(false);
    if (window.visualViewport) {
      window.visualViewport.removeEventListener('resize', fitOverlay);
      window.visualViewport.removeEventListener('scroll', fitOverlay);
    }
  }

  function open() {
    if (!token()) return;
    if (window.pfAccount && window.pfAccount.close) { try { window.pfAccount.close(); } catch (e) {} }
    style(); build(); S.open = true;
    // كوفا تفتح على الحائط (من البانل) — ومفيش رسالة شات مفتوحة
    S.chat = null;
    S.tab = covaCfgLocal().openWall === false ? 'friends' : 'feed';
    render();
    load();
    lockPage(true);
    fitOverlay();
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', fitOverlay);
      window.visualViewport.addEventListener('scroll', fitOverlay);
    }
    clearInterval(S.timer);
    S.timer = setInterval(function () { S.chat ? pollChat() : load(true); }, 7000);
  }

  function load(quiet) {
    api('/friends').then(function (r) {
      if (r && r.ok) { S.vip = !!r.vip; S.me = r.me || S.me; }
      if (!r || !r.ok) {
        if (!quiet && r && r.err === 'off') body('<div class="pf-fr-empty">' + esc(T('الأصدقاء متوقفين مؤقتًا.', 'Friends is turned off right now.')) + '</div>');
        return;
      }
      var prevUnread = S.unread || 0;
      S.data = r;
      if (r.cfg && typeof r.cfg === 'object') {
        try { localStorage.setItem('pf-cova-cfg', JSON.stringify(r.cfg)); } catch (e) {}
        applyCovaColors();
        if (r.cfg.openWall === false && S.tab === 'feed' && !S.chat) { S.tab = 'friends'; render(); }
      }
      if (!S.chat && (r.unread || 0) > prevUnread) play('in');
      badge(r.unread + (r.incoming || []).length);
      try {
        window.dispatchEvent(new CustomEvent('pf-fr-data', { detail: {
          friends: (r.friends || []).length, unread: r.unread || 0, incoming: (r.incoming || []).length,
        } }));
      } catch (e) {}
      var sig = '';
      try { sig = JSON.stringify((r.friends || []).map(function (f) { return [f.id, f.unread || 0, f.last && f.last.created_at, f.last && f.last.body]; })) + '|' + (r.unread || 0) + '|' + ((r.incoming || []).length); } catch (e) { sig = ''; }
      var changed = sig !== (S.sig || '');
      S.sig = sig;
      // v328: البولينج مبيعملش re-render إلا لو الداتا اتغيرت فعلاً — كان بيعيد بناء الصفوف وكروت المقترحات كل ٧ ثواني = رفرفة
      if (!S.chat && !(quiet && S.tab === 'feed') && (!quiet || changed)) render();
    }).catch(function () {});
  }

  function paintTabs() {
    if (!S.el) return;
    var d = S.data || { friends: [], incoming: [], outgoing: [], unread: 0 };
    var tabs = S.el.querySelector('#pf-fr-tabs');
    if (!tabs) return;
    // v330: الترتيب من اليمين للشمال: الحائط → الشات → الطلبات → البحث → ملفي، وأيقونات بس
    function tb(k, label, extra, cls) {
      return '<button class="pf-fr-tab' + (cls || '') + (S.tab === k ? ' on' : '') + '" data-t="' + k + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + TAB_IC[k] + (extra || '') + '</button>';
    }
    tabs.innerHTML = ''
      + tb('feed', T('الحائط', 'Wall'))
      + tb('friends', T('الشات', 'Chat'))
      + tb('req', T('الطلبات', 'Requests'), (d.incoming.length ? '<span class="pf-fr-dot">' + d.incoming.length + '</span>' : ''))
      + tb('search', T('بحث', 'Search'))
      + tb('me', T('ملفي', 'My page'), '', ' pf-fr-metab');
    Array.prototype.forEach.call(tabs.querySelectorAll('.pf-fr-tab'), function (b) {
      b.onclick = function () {
        if (b.getAttribute('data-t') === 'me') {
          var mid = (S.data && S.data.me) || S.me || 0;
          if (mid) { openProfile(mid); return; }
          // مفيش جلسة: نقولها بوضوح بدل ما الزرار يبان مش شغال
          if (window.pfAccount && window.pfAccount.open) window.pfAccount.open();
          else body('<div class="pf-fr-empty">' + esc(T('سجّل الدخول بجوجل الأول عشان تشوف ملفك.', 'Sign in with Google first to see your page.')) + '</div>');
          return;
        }
        S.qmode = false; S.tab = b.getAttribute('data-t'); render();
      };
    });
  }

  function render() {
    if (!S.el) return;
    applyCovaColors();
    paintTabs();
    if (S.qmode) return;
    // a background refresh must never rebuild the search panel under the user's fingers
    if (S.tab === 'search' && S.el.querySelector('#pf-fr-q')) return;
    if (S.tab === 'friends') renderFriends();
    else if (S.tab === 'req') renderReqs();
    else if (S.tab === 'feed') renderFeed();
    else renderSearch();
  }

  function body(html) { var b = S.el && S.el.querySelector('#pf-fr-body'); if (b) b.innerHTML = html; }



  /* ---------- request actions: two explicit buttons, drawn icons, no menus ---------- */
  var ICON_PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 2.6a1 1 0 0 1 1.4 0l5.5 5.5a1 1 0 0 1 0 1.4l-2 2a1 1 0 0 1-1 .25l-3.3 3.3.5 3.1a1 1 0 0 1-1.7.86l-3.4-3.4-4.6 4.6a1 1 0 0 1-1.4-1.4l4.6-4.6-3.4-3.4a1 1 0 0 1 .86-1.7l3.1.5 3.3-3.3a1 1 0 0 1 .25-1l2-2z"/></svg>';
  var ICON_YES = '<svg class="pf-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6.6 9.7 16.9 4 11.2l1.7-1.7 4 4L18.3 4.9 20 6.6z"/></svg>';
  var ICON_NO = '<svg class="pf-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7 4.3 4.3l6.3 6.3 6.3-6.3 1.4 1.4z"/></svg>';
  var ICON_CHAT = '<svg class="pf-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9.6l-5.6 4.4V6a2 2 0 0 1 2-2z"/></svg>';
  function actPair(id) {
    return '<span class="pf-fr-acts">'
      + '<button class="pf-fr-mini pf-yes" data-ac="' + id + '">' + ICON_YES + esc(T('قبول', 'Accept')) + '</button>'
      + '<button class="pf-fr-mini pf-no" data-no="' + id + '">' + ICON_NO + esc(T('رفض', 'Decline')) + '</button></span>';
  }
  /* one place that answers a request, whatever list the buttons sit in */
  function bindActs(scope) {
    if (!scope) return;
    Array.prototype.forEach.call(scope.querySelectorAll('[data-ac],[data-no]'), function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var yes = b.hasAttribute('data-ac');
        var id = +(yes ? b.getAttribute('data-ac') : b.getAttribute('data-no'));
        var acts = b.parentNode;
        Array.prototype.forEach.call(acts.querySelectorAll('button'), function (x) { x.disabled = true; });
        api('/friends/respond', { method: 'POST', body: { id: id, accept: yes } }).then(function () {
          if (S.people[id]) S.people[id].rel = yes ? 'friend' : '';
          if (S.data) {
            S.data.incoming = (S.data.incoming || []).filter(function (x) { return x.id !== id; });
            if (yes) { S.data.friends = S.data.friends || []; if (!S.data.friends.some(function (x) { return x.id === id; })) S.data.friends.push({ id: id }); }
          }
          var st = document.createElement('span');
          st.className = 'pf-fr-done' + (yes ? ' ok' : '');
          st.innerHTML = (yes ? ICON_YES : ICON_NO) + esc(yes ? T('تم القبول', 'Accepted') : esc(T('تم الرفض', 'Declined')));
          if (acts.parentNode) acts.parentNode.replaceChild(st, acts);
          clearSearchCache();
          paintTabs();
          setTimeout(function () { load(true); }, 900);
        }).catch(function () {
          Array.prototype.forEach.call(acts.querySelectorAll('button'), function (x) { x.disabled = false; });
        });
      };
    });
  }

  /* ---------- people list (community search) ---------- */
  function personRowHtml(u) {
    S.people[u.id] = u;
    var right, sub = '';
    if (u.rel === 'in') right = actPair(u.id);
    else if (u.rel === 'friend') { right = '<span class="pf-fr-bdg2">' + ICON_CHAT + '</span>'; sub = T('صديق بالفعل', 'Already friends'); }
    else if (u.rel === 'out') { right = ''; sub = T('طلب مرسل ومستني', 'Request sent'); }
    else right = '<button class="pf-fr-mini pri" data-add="' + u.id + '">' + esc(T('طلب صداقة', 'Add friend')) + '</button>';
    return '<div class="pf-fr-row" data-pick="' + u.id + '" data-rel="' + (u.rel || '') + '">' + av(u.picture, u.name, 46)
      + '<div class="pf-fr-nm"><b>' + esc(u.name) + '</b>'
      + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>' + right + '</div>';
  }
  function bindPersonRows(scope) {
    if (!scope) return;
    bindActs(scope);
    Array.prototype.forEach.call(scope.querySelectorAll('[data-pick]'), function (r) {
      r.onclick = function () { var id = +r.getAttribute('data-pick'); openProfile(id, S.people[id] || null); };
    });
    Array.prototype.forEach.call(scope.querySelectorAll('[data-add]'), function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var id = +b.getAttribute('data-add');
        b.disabled = true;
        api('/friends/request', { method: 'POST', body: { id: id } }).then(function (x) {
          b.textContent = (x && x.accepted) ? T('تم القبول ✓', 'Accepted ✓') : T('تم الإرسال ✓', 'Sent ✓');
          if (S.people[id]) S.people[id].rel = 'out';
          clearSearchCache();
        }).catch(function () { b.disabled = false; });
      };
    });
  }
  function searchPeople(q) {
    if (!S.el) return;
    q = String(q || '').trim();
    if (q.length < 1) { S.qmode = false; render(); return; }
    S.qmode = true;
    var my = (S.qseq = (S.qseq || 0) + 1);
    api('/friends/search?q=' + encodeURIComponent(q)).then(function (r) {
      if (my !== S.qseq) return;
      var items = (r && r.items) || [];
      body(items.length ? items.map(personRowHtml).join('')
        : '<div class="pf-fr-empty">' + esc(T('مفيش حد بالاسم ده. جرّب تكتب الإيميل كامل.', 'Nobody matches that. Try the full email.')) + '</div>');
      bindPersonRows(S.el.querySelector('#pf-fr-body'));
    }).catch(function () {});
  }

  /* ---------- people you may know (horizontal cards) ---------- */
  /* dismissal lasts for this visit only: a reload brings the cards back */
  function dismissed() {
    return Object.keys(S.sugX || {}).map(Number);
  }
  function dismiss(id) {
    S.sugX = S.sugX || {};
    S.sugX[id] = 1;
  }
  function paintSuggestions() {
    var box = S.el && (S.el.querySelector('#pf-sug-slot') || S.el.querySelector('#pf-fr-body'));
    if (!box || S.chat) return;
    api('/friends/suggest').then(function (r) {
      var skip = dismissed();
      var items = ((r && r.items) || []).filter(function (u) { return skip.indexOf(u.id) < 0 && !u.rel; }).slice(0, 10);
      if (!items.length) return;
      var sig2 = items.map(function (u) { return u.id; }).join(',') + '|' + skip.join(',');
      var have = box.querySelector('#pf-sug-wrap');
      // v328: نفس الكروت = منعملش إعادة بناء (كانت بتترسم من جديد كل بولينج = وميض في الصور)
      if (have && have.getAttribute('data-sig') === sig2) return;
      if (have) have.remove();
      var sec = document.createElement('div');
      sec.id = 'pf-sug-wrap';
      sec.setAttribute('data-sig', sig2);
      sec.innerHTML = '<div class="pf-sug-h"><span>' + esc(T('حسابات مقترحة', 'Suggested accounts')) + '</span>'
        + '<button class="pf-sug-all" id="pf-sug-all">' + esc(T('شوف الكل', 'See all')) + '</button></div>'
        + '<div class="pf-sug-row">' + items.map(function (u) {
          S.people[u.id] = u;
          var mp = (u.mutualPics || []).slice(0, 3).map(function (p, i) {
            var nm = (u.mutualNames || [])[i] || '';
            // الحرف دايمًا تحت الصورة: لو الصورة مش موجودة أو بطيئة، مش بنشوف دايرة فاضية
            return '<span class="pf-sug-mp pf-sug-mp' + i + '">' + esc(initial(nm))
              + (p ? '<img src="' + esc(p) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '</span>';
          }).join('');
          return '<div class="pf-sug"><button class="pf-sug-x" data-x="' + u.id + '" aria-label="' + esc(T('إخفاء', 'Hide')) + '">×</button>'
            + '<div class="pf-sug-av" data-pick="' + u.id + '">' + av(u.picture, u.name, 96) + '</div>'
            + '<b data-pick="' + u.id + '"><span class="pf-sug-nm">' + esc(u.name) + '</span>'
            + (u.verified || u.owner ? '<svg class="pf-vf" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l2.4 2 3.1-.3 1 3 2.6 1.7-1.2 2.9 1.2 2.9-2.6 1.7-1 3-3.1-.3-2.4 2-2.4-2-3.1.3-1-3L3.9 16l1.2-2.9L3.9 10l2.6-1.7 1-3 3.1.3z"/><path d="M10.6 15.6l-2.9-2.9 1.3-1.3 1.6 1.6 4-4 1.3 1.3z" fill="#fff"/></svg>' : '')
            + '</b>'
            + '<span class="pf-sug-mut">' + (u.mutual ? '<span class="pf-sug-mps">' + mp + '</span>' + u.mutual + ' ' + esc(T('أصدقاء مشتركين', 'mutual friends')) : esc(T('على عالم صقر', 'On Sakr World'))) + '</span>'
            + '<button class="pf-sug-add" data-add="' + u.id + '">' + esc(T('أضف صديق', 'Add friend')) + '</button></div>';
        }).join('') + '</div>';
      box.appendChild(sec);
      bindPersonRows(sec);
      var allBtn = sec.querySelector('#pf-sug-all');
      if (allBtn) allBtn.onclick = function () { S.qmode = false; S.tab = 'search'; render(); };
      Array.prototype.forEach.call(sec.querySelectorAll('[data-x]'), function (b) {
        b.onclick = function (e) {
          e.stopPropagation();
          var id = +b.getAttribute('data-x');
          dismiss(id);
          var card = b.closest('.pf-sug');
          if (card) card.remove();
          if (!sec.querySelectorAll('.pf-sug').length) sec.remove();
        };
      });
    }).catch(function () {});
  }

  /* ---------- دعوة أصدقاء لكوفا: واتساب / مشاركة / نسخ اللينك ---------- */
  var INVITE_LINK = 'https://ahmedsakr53.github.io/#/community';
  var ICON_INV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 12a3.5 3.5 0 1 0-3.5 3.5A3.5 3.5 0 0 0 15.5 12zm-9 0a3.5 3.5 0 1 0 3.5-3.5A3.5 3.5 0 0 0 6.5 12zM4 19.2c0-1.9 1.1-3.2 2.5-3.2S9 17.3 9 19.2v.8H4v-.8zm7.5 0c0-1.9 1.1-3.2 2.5-3.2s2.5 1.3 2.5 3.2v.8h-5v-.8z"/></svg>';
  var ICON_WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 20zm4.5-5.9c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1-.6.8-.8 1-.3.2-.5.1a6.5 6.5 0 0 1-1.9-1.2 7.3 7.3 0 0 1-1.3-1.7c-.1-.2 0-.4.1-.5l.4-.5c.1-.1.2-.3.3-.4s0-.3 0-.4-.5-1.3-.7-1.7-.3-.4-.5-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4 5.3 5.3 0 0 0 3.2.6 2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.2-.2-.4-.3z"/></svg>';
  var ICON_SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 16.1a3 3 0 0 0-2 .8l-6.4-3.7a3.4 3.4 0 0 0 0-2.4L16 7.1a3 3 0 1 0-.9-2.1v.3L8.6 9a3 3 0 1 0 0 6l6.5 3.7v.3a3 3 0 1 0 2.9-2.9z"/></svg>';
  var ICON_COPY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h9a2 2 0 0 1 2 2v9h-2V5H9V3zm-4 4h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z"/></svg>';
  function invCount() { try { return Math.max(0, parseInt(localStorage.getItem('pf-inv-n') || '0', 10) || 0); } catch (e) { return 0; } }
  function invBump() { try { localStorage.setItem('pf-inv-n', String(invCount() + 1)); } catch (e) {} }
  var INVITE_TEXT = 'جرّب كوفا على عالم صقر: حائط وأصدقاء وشات في مكان واحد. سجّل بجوجل وابدأ من هنا: ' + INVITE_LINK;
  function invMsg() {
    var c = covaCfgLocal();
    var t = String(c.inviteText || '').trim() || INVITE_TEXT;
    var full = t.indexOf('{link}') > -1 ? t.replace('{link}', INVITE_LINK) : (t.indexOf(INVITE_LINK) > -1 ? t : (t + ' ' + INVITE_LINK));
    // لو النص بقى طويل على واتساب: نقصّر الكلام بس، واللينك يفضل كامل في الآخر
    var MAX = 900;
    if (full.length > MAX) {
      var room = MAX - INVITE_LINK.length - 2;
      var head = full.split(INVITE_LINK)[0].replace(/\s+$/, '');
      if (room > 60 && head.length > room) head = head.slice(0, room).replace(/\s+\S*$/, '') + '…';
      full = head + ' ' + INVITE_LINK;
    }
    return full;
  }
  var ICON_DL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3h2v9.1l3.2-3.2 1.4 1.4L12 15.9l-5.6-5.6 1.4-1.4L11 12.1V3z"/><path d="M5 18h14v2H5z"/></svg>';
  function instState() {
    try { return (window.pfInstallReady ? window.pfInstallReady() : {}) || {}; } catch (e) { return {}; }
  }
  function instBar() {
    if (instState().installed) return '';
    return '<button class="pf-inst-btn" id="pf-inst-cova">' + ICON_DL
      + '<span>' + esc(T('ثبّت عالم صقر على شاشتك', 'Install Sakr World on your screen')) + '</span>'
      + '<b>' + esc(T('تطبيق', 'App')) + '</b></button>';
  }
  function bindInstall(root) {
    var b = root && root.querySelector('#pf-inst-cova');
    if (b) b.onclick = function () { try { if (window.pfInstall) window.pfInstall(); } catch (e) {} };
  }
  function invBar() {
    var c = covaCfgLocal();
    if (c.inviteOn === false) return '';
    var n = invCount();
    return '<button class="pf-inv-btn" id="pf-inv-open">' + ICON_INV + '<span>' + esc(T('ادعُ أصدقاءك', 'Invite your friends')) + '</span>'
      + (n ? '<b>' + esc(T('دعوت ' + n, 'Invited ' + n)) + '</b>' : '') + '</button>';
  }
  function bindInvite(root) {
    var btn = root && root.querySelector('#pf-inv-open');
    if (btn) btn.onclick = openInvite;
  }
  function openInvite() {
    var msg = invMsg();
    var o = overlay('<div class="pf-inv"><h4>' + esc(T('ادعُ أصدقاءك لكوفا', 'Invite your friends to Cova')) + '</h4>'
      + '<p>' + esc(T('ابعت الدعوة على واتساب أو أي تطبيق تاني، واللينك بيفتح كوفا على طول.', 'Send it on WhatsApp or any other app; the link opens Cova straight away.')) + '</p>'
      + '<div class="pf-inv-txt">' + esc(msg) + '</div>'
      + '<div class="pf-inv-acts">'
      + '<button class="wa" data-inv="wa">' + ICON_WA + '<span>' + esc(T('واتساب', 'WhatsApp')) + '</span></button>'
      + '<button class="sh" data-inv="sh">' + ICON_SHARE + '<span>' + esc(T('مشاركة في تطبيق تاني', 'Share to another app')) + '</span></button>'
      + '<button data-inv="cp">' + ICON_COPY + '<span>' + esc(T('نسخ اللينك', 'Copy the link')) + '</span></button></div>'
      + '<div class="pf-inv-note" id="pf-inv-note"></div>'
      + '<button class="pf-inv-x" id="pf-inv-x">' + esc(T('إغلاق', 'Close')) + '</button></div>');
    var note = o.querySelector('#pf-inv-note');
    function done(txt) {
      invBump();
      note.textContent = txt;
      var n = invCount();
      var bar = S.el && S.el.querySelector('#pf-inv-open b');
      if (bar) bar.textContent = T('دعوت ' + n, 'Invited ' + n);
      else if (S.el && S.el.querySelector('#pf-inv-open')) {
        var b2 = S.el.querySelector('#pf-inv-open');
        var tag = document.createElement('b'); tag.textContent = T('دعوت ' + n, 'Invited ' + n); b2.appendChild(tag);
      }
    }
    o.querySelector('#pf-inv-x').onclick = function () { o.remove(); };
    o.querySelector('[data-inv="wa"]').onclick = function () {
      try { window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank', 'noopener'); } catch (e) {}
      done(T('تمام — كمّل البعت في واتساب.', 'Done — finish sending it in WhatsApp.'));
    };
    o.querySelector('[data-inv="sh"]').onclick = function () {
      if (navigator.share) {
        navigator.share({ title: 'عالم صقر — كوفا', text: msg, url: INVITE_LINK }).then(function () {
          done(T('اتشيركت. شكراً!', 'Shared. Thanks!'));
        }).catch(function () {});
      } else {
        try { navigator.clipboard.writeText(msg); } catch (e) {}
        done(T('المشاركة مش مدعومة هنا — اللينك اتنسخ.', 'Sharing is not supported here — the link is copied.'));
      }
    };
    o.querySelector('[data-inv="cp"]').onclick = function () {
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = msg; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        ta.remove();
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg).then(function () { done(T('اللينك اتنسخ.', 'Link copied.')); }).catch(function () { fallback(); done(T('اللينك اتنسخ.', 'Link copied.')); });
      } else { fallback(); done(T('اللينك اتنسخ.', 'Link copied.')); }
    };
  }

  function renderFriends() {
    var d = S.data || { friends: [] };
    if (!d.friends.length) {
      body(notifRow() + invBar() + instBar() + '<div class="pf-fr-empty">' + esc(T('لسه مفيش أصدقاء. ابحث فوق بالاسم أو الإيميل وابعت طلب.', 'No friends yet. Search above by name or email and send a request.')) + '</div>');
      bindInvite(S.el && S.el.querySelector('#pf-fr-body'));
      bindInstall(S.el && S.el.querySelector('#pf-fr-body'));
      bindNotifRow(S.el && S.el.querySelector('#pf-fr-body'));
      paintSuggestions();
      return;
    }
    body(notifRow() + invBar() + instBar() + d.friends.map(function (f) {
      var last = f.last ? ((f.last.mine ? T('إنت: ', 'You: ') : '') + f.last.body) : T('ابدأ الكلام', 'Say hello');
      var t = f.last ? timeOf(f.last.created_at) : '';
      return '<div class="pf-fr-row pf-fr-conv" data-id="' + f.id + '">' + av(f.picture, f.name, 56)
        + '<div class="pf-fr-nm"><b><span class="pf-vc-wrap' + vcCls(f.vcolor) + '">' + esc(f.name) + '</span>' + rkSm(f.rank, f.sub) + '</b><span>' + esc(String(last).slice(0, 46)) + '</span></div>'
        + '<div class="pf-fr-meta">' + (t ? '<i>' + esc(t) + '</i>' : '') + (f.unread ? '<span class="pf-fr-bdg">' + f.unread + '</span>' : '') + '</div>'
        + '</div>';
    }).join(''));
    var b = S.el.querySelector('#pf-fr-body');
    bindInvite(b);
    bindInstall(b);
    bindNotifRow(b);
    if (b && !b.querySelector('#pf-sug-slot')) {
      var slot = document.createElement('div');
      slot.id = 'pf-sug-slot';
      b.appendChild(slot);
    }
    Array.prototype.forEach.call(b.querySelectorAll('[data-rm]'), function (btn) {
      btn.onclick = function (e) {
        e.stopPropagation();
        var id = +btn.getAttribute('data-rm');
        ask(T('تحذف صديق؟', 'Remove this friend?'), T('احذف', 'Remove'), function () {
          api('/friends/remove', { method: 'POST', body: { id: id } }).then(function () { load(); });
        });
      };
    });
    Array.prototype.forEach.call(b.querySelectorAll('.pf-fr-row'), function (row) {
      row.onclick = function (e) {
        var id = +row.getAttribute('data-id');
        if (e.target && e.target.tagName === 'IMG') return openProfile(id);
        openChat(id);
      };
    });
    paintSuggestions();
  }

  var FEED = { items: [], after: 0, done: false };
  function renderFeed() {
    var d = S.data || {};
    var meObj = (d.friends || []).filter(function (x) { return x.id === d.me; })[0] || {};
    body(composerHtml('pf-feed') + '<div id="pf-feed-list"><div class="pf-fr-empty">…</div></div>');
    var b = S.el.querySelector('#pf-fr-body');
    bindComposer(b, 'pf-feed', d.me, function () { FEED = { items: [], after: 0, done: false }; loadFeed(true); });
    loadFeed(true);
    if (!renderFeed.timer) {
      renderFeed.timer = setInterval(function () {
        if (!S.el || S.tab !== 'feed' || !S.el.querySelector('#pf-feed-list')) return;
        if (document.activeElement && document.activeElement.id === 'pf-feed-txt') return;
        api('/feed').then(function (r) {
          if (!r || !r.ok) return;
          (r.items || []).forEach(function (p) {
            var post = document.querySelector('#pf-feed-list [data-post="' + p.id + '"]');
            if (!post) return;
            var cur = post.getAttribute('data-count') || '0';
            if (String(p.likes || 0) !== String(cur)) {
              post.setAttribute('data-count', String(p.likes || 0));
              post.setAttribute('data-rx', JSON.stringify(p.rx || {}));
              var c = post.querySelector('.pf-like-n');
              if (c) c.textContent = p.likes ? String(p.likes) : T('أول واحد', 'Be the first');
              var sum = post.querySelector('.pf-pg-sum');
              if (sum) sum.innerHTML = rxSummary(p.rx);
            }
            var ct = post.querySelector('[data-cmt] span');
            if (ct && p.comments !== undefined) {
              var want = T('تعليق', 'Comment') + (p.comments ? ' ' + p.comments : '');
              if (ct.textContent.trim() !== want) ct.textContent = want;
            }
          });
        }).catch(function () {});
      }, 25000);
    }
  }
  function loadFeed(reset) {
    var box = S.el && S.el.querySelector('#pf-feed-list');
    if (!box) return;
    if (reset) { FEED.items = []; FEED.after = 0; FEED.done = false; }
    api('/feed' + (FEED.after ? '?before=' + FEED.after : '')).then(function (r) {
      if (!r || !r.ok) { if (!FEED.items.length) box.innerHTML = '<div class="pf-fr-empty">' + esc(T('مفيش بوستات لسه.', 'No posts yet.')) + '</div>'; return; }
      var items = r.items || [];
      FEED.items = FEED.items.concat(items);
      FEED.after = r.next || 0;
      if (!r.next) FEED.done = true;
      var meId = (S.data && S.data.me) || 0;
      box.innerHTML = FEED.items.map(function (p) {
        var html = postCard(p, !!p.canDel || String(p.author) === String(meId));
        return p.pinned ? '<div class="pf-feed-pin">' + ICON_PIN + '<span>' + esc(T('مثبّت', 'Pinned')) + '</span></div>' + html : html;
      }).join('')
        || '<div class="pf-fr-empty">' + esc(T('مفيش بوستات لسه.', 'No posts yet.')) + '</div>';
      if (!FEED.done && FEED.items.length) {
        var more = document.createElement('button');
        more.className = 'pf-pg-more'; more.textContent = T('شوف الأقدم', 'Older posts');
        more.onclick = function () { more.remove(); loadFeed(false); };
        box.appendChild(more);
      }
      bindPosts(box, function () { FEED = { items: [], after: 0, done: false }; loadFeed(true); });
    }).catch(function () {});
  }

  function renderReqs() {
    var d = S.data || { incoming: [], outgoing: [] };
    var html = '';
    if (d.incoming.length) {
      html += '<div class="pf-fr-nm" style="padding:8px 4px"><b style="font-size:12.5px;color:#a7b4d0">' + esc(T('طلبات جاتلك', 'Requests to you')) + '</b></div>';
      html += d.incoming.map(function (u) {
        return '<div class="pf-fr-row" data-rel="in" data-id="' + u.id + '">' + av(u.picture, u.name, 38)
          + '<div class="pf-fr-nm"><b>' + esc(u.name) + rkSm(u.rank, u.sub) + '</b><span>' + esc(T('بعتهالك طلب', 'Sent you a request')) + '</span></div>'
          + actPair(u.id) + '</div>';
      }).join('');
    }
    if (d.outgoing.length) {
      html += '<div class="pf-fr-nm" style="padding:14px 4px 8px"><b style="font-size:12.5px;color:#a7b4d0">' + esc(T('طلبات بعتها ولسه مستنية', 'Requests you sent')) + '</b></div>';
      html += d.outgoing.map(function (u) {
        return '<div class="pf-fr-row" data-id="' + u.id + '">' + av(u.picture, u.name, 38)
          + '<div class="pf-fr-nm"><b>' + esc(u.name) + rkSm(u.rank, u.sub) + '</b><span>' + esc(T('مستنية القبول', 'Waiting')) + '</span></div>'
          + '<button class="pf-fr-mini" data-cn="' + u.id + '">' + esc(T('إلغاء', 'Cancel')) + '</button></div>';
      }).join('');
    }
    body(html || '<div class="pf-fr-empty">' + esc(T('مفيش طلبات دلوقتي.', 'No requests right now.')) + '</div>');
    var b = S.el.querySelector('#pf-fr-body');
    function bind(attr, fn) {
      Array.prototype.forEach.call(b.querySelectorAll('[' + attr + ']'), function (x) {
        x.onclick = function (e) { e.stopPropagation(); fn(+x.getAttribute(attr)); };
      });
    }
    bindActs(b);
    bind('data-cn', function (id) { api('/friends/remove', { method: 'POST', body: { id: id } }).then(function () { load(); }); });
    Array.prototype.forEach.call(b.querySelectorAll('.pf-fr-row[data-id]'), function (row) {
      row.style.cursor = 'pointer';
      row.onclick = function (e) {
        if (e.target && e.target.closest && e.target.closest('button')) return;
        openProfile(+row.getAttribute('data-id'));
      };
    });
  }

  function renderSearch() {
    var st = S.search || (S.search = { q: '', live: '', res: '', sug: false, sugHtml: '' });
    body('<div class="pf-fr-search"><input id="pf-fr-q" autocomplete="off" placeholder="' + esc(T('اسم أو إيميل', 'Name or email')) + '">'
      + '<button class="pf-fr-mini pri" id="pf-fr-go">' + esc(T('دوّر', 'Search')) + '</button></div>'
      + '<div id="pf-fr-live"></div>'
      + '<div style="margin:10px 2px 4px"><button class="pf-fr-mini" id="pf-fr-sugg" aria-expanded="' + (st.sug ? 'true' : 'false') + '">' + esc(T('اقتراحات لناس تضيفهم', 'People you can add')) + '</button></div>'
      + '<div id="pf-fr-slist" style="display:none"></div>');
    var q = S.el.querySelector('#pf-fr-q');
    var live = S.el.querySelector('#pf-fr-live');
    var sl = S.el.querySelector('#pf-fr-slist');
    var sb = S.el.querySelector('#pf-fr-sugg');
    var tmr = null, seqLive = 0, seqRes = 0;
    var HINT = '<div class="pf-fr-empty">' + esc(T('اكتب حرفين على الأقل وهتظهرلك الاقتراحات تحت.', 'Type at least two letters and suggestions appear below.')) + '</div>';
    var NONE = '<div class="pf-fr-empty">' + esc(T('مفيش حد بالاسم أو الإيميل ده. جرّب تكتب الإيميل كامل.', 'Nobody matches that name or email. Try the full email.')) + '</div>';
    var ERR = '<div class="pf-fr-empty">' + esc(T('حصلت مشكلة، جرّب تاني.', 'Something went wrong, try again.')) + '</div>';

    function label(u) {
      if (u.rel === 'friend') return T('صديق بالفعل', 'Already friends');
      if (u.rel === 'out') return T('طلب مرسل ومستني', 'Request sent');
      if (u.rel === 'in') return T('بعتهالك طلب', 'Sent you a request');
      return '';
    }
    function moreHint(total) {
      return total > 10 ? '<div class="pf-fr-more" id="pf-fr-more">' + esc(T('بتشوف 10 من ', 'Showing 10 of ')) + total + ' — ' + esc(T('انزل تحت لباقي الناس', 'scroll for more')) + '</div>' : '';
    }
    function grow() {
      var box = S.el && S.el.querySelector('#pf-fr-body');
      var host = S.el && S.el.querySelector('#pf-fr-live');
      if (!box || !host || !st.all || !st.all.length) return;
      if (st.shown >= st.all.length) return;
      st.shown = Math.min(st.all.length, st.shown + 10);
      host.innerHTML = st.all.slice(0, st.shown).map(rowHtml).join('') + moreHint(st.all.length);
      st.live = host.innerHTML;
      bind(host);
    }
    function rowHtml(u) {
      S.people[u.id] = u;
      var lb = label(u);
      var right;
      if (u.rel === 'in') right = actPair(u.id);
      else if (u.rel === 'friend') right = '<span class="pf-fr-bdg2">' + ICON_CHAT + '</span>';
      else if (u.rel === 'out') right = '';
      else right = '<button class="pf-fr-mini pri" data-add="' + u.id + '">' + esc(T('أضِف', 'Add')) + '</button>';
      return '<div class="pf-fr-row" data-pick="' + u.id + '" data-rel="' + (u.rel || '') + '">' + av(u.picture, u.name, 34)
        + '<div class="pf-fr-nm"><b><span class="pf-vc-wrap' + vcCls(u.vcolor) + '">' + esc(u.name) + '</span>' + rkSm(u.rank, u.sub) + (u.owner ? ownerMark(false) : '') + '</b>' + (lb ? '<span>' + esc(lb) + '</span>' : '') + '</div>'
        + right + '</div>';
    }
    function bind(scope) {
      if (!scope) return;
      bindActs(scope);
      Array.prototype.forEach.call(scope.querySelectorAll('[data-add]'), function (btn) {
        btn.onclick = function (e) {
          e.stopPropagation();
          btn.disabled = true;
          api('/friends/request', { method: 'POST', body: { id: +btn.getAttribute('data-add') } }).then(function (x) {
            btn.textContent = (x && x.accepted) ? T('اتقبلت', 'Accepted') : T('اتبعت', 'Sent');
            st.sugHtml = '';
            load();
          });
        };
      });
      Array.prototype.forEach.call(scope.querySelectorAll('[data-pick]'), function (r) {
        r.onclick = function () { pick(+r.getAttribute('data-pick'), r.getAttribute('data-rel') || ''); };
      });
    }
    function pick(id, rel) {
      openProfile(id, S.people[id] || null);
    }
    function run(v, target) {
      v = (v || '').trim();
      var isLive = target === live;
      var my = isLive ? ++seqLive : ++seqRes;
      api('/friends/search?q=' + encodeURIComponent(v)).then(function (r) {
        if (isLive ? my !== seqLive : my !== seqRes) return;
        var items = (r && r.items) || [];
        var foundPosts = (r && r.posts) || [];
        st.all = items;
        st.shown = 10;
        var postHtml = '';
        if (foundPosts.length) {
          postHtml = '<div class="pf-notif-sep">' + esc(T('بوستات فيها الكلمة دي', 'Posts with this word')) + '</div>'
            + foundPosts.map(function (p) { return postCard(p, false); }).join('');
        }
        var peopleHtml = items.length ? items.slice(0, 10).map(rowHtml).join('') + moreHint(items.length) : (foundPosts.length ? '' : NONE);
        target.innerHTML = peopleHtml + postHtml;
        if (isLive) st.live = target.innerHTML; else st.res = target.innerHTML;
        bind(target);
        if (foundPosts.length) bindPosts(target, null);
      }).catch(function () {
        target.innerHTML = ERR;
        if (isLive) st.live = ERR; else st.res = ERR;
      });
    }

    // restore what the visitor already had, so a background refresh or a tab switch never wipes it
    var bodyEl = S.el.querySelector('#pf-fr-body');
    if (bodyEl && !bodyEl.__pfScroll) {
      bodyEl.__pfScroll = true;
      bodyEl.addEventListener('scroll', function () {
        if (bodyEl.scrollTop + bodyEl.clientHeight >= bodyEl.scrollHeight - 120) grow();
      }, { passive: true });
    }
    q.value = st.q || '';
    live.innerHTML = st.live || '';
    sl.innerHTML = st.sugHtml || '';
    sl.style.display = st.sug ? '' : 'none';
    if (st.sug && st.sugHtml) bind(sl);
    bind(live);

    q.addEventListener('input', function () {
      st.q = q.value;
      clearTimeout(tmr);
      tmr = setTimeout(function () { run(q.value, live); }, 320);
    });
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { clearTimeout(tmr); run(q.value, live); } });
    S.el.querySelector('#pf-fr-go').onclick = function () { clearTimeout(tmr); run(q.value, live); };

    sb.onclick = function () {
      st.sug = !st.sug;
      sb.setAttribute('aria-expanded', st.sug ? 'true' : 'false');
      sl.style.display = st.sug ? '' : 'none';
      if (!st.sug) return;
      if (st.sugHtml) { sl.innerHTML = st.sugHtml; bind(sl); return; }
      sl.innerHTML = '<div class="pf-fr-empty">…</div>';
      api('/friends/suggest').then(function (r) {
        var items = (r && r.items) || [];
        st.sugHtml = items.length ? items.map(rowHtml).join('')
          : '<div class="pf-fr-empty">' + esc(T('مفيش حد جديد تضيفه دلوقتي.', 'Nobody new to add right now.')) + '</div>';
        if (!st.sug) return;
        sl.innerHTML = st.sugHtml;
        if (items.length) bind(sl);
      }).catch(function () { if (st.sug) { sl.innerHTML = ERR; } });
    };
    if (!st.live) { run('', live); }
  }

  /* ---------- chat ---------- */
  /* v336: كان ICON_SND/ICON_SND_OFF مستخدمين في هيدر الشات من غير تعريف — أي فتح شات كان بيرمي ReferenceError وميدخلش */
  var ICON_SND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.4h3.3L12 5.3v13.4L7.3 14.6H4a1 1 0 0 1-1-1v-3.2a1 1 0 0 1 1-1zm11.4-1.2a1 1 0 0 1 1.4 0A5.2 5.2 0 0 1 18.4 12a5.2 5.2 0 0 1-1.6 3.8 1 1 0 1 1-1.4-1.4 3.2 3.2 0 0 0 1-2.4 3.2 3.2 0 0 0-1-2.4 1 1 0 0 1 0-1.4z"/></svg>';
  var ICON_SND_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.4h3.3L12 5.3v13.4L7.3 14.6H4a1 1 0 0 1-1-1v-3.2a1 1 0 0 1 1-1zm16.3-3.2 1.4 1.4-2.7 2.7 2.7 2.7-1.4 1.4-2.6-2.7-2.7 2.7-1.4-1.4 2.7-2.7-2.7-2.7 1.4-1.4 2.7 2.7z"/></svg>';
  function openChat(id) {
    var f = ((S.data && S.data.friends) || []).filter(function (x) { return x.id === id; })[0] || { id: id, name: '', picture: '' };
    S.chat = f; S.msgs = []; S.lastId = 0;
    if (S.el) S.el.querySelector('.pf-fr-tabs').style.display = 'none';
    var b = S.el.querySelector('#pf-fr-body');
    b.innerHTML = '<div class="pf-chat-h"><button class="pf-chat-back" id="pf-fr-back" aria-label="back">‹</button>'
      + av(f.picture, f.name, 34) + '<div class="pf-chat-who"><b><span class="pf-vc-wrap' + vcCls(f.vcolor) + '">' + esc(f.name) + '</span>' + rkSm(f.rank, f.sub) + (f.owner ? ownerMark(false) : '') + '</b>'
      + '<span>' + esc(T('متصل غالبًا', 'usually replies')) + '</span></div>'
      + '<button class="pf-chat-mute" id="pf-chat-mute" aria-label="' + esc(T('كتم صوت المحادثة', 'Mute sounds')) + '">' + ICON_SND + '</button></div>'
      + '<div class="pf-fr-msgs" id="pf-fr-msgs"></div>'
      + '<div class="pf-chat-comp"><div class="pf-chat-bar"><input id="pf-fr-txt" maxlength="500" placeholder="' + esc(T('اكتب رسالة…', 'Aa')) + '">'
      + '<button class="pf-chat-send" id="pf-fr-do" type="button" aria-label="' + esc(T('إرسال', 'Send')) + '">'
      + '<svg viewBox="0 0 24 24" aria-hidden="true" width="17" height="17" style="transform:scaleX(' + (lang() === 'ar' ? -1 : 1) + ')">'
      + '<path fill="currentColor" d="M3.4 20.4 21 12 3.4 3.6v6.6l12 1.8-12 1.8z"/></svg></button></div>'
      + '<div class="pf-chat-err" id="pf-fr-err"></div></div>';
    b.style.padding = '0';
    b.style.display = 'flex';
    b.style.flexDirection = 'column';
    var comSearch = S.el.querySelector('.pf-com-search');
    if (comSearch) comSearch.style.display = 'none';
    var who = b.querySelector('.pf-chat-who');
    if (who) who.onclick = function () { openProfile(f.id); };
    b.querySelector('#pf-fr-back').onclick = function () {
      S.chat = null; clearInterval(S.timer);
      S.timer = setInterval(function () { S.chat ? pollChat() : load(true); }, 7000);
      if (S.el) S.el.querySelector('.pf-fr-tabs').style.display = '';
      if (comSearch) comSearch.style.display = '';
      b.style.padding = '';
      b.style.display = '';
      b.style.flexDirection = '';
      render(); load();
    };
    var sending = false;
    var errBox = b.querySelector('#pf-fr-err');
    function chatErr(code) {
      if (!errBox) return;
      errBox.textContent = code ? (code === 'rate' ? T('استنى شوية قبل ما تبعت تاني.', 'Slow down a little.')
        : code === 'notfriends' ? T('مش قادر يبعت: الصداقة مش مكتملة.', 'Cannot send: not friends yet.')
        : T('مش قادر يبعت الرسالة. جرّب تاني.', 'Message did not send. Try again.')) : '';
    }
    var send = function () {
      var inp = b.querySelector('#pf-fr-txt');
      if (!inp || sending) return;
      var v = (inp.value || '').trim();
      if (!v) return;
      sending = true;
      var btn = b.querySelector('#pf-fr-do');
      if (btn) btn.disabled = true;
      inp.value = '';
      chatErr('');
      api('/chat', { method: 'POST', body: { to: S.chat.id, body: v } }).then(function (r) {
        sending = false; if (btn) btn.disabled = false;
        if (r && r.ok && r.item) {
          S.msgs.push(r.item); S.lastId = Math.max(S.lastId, r.item.id); paintMsgs(); play('send', S.chat.id);
          try { inp.focus(); } catch (e) {}
        } else { inp.value = v; chatErr((r && r.err) || 'x'); }
      }).catch(function () {
        sending = false; if (btn) btn.disabled = false; inp.value = v; chatErr('net');
      });
    };
    var mb = b.querySelector('#pf-chat-mute');
    if (mb) {
      var paintMute = function () {
        var off = peerMuted(f.id);
        mb.innerHTML = off ? ICON_SND_OFF : ICON_SND;
        mb.classList.toggle('off', !!off);
        mb.setAttribute('aria-pressed', off ? 'true' : 'false');
        mb.title = off ? T('الصوت مقفول — دوس للتشغيل', 'Sounds off — tap to unmute') : T('دوس لكتم صوت المحادثة', 'Tap to mute sounds');
      };
      paintMute();
      mb.onclick = function (e) {
        e.stopPropagation();
        mutePeer(f.id, !peerMuted(f.id));
        paintMute();
      };
    }
    b.querySelector('#pf-fr-do').onclick = send;
    b.querySelector('#pf-fr-txt').addEventListener('keydown', function (e) { if (e.key === 'Enter') send(); });
    fetchMsgs();
    fitOverlay();
  }

  function fetchMsgs() {
    if (!S.chat) return;
    // بنرجع شوية لورا كل مرة عشان علامة ✓ تتحوّل ✓✓ لما الطرف التاني يقرا
    var since = S.lastId > 80 ? S.lastId - 80 : 0;
    api('/chat?with=' + S.chat.id + '&after=' + since).then(function (r) {
      if (!r || !r.ok) return;
      var incoming = 0, got = r.items || [], byId = {};
      for (var i = 0; i < S.msgs.length; i++) byId[S.msgs[i].id] = i;
      got.forEach(function (m) {
        if (byId[m.id] !== undefined) { S.msgs[byId[m.id]] = m; }
        else { byId[m.id] = S.msgs.length; S.msgs.push(m); if (m.sender !== S.chat.id) incoming++; }
        S.lastId = Math.max(S.lastId, m.id);
      });
      if (incoming) play('recv', S.chat.id);
      paintMsgs();
      if (got.length) load(true);
    }).catch(function () {});
  }
  function pollChat() { fetchMsgs(); }

  function paintMsgs() {
    var box = S.el && S.el.querySelector('#pf-fr-msgs');
    if (!box) return;
    if (!S.msgs.length) {
      box.innerHTML = '<div class="pf-fr-empty">' + esc(T('لسه مفيش رسايل. ابدأ إنت الكلام 🙂', 'No messages yet. Say hello 🙂')) + '</div>';
      return;
    }
    var me = null, prev = null;
    box.innerHTML = S.msgs.map(function (m) {
      var mine = m.mine === true || (S.me && m.sender === S.me) || m.sender !== S.chat.id;
      var tk = mine ? '<span class="pf-tk' + (m.seen ? ' seen' : '') + '" aria-label="' + (m.seen ? esc(T('اتقرت', 'Seen')) : esc(T('اتبعتت', 'Sent'))) + '">' + (m.seen ? '\u2713\u2713' : '\u2713') + '</span>' : '';
      // v345: الاسم في الهيدر مرة واحدة بس — من غير تكرار فوق كل رسالة
      var head = '';
      prev = m;
      return '<div class="pf-fr-m ' + (mine ? 'me' : 'them') + '">' + head + esc(m.body)
        + '<div class="pf-fr-t">' + esc(timeOf(m.created_at || '')) + tk + '</div></div>';
    }).join('');
    box.scrollTop = box.scrollHeight;
  }



  /* ---------- in-app confirm (no native dialogs anywhere) ---------- */
  function ask(text, okTxt, onOk) {
    var o = overlay('<div class="pf-ask"><p>' + esc(text) + '</p><div class="pf-ask-b">'
      + '<button class="pf-fr-mini" id="pf-ask-no">' + esc(T('إلغاء', 'Cancel')) + '</button>'
      + '<button class="pf-fr-mini pf-ask-danger" id="pf-ask-yes">' + esc(okTxt) + '</button></div></div>');
    o.querySelector('#pf-ask-no').onclick = function () { o.remove(); };
    o.querySelector('#pf-ask-yes').onclick = function () { o.remove(); onOk(); };
  }


  function ownerMark(withText) {
    var svg = '<svg class="pf-own-svg" viewBox="0 0 24 24" aria-hidden="true">'
      + '<path fill="#f7c948" d="M3.5 8.2l4 3.1 4.5-5.6 4.5 5.6 4-3.1-1.9 10.3H5.4L3.5 8.2z"/>'
      + '<path fill="#b8860b" d="M5.4 18.5h13.2l.5 2.5H4.9l.5-2.5z"/>'
      + '<circle cx="12" cy="12.6" r="1.5" fill="#7a5a06"/></svg>';
    return '<span class="pf-own-mark" title="' + esc(T('المالك', 'Owner')) + '">' + svg + (withText ? '<b>' + esc(T('المالك', 'Owner')) + '</b>' : '') + '</span>';
  }

  /* ---------- أصوات الشات: ملفات صوت جاهزة، بتتحمّل أول مرة بس ---------- */
  function sndOn() { try { return localStorage.getItem('pf-snd') !== 'off'; } catch (e) { return true; } }
  function peerMuted(id) {
    try { var m = JSON.parse(localStorage.getItem('pf-snd-mute') || '{}'); return !!m[id]; } catch (e) { return false; }
  }
  function mutePeer(id, on) {
    try {
      var m = JSON.parse(localStorage.getItem('pf-snd-mute') || '{}');
      if (on) m[id] = 1; else delete m[id];
      localStorage.setItem('pf-snd-mute', JSON.stringify(m));
    } catch (e) {}
  }
  var SND_SRC = { in: '/sounds/msg-in.mp3', recv: '/sounds/msg-in.mp3', send: '/sounds/msg-out.mp3' };
  var SND_CACHE = {};
  function sndEl(kind) {
    var src = SND_SRC[kind] || SND_SRC.in;
    var a = SND_CACHE[src];
    if (!a) { a = new Audio(); a.preload = 'none'; a.src = src; SND_CACHE[src] = a; }
    return a;
  }
  /* in = رسالة جاية والشات مقفول · recv = رسالة جوه الشات · send = بعت */
  function play(kind, peer) {
    if (!sndOn() || document.hidden) return;
    if (peer && peerMuted(peer)) return;
    try {
      var a = sndEl(kind);
      try { a.currentTime = 0; } catch (e) {}
      a.volume = kind === 'send' ? 0.3 : 0.35;
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
  }

  /* ---------- photo zoom + person profile ---------- */
  function overlay(html, cls) {
    var o = document.createElement('div');
    o.className = 'pf-fr-ov ' + (cls || '');
    o.style.zIndex = '9700';
    o.innerHTML = html;
    o.addEventListener('click', function (e) { if (e.target === o) o.remove(); });
    document.body.appendChild(o);
    return o;
  }
  function zoom(pic) {
    if (!pic) return;
    var o = overlay('<div class="pf-zoom"><img src="' + esc(pic) + '" alt="" referrerpolicy="no-referrer"></div>');
    o.querySelector('.pf-zoom').onclick = function () { o.remove(); };
  }
  function clearSearchCache() {
    if (S.search) { S.search.live = ''; S.search.res = ''; S.search.sugHtml = ''; }
  }
  function isFriend(id) {
    return ((S.data && S.data.friends) || []).some(function (x) { return x.id === id; });
  }
  /* ---------- صفحة الملف الشخصي (بروفايل كامل) ---------- */
  var RANK_TXT = { normal: 'عادي', vip: 'VIP', vvip: 'VVIP', owner: 'المالك' };
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9A4.6 4.6 0 0 1 19.4 13L12 20.3z"/></svg>';
  var RX_TXT = {
    like: T('لايك', 'Like'), love: T('حب', 'Love'), haha: T('ضحك', 'Haha'),
    wow: T('تعجب', 'Wow'), sad: T('حزن', 'Sad'), angry: T('غضب', 'Angry')
  };
  var RX_SVG = {
    like: '<svg class="pf-rxi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="url(#pfg-like)"/><path d="M7.6 10.6h2.2V18H7.6zM10.9 18V10.2l2.9-5.1c.3-.5.9-.7 1.4-.4.4.2.6.6.5 1.1l-.5 3.4h3.4c.9 0 1.5.8 1.3 1.6l-1 4.9c-.2.7-.8 1.1-1.5 1.1z" fill="#fff"/><circle cx="12" cy="12" r="11" fill="none" stroke="#1a4fb0" stroke-width="1"/></svg>',
    love: '<svg class="pf-rxi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="url(#pfg-love)"/><path d="M12 18.6 6.2 13a3.7 3.7 0 0 1 5.2-5.3l.6.6.6-.6A3.7 3.7 0 0 1 17.8 13z" fill="#fff"/><path d="M8.6 9.1c.5-.8 1.4-1.2 2.2-1.1-.9.4-1.6 1-2 1.8z" fill="#fff" opacity=".55"/></svg>',
    haha: '<svg class="pf-rxi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="url(#pfg-haha)"/><circle cx="8.7" cy="9.4" r="1.5" fill="#3a2600"/><circle cx="15.3" cy="9.4" r="1.5" fill="#3a2600"/><path d="M7.6 13.1c.9 3.2 2.7 4.9 4.4 4.9s3.5-1.7 4.4-4.9c-2.9.7-5.9.7-8.8 0z" fill="#3a2600"/><path d="M9.4 16.4c.7.9 1.6 1.4 2.6 1.4s1.9-.5 2.6-1.4c-1.7.4-3.5.4-5.2 0z" fill="#ff7a7a"/><path d="M16.9 12.4c1.3.4 1.8 1.5 1.4 2.6-.3.9-1.3 1.4-2.3 1.1z" fill="#5ec8ff"/></svg>',
    wow: '<svg class="pf-rxi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="url(#pfg-haha)"/><circle cx="8.8" cy="9.6" r="1.5" fill="#3a2600"/><circle cx="15.2" cy="9.6" r="1.5" fill="#3a2600"/><ellipse cx="12" cy="15.4" rx="2.6" ry="3.2" fill="#3a2600"/></svg>',
    sad: '<svg class="pf-rxi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="url(#pfg-like)"/><circle cx="8.8" cy="9.8" r="1.4" fill="#fff"/><circle cx="15.2" cy="9.8" r="1.4" fill="#fff"/><path d="M7.8 16.6c1.1-1.7 2.5-2.5 4.2-2.5s3.1.8 4.2 2.5" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/><path d="M15.6 12.6c.7 1 .9 1.8.5 2.4-.4.6-1.2.6-1.7.1z" fill="#8fd0ff"/></svg>',
    angry: '<svg class="pf-rxi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="url(#pfg-angry)"/><path d="M6.6 8.3l3.2 1.3M17.4 8.3l-3.2 1.3" stroke="#4a0b0b" stroke-width="1.6" stroke-linecap="round" fill="none"/><circle cx="8.9" cy="11.3" r="1.35" fill="#4a0b0b"/><circle cx="15.1" cy="11.3" r="1.35" fill="#4a0b0b"/><path d="M8.3 17.1c1-1.2 2.2-1.8 3.7-1.8s2.7.6 3.7 1.8" fill="none" stroke="#4a0b0b" stroke-width="1.7" stroke-linecap="round"/></svg>'
  };
  function rxDefs() {
    if (document.getElementById('pf-rx-defs')) return;
    var d = document.createElement('div');
    d.id = 'pf-rx-defs';
    d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    d.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg"><defs>'
      + '<linearGradient id="pfg-like" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5aa9ff"/><stop offset="1" stop-color="#1c63d4"/></linearGradient>'
      + '<linearGradient id="pfg-love" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7b93"/><stop offset="1" stop-color="#e01b3c"/></linearGradient>'
      + '<linearGradient id="pfg-haha" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd766"/><stop offset="1" stop-color="#efa81a"/></linearGradient>'
      + '<linearGradient id="pfg-angry" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a72"/><stop offset="1" stop-color="#cf2c1c"/></linearGradient>'
      + '</defs></svg>';
    document.body.appendChild(d);
  }
  var ICON_CMT = '<svg class="pf-cmt-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9.6L4 21.4V6a2 2 0 0 1 2-2z"/></svg>';
  function rxIcon(kind) { return RX_SVG[kind] || RX_SVG.like; }
  function rxSummary(rx) {
    rx = rx || {};
    var order = ['love', 'like', 'haha', 'wow', 'sad', 'angry'], out = '';
    order.forEach(function (k) { if (rx[k]) out += '<span class="pf-rxs">' + rxIcon(k) + '<b>' + rx[k] + '</b></span>'; });
    return out;
  }
  function openRxPick(btn) {
    rxDefs();
    var pid = +btn.getAttribute('data-react');
    var post = btn.closest('.pf-pg-post');
    if (!post) return;
    var old = document.querySelector('.pf-rx-pick');
    if (old) { old.remove(); return; }
    var bar = document.createElement('div');
    bar.className = 'pf-rx-pick';
    bar.innerHTML = ['like', 'love', 'haha', 'wow', 'sad', 'angry'].map(function (k) {
      return '<button data-k="' + k + '" aria-label="' + esc(RX_TXT[k]) + '">' + rxIcon(k) + '</button>';
    }).join('');
    document.body.appendChild(bar);
    var r = btn.getBoundingClientRect();
    var bw = bar.getBoundingClientRect().width || 216;
    var left = Math.min(Math.max(8, r.left - bw / 2 + r.width / 2), window.innerWidth - bw - 8);
    var top = r.top - 46;
    if (top < 8) top = r.bottom + 8;
    bar.style.left = Math.round(left) + 'px';
    bar.style.top = Math.round(top) + 'px';
    var close = function (ev) {
      if (ev && bar.contains(ev.target)) return;
      bar.remove();
      document.removeEventListener('click', close, true);
      window.removeEventListener('scroll', close, true);
    };
    setTimeout(function () {
      document.addEventListener('click', close, true);
      window.addEventListener('scroll', close, true);
    }, 0);
    Array.prototype.forEach.call(bar.querySelectorAll('[data-k]'), function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var kind = b.getAttribute('data-k');
        var wasMine = btn.getAttribute('data-mine') || '';
        // optimistic: يظهر فورًا قبل رد السيرفر
        var sum = post.querySelector('.pf-pg-sum');
        var cnt = post.querySelector('.pf-like-n');
        btn.classList.add('on');
        btn.setAttribute('data-mine', kind);
        btn.innerHTML = rxIcon(kind) + '<span>' + esc(RX_TXT[kind]) + '</span>';
        if (sum) sum.innerHTML = rxSummary(optRx(post, wasMine, kind));
        if (cnt) cnt.textContent = String(optCount(post, wasMine, kind));
        close();
        api('/wall/react', { method: 'POST', body: { id: pid, kind: kind } }).then(function (r2) {
          if (!r2 || !r2.ok) {
            btn.classList.toggle('on', !!wasMine);
            btn.setAttribute('data-mine', wasMine);
            btn.innerHTML = rxIcon(wasMine || 'like') + '<span>' + esc(RX_TXT[wasMine || 'like']) + '</span>';
            if (sum) sum.innerHTML = rxSummary(JSON.parse(post.getAttribute('data-rx') || '{}'));
            if (cnt) cnt.textContent = post.getAttribute('data-count') || T('أول واحد', 'Be the first');
            return;
          }
          btn.setAttribute('data-mine', r2.mine || '');
          btn.classList.toggle('on', !!r2.mine);
          btn.innerHTML = rxIcon(r2.mine || 'like') + '<span>' + esc(RX_TXT[r2.mine || 'like']) + '</span>';
          if (sum) sum.innerHTML = rxSummary(r2.rx);
          if (cnt) cnt.textContent = r2.likes ? String(r2.likes) : T('أول واحد', 'Be the first');
          post.setAttribute('data-rx', JSON.stringify(r2.rx || {}));
          post.setAttribute('data-count', r2.likes ? String(r2.likes) : '');
        }).catch(function () {});
      };
    });
  }
  function optRx(post, was, kind) {
    var cur = {};
    try { cur = JSON.parse(post.getAttribute('data-rx') || '{}'); } catch (e) {}
    if (was) cur[was] = Math.max(0, (cur[was] || 1) - 1);
    cur[kind] = (cur[kind] || 0) + 1;
    post.setAttribute('data-rx', JSON.stringify(cur));
    return cur;
  }
  function optCount(post, was, kind) {
    var n = parseInt(post.getAttribute('data-count') || '0', 10) || 0;
    n = was ? n : n + 1;
    post.setAttribute('data-count', String(n));
    return n;
  }
  function showReactors(pid) {
    api('/wall/reacts?id=' + pid).then(function (r) {
      var items = (r && r.items) || [];
      var o2 = overlay('<div class="pf-likers"><b>' + esc(T('الناس اللي تفاعلت', 'Reactions')) + '</b>'
        + (items.length ? items.map(function (u) {
          return '<div class="pf-pg-frrow" data-pick="' + u.id + '">' + av(u.picture, u.name, 30) + '<b>' + esc(u.name) + rkSm(u.rank, u.sub) + '</b>' + rxIcon(u.kind) + '</div>';
        }).join('') : '<div class="pf-pg-empty">' + esc(T('مفيش تفاعلات لسه.', 'No reactions yet.')) + '</div>') + '</div>');
      Array.prototype.forEach.call(o2.querySelectorAll('[data-pick]'), function (row) {
        row.onclick = function () { o2.remove(); openProfile(+row.getAttribute('data-pick')); };
      });
    }).catch(function () {});
  }
  function cmtRow(c) {
    var del = c.canDel ? '<button class="pf-cm-del" data-cdel="' + c.id + '">' + esc(T('حذف', 'Delete')) + '</button>' : '';
    var total = 0, my = '';
    for (var k in (c.rx || {})) total += c.rx[k];
    if (c.mine) my = ' on';
    return '<div class="pf-cm" data-cid="' + c.id + '">'
      + '<span class="pf-cm-who' + vfCls(c.vframe) + '" data-uid="' + (c.author || 0) + '">' + av(c.picture, c.name, 28) + '</span>'
      + '<div class="pf-cm-b"><div class="pf-cm-h"><b><span class="pf-cm-nm' + vcCls(c.vcolor) + '" data-uid="' + (c.author || 0) + '">' + esc(c.name) + '</span>' + rkSm(c.rank, c.sub) + '</b>'
      + '<i><bdi dir="ltr">' + esc(ago(c.created_at)) + '</bdi></i>' + del + '</div>'
      + '<div class="pf-cm-t">' + esc(c.body) + '</div>'
      + '<button class="pf-cm-like' + my + '" data-creact="' + c.id + '">' + rxIcon('love') + '<span>' + esc(T('لايك', 'Like')) + '</span>' + (total ? '<b>' + total + '</b>' : '') + '</button>'
      + '</div></div>';
  }
  function ago(iso) {
    try {
      var t = new Date(iso.indexOf('Z') > -1 || iso.indexOf('+') > -1 ? iso : iso + 'Z').getTime();
      var d = Math.max(0, Math.round((Date.now() - t) / 1000));
      if (d < 60) return T('دلوقتي', 'now');
      if (d < 3600) return Math.round(d / 60) + T(' د', 'm');
      if (d < 86400) return Math.round(d / 3600) + T(' س', 'h');
      return Math.round(d / 86400) + T(' ي', 'd');
    } catch (e) { return ''; }
  }
  function loadComments(pid, host) {
    host.innerHTML = '<div class="pf-pg-empty">…</div>';
    api('/wall/comments?id=' + pid).then(function (r) {
      if (!r || !r.ok) { host.innerHTML = ''; return; }
      var items = (r.items || []).slice().reverse();
      host.innerHTML = '<div class="pf-cm-list">' + items.map(cmtRow).join('') + '</div>'
        + '<div class="pf-cm-new"><input maxlength="400" placeholder="' + esc(T('اكتب تعليق…', 'Write a comment…')) + '" data-cin="' + pid + '">'
        + '<button data-csend="' + pid + '">' + esc(T('انشر', 'Send')) + '</button></div>';
      bindComments(host);
    }).catch(function () { host.innerHTML = ''; });
  }
  function bindWho(root) {
    Array.prototype.forEach.call(root.querySelectorAll('[data-uid]'), function (b) {
      if (b.getAttribute('data-uidbound') === '1') return;
      b.setAttribute('data-uidbound', '1');
      b.onclick = function (e) {
        e.stopPropagation();
        var id = Math.round(+b.getAttribute('data-uid'));
        if (id) openProfile(id);
      };
    });
  }
  function bindComments(host) {
    bindWho(host);
    Array.prototype.forEach.call(host.querySelectorAll('[data-csend]'), function (b) {
      b.onclick = function () { sendComment(+b.getAttribute('data-csend'), host); };
    });
    Array.prototype.forEach.call(host.querySelectorAll('[data-cin]'), function (inp) {
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); sendComment(+inp.getAttribute('data-cin'), host); } });
    });
    Array.prototype.forEach.call(host.querySelectorAll('[data-cdel]'), function (b) {
      b.onclick = function () {
        var cid = +b.getAttribute('data-cdel');
        ask(T('تحذف التعليق ده؟', 'Delete this comment?'), T('احذف', 'Delete'), function () {
          api('/wall/comment/del', { method: 'POST', body: { id: cid } }).then(function () { refreshCmt(host); });
        });
      };
    });
    Array.prototype.forEach.call(host.querySelectorAll('[data-creact]'), function (b) {
      b.onclick = function () {
        var cid = +b.getAttribute('data-creact');
        api('/wall/comment/react', { method: 'POST', body: { id: cid, kind: 'love' } }).then(function (r) {
          if (!r || !r.ok) return;
          var t = 0;
          for (var k in (r.rx || {})) t += r.rx[k];
          b.classList.toggle('on', !!r.mine);
          b.innerHTML = rxIcon('love') + (t ? '<b>' + t + '</b>' : '');
        }).catch(function () {});
      };
    });
  }
  function refreshCmt(host) {
    var pid = host.getAttribute('data-pid');
    if (pid) loadComments(+pid, host);
  }
  function sendComment(pid, host) {
    var inp = host.querySelector('[data-cin]');
    if (!inp) return;
    var v = (inp.value || '').trim();
    if (!v) return;
    inp.value = '';
    var list = host.querySelector('.pf-cm-list');
    var tmp = document.createElement('div');
    if (list && list.firstChild) { tmp.innerHTML = cmtRow({ id: 0, body: v, created_at: new Date().toISOString(), author: 0, name: T('إنت', 'You'), picture: '', rank: '', rx: {}, mine: '', canDel: false }); list.appendChild(tmp.firstChild); }
    inp.focus();
    api('/wall/comment', { method: 'POST', body: { id: pid, body: v } }).then(function (r) {
      if (!r || !r.ok) {
        inp.value = v;
        if (tmp.firstChild) tmp.firstChild.remove();
        return;
      }
      host.setAttribute('data-pid', pid);
      if (tmp.firstChild && r.item) {
        var node = tmp.firstChild;
        node.setAttribute('data-cid', r.item.id);
        var d = node.querySelector('[data-cdel]');
        if (r.item.canDel && !d) {
          var h = node.querySelector('.pf-cm-h');
          if (h) h.insertAdjacentHTML('beforeend', '<button class="pf-cm-del" data-cdel="' + r.item.id + '">' + esc(T('حذف', 'Delete')) + '</button>');
        }
        var lk = node.querySelector('[data-creact]');
        if (lk) lk.setAttribute('data-creact', r.item.id);
        bindComments(host);
      }
      var tog = document.querySelector('[data-cmt="' + pid + '"] span');
      if (tog) { var n = (parseInt(tog.textContent.replace(/\D/g, ''), 10) || 0) + 1; tog.textContent = T('تعليق', 'Comment') + ' ' + n; }
      inp.focus();
    }).catch(function () { inp.value = v; if (tmp.firstChild) tmp.firstChild.remove(); });
  }


  function composerHtml(idp) {
    return '<div class="pf-feed-new" id="' + idp + '-wrap">'
      + '<textarea id="' + idp + '-txt" maxlength="600" placeholder="' + esc(T('اكتب حاجة على الحائط…', 'Write something on the wall…')) + '"></textarea>'
      + '<div class="pf-new-prev" id="' + idp + '-prev" style="display:none"><img alt=""><button type="button" id="' + idp + '-rm" aria-label="' + esc(T('شيل الصورة', 'Remove photo')) + '">×</button></div>'
      + '<div class="pf-feed-row"><button type="button" class="pf-attach" id="' + idp + '-img">' + ICON_IMG + esc(T('صورة', 'Photo')) + '</button>'
      + (covaFlag('privacy') ? '<select class="pf-vis" id="' + idp + '-vis" aria-label="' + esc(T('مين يشوف البوست', 'Who can see this')) + '">'
        + '<option value="public">' + esc(T('عام', 'Public')) + '</option>'
        + '<option value="friends">' + esc(T('أصدقائي', 'Friends')) + '</option>'
        + '<option value="me">' + esc(T('أنا بس', 'Only me')) + '</option></select>' : '')
      + '<button type="button" id="' + idp + '-send">' + esc(T('انشر', 'Post')) + '</button></div></div>';
  }
  function bindComposer(scope, idp, wallId, after) {
    var txt = scope.querySelector('#' + idp + '-txt');
    var send = scope.querySelector('#' + idp + '-send');
    var prev = scope.querySelector('#' + idp + '-prev');
    var btn = scope.querySelector('#' + idp + '-img');
    var rm = scope.querySelector('#' + idp + '-rm');
    var pic = { b64: '', mime: '' };
    if (!txt || !send || !prev) return;
    if (btn) {
      if (!covaFlag('postImage')) btn.style.display = 'none';
      else btn.onclick = function () {
        pickImage(1280, 1280, function (b64, mime) {
          if (!b64) return;
          pic.b64 = b64; pic.mime = mime;
          prev.querySelector('img').src = 'data:' + mime + ';base64,' + b64;
          prev.style.display = 'block';
        });
      };
    }
    if (rm) rm.onclick = function () { pic.b64 = ''; pic.mime = ''; prev.style.display = 'none'; prev.querySelector('img').src = ''; };
    send.onclick = function () {
      var v = (txt.value || '').trim();
      if (!v && !pic.b64) return;
      if (!wallId) { send.textContent = T('سجّل دخول الأول', 'Sign in first'); return; }
      send.disabled = true;
      var payload = { id: wallId, body: v };
      var vs = scope.querySelector('#' + idp + '-vis');
      if (vs && vs.value) payload.vis = vs.value;
      if (pic.b64) { payload.image = pic.b64; payload.mime = pic.mime; }
      api('/wall', { method: 'POST', body: payload }).then(function (r) {
        send.disabled = false;
        if (!r || !r.ok) { send.textContent = T('مش راضي ينشر — جرّب تاني', 'Could not post — try again'); return; }
        txt.value = ''; pic.b64 = ''; pic.mime = '';
        prev.style.display = 'none'; prev.querySelector('img').src = '';
        send.textContent = T('انشر', 'Post');
        if (after) after();
      }).catch(function () { send.disabled = false; send.textContent = T('مشكلة في الاتصال', 'Connection problem'); });
    };
  }
  function openShareSheet(pid, after) {
    var o = overlay('<div class="pf-share-sheet"><h4>' + esc(T('مشاركة البوست', 'Share this post')) + '</h4>'
      + '<textarea id="pf-ss-txt" maxlength="300" placeholder="' + esc(T('اكتب حاجة مع المشاركة (اختياري)', 'Say something with it (optional)')) + '"></textarea>'
      + '<div class="pf-ss-acts"><button type="button" id="pf-ss-cancel">' + esc(T('إلغاء', 'Cancel')) + '</button>'
      + '<button type="button" class="pri" id="pf-ss-go">' + esc(T('انشر على حوائطي', 'Share to my wall')) + '</button></div></div>');
    o.querySelector('#pf-ss-cancel').onclick = function () { o.remove(); };
    o.querySelector('#pf-ss-go').onclick = function () {
      var b = o.querySelector('#pf-ss-go');
      var t = o.querySelector('#pf-ss-txt');
      b.disabled = true;
      api('/wall/share', { method: 'POST', body: { id: pid, body: (t.value || '').trim() } }).then(function (r) {
        if (r && r.ok) { o.remove(); if (after) after(); }
        else { b.disabled = false; b.textContent = T('مش متاح دلوقتي', 'Not available now'); }
      }).catch(function () { b.disabled = false; b.textContent = T('مشكلة في الاتصال', 'Connection problem'); });
    };
    return o;
  }
  function postCard(p, canDel) {
    var del = canDel ? '<button class="pf-pg-del" data-del="' + p.id + '">' + esc(T('حذف', 'Delete')) + '</button>' : '';
    var pinBtn = (p.own && S.vip) ? '<button class="pf-pin-btn" data-pin="' + p.id + '" data-pinon="' + (p.pinned ? 1 : 0) + '">' + esc(p.pinned ? T('إلغاء التثبيت', 'Unpin') : T('تثبيت', 'Pin')) + '</button>' : '';
    var pinTag = p.pinned ? '<span class="pf-pg-pin">' + PIN_ICON + esc(T('مثبّت', 'Pinned')) + '</span>' : '';
    return '<div class="pf-pg-post" data-post="' + p.id + '" data-rx="' + esc(JSON.stringify(p.rx || {})) + '" data-count="' + (p.likes || 0) + '"><div class="pf-pg-ph">'
      + '<span class="pf-pg-who' + vfCls(p.vframe) + '" data-uid="' + (p.author || 0) + '">' + av(p.picture, p.name, 32) + '</span>'
      + '<b><span class="pf-pg-nm' + vcCls(p.vcolor) + '" data-uid="' + (p.author || 0) + '">' + esc(p.name || '') + '</span>' + rkSm(p.rank, p.sub) + pinTag + '</b>'
      + '<span><bdi dir="ltr">' + esc(postWhenAny(p.created_at)) + '</bdi></span>'
      + (p.vis && p.vis !== 'public' ? '<span class="pf-vis-tag">' + esc(p.vis === 'me' ? T('أنا بس', 'Only me') : T('أصدقاء', 'Friends')) + '</span>' : '')
      + pinBtn + del + '</div>'
      + (p.body ? '<div class="pf-pg-pb">' + esc(p.body) + '</div>' : '')
      + (p.media ? '<img class="pf-post-img" src="' + esc(p.media) + '" alt="" loading="lazy" decoding="async" data-zimg="' + esc(p.media) + '">' : '')
      + (p.orig ? '<div class="pf-share-box"><div class="pf-share-h">' + av(p.orig.picture, p.orig.name, 22) + '<b>' + esc(p.orig.name || '') + '</b><span>· ' + esc(T('بوست مشترك', 'Shared post')) + '</span></div>'
        + (p.orig.body ? '<div class="pf-share-b">' + esc(p.orig.body) + '</div>' : '')
        + (p.orig.media ? '<img class="pf-share-img" src="' + esc(p.orig.media) + '" alt="" loading="lazy" decoding="async" data-zimg="' + esc(p.orig.media) + '">' : '') + '</div>' : '')
      + '<div class="pf-pg-sum" data-who="' + p.id + '">' + rxSummary(p.rx) + '</div>'
      + '<div class="pf-pg-pf"><button class="pf-like' + (p.mine ? ' on' : '') + '" data-react="' + p.id + '">'
      + rxIcon(p.mine || 'like') + '<span>' + esc(RX_TXT[p.mine || 'like']) + '</span></button>'
      + '<span class="pf-like-n" data-who="' + p.id + '">' + ((p.likes || 0) ? String(p.likes) : esc(T('أول واحد', 'Be the first'))) + '</span>'
      + '<button class="pf-cmt-tog" data-cmt="' + p.id + '">' + ICON_CMT + '<span>' + esc(T('تعليق', 'Comment')) + (p.comments ? ' ' + p.comments : '') + '</span></button>'
      + (covaFlag('share') ? '<button class="pf-cmt-tog" data-share="' + p.id + '">' + ICON_SHARE + '<span>' + esc(T('مشاركة', 'Share')) + '</span></button>' : '') + '</div>'
      + '<div class="pf-pg-cm" id="pf-cm-' + p.id + '"></div></div>';
  }
  function bindPosts(box, onDelete) {
    bindWho(box);
    Array.prototype.forEach.call(box.querySelectorAll('[data-share]'), function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        openShareSheet(+b.getAttribute('data-share'), function () {
          if (S.pgReload) S.pgReload();
          if (S.el && S.el.querySelector('#pf-feed-list')) loadFeed(true);
        });
      };
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-zimg]'), function (im) {
      im.onclick = function (e) { e.stopPropagation(); zoom(im.getAttribute('data-zimg')); };
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-pin]'), function (b) {
      b.onclick = function () {
        var pid = +b.getAttribute('data-pin');
        var on = b.getAttribute('data-pinon') === '1';
        b.disabled = true;
        api('/wall/pin', { method: 'POST', body: { id: on ? 0 : pid } }).then(function (r) {
          if (r && r.ok) { if (onDelete) onDelete(); } else b.disabled = false;
        }).catch(function () { b.disabled = false; });
      };
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-del]'), function (b) {
      b.onclick = function () {
        var pid = +b.getAttribute('data-del');
        ask(T('تحذف البوست ده؟', 'Delete this post?'), T('احذف', 'Delete'), function () {
          api('/wall/delete', { method: 'POST', body: { id: pid } }).then(function () { if (onDelete) onDelete(); });
        });
      };
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-react]'), function (b) {
      b.onclick = function (e) { e.stopPropagation(); openRxPick(b); };
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-who]'), function (c) {
      c.onclick = function () { showReactors(+c.getAttribute('data-who')); };
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-cmt]'), function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var pid = +b.getAttribute('data-cmt');
        var host = box.querySelector('#pf-cm-' + pid) || document.getElementById('pf-cm-' + pid);
        if (!host) return;
        if (host.getAttribute('data-open') === '1') { host.innerHTML = ''; host.removeAttribute('data-open'); return; }
        host.setAttribute('data-open', '1');
        host.setAttribute('data-pid', pid);
        loadComments(pid, host);
      };
    });
  }

  function postWhenAny(iso) {
    try {
      var d = new Date(iso.indexOf('Z') > -1 || iso.indexOf('+') > -1 ? iso : iso + 'Z');
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' · '
        + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }

  var CROWN = '<svg class="pf-crown" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3.5 8.2l4 3.1 4.5-5.6 4.5 5.6 4-3.1-1.9 10.3H5.4L3.5 8.2z"/><path fill="currentColor" opacity=".65" d="M5.4 18.5h13.2l.5 2.5H4.9l.5-2.5z"/></svg>';
  function rankBadge(tier, fresh) {
    // v360: البروفايل بيعرض الشارات مرتّبة فوق بعض: VVIP فوق، VIP وسط، مشترك تحت
    var rows = [];
    if (tier === 'owner') rows.push(['owner', T('المالك', 'Owner')]);
    if (tier === 'vvip') { rows.push(['vvip', 'VVIP']); rows.push(['vip', 'VIP']); }
    else if (tier === 'vip') rows.push(['vip', 'VIP']);
    else if (tier === 'subscriber') rows.push(['subscriber', T('مشترك', 'Member')]);
    var out = rows.map(function (r) {
      return '<span class="pf-rank r-' + r[0] + '">' + (r[0] === 'owner' ? CROWN : '') + esc(r[1]) + '</span>';
    }).join('');
    if (fresh) out += '<span class="pf-rank r-new">' + esc(T('جديد', 'New')) + '</span>';
    return out ? '<div class="pf-pg-rank">' + out + '</div>' : '';
  }
  var PIN_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14.5 2.5 21.5 9.5l-2.1 2.1-1.1-.4-3.6 3.6.3 3.4-2 2-3.1-3.1-4.2 4.2-1.4-1.4 4.2-4.2-3.1-3.1 2-2 3.4.3 3.6-3.6-.4-1.1z"/></svg>';
  function vcCls(c) { return c ? ' pf-vc-' + c : ''; }
  function vfCls(c) { return c && c !== 'none' ? ' pf-vf-' + c : ''; }
  function rkSm(rank, sub) {
    // v360: شارة واحدة بس جنب الاسم — أعلى مستوى عند المستخدم
    var t = rank === 'vvip' ? 'vvip' : (rank === 'vip' ? 'vip' : (rank === 'owner' ? 'owner' : (sub ? 'subscriber' : '')));
    if (!t) return '';
    var label = t === 'owner' ? T('المالك', 'Owner') : (t === 'subscriber' ? T('مشترك', 'Member') : t.toUpperCase());
    return '<span class="pf-rank sm r-' + t + '">' + (t === 'owner' ? CROWN : '') + esc(label) + '</span>';
  }
  function genderOf(g) { return g === 'f' ? 'f' : (g === 'm' ? 'm' : ''); }
  function saidTo(g) { return genderOf(g) === 'f' ? T('بعتتلك طلب', 'sent you a request') : T('بعتلك طلب', 'sent you a request'); }

  function openProfile(id, given) {
    var f = given || ((S.data && S.data.friends) || []).filter(function (x) { return x.id === id; })[0]
      || (S.people && S.people[id]) || { id: id, name: '', picture: '' };
    style();
    var o = overlay('<div class="pf-pg"><div class="pf-pg-scroll">'
      + '<div class="pf-pg-cover" id="pf-pg-cover"><button class="pf-pg-x" id="pf-pg-x" aria-label="' + esc(T('إغلاق', 'Close')) + '">×</button><button class="pf-pg-cam" id="pf-pg-cam"></button></div>'
      + '<div class="pf-pg-head"><div class="pf-pg-avwrap"><div class="pf-pg-av" id="pf-pg-av"></div><button class="pf-pg-avcam" id="pf-pg-avcam" aria-label="' + esc(T('تغيير الصورة', 'Change photo')) + '">' + CAM + '</button></div>'
      + '<div class="pf-pg-nm" id="pf-pg-nm">' + esc(f.name || '…') + '</div>'
      + '<div class="pf-pg-sub" id="pf-pg-sub"></div>'
      + '<div id="pf-pg-rank"></div>'
      + '<div id="pf-pg-vip"></div>'
      + '<div class="pf-pg-info" id="pf-pg-info"></div></div>'
      + '<div class="pf-pg-cnt" id="pf-pg-cnt"></div>'
      + '<div class="pf-pg-acts" id="pf-pg-acts"></div>'
      + '<div class="pf-pg-sec"><b>' + esc(T('الأصدقاء', 'Friends')) + '</b><div class="pf-pg-fr" id="pf-pg-fr"></div></div>'
      + '<div class="pf-pg-sec"><b>' + esc(T('الحائط', 'Wall')) + '</b><div id="pf-pg-new"></div><div id="pf-pg-wall"></div></div>'
      + '</div></div>', 'pf-pg-ov');
    var q = function (s) { return o.querySelector(s); };
    q('#pf-pg-x').onclick = function () { o.remove(); };
    var avBox = q('#pf-pg-av');
    avBox.innerHTML = f.picture ? '<img src="' + esc(f.picture) + '" alt="" referrerpolicy="no-referrer">' : '<span>' + esc(initial(f.name) || '?') + '</span>';
    var wallAfter = 0, frAfter = 0, wallDone = false, frDone = false, me = null, cur = f;

    function drawWall(list, append) {
      var box = q('#pf-pg-wall');
      if (!box) return;
      var html = list.map(function (p) { return postCard(p, p.canDel || !!(me && (me === p.author || me === cur.id))); }).join('');
      if (!list.length && !append) html = '<div class="pf-pg-empty">' + esc(T('مفيش بوستات لسه.', 'No posts yet.')) + '</div>';
      if (append) box.insertAdjacentHTML('beforeend', html); else box.innerHTML = html;
      bindPosts(box, function () { loadWall(true); });
      if (!wallDone && list.length) {
        var more = document.createElement('button');
        more.className = 'pf-pg-more'; more.textContent = T('شوف بوستات أقدم', 'Older posts');
        more.onclick = function () { more.remove(); loadWall(false); };
        box.appendChild(more);
      }
    }
    function postWhen(iso) {
      try {
        var d = new Date(iso.indexOf('Z') > -1 ? iso : iso + 'Z');
        return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' · '
          + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      } catch (e) { return ''; }
    }
    function loadWall(reset) {
      if (reset) { wallAfter = 0; wallDone = false; }
      api('/wall?id=' + id + (wallAfter ? '&before=' + wallAfter : '')).then(function (r) {
        if (!r || !r.ok || !document.body.contains(o)) return;
        if (r.locked) return;
        var hadMe = !!me;
        me = r.me || me;
        if (!hadMe && me) paint(cur);
        var items = r.items || [];
        if (!r.next) wallDone = true; else wallAfter = r.next;
        drawWall(items, !reset);
      }).catch(function () {});
    }
    function drawFriends(list, append) {
      var box = q('#pf-pg-fr');
      if (!box) return;
      if (cur && cur.private) { box.innerHTML = ''; return; }
      var html = list.map(function (u) {
        return '<div class="pf-pg-frrow" data-pick="' + u.id + '">' + av(u.picture, u.name, 38)
          + '<b>' + esc(u.name) + (u.rank && u.rank !== 'normal' ? ' <span class="pf-rank r-' + esc(u.rank) + '">' + (u.rank === 'owner' ? CROWN : '') + esc(T(RANK_TXT[u.rank] || u.rank, String(u.rank).toUpperCase())) + '</span>' : '') + '</b></div>';
      }).join('');
      if (!list.length && !append) html = '<div class="pf-pg-empty">' + esc(T('مفيش أصدقاء لسه.', 'No friends yet.')) + '</div>';
      if (append) box.insertAdjacentHTML('beforeend', html); else box.innerHTML = html;
      Array.prototype.forEach.call(box.querySelectorAll('[data-pick]'), function (r) {
        r.onclick = function () { var nid = +r.getAttribute('data-pick'); o.remove(); openProfile(nid); };
      });
      if (!frDone && list.length) {
        var more = document.createElement('button');
        more.className = 'pf-pg-more'; more.textContent = T('شوف أصدقاء أكتر', 'More friends');
        more.onclick = function () { more.remove(); loadFriends(false); };
        box.appendChild(more);
      }
    }
    function loadFriends(reset) {
      if (reset) { frAfter = 0; frDone = false; }
      api('/profile/friends?id=' + id + (frAfter ? '&after=' + frAfter : '')).then(function (r) {
        if (!r || !r.ok || !document.body.contains(o)) return;
        var items = r.items || [];
        if (!r.next) frDone = true; else frAfter = r.next;
        drawFriends(items, !reset);
      }).catch(function () {});
    }
    function paint(u) {
      if (!document.body.contains(o)) return;
      cur = u;
      if (u.private) {
        var LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm0 2.2A2.8 2.8 0 0 1 14.8 7v3H9.2V7A2.8 2.8 0 0 1 12 4.2z"/></svg>';
        q('#pf-pg-nm').innerHTML = esc(u.name) + (u.owner ? ' ' + ownerMark(false) : '');
        q('#pf-pg-sub').textContent = '';
        q('#pf-pg-rank').innerHTML = rankBadge(u.tier || u.rank, u.fresh);
        var avp = q('#pf-pg-av');
        avp.className = 'pf-pg-av' + vfCls(u.vframe);
        avp.innerHTML = u.picture ? '<img src="' + esc(u.picture) + '" alt="" referrerpolicy="no-referrer">' : '<span>' + esc(initial(u.name) || '?') + '</span>';
        var camBox = q('#pf-pg-cam'); if (camBox) camBox.style.display = 'none';
        var avCamP = q('#pf-pg-avcam'); if (avCamP) avCamP.style.display = 'none';
        q('#pf-pg-cnt').innerHTML = '';
        q('#pf-pg-info').innerHTML = '';
        q('#pf-pg-vip').innerHTML = '';
        var nwp = q('#pf-pg-new'); if (nwp) nwp.innerHTML = '';
        q('#pf-pg-wall').innerHTML = '<div class="pf-lock">' + LOCK + '<b>' + esc(T('البروفايل ده للأصدقاء بس', 'This profile is for friends only')) + '</b><span>' + esc(T('ابعت طلب صداقة ولو قبل، هتشوف بوستاته وصوره.', 'Send a friend request and you will see their posts once accepted.')) + '</span></div>';
        q('#pf-pg-fr').innerHTML = '';
        var actP = q('#pf-pg-acts');
        var relP = u.relRaw || u.rel || '';
        if (relP === 'friend') actP.innerHTML = '<button class="pri" id="pf-pg-msg">' + esc(T('رسالة', 'Message')) + '</button>';
        else if (relP === 'out') actP.innerHTML = '<button disabled>' + esc(saidTo(u.gender)) + ' ✓</button>';
        else if (relP === 'in') actP.innerHTML = '<button class="pf-yes" id="pf-pg-accept">' + ICON_YES + esc(T('قبول', 'Accept')) + '</button><button id="pf-pg-decline">' + ICON_NO + esc(T('رفض', 'Decline')) + '</button>';
        else actP.innerHTML = '<button class="pri" id="pf-pg-add">' + esc(T('طلب صداقة', 'Add friend')) + '</button>'
          + (covaFlag('followers') ? '<button id="pf-pg-follow">' + esc(u.follow ? T('إلغاء المتابعة', 'Unfollow') : T('متابعة', 'Follow')) + '</button>' : '');
        var msgP = actP.querySelector('#pf-pg-msg');
        if (msgP) msgP.onclick = function () { o.remove(); if (S.el && S.el.classList && S.el.classList.contains('pf-fr-ov')) { close(); open(); setTimeout(function () { openChat(id); }, 250); } else openChat(id); };
        var acP = actP.querySelector('#pf-pg-accept');
        if (acP) acP.onclick = function () { acP.disabled = true; api('/friends/respond', { method: 'POST', body: { id: id, accept: true } }).then(function () { refresh(); load(); }); };
        var dcP = actP.querySelector('#pf-pg-decline');
        if (dcP) dcP.onclick = function () { dcP.disabled = true; api('/friends/respond', { method: 'POST', body: { id: id, accept: false } }).then(function () { refresh(); load(); }); };
        var adP = actP.querySelector('#pf-pg-add');
        if (adP) adP.onclick = function () { adP.disabled = true; api('/friends/request', { method: 'POST', body: { id: id } }).then(function (r) { if (r && r.ok) { adP.textContent = T('تم الإرسال ✓', 'Sent ✓'); refresh(); load(); } else adP.disabled = false; }); };
        var fbP = actP.querySelector('#pf-pg-follow');
        if (fbP) fbP.onclick = function () { var on = !cur.follow; fbP.disabled = true; api('/follow', { method: 'POST', body: { id: id, on: on } }).then(function (r) { fbP.disabled = false; if (r && r.ok) { cur.follow = !!r.follow; cur.followers = r.followers; paint(cur); } }); };
        return;
      }
      var rel = u.relRaw || u.rel || '';
      q('#pf-pg-nm').className = 'pf-pg-nm' + vcCls(u.vcolor);
      q('#pf-pg-nm').innerHTML = esc(u.name) + (u.owner ? ' ' + ownerMark(false) : '');
      q('#pf-pg-sub').textContent = u.bio || '';
      q('#pf-pg-rank').innerHTML = rankBadge(u.tier || u.rank, u.fresh);
      var avb = q('#pf-pg-av');
      avb.className = 'pf-pg-av' + vfCls(u.vframe);
      avb.innerHTML = u.picture ? '<img src="' + esc(u.picture) + '" alt="" referrerpolicy="no-referrer">' : '<span>' + esc(initial(u.name) || '?') + '</span>';
      avb.onclick = function () { if (u.picture) zoom(u.picture); };
      var selfIdC = (S.data && S.data.me) || S.me || me || 0;
      var mineSelf = !!selfIdC && String(selfIdC) === String(id);
      var covBox = q('#pf-pg-cover');
      if (covBox) {
        var oldC = covBox.querySelector('.pf-pg-coverimg');
        if (oldC) oldC.parentNode.removeChild(oldC);
        if (u.cover) {
          var dvC = document.createElement('div');
          dvC.className = 'pf-pg-coverimg';
          dvC.style.backgroundImage = 'url("' + String(u.cover).replace(/["'()\\]/g, '') + '")';
          covBox.insertBefore(dvC, covBox.firstChild);
        }
        var camBtn = q('#pf-pg-cam');
        if (camBtn) {
          if (mineSelf && covaFlag('cover')) {
            camBtn.style.display = 'inline-flex';
            camBtn.innerHTML = CAM + '<span>' + esc(u.cover ? T('تغيير الغلاف', 'Change cover') : T('إضافة غلاف', 'Add cover')) + '</span>';
            camBtn.onclick = function () {
              if (camBtn.disabled) return;
              camBtn.disabled = true;
              uploadPic('cover', function (r) { camBtn.disabled = false; if (r) { cur.cover = r.cover || ''; paint(cur); } });
            };
          } else camBtn.style.display = 'none';
        }
      }
      var avCam = q('#pf-pg-avcam');
      if (avCam) {
        if (mineSelf && covaFlag('avatar')) {
          avCam.style.display = 'flex';
          avCam.onclick = function () {
            uploadPic('avatar', function (r) { if (r && r.picture) { cur.picture = r.picture; paint(cur); } });
          };
        } else avCam.style.display = 'none';
      }
      var nf = fmtN;
      var showFol = covaFlag('followers');
      q('#pf-pg-cnt').innerHTML = '<div data-cnt="friends"><b>' + esc(nf(u.friends)) + '</b><span>' + esc(T('أصدقاء', 'Friends')) + '</span></div>'
        + (showFol ? '<div data-cnt="followers"><b>' + esc(nf(u.followers)) + '</b><span>' + esc(T('متابعين', 'Followers')) + '</span></div>'
          + '<div data-cnt="following"><b>' + esc(nf(u.following)) + '</b><span>' + esc(T('يتابع', 'Following')) + '</span></div>' : '')
        + '<div><b>' + esc(nf(u.points)) + '</b><span>' + esc(T('نقطة', 'Points')) + '</span></div>';
      Array.prototype.forEach.call(q('#pf-pg-cnt').querySelectorAll('[data-cnt]'), function (el) {
        el.onclick = function () {
          var k = el.getAttribute('data-cnt');
          if (k === 'friends') peopleList(T('الأصدقاء', 'Friends'), '/profile/friends?id=' + id);
          else if (k === 'followers') peopleList(T('المتابعين', 'Followers'), '/profile/followers?id=' + id);
          else if (k === 'following') peopleList(T('بيتابع', 'Following'), '/profile/following?id=' + id);
        };
      });
      var bits = [];
      if (u.education) bits.push('<span class="pf-prof-i">' + esc(u.education) + '</span>');
      if (u.age) bits.push('<span class="pf-prof-i">' + esc(String(u.age)) + ' ' + esc(T('سنة', 'yrs')) + '</span>');
      if (u.city) bits.push('<span class="pf-prof-i">' + esc(u.city) + '</span>');
      if (u.joined) {
        try {
          var jd = new Date(u.joined);
          if (!isNaN(jd)) bits.push('<span class="pf-prof-i">' + esc(T('عضو من', 'Joined')) + ' ' + esc(jd.toLocaleDateString('en-GB', { year: 'numeric', month: 'short' })) + '</span>');
        } catch (e) {}
      }
      q('#pf-pg-info').innerHTML = bits.join('');
      var vipBox = q('#pf-pg-vip');
      if (vipBox) {
        var selfId0 = (S.data && S.data.me) || S.me || me || 0;
        var myMine = !!selfId0 && String(selfId0) === String(id);
        if (myMine && (u.rank === 'vip' || u.rank === 'vvip')) {
          var CLR = [['gold', '#f7d774'], ['teal', '#6ef0c8'], ['violet', '#b79cff'], ['rose', '#ff9ec4'], ['ice', '#9fe8ff'], ['lime', '#c9f77a']];
          var FRM = [['none', T('من غير إطار', 'No frame')], ['gold', T('دهبي', 'Gold')], ['aurora', T('أورورا', 'Aurora')], ['holo', T('هولو', 'Holo')]];
          vipBox.innerHTML = '<div class="pf-vip-set"><b>' + esc(T('تخصيص VIP', 'VIP customisation')) + '</b>'
            + '<div class="pf-vip-sw">' + CLR.map(function (c) {
              return '<button data-vc="' + c[0] + '" title="' + c[0] + '" style="background:' + c[1] + '"' + ((u.vcolor || '') === c[0] ? ' class="on"' : '') + '></button>';
            }).join('') + '</div>'
            + '<div class="pf-vip-fr">' + FRM.map(function (f) {
              return '<button data-vf="' + f[0] + '"' + (((u.vframe || 'none') === f[0]) ? ' class="on"' : '') + '>' + esc(f[1]) + '</button>';
            }).join('') + '</div></div>';
          Array.prototype.forEach.call(vipBox.querySelectorAll('[data-vc]'), function (b) {
            b.onclick = function () {
              var c = b.getAttribute('data-vc');
              api('/profile/style', { method: 'POST', body: { color: c, frame: cur.vframe || 'none' } }).then(function (r) {
                if (r && r.ok) { cur.vcolor = r.color; cur.vframe = r.frame; paint(cur); }
              }).catch(function () {});
            };
          });
          Array.prototype.forEach.call(vipBox.querySelectorAll('[data-vf]'), function (b) {
            b.onclick = function () {
              var f = b.getAttribute('data-vf');
              api('/profile/style', { method: 'POST', body: { color: cur.vcolor || '', frame: f } }).then(function (r) {
                if (r && r.ok) { cur.vcolor = r.color; cur.vframe = r.frame; paint(cur); }
              }).catch(function () {});
            };
          });
        } else vipBox.innerHTML = '';
      }
      var acts = q('#pf-pg-acts');
      var selfId = (S.data && S.data.me) || S.me || me || 0;
      var mine = !!selfId && String(selfId) === String(id);
      if (mine) acts.innerHTML = '<button class="pri" id="pf-pg-edit">' + esc(T('تعديل بياناتي', 'Edit my info')) + '</button>'
        + (u.cover && covaFlag('cover') ? '<button id="pf-pg-rmcover">' + esc(T('شيل الغلاف', 'Remove cover')) + '</button>' : '')
        + (instState().installed ? '' : '<button id="pf-pg-inst">' + esc(T('ثبّت عالم صقر', 'Install Sakr World')) + '</button>')
        + (u.owner ? '<div class="pf-own-tools"><button data-own="seed">' + esc(T('زرع تفاعلات الديمو', 'Seed demo engagement')) + '</button>'
          + '<button data-own="audit">' + esc(T('مراجعة الحوائط', 'Audit walls')) + '</button>'
          + '<button data-own="move">' + esc(T('نقل البوستات لحائط صاحبها', 'Move posts to own wall')) + '</button></div>' : '');
      else if (rel === 'friend') acts.innerHTML = '<button class="pri" id="pf-pg-msg">' + esc(T('رسالة', 'Message')) + '</button>'
        + '<button id="pf-pg-rm">' + esc(T('حذف صديق', 'Remove friend')) + '</button>';
      else if (rel === 'out') acts.innerHTML = '<button id="pf-pg-pend" disabled>' + esc(saidTo(u.gender)) + ' ✓</button>';
      else if (rel === 'in') acts.innerHTML = '<button class="pf-yes" id="pf-pg-accept">' + ICON_YES + esc(T('قبول', 'Accept')) + '</button>'
        + '<button id="pf-pg-decline">' + ICON_NO + esc(T('رفض', 'Decline')) + '</button>';
      else acts.innerHTML = '<button class="pri" id="pf-pg-add">' + esc(T('طلب صداقة', 'Add friend')) + '</button>'
        + (covaFlag('followers') ? '<button id="pf-pg-follow">' + esc(u.follow ? T('إلغاء المتابعة', 'Unfollow') : T('متابعة', 'Follow')) + '</button>' : '');
      var rmc = q('#pf-pg-rmcover');
      if (rmc) rmc.onclick = function () {
        if (rmc.disabled) return;
        rmc.disabled = true;
        api('/profile/cover', { method: 'POST', body: { remove: true } }).then(function (r) {
          if (r && r.ok) { cur.cover = ''; paint(cur); } else rmc.disabled = false;
        }).catch(function () { rmc.disabled = false; });
      };
      var pgi = q('#pf-pg-inst');
      if (pgi) pgi.onclick = function () { try { if (window.pfInstall) window.pfInstall(); } catch (e) {} };
      var fbtn = q('#pf-pg-follow');
      if (fbtn) fbtn.onclick = function () {
        var on = !cur.follow;
        fbtn.disabled = true;
        api('/follow', { method: 'POST', body: { id: id, on: on } }).then(function (r) {
          fbtn.disabled = false;
          if (r && r.ok) { cur.follow = !!r.follow; cur.followers = r.followers; paint(cur); }
        }).catch(function () { fbtn.disabled = false; });
      };
      var m = q('#pf-pg-msg');
      if (m) m.onclick = function () { o.remove(); if (S.el && S.el.classList && S.el.classList.contains('pf-fr-ov')) { close(); open(); setTimeout(function () { openChat(id); }, 250); } else openChat(id); };
      Array.prototype.forEach.call(acts.querySelectorAll('[data-own]'), function (b) {
        b.onclick = function () {
          var act = b.getAttribute('data-own');
          b.disabled = true;
          var done = function (txt) { b.disabled = false; b.textContent = txt; };
          if (act === 'seed') {
            api('/wall/owner/seed', { method: 'POST', body: { post: 0 } }).then(function (r) {
              done(r && r.ok ? T('تم: ', 'Done: ') + (r.comments || 0) + ' تعليق' : T('مش لاقي بوست', 'No post'));
              loadWall(true);
            }).catch(function () { done(T('فشل', 'Failed')); });
          } else if (act === 'audit') {
            api('/wall/owner/audit').then(function (r) {
              var items = (r && r.items) || [];
              done(items.length ? T('فيه ', 'Found ') + items.length : T('مفيش ولا واحد ✓', 'None ✓'));
              var o3 = overlay('<div class="pf-likers"><b>' + esc(T('بوستات على حوائط مش بتاعة صاحبها', 'Posts on someone else\'s wall')) + '</b>'
                + (items.length ? items.map(function (x) {
                  return '<div class="pf-pg-frrow"><b>' + esc(x.authorname || '') + ' → ' + esc(x.wallname || '') + '</b><span style="opacity:.7;font-size:11px">' + esc(String(x.body || '').slice(0, 40)) + '</span></div>';
                }).join('') : '<div class="pf-pg-empty">' + esc(T('مفيش ولا بوست.', 'None.')) + '</div>') + '</div>');
              o3.addEventListener('click', function (e) { if (e.target === o3) o3.remove(); });
            }).catch(function () { done(T('فشل', 'Failed')); });
          } else {
            api('/wall/owner/move', { method: 'POST', body: {} }).then(function (r) {
              done(r && r.ok ? T('اتنقل ', 'Moved ') + (r.moved || 0) : T('فشل', 'Failed'));
              loadWall(true);
            }).catch(function () { done(T('فشل', 'Failed')); });
          }
        };
      });
      var ed = q('#pf-pg-edit');
      if (ed) ed.onclick = function () { if (window.pfAccount && window.pfAccount.open) { o.remove(); window.pfAccount.open(); } };
      var rm = q('#pf-pg-rm');
      if (rm) rm.onclick = function () { ask(T('تحذف صديق؟', 'Remove this friend?'), T('احذف', 'Remove'), function () { api('/friends/remove', { method: 'POST', body: { id: id } }).then(function () { o.remove(); load(); }); }); };
      var ad = q('#pf-pg-add');
      if (ad) ad.onclick = function () {
        ad.disabled = true; ad.textContent = '…';
        api('/friends/request', { method: 'POST', body: { id: id } }).then(function (x) {
          if (x && x.ok) { ad.textContent = x.accepted ? T('تم القبول ✓', 'Accepted ✓') : T('تم الإرسال ✓', 'Sent ✓'); if (S.people[id]) S.people[id].rel = x.accepted ? 'friend' : 'out'; clearSearchCache(); refresh(); load(); }
          else { ad.disabled = false; ad.textContent = T('طلب صداقة', 'Add friend'); }
        }).catch(function () { ad.disabled = false; ad.textContent = T('طلب صداقة', 'Add friend'); });
      };
      var ac = q('#pf-pg-accept');
      if (ac) ac.onclick = function () { ac.disabled = true; api('/friends/respond', { method: 'POST', body: { id: id, accept: true } }).then(function () { if (S.people[id]) S.people[id].rel = 'friend'; clearSearchCache(); refresh(); load(); }); };
      var dc = q('#pf-pg-decline');
      if (dc) dc.onclick = function () { dc.disabled = true; api('/friends/respond', { method: 'POST', body: { id: id, accept: false } }).then(function () { if (S.people[id]) S.people[id].rel = ''; clearSearchCache(); refresh(); load(); }); };
      var nw = q('#pf-pg-new');
      if (nw) {
        if (u.canPost) {
          nw.innerHTML = composerHtml('pf-pgc');
          bindComposer(nw, 'pf-pgc', id, function () { loadWall(true); });
          S.pgReload = function () { loadWall(true); };
        } else nw.innerHTML = '';
      }
    }
    function refresh() { api('/profile?id=' + id).then(function (r) { if (r && r.user) { paint(r.user); } }).catch(function () {}); }
    refresh();
    loadFriends(true);
    loadWall(true);
  }

  /* ---------- badge on the account chip ---------- */
  function badge(n) {
    S.unread = n || 0;
    var chip = document.querySelector('.pf-acct-btn');
    if (!chip) return;
    var dot = chip.querySelector('.pf-fr-chipdot');
    if (!S.unread) { if (dot) dot.remove(); return; }
    if (!dot) {
      dot = document.createElement('span');
      dot.className = 'pf-fr-chipdot';
      dot.style.cssText = 'position:absolute;top:-4px;inset-inline-end:-4px;min-width:16px;height:16px;border-radius:999px;background:#ff4d5e;color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;padding:0 4px';
      chip.style.position = 'relative';
      chip.appendChild(dot);
    }
    dot.textContent = S.unread > 9 ? '9+' : S.unread;
  }

  /* ---------- add the entry point to the account panel ---------- */
  function injectButton() {
    var old = document.getElementById('pf-fr-open');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    return;
    var panel = document.querySelector('.pf-acct-panel');
    if (!panel || panel.querySelector('#pf-fr-open')) return;
    var b = document.createElement('button');
    b.id = 'pf-fr-open';
    b.className = 'pf-acct-out';
    b.textContent = T('الأصدقاء والشات', 'Friends and chat');
    b.onclick = function () { open(); };
    var out = panel.querySelector('#pf-acct-out');
    if (out && out.parentNode) out.parentNode.insertBefore(b, out);
    else panel.appendChild(b);
  }

  function boot() {
    style();
    new MutationObserver(function () { injectButton(); }).observe(document.body, { childList: true, subtree: true });
    setInterval(injectButton, 3000);
    // light background check for the badge
    setInterval(function () { if (token() && !S.open) load(true); }, 60000);
    // v329: عدّاد الإشعارات لايف (كل ٢٠ ثانية) من غير ريفريش
    setInterval(function () { if (token() && !document.hidden) notifLoad(); }, 20000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && token()) notifLoad(); });
    if (token()) setTimeout(notifLoad, 2500);
    if (token()) setTimeout(function () { load(true); }, 3000);
    window.pfFriends = {
    open: open, close: close, refresh: function () { load(); }, zoom: zoom, search: searchPeople, profile: openProfile, preview: play, mute: mutePeer,
    notifs: function () { openNotifs(); }, notifRefresh: function () { notifLoad(); },
    attach: function (host) {
      style(); S.el = host; S.open = true; S.chat = null; render(); load();
      clearInterval(S.timer);
      S.timer = setInterval(function () { S.chat ? pollChat() : load(true); }, 7000);
    },
    detach: function () { clearInterval(S.timer); S.timer = null; S.el = null; S.open = false; S.chat = null; }
  };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
