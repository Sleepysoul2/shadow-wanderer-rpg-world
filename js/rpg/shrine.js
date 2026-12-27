/* The ruined shrine in Whispering Woods, painted in layers that slide past each other.
   y 262 is the shrine floor. The pieces it is made of are shared with woods.js. */
SW.shrine = (() => {
  const { Painter, noise, fbm, hash, clamp, rng } = SW.paint, H = 320, G = 262, WIDE = 1280, VISTA = 3160, LOW = H + 160, TOP = -150, L = SW.land;
  const MIST = ["#070816", "#0c0e24", "#141735", "#1f2349", "#2d3260", "#40477c", "#5a6299", "#7c84b6", "#aab0d6"];
  const BARK = ["#04040a", "#090911", "#11111c", "#1b1a29", "#282638", "#393649", "#4f4b5e"];
  const ROCK = ["#06060e", "#0d0e1a", "#181a2a", "#262a3d", "#383d53", "#50566d", "#6e748b", "#9297ab"];
  const MOSS = ["#070b10", "#0e171b", "#182829", "#264039", "#3c5c49"];
  const CRYSTAL = SW.ramps.crystal;
  const inside = (list) => list.filter(([x]) => x < WIDE), LANTERNS = inside(L.LANTERNS), CRYSTALS = inside(L.CRYSTALS), ALTAR = [1120, 205], MOON = [470, 62];
  const box = (x, y, w, h) => [[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]];

  function branch(p, r, ramp, base, x, y, a, l, w, depth) {
    const bx = x + Math.cos(a) * l, by = y + Math.sin(a) * l, nx = -Math.sin(a), ny = Math.cos(a), mx = (x + bx) / 2 + (r() - 0.5) * l * 0.3, my = (y + by) / 2 + (r() - 0.5) * l * 0.2, e = w * 0.62;
    p.shape([[x + nx * w, y + ny * w], [mx + nx * w * 0.8, my + ny * w * 0.8], [bx + nx * e, by + ny * e], [bx - nx * e, by - ny * e], [mx - nx * w * 0.8, my - ny * w * 0.8], [x - nx * w, y - ny * w]], { ramp, base, bevel: Math.max(2, w), gain: 0.5, grain: 0.14, dither: 0.3 });
    if (depth > 0) for (let i = 0, n = depth > 2 ? 3 : 2; i < n; i++) branch(p, r, ramp, base, bx, by, a + (i - (n - 1) / 2) * (0.75 + r() * 0.35) + (r() - 0.5) * 0.4, l * (0.55 + r() * 0.25), e * 0.72, depth - 1);
  }
  // Roots spread from the foot; the trunk leaves the top of the picture
  function tree(p, seed, x, w, ramp, base, foot = G + 4, top = TOP) {
    const r = rng(seed), bend = (r() - 0.5) * 40, at = (y) => x + bend * Math.sin(((foot - y) / 266) * 2.4) + (noise(y / 26, seed) - 0.5) * w * 0.7, L = [], R = [];
    for (let y = top - 6; y <= foot - 10; y += 22) { const k = clamp(1 - (foot - y) / 266), g = w * (0.72 + 0.28 * k) + (k > 0.86 ? (k - 0.86) * w * 3 : 0); L.push([at(y) - g + (r() - 0.5) * 3, y]); R.push([at(y) + g + (r() - 0.5) * 3, y]); }
    const roots = [[x + w * 3.1, foot + 3, 1], [x + w * 1.4, foot - 3], [x + w * 0.5, foot + 3], [x - w * 0.7, foot + 2], [x - w * 1.5, foot - 3], [x - w * 3, foot + 3, 1]];
    const folds = []; for (let i = -2; i <= 2; i++) folds.push([Array.from({ length: 13 }, (_, k) => { const y = top + (k * (foot - top)) / 12; return [at(y) + i * w * 0.36 + (hash(k, i + seed) - 0.5) * 4, y]; }), 1.7, i % 2 ? -0.2 : 0.16]);
    p.shape([...L, ...roots.slice().reverse(), ...R.reverse()].map((q) => q), { ramp, base, bevel: w * 0.9, gain: 0.5, folds, grain: 0.18, dither: 0.35 });
    for (let y0 = foot - 90 - r() * 30; y0 > top + 10; y0 -= 40) { const y = y0 - r() * 14, s = r() > 0.5 ? 1 : -1; branch(p, r, ramp, base, at(y) + s * w * 0.6, y, s > 0 ? -0.5 - r() * 0.5 : Math.PI + 0.5 + r() * 0.5, 26 + r() * 26, w * 0.3, 3); }
  }

  function sky() {
    const w = 1610, p = new Painter(w, LOW - TOP, 0, TOP);
    for (let y = TOP; y < LOW; y++) for (let x = 0; x < w; x++) {
      const d = Math.hypot(x - MOON[0], y - MOON[1]), c = fbm(x / 90 + y / 160, y / 26, 5), c2 = fbm(x / 34 + 9, y / 13, 3);
      let v = 0.13 + (Math.max(y, -40) / H) * 0.42 + (c - 0.5) * 0.5 + (c2 - 0.5) * 0.12 + Math.exp(-d / 82) * 0.5;
      if (d < 27) v = Math.max(v, 1.02 - (fbm(x / 9, y / 9, 3) - 0.3) * 0.42 - Math.max(0, d - 24) * 0.12);
      p.ramp(x, y, MIST, v, 0.8);
      if (v < 0.3 && hash(x, y) > 0.9975) p.px(x, y, "#aab0d6", 0.8);
    }
    return p.canvas();
  }
  function far() { // the drowned spire of Broken Crown Keep over dead treetops
    const w = VISTA, p = new Painter(w, LOW - TOP, 0, TOP), st = (base) => ({ ramp: MIST, base, bevel: 5, gain: 0.16, grain: 0.05, dither: 0.6, edge: 0.03 });
    for (let x = 0; x < w; x++) { const top = 168 - (fbm(x / 110, 2, 4) - 0.4) * 96; for (let y = top | 0; y < LOW; y++) p.ramp(x, y, MIST, 0.31 + (y - top) / 260 + (noise(x / 14, y / 5) - 0.5) * 0.05, 0.7); }
    const spire = (X, y, a, h, x = X - 210) => p.shape([[x - a, y + h, 1], [x - a, y, 1], [x - a - 2, y - 2, 1], [x, y - a * 3.4, 1], [x + a + 2, y - 2, 1], [x + a, y, 1], [x + a, y + h, 1]], st(0.27));
    spire(566, 104, 9, 120); spire(596, 86, 13, 140); spire(628, 118, 8, 110); spire(544, 132, 6, 90); spire(650, 140, 6, 70);
    p.shape([[326, 154, 1], [450, 154, 1], [462, 240, 1], [314, 240, 1]], st(0.27));
    for (let x = 328; x < 448; x += 9) if (hash(x, 5) > 0.25) p.shape([[x, 149, 1], [x + 5, 149, 1], [x + 5, 156, 1], [x, 156, 1]], st(0.27)); // broken battlements
    for (let y = 176; y < 240; y++) for (let x = 312; x < 464; x++) p.ramp(x, y, MIST, 0.31 + (y - 176) / 200 + (noise(x / 14, y / 5) - 0.5) * 0.05, 0.7, (y - 176) / 60);
    for (const [x, y] of [[384, 112], [384, 128], [356, 126], [390, 160], [368, 164], [418, 138]]) p.shape([[x, y + 6, 1], [x + 1, y, 1], [x + 3, y + 2, 1], [x + 3, y + 6, 1]], { ramp: ["#c88a4a", "#ffc878"], base: 0.5, dither: 0 });
    // the Sunken Chapel, further along
    for (const [x, y, a, h] of [[1190, 128, 7, 100], [1262, 112, 9, 120]]) p.shape([[x - a, y + h, 1], [x - a, y, 1], [x, y - a * 3.6, 1], [x + a, y, 1], [x + a, y + h, 1]], st(0.27));
    p.shape([[1188, 170, 1], [1226, 146, 1], [1264, 170, 1], [1264, 240, 1], [1188, 240, 1]], st(0.27)).shape([[1224, 180, 1], [1226, 173, 1], [1228, 180, 1], [1228, 185, 1], [1224, 185, 1]], { ramp: ["#c88a4a", "#ffc878"], base: 0.5, dither: 0 });
    // a dead tree older than the kingdom
    p.shape([[1700, 250, 1], [1722, 206], [1728, 150], [1716, 96], [1734, 60], [1750, 98], [1756, 150], [1764, 206], [1790, 250, 1]], st(0.28)); { const r = rng(9); for (const [x, y, a, l] of [[1724, 100, -2.5, 46], [1744, 96, -0.7, 50], [1732, 66, -1.9, 38], [1738, 66, -1.2, 40], [1726, 140, -2.8, 36], [1754, 140, -0.4, 38]]) branch(p, r, MIST, 0.28, x, y, a, l, 5, 3); }
    // Broken Crown Keep again, this time close: the end of the king's road
    p.shape([[2440, 250, 1], [2436, 150, 1], [2852, 142, 1], [2860, 250, 1]], st(0.12)); for (let x = 2438; x < 2850; x += 17) if (hash(x, 5) > 0.24) p.shape([[x, 142, 1], [x + 10, 142, 1], [x + 10, 156, 1], [x, 156, 1]], st(0.12));
    for (const [x, y, a, h] of [[2478, 70, 15, 190], [2540, 26, 20, 230], [2614, -14, 26, 270], [2672, 40, 14, 200], [2744, 8, 21, 240], [2812, 74, 15, 180]]) p.shape([[x - a, y + h, 1], [x - a, y, 1], [x - a - 4, y - 4, 1], [x - a * 0.5, y - a * 2, 1], [x - a * 0.2, y - a * (x % 4 ? 3.2 : 1.6), 1], [x + a * 0.3, y - a * 1.5, 1], [x + a + 4, y - 4, 1], [x + a, y, 1], [x + a, y + h, 1]], st(0.1));
    for (let i = 0; i < 26; i++) { const x = 2470 + hash(i, 61) * 350, y = 40 + hash(i, 62) * 150; if (p.solid(x | 0, y | 0)) p.shape([[x, y + 5, 1], [x + 1, y, 1], [x + 3, y + 1, 1], [x + 3, y + 5, 1]], { ramp: ["#c88a4a", "#ffc878"], base: 0.5, dither: 0 }); }
    // and from the broken bridge: the Sunken Chapel, low in the mist, one window lit
    for (const [x, y, a, h] of [[2262, 158, 8, 80], [2318, 128, 15, 110]]) p.shape([[x - a, y + h, 1], [x - a, y, 1], [x, y - a * 3.6, 1], [x + a, y, 1], [x + a, y + h, 1]], st(0.02));
    p.shape([[2262, 190, 1], [2290, 164, 1], [2318, 190, 1], [2318, 250, 1], [2262, 250, 1]], st(0.02)).line([[2318, 78], [2318, 90]], MIST[2], { width: 2 }).line([[2314, 82], [2322, 82]], MIST[2], { width: 2 });
    p.shape([[2314, 146, 1], [2318, 137, 1], [2322, 146, 1], [2322, 155, 1], [2314, 155, 1]], { ramp: ["#c88a4a", "#ffc878"], base: 0.6, dither: 0 });
    for (let x = 0; x < w; x++) { const a = 214 - fbm(x / 40, 7, 3) * 34 - (hash(x >> 1, 3) ** 3) * 26 * noise(x / 6, 8); for (let y = a | 0; y < LOW; y++) p.ramp(x, y, MIST, 0.25 + (y - a) / 200, 0.7); }
    return p.canvas();
  }
  function mid() { // trunks standing in the mist, and the outer wall
    const w = 1540, p = new Painter(w, LOW - TOP, 0, TOP), ramp = MIST.slice(0, 6); // repeats, so nothing crosses its ends
    [[128, 7, 9], [236, 13, 12], [330, 6, 15], [452, 9, 18], [560, 6, 21], [668, 12, 24], [764, 7, 27], [872, 10, 31], [960, 6, 33], [1056, 12, 36], [1160, 6, 38], [1262, 10, 40], [1386, 7, 42]].forEach(([x, tw, s]) => tree(p, s, x, tw, ramp, 0.32, 250, TOP));
    for (const [x, tw, ty] of [[380, 46, 150], [506, 38, 128], [820, 52, 140], [1330, 48, 146]]) { // broken arches far behind
      const s = { ramp, base: 0.4, bevel: 4, gain: 0.3, grain: 0.1, dither: 0.4 };
      p.shape(box(x, ty, 9, 120), s).shape(box(x + tw, ty + 22, 9, 100), s);
      p.shape([[x, ty + 4, 1], [x + 6, ty - 18], [x + tw * 0.45, ty - 34], [x + tw * 0.62, ty - 30, 1], [x + tw * 0.5, ty - 22, 1], [x + 14, ty - 8], [x + 9, ty + 6, 1]], s);
    }
    for (let y = 150; y < LOW; y++) for (let x = 0; x < w; x++) { const a = clamp((y - 158) / 110) * (0.6 + noise((Math.min(x, w - x)) / 40, y / 12) * 0.6); if (a > 0.02) p.px(x, y, "#39406f", Math.min(0.75, a * 0.75)); }
    return p.canvas();
  }

  function stones(p, x0, x1, y0, y1, seed, base = 0.42) { // courses of cut stone, some missing
    for (let y = y0, row = 0; y < y1; y += 11, row++) for (let x = x0 - (row % 2) * 9; x < x1; x += 19) {
      const a = Math.max(x0, x), w = Math.min(x1, x + 18) - a;
      if (w < 3) continue;
      p.shape([[a, y, 1], [a + w, y, 1], [a + w, y + 10, 1], [a, y + 10, 1]], { ramp: ROCK, base: base + (hash(x, y + seed) - 0.5) * 0.16, bevel: 2.4, gain: 0.5, grain: 0.16, dither: 0.3, edge: 0.2 });
    }
  }
  function column(p, x, top, broken) {
    const w = 11, s = { ramp: ROCK, base: 0.42, bevel: 11, gain: 0.7, grain: 0.12, dither: 0.3 };
    p.shape([[x - w, G, 1], [x - w, top + (broken ? 8 : 0), 1], ...(broken ? [[x - 5, top + 2, 1], [x - 1, top + 9, 1], [x + 5, top - 4, 1]] : []), [x + w, top + (broken ? 5 : 0), 1], [x + w, G, 1]], { ...s, folds: [-7, -2.5, 2.5, 7].map((q) => [[[x + q, top + 8], [x + q, G - 14]], 1.1, -0.26]) });
    p.shape(box(x - w - 5, G - 9, w * 2 + 10, 10), { ...s, bevel: 3 }).shape(box(x - w - 3, G - 15, w * 2 + 6, 6), { ...s, bevel: 3 });
    if (!broken) p.shape([[x - w - 6, top - 9, 1], [x + w + 6, top - 9, 1], [x + w + 1, top + 3, 1], [x - w - 1, top + 3, 1]], { ...s, bevel: 4 });
  }
  function arch(p, x0, x1, top, whole) {
    const m = (x0 + x1) / 2, s = { ramp: ROCK, base: 0.42, bevel: 6, gain: 0.55, grain: 0.14, dither: 0.3 }, cut = whole ? 13 : 8, pts = [];
    for (let i = 0; i < cut; i++) { // wedge stones along a pointed arch
      const f = (k, o) => { const u = k / 13, y = top + 46 - Math.sin(Math.min(1, u * 1.02) * Math.PI) ** 0.75 * (52 + o); return [x0 + (x1 - x0) * u + (u < 0.5 ? -o : o) * Math.abs(1 - 2 * u), y - o * 0.3]; };
      const a = f(i, 0), b = f(i + 0.93, 0), c = f(i + 0.93, 13), d = f(i, 13);
      p.shape([[...a, 1], [...b, 1], [...c, 1], [...d, 1]], { ...s, base: 0.42 + (hash(i, x0) - 0.5) * 0.14, bevel: 3 });
      pts.push(b);
    }
    return m;
  }
  function crystal(p, x, y, k) {
    for (const [dx, h, l, w] of [[-9, 17, -6, 4], [8, 15, 6, 4], [-3, 30, -3, 5], [4, 23, 3, 4.4]]) {
      const X = x + dx * k, T = [X + l * k, y - h * k], W = w * k;
      p.shape([[X - W, y + 2, 1], [T[0] - W * 0.9, T[1] + 6 * k, 1], [...T, 1], [T[0] + 0.4, y, 1]], { ramp: CRYSTAL, base: 0.62, bevel: 3, gain: 0.3, dither: 0.2 });
      p.shape([[T[0] + 0.4, y, 1], [...T, 1], [T[0] + W * 0.9, T[1] + 7 * k, 1], [X + W, y + 2, 1]], { ramp: CRYSTAL, base: 0.36, bevel: 3, gain: 0.3, dither: 0.2 });
      p.line([[X - W * 0.2, y - 2], T], CRYSTAL[6], { alpha: 0.8 });
    }
  }
  function lantern(p, x, y) {
    p.shape([[x - 16, G + 2, 1], [x - 15.4, y - 26, 1], [x - 12.6, y - 26, 1], [x - 12, G + 2, 1]], { ramp: BARK, base: 0.55, bevel: 2, grain: 0.25 });
    p.line([[x - 14, y - 25], [x - 4, y - 28], [x, y - 23]], BARK[5], { width: 2 }).line([[x, y - 23], [x, y - 12]], ROCK[4]);
    const iron = { ramp: ROCK, base: 0.36, bevel: 2, dither: 0.1 };
    p.shape([[x - 6, y - 8, 1], [x, y - 14, 1], [x + 6, y - 8, 1]], iron).shape(box(x - 5, y - 8, 10, 14), { ramp: ["#5a2c10", "#c06a24", "#ffc870", "#fff2c0"], base: 0.6, bevel: 5, gain: 0, grad: [-0.3, 0.3], dither: 0.4 });
    p.line([[x - 5, y - 8], [x - 5, y + 6]], ROCK[1]).line([[x + 4, y - 8], [x + 4, y + 6]], ROCK[1]).line([[x, y - 8], [x, y + 6]], ROCK[1]).shape(box(x - 6, y + 5, 12, 3), iron);
  }
  function statue(p, x) { // the Keeper of the shrine: a hooded giant with a bowl held out, one wing broken away
    const s = (base, bevel = 8) => ({ ramp: ROCK, base, bevel, gain: 0.7, grain: 0.13, dither: 0.3 }), y = G - 22;
    for (const [w, h, t] of [[66, 8, 0], [56, 8, 8], [46, 8, 16]]) p.shape(box(x - w, G - t - h, w * 2, h + 1), { ...s(0.46, 3), folds: [-0.5, 0.1, 0.62].map((q) => [[[x + w * q, G - t - h], [x + w * q + 2, G - t]], 0.9, -0.4]) });
    p.shape([[x + 14, y - 118], [x + 40, y - 158], [x + 62, y - 170, 1], [x + 58, y - 150, 1], [x + 70, y - 144, 1], [x + 58, y - 128, 1], [x + 64, y - 114, 1], [x + 48, y - 104, 1], [x + 50, y - 88, 1], [x + 20, y - 84]], { ...s(0.32, 5), folds: [0, 1, 2, 3, 4].map((i) => [[[x + 20, y - 110 + i * 6], [x + 60 - i * 3, y - 158 + i * 17]], 1.1, -0.24]) });
    p.shape([[x - 16, y - 118], [x - 34, y - 140], [x - 44, y - 134, 1], [x - 36, y - 118, 1], [x - 42, y - 108, 1], [x - 18, y - 92]], s(0.32, 5));
    p.shape([[x - 15, y - 122], [x + 14, y - 122], [x + 26, y - 88], [x + 30, y - 40], [x + 38, y, 1], [x - 38, y, 1], [x - 30, y - 40], [x - 26, y - 88]], { ...s(0.42, 14), folds: [-20, -10, 0, 9, 19].map((q, i) => [[[x + q * 0.5, y - 96], [x + q * 0.9, y - 50], [x + q * 1.4, y]], 2, i % 2 ? 0.16 : -0.28]) });
    p.shape([[x, y - 158], [x + 14, y - 146], [x + 16, y - 124], [x + 8, y - 112], [x - 8, y - 112], [x - 16, y - 124], [x - 14, y - 146]], s(0.46, 9)).shape([[x, y - 146], [x + 8.5, y - 136], [x + 6, y - 118], [x - 6, y - 118], [x - 8.5, y - 136]], { ramp: ["#020207", "#080a14"], base: 0.5 });
    for (const q of [-1, 1]) p.shape([[x + q * 18, y - 112], [x + q * 28, y - 84], [x + q * 17, y - 62], [x + q * 8, y - 58], [x + q * 7, y - 66], [x + q * 13, y - 82], [x + q * 9, y - 104]], s(0.48, 6));
    p.shape([[x - 18, y - 66, 1], [x + 18, y - 66, 1], [x + 12, y - 55], [x + 4, y - 52], [x - 4, y - 52], [x - 12, y - 55]], { ramp: ROCK, base: 0.5, bevel: 4, gain: 0.6 });
    p.line([[x - 7, y - 40], [x - 3, y - 22], [x - 8, y - 6]], ROCK[1], { inside: true }).line([[x + 12, y - 96], [x + 17, y - 78]], ROCK[1], { inside: true });
  }

  function play() {
    const p = new Painter(WIDE, H - TOP, 0, TOP), r = rng(5);
    // back wall of the shrine, eaten by the woods
    const wall = (x0, x1, tops) => { const pts = [[x0, G, 1], ...tops.map(([x, y]) => [x, y, 1]), [x1, G, 1]]; p.shape(pts, { ramp: ROCK, base: 0.24, bevel: 4, gain: 0.3, grain: 0.1, dither: 0.3 }); const top = (x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; return ay + ((by - ay) * (x - ax)) / (bx - ax || 1); } return G; };
      for (let y = 40; y < G; y += 11) for (let x = x0 + ((y / 11) % 2) * 9; x < x1; x += 19) if (y > top(x) + 3 && y > top(x + 17) + 3 && hash(x, y) > 0.07) p.shape(box(x, y, 17, 9), { ramp: ROCK, base: 0.25 + (hash(y, x) - 0.5) * 0.1, bevel: 2, gain: 0.35, grain: 0.14, dither: 0.3 }); };
    wall(446, 566, [[446, 200], [470, 168], [490, 176], [512, 132], [540, 124], [566, 150]]);
    wall(664, 832, [[664, 168], [690, 118], [730, 104], [758, 122], [790, 116], [812, 158], [832, 190]]);
    wall(1000, 1262, [[1000, 180], [1020, 140], [1044, 84], [1080, 60], [1160, 58], [1204, 78], [1230, 128], [1262, 172]]);
    // a tall window behind the statue lets the mist glow through
    p.shape([[1078, 210, 1], [1078, 112], [1098, 74], [1120, 60, 1], [1142, 74], [1162, 112], [1162, 210, 1]], { ramp: MIST.slice(3, 7), base: 0.5, bevel: 30, gain: 0, grad: [0.24, -0.2], dither: 0.7 });
    p.line([[1120, 60], [1120, 210]], ROCK[1], { width: 3 }).line([[1078, 128], [1162, 128]], ROCK[1], { width: 2 }).line([[1080, 112], [1120, 88], [1160, 112]], ROCK[1], { width: 2 });
    for (const [x, w, s] of [[24, 16, 41], [120, 10, 44], [300, 13, 47], [396, 8, 53]]) tree(p, s, x, w, BARK, 0.4);
    column(p, 470, 118, true); column(p, 548, 84, false); column(p, 676, 84, false); column(p, 760, 134, true); column(p, 836, 96, false); column(p, 916, 160, true); column(p, 1026, 78, false); column(p, 1214, 78, false);
    arch(p, 548, 676, 50, true); arch(p, 836, 930, 66, false);
    // ledges you can stand on
    for (const { l: x0, r: x1, y } of L.LEDGES.filter((q) => q.r < WIDE)) { stones(p, x0 + 6, x1 - 6, G + y + 7, G, x0, 0.32); p.shape([[x0, G + y, 1], [x1, G + y, 1], [x1 - 3, G + y + 9, 1], [x0 + 4, G + y + 9, 1]], { ramp: ROCK, base: 0.58, bevel: 3, gain: 0.5, grain: 0.16, dither: 0.3 }); p.line([[x0 + 1, G + y], [x1 - 2, G + y]], ROCK[6]); }
    statue(p, ALTAR[0]);
    // the floor: broken flags under the shrine, earth and roots in the woods
    for (let x = 0; x < WIDE; x++) {
      const paved = clamp((x - 410 + (noise(x / 9, 3) - 0.5) * 60) / 40), lip = G + (paved > 0.5 ? 0 : Math.round((noise(x / 13, 1) - 0.5) * 3));
      for (let y = lip; y < H; y++) {
        const k = (y - G) / (H - G), slab = 34 + ((y - G) >> 3) * 3, row = Math.floor((y - G) / 9), u = (x + row * 13) % slab, seam = (y - G) % 9 === 0 || u < 1.2;
        let v = 0.5 - k * 0.62 + (fbm(x / 10, y / 5, 3) - 0.5) * 0.4;
        if (y - lip < 2) v += 0.24;
        if (paved > 0.5) { v += (hash(Math.floor((x + row * 13) / slab), row) - 0.5) * 0.12; if (seam) v -= 0.22; p.ramp(x, y, ROCK, v * 0.86, 0.35); } else p.ramp(x, y, BARK, v * 0.95, 0.4);
      }
    }
    for (const [x, cy, rx] of [[352, 281, 46], [628, 284, 60], [884, 280, 40], [180, 287, 34]]) for (let y = cy - 5; y <= cy + 5; y++) for (let q = x - rx; q <= x + rx; q++) { const d = ((q - x) / rx) ** 2 + ((y - cy) / 5) ** 2 + (noise(q / 8, y / 2) - 0.5) * 0.6; if (d < 0.86) p.ramp(q, y, MIST, 0.36 + (noise(q / 20, y / 1.5) - 0.5) * 0.5 - (d > 0.7 ? 0.18 : 0), 0.5); }
    // rubble, moss, ivy, grass, old bones and swords left by others
    for (let i = 0; i < 46; i++) { const x = 420 + r() * 840, s = 2 + r() * 6; p.shape([[x - s, G + 3, 1], [x - s * 0.5, G - s * 0.8, 1], [x + s * 0.6, G - s, 1], [x + s * 1.2, G + 3, 1]], { ramp: ROCK, base: 0.44, bevel: 2, gain: 0.6, grain: 0.2, dither: 0.2 }); }
    for (let i = 0; i < 900; i++) { const x = (r() * WIDE) | 0, y = (60 + r() * (G - 58)) | 0; if (p.solid(x, y) && !p.solid(x, y - 1)) for (let q = 0; q < 7; q++) if (p.solid(x + q - 3, y + (q % 3))) p.px(x + q - 3, y + (q % 3), MOSS[2 + ((r() * 3) | 0)]); }
    for (const [x, y, n] of [[548, 78, 90], [676, 76, 60], [1026, 72, 110], [1214, 74, 80], [836, 90, 70], [700, 118, 50], [1180, 66, 60]]) { let a = x + 8, b = y; for (let i = 0; i < n; i++) { b += 1; a += Math.sin(i / 7 + x) * 0.8; p.px(a, b, MOSS[2]); if (i % 4 === 0) p.px(a + 1, b, MOSS[4]); if (i % 5 === 0) { p.px(a - 1, b, MOSS[3]); p.px(a - 2, b + 1, MOSS[3]); } } }
    for (let x = 0; x < WIDE; x += 1.7) if (noise(x / 26, 6) > (x < 420 ? 0.34 : 0.6)) p.line([[x, G + 2], [x + (hash(x | 0, 1) - 0.5) * 8, G - 2 - hash(x | 0, 2) * 9]], hash(x | 0, 3) > 0.7 ? MOSS[4] : MOSS[hash(x | 0, 4) > 0.5 ? 3 : 2]);
    for (const [x, a] of [[508, 1.75], [792, 1.35], [980, 1.7]]) { const c = Math.cos(a), s = Math.sin(a); p.line([[x, G], [x - c * 26, G - s * 26]], ROCK[5], { width: 2 }).line([[x, G], [x - c * 26, G - s * 26]], ROCK[7]).line([[x - c * 26 - 5, G - s * 26 + c * 5], [x - c * 26 + 5, G - s * 26 - c * 5]], ROCK[3], { width: 2 }).line([[x - c * 26, G - s * 26], [x - c * 33, G - s * 33]], SW.ramps.leather[3], { width: 2 }); }
    for (const [x, y, k] of CRYSTALS) crystal(p, x, y, k);
    for (const [x, y] of LANTERNS) lantern(p, x, y);
    for (const [x, h] of [[1052, 8], [1059, 5], [1066, 10], [1172, 7], [1179, 11], [1187, 5]]) { p.shape(box(x, G - 7 - h, 4, h), { ramp: ["#4a4038", "#8a7a68", "#cabaa0"], base: 0.5, bevel: 1 }); p.px(x + 1, G - 9 - h, "#ffe9b0"); p.px(x + 1, G - 8 - h, "#ffb050"); }
    p.light([{ x: 1060, y: G - 16, r: 40, color: "#d47a30", k: 0.6 }, { x: 1179, y: G - 16, r: 40, color: "#d47a30", k: 0.6 }, ...LANTERNS.flatMap(([x, y]) => [{ x, y, r: 92, color: "#d47a30", k: 0.72 }, { x, y: G + 8, r: 100, flat: 0.3, color: "#d47a30", k: 0.6 }]), ...CRYSTALS.map(([x, y, k]) => ({ x, y: y - 12, r: 52 * k, color: "#7a3cf0", k: 0.62 })), { x: 1120, y: 130, r: 150, color: "#3d4a90", k: 0.4 }]);
    return p;
  }
  const INK = ["#020206", "#04040a", "#07070f", "#0c0c17"];
  function trunk(seed) { // a black tree close to the eye
    const p = new Painter(420, 520, -210, TOP);
    tree(p, seed, 0, 21, INK, 0.4, 366, TOP);
    return p.canvas();
  }
  function reeds() { // a strip of grass along the bottom of the view; it repeats
    const w = 1024, h = 84, p = new Painter(w, h);
    for (let x = 0; x < w; x += 1.5) { const n = noise(Math.min(x, w - x) / 34, 2); if (n > 0.44) p.line([[x, h], [x + (hash(x | 0, 5) - 0.4) * 16, h - 4 - (n - 0.44) * 96 * hash(x | 0, 8)]], INK[(hash(x | 0, 1) * 3) | 0], { width: hash(x | 0, 3) > 0.7 ? 2 : 1 }); }
    return p.canvas();
  }
  function fog(seed) {
    const w = 512, h = 110, p = new Painter(w, h), n = 8;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = fbm((x / w) * n, y / 26 + seed * 9, 4, n), a = Math.sin((y / h) * Math.PI) ** 1.2 * clamp((v - 0.4) * 2.7); if (a > 0.02) p.px(x, y, "#7480b8", Math.round(a * 8) / 8 * 0.5); }
    return p.canvas();
  }
  return { H, G, WIDE, VISTA, TOP, ALTAR, MOON, MIST, BARK, ROCK, MOSS, box, branch, tree, stones, column, arch, crystal, lantern, sky, far, mid, play, trunk, reeds, fog };
})();
