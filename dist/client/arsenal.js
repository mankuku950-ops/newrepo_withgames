// Each player collects their own copies. Reloads draw from an unlimited reserve.
export const weapons = [
  {
    name: "Stormcoil",
    size: 30,
    delay: 108,
    reload: 1450,
    color: 0x70ffff,
    pitch: 1,
    tip: -0.57,
  },
  {
    name: "Moon Pistol",
    size: 12,
    delay: 335,
    reload: 980,
    color: 0xe6a2ff,
    pitch: 0.71,
    tip: -0.305,
  },
  {
    name: "Ember Repeater",
    size: 30,
    delay: 75,
    reload: 1730,
    color: 0xffac54,
    pitch: 1.31,
    tip: -0.63,
  },
];
export const drops = [
  { id: 1, x: -1.38, z: -2.8 },
  { id: 2, x: 1.55, z: -17 },
  { id: 1, x: -3.2, z: -45 },
  { id: 2, x: 3.2, z: -56 },
];

export class Loadout {
  constructor() {
    this.reset();
  }
  reset() {
    this.ammo = weapons.map((w) => w.size);
    this.owned = new Set([0]);
    this.current = 0;
    this.next = 0;
    this.until = 0;
  }
  get weapon() {
    return weapons[this.current];
  }
  get rounds() {
    return this.ammo[this.current];
  }
  select(id) {
    if (!this.owned.has(id) || id === this.current) return false;
    this.current = id;
    this.until = 0;
    return true;
  }
  cycle() {
    for (let n = 1; n < weapons.length; n++)
      if (this.select((this.current + n) % weapons.length)) return true;
    return false;
  }
  collect(x, z) {
    for (const item of drops) {
      if (
        !this.owned.has(item.id) &&
        Math.hypot(item.x - x, item.z - z) < 1.22
      ) {
        this.owned.add(item.id);
        this.select(item.id);
        return true;
      }
    }
    return false;
  }
  reload(now) {
    if (this.until || this.rounds === this.weapon.size) return false;
    this.until = now + this.weapon.reload;
    return true;
  }
  update(now) {
    if (this.until && now >= this.until) {
      this.ammo[this.current] = this.weapon.size;
      this.until = 0;
    }
    if (!this.rounds) this.reload(now);
  }
  shoot(now) {
    this.update(now);
    if (this.until || now < this.next) return false;
    this.next = now + this.weapon.delay;
    if (--this.ammo[this.current] === 0) this.reload(now);
    return true;
  }
}
