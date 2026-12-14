import * as THREE from "../vendor/three.module.min.js";
import { trace, vertexShader, fragmentShader } from "./lens.js";

const find = (id) => document.getElementById(id);
const canvas = document.querySelector("canvas");
const status = find("status");
const vr = find("vr");
const touch = matchMedia("(pointer: coarse)").matches;
if (touch) find("help").textContent = "Drag to look  ·  Pinch to zoom";

async function start() {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    powerPreference: "high-performance",
  });
  const xr = renderer.xr;
  xr.enabled = true;
  xr.setFramebufferScaleFactor(0.9);
  xr.setFoveation(0.55);
  xr.setReferenceSpaceType("local");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(54, 1, 0.05, 20);
  const rig = new THREE.Group();
  rig.position.y = 1.6;
  rig.add(camera);
  scene.add(rig);
  camera.rotation.order = "YXZ";

  const loader = new THREE.TextureLoader();
  const [sky, gas] = await Promise.all(
    ["sky.webp", "gas.webp"].map((file) => loader.loadAsync(file)),
  );
  sky.wrapS = gas.wrapS = gas.wrapT = THREE.RepeatWrapping;
  const uniforms = {
    paths: { value: trace() },
    sky: { value: sky },
    gas: { value: gas },
    clock: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(4, 32, 20), mat);
  sphere.frustumCulled = false;
  scene.add(sphere);

  let zoom = 1,
    timer;
  function resize() {
    if (xr.isPresenting) return;
    const scale = Math.min(
      devicePixelRatio,
      2,
      Math.sqrt(2700000 / (innerWidth * innerHeight)),
    );
    renderer.setPixelRatio(scale);
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = Math.min(103, 54 / Math.min(1, camera.aspect ** 0.8));
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }
  function reset() {
    rig.rotation.y = 0;
    camera.position.set(0, 0, 0);
    camera.rotation.set(0, 0, 0);
    zoom = 1;
    resize();
  }
  function reveal() {
    document.body.classList.remove("quiet");
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (
        !document.querySelector(
          "button:focus-visible, a:focus-visible, button:hover, a:hover",
        ) &&
        status.hidden && vr.hidden
      )
        document.body.classList.add("quiet");
    }, 5500);
  }
  function magnify(scale) {
    zoom = THREE.MathUtils.clamp(zoom * scale, 0.65, 3);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }
  const pointers = new Map();
  function span() {
    const [a, b] = pointers.values();
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
  };
  canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId);
  canvas.onpointermove = (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev || xr.isPresenting) return;
    const gap = pointers.size === 2 && span();
    pointers.set(e.pointerId, e);
    if (gap) magnify(span() / gap);
    if (pointers.size === 1) {
      const speed =
        (2 * Math.tan((camera.fov * Math.PI) / 360)) / innerHeight / zoom;
      camera.rotation.y += (e.clientX - prev.clientX) * speed;
      camera.rotation.x = THREE.MathUtils.clamp(
        camera.rotation.x + (e.clientY - prev.clientY) * speed,
        -Math.PI / 2,
        Math.PI / 2,
      );
    }
  };
  canvas.onwheel = (e) => magnify(Math.exp(-e.deltaY * 0.001));
  find("center").onclick = reset;
  const full = find("full");
  full.hidden = !document.fullscreenEnabled;
  full.onclick = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
  window.addEventListener("keydown", (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === "KeyR") reset();
    if (e.code === "KeyF" && !full.hidden) full.click();
  });
  window.addEventListener("resize", resize);
  for (const name of [
    "pointermove",
    "pointerdown",
    "keydown",
    "wheel",
    "focusin",
  ])
    window.addEventListener(name, reveal);

  let align = false;
  const heading = new THREE.Euler(0, 0, 0, "YXZ");
  const orientation = new THREE.Quaternion();
  xr.addEventListener("sessionend", () => {
    reset();
    reveal();
  });
  vr.onclick = async () => {
    vr.disabled = true;
    let session;
    try {
      session = await navigator.xr.requestSession("immersive-vr");
      reset();
      align = true;
      session.addEventListener("select", () => {
        align = true;
      });
      await xr.setSession(session);
      status.hidden = true;
    } catch {
      if (session) await session.end().catch(() => {});
      status.textContent =
        "Unable to start VR. Allow immersive access in Quest Browser and try again.";
      status.hidden = false;
    } finally {
      vr.disabled = false;
    }
  };
  if (navigator.xr)
    navigator.xr
      .isSessionSupported("immersive-vr")
      .then((ok) => {
        vr.hidden = !ok;
        if (ok) reveal();
      })
      .catch(() => {});

  reset();
  status.hidden = true;
  reveal();
  let last;
  renderer.setAnimationLoop((time, frame) => {
    // Face the hole on entry or a controller click. Never force pitch or roll.
    if (frame && align) {
      const pose = frame.getViewerPose(xr.getReferenceSpace());
      if (pose) {
        orientation.copy(pose.transform.orientation);
        rig.rotation.y = -heading.setFromQuaternion(orientation, "YXZ").y;
        align = false;
      }
    }
    if (last !== undefined)
      uniforms.clock.value += Math.min(0.1, Math.max(0, time - last) / 1000);
    last = time;
    renderer.render(scene, camera);
  });
}
start().catch((err) => {
  console.error(err);
  status.textContent =
    "Couldn’t open the space scene. Check your connection and WebGL 2 support, then reload.";
});
