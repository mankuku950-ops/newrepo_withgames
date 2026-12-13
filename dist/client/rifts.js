import * as T from "./vendor/three.module.min.js";
import { riseTime } from "./siege.js";
// A pooled circular fissure with embers spiralling up from the floor.
export function rifts(scene) {
  const shape = new T.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2);
  const pool = [];
  let n = 0;
  function create() {
    const seal = new T.Mesh(
      shape,
      new T.ShaderMaterial({
        uniforms: { age: { value: 0 }, tint: { value: new T.Color() } },
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 p; uniform float age; uniform vec3 tint;
     void main(){
       float r=length(p),a=atan(p.y,p.x)+age*2.;
       float lines=.006/(.006+abs(r-.84))+.009/(.008+abs(r-.72));
       float flare=pow(max(0.,cos(18.*a)),10.)*smoothstep(.54,.85,r);
       float flame=.38+.3*sin(26.*r+6.*a-age*7.);
       gl_FragColor=vec4(tint*(lines+flare+flame*flame), (1.-smoothstep(.84,.98,r))*(1.-smoothstep(.65,1.,age)));
       #include <colorspace_fragment>
     }`,
      }),
    );
    const dust = new T.InstancedMesh(
      new T.OctahedronGeometry(0.035),
      new T.MeshBasicMaterial(),
      18,
    );
    dust.frustumCulled = false;
    const group = new T.Group();
    group.add(seal, dust);
    scene.add(group);
    return { group, dust, seal };
  }
  const bit = new T.Object3D();
  return {
    begin() {
      n = 0;
    },
    show(m, time) {
      const age = Math.max(0, time - m.opened) / (riseTime + 690);
      if (age > 1) return;
      const { group, seal, dust } = pool[n] ?? (pool[n] = create());
      n++;
      group.visible = true;
      group.position.set(m.x, 0.061, m.z);
      const u = seal.material.uniforms;
      u.age.value = age;
      u.tint.value.setHex(m.boss ? 0xff9c20 : m.hunter ? 0xd669ff : 0xff402a);
      dust.material.color.copy(u.tint.value);
      for (let k = 0; k < 18; k++) {
        const a = k * 2.4 + age * 2;
        bit.position.set(
          0.83 * Math.cos(a),
          ((age * 2.3 + k / 18) % 1) * 1.52,
          0.83 * Math.sin(a),
        );
        bit.scale.setScalar(1 - age);
        bit.scale.y *= 3;
        bit.updateMatrix();
        dust.setMatrixAt(k, bit.matrix);
      }
      dust.instanceMatrix.needsUpdate = true;
    },
    end() {
      for (let i = n; i < pool.length; i++) pool[i].group.visible = false;
    },
  };
}
