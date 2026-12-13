import * as T from "./vendor/three.module.min.js";
import { mergeGeometries } from "./vendor/BufferGeometryUtils.js";
import { weapons } from "./arsenal.js";
import { animatePulse, pulse } from "./pulse.js";

// The off-hand braces the crystal housing. Build both gauntlets as one mesh
// in prop space, with a continuous cuff from each palm past the view edge.
function gauntlet(left) {
  const parts = [],
    axis = new T.Vector3(0, 1, 0);
  const hide = 0x54352e,
    seam = 0x231b22,
    brass = 0xc88a47,
    steel = 0x435873,
    coat = 0x202d45;
  function add(g, color) {
    const c = new T.Color(color);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(g);
  }
  function pad(x, y, z, w, h, d, color, angle = 0) {
    add(
      new T.SphereGeometry(1, 12, 8)
        .scale(w, h, d)
        .rotateZ(angle)
        .translate(x, y, z),
      color,
    );
  }
  function sleeve(start, end) {
    const a = new T.Vector3(...start),
      b = new T.Vector3(...end);
    const q = new T.Quaternion().setFromUnitVectors(
      axis,
      b.clone().sub(a).normalize(),
    );
    function band(from, to, r1, r2, color) {
      const p = a.clone().lerp(b, (from + to) / 2);
      add(
        new T.CylinderGeometry(r2, r1, (to - from) * a.distanceTo(b), 12)
          .applyQuaternion(q)
          .translate(p.x, p.y, p.z),
        color,
      );
    }
    band(0, 1, 0.052, 0.102, coat);
    band(0, 0.15, 0.052, 0.061, seam);
    band(0.13, 0.51, 0.067, 0.085, steel);
    for (const i of [0.13, 0.19, 0.4, 0.49]) {
      const r = 0.065 + i * 0.049;
      band(i, i + 0.024, r, r, brass);
    }
    for (let i = 0.54; i < 0.9; i += 0.11)
      band(i, i + 0.073, 0.058 + i * 0.05, 0.054 + i * 0.05, seam);
  }
  if (left) {
    sleeve([-0.088, -0.114, -0.214], [-0.51, -0.34, 0.066]);

    pad(-0.06, -0.092, -0.231, 0.066, 0.058, 0.085, hide);
    pad(-0.085, -0.085, -0.223, 0.049, 0.047, 0.066, seam);
    for (let i = 0; i < 4; i++) {
      const z = -0.28 + i * 0.031;
      pad(-0.047, -0.127, z, 0.058, 0.029, 0.017, hide, -0.26);
      pad(-0.108, -0.094, z, 0.026, 0.025, 0.014, steel);
      pad(0.012, -0.142, z, 0.041, 0.018, 0.015, seam, 0.34);
    }
    // Raised thumb and overlapping knuckle plates.
    pad(-0.105, -0.049, -0.214, 0.027, 0.056, 0.028, hide, -0.33);
    pad(-0.093, -0.011, -0.246, 0.026, 0.027, 0.055, hide);
    pad(-0.109, -0.004, -0.26, 0.013, 0.022, 0.029, steel);
    pad(-0.118, -0.002, -0.26, 0.006, 0.012, 0.014, brass);
  } else {
    sleeve([0.056, -0.115, 0.04], [0.24, -0.31, 0.25]);
    pad(0.038, -0.096, 0.022, 0.063, 0.072, 0.057, hide);
    pad(0.006, -0.083, 0.052, 0.059, 0.029, 0.031, seam, -0.37);
    for (let i = 0; i < 4; i++) {
      const y = -0.06 - i * 0.025;
      pad(-0.012, y, -0.022 + i * 0.006, 0.046, 0.016, 0.027, hide);
      pad(-0.042, y, -0.004 + i * 0.006, 0.019, 0.014, 0.024, seam);
    }
  }
  return new T.Mesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.68,
      metalness: 0.18,
    }),
  );
}

