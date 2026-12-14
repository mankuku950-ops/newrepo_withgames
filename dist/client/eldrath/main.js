import { wingEffects } from "./wings.js";
import * as T from "../vendor/three.module.min.js";
import { scene, clock, wind, walls, doors, stream } from "./kit.js";
import { floor, walkable, PI, hypot, abs, village, road } from "./valley.js";
import { land } from "./land.js";
import { buildings, caveLight } from "./buildings.js";
import { weather } from "./weather.js";
import { ambience } from "./audio.js";
const $ = (id) => document.getElementById(id),
  canvas = document.querySelector("canvas");
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
T.DefaultLoadingManager.onLoad = () => {
  renderer.shadowMap.needsUpdate = true;
  T.DefaultLoadingManager.onLoad = undefined;
};
const xr = renderer.xr;
xr.enabled = true;
xr.setReferenceSpaceType("local-floor");
xr.setFramebufferScaleFactor(0.85);
xr.setFoveation(0.62);
const camera = new T.PerspectiveCamera(64, 1, 0.055, 450),
  rig = new T.Group();
scene.add(rig);
rig.add(camera);
const pos = rig.position,
  forward = new T.Vector3(),
  head = new T.Vector3(),
  side = new T.Vector3(),
  move = new T.Vector3(),
  up = new T.Vector3(0, 1, 0);
function size() {
  if (xr.isPresenting) return;
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 0.9 ? 79 : 66;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      1.6,
      Math.sqrt(2250000 / (innerWidth * innerHeight)),
    ),
  );
  renderer.setSize(innerWidth, innerHeight, false);
}
function spawn(court = false) {
  if (court) pos.set(0, 0, -27.18);
  else pos.set(road(69), 0, 69);
  pos.y = floor(pos.x, pos.z);
  rig.rotation.y = 0;
  camera.position.set(0, 1.64, 0);
  camera.rotation.set(-0.01, 0, 0);
  size();
}
spawn(new URLSearchParams(location.search).has("court"));
window.addEventListener("resize", size);
$("reset").onclick = () => spawn(false);
$("court").onclick = () => spawn(true);
let fast = false;
$("speed").onclick = () => {
  fast = !fast;
  $("speed").textContent = fast ? "Walk" : "Run";
  $("speed").setAttribute("aria-pressed", String(fast));
};
buildings(scene);
const world = land(),
  sky = weather(),
  keys = new Set();
let audio,
  nearest,
  snap = true,
  drag,
  stickX = 0,
  stickY = 0,
  hide;
function reveal() {
  document.body.classList.remove("quiet");
  clearTimeout(hide);
  if ($("vr").hidden)
    hide = setTimeout(() => document.body.classList.add("quiet"), 7000);
}
for (const type of ["keydown", "pointermove", "pointerdown"])
  window.addEventListener(type, reveal);
reveal();
function sound() {
  if (!audio) audio = ambience();
  audio.ctx.resume();
  $("sound").textContent = "Sound on";
}
$("sound").onclick = () => {
  if (audio?.ctx.state === "running") {
    audio.ctx.suspend();
    $("sound").textContent = "Sound off";
  } else sound();
};
function interact() {
  if (nearest && (!nearest.open || abs(pos.z - nearest.z) > 0.52))
    nearest.open = !nearest.open;
}
$("use").onclick = interact;
window.addEventListener("keydown", (e) => {
  keys.add(e.code);
  if (e.code === "KeyE" && !e.repeat) interact();
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => {
  keys.clear();
  stickX = stickY = 0;
  drag = null;
});
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  drag = e;
};
canvas.onpointermove = (e) => {
  if (drag?.pointerId !== e.pointerId || xr.isPresenting) return;
  rig.rotation.y -= (e.clientX - drag.clientX) * 0.004;
  camera.rotation.x = T.MathUtils.clamp(
    camera.rotation.x - (e.clientY - drag.clientY) * 0.004,
    -1.47,
    1.47,
  );
  drag = e;
};
canvas.onlostpointercapture = () => (drag = null);
const pad = $("pad");
function stick(e) {
  const b = pad.getBoundingClientRect();
  stickX = (e.clientX - b.left - 56) / 40;
  stickY = (e.clientY - b.top - 56) / 40;
  const l = Math.max(1, hypot(stickX, stickY));
  stickX /= l;
  stickY /= l;
  $("nub").style.transform =
    "translate(" + stickX * 36 + "px," + stickY * 36 + "px)";
}
pad.onpointerdown = (e) => {
  pad.setPointerCapture(e.pointerId);
  stick(e);
};
pad.onpointermove = (e) => {
  if (pad.hasPointerCapture(e.pointerId)) stick(e);
};
pad.onlostpointercapture = () => {
  stickX = stickY = 0;
  $("nub").style.transform = "";
};
if (navigator.xr)
  navigator.xr
    .isSessionSupported("immersive-vr")
    .then((ok) => {
      $("vr").hidden = !ok;
      reveal();
    })
    .catch(() => {});
