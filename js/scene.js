/* The living town at the top of the page: the owner's paintings, with every repair, person and flame laid over them.
   A small canvas (up to 480 x 270) enlarged by whole pixels, so nothing is ever blurred. */
SW.scene = (() => {
  const T = SW.town, W = 480, H = 270, GROUND = 214, IMPACT = 0.75; // seconds until a quest's spark reaches the fire
  const FIRE = [232, 206], HERO = 190, PUFF = [176, 164];
  // Where a repair bursts into view, and where each person stands
  const SPOT = { hearth: FIRE, lanterns: [118, 172], market: [148, 196], lights: [190, 160], forge: [307, 208], houses: [392, 180] };
  const FOLK = { tam: [254, GROUND], silas: [146, 209], keeper: [346, GROUND], garrick: [324, GROUND], mira: [178, GROUND] };
  const LAYERS = ["lanterns", "market", "lights", "forge", "houses"], LAMPS = [[118, 171], [318, 173]];
  const R = (a, b) => a + Math.random() * (b - a), pick = (l) => l[(Math.random() * l.length) | 0];
  const EMBER = ["#ffe9b0", "#ffb65c", "#f0913c"], MAGIC = ["#ffffff", "#c3b2f5", "#8f78d8"];

  let host, c, g, ready = false, calm = false, visible = true, onPuff = () => {};
  let look = { level: 1, cloak: "violet", spirit: "violet", taken: [] }, face = "";
  let view = { w: W, h: H, k: 1, x: 0, y: 0 }, t = 0, last = 0, frame = 0, parts = [], joy = 0, flare = 0, fade = 0, before = null, town = null;
  const has = (id) => look.taken.includes(id);

  async function init(el, isCalm, puffTapped) {
    host = el; calm = isCalm; onPuff = puffTapped;
    c = document.createElement("canvas");
    c.setAttribute("aria-hidden", "true");
    g = c.getContext("2d");
    await T.load();
    ready = true;
    host.prepend(c);
    town = paint();
    new ResizeObserver(resize).observe(host);
    resize();
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(host);
    c.addEventListener("click", (e) => {
      const b = c.getBoundingClientRect(), s = view.w / b.width, [x, y] = puffAt();
      if (Math.hypot((e.clientX - b.left) * s + view.x - x, (e.clientY - b.top) * s + view.y - y) < 26) { if (!calm) joy = 1.2; onPuff(); }
    });
    run();
  }

  // The still part of the town: the ground, the sky and everything already rebuilt
  function paint() {
    const p = document.createElement("canvas"), q = p.getContext("2d");
    p.width = W; p.height = H;
    if (!has("hearth")) { q.drawImage(T.img.cold, 0, 0); stones(q); return p; }
    q.drawImage(T.img.warm, 0, 0);
    for (const k of LAYERS) if (has(k)) q.drawImage(T.img[k], 0, 0);
    if (has("lights")) { cord(q, 114, 158, 262, 150, 7); cord(q, 296, 153, 333, 160, 5); }
    return p;
  }
  function stones(q) { // the cold fire: black ash inside a ring of cracked stones
    q.fillStyle = "#0b0a12"; q.fillRect(220, 211, 25, 4); q.fillRect(224, 209, 16, 2); q.fillRect(228, 207, 7, 2);
    [[216, 210, 6, 5], [222, 213, 5, 4], [229, 214, 6, 3], [237, 213, 5, 4], [242, 210, 6, 5]].forEach(([x, y, w, h], i) => {
      q.fillStyle = "#10152a"; q.fillRect(x - 1, y - 1, w + 2, h + 2);
      q.fillStyle = i % 2 ? "#2f3b5c" : "#39466a"; q.fillRect(x, y, w, h);
      q.fillStyle = "#53628a"; q.fillRect(x, y, w - 1, 1);
      q.fillStyle = "#151b31"; q.fillRect(x + 2 + (i % 2), y + 1, 1, h - 2);
    });
  }
  const sag = (x0, y0, x1, y1, d, k) => [Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k + d * 4 * k * (1 - k))];
  function cord(q, ...a) {
    q.fillStyle = "#4a2420";
    for (let i = 0, n = a[2] - a[0]; i <= n; i++) q.fillRect(...sag(...a, i / n), 1, 1);
  }

  // What the town should show now: { level, cloak, spirit, taken }
  function set(state) {
    const old = look, same = old.level === state.level && old.cloak === state.cloak && old.spirit === state.spirit, built = state.taken.join() !== old.taken.join();
    look = { ...state, taken: [...state.taken] };
    if (!ready || (same && !built)) return;
    if (built) { before = town; town = paint(); fade = calm ? 0 : 1; }
    resize(); // Puff may have grown
  }

  function resize() {
    if (!ready || !host.clientWidth) return;
    const dpr = window.devicePixelRatio || 1, w = host.clientWidth * dpr, h = host.clientHeight * dpr;
    const k = Math.max(1, Math.ceil(w / W), Math.ceil(h / H)), vw = Math.ceil(w / k), vh = Math.ceil(h / k);
    // keep the square in the middle and a strip of road under everyone's feet
    view = { k, w: vw, h: vh, x: Math.max(0, Math.min(W - vw, Math.round(222 - vw / 2))), y: Math.max(0, Math.min(H - vh, GROUND + 34 - vh)) };
    c.width = vw; c.height = vh;
    c.style.width = (vw * k) / dpr + "px"; c.style.height = (vh * k) / dpr + "px";
    const [x, y] = toHost(PUFF[0] + 2, PUFF[1] - (look.level >= 12 ? 24 : 13));
    host.style.setProperty("--puff-x", x + "px");
    host.style.setProperty("--puff-y", host.clientHeight - y + "px");
    draw();
  }
  const toHost = (x, y) => { const s = view.k / (window.devicePixelRatio || 1); return [(x - view.x) * s, (y - view.y) * s]; };
  const puffAt = () => [PUFF[0], PUFF[1] + (calm ? 0 : Math.round(Math.sin(t * 1.9) * 2.5)) - Math.round(Math.sin(Math.min(1, joy) * Math.PI) * 9)];

  /* ---- drawing ---- */
  function glow(x, y, r, color, a) {
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, color); q.addColorStop(1, "transparent");
    g.globalCompositeOperation = "lighter"; g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  }
  const flick = (i) => 0.86 + 0.09 * Math.sin(t * 8 + i * 4) + 0.05 * Math.sin(t * 19 + i * 7);
  const stand = (pic, x, y) => g.drawImage(pic, Math.round(x - pic.width / 2), y - pic.height);

  function fire() {
    const f = T.img.fire, top = 160, tall = 54; // the painted flame, each row leaning a little on its own
    for (let y = 0; y < tall; y++) {
      const high = 1 - y / tall, dx = calm ? 0 : Math.round(Math.sin(t * 7 + y * 0.32) * high * 2.4 + Math.sin(t * 11 + y * 0.7) * high);
      g.drawImage(f, 200, top + y, 60, 1, 200 + dx, top + y, 60, 1);
    }
  }

  function draw() {
    if (!ready) return;
    g.setTransform(1, 0, 0, 1, -view.x, -view.y);
    g.imageSmoothingEnabled = false;
    g.drawImage(town, 0, 0);
    if (fade > 0 && before) { g.globalAlpha = fade; g.drawImage(before, 0, 0); g.globalAlpha = 1; }

    g.fillStyle = has("hearth") ? "#7d5268" : "#4a6189"; // mist crossing the square
    for (let i = 0; i < 7; i++) { const w = 70 + i * 17; g.globalAlpha = 0.05 + (i % 3) * 0.02; g.fillRect(Math.round(((i * 97 + t * (4 + i)) % (W + w)) - w), 182 + i * 4, w, 2 + (i % 2)); }
    g.globalAlpha = 1;

    if (has("lanterns")) LAMPS.forEach(([x, y], i) => glow(x, y, 26, "#ff9a3c", 0.42 * flick(i)));
    if (has("lights")) {
      for (const [n, ...a] of [[9, 114, 158, 262, 150, 7], [3, 296, 153, 333, 160, 5]]) for (let i = 1; i <= n; i++) {
        const [x, y] = sag(...a, i / (n + 1));
        g.fillStyle = "#ffcf6b"; g.fillRect(x - 1, y, 3, 3); glow(x, y + 1, 9, "#ffb65c", 0.36 + 0.09 * Math.sin(t * 1.6 + i * 2));
      }
      glow(279, 160, 22, "#ff9a3c", 0.25 * flick(5));
    }
    if (has("forge")) glow(306, 207, 20, "#ff7a2c", 0.5 * flick(8));

    for (const who of ["mira", "garrick", "keeper"]) if (has(who)) stand(T.img[who], ...FOLK[who]);
    if (has("silas")) {
      if (!has("market")) stand(T.img.silas, FOLK.silas[0], GROUND);
      else { const [x, y] = FOLK.silas; g.drawImage(T.img.silas, 0, 0, 8, 17, x - 4, y - 21, 8, 17); } // behind his counter
    }
    if (has("tam")) stand(T.img.tam, ...FOLK.tam);

    if (has("hearth")) {
      glow(FIRE[0], FIRE[1] - 6, 74 + flare * 40, "#ff8a3c", (0.3 + flare * 0.35) * flick(1));
      fire();
    } else {
      const a = 0.55 + 0.45 * Math.max(0, Math.sin(t * 1.3)) * flick(2) + flare;
      glow(FIRE[0], 210, 9 + flare * 26, "#ff7a2c", Math.min(1, 0.5 * a));
      g.fillStyle = a > 0.8 ? "#ffb65c" : "#d9662c"; g.fillRect(FIRE[0], 209, 2, 2); // one tiny ember
    }

    // the Wanderer: only his shoulders move as he breathes, so his feet stay planted
    const hero = T.hero(look.level, look.cloak), breath = !calm && Math.sin(t * 2.2) > 0.2 ? 1 : 0, cut = 20, y = GROUND - hero.height;
    g.drawImage(hero, 0, cut, hero.width, hero.height - cut, HERO, y + cut, hero.width, hero.height - cut);
    g.drawImage(hero, 0, 0, hero.width, cut, HERO, y + breath, hero.width, cut);

    const [px, py] = puffAt(), winged = look.level >= 12, wing = calm ? "" : ["up", "", "down", ""][Math.floor(t * 4) % 4];
    const pic = T.puff(look.level, look.spirit, winged ? wing : joy > 0 ? "happy" : face);
    g.drawImage(pic, Math.round(px - pic.width / 2), Math.round(py - (winged ? pic.height / 2 : 9)));

    for (const p of parts) { g.globalAlpha = Math.min(1, (p.life / p.max) * 2); g.fillStyle = p.color; g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size); }
    g.globalAlpha = 1;
  }

  /* ---- movement ---- */
  const bit = (x, y, vx, vy, life, color, size = 1, down = 0) => { if (parts.length < 220) parts.push({ x, y, vx, vy, life, max: life, color, size, down }); };
  function burst([x, y], n, colors) {
    if (!calm) for (let i = 0; i < n; i++) { const a = R(0, 6.28), v = R(12, 62); bit(x, y, Math.cos(a) * v, Math.sin(a) * v - 18, R(0.5, 1.5), pick(colors), pick([1, 1, 2]), 22); }
  }
  function step(dt) {
    t += dt;
    joy = Math.max(0, joy - dt); flare = Math.max(0, flare - dt * 0.8); fade = Math.max(0, fade - dt / 1.4);
    const now = (perSecond) => Math.random() < perSecond * dt;
    if (has("hearth") && now(5 + flare * 30)) bit(FIRE[0] + R(-7, 7), FIRE[1] - R(8, 24), R(-5, 5), R(-24, -10), R(1, 2.6), pick(EMBER));
    if (has("forge") && now(3)) bit(306 + R(-2, 2), 202, R(-1, 4), R(-11, -6), R(2, 4), "#7a6b80", 2);
    if (has("houses")) for (const [x, y] of [[86, 107], [423, 78]]) if (now(2)) bit(x + R(-2, 2), y, R(0, 4), R(-9, -5), R(3, 5), "#7f6a86", 2);
    if (now(0.9)) bit(R(view.x, view.x + view.w), R(130, 205), R(-5, 5), R(-3, 1), R(3, 6), has("hearth") ? "#c98a6a" : "#7f95bd");
    parts = parts.filter((p) => { p.life -= dt; p.vy += p.down * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.life > 0; });
  }
  function tick(now) {
    if (calm || !visible) { frame = 0; return; }
    frame = requestAnimationFrame(tick);
    if (now - last < 32) return; // 30 pictures a second is plenty for pixel art
    step(Math.min(0.06, (now - last) / 1000));
    last = now;
    draw();
  }
  function run() {
    if (!ready) return;
    if (calm) { parts = []; fade = joy = flare = 0; draw(); }
    else if (visible && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }

  return {
    init, set, IMPACT,
    setCalm(on) { calm = on; run(); },
    setFace(f) { if (face !== f) { face = f; if (calm) draw(); } },
    // A quest is done: its spark lands in the fire and Puff jumps for joy
    celebrate({ levelUp, allClear }) {
      if (!calm) setTimeout(() => { flare = 1; joy = 2.4; burst(FIRE, levelUp || allClear ? 70 : 30, [...EMBER, ...MAGIC]); }, IMPACT * 1000);
    },
    rebuilt(id) { if (!calm) { joy = 2.4; flare = 0.6; burst(SPOT[id], 60, EMBER); } },
    // Where the fire is on the page, or null when the town is scrolled away
    heart() {
      const b = host?.getBoundingClientRect();
      if (!ready || b.bottom < 60 || b.top > innerHeight) return null;
      const [x, y] = toHost(...FIRE);
      return [b.left + x, b.top + y];
    },
  };
})();
