/* ============================================================
   DEBRECEN 8 BIT — interface
   Title, intro slides, dialogue box, HUD, city map, pause menu
   and the bell-ringing finale.
   ============================================================ */
(function () {
  'use strict';

  const G = window.G8;
  const g = G.ctx;
  const VW = G.VW, VH = G.VH;
  const S = G.state;
  const Font = window.Font;
  const Art = window.Art;
  const P = Art.P;

  const UI = {};
  G.UI = UI;

  // ---------------------------------------------------------- helpers
  const blink = (speed) => Math.sin(S.t * (speed || 4)) > -0.15;

  function panel(x, y, w, h, fill, border) {
    g.fillStyle = 'rgba(12,9,17,0.55)';
    g.fillRect(x + 3, y + 3, w, h);
    g.fillStyle = fill || 'rgba(22,17,30,0.94)';
    g.fillRect(x, y, w, h);
    g.fillStyle = border || '#c9b98f';
    g.fillRect(x, y, w, 2);
    g.fillRect(x, y + h - 2, w, 2);
    g.fillRect(x, y, 2, h);
    g.fillRect(x + w - 2, y, 2, h);
    g.fillStyle = 'rgba(255,245,220,0.12)';
    g.fillRect(x + 3, y + 3, w - 6, 1);
  }

  function prompt(x, y, text, color) {
    const w = Font.width(text, 1) + 26;
    g.fillStyle = 'rgba(16,12,22,0.82)';
    g.fillRect(x - w / 2 + 2, y + 2, w, 16);
    g.fillStyle = 'rgba(16,12,22,0.92)';
    g.fillRect(x - w / 2, y, w, 15);
    g.fillStyle = color || '#e8b84b';
    g.fillRect(x - w / 2, y, w, 1);
    g.fillRect(x - w / 2, y + 14, w, 1);
    Font.draw(g, text, x + 8, y + 4, '#f2e8d2', 1, { align: 'center' });
    g.fillStyle = '#f2e8d2';
    g.fillRect(x - w / 2 + 6, y + 4, 7, 7);
    Font.draw(g, 'E', x - w / 2 + 7, y + 4, '#16121c', 1);
  }

  // ---------------------------------------------------------- dialogue
  const dialog = { active: false, pages: [], page: 0, chars: 0, onClose: null, lastInt: 0, lastBlip: 0 };

  function lookFor(who) {
    if (who === 'RICHARD') return G.RICHARD;
    const n = G.npcs.find(x => x.def.name === who);
    return n ? n.def.look : G.RICHARD;
  }

  function makePages(who, texts) {
    const pages = [];
    texts.forEach((text) => {
      const lines = Font.wrap(text, 58);
      for (let i = 0; i < lines.length; i += 3) {
        pages.push({ who, look: lookFor(who), lines: lines.slice(i, i + 3) });
      }
    });
    return pages;
  }

  UI.startDialog = function (who, texts, onClose) {
    const pages = makePages(who, [].concat(texts));
    if (!pages.length) return;
    dialog.active = true;
    dialog.pages = pages;
    dialog.page = 0;
    dialog.chars = 0;
    dialog.lastInt = 0;
    dialog.onClose = onClose || null;
    S.mode = 'dialog';
    S.nearby = null;
  };

  UI.advanceDialog = function () {
    if (!dialog.active) return;
    const page = dialog.pages[dialog.page];
    const total = page.lines.join('').length;
    if (dialog.chars < total - 0.5) {
      dialog.chars = total;
      return;
    }
    window.Audio8.sfx('blip');
    if (dialog.page < dialog.pages.length - 1) {
      dialog.page++;
      dialog.chars = 0;
      dialog.lastInt = 0;
    } else {
      closeDialog();
    }
  };

  function closeDialog() {
    dialog.active = false;
    S.mode = 'play';
    S.cooldown = 0.4;
    const cb = dialog.onClose;
    dialog.onClose = null;
    if (cb) cb();
  }

  function renderDialog() {
    if (!dialog.active) return;
    const page = dialog.pages[dialog.page];
    const bx = 10, by = 186, bw = 460, bh = 74;

    panel(bx, by, bw, bh, '#f2e8d2', '#2b2333');
    // paper shading
    g.fillStyle = 'rgba(120,98,64,0.08)';
    g.fillRect(bx + 3, by + 3, bw - 6, 8);
    g.fillStyle = '#b9a882';
    g.fillRect(bx + 4, by + 4, bw - 8, 1);

    // portrait
    const pw = 44, pxp = bx + 8, pyp = by + 20;
    g.fillStyle = '#2b2333';
    g.fillRect(pxp - 2, pyp - 2, pw + 4, pw + 4);
    g.fillStyle = '#cdbb95';
    g.fillRect(pxp, pyp, pw, pw);
    g.save();
    g.beginPath();
    g.rect(pxp, pyp, pw, pw);
    g.clip();
    g.fillStyle = '#dcc9a2';
    g.fillRect(pxp, pyp, pw, pw);
    g.fillStyle = 'rgba(90,70,45,0.18)';
    for (let i = 0; i < pw; i += 8) g.fillRect(pxp + i, pyp, 4, pw);
    g.save();
    g.translate(pxp + pw / 2, pyp + pw + 3);
    g.scale(1.5, 1.5);
    Art.drawPerson(g, 0, 0, 0, 0, page.look);
    g.restore();
    g.restore();
    g.fillStyle = '#8f7f60';
    g.fillRect(pxp, pyp + pw - 1, pw, 1);

    // name plate
    const nameW = Font.width(page.who, 1) + 14;
    g.fillStyle = '#2b2333';
    g.fillRect(bx + 8, by - 11, nameW, 14);
    g.fillStyle = P.gold;
    g.fillRect(bx + 8, by - 11, nameW, 1);
    Font.draw(g, page.who, bx + 15, by - 8, '#f4e8c8', 1);

    // body text with typewriter
    let remaining = Math.floor(dialog.chars);
    const textX = bx + 66;
    for (let i = 0; i < page.lines.length; i++) {
      const line = page.lines[i];
      const take = Math.max(0, Math.min(line.length, remaining));
      if (take > 0) {
        Font.draw(g, line.slice(0, take), textX, by + 18 + i * 11, '#2a2333', 1);
      }
      remaining -= line.length;
      if (remaining < 0) remaining = 0;
    }

    // advance arrow
    const total = page.lines.join('').length;
    if (dialog.chars >= total && blink(6)) {
      g.fillStyle = '#8a7550';
      g.fillRect(bx + bw - 22, by + bh - 16, 7, 2);
      g.fillRect(bx + bw - 20, by + bh - 14, 3, 2);
      g.fillRect(bx + bw - 19, by + bh - 12, 1, 1);
    }
  }

  // ---------------------------------------------------------- HUD
  function renderHUD() {
    const area = G.area;
    Art.icon(g, area.key === 'church' ? 'bell' : 'church', 10, 10, 1);
    Font.draw(g, area.name, 24, 11, '#f4e6c4', 1, { shadow: '#16121c' });
    Font.draw(g, G.clockString(), 24, 21, '#b9a985', 1, { shadow: '#16121c' });

    // shards
    const n = G.shardCount();
    for (let i = 0; i < 4; i++) {
      Art.shard(g, VW - 18 - (3 - i) * 11, 9, i < n, 1);
    }
    Font.draw(g, 'MEMORIES ' + n + '/4', VW - 10, 22, '#d9c9a4', 1, { align: 'right', shadow: '#16121c' });

    if (G.allShards() && !G.flags.bells) {
      if (blink(3)) Font.draw(g, 'RING THE NAGYTEMPLOM BELL', VW - 10, 33, '#e8b84b', 1, { align: 'right', shadow: '#16121c' });
    } else if (G.flags.bells) {
      Font.draw(g, 'THE SQUARE SINGS', VW - 10, 33, '#e8b84b', 1, { align: 'right', shadow: '#16121c' });
    }

    // prompt
    if (S.mode === 'play' && S.nearby && S.cooldown <= 0) {
      prompt(VW / 2, VH - 22, S.nearby.label);
    }

    // toasts
    for (let i = 0; i < G.toasts.length; i++) {
      const toast = G.toasts[i];
      const alpha = toast.age > toast.life - 0.5 ? Math.max(0, (toast.life - toast.age) / 0.5) : 1;
      const text = Font.clean(toast.text);
      const w = Font.width(text, 1) + 18;
      g.globalAlpha = alpha;
      g.fillStyle = 'rgba(16,12,22,0.9)';
      g.fillRect(VW / 2 - w / 2, 44 + i * 15, w, 13);
      g.fillStyle = P.gold;
      g.fillRect(VW / 2 - w / 2, 44 + i * 15, 2, 13);
      Font.draw(g, text, VW / 2 + 3, 47 + i * 15, '#f4e8c8', 1, { align: 'center' });
      g.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------- title
  function titleScene() {
    const ox = 232 + Math.sin(S.t * 0.14) * 12;
    G.renderScene(ox, 372, { player: false, npcs: true });
  }

  function renderTitle() {
    titleScene();

    // cinematic shade
    let grad = g.createLinearGradient(0, 120, 0, VH);
    grad.addColorStop(0, 'rgba(10,8,14,0)');
    grad.addColorStop(0.55, 'rgba(10,8,14,0.72)');
    grad.addColorStop(1, 'rgba(8,6,12,0.94)');
    g.fillStyle = grad;
    g.fillRect(0, 0, VW, VH);
    g.fillStyle = 'rgba(8,6,12,0.5)';
    g.fillRect(0, 0, VW, 22);

    // logo
    Font.draw(g, 'DEBRECEN', 240, 60, '#3a2418', 5, { align: 'center' });
    Font.draw(g, 'DEBRECEN', 238, 57, '#f6e9c9', 5, { align: 'center' });
    g.fillStyle = P.gold;
    g.fillRect(112, 100, 256, 2);
    g.fillStyle = 'rgba(246,233,201,0.25)';
    g.fillRect(112, 103, 256, 1);

    // badge
    g.fillStyle = '#6d2f2a';
    g.fillRect(196, 111, 88, 26);
    g.fillStyle = P.gold;
    g.fillRect(196, 111, 88, 2);
    g.fillRect(196, 135, 88, 2);
    Font.draw(g, '8 BIT', 240, 118, '#f6e2a8', 3, { align: 'center' });

    Font.draw(g, 'A SMALL WALK THROUGH KOSSUTH TER', 240, 152, '#cbb98f', 1, { align: 'center' });

    if (blink(3.2)) {
      Font.draw(g, 'PRESS ENTER TO BEGIN', 240, 184, '#f4e8c8', 1, { align: 'center', shadow: '#16121c' });
    }
    if (G.hasSave()) {
      Font.draw(g, 'C - CONTINUE FROM YOUR LAST VISIT', 240, 200, '#9c9078', 1, { align: 'center' });
    }
    Font.draw(g, 'ARROWS / WASD MOVE   E TALK   M MAP   P MENU', 240, 224, '#7f7464', 1, { align: 'center' });
    Font.draw(g, 'BUILT FROM SEVEN PHOTOGRAPHS OF DEBRECEN', 240, 240, '#6a6052', 1, { align: 'center' });
    Font.draw(g, 'CLICK OR PRESS ANY KEY FOR SOUND', 240, 254, '#5f574c', 1, { align: 'center' });
  }

  // ---------------------------------------------------------- intro
  const INTRO = [
    { a: 'DEBRECEN.', b: 'KOSSUTH TER. A TUESDAY IN LATE MAY, 17:40.' },
    { a: 'THE TRAM STILL RUNS. THE CAFE STILL STEAMS.', b: 'BUT THE GREAT BELL HAS GONE QUIET.' },
    { a: 'RICHARD CAME BACK FOR FOUR SMALL MEMORIES.', b: 'WHEN THEY ARE FOUND, THE SQUARE WILL SING AGAIN.' }
  ];

  function renderIntro() {
    G.renderScene(232, 372, { player: false, npcs: true });
    g.fillStyle = 'rgba(8,6,12,0.9)';
    g.fillRect(0, 0, VW, VH);

    // letterbox
    g.fillStyle = '#050409';
    g.fillRect(0, 0, VW, 40);
    g.fillRect(0, VH - 34, VW, 34);
    g.fillStyle = 'rgba(232,184,75,0.5)';
    g.fillRect(60, 40, VW - 120, 1);
    g.fillRect(60, VH - 35, VW - 120, 1);

    const slide = INTRO[Math.min(S.introStep, INTRO.length - 1)];
    const appear = Math.min(1, S.introTime * 3);
    g.globalAlpha = appear;
    Font.draw(g, slide.a, 240, 104, '#f4e6c4', 2, { align: 'center', shadow: '#16121c' });
    Font.draw(g, slide.b, 240, 136, '#b9a985', 1, { align: 'center' });
    g.globalAlpha = 1;

    // progress
    for (let i = 0; i < INTRO.length; i++) {
      g.fillStyle = i === S.introStep ? P.gold : '#3a3242';
      g.fillRect(214 + i * 18, 158, 14, 2);
    }
    if (blink(3.5)) Font.draw(g, 'ENTER', 240, 190, '#8f8470', 1, { align: 'center' });
    Font.draw(g, 'ESC TO SKIP', 240, 250, '#5f574c', 1, { align: 'center' });
  }

  // ---------------------------------------------------------- map
  UI.openMap = function () {
    if (S.mode !== 'play') return;
    S.mode = 'map';
    S.nearby = null;
    window.Audio8.sfx('select');
  };

  function renderMap() {
    G.renderScene(G.cam.x, G.cam.y, { player: true });
    g.fillStyle = 'rgba(8,6,12,0.72)';
    g.fillRect(0, 0, VW, VH);
    panel(20, 24, 440, 222, 'rgba(24,19,32,0.96)');

    Font.draw(g, 'DEBRECEN - BELVAROS', 34, 34, '#f2e6c8', 2, { shadow: '#0c0a10' });
    Font.draw(g, 'CITY MAP', 446, 38, '#9c9078', 1, { align: 'right' });

    const map = G.world.outdoor.minimap;
    const mx = 30, my = 56;
    g.fillStyle = '#0f0c14';
    g.fillRect(mx - 2, my - 2, map.width + 4, map.height + 4);
    g.drawImage(map, mx, my);
    g.strokeStyle = '#6d6453';
    g.lineWidth = 1;
    g.strokeRect(mx - 1.5, my - 1.5, map.width + 3, map.height + 3);

    const tile = (tx, ty) => [mx + tx * 2, my + ty * 2];

    // map labels
    const label = (text, tx, ty, color, align) => {
      const [x, y] = tile(tx, ty);
      Font.draw(g, text, x, y, color || '#2a2333', 1, { align: align || 'left' });
    };
    g.globalAlpha = 0.95;
    label('KOSSUTH TER', 10, 57, '#3a3026');
    label('NAGYTEMPLOM', 21, 21, '#5a4a36');
    label('PIAC U.', 53, 40, '#e8e0cc');
    label('FORUM', 69, 12, '#e8e0cc');
    label('SZINHAZ', 81, 56, '#e8e0cc');
    label('KOSSUTH U.', 36, 67, '#e8e0cc');
    g.globalAlpha = 1;

    // church icon
    const [chx, chy] = tile(29.5, 28);
    Art.icon(g, 'church', chx - 5, chy - 6, 1);

    // memory locations
    const spots = [
      ['cup', 70, 38, 'barna'],
      ['tram', 63, 55, 'lajos'],
      ['mask', 90, 52, 'marta'],
      ['church', 17, 47, 'erzsi']
    ];
    spots.forEach(([iconName, tx, ty, key]) => {
      const [x, y] = tile(tx, ty);
      const found = G.flags.shards[key];
      g.fillStyle = found ? 'rgba(60,54,66,0.7)' : 'rgba(232,184,75,0.35)';
      if (!found) {
        const r = 5 + Math.sin(S.t * 4 + tx) * 1.5;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      Art.icon(g, iconName, x - 5, y - 6, 1);
      if (found) {
        g.fillStyle = '#2b2333';
        g.fillRect(x - 6, y - 7, 12, 13);
        Art.icon(g, iconName, x - 5, y - 6, 1);
      }
    });

    // player
    const [plx, ply] = tile(G.player.x / 16, G.player.y / 16);
    g.fillStyle = '#f2e8d2';
    g.fillRect(plx - 2, ply - 2, 5, 5);
    g.fillStyle = '#c8443c';
    g.fillRect(plx - 1, ply - 1, 3, 3);

    // legend
    const lx = 266;
    Font.draw(g, 'FOUR MEMORIES', lx, 58, '#e8b84b', 1);
    g.fillStyle = 'rgba(232,184,75,0.4)';
    g.fillRect(lx, 68, 174, 1);
    const legend = [
      ['church', 'THE SQUARE', G.flags.shards.erzsi],
      ['cup', 'THE MORNING', G.flags.shards.barna],
      ['tram', 'THE TRAM', G.flags.shards.lajos],
      ['mask', 'THE CURTAIN', G.flags.shards.marta]
    ];
    legend.forEach(([iconName, name, found], i) => {
      const y = 76 + i * 24;
      Art.icon(g, iconName, lx, y, 1);
      Font.draw(g, name, lx + 15, y + 1, found ? '#7f7464' : '#e6dbc2', 1);
      Font.draw(g, found ? 'FOUND' : 'STILL HERE', lx + 172, y + 1, found ? '#7f7464' : '#c98b24', 1, { align: 'right' });
    });
    Font.draw(g, 'GOLD DOT: SOMEONE STILL', lx, 186, '#8f8470', 1);
    Font.draw(g, 'HOLDS THIS MEMORY.', lx, 196, '#8f8470', 1);

    Font.draw(g, 'M / ESC - CLOSE', 34, 236, '#9c9078', 1);
    Font.draw(g, 'YOU ARE HERE', 446, 236, '#9c9078', 1, { align: 'right' });
  }

  // ---------------------------------------------------------- pause
  const pause = { idx: 0 };

  UI.openPause = function () {
    if (S.mode !== 'play') return;
    S.mode = 'pause';
    pause.idx = 0;
    window.Audio8.sfx('select');
  };

  function pauseItems() {
    return ['RESUME', 'CITY MAP', 'SOUND: ' + (window.Audio8.muted ? 'OFF' : 'ON'), 'QUIT TO TITLE'];
  }

  function pauseAction() {
    const items = pauseItems();
    const item = items[pause.idx];
    if (item === 'RESUME') { S.mode = 'play'; }
    else if (item === 'CITY MAP') { S.mode = 'play'; UI.openMap(); }
    else if (item.startsWith('SOUND')) {
      window.Audio8.toggleMute();
      const sh = document.getElementById('soundHint');
      if (sh) { sh.classList.toggle('off', window.Audio8.muted); sh.textContent = window.Audio8.muted ? 'sound off' : 'sound on'; }
    } else if (item === 'QUIT TO TITLE') {
      G.saveGame();
      S.mode = 'title';
      G.setArea('outdoor', G.AREAS.outdoor.spawn, 1);
      G.music('title');
    }
    window.Audio8.sfx(item === 'RESUME' ? 'back' : 'select');
  }

  function renderPause() {
    G.renderScene(G.cam.x, G.cam.y, { player: true });
    g.fillStyle = 'rgba(8,6,12,0.66)';
    g.fillRect(0, 0, VW, VH);
    panel(120, 44, 240, 186, 'rgba(24,19,32,0.97)');
    Font.draw(g, 'PAUSED', 240, 56, '#f2e6c8', 2, { align: 'center' });
    g.fillStyle = P.gold;
    g.fillRect(136, 74, 208, 1);

    const items = pauseItems();
    items.forEach((item, i) => {
      const y = 88 + i * 18;
      const active = i === pause.idx;
      if (active) {
        g.fillStyle = 'rgba(232,184,75,0.14)';
        g.fillRect(132, y - 4, 216, 15);
        g.fillStyle = P.gold;
        g.fillRect(132, y - 4, 2, 15);
      }
      Font.draw(g, item, 240, y, active ? '#f6e2a8' : '#b9ad94', 1, { align: 'center' });
    });

    g.fillStyle = 'rgba(120,105,80,0.35)';
    g.fillRect(136, 162, 208, 1);
    Font.draw(g, 'ARROWS/WASD MOVE  E TALK', 240, 170, '#8f8470', 1, { align: 'center' });
    Font.draw(g, 'SHIFT RUN  M MAP  P CLOSE', 240, 182, '#8f8470', 1, { align: 'center' });
    Font.draw(g, 'MEMORIES ' + G.shardCount() + '/4   ' + G.clockString(), 240, 202, '#c9b98f', 1, { align: 'center' });
    Font.draw(g, 'F - FULLSCREEN', 240, 214, '#6a6052', 1, { align: 'center' });
  }

  // ---------------------------------------------------------- ending
  const ending = { t: 0 };

  UI.startEnding = function () {
    G.flags.bells = true;
    G.saveGame();
    S.mode = 'ending';
    ending.t = 0;
    G.music('ending');
    window.Audio8.sfx('bell');
  };

  function exitEnding() {
    S.mode = 'play';
    S.cooldown = 0.8;
    G.music(areaMusic());
    G.notify('THE SQUARE SINGS. STAY A WHILE.', 3.4);
    G.saveGame();
  }

  function areaMusic() {
    return G.area.key === 'church' ? 'church' : 'field';
  }

  function renderEnding() {
    G.renderScene(G.cam.x, G.cam.y, { player: true });
    const t = ending.t;
    if (t < 1.4) {
      g.fillStyle = 'rgba(255,246,214,' + Math.max(0, 1 - t / 1.4) + ')';
      g.fillRect(0, 0, VW, VH);
    }
    const dark = Math.min(1, Math.max(0, (t - 1.2) / 0.9));
    g.fillStyle = 'rgba(6,5,10,' + dark + ')';
    g.fillRect(0, 0, VW, VH);

    if (t > 1.6) {
      g.globalAlpha = Math.min(1, (t - 1.6) * 1.4);
      Font.draw(g, 'THE BELLS OF NAGYTEMPLOM', 240, 62, '#f6e9c9', 2, { align: 'center', shadow: '#16121c' });
      // four shards
      for (let i = 0; i < 4; i++) {
        Art.shard(g, 201 + i * 11, 88, true, 1);
      }
      g.globalAlpha = 1;
    }
    const lines = [
      'THE FOUR MEMORIES RING ACROSS KOSSUTH TER.',
      'THE TRAM STOPS. THE CAFE GOES QUIET.',
      'THE THEATRE LIGHTS DIM.',
      'FOR A MOMENT, THE SQUARE REMEMBERS EVERYONE',
      'WHO EVER CROSSED IT.'
    ];
    lines.forEach((line, i) => {
      const start = 2.4 + i * 0.45;
      if (t > start) {
        g.globalAlpha = Math.min(1, (t - start) * 2);
        Font.draw(g, line, 240, 116 + i * 13, '#d9c9a4', 1, { align: 'center' });
        g.globalAlpha = 1;
      }
    });

    if (t > 4.8) {
      g.globalAlpha = Math.min(1, (t - 4.8) * 1.5);
      g.fillStyle = P.gold;
      g.fillRect(180, 190, 120, 1);
      Font.draw(g, 'THE END', 240, 199, '#f6e9c9', 3, { align: 'center', shadow: '#16121c' });
      const secs = Math.floor(G.state.playSeconds);
      const mm = Math.floor(secs / 60), ss = secs % 60;
      Font.draw(g, 'TIME IN THE CITY ' + mm + ':' + String(ss).padStart(2, '0'), 240, 222, '#9c9078', 1, { align: 'center' });
      Font.draw(g, 'MEMORIES 4/4   PIGEONS STARTLED ' + G.pigeons.length, 240, 232, '#9c9078', 1, { align: 'center' });
      g.globalAlpha = 1;
      if (t > 5.6 && blink(3)) {
        Font.draw(g, 'ENTER - STAY IN DEBRECEN', 240, 250, '#c9b98f', 1, { align: 'center' });
      }
    }
  }

  // ---------------------------------------------------------- fade
  function renderFade() {
    if (!G.transition.active) return;
    const tr = G.transition;
    const half = tr.dur / 2;
    const a = tr.t < half ? tr.t / half : 1 - (tr.t - half) / half;
    g.fillStyle = 'rgba(5,4,9,' + Math.max(0, Math.min(1, a)) + ')';
    g.fillRect(0, 0, VW, VH);
  }

  // ---------------------------------------------------------- update
  UI.update = function (dt) {
    switch (S.mode) {
      case 'title':
        if (G.input.pressedAny('Enter', 'NumpadEnter')) { G.startNew(); window.Audio8.sfx('select'); }
        else if (G.input.pressed.has('KeyC')) {
          if (G.hasSave()) { G.continueGame(); window.Audio8.sfx('select'); }
          else window.Audio8.sfx('deny');
        }
        break;

      case 'intro':
        S.introTime += dt;
        if (G.input.pressedAny('Enter', 'Space', 'KeyE', 'NumpadEnter')) {
          S.introStep++;
          S.introTime = 0;
          window.Audio8.sfx('blip');
          if (S.introStep >= INTRO.length) G.beginPlay();
        } else if (G.input.pressed.has('Escape')) {
          G.beginPlay();
        }
        break;

      case 'dialog': {
        const page = dialog.pages[dialog.page];
        if (!page) { closeDialog(); break; }
        const total = page.lines.join('').length;
        if (dialog.chars < total) {
          dialog.chars = Math.min(total, dialog.chars + dt * 62);
          const ci = Math.floor(dialog.chars);
          if (ci !== dialog.lastInt) {
            if (ci % 2 === 0 && S.t - dialog.lastBlip > 0.045) {
              window.Audio8.sfx('blip');
              dialog.lastBlip = S.t;
            }
            dialog.lastInt = ci;
          }
        }
        if (G.input.pressedAny('Enter', 'Space', 'KeyE', 'NumpadEnter')) UI.advanceDialog();
        break;
      }

      case 'map':
        if (G.input.pressedAny('KeyM', 'Escape', 'KeyE', 'Space')) {
          S.mode = 'play';
          window.Audio8.sfx('back');
        }
        break;

      case 'pause': {
        const items = pauseItems();
        if (G.input.pressed.has('ArrowUp') || G.input.pressed.has('KeyW')) { pause.idx = (pause.idx + items.length - 1) % items.length; window.Audio8.sfx('blip'); }
        if (G.input.pressed.has('ArrowDown') || G.input.pressed.has('KeyS')) { pause.idx = (pause.idx + 1) % items.length; window.Audio8.sfx('blip'); }
        if (G.input.pressedAny('Enter', 'Space', 'KeyE')) pauseAction();
        if (G.input.pressedAny('Escape', 'KeyP')) { S.mode = 'play'; window.Audio8.sfx('back'); }
        break;
      }

      case 'ending':
        ending.t += dt;
        if (ending.t > 5.4 && G.input.pressedAny('Enter', 'Space', 'KeyE')) exitEnding();
        break;
    }
  };

  // ---------------------------------------------------------- render dispatch
  UI.render = function () {
    switch (S.mode) {
      case 'title':
        renderTitle();
        break;
      case 'intro':
        renderIntro();
        break;
      case 'play':
        G.renderScene(G.cam.x, G.cam.y, { player: true });
        renderHUD();
        break;
      case 'dialog':
        G.renderScene(G.cam.x, G.cam.y, { player: true });
        renderHUD();
        renderDialog();
        break;
      case 'map':
        renderMap();
        break;
      case 'pause':
        renderPause();
        break;
      case 'ending':
        renderEnding();
        break;
      case 'transition':
        G.renderScene(G.cam.x, G.cam.y, { player: true });
        renderHUD();
        renderFade();
        break;
    }
  };
})();
