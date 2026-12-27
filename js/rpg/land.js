/* The lie of the land: every height, ledge and landmark, shared by the rules, the picture and the tests.
   Heights are measured from the shrine floor; negative is up. To grow the world, add points and landmarks. */
SW.land = (() => {
  const W = 5120;
  // the ground, left to right; two points at one x make a cliff
  const LINE = [[0, 0], [1270, 0], [1500, 36], [2010, 36], [2180, -6], [2200, -6], [2200, -48], [2330, -64], [2520, -64], [2710, 0], [3200, 0], [3200, 150], [3640, 150], [3940, 0], [4010, 0], [4210, -36], [W, -36]];
  // ledges: solid from above only. `drop` marks where you can let yourself fall through
  const LEDGES = [
    { l: 566, r: 654, y: -46 }, { l: 838, r: 912, y: -50 },
    { l: 3190, r: 3600, y: 0, road: true, drop: [3385, 3450] },
    { l: 3692, r: 3740, y: 100 }, { l: 3640, r: 3682, y: 50 },
  ];
  // When the Wanderer passes `at`, the wave wakes
  const WAVES = [
    { at: 1610, foes: [["hollowed", 1800]], gate: [1460, 2000] },
    { at: 2850, foes: [["wretched", 3080], ["wretched", 2750]], gate: [2690, 3185] },
    { at: 4350, foes: [["hollowed", 4590], ["wretched", 4700]], gate: [4215, 4810] },
  ];
  const LANTERNS = [[214, 196], [606, 178], [940, 192], [1420, 228], [2110, 212], [2440, 132], [3030, 196], [4060, 188], [4560, 160], [4870, 160]]; // x, height of the light
  const CRYSTALS = [[330, 256, 1], [742, 258, 1.3], [1012, 254, 0.9], [1216, 258, 1.5], [1905, 296, 1.1], [2618, 226, 0.9], [3236, 408, 1.7], [3330, 410, 1.1], [3505, 409, 0.8], [4290, 224, 1.2]];
  const HOLLOW = { l: 3200, r: 3600, stone: 3290, spring: 3345 }, BEACON = 4980, START = 1160;

  function ground(x) {
    if (x <= 0) return LINE[0][1];
    for (let i = 1; i < LINE.length; i++) if (x < LINE[i][0]) {
      const [ax, ay] = LINE[i - 1], [bx, by] = LINE[i], k = (x - ax) / (bx - ax);
      return ay + (by - ay) * k * k * (3 - 2 * k);
    }
    return LINE[LINE.length - 1][1];
  }
  // What feet at height y would stand on. `through` lets a body fall past ledges it may drop from
  function floor(x, y, through) {
    let best = ground(x);
    for (const p of LEDGES) if (x > p.l && x < p.r && p.y >= y - 8 && p.y < best && !(through && p.drop && x > p.drop[0] && x < p.drop[1])) best = p.y;
    return best;
  }
  const inHollow = (x, y) => x > HOLLOW.l && x < HOLLOW.r + 6 && y > 40;
  return { W, LINE, LEDGES, WAVES, LANTERNS, CRYSTALS, HOLLOW, BEACON, START, ground, floor, inHollow };
})();
