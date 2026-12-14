// World coordinates are in metres. The trail runs north along decreasing Z.
export const { sin, cos, PI, abs, max, min, hypot } = Math;
export const mix = (a, b, t) => a + (b - a) * t;
export function smooth(a, b, x) {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
export function seed(n) {
  return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
}
export const random = seed(184);
export const road = (z) =>
  z < 7
    ? 0
    : z < 35
      ? 1.6 * sin(((z - 7) * PI) / 14) * sin(((z - 7) * PI) / 28)
      : 4.8 * sin((z - 35) * 0.17) * sin((z - 35) * 0.102);
export const river = (x) => 4 + 6 * sin(x * 0.102) * smooth(4, 19, abs(x));
export const bank = (x, z) => abs(z - river(x));
export const village = [
  [9, 26],
  [-10, 30],
  [19, 21],
  [-18, 15],
  [27, 28],
  [-32, 30],
  [14, 38],
  [-20, 41],
  [36, 17],
];
export const path = (x, z) =>
  min(
    abs(x - road(z)),
    ...village.map(([a, b]) =>
      hypot(max(0, abs(x - a / 2) - abs(a / 2)), (z - b - 5) * 1.6),
    ),
  );
function noise(x, z) {
  return (
    sin(x + 0.7 * sin(z)) * cos(z * 0.83) +
    0.48 * sin(2.43 * x + z) * cos(z * 2.3) +
    0.22 * sin(6.1 * x - z * 2) * sin(5 * z)
  );
}
export function ground(x, z) {
  const d = abs(x),
    b = bank(x, z),
    wild = smooth(31, 62, d) + smooth(48, 77, -z) + smooth(72, 97, z);
  const rim = max(0, hypot(x, z) - 77);
  const rough = noise(x * 0.14, z * 0.13) + 0.15 * noise(x * 0.7, z * 0.8);
  let h = 1.4 + 11 * smooth(39, 72, z) + 6 * smooth(9, 23, -z);
  h +=
    rough *
    (0.12 * smooth(1, 5, abs(x - road(z))) +
      0.5 * smooth(24, 48, d) +
      0.45 * smooth(38, 62, z));
  h += wild * (5 + rough * 2 + 3 * noise(0.055 * x, 0.06 * z));
  h +=
    smooth(41, 67, d) *
    smooth(52, 8, z) *
    (9 + 5 * rough + 7 * sin(z * 0.19 + x * 0.2));
  h += rim * (0.36 + 0.105 * noise(x * 0.021, z * 0.017) + 0.035 * rough);
  h += max(0, 1 - ((x + 24) / 6) ** 2 - ((z - 27) / 8.4) ** 2) * 6;
  for (const [a, c] of village)
    h = mix(h, 1.4, 1 - smooth(4.8, 7, max(abs(a - x), abs(c - z))));
  return mix(
    -1.3,
    h,
    smooth(2.4, 5.5, b + noise(x, 0.9 * z) * 0.28) * (1 - smooth(78, 110, d)) +
      smooth(78, 110, d),
  );
}
export const bridge = (x, z) => abs(x) < 2.3 && z >= -2 && z <= 10;
export function floor(x, z) {
  if (bridge(x, z)) return 1.44 + 0.54 * sin(((z + 2) * PI) / 12);
  if (abs(x + 24) < 2.1 && z >= 18 && z <= 36) return 1.42;
  if (z <= -22 && z >= -51 && abs(x) <= 21) return 7.63;
  for (const [a, b] of village)
    if (abs(x - a) < 3.85 && abs(z - b) < 4.4) return 1.55;
  return ground(x, z);
}
export function walkable(x, z, walls) {
  if (abs(x) > 56 || z > 77 || z < -62 || (!bridge(x, z) && bank(x, z) < 4.7))
    return false;
  for (const [a, b, w, d] of walls)
    if (abs(x - a) < w + 0.26 && abs(z - b) < d + 0.26) return false;
  return true;
}
