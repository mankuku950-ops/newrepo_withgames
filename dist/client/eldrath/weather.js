import * as T from "../vendor/three.module.min.js";
import { scene, clock, wind, texture, mesh, glow } from "./kit.js";
import { PI, cos, sin, random, smooth } from "./valley.js";
function dragon() {
  const body = new T.Group(),
    hide = new T.MeshLambertMaterial({ color: 0x291d21, side: T.DoubleSide });
  scene.add(body);
  for (let i = -5; i <= 10; i++) {
    const p = mesh(new T.SphereGeometry(1, 7, 5), hide, body);
    const r = i === -5 ? 0.58 : 0.9 * Math.exp(-Math.abs(i) * 0.3);
    p.scale.set(1.1, r, r);
    p.position.set(-i * 0.88, Math.sin(i * 0.52) * -0.65, i * 0.1);
  }
  const wings = [];
  for (const side of [-1, 1]) {
    const g = new T.BufferGeometry();
    const a = [
      [2, 0, 0],
      [2, 2, 4],
      [1, 1, 9],
      [-0.1, 0.7, 7],
      [-2, 0.3, 6],
      [-1.6, 0.2, 4.8],
      [-3.2, 0, 4],
      [-2.5, 0, 2.6],
      [-4, 0, 1],
      [-2, 0, 0],
    ];
    g.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        a.flatMap(([x, y, z]) => [x, y, z * side]),
        3,
      ),
    );
    g.setIndex([
      0, 1, 9, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 6, 1, 6, 7, 1, 7, 8, 1, 8, 9,
    ]);
    g.computeVertexNormals();
    wings.push(mesh(g, hide, body));
  }
  return (t) => {
    const phase = (t + 10) % 94;
    body.visible = phase < 42;
    body.position.set(
      phase * 6 - 128,
      41 + sin(t * 0.49) * 2,
      -55 + sin(t * 0.16) * 19,
    );
    wings[0].rotation.x = 0.56 * sin(t * 2.3) * (0.65 + 0.35 * cos(t * 0.65));
    wings[1].rotation.x = -wings[0].rotation.x;
  };
}
export function weather() {
  const fly = dragon();
  const sky = new T.Mesh(
    new T.SphereGeometry(380, 42, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        t: clock,
        noiseMap: { value: texture("../space/gas.webp", false) },
        sun: { value: new T.Vector3() },
        day: { value: 1 },
        storm: { value: 0 },
      },
      vertexShader: `varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D noiseMap;uniform float t,day,storm;uniform vec3 sun;varying vec3 ray;
 void main(){
 vec3 d=normalize(ray);
 float y=max(d.y,.001);
 float s=max(dot(d,sun),0.);
 vec2 p=d.xz/(y+.09)*.069+vec2(t*.0008,.0);
 vec3 v=texture2D(noiseMap,p).rgb;
 float n=v.r*.56+v.g*.28+v.b*.16;
 float cloud=smoothstep(.39-storm*.26,.68,n);
 vec3 base=mix(vec3(.85,.75,.6),vec3(.09,.29,.52),pow(y,.44));
 vec3 c=mix(base,mix(vec3(1.,.9,.74),vec3(.37,.41,.45),smoothstep(.5,.87,n)),cloud);
 c+=vec3(1.,.67,.32)*(.53*pow(s,14.)+1.12*pow(s,200.)+4.*pow(s,3000.))*(1.-cloud*.81);
 c=mix(c,vec3(.23,.29,.33)*(.48+n),storm*.87);
 c=mix(vec3(.018,.03,.074)+.07*cloud,c,day);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  sky.renderOrder = 5;
  const light = new T.DirectionalLight(0xffdda6, 2),
    air = new T.HemisphereLight(0xd5e5ff, 0x978477, 1.8);
  scene.add(sky, light, air);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  Object.assign(light.shadow.camera, {
    left: -58,
    right: 58,
    top: 68,
    bottom: -68,
    near: 1,
    far: 240,
  });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.bias = -0.00021;
  light.shadow.normalBias = 0.11;
  scene.fog = new T.FogExp2(0xc5cbd1, 0.009);
  const rainGeo = new T.BufferGeometry(),
    points = [];
  for (let i = 0; i < 880; i++) {
    const x = random() * 34 - 17,
      y = random() * 20,
      z = random() * 34 - 17;
    points.push(x, y, z, x - 0.03, y + 0.34, z);
  }
  rainGeo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  const rain = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({
      color: 0xddeeff,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  scene.add(rain);
  const shafts = new T.Group();
  scene.add(shafts);
  const cone = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { strength: { value: 1 } },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v; uniform float strength; void main(){gl_FragColor=vec4(1.,.83,.52,.046*strength*sin(3.14159*v.y));}`,
  });
  for (let i = 0; i < 10; i++) {
    const o = mesh(
      new T.CylinderGeometry(0.23, 1 + random(), 19, 14, 1, true),
      cone,
      shafts,
    );
    o.position.set((random() - 0.5) * 55, 11, random() * 40 + 16);
    o.rotation.z = -0.76;
  }
  const night = new T.Color(0x253555),
    dayFog = new T.Color(0xd2dbdb);
  return (t, player, inside) => {
    const cycle = 0.52 + sin((t * PI) / 270 + 2.04) * 0.7,
      day = smooth(-0.12, 0.47, cycle),
      storm = smooth(0.48, 0.97, sin(t / 36 - 0.85));
    wind.value = 0.7 + storm * 1.5;
    const u = sky.material.uniforms;
    sky.position.copy(player);
    light.position.set(0.69, 0.72, -0.53).setLength(115);
    u.sun.value.copy(light.position).normalize();
    u.day.value = day;
    u.storm.value = storm;
    scene.fog.color
      .copy(night)
      .lerp(dayFog, day)
      .multiplyScalar(1 - 0.38 * storm);
    scene.fog.density = 0.0076 + storm * 0.008;
    light.intensity = day * 3.15 * (1 - 0.8 * storm);
    air.intensity = 0.34 + day * 1.39;
    glow.color.set(0xffab50).multiplyScalar(1.6 - 1.22 * day);
    rain.visible = storm > 0.07 && !inside;
    rain.position.set(player.x, player.y - 3 - ((t * 13) % 5), player.z);
    rain.material.opacity = storm * 0.3;
    cone.uniforms.strength.value = day * (1 - storm);
    fly(t);
  };
}
