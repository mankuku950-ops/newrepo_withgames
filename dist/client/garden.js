import * as THREE from "./vendor/three.module.min.js";
export function garden(scene) {
  scene.add(new THREE.HemisphereLight(0xeaf5ff, 0x596c47, 2.1));
  const sun = new THREE.DirectionalLight(0xffe0b5, 2.5);
  sun.position.set(-6, 12, 7);
  scene.add(sun);
  function mat(color, extra = {}) {
    return new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
  }
  function mesh(geo, material, x, y, z) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  }
  const island = mesh(
    new THREE.CylinderGeometry(9, 7, 1.4, 64),
    mat(0x526c61),
    0,
    -0.75,
    0,
  );
  mesh(
    new THREE.CylinderGeometry(8.96, 8.96, 0.12, 64),
    mat(0x91b58b),
    0,
    -0.06,
    0,
  );
  mesh(
    new THREE.CylinderGeometry(3.2, 3.2, 0.08, 48),
    mat(0xd0c9b4),
    0,
    0.04,
    -1,
  );
  const post = new THREE.BoxGeometry(0.12, 0.35, 0.12);
  const edgeMat = mat(0xf0dfb8);
  for (let i = 0; i < 36; i++) {
    let a = (i * Math.PI) / 18;
    mesh(post, edgeMat, Math.cos(a) * 8.5, 0.175, Math.sin(a) * 8.5);
  }
  const objects = [];
  const colors = [0x45c9ff, 0xffbc57, 0xb98cff, 0x72edb0, 0xff7190];
  const shapes = [
    new THREE.BoxGeometry(0.72, 0.72, 0.72),
    new THREE.IcosahedronGeometry(0.55, 1),
    new THREE.TorusKnotGeometry(0.36, 0.13, 80, 10),
  ];
  for (let i = 0; i < 3; i++) {
    let x = (i - 1) * 2.15,
      z = -1.7;
    mesh(
      new THREE.CylinderGeometry(0.64, 0.78, 0.55, 32),
      mat(0x354a5e),
      x,
      0.275,
      z,
    );
    mesh(
      new THREE.CylinderGeometry(0.63, 0.63, 0.035, 32),
      mat(0xb5d8dd),
      x,
      0.56,
      z,
    );
    let o = mesh(
      shapes[i],
      mat(colors[i], {
        emissive: colors[i],
        emissiveIntensity: 0.22,
        metalness: 0.2,
        roughness: 0.32,
      }),
      x,
      1.37,
      z,
    );
    o.userData = { index: i, base: 1.37 };
    objects.push(o);
  }
  const trunk = mat(0x78634c),
    leaf = mat(0x427e69),
    leaf2 = mat(0x68a67b);
  for (const [x, z, s] of [
    [-5, -3, 1],
    [4.8, -4, 1.15],
    [-5.5, 2, 0.8],
    [5.8, 2, 0.85],
    [-2.8, -6, 1.1],
    [2.4, -6, 0.95],
  ]) {
    mesh(
      new THREE.CylinderGeometry(0.12 * s, 0.22 * s, 1.8 * s, 7),
      trunk,
      x,
      0.9 * s,
      z,
    );
    mesh(new THREE.ConeGeometry(0.93 * s, 2.2 * s, 8), leaf, x, 2.1 * s, z);
    mesh(new THREE.ConeGeometry(0.7 * s, 1.6 * s, 8), leaf2, x, 3 * s, z);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const r = 20 + (i % 3) * 5;
    const mountain = mesh(
      new THREE.ConeGeometry(4 + (i % 4), 8 + (i % 5) * 1.6, 6),
      mat(i % 2 ? 0x7996a8 : 0x6c899b),
      Math.cos(a) * r,
      -3,
      Math.sin(a) * r,
    );
    mountain.rotation.y = i;
  }
  const ring = mesh(
    new THREE.TorusGeometry(1.0, 0.025, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0xfff1b3 }),
    0,
    2.6,
    -5,
  );
  ring.rotation.y = 0.2;
  function change(o) {
    o.userData.index = (o.userData.index + 1) % colors.length;
    const c = colors[o.userData.index];
    o.material.color.setHex(c);
    o.material.emissive.setHex(c);
  }
  return { objects, ring, change };
}
