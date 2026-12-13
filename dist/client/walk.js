const a = -0.52,
  c = Math.cos(a),
  s = Math.sin(a);
export function local(x, z) {
  return [(x - 7) * c - (z + 19) * s, (x - 7) * s + (z + 19) * c];
}
export function world(x, z) {
  return [7 + x * c + z * s, -19 - x * s + z * c];
}
export function blocked(x, z) {
  const [u, v] = local(x, z),
    r = Math.hypot(u, v);
  if (
    Math.hypot(u + 1.38, v - 0.42) < 0.49 ||
    Math.hypot(u + 1.56, v - 3.16) < 0.78 ||
    Math.hypot(u - 1.42, v - 2.98) < 0.42 ||
    Math.hypot(u + 3.28, v - 8) < 1 ||
    Math.hypot(u - 3.65, v - 10) < 1.25
  )
    return true;
  if (Math.abs(r - 4.84) < 0.41 && !(v > 0 && Math.abs(u) < 1.15)) return true;
  if (Math.abs(u) < 0.76 && v > 1.6) return false;
  if (Math.abs(u) < 1.81 && Math.abs(v) < 1.81)
    return v < -1.22 || (u > 0.84 && Math.abs(v) < 0.95);
  return Math.max(Math.abs(u), Math.abs(v)) < 2.56;
}
