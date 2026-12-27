/* The ruined sanctum: every layer of the scene, painted at 720 x 320.
   Layers are separate so the scene can move them at different depths. */
SW.world = (() => {
  const W = 720, H = 320, CX = 360, GROUND = 292, SHORE = 262, WATER = 236;
  const { Painter, noise, fbm, hash, clamp, rng, bayer } = SW.paint;
  const R = SW.ramps;
  const MOON = [302, 108, 50];
  const BRAZIERS = [[238, 244], [482, 244]];
  const LANTERNS = [[246, 62], [462, 74]]; // where each lantern hangs, at the end of its chain
  const STATUES = [194, 526];
  const CRYSTALS = [[152, 288, 1], [570, 288, -1], [44, 284, -1], [676, 284, 1]];
  const CANDLES = [[186, 297], [195, 291], [203, 300], [518, 300], [527, 292], [536, 298], [88, 294], [634, 296]];
  const each = (p, y0, y1, fn) => { for (let y = y0; y < y1; y++) for (let x = 0; x < p.w; x++) fn(x, y); };
  const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  const place = (cx, cy, s = 1) => (pts) => pts.map(([x, y, q]) => [cx + x * s, cy + y, q]);

  /* ---------- sky ---------- */
  function sky() {
    const p = new Painter(W, H), [mx, my, mr] = MOON;
    const ramp = ["#04030c", "#080618", "#0e0a28", "#17103b", "#231850", "#332268", "#483083", "#6443a0", "#8a62c4", "#b591e2"];
    each(p, 0, 250, (x, y) => {
      const d = Math.hypot(x - mx, y - my);
      const nebula = fbm(x / 120 + y / 170, y / 46 - x / 300, 5), veins = 1 - Math.abs(2 * fbm(x / 90 + 7, y / 60 + x / 200, 4) - 1);
      let v = 0.03 + (y / 250) ** 1.6 * 0.42 + Math.exp(-d / 80) * 0.42;
      v += (nebula - 0.5) * (0.42 + Math.exp(-d / 130) * 0.5) + Math.max(0, veins - 0.82) * 0.9;
      const halo = Math.abs(d - mr - 26);
      if (halo < 3) v += 0.05 * (1 - halo / 3);
      p.ramp(x, y, ramp, v, 0.9);
      const s = hash(x + 3, y + 7);
      if (s > 0.9964 && nebula < 0.58 && d > mr + 10) p.px(x, y, s > 0.9991 ? "#ffffff" : s > 0.998 ? "#c3b1f5" : "#7464b8");
    });
    const silver = ["#5a5088", "#7f74ad", "#a49bcd", "#c6bfe6", "#e2ddf6", "#f6f3ff", "#ffffff"];
    each(p, my - mr, my + mr, (x, y) => {
      const dx = (x + 0.5 - mx) / mr, dy = (y + 0.5 - my) / mr, r2 = dx * dx + dy * dy;
      if (r2 > 1) return;
      const seas = fbm(x / 21 + 4, y / 19 + 8, 5);
      let v = 0.94 - Math.max(0, dx * 0.55 + dy * 0.5) * 0.62 - (seas > 0.5 ? (seas - 0.48) * 2.3 : 0) - r2 * r2 * 0.14;
      for (const [cx, cy, cr] of [[-0.38, -0.32, 0.17], [0.28, 0.08, 0.13], [-0.08, 0.5, 0.16], [0.42, -0.42, 0.1], [-0.62, 0.2, 0.08], [0.05, -0.62, 0.07], [0.55, 0.38, 0.08]]) {
        const c = Math.hypot(dx - cx, dy - cy) / cr;
        if (c < 1) v += c > 0.72 ? (dx - cx + dy - cy < 0 ? -0.2 : 0.14) : -0.09;
      }
      p.ramp(x, y, silver, v, 0.7);
    });
    return p.canvas();
  }

  // Cloud bank that tiles sideways
  function clouds(seed) {
    const w = 512, h = 110, p = new Painter(w, h), ramp = ["#120c2e", "#1d1444", "#2d1f5e", "#45307f", "#6a4ca8", "#9c7bd2"];
    each(p, 0, h, (x, y) => {
      const n = fbm(x / 64 + seed * 8, y / 17 + seed * 9, 5, 8), env = Math.sin((y / h) * Math.PI) ** 0.7;
      const a = clamp((n * env - 0.42) * 5);
      if (a <= 0) return;
      const under = fbm(x / 64 + seed * 8, (y + 5) / 17 + seed * 9, 5, 8);
      p.ramp(x, y, ramp, 0.42 + (n - under) * 3.4 + (0.5 - y / h) * 0.3, 0.7, Math.floor(a * 5 + bayer(x, y) * 0.9 + 0.4) / 5 * 0.86);
    });
    return p.canvas();
  }

  /* ---------- mountains and citadel ---------- */
  function far() {
    const p = new Painter(W, H);
    const m0 = ["#241a4e", "#2e2262", "#3b2d78", "#4c3b90"], m1 = ["#150f36", "#1d1547", "#281d5a", "#372970", "#4a398a"], m2 = ["#0a0720", "#110c2f", "#1a1340", "#271d57", "#3a2c74", "#5b48a0", "#8671cc"];
    const ridge = (x, base, amp, f, s) => base - amp * (1 - Math.abs(2 * fbm(x / f + s, s, 6) - 1) * 1.5);
    const range = (ramp, base, amp, f, s) => {
      for (let x = 0; x < W; x++) {
        const top = ridge(x, base, amp, f, s), slope = ridge(x + 2, base, amp, f, s) - top;
        for (let y = Math.max(0, Math.floor(top)); y < WATER; y++) {
          const rock = fbm(x / 13 + y / 26, y / 15 + s, 4), snow = y - top < 9 + rock * 12 && base < 220 ? 0.16 : 0;
          p.ramp(x, y, ramp, 0.16 + rock * 0.4 + clamp(slope * 0.12, -0.12, 0.2) + snow + clamp((y - WATER + 70) / 70) * 0.42, 0.8);
        }
      }
    };
    range(m0, 214, 52, 150, 9);
    range(m1, 230, 40, 105, 3);
    const tower = (cx, w, top, spire, foot = WATER) => {
      cx = Math.round(cx);
      for (let y = Math.max(0, top - spire); y < foot; y++) {
        const roof = y < top, k = roof ? (y - top + spire) / spire : 1, belt = !roof && (y - top) % 24 < 3;
        const hw = roof ? (w / 2 + 2.5) * k ** 1.35 : w / 2 + (y < top + 5 ? 2 : belt ? 1 : 0);
        for (let x = Math.round(cx - hw); x < Math.round(cx + hw); x++) {
          const s = (x - cx + 0.5) / (hw || 1);
          let v = 0.4 - s * 0.34 + clamp((y - 175) / 70) * 0.26 + (s < -0.7 ? 0.24 : 0);
          if (roof) v += (y % 3 === 0 ? -0.12 : 0) - 0.06; else if (y % 5 === 0 || (x + (((y / 5) | 0) % 2) * 3) % 6 === 0) v -= 0.1;
          if (belt || (!roof && y < top + 5)) v += 0.12;
          p.ramp(x, y, m2, v, 0.6);
        }
      }
      for (let i = 1; i < 7; i++) p.px(cx, top - spire - i, m2[5]);
      p.px(cx + 1, top - spire - 6, "#b98cff"); p.px(cx + 2, top - spire - 6, "#8a45ff"); p.px(cx + 1, top - spire - 5, "#8a45ff"); // pennant
      for (let y = top + 9; y < foot - 8; y += 12) if (hash(cx, y) > 0.38) {
        const o = ((hash(y, cx) * 3) | 0) - 1;
        for (let i = 0; i < 5; i++) p.px(cx + o, y + i, i ? "#f0b454" : "#9a6028");
        p.px(cx + o - 1, y + 2, "#7a4a26"); p.px(cx + o + 1, y + 2, "#7a4a26");
      }
    };
    for (const [ox, s] of [[418, 1], [92, 0.84], [650, 0.78]]) {
      const X = (d) => ox + d * s, Y = (v) => Math.round(WATER - v * s);
      for (let x = Math.round(X(-86)); x < X(92); x++) { // crag
        const top = Y(26) - fbm(x / 12, ox, 4) * 26 * s + Math.abs(x - ox) * 0.24;
        for (let y = Math.floor(top); y < WATER; y++) p.ramp(x, y, m2, 0.12 + fbm(x / 6, y / 9, 3) * 0.36 + (y - top < 2 ? 0.14 : 0), 0.7);
      }
      for (const [d, w, h, sp] of [[-56, 13, 54, 24], [62, 14, 58, 26], [-36, 17, 84, 34], [42, 18, 92, 36], [-18, 18, 112, 44], [22, 18, 104, 48], [2, 26, 140, 66]]) tower(X(d), w * s, Y(h), Math.round(sp * s), Y(14));
      for (let x = Math.round(X(-64)); x < X(70); x++) for (let y = Y(42) - (((x / 4) | 0) % 2) * 3; y < Y(12); y++) {
        p.ramp(x, y, m2, 0.2 + hash((x / 6) | 0, (y / 4) | 0) * 0.12 + (y < Y(42) + 2 ? 0.24 : 0) + (Math.abs(x - X(2)) % 13 < 3 ? 0.18 : 0) + (y % 4 === 0 ? -0.06 : 0), 0.6);
      }
      p.shape(place(X(2), Y(12))([[-5, 0, 1], [-5, -9], [0, -14, 1], [5, -9], [5, 0, 1]]), { ramp: ["#7a4a26", "#d98f3c", "#ffd98a"], base: 0.55, bevel: 4 });
    }
    // causeway across the lake
    for (let x = 444; x < 720; x++) {
      const deck = 226 + (x - 444) * 0.012, arch = Math.abs(((x - 444) % 26) - 13);
      for (let y = Math.floor(deck); y < WATER + 2; y++) if (y < deck + 4 || y > deck + 13 - Math.sqrt(Math.max(0, 100 - arch * arch))) p.ramp(x, y, m2, y < deck + 1 ? 0.75 : 0.36, 0.5);
    }
    return p.canvas();
  }

  // The lake mirrors the sky and citadel already painted
  function lake(skyC, farC) {
    const c = canvas(W, SHORE - WATER + 6), g = c.getContext("2d");
    for (let y = 0; y < c.height; y++) {
      const src = Math.round(WATER - 1 - y * 3.4), off = Math.round(Math.sin(y * 1.7) * (1 + y * 0.12));
      for (const l of [skyC, farC]) g.drawImage(l, 0, src, W, 1, off, y, W, 1);
    }
    const p = new Painter(W, c.height);
    each(p, 0, c.height, (x, y) => {
      const n = noise(x / 13, y * 0.9) * 0.7 + noise(x / 4, y * 1.3) * 0.3;
      p.px(x, y, "#0c0828", clamp(0.42 + y / 90 - (n > 0.66 ? 0.3 : 0)));
      const gl = Math.exp(-(((x - MOON[0]) / (14 + y * 1.1)) ** 2));
      if (n > 0.8 - gl * 0.36) p.px(x, y, gl > 0.3 ? "#cdbcf5" : "#6a55b0", 0.25 + gl * 0.5);
      if (y < 1) p.px(x, y, "#8f79d6", 0.5);
    });
    g.drawImage(p.canvas(), 0, 0);
    return c;
  }

  /* ---------- the ruined hall ---------- */
  const arch = (x, cx, hw, r, spring) => {
    const dx = Math.abs(x - cx);
    return dx >= hw ? 1e4 : spring - Math.sqrt(Math.max(0, r * r - (dx + r - hw) ** 2));
  };
  const ARCHES = [[CX, 124, 178, 176], [CX - 270, 62, 96, 186], [CX + 270, 62, 96, 186]];

  function vines(p, list, seed) {
    const r = rng(seed);
    for (const [x, y, len] of list) {
      let cx = x;
      for (let i = 0; i < len; i++) {
        cx += (r() - 0.5) * 0.9;
        p.px(cx, y + i, R.vine[2]);
        if (r() > 0.42) { const s = r() > 0.5 ? 1 : -1, k = 0.35 + r() * 0.6; p.ramp(cx + s, y + i, R.vine, k); p.ramp(cx + s * 2, y + i, R.vine, k + 0.15); p.ramp(cx + s, y + i + 1, R.vine, k - 0.2); }
        if (r() > 0.955) { p.px(cx, y + i, "#efc9ff"); p.px(cx + 1, y + i, "#a45cff"); p.px(cx - 1, y + i, "#a45cff"); p.px(cx, y + i + 1, "#a45cff"); }
      }
    }
  }

  function statue(p, cx, s) {
    const q = place(cx, 0, s), S = R.stone.slice(1), o = (base, bevel = 5, folds = []) => ({ ramp: S, base, bevel, gain: 0.62, light: [s * 0.55, -0.7], grain: 0.1, folds: folds.map(([pts, w, k]) => [q(pts), w, k]) });
    // plinth
    p.shape(q([[-23, 258, 1], [-23, 266, 1], [23, 266, 1], [23, 258, 1]]), o(0.5, 3)).shape(q([[-19, 240, 1], [-19, 258, 1], [19, 258, 1], [19, 240, 1]]), o(0.42, 4)).shape(q([[-22, 234, 1], [-22, 240, 1], [22, 240, 1], [22, 234, 1]]), o(0.56, 3));
    p.shape(q([[0, 243, 1], [-5, 249, 1], [0, 255, 1], [5, 249, 1]]), { ramp: R.gold, base: 0.42, bevel: 3 });
    // robe, arms, hood, sword held point-down
    p.shape(q([[-9, 158], [-15, 176], [-17, 206], [-19, 234, 1], [19, 234, 1], [17, 206], [15, 176], [9, 158]]), o(0.46, 9, [[[[-9, 180], [-12, 232]], 2.5, -0.3], [[[-4, 190], [-5, 232]], 2, 0.2], [[[8, 180], [11, 232]], 2.5, -0.3], [[[4, 192], [5, 232]], 2, 0.14]]));
    for (const m of [1, -1]) p.shape(place(cx, 0, m)([[8, 156], [17, 162], [19, 176], [13, 186], [3, 184], [2, 178], [10, 176]]), o(0.5, 5, [[[[15, 166], [12, 182]], 2, -0.25]]));
    p.shape(q([[0, 134, 1], [-8, 142], [-10, 154], [-13, 162], [0, 167], [13, 162], [10, 154], [8, 142]]), o(0.54, 6));
    p.shape(q([[0, 143, 1], [-4, 148], [-4, 156], [0, 160, 1], [4, 156], [4, 148]]), { ramp: ["#040309", "#08060f"], base: 0.4 });
    p.shape(q([[-2.5, 184, 1], [-2, 228, 1], [0, 233, 1], [2, 228, 1], [2.5, 184, 1]]), o(0.66, 2)).shape(q([[-9, 181, 1], [-9, 185, 1], [9, 185, 1], [9, 181, 1]]), o(0.6, 2)).shape(q([[-4, 172], [-5, 180], [5, 180], [4, 172]]), o(0.62, 3));
  }

  function ruins() {
    const p = new Painter(W, H);
    const crown = (x) => 22 + fbm(x / 28, 5, 5) * 74 + Math.max(0, Math.abs(x - 372) - 205) * 0.24 - (Math.abs(x - CX) < 176 ? 48 : 0) - (hash((x / 7) | 0, 2) > 0.6 ? 7 : 0);
    for (let x = 0; x < W; x++) for (let y = Math.max(0, Math.floor(crown(x))); y < 270; y++) {
      const near = ARCHES.map(([cx, hw, r, sp]) => (y > arch(x, cx, hw, r, sp) ? 2 : y > arch(x, cx, hw + 15, r + 15, sp) ? 1 : 0)), zone = Math.max(...near);
      if (zone === 2) continue;
      const bh = 13, row = Math.floor(y / bh), bw = 26, col = Math.floor((x + (row % 2) * 13 + Math.floor(hash(row, 4) * 5)) / bw);
      const u = (x + (row % 2) * 13 + Math.floor(hash(row, 4) * 5)) % bw, w = y % bh;
      const rough = fbm(x / 7, y / 7, 4) - 0.5;
      let v = 0.27 + hash(col, row) * 0.13 + rough * 0.34 - clamp((90 - y) / 90) * 0.06;
      if (zone === 1) { // carved trim: three rolls and a gold inlay
        const a = near.indexOf(1), [cx, hw, r, sp] = ARCHES[a], dx = Math.abs(x - cx);
        const e = y > sp ? dx - hw : Math.hypot(dx + r - hw, y - sp) - r, seg = Math.floor(Math.atan2(y - sp, x - cx) * 13);
        const along = y > sp ? y / 14 : Math.atan2(y - sp, x - cx) * 13;
        v = 0.44 + rough * 0.24 + Math.cos((e / 5) * Math.PI * 2 - 0.8) * 0.17 + (hash(seg, a) - 0.5) * 0.08 - (along % 1 < 0.07 && along % 1 > 0 ? 0.2 : 0);
        if (e > 6.6 && e < 8.2 && fbm(x / 9, y / 9, 2) > 0.36) { p.ramp(x, y, R.gold, 0.4 + rough * 0.8, 0.6); continue; }
      } else {
        const chip = hash(col, row + 9) > 0.86;
        if (u < 1 || w < 1) v -= 0.24; else if (u < 2 || w < 2) v += 0.13; else if (u > bw - 2 || w > bh - 2) v -= 0.09;
        if (chip) v -= 0.1 + rough * 0.2;
        if (y - crown(x) < 2) v += 0.24;
        if (Math.abs(fbm(x / 22 + 9, y / 30, 4) - 0.5) < 0.007) v -= 0.22;
        const moss = fbm(x / 16 + 40, y / 11, 3);
        if (moss > 0.62 && y > 150) { p.ramp(x, y, R.vine, 0.3 + rough + hash(x, y) * 0.3); continue; }
      }
      p.ramp(x, y, R.stone, v, 0.6);
    }
    // cornices, niches with their guardians, pennants
    for (const sx of STATUES) {
      const s = sx < CX ? 1 : -1;
      for (let x = sx - 31; x < sx + 32; x++) for (let k = 0; k < 9; k++) p.ramp(x, 90 + k, R.stone, 0.62 - k * 0.05 - (k % 3 === 2 ? 0.2 : 0) + (hash((x / 5) | 0, k) - 0.5) * 0.08, 0.5);
      p.shape(place(sx, 0)([[-23, 266, 1], [-23, 142, 1], [-15, 122], [0, 108, 1], [15, 122], [23, 142, 1], [23, 266, 1]]), { ramp: R.stone, base: 0.56, bevel: 3, gain: 0.5 });
      p.shape(place(sx, 0)([[-19, 266, 1], [-19, 143, 1], [-12, 125], [0, 113, 1], [12, 125], [19, 143, 1], [19, 266, 1]]), { ramp: ["#05040c", "#0a0716", "#120c26", "#1d1340"], shade: (x, y, d) => 0.55 - d / 24 + (y < 190 ? 0.12 : 0) });
      statue(p, sx, s);
      for (const m of [-1, 1]) {
        const q = place(sx + m * 31, 0), C = SW.cloaks.violet;
        p.shape(q([[-8, 104, 1], [-7, 150], [-8, 196, 1], [0, 210, 1], [8, 196, 1], [7, 150], [8, 104, 1]]), { ramp: C, base: 0.52, bevel: 3, gain: 0.3, edge: 0, folds: [[q([[-3, 106], [-4, 200]]), 2.5, -0.22], [q([[3, 106], [4, 200]]), 2.5, 0.18]] });
        p.line(q([[-7, 104, 1], [-6, 150], [-7, 195, 1], [0, 208, 1], [6, 195, 1], [6, 150], [7, 104, 1]]), R.gold[3]);
        p.shape(q([[-10, 101, 1], [-10, 105, 1], [10, 105, 1], [10, 101, 1]]), { ramp: R.gold, base: 0.5, bevel: 2 });
        p.shape(q([[3, 134, 1], [-3, 138], [-4, 145], [-1, 151], [4, 153, 1], [0, 147], [0, 139]]), { ramp: R.gold, base: 0.56, bevel: 2 });
        p.line(q([[0, 166, 1], [-3, 171, 1], [0, 176, 1], [3, 171, 1], [0, 166, 1]]), R.gold[3]);
      }
    }
    vines(p, [[232, 60, 60], [240, 40, 38], [250, 28, 46], [150, 62, 74], [144, 70, 40], [482, 58, 54], [474, 42, 70], [466, 28, 34], [572, 66, 66], [580, 72, 90], [30, 90, 60], [690, 90, 70], [220, 88, 30]], 4);
    p.light([
      ...BRAZIERS.map(([x, y]) => ({ x, y: y - 16, r: 104, color: "#8238ff", k: 0.8 })),
      ...LANTERNS.map(([x, y]) => ({ x, y: y + 16, r: 78, color: "#ff9a40", k: 0.75 })),
      ...CANDLES.map(([x, y]) => ({ x, y: y - 14, r: 58, color: "#ff8a35", k: 0.24 })),
      ...CRYSTALS.map(([x, y]) => ({ x, y: y - 16, r: 64, color: "#8a35ff", k: 0.45 })),
      { x: CX, y: 60, r: 260, color: "#5a62ff", k: 0.12 },
    ]);
    return p.canvas();
  }

  function crystal(p, x, y, s) {
    const q = place(x, y, s), C = R.crystal;
    for (const [bx, w, h, lean] of [[-13, 4, 17, -7], [12, 5, 21, 8], [-6, 6, 33, -5], [6, 6, 27, 4], [0, 7, 42, 1], [-17, 3, 9, -5], [17, 3, 11, 6]]) {
      const tip = [bx + lean, -h, 1], a = [bx - w, 0, 1], b = [bx + w, 0, 1], sa = [bx - w + lean * 0.7, -h * 0.72, 1], sb = [bx + w + lean * 0.7, -h * 0.76, 1], m = [bx + lean * 0.75, -h * 0.66, 1];
      p.shape(q([a, sa, tip, sb, b]), { ramp: C, base: 0.36, bevel: 2, gain: 0.2, edge: 0, grad: [0.3, -0.12], dither: 0.7 });
      p.shape(q([[bx, 0, 1], m, tip, sb, b]), { ramp: C, base: 0.62, bevel: 2, gain: 0.1, edge: 0, grad: [0.28, -0.2], dither: 0.7 });
      p.line(q([[bx, 0, 1], m, tip]), C[5]);
      p.line(q([a, sa, tip]), C[4]);
    }
  }

  function floor() {
    const p = new Painter(W, H), HZ = SHORE, V = 176, rows = [HZ, 266, 272, 280, 291, 305, 324];
    each(p, HZ, H, (x, y) => {
      const depth = (y - V) / (H - V), wx = (x - CX) / depth;
      let r = 0;
      while (y >= rows[r + 1]) r++;
      const sx = wx + (r % 2) * 24 + 2400, col = Math.floor(sx / 48), u = (sx % 48) * depth, rough = fbm(wx / 9, y / 4, 4) - 0.5;
      let v = 0.27 + hash(col, r + 60) * 0.13 + rough * 0.32 + Math.exp(-Math.abs(x - CX) / 90) * 0.08;
      if (u < 1 || y === rows[r]) v -= 0.26; else if (u < 2.2 || y === rows[r] + 1) v += 0.13;
      if (y < HZ + 2) v += 0.16;
      const wet = fbm(wx / 34 + 5, y / 9, 3);
      if (wet > 0.57) { v = 0.2 + (noise(x / 9, y * 0.8) > 0.6 ? 0.3 : 0.06); } // puddles catch the sky
      p.ramp(x, y, wet > 0.57 ? ["#0a0720", "#150f36", "#281d5a", "#4a398a", "#8671cc"] : R.stone, v, 0.6);
    });
    const disc = (cy, rx, ry, thick) => {
      for (let y = Math.floor(cy - ry); y < cy + ry + thick; y++) for (let x = CX - rx; x < CX + rx; x++) {
        const dx = (x + 0.5 - CX) / rx, top = dx * dx + ((y + 0.5 - cy) / ry) ** 2, front = cy + ry * Math.sqrt(1 - dx * dx);
        if (top <= 1) {
          const a = Math.atan2((y - cy) / ry, dx), ring = Math.sqrt(top), rough = fbm(x / 8, y / 4, 4) - 0.5;
          let v = 0.42 + rough * 0.32 + hash(Math.floor((a + 4) * 3.2), Math.floor(ring * 3)) * 0.1;
          if (Math.abs(ring * 3 - Math.round(ring * 3)) < 0.035) v -= 0.2;
          if (ring > 0.965) v += 0.26;
          const inlay = (ring > 0.86 && ring < 0.92) || (ring > 0.93 && ring < 0.945);
          p.ramp(x, y, inlay ? R.gold : R.stone, inlay ? 0.46 + rough * 0.6 - dx * 0.12 : v, 0.6);
        } else if (y >= cy && y < front + thick && y > front - 1) {
          const seg = (dx + 1) * 9;
          p.ramp(x, y, R.stone, 0.3 - Math.abs(dx) * 0.1 + (hash(Math.floor(seg), thick) - 0.5) * 0.1 - (seg % 1 < 0.06 ? 0.2 : 0), 0.6);
        }
      }
    };
    disc(297, 146, 16, 6);
    disc(292, 116, 13, 5);
    for (const [x, y, s] of CRYSTALS) {
      crystal(p, x, y, s);
      for (let i = -20; i < 21; i += 5) p.shape(place(x + i, y + 1)([[-4, 2], [-3, -3], [2, -4], [4, 1]]), { ramp: R.stone, base: 0.42, bevel: 3 });
    }
    // braziers: clawed iron bowls banded in gold
    for (const [bx, by] of BRAZIERS) {
      const q = place(bx, by);
      p.shape(q([[-2.5, 8, 1], [-3.5, 38, 1], [3.5, 38, 1], [2.5, 8, 1]]), { ramp: R.steel, base: 0.34, bevel: 2 });
      for (const s of [-1, 1]) p.shape(place(bx, by, s)([[0, 28, 1], [8, 38], [15, 47, 1], [10, 47, 1], [2, 38]]), { ramp: R.steel, base: 0.36, bevel: 2 });
      p.shape(q([[-17, -4, 1], [-14, 5], [-5, 11], [5, 11], [14, 5], [17, -4, 1]]), { ramp: R.steel, base: 0.42, bevel: 6, gain: 0.65, folds: [[q([[-8, -2], [-4, 10]]), 1.2, -0.25], [q([[8, -2], [4, 10]]), 1.2, -0.25]] });
      for (const s of [-1, 1]) p.shape(place(bx, by, s)([[13, -4, 1], [20, -13, 1], [18, -3], [14, 2, 1]]), { ramp: R.gold, base: 0.46, bevel: 2 });
      p.shape(q([[-18, -7, 1], [-18, -3, 1], [18, -3, 1], [18, -7, 1]]), { ramp: R.gold, base: 0.52, bevel: 2 });
      p.shape(q([[-4, 16], [0, 20], [4, 16], [0, 12]]), { ramp: R.gold, base: 0.5, bevel: 2 }).shape(q([[0, -1, 1], [-3, 2, 1], [0, 6, 1], [3, 2, 1]]), { ramp: R.crystal, base: 0.6, bevel: 2 });
    }
    for (const [x, y] of CANDLES) {
      const h = candle(x);
      for (let i = 0; i < h; i++) for (let k = -1; k < 2; k++) p.ramp(x + k, y - i, ["#3b2a26", "#7a5b45", "#c9a77a", "#f3deb0"], 0.35 + i / h / 2 - k * 0.15);
      p.px(x - 2, y - h + 3, "#c9a77a"); p.px(x + 2, y - 1, "#7a5b45");
      for (let k = -4; k < 5; k++) p.ramp(x + k, y + 1, R.gold, 0.4 - k * 0.04);
    }
    p.light([
      ...BRAZIERS.map(([x]) => ({ x, y: 288, r: 118, color: "#8238ff", k: 0.55, flat: 0.32 })),
      ...CANDLES.map(([x, y]) => ({ x, y, r: 48, color: "#ff8a35", k: 0.36, flat: 0.4 })),
      ...CRYSTALS.map(([x, y]) => ({ x, y: y + 4, r: 70, color: "#8a35ff", k: 0.4, flat: 0.3 })),
      ...LANTERNS.map(([x]) => ({ x, y: 296, r: 80, color: "#ff9a40", k: 0.35, flat: 0.3 })),
      { x: MOON[0] + 60, y: 280, r: 150, color: "#8f8bff", k: 0.3, flat: 0.22 },
    ]);
    return p.canvas();
  }
  const candle = (x) => 7 + ((x * 7) % 8);

  // Near-black pillars, rubble, thorns and grass framing the picture
  function front() {
    const p = new Painter(W, H), dark = ["#030208", "#070511", "#0e0b1e", "#1a1532", "#2a2250"], r = rng(11);
    for (let x = 0; x < W; x++) {
      const edge = Math.abs(x - CX), top = H - 2 - Math.max(0, edge - 130) * 0.08 - fbm(x / 18, 3, 4) * 15 * clamp((edge - 110) / 80);
      for (let y = Math.floor(top); y < H; y++) p.ramp(x, y, dark, 0.22 + (y - top < 2 ? 0.4 : 0) + (fbm(x / 6, y / 6, 3) - 0.5) * 0.4);
      if (edge > 132 && r() > 0.4) {
        const h = 5 + r() * 17, lean = (r() - 0.5) * 9;
        p.line([[x, top + 2], [x + lean * 0.4, top - h * 0.6], [x + lean, top - h]], dark[r() > 0.6 ? 3 : 1]);
      }
    }
    // thorn briars
    for (const [x0, s] of [[150, 1], [570, -1], [20, 1], [700, -1]]) {
      const q = place(x0, H, s);
      for (const pts of [[[-60, 0], [-30, -22], [4, -18], [22, -34], [34, -28]], [[-40, 0], [-10, -12], [18, -16], [40, -8], [48, -14]]]) {
        p.line(q(pts), dark[1], { width: 2 });
        for (const [a, b] of pts.slice(1)) p.line(q([[a, b], [a + 4, b - 6]]), dark[3]).line(q([[a - 6, b + 3], [a - 9, b - 2]]), dark[2]);
      }
    }
    return p.canvas();
  }

  // Lantern on its chain; the top middle pixel is the hinge
  function lantern(len) {
    const w = 26, p = new Painter(w, len + 34), q = place(13, len);
    for (let y = 0; y < len; y++) p.px(12 + (y % 4 < 2 ? 0 : 1), y, y % 4 === 0 ? R.gold[3] : R.steel[4]);
    p.shape(q([[0, -2, 1], [-8, 6, 1], [8, 6, 1]]), { ramp: R.gold, base: 0.48, bevel: 3 });
    p.shape(q([[-7, 6, 1], [-8, 22, 1], [8, 22, 1], [7, 6, 1]]), { ramp: ["#8a3d10", "#d9731f", "#ffab45", "#ffe09a", "#fffbe8"], shade: (x, y) => 1.05 - Math.hypot(x - 13, (y - len - 15) * 0.8) / 9 });
    for (const x of [-7, 0, 7]) p.line(q([[x, 6, 1], [x, 22, 1]]), R.gold[1]);
    p.shape(q([[-9, 21, 1], [-9, 25, 1], [0, 31, 1], [9, 25, 1], [9, 21, 1]]), { ramp: R.gold, base: 0.44, bevel: 3 });
    return p.outline("#060308").canvas();
  }

  function raven(i) {
    const p = new Painter(18, 12), y = [-4, -2, 1, 3, 1, -2][i];
    p.line([[9, 6], [5, 6 + y * 0.6], [1, 6 + y]], "#05030c", { width: 2 }).line([[9, 6], [13, 6 + y * 0.6], [17, 6 + y]], "#05030c");
    p.line([[7, 6], [12, 6]], "#05030c").px(12, 5, "#05030c");
    return p.canvas();
  }

  function fog(seed) {
    const w = 512, h = 100, p = new Painter(w, h);
    each(p, 0, h, (x, y) => {
      const n = fbm(x / 64 + seed * 8, y / 22 + seed * 5, 5, 8), a = clamp((n - 0.4) * 2.5) * Math.sin((y / h) * Math.PI) ** 1.3;
      const step = Math.floor(a * 12 + bayer(x, y) * 0.8) / 12;
      if (step > 0) p.px(x, y, n > 0.62 ? "#a78fe6" : "#7a63c0", step * 0.55);
    });
    return p.canvas();
  }

  // Loops cleanly: the noise scrolls while fading into its own start
  function flame(i, n, ramp, w = 38, h = 58) {
    const p = new Painter(w, h), t = i / n, ph = t * Math.PI * 2, sc = w / 26;
    each(p, 0, h, (x, y) => {
      const k = 1 - y / h, u = (x + 0.5 - w / 2 - (Math.sin(ph + k * 5) * 2.6 + Math.sin(ph * 2 + k * 9) * 1.2) * sc * k) / (w / 2);
      const at = (o) => noise(x / (5 * sc), y / (7 * sc) + t * 8 + o) * 0.65 + noise(x / (2.6 * sc), y / (4 * sc) + t * 16 + o) * 0.35;
      const swirl = at(0) * (1 - t) + noise(x / (5 * sc), y / (7 * sc) + t * 8 - 8) * 0.65 * t + noise(x / (2.6 * sc), y / (4 * sc) + t * 16 - 16) * 0.35 * t;
      const v = 1.26 - Math.abs(u) * (1.0 + k * 1.9) - k * 0.78 - Math.max(0, 0.12 - k) * 3 * Math.abs(u) + (swirl - 0.5) * 1.15;
      if (v > 0.26) p.ramp(x, y, ramp, (v - 0.2) * 1.12, 0.5);
    });
    return p.canvas();
  }

  // Soft round light in fine steps
  function glow(r, steps = 48) {
    const p = new Painter(r * 2, r * 2);
    each(p, 0, r * 2, (x, y) => {
      const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r;
      if (d < 1) p.px(x, y, "#ffffff", clamp(Math.floor((1 - d) ** 2 * steps + 0.5) / steps));
    });
    return p.canvas();
  }

  // Rune circle; `turn` rotates the outer glyphs by a fraction of one glyph step
  function runes(turn = 0) {
    const w = 260, h = 38, p = new Painter(w, h), r = rng(5), GL = 24;
    const at = (a, k) => [w / 2 + Math.cos(a) * k * 108, h / 2 + Math.sin(a) * k * 12.4];
    const ring = (k) => { for (let a = 0; a < 6.283; a += 0.004) p.px(...at(a, k), "#ffffff"); };
    ring(0.99); ring(0.72); ring(0.68);
    for (let i = 0; i < GL; i++) {
      const [x, y] = at(((i + turn * 3) / GL) * 6.283, 0.85), g = i % 3;
      p.line([[x - 3, y, 1], [x, y - 1.5, 1], [x + 3, y, 1]], "#ffffff");
      if (g) p.line([[x, y - 1.5, 1], [x + (g - 1) * 2, y + 2, 1]], "#ffffff");
      if (g !== 1) p.px(x, y + 2, "#ffffff");
    }
    for (let i = 0; i < 6; i++) p.line([[...at(((i - turn) / 6) * 6.283, 0.67), 1], [...at(((i + 2 - turn) / 6) * 6.283, 0.67), 1]], "#ffffff", { alpha: 0.7 });
    return p.canvas();
  }

  function vignette() {
    const p = new Painter(W / 2, H / 2);
    each(p, 0, H / 2, (x, y) => {
      const s = Math.floor(clamp((40 - y) / 40) * 0.5 * 16 + bayer(x, y)) / 16;
      if (s > 0) p.px(x, y, "#04030a", s);
    });
    return p.canvas();
  }

  return { W, H, CX, GROUND, WATER, MOON, BRAZIERS, LANTERNS, STATUES, CRYSTALS, CANDLES, candle, sky, clouds, far, lake, ruins, floor, front, lantern, raven, fog, flame, glow, runes, vignette };
})();
