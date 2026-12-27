/* The rules of a fight, in fixed steps of 1/60 second. No drawing, sound or saving here, so it can be tested alone.
   x runs right and negative y is up; land.js holds the ground. step() fills world.events for the picture and the sound. */
SW.combat = (() => {
  const DT = 1 / 60;
  const L = SW.land, WAVES = L.WAVES, LEFT = 26, RIGHT = L.W - 30;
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
    hollowed: { hp: 150, w: 13, h: 84, speed: 32, armour: true },
    wretched: { hp: 56, w: 22, h: 40, speed: 78, armour: false },
  };
  const BURST = { cost: 40, r: 62, dmg: 24, fly: 0.24 };

  function create(seed = 7, wave = 0) { // wave: where to begin again after a defeat
    let n = seed;
    const w = {
      time: 0, freeze: 0, slow: 0, wave, clear: false, lit: 0, turn: 0, holder: null, gate: [LEFT, RIGHT], found: false, read: false, events: [], burst: null, foes: [],
      rnd: () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; },
      hero: { x: L.START, y: 0, vx: 0, vy: 0, face: 1, push: 0, impact: 0, drop: 0, slow: false, state: "idle", t: 0, hp: 100, energy: 0, inv: 0, stride: 0, guard: 0, ground: true, coyote: 0, want: {}, held: 0, hit: new Set(), hurtBy: 0 },
      stats: { hits: 0, taken: 0, perfect: 0, broken: 0 },
    };
    if (wave) { w.hero.x = WAVES[wave].at - 90; w.found = wave > 1; }
    w.hero.y = L.ground(w.hero.x);
    w.gate[1] = WAVES[wave].gate[1];
    WAVES.forEach((v, i) => i >= wave && v.foes.forEach(([kind, x], k) => w.foes.push(makeFoe(kind, x, i, k))));
    return w;
  }
  let ids = 1;
  function makeFoe(kind, x, wave, k) {
    const f = FOES[kind];
    return { id: ids++, kind, wave, x, y: L.ground(x), ground: true, vx: 0, vy: 0, face: -1, state: kind === "hollowed" ? "sleep" : "hidden", t: 0, hp: f.hp, max: f.hp, armour: f.armour, poise: 0, stride: k * 0.4, wait: 0.5 + k * 0.7, did: false, flash: 0 };
  }

  const say = (w, type, o = {}) => w.events.push({ type, ...o });
  const go = (a, state) => { a.state = state; a.t = 0; a.did = false; };
  const alive = (f) => f.state !== "die" && f.state !== "gone";
  const here = (f) => alive(f) && f.state !== "hidden" && f.state !== "sleep" && f.state !== "enter" && f.state !== "rise";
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
    if (h.state === "relight") { h.vx = 0; if (h.t > 0.9 && !w.lit) { w.lit = 0.001; say(w, "relight"); } if (h.t > 2.8) go(h, "idle"); return move(w, h); }

    const near = w.foes.some((f) => here(f) && Math.abs(f.x - h.x) < 230);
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
        const aim = w.foes.filter(here).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x) + ((a.x - h.x) * h.face < 0 ? 60 : 0) - ((b.x - h.x) * h.face < 0 ? 60 : 0)).find((f) => Math.abs(f.x - h.x) < 260);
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
      if (h.t >= MOVES[h.state].on && h.t <= MOVES[h.state].off) strike(w, h.state);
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
      if (Math.abs(h.x - L.HOLLOW.spring) < 26 && (h.hp < 100 || h.energy < 100)) { h.hp = h.energy = 100; say(w, "spring", { x: L.HOLLOW.spring, y: h.y }); }
      else if (Math.abs(h.x - L.HOLLOW.stone) < 40) say(w, "read");
    }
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
    const [l, r] = me ? w.gate : [LEFT, RIGHT];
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
  function wound(w, f, dmg, o) {
    const F = FOES[f.kind], cracked = f.armour && (o.heavy || o.void), open = f.state === "broken";
    if (f.armour && !cracked) dmg *= 0.4;
    if (open) dmg *= 1.4;
    f.hp -= dmg;
    f.flash = 0.09;
    f.seen = 3;
    w.freeze = Math.max(w.freeze, o.stop);
    w.stats.hits++;
    w.hero.energy = Math.min(100, w.hero.energy + (o.gain || 0));
    const dir = Math.sign(o.push) || 1;
    say(w, "hit", { x: f.x - dir * F.w * 0.4, y: o.y ?? f.y - F.h * 0.55, dir, power: o.poise, clang: f.armour && !cracked, kind: f.kind, void: o.void, dmg });
    f.poise += o.poise;
    if (f.hp <= 0) {
      if (w.holder === f.id) release(w, 0.5);
      go(f, "die");
      f.vx = dir * (f.kind === "hollowed" ? 40 : 120);
      w.slow = 0.22;
      w.hero.hp = Math.min(100, w.hero.hp + (f.kind === "hollowed" ? 18 : 7));
      say(w, "die", { x: f.x, y: f.y - F.h * 0.5, kind: f.kind, h: F.h, id: f.id });
    } else if (cracked) {
      f.armour = false;
      f.poise = 0;
      w.stats.broken++;
      if (w.holder === f.id) release(w, 0.4);
      go(f, "broken");
      f.vx = o.push * 0.4;
      say(w, "break", { x: f.x, y: f.y - 50, dir });
    } else if (f.kind === "wretched" || (!f.armour && f.poise >= 3 && !open)) {
      f.poise = 0;
      if (w.holder === f.id) release(w, 0.3);
      go(f, "hurt");
      f.vx = o.push;
      if (f.kind === "wretched" && o.poise > 1) { f.vy = -120; f.ground = false; }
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
    f.t += DT;
    f.flash = Math.max(0, f.flash - DT);
    f.wait = Math.max(0, f.wait - DT);
    f.seen = Math.max(0, (f.seen || 0) - DT);
    const turnTo = () => { f.face = Math.sign(dx) || f.face; }, take = () => { w.holder = f.id; };
    const ready = free && w.holder === null && w.turn <= 0 && f.wait <= 0;
    switch (f.state) {
      case "hidden": case "sleep": return;
      case "rise": if (f.t > 1.3) go(f, "idle"); break;
      case "enter": if (f.ground && f.t > 0.1) { go(f, "skid"); say(w, "thud", { x: f.x, y: f.y }); } break;
      case "idle": case "walk": case "run": {
        turnTo();
        const far = f.kind === "hollowed" ? 58 : 118, gap = d - far;
        const pace = !free ? 0 : f.kind === "hollowed" ? (gap > 4 ? 1 : 0) : gap > 70 ? 2 : gap > 14 ? 1 : gap < -34 ? -1 : 0;
        f.vx += (f.face * pace * F.speed - f.vx) * 0.12;
        const next = !pace ? "idle" : pace === 2 ? "run" : "walk";
        if (next !== f.state) go(f, next);
        f.stride += (Math.abs(f.vx) * DT * Math.sign(pace || 1)) / (f.kind === "hollowed" ? 40 : pace === 2 ? 70 : 34);
        if (!ready) break;
        if (f.kind === "hollowed" && d < 76) { take(); go(f, w.rnd() < 0.55 ? "slam" : "sweep"); say(w, "tell", { id: f.id, x: f.x, y: f.y - 80, kind: f.kind }); }
        else if (f.kind === "wretched" && d < 44) { take(); go(f, "swipe"); say(w, "tell", { id: f.id, x: f.x, y: f.y - 40, kind: f.kind }); }
        else if (f.kind === "wretched" && d < 190) { take(); go(f, "crouch"); say(w, "tell", { id: f.id, x: f.x, y: f.y - 34, kind: f.kind }); }
        break;
      }
      case "slam": case "sweep": {
        const slam = f.state === "slam", on = slam ? 0.75 : 0.57, off = slam ? 0.83 : 0.68;
        if (f.t < on - 0.18) turnTo(); // commits just before the blow, so a roll past it works
        f.vx = f.t > on - 0.06 && f.t < off ? f.face * (slam ? 130 : 170) : f.vx * 0.8;
        if (f.t >= on - 0.04 && !f.woosh) { f.woosh = true; say(w, "foeSwing", { x: f.x, y: f.y }); }
        if (f.t >= on && f.t <= off && !f.did && touches(reach(f, slam ? [-14, 76, -96, 0] : [-14, 72, -78, -6]), h.x, h.y, 8, h.state === "dodge" ? 30 : 68)) f.did = hurt(w, f, slam ? 32 : 24, f.face * 190);
        if (slam && f.t >= 0.79 && !f.boom) { f.boom = true; say(w, "slam", { x: f.x + f.face * 60, y: L.ground(f.x + f.face * 60), power: 0.8, foe: true }); }
        if (f.t > (slam ? 1.7 : 1.35)) { f.woosh = f.boom = false; f.wait = 0.5 + w.rnd() * 0.7; release(w, 0.25); go(f, "idle"); }
        break;
      }
      case "crouch":
        f.vx *= 0.8;
        if (f.t < 0.34) turnTo();
        if (f.t > 0.52) { go(f, "lunge"); f.vx = f.face * 330; f.vy = -150; f.ground = false; say(w, "lunge", { x: f.x, y: f.y }); }
        break;
      case "lunge":
        if (!f.did && touches({ l: f.x - 24, r: f.x + 24, t: f.y - 38, b: f.y - 4 }, h.x, h.y, 8, h.state === "dodge" ? 30 : 66)) f.did = hurt(w, f, 22, f.face * 170);
        if (f.ground && f.t > 0.1) { go(f, "skid"); say(w, "skid", { x: f.x, y: f.y, face: f.face }); }
        break;
      case "skid": f.vx *= 0.9; if (f.t > 0.8) { f.wait = 0.5 + w.rnd() * 0.9; if (w.holder === f.id) release(w, 0.3); go(f, "idle"); } break;
      case "swipe":
        f.vx *= 0.85;
        if (f.t < 0.3) turnTo();
        if (f.t >= 0.42 && !f.woosh) { f.woosh = true; f.vx = f.face * 120; say(w, "claw", { x: f.x + f.face * 28, y: f.y - 24, face: f.face }); }
        if (f.t >= 0.43 && f.t < 0.54 && !f.did && touches(reach(f, [0, 44, -46, 0]), h.x, h.y, 8, h.state === "dodge" ? 30 : 66)) f.did = hurt(w, f, 16, f.face * 130);
        if (f.t > 0.95) { f.woosh = false; f.wait = 0.6 + w.rnd() * 0.8; release(w, 0.25); go(f, "idle"); }
        break;
      case "hurt": f.vx *= 0.9; f.woosh = f.boom = false; if (f.t > (f.kind === "hollowed" ? 0.5 : 0.38)) { f.wait = Math.max(f.wait, 0.35); go(f, "idle"); } break;
      case "broken": f.vx *= 0.85; f.woosh = f.boom = false; if (f.t > 1.95) { f.wait = 0.3; go(f, "idle"); } break;
      case "die": f.vx *= 0.9; if (f.t > (f.kind === "hollowed" ? 2 : 1.4)) go(f, "gone"); break;
      default: return;
    }
    if (f.state === "gone") return;
    // enemies keep out of each other
    for (const o of w.foes) if (o !== f && here(o) && here(f) && Math.abs(o.x - f.x) < 34) f.x += (f.x < o.x ? -1 : 1) * 0.4;
    move(w, f);
    // bodies have weight: only a roll or a leap passes through
    const side = f.x - h.x, over = (f.kind === "hollowed" ? 38 : 30) - Math.abs(side);
    if (over > 0 && here(f) && f.state !== "lunge" && h.ground && Math.abs(h.y - f.y) < 30 && !["dodge", "down", "relight"].includes(h.state)) {
      const by = Math.min(over, 3) * (Math.sign(side) || 1), stay = f.kind === "hollowed" ? 0.8 : 0.4;
      h.x = Math.min(w.gate[1], Math.max(w.gate[0], h.x - by * stay));
      f.x = Math.min(RIGHT, Math.max(LEFT, f.x + by * (1 - stay)));
    }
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

  const NONE = { move: 0, jump: false, attack: false, special: false, dodge: false, interact: false, down: false, walk: false };
  function step(w, input = NONE) {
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
    if (w.lit) w.lit = Math.min(1, w.lit + DT * 0.6);
    hero(w);
    if (w.burst) burst(w);
    for (const f of w.foes) foe(w, f);
    const v = WAVES[w.wave];
    if (v && w.hero.x > v.at && !w.fighting) {
      w.fighting = true;
      w.gate = v.gate;
      say(w, "wave", { n: w.wave });
      for (const f of w.foes) if (f.wave === w.wave) {
        if (f.kind === "hollowed") go(f, "rise");
        else { go(f, "enter"); f.y = L.ground(f.x) - 150; f.vy = 0; f.ground = false; f.face = Math.sign(w.hero.x - f.x) || -1; f.vx = f.face * 60; }
      }
    } else if (w.fighting && w.foes.every((f) => f.wave !== w.wave || !alive(f))) {
      w.fighting = false;
      w.wave++;
      w.gate = [LEFT, WAVES[w.wave] ? WAVES[w.wave].gate[1] : RIGHT];
      if (!WAVES[w.wave]) w.clear = true;
      w.holder = null;
      say(w, "won", { n: w.wave, last: w.clear });
    }
    if (w.clear && !w.lit && w.hero.ground && input.interact && !w.last.interact && Math.abs(w.hero.x - L.BEACON) < 46 && w.hero.state !== "relight") { w.hero.face = Math.sign(L.BEACON - w.hero.x) || 1; go(w.hero, "relight"); }
    w.last = { ...input };
  }
  return { create, step, running, WAVES, MOVES, FOES, BURST, DT, here };
})();