// Separate depth pass so walls can't cut through the hands. The same projection
// locates the start of the world-space trail, even on a portrait phone.
export function firstPerson(camera, renderer) {
  const scene = new T.Scene(),
    lens = new T.PerspectiveCamera();
  const grip = new T.Group();
  const props = weapons.map((_, id) => pulse(id));
  const support = gauntlet(true),
    palm = gauntlet(false);
  let prop = props[0],
    selected = 0,
    lift = 0;
  grip.add(support, palm);
  grip.add(prop);
  const key = new T.DirectionalLight(0xffe2b9, 2.7);
  key.position.set(-3, 4, 2);
  const rim = new T.DirectionalLight(0x63caff, 3.6);
  rim.position.set(1, 2, -4);
  const flare = new T.PointLight(0x45faff, 0, 0.86);
  flare.position.set(-0.16, 0.16, -0.4);
  grip.add(flare);
  scene.add(grip, key, rim, new T.HemisphereLight(0xc8deff, 0x926466, 1.55));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  return {
    origin(out) {
      prop.localToWorld(out.set(0, 0, weapons[selected].tip));
      return camera.localToWorld(out);
    },
    equip(id) {
      if (selected === id) return;
      grip.remove(prop);
      selected = id;
      prop = props[id];

      grip.add(prop);
      flare.color.setHex(weapons[id].color);
    },
    update(t, dt, m, age, reload) {
      lens.projectionMatrix.copy(camera.projectionMatrix);
      const narrow = T.MathUtils.clamp((1.1 - camera.aspect) * 1.45, 0, 1);
      const amount = reduced.matches ? 0.2 : 1;
      const stride = amount * m.pace;
      const swing = Math.sin(m.phase) * stride;
      const rise = Math.cos(2 * m.phase) * stride;
      const breath = Math.sin(t * 0.002) * 0.003 * amount;
      grip.scale.setScalar(1 - 0.18 * narrow);
      grip.position.set(
        0.204 -
          narrow * 0.15 +
          0.014 * swing -
          amount * (m.lean * 0.022 + m.turn * 0.032),
        -0.19 +
          narrow * 0.02 +
          breath +
          0.008 * rise -
          0.009 * stride +
          amount * (0.023 * m.tilt - 0.005 * m.velocity - 0.036 * m.landing),
        -0.495 - narrow * 0.08 + 0.009 * rise,
      );
      grip.rotation.set(
        0.015 - 0.014 * stride + amount * (0.025 * m.tilt - 0.054 * m.landing),
        0.222 - narrow * 0.144 + amount * 0.042 * m.turn,
        -0.045 + 0.031 * swing + amount * (0.083 * m.lean - 0.051 * m.turn),
      );
      // Keep the center clear. Firing immediately brings the prop back down.
      const running = m.sprint && !reload && age > 190;
      lift = age < 110 ? 0 : T.MathUtils.damp(lift, running ? 1 : 0, 13, dt);
      const raise = lift * (reduced.matches ? 0.38 : 1);
      const dip = Math.sin(Math.PI * reload) * amount;
      grip.position.x += raise * (0.054 - 0.026 * narrow);
      grip.position.y += 0.026 * raise + 0.086 * dip;
      grip.rotation.x += raise * 0.96 + 0.12 * dip;
      grip.rotation.y -= raise * 0.39;
      grip.rotation.z += 0.29 * raise - 0.33 * dip;
      grip.rotation.y += dip * 0.18;
      // Release the foregrip, reach below the frame, bring up a glowing
      // replacement and follow it into the socket before returning to rest.
      const reach =
        T.MathUtils.smoothstep(reload, 0, 0.16) *
        (1 - T.MathUtils.smoothstep(reload, 0.76, 1));
      const liftCell =
        T.MathUtils.smoothstep(reload, 0.14, 0.34) *
        (1 - T.MathUtils.smoothstep(reload, 0.39, 0.75));
      support.visible = selected !== 1 || reload > 0;
      support.position.set(
        -0.055 * reach - 0.174 * liftCell,
        0.048 * reach - 0.24 * liftCell,
        0.12 * reach,
      );
      if (selected === 1) support.position.y -= 0.38 * (1 - reach);
      support.rotation.z = -0.21 * liftCell;
      animatePulse(prop, age, dt, reload);
      palm.position.z = prop.position.z;
      prop.rotation.x = Math.max(0, 1 - age / 108) ** 2 * 0.052 * amount;
      flare.intensity = 0.026 + 0.54 * Math.max(0, 1 - age / 95);
    },
    draw() {
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(scene, lens);
      renderer.autoClear = auto;
    },
  };
}
