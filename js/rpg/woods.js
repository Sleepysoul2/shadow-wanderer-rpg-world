/* Whispering Woods beyond the shrine, painted a stretch at a time from shared pieces.
   Heights come from land.js; the ground, trees and landmarks follow it. */
SW.woods = (() => {
  const { Painter, noise, fbm, hash, clamp, rng } = SW.paint, S = SW.shrine, L = SW.land, { G, MIST, BARK, ROCK, MOSS, box } = S, TAU = Math.PI * 2;
  const STEP = 640, UP = 330, DOWN = 190, at = (x) => G + L.ground(x), HOLE = L.HOLLOW, ROOF = 24;
  const GLOW = ["#101a3a", "#1d3f6e", "#3a86b0", "#8fe0e6", "#e8ffff"], WOOD = ["#0a0709", "#181014", "#2a1c1e", "#40302c", "#5a463c", "#776050"];
  // x, which tree, 1 = near the road
  const TREES = [[1310, 0, 1], [1378, 3], [1470, 4, 1], [1540, 1], [1628, 5], [1730, 2, 1], [1790, 3], [1880, 0], [1985, 4, 1], [2060, 1], [2160, 5], [2270, 2, 1], [2380, 3], [2560, 0, 1], [2630, 5], [2700, 4], [2790, 1, 1], [2880, 3], [2960, 5, 1], [3110, 2], [3215, 0, 1], [3310, 3], [3440, 4], [3560, 1, 1], [3650, 5], [3800, 3], [3905, 0, 1], [4010, 4], [4110, 2, 1], [4205, 5], [4300, 1], [4400, 3, 1], [4500, 0], [4640, 4, 1], [4730, 5], [4820, 2]];
  // Past the watch: thick by the crossroads, thinner round the village, sparse on the king's road; none in the ravine
  for (const [a, b, gap] of [[5160, 5560, 84], [5690, 5930, 76], [8290, 8580, 80], [8640, 9760, 210], [9760, 10040, 96], [10060, 11010, 190]]) for (let x = a, i = 0; x < b; x += gap * (0.7 + hash(x, 1) * 0.6), i++) TREES.push([Math.round(x), Math.floor(hash(x | 0, 2) * 6), +(i % 3 === 0)]);
  const PAVED = [[1200, 1440], [2320, 2530], [2960, 3600], [4240, 5840], [8420, 9780], [9880, 11220]];
  const paved = (x) => PAVED.reduce((m, [a, b]) => Math.max(m, clamp((x - a) / 50) * clamp((b - x) / 50)), 0) - noise(x / 9, 3) * 0.5;
  let forest;

  const kinds = () => [[13, 101], [9, 104], [16, 109], [7, 113], [11, 118], [6, 126]].map(([w, seed]) => [0.31, 0.42].map((base) => { const p = new Painter(300, 440, -150, -436); S.tree(p, seed, 0, w, BARK, base, 0, -436); return p; }));

  // How deep a point lies under the nearest surface, cliff faces included
  const tops = Array.from({ length: L.END + 1 }, (_, x) => at(x)), CLIFFS = [2200, HOLE.l];
  const depth = (x, y, top) => { let d = y - top; if (d > 3 && CLIFFS.some((c) => Math.abs(x - c) < 72)) for (let k = 2; k < 72 && k < d; k += 2) d = Math.min(d, k + Math.max(0, y - tops[x + k]), k + Math.max(0, y - tops[x - k])); return d; };
  function earth(p, x, y, d, stone, dark = 0) {
    const row = Math.floor(d / 9), slab = 34, u = (x + row * 13) % slab, lit = d < 2 ? 0.24 : 0;
    let v = 0.5 + lit - dark - clamp(d / 70) * 0.5 + (d < 80 ? (fbm(x / 10, y / 5, 3) - 0.5) * 0.4 : 0);
    if (stone && d < 27) { v += (hash(Math.floor((x + row * 13) / slab), row) - 0.5) * 0.12 - (Math.floor(d) % 9 === 0 || u < 1.2 ? 0.22 : 0); return p.ramp(x, y, ROCK, v * 0.86, 0.35); }
    const rock = d > 6 && d < 90 ? noise(x / 12, y / 8) : 0; // stones held in the soil
    if (rock > 0.7) return p.ramp(x, y, ROCK, v * 0.8 + (rock - 0.7) * 0.8 - (noise(x / 12, y / 8 + 0.25) > rock ? 0 : 0.12), 0.4);
    p.ramp(x, y, BARK, v * 0.95, 0.4);
  }
  function roots(p, x, y, n, len, seed, ramp = BARK) { for (let i = 0; i < n; i++) { let a = x + (hash(i, seed) - 0.5) * 60, b = y, dx = (hash(i, seed + 1) - 0.5) * 0.9; const m = len * (0.4 + hash(i, seed + 2) * 0.8); for (let k = 0; k < m; k++) { b += 1; a += dx + Math.sin(k / 6 + i) * 0.4; p.px(a, b, ramp[3]); if (k < m * 0.6) p.px(a + 1, b, ramp[2]); } } }
  function ivy(p, x, y, n, seed) { let a = x, b = y; for (let i = 0; i < n; i++) { b++; a += Math.sin(i / 7 + seed) * 0.5; p.px(a, b, MOSS[2]); if (i % 3 === 0) { const s = hash(i, seed) > 0.5 ? 1 : -2; p.px(a + s, b, MOSS[4]); p.px(a + s + 1, b, MOSS[3]); p.px(a + s, b + 1, MOSS[3]); } } }

  /* ---- things found along the road; each stands on y ---- */
  function caps(p, x, y, n, seed) { // mushrooms that keep a little light
    for (let i = 0; i < n; i++) { const X = x + (hash(i, seed) - 0.5) * 34, h = 3 + hash(i, seed + 1) * 9, w = 2 + hash(i, seed + 2) * 3.4, Y = at(X); p.line([[X, Y + 1], [X, Y - h]], "#5d6f8e").shape([[X - w, Y - h, 1], [X - w * 0.6, Y - h - w * 0.9], [X + w * 0.6, Y - h - w * 0.9], [X + w, Y - h, 1]], { ramp: GLOW, base: 0.55, bevel: 3, gain: 0.5, dither: 0.2, edge: 0.05 }); }
  }
  function fern(p, x, y, k, seed) { for (let i = -3; i <= 3; i++) { const l = (13 + hash(i, seed) * 9) * k, t = [x + i * l * 0.34, y - l * (1 - Math.abs(i) * 0.16)], m = [x + i * l * 0.12, y - l * 0.75]; p.line([[x, y + 1], m, t, [t[0] + i * 1.6, t[1] + 4 * k]], MOSS[i % 2 ? 3 : 4]); for (let q = 3; q < 9; q++) { const f = q / 9, a = x + (t[0] - x) * f, b = y + (t[1] - y) * Math.sqrt(f); p.px(a, b + 2, MOSS[3]); p.px(a + 1, b + 1, MOSS[2]); } } }
  function log(p, x, y, l, r) {
    p.shape([[x - l, y - r * 1.8, 1], [x, y - r * 2.2], [x + l, y - r * 1.9, 1], [x + l + 3, y, 1], [x, y + 1], [x - l, y + 1, 1]], { ramp: BARK, base: 0.5, bevel: r, gain: 0.6, grain: 0.2, folds: [0.5, 1.1, 1.5].map((q) => [[[x - l, y - r * q], [x + l, y - r * q - 1]], 1.1, -0.24]) });
    p.shape([[x + l, y - r * 2], [x + l + r * 0.6, y - r], [x + l, y], [x + l - r * 0.6, y - r]], { ramp: BARK, base: 0.24, bevel: 3 });
    S.branch(p, rng(7), BARK, 0.46, x - l * 0.3, y - r * 2, -1.2, 14, 2.4, 1);
    for (let q = -l; q < l; q += 1.3) if (noise(q / 9, x) > 0.42) p.px(x + q, y - r * 2 - hash(q | 0, 2) * 2, MOSS[3 + (hash(q | 0, 1) > 0.5)]);
  }
  function stone(p, x, y, w, h, lean, rune) {
    p.shape([[x - w, y + 3, 1], [x - w * 0.9 + lean, y - h * 0.8, 1], [x - w * 0.2 + lean, y - h, 1], [x + w * 0.8 + lean, y - h * 0.86, 1], [x + w, y + 3, 1]], { ramp: ROCK, base: 0.44, bevel: 5, gain: 0.65, grain: 0.16, dither: 0.3 });
    if (rune) { const c = [x + lean * 0.6, y - h * 0.55]; p.line([[c[0], c[1] - 9], [c[0], c[1] + 9]], rune).line([[c[0], c[1] - 9], [c[0] + 5, c[1] - 4], [c[0], c[1]]], rune).line([[c[0] - 4, c[1] + 4], [c[0], c[1] + 9], [c[0] + 4, c[1] + 4]], rune); }
  }
  function blade(p, x, y, a) { const c = Math.cos(a), s = Math.sin(a); p.line([[x, y], [x - c * 26, y - s * 26]], ROCK[5], { width: 2 }).line([[x, y], [x - c * 26, y - s * 26]], ROCK[7]).line([[x - c * 26 - 5, y - s * 26 + c * 5], [x - c * 26 + 5, y - s * 26 - c * 5]], ROCK[3], { width: 2 }).line([[x - c * 26, y - s * 26], [x - c * 33, y - s * 33]], WOOD[3], { width: 2 }); }
  function sign(p, x, y) {
    const w = { ramp: WOOD, base: 0.5, bevel: 2, gain: 0.5, grain: 0.22 };
    p.shape([[x - 2, y + 2, 1], [x - 3, y - 58, 1], [x + 1, y - 60, 1], [x + 2, y + 2, 1]], w);
    p.shape([[x - 6, y - 54, 1], [x + 26, y - 50, 1], [x + 33, y - 45, 1], [x + 25, y - 40, 1], [x - 6, y - 43, 1]], w).shape([[x + 5, y - 36, 1], [x - 24, y - 33, 1], [x - 30, y - 28, 1], [x - 23, y - 23, 1], [x + 5, y - 25, 1]], { ...w, base: 0.42 });
    for (const [a, b, n] of [[x, y - 48, 6], [x - 20, y - 29, 5]]) for (let i = 0; i < n; i++) p.line([[a + i * 4, b], [a + i * 4 + 2, b + 2]], WOOD[1]);
  }
  function cart(p, x, y) { // someone tried to leave
    const w = { ramp: WOOD, base: 0.46, bevel: 2, gain: 0.5, grain: 0.24 };
    p.shape([[x - 40, y - 24, 1], [x + 26, y - 6, 1], [x + 24, y + 1, 1], [x - 43, y - 15, 1]], w).shape([[x - 42, y - 38, 1], [x - 37, y - 38, 1], [x - 36, y - 18, 1], [x - 41, y - 18, 1]], w).shape([[x - 41, y - 36, 1], [x - 2, y - 27, 1], [x - 2, y - 22, 1], [x - 41, y - 30, 1]], { ...w, base: 0.38 }).shape([[x - 18, y - 31, 1], [x - 14, y - 30, 1], [x - 13, y - 14, 1], [x - 17, y - 15, 1]], w);
    const c = [x - 22, y - 13], r = 14, ring = (q) => Array.from({ length: 21 }, (_, i) => [c[0] + Math.cos((i / 20) * TAU) * q, c[1] + Math.sin((i / 20) * TAU) * q]);
    for (let i = 0; i < 6; i++) p.line([c, [c[0] + Math.cos(i * 1.047 + 0.3) * r, c[1] + Math.sin(i * 1.047 + 0.3) * r]], WOOD[4]);
    p.line(ring(r), WOOD[2], { width: 2 }).line(ring(r - 1), WOOD[4]).shape(box(c[0] - 2, c[1] - 2, 5, 5), w);
    p.shape([[x + 34, y + 2, 1], [x + 30, y - 11, 1], [x + 45, y - 13, 1], [x + 47, y + 2, 1]], w); // a spilled crate
  }
  function brazier(p, x, y) {
    const s = { ramp: ROCK, base: 0.46, bevel: 4, gain: 0.7, grain: 0.13, dither: 0.3 };
    p.shape(box(x - 34, y - 7, 68, 9), { ...s, bevel: 3 }).shape(box(x - 25, y - 14, 50, 8), { ...s, bevel: 3 });
    p.shape([[x - 10, y - 13, 1], [x - 7, y - 24], [x - 8, y - 44], [x - 13, y - 52, 1], [x + 13, y - 52, 1], [x + 8, y - 44], [x + 7, y - 24], [x + 10, y - 13, 1]], { ...s, bevel: 9, folds: [[[[x, y - 50], [x, y - 14]], 1.2, -0.28]] });
    p.shape([[x - 25, y - 66, 1], [x + 25, y - 66, 1], [x + 17, y - 54], [x + 6, y - 50], [x - 6, y - 50], [x - 17, y - 54]], { ...s, base: 0.5, bevel: 5 }).line([[x - 23, y - 66], [x + 23, y - 66]], ROCK[6]);
    for (const q of [-19, -7, 6, 18]) p.shape([[x + q - 2, y - 65, 1], [x + q, y - 74, 1], [x + q + 2, y - 65, 1]], { ...s, bevel: 2 });
  }
  function gatehouse(p) { // the old watch on the road out of the woods
    p.oy += 36;
    const wall = (x0, x1, tops) => { p.shape([[x0, G, 1], ...tops.map(([x, y]) => [x, y, 1]), [x1, G, 1]], { ramp: ROCK, base: 0.24, bevel: 4, gain: 0.3, grain: 0.1, dither: 0.3 }); for (let y = 88; y < G; y += 11) for (let x = x0 + ((y / 11) % 2) * 9; x < x1; x += 19) if (p.solid(x + 2, y) && p.solid(x + 15, y) && hash(x, y) > 0.08) p.shape(box(x, y, 17, 9), { ramp: ROCK, base: 0.25 + (hash(y, x) - 0.5) * 0.1, bevel: 2, gain: 0.35, grain: 0.14, dither: 0.3 }); };
    wall(4856, 4936, [[4856, 190], [4872, 150], [4896, 158], [4912, 118], [4936, 110]]);
    wall(5030, 5120, [[5030, 92], [5060, 84], [5074, 104], [5100, 96], [5120, 100]]);
    S.column(p, 4926, 96, false); S.column(p, 5036, 96, false); S.arch(p, 4926, 5036, 62, true);
    S.column(p, 4830, 190, true);
    for (const [x, y, n] of [[4926, 92, 70], [5036, 90, 96], [4984, 24, 26]]) ivy(p, x + 6, y, n, x);
    p.oy -= 36;
    brazier(p, L.BEACON, at(L.BEACON));
  }

  function soil(p, x0, x1) { // the ground itself, and the hollow under the road
    for (let x = x0; x < x1; x++) {
      const road = x > HOLE.l && x < HOLE.r, base = at(x), flag = paved(x) > 0.1, lip = Math.round(base + (flag ? 0 : (noise(x / 13, 1) - 0.5) * 3)), end = p.oy + p.h;
      for (let y = lip; y < end; y++) earth(p, x, y, depth(x, y, lip), flag && !road);
      if (road) { // roof of the hollow, then its far wall
        const gap = x > 3385 && x < 3450, under = G + ROOF + noise(x / 9, 4) * 12;
        for (let y = G; y < lip; y++) {
          if (y < (gap ? G + 5 + noise(x / 3, 2) * 5 : under)) earth(p, x, y, Math.min(y - G, HOLE.r - x), !gap, y > G + ROOF ? 0.15 : 0);
          else { const k = (y - G) / 150, edge = Math.min(x - HOLE.l, 40) / 40; p.ramp(x, y, ROCK, 0.13 + (fbm(x / 22, y / 13, 4) - 0.5) * 0.5 * edge + k * 0.05 - (y - under < 7 ? 0.08 : 0), 0.6); }
        }
      } else if (x >= HOLE.r && x < 3940) for (let y = G + Math.round(noise(x / 11, 8) * 5 + Math.max(0, x - 3890) * 0.1); y < lip; y++) { const d = Math.min(y - G, 60); p.ramp(x, y, BARK, 0.3 - d / 260 + (fbm(x / 13, y / 7, 3) - 0.5) * 0.36, 0.5); } // the bank behind the cutting
    }
    if (x1 < 3180 || x0 > 3960) return;
    roots(p, 3417, G + 2, 26, 46, 5); roots(p, 3260, G + 26, 8, 26, 9); roots(p, 3520, G + 26, 12, 30, 12); roots(p, 3700, G + 4, 14, 40, 15); roots(p, 3820, G + 6, 12, 30, 19);
    for (const [x, w] of [[3222, 8], [3478, 11], [3566, 7]]) p.shape([[x - w, at(x) + 2, 1], [x - w * 0.6, G + 90], [x - w * 1.1, G + 26, 1], [x + w * 1.2, G + 26, 1], [x + w * 0.5, G + 84], [x + w, at(x) + 2, 1]], { ramp: ROCK, base: 0.22, bevel: 7, gain: 0.6, grain: 0.16 }); // pillars of rock
    for (const l of L.LEDGES.filter((q) => q.l > 3600 && q.l < 4000)) p.shape([[l.l, G + l.y, 1], [l.r, G + l.y, 1], [l.r - 1, G + l.y + 7, 1], [l.r - 14, G + l.y + 11, 1], [l.l + 9, G + l.y + 10, 1], [l.l + 2, G + l.y + 8, 1]], { ramp: ROCK, base: 0.5, bevel: 4, gain: 0.6, grain: 0.16, dither: 0.3 }).line([[l.l + 1, G + l.y], [l.r - 2, G + l.y]], ROCK[6]);
    const y = G + 150; // the carved stone and the spring
    stone(p, HOLE.stone, y, 17, 52, -2, "#b98bff");
    for (let i = 0; i < 5; i++) p.line([[HOLE.stone - 9, y - 17 + i * 3], [HOLE.stone + 7 - (i % 3) * 3, y - 17 + i * 3]], ROCK[2]);
    for (let q = -22; q <= 22; q++) for (let v = 0; v < 6; v++) if ((q / 22) ** 2 + ((v - 2) / 4) ** 2 < 1) p.px(HOLE.spring + q, y + v, ["#e8d4ff", "#b57bff", "#7a3cf0", "#4a1b9c", "#2c0f6a", "#1a0a40"][clamp(v + (noise(q / 5, v) > 0.5 ? 1 : 0), 0, 5)]);
    p.shape([[3308, y + 3, 1], [3314, y - 5, 1], [3322, y - 3, 1], [3324, y + 3, 1]], { ramp: ROCK, base: 0.44, bevel: 2 }).shape([[3366, y + 3, 1], [3369, y - 7, 1], [3379, y - 4, 1], [3382, y + 3, 1]], { ramp: ROCK, base: 0.44, bevel: 2 });
  }

  const wilds = SW.wilds({ at, earth, roots, ivy, caps, stone, blade, log, WOOD });
  // A stretch of road, x0 to x0 + STEP. Returns the picture and where its top left corner goes
  function piece(x0) {
    const x1 = Math.min(L.W, x0 + STEP); let hi = 1e9, lo = -1e9;
    for (let x = x0; x <= x1; x += 8) { hi = Math.min(hi, at(x)); lo = Math.max(lo, at(x)); }
    const top = Math.floor(Math.min(hi, x0 < 3600 && x1 > 3200 ? G : x0 < 8300 && x1 > 5900 ? G - 130 : 1e9) - UP), p = new Painter(x1 - x0, Math.ceil(lo + DOWN) - top, x0, top), seen = (x, m = 60) => x > x0 - m && x < x1 + m;
    forest ||= kinds();
    if (x0 < S.WIDE) { p.stamp(shrine(), 0, S.TOP); for (let y = S.H; y < top + p.h; y++) for (let x = x0; x < Math.min(x1, S.WIDE); x++) p.px(x, y, BARK[0]); }
    const from = Math.max(x0, S.WIDE), plant = (near) => { for (const [x, k, n = 0] of TREES) if (n === near && seen(x, 160)) { const t = forest[k][near]; p.stamp(t, x - 150, (x > 3200 && x < 3600 ? G : Math.max(at(x - 14), at(x + 14))) + 6 - 436); } };
    if (x1 > S.WIDE) {
      plant(0);
      for (let x = from; x < Math.min(x1, 11190); x += 2.2) if (x < 5930 || x > 8300) { const n = noise(x / 40, 12), y = (x > 3200 && x < 3600 ? G : at(x)) + 3; if (n > 0.45 && !(x > 3600 && x < 3900)) p.line([[x, y], [x + (hash(x | 0, 1) - 0.5) * 18, y - (n - 0.4) * 90 * hash(x | 0, 2)]], hash(x | 0, 4) > 0.5 ? BARK[1] : MOSS[0]); } // undergrowth in shadow
      if (seen(4980, 200)) gatehouse(p);
      if (x1 > 5120) wilds.back(p);
      plant(1);
      soil(p, from, Math.min(x1, 11200));
      if (x1 > 5120) wilds.front(p);
      if (seen(1345)) sign(p, 1345, at(1345));
      if (seen(1700, 90)) log(p, 1700, at(1700) + 1, 46, 8);
      if (seen(2090)) stone(p, 2070, at(2070), 9, 30, 3);
      if (seen(2400, 90)) { stone(p, 2362, at(2362), 13, 74, -3, "#6f86d8"); stone(p, 2398, at(2398), 9, 40, 4); stone(p, 2498, at(2498), 8, 24, -4); stone(p, 2478, at(2478), 7, 19, 3); blade(p, 2512, at(2512) + 2, 1.42); }
      if (seen(2650, 90)) log(p, 2586, at(2586) + 1, 24, 5);
      if (seen(3120, 90)) cart(p, 3135, G + 1);
      if (seen(2900)) blade(p, 2905, G + 2, 1.7);
      if (seen(4110, 90)) stone(p, 4150, at(4150), 11, 46, 2, "#6f86d8");
      if (seen(4460)) { blade(p, 4462, at(4462) + 2, 1.3); blade(p, 4484, at(4484) + 2, 1.72); stone(p, 4500, at(4500), 9, 25, 3); }
      const r = rng(x0 + 1);
      for (const [x, n] of [[1392, 5], [1660, 7], [1958, 6], [2300, 4], [2600, 7], [2750, 5], [3190, 5], [3240, 6], [3535, 7], [3860, 6], [4060, 5], [4250, 6], [4690, 7]]) if (seen(x)) caps(p, x, 0, n, x);
      for (let i = 0; i < 20; i++) { const x = Math.min(x0 + r() * STEP, 11380 - i * 6), s = 1.5 + r() * 5, y = x > 3190 && x < 3600 ? G : at(x); if (x > from + 6 && Math.abs(L.ground(x - 8) - L.ground(x + 8)) < 9) p.shape([[x - s, y + 3, 1], [x - s * 0.5, y - s * 0.8, 1], [x + s * 0.6, y - s, 1], [x + s * 1.2, y + 3, 1]], { ramp: ROCK, base: 0.42, bevel: 2, gain: 0.6, grain: 0.2, dither: 0.2 }); }
      for (let i = 0; i < 9; i++) { const x = Math.min(from + hash(i, x0) * (x1 - from), 11190); if (!(x > 3585 && x < 3930) && paved(x) < 0.1) fern(p, x, x > 3190 && x < 3600 ? G : at(x), 0.6 + hash(i, 3) * 0.6, i + x0); }
      for (let x = from; x < Math.min(x1, 11400); x += 1.7) { const y = x > 3200 && x < 3600 ? G : at(x); if (noise(x / 26, 6) > (paved(x) > 0.1 ? 0.62 : 0.32) && Math.abs(at(x + 3) - at(x - 3)) < 20) p.line([[x, y + 2], [x + (hash(x | 0, 1) - 0.5) * 8, y - 2 - hash(x | 0, 2) * 10]], hash(x | 0, 3) > 0.7 ? MOSS[4] : MOSS[hash(x | 0, 4) > 0.5 ? 3 : 2]); }
      if (seen(2200)) { roots(p, 2222, at(2204), 5, 26, 31); for (let i = 0; i < 6; i++) ivy(p, 2197 - (i % 2) * 2 + i, at(2204) - 1, 14 + i * 4, i + 40); }
      for (const [x, y, k] of L.CRYSTALS) if (x > S.WIDE && seen(x)) S.crystal(p, x, y, k);
      for (const [x, y] of L.LANTERNS) if (x > S.WIDE && seen(x)) { p.oy -= L.ground(x - 14); S.lantern(p, x, y - L.ground(x - 14)); p.oy += L.ground(x - 14); }
    }
    p.light([...L.LANTERNS.filter(([x]) => x > S.WIDE && seen(x, 130)).flatMap(([x, y]) => [{ x, y, r: 96, color: "#d47a30", k: 0.72 }, { x, y: at(x) + 8, r: 100, flat: 0.3, color: "#d47a30", k: 0.6 }]), ...L.CRYSTALS.filter(([x]) => x > S.WIDE && seen(x, 130)).map(([x, y, k]) => ({ x, y: y - 12, r: 58 * k, color: "#7a3cf0", k: 0.66 })), ...(seen(3300, 200) ? [{ x: HOLE.spring, y: G + 140, r: 130, color: "#6a35d8", k: 0.7 }] : [])]);
    return { canvas: p.canvas(), x: x0, y: top };
  }
  let kept;
  const shrine = () => (kept ||= S.play());

  // The road's own earth, drawn in front of the hollow until someone goes in
  function cover() {
    const x0 = HOLE.l - 74, w = HOLE.r - x0 + 6, p = new Painter(w, 150 + DOWN, x0, G);
    for (let x = x0; x < HOLE.r; x++) for (let y = G + 1; y < G + 150 + DOWN; y++) { const right = HOLE.r - x - (noise(y / 9, 3) - 0.5) * 4; if (right > 0) earth(p, x, y, Math.min(y - G, right + Math.max(0, y - G - 150)), paved(x) > 0.1 && !(x > 3385 && x < 3450)); }
    for (let i = 0; i < 60; i++) { let a = 3392 + hash(i, 1) * 52, b = G; const dx = (hash(i, 2) - 0.5) * 1.6; for (let k = 0; k < 8 + hash(i, 3) * 16; k++) { b++; a += dx + Math.sin(k / 3 + i) * 0.5; p.px(a, b, BARK[3 + (i % 3)]); } }
    for (const [x, d] of [[3402, 15], [3413, 22], [3424, 18], [3436, 13]]) for (let k = 0; k < d; k++) p.px(x + Math.sin(k / 3 + x) * 1.6, G + 2 + k, k < 3 ? "#e6c4ff" : k < d * 0.6 ? "#9a4cff" : "#4a1b9c"); // light leaking up through the roots
    for (let i = 0; i < 17; i++) ivy(p, HOLE.r - 13 + i, G - 1, 34 + hash(i, 6) * 84, i + 3); // the mouth, curtained
    return { canvas: p.canvas(), x: x0, y: G };
  }
  // Each place under the ground is painted the first time someone goes in
  const under = (id, i) => { const q = L.SPACES.find((s) => s.id === id), x0 = q.l + i * STEP; return x0 < q.r ? (id === "hearth" ? wilds.village : wilds.room)(q, x0, STEP) : null; };
  return { STEP, count: Math.ceil(L.W / STEP), piece, cover, under, thorns: wilds.thorns, seal: wilds.seal, find: wilds.find, village: wilds.village };
})();
