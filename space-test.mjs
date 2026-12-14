import assert from "node:assert/strict";
import { DataUtils } from "./dist/client/vendor/three.module.min.js";
import {
  distance,
  rays,
  rows,
  shadow,
  trace,
} from "./dist/client/space/lens.js";

const table = trace();
const values = table.image.data;
const sample = (theta, row = rows / 2) => {
  const col = Math.round(Math.sqrt(theta / Math.PI) * (rays - 1));
  const start = 4 * (row * rays + col);
  return Array.from(values.slice(start, start + 4), DataUtils.fromHalfFloat);
};
assert.equal(values.length, 4 * rays * (rows + 1));
for (let i = 0; i < values.length; i++) {
  const value = DataUtils.fromHalfFloat(values[i]);
  assert(Number.isFinite(value));
  if (i % 4 !== 3) assert(value >= 0 && value <= 0.5);
}
for (let i = 0; i < rays; i += 13) {
  const theta = Math.PI * (i / (rays - 1)) ** 2;
  const first = sample(theta, 0),
    last = sample(theta, rows);
  assert(Math.abs(first[0] - 1 / distance) < 0.0001);
  assert.deepEqual(first.slice(1, 3), last.slice(0, 2));
}
assert.equal(
  sample(shadow - 0.01)[2],
  0.5,
  "captured rays terminate at the horizon",
);
assert.equal(sample(shadow + 0.01)[2], 0, "escaping rays reach infinity");
assert(sample(shadow + 0.01)[3] > sample(0.5)[3]);
assert(sample(0.5)[3] > sample(1.5)[3]);
assert(Math.abs(sample(Math.PI)[3]) < 0.001);
table.dispose();
console.log("Space lens: capture, deflection and disk crossings passed.");
