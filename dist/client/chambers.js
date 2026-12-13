// Add a row to extend the north wing. Distances are metres from the entry arch.
// Each room has a clear central aisle and two rows of pillars.
export const chamberPlan = [
  {
    name: "Ember Forge",
    theme: "forge",
    color: 0xff6326,
    depth: 22,
    width: 24,
    guards: [
      [-4, 5],
      [4, 8],
      [-8, 11],
      [4, 17],
    ],
  },
  {
    name: "Moonwell",
    theme: "well",
    color: 0x43e8dc,
    depth: 24,
    width: 20,
    guards: [
      [3, 5],
      [-3, 9],
      [7, 12],
      [-4, 19],
    ],
  },
  {
    name: "Star Chamber",
    theme: "stars",
    color: 0xbd87ff,
    depth: 26,
    width: 28,
    guards: [
      [-4, 6],
      [4, 10],
      [-8, 13],
      [3, 21],
    ],
  },
];

export const hallEnd = -65;
export const archHalfWidth = 2.5;
export function buildWing(plan) {
  let front = hallEnd;
  const names = new Set();
  return plan.map(({ name, theme, color, depth, width, guards }) => {
    if (
      !name?.trim() ||
      names.has(name) ||
      !["forge", "well", "stars"].includes(theme) ||
      !Number.isInteger(color) ||
      color < 0 ||
      color > 0xffffff ||
      !Number.isInteger(depth) ||
      depth < 18 ||
      depth > 40 ||
      !Number.isInteger(width) ||
      width < 18 ||
      width > 36 ||
      !Array.isArray(guards)
    )
      throw Error("Invalid chamber definition for " + name);
    names.add(name);
    const half = width / 2;
    const room = {
      name,
      theme,
      color,
      depth,
      half,
      front,
      back: front - depth,
      center: front - depth / 2,
      seal: front - 4,
      pillarX: half - 4,
      pillars: [front - 0.29 * depth, front - 0.71 * depth],
      enemies: guards.map(([x, d]) => [x, front - d]),
    };
    for (const [x, z] of room.enemies)
      if (
        !Number.isFinite(x) ||
        !Number.isFinite(z) ||
        z > front - 2 ||
        z < room.back + 2 ||
        blockedInChamber(room, x, z, 0.6) ||
        Math.hypot(x, z - room.seal) < 1.8
      )
        throw Error("Invalid guard position in " + name);
    front = room.back;
    return room;
  });
}

export const chambers = buildWing(chamberPlan);
// An old open tab must never join a different map with mismatched enemy IDs.
export const mapVersion =
  "ambush-1-" +
  Array.from(JSON.stringify(chamberPlan))
    .reduce(
      (hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0,
      2166136261,
    )
    .toString(36);
export const northWall = chambers.at(-1)?.back ?? hallEnd;
export const chamberAt = (z) =>
  chambers.find((room) => z <= room.front && z >= room.back);

export function blockedInChamber(room, x, z, r) {
  const u = Math.abs(x);
  if (u > room.half - 1.6 - r) return true;
  if (
    Math.min(room.front - z, z - room.back) < 0.65 + r &&
    u > archHalfWidth - r
  )
    return true;
  return (
    Math.abs(u - room.pillarX) < 0.86 + r &&
    room.pillars.some((p) => Math.abs(z - p) < 0.86 + r)
  );
}

// A seal is shared by the team, but each player has a separate landing spot.
export function landing(seals, slot) {
  const index = seals.lastIndexOf(true);
  if (index < 0) return null;
  return [
    ((slot % 3) - 1) * 1.4,
    chambers[index].seal + Math.floor(slot / 3) * 1.45,
  ];
}
