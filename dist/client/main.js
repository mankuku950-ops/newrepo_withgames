import * as THREE from "./vendor/three.module.min.js";
import { CastleMotion } from "./motion.js";
import { castleControls } from "./controls.js";
import { solid } from "./siege.js";
import { multiplayer } from "./multiplayer.js";
import { weather } from "./weather.js";
import { blocked, world } from "./walk.js";

const query = new URLSearchParams(location.search);
const castle = query.has("castle");
const snowy = !castle && !query.has("garden");
// Fetch only the selected landscape and its scene-specific dependencies.
const { night, winter, height, garden } = await (castle
  ? import("./night.js")
  : snowy
    ? import("./winter.js")
    : import("./garden.js"));
const status = document.querySelector("#status");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x839fbc);
scene.fog = new THREE.Fog(0x839fbc, 24, 65);
const canvas3D = document.createElement("canvas");
const context =
  canvas3D.getContext("webgl2", { antialias: true }) ||
  canvas3D.getContext("webgl2", { antialias: false });
if (!context) {
  const panel = document.querySelector("#panel");
  const heading = document.createElement("h1");
  heading.textContent = "WebGL 2 required";
  status.textContent =
    "Open this link in Meta Quest Browser or enable graphics acceleration in your browser and restart it.";
  const retry = document.createElement("button");
  retry.textContent = "Try again";
  retry.onclick = () => location.reload();
  panel.replaceChildren(heading, status, retry);
  throw new Error(status.textContent);
}
const renderer = new THREE.WebGLRenderer({ canvas: canvas3D, context });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType("local-floor");
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const camera = new THREE.PerspectiveCamera(
  65,
  innerWidth / innerHeight,
  0.05,
  160,
);
const rig = new THREE.Group();
scene.add(rig);
rig.add(camera);
camera.position.set(0, 1.6, 0);
rig.position.set(0, snowy ? height(0, 4) : 0, 4);
renderer.shadowMap.enabled = snowy;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
const { objects, ring, change, update, ground } = castle
  ? { objects: [] }
  : snowy
    ? winter(scene)
    : garden(scene);
const weatherButton = document.querySelector("#weather");
weatherButton.hidden = !snowy;
const simulate = snowy ? weather(scene, weatherButton) : null;
const controllers = [];
const motion = castle ? new CastleMotion() : null;
function spawn(slot = 0, point) {
  motion?.reset();
  const [x, z] =
    point ??
    [
      [0, 4],
      [1.5, 2.6],
      [-1.5, 2.6],
      [2.8, 4.1],
      [-2.8, 4.1],
      [0, 5.6],
    ][slot];
  rig.position.set(x, snowy ? height(x, z) : 0, z);
}
const game = castle
  ? await night(scene, camera, rig, controllers, renderer)
  : null;
const room = multiplayer({
  gear: () => [game.equipped(), Number(motion.sprint)],
  castle,
  scene,
  snowy,
  rig,
  camera,
  renderer,
  controllers,
  spawn,
  apply(state, players) {
    if (castle) return game.apply(state, players);
    if (snowy) simulate.set(state[0]);
    objects.forEach((obj, i) => {
      if (snowy) {
        if (Number(obj.userData.lit) !== state[i + 1]) change(obj);
      } else if (obj.userData.index !== state[i + 1]) {
        obj.userData.index = (state[i + 1] + 4) % 5;
        change(obj);
      }
    });
  },
});
function interact(o) {
  if (!room.send(objects.indexOf(o))) change(o);
}
if (snowy) {
  const solo = weatherButton.onclick;
  weatherButton.onclick = () => {
    if (!room.send("weather")) solo();
  };
}
let aHeld = false;
if (snowy) {
  const { details } = await import("./props.js");
  details(scene, renderer, ground);
  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT") return;
    if (e.code === "KeyF" && !e.repeat) weatherButton.click();
  });
}
const ray = new THREE.Raycaster();
const q = new THREE.Quaternion();
const v = new THREE.Vector3();

