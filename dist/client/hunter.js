import * as T from "./vendor/three.module.min.js";
import { walker } from "./walkers.js";
import { mergeGeometries } from "./vendor/BufferGeometryUtils.js";

// Use the same weighted bodies as the dead. Attach the mantle and spines to
// the spine and the mask to the skull so they follow the lunge and collapse.
export function hunter(source, female, index, boss) {
  const rig = walker(source, female, index);
  const { body, head } = rig,
    bones = body.skeleton.bones;
  const [base, chest] = bones;
  body.name = boss ? "Ash King" : "Ravager";
  body.scale.setScalar(boss ? 1.79 : 1.12);
  body.material = body.material.clone();
  body.material.color.setHex(boss ? 0x90634c : 0x797e91);
  body.material.emissive.setHex(boss ? 0x6d1f0c : 0x17091d);
  const iron = new T.MeshStandardMaterial({
    color: boss ? 0x47281d : 0x372936,
    roughness: 0.61,
    metalness: 0.35,
  });
  const hot = new T.MeshBasicMaterial({ color: boss ? 0xffad24 : 0xff3826 });
  const spikes = [],
    eyes = [];
  for (let j = -4; j <= 4; j++) {
    const a = j * 0.28;
    spikes.push(
      new T.ConeGeometry(0.058, (boss ? 0.52 : 0.32) - 0.04 * Math.abs(j), 6)
        .rotateX(-0.79)
        .rotateZ(-a)
        .translate(0.38 * Math.sin(a), 0.58 - 0.018 * Math.abs(j), -0.2),
    );
  }
  spikes.push(
    new T.SphereGeometry(1, 12, 9)
      .scale(0.344, 0.132, 0.226)
      .translate(0, 0.5, -0.07),
  );
  chest.add(new T.Mesh(mergeGeometries(spikes), iron));
  const mask = [
    new T.SphereGeometry(1, 14, 9)
      .scale(0.15, 0.174, 0.155)
      .translate(0, 0.11, -0.017),
  ];
  for (const side of [-1, 1]) {
    mask.push(
      new T.ConeGeometry(0.092, 0.28, 5)
        .rotateX(Math.PI)
        .translate(side * 0.1, 0.003, 0.035),
    );
    eyes.push(
      new T.SphereGeometry(1, 8, 6)
        .scale(0.039, 0.009, 0.014)
        .rotateZ(side * 0.28)
        .translate(side * 0.052, 0.12, 0.14),
    );
  }
  if (boss)
    for (let i = -3; i <= 3; i++) {
      mask.push(
        new T.ConeGeometry(0.048, 0.31 - 0.043 * Math.abs(i), 5)
          .rotateZ(-i * 0.22)
          .translate(i * 0.046, 0.304, 0.025),
      );
      eyes.push(
        new T.OctahedronGeometry(0.025).translate(i * 0.046, 0.27, 0.08),
      );
    }
  head.add(
    new T.Mesh(mergeGeometries(mask), iron),
    new T.Mesh(
      mergeGeometries(eyes.map((g) => (g.index ? g.toNonIndexed() : g))),
      hot,
    ),
  );
  return {
    body,
    head,
    animate(dt, attack, fall, crouch, air, moving, furious) {
      rig.animate(
        dt * (furious ? 1.6 : 1.27),
        attack,
        fall,
        crouch,
        air,
        moving,
      );
      const coil = (0.34 + 0.48 * crouch + 0.21 * air) * (1 - fall);
      base.position.y -= 0.38 * crouch + 0.17 * air;
      chest.rotation.x += coil;
      head.rotation.x -= coil * 0.9;
      for (const i of [3, 6]) {
        bones[i].rotation.x -= crouch * 0.83 + air * 0.7;
        bones[i + 1].rotation.x += 1.5 * crouch + air * 0.95;
        bones[i + 2].rotation.x -=
          (0.22 + 0.45 * air + 0.29 * crouch) * (1 - fall);
        bones[i + 2].rotation.z +=
          (i === 3 ? -1 : 1) * (0.25 + 0.64 * air) * (1 - fall);
      }
      hot.color.setHex(furious ? 0xffed98 : boss ? 0xff920d : 0xff3925);
    },
  };
}
export function warning(scene, boss = false) {
  const circle = new T.Group();
  const violet = new T.MeshBasicMaterial({
    color: boss ? 0xff6015 : 0xf17eff,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const outside = new T.Mesh(new T.RingGeometry(1.22, 1.28, 48), violet);
  const wave = new T.Mesh(new T.RingGeometry(1.14, 1.18, 48), violet);
  circle.add(outside, wave);
  circle.rotation.x = -Math.PI / 2;
  circle.visible = false;
  scene.add(circle);
  return (leap, t) => {
    circle.visible = !!leap;
    if (!leap) return;
    circle.position.set(leap.tx, 0.073, leap.tz);
    wave.scale.setScalar(0.25 + 0.75 * ((t % 540) / 540));
  };
}
