/* The lie of the land: every height, ledge and landmark, shared by the rules, the picture and the tests.
   Heights are measured from the shrine floor; negative is up. To grow the world, add points and landmarks. */
SW.land = (() => {
  const W = 11520, END = 21760; // the open woods end at W; the places under the ground, and the village, lie beyond it, out of sight
  const VILLAGE = 18560, WAKE = 18742, HEARTH = 21100; // The Last Hearth: where it starts, where you wake, and its great fire
  // the ground, left to right; two points at one x make a cliff
  const LINE = [[0, 0], [1270, 0], [1500, 36], [2010, 36], [2180, -6], [2200, -6], [2200, -48], [2330, -64], [2520, -64], [2710, 0], [3200, 0], [3200, 150], [3640, 150], [3940, 0], [4010, 0], [4210, -36], [5420, -36], [5660, -60], [5860, -60], [6260, 170], [6600, 176], [6900, 160], [7300, 184], [7600, 170], [7900, 170], [8340, -30], [8560, -44], [9900, -44], [10200, -110], [10480, -150], [W, -150],
    [12800, -150], [12800, 0], [13300, 0], [13420, 60], [13920, 60], [14040, 20], [15360, 20], [15360, 0], [15800, 40], [17280, 40], [17280, 0], [VILLAGE, 0], [19980, 0], [20060, 44], [20180, 44], [20260, 0], [END, 0]];
  // ledges: solid from above only. `drop` marks where you can let yourself fall through
  const LEDGES = [
    { l: 566, r: 654, y: -46 }, { l: 838, r: 912, y: -50 },
    { l: 3190, r: 3600, y: 0, road: true, drop: [3385, 3450] },
    { l: 3692, r: 3740, y: 100 }, { l: 3640, r: 3682, y: 50 },
    // the Broken Aqueduct: a high road over the ravine, its gaps, and the fallen pier that climbs to it
    ...[[5872, 5944, -98], [5970, 6330, -130], [6410, 6770, -130], [6856, 6900, -130], [6984, 7330, -130], [7418, 7450, -142], [7530, 7980, -130], [8060, 8130, -96]].map(([l, r, y]) => ({ l, r, y, arch: true, drop: [l, r] })),
    ...[[7070, 7126, 122], [7128, 7180, 74], [7060, 7112, 26], [7126, 7180, -22], [7064, 7118, -72]].map(([l, r, y]) => ({ l, r, y, rubble: true, drop: [l, r] })),
    // Ashmere: up the crates, over the roofs, into the bell tower
    ...[[8874, 8912, -88], [8936, 9060, -134], [9122, 9246, -140], [9296, 9330, -176], [9366, 9434, -222]].map(([l, r, y], i) => ({ l, r, y, wood: i, drop: [l, r] })),
    { l: 11030, r: 11086, y: -200, rubble: true, drop: [11030, 11086] }, { l: 11110, r: 11190, y: -246, rubble: true, drop: [11110, 11190] },
    // the village's broken footbridge: a gap to jump, over a bed you can walk out of
    { l: 19962, r: 20066, y: 0, plank: true, drop: [19990, 20066] }, { l: 20138, r: 20278, y: 0, plank: true, drop: [20138, 20250] },
    // the Bell Crypt and the Howling Den
    { l: 13424, r: 13480, y: 14, rubble: true, drop: [13424, 13480] }, { l: 13520, r: 13740, y: -32, rubble: true, drop: [13520, 13740] },
    { l: 15560, r: 15620, y: -34, rubble: true, drop: [15560, 15620] }, { l: 15650, r: 15760, y: -72, rubble: true, drop: [15650, 15760] },
  ];
  // Where the world is cut into separate places, and what each looks like
  const SPACES = [{ id: "woods", l: 0, r: W }, { id: "crypt", l: 12800, r: 14720 }, { id: "den", l: 15360, r: 16640 }, { id: "cell", l: 17280, r: 17920 }, { id: "hearth", l: VILLAGE, r: END }];
  const space = (x) => SPACES.find((q) => x < q.r + 200) || SPACES[SPACES.length - 1];
  // Ways between places. `need` is something to hold, `crack` is a wall a heavy blow brings down,
  // `stage` needs the great fire lit and that level, `shut` is a stage that isn't built yet
  const DOORS = [
    { id: "crypt", x: 9400, to: 12890, text: "Go down into the crypt", need: "key", locked: "The crypt is locked. The sexton carried the key, and fled into the ravine." },
    { id: "crypt-out", x: 12880, to: 9400, text: "Climb back to Ashmere" },
    { id: "den", x: 7364, to: 15460, text: "Crawl into the den" }, { id: "den-out", x: 15440, to: 7364, text: "Crawl back out" },
    { id: "cell", x: 6590, to: 17400, text: "Enter the hidden cell", crack: true }, { id: "cell-out", x: 17380, to: 6590, text: "Leave the cell" },
    { id: "road", x: 21640, to: 130, text: "Take the road to Whispering Woods", stage: 2 }, { id: "road-back", x: 70, to: 21600, text: "Go back to The Last Hearth" },
    { id: "chapel", x: 11384, text: "Look down the broken stair", shut: true, locked: "Far below, one window burns in the Sunken Chapel. That is Stage 3, and it isn\u2019t built yet." },
  ];
  const GATE = 5044, THORNS = 9790, BELL = 14500, BRINK = 11400; // the watch gate, the thorn wall, and the bell that withers it
  // Fires to rest at. Falling brings you back to the last one
  const FIRES = [{ id: "shrine", x: 1120, name: "the shrine" }, { id: "watch", x: 4980, name: "the old watch" }, { id: "ashmere", x: 8620, name: "Ashmere" }, { id: "hearth", x: HEARTH, name: "the great fire" }];
  // Those who live here: kind, x, the stretch they keep to, and their height when it isn't the ground
  const ROAM = [
    ["wretched", 5570, 5180, 5850],
    ["wretched", 6440, 6200, 6860], ["wretched", 6780, 6300, 7000], ["mourner", 7010, 6900, 7290], ["wretched", 7560, 7430, 7960], ["wretched", 7800, 7430, 7960], ["mourner", 7880, 7600, 7990],
    ["hollowed", 6250, 6020, 6310, -130], ["mourner", 6700, 6440, 6750, -130], ["hollowed", 7250, 7010, 7310, -130], ["hollowed", 7800, 7560, 7950, -130],
    ["hollowed", 8960, 8790, 9240], ["wretched", 9180, 8860, 9330], ["hollowed", 9560, 9440, 9740], ["mourner", 9640, 9460, 9740],
    ["sentinel", 10420, 10140, 10700], ["mourner", 10760, 10540, 11000], ["sentinel", 11000, 10700, 11200],
    ["hollowed", 13180, 13010, 13400], ["mourner", 13660, 13500, 13860], ["sentinel", 13800, 13440, 13980],
    ["wretched", 15700, 15560, 15930], ["wretched", 15860, 15560, 15930], ["wretched", 15900, 15560, 15930],
    ["shade", 19660, 19480, 19900], ["shade", 20430, 20310, 20560], ["shade", 20680, 20570, 20800], // they are gone once the great fire burns
  ];
  // Fights that close the way until they are over. Won once, they stay won
  const LAIRS = [
    { id: "warden", name: "The Bell Warden", kind: "warden", x: 14440, at: [14150, 14690], gate: [14070, 14690] },
    { id: "alpha", name: "The Pale Mother", kind: "alpha", x: 16420, at: [16060, 16610], gate: [15970, 16610] },
    { id: "whisperer", name: "The Whisperer", kind: "whisperer", x: 10985, at: [10800, 11020], gate: [10470, 11024] },
  ];
  // Things to find. y is given when it isn't the ground
  const FINDS = [
    { id: "e-aqueduct", kind: "chest", x: 6878, y: -130, ember: true, iron: 2 },
    { id: "e-cell", kind: "chest", x: 17760, ember: true, shard: 3 },
    { id: "e-den", kind: "chest", x: 16530, ember: true, iron: 3, after: "alpha" },
    { id: "e-crypt", kind: "chest", x: 14640, ember: true, shard: 4, after: "warden" },
    { id: "c-tower", kind: "chest", x: 9400, y: -222, shard: 3, cap: 2, hidden: true }, { id: "c-gallery", kind: "chest", x: 13690, y: -32, iron: 3, shard: 1 },
    { id: "c-ledge", kind: "chest", x: 15726, y: -72, iron: 2, cap: 3 }, { id: "c-king", kind: "chest", x: 11156, y: -246, iron: 3, shard: 3, hidden: true }, { id: "c-under", kind: "chest", x: 6170, iron: 2, cap: 1, hidden: true },
    { id: "key", kind: "key", x: 7720 },
    ...[5230, 5790, 6360, 6950, 7270, 7640, 8250, 8480, 9700, 10060, 13040, 15480, 15990].map((x, i) => ({ id: "cap" + i, kind: "cap", x, cap: 1 })),
    ...[[5350], [6020, -130], [7010, -130], [7480], [9010, -134], [10900], [11280], [13240], [13900], [16300], [17720]].map(([x, y], i) => ({ id: "shard" + i, kind: "shard", x, y, shard: 1 })),
    { id: "l-cross", kind: "lore", x: 5720, name: "The Crossroads Post", text: "West, the Keepers’ shrine. East, Ashmere, by the high water road or the low. Beyond Ashmere the king’s name has been cut away." },
    { id: "l-hanged", kind: "lore", x: 5510, name: "The Last Verdict", text: "Taken for ringing the bell after dark. It was the dead who came to hear it." },
    { id: "l-water", kind: "lore", x: 7580, y: -130, name: "The Mason’s Mark", text: "This water ran to Broken Crown Keep for three hundred years. It stopped in one night, and so did the letters." },
    { id: "l-skiff", kind: "lore", x: 7680, name: "The Sexton’s Page", text: "I locked it below and took the only key. If the bell sleeps, the thorns keep the king’s road shut. Let them." },
    { id: "l-home", kind: "lore", x: 8770, name: "Chalk on a Door", text: "Four of us left. Then three. Do not open for voices you know." },
    { id: "l-crypt", kind: "lore", x: 13120, name: "The Warden’s Oath", text: "I will wear the iron until no one is left to hear it ring." },
    { id: "l-cell", kind: "lore", x: 17560, name: "The Keeper’s Wall", text: "Six weapons, six vows, one light divided between them. The seventh hand carries none of them, and walks out of the shrine with violet eyes." },
    { id: "l-king", kind: "lore", x: 10620, name: "The Fallen King", text: "Here lies the face of the one who sold the dawn. The Hollow Depths took his name. The Sunken Chapel took his prayers." },
    { id: "l-bridge", kind: "lore", x: 11340, name: "The Broken Bridge", text: "Broken Crown Keep lies across the gap. Its windows are lit. No one has crossed since the bridge fell." },
    { id: "l-decree", kind: "lore", x: 21440, name: "Notice on the Town Gate", text: "By order of the crown, the great fire is to be fed by no hand but the king\u2019s." },
    { id: "l-hunter", kind: "lore", x: 2610, name: "A Hunter\u2019s Book", text: "The trees began to whisper the night the fire died. They say one word, over and over. It sounds like sorry." },
  ];
  // Names that rise the first time you arrive
  const PLACES = [["stones", "The Silent Stones", 2300, 2560], ["watch", "The Old Watch", 4790, 5110], ["cross", "The Hanging Crossroads", 5400, 5840], ["ravine", "The Weeping Ravine", 6120, 8050, 90, 999], ["aqueduct", "The Broken Aqueduct", 5970, 7980, -400, -100], ["ashmere", "Ashmere, the Emptied Village", 8440, 9740], ["king", "The King\u2019s Road", 9960, 10900], ["bridge", "The Broken Bridge", 11180, W], ["crypt", "The Bell Crypt", 12800, 14060], ["den", "The Howling Den", 15360, 16640], ["cell", "The Keeper\u2019s Cell", 17280, 17920],
    ["homes", "The Last Hearth", VILLAGE, 19300], ["well", "The Old Well", 19480, 19760], ["footbridge", "The Village Bridge", 19940, 20300], ["square", "The Great Fire", 20880, 21320]];
  // People, and what has to be true for them to be standing there
  const FOLK = [{ id: "tam", x: HEARTH + 74, after: "hearth" }, { id: "silas", x: 11090, after: "whisperer", until: "silas" }, { id: "silas", x: HEARTH - 96, after: "silas" }];
  // When the Wanderer passes `at`, the wave wakes
  const WAVES = [
    { at: 1610, foes: [["hollowed", 1800]], gate: [1460, 2000] },
    { at: 2850, foes: [["wretched", 3080], ["wretched", 2750]], gate: [2690, 3185] },
    { at: 4350, foes: [["hollowed", 4590], ["wretched", 4700]], gate: [4215, 4810] },
  ];
  const LANTERNS = [[214, 196], [606, 178], [940, 192], [1420, 228], [2110, 212], [2440, 132], [3030, 196], [4060, 188], [4560, 160], [4870, 160], ...[5290, 5700, 6330, 7230, 7690, 8500, 9290, 9930, 10500, 11240, 12960, 13360, 13780, 14100, 17460].map((x) => [x, 196 + ground(x - 14)])]; // x, height of the light
  const CRYSTALS = [[330, 256, 1], [742, 258, 1.3], [1012, 254, 0.9], [1216, 258, 1.5], [1905, 296, 1.1], [2618, 226, 0.9], [3236, 408, 1.7], [3330, 410, 1.1], [3505, 409, 0.8], [4290, 224, 1.2], ...[[5350, 1.2], [6660, 1.5], [7100, 1], [7480, 1.4], [7960, 1.1], [10900, 1.3], [11280, 0.9], [13240, 1], [13900, 1.3], [14330, 1.1], [15600, 1.2], [15940, 1.4], [16300, 1.6], [17720, 1.1]].map(([x, k]) => [x, 262 + ground(x), k])];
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
  return { W, END, VILLAGE, WAKE, HEARTH, FOLK, SPACES, space, DOORS, GATE, THORNS, BELL, BRINK, FIRES, ROAM, LAIRS, FINDS, PLACES, LINE, LEDGES, WAVES, LANTERNS, CRYSTALS, HOLLOW, BEACON, START, ground, floor, inHollow };
})();