let trigger = null;
function controllerRay(c) {
  c.updateWorldMatrix(true, false);
  c.getWorldPosition(v);
  c.getWorldQuaternion(q);
  ray.ray.origin.copy(v);
  ray.ray.direction.set(0, 0, -1).applyQuaternion(q);
  return ray;
}
for (let i = 0; i < 2; i++) {
  const c = renderer.xr.getController(i);
  rig.add(c);
  controllers.push(c);
  c.addEventListener("connected", (e) => (c.userData.side = e.data.handedness));
  const stop = () => {
    if (trigger === c) trigger = null;
  };
  c.addEventListener("selectend", stop);
  c.addEventListener("disconnected", () => {
    stop();
    delete c.userData.side;
  });
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -1),
    ]),
    new THREE.LineBasicMaterial({ color: 0xeafaff }),
  );
  line.scale.z = castle ? 38 : snowy ? 40 : 8;
  if (castle) {
    line.material.transparent = true;
    line.material.opacity = 0.18;
  }
  c.add(line);
  c.addEventListener("selectstart", () => {
    controllerRay(c);
    if (castle) {
      if (renderer.xr.getSession()?.visibilityState !== "visible") return;
      trigger = c;
      game.unlock();
      return game.fire(ray, room);
    }
    const hit = ray
      .intersectObjects(objects, false)
      .find((hit) => !snowy || hit.face.normal.z > 0.9);
    if (hit) interact(hit.object);
  });
}
let yaw = 0,
  pitch = 0,
  turnReady = true;
const keys = new Set();
const down = { x: 0, y: 0, active: false, moved: false };
window.addEventListener("keydown", (e) => {
  if (
    e.target.tagName === "INPUT" ||
    (e.code === "Space" && ["BUTTON", "SUMMARY"].includes(e.target.tagName))
  )
    return;
  if (castle && !renderer.xr.isPresenting && !e.repeat) {
    if (e.code === "Space") {
      e.preventDefault();
      if (!game.down()) motion.jump();
    }
    if (e.code === "KeyF") shoot();
    if (e.code === "KeyR") game.reload();
    if (e.code === "KeyQ") game.swap();
    if (/^Digit[123]$/.test(e.code)) game.swap(Number(e.code.at(-1)) - 1);
  }
  keys.add(e.code);
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
function releaseInput() {
  keys.clear();
  trigger = null;
  pad?.release();
}
window.addEventListener("blur", releaseInput);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) releaseInput();
});
const canvas = renderer.domElement;
canvas.style.touchAction = "none";
function shoot(
  x = innerWidth / 2,
  y = innerHeight / 2,
  assist = false,
  held = false,
) {
  if (renderer.xr.isPresenting) return;
  camera.updateWorldMatrix(true, false);
  const rect = canvas.getBoundingClientRect();
  ray.setFromCamera(
    {
      x: ((x - rect.left) / rect.width) * 2 - 1,
      y: 1 - ((y - rect.top) / rect.height) * 2,
    },
    camera,
  );
  game.fire(ray, room, assist, held);
}
const pad = castle
  ? castleControls(
      canvas,
      (dx, dy, speed) => {
        motion.look(dx * speed, dy * speed);
        yaw -= dx * speed;
        pitch = THREE.MathUtils.clamp(pitch - dy * speed, -1.4, 1.4);
        camera.rotation.set(pitch, yaw, 0, "YXZ");
      },
      shoot,
      () => renderer.xr.isPresenting,
      () => !game.down() && motion.jump(),
    )
  : null;
if (!castle) {
  canvas.addEventListener("pointerdown", (e) => {
    down.x = e.clientX;
    down.y = e.clientY;
    down.active = true;
    down.moved = false;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!down.active || renderer.xr.isPresenting) return;
    const dx = e.clientX - down.x,
      dy = e.clientY - down.y;
    if (Math.abs(dx) + Math.abs(dy) > 2) down.moved = true;
    yaw -= dx * 0.004;
    pitch = THREE.MathUtils.clamp(pitch - dy * 0.004, -1.4, 1.4);
    camera.rotation.set(pitch, yaw, 0, "YXZ");
    down.x = e.clientX;
    down.y = e.clientY;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (down.active && !down.moved && !renderer.xr.isPresenting) {
      ray.setFromCamera(
        new THREE.Vector2(
          (e.clientX / innerWidth) * 2 - 1,
          1 - (e.clientY / innerHeight) * 2,
        ),
        camera,
      );
      if (castle) {
        game.fire(ray, room);
        down.active = false;
        return;
      }
      const hit = ray
        .intersectObjects(objects, false)
        .find((hit) => !snowy || hit.face.normal.z > 0.9);
      if (hit) interact(hit.object);
    }
    down.active = false;
  });
  canvas.addEventListener("pointercancel", () => (down.active = false));
}
let sprint = false,
  muteHeld = false;
