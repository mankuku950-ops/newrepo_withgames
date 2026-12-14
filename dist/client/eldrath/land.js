import * as T from "../vendor/three.module.min.js";
import {
  clock,
  wind,
  scene,
  mesh,
  texture,
  instance,
  walls,
  prop,
} from "./kit.js";
import {
  road,
  bank,
  ground,
  abs,
  hypot,
  PI,
  random,
  sin,
  cos,
  path,
  village,
  smooth,
  seed,
} from "./valley.js";
function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d", { willReadFrequently: true });
}
const shade = canvas(1536, 1536);
shade.fillStyle = "#fff";
shade.fillRect(0, 0, 1536, 1536);
function shadow(x, z, w, h, opacity = 0.68) {
  shade.save();
  shade.translate(768 + x * 8, 768 + z * 8);
  shade.rotate(-0.43);
  shade.scale(w * 8, h * 8);
  const g = shade.createRadialGradient(0, 0, 0.1, 0, 0, 1);
  g.addColorStop(0, "rgba(0,0,0," + opacity + ")");
  g.addColorStop(1, "rgba(0,0,0,0)");
  shade.fillStyle = g;
  shade.fillRect(-1, -1, 2, 2);
  shade.restore();
}
function terrain() {
  for (const [x, z] of village) shadow(x - 1, z + 2, 9, 9, 0.95);
  shadow(-4, -23, 34, 13, 0.97);
  const pos = [],
    uv = [],
    weights = [],
    indices = [];
  // Finest spacing on the trail. Far rings become increasingly coarse.
  const coords = [];
  for (let i = -90; i <= 90; i++) {
    const d = abs(i);
    coords.push(
      Math.sign(i) *
        (d <= 58
          ? d
          : d <= 69
            ? 58 + (d - 58) * 2
            : 80 + Math.pow(d - 69, 1.75)),
    );
  }
  const N = coords.length;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = coords[i],
        z = coords[j],
        a = j * N + i,
        y = ground(x, z);
      pos.push(x, y, z);
      uv.push(x, z);
      const trail =
        path(x, z) + 0.23 * sin(x * 5 + z * 3) + 0.19 * cos(z * 2 - x);
      weights.push(
        1 - smooth(1.05, 2.13, trail),
        smooth(
          1,
          4,
          abs(ground(x + 0.7, z) - y) + abs(ground(x, z + 0.7) - y),
        ) *
          0.8 +
          0.2 * smooth(34, 55, y),
        smooth(53, 84, y + sin(x) * 3),
      );
      if (i && j && !(x > -26 && x <= -22 && z > 18 && z <= 36))
        indices.push(a - N - 1, a - 1, a, a - N - 1, a, a - N);
    }
  const g = new T.BufferGeometry();
  for (const [k, v, l] of [
    ["position", pos, 3],
    ["uv", uv, 2],
    ["color", weights, 3],
  ])
    g.setAttribute(k, new T.Float32BufferAttribute(v, l));
  g.setIndex(indices);
  g.computeVertexNormals();
  const m = new T.MeshLambertMaterial({
    map: texture("aerial_grass_rock.webp"),
    vertexColors: true,
  });
  const dirt = texture("forest_floor.webp"),
    cliff = texture("rocky_terrain_02.webp"),
    ao = new T.CanvasTexture(shade.canvas);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      dirt: { value: dirt },
      cliff: { value: cliff },
      aoTex: { value: ao },
    });
    s.fragmentShader =
      "uniform sampler2D dirt,cliff,aoTex;\n" +
      s.fragmentShader.replace("#include <map_fragment>", "").replace(
        "#include <color_fragment>",
        `
 vec2 p=vMapUv;
 vec3 grass=texture2D(map,p*.14).rgb*vec3(.88,1.08,.76);
 vec3 mud=texture2D(dirt,p*.27).rgb;
 vec3 rock=texture2D(cliff,p*.066).rgb;
 vec3 ground=mix(grass,mud*.95,smoothstep(.18,.78,vColor.r+mud.r-.12));
 ground=mix(ground,rock*1.13,clamp(vColor.g,0.,1.));
 ground=mix(ground,vec3(.86,.87,.9),vColor.b*smoothstep(.32,.69,vSlope+.27*rock.r));
 diffuseColor.rgb*=ground*texture2D(aoTex,vec2(.5)+p*vec2(1.,-1.)/192.).r;
 `,
      );
    s.vertexShader =
      "varying float vSlope;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        " #include <begin_vertex>\n vSlope=normal.y;",
      );
    s.fragmentShader = "varying float vSlope;\n" + s.fragmentShader;
  };
  mesh(g, m).receiveShadow = true;
}
function pine() {
  const c = canvas(384, 768),
    rand = seed(9800);
  c.fillStyle = "#34271d";
  c.fillRect(189, 25, 6, 743);
  c.fillStyle = "#554138";
  c.fillRect(187, 395, 9, 373);
  c.lineCap = "round";
  function line(x, y, u, v, w, color) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }
  for (let i = 0; i < 246; i++) {
    const y = 12 + rand() * 654,
      s = rand() < 0.5 ? -1 : 1,
      r = (12 + y * 0.253) * (0.28 + 0.72 * rand()),
      drop = r * (0.55 * rand() + 0.07);
    const light = rand() * 0.68 + 0.22 + 0.16 * s;
    line(192, y, 192 + s * r, y + drop, 2, "#1c2218");
    for (let j = 0; j < 49; j++) {
      const f = rand(),
        x = 192 + r * f * s,
        v = y + drop * f + rand() * 6;
      const end = x + s * (rand() - 0.1) * (6 + y * 0.027),
        h = (rand() - 0.48) * (14 + y * 0.042);
      const l = light * (rand() * 0.52 + 0.6) * (h > 0 ? 0.7 : 1.16);
      line(
        x,
        v,
        end,
        v + h,
        1 + rand() * 2,
        "rgb(" + [65 * l, 90 * l, 62 * l] + ")",
      );
    }
  }
  const t = new T.CanvasTexture(c.canvas);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
