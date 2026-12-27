/* The Last Hearth, Stage 1: homes, the road, the well, the broken bridge, the square with the great fire, and the gate.
   wilds.js lends its brushes. Beyond the village lies a kingdom far too large for it, with one window lit. */
SW.hearth = (kit) => {
  const { Painter, noise, fbm, hash, clamp, rng } = SW.paint, S = SW.shrine, L = SW.land, { G, MIST, BARK, ROCK, MOSS } = S, { at, earth, ivy, st, wd, on, span, brick, slab, box, WOOD, PLASTER, BRASS } = kit;
  const SLATE = ["#07070f", "#10121f", "#1c2036", "#2a304d", "#3e4668", "#566088"], CLAY = ["#0b060c", "#180d17", "#2a1524", "#3f1f31", "#583044", "#744659"], V = L.VILLAGE;
  const none = { ramp: ["#020206", "#070810", "#0d0f1c"], base: 0.4, bevel: 5 };

  function pane(p, x, y, w, h, boards) { // an empty window, some of them boarded
    p.shape([[x - w - 2, y + 2, 1], [x - w - 2, y - h * 0.7], [x, y - h - 3, 1], [x + w + 2, y - h * 0.7], [x + w + 2, y + 2, 1]], wd(0.34)).shape([[x - w, y, 1], [x - w, y - h * 0.66], [x, y - h, 1], [x + w, y - h * 0.66], [x + w, y, 1]], none);
    p.line([[x, y - h + 2], [x, y]], WOOD[2]).line([[x - w, y - h * 0.5], [x + w, y - h * 0.5]], WOOD[2]);
    if (boards) p.line([[x - w - 3, y - 3], [x + w + 2, y - h + 5]], WOOD[4], { width: 2 }).line([[x - w - 2, y - h + 7], [x + w + 3, y - 5]], WOOD[3], { width: 2 });
  }
  function home(p, l, r, floors, ramp, seed) { // plaster and timber on a stone foot, the roof half gone
    const m = (l + r) / 2; if (!on(p, m, (r - l) / 2 + 60)) return;
    const y = at(m) + 2, foot = y - 16, eave = y - 14 - floors * 52, top = eave - (r - l) * 0.42 - 8, w = r - l;
    p.shape(box(r - 40, top - 16, 17, 60), st(0.3, 4)).shape(box(r - 43, top - 19, 23, 6), st(0.42, 2)); // chimney
    span(p, l, r, (x) => { for (let v = eave - 4; v < y; v++) { if (v > foot) { brick(p, x, v, 0.32, seed); continue; } const gone = fbm(x / 15 + seed, v / 15, 3); if (gone > 0.66) p.ramp(x, v, WOOD, 0.12 + noise(x / 3, v / 14) * 0.16, 0.4); else p.ramp(x, v, PLASTER, 0.42 + (fbm(x / 22, v / 18 + seed, 3) - 0.5) * 0.5 - (v - eave < 14 ? 0.18 : 0) - ((x - l) / w) * 0.1, 0.5); } });
    const posts = Math.round(w / 48); for (let i = 0; i <= posts; i++) p.shape(box(l + (i * (w - 6)) / posts, eave - 4, 6, foot - eave + 6), wd(0.34));
    for (let f = 0; f <= floors; f++) p.shape(box(l, eave + f * 52 - (f ? 4 : 3), w, 5), wd(0.36));
    p.line([[l + 6, eave + 46], [l + 42, eave + 6]], WOOD[3], { width: 3 });
    for (let f = 0; f < floors; f++) for (let i = 0; i < posts; i++) { const x = l + ((i + 0.5) * (w - 6)) / posts + 3, v = eave + f * 52 + 40; if (f === floors - 1 && i === (seed % posts)) { p.shape([[x - 15, y, 1], [x - 15, y - 42], [x, y - 56, 1], [x + 15, y - 42], [x + 15, y, 1]], st(0.36, 3)).shape([[x - 11, y, 1], [x - 11, y - 40], [x, y - 50, 1], [x + 11, y - 40], [x + 11, y, 1]], seed % 2 ? wd(0.3, 3) : none); if (seed % 2) for (let q = -7; q < 10; q += 5) p.line([[x + q, y - 44], [x + q, y - 1]], WOOD[1]); } else pane(p, x, v, 8, 24, hash(i + f * 3, seed) > 0.5); }
    const rf = [[l + w * 0.2, top, 1], [r - w * 0.2, top, 1], [r + 22, eave + 5, 1], [l - 22, eave + 5, 1]];
    p.shape(rf, { ramp, base: 0.44, bevel: 5, gain: 0.4, grain: 0.14 });
    for (let row = 0, v = top + 2; v < eave; v += 7, row++) { const k = (v - top) / (eave - top), a = l + w * 0.2 * (1 - k) - 22 * k, z = r - w * 0.2 * (1 - k) + 22 * k; for (let x = a + 2; x < z - 9; x += 10) { const lost = fbm(x / 34 + seed * 3, v / 26, 3); if (lost > 0.6) p.shape(box(x, v, 11, 8), { ramp: ["#030308", "#08080f"], base: 0.5 }); else p.line([[x + (row & 1) * 5, v], [x + (row & 1) * 5, v + 6], [x + (row & 1) * 5 + 8, v + 6]], hash(x | 0, row) > 0.78 ? MOSS[3] : ramp[hash(x | 0, seed) > 0.7 ? 4 : 1]); } }
    p.line([[l + w * 0.2, top], [r - w * 0.2, top]], ramp[5], { width: 2 });
    ivy(p, l + 3, eave + 10, 40 + seed * 5, seed); ivy(p, r - 5, eave + 4, 60, seed + 4);
  }
  function post(p, x) { // a street lantern nobody has lit
    if (!on(p, x)) return; const y = at(x); p.shape(box(x - 2, y - 76, 4, 78), { ramp: BARK, base: 0.5, bevel: 2, grain: 0.1 }).shape([[x - 7, y - 90, 1], [x, y - 99, 1], [x + 7, y - 90, 1]], st(0.3, 2)).shape(box(x - 5, y - 90, 10, 14), none).line([[x - 6, y - 76], [x + 5, y - 76]], ROCK[4]).line([[x - 5, y - 90], [x - 5, y - 76]], ROCK[3]).line([[x + 4, y - 90], [x + 4, y - 76]], ROCK[3]);
  }
  function tower(p, x) { // the bell tower over the square
    if (!on(p, x, 70)) return; const y = at(x) + 2, t = y - 236, l = x - 34, r = x + 34;
    span(p, l, r, (X) => { for (let v = t; v < y; v++) if (!(v > t + 14 && v < t + 58 && Math.abs(X - x) < 15)) brick(p, X, v, 0.34 - ((X - l) / 68) * 0.14 - (v < t + 6 ? 0.1 : 0), 17); else p.px(X, v, "#070810"); });
    p.shape([[x - 9, t + 46], [x - 7, t + 26], [x, t + 21], [x + 7, t + 26], [x + 9, t + 46]], { ramp: BRASS, base: 0.3, bevel: 5 });
    p.shape([[l - 12, t + 2, 1], [x, t - 92, 1], [r + 12, t + 2, 1]], { ramp: SLATE, base: 0.4, bevel: 14, gain: 0.5 }); for (let v = t - 78, i = 0; v < t; v += 8, i++) { const h = ((v - t + 92) / 94) * 44; for (let q = -h; q < h - 6; q += 9) p.line([[x + q + (i & 1) * 4, v], [x + q + (i & 1) * 4, v + 6], [x + q + (i & 1) * 4 + 7, v + 6]], SLATE[hash(q | 0, i) > 0.8 ? 4 : 1]); }
    p.shape(box(l - 5, t + 62, 78, 7), st(0.44, 3)); pane(p, x, y - 84, 8, 26, true); p.shape([[x - 14, y, 1], [x - 14, y - 34], [x, y - 48, 1], [x + 14, y - 34], [x + 14, y, 1]], none);
    ivy(p, l + 4, t + 70, 120, 3); ivy(p, r - 6, t + 66, 80, 9);
  }
  function well(p, x) {
    if (!on(p, x, 60)) return; const y = at(x) + 1;
    for (const q of [-25, 22]) p.shape([[x + q, y - 20, 1], [x + q, y - 70, 1], [x + q + 4, y - 70, 1], [x + q + 4, y - 20, 1]], wd(0.42));
    p.shape([[x - 36, y - 66, 1], [x - 4, y - 90, 1], [x + 10, y - 86, 1], [x + 36, y - 64, 1], [x + 31, y - 60, 1], [x - 31, y - 62, 1]], { ramp: SLATE, base: 0.42, bevel: 4, grain: 0.2 }).shape(box(x - 23, y - 58, 46, 4), wd(0.5)).line([[x + 4, y - 56], [x + 5, y - 30]], WOOD[4]);
    span(p, x - 30, x + 30, (X) => { for (let v = y - 24; v < y + 2; v++) brick(p, X, v, 0.42 - Math.abs(X - x + 8) / 130, 5); }); p.shape(box(x - 33, y - 28, 66, 7), st(0.54, 3)).shape([[x + 40, y, 1], [x + 38, y - 12, 1], [x + 53, y - 13, 1], [x + 51, y, 1]], wd(0.46, 3)).line([[x + 39, y - 8], [x + 52, y - 8]], ROCK[4]);
  }
  function bridge(p) { // two ends of a footbridge over a bed gone nearly dry
    if (!on(p, 20120, 190)) return;
    for (let x = Math.max(p.ox, 20050); x < Math.min(p.ox + p.w, 20192); x++) for (let q = 0; q < 6; q++) if (hash(x >> 2, q) > 0.2) p.ramp(x, at(x) + 3 + q, MIST, 0.42 + (noise(x / 11, q) - 0.5) * 0.5, 0.5);
    for (const [l, r, d] of [[19962, 20066, 1], [20138, 20278, -1]]) {
      for (const x of d > 0 ? [19990, 20044] : [20160, 20236]) p.shape([[x - 4, G + 4, 1], [x + 4, G + 4, 1], [x + 5, at(x) + 9, 1], [x - 5, at(x) + 9, 1]], wd(0.3));
      for (let x = l; x < r; x += 13) { const e = d > 0 ? r - x : x - l, sag = e < 28 ? 2 : 0; p.shape([[x, G + sag, 1], [x + 12, G + (e < 14 ? 3 : 0), 1], [x + 12, G + 8, 1], [x + 1, G + 8 + sag, 1]], wd(0.42 + hash(x, 3) * 0.16)); }
      p.line([[l, G + 9], [r, G + 9]], WOOD[1], { width: 2 }); const a = d > 0 ? l + 6 : r - 10, z = d > 0 ? r - 34 : l + 34;
      for (const x of [a, (a + z) / 2, z]) p.shape(box(x - 2, G - 25, 4, 26), wd(0.46)); p.line([[a, G - 22], [(a + z) / 2, G - 21], [z, G - 23]], WOOD[4], { width: 2 });
    }
    p.shape([[20084, at(20084) + 3, 1], [20090, at(20090) - 14, 1], [20098, at(20098) - 12, 1], [20100, at(20100) + 4, 1]], wd(0.36)).shape([[20108, at(20108) + 1, 1], [20146, at(20146) - 6, 1], [20147, at(20146), 1], [20110, at(20110) + 7, 1]], wd(0.4));
  }
  function pit(p) { // the great fire: cracked stones around black ash. The ember and the flame are drawn by room.js
    const x = L.HEARTH, y = at(x); if (!on(p, x, 120)) return;
    p.shape([[x - 78, y + 3, 1], [x - 70, y - 5, 1], [x + 70, y - 5, 1], [x + 78, y + 3, 1]], st(0.44, 3));
    for (let i = 0; i < 130; i++) { const u = (hash(i, 1) - 0.5) * 84, v = hash(i, 2) * 9 * (1 - Math.abs(u) / 46); p.shape(box(x + u - 3, y - 7 - v, 4 + hash(i, 3) * 6, 3), { ramp: ["#030305", "#0a090d", "#15131a", "#24212b"], base: 0.3 + hash(i, 4) * 0.5, bevel: 1 }); }
    for (const [a, b, c, d] of [[-36, -6, 2, -26], [34, -6, -6, -23], [-14, -7, 22, -17]]) p.shape([[x + a, y + b, 1], [x + c, y + d, 1], [x + c + 4, y + d + 4, 1], [x + a + 5, y + b + 4, 1]], { ramp: ["#040406", "#0c0a0f", "#19161d", "#2b2631"], base: 0.5, bevel: 2, grain: 0.3 });
    for (let i = 0; i < 11; i++) { const u = -60 + i * 12, h = 10 + (i * 7) % 6, w = 7; if (Math.abs(u) < 34 && i % 2) continue; p.shape([[x + u - w, y + 2, 1], [x + u - w + 2, y - h], [x + u + w - 2, y - h - 1], [x + u + w, y + 2, 1]], st(0.46 + hash(i, 6) * 0.1, 4)).line([[x + u - 2, y - h + 1], [x + u + 1, y - h * 0.5], [x + u - 2, y - 1]], ROCK[1]); }
  }
  function gate(p) { // the town gate, standing open, and the notice nailed to it
    const x = 21530; if (!on(p, x, 160)) return; const y = at(x) + 2;
    for (const [l, r] of [[21400, 21484], [21576, 21700]]) span(p, l, r, (X) => { const t = y - 104 + noise(X / 13, 3) * (X < 21420 || X > 21650 ? 60 : 12); for (let v = t; v < y; v++) brick(p, X, v, 0.32 - (v - t < 3 ? -0.14 : 0), 23); });
    for (const X of [21484, 21576]) { span(p, X - 13, X + 13, (q) => { for (let v = y - 138; v < y; v++) brick(p, q, v, 0.42 - Math.abs(q - X + 5) / 70, 29); }); p.shape(box(X - 17, y - 146, 34, 10), st(0.5, 3)); }
    p.shape([[21484, y - 136, 1], [21484, y - 148, 1], [21530, y - 172], [21576, y - 148, 1], [21576, y - 136, 1], [21530, y - 158]], st(0.44, 5));
    p.shape([[21497, y, 1], [21497, y - 118, 1], [21507, y - 124, 1], [21509, y, 1]], wd(0.34, 3)).line([[21498, y - 90], [21508, y - 92]], ROCK[4], { width: 2 }).line([[21498, y - 30], [21508, y - 30]], ROCK[4], { width: 2 });
    p.shape([[21430, y - 62, 1], [21449, y - 63, 1], [21450, y - 40, 1], [21446, y - 37], [21431, y - 38, 1]], { ramp: ["#4a4038", "#8f8272", "#c9bda4"], base: 0.6, bevel: 2 }); for (let i = 0; i < 5; i++) p.line([[21433, y - 57 + i * 4], [21446 - (i % 2) * 4, y - 57 + i * 4]], "#4a3a34");
  }

  function village(q, x0, w) {
    const top = G - 330, p = new Painter(Math.min(w, q.r - x0), 330 + 190, x0, top), r = rng(x0), x1 = x0 + p.w;
    for (const [x, t, s] of [[18600, 12, 17], [19330, 10, 23], [19830, 13, 31], [20340, 9, 37], [21370, 12, 43], [21735, 15, 47]]) if (on(p, x, 160)) S.tree(p, s, x, t, BARK, 0.32, at(x) + 5, top);
    home(p, 18668, 18812, 2, SLATE, 3); home(p, 18900, 19092, 2, CLAY, 4); home(p, 19160, 19296, 1, SLATE, 5);
    home(p, 20800, 20950, 2, SLATE, 6); home(p, 21206, 21356, 2, CLAY, 7); tower(p, 21030);
    for (const x of [18860, 19410, 19740, 20720, 21178, 21380]) post(p, x);
    well(p, 19590); gate(p);
    for (let x = x0; x < x1; x++) { const base = at(x), paved = x > 19350 || x < 18600 ? 1 : noise(x / 30, 8) > 0.3 ? 1 : 0, bed = x > 20000 && x < 20244, lip = Math.round(base + (paved && !bed ? 0 : (noise(x / 13, 1) - 0.5) * 3)); for (let y = lip; y < top + p.h; y++) earth(p, x, y, y - lip, paved && !bed); }
    bridge(p); pit(p);
    for (const [x, n] of [[18690, 1], [19130, 2], [19500, 1], [20340, 2], [20860, 1]]) if (on(p, x)) { const y = at(x) + 1; if (n > 1) p.shape([[x - 22, y, 1], [x - 20, y - 15, 1], [x + 16, y - 17, 1], [x + 20, y - 2, 1]], wd(0.42, 3)).line([[x - 20, y - 8], [x + 17, y - 9]], WOOD[2]).shape([[x + 20, y - 1], [x + 26, y - 9], [x + 34, y - 5], [x + 31, y + 2]], wd(0.34, 2)); else p.shape(box(x - 9, y - 17, 18, 18), wd(0.44, 3)).line([[x - 8, y - 16], [x + 7, y - 1]], WOOD[2], { width: 2 }); } // what people dropped
    if (on(p, 19050, 90)) { const y = at(19050) - 60; p.line([[19098, y - 12], [19128, y - 6], [19160, y - 14]], "#8f8178"); for (const [x, c, l] of [[19108, 3, 22], [19136, 4, 26]]) p.shape([[x, y - 9, 1], [x + 16, y - 8, 1], [x + 15, y + l - 10, 1], [x + 8, y + l - 6], [x + 1, y + l - 12, 1]], { ramp: PLASTER, base: 0.3 + c * 0.08, bevel: 3 }); } // washing left on the line
    for (let i = 0; i < 22; i++) { const x = x0 + r() * p.w, s = 1.5 + r() * 4, y = at(x); if (Math.abs(x - L.HEARTH) > 90 && !(x > 19950 && x < 20290)) p.shape([[x - s, y + 3, 1], [x - s * 0.5, y - s * 0.8, 1], [x + s * 0.6, y - s, 1], [x + s * 1.2, y + 3, 1]], st(0.4, 2)); }
    for (let x = x0; x < x1; x += 1.7) if (noise(x / 24, 6) > 0.5 && Math.abs(x - L.HEARTH) > 100 && !(x > 19960 && x < 20280)) p.line([[x, at(x) + 2], [x + (hash(x | 0, 1) - 0.5) * 8, at(x) - 2 - hash(x | 0, 2) * 12]], hash(x | 0, 3) > 0.7 ? MOSS[4] : MOSS[hash(x | 0, 4) > 0.5 ? 3 : 2]);
    return { canvas: p.canvas(), x: x0, y: top };
  }

  // The kingdom beyond. Layer space, like the far picture in shrine.js: it slides at a fifth of your pace
  function kingdom() {
    const w = 1740, low = S.H + 160, p = new Painter(w, low - S.TOP, 0, S.TOP), s = (base) => ({ ramp: MIST, base, bevel: 5, gain: 0.14, grain: 0.05, dither: 0.6, edge: 0.03 });
    const spire = (x, y, a, base, cut) => p.shape([[x - a, low, 1], [x - a, y, 1], ...(cut ? [[x - a * 0.4, y - a * 0.9, 1], [x, y - 3, 1], [x + a * 0.6, y - a * 0.5, 1]] : [[x - a - 2, y - 2, 1], [x, y - a * 3.2, 1], [x + a + 2, y - 2, 1]]), [x + a, y, 1], [x + a, low, 1]], s(base));
    const wall = (x, y, l, base) => { p.shape([[x, low, 1], [x, y, 1], [x + l, y - 3, 1], [x + l, low, 1]], s(base)); for (let q = x; q < x + l; q += 11) if (hash(q, 3) > 0.3) p.shape(box(q, y - 7, 6, 9), s(base)); };
    for (let i = 0; i < 46; i++) { const x = hash(i, 11) * w; spire(x, 92 + hash(i, 12) * 90, 5 + hash(i, 13) * 8, 0.33, hash(i, 14) > 0.45); } // roofs behind roofs, all dark
    for (let x = 0; x < w; x++) { const t = 176 - (fbm(x / 120, 4, 4) - 0.4) * 60; for (let y = t | 0; y < low; y++) p.ramp(x, y, MIST, 0.36 + (y - t) / 300, 0.7, 0.85); }
    wall(180, 128, 210, 0.2); wall(520, 112, 330, 0.17); wall(980, 134, 260, 0.2); wall(1330, 120, 250, 0.18);
    for (const [x, y, a, c] of [[212, 62, 12], [300, 88, 16, 1], [372, 40, 11], [548, 30, 15, 1], [600, 66, 12], [668, 40, 14, 1], [728, 22, 14, 1], [792, 54, 18], [838, 78, 10, 1], [1040, 60, 16], [1090, 26, 17, 1], [1168, 74, 12], [1370, 44, 15], [1452, 8, 17, 1], [1540, 66, 13]]) spire(x, y, a, 0.15, c);
    for (const [x, y] of [[700, 92], [760, 96], [420, 118]]) p.shape([[x - 26, y + 14, 1], [x - 22, y], [x, y - 10], [x + 22, y], [x + 26, y + 14, 1], [x + 18, y + 14, 1], [x, y + 1], [x - 18, y + 14, 1]], s(0.16)); // broken spans between the towers
    p.shape([[1037, 92, 1], [1040, 85, 1], [1043, 92, 1], [1043, 99, 1], [1037, 99, 1]], { ramp: ["#d9964e", "#ffd08a"], base: 0.7, dither: 0 }); // one window, lit
    for (let y = 150; y < low; y++) for (let x = 0; x < w; x++) { const a = clamp((y - 150) / 75) * (0.62 + clamp((y - 170) / 60) * 0.38 + (noise(x / 50, y / 12) - 0.5) * 0.3); if (a > 0.02) p.px(x, y, "#2f3768", Math.min(1, a)); }
    return p.canvas();
  }
  village.kingdom = kingdom; village.WINDOW = [1040, 92];
  return village;
};
