import assert from "node:assert/strict";
import * as T from "./dist/client/vendor/three.module.min.js";
import {
  floor,
  road,
  walkable,
  village,
} from "./dist/client/eldrath/valley.js";
// Construct the real architecture without needing a DOM to decode the images.
T.TextureLoader.prototype.load = () => new T.Texture();
const { doors, walls, scene } = await import("./dist/client/eldrath/kit.js");
const { buildings, caveLight } = await import(
  "./dist/client/eldrath/buildings.js"
);
buildings(scene);
caveLight(-24, 27);
assert.equal(doors.length, village.length + 1);
function route(start, end, xAt) {
  let height = floor(xAt(start), start);
  for (let i = start * 10; i >= end * 10; i--) {
    const z = i / 10,
      x = xAt(z),
      y = floor(x, z);
    assert(walkable(x, z, walls), "Blocked at " + [x, z]);
    assert(Math.abs(y - height) < 0.36, "Step too tall at " + [x, z]);
    height = y;
  }
}
route(69, -33, road);
route(37, 17, () => -24);
for (const { x, z, block, w } of doors) {
  assert(!walkable(x, z, walls));
  block[2] = -1;
  route(z + 2, z - 2, () => x);
  block[2] = w / 2;
}
assert(!walkable(7, 4, walls));
console.log("Eldrath trail, bridge, tunnel and ten doors passed");
