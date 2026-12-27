/* Paints a posed body as pixel art, fresh for every animation frame. The cloak is real cloth. */
SW.actors = (() => {
  const { Painter, clamp, hash, noise, rgb } = SW.paint, Q = SW.poses;
  const W = 190, H = 150, OX = 90, OY = 122; // canvas, and where the feet stand on it
  const C = {
    wool: ["#0a0810", "#15111c", "#231d2c", "#342c3d", "#483f50", "#625868", "#81778a"], // an old cloak, patched and faded
    plum: ["#08050e", "#120b1d", "#1e1330", "#2c1d45", "#3d2b5c"],
    linen: ["#0f0c12", "#1f1a20", "#352d32", "#4e4446", "#6c605d", "#8f8178"],
    hide: ["#0d0808", "#1e1311", "#35221b", "#523628", "#74503a", "#987052"],
    iron: ["#0b0c13", "#1b1e2a", "#323746", "#525a6c", "#7d8798", "#adb6c2", "#e4eaee"],
    skin: ["#2a1c30", "#57404f", "#927280", "#caa9a4", "#ecd6c6"],
    hair: ["#07050c", "#120d1b", "#211a30", "#362b4b"],
    rust: ["#0a0708", "#1a1112", "#31201c", "#4c3228", "#6b4a3a", "#8d6a55", "#b59a80"],
    plate: ["#08090f", "#141722", "#252a38", "#3b4252", "#59616f", "#7f8790", "#b0b5b5"],
    rot: ["#0b0a0f", "#1b181e", "#322d31", "#4e4847", "#706960", "#968e7e"],
    flesh: ["#0c070d", "#1d111b", "#35202c", "#52333d", "#734c50", "#97706a", "#bd9d8c"],
    bone: SW.ramps.bone,
  };
  // The king's guard wear the same iron, blackened and trimmed in cold gold; the Mother is bled white
  const DYES = {
    sentinel: { plate: ["#07070c", "#11121c", "#1c1e2c", "#2c2f40", "#474a58", "#8a7440", "#d8b968"], plum: ["#05070d", "#0b1220", "#132036", "#1d3150", "#2c4a70"] },
    warden: { plate: ["#0a0806", "#1a140d", "#2e2416", "#4a3a20", "#6e5a30", "#9a8248", "#d8c280"], plum: ["#08050a", "#140a14", "#241020", "#38182c", "#54243c"], rot: ["#0b0a0f", "#1b181e", "#322d31", "#4e4847", "#706960", "#968e7e"] },
    alpha: { flesh: ["#0e0c14", "#211d2a", "#3d3746", "#605867", "#878090", "#b0aab6", "#dcd8e0"] },
  };
  // How much canvas a body needs
  const FRAME = { warden: { W: 300, H: 230, OX: 140, OY: 196 }, alpha: { W: 250, H: 160, OX: 122, OY: 132 } }, SMALL = { W, H, OX, OY };
  const frame = (kind) => FRAME[kind] || SMALL;
  const HERO = { torso: 21, neck: 13, jut: 0, thigh: 17, shin: 15, arm: 12, fore: 11, blade: 36 };
  const SOLDIER = { torso: 25, neck: 10, jut: 4, thigh: 18, shin: 16, arm: 14, fore: 13, blade: 52 };
  const DYE = C;
  const at = ([x, y], a) => { const c = Math.cos(a), s = Math.sin(a); return (u, v, k) => (k ? [x + u * c - v * s, y + u * s + v * c, 1] : [x + u * c - v * s, y + u * s + v * c]); };

  // The Painter works in canvas pixels; a brush draws in body space
  function brush(p, face, k = 1, { OX, OY } = SMALL) {
    const light = [-0.5 * face, -0.86], o = (s) => ({ dither: 0, light, bevel: 3, gain: 0.5, edge: 0.14, ...s }), mv = (pts) => pts.map(([x, y, c]) => [x * k + OX, y * k + OY, c]), dots = Math.ceil(k);
    const b = {
      p,
      shape(pts, s) { p.shape(mv(pts), { ...o(s), folds: s.folds?.map(([f, w, v]) => [mv(f), w * k, v]) }); return b; },
      limb(a, c, ra, rc, s) {
        const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, x = (c[0] - a[0]) / l, y = (c[1] - a[1]) / l;
        return b.shape([[a[0] - y * ra, a[1] + x * ra], [c[0] - y * rc, c[1] + x * rc], [c[0] + x * rc * 0.9, c[1] + y * rc * 0.9], [c[0] + y * rc, c[1] - x * rc], [a[0] + y * ra, a[1] - x * ra], [a[0] - x * ra * 0.9, a[1] - y * ra * 0.9]], s);
      },
      line(pts, hex, s) { p.line(mv(pts), hex, dots > 1 ? { width: dots, ...s } : s); return b; },
      dot(x, y, hex, a) { for (let i = 0; i < dots; i++) for (let q = 0; q < dots; q++) p.px(Math.floor(x * k + OX) + i, Math.floor(y * k + OY) + q, hex, a); return b; },
    };
    return b;
  }

  /* ---- cloth: a small net of points that hangs, drags and swings ---- */
  class Cloth {
    constructor(cols, rows, len, wide) { Object.assign(this, { cols, rows, len, wide, pts: null }); }
    // pins: world points along the top edge
    step(pins, dt, wind, face, floor) {
      const { cols, rows, len, wide } = this;
      if (!this.pts || Math.hypot(this.pts[0][0] - pins[0][0], this.pts[0][1] - pins[0][1]) > 60) {
        this.pts = [];
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = pins[c][0] - face * r * c * 0.7, y = pins[c][1] + r * len; this.pts.push([x, y, x, y]); }
      }
      const P = this.pts, i = (r, c) => r * cols + c;
      for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) {
        const q = P[i(r, c)], vx = (q[0] - q[2]) * 0.93, vy = (q[1] - q[3]) * 0.93;
        q[2] = q[0]; q[3] = q[1];
        q[0] += vx + wind(r, c) * dt * dt;
        q[1] += vy + 560 * dt * dt;
      }
      const pull = (a, b, l, wa, wb) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.01, k = (d - l) / d; a[0] += dx * k * wa; a[1] += dy * k * wa; b[0] -= dx * k * wb; b[1] -= dy * k * wb; };
      for (let n = 0; n < 4; n++) {
        for (let c = 0; c < cols; c++) { P[c][0] = pins[c][0]; P[c][1] = pins[c][1]; }
        for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) {
          pull(P[i(r - 1, c)], P[i(r, c)], len, r === 1 ? 0 : 0.5, r === 1 ? 1 : 0.5);
          if (c) { const a = P[i(r, c - 1)], b = P[i(r, c)], want = wide[0] + ((wide[1] - wide[0]) * r) / (rows - 1), k = (want - (a[0] - b[0]) * face) * 0.16 * face; a[0] += k; b[0] -= k; } // columns fan out behind
        }
        for (const q of P) if (q[1] > floor - 1) { q[1] = floor - 1; q[0] = q[2] + (q[0] - q[2]) * 0.5; }
      }
    }
    // Each column is its own strip, so folds overlap like real cloth
    draw(b, wx, wy, face, ramp, hem, base = 0.42, k = 1) {
      const { cols, rows } = this, L = (r, c) => { const q = this.pts[r * cols + c]; return [((q[0] - wx) * face) / k, (q[1] - wy) / k]; };
      for (let c = 0; c < cols - 1; c++) {
        const A = [], B = [];
        for (let r = 0; r < rows; r++) { const a = L(r, c), d = L(r, c + 1), nx = Math.sign(a[0] - d[0]) || 1; A.push([a[0] + nx * 1.1, a[1]]); B.push([d[0] - nx * 0.6, d[1]]); }
        const la = A[rows - 1], lb = B[rows - 1], rag = (k, n) => { const x = la[0] + (lb[0] - la[0]) * k, y = la[1] + (lb[1] - la[1]) * k; return [x, y + (hash(c * 7 + n, hem) - 0.6) * 9, 1]; };
        b.shape([...A, rag(0.18, 1), rag(0.4, 2), rag(0.6, 3), rag(0.85, 4), ...B.reverse()], { ramp, base: base + (c % 2 ? -0.09 : 0.05), bevel: 3.2, gain: 0.55, edge: 0.1, grad: [0.06, -0.12] });
      }
    }
  }

  /* ---- blades ---- */
  function sword(b, j, d, look) {
    const T = at(j.near.hand, j.sword), L = d.blade, iron = { ramp: C.iron, base: 0.6, bevel: 2, gain: 0.55, edge: 0.05 };
    b.limb(T(-7, 0), T(0, 0), 1.3, 1.3, { ramp: C.hide, base: 0.5 });
    b.shape([T(5, -2, 1), T(L * 0.5, -2.1), T(L - 5, -1.6), T(L, 0.4, 1), T(L - 8, 2), T(20, 2), T(18, 1.1, 1), T(16.5, 2.1, 1), T(5, 2, 1)], iron); // one notch in the edge
    b.line([T(6, 0), T(L - 7, 0)], C.iron[2]).line([T(9, -1.8), T(L - 2, -0.6)], C.iron[6]);
    if (look.power) for (let i = 0; i < 6; i++) { const q = T(8 + i * 4.6, (i % 2) - 0.5); b.dot(q[0], q[1], look.power > 1 ? "#ffffff" : "#b070ff", 0.9); }
    b.limb(T(4, -4.6), T(4, 4.6), 1.1, 1.1, { ramp: C.iron, base: 0.46 });
    b.dot(...T(-8, 0), C.iron[4]);
  }
  function cleaver(b, j, d, look) {
    const T = at(j.near.hand, j.sword), L = d.blade;
    b.limb(T(-14, 0), T(5, 0), 1.5, 1.5, { ramp: C.hide, base: 0.42 });
    b.shape([T(6, -3, 1), T(18, -4.2), T(L - 12, -4.8), T(L, -3, 1), T(L - 5, 4.6, 1), T(L - 16, 5), T(34, 4.4), T(32, 1.6, 1), T(28, 4.6, 1), T(16, 3.8), T(6, 3, 1)], { ramp: C.rust, base: 0.5, bevel: 3, gain: 0.6, grain: 0.16 });
    b.line([T(9, -3), T(L - 3, -3)], look.hot ? "#ffffff" : C.iron[5]).line([T(12, 0), T(L - 14, 0)], C.rust[1]);
    b.limb(T(6, -6), T(6, 6), 1.6, 1.6, { ramp: C.plate, base: 0.45 });
  }

  // The path of the blade over the last moments, as a bright crescent that thins toward its start
  function trail(b, joints, d, colors) {
    const n = joints.length - 1, seen = new Set();
    for (let i = 0; i < n; i++) {
      const a = joints[i], c = joints[i + 1], steps = Math.ceil(Math.hypot(a.tip[0] - c.tip[0], a.tip[1] - c.tip[1]) * 1.2);
      for (let s = 0; s < steps; s++) {
        const u = s / steps, k = (i + u) / n, hx = a.near.hand[0] + (c.near.hand[0] - a.near.hand[0]) * u, hy = a.near.hand[1] + (c.near.hand[1] - a.near.hand[1]) * u;
        const tx = a.tip[0] + (c.tip[0] - a.tip[0]) * u - hx, ty = a.tip[1] + (c.tip[1] - a.tip[1]) * u - hy, wide = 0.5 * (1 - k) ** 1.3;
        for (let e = 1.03 - wide; e <= 1.03; e += 0.6 / d.blade) {
          const x = Math.round(hx + tx * e), y = Math.round(hy + ty * e), id = y * 512 + x, v = (e - 1.03 + wide) / wide;
          if (seen.has(id)) continue;
          seen.add(id);
          const g = v * (1 - k * 0.8);
          if (g < 0.16) { if ((x + y) & 1) b.dot(x, y, colors[0], 0.5); } else b.dot(x, y, colors[g > 0.62 ? 2 : g > 0.34 ? 1 : 0], g > 0.62 ? 0.95 : 0.4 + g * 0.6);
        }
      }
    }
  }

  /* ---- the Wanderer, level 1: a borrowed cloak, a plain tunic, wrapped boots, a notched sword ---- */
  function wrapLeg(b, l, far) {
    const s = (ramp, base) => ({ ramp, base: base - (far ? 0.16 : 0), bevel: 3 });
    b.limb(l.hip, l.knee, 4.6, 3.6, s(C.linen, 0.36)).limb(l.knee, l.ankle, 3.6, 2.8, s(C.hide, 0.44));
    const u = [(l.ankle[0] - l.knee[0]) / 15, (l.ankle[1] - l.knee[1]) / 15]; // cloth wound round the shin
    for (const k of [5, 8.5, 12]) b.line([[l.knee[0] + u[0] * k + u[1] * 3, l.knee[1] + u[1] * k - u[0] * 3], [l.knee[0] + u[0] * (k + 1.4) - u[1] * 3, l.knee[1] + u[1] * (k + 1.4) + u[0] * 3]], C.linen[far ? 2 : 4], { inside: true });
    const F = at(l.ankle, l.a);
    b.shape([F(-3.4, -2), F(2.6, -2), F(8.6, 2.4), F(9, 5, 1), F(-3.6, 5, 1)], s(C.hide, 0.4)).line([F(-3.4, 4.6), F(8.6, 4.6)], C.hide[0]);
  }
  function sleeve(b, a, far) {
    const k = far ? 0.16 : 0;
    b.limb(a.sh, a.elbow, 3.9, 3, { ramp: C.linen, base: 0.48 - k }).limb(a.elbow, a.hand, 2.8, 2.2, { ramp: C.hide, base: 0.5 - k });
    b.limb(a.hand, [a.hand[0] + 0.6, a.hand[1] + 0.6], 2.3, 2.1, { ramp: C.hide, base: 0.36 - k });
  }
  function head(b, j, look, blink) {
    const T = at(j.head, j.tilt);
    b.shape([T(-11, 8), T(-12.5, -2), T(-8, -12), T(-1, -17), T(6, -13), T(12, -6), T(12.5, 3), T(9, 11), T(-2, 13)], { ramp: C.wool, base: 0.2 }); // inside of the hood
    b.shape([T(0, -6), T(6, -8), T(11, -4), T(11, 5), T(8, 9), T(3, 9), T(0, 4)], { ramp: C.skin, base: 0.52, bevel: 4, gain: 0.35, grad: [-0.3, 0.42] });
    b.shape([T(-1, -10), T(8, -11), T(12, -4), T(11.4, 0, 1), T(9.4, -1.6, 1), T(8.4, 1.4, 1), T(6.6, -1.8, 1), T(4.6, 2, 1), T(3.2, -1, 1), T(1.6, 5, 1), T(-2, 5)], { ramp: C.hair, base: 0.5, bevel: 2.5, gain: 0.6 });
    if (!blink) for (const x of [4.6, 9.2]) { b.dot(...T(x, 2), "#8b3cf0").dot(...T(x + 0.9, 2), "#d9a8ff").dot(...T(x, 3), "#5a23b0"); }
    b.shape([T(1.6, -8, 1), T(-0.6, 0), T(1.4, 9, 1), T(-3, 13), T(-11, 9), T(-13, -1), T(-9, -12), T(-3.4, -18), T(3, -15.5), T(10, -10.4), T(13.4, -5, 1), T(8, -8.6)], { ramp: C.wool, base: 0.47, bevel: 6, gain: 0.55, folds: [[[T(-5, -15), T(-8, -4), T(-6, 9)], 1.7, -0.2], [[T(1, -14), T(-3, -6), T(-2, 6)], 1.4, 0.13]] });
    b.line([T(-9.6, -5), T(-7.4, -3)], C.linen[4], { inside: true }).line([T(-9, -2.6), T(-7, -4.8)], C.linen[4], { inside: true }); // a mended tear
    b.shape([T(-10, 7), T(-3, 8.6), T(4, 7), T(11, 5.4), T(12.4, 9), T(8, 14), T(-1, 17), T(-11, 14)], { ramp: C.wool, base: 0.36, bevel: 4, folds: [[[T(-8, 10), T(2, 12), T(11, 8)], 1.2, -0.24]] }); // scarf
  }
  // Mid-roll: knees to chest, the cloak wound around, its hem whipping behind
  function drawRoll(b, rot, t) {
    const R = at([0, -17], rot), f = Math.sin(t * 40) * 3, L = { ramp: C.linen, base: 0.4 }, H = { ramp: C.hide, base: 0.5 }, bind = C.rust[5];
    b.shape([[-2, -33], [-17, -33 + f], [-34, -27 + f, 1], [-25, -24, 1], [-39, -16 - f, 1], [-26, -14, 1], [-31, -6 - f, 1], [-14, -4], [0, -8]], { ramp: C.wool, base: 0.32, bevel: 5, folds: [[[[-8, -28], [-28, -25 + f]], 1.4, -0.2], [[[-10, -16], [-32, -15 - f]], 1.4, -0.2]] });
    b.limb(R(-10, 3), R(9, 5), 6, 5.4, L).limb(R(9, 6), R(-6, 13), 4.6, 3.6, L); // thigh, shin
    b.line([R(4, 5), R(2, 12)], bind, { inside: true }).line([R(0, 7), R(-2, 14)], bind, { inside: true });
    b.shape([R(-4, 9), R(-6, 16), R(-13, 17), R(-15, 12), R(-11, 8)], { ...H, bevel: 3 }); // boot
    b.shape([R(-15, 6), R(-17, -4), R(-11, -14), R(0, -18), R(10, -14), R(17, -5), R(16, 5), R(11, 11), R(8, 4), R(3, -3), R(-6, -2), R(-10, 5)], { ramp: C.wool, base: 0.44, bevel: 7, gain: 0.6, folds: [[[R(-13, 1), R(-8, -9), R(2, -13)], 1.3, -0.24], [[R(-6, -4), R(1, -8), R(8, -6)], 1.3, -0.22], [[R(8, -13), R(9, -5), R(7, 2)], 1.3, -0.28]] }); // back and hood
    b.shape([R(10, 0), R(14, 3), R(11, 9), R(7, 5)], { ramp: C.hair, base: 0.2, bevel: 2 }); // the dark of the hood
    b.limb(R(4, -2), R(9, 10), 3.2, 2.6, { ramp: C.linen, base: 0.52 }).limb(R(9, 10), R(4, 13), 2.4, 2.2, { ...H, base: 0.6 }); // arm around the knees
  }
  function drawHero(b, j, o) {
    if (o.tuck) return drawRoll(b, o.rot, o.clock);
    o.cloth.draw(b, o.x, o.y, o.face, C.wool, 3, 0.36);
    const back = j.sword > 1.95 || j.sword < -3.4;
    sleeve(b, j.far, true);
    if (back && !o.over) sword(b, j, HERO, o);
    wrapLeg(b, j.farLeg, true);
    wrapLeg(b, j.nearLeg, false);
    const T = at(j.hip, j.lean), sway = clamp((j.nearLeg.knee[0] - j.hip[0]) * 0.35, -5, 6), sf = clamp((j.farLeg.knee[0] - j.hip[0]) * 0.35, -4, 7);
    b.shape([T(-7, -19), T(0, -22), T(8, -19), T(7.4, -8), T(6.6, 0), [j.hip[0] + 7 + sf, j.hip[1] + 11, 1], [j.hip[0] + 2 + sf * 0.4, j.hip[1] + 9, 1], [j.hip[0] + 0.5 + sway * 0.5, j.hip[1] + 13, 1], [j.hip[0] - 7 + sway, j.hip[1] + 11, 1], T(-6.6, 0)], { ramp: C.linen, base: 0.44, bevel: 5, folds: [[[T(3, -19), T(2, -3), [j.hip[0] + 2, j.hip[1] + 9]], 1.1, -0.26], [[T(-4, -14), T(-3, 0)], 1.2, -0.12]] });
    b.line([T(2, -17), T(5, -14)], C.hide[4], { inside: true }).line([T(5, -17), T(2, -14)], C.hide[4], { inside: true }); // laced collar
    b.limb(T(-6.6, -1), T(7, -1), 1.7, 1.7, { ramp: C.hide, base: 0.5, bevel: 2 }).dot(...T(4, -1), C.iron[5]).dot(...T(4, -2), C.iron[4]);
    b.shape([T(-6.6, 0), T(-1.6, 0.6), T(-1.8, 6), T(-6, 6)], { ramp: C.hide, base: 0.44, bevel: 2.4 }); // pouch
    // the short mantle over the shoulders
    const M = at(j.neck, j.lean);
    const near = j.near.elbow, drop = clamp((near[0] - j.near.sh[0]) * 0.4, -5, 6);
    if ((!back || o.over)) sword(b, j, HERO, o);
    sleeve(b, j.near, false);
    b.shape([M(-4, -2), M(5, -2), M(11, 4), M(10, 11, 1), M(6, 8, 1), M(3, 12, 1), M(-2 + drop, 13, 1), M(-6 + drop, 11, 1), M(-11 + drop, 14, 1), M(-12, 5)], { ramp: C.wool, base: 0.42, bevel: 5, folds: [[[M(-3, 1), M(-5 + drop, 11)], 1.3, -0.22], [[M(4, 1), M(5, 9)], 1.2, -0.2]] });
    head(b, j, o, o.blink);
  }

  /* ---- the Hollowed ---- */
  function drawHollowed(b, j, o) {
    const C = { ...DYE, ...DYES[o.kind] };
    const T = at(j.hip, j.lean), hot = o.broken, plate = (base, bev = 4) => ({ ramp: C.plate, base, bevel: bev, gain: 0.6, grain: 0.14 });
    o.cloth.draw(b, o.x, o.y, o.face, C.plum, 9, 0.34, o.size);
    const leg = (l, far) => {
      const k = far ? 0.16 : 0;
      b.limb(l.hip, l.knee, 5, 4, { ramp: C.rot, base: 0.34 - k }).limb(l.knee, l.ankle, 4.4, 3.2, plate(0.44 - k, 3)).limb([l.knee[0] - 1, l.knee[1]], [l.knee[0] + 2, l.knee[1]], 3.8, 3, plate(0.54 - k, 3));
      const F = at(l.ankle, l.a);
      b.shape([F(-4, -2), F(3, -3), F(8, 1), F(11, 5, 1), F(-4.4, 5, 1)], plate(0.4 - k, 3));
    };
    const arm = (a, far) => {
      const k = far ? 0.15 : 0;
      b.limb(a.sh, a.elbow, 4, 2.8, { ramp: C.rot, base: 0.4 - k }).limb(a.elbow, a.hand, 3.6, 2.6, far ? { ramp: C.rot, base: 0.36 } : plate(0.48, 3)).limb(a.hand, [a.hand[0] + 1, a.hand[1] + 1], 2.8, 2.6, { ramp: C.rot, base: 0.46 - k });
    };
    arm(j.far, true);
    leg(j.farLeg, true);
    leg(j.nearLeg, false);
    b.shape([T(-8, -22), T(0, -27), T(10, -22), T(9, -10), T(7, 1), T(-7, 1)], { ramp: C.rot, base: 0.34, bevel: 5 }); // what is left of him
    for (const y of [-6, -9.5, -13]) b.line([T(0, y), T(8, y - 1)], C.rot[4], { inside: true });
    // the corrupted core burns in the open ribs; armour covers it until it breaks
    const core = T(5, -13);
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, y) + noise(x + 9, y + o.clock * 6) * 2; const r = hot ? 6.6 : 3.4; if (d < r) b.dot(core[0] + x, core[1] + y, d < r * 0.4 ? "#ffffff" : d < r * 0.7 ? "#e2b0ff" : "#8b35f0"); }
    if (!hot) b.shape([T(-9, -22), T(-1, -27), T(9, -24), T(10.6, -17, 1), T(5, -15, 1), T(3, -11, 1), T(5.6, -7, 1), T(1, -3, 1), T(-8, -4)], { ...plate(0.46, 6), folds: [[[T(-6, -12), T(1, -13)], 1.1, -0.26], [[T(-7, -8), T(1, -7.5)], 1.1, -0.26], [[T(-1, -25), T(-3, -15)], 1, 0.2]] });
    else b.shape([T(-9, -22), T(-4, -25), T(-3, -17, 1), T(-6, -13, 1), T(-3, -8, 1), T(-8, -4)], plate(0.36, 3));
    const sk = clamp((j.nearLeg.knee[0] - j.hip[0]) * 0.4, -5, 6);
    b.shape([T(-7.6, -3), T(8, -3), [j.hip[0] + 8, j.hip[1] + 10, 1], [j.hip[0] + 3, j.hip[1] + 8, 1], [j.hip[0] + sk * 0.6, j.hip[1] + 16, 1], [j.hip[0] - 4 + sk, j.hip[1] + 10, 1], [j.hip[0] - 8 + sk, j.hip[1] + 14, 1]], { ramp: C.plum, base: 0.46, bevel: 4 });
    b.limb(T(-7, -2), T(8, -2), 1.8, 1.8, { ramp: C.hide, base: 0.42, bevel: 2 });
    cleaver(b, j, SOLDIER, o);
    arm(j.near, false);
    // shoulder plates, helmet split open over a skull
    const S = at(j.near.sh, j.lean + 0.1);
    b.shape([S(-7, 4), S(-8, -3), S(-1, -8), S(6, -4), S(7, 4, 1), S(2, 6), S(-4, 8, 1)], { ...plate(0.52, 5), folds: [[[S(-7, 0), S(6, 0)], 1, -0.3]] });
    b.shape([S(-4, -6, 1), S(-8, -13, 1), S(-1, -7, 1)], plate(0.56, 2));
    const K = at(j.head, j.tilt), eye = !o.asleep;
    b.shape([K(-5, 2), K(8, 0), K(8.6, 4), K(7, 9, 1), K(1, 10), K(-4, 7)], { ramp: C.bone, base: 0.46, bevel: 3 }); // the jaw hangs below the helm
    for (const x of [2, 4, 6]) b.line([K(x, 6), K(x, 8)], C.bone[1]);
    b.shape([K(-9, 7, 1), K(-10, -4), K(-6, -11), K(1, -14), K(7, -11), K(11, -5), K(12, 1, 1), K(10, 5, 1), K(4, 4.4, 1), K(2, 6, 1), K(-3, 9, 1)], { ...plate(0.4, 6), folds: [[[K(8, -12), K(2, -6), K(3, 4)], 1.2, 0.34], [[K(-8, 0), K(0, 1)], 1, -0.3], [[K(-4, -12), K(-2, -7), K(-5, -2)], 1, -0.5]] });
    b.shape([K(2.4, -3.4, 1), K(11.4, -2.4, 1), K(11.4, -0.2, 1), K(2.4, -0.6, 1)], { ramp: ["#030205"], base: 0.5 }); // eye slit
    b.line([K(4, 1.6), K(4.4, 3.6)], C.plate[0]).line([K(7, 1.6), K(7.2, 3.6)], C.plate[0]);
    if (eye) for (const x of [5, 9.4]) b.dot(...K(x, -2), "#ffffff").dot(...K(x - 1, -2), o.hot ? "#ffffff" : "#c070ff").dot(...K(x - 2, -2), "#6a22c8");
    b.shape([K(-5, -10, 1), K(-10, -15), K(-11, -24, 1), K(-6, -18), K(0, -13, 1)], { ramp: C.bone, base: 0.42, bevel: 2 }); // one horn left
    b.shape([K(3, -13, 1), K(5, -17, 1), K(6.6, -12, 1)], { ramp: C.bone, base: 0.36, bevel: 1.5 });
    if (o.kind === "warden") { // it wears a bell
      b.shape([K(-12, 9, 1), K(-10, -2), K(-8, -16), K(-3, -23), K(4, -23), K(9, -16), K(12, -2), K(15, 9, 1)], { ...plate(0.5, 9), folds: [[[K(-9, -8), K(11, -8)], 1.4, -0.3], [[K(-11, 4), K(14, 4)], 1.4, -0.34], [[K(-4, -20), K(-7, 0)], 1.6, 0.2]] });
      b.limb(K(-4, -25), K(4, -25), 2, 2, plate(0.5, 2)).shape([K(0, -4, 1), K(13, -3, 1), K(13, 0, 1), K(0, 0, 1)], { ramp: ["#030205"], base: 0.5 });
      if (eye) for (const x of [5, 10]) b.dot(...K(x, -2), "#ffffff").dot(...K(x - 1, -2), o.hot ? "#ffffff" : "#ffc46a");
    }
    if (o.kind === "sentinel") for (const [x, h] of [[-4, 9], [1, 13], [6, 9]]) b.shape([K(x - 2, -12, 1), K(x, -12 - h, 1), K(x + 2, -12, 1)], { ramp: C.plate, base: 0.72, bevel: 2 }); // a broken crown
    if (hot) for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const d = Math.hypot(x, y) + noise(x + 9, y + o.clock * 8); if (d < 3.2) b.dot(core[0] + x, core[1] + y, d < 2 ? "#ffffff" : "#e2b0ff"); }
  }

  /* ---- the Wretched ---- */
  function drawWretched(b, p, o) {
    const C = { ...DYE, ...DYES[o.kind] };
    const hip = [p.hx, p.hy], ch = [p.cx, p.cy], mid = [(p.hx + p.cx) / 2, (p.hy + p.cy) / 2 - p.arch], hd = [p.cx + p.nx, p.cy + p.ny], F = (base, bev = 4) => ({ ramp: C.flesh, base, bevel: bev, gain: 0.6 });
    const limb = (root, x, y, l1, l2, bend, far, hind) => {
      const k = far ? 0.17 : 0, an = [x - 2, y - 4], [e, a] = Q.ik(root, an, l1, l2, bend);
      b.limb(root, e, hind ? 5.4 : 4, 2.6, F(0.42 - k)).limb(e, a, 2.6, 1.8, F(0.46 - k, 2.4));
      b.shape([[a[0] - 2, a[1] - 1], [a[0] + 2, a[1] - 1.6], [a[0] + 6, a[1] + 3, 1], [a[0] - 2, a[1] + 4, 1]], F(0.42 - k, 2));
      for (const c of [2, 4.6, 7]) b.line([[a[0] + c, a[1] + 2], [a[0] + c + 2.4, a[1] + 4.4]], C.bone[far ? 3 : 5]);
    };
    limb([ch[0] + 2, ch[1] + 3], p.bx, p.by, 14, 14, 1, true);
    limb([hip[0] + 3, hip[1] + 2], p.gx, p.gy, 13, 14, -1, true, true);
    // tail stump, belly, spine of broken bone
    b.shape([[hip[0] - 4, hip[1] - 4], [hip[0] - 13, hip[1] + 1 + Math.sin(o.clock * 5) * 2], [hip[0] - 3, hip[1] + 3]], F(0.34, 2));
    b.shape([[hip[0] - 7, hip[1] - 1], [hip[0] - 3, hip[1] - 7], [mid[0], mid[1] - 5], [ch[0] - 1, ch[1] - 9], [ch[0] + 8, ch[1] - 5], [ch[0] + 9, ch[1] + 4], [ch[0] + 1, ch[1] + 9], [mid[0] + 1, mid[1] + 6], [hip[0] + 3, hip[1] + 6], [hip[0] - 5, hip[1] + 5]], { ...F(0.42, 6), folds: [0, 1, 2, 3].map((i) => [[[mid[0] + 3 + i * 3.4, mid[1] - 1 + i], [mid[0] + 1 + i * 3.4, mid[1] + 6 + i * 0.6]], 0.9, -0.3]) });
    const sp = (k) => (k < 0.5 ? [hip[0] + (mid[0] - hip[0]) * k * 2, hip[1] - 6 + (mid[1] + 1 - hip[1]) * k * 2] : [mid[0] + (ch[0] - mid[0]) * (k * 2 - 1), mid[1] - 5 + (ch[1] - 3 - mid[1]) * (k * 2 - 1)]);
    for (let i = 0; i < 7; i++) { const [x, y] = sp(0.08 + i * 0.14), l = 4 + (i % 3) * 2; b.shape([[x - 1.6, y + 1.4, 1], [x - 3.4, y - l, 1], [x + 1.6, y + 1.2, 1]], { ramp: C.bone, base: 0.5, bevel: 1.5 }); }
    limb([hip[0] - 1, hip[1] + 1], p.fx, p.fy, 13, 14, -1, false, true);
    // neck and head: a hound's skull with something human in the brow
    b.limb([ch[0] + 3, ch[1] - 3], [hd[0] - 4, hd[1] - 1], 6, 4.4, F(0.4));
    const K = at(hd, p.jaw * -0.22 + 0.12), J = at([hd[0] - 1, hd[1] + 2], p.jaw * 0.55 + 0.1);
    b.shape([J(-3, -1), J(8, 0), J(13, 1.6, 1), J(9, 3.6), J(-1, 4)], { ramp: C.bone, base: 0.36, bevel: 2 });
    b.shape([K(-7, 2), K(-6, -5), K(0, -8), K(6, -5), K(14, -2.6), K(15.4, 1, 1), K(8, 2.6), K(-1, 4)], { ramp: C.bone, base: 0.52, bevel: 4, gain: 0.55 });
    for (const x of [6, 8.6, 11.4, 13.6]) b.line([K(x, 1.6), K(x + 0.3, 4)], C.bone[5]).line([J(x - 0.6, 0.6), J(x - 0.6, -1.4)], C.bone[4]);
    b.shape([K(0.4, -4), K(4.4, -3.4), K(4, -0.4), K(0.6, -0.4)], { ramp: ["#050308"], base: 0.5 });
    b.dot(...K(2.2, -2), o.hot ? "#ffffff" : "#e08bff").dot(...K(3, -2), o.hot ? "#ffd8ff" : "#a43cf5");
    for (let i = 0; i < 6; i++) { const q = K(-7 - i * 0.5, -5 + i * 1.6), w = Math.sin(o.clock * 6 + i) * 1.4; b.line([q, [q[0] - 7 - (i % 3) * 2, q[1] + 2 + w]], C.hair[i % 2 ? 3 : 2]); } // matted hair
    limb([ch[0] + 1, ch[1] + 2], p.ax, p.ay, 14, 14, 1, false);
  }

  /* ---- the Mourner: a veil with nothing under it, carrying a cage of light ---- */
  function drawMourner(b, o) {
    const t = o.clock, s = o.state, up = s === "invoke" ? clamp(o.t / 0.5) * clamp((1.35 - o.t) / 0.3) : 0, hit = s === "hurt" ? 1 - clamp(o.t / 0.38) : 0, fall = s === "die" ? clamp(o.t / 0.9) : 0;
    const y0 = -13 - Math.sin(t * 1.7) * 3 + fall * 8, ln = clamp(o.vx * o.face * 0.05, -5, 5) - hit * 7, veil = { ramp: ["#07060d", "#12101e", "#201c33", "#332e4c", "#4e486b", "#77709a"], base: 0.42, bevel: 7, gain: 0.55 };
    const P = (x, y) => [x + ln * (-y / 60), y + y0], w = (i) => Math.sin(t * 3.1 + i * 1.7) * 2.6;
    // the train of the veil, torn into strips
    for (let i = -3; i <= 3; i++) { const x = i * 4.4, l = 7 + ((i * 5 + 21) % 7) * 1.5; b.shape([P(x - 3.4, -20), P(x + 3.4, -20), P(x + 2.4 - o.vx * o.face * 0.06 + w(i), -6 + l * 0.4), [...P(x - o.vx * o.face * 0.12 + w(i + 1), l), 1], P(x - 2.6 - o.vx * o.face * 0.06 + w(i), -6 + l * 0.3)], { ...veil, base: 0.3 + (i & 1) * 0.08, bevel: 3 }); }
    const arm = (sx, hx, hy, far) => { const S = P(sx, -46), H = P(hx, hy), E = [(S[0] + H[0]) / 2 - 2, (S[1] + H[1]) / 2 + 6 - up * 6]; b.limb(S, E, 4, 4.6, { ...veil, base: far ? 0.26 : 0.4, bevel: 3 }).limb(E, H, 4.6, 5.4, { ...veil, base: far ? 0.24 : 0.36, bevel: 3 }); for (const q of [-2, 0, 2]) b.line([H, [H[0] + 5 + (q ? 0 : 1), H[1] + 2 + q - up * 4]], C.bone[far ? 3 : 5]); return H; };
    arm(3, 13 + up * 3, -30 - up * 36, true);
    b.shape([P(-10, -20), P(-11, -38), P(-7, -50), P(0, -54), P(7, -50), P(11, -38), P(11, -20), P(6, -14), P(-6, -14)], { ...veil, folds: [-6, -1, 5].map((x, i) => [[P(x * 0.5, -50), P(x, -34), P(x * 1.3 + w(i) * 0.4, -16)], 1.5, i === 1 ? 0.16 : -0.24]) });
    b.shape([P(-9, -48), P(-10, -60), P(-5, -71), P(2, -74), P(9, -68), P(12, -58), P(9, -47), P(0, -43)], { ...veil, base: 0.46 });
    b.shape([P(1, -66), P(9, -64), P(10, -55), P(6, -48), P(1, -52)], { ramp: ["#020104", "#090512"], base: 0.4 });
    if (!fall) for (const x of [4, 8]) b.line([P(x, -60), P(x, -57)], up ? "#ffffff" : "#9fd8ff").line([P(x, -56), P(x, -50 + (x & 4))], up ? "#9fd8ff" : "#3a6a9c"); // it weeps light
    const H = arm(-4, 13 + up * 4, -26 - up * 40, false), sw = Math.sin(t * 2.2) * 2 * (1 - up), g = [H[0] + 5 + sw, H[1] + 13];
    b.line([[H[0] + 3, H[1] + 2], [g[0], g[1] - 7]], C.iron[3]);
    b.shape([[g[0] - 5, g[1] - 5, 1], [g[0], g[1] - 9, 1], [g[0] + 5, g[1] - 5, 1]], { ramp: C.iron, base: 0.4, bevel: 2 });
    const rr = 3.4 + up * 3.4; for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const d = Math.hypot(x, y) + noise(x + 9, y + t * 7) * 1.6; if (d < rr) b.dot(g[0] + x, g[1] + y + 1, d < rr * 0.45 ? "#ffffff" : d < rr * 0.75 ? "#a8e4ff" : "#3f86c8"); }
    for (const x of [-4, 0, 4]) b.line([[g[0] + x, g[1] - 5], [g[0] + x, g[1] + 6]], C.iron[1]);
    b.line([[g[0] - 5, g[1] + 6], [g[0] + 5, g[1] + 6]], C.iron[3]);
    return [g[0], g[1]];
  }

  /* ---- finishing: outline, light on the edges, hit flash, falling to ash ---- */
  function finish(p, o) {
    const W = p.w, H = p.h, d = p.data, src = d.slice(), on = (i) => src[i + 3] > 0, row = W * 4, face = o.face;
    const moon = rgb(o.rim || "#6f7fc4"), warm = o.warm ? rgb("#ffae5c") : null, side = o.warm ? Math.sign(o.warm) * face : 0, wk = Math.abs(o.warm || 0);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = (y * W + x) * 4;
      if (!on(i)) { if (src[i - 1] > 200 || src[i + 7] > 200 || src[i - row + 3] > 200 || src[i + row + 3] > 200) { d[i] = 5; d[i + 1] = 4; d[i + 2] = 10; d[i + 3] = 235; } continue; }
      if (src[i + 3] < 200) continue;
      const up = !on(i - row), bk = !on(i - 4 * face), k = up ? 0.42 : bk ? 0.34 : 0;
      if (k) for (let q = 0; q < 3; q++) d[i + q] += (moon[q] - d[i + q]) * k;
      if (warm && !on(i + side * 4)) for (let q = 0; q < 3; q++) d[i + q] += (warm[q] - d[i + q]) * wk * 0.72;
      else if (warm && !on(i + side * 8)) for (let q = 0; q < 3; q++) d[i + q] += (warm[q] - d[i + q]) * wk * 0.3;
    }
    if (o.flash) for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { d[i] += (255 - d[i]) * o.flash; d[i + 1] += (244 - d[i + 1]) * o.flash; d[i + 2] += (255 - d[i + 2]) * o.flash; }
    if (o.ash) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (!d[i + 3]) continue;
      const v = noise(x / 5, y / 5) * 0.7 + hash(x, y) * 0.2 + (y / H) * 0.25 - o.ash * 1.25;
      if (v < 0) d[i + 3] = 0; else if (v < 0.09) { d[i] = 214; d[i + 1] = 120; d[i + 2] = 255; } else { const g = 1 - o.ash * 0.6; d[i] *= g; d[i + 1] *= g; d[i + 2] *= g; }
    }
  }

  /* ---- the Void Spirit: a small hooded dark with a burning edge ---- */
  const SW_ = 72, SH = 88;
  function spirit(o) {
    const p = new Painter(SW_, SH), R = SW.spirits[o.skin || "violet"].ramp, cx = 36, cy = 38, t = o.t, k = o.power || 0, lx = o.lookX || 0, ly = o.lookY || 0;
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW_; x++) {
      const v = y - cy, u = x - cx + (o.lean || 0) * Math.abs(v) * (v > 0 ? 1 : 0.6), sway = Math.sin(t * 3 + v * 0.12) * Math.max(0, v) * 0.13;
      const n = noise(x / 5, y / 7 + t * 5) * 0.65 + noise(x / 2.6 + 40, y / 4 + t * 8) * 0.35;
      const hd = Math.hypot(u / 11, (v + 2) / 12), tail = v > 0 ? Math.abs(u - sway) / Math.max(0.6, 9 - v * 0.25) + Math.max(0, v - 26) * 0.1 : 9;
      const crown = v < 0 ? Math.hypot(u / (10 + n * 4), (v + 3) / (15 + n * 13 + k * 6)) : 9; // flames stream up from the hood
      const e = Math.min(hd, tail, crown) + (0.5 - n) * 0.5;
      if (e < 0.72 && hd < 1.02) p.px(x, y, e < 0.45 ? "#07030f" : "#0f0720");
      else if (e < 1.06 + k * 0.12) { const g = clamp((1.06 - e) * 1.9 + n * 0.42 - (v > 0 ? v * 0.012 : 0)); p.px(x, y, R[clamp(Math.floor(g * 7), 1, 6)], v > 20 ? 0.8 : 1); }
    }
    // narrow eyes, and a mouth only when it strikes
    if (!o.blink) for (const s of [-1, 1]) { const ex = cx + s * 4.4 + lx * 2.4, ey = cy - 1 + ly * 1.6; for (let i = -2; i <= 2; i++) { p.px(ex + i, ey - i * s * 0.45, "#ffffff"); p.px(ex + i, ey + 1 - i * s * 0.45, R[5]); } p.px(ex, ey + 1 + k, "#ffffff"); }
    if (o.fierce) for (let i = -4; i <= 4; i++) p.px(cx + i + lx * 2, cy + 6 + (i & 1), R[6]);
    for (let i = 0; i < 5; i++) { const a = t * (1.4 + k * 3) + (i * 6.283) / 5, x = cx + Math.cos(a) * (19 + k * 5), y = cy + 6 + Math.sin(a) * 6, near = Math.sin(a) > 0; if (!near && Math.abs(x - cx) < 9) continue; p.line([[x, y - 2], [x, y + 2]], R[near ? 5 : 3]).px(x + 1, y, R[near ? 6 : 4]); p.px(x - 1, y, R[2]); } // broken shards of its old shape
    return p;
  }

  const pins = (j, n, spread) => Array.from({ length: n }, (_, i) => { const k = i / (n - 1), M = at(j.neck, j.lean); return M(5 - k * spread, 3 + k * 2); });
  return { W, H, OX, OY, SW: SW_, SH, HERO, SOLDIER, Painter, Cloth, brush, trail, finish, spirit, pins, drawHero, drawHollowed, drawWretched, drawMourner, frame };
})();
