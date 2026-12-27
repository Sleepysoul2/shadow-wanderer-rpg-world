/* Pixel effects drawn over the whole page: breaking seals, flying energy, coins and drifting embers.
   A small canvas stretched to the window, so its pixels match the rest of the art. */
SW.fx = (() => {
  const S = 3, R = (a, b) => a + Math.random() * (b - a), pick = (l) => l[(Math.random() * l.length) | 0];
  const VIOLET = ["#eedcff", "#bd8cff", "#8b4cec", "#5a25b8"], GOLD = ["#fff7d6", "#f6dd90", "#dcae50", "#b07b2b"], STONE = ["#83819f", "#5f5d7e", "#454363", "#312f4e"];
  let c, g, parts = [], calm = false, last = 0, running = false;

  function start(isCalm) {
    c = document.createElement("canvas");
    c.className = "fx";
    c.setAttribute("aria-hidden", "true");
    g = c.getContext("2d");
    document.body.append(c);
    const fit = () => { c.width = Math.ceil(innerWidth / S); c.height = Math.ceil(innerHeight / S); };
    addEventListener("resize", fit);
    document.addEventListener("visibilitychange", kick);
    fit();
    setCalm(isCalm);
  }
  function setCalm(on) { calm = on; if (on) parts = []; kick(); }
  function kick() {
    if (running || document.hidden || (calm && !parts.length)) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(tick);
  }
  const add = (x, y, o) => parts.length < 420 && parts.push({ x: x / S, y: y / S, vx: 0, vy: 0, g: 0, drag: 0, life: 1, size: 1, color: "#fff", delay: 0, glow: true, ...o, max: o.life || 1 });

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!calm && Math.random() < dt * 5) add(R(0, innerWidth), innerHeight + 4, { vx: R(-3, 3), vy: R(-16, -6), life: R(6, 13), color: pick([...VIOLET, "#dcae50"]), sway: R(2, 6), alpha: 0.55 });
    g.clearRect(0, 0, c.width, c.height);
    parts = parts.filter((p) => {
      if ((p.delay -= dt) > 0) return true;
      p.life -= dt;
      if (p.life <= 0) { p.end?.(); return false; }
      const k = 1 - p.life / p.max;
      if (p.to) { // fly along a curve to a target
        const e = k * k * (3 - 2 * k), m = 1 - e;
        p.from ||= [p.x, p.y];
        p.x = m * m * p.from[0] + 2 * m * e * p.via[0] + e * e * p.to[0];
        p.y = m * m * p.from[1] + 2 * m * e * p.via[1] + e * e * p.to[1];
      } else {
        const d = Math.max(0, 1 - p.drag * dt);
        p.vx *= d;
        p.vy = p.vy * d + p.g * dt;
        p.x += (p.vx + (p.sway ? Math.sin(now / 700 + p.max * 9) * p.sway : 0)) * dt;
        p.y += p.vy * dt;
      }
      const x = Math.round(p.x), y = Math.round(p.y), a = Math.min(1, (p.life / p.max) * (p.to ? 8 : 2.5)) * (p.alpha || 1);
      g.globalAlpha = a;
      if (p.coin) { // spinning coin
        const w = [5, 4, 2, 1, 2, 4][Math.floor(now / 60 + p.max * 20) % 6], l = Math.round(x - w / 2);
        g.fillStyle = "#784817"; g.fillRect(l, y - 2, w, 6);
        g.fillStyle = "#f6dd90"; g.fillRect(l, y - 2, w, 5);
        if (w > 2) { g.fillStyle = "#dcae50"; g.fillRect(l + 1, y - 1, w - 2, 3); }
        return true;
      }
      g.fillStyle = p.color;
      g.fillRect(x, y, p.size, p.size);
      if (p.glow) { g.globalAlpha = a * 0.28; g.fillRect(x - 1, y, p.size + 2, p.size); g.fillRect(x, y - 1, p.size, p.size + 2); }
      return true;
    });
    g.globalAlpha = 1;
    running = !document.hidden && (!calm || parts.length > 0);
    if (running) requestAnimationFrame(tick);
  }

  // A stone seal cracking apart
  function shatter(x, y) {
    if (calm) return;
    for (let i = 0; i < 46; i++) {
      const a = R(0, 6.28), v = R(20, 110), stone = i < 20;
      add(x + Math.cos(a) * 12, y + Math.sin(a) * 12, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g: stone ? 260 : 60, drag: 1.6, life: R(0.4, 1.1), color: pick(stone ? STONE : VIOLET), size: pick(stone ? [2, 3, 4] : [1, 2]), glow: !stone });
    }
  }
  // Motes streaming from one place to another. kind: "energy" or "coin"
  function stream([x, y], to, seconds, kind, n) {
    if (calm || !to) return;
    const dx = to[0] - x, dy = to[1] - y, len = Math.hypot(dx, dy) || 1;
    for (let i = 0; i < n; i++) {
      const life = seconds * R(0.75, 1), bend = R(-0.45, 0.45) * len;
      add(x + R(-14, 14), y + R(-14, 14), { to: [(to[0] + R(-9, 9)) / S, (to[1] + R(-9, 9)) / S], via: [(x + dx / 2 - (dy / len) * bend) / S, (y + dy / 2 + (dx / len) * bend) / S], life, delay: kind === "coin" ? i * 0.05 : R(0, seconds * 0.25), color: pick(VIOLET), size: pick([1, 2, 2, 3]), coin: kind === "coin" });
    }
  }
  function fountain(x, y, coins = 26) {
    if (calm) return;
    for (let i = 0; i < coins + 40; i++) {
      const coin = i < coins;
      add(x, y, { vx: R(-60, 60), vy: R(-170, -70), g: 210, life: R(1, 2), color: pick(GOLD), size: pick([1, 2]), coin, delay: R(0, 0.35) });
    }
  }
  return { start, setCalm, shatter, stream, fountain };
})();
