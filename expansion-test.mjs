import assert from "node:assert/strict";
import * as T from "./dist/client/vendor/three.module.min.js";
import { fortress } from "./dist/client/fortress.js";
import { advance, fresh, solid, zone, clearPath } from "./dist/client/siege.js";
import {
  buildWing,
  chamberPlan,
  chambers,
  hallEnd,
  northWall,
  landing,
} from "./dist/client/chambers.js";

const scene = new T.Scene();
const animate = fortress(scene, false);
scene.updateMatrixWorld(true);
const game = fresh(0);
assert.equal(landing(game.seals, 0), null);
const eye = new T.Vector3(0, 1.6, 4);
const far = structuredClone(game.enemies.at(-1));
advance(game, [eye], 1000);
assert.deepEqual(game.enemies.at(-1), far);
animate(0, eye, game.seals);
assert.equal(scene.getObjectByName(chambers.at(-1).name).visible, false);
for (const [i, room] of chambers.entries()) {
  assert.equal(zone(0, room.center), room.name);
  assert(solid(room.half, room.center));
  assert(solid(4, room.front));
  assert(!clearPath({ x: 4, z: room.front + 1 }, { x: 4, z: room.front - 1 }));
  for (const p of room.pillars) {
    assert(solid(room.pillarX, p));
    assert(solid(-room.pillarX, p));
  }
  for (const [x, z] of room.enemies) assert(!solid(x, z, 0.47));
  const group = scene.getObjectByName(room.name);
  // Confirm the built geometry, independently of the collision function.
  for (const x of [-1.3, 1.3]) {
    for (const h of [0.35, 1.6, 2.1]) {
      const ray = new T.Raycaster(
        new T.Vector3(x, h, room.front + 1),
        new T.Vector3(0, 0, -1),
        0,
        room.depth + 0.25,
      );
      assert.equal(
        ray.intersectObjects(group.children).length,
        0,
        room.name + " blocked",
      );
    }
  }
  for (let z = room.front; z > room.back + 0.55; z -= 0.2) {
    for (const x of [-1.3, 0, 1.3])
      assert(!solid(x, z), room.name + " collision");
    const down = new T.Raycaster(
      new T.Vector3(0, 1.6, z),
      new T.Vector3(0, -1, 0),
      0,
      1.66,
    );
    assert(
      down.intersectObjects(group.children).length > 0,
      room.name + " missing floor",
    );
  }
  eye.set(0, 1.6, room.seal);
  advance(game, [eye], 2000 + i * 150);
  assert(game.seals[i]);
  animate(300, eye, game.seals);
  assert(group.visible);
  const spots = new Set();
  for (let slot = 0; slot < 6; slot++) {
    const [x, z] = landing(game.seals, slot);
    assert(!solid(x, z, 0.47));
    assert.equal(zone(x, z), room.name);
    spots.add(x + "," + z);
  }
  assert.equal(spots.size, 6);
}
assert(solid(0, northWall - 0.1));
assert(!solid(0, hallEnd));
assert.throws(() => buildWing([...chamberPlan, chamberPlan[0]]));
assert.throws(() => buildWing([{ ...chamberPlan[0], guards: [[0, 4]] }]));
assert.throws(() => buildWing([{ ...chamberPlan[0], width: 2 }]));
console.log(
  "Passed",
  chambers.length,
  "chambers,",
  hallEnd - northWall,
  "metres of new floor, checkpoints, walls, culling and six landing spots per room",
);
