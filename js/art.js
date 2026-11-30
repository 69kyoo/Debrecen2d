/* ============================================================
   DEBRECEN 8 BIT — art library
   Everything here is procedural pixel art, hand-tuned against
   the reference photos: baroque cream church, limestone paving,
   clipped hedges, ornate five-arm lamps, the Forum mall and the
   Csokonai theatre. No image assets are loaded.
   ============================================================ */
(function (global) {
  'use strict';

  const P = {
    ink: '#16121c', ink2: '#251d2b', outline: '#2b2333',
    cream: '#f2e3bb', creamShade: '#dcc79b', creamDeep: '#bba274', creamLine: '#cbb388',
    white: '#fff9ec',
    stone: '#cec5ae', stoneMid: '#c2b8a1', stoneShade: '#aa9f88', stoneDeep: '#8b8069',
    stoneLine: '#9c9179', stoneLight: '#ddd4bd',
    road: '#4c4c57', roadLight: '#585863', roadDark: '#3f3f49', roadLine: '#d9c973',
    grass: '#5b8a3b', grassMid: '#4f7b33', grassDark: '#40652a', grassLight: '#6f9e49',
    hedge: '#2f6032', hedgeLight: '#477f3e', hedgeDark: '#1f4323',
    bark: '#6b4a2f', barkDark: '#493120',
    leaf: '#3f7a35', leafMid: '#356b2e', leafDark: '#28522a', leafLight: '#5b9649',
    brick: '#a95a3c', brickDark: '#7f3d29', roof: '#8f4d36', roofDark: '#633225',
    slate: '#4c5262', slateDark: '#343947',
    glass: '#7fa2b5', glassLight: '#cfe6ef', glassDark: '#46626f', glassNight: '#2d3b4c',
    wood: '#7a5636', woodDark: '#4e3521', woodLight: '#9a7048',
    gold: '#e8b84b', goldDark: '#b8892c', goldLight: '#f7d67e',
    red: '#c8443c', redDark: '#932f2b', green: '#2f7d4f', greenDark: '#1f5a39',
    skin: '#e8b08a', skinDark: '#c98a68', skinLight: '#f4c9a4',
    hair: '#8a5a32', hairDark: '#57351b', hairLight: '#b9834f',
    suit: '#1e2029', suitLight: '#2e3342', suitDark: '#12131a',
    shirt: '#f4f1e6', tie: '#223f75', tieDark: '#16294f',
    trouser: '#1b1d26', shoe: '#131118',
    tram: '#e9e3d2', tramShade: '#c7c0ae', tramRoof: '#9aa0a8', tramYellow: '#e8c33f',
    water: '#4f7f8c', waterLight: '#84b2ba', waterDark: '#3a6570',
    bronze: '#4e6b53', bronzeLight: '#6f8f6f',
    flagRed: '#c8433b', flagWhite: '#f2eee2', flagGreen: '#2f7d4f'
  };

  const WALLS = ['#d9c9a6', '#cbb897', '#bcc6b1', '#e2d2ab', '#d3aa92', '#aebac4', '#c7b7a0', '#e0cbb2'];

  // ---------------------------------------------------------- utils
  function make(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    return { c, g };
  }

  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
  const PX = (g, x, y, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, 1, 1); };

  function blob(g, cx, cy, r, color) {
    // blocky pixel circle
    for (let dy = -r; dy <= r; dy++) {
      const half = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
      if (half <= 0) continue;
      R(g, cx - half, cy + dy, half * 2 + 1, 1, color);
    }
  }

  function dither(g, x, y, w, h, color, prob, rand) {
    g.fillStyle = color;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        if (rand() < prob) g.fillRect(x + i, y + j, 1, 1);
      }
    }
  }

  function shadow(g, cx, baseY, rx, ry) {
    g.fillStyle = 'rgba(18,16,24,0.20)';
    for (let dy = -ry; dy <= ry; dy++) {
      const half = Math.floor(Math.sqrt(Math.max(0, rx * rx - (dy * rx / ry) * (dy * rx / ry))));
      g.fillRect(cx - half, baseY + dy, half * 2, 1);
    }
  }

  // ---------------------------------------------------------- ground
  function cobble(g, x, y, rand) {
    R(g, x, y, 16, 16, P.stoneMid);
    for (let row = 0; row < 5; row++) {
      const off = (row % 2) * 4;
      for (let col = -1; col < 4; col++) {
        const bx = x + off + col * 8;
        const by = y + row * 3 + 1;
        const tones = [P.stone, P.stoneLight, P.stoneMid, '#c8bea7', '#b7ad96'];
        R(g, bx + 1, by, 7, 2, tones[Math.floor(rand() * tones.length)]);
      }
    }
    // joints
    g.fillStyle = P.stoneLine;
    for (let row = 0; row <= 5; row++) g.fillRect(x, y + row * 3, 16, 1);
    dither(g, x, y, 16, 16, P.stoneDeep, 0.05, rand);
  }

  function slab(g, x, y, rand) {
    R(g, x, y, 16, 16, P.stoneLight);
    R(g, x + 1, y + 1, 7, 7, P.stone);
    R(g, x + 9, y + 1, 6, 7, '#d7cdb6');
    R(g, x + 1, y + 9, 7, 6, '#d0c6af');
    R(g, x + 9, y + 9, 6, 6, P.stoneMid);
    g.fillStyle = '#b9ae97';
    g.fillRect(x, y + 8, 16, 1);
    g.fillRect(x + 8, y, 1, 16);
    dither(g, x, y, 16, 16, '#a79b83', 0.04, rand);
  }

  function sidewalk(g, x, y, rand) {
    R(g, x, y, 16, 16, '#cdc5b1');
    R(g, x, y, 8, 8, '#d5cdb9'); R(g, x + 8, y, 8, 8, '#c9c0ac');
    R(g, x, y + 8, 8, 8, '#c9c0ac'); R(g, x + 8, y + 8, 8, 8, '#d1c9b5');
    g.fillStyle = '#b4aa94';
    g.fillRect(x, y + 8, 16, 1); g.fillRect(x + 8, y, 1, 16);
    dither(g, x, y, 16, 16, '#b8ae98', 0.05, rand);
  }

  function asphalt(g, x, y, rand) {
    R(g, x, y, 16, 16, P.road);
    dither(g, x, y, 16, 16, P.roadLight, 0.10, rand);
    dither(g, x, y, 16, 16, P.roadDark, 0.10, rand);
    if (rand() < 0.05) R(g, x + Math.floor(rand() * 12), y + Math.floor(rand() * 12), 3, 1, '#3b3b44');
  }

  function grass(g, x, y, rand) {
    R(g, x, y, 16, 16, P.grass);
    dither(g, x, y, 16, 16, P.grassMid, 0.35, rand);
    dither(g, x, y, 16, 16, P.grassDark, 0.12, rand);
    dither(g, x, y, 16, 16, P.grassLight, 0.10, rand);
    if (rand() < 0.25) {
      const bx = x + 2 + Math.floor(rand() * 12), by = y + 3 + Math.floor(rand() * 10);
      R(g, bx, by - 1, 1, 2, P.grassLight);
      R(g, bx + 1, by, 1, 1, P.grassLight);
    }
  }

  function gravel(g, x, y, rand) {
    R(g, x, y, 16, 16, '#b3a184');
    dither(g, x, y, 16, 16, '#9c8b6f', 0.22, rand);
    dither(g, x, y, 16, 16, '#c4b294', 0.18, rand);
  }

  function water(g, x, y, rand) {
    R(g, x, y, 16, 16, P.water);
    dither(g, x, y, 16, 16, P.waterDark, 0.16, rand);
    if (rand() < 0.5) R(g, x + 2, y + 4 + Math.floor(rand() * 8), 6, 1, P.waterLight);
    if (rand() < 0.3) R(g, x + 8, y + 9 + Math.floor(rand() * 5), 5, 1, '#9cc4ca');
  }

  function marble(g, x, y, rand) {
    const a = ((x / 16) + (y / 16)) % 2 === 0;
    R(g, x, y, 16, 16, a ? '#d9d1bd' : '#c4bba6');
    g.fillStyle = a ? '#c3baa5' : '#b2a891';
    g.fillRect(x, y + 15, 16, 1); g.fillRect(x + 15, y, 1, 16);
    dither(g, x, y, 16, 16, a ? '#c8bfa9' : '#b8ae97', 0.06, rand);
  }

  function wood(g, x, y, rand) {
    R(g, x, y, 16, 16, '#6f4c2e');
    for (let row = 0; row < 4; row++) {
      const c = row % 2 ? '#73502f' : '#664426';
      R(g, x, y + row * 4, 16, 3, c);
      R(g, x, y + row * 4 + 3, 16, 1, '#4a3019');
    }
    dither(g, x, y, 16, 16, '#7d5836', 0.10, rand);
  }

  function carpet(g, x, y) {
    R(g, x, y, 16, 16, '#7a2b2d');
    R(g, x, y, 16, 1, '#9a3e3c');
    dither(g, x, y, 16, 16, '#5c1f22', 0.12, rng(x * 3 + y));
    PX(g, x + 8, y + 8, '#a34a45');
  }

  function voidTile(g, x, y) { R(g, x, y, 16, 16, '#1a1622'); }

  // ---------------------------------------------------------- decals
  function crosswalk(g, x, y, w, h, vertical) {
    g.fillStyle = 'rgba(238,232,214,0.78)';
    if (vertical) {
      for (let i = 2; i < h - 2; i += 10) g.fillRect(x + 3, y + i, w - 6, 5);
    } else {
      for (let i = 2; i < w - 2; i += 10) g.fillRect(x + i, y + 3, 5, h - 6);
    }
    g.fillStyle = 'rgba(90,84,70,0.20)';
    for (let i = 0; i < (vertical ? 40 : 60); i++) {
      g.fillRect(x + 2 + ((i * 37) % (w - 4)), y + 2 + ((i * 53) % (h - 4)), 1, 1);
    }
  }

  function manhole(g, cx, cy) {
    // a round cast-iron cover that reads as ground detail, not a floating object
    R(g, cx - 5, cy - 3, 11, 7, '#b3a992');       // recessed rim shadow
    R(g, cx - 6, cy - 2, 13, 5, '#b3a992');
    R(g, cx - 4, cy - 3, 9, 7, '#4a4a53');
    R(g, cx - 5, cy - 2, 11, 5, '#4a4a53');
    R(g, cx - 3, cy - 2, 7, 5, '#565660');
    R(g, cx - 2, cy - 1, 5, 3, '#60606b');
    PX(g, cx - 1, cy - 1, '#7a7a86');
    R(g, cx - 2, cy + 1, 1, 1, '#3c3c45');
    R(g, cx, cy + 1, 1, 1, '#3c3c45');
    R(g, cx + 2, cy + 1, 1, 1, '#3c3c45');
    R(g, cx - 3, cy, 1, 1, '#3c3c45');
    R(g, cx + 3, cy, 1, 1, '#3c3c45');
  }

  function drain(g, x, y) {
    R(g, x, y, 10, 5, '#37373f');
    R(g, x + 1, y + 1, 8, 3, '#54545e');
    R(g, x + 2, y + 1, 1, 3, '#2c2c33');
    R(g, x + 5, y + 1, 1, 3, '#2c2c33');
  }

  function tramLine(g, x0, y0, y1, gauge) {
    gauge = gauge || 26;
    const x1 = x0 + gauge;
    for (let y = y0; y < y1; y += 8) {
      R(g, x0 - 7, y, gauge + 12, 3, '#5a4a3b');
      R(g, x0 - 7, y, gauge + 12, 1, '#6d5a47');
    }
    [x0, x1].forEach((rx) => {
      R(g, rx - 1, y0, 3, y1 - y0, '#6f737c');
      R(g, rx, y0, 1, y1 - y0, '#c9ccd2');
      R(g, rx - 2, y0, 1, y1 - y0, '#3d3f47');
    });
    R(g, x0 + 6, y0, 1, y1 - y0, '#5c6068');
    R(g, x1 - 7, y0, 1, y1 - y0, '#5c6068');
  }

  function groundText(g, text, x, y, rotate, color) {
    const w = Font.width(text, 2) + 4;
    const t = make(w, 20);
    R(t.g, 0, 0, w, 20, 'rgba(0,0,0,0)');
    Font.draw(t.g, text, 2, 2, color || 'rgba(245,240,225,0.55)', 2);
    g.save();
    g.translate(x, y);
    if (rotate) g.rotate(rotate);
    g.drawImage(t.c, 0, 0);
    g.restore();
  }

  // ---------------------------------------------------------- props
  function tree(seed, size) {
    const rand = rng(seed);
    const big = size === 2;
    const w = big ? 76 : size === 1 ? 60 : 44;
    const h = big ? 88 : size === 1 ? 72 : 56;
    const { c, g } = make(w, h);
    const cx = Math.floor(w / 2);
    const base = h - 3;
    shadow(g, cx, base, big ? 20 : 14, 5);
    // trunk
    const th = big ? 24 : size === 1 ? 20 : 15;
    R(g, cx - 2, base - th, 5, th, P.bark);
    R(g, cx - 3, base - th + 2, 1, th, P.barkDark);
    R(g, cx + 2, base - th + 2, 1, th, '#8a6340');
    R(g, cx - 3, base - 2, 7, 2, P.barkDark);
    // canopy blobs
    const cy = base - th - (big ? 20 : 14);
    const rad = big ? 26 : size === 1 ? 21 : 16;
    blob(g, cx, cy + 6, rad, P.leafDark);
    blob(g, cx - 7, cy - 2, rad - 5, P.leafMid);
    blob(g, cx + 8, cy + 0, rad - 6, P.leaf);
    blob(g, cx - 3, cy - 9, rad - 8, P.leaf);
    blob(g, cx - 9, cy - 7, Math.floor(rad / 2), P.leafLight);
    blob(g, cx + 5, cy - 6, Math.floor(rad / 3), P.leafLight);
    // leaf texture
    dither(g, cx - rad, cy - rad + 2, rad * 2, rad * 2, P.leafDark, 0.10, rand);
    dither(g, cx - rad, cy - rad + 2, rad * 2, rad * 2, P.leafLight, 0.07, rand);
    // rim highlights
    for (let i = 0; i < 22; i++) {
      const a = rand() * Math.PI * 2, rr = rad + 6 + rand() * 6;
      PX(g, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.85 + 6, rand() < 0.5 ? P.leaf : P.leafDark);
    }
    return { c, ax: cx, ay: base };
  }

  function hedge(cells) {
    const w = cells * 16;
    const { c, g } = make(w, 24);
    const h = 24;
    shadow(g, w / 2, h - 2, w / 2, 3);
    R(g, 0, 8, w, 14, P.hedge);
    R(g, 0, 8, w, 3, P.hedgeLight);
    R(g, 0, 20, w, 3, P.hedgeDark);
    for (let x = 0; x < w; x += 2) {
      const r = rng(x * 71 + 5);
      R(g, x, 8 + Math.floor(r() * 3), 2, 1, P.hedgeLight);
      if (r() < 0.5) PX(g, x + 1, 12 + Math.floor(r() * 8), P.hedgeDark);
      if (r() < 0.3) PX(g, x, 11 + Math.floor(r() * 7), '#5b9349');
    }
    R(g, 0, 7, w, 1, '#6aa055');
    return { c, ax: w / 2, ay: h - 2 };
  }

  function lamp() {
    const { c, g } = make(44, 86);
    const cx = 22, base = 84;
    shadow(g, cx, base, 8, 3);
    R(g, cx - 3, base - 6, 7, 6, '#2f3a34');
    R(g, cx - 2, base - 3, 5, 2, '#43524a');
    R(g, cx - 1, 16, 2, base - 20, '#39453e');
    R(g, cx, 16, 1, base - 20, '#5b6a60');
    // base rings
    R(g, cx - 3, base - 9, 7, 2, '#3d4a42');
    // arms
    const arms = [-14, -8, 8, 14];
    arms.forEach((dx, i) => {
      const y = 22 + (i === 1 || i === 2 ? 0 : 5);
      R(g, Math.min(cx, cx + dx), y, Math.abs(dx), 2, '#39453e');
      R(g, cx + dx - 2, y, 4, 4, '#3d4a42');
      // lamp head
      R(g, cx + dx - 3, y + 3, 6, 4, '#2f3a34');
      R(g, cx + dx - 2, y + 4, 4, 2, '#f6e3a8');
      R(g, cx + dx - 1, y + 3, 2, 1, '#fff4cc');
    });
    // center top finial
    R(g, cx - 2, 12, 4, 4, '#3d4a42');
    R(g, cx - 1, 8, 2, 4, '#39453e');
    R(g, cx, 6, 1, 2, P.goldDark);
    return { c, ax: cx, ay: base };
  }

  function bench() {
    const { c, g } = make(34, 22);
    const base = 20;
    shadow(g, 17, base, 14, 2);
    R(g, 3, base - 8, 3, 8, '#3a3a42');
    R(g, 28, base - 8, 3, 8, '#3a3a42');
    R(g, 1, base - 10, 32, 3, '#8a6138');
    R(g, 1, base - 6, 32, 3, '#7a5430');
    R(g, 2, base - 17, 30, 3, '#8a6138');
    R(g, 2, base - 14, 30, 2, '#6d4a2a');
    R(g, 3, base - 12, 2, 6, '#4a4a54');
    R(g, 29, base - 12, 2, 6, '#4a4a54');
    return { c, ax: 17, ay: base };
  }

  function bin() {
    const { c, g } = make(12, 18);
    const base = 17;
    shadow(g, 6, base, 4, 2);
    R(g, 2, 4, 8, 12, '#38453d');
    R(g, 3, 5, 3, 10, '#4c5c50');
    R(g, 1, 2, 10, 3, '#2b352f');
    R(g, 4, 1, 4, 1, '#5b6b5f');
    return { c, ax: 6, ay: base };
  }

  function bollard() {
    const { c, g } = make(8, 14);
    R(g, 3, 2, 2, 10, '#3b3b44');
    R(g, 3, 2, 1, 10, '#5e5e6a');
    R(g, 2, 10, 4, 3, '#2e2e36');
    R(g, 2, 1, 4, 2, '#4a4a55');
    return { c, ax: 4, ay: 13 };
  }

  function topiary() {
    const { c, g } = make(64, 46);
    const base = 44;
    shadow(g, 32, base, 26, 4);
    // planter
    R(g, 8, base - 10, 48, 10, '#b0a58d');
    R(g, 9, base - 12, 46, 3, '#c7bca2');
    R(g, 8, base - 3, 48, 3, '#8e836d');
    R(g, 12, base - 9, 40, 1, '#93886f');
    dither(g, 12, base - 8, 40, 6, '#a2977f', 0.3, rng(9));
    // three clipped balls
    [[32, 22, 12], [19, 27, 8], [45, 27, 8]].forEach(([cx, cy, r]) => {
      blob(g, cx, cy, r, P.hedgeDark);
      blob(g, cx - 1, cy - 1, r - 1, P.hedge);
      blob(g, cx - 3, cy - 4, Math.max(2, r - 5), P.hedgeLight);
      dither(g, cx - r, cy - r, r * 2, r * 2, P.hedgeDark, 0.12, rng(cx * 7));
    });
    return { c, ax: 32, ay: base };
  }

  function statue() {
    const { c, g } = make(46, 76);
    const base = 74;
    shadow(g, 23, base, 16, 4);
    // pedestal
    R(g, 8, base - 16, 30, 16, '#b8ae96');
    R(g, 7, base - 19, 32, 4, '#cdc4ac');
    R(g, 8, base - 16, 2, 16, '#9c927b');
    R(g, 12, base - 13, 22, 1, '#8f8570');
    R(g, 12, base - 10, 22, 1, '#8f8570');
    // bronze figure
    const bx = 23;
    R(g, bx - 7, base - 44, 14, 10, P.bronze);       // coat
    R(g, bx - 6, base - 48, 12, 6, P.bronze);
    R(g, bx - 4, base - 53, 8, 7, P.bronzeLight);    // head
    R(g, bx - 5, base - 54, 10, 3, P.bronze);        // hat
    R(g, bx + 4, base - 47, 10, 3, P.bronze);        // outstretched arm
    R(g, bx + 12, base - 49, 4, 5, P.bronzeLight);   // hand / scroll
    R(g, bx - 8, base - 35, 16, 19, P.bronze);       // legs/coat
    R(g, bx - 6, base - 35, 4, 18, P.bronzeLight);
    PX(g, bx - 2, base - 50, '#2f4433'); PX(g, bx + 2, base - 50, '#2f4433');
    return { c, ax: 23, ay: base };
  }

  function infoBoard() {
    const { c, g } = make(38, 50);
    const base = 48;
    shadow(g, 19, base, 12, 3);
    R(g, 6, base - 30, 3, 30, '#3d4a42');
    R(g, 29, base - 30, 3, 30, '#3d4a42');
    R(g, 4, base - 44, 30, 22, '#3b4a3e');
    R(g, 6, base - 42, 26, 18, '#cbbf9c');
    // tiny map
    R(g, 8, base - 40, 22, 14, '#cdc4a8');
    R(g, 10, base - 38, 8, 4, '#94a37a');
    R(g, 18, base - 32, 10, 5, '#a8b088');
    R(g, 12, base - 28, 5, 5, '#b7a98c');
    R(g, 19, base - 39, 2, 12, '#8f8a76');
    R(g, 8, base - 30, 18, 1, '#8f8a76');
    PX(g, 20, base - 35, '#c8443c');
    R(g, 5, base - 46, 28, 3, '#2f3a33');
    R(g, 7, base - 8, 1, 8, '#3d4a42');
    R(g, 30, base - 8, 1, 8, '#3d4a42');
    return { c, ax: 19, ay: base };
  }

  function flag(std) {
    const { c, g } = make(12, 90);
    const base = 88;
    shadow(g, 4, base, 5, 2);
    R(g, 3, 6, 2, base - 10, '#8b8b95');
    R(g, 3, 6, 1, base - 10, '#c2c2cc');
    R(g, 1, base - 4, 6, 3, '#5e5e68');
    R(g, 2, 2, 4, 3, P.goldDash || '#d6b45a');
    if (std !== false) {
      // cloth (approx size 22x14) to the right of pole, 3 stripes
      const fy = 12;
      for (let i = 0; i < 22; i++) {
        const wave = Math.round(Math.sin(i * 0.35) * 1.5);
        R(g, 5 + i, fy + wave, 1, 4, P.flagRed);
        R(g, 5 + i, fy + 4 + wave, 1, 4, P.flagWhite);
        R(g, 5 + i, fy + 8 + wave, 1, 4, P.flagGreen);
      }
    }
    return { c, ax: 4, ay: base };
  }

  function tramStop() {
    const { c, g } = make(88, 62);
    const base = 60;
    shadow(g, 34, base, 30, 4);
    // shelter
    R(g, 10, base - 34, 3, 34, '#4a4a55');
    R(g, 56, base - 34, 3, 34, '#4a4a55');
    R(g, 4, base - 38, 62, 4, '#39424a');
    R(g, 8, base - 36, 54, 2, '#6f7f86');
    // glass back
    g.fillStyle = 'rgba(160,200,210,0.34)';
    g.fillRect(13, base - 32, 40, 28);
    g.fillStyle = 'rgba(220,240,245,0.22)';
    g.fillRect(15, base - 30, 8, 24);
    R(g, 13, base - 32, 40, 1, '#8ba3a8');
    R(g, 13, base - 5, 40, 1, '#8ba3a8');
    // bench inside
    R(g, 16, base - 12, 24, 2, '#8a6b42');
    R(g, 18, base - 10, 2, 6, '#3d3d45');
    R(g, 36, base - 10, 2, 6, '#3d3d45');
    // sign, wide enough for the whole word
    R(g, 49, base - 52, 2, 18, '#4a4a55');
    R(g, 24, base - 58, 51, 10, '#20303c');
    R(g, 25, base - 57, 49, 1, '#4c6572');
    Font.draw(g, 'VILLAMOS', 26, base - 55, '#dfe7cf', 1);
    return { c, ax: 34, ay: base };
  }

  function cafeTable(parasol) {
    const { c, g } = make(40, 58);
    const base = 56;
    shadow(g, 20, base, 12, 3);
    if (parasol) {
      R(g, 19, 10, 2, base - 14, '#7c6a52');
      // canopy
      for (let i = 0; i < 30; i++) {
        const y = 8 + Math.floor(Math.abs(i - 15) * 0.32);
        R(g, 5 + i, y, 1, 2, i % 4 < 2 ? '#efe4c8' : '#d9c9a4');
      }
      R(g, 5, 8, 30, 2, '#efe4c8');
      R(g, 4, 9, 32, 1, '#c2b294');
      R(g, 19, 5, 2, 3, '#a8926a');
    }
    R(g, 8, base - 14, 24, 3, '#efe8d6');
    R(g, 8, base - 11, 24, 1, '#c9bfa8');
    R(g, 19, base - 10, 2, 10, '#6d6d78');
    R(g, 15, base - 2, 10, 2, '#55555f');
    // cup
    R(g, 16, base - 18, 4, 4, '#f6f2e6');
    R(g, 20, base - 17, 2, 2, '#f6f2e6');
    return { c, ax: 20, ay: base };
  }

  function chalkboard() {
    const { c, g } = make(18, 24);
    const base = 22;
    R(g, 2, 4, 14, 16, '#6b4a2f');
    R(g, 3, 5, 12, 14, '#2f3a34');
    R(g, 4, 7, 8, 1, '#d9d3c2');
    R(g, 4, 10, 9, 1, '#c9c3b2');
    R(g, 4, 13, 6, 1, '#c9c3b2');
    R(g, 4, 15, 7, 1, '#e8b84b');
    R(g, 5, 19, 2, 3, '#4e3521'); R(g, 11, 19, 2, 3, '#4e3521');
    return { c, ax: 9, ay: base };
  }

  function bikeRack() {
    const { c, g } = make(26, 16);
    const base = 14;
    shadow(g, 13, base, 10, 2);
    R(g, 2, 3, 2, 11, '#5b5b66'); R(g, 22, 3, 2, 11, '#5b5b66');
    R(g, 2, 3, 22, 2, '#6d6d78');
    R(g, 6, 5, 2, 9, '#4a4a55'); R(g, 18, 5, 2, 9, '#4a4a55');
    // bicycle hint
    R(g, 6, 9, 8, 1, '#3d3d47');
    return { c, ax: 13, ay: base };
  }

  function flowerBed() {
    const { c, g } = make(36, 18);
    const base = 16;
    R(g, 1, base - 8, 34, 8, '#8a7f68');
    R(g, 1, base - 9, 34, 2, '#a79b82');
    R(g, 3, base - 7, 30, 4, '#3f6d2e');
    const cols = ['#d9534f', '#e8b84b', '#e07a9a', '#f0e6c8'];
    for (let i = 4; i < 32; i += 3) {
      PX(g, i, base - 7, cols[i % cols.length]);
      PX(g, i + 1, base - 8, cols[(i + 2) % cols.length]);
    }
    return { c, ax: 18, ay: base };
  }

  function pigeon(seed) {
    const { c, g } = make(10, 8);
    R(g, 2, 3, 6, 4, '#7d8492');
    R(g, 2, 3, 4, 2, '#9aa2b0');
    R(g, 6, 1, 4, 3, '#77808f');
    R(g, 8, 2, 2, 1, '#5d6573');
    PX(g, 9, 2, '#c28b3e');
    PX(g, 4, 3, '#3f4450');
    R(g, 3, 7, 1, 1, '#c28b3e'); R(g, 6, 7, 1, 1, '#c28b3e');
    return { c, ax: 5, ay: 7 };
  }

  // ---------------------------------------------------------- tram
  function tram() {
    const { c, g } = make(34, 132);
    const w = 34, h = 132;
    shadow(g, 17, h - 4, 16, 5);
    // two cars with a joint
    R(g, 3, 2, 28, h - 8, P.tram);
    R(g, 4, 3, 26, h - 10, '#f2ecdc');
    R(g, 3, 2, 4, h - 8, P.tramShade);
    R(g, 27, 2, 4, h - 8, '#bdb6a4');
    // roof line
    R(g, 8, 6, 18, h - 16, P.tramRoof);
    R(g, 10, 8, 14, h - 20, '#aab0b8');
    // car split
    R(g, 3, 66, 28, 3, '#6d737c');
    R(g, 4, 67, 26, 1, '#4e535b');
    // windows along the roof (top-down skylights)
    for (let y = 16; y < 58; y += 12) {
      R(g, 10, y, 14, 6, '#8fb3c2');
      R(g, 10, y, 14, 1, '#d7ecf2');
    }
    for (let y = 80; y < 118; y += 12) {
      R(g, 10, y, 14, 6, '#8fb3c2');
      R(g, 10, y, 14, 1, '#d7ecf2');
    }
    // pantograph
    R(g, 15, 70, 2, 12, '#4c4c55');
    R(g, 8, 74, 18, 2, '#5e5e68');
    R(g, 12, 70, 10, 2, '#6d6d78');
    // yellow band
    R(g, 4, 62, 26, 2, P.tramYellow);
    R(g, 4, 120, 26, 2, P.tramYellow);
    // destination board
    R(g, 8, 4, 18, 4, '#22262e');
    Font.draw(g, '2', 16, 4, '#f0d36a', 1);
    // headlights (bottom = south end)
    R(g, 7, h - 10, 4, 3, '#f7e6a0');
    R(g, 23, h - 10, 4, 3, '#f7e6a0');
    R(g, 6, h - 11, 6, 1, '#3a3a42');
    R(g, 22, h - 11, 6, 1, '#3a3a42');
    return { c, ax: 17, ay: h - 4 };
  }

  // ---------------------------------------------------------- buildings
  function windowPane(g, x, y, w, h, trim) {
    R(g, x - 1, y - 1, w + 2, h + 2, trim || P.creamShade);
    R(g, x, y, w, h, P.glassNight);
    R(g, x, y, w, Math.max(1, Math.floor(h / 2)), P.glassDark);
    R(g, x + 1, y + 1, Math.max(1, Math.floor(w / 3)), Math.max(1, Math.floor(h / 3)), '#6f8a99');
    R(g, x + w - 3, y + h - 4, 2, 2, '#a9c2cd');
    R(g, x + Math.floor(w / 2), y, 1, h, trim || P.creamShade);
    R(g, x, y + Math.floor(h / 2), w, 1, trim || P.creamShade);
    R(g, x - 2, y + h + 1, w + 4, 2, '#a89a7d');
  }

  function facade(spec) {
    const w = spec.w * 16;
    const floors = spec.floors || 3;
    const roofH = 14;
    const floorH = 28;
    const groundH = 36;
    const h = roofH + floors * floorH + groundH + 4;
    const { c, g } = make(w, h);
    const wall = spec.wall || WALLS[(spec.seed || 0) % WALLS.length];
    const trim = spec.trim || '#efe4cb';
    const roof = spec.roof || P.roof;
    const rand = rng((spec.seed || 1) * 977 + 13);

    // wall + shading
    R(g, 0, roofH, w, h - roofH, wall);
    R(g, w - 14, roofH, 14, h - roofH, 'rgba(60,45,30,0.13)');
    dither(g, 0, roofH, w, 6, 'rgba(255,250,235,0.16)', 0.5, rand);
    // roof strip
    R(g, 0, 0, w, roofH, '#5e382a');
    R(g, 0, 0, w, 4, roof);
    R(g, 0, 4, w, roofH - 4, roof);
    for (let x = 0; x < w; x += 5) {
      R(g, x, 5, 3, 1, '#b06a4a');
      R(g, x, 7, 2, 1, P.roofDark);
    }
    R(g, 0, roofH - 5, w, 3, '#e6dac0');
    R(g, 0, roofH - 2, w, 2, '#b6a888');

    // upper floors
    for (let f = 0; f < floors; f++) {
      const y0 = roofH + f * floorH;
      // cornice between floors
      if (f > 0) { R(g, 0, y0, w, 2, '#dbcfb5'); R(g, 0, y0 + 2, w, 1, '#b3a688'); }
      const count = Math.max(2, Math.floor(w / 34));
      const gap = w / count;
      for (let i = 0; i < count; i++) {
        const wx = Math.floor(i * gap + gap / 2 - 7);
        const wy = y0 + 9;
        const variant = Math.floor(rand() * 4);
        if (variant === 3 && spec.balcony) {
          // balcony door
          windowPane(g, wx, wy - 2, 13, 20, trim);
          R(g, wx - 3, wy + 19, 19, 3, '#3d3d45');
          R(g, wx - 3, wy + 16, 19, 3, '#5b5b66');
          R(g, wx - 2, wy + 14, 1, 4, '#5b5b66');
          R(g, wx + 16, wy + 14, 1, 4, '#5b5b66');
        } else {
          windowPane(g, wx, wy, 13, 16, trim);
          if (rand() < 0.4) {
            // flower box
            R(g, wx - 1, wy + 17, 15, 3, '#6b4a2f');
            for (let k = 0; k < 5; k++) PX(g, wx + 1 + k * 3, wy + 16, ['#d9534f', '#e8b84b', '#e07a9a'][k % 3]);
          }
        }
      }
      // string course
      R(g, 0, y0 + floorH - 3, w, 1, 'rgba(120,100,70,0.25)');
    }

    // ground floor
    const gy = roofH + floors * floorH;
    R(g, 0, gy, w, groundH, '#b9a98d');
    R(g, 0, gy, w, 4, '#8f7f66');
    dither(g, 0, gy + 4, w, groundH - 4, '#a89878', 0.25, rand);
    R(g, 0, h - 7, w, 7, '#6e6250');

    // shopfronts
    const shops = Math.max(1, Math.round(w / 96));
    const sw = w / shops;
    for (let s = 0; s < shops; s++) {
      const sx = Math.round(s * sw + 8);
      const ww = Math.round(sw - 22);
      const wy = gy + 12;
      R(g, sx - 2, wy - 2, ww + 4, 28, '#4a3a2a');
      R(g, sx, wy, ww, 24, '#5f7f8c');
      R(g, sx, wy, ww, 8, '#7697a4');
      R(g, sx + 2, wy + 2, Math.floor(ww / 3), 18, 'rgba(220,240,245,0.35)');
      R(g, sx + Math.floor(ww / 2), wy, 1, 24, '#3f3a33');
      R(g, sx, wy + 14, ww, 1, '#3f3a33');
      // door
      const dx = sx + ww + 3;
      if (dx + 12 < w - 4) {
        R(g, dx, wy + 4, 11, 24, '#5a4027');
        R(g, dx + 1, wy + 5, 9, 22, '#6f4f31');
        R(g, dx + 6, wy + 19, 1, 1, P.gold);
      }
    }
    // shop sign band
    R(g, 0, gy + 3, w, 9, '#3b3a34');
    R(g, 0, gy + 3, w, 1, '#5c5b52');
    if (spec.name) {
      Font.draw(g, spec.name, w / 2 + 1, gy + 3, '#d8cfb8', 1, { align: 'center', shadow: '#23221e' });
    }

    // wall lamps
    for (let x = 24; x < w - 20; x += 64) {
      R(g, x, gy - 10, 2, 4, '#3d3d45');
      R(g, x - 2, gy - 6, 6, 3, '#3d3d45');
      R(g, x - 1, gy - 5, 4, 2, '#f7e6a0');
    }

    // drainpipes
    for (let x = 10; x < w - 8; x += 52) {
      R(g, x, roofH + 2, 2, h - roofH - 10, 'rgba(80,65,45,0.35)');
    }

    // outline
    R(g, 0, 0, 1, h, '#3a3026');
    R(g, w - 1, 0, 1, h, '#3a3026');

    return { c, ax: w / 2, ay: h };
  }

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

  function mall() {
    const w = 20 * 16, h = 168;
    const { c, g } = make(w, h);
    const base = h - 4;
    const glass = '#7c9fae';
    // roof band
    R(g, 0, 0, w, 22, '#c9c2b4');
    R(g, 0, 0, w, 5, '#e6e1d4');
    R(g, 0, 17, w, 5, '#8f887b');
    // body
    R(g, 0, 22, w, h - 26, '#cfc9bd');
    // glass curtain wall
    R(g, 10, 30, w - 20, h - 60, glass);
    for (let x = 10; x < w - 10; x += 16) {
      R(g, x, 30, 2, h - 60, '#5d6f77');
      R(g, x + 2, 30, 1, h - 60, 'rgba(230,245,250,0.35)');
    }
    for (let y = 30; y < h - 30; y += 18) {
      R(g, 10, y, w - 20, 2, '#5d6f77');
      R(g, 10, y + 2, w - 20, 1, 'rgba(230,245,250,0.25)');
    }
    // entrance
    R(g, w / 2 - 52, h - 62, 104, 58, '#3f4f58');
    R(g, w / 2 - 48, h - 58, 96, 52, '#87adb8');
    R(g, w / 2 - 1, h - 58, 2, 52, '#39454c');
    R(g, w / 2 - 52, h - 64, 104, 5, '#2f3a41');
    R(g, w / 2 - 46, h - 66, 92, 3, '#8a9aa0');
    // sign + logo
    R(g, w / 2 - 92, 46, 184, 22, '#2c333a');
    R(g, w / 2 - 92, 46, 184, 2, '#4b555d');
    Font.draw(g, 'FORUM DEBRECEN', w / 2 + 8, 53, '#f1e6c8', 1, { align: 'center', shadow: '#141a1e' });
    blob(g, w / 2 - 78, 57, 8, '#e8b84b');
    Font.draw(g, 'F', w / 2 - 80, 54, '#2c333a', 1);
    // canopy
    R(g, w / 2 - 60, h - 74, 120, 6, '#3d454b');
    R(g, w / 2 - 60, h - 74, 120, 2, '#9aa4a8');
    // roof units
    R(g, 40, 6, 22, 10, '#a9a396');
    R(g, w - 70, 6, 30, 10, '#a9a396');
    R(g, 0, h - 4, w, 4, '#7b7365');
    return { c, ax: w / 2, ay: base };
  }

  function theatre() {
    const w = 20 * 16, h = 200;
    const { c, g } = make(w, h);
    const base = h - 4;
    // roof / attic
    R(g, 0, 0, w, 30, '#d8c9a9');
    R(g, 0, 0, w, 5, '#efe3c7');
    g.fillStyle = '#d8c9a9';
    for (let i = 0; i < 26; i++) {
      const half = Math.round((26 - i) * 5.5);
      g.fillRect(w / 2 - half, 30 - i, half * 2, 1);
    }
    R(g, 0, 26, w, 6, '#c0ad8b');
    // facade
    R(g, 0, 32, w, h - 36, '#e6d7b6');
    R(g, 0, 32, w, 2, '#f4e8cb');
    dither(g, 0, 40, w, h - 50, '#dccaa4', 0.12, rng(44));
    // columns
    for (let i = 0; i < 5; i++) {
      const x = 26 + i * 72;
      R(g, x, 44, 18, h - 92, '#efe1c0');
      R(g, x + 1, 44, 4, h - 92, '#faf0d6');
      R(g, x + 13, 44, 4, h - 92, '#cbb68f');
      R(g, x - 3, 38, 24, 8, '#d6c29a');
      R(g, x - 3, h - 54, 24, 8, '#d6c29a');
      R(g, x - 5, h - 48, 28, 5, '#c0aa80');
    }
    // arches / windows between columns
    for (let i = 0; i < 4; i++) {
      const x = 54 + i * 72;
      R(g, x, 62, 36, 52, '#4a4238');
      R(g, x + 3, 65, 30, 46, '#33404a');
      for (let k = 0; k < 18; k++) {
        const half = Math.round(Math.sqrt(Math.max(0, 324 - k * k)));
        R(g, x + 18 - half, 62 - k, half * 2, 1, '#e6d7b6');
      }
      R(g, x + 3, 65, 30, 4, '#5e6f78');
      R(g, 0, 0, 0, 0, '#000');
    }
    // marquee
    R(g, 40, 124, w - 80, 26, '#3a3330');
    R(g, 44, 128, w - 88, 18, '#f3e2b8');
    Font.draw(g, 'CSOKONAI SZINHAZ', w / 2, 132, '#5a3a2a', 1, { align: 'center' });
    for (let x = 46; x < w - 46; x += 10) PX(g, x, 122, '#f7e6a0');
    // entrance doors
    R(g, w / 2 - 54, h - 62, 108, 58, '#4a3a2c');
    R(g, w / 2 - 48, h - 56, 96, 52, '#5f4732');
    R(g, w / 2 - 1, h - 56, 2, 52, '#3d2c1e');
    // steps
    R(g, w / 2 - 74, h - 12, 148, 6, '#cfc2a4');
    R(g, w / 2 - 82, h - 6, 164, 6, '#b7aa8c');
    // outline base
    R(g, 0, h - 4, w, 4, '#7a6c56');
    return { c, ax: w / 2, ay: base };
  }

  function cafeHouse() {
    const spec = facade({ w: 8, floors: 2, seed: 5, wall: '#e2cf9e', roof: '#8f4d36', name: 'BLACK SHEEP' });
    const w = spec.c.width, h = spec.c.height;
    const { c, g } = make(w, h);
    g.drawImage(spec.c, 0, 0);
    // striped awning over the shopfront, below the BLACK SHEEP sign band
    const ay = h - 28;
    for (let x = 0; x < w; x += 8) {
      R(g, x, ay, 8, 13, ((x / 8) | 0) % 2 ? '#3f6b47' : '#f1e7cc');
      R(g, x, ay + 13, 8, 2, ((x / 8) | 0) % 2 ? '#2f5537' : '#d9cba9');
    }
    R(g, 0, ay, w, 2, '#2f3a33');
    for (let x = 4; x < w; x += 16) R(g, x, ay + 15, 2, 3, '#2f5537');
    return { c, ax: w / 2, ay: h };
  }

  // church interior north wall (front elevation)
  function churchWall(wpx) {
    const h = 104;
    const { c, g } = make(wpx, h);
    R(g, 0, 0, wpx, h, '#e8d9b8');
    R(g, 0, 0, wpx, 6, '#c6b389');
    // upper arch band
    R(g, 0, 6, wpx, 3, '#d7c49c');
    dither(g, 0, 10, wpx, h - 12, '#ddcca9', 0.18, rng(77));
    // pilasters
    for (let x = 20; x < wpx; x += 96) {
      R(g, x, 10, 10, h - 10, '#efe2c4');
      R(g, x + 1, 10, 3, h - 10, '#f8f0d7');
      R(g, x + 7, 10, 3, h - 10, '#cbb78e');
      R(g, x - 2, 12, 14, 4, '#d8c59c');
    }
    // stained glass windows
    const colors = ['#a9535b', '#e0b451', '#5d8bb0', '#6f9c62', '#8f6aa8'];
    for (let i = 0; i < 5; i++) {
      const cx = 72 + i * 96;
      const top = 22, ww = 30, wh = 54;
      R(g, cx - ww / 2 - 4, top - 2, ww + 8, wh + 10, '#b9a47a');
      for (let k = 0; k < ww / 2; k++) {
        const half = Math.round(Math.sqrt(Math.max(0, (ww / 2) * (ww / 2) - k * k)));
        R(g, cx - half, top - 2 - k, half * 2, 1, '#b9a47a');
      }
      R(g, cx - ww / 2, top, ww, wh, '#2e3440');
      const rand = rng(500 + i * 31);
      for (let yy = 0; yy < wh; yy += 6) {
        for (let xx = 0; xx < ww; xx += 6) {
          R(g, cx - ww / 2 + xx + 1, top + yy + 1, 4, 4, colors[Math.floor(rand() * colors.length)]);
        }
      }
      // lead lines
      R(g, cx, top, 1, wh, '#242a32');
      for (let yy = 0; yy < wh; yy += 6) R(g, cx - ww / 2, top + yy, ww, 1, '#242a32');
      R(g, cx - ww / 2 - 3, top + wh + 2, ww + 6, 3, '#c9b68c');
    }
    // wainscot
    R(g, 0, h - 14, wpx, 14, '#c4ad80');
    R(g, 0, h - 14, wpx, 2, '#a08a60');
    for (let x = 0; x < wpx; x += 32) R(g, x, h - 12, 1, 12, '#ab9569');
    return { c, ax: 0, ay: 0 };
  }

  function pew() {
    const { c, g } = make(58, 22);
    const base = 20;
    shadow(g, 29, base, 24, 2);
    R(g, 2, base - 12, 54, 4, '#7d5836');
    R(g, 2, base - 8, 54, 3, '#6b4a2f');
    R(g, 2, base - 17, 54, 4, '#8a6140');
    R(g, 2, base - 17, 54, 1, '#a2764e');
    R(g, 4, base - 10, 3, 8, '#5a3d26');
    R(g, 51, base - 10, 3, 8, '#5a3d26');
    return { c, ax: 29, ay: base };
  }

  function altar() {
    const { c, g } = make(96, 62);
    const base = 60;
    shadow(g, 48, base, 38, 4);
    R(g, 8, 18, 80, 38, '#f0e5cb');
    R(g, 8, 18, 80, 3, '#fbf2dc');
    R(g, 8, 52, 80, 4, '#c3b28e');
    R(g, 14, 52, 68, 6, '#d8c8a4');
    R(g, 14, 26, 68, 20, '#8d2f33');
    R(g, 14, 26, 68, 2, '#b04a48');
    R(g, 46, 30, 4, 12, P.gold);
    R(g, 42, 34, 12, 4, P.gold);
    // candles
    [[24, 22], [32, 18], [68, 22], [76, 18]].forEach(([x, y]) => {
      R(g, x, y, 3, 12, '#f4ecd6');
      R(g, x, y - 3, 3, 3, '#ffe9a8');
      R(g, x + 1, y - 5, 1, 2, '#f7d67e');
    });
    return { c, ax: 48, ay: base };
  }

  function rope() {
    const { c, g } = make(10, 42);
    R(g, 4, 0, 2, 36, '#d9c08a');
    for (let y = 0; y < 36; y += 4) R(g, 4, y, 2, 1, '#b89a63');
    R(g, 3, 35, 4, 2, '#8a6b3f');
    R(g, 2, 37, 6, 4, '#b08a4f');
    return { c, ax: 5, ay: 41 };
  }

  function column() {
    const { c, g } = make(22, 70);
    const base = 68;
    shadow(g, 11, base, 8, 2);
    R(g, 5, 2, 12, 58, '#e6d9ba');
    R(g, 6, 2, 3, 58, '#f5ebd2');
    R(g, 14, 2, 3, 58, '#c9b78f');
    R(g, 2, 0, 18, 5, '#d6c49e');
    R(g, 2, 58, 18, 5, '#cdb993');
    R(g, 1, 63, 20, 5, '#bda985');
    return { c, ax: 11, ay: base };
  }

  function organ() {
    const { c, g } = make(110, 66);
    const base = 64;
    R(g, 0, 24, 110, 40, '#6b4a2f');
    R(g, 4, 28, 102, 32, '#543a26');
    const heights = [42, 50, 56, 58, 56, 50, 42];
    for (let i = 0; i < 7; i++) {
      const x = 12 + i * 13;
      R(g, x, 24 - heights[i], 9, heights[i], '#c8b07a');
      R(g, x, 24 - heights[i], 2, heights[i], '#e6d3a3');
      R(g, x + 7, 24 - heights[i], 2, heights[i], '#9a8254');
      R(g, x, 22 - heights[i], 9, 3, '#e0cc9a');
    }
    R(g, 0, 20, 110, 6, '#7d5836');
    R(g, 0, 20, 110, 2, '#9a7048');
    return { c, ax: 55, ay: base };
  }

  function stainedGlow() {
    const { c, g } = make(40, 66);
    const grad = g.createLinearGradient(0, 0, 0, 66);
    grad.addColorStop(0, 'rgba(255,232,160,0.30)');
    grad.addColorStop(1, 'rgba(255,232,160,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(20, 4); g.lineTo(36, 30); g.lineTo(32, 66); g.lineTo(8, 66); g.lineTo(4, 30); g.closePath();
    g.fill();
    return { c, ax: 20, ay: 66 };
  }

  // ---------------------------------------------------------- characters
  function drawPerson(g, px, py, dir, phase, o) {
    o = o || {};
    const skin = o.skin || P.skin;
    const skinShade = o.skinShade || P.skinDark;
    const skinLight = o.skinLight || P.skinLight;
    const hair = o.hair || P.hair;
    const hairDark = o.hairDark || P.hairDark;
    const hairLight = o.hairLight || P.hairLight;
    const coat = o.coat || P.suit;
    const coatLight = o.coatLight || P.suitLight;
    const shirt = o.shirt || P.shirt;
    const tie = o.tie || P.tie;
    const trouser = o.trouser || P.trouser;

    const step = phase % 4;                 // 0,1,2,3
    const bob = step === 1 ? 0 : step === 3 ? 0 : 0;
    const swingA = step === 1 ? 1 : step === 3 ? -1 : 0;
    const x = Math.round(px);
    const y = Math.round(py) + bob;

    g.save();
    g.translate(x, y);
    if (dir === 2) g.scale(-1, 1); // side art faces right; mirror it when walking left

    // shadow
    g.fillStyle = 'rgba(18,16,24,0.22)';
    g.fillRect(-6, -2, 12, 3);
    g.fillRect(-4, -3, 8, 1);

    const down = dir === 0;
    const up = dir === 1;
    const side = dir === 2 || dir === 3;

    // legs
    if (side) {
      R(g, -3, -9, 4, 7, trouser);
      R(g, 1, -9, 4, 7, '#16171e');
      R(g, -5, -3 - (step === 1 ? 1 : 0), 7, 3, P.shoe);
      R(g, 1, -3, 6, 3, P.shoe);
      if (step === 1) { R(g, -2, -3, 7, 3, P.shoe); }
    } else if (up) {
      R(g, -5 + (swingA > 0 ? 1 : 0), -9, 4, 7, '#191a22');
      R(g, 1 - (swingA < 0 ? 1 : 0), -9, 4, 7, '#191a22');
      R(g, -6, -3, 5, 3, P.shoe);
      R(g, 1, -3, 5, 3, P.shoe);
    } else {
      R(g, -5 + (swingA > 0 ? 1 : 0), -9, 4, 7, trouser);
      R(g, 1 - (swingA < 0 ? 1 : 0), -9, 4, 7, trouser);
      R(g, -6, -3, 5, 3, P.shoe);
      R(g, 1, -3, 5, 3, P.shoe);
      R(g, -5, -9, 4, 1, '#232632');
    }

    // torso
    const coatTop = -21;
    R(g, -7, coatTop, 14, 13, coat);
    R(g, -7, coatTop, 14, 1, coatLight);
    R(g, -7, coatTop, 1, 13, coatLight);
    R(g, 6, coatTop, 1, 13, P.suitDark);
    R(g, -7, -9, 14, 1, P.suitDark);

    if (o.skirt) {
      R(g, -7, -11, 14, 8, o.skirt);
      R(g, -8, -4, 16, 2, o.skirt);
    }

    // shirt + tie
    if (down) {
      R(g, -3, coatTop + 1, 6, 8, shirt);
      R(g, -3, coatTop + 1, 1, 8, '#d8d4c6');
      R(g, -1, coatTop + 2, 2, 7, tie);
      R(g, -2, coatTop + 1, 4, 2, tie);
      R(g, -1, coatTop + 8, 2, 2, P.tieDark);
      // lapels
      R(g, -5, coatTop + 1, 2, 6, coatLight);
      R(g, 3, coatTop + 1, 2, 6, coatLight);
    } else if (up) {
      R(g, -4, coatTop + 1, 8, 3, shirt);
      R(g, -4, coatTop + 4, 8, 1, P.suitDark);
    } else {
      R(g, 0, coatTop + 1, 4, 8, shirt);
      R(g, 1, coatTop + 2, 2, 7, tie);
      R(g, -2, coatTop + 1, 3, 6, coatLight);
    }

    if (o.apron) {
      R(g, -5, -16, 10, 8, o.apron);
      R(g, -5, -16, 10, 1, '#f6f2e6');
    }
    if (o.vest) {
      R(g, -5, coatTop + 2, 10, 10, o.vest);
      R(g, -1, coatTop + 2, 2, 10, shirt);
    }
    if (o.scarf) {
      R(g, -4, coatTop + 1, 8, 3, o.scarf);
      R(g, 2, coatTop + 4, 3, 6, o.scarf);
    }

    // arms
    if (side) {
      const sw = step === 1 ? 1 : step === 3 ? -1 : 0;
      R(g, 3, coatTop + 2, 3, 9 + sw, coat);
      R(g, 3, coatTop + 11 + sw, 3, 3, skin);
    } else {
      const sw = step === 1 ? 1 : step === 3 ? -1 : 0;
      R(g, -9, coatTop + 2, 3, 9 + (sw > 0 ? 1 : 0), coat);
      R(g, 6, coatTop + 2, 3, 9 + (sw < 0 ? 1 : 0), coat);
      R(g, -9, coatTop + 11 + (sw > 0 ? 1 : 0), 3, 3, skin);
      R(g, 6, coatTop + 11 + (sw < 0 ? 1 : 0), 3, 3, skin);
    }

    // head
    const hy = -29;
    if (up) {
      R(g, -4, hy, 9, 9, skin);
      R(g, -5, hy, 11, 7, hair);
      R(g, -5, hy + 5, 11, 2, hairDark);
    } else if (side) {
      R(g, -4, hy + 1, 9, 8, skin);
      R(g, -5, hy - 1, 10, 5, hair);
      R(g, -5, hy + 2, 3, 5, hairDark);
      R(g, 4, hy + 3, 2, 3, skin); // nose
      R(g, 2, hy + 4, 1, 1, '#3a2a20'); // eye
      R(g, -1, hy + 2, 3, 1, hairDark); // brow
      if (o.beard) {
        R(g, 0, hy + 7, 5, 2, o.beardColor || P.hairDark);
        PX(g, 3, hy + 6, o.beardColor || P.hairDark);
      }
    } else {
      R(g, -4, hy + 1, 9, 8, skin);
      R(g, -4, hy + 1, 2, 8, skinShade);
      R(g, -4, hy + 8, 9, 2, skinShade);
      R(g, -5, hy - 2, 11, 5, hair);
      R(g, -5, hy - 2, 11, 1, hairLight);
      // tousled fringe sweeping to his left (screen right)
      R(g, -5, hy + 2, 3, 1, hair);
      R(g, -3, hy + 3, 4, 1, hair);
      R(g, 2, hy + 2, 3, 2, hair);
      R(g, 4, hy + 3, 2, 2, hairDark);
      R(g, -6, hy + 1, 2, 2, hairDark);
      PX(g, 3, hy - 2, hairLight); PX(g, 1, hy - 1, hairLight);
      // eyes
      R(g, -3, hy + 4, 2, 1, '#33261e');
      R(g, 2, hy + 4, 2, 1, '#33261e');
      R(g, -2, hy + 5, 1, 1, skinLight);
      R(g, 3, hy + 5, 1, 1, skinLight);
      // brow
      R(g, -3, hy + 3, 2, 1, hairDark);
      R(g, 2, hy + 3, 2, 1, hairDark);
      // nose
      R(g, 0, hy + 5, 2, 1, skinShade);
      // mouth
      R(g, -1, hy + 7, 3, 1, '#8a5646');
      if (o.beard) {
        R(g, -2, hy + 8, 5, 2, o.beardColor || P.hairDark);
        R(g, -3, hy + 7, 1, 1, o.beardColor || P.hairDark);
        R(g, 3, hy + 7, 1, 1, o.beardColor || P.hairDark);
      }
    }

    // headwear
    if (o.hat === 'cap') {
      R(g, -5, hy - 3, 11, 3, o.hatColor || '#2b3a55');
      R(g, -5, hy + 1, 11, 1, o.hatColor || '#2b3a55');
      R(g, 3, hy + 1, 6, 1, o.hatColor || '#2b3a55');
      R(g, -5, hy - 3, 11, 1, '#4a5f82');
    } else if (o.hat === 'beanie') {
      R(g, -5, hy - 4, 11, 5, o.hatColor || '#8a4a3a');
      R(g, -5, hy - 1, 11, 2, o.hatColor || '#8a4a3a');
      R(g, -5, hy - 4, 11, 1, '#c07a5e');
    } else if (o.hat === 'beret') {
      R(g, -6, hy - 3, 13, 3, o.hatColor || '#7a2f36');
      R(g, -6, hy, 13, 1, '#5d2228');
    } else if (o.hat === 'veil') {
      R(g, -5, hy - 2, 11, 7, o.hatColor || '#e8dfc8');
      R(g, -5, hy - 2, 11, 1, '#f6efdc');
    }

    g.restore();
  }

  function drawPigeon(g, px, py, frame) {
    const x = Math.round(px), y = Math.round(py);
    g.fillStyle = 'rgba(18,16,24,0.16)';
    g.fillRect(x - 2, y - 1, 6, 2);
    R(g, x - 3, y - 4, 6, 3, '#7d8492');
    R(g, x - 3, y - 4, 4, 1, '#9aa2b0');
    R(g, x + 1, y - 6, 4, 3, '#788190');
    R(g, x + 4, y - 5, 2, 1, '#5d6573');
    PX(g, x + 5, y - 5, '#c28b3e');
    PX(g, x - 1, y - 4, '#3f4450');
    R(g, x - 2, y - 1, 1, 1, '#c28b3e');
    R(g, x + 1, y - 1, 1, 1, '#c28b3e');
    if (frame % 20 < 4) { // peck
      R(g, x + 1, y - 3, 2, 1, '#788190');
    }
  }

  // ---------------------------------------------------------- icons
  function shard(g, x, y, filled, scale) {
    scale = scale || 1;
    const w = 7 * scale, h = 9 * scale;
    const c1 = filled ? P.gold : '#4a4450';
    const c2 = filled ? P.goldLight : '#5c5564';
    R(g, x + 2 * scale, y, 3 * scale, h, c1);
    R(g, x + scale, y + 2 * scale, 5 * scale, h - 4 * scale, c1);
    R(g, x, y + 3 * scale, w, h - 6 * scale, c1);
    R(g, x + 2 * scale, y + 2 * scale, scale, h - 6 * scale, c2);
    if (filled) PX(g, x + 3 * scale, y + 2 * scale, '#fff6d8');
  }

  function icon(g, name, x, y, scale) {
    scale = scale || 1;
    const S = (v) => v * scale;
    if (name === 'church') {
      R(g, x + S(2), y + S(4), S(8), S(8), P.cream);
      R(g, x, y + S(6), S(2), S(6), P.creamShade);
      R(g, x + S(10), y + S(6), S(2), S(6), P.creamShade);
      R(g, x + S(2), y + S(1), S(2), S(3), P.cream);
      R(g, x + S(8), y + S(1), S(2), S(3), P.cream);
      R(g, x + S(2), y, S(2), S(1), P.ink);
      R(g, x + S(8), y, S(2), S(1), P.ink);
      R(g, x + S(5), y + S(8), S(2), S(4), '#5a4027');
      PX(g, x + S(5), y + S(5), P.gold);
    } else if (name === 'cup') {
      R(g, x + S(1), y + S(2), S(6), S(6), '#f2e6c8');
      R(g, x + S(7), y + S(3), S(2), S(3), '#f2e6c8');
      R(g, x + S(2), y + S(3), S(4), S(2), '#6b4a2f');
      R(g, x + S(1), y + S(8), S(7), S(1), '#cbbf9c');
    } else if (name === 'tram') {
      R(g, x + S(1), y + S(1), S(8), S(9), P.tramYellow);
      R(g, x + S(2), y + S(3), S(2), S(3), '#3f4f58');
      R(g, x + S(6), y + S(3), S(2), S(3), '#3f4f58');
      R(g, x + S(2), y + S(7), S(5), S(2), P.tram);
      PX(g, x + S(4), y, P.ink); PX(g, x + S(6), y, P.ink);
    } else if (name === 'mask') {
      R(g, x + S(1), y + S(2), S(8), S(5), '#f0e6cc');
      R(g, x + S(2), y + S(3), S(2), S(2), '#3a2a2a');
      R(g, x + S(6), y + S(3), S(2), S(2), '#3a2a2a');
      R(g, x + S(3), y + S(6), S(4), S(1), '#c8443c');
    } else if (name === 'bell') {
      R(g, x + S(2), y + S(1), S(6), S(2), P.gold);
      R(g, x + S(1), y + S(3), S(8), S(5), P.gold);
      R(g, x + S(2), y + S(8), S(6), S(1), P.goldDark);
      PX(g, x + S(4), y + S(9), P.goldDark);
      PX(g, x + S(5), y + S(4), P.goldLight);
    } else if (name === 'tree') {
      R(g, x + S(1), y + S(2), S(7), S(6), P.leaf);
      R(g, x + S(2), y + S(1), S(4), S(7), P.leafLight);
      R(g, x + S(4), y + S(8), S(2), S(2), P.bark);
    } else if (name === 'heart') {
      R(g, x + S(1), y + S(1), S(3), S(2), P.red);
      R(g, x + S(5), y + S(1), S(3), S(2), P.red);
      R(g, x, y + S(3), S(9), S(3), P.red);
      R(g, x + S(2), y + S(6), S(5), S(2), P.red);
      R(g, x + S(4), y + S(8), S(1), S(1), P.red);
    }
    return S(10);
  }

  global.Art = {
    P, make, rng, rect: R, px: PX, blob, dither, shadow,
    ground: { cobble, slab, sidewalk, asphalt, grass, gravel, water, marble, wood, carpet, void: voidTile },
    decal: { crosswalk, manhole, drain, tramLine, groundText },
    prop: { tree, hedge, lamp, bench, bin, bollard, topiary, statue, infoBoard, flag, tramStop, cafeTable, chalkboard, bikeRack, flowerBed, pigeon, pew, altar, rope, column, organ, stainedGlow, tram },
    building: { facade, church, mall, theatre, cafeHouse, churchWall },
    drawPerson, drawPigeon, icon, shard,
    WALLS
  };
})(window);
