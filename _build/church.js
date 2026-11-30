  function church() {
    const w = 320, h = 200;
    const { c, g } = make(w, h);
    const base = h - 6;          // 194
    const rand = rng(1337);
    const cx = w / 2;

    shadow(g, cx, base, 148, 8);

    // ---- main body -------------------------------------------------
    const bx = 62, bw = 196, bodyTop = 80, bodyBottom = base - 10;
    R(g, bx, bodyTop, bw, bodyBottom - bodyTop, P.cream);
    R(g, bx, bodyTop, bw, 3, '#f8ecca');
    R(g, bx + bw - 14, bodyTop, 14, bodyBottom - bodyTop, 'rgba(120,95,55,0.13)');
    for (let x = bx + 12; x < bx + bw - 16; x += 28) {
      R(g, x, bodyTop + 22, 4, bodyBottom - bodyTop - 36, '#e4d1a4');
      R(g, x, bodyTop + 22, 1, bodyBottom - bodyTop - 36, '#f8ecca');
    }
    // frieze + cornice
    R(g, bx - 8, bodyTop - 6, bw + 16, 8, '#f1e2ba');
    R(g, bx - 8, bodyTop - 6, bw + 16, 2, '#fbf0d2');
    R(g, bx - 6, bodyTop + 2, bw + 12, 2, '#c3ab7c');
    // plinth
    R(g, bx, bodyBottom - 18, bw, 18, '#d9c8a0');
    R(g, bx, bodyBottom - 18, bw, 2, '#e9dbb8');

    // ---- pediment --------------------------------------------------
    for (let i = 0; i < 22; i++) {
      const half = Math.round((22 - i) * 4.8);
      R(g, cx - half, bodyTop - 6 - i, half * 2, 1, i % 3 ? P.cream : '#f8ecc9');
    }
    R(g, cx - 42, bodyTop - 22, 84, 3, '#d9c59a');
    Font.draw(g, 'NAGYTEMPLOM', cx, bodyTop - 20, '#a58a52', 1, { align: 'center' });
    // cross
    R(g, cx - 1, bodyTop - 54, 3, 26, P.gold);
    R(g, cx - 8, bodyTop - 46, 17, 3, P.gold);
    PX(g, cx, bodyTop - 55, P.goldLight);

    // ---- arched windows --------------------------------------------
    function archWindow(wcx, top, ww, wh) {
      R(g, wcx - ww / 2 - 3, top - 2, ww + 6, wh + 4, '#e8d6ab');
      R(g, wcx - ww / 2, top, ww, wh, '#4d5d67');
      R(g, wcx - ww / 2, top, ww, 4, '#6f848e');
      for (let i = 0; i < ww / 2; i++) {
        const half = Math.round(Math.sqrt(Math.max(0, (ww / 2) * (ww / 2) - i * i)));
        R(g, wcx - half, top - 2 - i, half * 2, 1, '#e8d6ab');
        R(g, wcx - half + 2, top - i, half * 2 - 4, 1, '#4d5d67');
      }
      R(g, wcx - ww / 2 + 2, top + 2, 2, wh - 4, '#8fa6b1');
      R(g, wcx + ww / 2 - 4, top + 2, 2, wh - 6, '#5a6c76');
      R(g, wcx - 1, top, 2, wh, '#e0cda4');
      R(g, wcx - ww / 2 - 4, top + wh + 2, ww + 8, 3, '#c2ab7e');
    }
    archWindow(cx, bodyTop + 26, 24, 32);
    archWindow(cx - 52, bodyTop + 32, 14, 22);
    archWindow(cx + 52, bodyTop + 32, 14, 22);

    // ---- door ------------------------------------------------------
    const dw = 40, dtop = base - 46;
    R(g, cx - dw / 2 - 5, dtop - 4, dw + 10, 44, '#e8d7ae');
    for (let i = 0; i < dw / 2; i++) {
      const half = Math.round(Math.sqrt(Math.max(0, (dw / 2) * (dw / 2) - i * i)));
      R(g, cx - half - 5, dtop - 4 - i, half * 2 + 10, 1, '#e8d7ae');
    }
    R(g, cx - dw / 2, dtop, dw, 38, '#4a3320');
    R(g, cx - dw / 2 + 3, dtop + 3, dw - 6, 35, '#6b4a2d');
    R(g, cx - 1, dtop, 2, 38, '#3a2717');
    R(g, cx - 13, dtop + 6, 10, 26, '#5a3d24');
    R(g, cx + 3, dtop + 6, 10, 26, '#5a3d24');
    PX(g, cx - 5, dtop + 21, P.gold); PX(g, cx + 5, dtop + 21, P.gold);
    // steps
    R(g, cx - 34, base - 10, 68, 4, '#cec2a6');
    R(g, cx - 40, base - 6, 80, 4, '#bcb094');
    R(g, cx - 46, base - 2, 92, 4, '#a89c82');

    // ---- twin towers ----------------------------------------------
    function tower(tx) {
      const tw = 56;
      R(g, tx, 46, tw, base - 56, P.cream);
      R(g, tx + 2, 48, tw - 8, base - 62, '#f6e8c2');
      R(g, tx + tw - 8, 48, 6, base - 62, '#d8c297');
      dither(g, tx + 6, 54, tw - 14, base - 70, '#e7d5ab', 0.22, rand);
      R(g, tx + 1, 56, 3, base - 72, '#e0cc9f');
      R(g, tx + tw - 4, 56, 3, base - 72, '#d3bd90');

      // clock
      const ccx = tx + tw / 2, ccy = 62;
      blob(g, ccx, ccy, 10, '#c6ae80');
      blob(g, ccx, ccy, 9, '#f8f2e2');
      R(g, ccx - 1, ccy - 6, 2, 7, '#3a3430');
      R(g, ccx, ccy, 5, 2, '#3a3430');
      PX(g, ccx, ccy, P.goldDark);
      for (let a = 0; a < 12; a += 1) {
        const ang = (a / 12) * Math.PI * 2;
        PX(g, ccx + Math.cos(ang) * 7.5, ccy + Math.sin(ang) * 7.5, '#8a7a5e');
      }
      // belfry openings
      R(g, ccx - 10, 78, 20, 14, '#4c4234');
      R(g, ccx - 8, 80, 16, 10, '#2f2a24');
      R(g, ccx - 1, 80, 2, 10, '#4c4234');
      // cornice
      R(g, tx - 4, 94, tw + 8, 5, '#f1e2ba');
      R(g, tx - 4, 94, tw + 8, 2, '#fbf0d2');
      R(g, tx - 3, 99, tw + 6, 2, '#bda578');
      // slit windows on the shaft
      R(g, ccx - 2, 108, 4, 12, '#b9a378');
      R(g, ccx - 1, 110, 2, 8, '#5a5044');
      R(g, ccx - 2, 126, 4, 12, '#b9a378');
      R(g, ccx - 1, 128, 2, 8, '#5a5044');

      // baroque dome
      R(g, tx - 4, 42, tw + 8, 5, '#3e4540');
      R(g, tx + 4, 36, tw - 8, 7, '#4a524c');
      for (let i = 0; i < 20; i++) {
        const t = (i + 0.5) / 20;
        const half = Math.round(7 + 14 * Math.sin(Math.PI * t));
        R(g, ccx - half, 34 - i, half * 2, 1, i < 4 ? '#3b423d' : '#222725');
      }
      R(g, ccx - 10, 22, 4, 12, 'rgba(150,165,155,0.30)');
      R(g, ccx - 8, 30, 3, 5, 'rgba(150,165,155,0.18)');
      // lantern + spire
      R(g, ccx - 5, 10, 10, 5, '#3b423d');
      for (let i = 0; i < 8; i++) {
        const hw = Math.max(1, 4 - Math.floor(i / 3));
        R(g, ccx - hw, 10 - i, hw * 2, 1, '#2c322f');
      }
      R(g, ccx - 1, 0, 2, 5, P.gold);
      R(g, ccx - 4, 2, 8, 2, P.gold);
      PX(g, ccx, 0, P.goldLight);
      // base shadow
      R(g, tx - 2, base - 12, tw + 4, 4, 'rgba(90,72,48,0.28)');
    }
    tower(2);
    tower(w - 58);

    // base band
    R(g, 0, base - 8, w, 6, '#c9b88f');
    R(g, 0, base - 2, w, 3, '#a89a7d');
    R(g, 0, base - 1, w, 1, '#5c5040');
    return { c, ax: cx, ay: base };
  }

