/* The Shadow Wanderer, painted at 160 x 184 pixels. Ground line: y = 176. */
SW.wanderer = (() => {
  const W = 160, H = 184, GROUND = 176, FRAMES = 16;
  const R = SW.ramps, C = 80;
  const flip = (pts) => pts.map(([x, y, s]) => [2 * C - x, y, s]);

  function frame(i, cloak) {
    const p = new SW.paint.Painter(W, H), phase = (i / FRAMES) * Math.PI * 2;
    const breath = Math.round(0.5 - 0.5 * Math.cos(phase));
    const body = (x, y) => [x, y - (y < 98 ? breath : 0)];
    const cloth = (x, y) => {
      const k = Math.max(0, (y - 70) / 100);
      return [x + Math.sin(phase - y * 0.045 + (x > C ? 0.7 : 0)) * 4.2 * k * k, y - (y < 98 ? breath : 0)];
    };
    const both = (pts, o) => { p.shape(pts, o); p.shape(flip(pts), o); };
    const trim = (pts, hi = R.gold[4], lo = R.gold[2]) => {
      p.line(pts.map(([x, y, s]) => [x, y + 1, s]), lo, { inside: true });
      p.line(pts, hi, { inside: true });
    };

    /* ---- cloak, behind the body ---- */
    p.warp = cloth;
    p.shape([[58, 58], [46, 80], [37, 112], [30, 146], [25, 169, 1], [33, 164, 1], [37, 172, 1], [45, 165, 1], [51, 174, 1], [60, 166, 1], [70, 171, 1], [80, 165, 1],
      [91, 172, 1], [99, 166, 1], [108, 174, 1], [115, 165, 1], [122, 171, 1], [127, 163, 1], [136, 168, 1], [130, 144], [123, 112], [114, 80], [102, 58]], {
      ramp: cloak, base: 0.36, gain: 0.3, bevel: 12, grad: [0.08, -0.12],
      folds: [
        [[[52, 74], [43, 112], [35, 164]], 5, 0.28], [[[56, 82], [49, 120], [44, 164]], 4, -0.3], [[[58, 96], [55, 130], [52, 170]], 4, 0.22],
        [[[108, 74], [117, 112], [127, 162]], 4, 0.2], [[[104, 84], [111, 120], [117, 164]], 4, -0.3], [[[102, 96], [105, 130], [109, 170]], 4, 0.2],
        [[[80, 90], [80, 168]], 26, -0.35],
      ],
    });

    /* ---- legs ---- */
    p.warp = body;
    const leg = [[64, 104], [62, 120], [63, 134], [65, 150], [77, 150], [78, 132], [79, 104]];
    both(leg, { ramp: R.mail, base: 0.42, bevel: 7, gain: 0.5, grain: 0.35 });
    // greaves
    both([[63, 131], [61, 142], [63, 157], [65, 165], [76, 165], [78, 154], [78, 141], [76, 131], [70, 128, 1]], {
      ramp: R.steel, base: 0.4, bevel: 6, gain: 0.62, folds: [[[[70, 130], [70, 163]], 2, 0.3], [[[74, 134], [75, 162]], 2, -0.2]] });
    both([[62, 124], [61, 131], [66, 137], [70, 139, 1], [75, 137], [79, 131], [78, 124], [70, 120, 1]], { ramp: R.steel, base: 0.52, bevel: 5, gain: 0.6 });
    // sabatons
    both([[64, 162], [59, 169], [56, 175, 1], [76, 176, 1], [77, 162]], {
      ramp: R.steel, base: 0.36, bevel: 5, gain: 0.6, folds: [[[[60, 168], [77, 168]], 1.5, -0.35], [[[58, 172], [77, 172]], 1.5, -0.35]] });
    for (const f of [(q) => q, flip]) {
      trim(f([[62, 131], [66, 136], [70, 138, 1], [75, 136], [78, 131]]));
      trim(f([[64, 163], [70, 160, 1], [77, 163]]));
      const [[gx, gy]] = f([[70, 130]]);
      p.dot(gx, gy, R.gold[5]).dot(gx - 1, gy, R.gold[3]).dot(gx, gy + 1, R.gold[3]);
    }

    /* ---- tabard and tassets ---- */
    p.warp = cloth;
    p.shape([[66, 92, 1], [63, 118], [62, 143, 1], [67, 140, 1], [71, 149, 1], [76, 143, 1], [80, 153, 1], [85, 143, 1], [89, 149, 1], [93, 140, 1], [98, 143, 1], [97, 118], [94, 92, 1]], {
      ramp: cloak, base: 0.5, bevel: 5, gain: 0.35, grad: [0.05, -0.18],
      folds: [[[[70, 98], [67, 140]], 3, -0.24], [[[90, 98], [93, 140]], 3, -0.24], [[[75, 104], [74, 142]], 2.5, 0.18], [[[86, 104], [87, 142]], 2.5, 0.14]] });
    trim([[65, 97, 1], [64, 118], [63, 139]], R.gold[3], R.gold[1]);
    trim([[95, 97, 1], [96, 118], [97, 139]], R.gold[3], R.gold[1]);
    // embroidered crescent and eye
    p.shape([[84, 106, 1], [77, 109], [75, 116], [78, 123], [85, 125, 1], [80, 121], [79, 115], [80, 110]], { ramp: R.gold, base: 0.55, bevel: 2, gain: 0.5 });
    p.shape([[80, 128, 1], [77, 134, 1], [80, 141, 1], [83, 134, 1]], { ramp: R.gold, base: 0.5, bevel: 3, gain: 0.6 });
    p.dot(84, 115, R.gold[5]).dot(84, 114, R.gold[3]).dot(84, 116, R.gold[3]).dot(83, 115, R.gold[3]).dot(85, 115, R.gold[3]);
    p.warp = body;
    both([[61, 90, 1], [55, 104], [54, 117, 1], [62, 121, 1], [69, 114, 1], [71, 92, 1]], {
      ramp: R.steel, base: 0.38, bevel: 5, gain: 0.55, folds: [[[[56, 101], [71, 104]], 1.6, -0.45], [[[54, 110], [70, 112]], 1.6, -0.45]] });
    trim([[54, 116, 1], [62, 120, 1], [69, 113, 1]]);
    trim(flip([[54, 116, 1], [62, 120, 1], [69, 113, 1]]));

    /* ---- torso ---- */
    p.shape([[60, 56], [59, 72], [63, 90, 1], [97, 90, 1], [101, 72], [100, 56]], { ramp: R.mail, base: 0.42, bevel: 8, gain: 0.45, grain: 0.4 });
    p.shape([[61, 56], [60, 68], [64, 80], [73, 86], [80, 89, 1], [87, 86], [96, 80], [100, 68], [99, 56]], {
      ramp: R.steel, base: 0.42, bevel: 9, gain: 0.6,
      folds: [[[[80, 58], [80, 88]], 2, 0.3], [[[83, 60], [83, 86]], 2.5, -0.25], [[[62, 73], [72, 79], [80, 80]], 1.8, -0.35], [[[98, 73], [88, 79], [80, 80]], 1.8, -0.35]] });
    trim([[62, 74], [70, 80], [80, 83, 1], [90, 80], [98, 74]]);
    trim([[66, 60], [72, 69], [80, 73, 1], [88, 69], [94, 60]], R.gold[3], R.gold[1]);
    // belts
    p.shape([[61, 88, 1], [61, 95, 1], [99, 95, 1], [99, 88, 1]], { ramp: R.leather, base: 0.5, bevel: 3, gain: 0.4 });
    trim([[61, 88, 1], [99, 88, 1]], R.gold[3], R.leather[2]);
    p.shape([[74, 86, 1], [72, 92], [75, 98, 1], [85, 98, 1], [88, 92], [86, 86, 1]], { ramp: R.gold, base: 0.45, bevel: 4, gain: 0.6 });
    p.shape([[80, 88, 1], [77, 92, 1], [80, 96, 1], [83, 92, 1]], { ramp: cloak, base: 0.8, bevel: 3, gain: 0.5 });
    p.shape([[91, 95], [90, 102], [97, 104], [100, 96]], { ramp: R.leather, base: 0.5, bevel: 3 });
    p.dot(95, 98, R.gold[4]).dot(95, 99, R.gold[2]);

    /* ---- arms ---- */
    // his right arm (left on screen) reaches out to the sword grip
    p.shape([[52, 64], [45, 76], [42, 86], [49, 90], [56, 80], [61, 68]], { ramp: R.mail, base: 0.45, bevel: 6, gain: 0.5, grain: 0.35 });
    p.shape([[44, 82], [36, 88], [30, 95], [34, 102], [43, 98], [51, 90], [51, 84]], {
      ramp: R.steel, base: 0.44, bevel: 5, gain: 0.62, folds: [[[[37, 87], [41, 98]], 1.5, -0.4]] });
    trim([[44, 82], [47, 88], [50, 91]]);
    // his left arm hangs, palm open with a flame of void magic
    p.shape([[108, 64], [115, 76], [118, 88], [111, 90], [104, 80], [100, 68]], { ramp: R.mail, base: 0.36, bevel: 6, gain: 0.5, grain: 0.35 });
    p.shape([[112, 82], [119, 84], [124, 94], [126, 103], [118, 106], [112, 98], [109, 88]], {
      ramp: R.steel, base: 0.38, bevel: 5, gain: 0.6, folds: [[[[112, 94], [123, 90]], 1.5, -0.35]] });
    trim([[110, 87], [115, 85], [119, 84]]);
    p.shape([[117, 103], [117, 110], [121, 114], [126, 115], [131, 112], [130, 108], [127, 103]], { ramp: R.mail, base: 0.55, bevel: 4, gain: 0.55 });
    p.line([[120, 113], [122, 118]], R.mail[3]).line([[123, 114], [126, 119]], R.mail[3]).line([[127, 113], [130, 117]], R.mail[2]);

    /* ---- pauldrons: three layered plates each ---- */
    const plate = (dy, dx, o) => [[62, 53 + dy], [53 + dx, 53 + dy], [45 + dx, 60 + dy], [42 + dx, 69 + dy, 1], [50 + dx, 68 + dy], [58, 66 + dy], [64, 62 + dy]];
    for (const [dy, dx] of [[9, 2], [4, 1], [-1, 0]]) {
      const o = { ramp: R.steel, base: dy < 0 ? 0.5 : 0.38, bevel: 7, gain: 0.62 };
      both(plate(dy, dx), o);
      const rim = [[42 + dx, 68 + dy, 1], [50 + dx, 67 + dy], [58, 65 + dy]];
      trim(rim);
      trim(flip(rim));
    }
    both([[46, 60], [42, 51], [37, 40, 1], [47, 47], [55, 53]], { ramp: R.steel, base: 0.46, bevel: 4, gain: 0.65 }); // spikes
    both([[55, 53], [52, 47], [50, 39, 1], [57, 46], [61, 52]], { ramp: R.steel, base: 0.4, bevel: 3, gain: 0.6 });
    for (const f of [(q) => q, flip]) {
      const [[gx, gy]] = f([[53, 58]]);
      p.dot(gx, gy, R.gold[5]).dot(gx + 1, gy, R.gold[3]).dot(gx, gy + 1, R.gold[2]).dot(gx - 1, gy, R.gold[3]).dot(gx, gy - 1, R.gold[4]);
    }

    /* ---- sword, planted point-down ---- */
    p.shape([[27, 104, 1], [27.4, 160, 1], [31, 175, 1], [34.6, 160, 1], [35, 104, 1]], {
      ramp: R.steel, shade: (x) => (x < 30 ? 0.82 : x < 31 ? 0.3 : x < 33 ? 0.5 : 0.36), dither: 0.5 });
    p.shape([[17, 103, 1], [19, 99], [31, 101], [43, 99], [45, 103, 1], [41, 104], [31, 107], [21, 104]], { ramp: R.gold, base: 0.5, bevel: 3, gain: 0.6 });
    p.shape([[29, 80, 1], [29, 101, 1], [33, 101, 1], [33, 80, 1]], { ramp: R.leather, base: 0.5, bevel: 2 });
    for (const y of [82, 85, 98]) p.line([[29, y, 1], [32, y + 1, 1]], R.gold[3]);
    p.shape([[31, 72, 1], [27, 77, 1], [31, 82, 1], [35, 77, 1]], { ramp: R.gold, base: 0.5, bevel: 3, gain: 0.6 });
    p.dot(31, 77, "#c79bff").dot(30, 77, "#8a4dff").dot(31, 76, "#f3e6ff");
    p.shape([[27, 87], [26, 94], [29, 98], [35, 98], [38, 93], [36, 87], [31, 86]], {
      ramp: R.mail, base: 0.62, bevel: 4, gain: 0.55, folds: [[[[26, 90], [35, 90]], 1.2, -0.4], [[[26, 94], [35, 94]], 1.2, -0.4]] });

    /* ---- mantle over the shoulders ---- */
    p.shape([[63, 46], [55, 53], [54, 61, 1], [62, 62], [68, 69, 1], [74, 67], [80, 75, 1], [86, 67], [92, 69, 1], [98, 62], [106, 61, 1], [105, 53], [97, 46]], {
      ramp: cloak, base: 0.46, bevel: 7, gain: 0.45,
      folds: [[[[64, 49], [73, 60], [79, 66]], 2.5, -0.35], [[[96, 49], [87, 60], [81, 66]], 2.5, -0.35], [[[59, 55], [68, 63]], 2, 0.2], [[[100, 55], [92, 63]], 2, 0.12]] });
    trim([[54, 60, 1], [62, 61], [68, 68, 1], [74, 66], [80, 74, 1], [86, 66], [92, 68, 1], [98, 61], [106, 60, 1]], R.gold[3], R.gold[1]);

    /* ---- hood ---- */
    const head = (pts) => pts.map(([x, y, s]) => [C + (x - C) * 0.88, 60 + (y - 60) * 0.88, s]);
    p.shape(head([[84, 6, 1], [76, 10], [67, 20], [61, 33], [59, 46], [63, 56], [72, 61], [80, 66, 1], [88, 61], [97, 56], [101, 46], [99, 33], [94, 21], [89, 13]]), {
      ramp: cloak, base: 0.46, bevel: 9, gain: 0.52, grad: [0.14, -0.1],
      folds: [[head([[83, 8], [71, 23], [64, 40], [66, 55]]), 3, 0.2], [head([[85, 9], [91, 22], [92, 32]]), 3, -0.2], [head([[86, 12], [96, 30], [97, 48]]), 2.5, 0.12],
        [head([[62, 46], [70, 58]]), 2, -0.3], [head([[98, 46], [90, 58]]), 2, -0.3], [head([[77, 13], [80, 24]]), 2, -0.22]] });
    const opening = head([[81, 23, 1], [73, 28], [69, 37], [70, 48], [75, 56], [80, 60, 1], [85, 56], [90, 48], [91, 37], [88, 28]]);
    p.shape(opening.map(([x, y, s]) => [C + (x - C) * 1.2, 43 + (y - 43) * 1.12, s]), { ramp: cloak, base: 0.62, bevel: 3, gain: 0.5 });
    p.shape(opening, { ramp: ["#020106", "#05030b", "#0a0713"], base: 0.3, bevel: 6, gain: 0.3 });
    // the partly hidden face: only jaw, lips and nose catch any light
    const skin = ["#07040d", "#150d20", "#2a1c3a", "#463154", "#6a4d70"];
    p.shape([[74, 43], [74, 50], [77, 55], [80, 57], [83, 55], [86, 50], [86, 43]], {
      ramp: skin, base: 0.42, bevel: 5, gain: 0.5, grad: [-0.4, 0.32], folds: [[[[80, 43], [80, 48]], 1.5, 0.35], [[[78, 52], [82, 52]], 1.2, -0.45]] });
    trim(opening.slice(0, 6), R.gold[4], R.gold[2]);
    trim([...opening.slice(5), opening[0]], R.gold[3], R.gold[1]);
    // eyes
    for (const [ex, s] of [[74, 1], [86, -1]]) {
      p.dot(ex, 41, "#5e28b0").dot(ex + s, 42, "#d9b8ff").dot(ex + 2 * s, 43, "#ffffff").dot(ex + 3 * s, 43, "#a35cff");
      p.dot(ex + s, 43, "#8a45ff").dot(ex + s, 41, "#6a2fc4").dot(ex + 2 * s, 44, "#4b1d91").dot(ex + 2 * s, 42, "#b67bff").dot(ex + 3 * s, 44, "#3a1670");
    }
    // brooch
    p.shape([[80, 60, 1], [75, 66, 1], [80, 73, 1], [85, 66, 1]], { ramp: R.gold, base: 0.5, bevel: 3, gain: 0.6 });
    p.shape([[80, 63, 1], [77, 66, 1], [80, 70, 1], [83, 66, 1]], { ramp: ["#2a0b5c", "#5a25b8", "#a35cff", "#eedcff"], base: 0.55, bevel: 3, gain: 0.7 });

    p.warp = null;
    p.rim(-1, 0, "#aeb6ff", 0.55, 170);
    p.rim(1, 0, "#a566ff", 0.6, 170);
    p.outline("#030208");
    return p.canvas();
  }

  // Head and shoulders, for the profile card
  function portrait(cloak) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    c.getContext("2d").drawImage(frame(0, cloak), 48, 6, 64, 64, 0, 0, 64, 64);
    return c.toDataURL();
  }

  // Runes that glow along the blade, and light in the eyes and gems
  function runes() {
    const p = new SW.paint.Painter(W, H), glyphs = ["101010111", "110011110", "011110011", "111010101"];
    glyphs.forEach((g, i) => [...g].forEach((on, k) => on === "1" && p.px(30 + (k % 3), 114 + i * 11 + ((k / 3) | 0) * 2, "#ffffff")));
    for (const [x, y] of [[31, 77], [80, 66], [80, 92], [76, 43], [84, 43], [75, 42], [85, 42]]) p.px(x, y, "#ffffff");
    return p.canvas();
  }

  return { portrait, runes, W, H, GROUND, FRAMES, frame, eyes: [[76, 43], [84, 43]], palm: [126, 110] };
})();
