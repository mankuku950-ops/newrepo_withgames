import { clips } from "./clips.js";
import { riseTime } from "./siege.js";
const priority = new Set([
  "pain",
  "gasp",
  "dying",
  "release",
  "seat",
  "cock",
  "reload",
  "hurt",
]);

// Only a handful of voices can be active, even in a busy multiplayer room.
export function mixer(ctx, bank) {
  const output = ctx.createGain(),
    limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -13;
  limiter.knee.value = 6;
  limiter.ratio.value = 7;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.14;
  const master = ctx.createGain();
  master.gain.value = 0.55;
  output.connect(limiter).connect(master).connect(ctx.destination);
  const voices = new Set();
  let x = 0,
    z = 0,
    rx = 1,
    rz = 0;
  function place(v) {
    if (!v.at) return;
    const dx = v.at.x - x,
      dz = v.at.z - z;
    const distance = Math.hypot(dx, dz);
    const pan = (dx * rx + dz * rz) / Math.max(1, distance);
    const level = v.volume / (1 + Math.max(0, distance - 1.6) * 0.17);
    v.pan.pan.setTargetAtTime(
      Math.max(-0.95, Math.min(0.95, pan)),
      ctx.currentTime,
      0.018,
    );
    v.gain.gain.setTargetAtTime(level, ctx.currentTime, 0.022);
  }
  function remove(v) {
    if (!voices.delete(v)) return;
    v.source.disconnect();
    v.gain.disconnect();
    v.pan?.disconnect();
  }
  return {
    listen(eye, rightX, rightZ) {
      x = eye.x;
      z = eye.z;
      const len = Math.hypot(rightX, rightZ) || 1;
      rx = rightX / len;
      rz = rightZ / len;
      voices.forEach(place);
    },
    play(name, at = null, volume = 0.5, rate = 1) {
      const important = priority.has(name);
      if (voices.size >= 12) {
        if (
          !important &&
          !["lunge", "pulse", "shriek", "roar", "alarm"].includes(name)
        )
          return;
        const oldest = Array.from(voices).find((v) => !v.important);
        if (!oldest) return;
        oldest.source.stop();
        remove(oldest);
      }
      const source = ctx.createBufferSource(),
        gain = ctx.createGain();
      source.buffer = bank;
      source.playbackRate.value = rate;
      const pan = at ? ctx.createStereoPanner() : null;
      source.connect(gain);
      if (pan) gain.connect(pan).connect(output);
      else gain.connect(output);
      const v = { at, source, gain, pan, volume, important };
      gain.gain.value = at ? 0 : volume;
      place(v);
      voices.add(v);
      source.onended = () => remove(v);
      const clip = clips[name];
      source.start(ctx.currentTime, clip.offset, clip.duration);
    },
    mute(muted) {
      output.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.01);
    },
  };
}

export function effects() {
  const button = document.querySelector("#effects");
  button.hidden = false;
  const url = new URL("./keep/storm.wav", import.meta.url);
  let ctx,
    bus,
    failed = false,
    muted = false,
    lastUpdate = -Infinity;
  try {
    muted = localStorage.getItem("blackthorn-muted") === "yes";
  } catch {}
  // Fetch during scene loading. AudioContext resumes only on a user gesture.
  const preload = () =>
    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .catch(() => null);
  const pending = [];
  let bytes = muted ? null : preload(),
    firstPulse = 0;
  function label() {
    button.textContent = failed
      ? "Retry effects"
      : muted
        ? "Effects off"
        : "Effects on";
    button.setAttribute("aria-pressed", String(!muted && !failed));
  }
  function unlock() {
    if (muted || failed) return;
    try {
      if (!ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        ctx = new Audio({ latencyHint: "interactive" });
        (bytes ?? preload())
          .then((b) => {
            if (!b) throw Error("Effects unavailable");
            return ctx.decodeAudioData(b);
          })
          .then((bank) => {
            bytes = null;
            bus = mixer(ctx, bank);
            bus.mute(muted);
            for (const event of pending.splice(0))
              if (!muted && performance.now() - event.t < 600)
                bus.play(...event.args);
            if (firstPulse && performance.now() - firstPulse < 160 && !muted)
              bus.play("pulse", null, 0.53);
          })
          .catch(fail);
      }
      if (ctx.state !== "running") ctx.resume().catch(() => {});
    } catch {
      fail();
    }
  }
  function fail() {
    failed = true;
    bytes = null;
    ctx?.close().catch(() => {});
    ctx = bus = null;
    label();
  }
  label();
  for (const key of ["pointerdown", "keydown", "touchend", "click"])
    window.addEventListener(key, unlock, { capture: true, passive: true });
  button.onclick = () => {
    if (failed) failed = false;
    else muted = !muted;
    try {
      localStorage.setItem("blackthorn-muted", muted ? "yes" : "no");
    } catch {}
    label();
    unlock();
    bus?.mute(muted);
  };
  return {
    unlock,
    listen(time, eye, camera) {
      if (!bus || muted || time - lastUpdate < 35) return;
      lastUpdate = time;
      const matrix = camera.matrixWorld.elements;
      bus.listen(eye, matrix[0], matrix[2]);
    },
    play(name, at, volume, rate = 1) {
      if (!bus && !muted && priority.has(name)) {
        if (pending.length >= 5) pending.shift();
        pending.push({ args: [name, at, volume, rate], t: performance.now() });
      }
      if (!bus && name === "pulse" && !at && !muted)
        firstPulse = performance.now();
      if (!muted && bus && ctx.state === "running")
        bus.play(name, at, volume, rate * (0.95 + 0.1 * Math.random()));
    },
  };
}

