import * as T from "./vendor/three.module.min.js";
import { mergeGeometries } from "./vendor/BufferGeometryUtils.js";
const chitin = new T.MeshStandardMaterial({
  color: 0x372536,
  roughness: 0.39,
  metalness: 0.32,
  emissive: 0x180d19,
});
const silk = new T.MeshBasicMaterial({ color: 0xff5f22 });
const legShape = new T.CylinderGeometry(0.039, 0.021, 1, 7);
export function spider(index) {
  const body = new T.Group(),
    shell = new T.Group(),
    head = new T.Group();
  body.name = "Crypt spider";
  body.add(shell);
  shell.add(head);
  head.position.set(0, 0.32, 0.31);
  const pieces = [],
    flecks = [];
  function orb(x, y, z, w, h, d) {
    return new T.SphereGeometry(1, 14, 9).scale(w, h, d).translate(x, y, z);
  }
  pieces.push(
    orb(0, 0.38, -0.27, 0.354, 0.32, 0.45),
    orb(0, 0.33, 0.14, 0.275, 0.22, 0.32),
    orb(0, 0.32, 0.34, 0.21, 0.16, 0.17),
  );
  for (const side of [-1, 1]) {
    pieces.push(
      new T.ConeGeometry(0.047, 0.196, 7)
        .rotateX(-2.75)
        .translate(side * 0.092, 0.2, 0.448),
    );
    for (let i = 0; i < 3; i++)
      flecks.push(
        orb(
          side * (0.043 + i * 0.047),
          0.365 + 0.026 * i,
          0.506 - i * 0.027,
          0.032 - i * 0.006,
          0.029,
          0.022,
        ),
      );
    for (let i = 0; i < 3; i++)
      flecks.push(
        orb(
          side * 0.176,
          0.654 - i * 0.018,
          -0.23 - i * 0.086,
          0.034,
          0.013,
          0.045,
        ),
      );
  }
  shell.add(
    new T.Mesh(mergeGeometries(pieces), chitin),
    new T.Mesh(mergeGeometries(flecks), silk),
  );
  const legs = new T.InstancedMesh(legShape, chitin, 24);
  legs.frustumCulled = false;
  body.add(legs);
  const a = new T.Vector3(),
    b = new T.Vector3(),
    dir = new T.Vector3(),
    o = new T.Object3D();
  function link(i, x, y, z) {
    b.set(x, y, z);
    dir.subVectors(a, b);
    o.position.lerpVectors(a, b, 0.5);
    o.scale.set(1, dir.length(), 1);
    o.quaternion.setFromUnitVectors(o.up, dir.normalize());
    o.updateMatrix();
    legs.setMatrixAt(i, o.matrix);
    a.copy(b);
  }
  let phase = index;
  return {
    body,
    head,
    animate(dt, attack, fall, crouch, air, moving) {
      phase += dt * (moving ? 15 : 2) * (1 - fall);
      const motion = moving ? 1 : 0.08;
      shell.position.y = 0.025 * Math.sin(phase * 2) - 0.21 * fall;
      shell.position.z = attack ? 0.115 * Math.sin(phase * 1.6) : 0;
      shell.rotation.x = attack ? -0.24 * Math.sin(phase) : 0;
      shell.rotation.z = fall * Math.PI;
      if (fall) shell.position.y += 0.66 * fall;
      for (let i = 0; i < 8; i++) {
        const side = i < 4 ? -1 : 1,
          j = i % 4;
        const step = phase + (i + Number(i >= 4)) * Math.PI;
        const span = side * (1 - fall * 0.77),
          z = (j - 1.5) * 0.4;
        a.set(side * 0.13, 0.32 - 0.11 * fall, z * 0.32);
        link(i * 3, span * 0.39, 0.39, z * 0.52);
        link(
          i * 3 + 1,
          span * (0.66 - 0.05 * Math.abs(z)),
          0.61 + Math.cos(step) * 0.05 * motion - fall * 0.31,
          z * 0.8,
        );
        link(
          i * 3 + 2,
          span * 0.83,
          0.035 + 0.19 * Math.max(0, Math.sin(step)) * motion + fall * 0.52,
          z + 0.19 * Math.cos(step) * motion,
        );
      }
      legs.instanceMatrix.needsUpdate = true;
    },
  };
}
