/* The Void Spirit companion, 88 x 96 pixels, about half the Wanderer's height.
   Its body is energy: bright at the edge, a starry void inside. */
SW.spirit = (() => {
  const W = 88, H = 96, FRAMES = 14;
  const { noise, hash } = SW.paint;

  function frame(i, skin) {
    const p = new SW.paint.Painter(W, H), t = i / FRAMES, ph = t * Math.PI * 2;
    const R = skin.ramp, C = 44;
    // looping noise: walk a circle through noise space
    const nx = Math.cos(ph) * 1.2, ny = Math.sin(ph) * 1.2;
    const energy = (thick, lift = 0) => (x, y, d) => {
      const n = noise(x * 0.13 + nx + 9, y * 0.11 + ny + 30) * 0.6 + noise(x * 0.27 - ny + 50, y * 0.22 + nx + 9) * 0.4;
      return 0.92 - (d / thick) * 0.85 + (n - 0.5) * 0.65 + lift - Math.max(0, d - thick) * 0.01;
    };
    const wave = (x, y) => {
      const k = Math.max(0, (y - 42) / 50);
      return [x + Math.sin(ph - y * 0.09) * 9 * k * k + Math.sin(ph * 2 - y * 0.2) * 1.5 * k, y];
    };
    const up = (x, y) => {
      const k = Math.max(0, (34 - y) / 30);
      return [x + Math.sin(ph + y * 0.16) * 3.5 * k, y + Math.sin(ph * 2 + x) * k];
    };

    // trailing wisps, then the body tapering into a curling tail
    p.warp = wave;
    p.shape([[30, 46], [23, 58], [24, 70], [18, 82, 1], [31, 72], [36, 56]], { ramp: R, shade: energy(5, -0.18) });
    p.shape([[58, 46], [65, 57], [63, 68], [70, 79, 1], [57, 71], [52, 56]], { ramp: R, shade: energy(5, -0.18) });
    p.shape([[27, 40], [30, 54], [35, 66], [38, 78], [35, 88], [28, 93, 1], [41, 92], [48, 84], [51, 72], [57, 58], [61, 42], [44, 34]], { ramp: R, shade: energy(10, -0.05) });

    // flame crest and swept horns
    p.warp = up;
    p.shape([[27, 28], [30, 16], [27, 6, 1], [36, 13], [41, 1, 1], [46, 11], [54, 4, 1], [55, 15], [62, 28], [44, 40]], { ramp: R, shade: energy(9, 0) });
    p.warp = null;
    for (const s of [1, -1]) {
      const f = (pts) => pts.map(([x, y, q]) => [C + (x - C) * s, y, q]);
      p.shape(f([[25, 32], [16, 27], [11, 17], [13, 8, 1], [18, 18], [26, 22], [32, 25]]), { ramp: SW.ramps.gold, base: s > 0 ? 0.42 : 0.34, bevel: 4, gain: 0.6,
        folds: [[f([[15, 14], [18, 17]]), 1, -0.4], [f([[14, 20], [20, 20]]), 1, -0.4], [f([[19, 27], [23, 22]]), 1, -0.4]] });
    }
    // head
    p.shape([[44, 17], [32, 20], [25, 30], [25, 41], [32, 50], [44, 54], [56, 50], [63, 41], [63, 30], [56, 20]], { ramp: R, shade: energy(11, -0.02) });
    // void mask with stars drifting in it
    p.shape([[44, 25], [34, 27], [29, 34], [31, 43], [38, 48], [44, 49], [50, 48], [57, 43], [59, 34], [54, 27]], {
      ramp: ["#04010c", "#0a0319", "#150830", R[1], R[2]], shade: (x, y, d) => 0.95 - d / 5 + (hash(x, y) > 0.965 ? 0.7 * Math.abs(Math.sin(ph / 2 + x)) : 0) });
    // eyes: blink on one frame
    for (const s of [1, -1]) {
      const f = (pts) => pts.map(([x, y, q]) => [C + (x - C) * s, y, q]);
      if (i === 5) p.line(f([[33, 38], [40, 39]]), R[5]);
      else {
        p.shape(f([[32, 34, 1], [35, 33], [40, 37], [41, 41], [37, 42], [33, 40]]), { ramp: [R[4], R[5], R[6], skin.eye], shade: (x, y, d) => d / 3.2 });
        p.line(f([[32, 34, 1], [40, 37, 1]]), R[4]);
      }
    }
    // core gem in a gold setting
    p.shape([[44, 55, 1], [38, 62, 1], [44, 70, 1], [50, 62, 1]], { ramp: SW.ramps.gold, base: 0.5, bevel: 3, gain: 0.6 });
    p.shape([[44, 58, 1], [41, 62, 1], [44, 67, 1], [47, 62, 1]], { ramp: R.slice(2), base: 0.6 + 0.15 * Math.sin(ph), bevel: 3, gain: 0.7 });
    // small floating hands
    for (const s of [1, -1]) {
      const dy = Math.round(Math.sin(ph + s) * 2), f = (pts) => pts.map(([x, y, q]) => [C + (x - C) * s, y + dy, q]);
      p.shape(f([[17, 50], [13, 55], [14, 62], [12, 68, 1], [17, 64], [18, 69, 1], [21, 63], [24, 66, 1], [24, 57], [22, 51]]), { ramp: R, shade: energy(6, 0.02) });
    }
    p.rim(0, -1, R[6], 0.35);
    p.outline("#07020f");
    return p.canvas();
  }

  return { W, H, FRAMES, frame, gem: [44, 62] };
})();
