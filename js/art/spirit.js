/* The Void Spirit companion, 120 x 124 pixels, about half the Wanderer's height.
   Its body is energy: bright at the edge, a starry void inside, trailing sheer veils. */
SW.spirit = (() => {
  const W = 120, H = 124, C = 60, FRAMES = 24;
  const { noise, hash } = SW.paint;
  const mirror = (s) => (pts) => pts.map(([x, y, q]) => [C + (x - C) * s, y, q]);

  function frame(i, skin) {
    const p = new SW.paint.Painter(W, H), t = i / FRAMES, ph = t * Math.PI * 2, R = skin.ramp;
    const nx = Math.cos(ph) * 1.3, ny = Math.sin(ph) * 1.3; // looping noise: walk a circle through noise space
    const energy = (thick, lift = 0) => (x, y, d) => {
      const n = noise(x * 0.12 + nx + 9, y * 0.1 + ny + 30) * 0.6 + noise(x * 0.26 - ny + 50, y * 0.21 + nx + 9) * 0.4;
      const star = d > thick * 0.8 && hash(x, y) > 0.975 ? 0.55 * Math.abs(Math.sin(ph / 2 + x)) : 0;
      return 0.94 - (d / thick) * 0.88 + (n - 0.5) * 0.7 + lift + star;
    };
    // a ribbon that swims: base point, length, width, lean, phase
    const ribbon = (x, y, len, w, lean, off, o) => {
      const a = [], b = [];
      for (let k = 0; k <= 7; k++) {
        const u = k / 7, cx = x + lean * u + Math.sin(ph - u * 4.4 + off) * 9 * u + Math.sin(ph * 2 - u * 7 + off) * 2 * u, cy = y + len * u, ww = w * (1 - u) ** 0.7 * (1 + 0.35 * Math.sin(u * 5 + off));
        if (k === 7) a.push([cx, cy + 3, 1]);
        else { a.push([cx - ww, cy]); b.unshift([cx + ww, cy]); }
      }
      p.shape([...a, ...b], { ramp: R, ...o });
    };

    // sheer veils behind, then the solid robe
    ribbon(40, 56, 48, 6, -20, 0.4, { shade: energy(5, -0.22), alpha: 0.5 });
    ribbon(80, 56, 46, 6, 20, 2.2, { shade: energy(5, -0.22), alpha: 0.5 });
    ribbon(48, 62, 54, 8, -11, 1.2, { shade: energy(6, -0.12), alpha: 0.75 });
    ribbon(72, 62, 50, 8, 12, 3.1, { shade: energy(6, -0.12), alpha: 0.75 });
    ribbon(60, 60, 60, 13, 0, 2, { shade: energy(9, -0.04) });
    p.shape([[42, 52], [40, 62], [46, 74], [52, 82, 1], [60, 86], [68, 82, 1], [74, 74], [80, 62], [78, 52], [60, 46]], { ramp: R, shade: energy(11, -0.06) });
    for (const s of [1, -1]) p.shape(mirror(s)([[40, 54], [34, 64], [37, 72], [33, 80, 1], [44, 74], [50, 64], [50, 54]]), { ramp: R, shade: energy(6, 0.02) }); // shoulder petals

    // crown of flame
    p.warp = (x, y) => { const k = Math.max(0, (40 - y) / 34); return [x + Math.sin(ph + y * 0.15) * 4 * k + Math.sin(ph * 2 + y * 0.3) * 1.4 * k, y + Math.sin(ph * 2 + x * 0.6) * 1.8 * k]; };
    p.shape([[40, 36], [40, 26], [35, 14, 1], [46, 21], [49, 7, 1], [56, 16], [61, 5, 1], [65, 17], [72, 8, 1], [74, 21], [85, 14, 1], [80, 26], [80, 36], [60, 48]], { ramp: R, shade: energy(9, 0.03) });
    p.warp = null;

    // swept horns with gold rings
    for (const s of [1, -1]) {
      const f = mirror(s);
      p.shape(f([[42, 40], [31, 37], [22, 28], [18, 15], [21, 4, 1], [25, 17], [33, 27], [44, 31]]), { ramp: SW.ramps.bone, base: s > 0 ? 0.56 : 0.46, bevel: 5, gain: 0.62,
        folds: [[[20, 14], [25, 16]], [[21, 21], [28, 20]], [[25, 28], [32, 25]]].map((l) => [f(l), 1, -0.3]) });
      p.shape(f([[29, 36, 1], [34, 26, 1], [37, 28, 1], [33, 38, 1]]), { ramp: SW.ramps.gold, base: s > 0 ? 0.56 : 0.46, bevel: 2, gain: 0.6 });
      p.shape(f([[20, 7, 1], [18, 13, 1], [24, 13, 1]]), { ramp: SW.ramps.gold, base: 0.6, bevel: 2 });
    }
    // head and the void inside it
    p.shape([[60, 26], [47, 29], [40, 39], [40, 50], [47, 60], [60, 66, 1], [73, 60], [80, 50], [80, 39], [73, 29]], { ramp: R, shade: energy(10, 0.02) });
    p.shape([[60, 33], [49, 35], [44, 43], [46, 53], [53, 59], [60, 62, 1], [67, 59], [74, 53], [76, 43], [71, 35]], {
      ramp: ["#03010a", "#070214", "#100626", R[0], R[1], R[2]], shade: (x, y, d) => 0.9 - d / 5 + (hash(x, y) > 0.96 ? 0.8 * Math.abs(Math.sin(ph / 2 + x)) : 0) });
    // gold circlet
    p.line([[44, 33], [52, 30], [60, 34, 1], [68, 30], [76, 33]], SW.ramps.gold[4], { inside: true }).line([[44, 34], [52, 31], [60, 35, 1], [68, 31], [76, 34]], SW.ramps.gold[2], { inside: true });
    p.shape([[60, 29, 1], [57, 33, 1], [60, 38, 1], [63, 33, 1]], { ramp: R.slice(2), base: 0.6, bevel: 2, gain: 0.6 });
    // core gem in its setting
    p.shape([[60, 66, 1], [52, 75, 1], [60, 86, 1], [68, 75, 1]], { ramp: SW.ramps.gold, base: 0.5, bevel: 3, gain: 0.62 });
    p.shape([[60, 69, 1], [55.5, 75, 1], [60, 82, 1], [64.5, 75, 1]], { ramp: R.slice(1), base: 0.62 + 0.14 * Math.sin(ph), bevel: 3, gain: 0.7 });
    // free-floating hands
    for (const s of [1, -1]) {
      const dy = Math.sin(ph + s) * 2.4, f = (pts) => mirror(s)(pts).map(([x, y, q]) => [x, y + dy, q]);
      p.shape(f([[30, 62], [25, 67], [25, 74], [21, 81, 1], [27, 78], [27, 85, 1], [31, 79], [33, 84, 1], [35, 77], [37, 78, 1], [37, 68], [35, 63]]), { ramp: R, shade: energy(6, 0.05) });
      p.shape(f([[27, 64, 1], [36, 63, 1], [36, 67, 1], [27, 68, 1]]), { ramp: SW.ramps.gold, base: 0.5, bevel: 2 });
    }
    p.rim(0, -1, R[6], 0.4);
    p.outline("#07020f");
    return p.canvas();
  }

  // Eyes are a separate layer, so it can blink and smile at any moment
  function eyes(mood, skin) {
    const p = new SW.paint.Painter(W, H), R = skin.ramp;
    for (const s of [1, -1]) {
      const f = mirror(s);
      if (mood === "blink") p.line(f([[47, 48], [51, 50], [56, 49]]), R[5], { width: 1 });
      else if (mood === "joy") { p.line(f([[46, 50], [51, 44], [57, 50]]), R[6]).line(f([[46, 51], [51, 45], [57, 51]]), R[5]).line(f([[46, 52], [51, 46], [57, 52]]), R[4]); }
      else {
        p.shape(f([[46, 42, 1], [50, 42], [57, 48], [56, 52], [51, 53], [47, 49]]), { ramp: [R[4], R[5], R[6], skin.eye], shade: (x, y, d) => d / 3 });
        p.line(f([[45, 41, 1], [57, 47, 1]]), R[4]);
      }
    }
    return p.canvas();
  }

  // Broken rune shard that circles the spirit
  function shard(i, skin) {
    const p = new SW.paint.Painter(11, 15), pts = [[[5, 0, 1], [2, 6, 1], [5, 14, 1], [9, 5, 1]], [[4, 1, 1], [1, 8, 1], [6, 13, 1], [8, 7, 1]], [[6, 1, 1], [3, 5, 1], [4, 12, 1], [8, 9, 1]]][i % 3];
    p.shape(pts, { ramp: skin.ramp.slice(1), base: 0.62, bevel: 3, gain: 0.7 }).line([[5, 4], [5, 10]], skin.ramp[6]);
    return p.outline("#07020f").canvas();
  }

  return { W, H, C, CY: 58, FRAMES, frame, eyes, shard };
})();
