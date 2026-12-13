import assert from "node:assert/strict";
import fs from "node:fs";
import { clips, bankLength } from "./dist/client/clips.js";
import { encounters } from "./dist/client/effects.js";
import { Loadout } from "./dist/client/arsenal.js";
import { pulse, animatePulse } from "./dist/client/pulse.js";
import { clearPath } from "./dist/client/siege.js";

const file = fs.readFileSync("dist/client/keep/storm.wav");
const rate = file.readUInt32LE(24);
assert.equal(file.toString("ascii", 0, 4), "RIFF");
assert.equal(file.length, 44 + Math.round(bankLength * rate) * 2);
for (const [name, { offset, duration }] of Object.entries(clips)) {
  const start = 44 + Math.round(offset * rate) * 2;
  const end = start + Math.round(duration * rate) * 2;
  let peak = 0,
    power = 0;
  for (let i = start; i < end; i += 2) {
    const v = file.readInt16LE(i) / 32768;
    peak = Math.max(peak, Math.abs(v));
    power += v * v;
  }
  assert(peak < 0.91 && Math.sqrt((power * 2) / (end - start)) > 0.025, name);
  assert(file.subarray(end, end + 200).every((v) => v === 0));
}
const heard = [];
const e = encounters((name) => heard.push(name), clearPath);
const eye = { x: 0, z: -22 };
const mob = { x: 0, z: -27, hp: 2 };
assert(!e.tick(10, eye, [mob], 0));
assert.equal(heard.pop(), "growl");
mob.z = -23;
assert(!e.tick(90, eye, [mob], 0));
assert.equal(heard.pop(), "lunge");
assert(!e.tick(300, eye, [mob], 0));
mob.z = -26;
assert(!e.tick(455, eye, [mob], 0));
assert.equal(heard.length, 0);
mob.z = -23;
assert(!e.tick(1000, eye, [mob], 0));
assert(e.tick(1360, eye, [mob], 0));
assert.deepEqual(heard.splice(0), ["lunge", "hurt"]);
assert(!e.tick(2000, eye, [mob], 2810));
assert(!e.tick(2900, eye, [mob], 2810));
mob.hp = 0;
assert(!e.tick(3300, eye, [mob], 2810));
assert.deepEqual(heard.splice(0), ["lunge"]);
e.reset();
const behindWall = { x: 19 + 3, z: -50.64, hp: 2 };
assert(!e.tick(5000, { x: 22, z: -49.36 }, [behindWall], 0));
assert(!heard.length);
e.reset();
assert(
  !e.tick(
    1000,
    eye,
    [
      { ...mob, hp: 2 },
      { ...mob, hp: 2 },
    ],
    0,
  ),
);
assert(
  e.tick(
    1380,
    eye,
    [
      { ...mob, hp: 2 },
      { ...mob, hp: 2 },
    ],
    0,
  ),
);
assert.deepEqual(heard, ["lunge", "hurt"]);
const desktop = pulse(),
  vr = pulse();
assert.notEqual(desktop, vr);
assert.equal(desktop.children[0].geometry, vr.children[0].geometry);
animatePulse(desktop, 0, 0.016);
assert(desktop.getObjectByName("spark").visible);
assert(!vr.getObjectByName("spark").visible);
animatePulse(desktop, 130, 0.016);
assert(!desktop.getObjectByName("spark").visible);
assert.equal(desktop.position.z, 0);
for (const fps of [30, 60, 72, 90, 120]) {
  const loadout = new Loadout();
  let n = 0;
  for (let frame = 0; frame < fps; frame++)
    if (loadout.shoot((frame * 1000) / fps)) n++;
  assert(n >= 8 && n <= 10, String(fps) + " Hz");
  assert(loadout.shoot(4200));
  assert(!loadout.shoot(4200));
}
console.log(
  "Passed all audio clips, warning, dodge, attack, immunity, crowd, walls, shared model and automatic fire at 30–120 Hz",
);

import { movementSounds } from "./dist/client/effects.js";
const actions = [];
const foley = movementSounds((name) => actions.push(name));
for (const x of [0, 0.4, 0.8, 1.2, 1.6, 17])
  foley({ x, z: 0 }, { height: 0 }, null);
foley({ x: 17.7, z: 0 }, { height: 1 }, null);
foley({ x: 17.9, z: 0 }, { height: 0, landing: 1 }, null);
for (const progress of [0, 0.2, 0.41, 0.53, 0.78, 0.9, null]) {
  foley({ x: 17.9, z: 0 }, { height: 0 }, progress);
}
assert.deepEqual(actions, [
  "stepLeft",
  "stepRight",
  "land",
  "release",
  "draw",
  "seat",
  "cock",
]);
for (let i = 0; i < 3; i++) {
  const model = pulse(i),
    cell = model.getObjectByName("Rune cell"),
    start = cell.position.clone();
  animatePulse(model, 900, 0.016, 0.33);
  assert(!cell.visible);
  animatePulse(model, 900, 0.016, 0.43);
  assert(cell.visible && cell.position.distanceTo(start) > 0.2);
  animatePulse(model, 900, 0.016, 0);
  assert(cell.position.equals(start));
}
console.log("Passed footfalls, landing, four reload cues and rune cell return");