function reset() {
  atGate = false;
  releaseInput();
  turnReady = true;
  camera.scale.setScalar(1);
  pad?.release();
  spawn(room.slot);
  rig.rotation.set(0, 0, 0);
  yaw = pitch = 0;
  camera.position.set(0, 1.6, 0);
  camera.rotation.set(0, 0, 0);
}
document.querySelector("#reset").onclick = reset;
renderer.xr.addEventListener("sessionstart", () => {
  releaseInput();
  const session = renderer.xr.getSession();
  session.addEventListener("visibilitychange", () => {
    if (session.visibilityState !== "visible") releaseInput();
  });
  spawn(room.slot, game?.checkpoint(room.slot));
  rig.rotation.set(0, 0, 0);
  if (atGate) {
    const [x, z] = world(
      [0, 1.25, -1.25, 2.45, -2.45, 0][room.slot],
      room.slot === 5 ? 7.6 : 6.1,
    );
    rig.position.set(x, height(x, z), z);
    rig.rotation.y = -0.52;
  }
  camera.position.set(0, 0, 0);
  camera.rotation.set(0, 0, 0);
  document.querySelector("#panel").style.display = "none";
});
renderer.xr.addEventListener("sessionend", () => {
  finish();
  reset();
  document.querySelector("#panel").style.display = "";
});
const dir = new THREE.Vector3(),
  right = new THREE.Vector3(),
  up = new THREE.Vector3(0, 1, 0);
let last = 0;
function move(x, z, dt, cam) {
  if (castle && game.down()) return;
  dir.set(0, 0, -1).applyQuaternion(cam);
  dir.y = 0;
  if (dir.lengthSq() < 0.0001) return;
  dir.normalize();
  const seconds = dt;
  if (castle) dt *= sprint ? 2.66 : 1.45;
  dt /= Math.max(1, Math.hypot(x, z));
  right.crossVectors(dir, up).normalize();
  const oldX = rig.position.x,
    oldZ = rig.position.z;
  rig.position
    .addScaledVector(dir, -z * dt * 1.35)
    .addScaledVector(right, x * dt * 1.35);
  if (castle) {
    const p = rig.position,
      shift = renderer.xr.isPresenting
        ? headShift.copy(offset).applyQuaternion(rig.quaternion)
        : zero;
    if (solid(p.x + shift.x, oldZ + shift.z)) p.x = oldX;
    if (solid(p.x + shift.x, p.z + shift.z)) p.z = oldZ;
    if (!renderer.xr.isPresenting) {
      const dx = p.x - oldX,
        dz = p.z - oldZ;
      p.y = motion.step(
        seconds,
        Math.hypot(dx, dz),
        dx * right.x + dz * right.z,
      );
    }
    return;
  }
  if (snowy) {
    const p = rig.position;
    p.x = THREE.MathUtils.clamp(p.x, -19, 19);
    p.z = THREE.MathUtils.clamp(p.z, -30, 16);
    const shift = renderer.xr.isPresenting
      ? headShift.copy(offset).applyQuaternion(rig.quaternion)
      : zero;
    if (blocked(p.x + shift.x, p.z + shift.z)) {
      if (!blocked(oldX + shift.x, p.z + shift.z)) p.x = oldX;
      else if (!blocked(p.x + shift.x, oldZ + shift.z)) p.z = oldZ;
      else {
        p.x = oldX;
        p.z = oldZ;
      }
    }
    p.y = height(p.x + shift.x, p.z + shift.z);
    return;
  }
  const r = Math.hypot(rig.position.x, rig.position.z);
  if (r > 7.3) {
    rig.position.x *= 7.3 / r;
    rig.position.z *= 7.3 / r;
  }
}
const headShift = new THREE.Vector3(),
  zero = new THREE.Vector3();
const facing = new THREE.Quaternion(),
  offset = new THREE.Vector3();
function turn(angle) {
  const before = offset.clone().applyQuaternion(rig.quaternion);
  rig.rotation.y += angle;
  rig.position.add(before).sub(offset.clone().applyQuaternion(rig.quaternion));
}
let start = 0,
  frames = 0,
  hands = new Set(),
  stereo = false;
