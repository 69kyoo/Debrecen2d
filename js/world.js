/* ============================================================
   DEBRECEN 8 BIT — world builder
   Layout is distilled from the aerial reference (foter_3d /
   map_hatar): Kossuth ter in the west, the Great Church, Piac
   utca with its tram, Forum Debrecen to the north-east, the
   Black Sheep cafe block, and the Csokonai theatre forecourt.
   ============================================================ */
(function (global) {
  'use strict';

  const TS = 16;
  const RW = 112;
  const RH = 84;
  const W = RW * TS;
  const H = RH * TS;

  const A = () => global.Art;

  function grid(fillChar) {
    return Array.from({ length: RH }, () => new Array(RW).fill(fillChar || 'g'));
  }

  function fill(t, x, y, w, h, c) {
    for (let j = y; j < y + h; j++) {
      if (j < 0 || j >= RH) continue;
      for (let i = x; i < x + w; i++) {
        if (i < 0 || i >= RW) continue;
        t[j][i] = c;
      }
    }
  }

  // ---------------------------------------------------------- outdoors
  function buildOutdoor() {
    const art = A();
    const P = art.P;

    // ---- tile layout
    const t = grid('g');
    fill(t, 0, 0, RW, 2, ' ');
    fill(t, 0, RH - 2, RW, 2, ' ');

    // Piac utca: road + sidewalks, running north-south
    fill(t, 50, 0, 2, RH, '-');
    fill(t, 52, 0, 10, RH, '#');
    fill(t, 62, 0, 2, RH, '-');

    // Kossuth utca: road + sidewalks, running east-west
    fill(t, 0, 64, RW, 2, '-');
    fill(t, 0, 66, RW, 4, '#');
    fill(t, 0, 70, RW, 2, '-');

    // Szechenyi utca in the eastern district
    fill(t, 64, 18, 48, 2, '-');
    fill(t, 64, 20, 48, 4, '#');
    fill(t, 64, 24, 48, 2, '-');

    // Kossuth ter plaza
    fill(t, 4, 18, 46, 46, '.');
    // grand slab apron in front of the church
    fill(t, 10, 40, 38, 18, '=');
    fill(t, 24, 36, 18, 6, '=');
    fill(t, 24, 54, 20, 8, '=');
    // park strip behind church
    fill(t, 18, 16, 30, 6, 'g');

    // eastern district forecourt + pocket park
    fill(t, 64, 60, 48, 4, '=');
    fill(t, 64, 46, 16, 14, 'g');
    fill(t, 100, 44, 12, 16, 'g');
    // pavement terrace in front of the Black Sheep cafe
    fill(t, 64, 42, 15, 4, '=');
    fill(t, 79, 42, 2, 8, '=');
    // east-side sidewalk along Piac utca and the tram platform
    fill(t, 64, 0, 2, 60, '-');
    fill(t, 63, 54, 6, 8, '=');

    // south park and pond
    fill(t, 0, 72, RW, 12, 'g');
    fill(t, 70, 76, 24, 6, '~');
    fill(t, 68, 74, 2, 10, 'p');
    fill(t, 94, 74, 2, 10, 'p');
    fill(t, 68, 74, 28, 1, 'p');
    fill(t, 68, 82, 28, 1, 'p');

    // ---- ground canvas
    const ground = art.make(W, H);
    const g = ground.g;
    for (let y = 0; y < RH; y++) {
      for (let x = 0; x < RW; x++) {
        const code = t[y][x];
        const px = x * TS, py = y * TS;
        if (code === '.') art.ground.cobble(g, px, py, art.rng(x * 9161 + y * 523 + 7));
        else if (code === '=') art.ground.slab(g, px, py, art.rng(x * 173 + y * 991 + 3));
        else if (code === '#') art.ground.asphalt(g, px, py, art.rng(x * 431 + y * 127 + 11));
        else if (code === '-') art.ground.sidewalk(g, px, py, art.rng(x * 733 + y * 241 + 5));
        else if (code === 'g') art.ground.grass(g, px, py, art.rng(x * 97 + y * 389 + 13));
        else if (code === 'p') art.ground.gravel(g, px, py, art.rng(x * 51 + y * 79 + 17));
        else if (code === '~') art.ground.water(g, px, py, art.rng(x * 613 + y * 47 + 19));
        else art.ground.void(g, px, py);
      }
    }

    // tram rails down Piac utca
    art.decal.tramLine(g, 880, 0, H, 26);
    // track cobble between rails
    for (let y = 0; y < H; y += TS) {
      if (t[Math.floor(y / TS)] && t[Math.floor(y / TS)][57] === '#') {
        art.ground.cobble(g, 858, y, art.rng(y + 4));
        art.ground.cobble(g, 874, y, art.rng(y + 9));
        art.ground.cobble(g, 890, y, art.rng(y + 14));
        art.ground.cobble(g, 906, y, art.rng(y + 21));
      }
    }

    // crossings
    art.decal.crosswalk(g, 52 * TS, 64 * TS, 10 * TS, 2 * TS, true);
    art.decal.crosswalk(g, 50 * TS, 66 * TS, 14 * TS, 4 * TS, false);
    art.decal.crosswalk(g, 64 * TS, 20 * TS, 48 * TS, 4 * TS, false);
    art.decal.crosswalk(g, 52 * TS, 20 * TS, 10 * TS, 4 * TS, true);

    // little city details
    [[30, 44], [38, 57], [56, 36], [58, 74], [12, 63], [66, 44]].forEach(([x, y]) => {
      art.decal.manhole(g, x * TS + 8, y * TS + 8);
    });
    [[49, 30], [63, 40], [31, 66], [90, 69]].forEach(([x, y]) => art.decal.drain(g, x * TS + 3, y * TS + 6));
    // tram platform markings
    g.fillStyle = 'rgba(232,195,63,0.55)';
    g.fillRect(60 * TS + 2, 50 * TS, 3, 15 * TS);
    art.decal.groundText(g, 'PIAC UTCA', 63 * TS + 8, 48 * TS, Math.PI / 2, 'rgba(240,235,220,0.42)');
    art.decal.groundText(g, 'KOSSUTH TER', 24 * TS, 56 * TS, 0, 'rgba(240,235,220,0.30)');

    // ---- world containers
    const solids = [];
    const drawables = [];
    const interactables = [];

    function block(x, y, w, h) { solids.push({ x, y, w, h }); }

    function addImage(img, x, y, sortY) {
      drawables.push({ img: img.c, x, y, ax: img.ax, ay: img.ay, sortY: sortY == null ? y : sortY });
    }

    // ---- buildings
    function building(spec, footprint, img) {
      const x = footprint.x * TS, y = footprint.y * TS;
      const w = footprint.w * TS, h = footprint.h * TS;
      block(x + 2, y + 2, w - 4, h - 4);
      drawables.push({
        img: img.c,
        x: x + w / 2,
        y: y + h,
        ax: img.ax,
        ay: img.ay,
        sortY: y + h
      });
    }

    // university, north-west
    building({ floors: 3, seed: 11, wall: '#e0d3b4', roof: '#8f4d36', name: 'REF. HITTUDOMANYI EGYETEM' },
      { x: 4, y: 4, w: 14, h: 12 },
      art.building.facade({ w: 14, floors: 3, seed: 11, wall: '#e0d3b4', roof: '#8f4d36', name: 'REF. HITTUDOMANYI EGYETEM', balcony: true }));

    // the Great Church
    building({}, { x: 20, y: 22, w: 19, h: 14 }, art.building.church());

    // Forum Debrecen
    building({}, { x: 66, y: 4, w: 20, h: 16 }, art.building.mall());

    // north-east apartment rows
    building({ floors: 3, seed: 21, wall: '#d3aa92', roof: '#8f4d36', name: 'PIA C U. 42' },
      { x: 90, y: 6, w: 10, h: 12 },
      art.building.facade({ w: 10, floors: 3, seed: 21, wall: '#d3aa92', roof: '#8f4d36', name: 'PIA C U. 42', balcony: true }));
    building({ floors: 3, seed: 22, wall: '#bcc6b1', roof: '#5e5b58' },
      { x: 102, y: 6, w: 8, h: 12 },
      art.building.facade({ w: 8, floors: 3, seed: 22, wall: '#bcc6b1', roof: '#5e5b58' }));

    // Black Sheep cafe + neighbours
    building({}, { x: 66, y: 30, w: 8, h: 12 }, art.building.cafeHouse());
    building({ floors: 2, seed: 33, wall: '#c7b7a0', roof: '#8f4d36', name: 'MCDONALDS' },
      { x: 76, y: 32, w: 8, h: 10 },
      art.building.facade({ w: 8, floors: 2, seed: 33, wall: '#c7b7a0', roof: '#8f4d36', name: 'MCDONALDS' }));
    building({ floors: 3, seed: 34, wall: '#bcc6b1', roof: '#6d6a64', balcony: true },
      { x: 86, y: 30, w: 8, h: 12 },
      art.building.facade({ w: 8, floors: 3, seed: 34, wall: '#bcc6b1', roof: '#6d6a64', balcony: true }));
    building({ floors: 3, seed: 35, wall: '#e2d2ab', roof: '#8f4d36' },
      { x: 96, y: 30, w: 12, h: 12 },
      art.building.facade({ w: 12, floors: 3, seed: 35, wall: '#e2d2ab', roof: '#8f4d36', balcony: true }));

    // Csokonai theatre
    building({}, { x: 80, y: 44, w: 20, h: 16 }, art.building.theatre());

    // east block by the theatre
    building({ floors: 3, seed: 41, wall: '#cbb897', roof: '#8f4d36', name: 'CSOKONAI U. 8' },
      { x: 102, y: 44, w: 8, h: 16 },
      art.building.facade({ w: 8, floors: 3, seed: 41, wall: '#cbb897', roof: '#8f4d36', name: 'CSOKONAI U. 8' }));

    // lake cafe in the south park
    building({ floors: 1, seed: 51, wall: '#e0cbb2', roof: '#6d6a64', name: 'CSOKONAI ETEREM' },
      { x: 98, y: 74, w: 10, h: 6 },
      art.building.facade({ w: 10, floors: 1, seed: 51, wall: '#e0cbb2', roof: '#6d6a64', name: 'CSOKONAI ETEREM' }));

    // ---- props
    function prop(img, x, y, solidBox, sortOffset) {
      drawables.push({ img: img.c, x, y, ax: img.ax, ay: img.ay, sortY: (sortOffset || 0) + y });
      if (solidBox) block(x + solidBox[0], y + solidBox[1], solidBox[2], solidBox[3]);
    }

    // trees
    const treeSpots = [
      [17, 17, 2], [25, 17, 2], [33, 17, 2], [40, 18, 1], [46, 22, 1],
      [5, 32, 1], [5, 46, 2], [5, 60, 1],
      [12, 74, 2], [22, 78, 1], [32, 73, 2], [44, 76, 2], [52, 80, 1],
      [64, 48, 1], [70, 50, 2], [76, 46, 1],
      [102, 62, 1], [106, 48, 2],
      [64, 82, 1], [60, 74, 1], [100, 72, 1], [106, 80, 2]
    ];
    treeSpots.forEach(([tx, ty, s], i) => {
      prop(art.prop.tree(900 + i * 37, s), tx * TS, ty * TS, [-4, -5, 8, 6], 0);
    });

    // lamps
    [[6, 26], [6, 40], [6, 54], [20, 62], [34, 62], [44, 30], [44, 44], [44, 58],
     [66, 45], [80, 63], [98, 63], [24, 72], [46, 71]].forEach(([tx, ty]) => {
      prop(art.prop.lamp(), tx * TS, ty * TS, [-2, -3, 5, 5]);
    });

    // hedges
    [[44, 39, 4], [44, 55, 4], [10, 61, 4], [26, 72, 4], [36, 72, 4]].forEach(([tx, ty, cells]) => {
      const h = art.prop.hedge(cells);
      prop(h, tx * TS, ty * TS, [-cells * 8, -10, cells * 16, 12]);
    });

    // benches, bins, bollards
    [[14, 51], [36, 49], [42, 55], [70, 52], [12, 74], [30, 80], [88, 63], [96, 63]].forEach(([tx, ty]) => {
      prop(art.prop.bench(), tx * TS, ty * TS, [-14, -8, 28, 9]);
    });
    [[12, 51], [36, 50], [70, 53], [30, 81]].forEach(([tx, ty]) => {
      prop(art.prop.bin(), tx * TS, ty * TS, [-4, -4, 8, 5]);
    });
    [[23, 38], [26, 38], [33, 38], [36, 38], [52, 44], [52, 56]].forEach(([tx, ty]) => {
      prop(art.prop.bollard(), tx * TS, ty * TS, [-3, -3, 6, 4]);
    });

    // statue of Kossuth, planter, info board, flag
    prop(art.prop.statue(), 11 * TS, 48 * TS, [-14, -10, 28, 12]);
    prop(art.prop.topiary(), 34 * TS, 48 * TS, [-24, -12, 48, 14]);
    prop(art.prop.infoBoard(), 43 * TS, 46 * TS, [-12, -6, 24, 8]);
    prop(art.prop.flag(), 31 * TS, 38 * TS, [-3, -3, 6, 5]);
    prop(art.prop.flowerBed(), 24 * TS, 38 * TS, [-15, -6, 30, 8]);
    prop(art.prop.flowerBed(), 35 * TS, 38 * TS, [-15, -6, 30, 8]);

    // cafe terrace
    [[67, 44, true], [70, 44, true], [73, 45, false]].forEach(([tx, ty, par]) => {
      prop(art.prop.cafeTable(par), tx * TS, ty * TS, [-10, -6, 20, 8]);
    });
    prop(art.prop.chalkboard(), 66 * TS, 46 * TS, [-5, -4, 10, 6]);
    prop(art.prop.bikeRack(), 63 * TS, 52 * TS, [-10, -4, 20, 6]);
    prop(art.prop.tramStop(), 63 * TS, 58 * TS, [-24, -8, 48, 10]);

    // south park extras
    prop(art.prop.bikeRack(), 75 * TS, 74 * TS, [-10, -4, 20, 6]);

    // ---- NPC definitions
    const npcs = [
      {
        id: 'erzsi', name: 'ERZSI', role: 'CITY GUIDE',
        x: 17 * TS, y: 47 * TS, dir: 0, marker: true,
        look: { coat: '#5b4a63', coatLight: '#74607e', shirt: '#efe6d2', hair: '#6b4a2f', hat: 'beret', hatColor: '#8f3b45', scarf: '#c8443c', skirt: '#5b4a63', skin: '#e8b48e' }
      },
      {
        id: 'barna', name: 'BARNA', role: 'BARISTA',
        x: 69 * TS + 8, y: 46 * TS + 8, dir: 0, marker: true,
        look: { coat: '#3f5a4a', coatLight: '#4f6f5a', shirt: '#f0e9d6', hair: '#2f2a26', hat: 'beanie', hatColor: '#8a4a3a', apron: '#d9cbb0', beard: true, beardColor: '#2f2a26' }
      },
      {
        id: 'lajos', name: 'LAJOS', role: 'TRAM DRIVER',
        x: 63 * TS + 8, y: 55 * TS, dir: 1, marker: true,
        look: { coat: '#2b3a55', coatLight: '#3d5578', shirt: '#eef0ea', tie: '#16294f', hair: '#9a9a98', hat: 'cap', hatColor: '#2b3a55', beard: true, beardColor: '#8f8f8d' }
      },
      {
        id: 'marta', name: 'MARTA', role: 'THEATRE USHER',
        x: 90 * TS, y: 62 * TS, dir: 0, marker: true,
        look: { coat: '#6d2f3a', coatLight: '#8a3f4c', shirt: '#f2ece0', hair: '#3a2a20', hat: 'beret', hatColor: '#4a2028', vest: '#8f2f38', skirt: '#3f2028' }
      },
      {
        id: 'pista', name: 'PISTA', role: 'STREET MUSICIAN',
        x: 47 * TS, y: 52 * TS, dir: 2, wander: 18,
        look: { coat: '#6b5a3a', coatLight: '#82704c', shirt: '#e8dfc4', hair: '#4a3a28', hat: 'cap', hatColor: '#7a2f36', beard: true, beardColor: '#4a3a28' }
      },
      {
        id: 'anna', name: 'ANNA', role: 'STUDENT',
        x: 30 * TS, y: 56 * TS, dir: 3, wander: 46,
        look: { coat: '#9a5a4a', coatLight: '#b06c58', shirt: '#f2ece0', hair: '#6b4022', hat: 'beanie', hatColor: '#c9a15a', skirt: '#4a3a42' }
      },
      {
        id: 'bela', name: 'BELA', role: 'RETIREE', wander: 38,
        x: 20 * TS, y: 42 * TS, dir: 2,
        look: { coat: '#555a66', coatLight: '#6a707e', shirt: '#eae4d4', hair: '#b9b6ad', beard: true, beardColor: '#b9b6ad', hat: 'cap', hatColor: '#4a4f58' }
      },
      {
        id: 'zsofia', name: 'ZSOFIA', role: 'SHOPPER', wander: 60,
        x: 56 * TS, y: 72 * TS, dir: 1,
        look: { coat: '#7a5a7a', coatLight: '#8f6a8f', shirt: '#f0e9dc', hair: '#3a2a26', skirt: '#3f3548' }
      }
    ];

    // ---- interactions
    interactables.push(
      { id: 'church_door', x: 29.5 * TS, y: 37 * TS, r: 28, label: 'ENTER NAGYTEMPLOM' },
      { id: 'info', x: 43 * TS, y: 46.5 * TS, r: 26, label: 'READ THE CITY MAP' },
      { id: 'statue', x: 11 * TS, y: 48.5 * TS, r: 26, label: 'INSPECT THE STATUE' },
      { id: 'topiary', x: 34 * TS, y: 49 * TS, r: 26, label: 'ADMIRE THE TOPIARY' },
      { id: 'cafe', x: 70 * TS, y: 47 * TS, r: 24, label: 'SNIFF THE COFFEE' },
      { id: 'poster', x: 89 * TS, y: 61 * TS, r: 26, label: 'READ THE PLAYBILL' },
      { id: 'pond', x: 79 * TS, y: 82 * TS, r: 30, label: 'WATCH THE DUCKS' },
      { id: 'tram_wait', x: 61 * TS, y: 56 * TS, r: 34, label: 'WAIT FOR THE TRAM' },
      { id: 'flag', x: 31 * TS, y: 39 * TS, r: 22, label: 'SALUTE THE FLAG' }
    );

    // ---- outer bounds
    block(-32, -32, W + 64, 32 + 12);
    block(-32, H - 12, W + 64, 44);
    block(-32, 0, 12 + 32, H);
    block(W - 12, 0, 44, H);
    // pond
    block(70 * TS, 76 * TS, 24 * TS, 6 * TS);

    return {
      key: 'outdoor',
      name: 'KOSSUTH TER',
      tiles: t,
      ground: ground.c,
      drawables,
      solids,
      interactables,
      npcs,
      w: W, h: H,
      spawn: { x: 39 * TS, y: 47 * TS, dir: 1 },
      tram: { x: 893, from: -220, to: H + 220, stopY: 55 * TS, stopX: 1000 }
    };
  }

  // ---------------------------------------------------------- interior
  function buildInterior() {
    const art = A();
    const iw = 30, ih = 20;
    const w = iw * TS, h = ih * TS;
    const t = grid('m');
    // central carpet aisle
    for (let y = 5; y < ih; y++) fill(t, 13, y, 4, 1, 'r');
    fill(t, 8, 5, 14, 2, 'r');

    const ground = art.make(w, h);
    const g = ground.g;
    for (let y = 0; y < ih; y++) {
      for (let x = 0; x < iw; x++) {
        const px = x * TS, py = y * TS;
        if (t[y][x] === 'r') art.ground.carpet(g, px, py);
        else art.ground.marble(g, px, py, art.rng(x * 313 + y * 71));
      }
    }

    const solids = [];
    const drawables = [];
    const block = (x, y, ww, hh) => solids.push({ x, y, w: ww, h: hh });

    // walls
    block(-40, -40, w + 80, 104 + 40);          // north wall + margin
    block(-40, 0, 72, h);                       // west wall
    block(w - 32, 0, 72, h);                     // east wall
    block(-40, h - 26, w + 80, 66);              // south wall

    // wall backdrop
    const wallArt = art.building.churchWall(w);
    const backdrop = art.make(w, 104);
    backdrop.g.drawImage(wallArt.c, 0, 0);
    // warm light pools from the windows
    const glowX = [72, 168, 264, 360, 456];
    glowX.forEach((gx) => {
      const glow = art.prop.stainedGlow();
      backdrop.g.globalAlpha = 0.55;
      backdrop.g.drawImage(glow.c, gx - glow.ax, 98 - glow.ay);
      backdrop.g.globalAlpha = 1;
    });

    function add(img, x, y, sortY) {
      drawables.push({ img: img.c, x, y, ax: img.ax, ay: img.ay, sortY: sortY == null ? y : sortY });
    }

    // organ loft, altar, rope
    add(art.prop.organ(), w / 2, 112, 112);
    add(art.prop.altar(), w / 2, 152, 152);
    add(art.prop.rope(), 300, 136, 136);

    // pews
    const rows = [176, 208, 240, 272];
    rows.forEach((py) => {
      [96, 158, 326, 388].forEach((px) => {
        add(art.prop.pew(), px, py, py);
        block(px - 26, py - 10, 52, 11);
      });
    });

    // columns
    [150, 220, 290].forEach((py) => {
      add(art.prop.column(), 44, py, py);
      add(art.prop.column(), w - 44, py, py);
      block(36, py - 10, 16, 12);
      block(w - 52, py - 10, 16, 12);
    });

    // exit mat
    const mat = art.make(64, 18);
    mat.g.fillStyle = '#8a2f33';
    mat.g.fillRect(0, 0, 64, 18);
    mat.g.fillStyle = '#b04a48';
    mat.g.fillRect(2, 2, 60, 2);
    mat.g.fillRect(2, 14, 60, 2);
    add({ c: mat.c, ax: 32, ay: 9 }, w / 2, h - 34, -500);

    const interactables = [
      { id: 'bell_rope', x: 300, y: 140, r: 26, label: 'RING THE BELL' },
      { id: 'altar', x: w / 2, y: 152, r: 34, label: 'PRAY' },
      { id: 'organ', x: w / 2, y: 118, r: 34, label: 'INSPECT THE ORGAN' },
      { id: 'exit', x: w / 2, y: h - 38, r: 30, label: 'STEP OUTSIDE' }
    ];

    return {
      key: 'church',
      name: 'NAGYTEMPLOM',
      tiles: t,
      ground: ground.c,
      backdrop: backdrop.c,
      backdropH: 104,
      drawables,
      solids,
      interactables,
      npcs: [],
      w, h,
      spawn: { x: w / 2, y: h - 46, dir: 1 },
      dark: true
    };
  }

  // ---------------------------------------------------------- minimap
  function makeMinimap(outdoor) {
    const art = A();
    const scale = 2;
    const { c, g } = art.make(RW * scale, RH * scale);
    const t = outdoor.tiles;
    const colors = {
      'g': '#4f7b33', '.': '#c2b8a1', '=': '#d2c9b2', '#': '#4c4c57',
      '-': '#b3aa94', 'p': '#b3a184', '~': '#4f7f8c', ' ': '#15121c'
    };
    for (let y = 0; y < RH; y++) {
      for (let x = 0; x < RW; x++) {
        g.fillStyle = colors[t[y][x]] || '#4f7b33';
        g.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    // building footprints from drawables is not exact; derive from solids bigger than 40px
    g.fillStyle = '#8a5a44';
    outdoor.solids.forEach((s) => {
      if (s.w > 40 && s.h > 40 && s.w < 400) {
        g.fillRect(Math.round(s.x / TS) * scale, Math.round(s.y / TS) * scale,
          Math.round(s.w / TS) * scale, Math.round(s.h / TS) * scale);
      }
    });
    // church marker
    g.fillStyle = '#f2e3bb';
    g.fillRect(20 * scale, 22 * scale, 19 * scale, 14 * scale);
    g.fillStyle = '#5c4a36';
    g.fillRect(27 * scale, 24 * scale, 2 * scale, 4 * scale);
    g.fillRect(31 * scale, 24 * scale, 2 * scale, 4 * scale);
    return c;
  }

  function build() {
    const outdoor = buildOutdoor();
    const interior = buildInterior();
    outdoor.minimap = makeMinimap(outdoor);
    return { outdoor, interior, TS, RW, RH };
  }

  global.World = { build, TS, RW, RH };
})(window);
