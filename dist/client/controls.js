export function castleControls(canvas, look, shoot, immersive, jump) {
  const $ = (id) => document.getElementById(id);
  const pad = $("pad"),
    nub = $("nub"),
    fire = $("fire"),
    run = $("run"),
    aim = $("aim"),
    fold = $("fold");
  const state = { x: 0, z: 0, run: false, fire: false };
  const touch =
    matchMedia("(pointer:coarse)").matches ||
    (navigator.maxTouchPoints > 0 && !matchMedia("(pointer:fine)").matches);
  if (touch) {
    document.body.classList.add("touch");
    fold.textContent = "Menu";
  }
  aim.hidden = false;
  aim.textContent = touch ? "Play with touch" : "Mouse look";
  function foldMenu(hide) {
    document.body.classList.toggle("folded", hide);
    document.activeElement?.blur();
    release();
  }
  fold.onclick = () => foldMenu(!document.body.classList.contains("folded"));
  aim.onclick = async () => {
    foldMenu(true);
    if (!touch && canvas.requestPointerLock) {
      try {
        await canvas.requestPointerLock();
      } catch {
        foldMenu(false);
        aim.textContent = "Mouse lock unavailable · drag to look";
      }
    }
  };
  const locked = () => document.pointerLockElement === canvas;
  document.addEventListener("pointerlockerror", () => {
    foldMenu(false);
    aim.textContent = "Mouse look unavailable · drag to look";
  });
  let drag = null,
    stick = null;
  function release() {
    drag = stick = null;
    state.fire = false;
    state.run = false;
    state.x = state.z = 0;
    run.setAttribute("aria-pressed", "false");
    nub.style.transform = "";
  }
  document.addEventListener("pointerlockchange", () => {
    release();
    if (!locked()) foldMenu(false);
  });
  document.addEventListener("mousemove", (e) => {
    if (locked() && !immersive()) look(e.movementX, e.movementY, 0.0022);
  });
  window.addEventListener("blur", release);
  window.addEventListener("pointerup", (e) => {
    if (e.pointerType === "mouse") state.fire = false;
  });
  canvas.addEventListener("pointerdown", (e) => {
    if (immersive() || e.button !== 0) return;
    if (locked()) {
      state.fire = true;
      shoot();
      return;
    }
    if (drag) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      sx: e.clientX,
      sy: e.clientY,
      moved: false,
      started: performance.now(),
      firing: false,
      touch: e.pointerType === "touch",
    };
  });
  canvas.addEventListener("pointermove", (e) => {
    if (locked() || !drag || drag.id !== e.pointerId || immersive()) return;
    if (
      !drag.moved &&
      Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) <
        (drag.touch ? 7 : 3)
    )
      return;
    drag.moved = true;
    look(e.clientX - drag.x, e.clientY - drag.y, drag.touch ? 0.0042 : 0.003);
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (drag?.id !== e.pointerId) return;
    if (!drag.firing && !drag.moved && !immersive())
      shoot(e.clientX, e.clientY, drag.touch);
    drag = null;
  });
  canvas.addEventListener("pointercancel", () => (drag = null));
  function joystick(e) {
    if (stick !== e.pointerId) return;
    const r = pad.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      z = e.clientY - r.top - r.height / 2;
    const len = Math.max(r.width * 0.34, Math.hypot(x, z));
    state.x = x / len;
    state.z = z / len;
    nub.style.transform =
      "translate(" +
      state.x * r.width * 0.34 +
      "px," +
      state.z * r.height * 0.34 +
      "px)";
  }
  pad.onpointerdown = (e) => {
    if (stick !== null) return;
    stick = e.pointerId;
    pad.setPointerCapture(stick);
    joystick(e);
  };
  pad.onpointermove = joystick;
  pad.onlostpointercapture = () => {
    stick = null;
    state.x = state.z = 0;
    nub.style.transform = "";
  };
  let finger = null;
  fire.onpointermove = (e) => {
    if (!finger || finger.id !== e.pointerId || !state.fire) return;
    look(e.clientX - finger.x, e.clientY - finger.y, 0.0035);
    finger.x = e.clientX;
    finger.y = e.clientY;
  };
  fire.onpointerdown = (e) => {
    finger = { x: e.clientX, y: e.clientY, id: e.pointerId };
    fire.setPointerCapture(e.pointerId);
    state.fire = true;
    shoot(undefined, undefined, true);
  };
  fire.onpointerup =
    fire.onpointercancel =
    fire.onlostpointercapture =
      () => {
        state.fire = false;
        finger = null;
      };
  $("jump").onpointerdown = (e) => {
    if (!immersive() && e.button === 0) jump();
  };
  run.onclick = () => {
    state.run = !state.run;
    run.setAttribute("aria-pressed", String(state.run));
  };
  state.tick = () => {
    if (immersive()) return;
    if (state.fire) shoot(undefined, undefined, touch, true);
    else if (
      drag &&
      !drag.touch &&
      !drag.moved &&
      performance.now() - drag.started >= 175
    ) {
      shoot(drag.x, drag.y, false, drag.firing);
      drag.firing = true;
    }
  };
  state.release = release;
  return state;
}