function finish() {
  const elapsed = (performance.now() - start) / 1000;
  document.querySelector("#stats").textContent =
    "XR · " +
    frames +
    " frames · " +
    (frames / elapsed || 0).toFixed(1) +
    " avg FPS · " +
    (stereo ? "two views" : "stereo unconfirmed") +
    " · sticks detected " +
    ([...hands].join(", ") || "none");
}
renderer.setAnimationLoop((time, frame) => {
  let dt = Math.min((time - last) / 1000 || 0, 0.05);
  last = time;
  update?.(time);
  if (!snowy)
    objects.forEach((o, i) => {
      o.rotation.y += dt * (0.45 + i * 0.12);
      o.rotation.x += dt * 0.17;
      o.position.y = o.userData.base + Math.sin(time * 0.0017 + i) * 0.13;
    });
  if (ring) ring.rotation.z = time * 0.00015;
  if (renderer.xr.isPresenting) {
    const session = renderer.xr.getSession();
    if (trigger && trigger.visible && session.visibilityState === "visible")
      game.fire(controllerRay(trigger), room, false, true);
    const pose = frame?.getViewerPose(renderer.xr.getReferenceSpace());
    if (!pose) return;
    frames++;
    stereo ||= pose.views.length === 2;
    offset.copy(pose.transform.position);
    facing.copy(pose.transform.orientation).premultiply(rig.quaternion);
    for (const input of session.inputSources) {
      const a = input.gamepad?.axes;
      if (!a || a.length < 2) continue;
      hands.add(input.handedness);
      let x = a.length >= 4 ? a[2] : a[0],
        z = a.length >= 4 ? a[3] : a[1];
      if (input.handedness === "left") {
        sprint = !!input.gamepad.buttons[1]?.pressed;
        const micHeld = !!input.gamepad.buttons[4]?.pressed;
        if (micHeld && !muteHeld) room.toggleMute();
        muteHeld = micHeld;
        if (Math.hypot(x, z) > 0.22) move(x, z, dt, facing);
      }
      if (input.handedness === "right") {
        room.waveButton(!!input.gamepad.buttons[5]?.pressed);
        const pressed = !!input.gamepad.buttons[4]?.pressed;
        if (castle && pressed && !aHeld) game.swap();
        if (snowy && pressed && !aHeld) weatherButton.click();
        aHeld = pressed;
        if (Math.abs(x) > 0.75 && turnReady) {
          turn((-Math.sign(x) * Math.PI) / 6);
          turnReady = false;
        }
        if (Math.abs(x) < 0.3) turnReady = true;
      }
    }
  } else {
    sprint = keys.has("ShiftLeft") || keys.has("ShiftRight") || pad?.run;
    move(
      (pad?.x || 0) + Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
      (pad?.z || 0) + Number(keys.has("KeyS")) - Number(keys.has("KeyW")),
      dt,
      camera.quaternion,
    );
    pad?.tick();
    if (castle && keys.has("KeyF")) shoot(undefined, undefined, false, true);
  }
  simulate?.(dt, time, rig.position);
  room.frame(dt, time);
  game?.step(time, dt, room, motion);
  renderer.render(scene, camera);
  if (castle && !renderer.xr.isPresenting) game.drawHands();
});
window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const enter = document.querySelector("#enter");
async function check() {
  if (!isSecureContext) {
    status.textContent = "Open the HTTPS link on Quest for VR.";
    return;
  }
  const available = await navigator.xr?.isSessionSupported("immersive-vr");
  enter.hidden = !available;
  status.textContent = available
    ? "VR ready"
    : document.body.classList.contains("touch")
      ? "Touch controls ready"
      : "Desktop preview · Open in Quest Browser for VR";
}
check().catch((e) => (status.textContent = e.message));
enter.onclick = async () => {
  closeVideo();
  if (!muted) play();
  enter.disabled = true;
  let session;
  try {
    session = await navigator.xr.requestSession("immersive-vr", {
      requiredFeatures: ["local-floor"],
    });
    frames = 0;
    hands.clear();
    stereo = false;
    turnReady = true;
    start = performance.now();
    await renderer.xr.setSession(session);
  } catch (e) {
    status.textContent = e.name + " · " + e.message;
    await session?.end().catch(() => {});
  } finally {
    enter.disabled = false;
  }
};
if (castle) {
  camera.rotation.x = pitch = -0.019;
  document.body.classList.add("siege");
  document.title = "Blackthorn · Quest Lab";
  document
    .querySelector("#extras")
    .append(document.querySelector("#audioTools"));
  document.querySelector("h1").textContent = "Blackthorn";
  document.querySelector("#panel p").innerHTML =
    '<a href="?winter">Winter tower</a> &nbsp; · &nbsp; <a href="?garden">Garden</a>';
  document.querySelector("#hint").textContent =
    "The bridge is safe. Enter quietly. Running and firing draw nearby enemies. Press N or tap the map to find the remaining rooms. Each seal restores health.";
  document.querySelector("#score").hidden = false;
  document.querySelector("#controls").hidden = false;
  document.querySelector("#music").textContent = "Castle ambience";
  document.querySelector("#fold").hidden = false;

  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.repeat) return;
    if (e.code === "KeyV") {
      if (document.pointerLockElement) document.exitPointerLock();
      else document.querySelector("#fold").click();
    }
  });
  document.querySelector("#cross").hidden = false;
} else if (!snowy) {
  document.querySelector("#hint").textContent =
    "WASD or left stick to move. Drag or use right stick to turn. Click or trigger shapes to change color.";
  document.querySelector("#panel p").innerHTML =
    'Floating garden · <a style="color:white" href="?winter">Winter scene</a>';
}

