/* The adventure on screen: camera, light, weather, effects, Puff, what people say, and the health display.
   The rules live in combat.js; this file only shows what they decide. */
SW.room = (() => {
  const C = SW.combat, A = SW.actors, Q = SW.poses, S = SW.shrine, F = SW.land, { clamp, hash, noise, Painter } = SW.paint, { h, icon } = SW.dom, TAU = Math.PI * 2;
  const R = (a, b) => a + Math.random() * (b - a), pick = (l) => l[(Math.random() * l.length) | 0], pause = () => new Promise((r) => setTimeout(r));
  const KEYS = { KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right", Space: "jump", KeyW: "jump", ArrowUp: "jump", KeyJ: "attack", KeyK: "special", KeyL: "dodge", ShiftLeft: "dodge", ShiftRight: "dodge", KeyE: "interact", KeyS: "down", ArrowDown: "down", KeyQ: "walk" };
  const G = S.G, FIRE = [F.BEACON, G + F.ground(F.BEACON) - 61], FISSURE = 3417, MID = 1540;
  const BLEND = { run: 0.1, idle: 0.14, stop: 0.07, turn: 0.05, land: 0.05, jump: 0.09, dodge: 0.04, a1: 0.05, a2: 0.05, a3: 0.05, heavy: 0.03 }; // seconds to flow into each state
  const STEEL = ["#59628c", "#b9c3df", "#ffffff"], VOID = ["#5a25b8", "#b078ff", "#ffffff"], BLOOD = ["#5a1a2c", "#d0603e", "#ffe0b0"];
  let app, root, el, ui, L, w, view = {}, parts = [], drops = [], views = new Map(), beat = 0, keys = {}, calm = false, running = false, opts, raf, last, acc, clock, cam, shake, tick, art, sp, hintAt, shown = new Set(), log, travelling;
  let saying, bubble, late, titled = 0, busy = false, gaze = null, waits = [], home = 0; // a conversation, Puff's bubble, a scene running, where the camera looks, what is due later, a bubble waiting for a place name to clear, and where the far pictures start

  const tex = (c) => { const t = PIXI.Texture.from(c); t.source.scaleMode = "nearest"; return t; };
  const sprite = (t, parent, o = {}) => { const s = new PIXI.Sprite(t); Object.assign(s, o); parent.addChild(s); return s; };

  /* ---- small painted effects ---- */
  function glowTex(n = 64) {
    const p = new Painter(n, n), m = (n - 1) / 2;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - m, y - m) / (n / 2), a = Math.max(0, 1 - d) ** 1.8; if (a > 0) p.px(x, y, "#ffffff", Math.round(a * 14 + SW.paint.bayer(x, y) * 0.8) / 14); }
    return tex(p.canvas());
  }
  const flare = (i) => { // the instant steel meets something
    const p = new Painter(72, 72), k = i / 5, c = 36;
    for (let n = 0; n < 9; n++) { const a = hash(n, 3) * TAU, r0 = 3 + k * 20, r1 = r0 + (8 + hash(n, 7) * 22) * (1 - k * 0.75); p.line([[c + Math.cos(a) * r0, c + Math.sin(a) * r0], [c + Math.cos(a) * r1, c + Math.sin(a) * r1]], n % 3 ? "#ffffff" : "#ffd8a0", { width: k < 0.3 ? 2 : 1 }); }
    if (i < 3) for (let y = -9; y <= 9; y++) for (let x = -20; x <= 20; x++) if (Math.abs(x) / (20 - i * 5) + Math.abs(y) / (5 - i) < 1 || Math.abs(x) / 4 + Math.abs(y) / (12 - i * 3) < 1) p.px(c + x, c + y, "#ffffff");
    return p.canvas();
  };
  const blast = (i) => { // the spirit breaks open, then falls back into itself
    const p = new Painter(160, 160), k = i / 10, c = 80, r = i < 2 ? 14 + i * 20 : 54 + 14 * (1 - (1 - (k - 0.2) / 0.8) ** 3), fade = clamp((k - 0.3) / 0.7);
    for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) {
      const d = Math.hypot(x - c, y - c), a = Math.atan2(y - c, x - c), n = noise(Math.cos(a) * 3 + 9 + i * 0.3, Math.sin(a) * 3 + 9 + d / 14), e = r * (0.8 + n * 0.4), wide = 16 * (1 - fade) + 1;
      if (d > e || n < fade * 0.8 - 0.1) continue;
      if (d > e - wide * 0.3) p.px(x, y, "#ffffff"); else if (d > e - wide * 0.62) p.px(x, y, "#c78cff"); else if (d > e - wide) p.px(x, y, "#7a34e0"); else if (i < 6 && n > 0.25 + k) p.px(x, y, i < 2 ? "#f1dcff" : "#10051f", 0.9);
    }
    for (let q = 0; q < 14; q++) { const a = (q / 14) * TAU + hash(q, 1), r0 = r * 0.7, r1 = r * (1.05 + hash(q, 2) * 0.35); if (i > 0 && i < 8) p.line([[c + Math.cos(a) * r0, c + Math.sin(a) * r0], [c + Math.cos(a) * r1, c + Math.sin(a) * r1]], q % 2 ? "#e6c4ff" : "#8b3cf0"); }
    return p.canvas();
  };
  const puff = (i) => { const p = new Painter(24, 24), k = i / 4; for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const d = Math.hypot(x - 12, (y - 13) * 1.2) / (5 + k * 6), n = noise(x / 4 + i, y / 4); if (d < 0.7 + n * 0.5 && n > k * 0.72 - 0.05) p.px(x, y, y < 11 + n * 3 ? "#8f93b8" : "#575b80", 0.62 - k * 0.3); } return p.canvas(); };
  const crack = () => { const p = new Painter(90, 16), r = SW.paint.rng(4); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; let x = 45, y = 7; for (let s = 0; s < 4; s++) { const nx = x + Math.cos(a + (r() - 0.5)) * 10, ny = y + Math.sin(a + (r() - 0.5)) * 2.4; p.line([[x, y], [nx, ny]], "#04030a", { width: s < 2 ? 2 : 1 }); x = nx; y = ny; } } return p.canvas(); };
  const COLD = ["#4a1b9c", "#9a4cff", "#e2b8ff"], WARM = ["#b8432e", "#f0913c", "#ffd98a"];
  const flame = (i, F = COLD) => { const p = new Painter(48, 60), t = i / 8; for (let y = 0; y < 60; y++) for (let x = 0; x < 48; x++) { const k = (56 - y) / 52, n = noise(x / 6, y / 8 + t * 8) * 0.6 + noise(x / 3, y / 5 + t * 16) * 0.4, u = Math.abs(x - 24 + Math.sin(y / 7 + t * TAU) * 3 * k) / (15 * (1 - k * 0.8)), v = u + k * 0.55 - n * 0.6; if (k > 0 && v < 0.62) p.px(x, y, v < 0.08 ? "#ffffff" : v < 0.24 ? F[2] : v < 0.42 ? F[1] : F[0], 0.95); } return p.canvas(); };

  async function paintAll(step) {
    const layers = {};
    for (const k of ["sky", "far", "mid", "reeds"]) { layers[k] = S[k](); step(); await pause(); }
    const pieces = [];
    for (let i = 0; i < SW.woods.count; i++) { pieces.push(SW.woods.piece(i * SW.woods.STEP)); step(); await pause(); }
    art = { layers, pieces, cover: SW.woods.cover(), thorns: SW.woods.thorns(), briar: SW.woods.thorns(150, 8), seal: SW.woods.seal(), finds: Object.fromEntries(["chest", "lore", "cap", "shard", "key"].map((k) => [k, SW.woods.find(k)])), open: SW.woods.find("chest", true), trunk: S.trunk(71), fog: [S.fog(1), S.fog(2)], flare: [0, 1, 2, 3, 4].map(flare), blast: Array.from({ length: 10 }, (_, i) => blast(i)), puff: [0, 1, 2, 3].map(puff), crack: crack(), flame: Array.from({ length: 8 }, (_, i) => flame(i)), warm: Array.from({ length: 8 }, (_, i) => flame(i, WARM)), kingdom: SW.woods.village.kingdom() };
    step();
  }

  function build() {
    root = new PIXI.Container();
    app.stage.addChild(root);
    const T = (list) => list.map(tex), layer = (f, y = 1) => { const c = new PIXI.Container(); c.f = f; c.fy = y; root.addChild(c); return c; };
    L = { glow: glowTex(), flare: T(art.flare), blast: T(art.blast), puff: T(art.puff), crack: tex(art.crack), layers: [], glows: [], fog: [] };
    const light = (parent, x, y, size, color, alpha, kind) => { const g = sprite(L.glow, parent, { x, y, tint: color, blendMode: "add", alpha }); g.anchor.set(0.5); Object.assign(g, { base: alpha, size: size / 64, kind, seed: Math.random() * 9 }); g.scale.set(g.size); L.glows.push(g); return g; };
    const fog = (parent, i, y, a, v, width) => { const s = new PIXI.TilingSprite({ texture: tex(art.fog[i]), width, height: 110, y }); Object.assign(s, { alpha: a, v }); parent.addChild(s); L.fog.push(s); return s; };
    const add = (c) => { L.layers.push(c); return c; };
    L.shafts = [];
    const fire = (x, y, k, kind) => { light(L.play, x, y - 18, 300 * k, 0x9a4cff, kind === "lit" ? 0 : 0.42, kind); const s = sprite(L.flames[0], L.play, { x, y }); s.anchor.set(0.5, 0.95); s.scale.set(k); return s; };
    L.sky = add(layer(0.05, 0.05)); sprite(tex(art.layers.sky), L.sky); L.sky.children[0].y = S.TOP; light(L.sky, ...S.MOON, 190, 0x7d92ff, 0.42, "slow");
    L.far = add(layer(0.2, 0.15)); sprite(tex(art.layers.far), L.far, { y: S.TOP }); fog(L.far, 0, 150, 0.5, 5, S.VISTA);
    L.realm = add(layer(0.2, 0.15)); sprite(tex(art.kingdom), L.realm, { y: S.TOP }); fog(L.realm, 0, 150, 0.45, 4, 1740); light(L.realm, ...SW.woods.village.WINDOW, 26, 0xffb860, 0.75, "slow");
    L.mid = add(layer(0.5, 0.4)); const trunks = tex(art.layers.mid); for (const x of [0, 1, 2, 3, 4].map((i) => i * MID)) sprite(trunks, L.mid, { x, y: S.TOP }); fog(L.mid, 1, 176, 0.85, -8, MID * 5);
    L.play = add(layer(1)); L.pieces = art.pieces.map((q) => sprite(tex(q.canvas), L.play, { x: q.x, y: q.y }));
    for (const [x, y] of F.LANTERNS) { light(L.play, x, y, 120, 0xff9a40, 0.5, "fire"); light(L.play, x, y, 34, 0xffe0a0, 0.8, "fire"); }
    for (const [x, y, k] of F.CRYSTALS) light(L.play, x, y - 14, 84 * k, 0x8b3cff, 0.5, "slow");
    L.window = light(L.play, S.ALTAR[0], 130, 210, 0x5a78ff, 0.32, "slow");
    light(L.play, F.HOLLOW.spring, G + 146, 110, 0xa060ff, 0.55, "slow");
    L.flames = T(art.flame);
    L.shrineFire = fire(S.ALTAR[0], 179, 0.5, "fire"); // the shrine's own light, small but never out
    L.flame = fire(...FIRE, 1, "lit"); L.flame.visible = false;
    // the great fire: one ember in black ash, then a real fire
    L.warm = T(art.warm); L.great = []; const hy = G + F.ground(F.HEARTH);
    for (const [x, k] of [[-17, 0.8], [16, 0.9], [0, 1.45]]) { const s = sprite(L.warm[0], L.play, { x: F.HEARTH + x, y: hy - 7 }); s.anchor.set(0.5, 0.95); s.k = k; L.great.push(s); }
    L.ember = light(L.play, F.HEARTH + 5, hy - 12, 64, 0xff8a30, 0.8, "none"); L.emberDot = sprite(PIXI.Texture.WHITE, L.play, { x: F.HEARTH + 4, y: hy - 13, width: 3, height: 2, tint: 0xffb050 });
    L.blaze = [light(L.play, F.HEARTH, hy - 40, 520 / 4, 0xff9a40, 0.62, "great"), light(L.play, F.HEARTH, hy - 30, 170, 0xffc070, 0.6, "great")]; L.blaze[0].texture = glowTex(256); L.blaze[0].size *= 4;
    // what bars the road, what can be found, and the smaller fires
    const stand = (c, x, y) => { const q = sprite(tex(c), L.play, { x, y }); q.anchor.set(0.5, 1); return q; };
    L.bars = { watch: stand(art.briar, F.GATE + 12, G + F.ground(F.GATE) + 6), thorns: stand(art.thorns, F.THORNS + 14, G + F.ground(F.THORNS) + 8), seal: stand(art.seal, 6590, G + F.ground(6590) + 3) };
    const looks = {}; for (const k in art.finds) looks[k] = tex(art.finds[k]);
    L.open = tex(art.open); L.shut = looks.chest; L.finds = {};
    for (const q of F.FINDS) { const y = G + (q.y ?? F.ground(q.x)), v = stand(art.finds.cap, q.x, y + 2); v.texture = looks[q.kind]; L.finds[q.id] = v; if (q.kind !== "chest") v.light = light(L.play, q.x, y - 12, q.kind === "cap" ? 46 : 60, { lore: 0x6f86ff, cap: 0x4ac0e0, shard: 0xa060ff, key: 0xffc860 }[q.kind], 0.5, "slow"); }
    L.hearth = sprite(L.flames[0], L.play, { x: 8620, y: G + F.ground(8620) - 6 }); L.hearth.anchor.set(0.5, 0.95); L.hearth.tint = 0xffd0a0; light(L.play, 8620, G + F.ground(8620) - 24, 260, 0xff9a40, 0.5, "fire");
    L.bellGlow = light(L.play, F.BELL + 12, G + F.ground(F.BELL) - 40, 190, 0x9a4cff, 0.4, "slow");
    for (const d of F.DOORS) if (d.id.endsWith("-out")) light(L.play, d.x, G + F.ground(d.x) - 36, 110, 0x7d92ff, 0.4, "slow");
    L.sparks = new Map(); L.ring = [];
    L.decals = new PIXI.Container(); L.shadow = new PIXI.Container(); L.foes = new PIXI.Container(); L.folk = new PIXI.Container(); L.hero = new PIXI.Container(); L.fx = new PIXI.Container();
    L.cover = new PIXI.Container(); sprite(tex(art.cover.canvas), L.cover, { x: art.cover.x, y: art.cover.y });
    L.play.addChild(L.decals, L.shadow, L.folk, L.foes, L.hero, L.cover, L.fx);
    L.near = new PIXI.Container(); root.addChild(L.near); L.mist = fog(L.near, 0, 0, 0.62, 13, 1060); L.mist.f = 1.12;
    L.rain = new PIXI.Container(); root.addChild(L.rain);
    L.front = new PIXI.Container(); root.addChild(L.front);
    const near = tex(art.trunk);
    for (const x of [90, 3150, 5240, 7150]) sprite(near, L.front, { x: x - 210 }); // never in front of a fight
    L.reeds = new PIXI.TilingSprite({ texture: tex(art.layers.reeds), width: 1060, height: 84 }); root.addChild(L.reeds);
    L.white = sprite(PIXI.Texture.WHITE, root, { alpha: 0, tint: 0xb9c4ff, blendMode: "add" });
    for (let i = 0; i < 150; i++) { const s = sprite(PIXI.Texture.WHITE, L.rain, { tint: 0xa8b4e8, width: 1, height: 7 + (i % 5) * 3, rotation: 0.16, alpha: 0.1 + (i % 4) * 0.05 }); drops.push({ s, x: Math.random() * 1060, y: Math.random() * 480, v: 380 + (i % 7) * 34, d: 0.7 + (i % 3) * 0.3 }); }
    // the spirit: body, light, and a place to be
    const c = document.createElement("canvas"); c.width = A.SW; c.height = A.SH;
    sp = { c, g: c.getContext("2d"), t: 0, x: 40, y: 180, vx: 0, vy: 0, power: 0, fear: 0, lean: 0, beat: -9, look: [1, 0], tex: tex(c), alert: 0 };
    sp.s = sprite(sp.tex, L.hero); sp.s.anchor.set(0.5, 38 / A.SH);
    for (const kind of ["tam", "silas"]) { const c = document.createElement("canvas"); c.width = 70; c.height = 96; const t = tex(c), s = sprite(t, L.folk); s.anchor.set(34 / 70, 90 / 96); L[kind] = { kind, c, g: c.getContext("2d"), tex: t, s, step: 0 }; }
  }

  // A place under the ground is painted the first time you go in, behind the fade
  async function dig(id) {
    if (id === "woods" || shown.has(id)) return;
    shown.add(id);
    for (let i = 0; ; i++) { const q = SW.woods.under(id, i); if (!q) break; const v = new PIXI.Sprite(tex(q.canvas)); v.position.set(q.x, q.y); L.play.addChildAt(v, 0); L.pieces.push(v); app.renderer.texture.initSource(v.texture.source); await pause(); }
  }
  // One canvas, texture and shadow for each body
  function body(a, kind) {
    let v = views.get(a);
    if (v) return v;
    const c = document.createElement("canvas"), fr = A.frame(kind), foe = C.FOES[kind], size = foe?.size || 1; c.width = fr.W; c.height = fr.H;
    v = { c, g: c.getContext("2d"), tex: tex(c), kind, fr, size, body: foe ? foe.body : "hero", pose: null, state: "", from: null, cloth: kind === "hero" ? new A.Cloth(5, 8, 6.4, [3.4, 9]) : foe.body === "hollowed" ? new A.Cloth(3, 8, 4.8 * size, [3.4 * size, 7 * size]) : null };
    v.shadow = sprite(L.glow, L.shadow, { tint: 0x000000, alpha: 0.75 }); v.shadow.anchor.set(0.5);
    v.s = sprite(v.tex, kind === "hero" ? L.hero : L.foes); v.s.anchor.set(fr.OX / fr.W, fr.OY / fr.H);
    if (kind !== "hero") { v.bar = new PIXI.Graphics(); L.fx.addChild(v.bar); }
    views.set(a, v);
    return v;
  }
  const over = new Set(["a1", "a2", "a3", "air", "heavy", "slam", "sweep"]);
  function pose(a, v) { const p = { clock, stride: a.stride, vy: a.vy, guard: a.guard || 0 }; 
    if (v.kind === "hero") Object.assign(p, { pace: C.running(a.vx), push: a.push, impact: a.impact, hard: a.hard });
    if (a.ground) p.lay = (dx) => { const d = F.floor(a.x + a.face * dx * v.size, a.y - 6) - a.y; return Math.abs(d) > 14 ? 0 : d / v.size; };
    return Q[v.body](a.state, a.t, p);
  }
  function clothStep(a, v) { // cloth runs with the rules, so it hangs still when time does
    if (!v.cloth || !v.joints) return;
    const base = -60 - Math.sin(clock * 0.9) * 70, pins = A.pins(v.joints, v.cloth.cols, v.kind === "hero" ? 14 : 13).map(([x, y]) => [a.x + x * a.face * v.size, a.y + y * v.size]);
    v.cloth.step(pins, C.DT, (r, c) => (base - a.vx * 3.2) * (0.6 + 0.5 * Math.sin(clock * 5 + r * 0.8 + c * 1.3)) - a.face * 90, a.face, a.y);
  }
  function warmth(x, y) { let m = 0; for (const [lx, ly] of F.LANTERNS) if (Math.abs(G + y - 40 - ly) < 110) { const k = 1 - Math.abs(lx - x) / 150; if (k > Math.abs(m)) m = k * (Math.sign(lx - x) || 1); } const k = w.hearth * (1 - Math.abs(F.HEARTH - x) / 330); if (k > Math.abs(m)) m = k * (Math.sign(F.HEARTH - x) || 1); return m; }
  const SHAPES = { mourner: "drawMourner", shade: "drawShade", whisperer: "drawWhisperer" };
  function draw(a, v) {
    if (SHAPES[v.body]) {
      const pt = new Painter(v.fr.W, v.fr.H), b = A.brush(pt, a.face, 1, v.fr);
      v.tip = A[SHAPES[v.body]](b, { ...v.fr, state: a.state, t: a.t, vx: a.vx, face: a.face, stride: a.stride, clock: clock + a.id * 1.7, sway: Math.sin(clock * 0.8), warn: C.RAKE.warn, len: C.RAKE.len, back: a.back, long: w.long });
      A.finish(pt, { face: a.face, warm: warmth(a.x, a.y), rim: "#7fa8d8", flash: a.flash > 0 ? clamp(a.flash * 11) : 0, ash: a.state === "die" ? clamp(v.body === "whisperer" ? (a.t - 2.5) / 1.6 : v.body === "shade" ? (a.t - 0.75) / 0.6 : (a.t - 0.5) / 0.85) : 0 });
      v.g.putImageData(new ImageData(pt.data, v.fr.W, v.fr.H), 0, 0);
      return v.tex.source.update();
    }
    let p = pose(a, v);
    if (a.state !== v.state) { v.from = v.pose; v.state = a.state; v.blendT = v.kind === "hero" ? BLEND[a.state] ?? 0.07 : 0.09; v.start = a.t; }
    const since = a.t - v.start;
    if (v.from && since < v.blendT) { const k = clamp((since + 0.012) / v.blendT); p = Q.blend(v.from, p, k * k * (3 - 2 * k)); }
    v.pose = p;
    const dims = v.kind === "hero" ? A.HERO : A.SOLDIER, pt = new Painter(v.fr.W, v.fr.H), b = A.brush(pt, a.face, v.size, v.fr), o = { x: a.x, y: a.y, face: a.face, clock, cloth: v.cloth, kind: v.kind, size: v.size };
    if (v.body === "wretched") A.drawWretched(b, p, { ...o, hot: a.state === "crouch" || (a.state === "swipe" && a.t < 0.45) });
    else {
      const j = (v.joints = Q.biped(p, dims));
      if (!v.cloth.pts) clothStep(a, v);
      if (v.kind === "hero") A.drawHero(b, j, { ...o, blink: clock % 4.3 > 4.18 || a.state === "down", tuck: p.rot > 0.4 && p.rot < 5.7, rot: p.rot, over: a.state === "a1" || a.state === "a3" || a.state === "heavy", power: a.state === "charge" ? (a.did ? 2 : a.t > 0.2 ? 1 : 0) : a.state === "heavy" && a.full ? 2 : 0 });
      else A.drawHollowed(b, j, { ...o, broken: !a.armour, asleep: a.state === "sleep" || (a.state === "rise" && a.t < 0.3), hot: (a.state === "slam" && a.t < 0.75) || (a.state === "sweep" && a.t < 0.57) });
    }
    const ash = a.state === "die" ? clamp((a.t - (v.body === "hollowed" ? 0.8 : 0.4)) / 0.95) : 0;
    A.finish(pt, { face: a.face, warm: warmth(a.x, a.y), rim: w.lit > 0.4 && Math.abs(a.x - F.BEACON) < 420 ? "#a887f0" : "#6f7fc4", flash: a.flash > 0 ? clamp(a.flash * 11) : 0, ash });
    if (over.has(a.state)) {
      const m = v.kind === "hero" ? C.MOVES[a.state] : a.state === "slam" ? { on: 0.72, off: 0.84 } : { on: 0.55, off: 0.7 };
      if (a.t > m.on - 0.03 && a.t < m.off + 0.07) {
        const js = [], cut = Math.max(0, a.t - m.off);
        for (let i = Math.floor(cut / 0.004); i < 24; i++) { const t = a.t - i * 0.004; if (t < m.on - 0.05) break; js.push(Q.biped(Q[v.body](a.state, t, { clock, stride: 0, vy: 0 }), dims)); }
        if (js.length > 2) A.trail(b, js, dims, v.kind !== "hero" ? BLOOD : a.state === "heavy" && a.full ? VOID : STEEL);
      }
    }
    v.g.putImageData(new ImageData(pt.data, v.fr.W, v.fr.H), 0, 0);
    v.tex.source.update();
  }

  /* ---- particles ---- */
  function bit(x, y, vx, vy, life, color, size = 1, o = {}) {
    if (parts.length > 420) return;
    const s = sprite(o.tex || PIXI.Texture.WHITE, o.under ? L.decals : L.fx, { x, y, tint: color, alpha: o.alpha ?? 1, blendMode: o.solid ? "normal" : "add" });
    if (o.tex) s.anchor.set(0.5, o.foot ? 0.7 : 0.5); else { s.width = o.long || size; s.height = size; }
    if (o.scale) s.scale.set(o.scale);
    parts.push({ s, x, y, vx, vy, life, max: life, g: o.g || 0, drag: o.drag ?? 1, sway: o.sway || 0, frames: o.frames, long: o.long, bounce: o.bounce, home: o.home, a: o.alpha ?? 1 });
  }
  const play = (x, y, frames, life, o = {}) => bit(x, y, 0, 0, life, o.tint ?? 0xffffff, 1, { tex: frames[0], frames, solid: true, ...o });
  const dust = (x, y, n, spread = 26) => { for (let i = 0; i < n; i++) bit(x + R(-6, 6), y - R(0, 4), R(-spread, spread), R(-14, -2), R(0.3, 0.6), 0xffffff, 1, { tex: L.puff[0], frames: L.puff, solid: true, drag: 3, foot: true }); };
  function sparks(x, y, dir, n, colors, v = 190) { for (let i = 0; i < n; i++) { const a = R(-0.9, 0.9), q = R(0.3, 1) * v; bit(x, y, Math.cos(a) * q * dir, Math.sin(a) * q - 40, R(0.16, 0.42), pick(colors), 1, { g: 420, long: R(2, 6), drag: 2, bounce: true }); } }
  const motes = (x, y, n, r = 26) => { for (let i = 0; i < n; i++) bit(x + R(-r, r), y + R(-r, r), R(-14, 14), R(-52, -12), R(0.6, 1.5), pick([0xb070ff, 0x7a34e0, 0xe6c4ff]), Math.random() > 0.6 ? 2 : 1, { sway: 12 }); };
  const kick = (n) => { if (!calm) shake = Math.max(shake, n); };

  function on(e) {
    const X = e.x, Y = e.y + S.G, snd = SW.audio.play;
    switch (e.type) {
      case "step": snd(e.soft ? "tread" : "step"); if (X > 1500 && X < 2300 || X > 2540 && X < 2960 || X > 5860 && X < 8400 && e.y > -60 || X > 9780 && X < 9900 || X > 15360 && X < 16640) bit(X, Y, R(-10, 10), -20, 0.3, 0x2c4a3a, 1, { solid: true, g: 120 }); else bit(X, Y, R(-16, 16), R(-30, -10), 0.25, 0x9fb0e8, 1, { g: 200 }); break;
      case "jump": snd("jump"); dust(X, Y, 3); break;
      case "land": snd("land"); dust(X, Y, 3 + Math.min(7, e.v / 80), 30 + e.v / 9); if (e.v > 440) { kick(3); snd("thud"); } break;
      case "scuff": snd("scuff"); for (let i = 0; i < 4; i++) dust(X + e.dir * (8 + i * 3), Y, 1, 30); for (let i = 0; i < 5; i++) bit(X + e.dir * 12, Y, e.dir * R(20, 80), R(-60, -15), 0.35, 0x4a4660, 1, { solid: true, g: 260 }); break;
      case "drop": snd("jump"); for (let i = 0; i < 14; i++) bit(X + R(-26, 26), Y + 4, R(-20, 20), R(-10, 60), R(0.4, 0.9), pick([0x393649, 0x282638, 0x3c5c49]), R(1, 3) | 0, { solid: true, g: 420 }); break;
      case "found": snd("won"); place("The Hollow Under the Road"); sp.power = 1; break;
      case "read": snd("click"); hint("\u201cWe buried the bell here, so the dead would not follow its voice.\u201d", 9); break;
      case "spring": snd("perfect"); motes(X, Y - 20, 40, 24); sp.power = 1; hint("The spring fills you, and Puff drinks too.", 4); break;
      case "dodge": snd("dodge"); dust(X, Y, 5, 40); break;
      case "swing": snd(e.move === "heavy" ? "heavy" : e.move === "a3" ? "swing3" : "swing"); break;
      case "charge": break;
      case "charged": snd("ready"); for (let i = 0; i < 14; i++) { const a = R(0, TAU); bit(X - w.hero.face * 18 + Math.cos(a) * 26, Y - 36 + Math.sin(a) * 26, -Math.cos(a) * 90, -Math.sin(a) * 90, 0.26, 0xd0a0ff, 1, { long: 3 }); } break;
      case "hit":
        snd(e.clang ? "clang" : e.power > 1 ? "crunch" : "hit");
        play(X, Y, L.flare, e.power > 1 ? 0.22 : 0.16, { solid: false, scale: e.power > 1 ? 2 : 1 });
        if (e.clang) sparks(X, Y, -e.dir, 12, [0xffe9b0, 0xffb050, 0xffffff], 210);
        else { sparks(X, Y, e.dir, 9 + e.power * 4, [0x9a4cff, 0x5a1fb0, 0xd9a8ff]); for (let i = 0; i < 5; i++) bit(X, Y, R(20, 120) * e.dir, R(-110, -10), R(0.4, 0.8), 0x2a0f45, 2, { g: 460, solid: true, bounce: true }); }
        kick(e.power > 2 ? 5 : e.power > 1 ? 3 : 1.4);
        sp.power = Math.max(sp.power, 0.45);
        if (e.clang) hint("Armor turns light blows. Hold J, then let go for a heavy strike.", 5);
        break;
      case "break": snd("break"); kick(6); for (let i = 0; i < 18; i++) bit(X + R(-8, 8), Y + R(-16, 12), R(-130, 130) + e.dir * 50, R(-190, -40), R(0.7, 1.4), pick([0x59616f, 0x3b4252, 0x7f8790]), R(2, 4) | 0, { g: 520, solid: true, bounce: true, drag: 0.4 }); motes(X, Y, 16); hint("Its core is open. Strike now!", 3); break;
      case "slam": kick(e.power * 5); snd("slam"); dust(X, Y, 9, 80); play(X, Y + 3, [L.crack], 2.4, { under: true, alpha: 0.8 }); for (let i = 0; i < 8; i++) bit(X + R(-12, 12), Y, R(-70, 70), R(-150, -50), R(0.4, 0.8), pick([0x50566d, 0x2b3045]), R(1, 3) | 0, { g: 520, solid: true, bounce: true }); break;
      case "tell": snd("tell"); play(X, Y, L.flare, 0.34, { scale: 1, tint: 0xff9ac0, solid: false }); if (Math.sign(e.x - w.hero.x) !== w.hero.face) { sp.alert = 0.7; sp.alertX = Math.sign(e.x - w.hero.x); } break;
      case "foeSwing": snd("bigSwing"); break;
      case "claw": snd("swing"); for (let i = 0; i < 3; i++) for (let q = 0; q < 9; q++) bit(X + e.face * (q - 6 + i * 2), Y - 16 + q * 3.4 + i * 4, e.face * 40, 40, 0.16, q > 6 ? 0xffffff : 0xffa080, 2); break;
      case "lunge": snd("snarl"); dust(X, Y, 5, 50); break;
      case "skid": case "thud": snd("land"); dust(X, Y, 6, 60); break;
      case "wave": snd("wave"); if (e.n === 1) hint("They leap where you stand. Roll through with L.", 5); if (e.n) thunder(); break;
      case "kindle": kindled(); break;
      case "cold": converse("cold").then(() => !w.asked && askQuest()); break;
      case "talk": if (e.id === "tam") (C.has(w, "tam") ? converse("tamLater") : meet("tam")); else (C.has(w, "silas") ? converse("silasLater") : meet("silas")); break;
      case "reveal": reveal(e); break;
      case "phase": snd("wave"); snd("snarl"); kick(6); motes(X, Y, 40, 60); break;
      case "pool": snd("tread"); break;
      case "grasp": snd("swing"); kick(1.5); for (let i = 0; i < 12; i++) bit(X + R(-18, 18), Y, R(-30, 30), R(-170, -60), R(0.3, 0.7), pick([0x5d4590, 0x8a6cc0, 0x291c42]), 2, { solid: true, g: 380 }); break;
      case "hurt": case "down": snd(e.type === "down" ? "fall" : "hurt"); kick(6); play(X, Y, L.flare, 0.2, { tint: 0xff7080, solid: false }); sparks(X, Y, e.dir, 12, [0xff5a6e, 0xa01c38]); sp.fear = 0.8; ui.root.classList.add("pain"); setTimeout(() => ui?.root.classList.remove("pain"), 220); if (e.type === "down") setTimeout(() => running && ending(false), 1700); break;
      case "perfect": snd("perfect"); for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; bit(X, Y, Math.cos(a) * 130, Math.sin(a) * 130, 0.34, 0xd9b0ff, 1, { long: 4, drag: 3 }); } sp.power = 1; float("Perfect dodge", X, Y - 40); break;
      case "cast": snd("cast"); sp.fly = { x: sp.x, y: sp.y }; break;
      case "burst": snd("burst"); kick(6); play(X, Y, L.blast, 0.5, { scale: 1, solid: true }); motes(X, Y, 26, 40); sparks(X, Y, 1, 12, [0xd9a8ff, 0xffffff], 240); sparks(X, Y, -1, 12, [0xd9a8ff, 0xffffff], 240); break;
      case "deny": snd("deny"); hint("Puff isn't ready. Landing blows gives him strength.", 3); break;
      case "die": snd(e.body === "hollowed" || e.body === "mourner" ? "die" : "yelp"); if (e.boss) { snd("break"); for (let i = 0; i < 30; i++) bit(X + R(-30, 30), Y + R(-30, 40), R(-150, 150), R(-200, -30), R(0.8, 1.8), pick([0xb070ff, 0xe6c4ff, 0x7a34e0]), 2, { g: 260 }); } kick(4); setTimeout(() => running && motes(X, Y, 34, e.h * 0.4), 600); for (let i = 0; i < 9; i++) setTimeout(() => running && bit(X + R(-10, 10), Y, 0, 0, 1, 0xff8a9c, 2, { home: true }), 300 + i * 40); break;
      case "won": snd(e.last ? "clear" : "won"); if (e.last) hint("The road falls silent. The old watch fire is waiting.", 6); else hint("The way ahead is open.", 3); break;
      case "stir": snd("snarl"); play(X, Y - (C.FOES.hollowed.h + 6), L.flare, 0.2, { scale: 1, tint: 0xff9ac0, solid: false }); break;
      case "orb": snd("cast"); for (let i = 0; i < 10; i++) bit(X, Y, R(-60, 60), R(-60, 60), 0.3, 0x9fdcff, 1, { long: 3, drag: 3 }); break;
      case "fade": case "snuff": for (let i = 0; i < (e.type === "snuff" ? 16 : 7); i++) bit(X, Y, R(-90, 90), R(-90, 60), R(0.2, 0.5), pick([0x9fdcff, 0xffffff]), 1, { long: 3, drag: 2 }); if (e.type === "snuff") { snd("hit"); float("Snuffed", X, Y - 24); } break;
      case "take": {
        const L2 = L.finds[e.id], got = [["cap", "Gravecap"], ["shard", "Void shard"], ["iron", "Old iron"]].filter(([k]) => e[k]).map(([k, n]) => `${n} x${e[k]}`);
        snd(e.kind === "chest" || e.kind === "key" ? "chest" : "coin"); motes(X, Y - 14, e.kind === "chest" ? 34 : 14, 14); sp.power = Math.max(sp.power, 0.6);
        if (e.kind === "chest") { L2.texture = L.open; if (e.ember) { snd("relight"); kick(2); place("An Ember of the Keepers"); hint(`Your health grows to ${w.hero.max}. Also found: ${got.join(", ")}`, 7); } else hint(`Found: ${got.join(", ")}`, 5); }
        else if (e.kind === "key") hint("The sexton\u2019s key. The crypt in Ashmere will open now.", 7);
        else float(got.join(", "), X, Y - 34);
        break;
      }
      case "lore": snd("click"); read(e); break;
      case "locked": snd("deny"); hint(e.text, 6); break;
      case "door": snd("land"); travel(e.id); break;
      case "crumble": snd("break"); kick(6); dust(X, Y, 14, 90); for (let i = 0; i < 26; i++) bit(X + R(-20, 20), Y - R(0, 64), R(-120, 120), R(-160, -20), R(0.7, 1.4), pick([0x50566d, 0x383d53, 0x6e748b]), R(2, 5) | 0, { g: 520, solid: true, bounce: true }); hint("The wall was hiding a door.", 5); break;
      case "rest": snd("relight"); motes(X, Y - 20, 30, 30); sp.power = 1; hint(`You rest at ${e.name}. What prowls the woods has returned.`, 5); break;
      case "place": if (!(w.named === undefined)) place(e.name); snd("won"); break;
      case "lair": snd("wave"); snd("bigSwing"); place(e.name); thunder(); break;
      case "mend": snd("clang"); kick(5); motes(X, Y, 40, 40); hint("The iron closes over its heart again. Break it once more.", 5); break;
      case "howl": snd("snarl"); snd("wave"); kick(5); hint("The Mother calls her young.", 4); break;
      case "slain": snd("clear"); if (e.id === "whisperer") { SW.audio.mood("hush"); rescued(); } else hint(e.id === "warden" ? "The Warden is still. Its bell is waiting to be rung." : "The den is quiet. Something glows in the nest.", 7); break;
      case "toll": snd("thunder"); snd("relight"); snd("clear"); kick(9); motes(X, Y - 60, 60, 70); w.rung = 0.01; for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; bit(X, Y - 60, Math.cos(a) * 260, Math.sin(a) * 260, 0.7, 0xe6c4ff, 2, { long: 7, drag: 1 }); } hint("The bell is heard across the woods. Far above, the thorns on the king\u2019s road let go.", 9); break;
      case "relight": snd("relight"); kick(3); hint(""); break;
    }
  }
  function thunder() { if (!calm) { L.white.alpha = 0.34; setTimeout(() => { L.white.alpha = 0.2; }, 120); } setTimeout(() => running && SW.audio.play("thunder"), 500); }

  // Through a door: darken, paint what lies behind it if need be, step out on the other side
  async function travel(id) {
    if (travelling) return;
    hush();
    travelling = true; keys = {};
    const mine = ui;
    ui.shade.classList.add("on");
    await new Promise((r) => setTimeout(r, 380));
    try {
      if (running && ui === mine) { await dig(F.space(F.DOORS.find((d) => d.id === id).to).id); if (running && ui === mine) { C.enter(w, id); settle(); ui.shade.classList.remove("on"); } }
    } finally { travelling = false; last = 0; }
  }
  function settle() { // put the camera and the spirit where the Wanderer now is
    const o = w.hero;
    sp.x = o.x - 24; sp.y = G + o.y - 76;
    Object.assign(cam, { at: -999, px: 0, py: 0, vx: 0, vy: 0, lead: 0, ref: o.y, y: G + o.y - view.h * SKYLINE });
    cam.x = within(o.x - view.w / 2);
    const id = F.space(o.x).id, town = id === "hearth", under = !town && id !== "woods";
    home = town ? F.VILLAGE : 0; // the far pictures are laid out from the start of the place you are in
    L.sky.visible = L.reeds.visible = !under; L.realm.visible = town;
    for (const c of [L.far, L.mid, L.front, L.rain]) c.visible = id === "woods";
    L.mist.alpha = under ? 0.3 : town ? 0.4 : 0.62;
    SW.audio.rain(id === "woods"); mood();
  }
  const within = (x) => { const q = F.space(w.hero.x), m = (q.l + q.r - view.w) / 2; return clamp(x, Math.min(q.l, m), Math.max(q.r - view.w, m)); };
  const mood = () => SW.audio.mood(w.boss?.kind === "whisperer" ? "fight" : F.space(w.hero.x).id !== "hearth" ? "calm" : w.hearth ? "warm" : "cold");

  /* ---- what people say ---- */
  const wait = (s) => new Promise((r) => waits.push([clock + s, r])); // by the game's clock, so it stops when the game is paused
  function hush() { saying = bubble = late = null; if (ui) { ui.talk.hidden = true; ui.bubble.hidden = true; } }
  // Plays one conversation and resolves when it is over. If the room closes or restarts first, it never does
  function converse(id) {
    return new Promise((over) => {
      const lines = [...SW.story.talks[id]]; keys = {}; bubble = null; ui.hint.classList.remove("show");
      const next = () => {
        const l = lines.shift(); keys = {};
        if (!l) { saying = null; ui.talk.hidden = true; el.focus(); return over(); }
        const ask = l.ask;
        if (!ask) { const [who, face, text] = l; sp.mood = who === "puff" ? face : sp.mood; SW.audio.play("click"); const c = A.portrait(who, face, opts.spirit); c.className = "px"; ui.words.replaceChildren(c, h("div", {}, h("b", {}, { puff: "Puff", tam: "Tam", silas: "Silas" }[who]), h("p", { role: "status" }, text))); }
        ui.say.replaceChildren(...(ask ? ask.map(([label, ...answer]) => h("button.btn", { onclick: () => { lines.unshift(...answer); next(); } }, label)) : [h("button.btn", { onclick: next }, lines.length ? "Next" : "Done"), h("span.small", {}, h("kbd", {}, "E"))]));
        ui.say.querySelector("button").focus({ preventScroll: true });
      };
      saying = id; ui.talk.hidden = false; next();
    });
  }
  const quip = (text, face, s = 5) => { bubble = { text, face, until: clock + s }; sp.mood = face; ui.bubble.textContent = text; ui.bubble.hidden = false; };
  const scene = async (fn) => { busy = true; keys = {}; const mine = w; await fn(); if (w === mine) { busy = false; gaze = null; } };
  function askQuest() { // the only thing the fire wants is outside the game
    view.paused = true;
    panel("The fire needs a spark", [h("p", {}, "Finish one real quest, then come back. You will wake up right here.")], [["Stay a while", resume], ["Go to your quests", () => { close(); location.hash = "home"; setTimeout(() => document.getElementById("view").scrollIntoView(), 60); }, true]]);
  }
  function kindled() {
    SW.audio.play("relight"); kick(3); hint("");
    for (let i = 0; i < 46; i++) bit(F.HEARTH + R(-30, 30), G + F.ground(F.HEARTH) - R(8, 40), R(-60, 60), R(-190, -50), R(0.8, 2.2), pick([0xffb65c, 0xf0913c, 0xffe9b0]), R(1, 3) | 0, { sway: 16, drag: 0.6 });
    scene(async () => { await wait(2.6); mood(); await converse("lit"); await arrive("tam"); await converse("tam"); C.took(w, "tam"); await lookOut(); });
  }
  async function arrive(kind) { // someone walks in from the east
    const f = L[kind], spot = F.FOLK.find((q) => q.id === kind), to = kind === "silas" ? clamp(w.hero.x + 70, 10520, 11180) : spot.x;
    f.at = { x: Math.max(to + 60, Math.min(to + 330, cam.x + view.w + 40)), to };
    while (Math.abs(f.at.x - to) > 1) await wait(0.1);
    w.hero.face = Math.sign(to - w.hero.x) || 1; await wait(0.4);
  }
  async function lookOut() { // the road out, and one window burning a long way off
    gaze = F.HEARTH + 420; await wait(1.8); quip(SW.story.others, "", 6); await wait(5.5); gaze = null; await wait(0.8);
    hint(w.level >= 2 || w.all ? "The road past the gate leads to Whispering Woods." : "The road to Whispering Woods opens at Level 2. Real quests raise your level.", 9);
  }
  function meet(who) { // picks the story up if it was left halfway
    scene(async () => { await converse(who); C.took(w, who); w.dirty = true; if (who === "tam") await lookOut(); else await beyond(); });
  }
  function rescued() { scene(async () => { await wait(4.6); mood(); await arrive("silas"); await converse("silas"); C.took(w, "silas"); w.dirty = true; await beyond(); }); }
  async function beyond() { // over the broken bridge, toward the next stage
    gaze = F.W; await wait(4.2); gaze = null; await wait(0.6); L.silas.at = null;
    place("Whispering Woods is quiet"); hint("Stage 2 is finished. Silas is on his way to The Last Hearth. The stair at the broken bridge leads to the Sunken Chapel.", 10);
  }
  function reveal(e) { // the music drops, the camera finds it, Puff hides, it rises, its name, then the fight
    w.long = e.long; gaze = e.x - 40; keys = {}; bubble = null; ui.bubble.hidden = true;
    SW.audio.mood("hush"); sp.fear = e.long ? 5 : 2; const mine = w, t = e.long ? [0.7, 3.3, 4.7] : [0.1, 0.7, 1.5];
    const at = (s, fn) => wait(s).then(() => w === mine && fn());
    at(t[0], () => { SW.audio.play("snarl"); kick(4); }); at(t[1], () => { place(e.name); SW.audio.play("wave"); thunder(); kick(5); }); at(t[2], () => { gaze = null; mood(); });
  }
  function story(dt) { // once a frame: bubbles, hints and people
    const o = w.hero, x = o.x, has = (id) => C.has(w, id);
    waits = waits.filter(([t, go]) => clock < t || go());
    if (bubble && clock > bubble.until) { bubble = null; ui.bubble.hidden = true; sp.mood = ""; }
    if (!busy && !saying && !w.fighting && o.state !== "down") {
      if (w.log.rest === "wake" && !has("p-hello") && x < F.WAKE + 40 && F.space(x).id === "hearth" && clock > 1.6) { C.took(w, "p-hello"); scene(async () => { await converse("hello"); hint("A and D to move. Follow the road.", 6); }); return; }
      const said = !bubble && !late && SW.story.bubbles.find((q) => x > q.l && x < q.r && !has(q.id) && !(q.until && has(q.until)));
      if (said) { C.took(w, said.id); late = said; }
      if (late && clock > titled) { quip(late.text, late.face); late = null; }
      const tip = SW.story.hints.find((q) => x > q.l && x < q.r && !has(q.id));
      if (tip) { C.took(w, tip.id); hint(tip.text, 6); }
    }
    if (bubble) { const X = ((sp.x - cam.px) * view.s) / view.dpr, Y = ((sp.y - 26 - cam.py) * view.s) / view.dpr, half = ui.bubble.offsetWidth / 2 + 10; ui.bubble.style.left = `${clamp(X, half, el.clientWidth - half)}px`; ui.bubble.style.top = `${Math.max(ui.bubble.offsetHeight + 12, Y)}px`; }
    for (const kind of ["tam", "silas"]) {
      const f = L[kind], spot = F.FOLK.find((q) => q.id === kind && has(q.after) && !(q.until && has(q.until))), walks = f.at && Math.abs(f.at.x - f.at.to) > 1, X = f.at ? f.at.x : spot && (kind !== "tam" || has("tam") || !busy) && !(kind === "silas" && busy) ? spot.x : null;
      f.s.visible = X !== null && Math.abs(X - cam.x - view.w / 2) < view.w / 2 + 60; if (!f.s.visible && !walks) continue;
      if (walks) { const d = Math.sign(f.at.to - f.at.x), v = Math.min(kind === "tam" ? 74 : 62, Math.abs(f.at.to - f.at.x) / dt); f.at.x += d * v * dt; f.step += (v * dt) / (kind === "tam" ? 30 : 40); f.face = d; } else f.face = Math.sign(o.x - X) || 1;
      f.s.position.set(snap(X), G + snap(F.ground(X))); f.s.scale.x = f.face;
      if (f.beat === beat >> 2) continue;
      f.beat = beat >> 2; const p = new Painter(70, 96); A.drawFolk(A.brush(p, f.face, 1, { OX: 34, OY: 90 }), { kind, walk: walks, step: f.step, clock, blink: clock % 4.1 > 3.95, lift: saying && kind === "silas" });
      A.finish(p, { face: f.face, warm: warmth(X, F.ground(X)), rim: "#6f7fc4" }); f.g.putImageData(new ImageData(p.data, 70, 96), 0, 0); f.tex.source.update();
    }
  }
  function read(e) { view.paused = true; panel(e.name, [h("p", {}, "\u201c" + e.text + "\u201d")], [["Close", resume, true]]); }

  /* ---- the words around the fight ---- */
  function hint(text, seconds = 4) { if (!ui) return; ui.hint.textContent = text; ui.hint.classList.toggle("show", !!text); hintAt = clock + seconds; }
  function float(text, x, y) { const f = h("b.float", { style: `left:${((x - cam.x) * view.s) / view.dpr}px;top:${((y - cam.y) * view.s) / view.dpr}px` }, text); ui.root.append(f); setTimeout(() => f.remove(), 900); }
  function place(name) { titled = clock + 2.8; if (bubble && !busy) { late = bubble; bubble = null; ui.bubble.hidden = true; } ui.place.textContent = name; ui.place.classList.remove("on"); void ui.place.offsetWidth; ui.place.classList.add("on"); }
  // What E or S would do right here
  function prompt() {
    if (busy || saying) { ui.asked = null; return ui.prompt.classList.remove("show"); }
    const o = w.hero, near = (x, r) => Math.abs(o.x - x) < r, low = F.inHollow(o.x, o.y);
    const q = travelling ? null : C.target(w), said = q && (q.act === "kindle" ? (w.sparks > 0 ? "Give the fire your spark" : "Look into the cold fire") : q.act === "talk" ? `Talk to ${q.id === "tam" ? "Tam" : "Silas"}` : q.act === "relight" ? "Light the watch fire" : q.act === "bell" ? "Ring the buried bell" : q.act === "door" ? q.text : q.act === "rest" ? "Rest by the fire" : q.kind === "chest" ? "Open the chest" : q.kind === "lore" ? "Read" : q.kind === "key" ? "Take the key" : q.kind === "cap" ? "Pick the gravecap" : "Take the void shard");
    const t = !o.ground || w.fighting ? "" : said ? "E|" + said : low && near(F.HOLLOW.spring, 26) && (o.hp < o.max || o.energy < 100) ? "E|Drink" : low && near(F.HOLLOW.stone, 40) ? "E|Read the stone" : !low && o.y === 0 && near(FISSURE, 32) ? "S|Drop through the roots" : "";
    if (t === ui.asked) return;
    ui.asked = t;
    ui.prompt.classList.toggle("show", !!t);
    if (t) { const [k, text] = t.split("|"); ui.prompt.replaceChildren(h("kbd", {}, k), " " + text); }
  }
  function hud() {
    prompt();
    if (!w.named && w.hero.x > 1330 && F.space(w.hero.x).id === "woods") { w.named = true; place("Whispering Woods"); }
    const o = w.hero;
    ui.hp.style.transform = `scaleX(${o.hp / o.max})`;
    ui.lag.style.transform = `scaleX(${o.hp / o.max})`;
    if (ui.max !== o.max) { ui.max = o.max; ui.hpBox.style.width = `${(o.max / 100) * 100}%`; ui.hpBox.setAttribute("aria-valuemax", o.max); }
    ui.en.style.transform = `scaleX(${o.energy / 100})`;
    ui.root.classList.toggle("ready", o.energy >= C.BURST.cost);
    ui.root.classList.toggle("low", o.hp > 0 && o.hp <= 30);
    if (ui.hpBox.dataset.v !== String(o.hp)) { ui.hpBox.dataset.v = o.hp; ui.hpBox.setAttribute("aria-valuenow", o.hp); }
    const b = w.boss;
    ui.boss.classList.toggle("on", !!b && b.state !== "reveal");
    if (b) { if (ui.bossId !== b.id) { ui.bossId = b.id; ui.boss.firstChild.textContent = w.lair.name; } ui.bossHp.style.transform = `scaleX(${clamp(b.hp / b.max)})`; ui.bossBar.classList.toggle("iron", b.armour); }
    if (hintAt && clock > hintAt) { hintAt = 0; ui.hint.classList.remove("show"); }
  }
  function panel(title, lines, buttons) {
    keys = {};
    ui.card.replaceChildren(h("div.panel.card", { role: "dialog", "aria-label": title }, h("h2", {}, title), ...lines, h("div.actions", {}, buttons.map(([label, run, main]) => h("button.btn" + (main ? "" : ".ghost"), { onclick: run }, label)))));
    ui.card.hidden = false;
    ui.card.querySelector(".btn:not(.ghost)")?.focus({ preventScroll: true });
  }
  const keysTable = () => h("dl.keys", {}, [["A  D", "Move"], ["Q", "Walk or run"], ["Space", "Jump"], ["S", "Drop through roots"], ["J", "Strike, up to three in a row"], ["Hold J", "Heavy strike, breaks armor"], ["K", "Send Puff"], ["L or Shift", "Roll through a blow"], ["E", "Open, read, rest, talk, go in"]].map(([k, t]) => [h("dt", {}, k), h("dd", {}, t)]));
  function stop() {
    if (!running || !ui.card.hidden) return;
    view.paused = true;
    panel("Paused", [chart(), satchel(), keysTable()], [["Leave", close], ["Continue", resume, true]]);
  }
  function chart() { // where you are on the road through this stage
    const id = F.space(w.hero.x).id, [name, stops, next] = SW.story.map[id === "hearth" ? "hearth" : "woods"], names = Object.fromEntries(F.PLACES), here = F.PLACES.filter(([q, , l, r, t = -999, b = 999]) => w.hero.x > l && w.hero.x < r && w.hero.y > t && w.hero.y < b).pop()?.[0];
    return h("div.chart-road", {}, h("b", {}, name), h("ol", {}, stops.map((q) => h("li" + (q === here ? ".here" : w.log.seen.includes(q) ? ".seen" : ""), {}, w.log.seen.includes(q) ? names[q] : "?", q === here && h("i", {}, "You are here"))), h("li.next", {}, next)));
  }
  function satchel() { // what has been found so far
    const g = w.log, all = F.FINDS.filter((q) => q.kind !== "lore"), lore = F.FINDS.filter((q) => q.kind === "lore"), had = (l) => l.filter((q) => C.has(w, q.id)), known = had(lore);
    const row = ([k, v]) => [h("dt", {}, String(v)), h("dd", {}, k)];
    return h("div.satchel", {}, h("dl.keys", {}, [["Gravecaps", g.cap], ["Void shards", g.shard], ["Old iron", g.iron], ["Embers of the Keepers", `${g.ember} of 4`]].map(row)), h("dl.keys", {}, [["Places found", `${g.seen.length} of ${F.PLACES.length}`], ["Things gathered", `${had(all).length} of ${all.length}`], ["Writings read", `${known.length} of ${lore.length}`], ...(g.key ? [["The sexton\u2019s key", "\u2713"]] : [])].map(row)),
      known.length ? h("details", {}, h("summary", {}, "Read the writings again"), ...known.map((q) => h("p", {}, h("b", {}, q.name), " \u201c" + q.text + "\u201d"))) : "");
  }
  function resume() { ui.card.hidden = true; view.paused = false; last = 0; (saying ? ui.say.querySelector("button") : el).focus(); }
  function ending(won) {
    const s = w.stats, t = Math.round(w.time);
    if (won) panel("The watch fire burns again", [h("p", {}, "The road out of the woods is lit, for now."), h("dl.keys", {}, [["Time", `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`], ["Blows taken", String(s.taken)], ["Perfect dodges", String(s.perfect)], ["Armor broken", String(s.broken)]].map(([k, v]) => [h("dt", {}, k), h("dd", {}, v)]))], [["Return home", close], ["Fight again", () => restart(0)], ["Go on east", () => { w.free = true; resume(); hint("The briars burn away. The road goes on, and the fires will remember you.", 6); }, true]]);
    else panel("The void carries you back", [h("p", {}, /wake|hearth/.test(log.rest) ? "You wake in the village. Nothing you earned is lost." : w.wave < C.WAVES.length ? "You wake where the last fight began. Nothing you earned is lost." : "You wake by the last fire you rested at. Everything you found is still yours.")], [["Return home", close], ["Rise again", () => restart(w.wave), true]]);
  }
  function restart(wave) {
    for (const v of views.values()) { v.s.destroy(); v.shadow.destroy(); v.bar?.destroy(); v.tex.destroy(true); }
    views.clear();
    parts.forEach((p) => p.s.destroy()); parts = [];
    hush(); busy = false; gaze = null; waits = []; L.tam.at = L.silas.at = null;
    w = C.create((Math.random() * 1e6) | 0, wave, log, opts.who());
    w.named = wave > 0; w.told = w.free;
    for (const q of F.FINDS) { const v = L.finds[q.id]; v.texture = q.kind === "chest" ? (C.has(w, q.id) ? L.open : L.shut) : v.texture; }
    for (const v of L.sparks.values()) { v.rim?.destroy(); v.destroy(); } L.sparks.clear();
    settle();
    L.flame.visible = false; L.cover.alpha = 1;
    w.burst = null; Object.assign(sp, { power: 0, fear: 0, alert: 0 });
    resume();
  }

  /* ---- every frame ---- */
  function resize() {
    const dpr = window.devicePixelRatio || 1, W = Math.round(el.clientWidth * dpr), H = Math.round(el.clientHeight * dpr);
    view.dpr = dpr;
    const whole = Math.max(2, Math.ceil(H / 320), Math.ceil(W / 700)); // the first room's zoom
    view.s = Math.max(2, Math.ceil(whole * 0.7 - 0.5), Math.ceil(W / 1050)); // about a third smaller, always a whole number so every art pixel is the same sharp square
    view.w = W / view.s;
    view.h = H / view.s;
    const k = view.s > 5 && view.s % 2 === 0 ? 2 : 1; // shortcut: past 4K, scenery moves by two screen pixels to spare the graphics card
    view.r = view.s / k;
    const cw = Math.ceil(view.w), ch = Math.ceil(view.h);
    app.renderer.resize(cw * view.r, ch * view.r);
    app.canvas.style.cssText = `width:${(cw * view.s) / dpr}px;height:${(ch * view.s) / dpr}px`;
    root.scale.set(view.r);
    L.white.width = view.w; L.white.height = view.h;
    L.mist.width = L.reeds.width = view.w + 2;
  }
  // The nearest thing nobody was meant to find: the hollow, the walled-up door, a hidden chest
  function secret(o) {
    if (F.space(o.x).id === "hearth") return null;
    if (!w.found && Math.abs(o.x - FISSURE) < 190 && o.y <= 4 && o.y > -40) return [FISSURE, G];
    const c = F.DOORS.find((d) => d.crack);
    if (!C.has(w, "open-" + c.id) && Math.abs(o.x - c.x) < 170 && Math.abs(o.y - F.ground(c.x)) < 60) return [c.x, G + F.ground(c.x) + 4];
    const q = F.FINDS.find((f) => f.hidden && !C.has(w, f.id) && Math.abs(o.x - f.x) < 190 && Math.abs(o.x - f.x) > 24 && Math.abs(o.y - (f.y ?? F.ground(f.x))) < 240);
    return q && [q.x, G + (q.y ?? F.ground(q.x))];
  }
  const FEARED = new Set(["whisperer", "warden", "alpha", "shade"]);
  function spirit(dt) {
    const o = w.hero, b = w.burst, foe = w.foes.filter((f) => C.here(f) && f.aware !== false && Math.abs(f.y - o.y) < 110 && Math.abs(f.x - o.x) < 420).sort((a, c) => Math.abs(a.x - o.x) - Math.abs(c.x - o.x))[0];
    sp.power = Math.max(o.energy >= C.BURST.cost ? 0.3 : 0, sp.power - dt * 1.4);
    sp.fear = Math.max(0, sp.fear - dt);
    sp.alert = Math.max(0, sp.alert - dt);
    const senses = !w.fighting && !foe && secret(o); // it feels the hollow below before you can see it
    const now = clock + acc, cold = !w.hearth && Math.abs(o.x - F.HEARTH) < 210; // near the cold fire he goes quiet, and keeps close
    let tx = o.sx - o.face * 28 + Math.sin(now * 0.9) * 3, ty = G + o.sy - 88 + Math.sin(now * 1.9) * 4, k = 5.5;
    if (busy && !gaze || cold) { ty += 14; k = 3; }
    if (sp.fear > 1 && w.hush > 0) { tx = o.sx - o.face * 34; ty = G + o.sy - 50; k = 6; } // behind your back
    else if (sp.alert) { tx = o.sx + sp.alertX * 26; ty = G + o.sy - 114; k = 14; } // it rises over what you haven't seen, never in front of the blow
    else if (o.state === "down") { tx = o.sx + o.face * 30; ty = G + o.sy - 66 + Math.sin(clock * 1.6) * 2; k = 2.5; }
    else if (w.lit && !w.free) { tx = FIRE[0] + Math.cos(clock * 0.9) * 40; ty = FIRE[1] - 62 + Math.sin(clock * 1.3) * 10; k = 2; }
    else if (senses) { const [X, Y] = senses; tx = X; ty = Y - 108 + Math.sin(clock * 3) * 5; k = 3.4; sp.power = Math.max(sp.power, 0.55); if (Math.random() < 0.3) bit(X + R(-22, 22), Y + 2, R(-4, 4), R(-46, -18), R(0.5, 1.1), pick([0xb070ff, 0xe6c4ff]), 1, { sway: 8 }); }
    if (b && !b.done) { const q = clamp(b.t / C.BURST.fly) ** 1.6, f = sp.fly || sp; sp.x = f.x + (b.x - f.x) * q; sp.y = f.y + (S.G + b.y - f.y) * q - Math.sin(q * Math.PI) * 26; bit(sp.x, sp.y, R(-10, 10), R(-10, 10), 0.4, pick([0xb070ff, 0xe6c4ff]), 2); }
    else { const px = sp.x; const q = 1 - Math.exp(-dt * k); sp.x += (tx - sp.x) * q; sp.y += (ty - sp.y) * q; sp.vx = (sp.x - px) / (dt || 1); }
    const lx = foe ? foe.x - sp.x : senses ? 0.1 : o.face * 60, ly = foe ? G + foe.y - 30 - sp.y : senses ? 60 : 10, d = Math.hypot(lx, ly) || 1;
    sp.look[0] += (lx / d - sp.look[0]) * 0.15; sp.look[1] += (ly / d - sp.look[1]) * 0.15;
    const hidden = b && b.done && b.t < 0.52;
    sp.s.visible = !hidden;
    sp.s.position.set(cam.px + snap(sp.x - cam.x), snap(sp.y));
    sp.lean += (clamp(sp.vx / 260, -0.6, 0.6) - sp.lean) * (1 - Math.exp(-dt * 8)); // its fire streams behind it
    if (beat - sp.beat > 1 || beat < sp.beat) {
      sp.beat = beat;
      const p = A.puff({ t: clock, lean: sp.lean, lookX: sp.look[0], lookY: sp.look[1], blink: clock % 3.7 > 3.58, skin: opts.spirit, face: (b && !b.done) || sp.alert > 0 ? "brave" : saying || bubble ? sp.mood : sp.fear || cold || (foe && FEARED.has(foe.kind)) ? "scared" : o.state === "down" ? "scared" : w.free && foe ? "brave" : "" });
      A.finish(p, { face: 1, rim: "#8f78d8" });
      sp.g.putImageData(new ImageData(p.data, A.SW, A.SH), 0, 0);
      sp.tex.source.update();
    }
  }
  const SKYLINE = 0.66; // how far down the screen the ground sits
  // A spring without bounce: the camera starts and stops as gently as it moves
  function spring(k, to, stiff, dt) { const v = "v" + k, e = Math.exp(-stiff * dt), d = cam[k] - to, q = (cam[v] + stiff * d) * dt; cam[v] = (cam[v] - stiff * q) * e; cam[k] = to + (d + q) * e; }
  // The rules move in steps of 1/60 second and the screen does not, so everything is drawn on the way between its last two steps
  const snap = (v) => Math.round(v * view.r) / view.r;
  function between(a) { const k = Math.min(1, acc / C.DT), near = a.px !== undefined && Math.abs(a.x - a.px) + Math.abs(a.y - a.py) < 40; a.sx = near ? a.px + (a.x - a.px) * k : a.x; a.sy = near ? a.py + (a.y - a.py) * k : a.y; }
  function show(dt, moved) {
    const o = w.hero;
    for (const a of [o, ...w.foes]) between(a);
    // camera: a little ahead, never past the fight
    const foe = w.fighting && w.foes.filter(C.here).sort((a, c) => Math.abs(a.x - o.x) - Math.abs(c.x - o.x))[0], ease = (k) => 1 - Math.exp(-dt * k);
    if (foe || Math.abs(o.vx) > 60) cam.lead += ((foe ? clamp((foe.sx - o.sx) * 0.3, -70, 70) : o.vx * 0.32) - cam.lead) * ease(foe ? 3 : 2.6); // standing still, the view stands still too
    let want = o.sx + cam.lead - view.w / 2;
    if (w.fighting) { const [gl, gr] = w.gate, m = (gl + gr - view.w) / 2; want = clamp(want, Math.min(gl - 60, m), Math.max(gr + 60 - view.w, m)); }
    if (gaze) want = gaze - view.w / 2;
    spring("x", within(want), gaze || busy ? 3.2 : 13, dt);
    // up and down it follows the ground, not every hop; a long fall pulls it along
    cam.ref = o.ground ? o.sy : o.sy > cam.ref ? o.sy : Math.min(cam.ref, o.sy + 72);
    spring("y", G + cam.ref - view.h * SKYLINE + (o.vy > 340 ? 30 : 0) - (w.boss?.kind === "whisperer" ? view.h * 0.12 : 0), /* room for its height */ o.vy > 260 ? 12 : 8, dt);
    // The Wanderer and the scenery share one grid of screen pixels: neither can shiver against the other
    if (Math.abs(cam.vx) > 12 || Math.abs(cam.px - cam.x) * view.r > 0.8) { if (Math.abs(o.sx - cam.x - cam.at) * view.r > 0.9) cam.at = snap(o.sx - cam.x); cam.px = snap(o.sx) - cam.at; } cam.py = snap(cam.y);
    const under = o.y > 8 && o.x > F.HOLLOW.l && o.x < F.HOLLOW.r + 14;
    L.cover.alpha += ((under ? 0 : 1) - L.cover.alpha) * ease(6);
    shake = Math.max(0, shake - dt * 16);
    const jx = shake ? R(-shake, shake) * 0.7 : 0, jy = shake ? R(-shake, shake) * 0.5 : 0;
    const base = G - view.h * SKYLINE;
    for (const c of L.layers) c.position.set(snap(-(cam.px - (c === L.play ? 0 : home)) * c.f + jx * c.f), snap(-base - (cam.py - base) * c.fy + jy * c.f));
    L.mid.alpha = 1 - clamp((cam.x - 9950) / 450) * 0.88; // the trees thin out, and the keep stands clear
    L.front.position.set(snap(-cam.px * 1.35 + jx), snap(Math.min(view.h - 500, -20) + (base + cam.ref - cam.y) * 0.3));
    L.reeds.position.y = snap(view.h - 80); L.reeds.tilePosition.x = snap(-cam.px * 1.35 + jx);
    L.mist.y = snap(view.h * SKYLINE - 44 + (base + cam.ref - cam.y));
    const has = (id) => C.has(w, id);
    for (const [k, gone] of [["watch", w.lit > 0], ["thorns", has("bell")], ["seal", has("open-cell")]]) { const v = L.bars[k]; v.alpha = clamp(v.alpha + (gone ? -dt * (k === "seal" ? 9 : 0.5) : 9)); v.visible = v.alpha > 0 && Math.abs(v.x - cam.x - view.w / 2) < view.w / 2 + 80; if (gone && v.visible && v.alpha < 1 && k !== "seal") for (let i = 0; i < 3; i++) bit(v.x + R(-46, 46), v.y - R(0, 260), R(-8, 8), R(-46, -14), R(0.6, 1.4), pick([0xb070ff, 0xe6c4ff, 0x7a34e0]), 1, { sway: 10 }); }
    for (const q of F.FINDS) { const v = L.finds[q.id]; v.visible = Math.abs(q.x - cam.x - view.w / 2) < view.w / 2 + 40 && (q.kind === "chest" || q.kind === "lore" || !has(q.id)) && !(q.after && !has(q.after)); if (v.light) v.light.spent = q.kind !== "lore" && has(q.id); }
    for (const s of L.pieces) s.visible = s.x < cam.x + view.w + 8 && s.x + s.width > cam.x - 8;
    for (const g of L.glows) if (g.parent === L.play) g.visible = Math.abs(g.x - cam.x - view.w / 2) < view.w / 2 + g.size * 40 && !g.spent;
    // bodies
    const all = [[o, "hero"], ...w.foes.filter((f) => f.state !== "gone" && f.state !== "hidden").map((f) => [f, f.kind])];
    for (const [a, kind] of all) {
      if (a !== w.hero && (Math.abs(a.x - cam.x - view.w / 2) > view.w / 2 + 120 || Math.abs(G + a.y - cam.y - view.h / 2) > view.h / 2 + 170)) { const v = views.get(a); if (v) v.s.visible = v.shadow.visible = v.bar.visible = false; continue; }
      const v = body(a, kind), T = v.size, fast = over.has(a.state) || a.state === "dodge";
      if (!v.pose || (moved && (fast || kind === "hero" || (beat + a.id) % 2 === 0))) draw(a, v);
      const jit = w.freeze > 0 && a.flash > 0 ? (tick % 2) * 2 - 1 : 0;
      v.s.visible = v.shadow.visible = true;
      v.s.position.set(snap(a.sx) + jit, G + snap(a.sy));
      v.s.scale.x = a.face;
      v.s.alpha = kind === "hero" && o.inv > 0 && o.state !== "hurt" && o.state !== "down" ? (tick % 8 < 4 ? 0.55 : 1) : 1;
      if (moved && ((a.state === "slam" && a.t < 0.72) || (a.state === "sweep" && a.t < 0.54) || a.state === "crouch" || (a.state === "swipe" && a.t < 0.42) || a.state === "rear" || a.state === "loom" || (a.state === "rake" && a.t < C.RAKE.warn))) { // a coming blow burns brighter the closer it is
        const t = v.joints?.tip || (v.body === "whisperer" ? v.tip : v.body === "shade" ? [16, -62] : [30, -26]), q = v.body === "hollowed" ? R(0.55, 1) : 1;
        for (let i = 0; i < 2; i++) bit(a.x + t[0] * a.face * q * (v.body === "whisperer" ? 1 : T) + R(-3, 3), G + a.y + t[1] * q * (v.body === "whisperer" ? 1 : T) + R(-3, 3), R(-12, 12), R(-34, -8), R(0.2, 0.4), pick([0xff4d78, 0xff9ac0, 0xffe0ea]), a.t > 0.3 ? 2 : 1);
      }
      if (moved && a.state === "invoke" && a.t < 0.85 && v.tip) for (let i = 0; i < 2; i++) { const k = R(0, TAU), d = R(16, 30); bit(a.x + v.tip[0] * a.face + Math.cos(k) * d, G + a.y + v.tip[1] + Math.sin(k) * d, -Math.cos(k) * d * 3, -Math.sin(k) * d * 3, 0.3, pick([0x9fdcff, 0xffffff]), a.t > 0.5 ? 2 : 1); } // it draws light in before it throws
      const floor = F.floor(a.sx, a.sy);
      const up = clamp(1 - (floor - a.sy) / 120);
      v.shadow.position.set(a.sx, G + floor + 1);
      v.shadow.scale.set((v.body === "whisperer" ? 2.2 : v.body === "wretched" || v.body === "shade" ? 1.15 : 0.8) * up * T, 0.17 * up);
      v.shadow.alpha = a.state === "die" ? clamp(1 - a.t) * 0.75 : 0.75;
      if (v.bar) {
        v.bar.visible = a.seen > 0 && a.hp > 0 && a !== w.boss;
        if (v.bar.visible) { const k = clamp(a.hp / a.max), n = 34; v.bar.clear().rect(-1, -1, n + 2, 4).fill(0x05040a).rect(0, 0, n, 2).fill(0x2a1a34).rect(0, 0, n * k, 2).fill(a.armour ? 0x9aa6c0 : 0xb45cff); v.bar.position.set(snap(a.sx - n / 2), G + snap(a.sy) - C.FOES[a.kind].h - 16); }
      }
    }
    for (const [f, v] of views) if (f.state === "gone" && v.s.visible) v.s.visible = v.shadow.visible = v.bar.visible = false;
    // slow lights in the air, and the ring a great blow sends along the ground
    for (const q of w.orbs) { let v = L.sparks.get(q); if (!v) { v = sprite(L.glow, L.fx, { blendMode: "add", tint: 0x8fd4ff }); v.anchor.set(0.5); v.core = sprite(L.glow, v, { tint: 0xffffff }); v.core.anchor.set(0.5); v.core.scale.set(0.4); L.sparks.set(q, v); } const k = Math.min(1, acc / C.DT); v.position.set(q.x + q.vx * k * C.DT, G + q.y + q.vy * k * C.DT); v.scale.set(0.6 + Math.sin(clock * 18) * 0.05); if (moved && beat % 2) bit(q.x, G + q.y, R(-10, 10), R(-10, 10), 0.35, 0x8fd4ff, 1); }
    for (const [q, v] of L.sparks) if (!w.orbs.includes(q) && !w.pools.includes(q)) { v.rim?.destroy(); v.destroy({ children: true }); L.sparks.delete(q); }
    if (moved) for (const q of w.rings) for (const d of [-1, 1]) { const x = q.x + d * q.r; for (let i = 0; i < 3; i++) bit(x + R(-5, 5), G + F.floor(x, q.y - 8) - R(0, 14), d * 40, R(-90, -20), R(0.15, 0.4), pick([0xffc46a, 0xffe9b0, 0xb070ff]), R(1, 3) | 0, { g: 200 }); }
    if (o.state === "charge" && o.t > 0.18 && moved) { const v = views.get(o), t = v.joints?.tip; if (t) bit(o.x + t[0] * o.face * R(0.5, 1), S.G + o.y + t[1] + R(-3, 3), R(-10, 10), R(-40, -10), 0.3, 0xb070ff, 1); }
    for (const q of w.pools) { let v = L.sparks.get(q); if (!v) { v = sprite(L.glow, L.decals, { tint: 0x05020c }); v.anchor.set(0.5); v.rim = sprite(L.glow, L.decals, { tint: 0xb48cff, blendMode: "add" }); v.rim.anchor.set(0.5); L.sparks.set(q, v); } // a pool of shadow darkens and shivers before anything comes out of it
      const k = clamp(q.t / C.POOL.warn), Y = G + q.y + 2; v.position.set(q.x, Y); v.scale.set(0.5 + k * 0.6, 0.16 + k * 0.08); v.alpha = 0.95; v.rim.position.set(q.x, Y); v.rim.scale.set(0.5 + k * 0.7, 0.14 + k * 0.08); v.rim.alpha = q.up ? 0.2 : 0.25 + k * 0.55 * (0.7 + 0.3 * Math.sin(clock * 24));
      if (moved && !q.up && Math.random() < 0.5) bit(q.x + R(-20, 20), Y - 2, R(-4, 4), R(-46, -16), 0.4, 0xb48cff, 1);
      if (moved && q.up) for (let i = 0; i < 5; i++) bit(q.x + R(-15, 15), Y - R(0, 66), R(-6, 6), R(-90, -20), 0.16, pick([0x1d1430, 0x3d2b60, 0x8a6cc0]), R(2, 5) | 0, { solid: true, long: R(6, 14) }); }
    { const boss = w.boss; if (moved && boss?.state === "loom" && boss.mark) for (let i = 0; i < 3; i++) bit(boss.mark + R(-62, 62), G + F.ground(boss.mark), 0, R(-34, -10), 0.35, pick([0xff4d78, 0xff9ac0]), 2); // where it is about to fall
      if (moved && boss?.state === "rake" && boss.t < C.RAKE.warn) for (let i = 0; i < 3; i++) bit(boss.x + boss.face * R(C.RAKE.near, C.RAKE.far), G + F.ground(boss.x) - 2, boss.face * 20, R(-26, -8), 0.3, pick([0xff4d78, 0xff9ac0]), 2); // and the floor it is about to rake
      if (moved && boss?.state === "rake" && boss.hand && boss.t < C.RAKE.warn + C.RAKE.len && boss.t > C.RAKE.warn) dust(boss.hand, G + F.ground(boss.hand), 2, 40); }
    story(dt);
    spirit(dt);
    // light
    const fire = 0.88 + 0.08 * Math.sin(clock * 11) + 0.07 * noise(clock * 9, 1);
    for (const g of L.glows) {
      if (g.kind === "fire") g.alpha = g.base * (fire + 0.06 * Math.sin(clock * 7 + g.seed));
      else if (g.kind === "slow") g.alpha = g.base * (0.86 + 0.14 * Math.sin(clock * 1.4 + g.seed));
      else if (g.kind === "great") { g.alpha = g.base * w.hearth * (fire + 0.05 * Math.sin(clock * 6 + g.seed)); }
      else if (g.kind === "lit") g.alpha = w.lit * (0.6 + 0.06 * Math.sin(clock * 9));
    }
    if (w.lit) { L.flame.visible = true; L.flame.texture = L.flames[Math.floor(clock * 12) % 8]; L.flame.scale.set(w.lit); if (Math.random() < 0.4) bit(FIRE[0] + R(-12, 12), FIRE[1] - 28, R(-8, 8), R(-50, -20), R(0.8, 1.6), pick([0xb070ff, 0xe6c4ff]), 1, { sway: 14 }); }
    { const k = w.hearth, near = Math.abs(F.HEARTH - cam.x - view.w / 2) < view.w, dim = 0.45 + 0.35 * noise(clock * 1.7, 4) - (noise(clock * 0.8, 9) > 0.66 ? 0.35 : 0); // the ember nearly goes out, now and then
      for (const [i, s] of L.great.entries()) { s.visible = k > 0 && near; s.texture = L.warm[Math.floor(clock * 12 + i * 3) % 8]; s.scale.set(s.k * k); }
      L.ember.alpha = k ? 0 : dim; L.emberDot.alpha = k ? 0 : clamp(dim + 0.35);
      if (near && k && Math.random() < 0.3) bit(F.HEARTH + R(-20, 20), G - 40, R(-10, 10), R(-60, -24), R(0.9, 2), pick([0xffb65c, 0xf0913c, 0xffe9b0]), 1, { sway: 16 });
      if (near && !k && dim > 0.6 && Math.random() < 0.03) bit(F.HEARTH + 5, G - 13, R(-3, 3), R(-18, -8), 1.2, 0xff9a40, 1, { sway: 6 }); }
    L.hearth.texture = L.flames[Math.floor(clock * 11 + 3) % 8];
    L.shrineFire.texture = L.flames[Math.floor(clock * 10) % 8];
    if (w.fighting && !calm) for (const x of w.gate) if (Math.random() < 0.35 && Math.abs(x - cam.x - view.w / 2) < view.w) bit(x + R(-3, 3), G + F.floor(x, -999) - R(0, 80), 0, R(-26, -8), R(0.5, 1.1), pick([0x7a34e0, 0x4a1b9c]), 1, { sway: 10 }); // the void holds the way shut
    for (const f of L.fog) { f.drift = (f.drift || 0) + f.v * dt; f.tilePosition.x = f.drift - (f.f ? cam.px * f.f : 0); }
    if (L.white.alpha > 0) L.white.alpha = Math.max(0, L.white.alpha - dt * 0.7);
    if (!L.rain.visible && Math.random() < 0.12) bit(cam.x + R(0, view.w), cam.y + R(40, view.h * 0.6), R(-4, 4), R(3, 12), R(1.5, 3), 0x8a86b0, 1, { sway: 5, alpha: 0.5 }); // dust hanging in still air
    // weather: rain falls in the space of the screen, and breaks on the ground
    if (L.rain.visible) for (const d of drops) {
      d.y += d.v * dt; d.x -= d.v * 0.16 * dt;
      const sx = ((d.x - cam.x * d.d) % (view.w + 60) + view.w + 60) % (view.w + 60) - 30;
      const g = G + F.floor(sx + cam.x, -999) - cam.y + (d.v % 40) - 8;
      if (d.y > g) { if (Math.random() < 0.22) bit(sx + cam.x, g + cam.y, R(-18, 18), R(-34, -16), 0.18, 0x93a2e0, 1, { g: 260 }); d.y = R(-60, -10); d.x = Math.random() * 1060; }
      d.s.position.set(sx, d.y);
    }
    for (const [x, y] of F.LANTERNS) if (Math.random() < 0.04 && Math.abs(x - cam.x - view.w / 2) < view.w) bit(x + R(-4, 4), y - 8, R(-6, 6), R(-28, -12), R(0.6, 1.2), 0xffb45a, 1, { sway: 8 });
    parts = parts.filter((p) => {
      p.life -= dt;
      if (p.life <= 0) { p.s.destroy(); return false; }
      const k = 1 - p.life / p.max, dr = Math.max(0, 1 - p.drag * dt);
      if (p.home) { p.vx += (w.hero.x - p.x) * 26 * dt; p.vy += (S.G + w.hero.y - 40 - p.y) * 26 * dt; }
      p.vx *= dr; p.vy = p.vy * dr + p.g * dt;
      p.x += (p.vx + Math.sin(clock * 3 + p.max * 20) * p.sway) * dt; p.y += p.vy * dt;
      const low = p.bounce ? G + F.floor(p.x, p.y - G - 6) + 2 : 0;
      if (p.bounce && p.y > low) { p.y = low; p.vy *= -0.35; p.vx *= 0.6; }
      p.s.position.set(p.x, p.y);
      if (p.long) p.s.rotation = Math.atan2(p.vy, p.vx);
      if (p.frames) p.s.texture = p.frames[Math.min(p.frames.length - 1, Math.floor(k * p.frames.length))];
      if (!p.frames || p.frames.length === 1) p.s.alpha = p.a * Math.min(1, (1 - k) * 2.2);
      return true;
    });
    hud();
  }
  function input() { return busy || saying ? { move: 0 } : { move: (keys.right ? 1 : 0) - (keys.left ? 1 : 0), jump: !!keys.jump, attack: !!keys.attack, special: !!keys.special, dodge: !!keys.dodge, interact: !!keys.interact, down: !!keys.down, walk: !!keys.walk }; }
  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    if (view.paused || travelling) return;
    tick++;
    acc += dt * (w.slow > 0 && w.freeze <= 0 ? 0.4 : 1);
    let moved = false;
    while (acc >= C.DT) {
      acc -= C.DT;
      const held = w.freeze > 0;
      for (const a of [w.hero, ...w.foes]) { a.px = a.x; a.py = a.y; }
      beat++;
      C.step(w, input());
      if (!held) { moved = true; clock += C.DT; for (const [a, v] of views) if (v.s.visible) clothStep(a, v); }
      for (const e of w.events) on(e);
      w.events.length = 0;
      if (w.dirty) { w.dirty = false; if (!opts.keep(log) && !w.warned) { w.warned = true; hint("This browser is blocking storage, so what you find here won't be saved.", 7); } }
      if (view.paused || travelling) { acc = 0; break; }
    }
    if (w.lit >= 1 && !w.told && w.hero.state !== "relight") { w.told = true; setTimeout(() => running && w.told && ending(true), 1500); }
    show(dt, moved);
    app.render();
  }

  const typing = (e) => e.target.closest?.("input,textarea,select");
  function down(e) {
    if (e.code === "Escape") { e.preventDefault(); return view.paused ? ui.card.hidden || (w.hero.state !== "down" && !w.told && resume()) : stop(); }
    if (saying && !e.repeat && !view.paused && (e.code === "KeyE" || e.code === "KeyJ") && !e.ctrlKey && !e.metaKey) { e.preventDefault(); const b = ui.say.querySelectorAll("button"); if (b.length === 1) b[0].click(); return; }
    if (saying || view.paused || !ui.card.hidden || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = KEYS[e.code];
    if (k) { e.preventDefault(); keys[k] = true; }
  }
  const up = (e) => { if (KEYS[e.code]) keys[KEYS[e.code]] = false; };
  const away = () => { keys = {}; if (document.hidden) stop(); };

  /* open({ calm, spirit, name, sound(k), settings, onclose }) */
  async function open(o) {
    if (running) return;
    opts = o; calm = o.calm; running = true;
    const snd = (k, label, ic) => { const b = h("button.toggle", { "aria-pressed": String(o.settings[k]), "aria-label": label, title: label, onclick: () => { o.sound(k, !o.settings[k]); b.setAttribute("aria-pressed", String(o.settings[k])); b.lastChild.textContent = o.settings[k] ? "On" : "Off"; el.focus(); } }, icon(ic), h("span", {}, o.settings[k] ? "On" : "Off")); return b; };
    log = o.log; const bossHp = h("i"), bossBar = h("div.gauge", {}, bossHp), boss = h("div.boss", {}, h("b"), bossBar);
    ui = { boss, bossHp, bossBar, shade: h("div.shade"), hp: h("i"), lag: h("i.lag"), en: h("i"), hint: h("p.hint", { role: "status" }), prompt: h("p.hint.prompt"), talk: h("div.talk", { hidden: true, role: "dialog", "aria-label": "Conversation" }), words: h("div.words"), say: h("div.say"), bubble: h("p.bubble", { hidden: true, role: "status" }), place: h("p.place", { role: "status" }), card: h("div.room-card", { hidden: true }), load: h("div.room-load", {}, h("p", {}, `Entering ${o.where}`), h("div.loading", {}, h("i"))) };
    ui.hpBox = h("div.gauge.hp", { role: "progressbar", "aria-label": "Health", "aria-valuemin": 0, "aria-valuemax": 100 }, ui.lag, ui.hp);
    ui.root = el = h("section.room", { tabindex: "-1", "aria-label": `${o.where}. Press Escape to pause.` },
      h("div.vitals", {}, h("b", {}, o.name), ui.hpBox, h("div.gauge.en", {}, ui.en, h("u")), h("span.small", {}, h("kbd", {}, "K"), " Send Puff")),
      h("div.room-top", {}, snd("musicOn", "Music", "music"), snd("sfxOn", "Effects", "sound"), h("button.btn.ghost", { onclick: stop }, "Pause")), ui.hint, ui.prompt, ui.place, ui.boss, ui.bubble, ui.shade, ui.talk, ui.card, ui.load);
    ui.talk.append(ui.words, ui.say);
    document.body.append(el);
    document.body.classList.add("in-room");
    addEventListener("keydown", down); addEventListener("keyup", up); addEventListener("blur", away); document.addEventListener("visibilitychange", away);
    el.focus();
    try {
      await pause(); await pause();
      let n = 0;
      const bar = ui.load.querySelector("i");
      if (!art) await paintAll(() => { bar.style.width = `${(++n / (5 + SW.woods.count)) * 100}%`; });
      if (!L) {
        const a = new PIXI.Application();
        await a.init({ width: 64, height: 64, background: 0x05060f, antialias: false, resolution: 1, preference: "webgl", autoStart: false });
        app = a;
        build();
        for (const c of [L.cover.children[0], ...L.front.children, ...L.pieces]) app.renderer.texture.initSource(c.texture.source); // hand over the whole road now, so running never waits for a picture
      }
      el.prepend(app.canvas);
      clock = 1; tick = 0; acc = 0; last = 0; shake = 0; cam = { x: 0, y: 0, vx: 0, vy: 0, lead: 0, ref: 0 };
      resize();
      restart(log.lit ? C.WAVES.length : log.wave);
      await dig(F.space(w.hero.x).id);
      if (!running) return;
      addEventListener("resize", resize);
      ui.load.classList.add("gone");
      setTimeout(() => ui?.load.remove(), 600);
      if (log.rest !== "wake" || C.has(w, "p-hello")) hint(log.lit ? "The fire kept your place. Escape shows what you carry." : "A and D to move, Space to jump, J to strike, L to roll", 7);
      raf = requestAnimationFrame(frame);
    } catch (err) {
      console.warn("The room could not be opened.", err); shown.clear();
      close();
      SW.dom.toast("This browser can't show the shrine. It needs WebGL and an internet connection.", "ward", true);
    }
  }
  function close() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(raf);
    removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", away); removeEventListener("resize", resize); document.removeEventListener("visibilitychange", away);
    waits = []; saying = bubble = null; busy = false; SW.audio.mood("calm");
    el.remove(); // the painted room is kept: destroying it would take shared Pixi resources from the Sanctum scene
    ui = null;
    document.body.classList.remove("in-room");
    opts.onclose();
  }
  return { open, close, get world() { return w; }, get eye() { return { x: cam.px, y: cam.py, zoom: view.s, hero: views.get(w.hero)?.s.x }; } };
})();
