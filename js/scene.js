/* The living scene, drawn with PixiJS at a low pixel resolution and scaled up by whole pixels.
   Uses the painted layers from js/art. If PixiJS can't start, a still picture is shown instead. */
SW.scene = (() => {
  const A = () => SW.world, TAU = Math.PI * 2, IMPACT = 0.75; // seconds until a quest's energy reaches the Wanderer
  const HERO = { x: 360 - SW.wanderer.C, y: 294 - SW.wanderer.GROUND }, SPIRIT = { x: 470, y: 172 };
  const CHEST = [HERO.x + SW.wanderer.chest[0], HERO.y + SW.wanderer.chest[1]], PALM = [HERO.x + SW.wanderer.palm[0], HERO.y + SW.wanderer.palm[1]];
  const MOODS = { home: 0xffffff, path: 0xe9d2ff, bazaar: 0xffd2a4, journal: 0xb4c8ff, options: 0xc8c8dc };
  let app, host, root, view = { w: 0, h: 0, scale: 2 }, calm = false, visible = true, t = 0;
  let L = {}, parts = [], look = { cloak: "violet", spirit: "violet" }, pointer = 0, pan = 0, mood = "home";
  let orbit = 0, pillar = 0, ring = 0, shake = 0, flash = 0, hop = 0, surge = -1, joy = 0, bolt = 0, nextStar = 6, nextBirds = 4, celebrateTint = 0xffffff;
  let onSpirit = () => {};

  const tex = (canvas) => {
    const x = PIXI.Texture.from(canvas);
    x.source.scaleMode = "nearest";
    return x;
  };
  const sprite = (canvas, parent, o = {}) => {
    const s = new PIXI.Sprite(canvas instanceof PIXI.Texture ? canvas : tex(canvas));
    Object.assign(s, o);
    parent.addChild(s);
    return s;
  };
  const pause = () => new Promise((r) => setTimeout(r)); // lets the page respond while art is painted
  const hexNum = (h) => parseInt(h.slice(1), 16);
  const R = (a, b) => a + Math.random() * (b - a);
  const shade = () => hexNum(SW.spirits[look.spirit].ramp[4 + ((Math.random() * 3) | 0)]);
  const GOLD = [0xf6dd90, 0xdcae50, 0xfff7d6];

  async function init(el, equip, isCalm, spiritTapped) {
    host = el;
    look = { ...equip };
    calm = isCalm;
    onSpirit = spiritTapped;
    try {
      if (!window.PIXI) throw new Error("PixiJS did not load");
      app = new PIXI.Application();
      await app.init({ width: 64, height: 64, backgroundAlpha: 0, antialias: false, resolution: 1, preference: "webgl", roundPixels: true });
      await build();
      host.prepend(app.canvas);
    } catch (e) {
      console.warn("Animated scene unavailable, showing a still picture.", e);
      app = null;
      still();
      return;
    }
    app.canvas.setAttribute("aria-hidden", "true");
    new ResizeObserver(resize).observe(host);
    resize();
    app.ticker.add((k) => step(Math.min(0.05, k.deltaMS / 1000)));
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(host);
    window.addEventListener("pointermove", (e) => { pointer = e.pointerType === "mouse" ? (e.clientX / innerWidth - 0.5) * 2 : 0; });
    host.addEventListener("click", (e) => {
      if (e.target !== app.canvas) return;
      const b = app.canvas.getBoundingClientRect(), k = view.w / b.width;
      const x = (e.clientX - b.left) * k - root.x, y = (e.clientY - b.top) * k - root.y;
      if (Math.hypot(x - SPIRIT.x, y - SPIRIT.y) < 56) { hop = 1; joy = 1.6; onSpirit(); }
    });
    run();
  }

  async function build() {
    const W = A(), S = {};
    for (const k of ["sky", "far", "ruins", "floor", "front"]) { S[k] = W[k](); await pause(); }
    root = new PIXI.Container();
    app.stage.addChild(root);
    const glowTex = tex(W.glow(64)), add = { blendMode: "add" };
    const glow = (parent, x, y, size, color, alpha, squash = 1) => {
      const g = sprite(glowTex, parent, { x, y, tint: color, alpha, ...add });
      g.anchor.set(0.5);
      Object.assign(g, { squash, base: { alpha, size: size / 64 } });
      return g;
    };
    const layer = () => root.addChild(new PIXI.Container());
    const strip = (parent, canvas, y, alpha, height = canvas.height) => {
      const s = new PIXI.TilingSprite({ texture: tex(canvas), width: W.W + 60, height, x: -30, y });
      s.alpha = alpha;
      return parent.addChild(s);
    };

    /* sky, moon, clouds */
    L.back = layer();
    sprite(S.sky, L.back);
    L.moon = glow(L.back, W.MOON[0], W.MOON[1], 150, 0x8f7ae0, 0.36);
    L.star = sprite(PIXI.Texture.WHITE, L.back, { width: 30, height: 1, rotation: 0.42, visible: false, ...add });
    L.cloudFar = strip(L.back, W.clouds(1), 54, 0.75);
    L.cloudNear = strip(L.back, W.clouds(2), 104, 0.95);
    await pause();

    /* citadel, birds and the lake */
    L.far = layer();
    L.birds = Array.from({ length: 5 }, () => sprite(PIXI.Texture.EMPTY, L.far, { visible: false }));
    L.birdTex = Array.from({ length: 6 }, (_, i) => tex(W.raven(i)));
    sprite(S.far, L.far);
    sprite(W.lake(S.sky, S.far), L.far, { y: W.WATER });
    L.glints = Array.from({ length: 46 }, (_, i) => {
      const y = W.WATER + 2 + Math.floor((i / 46) ** 1.3 * 26), moonlit = i % 3;
      return sprite(PIXI.Texture.WHITE, L.far, { x: moonlit ? W.MOON[0] + R(-16, 16) * (1 + (y - W.WATER) / 9) : R(120, 600), y, width: R(3, 9), height: 1, tint: moonlit ? 0xe9deff : 0x8a76d8, ...add });
    });
    L.fogFar = [strip(L.far, W.fog(1), 164, 0.8), strip(L.far, W.fog(3), 196, 0.7, 62)];
    await pause();

    /* the hall */
    L.mid = layer();
    sprite(S.ruins, L.mid);
    sprite(S.floor, L.mid);
    L.rays = L.mid.addChild(new PIXI.Graphics());
    for (const [a, w, alpha] of [[-8, 22, 0.05], [30, 12, 0.045], [58, 30, 0.04], [104, 10, 0.05]]) L.rays.poly([288 + a * 0.4, 66, 288 + a * 0.4 + w * 0.5, 66, 392 + a * 1.6 + w * 1.8, 306, 392 + a * 1.6, 306]).fill({ color: 0xc0b0ff, alpha });
    L.rays.blendMode = "add";
    L.statueEyes = W.STATUES.flatMap((x) => [-2, 2].map((d) => glow(L.mid, x + d, 151, 5, 0xb06bff, 0.9)));

    L.runeTex = Array.from({ length: 12 }, (_, i) => tex(W.runes(i / 12)));
    L.runeGlow = glow(L.mid, W.CX, 296, 150, 0x7a3cff, 0.42, 0.2);
    L.runes = sprite(L.runeTex[0], L.mid, { x: W.CX, y: 293, ...add });
    L.ring = sprite(L.runeTex[0], L.mid, { x: W.CX, y: 293, visible: false, ...add });
    L.runes.anchor.set(0.5);
    L.ring.anchor.set(0.5);

    L.crystals = W.CRYSTALS.map(([x, y]) => glow(L.mid, x, y - 18, 52, 0x9a4dff, 0.5));
    L.lamps = [];
    L.flames = W.BRAZIERS.map(([x, y]) => {
      L.lamps.push(glow(L.mid, x, y - 22, 80, 0x7d3cff, 0.62), glow(L.mid, x, y + 50, 78, 0x6a35d8, 0.36, 0.28));
      return sprite(PIXI.Texture.EMPTY, L.mid, { x: x - 19, y: y - 60 });
    });
    L.candles = W.CANDLES.map(([x, y]) => {
      const h = W.candle(x), g = glow(L.mid, x, y - h - 1, 26, 0xff9a3a, 0.5);
      g.wick = sprite(PIXI.Texture.WHITE, L.mid, { x, y: y - h - 3, width: 1, height: 3, tint: 0xffd98a });
      return g;
    });
    L.lanterns = W.LANTERNS.map(([x, y]) => {
      const c = L.mid.addChild(new PIXI.Container());
      c.position.set(x, 0);
      sprite(W.lantern(y), c, { x: -13 });
      c.light = glow(c, 0, y + 14, 44, 0xff9a3a, 0.62);
      return c;
    });

    /* the Wanderer and the spirit */
    L.actors = layer();
    L.actors.sortableChildren = true;
    L.aura = glow(L.actors, W.CX, 200, 118, 0x6d35e8, 0.36);
    L.actors.addChild(new PIXI.Graphics().ellipse(W.CX + 2, 293, 62, 7).fill({ color: 0x000000, alpha: 0.5 }));
    L.pillar = sprite(pillarCanvas(), L.actors, { x: W.CX, y: 300, zIndex: 1, visible: false, ...add });
    L.pillar.anchor.set(0.5, 1);
    L.hero = sprite(PIXI.Texture.EMPTY, L.actors, { ...HERO, zIndex: 2 });
    L.heroLight = sprite(PIXI.Texture.EMPTY, L.actors, { ...HERO, zIndex: 3, ...add });
    L.heroRunes = sprite(SW.wanderer.runes(), L.actors, { ...HERO, zIndex: 3, ...add });
    L.bladeGlow = Object.assign(glow(L.actors, HERO.x + 50, HERO.y + 162, 40, 0x8a45ff, 0.4), { zIndex: 3 });
    L.eyes = SW.wanderer.eyes.map(([x, y]) => Object.assign(glow(L.actors, HERO.x + x, HERO.y + y, 12, 0x9a4dff, 0.62), { zIndex: 3 }));
    L.palmGlow = Object.assign(glow(L.actors, PALM[0], PALM[1] - 8, 30, 0x8a45ff, 0.6), { zIndex: 3 });
    L.palm = sprite(PIXI.Texture.EMPTY, L.actors, { x: PALM[0] - 8, y: PALM[1] - 24, zIndex: 3 });
    L.ghosts = [0, 1, 2].map((i) => sprite(PIXI.Texture.EMPTY, L.actors, { alpha: 0, zIndex: 1, trail: 4 + i * 4, ...add }));
    L.spirit = L.actors.addChild(new PIXI.Container());
    L.spirit.sortableChildren = true;
    L.spiritGlow = glow(L.spirit, 0, 0, 88, 0x8a45ff, 0.6);
    const at = { x: -SW.spirit.C, y: -SW.spirit.CY };
    L.spiritBody = sprite(PIXI.Texture.EMPTY, L.spirit, { ...at, zIndex: 2 });
    L.spiritEyes = sprite(PIXI.Texture.EMPTY, L.spirit, { ...at, zIndex: 3 });
    L.shards = [0, 1, 2, 3, 4].map(() => { const s = sprite(PIXI.Texture.EMPTY, L.spirit); s.anchor.set(0.5); return s; });
    L.trail = [];
    L.bolts = L.actors.addChild(new PIXI.Graphics());
    Object.assign(L.bolts, { zIndex: 5, blendMode: "add" });

    L.particles = layer();
    L.fogNear = [strip(root, W.fog(2), 232, 0.42), strip(root, W.fog(4), 254, 0.36, 70)];
    L.front = layer();
    sprite(S.front, L.front);
    L.vignette = sprite(W.vignette(), root);
    L.vignette.scale.set(2);
    await pause();
    await dress();
  }

  function pillarCanvas() {
    const p = new SW.paint.Painter(130, 290);
    for (let y = 0; y < 290; y++) for (let x = 0; x < 130; x++) {
      const u = Math.abs(x + 0.5 - 65) / 65, streak = 0.75 + 0.5 * SW.paint.noise(x / 3, y / 70);
      const a = Math.max(0, 1 - u * 1.05) ** 1.6 * (0.12 + (y / 290) * 0.88) * streak;
      const s = Math.floor(a * 12 + SW.paint.bayer(x, y) * 0.9 + 0.3) / 12;
      if (s > 0) p.px(x, y, "#ffffff", Math.min(1, s));
    }
    return p.canvas();
  }

  // Paints the animation frames for the equipped cloak and spirit
  const FRAME_LISTS = ["heroTex", "surgeTex", "spiritTex", "flameTex", "palmTex", "eyeTex", "shardTex"];
  async function dress() {
    const now = { ...look }, skin = SW.spirits[now.spirit], cloak = SW.cloaks[now.cloak], next = {}, old = FRAME_LISTS.flatMap((k) => Object.values(L[k] || {}));
    const series = async (n, draw) => {
      const list = [];
      for (let i = 0; i < n; i++) { list.push(tex(draw(i))); if (i % 3 === 2) await pause(); }
      return list;
    };
    next.heroTex = await series(SW.wanderer.FRAMES, (i) => SW.wanderer.frame(i, cloak));
    next.surgeTex = await series(SW.wanderer.SURGE, (i) => SW.wanderer.surge(i, cloak));
    next.spiritTex = await series(SW.spirit.FRAMES, (i) => SW.spirit.frame(i, skin));
    next.flameTex = await series(16, (i) => A().flame(i, 16, skin.ramp));
    next.palmTex = await series(16, (i) => A().flame(i, 16, skin.ramp.slice(1), 17, 25));
    next.shardTex = await series(3, (i) => SW.spirit.shard(i, skin));
    next.eyeTex = Object.fromEntries(["open", "blink", "joy"].map((m) => [m, tex(SW.spirit.eyes(m, skin))]));
    Object.assign(L, next);
    const c = hexNum(skin.glow);
    for (const g of [L.spiritGlow, L.palmGlow, L.runeGlow, L.bladeGlow, ...L.lamps]) g.tint = c;
    L.runes.tint = L.heroRunes.tint = hexNum(skin.ramp[5]);
    L.shards.forEach((s, i) => { s.texture = L.shardTex[i % 3]; });
    L.trail = [];
    L.ghosts.forEach((g) => { g.texture = PIXI.Texture.EMPTY; });
    frames();
    old.forEach((x) => x.destroy(true));
  }
  let dressing = Promise.resolve();
  function setLook(equip) {
    if (equip.cloak === look.cloak && equip.spirit === look.spirit) return;
    look = { ...equip };
    if (!app) return still();
    dressing = dressing.then(dress).then(() => { if (calm) run(); else { surge = 0; ring = 1; joy = 2; celebrateTint = hexNum(SW.spirits[look.spirit].glow); burst(40, 1); } });
  }

  function frames() {
    const at = (list, fps, off = 0) => list[Math.floor(t * fps + off) % list.length];
    L.hero.texture = L.heroLight.texture = surge >= 0 ? L.surgeTex[Math.min(L.surgeTex.length - 1, Math.floor(surge * L.surgeTex.length))] : at(L.heroTex, 8);
    L.spiritBody.texture = at(L.spiritTex, 11);
    L.spiritEyes.texture = L.eyeTex[joy > 0 ? "joy" : t % 4.7 > 4.55 ? "blink" : "open"];
    L.flames.forEach((f, i) => { f.texture = at(L.flameTex, 14, i * 7); });
    L.palm.texture = at(L.palmTex, 14);
    L.runes.texture = at(L.runeTex, 6);
  }

  function resize() {
    if (!app || !host.clientWidth) return;
    const dpr = window.devicePixelRatio || 1, w = host.clientWidth * dpr, h = host.clientHeight * dpr;
    view.scale = Math.max(1, Math.floor(h / 206), h / A().H, w / 700);
    view.w = Math.ceil(w / view.scale);
    view.h = Math.ceil(h / view.scale);
    app.renderer.resize(view.w, view.h);
    app.canvas.style.width = (view.w * view.scale) / dpr + "px";
    app.canvas.style.height = (view.h * view.scale) / dpr + "px";
    root.x = Math.round(view.w / 2 - A().CX);
    root.y = view.h - A().H;
    L.vignette.y = -root.y;
    SPIRIT.x = Math.min(470, A().CX + view.w / 2 - 58); // keep the companion in view on phones
    step(0);
    app.render();
  }

  /* ---- particles ---- */
  function spark(x, y, vx, vy, life, color, size = 1, o = {}) {
    if (parts.length > 340) return;
    const s = sprite(PIXI.Texture.WHITE, L.particles, { x, y, width: size, height: size, tint: color, blendMode: "add" });
    parts.push({ s, x, y, vx, vy, life, max: life, sway: 0, pull: 0, drag: 0, g: 0, ...o });
  }
  function ambient(dt) {
    const W = A(), chance = (perSecond) => Math.random() < perSecond * dt;
    if (chance(12)) { const a = R(0, TAU); spark(360 + Math.cos(a) * R(40, 122), 293 + Math.sin(a) * 11, 0, R(-20, -7), R(2.5, 5.5), shade(), Math.random() > 0.8 ? 2 : 1, { sway: R(3, 10) }); }
    if (chance(5)) spark(R(60, 660), R(60, 270), R(-6, 2), R(-3, 3), R(3, 7), 0x9d8ce0, 1, { sway: 6 });
    for (const [x, y] of W.BRAZIERS) if (chance(8)) spark(x + R(-10, 10), y - R(12, 40), R(-6, 6), R(-46, -20), R(0.9, 2.2), shade(), Math.random() > 0.85 ? 2 : 1, { sway: 9 });
    for (const [x, y] of W.CRYSTALS) if (chance(2)) spark(x + R(-16, 16), y - R(4, 34), 0, R(-9, -3), R(1, 2.4), 0xd9b8ff, 1, { sway: 2 });
    if (chance(1.6)) { const [x, y] = W.CANDLES[(Math.random() * W.CANDLES.length) | 0]; spark(x, y - 14, R(-3, 3), R(-18, -8), R(0.8, 1.6), 0xffb45a, 1, { sway: 4 }); }
    if (chance(10)) spark(L.spirit.x + R(-20, 20), L.spirit.y + R(20, 60), R(-5, 5), R(6, 18), R(0.8, 2), shade(), Math.random() > 0.7 ? 2 : 1, { sway: 6 });
    if (chance(5)) spark(PALM[0] + R(-5, 5), PALM[1] - 10, R(-3, 3), R(-26, -10), R(0.8, 1.6), shade(), 1, { sway: 5 });
    if (chance(7)) spark(HERO.x + R(150, 176), HERO.y + R(150, 190), R(8, 26), R(-10, 2), R(1, 2.4), 0x7a4ec0, 1, { sway: 6 }); // the cloak's hem crumbling into shadow
  }
  function burst(n, power = 1, gold = 0) {
    for (let i = 0; i < n; i++) {
      const a = R(0, TAU), v = R(40, 170) * power;
      spark(CHEST[0] + Math.cos(a) * 12, CHEST[1] + Math.sin(a) * 26, Math.cos(a) * v, Math.sin(a) * v - 26, R(0.6, 1.7), Math.random() < gold ? GOLD[(Math.random() * 3) | 0] : shade(), Math.random() > 0.55 ? 2 : 1, { drag: 2.2, g: 50 });
    }
  }
  // Motes rise from the rune circle and spiral into the Wanderer
  function gather(n, gold) {
    for (let i = 0; i < n; i++) {
      const a = R(0, TAU);
      spark(360 + Math.cos(a) * R(80, 170), 276 + Math.sin(a) * 28, -Math.sin(a) * 60, R(-80, -20), R(0.7, 1.3), Math.random() < gold ? GOLD[0] : shade(), Math.random() > 0.4 ? 2 : 1, { pull: R(5, 9) });
    }
  }
  function arcs() {
    L.bolts.clear();
    if (bolt <= 0) return;
    for (const [bx, by] of A().BRAZIERS) for (const w of [3, 1]) {
      let x = bx, y = by - 26;
      L.bolts.moveTo(x, y);
      for (let i = 1; i <= 8; i++) {
        const k = i / 8, j = i < 8 ? 9 : 0;
        x = bx + (CHEST[0] - bx) * k + R(-j, j);
        y = by - 26 + (CHEST[1] - by + 26) * k + R(-j, j);
        L.bolts.lineTo(x, y);
      }
      L.bolts.stroke({ width: w, color: w > 1 ? hexNum(SW.spirits[look.spirit].glow) : 0xffffff, alpha: w > 1 ? 0.5 : 0.9 });
    }
  }

  const mix = (a, b, k) => [16, 8, 0].reduce((n, s) => n | (Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k) << s), 0);
  let moodTint = 0xffffff;

  function step(dt) {
    t += dt;
    const W = A(), wave = (speed, off = 0) => Math.sin(t * speed + off), fall = (v, rate) => Math.max(0, v - dt * rate);
    pan += (pointer - pan) * Math.min(1, dt * 3);
    shake = fall(shake, 2);
    root.x = Math.round(view.w / 2 - W.CX) + (shake > 0 ? Math.round(Math.sin(t * 70) * 3 * shake) : 0);
    L.back.x = pan * 2; L.far.x = Math.round(pan * 0.8); L.mid.x = L.actors.x = L.particles.x = Math.round(-pan * 1.6); L.front.x = Math.round(-pan * 6);
    moodTint = dt ? mix(moodTint, MOODS[mood], Math.min(1, dt * 3)) : MOODS[mood];
    L.back.tint = L.far.tint = L.mid.tint = moodTint;
    L.cloudFar.tilePosition.x = t * 2.2;
    L.cloudNear.tilePosition.x = t * 5;
    L.fogFar[0].tilePosition.x = t * 5; L.fogFar[1].tilePosition.x = -t * 7;
    L.fogNear[0].tilePosition.x = -t * 11; L.fogNear[1].tilePosition.x = t * 16;
    L.fogNear.forEach((f, i) => { f.alpha = 0.36 + 0.08 * wave(0.4, i * 2); });

    const pulse = (g, alpha, size = 1) => { g.alpha = g.base.alpha * alpha; g.scale.set(g.base.size * size, g.base.size * size * g.squash); };
    const flick = (i) => 0.86 + 0.1 * Math.sin(t * 9 + i * 4) + 0.08 * Math.sin(t * 23 + i * 7);
    L.lamps.forEach((g, i) => pulse(g, flick(i >> 1) + pillar * 0.3, 0.96 + flick(i) * 0.06 + bolt * 0.3));
    L.candles.forEach((g, i) => { pulse(g, flick(i + 3)); g.wick.height = 2 + Math.round(flick(i) * 1.3); });
    L.lanterns.forEach((c, i) => { c.rotation = wave(0.9, i * 1.7) * 0.035 + wave(2.1, i) * 0.008 + shake * 0.05 * wave(20); pulse(c.light, flick(i + 9), 0.95 + flick(i) * 0.08); });
    L.crystals.forEach((g, i) => pulse(g, 0.7 + 0.35 * wave(1.3, i * 1.9) + ring));
    L.statueEyes.forEach((g) => pulse(g, 0.35 + 0.35 * wave(0.7) + pillar, 1 + pillar * 1.5));
    L.glints.forEach((g, i) => { g.alpha = Math.max(0, Math.sin(t * (1.4 + (i % 5) * 0.35) + i * 2.4)) * 0.75; });
    pulse(L.moon, 0.9 + 0.1 * wave(0.5));
    L.rays.alpha = 0.72 + 0.28 * wave(0.35);
    pulse(L.runeGlow, 0.75 + 0.3 * wave(1.1) + ring * 1.6);
    L.runes.alpha = 0.34 + 0.16 * wave(1.1) + Math.min(0.5, pillar * 0.6);
    pulse(L.aura, 0.85 + 0.15 * wave(1.3) + flash * 1.4, 1 + flash * 0.4);
    L.heroRunes.alpha = 0.66 + 0.34 * wave(1.8) + flash;
    pulse(L.bladeGlow, 0.7 + 0.3 * wave(1.8) + flash * 2);
    L.eyes.forEach((g) => pulse(g, 0.8 + 0.25 * wave(1.8) + flash * 1.5, 1 + flash * 1.6));
    const palmUp = surge >= 0 ? Math.sin(Math.min(1, surge * 1.2) * Math.PI) : 0;
    L.palm.position.set(PALM[0] - 8 - palmUp * 5, PALM[1] - 24 - palmUp * 26);
    L.palm.scale.set(1 + palmUp * 0.7);
    L.palmGlow.y = PALM[1] - 8 - palmUp * 18;
    pulse(L.palmGlow, flick(9) + palmUp, 1 + palmUp);

    // the spirit drifts, hops when tapped, and circles the Wanderer when a quest is done
    hop = fall(hop, 1.6);
    joy = fall(joy, 1);
    let sx = SPIRIT.x + wave(0.6) * 6 + wave(1.1) * 2, sy = SPIRIT.y + wave(1.2) * 6 - Math.sin(hop * Math.PI) * 20, z = 4;
    if (orbit > 0) {
      orbit = fall(orbit, 1 / 1.8);
      const k = 1 - orbit, a = TAU * (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2);
      sx = 360 + Math.cos(a) * (sx - 360);
      sy += Math.sin(a) * 24;
      z = Math.sin(a) < -0.02 ? 1 : 4;
      spark(sx + R(-8, 8), sy + R(-10, 40), 0, R(-6, 6), R(0.5, 1.1), shade(), 2);
    }
    L.spirit.position.set(Math.round(sx), Math.round(sy));
    L.spirit.zIndex = z;
    pulse(L.spiritGlow, 0.85 + 0.2 * wave(2.2) + hop * 0.6);
    L.shards.forEach((s, i) => {
      const a = t * 0.9 + (i / 5) * TAU;
      s.position.set(Math.round(Math.cos(a) * 56), Math.round(4 + Math.sin(a) * 15 + wave(1.7, i) * 3));
      s.zIndex = Math.sin(a) > 0 ? 4 : 1;
      s.tint = Math.sin(a) > 0 ? 0xffffff : 0x9a88c8;
    });
    if (dt) { L.trail.unshift([sx, sy, L.spiritBody.texture]); L.trail.length = Math.min(L.trail.length, 16); }
    L.ghosts.forEach((g, i) => {
      const p = L.trail[g.trail];
      g.alpha = p && orbit > 0 ? 0.32 - i * 0.09 : 0;
      if (g.alpha) { g.texture = p[2]; g.position.set(Math.round(p[0]) - SW.spirit.C, Math.round(p[1]) - SW.spirit.CY); g.zIndex = z - 0.5; }
    });

    flash = fall(flash, 1.3);
    if (surge >= 0) { surge += dt / 1.25; if (surge >= 1) surge = -1; }
    L.heroLight.alpha = Math.min(1, flash * 0.75 + 0.05 + 0.035 * flick(1)); // firelight playing over the armor
    pillar = fall(pillar, 0.7);
    L.pillar.visible = pillar > 0;
    L.pillar.alpha = Math.min(1, pillar * 1.4) * 0.62;
    L.pillar.scale.x = 0.35 + pillar * 0.9;
    L.pillar.tint = L.ring.tint = celebrateTint;
    ring = fall(ring, 1.2);
    L.ring.visible = ring > 0;
    L.ring.alpha = ring;
    L.ring.scale.set(0.4 + (1 - ring) * 2.3);
    bolt = fall(bolt, 2.2);
    if (dt) arcs();

    if ((nextStar -= dt) < 0) { nextStar = R(7, 16); Object.assign(L.star, { visible: true, life: 0.8 }); L.star.position.set(R(340, 440), R(24, 60)); }
    if (L.star.visible) {
      L.star.x += 190 * dt; L.star.y += 85 * dt; L.star.life -= dt;
      L.star.alpha = Math.max(0, L.star.life);
      L.star.visible = L.star.life > 0;
    }
    if ((nextBirds -= dt) < 0) { nextBirds = R(26, 44); L.birds.forEach((b, i) => Object.assign(b, { visible: true, x: 150 - i * 15, y: 92 + (i % 2) * 12 + i * 3, v: R(24, 28), off: i })); }
    for (const b of L.birds) if (b.visible) {
      b.x += b.v * dt;
      b.y -= dt * 1.4;
      b.texture = L.birdTex[Math.floor(t * 9 + b.off * 2) % 6];
      if (b.x > 600) b.visible = false;
    }

    if (dt) ambient(dt);
    parts = parts.filter((p) => {
      p.life -= dt;
      if (p.life <= 0) { p.s.destroy(); return false; }
      if (p.pull) { p.vx += (CHEST[0] - p.x) * p.pull * dt; p.vy += (CHEST[1] - p.y) * p.pull * dt; }
      const drag = Math.max(0, 1 - p.drag * dt);
      p.vx *= drag;
      p.vy = p.vy * drag + p.g * dt;
      p.x += (p.vx + Math.sin(t * 2 + p.max * 9) * p.sway) * dt;
      p.y += p.vy * dt;
      p.s.position.set(Math.round(p.x), Math.round(p.y));
      p.s.alpha = Math.min(1, (p.life / p.max) * 2, (p.max - p.life) * 6);
      return true;
    });
    frames();
  }

  function run() {
    if (!app) return;
    if (calm || !visible) { app.ticker.stop(); step(0); app.render(); } else app.ticker.start();
  }
  function setCalm(on) { calm = on; run(); }
  function setMood(page) { mood = page; if (calm) run(); }

  function celebrate({ levelUp, allClear }) {
    if (!app || calm) return;
    const big = levelUp || allClear;
    celebrateTint = big ? 0xf6c866 : hexNum(SW.spirits[look.spirit].glow);
    gather(big ? 80 : 36, big ? 0.6 : 0.15);
    setTimeout(() => {
      surge = 0;
      flash = ring = 1;
      orbit = orbit || 1;
      joy = 2.6;
      pillar = levelUp ? 1.7 : allClear ? 1.3 : 0.75;
      bolt = big ? 1 : 0.6;
      shake = levelUp ? 1 : 0.35;
      burst(big ? 110 : 44, big ? 1.35 : 0.95, big ? 0.7 : 0.2);
    }, IMPACT * 1000);
  }
  // Where the Wanderer's heart is on the page, or null when the scene is scrolled away
  function heart() {
    const b = host.getBoundingClientRect();
    if (b.bottom < 60 || b.top > innerHeight) return null;
    const k = app ? app.canvas.getBoundingClientRect().height / view.h : b.height / 230;
    return [b.left + b.width / 2, b.bottom - (A().H - CHEST[1]) * k];
  }

  // Plain canvas picture for browsers without WebGL
  function still() {
    const W = A(), c = host.querySelector("canvas") || document.createElement("canvas"), skin = SW.spirits[look.spirit];
    c.width = 480;
    c.height = 270;
    c.className = "still";
    const g = c.getContext("2d"), sky = W.sky(), far = W.far(), spirit = [SPIRIT.x - SW.spirit.C, SPIRIT.y - SW.spirit.CY];
    g.translate(-120, -50);
    g.drawImage(sky, 0, 0);
    g.drawImage(W.clouds(2), 0, 104);
    g.drawImage(far, 0, 0);
    g.drawImage(W.lake(sky, far), 0, W.WATER);
    g.drawImage(W.ruins(), 0, 0);
    g.drawImage(W.floor(), 0, 0);
    for (const [x, y] of W.LANTERNS) g.drawImage(W.lantern(y), x - 13, 0);
    for (const [x, y] of W.BRAZIERS) g.drawImage(W.flame(2, 16, skin.ramp), x - 19, y - 60);
    g.drawImage(SW.wanderer.frame(0, SW.cloaks[look.cloak]), HERO.x, HERO.y);
    g.drawImage(SW.spirit.frame(0, skin), ...spirit);
    g.drawImage(SW.spirit.eyes("open", skin), ...spirit);
    g.drawImage(W.front(), 0, 0);
    host.prepend(c);
  }

  return { init, setLook, setCalm, setMood, celebrate, heart, IMPACT };
})();
