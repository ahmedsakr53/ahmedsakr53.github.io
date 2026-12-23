/* بطاقة إنجاز: بتترسم على canvas في المتصفح (من غير سيرفر ولا مكتبة) وتتشارك أو تتحمّل. */
(function () {
  'use strict';
  var W = 1080, H = 1350;

  function arNum(x) { return String(x).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function px(n) { return n; }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function draw(cv, d) {
    var ctx = cv.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // خلفية
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#070b14');
    g.addColorStop(0.55, '#0a1120');
    g.addColorStop(1, '#0d1a2b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // هالة
    var rg = ctx.createRadialGradient(W * 0.82, H * 0.12, 40, W * 0.82, H * 0.12, 620);
    rg.addColorStop(0, 'rgba(34,211,238,.20)');
    rg.addColorStop(1, 'rgba(34,211,238,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
    var rg2 = ctx.createRadialGradient(W * 0.12, H * 0.92, 30, W * 0.12, H * 0.92, 520);
    rg2.addColorStop(0, 'rgba(139,92,246,.16)');
    rg2.addColorStop(1, 'rgba(139,92,246,0)');
    ctx.fillStyle = rg2;
    ctx.fillRect(0, 0, W, H);
    // إطار
    ctx.strokeStyle = 'rgba(148,197,255,.16)';
    ctx.lineWidth = 2;
    roundRect(ctx, 34, 34, W - 68, H - 68, 42);
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    var F = '"IBM Plex Sans Arabic","Cairo","Segoe UI",system-ui,sans-serif';

    // بادج
    var bx = W - 96, by = 132, br = 44;
    var bg2 = ctx.createLinearGradient(bx - br, by - br, bx + br, by + br);
    bg2.addColorStop(0, '#22d3ee');
    bg2.addColorStop(1, '#8b5cf6');
    ctx.fillStyle = bg2;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#04121d';
    ctx.font = '800 50px ' + F;
    ctx.textAlign = 'center';
    ctx.fillText('ص', bx, by + 18);

    // الهوية
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e8edf7';
    ctx.font = '800 56px ' + F;
    ctx.fillText('عالم صقر', W - 168, 148);
    ctx.fillStyle = 'rgba(147,161,189,.92)';
    ctx.font = '500 30px ' + F;
    ctx.fillText('Ahmed Sakr', W - 168, 196);

    // المسار
    ctx.fillStyle = 'rgba(34,211,238,.95)';
    ctx.font = '700 34px ' + F;
    ctx.fillText(d.track || '', W - 96, 306);

    // خط فاصل
    ctx.strokeStyle = 'rgba(148,197,255,.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(96, 344);
    ctx.lineTo(W - 96, 344);
    ctx.stroke();

    // النقط
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 190px ' + F;
    ctx.fillText(arNum(d.points || 0), W / 2, 592);
    ctx.fillStyle = 'rgba(147,161,189,.95)';
    ctx.font = '600 38px ' + F;
    ctx.fillText(d.ptsLabel || 'نقطة', W / 2, 648);

    // سلسلة الأيام
    if (d.streak && d.streak >= 2) {
      var cw = 470, cx = (W - cw) / 2, cy = 700, ch = 104;
      ctx.fillStyle = 'rgba(251,191,36,.12)';
      roundRect(ctx, cx, cy, cw, ch, 52);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251,191,36,.42)';
      ctx.lineWidth = 2;
      roundRect(ctx, cx, cy, cw, ch, 52);
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.font = '700 40px ' + F;
      ctx.fillText('🔥 ' + (d.streakText || ''), W / 2, cy + 68);
    }

    // الاسم
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(147,161,189,.85)';
    ctx.font = '600 30px ' + F;
    ctx.fillText(d.nameLabel || 'الاسم', W - 96, 908);
    ctx.fillStyle = '#e8edf7';
    ctx.font = '800 52px ' + F;
    ctx.fillText(d.name || '', W - 96, 972);

    // الفوتر
    ctx.strokeStyle = 'rgba(148,197,255,.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(96, H - 168);
    ctx.lineTo(W - 96, H - 168);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(147,161,189,.85)';
    ctx.font = '600 30px ' + F;
    ctx.fillText(d.url || 'ahmedsakr53.github.io', W / 2, H - 96);
    return cv;
  }

  function makeCanvas() {
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    return cv;
  }

  function toBlob(cv) {
    return new Promise(function (res) {
      if (cv.toBlob) cv.toBlob(function (b) { res(b); }, 'image/png');
      else res(null);
    });
  }

  function download(blob, name) {
    try {
      var u = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = u; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      return true;
    } catch (e) { return false; }
  }

  function overlay(cv, blob, ar, fileName) {
    var old = document.getElementById('pf-card-ov');
    if (old) old.remove();
    var w = document.createElement('div');
    w.id = 'pf-card-ov';
    w.className = 'pf-card-ov';
    w.innerHTML = '<div class="pf-card-box" role="dialog" aria-modal="true" aria-label="' + (ar ? 'بطاقة إنجاز' : 'Achievement card') + '">' +
      '<img class="pf-card-img" alt="' + (ar ? 'بطاقة إنجازك' : 'Your achievement card') + '" src="' + cv.toDataURL('image/png') + '">' +
      '<div class="pf-card-acts">' +
      '<button type="button" class="pf-card-share">' + (ar ? '📤 مشاركة' : '📤 Share') + '</button>' +
      '<button type="button" class="pf-card-dl">' + (ar ? '⬇️ تحميل الصورة' : '⬇️ Download') + '</button>' +
      '</div>' +
      '<button type="button" class="pf-card-x" aria-label="' + (ar ? 'قفل' : 'Close') + '">✕</button></div>';
    document.body.appendChild(w);
    document.body.classList.add('pf-card-open');
    function close() { w.remove(); document.body.classList.remove('pf-card-open'); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', esc);
    w.addEventListener('click', function (e) { if (e.target === w) close(); });
    w.querySelector('.pf-card-x').addEventListener('click', close);
    w.querySelector('.pf-card-dl').addEventListener('click', function () { download(blob, fileName); });
    w.querySelector('.pf-card-share').addEventListener('click', function () {
      var file = null;
      try { file = new File([blob], fileName, { type: 'image/png' }); } catch (e) { file = null; }
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: ar ? 'إنجازي على عالم صقر' : 'My progress on Ahmed Sakr', text: ar ? 'ده تقدمي في أكاديمية صقر' : 'My progress in the academy' })
          .catch(function () {});
      } else {
        download(blob, fileName);
      }
    });
  }

  function open(d) {
    var ar = d.ar !== false;
    var cv = makeCanvas();
    var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    return ready.then(function () {
      draw(cv, d);
      return toBlob(cv);
    }).then(function (blob) {
      if (!blob) return null;
      overlay(cv, blob, ar, 'sakr-' + (d.slug || 'progress') + '.png');
      return blob;
    });
  }

  window.pfCard = { open: open, draw: draw, makeCanvas: makeCanvas };
})();
