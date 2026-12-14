export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export class FootballBall {
  position: Vec3 = { x: 0, y: 0.22, z: 0 };
  velocity: Vec3 = { x: 0, y: 0, z: 0 };

  kick(direction: { x: number; z: number }, power: number, lift = 0.35): void {
    const speed = 7 + power * 0.09;
    this.velocity = {
      x: direction.x * speed,
      y: 7.2 + power * 0.055 + lift * 4,
      z: direction.z * speed,
    };
  }

  tether(feet: Vec3): void {
    const dx = this.position.x - feet.x;
    const dz = this.position.z - feet.z;
    const distance = Math.hypot(dx, dz);
    if (distance > 0.45) {
      const scale = 0.45 / distance;
      this.position.x = feet.x + dx * scale;
      this.position.z = feet.z + dz * scale;
    }
  }

  step(dt: number): void {
    this.velocity.y -= 18 * dt;
    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;
    this.position.z += this.velocity.z * dt;
    if (this.position.y < 0.22) {
      this.position.y = 0.22;
      this.velocity.y = Math.abs(this.velocity.y) * 0.65;
      this.velocity.x *= 0.82;
      this.velocity.z *= 0.82;
    }
  }
}
