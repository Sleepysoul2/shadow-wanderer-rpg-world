/* Pixel painter: turns smooth outlines into shaded, dithered pixel art.
   Everything is drawn into a plain pixel buffer, so no image files are needed
   and the site also works when index.html is opened straight from disk. */
window.SW = window.SW || {};

SW.paint = (() => {
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
  const rgbCache = new Map();
  const rgb = (hex) => {
    let c = rgbCache.get(hex);
    if (!c) {
      const n = parseInt(hex.slice(1), 16);
      rgbCache.set(hex, (c = [n >> 16, (n >> 8) & 255, n & 255]));
    }
    return c;
  };
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hash = (x, y) => {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  // wrapX makes the noise tile horizontally, for scrolling fog
  function noise(x, y, wrapX = 0) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const w = (i) => (wrapX ? ((i % wrapX) + wrapX) % wrapX : i);
    const a = hash(w(xi), yi), b = hash(w(xi + 1), yi), c = hash(w(xi), yi + 1), d = hash(w(xi + 1), yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, octaves = 4, wrapX = 0) {
    let sum = 0, amp = 0.5, f = 1;
    for (let i = 0; i < octaves; i++) {
      sum += amp * noise(x * f, y * f + i * 17, wrapX * f);
      amp *= 0.5;
      f *= 2;
    }
    return sum / (1 - Math.pow(0.5, octaves));
  }

  // Smooth closed or open curve through points. A third value of 1 marks a sharp corner.
  function curve(pts, closed) {
    const n = pts.length, out = [];
    const at = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      const k1 = p1[2] ? 0 : 0.5, k2 = p2[2] ? 0 : 0.5;
      const straight = p1[2] && p2[2];
      const steps = straight ? 1 : Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 3));
      for (let s = 0; s < steps; s++) {
        const t = s / steps, t2 = t * t, t3 = t2 * t;
        const h1 = 2 * t3 - 3 * t2 + 1, h2 = t3 - 2 * t2 + t, h3 = 3 * t2 - 2 * t3, h4 = t3 - t2;
        const c = (j) => h1 * p1[j] + h2 * k1 * (p2[j] - p0[j]) + h3 * p2[j] + h4 * k2 * (p3[j] - p1[j]);
        out.push([c(0), c(1)]);
      }
    }
    if (!closed) out.push(pts[n - 1]);
    return out;
  }

  class Painter {
    constructor(w, h) {
      this.w = w;
      this.h = h;
      this.data = new Uint8ClampedArray(w * h * 4);
      this.warp = null; // (x, y) => [x, y], used for animation frames
    }
    px(x, y, hex, alpha = 1) {
      x |= 0;
      y |= 0;
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      const c = rgb(hex), i = (y * this.w + x) * 4, d = this.data;
      const a0 = d[i + 3] / 255, a = alpha + a0 * (1 - alpha);
      if (!a) return;
      for (let k = 0; k < 3; k++) d[i + k] = (c[k] * alpha + d[i + k] * a0 * (1 - alpha)) / a;
      d[i + 3] = a * 255;
    }
    solid(x, y) {
      return x >= 0 && y >= 0 && x < this.w && y < this.h && this.data[(y * this.w + x) * 4 + 3] > 0;
    }
    ramp(x, y, ramp, v, dither = 1) {
      const n = ramp.length;
      this.px(x, y, ramp[clamp(Math.floor(v * n + bayer(x, y) * dither), 0, n - 1)]);
    }
    toWorld(pts, closed) {
      const c = curve(pts, closed);
      return this.warp ? c.map(([x, y]) => this.warp(x, y)) : c;
    }

    /* Filled, lit shape.
       ramp: colors dark to light   base: middle brightness   gain: strength of the light
       bevel: how round it looks    grad: [top, bottom] brightness offsets
       folds: [[points], width, strength] creases (negative = dark)   inside: only over existing pixels */
    shape(pts, o) {
      const poly = this.toWorld(pts, true);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const [x, y] of poly) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      x0 = Math.floor(x0) - 1; y0 = Math.floor(y0) - 1;
      const w = Math.ceil(x1) - x0 + 2, h = Math.ceil(y1) - y0 + 2;
      const dist = new Float32Array(w * h);
      for (let y = 0; y < h; y++) {
        const cy = y + y0 + 0.5, xs = [];
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
          const a = poly[i], b = poly[j];
          if (a[1] > cy !== b[1] > cy) xs.push(a[0] + ((cy - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          for (let x = Math.max(0, Math.ceil(xs[k] - x0 - 0.5)); x + 0.5 + x0 < xs[k + 1]; x++) dist[y * w + x] = 99;
        }
      }
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (dist[i]) dist[i] = Math.min(dist[i], dist[i - 1] + 1, dist[i - w] + 1, dist[i - w - 1] + 1.4, dist[i - w + 1] + 1.4);
      }
      for (let y = h - 2; y > 0; y--) for (let x = w - 2; x > 0; x--) {
        const i = y * w + x;
        if (dist[i]) dist[i] = Math.min(dist[i], dist[i + 1] + 1, dist[i + w] + 1, dist[i + w + 1] + 1.4, dist[i + w - 1] + 1.4);
      }
      const { ramp, base = 0.45, gain = 0.45, bevel = 6, grad = [0, 0], folds = [], dither = 0.55, grain = 0, edge = 0.18, shade } = o;
      const [lx, ly] = o.light || [-0.55, -0.83];
      const creases = folds.map(([p, fw, fs]) => [this.toWorld(p, false), fw, fs]);
      const height = (i) => {
        const t = Math.min(1, dist[i] / bevel);
        return Math.sqrt(t * (2 - t)) * bevel;
      };
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = y * w + x, d = dist[i];
        if (!d) continue;
        const wx = x + x0, wy = y + y0;
        if (o.inside && !this.solid(wx, wy)) continue;
        let v;
        if (shade) v = shade(wx, wy, d);
        else {
          const nx = (height(i - 1) - height(i + 1)) / 2, ny = (height(i - w) - height(i + w)) / 2;
          v = base + (gain * (nx * lx + ny * ly)) / Math.sqrt(1 + nx * nx + ny * ny);
          v += grad[0] + ((grad[1] - grad[0]) * y) / h;
          if (d < 1.5) v -= edge;
          for (const [p, fw, fs] of creases) {
            let m = 1e9;
            for (let k = 1; k < p.length; k++) {
              const ax = p[k - 1][0], ay = p[k - 1][1], bx = p[k][0] - ax, by = p[k][1] - ay;
              const t = clamp(((wx - ax) * bx + (wy - ay) * by) / (bx * bx + by * by || 1));
              m = Math.min(m, Math.hypot(wx - ax - bx * t, wy - ay - by * t));
            }
            if (m < fw) v += fs * (1 - m / fw);
          }
          if (grain) v += (hash(wx, wy) - 0.5) * grain;
        }
        this.ramp(wx, wy, ramp, v, dither);
      }
      return this;
    }
    line(pts, hex, o = {}) {
      const p = this.toWorld(pts, false);
      for (let i = 1; i < p.length; i++) {
        const [ax, ay] = p[i - 1], [bx, by] = p[i];
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
        for (let k = 0; k <= n; k++) {
          const x = Math.floor(ax + ((bx - ax) * k) / n), y = Math.floor(ay + ((by - ay) * k) / n);
          for (let q = 0; q < (o.width || 1); q++) if (!o.inside || this.solid(x + q, y)) this.px(x + q, y, hex, o.alpha ?? 1);
        }
      }
      return this;
    }
    dot(x, y, hex, alpha) {
      if (this.warp) [x, y] = this.warp(x, y);
      this.px(Math.floor(x), Math.floor(y), hex, alpha);
      return this;
    }
    outline(hex) {
      const src = this.data.slice(), on = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && src[(y * this.w + x) * 4 + 3] > 0;
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) this.px(x, y, hex);
      }
      return this;
    }
    // Light catching the silhouette from direction (dx, dy)
    rim(dx, dy, hex, alpha, until = this.h) {
      const src = this.data.slice(), on = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && src[(y * this.w + x) * 4 + 3] > 0;
      for (let y = 0; y < until; y++) for (let x = 0; x < this.w; x++) {
        if (!on(x, y)) continue;
        const a = !on(x + dx, y + dy) ? alpha : !on(x + 2 * dx, y + 2 * dy) ? alpha * 0.4 : 0;
        if (a) this.px(x, y, hex, a * (1 - (0.6 * y) / until));
      }
      return this;
    }
    canvas() {
      const c = document.createElement("canvas");
      c.width = this.w;
      c.height = this.h;
      c.getContext("2d").putImageData(new ImageData(this.data, this.w, this.h), 0, 0);
      return c;
    }
  }

  return { Painter, rng, hash, noise, fbm, clamp, bayer, rgb };
})();

