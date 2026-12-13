import { pulse, animatePulse } from "./pulse.js";
import * as T from "./vendor/three.module.min.js";
import { mergeGeometries } from "./vendor/BufferGeometryUtils.js";
export const coats = [
  0x297581, 0xba4936, 0x765598, 0x486335, 0xc38228, 0x4262ad,
];
const up = new T.Vector3(0, 1, 0),
  cloth = new T.MeshLambertMaterial({ vertexColors: true });
const sphere = new T.SphereGeometry(1, 12, 9),
  tube = new T.CylinderGeometry(0.89, 1, 1, 10);
const cache = new Map();
function segment(parent, key, color) {
  const geo = key === "ball" ? sphere : tube;
  if (!cache.has(color)) cache.set(color, new T.MeshLambertMaterial({ color }));
  const o = new T.Mesh(geo, cache.get(color));
  parent.add(o);
  return o;
}
// Rigid details are combined to keep the number of draws down.
function outfit(parent) {
  const parts = [];
  return {
    add(shape, c, x, y, z, w, h, d) {
      const g = shape.clone().scale(w, h, d).translate(x, y, z),
        colors = [];
      const color = new T.Color(c);
      for (let i = 0; i < g.attributes.position.count; i++)
        colors.push(color.r, color.g, color.b);
      g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      parts.push(g);
    },
    finish() {
      const m = new T.Mesh(mergeGeometries(parts), cloth);
      parent.add(m);
      return m.geometry;
    },
  };
}
function nameplate(name, color) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#101c2cee";
  ctx.beginPath();
  ctx.roundRect(4, 5, 504, 102, 40);
  ctx.fill();
  ctx.fillStyle = "#" + color.toString(16).padStart(6, "0");
  ctx.beginPath();
  ctx.arc(48, 56, 21, 0, 7);
  ctx.fill();
  ctx.fillStyle = "white";
  ctx.font = "bold 54px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(name, 281, 55, 394);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  );
  s.position.y = 1.99;
  return s;
}
const axis = new T.Vector3();
function link(mesh, from, to, r) {
  axis.subVectors(to, from);
  mesh.position.lerpVectors(from, to, 0.5);
  mesh.scale.set(r, axis.length() + 0.045, r);
  mesh.quaternion.setFromUnitVectors(up, axis.normalize());
}
export function person(scene, player, makeLabel = nameplate, castle = false) {
  const root = new T.Group(),
    head = new T.Group(),
    coat = coats[player.slot],
    boot = 0x392922,
    pants = 0x293044;
  const face = [0xb97953, 0xefbb90, 0xb77149, 0x824a32, 0xe0a47a, 0xc38860][
    player.slot
  ];
  scene.add(root);
  root.add(head);
  head.position.y = 1.6;
  const label = makeLabel(player.name, coat);
  root.add(label);
  const body = outfit(root),
    features = outfit(head);
  body.add(tube, coat, 0, 1.09, 0, 0.232, 0.59, 0.157);
  body.add(sphere, coat, 0, 1.34, 0, 0.257, 0.116, 0.157);
  body.add(tube, boot, 0, 1.01, 0, 0.234, 0.058, 0.162);
  body.add(tube, 0xebe1c6, 0, 1.444, 0, 0.164, 0.1, 0.152);
  body.add(tube, 0xd9bb82, -0.093, 1.307, -0.137, 0.046, 0.225, 0.028);
  for (let i = 0; i < 4; i++)
    body.add(sphere, 0xcfa970, 0, 1.31 - i * 0.085, -0.15, 0.013, 0.013, 0.013);
  features.add(sphere, face, 0, -0.02, 0, 0.106, 0.14, 0.115);
  features.add(sphere, face, 0, -0.032, -0.112, 0.018, 0.024, 0.023);
  features.add(sphere, 0x743d33, 0, -0.072, -0.098, 0.03, 0.006, 0.007);
  features.add(sphere, coat, 0, 0.087, 0.008, 0.122, 0.098, 0.128);
  features.add(tube, 0x293044, 0, 0.055, 0, 0.129, 0.052, 0.134);
  features.add(sphere, 0xe7dfd2, 0, 0.191, 0, 0.038, 0.034, 0.038);
  const limbs = [];
  let stormcoil,
    equipped = 0,
    raised = 0;
  for (const side of [-1, 1]) {
    features.add(
      sphere,
      0x231c1a,
      side * 0.042,
      0.002,
      -0.106,
      0.011,
      0.013,
      0.01,
    );
    features.add(sphere, face, side * 0.104, -0.022, 0, 0.018, 0.035, 0.023);
    const leg = new T.Group();
    root.add(leg);
    leg.position.set(side * 0.11, 0.85, 0);
    const foot = outfit(leg);
    foot.add(tube, pants, 0, -0.34, 0, 0.089, 0.666, 0.096);
    foot.add(tube, boot, 0, -0.668, 0, 0.095, 0.245, 0.104);
    foot.add(sphere, boot, 0, -0.773, -0.051, 0.095, 0.079, 0.159);
    const hand = segment(root, "ball", boot);
    hand.position.set(side * 0.28, 0.81, 0);
    if (castle && side === 1) {
      stormcoil = pulse();
      stormcoil.scale.set(1 / 0.062, 1 / 0.087, 1 / 0.067);
      stormcoil.position.y = 0.9;
      hand.add(stormcoil);
    }
    hand.scale.set(0.062, 0.087, 0.067);
    limbs.push({
      side,
      leg,
      shoe: foot.finish(),
      hand,
      upper: segment(root, "tube", coat),
      lower: segment(root, "tube", coat),
      shoulder: new T.Vector3(side * 0.218, 1.345, 0),
      elbow: new T.Vector3(),
    });
  }
  const geo = [body.finish(), features.finish(), ...limbs.map((l) => l.shoe)];
  let phase = 0,
    pace = 0;
  const goal = new T.Vector3(...player.pose.slice(0, 3)),
    target = new T.Vector3();
  root.position.copy(goal);
  root.position.y = player.pose[11];
  root.rotation.y = player.pose[3];
  return {
    root,
    name: player.name,
    receive(next) {
      player = next;
      goal.fromArray(player.pose);
    },
    animate(dt, t, eye) {
      const a = 1 - Math.exp(-dt * 10),
        p = player.pose;
      const distance = Math.hypot(
        root.position.x - goal.x,
        root.position.z - goal.z,
      );
      if (distance > 4) root.position.copy(goal);
      root.position.x += (goal.x - root.position.x) * a;
      root.position.z += (goal.z - root.position.z) * a;
      const gap = p[3] - root.rotation.y;
      root.rotation.y += Math.atan2(Math.sin(gap), Math.cos(gap)) * a;
      head.rotation.x += (p[4] - head.rotation.x) * a;
      const h = T.MathUtils.clamp(p[1] - p[11], 1.03, 1.95);
      root.position.y += (goal.y - h - root.position.y) * a;
      root.scale.y = h / 1.6;
      const range = Math.hypot(
        root.position.x - eye.x,
        root.position.z - eye.z,
      );
      root.visible = range > 0.4;
      const width = T.MathUtils.clamp(range * 0.14, 0.76, 2.8);
      label.scale.set(width, (width * 0.219) / root.scale.y, 1);
      pace += (Math.min(1, distance * 7) - pace) * a;
      phase += dt * 6.9;
      const airborne = castle
        ? T.MathUtils.smoothstep(root.position.y, 0, 0.55)
        : 0;
      const stride = pace * (1 - airborne);
      const bob = stride * Math.cos(2 * phase) * 0.033;
      const sway = stride * Math.sin(phase) * 0.048;
      if (stormcoil) {
        if (equipped !== (p[12] ?? 0)) {
          const wrist = stormcoil.parent;
          wrist.remove(stormcoil);
          equipped = p[12] ?? 0;
          stormcoil = pulse(equipped);
          stormcoil.scale.set(1 / 0.062, 1 / 0.087, 1 / 0.067);
          stormcoil.position.y = 0.9;
          wrist.add(stormcoil);
        }
        raised += ((p[13] || 0) - raised) * a;
        stormcoil.rotation.x = raised * 0.93;
        animatePulse(stormcoil, Infinity, dt);
      }
      for (const { leg, side, shoulder, elbow, hand, upper, lower } of limbs) {
        const swing = side * stride * Math.sin(phase);
        leg.rotation.x = swing * 0.43 + side * airborne * 0.34;
        const i = side < 0 ? 5 : 8;
        // Horizontal hand offsets and wrist height are body-local.
        if (player.waving && side === 1)
          target.set(0.44 + 0.14 * Math.sin(t * 0.014), 1.85, -0.14);
        else if (p[i + 1] > 0)
          target.set(p[i], p[i + 1] / root.scale.y, p[i + 2]);
        else if (castle && !player.waving && !p[6] && !p[9]) {
          // Desktop and touch have no tracked wrists. Move both hands together.
          const support = side < 0;
          target.set(
            (support ? 0.065 : 0.145) + sway,
            1.22 + bob + 0.055 * airborne + raised * (support ? 0.245 : 0.072),
            support ? -0.535 + raised * 0.11 : -0.315,
          );
          if (support && equipped === 1)
            target.set(-0.28, 0.81, 0.235 * swing - 0.045);
        } else if (castle && side === 1) target.set(0.26, 1.23, -0.45);
        else target.set(side * 0.28, 0.81, 0.235 * swing - 0.045);
        hand.position.lerp(target, a);
        elbow.lerpVectors(shoulder, hand.position, 0.5);
        elbow.x += side * 0.091;
        elbow.z += 0.115;
        if (player.waving && side === 1) elbow.set(0.51, 1.51, -0.076);
        link(upper, shoulder, elbow, 0.086);
        link(lower, elbow, hand.position, 0.074);
      }
    },
    dispose() {
      scene.remove(root);
      geo.forEach((g) => g.dispose());
      label.material.map.dispose();
      label.material.dispose();
    },
  };
}