function sway(m, strength) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { time: clock, breeze: wind });
    s.vertexShader =
      "uniform float time,breeze;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 transformed.x+=${strength}*breeze*uv.y*uv.y*sin(time*1.7+instanceMatrix[3].x*.75+instanceMatrix[3].z*.42);`,
      );
  };
  return m;
}
function empty(x, z) {
  return (
    path(x, z) < 1.68 ||
    bank(x, z) < 5.5 ||
    (z < -12 && abs(x) < 25) ||
    (abs(x + 24) < 5 && abs(z - 27) < 12) ||
    village.some(([a, b]) => abs(a - x) < 5 && abs(b - z) < 5.2)
  );
}
function forest() {
  const pines = [],
    stones = [],
    blades = [],
    near = [];
  const leaves = sway(
    new T.MeshLambertMaterial({
      map: pine(),
      side: T.DoubleSide,
      alphaTest: 0.38,
    }),
    0.008,
  );
  const card = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  for (let i = 0; i < 3450; i++) {
    const x = random() * 228 - 114,
      z = random() * 215 - 113;
    if (
      empty(x, z) ||
      (abs(x) < 7 && z > 32) ||
      (abs(x) < 6 && z <= 32) ||
      (abs(x) < 14 && z > 9 && z < 33) ||
      (abs(x) < 25 && z > 10 && random() < 0.88) ||
      ground(x, z) > 44
    )
      continue;
    const y = ground(x, z),
      h = 4 + random() ** 1.6 * 12,
      w = h * (0.43 + random() * 0.32),
      a = random() * PI;
    const color = new T.Color().setHSL(
      0.17 + random() * 0.1,
      0.17,
      0.53 + random() * 0.27,
    );
    for (let j = 0; j < 2; j++)
      pines.push([x, y - 0.54, z, w, h, w, a + (j * PI) / 2, color]);
    if (abs(x) < 62 && z < 81 && z > -65) {
      walls.push([x, z, 0.16, 0.16]);
      shadow(x - 1, z + 1.7, w * 0.72, h * 0.43);
      near.push([x, y, z, w, h, w, a + PI * 0.25, color]);
    }
  }
  instance(card, leaves, pines).castShadow = true;
  const high = instance(card, leaves, near);
  const g = new T.DodecahedronGeometry(1, 0);
  const positions = g.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const a = positions.getX(i),
      b = positions.getY(i),
      c = positions.getZ(i);
    positions.setXYZ(
      i,
      a + 0.17 * cos(7 * b),
      b + 0.19 * sin(8 * c + a),
      c + 0.12 * cos(7 * a),
    );
  }
  g.computeVertexNormals();
  for (let i = 0; i < 1050; i++) {
    const x = random() * 156 - 78,
      z = random() * 155 - 72;
    if ((empty(x, z) && bank(x, z) > 4.7) || (abs(x) < 2.5 && bank(x, z) < 5))
      continue;
    const r = 0.14 + random() ** 4 * (abs(x) > 38 ? 4.7 : 1.05),
      a = random() * 6.28;
    stones.push([
      x,
      ground(x, z) - 0.17 * r,
      z,
      r,
      r * (0.5 + random()),
      r * 0.77,
      a,
    ]);
    if (r > 0.51) walls.push([x, z, r * 0.67, r * 0.63]);
    shadow(x, z, r * 1.9, r * 1.9);
  }
  for (const s of [-1, 1])
    for (let j = 0; j < 28; j++) {
      const x = s * (9 + random() * 13),
        z = -20 + random() * 6;
      stones.push([
        x,
        ground(x, z) - 1.9,
        z,
        2 + random() * 2,
        2 + random() * 2,
        1.65,
        random() * PI,
      ]);
      walls.push([x, z, 1.54, 1.22]);
    }
  instance(
    g,
    new T.MeshStandardMaterial({
      map: texture("rocky_terrain_02.webp"),
      color: 0xaca69b,
    }),
    stones,
  ).castShadow = true;
  for (let i = 0; i < 23000; i++) {
    const x = random() * 100 - 50,
      z = random() * 92 - 16;
    if (empty(x, z)) continue;
    const r = 0.21 + 0.52 * random();
    blades.push([
      x,
      ground(x, z) - 0.055,
      z,
      r,
      r,
      r,
      random() * PI,
      new T.Color().setHSL(
        0.16 + random() * 0.11,
        0.45,
        0.17 + random() * 0.18,
      ),
    ]);
  }
  for (let i = 0; i < 2800; i++) {
    const z = random() * 51 + 13,
      x = road(z) + (random() > 0.5 ? 1 : -1) * (1.64 + random() * 3.3),
      r = 0.21 + random() * 0.42;
    if (!empty(x, z))
      blades.push([
        x,
        ground(x, z) - 0.05,
        z,
        r,
        r,
        r,
        random() * PI,
        new T.Color().setHSL(
          0.135 + random() * 0.12,
          0.44,
          0.19 + random() * 0.2,
        ),
      ]);
  }
  const geo = new T.BufferGeometry(),
    vertices = [],
    uv = [];
  for (let k = 0; k < 7; k++) {
    const x = random() - 0.5,
      z = random() - 0.5,
      h = 0.49 + random() * 0.7;
    vertices.push(x - 0.068, 0, z, x + 0.068, 0, z, x * 1.5, h, z * 1.7);
    uv.push(0, 0, 1, 0, 0.5, 1);
  }
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const clump = sway(new T.MeshLambertMaterial({ side: T.DoubleSide }), 0.23);
  const detail = [];
  for (let j = -4; j < 5; j++)
    for (let k = -2; k < 6; k++) {
      const items = blades.filter(
        ([x, y, z]) => Math.floor(x / 14) === j && Math.floor(z / 14) === k,
      );
      if (items.length)
        detail.push([instance(geo, clump, items), j * 14 + 7, k * 14 + 7]);
    }
  for (const [x, z] of [
    [-4, 62],
    [8, 46],
    [-5, 19],
    [8, -8],
    [-9, 44],
  ])
    prop("rock_07", x, ground(x, z) - 0.15, z, 1.19);
  return (x, z) => {
    for (const [o, a, b] of detail) o.visible = hypot(a - x, b - z) < 29;
    let count = 0;
    for (const [a, y, b, w, h, d, q, c] of near)
      if (hypot(x - a, z - b) < 25) {
        high.setMatrixAt(
          count,
          new T.Matrix4()
            .makeRotationY(q)
            .scale(new T.Vector3(w, h, d))
            .setPosition(a, y, b),
        );
        high.setColorAt(count++, c);
      }
    high.count = count;
    high.instanceMatrix.needsUpdate = true;
    high.instanceColor.needsUpdate = true;
    high.frustumCulled = false;
  };
}
export function land() {
  const update = forest();
  terrain();
  const water = new T.MeshPhongMaterial({
    color: 0x457474,
    specular: 0xffdeaa,
    shininess: 68,
    normalMap: texture("../assets/textures/snow_02_nor_gl_1k.jpg", false),
    normalScale: new T.Vector2(0.36, 0.46),
  });
  water.normalMap.repeat.set(34, 13);
  water.onBeforeCompile = (s) => {
    s.uniforms.flow = clock;
    s.fragmentShader =
      "uniform float flow;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
 vec2 wave=vNormalMapUv;
 vec3 ripples=texture2D(normalMap,wave*.83+vec2(-flow*.29,flow*.04)).rgb-.5;
 float edge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.);
 outgoingLight=mix(outgoingLight*1.24,vec3(.44,.61,.63),clamp(edge+.56*ripples.g,0.,.86));
 outgoingLight+=smoothstep(.19,.37,ripples.r)*vec3(.47,.5,.48);
 #include <opaque_fragment>`,
      );
  };
  const surface = mesh(new T.PlaneGeometry(180, 32), water);
  surface.rotation.x = -PI / 2;
  surface.position.set(0, 0.12, 4);
  return { update, water };
}
