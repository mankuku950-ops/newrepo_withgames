import * as THREE from "../vendor/three.module.min.js";

// Lengths in gravitational radii. One distant observer shell for both eyes.
// The view direction still comes from each eye's own pose and projection.
export const distance = 22;
export const shadow = Math.asin(
  (3 * Math.sqrt(3 * (1 - 2 / distance))) / distance,
);
export const rays = 2048,
  rows = 160;

// Trace in the plane containing the eye, the ray and the hole. Store inverse
// radius at three successive crossings of a disk plus the escape direction.
// A square-root angle axis gives the narrow photon ring extra samples.
export function trace() {
  const data = new Uint16Array(rays * (rows + 1) * 4);
  const half = THREE.DataUtils.toHalfFloat;
  const step = Math.PI / (4 * rows);
  for (let i = 0; i < rays; i++) {
    const theta = Math.PI * (i / (rays - 1)) ** 2;
    let u = 1 / distance;
    let du = Math.sqrt(1 - 2 * u) / (distance * Math.tan(theta));
    let end = 0;
    for (let j = 0; j <= rows * 3; j++) {
      // u'' = 3u² - u. Leapfrog integration up to escape or the horizon.
      if (j && u > 0 && u < 0.5) {
        for (let k = 0; k < 4; k++) {
          du += 0.5 * step * u * (3 * u - 1);
          const prev = u;
          u += du * step;
          if (u <= 0) {
            end = step * ((j - 1) * 4 + k + prev / (prev - u));
            u = 0;
            break;
          }
          if (u >= 0.5) {
            u = 0.5;
            break;
          }
          du += 0.5 * step * u * (3 * u - 1);
        }
      }
      const pass = Math.floor(j / rows);
      const offset = 4 * ((j % rows) * rays + i) + pass;
      if (pass < 3) data[offset] = half(u);
      if (j && j % rows === 0) data[offset + 4 * rows * rays - 1] = half(u);
    }
    // Store the deflection relative to an unbent ray for half-float precision.
    for (let j = 0; j <= rows; j++)
      data[4 * (j * rays + i) + 3] = half(end ? end - (Math.PI - theta) : 0);
  }
  const table = new THREE.DataTexture(
    data,
    rays,
    rows + 1,
    THREE.RGBAFormat,
    THREE.HalfFloatType,
  );
  table.magFilter = table.minFilter = THREE.LinearFilter;
  table.needsUpdate = true;
  return table;
}

export const vertexShader = `
varying vec3 direction;
void main(){
  direction = position;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
}`;

export const fragmentShader = `
varying vec3 direction;
uniform sampler2D paths, gas, sky;
uniform float clock;
const float PI = 3.14159265;
const vec3 normal = vec3(-0.114, 0.991, 0.072);

// The tilted galactic plane surrounds the observer. Use wrapped longitude.
vec3 stars(vec3 d) {
  vec2 galactic = mat2(0.897,0.442,-0.442,0.897)*d.xy;
  vec2 tilt = mat2(.99,-.141,.141,.99)*vec2(galactic.y,d.z);
  vec2 uv = vec2(atan(galactic.x,-tilt.y), 2.*asin(clamp(tilt.x,-1.,1.)))/(2.*PI);
  return texture2D(sky, uv + vec2(.52,.5), -.3).rgb * vec3(1.,1.07,1.18);
}

vec3 plasma(float u, float longitude, float approaching) {
  if (u < .044 || u > .222) return vec3(0.);
  float r = 1./u;
  float a = longitude + clock * .019 * pow(6.*u, 1.5);
  // Keplerian shear and filaments at different scales.
  vec3 eddy = texture2D(gas, vec2(a*2.,r*.122)).rgb - .5;
  float band = r + .29*eddy.r + .09*eddy.g;
  vec3 thread = texture2D(gas,vec2(a+band*.039, band*.41),-.45).rgb;
  float grain = dot(thread, vec3(1.,.7,.4)) + .48*eddy.b;
  float density = exp((grain-1.05)*1.85);
  float inner = smoothstep(5.2,6.55,band);
  float energy = inner * (1.-smoothstep(12.,19.,r)) * exp(-.228*(r-7.));
  float doppler = 1./(1.-.33*approaching*sqrt(6.*u));
  float intensity = energy*(.18+.82*density)*doppler*doppler;
  float heat = clamp(energy*.64*doppler + grain*.18,0.,1.);
  return intensity * mix(vec3(1.16,.17,.032), vec3(2.2,1.5,.87),heat*heat);
}

void main(){
  vec3 ray = normalize(direction);
  vec3 axis = normalize(vec3(0.,1.6,-160.)-cameraPosition);
  float c = dot(ray,axis);
  vec3 lateral = ray - axis*c;
  float s = max(length(lateral),.000001);
  vec3 tangent = lateral/s;
  float theta = atan(s,c);
  float phi = atan(dot(axis,normal), dot(tangent,normal));
  if (phi < 0.) phi += PI;
  vec2 st = vec2(sqrt(theta/PI),phi/PI);
  vec4 hit = texture2D(paths,(st*vec2(${rays - 1}.,${rows}.)+.5) / vec2(${rays}.,${rows + 1}.));
  float edge = theta - ${shadow};
  vec3 bg = vec3(0.);
  if (edge > .0006) {
    float escape = PI - theta + hit.w;
    vec3 d = tangent*sin(escape) - axis*cos(escape);
    bg = stars(d)*smoothstep(.0006,.012,edge) * (.53+.47*smoothstep(.01,.18,abs(escape-PI)));
  }
  vec3 light = vec3(0.);
  if (theta < 1.55) {
    vec3 at = tangent*sin(phi) - axis*cos(phi);
    float angle = atan(at.x,at.z)/(2.*PI);
    float side = dot(cross(axis,tangent),normal);
    light = plasma(hit.x, angle, side);
    light += .84*plasma(hit.y,angle+.5,side);
    light += .67*plasma(hit.z,angle,side);
    float ring = abs(edge);
    float beam = 1.+.45*side;
    light += vec3(1.,.54,.21)*beam*(1.6*exp(-ring*540.) + .215*exp(-ring*75.));
    // Broad scattered disk light, fading into the shadow.
    float height = abs(dot(ray,normal));
    light += vec3(.96,.38,.10) * beam * (
      .43*exp(-height*10.-theta*2.3)*smoothstep(.085,.32,theta)
      + .13*exp(-ring*10.)*smoothstep(-.08,.02,edge));
  }
  vec3 glow = 1.-exp(-light*1.37);
  gl_FragColor = vec4(bg*(1.-glow)+glow,1.);
}`;
