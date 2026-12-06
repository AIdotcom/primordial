/* primordial · particle-life physics. Plain script: works in the browser (window.Primordial) and in Node (module.exports). */
(function (root) {
  "use strict";

  function rng(seed) { // mulberry32: small, fast, reproducible
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Attraction matrix presets. m[i][j] = how much species i is pulled towards species j (-1 … 1).
  const PRESETS = {
    random(k, r) { return grid(k, () => r() * 2 - 1); },
    symmetric(k, r) { const m = grid(k, () => 0); for (let i = 0; i < k; i++) for (let j = i; j < k; j++) m[i][j] = m[j][i] = r() * 2 - 1; return m; },
    chains(k) { return grid(k, (i, j) => (i === j ? 1 : j === (i + 1) % k ? 0.3 : -0.1)); },
    predators(k) { return grid(k, (i, j) => (i === j ? 0.6 : j === (i + 1) % k ? 0.9 : j === (i + k - 1) % k ? -0.9 : 0)); },
    cells(k, r) { return grid(k, (i, j) => (i === j ? 0.8 + r() * 0.2 : (i + j) % 2 ? 0.4 * r() : -0.6 * r())); },
  };
  function grid(k, f) { return Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => f(i, j))); }

  // Force profile: hard repulsion inside beta (no overlap), then a tent of attraction/repulsion scaled by a.
  function force(rn, a, beta) {
    if (rn < beta) return rn / beta - 1;
    if (rn < 1) return a * (1 - Math.abs(2 * rn - 1 - beta) / (1 - beta));
    return 0;
  }

  function create({ n = 1600, k = 6, seed = 1, preset = "random", width = 1, height = 1 } = {}) {
    const r = rng(seed);
    const w = {
      n, k, seed, width, height,
      x: new Float32Array(n), y: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n),
      s: new Uint8Array(n),
      matrix: (PRESETS[preset] || PRESETS.random)(k, r),
      rmax: 0.08, beta: 0.3, friction: 0.04, forceScale: 6, dt: 0.016,
    };
    for (let i = 0; i < n; i++) { w.x[i] = r() * width; w.y[i] = r() * height; w.s[i] = i % k; }
    return w;
  }

  // Wrap-around distance on a torus.
  function wrap(d, size) { return d > size / 2 ? d - size : d < -size / 2 ? d + size : d; }

  function step(w, pointer) {
    const { n, x, y, vx, vy, s, matrix, rmax, beta, width, height } = w;
    const cell = rmax, cols = Math.max(1, Math.floor(width / cell)), rows = Math.max(1, Math.floor(height / cell));
    const head = new Int32Array(cols * rows).fill(-1), next = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const c = (Math.min(cols - 1, (x[i] / width * cols) | 0)) + cols * Math.min(rows - 1, (y[i] / height * rows) | 0);
      next[i] = head[c]; head[c] = i;
    }
    const damp = Math.pow(0.5, w.dt / w.friction) ;
    for (let i = 0; i < n; i++) {
      let fx = 0, fy = 0;
      const ci = Math.min(cols - 1, (x[i] / width * cols) | 0), ri = Math.min(rows - 1, (y[i] / height * rows) | 0), row = matrix[s[i]];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const c = ((ci + dx + cols) % cols) + cols * ((ri + dy + rows) % rows);
        for (let j = head[c]; j !== -1; j = next[j]) {
          if (j === i) continue;
          const ddx = wrap(x[j] - x[i], width), ddy = wrap(y[j] - y[i], height), d = Math.hypot(ddx, ddy);
          if (d > 0 && d < rmax) { const f = force(d / rmax, row[s[j]], beta); fx += ddx / d * f; fy += ddy / d * f; }
        }
      }
      if (pointer && pointer.active) { // stir: push particles away from the pointer
        const ddx = wrap(x[i] - pointer.x, width), ddy = wrap(y[i] - pointer.y, height), d = Math.hypot(ddx, ddy);
        if (d < 0.12 && d > 0) { const f = (1 - d / 0.12) * 3 * pointer.sign; fx += ddx / d * f; fy += ddy / d * f; }
      }
      vx[i] = vx[i] * damp + fx * rmax * w.forceScale * w.dt;
      vy[i] = vy[i] * damp + fy * rmax * w.forceScale * w.dt;
    }
    for (let i = 0; i < n; i++) {
      x[i] = (x[i] + vx[i] * w.dt + width) % width;
      y[i] = (y[i] + vy[i] * w.dt + height) % height;
    }
  }

  function kineticEnergy(w) { let e = 0; for (let i = 0; i < w.n; i++) e += w.vx[i] ** 2 + w.vy[i] ** 2; return e / w.n; }

  const api = { rng, force, create, step, wrap, kineticEnergy, PRESETS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Primordial = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
