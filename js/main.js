(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------------- theme ---------------- */
  var root = document.documentElement;
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  function isDark() {
    var t = root.getAttribute('data-theme');
    return t ? t === 'dark' : mq.matches;
  }
  function syncThemeColor() {
    var m = $('meta[name="theme-color"]');
    if (m) m.setAttribute('content', isDark() ? '#0e0d0b' : '#f4f0e6');
  }
  $('#themeBtn').addEventListener('click', function () {
    var next = isDark() ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('sc-theme', next); } catch (e) {}
    syncThemeColor();
  });
  syncThemeColor();

  /* ---------------- top bar + mobile menu ---------------- */
  var topbar = $('#topbar');
  function onScroll() { topbar.classList.toggle('is-scrolled', window.scrollY > 20); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var menuBtn = $('#menuBtn');
  var menu = $('#mobileMenu');
  function setMenu(open) {
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
  }
  menuBtn.addEventListener('click', function () { setMenu(menu.hidden); });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });

  /* ---------------- reveal on scroll ---------------- */
  var revealIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) {
        en.target.classList.add('is-in');
        revealIO.unobserve(en.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(function (el) {
    if (!el.closest('.hero')) revealIO.observe(el);
  });

  /* ---------------- rank rail + active nav ---------------- */
  var sections = ['opening', 'about', 'experience', 'projects', 'research', 'skills', 'education', 'endgame'];
  var knight = $('#railKnight');
  var railLinks = $$('.rail a');
  var topLinks = $$('.toplinks a');
  var current = -1;
  function setActive(i) {
    if (i === current) return;
    current = i;
    knight.style.setProperty('--i', i);
    knight.classList.remove('hop');
    void knight.offsetWidth;
    knight.classList.add('hop');
    railLinks.forEach(function (a, j) { a.classList.toggle('is-active', j === i); });
    topLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + sections[i]); });
  }
  var secIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) setActive(sections.indexOf(en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(function (id) { var s = document.getElementById(id); if (s) secIO.observe(s); });
  setActive(0);

  /* ---------------- hero rotator ---------------- */
  var phrases = [
    'listens in ten languages',
    'cites the exact clause',
    'never mixes up a cat and a dog',
    'counts a crowd in real time',
    'predicts when a machine will fail'
  ];
  var rot = $('#rotator');
  var pi = 0;
  if (!reduced) {
    setInterval(function () {
      rot.classList.add('out');
      setTimeout(function () {
        pi = (pi + 1) % phrases.length;
        rot.textContent = phrases[pi];
        rot.classList.remove('out');
      }, 350);
    }, 2800);
  }

  /* ---------------- hero board: the Opera Game ---------------- */
  var START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
  var GAME = [
    ['e4', [['e2', 'e4']]], ['e5', [['e7', 'e5']]],
    ['Nf3', [['g1', 'f3']]], ['d6', [['d7', 'd6']]],
    ['d4', [['d2', 'd4']]], ['Bg4', [['c8', 'g4']]],
    ['dxe5', [['d4', 'e5']]], ['Bxf3', [['g4', 'f3']]],
    ['Qxf3', [['d1', 'f3']]], ['dxe5', [['d6', 'e5']]],
    ['Bc4', [['f1', 'c4']]], ['Nf6', [['g8', 'f6']]],
    ['Qb3', [['f3', 'b3']]], ['Qe7', [['d8', 'e7']]],
    ['Nc3', [['b1', 'c3']]], ['c6', [['c7', 'c6']]],
    ['Bg5', [['c1', 'g5']]], ['b5', [['b7', 'b5']]],
    ['Nxb5', [['c3', 'b5']]], ['cxb5', [['c6', 'b5']]],
    ['Bxb5+', [['c4', 'b5']]], ['Nbd7', [['b8', 'd7']]],
    ['O-O-O', [['e1', 'c1'], ['a1', 'd1']]], ['Rd8', [['a8', 'd8']]],
    ['Rxd7', [['d1', 'd7']]], ['Rxd7', [['d8', 'd7']]],
    ['Rd1', [['h1', 'd1']]], ['Qe6', [['e7', 'e6']]],
    ['Bxd7+', [['b5', 'd7']]], ['Nxd7', [['f6', 'd7']]],
    ['Qb8+', [['b3', 'b8']]], ['Nxb8', [['d7', 'b8']]],
    ['Rd8#', [['d1', 'd8']]]
  ];
  // rough engine-style evaluation after each ply (white's view, in pawns)
  var EVAL = [0.3, 0.3, 0.4, 0.5, 0.4, 0.9, 0.8, 1.1, 1.2, 1.1, 1.3, 1.2, 2.4, 2.2, 2.6, 2.4, 2.8, 2.6,
    3.4, 3.0, 3.2, 3.4, 4.5, 4.2, 5.5, 5.0, 6.0, 6.5, 9, 9, 20, 20, 20];

  var heroEl = $('#heroBoard');
  var hero = new MiniChess.Board(heroEl);
  var listEl = $('#moveList');
  var evalFill = $('#evalFill');
  var toggleBtn = $('#heroToggle');
  var ply = 0, playing = !reduced, visible = true, timer = null;

  (function buildList() {
    var html = '';
    for (var i = 0; i < GAME.length; i += 2) {
      html += '<li><span class="n">' + (i / 2 + 1) + '.</span>';
      html += '<span class="m" data-ply="' + i + '">' + GAME[i][0] + '</span>';
      if (GAME[i + 1]) html += '<span class="m" data-ply="' + (i + 1) + '">' + GAME[i + 1][0] + '</span>';
      html += '</li>';
    }
    listEl.innerHTML = html;
  })();
  var moveSpans = $$('.m', listEl);

  function setEval(p) {
    var v = p === 0 ? 0.2 : EVAL[p - 1];
    var pct = 50 + Math.max(-46, Math.min(46, v * 7));
    if (p === GAME.length) pct = 100;
    evalFill.style.height = pct + '%';
  }
  function highlightList() {
    moveSpans.forEach(function (s) { s.classList.remove('is-cur', 'is-mate'); });
    if (ply === 0) { listEl.scrollLeft = 0; return; }
    var s = moveSpans[ply - 1];
    s.classList.add(ply === GAME.length ? 'is-mate' : 'is-cur');
    listEl.scrollTo({ left: s.offsetLeft - listEl.clientWidth / 2, behavior: reduced ? 'auto' : 'smooth' });
  }
  function resetGame() {
    hero.setPosition(START);
    ply = 0;
    highlightList();
    setEval(0);
  }
  function schedule(ms) {
    clearTimeout(timer);
    if (playing && visible) timer = setTimeout(step, ms);
  }
  function step() {
    if (ply >= GAME.length) {
      clearTimeout(timer);
      timer = setTimeout(function () { resetGame(); schedule(1100); }, 4200);
      return;
    }
    var mv = GAME[ply];
    hero.clearMarks();
    mv[1].forEach(function (m) { hero.move(m[0], m[1]); });
    hero.mark([mv[1][0][0], mv[1][0][1]]);
    ply++;
    if (mv[0].slice(-1) === '#') hero.mark([hero.kingSquare('b')], 'check');
    else if (mv[0].slice(-1) === '+') hero.mark([hero.kingSquare(ply % 2 ? 'b' : 'w')], 'check');
    highlightList();
    setEval(ply);
    schedule(ply === GAME.length ? 0 : 1150);
  }
  function setPlaying(p) {
    playing = p;
    toggleBtn.textContent = p ? '❚❚' : '▶';
    toggleBtn.setAttribute('aria-label', p ? 'Pause the replay' : 'Play the replay');
    if (p) schedule(300); else clearTimeout(timer);
  }
  toggleBtn.addEventListener('click', function () { setPlaying(!playing); });
  new IntersectionObserver(function (e) {
    visible = e[0].isIntersecting;
    if (visible) schedule(600); else clearTimeout(timer);
  }).observe(heroEl);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) clearTimeout(timer); else schedule(600);
  });
  resetGame();
  setPlaying(playing);

  /* ---------------- project filter + spotlight ---------------- */
  var chips = $$('.filters .chip');
  var filterables = $$('.project, .mini');
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      var f = c.dataset.filter;
      chips.forEach(function (x) { x.classList.toggle('is-on', x === c); x.setAttribute('aria-pressed', String(x === c)); });
      filterables.forEach(function (el) {
        var tags = (el.dataset.tags || '').split(' ');
        el.classList.toggle('is-dim', f !== 'all' && tags.indexOf(f) === -1);
      });
    });
  });
  $$('.project').forEach(function (p) {
    p.addEventListener('pointermove', function (e) {
      var r = p.getBoundingClientRect();
      p.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      p.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------------- voice waveform ---------------- */
  $$('.wave').forEach(function (w) {
    var html = '';
    for (var i = 0; i < 38; i++) {
      var h = 18 + Math.round(Math.abs(Math.sin(i * 0.55)) * 70 + Math.random() * 12);
      html += '<i style="--h:' + h + '%;--d:' + (Math.random() * 1.1).toFixed(2) + '"></i>';
    }
    w.innerHTML = html;
  });

  /* ---------------- agri greeting ---------------- */
  var greetings = [['नमस्ते', 'Hindi'], ['ਸਤ ਸ੍ਰੀ ਅਕਾਲ', 'Punjabi'], ['नमस्कार', 'Marathi'], ['Hello', 'English']];
  var hello = $('#hello'), helloLang = $('#helloLang'), gi = 0;
  if (!reduced) {
    setInterval(function () {
      hello.classList.add('out');
      setTimeout(function () {
        gi = (gi + 1) % greetings.length;
        hello.textContent = greetings[gi][0];
        helloLang.textContent = greetings[gi][1];
        hello.classList.remove('out');
      }, 400);
    }, 2300);
  }

  /* ---------------- crowd detection viz ---------------- */
  (function () {
    var field = $('#cvField'), countEl = $('#cvCount'), riskEl = $('#cvRisk');
    if (!field) return;
    var people = [];
    var N = 18;
    for (var i = 0; i < N; i++) {
      var p = document.createElement('div');
      p.className = 'person';
      p.style.left = (8 + Math.random() * 84) + '%';
      p.style.top = (14 + Math.random() * 74) + '%';
      p.innerHTML = '<span class="box" data-conf="person ' + (0.62 + Math.random() * 0.35).toFixed(2) + '"></span>';
      field.appendChild(p);
      people.push(p);
    }
    var seen = 0, cvTimer = null;
    function tick() {
      if (seen < N) { people[seen].classList.add('seen'); seen++; }
      else {
        people.forEach(function (p) { p.classList.remove('seen'); });
        seen = 0;
      }
      people.forEach(function (p) {
        if (Math.random() < 0.35) {
          p.style.left = (8 + Math.random() * 84) + '%';
          p.style.top = (14 + Math.random() * 74) + '%';
        }
      });
      countEl.textContent = seen;
      riskEl.textContent = seen > 13 ? 'high' : seen > 7 ? 'medium' : 'low';
      riskEl.className = 'risk' + (seen > 13 ? ' high' : seen > 7 ? ' mid' : '');
    }
    new IntersectionObserver(function (e) {
      clearInterval(cvTimer);
      if (e[0].isIntersecting) cvTimer = setInterval(tick, reduced ? 2000 : 700);
    }).observe(field);
  })();

  /* ---------------- research counters ---------------- */
  var countIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      countIO.unobserve(en.target);
      var el = en.target, to = parseFloat(el.dataset.count), dec = parseInt(el.dataset.dec || '0', 10);
      if (reduced) return;
      var t0 = performance.now(), dur = 1400;
      (function frame(t) {
        var k = Math.min(1, (t - t0) / dur);
        var e = 1 - Math.pow(1 - k, 3);
        el.textContent = (to * e).toFixed(dec);
        if (k < 1) requestAnimationFrame(frame);
      })(t0);
      setTimeout(function () { el.textContent = to.toFixed(dec); }, dur + 200);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach(function (el) { countIO.observe(el); });

  /* ---------------- skills board ---------------- */
  var SKILLS = {
    lang: ['Python', 'C++', 'SQL', 'TypeScript', 'JavaScript', 'HTML & CSS', 'DSA'],
    genai: ['Generative AI', 'RAG', 'Agentic AI', 'LangChain', 'LlamaIndex', 'FAISS', 'ChromaDB', 'BM25', 'BGE Reranker',
      'Groq', 'Gemini Live API', 'Whisper', 'NLLB-200', 'RAGAS', 'Tool Calling', 'Guardrails', 'Multilingual TTS'],
    ml: ['Artificial Intelligence', 'Machine Learning', 'Scikit-learn', 'Pandas', 'Gradient Boosting', 'Explainable AI',
      'Survival Analysis', 'Anomaly Detection', 'Topic Modelling', 'Forecasting', 'Probability & Stats', 'YOLOv8', 'OpenCV',
      'Ultralytics', 'Deep Learning'],
    data: ['PySpark', 'Microsoft Fabric', 'Delta Lake', 'Medallion Lakehouse', 'ETL Pipelines', 'Star Schema', 'Data Profiling',
      'PostgreSQL', 'DBMS', 'Tableau', 'Data Visualization', 'Excel'],
    build: ['FastAPI', 'React.js', 'Vite', 'Streamlit', 'Gradio', 'Flask', 'Docker', 'WebSockets', 'Render', 'Vercel',
      'Jenkins CI/CD', 'GitHub', 'Web Development']
  };
  var PIECE = { lang: '♟︎', genai: '♛', ml: '♝', data: '♜', build: '♞' };
  var ORDER = ['genai', 'ml', 'data', 'build', 'lang'];
  var skillBoard = $('#skillBoard');
  var items = [];
  // interleave groups so the board reads as a mixed position, not a sorted list
  var pools = ORDER.map(function (g) { return SKILLS[g].slice(); });
  while (pools.some(function (p) { return p.length; })) {
    pools.forEach(function (p, gi) { if (p.length) items.push([ORDER[gi], p.shift()]); });
  }
  skillBoard.innerHTML = items.map(function (it) {
    return '<div class="skill" data-group="' + it[0] + '"><span class="g" aria-hidden="true">' + PIECE[it[0]] + '</span>' + it[1] + '</div>';
  }).join('');
  var skillEls = $$('.skill', skillBoard);
  function paintChecker() {
    var cols = getComputedStyle(skillBoard).gridTemplateColumns.split(' ').length;
    skillEls.forEach(function (el, i) {
      var r = Math.floor(i / cols), c = i % cols;
      el.classList.toggle('dark', (r + c) % 2 === 1);
    });
  }
  paintChecker();
  window.addEventListener('resize', paintChecker);
  var pieceChips = $$('.piece-chip');
  pieceChips.forEach(function (c) {
    c.addEventListener('click', function () {
      var g = c.dataset.group;
      pieceChips.forEach(function (x) { x.classList.toggle('is-on', x === c); x.setAttribute('aria-pressed', String(x === c)); });
      skillEls.forEach(function (el, i) {
        var hit = g !== 'all' && el.dataset.group === g;
        el.style.transitionDelay = hit && !reduced ? (i * 8) + 'ms' : '0ms';
        el.classList.toggle('is-lit', hit);
        el.classList.toggle('is-off', g !== 'all' && !hit);
      });
    });
  });

  /* ---------------- endgame puzzle ---------------- */
  (function () {
    var el = $('#puzzleBoard');
    var msg = $('#puzzleMsg');
    var hintBtn = $('#hintBtn');
    var PUZZLE = '6k1/pp3ppp/8/8/4b3/2N5/PP3PPP/3R2K1';
    var board = new MiniChess.Board(el, { interactive: true });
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
        say('Rd8# — checkmate. Now it’s my move: let’s talk →', 'win');
        return;
      }
      say('Not quite. Black’s king is boxed in by its own pawns — look at the back rank.', 'no');
    });

    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') reset();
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

  /* ---------------- misc ---------------- */
  var y = $('#year');
  if (y) y.textContent = new Date().getFullYear();
})();
