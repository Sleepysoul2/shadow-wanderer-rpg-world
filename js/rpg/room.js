/* The combat room on screen: camera, light, weather, effects, the Void Spirit and the health display.
   The rules live in combat.js; this file only shows what they decide. */
SW.room = (() => {
  const C = SW.combat, A = SW.actors, Q = SW.poses, S = SW.shrine, { clamp, hash, noise, Painter } = SW.paint, { h, icon } = SW.dom, TAU = Math.PI * 2;
  const R = (a, b) => a + Math.random() * (b - a), pick = (l) => l[(Math.random() * l.length) | 0], pause = () => new Promise((r) => setTimeout(r));
  const KEYS = { KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right", Space: "jump", KeyW: "jump", ArrowUp: "jump", KeyJ: "attack", KeyK: "special", KeyL: "dodge", ShiftLeft: "dodge", ShiftRight: "dodge", KeyE: "interact" };
  const STEEL = ["#59628c", "#b9c3df", "#ffffff"], VOID = ["#5a25b8", "#b078ff", "#ffffff"], BLOOD = ["#5a1a2c", "#d0603e", "#ffe0b0"];
  let app, root, el, ui, L, w, view = {}, parts = [], drops = [], views = new Map(), keys = {}, calm = false, running = false, opts, raf, last, acc, clock, cam, shake, tick, art, sp, hintAt;

  const tex = (c) => { const t = PIXI.Texture.from(c); t.source.scaleMode = "nearest"; return t; };
  const sprite = (t, parent, o = {}) => { const s = new PIXI.Sprite(t); Object.assign(s, o); parent.addChild(s); return s; };

  /* ---- small painted effects ---- */
  function glowTex() {
    const p = new Painter(64, 64);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const d = Math.hypot(x - 31.5, y - 31.5) / 32, a = Math.max(0, 1 - d) ** 1.8; if (a > 0) p.px(x, y, "#ffffff", Math.round(a * 14 + SW.paint.bayer(x, y) * 0.8) / 14); }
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
  const flame = (i) => { const p = new Painter(48, 60), t = i / 8; for (let y = 0; y < 60; y++) for (let x = 0; x < 48; x++) { const k = (56 - y) / 52, n = noise(x / 6, y / 8 + t * 8) * 0.6 + noise(x / 3, y / 5 + t * 16) * 0.4, u = Math.abs(x - 24 + Math.sin(y / 7 + t * TAU) * 3 * k) / (15 * (1 - k * 0.8)), v = u + k * 0.55 - n * 0.6; if (k > 0 && v < 0.62) p.px(x, y, v < 0.08 ? "#ffffff" : v < 0.24 ? "#e2b8ff" : v < 0.42 ? "#9a4cff" : "#4a1b9c", 0.95); } return p.canvas(); };

  async function paintAll(step) {
    const layers = {};
    for (const k of ["sky", "far", "mid", "play", "front"]) { layers[k] = S[k](); step(); await pause(); }
    art = { layers, fog: [S.fog(1), S.fog(2)], flare: [0, 1, 2, 3, 4].map(flare), blast: Array.from({ length: 10 }, (_, i) => blast(i)), puff: [0, 1, 2, 3].map(puff), crack: crack(), flame: Array.from({ length: 8 }, (_, i) => flame(i)) };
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
    L.sky = add(layer(0.05)); sprite(tex(art.layers.sky), L.sky); light(L.sky, ...S.MOON, 190, 0x7d92ff, 0.42, "slow");
    L.far = add(layer(0.2)); sprite(tex(art.layers.far), L.far); fog(L.far, 0, 150, 0.5, 5, 900);
    L.mid = add(layer(0.5)); sprite(tex(art.layers.mid), L.mid); fog(L.mid, 1, 176, 0.85, -8, 1080);
    L.play = add(layer(1)); sprite(tex(art.layers.play), L.play);
    for (const [x, y] of S.LANTERNS) { light(L.play, x, y, 120, 0xff9a40, 0.5, "fire"); light(L.play, x, y, 34, 0xffe0a0, 0.8, "fire"); }
    for (const [x, y, k] of S.CRYSTALS) light(L.play, x, y - 14, 84 * k, 0x8b3cff, 0.5, "slow");
    L.window = light(L.play, S.ALTAR[0], 130, 210, 0x5a78ff, 0.32, "slow");
    L.flameGlow = light(L.play, S.ALTAR[0], 160, 300, 0x9a4cff, 0, "lit");
    L.flames = T(art.flame); L.flame = sprite(L.flames[0], L.play, { x: S.ALTAR[0], y: 179, visible: false }); L.flame.anchor.set(0.5, 0.95);
    L.decals = new PIXI.Container(); L.shadow = new PIXI.Container(); L.foes = new PIXI.Container(); L.hero = new PIXI.Container(); L.fx = new PIXI.Container();
    L.play.addChild(L.decals, L.shadow, L.foes, L.hero, L.fx);
    L.near = add(layer(1.12)); fog(L.near, 0, 222, 0.62, 13, 1480);
    L.rain = new PIXI.Container(); root.addChild(L.rain);
    L.front = add(layer(1.35)); sprite(tex(art.layers.front), L.front);
    L.white = sprite(PIXI.Texture.WHITE, root, { alpha: 0, tint: 0xb9c4ff, blendMode: "add" });
    for (let i = 0; i < 110; i++) { const s = sprite(PIXI.Texture.WHITE, L.rain, { tint: 0xa8b4e8, width: 1, height: 7 + (i % 5) * 3, rotation: 0.16, alpha: 0.1 + (i % 4) * 0.05 }); drops.push({ s, x: Math.random() * 900, y: Math.random() * 320, v: 380 + (i % 7) * 34, d: 0.7 + (i % 3) * 0.3 }); }
    // the spirit: body, light, and a place to be
    const c = document.createElement("canvas"); c.width = A.SW; c.height = A.SH;
    sp = { c, g: c.getContext("2d"), t: 0, x: 40, y: 180, vx: 0, vy: 0, power: 0, fear: 0, look: [1, 0], tex: tex(c), alert: 0 };
    sp.glow = light(L.hero, 0, 0, 110, 0x8a45ff, 0.5, "none");
    sp.s = sprite(sp.tex, L.hero); sp.s.anchor.set(0.5, 38 / A.SH);
  }

  // One canvas, texture and shadow for each body
  function body(a, kind) {
    let v = views.get(a);
    if (v) return v;
    const c = document.createElement("canvas"); c.width = A.W; c.height = A.H;
    v = { c, g: c.getContext("2d"), tex: tex(c), kind, pose: null, state: "", from: null, cloth: kind === "hero" ? new A.Cloth(5, 8, 6.4, [3.4, 9]) : kind === "hollowed" ? new A.Cloth(3, 8, 4.8, [3.4, 7]) : null };
    v.shadow = sprite(L.glow, L.shadow, { tint: 0x000000, alpha: 0.75 }); v.shadow.anchor.set(0.5);
    v.s = sprite(v.tex, kind === "hero" ? L.hero : L.foes); v.s.anchor.set(A.OX / A.W, A.OY / A.H);
    if (kind === "hero") L.hero.addChildAt(v.s, 0);
    if (kind !== "hero") { v.bar = new PIXI.Graphics(); L.fx.addChild(v.bar); }
    views.set(a, v);
    return v;
  }
  const over = new Set(["a1", "a2", "a3", "air", "heavy", "slam", "sweep"]);
  function pose(a, v) { const p = { clock, stride: a.stride, vy: a.vy, guard: a.guard || 0 }; return Q[v.kind](a.state, a.t, p); }
  function clothStep(a, v) { // cloth runs with the rules, so it hangs still when time does
    if (!v.cloth || !v.joints) return;
    const base = -60 - Math.sin(clock * 0.9) * 70, pins = A.pins(v.joints, v.cloth.cols, v.kind === "hero" ? 14 : 13).map(([x, y]) => [a.x + x * a.face, a.y + y]);
    v.cloth.step(pins, C.DT, (r, c) => (base - a.vx * 3.2) * (0.6 + 0.5 * Math.sin(clock * 5 + r * 0.8 + c * 1.3)) - a.face * 90, a.face, a.y);
  }
  function warmth(x) { let m = 0; for (const [lx] of S.LANTERNS) { const k = 1 - Math.abs(lx - x) / 150; if (k > Math.abs(m)) m = k * (Math.sign(lx - x) || 1); } return m; }
  function draw(a, v) {
    let p = pose(a, v);
    if (a.state !== v.state) { v.from = v.pose; v.state = a.state; v.blendT = 0.07; v.start = a.t; }
    const since = a.t - v.start;
    if (v.from && since < v.blendT && a.state !== "dodge") p = Q.blend(v.from, p, clamp(since / v.blendT + 0.25));
    v.pose = p;
    const dims = v.kind === "hero" ? A.HERO : A.SOLDIER, pt = new Painter(A.W, A.H), b = A.brush(pt, a.face), o = { x: a.x, y: a.y, face: a.face, clock, cloth: v.cloth };
    if (v.kind === "wretched") A.drawWretched(b, p, { ...o, hot: a.state === "crouch" || (a.state === "swipe" && a.t < 0.45) });
    else {
      const j = (v.joints = Q.biped(p, dims));
      if (!v.cloth.pts) clothStep(a, v);
      if (v.kind === "hero") A.drawHero(b, j, { ...o, blink: clock % 4.3 > 4.18 || a.state === "down", tuck: p.rot > 0.4 && p.rot < 5.7, rot: p.rot, over: a.state === "a1" || a.state === "a3" || a.state === "heavy", power: a.state === "charge" ? (a.did ? 2 : a.t > 0.2 ? 1 : 0) : a.state === "heavy" && a.full ? 2 : 0 });
      else A.drawHollowed(b, j, { ...o, broken: !a.armour, asleep: a.state === "sleep" || (a.state === "rise" && a.t < 0.3), hot: (a.state === "slam" && a.t < 0.75) || (a.state === "sweep" && a.t < 0.57) });
    }
    const ash = a.state === "die" ? clamp((a.t - (v.kind === "hollowed" ? 0.8 : 0.4)) / 0.95) : 0;
    A.finish(pt, { face: a.face, warm: warmth(a.x), rim: w.lit > 0.4 ? "#a887f0" : "#6f7fc4", flash: a.flash > 0 ? clamp(a.flash * 11) : 0, ash });
    if (over.has(a.state)) {
      const m = v.kind === "hero" ? C.MOVES[a.state] : a.state === "slam" ? { on: 0.72, off: 0.84 } : { on: 0.55, off: 0.7 };
      if (a.t > m.on - 0.03 && a.t < m.off + 0.07) {
        const js = [], cut = Math.max(0, a.t - m.off);
        for (let i = Math.floor(cut / 0.004); i < 24; i++) { const t = a.t - i * 0.004; if (t < m.on - 0.05) break; js.push(Q.biped(Q[v.kind](a.state, t, { clock, stride: 0, vy: 0 }), dims)); }
        if (js.length > 2) A.trail(b, js, dims, v.kind !== "hero" ? BLOOD : a.state === "heavy" && a.full ? VOID : STEEL);
      }
    }
    v.g.putImageData(new ImageData(pt.data, A.W, A.H), 0, 0);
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
  const dust = (x, y, n, spread = 26) => { for (let i = 0; i < n; i++) bit(x + R(-6, 6), y - R(0, 4), R(-spread, spread), R(-14, -2), R(0.3, 0.6), 0xffffff, 1, { tex: L.puff[0], frames: L.puff, solid: true, drag: 3, foot: true, scale: R(0.7, 1.2) }); };
  function sparks(x, y, dir, n, colors, v = 190) { for (let i = 0; i < n; i++) { const a = R(-0.9, 0.9), q = R(0.3, 1) * v; bit(x, y, Math.cos(a) * q * dir, Math.sin(a) * q - 40, R(0.16, 0.42), pick(colors), 1, { g: 420, long: R(2, 6), drag: 2, bounce: true }); } }
  const motes = (x, y, n, r = 26) => { for (let i = 0; i < n; i++) bit(x + R(-r, r), y + R(-r, r), R(-14, 14), R(-52, -12), R(0.6, 1.5), pick([0xb070ff, 0x7a34e0, 0xe6c4ff]), Math.random() > 0.6 ? 2 : 1, { sway: 12 }); };
  const kick = (n) => { if (!calm) shake = Math.max(shake, n); };

  function on(e) {
    const X = e.x, Y = e.y + S.G, snd = SW.audio.play;
    switch (e.type) {
      case "step": snd("step"); if (!(X > 420)) bit(X, S.G, R(-10, 10), -20, 0.3, 0x2c4a3a, 1, { solid: true, g: 120 }); else bit(X, Y, R(-16, 16), R(-30, -10), 0.25, 0x9fb0e8, 1, { g: 200 }); break;
      case "jump": snd("jump"); dust(X, Y, 3); break;
      case "land": snd("land"); dust(X, Y, 4 + Math.min(4, e.v / 120), 44); break;
      case "dodge": snd("dodge"); dust(X, Y, 5, 40); break;
      case "swing": snd(e.move === "heavy" ? "heavy" : e.move === "a3" ? "swing3" : "swing"); break;
      case "charge": break;
      case "charged": snd("ready"); for (let i = 0; i < 14; i++) { const a = R(0, TAU); bit(X - w.hero.face * 18 + Math.cos(a) * 26, Y - 36 + Math.sin(a) * 26, -Math.cos(a) * 90, -Math.sin(a) * 90, 0.26, 0xd0a0ff, 1, { long: 3 }); } break;
      case "hit":
        snd(e.clang ? "clang" : e.power > 1 ? "crunch" : "hit");
        play(X, Y, L.flare, e.power > 1 ? 0.22 : 0.16, { scale: e.power > 1 ? 1.3 : 0.9, solid: false });
        if (e.clang) sparks(X, Y, -e.dir, 12, [0xffe9b0, 0xffb050, 0xffffff], 210);
        else { sparks(X, Y, e.dir, 9 + e.power * 4, [0x9a4cff, 0x5a1fb0, 0xd9a8ff]); for (let i = 0; i < 5; i++) bit(X, Y, R(20, 120) * e.dir, R(-110, -10), R(0.4, 0.8), 0x2a0f45, 2, { g: 460, solid: true, bounce: true }); }
        kick(e.power > 2 ? 5 : e.power > 1 ? 3 : 1.4);
        sp.power = Math.max(sp.power, 0.45);
        if (e.clang) hint("Armor turns light blows. Hold J, then let go for a heavy strike.", 5);
        break;
      case "break": snd("break"); kick(6); for (let i = 0; i < 18; i++) bit(X + R(-8, 8), Y + R(-16, 12), R(-130, 130) + e.dir * 50, R(-190, -40), R(0.7, 1.4), pick([0x59616f, 0x3b4252, 0x7f8790]), R(2, 4) | 0, { g: 520, solid: true, bounce: true, drag: 0.4 }); motes(X, Y, 16); hint("Its core is open. Strike now!", 3); break;
      case "slam": kick(e.power * 5); snd("slam"); dust(X, S.G + e.y, 9, 80); play(X, S.G + e.y + 3, [L.crack], 2.4, { under: true, alpha: 0.8 }); for (let i = 0; i < 8; i++) bit(X + R(-12, 12), S.G + e.y, R(-70, 70), R(-150, -50), R(0.4, 0.8), pick([0x50566d, 0x2b3045]), R(1, 3) | 0, { g: 520, solid: true, bounce: true }); break;
      case "tell": snd("tell"); play(X, Y, L.flare, 0.26, { scale: 0.7, tint: 0xff9ac0, solid: false }); if (Math.sign(e.x - w.hero.x) !== w.hero.face) { sp.alert = 0.7; sp.alertX = Math.sign(e.x - w.hero.x); } break;
      case "foeSwing": snd("bigSwing"); break;
      case "claw": snd("swing"); for (let i = 0; i < 3; i++) for (let q = 0; q < 9; q++) bit(X + e.face * (q - 6 + i * 2), Y - 16 + q * 3.4 + i * 4, e.face * 40, 40, 0.16, q > 6 ? 0xffffff : 0xffa080, 2); break;
      case "lunge": snd("snarl"); dust(X, Y, 5, 50); break;
      case "skid": case "thud": snd("land"); dust(X, S.G, 6, 60); break;
      case "wave": snd("wave"); if (e.n === 1) hint("They leap where you stand. Roll through with L.", 5); if (e.n) thunder(); break;
      case "hurt": case "down": snd(e.type === "down" ? "fall" : "hurt"); kick(6); play(X, Y, L.flare, 0.2, { tint: 0xff7080, solid: false }); sparks(X, Y, e.dir, 12, [0xff5a6e, 0xa01c38]); sp.fear = 0.8; ui.root.classList.add("pain"); setTimeout(() => ui?.root.classList.remove("pain"), 220); if (e.type === "down") setTimeout(() => running && ending(false), 1700); break;
      case "perfect": snd("perfect"); for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; bit(X, Y, Math.cos(a) * 130, Math.sin(a) * 130, 0.34, 0xd9b0ff, 1, { long: 4, drag: 3 }); } sp.power = 1; float("Perfect dodge", X, Y - 40); break;
      case "cast": snd("cast"); sp.fly = { x: sp.x, y: sp.y }; break;
      case "burst": snd("burst"); kick(6); play(X, Y, L.blast, 0.5, { scale: 1, solid: true }); motes(X, Y, 26, 40); sparks(X, Y, 1, 12, [0xd9a8ff, 0xffffff], 240); sparks(X, Y, -1, 12, [0xd9a8ff, 0xffffff], 240); break;
      case "deny": snd("deny"); hint("The spirit isn't ready. Landing blows feeds it.", 3); break;
      case "die": snd(e.kind === "hollowed" ? "die" : "yelp"); kick(4); setTimeout(() => running && motes(X, Y, 34, e.h * 0.4), 600); for (let i = 0; i < 9; i++) setTimeout(() => running && bit(X + R(-10, 10), Y, 0, 0, 1, 0xff8a9c, 2, { home: true }), 300 + i * 40); break;
      case "won": snd(e.last ? "clear" : "won"); if (e.last) hint("The woods fall silent. Kneel at the statue with E.", 60); else hint("The way ahead is open.", 3); break;
      case "relight": snd("relight"); kick(3); hint(""); break;
    }
  }
  function thunder() { if (!calm) { L.white.alpha = 0.34; setTimeout(() => { L.white.alpha = 0.2; }, 120); } setTimeout(() => running && SW.audio.play("thunder"), 500); }

  /* ---- the words around the fight ---- */
  function hint(text, seconds = 4) { if (!ui) return; ui.hint.textContent = text; ui.hint.classList.toggle("show", !!text); hintAt = clock + seconds; }
  function float(text, x, y) { const f = h("b.float", { style: `left:${((x - cam.x) * view.s) / view.dpr}px;top:${((y - cam.y) * view.s) / view.dpr}px` }, text); ui.root.append(f); setTimeout(() => f.remove(), 900); }
  function hud() {
    const o = w.hero;
    ui.hp.style.transform = `scaleX(${o.hp / 100})`;
    ui.lag.style.transform = `scaleX(${o.hp / 100})`;
    ui.en.style.transform = `scaleX(${o.energy / 100})`;
    ui.root.classList.toggle("ready", o.energy >= C.BURST.cost);
    ui.root.classList.toggle("low", o.hp > 0 && o.hp <= 30);
    if (ui.hpBox.dataset.v !== String(o.hp)) { ui.hpBox.dataset.v = o.hp; ui.hpBox.setAttribute("aria-valuenow", o.hp); }
    if (hintAt && clock > hintAt) { hintAt = 0; ui.hint.classList.remove("show"); }
  }
  function panel(title, lines, buttons) {
    keys = {};
    ui.card.replaceChildren(h("div.panel.card", { role: "dialog", "aria-label": title }, h("h2", {}, title), ...lines, h("div.actions", {}, buttons.map(([label, run, main]) => h("button.btn" + (main ? "" : ".ghost"), { onclick: run }, label)))));
    ui.card.hidden = false;
    ui.card.querySelector(".btn:not(.ghost)")?.focus({ preventScroll: true });
  }
  const keysTable = () => h("dl.keys", {}, [["A  D", "Move"], ["Space", "Jump"], ["J", "Strike, up to three in a row"], ["Hold J", "Heavy strike, breaks armor"], ["K", "Send the Void Spirit"], ["L or Shift", "Roll through a blow"]].map(([k, t]) => [h("dt", {}, k), h("dd", {}, t)]));
  function stop() {
    if (!running || !ui.card.hidden) return;
    view.paused = true;
    panel("Paused", [keysTable()], [["Leave", close], ["Continue", resume, true]]);
  }
  function resume() { ui.card.hidden = true; view.paused = false; last = 0; el.focus(); }
  function ending(won) {
    const s = w.stats, t = Math.round(w.time);
    if (won) panel("The shrine burns again", [h("p", {}, "Its light holds the woods back, for now."), h("dl.keys", {}, [["Time", `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`], ["Blows taken", String(s.taken)], ["Perfect dodges", String(s.perfect)], ["Armor broken", String(s.broken)]].map(([k, v]) => [h("dt", {}, k), h("dd", {}, v)]))], [["Return home", close], ["Fight again", () => restart(0), true]]);
    else panel("The void carries you back", [h("p", {}, "You wake where the last fight began. Nothing you earned is lost.")], [["Return home", close], ["Rise again", () => restart(w.wave), true]]);
  }
  function restart(wave) {
    for (const v of views.values()) { v.s.destroy(); v.shadow.destroy(); v.bar?.destroy(); v.tex.destroy(true); }
    views.clear();
    parts.forEach((p) => p.s.destroy()); parts = [];
    w = C.create((Math.random() * 1e6) | 0, wave);
    sp.x = w.hero.x - 24; sp.y = S.G - 76;
    cam.x = clamp(w.hero.x - view.w / 2, 0, Math.max(0, S.WIDE - view.w));
    L.flame.visible = false; L.flameGlow.alpha = 0;
    w.burst = null; Object.assign(sp, { power: 0, fear: 0, alert: 0 });
    resume();
  }

  /* ---- every frame ---- */
  function resize() {
    const dpr = window.devicePixelRatio || 1, W = Math.round(el.clientWidth * dpr), H = Math.round(el.clientHeight * dpr);
    view.dpr = dpr;
    view.s = Math.max(2, Math.ceil(H / S.H), Math.ceil(W / 700)); // whole-number zoom keeps every pixel square
    view.w = W / view.s;
    view.h = H / view.s;
    const k = view.s < 4 ? 1 : view.s % 3 === 0 ? 3 : view.s % 2 === 0 ? 2 : 1; // big screens: draw smaller and let the browser enlarge the pixels
    view.r = view.s / k;
    app.renderer.resize(Math.ceil(W / k), Math.ceil(H / k));
    app.canvas.style.cssText = `width:${(Math.ceil(W / k) * k) / dpr}px;height:${(Math.ceil(H / k) * k) / dpr}px`;
    root.scale.set(view.r);
    L.white.width = view.w; L.white.height = view.h;
  }
  function spirit(dt) {
    const o = w.hero, b = w.burst, foe = w.foes.filter(C.here).sort((a, c) => Math.abs(a.x - o.x) - Math.abs(c.x - o.x))[0];
    sp.power = Math.max(o.energy >= C.BURST.cost ? 0.3 : 0, sp.power - dt * 1.4);
    sp.fear = Math.max(0, sp.fear - dt);
    sp.alert = Math.max(0, sp.alert - dt);
    let tx = o.x - o.face * 27, ty = S.G + o.y - 82 + Math.sin(clock * 2.2) * 4, k = 7;
    if (sp.alert) { tx = o.x + sp.alertX * 32; ty = S.G + o.y - 62; k = 14; } // it puts itself between you and what you haven't seen
    else if (o.state === "down") { tx = o.x + o.face * 30; ty = S.G - 66 + Math.sin(clock * 1.6) * 2; k = 2.5; }
    else if (w.lit) { tx = S.ALTAR[0] + Math.cos(clock * 0.9) * 40; ty = 150 + Math.sin(clock * 1.3) * 14; k = 2; }
    if (b && !b.done) { const q = clamp(b.t / C.BURST.fly) ** 1.6, f = sp.fly || sp; sp.x = f.x + (b.x - f.x) * q; sp.y = f.y + (S.G + b.y - f.y) * q - Math.sin(q * Math.PI) * 26; bit(sp.x, sp.y, R(-10, 10), R(-10, 10), 0.4, pick([0xb070ff, 0xe6c4ff]), 2); }
    else { const px = sp.x; sp.x += (tx - sp.x) * Math.min(1, dt * k); sp.y += (ty - sp.y) * Math.min(1, dt * k); sp.vx = (sp.x - px) / (dt || 1); }
    const lx = foe ? foe.x - sp.x : o.face * 60, ly = foe ? S.G - 30 - sp.y : 10, d = Math.hypot(lx, ly) || 1;
    sp.look[0] += (lx / d - sp.look[0]) * 0.15; sp.look[1] += (ly / d - sp.look[1]) * 0.15;
    const hidden = b && b.done && b.t < 0.52;
    sp.s.visible = !hidden;
    sp.s.position.set(sp.x, sp.y);
    sp.s.rotation = clamp(sp.vx / 900, -0.3, 0.3);
    sp.s.scale.set(sp.fear ? 0.84 : 1 + sp.power * 0.08);
    sp.glow.position.set(sp.x, sp.y);
    sp.glow.alpha = hidden ? 0 : (sp.fear ? 0.25 : 0.42 + sp.power * 0.35) + Math.sin(clock * 3) * 0.05;
    if (tick % 4 === 0) {
      const p = A.spirit({ t: clock, power: sp.power, lookX: sp.look[0], lookY: sp.look[1], blink: clock % 3.7 > 3.58, fierce: (b && !b.done) || sp.alert > 0, skin: opts.spirit });
      sp.g.putImageData(new ImageData(p.data, A.SW, A.SH), 0, 0);
      sp.tex.source.update();
      if (Math.random() > 0.5) bit(sp.x + R(-8, 8), sp.y + R(6, 26), R(-6, 6), R(-6, 10), R(0.4, 0.9), 0x8b3cf0, 1);
    }
  }
  function show(dt, moved) {
    const o = w.hero;
    // camera: a little ahead, never past the fight
    const [gl, gr] = w.gate, ahead = clamp(o.x + o.face * 34 + o.vx * 0.12, 0, S.WIDE), lo = w.fighting ? Math.min(gl - 40, (gl + gr) / 2 - view.w / 2) : 0, hi = w.fighting ? Math.max(gr + 40 - view.w, (gl + gr) / 2 - view.w / 2) : S.WIDE - view.w;
    const want = clamp(clamp(ahead - view.w / 2, Math.min(lo, hi), Math.max(lo, hi)), 0, Math.max(0, S.WIDE - view.w));
    cam.x += (want - cam.x) * Math.min(1, dt * 4.5);
    cam.y = S.H - view.h - Math.max(0, S.H - view.h) * 0.35 * clamp(-o.y / 60);
    shake = Math.max(0, shake - dt * 16);
    const jx = shake ? R(-shake, shake) * 0.7 : 0, jy = shake ? R(-shake, shake) * 0.5 : 0, snap = (v) => Math.round(v * view.r) / view.r;
    for (const c of L.layers) c.position.set(snap(-cam.x * c.f + jx * c.f), snap(-cam.y + jy * c.f));
    // bodies
    const all = [[o, "hero"], ...w.foes.filter((f) => f.state !== "gone" && f.state !== "hidden").map((f) => [f, f.kind])];
    for (const [a, kind] of all) {
      if (Math.abs(a.x - cam.x - view.w / 2) > view.w / 2 + 120) { const v = views.get(a); if (v) v.s.visible = v.shadow.visible = v.bar.visible = false; continue; }
      const v = body(a, kind), fast = over.has(a.state) || a.state === "dodge";
      if (!v.pose || (moved && (fast || (tick + (a.id || 0)) % 2 === 0))) draw(a, v);
      const jit = w.freeze > 0 && a.flash > 0 ? ((tick % 2) * 2 - 1) * 1.2 : 0;
      v.s.visible = v.shadow.visible = true;
      v.s.position.set(a.x + jit, S.G + a.y);
      v.s.scale.x = a.face;
      v.s.alpha = kind === "hero" && o.inv > 0 && o.state !== "hurt" && o.state !== "down" ? (tick % 8 < 4 ? 0.55 : 1) : 1;
      let floor = 0;
      if (kind === "hero") for (const [l, r, y] of C.ROOM.platforms) if (a.x > l && a.x < r && a.y <= y + 1) floor = y;
      const up = clamp(1 - (floor - a.y) / 120);
      v.shadow.position.set(a.x, S.G + floor + 1);
      v.shadow.scale.set((kind === "wretched" ? 1.15 : 0.8) * up, 0.17 * up);
      v.shadow.alpha = a.state === "die" ? clamp(1 - a.t) * 0.75 : 0.75;
      if (v.bar) {
        v.bar.visible = a.seen > 0 && a.hp > 0;
        if (v.bar.visible) { const k = clamp(a.hp / a.max), n = 34; v.bar.clear().rect(-1, -1, n + 2, 4).fill(0x05040a).rect(0, 0, n, 2).fill(0x2a1a34).rect(0, 0, n * k, 2).fill(a.armour ? 0x9aa6c0 : 0xb45cff); v.bar.position.set(Math.round(a.x - n / 2), S.G + a.y - C.FOES[a.kind].h - 16); }
      }
    }
    for (const [f, v] of views) if (f.state === "gone" && v.s.visible) v.s.visible = v.shadow.visible = v.bar.visible = false;
    if (o.state === "charge" && o.t > 0.18 && moved) { const v = views.get(o), t = v.joints?.tip; if (t) bit(o.x + t[0] * o.face * R(0.5, 1), S.G + o.y + t[1] + R(-3, 3), R(-10, 10), R(-40, -10), 0.3, 0xb070ff, 1); }
    spirit(dt);
    // light
    const fire = 0.88 + 0.08 * Math.sin(clock * 11) + 0.07 * noise(clock * 9, 1);
    for (const g of L.glows) {
      if (g.kind === "fire") g.alpha = g.base * (fire + 0.06 * Math.sin(clock * 7 + g.seed));
      else if (g.kind === "slow") g.alpha = g.base * (0.86 + 0.14 * Math.sin(clock * 1.4 + g.seed));
      else if (g.kind === "lit") g.alpha = w.lit * (0.6 + 0.06 * Math.sin(clock * 9));
    }
    if (w.lit) { L.flame.visible = true; L.flame.texture = L.flames[Math.floor(clock * 12) % 8]; L.flame.scale.set(w.lit); if (Math.random() < 0.4) bit(S.ALTAR[0] + R(-12, 12), 150, R(-8, 8), R(-50, -20), R(0.8, 1.6), pick([0xb070ff, 0xe6c4ff]), 1, { sway: 14 }); }
    for (const f of L.fog) f.tilePosition.x += f.v * dt;
    if (L.white.alpha > 0) L.white.alpha = Math.max(0, L.white.alpha - dt * 0.7);
    // weather: rain falls in the space of the screen, and breaks on the ground
    for (const d of drops) {
      d.y += d.v * dt; d.x -= d.v * 0.16 * dt;
      const sx = ((d.x - cam.x * d.d) % (view.w + 60) + view.w + 60) % (view.w + 60) - 30;
      const g = S.G - cam.y + (d.v % 40) - 8;
      if (d.y > g) { if (Math.random() < 0.22) bit(sx + cam.x, g + cam.y, R(-18, 18), R(-34, -16), 0.18, 0x93a2e0, 1, { g: 260 }); d.y = R(-60, -10); d.x = Math.random() * 900; }
      d.s.position.set(sx, d.y);
    }
    for (const [x, y] of S.LANTERNS) if (Math.random() < 0.04) bit(x + R(-4, 4), y - 8, R(-6, 6), R(-28, -12), R(0.6, 1.2), 0xffb45a, 1, { sway: 8 });
    parts = parts.filter((p) => {
      p.life -= dt;
      if (p.life <= 0) { p.s.destroy(); return false; }
      const k = 1 - p.life / p.max, dr = Math.max(0, 1 - p.drag * dt);
      if (p.home) { p.vx += (w.hero.x - p.x) * 26 * dt; p.vy += (S.G + w.hero.y - 40 - p.y) * 26 * dt; }
      p.vx *= dr; p.vy = p.vy * dr + p.g * dt;
      p.x += (p.vx + Math.sin(clock * 3 + p.max * 20) * p.sway) * dt; p.y += p.vy * dt;
      if (p.bounce && p.y > S.G + 2) { p.y = S.G + 2; p.vy *= -0.35; p.vx *= 0.6; }
      p.s.position.set(p.x, p.y);
      if (p.long) p.s.rotation = Math.atan2(p.vy, p.vx);
      if (p.frames) p.s.texture = p.frames[Math.min(p.frames.length - 1, Math.floor(k * p.frames.length))];
      if (!p.frames || p.frames.length === 1) p.s.alpha = p.a * Math.min(1, (1 - k) * 2.2);
      return true;
    });
    hud();
  }
  function input() { return { move: (keys.right ? 1 : 0) - (keys.left ? 1 : 0), jump: !!keys.jump, attack: !!keys.attack, special: !!keys.special, dodge: !!keys.dodge, interact: !!keys.interact }; }
  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    if (view.paused) return;
    tick++;
    acc += dt * (w.slow > 0 && w.freeze <= 0 ? 0.4 : 1);
    let moved = false;
    while (acc >= C.DT) {
      acc -= C.DT;
      const held = w.freeze > 0;
      C.step(w, input());
      if (!held) { moved = true; clock += C.DT; for (const [a, v] of views) if (v.s.visible) clothStep(a, v); }
      for (const e of w.events) on(e);
      w.events.length = 0;
    }
    if (w.lit >= 1 && !w.told) { w.told = true; setTimeout(() => running && w.told && ending(true), 1500); }
    show(dt, moved);
    app.render();
  }

  const typing = (e) => e.target.closest?.("input,textarea,select");
  function down(e) {
    if (e.code === "Escape") { e.preventDefault(); return view.paused ? ui.card.hidden || (w.hero.state !== "down" && !w.told && resume()) : stop(); }
    if (view.paused || !ui.card.hidden || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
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
    ui = { hp: h("i"), lag: h("i.lag"), en: h("i"), hint: h("p.hint", { role: "status" }), card: h("div.room-card", { hidden: true }), load: h("div.room-load", {}, h("p", {}, "Entering Whispering Woods"), h("div.loading", {}, h("i"))) };
    ui.hpBox = h("div.gauge.hp", { role: "progressbar", "aria-label": "Health", "aria-valuemin": 0, "aria-valuemax": 100 }, ui.lag, ui.hp);
    ui.root = el = h("section.room", { tabindex: "-1", "aria-label": "The ruined shrine. Press Escape to pause." },
      h("div.vitals", {}, h("b", {}, o.name), ui.hpBox, h("div.gauge.en", {}, ui.en, h("u")), h("span.small", {}, h("kbd", {}, "K"), " Void Spirit")),
      h("div.room-top", {}, snd("musicOn", "Music", "music"), snd("sfxOn", "Effects", "sound"), h("button.btn.ghost", { onclick: stop }, "Pause")), ui.hint, ui.card, ui.load);
    document.body.append(el);
    document.body.classList.add("in-room");
    addEventListener("keydown", down); addEventListener("keyup", up); addEventListener("blur", away); document.addEventListener("visibilitychange", away);
    el.focus();
    try {
      await pause(); await pause();
      let n = 0;
      const bar = ui.load.querySelector("i");
      if (!art) await paintAll(() => { bar.style.width = `${(++n / 6) * 100}%`; });
      if (!L) {
        const a = new PIXI.Application();
        await a.init({ width: 64, height: 64, background: 0x05060f, antialias: false, resolution: 1, preference: "webgl", autoStart: false });
        app = a;
        build();
      }
      el.prepend(app.canvas);
      clock = 1; tick = 0; acc = 0; last = 0; shake = 0; cam = { x: 0, y: 0 };
      resize();
      restart(0);
      addEventListener("resize", resize);
      ui.load.classList.add("gone");
      setTimeout(() => ui?.load.remove(), 600);
      hint("A and D to move, Space to jump, J to strike, L to roll", 7);
      raf = requestAnimationFrame(frame);
    } catch (err) {
      console.warn("The room could not be opened.", err);
      close();
      SW.dom.toast("This browser can't show the shrine. It needs WebGL and an internet connection.", "ward", true);
    }
  }
  function close() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(raf);
    removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", away); removeEventListener("resize", resize); document.removeEventListener("visibilitychange", away);
    el.remove(); // the painted room is kept: destroying it would take shared Pixi resources from the Sanctum scene
    ui = null;
    document.body.classList.remove("in-room");
    opts.onclose();
  }
  return { open, close, get world() { return w; } };
})();
