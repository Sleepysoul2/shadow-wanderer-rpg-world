/* The landmarks of Whispering Woods past the old watch, and the places under it. woods.js lends its brushes (the kit)
   and calls back() behind the ground, front() before it, and room() for a place with a roof. */
SW.wilds = (kit) => {
  const { Painter, noise, fbm, hash, clamp, rng } = SW.paint, S = SW.shrine, L = SW.land, { G, MIST, BARK, ROCK, MOSS, box } = S, { at, earth, roots, ivy, caps, stone, blade, log, WOOD } = kit;
  const BONE = SW.ramps.bone, BRASS = ["#0a0705", "#1c130a", "#352512", "#573d1c", "#7e5c2c", "#a88444", "#d8bd78"], VOID = ["#1a0a40", "#4a1b9c", "#8b3cf0", "#d9a8ff"], PLASTER = ["#0b0a10", "#17151d", "#27232c", "#3a343d", "#514952", "#6c626a"];
  const st = (base = 0.42, bevel = 4) => ({ ramp: ROCK, base, bevel, gain: 0.6, grain: 0.14, dither: 0.3 }), wd = (base = 0.46, bevel = 2) => ({ ramp: WOOD, base, bevel, gain: 0.5, grain: 0.24 });
  const on = (p, x, m = 80) => x > p.ox - m && x < p.ox + p.w + m;
  const span = (p, a, b, fn) => { for (let x = Math.max(a, p.ox) | 0; x < Math.min(b, p.ox + p.w); x++) fn(x); };

  // One pixel of laid stone
  function brick(p, x, y, base, seed = 0, ramp = ROCK) {
    const row = Math.floor(y / 10), q = x + (row & 1) * 11 + Math.floor(hash(row, seed + 5) * 9), u = ((q % 22) + 22) % 22, v = ((y % 10) + 10) % 10;
    p.ramp(x, y, ramp, base + (hash(Math.floor(q / 22), row + seed) - 0.5) * 0.17 + (fbm(x / 9, y / 6, 2) - 0.5) * 0.26 - (u < 1.2 || v < 1 ? 0.17 : v < 2 ? -0.07 : 0), 0.35);
  }
  const slab = (p, l, r, y, h = 11) => p.shape([[l, y, 1], [r, y, 1], [r - 1, y + h * 0.6, 1], [r - 12, y + h, 1], [l + 9, y + h - 1, 1], [l + 2, y + h * 0.7, 1]], st(0.5)).line([[l + 1, y], [r - 2, y]], ROCK[6]);

  /* ---- the ravine and the water road above it ---- */
  function bank(p) { // the far side of the ravine, wet and dim, with thin falls
    span(p, 5900, 8330, (x) => {
      const top = G - 34 + (fbm(x / 70, 3, 3) - 0.5) * 70 + Math.max(0, 6120 - x) * 0.35 + Math.max(0, x - 8120) * 0.4, end = at(x) + 4;
      const fall = [6512, 7236, 7905].reduce((m, q) => Math.max(m, 1 - Math.abs(x - q - Math.sin(x) * 1) / 9), 0);
      for (let y = Math.max(top, p.oy) | 0; y < end; y++) {
        const k = (y - top) / (end - top), n = fbm(x / 26, y / 40, 4) - 0.5, cut2 = noise(x / 15, y / 60) > 0.62 ? -0.08 : 0;
        if (fall > 0 && noise(x / 2, y / 26) > 0.46 - fall * 0.3) p.ramp(x, y, MIST, 0.42 + noise(x / 1.5, y / 9) * 0.34, 0.6); else p.ramp(x, y, MIST, 0.1 + k * 0.17 + n * 0.3 + cut2 + (y - top < 3 ? 0.13 : 0), 0.7);
      }
    });
    for (let i = 0; i < 26; i++) { const x = 5960 + i * 92; if (on(p, x)) roots(p, x, G - 24 + noise(x / 70, 3) * 40, 4, 34, i + 60, MIST); }
    for (const [x, w] of [[6512, 26], [7236, 30], [7905, 24]]) if (on(p, x)) for (let q = -w; q <= w; q++) for (let v = 0; v < 5; v++) if (noise(q / 4, v + x) > 0.42) p.px(x + q, at(x) - 3 + v, MIST[v < 2 ? 6 : 4]); // foam
  }
  const PIERS = [5985, 6130, 6270, 6430, 6590, 6745, 6878, 7000, 7160, 7300, 7434, 7550, 7690, 7830, 7960];
  function aqueduct(p) {
    const decks = L.LEDGES.filter((q) => q.arch);
    for (const c of PIERS) { if (!on(p, c, 60)) continue; const deck = decks.find((q) => c >= q.l - 4 && c <= q.r + 4), top = G + (deck ? deck.y : -90) + 10, w = c === 6590 ? 34 : 15, y1 = at(c) + 10;
      for (let y = top | 0; y < y1; y++) { const e = w + (y > y1 - 30 ? 5 : 0) + (y < top + 16 ? 4 : 0); for (let x = c - e; x < c + e; x++) { const u = (x - c) / e; brick(p, x, y, 0.36 - u * 0.12 - (Math.abs(u) > 0.9 ? 0.1 : 0) - clamp((y - G) / 240) * 0.1, c); } } }
    for (const d of decks) {
      if (!on(p, (d.l + d.r) / 2, (d.r - d.l) / 2 + 20)) continue;
      const own = PIERS.filter((c) => c >= d.l - 4 && c <= d.r + 4), y0 = G + d.y;
      span(p, d.l, d.r, (x) => { // arches spring from pier to pier; a broken end just stops
        const a = [...own].reverse().find((c) => c <= x), b = own.find((c) => c > x), u = a && b ? clamp((x - a - 15) / (b - a - 30)) * 2 - 1 : null, rag = Math.min(x - d.l, d.r - x) < 14 ? noise(x / 3, d.l) * 14 : 0;
        const low = y0 + (u !== null && Math.abs(u) < 1 ? 17 + (1 - Math.sqrt(1 - u * u)) * 52 : own.length ? 30 - Math.min(24, Math.min(...own.map((c) => Math.abs(c - x))) * 0.24) : 14) - rag;
        for (let y = y0; y < low; y++) brick(p, x, y, 0.42 + (y - y0 < 2 ? 0.26 : 0) - (low - y < 5 ? -0.08 : 0) - (y - y0 > 6 && y - y0 < 9 ? 0.16 : 0), 3);
        if (hash(x >> 4, d.l) > 0.42) { const h = 5 + hash(x >> 4, 9) * 8; for (let y = y0 - h; y < y0; y++) brick(p, x, y, 0.3 + (y - y0 + h < 1.5 ? 0.12 : 0), 8); } // what is left of the parapet
      });
      for (let i = 0; i < (d.r - d.l) / 26; i++) { const x = d.l + 6 + hash(i, d.l) * (d.r - d.l - 12); if (on(p, x)) ivy(p, x, y0 + 4, 14 + hash(i, 4) * 52, i + d.l); }
    }
    span(p, 7076, 7108, (x) => { for (let y = G - 58 + noise(x / 5, 4) * 22; y < at(x) + 8; y++) brick(p, x, y | 0, 0.27 - (x - 7076) / 260, 31); }); // the stump the stones fell from
    for (const d of L.LEDGES.filter((q) => q.rubble && q.l > 7000 && q.l < 7300)) if (on(p, d.l)) { slab(p, d.l, d.r, G + d.y, 15); p.shape([[d.l + 10, G + d.y + 14, 1], [d.r - 9, G + d.y + 14, 1], [d.r - 15, G + d.y + 40, 1], [d.l + 18, G + d.y + 38, 1]], st(0.26)); } // the fallen pier
    if (on(p, 6590)) { const y = at(6590); p.shape([[6570, y + 2, 1], [6570, y - 48], [6590, y - 70, 1], [6610, y - 48], [6610, y + 2, 1]], { ramp: ["#020206", "#0a0814", "#1a1030"], base: 0.4, bevel: 14, gain: 0 }); } // a doorway someone walled up
    if (on(p, 7364)) { // the mouth of the den, ringed with ribs
      const y = at(7364); p.shape([[7326, y + 3, 1], [7330, y - 34], [7350, y - 60], [7374, y - 63], [7398, y - 40], [7404, y + 3, 1]], { ramp: ["#010103", "#060510", "#120d1e"], base: 0.35, bevel: 18, gain: 0.2 });
      for (const [a, h] of [[-46, 74], [-28, 88], [30, 90], [47, 70]]) p.shape([[7364 + a - 3, y + 3, 1], [7364 + a * 1.24, y - h * 0.5], [7364 + a * 0.62, y - h, 1], [7364 + a * 1.24 + 5, y - h * 0.48], [7364 + a + 4, y + 3, 1]], { ramp: BONE, base: 0.42, bevel: 3, gain: 0.6 });
    }
  }
  function skiff(p, x) { // the sexton got this far
    const y = at(x); p.shape([[x - 50, y - 15, 1], [x - 30, y - 7], [x + 26, y - 8], [x + 52, y - 21, 1], [x + 36, y + 4, 1], [x - 36, y + 4, 1]], { ...wd(0.4, 5), folds: [[[[x - 44, y - 6], [x + 44, y - 8]], 1, -0.3]] }).line([[x - 50, y - 15], [x - 30, y - 7], [x + 26, y - 8], [x + 52, y - 21]], WOOD[5]);
    p.shape([[x + 8, y - 8], [x + 12, y - 24], [x + 20, y - 27], [x + 26, y - 18], [x + 27, y - 7]], { ramp: ["#0a0810", "#1b1622", "#2f2836", "#463c4c"], base: 0.4, bevel: 5 }).shape([[x + 14, y - 26], [x + 17, y - 33], [x + 23, y - 32], [x + 24, y - 25]], { ramp: BONE, base: 0.4, bevel: 3 }).dot(x + 17, y - 29, "#050308").dot(x + 21, y - 29, "#050308");
  }

  /* ---- the crossroads ---- */
  function gallows(p) {
    const x = 5610, y = at(5610); S.tree(p, 211, x, 24, BARK, 0.4, y + 6, y - 330);
    p.shape([[x - 6, y - 128], [x - 60, y - 150], [x - 128, y - 146], [x - 130, y - 142], [x - 60, y - 142], [x - 4, y - 112]], { ramp: BARK, base: 0.42, bevel: 6, gain: 0.5, grain: 0.16 });
    for (const [a, l, s] of [[-116, 44, 1], [-82, 66, 0], [-46, 34, 2]]) { // iron cages, turned slowly by the wind once
      const X = x + a, T = y - 144 + l; for (let v = y - 144; v < T; v += 3) p.line([[X, v], [X, v + 1]], ROCK[4]);
      p.shape([[X - 9, T + 6, 1], [X, T, 1], [X + 9, T + 6, 1]], st(0.4, 2)); for (const q of [-9, -4, 0, 4, 8]) p.line([[X + q, T + 6], [X + q * 1.1, T + 34]], ROCK[q < 0 ? 5 : 3]); p.line([[X - 10, T + 18], [X + 10, T + 18]], ROCK[4]).line([[X - 10, T + 34], [X + 10, T + 34]], ROCK[5], { width: 2 });
      if (s) p.shape([[X - 5, T + 33], [X - 3, T + 20], [X + 2, T + 16], [X + 6, T + 24], [X + 6, T + 33]], { ramp: BONE, base: 0.24, bevel: 3 }).shape([[X - 3, T + 19], [X - 2, T + 12], [X + 4, T + 12], [X + 5, T + 18]], { ramp: BONE, base: 0.36, bevel: 3 });
    }
  }
  function post(p, x, y) { const w = wd(0.5); p.shape([[x - 3, y + 2, 1], [x - 3, y - 66, 1], [x + 3, y - 68, 1], [x + 3, y + 2, 1]], w); for (const [d, v, l] of [[1, 60, 34], [-1, 46, 32], [1, 34, 26]]) { p.shape([[x - d * 6, y - v, 1], [x + d * l, y - v + 2, 1], [x + d * (l + 7), y - v + 7, 1], [x + d * l, y - v + 11, 1], [x - d * 6, y - v + 10, 1]], { ...w, base: 0.4 + v / 500 }); for (let i = 0; i < 4; i++) p.line([[x + d * (4 + i * 5), y - v + 4], [x + d * (4 + i * 5) + 2, y - v + 7]], WOOD[1]); } }

  /* ---- Ashmere ---- */
  function house(p, l, r, top, seed, lit) {
    const y = at((l + r) / 2) + 2, a = l + 4, b = r - 4, eave = top + 36;
    span(p, a, b, (x) => { for (let v = eave - 6; v < y; v++) { const gone = fbm(x / 13, v / 13, 3) + (v - eave) / 700; if (gone > 0.62) p.ramp(x, v, WOOD, 0.14 + noise(x / 3, v / 14) * 0.2, 0.4); else p.ramp(x, v, PLASTER, 0.5 + (fbm(x / 20, v / 16, 3) - 0.5) * 0.5 - (v - eave < 12 ? 0.22 : 0) - (gone > 0.59 ? 0.2 : 0), 0.5); } });
    for (const x of [a, (a + b) / 2 - 3, b - 6]) p.shape(box(x, eave - 6, 6, y - eave + 6), wd(0.36)); // the frame
    p.shape(box(a, eave + 14, b - a, 5), wd(0.34)).line([[a + 6, y - 4], [(a + b) / 2 - 3, eave + 18]], WOOD[3], { width: 3 });
    const d = l + (r - l) * 0.72; p.shape(box(d - 13, y - 42, 26, 42), wd(0.28, 3)); for (let q = -8; q < 12; q += 6) p.line([[d + q, y - 40], [d + q, y]], WOOD[1]); p.line([[d - 12, y - 28], [d + 12, y - 22]], WOOD[5], { width: 3 }).line([[d - 12, y - 14], [d + 12, y - 19]], WOOD[4], { width: 3 });
    const w = l + (r - l) * 0.28; p.shape(box(w - 10, y - 38, 20, 18), lit ? { ramp: ["#3a1a0c", "#8a4a1c", "#e09a48"], base: 0.5, bevel: 6, gain: 0 } : { ramp: ["#020205", "#0a0912"], base: 0.4 }).line([[w, y - 38], [w, y - 21]], WOOD[2], { width: 2 }).line([[w - 10, y - 29], [w + 10, y - 29]], WOOD[2], { width: 2 });
    p.shape([[l - 2, top, 1], [r + 2, top, 1], [r + 24, eave + 6, 1], [r + 12, eave + 9, 1], [(l + r) / 2, eave + 3], [l - 10, eave + 10, 1], [l - 24, eave + 7, 1]], { ramp: ["#08070d", "#13111b", "#211d2b", "#332d3e", "#4a4355"], base: 0.46, bevel: 5, gain: 0.5, grain: 0.16 });
    for (let row = 0; row < 5; row++) { const v = top + 3 + row * 8, e = row * 5; for (let x = l - e; x < r + e; x += 9) if (hash(x | 0, row + seed) > 0.14) p.line([[x + (row & 1) * 4, v], [x + (row & 1) * 4 + 1, v + 6], [x + (row & 1) * 4 + 7, v + 6]], hash(x | 0, seed) > 0.7 ? "#4a4355" : "#100e17"); else p.shape(box(x, v, 9, 7), { ramp: ["#030306"], base: 0.5 }); } // slates, some lost
    p.line([[l - 2, top], [r + 1, top]], "#6a6178", { width: 2 });
    for (let x = l - 18; x < r + 18; x += 1.7) if (noise(x / 13, seed) > 0.55) p.line([[x, eave + 7], [x, eave + 9 + hash(x | 0, 3) * 9]], MOSS[3]);
  }
  function tower(p) {
    const l = 9366, r = 9434, top = G - 222, y = at(9400) + 2;
    span(p, l, r, (x) => { for (let v = top + 8; v < y; v++) { const o = v > top + 26 && v < top + 78 && Math.abs(x - 9400) < 21 && v > top + 26 + (Math.abs(x - 9400) / 21) ** 2 * 16; if (!o) brick(p, x, v, 0.4 - ((x - l) / 68) * 0.16 - clamp((v - top) / 400) * 0.1, 21); } }); // the belfry stands open and empty
    p.shape([[l - 7, top, 1], [r + 7, top, 1], [r + 4, top + 9, 1], [l - 4, top + 9, 1]], st(0.52, 3)).shape(box(l - 5, top + 80, 78, 8), st(0.48, 3)).line([[l - 6, top], [r + 5, top]], ROCK[6]);
    for (const x of [l - 5, l + 14, r - 22]) p.shape([[x, top, 1], [x + 1, top - 12 - (x % 5), 1], [x + 9, top - 9, 1], [x + 10, top, 1]], st(0.44, 3));
    p.line([[9400, top + 27], [9400, top + 40]], ROCK[4]).line([[9385, top + 30], [9415, top + 30]], WOOD[4], { width: 3 });
    p.shape([[9374, y, 1], [9374, y - 46], [9400, y - 68, 1], [9426, y - 46], [9426, y, 1]], st(0.5, 5)).shape([[9381, y, 1], [9381, y - 43], [9400, y - 59, 1], [9419, y - 43], [9419, y, 1]], { ramp: ["#07060c", "#14121d", "#252233", "#3a3650"], base: 0.4, bevel: 3, grain: 0.1 }); // iron doors to the crypt
    for (const x of [9388, 9400, 9412]) p.line([[x, y - 48], [x, y]], "#07060c"); for (const v of [14, 34]) p.line([[9382, y - v], [9418, y - v]], BRASS[3], { width: 2 }); p.shape(box(9396, y - 30, 8, 10), { ramp: BRASS, base: 0.6, bevel: 2 }).dot(9400, y - 26, "#050308");
    for (const [x, n] of [[l + 2, 120], [l + 8, 64], [r - 4, 90]]) ivy(p, x, top + 8, n, x);
  }
  function hamlet(p) {
    if (on(p, 8996, 100)) house(p, 8936, 9060, G - 134, 3, true);
    if (on(p, 9184, 100)) house(p, 9122, 9246, G - 140, 8, false);
    if (on(p, 8770, 110)) { const y = at(8770); p.shape([[8724, y + 2, 1], [8726, y - 40, 1], [8742, y - 64, 1], [8752, y - 46, 1], [8764, y - 52, 1], [8770, y + 2, 1]], { ramp: PLASTER, base: 0.36, bevel: 4, grain: 0.14 }); p.shape(box(8756, y - 46, 28, 47), wd(0.34, 3)); for (let i = 0; i < 4; i++) p.line([[8762 + i * 4, y - 34], [8762 + i * 4, y - 25]], "#c8c4d8"); p.line([[8761, y - 27], [8776, y - 32]], "#c8c4d8"); } // chalk: four, then three
    if (on(p, 9312)) { span(p, 9296, 9330, (x) => { for (let v = G - 176; v < at(9312) + 2; v++) { const w = v > at(9312) - 40 ? 0 : 6; if (x > 9296 + w * 0.4 && x < 9330 - w * 0.4) brick(p, x, v, 0.36 - (x - 9296) / 240, 33); } }); p.shape([[9293, G - 176, 1], [9333, G - 176, 1], [9330, G - 168, 1], [9296, G - 168, 1]], st(0.5, 3)); for (const [x, h] of [[9270, 30], [9282, 46], [9344, 38]]) p.shape([[x - 3, at(x) + 2, 1], [x - 2, at(x) - h, 1], [x + 2, at(x) - h + 7, 1], [x + 4, at(x) + 2, 1]], { ramp: BARK, base: 0.3, bevel: 2 }); } // only the chimney outlived the fire
    if (on(p, 9400, 60)) tower(p);
    if (on(p, 9600, 200)) for (let i = 0; i < 9; i++) { const x = 9482 + i * 31, y = at(x); if (i % 3 === 1) p.shape([[x - 2, y + 2, 1], [x - 2, y - 32, 1], [x + 2, y - 32, 1], [x + 2, y + 2, 1]], st(0.4, 2)).shape(box(x - 9, y - 25, 18, 4), st(0.42, 2)); else stone(p, x, y, 8, 21 + (i % 4) * 4, (i % 3) - 1); }
  }
  function yard(p) { // things in front of the houses
    if (on(p, 8893)) { const y = at(8893) + 1; for (const [x, v, w, h] of [[8872, 24, 42, 25], [8876, 44, 34, 21]]) { p.shape(box(x, y - v, w, h), wd(0.44, 3)); p.line([[x + 2, y - v + 2], [x + w - 3, y - v + h - 3]], WOOD[2], { width: 2 }).line([[x + 1, y - v], [x + w - 2, y - v]], WOOD[5]); } }
    if (on(p, 8690)) { const x = 8690, y = at(x); for (const q of [-20, 18]) p.shape(box(x + q, y - 54, 4, 54), wd(0.42)); p.shape([[x - 30, y - 52, 1], [x, y - 70, 1], [x + 30, y - 52, 1], [x + 25, y - 48, 1], [x - 25, y - 48, 1]], wd(0.36, 3)).line([[x, y - 60], [x, y - 24]], WOOD[4]); span(p, x - 25, x + 25, (X) => { for (let v = y - 21; v < y + 2; v++) brick(p, X, v, 0.44 - (X - x) / 180, 5); }); p.shape(box(x - 28, y - 24, 56, 6), st(0.54, 3)); }
    if (on(p, 8620)) hearth(p, 8620, at(8620));
  }
  function hearth(p, x, y) { for (const [a, b] of [[-13, 10], [13, -10]]) p.shape([[x + a - 2, y + 1, 1], [x + b, y - 13, 1], [x + b + 4, y - 10, 1], [x + a + 4, y + 2, 1]], { ramp: BARK, base: 0.4, bevel: 2 }); for (const q of [-19, -12, 11, 18]) p.shape([[x + q - 5, y + 3, 1], [x + q - 3, y - 6], [x + q + 3, y - 6], [x + q + 5, y + 3, 1]], st(0.44, 3)); }

  /* ---- the king's road ---- */
  function king(p) {
    if (on(p, 10620, 120)) { // a face as tall as a house, lying where it fell
      const x = 10606, y = at(10620), dark = { ramp: ["#020207", "#0a0b18", "#151728"], base: 0.4, bevel: 5 };
      p.shape([[x - 60, y + 6, 1], [x - 74, y - 30], [x - 70, y - 84], [x - 40, y - 122], [x + 2, y - 128], [x + 34, y - 116], [x + 46, y - 96, 1], [x + 44, y - 84], [x + 52, y - 74], [x + 74, y - 46, 1], [x + 58, y - 38], [x + 62, y - 30], [x + 54, y - 25], [x + 62, y - 18], [x + 54, y - 8], [x + 58, y + 6, 1]], { ...st(0.38, 20), gain: 0.8, folds: [[[[x + 40, y - 40], [x + 22, y - 34], [x + 14, y - 14]], 2.4, -0.26], [[[x - 6, y - 124], [x - 14, y - 98], [x - 4, y - 78], [x - 20, y - 40]], 1.6, -0.5]] });
      p.shape([[x + 12, y - 92, 1], [x + 30, y - 100], [x + 50, y - 90, 1], [x + 46, y - 80], [x + 20, y - 82]], st(0.52, 5)).shape([[x + 20, y - 82, 1], [x + 44, y - 81, 1], [x + 40, y - 68], [x + 26, y - 67]], dark).shape([[x + 36, y - 30], [x + 60, y - 28, 1], [x + 58, y - 24, 1], [x + 38, y - 24]], dark); // brow, eye, mouth
      p.shape([[x - 24, y - 78], [x - 8, y - 82], [x - 6, y - 62], [x - 16, y - 48], [x - 26, y - 58]], { ...st(0.44, 6), folds: [[[[x - 20, y - 72], [x - 12, y - 66], [x - 17, y - 56]], 1.6, -0.4]] }); // ear
      for (let i = 0; i < 9; i++) p.shape([[x - 30 + i * 9, y - 30 + Math.abs(i - 5) * 2], [x - 24 + i * 9, y - 28 + Math.abs(i - 5) * 2], [x - 22 + i * 9, y + 5, 1], [x - 34 + i * 9, y + 5, 1]], st(0.34 + (i & 1) * 0.1, 4)); // beard
      p.line([[x + 32, y - 68], [x + 30, y - 46], [x + 36, y - 34]], MIST[6]).line([[x + 33, y - 68], [x + 31, y - 46], [x + 37, y - 34]], MIST[4]); // something still runs from its eye
      const gilt = { ramp: BRASS.slice(0, 6), base: 0.36, bevel: 4, gain: 0.7, grain: 0.18 }; p.shape([[x - 76, y - 78, 1], [x - 44, y - 126], [x + 4, y - 134], [x + 48, y - 106, 1], [x + 48, y - 95, 1], [x + 4, y - 120], [x - 38, y - 112], [x - 70, y - 66, 1]], { ...gilt, folds: [[[[x - 72, y - 73], [x - 40, y - 118], [x + 4, y - 126], [x + 47, y - 100]], 1.2, -0.4]] });
      for (const [a, b, h, q] of [[-62, -98, 26, -16], [-34, -124, 16, -4], [2, -132, 40, 0], [32, -116, 24, 10]]) p.shape([[x + a - 10, y + b + 7, 1], [x + a + q - 3, y + b - h, 1], [x + a + q + 2, y + b - h + 8, 1], [x + a + 11, y + b + 6, 1]], gilt);
      for (let i = 0; i < 9; i++) ivy(p, x - 60 + i * 13, y - 106 + Math.abs(i - 4) * 5, 20 + hash(i, 77) * 40, i + 90);
    }
    if (on(p, 11150, 100)) { // his sword, still upright, and the hand that let it go
      const x = 11150, y = at(x), t = G - 246, s = { ramp: ["#0a0c16", "#171b2a", "#2a3046", "#434b66", "#666f8c", "#98a1ba"], base: 0.42, bevel: 9, gain: 0.7, grain: 0.1 };
      p.shape([[x - 14, t + 8, 1], [x + 14, t + 8, 1], [x + 16, y + 6, 1], [x - 16, y + 6, 1]], { ...s, folds: [[[[x, t + 8], [x, y]], 2, -0.36], [[[x + 10, t + 40], [x + 3, t + 56], [x + 11, t + 70]], 1.4, -0.5]] });
      p.shape([[x - 42, t, 1], [x + 42, t, 1], [x + 38, t + 11, 1], [x, t + 15], [x - 38, t + 11, 1]], { ramp: BRASS, base: 0.48, bevel: 5, gain: 0.6, grain: 0.1 }).line([[x - 41, t], [x + 40, t]], BRASS[6]); p.shape([[x - 7, t + 1, 1], [x - 5, t - 58, 1], [x + 5, t - 58, 1], [x + 7, t + 1, 1]], { ramp: WOOD, base: 0.4, bevel: 5, folds: [0, 1, 2, 3, 4].map((i) => [[[x - 7, t - 8 - i * 11], [x + 7, t - 13 - i * 11]], 1.2, -0.3]) }); p.shape([[x - 11, t - 66], [x, t - 78], [x + 11, t - 66], [x, t - 55]], { ramp: BRASS, base: 0.5, bevel: 6 }).shape([[x - 4, t - 66], [x, t - 71], [x + 4, t - 66], [x, t - 61]], { ramp: VOID, base: 0.6, bevel: 3 });
      const X = 11058, H = G - 200; p.shape([[X - 40, y + 5, 1], [X - 34, H + 22], [X - 26, H, 1], [X + 28, H, 1], [X + 38, H + 18], [X + 34, y + 5, 1]], st(0.4, 12)); for (let i = 0; i < 4; i++) p.shape([[X - 26 + i * 14, H, 1], [X - 14 + i * 14, H, 1], [X - 12 + i * 14, H + 26], [X - 16 + i * 14, H + 32], [X - 25 + i * 14, H + 30]], st(0.5, 5));
    }
    for (const [x, t, b] of [[9990, 60, false], [10180, 100, true], [10330, 40, false], [10480, 30, true], [10800, 44, false], [10960, 96, true]]) if (on(p, x)) { p.oy -= at(x) - G; S.column(p, x, t + 40, b); p.oy += at(x) - G; }
  }
  function chasm(p) { // the bridge ends in the air
    const y0 = at(11400); if (p.ox + p.w < 11120) return;
    span(p, 11120, L.W, (x) => { const end = 11412 + noise(3, x / 7) * 10; for (let y = y0; y < p.oy + p.h; y++) { if (x < 11200 && x < 11196 - noise((y / 15) | 0, 7) * 70) continue; /* the footing is set raggedly into the earth */ const d = y - y0, e = end - d * 0.32 - noise(y / 7, 2) * 16, u = (((x - 11240) % 150) + 150) % 150, open = d > 34 && d > 34 + ((u - 75) / 60) ** 2 * 60 && Math.abs(u - 75) < 58 && x > 11240; if (x < e && !open) brick(p, x, y, 0.42 + (d < 2 ? 0.24 : 0) - clamp(d / 150) * 0.26, 12); else { const k = clamp((d - 6) / 120); if (k > 0) p.px(x, y, MIST[clamp(Math.floor(3.4 - k * 2.6 + noise(x / 30, y / 9) * 1.2), 0, 4)], Math.min(1, k * 1.6)); } } });
    for (const x of [11220, 11262, 11310, 11362]) p.shape([[x, y0 + 1, 1], [x, y0 - 15 - (x % 7), 1], [x + 14, y0 - 13, 1], [x + 15, y0 + 1, 1]], st(0.4, 3));
    for (const [x, h] of [[11372, 34], [11404, 30]]) p.shape([[x - 2, y0 + 2, 1], [x - 2, y0 - h, 1], [x + 3, y0 - h, 1], [x + 3, y0 + 2, 1]], wd(0.5)); // two posts and a rope, where the stair goes down toward the chapel
    p.line([[11374, y0 - 28], [11389, y0 - 20], [11405, y0 - 25]], "#8f8178");
    for (let i = 0; i < 9; i++) { const x = 11404 + i * 8, y = y0 + 12 + i * 15; p.shape(box(x, y, 17 - (i * 5) % 7, 6), { ramp: MIST.slice(1, 7), base: 0.62 - i * 0.05, bevel: 2 }); }
    p.shape([[11488, y0 - 8, 1], [11500, y0 - 2], [11496, y0 + 26], [11506, y0 + 60, 1], [11521, y0 + 60, 1], [11521, y0 - 8, 1]], { ...st(0.3, 5), ramp: MIST }); // the other half
  }

  function thorns(tall = 300, seed = 3) { // a wall of black briars with something violet in the wood
    const w = 130, p = new Painter(w, tall), r = rng(seed);
    for (let i = 0; i < 24; i++) {
      let x = w / 2 + (r() - 0.5) * 66, y = tall + 4, a = -Math.PI / 2 + (r() - 0.5) * 0.7; const k = 6.5 - i * 0.16, n = Math.ceil((tall / 17) * (0.45 + r() * 0.8)), A = [], B = [], bark = { ramp: BARK, base: 0.24 + (i / 24) * 0.22, bevel: k, gain: 0.75, grain: 0.05, dither: 0.3 }, spikes = [];
      for (let q = 0; q < n && y > 10; q++) { const t = k * (1 - q / (n + 3)); A.push([x + Math.sin(a) * t, y - Math.cos(a) * t]); B.unshift([x - Math.sin(a) * t, y + Math.cos(a) * t]); if (q && r() > 0.3) spikes.push([x, y, r() > 0.5 ? 1 : -1, t]); x = clamp(x + Math.cos(a) * 17, 12, w - 12); y += Math.sin(a) * 17; a = clamp(a + (r() - 0.5) * 1.3, -2.7, -0.45); }
      if (A.length < 3) continue;
      for (const [sx, sy, d, t] of spikes) p.shape([[sx + d * t * 0.5, sy + 3, 1], [sx + d * (t + 10), sy - 7, 1], [sx + d * t * 0.5, sy - 2, 1]], { ramp: ["#0c0712", "#26123a", "#5a2888"], base: 0.4, bevel: 2 });
      p.shape([...A, [x, y, 1], ...B], bark);
    }
    for (let i = 0; i < 30; i++) { const x = 20 + r() * (w - 40), y = 14 + r() * (tall - 20); if (p.solid(x | 0, y | 0)) p.dot(x, y, VOID[3]).dot(x + 1, y, VOID[2]).dot(x, y + 1, VOID[2]); }
    return p.canvas();
  }
  function seal() { const p = new Painter(44, 74); for (let y = 0; y < 74; y++) for (let x = 0; x < 44; x++) { const a = Math.abs(x - 22) / 21; if (a < 1 && y > 2 + a * a * 22) brick(p, x, y, 0.4 - x / 260, 40); } p.line([[20, 8], [26, 22], [18, 34], [25, 48], [20, 72]], ROCK[0], { width: 2 }).line([[26, 22], [38, 30]], ROCK[0]).line([[18, 34], [6, 42]], ROCK[0]).line([[25, 48], [36, 58]], ROCK[0]).line([[21, 9], [27, 22]], "#7a34e0"); return p.canvas(); }

  /* ---- things to find ---- */
  function find(kind, open) {
    const p = new Painter(44, 40), y = 38;
    if (kind === "chest") {
      p.shape([[7, y, 1], [6, y - 14, 1], [37, y - 14, 1], [36, y, 1]], wd(0.46, 4));
      if (open) p.shape([[6, y - 14, 1], [9, y - 27], [34, y - 27], [37, y - 14, 1]], wd(0.26, 4)).shape(box(9, y - 16, 26, 5), { ramp: ["#030206"], base: 0.5 }); else p.shape([[6, y - 13, 1], [7, y - 20], [12, y - 24], [31, y - 24], [36, y - 20], [37, y - 13, 1]], wd(0.54, 5));
      for (const x of [10, 30]) p.shape(box(x, y - (open ? 14 : 23), 3, open ? 14 : 23), { ramp: BRASS, base: 0.52, bevel: 2 }); p.line([[6, y - 14], [36, y - 14]], BRASS[4], { width: 2 }); if (!open) p.shape(box(19, y - 17, 6, 7), { ramp: BRASS, base: 0.72, bevel: 2 }).dot(21, y - 14, "#050308");
    }
    if (kind === "lore") p.shape([[13, y + 1, 1], [14, y - 24], [22, y - 30], [30, y - 24], [31, y + 1, 1]], st(0.44, 4)).line([[18, y - 21], [26, y - 21]], "#8fa4f0").line([[17, y - 16], [27, y - 16]], "#6f86d8").line([[18, y - 11], [25, y - 11]], "#6f86d8").line([[18, y - 6], [23, y - 6]], "#4a5a9a");
    if (kind === "cap") for (const [x, h, w] of [[14, 8, 4], [22, 14, 6], [30, 7, 4]]) p.line([[x, y], [x, y - h]], "#7a8cae", { width: 2 }).shape([[x - w, y - h + 1, 1], [x - w * 0.6, y - h - w], [x + w * 0.7, y - h - w], [x + w + 1, y - h + 1, 1]], { ramp: ["#1d3f6e", "#3a86b0", "#8fe0e6", "#e8ffff"], base: 0.55, bevel: 3 });
    if (kind === "shard") p.shape([[17, y, 1], [14, y - 12, 1], [19, y - 25, 1], [22, y, 1]], { ramp: SW.ramps.crystal, base: 0.66, bevel: 3 }).shape([[22, y, 1], [19, y - 25, 1], [27, y - 14, 1], [28, y, 1]], { ramp: SW.ramps.crystal, base: 0.42, bevel: 3 }).line([[19, y - 24], [22, y - 2]], "#f4e2ff");
    if (kind === "key") p.line([[14, y - 6], [30, y - 6]], BRASS[6], { width: 2 }).line([[14, y - 5], [30, y - 5]], BRASS[4]).line([[27, y - 5], [27, y - 1]], BRASS[5], { width: 2 }).line([[31, y - 5], [31, y]], BRASS[5], { width: 2 }).shape([[7, y - 6], [11, y - 11], [16, y - 6], [11, y - 1]], { ramp: BRASS, base: 0.72, bevel: 2 }).dot(11, y - 6, "#050308").dot(12, y - 6, "#050308");
    return p.canvas();
  }

  /* ---- places with a roof ---- */
  const HIGH = { crypt: 208, den: 190, cell: 150 };
  const roof = (id, x) => at(x) - HIGH[id] - (id === "den" ? noise(x / 34, 5) * 60 - noise(x / 9, 6) * 16 : id === "crypt" ? 0 : 0);
  function room(q, x0, w) {
    const id = q.id, grounds = []; for (let x = x0; x <= x0 + w; x += 8) grounds.push(at(x));
    const top = Math.floor(Math.min(...grounds) - 330), p = new Painter(w, Math.ceil(Math.max(...grounds) + 190) - top, x0, top), rough = id === "den", r = rng(x0);
    for (let x = x0; x < x0 + w; x++) {
      const y0 = roof(id, x), y1 = at(x), side = Math.min(x - q.l, q.r - x) - 14 - noise(x0, 3) * 4;
      for (let y = top; y < y1; y++) {
        const wall = side - noise(y / 11, id.length) * 12;
        if (y < y0 || wall < 0) { const d = Math.max(y0 - y, -wall); p.ramp(x, y, rough ? BARK : ROCK, 0.36 - clamp(d / 34) * 0.36 + (fbm(x / 9, y / 7, 3) - 0.5) * 0.3, 0.4); continue; }
        const k = clamp((y - y0) / 40), dim = 0.13 + k * 0.05;
        if (rough) p.ramp(x, y, ROCK, dim + (fbm(x / 30, y / 18, 4) - 0.5) * 0.52 + (noise(x / 12, y / 50) > 0.66 ? -0.05 : 0), 0.6); else brick(p, x, y, dim + 0.09, 50);
      }
      for (let y = y1; y < top + p.h; y++) earth(p, x, y, Math.min(y - y1, 80), !rough);
    }
    const lamp = (x, y) => { for (let i = 0; i < 3; i++) p.shape(box(x - 5 + i * 4, y - 5 - ((i * 7) % 4), 3, 6 + ((i * 7) % 4)), { ramp: ["#4a4038", "#8a7a68", "#cabaa0"], base: 0.5, bevel: 1 }).px(x - 4 + i * 4, y - 7 - ((i * 7) % 4), "#ffc870"); };
    const chain = (x, y, n) => { for (let i = 0; i < n; i++) p.line([[x + (i & 1), y + i * 4], [x + (i & 1), y + i * 4 + 2]], ROCK[i % 3 ? 4 : 5]); };
    const bones = (x, n) => { const y = at(x); for (let i = 0; i < n; i++) { const a = x + (r() - 0.5) * 50, l = 5 + r() * 9, t = r() * 0.7 - 0.35; p.line([[a, y - r() * 5], [a + Math.cos(t) * l, y - 2 + Math.sin(t) * l * 0.4]], BONE[3 + ((r() * 2) | 0)], { width: 2 }); } p.shape([[x - 5, y + 1], [x - 5, y - 6], [x, y - 9], [x + 5, y - 6], [x + 4, y + 1]], { ramp: BONE, base: 0.42, bevel: 3 }).dot(x - 1, y - 4, "#050308").dot(x + 3, y - 4, "#050308"); };
    const way = (x, light) => { const y = at(x); p.shape([[x - 25, y + 1, 1], [x - 25, y - 50], [x, y - 74, 1], [x + 25, y - 50], [x + 25, y + 1, 1]], st(0.4, 5)).shape([[x - 17, y + 1, 1], [x - 17, y - 47], [x, y - 64, 1], [x + 17, y - 47], [x + 17, y + 1, 1]], { ramp: light, base: 0.5, bevel: 16, gain: 0, grad: [0.2, -0.3] }); for (let i = 0; i < 4; i++) p.shape(box(x - 17 + i * 3, y - 4 - i * 6, 34 - i * 6, 5), st(0.4, 2)); };
    const door = L.DOORS.find((d) => d.id === id + "-out"); if (on(p, door.x)) way(door.x, MIST.slice(1, 6));
    if (id === "crypt") {
      for (let x = 12990; x < 14700; x += 158) if (on(p, x) && Math.abs(x - L.BELL) > 60) { p.oy -= at(x) - G; S.column(p, x, G - HIGH.crypt + 18, x % 4 === 0); p.oy += at(x) - G; }
      for (let x = 13066; x < 14300; x += 158) if (on(p, x)) { const y = at(x); for (const v of [118, 74]) { p.shape([[x - 24, y - v + 34, 1], [x - 24, y - v + 6], [x, y - v - 6], [x + 24, y - v + 6], [x + 24, y - v + 34, 1]], { ramp: ["#020206", "#0b0a14"], base: 0.4 }); for (const s of [-14, 0, 13]) if (hash(x + s, v) > 0.25) p.shape([[x + s - 5, y - v + 34], [x + s - 5, y - v + 27], [x + s, y - v + 23], [x + s + 5, y - v + 27], [x + s + 4, y - v + 34]], { ramp: BONE, base: 0.34, bevel: 3 }).dot(x + s - 2, y - v + 29, "#050308").dot(x + s + 2, y - v + 29, "#050308"); lamp(x + 19, y - v + 34); } }
      for (const x of [13205, 13590, 13960]) if (on(p, x)) { const y = at(x); p.shape(box(x - 38, y - 22, 76, 24), st(0.4, 4)).shape([[x - 43, y - 30, 1], [x + 40, y - 30 + (x % 3) * 3, 1], [x + 40, y - 21 + (x % 3) * 2, 1], [x - 43, y - 21, 1]], st(0.5, 4)).line([[x - 24, y - 12], [x + 24, y - 12]], ROCK[2]); lamp(x - 30, y - 30); }
      for (const [x, n] of [[13290, 16], [13500, 9], [13870, 20], [14210, 24], [14390, 14]]) if (on(p, x)) chain(x, roof(id, x), n);
      for (const x of [13360, 13760, 14260, 14620]) if (on(p, x)) bones(x, 9);
      if (on(p, L.BELL, 110)) { // the bell they buried
        const x = L.BELL, y = at(x), T = y - 142; for (let v = roof(id, x); v < T; v += 5) p.shape(box(x - 3 + ((v / 5) & 1) * 2, v, 5, 4), st(0.4, 2));
        p.shape([[x - 12, T + 3], [x - 7, T - 10], [x + 7, T - 10], [x + 12, T + 3]], { ramp: BRASS, base: 0.4, bevel: 4 });
        p.shape([[x - 66, y - 6, 1], [x - 60, y - 16], [x - 46, y - 40], [x - 40, y - 96], [x - 26, T + 8], [x, T], [x + 26, T + 8], [x + 40, y - 96], [x + 46, y - 40], [x + 60, y - 16], [x + 66, y - 6, 1], [x + 40, y + 2], [x - 40, y + 2]], { ramp: BRASS, base: 0.42, bevel: 34, gain: 0.8, grain: 0.1, folds: [[[[x - 56, y - 22], [x, y - 18], [x + 56, y - 22]], 1.6, -0.34], [[[x - 40, y - 92], [x, y - 88], [x + 40, y - 92]], 1.6, -0.3], [[[x - 38, y - 100], [x, y - 96], [x + 38, y - 100]], 1.2, 0.2]] });
        p.line([[x + 10, y - 2], [x + 16, y - 24], [x + 7, y - 40], [x + 17, y - 62]], VOID[0], { width: 3 }).line([[x + 11, y - 2], [x + 17, y - 24], [x + 8, y - 40], [x + 18, y - 62]], VOID[3]);
        for (let i = 0; i < 7; i++) { const a = x - 33 + i * 11, v = y - 66 + Math.abs(i - 3); p.line([[a, v - 6], [a, v + 6]], BRASS[1]).line([[a, v - (i % 2) * 5], [a + 4, v - 3 + (i % 3) * 3]], BRASS[1]); }
      }
    }
    if (id === "den") {
      for (let i = 0; i < 22; i++) { const x = x0 + r() * w, y = roof(id, x), l = 12 + r() * 34; p.shape([[x - 5 - r() * 5, y - 4, 1], [x, y + l, 1], [x + 5 + r() * 5, y - 4, 1]], { ramp: ROCK, base: 0.3, bevel: 4, gain: 0.6 }); if (i % 3 === 0) roots(p, x + 20, y, 4, 60, i); }
      for (const x of [15530, 15800, 16000, 16190, 16420]) if (on(p, x)) bones(x, 14);
      for (const [c, k] of [[15690, 1], [16250, 1.3]]) if (on(p, c, 140)) for (let i = 0; i < 6; i++) { const x = c - 60 * k + i * 26 * k, y = at(x), h = (84 + Math.sin(i / 5 * Math.PI) * 60) * k; p.shape([[x - 4, y + 3, 1], [x - 16 * k, y - h * 0.5], [x + 10 * k, y - h, 1], [x - 8 * k, y - h * 0.5], [x + 5, y + 3, 1]], { ramp: BONE, base: 0.24, bevel: 4, gain: 0.5 }); } // a great beast died here first
      if (on(p, 16540, 110)) { const x = 16540, y = at(x); for (let i = 0; i < 90; i++) { const a = r() * Math.PI, d = 34 + r() * 26, X = x + Math.cos(a) * d * 1.3, Y = y - Math.sin(a) * d * 0.3; p.line([[X, Y], [X + (r() - 0.5) * 24, Y + (r() - 0.5) * 7]], r() > 0.4 ? BONE[2 + ((r() * 3) | 0)] : WOOD[2 + ((r() * 2) | 0)], { width: 1 + (r() > 0.6) }); } }
      for (let i = 0; i < 5; i++) { const x = 16080 + i * 9; if (on(p, x)) p.line([[x, at(x) - 90], [x + 16, at(x) - 48]], ROCK[0], { width: 2 }).line([[x + 1, at(x) - 90], [x + 17, at(x) - 48]], ROCK[4]); }
    }
    if (id === "cell" && on(p, 17600, 160)) { // the Keepers painted what they were waiting for
      const x = 17600, y = at(x) - 74, gold = "#b89552", dim = "#6e5a34"; p.shape(box(x - 118, y - 52, 236, 104), { ramp: PLASTER, base: 0.34, bevel: 4, gain: 0.3, grain: 0.1 });
      for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; p.px(x + Math.cos(a) * 34, y + Math.sin(a) * 34, gold); if (i % 4 === 0) p.line([[x + Math.cos(a) * 37, y + Math.sin(a) * 37], [x + Math.cos(a) * 44, y + Math.sin(a) * 44]], dim); }
      p.shape([[x - 12, y + 28, 1], [x - 9, y - 4], [x, y - 20], [x + 9, y - 4], [x + 12, y + 28, 1]], { ramp: ["#0a0812", "#1c1730", "#322a4e"], base: 0.4, bevel: 5 }).line([[x - 3, y - 7], [x - 2, y - 7]], "#c78cff").line([[x + 2, y - 7], [x + 3, y - 7]], "#c78cff");
      const W = [(X) => p.line([[X, y - 34], [X, y + 30]], gold, { width: 3 }).line([[X - 6, y + 14], [X + 8, y + 14]], gold, { width: 2 }), (X) => p.line([[X - 5, y - 18], [X - 5, y + 20]], gold, { width: 2 }).line([[X + 5, y - 18], [X + 5, y + 20]], gold, { width: 2 }), (X) => { p.line([[X, y - 30], [X, y + 28]], gold, { width: 2 }).line([[X - 5, y + 12], [X + 6, y + 12]], gold); for (let i = 0; i < 4; i++) p.line([[X - 3, y - 22 + i * 8], [X + 4, y - 19 + i * 8]], gold); }]; // greatsword, dual blades, runeblade
      const V = [(X) => p.line([[X, y - 20], [X, y + 32]], gold, { width: 2 }).line([[X - 5, y - 26], [X, y - 34], [X + 6, y - 26], [X, y - 19], [X - 5, y - 26]], gold), // staff, hammer, scythe
        (X) => p.line([[X, y - 22], [X, y + 30]], gold, { width: 2 }).shape(box(X - 9, y - 30, 19, 13), { ramp: [gold], base: 0.5 }), (X) => p.line([[X - 2, y + 32], [X - 2, y - 26], [X + 12, y - 34], [X + 18, y - 22]], gold, { width: 2 })];
      [-98, -76, -56].forEach((d, i) => W[i](x + d)); [56, 76, 94].forEach((d, i) => V[i](x + d));
      for (let i = 0; i < 700; i++) { const X = x - 118 + r() * 236, Y = y - 52 + r() * 104; if (fbm(X / 16, Y / 16, 3) > 0.6) p.px(X, Y, PLASTER[1]); }
    }
    for (const d of L.LEDGES.filter((l) => l.l >= x0 - 80 && l.r <= x0 + w + 80 && l.rubble)) { slab(p, d.l, d.r, G + d.y, 13); if (!rough) for (const x of [d.l + 12, d.r - 22]) p.shape([[x, G + d.y + 12, 1], [x + 12, G + d.y + 12, 1], [x + 2, G + d.y + 30, 1]], st(0.34, 3)); }
    for (let i = 0; i < w / 34; i++) { const x = x0 + 30 + r() * (w - 60), s = 2 + r() * 5, y = at(x); p.shape([[x - s, y + 2, 1], [x - s * 0.5, y - s * 0.8, 1], [x + s * 0.6, y - s, 1], [x + s * 1.2, y + 2, 1]], st(0.4, 2)); }
    if (id !== "cell") for (const x of [13070, 13480, 15620, 15920, 16360]) if (on(p, x)) caps(p, x, 0, 4, x);
    const near = (x) => x > x0 - 140 && x < x0 + w + 140;
    for (const [x, y, k] of L.CRYSTALS) if (near(x)) S.crystal(p, x, y, k);
    for (const [x, y] of L.LANTERNS) if (near(x)) { p.oy -= at(x - 14) - G; S.lantern(p, x, y - (at(x - 14) - G)); p.oy += at(x - 14) - G; }
    p.light([...L.LANTERNS.filter(([x]) => near(x)).flatMap(([x, y]) => [{ x, y, r: 130, color: "#d47a30", k: 1 }, { x, y: at(x) + 8, r: 110, flat: 0.3, color: "#d47a30", k: 0.6 }]), ...L.CRYSTALS.filter(([x]) => near(x)).map(([x, y, k]) => ({ x, y: y - 12, r: 84 * k, color: "#7a3cf0", k: 0.9 })), ...(id === "crypt" ? [{ x: L.BELL, y: at(L.BELL) - 70, r: 170, color: "#7a4ad0", k: 0.3 }] : id === "cell" ? [{ x: 17600, y: at(17600) - 74, r: 170, color: "#c89038", k: 1.1 }] : []), { x: door.x, y: at(door.x) - 40, r: 90, color: "#5a6cc0", k: 0.9 }]);
    return { canvas: p.canvas(), x: x0, y: top };
  }

  const village = SW.hearth({ at, earth, ivy, st, wd, on, span, brick, slab, box, WOOD, PLASTER, BRASS, BONE });
  const back = (p) => { bank(p); if (on(p, 5610, 190)) gallows(p); aqueduct(p); hamlet(p); king(p); };
  function front(p) {
    chasm(p); yard(p);
    if (on(p, 5720)) post(p, 5744, at(5744));
    if (on(p, 7660)) skiff(p, 7660);
    if (on(p, 5872, 40)) span(p, 5880, 5937, (x) => { for (let y = G - 92; y < at(x) + 8; y++) brick(p, x, y, 0.34 - (x - 5880) / 400, 6); }), p.shape([[5872, G - 98, 1], [5944, G - 98, 1], [5940, G - 88, 1], [5876, G - 88, 1]], st(0.52, 3)); // the broken stair up to the water road
    if (on(p, 8095, 60)) span(p, 8070, 8121, (x) => { for (let y = G - 91; y < at(x) + 8; y++) brick(p, x, y, 0.34 - (x - 8070) / 400, 7); }), p.shape([[8060, G - 96, 1], [8130, G - 96, 1], [8126, G - 87, 1], [8064, G - 87, 1]], st(0.52, 3));
    if (on(p, 6170)) roots(p, 6170, at(6170) - 40, 9, 30, 44);
    for (const x of [6350, 6480, 6700, 7100, 7500, 7850]) if (on(p, x)) { const y = at(x) + 5; for (let q = -44; q <= 44; q++) for (let v = 0; v < 5; v++) if ((q / 44) ** 2 + ((v - 2) / 3) ** 2 + (noise((x + q) / 7, v) - 0.5) * 0.5 < 0.9) p.ramp(x + q, y + v, MIST, 0.36 + (noise((x + q) / 18, v) - 0.5) * 0.4, 0.5); } // standing water
    for (const [x, l, r] of [[5480, 26, 5], [8380, 40, 8], [10280, 34, 6]]) if (on(p, x)) log(p, x, at(x) + 1, l, r);
    for (const [x, a] of [[7820, 1.3], [8850, 1.7], [10100, 1.4], [10720, 1.75], [10740, 1.3]]) if (on(p, x)) blade(p, x, at(x) + 2, a);
    for (const x of [5250, 5420, 6330, 6540, 6900, 7310, 7470, 7780, 8010, 8330, 9720, 10040]) if (on(p, x)) caps(p, x, 0, 6, x);
  }
  return { back, front, village, room, thorns, seal, find };
};
