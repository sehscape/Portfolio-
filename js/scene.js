/* ============================================================
   Hero scene — a 3D chessboard that replays the Opera Game.
   Squares ripple under the cursor; clicks send shockwaves.
   ============================================================ */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const canvas = document.getElementById('scene');
const hero = document.getElementById('top');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

if (!canvas || !hasWebGL()) {
  document.documentElement.classList.add('no-webgl');
  emit('scene:ready');
} else {
  try { init(); } catch (err) {
    console.warn('Scene disabled:', err);
    document.documentElement.classList.add('no-webgl');
    emit('scene:ready');
  }
}

function init() {
  const ACCENT = 0xff5b2e;
  const FILES = 'abcdefgh';
  const NAMES = { k: 'King', q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight', p: 'Pawn' };
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
  const GAME = [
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

  const isMobile = () => window.innerWidth < 820;

  /* ---------- renderer / scene / camera ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile() ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);

  /* ---------- lights ---------- */
  scene.add(new THREE.HemisphereLight(0xfff1e0, 0x08080f, 0.7));

  const key = new THREE.DirectionalLight(0xfff0dc, 3.2);
  key.position.set(-6, 13, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(isMobile() ? 1024 : 2048, isMobile() ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  scene.add(key);

  const rim = new THREE.SpotLight(ACCENT, 420, 40, 0.65, 0.7, 1.6);
  rim.position.set(5, 7, -10);
  scene.add(rim, rim.target);

  const cool = new THREE.PointLight(0x6d83ff, 90, 40, 1.7);
  cool.position.set(8, 4, 7);
  scene.add(cool);

  const fill = new THREE.DirectionalLight(0xfff6ea, 1.1);
  fill.position.set(2, 5, 14);
  scene.add(fill);

  const flash = new THREE.PointLight(ACCENT, 0, 7, 1.6);
  scene.add(flash);

  /* ---------- world + board ---------- */
  const world = new THREE.Group();
  scene.add(world);
  const board = new THREE.Group();
  world.add(board);

  const H = 0.26;
  const sqGeo = new RoundedBoxGeometry(0.95, H, 0.95, 2, 0.055);
  const lightMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9d0bd, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3,
    emissive: ACCENT, emissiveIntensity: 0
  });
  const darkMat = new THREE.MeshPhysicalMaterial({
    color: 0x24222a, roughness: 0.3, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12,
    emissive: ACCENT, emissiveIntensity: 0
  });

  const squares = [];
  for (let r = 1; r <= 8; r++) {
    for (let f = 0; f < 8; f++) {
      const dark = (f + r) % 2 === 1;
      const m = new THREE.Mesh(sqGeo, (dark ? darkMat : lightMat).clone());
      const x = f - 3.5, z = 4.5 - r;
      m.position.set(x, 0, z);
      m.receiveShadow = true;
      m.castShadow = true;
      board.add(m);
      squares.push({ m, x, z, dark });
    }
  }

  const boardFrame = new THREE.Mesh(
    new RoundedBoxGeometry(9.0, 0.36, 9.0, 3, 0.14),
    new THREE.MeshPhysicalMaterial({ color: 0x0c0b10, roughness: 0.22, metalness: 0.7, clearcoat: 1, clearcoatRoughness: 0.08 })
  );
  boardFrame.position.y = -0.22;
  boardFrame.receiveShadow = true;
  board.add(boardFrame);

  // engraved coordinates on the frame
  (function coords() {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(255, 220, 200, 0.55)';
    g.font = '600 26px "JetBrains Mono", monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const toPx = v => (v + 4.5) / 9 * 1024;
    for (let i = 0; i < 8; i++) {
      g.fillText(FILES[i], toPx(i - 3.5), toPx(4.25));
      g.fillText(String(8 - i), toPx(-4.25), toPx(i - 3.5));
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 9),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -0.035;
    board.add(plane);
  })();

  // soft glow under the board
  (function aura() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    grd.addColorStop(0, 'rgba(255,91,46,0.55)');
    grd.addColorStop(0.45, 'rgba(255,91,46,0.16)');
    grd.addColorStop(1, 'rgba(255,91,46,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 20),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -0.45;
    world.add(plane);
  })();

  // floating dust
  const dust = (function () {
    const N = isMobile() ? 140 : 320;
    const pos = new Float32Array(N * 3);
    const spd = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 20;
      pos[i * 3 + 1] = Math.random() * 8 - 1;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 20;
      spd[i] = 0.1 + Math.random() * 0.35;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    const mat = new THREE.PointsMaterial({
      size: 0.07, map: new THREE.CanvasTexture(c), color: 0xffb595,
      transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const pts = new THREE.Points(geo, mat);
    world.add(pts);
    return { geo, pos, spd, N };
  })();

  /* ---------- pieces ---------- */
  const V = p => new THREE.Vector2(p[0], p[1]);
  const arc = (cy, r, a0, a1, n) => {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n;
      out.push([Math.max(0, Math.cos(a) * r), cy + Math.sin(a) * r]);
    }
    return out;
  };
  const lathe = pts => new THREE.LatheGeometry(pts.map(V), 40);
  const BASE = [[0, 0], [0.4, 0], [0.41, 0.035], [0.4, 0.075], [0.35, 0.095], [0.34, 0.135], [0.3, 0.155]];

  const GEO = {
    p: lathe(BASE.concat([[0.22, 0.19], [0.15, 0.26], [0.115, 0.4], [0.185, 0.44], [0.185, 0.47], [0.11, 0.5]],
      arc(0.62, 0.14, -Math.PI * 0.38, Math.PI / 2, 14))),
    r: lathe(BASE.concat([[0.27, 0.19], [0.22, 0.26], [0.2, 0.62], [0.25, 0.66], [0.27, 0.7], [0.27, 0.84], [0.19, 0.84], [0.19, 0.79], [0, 0.79]])),
    b: lathe(BASE.concat([[0.25, 0.19], [0.17, 0.27], [0.12, 0.56], [0.2, 0.6], [0.2, 0.635], [0.11, 0.665],
      [0.15, 0.72], [0.175, 0.8], [0.155, 0.89], [0.1, 0.97], [0.04, 1.02]], arc(1.075, 0.05, -Math.PI / 2, Math.PI / 2, 8))),
    q: lathe(BASE.concat([[0.28, 0.19], [0.19, 0.28], [0.13, 0.72], [0.215, 0.77], [0.215, 0.8], [0.14, 0.83],
      [0.18, 0.94], [0.245, 1.04], [0.18, 1.06], [0.1, 1.08]], arc(1.14, 0.065, -Math.PI / 3, Math.PI / 2, 8))),
    k: lathe(BASE.concat([[0.29, 0.19], [0.2, 0.28], [0.14, 0.78], [0.225, 0.83], [0.225, 0.86], [0.15, 0.89],
      [0.2, 1.0], [0.225, 1.08], [0.13, 1.12], [0, 1.135]])),
    nBase: lathe(BASE.concat([[0.25, 0.19], [0.23, 0.25], [0, 0.27]])),
    merlon: new THREE.BoxGeometry(0.11, 0.1, 0.09),
    ball: new THREE.SphereGeometry(0.038, 12, 10),
    crossV: new THREE.BoxGeometry(0.065, 0.26, 0.065),
    crossH: new THREE.BoxGeometry(0.19, 0.065, 0.065),
    knight: (function () {
      const s = new THREE.Shape();
      const pts = [[0.2, 0.24], [0.17, 0.37], [0.12, 0.47], [0.25, 0.56], [0.33, 0.63], [0.33, 0.71], [0.26, 0.76],
        [0.12, 0.86], [0.06, 0.99], [0, 0.92], [-0.07, 0.98], [-0.14, 0.87], [-0.24, 0.68], [-0.26, 0.47], [-0.23, 0.3], [-0.21, 0.24]];
      s.moveTo(-0.21, 0.24);
      s.splineThru(pts.map(V));
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: 0.17, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.035, bevelSegments: 4, curveSegments: 28
      });
      geo.translate(0, 0, -0.085);
      return geo;
    })()
  };

  const whiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbf6ec, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15,
    sheen: 0.5, sheenColor: new THREE.Color(0xffffff), emissive: ACCENT, emissiveIntensity: 0
  });
  const blackMat = new THREE.MeshPhysicalMaterial({
    color: 0x16151b, roughness: 0.2, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08,
    emissive: ACCENT, emissiveIntensity: 0
  });

  function buildPiece(type, color) {
    const mat = (color === 'w' ? whiteMat : blackMat).clone();
    const g = new THREE.Group();
    const add = (geo, x = 0, y = 0, z = 0, ry = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.y = ry;
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      return m;
    };
    if (type === 'n') {
      add(GEO.nBase);
      const head = add(GEO.knight);
      head.rotation.y = color === 'w' ? -Math.PI / 2 : Math.PI / 2;
    } else {
      add(GEO[type]);
    }
    if (type === 'r') {
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        add(GEO.merlon, Math.cos(a) * 0.225, 0.885, Math.sin(a) * 0.225, -a);
      }
    }
    if (type === 'q') {
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        add(GEO.ball, Math.cos(a) * 0.235, 1.06, Math.sin(a) * 0.235);
      }
    }
    if (type === 'k') {
      add(GEO.crossV, 0, 1.25, 0);
      add(GEO.crossH, 0, 1.27, 0);
    }
    return { g, mat, type, color, x: 0, z: 0, ay: 0, scale: 1, tilt: 0, fallen: 0 };
  }

  const sqXZ = sq => [FILES.indexOf(sq[0]) - 3.5, 4.5 - parseInt(sq[1], 10)];
  let pieceAt = {};
  const live = new Set();

  function place(sq, color, type) {
    const p = buildPiece(type, color);
    [p.x, p.z] = sqXZ(sq);
    board.add(p.g);
    pieceAt[sq] = p;
    live.add(p);
    return p;
  }
  function removePiece(p) {
    board.remove(p.g);
    p.mat.dispose();
    live.delete(p);
  }

  /* ---------- tweens ---------- */
  const tweens = [];
  const tween = (dur, fn, done, delay = 0) => tweens.push({ t: -delay, dur, fn, done });
  const ease = {
    io: k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    out: k => 1 - Math.pow(1 - k, 3),
    in: k => k * k * k,
    back: k => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
    bounce: k => {
      const n = 7.5625, d = 2.75;
      if (k < 1 / d) return n * k * k;
      if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75;
      if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375;
      return n * (k -= 2.625 / d) * k + 0.984375;
    }
  };

  /* ---------- ripples ---------- */
  const hover = { x: 0, z: 0, tx: 0, tz: 0, s: 0, ts: 0 };
  const waves = [];
  let time = 0;

  function lift(x, z) {
    let y = reduced ? 0 : Math.sin(time * 1.1 + x * 0.55 + z * 0.35) * 0.03;
    let glow = 0;
    if (hover.s > 0.001) {
      const dx = x - hover.x, dz = z - hover.z;
      const b = Math.exp(-(dx * dx + dz * dz) / 1.5) * hover.s;
      y += b * 0.42;
      glow += b;
    }
    for (let i = 0; i < waves.length; i++) {
      const w = waves[i];
      const d = Math.hypot(x - w.x, z - w.z);
      const ring = Math.exp(-Math.pow(d - w.age * 6, 2) * 1.8) * w.amp * Math.max(0, 1 - w.age / 1.5);
      y += ring * 0.5;
      glow += ring;
    }
    return [y, glow];
  }
  const shock = (x, z, amp) => { if (!reduced) waves.push({ x, z, age: 0, amp }); };

  /* ---------- game ---------- */
  function setup(animated) {
    pieceAt = {};
    const rows = START.split('/');
    let i = 0;
    rows.forEach((row, ri) => {
      let f = 0;
      for (const ch of row) {
        if (/\d/.test(ch)) { f += +ch; continue; }
        const p = place(FILES[f] + (8 - ri), ch === ch.toUpperCase() ? 'w' : 'b', ch.toLowerCase());
        if (animated) {
          p.scale = 0;
          p.ay = 3;
          const delay = (ri < 2 ? ri : 7 - ri) * 0.08 + f * 0.035 + (ri > 3 ? 0.15 : 0);
          tween(0.8, k => { p.scale = Math.min(1, ease.back(Math.min(1, k * 1.6))); p.ay = (1 - ease.bounce(k)) * 3; }, null, delay);
        }
        f++; i++;
      }
    });
  }

  function movePiece(from, to) {
    const p = pieceAt[from];
    if (!p) return;
    const victim = pieceAt[to];
    delete pieceAt[from];
    pieceAt[to] = p;
    if (victim && victim !== p) capture(victim, p);
    const x0 = p.x, z0 = p.z;
    const [x1, z1] = sqXZ(to);
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const h = p.type === 'n' ? 1.35 : 0.3 + dist * 0.09;
    const dir = Math.sign(x1 - x0) || Math.sign(z0 - z1) * 0.5;
    tween(0.85, k => {
      const e = ease.io(k);
      p.x = x0 + (x1 - x0) * e;
      p.z = z0 + (z1 - z0) * e;
      p.ay = Math.sin(Math.PI * e) * h;
      p.tilt = -Math.sin(Math.PI * e) * 0.22 * dir;
      p.mat.emissiveIntensity = Math.sin(Math.PI * k) * 0.85;
    }, () => {
      p.ay = 0; p.tilt = 0; p.mat.emissiveIntensity = 0;
      shock(x1, z1, 0.55);
    });
  }

  function capture(v, attacker) {
    const sx = v.x, sz = v.z;
    const out = v.color === 'w' ? 1 : -1;
    tween(1.0, k => {
      const e = ease.out(k);
      v.ay = Math.sin(e * Math.PI * 0.85) * 2.4 + e * 0.6;
      v.x = sx + e * 2.2 * (sx >= 0 ? 1 : -1);
      v.z = sz + e * 1.2 * out;
      v.g.rotation.y = e * 7;
      v.scale = 1 - ease.in(k);
      v.mat.emissiveIntensity = 1.4 * (1 - k);
    }, () => removePiece(v), 0.5);
  }

  function mate() {
    const kp = Object.values(pieceAt).find(p => p.type === 'k' && p.color === 'b');
    if (!kp) return;
    tween(1.2, k => { const e = ease.bounce(k); kp.fallen = e * 1.42; kp.ay = e * 0.2; }, null, 0.75);
    tween(1.6, k => {
      flash.position.set(kp.x, 1.2, kp.z);
      flash.intensity = Math.sin(Math.PI * Math.min(1, k * 1.3)) * 40;
      kp.mat.emissiveIntensity = Math.sin(Math.PI * k) * 1.2;
    }, () => { flash.intensity = 0; }, 0.7);
    setTimeoutGame(() => shock(kp.x, kp.z, 1.1), 0.85);
  }

  // game-time timers (they only run while the hero is visible)
  const timers = [];
  const setTimeoutGame = (fn, sec) => timers.push({ at: time + sec, fn });

  let ply = 0;
  let nextAt = 1.6;
  let phase = 'play';

  function stepGame() {
    if (phase === 'play') {
      const mv = GAME[ply];
      mv[1].forEach(m => movePiece(m[0], m[1]));
      ply++;
      emit('scene:move', { san: mv[0], ply, total: GAME.length, num: Math.ceil(ply / 2), white: ply % 2 === 1 });
      if (mv[0].endsWith('#')) {
        mate();
        phase = 'end';
        nextAt = time + 5;
      } else {
        nextAt = time + 1.25;
      }
    } else if (phase === 'end') {
      const all = Array.from(live);
      all.forEach((p, i) => tween(0.5, k => { p.scale = 1 - ease.in(k); p.ay = k * 0.8; }, () => removePiece(p), i * 0.012));
      phase = 'reset';
      nextAt = time + 0.9;
    } else if (phase === 'reset') {
      setup(true);
      ply = 0;
      emit('scene:move', { san: '', ply: 0, total: GAME.length });
      phase = 'play';
      nextAt = time + 2.2;
    }
  }

  setup(false);

  /* ---------- pointer ---------- */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.13);
  const hit = new THREE.Vector3();
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let hoveredSq = null;
  let inside = false;

  function pointerToBoard(e) {
    const r = canvas.getBoundingClientRect();
    ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    if (!raycaster.ray.intersectPlane(plane, hit)) return null;
    return board.worldToLocal(hit.clone());
  }

  hero.addEventListener('pointermove', e => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    if (e.pointerType === 'touch') return;
    const p = pointerToBoard(e);
    inside = !!p && Math.abs(p.x) < 4.1 && Math.abs(p.z) < 4.1;
    let sq = null;
    if (inside) {
      hover.tx = p.x; hover.tz = p.z; hover.ts = 1;
      const f = Math.round(p.x + 3.5), r = Math.round(4.5 - p.z);
      if (f >= 0 && f < 8 && r >= 1 && r <= 8) sq = FILES[f] + r;
    } else {
      hover.ts = 0;
    }
    if (sq !== hoveredSq) {
      hoveredSq = sq;
      const pc = sq && pieceAt[sq];
      emit('scene:hover', sq ? { sq, piece: pc ? (pc.color === 'w' ? 'White ' : 'Black ') + NAMES[pc.type] : '' } : null);
    }
  });
  hero.addEventListener('pointerleave', () => {
    hover.ts = 0; inside = false;
    if (hoveredSq) { hoveredSq = null; emit('scene:hover', null); }
  });
  hero.addEventListener('pointerdown', e => {
    if (e.target.closest('a, button')) return;
    const p = pointerToBoard(e);
    if (p && Math.abs(p.x) < 4.3 && Math.abs(p.z) < 4.3) {
      shock(p.x, p.z, 1);
      emit('scene:click');
    }
  });

  /* ---------- sizing ---------- */
  let W = 0, Hh = 0;
  function resize() {
    W = canvas.clientWidth;
    Hh = canvas.clientHeight;
    if (!W || !Hh) return;
    renderer.setSize(W, Hh, false);
    camera.aspect = W / Hh;
    if (isMobile()) camera.setViewOffset(W, Hh, 0, -Hh * 0.29, W, Hh);
    else camera.setViewOffset(W, Hh, -W * 0.25, -Hh * 0.04, W, Hh);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---------- visibility ---------- */
  let visible = true;
  new IntersectionObserver(en => { visible = en[0].isIntersecting; }, { threshold: 0 }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) last = performance.now(); });

  /* ---------- loop ---------- */
  let last = performance.now();
  let clock = 0;
  let firstFrame = true;
  let paused = false;
  window.addEventListener('scene:toggle', () => { paused = !paused; emit('scene:paused', paused); });

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!visible && !firstFrame) return;

    clock += dt;
    if (!paused && !reduced) {
      time += dt;
      for (let i = tweens.length - 1; i >= 0; i--) {
        const tw = tweens[i];
        tw.t += dt;
        if (tw.t < 0) continue;
        const k = Math.min(1, tw.t / tw.dur);
        tw.fn(k);
        if (k >= 1) { tweens.splice(i, 1); if (tw.done) tw.done(); }
      }
      for (let i = timers.length - 1; i >= 0; i--) {
        if (time >= timers[i].at) { const t = timers[i]; timers.splice(i, 1); t.fn(); }
      }
      if (time >= nextAt) stepGame();
    }
    for (let i = waves.length - 1; i >= 0; i--) {
      waves[i].age += dt;
      if (waves[i].age > 1.6) waves.splice(i, 1);
    }

    // smooth pointer
    hover.x += (hover.tx - hover.x) * 0.16;
    hover.z += (hover.tz - hover.z) * 0.16;
    hover.s += (hover.ts - hover.s) * 0.08;
    mouse.sx += (mouse.x - mouse.sx) * 0.05;
    mouse.sy += (mouse.y - mouse.sy) * 0.05;

    // board surface
    for (let i = 0; i < squares.length; i++) {
      const s = squares[i];
      const [y, g] = lift(s.x, s.z);
      s.m.position.y = y;
      s.m.material.emissiveIntensity = Math.min(1.6, g * (s.dark ? 1.6 : 0.9));
    }
    live.forEach(p => {
      const [y] = lift(p.x, p.z);
      p.g.position.set(p.x, y + H / 2 - 0.005 + p.ay, p.z);
      p.g.scale.setScalar(Math.max(0.0001, p.scale));
      p.g.rotation.z = p.tilt + p.fallen;
    });

    // dust
    if (!reduced) {
      const a = dust.pos;
      for (let i = 0; i < dust.N; i++) {
        a[i * 3 + 1] += dust.spd[i] * dt * 0.5;
        if (a[i * 3 + 1] > 7) a[i * 3 + 1] = -1;
      }
      dust.geo.attributes.position.needsUpdate = true;
    }

    // camera: idle orbit + pointer parallax + scroll
    const rect = hero.getBoundingClientRect();
    const sp = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
    const fov = camera.fov * Math.PI / 180;
    const fit = (isMobile() ? 12.2 : 11.2) / (2 * Math.tan(fov / 2) * Math.max(0.3, camera.aspect));
    const R = Math.max(isMobile() ? 19 : 21, isMobile() ? fit : 0) * (1 - sp * 0.12);
    const theta = (reduced ? 0 : Math.sin(clock * 0.13) * 0.22) + mouse.sx * 0.28 + sp * 0.9;
    const phi = 0.9 - mouse.sy * 0.08 - sp * 0.28;
    camera.position.set(R * Math.sin(phi) * Math.sin(theta), R * Math.cos(phi), R * Math.sin(phi) * Math.cos(theta));
    camera.lookAt(0, 0.3 - sp * 1.2, 0);
    world.rotation.y = reduced ? 0 : Math.sin(clock * 0.21) * 0.03;

    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      emit('scene:ready');
    }
  }
  requestAnimationFrame(frame);
}
