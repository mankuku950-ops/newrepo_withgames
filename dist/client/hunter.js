import * as T from "./vendor/three.module.min.js";
import { clone } from "./vendor/SkeletonUtils.js";

export function hunter(asset) {
  const body = clone(asset.scene);
  body.name = "Hunter";
  body.scale.setScalar(0.735);
  body.traverse((m) => {
    if (m.isSkinnedMesh) m.frustumCulled = false;
    if (m.isMesh) {
      m.material.emissive.setHex(0x401122);
      m.material.emissiveMap = m.material.map;
    }
  });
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
    animate(dt, attack, fall, crouch, air) {
      const action = clips.get(
        fall
          ? "Death"
          : air
            ? "Jump_Idle"
            : crouch
              ? "Duck"
              : attack
                ? "Punch"
                : "Run",
      );
      if (last !== action) {
        last?.fadeOut(0.09);
        action.reset().fadeIn(0.09).play();
        last = action;
      }
      // The room owns translation, the glTF supplies the pose only.
      action.paused = !!(fall || crouch);
      if (action.paused)
        action.time = action.getClip().duration * (fall || crouch * 0.5);
      mixer.update(dt);
      body.position.y = -0.26 * air;
    },
  };
}

export function warning(scene) {
  const circle = new T.Group();
  const violet = new T.MeshBasicMaterial({
    color: 0xf17eff,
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
