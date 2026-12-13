import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Loadout, drops, weapons } from "./dist/client/arsenal.js";
import { CastleMotion } from "./dist/client/motion.js";
import { blood } from "./dist/client/impacts.js";
import { encounters } from "./dist/client/effects.js";
import {
  fresh,
  advance,
  noise,
  spawns,
  safeLine,
  riseTime,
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
assert.equal(m.z, -26);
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

// Players must be able to enter the castle regardless of time, movement
// speed or shots fired on the bridge. No distant room joins the fight.
for (const dt of [33, 100, 245]) {
  for (let wave = 1; wave <= 3; wave++) {
    const state = fresh(1);
    if (wave > 1) {
      state.wave = wave - 1;
      state.nextWave = 2;
      for (const e of state.enemies) e.hp = 0;
    }
    for (let t = dt; t <= 24000; t += dt) {
      const p = { x: 0, z: Math.max(-16.4, 4 - t / 960), sprint: true };
      noise(state, p, t);
      advance(state, [p], t);
    }
    assert.equal(state.wave, wave);
    assert(
      state.enemies.every(
        (m, i) =>
          !m.alert && !m.leap && m.x === spawns[i][0] && m.z === spawns[i][1],
      ),
    );
    assert(state.enemies.every((m) => m.z < safeLine));
    assert.equal(
      state.enemies.filter((m) => m.hp).length,
      [0, 6, 10, 16][wave],
    );
  }
}
const hunt = fresh(1);
const player = { x: 0, z: -20, slot: 3 };
advance(hunt, [player], 101);
assert(hunt.enemies[0].alert);
assert(!hunt.enemies[4].alert);
assert(!strike(hunt, { id: 30, round: 1, head: true }, player, 110));
const first = hunt.enemies[0];
assert(strike(hunt, { id: 0, round: 1, head: true }, first, 111));
assert.equal(hunt.points, 150);
assert(!strike(hunt, { id: 0, round: 1, head: true }, first, 112));
assert.equal(hunt.points, 150);
for (let t = 201; t < 18000; t += 100) advance(hunt, [{ x: 0, z: -11 }], t);
assert(
  hunt.enemies.every(
    (e, i) =>
      !e.hp ||
      (!e.alert && Math.hypot(e.x - spawns[i][0], e.z - spawns[i][1]) < 0.2),
  ),
);
const halls = fresh(0);
halls.wave = 1;
halls.nextWave = 1;
halls.enemies.forEach((m) => (m.hp = 0));
const party = [{ x: 0, z: -46 }];
advance(halls, party, 100);
const guards = halls.enemies.filter((m) => m.hp);
assert(guards.every((m) => Math.hypot(m.x, m.z + 46) > 4.9));
assert(guards.some((m) => m.opened));
assert(guards.every((m) => !m.alert));
advance(halls, party, 100 + riseTime + 750);
assert(guards.some((m) => m.alert));
assert(!halls.enemies[12].alert);
const heard = fresh(0);
const listener = heard.enemies[0];
listener.yaw = Math.PI;
advance(heard, [{ x: -7, z: -18 }], 30);
assert(!listener.alert);
advance(heard, [{ x: -7, z: -18, sprint: true }], 70);
assert(listener.alert);
const loud = fresh(0);
noise(loud, { x: -7, z: -18 }, 10);
assert(loud.enemies[0].alert);
const { spider } = await import("./dist/client/spider.js");
const arachnid = spider(4);
arachnid.animate(0.03, false, 0, 0, 0, true);
assert.equal(arachnid.body.children.find((m) => m.isInstancedMesh).count, 24);
console.log(
  "Passed quiet entrance, sight, hearing, retreat, room rifts, spiders and scoring",
);