const spaceLink = document.createElement("a");
spaceLink.href = "/space/";
spaceLink.textContent = "Black hole";
spaceLink.style.color = "inherit";
document.querySelector("#panel p").append(" · ", spaceLink);
const kingdomLink = spaceLink.cloneNode();
kingdomLink.href = "/eldrath/";
kingdomLink.textContent = "Eldrath";
document.querySelector("#panel p").append(" · ", kingdomLink);

const music = new Audio(castle ? "./keep/gloom.mp3" : "./winter.mp3"),
  button = document.querySelector("#music");
music.loop = true;
music.volume = 0.38;
let muted = false;
function play() {
  closeVideo();
  music
    .play()
    .then(() => (button.textContent = "Pause music"))
    .catch(() => (button.textContent = "Play music"));
}
button.onclick = () => {
  muted = !music.paused;
  if (muted) {
    music.pause();
    button.textContent = "Play music";
  } else play();
};
canvas.addEventListener(
  "pointerdown",
  () => {
    if (!muted) play();
  },
  { once: true },
);
window.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") return;
  if (e.code === "KeyM" && !e.repeat) button.click();
  if (!muted && music.paused) play();
});
let atGate = false;
const jump = document.querySelector("#gate");
jump.hidden = !snowy;
jump.onclick = () => {
  reset();
  atGate = true;
  const [x, z] = world(
    [0, 1.25, -1.25, 2.45, -2.45, 0][room.slot],
    room.slot === 5 ? 7.6 : 6.1,
  );
  rig.position.set(x, height(x, z), z);
  yaw = -0.52;
  camera.rotation.set(0, yaw, 0, "YXZ");
  if (!muted) play();
};
const player = document.querySelector("#player"),
  youtube = document.querySelector("#youtube"),
  file = document.querySelector("#file");
function closeVideo() {
  player.querySelector("iframe")?.remove();
  player.hidden = true;
  youtube.textContent = "YouTube music";
}
youtube.onclick = () => {
  if (!player.hidden) {
    closeVideo();
    return;
  }
  music.pause();
  muted = true;
  button.textContent = "Play local music";
  const iframe = document.createElement("iframe");
  iframe.src =
    "https://www.youtube.com/embed/eaUHzJkUNi4?playsinline=1&loop=1&playlist=eaUHzJkUNi4";
  iframe.title = "Winter soundtrack on YouTube";
  iframe.style.cssText = "width:100%;height:215px;border:0";
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  player.append(iframe);
  player.hidden = false;
  youtube.textContent = "Close YouTube";
};
document.querySelector("#choose").onclick = () => file.click();
file.onchange = () => {
  const audio = file.files[0];
  if (!audio) return;
  closeVideo();
  if (music.src.startsWith("blob:")) URL.revokeObjectURL(music.src);
  music.src = URL.createObjectURL(audio);
  muted = false;
  play();
};
