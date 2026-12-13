import * as T from "./vendor/three.module.min.js";
import { mergeGeometries } from "./vendor/BufferGeometryUtils.js";

// A fantasy automatic with a revolving halo and luminous crystal core.
// All characters share the same geometry and materials.
let template;
export const tip = -0.57;
export function pulse() {
  if (template) return template.clone();
  const shell = [],
    glow = [],
    halo = [];
  const iron = 0x394352,
    silver = 0x9ba4ac,
    dark = 0x151925,
    gold = 0xc38546,
    ice = 0x72fff4;
  function add(batch, geometry, color, x, y, z) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.translate(x, y, z);
    const rgb = new T.Color(color),
      attrs = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < attrs.length; i += 3) rgb.toArray(attrs, i);
    g.setAttribute("color", new T.BufferAttribute(attrs, 3));
    batch.push(g);
  }
  function box(batch, c, x, y, z, w, h, d, tilt = 0) {
    add(batch, new T.BoxGeometry(w, h, d).rotateX(tilt), c, x, y, z);
  }
  function prism(batch, c, r, d, z, n = 10) {
    add(
      batch,
      new T.CylinderGeometry(r, r, d, n).rotateX(Math.PI / 2),
      c,
      0,
      0,
      z,
    );
  }
  prism(shell, iron, 0.079, 0.31, -0.115, 8);
  box(shell, dark, 0, -0.066, 0, 0.065, 0.16, 0.083, -0.21);
  box(shell, iron, 0, -0.097, -0.156, 0.09, 0.14, 0.114, 0.14);
  box(shell, gold, 0, -0.16, -0.165, 0.096, 0.016, 0.12);
  box(shell, silver, 0, 0.066, -0.087, 0.069, 0.019, 0.215);
  box(shell, dark, 0, 0.077, -0.087, 0.049, 0.006, 0.206);
  for (let i = 0; i < 6; i++)
    box(glow, ice, 0, 0.081, -0.012 - i * 0.027, 0.034, 0.004, 0.014);
  for (const s of [-1, 1]) {
    box(shell, dark, s * 0.068, 0, -0.11, 0.022, 0.071, 0.236);
    box(shell, gold, s * 0.079, 0.028, -0.12, 0.009, 0.011, 0.217);
    for (let i = 0; i < 5; i++)
      box(
        glow,
        i === 0 ? 0xff993c : ice,
        s * 0.081,
        0,
        -0.047 - i * 0.032,
        0.005,
        0.031,
        0.013,
        -0.28,
      );
    box(shell, iron, s * 0.054, 0, -0.407, 0.027, 0.05, 0.25);
    box(glow, ice, s * 0.069, 0, -0.399, 0.005, 0.009, 0.206);
  }
  prism(glow, 0x24bcd6, 0.041, 0.28, -0.401);
  for (const z of [-0.237, -0.302, -0.49, -0.536]) {
    prism(shell, dark, 0.078, 0.031, z);
    prism(shell, gold, 0.08, 0.009, z - 0.007);
    add(glow, new T.TorusGeometry(0.071, 0.004, 5, 16), ice, 0, 0, z - 0.017);
  }
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4;
    const tooth = new T.BoxGeometry(0.027, 0.017, 0.105).rotateZ(a);
    add(
      halo,
      tooth,
      j % 2 ? 0x8b633d : ice,
      -0.075 * Math.sin(a),
      0.075 * Math.cos(a),
      -0.397,
    );
  }
  const solid = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.44,
    metalness: 0.32,
    emissive: 0x090b10,
  });
  const light = new T.MeshBasicMaterial({ vertexColors: true });
  template = new T.Group();
  template.name = "Stormcoil";
  const body = new T.Mesh(mergeGeometries(shell), solid);
  const inset = new T.Mesh(mergeGeometries(glow), light);
  const rotor = new T.Mesh(mergeGeometries(halo), light);
  rotor.name = "halo";
  const spark = new T.Mesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({
      color: 0xbffffa,
      transparent: true,
      opacity: 0.77,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  spark.name = "spark";
  spark.position.z = tip - 0.07;
  spark.visible = false;
  template.add(body, inset, rotor, spark);
  return template.clone();
}

export function animatePulse(model, age, dt) {
  const power = Math.max(0, 1 - age / 105);
  const spark = model.getObjectByName("spark");
  spark.visible = age < 48;
  spark.scale.set(0.067 * power, 0.059 * power, 0.14 * power);
  model.getObjectByName("halo").rotation.z += dt * (0.55 + 12 * power);
  // Only the prop moves. The XR camera and controller pose stay fixed.
  model.position.z = power * power * 0.026;
}

export function automatic() {
  let next = 0;
  return (time) => {
    if (time < next) return false;
    next = time + 108;
    return true;
  };
}
