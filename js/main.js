(function () {
  'use strict';

  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var on = function (el, ev, fn, opt) { if (el) el.addEventListener(ev, fn, opt); };

  /* ======================= smooth scroll ======================= */
  var lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 1 });
    lenis.stop();
    var lraf = function (t) { lenis.raf(t); requestAnimationFrame(lraf); };
    requestAnimationFrame(lraf);
  }
  function scrollToEl(target) {
    if (!target) return;
    if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.6 });
    else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    var target = id === '#' ? null : document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    var wasOpen = menuOpen;
    if (wasOpen) closeMenu();
    setTimeout(function () { scrollToEl(target); }, wasOpen ? 350 : 0);
  });

  /* ======================= loader ======================= */
  var grid = $('#loaderGrid');
  var countEl = $('#loaderCount');
  var cells = [];
  for (var r = 0; r < 8; r++) {
    for (var f = 0; f < 8; f++) {
      var i = document.createElement('i');
      if ((r + f) % 2 === 1) i.className = 'd';
      grid.appendChild(i);
      cells.push(i);
    }
  }
  var order = cells.map(function (_, k) { return k; }).sort(function () { return Math.random() - 0.5; });
  var sceneReady = false, fontsReady = false, loaded = false;
  var t0 = performance.now();
  var prog = 0, lit = 0;
  window.addEventListener('scene:ready', function () { sceneReady = true; });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fontsReady = true; });
  else fontsReady = true;

  // progress is a function of elapsed time, so it can't stall when frames are throttled
  var finishAt = 0, finishFrom = 0;
  function loaderTick() {
    if (loaded) return;
    var el = performance.now() - t0;
    var ready = (sceneReady && fontsReady) || el > 4500;
    if (ready && !finishAt && el > (reduced ? 0 : 1400)) { finishAt = el; finishFrom = prog; }
    if (finishAt) prog = finishFrom + (100 - finishFrom) * Math.min(1, (el - finishAt) / 550);
    else prog = 90 * (1 - Math.exp(-el / 1600));
    countEl.textContent = String(Math.floor(prog)).padStart(2, '0');
    var want = Math.floor(prog / 100 * 64);
    while (lit < want) { cells[order[lit]].classList.add('on'); lit++; }
    if (prog >= 99.9) finishLoading();
    else setTimeout(loaderTick, 30);
  }
  setTimeout(function () { if (!loaded) finishLoading(); }, 7000);
  function finishLoading() {
    loaded = true;
    countEl.textContent = '100';
    cells.forEach(function (c) { c.classList.add('on'); });
    setTimeout(function () {
      root.classList.remove('is-loading');
      root.classList.add('is-loaded');
      if (lenis) lenis.start();
      startSwap();
      setTimeout(function () { var l = $('#loader'); if (l) l.style.display = 'none'; }, 1300);
    }, reduced ? 0 : 280);
  }
  loaderTick();

  /* ======================= hero title ======================= */
  var ci = 0;
  $$('.ht-line').forEach(function (line) {
    var txt = line.textContent;
    line.textContent = '';
    for (var k = 0; k < txt.length; k++) {
      var s = document.createElement('span');
      s.className = 'ch';
      s.textContent = txt[k];
      s.style.setProperty('--i', ci++);
      line.appendChild(s);
    }
  });

  var phrases = [
    'listens in ten languages.',
    'cites the exact clause.',
    'never mixes up a cat and a dog.',
    'counts a crowd in real time.',
    'predicts when a machine will fail.'
  ];
  function startSwap() {
    var el = $('#swap');
    if (!el || reduced) return;
    el.textContent = phrases[0];
    var idx = 0;
    setInterval(function () {
      el.classList.add('out');
      setTimeout(function () {
        idx = (idx + 1) % phrases.length;
        el.textContent = phrases[idx];
        el.classList.remove('out');
      }, 380);
    }, 2700);
  }

  /* ======================= scene hooks ======================= */
  var moveEl = $('#heroMove');
  window.addEventListener('scene:move', function (e) {
    var d = e.detail;
    moveEl.textContent = d.san ? d.num + (d.white ? '. ' : '… ') + d.san : '—';
    moveEl.classList.remove('pop');
    void moveEl.offsetWidth;
    moveEl.classList.add('pop');
  });
  var toggle = $('#sceneToggle');
  on(toggle, 'click', function () { window.dispatchEvent(new Event('scene:toggle')); });
  window.addEventListener('scene:paused', function (e) {
    toggle.textContent = e.detail ? '▶' : '❚❚';
    toggle.setAttribute('aria-label', e.detail ? 'Play the game' : 'Pause the game');
  });
  if (reduced && toggle) toggle.style.display = 'none';

  /* ======================= cursor ======================= */
  var cursor = $('#cursor'), ring = $('#cursorRing'), dot = $('#cursorDot'), label = $('#cursorLabel');
  var boardInfo = null;
  if (finePointer) {
    root.classList.add('has-cursor');
    var mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    var overEl = null;
    window.addEventListener('pointermove', function (e) {
      mx = e.clientX; my = e.clientY;
      overEl = e.target.closest ? e.target.closest('[data-cursor]') : null;
      applyCursor();
    }, { passive: true });
    // content moves under a still pointer while scrolling — re-check what's under it
    window.addEventListener('scroll', function () {
      var under = document.elementFromPoint(mx, my);
      overEl = under && under.closest ? under.closest('[data-cursor]') : null;
      if (under && !under.closest('#top')) boardInfo = null;
      applyCursor();
    }, { passive: true });
    window.addEventListener('pointerdown', function () { cursor.classList.add('is-down'); });
    window.addEventListener('pointerup', function () { cursor.classList.remove('is-down'); });
    document.addEventListener('mouseleave', function () { cursor.style.opacity = '0'; });
    document.addEventListener('mouseenter', function () { cursor.style.opacity = '1'; });
    window.addEventListener('scene:hover', function (e) { boardInfo = e.detail; applyCursor(); });
    var curLabel = '';
    var applyCursor = function () {
      var txt = overEl && overEl.dataset.cursor;
      var cls = '';
      if (txt) { cls = 'is-hover'; }
      else if (boardInfo && !(document.elementFromPoint(mx, my) || document.body).closest('a,button')) {
        cls = 'is-board';
        txt = boardInfo.sq + (boardInfo.piece ? ' · ' + boardInfo.piece : '');
      }
      cursor.classList.toggle('is-hover', cls === 'is-hover');
      cursor.classList.toggle('is-board', cls === 'is-board');
      if ((txt || '') !== curLabel) { curLabel = txt || ''; label.textContent = curLabel; }
    };
    (function follow() {
      rx += (mx - rx) * 0.2;
      ry += (my - ry) * 0.2;
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
      requestAnimationFrame(follow);
    })();
  }

  /* ======================= magnetic + tilt + glow ======================= */
  if (finePointer && !reduced) {
    $$('.magnetic').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var b = el.getBoundingClientRect();
        var dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
        el.style.transition = 'transform .15s linear';
        el.style.transform = 'translate(' + dx * 0.28 + 'px,' + dy * 0.38 + 'px)';
      });
      el.addEventListener('pointerleave', function () {
        el.style.transition = 'transform .7s cubic-bezier(.16,1,.3,1)';
        el.style.transform = '';
      });
    });
    $$('.tilt').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var b = el.getBoundingClientRect();
        var px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
        el.style.transform = 'perspective(1000px) rotateX(' + ((0.5 - py) * 8) + 'deg) rotateY(' + ((px - 0.5) * 10) + 'deg)';
        el.style.setProperty('--mx', px * 100 + '%');
        el.style.setProperty('--my', py * 100 + '%');
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }
  $$('.glow').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var b = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - b.left) + 'px');
      el.style.setProperty('--my', (e.clientY - b.top) + 'px');
    });
  });

  /* ======================= menu ======================= */
  var menu = $('#menu'), menuBtn = $('#menuToggle'), menuOpen = false, menuTimer;
  function openMenu() {
    menuOpen = true;
    clearTimeout(menuTimer);
    menu.hidden = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { menu.classList.add('is-open'); }); });
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.querySelector('.menu-word').textContent = 'Close';
    if (lenis) lenis.stop(); else document.body.style.overflow = 'hidden';
  }
  function closeMenu() {
    menuOpen = false;
    menu.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.querySelector('.menu-word').textContent = 'Menu';
    if (lenis) lenis.start(); else document.body.style.overflow = '';
    menuTimer = setTimeout(function () { menu.hidden = true; }, 900);
  }
  on(menuBtn, 'click', function () { menuOpen ? closeMenu() : openMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOpen) closeMenu(); });

  /* ======================= manifesto words ======================= */
  var mText = $('#manifestoText');
  var words = [];
  (function split(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
      if (ch.nodeType === 3) {
        var frag = document.createDocumentFragment();
        ch.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          var s = document.createElement('span');
          s.className = 'w';
          s.textContent = part;
          frag.appendChild(s);
          words.push(s);
        });
        node.replaceChild(frag, ch);
      } else if (ch.nodeType === 1) {
        split(ch);
      }
    });
  })(mText);
  if (reduced) words.forEach(function (w) { w.classList.add('on'); });

  /* ======================= horizontal work ======================= */
  var work = $('#work'), track = $('#workTrack'), workBar = $('#workBar');
  var panels = $$('.panel');
  var workDist = 0;
  function sizeWork() {
    if (innerWidth <= 900) {
      work.style.height = '';
      track.style.transform = '';
      workDist = 0;
      return;
    }
    workDist = Math.max(0, track.scrollWidth - innerWidth);
    work.style.height = (workDist + innerHeight) + 'px';
  }

  /* ======================= per-frame scroll work ======================= */
  var nav = $('#nav'), bar = $('#progressBar');
  var navNum = $('#navNum'), navName = $('#navName');
  var SECTIONS = $$('[data-name]');
  var NUM = { Opening: '00', Manifesto: '00', Work: '01', Experience: '02', Research: '03', Skills: '04', Journey: '05', Contact: '06' };
  var lastName = '';
  var lastY = -1, lastW = 0;

  function frame() {
    var y = window.scrollY;
    if (y !== lastY || innerWidth !== lastW) {
      lastY = y; lastW = innerWidth;
      var max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
      nav.classList.toggle('is-scrolled', y > 40);

      // manifesto
      if (!reduced) {
        var mr = mText.getBoundingClientRect();
        var mp = clamp((innerHeight * 0.85 - mr.top) / (mr.height + innerHeight * 0.3), 0, 1);
        var n = Math.round(mp * words.length);
        for (var k = 0; k < words.length; k++) words[k].classList.toggle('on', k < n);
      }

      // horizontal track
      if (workDist > 0) {
        var wr = work.getBoundingClientRect();
        var wp = clamp(-wr.top / (wr.height - innerHeight), 0, 1);
        track.style.transform = 'translate3d(' + (-wp * workDist) + 'px,0,0)';
        workBar.style.transform = 'scaleX(' + wp + ')';
      }
      panels.forEach(function (p) {
        if (p.classList.contains('is-in')) return;
        var b = p.getBoundingClientRect();
        if (b.left < innerWidth * 0.8 && b.right > 0 && b.top < innerHeight * 0.85 && b.bottom > 0) p.classList.add('is-in');
      });

      // section indicator
      var name = 'Opening';
      for (var s = 0; s < SECTIONS.length; s++) {
        if (SECTIONS[s].getBoundingClientRect().top <= innerHeight * 0.45) name = SECTIONS[s].dataset.name;
      }
      if (name !== lastName) {
        lastName = name;
        navName.textContent = name;
        navNum.textContent = NUM[name] || '00';
      }
    }
    requestAnimationFrame(frame);
  }

  /* ======================= reveal ======================= */
  var revealSel = '.sec-head, .stat, .more-title, .side, .xp, .research-left, .paper, .legend, .graph-wrap, .tile, .contact-main, .puzzle-card';
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
  $$(revealSel).forEach(function (el) {
    el.classList.add('rv');
    var sibs = Array.prototype.indexOf.call(el.parentNode.children, el);
    if (el.matches('.stat, .side, .tile')) el.style.transitionDelay = (sibs % 4) * 90 + 'ms';
    io.observe(el);
  });
  var resIO = new IntersectionObserver(function (en) {
    if (en[0].isIntersecting) { en[0].target.classList.add('is-in'); resIO.disconnect(); }
  }, { threshold: 0.3 });
  resIO.observe($('#research'));

  /* ======================= counters ======================= */
  var cIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      cIO.unobserve(en.target);
      var el = en.target, to = parseFloat(el.dataset.to), dec = parseInt(el.dataset.dec || '0', 10), suf = el.dataset.suffix || '';
      if (reduced) return;
      var start = performance.now(), dur = 1600;
      (function tick(now) {
        var k = Math.min(1, (now - start) / dur);
        var e = 1 - Math.pow(1 - k, 4);
        el.textContent = (to * e).toFixed(dec) + suf;
        if (k < 1) requestAnimationFrame(tick);
      })(start);
      setTimeout(function () { el.textContent = to.toFixed(dec) + suf; }, dur + 150);
    });
  }, { threshold: 0.5 });
  $$('[data-to]').forEach(function (el) { cIO.observe(el); });

  /* ======================= project visuals ======================= */
  $$('.orb-bars').forEach(function (w) {
    var n = parseInt(w.dataset.bars, 10) || 48, html = '';
    for (var k = 0; k < n; k++) {
      var h = (0.35 + Math.abs(Math.sin(k * 0.7)) * 0.55 + Math.random() * 0.1).toFixed(2);
      html += '<i style="--r:' + (k * 360 / n) + 'deg;--h:' + h + ';--d:-' + (Math.random() * 1.2).toFixed(2) + 's"></i>';
    }
    w.innerHTML = html;
  });
  $$('.mini-wave').forEach(function (w) {
    var n = parseInt(w.dataset.bars, 10) || 48, html = '';
    for (var k = 0; k < n; k++) {
      var h = Math.round(18 + Math.abs(Math.sin(k * 0.4)) * 70 + Math.random() * 12);
      html += '<i style="--h:' + h + '%;--d:-' + (Math.random()).toFixed(2) + 's"></i>';
    }
    w.innerHTML = html;
  });

  var greetings = [['नमस्ते', 'Hindi'], ['ਸਤ ਸ੍ਰੀ ਅਕਾਲ', 'Punjabi'], ['नमस्कार', 'Marathi'], ['Hello', 'English']];
  var hello = $('#hello'), langName = $('#langName'), gi = 0;
  if (!reduced && hello) {
    setInterval(function () {
      hello.classList.add('out');
      setTimeout(function () {
        gi = (gi + 1) % greetings.length;
        hello.textContent = greetings[gi][0];
        langName.textContent = greetings[gi][1];
        hello.classList.remove('out');
      }, 420);
    }, 2400);
  }

  var callClock = $('[data-clock]'), callT = 0;
  setInterval(function () {
    callT++;
    if (callClock) callClock.textContent = String(Math.floor(callT / 60)).padStart(2, '0') + ':' + String(callT % 60).padStart(2, '0');
  }, 1000);

  (function crowd() {
    var field = $('#cvField'), countEl2 = $('#cvCount'), riskEl = $('#cvRisk');
    if (!field) return;
    var people = [], N = 20;
    for (var k = 0; k < N; k++) {
      var p = document.createElement('div');
      p.className = 'person';
      p.style.left = (8 + Math.random() * 84) + '%';
      p.style.top = (14 + Math.random() * 74) + '%';
      p.innerHTML = '<span class="box" data-conf="person ' + (0.62 + Math.random() * 0.35).toFixed(2) + '"></span>';
      field.appendChild(p);
      people.push(p);
    }
    var seen = 0, timer = null;
    function tick() {
      if (seen < N) { people[seen].classList.add('seen'); seen++; }
      else { people.forEach(function (q) { q.classList.remove('seen'); }); seen = 0; }
      people.forEach(function (q) {
        if (Math.random() < 0.3) {
          q.style.left = (8 + Math.random() * 84) + '%';
          q.style.top = (14 + Math.random() * 74) + '%';
        }
      });
      countEl2.textContent = seen;
      riskEl.textContent = seen > 14 ? 'high' : seen > 8 ? 'medium' : 'low';
      riskEl.className = 'risk' + (seen > 14 ? ' high' : seen > 8 ? ' mid' : '');
    }
    new IntersectionObserver(function (e) {
      clearInterval(timer);
      if (e[0].isIntersecting) timer = setInterval(tick, reduced ? 2000 : 650);
    }).observe(field);
  })();

  /* ======================= experience accordion ======================= */
  $$('.xp-head').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.parentNode;
      var open = !item.classList.contains('is-open');
      item.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.dataset.cursor = open ? 'Close' : 'Open';
      setTimeout(function () { sizeWork(); if (lenis) lenis.resize(); }, 750);
    });
  });

  /* ======================= copy email ======================= */
  var toast = $('#toast'), toastT;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }
  on($('#copyEmail'), 'click', function () {
    var email = 'sehalchodankar11@gmail.com';
    var done = function () { showToast('Email copied ✓'); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(email).then(done, function () { showToast(email); });
    else showToast(email);
  });

  /* ======================= puzzle ======================= */
  (function () {
    var el = $('#puzzleBoard');
    if (!el || !window.MiniChess) return;
    var msg = $('#puzzleMsg'), hintBtn = $('#hintBtn');
    var PUZZLE = '6k1/pp3ppp/8/8/4b3/2N5/PP3PPP/3R2K1';
    var board = new window.MiniChess.Board(el, { interactive: true });
    var sel = null, solved = false;
    function say(text, cls) {
      msg.className = 'puzzle-msg' + (cls ? ' ' + cls : '');
      void msg.offsetWidth;
      msg.textContent = text;
    }
    function reset() {
      board.setPosition(PUZZLE);
      sel = null; solved = false;
      hintBtn.textContent = 'hint';
      say('Click a white piece, then its destination.');
    }
    function deselect() {
      if (sel && board.map[sel]) board.map[sel].classList.remove('lift');
      board.clearMarks('sel');
      sel = null;
    }
    el.addEventListener('click', function (e) {
      if (solved) return;
      var sqEl = e.target.closest('.sq');
      if (!sqEl) return;
      var sq = sqEl.dataset.sq;
      var p = board.pieceAt(sq);
      if (p && p.color === 'w') {
        deselect();
        sel = sq;
        p.el.classList.add('lift');
        board.mark([sq], 'sel');
        return;
      }
      if (!sel) {
        if (p) say('That’s Black’s piece — you’re playing White.', 'no');
        return;
      }
      var from = sel;
      deselect();
      if (from === 'd1' && sq === 'd8') {
        board.clearMarks();
        board.move('d1', 'd8');
        board.mark(['d1', 'd8']);
        board.mark(['g8'], 'check');
        solved = true;
        hintBtn.textContent = 'reset';
        say('Rd8# — checkmate. Now it’s my move: let’s talk.', 'win');
        showToast('Checkmate ♞ nicely played');
        return;
      }
      say('Not quite. Black’s king is boxed in by its own pawns — look at the back rank.', 'no');
    });
    hintBtn.addEventListener('click', function () {
      if (solved) { reset(); return; }
      board.clearMarks('hint');
      board.mark(['d1', 'd8'], 'hint');
      say('The rook on d1 has a long, open file…');
    });
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'Chess puzzle: White to play and mate in one. The solution is rook d1 to d8.');
    reset();
  })();

  /* ======================= clock / year ======================= */
  var clockEl = $('#clock');
  var fmt = null;
  try { fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch (e) {}
  function tickClock() { if (clockEl && fmt) clockEl.textContent = fmt.format(new Date()); }
  tickClock();
  setInterval(tickClock, 1000);
  var yEl = $('#year');
  if (yEl) yEl.textContent = new Date().getFullYear();

  /* ======================= init ======================= */
  function onResize() {
    sizeWork();
    lastY = -1;
    if (lenis) lenis.resize();
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('load', onResize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);
  sizeWork();
  requestAnimationFrame(frame);
})();