// A single pending attack gives a warning and keeps crowds from stacking damage.
export function encounters(play, clearPath) {
  const landings = new Map();
  let nextCall = 0,
    lastCall = -1,
    cursor = 0,
    attack = null,
    recover = 0;
  return {
    reset(enemies = []) {
      landings.clear();
      enemies.forEach((m, i) => {
        if (m.landed) landings.set(i, m.landed);
      });
      attack = null;
      recover = nextCall = 0;
      lastCall = -1;
    },
    tick(t, eye, enemies, invincible, roomTime = t) {
      const canReach = (m, r) =>
        m.hp &&
        !m.buried &&
        (!m.opened || roomTime >= m.opened + riseTime) &&
        !m.leap &&
        Math.hypot(m.x - eye.x, m.z - eye.z) < r &&
        clearPath(eye, m);
      let struck = false;
      enemies.forEach((m, i) => {
        if (!m.landed || landings.get(i) === m.landed) return;
        landings.set(i, m.landed);
        if (roomTime - m.landed < 420 && t >= invincible && canReach(m, 1.28))
          struck = true;
      });
      if (struck) {
        attack = null;
        recover = t + 900;
        play("hurt", null, 0.8);
        return true;
      }
      if (attack) {
        const m = enemies[attack.id];
        if (!canReach(m, 1.85) || t < invincible) attack = null;
        else if (t >= attack.due) {
          attack = null;
          if (canReach(m, 1.42)) {
            play("hurt", null, 0.76);
            return true;
          }
        }
      }
      if (!attack && t > invincible && t >= recover) {
        const id = enemies.findIndex((m) => canReach(m, 1.62));
        if (id >= 0) {
          attack = { id, due: t + 360 };
          play("lunge", enemies[id], 0.72);
          recover = t + 810;
          nextCall = t + 1300;
        }
      }
      if (t >= nextCall && !attack) {
        let closest = 19,
          index = -1;
        enemies.forEach((m, i) => {
          if (!m.hp || m.buried) return;
          const d =
            Math.hypot(m.x - eye.x, m.z - eye.z) + (i === lastCall ? 2.5 : 0);
          if (d < closest && clearPath(eye, m)) {
            closest = d;
            index = i;
          }
        });
        if (index < 0) nextCall = t + 350;
        else {
          const m = enemies[index];
          play(
            ["growl", "moan", "rasp"][cursor++ % 3],
            m,
            0.59,
            0.86 + (index % 5) * 0.07,
          );
          lastCall = index;
          nextCall = t + 2200 + Math.random() * 1700;
        }
      }
      return false;
    },
  };
}

// Use distance travelled, including tracked VR movement. Teleports and
// airborne frames can't trigger a burst of footfalls.
export function movementSounds(play) {
  let x,
    z,
    travel = 0,
    air = false,
    left = false,
    stage = 0;
  return (eye, motion, progress, weapon = 0) => {
    const pitch = [0.91, 1.32, 0.74][weapon];
    const d = Math.hypot(x - eye.x, z - eye.z);
    x = eye.x;
    z = eye.z;
    if (air && !motion.height && motion.landing > 0.5) {
      play("land", null, 0.53);
      travel = 0;
    }
    air = motion.height > 0;
    if (!air && d > 0 && d < 0.85) {
      travel += d;
      const stride = motion.sprint ? 0.93 : 0.79;
      if (travel >= stride) {
        travel -= stride;
        left = !left;
        play(
          left ? "stepLeft" : "stepRight",
          null,
          motion.sprint ? 0.61 : 0.46,
          motion.sprint ? 1.1 : 1,
        );
      }
    }
    if (progress === null) stage = 0;
    else {
      if (!stage) {
        play("release", null, 1.12, pitch);
        stage = 1;
      }
      if (progress >= 0.38 && stage === 1) {
        play("draw", null, 0.79, pitch);
        stage = 2;
      }
      if (progress >= 0.69 && stage === 2) {
        play("seat", null, 1.16, pitch);
        stage = 3;
      }
      if (progress >= 0.83 && stage === 3) {
        play("cock", null, 1.07, pitch);
        stage = 4;
      }
    }
  };
}
