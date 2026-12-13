import * as T from "./vendor/three.module.min.js";

// Reuse three bursts, enough for the overlap at the Stormcoil's fire rate.
export function impacts(scene) {
  const shards = new T.IcosahedronGeometry(1);
  const pool = Array.from({ length: 3 }, () => {
    const mesh = new T.InstancedMesh(
      shards,
      new T.MeshBasicMaterial({
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
      14,
    );
    mesh.visible = false;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  });
  const particle = new T.Object3D();
  const directions = Array.from({ length: 14 }, (_, i) =>
    new T.Vector3().setFromSphericalCoords(
      1,
      Math.acos(1 - (i + 0.5) / 7),
      i * 2.4,
    ),
  );
  let index = 0;
  return {
    burst(point, hit) {
      const mesh = pool[index++ % pool.length];
      mesh.position.copy(point);
      mesh.rotation.y += 1.17;
      mesh.material.color.setHex(hit ? 0xffb456 : 0x6deeff);
      mesh.userData.age = 0;
      mesh.visible = true;
    },
    step(dt) {
      for (const mesh of pool) {
        if (!mesh.visible) continue;
        const t = (mesh.userData.age += dt);
        if (t >= 0.26) {
          mesh.visible = false;
          continue;
        }
        const life = 1 - t / 0.26;
        mesh.material.opacity = life;
        directions.forEach((v, i) => {
          particle.position
            .copy(v)
            .multiplyScalar((0.03 + t) * (1 + (i % 4) * 0.45));
          particle.position.y -= 3.8 * t * t;
          particle.quaternion.setFromUnitVectors(particle.up, v);
          particle.scale.set(0.016 * life, 0.08 * life, 0.016 * life);
          particle.updateMatrix();
          mesh.setMatrixAt(i, particle.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
