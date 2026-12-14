// Two loops link the courtyard and throne room. All room coordinates are
// local to the keep floor, with negative X on the library side.
import * as T from "../vendor/three.module.min.js";
import {
  box,
  round,
  add,
  wall,
  mesh,
  walls,
  bake,
  scene,
  timber,
  gold,
  flag,
  iron,
  stone,
  slate,
  texture,
} from "./kit.js";
import { seed } from "./valley.js";
const Y = 7.63,
  PI = Math.PI,
  rand = seed(813),
  sides = [-1, 1];
const detail = new T.Group();
const paint = (color) => new T.MeshLambertMaterial({ color });
const jade = paint(0x175652),
  wine = paint(0x762339),
  blue = paint(0x223954),
  linen = paint(0xffdfae),
  sage = paint(0x567441);
const light = new T.MeshBasicMaterial({ color: 0xffe499 });
const magic = new T.MeshBasicMaterial({ color: 0x5affde });
const block = (x, z, w, d) => walls.push([x, z, w / 2, d / 2]);
const beam = (m, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) =>
  box(m, x, Y + y, z, w, h, d, rx, ry, rz);
const column = (m, x, y, z, r, h, t = r, n = 12) =>
  round(m, x, Y + y, z, r, h, t, n);
function orb(m, x, y, z, r, scale = 1) {
  add(new T.SphereGeometry(r, 10, 7).scale(1, scale, 1), m, x, Y + y, z);
}
function arch(x, z, sideways) {
  const piece = (u, y, w, h, d, tilt = 0) =>
    sideways
      ? beam(stone, x, y, z + u, d, h, w, -tilt)
      : beam(stone, x + u, y, z, w, h, d, 0, 0, tilt);
  piece(0, 4.97, 2.72, 1.77, 0.75);
  for (const s of sides) {
    piece(s * 1.29, 1.52, 0.29, 3.04, 0.91);
    piece(s * 1.29, 2.94, 0.48, 0.24, 1.03);
    piece(s * 0.68, 3.54, 2.03, 0.33, 0.95, -s * 0.76);
    for (let j = 0; j < 5; j++)
      piece(
        s * (1.28 - j * 0.12),
        3.17 + j * 0.21,
        0.17 + j * 0.24,
        0.23,
        0.71,
      );
  }
}
export function wingShell(s) {
  // Short sections below the continuous upper wall leave two hall entrances.
  const x = 8.65 * s;
  beam(stone, x, 13.85, -42, 0.65, 16.3, 15);
  for (const [a, b] of [
    [-49.5, -45.85],
    [-43.15, -39.6],
    [-36.9, -32.3],
    [-29.6, -27.5],
  ])
    wall(stone, x, Y, (a + b) / 2, 0.65, 5.8, b - a);
  for (const z of [-44.5, -38.25, -30.95]) arch(x, z, true);
  for (const [z, c] of [
    [-27.5, 11.65],
    [-40.9, 16.6],
  ]) {
    for (const [a, b] of [
      [8.95, c - 1.35],
      [c + 1.35, 20],
    ])
      wall(stone, (s * (a + b)) / 2, Y, z, b - a, 5.8, 0.64);
    arch(s * c, z, false);
  }
  beam(slate, 14.48 * s, 5.84, -38.55, 11.75, 0.36, 22.75);
  for (let k = 0; k < 8; k++) {
    const z = -28.2 - 2.94 * k;
    beam(timber, 14.5 * s, 5.46, z, 11.4, 0.42, 0.32);
    for (const t of sides) {
      const end = s * 14.5 + t * 5.2;
      beam(timber, end, 4.7, z, 0.28, 1.6, 0.32);
      beam(timber, end - t * 0.64, 4.86, z, 2.15, 0.22, 0.24, 0, 0, -t * 0.75);
    }
  }
  for (let j = 0; j < 11; j++)
    beam(stone, (9.45 + j) * s, 6.39, -27.48, 0.59, 1.05, 0.77);
}
// Labels live in 3D so a headset wearer gets the same directions.
function plaque(x, y, z, a, w, title, subtitle) {
  if (typeof document === "undefined") return;
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 192;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#2e211b";
  ctx.fillRect(0, 0, 768, 192);
  ctx.strokeStyle = "#deb66f";
  ctx.lineWidth = 7;
  ctx.strokeRect(6, 6, 756, 180);
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 732, 156);
  ctx.fillStyle = "#ffdfa6";
  ctx.textAlign = "center";
  ctx.font = "bold 52px Georgia,serif";
  ctx.fillText(title, 384, 89, 694);
  ctx.font = "italic 36px Georgia,serif";
  ctx.fillText(subtitle, 384, 145, 685);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  add(
    new T.PlaneGeometry(w, w / 4),
    new T.MeshBasicMaterial({ map }),
    x,
    Y + y,
    z,
    0,
    a,
  );
}
const titles = {
  winter: "Hunters in the Snow",
  babel: "The Tower of Babel",
  harvest: "The Harvesters",
  wedding: "The Peasant Wedding",
  toledo: "View of Toledo",
  census: "The Census at Bethlehem",
};
const contact = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader: `varying vec2 v;
 void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 v;void main(){vec2 p=2.*v-1.;
 gl_FragColor=vec4(.02,.01,.0,.59*(1.-smoothstep(.13,1.,dot(p,p))));}`,
});
function shadow(x, z, w, d) {
  add(new T.PlaneGeometry(w, d), contact, x, Y + 0.069, z, -PI / 2);
}
function court() {
  carpet(0, -29.8, 3.9, 8.7, wine);
  for (const s of sides) {
    const x = s * 4.42;
    beam(flag, x, 3.92, -34.19, 2.54, 6.55, 0.15);
    for (const t of sides)
      beam(gold, x + t * 1.15, 3.92, -34.07, 0.048, 6.54, 0.048);
    beam(gold, x, 4.42, -34.08, 0.85, 0.85, 0.13, 0, 0, PI / 4);
    beam(gold, x, 4.42, -34.05, 0.09, 2.35, 0.13);
    plaque(
      x,
      2.81,
      -34.01,
      0,
      2.6,
      s < 0 ? "‹  Royal Library" : "Banquet Hall  ›",
      s < 0 ? "West wing  ·  Observatory" : "East wing  ·  Apothecary",
    );
    column(stone, x, 0.48, -33.14, 0.53, 0.96, 0.41);
    column(gold, x, 1.03, -33.14, 0.51, 0.18);
    column(iron, x, 1.33, -33.14, 0.24, 0.45, 0.63);
    for (let j = 0; j < 6; j++)
      candle(
        x + 0.36 * Math.cos((j * PI) / 3),
        1.53,
        -33.14 + 0.36 * Math.sin((j * PI) / 3),
        0.25 + j * 0.054,
      );
    shadow(x, -33.14, 2.8, 2.4);
    block(x, -33.14, 0.97, 0.97);
  }
}

