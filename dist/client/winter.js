import * as T from "./vendor/three.module.min.js";
import { sky, surface } from "./atmosphere.js";
import { local, world } from "./walk.js";
const { cos, sin, exp, abs } = Math;
const tracks = (z) =>
  z < -11
    ? 7 - (19 + z) * 0.5726
    : (2.42 * (4 - z)) / 15 + 2.1 * sin(((4 - z) * Math.PI * 2) / 15);
export function height(x, z) {
  const d = Math.hypot(x - 7, z + 19);
  if (d < 6.6) return -3.4;
  return (
    -3.4 +
    Math.min(1,Math.max(0,(d-6.6)/4))*3.4 * exp(-((z - 5) ** 2 + x * x * 0.5) / 125) +
    Math.min(1, Math.max(0, (d - 6.6) / 16)) *
      (1.7 * sin(x * 0.13 + z * 0.07) +
        1.2 * cos(z * 0.23 - x * 0.08) +
        0.4 * sin(x * 0.4 + z * 0.3)) +
    Math.max(0, -z - 28) * 0.15
  );
}
export function winter(scene) {
  let seed = 19;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  scene.background = new T.Color(0xffe4ce);
  scene.fog = new T.FogExp2(0xe9dce1, 0.014);
  scene.add(new T.HemisphereLight(0xc5d9ff, 0x937783, 1.35));
  const sun = new T.DirectionalLight(0xffcca0, 3.3);
  sun.position.set(-15, 6, 2);
  sun.position.set(-20, 10, -7);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -21,
    right: 21,
    bottom: -21,
    top: 21,
    near: 0.1,
    far: 70,
  });
  sun.target.position.set(4, 0, -10);
  scene.add(sun.target);
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);
  sky(scene, rand);
  const stone = surface(),
    oak = surface(true),
    snowMap = stone.clone();
  snowMap.repeat.set(55, 55);
  snowMap.needsUpdate = true;

  const land = new T.PlaneGeometry(160, 160, 224, 224).rotateX(-Math.PI / 2);
  const p = land.attributes.position,
    colors = [];
  function snow(x, z) {
    const d = abs(x - tracks(z));
    return (
      (z > -25 && abs(d - 1) < 0.68) ||
      sin(x * 0.41 + z * 0.25) +
        sin(z * 0.59 - x * 0.1) +
        0.35 * cos(2 * x + z) +
        rand() * 0.65 >
        0.85 ||
      z < -34
    );
  }
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = height(x, z);
    p.setY(i, y);
    const c = new T.Color(snow(x, z) ? 0xfbf9ff : 0xb78a64).multiplyScalar(
      0.85 + rand() * 0.15,
    );
    colors.push(c.r, c.g, c.b);
  }
  land.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  land.computeVertexNormals();
  const ground = new T.Mesh(
    land,
    new T.MeshLambertMaterial({ vertexColors: true, map: snowMap }),
  );
  ground.receiveShadow = true;
  scene.add(ground);
  const batches = new Map(),
    dummy = new T.Object3D();
  function part(type, color, x, y, z, w, h, d, angle = 0) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    if (!batches.has(type)) batches.set(type, []);
    batches.get(type).push([dummy.matrix.clone(), new T.Color(color)]);
  }
  const base = height(7, -19),
    a = -0.52;
  function tower(color, x, y, z, w, h, d, rot = 0, type = "box") {
    part(
      type,
      color,
      7 + x * cos(a) + z * sin(a),
      base + y,
      -19 - x * sin(a) + z * cos(a),
      w,
      h,
      d,
      a + rot,
    );
  }

  const objects = [];
  for (let side = 0; side < 4; side++) {
    const b = (side * Math.PI) / 2;
    function face(c, x, y, z, w, h, d) {
      tower(c, x * cos(b) + z * sin(b), y, z * cos(b) - x * sin(b), w, h, d, b);
    }
    if (side === 0) {
      for (const sign of [-1, 1])
        face(0x67564b, sign * 1.58, 1.11, 2.16, 1.32, 2.22, 0.26);
      face(0x67564b, 0, 4.44, 2.16, 4.48, 4.44, 0.26);
    } else face(0x67564b, 0, 3.33, 2.16, 4.48, 6.66, 0.26);
    for (let row = 0; row < 18; row++) {
      let l = -2.29;
      while (l < 2.28) {
        let width = Math.min(2.29 - l, 0.48 + rand() * 0.6);
        if (!side && row < 6) {
          if (l >= -0.92 && l < 0.92) {
            l = 0.92;
            continue;
          }
          if (l < -0.92) width = Math.min(width, -0.92 - l);
        }
        face(
          [0xb69f86, 0xc8b69e, 0xd2bda1, 0xbda98e][Math.floor(rand() * 4)],
          l + width / 2,
          0.185 + row * 0.37,
          2.25,
          width * 0.982,
          0.357,
          0.11 + rand() * 0.06,
        );
        l += width;
      }
    }
    for (const [x, y] of [
      [-1.19, 2.85],
      [1.19, 2.85],
      [0, 5.87],
      [-1.14, 4.35],
      [1.14, 4.35],
    ]) {
      face(0x453934, x, y, 2.35, 0.38, 0.68, 0.1);
      face(0x958273, x, y - 0.37, 2.39, 0.51, 0.08, 0.22);
      const windowMesh = new T.Mesh(
        new T.BoxGeometry(0.22, 0.49, 0.05),
        new T.MeshBasicMaterial({ color: 0xffc069 }),
      );
      windowMesh.position.set(
        7 + x * cos(a + b) + 2.42 * sin(a + b),
        base + y,
        -19 - x * sin(a + b) + 2.42 * cos(a + b),
      );
      windowMesh.rotation.y = a + b;
      scene.add(windowMesh);
      windowMesh.userData.lit = true;
      objects.push(windowMesh);
    }
  }
  // Open oak portal, flagstone hearth and reading room
  const timber = (x, y, z, w, h, d) =>
    tower(0x714226, x, y, z, w, h, d, 0, "wood");
  for (const sign of [-1, 1]) timber(sign * 0.925, 1.1, 2.21, 0.14, 2.2, 0.51);
  timber(0, 2.25, 2.22, 2.1, 0.18, 0.52);
  for (let j = 0; j < 16; j++)
    timber(0, 0.028, (j - 7.5) * 0.26, 4.15, 0.056, 0.255);
  for (let j = -2; j <= 2; j++) timber(j * 0.82, 3.18, 0, 0.16, 0.24, 4.2);
  tower(0x852d22, 0, 0.062, 0, 1.55, 0.012, 2.6);
  for (const sign of [-1, 1])
    tower(0xcf9a52, sign * 0.68, 0.072, 0, 0.035, 0.01, 2.44);
  timber(1.52, 0.83, 0, 0.76, 0.09, 1.42);
  for (const i of [1.24, 1.8])
    for (const j of [-0.58, 0.58]) timber(i, 0.44, j, 0.09, 0.8, 0.09);
  for (let i = 0; i < 4; i++)
    tower(
      [0x72352c, 0x364437, 0xc59756, 0x4f2834][i],
      1.52,
      0.91 + 0.069 * i,
      -0.34,
      0.34,
      0.065,
      0.45,
      0.09 * i,
    );
  tower(0xeed69e, 1.5, 0.885, 0.26, 0.43, 0.015, 0.49, 0.15);
  tower(0x372824, 0, 0.6, -1.89, 1.52, 1.15, 0.25);
  for (const i of [-1, 1])
    tower(0x856654, i * 0.81, 0.62, -1.74, 0.31, 1.22, 0.55);
  timber(0, 1.28, -1.73, 2.16, 0.17, 0.65);
  tower(0x655349, 0, 0.14, -1.73, 1.95, 0.18, 0.69);
  for (let i = -2; i <= 2; i++)
    timber(
      0,
      0.29 + 0.06 * Math.abs(i),
      -1.61 + 0.04 * i,
      1.03,
      0.12,
      0.13,
      i * 0.25,
    );
  const fire = new T.Group();
  scene.add(fire);
  for (let i = -5; i <= 5; i++) {
    const flame = new T.Mesh(
      new T.SphereGeometry(1, 7, 5),
      new T.MeshBasicMaterial({ color: i % 2 ? 0xff9b30 : 0xffdf86 }),
    );
    const [x, z] = world(i * 0.085, -1.49 + rand() * 0.09);
    flame.position.set(x, base + 0.47, z);
    flame.scale.set(0.073, 0.2, 0.07);
    fire.add(flame);
  }
  const glow = new T.PointLight(0xff8936, 6, 4.4);
  const [fx, fz] = world(0, -1.18);
  glow.position.set(fx, base + 0.83, fz);
  scene.add(glow);
  const lamp = new T.PointLight(0xffbe72, 3.6, 4);
  lamp.position.set(7, base + 2.4, -19);
  scene.add(lamp);

  tower(0x56443c, 0, 3.45, 0, 4.81, 0.17, 4.81);
  for (let i = 0; i < 27; i++) {
    const r = 3.79 * (1 - i / 28);
    tower(
      i % 2 ? 0x823d30 : 0x934936,
      0,
      6.69 + 0.15 * i,
      0,
      r,
      0.17,
      r,
      Math.PI / 4,
      "roof",
    );
  }
  tower(0x53342b, 0, 9.92, 0, 1.26, 0.72, 1.26);
  tower(0x8c4835, 0, 10.72, 0, 1.27, 1.12, 1.27, Math.PI / 4, "peak");
  for (let i = 0; i < 45; i++) {
    const b = (i * Math.PI * 2) / 45;
    if (cos(b - a) > 0.94) continue;
    for (let j = 0; j < 4; j++)
      part(
        "box",
        j === 3 ? 0xe4dcda : 0x948579,
        7 + 4.84 * sin(b),
        base + 0.11 + j * 0.21,
        -19 + 4.84 * cos(b),
        0.68,
        0.2,
        0.37,
        b,
      );
  }
  const blades = [],
    branches = [];
  for (let i = 0; i < 11000; i++) {
    const x = rand() * 48 - 24,
      z = rand() * 43 - 31;
    if (snow(x, z) || Math.hypot(x - 7, z + 19) < 5) continue;
    const y = height(x, z) - 0.035;
    for (let k = 0; k < 3; k++) {
      const dx = x + rand() * 0.18;
      blades.push(
        dx,
        y,
        z,
        dx + 0.035,
        y,
        z + 0.02,
        dx + 0.12 * rand(),
        y + 0.12 + rand() * 0.32,
        z + 0.06,
      );
    }
    if (rand() < 0.035)
      part("rock", 0x827268, x, y, z, 0.35, 0.19, 0.3, rand() * 6);
  }
  function twig(x, y, z, l, b, n) {
    const X = x + l * sin(b),
      Y = y + l * cos(b),
      Z = z + l * (rand() - 0.5);
    branches.push(x, y, z, X, Y, Z);
    if (n)
      for (const sign of [-1, 1])
        twig(X, Y, Z, l * 0.77, b + sign * rand() * 0.7, n - 1);
  }
  for (const [x, z] of [
    [12, -16],
    [-9, -26],
    [-7, -3],
    [8, 1],
    [16, -32],
    [-15, 8],
  ])
    for (let i = 0; i < 8; i++)
      twig(x, height(x, z), z, 0.65 + rand() * 0.51, rand() * 1.6 - 0.8, 6);
  function geo(data) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(data, 3));
    return g;
  }
  scene.add(
    new T.LineSegments(
      geo(branches),
      new T.LineBasicMaterial({ color: 0x503a38 }),
    ),
    new T.Mesh(
      geo(blades),
      new T.MeshBasicMaterial({ color: 0xb47c51, side: T.DoubleSide }),
    ),
  );
  for (let i = 0; i < 135; i++) {
    const b = rand() * 6.283,
      r = 31 + rand() * 14,
      x = r * sin(b),
      z = r * cos(b),
      y = height(x, z),
      h = 1.7 + rand() * 4;
    part("wood", 0x554031, x, y + h * 0.23, z, 0.15, h * 0.6, 0.15);
    for (let k = 0; k < 4; k++) {
      const w = h * (0.24 - k * 0.036),
        cy = y + h * (0.41 + k * 0.145);
      part("pine", 0x243e3b, x, cy, z, w, h * 0.44, w, b);
      part(
        "pine",
        0xeff4ff,
        x,
        cy + h * 0.058,
        z,
        w * 0.94,
        h * 0.4,
        w * 0.94,
        b,
      );
    }
  }
  const shapes = {
    wood: new T.BoxGeometry(),
    pine: new T.ConeGeometry(1, 1, 8),
    box: new T.BoxGeometry(),
    roof: new T.CylinderGeometry(0.92, 1, 1, 4),
    peak: new T.ConeGeometry(1, 1, 4),
    rock: new T.DodecahedronGeometry(),
  };
  for (const [type, list] of batches) {
    const m = new T.InstancedMesh(
      shapes[type],
      new T.MeshLambertMaterial({ map: type === "wood" ? oak : stone }),
      list.length,
    );
    list.forEach(([matrix, color], i) => {
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, color);
    });
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
  }
  return {
    ground,
    update(t) {
      fire.children.forEach(
        (f, i) =>
          (f.scale.y =
            0.18 + 0.08 * sin(t * 0.006 + i * 7) + 0.04 * sin(t * 0.015 + i)),
      );
      glow.intensity = 6 + 0.55 * sin(t * 0.009) + 0.32 * cos(t * 0.021);
    },
    objects,
    change(o) {
      o.userData.lit = !o.userData.lit;
      o.material.color.setHex(o.userData.lit ? 0xffb343 : 0x251e21);
    },
  };
}
