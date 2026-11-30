  function cafeHouse() {
    const spec = facade({ w: 8, floors: 2, seed: 5, wall: '#e2cf9e', roof: '#8f4d36', name: 'BLACK SHEEP' });
    const w = spec.c.width, h = spec.c.height;
    const { c, g } = make(w, h);
    g.drawImage(spec.c, 0, 0);
    // striped awning over the shopfront
    const ay = h - 36;
    for (let x = 0; x < w; x += 8) {
      R(g, x, ay, 8, 13, ((x / 8) | 0) % 2 ? '#3f6b47' : '#f1e7cc');
      R(g, x, ay + 13, 8, 2, ((x / 8) | 0) % 2 ? '#2f5537' : '#d9cba9');
    }
    R(g, 0, ay, w, 2, '#2f3a33');
    for (let x = 4; x < w; x += 16) R(g, x, ay + 15, 2, 3, '#2f5537');
    return { c, ax: w / 2, ay: h };
  }
