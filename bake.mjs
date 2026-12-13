import * as T from "./dist/client/vendor/three.module.min.js";
import { winter } from "./dist/client/winter.js";
import { place, props } from "./dist/client/props.js";
import { GLTFLoader } from "./dist/client/vendor/GLTFLoader.js";
import fs from "node:fs";
const scene = new T.Scene();
winter(scene);
globalThis.self = globalThis;
globalThis.ProgressEvent = class {};
for (const row of props) {
  const d = JSON.parse(fs.readFileSync("dist/client/assets/" + row[0] + ".gltf"));
  for (const buffer of d.buffers)
    buffer.uri =
      "data:application/octet-stream;base64," +
      fs.readFileSync("dist/client/assets/" + buffer.uri).toString("base64");
  for (const i of d.images)
    if (!fs.existsSync("dist/client/assets/" + i.uri)) throw Error(i.uri);
  d.materials = d.materials.map(() => ({}));
  delete d.images;
  delete d.textures;
  const g = await new GLTFLoader().parseAsync(JSON.stringify(d), "");
  const root = place(scene, g.scene, row);
  console.log(
    row[0],
    new T.Box3().setFromObject(root).getSize(new T.Vector3()).toArray(),
  );
}
scene.updateMatrixWorld(true);
const vertices = [],
  faces = [],
  m = new T.Matrix4(),
  v = new T.Vector3();
let ground;
scene.traverse((o) => {
  if (!o.isMesh) return;
  const p = o.geometry.attributes.position,
    index = o.geometry.index;
  if (p.count === 50625) ground = vertices.length;
  else if (!o.castShadow) return;
  for (let j = 0; j < (o.isInstancedMesh ? o.count : 1); j++) {
    if (o.isInstancedMesh) {
      o.getMatrixAt(j, m);
      m.premultiply(o.matrixWorld);
    } else m.copy(o.matrixWorld);
    const start = vertices.length;
    for (let i = 0; i < p.count; i++)
      vertices.push(v.fromBufferAttribute(p, i).applyMatrix4(m).toArray());
    for (let i = 0; i < (index?.count ?? p.count); i += 3)
      faces.push(
        [0, 1, 2].map((k) => start + (index ? index.getX(i + k) : i + k)),
      );
  }
});
fs.writeFileSync(
  "/tmp/quest-geo.json",
  JSON.stringify({ vertices, faces, ground }),
);