$("vr").onclick = async () => {
  let session;
  try {
    session = await navigator.xr.requestSession("immersive-vr", {
      requiredFeatures: ["local-floor"],
    });
    session.addEventListener("select", interact);
    if (!audio) sound();
    await xr.setSession(session);
    $("status").hidden = true;
  } catch {
    if (session) await session.end().catch(() => {});
    $("status").hidden = false;
    $("status").textContent = "Allow immersive access and try again.";
  }
};
xr.addEventListener("sessionend", () => {
  camera.position.set(0, 1.64, 0);
  camera.rotation.set(0, 0, 0);
  size();
  reveal();
});
function motion(dt) {
  const view = xr.isPresenting ? xr.getCamera() : camera;
  view.getWorldDirection(forward);
  forward.y = 0;
  forward.normalize();
  let x = +keys.has("KeyD") - keys.has("KeyA") + stickX,
    y = +keys.has("KeyW") - keys.has("KeyS") - stickY;
  let sprint = fast || keys.has("ShiftLeft") || keys.has("ShiftRight");
  for (const source of xr.getSession()?.inputSources || []) {
    const axes = source.gamepad?.axes;
    if (!axes?.length) continue;
    const a = axes.at(-2),
      b = axes.at(-1);
    if (source.handedness === "left") {
      sprint ||= source.gamepad.buttons[1]?.pressed;
      if (hypot(a, b) > 0.16) {
        x += a;
        y -= b;
      }
    } else if (abs(a) < 0.3) snap = true;
    else if (abs(a) > 0.7 && snap) {
      view.getWorldPosition(head);
      const angle = (-Math.sign(a) * PI) / 6;
      pos.sub(head).applyAxisAngle(up, angle).add(head);
      rig.rotation.y += angle;
      snap = false;
    }
  }
  side.crossVectors(forward, up);
  move
    .copy(forward)
    .multiplyScalar(y)
    .addScaledVector(side, x)
    .clampLength(0, 1)
    .multiplyScalar(
      dt * (xr.isPresenting ? (sprint ? 4.8 : 2.35) : sprint ? 7.4 : 4),
    );
  // Keep steps short enough for doorways, bridge ramps and uneven slopes.
  const steps = Math.max(1, Math.ceil(move.length() / 0.12));
  move.divideScalar(steps);
  for (let i = 0; i < steps; i++)
    for (const axis of ["x", "z"]) {
      if (!move[axis]) continue;
      const old = pos[axis],
        height = floor(pos.x, pos.z);
      pos[axis] += move[axis];
      if (
        !walkable(pos.x, pos.z, walls) ||
        abs(floor(pos.x, pos.z) - height) > 0.36
      )
        pos[axis] = old;
    }
  pos.y = T.MathUtils.damp(pos.y, floor(pos.x, pos.z), 15, dt);
}
let prev = 0,
  next = 0;
function frame(ms) {
  const dt = Math.max(0, Math.min((ms - prev) / 1000, 0.06));
  prev = ms;
  clock.value += dt;
  const t = clock.value;
  motion(dt);
  const { x, z } = pos;
  nearest = null;
  for (const d of doors) {
    if (hypot(d.x - x, d.z - z) < 3.2) nearest = d;
    d.pivot.rotation.y = T.MathUtils.damp(
      d.pivot.rotation.y,
      d.open ? 1.55 : 0,
      8,
      dt,
    );
    d.block[2] = d.pivot.rotation.y > 1.22 ? -1 : d.w / 2;
  }
  $("use").hidden = !nearest;
  if (nearest) $("use").textContent = nearest.open ? "Close door" : "Open door";
  if (t >= next) {
    next = t + 0.3;
    world.update(x, z);
    stream(x, z);
    caveLight(x, z);
  }
  wingEffects(x, z, t);
  const wing = Math.abs(x) > 8.65 && Math.abs(x) < 20.5 && z < -27.5 && z > -50;
  const label = wing
    ? x < 0
      ? z < -40.9
        ? "Observatory"
        : "Royal Library"
      : z < -40.9
        ? "Apothecary"
        : "Banquet Hall"
    : Math.abs(x) < 8.65 && z < -34.7 && z > -50
      ? "Throne Room"
      : Math.abs(x) < 20.5 && z < -22 && z > -50
        ? "Castle Court"
        : "Eldrath";
  if ($("location").textContent !== label) {
    $("location").textContent = label;
    $("realm").textContent =
      label === "Eldrath" ? "✦  The Kingdom of" : "✦  Castle Eldrath";
  }
  const inside =
    wing ||
    (abs(x + 24) < 2 && abs(z - 27) < 9) ||
    (abs(x) < 9 && abs(z + 42) < 7.5) ||
    village.some(([a, b]) => abs(x - a) < 3.6 && abs(z - b) < 4);
  sky(t, pos, inside);
  audio?.update(t, pos, forward, wind.value);
  world.water.normalMap.offset.x = t * 0.15;
  renderer.render(scene, camera);
  if (!$("status").hidden && $("status").textContent.includes("valley"))
    $("status").hidden = true;
}
renderer.setAnimationLoop(frame);
