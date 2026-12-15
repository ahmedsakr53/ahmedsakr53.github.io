/* حاسبة الشبكات: IPv4 subnetting — network، broadcast، أول وآخر host، عدد الأجهزة والشبكات، والشرح بالثنائي. كل الحساب على الجهاز. */
(function () {
  'use strict';
  var host = null, AR = true;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function t(ar, en) { return AR ? ar : en; }

  /* ===== الحساب ===== */
  function parseIP(s) {
    s = String(s || '').trim();
    if (!s) return { err: 'empty' };
    var p = s.split('.');
    if (p.length !== 4) return { err: 'ip' };
    var n = 0;
    for (var i = 0; i < 4; i++) {
      var part = p[i].trim();
      if (!/^\d{1,3}$/.test(part)) return { err: 'ip' };
      var v = parseInt(part, 10);
      if (v > 255) return { err: 'ip' };
      n = (n << 8) | v;
    }
    return { v: n >>> 0 };
  }
  function parseMask(s) {
    s = String(s || '').trim();
    if (!s) return { err: 'empty' };
    var m = s.match(/^\/?(\d{1,2})$/);
    if (m) {
      var p = parseInt(m[1], 10);
      if (p > 32) return { err: 'mask' };
      return { prefix: p };
    }
    var ip = parseIP(s);
    if (ip.err) return { err: 'mask' };
    var v = ip.v, seenZero = false, ones = 0;
    for (var i = 31; i >= 0; i--) {
      var bit = (v >>> i) & 1;
      if (bit === 1) { if (seenZero) return { err: 'maskgap' }; ones++; }
      else seenZero = true;
    }
    return { prefix: ones };
  }
  function maskOf(prefix) { return prefix === 0 ? 0 : ((0xFFFFFFFF << (32 - prefix)) >>> 0); }
  function fmt(n) { n = n >>> 0; return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.'); }
  function classful(first) {
    if (first < 128) return 8;
    if (first < 192) return 16;
    if (first < 224) return 24;
    return 0;
  }
  function calc(ipStr, maskStr) {
    var ip = parseIP(ipStr), mk = parseMask(maskStr);
    if (ip.err) return { err: ip.err };
    if (mk.err) return { err: mk.err };
    var prefix = mk.prefix, mask = maskOf(prefix), wildcard = (~mask) >>> 0;
    var network = (ip.v & mask) >>> 0, broadcast = (network | wildcard) >>> 0;
    var h = 32 - prefix;
    var first = h >= 2 ? (network + 1) >>> 0 : network;
    var last = h >= 2 ? (broadcast - 1) >>> 0 : broadcast;
    var usable = h >= 2 ? Math.pow(2, h) - 2 : (h === 1 ? 2 : 1);
    var def = classful((ip.v >>> 24) & 255);
    return {
      prefix: prefix, mask: mask, wildcard: wildcard, network: network, broadcast: broadcast,
      first: first, last: last, usable: usable, hbits: h, def: def,
      subnets: prefix >= def && def ? Math.pow(2, prefix - def) : null,
      ip: ip.v
    };
  }

  /* ===== الثنائي ===== */
  function binParts(n, prefix, cls) {
    var out = [];
    for (var i = 0; i < 4; i++) {
      var b = ((n >>> (24 - i * 8)) & 255).toString(2);
      while (b.length < 8) b = '0' + b;
      var netLen = Math.max(0, Math.min(8, prefix - i * 8));
      out.push('<span class="pf-sn-oc' + (cls ? ' ' + cls : '') + '">' +
        (netLen ? '<b class="pf-sn-nb">' + b.slice(0, netLen) + '</b>' : '') +
        '<span class="pf-sn-hb">' + b.slice(netLen) + '</span></span>');
    }
    return out.join('<span class="pf-sn-dot">.</span>');
  }

  var ERR = {
    ip: { ar: 'العنوان مش صح. لازم ٤ أرقام كل واحد من ٠ لـ٢٥٥، زي 192.168.1.10', en: 'That address is not valid. Use four numbers from 0 to 255, like 192.168.1.10' },
    mask: { ar: 'القناع مش صح. اكتب /24 أو 255.255.255.0', en: 'That mask is not valid. Type /24 or 255.255.255.0' },
    maskgap: { ar: 'القناع لازم يكون بتاته المتصلة من الشمال (زي /26 أو 255.255.255.192).', en: 'A subnet mask needs its 1s in a row from the left (like /26 or 255.255.255.192).' }
  };

  /* ===== الرسم ===== */
  function rows(d) {
    var r = [];
    function row(k, v, mono) { r.push('<div class="pf-sn-row"><span class="pf-sn-k">' + k + '</span><b class="pf-sn-v' + (mono ? ' pf-sn-mono' : '') + '" dir="ltr">' + v + '</b></div>'); }
    row(t('عنوان الشبكة', 'Network address'), fmt(d.network) + '/' + d.prefix, 1);
    row(t('عنوان البث', 'Broadcast address'), fmt(d.broadcast), 1);
    row(t('أول عنوان للأجهزة', 'First usable host'), fmt(d.first), 1);
    row(t('آخر عنوان للأجهزة', 'Last usable host'), fmt(d.last), 1);
    row(t('عدد الأجهزة المتاحة', 'Usable hosts'), String(d.usable));
    row(t('عدد الشبكات الفرعية', 'Subnets'), d.subnets == null ? t('أكبر من الفئة الافتراضية', 'Wider than the class default') : String(d.subnets) + ' (' + t('بالنسبة للفئة', 'vs class') + ' /' + d.def + ')');
    row(t('الـ subnet mask', 'Subnet mask'), fmt(d.mask) + ' (/' + d.prefix + ')', 1);
    row(t('الـ wildcard mask', 'Wildcard mask'), fmt(d.wildcard), 1);
    return r.join('');
  }

  function steps(d) {
    var h = d.hbits;
    var s = [];
    s.push('<li><b>' + t('الـ IP بالثنائي', 'The IP in binary') + '</b><div class="pf-sn-bin">' + binParts(d.ip, d.prefix) + '</div>' +
      '<small>' + t('الجزء المضيء = بتات الشبكة (' + d.prefix + ')، والباقي بتات الأجهزة (' + h + ').', 'Bright bits = network bits (' + d.prefix + '), the rest are host bits (' + h + ').') + '</small></li>');
    s.push('<li><b>' + t('القناع بالثنائي', 'The mask in binary') + '</b><div class="pf-sn-bin">' + binParts(d.mask, d.prefix) + '</div>' +
      '<small>' + t('/' + d.prefix + ' = ' + fmt(d.mask) + ' — أول ' + d.prefix + ' بت واحد، والباقي أصفار.', '/' + d.prefix + ' = ' + fmt(d.mask) + ' — the first ' + d.prefix + ' bits are 1, the rest 0.') + '</small></li>');
    s.push('<li><b>' + t('AND بين العنوان والقناع = عنوان الشبكة', 'Address AND mask = network address') + '</b><div class="pf-sn-bin">' + binParts(d.network, d.prefix, 'pf-sn-on') + '</div>' +
      '<small dir="ltr">' + fmt(d.ip) + ' AND ' + fmt(d.mask) + ' = ' + fmt(d.network) + '</small></li>');
    s.push('<li><b>' + t('اعكس القناع تطلع الـ wildcard، وOR مع الشبكة تطلع البث', 'Invert the mask for the wildcard, OR it with the network for broadcast') + '</b><div class="pf-sn-bin">' + binParts(d.wildcard, d.prefix, 'pf-sn-wc') + '</div>' +
      '<small dir="ltr">' + fmt(d.network) + ' OR ' + fmt(d.wildcard) + ' = ' + fmt(d.broadcast) + '</small></li>');
    s.push('<li><b>' + t('عدد الأجهزة', 'Usable hosts') + '</b><small dir="ltr">2^' + h + ' - 2 = ' + d.usable + '</small>' +
      '<small>' + (h >= 2 ? t('بنطرح ٢ (عنوان الشبكة والبث) من إجمالي ' + Math.pow(2, h) + '.', 'We subtract 2 (network and broadcast) from ' + Math.pow(2, h) + '.') : t('حالة خاصة: /31 و/32 ليهم معاملة مختلفة.', 'Special case: /31 and /32 are handled differently.')) + '</small></li>');
    if (d.subnets != null) {
      s.push('<li><b>' + t('عدد الشبكات الفرعية', 'Subnets') + '</b><small dir="ltr">2^(' + d.prefix + ' - ' + d.def + ') = ' + d.subnets + '</small>' +
        '<small>' + t('العنوان ده من الفئة الافتراضية /' + d.def + '، وخدنا ' + (d.prefix - d.def) + ' بت زيادة للشبكات.', 'This address sits in the /' + d.def + ' class, and we borrowed ' + (d.prefix - d.def) + ' more bits for subnets.') + '</small></li>');
    }
    return s.join('');
  }

  function render() {
    var ipEl = host.querySelector('#pf-sn-ip'), mkEl = host.querySelector('#pf-sn-mask');
    var out = host.querySelector('#pf-sn-out'), errEl = host.querySelector('#pf-sn-err');
    var ipv = ipEl.value.trim(), mkv = mkEl.value.trim();
    errEl.textContent = ''; errEl.hidden = true;
    if (!ipv && !mkv) {
      out.innerHTML = '<p class="pf-sn-hint">' + t('اكتب عنوان IP والقناع، والنتيجة بتظهر على طول.', 'Type an IP address and a mask and the answer shows up right away.') + '</p>';
      return;
    }
    var d = calc(ipv, mkv);
    if (d.err) {
      if (d.err === 'empty') { out.innerHTML = '<p class="pf-sn-hint">' + t('كمّل العنوان والقناع.', 'Fill in both the address and the mask.') + '</p>'; return; }
      var msg = ERR[d.err] || ERR.ip;
      errEl.textContent = t(msg.ar, msg.en); errEl.hidden = false;
      out.innerHTML = '';
      return;
    }
    out.innerHTML = '<div class="pf-sn-res">' + rows(d) + '</div>' +
      '<h3 class="pf-sn-h">' + t('خطوة بخطوة', 'Step by step') + '</h3>' +
      '<ol class="pf-sn-steps">' + steps(d) + '</ol>';
  }

  function mount(h, isAr) {
    host = h; AR = !!isAr;
    host.innerHTML = '<div class="pf-sn">' +
      '<div class="pf-sn-in">' +
      '<label class="pf-sn-f"><span>' + t('عنوان IP', 'IP address') + '</span>' +
      '<input id="pf-sn-ip" type="text" dir="ltr" inputmode="decimal" autocomplete="off" spellcheck="false" value="192.168.1.50" aria-label="' + t('عنوان IP', 'IP address') + '"></label>' +
      '<label class="pf-sn-f"><span>' + t('القناع أو /CIDR', 'Mask or /CIDR') + '</span>' +
      '<input id="pf-sn-mask" type="text" dir="ltr" inputmode="decimal" autocomplete="off" spellcheck="false" value="/26" aria-label="' + t('القناع أو CIDR', 'Mask or CIDR') + '"></label>' +
      '</div>' +
      '<p class="pf-sn-err" id="pf-sn-err" hidden></p>' +
      '<div class="pf-sn-ex" id="pf-sn-ex">' +
      ['192.168.1.50/26', '10.0.0.0/8', '172.16.5.10/20', '192.168.10.130/25'].map(function (x) {
        var p = x.split('/');
        return '<button type="button" class="pf-sn-chip" data-ip="' + p[0] + '" data-mask="/' + p[1] + '">' + x + '</button>';
      }).join('') + '</div>' +
      '<div id="pf-sn-out"></div>' +
      '<p class="pf-sn-note">' + t('IPv4 بس لحد دلوقتي. الحساب كله على جهازك، ومفيش أي حاجة بتطلع منه.', 'IPv4 only for now. Everything is computed on your device and nothing leaves it.') + '</p>' +
      '</div>';
    var ipEl = host.querySelector('#pf-sn-ip'), mkEl = host.querySelector('#pf-sn-mask');
    ipEl.addEventListener('input', render);
    mkEl.addEventListener('input', render);
    ipEl.addEventListener('change', render);
    mkEl.addEventListener('change', render);
    host.querySelector('#pf-sn-ex').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.pf-sn-chip') : null;
      if (!b) return;
      ipEl.value = b.dataset.ip; mkEl.value = b.dataset.mask;
      render();
    });
    render();
  }

  window.pfSubnet = { mount: mount, calc: calc };
})();
