/* ============================================================
   DEBRECEN 8 BIT — pixel font
   Hand-built 5x7 bitmap glyphs, 1px spacing, drawn through
   cached atlases so text is cheap to blit every frame.
   ============================================================ */
(function (global) {
  'use strict';

  // 5 bits per row, 7 rows, hex encoded (14 chars per glyph)
  const G = {
    A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E',
    D: '1E11111111111E', E: '1F10101E10101F', F: '1F10101E101010',
    G: '0E11101711110F', H: '1111111F111111', I: '0E04040404 040E'.replace(/ /g, ''),
    J: '0702020202120C', K: '11121418141211', L: '1010101010101F',
    M: '111B1515111111', N: '11191513111111', O: '0E11111111110E',
    P: '1E11111E101010', Q: '0E11111115120D', R: '1E11111E141211',
    S: '0F10100E01011E', T: '1F040404040404', U: '1111111111110E',
    V: '11111111110A04', W: '11111115151B11', X: '11110A040A1111',
    Y: '11110A04040404', Z: '1F01020408101F',

    0: '0E11131519110E', 1: '040C040404040E', 2: '0E11010204081F',
    3: '1F02040201110E', 4: '02060A121F0202', 5: '1F101E0101110E',
    6: '0608101E11110E', 7: '1F010204080808', 8: '0E11110E11110E',
    9: '0E11110F01020C',

    ' ': '00000000000000', '.': '00000000000C0C', ',': '000000000C0408',
    ':': '000C0C000C0C00', '!': '04040404040004', '?': '0E110102040004',
    '-': '0000001F000000', '+': '0004041F040400', '/': '01020204080810',
    "'": '04040000000000', '(': '02040808080402', ')': '08040202020408',
    '%': '191A0204080B13', '#': '0A0A1F0A1F0A0A', '*': '0004150E150400',
    '&': '0C12140815120D', '"': '0A0A0000000000', '=': '00001F001F0000',
    '<': '02040810080402', '>': '08040201020408',
    '[': '0E08080808080E', ']': '0E02020202020E', '_': '0000000000001F',
    '^': '040E1504040404', '|': '04040404040404', '@': '0E11171D15110E',
    '~': '00000C03180000'
  };

  const ORDER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .,:!?-+/' +
    "'()%#*&\"=<>[]_^|@~";
  const COL = 6, ROW = 8, GLYPH_W = 5, GLYPH_H = 7;
  const atlases = new Map();

  function atlasFor(color) {
    let a = atlases.get(color);
    if (a) return a;
    const cols = 16;
    const c = document.createElement('canvas');
    c.width = cols * COL;
    c.height = Math.ceil(ORDER.length / cols) * ROW;
    const g = c.getContext('2d');
    g.fillStyle = color;
    for (let i = 0; i < ORDER.length; i++) {
      const hex = G[ORDER[i]] || G['?'];
      const cx = (i % cols) * COL;
      const cy = Math.floor(i / cols) * ROW;
      for (let r = 0; r < GLYPH_H; r++) {
        const bits = parseInt(hex.substr(r * 2, 2), 16);
        if (!bits) continue;
        for (let b = 0; b < GLYPH_W; b++) {
          if (bits & (1 << (GLYPH_W - 1 - b))) g.fillRect(cx + b, cy + r, 1, 1);
        }
      }
    }
    atlases.set(color, c);
    return c;
  }

  function clean(text) {
    return String(text)
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Hungarian accents -> base letters (8-bit charset)
      .replace(/[’‘]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[–—]/g, '-')
      .replace(/[^\x20-\x7E]/g, '');
  }

  function width(text, scale) {
    scale = scale || 1;
    const t = clean(text);
    return t.length ? (t.length * COL - 1) * scale : 0;
  }

  function draw(g, text, x, y, color, scale, opts) {
    scale = scale || 1;
    opts = opts || {};
    const t = clean(text);
    const total = t.length ? (t.length * COL - 1) * scale : 0;
    let dx = Math.round(x);
    if (opts.align === 'center') dx = Math.round(x - total / 2);
    else if (opts.align === 'right') dx = Math.round(x - total);
    const dy = Math.round(y);
    const atlas = atlasFor(color || '#ffffff');

    if (opts.shadow) {
      const shadowAtlas = atlasFor(opts.shadow);
      const off = Math.max(1, Math.round(scale));
      for (let i = 0; i < t.length; i++) {
        const idx = ORDER.indexOf(t[i]);
        if (idx < 0) continue;
        g.drawImage(shadowAtlas,
          (idx % 16) * COL, Math.floor(idx / 16) * ROW, GLYPH_W, GLYPH_H,
          dx + off, dy + off, GLYPH_W * scale, GLYPH_H * scale);
        dx += COL * scale;
      }
      dx = Math.round(x);
      if (opts.align === 'center') dx = Math.round(x - total / 2);
      else if (opts.align === 'right') dx = Math.round(x - total);
    }

    for (let i = 0; i < t.length; i++) {
      const idx = ORDER.indexOf(t[i]);
      if (idx < 0) { dx += COL * scale; continue; }
      if (t[i] !== ' ') {
        g.drawImage(atlas,
          (idx % 16) * COL, Math.floor(idx / 16) * ROW, GLYPH_W, GLYPH_H,
          dx, dy, GLYPH_W * scale, GLYPH_H * scale);
      }
      dx += COL * scale;
    }
    return total;
  }

  // Greedy word wrap. `maxChars` is in characters at the given scale.
  function wrap(text, maxChars) {
    const words = clean(text).split(/\s+/);
    const lines = [];
    let line = '';
    for (const w of words) {
      if (!line.length) { line = w; continue; }
      if ((line + ' ' + w).length <= maxChars) line += ' ' + w;
      else { lines.push(line); line = w; }
    }
    if (line.length) lines.push(line);
    return lines;
  }

  global.Font = { draw, width, wrap, clean, ORDER };
})(window);
