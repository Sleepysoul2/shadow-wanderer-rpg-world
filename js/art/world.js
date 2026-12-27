/* The ruined sanctum: every layer of the scene, painted at 720 x 280.
   Layers are separate so the scene can move them at different depths. */
SW.world = (() => {
  const W = 720, H = 280, CX = 360, GROUND = 252;
  const { Painter, noise, fbm, hash, clamp, rng } = SW.paint;
  const R = SW.ramps;
  const MOON = [296, 104, 46];
  const BRAZIERS = [[236, 206], [484, 206]];
  const CANDLES = [[196, 256], [205, 250], [213, 259], [516, 258], [525, 251], [92, 256], [634, 254]];
  const each = (p, y0, y1, fn) => { for (let y = y0; y < y1; y++) for (let x = 0; x < p.w; x++) fn(x, y); };

  function sky() {
    const p = new Painter(W, H), [mx, my, mr] = MOON;
    const ramp = ["#04030b", "#080615", "#0e0a22", "#161032", "#211846", "#30215f", "#442e7c", "#5f419b", "#8562bd"];
    each(p, 0, H, (x, y) => {
      const d = Math.hypot(x - mx, y - my);
      const cloud = fbm(x / 95 + y / 240, y / 26, 5);
      let v = 0.05 + (y / H) * 0.4 + Math.exp(-d / 75) * 0.5;
      v += (cloud - 0.5) * (0.35 + Math.exp(-d / 120) * 0.75);
      p.ramp(x, y, ramp, v, 0.9);
      const s = hash(x + 3, y + 7);
      if (s > 0.9972 && cloud < 0.55 && d > mr + 14) p.px(x, y, s > 0.9992 ? "#ffffff" : s > 0.9984 ? "#b9a9ee" : "#6f5fae");
    });
    const silver = ["#4b4474", "#746b9e", "#9d95c4", "#c3bde2", "#e2def5", "#fbfaff"];
    each(p, my - mr, my + mr, (x, y) => {
      const dx = (x + 0.5 - mx) / mr, dy = (y + 0.5 - my) / mr, r2 = dx * dx + dy * dy;
      if (r2 > 1) return;
      const seas = fbm(x / 19 + 4, y / 17 + 8, 4);
      let v = 0.98 - Math.max(0, dx * 0.5 + dy * 0.45) * 0.6 - (seas > 0.52 ? (seas - 0.5) * 2.4 : 0) - r2 * r2 * 0.12;
      for (const [cx, cy, cr] of [[-0.35, -0.3, 0.17], [0.25, 0.1, 0.12], [-0.1, 0.5, 0.15], [0.45, -0.4, 0.09], [-0.6, 0.2, 0.08]]) {
        const c = Math.hypot(dx - cx, dy - cy) / cr;
        if (c < 1) v += c > 0.72 ? (dx - cx + dy - cy < 0 ? -0.22 : 0.12) : -0.1;
      }
      if (fbm(x / 60 + y / 140, y / 9 + 40, 3) > 0.62 && dy > 0.05) v -= 0.32; // thin cloud across it
      p.ramp(x, y, silver, v, 0.9);
    });
    return p.canvas();
  }

  // Mountains and the far citadel, fading into violet haze towards the ground
  function far() {
    const p = new Painter(W, H);
    const m1 = ["#1a1238", "#221847", "#2d2059", "#3a2a6e", "#4a3785"], m2 = ["#0c081e", "#150f31", "#211847", "#312562", "#4a3a88", "#6a56b0"];
    const ridge = (x, base, amp, f, s) => base - amp * (1 - Math.abs(2 * fbm(x / f + s, s, 5) - 1) * 1.5);
    for (let x = 0; x < W; x++) {
      const top = ridge(x, 186, 62, 120, 3);
      for (let y = Math.floor(top); y < H; y++) if (y >= 0) {
        const lit = fbm(x / 14 + (y - top) / 11, y / 24, 3);
        p.ramp(x, y, m1, 0.2 + lit * 0.42 + clamp((y - 150) / 110) * 0.45 + (y - top < 2 ? 0.25 : 0));
      }
    }
    const tower = (cx, w, top, spire, ramp = m2) => {
      for (let y = top - spire; y < 236; y++) {
        const k = y < top ? (y - top + spire) / spire : 1;
        const hw = y < top ? (w / 2 + 2) * Math.pow(k, 1.25) : w / 2 + (y < top + 4 ? 2 : 0) + (y > top + 60 ? 1 : 0);
        for (let x = Math.round(cx - hw); x < Math.round(cx + hw); x++) {
          const s = (x - cx) / (hw || 1);
          let v = 0.42 - s * 0.3 + clamp((y - 170) / 70) * 0.35;
          if (y >= top && (y % 5 === 0 || (x + (((y / 5) | 0) % 2) * 3) % 6 === 0)) v -= 0.12;
          if (y < top && y % 3 === 0) v -= 0.12;
          if (s < -0.75) v += 0.25;
          p.ramp(x, y, ramp, v, 0.6);
        }
      }
      if (spire) for (let i = 1; i < 6; i++) p.px(cx, top - spire - i, ramp[2]);
      for (let wy = top + 11; wy < 215; wy += 17) if (hash(cx, wy) > 0.35) {
        for (let i = 0; i < 5; i++) p.px(cx + ((hash(wy, cx) * 3) | 0) - 1, wy + i, i ? "#e0a24a" : "#8a5524");
      }
    };
    for (const [dx, s] of [[0, 1], [330, 0.9], [-262, 0.86]]) {
      const o = (x) => Math.round(404 + dx + (x - 404) * s), y = (v) => Math.round(214 - (214 - v) * s);
      tower(o(362), 18, y(160), 24); tower(o(446), 20, y(152), 30); tower(o(386), 22, y(134), 38); tower(o(424), 18, y(122), 40);
      tower(o(404), 26, y(98), 54); tower(o(470), 14, y(172), 22); tower(o(344), 14, y(178), 18);
      for (let x = o(336); x < o(480); x++) for (let yy = y(186) - (((x / 4) | 0) % 2) * 3; yy < 236; yy++) {
        p.ramp(x, yy, m2, 0.24 + hash((x / 6) | 0, (yy / 4) | 0) * 0.14 + clamp((yy - 178) / 60) * 0.4, 0.6);
      }
    }
    return p.canvas();
  }

  const arch = (x, cx, hw, r, spring) => {
    const dx = Math.abs(x - cx);
    return dx >= hw ? 1e4 : spring - Math.sqrt(Math.max(0, r * r - (dx + r - hw) ** 2));
  };
  const lamp = (x, y) => BRAZIERS.reduce((s, [bx, by]) => s + Math.exp(-Math.hypot(x - bx, (y - by) * 1.1) / 46), 0);

  // The broken gothic wall that frames the Wanderer
  function ruins() {
    const p = new Painter(W, H);
    const ARCHES = [[CX, 122, 168, 150], [CX - 220, 56, 84, 160], [CX + 220, 56, 84, 160]];
    const crown = (x) => 26 + fbm(x / 26, 5, 4) * 62 + Math.max(0, Math.abs(x - 372) - 190) * 0.22 - (Math.abs(x - CX) < 160 ? 40 : 0) - (hash((x / 7) | 0, 2) > 0.6 ? 7 : 0);
    for (let x = 0; x < W; x++) for (let y = Math.max(0, Math.floor(crown(x))); y < 240; y++) {
      const near = ARCHES.map(([cx, hw, r, sp]) => {
        const inner = arch(x, cx, hw, r, sp), outer = arch(x, cx, hw + 11, r + 11, sp);
        return y > inner ? 2 : y > outer ? 1 : 0;
      });
      const zone = Math.max(...near);
      if (zone === 2) continue;
      const bh = 11, row = Math.floor(y / bh), bw = 22, off = (row % 2) * 11 + Math.floor(hash(row, 4) * 4);
      const col = Math.floor((x + off) / bw), u = (x + off) % bw, v0 = y % bh;
      let v = 0.27 + hash(col, row) * 0.13 + (fbm(x / 7, y / 7, 3) - 0.5) * 0.3 + lamp(x, y) * 0.34 - (y < 90 ? (90 - y) * 0.0012 : 0);
      if (zone === 1) { // carved trim around each opening
        const a = near.indexOf(1), [cx, hw, r, sp] = ARCHES[a], inner = arch(x, cx, hw, r, sp);
        const seg = Math.floor(Math.atan2(y - sp, x - cx) * 14);
        v = 0.42 + lamp(x, y) * 0.3 + (hash(seg, a) - 0.5) * 0.14 + (fbm(x / 5, y / 5, 2) - 0.5) * 0.2;
        const dx = Math.abs(x - cx);
        const e = y > sp ? dx - hw : Math.hypot(dx + r - hw, y - sp) - r;
        if (e < 1.4) v += 0.24; else if (e > 4 && e < 5.4) v -= 0.3; else if (e > 9.6) v -= 0.22;
        if (inner < 1e4 && y - inner < 1) v += 0.1;
      } else {
        if (u < 1 || v0 < 1) v -= 0.22; else if (u < 2 || v0 < 2) v += 0.09; else if (u > bw - 2 || v0 > bh - 2) v -= 0.07;
        if (y - crown(x) < 2) v += 0.22;
        const crack = Math.abs(fbm(x / 22 + 9, y / 30, 3) - 0.5);
        if (crack < 0.008) v -= 0.2;
      }
      p.ramp(x, y, R.stone, v, 0.6);
    }

    // half columns between the arches
    for (const cx of [CX - 146, CX + 146, CX - 296, CX + 296]) {
      const top = 78 + hash(cx, 1) * 18;
      for (let y = Math.floor(top); y < 242; y++) {
        const cap = y - top < 16, foot = y > 222;
        const hw = cap ? 15 - Math.floor((y - top) / 5) : foot ? 13 + Math.floor((y - 222) / 6) : 10;
        for (let x = cx - hw; x < cx + hw; x++) {
          const s = (x - cx + 0.5) / hw, flute = cap || foot ? 0 : Math.cos(s * 11) * 0.09;
          let v = 0.5 - Math.abs(s + 0.25) * 0.36 + flute + lamp(x, y) * 0.3 + (fbm(x / 6, y / 9, 3) - 0.5) * 0.2;
          if (!cap && !foot && y % 34 < 1) v -= 0.3;
          if ((cap && (y - Math.floor(top)) % 5 === 0) || (foot && (y - 222) % 6 === 0)) v += 0.2;
          p.ramp(x, y, R.stone, v, 0.6);
        }
      }
      for (let x = cx - 11; x < cx + 11; x++) { p.ramp(x, Math.floor(top) + 17, R.gold, 0.62 - Math.abs(x - cx + 4) / 26); p.ramp(x, Math.floor(top) + 18, R.gold, 0.25); }
    }

    // banners with the crescent of the order
    const violet = SW.cloaks.violet;
    for (const cx of [CX - 146, CX + 146]) {
      const q = (pts) => pts.map(([x, y, s]) => [cx + x, y, s]);
      p.shape(q([[-13, 112, 1], [-12, 150], [-13, 186, 1], [0, 202, 1], [13, 186, 1], [12, 150], [13, 112, 1]]), {
        ramp: violet, base: 0.5, bevel: 3, gain: 0.3, grad: [0.05, -0.05], edge: 0,
        folds: [[q([[-6, 114], [-7, 190]]), 3, -0.2], [q([[5, 114], [6, 190]]), 3, -0.24], [q([[0, 114], [-1, 196]]), 2.5, 0.16]] });
      p.line(q([[-12, 112, 1], [-11, 150], [-12, 185, 1], [0, 200, 1], [11, 185, 1], [11, 150], [12, 112, 1]]), R.gold[3]);
      p.shape(q([[-16, 109, 1], [-16, 113, 1], [16, 113, 1], [16, 109, 1]]), { ramp: R.gold, base: 0.5, bevel: 2, gain: 0.5 });
      p.shape(q([[4, 135, 1], [-5, 139], [-7, 148], [-3, 157], [5, 160, 1], [0, 155], [-1, 147], [1, 140]]), { ramp: R.gold, base: 0.55, bevel: 2, gain: 0.5 });
      p.shape(q([[3, 143, 1], [1, 148, 1], [3, 153, 1], [6, 148, 1]]), { ramp: R.gold, base: 0.7, bevel: 2, gain: 0.4 });
      p.line(q([[0, 170, 1], [-3, 175, 1], [0, 180, 1], [3, 175, 1], [0, 170, 1]]), R.gold[3]);
    }
    return p.canvas();
  }

  function floor() {
    const p = new Painter(W, H), HZ = 226, V = 148;
    const rowEdge = [HZ, 230, 236, 244, 254, 267, 284];
    each(p, HZ, H, (x, y) => {
      const depth = (y - V) / (H - V), wx = (x - CX) / depth;
      let r = 0;
      while (y >= rowEdge[r + 1]) r++;
      const sx = wx + (r % 2) * 22 + 2000, col = Math.floor(sx / 44), u = (sx % 44) * depth, lamps = lamp(x, y * 0.94);
      let v = 0.24 + hash(col, r + 60) * 0.13 + (fbm(wx / 9, y / 4, 3) - 0.5) * 0.28 + lamps * 0.34 + Math.exp(-Math.abs(x - CX) / 90) * 0.1;
      if (u < 1 || y === rowEdge[r]) v -= 0.24; else if (u < 2.2 || y === rowEdge[r] + 1) v += 0.1;
      if (y < HZ + 2) v -= 0.12;
      p.ramp(x, y, R.stone, v, 0.6);
    });
    // round dais with a gold inlay
    const disc = (cy, rx, ry, thick) => {
      for (let y = Math.floor(cy - ry); y < cy + ry + thick; y++) for (let x = CX - rx; x < CX + rx; x++) {
        const dx = (x + 0.5 - CX) / rx, top = (dx * dx + ((y + 0.5 - cy) / ry) ** 2);
        const front = cy + ry * Math.sqrt(1 - dx * dx);
        if (top <= 1) {
          const a = Math.atan2((y - cy) / ry, dx), ring = Math.sqrt(top);
          let v = 0.36 + (fbm(x / 8, y / 4, 3) - 0.5) * 0.26 + hash(Math.floor((a + 4) * 3.2), Math.floor(ring * 3)) * 0.1 + lamp(x, y) * 0.22;
          if (Math.abs(ring * 3 - Math.round(ring * 3)) < 0.035) v -= 0.2;
          if (ring > 0.965) v += 0.22;
          if (ring > 0.86 && ring < 0.915) p.ramp(x, y, R.gold, 0.4 + (fbm(x / 6, y / 3, 2) - 0.5) * 0.5 - dx * 0.12, 0.6);
          else p.ramp(x, y, R.stone, v, 0.6);
        } else if (y >= cy && y < front + thick && y > front - 1) {
          p.ramp(x, y, R.stone, 0.26 - Math.abs(dx) * 0.1 + (hash(Math.floor((dx + 1) * 9), thick) - 0.5) * 0.08 - ((dx + 1) * 9 % 1 < 0.06 ? 0.2 : 0), 0.6);
        }
      }
    };
    disc(256, 132, 15, 5);
    disc(252, 108, 12, 4);

    // braziers
    for (const [bx, by] of BRAZIERS) {
      const q = (pts) => pts.map(([x, y, s]) => [bx + x, by + y, s]);
      p.shape(q([[-2, 6, 1], [-3, 34, 1], [3, 34, 1], [2, 6, 1]]), { ramp: R.steel, base: 0.34, bevel: 2 });
      for (const s of [-1, 1]) p.shape(q([[0, 26, 1], [6 * s, 34], [11 * s, 41, 1], [8 * s, 41, 1], [2 * s, 34]]), { ramp: R.steel, base: 0.36, bevel: 2 });
      p.shape(q([[-13, -4, 1], [-10, 4], [-4, 9], [4, 9], [10, 4], [13, -4, 1]]), { ramp: R.steel, base: 0.42, bevel: 5, gain: 0.6 });
      p.shape(q([[-14, -6, 1], [-14, -3, 1], [14, -3, 1], [14, -6, 1]]), { ramp: R.gold, base: 0.5, bevel: 2, gain: 0.5 });
      p.shape(q([[-3, 13], [0, 16], [3, 13], [0, 10]]), { ramp: R.gold, base: 0.5, bevel: 2 });
    }
    for (const [x, y] of CANDLES) {
      const h = 6 + ((x * 7) % 6);
      for (let i = 0; i < h; i++) for (let k = -1; k < 2; k++) p.ramp(x + k, y - i, ["#3b2a26", "#7a5b45", "#c9a77a", "#f3deb0"], 0.35 + i / h / 2 - k * 0.15);
      for (let k = -4; k < 5; k++) p.ramp(x + k, y + 1, R.gold, 0.4 - k * 0.04);
    }
    return p.canvas();
  }

  // Near-black rubble, thorns and grass that frame the bottom corners
  function front() {
    const p = new Painter(W, H), dark = ["#030307", "#07070f", "#0e0e1b", "#191a2c"], r = rng(11);
    for (let x = 0; x < W; x++) {
      const edge = Math.abs(x - CX), top = H - 3 - Math.max(0, edge - 120) * 0.075 - fbm(x / 18, 3, 3) * 12 * clamp((edge - 90) / 90);
      for (let y = Math.floor(top); y < H; y++) p.ramp(x, y, dark, 0.3 + (y - top < 2 ? 0.45 : 0) + (fbm(x / 6, y / 6, 2) - 0.5) * 0.4);
      if (edge > 120 && r() > 0.45) {
        const h = 4 + r() * 13, lean = (r() - 0.5) * 7;
        p.line([[x, top + 2], [x + lean * 0.4, top - h * 0.6], [x + lean, top - h]], dark[r() > 0.6 ? 2 : 1]);
      }
    }
    return p.canvas();
  }

  function fog(seed) {
    const w = 512, p = new Painter(w, 80);
    each(p, 0, 80, (x, y) => {
      const n = fbm(x / 64 + seed * 8, y / 20 + seed * 5, 4, 8), a = clamp((n - 0.42) * 2.6) * Math.sin((y / 80) * Math.PI);
      const step = Math.floor(a * 6 + SW.paint.bayer(x, y) * 0.8) / 6;
      if (step > 0) p.px(x, y, "#7a63c0", step * 0.5);
    });
    return p.canvas();
  }

  function flame(i, n, ramp, w = 26, h = 38) {
    const p = new Painter(w, h), ph = (i / n) * Math.PI * 2;
    each(p, 0, h, (x, y) => {
      const k = 1 - y / h, u = (x + 0.5 - w / 2 - Math.sin(ph + k * 5) * 3 * k) / (w / 2);
      const swirl = noise(x / 5, y / 7 + (i / n) * 8, 0) * (1 - i / n) + noise(x / 5, y / 7 + (i / n) * 8 - 8, 0) * (i / n);
      const v = 1.3 - Math.abs(u) * (0.95 + k * 1.7) - k * 0.72 - Math.max(0, 0.12 - k) * 3 * Math.abs(u) + (swirl - 0.5) * 0.9;
      if (v > 0.28) p.ramp(x, y, ramp, (v - 0.28) * 1.15, 0.5);
    });
    return p.canvas();
  }

  // Soft round light, stepped so it still reads as pixel art
  function glow(r, steps = 48) {
    const p = new Painter(r * 2, r * 2);
    each(p, 0, r * 2, (x, y) => {
      const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r;
      if (d < 1) p.px(x, y, "#ffffff", clamp(Math.floor((1 - d) ** 2 * steps + 0.5) / steps));
    });
    return p.canvas();
  }

  function runes() {
    const w = 240, h = 34, p = new Painter(w, h), r = rng(5);
    const ring = (k, step = 0.004) => { for (let a = 0; a < 6.283; a += step) p.px(w / 2 + Math.cos(a) * k * 100, h / 2 + Math.sin(a) * k * 11.6, "#ffffff"); };
    ring(0.98); ring(0.7); ring(0.66);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.283, x = w / 2 + Math.cos(a) * 82, y = h / 2 + Math.sin(a) * 9.6;
      for (let k = 0; k < 7; k++) p.px(x + r() * 6 - 3, y + r() * 3 - 1.5, "#ffffff");
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283, b = ((i + 2) / 6) * 6.283;
      p.line([[w / 2 + Math.cos(a) * 66, h / 2 + Math.sin(a) * 7.6, 1], [w / 2 + Math.cos(b) * 66, h / 2 + Math.sin(b) * 7.6, 1]], "#ffffff", { alpha: 0.7 });
    }
    return p.canvas();
  }

  function vignette() {
    const p = new Painter(W / 2, H / 2);
    each(p, 0, H / 2, (x, y) => {
      const a = clamp((Math.max(0, 40 - y) / 40) * 0.45);
      const s = Math.floor(a * 16 + SW.paint.bayer(x, y)) / 16;
      if (s > 0) p.px(x, y, "#04030a", s);
    });
    return p.canvas();
  }

  return { W, H, CX, GROUND, MOON, BRAZIERS, CANDLES, sky, far, ruins, floor, front, fog, flame, glow, runes, vignette };
})();
