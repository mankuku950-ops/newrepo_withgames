import * as T from "./vendor/three.module.min.js";
// Mint supplies static, upright meshes. Rig them in meters with blended joints.
export function walker(source, female, index) {
  const mesh = source.children[0],
    g = mesh.geometry;
  const body = new T.SkinnedMesh(g, mesh.material);
  const bones = [];
  function joint(parent, x, y, z) {
    const bone = new T.Bone();
    bone.position.set(x, y, z);
    parent.add(bone);
    bones.push(bone);
    return bone;
  }
  const base = joint(body, 0, 0, 0),
    chest = joint(base, 0, 0.94, 0),
    head = joint(chest, 0, 0.65, 0);
  for (const s of [-1, 1]) {
    const hip = joint(base, s * 0.12, 0.88, 0);
    joint(hip, 0, -0.42, 0);
    joint(chest, s * 0.216, 0.53, female ? -0.085 : 0);
  }
  if (!g.attributes.skinWeight) {
    g.translate(0, 0.95, 0);
    const p = g.attributes.position,
      indices = [],
      weights = [];
    const ramp = (x, l, h) => T.MathUtils.smoothstep(x, l, h);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        ax = Math.abs(x),
        leg = x < 0 ? 3 : 6;
      const arm =
        ramp(ax, 0.195, 0.27) *
        ramp(y, 0.64, 0.76) *
        (1 - ramp(y, 1.5, 1.66)) *
        (female ? ramp(y, 1.13, 1.3) : 1);
      if (y < 0.98 && arm < 0.01) {
        const knee = 1 - ramp(y, 0.34, 0.55),
          pelvis = ramp(y, 0.73, 0.98);
        const share = female ? 0.55 * ramp(y, 0.22, 0.66) : 0;
        indices.push(leg + 1, leg, 0, 1);
        weights.push(
          knee,
          (1 - knee) * (1 - pelvis) * (1 - share),
          (1 - knee) * (1 - pelvis) * share,
          pelvis,
        );
      } else {
        const neck = ramp(y, 1.54, 1.68);
        indices.push(leg + 2, 1, 2, 0);
        weights.push(arm, (1 - arm) * (1 - neck), (1 - arm) * neck, 0);
      }
    }
    g.setAttribute("skinIndex", new T.Uint16BufferAttribute(indices, 4));
    g.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
    g.computeBoundingSphere();
    mesh.material.emissive.setHex(0x241a1b);
    mesh.material.emissiveMap = mesh.material.map;
    mesh.material.roughness = 1;
    mesh.material.metalness = 0;
  }
  body.bind(new T.Skeleton(bones));
  body.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 2);
  body.scale.setScalar(0.91 + 0.032 * (index % 4));
  let phase = index * 2.1;
  return {
    body,
    animate(dt, attack, fall) {
      phase += dt * (attack ? 7.4 : 4.5 + (index % 3) * 0.28);
      const stride = Math.sin(phase),
        lunge = attack ? Math.max(0, stride) : 0;
      base.position.y = 0.025 * Math.abs(stride) - 0.015;
      base.rotation.x = -1.53 * fall;
      chest.rotation.set(
        0.19 + 0.07 * stride + lunge * 0.28,
        0.11 * Math.cos(phase),
        0.06 * stride,
      );
      head.rotation.set(
        -0.16 + 0.09 * Math.sin(phase * 0.7),
        0.15 * Math.cos(phase * 0.4),
        0.17 * Math.sin(phase * 0.31 + index),
      );
      for (const j of [3, 6]) {
        const s = j === 3 ? 1 : -1;
        bones[j].rotation.x = s * stride * (attack ? 0.08 : 0.32);
        bones[j + 1].rotation.x = 0.41 * Math.max(0, s * Math.cos(phase));
        bones[j + 2].rotation.x =
          (female ? -0.25 : -1.17) + s * 0.14 * stride - lunge * 0.36;
      }
    },
  };
}
