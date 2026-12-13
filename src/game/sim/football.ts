import { classifyTiming } from "./cricket";

export const FOOTBALL_SHOTS = 5;
export const FOOTBALL_SPOT = { x: 30, z: 30 };

export class FootballGame {
  shots = 0;
  goals = 0;
  clock = 0;
  marker = 0;
  keeper = 0;
  shotX = 0;
  shotKeeper = 0;
  flight = 0;
  shooting = false;
  scored = false;
  result = "পাঁচটি পেনাল্টি";

  get finished(): boolean {
    return this.shots >= FOOTBALL_SHOTS && !this.shooting;
  }

  step(dt: number): void {
    this.clock += dt;
    if (this.shooting) {
      this.flight = Math.min(1, this.flight + dt / 0.9);
      if (this.flight >= 1) {
        this.shooting = false;
        if (this.scored) {
          this.goals += 1;
        }
        this.result = this.scored ? "গোল!" : "গোলকিপার ঠেকিয়ে দিয়েছে!";
      }
    } else if (!this.finished) {
      this.marker = (1 - Math.cos(this.clock * 4)) / 2;
      this.keeper = Math.sin(this.clock * 2.3) * 2.2;
    }
  }

  shoot(direction: -1 | 0 | 1): void {
    if (this.finished || this.shooting) {
      return;
    }
    this.shotX = direction * 2.1;
    this.shotKeeper = this.keeper;
    this.scored = classifyTiming(this.marker) !== "miss" && Math.abs(this.shotX - this.keeper) > 0.75;
    this.shots += 1;
    this.flight = 0;
    this.shooting = true;
    this.result = "শট!";
  }
}
