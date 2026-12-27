/* How every body moves: key poses, eased in between, for each state of the fight.
   x runs forward, y is negative going up, and 0,0 is the ground between the feet.
   hx hy hip | ln lean | hd head tilt | fx fy fa near foot | gx gy ga far foot
   ax ay weapon hand | bx by other hand (both from the shoulder) | sw weapon angle (0 forward, + down) | rot whole body */
SW.poses = (() => {
  const { clamp } = SW.paint, TAU = Math.PI * 2;
  const ease = { out: (k) => 1 - (1 - k) ** 3, in: (k) => k * k * k, io: (k) => k * k * (3 - 2 * k), snap: (k) => 1 - (1 - k) ** 5, lin: (k) => k };
  const mix = (a, b, k) => { const o = {}; for (const i in a) o[i] = a[i] + (b[i] - a[i]) * k; return o; };
  // Joins two unrelated poses; the weapon takes the short way round
  function blend(a, b, k) {
    const o = mix(a, b, k);
    for (const i of ["sw", "rot"]) { let d = (b[i] - a[i]) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; o[i] = a[i] + d * k; }
    return o;
  }
  // keys: [seconds, pose, easing into it]
  function play(keys, t) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) {
      const [t0, a] = keys[i - 1], [t1, b, e = "io"] = keys[i];
      return mix(a, b, ease[e]((t - t0) / (t1 - t0)));
    }
    return keys[keys.length - 1][1];
  }

  function rig(rest) {
    const P = (o) => ({ ...rest, ...o });
    return P;
  }

  /* ---- the Wanderer ---- */
  const H = rig({ hx: 0, hy: -34, ln: 0.06, hd: 0, fx: -8, fy: 0, fa: 0, gx: 8, gy: 0, ga: 0, ax: 3, ay: 19, bx: 5, by: 18, sw: 0.98, rot: 0 });
  const stance = H({ hx: 1, hy: -31, ln: 0.2, fx: -13, gx: 12, ax: 8, ay: 13, bx: 9, by: 9, sw: 0.35 });
  // One foot: on the ground it moves back at exactly the speed of the world, so it never slides; then it lifts and swings through.
  // `down` is the share of the cycle spent on the ground. A whole cycle covers 2 * stride / down pixels.
  const gait = (p, stride, lift, down = 0.5) => {
    const u = p - Math.floor(p);
    if (u < down) return [stride * (1 - (2 * u) / down), 0, clamp((u / down - 0.66) / 0.34) * 0.75];
    const s = (u - down) / (1 - down), e = s * s * (3 - 2 * s);
    return [stride * (2 * e - 1), -(Math.sin(Math.PI * s) ** 0.8) * lift, clamp(0.95 - s * 1.7, -0.35, 0.95)];
  };
  const run = (p) => {
    const [fx, fy, fa] = gait(p, 17, 16, 0.4), [gx, gy, ga] = gait(p + 0.5, 17, 16, 0.4), s = Math.sin(p * TAU), c = Math.cos(p * TAU);
    return H({ hx: 2, hy: -31.4 - 2.8 * Math.cos(2 * TAU * (p - 0.45)), ln: 0.32 + s * 0.02, hd: -0.12, fx: fx - 1, fy, fa, gx: gx + 1, gy, ga, ax: -9 - c * 5, ay: 13 - Math.abs(c) * 2, bx: 4 + c * 11, by: 11 - Math.abs(c) * 5, sw: 2.72 - s * 0.12 });
  };
  const walk = (p) => {
    const [fx, fy, fa] = gait(p, 12, 6, 0.6), [gx, gy, ga] = gait(p + 0.5, 12, 6, 0.6), c = Math.cos(p * TAU);
    return H({ hy: -33.2 - 1.3 * Math.cos(2 * TAU * (p - 0.3)), ln: 0.1, hd: 0.08, fx, fy, fa: fa * 0.6, gx, gy, ga: ga * 0.6, ax: 1 - c * 4, ay: 19, bx: 3 + c * 5, by: 18, sw: 1.25 - c * 0.12 });
  };
  const SLASH = [
    [0, H({ hx: -2, hy: -31, ln: -0.12, hd: 0.1, fx: -13, gx: 9, ax: -9, ay: -9, bx: 10, by: 7, sw: -2.35 })],
    [0.075, H({ hx: -3, hy: -30, ln: -0.18, hd: 0.12, fx: -13, gx: 11, ax: -10, ay: -12, bx: 12, by: 5, sw: -2.6 }), "out"],
    [0.13, H({ hx: 7, hy: -29, ln: 0.34, hd: -0.1, fx: -14, fa: 0.3, gx: 18, ax: 19, ay: 3, bx: -6, by: 12, sw: 0.25 }), "in"],
    [0.19, H({ hx: 8, hy: -28, ln: 0.42, hd: -0.08, fx: -14, fa: 0.5, gx: 18, ax: 12, ay: 15, bx: -9, by: 13, sw: 1.35 }), "out"],
    [0.28, H({ hx: 7, hy: -29, ln: 0.36, fx: -13, fa: 0.3, gx: 17, ax: 9, ay: 16, bx: -4, by: 14, sw: 1.55 })],
    [0.42, stance],
  ];
  const RISE = [
    [0, H({ hx: 6, hy: -28, ln: 0.34, fx: -12, gx: 16, ax: 4, ay: 18, bx: 4, by: 12, sw: 1.7 })],
    [0.07, H({ hx: 5, hy: -27, ln: 0.3, fx: -12, gx: 16, ax: -3, ay: 18, bx: 8, by: 9, sw: 2.3 }), "out"],
    [0.125, H({ hx: 9, hy: -31, ln: 0.18, fx: -11, fa: 0.5, gx: 17, ax: 19, ay: 5, bx: -8, by: 10, sw: 0.1 }), "in"],
    [0.18, H({ hx: 9, hy: -33, ln: -0.06, hd: -0.12, fx: -10, fa: 0.6, gx: 17, ax: 9, ay: -14, bx: -11, by: 9, sw: -1.75 }), "out"],
    [0.27, H({ hx: 8, hy: -32, ln: -0.02, fx: -10, fa: 0.4, gx: 16, ax: 5, ay: -15, bx: -8, by: 11, sw: -2.1 })],
    [0.42, stance],
  ];
  const CLEAVE = [
    [0, H({ hx: 4, hy: -33, ln: -0.08, fx: -8, gx: 13, ax: 3, ay: -16, bx: 6, by: -8, sw: -2.2 })],
    [0.13, H({ hx: 3, hy: -40, ln: -0.24, hd: 0.15, fx: -7, fy: -5, fa: 0.7, gx: 12, gy: -13, ga: -0.2, ax: -5, ay: -19, bx: 1, by: -17, sw: -2.75 }), "out"],
    [0.2, H({ hx: 14, hy: -25, ln: 0.6, hd: -0.25, fx: -16, fa: 0.8, gx: 25, ax: 17, ay: 12, bx: 14, by: 13, sw: 0.75 }), "in"],
    [0.25, H({ hx: 14, hy: -23, ln: 0.68, hd: -0.25, fx: -16, fa: 0.8, gx: 25, ax: 14, ay: 16, bx: 12, by: 16, sw: 1.0 }), "out"],
    [0.42, H({ hx: 13, hy: -23, ln: 0.66, hd: -0.2, fx: -16, fa: 0.8, gx: 25, ax: 14, ay: 16, bx: 12, by: 16, sw: 1.02 })],
    [0.6, stance],
  ];
  const CHARGE = [[0, stance], [0.16, H({ hx: -5, hy: -26, ln: 0.3, hd: -0.1, fx: -17, gx: 12, ax: -11, ay: 8, bx: -4, by: 9, sw: 2.75 }), "out"]];
  const HEAVY = [
    [0, H({ hx: -5, hy: -26, ln: 0.3, hd: -0.1, fx: -17, gx: 12, ax: -11, ay: 8, bx: -4, by: 9, sw: 2.75 - TAU })],
    [0.05, H({ hx: -2, hy: -30, ln: 0.02, fx: -17, fa: 0.4, gx: 14, ax: -10, ay: -12, bx: -4, by: -10, sw: -2.7 }), "in"],
    [0.11, H({ hx: 15, hy: -25, ln: 0.5, hd: -0.2, fx: -17, fa: 0.8, gx: 27, ax: 20, ay: 0, bx: 17, by: 3, sw: -0.1 }), "lin"],
    [0.16, H({ hx: 18, hy: -21, ln: 0.74, hd: -0.3, fx: -18, fa: 0.9, gx: 28, ax: 15, ay: 16, bx: 13, by: 16, sw: 1.02 }), "out"],
    [0.44, H({ hx: 18, hy: -21, ln: 0.7, hd: -0.26, fx: -18, fa: 0.9, gx: 28, ax: 15, ay: 16, bx: 13, by: 16, sw: 1.05 })],
    [0.68, stance],
  ];
  const AIR = [
    [0, H({ hy: -36, ln: -0.1, fx: -10, fy: -12, fa: 0.6, gx: 6, gy: -16, ga: 0.2, ax: -8, ay: -13, bx: 9, by: 3, sw: -2.5 })],
    [0.06, H({ hy: -36, ln: -0.14, fx: -11, fy: -13, fa: 0.7, gx: 7, gy: -17, ga: 0.2, ax: -9, ay: -14, bx: 10, by: 2, sw: -2.7 }), "out"],
    [0.13, H({ hy: -35, ln: 0.5, fx: -14, fy: -12, fa: 0.9, gx: 5, gy: -15, ga: 0.3, ax: 17, ay: 6, bx: -8, by: 6, sw: 0.7 }), "in"],
    [0.2, H({ hy: -35, ln: 0.52, fx: -14, fy: -11, fa: 0.9, gx: 4, gy: -14, ga: 0.3, ax: 9, ay: 16, bx: -10, by: 6, sw: 1.9 }), "out"],
    [0.4, H({ hy: -35, ln: 0.3, fx: -10, fy: -10, fa: 0.6, gx: 5, gy: -12, ga: 0.2, ax: 5, ay: 15, bx: -4, by: 9, sw: 1.8 })],
  ];
  const tuck = { hx: -2, hy: -15, ln: 0.95, hd: 0.55, fx: 4, fy: -5, fa: 0.5, gx: 8, gy: -4, ga: 0.4, ax: 2, ay: 13, bx: 6, by: 12, sw: 2.6 };
  const ROLL = [
    [0, H({ hx: 4, hy: -26, ln: 0.6, hd: 0.2, fx: -14, fa: 0.6, gx: 12, ax: 8, ay: 12, bx: 12, by: 12, sw: 2.4 })],
    [0.06, H({ ...tuck, rot: 0.6 }), "out"], [0.32, H({ ...tuck, rot: TAU - 0.35 }), "lin"],
    [0.42, H({ hx: 1, hy: -24, ln: 0.42, fx: -13, gx: 11, ax: 5, ay: 14, bx: 9, by: 10, sw: 1.2, rot: TAU }), "out"], [0.5, H({ ...stance, rot: TAU })],
  ];
  const HURT = [
    [0, H({ hx: -4, hy: -32, ln: -0.34, hd: -0.3, fx: -9, gx: 13, ga: -0.4, ax: 8, ay: 4, bx: 12, by: 0, sw: 0.1 })],
    [0.1, H({ hx: -7, hy: -30, ln: -0.42, hd: -0.35, fx: -15, gx: 10, ga: -0.5, ax: 10, ay: 6, bx: 13, by: 2, sw: 0.5 }), "out"], [0.38, stance],
  ];
  const DOWN = [
    [0, H({ hx: -6, hy: -30, ln: -0.4, hd: -0.35, fx: -15, gx: 10, ax: 10, ay: 6, bx: 13, by: 2, sw: 0.4 })],
    [0.3, H({ hx: -2, hy: -26, ln: 0.2, hd: 0.2, fx: -14, fa: 0.4, gx: 10, ax: 12, ay: 12, bx: 4, by: 16, sw: 1.3 })],
    [0.6, H({ hx: -3, hy: -17, ln: 0.34, hd: 0.45, fx: -17, fy: -1, fa: 1.2, gx: 10, ax: 15, ay: 6, bx: 13, by: 8, sw: 1.52 }), "in"],
    [0.75, H({ hx: -3, hy: -16, ln: 0.42, hd: 0.55, fx: -17, fy: -1, fa: 1.2, gx: 10, ax: 14, ay: 4, bx: 13, by: 6, sw: 1.55 }), "out"],
  ];
  const CAST = [
    [0, stance], [0.08, H({ hx: -2, hy: -30, ln: -0.08, fx: -13, gx: 11, ax: -6, ay: 15, bx: 2, by: 0, sw: 2.2 }), "out"],
    [0.15, H({ hx: 5, hy: -30, ln: 0.24, fx: -14, fa: 0.3, gx: 15, ax: -9, ay: 15, bx: 21, by: -5, sw: 2.4 }), "in"],
    [0.32, H({ hx: 4, hy: -30, ln: 0.2, fx: -14, fa: 0.2, gx: 15, ax: -8, ay: 15, bx: 20, by: -4, sw: 2.3 })], [0.44, stance],
  ];
  const KNEEL = H({ hx: -2, hy: -17, ln: 0.2, hd: 0.3, fx: -16, fy: -1, fa: 1.2, gx: 10, ax: 14, ay: 8, bx: 13, by: 10, sw: 1.5 });
  const RELIGHT = [[0, stance], [0.5, KNEEL], [2.2, KNEEL], [2.8, H({})]];

  // Heel dug in, weight thrown back
  const BRACE = H({ hx: -6, hy: -28, ln: -0.2, hd: 0.1, fx: -8, fa: 0.1, gx: 17, ga: -0.3, ax: 7, ay: 15, bx: 13, by: 5, sw: 1.0 });
  const STOP = [[0, BRACE], [0.09, { ...BRACE, hy: -27, ln: -0.12 }], [0.3, H({})]];
  // The body flips at 0.09, when the planted foot becomes the one that pushes
  const PUSH = H({ hx: 4, hy: -28, ln: 0.4, hd: -0.1, fx: -17, fa: 0.5, gx: 6, gy: -4, ax: -6, ay: 14, bx: 12, by: 9, sw: 2.4 });
  const TURN = [[0, BRACE], [0.09, { ...BRACE, hy: -26, hx: -7 }], [0.0901, { ...PUSH, hx: 7, hy: -26, ln: 0.2 }], [0.15, PUSH]];
  const HARD = H({ hx: 2, hy: -17, ln: 0.72, hd: -0.1, fx: -15, fa: 0.5, gx: 14, ax: 0, ay: 15, bx: 17, by: 17, sw: 2.2 });

  // Feet find the slope, the hips follow, and speeding up or landing bends the whole body
  function settle(p, o) {
    if (!o.lay) return p;
    const f = o.lay(p.fx), g = o.lay(p.gx), tilt = clamp((g - f) / ((p.gx - p.fx) || 1), -0.8, 0.8);
    return { ...p, fy: p.fy + f, gy: p.gy + g, fa: p.fa + tilt * 0.7, ga: p.ga + tilt * 0.7, hy: p.hy + Math.max(f, g, 0) * 0.55 + (o.impact || 0) * 8, ln: p.ln + (o.push || 0) * 0.14 - tilt * 0.12 + (o.impact || 0) * 0.14 };
  }
  const STEADY = new Set(["jump", "air", "dodge"]);
  const hero = (s, t, o) => (STEADY.has(s) ? heroPose(s, t, o) : settle(heroPose(s, t, o), o));
  function heroPose(s, t, o) {
    if (s === "idle") {
      const b = Math.sin(o.clock * 2.1), k = o.guard;
      const calm = H({ hy: -34 + b * 0.55, ln: 0.06 + b * 0.012, hd: Math.sin(o.clock * 0.7) * 0.05, ay: 19 + b * 0.6, by: 18 + b * 0.6, sw: 0.98 + b * 0.03 });
      return mix(calm, { ...stance, hy: -31 + b * 0.8, ay: 13 + b * 0.8, sw: 0.35 + b * 0.05 }, k);
    }
    if (s === "run") return mix(walk(o.stride), run(o.stride), o.pace ?? 1);
    if (s === "walk") return walk(o.stride);
    if (s === "land" && o.hard) return play([[0, HARD], [0.12, HARD], [0.36, stance]], t);
    if (s === "jump") {
      const k = clamp((o.vy + 260) / 420);
      return mix(H({ hy: -37, ln: 0.14, fx: -9, fy: -3, fa: 0.9, gx: 9, gy: -17, ga: 0.1, ax: -7, ay: 12, bx: 9, by: -3, sw: 2.5 }), H({ hy: -36, ln: 0.04, hd: 0.14, fx: -9, fy: -9, fa: 0.5, gx: 7, gy: -5, ga: 0.2, ax: -6, ay: 3, bx: 11, by: -2, sw: 2.2 }), k);
    }
    if (s === "land") return mix(H({ hx: 1, hy: -22, ln: 0.5, hd: -0.1, fx: -13, gx: 13, ax: -2, ay: 13, bx: 12, by: 10, sw: 2.1 }), stance, ease.io(clamp(t / 0.16)));
    if (s === "charge") { const p = { ...play(CHARGE, t) }; if (t > 0.2) p.hx += Math.sin(o.clock * 60) * 0.35; return p; }
    return play({ a1: SLASH, a2: RISE, a3: CLEAVE, heavy: HEAVY, air: AIR, dodge: ROLL, hurt: HURT, down: DOWN, cast: CAST, relight: RELIGHT, stop: STOP, turn: TURN }[s], t);
  }

  /* ---- the Hollowed: a dead soldier who drags a blade as tall as you ---- */
  const S = rig({ hx: -2, hy: -36, ln: 0.34, hd: 0.2, fx: -10, fy: 0, fa: 0, gx: 9, gy: 0, ga: 0, ax: 6, ay: 21, bx: 11, by: 17, sw: 0.62, rot: 0 });
  const swalk = (p) => { // one leg drags
    const [fx, fy, fa] = gait(p, 9, 2), [gx, gy, ga] = gait(p + 0.5, 11, 7), c = Math.cos(p * TAU);
    return S({ hy: -36 - Math.abs(Math.sin(p * TAU)) * 2, ln: 0.36 + c * 0.05, hd: 0.2 - c * 0.08, fx: fx - 2, fy, fa: fa * 0.6, gx, gy, ga: ga * 0.4, ax: 4 - c * 2, bx: 10 + c * 3, sw: 0.6 + c * 0.04 });
  };
  const SKNEEL = S({ hx: -4, hy: -18, ln: 0.62, hd: 0.55, fx: -18, fy: -1, fa: 1.2, gx: 11, ax: 15, ay: 5, bx: 15, by: 8, sw: 1.52 });
  const SRISE = [[0, SKNEEL], [0.35, S({ hx: -4, hy: -19, ln: 0.5, hd: 0.1, fx: -18, fy: -1, fa: 1.2, gx: 11, ax: 15, ay: 5, bx: 15, by: 8, sw: 1.5 })], [0.95, S({ hx: 0, hy: -36, ln: 0.1, hd: -0.35, fx: -12, gx: 11, ax: 12, ay: 12, bx: 14, by: 10, sw: 1.2 })], [1.3, S({})]];
  const SLAM = [ // raises the blade behind its head, holds, then drops its whole weight
    [0, S({})], [0.34, S({ hx: -6, hy: -37, ln: -0.18, hd: 0.1, fx: -14, gx: 10, ax: -4, ay: -17, bx: 4, by: -15, sw: -2.2 })],
    [0.7, S({ hx: -8, hy: -36, ln: -0.28, hd: 0.16, fx: -14, gx: 11, gy: -4, ga: -0.3, ax: -7, ay: -20, bx: 1, by: -18, sw: -2.55 })],
    [0.78, S({ hx: 10, hy: -29, ln: 0.7, hd: -0.2, fx: -16, fa: 0.6, gx: 21, ax: 19, ay: 10, bx: 17, by: 12, sw: 0.55 }), "in"],
    [0.82, S({ hx: 11, hy: -27, ln: 0.8, hd: -0.2, fx: -16, fa: 0.7, gx: 21, ax: 17, ay: 15, bx: 15, by: 16, sw: 0.72 }), "out"],
    [1.25, S({ hx: 10, hy: -27, ln: 0.78, hd: 0.1, fx: -16, fa: 0.6, gx: 21, ax: 17, ay: 15, bx: 15, by: 16, sw: 0.74 })], [1.7, S({})],
  ];
  const SWEEP = [
    [0, S({})], [0.3, S({ hx: -5, hy: -31, ln: 0.2, hd: 0, fx: -16, gx: 10, ax: -9, ay: 10, bx: 2, by: 12, sw: 2.6 })],
    [0.54, S({ hx: -7, hy: -30, ln: 0.14, hd: 0, fx: -17, gx: 10, ax: -13, ay: 9, bx: -2, by: 12, sw: 2.9 })],
    [0.62, S({ hx: 6, hy: -30, ln: 0.42, fx: -16, fa: 0.4, gx: 18, ax: 20, ay: 7, bx: 12, by: 10, sw: 0.1 }), "in"],
    [0.69, S({ hx: 7, hy: -32, ln: 0.14, fx: -15, fa: 0.5, gx: 18, ax: 10, ay: -11, bx: 8, by: -4, sw: -1.6 }), "out"],
    [1.0, S({ hx: 6, hy: -32, ln: 0.16, fx: -15, fa: 0.4, gx: 18, ax: 9, ay: -9, bx: 8, by: -3, sw: -1.5 })], [1.35, S({})],
  ];
  const SSTAG = [[0, S({ hx: -6, hy: -35, ln: -0.1, hd: -0.3, fx: -14, gx: 9, ga: -0.3, ax: 9, ay: 9, bx: 14, by: 4, sw: 0.3 })], [0.12, S({ hx: -9, hy: -33, ln: -0.2, hd: -0.3, fx: -18, gx: 7, ga: -0.4, ax: 10, ay: 10, bx: 15, by: 4, sw: 0.5 }), "out"], [0.5, S({})]];
  const SBREAK = [[0, S({ hx: -8, hy: -33, ln: -0.35, hd: -0.45, fx: -18, gx: 8, ga: -0.5, ax: 8, ay: 6, bx: -8, by: 8, sw: 0.4 })], [0.2, S({ hx: -8, hy: -27, ln: -0.12, hd: -0.3, fx: -18, gx: 9, ax: 12, ay: 11, bx: -8, by: 14, sw: 1.0 })], [0.45, S({ hx: -4, hy: -19, ln: 0.16, hd: 0.1, fx: -18, fy: -1, fa: 1.1, gx: 11, ax: 15, ay: 8, bx: 4, by: 18, sw: 1.45 })], [1.55, S({ hx: -4, hy: -18, ln: 0.24, hd: 0.2, fx: -18, fy: -1, fa: 1.1, gx: 11, ax: 15, ay: 8, bx: 4, by: 18, sw: 1.45 })], [1.95, S({})]];
  const SDIE = [[0, S({ hx: -8, hy: -33, ln: -0.4, hd: -0.5, fx: -18, gx: 8, ga: -0.5, ax: 6, ay: 2, bx: -8, by: 4, sw: 0.1 })], [0.35, S({ hx: -6, hy: -18, ln: -0.2, hd: -0.5, fx: -18, fy: -1, fa: 1.2, gx: 10, ax: 10, ay: 12, bx: -4, by: 16, sw: 0.6 }), "in"], [0.95, S({ hx: -4, hy: -17, ln: 0.7, hd: 0.7, fx: -20, fy: -1, fa: 1.3, gx: 10, ax: 11, ay: 17, bx: 4, by: 18, sw: 0.3 })]];
  const hollowed = (s, t, o) => settle(hollowPose(s, t, o), o);
  function hollowPose(s, t, o) {
    if (s === "sleep") return SKNEEL;
    if (s === "walk") return swalk(o.stride);
    if (s === "idle") { const b = Math.sin(o.clock * 1.6); return S({ hy: -36 + b, ln: 0.34 + b * 0.03, hd: 0.2 + Math.sin(o.clock * 5.3) * 0.03, ay: 21 + b, sw: 0.62 + b * 0.02 }); }
    return play({ rise: SRISE, slam: SLAM, sweep: SWEEP, hurt: SSTAG, broken: SBREAK, die: SDIE }[s], t);
  }

  /* ---- the Wretched: runs on all fours. Its own body plan:
     hx hy hip | cx cy chest | nx ny head (from the chest) | jaw | four paws: a near fore, b far fore, f near hind, g far hind ---- */
  const W = rig({ hx: -17, hy: -23, cx: 9, cy: -24, nx: 15, ny: -3, jaw: 0.15, ax: 13, ay: 0, bx: 20, by: 0, fx: -22, fy: 0, gx: -14, gy: 0, arch: 4, rot: 0 });
  const paw = (p, s, l) => { const a = (p - Math.floor(p)) * TAU; return [Math.cos(a) * s, -Math.max(0, -Math.sin(a)) * l]; };
  const prowl = (p) => { const a = paw(p, 8, 5), b = paw(p + 0.5, 8, 5), f = paw(p + 0.25, 8, 5), g = paw(p + 0.75, 8, 5), c = Math.sin(p * TAU * 2); return W({ hy: -23 + c * 0.8, cy: -23 - c * 0.8, ny: -1 + c, ax: 12 + a[0], ay: a[1], bx: 17 + b[0], by: b[1], fx: -20 + f[0], fy: f[1], gx: -15 + g[0], gy: g[1] }); };
  const gallop = (p) => { const s = Math.sin(p * TAU), c = Math.cos(p * TAU), a = paw(p, 17, 10), b = paw(p + 0.12, 17, 10), f = paw(p + 0.5, 16, 10), g = paw(p + 0.62, 16, 10); return W({ hx: -16 - c * 3, hy: -23 - s * 3, cx: 9 + c * 4, cy: -23 + s * 3, arch: 5 - c * 6, ax: 14 + a[0], ay: a[1], bx: 17 + b[0], by: b[1], fx: -18 + f[0], fy: f[1], gx: -15 + g[0], gy: g[1], jaw: 0.4 }); };
  const COIL = W({ hx: -21, hy: -24, cx: 2, cy: -13, nx: 14, ny: -2, jaw: 0.1, ax: 10, bx: 16, fx: -21, gx: -14, arch: 7 });
  const WIND = [[0, W({})], [0.2, COIL, "out"], [0.5, { ...COIL, hx: -24, cx: -1, hy: -26, jaw: 0.6 }]];
  const LUNGE = [[0, W({ hx: -18, hy: -20, cx: 14, cy: -30, nx: 16, ny: -5, jaw: 1, ax: 32, ay: -30, bx: 36, by: -36, fx: -38, fy: -6, gx: -34, gy: -3, arch: 0 })], [0.25, W({ hx: -17, hy: -25, cx: 14, cy: -26, nx: 16, ny: 2, jaw: 1, ax: 34, ay: -22, bx: 37, by: -28, fx: -40, fy: -16, gx: -37, gy: -12, arch: 1 })], [0.42, W({ hx: -14, hy: -30, cx: 13, cy: -21, nx: 14, ny: 4, jaw: 0.7, ax: 26, ay: -3, bx: 30, by: -5, fx: -28, fy: -22, gx: -26, gy: -18, arch: 4 })]];
  const SKID = [[0, W({ hx: -14, hy: -26, cx: 10, cy: -13, nx: 14, ny: 0, jaw: 0.8, ax: 22, bx: 28, fx: -20, fy: -5, gx: -18, gy: -2, arch: 7 })], [0.25, W({ hx: -18, hy: -20, cx: 6, cy: -15, nx: 13, ny: 4, jaw: 0.6, ax: 18, bx: 24, fx: -22, gx: -15, arch: 5 })], [0.62, W({ hy: -21, cy: -18, ny: 4, jaw: 0.5 })], [0.8, W({})]];
  const SWIPE = [[0, W({})], [0.3, W({ hx: -18, hy: -20, cx: 4, cy: -31, nx: 11, ny: -8, jaw: 0.6, ax: 6, ay: -44, bx: 16, by: -12, arch: 2 }), "out"], [0.4, W({ hx: -18, hy: -21, cx: 3, cy: -32, nx: 11, ny: -8, jaw: 0.9, ax: 2, ay: -47, bx: 16, by: -14, arch: 2 })], [0.47, W({ hx: -15, cx: 13, cy: -23, nx: 14, ny: 0, jaw: 1, ax: 34, ay: -14, bx: 18, arch: 4 }), "in"], [0.55, W({ hx: -15, cx: 13, cy: -19, nx: 13, ny: 2, jaw: 0.6, ax: 27, ay: 0, bx: 18, arch: 5 }), "out"], [0.95, W({})]];
  const FLINCH = [[0, W({ hx: -16, hy: -24, cx: 4, cy: -30, nx: 8, ny: -13, jaw: 1, ax: 12, ay: -14, bx: 18, by: -10, arch: 0 })], [0.1, W({ hx: -20, hy: -21, cx: 0, cy: -30, nx: 7, ny: -13, jaw: 1, ax: 12, ay: -12, bx: 18, by: -6, arch: 0 }), "out"], [0.38, W({})]];
  const WDIE = [[0, W({ hx: -17, hy: -27, cx: 3, cy: -33, nx: 6, ny: -14, jaw: 1, ax: 14, ay: -20, bx: 18, by: -14, fy: -5, gy: -8, arch: -2 })], [0.3, W({ hx: -18, hy: -10, cx: 7, cy: -10, nx: 14, ny: 2, jaw: 0.8, ax: 20, bx: 26, fx: -30, gx: -10, arch: 3 }), "in"], [0.45, W({ hx: -18, hy: -6, cx: 7, cy: -6, nx: 14, ny: 3, jaw: 0.5, ax: 22, bx: 27, fx: -32, gx: -8, arch: 2 }), "out"]];
  const wretched = (s, t, o) => {
    const p = wretchedPose(s, t, o);
    if (!o.lay) return p;
    const q = { ...p, hy: p.hy + o.lay(p.hx), cy: p.cy + o.lay(p.cx) };
    for (const k of ["a", "b", "f", "g"]) q[k + "y"] += o.lay(p[k + "x"]);
    return q;
  };
  function wretchedPose(s, t, o) {
    if (s === "idle") { const b = Math.sin(o.clock * 3.2); return W({ cy: -22 + b, hy: -23 - b * 0.5, ny: -1 + Math.sin(o.clock * 1.3) * 2, jaw: 0.2 + b * 0.1 }); }
    if (s === "sleep") return { ...COIL, jaw: 0.1, cy: COIL.cy + Math.sin(o.clock * 1.3), hy: -17 };
    if (s === "walk") return prowl(o.stride);
    if (s === "run") return gallop(o.stride);
    return play({ crouch: WIND, lunge: LUNGE, skid: SKID, swipe: SWIPE, hurt: FLINCH, die: WDIE, enter: LUNGE }[s], t);
  }

  /* ---- from a pose to joints ---- */
  function ik(a, b, l1, l2, bend) {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = clamp(Math.hypot(dx, dy), 0.01, l1 + l2 - 0.05), k = Math.hypot(dx, dy) || 1, ux = dx / k, uy = dy / k;
    const m = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - m * m)) * bend;
    return [[a[0] + ux * m - uy * h, a[1] + uy * m + ux * h], [a[0] + ux * d, a[1] + uy * d]];
  }
  function biped(p, d) {
    const r = Math.cos(p.rot), q = Math.sin(p.rot), pivot = [p.hx + 3, -17];
    const spin = ([x, y]) => (p.rot ? [pivot[0] + (x - pivot[0]) * r - (y - pivot[1]) * q, pivot[1] + (x - pivot[0]) * q + (y - pivot[1]) * r] : [x, y]);
    const hip = [p.hx, p.hy], up = (n, side = 0) => [hip[0] + Math.sin(p.ln) * n + Math.cos(p.ln) * side, hip[1] - Math.cos(p.ln) * n + Math.sin(p.ln) * side];
    const shN = up(d.torso, -3), shF = up(d.torso, 4), ankle = (x, y, a) => [x - Math.sin(a) * 5, y - Math.cos(a) * 5];
    const leg = (h, x, y, a) => { const an = ankle(x, y, a), [k, e] = ik(h, an, d.thigh, d.shin, -1); return { hip: h, knee: k, ankle: e, a }; };
    const arm = (s, x, y) => { const [e, h] = ik(s, [s[0] + x, s[1] + y], d.arm, d.fore, 1); return { sh: s, elbow: e, hand: h }; };
    const j = { hip, chest: up(d.torso * 0.6), neck: up(d.torso + 3, 1), head: up(d.torso + d.neck, 2 + d.jut), near: arm(shN, p.ax, p.ay), far: arm(shF, p.bx, p.by), nearLeg: leg(up(0, -2.5), p.fx, p.fy, p.fa), farLeg: leg(up(0, 3), p.gx, p.gy, p.ga) };
    if (p.rot) for (const k in j) { if (Array.isArray(j[k])) j[k] = spin(j[k]); else for (const q2 in j[k]) if (Array.isArray(j[k][q2])) j[k][q2] = spin(j[k][q2]); else j[k][q2] += p.rot; }
    if (p.rot) { // a roll keeps touching the ground
      const pts = [j.hip, j.chest, j.neck, j.head, j.nearLeg.knee, j.nearLeg.ankle, j.farLeg.ankle], low = Math.max(...pts.map((q) => q[1] + (q === j.head ? 14 : 5)));
      const k = Math.min(1, Math.abs(Math.sin(p.rot / 2)) * 3), up2 = -low * k;
      for (const q of new Set([j.hip, j.chest, j.neck, j.head, ...["near", "far", "nearLeg", "farLeg"].flatMap((n) => Object.values(j[n]).filter(Array.isArray))])) q[1] += up2;
    }
    j.lean = p.ln + p.rot; j.tilt = p.ln * 0.45 + p.hd + p.rot; j.sword = p.sw + p.rot;
    j.tip = [j.near.hand[0] + Math.cos(j.sword) * d.blade, j.near.hand[1] + Math.sin(j.sword) * d.blade];
    return j;
  }
  return { hero, hollowed, wretched, biped, ik, blend, clamp };
})();
