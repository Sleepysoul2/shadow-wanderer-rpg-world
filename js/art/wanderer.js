/* The Shadow Wanderer, painted at 228 x 208 pixels. Shapes use a 160-wide sheet that is
   shifted by (OX, OY), leaving room for the cloak to blow. Feet stand at GROUND. */
SW.wanderer = (() => {
  const W = 228, H = 208, OX = 20, OY = 12, FRAMES = 24, SURGE = 12;
  const R = SW.ramps, C = 80;
  const tall = (y) => (y > 92 ? 92 + (y - 92) * 1.13 : y); // longer legs than the sheet
  const GROUND = Math.round(tall(176)) + OY;
  const flip = (pts) => pts.map(([x, y, s]) => [2 * C - x, y, s]);

  /* t: 0..1 through the idle loop. surge: 0..1, how hard magic is lifting the cloak. */
  function paint(t, cloak, surge = 0) {
    const p = new SW.paint.Painter(W, H), ph = t * Math.PI * 2;
    // breathing: head, shoulders and waist rise a little after one another
    const lift = (y) => (y < 104 ? (1 - Math.max(0, y - 60) / 70) * (1 + surge) * (0.9 - 0.9 * Math.cos(ph - y * 0.012)) : 0);
    const body = (x, y) => [x + OX, tall(y) + OY - lift(y)];
    const cloth = (x, y) => {
      const k = Math.max(0, (y - 64) / 110), side = (x - C) / 50;
      const sway = Math.sin(ph - y * 0.05 + side * 0.9) * 4.6 * k * k + Math.sin(ph * 2 - y * 0.09 - side * 2) * 1.6 * k * k;
      return [x + OX + sway + 7 * k * k + side * surge * 24 * k, tall(y) + OY - lift(y) - surge * 20 * k * k * Math.abs(side) + Math.sin(ph * 2 + x * 0.12) * 1.1 * k * k];
    };
    const both = (pts, o) => { p.shape(pts, o); p.shape(flip(pts), o); };
    const trim = (pts, hi = R.gold[4], lo = R.gold[1]) => {
      p.line(pts.map(([x, y, s]) => [x, y + 1, s]), lo, { inside: true });
      p.line(pts, hi, { inside: true });
    };
    const gem = (x, y, r, ramp = R.crystal) => {
      p.shape([[x, y - r - 2, 1], [x - r - 2, y, 1], [x, y + r + 2, 1], [x + r + 2, y, 1]], { ramp: R.gold, base: 0.5, bevel: 2, gain: 0.6 });
      p.shape([[x, y - r, 1], [x - r, y, 1], [x, y + r, 1], [x + r, y, 1]], { ramp, base: 0.6, bevel: 2, gain: 0.7 });
    };
    const steel = (base, bevel = 6, folds = []) => ({ ramp: R.steel, base, bevel, gain: 0.66, folds, dither: 0.6 });

    /* ---- scarf ends streaming behind ---- */
    const stream = (y0, len, th, off, drop) => {
      const top = [], bot = [];
      for (let i = 0; i <= 8; i++) {
        const k = i / 8, x = 98 + k * len * (1 + surge * 0.3), y = y0 + k * drop * (1 - surge * 0.8) + Math.sin(ph - k * 6 + off) * 11 * k + Math.sin(ph * 2 - k * 8 + off) * 2.5 * k;
        top.push([x, y - th * (1 - k * 0.75)]);
        bot.unshift([x - (i === 8 ? 5 : 0), y + th * (1 - k * 0.55), i === 8 ? 1 : 0]);
      }
      p.warp = body;
      p.shape([...top, ...bot], { ramp: cloak, base: 0.46, bevel: 4, gain: 0.5, folds: [[top.map(([x, y], i) => [x, y + th * 0.9 * (1 - i / 12)]), 2, -0.22]] });
      p.line(top.map(([x, y]) => [x, y + 1]), R.gold[3], { inside: true });
    };
    stream(58, 72, 9, 0, 16);
    stream(66, 58, 7, 1.7, 44);

    /* ---- cloak: outside, then the lighter lining, then torn edges ---- */
    p.warp = cloth;
    p.shape([[58, 54], [44, 76], [33, 108], [25, 142], [17, 168, 1], [25, 161, 1], [29, 173, 1], [36, 164, 1], [44, 177, 1], [52, 166, 1], [61, 174, 1], [70, 166, 1], [80, 172, 1],
      [90, 165, 1], [99, 175, 1], [107, 166, 1], [116, 178, 1], [124, 166, 1], [131, 174, 1], [135, 163, 1], [145, 169, 1], [138, 142], [128, 108], [116, 76], [102, 54]], {
      ramp: cloak, base: 0.42, gain: 0.34, bevel: 13, grad: [0.08, -0.1], dither: 0.7,
      folds: [
        [[[50, 70], [40, 108], [28, 160]], 5, 0.3], [[[54, 78], [45, 118], [38, 162]], 3.5, -0.34], [[[58, 88], [52, 128], [47, 172]], 3.5, 0.26], [[[60, 100], [58, 134], [57, 170]], 3, -0.26],
        [[[110, 70], [122, 108], [136, 160]], 5, 0.26], [[[106, 80], [115, 120], [124, 164]], 3.5, -0.34], [[[102, 92], [108, 130], [114, 172]], 3.5, 0.24], [[[99, 104], [102, 134], [103, 168]], 3, -0.26],
        [[[80, 90], [80, 168]], 24, -0.34],
      ],
    });
    trim([[45, 76], [34, 108], [26, 142], [20, 162]], R.gold[3]);
    trim([[115, 76], [127, 108], [137, 142], [142, 163]], R.gold[2]);
    for (const [x, y] of [[36, 146], [49, 152], [118, 148], [129, 154], [110, 160]]) p.shape([[x, y - 4, 1], [x - 1.6, y + 1], [x, y + 5, 1], [x + 1.6, y]], { ramp: ["#040209", "#07040f"], base: 0.4 }); // tears

    /* ---- legs ---- */
    p.warp = body;
    both([[64, 104], [61, 120], [63, 134], [65, 150], [77, 150], [78, 132], [79, 104]], { ramp: R.mail, base: 0.44, bevel: 7, gain: 0.5, grain: 0.4 });
    both([[62, 131], [60, 143], [62, 156], [64, 166], [76, 166], [78, 154], [78, 141], [76, 131], [70, 127, 1]], steel(0.42, 6, [[[[70, 130], [70, 164]], 1.8, 0.34], [[[74, 134], [75, 162]], 2, -0.24], [[[62, 148], [70, 152], [78, 148]], 1.2, -0.4], [[[63, 157], [70, 161], [77, 157]], 1.2, -0.4]]));
    both([[60, 123], [59, 131], [64, 138], [70, 142, 1], [76, 138], [80, 131], [79, 123], [70, 117, 1]], steel(0.52, 5));
    both([[60, 128, 1], [54, 124, 1], [58, 132, 1]], steel(0.5, 2)); // knee fins
    both([[64, 163], [59, 169], [54, 176, 1], [77, 177, 1], [77, 163]], steel(0.4, 5, [[[[60, 168], [77, 167]], 1.3, -0.4], [[[57, 172], [77, 171]], 1.3, -0.4]]));
    for (const f of [(q) => q, flip]) {
      trim(f([[60, 131], [64, 137], [70, 141, 1], [76, 137], [79, 131]]));
      trim(f([[64, 164], [70, 160, 1], [77, 164]]));
      trim(f([[62, 146], [70, 150, 1], [78, 146]]), R.gold[3]);
      const [[gx, gy]] = f([[70, 130]]);
      gem(gx, gy, 1.6);
    }

    /* ---- tabard and tassets ---- */
    p.warp = (x, y) => { const [a, b] = cloth(x, y), k = Math.max(0, (y - 92) / 60); return [x + OX + (a - x - OX) * 0.55 * k, b]; };
    p.shape([[66, 92, 1], [62, 118], [60, 144, 1], [65, 140, 1], [69, 151, 1], [74, 144, 1], [80, 157, 1], [86, 144, 1], [91, 151, 1], [95, 140, 1], [100, 144, 1], [98, 118], [94, 92, 1]], {
      ramp: cloak, base: 0.56, bevel: 5, gain: 0.36, grad: [0.05, -0.16],
      folds: [[[[70, 98], [66, 142]], 2.6, -0.28], [[[90, 98], [94, 142]], 2.6, -0.28], [[[75, 104], [73, 146]], 2.2, 0.2], [[[86, 104], [87, 146]], 2.2, 0.16]] });
    trim([[65, 97, 1], [63, 118], [62, 141]], R.gold[3]);
    trim([[95, 97, 1], [97, 118], [98, 141]], R.gold[3]);
    p.shape([[84, 105, 1], [76, 108], [73, 116], [76, 125], [84, 128, 1], [79, 123], [78, 116], [79, 110]], { ramp: R.gold, base: 0.58, bevel: 2, gain: 0.5 });
    gem(85, 116, 1.6);
    p.shape([[80, 131, 1], [77, 138, 1], [80, 148, 1], [83, 138, 1]], { ramp: R.gold, base: 0.52, bevel: 3, gain: 0.6 });
    p.warp = body;
    const tasset = [[62, 90, 1], [53, 103], [50, 119, 1], [59, 125, 1], [69, 116, 1], [72, 92, 1]];
    both(tasset, steel(0.42, 5, [[[[54, 101], [71, 104]], 1.4, -0.5], [[[51, 111], [70, 113]], 1.4, -0.5]]));
    for (const f of [(q) => q, flip]) {
      trim(f([[51, 118, 1], [59, 124, 1], [69, 115, 1]]));
      trim(f([[55, 101], [63, 105], [71, 103]]), R.gold[3]);
      trim(f([[53, 110], [61, 115], [70, 112]]), R.gold[3]);
    }

    /* ---- torso ---- */
    p.shape([[60, 56], [59, 72], [63, 91, 1], [97, 91, 1], [101, 72], [100, 56]], { ramp: R.mail, base: 0.42, bevel: 8, gain: 0.45, grain: 0.4 });
    for (const y of [85, 80]) p.shape([[63, y - 4, 1], [64, y + 4], [80, y + 9, 1], [96, y + 4], [97, y - 4, 1]], steel(0.4, 4));
    p.shape([[60, 56], [59, 67], [63, 77], [71, 82], [80, 85, 1], [89, 82], [97, 77], [101, 67], [100, 56]], steel(0.46, 9,
      [[[[80, 58], [80, 84]], 1.8, 0.34], [[[83, 60], [83, 82]], 2.4, -0.24], [[[62, 71], [71, 76], [78, 77]], 1.4, -0.32], [[[98, 71], [89, 76], [82, 77]], 1.4, -0.32]]));
    trim([[63, 77], [71, 82], [80, 85, 1], [89, 82], [97, 77]]);
    trim([[64, 86], [80, 92, 1], [96, 86]], R.gold[3]);
    for (const f of [(q) => q, flip]) { // engraved scrolls
      p.line(f([[64, 64], [68, 70], [74, 71], [75, 67], [71, 66]]), R.gold[3], { inside: true });
      p.line(f([[66, 74], [72, 77], [77, 75]]), R.gold[2], { inside: true });
    }
    p.shape([[60, 89, 1], [60, 97, 1], [100, 97, 1], [100, 89, 1]], { ramp: R.leather, base: 0.52, bevel: 3, gain: 0.45 });
    trim([[60, 89, 1], [100, 89, 1]], R.gold[3], R.leather[2]);
    for (const x of [63, 67, 92, 96]) p.dot(x, 93, R.gold[4]).dot(x, 94, R.gold[2]);
    p.shape([[73, 86, 1], [71, 93], [74, 100, 1], [86, 100, 1], [89, 93], [87, 86, 1]], { ramp: R.gold, base: 0.45, bevel: 4, gain: 0.62 });
    p.shape([[80, 88, 1], [76, 93, 1], [80, 98, 1], [84, 93, 1]], { ramp: R.crystal, base: 0.58, bevel: 3, gain: 0.6 });
    p.shape([[92, 96], [90, 104], [94, 108], [100, 106], [101, 97]], { ramp: R.leather, base: 0.56, bevel: 4, gain: 0.6 });
    p.line([[91, 100], [100, 100]], R.leather[1], { inside: true }).dot(96, 101, R.gold[5]).dot(96, 102, R.gold[3]);
    trim([[66, 97], [61, 103], [66, 108], [73, 103]], R.steel[6], R.steel[2]); // belt chain

    /* ---- arms ---- */
    p.shape([[52, 64], [45, 76], [41, 87], [49, 91], [56, 80], [61, 68]], { ramp: R.mail, base: 0.46, bevel: 6, gain: 0.5, grain: 0.35 });
    p.shape([[44, 81], [35, 87], [28, 95], [33, 103], [43, 99], [52, 91], [52, 84]], steel(0.48, 5, [[[[36, 87], [41, 99]], 1.3, -0.42], [[[31, 92], [36, 102]], 1.3, -0.42]]));
    p.shape([[47, 80, 1], [40, 74, 1], [42, 85, 1]], steel(0.55, 2)); // elbow spike
    trim([[44, 81], [48, 87], [52, 91]]);
    trim([[29, 95], [32, 99], [34, 103]], R.gold[3]);
    const palm = -surge * 14;
    p.shape([[108, 64], [115, 76], [119, 88 + palm * 0.3], [111, 91 + palm * 0.3], [104, 80], [100, 68]], { ramp: R.mail, base: 0.4, bevel: 6, gain: 0.5, grain: 0.35 });
    p.shape([[111, 81], [120, 83 + palm * 0.3], [126, 93 + palm * 0.6], [128, 104 + palm], [118, 107 + palm], [111, 98 + palm * 0.6], [108, 88]], steel(0.44, 5, [[[[111, 93 + palm * 0.5], [125, 90 + palm * 0.5]], 1.3, -0.38], [[[115, 101 + palm * 0.8], [128, 98 + palm * 0.8]], 1.3, -0.38]]));
    p.shape([[116, 80, 1], [124, 74, 1], [121, 86, 1]], steel(0.5, 2));
    trim([[109, 87], [115, 85], [121, 84 + palm * 0.3]]);
    p.shape([[116, 104 + palm], [116, 111 + palm], [120, 115 + palm], [127, 116 + palm], [133, 112 + palm], [132, 108 + palm], [128, 104 + palm]], { ramp: R.steel, base: 0.42, bevel: 4, gain: 0.6 });
    for (const [x, y, a, b] of [[118, 113, 119, 120], [122, 115, 124, 122], [126, 115, 130, 121], [131, 111, 136, 115]]) p.line([[x, y + palm], [a, b + palm]], R.steel[4], { width: 2 }).dot(a, b + palm, R.steel[6]);

    /* ---- pauldrons: four engraved plates and a horned crest ---- */
    const plate = (dy, dx) => [[63, 53 + dy], [52 + dx, 52 + dy], [43 + dx, 59 + dy], [39 + dx, 70 + dy, 1], [48 + dx, 69 + dy], [57, 67 + dy], [65, 62 + dy]];
    both([[45, 60], [39, 50], [32, 37, 1], [44, 45], [54, 53]], steel(0.5, 4));
    both([[54, 54], [50, 45], [47, 35, 1], [56, 44], [62, 53]], steel(0.44, 3));
    for (const [dy, dx] of [[14, 4], [9, 2], [4, 1], [-1, 0]]) {
      both(plate(dy, dx), steel(dy < 0 ? 0.54 : 0.42, 7));
      const rim = [[39 + dx, 69 + dy, 1], [48 + dx, 68 + dy], [57, 66 + dy], [64, 61 + dy]];
      trim(rim);
      trim(flip(rim));
    }
    for (const f of [(q) => q, flip]) {
      p.line(f([[47, 62], [51, 57], [57, 57], [58, 61], [54, 62]]), R.gold[3], { inside: true });
      const [[gx, gy]] = f([[49, 58]]);
      gem(gx, gy, 2);
    }

    /* ---- the rune greatsword, planted point-down ---- */
    const B = 30;
    p.shape([[B - 6, 106, 1], [B - 4.5, 112, 1], [B - 5, 158, 1], [B, 178, 1], [B + 5, 158, 1], [B + 4.5, 112, 1], [B + 6, 106, 1]], {
      ramp: R.steel, shade: (x) => { const d = x - OX - B; return d < -4 ? 0.95 : d < -1 ? 0.68 : d < 2 ? 0.2 : d < 4 ? 0.46 : 0.72; }, dither: 0.6 });
    for (const s of [-1, 1]) { // winged guard
      const q = (pts) => pts.map(([x, y, k]) => [B + x * s, y, k]);
      p.shape(q([[0, 99, 1], [9, 98], [17, 91], [20, 84, 1], [21, 94], [15, 103], [6, 108], [0, 109, 1]]), { ramp: R.gold, base: s < 0 ? 0.52 : 0.42, bevel: 3, gain: 0.65, folds: [[q([[4, 103], [13, 100], [19, 90]]), 1.1, -0.35]] });
      p.shape(q([[10, 104], [15, 109, 1], [7, 108]]), { ramp: R.gold, base: 0.4, bevel: 2 });
    }
    p.shape([[B - 2.5, 74, 1], [B - 2.5, 100, 1], [B + 2.5, 100, 1], [B + 2.5, 74, 1]], { ramp: R.leather, base: 0.55, bevel: 2 });
    for (const y of [76, 79, 82, 97]) p.line([[B - 2, y, 1], [B + 2, y + 1, 1]], R.gold[3]);
    p.shape([[B - 4, 74], [B - 5, 69], [B, 63, 1], [B + 5, 69], [B + 4, 74]], { ramp: R.gold, base: 0.5, bevel: 3, gain: 0.6 });
    p.shape([[B, 65, 1], [B - 2.5, 69, 1], [B, 73, 1], [B + 2.5, 69, 1]], { ramp: R.crystal, base: 0.6, bevel: 2 });
    gem(B, 104, 2.4);
    p.shape([[B - 5, 85], [B - 7, 92], [B - 3, 98], [B + 5, 98], [B + 8, 92], [B + 6, 85], [B, 83]], steel(0.5, 4, [[[[B - 6, 88], [B + 6, 88]], 1.1, -0.45], [[[B - 6, 92], [B + 7, 92]], 1.1, -0.45], [[[B - 4, 96], [B + 5, 96]], 1.1, -0.4]]));

    /* ---- mantle ---- */
    p.shape([[63, 46], [56, 52], [54, 60, 1], [62, 61], [67, 69, 1], [74, 67], [80, 77, 1], [86, 67], [93, 69, 1], [98, 61], [106, 60, 1], [104, 52], [97, 46]], {
      ramp: cloak, base: 0.52, bevel: 7, gain: 0.46,
      folds: [[[[64, 49], [73, 60], [79, 68]], 2.2, -0.36], [[[96, 49], [87, 60], [81, 68]], 2.2, -0.36], [[[60, 54], [68, 63]], 1.8, 0.24], [[[100, 54], [92, 63]], 1.8, 0.14], [[[68, 50], [78, 62]], 1.6, 0.2]] });
    trim([[54, 59, 1], [62, 60], [67, 68, 1], [74, 66], [80, 76, 1], [86, 66], [93, 68, 1], [98, 60], [106, 59, 1]]);

    /* ---- raven-feather collar, spilling over the pauldrons ---- */
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
      const k = i / 6, x = C + s * (27 - k * 17 - ring * 3), y = 47 + k * 15 + ring * 2, l = 12 - ring * 2 - k * 2, dx = s * (6 - k * 6), wob = Math.sin(ph + i) * 0.5;
      p.shape([[x - 2.8, y], [x + 2.8, y], [x + dx + 1.7 + wob, y + l * 0.7], [x + dx * 1.3 + wob, y + l, 1], [x + dx - 1.9 + wob, y + l * 0.65]], { ramp: R.feather, base: 0.56 + ring * 0.12, bevel: 2, gain: 0.55, edge: 0.28 });
    }

    /* ---- hood ---- */
    const nod = Math.sin(ph - 0.8) * 0.5;
    const head = (pts) => pts.map(([x, y, s]) => [C + (x - C) * 0.8 + nod * (1 - (y - 6) / 60), 62 + (y - 62) * 0.84, s]);
    p.shape(head([[87, 2, 1], [78, 8], [67, 19], [60, 33], [58, 46], [63, 56], [72, 61], [80, 66, 1], [88, 61], [97, 56], [102, 46], [100, 33], [95, 20], [91, 11]]), {
      ramp: cloak, base: 0.5, bevel: 9, gain: 0.54, grad: [0.14, -0.1],
      folds: [[head([[85, 5], [71, 22], [63, 40], [66, 55]]), 2.6, 0.24], [head([[82, 9], [73, 26], [68, 40]]), 1.6, -0.22], [head([[88, 8], [92, 22], [93, 34]]), 2.6, -0.24], [head([[89, 8], [97, 28], [98, 48]]), 2.2, 0.16],
        [head([[61, 46], [70, 58]]), 2, -0.32], [head([[99, 46], [90, 58]]), 2, -0.32], [head([[80, 11], [81, 24]]), 1.8, -0.24], [head([[62, 38], [66, 52]]), 1.4, 0.16]] });
    const opening = head([[81, 22, 1], [73, 28], [69, 37], [70, 48], [75, 56], [80, 60, 1], [85, 56], [90, 48], [91, 37], [88, 28]]);
    p.shape(opening.map(([x, y, s]) => [C + (x - C) * 1.24, 43 + (y - 43) * 1.14, s]), { ramp: cloak, base: 0.7, bevel: 3, gain: 0.55 });
    p.shape(opening, { ramp: ["#020106", "#05030b", "#0a0713"], base: 0.3, bevel: 6, gain: 0.3 });
    // the partly hidden face: only jaw, lips, nose and cheekbone catch any light
    const skin = ["#07040d", "#130b1e", "#251834", "#3d2a4b", "#5d4366", "#83637f"];
    p.shape([[74, 42], [74, 50], [77, 55], [80, 57], [83, 55], [86, 50], [86, 42]].map(([x, y]) => [x + nod * 0.4, y]), {
      ramp: skin, base: 0.4, bevel: 5, gain: 0.55, grad: [-0.36, 0.3], folds: [[[[80, 43], [80, 48]], 1.4, 0.36], [[[78, 52], [82, 52]], 1.1, -0.5], [[[75, 47], [77, 50]], 1.3, 0.2]] });
    trim(opening.slice(0, 6), R.gold[5], R.gold[2]);
    trim([...opening.slice(5), opening[0]], R.gold[4], R.gold[1]);
    for (const [ex, s] of [[74, 1], [86, -1]]) {
      const e = ex + nod * 0.4;
      p.dot(e, 41, "#5e28b0").dot(e + s, 42, "#d9b8ff").dot(e + 2 * s, 43, "#ffffff").dot(e + 3 * s, 43, "#a35cff");
      p.dot(e + s, 43, "#8a45ff").dot(e + s, 41, "#6a2fc4").dot(e + 2 * s, 44, "#4b1d91").dot(e + 2 * s, 42, "#b67bff").dot(e + 3 * s, 44, "#3a1670");
      if (surge > 0.3) p.dot(e - s, 40, "#c79bff").dot(e - 2 * s, 39, "#8a45ff").dot(e - 3 * s, 38, "#5e28b0");
    }
    gem(80, 66, 3.4);

    p.warp = null;
    p.rim(-1, 0, "#c3c8ff", 0.6, GROUND);
    p.rim(0, -1, "#9d8cff", 0.3, GROUND);
    p.rim(1, 0, "#a566ff", 0.7, GROUND);
    p.outline("#030208");
    return p.canvas();
  }
  const frame = (i, cloak) => paint(i / FRAMES, cloak);
  // Power rises fast, holds, then settles back into the idle loop
  const surge = (i, cloak) => {
    const k = (i + 0.5) / SURGE;
    return paint((k * 1.0) % 1, cloak, Math.sin(Math.min(1, k * 2.4) * Math.PI / 2) * (k > 0.6 ? Math.cos(((k - 0.6) / 0.4) * Math.PI / 2) : 1));
  };

  // Head and shoulders, for the profile card
  function portrait(cloak) {
    const c = document.createElement("canvas");
    c.width = c.height = 72;
    c.getContext("2d").drawImage(frame(0, cloak), C + OX - 36, OY + 2, 72, 72, 0, 0, 72, 72);
    return c.toDataURL();
  }

  // Runes that glow along the blade
  function runes() {
    const p = new SW.paint.Painter(W, H), glyphs = ["101010111", "110011110", "011110011", "111010101", "101111010"];
    glyphs.forEach((g, i) => [...g].forEach((on, k) => on === "1" && p.px(29 + OX + (k % 3), 116 + OY + i * 11 + ((k / 3) | 0) * 2, "#ffffff")));
    return p.canvas();
  }

  const at = ([x, y]) => [x + OX, y + OY];
  return { portrait, runes, W, H, C: C + OX, GROUND, FRAMES, SURGE, frame, surge, eyes: [[76, 43], [84, 43]].map(at), palm: at([127, 112]), chest: at([80, 72]) };
})();
