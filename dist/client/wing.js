import * as T from "./vendor/three.module.min.js";
import { chambers, hallEnd, northWall, archHalfWidth } from "./chambers.js";

// Reuse the castle's materials. Each chamber compiles into a few batches that
// can be hidden independently of the courtyard and the other chambers.
export function northWing(scene, kit) {
  const {
    box,
    drum,
    put,
    arch,
    flush,
    wall,
    floor,
    lit,
    detail,
    brass,
    rock,
    slate,
    edge,
  } = kit;
  const parts = [];
  const light = new T.PointLight(0xff6326, 0, 12, 1.6);
  scene.add(light);
  let previousHalf = 12;
  for (const room of chambers) {
    const { half, depth, front, center, theme, color, pillars, pillarX, seal } =
      room;
    const root = new T.Group();
    root.name = room.name;
    scene.add(root);
    const width = half * 2,
      span = Math.max(half, previousHalf) - archHalfWidth;
    previousHalf = half;
    box(0, -0.27, center, width, 0.54, depth, 0xbabcce, floor);
    box(0, 11.5, center, width, 1, depth, slate);
    box(0, 0.012, center, 4, 0.022, depth, 0x281e32);
    for (const s of [-1, 1]) {
      box(s * (half + 0.5), 5.5, center, 1, 11, depth, rock, wall);
      box(s * 1.94, 0.032, center, 0.055, 0.02, depth, brass);
      box(s * 2.08, 0.025, center, 0.032, 0.015, depth, color, lit);
      box(
        s * (archHalfWidth + span / 2),
        5.5,
        front,
        span,
        11,
        1.2,
        rock,
        wall,
      );
      box(s * (archHalfWidth + 0.24), 2.25, front, 0.48, 4.5, 1.3, edge);
      for (const z of pillars) {
        drum(s * pillarX, 5.5, z, 0.57, 11, edge, wall);
        for (const y of [0.3, 1.35, 7.7, 10.5])
          drum(s * pillarX, y, z, 0.83, 0.32, brass);
        for (const y of [1.62, 7.45])
          drum(s * pillarX, y, z, 0.64, 0.1, color, lit);
      }
      for (let j = -2; j <= 2; j++) {
        const x = s * (half - 0.6),
          z = center + (depth * j) / 5;
        box(x, 0.5, z, 1.2, 1, depth / 5, slate);
        if (theme === "forge") {
          // Recessed furnace mouths and iron grilles.
          box(x, 2.24, z, 1.04, 2.65, 2.7, 0x471b1a);
          box(x - s * 0.54, 2.04, z, 0.065, 1.88, 2.16, color, lit);
          for (let k = -3; k <= 3; k++)
            box(x - s * 0.63, 2.05, z + k * 0.31, 0.13, 2.12, 0.09, 0x24212b);
          for (const y of [1.19, 2.91, 3.65])
            box(x - s * 0.6, y, z, 0.3, 0.13, 2.73, brass);
          drum(x, 7.15, z, 0.83, 7, 0x453637, detail, 0.52, 8);
        } else if (theme === "well") {
          // Clusters of faceted ice around a luminous channel.
          box(x, 1.03, z, 1.18, 0.04, depth / 5, color, lit);
          for (let k = -1; k <= 1; k++) {
            const h = 2.7 + 1.7 * Math.cos(k * 2 + j);
            put(
              new T.OctahedronGeometry(1)
                .scale(0.42, h, 0.58)
                .rotateX(k * 0.21),
              k === 0 ? lit : detail,
              k === 0 ? color : 0x5087a1,
              x,
              1 + h * 0.72,
              z + k * 1.1,
            );
          }
        } else {
          box(x, 4.8, z, 0.54, 7.6, depth / 5 - 0.24, 0x14142b);
          for (let k = 0; k < 12; k++)
            put(
              new T.OctahedronGeometry(k % 4 === 0 ? 0.11 : 0.054),
              lit,
              k % 3 ? color : 0xffecb0,
              x - s * 0.38,
              1.9 + ((k * 13 + j * 5 + 10) % 18) / 3,
              z + Math.sin(k * 19 + j) * 1.47,
            );
        }
      }
    }
    // The entrance of each room is the exit of the previous one.
    arch(0, front, 4.5, archHalfWidth, 1.2);
    box(0, 9.25, front, archHalfWidth * 2, 3.5, 1.2, rock, wall);
    if (front === hallEnd) box(0, 13.5, front, 24, 5, 1.2, rock, wall);
    if (room.back === northWall)
      box(0, 5.5, northWall - 0.6, width, 11, 1.2, rock, wall);
    for (const z of pillars) arch(0, z, 7.8, Math.min(pillarX - 0.5, 7), 0.56);
    const ring = (r, t) => new T.TorusGeometry(r, t, 6, 48);
    for (const r of [1.16, 1.54])
      put(ring(r, 0.032).rotateX(-Math.PI / 2), lit, color, 0, 0.07, seal);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      box(
        1.35 * Math.sin(a),
        0.07,
        seal + 1.35 * Math.cos(a),
        0.12,
        0.025,
        0.32,
        brass,
        detail,
        a,
      );
    }
    // An overhead device gives each room a distinct landmark.
    if (theme === "stars") {
      for (let k = 0; k < 5; k++)
        put(
          ring(2.2 + 0.28 * k, 0.066)
            .rotateX(k * 0.87)
            .rotateY(k * 0.62),
          detail,
          brass,
          0,
          6.8,
          center,
        );
      put(new T.IcosahedronGeometry(1.1, 1), lit, color, 0, 6.8, center);
    } else {
      for (const r of [1.7, 2.2, 2.55])
        put(
          ring(r, 0.09).rotateX(-Math.PI / 2),
          r === 2.2 ? lit : detail,
          r === 2.2 ? color : brass,
          0,
          6.1,
          center,
        );
      for (let j = 0; j < 10; j++) {
        const x = 2.2 * Math.sin((j * Math.PI) / 5),
          z = center + 2.2 * Math.cos((j * Math.PI) / 5);
        drum(x, 8.5, z, 0.04, 5, brass);
        put(
          new T.OctahedronGeometry(0.24).scale(1, 2.6, 1),
          lit,
          color,
          x,
          5.68,
          z,
        );
      }
    }
    flush(root);
    const beacon = new T.Mesh(
      new T.OctahedronGeometry(0.32).scale(1, 1.65, 1),
      new T.MeshBasicMaterial({ color }),
    );
    beacon.position.set(0, 1.18, seal);
    root.add(beacon);
    parts.push({ root, beacon, room });
  }
  return (t, eye, seals = []) => {
    let distance = 14;
    light.intensity = 0;
    parts.forEach(({ root, beacon, room }, i) => {
      root.visible = Math.abs(eye.z - room.center) < 72 + room.depth / 2;
      if (!root.visible) return;
      beacon.rotation.y = t * 0.0016;
      beacon.position.y = seals[i] ? 3.7 : 1.18 + 0.11 * Math.sin(t * 0.002);
      beacon.material.color.setHex(seals[i] ? 0xffe798 : room.color);
      const dz = Math.abs(eye.z - room.seal);
      if (dz < distance) {
        distance = dz;
        light.color.setHex(room.color);
        light.position.set(0, 3.5, room.seal);
        light.intensity = (seals[i] ? 45 : 26) * Math.min(1, (14 - dz) / 5);
      }
    });
  };
}
