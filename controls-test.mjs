import { CastleMotion } from "./dist/client/motion.js";
import assert from "node:assert/strict";
import { castleControls } from "./dist/client/controls.js";
const elements = new Map();
class Node {
  listeners = {};
  style = {};
  addEventListener(type, fn) {
    this.listeners[type] = fn;
  }
  setPointerCapture() {}
  setAttribute(k, v) {
    this[k] = v;
  }
  getBoundingClientRect() {
    return { width: 100, height: 100, left: 0, top: 0 };
  }
}
const el = (id) => {
  if (!elements.has(id)) elements.set(id, new Node());
  return elements.get(id);
};
globalThis.document = Object.assign(new Node(), {
  getElementById: el,
  body: {
    classList: {
      add() {},
      toggle() {},
      contains() {
        return false;
      },
    },
  },
});
globalThis.window = new Node();
globalThis.matchMedia = () => ({ matches: true });
const aim = [],
  shots = [],
  canvas = el("canvas");
let jumps = 0,
  immersive = false;
const input = castleControls(
  canvas,
  (...v) => aim.push(v),
  (...v) => shots.push(v),
  () => immersive,
  () => jumps++,
);
const touch = (x, y) => ({
  pointerId: 1,
  button: 0,
  pointerType: "touch",
  clientX: x,
  clientY: y,
});
canvas.listeners.pointerdown(touch(25, 36));
canvas.listeners.pointerup(touch(25, 36));
assert.deepEqual(shots.pop(), [25, 36, true]);
canvas.listeners.pointerdown(touch(300, 240));
el("pad").onpointerdown({ ...touch(50, 2), pointerId: 2 });
el("fire").onpointerdown({ ...touch(0, 0), pointerId: 3 });
el("jump").onpointerdown({ ...touch(120, 10), pointerId: 4 });
assert.equal(jumps, 1);
assert(input.fire);
immersive = true;
el("jump").onpointerdown(touch(90, 10));
assert.equal(jumps, 1);
immersive = false;
canvas.listeners.pointermove(touch(200, 254));
input.tick();
assert.equal(input.z, -1);
assert.equal(aim[0][0], -100);
assert.equal(shots.length, 2);
canvas.listeners.pointerup(touch(200, 254));
assert.equal(shots.length, 2);
el("pad").onlostpointercapture();
el("fire").onlostpointercapture();
assert.equal(input.z, 0);
assert(!input.fire);
el("run").onclick();
assert(input.run);
document.pointerLockElement = canvas;
document.listeners.mousemove({ movementX: 40, movementY: 6 });
assert.equal(aim.at(-1)[0], 40);
canvas.listeners.pointerdown({ ...touch(125, 145), pointerType: "mouse" });
assert.equal(shots.at(-1).length, 0);
window.listeners.blur();
assert(!input.run && !input.fire);
console.log(
  "Mobile tap, simultaneous walk/aim/fire, mouse lock, run and blur reset passed",
);
input.tick();
assert.equal(input.fire, false);
canvas.listeners.pointerdown({ ...touch(125, 145), pointerType: "mouse" });
input.tick();
assert.equal(shots.at(-1)[3], true);
window.listeners.pointerup({ pointerType: "mouse" });
assert(!input.fire);
const beforeRelease = shots.length;
input.tick();
assert.equal(shots.length, beforeRelease);
el("fire").onpointerdown({ ...touch(50, 60), pointerId: 9 });
el("fire").onpointercancel();
assert(!input.fire);
console.log("Passed held fire, mouse release and touch cancellation");

for (const fps of [30, 60, 90, 120]) {
  const m = new CastleMotion();
  assert(m.jump());
  assert(!m.jump());
  let peak = 0;
  const dt = 1 / fps;
  let elapsed = 0;
  do {
    const y = m.step(dt, 0, 0);
    elapsed += dt;
    assert(y >= 0 && elapsed < 1);
    if (y) assert(!m.jump());
    peak = Math.max(peak, y);
  } while (m.height);
  assert(Math.abs(peak - 0.813) < 0.005);
  assert(Math.abs(elapsed - 0.6375) <= dt);
  assert.equal(m.landing, 1);
  m.look(1, -1);
  for (let i = 0; i < fps; i++) m.step(dt, 2 * dt, -2 * dt);
  assert(m.pace > 0.99 && m.lean < -0.5);
  assert(m.landing < 0.001 && Math.abs(m.turn) < 0.001);
  for (let i = 0; i < fps; i++) m.step(dt, 0, 0);
  assert(m.pace < 0.001 && Math.abs(m.lean) < 0.001);
  assert(m.jump());
  m.step(dt, 0, 0);
  m.reset();
  assert.equal(m.height, 0);
  assert.equal(m.velocity, 0);
}
console.log("Passed touch jump, jump height, landing, sway and spawn reset");
