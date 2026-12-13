import * as T from "./vendor/three.module.min.js";
import { mergeGeometries } from "./vendor/BufferGeometryUtils.js";
let template;
export function pulse() {
  if (template) return template.clone();
  const parts = [];
  function part(shape, color, x, y, z) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    g.translate(x, y, z);
    const c = new T.Color(color),
      arr = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < arr.length; i += 3) c.toArray(arr, i);
    g.setAttribute("color", new T.BufferAttribute(arr, 3));
    parts.push(g);
  }
  part(new T.BoxGeometry(0.085, 0.095, 0.26), 0x313346, 0, 0, -0.08);
  part(
    new T.BoxGeometry(0.054, 0.14, 0.061).rotateX(-0.21),
    0,
    -0.001,
    -0.073,
    -0.012,
  );
  part(new T.BoxGeometry(0.066, 0.064, 0.16), 0x69e8fc, 0, 0.008, -0.253);
  for (let i = 0; i < 4; i++)
    part(
      new T.TorusGeometry(0.058, 0.009, 6, 12),
      i === 3 ? 0x9afffb : 0xd29b54,
      0,
      0.008,
      -0.195 - i * 0.048,
    );
  for (const side of [-1, 1])
    part(
      new T.BoxGeometry(0.012, 0.02, 0.19),
      0x68e8ff,
      0.042 * side,
      0.01,
      -0.09,
    );
  part(new T.OctahedronGeometry(0.022), 0x64ffff, 0, 0.058, -0.026);
  template = new T.Mesh(
    mergeGeometries(parts),
    new T.MeshBasicMaterial({ vertexColors: true }),
  );
  return template.clone();
}
