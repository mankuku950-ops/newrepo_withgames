import * as T from "./dist/client/vendor/three.module.min.js";
import { MeshoptDecoder } from "./dist/client/vendor/meshopt_decoder.module.js";
import { GLTFLoader } from "./dist/client/vendor/GLTFLoader.js";
import fs from "node:fs";
globalThis.self = globalThis;
globalThis.ProgressEvent = class {};
let b = fs.readFileSync("dist/client/keep/zombie.glb"),
  l = b.readUInt32LE(12),
  d = JSON.parse(b.slice(20, 20 + l).toString());
d.buffers[0].uri =
  "data:application/octet-stream;base64," + b.slice(28 + l).toString("base64");
d.materials = d.materials.map(() => ({}));
delete d.images;
delete d.textures;
const g = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(JSON.stringify(d), "");
import assert from "node:assert/strict";
import { fortress } from "./dist/client/fortress.js";
import { solid, clearPath, advance, fresh } from "./dist/client/siege.js";
import { clone } from "./dist/client/vendor/SkeletonUtils.js";
const skeleton = clone(g.scene);
const mixer = new T.AnimationMixer(skeleton);
for (const name of ["walk", "attack-melee-right", "die"]) {
  const clip = g.animations.find((a) => a.name === name);
  assert(clip);
  mixer.clipAction(clip).play();
  mixer.update(0.21);
  mixer.stopAllAction();
}
const scene = new T.Scene();
fortress(scene, false);
for (const name of ["gothic_statue", "large_castle_door"]) {
  const asset = JSON.parse(
    fs.readFileSync("dist/client/keep/" + name + ".gltf"),
  );
  for (const img of asset.images)
    assert(fs.existsSync("dist/client/keep/" + img.uri));
  for (const buffer of asset.buffers)
    buffer.uri =
      "data:application/octet-stream;base64," +
      fs.readFileSync("dist/client/keep/" + buffer.uri).toString("base64");
  asset.materials = asset.materials.map(() => ({}));
  delete asset.images;
  delete asset.textures;
  const model = (await new GLTFLoader().parseAsync(JSON.stringify(asset), ""))
    .scene;
  if (name === "large_castle_door") {
    for (const m of model.children)
      if (m.name.endsWith("right")) m.rotation.y = 1.48;
      else if (m.name.endsWith("left")) m.rotation.y = -1.48;
    model.scale.setScalar(2.73);
    model.position.set(0, 0.05, -12 + 1.38);
    scene.add(model);
  }
}
scene.updateMatrixWorld(true);
for (const x of [-1.25, 0, 1.25]) {
  for (let z = 6; z >= -63; z -= 0.1) assert(!solid(x, z));
  for (const y of [0.25, 1.6, 2]) {
    const ray = new T.Raycaster(
      new T.Vector3(x, y, 6),
      new T.Vector3(0, 0, -1),
      0,
      69,
    );
    const hits = ray
      .intersectObjects(scene.children)
      .filter((h) => h.object.isMesh);
    assert.equal(
      hits.length,
      0,
      JSON.stringify(hits.map((h) => [h.object.name, h.point])),
    );
  }
}
assert(!clearPath({ x: 4, z: 1 }, { x: 5, z: -20 }));
const run = fresh(0);
for (let i = 0; i < 80; i++) advance(run, [{ x: 0, z: -20 }], i * 200);
assert(run.enemies.some((m) => Math.hypot(m.x, m.z + 20) < 1.4));
console.log(
  "Model parsing, animation, walkable gates, wall occlusion and chase passed",
);
import { walker } from "./dist/client/walkers.js";
for (const name of ["realistic-zombie-man", "zombie-woman-character"]) {
  const buf = fs.readFileSync("dist/client/keep/" + name + ".glb");
  const len = buf.readUInt32LE(12);
  const data = JSON.parse(buf.slice(20, 20 + len));
  data.buffers[0].uri =
    "data:application/octet-stream;base64," +
    buf.slice(28 + len).toString("base64");
  delete data.images;
  delete data.textures;
  data.materials = [{}];
  const m = await new GLTFLoader().parseAsync(JSON.stringify(data), "");
  for (const i of [0, 1]) {
    const w = walker(m.scene, name.includes("woman"), i);
    w.animate(0.04, true, 0);
    w.body.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(w.body, true);
    assert(box.max.y > 1.48 && box.max.y < 2.15);
    assert(box.min.y > -0.3);
    w.animate(0.04, false, 1);
    w.body.updateMatrixWorld(true);
    const fallen = new T.Box3().setFromObject(w.body, true);
    assert(fallen.max.y < 1.4);
  }
}
for (const s of [-1, 1]) {
  for (const [x, z, dx, dz, length] of [
    [0, -43, s, 0, 19],
    [0, -57, s, 0, 19],
    [19 * s, -43, 0, -1, 14],
  ]) {
    for (let i = 0; i <= length; i += 0.05)
      assert(!solid(x + dx * i, z + dz * i));
    for (const y of [0.4, 1.6, 2.02]) {
      const ray = new T.Raycaster(
        new T.Vector3(x, y, z),
        new T.Vector3(dx, 0, dz),
        0,
        length,
      );
      const hits = ray
        .intersectObjects(scene.children)
        .filter((h) => h.object.isMesh);
      assert.equal(
        hits.length,
        0,
        JSON.stringify(hits.map((h) => [h.object.name, h.point])),
      );
    }
  }
}
console.log(
  "Passed new zombie rig, gallery entrances and both connecting corridors",
);
