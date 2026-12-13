import { stoneRays } from "./rays.js";
import { northWing } from "./wing.js";
import { northWall, hallEnd } from "./chambers.js";
import * as T from "./vendor/three.module.min.js";
import { mergeGeometries } from "./vendor/BufferGeometryUtils.js";
import { GLTFLoader } from "./vendor/GLTFLoader.js";
import { columns, gates } from "./siege.js";
export function fortress(
  scene,
  load = typeof document !== "undefined",
  surfaces = [],
) {
  let seed = 6493;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  scene.background = new T.Color(0x253147);
  scene.fog = new T.FogExp2(0x203351, 0.024);
  scene.add(new T.HemisphereLight(0xb6caff, 0x8a5469, 1.05));
  const moon = new T.DirectionalLight(0x8acbff, 2.58);
  moon.position.set(-18, 25, 9);
  scene.add(moon);
  const sky = new T.Mesh(
    new T.SphereGeometry(125, 48, 36),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
 void main(){vec3 d=normalize(v);float m=distance(d,normalize(vec3(-.27,.92,-1.)));
 vec2 p=d.xz/(max(0.,d.y)+.18)*4.;
 float f=.55*noise(p)+.27*noise(p*2.)+.13*noise(p*4.)+.05*noise(p*9.);
 vec3 c=mix(vec3(.066,.10,.16),vec3(.003,.006,.024),smoothstep(.0,.76,d.y));
 c+=vec3(.20,.34,.47)*exp(-6.*m)+vec3(.84,.93,1.)*(1.-smoothstep(.107,.109,m));
 c=mix(c,vec3(.012,.018,.043),smoothstep(.38,.82,f)*.9);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(sky);
  const batches = new Map();
  function tex(name, type) {
    if (!load) return null;
    const t = new T.TextureLoader().load(
      "./keep/textures/" + name + "_" + type + "_1k.jpg",
    );
    t.wrapT = t.wrapS = T.RepeatWrapping;
    t.anisotropy = 2;
    if (type === "diff") t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  function masonry(name) {
    return new T.MeshStandardMaterial({
      map: tex(name, "diff"),
      normalMap: tex(name, "nor_gl"),
      normalScale: new T.Vector2(0.74, 0.74),
      vertexColors: true,
      roughness: 0.78,
    });
  }
  const wall = masonry("castle_brick_01"),
    floor = masonry("mossy_cobblestone"),
    detail = new T.MeshLambertMaterial({ vertexColors: true }),
    lit = new T.MeshBasicMaterial({ vertexColors: true });
  floor.roughness = 0.49;
  floor.normalScale.setScalar(0.55);
  const slate = 0x3b4051,
    rock = 0xb0b3b9,
    edge = 0x777d89,
    brass = 0xa58052;
  function put(g, mat, c, x = 0, y = 0, z = 0, rot = 0) {
    const a = g.index ? g.toNonIndexed() : g;
    a.rotateY(rot);
    a.translate(x, y, z);
    const rgb = new T.Color(c),
      arr = new Float32Array(3 * a.attributes.position.count);
    for (let i = 0; i < arr.length; i += 3) rgb.toArray(arr, i);
    a.setAttribute("color", new T.BufferAttribute(arr, 3));
    if (!batches.has(mat)) batches.set(mat, []);
    batches.get(mat).push(a);
  }
  function box(x, y, z, w, h, d, c = edge, mat = detail, rot = 0) {
    const g = new T.BoxGeometry(w, h, d),
      uv = g.attributes.uv;
    if (mat === wall || mat === floor)
      for (let i = 0; i < 24; i++) {
        const face = Math.floor(i / 8);
        uv.setXY(
          i,
          (uv.getX(i) * (face === 0 ? d : w)) / 3.4,
          (uv.getY(i) * (face === 1 ? d : h)) / 3.4,
        );
      }
    put(g, mat, c, x, y, z, rot);
  }
  function drum(x, y, z, r, h, c, mat = detail, top = r, n = 16) {
    const g = new T.CylinderGeometry(top, r, h, n);
    if (mat === wall) {
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, uv.getX(i) * r * 1.84, (uv.getY(i) * h) / 3.4);
    }
    put(g, mat, c, x, y, z);
  }
  function tower(x, z, r, h) {
    drum(x, h / 2, z, r, h, rock, wall);
    for (const y of [1, h * 0.52, h - 1, h])
      drum(x, y, z, r + 0.28, 0.48, edge);
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6,
        dx = Math.sin(a),
        dz = Math.cos(a);
      box(x + r * dx, h + 0.7, z + r * dz, 0.85, 1.3, 0.77, edge, detail, a);
      for (let y = 4; y < h - 1; y += 4) {
        box(x + r * dx, y, z + r * dz, 0.55, 2, 0.19, 0x151324, detail, a);
        if (rand() > 0.39)
          box(
            x + (r + 0.11) * dx,
            y,
            z + (r + 0.11) * dz,
            0.23,
            1.48,
            0.04,
            rand() > 0.28 ? 0xff883e : 0xf9d68b,
            lit,
            a,
          );
      }
    }
    drum(x, h + r * 1.25, z, r + 0.13, r * 2.55, slate, detail, 0.1);
    for (let j = 0; j < 5; j++)
      drum(x, h + r * 0.48 * j, z, r * (1.07 - 0.19 * j), 0.15, brass);
    drum(x, h + r * 2.6, z, 0.12, 2.5, brass, detail, 0);
  }
  function arch(x, z, base, r, depth) {
    const shape = new T.Shape();
    shape.moveTo(-r, base);
    shape.absarc(0, base, r, Math.PI, 0, true);
    shape.lineTo(r, base + r + 0.55);
    shape.lineTo(-r, base + r + 0.55);
    shape.closePath();
    put(
      new T.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: false,
        curveSegments: 10,
      }),
      detail,
      slate,
      x,
      0,
      z - depth / 2,
    );
    for (let i = 0; i < 17; i++) {
      const a = ((i + 0.5) * Math.PI) / 17;
      const g = new T.BoxGeometry(
        0.53,
        (r + 0.22) * 0.181,
        depth + 0.21,
      ).rotateZ(a);
      put(
        g,
        detail,
        i === 8 ? brass : edge,
        x + Math.cos(a) * (r + 0.25),
        base + Math.sin(a) * (r + 0.25),
        z,
      );
    }
  }
  const glow = [];
  // A single animated material for the outer flame, with a brighter inner wick.
  const fire = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
      uniform float time;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float t = time + floor(position.x * .5) + floor(position.z * .5);
        p.x += uv.y * uv.y * (.09 * sin(t) + .05 * cos(2.7 * t));
        p.y += .1 * uv.y * sin(2.3 * t);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        float heat = clamp(1.25 - 1.4 * vUv.y + .12 * sin(vUv.x * 31.), 0., 1.);
        gl_FragColor = vec4(mix(vec3(1.,.09,.006), vec3(1.,.92,.39), heat), 1.);
        #include <colorspace_fragment>
      }`,
  });
  function torch(x, z, y = 2.3) {
    drum(x, y - 0.49, z, 0.092, 1.16, 0x27191b);
    drum(x, y - 0.13, z, 0.155, 0.34, brass, detail, 0.34);
    for (const side of [-1, 1]) {
      drum(x + side * 0.285, y + 0.11, z, 0.035, 0.32, brass, detail, 0.006);
      drum(x, y + 0.11, z + side * 0.285, 0.035, 0.32, brass, detail, 0.006);
      put(
        new T.ConeGeometry(0.11, 0.53, 7, 4, true),
        fire,
        0xffffff,
        x + side * 0.145,
        y + 0.245,
        z,
      );
    }
    drum(x, y + 0.027, z, 0.35, 0.055, 0x45353a);
    put(
      new T.ConeGeometry(0.23, 0.91, 10, 6, true),
      fire,
      0xffffff,
      x,
      y + 0.47,
      z,
    );
    glow.push([x, y + 0.23, z]);
  }
  function banner(x, z, y) {
    box(x, y, z, 2.15, 6, 0.1, 0x842337);
    for (const s of [-1, 1])
      box(x + s * 0.93, y, z + 0.061, 0.045, 6, 0.05, brass);
    put(new T.TorusGeometry(0.47, 0.041, 5, 24), detail, brass, x, y, z + 0.08);
    box(x, y, z + 0.08, 0.1, 2.76, 0.08, brass);
    box(x, y + 3, z, 2.65, 0.13, 0.18, brass);
    for (let i = 0; i < 4; i++)
      put(
        new T.OctahedronGeometry(1)
          .scale(0.104, i ? 0.82 : 1.57, 0.055)
          .rotateZ((i * Math.PI) / 4),
        detail,
        0xf3bb70,
        x,
        y,
        z + 0.16,
      );
    put(new T.OctahedronGeometry(0.153), lit, 0xffbd65, x, y, z + 0.2);
    for (const s of [-1, 1]) {
      box(x, y + s * 2.74, z + 0.07, 1.87, 0.055, 0.04, brass);
      put(
        new T.BoxGeometry(0.28, 0.28, 0.04).rotateZ(Math.PI / 4),
        detail,
        brass,
        x,
        y + s * 2.08,
        z + 0.08,
      );
    }
  }
  box(0, -0.27, (hallEnd + 13) / 2, 56, 0.54, 13 - hallEnd, 0xbabcce, floor);
  for (const s of [-1, 1]) {
    // Bridge inlays lead through the gate. All trim stays below the walk plane tolerance.
    for (const x of [1.92, 2.08])
      box(s * x, 0.008, -1, 0.047, 0.012, 23, brass);
    for (let z = 8; z >= -10; z -= 1.5)
      put(
        new T.BoxGeometry(0.23, 0.015, 0.23),
        detail,
        0xd09c57,
        s * 2,
        0.015,
        z,
        Math.PI / 4,
      );
    box(s * 6, 1.1, -1, 0.65, 0.12, 24, slate);
    box(s * 6, 0.97, -1, 0.596, 0.057, 24, brass);
    box(s * 6, 0.53, -1, 0.52, 1.1, 24, rock, wall);
    for (let z = 7; z >= -9; z -= 5) {
      box(s * 5.8, 0.8, z, 1, 1.65, 1, slate);
      for (const y of [0.15, 1.4, 1.6])
        box(s * 5.8, y, z, 1.11, 0.1, 1.11, y === 1.4 ? brass : edge);
      torch(s * 5.8, z, 2);
    }
    for (let k = 0; k < 5; k++)
      tower(s * (9 + 5.6 * k), -15 - 4 * k, 3.9, 16 + rand() * 18);
    for (let k = 0; k < 4; k++)
      tower(s * (32 + 8 * k), -43 - rand() * 14, 4, 26 + rand() * 22);
    box(s * 19, 6, -12, 32.6, 12, 2.45, rock, wall);
    box(s * 16, 7, -23.5, 2, 14, 23, rock, wall);
    for (let j = 0; j < 22; j++)
      box(s * (3 + j * 1.5), 12.6, -12, 0.85, 1.4, 2, slate);
    for (let z = -18; z >= -33; z -= 4) {
      box(s * 13.9, 3, z, 2, 6, 1.1, edge, wall);
      torch(s * 12.65, z, 3);
    }
    box(s * 9, 13, -35, 12.6, 26, 2.5, rock, wall);
    // Side galleries connect in loops with two vaulted entryways on each side.
    for (const [z, d] of [
      [-37.85, 6.6],
      [-50, 10.3],
      [-62.15, 6.6],
    ])
      box(s * 11, 7, z, 2, 14, d, rock, wall);
    for (const z of [-43, -57]) {
      box(s * 11, 9.2, z, 2, 9.6, 3.7, edge, wall);
      for (const j of [-1, 1])
        box(s * 11, 2.25, z + j * 2, 2.35, 4.5, 0.29, brass);
      box(s * 11, 4.52, z, 2.32, 0.27, 4.37, brass);
      torch(s * 12.8, z - 2.28);
    }
    box(s * 19, 3.95, -35.5, 15, 8, 1, rock, wall);
    box(s * 19, 3.95, -64.5, 15, 8, 1, rock, wall);
    box(s * 26.5, 4, -50, 1, 8, 30, rock, wall);
    box(s * 19, 8, -50, 16, 1, 30, slate);
    for (const x of [14.5, 23.5])
      box(s * x, 3.8, -50, 5, 7.6, 0.92, rock, wall);
    box(s * 19, 6.2, -50, 4, 3, 0.92, rock, wall);
    arch(s * 19, -50, 2.75, 1.97, 0.94);
    for (const z of [-43, -57]) {
      const accent =
        z === -43 ? (s < 0 ? 0xcc8244 : 0x69caff) : s < 0 ? 0x63efbd : 0xd93d55;
      box(s * 19, 0.015, z, 3.3, 0.022, 13.95, accent, detail);
      box(s * 15.4, 0.018, z, 7, 0.023, 2.2, slate);
      for (const i of [-1, 1]) {
        box(s * 19 + i * 1.46, 0.04, z, 0.066, 0.02, 13.9, brass);
        torch(s * 23.98, z + i * 4.2);
      }
      for (let j = -2; j <= 2; j++) {
        const Z = z + 2.28 * j;
        if (z === -43 && s < 0) {
          box(-25.55, 2.45, Z, 0.6, 4.9, 2.22, 0x452a23);
          for (let k = 0; k < 6; k++) {
            box(-25.12, k * 0.73 + 0.32, Z, 0.82, 0.09, 2.27, brass);
            for (let b = 0; b < 12; b++) {
              const h = 0.3 + rand() * 0.28;
              box(
                -24.98,
                k * 0.73 + 0.38 + h / 2,
                Z - 0.94 + b * 0.169,
                0.52,
                h,
                0.15,
                [0x9c5836, 0x48372d, 0x3a543e, 0x754035][
                  Math.floor(rand() * 4)
                ],
              );
            }
          }
        } else if (z === -57 && s < 0) {
          for (let k = 0; k < 3; k++) {
            box(-25.23, 0.57 + k * 1.05, Z, 1.65, 0.92, 1.66, edge, wall);
            box(-24.4, 0.62 + k * 1.05, Z, 0.06, 0.5, 0.94, 0x201d2d);
            box(-24.34, 0.65 + k * 1.05, Z, 0.06, 0.29, 0.046, accent, lit);
            box(-24.34, 0.71 + k * 1.05, Z, 0.06, 0.042, 0.18, accent, lit);
          }
        } else if (z === -43) {
          box(25.89, 3.84, Z, 0.3, 5.6, 1.8, 0x225893, lit);
          for (const d of [-0.52, 0, 0.52])
            box(25.68, 3.84, Z + d, 0.24, 5.6, 0.078, brass);
          box(25.55, 3.2, Z, 0.25, 0.13, 1.86, brass);
          box(25.12, 0.67, Z, 1.5, 1.34, 1.82, edge, wall);
        } else {
          box(25.2, 1.72, Z, 1.5, 3.44, 1.91, 0x372836);
          for (let k = 0; k < 5; k++)
            box(24.38, 0.42 + k * 0.64, Z, 0.1, 0.087, 1.75, brass);
          put(
            new T.OctahedronGeometry(0.47).scale(0.78, 1.95, 0.78),
            lit,
            accent,
            25,
            4.47,
            Z,
          );
        }
      }
    }

    for (const z of columns) {
      drum(s * 7, 4.7, z, 0.57, 9.4, edge, wall);
      for (const y of [0.33, 1, 8.5, 9.3]) drum(s * 7, y, z, 0.83, 0.48, brass);
      torch(s * 6.34, z + 0.4);
      if (z === -48 || z === -56) continue;
      box(s * 9.96, 5.6, z + 2, 0.15, 7, 1.7, 0x203c67, lit);
      for (let j = -1; j <= 1; j++)
        box(s * 9.8, 5.6, z + 2 + j * 0.76, 0.2, 7, 0.095, slate);
    }
    for (const z of gates) {
      for (const x of [5.86, 9.62, 13.38]) {
        box(s * x, 5.75, z + 1.34, 0.66, 11.5, 0.86, rock, wall);
        for (const y of [0.35, 2.1, 8.8, 10.7])
          box(s * x, y, z + 1.34, 0.91, 0.28, 1.04, edge);
        for (let j = -1; j <= 1; j++) {
          const wx = s * (x + 1.87 + j * 0.58),
            h = j ? 2.22 : 3.02;
          box(wx, 5.24, z + 1.27, 0.55, h + 0.35, 0.2, slate);
          box(wx, 5.24, z + 1.388, 0.28, h, 0.06, j ? 0xe57435 : 0xffbc61, lit);
          for (const y of [4.63, 5.25, 5.87])
            box(wx, y, z + 1.43, 0.39, 0.076, 0.05, slate);
        }
      }
      banner(s * 4.4, z + 1.38, 7.25);
      torch(s * 3.26, z + 1.6);
      box(s * 2.7, 3, z, 0.55, 6, 2.68, edge);
    }
    box(s * 5.6, 0.49, -16, 2.2, 0.98, 2.2, slate);
  }
  // Compass rose set into the bridge, matching the Stormcoil dial.
  for (const r of [1.32, 1.48, 1.68])
    put(
      new T.TorusGeometry(r, 0.025, 5, 64).rotateX(Math.PI / 2),
      detail,
      brass,
      0,
      0.008,
      -1.75,
    );
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI * i) / 8;
    put(
      new T.BoxGeometry(0.1, 0.012, 0.12),
      lit,
      0xe69d54,
      1.58 * Math.sin(a),
      0.016,
      -1.75 + 1.58 * Math.cos(a),
      a,
    );
    if (i < 4)
      put(
        new T.OctahedronGeometry(1).scale(0.22, 0.026, i % 2 ? 0.99 : 1.31),
        detail,
        i % 2 ? edge : brass,
        0,
        0.011,
        -1.75,
        a * 2,
      );
  }
  for (const z of gates) {
    arch(0, z, 5.8, 2.47, 2.65);
    const top = z === -12 ? 12 : 26;
    box(0, (top + 8.77) / 2, z, 5.52, top - 8.77, 2.48, rock, wall);
  }
  for (const z of columns) arch(0, z, 9.3, 6.75, 0.7);
  for (const z of [-33.55, -64.91]) {
    for (let i = 0; i < 12; i++)
      put(
        new T.TorusGeometry(1.32, 0.087, 5, 22),
        lit,
        0xff7434,
        1.32 * Math.sin(i * 0.524),
        12 + 1.32 * Math.cos(i * 0.524),
        z,
      );
    put(new T.TorusGeometry(2.82, 0.15, 6, 40), detail, brass, 0, 12, z);
  }

  box(0, 16.65, -50, 22, 1, 32, slate);
  box(0, 0.012, -50, 4.2, 0.023, 29, 0x652137);
  for (const s of [-1, 1]) {
    box(s * 1.9, 0.029, -50, 0.06, 0.01, 29, brass);
    banner(s * 5, -64.85, 6.25);
  }
  function flush(group) {
    for (const [mat, geos] of batches) {
      const mesh = new T.Mesh(mergeGeometries(geos), mat);
      group.add(mesh);
      if (mat !== lit && mat !== fire) surfaces.push(mesh);
    }
    batches.clear();
  }
  flush(scene);
  const updateWing = northWing(scene, {
    box,
    drum,
    put,
    arch,
    flush,
    wall,
    floor,
    lit,
    detail,
    brass,
    rock,
    slate,
    edge,
  });
  const embers = new T.BufferGeometry(),
    bits = Float32Array.from({ length: 1500 }, (_, i) =>
      i % 3 === 0
        ? rand() * 30 - 15
        : i % 3 === 1
          ? rand() * 14
          : -rand() * 70 + 6,
    );
  embers.setAttribute("position", new T.BufferAttribute(bits, 3));
  const ash = new T.Points(
    embers,
    new T.PointsMaterial({ color: 0xf2ad71, size: 0.041 }),
  );
  scene.add(ash);
  const aura = [],
    lights = [];
  if (load) {
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const ctx = c.getContext("2d"),
      gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    gradient.addColorStop(0, "#ffdb83");
    gradient.addColorStop(0.23, "#ff5b1355");
    gradient.addColorStop(1, "#f42b0000");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 96, 96);
    const mat = new T.SpriteMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    for (const pos of glow) {
      const s = new T.Sprite(mat);
      s.position.fromArray(pos);
      scene.add(s);
      aura.push(s);
    }
    for (let i = 0; i < 3; i++) {
      const lamp = new T.PointLight(0xff661a, 15, 8, 1.6);
      scene.add(lamp);
      lights.push(lamp);
    }
    // Sparks drift up from the actual braziers in a single draw.
    const sparks = new T.BufferGeometry();
    const points = new Float32Array(glow.length * 12 * 3);
    glow.forEach(([x, y, z], i) => {
      for (let k = 0; k < 12; k++)
        points.set(
          [
            x + rand() * 0.36 - 0.18,
            y + rand() * 0.43,
            z + rand() * 0.36 - 0.18,
          ],
          (i * 12 + k) * 3,
        );
    });
    sparks.setAttribute("position", new T.BufferAttribute(points, 3));
    const embers = new T.Points(
      sparks,
      new T.ShaderMaterial({
        uniforms: fire.uniforms,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `uniform float time;varying float life;
       void main(){float u=fract(time*.078+position.y*13.);life=(1.-u)*.9;
        vec3 p=position+vec3(.34*u*sin(time+position.z*31.),u*2.1,.35*u*cos(time+position.x));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp(18./gl_Position.w,1.,5.);}`,
        fragmentShader: `varying float life;void main(){gl_FragColor=vec4(1.,.5,.12,life*(1.-smoothstep(.17,.5,length(gl_PointCoord-.5))));}`,
      }),
    );
    scene.add(embers);
    const gltf = new GLTFLoader();
    function asset(name, add) {
      gltf.load(
        "./keep/" + name + ".gltf",
        ({ scene: m }) => add(m),
        undefined,
        () =>
          (document.querySelector("#assets").textContent =
            "Some castle details failed to load. Reload to retry."),
      );
    }
    asset("large_castle_door", (door) => {
      const open = door.clone(true);
      for (const m of open.children)
        if (m.name.endsWith("right")) m.rotation.y = 1.48;
        else if (m.name.endsWith("left")) m.rotation.y = -1.48;
      for (const z of gates) {
        const gate = open.clone(true);
        gate.scale.setScalar(2.73);
        gate.position.set(0, 0.05, z + 1.38);
        scene.add(gate);
      }
      door.scale.setScalar(2.8);
      door.position.set(0, 0.04, northWall + 0.17);
      scene.add(door);
    });
    asset("gothic_statue", (statue) => {
      for (const side of [-1, 1]) {
        const s = statue.clone(true);
        s.scale.setScalar(1.64);
        s.rotation.y = -side * 0.47;
        s.position.set(side * 5.6, 1, -16);
        scene.add(s);
      }
    });
  }
  const traceStone = load ? stoneRays(floor, moon, glow) : null;
  return (t, eye, seals, group = []) => {
    traceStone?.(t, eye, group);
    fire.uniforms.time.value = t * 0.006;
    updateWing(t, eye, seals);
    sky.position.copy(eye);
    ash.position.x = Math.sin(t * 0.00038) * 0.78;
    ash.position.y = Math.sin(t * 0.00032) * 1.1;
    if (lights.length) {
      const close = glow
        .slice()
        .sort(
          (a, b) =>
            Math.hypot(eye.x - a[0], eye.z - a[2]) -
            Math.hypot(eye.x - b[0], eye.z - b[2]),
        );
      lights.forEach((l, i) => {
        l.position.fromArray(close[i]);
        l.intensity = 19 + Math.sin(t * 0.012 + i) * 2.4;
      });
      aura.forEach((s, i) =>
        s.scale.setScalar(2.9 + 0.21 * Math.sin(t * 0.014 + i)),
      );
    }
  };
}
