import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Loadout, drops, weapons } from "./dist/client/arsenal.js";
import { CastleMotion } from "./dist/client/motion.js";
import { blood } from "./dist/client/impacts.js";
import { encounters } from "./dist/client/effects.js";
import {
  fresh,
  advance,
  strike,
  solid,
  clearPath,
  windup,
  flight,
} from "./dist/client/siege.js";
import * as T from "./dist/client/vendor/three.module.min.js";

for (const name of ["moon", "ember", "hunter"]) {
  const glb = readFileSync("dist/client/keep/" + name + ".glb");
  assert.equal(glb.toString("ascii", 0, 4), "glTF");
  assert.equal(glb.readUInt32LE(8), glb.length);
  const json = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
  assert(json.meshes.length);
  if (name === "hunter")
    for (const clip of ["Duck", "Jump_Idle", "Run", "Death", "Punch"])
      assert(
        json.animations.some((a) => a.name === clip),
        clip,
      );
}

assert.deepEqual(
  weapons.map((w) => w.size),
  [30, 12, 30],
);
for (const { x, z } of drops) assert(!solid(x, z));
const pack = new Loadout(),
  peer = new Loadout();
assert(!pack.select(1));
assert(!pack.collect(0, 0));
const { x, z } = drops[0];
assert(pack.collect(x, z));
assert(!pack.collect(x, z));
assert(peer.collect(x, z));
assert.equal(pack.current, 1);
for (let i = 0; i < 12; i++) {
  const time = i * pack.weapon.delay;
  assert(pack.shoot(time));
  assert(!pack.shoot(time + 1));
}
assert.equal(pack.rounds, 0);
assert.equal(peer.rounds, 12);
const ready = pack.until;
assert(!pack.shoot(ready - 1));
assert(pack.shoot(ready));
assert.equal(pack.rounds, 11);
assert(pack.reload(ready + 1));
assert(pack.cycle());
assert.equal(pack.rounds, 30);
assert(pack.select(1));
pack.update(ready + 2000);
assert.equal(pack.rounds, 11);
assert(pack.reload(ready + 2001));
pack.update(pack.until);
assert.equal(pack.rounds, 12);
assert(pack.collect(drops[1].x, drops[1].z));
assert.equal(pack.current, 2);
assert.equal(pack.rounds, 30);
pack.reset();
assert(!pack.cycle());
assert.equal(pack.current, 0);
const motion = new CastleMotion();
motion.step(0.05, 0.16, 0);
assert(motion.sprint);
motion.step(0.05, 0, 0);
assert(!motion.sprint);
console.log(
  "Passed local GLBs, individual pickups, magazines, reloads and sprint",
);

const game = fresh(0),
  target = { x: 4, z: -25 },
  dodge = { x: 6, z: -25 };
const m = game.enemies[1];
assert.equal(game.enemies.filter((e) => e.hunter).length, 6);
advance(game, [target], 100);
assert.equal(m.leap.start, 100);
const takeoff = 100 + windup,
  end = takeoff + flight;
advance(game, [dodge], takeoff + flight / 2);
assert.equal(m.y, 1.45);
assert.equal(m.z, -23);
const contact = () => encounters(() => {}, clearPath);
const melee = contact();
assert(!melee.tick(1, m, [m], 0, game.time));
advance(game, [dodge], end);
assert.equal(m.y, 0);
assert.equal(m.z, target.z);
assert.equal(m.landed, end);
assert(melee.tick(200, target, [m], 0, end));
assert(!melee.tick(201, target, [m], 0, end));
assert(!contact().tick(200, dodge, [m], 0, end));
assert(!contact().tick(200, target, [m], 201, end));
const late = contact();
late.reset([m]);
assert(!late.tick(201, target, [m], 0, end + 1));
advance(game, [{ x: 4, z: -21 }], end + 200);
assert(!m.leap);
const gated = fresh(20);
Object.assign(gated.enemies[1], { x: 3.6, z: -15 });
advance(gated, [{ x: 3.6, z: -9 }], 100);
assert(!gated.enemies[1].leap);
const interrupted = fresh(10);
advance(interrupted, [target], 100);
advance(interrupted, [target], takeoff + 10);
assert(
  strike(
    interrupted,
    { round: 10, id: 1, weapon: 1, head: true },
    target,
    takeoff + 10,
  ),
);
assert.equal(interrupted.enemies[1].hp, 0);
assert.equal(interrupted.enemies[1].leap, null);
const scene = new T.Scene(),
  spray = blood(scene);
const pool = scene.getObjectByName("Blood spray");
const point = new T.Vector3(0, 1, 0);
spray.burst(point, false);
spray.step(0.016);
assert(pool.count > 0);
for (let i = 0; i < 30; i++) spray.burst(point, true);
spray.step(0.016);
assert.equal(pool.count, pool.instanceMatrix.count);
for (let i = 0; i < 180; i++) spray.step(1 / 60);
assert.equal(pool.count, 0);
console.log(
  "Passed leap timing, dodge, immunity, late joins, blocked paths, midair defeat and spray cleanup",
);

// The same crowd must make the turn through both side-room doors at
// different clock rates, without tunnelling or orbiting a doorway.
for (const dt of [33, 100, 250]) {
  for (const [x, z] of [
    [19, -43],
    [-23, -60],
    [0, -130],
    [0, 0],
    [7, -60],
    [0, -12],
  ]) {
    const state = fresh(1);
    state.started = true;
    state.wave = 2;
    state.nextWave = 2;
    state.enemies.forEach((m) => (m.hp = 0));
    for (let t = dt; t < 26000; t += dt) {
      advance(state, [{ x, z }], t);
      for (const m of state.enemies) if (m.hp) assert(!solid(m.x, m.z, 0.46));
    }
    const living = state.enemies.filter((m) => m.hp);
    assert.equal(living.length, 16);
    assert.equal(living.filter((m) => m.boss).length, 1);
    assert(living.every((m) => Math.hypot(x - m.x, z - m.z) < 4));
  }
}
const hunt = fresh(1);
const player = { x: 0, z: 0, slot: 3 };
advance(hunt, [player], 101);
assert(hunt.enemies[0].z > -20);
assert(Math.hypot(hunt.enemies[1].x - 4, hunt.enemies[1].z + 21) > 0.55);
assert(!strike(hunt, { id: 30, round: 1, head: true }, player, 110));
const first = hunt.enemies[0];
assert(strike(hunt, { id: 0, round: 1, head: true }, first, 111));
assert.equal(hunt.points, 150);
assert(!strike(hunt, { id: 0, round: 1, head: true }, first, 112));
assert.equal(hunt.points, 150);
console.log(
  "Passed full horde navigation, Hunter rush, dormant enemies and headshot scoring",
);
