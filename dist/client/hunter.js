import * as T from "./vendor/three.module.min.js";
import { clone } from "./vendor/SkeletonUtils.js";

export function hunter(asset, boss = false) {
  const body = clone(asset.scene);
  body.name = "Hunter";
  body.scale.setScalar(boss ? 1.15 : 0.735);
  body.traverse((m) => {
    if (m.isSkinnedMesh) m.frustumCulled = false;
    if (m.isMesh) {
      if (boss) m.material = m.material.clone();
      m.material.emissive.setHex(boss ? 0xce3713 : 0x641223);
      m.material.emissiveMap = m.material.map;
    }
  });
  const head = body.getObjectByName("Head");
  if (boss) {
    body.name = "The Ash King";
    const crown = new T.Group(),
      gold = new T.MeshStandardMaterial({
        color: 0xffb333,
        metalness: 0.52,
        roughness: 0.25,
        emissive: 0xa24305,
      });
    const fire = new T.MeshBasicMaterial({ color: 0xffdb75 });
    crown.add(
      new T.Mesh(
        new T.TorusGeometry(0.46, 0.047, 6, 28).rotateX(Math.PI / 2),
        gold,
      ),
    );
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const spike = new T.Mesh(
        new T.ConeGeometry(0.085, i % 2 ? 0.24 : 0.41, 5),
        gold,
      );
      spike.position.set(0.46 * Math.sin(a), 0.1, 0.46 * Math.cos(a));
      const jewel = new T.Mesh(new T.OctahedronGeometry(0.056), fire);
      jewel.position.copy(spike.position);
      jewel.position.y = i % 2 ? 0.23 : 0.32;
      crown.add(spike, jewel);
    }
    crown.position.y = 3.1;
    crown.name = "Crown";
    body.add(crown);
  }
  const mixer = new T.AnimationMixer(body);
  const clips = new Map(
    asset.animations.map((c) => [c.name, mixer.clipAction(c)]),
  );
  const death = clips.get("Death");
  death.setLoop(T.LoopOnce, 1);
  death.clampWhenFinished = true;
  let last;
  return {
    body,
    head,
    animate(dt, attack, fall, crouch, air, chasing = true, furious = false) {
      if (boss) {
        const crown = body.getObjectByName("Crown");
        crown.rotation.y += dt * (furious ? 2.1 : 0.73);
        crown.position.y = 2.94 - 2.78 * fall - 0.83 * crouch;
        crown.rotation.z = fall * 0.6;
      }
      const action = clips.get(
        fall
          ? "Death"
          : air
            ? "Jump_Idle"
            : crouch
              ? "Duck"
              : attack
                ? "Punch"
                : chasing
                  ? "Run"
                  : "Walk",
      );
      if (last !== action) {
        last?.fadeOut(0.09);
        action.reset().fadeIn(0.09).play();
        last = action;
      }
      // The room owns translation, the glTF supplies the pose only.
      action.paused = !!(fall || (crouch && !air) || !chasing);
      action.timeScale = furious ? 1.72 : attack ? 1.26 : 1.45;
      if (action.paused)
        action.time = action.getClip().duration * (fall || crouch * 0.5);
      mixer.update(dt);
      body.position.y = -0.26 * air;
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
