import { wingShell, furnish } from "./wings.js";
import * as T from "../vendor/three.module.min.js";
import {
  add,
  clock,
  texture,
  box,
  round,
  wall,
  mesh,
  timber,
  glow,
  slate,
  roof,
  stone,
  iron,
  plaster,
  flag,
  gold,
  cobble,
  door,
  prop,
  bake,
  walls,
} from "./kit.js";
import { village, random, PI, cos, sin, floor, abs, hypot } from "./valley.js";
const sides = [-1, 1];
const firelight = new T.ShaderMaterial({
  uniforms: { t: clock, fuel: { value: texture("../space/gas.webp", false) } },
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  blending: T.AdditiveBlending,
  vertexShader: `varying vec2 v;varying float seed;
 void main(){v=uv;seed=position.z*.079;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D fuel; uniform float t;varying vec2 v;varying float seed;
 void main(){
 vec3 q=texture2D(fuel,vec2(v.x*.53+seed,v.y*.23-.32*t)).rgb;
 float edge=abs(v.x-.5+.17*(q.r-.5)*v.y);
 float a=(1.-smoothstep(.26,.5,edge+.23*v.y))*smoothstep(0.,.18,v.y);
 float heat=(1.-smoothstep(.05,.95,v.y+.74*(q.g-.5)))*a;
 gl_FragColor=vec4(1.,.14+heat*.7,.023+.32*heat,heat);
 }`,
});
function flame(x, y, z, w, h) {
  add(new T.PlaneGeometry(w, h), firelight, x, y + h * 0.5, z);
}
function windowAt(x, y, z, w, h) {
  box(iron, x, y, z, w + 0.18, h + 0.2, 0.14);
  box(glow, x, y, z, w, h, 0.17);
  box(timber, x, y, z, 0.07, h, 0.22);
  box(timber, x, y + 0.13, z, w, 0.075, 0.22);
  box(stone, x, y - h / 2 - 0.12, z, w + 0.4, 0.15, 0.4);
}
function lancet(x, y, z, w, h) {
  windowAt(x, y, z, w, h);
  for (const s of sides) {
    box(stone, x + s * (w * 0.5 + 0.12), y, z + 0.11, 0.19, h + 0.25, 0.25);
    box(
      stone,
      x + s * w * 0.29,
      y + h * 0.5 + w * 0.45,
      z + 0.1,
      0.2,
      w * 1.27,
      0.29,
      0,
      0,
      s * 0.54,
    );
  }
  box(
    iron,
    x,
    y + h * 0.5 + w * 0.22,
    z,
    w * 0.67,
    w * 0.67,
    0.12,
    0,
    0,
    PI / 4,
  );
  box(
    glow,
    x,
    y + h * 0.5 + w * 0.22,
    z,
    w * 0.47,
    w * 0.47,
    0.15,
    0,
    0,
    PI / 4,
  );
}
function ridge(x, y, z, w, d, h, m) {
  const slope = Math.atan2(h, w / 2),
    len = Math.hypot(w / 2, h);
  for (const s of sides) {
    box(
      m,
      x + (s * w) / 4,
      y + h / 2,
      z,
      len + 0.5,
      0.22,
      d + 0.8,
      0,
      0,
      -s * slope,
    );
    for (const t of sides)
      box(
        timber,
        x + (s * w) / 4,
        y + h / 2 - 0.08,
        z + t * (d / 2 + 0.43),
        len + 0.7,
        0.28,
        0.21,
        0,
        0,
        -s * slope,
      );
  }
  box(timber, x, y + h, z, 0.28, 0.26, d + 1);
  for (let i = 0; i < 12; i++)
    box(
      plaster,
      x,
      y + (h * (i + 0.5)) / 12,
      z,
      Math.max(0.18, w * (1 - i / 12) - 0.75),
      h / 12 + 0.01,
      d,
    );
}
function house(x, z, i) {
  const y = 1.55,
    h = 3.4 + (i % 3) * 0.45;
  box(cobble, x, y - 0.35, z, 7.7, 0.7, 8.8);
  for (const s of sides) {
    wall(plaster, x + s * 3.52, y, z, 0.31, h, 8);
    wall(plaster, x + s * 2.2, y, z + 4, 2.67, h, 0.32);
    for (let k = -4; k <= 4; k += 2)
      box(timber, x + s * 3.56, y + h / 2, z + k, 0.39, h, 0.21);
    for (const t of sides) {
      box(
        timber,
        x + s * 3.695,
        y + h * 0.5,
        z + t * 2,
        0.18,
        h * 0.98,
        0.14,
        t * 0.57,
      );
      box(iron, x + s * 3.73, y + 1.7, z + t * 1, 0.2, 1.48, 1.1);
      box(glow, x + s * 3.75, y + 1.7, z + t * 1, 0.2, 1.3, 0.93);
      box(timber, x + s * 3.78, y + 1.72, z + t * 1, 0.22, 0.1, 1.2);
      box(timber, x + s * 3.78, y + 1.72, z + t * 1, 0.22, 1.5, 0.08);
      box(timber, x + s * 3.8, y + 0.92, z + t * 1, 0.48, 0.13, 1.47);
    }
    for (let k = 1; k <= 3; k++)
      box(
        timber,
        x + s * (k === 3 ? 3.54 : k * 0.93),
        y + h / 2,
        z + 4.15,
        0.19,
        h,
        0.22,
      );
    for (const k of [0.22, h - 0.18])
      box(timber, x + s * 3.58, y + k, z, 0.34, 0.29, 8.55);
    windowAt(x + s * 2.74, y + 1.65, z + 4.18, 0.83, 1.19);
    box(
      timber,
      x + s * 1.55,
      y + h - 0.78,
      z + 4.17,
      1.75,
      0.16,
      0.18,
      0,
      0,
      s * 0.69,
    );
    box(timber, x + s * 2.8, y + h / 2, z + 4.9, 0.18, h, 0.18);
  }
  wall(plaster, x, y, z - 4, 7.28, h, 0.31);
  box(timber, x, y + h - 0.13, z + 4.18, 7.55, 0.36, 0.26);
  box(timber, x, y + h / 2 + 1.15, z + 4, 1.9, h - 2.3, 0.43);
  box(timber, x, y + h - 0.05, z, 7.7, 0.15, 8.3);
  box(roof, x, y + h - 0.17, z + 4.58, 6.4, 0.16, 1.87, 0.28);
  ridge(x, y + h, z, 8.1, 8, 2.8 + random() * 1.5, i % 3 ? roof : slate);
  box(timber, x, y + h + 1.5, z + 4.13, 0.21, 3, 0.2);
  for (const s of sides)
    box(
      timber,
      x + s * 0.82,
      y + h + 0.89,
      z + 4.11,
      0.16,
      2.57,
      0.2,
      0,
      0,
      -s * 0.71,
    );
  box(stone, x + 2, y + h / 2, z - 2.98, 1.8, h, 1.25);
  box(iron, x + 2, y + 0.69, z - 2.29, 1.38, 1.28, 0.18);
  box(stone, x + 2, y + 1.48, z - 2.43, 2.06, 0.28, 1.18);
  for (let j = 0; j < 4; j++)
    box(
      timber,
      x + 1.58 + j * 0.27,
      y + 0.18,
      z - 2.13,
      0.18,
      0.18,
      0.53,
      0.25,
      0.18 * j,
    );
  flame(x + 2, y + 0.1, z - 1.93, 1.39, 1.04);
  box(timber, x - 1.4, y + 1.59, z - 3.49, 3.45, 0.16, 0.55);
  for (let j = 0; j < 9; j++)
    round(
      j % 2 ? iron : gold,
      x - 2.88 + j * 0.36,
      y + 1.86,
      z - 3.48,
      0.104,
      0.39,
      0.056,
    );
  box(stone, x + 2, y + h + 1.5, z - 2.98, 1, 4.8, 1);
  box(iron, x + 2, y + h + 3.94, z - 2.98, 1.21, 0.24, 1.2);
  door(x, y, z + 4, 1.77, 2.31);
  box(timber, x - 1.6, y + 0.88, z - 1.5, 2.6, 0.16, 1.13);
  walls.push([x - 1.6, z - 1.5, 1.3, 0.55]);
  for (const s of sides)
    for (const t of sides)
      box(timber, x - 1.6 + s, y + 0.44, z - 1.5 + t * 0.43, 0.16, 0.88, 0.16);
  for (const t of sides)
    prop("wooden_stool_01", x - 1.6, y, z - 1.5 + t * 1.24, 0.57);
  prop("wooden_lantern_01", x - 1.3, y + 0.96, z - 1.4, 0.58);
  prop("wine_barrel_01", x + 2.76, y, z - 1.28, 1.25);
  prop("wine_barrel_01", x + 2.35, 1.38, z + 4.97, 1.14);
  box(glow, x - 1.64, y + 1.89, z + 4.36, 0.19, 0.37, 0.21);
  if (!i)
    for (let k = 0; k < 3; k++)
      prop("wine_barrel_01", x + 2.64, y, z - 0.21 + k * 1.13, 1.1);
}
function tower(x, z, r, h, spire = true) {
  const y = 7.63;
  const overHall = z <= -36;
  const base = overHall ? (abs(x) > 10 ? 5.6 : 10) : -1.5;
  round(stone, x, y + (h + base) / 2, z, r, h - base, r * 0.92, 16);
  if (!overHall) walls.push([x, z, r * 0.87, r * 0.87]);
  for (const k of overHall ? [0.61, 0.91, 0.97] : [0.15, 0.61, 0.91, 0.97])
    round(stone, x, y + h * k, z, r * 1.08, 0.52, r * 1.1, 16);
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6,
      dx = sin(a) * r,
      dz = cos(a) * r;
    box(stone, x + dx, y + h + 0.25, z + dz, r * 0.31, 1.65, 0.64, 0, a);
    if (i % 2 === 0)
      for (let k = 0; k < 3; k++) {
        const scale = 0.991 - k * 0.021;
        box(
          iron,
          x + dx * scale,
          y + h * (0.32 + 0.21 * k),
          z + dz * scale,
          0.72,
          2.8,
          0.21,
          0,
          a,
        );
        box(
          glow,
          x + dx * scale,
          y + h * (0.32 + 0.21 * k),
          z + dz * scale,
          0.29,
          2.21,
          0.25,
          0,
          a,
        );
      }
  }
  if (spire) {
    const length = h * 0.53;
    round(slate, x, y + h + length / 2, z, r * 1.17, length, 0.12, 12);
    round(slate, x, y + h + 1, z, r * 1.26, 2, r * 0.94);
    round(gold, x, y + h + length + 1.3, z, 0.104, 3);
    box(flag, x + 1.4, y + h + length + 1.84, z, 2.8, 1.31, 0.09, 0, 0.12);
  }
}
function castle() {
  const y = 7.63;
  box(cobble, 0, y - 1.5, -36.5, 42, 3, 29);
  for (const s of sides) {
    wall(stone, s * 11.73, y, -22.5, 18.55, 8, 1.05);
    wall(stone, s * 20.5, y, -36.5, 1, 8, 29);
    for (let i = 3; i < 21; i++)
      box(stone, s * i, y + 8.43, -22.5, 0.63, 1.13, 1);
    for (let i = 0; i < 25; i++)
      box(stone, s * 20.5, y + 8.43, -24 - i, 1, 1.13, 0.63);
    tower(s * 19, -23, 3.8, 15, false);
    tower(s * 6.2, -23, 3.56, 19);
    tower(s * 16, -44, 4.9, 24);
    tower(s * 9, -36, 3.4, 29);
    tower(s * 5, -49, 4.1, 33);
    for (let j = 0; j < 5; j++)
      box(
        stone,
        s * (2.32 - 0.16 * j),
        y + 4.7 + j * 0.39,
        -22.46,
        0.45 + j * 0.32,
        0.45,
        1.5,
      );
    for (let j = 0; j < 3; j++) {
      const a = s * (11 + j * 2.55);
      box(flag, a, y + 5.6, -21.86, 1.34, 4.44, 0.1);
      box(gold, a, y + 6.2, -21.77, 0.48, 0.48, 0.055, 0, 0, PI / 4);
      box(gold, a, y + 5.95, -21.77, 0.087, 1.84, 0.06);
      box(gold, a, y + 3.72, -21.77, 1.31, 0.09, 0.06);
      box(stone, a + s * 1.17, y + 3.4, -21.51, 0.5, 7.1, 1.12);
    }
    wingShell(s);
    wall(stone, s * 5.33, y, -34.7, 6.48, 22, 0.8);
    for (let i = 0; i < 3; i++) {
      const z = -37 - 5 * i;
      round(stone, s * 6, y + 5, z, 0.53, 10, 0.44);
      round(gold, s * 6, y + 1, z, 0.71, 0.37);
      prop("wooden_lantern_01", s * 5.3, y, z, 0.85);
      walls.push([s * 6, z, 0.56, 0.56]);
    }
    for (let k = 0; k < 3; k++)
      lancet(s * (3.4 + k * 1.58), y + 14, -34.22, 0.71, 6.7);
  }
  wall(stone, 0, y, -50, 42, 10, 1);
  box(stone, 0, y + 9, -22.5, 7, 5.4, 1.24);
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const a = s * (2.58 + i * 0.26);
      box(stone, a, y + 2.53, -21.9, 0.27, 5.08, 0.41);
      box(
        stone,
        a * 0.5,
        y + 6.68,
        -21.91,
        0.27,
        Math.hypot(a, 3.6),
        0.41,
        0,
        0,
        s * Math.atan2(abs(a), 3.6),
      );
    }
    round(stone, s * 2.43, y + 11.58, -22.25, 0.49, 4.21);
    round(slate, s * 2.43, y + 15.14, -22.25, 0.71, 3.15, 0.03);
  }
  for (let j = 0; j < 12; j++) {
    const a = (PI * j) / 6;
    box(
      gold,
      0.82 * cos(a),
      y + 10 + 0.82 * sin(a),
      -21.78,
      0.12,
      0.5,
      0.15,
      0,
      0,
      a,
    );
  }
  for (const s of sides) {
    for (const k of [0, 1, 2]) {
      const a = s * (11.25 + 2 * k);
      round(stone, a, y + 11.5, -29.7, 0.43, 11.2 - k * 4);
      round(slate, a, y + 18.15 - k * 2, -29.7, 0.75, 2.4, 0.06);
      box(
        stone,
        a - s * 1.23,
        y + 17 - k * 2,
        -29.7,
        3.76,
        0.6,
        0.73,
        0,
        0,
        -s * 0.77,
      );
    }
  }
  box(stone, 0, y + 13.8, -34.7, 4.31, 16.4, 0.8);
  box(slate, 0, y + 21.9, -42, 17.5, 0.4, 15);
  box(stone, 0, y + 10, -42, 17, 0.47, 15);
  for (const z of [-37, -42, -47]) {
    box(timber, 0, y + 9.25, z, 17, 0.58, 0.55);
    for (const s of sides) {
      box(stone, s * 3, y + 7.65, z, 7.35, 0.64, 0.62, 0, 0, -s * 0.6);
      box(iron, s * 5.42, y + 2.2, z, 0.38, 0.68, 0.38);
      flame(s * 5.42, y + 2.47, z + 0.03, 0.68, 0.99);
    }
  }
  for (const s of sides) {
    for (const x of [1.58, 2.2])
      box(gold, s * x, y + 0.07, -47, 1.28, 0.12, 3.7);
    box(timber, s * 1.22, y + 1.16, -47.75, 0.27, 0.44, 1.44);
    round(gold, s * 1.06, y + 2.2, -48.33, 0.16, 4);
    box(gold, s * 1.06, y + 4.19, -48.32, 0.44, 0.44, 0.41, 0, 0, PI / 4);
    box(flag, s * 6, y + 5, -49.34, 2, 8, 0.18);
    box(gold, s * 6, y + 5.6, -49.14, 0.86, 0.86, 0.15, 0, 0, PI / 4);
  }
  box(flag, 0, y + 2.51, -48.03, 1.81, 2.24, 0.13);
  box(gold, 0, y + 3.74, -48.12, 2.46, 0.21, 0.2);
  for (let j = 0; j < 16; j++) {
    const a = (PI * j) / 8;
    box(
      glow,
      1.23 * cos(a),
      y + 6.47 + 1.23 * sin(a),
      -49.35,
      1.81,
      0.3,
      0.18,
      0,
      0,
      a,
    );
    box(
      gold,
      2.22 * cos(a),
      y + 6.47 + 2.22 * sin(a),
      -49.26,
      0.23,
      0.97,
      0.19,
      0,
      0,
      a,
    );
  }
  for (const z of [-40, -47]) {
    const torch = new T.PointLight(0xffaf63, 44, 10);
    torch.position.set(0, y + 3.8, z);
    hallLights.push(torch);
  }
  ridge(0, y + 22, -42, 19, 15, 10, slate);
  tower(0, -46, 3.4, 41);
  lancet(0, y + 15, -34.17, 2, 8);
  door(0, y, -34.2, 4.2, 5.66);
  box(flag, 0, y + 0.02, -42, 3, 0.035, 14);
  for (const s of sides) box(flag, s * 3, y + 5.5, -49.4, 2.6, 8, 0.18);
  box(timber, 0, y + 1.7, -48.4, 2.5, 3.4, 0.6);
  box(gold, 0, y + 0.52, -47.9, 2.52, 1, 0.92);
  walls.push([0, -48, 1.3, 0.78]);
  for (const s of sides) {
    for (const z of [-3, 11]) {
      round(timber, s * 2.55, 2.88, z, 0.122, 3.02);
      box(timber, s * 2.24, 4.28, z, 0.93, 0.14, 0.16);
      box(iron, s * 2, 3.92, z, 0.43, 0.65, 0.45);
      box(glow, s * 2, 3.92, z, 0.47, 0.46, 0.46);
    }
  }
  for (let j = 0; j < 16; j++) {
    const z = -2 + (j + 0.5) * 0.75,
      h = floor(0, z);
    box(
      cobble,
      0,
      h - 0.43,
      z,
      4.6,
      0.86,
      0.8,
      -0.14 * cos(((z + 2) * PI) / 12),
    );
    for (const s of sides) {
      wall(stone, s * 2.16, h - 0.65, z, 0.36, 1.39, 0.76);
      if (j % 4 === 0) box(stone, s * 2.16, h + 0.52, z, 0.59, 1.54, 0.59);
    }
  }
}
function crypt() {
  const cap = new T.MeshBasicMaterial({ color: 0x73ffeb });
  box(cobble, -24, 1.17, 27, 4.5, 0.5, 18.3);
  box(stone, -24, 4.89, 27, 4.65, 0.74, 18);
  for (const s of sides) {
    wall(stone, -24 + s * 2, 1, 27, 0.45, 4, 18);
    for (let j = 0; j < 7; j++) {
      const z = 18 + j * 3;
      box(stone, -24 + s * 1.7, 2.78, z, 0.42, 3.4, 0.52);
      box(stone, -24 + s * 1.21, 4.21, z, 1.5, 0.41, 0.48, 0, 0, -s * 0.73);
      for (let k = 0; k < 4; k++) {
        const x = -24 + s * (0.92 + random() * 0.5),
          a = z + random() - 0.5,
          h = 0.13 + random() * 0.27;
        round(plaster, x, 1.4 + h / 2, a, 0.032, h);
        round(cap, x, 1.44 + h, a, h * 0.58, 0.13, 0.031);
      }
    }
  }
  for (let j = 0; j < 6; j++) {
    const x = -28 - j * 2,
      z = 39 + sin(j) * 1.5,
      h = 1.3 + random() * 3;
    const y = floor(x, z);
    round(stone, x, y + h / 2, z, 0.52, h, 0.43, 8);
    round(stone, x, y + h, z, 0.65, 0.34);
    walls.push([x, z, 0.45, 0.45]);
  }
  for (const z of [20, 27, 34]) {
    const l = new T.PointLight(0x42ffe0, 22, 6);
    l.position.set(-24, 2.1, z);
    lights.push(l);
  }
}
const lights = [],
  hallLights = [],
  fire = new T.PointLight(0xff892d, 17, 6);
export function buildings(scene) {
  village.forEach(([x, z], i) => house(x, z, i));
  castle();
  crypt();
  scene.add(...lights, ...hallLights, fire);
  bake();
  furnish();
}
export function caveLight(x, z) {
  for (const l of hallLights) l.visible = abs(x) < 11 && abs(z + 42) < 12;
  fire.visible = false;
  for (const [a, b] of village)
    if (hypot(x - a, z - b) < 6) {
      fire.visible = true;
      fire.position.set(a + 1.83, 2.42, b - 1.7);
      break;
    }
  for (const l of lights) l.visible = Math.hypot(x + 24, z - 27) < 14;
}
