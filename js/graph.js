/* Skills knowledge graph — projects wired to the tools they were built with. */
(function () {
  'use strict';

  var canvas = document.getElementById('graph');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var tip = document.getElementById('graphTip');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var COLORS = { genai: '#ff5b2e', ml: '#7b8cff', data: '#2fe0b0', build: '#ffc145', lang: '#e9e2d4' };
  var HUBS = { genai: 'GenAI & Agents', ml: 'ML & Vision', data: 'Data Engineering', build: 'Build & Ship', lang: 'Languages' };
  var GROUPS = {
    genai: ['RAG', 'Agentic AI', 'LangChain', 'LlamaIndex', 'FAISS', 'ChromaDB', 'BM25', 'BGE Reranker', 'Groq',
      'Gemini Live API', 'Whisper', 'NLLB-200', 'RAGAS', 'Tool Calling', 'Guardrails'],
    ml: ['Scikit-learn', 'Pandas', 'Gradient Boosting', 'Explainable AI', 'Survival Analysis', 'Anomaly Detection',
      'Topic Modelling', 'Forecasting', 'YOLOv8', 'OpenCV', 'Deep Learning'],
    data: ['PySpark', 'Microsoft Fabric', 'Delta Lake', 'Medallion Lakehouse', 'ETL Pipelines', 'PostgreSQL', 'Tableau'],
    build: ['FastAPI', 'React', 'Streamlit', 'Gradio', 'Docker', 'WebSockets', 'Render', 'Vercel', 'Jenkins CI/CD'],
    lang: ['Python', 'SQL', 'TypeScript', 'JavaScript', 'C++']
  };
  var PROJECTS = {
    'Covered': ['TypeScript', 'React', 'Gemini Live API', 'WebSockets', 'BM25', 'Vercel', 'Tool Calling', 'Guardrails'],
    'Furwise': ['Python', 'RAG', 'LlamaIndex', 'ChromaDB', 'BM25', 'BGE Reranker', 'Groq', 'RAGAS', 'FastAPI', 'Streamlit', 'Docker'],
    'Agri AI Agent': ['Python', 'Agentic AI', 'RAG', 'LangChain', 'Groq', 'Whisper', 'FAISS', 'NLLB-200', 'Tool Calling', 'FastAPI', 'Gradio', 'Render'],
    'Crowd Vision': ['Python', 'YOLOv8', 'OpenCV', 'Deep Learning'],
    'Pivot Path': ['Python', 'SQL', 'PySpark', 'Microsoft Fabric', 'Delta Lake', 'Medallion Lakehouse', 'ETL Pipelines', 'Scikit-learn',
      'Pandas', 'Gradient Boosting', 'Explainable AI', 'Survival Analysis', 'Anomaly Detection', 'Topic Modelling', 'Forecasting'],
    'Persistent Systems': ['React', 'JavaScript', 'Jenkins CI/CD'],
    'LinkLogic': ['PostgreSQL', 'SQL', 'FastAPI', 'Render']
  };

  var nodes = [], byId = {}, edges = [];
  function addNode(id, label, type, group) {
    var n = { id: id, label: label, type: type, group: group, x: 0, y: 0, vx: 0, vy: 0, fixed: false, nb: [] };
    n.r = type === 'project' ? 10 : type === 'hub' ? 7 : 4.2;
    n.q = type === 'project' ? 5 : type === 'hub' ? 3.2 : 1;
    nodes.push(n);
    byId[id] = n;
    return n;
  }
  function link(a, b, kind) {
    edges.push({ a: a, b: b, kind: kind, phase: Math.random() });
    a.nb.push(b);
    b.nb.push(a);
  }

  Object.keys(GROUPS).forEach(function (g) {
    var hub = addNode('hub:' + g, HUBS[g], 'hub', g);
    GROUPS[g].forEach(function (s) { link(hub, addNode(s, s, 'skill', g), 'hub'); });
  });
  Object.keys(PROJECTS).forEach(function (p) {
    var pn = addNode('p:' + p, p, 'project', 'project');
    PROJECTS[p].forEach(function (s) { if (byId[s]) link(pn, byId[s], 'proj'); });
  });

  /* ---------- layout ---------- */
  var W = 0, H = 0, dpr = 1;
  function resize() {
    var r = canvas.getBoundingClientRect();
    var oldW = W, oldH = H;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (oldW && oldH) {
      nodes.forEach(function (n) { n.x *= W / oldW; n.y *= H / oldH; });
    }
  }
  function seed() {
    var cx = W / 2, cy = H / 2;
    var gk = Object.keys(GROUPS);
    gk.forEach(function (g, i) {
      var a = i / gk.length * Math.PI * 2 - Math.PI / 2;
      var hub = byId['hub:' + g];
      hub.x = cx + Math.cos(a) * W * 0.36;
      hub.y = cy + Math.sin(a) * H * 0.3;
      GROUPS[g].forEach(function (s) {
        var n = byId[s];
        n.x = hub.x + (Math.random() - 0.5) * 120;
        n.y = hub.y + (Math.random() - 0.5) * 120;
      });
    });
    Object.keys(PROJECTS).forEach(function (p, i, arr) {
      var n = byId['p:' + p];
      var a = i / arr.length * Math.PI * 2;
      n.x = cx + Math.cos(a) * W * 0.12;
      n.y = cy + Math.sin(a) * H * 0.12;
    });
  }

  function step(alpha) {
    var cx = W / 2, cy = H / 2;
    var small = W < 640;
    var rep = small ? 700 : 1500;
    for (var i = 0; i < nodes.length; i++) {
      var a = nodes[i];
      for (var j = i + 1; j < nodes.length; j++) {
        var b = nodes[j];
        var dx = a.x - b.x, dy = a.y - b.y;
        var d2 = dx * dx + dy * dy + 40;
        var f = rep * a.q * b.q / d2 * alpha;
        var d = Math.sqrt(d2);
        dx /= d; dy /= d;
        a.vx += dx * f / a.q; a.vy += dy * f / a.q;
        b.vx -= dx * f / b.q; b.vy -= dy * f / b.q;
      }
    }
    for (var k = 0; k < edges.length; k++) {
      var e = edges[k];
      var rest = e.kind === 'hub' ? (small ? 52 : 86) : (small ? 100 : 175);
      var s = e.kind === 'hub' ? 0.03 : 0.006;
      var ex = e.b.x - e.a.x, ey = e.b.y - e.a.y;
      var el = Math.sqrt(ex * ex + ey * ey) || 1;
      var ff = (el - rest) * s * alpha;
      ex /= el; ey /= el;
      e.a.vx += ex * ff / e.a.q * 2; e.a.vy += ey * ff / e.a.q * 2;
      e.b.vx -= ex * ff / e.b.q * 2; e.b.vy -= ey * ff / e.b.q * 2;
    }
    var gx = 0.0016 * (H / W) * 1.3, gy = 0.0034;
    for (var m = 0; m < nodes.length; m++) {
      var n = nodes[m];
      n.vx += (cx - n.x) * gx * alpha * n.q;
      n.vy += (cy - n.y) * gy * alpha * n.q;
      if (!reduced) {
        n.vx += (Math.random() - 0.5) * 0.04;
        n.vy += (Math.random() - 0.5) * 0.04;
      }
      if (pointer.inside && !drag && pointer.type !== 'touch') {
        var px = n.x - pointer.x, py = n.y - pointer.y;
        var pd = px * px + py * py;
        if (pd < 9000 && pd > 1) { var pf = 0.6 / Math.sqrt(pd); n.vx += px * pf * 0.6; n.vy += py * pf * 0.6; }
      }
      if (n.fixed) { n.vx = 0; n.vy = 0; continue; }
      n.vx *= 0.82; n.vy *= 0.82;
      var sp = Math.hypot(n.vx, n.vy);
      if (sp > 8) { n.vx *= 8 / sp; n.vy *= 8 / sp; }
      n.x += n.vx; n.y += n.vy;
      var pad = n.type === 'skill' ? 30 : 40;
      var lw = (n.lw || (n.type === 'skill' ? 70 : 110)) + n.r + 10;
      n.x = Math.max(pad, Math.min(W - 12 - lw, n.x));
      n.y = Math.max(pad, Math.min(H - pad, n.y));
    }
  }

  /* ---------- interaction ---------- */
  var pointer = { x: -999, y: -999, inside: false, type: 'mouse' };
  var hover = null, drag = null, pinned = null, activeGroup = null;

  function nodeAt(x, y) {
    var best = null, bd = 1e9;
    nodes.forEach(function (n) {
      var d = Math.hypot(n.x - x, n.y - y);
      var lim = n.r + (n.type === 'skill' ? 12 : 14);
      if (d < lim && d < bd) { bd = d; best = n; }
    });
    return best;
  }
  function local(e) {
    var r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  canvas.addEventListener('pointermove', function (e) {
    var p = local(e);
    pointer.x = p.x; pointer.y = p.y; pointer.inside = true; pointer.type = e.pointerType;
    if (drag) { drag.x = p.x; drag.y = p.y; return; }
    if (e.pointerType === 'touch') return;
    hover = nodeAt(p.x, p.y);
    canvas.dataset.cursor = hover ? (hover.type === 'skill' ? 'Drag' : hover.label.split(' ')[0]) : '';
    if (!hover) canvas.removeAttribute('data-cursor');
    updateTip();
  });
  canvas.addEventListener('pointerleave', function () {
    pointer.inside = false;
    if (!drag) { hover = null; canvas.removeAttribute('data-cursor'); updateTip(); }
  });
  canvas.addEventListener('pointerdown', function (e) {
    var p = local(e);
    var n = nodeAt(p.x, p.y);
    if (e.pointerType === 'touch') {
      pinned = n && pinned !== n ? n : null;
      updateTip();
      return;
    }
    if (n) {
      drag = n; n.fixed = true;
      canvas.setPointerCapture(e.pointerId);
    }
  });
  window.addEventListener('pointerup', function () {
    if (drag) { drag.fixed = false; drag = null; }
  });

  var legendBtns = Array.prototype.slice.call(document.querySelectorAll('#legend button'));
  legendBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      activeGroup = activeGroup === b.dataset.g ? null : b.dataset.g;
      legendBtns.forEach(function (x) {
        x.classList.toggle('is-on', x.dataset.g === activeGroup);
        x.setAttribute('aria-pressed', String(x.dataset.g === activeGroup));
      });
      updateTip();
    });
  });

  function focusNode() { return drag || hover || pinned; }
  function isLit(n) {
    var f = focusNode();
    if (f) return n === f || f.nb.indexOf(n) !== -1;
    if (activeGroup) {
      if (n.group === activeGroup) return true;
      if (n.type === 'project') return n.nb.some(function (s) { return s.group === activeGroup; });
      return false;
    }
    return null;
  }
  function updateTip() {
    var f = focusNode();
    if (f) {
      var list = f.nb.filter(function (n) { return n.type !== 'hub'; }).map(function (n) { return n.label; });
      if (f.type === 'project') tip.textContent = f.label + ' — built with ' + list.join(', ');
      else if (f.type === 'hub') tip.textContent = f.label + ' — ' + f.nb.map(function (n) { return n.label; }).join(', ');
      else tip.textContent = f.label + (list.length ? ' — used in ' + list.join(', ') : ' — in the toolkit');
    } else if (activeGroup) {
      tip.textContent = HUBS[activeGroup] + ' — ' + GROUPS[activeGroup].length + ' skills, highlighted with the projects that use them';
    } else {
      tip.textContent = 'Hover a node to trace it · drag to rearrange';
    }
  }
  updateTip();

  /* ---------- render ---------- */
  function rgba(hex, a) {
    var v = parseInt(hex.slice(1), 16);
    return 'rgba(' + (v >> 16 & 255) + ',' + (v >> 8 & 255) + ',' + (v & 255) + ',' + a + ')';
  }
  var t = 0;
  function draw() {
    ctx.clearRect(0, 0, W, H);
    var anyFocus = !!focusNode() || !!activeGroup;

    // edges
    for (var k = 0; k < edges.length; k++) {
      var e = edges[k];
      var skill = e.b;
      var col = COLORS[skill.group] || '#ffffff';
      var la = isLit(e.a), lb = isLit(e.b);
      var lit = anyFocus && la && lb;
      var alpha = anyFocus ? (lit ? 0.75 : 0.03) : (e.kind === 'hub' ? 0.1 : 0.16);
      ctx.strokeStyle = rgba(col, alpha);
      ctx.lineWidth = lit ? 1.6 : 1;
      if (e.kind === 'hub' && !lit) ctx.setLineDash([3, 5]); else ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(e.a.x, e.a.y);
      ctx.lineTo(e.b.x, e.b.y);
      ctx.stroke();

      // data packets along project edges
      if (e.kind === 'proj' && !reduced && (!anyFocus || lit)) {
        var ph = (t * (lit ? 0.6 : 0.22) + e.phase) % 1;
        var px = e.a.x + (e.b.x - e.a.x) * ph, py = e.a.y + (e.b.y - e.a.y) * ph;
        ctx.fillStyle = rgba(col, lit ? 1 : 0.55);
        ctx.beginPath();
        ctx.arc(px, py, lit ? 2.4 : 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.setLineDash([]);

    // nodes
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var l = isLit(n);
      var dim = anyFocus && !l;
      var c = n.type === 'project' ? '#f4efe6' : COLORS[n.group];
      ctx.globalAlpha = dim ? 0.15 : 1;

      if (n.type === 'project') {
        var pulse = reduced ? 0 : (Math.sin(t * 2 + i) + 1) * 2;
        ctx.fillStyle = rgba('#ff5b2e', l ? 0.35 : 0.16);
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r + 8 + pulse, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f4efe6';
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ff5b2e'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r + 3, 0, Math.PI * 2); ctx.stroke();
      } else if (n.type === 'hub') {
        ctx.strokeStyle = c; ctx.lineWidth = 2;
        ctx.fillStyle = '#09090d';
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.arc(n.x, n.y, 2.5, 0, Math.PI * 2); ctx.fill();
      } else {
        if (l) {
          ctx.fillStyle = rgba(c, 0.25);
          ctx.beginPath(); ctx.arc(n.x, n.y, n.r + 5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
      }

      // labels
      if (n.type === 'project') {
        ctx.font = '700 14px Syne, Manrope, sans-serif';
        ctx.fillStyle = '#f4efe6';
        if (!n.lw) n.lw = ctx.measureText(n.label).width + 4;
        ctx.fillText(n.label, n.x + n.r + 10, n.y + 5);
      } else if (n.type === 'hub') {
        ctx.font = '500 10.5px "JetBrains Mono", monospace';
        ctx.fillStyle = c;
        if (!n.lw) n.lw = ctx.measureText(n.label.toUpperCase()).width;
        ctx.fillText(n.label.toUpperCase(), n.x + n.r + 8, n.y + 4);
      } else {
        ctx.font = (l ? '700 ' : '500 ') + '11.5px Manrope, sans-serif';
        ctx.fillStyle = l ? '#f4efe6' : 'rgba(244,239,230,0.55)';
        if (!n.lw && !l) n.lw = ctx.measureText(n.label).width;
        ctx.fillText(n.label, n.x + n.r + 6, n.y + 4);
      }
      ctx.globalAlpha = 1;
    }
  }

  /* ---------- loop ---------- */
  var visible = false, running = false, last = 0;
  // lay the graph out only once the canvas has a real size
  var seeded = false;
  function ensureLayout() {
    if (!W || !H) resize();
    if (!W || !H) return false;
    var broken = nodes.some(function (n) { return !isFinite(n.x) || !isFinite(n.y); });
    if (!seeded || broken) {
      nodes.forEach(function (n) { n.vx = 0; n.vy = 0; });
      seed();
      for (var w = 0; w < 260; w++) step(1);
      seeded = true;
    }
    return true;
  }
  function loop(now) {
    if (!visible) { running = false; return; }
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    t += dt;
    if (ensureLayout()) {
      step(1);
      draw();
    }
    requestAnimationFrame(loop);
  }
  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(loop);
  }

  resize();
  if (ensureLayout()) draw();

  new IntersectionObserver(function (en) {
    visible = en[0].isIntersecting;
    if (visible) start();
  }, { threshold: 0.05 }).observe(canvas);

  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { resize(); if (ensureLayout()) draw(); }, 120);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (ensureLayout()) draw(); });
})();
