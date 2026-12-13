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

// One draw for the whole spray, including briefly visible drops on the floor.
export function blood(scene) {
  const size = 192;
  const mesh = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xffffff }),
    size,
  );
  mesh.name = "Blood spray";
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  const drops = Array.from({ length: size }, () => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    life: 0,
    r: 0,
  }));
  let cursor = 0;
  const o = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3();
  const tones = [0x900622, 0xde1738, 0x62061a, 0xff3045].map(
    (c) => new T.Color(c),
  );
  return {
    clear() {
      for (const d of drops) d.life = 0;
      mesh.count = 0;
    },
    burst(at, lethal) {
      for (let i = 0; i < (lethal ? 32 : 22); i++) {
        const d = drops[cursor++ % size];
        d.p.copy(at);
        d.v.randomDirection().multiplyScalar(0.9 + Math.random() * 2.35);
        d.v.y += 1.3;
        d.r = 0.013 + Math.random() * 0.038;
        d.life = 1.5 + Math.random() * 1.2;
        d.tone = tones[i % tones.length];
      }
    },
    step(dt) {
      let n = 0;
      for (const d of drops) {
        if (d.life <= 0) continue;
        d.life -= dt;
        const r = d.r * Math.min(1, Math.max(0, d.life * 2.8));
        if (d.p.y > 0.05) {
          d.v.y -= 10.5 * dt;
          d.p.addScaledVector(d.v, dt);
        }
        if (d.p.y <= 0.05) {
          d.p.y = 0.05;
          o.quaternion.identity();
          o.scale.set(1.65 * r, 0.002, 1.28 * r);
        } else {
          o.quaternion.setFromUnitVectors(up, dir.copy(d.v).normalize());
          o.scale.set(r, r * (1 + d.v.length() * 0.55), r);
        }
        o.position.copy(d.p);
        o.updateMatrix();
        mesh.setMatrixAt(n, o.matrix);
        mesh.setColorAt(n++, d.tone);
      }
      mesh.count = n;
      if (n)
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    },
  };
}
