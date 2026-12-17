import assert from "node:assert/strict";
import { fft2 } from "./src/algorithms/fft.ts";
import { degrade, restore, psf } from "./src/algorithms/restoration.ts";
import { metrics } from "./src/algorithms/metrics.ts";
import { compress } from "./src/algorithms/compression.ts";
import { geometry } from "./src/algorithms/geometry.ts";
import { otsu } from "./src/algorithms/histogram.ts";
import { convert } from "./src/algorithms/colorConversion.ts";
globalThis.ImageData = class {
  constructor(a, b, c) {
    this.width = c ? b : a;
    this.height = c || b;
    this.data = c ? a : new Uint8ClampedArray(4 * a * b);
  }
};
const a = new ImageData(128, 64);
for (let j = 0; j < a.data.length; j += 4) {
  let v = (j / 4) % 128 < 64 ? 30 : 220;
  a.data.set([v, v, v, 255], j);
}
assert.equal(otsu(a), 31);
assert.deepEqual(convert(a, "gray", {}), a);
assert.deepEqual(geometry(a, "rotate", { angle: 0 }), a);
for (let m of [1, 2])
  for (const img of [a, new ImageData(9, 7)])
    assert.deepEqual(compress(img, m, 80).img, img);
assert.ok(metrics(a, compress(a, 0, 100).img).mse < 1);
for (let L = 3; L <= 31; L++)
  for (let theta = 0; theta <= 180; theta += 5)
    assert.ok(
      Math.abs(psf({ damage: 2, L, theta }).reduce((s, t) => s + t[2], 0) - 1) <
        1e-10,
    );
const r = Float64Array.from({ length: 128 }, (_, j) => Math.sin(j)),
  i = new Float64Array(128),
  old = r.slice();
fft2(r, i, 16, 8);
fft2(r, i, 16, 8, true);
assert.ok(r.every((v, j) => Math.abs(v - old[j]) < 1e-10));
for (const damage of [0, 1, 2]) {
  const p = {
    damage,
    L: 11,
    theta: 30,
    density: 10,
    sigma: 25,
    K: 0.01,
    size: 0,
  };
  const bad = degrade(a, p),
    result = restore(bad, p, damage ? 2 : 1);
  console.log("MSE", damage, metrics(a, bad).mse, metrics(a, result).mse);
  assert.ok(metrics(a, result).mse < metrics(a, bad).mse);
}
console.log("Semua pengujian numerik lulus.");
