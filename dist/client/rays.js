import * as T from "./vendor/three.module.min.js";

// One reflected ray and one moon shadow ray per wet floor fragment. Analytic
// proxies keep the cost bounded on WebGL 2, without a second scene render.
const declarations = `
varying vec3 stonePosition;
uniform bool tracing;
uniform vec4 bodies[6];
uniform int bodyCount;
uniform vec4 flames[6];
uniform vec3 moonDir;
float ellipsoid(vec3 o,vec3 d,vec3 center,vec3 radii) {
 vec3 p=(o-center)/radii, v=d/radii;
 float a=dot(v,v), b=dot(p,v), c=dot(p,p)-1.;
 float h=b*b-a*c;
 return h<0. || b>=0. ? 1.e4 : max(.001,(-b-sqrt(h))/a);
}
float boxHit(vec3 o,vec3 d,vec3 center,vec3 halfSize) {
 vec3 inv=1./(d+vec3(.00001)), p=(center-o)*inv;
 vec3 extent=abs(inv)*halfSize;
 vec3 lo=p-extent, hi=p+extent;
 float nearT=max(max(lo.x,lo.y),lo.z);
 float farT=min(min(hi.x,hi.y),hi.z);
 return nearT<farT && farT>0. ? max(.001,nearT) : 1.e4;
}
float archHit(vec3 o,vec3 d) {
 float side=o.x+d.x*max(0.,(-12.-o.z)/(d.z+.00001))<0. ? -1. : 1.;
 float gate=boxHit(o,d,vec3(side*19.,6.,-12.),vec3(16.3,6.,1.22));
 side=o.x+d.x*max(0.,(-35.-o.z)/(d.z+.00001))<0. ? -1. : 1.;
 return min(gate,boxHit(o,d,vec3(side*9.,6.,-35.),vec3(6.5,6.,1.22)));
}
`;
const lighting = `
if(tracing && abs(stonePosition.y)<0.04){
  vec3 o=stonePosition+vec3(0.,.012,0.);
  vec3 view=normalize(cameraPosition-o);
  vec3 n=normalize(mix(vec3(0.,1.,0.),inverseTransformDirection(normal,viewMatrix),.28));
  vec3 ray=reflect(-view,n);
  float block=archHit(o,ray);
  float shade=archHit(o,moonDir);
  for(int i=0;i<6;i++){
    if(i>=bodyCount)break;
    vec4 b=bodies[i];
    vec3 r=vec3(.39,.93,.32)*b.w;
    shade=min(shade,ellipsoid(o,moonDir,b.xyz,r));
    block=min(block,ellipsoid(o,ray,b.xyz,r));
  }
  float fresnel=.12+.88*pow(1.-clamp(dot(view,n),0.,1.),3.);
  float wet=.48+.36*sin(o.z*1.3+sin(o.x*2.))+.15*cos(o.x*2.7-o.z);
  vec3 reflected=vec3(.035,.095,.19)*smoothstep(0.,.45,ray.y)*step(200.,block);
  for(int i=0;i<6;i++){
    vec3 delta=flames[i].xyz-o;
    float along=dot(ray,delta);
    if(along<0.||along>block+.25)continue;
    vec3 offset=(delta-ray*along)*vec3(1.,.44,1.);
    float dist2=dot(offset,offset);
    float core=ellipsoid(o,ray,flames[i].xyz,vec3(.21,.49,.21));
    reflected+=vec3(1.,.32,.049)*flames[i].w*(.32/(.14+dist2*3.)+1.5*step(core,75.));
  }
  outgoingLight*=mix(.48,1.,smoothstep(0.,12.,shade));
  outgoingLight+=reflected*fresnel*(.35+.65*wet);
}
`;
export function stoneRays(floor, moon, glow) {
  const vectors = () => Array.from({ length: 6 }, () => new T.Vector4());
  const uniforms = {
    tracing: { value: true },
    moonDir: { value: moon.position.clone().normalize() },
    bodies: { value: vectors() },
    bodyCount: { value: 0 },
    flames: { value: vectors() },
  };
  floor.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      "varying vec3 stonePosition;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nstonePosition=(modelMatrix*vec4(transformed,1.)).xyz;",
      );
    shader.fragmentShader =
      declarations +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        lighting + "\n#include <opaque_fragment>",
      );
  };
  const button = document.querySelector("#tracing");
  button.hidden = false;
  try {
    uniforms.tracing.value = localStorage.getItem("stone-rays") !== "off";
  } catch {}
  function label() {
    const active = uniforms.tracing.value;
    button.textContent = "Ray tracing · " + (active ? "On" : "Off");
    button.setAttribute("aria-pressed", String(active));
  }
  label();
  button.onclick = () => {
    uniforms.tracing.value = !uniforms.tracing.value;
    try {
      localStorage.setItem("stone-rays", uniforms.tracing.value ? "on" : "off");
    } catch {}
    label();
  };
  const fixtures = glow.map(([x, y, z]) => new T.Vector3(x, y + 0.2, z));
  return (t, eye, group) => {
    if (!uniforms.tracing.value) return;
    fixtures.sort(
      (a, b) => a.distanceToSquared(eye) - b.distanceToSquared(eye),
    );
    uniforms.flames.value.forEach((v, i) => {
      const f = fixtures[i];
      v.set(
        f.x,
        f.y,
        f.z,
        (0.94 + 0.08 * Math.sin(t * 0.013 + i)) *
          (1 - T.MathUtils.smoothstep(f.distanceTo(eye), 14, 24)),
      );
    });
    const near = group
      .filter(
        (e) =>
          e.hp &&
          e.node.visible &&
          e.node.position.distanceToSquared(eye) < 400,
      )
      .sort(
        (a, b) =>
          a.node.position.distanceToSquared(eye) -
          b.node.position.distanceToSquared(eye),
      );
    uniforms.bodyCount.value = Math.min(6, near.length);
    for (let i = 0; i < uniforms.bodyCount.value; i++) {
      const e = near[i],
        pos = e.node.position,
        s = e.boss ? 1.6 : e.spider ? 0.4 : e.warn ? 1.1 : 1;
      uniforms.bodies.value[i].set(pos.x, pos.y + 0.92 * s, pos.z, s);
    }
  };
}