const records = [];
function canvasArt(name, x, z, angle, width, aspect) {
  const h = width / aspect,
    y = 2.52;
  const local = (m, dx, dy, dz, w, b, d) =>
    beam(
      m,
      x + dx * Math.cos(angle) + dz * Math.sin(angle),
      y + dy,
      z - dx * Math.sin(angle) + dz * Math.cos(angle),
      w,
      b,
      d,
      0,
      angle,
    );
  local(timber, 0, 0, 0, width + 0.46, h + 0.46, 0.16);
  for (const sign of sides) {
    for (const [margin, thick] of [
      [0.04, 0.075],
      [0.175, 0.068],
    ]) {
      local(
        gold,
        0,
        sign * (h / 2 + margin),
        0.115,
        width + margin * 2,
        thick,
        0.11,
      );
      local(
        gold,
        sign * (width / 2 + margin),
        0,
        0.115,
        thick,
        h + margin * 2,
        0.11,
      );
    }
    for (const other of sides)
      orb(
        gold,
        x +
          sign * (width / 2 + 0.17) * Math.cos(angle) +
          0.18 * Math.sin(angle),
        y + other * (h / 2 + 0.17),
        z -
          sign * (width / 2 + 0.17) * Math.sin(angle) +
          0.18 * Math.cos(angle),
        0.09,
      );
  }
  plaque(
    x + 0.12 * Math.sin(angle),
    y - h / 2 - 0.44,
    z + 0.12 * Math.cos(angle),
    angle,
    1.18,
    titles[name],
    name === "toledo" ? "El Greco" : "Pieter Bruegel the Elder",
  );
  const mat = new T.MeshBasicMaterial({ color: 0xd9c5aa });
  add(
    new T.PlaneGeometry(width, h),
    mat,
    x + 0.092 * Math.sin(angle),
    y + Y,
    z + 0.092 * Math.cos(angle),
    0,
    angle,
  );
  records.push({ mat, name });
}
function carpet(x, z, w, d, m) {
  beam(m, x, 0.025, z, w, 0.035, d);
  for (const s of sides) {
    beam(gold, x + s * (w / 2 - 0.17), 0.047, z, 0.048, 0.012, d - 0.2);
    beam(gold, x, 0.047, z + s * (d / 2 - 0.17), w - 0.2, 0.012, 0.048);
    for (let i = -2; i <= 2; i++)
      beam(
        gold,
        x + s * (w / 2 - 0.35),
        0.054,
        z + d * i * 0.17,
        0.17,
        0.012,
        0.17,
        0,
        PI / 4,
      );
  }
}
function desk(x, z, w, d) {
  beam(timber, x, 0.92, z, w, 0.15, d);
  for (const s of sides) {
    beam(gold, x + s * (w / 2 - 0.05), 0.95, z, 0.032, 0.045, d + 0.02);
    for (const t of sides)
      column(
        timber,
        x + s * (w / 2 - 0.22),
        0.48,
        z + t * (d / 2 - 0.19),
        0.126,
        0.96,
        0.094,
      );
  }
  block(x, z, w, d);
}
function candle(x, y, z, h = 0.29) {
  column(gold, x, y + 0.045, z, 0.113, 0.09, 0.066);
  column(linen, x, y + 0.08 + h / 2, z, 0.048, h);
  orb(light, x, y + h + 0.16, z, 0.038, 2.1);
}
function lantern(x, z, h = 3.72) {
  column(iron, x, (5.7 + h) / 2, z, 0.032, 5.7 - h);
  add(new T.TorusGeometry(0.85, 0.064, 6, 24), gold, x, Y + h, z, PI / 2);
  for (let j = 0; j < 8; j++) {
    const a = (PI * j) / 4;
    candle(x + 0.85 * Math.cos(a), h, z + 0.85 * Math.sin(a));
    if (j % 2 === 0)
      beam(
        iron,
        x + 0.44 * Math.cos(a),
        h,
        z + 0.44 * Math.sin(a),
        0.88,
        0.043,
        0.059,
        0,
        -a,
      );
  }
}
function library() {
  carpet(-14.3, -33.9, 6.9, 10.3, jade);
  for (const z of [-29.77, -33.56, -37.35]) {
    beam(timber, -19.83, 1.87, z, 0.24, 3.76, 3.77);
    for (const t of sides)
      beam(timber, -19.53, 1.87, z + t * 1.82, 0.69, 3.76, 0.13);
    for (let k = 0; k <= 6; k++) {
      const y = 0.19 + k * 0.56;
      beam(timber, -19.52, y, z, 0.81, 0.085, 3.61);
      if (k === 6) break;
      let v = z - 1.7;
      while (v < z + 1.46) {
        const h = 0.31 + 0.18 * rand(),
          d = 0.105 + 0.132 * rand();
        const m = [wine, blue, jade, timber, flag][Math.floor(rand() * 5)];
        beam(m, -19.45, y + 0.04 + h / 2, v + d / 2, 0.41, h, d - 0.013);
        if (rand() > 0.28)
          beam(gold, -19.24, y + 0.1, v + d / 2, 0.016, 0.024, d - 0.02);
        v += d;
      }
    }
    block(-19.58, z, 0.89, 3.77);
  }
  shadow(-14.3, -34, 6.8, 3.85);
  desk(-14.3, -34, 3.8, 1.61);
  for (const s of sides) {
    beam(
      linen,
      -14.3 + 0.28 * s,
      1.056,
      -33.8,
      0.55,
      0.078,
      0.71,
      0,
      0,
      0.12 * s,
    );
    for (let j = 0; j < 12; j++)
      beam(
        iron,
        -14.3 + 0.28 * s,
        1.099,
        -34.04 + 0.044 * j,
        0.34 + 0.093 * rand(),
        0.006,
        0.011,
        0,
        0,
        0.12 * s,
      );
    candle(-14.3 + 1.52 * s, 1, -34.38, 0.51);
    for (let i = 0; i < 4; i++)
      beam(
        i % 2 ? wine : blue,
        -14.3 + 1.19 * s,
        1.05 + i * 0.106,
        -33.8,
        0.58,
        0.1,
        0.67,
        0,
        0.32 * rand(),
      );
  }
  lantern(-14.2, -34);
  canvasArt("winter", -13.1, -40.48, 0, 4.44, 960 / 683);
  canvasArt("census", -16.9, -27.94, PI, 4.1, 960 / 665);
}
function feast() {
  carpet(14.35, -34.15, 6.27, 10.45, wine);
  shadow(14.4, -34, 5.74, 11.4);
  desk(14.4, -34, 2.35, 7.18);
  beam(flag, 14.4, 1.012, -34, 0.61, 0.024, 7.2);
  for (const s of sides) {
    const x = 14.4 + s * 1.77;
    beam(timber, x, 0.54, -34, 0.58, 0.15, 6.8);
    block(x, -34, 0.58, 6.8);
    for (let i = -2; i <= 2; i++) {
      const z = -34 + i * 1.32;
      if (!(i % 2)) beam(timber, x, 0.25, z, 0.47, 0.51, 0.23);
      const u = 14.4 + s * 0.78;
      column(gold, u, 1.023, z, 0.238, 0.05, 0.27, 16);
      column(linen, u, 1.054, z, 0.206, 0.024);
      orb(i % 2 ? sage : wine, u, 1.14, z, 0.089);
      column(gold, u, 1.13, z - 0.43, 0.046, 0.25);
      column(gold, u, 1.28, z - 0.43, 0.04, 0.19, 0.118);
    }
  }
  for (let i = -3; i <= 3; i++)
    candle(14.4, 1.04, -34 + i * 0.88, 0.26 + rand() * 0.32);
  for (const z of [-31.7, -36.3]) lantern(14.4, z);
  canvasArt("wedding", 19.88, -34, -PI / 2, 5, 960 / 663);
  canvasArt("harvest", 12.06, -40.48, 0, 4.3, 960 / 699);
}
const wheel = new T.Group();
const bubbles = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), magic, 21);
const drops = [],
  bubbleTransform = new T.Object3D();

