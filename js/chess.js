/* Tiny chessboard renderer — just enough to replay a game and run a puzzle. */
(function () {
  'use strict';

  var GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟︎' };
  var FILES = 'abcdefgh';

  function xy(sq) {
    return [FILES.indexOf(sq[0]), 8 - parseInt(sq[1], 10)];
  }

  function Board(el, opts) {
    opts = opts || {};
    this.el = el;
    this.map = {};
    this.marks = [];
    el.classList.add('board');
    if (opts.interactive) el.classList.add('interactive');

    var grid = document.createElement('div');
    grid.className = 'board-grid';
    this.sqEls = {};
    for (var r = 8; r >= 1; r--) {
      for (var f = 0; f < 8; f++) {
        var name = FILES[f] + r;
        var d = document.createElement('div');
        d.className = 'sq ' + ((f + r) % 2 === 1 ? 'light' : 'dark');
        d.dataset.sq = name;
        if (f === 0) d.insertAdjacentHTML('beforeend', '<span class="co r">' + r + '</span>');
        if (r === 1) d.insertAdjacentHTML('beforeend', '<span class="co f">' + FILES[f] + '</span>');
        grid.appendChild(d);
        this.sqEls[name] = d;
      }
    }
    this.pieces = document.createElement('div');
    this.pieces.className = 'pieces';
    this.pieces.setAttribute('aria-hidden', 'true');
    el.appendChild(grid);
    el.appendChild(this.pieces);
  }

  Board.prototype.place = function (sq, color, type) {
    var p = document.createElement('div');
    p.className = 'pc ' + color;
    p.dataset.type = type;
    p.innerHTML = '<span>' + GLYPH[type] + '</span>';
    var c = xy(sq);
    p.style.setProperty('--x', c[0]);
    p.style.setProperty('--y', c[1]);
    this.pieces.appendChild(p);
    this.map[sq] = p;
    return p;
  };

  /* Accepts the piece-placement field of a FEN string. */
  Board.prototype.setPosition = function (fen) {
    this.pieces.innerHTML = '';
    this.map = {};
    this.clearMarks();
    var rows = fen.split(' ')[0].split('/');
    for (var i = 0; i < 8; i++) {
      var f = 0;
      for (var j = 0; j < rows[i].length; j++) {
        var ch = rows[i][j];
        if (/\d/.test(ch)) { f += parseInt(ch, 10); continue; }
        var color = ch === ch.toUpperCase() ? 'w' : 'b';
        this.place(FILES[f] + (8 - i), color, ch.toLowerCase());
        f++;
      }
    }
  };

  Board.prototype.pieceAt = function (sq) {
    var p = this.map[sq];
    if (!p) return null;
    return { color: p.classList.contains('w') ? 'w' : 'b', type: p.dataset.type, el: p };
  };

  Board.prototype.move = function (from, to) {
    var p = this.map[from];
    if (!p) return;
    var victim = this.map[to];
    if (victim && victim !== p) {
      victim.classList.add('gone');
      setTimeout(function () { victim.remove(); }, 400);
    }
    delete this.map[from];
    this.map[to] = p;
    var c = xy(to);
    p.style.setProperty('--x', c[0]);
    p.style.setProperty('--y', c[1]);
  };

  Board.prototype.mark = function (squares, cls) {
    cls = cls || 'hl';
    for (var i = 0; i < squares.length; i++) {
      var s = this.sqEls[squares[i]];
      if (s) { s.classList.add(cls); this.marks.push([s, cls]); }
    }
  };

  Board.prototype.clearMarks = function (cls) {
    this.marks = this.marks.filter(function (m) {
      if (!cls || m[1] === cls) { m[0].classList.remove(m[1]); return false; }
      return true;
    });
  };

  Board.prototype.kingSquare = function (color) {
    for (var sq in this.map) {
      var p = this.map[sq];
      if (p.dataset.type === 'k' && p.classList.contains(color)) return sq;
    }
    return null;
  };

  window.MiniChess = { Board: Board };
})();
