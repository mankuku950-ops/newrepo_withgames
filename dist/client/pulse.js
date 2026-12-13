import * as T from "./vendor/three.module.min.js";
import { mergeGeometries } from "./vendor/BufferGeometryUtils.js";

import { weapons } from "./arsenal.js";

// All characters share the same geometry and materials.
const templates = [];
const models = [];
export async function loadBlasters(loader) {
  await Promise.all(
    ["moon", "ember"].map(async (file, i) => {
      const { scene } = await loader.loadAsync("./keep/" + file + ".glb");
      scene.scale.setScalar(i ? 0.795 : 0.84);
      scene.position.set(0, i ? -0.052 : -0.022, i ? -0.287 : -0.087);
      scene.traverse((m) => {
        if (m.isMesh) {
          // Retain the original value map and replace the plastic palette
          // with cool gunmetal and warm oxidised bronze.
          m.material.metalness = 0.52;
          m.material.roughness = 0.36;
          m.material.color.setHex(0xffffff);
          m.material.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              "#include <map_fragment>",
              `
              #include <map_fragment>
              float enamel=dot(diffuseColor.rgb,vec3(.29,.57,.14));
              diffuseColor.rgb=mix(vec3(.026,.035,.052),${i ? "vec3(.58,.29,.115)" : "vec3(.31,.37,.52)"},smoothstep(.04,.74,enamel));
            `,
            );
          };
          m.material.customProgramCacheKey = () => "enamel-" + i;
        }
      });
      models[i + 1] = scene;
    }),
  );
}
export function pulse(id = 0) {
  if (templates[id]) return templates[id].clone();
  const { color, tip, name } = weapons[id];
  const shell = [],
    glow = [],
    halo = [];
  const iron = 0x394d68,
    silver = 0x9ba4ac,
    dark = 0x151925,
    gold = 0xe8a957,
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
  if (id) {
    // A rotating magic seal on the rear face of the Kenney blasters.
    const z = id === 1 ? 0.052 : 0.063;
    const r = id === 1 ? 0.032 : 0.043;
    prism(shell, dark, r, 0.017, z, 12);
    add(shell, new T.TorusGeometry(r, 0.004, 6, 24), gold, 0, 0, z + 0.008);
    add(
      glow,
      new T.TorusGeometry(
        r * 0.72,
        0.002,
        6,
        24,
        id === 1 ? 4.5 : Math.PI * 2,
      ).rotateZ(0.93),
      color,
      0,
      0,
      z + 0.01,
    );
    for (let i = 0; i < (id === 1 ? 2 : 4); i++)
      add(
        halo,
        new T.OctahedronGeometry(1)
          .scale(0.006, r * 0.57, 0.006)
          .rotateZ((i * Math.PI) / 4),
        i % 2 ? color : 0xfff6db,
        0,
        0,
        z + 0.012,
      );
  } else {
    prism(shell, iron, 0.079, 0.31, -0.115, 8);
    box(shell, dark, 0, -0.066, 0, 0.065, 0.16, 0.083, -0.21);
    box(shell, iron, 0, -0.097, -0.156, 0.09, 0.14, 0.114, 0.14);
    box(shell, gold, 0, -0.16, -0.165, 0.096, 0.016, 0.12);
    // Enamel saddle with stepped brass edges and a row of inlaid diamonds.
    box(shell, dark, 0, 0.071, -0.09, 0.086, 0.019, 0.239);
    for (const s of [-1, 1]) {
      box(shell, gold, s * 0.038, 0.081, -0.09, 0.006, 0.008, 0.242);
      box(shell, silver, s * 0.027, 0.081, -0.09, 0.002, 0.004, 0.232);
      for (let i = 0; i < 8; i++)
        box(
          shell,
          i % 2 ? dark : iron,
          s * 0.056,
          0.055,
          0.01 - i * 0.029,
          0.014,
          0.012,
          0.022,
        );
    }
    for (let i = 0; i < 6; i++) {
      const z = -0.002 - i * 0.034;
      add(
        shell,
        new T.BoxGeometry(0.024, 0.004, 0.024).rotateY(Math.PI / 4),
        gold,
        0,
        0.082,
        z,
      );
      add(
        glow,
        new T.BoxGeometry(0.016, 0.004, 0.016).rotateY(Math.PI / 4),
        i === 0 ? 0xffbe63 : ice,
        0,
        0.085,
        z,
      );
    }
    // A rotating astrolabe on the back of the Stormcoil.
    prism(shell, dark, 0.083, 0.022, 0.036, 12);
    prism(shell, gold, 0.084, 0.005, 0.043, 12);
    prism(shell, iron, 0.071, 0.01, 0.05, 12);
    prism(shell, dark, 0.061, 0.01, 0.055, 24);
    for (const r of [0.075, 0.061, 0.035])
      add(
        shell,
        new T.TorusGeometry(r, 0.003, 6, 36),
        gold,
        0,
        0,
        r > 0.07 ? 0.047 : 0.06,
      );
    add(glow, new T.TorusGeometry(0.031, 0.0016, 5, 36), ice, 0, 0, 0.061);
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      add(
        i % 3 ? shell : glow,
        new T.BoxGeometry(0.004, i % 3 ? 0.009 : 0.016, 0.004).rotateZ(a),
        i % 3 ? gold : ice,
        -Math.sin(a) * 0.048,
        Math.cos(a) * 0.048,
        0.061,
      );
      if (i % 3 === 0)
        add(
          shell,
          new T.CylinderGeometry(0.004, 0.004, 0.005, 6).rotateX(1.571),
          silver,
          -Math.sin(a) * 0.068,
          Math.cos(a) * 0.068,
          0.056,
        );
    }
    for (let i = 0; i < 4; i++)
      add(
        halo,
        new T.OctahedronGeometry(1)
          .scale(0.008, 0.028, 0.009)
          .rotateZ((i * Math.PI) / 4),
        i % 2 ? 0x239bc3 : ice,
        0,
        0,
        0.063,
      );
    add(glow, new T.IcosahedronGeometry(0.009), 0xffffff, 0, 0, 0.069);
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
    for (let i = 0; i < 6; i++) {
      const z = -0.327 - 0.026 * i;
      add(shell, new T.TorusGeometry(0.051, 0.004, 6, 20), gold, 0, 0, z);
    }
    prism(glow, 0x24bcd6, 0.041, 0.28, -0.401);
    for (const z of [-0.237, -0.302, -0.49, -0.536]) {
      prism(shell, dark, 0.078, 0.031, z);
      prism(shell, gold, 0.08, 0.009, z - 0.007);
      add(glow, new T.TorusGeometry(0.071, 0.004, 5, 16), ice, 0, 0, z - 0.017);
    }
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      const tooth = new T.BoxGeometry(0.019, 0.014, 0.116).rotateZ(a);
      add(
        halo,
        tooth,
        j % 2 ? 0xc48741 : 0x41bcd8,
        -0.075 * Math.sin(a),
        0.075 * Math.cos(a),
        -0.397,
      );
    }
  }
  // Cloisonné side panels, brass fasteners and a socket for the rune cell.
  const width = id === 0 ? 0.084 : id === 1 ? 0.05 : 0.059;
  const depth = id === 1 ? 0.13 : id === 2 ? 0.32 : 0.205;
  for (const side of [-1, 1]) {
    const x = width * side;
    box(shell, dark, x, 0.011, -depth / 2, 0.01, 0.048, depth);
    for (const y of [-0.012, 0.034]) {
      box(
        shell,
        gold,
        x + side * 0.006,
        y,
        -depth / 2,
        0.006,
        0.004,
        depth + 0.004,
      );
      box(
        shell,
        silver,
        x + side * 0.008,
        y + 0.002,
        -depth / 2,
        0.003,
        0.0015,
        depth,
      );
    }
    for (let i = 0; i < 7; i++) {
      const z = (-depth * (i + 0.5)) / 7;
      box(
        shell,
        iron,
        x + side * 0.006,
        0.011,
        z,
        0.009,
        0.034,
        depth * 0.112,
        -0.3,
      );
      box(
        glow,
        i === 0 ? 0xffe999 : color,
        x + side * 0.012,
        0.011,
        z,
        0.004,
        0.019,
        0.004,
        -0.32,
      );
    }
    for (const z of [-depth, -0.006]) {
      add(
        shell,
        new T.CylinderGeometry(0.006, 0.006, 0.007, 6).rotateZ(1.571),
        gold,
        x + side * 0.009,
        0.012,
        z,
      );
    }
  }
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7;
    const r = id === 0 ? 0.075 : id === 1 ? 0.038 : 0.05;
    add(
      shell,
      new T.BoxGeometry(0.003, i % 2 ? 0.006 : 0.011, 0.004).rotateZ(a),
      i % 2 ? gold : silver,
      -Math.sin(a) * r,
      Math.cos(a) * r,
      id === 1 ? 0.063 : 0.073,
    );
  }
  const cell = [],
    energy = [];
  // Three distinct fantasy power sources. The supporting glove follows
  // the animated cell transform instead of a separate approximation.
  const dock = -width - (id === 2 ? 0.042 : 0.024);
  const socketZ = [-0.122, -0.074, -0.17][id],
    socketY = [-0.046, -0.032, -0.039][id];
  box(shell, iron, dock + 0.016, -0.017, socketZ, 0.062, 0.061, 0.068);
  if (id === 0) {
    // Tall fluted brass cage around an exposed blue coil.
    add(
      energy,
      new T.CylinderGeometry(0.026, 0.026, 0.118, 12),
      color,
      0,
      0,
      0,
    );
    for (const y of [-0.06, -0.048, 0.047, 0.06])
      add(
        cell,
        new T.CylinderGeometry(0.036, 0.036, 0.012, 12),
        Math.abs(y) === 0.06 ? gold : dark,
        0,
        y,
        0,
      );
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3;
      add(
        cell,
        new T.BoxGeometry(0.008, 0.108, 0.01).rotateY(a),
        iron,
        0.03 * Math.sin(a),
        0,
        0.03 * Math.cos(a),
      );
      add(
        cell,
        new T.TorusGeometry(0.027, 0.0025, 5, 16).rotateX(1.42),
        gold,
        0,
        -0.04 + j * 0.015,
        0,
      );
    }
  } else if (id === 1) {
    // Short lunar token set in a silver bezel.
    add(
      cell,
      new T.CylinderGeometry(0.044, 0.044, 0.028, 12).rotateX(Math.PI / 2),
      dark,
      0,
      0,
      0,
    );
    add(cell, new T.TorusGeometry(0.041, 0.004, 6, 22), silver, 0, 0, 0.015);
    add(
      energy,
      new T.TorusGeometry(0.025, 0.008, 7, 18, 4.38).rotateZ(0.97),
      color,
      0,
      0,
      0.016,
    );
    add(energy, new T.OctahedronGeometry(0.008), 0xffffff, 0.016, 0, 0.022);
    for (let i = 0; i < 8; i++)
      add(
        cell,
        new T.SphereGeometry(0.003, 5, 4),
        gold,
        0.036 * Math.cos(i * 0.785),
        0.036 * Math.sin(i * 0.785),
        0.019,
      );
  } else {
    // Copper honeycomb drum and seven incandescent ember sockets.
    add(
      cell,
      new T.CylinderGeometry(0.06, 0.057, 0.117, 12).rotateX(Math.PI / 2),
      iron,
      0,
      0,
      0,
    );
    for (const z of [-0.055, -0.043, 0.044, 0.055])
      add(cell, new T.TorusGeometry(0.059, 0.005, 5, 18), gold, 0, 0, z);
    for (let j = 0; j < 7; j++) {
      const a = (j * Math.PI) / 3,
        r = j === 6 ? 0 : 0.036;
      add(
        cell,
        new T.CylinderGeometry(0.017, 0.017, 0.012, 6).rotateX(Math.PI / 2),
        dark,
        r * Math.sin(a),
        r * Math.cos(a),
        0.06,
      );
      add(
        energy,
        new T.CylinderGeometry(0.011, 0.011, 0.008, 6).rotateX(Math.PI / 2),
        j === 6 ? 0xffe3ac : color,
        r * Math.sin(a),
        r * Math.cos(a),
        0.065,
      );
      if (j < 6)
        box(
          energy,
          color,
          0.059 * Math.sin(a),
          0.059 * Math.cos(a),
          0,
          0.007,
          0.007,
          0.074,
        );
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = -0.032 - i * 0.018;
      add(
        shell,
        new T.CylinderGeometry(0.004, 0.004, 0.005, 6).rotateZ(1.57),
        silver,
        side * (width + 0.01),
        0.031,
        z,
      );
    }
  }
  const solid = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.32,
    metalness: 0.48,
    emissive: 0x090b10,
  });
  const light = new T.MeshBasicMaterial({ vertexColors: true });
  const template = new T.Group();
  template.name = name;
  templates[id] = template;
  const body = new T.Mesh(mergeGeometries(shell), solid);
  const inset = new T.Mesh(mergeGeometries(glow), light);
  const rotor = new T.Mesh(mergeGeometries(halo), light);
  rotor.name = "halo";
  const spark = new T.Mesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.77,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  spark.name = "spark";
  spark.position.z = tip - 0.07;
  spark.visible = false;
  const crystal = new T.Group();
  crystal.name = "Rune cell";
  crystal.userData = { dock, socketY, socketZ, id };
  crystal.position.set(dock, socketY, socketZ);
  crystal.add(
    new T.Mesh(mergeGeometries(cell), solid),
    new T.Mesh(mergeGeometries(energy), light),
  );
  template.add(body, inset, rotor, spark, crystal);
  if (models[id]) template.add(models[id]);
  return template.clone();
}

export function animatePulse(model, age, dt, reload = 0) {
  const crystal = model.getObjectByName("Rune cell");
  const { dock, socketY, socketZ, id } = crystal.userData;
  const removal = T.MathUtils.smoothstep(reload, 0.14, 0.34);
  const insertion = T.MathUtils.smoothstep(reload, 0.39, 0.73);
  const amount = removal * (1 - insertion);
  crystal.position.set(
    dock - amount * [0.18, 0.13, 0.21][id],
    socketY - amount * [0.245, 0.227, 0.215][id],
    socketZ + amount * [0.04, 0.082, 0.014][id],
  );
  crystal.rotation.set(
    0.22 * amount,
    0.24 * amount,
    (id === 1 ? 1.2 : id === 2 ? -1.06 : -0.23) * amount,
  );
  crystal.visible = reload < 0.32 || reload > 0.37;
  const power = Math.max(0, 1 - age / 105);
  const spark = model.getObjectByName("spark");
  spark.visible = age < 48;
  spark.scale.set(0.067 * power, 0.059 * power, 0.14 * power);
  model.getObjectByName("halo").rotation.z += dt * (0.55 + 12 * power);
  // Only the prop moves. The XR camera and controller pose stay fixed.
  model.position.z = power * power * 0.026;
}
