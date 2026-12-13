import * as T from "./vendor/three.module.min.js";
import { world } from "./walk.js";
import { height } from "./winter.js";
export const props = [
  ["wooden_lantern_01", 1.53, -0.09, 0.9, 0.36],
  ["wooden_stool_01", -1.38, 0.42, 0.06, 0.51],
  ["wine_barrel_01", -1.56, 3.16, 0, 1.02],
  ["wooden_bucket_01", 1.42, 2.98, 0, 0.48],
  ["rock_07", -3.28, 8, -0.12, 0.78],
  ["tree_stump_01", 3.65, 10, -0.13, 0.74],
];
export function place(scene, model, [name, u, v, lift, size]) {
  const box = new T.Box3().setFromObject(model),
    center = box.getCenter(new T.Vector3());
  const root = new T.Group();
  model.position.sub(new T.Vector3(center.x, box.min.y, center.z));
  root.add(model);
  root.scale.setScalar(size / (box.max.y - box.min.y));
  root.rotation.y = -0.52;
  const [x, z] = world(u, v);
  root.position.set(x, height(x, z) + lift, z);
  root.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  scene.add(root);
  return root;
}
import { GLTFLoader } from "./vendor/GLTFLoader.js";
export async function details(scene, renderer, ground) {
  const loader = new GLTFLoader(),
    texture = new T.TextureLoader();
  const assets = props.map(async (row) => {
    const gltf = await loader.loadAsync("./assets/" + row[0] + ".gltf");
    place(scene, gltf.scene, row);
  });
  assets.push(
    fetch("./assets/ground.ao").then(async (response) => {
      const values = new Uint8Array(await response.arrayBuffer()),
        color = ground.geometry.attributes.color;
      if (!response.ok || values.length !== color.count)
        throw Error("Invalid lighting data");
      for (let i = 0; i < values.length; i++)
        for (let k = 0; k < 3; k++) color.array[3 * i + k] *= values[i] / 255;
      color.needsUpdate = true;
    }),
  );
  assets.push(
    Promise.all(
      ["diff", "nor_gl"].map((type) =>
        texture.loadAsync("./assets/textures/snow_02_" + type + "_1k.jpg"),
      ),
    ).then(([map, normalMap]) => {
      for (const tex of [map, normalMap]) {
        tex.wrapS = tex.wrapT = T.RepeatWrapping;
        tex.repeat.set(46, 46);
        tex.anisotropy = 2;
      }
      map.colorSpace = T.SRGBColorSpace;
      const old = ground.material;
      ground.material = new T.MeshStandardMaterial({
        map,
        normalMap,
        vertexColors: true,
        roughness: 0.92,
        normalScale: new T.Vector2(0.34, 0.34),
      });
      old.map.dispose();
      old.dispose();
    }),
  );
  const results = await Promise.allSettled(assets);
  renderer.shadowMap.needsUpdate = true;
  for (const r of results)
    if (r.status === "rejected") {
      console.warn(r.reason);
      document.querySelector("#assets").textContent =
        "Some scenery could not load. Reload to retry.";
    }
}
