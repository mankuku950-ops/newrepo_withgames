import * as T from "./vendor/three.module.min.js";
// Tileable multi-scale noise for rough limestone, snow and grain.
export function surface(wood = false) {
  const n = 256,
    bytes = new Uint8Array(n * n * 4);
  let seed = 983;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const layers = [4, 8, 16, 32, 64, 128, 256].map((size) => {
    const values = Float32Array.from({ length: size * size }, random);
    return (u, v) => {
      const x = u * size,
        y = v * size,
        i = Math.floor(x),
        j = Math.floor(y);
      const at = (a, b) => values[(a % size) + (b % size) * size];
      const mix = T.MathUtils.lerp;
      return mix(
        mix(at(i, j), at(i + 1, j), x - i),
        mix(at(i, j + 1), at(i + 1, j + 1), x - i),
        y - j,
      );
    };
  });
  for (let i = 0; i < n * n; i++) {
    const u = (i % n) / n,
      v = Math.floor(i / n) / n;
    let f = 0;
    for (let k = 0; k < 7; k++) f += layers[k](u, v) * (1 - k * 0.07);
    const c = Math.min(
      255,
      132 +
        f * 34 +
        (wood ? 24 * Math.sin(180 * v + 7 * f + Math.cos(u * 9)) : 0),
    );
    bytes.set([c, c, c, 255], 4 * i);
  }
  const t = new T.DataTexture(bytes, n, n);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}
export function sky(scene, rand) {
  const dome = new T.SphereGeometry(110, 64, 48),
    cols = [];
  const p = dome.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 110,
      x = p.getX(i) / 110,
      z = p.getZ(i) / 110;
    const c = new T.Color(0xffdfc3).lerp(
      new T.Color(0x5779a0),
      Math.min(1, Math.max(0, y * 1.9)),
    );
    c.lerp(
      new T.Color(0xfff5e1),
      Math.exp(-12 * ((x + 0.91) ** 2 + (z + 0.36) ** 2 + (y - 0.19) ** 2)),
    );
    cols.push(...c.toArray());
  }
  dome.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  scene.add(
    new T.Mesh(
      dome,
      new T.MeshBasicMaterial({
        side: T.BackSide,
        vertexColors: true,
        fog: false,
      }),
    ),
  );
  const ridge = new T.PlaneGeometry(1, 1, 384, 24),
    v = ridge.attributes.position,
    colors = [];
  for (let i = 0; i < v.count; i++) {
    const b = v.getX(i) * Math.PI * 2,
      t = v.getY(i) + 0.5;
    const h =
      t *
        (18 +
          5 * Math.sin(7 * b) +
          3 * Math.cos(19 * b) +
          2 * Math.sin(37 * b) +
          rand() * 2) -
      6;
    const r = 47 + t * 23 + rand() * 2;
    v.setXYZ(i, r * Math.sin(b), h, r * Math.cos(b));
    colors.push(
      ...new T.Color(h > 7 + rand() * 4 ? 0xfffafa : 0x73849b).toArray(),
    );
  }
  ridge.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  ridge.computeVertexNormals();
  scene.add(
    new T.Mesh(
      ridge,
      new T.MeshLambertMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        flatShading: true,
      }),
    ),
  );
}