function observatory() {
  carpet(-14.3, -45, 8.1, 5.78, blue);
  shadow(-14.2, -45.6, 5, 4.5);
  column(stone, -14.2, 0.42, -45.6, 1.28, 0.84, 0.97, 24);
  column(gold, -14.2, 0.9, -45.6, 1.06, 0.14, 1.06, 32);
  block(-14.2, -45.6, 2.3, 2.3);
  wheel.position.set(-14.2, Y + 2.44, -45.6);
  detail.add(wheel);
  mesh(new T.SphereGeometry(0.41, 24, 16), light, wheel);
  for (let i = 0; i < 4; i++) {
    const r = 0.79 + i * 0.21;
    const ring = mesh(new T.TorusGeometry(r, 0.027, 7, 60), gold, wheel);
    ring.rotation.set(0.33 + i * 0.52, 0.64 * i, 0.42 * i);
    mesh(
      new T.SphereGeometry(0.093 + i * 0.026, 12, 8),
      i % 2 ? magic : gold,
      ring,
    ).position.set(r, 0, 0);
  }
  canvasArt("babel", -14.2, -49.37, 0, 4.28, 960 / 702);
  for (const x of [-18.43, -10.22]) {
    column(stone, x, 0.61, -47.6, 0.46, 1.22, 0.37);
    column(gold, x, 1.28, -47.6, 0.5, 0.18);
    orb(magic, x, 1.74, -47.6, 0.39);
    block(x, -47.6, 0.92, 0.92);
  }
}
function apothecary() {
  carpet(14.4, -45.2, 8.28, 5.95, jade);
  desk(14.52, -47.94, 8.6, 1.42);
  for (let i = 0; i < 26; i++) {
    const x = 10.6 + i * 0.31,
      r = 0.085 + 0.054 * rand(),
      z = -47.8 + rand() * 0.42;
    orb([jade, magic, wine, blue][i % 4], x, 1.2, z, r, 1.42);
    column(gold, x, 1.4, z, 0.038, 0.23);
    column(timber, x, 1.53, z, 0.042, 0.062);
  }
  for (let i = 0; i < 5; i++) candle(11 + i * 1.72, 1, -48.38, 0.58);
  shadow(14.18, -44.76, 4.7, 4.7);
  column(iron, 14.18, 0.52, -44.76, 0.62, 1.02, 0.93, 20);
  column(gold, 14.18, 1, -44.76, 0.965, 0.087, 0.965, 20);
  column(magic, 14.18, 1.055, -44.76, 0.864, 0.034, 0.864, 20);
  block(14.18, -44.76, 1.88, 1.88);
  detail.add(bubbles);
  for (let i = 0; i < 21; i++) {
    drops.push([
      14.18 + rand() - 0.5,
      -44.76 + rand() - 0.5,
      0.025 + rand() * 0.043,
    ]);
  }
  canvasArt("toledo", 14.32, -49.36, 0, 2.21, 330 / 372);
  for (const x of [11.49, 17.21])
    for (let j = 0; j < 3; j++) {
      const y = 2.1 + j * 0.74;
      beam(timber, x, y, -49.1, 2.47, 0.1, 0.68);
      for (let i = -2; i <= 2; i++) {
        column(
          j % 2 ? jade : wine,
          x + 0.46 * i,
          y + 0.26,
          -49.05,
          0.148,
          0.42,
          0.174,
        );
        column(gold, x + 0.46 * i, y + 0.5, -49.05, 0.18, 0.081);
      }
    }
}
const lamp = new T.PointLight(0xffc47b, 37, 10);
const motes = new T.Points(
  new T.BufferGeometry(),
  new T.PointsMaterial({
    size: 0.028,
    color: 0xffdf9b,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: T.AdditiveBlending,
  }),
);
export function furnish() {
  court();
  library();
  feast();
  observatory();
  apothecary();
  lantern(0, -41.5, 5.4);
  bake(detail);
  const dust = [];
  for (let i = 0; i < 630; i++)
    dust.push(rand() * 38 - 19, Y + 0.5 + rand() * 4, -48 + rand() * 18);
  motes.geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(dust, 3),
  );
  detail.add(motes, lamp);
  scene.add(detail);
  detail.visible = false;
}
export function wingEffects(x, z, t) {
  detail.visible = z < -14 && Math.abs(x) < 34;
  if (!detail.visible) return;
  for (const record of records)
    if (!record.mat.map) {
      record.mat.map = texture("./art/" + record.name + ".webp");
      record.mat.needsUpdate = true;
    }
  motes.position.set(
    0.29 * Math.sin(t * 0.4),
    0.34 * Math.sin(t * 0.65),
    0.28 * Math.cos(t * 0.18),
  );
  wheel.rotation.set(0.31 * Math.sin(t * 0.42), t * 0.35, 0);
  drops.forEach(([dx, dz, r], i) => {
    const f = (t * 0.48 + i * 0.362) % 1;
    bubbleTransform.position.set(dx, Y + 1.1 + f * 1.81, dz);
    bubbleTransform.scale.setScalar(r * (1 - f * f));
    bubbleTransform.updateMatrix();
    bubbles.setMatrixAt(i, bubbleTransform.matrix);
  });
  bubbles.instanceMatrix.needsUpdate = true;
  const west = x < 0,
    back = z < -40.9;
  lamp.visible = Math.abs(x) > 6 && z < -25;
  lamp.position.set(
    west ? -14.2 : 14.3,
    Y + (back ? 2.6 : 3.2),
    back ? -45 : -34,
  );
  lamp.color.set(back ? (west ? 0x73caff : 0x37ffca) : 0xffbd72);
  lamp.intensity = (back ? 32 : 52) + 2 * Math.sin(t * 7) + Math.cos(t * 11);
}
