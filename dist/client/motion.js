// Rig height is shared with other players. Keep eye height relative to the rig
// constant so the avatar leaves the floor without stretching.
export class CastleMotion {
  constructor() {
    this.reset();
  }

  reset() {
    this.height = this.velocity = this.landing = 0;
    this.sprint = false;
    this.phase = this.pace = this.lean = 0;
    this.turn = this.tilt = 0;
  }

  jump() {
    if (this.height || this.velocity) return false;
    this.velocity = 5.1;
    this.landing = 0;
    return true;
  }

  look(dx, dy) {
    this.turn = Math.max(-1, Math.min(1, this.turn + dx * 3));
    this.tilt = Math.max(-1, Math.min(1, this.tilt + dy * 3));
  }

  step(dt, distance, sideways) {
    const smooth = 1 - Math.exp(-12 * dt);
    this.turn *= 1 - smooth;
    this.tilt *= 1 - smooth;
    this.landing *= Math.exp(-14 * dt);
    if (this.velocity || this.height) {
      this.height += (this.velocity - 8 * dt) * dt;
      this.velocity -= 16 * dt;
      if (this.height <= 0 && this.velocity < 0) {
        this.height = this.velocity = 0;
        this.landing = 1;
      }
    }
    const speed = dt && !this.height ? distance / dt : 0;
    this.sprint = speed > 2.3;
    this.phase += dt * (4 + speed * 1.65);
    this.pace += (Math.min(1.8, speed / 2) - this.pace) * smooth;
    this.lean += ((dt ? sideways / dt / 3.6 : 0) - this.lean) * smooth;
    return this.height;
  }
}
