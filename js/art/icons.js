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

  const doubled = (p) => {
    const src = p.canvas(), c = document.createElement("canvas");
    c.width = p.w * 2;
    c.height = p.h * 2;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.drawImage(src, 0, 0, c.width, c.height);
    return c.toDataURL();
  };
  // 9-slice stone panel with gold corner fittings (24px slices)
  function panel(tone) {
    const n = 48, p = new Painter(n, n), { fbm, clamp } = SW.paint;
    const fill = ["#0a0914", "#0d0c19", "#11101f", "#151426"];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const e = Math.min(x, y, n - 1 - x, n - 1 - y), tl = Math.min(x, y) === e;
      if (e === 0) p.px(x, y, "#030207");
      else if (e < 4) p.ramp(x, y, R.stone, (tl ? 0.62 : 0.42) - Math.abs(e - 2) * 0.13 + (fbm(x / 3, y / 3, 2) - 0.5) * 0.12, 0.4);
      else if (e === 4) p.px(x, y, "#040309");
      else if (e === 5) p.px(x, y, tone);
      else p.ramp(x, y, fill, clamp(0.6 + (e > 11 ? 0 : (fbm(x / 4, y / 4, 2) - 0.5) * 0.5)), 0.2);
    }
    for (const sx of [0, 1]) for (const sy of [0, 1]) {
      const f = (pts) => pts.map(([x, y]) => [sx ? n - x : x, sy ? n - y : y, 1]);
      p.shape(f([[0, 0], [11, 0], [9, 3], [5, 4], [4, 5], [3, 9], [0, 11]]), { ramp: R.gold, base: sy ? 0.36 : 0.48, bevel: 3, gain: 0.6 });
      p.shape(f([[2, 4], [4, 2], [6, 4], [4, 6]]), { ramp: V.slice(1), base: 0.55, bevel: 2, gain: 0.7 });
    }
    return doubled(p);
  }
  function wall() {
    const n = 64, p = new Painter(n, n), { hash, noise } = SW.paint;
    const ramp = ["#050409", "#07060d", "#0a0912", "#0e0c18", "#12101f"];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const row = y >> 4, xx = (x + (row % 2) * 16) % n, col = xx >> 5, u = xx % 32, v = y % 16;
      let s = 0.42 + (hash(col, row) - 0.5) * 0.22 + (noise(x / 4, y / 4, 16) - 0.5) * 0.3;
      if (!u || !v) s = 0.05; else if (u === 1 || v === 1) s += 0.2;
      p.ramp(x, y, ramp, s, 0.6);
    }
    return doubled(p);
  }

  return { url, panel, wall, names: Object.keys(draw) };
})();
