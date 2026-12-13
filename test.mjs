import * as T from "./dist/client/vendor/three.module.min.js";
import { winter, height } from "./dist/client/winter.js";
import { blocked, world } from "./dist/client/walk.js";
import assert from "node:assert/strict";
const scene = new T.Scene(),
  w = winter(scene);
w.update(100);
scene.updateMatrixWorld(true);
for (const u of [-0.55, 0, 0.55]) {
  for (const [from, to] of [
    [6.1, 0],
    [0, 6.1],
  ]) {
    for (const h of [0.35, 1.6, 2.05]) {
      const [x, z] = world(u, from),
        [dx, dz] = world(u, to);
      const ray = new T.Raycaster(
        new T.Vector3(x, height(x, z) + h, z),
        new T.Vector3(dx - x, 0, dz - z).normalize(),
        0,
        6.1,
      );
      assert.equal(
        ray.intersectObjects(scene.children).length,
        0,
        "door clearance " + h,
      );
    }
    for (let i = 0; i <= 122; i++)
      assert(!blocked(...world(u, from + ((to - from) * i) / 122)));
  }
}
for (const p of [
  [1.5, 2.2],
  [0, -2],
  [4.8, 0],
  [1.4, 0],
])
  assert(blocked(...world(...p)));
console.log("Gate, entry, exit, walls, table and clearance passed");
import { weather } from "./dist/client/weather.js";
import { local } from "./dist/client/walk.js";
const button = {},
  advance = weather(scene, button),
  snow = scene.children.find((o) => o.isPoints);
for (const count of [1150, 2700, 0, 1150]) {
  assert.equal(snow.geometry.drawRange.count, count);
  for (let f = 0; f < 60; f++) {
    advance(1 / 72, f * 14, { x: 7, z: -19 });
    const p = snow.geometry.attributes.position;
    for (let i = 0; i < count; i++) {
      const [u, v] = local(p.getX(i), p.getZ(i)),
        y = p.getY(i);
      assert(Number.isFinite(y));
      assert(!(Math.abs(u) < 2.3 && Math.abs(v) < 2.3 && y > -3.4 && y < 0));
    }
  }
  button.onclick();
}
console.log("Weather cycle and indoor snow tests passed");