SW.ramps = {
  steel: ["#0a0913", "#15162a", "#262a43", "#40476a", "#687196", "#9ba6c6", "#d8e1f3"],
  gold: ["#1d1009", "#432510", "#784817", "#b07b2b", "#dcae50", "#f6dd90", "#fff7d6"],
  mail: ["#08070f", "#11111d", "#1d1e30", "#2e3148", "#474c68"],
  leather: ["#0d0709", "#1f1214", "#38201f", "#55332b", "#7a4c3b"],
  shadowCloth: ["#06040c", "#0d0a17", "#171226", "#241c39", "#352a52"],
  stone: ["#06060c", "#0d0d18", "#161726", "#222437", "#32364b", "#484d64", "#656b84"],
};
// Cloak dyes sold in the Bazaar
SW.cloaks = {
  violet: ["#08040f", "#130a22", "#21113a", "#341b57", "#4d2a7c", "#7044a8"],
  crimson: ["#0d0306", "#21060e", "#3d0b18", "#5f1224", "#8a2033", "#bb3f49"],
  midnight: ["#03060f", "#081022", "#0e1d3b", "#163058", "#24497d", "#3f6fa8"],
  ashen: ["#08080c", "#14151b", "#24262e", "#3a3d48", "#595d6b", "#858a99"],
};
SW.spirits = {
  violet: { ramp: ["#0c0420", "#1b0a42", "#34137a", "#5a25b8", "#8b4cec", "#bd8cff", "#eedcff"], glow: "#8a45ff", eye: "#ffffff" },
  azure: { ramp: ["#03102a", "#07204a", "#0d3f80", "#1a6cbc", "#3ba3ea", "#8ad6ff", "#e2f8ff"], glow: "#2f8dff", eye: "#ffffff" },
  gilded: { ramp: ["#1f0f04", "#432208", "#7d4510", "#bd7a1f", "#eab044", "#ffdd88", "#fff7db"], glow: "#e09a2c", eye: "#ffffff" },
  verdant: { ramp: ["#04160f", "#08301f", "#0f5a38", "#1f8f56", "#48c67d", "#97efb0", "#e8ffe9"], glow: "#2fbf72", eye: "#ffffff" },
};
