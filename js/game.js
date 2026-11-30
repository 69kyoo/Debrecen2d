/* ============================================================
   DEBRECEN 8 BIT — core engine
   State, input, movement, NPC/tram simulation, camera and the
   depth-sorted scene renderer. UI lives in ui.js, story in
   quest.js.
   ============================================================ */
window.G8 = (function () {
  'use strict';

  const VW = 480, VH = 270, TS = 16;
  const cv = document.getElementById('game');
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;

  const world = window.World.build();
  const AREAS = { outdoor: world.outdoor, church: world.interior };
  let area = AREAS.outdoor;

  const SAVE_KEY = 'debrecen8bit.save.v1';
  const RICHARD = {
    hair: '#8a5a32', hairDark: '#57351b', hairLight: '#b9834f',
    skin: '#e8b08a', skinShade: '#c98a68', skinLight: '#f4c9a4',
    coat: '#1e2029', coatLight: '#2e3342', shirt: '#f4f1e6',
    tie: '#223f75', beard: true, beardColor: '#4a3222'
  };
  const SHARD_NAMES = { erzsi: 'THE SQUARE', barna: 'THE MORNING', lajos: 'THE TRAM', marta: 'THE CURTAIN' };

  const state = {
    mode: 'title', t: 0, clock: 17 * 60 + 40, playSeconds: 0,
    reveal: 0, cooldown: 0, nearby: null, introStep: 0, introTime: 0
  };
  const flags = { shards: { erzsi: false, barna: false, lajos: false, marta: false }, bells: false, intro: false };
  const player = { x: area.spawn.x, y: area.spawn.y, dir: 1, phase: 0, moving: false };
  const cam = { x: 232, y: 372 };
  const input = { down: new Set(), pressed: new Set(), pressedAny(...codes) { return codes.some(c => this.pressed.has(c)); } };
  const toasts = [];

  const npcs = area.npcs.map(def => ({
    def, x: def.x, y: def.y, dir: def.dir, phase: 0,
    home: { x: def.x, y: def.y }, target: null, wait: 0.5 + Math.random() * 2, moving: false
  }));

  const pigeons = [];
  {
    const spots = [[9.5, 50], [12, 51.5], [15, 50.5], [92, 63], [88, 64], [97, 62.5], [35, 50], [46, 44]];
    spots.forEach(([tx, ty], i) => {
      pigeons.push({
        hx: tx * TS + 6, hy: ty * TS + 6, x: tx * TS + 6, y: ty * TS + 6,
        seed: i * 1.7, t: Math.random() * 6, scared: 0, vx: 0, vy: 0, z: 0, peck: false
      });
    });
  }

  const tram = { x: 893, y: 1500, dir: -1, speed: 68, stopped: false, timer: 0, armed: true };
  const tramImg = window.Art.prop.tram();

  const transition = { active: false, t: 0, dur: 0.6, mid: null, done: false };
  let last = 0, firstFrame = true;

  // ---------------------------------------------------------- helpers
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const clockString = () => {
    const m = Math.floor(state.clock) % 1440;
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  };
  const shardCount = () => Object.keys(flags.shards).filter(k => flags.shards[k]).length;
  const allShards = () => shardCount() === 4;

  function notify(text, dur) {
    toasts.push({ text, life: dur || 2.8, age: 0 });
    if (toasts.length > 3) toasts.shift();
  }

  function updateToasts(dt) {
    for (let i = toasts.length - 1; i >= 0; i--) {
      toasts[i].age += dt;
      if (toasts[i].age > toasts[i].life) toasts.splice(i, 1);
    }
  }

  function giveShard(id) {
    if (flags.shards[id]) return;
    flags.shards[id] = true;
    window.Audio8.sfx('pickup');
    notify('MEMORY FOUND: ' + SHARD_NAMES[id] + ' (' + shardCount() + '/4)', 3.2);
    if (allShards()) setTimeout(() => notify('THE BELLS CAN RING. GO TO THE NAGYTEMPLOM.', 4.2), 1800);
    saveGame();
  }

  // ---------------------------------------------------------- collision
  function blocked(x, y) {
    const bx = x - 5, by = y - 7, bw = 10, bh = 7;
    if (x < 10 || y < 10 || x > area.w - 10 || y > area.h - 10) return true;
    for (let i = 0; i < area.solids.length; i++) {
      const s = area.solids[i];
      if (bx < s.x + s.w && bx + bw > s.x && by < s.y + s.h && by + bh > s.y) return true;
    }
    if (area.key === 'outdoor' && tram.y > -160 && tram.y < area.h + 160) {
      const tx = tram.x - 15, ty = tram.y - 124;
      if (bx < tx + 30 && bx + bw > tx && by < ty + 124 && by + bh > ty) return true;
    }
    return false;
  }

  // ---------------------------------------------------------- simulation
  function movePlayer(dt) {
    let dx = 0, dy = 0;
    if (input.down.has('ArrowLeft') || input.down.has('KeyA')) dx -= 1;
    if (input.down.has('ArrowRight') || input.down.has('KeyD')) dx += 1;
    if (input.down.has('ArrowUp') || input.down.has('KeyW')) dy -= 1;
    if (input.down.has('ArrowDown') || input.down.has('KeyS')) dy += 1;
    const run = input.down.has('ShiftLeft') || input.down.has('ShiftRight');
    const speed = run ? 104 : 64;
    player.moving = !!(dx || dy);
    if (dx && dy) { dx *= Math.SQRT1_2; dy *= Math.SQRT1_2; }
    if (dx || dy) {
      const nx = player.x + dx * speed * dt;
      if (!blocked(nx, player.y)) player.x = nx;
      const ny = player.y + dy * speed * dt;
      if (!blocked(player.x, ny)) player.y = ny;
      player.dir = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 1 : 0) : (dx < 0 ? 2 : 3);
      player.phase = (player.phase + dt * (run ? 12 : 8)) % 4;
    } else {
      player.phase = 0;
    }
    player.x = clamp(player.x, 10, area.w - 10);
    player.y = clamp(player.y, 10, area.h - 10);
  }

  function dirDelta(dx, dy) {
    return Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 1 : 0) : (dx < 0 ? 2 : 3);
  }

  function updateNpcs(dt) {
    for (const n of npcs) {
      const def = n.def;
      const distP = Math.hypot(player.x - n.x, player.y - n.y);
      if (distP < 46 && area.key === 'outdoor') {
        n.dir = dirDelta(player.x - n.x, player.y - n.y);
        n.moving = false;
        n.target = null;
        n.wait = 1.4;
        continue;
      }
      if (def.wander) {
        if (n.target) {
          const dx = n.target.x - n.x, dy = n.target.y - n.y;
          const d = Math.hypot(dx, dy);
          if (d < 2.5) {
            n.target = null;
            n.wait = 1 + Math.random() * 2.6;
            n.moving = false;
          } else {
            n.x += dx / d * 22 * dt;
            n.y += dy / d * 22 * dt;
            n.dir = dirDelta(dx, dy);
            n.moving = true;
            n.phase = (n.phase + dt * 7) % 4;
          }
        } else {
          n.moving = false;
          n.wait -= dt;
          if (n.wait <= 0) {
            const a = Math.random() * Math.PI * 2;
            const r = 8 + Math.random() * (def.wander || 30);
            const tx = n.home.x + Math.cos(a) * r;
            const ty = n.home.y + Math.sin(a) * r;
            if (!blocked(tx, ty)) n.target = { x: tx, y: ty };
            else n.wait = 0.5;
          }
        }
      } else {
        n.moving = false;
        n.wait -= dt;
        if (n.wait <= 0) {
          n.wait = 2.5 + Math.random() * 4;
          n.dir = Math.floor(Math.random() * 4);
        }
      }
    }
  }

  function updatePigeons(dt) {
    if (area.key !== 'outdoor') return;
    for (const p of pigeons) {
      p.t += dt;
      if (p.scared > 0) {
        p.scared -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96; p.vy *= 0.96;
        p.z = Math.max(0, Math.sin(p.scared * 9) * 6);
      } else {
        p.z = 0;
        const dx = p.hx - p.x, dy = p.hy - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 2) {
          p.x += dx / d * 28 * dt;
          p.y += dy / d * 28 * dt;
          p.dir = dirDelta(dx, dy);
        }
        p.peck = ((p.t * 1.1 + p.seed) % 3) < 0.4;
      }
      const dp = Math.hypot(p.x - player.x, p.y - player.y);
      if (dp < 34 && p.scared <= 0 && area.key === 'outdoor') {
        p.scared = 1.7;
        const a = Math.atan2(p.y - player.y, p.x - player.x);
        p.vx = Math.cos(a) * 78;
        p.vy = Math.sin(a) * 78;
      }
    }
  }

  function updateTram(dt) {
    if (area.key !== 'outdoor') return;
    if (tram.stopped) {
      tram.timer -= dt;
      if (tram.timer <= 0) {
        tram.stopped = false;
        tram.armed = false;
        window.Audio8.sfx('tramBell');
      }
      return;
    }
    tram.y += tram.dir * tram.speed * dt;
    if (tram.dir < 0 && tram.armed && tram.y <= 895 && tram.y > 860) {
      tram.y = 895;
      tram.stopped = true;
      tram.timer = 6;
      tram.armed = false;
      window.Audio8.sfx('tramBell');
    }
    if (tram.y < -240) {
      tram.y = area.h + 240;
      tram.armed = true;
    }
  }

  function cameraTarget() {
    return {
      x: clamp(player.x - VW / 2, 0, Math.max(0, area.w - VW)),
      y: clamp(player.y - VH * 0.68, 0, Math.max(0, area.h - VH))
    };
  }

  function updateCamera(dt) {
    const tgt = cameraTarget();
    const k = state.reveal > 0 ? Math.min(1, dt * 1.6) : Math.min(1, dt * 8);
    cam.x += (tgt.x - cam.x) * k;
    cam.y += (tgt.y - cam.y) * k;
    if (state.reveal > 0) state.reveal -= dt;
  }

  function findNearby() {
    let best = null, bd = 1e9;
    if (area.key === 'outdoor') {
      for (const n of npcs) {
        const d = Math.hypot(n.x - player.x, n.y - player.y);
        if (d < 30 && d < bd) { bd = d; best = { type: 'npc', npc: n, label: 'TALK TO ' + n.def.name }; }
      }
    }
    for (const it of area.interactables) {
      const d = Math.hypot(it.x - player.x, it.y - player.y);
      if (d < it.r && d < bd) { bd = d; best = { type: 'int', item: it, label: it.label }; }
    }
    return best;
  }

  // ---------------------------------------------------------- world switching
  function music(name) {
    window.G8.musicName = name;
    window.Audio8.play(name);
  }

  function setArea(key, spawn, face) {
    area = AREAS[key];
    player.x = spawn.x;
    player.y = spawn.y;
    player.dir = face == null ? 1 : face;
    player.phase = 0;
    state.cooldown = 0.75;
    state.nearby = null;
    const tgt = cameraTarget();
    cam.x = tgt.x; cam.y = tgt.y;
    music(key === 'church' ? 'church' : 'field');
  }

  function fadeTo(fn) {
    transition.active = true;
    transition.t = 0;
    transition.mid = fn;
    transition.done = false;
    state.mode = 'transition';
  }

  function updateTransition(dt) {
    transition.t += dt;
    if (!transition.done && transition.t >= transition.dur / 2) {
      transition.done = true;
      if (transition.mid) transition.mid();
    }
    if (transition.t >= transition.dur) {
      transition.active = false;
      state.mode = 'play';
    }
  }

  // ---------------------------------------------------------- persistence
  function saveGame() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        v: 1, shards: flags.shards, bells: flags.bells, clock: state.clock,
        x: player.x, y: player.y, area: area.key
      }));
    } catch (e) { /* storage unavailable */ }
  }

  function hasSave() {
    try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw);
      if (!d || d.v !== 1) return false;
      flags.shards = Object.assign({ erzsi: false, barna: false, lajos: false, marta: false }, d.shards || {});
      flags.bells = !!d.bells;
      area = AREAS[d.area] || AREAS.outdoor;
      player.x = clamp(d.x || area.spawn.x, 12, area.w - 12);
      player.y = clamp(d.y || area.spawn.y, 12, area.h - 12);
      player.dir = 1;
      state.clock = d.clock || 17 * 60 + 40;
      state.mode = 'play';
      state.reveal = 1.2;
      const tgt = cameraTarget();
      cam.x = tgt.x; cam.y = tgt.y;
      music(area.key === 'church' ? 'church' : 'field');
      return true;
    } catch (e) { return false; }
  }

  function resetGame() {
    flags.shards = { erzsi: false, barna: false, lajos: false, marta: false };
    flags.bells = false;
    flags.intro = false;
    state.clock = 17 * 60 + 40;
    state.playSeconds = 0;
    state.nearby = null;
    state.cooldown = 0;
    area = AREAS.outdoor;
    player.x = area.spawn.x;
    player.y = area.spawn.y;
    player.dir = 1;
    player.phase = 0;
    cam.x = 232; cam.y = 372;
    npcs.forEach(n => {
      n.x = n.def.x; n.y = n.def.y; n.dir = n.def.dir;
      n.home = { x: n.def.x, y: n.def.y };
      n.target = null; n.wait = 0.5 + Math.random() * 2; n.moving = false;
    });
    tram.y = 1500; tram.dir = -1; tram.stopped = false; tram.armed = true;
    toasts.length = 0;
  }

  function startNew() {
    resetGame();
    state.mode = 'intro';
    state.introStep = 0;
    state.introTime = 0;
    music('title');
    window.Audio8.boot();
  }

  function beginPlay() {
    state.mode = 'play';
    state.reveal = 2.6;
    music(area.key === 'church' ? 'church' : 'field');
    saveGame();
  }

  function continueGame() {
    window.Audio8.boot();
    if (!loadSave()) { startNew(); return; }
  }

  // ---------------------------------------------------------- update
  function updatePlay(dt) {
    state.playSeconds += dt;
    state.clock += dt * 0.25;
    if (state.cooldown > 0) state.cooldown -= dt;
    movePlayer(dt);
    updateNpcs(dt);
    updatePigeons(dt);
    updateTram(dt);
    updateCamera(dt);
    state.nearby = findNearby();

    if (input.pressedAny('KeyE', 'Space', 'Enter') && state.cooldown <= 0 && state.nearby) {
      window.G8.quest.interact(state.nearby);
    }
    if (input.pressed.has('KeyM')) window.G8.UI.openMap();
    if (input.pressed.has('KeyP') || input.pressed.has('Escape')) window.G8.UI.openPause();
    if (input.pressed.has('KeyF')) toggleFullscreen();
  }

  function update(dt) {
    state.t += dt;
    if (state.mode === 'play') updatePlay(dt);
    else if (state.mode === 'transition') updateTransition(dt);
    else if (window.G8.UI) window.G8.UI.update(dt);
    updateToasts(dt);
  }

  // ---------------------------------------------------------- render scene
  let glowCanvas = null, vignette = null, warmTint = null;
  function makeLight() {
    const { c } = window.Art.make(120, 120);
    const lg = c.getContext('2d');
    const grad = lg.createRadialGradient(60, 60, 2, 60, 60, 58);
    grad.addColorStop(0, 'rgba(255,216,140,0.55)');
    grad.addColorStop(0.45, 'rgba(255,190,110,0.18)');
    grad.addColorStop(1, 'rgba(255,180,100,0)');
    lg.fillStyle = grad;
    lg.fillRect(0, 0, 120, 120);
    glowCanvas = c;

    const v = window.Art.make(VW, VH);
    const vg = v.g.createRadialGradient(VW / 2, VH / 2, 60, VW / 2, VH / 2, 300);
    vg.addColorStop(0, 'rgba(8,5,10,0)');
    vg.addColorStop(1, 'rgba(8,5,10,0.62)');
    v.g.fillStyle = vg;
    v.g.fillRect(0, 0, VW, VH);
    vignette = v.c;
  }

  function renderScene(cx, cy, opts) {
    opts = opts || {};
    if (!glowCanvas) makeLight();
    const sc = area;
    const rcx = Math.round(cx), rcy = Math.round(cy);

    g.fillStyle = '#0c0a10';
    g.fillRect(0, 0, VW, VH);
    g.drawImage(sc.ground, rcx, rcy, VW, VH, 0, 0, VW, VH);
    if (sc.backdrop) g.drawImage(sc.backdrop, -rcx, -rcy);

    if (sc.key === 'church') {
      g.fillStyle = 'rgba(44,24,26,0.16)';
      g.fillRect(0, 0, VW, VH);
    }

    const list = [];
    const add = (sortY, fn) => list.push({ sortY, fn });

    for (const d of sc.drawables) {
      const sx = d.x - rcx - d.ax;
      const sy = d.y - rcy - d.ay;
      if (sx + d.img.width < -24 || sx > VW + 24 || sy + d.img.height < -24 || sy > VH + 24) continue;
      add(d.sortY, () => g.drawImage(d.img, Math.round(sx), Math.round(sy)));
    }

    if (opts.npcs !== false && sc.key === 'outdoor') {
      for (const n of npcs) {
        const sx = n.x - rcx, sy = n.y - rcy;
        if (sx < -40 || sx > VW + 40 || sy < -60 || sy > VH + 40) continue;
        add(n.y, () => window.Art.drawPerson(g, Math.round(sx), Math.round(sy), n.dir, Math.floor(n.phase), n.def.look));
      }
      for (const p of pigeons) {
        const sx = p.x - rcx, sy = p.y - rcy - p.z;
        if (sx < -20 || sx > VW + 20 || sy < -20 || sy > VH + 20) continue;
        add(p.y, () => window.Art.drawPigeon(g, Math.round(sx), Math.round(sy), Math.round(p.t * 6)));
      }
      if (tram.y > -150 && tram.y < sc.h + 150) {
        const sx = tram.x - rcx, sy = tram.y - rcy;
        if (sx > -40 && sx < VW + 40) {
          add(tram.y, () => {
            g.drawImage(tramImg.c, Math.round(sx - tramImg.ax), Math.round(sy - tramImg.ay));
            if (tram.stopped) {
              g.globalAlpha = 0.45 + Math.sin(state.t * 5) * 0.1;
              g.fillStyle = '#ffe9a8';
              g.fillRect(Math.round(sx - 12), Math.round(sy - 18), 24, 4);
              g.globalAlpha = 1;
            }
          });
        }
      }
    }

    if (opts.player !== false) {
      const sx = player.x - rcx, sy = player.y - rcy;
      add(player.y, () => window.Art.drawPerson(g, Math.round(sx), Math.round(sy), player.dir, Math.floor(player.phase), RICHARD));
    }

    list.sort((a, b) => a.sortY - b.sortY);
    for (const item of list) item.fn();

    // quest markers float above everything
    if (sc.key === 'outdoor') {
      for (const n of npcs) {
        if (!n.def.marker || flags.shards[n.def.id]) continue;
        const sx = Math.round(n.x - rcx), sy = Math.round(n.y - rcy);
        if (sx < -20 || sx > VW + 20 || sy < -60 || sy > VH + 30) continue;
        drawMarker(sx, sy - 36 + Math.sin(state.t * 4 + n.x) * 1.5);
      }
    }

    if (sc.key === 'church') {
      g.globalCompositeOperation = 'lighter';
      const flick = 0.10 + Math.sin(state.t * 5.2) * 0.02;
      g.globalAlpha = flick;
      g.drawImage(glowCanvas, VW / 2 - 60, 120);
      g.globalAlpha = flick * 0.8;
      g.drawImage(glowCanvas, 300 - 60, 110);
      g.globalAlpha = flick * 0.7;
      g.drawImage(glowCanvas, 60, 90);
      g.drawImage(glowCanvas, 360, 90);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }

    if (vignette) g.drawImage(vignette, 0, 0);
  }

  function drawMarker(x, y) {
    g.fillStyle = '#241d2c';
    g.fillRect(x - 5, y - 6, 11, 13);
    g.fillStyle = '#f4ecd8';
    g.fillRect(x - 4, y - 5, 9, 11);
    g.fillStyle = '#c98b24';
    g.fillRect(x - 1, y - 3, 3, 6);
    g.fillRect(x - 1, y + 4, 3, 2);
  }

  // ---------------------------------------------------------- loop
  function frame(now) {
    if (!last) last = now;
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.05) dt = 0.05;

    update(dt);
    if (window.G8.UI) window.G8.UI.render();
    input.pressed.clear();

    if (firstFrame) {
      firstFrame = false;
      const loader = document.getElementById('loader');
      if (loader) loader.classList.add('hide');
    }
    requestAnimationFrame(frame);
  }

  function toggleFullscreen() {
    const el = document.documentElement;
    if (!document.fullscreenElement) {
      if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  // ---------------------------------------------------------- input wiring
  const HANDLED = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter',
    'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyM', 'KeyP', 'KeyF', 'KeyC']);

  window.addEventListener('keydown', (e) => {
    if (HANDLED.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      input.pressed.add(e.code);
      window.Audio8.boot();
    }
    input.down.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.down.delete(e.code));
  window.addEventListener('blur', () => input.down.clear());

  window.addEventListener('pointerdown', (e) => {
    window.Audio8.boot();
    if (e.target.closest && (e.target.closest('.touch') || e.target.closest('.sound'))) return;
    if (state.mode === 'title') { startNew(); return; }
    if (state.mode === 'intro') { input.pressed.add('Enter'); return; }
    if (state.mode === 'dialog') { input.pressed.add('Enter'); return; }
    if (state.mode === 'play' && state.nearby && state.cooldown <= 0) {
      window.G8.quest.interact(state.nearby);
    }
  });

  // touch controls
  function wireTouch() {
    const touch = document.getElementById('touch');
    if (!touch) return;
    if (!window.matchMedia('(pointer: coarse)').matches) return;
    touch.hidden = false;
    touch.classList.add('show');
    const codes = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
    touch.querySelectorAll('[data-dir]').forEach(btn => {
      const code = codes[btn.dataset.dir];
      const on = (e) => { e.preventDefault(); input.down.add(code); input.pressed.add(code); window.Audio8.boot(); };
      const off = (e) => { e.preventDefault(); input.down.delete(code); };
      btn.addEventListener('pointerdown', on);
      btn.addEventListener('pointerup', off);
      btn.addEventListener('pointercancel', off);
      btn.addEventListener('pointerleave', off);
    });
    const mapBtn = touch.querySelector('[data-act="map"]');
    if (mapBtn) mapBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); input.pressed.add('KeyM'); });
    const actBtn = touch.querySelector('[data-act="act"]');
    if (actBtn) actBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); input.pressed.add('KeyE'); });
  }

  // ---------------------------------------------------------- boot
  window.addEventListener('load', () => {
    wireTouch();
    const sound = document.getElementById('soundHint');
    if (sound) {
      sound.addEventListener('click', (e) => {
        e.stopPropagation();
        const muted = window.Audio8.toggleMute();
        sound.textContent = muted ? 'sound off' : 'sound on';
        sound.classList.toggle('off', muted);
      });
    }
    last = performance.now();
    requestAnimationFrame(frame);
  });

  return {
    VW, VH, TS, cv, ctx: g, world, AREAS, state, flags, player, cam, input, toasts, npcs, pigeons, tram,
    RICHARD, SHARD_NAMES, transition,
    get area() { return area; },
    clamp, clockString, shardCount, allShards, notify, giveShard,
    blocked, dirDelta, cameraTarget, findNearby, music, saveGame, loadSave, hasSave,
    resetGame, startNew, beginPlay, continueGame, setArea, fadeTo, renderScene, toggleFullscreen,
    makeLight
  };
})();
