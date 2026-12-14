import * as T from "../vendor/three.module.min.js";
import { mergeGeometries } from "../vendor/BufferGeometryUtils.js";
import { GLTFLoader } from "../vendor/GLTFLoader.js";
import { floor, abs, hypot } from "./valley.js";
export const scene = new T.Scene(),
  walls = [],
  doors = [],
  clock = { value: 0 },
  wind = { value: 1 };
const loader = new T.TextureLoader();
export function texture(url, color = true) {
  const t = loader.load(url);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  if (color) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 2;
  return t;
}
const stoneDir = "../keep/textures/";
const standard = (map, color, normalMap = null) =>
  new T.MeshStandardMaterial({
    map,
    color,
    normalMap,
    roughness: 0.94,
    normalScale: new T.Vector2(0.56, 0.56),
  });
export const stone = standard(
    texture(stoneDir + "castle_brick_01_diff_1k.jpg"),
    0x969897,
    texture(stoneDir + "castle_brick_01_nor_gl_1k.jpg", false),
  ),
  cobble = standard(
    texture(stoneDir + "mossy_cobblestone_diff_1k.jpg"),
    0x938570,
  ),
  timber = standard(texture("wood_table_001.webp"), 0x745344),
  roof = standard(texture("roof_tiles_14.webp"), 0x774938),
  slate = standard(roof.map, 0x485269),
  plaster = standard(stone.map, 0xffe0a6),
  iron = new T.MeshLambertMaterial({ color: 0x232125 }),
  gold = new T.MeshLambertMaterial({ color: 0xbc9954 }),
  glow = new T.MeshBasicMaterial({ color: 0xffb358 }),
  flag = new T.MeshLambertMaterial({ color: 0x871b27, side: T.DoubleSide });
export function mesh(g, m, parent = scene) {
  const o = new T.Mesh(g, m);
  parent.add(o);
  return o;
}
const groups = new Map();
export function add(g, m, x, y, z, rx = 0, ry = 0, rz = 0) {
  g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z);
  if (!groups.has(m)) groups.set(m, []);
  groups.get(m).push(g);
}
export function box(m, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
  const g = new T.BoxGeometry(w, h, d),
    uv = g.attributes.uv;
  for (let i = 0; i < 24; i++)
    uv.setXY(
      i,
      (uv.getX(i) * (i < 8 ? d : w)) / 3,
      (uv.getY(i) * (i >= 8 && i < 16 ? d : h)) / 3,
    );
  add(g, m, x, y, z, rx, ry, rz);
}
export function round(m, x, y, z, r, h, top = r, n = 12) {
  const g = new T.CylinderGeometry(top, r, h, n),
    uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * r * 2, (uv.getY(i) * h) / 3);
  add(g, m, x, y, z);
}
export function wall(m, x, y, z, w, h, d) {
  box(m, x, y + h / 2, z, w, h, d);
  walls.push([x, z, w / 2, d / 2]);
}
export function bake(parent = scene) {
  for (const [mat, shapes] of groups) {
    const g = mergeGeometries(
      shapes.map((s) => (s.index ? s.toNonIndexed() : s)),
    );
    const o = mesh(g, mat, parent);
    o.castShadow = true;
    o.receiveShadow = true;
    shapes.forEach((s) => s.dispose());
  }
  groups.clear();
}
export function door(x, y, z, w, h) {
  const pivot = new T.Group();
  pivot.position.set(x - w / 2, y, z);
  scene.add(pivot);
  function plank(m, y, z, b, t, d) {
    mesh(new T.BoxGeometry(b, t, d), m, pivot).position.set(w / 2, y, z);
  }
  plank(timber, h / 2, 0, w, h, 0.14);
  for (const k of [0.15, 0.8]) plank(iron, h * k, 0, w, 0.12, 0.19);
  mesh(new T.SphereGeometry(0.085, 8, 6), gold, pivot).position.set(
    w - 0.22,
    1,
    0.13,
  );
  if (w > 3) {
    for (let i = 1; i < 9; i++)
      mesh(new T.BoxGeometry(0.037, h, 0.166), iron, pivot).position.set(
        (w * i) / 9,
        h / 2,
        0,
      );
    for (const j of [0.15, 0.8])
      for (let i = 1; i < 9; i++)
        mesh(new T.BoxGeometry(0.085, 0.085, 0.224), gold, pivot).position.set(
          (w * i) / 9,
          j * h,
          0,
        );
    const seal = mesh(new T.BoxGeometry(0.77, 0.77, 0.205), gold, pivot);
    seal.rotation.z = Math.PI / 4;
    seal.position.set(w / 2, h / 2, 0);
    const gem = mesh(new T.BoxGeometry(0.51, 0.51, 0.226), flag, pivot);
    gem.rotation.z = Math.PI / 4;
    gem.position.copy(seal.position);
  }
  // Batch all hardware of the same material in the door hinge's local space.
  const parts = new Map();
  for (const part of pivot.children) {
    part.updateMatrix();
    if (!parts.has(part.material)) parts.set(part.material, []);
    parts.get(part.material).push(part.geometry.applyMatrix4(part.matrix));
  }
  pivot.clear();
  for (const [material, geos] of parts)
    mesh(mergeGeometries(geos), material, pivot);
  const block = [x, z, w / 2, 0.12];
  walls.push(block);
  doors.push({ pivot, x, z, w, block, open: false });
}
export const props = [];
export function prop(name, x, y, z, h, angle = 0) {
  props.push({ name, x, y, z, h, angle });
}
const models = new Map(),
  gltf = new GLTFLoader();
export function stream(x, z) {
  for (const p of props) {
    const d = hypot(x - p.x, z - p.z);
    if (p.root) {
      p.root.visible = d < (p.name === "rock_07" ? 10 : 7);
      continue;
    }
    if (p.loading || d > 10) continue;
    p.loading = true;
    if (!models.has(p.name))
      models.set(p.name, gltf.loadAsync("../assets/" + p.name + ".gltf"));
    models
      .get(p.name)
      .then(({ scene: model }) => {
        const clone = model.clone(),
          bounds = new T.Box3().setFromObject(clone),
          center = bounds.getCenter(new T.Vector3());
        clone.position.sub(center.setY(bounds.min.y));
        const root = new T.Group();
        root.add(clone);
        root.visible = true;
        root.scale.setScalar(p.h / (bounds.max.y - bounds.min.y));
        root.position.set(p.x, p.y, p.z);
        root.rotation.y = p.angle;
        scene.add(root);
        p.root = root;
      })
      .catch(console.warn);
  }
}
export function instance(g, m, items) {
  const inst = new T.InstancedMesh(g, m, items.length),
    o = new T.Object3D();
  items.forEach(([x, y, z, w, h, d, angle, color], i) => {
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.y = angle;
    o.updateMatrix();
    inst.setMatrixAt(i, o.matrix);
    if (color) inst.setColorAt(i, color);
  });
  scene.add(inst);
  return inst;
}
