import {
  mapVersion,
  chambers,
  hallEnd,
  northWall,
  chamberAt,
  blockedInChamber,
  archHalfWidth,
} from "./chambers.js";
// Meter coordinates shared by server movement, solo movement and scene construction.
export const gates = [-12, -35];
export const columns = [-40, -48, -56, -63];
export const spawns = [
  [-4, -20],
  [4, -21],
  [0, -25],
  [-7, -29],
  [8, -32],
  [-2, -41],
  [3, -42],
  [0, -46],
  [-5, -51],
  [4, -54],
  [-2, -58],
  [2, -61],
  [-17, -44],
  [-21, -40],
  [17, -44],
  [21, -40],
  [-16, -58],
  [-22, -54],
  [16, -58],
  [22, -54],
  ...chambers.flatMap((room) => room.enemies),
];
// The server chooses a fixed landing spot. Sparse updates still follow the
// same arc because positions are evaluated against the room clock.
const hunters = new Set([1, 7, 14, 21, 26, 30]);
export const windup = 620,
  flight = 690;
export function leapPose(leap, now) {
  const u = Math.max(0, Math.min(1, (now - leap.start - windup) / flight));
  return {
    x: leap.x + (leap.tx - leap.x) * u,
    z: leap.z + (leap.tz - leap.z) * u,
    y: 5.8 * u * (1 - u),
    crouch:
      Math.max(0, Math.min(1, (now - leap.start) / windup)) *
      Math.max(0, 1 - 5 * u),
  };
}
function pounce(m, target, d, now) {
  if (m.leap) {
    const { x, y, z } = leapPose(m.leap, now);
    m.x = x;
    m.y = y;
    m.z = z;
    if (now >= m.leap.start + windup + flight) {
      m.landed = now;
      m.readyAt = now + 3100;
      m.leap = null;
    }
    return true;
  }
  if (!target || d < 2.6 || d > 8 || now < m.readyAt) return false;
  // Sweep the entire path at body width, including the destination.
  const n = Math.ceil(d * 8);
  for (let i = 1; i <= n; i++) {
    if (
      solid(
        m.x + ((target.x - m.x) * i) / n,
        m.z + ((target.z - m.z) * i) / n,
        0.47,
      )
    )
      return false;
  }
  m.yaw = Math.atan2(target.x - m.x, target.z - m.z);
  m.leap = { start: now, x: m.x, z: m.z, tx: target.x, tz: target.z };
  return true;
}
export function fresh(now) {
  return {
    round: now,
    mapVersion,
    seals: chambers.map(() => false),
    time: now,
    enemies: spawns.map(([x, z], i) => ({
      x,
      z,
      hp: 2,
      yaw: 0,
      ...(hunters.has(i) ? { hunter: true, y: 0, readyAt: 0 } : {}),
    })),
    shots: [],
  };
}
export function zone(x, z) {
  if (z <= hallEnd) return chamberAt(z)?.name ?? "North wall";
  if (z > -12) return "Bridge";
  if (z > -35) return "Courtyard";
  if (Math.abs(x) < 11) return "Great hall";
  return x < 0
    ? z > -50
      ? "Archives"
      : "Crypt"
    : z > -50
      ? "Chapel"
      : "Vault";
}
export function solid(x, z, r = 0.3) {
  const u = Math.abs(x);
  if (z < northWall + r) return true;
  if (z <= hallEnd) {
    const room = chamberAt(z);
    return !room || blockedInChamber(room, x, z, r);
  }
  if (z < hallEnd + 0.65 + r && u > archHalfWidth - r) return true;
  if (z < -36 && z > -64 && u > 10 - r) {
    if (z > -36 - r || z < -64 + r || u > 26 - r) return true;
    if (u < 12 + r)
      return Math.min(Math.abs(z + 43), Math.abs(z + 57)) > 1.85 - r;
    if (Math.abs(z + 50) < 0.46 + r && Math.abs(u - 19) > 2 - r) return true;
    if (u > 24.1 - r) return true;
    return false;
  }
  if (z > 9 - r || Math.abs(x) > (z > -12 ? 6 : z > -35 ? 15 : 10) - r)
    return true;
  if (gates.some((g) => Math.abs(z - g) < 1.35 + r && Math.abs(x) > 2.42 - r))
    return true;
  if (
    z < -35 &&
    columns.some(
      (c) => Math.abs(z - c) < 0.7 + r && Math.abs(Math.abs(x) - 7) < 0.7 + r,
    )
  )
    return true;
  if (z < -12 && z > -35 && Math.abs(x) > 11.6 - r) return true;
  if (Math.abs(z + 16) < 1.1 + r && Math.abs(Math.abs(x) - 5.6) < 1.1 + r)
    return true;
  return false;
}
export function clearPath(a, b) {
  const n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) * 5);
  for (let i = 1; i < n; i++)
    if (solid(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, 0))
      return false;
  return true;
}
export function advance(game, players, now) {
  const dt = Math.min(0.65, Math.max(0, (now - game.time) / 1000));
  game.time = now;
  for (const p of players) {
    if (Math.abs(p.x) > 1.5 || p.z > hallEnd) continue;
    const i = chambers.findIndex(
      (room) => Math.hypot(p.x, p.z - room.seal) <= 1.5,
    );
    if (i >= 0) game.seals[i] = true;
  }
  // Only simulate enemies near a player. Include the whole party in split rooms.
  const active = game.enemies.filter(
    (m) =>
      m.hp &&
      players.some((p) => Math.abs(p.z - m.z) < 35 && Math.abs(p.x - m.x) < 35),
  );
  const awake = new Set(active);
  game.enemies.forEach((m, i) => {
    if (!awake.has(m) && !(m.hp && m.leap)) return;
    let d = 16,
      target;
    for (const p of players) {
      const len = Math.hypot(p.x - m.x, p.z - m.z);
      if (len < d && p.z < -8 && clearPath(m, p)) {
        target = p;
        d = len;
      }
    }
    if (m.hunter && pounce(m, target, d, now)) return;
    if (!target) {
      const [x, z] = spawns[i];
      target = {
        x: x + 1.85 * Math.sin(i + now * 0.00055),
        z: z + 1.25 * Math.cos(i + now * 0.00055),
      };
      d = Math.hypot(m.x - target.x, m.z - target.z);
      if (d < 0.1) return;
    }
    m.yaw = Math.atan2(target.x - m.x, target.z - m.z);
    let speed = dt * (players.includes(target) ? 1.05 + (i % 4) * 0.085 : 0.61);
    if (players.includes(target) && d < 0.85) speed = 0;
    let dx = speed * Math.sin(m.yaw),
      dz = speed * Math.cos(m.yaw);
    for (const b of active) {
      if (m === b || !b.hp || b.leap) continue;
      const dist = Math.hypot(b.x - m.x, b.z - m.z);
      if (dist < 1.02 && dist > 0.0001) {
        dx += ((m.x - b.x) * dt * (1.02 - dist)) / dist;
        dz += ((m.z - b.z) * dt * (1.02 - dist)) / dist;
      }
    }
    if (!solid(m.x + dx, m.z, 0.47)) m.x += dx;
    if (!solid(m.x, m.z + dz, 0.47)) m.z += dz;
  });
}
export function strike(game, hit, player, now) {
  const enemy = game.enemies[hit.id];
  if (
    hit.round !== game.round ||
    !enemy?.hp ||
    Math.hypot(player.x - enemy.x, player.z - enemy.z) > 39 ||
    !clearPath(player, enemy)
  )
    return false;
  enemy.hp = Math.max(0, enemy.hp - (hit.weapon === 1 ? 2 : 1));
  if (!enemy.hp && enemy.hunter) {
    enemy.leap = null;
    enemy.y = 0;
  }
  game.shots.push([player.slot, hit.id, now, hit.weapon ?? 0]);
  if (game.shots.length > 8) game.shots.shift();
  return true;
}
