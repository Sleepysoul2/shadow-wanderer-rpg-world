/* 24 x 24 pixel icons and interface textures. SW.icons.url(name) returns a data URL. */
SW.icons = (() => {
  const R = SW.ramps, V = SW.spirits.violet.ramp, Painter = SW.paint.Painter;
  const RED = ["#1d0408", "#450a16", "#7d1626", "#b92f3c", "#ea6a63", "#ffc2ae"];
  const BLUE = SW.spirits.azure.ramp, GREEN = SW.spirits.verdant.ramp;
  const PAPER = ["#2a1b14", "#5c4330", "#8f6f4d", "#c2a274", "#e6cf9f", "#fbf0cf"];
  const S = (pts) => pts.map(([x, y]) => [x, y, 1]); // all corners sharp
  const box = (x, y, w, h) => S([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
  const oval = (x, y, rx, ry = rx) => [[x, y - ry], [x + rx, y], [x, y + ry], [x - rx, y]].flatMap((p, i, a) => {
    const q = a[(i + 1) % 4];
    return [p, [x + (p[0] + q[0] - 2 * x) * 0.707, y + (p[1] + q[1] - 2 * y) * 0.707]];
  });
  const lit = (ramp, base = 0.48, bevel = 4, gain = 0.6) => ({ ramp, base, bevel, gain });

  const draw = {
    strength(p) { // greatsword
      p.shape(S([[21, 2], [21, 6], [10, 17], [7, 14], [18, 2]]), { ramp: R.steel, shade: (x, y) => (x + y < 23 ? 0.9 : x + y < 24 ? 0.55 : 0.4) });
      p.shape(S([[4, 11], [6, 10], [14, 18], [13, 20], [11, 19], [5, 13]]), lit(R.gold));
      p.shape(S([[7, 15], [9, 17], [5, 21], [3, 19]]), lit(R.leather, 0.6, 2)).shape(oval(3.5, 20.5, 2.5), lit(R.gold));
    },
    vitality(p) { // heart vessel
      p.shape([[12, 7, 1], [8, 3], [3, 6], [3, 12], [12, 21, 1], [21, 12], [21, 6], [16, 3]], lit(RED, 0.5, 6, 0.7));
      p.line([[6, 7], [8, 5]], RED[5]).dot(6, 8, RED[5]);
      p.line(S([[4, 13], [9, 13], [11, 9], [13, 16], [15, 13], [20, 13]]), R.gold[5], { inside: true });
    },
    wisdom(p) { // tome
      p.shape(S([[4, 4], [18, 2], [21, 5], [21, 19], [7, 22], [4, 19]]), lit(PAPER, 0.7, 2));
      p.shape(S([[3, 3], [17, 1], [18, 17], [4, 20]]), lit(V.slice(0, 5), 0.5, 3, 0.4));
      p.line(S([[4, 4], [16, 2], [17, 16], [5, 19], [4, 4]]), R.gold[3]).shape(oval(11, 10.5, 4), lit(R.gold)).shape(oval(11, 10.5, 2), lit(V.slice(2), 0.7, 2));
    },
    focus(p) { // the watching eye
      p.shape([[1, 12, 1], [7, 6], [12, 5], [17, 6], [23, 12, 1], [17, 18], [12, 19], [7, 18]], lit(R.gold, 0.48, 3));
      p.shape([[3, 12, 1], [8, 8], [12, 7], [16, 8], [21, 12, 1], [16, 16], [12, 17], [8, 16]], lit(PAPER, 0.82, 4, 0.4));
      p.shape(oval(12, 12, 4.6), lit(V.slice(1), 0.6, 4)).shape(oval(12, 12, 2), lit(["#04010c", "#0a0319"], 0.4));
      p.dot(10, 10, "#ffffff").dot(11, 10, "#ffffff");
    },
    discipline(p) { // shield
      p.shape([[12, 1, 1], [3, 4, 1], [3, 12], [7, 19], [12, 23, 1], [17, 19], [21, 12], [21, 4, 1]], lit(R.gold));
      p.shape([[12, 4, 1], [5, 6, 1], [5, 12], [8, 17], [12, 20, 1], [16, 17], [19, 12], [19, 6, 1]], lit(R.steel, 0.55, 5));
      p.shape(S([[12, 7], [9, 12], [12, 17], [15, 12]]), lit(V.slice(1), 0.6, 3));
    },
    spirit(p) { // crystal flame
      p.shape([[12, 1, 1], [8, 8], [5, 13], [7, 20], [12, 23], [17, 20], [19, 13], [15, 9]], { ramp: V, shade: (x, y, d) => 0.95 - d / 7 });
      p.shape([[12, 11, 1], [9, 16], [12, 21], [15, 16]], { ramp: V, shade: (x, y, d) => 0.6 + d / 5 });
    },
    home(p) { // moonlit spire
      p.shape(oval(16, 8, 6), lit(["#6b6398", "#9d95c4", "#d8d2ee", "#ffffff"], 0.7, 5));
      p.shape(S([[9, 2], [4, 11], [14, 11]]), lit(V.slice(0, 5), 0.6, 4)).shape(box(5, 11, 8, 12), lit(R.stone.slice(2), 0.55, 3));
      p.shape(S([[17, 11], [13, 16], [21, 16]]), lit(V.slice(0, 5), 0.5, 3)).shape(box(14, 16, 6, 7), lit(R.stone.slice(2), 0.45, 3));
      p.shape([[9, 13, 1], [7, 16], [7, 20, 1], [11, 20, 1], [11, 16]], lit(R.gold.slice(3), 0.6, 2));
    },
    path(p) { // star of ascent
      p.shape(S([[12, 0], [15, 8], [23, 9], [17, 14], [19, 23], [12, 18], [5, 23], [7, 14], [1, 9], [9, 8]]), lit(R.gold, 0.5, 5));
      p.shape(oval(12, 12.5, 3), lit(V.slice(2), 0.6, 3));
    },
    bazaar(p) { // coin purse
      p.shape([[9, 8], [4, 14], [4, 20], [9, 23], [16, 23], [20, 20], [20, 14], [15, 8]], lit(R.leather, 0.55, 7, 0.7));
      p.shape(S([[7, 3], [9, 7], [15, 7], [17, 3], [14, 4], [12, 2], [10, 4]]), lit(R.leather, 0.6, 3)).shape(box(8, 7, 8, 2), lit(R.gold));
      p.shape(oval(12, 15.5, 4), lit(R.gold)).line([[12, 13], [12, 18]], R.gold[1]);
    },
    journal(p) { // open book and quill
      p.shape(S([[1, 7], [11, 9], [11, 22], [1, 19]]), lit(PAPER, 0.72, 3)).shape(S([[12, 9], [22, 7], [22, 19], [12, 22]]), lit(PAPER, 0.62, 3));
      for (const y of [11, 13, 15]) p.line([[3, y], [9, y + 1]], PAPER[1]).line([[14, y + 1], [20, y]], PAPER[1]);
      p.shape([[22, 0, 1], [16, 3], [13, 10], [11, 17, 1], [17, 11], [21, 6]], lit(V.slice(2), 0.6, 3));
    },
    settings(p) { // cog
      const pts = [];
      for (let i = 0; i < 32; i++) { const a = ((i - 0.5) / 32) * 6.283, r = i % 4 < 2 ? 11.3 : 8; pts.push([12 + Math.cos(a) * r, 12 + Math.sin(a) * r, 1]); }
      p.shape(pts, lit(R.steel, 0.5, 4)).shape(oval(12, 12, 5), lit(R.gold)).shape(oval(12, 12, 3), lit(V.slice(1), 0.6, 3));
    },
    gold(p) {
      p.shape(oval(12, 12, 10.5), lit(R.gold, 0.45, 3)).shape(oval(12, 12, 7.5), lit(R.gold, 0.6, 7, 0.5));
      p.shape([[14, 7, 1], [9, 8], [8, 12], [9, 16], [14, 17, 1], [11, 14], [11, 10]], lit(R.gold.slice(0, 4), 0.4, 2));
    },
    flame(p) {
      const F = ["#3a0d05", "#8a2a0a", "#d9611a", "#f9a53a", "#ffe08a", "#fffbe0"];
      p.shape([[13, 0, 1], [11, 6], [6, 9], [4, 15], [6, 21], [12, 23], [18, 21], [20, 15], [18, 10], [16, 11, 1], [16, 5]], { ramp: F, shade: (x, y, d) => 0.18 + d / 8 + y / 60 });
    },
    chest(p) { chest(p, false); },
    chestOpen(p) { chest(p, true); },
    elixir(p) {
      p.shape([[9, 5, 1], [9, 9], [4, 14], [4, 20], [8, 23], [16, 23], [20, 20], [20, 14], [15, 9], [15, 5, 1]], lit(["#1c2036", "#39406a", "#7f8bbd", "#dfe6ff"], 0.55, 4));
      p.shape([[6, 14], [6, 19], [9, 21], [15, 21], [18, 19], [18, 14], [12, 15]], lit(V, 0.6, 5)).shape(box(8, 3, 8, 3), lit(R.gold)).shape(box(10, 0, 4, 3), lit(R.leather, 0.6, 2));
      p.dot(8, 16, "#ffffff").dot(8, 17, "#ffffff").dot(13, 17, V[6]).dot(15, 19, V[5]);
    },
    ward(p) { // hourglass charm: holds a streak
      p.shape(S([[5, 3], [19, 3], [13, 12], [19, 21], [5, 21], [11, 12]]), lit(["#1c2036", "#39406a", "#7f8bbd", "#dfe6ff"], 0.5, 3));
      p.shape(S([[8, 6], [16, 6], [12, 11]]), lit(V.slice(2), 0.6, 3)).shape(S([[12, 15], [17, 20], [7, 20]]), lit(V.slice(2), 0.6, 3));
      p.shape(box(3, 1, 18, 3), lit(R.gold)).shape(box(3, 20, 18, 3), lit(R.gold));
    },
    reward(p) { // tankard: a real-life treat
      p.shape([[16, 9], [22, 9], [22, 17], [16, 18], [16, 16], [19, 15], [19, 11], [16, 11]], lit(R.gold, 0.45, 2));
      p.shape(S([[4, 7], [17, 7], [18, 22], [3, 22]]), lit(R.leather, 0.62, 6, 0.6)).shape(box(3, 10, 15, 2), lit(R.steel, 0.6, 2)).shape(box(3, 18, 15, 2), lit(R.steel, 0.6, 2));
      p.shape([[3, 7], [3, 4], [7, 2], [11, 3], [15, 2], [18, 5], [17, 9], [14, 7], [10, 10], [7, 7]], lit(PAPER.slice(2), 0.8, 3, 0.4));
    },
    music(p) {
      p.shape(S([[8, 4], [20, 1], [20, 16], [17, 16], [17, 6], [11, 8], [11, 19], [8, 19]]), lit(R.gold)).shape(oval(7, 19, 4.5, 3.5), lit(R.gold)).shape(oval(16, 16, 4.5, 3.5), lit(R.gold));
    },
    sound(p) { // bell
      p.shape([[12, 2, 1], [7, 5], [6, 12], [2, 18, 1], [22, 18, 1], [18, 12], [17, 5]], lit(R.gold, 0.5, 6, 0.65)).shape(oval(12, 20, 3, 2.5), lit(R.gold, 0.4));
      p.line([[5, 15], [19, 15]], R.gold[1], { inside: true });
    },
    check(p) { p.shape(S([[2, 12], [6, 8], [10, 12], [18, 2], [22, 5], [11, 20]]), lit(V.slice(3), 0.65, 3)); },
    done(p) { p.shape(oval(12, 12, 10), lit(V.slice(0, 5), 0.5, 4)).shape(S([[5, 12], [8, 9], [11, 12], [16, 6], [19, 8], [11, 18]]), lit(R.gold.slice(3), 0.6, 2)); },
  };
  function chest(p, open) {
    if (open) {
      p.shape([[2, 9, 1], [3, 2], [12, 0], [21, 2], [22, 9, 1]], lit(R.leather, 0.35, 4));
      p.shape([[4, 12, 1], [6, 6], [10, 8], [13, 5], [17, 7], [20, 12, 1]], lit(R.gold, 0.75, 3));
      p.dot(9, 4, "#ffffff").dot(16, 3, "#fff7d6").dot(12, 1, R.gold[5]);
    } else p.shape([[2, 12, 1], [3, 5], [12, 3], [21, 5], [22, 12, 1]], lit(R.leather, 0.62, 5, 0.6));
    p.shape(box(2, 12, 20, 10), lit(R.leather, 0.5, 5, 0.5));
    for (const x of [2, 19]) p.shape(box(x, open ? 12 : 6, 3, open ? 10 : 16), lit(R.gold, 0.45, 2));
    p.shape(box(2, 11, 20, 2), lit(R.gold)).shape(box(2, 20, 20, 2), lit(R.gold, 0.4, 2)).shape(box(10, 10, 4, 6), lit(R.gold, 0.6, 2)).dot(12, 13, "#1d1009").dot(12, 14, "#1d1009");
  }
  const gemstone = (ramp) => (p) => { // quest difficulty
    p.shape(S([[6, 3], [18, 3], [23, 10], [12, 23], [1, 10]]), lit(ramp, 0.5, 7, 0.7));
    p.shape(S([[8, 5], [16, 5], [18, 10], [6, 10]]), lit(ramp, 0.82, 3, 0.3)).line([[6, 10], [12, 21]], ramp[1]).line([[18, 10], [12, 21]], ramp[1]).dot(8, 6, "#ffffff").dot(9, 6, "#ffffff");
  };
  Object.assign(draw, { "gem-easy": gemstone(R.steel), "gem-medium": gemstone(V), "gem-hard": gemstone(R.gold) });
  // Shop previews reuse the real art
  const swatch = (ramp) => (p) => {
    p.shape([[12, 1, 1], [6, 6], [4, 14], [2, 22, 1], [8, 20, 1], [12, 23, 1], [16, 20, 1], [22, 22, 1], [20, 14], [18, 6]], { ...lit(ramp, 0.5, 6), folds: [[[[8, 9], [6, 21]], 2, -0.25], [[[16, 9], [18, 21]], 2, -0.25]] });
    p.shape([[12, 5, 1], [9, 9], [12, 14, 1], [15, 9]], lit(["#020106", "#0a0713"], 0.4)).line(S([[8, 14], [12, 17], [16, 14]]), R.gold[4]);
  };
  const wisp = (ramp) => (p) => {
    p.shape([[12, 0, 1], [7, 6], [4, 12], [6, 18], [11, 20], [9, 23, 1], [17, 20], [20, 13], [17, 7]], { ramp, shade: (x, y, d) => 0.95 - d / 7 });
    for (const x of [8, 14]) p.shape(oval(x + 1, 12, 1.7, 2.2), lit([ramp[5], "#ffffff"], 0.8, 2));
  };
  for (const [k, r] of Object.entries(SW.cloaks)) draw["cloak-" + k] = swatch(r);
  for (const [k, s] of Object.entries(SW.spirits)) draw["spirit-" + k] = wisp(s.ramp);

  const cache = {};
  function url(name) {
    if (!cache[name]) {
      const p = new Painter(24, 24);
      draw[name](p);
      cache[name] = p.outline("#040209").canvas().toDataURL();
    }
    return cache[name];
  }

  const doubled = (p, k = 2) => {
    const src = p.canvas(), c = document.createElement("canvas");
    c.width = p.w * k;
    c.height = p.h * k;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.drawImage(src, 0, 0, c.width, c.height);
    return c.toDataURL();
  };
  /* ---- interface textures. Painted at half size, shown at 2x to match the scene ---- */
  const { fbm, noise, hash, clamp } = SW.paint, INK = "#040209";
  const flipped = (n) => [0, 1].flatMap((sx) => [0, 1].map((sy) => [(pts) => pts.map(([x, y]) => [sx ? n - x : x, sy ? n - y : y, 1]), sy]));
  const gem = (p, x, y, r, ramp = V.slice(1)) => {
    p.shape(S([[x, y - r - 1], [x + r + 1, y], [x, y + r + 1], [x - r - 1, y]]), lit(R.gold, 0.45, 2));
    p.shape(S([[x, y - r + 1], [x + r - 1, y], [x, y + r - 1], [x - r + 1, y]]), lit(ramp, 0.62, 3, 0.7));
    p.dot(x - 1, y - 1, "#ffffff");
  };

  // Carved stone panel with gold filigree corners. 84 x 84, 28px slices, the middle tiles
  function panel() {
    const n = 84, p = new Painter(n, n), fill = ["#090712", "#0c0a18", "#100d1f", "#151128", "#1b1633"];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const e = Math.min(x, y, n - 1 - x, n - 1 - y), tl = Math.min(x, y) === e, along = Math.min(y, n - 1 - y) === e ? x : y;
      const grain = fbm((x % 28) / 3, (y % 28) / 3, 2) - 0.5;
      if (e === 0 || e === 6) p.px(x, y, INK);
      else if (e < 6) p.ramp(x, y, R.stone, (tl ? 0.68 : 0.46) - Math.abs(e - 3) * 0.12 + grain * 0.35 - (along % 28 === 0 && e > 1 ? 0.3 : 0), 0.4);
      else if (e === 7) p.px(x, y, tl ? "#784817" : "#b07b2b");
      else if (e === 8) p.px(x, y, INK);
      else p.ramp(x, y, fill, 0.42 + (e < 13 ? -0.3 + (e - 9) * 0.07 : 0) + (noise(x / 4, y / 4, 7) - 0.5) * 0.3, 0.35);
    }
    for (const [f, low] of flipped(n)) {
      const gold = lit(R.gold, low ? 0.34 : 0.44, 2.5, 0.5);
      p.shape(f([[0, 0], [24, 0], [27, 3], [22, 6], [13, 7], [9, 9], [7, 13], [6, 22], [3, 27], [0, 24]]), gold);
      for (const m of [(q) => q, (q) => q.map(([x, y]) => [y, x])]) { // scrolls on both arms
        p.shape(f(m([[12, 8], [19, 7], [21, 10], [18, 13], [15, 12], [17, 10], [13, 10]])), gold);
        p.line(f(m([[11, 3], [21, 3]])).map(([x, y]) => [x, y]), R.gold[1]);
      }
      const [[x, y]] = f([[9, 9]]);
      gem(p, x, y, 4);
    }
    return doubled(p);
  }

  // Title plate with pointed ends. 72 x 23, 20px end slices
  function plate(ramp = V) {
    const w = 72, p = new Painter(w, 23);
    p.shape(S([[8, 1], [w - 8, 1], [w - 1, 11.5], [w - 8, 22], [8, 22], [1, 11.5]]), lit(R.gold, 0.46, 2.5));
    p.shape(S([[9, 3], [w - 9, 3], [w - 4, 11.5], [w - 9, 20], [9, 20], [4, 11.5]]), { ramp: [INK, ...ramp.slice(0, 4)], shade: (x, y) => 0.75 - Math.abs(y - 9) * 0.045 + (noise(x / 9, y / 2) - 0.5) * 0.12 });
    for (const x of [9, w - 9]) gem(p, x, 11.5, 3);
    return doubled(p.outline(INK));
  }

  // Quest tablet. 48 x 48, 12px slices
  function tablet(done) {
    const n = 48, p = new Painter(n, n), face = done ? ["#0f0824", "#1a0d3c", "#281454", "#3a1d77", "#5230a0"] : ["#0b0917", "#131022", "#1b1730", "#262042", "#352c58"];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const e = Math.min(x, y, n - 1 - x, n - 1 - y), cut = Math.min(x, n - 1 - x) + Math.min(y, n - 1 - y);
      if (cut < 4) continue;
      const edge = Math.min(e, cut - 4), top = y < n - 1 - y && Math.min(y, cut - 4) === edge, left = x === e;
      if (edge === 0) p.px(x, y, INK);
      else if (edge < 3) p.ramp(x, y, done ? R.gold.slice(0, 6) : R.stone, (top ? 0.8 : left ? 0.62 : 0.34) - (edge - 1) * 0.16 + (hash(x, y) - 0.5) * 0.14, 0.4);
      else if (edge === 3) p.px(x, y, INK);
      else p.ramp(x, y, face, 0.46 - (edge < 6 ? 0.16 : 0) + (noise((x % 24) / 5, (y % 24) / 3) - 0.5) * 0.3, 0.4);
    }
    return doubled(p);
  }

  // The round seal pressed to complete a quest. 32 x 32
  const ring = (n, r, jag = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832; return [16 + Math.cos(a) * (r - (i % 2) * jag), 16 + Math.sin(a) * (r - (i % 2) * jag)]; });
  function seal(done) {
    const p = new Painter(32, 32);
    p.shape(ring(16, 15.5, 1.6), lit(done ? R.gold : R.stone, 0.56, 4, 0.7));
    p.shape(ring(12, 11), lit(done ? V.slice(0, 5) : R.stone.slice(0, 6), done ? 0.5 : 0.3, 3, -0.4));
    if (done) p.shape(S([[8, 16], [11, 13], [15, 17], [21, 9], [24, 12], [15, 23]]), lit(R.gold.slice(2), 0.6, 2.5));
    else {
      p.light?.([{ x: 16, y: 16, r: 10, color: "#8b4cec", k: 0.7 }]);
      p.shape(S([[16, 7], [22, 16], [16, 25], [10, 16]]), lit(V.slice(1), 0.55, 4, 0.7));
      p.shape(S([[16, 11], [19, 16], [16, 21], [13, 16]]), lit(V.slice(0, 3), 0.3, 2)).dot(16, 15, V[6]).dot(16, 16, V[5]);
    }
    for (let i = 0; i < 4; i++) p.dot(16 + [0, 13, 0, -13][i], 16 + [-13, 0, 13, 0][i], done ? R.gold[6] : V[4]);
    return doubled(p.outline(INK));
  }

  // Socket behind skill icons. 32 x 32
  function socket() {
    const p = new Painter(32, 32);
    p.shape(ring(8, 15.6), lit(R.gold, 0.4, 2.5)).shape(ring(8, 13), { ramp: [INK, ...V.slice(0, 3)], shade: (x, y) => 0.92 - Math.hypot(x - 16, y - 13) / 15 });
    return doubled(p.outline(INK));
  }

  // Calendar rune stones. 18 x 18
  function day(kind) {
    const p = new Painter(18, 18), ramp = { none: R.stone.slice(0, 6), some: V.slice(0, 5), half: V.slice(1, 6), full: R.gold, ward: R.steel.slice(1, 7) }[kind];
    p.shape([[2, 1, 1], [9, 0.6], [16, 1, 1], [17.4, 8], [16, 17, 1], [8, 17.4], [1, 16, 1], [0.6, 9]], { ...lit(ramp, { none: 0.34, some: 0.42, half: 0.5, full: 0.6, ward: 0.35 }[kind], 3, 0.55), grain: 0.12 });
    return doubled(p);
  }

  // Hanging cloth behind the navigation. 64 x 64: slices 12 top, 10 sides, 16 bottom
  function banner() {
    const w = 64, p = new Painter(w, 64), cloth = [INK, "#0d0719", "#170c2c", "#231243", "#321a5c", "#46277c"];
    for (let y = 6; y < 58; y++) for (let x = 3; x < w - 3; x++) {
      const e = Math.min(x - 3, w - 4 - x), hem = 57 - y, wave = Math.sin((x / 44) * 6.2832 * 2) * 0.1;
      if (e === 1 || e === 2 || (hem > 2 && hem < 5)) p.ramp(x, y, R.gold, 0.5 + (e === 1 || hem === 4 ? 0.12 : -0.12) + wave, 0.5);
      else if (hem <= 2 ? (x + (hem < 1 ? 1 : 0)) % 3 : true) p.ramp(x, y, hem <= 2 ? R.gold.slice(0, 5) : cloth, 0.5 + wave + (y < 14 ? -0.25 + (y - 6) * 0.03 : 0) + (hash(x, y) - 0.5) * 0.08, 0.5);
    }
    for (let y = 1; y < 7; y++) for (let x = 0; x < w; x++) p.ramp(x, y, R.gold, 0.72 - Math.abs(y - 2.6) * 0.17, 0.4);
    for (const x of [4, w - 4]) gem(p, x, 4, 3);
    return doubled(p);
  }

  // Frame around the scene. 64 x 64, 22px slices, clear middle
  function frame() {
    const n = 64, p = new Painter(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const e = Math.min(x, y, n - 1 - x, n - 1 - y), tl = Math.min(x, y) === e, along = Math.min(y, n - 1 - y) === e ? x : y;
      if (e === 0 || e === 4 || e === 8) p.px(x, y, INK);
      else if (e < 4) p.ramp(x, y, R.gold, (tl ? 0.74 : 0.5) - Math.abs(e - 1.6) * 0.16, 0.4);
      else if (e < 7) p.ramp(x, y, R.stone, (along % 10 < 1 ? 0.25 : 0.6) + (hash(x, y) - 0.5) * 0.16, 0.4);
      else if (e === 7) p.px(x, y, tl ? "#784817" : "#dcae50");
    }
    for (const [f, low] of flipped(n)) {
      p.shape(f([[0, 0], [20, 0], [22, 4], [18, 9], [12, 10], [10, 12], [9, 18], [4, 22], [0, 20]]), lit(R.gold, low ? 0.42 : 0.54, 3));
      const [[x, y]] = f([[8, 8]]);
      gem(p, x, y, 5);
    }
    return doubled(p);
  }

  // Winged crest for the top of the scene, and the emblem behind big rewards
  function wings(p, cx, cy, size) {
    for (const d of [-1, 1]) for (let i = 4; i >= 0; i--) {
      const len = size * (1 - i * 0.13), y = cy - size * 0.16 + i * size * 0.12;
      p.shape([[cx + d * 4, y + size * 0.1, 1], [cx + d * len * 0.55, y - size * 0.2 + i * 1.2], [cx + d * len, y - size * 0.26 + i * size * 0.1, 1], [cx + d * len * 0.72, y + size * 0.04 + i], [cx + d * 5, y + size * 0.26, 1]], lit(i % 2 ? R.gold : R.steel, 0.52, 3, 0.6));
    }
  }
  function crest() {
    const p = new Painter(92, 30);
    wings(p, 46, 16, 42);
    p.shape(S([[46, 0], [57, 13], [46, 29], [35, 13]]), lit(R.gold, 0.5, 3));
    gem(p, 46, 14, 8);
    return doubled(p.outline(INK));
  }
  function emblem(name) {
    if (!cache["emblem-" + name]) {
      const p = new Painter(120, 64);
      wings(p, 60, 32, 56);
      const disc = (r, n = 24) => Array.from({ length: n }, (_, i) => [60 + Math.cos((i / n) * 6.2832) * r, 32 + Math.sin((i / n) * 6.2832) * r]);
      p.shape(disc(27), lit(R.gold, 0.5, 4, 0.65)).shape(disc(22), lit(R.gold.slice(0, 4), 0.4, 2)).shape(disc(20), { ramp: V, shade: (x, y) => 0.8 - Math.hypot(x - 60, y - 29) / 27 });
      for (const [x, y] of [[60, 5], [60, 59], [36, 32], [84, 32]]) gem(p, x, y, 3);
      const c = p.outline(INK).canvas(), icon = new Painter(24, 24);
      draw[name](icon);
      c.getContext("2d").drawImage(icon.outline(INK).canvas(), 48, 20);
      cache["emblem-" + name] = c.toDataURL();
    }
    return cache["emblem-" + name];
  }

  // The great hall behind the page: columns, tall windows and banners. 480 x 270
  function hall() {
    const W = 480, H = 270, p = new Painter(W, H), ramp = ["#040309", "#07060f", "#0b0917", "#110e21", "#19142f", "#231c42", "#33285c"];
    const arch = (u, y) => { const dx = Math.abs(u - 40); return y > 96 ? dx < 17 : Math.hypot(dx + 17, y - 96) < 34; }; // pointed window
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x % 80, col = Math.min(u, 80 - u), row = y >> 4, k = (x + (row % 2) * 16) % 32;
      let s;
      if (y > 236) s = 0.3 - (y - 236) / 160 + ((x + (y - 236) * (x - 240) * 0.012) % 40 < 1.2 || (y - 236) % 12 < 1 ? -0.2 : 0.05); // floor
      else if (col < 11) { // column
        s = 0.62 - (col / 11) * 0.36 - (col % 4 === 3 ? 0.16 : 0) + (fbm(x / 3, y / 9, 2) - 0.5) * 0.16;
        if (y < 40 || y > 216) s += y % 8 < 2 ? 0.16 : -0.06;
      } else if (arch(u, y) && y < 206) {
        const bar = Math.abs(u - 40) < 1 || y % 26 < 1.4 || (y < 96 && Math.abs(Math.abs(u - 40) - (96 - y) * 0.35) < 1);
        s = bar ? 0.05 : 0.95 - Math.abs(y - 90) / 150 + (hash((u / 9) | 0, (y / 13) | 0) - 0.5) * 0.24;
        if (!bar && (u + y) % 47 < 2) s += 0.08;
      } else s = 0.24 + (hash((x + (row % 2) * 16) >> 5, row) - 0.5) * 0.1 - (y % 16 < 1 || k < 1 ? 0.14 : 0) + (noise(x / 6, y / 6) - 0.5) * 0.12 + (arch(u - 2, y - 2) || arch(u + 2, y - 2) ? 0.22 : 0);
      p.ramp(x, y, ramp, clamp(s), 0.75);
    }
    return doubled(p, 1);
  }

  const css = () => Object.entries({
    panel: panel(), plate: plate(), tablet: tablet(false), "tablet-done": tablet(true), seal: seal(false), "seal-done": seal(true), socket: socket(), banner: banner(), frame: frame(), crest: crest(), hall: hall(),
    ...Object.fromEntries(["none", "some", "half", "full", "ward"].map((k) => ["day-" + k, day(k)])),
  });
  return { url, emblem, css, names: Object.keys(draw) };
})();
