/* The people, Puff, and the shadow-born: Shade and Whisperer. All painted in the same body space as actors.js,
   feet at 0, facing right, at the size the game already uses. */
(() => {
  const A = SW.actors, { Painter, clamp, hash, noise } = SW.paint, { ik } = SW.poses, ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
  const DARK = ["#07040d", "#120b20", "#1d1430", "#291c42", "#3d2b60", "#5d4590", "#8a6cc0"], PIT = { ramp: ["#020105", "#07040c"], base: 0.4 };

  function hand(b, x, y, k, far) { // three long fingers, spread toward k
    for (const [u, v] of [[15, -5], [17, 0], [13, 5]]) b.line([[x, y + v * 0.3], [x + u * 0.55 * k, y + v], [x + u * k, y + v * 0.7 + 2]], DARK[far ? 4 : 6], { width: 2 });
  }
  // An arm with no bones to speak of: one tapering curve from s, past the elbow e, to h
  function bend(b, s, e, h, r0, r1, st) {
    const L = [], R = [], n = 9;
    for (let i = 0; i <= n; i++) { const k = i / n, u = 1 - k, x = u * u * s[0] + 2 * u * k * e[0] + k * k * h[0], y = u * u * s[1] + 2 * u * k * e[1] + k * k * h[1], dx = u * (e[0] - s[0]) + k * (h[0] - e[0]), dy = u * (e[1] - s[1]) + k * (h[1] - e[1]), d = Math.hypot(dx, dy) || 1, q = r0 + (r1 - r0) * Math.sqrt(k); L.push([x - (dy / d) * q, y + (dx / d) * q]); R.unshift([x + (dy / d) * q, y - (dx / d) * q]); }
    b.shape([...L, ...R], st);
  }
  // Where the curve has to aim to pass near a real elbow
  const past = (s, e, h) => [e[0] * 2 - (s[0] + h[0]) / 2, e[1] * 2 - (s[1] + h[1]) / 2];
  function eye(b, x, y, w, hot) { b.shape([[x - w - 1, y - 3, 1], [x + w + 1, y - 3, 1], [x + w + 1, y + 3, 1], [x - w - 1, y + 3, 1]], PIT); for (let i = -w + 1; i < w; i++) b.dot(x + i, y - 1, "#ffffff").dot(x + i, y, hot ? "#ffffff" : "#d8ccff"); b.line([[x, y + 3], [x, y + 9]], DARK[0], { width: 2 }); }
  function mouth(b, x, y, rx, ry, teeth = 5) {
    if (ry < 1.5) return b.line([[x - rx, y], [x, y + 1], [x + rx, y]], DARK[0], { width: 2 });
    b.shape([[x - rx, y], [x - rx * 0.6, y - ry], [x + rx * 0.6, y - ry], [x + rx, y], [x + rx * 0.6, y + ry], [x - rx * 0.6, y + ry]], PIT);
    for (let i = 0; i < teeth; i++) { const u = x - rx * 0.62 + (i * rx * 1.24) / (teeth - 1); b.dot(u, y - ry + 1, "#efe8ff").dot(u, y - ry + 2, "#cfc2ea").dot(u, y + ry - 1, "#cfc2ea"); }
  }

  /* ---- the Shade: a person's shadow, dragged along by its own arms ---- */
  function drawShade(b, o) {
    const s = o.state, t = o.t, up = s === "rear" ? ease(t / 0.42) : 0, leap = s === "lunge" ? 1 : 0, flat = s === "skid" ? 1 - ease((t - 0.7) / 0.3) : 0, dead = s === "die";
    const still = dead ? clamp(1 - t * 3) : 1, shake = dead && t > 0.3 && t < 1 ? Math.round(Math.sin(t * 95) * 2) : up > 0.9 ? Math.round(Math.sin(t * 60)) : 0;
    const walk = Math.sin(o.stride * Math.PI * 2) * still, slow = Math.sin(o.clock * 2.1) * 1.4 * still, low = 1 - flat * 0.52, X = shake - (s === "hurt" ? 7 : 0);
    const H = [X + 32 + leap * 12 - up * 14 + walk * 2, (-37 - up * 31 + slow) * low - leap * 3], M = [X - 4 - up * 5, (-39 - up * 8 + slow) * low], T = [X - 44 + up * 6, -7], body = { ramp: DARK, base: 0.34, bevel: 7, gain: 0.72, grain: 0.12 };
    const arm = (sx, sy, hx, hy, far) => { const S = [sx, sy], [e, h] = ik(S, [hx, hy], 25, 27, flat ? -1 : far ? 1 : -1); bend(b, S, past(S, e, h), h, 6.6, 3, { ...body, base: far ? 0.16 : 0.36, bevel: 4 }); hand(b, h[0], h[1], up ? 0.9 : 1, far); };
    const at = up ? [[H[0] + 22, H[1] + 4], [H[0] + 30, H[1] - 8]] : leap ? [[H[0] + 34, H[1] + 6], [H[0] + 40, H[1] + 14]] : flat ? [[X + 58, -3], [X + 66, -3]] : [[X + 26 - walk * 15, -3 - Math.max(0, -walk) * 5], [X + 40 + walk * 13, -3 - Math.max(0, walk) * 5]];
    arm(H[0] - 14, H[1] + 13, ...at[0], true);
    for (let i = 0; i < 6; i++) { const x = T[0] - 6 + i * 7, l = 5 + hash(i, 4) * 9; b.shape([[x - 4, -12 * low, 1], [x + 4, -14 * low, 1], [x + 1 - walk * 2, -1, 1], [x - 5 - l * 0.4 + walk * 3, 1 - (i % 2) * 3, 1]], { ...body, base: 0.28 + (i % 2) * 0.12, bevel: 3 }); } // what is left of the legs
    b.shape([[T[0] - 8, -3, 1], [T[0], -17 * low], [T[0] + 16, (M[1] + -22) / 2], [M[0], M[1] - 3], [H[0] - 14, H[1] - 8], [H[0], H[1] - 13], [H[0] + 12, H[1] - 8], [H[0] + 15, H[1] + 3], [H[0] + 9, H[1] + 13], [H[0] - 5, H[1] + 15], [M[0] + 8, M[1] + 15 * low], [M[0] - 12, M[1] + 17 * low], [T[0] + 14, -5]], { ...body, folds: [-20, -11, -2, 7].map((x) => [[[M[0] + x, M[1] - 2], [M[0] + x + 3, M[1] + 12 * low]], 1.1, -0.26]) });
    for (let i = 0; i < 4; i++) b.dot(M[0] - 14 + i * 8, M[1] + 9 * low, DARK[6]); // ribs
    if (!dead || t < 0.9) { eye(b, H[0] + 1, H[1] - 3, 3, up || leap); eye(b, H[0] + 10, H[1] - 1, 2, up || leap); mouth(b, H[0] + 7, H[1] + 8, 6, dead ? 1 : 2 + (up + leap) * 4, 4); }
    arm(H[0] - 10, H[1] + 14, ...at[1], false);
  }

  /* ---- the Whisperer: many Shades in one, a mouth for each ---- */
  const FACES = [[2, -160, 11, 7], [-26, -114, 11, 8], [6, -113, 9, 6], [-12, -76, 15, 9], [16, -66, 9, 7]], WIDE = 250, TALL = 260, masses = {};
  function mass(open) { // painted once for each way it can hold its mouths; the arms move, the bulk leans
    if (masses[open]) return masses[open];
    const p = new Painter(WIDE, TALL), b = A.brush(p, 1, 1, { OX: 105, OY: 250 }), body = { ramp: DARK, base: 0.3, bevel: 20, gain: 0.6, grain: 0.16, dither: 0.3 }, q = (x, y) => [(x - 36) * 2.3, (y - 99) * 2.3];
    bend(b, q(21, 27), q(4, 14), q(20, 2), 9, 4, { ...body, bevel: 5 }); hand(b, ...q(20, 2), 0.8); bend(b, q(12, 47), q(6, 42), q(2, 30), 7, 3, { ...body, bevel: 5 }); // arms that no longer reach for anything
    b.shape([q(24, 21), q(33, 13), q(45, 8), q(54, 8), q(64, 13), q(70, 20), q(73, 29), q(72, 37), q(67, 43), q(57, 44), q(50, 41), q(45, 39), q(43, 47), q(49, 57), q(54, 71), q(54, 84), q(47, 94), q(39, 98), q(29, 99), q(19, 97), q(12, 87), q(9, 71), q(7, 55), q(11, 46), q(15, 37), q(19, 27)],
      { ...body, folds: [[[q(24, 26), q(18, 48), q(17, 74), q(22, 94)], 3, -0.2], [[q(40, 24), q(32, 44), q(33, 70), q(40, 92)], 3.4, -0.24], [[q(52, 14), q(44, 24), q(42, 36)], 3, 0.14], [[q(28, 40), q(25, 60), q(28, 84)], 2.4, 0.12]] });
    for (let i = 0; i < 9; i++) { const x = -58 + i * 12, l = 4 + hash(i, 9) * 14; b.shape([[x - 6, -16, 1], [x + 6, -18, 1], [x + 2, 2, 1], [x - 3, 2 + l * 0.3, 1]], { ...body, base: 0.26 + (i % 2) * 0.1, bevel: 4 }); }
    FACES.forEach(([x, y, rx, ry], i) => { if (open < 2) for (const d of [-1, 1]) b.line([[x + d * 9 - 4, y - ry - 9], [x + d * 9 + 4, y - ry - 9]], PIT.ramp[0], { width: 2 }).line([[x + d * 9 - 3, y - ry - 8], [x + d * 9 + 2, y - ry - 8]], open ? "#f1e8ff" : "#a98ae0"); mouth(b, x, y, rx, open === 1 ? ry : open ? 1 : ry * (0.35 + hash(i, 2) * 0.3), 5); });
    if (open < 2) { eye(b, 56, -181, 4, open); eye(b, 73, -176, 4, open); eye(b, 42, -172, 3, open); } else for (const [x, y] of [[56, -181], [73, -176], [42, -172]]) b.line([[x - 5, y], [x + 4, y]], DARK[0], { width: 2 });
    mouth(b, 66, -148, 23, [9, 17, 2][open], 7);
    return (masses[open] = p);
  }
  // Returns where its reaching hand is, for the sparks of a coming blow
  function drawWhisperer(b, o) {
    const p = b.p, s = o.state, t = o.t, c = o.clock, dead = s === "die", rise = s === "sleep" ? 0 : s === "reveal" ? ease((t - 0.7) / (o.long ? 2.6 : 0.8)) : 1, fall = dead ? ease((t - 1.1) / 1.6) : 0;
    const loom = s === "loom" ? ease(t / 0.55) : 0, flat = s === "flat" ? 1 - ease((t - 0.8) / 0.5) : 0, wail = s === "wail" ? 1 : 0, air = s === "pounce" ? 1 : 0, rake = s === "rake";
    const sink = (1 - rise) * 232 + fall * 120 + flat * 74 - loom * 5 + Math.sin(c * 1.6) * 2 * rise * (dead ? 0 : 1), lean = loom * -16 + air * 20 + flat * 26 + (s === "hurt" ? -9 : 0) + o.sway * 6, shake = dead && t < 1.1 ? Math.round(Math.sin(t * 80) * 2) : wail ? Math.round(Math.sin(t * 70)) : 0;
    const body = { ramp: DARK, base: 0.34, bevel: 7, gain: 0.72, grain: 0.14 }, y0 = (y) => y + sink;
    const arm = (sx, sy, hx, hy, r, way, far, l = 104) => { const S = [sx + lean + shake, y0(sy)], [e, h] = ik(S, [hx, hy], l, l, way); bend(b, S, past(S, e, h), h, r, r * 0.42, { ...body, base: far ? 0.18 : 0.36 }); hand(b, h[0], h[1], (far ? 1.1 : 1.6) * (hx < sx - 60 ? -1 : 1), far); return h; };
    const drop = (y) => Math.min(-5, y + fall * 200 + (1 - rise) * 200), idle = Math.sin(c * 1.3) * 9;
    arm(30, -110, 96 + idle * 0.5, drop(loom ? -150 : -5), 11, -1, true, 78);
    // the long arm: it hangs, it draws back, it rakes the floor
    let to = [118 + idle, -5];
    if (rake) { const k = (t - o.warn) / o.len; to = k < 0 ? (o.back ? [236, -9 - ease(1 + k * o.len / 0.35) * 6] : [100 - ease(t / 0.5) * 46, -6 - ease(t / 0.5) * 196]) : [o.back ? 236 - clamp(k) * 206 : 30 + clamp(k) * 206, -9]; }
    else if (loom) to = [150, -188]; else if (air) to = [168, -70]; else if (flat) to = [176, -5]; else if (wail) to = [128, -5]; else if (dead) to = [128, -5];
    if (rise < 1) to = [70 + rise * 48, -5 - Math.sin(clamp(rise * 1.6) * Math.PI) * 90];
    const h = arm(56, -138, to[0], drop(to[1]), 14, -1, false);
    p.stamp(mass(dead ? 2 : wail || loom > 0.4 || air || s === "reveal" && rise > 0.8 ? 1 : 0), o.OX - 105 + Math.round(lean) + shake, o.OY - 250 + Math.round(sink));
    arm(-52, -104, -78 - idle * 0.3 - loom * 30, drop(-5 - loom * 60), 12, 1, false, 70);
    for (let y = o.OY + 5; y < p.h; y++) p.data.fill(0, y * p.w * 4, (y + 1) * p.w * 4); // nothing shows below the floor it comes out of
    return h;
  }

  /* ---- the people ---- */
  const LOOK = {
    tam: { k: 0.67, hair: ["#1c0d08", "#3a1c10", "#6b3b27", "#8a5236"], top: ["#101b12", "#22372a", "#3b5a3c", "#4f7350", "#6c9468"], coat: 0 },
    silas: { k: 1, hair: ["#26262e", "#4c4b57", "#85838f", "#b4b2bd"], top: ["#150f21", "#2a1f42", "#41305f", "#584484", "#7a62ab"], coat: 1 },
  }, SKIN = ["#3a2320", "#7a5040", "#b07e62", "#d6a583", "#efc8a6"], CLOTH = ["#0c0b10", "#1b1a22", "#2c2b36", "#403e4b"], BOOT = ["#120b08", "#2b1b12", "#4a3224", "#654735"];
  function drawFolk(b, o) {
    const l = LOOK[o.kind], tall = l.coat, w = o.walk ? Math.sin(o.step * Math.PI * 2) : 0, br = Math.sin(o.clock * 1.7) * 0.7, hip = tall ? -32 : -21, neck = (tall ? -59 : -38) + br, st = (ramp, base = 0.5, bevel = 3) => ({ ramp, base, bevel });
    const leg = (d, far) => { const f = [d * w * 9 + (far ? 2 : -2), -Math.max(0, d * Math.cos(o.step * Math.PI * 2)) * (o.walk ? 4 : 0)]; const kn = [(f[0] + d) / 2 + 1.5, (hip + f[1]) / 2]; b.limb([d, hip], kn, tall ? 4.4 : 3.6, 3.2, st(CLOTH, far ? 0.3 : 0.55)).limb(kn, [f[0], f[1] - 5], 3.2, 2.8, st(CLOTH, far ? 0.3 : 0.5)).shape([[f[0] - 4, f[1] - 8], [f[0] + 3, f[1] - 8], [f[0] + 7, f[1] - 2], [f[0] + 7, f[1], 1], [f[0] - 4, f[1], 1]], st(BOOT, far ? 0.4 : 0.6, 2)); };
    const arm = (far) => { const S = [far ? 3 : -3, neck + 7], a = (far ? -1 : 1) * w * 7, H = [S[0] + a + (o.lift && !far ? 11 : 2), hip + (tall ? 2 : 1) - (o.lift && !far ? 13 : 0)], [e, h] = ik(S, H, tall ? 14 : 10, tall ? 14 : 10, 1); b.limb(S, e, tall ? 4.4 : 3.6, 3, st(l.top, far ? 0.3 : 0.56)).limb(e, h, 3, 2.6, st(l.top, far ? 0.3 : 0.6)).limb(h, [h[0] + 1, h[1] + 2], 2.3, 2.1, st(SKIN, far ? 0.45 : 0.65)); };
    arm(true); leg(1, true); leg(-1, false);
    if (tall) { const s = w * 4; b.shape([[-8, neck + 4], [0, neck + 1], [8, neck + 5], [8, hip], [11 + s * 0.4, hip + 19, 1], [2 + s, hip + 21], [-10 + s * 0.5, hip + 19, 1], [-9, hip]], { ...st(l.top, 0.46, 6), folds: [[[[4, neck + 5], [3, hip + 18]], 1.2, -0.3], [[[-4, hip], [-5 + s, hip + 18]], 1.4, -0.2]] }).limb([-8, hip - 2], [8, hip - 1], 1.7, 1.7, st(BOOT, 0.6)).dot(5, hip - 2, "#d9b55e").dot(6, hip - 2, "#d9b55e").shape([[-11, hip - 3], [-4, hip - 3], [-3, hip + 7], [-12, hip + 7]], st(BOOT, 0.55)); }
    else b.shape([[-7, neck + 3], [0, neck + 1], [7, neck + 4], [6, hip], [7, hip + 5, 1], [-6, hip + 5, 1], [-6, hip]], { ...st(l.top, 0.5, 5), folds: [[[[2, neck + 4], [1, hip + 4]], 1, -0.24]] });
    arm(false);
    const X = 1.5, Y = neck - (tall ? 8 : 7), r = tall ? 8 : 7.6;
    b.limb([0, neck + 3], [1, neck - 2], 2.6, 2.4, st(SKIN, 0.3)).shape([[X - r, Y], [X - r * 0.7, Y - r * 0.9], [X + r * 0.5, Y - r], [X + r, Y - r * 0.3], [X + r + 1.4, Y + 2], [X + r * 0.8, Y + r * 0.85], [X, Y + r], [X - r * 0.7, Y + r * 0.6]], { ...st(SKIN, 0.66, 5), grad: [0.06, -0.14] });
    b.shape([[X - r - 1, Y + 3], [X - r - 1.4, Y - 5], [X - r * 0.4, Y - r - 3], [X + r * 0.6, Y - r - 2.4], [X + r + 1, Y - 3.4, 1], [X + r * 0.5, Y - 5], [X + 1, Y - 3, 1], [X - 1, Y - 4], [X - 2.4, Y + 1.4], [X - r * 0.6, Y + 5, 1]], st(l.hair, 0.56, 3));
    if (tall) b.shape([[X, Y + 4.4], [X + r, Y + 3.6], [X + r - 1, Y + r + 2], [X + 2, Y + r + 3], [X - 3, Y + 6]], st(l.hair, 0.6, 2.4)); // a short beard
    if (o.blink) b.line([[X + 3, Y + 0.6], [X + 6, Y + 0.6]], SKIN[0]); else b.line([[X + 4.4, Y - 1], [X + 4.4, Y + 1]], "#120a14", { width: 2 }).dot(X + 4.4, Y - 1, "#ffffff");
    if (!tall) b.dot(X + 5, Y + 4.6, SKIN[1]).dot(X + 6, Y + 4.6, SKIN[1]);
  }

  /* ---- Puff: small, round, purple, and never without his scarf ---- */
  const SOFT = ["#22183f", "#3c2d6d", "#5d49a3", "#7a64c4", "#9d87e6", "#c3b2f5", "#e6dcff"], SCARF = ["#3d1016", "#7d2b2d", "#b84a44", "#d86a58"], CHEEK = "#e893b4";
  function puff(o) { // same canvas and same center as the spirit it stands in for
    const p = new Painter(A.SW, A.SH), R = !o.skin || o.skin === "violet" ? SOFT : SW.spirits[o.skin].ramp, t = o.t, face = o.face, sq = Math.sin(t * 5) * 0.5, cx = 36, cy = 36, D = (o.lookX || 0) >= 0 ? 1 : -1, tilt = clamp((o.lean || 0) * 5, -4, 4), droop = face === "scared" ? 4 : face === "sleepy" ? 3 : 0;
    const skin = { ramp: R, base: 0.56, bevel: 11, gain: 0.5, dither: 0.25, edge: 0.1 };
    for (const s of [-1, 1]) { // ears; they fold back when he is afraid
      const x = cx + s * 9, w = Math.sin(t * 3 + s) * 0.8 + tilt * 0.4;
      p.shape([[x - 4, cy - 9], [x + s * (2 + droop) - 3 - w, cy - 19 + droop], [x + s * (3 + droop) + 1 - w, cy - 21 + droop], [x + s * (3 + droop) + 4 - w, cy - 17 + droop], [x + 5, cy - 8]], { ...skin, bevel: 4 }).line([[x + s, cy - 11], [x + s * (3 + droop) - w, cy - 17 + droop]], CHEEK, { width: 2, alpha: 0.7 });
    }
    p.shape([[cx - 15, cy + 1], [cx - 13, cy - 9], [cx - 5, cy - 14 - sq], [cx + 5, cy - 14 - sq], [cx + 13, cy - 9], [cx + 15, cy + 1], [cx + 13, cy + 9], [cx + 5, cy + 14 + sq], [cx - 5, cy + 14 + sq], [cx - 13, cy + 9]], skin);
    // the scarf, with one end loose behind him
    const f = Math.sin(t * 6) * 2.4, bx = cx - D * 12;
    p.shape([[bx + D * 3, cy + 6, 1], [bx - D * 5, cy + 9 + f * 0.4], [bx - D * 12, cy + 14 + f], [bx - D * 10, cy + 19 + f, 1], [bx - D * 7, cy + 16 + f, 1], [bx - D * 4, cy + 19 + f * 0.6, 1], [bx + D * 3, cy + 12]], { ramp: SCARF, base: 0.46, bevel: 3 });
    p.shape([[cx - 15, cy + 4], [cx - 6, cy + 7], [cx + 6, cy + 7], [cx + 15, cy + 4], [cx + 13, cy + 10], [cx + 5, cy + 13], [cx - 5, cy + 13], [cx - 13, cy + 10]], { ramp: SCARF, base: 0.6, bevel: 4, folds: [[[[cx - 8, cy + 7], [cx - 5, cy + 12]], 1, -0.3], [[[cx + 5, cy + 7], [cx + 8, cy + 11]], 1, -0.3]] });
    const lx = Math.round((o.lookX || 0) * 2), ly = Math.round(clamp(o.lookY || 0, -0.6, 0.6) * 1.5), ey = cy - 3 + ly, ink = "#170d2b", box = (x, y, w, h, c) => { for (let i = 0; i < w; i++) for (let k = 0; k < h; k++) p.px(x + i, y + k, c); };
    for (const s of [-1, 1]) {
      const x = cx + s * 6 + lx - 1;
      if (o.blink || face === "sleepy") box(x - 2, ey + 2, 5, 1, ink);
      else if (face === "happy") { p.line([[x - 2, ey + 2], [x, ey], [x + 2, ey + 2]], ink, { width: 2 }); }
      else if (face === "scared") { box(x - 2, ey - 2, 6, 7, "#ffffff"); box(x + (s < 0 ? 1 : 0), ey, 2, 3, ink); }
      else { box(x - 1, ey - 2, 4, 6, ink); box(x, ey - 1, 2, 2, "#ffffff"); if (face === "brave") p.line([[x - s * 3, ey - 5], [x + s * 3 + 1, ey - 3 - 2]], ink, { width: 2 }).line([[cx + s * 2 + lx, ey - 2], [cx + s * 9 + lx, ey - 5]], ink); }
      box(cx + s * 11 - 1 + lx, ey + 5, 3, 2, CHEEK);
    }
    const my = ey + 6, mx = cx + lx;
    if (face === "scared") for (let i = -3; i <= 3; i++) p.px(mx + i, my + (i & 1), ink);
    else if (face === "happy") { box(mx - 2, my, 4, 1, ink); box(mx - 1, my + 1, 2, 1, "#d8607a"); } else box(mx - 1, my, 3, 1, ink);
    return p;
  }

  function portrait(who, face, skin) { // the head and shoulders beside what someone says
    const p = new Painter(48, 48);
    if (who === "puff") p.stamp(puff({ t: 0, face, skin, lookX: 0.4 }), -12, -12);
    else { const b = A.brush(p, 1, 1, { OX: 23, OY: who === "tam" ? 72 : 91 }); drawFolk(b, { kind: who, step: 0, clock: 0 }); }
    A.finish(p, { face: 1, warm: 0.6, rim: "#8f78d8" });
    return p.canvas();
  }
  Object.assign(A, { drawShade, drawWhisperer, drawFolk, puff, portrait });
})();
