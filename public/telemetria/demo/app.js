'use strict';
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var DEMO = params.get('demo') === '1';
  // embed=1 (copia del sito): niente ingranaggio, niente voce del browser, niente schermo intero
  var EMBED = params.get('embed') === '1';
  if (EMBED) { var embedStyle = document.createElement('style'); embedStyle.textContent = '#cog,#b-spk{display:none!important}'; document.head.appendChild(embedStyle); }

  // ---- ingegnere di pista finto (anteprima): ?mockapp=1 (metodi del ponte) e/o ?eng=1 (cambia da solo) ----
  var ENG_AUTO = params.get('eng') === '1';
  var fe = null, feHint = '', feListener = null;
  if (ENG_AUTO || params.get('mockapp') === '1') {
    fe = { configured: false, enabled: false, model: 'claude-haiku-5-5', mic: true, phase: 'off', heard: null, answer: null, seq: 0, error: null, verbosity: 'normale', focus: null };
    if (ENG_AUTO) { fe.configured = true; fe.enabled = true; feHint = 'sk-ant-\u2026a1B2'; fe.phase = 'listening'; }
  }
  function feNotify() { if (feListener) feListener(); }
  function fePhase(p) { fe.phase = (fe.configured && fe.enabled && fe.mic) ? p : 'off'; }
  function feSay(heard, answer, hold) {
    if (heard != null) { fe.heard = heard; fe.seq++; fe.error = null; fePhase('thinking'); feNotify(); }
    setTimeout(function () {
      if (answer != null) { fe.answer = answer; fe.seq++; }
      fePhase('speaking'); feNotify();
      setTimeout(function () { fePhase('listening'); feNotify(); }, hold || 3500);
    }, 1500);
  }
  function feCycle(i) {
    var steps = [
      function () { feSay('quanto dista quello davanti', 'Un secondo e due, ti sta recuperando.'); },
      function () { fe.verbosity = 'essenziale'; fe.focus = 'Solo curve: traiettoria e ingresso'; feSay('parla poco, solo le curve', 'Ricevuto, solo l\u2019essenziale.'); },
      function () { fe.error = 'Chiave API non valida'; fePhase('error'); feNotify(); setTimeout(function () { fe.error = null; fePhase('listening'); feNotify(); }, 3000); },
      function () { fe.verbosity = 'normale'; fe.focus = null; feSay('come sono le gomme', 'Anteriori calde, vai piano in ingresso.'); }
    ];
    setTimeout(function () {
      if (fe.configured && fe.mic && fe.phase === 'listening') steps[i % steps.length]();
      feCycle(i + 1);
    }, 9000);
  }
  if (ENG_AUTO) { fe.seq = 1; fe.heard = 'quanto dista quello davanti'; fe.answer = 'Un secondo e due, ...'; feCycle(0); }

  // Test: simula l'app Android (?mockapp=1) senza WebView reale
  if (params.get('mockapp') === '1' && !window.TelemetriaAndroid) {
    window.TelemetriaAndroid = {
      _v: true, _m: 'training',
      setMode: function (m) { this._m = m; }, getMode: function () { return this._m; },
      resetSession: function () {},
      setVoiceEnabled: function (v) { this._v = !!v; },
      isVoiceEnabled: function () { return this._v; },
      testVoice: function () {}, openHomeSettings: function () {}, openSettings: function () {},
      setApiKey: function (k) {
        k = String(k || '');
        feHint = k ? k.slice(0, 7) + '\u2026' + k.slice(-4) : '';
        fe.configured = !!k; fe.enabled = !!k; fe.error = null; fePhase('listening'); feNotify();
      },
      getApiKeyHint: function () { return feHint; },
      scanApiKey: function () {
        var self = this;
        setTimeout(function () {
          self.setApiKey('sk-ant-api03-anteprimaAnteprimaAnteprima-a1B2');
          if (window.onKeyScanned) window.onKeyScanned(true, null);
        }, 800);
      },
      setEngineerEnabled: function (v) { fe.enabled = !!v; fePhase('listening'); feNotify(); },
      isEngineerEnabled: function () { return fe.enabled; },
      setEngineerModel: function (m) { fe.model = String(m); feNotify(); },
      getEngineerModel: function () { return fe.model; },
      setMicEnabled: function (v) { fe.mic = !!v; fePhase('listening'); feNotify(); },
      isMicEnabled: function () { return fe.mic; },
      askEngineer: function (q) {
        if (!fe.configured) { fe.error = 'Chiave API mancante'; fePhase('error'); feNotify(); return; }
        if (/poco|silenzio/i.test(q)) { fe.verbosity = 'essenziale'; fe.focus = 'Parla poco'; }
        feSay(String(q), 'Ricevuto: ' + String(q).slice(0, 60), 3000);
      },
      testEngineer: function () {
        if (!fe.configured) { fe.error = 'Chiave API mancante'; fePhase('error'); feNotify(); return; }
        feSay(null, 'Ingegnere in linea, ti sento forte e chiaro.', 3000);
      },
      resetEngineerMemory: function () { fe.verbosity = 'normale'; fe.focus = null; feNotify(); }
    };
  }
  var APP = !!window.TelemetriaAndroid;
  var ERS_TXT = ['NESSUNA', 'MEDIA', 'HOTLAP', 'OVERTAKE'];
  var DELTA_HOLD_MS = 1500, lastLd = null, lastLdAt = 0;
  var LEDS = 15, SHIFT_AT = 0.97, LED_START = 0.55;

  var el = {
    dash: $('dash'), leds: $('leds'), game: $('game'), rate: $('rate'),
    speed: $('speed'), rpm: $('rpm'), gear: $('gear'), gearbox: $('gearbox'),
    thr: $('thr'), brk: $('brk'),
    sug: $('sug'), sugGear: $('sug-gear'), sugSrc: $('sug-src'),
    cur: $('v-cur'), last: $('v-last'), best: $('v-best'), delta: $('v-delta'), lap: $('v-lap'), pos: $('v-pos'),
    cDrs: $('c-drs'), cErs: $('c-ers'), cFuel: $('c-fuel'), cTyres: $('c-tyres'),
    drs: $('v-drs'), drsLabel: $('drs-label'), ot: $('v-ot'), ers: $('v-ers'), mErs: $('m-ers'), fuel: $('v-fuel'), fuelLabel: $('fuel-label'), fuelUnit: $('fuel-unit'),
    tyres: Array.prototype.slice.call($('tyres').children).map(function (n) { return { box: n, txt: n.querySelector('span'), wtxt: n.querySelector('em'), wear: n.querySelector('u'), brk: n.querySelector('s') }; }),
    tips: Array.prototype.slice.call($('tips').children),
    ersLabel: $('ers-label'), tyLabel: $('ty-label'), vShift: $('v-shift'), corner: $('corner'),
    chLim: $('ch-lim'), chPen: $('ch-pen'), chRain: $('ch-rain'), chWing: $('ch-wing'),
    dl: $('dl'), ld: $('v-ld'), ldNote: $('ld-note'), dNeg: $('d-neg'), dPos: $('d-pos'), secs: Array.prototype.slice.call($('secs').children),
    oldDelta: $('old-delta'), secsBox: $('secs'), flag: $('flag'), flagTxt: $('flag').firstElementChild,
    cGap: $('c-gap'), gapA: $('v-gap-a'), gapB: $('v-gap-b'),
    wTitle: $('w-title'), wSub: $('w-sub'), ips: document.querySelectorAll('#w-setup .ip')
  };

  // ---- LED ----
  var leds = [];
  for (var i = 0; i < LEDS; i++) {
    var d = document.createElement('i');
    d.className = 'led';
    d._c = i < 5 ? 'g' : i < 10 ? 'r' : 'b';
    leds.push(d);
    el.leds.appendChild(d);
  }

  // ---- stato / connessione ----
  var latest = null, dirty = false, conn = 'connecting', hostIp = null;
  function setConn(c) { if (c !== conn) { conn = c; dirty = true; } }
  function onState(s) {
    if (!s || typeof s !== 'object') return;
    latest = s; dirty = true;
    if (s.host_ip) hostIp = s.host_ip;
    setConn(s.live ? 'live' : 'waiting');
  }

  if (APP) {
    window.onTelemetry = onState;
    conn = 'waiting';
    if (params.get('mockapp') === '1') {
      var live = params.get('live') === '1';
      if (DEMO) {
        startDemo(function (st) { st.engineer = fe; onState(st); });
      } else {
        var mockBase = { live: live, game: live ? 'f1' : null, host_ip: '192.168.1.50', tips: [], mode: 'training',
                         summary: params.get('summary') === '1' ? demoSummary() : null, engineer: fe };
        setTimeout(function () { onState(mockBase); }, 50);
        // lo stato dell'ingegnere e' un oggetto vivo: basta ripubblicare quando cambia
        feListener = function () { dirty = true; };
      }
      if (params.get('menu') === '1') setTimeout(function () { openMenu(); }, 120);
    }
  } else if (DEMO) {
    startDemo(function (st) { if (fe) st.engineer = fe; onState(st); });
    if (params.get('menu') === '1') setTimeout(function () { openMenu(); }, 0);
    if (params.get('sum') === '1') setTimeout(function () { openSummary(false); }, 0);
  } else {
    var es = new EventSource('/events');
    es.onmessage = function (e) { try { onState(JSON.parse(e.data)); } catch (_) { /* frame corrotto */ } };
    es.onerror = function () { setConn('offline'); };
    es.onopen = function () { if (conn === 'offline') setConn('waiting'); };
  }

  // ---- scrittura DOM con cache ----
  var cache = new Map();
  function text(n, v) { if (cache.get(n) !== v) { cache.set(n, v); n.textContent = v; } }
  function cls(n, v) { if (cache.get(n) !== v) { cache.set(n, v); n.className = v; } }
  function show(n, on) { if (cache.get(n) !== on) { cache.set(n, on); n.hidden = !on; } }
  function flag(n, c, on) { if (n.classList.contains(c) !== on) n.classList.toggle(c, on); }
  function vis(n, on) { if (cache.get(n) !== on) { cache.set(n, on); n.style.visibility = on ? '' : 'hidden'; } }
  function scale(n, v, axis) {
    var q = Math.round(Math.max(0, Math.min(1, v || 0)) * 100);
    if (cache.get(n) !== q) { cache.set(n, q); n.style.transform = 'scale' + axis + '(' + (q / 100) + ')'; }
  }

  function fmtLap(ms) {
    if (ms == null || ms < 0) return '--:--.---';
    var m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000), t = Math.floor(ms % 1000);
    return m + ':' + (s < 10 ? '0' : '') + s + '.' + ('00' + t).slice(-3);
  }
  function gearNum(g) { return (g === 'R' || g === 'N' || g == null) ? 0 : (parseInt(g, 10) || 0); }
  function tyreClass(t, game) {
    if (t == null) return 'ty';
    var lo = game === 'f1' ? 80 : 60, hi = game === 'f1' ? 105 : 110;
    return 'ty ' + (t < lo ? 'cold' : t > hi ? 'hot' : 'ok');
  }

  // ---- modalità ----
  var MKEY = 'telemetria.mode';
  var mode = 'training';
  if (APP) { try { mode = window.TelemetriaAndroid.getMode() === 'race' ? 'race' : 'training'; } catch (_) { /* ignora */ } }
  else { try { mode = localStorage.getItem(MKEY) === 'race' ? 'race' : 'training'; } catch (_) { /* ignora */ } }
  var CAT_LABEL = { rules: 'Regole', safety: 'Sicurezza', strategy: 'Strategia', racecraft: 'Duello', pace: 'Passo', technique: 'Tecnica' };
  var CAT_PRIO = { rules: 0, safety: 1, strategy: 2, racecraft: 3, pace: 4, technique: 5 };
  function modeFilter(tips) {
    if (mode !== 'race') return tips;
    return tips.filter(function (t) { return t.id === 'lap_summary' || (t.category !== 'technique' && t.category !== 'pace'); });
  }

  // ---- consigli ----
  var shown = [];          // chiavi attualmente mostrate
  var tipKeys = ['', ''];
  var prevIds = {};
  el.tips.forEach(function (n) {
    var m = n.children[5];
    m.appendChild(document.createElement('b')); m.appendChild(document.createElement('span')).className = 't-cat';
    // icona altoparlante: il consiglio verrà detto (o è appena stato detto) dalla voce
    var v = m.appendChild(document.createElement('span'));
    v.className = 't-voice'; v.hidden = true; v.title = 'Detto a voce';
    v.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/>' +
      '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  });
  function tkey(t) { return t.id + '|' + (t.corner != null ? t.corner : ''); }
  function renderTips(tips) {
    tips = modeFilter(tips || []).slice(0, 2);
    for (var i = 0; i < 2; i++) {
      var t = tips[i], node = el.tips[i];
      if (!t) { if (tipKeys[i] !== '') { tipKeys[i] = ''; node.hidden = true; node.className = 'tip'; } continue; }
      var key = tkey(t) + '|' + t.level + '|' + t.error + '|' + t.fix + '|' + (t.voice ? 1 : 0);
      if (tipKeys[i] === key) continue;
      var isNew = !prevIds[tkey(t)] || tipKeys[i].split('|')[0] !== t.id;
      tipKeys[i] = key;
      node.children[1].textContent = t.error || '';
      node.children[4].textContent = t.fix || '';
      var meta = node.children[5];
      meta.children[0].textContent = t.corner != null ? 'Curva ' + t.corner : '';
      meta.children[1].textContent = CAT_LABEL[t.category] || '';
      meta.children[2].hidden = !t.voice;
      node.hidden = false;
      node.className = 'tip ' + (t.level === 'alert' || t.level === 'warn' ? t.level : 'info');
      if (isNew) { void node.offsetWidth; node.classList.add('in'); }
    }
    var cur = {};
    shown = tips.map(function (t) { cur[tkey(t)] = 1; return tkey(t); });
    var fresh = tips.filter(function (t) { return !prevIds[tkey(t)]; });
    prevIds = cur;
    if (fresh.length) onNewTips(fresh);
  }

  function onNewTips(fresh) {
    var alert = fresh.some(function (t) { return t.level === 'alert'; });
    try { if (navigator.vibrate) navigator.vibrate(alert ? [220, 90, 220, 90, 220] : 90); } catch (_) { /* ignora */ }
    if (!APP) fresh.forEach(queueSpeech);
  }

  // ---- voce (solo browser): stesse regole di CONTRACT §5 ----
  var VKEY = 'telemetria.voice';
  var voiceOn = true;
  if (APP) { try { voiceOn = !!window.TelemetriaAndroid.isVoiceEnabled(); } catch (_) { /* ignora */ } }
  else { try { voiceOn = localStorage.getItem(VKEY) !== '0'; } catch (_) { /* ignora */ } }

  var synth = (!APP && !EMBED && 'speechSynthesis' in window) ? window.speechSynthesis : null;
  var itVoice = null;
  function pickVoice() {
    if (!synth) return;
    var vs = synth.getVoices() || [];
    itVoice = vs.filter(function (v) { return /^it/i.test(v.lang); })[0] || null;
  }
  if (synth) { pickVoice(); synth.onvoiceschanged = pickVoice; }

  function say(text, urgent) {
    if (!synth || !voiceOn || !text) return;
    try {
      if (urgent) synth.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'it-IT'; if (itVoice) u.voice = itVoice;
      synth.speak(u);
    } catch (_) { /* ignora */ }
  }
  var INSTANT = { penalty: 1, track_limits: 1, lap_invalid: 1, sector_slow: 1, lap_summary: 1, pit_window: 1, rain_coming: 1 };
  function isInstant(t) { return !!INSTANT[t.id] || t.category === 'pace'; }
  function isImmediate(t) { return t.level === 'alert' || t.category === 'rules'; }
  var pending = [], lastByKey = {}, paceLap = {}, repeats = {}, straightSince = 0, straightSpoken = false, curLap = 0;
  function queueSpeech(t) {
    if (!t.speech) return;
    var k = tkey(t), now = Date.now();
    if (lastByKey[k] && now - lastByKey[k] < 20000) return;
    for (var i = 0; i < pending.length; i++) if (tkey(pending[i].t) === k) return;
    pending.push({ t: t, at: now });
  }
  function speak(entry, now) {
    var t = entry.t, k = tkey(t);
    pending.splice(pending.indexOf(entry), 1);
    if (lastByKey[k] && now - lastByKey[k] < 20000) return false;
    if (t.category === 'pace' && t.id !== 'lap_summary') {
      if (paceLap[k] === curLap) return false;
      paceLap[k] = curLap;
    }
    if (t.category === 'technique') {
      if ((repeats[t.id] || 0) >= 2) return false;   // dalla terza volta solo nel riepilogo giro
      repeats[t.id] = (repeats[t.id] || 0) + 1;
    }
    lastByKey[k] = now;
    say(t.speech, isImmediate(t));
    return true;
  }
  function pumpSpeech(s, now) {
    if (s.lap != null) curLap = s.lap;
    var straight = Math.abs(s.steer || 0) < 0.12 && (s.throttle || 0) > 0.85 && (s.brake || 0) < 0.05;
    if (straight) { if (!straightSince) straightSince = now; }
    else { straightSince = 0; straightSpoken = false; }
    // scarta: continui spariti, istantanei oltre 8 s
    pending = pending.filter(function (e) {
      return isInstant(e.t) ? now - e.at < 8000 : shown.indexOf(tkey(e.t)) >= 0;
    });
    if (!pending.length) return;
    var imm = pending.filter(function (e) { return isImmediate(e.t); })[0];
    if (imm) { speak(imm, now); return; }
    if (straightSince && now - straightSince >= 500 && !straightSpoken) {
      var sorted = pending.slice().sort(function (a, b) {
        return (CAT_PRIO[a.t.category] == null ? 9 : CAT_PRIO[a.t.category]) - (CAT_PRIO[b.t.category] == null ? 9 : CAT_PRIO[b.t.category]);
      });
      for (var i = 0; i < sorted.length; i++) { if (speak(sorted[i], now)) { straightSpoken = true; break; } }
    }
  }

  // ---- menu ----
  var menu = $('menu'), bVoice = $('b-voice'), bReset = $('b-reset'), resetTimer = null;
  var bSpk = $('b-spk'), bMic = $('b-mic');
  // voce: interruttore del menu e tasto altoparlante nell'header mostrano lo stesso stato
  function paintVoice() {
    bVoice.setAttribute('aria-checked', voiceOn ? 'true' : 'false');
    $('b-voice-st').textContent = voiceOn ? 'ON' : 'OFF';
    bSpk.setAttribute('aria-pressed', voiceOn ? 'true' : 'false');
    bSpk.setAttribute('aria-label', voiceOn ? 'Voce accesa' : 'Voce spenta');
    bSpk.className = 'hbtn' + (voiceOn ? '' : ' muted');
  }
  paintVoice();
  var segBtns = Array.prototype.slice.call(document.querySelectorAll('#seg button'));
  function paintMode() {
    segBtns.forEach(function (b) { b.setAttribute('aria-checked', b.dataset.mode === mode ? 'true' : 'false'); });
  }
  function setMode(m) {
    mode = m; paintMode(); dirty = true;
    if (APP) { try { window.TelemetriaAndroid.setMode(m); } catch (_) { /* ignora */ } }
    else { try { localStorage.setItem(MKEY, m); } catch (_) { /* ignora */ } }
    tipKeys = ['', '']; prevIds = {}; pending = [];
  }
  segBtns.forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.mode); }); });
  function disarm() {
    clearTimeout(resetTimer); resetTimer = null;
    bReset.classList.remove('arm'); bReset.firstElementChild.textContent = 'Azzera sessione';
    disarmEng();
  }
  bReset.addEventListener('click', function () {
    if (!resetTimer) {
      bReset.classList.add('arm'); bReset.firstElementChild.textContent = 'Tocca ancora per confermare';
      resetTimer = setTimeout(disarm, 3000);
      return;
    }
    disarm();
    if (APP) { try { window.TelemetriaAndroid.resetSession(); } catch (_) { /* ignora */ } }
    if (latest) { latest.summary = null; dirty = true; }
    lastByKey = {}; paceLap = {}; repeats = {};
  });
  function openMenu() { menu.hidden = false; paintVoice(); paintNewui(); paintMode(); paintEngMenu(); bVoice.focus(); }
  function closeMenu() { menu.hidden = true; closeKeyEdit(); disarm(); $('cog').focus(); }
  $('cog').addEventListener('click', function (e) { e.stopPropagation(); openMenu(); });
  menu.addEventListener('click', function (e) { if (e.target === menu) closeMenu(); });
  $('b-close').addEventListener('click', closeMenu);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!sumEl.hidden) closeSummary(); else if (!menu.hidden) closeMenu();
  });
  function toggleVoice() {
    voiceOn = !voiceOn; paintVoice();
    if (APP) { try { window.TelemetriaAndroid.setVoiceEnabled(voiceOn); } catch (_) { /* ignora */ } }
    else {
      try { localStorage.setItem(VKEY, voiceOn ? '1' : '0'); } catch (_) { /* ignora */ }
      if (!voiceOn && synth) synth.cancel();
    }
  }
  bVoice.addEventListener('click', toggleVoice);
  bSpk.addEventListener('click', function (e) { e.stopPropagation(); toggleVoice(); });

  // ---- ingegnere di pista (Claude) ----
  var BRIDGE_ENG = function (name, arg) {
    if (!APP) return undefined;
    // il ponte Android cerca il metodo anche per numero di argomenti: senza argomento non si passa undefined
    try { return arguments.length > 1 ? window.TelemetriaAndroid[name](arg) : window.TelemetriaAndroid[name](); } catch (_) { return undefined; }
  };
  var PH_LABEL = { off: 'spento', listening: 'in ascolto', thinking: 'sta pensando', speaking: 'sta parlando', error: 'errore' };
  var engKey = '', engLast = null, radioSeq = null, radioErr = null, radioPhase = null, radioUntil = 0, radioTimer = null;
  var radio = $('radio'), rHeard = $('r-heard'), rAns = $('r-ans');
  var RADIO_MS = 7000;
  function paintRadio() {
    var e = engLast, now = Date.now();
    var thinking = !!e && e.phase === 'thinking';
    var on = !!e && (thinking || now < radioUntil) && !!(e.heard || e.answer || e.error);
    show(radio, on);
    if (!on) return;
    show(rHeard, !!e.heard);
    text(rHeard.lastElementChild, e.heard || '');
    var a = e.error ? e.error : thinking ? '\u2026' : (e.answer || '');
    show(rAns, a !== '');
    text(rAns.lastElementChild, a);
    flag(rAns, 'err', !!e.error);
  }
  function paintEngineer(e) {
    engLast = e || null;
    var cfg = !!(APP && e && e.configured && e.enabled);
    var micOn = !!(e && e.mic), ph = e && PH_LABEL[e.phase] ? e.phase : 'off';
    show(bMic, cfg);
    if (cfg) {
      var k = (micOn ? 1 : 0) + ph;
      if (engKey !== k) {
        engKey = k;
        bMic.className = 'hbtn ph-' + ph + (micOn ? '' : ' muted');
        bMic.setAttribute('aria-pressed', micOn ? 'true' : 'false');
        bMic.setAttribute('aria-label', micOn ? 'Microfono acceso' : 'Microfono spento');
        bMic.title = micOn ? 'Microfono acceso (' + PH_LABEL[ph] + ')' : 'Microfono spento';
      }
    }
    // nuvoletta: nuova frase (seq) o nuovo errore: 7 secondi; durante "pensa" resta con i puntini
    if (e) {
      var err = e.error || null;
      if (radioSeq === null) { radioSeq = e.seq; radioErr = err; }
      else if (e.seq !== radioSeq || err !== radioErr) {
        radioSeq = e.seq; radioErr = err;
        radioUntil = Date.now() + RADIO_MS;
      }
      if (e.phase !== radioPhase) {
        // finito di pensare: la risposta resta in vista per altri 7 secondi
        if (radioPhase === 'thinking') radioUntil = Date.now() + RADIO_MS;
        radioPhase = e.phase;
      }
      if (radioUntil > Date.now() && !radioTimer) {
        radioTimer = setTimeout(function () { radioTimer = null; paintRadio(); }, Math.max(50, radioUntil - Date.now() + 20));
      }
    }
    paintRadio();
    paintPrefs(e);
  }
  bMic.addEventListener('click', function (ev) {
    ev.stopPropagation();
    var e = latest && latest.engineer;
    var want = !(e && e.mic);
    BRIDGE_ENG('setMicEnabled', want);
    if (e) { e.mic = want; if (!want) e.phase = 'off'; }   // subito; lo stato vero dell'app lo conferma
    dirty = true; paintEngineer(e);
  });

  // menu: sezione ingegnere (solo app)
  var engMenu = $('eng-menu'), keyEdit = $('key-edit'), iKey = $('i-key'), iAsk = $('i-ask');
  var bKeyScan = $('b-key-scan'), keyMsg = $('key-msg');
  // chiave dal QR (fotocamera del telefono): solo nelle versioni dell'app che lo sanno fare
  var CAN_SCAN = APP && typeof window.TelemetriaAndroid.scanApiKey === 'function';
  var bEngReset = $('b-eng-reset'), engResetTimer = null;
  function paintKey() {
    var h = BRIDGE_ENG('getApiKeyHint');
    text($('b-key-st'), h ? String(h) : 'non impostata');
  }
  function paintPrefs(e) {
    if (!APP || engMenu.hidden) return;
    var v = e && e.verbosity ? String(e.verbosity) : 'normale';
    text($('eng-prefs-txt'), v.charAt(0).toUpperCase() + v.slice(1) + (e && e.focus ? ' \u00b7 ' + e.focus : ' \u00b7 nessuna preferenza particolare'));
  }
  var bAi = $('b-ai');
  var modelBtns = Array.prototype.slice.call(document.querySelectorAll('#seg-model button'));
  function paintAi() {
    var on = !!BRIDGE_ENG('isEngineerEnabled');
    bAi.setAttribute('aria-checked', on ? 'true' : 'false');
    $('b-ai-st').textContent = on ? 'ON' : 'OFF';
    var m = BRIDGE_ENG('getEngineerModel') || 'claude-haiku-5-5';
    modelBtns.forEach(function (b) { b.setAttribute('aria-checked', b.dataset.model === m ? 'true' : 'false'); });
  }
  bAi.addEventListener('click', function () {
    var on = bAi.getAttribute('aria-checked') !== 'true';
    BRIDGE_ENG('setEngineerEnabled', on);
    paintAi(); dirty = true;
  });
  modelBtns.forEach(function (b) {
    b.addEventListener('click', function () { BRIDGE_ENG('setEngineerModel', b.dataset.model); paintAi(); });
  });
  function paintEngMenu() {
    show(engMenu, APP);
    if (!APP) return;
    paintKey(); paintAi(); paintPrefs(latest && latest.engineer);
  }
  function closeKeyEdit() { keyEdit.hidden = true; iKey.value = ''; show(keyMsg, false); }
  function disarmEng() {
    clearTimeout(engResetTimer); engResetTimer = null;
    bEngReset.classList.remove('arm'); bEngReset.firstElementChild.textContent = 'Dimentica preferenze';
  }
  $('b-key').addEventListener('click', function () {
    keyEdit.hidden = !keyEdit.hidden;
    show(bKeyScan, CAN_SCAN);
    if (keyEdit.hidden) closeKeyEdit();
    else if (CAN_SCAN) bKeyScan.focus();   // niente tastiera subito: di solito si usa il QR
    else iKey.focus();
  });
  bKeyScan.addEventListener('click', function () { show(keyMsg, false); BRIDGE_ENG('scanApiKey'); });
  // l'app chiama questa funzione dopo la fotocamera: la chiave non passa mai dalla pagina
  window.onKeyScanned = function (ok, msg) {
    if (ok) { closeKeyEdit(); paintKey(); paintAi(); dirty = true; $('b-key').focus(); return; }
    if (msg) { text(keyMsg, String(msg)); show(keyMsg, true); }   // msg null: annullato
  };
  function saveKey(v) {
    BRIDGE_ENG('setApiKey', v);
    closeKeyEdit(); paintKey(); paintAi(); $('b-key').focus();   // il campo si svuota: la chiave non resta nella pagina
  }
  $('b-key-save').addEventListener('click', function () {
    var v = iKey.value.replace(/^\s+|\s+$/g, '');
    if (v) saveKey(v); else iKey.focus();
  });
  $('b-key-del').addEventListener('click', function () { saveKey(''); });
  $('b-key-cancel').addEventListener('click', function () { closeKeyEdit(); $('b-key').focus(); });
  iKey.addEventListener('keydown', function (e) { if (e.key === 'Enter') $('b-key-save').click(); });
  $('b-eng-test').addEventListener('click', function () { BRIDGE_ENG('testEngineer'); });
  function sendAsk() {
    var q = iAsk.value.replace(/^\s+|\s+$/g, '');
    if (!q) { iAsk.focus(); return; }
    BRIDGE_ENG('askEngineer', q);
    iAsk.value = '';
  }
  $('b-ask').addEventListener('click', sendAsk);
  iAsk.addEventListener('keydown', function (e) { if (e.key === 'Enter') sendAsk(); });
  bEngReset.addEventListener('click', function () {
    if (!engResetTimer) {
      bEngReset.classList.add('arm'); bEngReset.firstElementChild.textContent = 'Tocca ancora per confermare';
      engResetTimer = setTimeout(disarmEng, 3000);
      return;
    }
    disarmEng();
    BRIDGE_ENG('resetEngineerMemory');
    var e = latest && latest.engineer;
    if (e) { e.verbosity = 'normale'; e.focus = null; }   // l'app confermerà con lo stato vero
    paintPrefs(e);
  });
  // ---- interfaccia: nuova grafica (v2) / classica ----
  var bNewui = $('b-newui');
  var newui = true;
  try { newui = localStorage.getItem('telemetria.newui') !== '0'; } catch (_) { /* ignora */ }
  function paintNewui() {
    bNewui.setAttribute('aria-checked', newui ? 'true' : 'false');
    $('b-newui-st').textContent = newui ? 'ON' : 'OFF';
  }
  bNewui.addEventListener('click', function () {
    newui = !newui; paintNewui();
    try { localStorage.setItem('telemetria.newui', newui ? '1' : '0'); } catch (_) { /* ignora */ }
    document.getElementById('css-v2').disabled = !newui;
    document.getElementById('css-classic').disabled = newui;
    document.documentElement.classList.toggle('v2', newui);
  });
  $('b-test').addEventListener('click', function () {
    if (APP) { try { window.TelemetriaAndroid.testVoice(); } catch (_) { /* ignora */ } }
    else say('Fuori giri, cambia marcia prima.', true);
  });
  if (APP) {
    show($('b-android'), true); show($('b-exit'), true);
    $('b-android').addEventListener('click', function () { try { window.TelemetriaAndroid.openSettings(); } catch (_) { /* ignora */ } });
    $('b-exit').addEventListener('click', function () { try { window.TelemetriaAndroid.openHomeSettings(); } catch (_) { /* ignora */ } });
  }

  // ---- riepilogo sessione ----
  var sumEl = $('summary'), sumKey = '', sumDismissed = false, sumAuto = false;
  function secs(ms, d) { return (ms / 1000).toFixed(d); }
  function li(parent, cls) { var n = document.createElement('li'); if (cls) n.className = cls; parent.appendChild(n); return n; }
  function paintSummary(sm) {
    var key = JSON.stringify(sm || null);
    if (key === sumKey) return;
    sumKey = key;
    var ok = !!(sm && sm.laps > 0);
    $('s-laps').textContent = ok ? String(sm.laps) : '--';
    $('s-valid').textContent = ok && sm.valid_laps != null ? sm.valid_laps + ' validi' : '';
    $('s-best').textContent = ok ? fmtLap(sm.best_lap_ms) : '--';
    $('s-avg').textContent = ok ? fmtLap(sm.avg_lap_ms) : '--';
    $('s-cons').textContent = ok && sm.consistency_ms != null ? '±' + secs(sm.consistency_ms, 3) : '--';
    var ol = $('sum-corners'), ul = $('sum-notes');
    ol.textContent = ''; ul.textContent = '';
    var cs = ok && sm.corners ? sm.corners : [];
    cs.forEach(function (c) {
      var n = li(ol);
      var b = document.createElement('b'); b.textContent = 'CURVA ' + c.corner; n.appendChild(b);
      var e = document.createElement('em'); e.textContent = '−' + secs(c.time_lost_ms, 2) + ' s'; n.appendChild(e);
      var sp = document.createElement('span'); sp.textContent = c.issue || ''; n.appendChild(sp);
      if (c.fix) { var st = document.createElement('strong'); st.textContent = c.fix; n.appendChild(st); }
    });
    if (!cs.length) { var em = li(ol, 'sum-empty'); em.textContent = ok ? 'Nessuna curva critica.' : 'Nessun giro completato.'; }
    var ns = ok && sm.notes ? sm.notes : [];
    ns.forEach(function (t) { li(ul).textContent = t; });
    show($('sum-notes-wrap'), ns.length > 0);
  }
  function openSummary(auto) {
    paintSummary(latest && latest.summary);
    sumAuto = !!auto;
    $('sum-title').textContent = auto ? 'Ultima sessione' : 'Riepilogo sessione';
    sumEl.hidden = false;
    if (!auto) closeMenuQuiet();
    $('sum-close').focus();
  }
  function closeMenuQuiet() { menu.hidden = true; closeKeyEdit(); disarm(); }
  function closeSummary() {
    sumEl.hidden = true;
    if (sumAuto) sumDismissed = true;
    sumAuto = false;
  }
  $('b-summary').addEventListener('click', function () { openSummary(false); });
  $('sum-close').addEventListener('click', closeSummary);

  // ---- primo tocco: sblocca voce, schermo intero, wake-lock (solo browser) ----
  if (!APP && !EMBED) {
    var unlocked = false;
    document.addEventListener('click', function () {
      if (!unlocked) {
        unlocked = true;
        if (synth) { try { synth.speak(new SpeechSynthesisUtterance('')); } catch (_) { /* ignora */ } }
        try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(function () {}); } catch (_) { /* ignora */ }
      }
      if (menu.hidden && !document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(function () {});
      }
    });
  }

  // ---- render ----
  var flagPrev = null, flagShown = null, flagSince = 0;
  var FLAG_TXT = { yellow: 'BANDIERA GIALLA', blue: 'BANDIERA BLU', sc: 'SAFETY CAR', vsc: 'VIRTUAL SAFETY CAR', green: 'VIA LIBERA' };
  var SHIFT_HOLD_MS = 500, shiftUntil = 0, shiftGear = null;   // tenuta dell'avviso di cambiata
  function render() {
    requestAnimationFrame(render);
    if (!dirty) return;
    dirty = false;
    var s = latest, game = s && s.game;
    var c = conn;
    if (el.dash.dataset.conn !== c) el.dash.dataset.conn = c;

    var ip = hostIp || '—';
    for (var k = 0; k < el.ips.length; k++) text(el.ips[k], ip);
    if (c === 'offline') { text(el.wTitle, 'Server non raggiungibile'); text(el.wSub, 'Avvia il server di telemetria e ricarica la pagina.'); }
    else if (c === 'connecting') { text(el.wTitle, 'Connessione…'); text(el.wSub, ''); }
    else { text(el.wTitle, 'In attesa del gioco'); text(el.wSub, 'Configura la telemetria UDP nel gioco:'); }
    // riepilogo automatico nella schermata di attesa
    if (c === 'waiting' && s && s.summary && s.summary.laps > 0) {
      if (sumEl.hidden && !sumDismissed) openSummary(true);
      else if (!sumEl.hidden) paintSummary(s.summary);
    } else if (c === 'live') {
      sumDismissed = false;
      if (sumAuto && !sumEl.hidden) closeSummary();
    }
    if (!sumEl.hidden && !sumAuto && s) paintSummary(s.summary);
    paintEngineer(s && s.engineer);
    if (c !== 'live' || !s) return;
    if (APP && s.mode && s.mode !== mode) { mode = s.mode; paintMode(); }
    var now = Date.now();

    text(el.game, game === 'f1' ? 'F1' : game === 'forza' ? 'FORZA' : '');
    text(el.rate, (s.packet_rate != null ? Math.round(s.packet_rate) + ' Hz · ' : '') + (mode === 'race' ? 'GARA' : 'ALLEN.'));

    // LED: con shift_rpm (Forza) si accendono fino ai giri di cambiata
    var rev, shift, ledStart, ledEnd;
    if (s.shift_rpm > 0 && s.rpm != null) {
      rev = s.rpm / s.shift_rpm; ledStart = 0.8; ledEnd = 1; shift = s.rpm >= s.shift_rpm;
    } else { rev = s.rev_pct || 0; ledStart = LED_START; ledEnd = SHIFT_AT; shift = rev >= SHIFT_AT; }
    // Tenuta di 500 ms: al limitatore i giri oscillano attorno alla soglia e l'avviso si accendeva/spegneva a ogni
    // pacchetto, facendo ripartire l'animazione sempre dalla fase "acceso" (= rosso fisso invece di lampeggio).
    var tNow = Date.now();
    if (shift) { shiftUntil = tNow + SHIFT_HOLD_MS; shiftGear = s.gear; }
    else if (s.live && tNow < shiftUntil && s.gear === shiftGear && (s.throttle == null || s.throttle > 0.5)) shift = true;
    var n = rev < ledStart ? 0 : Math.min(LEDS, Math.ceil(((rev - ledStart) / (ledEnd - ledStart)) * LEDS));
    if (shift) n = LEDS;
    for (var i = 0; i < LEDS; i++) cls(leds[i], 'led ' + leds[i]._c + (i < n ? ' on' : ''));
    cls(el.leds, shift ? 'flash' : '');
    cls(el.gearbox, shift ? 'shift' : '');
    flag(el.dash, 'shift', shift);   // cornice rossa lampeggiante attorno allo schermo
    show(el.vShift, s.shift_rpm > 0);
    if (s.shift_rpm > 0) text(el.vShift, '\u25B8' + Math.round(s.shift_rpm));
    show(el.corner, s.corner != null);
    if (s.corner != null) text(el.corner, 'C' + s.corner);

    // chips
    var lim = s.track_limit_warnings;
    show(el.chLim, lim > 0); if (lim > 0) text(el.chLim, 'Limiti ' + lim);
    show(el.chPen, s.penalties_s > 0); if (s.penalties_s > 0) text(el.chPen, '+' + s.penalties_s + 's');
    show(el.chRain, s.rain_in_min != null);
    if (s.rain_in_min != null) text(el.chRain, s.rain_in_min > 0 ? "Pioggia " + Math.round(s.rain_in_min) + "'" : 'Piove');
    show(el.chWing, s.front_wing_damage > 0);
    if (s.front_wing_damage > 0) { text(el.chWing, 'Ala ' + Math.round(s.front_wing_damage) + '%'); cls(el.chWing, 'chip ' + (s.front_wing_damage >= 50 ? 'alert' : 'warn')); }

    // bandiera
    var fl = s.flag;
    if (fl !== flagPrev) { flagPrev = fl; flagSince = now; }
    if (fl === 'green' && now - flagSince > 4000) fl = null;
    if (fl !== flagShown) {
      flagShown = fl;
      show(el.flag, !!fl);
      if (fl) {
        el.flag.className = fl + ' in';
        text(el.flagTxt, FLAG_TXT[fl] || '');
      }
    }

    text(el.speed, s.speed_kmh != null ? String(Math.round(s.speed_kmh)) : '--');
    text(el.rpm, s.rpm != null ? String(Math.round(s.rpm)) : '--');
    text(el.gear, s.gear != null ? String(s.gear) : 'N');
    scale(el.thr, s.throttle, 'Y');
    scale(el.brk, s.brake, 'Y');

    // marcia consigliata
    var sg = s.suggested_gear, g = s.gear;
    if (sg != null && String(sg) !== String(g)) {
      var up = gearNum(sg) > gearNum(g);
      vis(el.sug, true);
      cls(el.sug, up ? 'up' : 'down');
      text(el.sugGear, String(sg));
      text(el.sugSrc, s.suggested_source === 'game' ? 'GIOCO' : s.suggested_source === 'coach' ? 'STIMA' : '');
    } else vis(el.sug, false);

    // giri
    text(el.cur, fmtLap(s.current_lap_ms));
    text(el.last, fmtLap(s.last_lap_ms));
    text(el.best, fmtLap(s.best_lap_ms));
    // Delta e settori: il blocco resta SEMPRE visibile quando esiste un giro di riferimento (best_lap_ms),
    // altrimenti saltava dentro e fuori a ogni buco del dato (inizio giro, traguardo). Per i buchi brevi
    // (< DELTA_HOLD_MS) si tiene l'ultimo valore; poi compaiono i trattini.
    var ld = s.live_delta_ms;
    if (ld != null) { lastLd = ld; lastLdAt = now; }
    else if (lastLd != null && now - lastLdAt < DELTA_HOLD_MS) ld = lastLd;
    var dlOn = ld != null || s.best_lap_ms != null || (lastLd != null && now - lastLdAt < 60000);
    show(el.dl, dlOn);
    show(el.oldDelta, !dlOn);
    if (dlOn) {
      var dd = ld == null ? 0 : ld / 1000;
      text(el.ld, ld == null ? '--' : (ld > 0 ? '+' : ld < 0 ? '−' : '') + Math.abs(dd).toFixed(3));
      // senza giro di riferimento il delta non si può calcolare: lo si dice invece di lasciare i trattini muti
      show(el.ldNote, ld == null && s.reference_ms == null);
      cls(el.ld, 'num ' + (ld == null ? '' : ld > 0 ? 'pos' : ld < 0 ? 'neg' : ''));
      scale(el.dPos, ld != null && ld > 0 ? ld / 1000 : 0, 'X');
      scale(el.dNeg, ld != null && ld < 0 ? -ld / 1000 : 0, 'X');
      var sd = s.sector_deltas_ms || [];
      show(el.secsBox, true);
      for (var q = 0; q < 3; q++) {
        var v3 = sd[q];
        text(el.secs[q], 'S' + (q + 1) + (v3 != null ? ' ' + (v3 > 0 ? '+' : v3 < 0 ? '−' : '') + Math.abs(v3 / 1000).toFixed(2) : ''));
        // fucsia = miglior settore della sessione; senza dato il riquadro torna grigio
        // colori come nel gioco: fucsia (purple) = record, verde = miglior settore della sessione
        var mk = s.sector_marks ? s.sector_marks[q] : null;
        cls(el.secs[q], 'sec' + (mk === 'purple' ? ' best' : mk === 'green' ? ' neg' : v3 == null ? '' : v3 > 0 ? ' pos' : v3 < 0 ? ' neg' : ''));
      }
    }
    if (s.last_lap_ms != null && s.best_lap_ms != null && s.last_lap_ms > 0 && s.best_lap_ms > 0) {
      var d = (s.last_lap_ms - s.best_lap_ms) / 1000;
      text(el.delta, (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d).toFixed(3));
      cls(el.delta, 'num ' + (d > 0 ? 'pos' : d < 0 ? 'neg' : ''));
    } else { text(el.delta, '--'); cls(el.delta, 'num'); }
    text(el.lap, s.lap != null ? String(s.lap) : '--');
    text(el.pos, s.position != null ? 'P' + s.position : '--');

    // striscia
    // F1 25 (e auto pre-2026 in F1 26): DRS. Regole 2026: niente DRS ma ala attiva (Straight mode nelle zone
    // dei rettilinei) + Overtake mode. aero_2026 viene dal gioco; se manca si usa l'anno del formato.
    var is26 = game === 'f1' && (s.aero_2026 != null ? s.aero_2026 : (s.f1_game >= 2026 || s.f1_year >= 2026));
    // F1 26 con uscita UDP in formato 2025: niente pacchetto ala attiva, si usano i campi DRS del formato vecchio
    var legacy26 = is26 && s.aero_mode == null;
    var hasDrs = game === 'f1' && (is26 && !legacy26 ? s.aero_mode != null : s.drs != null);
    show(el.cDrs, hasDrs);
    var otTxt = '', otCls = 'sub';
    if (hasDrs) {
      var drsTxt, drsCls;
      if (is26 && !legacy26) {
        if (s.aero_mode === 1) { drsTxt = 'ATTIVA'; drsCls = 'open'; }
        else if (s.aero_available) { drsTxt = 'DISPONIBILE'; drsCls = 'avail'; }
        else if (s.aero_in_m != null) { drsTxt = 'TRA ' + s.aero_in_m + ' M'; drsCls = 'off'; }
        else { drsTxt = 'OFF'; drsCls = 'off'; }
        if (s.overtake_active) { otTxt = 'OVERTAKE ATTIVO'; otCls = 'sub open'; }
        else if (s.overtake_available) { otTxt = 'OVERTAKE PRONTO'; otCls = 'sub avail'; }
        else if (s.overtake_in_m != null) { otTxt = 'OVERTAKE TRA ' + s.overtake_in_m + ' M'; }
      } else {
        var open = !!s.drs, av = !!s.drs_allowed;
        drsTxt = open ? (is26 ? 'ATTIVA' : 'APERTO') : av ? 'DISPONIBILE' : 'OFF';
        drsCls = open ? 'open' : av ? 'avail' : 'off';
        if (legacy26) { otTxt = 'UDP 2025: METTI 2026 NEL GIOCO'; otCls = 'sub avail'; }
      }
      text(el.drsLabel, is26 ? 'Straight mode' : 'DRS');
      text(el.drs, drsTxt);
      cls(el.drs, 'val num ' + drsCls + (drsTxt.length > 8 ? ' long' : ''));
    }
    show(el.ot, otTxt !== '');
    text(el.ot, otTxt);
    cls(el.ot, otCls);
    show(el.cErs, s.ers_pct != null);
    if (s.ers_pct != null) {
      text(el.ers, String(Math.round(s.ers_pct)));
      // barra orizzontale grande: lunghezza = carica, colore = livello
      var ep = Math.max(0, Math.min(100, s.ers_pct));
      scale(el.mErs, ep / 100, 'X');
      cls(el.mErs, ep < 15 ? 'crit' : ep < 35 ? 'low' : 'ok');
      text(el.ersLabel, s.ers_mode != null && ERS_TXT[s.ers_mode] ? 'ERS · ' + ERS_TXT[s.ers_mode] : 'ERS');
    }
    var gA = s.gap_ahead_s, gB = s.gap_behind_s;
    show(el.cGap, gA != null || gB != null);
    if (gA != null || gB != null) {
      text(el.gapA, gA != null ? '+' + gA.toFixed(1) : '--'); text(el.gapB, gB != null ? '−' + gB.toFixed(1) : '--');
      cls(el.gapA.parentNode, 'gap' + (gA != null && gA < 1 ? ' close' : ''));
      cls(el.gapB.parentNode, 'gap' + (gB != null && gB < 1 ? ' close' : ''));
    }
    var hasFuel = s.fuel_laps != null || s.fuel_pct != null;
    show(el.cFuel, hasFuel);
    if (s.fuel_laps != null) {
      var fl = s.fuel_laps;
      text(el.fuelLabel, 'Carburante'); text(el.fuelUnit, ' giri');
      text(el.fuel, (fl >= 0 ? '+' : '−') + Math.abs(fl).toFixed(1));
      cls(el.fuel, fl < 0 ? 'crit' : fl < 1 ? 'low' : '');
    } else if (s.fuel_pct != null) {
      text(el.fuelLabel, 'Carburante'); text(el.fuelUnit, '%');
      text(el.fuel, String(Math.round(s.fuel_pct)));
      cls(el.fuel, s.fuel_pct < 8 ? 'crit' : s.fuel_pct < 15 ? 'low' : '');
    }
    var tt = s.tyre_temps, tw = s.tyre_wear, bt = s.brake_temps;
    var hasTt = !!(tt && tt.length >= 4);
    // Prova a tempo F1: il gioco manda temperature gomme fisse e usura a zero (l'app le scarta come finte).
    // I freni invece sono veri: al posto delle gomme si mostrano le temperature dei freni, con il perché.
    var brakeMode = !hasTt && game === 'f1' && !!(bt && bt.length >= 4);
    show(el.cTyres, hasTt || brakeMode);
    flag(el.cTyres, 'brakes', brakeMode);
    if (hasTt || brakeMode) {
      for (var j = 0; j < 4; j++) {
        var ty = el.tyres[j];
        var bv = bt && bt[j] != null ? bt[j] : null;
        var bc = bv == null ? 'transparent' : bv < 300 ? '#2f8cff' : bv > 1000 ? '#ff3b30' : bv > 900 ? '#ffb400' : '#7fdc9a';
        if (brakeMode) {
          text(ty.txt, bv != null ? String(Math.round(bv)) : '--');
          cls(ty.box, 'ty ' + (bv == null ? '' : bv < 300 ? 'cold' : bv > 900 ? 'hot' : 'ok'));
          bc = 'transparent';   // il numero e' gia' il freno: niente pallino
        } else {
          text(ty.txt, tt[j] != null ? String(Math.round(tt[j])) : '--');
          cls(ty.box, tyreClass(tt[j], game));
        }
        var w = !brakeMode && tw && tw[j] != null ? Math.max(0, Math.min(100, tw[j])) : null;
        // usura in chiaro (% consumata): la sola barretta non si capiva
        text(ty.wtxt, w == null ? '' : 'usura ' + Math.round(w) + '%');
        if (cache.get(ty.wear) !== w) {
          cache.set(ty.wear, w);
          ty.wear.style.setProperty('--w', w == null ? 0 : (w / 100).toFixed(2));
          ty.wear.style.setProperty('--wc', w == null ? '#8a8f94' : w >= 75 ? '#ff3b30' : w >= 50 ? '#ffb400' : '#cfd3d6');
        }
        if (cache.get(ty.brk) !== bc) { cache.set(ty.brk, bc); ty.brk.style.setProperty('--bk', bc); }
      }
      var age = s.tyre_age_laps;
      text(el.tyLabel, brakeMode ? 'Freni °C · gomme non simulate' : 'Gomme °C' + (age != null ? ' · ' + age + ' giri' : ''));
    }
    // Riquadri nella striscia in basso (le gomme stanno a sinistra, i consigli sono solo a voce).
    var cells = (hasDrs ? 1 : 0) + (s.ers_pct != null ? 1 : 0) + (gA != null || gB != null ? 1 : 0) +
      (hasFuel ? 1 : 0);   // le gomme ora stanno nella colonna sinistra
    flag(el.dash, 'lean', cells === 0);   // senza celle in basso (Forza Horizon) il cruscotto prende tutto lo spazio
    flag(el.dash, 'nostrip', cells === 0);

    renderTips(s.tips);
    if (!APP) pumpSpeech(s, now);
  }
  requestAnimationFrame(render);

  // ---- demo ----
  function demoSummary() {
    return {
      laps: 8, valid_laps: 7, best_lap_ms: 91870, avg_lap_ms: 92710, consistency_ms: 410,
      corners: [
        { corner: 4, time_lost_ms: 180, issue: 'Frenata anticipata', fix: 'Frena 12 metri dopo' },
        { corner: 9, time_lost_ms: 120, issue: 'Gas tardi in uscita', fix: 'Apri il gas prima' },
        { corner: 2, time_lost_ms: 70, issue: 'Lento in curva', fix: 'Porta più velocità in ingresso' }
      ],
      notes: ['Gomma anteriore sinistra si consuma più delle altre', 'Cali di passo dopo il giro 5: gestisci le gomme']
    };
  }
  function startDemo(cb) {
    var game = params.get('game') === 'forza' ? 'forza' : 'f1';
    var f1 = game === 'f1';
    var Y26 = params.get('year') === '2026';
    var forcedFlag = params.get('flag'), forcedTip = params.get('tipid');
    var CAT = {
      over_rev: ['warn', 'technique', 'Fuori giri', 'Cambia marcia prima', 'Fuori giri, cambia marcia prima.'],
      pedal_overlap: ['warn', 'technique', 'Gas e freno insieme', 'Togli il gas quando freni', 'Gas e freno insieme, togli il gas quando freni.'],
      coasting: ['info', 'technique', 'Né gas né freno', 'Resta sul gas più a lungo, poi frena deciso', 'Né gas né freno, resta sul gas più a lungo, poi frena deciso.'],
      lockup: ['alert', 'safety', 'Ruote bloccate', 'Rilascia un po’ il freno', 'Ruote bloccate, rilascia un po’ il freno.'],
      tyres_cold: ['info', 'strategy', 'Gomme fredde', 'Spingi di più per scaldarle', 'Gomme fredde, spingi di più per scaldarle.'],
      wrong_gear: ['info', 'technique', 'Marcia sbagliata', 'Metti la quinta', 'Marcia sbagliata, metti la quinta.'],
      brake_early: ['info', 'pace', 'Frenata anticipata in curva 4', 'Frena 12 metri dopo', 'Frenata anticipata in curva 4, frena 12 metri dopo.', 4],
      late_throttle: ['info', 'pace', 'Gas tardi in uscita dalla curva 9', 'Aprilo prima', 'Gas tardi in uscita dalla curva 9, aprilo prima.', 9],
      track_limits: ['warn', 'rules', 'Avvertimento limiti pista numero 2', 'Al prossimo rischi la penalità', 'Avvertimento limiti pista numero 2, al prossimo rischi la penalità.'],
      drs_range: ['info', 'racecraft', 'Sei a meno di un secondo', 'Attacca in rettilineo', 'Sei a meno di un secondo, attacca in rettilineo.'],
      yellow_flag: ['alert', 'rules', 'Bandiera gialla', 'Rallenta e non sorpassare', 'Bandiera gialla, rallenta e non sorpassare.']
    };
    function tip(id) { var c = CAT[id]; return { id: id, level: c[0], category: c[1], corner: c[5] != null ? c[5] : null, error: c[2], fix: c[3], speech: c[4], voice: c[1] !== 'technique' }; }
    var t0 = performance.now() - (parseFloat(params.get('t')) || 0) * 1000;
    var SUM = demoSummary();
    function frame() {
      var t = (performance.now() - t0) / 1000;
      var v = 150 + 100 * Math.sin(t * 0.7) + 20 * Math.sin(t * 2.1);
      var dv = 70 * Math.cos(t * 0.7) + 42 * Math.cos(t * 2.1);
      var maxG = f1 ? 8 : 6, band = 260 / maxG;
      var gi = Math.max(1, Math.min(maxG, 1 + Math.floor(v / band)));
      var frac = Math.max(0, Math.min(1, (v - (gi - 1) * band) / band));
      var rev = Math.min(1, 0.5 + 0.5 * frac);
      var sg = null;
      if (frac > 0.88 && gi < maxG) sg = gi + 1; else if (frac < 0.12 && gi > 1) sg = gi - 1;
      var tm = f1 ? 92 : 88;
      var tt = [tm + 10 * Math.sin(t * 0.3), tm + 14 * Math.sin(t * 0.3 + 1), tm - 24 + 6 * Math.sin(t * .5), tm + 20 * Math.sin(t * 0.3 + 2)];
      var ph = t % 30, ids = [];
      if (ph > 1 && ph < 8) ids = f1 ? ['brake_early', 'pedal_overlap'] : ['pedal_overlap', 'coasting'];
      else if (ph > 9 && ph < 13) ids = ['lockup'];
      else if (ph > 14 && ph < 19) ids = [f1 ? 'track_limits' : 'wrong_gear', 'late_throttle'];
      else if (ph > 20 && ph < 24) ids = [f1 ? 'drs_range' : 'coasting'];
      else if (ph > 25 && ph < 29) ids = [f1 ? 'tyres_cold' : 'over_rev'];
      if (forcedTip) ids = forcedTip.split(',');
      var flag = null;
      if (f1) {
        if (ph > 3 && ph < 8) flag = 'yellow'; else if (ph > 16 && ph < 20) flag = 'blue';
        else if (ph > 21 && ph < 25) flag = 'vsc'; else if (ph > 26 && ph < 28) flag = 'green';
      }
      if (forcedFlag) flag = forcedFlag === 'none' ? null : forcedFlag;
      var lapT = t % 92, lap = 1 + Math.floor(t / 92);
      var ld = Math.round(600 * Math.sin(t * 0.4) + 140 * Math.sin(t * 1.3) + 30);
      var sectors = [Math.round(-120 + 90 * Math.sin(t * 0.2)), Math.round(310 * Math.sin(t * 0.13 + 1)), lapT > 60 ? Math.round(-60 + 120 * Math.sin(t * .3)) : null];
      var wear = [12, 14, 9, 10].map(function (w, i) { return Math.min(100, w + t * (0.05 + i * 0.012) + (i === 0 ? 40 : 0)); });
      var brk = [0, 1, 2, 3].map(function (i) { return Math.round(620 + 440 * Math.sin(t * 0.5 + i * 1.7) - (i > 1 ? 120 : 0)); });
      var shiftRpm = 7200;
      var rpm = f1 ? 4000 + rev * 8500 : 3200 + frac * 4800;
      cb({
        game: game, live: true, packet_rate: 60, host_ip: '192.168.1.50', mode: 'training',
        speed_kmh: Math.max(35, v), gear: String(gi), suggested_gear: sg != null ? String(sg) : null,
        suggested_source: sg == null ? null : (f1 ? 'game' : 'coach'),
        rpm: rpm, max_rpm: f1 ? 12500 : 8000, rev_pct: f1 ? rev : rpm / 8000, shift_rpm: f1 ? null : shiftRpm,
        throttle: dv > -20 ? Math.min(1, 0.6 + dv / 100) : 0, brake: dv < -35 ? Math.min(1, -dv / 110) : 0, steer: Math.sin(t),
        drs: f1 ? ph > 9 && ph < 15 : null, drs_allowed: f1 ? ph > 6 && ph < 15 : null,
        // ?demo=1&year=2026: Straight mode / Overtake al posto del DRS
        f1_year: f1 ? Y26 ? 2026 : 2025 : null, aero_2026: f1 && Y26 ? true : null,
        aero_mode: f1 && Y26 ? (ph > 9 && ph < 15 ? 1 : 0) : null, aero_available: f1 && Y26 ? ph > 6 && ph <= 9 : null,
        aero_in_m: f1 && Y26 && ph <= 6 ? Math.round((6 - ph) * 60) + 10 : null,
        overtake_available: f1 && Y26 ? ph > 16 && ph < 22 : null, overtake_active: f1 && Y26 ? ph >= 22 && ph < 25 : null,
        ers_pct: f1 ? 64 - (t % 30) : null, ers_mode: f1 ? 1 + Math.floor(t / 10) % 3 : null,
        tyre_temps: params.get('tt') === '0' ? null : tt,   // &tt=0: come in Prova a tempo
        tyre_inner_temps: null,
        tyre_wear: f1 ? wear : null, tyre_age_laps: f1 ? 6 + lap : null, brake_temps: f1 ? brk : null,
        front_wing_damage: f1 ? 25 : null,
        lap: lap, position: 5, sector: Math.floor(lapT / 31),
        current_lap_ms: lapT * 1000, last_lap_ms: 92345, best_lap_ms: 91870,
        live_delta_ms: ld, reference_ms: 91870, sector_deltas_ms: f1 ? sectors : null,
        sector_marks: f1 ? [sectors[0] < -150 ? 'purple' : sectors[0] < 0 ? 'green' : null, null, null] : null, corner: 1 + Math.floor(lapT / 7.5) % 14,
        lap_invalid: f1 ? false : null, track_limit_warnings: f1 ? 2 : null, penalties_s: f1 ? (ph > 14 ? 5 : 0) : null,
        flag: flag,
        gap_ahead_s: f1 ? Math.max(0.2, 0.8 + 0.5 * Math.sin(t * 0.3)) : null, gap_behind_s: f1 ? 1.6 : null,
        rain_in_min: f1 ? 8 : null, track_temp: 34, air_temp: 24,
        fuel_laps: f1 ? 2.3 : null, fuel_pct: null,   // Forza Horizon non consuma carburante

        tips: ids.map(tip).slice(0, 2),
        summary: SUM
      });
    }
    frame();
    setInterval(frame, 33);
  }
})();
