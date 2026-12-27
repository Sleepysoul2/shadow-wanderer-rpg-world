/* The living scene, drawn with PixiJS at a low pixel resolution and scaled up by whole pixels.
   Uses the painted layers from js/art. If PixiJS can't start, a still picture is shown instead. */
SW.scene = (() => {
  const A = () => SW.world, TAU = Math.PI * 2;
  const HERO = { x: 360 - 80, y: 252 - 174 }, SPIRIT = { x: 450, y: 146 };
  let app, host, root, view = { w: 0, h: 0, scale: 2 }, calm = false, visible = true, t = 0;
  let L = {}, parts = [], look = { cloak: "violet", spirit: "violet" }, pointer = 0, pan = 0;
  let orbit = 0, pillar = 0, ring = 0, shake = 0, heroFlash = 0, hop = 0, nextStar = 6, celebrateTint = 0xffffff;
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
      if (Math.hypot(x - SPIRIT.x, y - SPIRIT.y) < 52) { hop = 1; onSpirit(); }
    });
    run();
  }

  async function build() {
    const W = A(), S = {};
    for (const k of ["sky", "far", "ruins", "floor", "front"]) { S[k] = W[k](); await pause(); }
    root = new PIXI.Container();
    app.stage.addChild(root);
    const glowTex = tex(W.glow(64)), add = { blendMode: "add" };
    const glow = (parent, x, y, size, color, alpha) => {
      const g = sprite(glowTex, parent, { x, y, tint: color, alpha, ...add });
      g.anchor.set(0.5);
      g.scale.set(size / 64);
      g.base = { alpha, size: size / 64 };
      return g;
    };
    const layer = () => root.addChild(new PIXI.Container());

    L.back = layer();
    sprite(S.sky, L.back);
    L.moon = glow(L.back, W.MOON[0], W.MOON[1], 120, 0x9a86e0, 0.3);
    L.star = sprite(PIXI.Texture.WHITE, L.back, { width: 26, height: 1, rotation: 0.42, visible: false, ...add });
    L.far = layer();
    sprite(S.far, L.far);
    const fogTex = [tex(W.fog(1)), tex(W.fog(2))];
    const fog = (parent, i, y, h, alpha) => {
      const f = new PIXI.TilingSprite({ texture: fogTex[i], width: W.W + 40, height: 80, x: -20, y });
      f.alpha = alpha;
      f.scale.y = h;
      parent.addChild(f);
      return f;
    };
    L.fogFar = fog(L.far, 0, 158, 1, 0.85);
    L.mid = layer();
    sprite(S.ruins, L.mid);
    const rays = new PIXI.Graphics();
    for (const [a, w, alpha] of [[0, 26, 0.05], [44, 14, 0.04], [74, 34, 0.035]]) rays.poly([286 + a * 0.4, 60, 286 + a * 0.4 + w * 0.5, 60, 390 + a * 1.6 + w * 1.7, 268, 390 + a * 1.6, 268]).fill({ color: 0xb9a8ff, alpha });
    rays.blendMode = "add";
    sprite(S.floor, L.mid);
    L.rays = L.mid.addChild(rays);

    L.runeGlow = glow(L.mid, W.CX, 254, 130, 0x7a3cff, 0.4);
    L.runeGlow.squash = 0.2;
    L.runes = sprite(W.runes(), L.mid, { x: W.CX, y: 252, alpha: 0.5, ...add });
    L.runes.anchor.set(0.5);
    L.ring = sprite(W.runes(), L.mid, { x: W.CX, y: 252, visible: false, ...add });
    L.ring.anchor.set(0.5);

    L.lamps = [];
    L.flames = W.BRAZIERS.map(([x, y]) => {
      L.lamps.push(glow(L.mid, x, y - 14, 62, 0x7d3cff, 0.62), glow(L.mid, x, y + 42, 54, 0x6a35d8, 0.3));
      return sprite(PIXI.Texture.EMPTY, L.mid, { x: x - 13, y: y - 41 });
    });
    L.lamps[1].squash = L.lamps[3].squash = 0.3;
    L.candles = W.CANDLES.map(([x, y]) => {
      const h = 6 + ((x * 7) % 6), g = glow(L.mid, x, y - h - 1, 26, 0xff9a3a, 0.55);
      g.wick = sprite(PIXI.Texture.WHITE, L.mid, { x, y: y - h - 3, width: 1, height: 3, tint: 0xffd98a });
      return g;
    });

    L.actors = layer();
    L.actors.sortableChildren = true;
    L.aura = glow(L.actors, W.CX, 170, 104, 0x6d35e8, 0.34);
    const shadow = new PIXI.Graphics().ellipse(W.CX, 250, 52, 6).fill({ color: 0x000000, alpha: 0.5 });
    L.actors.addChild(shadow);
    L.hero = sprite(PIXI.Texture.EMPTY, L.actors, { ...HERO, zIndex: 2 });
    L.flashSprite = sprite(PIXI.Texture.EMPTY, L.actors, { ...HERO, zIndex: 3, alpha: 0, ...add });
    L.heroRunes = sprite(SW.wanderer.runes(), L.actors, { ...HERO, zIndex: 3, tint: 0xb06bff, ...add });
    L.eyes = SW.wanderer.eyes.map(([x, y]) => Object.assign(glow(L.actors, HERO.x + x, HERO.y + y, 11, 0x9a4dff, 0.6), { zIndex: 3 }));
    const [px, py] = SW.wanderer.palm;
    L.palmGlow = Object.assign(glow(L.actors, HERO.x + px, HERO.y + py - 6, 24, 0x8a45ff, 0.6), { zIndex: 3 });
    L.palm = sprite(PIXI.Texture.EMPTY, L.actors, { x: HERO.x + px - 6, y: HERO.y + py - 19, zIndex: 3 });
    L.spirit = L.actors.addChild(new PIXI.Container());
    L.spiritGlow = glow(L.spirit, 0, 0, 74, 0x8a45ff, 0.6);
    L.spiritBody = sprite(PIXI.Texture.EMPTY, L.spirit, { x: -44, y: -48 });
    L.pillar = sprite(pillarCanvas(), L.actors, { x: W.CX, y: 256, zIndex: 1, visible: false, ...add });
    L.pillar.anchor.set(0.5, 1);

    L.particles = layer();
    L.fogNear = fog(root, 1, 206, 0.9, 0.42);
    L.front = layer();
    sprite(S.front, L.front);
    L.vignette = sprite(W.vignette(), root);
    L.vignette.scale.set(2);
    await pause();
    await dress();
  }

  function pillarCanvas() {
    const p = new SW.paint.Painter(120, 240);
    for (let y = 0; y < 240; y++) for (let x = 0; x < 120; x++) {
      const u = Math.abs(x + 0.5 - 60) / 60, a = Math.max(0, 1 - u * 1.05) ** 1.6 * (0.15 + (y / 240) * 0.85);
      const s = Math.floor(a * 10 + SW.paint.bayer(x, y) * 0.9 + 0.3) / 10;
      if (s > 0) p.px(x, y, "#ffffff", s);
    }
    return p.canvas();
  }

  // Paints the animation frames for the equipped cloak and spirit
  async function dress() {
    const skin = SW.spirits[look.spirit], old = [...(L.heroTex || []), ...(L.spiritTex || []), ...(L.flameTex || []), ...(L.palmTex || [])];
    const hero = [], spirit = [], flame = [], palm = [];
    for (let i = 0; i < SW.wanderer.FRAMES; i++) { hero.push(tex(SW.wanderer.frame(i, SW.cloaks[look.cloak]))); if (i % 4 === 3) await pause(); }
    for (let i = 0; i < SW.spirit.FRAMES; i++) { spirit.push(tex(SW.spirit.frame(i, skin))); if (i % 4 === 3) await pause(); }
    for (let i = 0; i < 12; i++) {
      flame.push(tex(A().flame(i, 12, skin.ramp)));
      palm.push(tex(A().flame(i, 12, skin.ramp.slice(1), 13, 19)));
    }
    Object.assign(L, { heroTex: hero, spiritTex: spirit, flameTex: flame, palmTex: palm });
    const c = hexNum(skin.glow);
    for (const g of [L.spiritGlow, L.palmGlow, L.runeGlow, ...L.lamps]) g.tint = c;
    L.runes.tint = hexNum(skin.ramp[5]);
    frames();
    old.forEach((x) => x.destroy(true));
  }
  let dressing = Promise.resolve();
  function setLook(equip) {
    if (equip.cloak === look.cloak && equip.spirit === look.spirit) return;
    look = { ...equip };
    if (!app) return still();
    dressing = dressing.then(dress).then(() => { if (calm) app.render(); else burst(26, 0.8); });
  }

  function frames() {
    const at = (list, fps, off = 0) => list[Math.floor(t * fps + off) % list.length];
    L.hero.texture = at(L.heroTex, 5);
    L.flashSprite.texture = L.hero.texture;
    L.spiritBody.texture = at(L.spiritTex, 8);
    L.flames.forEach((f, i) => { f.texture = at(L.flameTex, 11, i * 5); });
    L.palm.texture = at(L.palmTex, 11);
  }

  function resize() {
    if (!app || !host.clientWidth) return;
    const dpr = window.devicePixelRatio || 1, w = host.clientWidth * dpr, h = host.clientHeight * dpr;
    view.scale = Math.max(1, Math.floor(h / 196), h / A().H, w / 700);
    view.w = Math.ceil(w / view.scale);
    view.h = Math.ceil(h / view.scale);
    app.renderer.resize(view.w, view.h);
    app.canvas.style.width = (view.w * view.scale) / dpr + "px";
    app.canvas.style.height = (view.h * view.scale) / dpr + "px";
    root.x = Math.round(view.w / 2 - A().CX);
    root.y = view.h - A().H;
    L.vignette.y = -root.y;
    app.render();
  }

  /* ---- particles ---- */
  function spark(x, y, vx, vy, life, color, size = 1, o = {}) {
    if (parts.length > 260) return;
    const s = sprite(PIXI.Texture.WHITE, L.particles, { x, y, width: size, height: size, tint: color, blendMode: "add" });
    parts.push({ s, x, y, vx, vy, life, max: life, sway: 0, pull: 0, drag: 0, g: 0, ...o });
  }
  const R = (a, b) => a + Math.random() * (b - a);
  const shade = () => { const r = SW.spirits[look.spirit].ramp; return hexNum(r[4 + ((Math.random() * 3) | 0)]); };

  function ambient(dt) {
    const chance = (perSecond) => Math.random() < perSecond * dt;
    if (chance(9)) { const a = R(0, TAU); spark(360 + Math.cos(a) * R(40, 110), 252 + Math.sin(a) * 10, 0, R(-16, -6), R(2.5, 5), shade(), Math.random() > 0.8 ? 2 : 1, { sway: R(3, 9) }); }
    if (chance(4)) spark(R(80, 640), R(60, 240), R(-4, 4), R(-3, 2), R(3, 6), 0x8f7fd0, 1, { sway: 5 });
    for (const [x, y] of A().BRAZIERS) if (chance(5)) spark(x + R(-7, 7), y - R(8, 24), R(-5, 5), R(-34, -16), R(0.8, 1.8), shade(), 1, { sway: 7 });
    if (chance(7)) spark(L.spirit.x + R(-12, 12), L.spirit.y + R(16, 42), R(-5, 5), R(6, 16), R(0.8, 1.8), shade(), Math.random() > 0.7 ? 2 : 1, { sway: 5 });
    if (chance(3)) spark(HERO.x + SW.wanderer.palm[0] + R(-4, 4), HERO.y + SW.wanderer.palm[1] - 8, R(-3, 3), R(-20, -9), R(0.8, 1.5), shade(), 1, { sway: 4 });
  }
  function burst(n, power = 1, gold = 0) {
    for (let i = 0; i < n; i++) {
      const a = R(0, TAU), v = R(40, 150) * power, c = Math.random() < gold ? [0xf6dd90, 0xdcae50, 0xfff7d6][(Math.random() * 3) | 0] : shade();
      spark(360 + Math.cos(a) * 10, 172 + Math.sin(a) * 26, Math.cos(a) * v, Math.sin(a) * v - 26, R(0.6, 1.5), c, Math.random() > 0.55 ? 2 : 1, { drag: 2.4, g: 46 });
    }
  }
  // Motes rise from the rune circle and spiral into the Wanderer
  function gather(n, gold) {
    for (let i = 0; i < n; i++) {
      const a = R(0, TAU), c = Math.random() < gold ? 0xf6dd90 : shade();
      spark(360 + Math.cos(a) * R(80, 150), 236 + Math.sin(a) * 26, -Math.sin(a) * 60, R(-70, -20), R(0.7, 1.3), c, Math.random() > 0.4 ? 2 : 1, { pull: R(5, 9) });
    }
  }

  function step(dt) {
    t += dt;
    const W = A(), wave = (speed, off = 0) => Math.sin(t * speed + off);
    pan += (pointer - pan) * Math.min(1, dt * 3);
    shake = Math.max(0, shake - dt * 2.2);
    const jolt = shake > 0 ? Math.round(Math.sin(t * 70) * 3 * shake) : 0;
    root.x = Math.round(view.w / 2 - W.CX) + jolt;
    L.back.x = pan * 1.5; L.far.x = pan * 0.2; L.mid.x = L.actors.x = L.particles.x = Math.round(-pan * 1.6); L.front.x = Math.round(-pan * 5);
    L.fogFar.tilePosition.x = t * 5;
    L.fogNear.tilePosition.x = -t * 9;

    const pulse = (g, alpha, size = 1) => { g.alpha = g.base.alpha * alpha; g.scale.set(g.base.size * size, g.base.size * size * (g.squash || 1)); };
    const flick = (i) => 0.86 + 0.1 * Math.sin(t * 9 + i * 4) + 0.08 * Math.sin(t * 23 + i * 7);
    L.lamps.forEach((g, i) => pulse(g, flick(i >> 1), 0.96 + flick(i) * 0.05));
    L.candles.forEach((g, i) => { pulse(g, flick(i + 3)); g.wick.height = 2 + Math.round(flick(i) * 1.3); });
    pulse(L.moon, 0.92 + 0.08 * wave(0.5));
    L.rays.alpha = 0.75 + 0.25 * wave(0.35);
    pulse(L.runeGlow, 0.75 + 0.3 * wave(1.1) + ring * 1.5);
    L.runes.alpha = 0.3 + 0.16 * wave(1.1) + pillar * 0.6;
    pulse(L.aura, 0.85 + 0.15 * wave(1.3) + heroFlash);
    L.heroRunes.alpha = 0.62 + 0.38 * wave(1.8);
    L.eyes.forEach((g) => pulse(g, 0.8 + 0.25 * wave(1.8) + heroFlash * 1.5, 1 + heroFlash));
    pulse(L.palmGlow, flick(9));

    // the spirit drifts, hops when tapped, and circles the Wanderer when a quest is done
    hop = Math.max(0, hop - dt * 1.6);
    let sx = SPIRIT.x + wave(0.7) * 5, sy = SPIRIT.y + wave(1.5) * 5 - Math.sin(hop * Math.PI) * 18, z = 4;
    if (orbit > 0) {
      orbit = Math.max(0, orbit - dt / 1.7);
      const k = 1 - orbit, a = TAU * (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2);
      sx = 360 + Math.cos(a) * (sx - 360);
      sy += Math.sin(a) * 22;
      z = Math.sin(a) < -0.02 ? 1 : 4;
      if (Math.random() < 0.8) spark(sx + R(-6, 6), sy + R(-10, 20), 0, R(-6, 6), R(0.5, 1), shade(), 2);
    }
    L.spirit.position.set(Math.round(sx), Math.round(sy));
    L.spirit.zIndex = z;
    pulse(L.spiritGlow, 0.85 + 0.2 * wave(2.2) + hop * 0.6);

    heroFlash = Math.max(0, heroFlash - dt * 1.4);
    L.flashSprite.alpha = heroFlash * 0.75;
    pillar = Math.max(0, pillar - dt * 0.75);
    L.pillar.visible = pillar > 0;
    L.pillar.alpha = Math.min(1, pillar * 1.4) * 0.6;
    L.pillar.scale.x = 0.35 + pillar * 0.9;
    L.pillar.tint = celebrateTint;
    ring = Math.max(0, ring - dt * 1.3);
    L.ring.visible = ring > 0;
    L.ring.alpha = ring;
    L.ring.scale.set(0.4 + (1 - ring) * 2.1);
    L.ring.tint = celebrateTint;

    if ((nextStar -= dt) < 0) { nextStar = R(7, 18); L.star.visible = true; L.star.position.set(R(250, 420), R(50, 80)); L.star.life = 0.7; }
    if (L.star.visible) {
      L.star.x += 190 * dt; L.star.y += 85 * dt; L.star.life -= dt;
      L.star.alpha = L.star.life;
      L.star.visible = L.star.life > 0;
    }

    ambient(dt);
    parts = parts.filter((p) => {
      p.life -= dt;
      if (p.life <= 0) { p.s.destroy(); return false; }
      if (p.pull) { p.vx += (360 - p.x) * p.pull * dt; p.vy += (166 - p.y) * p.pull * dt; }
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

  function celebrate({ levelUp, allClear }) {
    if (!app || calm) return;
    const big = levelUp || allClear;
    celebrateTint = big ? 0xf6c866 : hexNum(SW.spirits[look.spirit].glow);
    orbit = orbit || 1;
    ring = 1;
    pillar = levelUp ? 1.6 : allClear ? 1.2 : 0.7;
    gather(big ? 70 : 34, big ? 0.6 : 0.15);
    setTimeout(() => { heroFlash = 1; shake = levelUp ? 1 : 0; burst(big ? 90 : 34, big ? 1.3 : 0.9, big ? 0.7 : 0.2); }, 620);
  }

  // Plain canvas picture for browsers without WebGL
  function still() {
    const W = A(), c = host.querySelector("canvas") || document.createElement("canvas"), skin = SW.spirits[look.spirit];
    c.width = 480;
    c.height = 230;
    c.className = "still";
    const g = c.getContext("2d");
    g.translate(-120, -50);
    for (const k of ["sky", "far", "ruins", "floor"]) g.drawImage(W[k](), 0, 0);
    for (const [x, y] of W.BRAZIERS) g.drawImage(W.flame(2, 12, skin.ramp), x - 13, y - 41);
    g.drawImage(SW.wanderer.frame(0, SW.cloaks[look.cloak]), HERO.x, HERO.y);
    g.drawImage(SW.spirit.frame(0, skin), SPIRIT.x - 44, SPIRIT.y - 48);
    g.drawImage(W.front(), 0, 0);
    host.prepend(c);
  }

  return { init, setLook, setCalm, celebrate };
})();
