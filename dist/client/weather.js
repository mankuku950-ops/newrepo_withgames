import * as T from "./vendor/three.module.min.js";
import { local } from "./walk.js";
export function weather(scene, button) {
  const modes = ["Clear", "Snow", "Blizzard"];
  const n = 2700,
    points = new Float32Array(n * 3),
    rates = new Float32Array(n);
  const geom = new T.BufferGeometry(),
    attr = new T.BufferAttribute(points, 3).setUsage(T.DynamicDrawUsage);
  geom.setAttribute("position", attr);
  const pixels = new Uint8Array(16 * 16 * 4);
  for (let i = 0; i < 256; i++)
    pixels.set(
      [
        255,
        255,
        255,
        255 *
          Math.max(0, 1 - Math.hypot((i % 16) - 7.5, (i >> 4) - 7.5) / 8) **
            0.65,
      ],
      i * 4,
    );
  const sprite = new T.DataTexture(pixels, 16, 16);
  sprite.needsUpdate = true;
  const flakes = new T.Points(
    geom,
    new T.PointsMaterial({
      map: sprite,
      size: 0.046,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    }),
  );
  flakes.frustumCulled = false;
  scene.add(flakes);
  const sun = scene.children.find((m) => m.isDirectionalLight);
  const dome = scene.children.find(
    (m) =>
      m.geometry?.type === "SphereGeometry" &&
      m.geometry.parameters.radius === 110,
  );
  const coords = Float32Array.from(
    { length: n * 3 },
    () => Math.random() * 30 - 15,
  );
  for (let i = 0; i < n; i++) {
    coords[3 * i + 1] = Math.random() * 15 - 6;
    rates[i] = 0.5 + Math.random();
  }
  let mode = 1;
  function set(k) {
    mode = k;
    button.textContent = "Weather · " + modes[k];
    geom.setDrawRange(0, [0, 1150, n][k]);
    flakes.visible = k > 0;
    scene.fog.density = [0.014, 0.025, 0.057][k];
    scene.fog.color.setHex([0xe9dce1, 0xced5df, 0xb3c0cf][k]);
    sun.intensity = [3.3, 2.35, 0.95][k];
    dome.material.color.setHex([0xffffff, 0xd5e0f2, 0xa8bbcf][k]);
  }
  button.onclick = () => set((mode + 1) % 3);
  set(mode);
  const step = (dt, time, eye) => {
    if (!mode) return;
    const wind = mode === 2 ? 4 + 0.9 * Math.sin(time * 0.001) : 0.29;
    for (let i = 0; i < geom.drawRange.count; i++) {
      const j = i * 3;
      coords[j] += dt * (wind + 0.28 * Math.sin(i + time * 0.0016));
      coords[j + 1] -= dt * rates[i] * (mode === 2 ? 2.6 : 1);
      if (coords[j + 1] < -6) coords[j + 1] += 15;
      for (let k = 0; k <= 2; k += 2) {
        const center = k ? eye.z : eye.x;
        if (coords[j + k] - center > 15) coords[j + k] -= 30;
        if (coords[j + k] - center < -15) coords[j + k] += 30;
      }
      const x = coords[j],
        z = coords[j + 2],
        y = coords[j + 1];
      const [u, v] = local(x, z);
      const inside = Math.abs(u) < 2.48 && Math.abs(v) < 2.48 && y < 3.5;
      const near = (x - eye.x) ** 2 + (z - eye.z) ** 2 < 0.18;
      attr.setXYZ(i, x, inside || near ? -25 : y, z);
    }
    attr.needsUpdate = true;
  };
  step.set = (k) => {
    if (mode !== k) set(k);
  };
  return step;
}
