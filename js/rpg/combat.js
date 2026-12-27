/* The rules of a fight, in fixed steps of 1/60 second. No drawing, sound or saving here, so it can be tested alone.
   x runs right and negative y is up; land.js holds the ground. step() fills world.events for the picture and the sound. */
SW.combat = (() => {
  const DT = 1 / 60;
  const L = SW.land, WAVES = L.WAVES, LEFT = 26, RIGHT = L.BRINK, FIRST = WAVES.length;
  // How the Wanderer covers ground, in pixels a second (and a second squared)
  const PACE = { walk: 60, run: 168, air: 158, start: 720, brake: 780, turn: 1350, drift: 620 };
  const running = (v) => { const k = Math.min(1, Math.max(0, (Math.abs(v) - 72) / 60)); return k * k * (3 - 2 * k); };
  const cycle = (v) => 40 + 45 * running(v); // ground covered by two steps; the feet are drawn to match
  // on..off: when the blade bites | next: when the following move may begin | box: reach [from, to, top, bottom]
  const MOVES = {
    a1: { len: 0.42, on: 0.1, off: 0.19, next: 0.23, box: [-4, 54, -84, -2], dmg: 10, poise: 1, push: 70, step: 62, stop: 0.05 },
    a2: { len: 0.42, on: 0.09, off: 0.19, next: 0.23, box: [-4, 54, -88, -4], dmg: 10, poise: 1, push: 70, step: 62, stop: 0.05 },
    a3: { len: 0.6, on: 0.17, off: 0.26, next: 0.36, box: [-6, 66, -90, 0], dmg: 18, poise: 2, push: 170, step: 150, stop: 0.1 },
    air: { len: 0.4, on: 0.09, off: 0.21, next: 0.26, box: [-8, 52, -84, 14], dmg: 12, poise: 1, push: 90, step: 0, stop: 0.06 },
    heavy: { len: 0.68, on: 0.07, off: 0.18, next: 0.42, box: [-10, 74, -92, 0], dmg: 26, poise: 3, push: 220, step: 190, stop: 0.15 },
  };
  const FOES = {
    hollowed: { body: "hollowed", hp: 150, w: 13, h: 84, speed: 32, armour: true, size: 1, bite: 1, sight: 210 },
    wretched: { body: "wretched", hp: 56, w: 22, h: 40, speed: 78, armour: false, size: 1, bite: 1, sight: 260 },
    // a dead king's guard: harder to wear down, and a sweep may run straight into a slam
    sentinel: { body: "hollowed", hp: 200, w: 13, h: 84, speed: 42, armour: true, size: 1, bite: 1.15, sight: 230, chain: 0.55 },
    // drifts, keeps away, and throws slow lights
    mourner: { body: "mourner", hp: 48, w: 14, h: 76, speed: 52, armour: false, size: 1, bite: 1, sight: 330 },
    warden: { body: "hollowed", hp: 520, w: 19, h: 114, speed: 46, armour: true, size: 1.35, bite: 0.9, chain: 0.4, boss: true },
    alpha: { body: "wretched", hp: 300, w: 34, h: 62, speed: 92, armour: false, size: 1.6, bite: 1, boss: true },
    // the weakest: crawls, rears up, throws itself with both hands, and lies flat for a moment afterwards
    shade: { body: "shade", hp: 30, w: 26, h: 44, speed: 44, armour: false, size: 1, bite: 10 / 22, sight: 190 },
    // many Shades in one: rakes the floor, falls on you, and sends shadows crawling
    whisperer: { body: "whisperer", hp: 480, w: 50, h: 210, speed: 30, armour: false, size: 1.5, bite: 1, boss: true, fall: 4.2 },
  };
  const ORB = { speed: 165, life: 3.2, dmg: 18 }, RING = { speed: 210, far: 250, dmg: 14 };
  const POOL = { warn: 0.95, up: 0.4, half: 24, high: 74, dmg: 14 }; // hands out of a pool of shadow: it darkens first, then they rise
  const RAKE = { warn: 0.85, len: 0.46, near: 30, far: 236, high: 30, dmg: 18 }; // an arm along the floor: jump it
  const EMBER = 10; // health each Ember of the Keepers adds
  // What the woods remember. store.js keeps it, apart from the quests
  const blank = () => ({ v: 1, wave: 0, lit: false, rest: "shrine", taken: [], seen: [], ember: 0, cap: 0, shard: 0, iron: 0, key: false });
  const BURST = { cost: 40, r: 62, dmg: 24, fly: 0.24 };

  // who: { level, sparks, all } comes from the quests; the adventure only reads it
  function create(seed = 7, wave = 0, log = blank(), who = {}) { // wave: where to begin again after a defeat. Past the last one, you wake at a fire
    let n = seed;
    const max = 100 + log.ember * EMBER;
    const w = {
      time: 0, freeze: 0, slow: 0, wave, clear: false, lit: 0, turn: 0, holder: null, gate: [LEFT, RIGHT], found: false, events: [], burst: null, foes: [], orbs: [], rings: [], pools: [], hush: 0, level: 1, sparks: 0, all: false, ...who, log,
      rnd: () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; },
      hero: { x: L.START, y: 0, vx: 0, vy: 0, face: 1, push: 0, impact: 0, drop: 0, slow: false, state: "idle", t: 0, hp: max, max, energy: 0, inv: 0, stride: 0, guard: 0, ground: true, coyote: 0, want: {}, held: 0, hit: new Set(), hurtBy: 0 },
      stats: { hits: 0, taken: 0, perfect: 0, broken: 0 },
    };
    if (wave >= FIRST) { w.clear = true; w.found = true; if (log.lit) { w.lit = 1; w.free = true; } w.hero.x = log.lit ? (L.FIRES.find((q) => q.id === log.rest) || L.FIRES[1]).x + 34 : L.BEACON - 90; }
    else if (wave) { w.hero.x = WAVES[wave].at - 90; w.found = wave > 1; }
    if (log.rest === "wake") w.hero.x = L.WAKE; else if (log.rest === "hearth") w.hero.x = L.HEARTH - 56; // in the village
    w.hearth = has(w, "hearth") ? 1 : 0;
    w.hero.y = L.ground(w.hero.x);
    bounds(w);
    WAVES.forEach((v, i) => i >= wave && v.foes.forEach(([kind, x], k) => w.foes.push(makeFoe(kind, x, i, k))));
    wake(w);
    return w;
  }
  const has = (w, id) => w.log.taken.includes(id);
  function took(w, id) { if (!has(w, id)) w.log.taken.push(id); w.dirty = true; }
  // How far the Wanderer may go: the walls of this place, and whatever still bars the road
  function bounds(w) {
    const p = L.space(w.hero.x);
    w.gate = p.id !== "woods" ? [p.l + LEFT, p.r - 30] : [LEFT, WAVES[w.wave] ? WAVES[w.wave].gate[1] : !w.lit ? L.GATE - 14 : !has(w, "bell") ? L.THORNS - 26 : RIGHT];
  }
  function wake(w) { // everyone who lives in the woods, back where they belong
    w.foes = w.foes.filter((f) => !f.home);
    w.orbs = []; w.rings = []; w.pools = [];
    L.ROAM.forEach(([kind, x, l, r, y], k) => (kind !== "shade" || !has(w, "hearth")) && w.foes.push(Object.assign(makeFoe(kind, x, -1, k % 3), { home: [l, r], y: y ?? L.ground(x), face: k % 2 ? 1 : -1, state: FOES[kind].armour ? "sleep" : "idle", post: x })));
    for (const q of L.LAIRS) if (!has(w, q.id)) w.foes.push(Object.assign(makeFoe(q.kind, q.x, -1, 0), { home: q.gate, lair: q.id, state: "sleep" }));
  }
  let ids = 1;
  function makeFoe(kind, x, wave, k) {
    const f = FOES[kind];
    return { id: ids++, kind, wave, x, y: L.ground(x), ground: true, vx: 0, vy: 0, face: -1, state: f.armour ? "sleep" : "hidden", t: 0, hp: f.hp, max: f.hp, armour: f.armour, poise: 0, stride: k * 0.4, wait: 0.5 + k * 0.7, did: false, flash: 0 };
  }

  const say = (w, type, o = {}) => w.events.push({ type, ...o });
  const go = (a, state) => { a.state = state; a.t = 0; a.did = false; };
  const alive = (f) => f.state !== "die" && f.state !== "gone";
  const here = (f) => alive(f) && f.state !== "hidden" && f.state !== "sleep" && f.state !== "enter" && f.state !== "rise" && f.state !== "reveal";
  const reach = (a, [from, to, top, bottom]) => ({ l: Math.min(a.x + a.face * from, a.x + a.face * to), r: Math.max(a.x + a.face * from, a.x + a.face * to), t: a.y + top, b: a.y + bottom });
  const touches = (r, x, y, hw, h) => r.l < x + hw && r.r > x - hw && r.t < y && r.b > y - h;

  /* ---- the Wanderer ---- */
  const FREE = new Set(["idle", "run", "jump", "land", "turn", "stop"]);
  function swing(w, name) {
    const h = w.hero;
    if (w.input.move) h.face = Math.sign(w.input.move);
    go(h, name);
    h.hit.clear();
    if (h.ground) h.vx = h.face * Math.max(MOVES[name].step, h.vx * h.face * 0.62); // a running blow keeps some of the run
    say(w, "swing", { move: name, x: h.x, y: h.y, face: h.face });
  }
  function hero(w) {
    const h = w.hero, i = w.input, m = MOVES[h.state];
    h.t += DT;
    h.inv = Math.max(0, h.inv - DT);
    h.cool = Math.max(0, (h.cool || 0) - DT);
    h.impact = Math.max(0, h.impact - DT * 4.5);
    h.drop = Math.max(0, h.drop - DT);
    if (i.walk && !w.last.walk) h.slow = !h.slow;
    const speed = h.vx;
    // presses are remembered for a moment, so a slightly early key still counts
    for (const k of ["jump", "attack", "special", "dodge"]) h.want[k] = i[k] && !w.last[k] ? 0.14 : Math.max(0, (h.want[k] || 0) - DT);
    h.held = i.attack ? h.held + DT : 0;
    if (h.state === "down") { h.vx *= 0.9; return move(w, h); }
    if (h.state === "relight") { h.vx = 0; const town = L.space(h.x).id === "hearth"; if (h.t > 0.9 && !w[town ? "hearth" : "lit"]) { w[town ? "hearth" : "lit"] = 0.001; if (town) { w.sparks--; took(w, "hearth"); w.foes = w.foes.filter((f) => f.kind !== "shade"); } say(w, town ? "kindle" : "relight"); } if (h.t > 2.8) go(h, "idle"); return move(w, h); }

    const near = w.foes.some((f) => here(f) && f.aware !== false && Math.abs(f.x - h.x) < 230 && Math.abs(f.y - h.y) < 110);
    h.guard += ((near ? 1 : 0) - h.guard) * 0.1;
    const cancel = FREE.has(h.state) || (m && h.t >= m.next) || h.state === "charge" || (h.state === "cast" && h.t > 0.26);
    const early = cancel || (m && h.t > m.off); // rolling away is allowed sooner than striking again

    if (h.want.dodge && early && h.ground && !h.cool) {
      h.want.dodge = 0;
      if (i.move) h.face = Math.sign(i.move);
      go(h, "dodge");
      h.cool = 0.62;
      h.near = false;
      say(w, "dodge", { x: h.x, y: h.y, face: h.face });
    } else if (h.want.special && cancel && h.ground) {
      h.want.special = 0;
      if (h.energy < BURST.cost || w.burst) say(w, "deny");
      else {
        const aim = w.foes.filter((f) => here(f) && Math.abs(f.y - h.y) < 110).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x) + ((a.x - h.x) * h.face < 0 ? 60 : 0) - ((b.x - h.x) * h.face < 0 ? 60 : 0)).find((f) => Math.abs(f.x - h.x) < 260);
        if (aim) h.face = Math.sign(aim.x - h.x) || h.face;
        h.energy -= BURST.cost;
        go(h, "cast");
        h.vx = 0;
        w.burst = { t: 0, x: aim ? aim.x : h.x + h.face * 110, y: aim ? aim.y - FOES[aim.kind].h * 0.5 : h.y - 42, id: aim?.id, done: false };
        say(w, "cast", { x: h.x, y: h.y });
      }
    } else if (h.want.jump && cancel && (h.ground || h.coyote > 0)) {
      h.want.jump = 0;
      h.coyote = 0;
      h.ground = false;
      h.vy = -338;
      go(h, "jump");
      say(w, "jump", { x: h.x, y: h.y });
    } else if (h.want.attack && cancel && h.state !== "charge") {
      h.want.attack = 0;
      if (!h.ground) swing(w, "air");
      else swing(w, m && h.state === "a1" ? "a2" : m && h.state === "a2" ? "a3" : "a1");
    } else if (h.ground && h.held > 0.24 && (h.state === "a1" ? h.t > 0.21 : FREE.has(h.state) || (m && h.t >= m.next))) {
      go(h, "charge"); // kept holding: the first cut flows into a heavy wind-up
      say(w, "charge", { x: h.x, y: h.y });
    }

    if (h.state === "charge") {
      h.vx *= 0.8;
      if (i.move) h.face = Math.sign(i.move);
      if (h.t >= 0.42 && !h.did) { h.did = true; say(w, "charged", { x: h.x, y: h.y }); }
      if (!i.attack && h.t > 0.14) { const full = h.did; swing(w, "heavy"); h.full = full; }
    } else if (MOVES[h.state]) {
      if (h.ground) h.vx *= 0.86;
      if (h.t >= MOVES[h.state].on && h.t <= MOVES[h.state].off) { strike(w, h.state); cut(w, h.state); }
      if (h.state === "heavy" && !h.did && h.t > 0.13) { h.did = true; say(w, "slam", { x: h.x + h.face * 44, y: h.y, power: h.full ? 1 : 0.6 }); }
      if (h.t >= MOVES[h.state].len) go(h, h.ground ? "idle" : "jump");
    } else if (h.state === "dodge") {
      const out = i.move === h.face ? 150 : 0; // keep holding forward and the roll comes up running
      h.vx = h.face * (h.t < 0.28 ? 280 : 280 + (out - 280) * Math.min(1, (h.t - 0.28) / 0.16));
      if (h.t > 0.44) go(h, out ? "run" : "idle");
    } else if (h.state === "hurt") { h.vx *= 0.9; if (h.t > 0.38) go(h, "idle"); }
    else if (h.state === "cast") { h.vx *= 0.8; if (h.t > 0.44) go(h, "idle"); }
    else {
      const dir = Math.sign(i.move), v = Math.abs(h.vx), toward = (to, by) => { h.vx += Math.max(-by * DT, Math.min(by * DT, to - h.vx)); };
      if (!h.ground) { if (dir) { toward(dir * PACE.air, PACE.drift); h.face = dir; } else toward(0, 140); }
      else if (h.state === "turn") { // plant the front foot, then push off the other way
        toward(0, PACE.turn);
        if (h.t > 0.09 && !h.did) { h.did = true; h.face = -h.face; }
        if (h.t > 0.15 || (h.did && dir && dir !== h.face)) go(h, dir ? "run" : "idle");
      } else if (dir && h.vx * dir < -84) { go(h, "turn"); h.face = -dir; say(w, "scuff", { x: h.x, y: h.y, dir: -dir }); }
      else {
        const hard = h.state === "land" && h.hard && h.t < 0.24;
        if (dir) h.face = dir;
        toward(hard ? 0 : dir * (h.slow ? PACE.walk : PACE.run), dir && v < (h.slow ? PACE.walk : PACE.run) + 2 ? PACE.start : PACE.brake);
        if (hard) { /* a long fall has to be absorbed first */ }
        else if (dir) { if (h.state !== "run") go(h, "run"); }
        else if (h.state === "run") { if (v > 118) { go(h, "stop"); say(w, "scuff", { x: h.x, y: h.y, dir: h.face }); } else if (v < 16) go(h, "idle"); }
        else if (h.state === "stop" ? h.t > 0.3 : h.state === "land" ? h.t > (h.hard ? 0.36 : 0.16) : h.state !== "idle") go(h, "idle");
      }
    }
    if (!h.ground && h.vy < -120 && !i.jump && h.state === "jump") h.vy += 26; // a tap jumps lower than a press
    const gain = ((h.vx - speed) * h.face) / (PACE.start * DT);
    h.push += (Math.max(-1, Math.min(1, h.ground ? gain : 0)) - h.push) * 0.16;
    if (i.down && h.ground && FREE.has(h.state)) { const p = L.LEDGES.find((q) => q.drop && h.y === q.y && h.x > q.drop[0] && h.x < q.drop[1]); if (p) { h.drop = 0.3; h.ground = false; h.vy = 30; h.vx *= 0.3; go(h, "jump"); say(w, "drop", { x: h.x, y: h.y }); } }
    move(w, h);
    if (!w.found && L.inHollow(h.x, h.y)) { w.found = true; say(w, "found", { x: h.x, y: h.y }); }
    if (i.interact && !w.last.interact && h.ground && L.inHollow(h.x, h.y)) {
      if (Math.abs(h.x - L.HOLLOW.spring) < 26 && (h.hp < h.max || h.energy < 100)) { h.hp = h.max; h.energy = 100; say(w, "spring", { x: L.HOLLOW.spring, y: h.y }); }
      else if (Math.abs(h.x - L.HOLLOW.stone) < 40) say(w, "read");
    } else if (i.interact && !w.last.interact && h.ground) use(w, target(w));
  }

  /* ---- exploring ---- */
  const level = (x, y) => y ?? L.ground(x);
  const barred = (w, d) => d.shut || (d.stage && !w.all && !has(w, "open-" + d.id) && !has(w, `open-${d.id}-back`) && (!has(w, "hearth") || w.level < d.stage)) || (d.need && !w.log[d.need] && !has(w, "open-" + d.id)) || (d.crack && !has(w, "open-" + d.id));
  // What E would act on from here
  function target(w) {
    const h = w.hero, by = (x, y, r) => Math.abs(h.x - x) < r && Math.abs(h.y - level(x, y)) < 16;
    if (!h.ground || w.fighting || h.state === "down" || h.state === "relight") return null;
    if (w.clear && !w.lit && by(L.BEACON, undefined, 46)) return { act: "relight" };
    if (!has(w, "hearth") && by(L.HEARTH, undefined, 46)) return { act: "kindle" };
    const f = L.FINDS.find((q) => !has(w, q.id) && by(q.x, q.y, 28) && !(q.after && !has(w, q.after)));
    if (f) return { act: "take", ...f };
    if (has(w, "warden") && !has(w, "bell") && by(L.BELL, undefined, 50)) return { act: "bell" };
    const p = L.FOLK.find((q) => has(w, q.after) && !(q.until && has(w, q.until)) && by(q.x, undefined, 26));
    if (p) return { act: "talk", ...p };
    const d = L.DOORS.find((q) => by(q.x, undefined, 30) && !(q.crack && barred(w, q)));
    if (d) return { act: "door", ...d };
    const fire = w.lit !== 0 || h.hp < h.max ? L.FIRES.find((q) => by(q.x, undefined, 46) && (q.id !== "watch" || w.free)) : null;
    if (fire) return { act: "rest", ...fire };
    const again = L.FINDS.find((q) => q.kind === "lore" && by(q.x, q.y, 28));
    return again ? { act: "take", ...again } : null;
  }
  function use(w, t) {
    const h = w.hero, g = w.log;
    if (!t || !FREE.has(h.state)) return;
    if (t.act === "relight") { h.face = Math.sign(L.BEACON - h.x) || 1; go(h, "relight"); }
    else if (t.act === "kindle") {
      if (w.sparks < 1) return say(w, "cold");
      h.face = Math.sign(L.HEARTH - h.x) || 1; go(h, "relight");
    } else if (t.act === "talk") say(w, "talk", { id: t.id });
    else if (t.act === "take") {
      const first = !has(w, t.id);
      if (first) {
        for (const k of ["cap", "shard", "iron"]) g[k] += t[k] || 0;
        if (t.ember) { g.ember++; h.max += EMBER; h.hp = h.max; }
        if (t.kind === "key") g.key = true;
        took(w, t.id);
      }
      say(w, t.kind === "lore" ? "lore" : "take", { ...t, first, x: t.x, y: level(t.x, t.y) });
    } else if (t.act === "bell") { took(w, "bell"); bounds(w); say(w, "toll", { x: L.BELL, y: h.y }); }
    else if (t.act === "door") {
      if (barred(w, t)) return say(w, "locked", { text: t.stage ? (has(w, "hearth") ? `The road opens at Level ${t.stage}. You are Level ${w.level}. Finishing real quests raises it.` : "The road is lost in the dark. Light the great fire first.") : t.locked });
      took(w, "open-" + t.id);
      say(w, "door", { id: t.id });
    } else if (t.act === "rest") {
      h.hp = h.max;
      g.rest = t.id; w.dirty = true;
      w.foes.filter((f) => f.home).forEach((f) => { f.state = "gone"; });
      wake(w);
      say(w, "rest", { x: t.x, y: h.y, name: t.name });
    }
  }
  function enter(w, id) { // step through a door; the picture hides the moment with a fade
    const d = L.DOORS.find((q) => q.id === id), h = w.hero;
    Object.assign(h, { x: d.to, y: L.ground(d.to), vx: 0, vy: 0, ground: true, inv: 0.6 });
    go(h, "idle");
    if (id === "road" && !w.lit) { w.log.rest = "shrine"; w.dirty = true; } // from here on, a fall wakes you in the woods
    w.orbs = []; w.rings = []; w.pools = []; w.burst = null; w.holder = null;
    bounds(w);
  }
  function arrive(w) { // the first time a place is reached, it is remembered
    const h = w.hero;
    for (const [id, name, l, r, top = -999, low = 999] of L.PLACES) if (h.x > l && h.x < r && h.y > top && h.y < low && !w.log.seen.includes(id)) { w.log.seen.push(id); w.dirty = true; say(w, "place", { name }); }
    if (!has(w, "ember-seen") && Math.abs(h.x - L.HEARTH) < 120) { took(w, "ember-seen"); if (w.log.rest === "wake") w.log.rest = "hearth"; } // come back to this same spot
  }

  function move(w, a) {
    const was = a.y, old = a.x, me = a === w.hero;
    a.x += a.vx * DT;
    if (L.ground(a.x + Math.sign(a.vx) * 7) < a.y - 12) { a.x = old; a.vx = 0; } // the face of a cliff
    if (!a.ground) a.vy = Math.min(560, a.vy + 900 * DT);
    if (a.ground) {
      const f = L.floor(a.x, a.y);
      if (f > a.y + 9) { a.ground = false; a.coyote = 0.1; if (me && FREE.has(a.state)) go(a, "jump"); } // walked off an edge
      else { a.y = f; a.vy = 0; }
    } else {
      a.y += a.vy * DT;
      const f = L.floor(a.x, was, a.drop > 0);
      if (a.vy >= 0 && a.y >= f) {
        a.ground = true;
        if (me) { a.impact = Math.min(1, a.vy / 500); a.hard = a.vy > 440; say(w, "land", { x: a.x, y: f, v: a.vy }); if (a.state === "jump" || a.state === "air") go(a, "land"); }
        a.y = f;
        a.vy = 0;
      }
    }
    a.coyote = Math.max(0, (a.coyote || 0) - DT);
    const [l, r] = me ? w.gate : a.home || [LEFT, RIGHT];
    a.x = Math.min(r, Math.max(l, a.x));
    if (me && a.state === "run") {
      const s = a.stride;
      a.stride += (Math.abs(a.vx) * DT) / cycle(a.vx);
      if (Math.floor(s * 2) !== Math.floor(a.stride * 2)) say(w, "step", { x: a.x, y: a.y, soft: Math.abs(a.vx) < 90 });
    }
  }

  function strike(w, name) {
    const h = w.hero, m = MOVES[name], box = reach(h, m.box);
    for (const f of w.foes) {
      if (!here(f) || h.hit.has(f.id) || !touches(box, f.x, f.y, FOES[f.kind].w, FOES[f.kind].h)) continue;
      h.hit.add(f.id);
      const full = name === "heavy" && h.full;
      wound(w, f, m.dmg * (full ? 1.5 : 1), { poise: m.poise + (full ? 1 : 0), push: m.push * h.face, stop: m.stop + (full ? 0.04 : 0), heavy: name === "heavy", gain: name === "heavy" ? 12 : 8, y: h.y - 44 });
    }
  }
  function cut(w, name) { // a blade puts out a light in the air, and a heavy one brings down a weak wall
    const h = w.hero, box = reach(h, MOVES[name].box);
    for (const o of w.orbs) if (!o.done && touches(box, o.x, o.y + 8, 8, 16)) { o.done = true; h.energy = Math.min(100, h.energy + 4); say(w, "snuff", { x: o.x, y: o.y }); }
    if (name === "heavy") for (const d of L.DOORS) if (d.crack && barred(w, d) && Math.abs(h.x + h.face * 34 - d.x) < 44 && Math.abs(h.y - L.ground(d.x)) < 20) { took(w, "open-" + d.id); say(w, "crumble", { x: d.x, y: L.ground(d.x) }); }
  }
  function wound(w, f, dmg, o) {
    const F = FOES[f.kind], solid = F.body === "hollowed", cracked = f.armour && (o.heavy || o.void), open = f.state === "broken";
    if (f.armour && !cracked) dmg *= 0.4;
    if (open) dmg *= 1.4;
    f.hp -= dmg;
    f.flash = 0.09;
    f.seen = 3;
    f.aware = true;
    w.freeze = Math.max(w.freeze, o.stop);
    w.stats.hits++;
    w.hero.energy = Math.min(100, w.hero.energy + (o.gain || 0));
    const dir = Math.sign(o.push) || 1;
    say(w, "hit", { x: f.x - dir * F.w * 0.4, y: o.y ?? f.y - F.h * 0.55, dir, power: o.poise, clang: f.armour && !cracked, kind: f.kind, void: o.void, dmg });
    if (!(F.boss && w.time < (f.steady || 0))) f.poise += o.poise; // a great foe cannot be knocked about without end
    if (F.body === "whisperer") o = { ...o, push: o.push * 0.25 }; // too heavy to throw about
    if (f.hp <= 0) {
      if (w.holder === f.id) release(w, 0.5);
      go(f, "die");
      f.vx = F.body === "shade" || F.fall ? 0 : dir * (solid ? 40 : F.boss ? 60 : 120);
      if (f.kind === "shade") took(w, "met-shade");
      w.slow = 0.22;
      w.hero.hp = Math.min(w.hero.max, w.hero.hp + (F.boss ? w.hero.max : solid ? 18 : 7));
      say(w, "die", { x: f.x, y: f.y - F.h * 0.5, kind: f.kind, body: F.body, boss: F.boss, h: F.h, id: f.id });
    } else if (cracked) {
      f.armour = false;
      f.poise = 0;
      w.stats.broken++;
      if (w.holder === f.id) release(w, 0.4);
      go(f, "broken");
      f.vx = o.push * 0.4;
      say(w, "break", { x: f.x, y: f.y - 50, dir });
    } else if ((!solid && (!F.boss || f.poise >= 7)) || (solid && !f.armour && f.poise >= (F.boss ? 6 : 3) && !open)) {
      f.poise = 0;
      if (w.holder === f.id) release(w, 0.3);
      go(f, "hurt");
      f.steady = w.time + 3;
      f.vx = o.push;
      if (F.body === "wretched" && o.poise > 1) { f.vy = -120; f.ground = false; }
    } else f.vx += o.push * 0.12;
  }

  function hurt(w, f, dmg, push) {
    const h = w.hero;
    if (h.state === "down" || h.state === "relight") return false;
    if (h.state === "dodge" && h.t > 0.02 && h.t < 0.36) {
      if (!h.near) { h.near = true; w.slow = 0.3; w.stats.perfect++; h.energy = Math.min(100, h.energy + 22); say(w, "perfect", { x: h.x, y: h.y - 34 }); }
      return false;
    }
    if (h.inv > 0) return false;
    h.hp = Math.max(0, h.hp - dmg);
    h.inv = 0.95;
    h.face = Math.sign(f.x - h.x) || h.face;
    h.vx = push;
    w.freeze = Math.max(w.freeze, 0.1);
    w.stats.taken++;
    go(h, h.hp ? "hurt" : "down");
    say(w, h.hp ? "hurt" : "down", { x: h.x, y: h.y - 44, dir: Math.sign(push) });
    return true;
  }

  /* ---- enemies: only one attacks at a time, and each shows it first ---- */
  const release = (w, wait) => { w.holder = null; w.turn = wait; };
  function foe(w, f) {
    const h = w.hero, F = FOES[f.kind], dx = h.x - f.x, d = Math.abs(dx), free = h.state !== "down";
    if (f.home && !f.aware && (d > 900 || f.state === "gone")) return; // too far away to matter
    f.t += DT;
    f.flash = Math.max(0, f.flash - DT);
    f.wait = Math.max(0, f.wait - DT);
    f.seen = Math.max(0, (f.seen || 0) - DT);
    const turnTo = () => { f.face = Math.sign(dx) || f.face; }, take = () => { w.holder = f.id; };
    const ready = free && w.holder === null && w.turn <= 0 && f.wait <= 0;
    const big = F.size, solid = F.body === "hollowed", low = Math.abs(h.y - f.y);
    if (f.home && !F.boss) { // it notices what comes close, and lets go of what gets away
      const saw = f.aware;
      f.aware = free && low < 70 && h.x > f.home[0] - 60 && h.x < f.home[1] + 60 && d < F.sight * (saw ? 1.6 : 1) && L.space(h.x) === L.space(f.x);
      if (f.aware && f.state === "sleep") { go(f, "rise"); say(w, "stir", { x: f.x, y: f.y }); }
      else if (f.aware && !saw) { f.wait = Math.max(f.wait, 0.45); say(w, "stir", { x: f.x, y: f.y }); }
    }
    switch (f.state) {
      case "hidden": case "sleep": return;
      case "rise": if (f.t > 1.3) go(f, "idle"); break;
      case "enter": if (f.ground && f.t > 0.1) { go(f, "skid"); say(w, "thud", { x: f.x, y: f.y }); } break;
      case "idle": case "walk": case "run": {
        if (f.home && !f.aware && !F.boss) { // walking its own ground
          const to = f.post + Math.sin(w.time * 0.23 + f.id) * 46, away = to - f.x, on = Math.abs(away) > 8 ? 0.42 : 0;
          if (on) f.face = Math.sign(away);
          f.vx += (f.face * on * F.speed - f.vx) * 0.12;
          if ((on ? "walk" : "idle") !== f.state) go(f, on ? "walk" : "idle");
          f.stride += (Math.abs(f.vx) * DT) / (solid ? 40 : 34);
          break;
        }
        turnTo();
        if (F.body === "shade") {
          const pace = !free || w.holder === f.id ? 0 : d > 62 ? 1 : 0;
          f.vx += (f.face * pace * F.speed - f.vx) * 0.12;
          f.stride += (Math.abs(f.vx) * DT) / 46;
          if (ready && d < 96 && low < 40) { take(); go(f, "rear"); say(w, "tell", { id: f.id, x: f.x + f.face * 24, y: f.y - 72, kind: f.kind }); }
          break;
        }
        if (F.body === "whisperer") { whisperer(w, f, dx, ready); break; }
        if (F.body === "mourner") {
          const pace = d < 105 ? -1 : d > 215 ? 1 : 0;
          f.vx += (f.face * pace * F.speed - f.vx) * 0.08;
          if (ready && d < 270 && low < 90) { take(); go(f, "invoke"); say(w, "tell", { id: f.id, x: f.x, y: f.y - 70, kind: f.kind }); }
          break;
        }
        const far = (solid ? 58 : 118) * (solid ? big : 1), gap = d - far;
        const pace = !free ? 0 : solid ? (gap > 4 ? 1 : 0) : gap > 70 ? 2 : gap > 14 ? 1 : gap < -34 ? -1 : 0;
        f.vx += (f.face * pace * F.speed - f.vx) * 0.12;
        const next = !pace ? "idle" : pace === 2 ? "run" : "walk";
        if (next !== f.state) go(f, next);
        f.stride += (Math.abs(f.vx) * DT * Math.sign(pace || 1)) / ((solid ? 40 : pace === 2 ? 70 : 34) * big);
        if (!ready || low > 60) break;
        if (solid && d < 76 * big) { take(); go(f, w.rnd() < 0.55 ? "slam" : "sweep"); say(w, "tell", { id: f.id, x: f.x, y: f.y - 80 * big, kind: f.kind }); }
        else if (F.body === "wretched" && d < 44 * big) { take(); go(f, "swipe"); say(w, "tell", { id: f.id, x: f.x, y: f.y - 40, kind: f.kind }); }
        else if (F.body === "wretched" && d < 190 * big) { take(); go(f, "crouch"); say(w, "tell", { id: f.id, x: f.x, y: f.y - 34, kind: f.kind }); }
        break;
      }
      case "slam": case "sweep": {
        const slam = f.state === "slam", on = slam ? 0.75 : 0.57, off = slam ? 0.83 : 0.68;
        if (f.t < on - 0.18) turnTo(); // commits just before the blow, so a roll past it works
        f.vx = f.t > on - 0.06 && f.t < off ? f.face * (slam ? 130 : 170) : f.vx * 0.8;
        if (f.t >= on - 0.04 && !f.woosh) { f.woosh = true; say(w, "foeSwing", { x: f.x, y: f.y }); }
        if (f.t >= on && f.t <= off && !f.did && touches(reach(f, (slam ? [-14, 76, -96, 0] : [-14, 72, -78, -6]).map((v) => v * big)), h.x, h.y, 8, h.state === "dodge" ? 30 : 68)) f.did = hurt(w, f, Math.round((slam ? 32 : 24) * F.bite), f.face * 190);
        if (slam && f.t >= 0.79 && !f.boom) { f.boom = true; const x = f.x + f.face * 60 * big; say(w, "slam", { x, y: L.floor(x, f.y), power: F.boss ? 1.2 : 0.8, foe: true }); if (F.boss) w.rings.push({ x, y: f.y, r: 0 }); }
        if (!slam && F.chain && f.t > 0.82 && f.chain === undefined) f.chain = d < 100 * big && w.rnd() < F.chain;
        if (!slam && f.chain && f.t > 0.95) { f.woosh = f.boom = false; f.chain = undefined; go(f, "slam"); say(w, "tell", { id: f.id, x: f.x, y: f.y - 80 * big, kind: f.kind }); break; }
        if (f.t > (slam ? 1.7 : 1.35)) { f.chain = undefined; f.woosh = f.boom = false; f.wait = 0.5 + w.rnd() * 0.7; release(w, 0.25); go(f, "idle"); }
        break;
      }
      case "reveal": f.vx = 0; turnTo(); if (w.hush <= 0) go(f, "idle"); break;
      case "rear": // stops, raises itself, and shows both hands; the first one you ever meet takes longer
        f.vx *= 0.8;
        if (f.t < 0.5) turnTo();
        if (f.t > (has(w, "met-shade") ? 0.7 : 1)) { go(f, "lunge"); f.vx = f.face * 250; f.vy = -120; f.ground = false; say(w, "lunge", { x: f.x, y: f.y }); }
        break;
      case "rake": {
        const a = f.t - RAKE.warn, k = a / RAKE.len, back = f.back ? 1 - k : k;
        f.vx *= 0.8;
        if (f.t < RAKE.warn - 0.25) turnTo();
        if (a >= 0 && !f.woosh) { f.woosh = true; say(w, "foeSwing", { x: f.x, y: f.y }); }
        if (k >= 0 && k <= 1) { f.hand = f.x + f.face * (RAKE.near + back * (RAKE.far - RAKE.near)); if (!f.did && Math.abs(h.x - f.hand) < 22 && h.y > f.y - RAKE.high) f.did = hurt(w, f, RAKE.dmg, f.face * (f.back ? -140 : 170)); }
        if (k > 1.25 && f.phase > 1 && !f.back) { f.back = true; f.woosh = false; f.did = false; f.t = RAKE.warn - 0.35; say(w, "tell", { id: f.id, x: f.x + f.face * 200, y: f.y - 16, kind: f.kind }); break; } // late in the fight the arm comes back
        if (k > 2.4) rest(w, f, 0.6);
        break;
      }
      case "loom": // draws itself up, leans over where you stand, then falls there
        f.vx *= 0.8;
        if (f.t < 0.6) { turnTo(); f.mark = Math.min(f.home[1] - 50, Math.max(f.home[0] + 50, h.x)); }
        if (f.t > 0.95) { go(f, "pounce"); f.vx = Math.max(-420, Math.min(420, (f.mark - f.x) / 0.62)); f.vy = -280; f.ground = false; say(w, "lunge", { x: f.x, y: f.y }); }
        break;
      case "pounce":
        if (f.ground && f.t > 0.1) {
          if (Math.abs(h.x - f.x) < 74 && h.y > f.y - 60) hurt(w, f, 26, (Math.sign(h.x - f.x) || f.face) * 210);
          say(w, "slam", { x: f.x, y: f.y, power: 1.4, foe: true });
          f.vx = 0; go(f, "flat");
        }
        break;
      case "flat": f.vx = 0; if (f.t > (f.phase > 1 ? 1.15 : 1.5)) rest(w, f, 0.4); break; // the opening
      case "wail": // every mouth at once, and the floor answers: the pools follow you, one after another
        f.vx *= 0.8;
        if (f.t > 0.5 + (f.pools || 0) * 0.5 && (f.pools || 0) < (f.phase > 1 ? 5 : 3)) { f.pools = (f.pools || 0) + 1; const x = Math.min(f.home[1] - 20, Math.max(f.home[0] + 20, h.x + (f.pools > 1 ? h.vx * 0.35 : 0))); w.pools.push({ x, y: L.ground(x), t: 0 }); say(w, "pool", { x, y: L.ground(x) }); }
        if (f.t > (f.phase > 1 ? 3.3 : 2.4)) rest(w, f, 0.5);
        break;
      case "crouch":
        f.vx *= 0.8;
        if (f.t < 0.34) turnTo();
        if (f.t > 0.52) { go(f, "lunge"); f.vx = f.face * (F.boss ? 390 : 330); f.vy = F.boss ? -170 : -150; f.ground = false; say(w, "lunge", { x: f.x, y: f.y }); }
        break;
      case "lunge":
        if (!f.did && touches({ l: f.x - 24 * big, r: f.x + 24 * big, t: f.y - 38 * big, b: f.y - 4 }, h.x, h.y, 8, h.state === "dodge" ? 30 : 66)) f.did = hurt(w, f, Math.round(22 * F.bite), f.face * 170);
        if (f.ground && f.t > 0.1) { go(f, "skid"); say(w, "skid", { x: f.x, y: f.y, face: f.face }); }
        break;
      case "invoke":
        f.vx *= 0.85;
        turnTo();
        if (f.t > 0.85 && !f.did) { f.did = true; const x = f.x + f.face * 16, y = f.y - 62, a = Math.atan2(h.y - 38 - y, h.x - x); w.orbs.push({ id: f.id, x, y, vx: Math.cos(a) * ORB.speed, vy: Math.sin(a) * ORB.speed, t: 0 }); release(w, 0.45); say(w, "orb", { x, y }); }
        if (f.t > 1.35) { f.wait = 1.3 + w.rnd() * 1.2; if (w.holder === f.id) release(w, 0.3); go(f, "idle"); }
        break;
      case "skid": f.vx *= 0.9;
        if (F.boss && f.t > 0.42 && !f.twice && w.rnd() < 0.6) { f.twice = true; go(f, "crouch"); f.t = 0.12; say(w, "tell", { id: f.id, x: f.x, y: f.y - 50, kind: f.kind }); break; } // the Mother may leap again
        if (f.t > (F.body === "shade" && !f.did ? 1.1 : 0.8)) { f.twice = false; f.wait = 0.5 + w.rnd() * 0.9; if (w.holder === f.id) release(w, 0.3); go(f, "idle"); } break;
      case "swipe":
        f.vx *= 0.85;
        if (f.t < 0.3) turnTo();
        if (f.t >= 0.42 && !f.woosh) { f.woosh = true; f.vx = f.face * 120; say(w, "claw", { x: f.x + f.face * 28, y: f.y - 24, face: f.face }); }
        if (f.t >= 0.43 && f.t < 0.54 && !f.did && touches(reach(f, [0, 44 * big, -46 * big, 0]), h.x, h.y, 8, h.state === "dodge" ? 30 : 66)) f.did = hurt(w, f, Math.round(16 * F.bite), f.face * 130);
        if (f.t > 0.95) { f.woosh = false; f.wait = 0.6 + w.rnd() * 0.8; release(w, 0.25); go(f, "idle"); }
        break;
      case "hurt": f.vx *= 0.9; f.woosh = f.boom = false; if (f.t > (solid ? 0.5 : 0.38)) { f.back = false; f.pools = 0; f.wait = Math.max(f.wait, 0.35); go(f, "idle"); } break;
      case "broken": f.vx *= 0.85; f.woosh = f.boom = false; if (f.t > (F.boss ? 1.5 : 1.95)) { f.steady = w.time + 3; f.wait = 0.3; go(f, "idle"); } break;
      case "die": f.vx *= 0.9; if (f.t > (F.fall || (solid ? 2 : 1.4))) go(f, "gone"); break;
      default: return;
    }
    if (f.state === "gone") return;
    if (F.body === "whisperer" && here(f)) { const n = f.hp > f.max * 0.66 ? 0 : f.hp > f.max * 0.33 ? 1 : 2; if (n > (f.phase || 0)) { f.phase = n; f.next = "wail"; f.wait = Math.min(f.wait, 0.3); say(w, "phase", { n, x: f.x, y: f.y - F.h * 0.6 }); } }
    else if (F.boss && alive(f) && !f.half && f.hp < f.max / 2 && (f.state === "idle" || f.state === "walk" || f.state === "run")) { // the second half of a great fight
      f.half = true;
      if (solid) f.armour = true;
      else for (const s of [-1, 1]) { const x = Math.min(f.home[1] - 40, Math.max(f.home[0] + 40, h.x + s * 170)); w.foes.push(Object.assign(makeFoe("wretched", x, -1, s > 0 ? 1 : 0), { home: f.home, call: true, aware: true, state: "enter", y: L.ground(x) - 150, ground: false, post: x })); }
      say(w, solid ? "mend" : "howl", { x: f.x, y: f.y - F.h * 0.6 });
    }
    // enemies keep out of each other
    for (const o of w.foes) if (o !== f && here(o) && here(f) && Math.abs(o.x - f.x) < 34 && Math.abs(o.y - f.y) < 40) f.x += (f.x < o.x ? -1 : 1) * 0.4;
    move(w, f);
    // bodies have weight: only a roll or a leap passes through
    const side = f.x - h.x, over = (solid ? 38 * big : F.body === "mourner" ? 0 : 30 * big) - Math.abs(side);
    if (over > 0 && here(f) && f.state !== "lunge" && h.ground && Math.abs(h.y - f.y) < 30 && f.state !== "pounce" && !["dodge", "down", "relight"].includes(h.state)) {
      const by = Math.min(over, 3) * (Math.sign(side) || 1), stay = solid || F.boss ? 0.8 : 0.4;
      h.x = Math.min(w.gate[1], Math.max(w.gate[0], h.x - by * stay));
      const [l, r] = f.home || [LEFT, RIGHT];
      f.x = Math.min(r, Math.max(l, f.x + by * (1 - stay)));
    }
  }

  function rest(w, f, wait) { f.woosh = f.back = false; f.pools = 0; f.wait = wait + w.rnd() * 0.6 - (f.phase || 0) * 0.15; release(w, 0.2); go(f, "idle"); }
  function whisperer(w, f, dx, ready) { // slow on its feet; it picks what suits the distance, and never the same thing three times
    const d = Math.abs(dx), pace = d > 170 ? 1 : d < 70 ? -0.6 : 0;
    f.vx += (f.face * pace * FOES.whisperer.speed - f.vx) * 0.1;
    if (!ready) return;
    let act = f.next || (d > RAKE.far - 20 ? "loom" : f.phase && w.rnd() < 0.3 ? "wail" : w.rnd() < 0.55 ? "rake" : "loom");
    if (!f.next && act === f.last && f.again) act = act === "rake" ? "loom" : "rake";
    f.again = act === f.last; f.last = act; f.next = null;
    w.holder = f.id; f.pools = 0;
    go(f, act);
    say(w, "tell", { id: f.id, x: f.x + f.face * (act === "rake" ? 90 : 60), y: f.y - (act === "rake" ? 150 : 170), kind: f.kind, act });
  }

  function burst(w) {
    const b = w.burst;
    b.t += DT;
    const f = w.foes.find((q) => q.id === b.id);
    if (!b.done && f && here(f)) { b.x = f.x; b.y = f.y - FOES[f.kind].h * 0.5; }
    if (!b.done && b.t >= BURST.fly) {
      b.done = true;
      say(w, "burst", { x: b.x, y: b.y });
      w.freeze = Math.max(w.freeze, 0.08);
      for (const q of w.foes) if (here(q) && Math.hypot(q.x - b.x, q.y - FOES[q.kind].h * 0.5 - b.y) < BURST.r) wound(w, q, BURST.dmg, { poise: 3, push: (Math.sign(q.x - w.hero.x) || 1) * 130, stop: 0.12, void: true, y: q.y - FOES[q.kind].h * 0.5 });
    }
    if (b.t > 0.75) w.burst = null;
  }

  function flying(w) { // lights in the air, and rings that run along the ground: jump those
    const h = w.hero, tall = h.state === "dodge" ? 30 : 66;
    for (const o of w.orbs) {
      o.t += DT; o.x += o.vx * DT; o.y += o.vy * DT;
      if (!o.hit && !o.done && touches({ l: o.x - 6, r: o.x + 6, t: o.y - 6, b: o.y + 6 }, h.x, h.y, 8, tall)) { if (hurt(w, { x: o.x - o.vx }, ORB.dmg, Math.sign(o.vx) * 130)) o.done = true; else if (h.state === "dodge") o.hit = true; }
      if (o.t > ORB.life || o.y > L.ground(o.x)) o.done = true;
      if (o.done) say(w, "fade", { x: o.x, y: o.y });
    }
    w.orbs = w.orbs.filter((o) => !o.done);
    for (const q of w.rings) {
      q.r += RING.speed * DT;
      if (!q.hit && h.ground && Math.abs(h.y - L.ground(h.x)) < 4 && Math.abs(Math.abs(h.x - q.x) - q.r) < 9) q.hit = hurt(w, { x: q.x }, RING.dmg, (Math.sign(h.x - q.x) || 1) * 150) || h.state === "dodge";
    }
    w.rings = w.rings.filter((q) => q.r < RING.far);
    for (const q of w.pools) {
      q.t += DT;
      if (q.t > POOL.warn && !q.up) { q.up = true; say(w, "grasp", { x: q.x, y: q.y }); }
      if (q.up && !q.hit && Math.abs(h.x - q.x) < POOL.half && h.y > q.y - POOL.high) q.hit = hurt(w, { x: q.x }, POOL.dmg, (Math.sign(h.x - q.x) || 1) * 120);
    }
    w.pools = w.pools.filter((q) => q.t < POOL.warn + POOL.up);
  }

  const NONE = { move: 0, jump: false, attack: false, special: false, dodge: false, interact: false, down: false, walk: false };
  function step(w, input = NONE) {
    if (w.hush > 0) { w.hush -= DT; input = NONE; } // a scene is playing: nobody can act
    w.input = input;
    w.last ||= NONE;
    if (w.freeze > 0) { // the blow lands: the world holds its breath, but keys still register
      w.freeze -= DT;
      for (const k of ["jump", "attack", "special", "dodge"]) if (input[k] && !w.last[k]) w.hero.want[k] = 0.16;
      w.last = { ...input };
      return;
    }
    w.time += DT;
    w.slow = Math.max(0, w.slow - DT);
    w.turn = Math.max(0, w.turn - DT);
    if (w.lit && w.lit < 1) { w.lit = Math.min(1, w.lit + DT * 0.6); if (w.lit === 1) { w.log.lit = true; w.log.rest = "watch"; w.dirty = true; bounds(w); } }
    if (w.hearth && w.hearth < 1) w.hearth = Math.min(1, w.hearth + DT * 0.4);
    hero(w);
    if (w.burst) burst(w);
    for (const f of w.foes) foe(w, f);
    flying(w);
    arrive(w);
    const lair = w.lair || L.LAIRS.find((q) => !has(w, q.id) && w.hero.x > q.at[0] && w.hero.x < q.at[1]);
    if (lair) {
      const f = w.foes.find((q) => q.lair === lair.id), crowd = w.foes.filter((q) => q.call);
      if (!w.lair && f) { w.lair = lair; w.fighting = true; w.gate = lair.gate; f.aware = true; w.boss = f; f.wait = 1.2;
        if (f.kind === "whisperer") { // the first meeting is a scene; after a fall it is short
          const long = !has(w, "met-whisperer");
          took(w, "met-whisperer"); w.hush = long ? 4.8 : 1.6; w.hero.vx = 0; go(f, "reveal");
          for (const q of w.foes) if (q !== f && q.home && q.x > lair.gate[0] - 40 && q.x < lair.gate[1] + 200) q.state = "gone"; // the others flee until you next rest
          w.holder = null;
          say(w, "reveal", { name: lair.name, x: f.x, y: f.y, long });
        } else { go(f, f.armour ? "rise" : "idle"); say(w, "lair", { name: lair.name, x: f.x, y: f.y }); } }
      else if (w.lair && f && !alive(f)) { for (const q of crowd) if (alive(q)) { q.hp = 0; go(q, "die"); } w.lair = w.boss = null; w.pools = []; w.fighting = false; w.holder = null; took(w, lair.id); bounds(w); say(w, "slain", { name: lair.name, id: lair.id }); }
    }
    const v = WAVES[w.wave];
    if (v && w.hero.x > v.at && !w.fighting && L.space(w.hero.x).id === "woods") {
      w.fighting = true;
      w.gate = v.gate;
      say(w, "wave", { n: w.wave });
      for (const f of w.foes) if (f.wave === w.wave) {
        if (f.armour) go(f, "rise");
        else { go(f, "enter"); f.y = L.ground(f.x) - 150; f.vy = 0; f.ground = false; f.face = Math.sign(w.hero.x - f.x) || -1; f.vx = f.face * 60; }
      }
    } else if (w.fighting && !w.lair && w.foes.every((f) => f.wave !== w.wave || !alive(f))) {
      w.fighting = false;
      w.wave++;
      if (!WAVES[w.wave]) w.clear = true;
      w.log.wave = Math.max(w.log.wave, w.wave); w.dirty = true;
      bounds(w);
      w.holder = null;
      say(w, "won", { n: w.wave, last: w.clear });
    }
    w.last = { ...input };
  }
  return { create, step, enter, target, has, took, blank, POOL, RAKE, running, WAVES, MOVES, FOES, BURST, RING, DT, here };
})();
