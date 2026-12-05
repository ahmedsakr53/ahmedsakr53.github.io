/* Sakr chat widget: loaded after first paint. */
window.pfSaqrInit = function (X) {
  var T = X.T, esc = X.esc, icon = X.icon, bdi = X.bdi, pfFetch = X.pfFetch, SAQR_WORKER_URL = X.SAQR_WORKER_URL, loadGamesCfg = X.loadGamesCfg;
  var saqrState = { open: false, sending: false, full: false, msgs: [] };
  var saqrWired = false;


  var saqrVoice = { muted: false };
  try { saqrVoice.muted = localStorage.getItem('pf-saqr-muted') === '1'; } catch (e) {}
  var saqrConsent = null;
  try { saqrConsent = localStorage.getItem('pf-saqr-consent'); } catch (e) {}
  var saqrVoiceOk = false;
  try { saqrVoiceOk = localStorage.getItem('pf-saqr-voice-ok') === '1'; } catch (e) {}
  var saqrVoicePending = null; // 'mic' | 'call' while the voice notice card is showing
  var saqrChatId = '';
  try {
    saqrChatId = localStorage.getItem('pf-saqr-chatid') || sessionStorage.getItem('pf-saqr-chatid') || '';
    if (!saqrChatId && window.crypto && crypto.randomUUID) saqrChatId = crypto.randomUUID();
    if (!saqrChatId) saqrChatId = 'chat-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    try { localStorage.setItem('pf-saqr-chatid', saqrChatId); } catch (e1) { sessionStorage.setItem('pf-saqr-chatid', saqrChatId); }
  } catch (e) { if (!saqrChatId) saqrChatId = 'chat-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }

  var SaqrRecog = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  var saqrRecog = null, saqrListening = false, saqrFinalBuf = '', saqrSilenceTimer = null, saqrManualStop = false;
  var SAQR_SILENCE_MS = 3000;


  var SAQR_FEATHER = '<svg class="pf-icon pf-saqr-feather" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/><line x1="17.5" y1="15" x2="9" y2="15"/></svg>';
  var SAQR_MIC_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>';
  var SAQR_SPK_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
  var SAQR_SPK_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
  var SAQR_PHONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
  var SAQR_PHONE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="23" y1="1" x2="1" y2="23"/></svg>';

  var saqrCall = { active: false, phase: 'idle' };
  var saqrBarge = false;

  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = function () { try { window.speechSynthesis.getVoices(); } catch (e) {} };
    } catch (e) {}
  }

  function saqrPickVoice(lg) {
    var voices = [];
    try { voices = window.speechSynthesis.getVoices() || []; } catch (e) {}
    if (!voices.length) return null;
    var pref = lg === 'ar' ? 'ar' : 'en';
    var pool = voices.filter(function (x) { return x.lang && x.lang.toLowerCase().replace('_', '-').indexOf(pref) === 0; });
    if (!pool.length) return null;
    if (pref === 'ar') {
      var eg = pool.filter(function (x) { return /-eg\b/i.test(x.lang) || /egypt|salma|shakir|hoda|مصر/i.test(x.name); });
      if (eg.length) pool = eg;
      var nice = pool.filter(function (x) { return /google|natural|neural|online|premium|wavenet|microsoft/i.test(x.name) && !/espeak|mbrola|pico|festival/i.test(x.name); });
      if (nice.length) pool = nice;
      var g = pool.filter(function (x) { return /google/i.test(x.name); });
      if (g.length) pool = g;
    }
    return pool[0];
  }

  function saqrCleanForSpeech(text) {
    var s = String(text || '');
    try { s = s.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE00}-\u{FE0F}\u{200D}]/gu, ' '); } catch (e) { s = s.replace(/🦅/g, ' '); }
    s = s.replace(/https?:\/\/\S+/g, ' ').replace(/[*_`#>|•●○◦]/g, ' ');
    return s.replace(/\s+/g, ' ').trim();
  }

  function saqrCallSetPhase(p) {
    saqrCall.phase = p;
    var st = document.querySelector('.pf-saqr-micstage');
    if (st) {
      st.classList.remove('pf-saqr-stage-listening', 'pf-saqr-stage-thinking', 'pf-saqr-stage-speaking');
      if (saqrCall.active) st.classList.add('pf-saqr-stage-' + p);
    }
    var mb = document.querySelector('.pf-saqr-micbig');
    if (mb) mb.classList.toggle('pf-saqr-talking', saqrCall.active && p === 'speaking');
    var lbl = document.querySelector('.pf-saqr-micbig-lbl');
    if (lbl) {
      var tt = T[X.lang()];
      lbl.textContent = !saqrCall.active ? tt.saqrMic
        : p === 'speaking' ? tt.saqrCallSpeaking
        : p === 'thinking' ? tt.saqrCallThinking : tt.saqrCallListening;
    }
  }

  function saqrCallListen() {
    if (!saqrCall.active) return;
    saqrCallSetPhase('listening');
    if (saqrListening) { saqrArmSilence(); return; } // barge-in session is already recording: reuse it, never stomp it
    saqrStartListening(T[X.lang()]);
  }

  var saqrBargeGraceUntil = 0;
  function saqrCallBargeListen() {
    if (!SaqrRecog || saqrListening) return;
    try {
      saqrBargeGraceUntil = Date.now() + 900;
      saqrRecog = new SaqrRecog();
      saqrRecog.lang = X.lang() === 'ar' ? 'ar-EG' : 'en-US';
      saqrRecog.continuous = true;
      saqrRecog.interimResults = true;
      saqrRecog.maxAlternatives = 1;
      saqrListening = true;
      saqrManualStop = false;
      saqrFinalBuf = '';
      saqrBarge = true;
      saqrRecog.onresult = function (e) {
        if (Date.now() < saqrBargeGraceUntil) return; // ignore speaker echo of Saqr's own voice at TTS start
        var i, any = '';
        for (i = e.resultIndex; i < e.results.length; i++) any += e.results[i][0].transcript;
        if (saqrBarge && any.trim()) {
          saqrBarge = false;
          saqrCallSetPhase('listening');
          try { window.speechSynthesis.cancel(); } catch (err) {}
          var mb = document.querySelector('.pf-saqr-micbig'); if (mb) mb.classList.add('pf-saqr-live');
          var inp0 = document.getElementById('pf-saqr-input'); if (inp0) inp0.placeholder = T[X.lang()].saqrListening;
        }
        if (!saqrBarge) {
          var interim = '';
          for (i = e.resultIndex; i < e.results.length; i++) {
            if (e.results[i].isFinal) saqrFinalBuf += e.results[i][0].transcript;
            else interim += e.results[i][0].transcript;
          }
          var inp2 = document.getElementById('pf-saqr-input');
          if (inp2) inp2.value = (saqrFinalBuf + interim).trim();
          saqrArmSilence();
        }
      };
      saqrRecog.onend = function () {
        if (saqrListening && !saqrManualStop) { try { saqrRecog.start(); return; } catch (e) {}
        }
        saqrListening = false;
        saqrBarge = false;
        clearTimeout(saqrSilenceTimer);
        var mb2 = document.querySelector('.pf-saqr-micbig'); if (mb2) mb2.classList.remove('pf-saqr-live');
      };
      saqrRecog.onerror = function (ev) {
        if (ev && (ev.error === 'not-allowed' || ev.error === 'service-not-allowed')) { saqrBarge = false; saqrStopListening(false); saqrEndCall(); }
      };
      saqrRecog.start();
    } catch (e) { saqrListening = false; saqrBarge = false; }
  }

  function saqrStartCall() {
    if (!SaqrRecog || !('speechSynthesis' in window)) return;
    saqrCall.active = true;
    if (saqrVoice.muted) {
      saqrVoice.muted = false;
      try { localStorage.setItem('pf-saqr-muted', '0'); } catch (e) {}
    }
    saqrEnsure(T[X.lang()]);
    saqrCallListen();
  }

  function saqrEndCall() {
    saqrCall.active = false;
    saqrBarge = false;
    saqrCall.phase = 'idle';
    saqrStopListening(false);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    saqrEnsure(T[X.lang()]);
  }

  function saqrSetSpeaking(on) {
    var fab = document.querySelector('.pf-saqr-fab');
    if (fab) fab.classList.toggle('pf-saqr-speaking', !!on);
  }

  var saqrSpeakKA = null;
  function saqrSpeakKeepAlive(on) {
    clearInterval(saqrSpeakKA); saqrSpeakKA = null;
    if (on) {
      // Chrome network voices stall mid-utterance on long text; periodic pause/resume keeps them flowing.
      saqrSpeakKA = setInterval(function () {
        try { if (window.speechSynthesis.speaking) { window.speechSynthesis.pause(); window.speechSynthesis.resume(); } } catch (e) {}
      }, 10000);
    }
  }

  function saqrSpeechChunks(s) {
    // Sentence-sized chunks: browsers stutter/clip long single utterances; short queued ones flow naturally.
    var parts = s.match(/[^؟?!.…\n]+[؟?!.…]*\s*/g) || [s];
    var out = [], buf = '';
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (buf && (buf + p).length > 170) { out.push(buf.trim()); buf = p; }
      else buf += p;
    }
    if (buf.trim()) out.push(buf.trim());
    return out.length ? out : [s];
  }

  function saqrSpeak(text, lg, ondone) {
    if (saqrVoice.muted || !('speechSynthesis' in window)) { if (ondone) ondone(); return; }
    try {
      var spoken = saqrCleanForSpeech(text);
      if (!spoken) { if (ondone) ondone(); return; }
      window.speechSynthesis.cancel();
      var chunks = saqrSpeechChunks(spoken);
      var v = saqrPickVoice(lg);
      var idx = 0, finished = false;
      function done() {
        if (finished) return;
        finished = true;
        saqrSetSpeaking(false);
        saqrSpeakKeepAlive(false);
        if (ondone) ondone();
      }
      function next() {
        if (finished) return;
        if (idx >= chunks.length) { done(); return; }
        var u = new SpeechSynthesisUtterance(chunks[idx++]);
        u.lang = lg === 'ar' ? 'ar-EG' : 'en-US';
        if (v) u.voice = v;
        u.rate = 0.95;
        u.pitch = 1.03;
        u.volume = 1;
        u.onstart = function () { saqrSetSpeaking(true); };
        u.onend = function () { next(); };
        u.onerror = function () { done(); };
        window.speechSynthesis.speak(u);
      }
      saqrSpeakKeepAlive(true);
      // Small delay after cancel(): Chrome can swallow the first utterance otherwise.
      setTimeout(next, 60);
    } catch (e) { if (ondone) ondone(); }
  }

  function saqrArmSilence() {
    clearTimeout(saqrSilenceTimer);
    saqrSilenceTimer = setTimeout(function () {
      var inp = document.getElementById('pf-saqr-input');
      if (inp && inp.value.trim()) { saqrStopListening(true); return; }
      if (saqrCall.active) { saqrArmSilence(); return; } // quiet moment in a call: keep listening, like a real phone call
      saqrStopListening(false);
    }, SAQR_SILENCE_MS);
  }

  function saqrStopListening(send) {
    if (!saqrListening) return;
    saqrListening = false;
    saqrManualStop = true;
    clearTimeout(saqrSilenceTimer);
    try { if (saqrRecog) saqrRecog.stop(); } catch (e) {}
    var mb = document.querySelector('.pf-saqr-micbig'); if (mb) mb.classList.remove('pf-saqr-live');
    var inp = document.getElementById('pf-saqr-input');
    if (inp) inp.placeholder = T[X.lang()].saqrPlaceholder;
    if (send && inp && inp.value.trim()) saqrSend();
  }

  function saqrStartListening(t) {
    if (!SaqrRecog) return;
    if (saqrListening) { saqrStopListening(true); return; }
    try {
      saqrRecog = new SaqrRecog();
      saqrRecog.lang = X.lang() === 'ar' ? 'ar-EG' : 'en-US';
      saqrRecog.continuous = true;
      saqrRecog.interimResults = true;
      saqrRecog.maxAlternatives = 1;
      saqrListening = true;
      saqrManualStop = false;
      saqrFinalBuf = '';
      var inp = document.getElementById('pf-saqr-input');
      if (inp) inp.placeholder = t.saqrListening;
      var mb = document.querySelector('.pf-saqr-micbig'); if (mb) mb.classList.add('pf-saqr-live');
      saqrRecog.onresult = function (e) {
        var interim = '';
        for (var i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal) saqrFinalBuf += e.results[i][0].transcript;
          else interim += e.results[i][0].transcript;
        }
        var inp2 = document.getElementById('pf-saqr-input');
        if (inp2) inp2.value = (saqrFinalBuf + interim).trim();
        saqrArmSilence();
      };
      saqrRecog.onend = function () {
        if (saqrListening && !saqrManualStop) {
          try { saqrRecog.start(); return; } catch (e) {}
        }
        saqrListening = false;
        clearTimeout(saqrSilenceTimer);
        var mb2 = document.querySelector('.pf-saqr-micbig'); if (mb2) mb2.classList.remove('pf-saqr-live');
        var inp3 = document.getElementById('pf-saqr-input');
        if (inp3) inp3.placeholder = T[X.lang()].saqrPlaceholder;
      };
      saqrRecog.onerror = function (ev) {
        if (ev && (ev.error === 'not-allowed' || ev.error === 'service-not-allowed')) saqrStopListening(false);
      };
      saqrRecog.start();
      saqrArmSilence();
    } catch (e) { saqrListening = false; }
  }

  function saqrEnsure(t) {
    var root = document.getElementById('pf-saqr');
    if (!root) {
      root = document.createElement('div');
      root.id = 'pf-saqr';
      document.body.appendChild(root);
      root.classList.add('pf-chat2');
      loadGamesCfg(function () { var cc = (X.gamesCfg() && X.gamesCfg().memes && X.gamesCfg().memes.bg) || {}; if (cc.chat === false) root.classList.remove('pf-chat2'); });
    }
    root.innerHTML =
      '<button type="button" class="pf-saqr-fab" aria-label="' + esc(t.saqrFab) + '" title="' + esc(t.saqrFab) + '">' +
        '<span class="pf-saqr-fab-ico">' + '<svg class="pf-icon pf-saqr-feather" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/><line x1="17.5" y1="15" x2="9" y2="15"/></svg>' + '</span><span class="pf-saqr-fab-txt">' + esc(t.saqrFab) + '</span>' +
        '<span class="pf-saqr-waves" aria-hidden="true"><i></i><i></i><i></i></span></button>' +
      '<section class="pf-saqr-panel' + (saqrState.open ? ' pf-saqr-open' : '') + (saqrState.full ? ' pf-saqr-full' : '') + '" role="dialog" aria-label="' + esc(t.saqrTitle) + '">' +
        '<header class="pf-saqr-head">' +
          '<div class="pf-saqr-id"><span class="pf-saqr-avatar">' + SAQR_FEATHER + '</span>' +
          '<div><div class="pf-saqr-name">' + esc(t.saqrTitle) + '</div>' +
          '<div class="pf-saqr-sub">' + esc(t.saqrSub) + '</div></div></div>' +
          (SaqrRecog && ('speechSynthesis' in window) ? '<button type="button" class="pf-saqr-call' + (saqrCall.active ? ' pf-saqr-call-on' : '') + '" aria-label="' + esc(saqrCall.active ? t.saqrCallEnd : t.saqrCall) + '" title="' + esc(saqrCall.active ? t.saqrCallEnd : t.saqrCall) + '">' + (saqrCall.active ? SAQR_PHONE_OFF : SAQR_PHONE) + '</button>' : '') +
          '<button type="button" class="pf-saqr-fs" aria-label="' + esc(saqrState.full ? (X.lang() === 'ar' ? 'تصغير الشات' : 'Exit full screen') : (X.lang() === 'ar' ? 'تكبير الشات لملء الشاشة' : 'Full screen')) + '" title="' + esc(saqrState.full ? (X.lang() === 'ar' ? 'تصغير الشات' : 'Exit full screen') : (X.lang() === 'ar' ? 'تكبير الشات لملء الشاشة' : 'Full screen')) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (saqrState.full ? '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>' : '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>') + '</svg></button>' +
          '<button type="button" class="pf-saqr-mute" aria-label="' + esc(saqrVoice.muted ? t.saqrUnmute : t.saqrMute) + '" title="' + esc(saqrVoice.muted ? t.saqrUnmute : t.saqrMute) + '">' + (saqrVoice.muted ? SAQR_SPK_OFF : SAQR_SPK_ON) + '</button>' +
        '<button type="button" class="pf-saqr-close" aria-label="' + esc(t.saqrClose) + '" title="' + esc(t.saqrClose) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
        '</header>' +
        '<div class="pf-saqr-msgs" id="pf-saqr-msgs"></div>' +
        (t.saqrChips ? '<div class="pf-saqr-chips" style="display:flex;gap:6px;flex-wrap:wrap;padding:10px 12px 0">' + t.saqrChips.map(function (c) { return '<button type="button" class="pf-saqr-chip" style="border:1.5px solid #d8d4cd;background:#fff;border-radius:99px;padding:6px 12px;font-size:12.5px;font-family:inherit;cursor:pointer;color:#5c6472">' + esc(c) + '</button>'; }).join('') + '</div>' : '') +
        '<form class="pf-saqr-form" id="pf-saqr-form">' +
          '<textarea class="pf-saqr-input" id="pf-saqr-input" rows="2" placeholder="' + esc(t.saqrPlaceholder) + '" autocomplete="off" maxlength="500"></textarea>' +
          '<button type="button" class="pf-saqr-attach" aria-label="' + esc(X.lang() === 'ar' ? 'ابعت صورة' : 'Send a photo') + '" title="' + esc(X.lang() === 'ar' ? 'ابعت صورة (سؤال أو واجب)' : 'Send a photo (a question or homework)') + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="12" cy="12" r="3.2"/><path d="M8 5l1.2-2h5.6L16 5"/></svg></button><input type="file" class="pf-saqr-file" accept="image/*" hidden>' +
          (SaqrRecog ? '<button type="button" class="pf-saqr-micbig pf-saqr-micsm' + (saqrListening ? ' pf-saqr-live' : '') + '" aria-label="' + esc(t.saqrMic) + '" title="' + esc(t.saqrMic) + '"><span class="pf-saqr-micbig-ico">' + SAQR_MIC_SVG + '</span></button>' : '') +
          '<button type="submit" class="pf-saqr-send" aria-label="' + esc(t.saqrSend) + '">' + icon('send') + '</button>' +
        '</form>' +
      '</section>';
    paintSaqrMsgs(t);
    if (!saqrWired) {
      saqrWired = true;
      root.addEventListener('click', function (e) {
        if (e.target.closest('.pf-saqr-fab')) {
          saqrState.open = !saqrState.open;
          saqrEnsure(T[X.lang()]);
          if (saqrState.open) {
            var inp = document.getElementById('pf-saqr-input'); if (inp) inp.focus();
          } else if (!saqrCall.active && 'speechSynthesis' in window) { window.speechSynthesis.cancel(); }
        } else if (e.target.closest('.pf-saqr-consent-yes')) {
          saqrConsent = '1';
          try { localStorage.setItem('pf-saqr-consent', '1'); } catch (err) {}
          saqrState.msgs.push({ role: 'assistant', content: T[X.lang()].saqrConsentThanks });
          saqrEnsure(T[X.lang()]);
        } else if (e.target.closest('.pf-saqr-consent-no')) {
          saqrConsent = '0';
          try { localStorage.setItem('pf-saqr-consent', '0'); } catch (err) {}
          saqrState.msgs.push({ role: 'assistant', content: T[X.lang()].saqrConsentThanks });
          saqrEnsure(T[X.lang()]);
        } else if (e.target.closest('.pf-saqr-chip')) {
          var chipBtn = e.target.closest('.pf-saqr-chip');
          var inpC = document.getElementById('pf-saqr-input');
          if (inpC && chipBtn) { inpC.value = chipBtn.textContent; saqrSend(); }
        } else if (e.target.closest('.pf-saqr-call')) {
          if (saqrCall.active) saqrEndCall();
          else if (!saqrVoiceOk) { saqrVoicePending = 'call'; paintSaqrMsgs(T[X.lang()]); }
          else saqrStartCall();
        } else if (e.target.closest('.pf-saqr-voice-ok')) {
          saqrVoiceOk = true;
          try { localStorage.setItem('pf-saqr-voice-ok', '1'); } catch (err) {}
          var pend = saqrVoicePending; saqrVoicePending = null;
          paintSaqrMsgs(T[X.lang()]);
          if (pend === 'call') saqrStartCall();
          else if (pend === 'mic') saqrStartListening(T[X.lang()]);
        } else if (e.target.closest('.pf-saqr-replay')) {
          var rb = e.target.closest('.pf-saqr-replay');
          var mm = saqrState.msgs[+rb.getAttribute('data-mi')];
          if (mm && mm.role !== 'user') {
            if (saqrVoice.muted) {
              saqrVoice.muted = false;
              try { localStorage.setItem('pf-saqr-muted', '0'); } catch (err) {}
              saqrEnsure(T[X.lang()]);
            }
            saqrSpeak(mm.content, X.lang());
          }
        } else if (e.target.closest('.pf-saqr-attach')) {
          var fi = root.querySelector('.pf-saqr-file'); if (fi && !saqrState.sending) { fi.value = ''; fi.click(); }
        } else if (e.target.closest('.pf-saqr-fs')) {
          saqrState.full = !saqrState.full;
          saqrEnsure(T[X.lang()]);
        } else if (e.target.closest('.pf-saqr-mute')) {
          saqrVoice.muted = !saqrVoice.muted;
          try { localStorage.setItem('pf-saqr-muted', saqrVoice.muted ? '1' : '0'); } catch (err) {}
          if (saqrVoice.muted && 'speechSynthesis' in window) window.speechSynthesis.cancel();
          saqrEnsure(T[X.lang()]);
        } else if (e.target.closest('.pf-saqr-micbig')) {
          if (!saqrVoiceOk && !saqrListening) { saqrVoicePending = 'mic'; paintSaqrMsgs(T[X.lang()]); }
          else saqrStartListening(T[X.lang()]);
        } else if (e.target.closest('.pf-saqr-close')) {
          if (!saqrCall.active) { saqrStopListening(false); if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }
          saqrState.open = false;
          saqrEnsure(T[X.lang()]);
        }
      });
      root.addEventListener('keydown', function (e) {
        if (e.target && e.target.id === 'pf-saqr-input' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); saqrSend(); }
      });
      root.addEventListener('change', function (e) {
        if (e.target && e.target.classList && e.target.classList.contains('pf-saqr-file') && e.target.files && e.target.files[0]) saqrSendImage(e.target.files[0]);
      });
      root.addEventListener('submit', function (e) {
        if (e.target.id === 'pf-saqr-form') { e.preventDefault(); saqrSend(); }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && saqrState.open) { saqrState.open = false; saqrEnsure(T[X.lang()]); }
      });
    }
  }

  function saqrProjectCards(text, t) {
    var s = String(text || '').toLowerCase();
    if (!s) return '';
    var projs = t.projects || [];
    var out = '', seen = {};
    for (var i = 0; i < projs.length; i++) {
      var pr = projs[i];
      if (!pr || !pr.img) continue;
      var hay = (pr.name + ' ' + pr.detail).toLowerCase();
      var hit = false;
      if (/مطب|speed bump/.test(hay) && /مطب|speed bump/.test(s)) hit = true;
      if (/اجري|لعبة|runner|run, sakr/.test(hay) && /اجري|لعبه|لعبة|اللعبة|runner|run,? sakr|\bgame\b/.test(s)) hit = true;
      if (hit && !seen[pr.img]) {
        seen[pr.img] = 1;
        out += '<a class="pf-saqr-card" href="#/projects"><img src="' + pr.img + '" alt="' + esc(pr.imgAlt || pr.name) + '" loading="lazy">' +
          '<span class="pf-saqr-card-t">' + esc(pr.name) + '</span><span class="pf-saqr-card-d">' + esc(pr.detail) + '</span></a>';
      }
    }
    return out;
  }

  function paintSaqrMsgs(t) {
    var box = document.getElementById('pf-saqr-msgs');
    if (!box) return;
    var html = '<div class="pf-saqr-msg pf-saqr-bot"><span class="pf-saqr-mini">' + SAQR_FEATHER + '</span><div class="pf-saqr-bubble">' + esc(t.saqrWelcome) + '</div></div>';
    if (saqrConsent === null) {
      html += '<div class="pf-saqr-msg pf-saqr-bot"><span class="pf-saqr-mini">' + SAQR_FEATHER + '</span><div class="pf-saqr-bubble pf-saqr-consent">' + esc(t.saqrConsentText) +
        '<div class="pf-saqr-consent-btns"><button type="button" class="pf-saqr-consent-yes">' + esc(t.saqrConsentYes) + '</button>' +
        '<button type="button" class="pf-saqr-consent-no">' + esc(t.saqrConsentNo) + '</button></div></div></div>';
    }
    if (saqrVoicePending) {
      html += '<div class="pf-saqr-msg pf-saqr-bot"><span class="pf-saqr-mini">' + SAQR_FEATHER + '</span><div class="pf-saqr-bubble pf-saqr-consent">' + esc(t.saqrVoiceNotice) +
        '<div class="pf-saqr-consent-btns"><button type="button" class="pf-saqr-voice-ok">' + esc(t.saqrVoiceNoticeOk) + '</button></div></div></div>';
    }
    saqrState.msgs.forEach(function (m, mi) {
      if (m.role === 'user') html += '<div class="pf-saqr-msg pf-saqr-me"><div class="pf-saqr-bubble">' + (m.img ? '<img class="pf-saqr-pic" alt="" src="' + m.img + '">' : '') + (m.content ? esc(m.content) : '') + '</div></div>';
      else html += '<div class="pf-saqr-msg pf-saqr-bot"><span class="pf-saqr-mini">' + SAQR_FEATHER + '</span><div class="pf-saqr-bubble">' + esc(m.content) +
        '<button type="button" class="pf-saqr-replay" data-mi="' + mi + '" aria-label="' + esc(t.saqrReplay) + '" title="' + esc(t.saqrReplay) + '">' + SAQR_SPK_ON + '<span>' + esc(t.saqrReplay) + '</span></button>' +
        saqrProjectCards(m.content, t) + '</div></div>';
    });
    if (saqrState.sending) html += '<div class="pf-saqr-msg pf-saqr-bot"><span class="pf-saqr-mini">' + SAQR_FEATHER + '</span><div class="pf-saqr-bubble pf-saqr-typing">' + esc(t.saqrTyping) + '</div></div>';
    box.innerHTML = html;
    box.scrollTop = box.scrollHeight;
  }

  function saqrCompress(file, cb) {
    var fail = function () { cb(null); };
    var draw = function (src, w, h) {
      var k = Math.min(1, 1280 / Math.max(w, h)), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
      var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
      var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cw, ch); cx.drawImage(src, 0, 0, cw, ch);
      var q = 0.82, url = cv.toDataURL('image/jpeg', q);
      while (url.length > 600000 && q > 0.4) { q -= 0.1; url = cv.toDataURL('image/jpeg', q); }
      if (url.length > 640000) { cv.width = Math.round(cw * 0.7); cv.height = Math.round(ch * 0.7); cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height); url = cv.toDataURL('image/jpeg', 0.7); }
      cb(url.length <= 680000 ? url : null);
    };
    var u = URL.createObjectURL(file), im = new Image();
    im.onload = function () { try { draw(im, im.naturalWidth, im.naturalHeight); } catch (e) { fail(); } URL.revokeObjectURL(u); };
    im.onerror = function () { URL.revokeObjectURL(u); fail(); };
    im.src = u;
  }

  function saqrSendImage(file) {
    var t = T[X.lang()];
    if (saqrState.sending) return;
    var say = function (m) { saqrState.msgs.push({ role: 'assistant', content: m }); paintSaqrMsgs(t); };
    if (!/^image\//.test(file.type) || file.size > 25 * 1024 * 1024) { say(X.lang() === 'ar' ? 'ابعت صورة JPG أو PNG بس، وأصغر من ٢٥ ميجا 🦅' : 'Please send a JPG or PNG under 25 MB.'); return; }
    saqrCompress(file, function (dataUrl) {
      if (!dataUrl) { say(X.lang() === 'ar' ? 'مقدرتش أجهّز الصورة دي. جرب صورة تانية 🦅' : "I couldn't process that photo. Try another one."); return; }
      var inp = document.getElementById('pf-saqr-input');
      var q = inp ? (inp.value || '').trim() : '';
      if (inp) inp.value = '';
      saqrState.msgs.push({ role: 'user', content: q, img: dataUrl });
      saqrState.sending = true;
      paintSaqrMsgs(t);
      fetch(SAQR_WORKER_URL.replace(/\/chat$/, '/chat-image'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang: X.lang(), text: q, mime: 'image/jpeg', image: dataUrl.split(',')[1] })
      }).then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (d) {
        saqrState.msgs.push({ role: 'assistant', content: (d && d.reply) ? String(d.reply) : t.saqrError });
      }).catch(function () {
        saqrState.msgs.push({ role: 'assistant', content: t.saqrError });
      }).finally(function () {
        saqrState.sending = false;
        paintSaqrMsgs(t);
      });
    });
  }

  function saqrSend() {
    var t = T[X.lang()];
    var inp = document.getElementById('pf-saqr-input');
    var text = (inp.value || '').trim();
    if (!text || saqrState.sending) return;
    inp.value = '';
    saqrState.msgs.push({ role: 'user', content: text });
    if (!SAQR_WORKER_URL) {
      saqrState.msgs.push({ role: 'assistant', content: t.saqrSoon });
      paintSaqrMsgs(t);
      return;
    }
    saqrState.sending = true;
    if (saqrCall.active) saqrCallSetPhase('thinking');
    paintSaqrMsgs(t);
    var history = saqrState.msgs.slice(-12).filter(function (m) { return m.content; }).map(function (m) {
      return { role: m.role === 'user' ? 'user' : 'model', content: m.content };
    });
    pfFetch(SAQR_WORKER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lang: X.lang(), messages: history, consent: saqrConsent === '1', chatId: saqrConsent === '1' ? saqrChatId : undefined })
    }, 40000).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (data) {
      var reply = (data && data.reply) ? String(data.reply) : t.saqrError;
      saqrState.msgs.push({ role: 'assistant', content: reply });
      if (saqrCall.active) {
        saqrCallSetPhase('speaking');
        saqrSpeak(reply, X.lang(), function () {
          if (saqrCall.active && saqrCall.phase === 'speaking') saqrCallListen();
        });
        saqrCallBargeListen();
      }
    }).catch(function () {
      saqrState.msgs.push({ role: 'assistant', content: t.saqrError });
      if (saqrCall.active) {
        saqrCallSetPhase('speaking');
        saqrSpeak(t.saqrError, X.lang(), function () { if (saqrCall.active && saqrCall.phase === 'speaking') saqrCallListen(); });
        saqrCallBargeListen();
      }
    }).finally(function () {
      saqrState.sending = false;
      paintSaqrMsgs(T[X.lang()]);
      var box = document.getElementById('pf-saqr-msgs');
      if (box) box.scrollTop = box.scrollHeight;
    });
  }

  return saqrEnsure;
};
