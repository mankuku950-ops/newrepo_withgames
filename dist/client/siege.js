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
  [-7, -23],
  [7, -27],
  [-2, -27],
  [-7, -29],
  [8, -32],
  [3, -31],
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
const spiders = new Set([4, 9, 12, 16, 19, 22, 24, 28]);
export const safeLine = -17,
  riseTime = 1100;
export const windup = 440,
  flight = 470;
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
      m.readyAt = now + (enraged(m) ? 790 : 1450);
      m.leap = null;
    }
    return true;
  }
  if (!target || d < 2.6 || d > 11 || now < m.readyAt) return false;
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
export const lastWave = 3,
  breather = 4500;
const enraged = (m) => m.boss && m.hp <= m.maxHp / 2;
export function fresh(now) {
  return {
    round: now,
    mapVersion,
    seals: chambers.map(() => false),
    time: now,
    wave: 1,
    nextWave: 0,
    points: 0,
    headshots: 0,

    enemies: spawns.map(([x, z], i) => {
      const wave = i < 6 ? 1 : i < 16 ? 2 : 3;
      const boss = i === 30,
        maxHp = boss ? 36 : hunters.has(i) ? 4 : spiders.has(i) ? 2 : 3;
      return {
        x,
        z,
        wave,
        maxHp,
        hp: wave === 1 ? maxHp : 0,
        yaw: Math.atan2(-x, 6),
        ...(spiders.has(i) ? { spider: true } : {}),
        ...(hunters.has(i) ? { hunter: true, y: 0, readyAt: 0 } : {}),
        ...(boss ? { boss: true } : {}),
      };
    }),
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

// The castle is static. Share a walkable graph between all rooms and rebuild
// only its directions when someone crosses a metre boundary.
function lane(a, b, r = 0.47) {
  const n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) * 8);
  for (let i = 1; i <= n; i++)
    if (solid(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, r))
      return false;
  return true;
}
let grid, previousTargets, queue;
function field(players) {
  const key = (x, z) => (z - northWall) * 64 + x + 30;
  if (!grid) {
    grid = new Map();
    for (let z = northWall + 1; z <= 8; z++)
      for (let x = -24; x <= 24; x++) {
        if (!solid(x, z, 0.51)) grid.set(key(x, z), { x, z, links: [] });
      }
    for (const v of grid.values())
      for (const k of [1, 64, 63, 65]) {
        const b = grid.get(key(v.x, v.z) + k);
        if (
          b &&
          grid.has(key(v.x, b.z)) &&
          grid.has(key(b.x, v.z)) &&
          lane(v, b, 0.5)
        ) {
          v.links.push(b);
          b.links.push(v);
        }
      }
    queue = [];
  }
  function closest(p) {
    const x = Math.round(p.x),
      z = Math.round(p.z);
    let best,
      dist = Infinity;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const v = grid.get(key(x + i, z + j));
        const d = v ? (v.x - p.x) ** 2 + (v.z - p.z) ** 2 : Infinity;
        if (d < dist && lane(p, v)) {
          dist = d;
          best = v;
        }
      }
    return best;
  }
  const goals = players.map(closest).filter(Boolean);
  const signature = goals.map((g) => key(g.x, g.z)).join(",");
  if (signature !== previousTargets) {
    previousTargets = signature;
    for (const v of queue) v.next = null;
    queue.length = 0;
    for (const g of goals) {
      g.next = g;
      g.cost = 0;
      queue.push(g);
    }
    for (let i = 0; i < queue.length; i++) {
      const cell = queue[i];
      for (const v of cell.links)
        if (!v.next) {
          v.next = cell;
          v.cost = cell.cost + 1;
          queue.push(v);
        }
    }
  }
  return (m) => {
    let v = closest(m);
    // Choose a visible neighbour that makes progress, even at a tight corner.
    if (v)
      for (const other of v.links) {
        if (other.next && other.cost < v.cost && lane(m, other)) v = other;
      }
    for (let i = 0; i < 6 && v?.next && v.next !== v && lane(m, v.next); i++)
      v = v.next;
    return v;
  };
}
// Each rift belongs to one room. Later waves never regenerate around players.
function deployWave(game, players) {
  game.wave++;
  game.nextWave = 0;
  for (const [i, m] of game.enemies.entries()) {
    if (m.wave !== game.wave) continue;
    const [x, z] = spawns[i];
    // A player may already be standing on a rift. Move it within this room.
    const clearance = (x, z) =>
      Math.min(...players.map((p) => Math.hypot(p.x - x, p.z - z)));
    if (clearance(x, z) < 5) {
      let best = clearance(x, z);
      for (let j = 0; j < 32; j++) {
        const a = j * 2.39996,
          r = 5 + (j % 6),
          tx = x + Math.sin(a) * r,
          tz = z + Math.cos(a) * r;
        const d = clearance(tx, tz);
        if (
          d <= best ||
          solid(tx, tz, 1) ||
          zone(tx, tz) !== zone(x, z) ||
          game.enemies.some(
            (n) =>
              n !== m &&
              n.wave === m.wave &&
              Math.hypot(n.x - tx, n.z - tz) < 2,
          )
        )
          continue;
        m.x = tx;
        m.z = tz;
        best = d;
      }
      m.home = [m.x, m.z];
    }
    m.hp = m.maxHp;
    m.buried = true;
  }
}
export function noise(game, p, now) {
  if (p.z > safeLine) return;
  for (const m of game.enemies) {
    if (!m.hp || m.buried || Math.hypot(m.x - p.x, m.z - p.z) > 15) continue;
    if (zone(p.x, p.z) === zone(m.x, m.z) || clearPath(m, p))
      remember(m, p, now);
  }
}
function remember(m, p, now) {
  m.alert = true;
  m.trail = { x: p.x, z: p.z, until: now + 3800 };
}
function senses(m, p, d) {
  if (p.z > safeLine || d > (m.boss ? 16 : m.hunter ? 12 : 10)) return false;
  const same = zone(m.x, m.z) === zone(p.x, p.z);
  if (same && d < (p.sprint ? 8 : 3.7)) return true;
  const facing = (p.x - m.x) * Math.sin(m.yaw) + (p.z - m.z) * Math.cos(m.yaw);
  return (m.alert || facing > -0.2 * d || d < 3) && clearPath(m, p);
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

  if (!players.length) return;
  if (game.nextWave && now >= game.nextWave) deployWave(game, players);
  const active = game.enemies.filter((m) => m.hp);
  for (const [i, m] of game.enemies.entries()) {
    if (!m.hp) continue;
    const [hx, hz] = m.home || spawns[i];
    if (m.buried) {
      if (
        !players.some(
          (p) => p.z <= safeLine && Math.hypot(m.x - p.x, m.z - p.z) < 20,
        )
      )
        continue;
      delete m.buried;
      m.opened = now + (i % 4) * 165;
    }
    if (m.opened && now < m.opened + riseTime) continue;
    let target,
      d = Infinity;
    for (const p of players) {
      const len = Math.hypot(p.x - m.x, p.z - m.z);
      if (len < d && Math.hypot(p.x - hx, p.z - hz) < 23 && senses(m, p, len)) {
        d = len;
        target = p;
      }
    }
    if (target) remember(m, target, now);
    if (m.hunter && pounce(m, target, d, now)) continue;
    const pursuit = !!target;
    if (!target) {
      if (m.trail && now < m.trail.until) {
        target = m.trail;
        if (Math.hypot(target.x - m.x, target.z - m.z) < 0.32) {
          // Scan the last known area without knowing the player's new position.
          m.yaw += 1.55 * dt;
          m.walking = false;
          continue;
        }
      } else {
        delete m.trail;
        delete m.alert;
        if (Math.hypot(m.x - hx, m.z - hz) < 0.18) {
          m.yaw = Math.atan2(-hx, 6);
          delete m.walking;
          continue;
        }
        target = { x: hx, z: hz };
      }
    }
    const direct = lane(m, target);
    if (!direct) {
      target = field([target])(m);
      if (!target) continue;
    }
    d = Math.hypot(target.x - m.x, target.z - m.z);
    if (d > 0.08) m.yaw = Math.atan2(target.x - m.x, target.z - m.z);
    const pace = !m.alert
      ? 1.7
      : m.spider
        ? 3.8
        : m.hunter
          ? enraged(m)
            ? 7.5
            : 5.9
          : 2.05 + 0.18 * m.wave;
    const speed = Math.min(
      dt * pace,
      Math.max(0, d - (direct && pursuit ? (m.boss ? 1.1 : 0.85) : 0)),
    );
    m.walking = speed > 0;
    let dx = speed * Math.sin(m.yaw),
      dz = speed * Math.cos(m.yaw);
    for (const other of active) {
      if (m === other || other.leap || other.buried) continue;
      const gap = Math.hypot(m.x - other.x, m.z - other.z);
      if (gap < 1.04 && gap > 0.001) {
        const force = (Math.min(dt * 3, 0.45) * (1.04 - gap)) / gap;
        dx += (m.x - other.x) * force;
        dz += (m.z - other.z) * force;
      }
    }
    // Substep sparse room updates so a charging Hunter cannot skip a wall.
    const steps = Math.ceil(Math.hypot(dx, dz) * 6);
    for (let k = 0; k < steps; k++) {
      if (!solid(m.x + dx / steps, m.z, 0.47)) m.x += dx / steps;
      if (
        m.z + dz / steps <= safeLine - 0.45 &&
        !solid(m.x, m.z + dz / steps, 0.47)
      )
        m.z += dz / steps;
    }
  }
}
export const damage = (hit) => (hit.weapon === 1 ? 2 : 1) * (hit.head ? 3 : 1);
export function strike(game, hit, player, now) {
  const enemy = game.enemies[hit.id];
  if (
    hit.round !== game.round ||
    !enemy?.hp ||
    enemy.buried ||
    Math.hypot(player.x - enemy.x, player.z - enemy.z) > 39 ||
    !clearPath(player, enemy)
  )
    return false;
  noise(game, player, now);
  enemy.hp = Math.max(0, enemy.hp - damage(hit));
  const earned = (hit.head ? 50 : 0) + (enemy.hp ? 0 : enemy.boss ? 1000 : 100);
  if (hit.head) game.headshots++;
  game.points += earned;
  if (earned)
    game.award = {
      slot: player.slot ?? 0,
      earned,
      head: !!hit.head,
      boss: !!enemy.boss && !enemy.hp,
    };
  if (!enemy.hp && game.wave < lastWave && game.enemies.every((m) => !m.hp))
    game.nextWave = now + breather;
  if (!enemy.hp && enemy.hunter) {
    enemy.leap = null;
    enemy.y = 0;
  }
  game.shots.push([player.slot, hit.id, now, hit.weapon ?? 0]);
  if (game.shots.length > 8) game.shots.shift();
  return true;
}
