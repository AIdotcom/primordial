import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const P = createRequire(import.meta.url)("../sim.js");

test("rng is reproducible and in [0,1)", () => {
  const a = P.rng(42), b = P.rng(42);
  for (let i = 0; i < 1000; i++) { const v = a(); assert.equal(v, b()); assert.ok(v >= 0 && v < 1); }
});

test("force: repels up close, follows the matrix in the middle, zero beyond range", () => {
  assert.equal(P.force(0, 1, 0.3), -1);
  assert.ok(P.force(0.1, 1, 0.3) < 0);
  assert.ok(Math.abs(P.force(0.65, 1, 0.3) - 1) < 1e-9);  // peak of the tent = a
  assert.ok(Math.abs(P.force(0.65, -0.5, 0.3) + 0.5) < 1e-9);
  assert.equal(P.force(1.2, 1, 0.3), 0);
});

test("wrap gives the shortest distance on a torus", () => {
  assert.ok(Math.abs(P.wrap(0.9, 1) - -0.1) < 1e-12);
  assert.ok(Math.abs(P.wrap(-0.9, 1) - 0.1) < 1e-12);
  assert.equal(P.wrap(0.2, 1), 0.2);
});

test("presets build k×k matrices within [-1, 1]", () => {
  for (const name of Object.keys(P.PRESETS)) {
    const m = P.PRESETS[name](5, P.rng(1));
    assert.equal(m.length, 5); m.forEach(r => { assert.equal(r.length, 5); r.forEach(v => assert.ok(v >= -1 && v <= 1, `${name} ${v}`)); });
  }
  const s = P.PRESETS.symmetric(4, P.rng(3));
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) assert.equal(s[i][j], s[j][i]);
});

test("simulation stays finite, inside the world, and self-organises (same seed → same state)", () => {
  const run = () => { const w = P.create({ n: 600, k: 4, seed: 7, preset: "cells", width: 1.5, height: 1 }); for (let t = 0; t < 120; t++) P.step(w); return w; };
  const a = run(), b = run();
  for (let i = 0; i < a.n; i++) {
    assert.ok(Number.isFinite(a.x[i]) && a.x[i] >= 0 && a.x[i] < 1.5);
    assert.ok(Number.isFinite(a.y[i]) && a.y[i] >= 0 && a.y[i] < 1);
    assert.equal(a.x[i], b.x[i]);
  }
  assert.ok(P.kineticEnergy(a) < 1, "velocities stay bounded");
});
