import * as T from "./vendor/three.module.min.js";
import { pulse, animatePulse } from "./pulse.js";
import { drops, weapons } from "./arsenal.js";

function plaque(weapon) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 112;
  const c = canvas.getContext("2d");
  const accent = "#" + weapon.color.toString(16);
  c.fillStyle = "#0e101def";
  c.beginPath();
  c.roundRect(4, 4, 504, 104, 14);
  c.fill();
  c.strokeStyle = accent;
  c.lineWidth = 4;
  c.stroke();
  c.fillStyle = "#fff6db";
  c.font = "bold 36px Georgia";
  c.textAlign = "center";
  c.fillText(weapon.name, 256, 49);
  c.font = "600 23px system-ui";
  c.fillStyle = accent;
  c.fillText("WALK TO COLLECT   ·   " + weapon.size, 256, 87);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.SpriteMaterial({ map, transparent: true, depthWrite: false });
}

export function pickups(scene) {
  const labels = new Map();
  const hoop = new T.TorusGeometry(0.49, 0.013, 6, 40).rotateX(Math.PI / 2);
  const base = new T.CylinderGeometry(0.53, 0.61, 0.095, 12);
  const slate = new T.MeshStandardMaterial({ color: 0x2e3345 });
  const stations = drops.map(({ x, z, id }) => {
    const group = new T.Group();
    group.position.set(x, 0, z);
    scene.add(group);
    const pedestal = new T.Mesh(base, slate);
    pedestal.position.y = 0.049;
    const ring = new T.Mesh(
      hoop,
      new T.MeshBasicMaterial({ color: weapons[id].color }),
    );
    ring.position.y = 0.105;
    const model = pulse(id);
    const pivot = new T.Group();
    const offset = new T.Group();
    offset.position.z = -weapons[id].tip * 0.42;
    offset.add(model);
    pivot.add(offset);
    pivot.scale.setScalar(id === 1 ? 2.1 : 1.36);
    if (!labels.has(id)) labels.set(id, plaque(weapons[id]));
    const label = new T.Sprite(labels.get(id));
    label.position.y = 1.54;
    group.add(pivot, ring, pedestal, label);
    return { id, group, pivot, model, label };
  });
  return (eye, t, dt, owned) => {
    for (const { id, group, pivot, model, label } of stations) {
      const d = eye.distanceTo(group.position);
      group.visible = !owned.has(id) && d < 23;
      if (!group.visible) continue;
      pivot.position.y = 0.89 + 0.075 * Math.sin(t * 0.0027);
      pivot.rotation.y = 1.55 + 0.46 * Math.sin(t * 0.0015);
      animatePulse(model, Infinity, dt);
      const w = T.MathUtils.clamp(d * 0.226, 0.72, 1.95);
      label.scale.set(w, (w * 112) / 512, 1);
      label.visible = d < 11;
    }
  };
}
